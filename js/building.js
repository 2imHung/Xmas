/**
 * Target Media HQ — 3D Pixar Cartoon Architectural Environment
 * 156 Hoàng Trọng Mậu, KDC Him Lam, P. Tân Hưng, TP.HCM
 *
 * Art Direction:
 * - Soft rounded 3D Pixar/Disney cartoon forms, smooth matte-clay shading
 * - Warm cozy golden-amber lighting, vibrant colors, playful chunky proportions
 * - Lightweight 60 FPS (no MeshPhysicalMaterial/transmission, max 3 PointLights,
 *   zero per-frame allocations in update(t))
 *
 * Coordinate Contract:
 * - Building front center: x = 0, z = 2.5 (facing +Z)
 * - Ground level: y = 0
 * - Total building height: ~12 units
 *
 * Exports:
 *   export function createTargetMediaEnvironment(THREE)
 *   -> { group, update(t), lights }
 */

export function createTargetMediaEnvironment(THREE) {
  const group = new THREE.Group();
  group.name = 'TargetMediaEnvironment';

  const lights = {
    porch: [],
    lobby: null,
    sign: null,
    streetLamp: null,
    all: [],
  };

  // Shared phase-bucket animated material entries (zero per-frame allocations)
  const animatedFairyBulbs = [];
  const animatedTreeBulbs = [];
  let signEmissiveMat = null;

  // =========================================================================
  // 1. STYLIZED PIXAR-CARTOON PROCEDURAL TEXTURES
  // =========================================================================

  function createStylizedTravertineTexture() {
    const w = 512;
    const h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    // Warm creamy-caramel Pixar matte-clay travertine base
    ctx.fillStyle = '#e5cfa8';
    ctx.fillRect(0, 0, w, h);

    // Soft painterly horizontal strata bands
    const bands = [
      { y: 0, h: 64, c: '#ebd8b7' },
      { y: 64, h: 64, c: '#dfc498' },
      { y: 128, h: 64, c: '#e8d3ae' },
      { y: 192, h: 64, c: '#d8ba8c' },
      { y: 256, h: 64, c: '#ead7b5' },
      { y: 320, h: 64, c: '#dfc396' },
      { y: 384, h: 64, c: '#e7d2ad' },
      { y: 448, h: 64, c: '#d9bc8f' },
    ];
    bands.forEach((b) => {
      ctx.fillStyle = b.c;
      ctx.fillRect(0, b.y, w, b.h);
      // Soft rounded seam line
      ctx.fillStyle = 'rgba(130, 96, 62, 0.28)';
      ctx.fillRect(0, b.y, w, 3);
      ctx.fillStyle = 'rgba(255, 246, 228, 0.35)';
      ctx.fillRect(0, b.y + 3, w, 2);
    });

    // Gentle stylized wave veins
    for (let i = 0; i < 28; i++) {
      const y = (i / 28) * h + 8;
      ctx.strokeStyle =
        i % 2 === 0 ? 'rgba(255, 245, 225, 0.32)' : 'rgba(168, 128, 86, 0.2)';
      ctx.lineWidth = 4 + (i % 3) * 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.33, y + 6, w * 0.66, y - 6, w, y + 2);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function createCartoonSignboardTexture() {
    const w = 2048;
    const h = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    function drawWaveAndContacts() {
      // Vibrant Pixar crimson curved bottom wave (back highlight wave)
      ctx.beginPath();
      ctx.moveTo(0, h * 0.66);
      ctx.bezierCurveTo(w * 0.35, h * 0.68, w * 0.72, h * 0.56, w, h * 0.36);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      const waveBack = ctx.createLinearGradient(0, h * 0.38, w, h);
      waveBack.addColorStop(0, '#e63240');
      waveBack.addColorStop(1, '#b81d2a');
      ctx.fillStyle = waveBack;
      ctx.fill();

      // Main rich crimson wave
      ctx.beginPath();
      ctx.moveTo(0, h * 0.69);
      ctx.bezierCurveTo(w * 0.38, h * 0.71, w * 0.74, h * 0.61, w, h * 0.42);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      const waveFront = ctx.createLinearGradient(0, h * 0.46, w, h);
      waveFront.addColorStop(0, '#c41e2b');
      waveFront.addColorStop(0.55, '#d42634');
      waveFront.addColorStop(1, '#9c1420');
      ctx.fillStyle = waveFront;
      ctx.fill();

      // Contact details on crimson wave
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      // Map pin
      const pinX = 128;
      const pinY = 785;
      ctx.save();
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(pinX, pinY - 12, 18, Math.PI, 0);
      ctx.lineTo(pinX, pinY + 24);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pinX, pinY - 12, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.font = '600 54px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(
        '156 Hoàng Trọng Mậu, KDC Him Lam, P. Tân Hưng, TP.HCM',
        176,
        804
      );

      // Phone icon
      const phX = 128;
      const phY = 900;
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(phX, phY, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b81d2a';
      ctx.font = 'bold 28px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('☎', phX, phY + 2);
      ctx.restore();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = '600 54px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('(028) 3920 9681', 176, 918);

      // Globe icon
      const glX = 1225;
      const glY = 900;
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(glX, glY, 23, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(glX, glY, 11, 23, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(glX - 23, glY);
      ctx.lineTo(glX + 23, glY);
      ctx.stroke();
      ctx.restore();

      ctx.font = '600 54px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('www.targetmedia.vn', 1272, 918);
    }

    function drawFallbackBrand() {
      // Clean white top backdrop
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);

      // Fallback logo & text while official image loads
      const logoCx = 335;
      const logoCy = 340;
      const logoR = 165;
      ctx.save();
      ctx.strokeStyle = '#dc2634';
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.arc(logoCx, logoCy, logoR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.translate(logoCx, logoCy);
      ctx.fillStyle = '#dc2634';
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3 - 0.18);
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(20, -34);
        ctx.lineTo(6, -118);
        ctx.lineTo(-10, -40);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#dc2634';
      ctx.font = '800 228px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('Target', 555, 392);
      ctx.fillStyle = '#e03c48';
      ctx.font = '400 222px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('Media', 1272, 392);
      ctx.fillStyle = '#5e6472';
      ctx.font = '600 50px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('Keeping innovative, Moving ahead', 1055, 458);

      drawWaveAndContacts();
    }

    drawFallbackBrand();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;

    // Load official Target Media brand logo onto the white top half
    const logoImg = new Image();
    logoImg.crossOrigin = 'anonymous';
    logoImg.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);

      // Fit official logo cleanly inside the top white region (preserve aspect ratio)
      const maxW = w * 0.88;
      const maxH = h * 0.52;
      const scale = Math.min(maxW / logoImg.naturalWidth, maxH / logoImg.naturalHeight);
      const dw = logoImg.naturalWidth * scale;
      const dh = logoImg.naturalHeight * scale;
      const dx = (w - dw) / 2;
      const dy = (h * 0.60 - dh) / 2 + 12;
      ctx.drawImage(logoImg, dx, dy, dw, dh);

      // Re-draw crisp crimson wave & contact details on top
      drawWaveAndContacts();
      tex.needsUpdate = true;
    };
    logoImg.src = './assets/targetmedia-logo.jpg';

    return tex;
  }

  function createStylizedSidewalkTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#6f7991';
    ctx.fillRect(0, 0, size, size);

    const step = size / 4;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const shade = (r + c) % 2 === 0 ? '#78839c' : '#6b758d';
        ctx.fillStyle = shade;
        roundRect(ctx, c * step + 5, r * step + 5, step - 10, step - 10, 12);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(9, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // =========================================================================
  // 2. SHARED PIXAR MATTE-CLAY MATERIALS (100% MeshStandardMaterial / Basic)
  // =========================================================================
  const travertineMat = new THREE.MeshStandardMaterial({
    map: createStylizedTravertineTexture(),
    roughness: 0.62,
    metalness: 0.04,
  });

  const navyFacadeMat = new THREE.MeshStandardMaterial({
    color: 0x263554,
    roughness: 0.42,
    metalness: 0.18,
  });

  const navyTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1b263d,
    roughness: 0.5,
    metalness: 0.25,
  });

  const warmCreamMat = new THREE.MeshStandardMaterial({
    color: 0xfff3de,
    roughness: 0.68,
    metalness: 0.02,
  });

  const goldCartoonMat = new THREE.MeshStandardMaterial({
    color: 0xffcc4d,
    roughness: 0.32,
    metalness: 0.72,
    emissive: 0x5c3a00,
    emissiveIntensity: 0.3,
  });

  const steelHandleMat = new THREE.MeshStandardMaterial({
    color: 0xe6ecf5,
    roughness: 0.3,
    metalness: 0.78,
  });

  const lobbyGlassMat = new THREE.MeshStandardMaterial({
    color: 0xd8f0ff,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    roughness: 0.1,
    metalness: 0.15,
    side: THREE.DoubleSide,
  });

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    roughness: 0.72,
    metalness: 0.0,
    emissive: 0x223355,
    emissiveIntensity: 0.22,
  });

  // =========================================================================
  // 3. TARGET MEDIA HQ — STYLIZED 3D CARTOON TOWNHOUSE
  //    Front center: x = 0, z = 2.5 | Ground: y = 0 | Total height: ~12
  // =========================================================================
  const hqGroup = new THREE.Group();
  hqGroup.name = 'TargetMediaHQ';
  group.add(hqGroup);

  const B_WIDTH = 5.6;
  const B_DEPTH = 6.4;
  const FRONT_Z = 2.5;
  const BACK_Z = FRONT_Z - B_DEPTH; // -3.9

  // Upper structural core (starts at y = 4.65 so lobby interior is unobstructed)
  const coreMesh = new THREE.Mesh(
    new THREE.BoxGeometry(B_WIDTH - 0.04, 7.15, B_DEPTH - 2.1),
    navyTrimMat
  );
  coreMesh.position.set(0, 4.65 + 7.15 / 2, FRONT_Z - 2.1 - (B_DEPTH - 2.1) / 2);
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  hqGroup.add(coreMesh);

  // Full solid ground-floor rear & side structural enclosure (eliminates see-through gap from behind)
  const groundRearWall = new THREE.Mesh(
    new THREE.BoxGeometry(B_WIDTH, 4.7, 0.55),
    navyTrimMat
  );
  groundRearWall.position.set(0, 2.35, BACK_Z + 0.275);
  groundRearWall.receiveShadow = true;
  hqGroup.add(groundRearWall);

  [-1, 1].forEach((side) => {
    const sideBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 4.7, B_DEPTH - 2.1),
      navyTrimMat
    );
    sideBody.position.set(
      side * (B_WIDTH / 2 - 0.21),
      2.35,
      FRONT_Z - 2.1 - (B_DEPTH - 2.1) / 2
    );
    hqGroup.add(sideBody);
  });

  // Detailed Pixar Cartoon Rear Facade on Target Media HQ (clean rear wall + upper ledges & glowing windows)
  const rearWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffd796,
    emissive: 0xffa94d,
    emissiveIntensity: 0.48,
    roughness: 0.35,
  });

  // Rear upper floors: stylized cream ledges & glowing cartoon windows
  [5.3, 8.6].forEach((ry) => {
    const ledge = new THREE.Mesh(
      createRoundedBoxGeometry(THREE, B_WIDTH - 0.3, 0.24, 0.45, 0.05),
      warmCreamMat
    );
    ledge.position.set(0, ry - 0.85, BACK_Z - 0.15);
    hqGroup.add(ledge);

    [-1.4, 1.4].forEach((wx) => {
      const frame = new THREE.Mesh(
        createRoundedBoxGeometry(THREE, 1.55, 1.65, 0.14, 0.04),
        warmCreamMat
      );
      frame.position.set(wx, ry + 0.1, BACK_Z - 0.04);
      hqGroup.add(frame);

      const pane = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 1.4, 0.18),
        rearWindowMat
      );
      pane.position.set(wx, ry + 0.1, BACK_Z - 0.05);
      hqGroup.add(pane);
    });
  });

  // --- 3A. CHUNKY ROUNDED TRAVERTINE PORCH COLUMNS ---
  const colW = 0.68;
  const colH = 4.65;
  const colD = 2.1;
  const colGeo = createRoundedBoxGeometry(THREE, colW, colH, colD, 0.08);

  [-1, 1].forEach((side) => {
    const col = new THREE.Mesh(colGeo, travertineMat);
    col.position.set(side * (B_WIDTH / 2 - colW / 2), colH / 2, FRONT_Z - colD / 2);
    col.castShadow = true;
    col.receiveShadow = true;
    hqGroup.add(col);
  });

  // Cozy cream porch ceiling soffit
  const soffit = new THREE.Mesh(
    new THREE.BoxGeometry(B_WIDTH - colW * 2 + 0.08, 0.24, colD),
    warmCreamMat
  );
  soffit.position.set(0, 4.55, FRONT_Z - colD / 2);
  hqGroup.add(soffit);

  // 2 Warm glowing ceiling puck lights + 1 shared PointLight (Light #1)
  [-1.1, 1.1].forEach((lx) => {
    const puck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.04, 14),
      new THREE.MeshBasicMaterial({ color: 0xfff2c6 })
    );
    puck.position.set(lx, 4.42, FRONT_Z - 0.85);
    hqGroup.add(puck);
  });

  const porchLight = new THREE.PointLight(0xffd794, 4.5, 11.0, 1.5);
  porchLight.position.set(0, 4.15, FRONT_Z - 0.25);
  hqGroup.add(porchLight);
  lights.porch.push(porchLight);
  lights.sign = porchLight;
  lights.all.push(porchLight);

  // Front lower entry terrace slab (y = 0.24 so landed card at (0.05, 0.28, 3.65) sits cleanly on top)
  const porchFloor = new THREE.Mesh(
    createRoundedBoxGeometry(THREE, B_WIDTH + 0.06, 0.24, colD + 1.55, 0.06),
    travertineMat
  );
  porchFloor.position.set(0, 0.12, FRONT_Z - colD / 2 + 0.72);
  porchFloor.receiveShadow = true;
  hqGroup.add(porchFloor);

  // Clean sloped grey concrete driveway ramp in front of porch (z = 3.95 -> 5.65, y = 0.24 -> 0.16)
  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(1.75, 0);
  rampShape.lineTo(1.75, 0.16);
  rampShape.lineTo(0, 0.24);
  rampShape.closePath();
  const rampGeo = new THREE.ExtrudeGeometry(rampShape, {
    depth: B_WIDTH - 1.32,
    bevelEnabled: false,
  });
  rampGeo.rotateY(-Math.PI / 2);
  rampGeo.translate((B_WIDTH - 1.32) / 2, 0, 3.92);
  const concreteRampMat = new THREE.MeshStandardMaterial({
    color: 0x8c939e,
    roughness: 0.78,
    metalness: 0.04,
  });
  const drivewayRamp = new THREE.Mesh(rampGeo, concreteRampMat);
  drivewayRamp.receiveShadow = true;
  hqGroup.add(drivewayRamp);

  // --- 3B. CHUNKY GATE PILLARS, WING WALLS, DARK LANTERNS, GOLD "156" & LEFT POTTED PLANT ---
  const pillarH = 1.72;
  const pillarW = 0.72;
  const pillarZ = FRONT_Z + 1.48;
  const pillarGeo = createRoundedBoxGeometry(THREE, pillarW, pillarH, pillarW, 0.08);
  const capGeo = createRoundedBoxGeometry(THREE, pillarW + 0.16, 0.14, pillarW + 0.16, 0.04);
  const lanternIronMat = new THREE.MeshStandardMaterial({
    color: 0x1b2029,
    roughness: 0.45,
    metalness: 0.65,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe8b0,
    emissive: 0xffc252,
    emissiveIntensity: 1.15,
    roughness: 0.25,
  });

  [-1, 1].forEach((side) => {
    const px = side * (B_WIDTH / 2 - pillarW / 2);

    const wingWall = new THREE.Mesh(
      createRoundedBoxGeometry(THREE, 0.34, 1.22, 1.48, 0.05),
      travertineMat
    );
    wingWall.position.set(px, 0.61, FRONT_Z + 0.74);
    wingWall.receiveShadow = true;
    hqGroup.add(wingWall);

    const pillar = new THREE.Mesh(pillarGeo, travertineMat);
    pillar.position.set(px, pillarH / 2, pillarZ);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    hqGroup.add(pillar);

    const cap = new THREE.Mesh(capGeo, warmCreamMat);
    cap.position.set(px, pillarH + 0.05, pillarZ);
    hqGroup.add(cap);

    // Small dark post lantern on top of each front gate pillar (matching real photo)
    const pLantern = new THREE.Group();
    const lBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.24), lanternIronMat);
    lBase.position.y = 0.03;
    pLantern.add(lBase);
    const lGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.18), lanternGlowMat);
    lGlass.position.y = 0.17;
    pLantern.add(lGlass);
    const lRoof = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.14, 4), lanternIronMat);
    lRoof.rotation.y = Math.PI / 4;
    lRoof.position.y = 0.34;
    pLantern.add(lRoof);
    pLantern.position.set(px, pillarH + 0.12, pillarZ);
    hqGroup.add(pLantern);
  });

  // Bold Rounded Gold "156" on Right Front Gate Pillar
  const num156 = createRounded156(THREE, goldCartoonMat);
  num156.position.set(B_WIDTH / 2 - pillarW / 2, 0.96, pillarZ + pillarW / 2 + 0.02);
  hqGroup.add(num156);

  // --- 3C. SPLIT-LEVEL RAISED PORCH: LEFT BASEMENT GARAGE + RIGHT BLACK GRANITE STEPS + GLOWING LOBBY ---
  const lobbyZ = FRONT_Z - colD + 0.06; // 0.46
  const lobbyW = B_WIDTH - colW * 2; // 4.24
  const lobbyBaseY = 1.08;
  const lobbyTopY = 3.92;

  // Raised concrete/travertine landing slab in front of the glass storefront (z = 0.46 -> 1.48)
  const raisedLanding = new THREE.Mesh(
    new THREE.BoxGeometry(lobbyW + 0.04, 0.14, 1.04),
    travertineMat
  );
  raisedLanding.position.set(0, lobbyBaseY - 0.07, lobbyZ + 0.5);
  hqGroup.add(raisedLanding);

  // Left side under raised lobby: recessed dark basement/garage opening ("hầm xe")
  const garageVoidMat = new THREE.MeshStandardMaterial({
    color: 0x0e1118,
    roughness: 0.92,
  });
  const garageRecess = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, lobbyBaseY - 0.24, 0.85),
    garageVoidMat
  );
  garageRecess.position.set(-1.24, 0.24 + (lobbyBaseY - 0.24) / 2, lobbyZ + 0.36);
  hqGroup.add(garageRecess);

  // Travertine dividing cheek wall between left basement opening and right black granite stairs
  const stairCheekWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, lobbyBaseY - 0.24, 1.05),
    travertineMat
  );
  stairCheekWall.position.set(-0.08, 0.24 + (lobbyBaseY - 0.24) / 2, lobbyZ + 0.52);
  hqGroup.add(stairCheekWall);

  // Right side: 6 dark polished black granite steps climbing from y = 0.24 to y = 1.08
  const graniteStepMat = new THREE.MeshStandardMaterial({
    color: 0x171b24,
    roughness: 0.22,
    metalness: 0.38,
  });
  const stepNosingMat = new THREE.MeshStandardMaterial({
    color: 0x5c6473,
    roughness: 0.35,
    metalness: 0.5,
  });
  const numSteps = 6;
  const stepWidth = 1.92;
  const stepX = 1.15;
  const totalRise = lobbyBaseY - 0.24; // 0.84
  const stepRise = totalRise / numSteps; // 0.14
  const stepRun = 0.24;
  for (let s = 0; s < numSteps; s++) {
    const h = stepRise * (s + 1);
    const zPos = lobbyZ + 0.98 + (numSteps - 1 - s) * stepRun;
    const stepMesh = new THREE.Mesh(
      new THREE.BoxGeometry(stepWidth, h, stepRun + 0.02),
      graniteStepMat
    );
    stepMesh.position.set(stepX, 0.24 + h / 2, zPos);
    stepMesh.receiveShadow = true;
    hqGroup.add(stepMesh);

    const nosing = new THREE.Mesh(
      new THREE.BoxGeometry(stepWidth, 0.02, 0.025),
      stepNosingMat
    );
    nosing.position.set(stepX, 0.24 + h - 0.01, zPos + stepRun / 2 + 0.005);
    hqGroup.add(nosing);
  }

  // Header beam above lobby glass
  const lobbyHeader = new THREE.Mesh(
    new THREE.BoxGeometry(lobbyW + 0.08, 0.62, 0.36),
    travertineMat
  );
  lobbyHeader.position.set(0, 4.22, lobbyZ);
  hqGroup.add(lobbyHeader);

  // Chunky navy door & window frame (spanning y = lobbyBaseY -> lobbyTopY)
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(lobbyW, 0.1, 0.14), navyTrimMat);
  topFrame.position.set(0, lobbyTopY, lobbyZ);
  hqGroup.add(topFrame);

  const botFrame = new THREE.Mesh(new THREE.BoxGeometry(lobbyW, 0.1, 0.14), navyTrimMat);
  botFrame.position.set(0, lobbyBaseY, lobbyZ);
  hqGroup.add(botFrame);

  const divX = 0.48;
  const glassH = lobbyTopY - lobbyBaseY;
  const vDivider = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, glassH, 0.14),
    navyTrimMat
  );
  vDivider.position.set(divX, lobbyBaseY + glassH / 2, lobbyZ);
  hqGroup.add(vDivider);

  // Clean stylized glass pane
  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(lobbyW - 0.1, glassH - 0.12),
    lobbyGlassMat
  );
  glassPane.position.set(0, lobbyBaseY + glassH / 2, lobbyZ);
  hqGroup.add(glassPane);

  // Rounded door handles
  [divX + 0.62, divX + 0.82].forEach((hx) => {
    const handle = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.024, 0.72, 6, 8),
      steelHandleMat
    );
    handle.position.set(hx, lobbyBaseY + 1.05, lobbyZ + 0.07);
    hqGroup.add(handle);
  });

  // Warm golden-amber glowing interior room (raised to lobbyBaseY = 1.08)
  const intW = lobbyW - 0.08;
  const intH = glassH + 0.05;
  const intD = 3.1;
  const intBackZ = lobbyZ - intD;

  const warmWallMat = new THREE.MeshStandardMaterial({
    color: 0xffebd2,
    emissive: 0x5c3614,
    emissiveIntensity: 0.45,
    roughness: 0.75,
  });

  const intBackWall = new THREE.Mesh(new THREE.PlaneGeometry(intW, intH), warmWallMat);
  intBackWall.position.set(0, lobbyBaseY + intH / 2, intBackZ);
  hqGroup.add(intBackWall);

  [-1, 1].forEach((side) => {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(intD, intH), warmWallMat);
    sw.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    sw.position.set(side * (intW / 2), lobbyBaseY + intH / 2, lobbyZ - intD / 2);
    hqGroup.add(sw);
  });

  const intFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(intW, intD),
    new THREE.MeshStandardMaterial({ color: 0xe8cfa8, roughness: 0.45 })
  );
  intFloor.rotation.x = -Math.PI / 2;
  intFloor.position.set(0, lobbyBaseY, lobbyZ - intD / 2);
  hqGroup.add(intFloor);

  // Warm ceiling LED panels inside lobby
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xfff6dd });
  for (let gx = -1; gx <= 1; gx++) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), ledMat);
    panel.rotation.x = Math.PI / 2;
    panel.position.set(gx * 1.22, lobbyTopY - 0.04, lobbyZ - 1.15);
    hqGroup.add(panel);
  }

  // Warm Golden-Amber Interior PointLight (Light #2)
  const lobbyLight = new THREE.PointLight(0xffcb78, 9.0, 11.5, 1.4);
  lobbyLight.position.set(0, lobbyTopY - 0.5, lobbyZ - 1.1);
  hqGroup.add(lobbyLight);
  lights.lobby = lobbyLight;
  lights.all.push(lobbyLight);

  // Cozy Pixar 3D Office Interior behind the glass storefront (raised to lobbyBaseY = 1.08)
  const officeInterior = createPixarOfficeInterior(THREE, lobbyZ, intBackZ, intW, lobbyBaseY);
  hqGroup.add(officeInterior);

  // Detailed dense undecorated 3D Pine Christmas Tree on the lower porch circle
  const treeGroup = createCartoonChristmasTree(THREE, animatedTreeBulbs, goldCartoonMat, true, {
    potted: true,
    trunkHeight: 0.72,
    foliageHeight: 2.18,
    baseRadius: 0.96,
    tiers: 16,
  });
  treeGroup.name = 'ChristmasTree';
  treeGroup.scale.setScalar(1.06);
  treeGroup.position.set(-0.95, 0.24, FRONT_Z + 0.62);

  // Dynamic snow accumulation hugging the sloped outer pine boughs of ONLY the company Christmas tree
  const treeSnowGroup = new THREE.Group();
  treeSnowGroup.name = 'TreeSnowGroup';
  const treeSnowMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.10,
    roughness: 0.94,
    metalness: 0.0,
  });
  const treeSnowPuffs = [];
  const treePuffGeo = new THREE.SphereGeometry(0.095, 8, 6);
  const tBaseR = 0.96;
  const tTrunkH = 0.72;
  const tFoliageH = 2.18;
  for (let i = 0; i < 64; i++) {
    const frac = (i % 16) / 15; // 0 = bottom, 1 = top
    const angle = i * 2.39996;
    const y = tTrunkH + 0.04 + frac * (tFoliageH - 0.30);
    // Exact same non-linear taper curve as createCartoonChristmasTree, tucked flush onto the needles
    const boughLen = tBaseR * Math.pow(1.0 - frac * 0.89, 1.08);
    const r = Math.max(0.04, boughLen * (0.64 + (i % 3) * 0.05));
    const puff = new THREE.Mesh(treePuffGeo, treeSnowMat);
    puff.position.set(Math.sin(angle) * r, y, Math.cos(angle) * r);
    // Tilt each snow cap downward along the exact slope of the pine bough so it hugs the foliage!
    puff.rotation.order = 'YXZ';
    puff.rotation.set(0.46 - frac * 0.14, angle, 0);
    const sizeScale = Math.max(0.32, 1.0 - frac * 0.68);
    const sx = (1.15 + (i % 3) * 0.22) * sizeScale;
    const sy = (0.34 + (i % 2) * 0.08) * sizeScale;
    const sz = (1.28 + ((i + 1) % 3) * 0.20) * sizeScale;
    puff.userData = { sx, sy, sz, threshold: (i % 12) * 0.055 };
    puff.scale.set(0.0001, 0.0001, 0.0001);
    puff.visible = false;
    treeSnowGroup.add(puff);
    treeSnowPuffs.push(puff);
  }
  treeGroup.add(treeSnowGroup);
  treeGroup.userData.treeSnowLevel = 0;
  treeGroup.userData.setTreeSnowLevel = (lvl) => {
    const clamped = Math.max(0, Math.min(1, lvl));
    treeGroup.userData.treeSnowLevel = clamped;
    for (let i = 0; i < treeSnowPuffs.length; i++) {
      const p = treeSnowPuffs[i];
      const local = Math.max(0, Math.min(1, (clamped - p.userData.threshold) / (1 - p.userData.threshold + 0.001)));
      if (local <= 0.01) {
        p.visible = false;
      } else {
        p.visible = true;
        const s = Math.pow(local, 0.6);
        p.scale.set(p.userData.sx * s, p.userData.sy * s, p.userData.sz * s);
      }
    }
  };
  hqGroup.add(treeGroup);

  // Colorful Wrapped Gift Boxes placed at the tree's OLD spot on the upper raised landing
  const gifts = [
    { x: -1.72, y: lobbyBaseY, z: lobbyZ + 0.66, s: 0.36, c: 0xe63946, r: 0xffd166, ry: 0.28 },
    { x: -1.16, y: lobbyBaseY, z: lobbyZ + 0.62, s: 0.42, c: 0x2a9d8f, r: 0xfff3d6, ry: -0.22 },
    { x: -0.78, y: lobbyBaseY, z: lobbyZ + 0.78, s: 0.28, c: 0xf4a261, r: 0xd62839, ry: 0.18 },
    { x: -1.42, y: lobbyBaseY, z: lobbyZ + 0.92, s: 0.26, c: 0x457b9d, r: 0xffd166, ry: 0.44 },
  ];
  gifts.forEach((g) => {
    const box = createCartoonGiftBox(THREE, g.s, g.c, g.r);
    box.position.set(g.x, g.y + g.s / 2, g.z);
    box.rotation.y = g.ry;
    hqGroup.add(box);
  });

  // 2 Simple Plain Pine Trees flanking the street (sway on 10s wind gusts & drop pinecones)
  const sidePines = [];
  const pinecones = [];
  const pineconeMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.85 });
  const pineconeGeo = new THREE.ConeGeometry(0.08, 0.19, 7);
  [
    { x: -11.4, z: 4.5, s: 1.38, phase: 0.0 },
    { x: 11.4, z: 4.5, s: 1.32, phase: 0.6 },
  ].forEach((cfg) => {
    const pine = createCartoonChristmasTree(THREE, animatedTreeBulbs, goldCartoonMat, true, {
      potted: false,
      trunkHeight: 1.15,
      foliageHeight: 2.55,
      baseRadius: 1.04,
      tiers: 16,
    });
    pine.scale.setScalar(cfg.s);
    pine.position.set(cfg.x, 0.16, cfg.z);
    group.add(pine);
    sidePines.push({ mesh: pine, baseX: cfg.x, baseZ: cfg.z, phase: cfg.phase });

    for (let k = 0; k < 4; k++) {
      const pc = new THREE.Mesh(pineconeGeo, pineconeMat);
      pc.visible = false;
      pc.rotation.z = Math.PI;
      group.add(pc);
      pinecones.push({
        mesh: pc,
        treeX: cfg.x,
        treeZ: cfg.z,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
      });
    }
  });
  let lastGustIdx = -1;

  // --- 3D. VIBRANT TARGET MEDIA SIGNBOARD WITH PLUMP CARTOON SNOWDRIFTS ---
  const signW = B_WIDTH + 0.14;
  const signH = 2.74;
  const signD = 0.34;
  const signY = 6.04;
  const signZ = FRONT_Z + 0.16;

  // Chunky rounded signboard frame
  const signBox = new THREE.Mesh(
    createRoundedBoxGeometry(THREE, signW + 0.18, signH + 0.18, signD, 0.08),
    navyTrimMat
  );
  signBox.position.set(0, signY, signZ - 0.02);
  hqGroup.add(signBox);

  // Crisp backlit Target Media graphic face
  const signTex = createCartoonSignboardTexture();
  signEmissiveMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissiveMap: signTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.36,
    roughness: 0.32,
    metalness: 0.02,
  });
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(signW, signH),
    signEmissiveMat
  );
  signFace.position.set(0, signY, signZ + signD / 2 - 0.005);
  hqGroup.add(signFace);

  // Plump scalloped cartoon snowdrifts along top of signboard
  const signSnow = createSnowBank(THREE, snowMat, signW + 0.1, 0.28, signD + 0.14, 9);
  signSnow.position.set(0, signY + signH / 2 + 0.14, signZ);
  hqGroup.add(signSnow);

  // --- 3E. TALL DARK NAVY GLASS CURTAIN WALL (5x6 SLEEK GRID MATCHING REAL PHOTO) ---
  const cwYStart = 7.46;
  const cwH = 4.34;
  const cwCols = 5;
  const cwRows = 6;
  const panelW = (B_WIDTH - 0.16) / cwCols;
  const panelH = (cwH - 0.14) / cwRows;

  // Subtle night-sky sheen texture for dark navy curtain wall glass
  const glassCanvas = document.createElement('canvas');
  glassCanvas.width = 256;
  glassCanvas.height = 512;
  const gCtx = glassCanvas.getContext('2d');
  const gGrad = gCtx.createLinearGradient(0, 0, 256, 512);
  gGrad.addColorStop(0, '#101d36');
  gGrad.addColorStop(0.45, '#192d4f');
  gGrad.addColorStop(0.7, '#11203a');
  gGrad.addColorStop(1, '#1a2f52');
  gCtx.fillStyle = gGrad;
  gCtx.fillRect(0, 0, 256, 512);
  // Soft diagonal sky-cloud reflection band
  gCtx.fillStyle = 'rgba(130, 170, 230, 0.08)';
  gCtx.beginPath();
  gCtx.moveTo(0, 160);
  gCtx.lineTo(256, 60);
  gCtx.lineTo(256, 175);
  gCtx.lineTo(0, 285);
  gCtx.closePath();
  gCtx.fill();
  const curtainGlassTex = new THREE.CanvasTexture(glassCanvas);
  curtainGlassTex.colorSpace = THREE.SRGBColorSpace;

  const tallGlassMat = new THREE.MeshStandardMaterial({
    map: curtainGlassTex,
    color: 0xffffff,
    roughness: 0.16,
    metalness: 0.62,
  });

  // Solid dark glass curtain face
  const cwGlassFace = new THREE.Mesh(
    new THREE.BoxGeometry(B_WIDTH - 0.06, cwH, 0.18),
    tallGlassMat
  );
  cwGlassFace.position.set(0, cwYStart + cwH / 2, FRONT_Z - 0.02);
  hqGroup.add(cwGlassFace);

  // Crisp subtle vertical & horizontal metallic mullions (5x6 tall tower rhythm)
  const mullionMat = new THREE.MeshStandardMaterial({
    color: 0x0c1322,
    roughness: 0.32,
    metalness: 0.72,
  });
  for (let c = 0; c <= cwCols; c++) {
    const mx = -B_WIDTH / 2 + 0.08 + c * panelW;
    const vBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, cwH + 0.02, 0.05),
      mullionMat
    );
    vBar.position.set(mx, cwYStart + cwH / 2, FRONT_Z + 0.075);
    hqGroup.add(vBar);
  }
  for (let r = 0; r <= cwRows; r++) {
    const my = cwYStart + 0.07 + r * panelH;
    const hBar = new THREE.Mesh(
      new THREE.BoxGeometry(B_WIDTH - 0.06, 0.036, 0.05),
      mullionMat
    );
    hBar.position.set(0, my, FRONT_Z + 0.075);
    hqGroup.add(hBar);
  }

  // Chunky roof cornice + full solid sealed roof slab + cartoon snow cap (total height ~12.0)
  // Spans continuously from front curtain wall (FRONT_Z + 0.15) to rear wall (BACK_Z - 0.05) with zero gaps
  const roofDepth = FRONT_Z + 0.15 - (BACK_Z - 0.05);
  const roofCenterZ = (FRONT_Z + 0.15 + (BACK_Z - 0.05)) / 2;
  const roofSlab = new THREE.Mesh(
    new THREE.BoxGeometry(B_WIDTH + 0.16, 0.36, roofDepth),
    navyTrimMat
  );
  roofSlab.position.set(0, 11.78, roofCenterZ);
  roofSlab.receiveShadow = true;
  hqGroup.add(roofSlab);

  const parapet = new THREE.Mesh(
    createRoundedBoxGeometry(THREE, B_WIDTH + 0.24, 0.3, 0.54, 0.07),
    navyTrimMat
  );
  parapet.position.set(0, 11.9, FRONT_Z - 0.04);
  hqGroup.add(parapet);

  const roofSnow = createSnowBank(THREE, snowMat, B_WIDTH + 0.16, 0.26, 0.5, 8);
  roofSnow.position.set(0, 12.12, FRONT_Z - 0.04);
  hqGroup.add(roofSnow);

  // =========================================================================
  // 4. COLORFUL GLOWING FAIRY LIGHTS (4 SHARED PHASE BUCKETS)
  // =========================================================================
  const fairyPalette = [0xffdf78, 0xff758f, 0x72efdd, 0xffb703];
  const fairyBuckets = fairyPalette.map((hex, idx) => {
    const baseColor = new THREE.Color(hex);
    const mat = new THREE.MeshBasicMaterial({ color: baseColor.clone() });
    animatedFairyBulbs.push({
      mat,
      baseColor,
      phase: idx * 1.57,
      speed: 2.3 + idx * 0.45,
    });
    return mat;
  });

  const fairyGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const wireMat = new THREE.LineBasicMaterial({ color: 0x2b3245 });

  function addFairyString(start, end, sag, count) {
    const pts = [];
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      const x = THREE.MathUtils.lerp(start.x, end.x, u);
      const y = THREE.MathUtils.lerp(start.y, end.y, u) - Math.sin(u * Math.PI) * sag;
      const z = THREE.MathUtils.lerp(start.z, end.z, u);
      pts.push(new THREE.Vector3(x, y, z));
      if (i > 0 && i < count) {
        const bulb = new THREE.Mesh(fairyGeo, fairyBuckets[i % fairyBuckets.length]);
        bulb.position.set(x, y - 0.03, z);
        hqGroup.add(bulb);
      }
    }
    hqGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
  }

  addFairyString(
    new THREE.Vector3(-B_WIDTH / 2 + 0.12, 4.6, FRONT_Z + 0.22),
    new THREE.Vector3(B_WIDTH / 2 - 0.12, 4.6, FRONT_Z + 0.22),
    0.38,
    18
  );
  addFairyString(
    new THREE.Vector3(-B_WIDTH / 2 + 0.34, 1.78, FRONT_Z),
    new THREE.Vector3(-B_WIDTH / 2 + 0.34, 1.78, pillarZ),
    0.18,
    7
  );
  addFairyString(
    new THREE.Vector3(B_WIDTH / 2 - 0.34, 1.78, FRONT_Z),
    new THREE.Vector3(B_WIDTH / 2 - 0.34, 1.78, pillarZ),
    0.18,
    7
  );

  // =========================================================================
  // 5. DETAILED 360° PIXAR CARTOON NEIGHBORING TOWNHOUSES (M-ONE MUSIC & CHO THUÊ XE ĐẠP)
  // =========================================================================
  const creamStuccoMat = new THREE.MeshStandardMaterial({
    color: 0xebeef2,
    roughness: 0.7,
    metalness: 0.02,
  });
  const warmStuccoMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe6,
    roughness: 0.68,
    metalness: 0.02,
  });
  const leftFrameGreyMat = new THREE.MeshStandardMaterial({
    color: 0x9aa9bd,
    roughness: 0.62,
    metalness: 0.08,
  });
  const acUnitMat = new THREE.MeshStandardMaterial({
    color: 0xe6e9ef,
    roughness: 0.55,
    metalness: 0.12,
  });
  const shutterMat = new THREE.MeshStandardMaterial({
    color: 0xc5cad3,
    roughness: 0.48,
    metalness: 0.35,
  });
  const cozyWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffd28a,
    emissive: 0xffa94d,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const shopGlassMat = new THREE.MeshStandardMaterial({
    color: 0x1e2c40,
    emissive: 0x201912,
    emissiveIntensity: 0.32,
    roughness: 0.22,
    metalness: 0.32,
  });

  function createNeighborSignTexture(bgHex, textHex, title, topLabel, subtitle) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = textHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (topLabel) {
      ctx.font = '700 22px "Segoe UI", Arial, sans-serif';
      ctx.fillText(topLabel, 256, 30);
    }
    ctx.font = topLabel
      ? '900 56px "Segoe UI", Arial, sans-serif'
      : '800 46px "Segoe UI", Arial, sans-serif';
    ctx.fillText(title, 256, topLabel ? 84 : 82);
    if (subtitle) {
      ctx.font = '600 20px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#ffe58f';
      ctx.fillText(subtitle, 256, 134);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createShutterTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#cfd4dc';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 10) {
      ctx.fillStyle = '#9aa3b0';
      ctx.fillRect(0, y, 256, 2);
      ctx.fillStyle = '#e4e8ee';
      ctx.fillRect(0, y + 2, 256, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const shutterTexMat = new THREE.MeshStandardMaterial({
    map: createShutterTexture(),
    roughness: 0.45,
    metalness: 0.35,
  });

  function buildNeighborTownhouse({ x, width, height, bodyMat, signCfg, isLeft }) {
    const house = new THREE.Group();
    const depth = 6.2;
    const zCenter = FRONT_Z - depth / 2 - 0.15;
    const zFront = zCenter + depth / 2;
    const zBack = zCenter - depth / 2;

    // Main creamy/off-white rounded townhouse body
    const body = new THREE.Mesh(
      createRoundedBoxGeometry(THREE, width, height, depth, 0.12),
      bodyMat
    );
    body.position.set(x, height / 2, zCenter);
    body.receiveShadow = true;
    house.add(body);

    // Side vertical frame columns on front facade (giving real Vietnamese townhouse depth)
    const sideColMat = isLeft ? leftFrameGreyMat : bodyMat;
    [-width / 2 + 0.24, width / 2 - 0.24].forEach((cx) => {
      const col = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, height - 4.4, 0.72),
        sideColMat
      );
      col.position.set(x + cx, 4.4 + (height - 4.4) / 2, zFront + 0.24);
      house.add(col);
    });

    // Roof cornice (topY preserved for exact snow alignment)
    const roofTrim = new THREE.Mesh(
      createRoundedBoxGeometry(THREE, width + 0.18, 0.24, depth + 0.16, 0.05),
      sideColMat
    );
    roofTrim.position.set(x, height + 0.06, zCenter);
    house.add(roofTrim);

    // Small peaked roof gable at the front parapet (matching both real photos!)
    const gableW = width * 0.54;
    const gableH = 0.85;
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-gableW / 2, 0);
    gableShape.lineTo(gableW / 2, 0);
    gableShape.lineTo(0, gableH);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
      depth: 0.34,
      bevelEnabled: false,
    });
    const gableMesh = new THREE.Mesh(gableGeo, bodyMat);
    const gableX = isLeft ? x : x - width * 0.14;
    gableMesh.position.set(gableX, height + 0.12, zFront + 0.2);
    house.add(gableMesh);

    const roofSnowCap = createSnowBank(THREE, snowMat, width + 0.06, 0.22, 0.45, 7);
    roofSnowCap.position.set(x, height + 0.26, zFront - 0.15);
    house.add(roofSnowCap);

    // Ground-floor stylized shopfront
    const signTex = createNeighborSignTexture(
      signCfg.bg,
      signCfg.fg,
      signCfg.title,
      signCfg.topLabel,
      signCfg.sub
    );
    const signH = isLeft ? 1.25 : 0.95;
    const signY = isLeft ? 4.35 : 4.25;
    const signMesh = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.24, signH, 0.24),
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissiveMap: signTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.28,
        roughness: 0.4,
      })
    );
    signMesh.position.set(x, signY, zFront + 0.18);
    house.add(signMesh);

    if (isLeft) {
      // M-ONE MUSIC: Dark-brown stone ground facade + upper glass storefront windows + flush white-slatted lower garage gate
      const brownWallMat = new THREE.MeshStandardMaterial({
        color: 0x302924,
        roughness: 0.72,
      });
      const groundWall = new THREE.Mesh(
        new THREE.BoxGeometry(width - 0.26, 3.65, 0.16),
        brownWallMat
      );
      groundWall.position.set(x, 1.85, zFront + 0.02);
      house.add(groundWall);

      // Two framed upper glass storefront windows (left narrower + right wider, matching real photo)
      const upperWinGlassMat = new THREE.MeshStandardMaterial({
        color: 0x273547,
        emissive: 0x3b2c1d,
        emissiveIntensity: 0.36,
        roughness: 0.18,
        metalness: 0.32,
      });
      [
        { ox: -1.55, w: 1.42 },
        { ox: 0.72, w: 2.55 },
      ].forEach(({ ox, w }) => {
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.12, 1.92, 0.12),
          navyTrimMat
        );
        frame.position.set(x + ox, 2.56, zFront + 0.07);
        house.add(frame);

        const pane = new THREE.Mesh(
          new THREE.BoxGeometry(w, 1.78, 0.15),
          upperWinGlassMat
        );
        pane.position.set(x + ox, 2.56, zFront + 0.08);
        house.add(pane);
      });

      // Flush white-slatted lower garage/basement gate framed cleanly on the lower right/center
      const gateFrameMat = new THREE.MeshStandardMaterial({ color: 0x9aa2ad, roughness: 0.65 });
      const gateLintel = new THREE.Mesh(
        new THREE.BoxGeometry(2.72, 0.14, 0.16),
        gateFrameMat
      );
      gateLintel.position.set(x + 0.72, 1.5, zFront + 0.08);
      house.add(gateLintel);

      const whiteGateCanvas = document.createElement('canvas');
      whiteGateCanvas.width = 256;
      whiteGateCanvas.height = 128;
      const wgCtx = whiteGateCanvas.getContext('2d');
      wgCtx.fillStyle = '#dde2e8';
      wgCtx.fillRect(0, 0, 256, 128);
      for (let gx = 0; gx < 256; gx += 16) {
        wgCtx.fillStyle = '#8d96a3';
        wgCtx.fillRect(gx, 0, 3, 128);
      }
      wgCtx.fillStyle = '#adb5c2';
      wgCtx.fillRect(0, 62, 256, 5);
      const whiteGateTex = new THREE.CanvasTexture(whiteGateCanvas);
      whiteGateTex.colorSpace = THREE.SRGBColorSpace;

      const lowerGate = new THREE.Mesh(
        new THREE.BoxGeometry(2.56, 1.38, 0.12),
        new THREE.MeshStandardMaterial({ map: whiteGateTex, roughness: 0.45, metalness: 0.25 })
      );
      lowerGate.position.set(x + 0.72, 0.75, zFront + 0.08);
      house.add(lowerGate);
    } else {
      // CHO THUÊ XE ĐẠP: Clean light-cream recessed upper wall + flush dark-framed lower basement/garage shutter (zero floating gap!)
      const darkJambMat = new THREE.MeshStandardMaterial({ color: 0x22252d, roughness: 0.6 });
      const creamRecessMat = new THREE.MeshStandardMaterial({ color: 0xe8e2d6, roughness: 0.72 });

      const surroundFrame = new THREE.Mesh(
        new THREE.BoxGeometry(width - 0.28, 3.72, 0.18),
        darkJambMat
      );
      surroundFrame.position.set(x, 1.88, zFront + 0.02);
      house.add(surroundFrame);

      // Clean light-cream recessed upper wall below the CHO THUÊ XE ĐẠP fascia
      const upperCreamWall = new THREE.Mesh(
        new THREE.BoxGeometry(width - 0.82, 2.28, 0.14),
        creamRecessMat
      );
      upperCreamWall.position.set(x, 2.58, zFront + 0.06);
      house.add(upperCreamWall);

      // Concrete lintel separator between cream upper wall and lower basement shutter
      const midLintel = new THREE.Mesh(
        new THREE.BoxGeometry(width - 0.78, 0.12, 0.18),
        new THREE.MeshStandardMaterial({ color: 0xcfd4dc, roughness: 0.6 })
      );
      midLintel.position.set(x, 1.38, zFront + 0.08);
      house.add(midLintel);

      // Flush dark-charcoal slatted basement shutter at the bottom (y = 0.08 -> 1.32)
      const darkShutterMat = new THREE.MeshStandardMaterial({
        map: shutterTexMat.map,
        color: 0x3b414d,
        roughness: 0.5,
        metalness: 0.4,
      });
      const lowerShutter = new THREE.Mesh(
        new THREE.BoxGeometry(width - 0.86, 1.24, 0.14),
        darkShutterMat
      );
      lowerShutter.position.set(x, 0.7, zFront + 0.06);
      house.add(lowerShutter);
    }

    // 3 Upper Balcony Floors (matching the tall 4-5 floor townhouse rhythm in real photos)
    const balconyYs = isLeft ? [5.15, 7.15, 9.15] : [5.15, 7.22, 9.28];
    balconyYs.forEach((by, floorIdx) => {
      const slab = new THREE.Mesh(
        createRoundedBoxGeometry(THREE, width - 0.36, 0.2, 0.85, 0.04),
        isLeft ? leftFrameGreyMat : warmCreamMat
      );
      slab.position.set(x, by, zFront + 0.32);
      house.add(slab);

      // Glass-and-steel balcony railing
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(width - 0.82, 0.68, 0.05),
        lobbyGlassMat
      );
      rail.position.set(x, by + 0.44, zFront + 0.68);
      house.add(rail);

      const topBar = new THREE.Mesh(
        new THREE.BoxGeometry(width - 0.76, 0.05, 0.07),
        steelHandleMat
      );
      topBar.position.set(x, by + 0.8, zFront + 0.68);
      house.add(topBar);

      // Pair of cozy lit sliding glass doors/windows
      [-width * 0.21, width * 0.16].forEach((ox) => {
        const wFrame = new THREE.Mesh(
          new THREE.BoxGeometry(1.18, 1.48, 0.12),
          navyTrimMat
        );
        wFrame.position.set(x + ox, by + 0.94, zFront + 0.02);
        house.add(wFrame);

        const wPane = new THREE.Mesh(
          new THREE.BoxGeometry(1.0, 1.32, 0.15),
          cozyWindowMat
        );
        wPane.position.set(x + ox, by + 0.94, zFront + 0.04);
        house.add(wPane);
      });

      // Small stacked AC outdoor units on the right side of the balconies (just like real photos!)
      const acX = x + width / 2 - 0.62;
      const ac = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.42), acUnitMat);
      ac.position.set(acX, by + 0.58, zFront + 0.34);
      house.add(ac);
      if (!isLeft && floorIdx < 2) {
        const ac2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.42), acUnitMat);
        ac2.position.set(acX, by + 1.08, zFront + 0.34);
        house.add(ac2);
      }
    });

    // Rear Facade Windows & Ledges (for 360° orbit completeness)
    [2.0, 5.8, 9.0].forEach((ry) => {
      const rLedge = new THREE.Mesh(
        createRoundedBoxGeometry(THREE, width - 0.6, 0.2, 0.35, 0.04),
        warmCreamMat
      );
      rLedge.position.set(x, ry - 0.8, zBack - 0.1);
      house.add(rLedge);

      [-width * 0.23, width * 0.23].forEach((ox) => {
        const rw = new THREE.Mesh(
          new THREE.BoxGeometry(1.25, 1.4, 0.16),
          cozyWindowMat
        );
        rw.position.set(x + ox, ry + 0.05, zBack - 0.04);
        house.add(rw);
      });
    });

    // Outer Side Wall Accent Windows
    const outerX = isLeft ? x - width / 2 - 0.04 : x + width / 2 + 0.04;
    [5.8, 9.0].forEach((sy) => {
      const sw = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 1.3, 1.2),
        cozyWindowMat
      );
      sw.position.set(outerX, sy, zCenter);
      house.add(sw);
    });

    group.add(house);
  }

  // Left Neighbor: Light-grey/white 5-floor townhouse with blue "M-ONE MUSIC" shopfront
  buildNeighborTownhouse({
    x: -5.85,
    width: 5.8,
    height: 11.4,
    bodyMat: creamStuccoMat,
    signCfg: {
      bg: '#1f4eb0',
      fg: '#ffffff',
      topLabel: 'TRUNG TÂM ÂM NHẠC',
      title: 'M-ONE MUSIC',
      sub: 'CHUYÊN ĐÀO TẠO · CUNG CẤP NHẠC CỤ',
    },
    isLeft: true,
  });

  // Right Neighbor: Off-white 5-floor townhouse with clean dark-navy shopfront fascia (no text)
  buildNeighborTownhouse({
    x: 5.95,
    width: 6.0,
    height: 11.6,
    bodyMat: warmStuccoMat,
    signCfg: {
      bg: '#151922',
      fg: '#f2c15a',
      topLabel: '',
      title: '',
      sub: '',
    },
    isLeft: false,
  });

  // Realistic Cartoon 240L Green Wheelie Trash Bin (matching reference photo, snow accumulates on its lid)
  function createGreen240LTrashBin() {
    const bin = new THREE.Group();
    bin.name = 'GreenTrashBin240L';
    const greenPlasticMat = new THREE.MeshStandardMaterial({
      color: 0x269b42,
      roughness: 0.42,
      metalness: 0.04,
    });
    const darkGreenMat = new THREE.MeshStandardMaterial({
      color: 0x1d7d34,
      roughness: 0.48,
      metalness: 0.04,
    });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.72 });
    const hubMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.5, metalness: 0.3 });

    // Tapered rectangular plastic bin body (wider at top, narrower at base)
    const bodyGeo = new THREE.CylinderGeometry(0.38, 0.30, 0.90, 4);
    bodyGeo.rotateY(Math.PI / 4);
    const body = new THREE.Mesh(bodyGeo, greenPlasticMat);
    body.position.y = 0.50;
    body.castShadow = true;
    body.receiveShadow = true;
    bin.add(body);

    // Subtle vertical reinforcement ribs on front & sides
    [-0.14, 0.14].forEach((rx) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.76, 0.03), darkGreenMat);
      rib.position.set(rx, 0.50, 0.245);
      rib.rotation.x = -0.06;
      bin.add(rib);
    });

    // Upper flared rim collar under the lid
    const rim = new THREE.Mesh(
      createRoundedBoxGeometry(THREE, 0.62, 0.07, 0.62, 0.025),
      darkGreenMat
    );
    rim.position.y = 0.95;
    bin.add(rim);

    // Hinged overhanging green lid (top sits at local y = 1.08 -> world y = 1.24 for snow accumulation)
    const lid = new THREE.Mesh(
      createRoundedBoxGeometry(THREE, 0.64, 0.09, 0.64, 0.03),
      greenPlasticMat
    );
    lid.position.y = 1.03;
    lid.castShadow = true;
    lid.receiveShadow = true;
    bin.add(lid);

    // Molded lid top crown & front lift lip
    const lidCrown = new THREE.Mesh(
      createRoundedBoxGeometry(THREE, 0.46, 0.04, 0.42, 0.02),
      greenPlasticMat
    );
    lidCrown.position.set(0, 1.075, -0.02);
    bin.add(lidCrown);

    // Rear push handle bar
    const handleBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.46, 8),
      darkGreenMat
    );
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 1.01, -0.34);
    bin.add(handleBar);

    // 2 chunky black rubber wheels + axle at the rear bottom
    const axle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.54, 8),
      hubMat
    );
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 0.12, -0.22);
    bin.add(axle);

    [-0.27, 0.27].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.055, 14), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.12, -0.22);
      bin.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 10), hubMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, 0.12, -0.22);
      bin.add(hub);
    });

    // Crisp white front decal ("HÃY BỎ RÁC VÀO THÙNG" + icon)
    const dCanvas = document.createElement('canvas');
    dCanvas.width = 256;
    dCanvas.height = 320;
    const dCtx = dCanvas.getContext('2d');
    dCtx.clearRect(0, 0, 256, 320);

    // White border frame & circular pictogram
    dCtx.strokeStyle = '#ffffff';
    dCtx.fillStyle = '#ffffff';
    dCtx.lineWidth = 8;
    dCtx.beginPath();
    dCtx.arc(128, 118, 72, 0, Math.PI * 2);
    dCtx.stroke();

    // Person throwing trash icon inside circle
    dCtx.beginPath();
    dCtx.arc(146, 84, 11, 0, Math.PI * 2);
    dCtx.fill();
    dCtx.lineWidth = 9;
    dCtx.lineCap = 'round';
    dCtx.beginPath();
    dCtx.moveTo(146, 98);
    dCtx.lineTo(142, 132);
    dCtx.lineTo(132, 166);
    dCtx.moveTo(142, 132);
    dCtx.lineTo(156, 166);
    dCtx.moveTo(144, 108);
    dCtx.lineTo(116, 114);
    dCtx.stroke();
    // Little trash basket icon
    dCtx.lineWidth = 5;
    dCtx.beginPath();
    dCtx.moveTo(86, 126);
    dCtx.lineTo(92, 162);
    dCtx.lineTo(114, 162);
    dCtx.lineTo(120, 126);
    dCtx.stroke();
    // Falling paper dots
    dCtx.beginPath();
    dCtx.arc(103, 116, 4.5, 0, Math.PI * 2);
    dCtx.arc(108, 125, 3.5, 0, Math.PI * 2);
    dCtx.fill();

    // White label pill + Vietnamese text
    dCtx.fillStyle = '#ffffff';
    roundRect(dCtx, 24, 212, 208, 72, 10);
    dCtx.fill();
    dCtx.fillStyle = '#1b7a32';
    dCtx.font = '800 24px "Segoe UI", Arial, sans-serif';
    dCtx.textAlign = 'center';
    dCtx.textBaseline = 'middle';
    dCtx.fillText('HÃY BỎ RÁC', 128, 234);
    dCtx.fillText('VÀO THÙNG', 128, 264);

    const decalTex = new THREE.CanvasTexture(dCanvas);
    decalTex.colorSpace = THREE.SRGBColorSpace;
    const decalPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.40),
      new THREE.MeshStandardMaterial({
        map: decalTex,
        transparent: true,
        roughness: 0.4,
        depthWrite: false,
      })
    );
    decalPlane.position.set(0, 0.56, 0.258);
    decalPlane.rotation.x = -0.062;
    bin.add(decalPlane);

    return bin;
  }

  const greenTrashBin = createGreen240LTrashBin();
  greenTrashBin.position.set(3.15, 0.16, 6.12);
  greenTrashBin.rotation.y = -0.08;
  group.add(greenTrashBin);

  // =========================================================================
  // 6. STYLIZED SIDEWALK, STREET, PUFFY SNOW MOUNDS & CARTOON STREETLAMP
  // =========================================================================
  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(38, 0.16, 4.3),
    new THREE.MeshStandardMaterial({
      map: createStylizedSidewalkTexture(),
      roughness: 0.68,
      metalness: 0.04,
    })
  );
  sidewalk.position.set(0, 0.08, 5.15);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  const curb = new THREE.Mesh(
    createRoundedBoxGeometry(THREE, 38, 0.2, 0.3, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x8a95ad, roughness: 0.72 })
  );
  curb.position.set(0, 0.1, 7.3);
  curb.receiveShadow = true;
  group.add(curb);

  // Smooth twilight-indigo cartoon street
  const street = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 28),
    new THREE.MeshStandardMaterial({
      color: 0x20273b,
      roughness: 0.52,
      metalness: 0.12,
    })
  );
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, 0, 21.2);
  street.receiveShadow = true;
  group.add(street);

  // Wide dark twilight ground base plane underneath street & townhouses (eliminates empty purple cliff-edge)
  const horizonGround = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 140),
    new THREE.MeshStandardMaterial({
      color: 0x11162a,
      roughness: 0.9,
    })
  );
  horizonGround.rotation.x = -Math.PI / 2;
  horizonGround.position.set(0, -0.04, 4);
  group.add(horizonGround);

  // Puffy cartoon snow mounds along the curb
  [-9.5, -6.2, -3.1, 3.8, 7.1, 10.4].forEach((mx, idx) => {
    const mound = createSnowPuff(
      THREE,
      snowMat,
      1.6 + (idx % 3) * 0.45,
      0.34 + (idx % 2) * 0.1,
      0.85
    );
    mound.position.set(mx, 0.18, 7.22);
    group.add(mound);
  });

  // Rounded Pixar Cartoon Streetlamp (Light #3)
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-4.35, 0.16, 6.65);

  const lampIronMat = new THREE.MeshStandardMaterial({
    color: 0x252d40,
    roughness: 0.45,
    metalness: 0.55,
  });

  const lampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, 0.8, 12),
    lampIronMat
  );
  lampBase.position.y = 0.4;
  lampGroup.add(lampBase);

  const lampPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.13, 4.5, 12),
    lampIronMat
  );
  lampPost.position.y = 2.95;
  lampGroup.add(lampPost);

  // Glowing rounded lantern bulb
  const lanternBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfff0c2,
      emissive: 0xffc857,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    })
  );
  lanternBulb.position.y = 5.45;
  lampGroup.add(lanternBulb);

  // Cute pointed cartoon lamp hat
  const lampHat = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.36, 12),
    lampIronMat
  );
  lampHat.position.y = 5.88;
  lampGroup.add(lampHat);

  const hatSnow = createSnowPuff(THREE, snowMat, 0.46, 0.16, 0.46);
  hatSnow.position.y = 6.02;
  lampGroup.add(hatSnow);

  const streetLampLight = new THREE.PointLight(0xffcf75, 8.0, 19.0, 1.45);
  streetLampLight.position.set(0, 5.4, 0);
  lampGroup.add(streetLampLight);
  lights.streetLamp = streetLampLight;
  lights.all.push(streetLampLight);

  group.add(lampGroup);

  // =========================================================================
  // 7. ZERO-ALLOCATION ANIMATION LOOP
  // =========================================================================
  function update(t) {
    // Colorful fairy lights twinkle
    for (let i = 0; i < animatedFairyBulbs.length; i++) {
      const b = animatedFairyBulbs[i];
      const pulse = 0.62 + 0.38 * Math.sin(t * b.speed + b.phase);
      b.mat.color.copy(b.baseColor).multiplyScalar(pulse);
    }

    // Christmas tree ornaments shimmer
    for (let i = 0; i < animatedTreeBulbs.length; i++) {
      const tb = animatedTreeBulbs[i];
      const glow = 0.58 + 0.42 * Math.sin(t * tb.speed + tb.phase);
      tb.mat.color.copy(tb.baseColor).multiplyScalar(glow);
    }

    // Warm cozy streetlamp breath
    if (lights.streetLamp) {
      lights.streetLamp.intensity = 7.8 + Math.sin(t * 2.8) * 0.28;
    }

    // Gentle signboard hum
    if (signEmissiveMat) {
      signEmissiveMat.emissiveIntensity = 0.36 + Math.sin(t * 1.4) * 0.015;
    }

    // Wind gust every 10 seconds swaying the 2 outer plain pine trees & dropping pinecones
    const gustCycle = t % 10.0;
    const gustIdx = Math.floor(t / 10.0);
    const gustEnv = gustCycle < 3.2
      ? Math.sin((gustCycle / 3.2) * Math.PI)
      : 0;
    for (let i = 0; i < sidePines.length; i++) {
      const p = sidePines[i];
      const breeze = Math.sin(t * 1.4 + p.phase) * 0.018;
      const sway = Math.sin(t * 4.2 + p.phase) * 0.095 * gustEnv;
      p.mesh.rotation.z = breeze + sway;
      p.mesh.rotation.x = Math.cos(t * 3.1 + p.phase) * 0.04 * gustEnv;
    }
    if (gustIdx !== lastGustIdx && gustCycle < 0.8) {
      lastGustIdx = gustIdx;
      for (let i = 0; i < pinecones.length; i++) {
        const pc = pinecones[i];
        pc.active = true;
        pc.age = 0;
        const ang = Math.random() * Math.PI * 2;
        const rad = 0.35 + Math.random() * 0.65;
        pc.mesh.position.set(pc.treeX + Math.cos(ang) * rad, 2.2 + Math.random() * 1.4, pc.treeZ + Math.sin(ang) * rad);
        pc.vx = 0.45 + Math.random() * 0.4;
        pc.vy = -0.2;
        pc.vz = (Math.random() - 0.5) * 0.35;
        pc.mesh.visible = true;
      }
    }
    for (let i = 0; i < pinecones.length; i++) {
      const pc = pinecones[i];
      if (!pc.active) continue;
      pc.age += 0.016;
      if (pc.mesh.position.y > 0.24) {
        pc.vy -= 4.2 * 0.016;
        pc.mesh.position.x += pc.vx * 0.016;
        pc.mesh.position.y += pc.vy * 0.016;
        pc.mesh.position.z += pc.vz * 0.016;
        pc.mesh.rotation.x += 0.08;
        pc.mesh.rotation.z += 0.06;
      } else {
        pc.mesh.position.y = 0.24;
        if (pc.age > 7.5) {
          pc.active = false;
          pc.mesh.visible = false;
        }
      }
    }
  }

  // Export exact world-space roof & sidewalk bounds for lighting-fx.js snow alignment
  group.userData.roofBounds = {
    minX: -8.75,
    maxX: 8.95,
    minZ: -3.95,
    maxZ: 2.65,
    targetRoofY: 11.96,
    neighborRoofY: 11.62,
    leftNeighbor: { minX: -8.75, maxX: -2.95, minZ: -3.85, maxZ: 2.35, topY: 11.62 },
    targetHQ: { minX: -2.88, maxX: 2.88, minZ: -3.95, maxZ: 2.65, topY: 11.96 },
    rightNeighbor: { minX: 2.95, maxX: 8.95, minZ: -3.85, maxZ: 2.35, topY: 11.82 },
    sidewalkMinZ: 3.0,
    sidewalkMaxZ: 7.45,
    sidewalkY: 0.16,
  };

  return { group, update, lights };
}

