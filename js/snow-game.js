/**
 * Target Media — Interactive 3D Snow-Clearing Mini-Game & Real-Time Co-op Sync
 * Supports:
 *  - Unlimited-space 3D snow clearing (Road, Sidewalk, Porch, 3 Roofs, Green Trash Bin Lid)
 *  - Company Christmas Tree snow brushing (ONLY Target Media's porch ChristmasTree)
 *  - 4 animated 3D tools: Xẻng (shovel), Đồ xúc tuyết (pusher), Đồ cào tuyết (rake), Phủi cây thông (duster)
 *  - Real-time multiplayer via SSE (/api/events) + POST (/api/action) with live 3D teammate tools & name tags
 */

export const SNOW_TOOLS = [
  { id: 'shovel', icon: '⛏️', label: 'Xẻng nhỏ', radius: 0.72, strength: 1.0 },
  { id: 'pusher', icon: '🧰', label: 'Xẻng lớn', radius: 1.15, strength: 0.9 },
  { id: 'rake', icon: '🧹', label: 'Đồ cào tuyết', radius: 1.45, strength: 0.65 },
  { id: 'duster', icon: '🪶', label: 'Chổi lông gà', radius: 0.75, strength: 0.5 },
];

const PLAYER_COLORS = ['#ffd166', '#4cc9f0', '#ff6b6b', '#80ed99', '#f78c6b', '#c77dff', '#f9c74f'];

function createNameBadgeSprite(THREE, name, colorHex) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 72;
  const ctx = c.getContext('2d');

  // Pill background
  ctx.fillStyle = 'rgba(18, 22, 38, 0.84)';
  ctx.strokeStyle = colorHex || '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(10, 10, 300, 52, 26);
  ctx.fill();
  ctx.stroke();

  // Player dot + name
  ctx.fillStyle = colorHex || '#ffd166';
  ctx.beginPath();
  ctx.arc(38, 36, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff9ec';
  ctx.font = '700 26px "Nunito", "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText((name || 'Thành viên TM').slice(0, 18), 58, 37);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.55, 0.36, 1);
  sprite.position.set(0, 1.42, 0);
  sprite.renderOrder = 20;
  return sprite;
}

function addErgonomicDGrip(THREE, g, yTop, gripMat, metalMat) {
  // Proper ergonomic D-handle (collar + 2 angled side arms + horizontal top bar)
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.06, 10), gripMat);
  collar.position.y = yTop - 0.02;
  g.add(collar);
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.13, 8), gripMat);
    arm.position.set(side * 0.055, yTop + 0.055, 0);
    arm.rotation.z = -side * 0.42;
    g.add(arm);
  });
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 10), gripMat);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.y = yTop + 0.115;
  g.add(topBar);
  const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.068, 6), metalMat);
  rivet.rotation.x = Math.PI / 2;
  rivet.position.y = yTop - 0.02;
  g.add(rivet);
}

function createCurvedShovelBlade(THREE, width, height, depthCurve, bladeMat, metalMat) {
  const bladeGroup = new THREE.Group();
  // Curved concave snow-scoop blade mesh
  const geo = new THREE.PlaneGeometry(width, height, 10, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (width * 0.5); // -1..1
    const ny = y / (height * 0.5); // -1..1
    // Concave horizontal cup + gentle scoop curve from top to bottom
    const cupZ = nx * nx * depthCurve + ny * ny * (depthCurve * 0.55);
    pos.setZ(i, cupZ);
  }
  geo.computeVertexNormals();
  const blade = new THREE.Mesh(geo, bladeMat);
  blade.material.side = THREE.DoubleSide;
  bladeGroup.add(blade);

  // Raised side snow-retaining walls
  [-1, 1].forEach((side) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.016, height * 0.92, depthCurve * 1.35), bladeMat);
    wall.position.set(side * (width * 0.5), 0.01, depthCurve * 0.85);
    bladeGroup.add(wall);
  });

  // Back vertical reinforcement ribs
  const ribOffsets = width > 0.5 ? [-0.18, 0, 0.18] : [-0.075, 0.075];
  ribOffsets.forEach((rx) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.022, height * 0.78, 0.024), bladeMat);
    rib.position.set(rx, 0.02, -0.006);
    bladeGroup.add(rib);
  });

  // Gleaming beveled aluminum wear strip along the front scraping edge
  const edge = new THREE.Mesh(new THREE.BoxGeometry(width + 0.014, 0.042, 0.026), metalMat);
  edge.position.set(0, -height * 0.5 + 0.012, depthCurve * 0.65);
  bladeGroup.add(edge);

  // Tapered steel socket neck connecting shaft to blade
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.16, 10), metalMat);
  socket.position.set(0, height * 0.48, -0.015);
  socket.rotation.x = -0.18;
  bladeGroup.add(socket);

  return bladeGroup;
}

