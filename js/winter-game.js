/**
 * Target Media — 3D Multiplayer Winter Playground
 * Features:
 *  - Playable 3D Chibi Winter Avatar (WASD / Arrow keys movement)
 *  - Outfit Customizer (Coat color, Hat: Santa / Beanie / Antlers / None, Scarf color)
 *  - 3D Snowball Fight (Left-click to throw arcing snowball, 5 HP hearts -> Freeze/Die 3s -> Respawn!)
 *  - 3D Snowman Builder (Press B or button -> build persistent shared snowmen!)
 *  - 3D Sled Riding (Press E or button -> fast gliding sled with snow trail + drive-by snowball throwing!)
 */

const COAT_COLORS = {
  red: 0xd62839,
  green: 0x1f8a4c,
  blue: 0x2563eb,
  gold: 0xd97706,
  purple: 0x7c3aed,
  pink: 0xdb2777,
};

const SCARF_COLORS = {
  red: 0xe63946,
  gold: 0xfacc15,
  cyan: 0x38bdf8,
  white: 0xf8fafc,
};

function createAvatarBadge(THREE, name, hp = 10, dead = false) {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 132;
  const ctx = c.getContext('2d');

  // High-contrast pill with crisp gold border
  ctx.fillStyle = dead ? 'rgba(15, 38, 86, 0.94)' : 'rgba(8, 13, 28, 0.92)';
  ctx.strokeStyle = dead ? '#7dd3fc' : '#ffd166';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(12, 10, 456, 112, 28);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Bold readable player name with subtle dark drop-shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px "Nunito", "Segoe UI", Arial, sans-serif';
  ctx.fillText((name || 'Thành viên TM').slice(0, 18), 240, 44);
  ctx.restore();

  if (dead) {
    ctx.font = '800 26px "Segoe UI Emoji", Arial, sans-serif';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('🥶 Đóng băng... hồi sinh!', 240, 90);
  } else {
    ctx.font = '800 20px "Segoe UI Emoji", Arial, sans-serif';
    const hearts = '❤️'.repeat(Math.max(0, hp)) + '🖤'.repeat(Math.max(0, 10 - hp));
    ctx.fillText(hearts, 240, 90);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(2.35, 0.65, 1);
  sp.position.set(0, 2.2, 0);
  sp.renderOrder = 30;
  return sp;
}

function createSledMesh(THREE) {
  const sled = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xd4a36a, roughness: 0.55 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.8 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.7 });

  // Slatted wooden sled deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 1.32), deckMat);
  deck.position.set(0, 0.20, 0);
  sled.add(deck);

  // Red festive side rails
  [-0.36, 0.36].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 1.24), woodMat);
    rail.position.set(rx, 0.26, 0.02);
    sled.add(rail);

    // Steel runners underneath with curved front tips
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 1.48), steelMat);
    runner.position.set(rx, 0.035, 0.05);
    sled.add(runner);
    const tip = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 10, Math.PI * 0.75), steelMat);
    tip.rotation.y = Math.PI / 2;
    tip.position.set(rx, 0.14, 0.75);
    sled.add(tip);

    // Vertical struts connecting runner to deck
    [-0.42, 0.38].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.05), woodMat);
      strut.position.set(rx, 0.12, sz);
      sled.add(strut);
    });
  });

  // Front handlebar
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.74, 8), steelMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.34, 0.64);
  sled.add(bar);

  // =========================================================================
  // Cute Chibi Reindeer (Rudolph) pulling the sled in front!
  // =========================================================================
  const deer = new THREE.Group();
  deer.position.set(0, 0, 1.38);
  const furMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.7 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xd9b38c, roughness: 0.75 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.6 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1111, emissiveIntensity: 0.85, roughness: 0.25 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.7 });

  // Torso & belly
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.20, 0.44, 6, 10), furMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.56, 0);
  deer.add(body);

  // Festive red collar + jingle bell
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 6, 12), woodMat);
  collar.rotation.x = Math.PI * 0.35;
  collar.position.set(0, 0.66, 0.22);
  deer.add(collar);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), goldMat);
  bell.position.set(0, 0.54, 0.34);
  deer.add(bell);

  // Neck + Head + Glowing Rudolph Nose
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 0.32, 8), furMat);
  neck.position.set(0, 0.76, 0.26);
  neck.rotation.x = 0.25;
  deer.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), furMat);
  head.position.set(0, 0.94, 0.34);
  deer.add(head);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), bellyMat);
  snout.scale.set(1, 0.8, 1.35);
  snout.position.set(0, 0.90, 0.48);
  deer.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), noseMat);
  nose.position.set(0, 0.92, 0.59);
  deer.add(nose);

  // Eyes & Antlers
  [-0.08, 0.08].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), hoofMat);
    eye.position.set(side, 0.98, 0.46);
    deer.add(eye);

    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.32, 6), antlerMat);
    ant.position.set(side * 1.15, 1.16, 0.30);
    ant.rotation.z = -side * 3.8;
    ant.rotation.x = -0.2;
    deer.add(ant);
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.14, 5), antlerMat);
    prong.position.set(side * 1.65, 1.24, 0.34);
    prong.rotation.z = side * 3.2;
    deer.add(prong);
  });

  // Fluffy white tail
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
  tail.position.set(0, 0.64, -0.32);
  deer.add(tail);

  // 4 Galloping Legs
  const reindeerLegs = [];
  [
    [-0.12, 0.22],
    [0.12, 0.22],
    [-0.12, -0.22],
    [0.12, -0.22],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.46, 6), furMat);
    leg.position.set(lx, 0.24, lz);
    deer.add(leg);
    reindeerLegs.push(leg);
  });

  sled.add(deer);

  // Two golden harness reins connecting reindeer collar back to sled front
  [-0.22, 0.22].forEach((rx) => {
    const rein = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.92, 6), goldMat);
    rein.rotation.x = Math.PI / 2 - 0.18;
    rein.position.set(rx, 0.48, 1.02);
    sled.add(rein);
  });

  sled.userData.reindeerLegs = reindeerLegs;
  return sled;
}