// ===========================================================================
// HELPERS — ROUNDED PIXAR CARTOON GEOMETRY BUILDERS
// ===========================================================================

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createRoundedBoxGeometry(THREE, w, h, d, r) {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw * 0.45, hh * 0.45);
  shape.moveTo(-hw + rad, -hh);
  shape.lineTo(hw - rad, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  shape.lineTo(hw, hh - rad);
  shape.quadraticCurveTo(hw, hh, hw - rad, hh);
  shape.lineTo(-hw + rad, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  shape.lineTo(-hw, -hh + rad);
  shape.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, d - rad * 2),
    bevelEnabled: true,
    bevelThickness: rad,
    bevelSize: rad * 0.7,
    bevelSegments: 2,
    curveSegments: 3,
  });
  geo.center();
  return geo;
}

function createSnowPuff(THREE, mat, w, h, d) {
  const g = new THREE.Group();
  const main = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), mat);
  main.scale.set(w, h, d);
  g.add(main);
  return g;
}

function createSnowBank(THREE, mat, w, h, d, puffs) {
  const g = new THREE.Group();
  const sphereGeo = new THREE.SphereGeometry(0.5, 8, 6);
  for (let i = 0; i < puffs; i++) {
    const u = puffs === 1 ? 0.5 : i / (puffs - 1);
    const px = (u - 0.5) * (w - d * 0.6);
    const scaleY = h * (0.85 + Math.sin(u * Math.PI) * 0.35 + (i % 2) * 0.15);
    const m = new THREE.Mesh(sphereGeo, mat);
    m.position.set(px, 0, 0);
    m.scale.set((w / puffs) * 1.45, scaleY, d);
    g.add(m);
  }
  return g;
}

