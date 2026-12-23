const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 8088);
const ADMIN_KEY = process.env.ADMIN_KEY || 'tm-xmas-admin';
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const ORNAMENTS_FILE = path.join(DATA_DIR, 'ornaments.json');
const WISHES_FILE = path.join(DATA_DIR, 'wishes.json');
const WORLD_FILE = path.join(DATA_DIR, 'world-state.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function loadJsonArray(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {}
  return [];
}

function saveJsonArray(filePath, list, maxLen = 500) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(list.slice(-maxLen), null, 2), 'utf8');
  } catch {}
}

function loadWorldState() {
  try {
    if (fs.existsSync(WORLD_FILE)) {
      const w = JSON.parse(fs.readFileSync(WORLD_FILE, 'utf8'));
      if (w && typeof w === 'object') {
        return {
          startedAt: Number(w.startedAt) || Date.now(),
          treeSnowLevel: Math.max(0, Math.min(1, Number(w.treeSnowLevel) || 0)),
          lastTickAt: Number(w.lastTickAt) || Date.now(),
          clears: Array.isArray(w.clears) ? w.clears.slice(-450) : [],
          snowmen: Array.isArray(w.snowmen) ? w.snowmen.slice(-25) : [],
        };
      }
    }
  } catch {}
  return {
    startedAt: Date.now(),
    treeSnowLevel: 0.15,
    lastTickAt: Date.now(),
    clears: [],
    snowmen: [],
  };
}

let sharedOrnaments = loadJsonArray(ORNAMENTS_FILE);
let privateWishes = loadJsonArray(WISHES_FILE);
const worldState = loadWorldState();
let worldDirty = false;

function tickWorldState() {
  const now = Date.now();
  const dtSec = Math.max(0, (now - worldState.lastTickAt) / 1000);
  worldState.lastTickAt = now;
  // Slowly accumulate shared snow on the company Christmas tree over time
  if (dtSec > 0 && worldState.treeSnowLevel < 1) {
    worldState.treeSnowLevel = Math.min(1, worldState.treeSnowLevel + dtSec * 0.012);
    worldDirty = true;
  }
}

function saveWorldStateNow() {
  tickWorldState();
  worldDirty = false;
  try {
    fs.writeFileSync(WORLD_FILE, JSON.stringify(worldState), 'utf8');
  } catch {}
}

setInterval(() => {
  tickWorldState();
  if (worldDirty) saveWorldStateNow();
}, 8000);

// Flush latest world state immediately when systemd restarts/stops xmas-card
process.on('SIGTERM', () => {
  saveWorldStateNow();
  process.exit(0);
});
process.on('SIGINT', () => {
  saveWorldStateNow();
  process.exit(0);
});

const clients = new Map(); // id -> { res, player }

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function sendSSE(res, event, data) {
  if (!res || res.writableEnded || res.destroyed) return;
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  } catch {}
}

function broadcast(event, data, excludeId = null) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const [cid, entry] of clients.entries()) {
    if (cid === excludeId) continue;
    const res = entry.res;
    if (!res || res.writableEnded || res.destroyed) continue;
    try {
      res.write(payload);
    } catch {}
  }
}