function createChibiAvatar(THREE, outfit = {}) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const coatHex = COAT_COLORS[outfit.coat] || COAT_COLORS.red;
  const scarfHex = SCARF_COLORS[outfit.scarf] || SCARF_COLORS.gold;
  const hatType = outfit.hat || 'santa';

  const coatMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.55 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd5b5, roughness: 0.55 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.65 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: scarfHex, roughness: 0.65 });

  // Boots / Legs
  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.10, 0.24, 6, 8), darkMat);
  leftLeg.position.set(-0.14, 0.24, 0);
  bodyGroup.add(leftLeg);
  const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.10, 0.24, 6, 8), darkMat);
  rightLeg.position.set(0.14, 0.24, 0);
  bodyGroup.add(rightLeg);

  // Cozy winter coat torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.66, 12), coatMat);
  torso.position.y = 0.70;
  bodyGroup.add(torso);

  // Fluffy white coat hem trim
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.045, 6, 14), whiteMat);
  hem.rotation.x = Math.PI / 2;
  hem.position.y = 0.38;
  bodyGroup.add(hem);

  // Scarf around neck + trailing tail
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.058, 8, 14), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.02;
  bodyGroup.add(scarf);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.05), scarfMat);
  scarfTail.position.set(0.15, 0.88, 0.21);
  scarfTail.rotation.z = -0.18;
  bodyGroup.add(scarfTail);

  // Arms
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.28, 6, 8), coatMat);
  leftArm.position.set(-0.33, 0.76, 0);
  leftArm.rotation.z = 0.28;
  bodyGroup.add(leftArm);
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.28, 6, 8), coatMat);
  rightArm.position.set(0.33, 0.76, 0);
  rightArm.rotation.z = -0.28;
  bodyGroup.add(rightArm);

  // Head + cute eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), skinMat);
  head.position.y = 1.28;
  bodyGroup.add(head);

  [-0.09, 0.09].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), darkMat);
    eye.position.set(ex, 1.31, 0.23);
    bodyGroup.add(eye);
  });

  // Hat / Headgear
  if (hatType === 'santa') {
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 14), whiteMat);
    brim.rotation.x = Math.PI / 2;
    brim.position.y = 1.46;
    bodyGroup.add(brim);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.42, 12), new THREE.MeshStandardMaterial({ color: 0xd62839, roughness: 0.5 }));
    cone.position.set(0, 1.66, -0.02);
    cone.rotation.x = -0.16;
    bodyGroup.add(cone);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), whiteMat);
    pom.position.set(0, 1.86, -0.06);
    bodyGroup.add(pom);
  } else if (hatType === 'beanie') {
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), scarfMat);
    beanie.position.y = 1.34;
    bodyGroup.add(beanie);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), whiteMat);
    pom.position.y = 1.64;
    bodyGroup.add(pom);
  } else if (hatType === 'antlers') {
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
    [-1, 1].forEach((side) => {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.34, 6), antlerMat);
      stem.position.set(side * 0.16, 1.62, 0);
      stem.rotation.z = -side * 0.38;
      bodyGroup.add(stem);
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.18, 6), antlerMat);
      branch.position.set(side * 0.24, 1.68, 0.04);
      branch.rotation.z = side * 0.35;
      bodyGroup.add(branch);
    });
  }

  // Sled attached underneath (toggled visible when riding!)
  const sled = createSledMesh(THREE);
  sled.visible = false;
  root.add(sled);

  root.userData = { bodyGroup, leftLeg, rightLeg, leftArm, rightArm, sled };
  return root;
}

function createSnowmanMesh(THREE) {
  const g = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9 });
  const coalMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.8 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.6 });
  const twigMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.85 });

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), snowMat);
  b1.position.y = 0.38;
  g.add(b1);
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 10), snowMat);
  b2.position.y = 0.94;
  g.add(b2);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), snowMat);
  head.position.y = 1.38;
  g.add(head);

  // Scarf + Carrot nose + Coal eyes & buttons
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.045, 6, 12), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.19;
  g.add(scarf);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 8), carrotMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.38, 0.26);
  g.add(nose);

  [-0.08, 0.08].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), coalMat);
    eye.position.set(ex, 1.44, 0.19);
    g.add(eye);
  });
  [0.84, 0.98, 1.09].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), coalMat);
    btn.position.set(0, by, 0.29);
    g.add(btn);
  });

  // Stick arms
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.48, 6), twigMat);
    arm.position.set(side * 0.42, 1.02, 0);
    arm.rotation.z = -side * 1.15;
    g.add(arm);
  });

  return g;
}