function createRounded156(THREE, material) {
  const g = new THREE.Group();
  const r = 0.022;

  function seg(len, x, y, horizontal) {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 6), material);
    if (horizontal) m.rotation.z = Math.PI / 2;
    m.position.set(x, y, 0);
    g.add(m);
  }

  // "1"
  seg(0.19, -0.17, 0, false);
  seg(0.04, -0.2, 0.095, true);

  // "5"
  seg(0.09, 0.0, 0.1, true);
  seg(0.08, -0.045, 0.05, false);
  seg(0.09, 0.0, 0.0, true);
  seg(0.08, 0.045, -0.05, false);
  seg(0.09, 0.0, -0.1, true);

  // "6"
  seg(0.09, 0.17, 0.1, true);
  seg(0.18, 0.125, 0.0, false);
  seg(0.09, 0.17, 0.0, true);
  seg(0.08, 0.215, -0.05, false);
  seg(0.09, 0.17, -0.1, true);

  return g;
}

let _cachedPineAssets = null;

function getDetailedPineAssets(THREE) {
  if (_cachedPineAssets) return _cachedPineAssets;

  // 1. Procedural pine bark canvas texture
  const barkCanvas = document.createElement('canvas');
  barkCanvas.width = 128;
  barkCanvas.height = 256;
  const bCtx = barkCanvas.getContext('2d');
  bCtx.fillStyle = '#563621';
  bCtx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 65; i++) {
    const x = (i * 19) % 128;
    const w = 2 + (i % 5);
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(42, 24, 13, 0.55)' : 'rgba(116, 76, 48, 0.35)';
    bCtx.fillRect(x, 0, w, 256);
  }
  const barkTex = new THREE.CanvasTexture(barkCanvas);
  barkTex.colorSpace = THREE.SRGBColorSpace;
  barkTex.wrapS = THREE.RepeatWrapping;
  barkTex.wrapT = THREE.RepeatWrapping;

  const barkMat = new THREE.MeshStandardMaterial({
    map: barkTex,
    roughness: 0.88,
    metalness: 0.02,
  });

  // 2. High-detail individual pine needles & twigs frond texture (alpha cutout)
  const fCanvas = document.createElement('canvas');
  fCanvas.width = 256;
  fCanvas.height = 256;
  const fCtx = fCanvas.getContext('2d');
  fCtx.clearRect(0, 0, 256, 256);

  // Helper to paint fine radiating pine needles along a twig segment
  function drawNeedleCluster(x0, y0, x1, y1, count, needleLen) {
    // Central woody twig
    fCtx.strokeStyle = '#4e311d';
    fCtx.lineWidth = 3.2;
    fCtx.lineCap = 'round';
    fCtx.beginPath();
    fCtx.moveTo(x0, y0);
    fCtx.lineTo(x1, y1);
    fCtx.stroke();

    const dx = x1 - x0;
    const dy = y1 - y0;
    const baseAngle = Math.atan2(dy, dx);
    const shades = ['#124727', '#1a5f34', '#237a43', '#2e9151', '#45a864'];

    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const px = x0 + dx * t;
      const py = y0 + dy * t;
      const taper = 1.0 - t * 0.52;
      const len = needleLen * taper * (0.78 + ((i * 37) % 10) * 0.045);

      for (const side of [-1, 1]) {
        const spread = side * (0.48 + ((i * 17) % 7) * 0.06);
        const ang = baseAngle + spread;
        fCtx.strokeStyle = shades[(i + (side > 0 ? 1 : 0)) % shades.length];
        fCtx.lineWidth = 2.0;
        fCtx.beginPath();
        fCtx.moveTo(px, py);
        fCtx.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
        fCtx.stroke();
      }
    }
    // Tip needles fanning forward
    for (let k = -2; k <= 2; k++) {
      const ang = baseAngle + k * 0.22;
      fCtx.strokeStyle = '#3c9c5c';
      fCtx.lineWidth = 1.9;
      fCtx.beginPath();
      fCtx.moveTo(x1, y1);
      fCtx.lineTo(x1 + Math.cos(ang) * (needleLen * 0.55), y1 + Math.sin(ang) * (needleLen * 0.55));
      fCtx.stroke();
    }
  }

  // Main central pine bough + lush overlapping lateral branchlets with dense fine needles
  drawNeedleCluster(128, 248, 128, 16, 54, 42);
  drawNeedleCluster(128, 224, 34, 166, 26, 32);
  drawNeedleCluster(128, 224, 222, 166, 26, 32);
  drawNeedleCluster(128, 186, 38, 122, 24, 30);
  drawNeedleCluster(128, 186, 218, 122, 24, 30);
  drawNeedleCluster(128, 144, 48, 84, 22, 27);
  drawNeedleCluster(128, 144, 208, 84, 22, 27);
  drawNeedleCluster(128, 102, 64, 52, 18, 23);
  drawNeedleCluster(128, 102, 192, 52, 18, 23);
  drawNeedleCluster(128, 66, 88, 30, 14, 18);
  drawNeedleCluster(128, 66, 168, 30, 14, 18);

  const frondTex = new THREE.CanvasTexture(fCanvas);
  frondTex.colorSpace = THREE.SRGBColorSpace;
  frondTex.anisotropy = 4;

  const frondMat = new THREE.MeshStandardMaterial({
    map: frondTex,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.02,
  });

  // Curved 3D bough plane geometry (local origin at stem base, extending along +Z with gentle natural droop)
  const frondGeo = new THREE.PlaneGeometry(1, 1, 3, 4);
  frondGeo.rotateX(-Math.PI / 2); // now lies in XZ, stem at z = +0.5 -> tip at z = -0.5
  frondGeo.rotateY(Math.PI);      // flip so stem is at z = -0.5, tip at z = +0.5
  frondGeo.translate(0, 0, 0.5);  // stem anchored at z = 0, tip at z = +1.0
  const fPos = frondGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const fx = fPos.getX(i);
    const fz = fPos.getZ(i);
    // Gentle arch along branch length + slight V-cup across width for lush 3D needle depth
    const archY = Math.sin(fz * Math.PI) * 0.09 - fz * fz * 0.14 - Math.abs(fx) * 0.08;
    fPos.setY(i, archY);
  }
  frondGeo.computeVertexNormals();

  // Slender woody limb geometry tucked slightly beneath the needles
  const limbGeo = new THREE.CylinderGeometry(0.008, 0.018, 1, 5);
  limbGeo.rotateX(Math.PI / 2);
  limbGeo.translate(0, -0.02, 0.45);

  const innerCoreMat = new THREE.MeshStandardMaterial({
    color: 0x103d21,
    roughness: 0.85,
  });

  _cachedPineAssets = { barkMat, frondMat, frondGeo, limbGeo, innerCoreMat };
  return _cachedPineAssets;
}