export function createSnowToolMesh(THREE, toolId, accentHex = 0xe63946) {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xc98a4b, roughness: 0.62 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xd8e1ec, roughness: 0.25, metalness: 0.75 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.36, metalness: 0.18 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.68 });

  if (toolId === 'duster') {
    // Authentic Vietnamese Rooster Feather Duster (Chổi lông gà)
    const rattanMat = new THREE.MeshStandardMaterial({ color: 0xd4a36a, roughness: 0.65 });
    const redWrapMat = new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.5 });

    // Slender rattan handle
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 1.05, 8), rattanMat);
    handle.position.y = 0.62;
    g.add(handle);

    // Red woven grip & hanging cord at top
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.18, 10), redWrapMat);
    wrap.position.y = 1.02;
    g.add(wrap);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 6, 10), redWrapMat);
    loop.position.y = 1.15;
    g.add(loop);

    // Layered rooster feather plume (5 staggered whorls of realistic tapered feathers)
    const featherPalette = [0x8b4513, 0xb45309, 0xd97706, 0x451a03, 0xf59e0b, 0x78350f];
    const featherMats = featherPalette.map(
      (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72, side: THREE.DoubleSide })
    );
    const featherGeo = new THREE.PlaneGeometry(0.062, 0.24, 2, 4);
    featherGeo.translate(0, -0.11, 0);
    const fPos = featherGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const fx = fPos.getX(i);
      const fy = fPos.getY(i);
      const t = Math.min(1, Math.max(0, -fy / 0.24));
      // Taper to a soft feather tip and curve gently outward
      const taper = Math.sin(t * Math.PI * 0.88) * (1 - t * 0.35);
      fPos.setX(i, fx * (0.25 + taper * 0.95));
      fPos.setZ(i, t * t * 0.045);
    }
    featherGeo.computeVertexNormals();

    for (let ring = 0; ring < 5; ring++) {
      const ry = 0.56 - ring * 0.085;
      const count = 9 + (ring % 2) * 2;
      const splay = 0.42 + ring * 0.09;
      for (let f = 0; f < count; f++) {
        const yaw = (f / count) * Math.PI * 2 + ring * 0.45;
        const feather = new THREE.Mesh(featherGeo, featherMats[(ring * 3 + f) % featherMats.length]);
        feather.position.set(0, ry, 0);
        feather.rotation.order = 'YXZ';
        feather.rotation.set(splay, yaw, 0);
        feather.scale.set(1.0 + ring * 0.08, 0.95 + (f % 3) * 0.14, 1);
        g.add(feather);
      }
    }
    g.rotation.x = 0.35;
    return g;
  }

  // Sturdy wooden shaft + real ergonomic D-grip for Shovel / Large Shovel / Rake
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.025, 1.06, 10), woodMat);
  shaft.position.y = 0.72;
  g.add(shaft);
  addErgonomicDGrip(THREE, g, 1.24, gripMat, metalMat);

  if (toolId === 'shovel') {
    // Xẻng nhỏ: Compact curved ergonomic steel/crimson snow shovel
    const blade = createCurvedShovelBlade(THREE, 0.34, 0.38, 0.055, accentMat, metalMat);
    blade.position.set(0, 0.18, 0.02);
    blade.rotation.x = 0.18;
    g.add(blade);
  } else if (toolId === 'pusher') {
    // Xẻng lớn: Wide heavy-duty curved snow pusher shovel
    const blade = createCurvedShovelBlade(THREE, 0.72, 0.34, 0.075, accentMat, metalMat);
    blade.position.set(0, 0.16, 0.03);
    blade.rotation.x = 0.22;
    g.add(blade);
  } else if (toolId === 'rake') {
    // Đồ cào tuyết: Wide aluminum snow rake bar + sturdy teeth + angled braces
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.075, 0.045), accentMat);
    bar.position.set(0, 0.12, 0.02);
    g.add(bar);
    [-1, 1].forEach((side) => {
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 6), metalMat);
      brace.position.set(side * 0.12, 0.22, 0.01);
      brace.rotation.z = side * 0.78;
      g.add(brace);
    });
    for (let t = -4; t <= 4; t++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.12, 0.024), metalMat);
      tooth.position.set(t * 0.095, 0.03, 0.028);
      g.add(tooth);
    }
  }

  g.rotation.x = 0.30;
  return g;
}