export function createWinterPlayground({ THREE, scene, camera, renderer, controls, fx, snowGame }) {
  const net = snowGame.getNetwork();
  const playerId = net.playerId;

  let playMode = false;
  let onSled = false;
  let viewMode = 'first'; // First-person FPS mode only
  let hp = 10;
  let dead = false;
  let respawnTimer = 0;
  let kills = 0;

  // Smooth PUBG-style camera rig (Pointer Lock + ADS + 3rd/1st person) & jump physics
  let camYaw = 0; // 0 = looking toward -Z (Target Media building)
  let camPitch = 0.16;
  let camDist = 4.6;
  let pointerLocked = false;
  let aimingADS = false;
  const camGoalPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();

  let jumpOffset = 0;
  let jumpVel = 0;
  let isGrounded = true;
  let sledBank = 0;

  function lerpAngle(current, target, t) {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * t;
  }

  let outfit = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem('tm_avatar_outfit') || '{}');
      return { coat: saved.coat || 'red', hat: saved.hat || 'santa', scarf: saved.scarf || 'gold' };
    } catch {
      return { coat: 'red', hat: 'santa', scarf: 'gold' };
    }
  })();

  // Local player state
  const localPos = new THREE.Vector3((Math.random() - 0.5) * 4, 0.2, 6.2 + Math.random() * 2);
  const localVel = new THREE.Vector3();
  let localRotY = Math.PI;
  let localAvatar = null;
  let localBadge = null;

  function rebuildLocalAvatar() {
    if (localAvatar) scene.remove(localAvatar);
    localAvatar = createChibiAvatar(THREE, outfit);
    localBadge = createAvatarBadge(THREE, net.getPlayerName(), hp, dead);
    localAvatar.add(localBadge);
    localAvatar.position.copy(localPos);
    localAvatar.rotation.y = localRotY;
    localAvatar.userData.sled.visible = onSled;
    localAvatar.userData.bodyGroup.visible = false;
    if (localBadge) localBadge.visible = false;
    localAvatar.visible = playMode;
    scene.add(localAvatar);
  }
  rebuildLocalAvatar();

  function disposeBadge(badge) {
    if (!badge) return;
    if (badge.material?.map) badge.material.map.dispose();
    if (badge.material) badge.material.dispose();
  }

  function refreshLocalBadge() {
    if (!localAvatar) return;
    if (localBadge) {
      localAvatar.remove(localBadge);
      disposeBadge(localBadge);
    }
    localBadge = createAvatarBadge(THREE, net.getPlayerName(), hp, dead);
    localBadge.visible = false;
    localAvatar.add(localBadge);
  }

  // Remote players' avatars
  const remoteAvatars = new Map(); // id -> { mesh, badge, name, hp, dead, onSled, outfitKey, targetPos, targetRotY }

  function upsertRemoteAvatar(id, name, av) {
    if (!id || id === playerId || !av) return;
    if (!av.active) {
      const old = remoteAvatars.get(id);
      if (old) {
        scene.remove(old.mesh);
        remoteAvatars.delete(id);
      }
      return;
    }
    const outfitKey = JSON.stringify(av.outfit || {});
    let entry = remoteAvatars.get(id);
    if (!entry || entry.outfitKey !== outfitKey) {
      if (entry) scene.remove(entry.mesh);
      const mesh = createChibiAvatar(THREE, av.outfit || {});
      const badge = createAvatarBadge(THREE, name, av.hp ?? 10, !!av.dead);
      mesh.add(badge);
      mesh.position.set(av.x, av.y, av.z);
      mesh.rotation.y = av.rotY || 0;
      scene.add(mesh);
      entry = {
        mesh,
        badge,
        name,
        hp: av.hp ?? 10,
        dead: !!av.dead,
        onSled: !!av.onSled,
        outfitKey,
        targetPos: new THREE.Vector3(av.x, av.y, av.z),
        velX: av.vx || 0,
        velZ: av.vz || 0,
        targetRotY: av.rotY || 0,
      };
      remoteAvatars.set(id, entry);
    } else {
      entry.targetPos.set(av.x, av.y, av.z);
      entry.velX = av.vx || 0;
      entry.velZ = av.vz || 0;
      entry.targetRotY = av.rotY || 0;
      if (entry.hp !== (av.hp ?? 10) || entry.dead !== !!av.dead || entry.name !== name) {
        entry.hp = av.hp ?? 10;
        entry.dead = !!av.dead;
        entry.name = name;
        entry.mesh.remove(entry.badge);
        disposeBadge(entry.badge);
        entry.badge = createAvatarBadge(THREE, name, entry.hp, entry.dead);
        entry.mesh.add(entry.badge);
      }
      entry.onSled = !!av.onSled;
    }
    entry.mesh.userData.sled.visible = entry.onSled;
    entry.mesh.userData.bodyGroup.position.y = entry.onSled ? 0.24 : 0;
    entry.mesh.userData.bodyGroup.rotation.x = entry.dead ? -Math.PI / 2 : 0;
  }

  // Shared Snowmen
  const snowmen = [];
  const snowmanIds = new Set();
  function spawnSnowman(sm) {
    if (!sm || snowmanIds.has(sm.id)) return;
    snowmanIds.add(sm.id);
    const mesh = createSnowmanMesh(THREE);
    const yBase = Math.max(0.16, fx?.sampleSnowHeightAt?.(sm.x, sm.z) || 0.16);
    mesh.position.set(sm.x, yBase, sm.z);
    mesh.rotation.y = sm.rotY || 0;
    scene.add(mesh);
    snowmen.push({ id: sm.id, mesh, shake: 0, bornAt: performance.now() });
    if (fx?.spawnSnowSpray) fx.spawnSnowSpray(sm.x, yBase + 0.8, sm.z, 18);
  }

  function shatterSnowmanAtIndex(idx, broadcast = false) {
    const sm = snowmen[idx];
    if (!sm) return;
    const p = sm.mesh.position;
    if (fx?.spawnSnowSpray) fx.spawnSnowSpray(p.x, p.y + 0.85, p.z, 32);
    scene.remove(sm.mesh);
    snowmanIds.delete(sm.id);
    snowmen.splice(idx, 1);
    if (broadcast) {
      net.postAction({ type: 'destroy_snowman', snowmanId: sm.id, x: Number(p.x.toFixed(2)), z: Number(p.z.toFixed(2)) });
    }
  }

  function destroySnowmenNear(wx, wz, radius = 1.05, broadcast = false, respectGrace = false) {
    const nowMs = performance.now();
    for (let i = snowmen.length - 1; i >= 0; i--) {
      if (respectGrace && nowMs - (snowmen[i].bornAt || 0) < 1500) continue;
      const sp = snowmen[i].mesh.position;
      if (Math.hypot(sp.x - wx, sp.z - wz) <= radius) {
        shatterSnowmanAtIndex(i, broadcast);
      }
    }
  }

  // Hook snow-clearing so shoveling/raking over a snowman shatters & clears it too!
  if (fx && typeof fx.clear === 'function' && !fx._snowmanWrapped) {
    const origClear = fx.clear.bind(fx);
    fx.clear = (wx, wy, wz, radius, strength, surfIdx) => {
      destroySnowmenNear(wx, wz, (radius || 0.9) + 0.35, true);
      return origClear(wx, wy, wz, radius, strength, surfIdx);
    };
    fx._snowmanWrapped = true;
  }

  function buildSnowmanHere() {
    if (!playMode || dead) return;
    const dist = onSled ? 3.0 : 2.1;
    const fxX = localPos.x - Math.sin(camYaw) * dist;
    const fxZ = localPos.z - Math.cos(camYaw) * dist;
    const sm = { id: `local_${Date.now()}`, x: Number(fxX.toFixed(2)), z: Number(fxZ.toFixed(2)), rotY: camYaw };
    spawnSnowman(sm);
    net.postAction({ type: 'build_snowman', x: sm.x, z: sm.z, rotY: sm.rotY });
  }

  // Kill-feed toast helper
  const feedEl = document.getElementById('game-kill-feed');
  let feedTimeout = null;
  function showFeed(msg) {
    if (!feedEl) return;
    feedEl.textContent = msg;
    feedEl.style.display = 'block';
    clearTimeout(feedTimeout);
    feedTimeout = setTimeout(() => {
      feedEl.style.display = 'none';
    }, 3800);
  }

  // 3D Snowball Projectiles
  const snowballs = [];
  const snowballGeo = new THREE.SphereGeometry(0.13, 10, 8);
  const snowballMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xbae6fd,
    emissiveIntensity: 0.25,
    roughness: 0.75,
  });

  function spawnSnowball({ ownerId, ownerName, sx, sy, sz, vx, vy, vz }) {
    if (snowballs.length >= 60) {
      const oldest = snowballs.shift();
      if (oldest) scene.remove(oldest.mesh);
    }
    const mesh = new THREE.Mesh(snowballGeo, snowballMat);
    mesh.position.set(sx, sy, sz);
    scene.add(mesh);
    snowballs.push({ ownerId, ownerName, mesh, vx, vy, vz, age: 0 });
  }

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.0);
  const aimPt = new THREE.Vector3();

  function throwSnowballAtCrosshair() {
    if (!playMode || dead) return;
    const sx = localPos.x;
    const sy = localPos.y + (onSled ? 1.38 : 1.22);
    const sz = localPos.z;

    // Convergent PUBG-style aiming: aim from player hand directly to the 3D point under the center '+' crosshair!
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir).normalize();
    const targetPt = camera.position.clone().addScaledVector(camDir, 26);

    const dx = targetPt.x - sx;
    const dy = targetPt.y - sy;
    const dz = targetPt.z - sz;
    const len = Math.max(0.01, Math.hypot(dx, dy, dz));
    const speed = 27.0;
    const vx = (dx / len) * speed;
    const vy = (dy / len) * speed + 3.0;
    const vz = (dz / len) * speed;
    localRotY = Math.atan2(dx, dz);

    spawnSnowball({ ownerId: playerId, ownerName: net.getPlayerName(), sx, sy, sz, vx, vy, vz });
    net.postAction({
      type: 'throw_snowball',
      sx: Number(sx.toFixed(2)),
      sy: Number(sy.toFixed(2)),
      sz: Number(sz.toFixed(2)),
      vx: Number(vx.toFixed(2)),
      vy: Number(vy.toFixed(2)),
      vz: Number(vz.toFixed(2)),
    });
  }

  // Handle incoming multiplayer events
  net.onServerEvent('init', (data) => {
    (data.players || []).forEach((p) => {
      if (p.avatar) upsertRemoteAvatar(p.id, p.name, p.avatar);
    });
    (data.world?.snowmen || []).forEach(spawnSnowman);
  });
  net.onServerEvent('leave', (data) => {
    const old = remoteAvatars.get(data.id);
    if (old) {
      scene.remove(old.mesh);
      remoteAvatars.delete(data.id);
    }
  });
  net.onServerEvent('avatar_move', (d) => upsertRemoteAvatar(d.id, d.name, d.avatar));
  net.onServerEvent('throw_snowball', (d) => {
    spawnSnowball({
      ownerId: d.id,
      ownerName: d.name,
      sx: d.sx, sy: d.sy, sz: d.sz,
      vx: d.vx, vy: d.vy, vz: d.vz,
    });
  });
  net.onServerEvent('build_snowman', (sm) => spawnSnowman(sm));
  net.onServerEvent('destroy_snowman', (d) => {
    for (let i = snowmen.length - 1; i >= 0; i--) {
      const s = snowmen[i];
      if ((d.snowmanId && s.id === d.snowmanId) || Math.hypot(s.mesh.position.x - d.x, s.mesh.position.z - d.z) < 1.15) {
        shatterSnowmanAtIndex(i, false);
      }
    }
  });
  net.onServerEvent('clear', (d) => {
    if (d && typeof d.wx === 'number' && typeof d.wz === 'number') {
      destroySnowmenNear(d.wx, d.wz, (d.radius || 0.9) + 0.35, false);
    }
  });
  net.onServerEvent('hit_player', (d) => {
    if (d.targetId === playerId && playMode) {
      // Sync authoritative HP & dead state from server (anti-F12)
      hp = typeof d.hp === 'number' ? d.hp : Math.max(0, hp - 1);
      if (fx?.spawnSnowSpray) fx.spawnSnowSpray(localPos.x, localPos.y + 1.0, localPos.z, 22);
      if (d.dead || hp <= 0) {
        dead = true;
        respawnTimer = 3.2;
        showFeed(`🥶 ${d.attackerName} vừa hạ gục bạn bằng 10 cầu tuyết! Hồi sinh sau 3 giây...`);
      } else {
        showFeed(`❄️ Bạn vừa trúng cầu tuyết của ${d.attackerName}! (Còn ${hp}/10 ❤️)`);
      }
      refreshLocalBadge();
    }
  });

  // Keyboard controls using hardware e.code (immune to Vietnamese Unikey/Telex IME & CapsLock!)
  const keys = {};
  function clearKeys() {
    for (const k in keys) keys[k] = false;
  }
  window.addEventListener('blur', clearKeys);
  window.addEventListener('keydown', (e) => {
    if (!playMode) return;
    if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
    const code = e.code;
    if (code === 'Space') {
      e.preventDefault();
      if (isGrounded && !dead) {
        jumpVel = onSled ? 5.8 : 6.9;
        isGrounded = false;
      }
      return;
    }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    keys[code] = true;
    if (!e.repeat) {
      if (code === 'KeyE') toggleSled();
      if (code === 'KeyB') buildSnowmanHere();
    }
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // PUBG-style Pointer Lock mouse controls:
  // Click canvas -> lock mouse & track aim 360°; Left-click -> throw snowball; Right-hold -> ADS zoom; Wheel -> 3rd-person dist
  document.addEventListener('pointerlockchange', () => {
    pointerLocked = document.pointerLockElement === renderer.domElement;
    if (!pointerLocked) {
      clearKeys();
      aimingADS = false;
    }
    const hint = document.getElementById('game-lock-hint');
    if (hint) hint.style.display = playMode && !pointerLocked ? 'block' : 'none';
  });

  renderer.domElement.addEventListener('contextmenu', (e) => {
    if (playMode) e.preventDefault();
  });
  renderer.domElement.addEventListener(
    'pointerdown',
    (e) => {
      if (!playMode || snowGame.isSnowMode()) return;
      if (e.button === 2) {
        aimingADS = true;
        e.stopPropagation();
        return;
      }
      if (e.button === 0) {
        e.stopPropagation();
        if (!pointerLocked && renderer.domElement.requestPointerLock) {
          renderer.domElement.requestPointerLock();
          return;
        }
        throwSnowballAtCrosshair();
      }
    },
    { capture: true }
  );
  document.addEventListener('mousemove', (e) => {
    if (!playMode) return;
    const locked = document.pointerLockElement === renderer.domElement;
    if (!locked) return;
    const mx = e.movementX || 0;
    const my = e.movementY || 0;
    // Ignore Chrome/Windows occasional pointer-lock spike glitch
    if (Math.abs(mx) > 280 || Math.abs(my) > 280) return;
    const sens = aimingADS ? 0.0017 : 0.0026;
    camYaw -= mx * sens;
    camPitch = Math.max(-0.72, Math.min(0.72, camPitch + my * sens));
  });
  window.addEventListener('pointerup', (e) => {
    if (e.button === 2) aimingADS = false;
  });
  renderer.domElement.addEventListener(
    'wheel',
    (e) => {
      if (!playMode || viewMode !== 'third') return;
      e.preventDefault();
      camDist = Math.max(2.6, Math.min(8.5, camDist + e.deltaY * 0.0035));
    },
    { passive: false }
  );

  let lastAvatarSend = 0;
  function sendAvatarState(force = false) {
    const now = performance.now();
    if (!force && now - lastAvatarSend < 60) return;
    lastAvatarSend = now;
    net.postAction({
      type: 'avatar_move',
      name: net.getPlayerName(),
      active: playMode,
      x: Number(localPos.x.toFixed(2)),
      y: Number(localPos.y.toFixed(2)),
      z: Number(localPos.z.toFixed(2)),
      vx: Number(localVel.x.toFixed(2)),
      vz: Number(localVel.z.toFixed(2)),
      rotY: Number(localRotY.toFixed(2)),
      hp,
      dead,
      onSled,
      outfit,
    });
  }

  function updateViewUI() {
    const crosshair = document.getElementById('game-crosshair');
    const hint = document.getElementById('game-lock-hint');
    if (crosshair) crosshair.style.display = playMode ? 'block' : 'none';
    if (hint) hint.style.display = playMode && !pointerLocked ? 'block' : 'none';
    if (localAvatar) {
      localAvatar.visible = playMode;
      localAvatar.userData.bodyGroup.visible = false;
      if (localBadge) localBadge.visible = false;
      localAvatar.userData.sled.visible = onSled;
    }
  }

  function toggleViewMode() {}

  function setPlayMode(enabled) {
    playMode = !!enabled;
    if (playMode && snowGame.isSnowMode()) snowGame.setSnowMode(false);
    aimingADS = false;
    if (!playMode && document.pointerLockElement === renderer.domElement && document.exitPointerLock) {
      document.exitPointerLock();
    } else if (playMode && renderer.domElement.requestPointerLock) {
      try { renderer.domElement.requestPointerLock(); } catch {}
    }
    if (controls) {
      if (playMode) {
        // Disable OrbitControls so our PUBG-style 1st/3rd-person camera has full control
        controls.enabled = false;
      } else if (!snowGame.isSnowMode()) {
        controls.enabled = true;
        controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
        controls.target.set(localPos.x, localPos.y + 1.4, localPos.z);
        controls.update();
      }
    }
    updateViewUI();
    const bar = document.getElementById('game-toolbar');
    const btn = document.getElementById('btn-play-mode');
    if (bar) bar.classList.toggle('open', playMode);
    if (btn) btn.classList.toggle('active-mode', playMode);
    sendAvatarState(true);
  }

  function toggleSled() {
    if (!playMode) return;
    onSled = !onSled;
    if (localAvatar) {
      localAvatar.userData.sled.visible = onSled;
      localAvatar.userData.bodyGroup.position.y = onSled ? 0.24 : 0;
    }
    const sledBtn = document.getElementById('btn-toggle-sled');
    if (sledBtn) {
      sledBtn.textContent = onSled ? '🛷 Xuống xe trượt (E)' : '🛷 Lên xe trượt tuyết (E)';
      sledBtn.classList.toggle('active', onSled);
    }
    sendAvatarState(true);
  }

  function setOutfit(patch) {
    outfit = { ...outfit, ...patch };
    try { localStorage.setItem('tm_avatar_outfit', JSON.stringify(outfit)); } catch {}
    rebuildLocalAvatar();
    sendAvatarState(true);
  }

  // Per-frame physics, movement, snowball flight & hit detection
  let sledTrailTimer = 0;

  function update(now, dt) {
    if (playMode && localAvatar) {
      if (dead) {
        respawnTimer -= dt;
        localAvatar.userData.bodyGroup.rotation.x = -Math.PI / 2;
        if (respawnTimer <= 0) {
          dead = false;
          hp = 10;
          localPos.set((Math.random() - 0.5) * 14, 0.2, 6.5 + Math.random() * 6.0);
          localAvatar.userData.bodyGroup.rotation.x = 0;
          refreshLocalBadge();
          showFeed('✨ Bạn đã hồi sinh đầy 10 ❤️ — Tiếp tục ném tuyết nào!');
          sendAvatarState(true);
        }
      } else {
        // Smooth Arrow-key aim rotation (great for laptop touchpad users when Windows Palm Rejection blocks touchpad during WASD!)
        const keyTurnSpeed = 2.1;
        if (keys['ArrowLeft']) camYaw += keyTurnSpeed * dt;
        if (keys['ArrowRight']) camYaw -= keyTurnSpeed * dt;
        if (keys['ArrowUp']) camPitch = Math.max(-0.72, camPitch - 1.4 * dt);
        if (keys['ArrowDown']) camPitch = Math.min(0.72, camPitch + 1.4 * dt);

        // Smooth camera-relative movement (WASD hardware e.code — zero Unikey/Telex lag or stuck keys!)
        let inputFwd = 0;
        let inputRight = 0;
        if (keys['KeyW']) inputFwd += 1;
        if (keys['KeyS']) inputFwd -= 1;
        if (keys['KeyD']) inputRight += 1;
        if (keys['KeyA']) inputRight -= 1;

        const fwdX = -Math.sin(camYaw);
        const fwdZ = -Math.cos(camYaw);
        const rightX = Math.cos(camYaw);
        const rightZ = -Math.sin(camYaw);

        let moveX = fwdX * inputFwd + rightX * inputRight;
        let moveZ = fwdZ * inputFwd + rightZ * inputRight;

        const sprinting = !!(keys['ShiftLeft'] || keys['ShiftRight']);
        const maxSpeed = onSled ? (sprinting ? 15.5 : 8.5) : (sprinting ? 9.2 : 4.8);
        const accelRate = onSled ? 6.5 : 15.0;
        const dampRate = onSled ? 2.4 : 11.0;
        const turnRate = onSled ? 7.5 : 15.0;

        if (moveX !== 0 || moveZ !== 0) {
          const len = Math.hypot(moveX, moveZ);
          moveX /= len;
          moveZ /= len;
          const kAccel = 1 - Math.exp(-accelRate * dt);
          localVel.x += (moveX * maxSpeed - localVel.x) * kAccel;
          localVel.z += (moveZ * maxSpeed - localVel.z) * kAccel;
          const targetRot = Math.atan2(localVel.x, localVel.z);
          localRotY = lerpAngle(localRotY, targetRot, 1 - Math.exp(-turnRate * dt));
        } else {
          const kDamp = Math.exp(-dampRate * dt);
          localVel.x *= kDamp;
          localVel.z *= kDamp;
          // In PUBG mode, when aiming/idle face the camera forward direction smoothly
          if (pointerLocked) {
            const aimRot = Math.atan2(fwdX, fwdZ);
            localRotY = lerpAngle(localRotY, aimRot, 1 - Math.exp(-8 * dt));
          }
        }

        // Subtle sled banking when steering
        const targetBank = onSled ? -inputRight * 0.16 : 0;
        sledBank += (targetBank - sledBank) * (1 - Math.exp(-8 * dt));
        localAvatar.userData.bodyGroup.rotation.z = sledBank;

        // Jump physics (Spacebar)
        if (!isGrounded) {
          jumpVel -= 20.0 * dt;
          jumpOffset += jumpVel * dt;
          if (jumpOffset <= 0) {
            jumpOffset = 0;
            jumpVel = 0;
            isGrounded = true;
          }
        }

        localPos.x = Math.max(-55.0, Math.min(55.0, localPos.x + localVel.x * dt));
        localPos.z = Math.max(3.2, Math.min(62.0, localPos.z + localVel.z * dt));
        const snowY = Math.max(0.16, fx?.sampleSnowHeightAt?.(localPos.x, localPos.z) || 0.16);
        localPos.y = snowY + jumpOffset;

        localAvatar.position.copy(localPos);
        localAvatar.rotation.y = localRotY;

        // Smooth 1st-Person FPS Camera + ADS right-click FOV zoom + Sprint speed FOV rush
        const targetFov = aimingADS ? 30 : (sprinting && (inputFwd !== 0 || inputRight !== 0) ? 52 : 44);
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-14 * dt));
          camera.updateProjectionMatrix();
        }
        const lookDist = 16;
        const aimDirX = -Math.sin(camYaw) * Math.cos(camPitch);
        const aimDirY = -Math.sin(camPitch);
        const aimDirZ = -Math.cos(camYaw) * Math.cos(camPitch);
        const eyeY = localPos.y + (onSled ? 1.54 : 1.34);
        camera.position.set(localPos.x, eyeY, localPos.z);
        camLookAt.set(
          localPos.x + aimDirX * lookDist,
          eyeY + aimDirY * lookDist,
          localPos.z + aimDirZ * lookDist
        );
        camera.lookAt(camLookAt);

        const speed = Math.hypot(localVel.x, localVel.z);
        if (!onSled && speed > 0.25) {
          const walk = Math.sin(now * 12) * 0.45;
          localAvatar.userData.leftLeg.rotation.x = walk;
          localAvatar.userData.rightLeg.rotation.x = -walk;
          localAvatar.userData.leftArm.rotation.x = -walk * 0.7;
          localAvatar.userData.rightArm.rotation.x = walk * 0.7;
        } else {
          localAvatar.userData.leftLeg.rotation.x = 0;
          localAvatar.userData.rightLeg.rotation.x = 0;
        }

        // Sled snow spray trail + reindeer galloping + smash snowmen on collision!
        if (onSled) {
          const rLegs = localAvatar.userData.sled?.userData?.reindeerLegs;
          if (rLegs && rLegs.length === 4) {
            const gallop = speed > 0.3 ? Math.sin(now * 16) * 0.55 : 0;
            rLegs[0].rotation.x = gallop;
            rLegs[1].rotation.x = gallop * 0.85;
            rLegs[2].rotation.x = -gallop;
            rLegs[3].rotation.x = -gallop * 0.85;
          }
          if (speed > 1.5) {
            sledTrailTimer += dt;
            if (sledTrailTimer > 0.08) {
              sledTrailTimer = 0;
              if (fx?.spawnSnowSpray) {
                fx.spawnSnowSpray(localPos.x - Math.sin(localRotY) * 0.5, localPos.y + 0.05, localPos.z - Math.cos(localRotY) * 0.5, 4);
              }
            }
            // Smash any snowman hit by the reindeer/sled (respecting 1.5s spawn grace period)
            const hitX = localPos.x + Math.sin(localRotY) * 0.85;
            const hitZ = localPos.z + Math.cos(localRotY) * 0.85;
            destroySnowmenNear(hitX, hitZ, 1.15, true, true);
          }
        }

        if (speed > 0.05) sendAvatarState(false);
      }
    }

    // Smoothly predict & interpolate remote players (60 FPS dead-reckoning + smooth yaw + leg/reindeer animation)
    const rLerp = 1 - Math.exp(-14 * dt);
    for (const entry of remoteAvatars.values()) {
      entry.targetPos.x += (entry.velX || 0) * dt;
      entry.targetPos.z += (entry.velZ || 0) * dt;
      entry.mesh.position.lerp(entry.targetPos, rLerp);
      entry.mesh.rotation.y = lerpAngle(entry.mesh.rotation.y, entry.targetRotY, rLerp);
      const rSpeed = Math.hypot(entry.velX || 0, entry.velZ || 0);
      if (entry.onSled) {
        const rLegs = entry.mesh.userData.sled?.userData?.reindeerLegs;
        if (rLegs && rLegs.length === 4) {
          const gallop = rSpeed > 0.3 ? Math.sin(now * 16) * 0.55 : 0;
          rLegs[0].rotation.x = gallop;
          rLegs[1].rotation.x = gallop * 0.85;
          rLegs[2].rotation.x = -gallop;
          rLegs[3].rotation.x = -gallop * 0.85;
        }
      } else if (rSpeed > 0.25) {
        const walk = Math.sin(now * 12) * 0.45;
        entry.mesh.userData.leftLeg.rotation.x = walk;
        entry.mesh.userData.rightLeg.rotation.x = -walk;
      } else {
        entry.mesh.userData.leftLeg.rotation.x = 0;
        entry.mesh.userData.rightLeg.rotation.x = 0;
      }
    }

    // Snowmen hit shake
    for (let i = 0; i < snowmen.length; i++) {
      const sm = snowmen[i];
      if (sm.shake > 0) {
        sm.shake = Math.max(0, sm.shake - dt);
        sm.mesh.rotation.z = Math.sin(sm.shake * 42) * 0.12 * (sm.shake / 0.35);
      } else {
        sm.mesh.rotation.z = 0;
      }
    }

    // Update flying snowballs & hit detection
    for (let i = snowballs.length - 1; i >= 0; i--) {
      const sb = snowballs[i];
      sb.age += dt;
      sb.vy -= 10.5 * dt;
      sb.mesh.position.x += sb.vx * dt;
      sb.mesh.position.y += sb.vy * dt;
      sb.mesh.position.z += sb.vz * dt;

      let hit = false;

      // Check hit against remote players (authoritative from thrower's client)
      if (sb.ownerId === playerId) {
        for (const [rid, rEntry] of remoteAvatars.entries()) {
          if (rEntry.dead) continue;
          const rp = rEntry.mesh.position;
          const dx = sb.mesh.position.x - rp.x;
          const dy = sb.mesh.position.y - (rp.y + 0.9);
          const dz = sb.mesh.position.z - rp.z;
          if (dx * dx + dy * dy + dz * dz < 0.88 * 0.88) {
            hit = true;
            if (fx?.spawnSnowSpray) fx.spawnSnowSpray(rp.x, rp.y + 1.0, rp.z, 22);
            net.postAction({ type: 'hit_player', targetId: rid, attackerName: net.getPlayerName() });
            if (rEntry.hp <= 1) {
              kills++;
              const kEl = document.getElementById('game-kills');
              if (kEl) kEl.textContent = String(kills);
              showFeed(`🎯 Bạn vừa hạ gục ${rEntry.name} bằng cầu tuyết! ❄️`);
            }
            break;
          }
        }
      }

      // Check hit against snowmen for fun interactive bounce!
      if (!hit) {
        for (let m = 0; m < snowmen.length; m++) {
          const sp = snowmen[m].mesh.position;
          const d2 = (sb.mesh.position.x - sp.x) ** 2 + (sb.mesh.position.z - sp.z) ** 2;
          if (d2 < 0.55 * 0.55 && sb.mesh.position.y < sp.y + 1.65) {
            hit = true;
            snowmen[m].shake = 0.35;
            if (fx?.spawnSnowSpray) fx.spawnSnowSpray(sp.x, sp.y + 1.0, sp.z, 14);
            break;
          }
        }
      }

      // Ground impact or timeout
      if (hit || sb.mesh.position.y <= 0.15 || sb.age > 4.2) {
        if (!hit && fx?.spawnSnowSpray) {
          fx.spawnSnowSpray(sb.mesh.position.x, Math.max(0.2, sb.mesh.position.y), sb.mesh.position.z, 10);
        }
        scene.remove(sb.mesh);
        snowballs.splice(i, 1);
      }
    }
  }

  return {
    setPlayMode,
    isPlayMode: () => playMode,
    toggleViewMode,
    toggleSled,
    buildSnowmanHere,
    destroySnowmenNear,
    setOutfit,
    getOutfit: () => outfit,
    refreshLocalBadge,
    update,
  };
}