function createCartoonChristmasTree(THREE, animatedTreeBulbs, starMat, bare = false, opts = {}) {
  const tree = new THREE.Group();
  const { barkMat, frondMat, frondGeo, limbGeo, innerCoreMat } = getDetailedPineAssets(THREE);

  const potted = opts.potted !== undefined ? opts.potted : true;
  const trunkHeight = opts.trunkHeight !== undefined ? opts.trunkHeight : (potted ? 0.42 : 0.98);
  const foliageHeight = opts.foliageHeight !== undefined ? opts.foliageHeight : 2.35;
  const baseRadius = opts.baseRadius !== undefined ? opts.baseRadius : 0.92;
  const tiers = opts.tiers !== undefined ? opts.tiers : 8;
  const totalHeight = trunkHeight + foliageHeight;

  if (potted) {
    // Chunky red festive pot with rim for the porch Christmas tree
    const potMat = new THREE.MeshStandardMaterial({ color: 0xc92a35, roughness: 0.48 });
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.21, 0.36, 14),
      potMat
    );
    pot.position.y = 0.18;
    tree.add(pot);

    const potRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.29, 0.06, 14),
      potMat
    );
    potRim.position.y = 0.37;
    tree.add(potRim);
  } else {
    // Natural flared root base for outdoor pine trees
    const rootBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.19, 0.24, 8),
      barkMat
    );
    rootBase.position.y = 0.12;
    tree.add(rootBase);
  }

  // Realistic tapered woody pine trunk (clearly visible at base, stops inside upper crown)
  const trunkStartY = potted ? 0.34 : 0.0;
  const trunkLen = totalHeight - trunkStartY - 0.38;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, potted ? 0.105 : 0.14, trunkLen, 10),
    barkMat
  );
  trunk.position.y = trunkStartY + trunkLen * 0.5;
  tree.add(trunk);

  // Compact dark inner evergreen shadow core hidden deep inside the needles
  const innerCore = new THREE.Mesh(
    new THREE.ConeGeometry(baseRadius * 0.22, foliageHeight * 0.72, 9),
    innerCoreMat
  );
  innerCore.position.y = trunkHeight + foliageHeight * 0.40;
  tree.add(innerCore);

  // Dense layered whorls of individual woody branches + lush overlapping pine-needle fronds
  // Batched into 2 InstancedMesh objects per tree (1,740 draw calls -> 6 draw calls across 3 trees!)
  const limbMatrices = [];
  const frondMatrices = [];
  const pivotObj = new THREE.Object3D();
  const childObj = new THREE.Object3D();
  const matWorld = new THREE.Matrix4();

  for (let tier = 0; tier < tiers; tier++) {
    const frac = tier / Math.max(1, tiers - 1); // 0 = bottom, 1 = top
    const yTier = trunkHeight + frac * (foliageHeight - 0.22);
    // Smooth conical taper all the way to a crisp narrow apex
    const branchLen = baseRadius * Math.pow(1.0 - frac * 0.89, 1.08);
    const branchCount = Math.max(5, Math.round(12 - frac * 6.5));
    // Gentle droop at base (keeps trunk/pot clearly visible), sweeping slightly upward near apex
    const droopPitch = 0.14 * (1.0 - frac * 1.45) - frac * 0.28;

    for (let b = 0; b < branchCount; b++) {
      const jitter = ((tier * 7 + b * 13) % 10) * 0.025 - 0.125;
      const yaw = (b / branchCount) * Math.PI * 2 + tier * 0.55 + jitter * 0.3;
      const len = branchLen * (0.90 + ((tier * 5 + b * 11) % 7) * 0.03);
      const frondW = len * (0.94 + (1 - frac) * 0.16);
      const crossRoll = tier === 0 ? 0.42 : 0.60;

      pivotObj.position.set(0, yTier + jitter * 0.04, 0);
      pivotObj.rotation.order = 'YXZ';
      pivotObj.rotation.set(droopPitch + jitter * 0.08, yaw, 0);
      pivotObj.scale.set(1, 1, 1);
      pivotObj.updateMatrix();

      // Subtle woody limb underneath the needles
      childObj.position.set(0, 0, 0);
      childObj.rotation.set(0, 0, 0);
      childObj.scale.set(1 - frac * 0.5, 1 - frac * 0.5, len * 0.74);
      childObj.updateMatrix();
      matWorld.multiplyMatrices(pivotObj.matrix, childObj.matrix);
      limbMatrices.push(matWorld.clone());

      // Main arched horizontal needle bough
      childObj.rotation.set(0, 0, 0);
      childObj.scale.set(frondW, 1, len);
      childObj.updateMatrix();
      matWorld.multiplyMatrices(pivotObj.matrix, childObj.matrix);
      frondMatrices.push(matWorld.clone());

      // Crossed vertical/angled needle fronds for thick 3D fullness from every angle
      childObj.rotation.set(0, 0, crossRoll);
      childObj.scale.set(frondW * 0.88, 1, len * 0.96);
      childObj.updateMatrix();
      matWorld.multiplyMatrices(pivotObj.matrix, childObj.matrix);
      frondMatrices.push(matWorld.clone());

      childObj.rotation.set(0, 0, -crossRoll);
      childObj.scale.set(frondW * 0.88, 1, len * 0.96);
      childObj.updateMatrix();
      matWorld.multiplyMatrices(pivotObj.matrix, childObj.matrix);
      frondMatrices.push(matWorld.clone());
    }
  }

  // Clean pointed pine-needle apex spire (YXZ order so fronds wrap tightly upward, never splaying sideways)
  for (let s = 0; s < 4; s++) {
    pivotObj.position.set(0, totalHeight - 0.30, 0);
    pivotObj.rotation.order = 'YXZ';
    pivotObj.rotation.set(-Math.PI / 2 + 0.09, (s * Math.PI * 2) / 4, 0);
    pivotObj.scale.set(0.18, 1, 0.34);
    pivotObj.updateMatrix();
    frondMatrices.push(pivotObj.matrix.clone());
  }
  pivotObj.position.set(0, totalHeight - 0.18, 0);
  pivotObj.rotation.order = 'YXZ';
  pivotObj.rotation.set(-Math.PI / 2, 0, 0);
  pivotObj.scale.set(0.12, 1, 0.26);
  pivotObj.updateMatrix();
  frondMatrices.push(pivotObj.matrix.clone());

  const limbInstanced = new THREE.InstancedMesh(limbGeo, barkMat, limbMatrices.length);
  for (let i = 0; i < limbMatrices.length; i++) limbInstanced.setMatrixAt(i, limbMatrices[i]);
  limbInstanced.instanceMatrix.needsUpdate = true;
  tree.add(limbInstanced);

  const frondInstanced = new THREE.InstancedMesh(frondGeo, frondMat, frondMatrices.length);
  for (let i = 0; i < frondMatrices.length; i++) frondInstanced.setMatrixAt(i, frondMatrices[i]);
  frondInstanced.instanceMatrix.needsUpdate = true;
  tree.add(frondInstanced);

  if (bare) {
    return tree;
  }

  // Chunky golden star topper
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), starMat);
  star.position.y = 2.62;
  tree.add(star);

  // Colorful cartoon ornaments (4 shared phase buckets)
  const palette = [0xff4d6d, 0xffd166, 0x4cc9f0, 0xff9f1c];
  const treeBuckets = palette.map((hex, idx) => {
    const baseColor = new THREE.Color(hex);
    const mat = new THREE.MeshBasicMaterial({ color: baseColor.clone() });
    animatedTreeBulbs.push({
      mat,
      baseColor,
      phase: idx * 1.57,
      speed: 2.5 + idx * 0.45,
    });
    return mat;
  });

  const orbGeo = new THREE.SphereGeometry(0.055, 8, 8);
  for (let i = 0; i < 24; i++) {
    const frac = i / 24;
    const y = 0.52 + frac * 1.92;
    const radius = (1 - frac * 0.76) * 0.72;
    const angle = i * 2.399;
    const orb = new THREE.Mesh(orbGeo, treeBuckets[i % treeBuckets.length]);
    orb.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    tree.add(orb);
  }

  return tree;
}