export function createSnowClearGame({
  THREE,
  scene,
  camera,
  renderer,
  controls,
  fx,
  christmasTreeObj,
  onRemoteOrnament,
  onOnlineCount,
}) {
  // Attach company tree ref so snowfall lands on it
  if (fx?.setCompanyTree && christmasTreeObj) {
    fx.setCompanyTree(christmasTreeObj);
  }

  // Persistent local player profile
  const savedName = (() => {
    try { return localStorage.getItem('tm_player_name') || ''; } catch { return ''; }
  })();
  const playerId = `tm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const playerColor = PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)];
  let playerName = savedName || `TM-${Math.floor(100 + Math.random() * 900)}`;

  let snowMode = false;
  let activeToolId = 'shovel';
  let isDragging = false;
  let clearedScore = 0;

  // Local 3D tool preview following cursor on snow/tree
  const localToolGroup = new THREE.Group();
  localToolGroup.visible = false;
  scene.add(localToolGroup);
  let localToolMesh = null;

  function rebuildLocalTool() {
    if (localToolMesh) localToolGroup.remove(localToolMesh);
    localToolMesh = createSnowToolMesh(THREE, activeToolId, new THREE.Color(playerColor).getHex());
    localToolGroup.add(localToolMesh);
  }
  rebuildLocalTool();

  // Remote multiplayer players: id -> { group, toolMesh, toolId, name, color, targetPos, clearing, lastSeen }
  const remotePlayers = new Map();

  function upsertRemotePlayer(p) {
    if (!p || !p.id || p.id === playerId) return;
    let entry = remotePlayers.get(p.id);
    if (!entry) {
      const group = new THREE.Group();
      const toolMesh = createSnowToolMesh(THREE, p.tool || 'shovel', new THREE.Color(p.color || '#ffd166').getHex());
      const badge = createNameBadgeSprite(THREE, p.name || 'Thành viên TM', p.color || '#ffd166');
      group.add(toolMesh);
      group.add(badge);
      group.position.set(p.x || 0, p.y ?? -10, p.z || 5);
      group.visible = (p.y ?? -10) > -2;
      scene.add(group);
      entry = {
        group,
        toolMesh,
        badge,
        toolId: p.tool || 'shovel',
        name: p.name || 'Thành viên TM',
        color: p.color || '#ffd166',
        targetPos: new THREE.Vector3(p.x || 0, p.y ?? -10, p.z || 5),
        clearing: !!p.clearing,
        lastSeen: performance.now(),
      };
      remotePlayers.set(p.id, entry);
    } else {
      if (p.tool && p.tool !== entry.toolId) {
        entry.group.remove(entry.toolMesh);
        entry.toolMesh = createSnowToolMesh(THREE, p.tool, new THREE.Color(entry.color).getHex());
        entry.group.add(entry.toolMesh);
        entry.toolId = p.tool;
      }
      if (p.name && p.name !== entry.name) {
        entry.group.remove(entry.badge);
        entry.badge = createNameBadgeSprite(THREE, p.name, entry.color);
        entry.group.add(entry.badge);
        entry.name = p.name;
      }
      if (typeof p.x === 'number' && typeof p.y === 'number' && typeof p.z === 'number') {
        entry.targetPos.set(p.x, p.y, p.z);
        entry.group.visible = p.y > -2;
      }
      entry.clearing = !!p.clearing;
      entry.lastSeen = performance.now();
    }
  }

  function removeRemotePlayer(id) {
    const entry = remotePlayers.get(id);
    if (!entry) return;
    scene.remove(entry.group);
    remotePlayers.delete(id);
  }

  // Real-time SSE + POST sync (gracefully no-ops if static server)
  let serverOnline = false;
  let lastCursorSend = 0;
  const extraListeners = [];
  let cachedInitData = null;

  function postAction(payload) {
    if (!serverOnline) return;
    fetch('/api/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: playerId, ...payload }),
    }).catch(() => {});
  }

  function onServerEvent(eventName, handler) {
    extraListeners.push({ eventName, handler });
    if (eventName === 'init' && cachedInitData) {
      handler(cachedInitData);
    }
  }

  function dispatchExtra(eventName, data) {
    for (let i = 0; i < extraListeners.length; i++) {
      if (extraListeners[i].eventName === eventName) {
        try { extraListeners[i].handler(data); } catch {}
      }
    }
  }

  function connectRealtime() {
    try {
      const qs = new URLSearchParams({
        id: playerId,
        name: playerName,
        color: playerColor,
        tool: activeToolId,
      });
      const es = new EventSource(`/api/events?${qs.toString()}`);
      es.addEventListener('init', (ev) => {
        serverOnline = true;
        const data = JSON.parse(ev.data || '{}');
        cachedInitData = data;
        if (onOnlineCount) onOnlineCount(data.onlineCount || 1);
        (data.players || []).forEach(upsertRemotePlayer);
        if (Array.isArray(data.ornaments) && onRemoteOrnament) {
          onRemoteOrnament(null, data.ornaments);
        }
        if (data.world && fx?.hydrateWorldState) {
          fx.hydrateWorldState(data.world);
        }
        dispatchExtra('init', data);
      });
      es.addEventListener('join', (ev) => {
        const data = JSON.parse(ev.data || '{}');
        if (data.player) upsertRemotePlayer(data.player);
        if (onOnlineCount && data.onlineCount) onOnlineCount(data.onlineCount);
        dispatchExtra('join', data);
      });
      es.addEventListener('leave', (ev) => {
        const data = JSON.parse(ev.data || '{}');
        if (data.id) removeRemotePlayer(data.id);
        if (onOnlineCount && data.onlineCount !== undefined) onOnlineCount(data.onlineCount);
        dispatchExtra('leave', data);
      });
      ['avatar_move', 'throw_snowball', 'hit_player', 'build_snowman'].forEach((evt) => {
        es.addEventListener(evt, (ev) => {
          try { dispatchExtra(evt, JSON.parse(ev.data || '{}')); } catch {}
        });
      });
      es.addEventListener('cursor', (ev) => {
        const p = JSON.parse(ev.data || '{}');
        upsertRemotePlayer(p);
      });
      es.addEventListener('clear', (ev) => {
        const d = JSON.parse(ev.data || '{}');
        if (fx?.clearSnowAt) {
          fx.clearSnowAt(d.wx, d.wz, d.radius, d.strength, d.surfIdx);
          fx.spawnSnowSpray(d.wx, d.wy || 0.25, d.wz, 10);
        }
      });
      es.addEventListener('brush_tree', (ev) => {
        const d = JSON.parse(ev.data || '{}');
        if (typeof d.treeSnowLevel === 'number' && christmasTreeObj?.userData?.setTreeSnowLevel) {
          christmasTreeObj.userData.setTreeSnowLevel(d.treeSnowLevel);
          christmasTreeObj.userData.shakeTimer = 0.35;
          if (fx?.spawnSnowSpray) fx.spawnSnowSpray(-0.95, 1.85, 3.02, 16);
        } else {
          brushCompanyTree(d.amount || 0.32, false);
        }
      });
      es.addEventListener('ornament', (ev) => {
        const d = JSON.parse(ev.data || '{}');
        if (d.item && onRemoteOrnament) onRemoteOrnament(d.item, null);
      });
      es.onerror = () => {
        serverOnline = false;
      };
    } catch {
      serverOnline = false;
    }
  }
  connectRealtime();

  // Brush snow off ONLY the company Christmas tree
  function brushCompanyTree(amount = 0.34, broadcast = true) {
    if (!christmasTreeObj || !christmasTreeObj.userData?.setTreeSnowLevel) return false;
    const cur = christmasTreeObj.userData.treeSnowLevel || 0;
    const next = Math.max(0, cur - amount);
    christmasTreeObj.userData.setTreeSnowLevel(next);
    // Gentle shake animation trigger
    christmasTreeObj.userData.shakeTimer = 0.35;
    if (fx?.spawnSnowSpray) {
      fx.spawnSnowSpray(-0.95, 1.85, 3.02, cur > 0.05 ? 20 : 8);
    }
    if (broadcast) postAction({ type: 'brush_tree', amount });
    return cur > 0.01;
  }

  // Raycast helper against all snow surfaces (unlimited space!) + company Christmas tree
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const groundFallbackPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.05);
  const tmpPt = new THREE.Vector3();

  function pickSnowTarget(clientX, clientY) {
    ndc.x = (clientX / window.innerWidth) * 2 - 1;
    ndc.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);

    // 1. Check company Christmas tree first
    if (christmasTreeObj) {
      const treeHits = raycaster.intersectObject(christmasTreeObj, true);
      if (treeHits.length > 0) {
        return { kind: 'tree', point: treeHits[0].point.clone() };
      }
    }

    // 2. Check all snow surface meshes (road, sidewalk, porch, 3 roofs, green trash bin lid)
    const surfaces = fx?.snowSurfaces || [];
    const meshes = surfaces.map((s) => s.mesh);
    const hits = raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      const hitMesh = hits[0].object;
      const surfIdx = meshes.indexOf(hitMesh);
      return { kind: 'snow', point: hits[0].point.clone(), surfIdx };
    }

    // 3. Fallback horizontal ground plane so user can sweep anywhere even on freshly cleared bare asphalt
    if (raycaster.ray.intersectPlane(groundFallbackPlane, tmpPt)) {
      return { kind: 'snow', point: tmpPt.clone(), surfIdx: null };
    }
    return null;
  }

  let lastClearTime = 0;
  let swingPhase = 0;

  function performClearAt(clientX, clientY, force = false) {
    const hit = pickSnowTarget(clientX, clientY);
    if (!hit) return;

    localToolGroup.position.copy(hit.point);
    localToolGroup.visible = snowMode;

    const nowMs = performance.now();
    if (nowMs - lastCursorSend > 55) {
      lastCursorSend = nowMs;
      postAction({
        type: 'cursor',
        name: playerName,
        tool: activeToolId,
        x: Number(hit.point.x.toFixed(2)),
        y: Number(hit.point.y.toFixed(2)),
        z: Number(hit.point.z.toFixed(2)),
        clearing: isDragging,
      });
    }

    if (!isDragging && !force) return;
    if (!force && nowMs - lastClearTime < 45) return;
    lastClearTime = nowMs;

    const toolSpec = SNOW_TOOLS.find((t) => t.id === activeToolId) || SNOW_TOOLS[0];

    if (hit.kind === 'tree') {
      brushCompanyTree(activeToolId === 'duster' ? 0.45 : 0.25, true);
      clearedScore++;
      updateScoreBadge();
      return;
    }

    if (activeToolId === 'duster') return; // Duster is specialized for the company tree

    if (fx?.clearSnowAt) {
      const amt = fx.clearSnowAt(hit.point.x, hit.point.z, toolSpec.radius, toolSpec.strength, hit.surfIdx);
      fx.spawnSnowSpray(hit.point.x, hit.point.y, hit.point.z, activeToolId === 'pusher' ? 16 : 11);
      postAction({
        type: 'clear',
        wx: Number(hit.point.x.toFixed(2)),
        wy: Number(hit.point.y.toFixed(2)),
        wz: Number(hit.point.z.toFixed(2)),
        radius: toolSpec.radius,
        strength: toolSpec.strength,
        surfIdx: hit.surfIdx,
      });
      if (amt > 0.005) {
        clearedScore++;
        updateScoreBadge();
      }
    }
  }

  // Pointer listeners for snow-clearing mode:
  // Capture-phase left-click so OrbitControls never hijacks left-drag (and NEVER disable controls.enabled,
  // which would trigger animation.js's POV/ground camera lerp!). Right-drag & scroll still move/zoom freely.
  renderer.domElement.addEventListener(
    'pointerdown',
    (e) => {
      if (!snowMode || e.button !== 0) return;
      e.stopPropagation();
      isDragging = true;
      performClearAt(e.clientX, e.clientY, true);
    },
    { capture: true }
  );

  renderer.domElement.addEventListener('pointermove', (e) => {
    if (!snowMode) return;
    performClearAt(e.clientX, e.clientY, false);
  });

  window.addEventListener('pointerup', () => {
    if (!isDragging) return;
    isDragging = false;
  });

  // UI Wiring
  const scoreEl = document.getElementById('snow-score');
  function updateScoreBadge() {
    if (scoreEl) scoreEl.textContent = `${clearedScore}`;
  }

  function setSnowMode(enabled) {
    snowMode = !!enabled;
    localToolGroup.visible = snowMode;
    if (controls) {
      if (snowMode) {
        controls.enabled = true;
        controls.mouseButtons.LEFT = null;
        if (controls.touches) controls.touches.ONE = null;
      } else {
        controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
        if (controls.touches) controls.touches.ONE = THREE.TOUCH.ROTATE;
      }
    }
    if (!snowMode) {
      isDragging = false;
      postAction({ type: 'cursor', name: playerName, tool: activeToolId, x: 0, y: -10, z: 5, clearing: false });
    }
    const bar = document.getElementById('snow-toolbar');
    const toggleBtn = document.getElementById('btn-snow-mode');
    if (bar) bar.classList.toggle('open', snowMode);
    if (toggleBtn) toggleBtn.classList.toggle('active-mode', snowMode);
  }

  function setTool(toolId) {
    activeToolId = toolId;
    rebuildLocalTool();
    document.querySelectorAll('.snow-tool-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tool === toolId);
    });
  }

  function setPlayerName(name) {
    const clean = (name || '').trim().slice(0, 24);
    if (!clean) return;
    playerName = clean;
    try { localStorage.setItem('tm_player_name', clean); } catch {}
    postAction({ type: 'cursor', name: playerName, tool: activeToolId, x: localToolGroup.position.x, y: localToolGroup.visible ? localToolGroup.position.y : -10, z: localToolGroup.position.z, clearing: isDragging });
  }

  function sendOrnament(item) {
    postAction({ type: 'ornament', item });
  }

  // Smooth WASD / Arrow camera gliding while in snow-clearing mode (immune to Unikey via e.code)
  const snowKeys = {};
  window.addEventListener('blur', () => { for (const k in snowKeys) snowKeys[k] = false; });
  window.addEventListener('keydown', (e) => {
    if (!snowMode) return;
    if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
      snowKeys[e.code] = true;
    }
  });
  window.addEventListener('keyup', (e) => {
    snowKeys[e.code] = false;
  });

  const panFwd = new THREE.Vector3();
  const panRight = new THREE.Vector3();

  // Per-frame animation for local tool swing, WASD snow-cam gliding, remote player interpolation, and company tree shake
  function update(now, dt) {
    if (snowMode && controls) {
      let fwd = 0;
      let side = 0;
      if (snowKeys['KeyW'] || snowKeys['ArrowUp']) fwd += 1;
      if (snowKeys['KeyS'] || snowKeys['ArrowDown']) fwd -= 1;
      if (snowKeys['KeyD'] || snowKeys['ArrowRight']) side += 1;
      if (snowKeys['KeyA'] || snowKeys['ArrowLeft']) side -= 1;
      if (fwd !== 0 || side !== 0) {
        camera.getWorldDirection(panFwd);
        panFwd.y = 0;
        if (panFwd.lengthSq() > 0.0001) panFwd.normalize();
        panRight.crossVectors(panFwd, THREE.Object3D.DEFAULT_UP).normalize();
        const panSpeed = 9.5 * dt;
        const dx = (panFwd.x * fwd + panRight.x * side) * panSpeed;
        const dz = (panFwd.z * fwd + panRight.z * side) * panSpeed;
        camera.position.x = Math.max(-58, Math.min(58, camera.position.x + dx));
        camera.position.z = Math.max(0.5, Math.min(64, camera.position.z + dz));
        controls.target.x = Math.max(-55, Math.min(55, controls.target.x + dx));
        controls.target.z = Math.max(-4, Math.min(60, controls.target.z + dz));
      }
    }

    if (snowMode && localToolMesh) {
      if (isDragging) {
        swingPhase += dt * 16;
        localToolMesh.rotation.x = 0.32 + Math.sin(swingPhase) * 0.42;
        localToolMesh.rotation.z = Math.cos(swingPhase) * 0.16;
      } else {
        localToolMesh.rotation.x = THREE.MathUtils.lerp(localToolMesh.rotation.x, 0.32, Math.min(1, dt * 10));
        localToolMesh.rotation.z = THREE.MathUtils.lerp(localToolMesh.rotation.z, 0, Math.min(1, dt * 10));
      }
    }

    // Smoothly interpolate remote teammates' 3D tools
    for (const entry of remotePlayers.values()) {
      entry.group.position.lerp(entry.targetPos, Math.min(1, dt * 12));
      if (entry.clearing) {
        entry.toolMesh.rotation.x = 0.32 + Math.sin(now * 16) * 0.42;
      } else {
        entry.toolMesh.rotation.x = THREE.MathUtils.lerp(entry.toolMesh.rotation.x, 0.32, Math.min(1, dt * 8));
      }
    }

    // Company Christmas tree brush-shake feedback
    if (christmasTreeObj && christmasTreeObj.userData?.shakeTimer > 0) {
      christmasTreeObj.userData.shakeTimer = Math.max(0, christmasTreeObj.userData.shakeTimer - dt);
      const st = christmasTreeObj.userData.shakeTimer;
      christmasTreeObj.rotation.z = Math.sin(st * 45) * 0.055 * (st / 0.35);
    } else if (christmasTreeObj && Math.abs(christmasTreeObj.rotation.z) > 0.001) {
      christmasTreeObj.rotation.z = 0;
    }
  }

  return {
    setSnowMode,
    isSnowMode: () => snowMode,
    setTool,
    setPlayerName,
    getPlayerName: () => playerName,
    brushCompanyTree,
    sendOrnament,
    update,
    getNetwork: () => ({
      playerId,
      postAction,
      onServerEvent,
      getPlayerName: () => playerName,
    }),
  };
}