function getPlayersSnapshot() {
  const list = [];
  for (const entry of clients.values()) {
    list.push(entry.player);
  }
  return list;
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  // 1. Real-time SSE endpoint for multiplayer snow-clearing & shared ornaments
  if (pathname === '/api/events' && req.method === 'GET') {
    const id = (urlObj.searchParams.get('id') || `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`).slice(0, 32);
    const name = (urlObj.searchParams.get('name') || 'Thành viên TM').slice(0, 28);
    const color = (urlObj.searchParams.get('color') || '#ffd166').slice(0, 16);
    const tool = (urlObj.searchParams.get('tool') || 'shovel').slice(0, 16);

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    const player = { id, name, color, tool, x: 0, y: -10, z: 5, clearing: false };
    clients.set(id, { res, player });

    // Send full synchronized world state to newly joined client
    tickWorldState();
    const globalSnowAge = Math.max(0, (Date.now() - worldState.startedAt) / 1000);
    sendSSE(res, 'init', {
      id,
      onlineCount: clients.size,
      players: getPlayersSnapshot().filter((p) => p.id !== id),
      ornaments: sharedOrnaments,
      world: {
        globalSnowAge,
        treeSnowLevel: worldState.treeSnowLevel,
        clears: worldState.clears,
        snowmen: worldState.snowmen,
      },
    });

    // Notify everyone else
    broadcast('join', { player, onlineCount: clients.size }, id);

    // Keep-alive heartbeat every 20s
    const hb = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(hb);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(hb);
      clients.delete(id);
      broadcast('leave', { id, onlineCount: clients.size });
    });
    return;
  }

  // 2. Action POST endpoint (cursor move, clear snow, brush tree, add ornament)
  if (pathname === '/api/action' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 16384) req.destroy();
    });
    req.on('end', () => {
      try {
        const msg = JSON.parse(body || '{}');
        const id = String(msg.id || '').slice(0, 32);
        const entry = clients.get(id);

        if (msg.type === 'cursor') {
          if (entry) {
            if (msg.name) entry.player.name = String(msg.name).slice(0, 28);
            if (msg.tool) entry.player.tool = String(msg.tool).slice(0, 16);
            entry.player.x = Number(msg.x) || 0;
            entry.player.y = Number(msg.y) || 0;
            entry.player.z = Number(msg.z) || 0;
            entry.player.clearing = !!msg.clearing;
            broadcast('cursor', entry.player, id);
          }
        } else if (msg.type === 'clear') {
          const stroke = {
            id,
            wx: Number(msg.wx) || 0,
            wy: Number(msg.wy) || 0.2,
            wz: Number(msg.wz) || 0,
            radius: Math.min(2.2, Math.max(0.2, Number(msg.radius) || 0.9)),
            strength: Math.min(1.0, Math.max(0.1, Number(msg.strength) || 0.8)),
            surfIdx: msg.surfIdx === null || msg.surfIdx === undefined ? null : Number(msg.surfIdx),
            ts: Date.now(),
          };
          worldState.clears.push(stroke);
          if (worldState.clears.length > 450) {
            worldState.clears = worldState.clears.slice(-450);
          }
          worldDirty = true;
          broadcast('clear', stroke, id);
        } else if (msg.type === 'brush_tree') {
          tickWorldState();
          const amount = Math.min(1, Math.max(0.05, Number(msg.amount) || 0.35));
          worldState.treeSnowLevel = Math.max(0, worldState.treeSnowLevel - amount);
          worldDirty = true;
          broadcast('brush_tree', { id, amount, treeSnowLevel: worldState.treeSnowLevel }, id);
        } else if (msg.type === 'avatar_move') {
          if (entry) {
            if (msg.name) entry.player.name = String(msg.name).slice(0, 28);
            const prevAv = entry.player.avatar || { hp: 10, dead: false };
            // Server-authoritative HP & dead state: ignore client-supplied hp/dead (prevents F12 spoofing!)
            entry.player.avatar = {
              active: !!msg.active,
              x: Number(msg.x) || 0,
              y: Number(msg.y) || 0.2,
              z: Number(msg.z) || 6,
              vx: Number(msg.vx) || 0,
              vz: Number(msg.vz) || 0,
              rotY: Number(msg.rotY) || 0,
              hp: typeof prevAv.hp === 'number' ? prevAv.hp : 10,
              dead: !!prevAv.dead,
              onSled: !!msg.onSled,
              outfit: msg.outfit && typeof msg.outfit === 'object' ? msg.outfit : null,
            };
            broadcast('avatar_move', { id, name: entry.player.name, color: entry.player.color, avatar: entry.player.avatar }, id);
          }
        } else if (msg.type === 'throw_snowball') {
          broadcast(
            'throw_snowball',
            {
              id,
              name: entry?.player?.name || 'Thành viên TM',
              sx: Number(msg.sx) || 0,
              sy: Number(msg.sy) || 1.2,
              sz: Number(msg.sz) || 6,
              vx: Number(msg.vx) || 0,
              vy: Number(msg.vy) || 2,
              vz: Number(msg.vz) || -10,
            },
            id
          );
        } else if (msg.type === 'hit_player') {
          const targetId = String(msg.targetId || '').slice(0, 32);
          const attackerName = entry?.player?.name || String(msg.attackerName || 'Thành viên TM').slice(0, 28);
          const targetEntry = clients.get(targetId);
          if (targetEntry && targetEntry.player.avatar && targetEntry.player.avatar.active && !targetEntry.player.avatar.dead) {
            const av = targetEntry.player.avatar;
            av.hp = Math.max(0, (typeof av.hp === 'number' ? av.hp : 10) - 1);
            if (av.hp <= 0) {
              av.dead = true;
              setTimeout(() => {
                const t = clients.get(targetId);
                if (t && t.player.avatar) {
                  t.player.avatar.hp = 10;
                  t.player.avatar.dead = false;
                  broadcast('avatar_move', { id: targetId, name: t.player.name, color: t.player.color, avatar: t.player.avatar }, null);
                }
              }, 3200);
            }
            broadcast('hit_player', { id, targetId, attackerName, hp: av.hp, dead: av.dead }, null);
            broadcast('avatar_move', { id: targetId, name: targetEntry.player.name, color: targetEntry.player.color, avatar: av }, null);
          }
        } else if (msg.type === 'build_snowman') {
          const sm = {
            id: `sm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
            x: Number(msg.x) || 0,
            z: Number(msg.z) || 6,
            rotY: Number(msg.rotY) || 0,
            by: entry?.player?.name || 'Thành viên TM',
          };
          worldState.snowmen.push(sm);
          if (worldState.snowmen.length > 25) worldState.snowmen = worldState.snowmen.slice(-25);
          worldDirty = true;
          broadcast('build_snowman', sm, id);
        } else if (msg.type === 'destroy_snowman') {
          const smId = String(msg.snowmanId || '').slice(0, 48);
          const wx = Number(msg.x);
          const wz = Number(msg.z);
          worldState.snowmen = worldState.snowmen.filter((s) => {
            if (smId && s.id === smId) return false;
            if (!Number.isNaN(wx) && !Number.isNaN(wz) && Math.hypot(s.x - wx, s.z - wz) < 1.15) return false;
            return true;
          });
          worldDirty = true;
          broadcast('destroy_snowman', { snowmanId: smId, x: wx, z: wz }, id);
        } else if (msg.type === 'ornament' && msg.item) {
          const item = {
            type: String(msg.item.type || 'star').slice(0, 24),
            name: String(msg.item.name || 'Thành viên TM').slice(0, 40),
            note: String(msg.item.note || '').slice(0, 120),
            ts: Date.now(),
          };
          sharedOrnaments.push(item);
          saveJsonArray(ORNAMENTS_FILE, sharedOrnaments, 200);
          broadcast('ornament', { item, total: sharedOrnaments.length }, id);
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('{"ok":true}');
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end('{"ok":false}');
      }
    });
    return;
  }

  // 2b. Private Christmas Wish submission (stored ONLY on server in data/wishes.json, never broadcast)
  if (pathname === '/api/wish' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 8192) req.destroy();
    });
    req.on('end', () => {
      try {
        const msg = JSON.parse(body || '{}');
        const wish = String(msg.wish || '').trim().slice(0, 400);
        if (!wish) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end('{"ok":false}');
          return;
        }
        const name = String(msg.name || '').trim().slice(0, 40);
        const entry = {
          id: `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          name: name || 'Ẩn danh',
          wish,
          time: new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
          ts: Date.now(),
        };
        privateWishes.push(entry);
        saveJsonArray(WISHES_FILE, privateWishes, 1000);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('{"ok":true}');
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end('{"ok":false}');
      }
    });
    return;
  }

  // 2c. Admin-only private wishes viewer (/admin/wishes?key=YOUR_ADMIN_KEY)
  if (pathname === '/admin/wishes' && req.method === 'GET') {
    const key = urlObj.searchParams.get('key') || '';
    if (key !== ADMIN_KEY) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Admin — Điều ước Giáng Sinh</title>
      <style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f172a;color:#f8fafc;font-family:system-ui,sans-serif;}
      form{background:#1e293b;padding:28px 32px;border-radius:16px;border:1px solid #334155;width:min(360px,90vw);display:flex;flex-direction:column;gap:12px;}
      input{padding:10px 12px;border-radius:10px;border:1px solid #475569;background:#0f172a;color:#fff;font-size:15px;}
      button{padding:10px;border-radius:10px;border:0;background:#eab308;color:#111;font-weight:700;cursor:pointer;font-size:15px;}</style></head>
      <body><form method="GET" action="/admin/wishes"><h2 style="margin:0;">🔒 Xem Điều Ước (Chỉ Admin)</h2>
      ${key ? '<div style="color:#f87171;font-size:13px;">Sai mật khẩu! Vui lòng thử lại.</div>' : ''}
      <input type="password" name="key" placeholder="Nhập mật khẩu Admin..." required autofocus />
      <button type="submit">Mở danh sách điều ước</button></form></body></html>`);
      return;
    }

    if (urlObj.searchParams.get('format') === 'json') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': 'attachment; filename="targetmedia-wishes.json"',
      });
      res.end(JSON.stringify(privateWishes, null, 2));
      return;
    }

    const rows = privateWishes
      .slice()
      .reverse()
      .map(
        (w, i) =>
          `<tr><td>${privateWishes.length - i}</td><td>${escapeHtml(w.time)}</td><td><strong>${escapeHtml(w.name)}</strong></td><td>${escapeHtml(w.wish)}</td></tr>`
      )
      .join('');

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Danh sách Điều Ước Giáng Sinh (${privateWishes.length})</title>
    <style>body{margin:0;padding:24px;background:#0f172a;color:#f8fafc;font-family:system-ui,sans-serif;}
    .wrap{max-width:960px;margin:0 auto;} .top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:18px;}
    a.btn{padding:8px 14px;border-radius:10px;background:#eab308;color:#111;text-decoration:none;font-weight:700;font-size:14px;}
    table{width:100%;border-collapse:collapse;background:#1e293b;border-radius:14px;overflow:hidden;}
    th,td{padding:12px 14px;border-bottom:1px solid #334155;text-align:left;font-size:14px;} th{background:#0b1220;color:#fde047;}</style></head>
    <body><div class="wrap"><div class="top"><h2 style="margin:0;">✨ Điều Ước Giáng Sinh Target Media (${privateWishes.length})</h2>
    <a class="btn" href="/admin/wishes?key=${encodeURIComponent(key)}&format=json">⬇ Tải JSON</a></div>
    <table><thead><tr><th>#</th><th>Thời gian</th><th>Người gửi</th><th>Nội dung điều ước</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="4" style="text-align:center;opacity:0.7;">Chưa có điều ước nào được gửi.</td></tr>'}</tbody></table></div></body></html>`);
    return;
  }

  // 3. Static file server (BLOCK private /data/ and /deploy/ folders from public download)
  let relPath = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
  if (relPath.startsWith('/data/') || relPath === '/data' || relPath.startsWith('/deploy/') || relPath === '/server.js') {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  const safePath = path.normalize(path.join(ROOT_DIR, relPath));
  if (!safePath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(safePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(safePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    fs.createReadStream(safePath).pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Target Media Xmas Card multiplayer server listening on http://localhost:${PORT}`);
});