function createCartoonGiftBox(THREE, size, boxHex, ribbonHex) {
  const g = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: boxHex, roughness: 0.55 });
  const ribMat = new THREE.MeshStandardMaterial({ color: ribbonHex, roughness: 0.4 });

  const body = new THREE.Mesh(
    createRoundedBoxGeometry(THREE, size, size, size, size * 0.12),
    boxMat
  );
  g.add(body);

  const band1 = new THREE.Mesh(
    new THREE.BoxGeometry(size + 0.03, size + 0.03, size * 0.2),
    ribMat
  );
  g.add(band1);

  const band2 = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.2, size + 0.03, size + 0.03),
    ribMat
  );
  g.add(band2);

  // Cute top ribbon bow
  const bow = new THREE.Mesh(new THREE.SphereGeometry(size * 0.16, 8, 6), ribMat);
  bow.position.y = size / 2 + size * 0.08;
  bow.scale.set(1.4, 0.7, 1.0);
  g.add(bow);

  return g;
}

// ===========================================================================
// HELPER: Cozy Pixar 3D Office Interior (Matched to Real Target Media Layout)
// ===========================================================================
function createPixarOfficeInterior(THREE, lobbyZ, intBackZ, intW, baseFloorY = 1.08) {
  const office = new THREE.Group();
  office.name = 'TargetMediaOfficeInterior';

  const lightWoodMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.55 });
  const crispWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfaf8f5, roughness: 0.4 });
  const blackMetalMat = new THREE.MeshStandardMaterial({ color: 0x1d222b, roughness: 0.38, metalness: 0.55 });
  const meshChairMat = new THREE.MeshStandardMaterial({ color: 0x252a34, roughness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd5dbe3, roughness: 0.25, metalness: 0.85 });
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x9be2ff });
  const plantLeafMat = new THREE.MeshStandardMaterial({ color: 0x2d8a4e, roughness: 0.65 });
  const potMat = new THREE.MeshStandardMaterial({ color: 0xede6da, roughness: 0.55 });

  // 1. Light Cream/Ivory Tiled Floor + Sleek Black Baseboard & Framed Screen on Right Wall
  const floorY = baseFloorY + 0.01;
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = 256;
  tileCanvas.height = 256;
  const tCtx = tileCanvas.getContext('2d');
  tCtx.fillStyle = '#f3ece0';
  tCtx.fillRect(0, 0, 256, 256);
  tCtx.strokeStyle = 'rgba(180, 168, 150, 0.45)';
  tCtx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    tCtx.beginPath();
    tCtx.moveTo(i, 0);
    tCtx.lineTo(i, 256);
    tCtx.moveTo(0, i);
    tCtx.lineTo(256, i);
    tCtx.stroke();
  }
  const tileTex = new THREE.CanvasTexture(tileCanvas);
  tileTex.wrapS = THREE.RepeatWrapping;
  tileTex.wrapT = THREE.RepeatWrapping;
  tileTex.repeat.set(3, 3);
  tileTex.colorSpace = THREE.SRGBColorSpace;

  const intD = lobbyZ - intBackZ;
  const tiledFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(intW, intD),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.35, metalness: 0.05 })
  );
  tiledFloor.rotation.x = -Math.PI / 2;
  tiledFloor.position.set(0, floorY, lobbyZ - intD / 2);
  office.add(tiledFloor);

  // Sleek black baseboard strip along the right wall & back wall
  const rightWallX = intW / 2 - 0.02;
  const rightBaseboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.14, intD),
    blackMetalMat
  );
  rightBaseboard.position.set(rightWallX, floorY + 0.07, lobbyZ - intD / 2);
  office.add(rightBaseboard);

  const backBaseboard = new THREE.Mesh(
    new THREE.BoxGeometry(intW, 0.14, 0.05),
    blackMetalMat
  );
  backBaseboard.position.set(0, floorY + 0.07, intBackZ + 0.03);
  office.add(backBaseboard);

  // Framed wall screen/board on the right wall
  const boardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.68, 1.1),
    blackMetalMat
  );
  boardFrame.position.set(rightWallX - 0.02, floorY + 1.65, lobbyZ - intD * 0.55);
  office.add(boardFrame);

  const boardScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.98, 0.58),
    new THREE.MeshStandardMaterial({ color: 0xeaf1f8, emissive: 0x3b4d66, emissiveIntensity: 0.25 })
  );
  boardScreen.rotation.y = -Math.PI / 2;
  boardScreen.position.set(rightWallX - 0.055, floorY + 1.65, lobbyZ - intD * 0.55);
  office.add(boardScreen);

  // 2. Modern Target Media Reception Desk (Back-Right Corner, matched to real photo)
  const recX = 1.05;
  const recZ = intBackZ + 0.56;
  const recGroup = new THREE.Group();
  recGroup.position.set(recX, floorY, recZ);

  // Crisp white main body (1.75 x 0.85 x 0.58)
  const recW = 1.75;
  const recH = 0.85;
  const recD = 0.58;
  const recMain = new THREE.Mesh(
    new THREE.BoxGeometry(recW, recH, recD),
    crispWhiteMat
  );
  recMain.position.set(0, recH / 2, 0);
  recGroup.add(recMain);

  // Thin horizontal brushed-gold accent strip running across the lower front
  const brushedGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd9b35b,
    roughness: 0.28,
    metalness: 0.85,
  });
  const goldStrip = new THREE.Mesh(
    new THREE.BoxGeometry(recW + 0.01, 0.025, 0.02),
    brushedGoldMat
  );
  goldStrip.position.set(0, 0.16, recD / 2 + 0.005);
  recGroup.add(goldStrip);

  // Warm light-oak vertical-grain texture for the elevated left panel
  const oakCanvas = document.createElement('canvas');
  oakCanvas.width = 256;
  oakCanvas.height = 256;
  const oCtx = oakCanvas.getContext('2d');
  oCtx.fillStyle = '#d7ad78';
  oCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 4) {
    const shade = 205 + Math.sin(x * 0.22) * 14 + (x % 8 === 0 ? -10 : 6);
    oCtx.fillStyle = `rgb(${shade | 0},${(shade - 40) | 0},${(shade - 90) | 0})`;
    oCtx.fillRect(x, 0, 3, 256);
  }
  const oakTex = new THREE.CanvasTexture(oakCanvas);
  oakTex.colorSpace = THREE.SRGBColorSpace;
  const oakWoodMat = new THREE.MeshStandardMaterial({
    map: oakTex,
    roughness: 0.52,
    metalness: 0.04,
  });

  // Elevated left oak-wood panel with distinctive 45° chamfered bottom-right corner
  // 5-point THREE.Shape extruded over the left half of the front face
  const woodPanelW = 0.92;
  const woodPanelH = 0.82; // spans y = 0.23 -> 1.05
  const chamfer = 0.28;
  const woodShape = new THREE.Shape();
  woodShape.moveTo(0, 0);
  woodShape.lineTo(woodPanelW - chamfer, 0);
  woodShape.lineTo(woodPanelW, chamfer);
  woodShape.lineTo(woodPanelW, woodPanelH);
  woodShape.lineTo(0, woodPanelH);
  woodShape.closePath();

  const woodFrontGeo = new THREE.ExtrudeGeometry(woodShape, {
    depth: 0.045,
    bevelEnabled: false,
  });
  const woodFront = new THREE.Mesh(woodFrontGeo, oakWoodMat);
  woodFront.position.set(-recW / 2 - 0.01, 0.23, recD / 2 - 0.01);
  recGroup.add(woodFront);

  // Elevated left oak-wood upper box wrapping around the left side & top (height 1.05)
  const woodUpperBox = new THREE.Mesh(
    new THREE.BoxGeometry(woodPanelW, 0.22, recD + 0.02),
    oakWoodMat
  );
  woodUpperBox.position.set(-recW / 2 + woodPanelW / 2, 0.94, 0.005);
  recGroup.add(woodUpperBox);

  // Props on elevated wood top (y = 1.05):
  // 1) Lush green potted plant
  const recPlant = createMiniDeskPlant(THREE, potMat, plantLeafMat, 1.35);
  recPlant.position.set(-recW / 2 + 0.44, 1.05, 0.02);
  recGroup.add(recPlant);

  // 2) Small blue-white desk calendar
  const calGroup = new THREE.Group();
  const calBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.14, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.5 })
  );
  calBase.position.y = 0.07;
  calGroup.add(calBase);
  const calStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.182, 0.045, 0.082),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 })
  );
  calStripe.position.y = 0.03;
  calGroup.add(calStripe);
  calGroup.position.set(-recW / 2 + 0.16, 1.05, 0.06);
  calGroup.rotation.y = 0.18;
  recGroup.add(calGroup);

  // Props on lower white right counter (y = 0.85):
  // 1) Small red gift bag
  const bagMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const redBag = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.12), bagMat);
  redBag.position.set(0.46, recH + 0.12, 0.05);
  recGroup.add(redBag);
  const bagHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.05, 0.008, 6, 12, Math.PI),
    blackMetalMat
  );
  bagHandle.position.set(0.46, recH + 0.24, 0.05);
  recGroup.add(bagHandle);

  // 2) Black office phone
  const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.16), blackMetalMat);
  phoneBody.position.set(0.2, recH + 0.045, 0.02);
  phoneBody.rotation.y = -0.15;
  recGroup.add(phoneBody);

  office.add(recGroup);

  // Authentic official Target Media wall logo behind the reception desk (alpha-keyed from ./assets/targetmedia-logo.jpg)
  const wallLogoW = 1024;
  const wallLogoH = 307;
  const wallLogoCanvas = document.createElement('canvas');
  wallLogoCanvas.width = wallLogoW;
  wallLogoCanvas.height = wallLogoH;
  const wlCtx = wallLogoCanvas.getContext('2d', { willReadFrequently: true });
  wlCtx.clearRect(0, 0, wallLogoW, wallLogoH);

  const wallLogoTex = new THREE.CanvasTexture(wallLogoCanvas);
  wallLogoTex.colorSpace = THREE.SRGBColorSpace;
  wallLogoTex.anisotropy = 8;

  const wallLogoImg = new Image();
  wallLogoImg.crossOrigin = 'anonymous';
  wallLogoImg.onload = () => {
    wlCtx.clearRect(0, 0, wallLogoW, wallLogoH);
    const sc = Math.min(
      wallLogoW / wallLogoImg.naturalWidth,
      wallLogoH / wallLogoImg.naturalHeight
    );
    const dw = wallLogoImg.naturalWidth * sc;
    const dh = wallLogoImg.naturalHeight * sc;
    wlCtx.drawImage(
      wallLogoImg,
      (wallLogoW - dw) / 2,
      (wallLogoH - dh) / 2,
      dw,
      dh
    );

    const imgData = wlCtx.getImageData(0, 0, wallLogoW, wallLogoH);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const m = Math.min(r, g, b);
      const alpha =
        m > 245 ? 0 : m > 195 ? Math.round(((245 - m) / 50) * 255) : 255;
      if (alpha === 0) {
        d[i + 3] = 0;
      } else if (alpha < 255) {
        const aNorm = alpha / 255;
        const invWhite = 255 * (1 - aNorm);
        d[i] = Math.max(0, Math.min(255, Math.round((r - invWhite) / aNorm)));
        d[i + 1] = Math.max(0, Math.min(255, Math.round((g - invWhite) / aNorm)));
        d[i + 2] = Math.max(0, Math.min(255, Math.round((b - invWhite) / aNorm)));
        d[i + 3] = alpha;
      } else {
        d[i + 3] = 255;
      }
    }
    wlCtx.putImageData(imgData, 0, 0);
    wallLogoTex.needsUpdate = true;
  };
  wallLogoImg.src = './assets/targetmedia-logo.jpg';

  const wallLogoPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.38, 0.415),
    new THREE.MeshStandardMaterial({
      map: wallLogoTex,
      transparent: true,
      roughness: 0.48,
      metalness: 0.02,
      depthWrite: false,
    })
  );
  wallLogoPlane.position.set(1.28, floorY + 1.68, intBackZ + 0.03);
  office.add(wallLogoPlane);

  // Festive Indoor Back-Wall Decoration: Warm Fairy String Lights + "Merry Christmas" Banner
  const xmasCanvas = document.createElement('canvas');
  xmasCanvas.width = 1024;
  xmasCanvas.height = 360;
  const xCtx = xmasCanvas.getContext('2d');
  xCtx.clearRect(0, 0, 1024, 360);

  // Soft warm red/gold holiday glow behind lettering
  const glowGrad = xCtx.createRadialGradient(512, 178, 30, 512, 178, 420);
  glowGrad.addColorStop(0, 'rgba(255, 214, 120, 0.26)');
  glowGrad.addColorStop(1, 'rgba(255, 214, 120, 0)');
  xCtx.fillStyle = glowGrad;
  xCtx.fillRect(0, 0, 1024, 360);

  // Decorative holly & gold stars around lettering
  xCtx.fillStyle = '#2d8a4e';
  [[155, 110], [868, 110]].forEach(([hx, hy]) => {
    xCtx.beginPath();
    xCtx.ellipse(hx - 14, hy, 18, 9, -0.4, 0, Math.PI * 2);
    xCtx.ellipse(hx + 14, hy, 18, 9, 0.4, 0, Math.PI * 2);
    xCtx.fill();
    xCtx.fillStyle = '#d92638';
    xCtx.beginPath();
    xCtx.arc(hx, hy + 4, 7, 0, Math.PI * 2);
    xCtx.arc(hx - 8, hy + 9, 6, 0, Math.PI * 2);
    xCtx.arc(hx + 8, hy + 9, 6, 0, Math.PI * 2);
    xCtx.fill();
    xCtx.fillStyle = '#2d8a4e';
  });

  // Crisp festive "Merry Christmas" script
  xCtx.textAlign = 'center';
  xCtx.textBaseline = 'middle';
  xCtx.shadowColor = 'rgba(255, 180, 60, 0.85)';
  xCtx.shadowBlur = 18;
  xCtx.fillStyle = '#c81e2b';
  xCtx.font = 'italic 700 118px Georgia, "Times New Roman", serif';
  xCtx.fillText('Merry', 512, 118);
  xCtx.fillStyle = '#d97706';
  xCtx.font = 'italic 700 124px Georgia, "Times New Roman", serif';
  xCtx.fillText('Christmas', 512, 232);
  xCtx.shadowBlur = 0;

  // Tiny sparkling gold stars
  xCtx.fillStyle = '#fbbf24';
  xCtx.font = '700 34px Arial, sans-serif';
  [
    [225, 175],
    [800, 175],
    [310, 62],
    [714, 62],
    [512, 314],
  ].forEach(([sx, sy]) => xCtx.fillText('✦', sx, sy));

  const xmasBannerTex = new THREE.CanvasTexture(xmasCanvas);
  xmasBannerTex.colorSpace = THREE.SRGBColorSpace;
  xmasBannerTex.anisotropy = 8;

  const xmasBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.62),
    new THREE.MeshStandardMaterial({
      map: xmasBannerTex,
      emissiveMap: xmasBannerTex,
      emissive: new THREE.Color(0xfff1d0),
      emissiveIntensity: 0.35,
      transparent: true,
      roughness: 0.4,
      depthWrite: false,
    })
  );
  xmasBanner.position.set(-0.78, floorY + 1.66, intBackZ + 0.035);
  office.add(xmasBanner);

  // Draped warm fairy string lights across the upper indoor back wall (2 graceful swags)
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x2b2d36, roughness: 0.8 });
  const bulbColors = [0xffe082, 0xffb74d, 0xff6b6b, 0x80ed99, 0x72efdd, 0xffd166];
  const bulbMats = bulbColors.map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        emissive: c,
        emissiveIntensity: 1.2,
        roughness: 0.25,
      })
  );
  const bulbGeo = new THREE.SphereGeometry(0.032, 8, 6);
  const swags = [
    { x0: -intW / 2 + 0.14, x1: 0.0 },
    { x0: 0.0, x1: intW / 2 - 0.14 },
  ];
  let bulbIdx = 0;
  swags.forEach((sw) => {
    const pts = [];
    const steps = 11;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const bx = sw.x0 + (sw.x1 - sw.x0) * u;
      const dip = Math.sin(u * Math.PI) * 0.28;
      const by = floorY + 2.34 - dip;
      pts.push(new THREE.Vector3(bx, by, intBackZ + 0.045));
      if (i > 0 && i < steps) {
        const bulb = new THREE.Mesh(bulbGeo, bulbMats[bulbIdx % bulbMats.length]);
        bulb.position.set(bx, by - 0.035, intBackZ + 0.055);
        office.add(bulb);
        bulbIdx++;
      }
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.008, 5, false), wireMat);
    office.add(wire);
  });

  // 3. Two White 4-Person Cluster Worktables strictly inside the room
  //    (verified >= 0.42 clearance from front glass lobbyZ, back wall, left wall, and reception desk)
  function createSwivelChair(facingSignZ) {
    const ch = new THREE.Group();
    const seat = new THREE.Mesh(
      createRoundedBoxGeometry(THREE, 0.3, 0.06, 0.3, 0.03),
      meshChairMat
    );
    seat.position.y = 0.44;
    ch.add(seat);

    const back = new THREE.Mesh(
      createRoundedBoxGeometry(THREE, 0.28, 0.42, 0.045, 0.025),
      meshChairMat
    );
    back.position.set(0, 0.66, -facingSignZ * 0.13);
    ch.add(back);

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.36, 6),
      chromeMat
    );
    stem.position.y = 0.22;
    ch.add(stem);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 0.04, 5),
      chromeMat
    );
    base.position.y = 0.03;
    ch.add(base);
    return ch;
  }

  function createLaptop(facingSignZ) {
    const lp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.18), blackMetalMat);
    lp.add(base);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.17, 0.02), blackMetalMat);
    lid.position.set(0, 0.085, facingSignZ * 0.085);
    lid.rotation.x = -facingSignZ * 0.18;
    lp.add(lid);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), screenMat);
    scr.position.set(0, 0.085, facingSignZ * 0.072);
    scr.rotation.x = -facingSignZ * 0.18;
    if (facingSignZ < 0) scr.rotation.y = Math.PI;
    lp.add(scr);
    return lp;
  }

  function addClusterWorktable(tx, tz) {
    const tbl = new THREE.Group();
    const tw = 1.04; // runs along world Z after Math.PI/2 rotation
    const td = 0.72; // runs along world X after Math.PI/2 rotation
    const th = 0.72;

    // Clean spacious white rectangular tabletop
    const top = new THREE.Mesh(
      createRoundedBoxGeometry(THREE, tw, 0.055, td, 0.02),
      crispWhiteMat
    );
    top.position.y = th;
    tbl.add(top);

    // 4 Slim black metal legs
    const legGeo = new THREE.BoxGeometry(0.04, th, 0.04);
    [
      [-tw / 2 + 0.07, -td / 2 + 0.07],
      [tw / 2 - 0.07, -td / 2 + 0.07],
      [-tw / 2 + 0.07, td / 2 - 0.07],
      [tw / 2 - 0.07, td / 2 - 0.07],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, blackMetalMat);
      leg.position.set(lx, th / 2, lz);
      tbl.add(leg);
    });

    // 4 Black mesh swivel chairs tucked neatly along left/right sides (max offset ±0.64 from tx)
    [-0.27, 0.27].forEach((cx) => {
      const chBack = createSwivelChair(1);
      chBack.position.set(cx, 0, -td / 2 - 0.12);
      tbl.add(chBack);

      const chFront = createSwivelChair(-1);
      chFront.position.set(cx, 0, td / 2 + 0.12);
      tbl.add(chFront);

      // Laptops on the white desk facing each seat
      const lpBack = createLaptop(1);
      lpBack.position.set(cx, th + 0.035, -0.17);
      tbl.add(lpBack);

      const lpFront = createLaptop(-1);
      lpFront.position.set(cx, th + 0.035, 0.17);
      tbl.add(lpFront);
    });

    // Small green desk plant & colorful file folders/notebooks in center
    const dPlant = createMiniDeskPlant(THREE, potMat, plantLeafMat, 0.55);
    dPlant.position.set(0.0, th + 0.03, 0.0);
    tbl.add(dPlant);

    const folderColors = [0x3b82f6, 0xef4444, 0xf59e0b];
    folderColors.forEach((col, i) => {
      const folder = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.022, 0.13),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })
      );
      folder.position.set(-0.14 + i * 0.025, th + 0.04 + i * 0.024, 0.01);
      folder.rotation.y = (i - 1) * 0.15;
      tbl.add(folder);
    });

    tbl.position.set(tx, floorY, tz);
    // Long axis runs front-to-back (along Z); chairs sit on left/right sides (along X)
    // Guaranteed >= 0.42 clearance from front glass (lobbyZ), back wall, left wall & reception desk
    tbl.rotation.y = Math.PI / 2;
    office.add(tbl);
  }

  // Two desks lined up front-to-back along left-center:
  // Desk 1 z in [-1.00, +0.04] (0.42 behind lobbyZ=0.46)
  // Desk 2 z in [-2.20, -1.16] (0.44 ahead of intBackZ=-2.64)
  // Both x with chairs in [-1.60, -0.32] (0.48 from left wall, 0.495 from reception desk)
  addClusterWorktable(-0.96, lobbyZ - 0.94);
  addClusterWorktable(-0.96, lobbyZ - 2.14);

  return office;
}

function createMiniDeskPlant(THREE, potMat, leafMat, scale = 1) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.14, 8), potMat);
  pot.position.y = 0.07;
  g.add(pot);
  const foliage = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), leafMat);
  foliage.position.y = 0.2;
  foliage.scale.set(1, 1.15, 1);
  g.add(foliage);
  g.scale.setScalar(scale);
  return g;
}
