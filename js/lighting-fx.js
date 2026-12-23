// ============================================================================
// Team 5 — Lighting & VFX (Pixar Cartoon Cozy Winter Night)
// createLightingAndFX(THREE, scene, renderer)
//   -> { update(t, dt, cardPos, emitTrail), triggerCelebrationFireworks(), resetSnow() }
// ============================================================================

export function createLightingAndFX(THREE, scene, renderer) {
  // --------------------------------------------------------------------------
  // Renderer / scene mood (static shadow map for 60 FPS)
  // --------------------------------------------------------------------------
  if (renderer) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.BasicShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
  }
  scene.background = new THREE.Color(0x101330);
  scene.fog = new THREE.FogExp2(0x16193e, 0.0082);

  // --------------------------------------------------------------------------
  // Shared textures
  // --------------------------------------------------------------------------
  function createSoftGlowTexture(innerColor, midColor, outerColor, size = 128) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const h = size / 2;
    const g = ctx.createRadialGradient(h, h, 1, h, h, h);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.38, midColor);
    g.addColorStop(1, outerColor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const softSpriteTex = createSoftGlowTexture(
    'rgba(255,255,255,1)',
    'rgba(255,244,225,0.52)',
    'rgba(255,244,225,0)'
  );
  const sparkTex = createSoftGlowTexture(
    'rgba(255,255,255,1)',
    'rgba(255,255,255,0.35)',
    'rgba(255,255,255,0)',
    64
  );

  // BSL / Complementary Minecraft-Shader style warm volumetric lantern & lobby glow halos (0 FPS cost!)
  const warmHaloTex = createSoftGlowTexture(
    'rgba(255, 220, 145, 0.72)',
    'rgba(255, 168, 72, 0.24)',
    'rgba(255, 130, 40, 0)',
    128
  );
  const volumetricHalos = [];
  [
    { x: -2.44, y: 2.15, z: 3.88, s: 2.35, op: 0.62, phase: 0.0 }, // Left gate lantern
    { x: 2.44, y: 2.15, z: 3.88, s: 2.35, op: 0.62, phase: 1.4 },  // Right gate lantern
    { x: -3.28, y: 4.95, z: 5.35, s: 4.2, op: 0.56, phase: 2.7 },  // Streetlamp warm halo
    { x: 0.0, y: 2.65, z: 2.15, s: 5.4, op: 0.32, phase: 0.8 },    // Cozy indoor lobby volumetric spill
  ].forEach((h) => {
    const mat = new THREE.SpriteMaterial({
      map: warmHaloTex,
      transparent: true,
      opacity: h.op,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(h.x, h.y, h.z);
    sp.scale.set(h.s, h.s, 1);
    scene.add(sp);
    volumetricHalos.push({ sp, mat, baseOp: h.op, baseS: h.s, phase: h.phase });
  });

  // Complementary / BSL Shader FX Group (toggled via ✨ Shader: BSL for strong PCs)
  const bslShaderGroup = new THREE.Group();
  bslShaderGroup.visible = false;

  // 1) Volumetric diagonal moonlight god-rays slanting down from the moon
  const rayCanvas = document.createElement('canvas');
  rayCanvas.width = 128;
  rayCanvas.height = 512;
  const rCtx = rayCanvas.getContext('2d');
  const rGradY = rCtx.createLinearGradient(0, 0, 0, 512);
  rGradY.addColorStop(0.0, 'rgba(190, 220, 255, 0)');
  rGradY.addColorStop(0.18, 'rgba(190, 225, 255, 0.22)');
  rGradY.addColorStop(0.65, 'rgba(165, 210, 255, 0.08)');
  rGradY.addColorStop(1.0, 'rgba(140, 195, 255, 0)');
  rCtx.fillStyle = rGradY;
  rCtx.fillRect(0, 0, 128, 512);
  rCtx.globalCompositeOperation = 'destination-in';
  const rGradX = rCtx.createLinearGradient(0, 0, 128, 0);
  rGradX.addColorStop(0.0, 'rgba(255,255,255,0)');
  rGradX.addColorStop(0.5, 'rgba(255,255,255,1)');
  rGradX.addColorStop(1.0, 'rgba(255,255,255,0)');
  rCtx.fillStyle = rGradX;
  rCtx.fillRect(0, 0, 128, 512);
  const godRayTex = new THREE.CanvasTexture(rayCanvas);
  godRayTex.colorSpace = THREE.SRGBColorSpace;

  const godRayMat = new THREE.MeshBasicMaterial({
    map: godRayTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  [
    { x: -10, y: 12, z: -14, w: 6.5, h: 30, rz: -0.34 },
    { x: -3, y: 13, z: -16, w: 8.0, h: 32, rz: -0.32 },
    { x: 5, y: 12, z: -15, w: 6.0, h: 28, rz: -0.35 },
  ].forEach((cfg) => {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(cfg.w, cfg.h), godRayMat);
    ray.position.set(cfg.x, cfg.y, cfg.z);
    ray.rotation.z = cfg.rz;
    bslShaderGroup.add(ray);
  });

  // 2) Twinkling diamond snow-glint sparkles across the snowbanks (Complementary signature!)
  const glintCount = 160;
  const glintPos = new Float32Array(glintCount * 3);
  for (let i = 0; i < glintCount; i++) {
    glintPos[i * 3] = (Math.random() - 0.5) * 32;
    glintPos[i * 3 + 1] = 0.22 + Math.random() * 0.55;
    glintPos[i * 3 + 2] = 3.2 + Math.random() * 14;
  }
  const glintGeo = new THREE.BufferGeometry();
  glintGeo.setAttribute('position', new THREE.BufferAttribute(glintPos, 3));
  const glintMat = new THREE.PointsMaterial({
    map: sparkTex,
    color: 0xe0f2fe,
    size: 0.34,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glintPoints = new THREE.Points(glintGeo, glintMat);
  bslShaderGroup.add(glintPoints);
  scene.add(bslShaderGroup);

  function setHighShader(enabled) {
    bslShaderGroup.visible = !!enabled;
  }

  // --------------------------------------------------------------------------
  // 1. Procedural Pixar twilight IBL (PMREM)
  // --------------------------------------------------------------------------
  function createPixarTwilightIBL() {
    if (!renderer) return null;
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const w = 512;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#121236');
    grad.addColorStop(0.3, '#252160');
    grad.addColorStop(0.48, '#463880');
    grad.addColorStop(0.55, '#7a4f6e');
    grad.addColorStop(0.62, '#5a3a48');
    grad.addColorStop(0.78, '#262040');
    grad.addColorStop(1.0, '#141228');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const moonGrad = ctx.createRadialGradient(w * 0.26, h * 0.22, 4, w * 0.26, h * 0.22, 85);
    moonGrad.addColorStop(0, 'rgba(255, 248, 220, 0.95)');
    moonGrad.addColorStop(0.4, 'rgba(180, 200, 255, 0.45)');
    moonGrad.addColorStop(1, 'rgba(40, 45, 110, 0)');
    ctx.fillStyle = moonGrad;
    ctx.fillRect(0, 0, w, h);

    const warm = ctx.createLinearGradient(0, h * 0.46, 0, h * 0.66);
    warm.addColorStop(0, 'rgba(255, 204, 128, 0)');
    warm.addColorStop(0.5, 'rgba(255, 204, 128, 0.35)');
    warm.addColorStop(1, 'rgba(255, 204, 128, 0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, h * 0.46, w, h * 0.2);

    const envTex = new THREE.CanvasTexture(canvas);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.colorSpace = THREE.SRGBColorSpace;
    const rt = pmrem.fromEquirectangular(envTex);
    envTex.dispose();
    pmrem.dispose();
    return rt.texture;
  }
  const envMap = createPixarTwilightIBL();
  if (envMap) {
    scene.environment = envMap;
    scene.environmentIntensity = 0.78;
  }

  // --------------------------------------------------------------------------
  // 2. Lights: hemi fill + cool moonlight rim (shadows) + warm golden key
  // --------------------------------------------------------------------------
  const hemiLight = new THREE.HemisphereLight(0x7c98f0, 0x452c38, 0.92);
  scene.add(hemiLight);

  const moonRimLight = new THREE.DirectionalLight(0xaec8ff, 1.35);
  moonRimLight.position.set(-22, 38, 22);
  moonRimLight.castShadow = true;
  moonRimLight.shadow.mapSize.set(1024, 1024);
  moonRimLight.shadow.camera.near = 5;
  moonRimLight.shadow.camera.far = 100;
  const sd = 24;
  moonRimLight.shadow.camera.left = -sd;
  moonRimLight.shadow.camera.right = sd;
  moonRimLight.shadow.camera.top = sd;
  moonRimLight.shadow.camera.bottom = -sd;
  moonRimLight.shadow.bias = -0.0005;
  moonRimLight.shadow.normalBias = 0.025;
  scene.add(moonRimLight);
  scene.add(moonRimLight.target);

  const warmKeyLight = new THREE.PointLight(0xffd28a, 4.6, 26, 1.45);
  warmKeyLight.position.set(2.2, 4.2, 10.6);
  scene.add(warmKeyLight);

  const fireworkLight = new THREE.PointLight(0xffffff, 0, 60, 1.6);
  fireworkLight.position.set(0, 15, -2);
  scene.add(fireworkLight);

  // --------------------------------------------------------------------------
  // 3. Sky dome, stars, Pixar moon
  // --------------------------------------------------------------------------
  (function createSkyDome() {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, '#101033');
    g.addColorStop(0.35, '#201d57');
    g.addColorStop(0.62, '#3a307a');
    g.addColorStop(0.82, '#5e4585');
    g.addColorStop(1.0, '#2a224d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(165, 24, 16),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    dome.renderOrder = -10;
    scene.add(dome);
  })();

  const starCount = 850;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const _c = new THREE.Color();
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.14 + Math.random() * 0.86);
    const r = 98 + Math.random() * 48;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi) + 4;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const tint = Math.random();
    if (tint < 0.38) _c.setHex(0xffe6a3);
    else if (tint < 0.68) _c.setHex(0xd8e4ff);
    else _c.setHex(0xfff7eb);
    starColors[i * 3] = _c.r;
    starColors[i * 3 + 1] = _c.g;
    starColors[i * 3 + 2] = _c.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({
    size: 1.55,
    map: softSpriteTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false
  });
  scene.add(new THREE.Points(starGeo, starMat));

  const moonGroup = new THREE.Group();
  moonGroup.position.set(-20, 38, -54);
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 28, 28),
    new THREE.MeshBasicMaterial({ color: 0xfff5d6, fog: false })
  );
  moonGroup.add(moonMesh);
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftGlowTexture(
        'rgba(255, 244, 204, 0.95)',
        'rgba(255, 214, 145, 0.36)',
        'rgba(120, 110, 210, 0)'
      ),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false
    })
  );
  moonHalo.scale.set(36, 36, 1);
  moonGroup.add(moonHalo);
  scene.add(moonGroup);

  // --------------------------------------------------------------------------
  // 3b. Magical Pixar Aurora Borealis (Cực quang) behind the buildings
  // --------------------------------------------------------------------------
  const auroraGroup = new THREE.Group();
  const auroraMaterials = [];

  const auroraVertexShader = /* glsl */ `
    uniform float uTime;
    uniform float uPhase;
    varying vec2 vUv;

    void main() {
      vUv = uv;
      vec3 p = position;
      // Slow, serene polar curtain undulating S-folds gliding calmly across the sky
      float wave1 = sin(uv.x * 7.0 - uTime * 0.22 + uPhase) * 1.8;
      float wave2 = cos(uv.x * 12.0 + uTime * 0.16 + uPhase * 1.7) * 0.95;
      float wave3 = sin(uv.x * 18.0 - uTime * 0.28 + uv.y * 2.0) * 0.35;
      float verticalSway = 0.4 + uv.y * 1.2;
      p.z += (wave1 + wave2 + wave3) * verticalSway;
      p.x += sin(uv.y * 3.0 - uTime * 0.18 + uv.x * 5.0 + uPhase) * 0.55;
      p.y += sin(uv.x * 5.2 - uTime * 0.14 + uPhase) * 0.75;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `;

  const auroraFragmentShader = /* glsl */ `
    uniform float uTime;
    uniform float uPhase;
    uniform float uOpacity;
    varying vec2 vUv;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    }

    float fbm(vec2 p) {
      return 0.65 * vnoise(p) + 0.35 * vnoise(p * 2.04 + vec2(13.7, 7.3));
    }

    void main() {
      // Silky horizontal edge fade
      float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

      // Slow organic ribbon undulation along the magnetic field arc
      float drift = uTime * 0.065;
      float waveOffset = (fbm(vec2(vUv.x * 3.8 + uPhase, drift)) - 0.5) * 0.22;
      float y = clamp(vUv.y + waveOffset, 0.0, 1.0);

      // Authentic geomagnetic curtain profile: sharp luminous lower border, tall delicate upward rays
      float lowerEdge = smoothstep(0.04, 0.16, y);
      float upperFade = pow(1.0 - smoothstep(0.16, 0.96, y), 1.65);
      float verticalProfile = lowerEdge * upperFade;

      // Fine vertical ray striations (like real polar curtains photographed in Lofoten/Alaska)
      float rayX = vUv.x * 46.0 + uPhase * 3.7;
      float fineRays = fbm(vec2(rayX, y * 1.4 - uTime * 0.08));
      float sharpPillars = pow(clamp(vnoise(vec2(rayX * 1.85 - uTime * 0.12, y * 0.85)), 0.0, 1.0), 1.6);
      float macroFold = fbm(vec2(vUv.x * 6.5 - drift * 1.4 + uPhase, y * 1.6));
      float curtainDensity = mix(0.22, 1.0, clamp(fineRays * 0.55 + sharpPillars * 0.45, 0.0, 1.0));
      curtainDensity *= (0.48 + 0.72 * macroFold);

      // Physical altitude emission spectrum:
      // 100 km: crisp emerald green (557.7 nm O2) -> 160 km: arctic teal -> 220+ km: delicate crimson/violet (N2)
      vec3 cLowerGreen = vec3(0.10, 1.00, 0.50);
      vec3 cMidTeal    = vec3(0.08, 0.82, 0.86);
      vec3 cUpperViolet= vec3(0.62, 0.24, 0.92);
      vec3 cTopPink    = vec3(0.86, 0.30, 0.68);

      vec3 col = mix(cLowerGreen, cMidTeal, smoothstep(0.14, 0.48, y));
      col = mix(col, cUpperViolet, smoothstep(0.46, 0.78, y));
      col = mix(col, cTopPink, smoothstep(0.74, 0.94, y) * 0.55);

      // Bright crisp lower oxygen rim where energetic electrons hit the dense atmosphere
      float rim = exp(-pow((y - 0.15) * 9.5, 2.0)) * (0.65 + 0.55 * sharpPillars);
      col += cLowerGreen * rim * 0.92;

      float alpha = clamp(edgeX * verticalProfile * curtainDensity * uOpacity, 0.0, 1.0);
      gl_FragColor = vec4(col * alpha * 1.32, alpha);
    }
  `;

  function createAuroraRibbon({ width, height, y, z, arcZ, tiltY, phase, opacity }) {
    const geo = new THREE.PlaneGeometry(width, height, 88, 14);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const nx = vx / (width * 0.5); // -1 .. +1
      // Gentle S-curve & horizon arch in 3D space
      const zCurve = -Math.cos(nx * Math.PI * 0.5) * arcZ + Math.sin(nx * 2.1 + phase) * 2.4;
      const yArch = Math.cos(nx * Math.PI * 0.45) * 2.6 + nx * tiltY;
      pos.setZ(i, zCurve);
      pos.setY(i, vy + yArch);
    }
    geo.computeVertexNormals();

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: phase },
        uOpacity: { value: opacity }
      },
      vertexShader: auroraVertexShader,
      fragmentShader: auroraFragmentShader,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      fog: false
    });
    auroraMaterials.push(mat);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, y, z);
    mesh.renderOrder = -6;
    mesh.frustumCulled = false;
    auroraGroup.add(mesh);
  }

  createAuroraRibbon({ width: 102, height: 17.5, y: 15.8, z: -24, arcZ: 5.8, tiltY: 1.3, phase: 0.0, opacity: 0.92 });
  createAuroraRibbon({ width: 96, height: 18.5, y: 18.2, z: -31, arcZ: 6.8, tiltY: -1.5, phase: 2.1, opacity: 0.78 });
  createAuroraRibbon({ width: 90, height: 16.0, y: 14.6, z: -38, arcZ: 5.0, tiltY: 0.9, phase: 4.3, opacity: 0.62 });
  scene.add(auroraGroup);

  // --------------------------------------------------------------------------
  // 3c. Photorealistic Shooting Stars (Sao băng thật hơn: lõi sáng sắc + vệt ion tan chậm)
  // --------------------------------------------------------------------------
  function createShootingStarStreakTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 32;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 32);

    // Outer subtle ionized cyan-amber glow tail
    const outerG = ctx.createLinearGradient(0, 0, 512, 0);
    outerG.addColorStop(0.0, 'rgba(110, 185, 255, 0)');
    outerG.addColorStop(0.35, 'rgba(140, 210, 255, 0.14)');
    outerG.addColorStop(0.75, 'rgba(255, 232, 188, 0.48)');
    outerG.addColorStop(0.95, 'rgba(255, 252, 240, 0.92)');
    outerG.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = outerG;
    ctx.fillRect(0, 4, 512, 24);

    // Razor-sharp incandescent white-blue meteor core
    const coreG = ctx.createLinearGradient(120, 0, 512, 0);
    coreG.addColorStop(0.0, 'rgba(200, 235, 255, 0)');
    coreG.addColorStop(0.55, 'rgba(235, 248, 255, 0.55)');
    coreG.addColorStop(0.94, 'rgba(255, 255, 255, 1.0)');
    coreG.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = coreG;
    ctx.fillRect(0, 12, 512, 8);

    // Tapered feather mask (needle-thin tail expanding smoothly toward head)
    ctx.globalCompositeOperation = 'destination-in';
    const gy = ctx.createLinearGradient(0, 0, 0, 32);
    gy.addColorStop(0.0, 'rgba(255,255,255,0)');
    gy.addColorStop(0.38, 'rgba(255,255,255,0.65)');
    gy.addColorStop(0.5, 'rgba(255,255,255,1)');
    gy.addColorStop(0.62, 'rgba(255,255,255,0.65)');
    gy.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = gy;
    ctx.fillRect(0, 0, 512, 32);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createStarburstHeadTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const rg = ctx.createRadialGradient(64, 64, 1, 64, 64, 56);
    rg.addColorStop(0.0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.14, 'rgba(225,244,255,0.92)');
    rg.addColorStop(0.38, 'rgba(165,215,255,0.28)');
    rg.addColorStop(1.0, 'rgba(120,180,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 128, 128);

    // Subtle crisp diffraction spikes
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 64); ctx.lineTo(114, 64);
    ctx.moveTo(64, 14); ctx.lineTo(64, 114);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const shootingStreakTex = createShootingStarStreakTexture();
  const starburstHeadTex = createStarburstHeadTexture();
  // Shift PlaneGeometry so local x = 0 is the bright leading head and [-1..0] is the trailing tail
  const shootingStreakGeo = new THREE.PlaneGeometry(1, 1);
  shootingStreakGeo.translate(-0.49, 0, 0);

  const SHOOTING_POOL = 5;
  const shootingStars = [];
  for (let i = 0; i < SHOOTING_POOL; i++) {
    const tailMat = new THREE.MeshBasicMaterial({
      map: shootingStreakTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      fog: false
    });
    const tailMesh = new THREE.Mesh(shootingStreakGeo, tailMat);
    tailMesh.visible = false;
    tailMesh.frustumCulled = false;
    tailMesh.renderOrder = -5;
    scene.add(tailMesh);

    const headMat = new THREE.SpriteMaterial({
      map: starburstHeadTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false
    });
    const headSprite = new THREE.Sprite(headMat);
    headSprite.visible = false;
    headSprite.scale.set(0.85, 0.85, 1);
    headSprite.renderOrder = -5;
    scene.add(headSprite);

    shootingStars.push({
      active: false,
      tailMesh,
      tailMat,
      headSprite,
      headMat,
      x: 0, y: 0, z: 0,
      vx: 0, vy: 0, vz: 0,
      age: 0,
      duration: 0.75,
      trailDuration: 2.0,
      length: 13.0,
      width: 0.18,
      angleZ: 0
    });
  }

  let nextShootingStarTimer = 0.6;

  function spawnShootingStar() {
    let slot = null;
    for (let i = 0; i < SHOOTING_POOL; i++) {
      if (!shootingStars[i].active) {
        slot = shootingStars[i];
        break;
      }
    }
    if (!slot) return;

    // Realistic parallel meteor-shower trajectory: top-right -> bottom-left (~21-24 deg)
    const startX = 6 + Math.random() * 22;
    const startY = 17.0 + Math.random() * 8.0;
    const startZ = -22 - Math.random() * 18;
    const speed = 28 + Math.random() * 12;
    const angle = -Math.PI + (0.35 + Math.random() * 0.06);

    slot.active = true;
    slot.x = startX;
    slot.y = startY;
    slot.z = startZ;
    slot.vx = Math.cos(angle) * speed;
    slot.vy = Math.sin(angle) * speed;
    slot.vz = 0;
    slot.age = 0;
    slot.duration = 0.58 + Math.random() * 0.28;
    slot.trailDuration = 1.85 + Math.random() * 0.6;
    slot.length = 12.5 + Math.random() * 5.5;
    slot.width = 0.14 + Math.random() * 0.08;
    slot.angleZ = Math.atan2(slot.vy, slot.vx);

    slot.tailMesh.visible = true;
    slot.headSprite.visible = true;
  }

  function updateShootingStars(dt) {
    nextShootingStarTimer -= dt;
    if (nextShootingStarTimer <= 0) {
      spawnShootingStar();
      nextShootingStarTimer = 1.25 + Math.random() * 1.25;
    }

    for (let i = 0; i < SHOOTING_POOL; i++) {
      const s = shootingStars[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.duration + (s.trailDuration || 1.6)) {
        s.active = false;
        s.tailMesh.visible = false;
        s.headSprite.visible = false;
        s.tailMat.opacity = 0;
        s.headMat.opacity = 0;
        continue;
      }

      if (s.age < s.duration) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
      }

      const trailDur = s.trailDuration || 1.6;
      const headDone = s.age >= s.duration;
      const pHead = Math.min(1, s.age / s.duration);
      const fadeIn = Math.min(1, pHead / 0.12);
      const headAlpha = headDone ? 0 : fadeIn * (1 - Math.pow(Math.max(0, (pHead - 0.6) / 0.4), 1.4));
      const trailAlpha = headDone
        ? Math.max(0, 1 - Math.pow((s.age - s.duration) / trailDur, 1.35)) * 0.85
        : fadeIn * 0.92;
      const curLen = headDone
        ? s.length
        : s.length * (0.3 + 0.7 * pHead);

      s.tailMesh.position.set(s.x, s.y, s.z);
      s.tailMesh.rotation.set(0, 0, s.angleZ);
      s.tailMesh.scale.set(Math.max(0.5, curLen), s.width, 1);
      s.tailMat.opacity = trailAlpha;

      s.headSprite.visible = !headDone;
      if (!headDone) {
        s.headSprite.position.set(s.x, s.y, s.z);
        const headScale = 0.95 + 0.55 * headAlpha;
        s.headSprite.scale.set(headScale, headScale, 1);
        s.headMat.opacity = headAlpha;
      }
    }
  }

  // --------------------------------------------------------------------------
  // 4. Soft volumetric clouds (crisp, fluffy Pixar cumulus sprite clusters)
  // --------------------------------------------------------------------------
  function createCloudPuffTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const blobs = [
      [128, 134, 104, 'rgba(232, 232, 255, 0.88)', 'rgba(148, 144, 212, 0.45)'],
      [96, 108, 76, 'rgba(255, 252, 246, 0.92)', 'rgba(205, 204, 245, 0.42)'],
      [158, 112, 74, 'rgba(250, 248, 255, 0.88)', 'rgba(182, 178, 232, 0.38)'],
      [126, 94, 64, 'rgba(255, 255, 255, 0.90)', 'rgba(218, 218, 250, 0.36)'],
      [128, 158, 86, 'rgba(116, 110, 182, 0.62)', 'rgba(64, 58, 126, 0.18)']
    ];
    for (let i = 0; i < blobs.length; i++) {
      const [bx, by, br, inner, mid] = blobs[i];
      const g = ctx.createRadialGradient(bx, by, br * 0.12, bx, by, br);
      g.addColorStop(0, inner);
      g.addColorStop(0.58, mid);
      g.addColorStop(1, 'rgba(30, 26, 72, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const cloudPuffTex = createCloudPuffTexture();
  const cloudGroup = new THREE.Group();
  const clouds = [];

  function createSoftCloudCluster(scale) {
    const g = new THREE.Group();
    const puffs = [
      [0, 0.45, 0, 6.4, 3.8, 0.86, 0xf6f4ff],
      [-2.5, 0.05, 0.4, 5.0, 3.0, 0.78, 0xe4e0ff],
      [2.6, 0.0, -0.3, 5.2, 3.1, 0.78, 0xe8e4ff],
      [-1.1, 1.05, -0.2, 4.6, 2.9, 0.88, 0xfffaf2],
      [1.3, 0.95, 0.25, 4.4, 2.8, 0.84, 0xfcf8ff],
      [0.1, -0.45, 0.2, 6.8, 2.5, 0.72, 0xa8a0dc]
    ];
    for (let i = 0; i < puffs.length; i++) {
      const [px, py, pz, sx, sy, op, tint] = puffs[i];
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: cloudPuffTex,
          color: tint,
          transparent: true,
          opacity: op,
          depthWrite: false
        })
      );
      sp.position.set(px, py, pz);
      sp.scale.set(sx, sy, 1);
      g.add(sp);
    }
    g.scale.setScalar(scale);
    return g;
  }

  const cloudLayout = [
    [-22, 16.8, -14, 1.35],
    [-10, 19.4, -10, 1.15],
    [9, 18.0, -12, 1.35],
    [22, 16.2, -15, 1.2],
    [-16, 15.0, 3, 0.95],
    [15, 15.6, 2, 1.05],
    [-4, 21.2, -18, 1.45],
    [18, 20.6, -6, 1.1],
    [-25, 20.2, -4, 1.15],
    [4, 15.4, -16, 1.1]
  ];
  for (let i = 0; i < cloudLayout.length; i++) {
    const [cx, cy, cz, cs] = cloudLayout[i];
    const cloud = createSoftCloudCluster(cs);
    cloud.position.set(cx, cy, cz);
    cloudGroup.add(cloud);
    clouds.push({ mesh: cloud, baseX: cx, baseY: cy, speed: 0.22 + (i % 4) * 0.08, phase: i * 1.1 });
  }
  scene.add(cloudGroup);

  // --------------------------------------------------------------------------
  // 5. TRUE Organic Per-Pixel Canvas Alpha + 3D Heightfield Snowdrifts
  //    (5 exact surfaces, zero grey slabs, zero polka-dots, zero porch cut, zero void flakes)
  // --------------------------------------------------------------------------
  function createFineSnowGrainTexture() {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let i = 0; i < size * size; i++) {
      // Soft mid-grey micro-grain so snow surface looks velvety, never rocky
      const v = 118 + ((Math.random() * 22) | 0);
      data[i * 4] = v;
      data[i * 4 + 1] = v;
      data[i * 4 + 2] = v;
      data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 10);
    return tex;
  }

  const fineSnowGrainTex = createFineSnowGrainTexture();

  // Pre-rendered soft radial snow-puff stamp for ultra-fast 60 FPS canvas painting
  const puffStampCanvas = (function createSnowPuffStamp() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 0.30)');
    g.addColorStop(0.55, 'rgba(255, 255, 255, 0.20)');
    g.addColorStop(0.82, 'rgba(255, 255, 255, 0.09)');
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return c;
  })();

  const snowSurfaces = [];

  function createOrganicSnowSurface({
    width,
    depth,
    xMin,
    xMax,
    zMin,
    zMax,
    baseY,
    segX,
    segZ,
    canvasW,
    canvasH,
    edgeMargin,
    maxHeight = 0.32,
    skipFn = null,
    maxHeightFn = null
  }) {
    const centerX = (xMin + xMax) * 0.5;
    const centerZ = (zMin + zMax) * 0.5;

    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const alphaCanvas = document.createElement('canvas');
    alphaCanvas.width = canvasW;
    alphaCanvas.height = canvasH;
    const alphaCtx = alphaCanvas.getContext('2d');
    alphaCtx.fillStyle = '#000000';
    alphaCtx.fillRect(0, 0, canvasW, canvasH);

    const alphaTex = new THREE.CanvasTexture(alphaCanvas);
    alphaTex.wrapS = THREE.ClampToEdgeWrapping;
    alphaTex.wrapT = THREE.ClampToEdgeWrapping;

    const bumpTex = fineSnowGrainTex.clone();
    bumpTex.needsUpdate = true;
    bumpTex.repeat.set(Math.max(2, Math.round(width * 0.45)), Math.max(2, Math.round(depth * 0.45)));

    const mat = new THREE.MeshStandardMaterial({
      color: 0xf5f9ff,
      emissive: 0x425288,
      emissiveIntensity: 0.34,
      roughness: 0.76,
      metalness: 0.0,
      bumpMap: bumpTex,
      bumpScale: 0.018,
      alphaMap: alphaTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(centerX, baseY, centerZ);
    mesh.receiveShadow = true;
    mesh.visible = false; // 100% invisible at t = 0
    scene.add(mesh);

    const stride = segX + 1;
    const heightGrid = new Float32Array(stride * (segZ + 1));
    const clearedUntil = new Float32Array(stride * (segZ + 1));
    const posAttr = geo.attributes.position;

    const surface = {
      xMin, xMax, zMin, zMax, width, depth, baseY,
      segX, segZ, stride, canvasW, canvasH, edgeMargin,
      maxHeight, skipFn, maxHeightFn,
      geo, posAttr, heightGrid,
      alphaCanvas, alphaCtx, alphaTex, mesh,
      dirty: false,

      contains(wx, wz) {
        if (wx < xMin || wx > xMax || wz < zMin || wz > zMax) return false;
        if (skipFn && skipFn(wx, wz)) return false;
        return true;
      },

      sampleHeight(wx, wz) {
        const u = (wx - xMin) / width;
        const v = (wz - zMin) / depth;
        const gx = Math.min(segX, Math.max(0, Math.round(u * segX)));
        const gz = Math.min(segZ, Math.max(0, Math.round(v * segZ)));
        return heightGrid[gz * stride + gx];
      },

      deposit(wx, wz) {
        const distEdge = Math.min(wx - xMin, xMax - wx, wz - zMin, zMax - wz);
        if (distEdge <= 0.04) return;
        const edgeFade = Math.min(1, distEdge / edgeMargin);

        const u = (wx - xMin) / width;
        const v = (wz - zMin) / depth;

        // Slow regrowth on recently shoveled spots so cleared areas stay neat much longer
        const gx0 = Math.min(segX, Math.max(0, Math.round(u * segX)));
        const gz0 = Math.min(segZ, Math.max(0, Math.round(v * segZ)));
        const remCooldown = clearedUntil[gz0 * stride + gx0] - clock;
        let regrowthFactor = 1.0;
        if (remCooldown > 0) {
          if (Math.random() < 0.84) return;
          regrowthFactor = 0.25;
        }

        // 1. Paint isotropic world-space soft radial puff onto dynamic alphaMap canvas
        const isSmallProp = width < 1.5;
        const isRoof = baseY > 5.0;
        const rBase = isSmallProp
          ? (0.14 + Math.random() * 0.09)
          : isRoof
            ? (0.75 + Math.random() * 0.50)
            : (0.95 + Math.random() * 0.70);
        const rWorld = rBase * (0.68 + 0.32 * edgeFade);
        const rxPx = Math.max(3.5, (rWorld / width) * canvasW);
        const rzPx = Math.max(3.5, (rWorld / depth) * canvasH);
        const px = Math.min(canvasW - rxPx - 1.5, Math.max(rxPx + 1.5, u * canvasW));
        const py = Math.min(canvasH - rzPx - 1.5, Math.max(rzPx + 1.5, v * canvasH));
        alphaCtx.globalAlpha = edgeFade * regrowthFactor;
        alphaCtx.drawImage(puffStampCanvas, px - rxPx, py - rzPx, rxPx * 2, rzPx * 2);
        alphaCtx.globalAlpha = 1.0;

        // 2. Smooth 3x3 Gaussian height bump on vertex heightfield
        const gx = Math.round(u * segX);
        const gz = Math.round(v * segZ);
        for (let dz = -1; dz <= 1; dz++) {
          const iz = gz + dz;
          if (iz <= 0 || iz >= segZ) continue; // keep outer perimeter vertices flush
          for (let dx = -1; dx <= 1; dx++) {
            const ix = gx + dx;
            if (ix <= 0 || ix >= segX) continue;
            const vxWorld = xMin + (ix / segX) * width;
            const vzWorld = zMin + (iz / segZ) * depth;
            if (skipFn && skipFn(vxWorld, vzWorld)) continue;

            const dist2 = dx * dx + dz * dz;
            const bump = (dist2 === 0 ? 0.016 : dist2 === 1 ? 0.009 : 0.005) * edgeFade * regrowthFactor;
            const cap = maxHeightFn ? maxHeightFn(vxWorld, vzWorld) : maxHeight;
            const idx = iz * stride + ix;
            const nextH = Math.min(cap, heightGrid[idx] + bump);
            if (nextH !== heightGrid[idx]) {
              heightGrid[idx] = nextH;
              posAttr.setY(idx, nextH);
            }
          }
        }

        mesh.visible = true;
        surface.dirty = true;
      },

      clear(wx, wz, radius = 0.9, strength = 0.85) {
        const u = (wx - xMin) / width;
        const v = (wz - zMin) / depth;
        if (u < -0.15 || u > 1.15 || v < -0.15 || v > 1.15) return 0;

        // 1. Erase soft circle from alphaMap canvas (destination-out)
        const rxPx = Math.max(4, (radius / width) * canvasW);
        const rzPx = Math.max(4, (radius / depth) * canvasH);
        const px = u * canvasW;
        const py = v * canvasH;
        alphaCtx.save();
        alphaCtx.globalCompositeOperation = 'destination-out';
        alphaCtx.globalAlpha = Math.min(1, strength);
        const grad = alphaCtx.createRadialGradient(px, py, 0, px, py, Math.max(rxPx, rzPx));
        grad.addColorStop(0.0, 'rgba(0,0,0,1)');
        grad.addColorStop(0.55, 'rgba(0,0,0,0.85)');
        grad.addColorStop(1.0, 'rgba(0,0,0,0)');
        alphaCtx.fillStyle = grad;
        alphaCtx.beginPath();
        alphaCtx.ellipse(px, py, rxPx, rzPx, 0, 0, Math.PI * 2);
        alphaCtx.fill();
        alphaCtx.restore();

        // 2. Lower 3D snow heightfield vertices inside radius
        let clearedAmount = 0;
        const cellW = width / segX;
        const cellD = depth / segZ;
        const radX = Math.ceil(radius / cellW) + 1;
        const radZ = Math.ceil(radius / cellD) + 1;
        const gx = Math.round(u * segX);
        const gz = Math.round(v * segZ);
        for (let dz = -radZ; dz <= radZ; dz++) {
          const iz = gz + dz;
          if (iz < 0 || iz > segZ) continue;
          for (let dx = -radX; dx <= radX; dx++) {
            const ix = gx + dx;
            if (ix < 0 || ix > segX) continue;
            const vxW = xMin + (ix / segX) * width;
            const vzW = zMin + (iz / segZ) * depth;
            const dist = Math.hypot(vxW - wx, vzW - wz);
            if (dist > radius) continue;
            const falloff = 1 - dist / radius;
            const idx = iz * stride + ix;
            clearedUntil[idx] = clock + 28.0; // 28s slow-regrowth window on freshly shoveled snow
            const curH = heightGrid[idx];
            if (curH > 0.001) {
              const drop = Math.max(0.06, curH * strength) * (0.35 + 0.65 * falloff);
              const nextH = Math.max(0, curH - drop);
              clearedAmount += curH - nextH;
              heightGrid[idx] = nextH;
              posAttr.setY(idx, nextH);
            }
          }
        }
        surface.dirty = true;
        return clearedAmount;
      },

      hydrateFill(fillFrac) {
        const f = Math.max(0, Math.min(1, fillFrac));
        if (f <= 0.01) return;
        // Fill alphaMap uniformly with soft edge fade matching global snow age
        alphaCtx.save();
        alphaCtx.globalCompositeOperation = 'source-over';
        alphaCtx.globalAlpha = Math.min(1, 0.28 + f * 0.72);
        alphaCtx.fillStyle = '#ffffff';
        const padX = Math.max(2, (edgeMargin / width) * canvasW * 0.65);
        const padY = Math.max(2, (edgeMargin / depth) * canvasH * 0.65);
        alphaCtx.fillRect(padX, padY, Math.max(1, canvasW - padX * 2), Math.max(1, canvasH - padY * 2));
        alphaCtx.restore();

        // Fill heightfield proportionally (keeping outer perimeter flush)
        for (let iz = 1; iz < segZ; iz++) {
          for (let ix = 1; ix < segX; ix++) {
            const vxW = xMin + (ix / segX) * width;
            const vzW = zMin + (iz / segZ) * depth;
            if (skipFn && skipFn(vxW, vzW)) continue;
            const distEdge = Math.min(vxW - xMin, xMax - vxW, vzW - zMin, zMax - vzW);
            const edgeFade = Math.min(1, distEdge / edgeMargin);
            const cap = maxHeightFn ? maxHeightFn(vxW, vzW) : maxHeight;
            const idx = iz * stride + ix;
            const h = cap * f * edgeFade;
            heightGrid[idx] = h;
            posAttr.setY(idx, h);
          }
        }
        mesh.visible = true;
        surface.dirty = true;
      },

      syncGPU(recomputeNormals = false) {
        if (!surface.dirty) return;
        alphaTex.needsUpdate = true;
        posAttr.needsUpdate = true;
        if (recomputeNormals) geo.computeVertexNormals();
        surface.dirty = false;
      },

      reset() {
        heightGrid.fill(0);
        clearedUntil.fill(0);
        for (let i = 0; i < posAttr.count; i++) {
          posAttr.setY(i, 0);
        }
        posAttr.needsUpdate = true;
        geo.computeVertexNormals();
        alphaCtx.globalAlpha = 1.0;
        alphaCtx.fillStyle = '#000000';
        alphaCtx.fillRect(0, 0, canvasW, canvasH);
        alphaTex.needsUpdate = true;
        mesh.visible = false;
        surface.dirty = false;
      }
    };

    snowSurfaces.push(surface);
    return surface;
  }

  // 1. Road snowfield (accumulates deep up to step level y ≈ 1.05!)
  createOrganicSnowSurface({
    width: 46.0,
    depth: 27.8,
    xMin: -23.0,
    xMax: 23.0,
    zMin: 7.4,
    zMax: 35.2,
    baseY: 0.008,
    segX: 64,
    segZ: 36,
    canvasW: 384,
    canvasH: 192,
    edgeMargin: 0.55,
    maxHeight: 1.04
  });

  // 2. Sidewalk + Lower Porch snowfield — builds up right to the top of the granite steps (y ≈ 1.05)
  createOrganicSnowSurface({
    width: 38.0,
    depth: 4.75,
    xMin: -19.0,
    xMax: 19.0,
    zMin: 2.55,
    zMax: 7.30,
    baseY: 0.168,
    segX: 64,
    segZ: 14,
    canvasW: 384,
    canvasH: 96,
    edgeMargin: 0.34,
    maxHeight: 0.88,
    maxHeightFn(wx, wz) {
      // Keep porch steps & right-side entrance neat up to top step level (0.168 + 0.88 = 1.048)
      if (Math.abs(wx) <= 2.35 && wz < 3.55) return 0.78;
      return 0.88;
    }
  });

  // 3. Target Media HQ Roof
  createOrganicSnowSurface({
    width: 5.36,
    depth: 6.2,
    xMin: -2.68,
    xMax: 2.68,
    zMin: -3.8,
    zMax: 2.4,
    baseY: 11.97,
    segX: 24,
    segZ: 24,
    canvasW: 128,
    canvasH: 128,
    edgeMargin: 0.32,
    maxHeight: 0.26
  });

  // 4. Left Neighbor ("MUSIC") Roof
  createOrganicSnowSurface({
    width: 5.5,
    depth: 5.8,
    xMin: -8.6,
    xMax: -3.1,
    zMin: -3.7,
    zMax: 2.1,
    baseY: 11.63,
    segX: 24,
    segZ: 24,
    canvasW: 128,
    canvasH: 128,
    edgeMargin: 0.32,
    maxHeight: 0.25
  });

  // 5. Right Neighbor Roof
  createOrganicSnowSurface({
    width: 5.7,
    depth: 5.8,
    xMin: 3.1,
    xMax: 8.8,
    zMin: -3.7,
    zMax: 2.1,
    baseY: 11.83,
    segX: 24,
    segZ: 24,
    canvasW: 128,
    canvasH: 128,
    edgeMargin: 0.32,
    maxHeight: 0.25
  });

  // 6. Green 240L Wheelie Trash Bin Lid (snow lands & accumulates directly on top of the lid)
  createOrganicSnowSurface({
    width: 0.62,
    depth: 0.62,
    xMin: 2.84,
    xMax: 3.46,
    zMin: 5.81,
    zMax: 6.43,
    baseY: 1.245,
    segX: 10,
    segZ: 10,
    canvasW: 64,
    canvasH: 64,
    edgeMargin: 0.09,
    maxHeight: 0.11
  });

  function findHitSnowSurface(wx, wy, wz) {
    // Check elevated surfaces (bin lid & roofs) first, then ground surfaces
    for (let s = snowSurfaces.length - 1; s >= 0; s--) {
      const surf = snowSurfaces[s];
      if (!surf.contains(wx, wz)) continue;
      const topY = surf.baseY + surf.sampleHeight(wx, wz);
      // For elevated surfaces (roofs & trash bin lid), catch flakes descending from above
      if (surf.baseY > 0.5) {
        if (wy <= topY && wy >= surf.baseY - 0.55) return surf;
      } else {
        if (wy <= topY) return surf;
      }
    }
    return null;
  }

  let accumSyncTimer = 0;
  let accumSyncTick = 0;

  function resetSnow() {
    for (let s = 0; s < snowSurfaces.length; s++) {
      snowSurfaces[s].reset();
    }
    accumSyncTimer = 0;
    accumSyncTick = 0;
  }

  // --------------------------------------------------------------------------
  // 6. 3D snowfall (1800 flakes — smooth 60 FPS on desktop & mobile)
  // --------------------------------------------------------------------------
  const snowCount = 1800;
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);

  function respawnFlake(i3, randomY) {
    // 75% concentrated in hero camera zone (roofs, sidewalk, front street) + 25% wide horizon
    if (Math.random() < 0.75) {
      snowPos[i3] = (Math.random() - 0.5) * 28.0;       // [-14, +14]
      snowPos[i3 + 2] = -4.0 + Math.random() * 20.5;    // [-4.0, +16.5]
    } else {
      snowPos[i3] = (Math.random() - 0.5) * 44.0;       // [-22, +22]
      snowPos[i3 + 2] = -4.2 + Math.random() * 32.0;    // [-4.2, +27.8]
    }
    snowPos[i3 + 1] = randomY ? Math.random() * 28 : 20 + Math.random() * 10;
  }

  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    respawnFlake(i3, true);
    snowVel[i3] = (Math.random() - 0.5) * 0.35;
    snowVel[i3 + 1] = -(1.4 + Math.random() * 1.25);
    snowVel[i3 + 2] = (Math.random() - 0.5) * 0.35;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({
      size: 0.32,
      map: softSpriteTex,
      color: 0xfff8ee,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  snowPoints.frustumCulled = false;
  scene.add(snowPoints);

  // --------------------------------------------------------------------------
  // Generic pooled additive particle system (vertex colors fade with life)
  // --------------------------------------------------------------------------
  function createParticlePool(count, size) {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const base = new Float32Array(count * 3);
    const life = new Float32Array(count);
    const maxLife = new Float32Array(count);
    const drag = new Float32Array(count);
    const grav = new Float32Array(count);
    for (let i = 0; i < count; i++) pos[i * 3 + 1] = -9999;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size,
        map: sparkTex,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false
      })
    );
    points.frustumCulled = false;
    scene.add(points);
    let cursor = 0;
    let active = 0;

    return {
      emit(x, y, z, vx, vy, vz, r, g, b, lifeSec, dragK = 0.6, gravity = -2.0) {
        const i = cursor;
        cursor = (cursor + 1) % count;
        const i3 = i * 3;
        pos[i3] = x; pos[i3 + 1] = y; pos[i3 + 2] = z;
        vel[i3] = vx; vel[i3 + 1] = vy; vel[i3 + 2] = vz;
        base[i3] = r; base[i3 + 1] = g; base[i3 + 2] = b;
        life[i] = lifeSec;
        maxLife[i] = lifeSec;
        drag[i] = dragK;
        grav[i] = gravity;
        active = count;
      },
      update(t, dt) {
        if (active === 0) return;
        let alive = 0;
        for (let i = 0; i < count; i++) {
          const i3 = i * 3;
          if (life[i] <= 0) continue;
          life[i] -= dt;
          if (life[i] <= 0) {
            pos[i3 + 1] = -9999;
            col[i3] = col[i3 + 1] = col[i3 + 2] = 0;
            continue;
          }
          alive++;
          const damp = Math.exp(-drag[i] * dt);
          vel[i3] *= damp;
          vel[i3 + 1] = vel[i3 + 1] * damp + grav[i] * dt;
          vel[i3 + 2] *= damp;
          pos[i3] += vel[i3] * dt;
          pos[i3 + 1] += vel[i3 + 1] * dt;
          pos[i3 + 2] += vel[i3 + 2] * dt;
          const k = life[i] / maxLife[i];
          const twinkle = 0.75 + 0.25 * Math.sin(t * 28 + i * 1.7);
          const f = k * k * twinkle;
          col[i3] = base[i3] * f;
          col[i3 + 1] = base[i3 + 1] * f;
          col[i3 + 2] = base[i3 + 2] * f;
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.color.needsUpdate = true;
        if (alive === 0) active = 0;
      },
      clear() {
        for (let i = 0; i < count; i++) {
          life[i] = 0;
          pos[i * 3 + 1] = -9999;
          col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0;
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.color.needsUpdate = true;
        active = 0;
      }
    };
  }

  // --------------------------------------------------------------------------
  // 7. Golden stardust trail behind the falling card
  // --------------------------------------------------------------------------
  const stardust = createParticlePool(320, 0.32);
  const _lastCard = new THREE.Vector3();
  let hasLastCard = false;
  let trailAccumulator = 0;
  const TRAIL_RATE = 70;
  const goldPalette = [
    [1.0, 0.84, 0.42],
    [1.0, 0.93, 0.66],
    [1.0, 0.72, 0.3],
    [1.0, 1.0, 0.88]
  ];

  function updateTrail(dt, cardPos, emitTrail) {
    if (cardPos && emitTrail) {
      if (!hasLastCard) {
        _lastCard.copy(cardPos);
        hasLastCard = true;
      }
      trailAccumulator += dt * TRAIL_RATE;
      const n = Math.floor(trailAccumulator);
      trailAccumulator -= n;
      for (let k = 0; k < n; k++) {
        const s = (k + Math.random()) / Math.max(1, n);
        const x = THREE.MathUtils.lerp(_lastCard.x, cardPos.x, s) + (Math.random() - 0.5) * 0.5;
        const y = THREE.MathUtils.lerp(_lastCard.y, cardPos.y, s) + (Math.random() - 0.5) * 0.4;
        const z = THREE.MathUtils.lerp(_lastCard.z, cardPos.z, s) + (Math.random() - 0.5) * 0.5;
        const c = goldPalette[(Math.random() * goldPalette.length) | 0];
        const b = 1.4 + Math.random() * 0.8;
        stardust.emit(
          x, y, z,
          (Math.random() - 0.5) * 0.6, 0.3 + Math.random() * 0.4, (Math.random() - 0.5) * 0.6,
          c[0] * b, c[1] * b, c[2] * b,
          0.9 + Math.random() * 0.9,
          1.2,
          -0.35
        );
      }
      _lastCard.copy(cardPos);
    } else {
      hasLastCard = false;
      trailAccumulator = 0;
    }
  }

  // --------------------------------------------------------------------------
  // 8. Celebration fireworks above Target Media HQ
  // --------------------------------------------------------------------------
  const sparks = createParticlePool(2400, 0.5);
  const rocketTrail = createParticlePool(500, 0.3);
  const fireworkPalette = [
    [1.0, 0.36, 0.42],
    [1.0, 0.82, 0.3],
    [0.38, 0.86, 1.0],
    [0.56, 1.0, 0.5],
    [0.9, 0.5, 1.0],
    [1.0, 0.6, 0.25]
  ];
  const rockets = [];
  const pendingLaunches = [];
  let flash = 0;
  let clock = 0;
  const flashColor = new THREE.Color();

  function launchRocket(x, z, burstY, colorIdx) {
    rockets.push({
      x, y: 1.5, z,
      vx: (Math.random() - 0.5) * 0.8,
      vy: 0,
      vz: (Math.random() - 0.5) * 0.6,
      burstY,
      speed: 13 + Math.random() * 3,
      color: fireworkPalette[colorIdx % fireworkPalette.length],
      color2: fireworkPalette[(colorIdx + 2) % fireworkPalette.length]
    });
  }

  function burst(r) {
    const n = 150 + ((Math.random() * 60) | 0);
    const speed = 5.5 + Math.random() * 2.5;
    const ring = Math.random() < 0.3;
    for (let i = 0; i < n; i++) {
      const yy = 1 - ((i + 0.5) / n) * 2;
      const rad = Math.sqrt(1 - yy * yy);
      const th = i * 2.39996323 + Math.random() * 0.1;
      let dx = Math.cos(th) * rad;
      let dy = yy;
      let dz = Math.sin(th) * rad;
      if (ring) { dy *= 0.15; }
      const s = speed * (0.85 + Math.random() * 0.25);
      const c = i % 3 === 0 ? r.color2 : r.color;
      const b = 1.6 + Math.random() * 0.6;
      sparks.emit(
        r.x, r.y, r.z,
        dx * s, dy * s, dz * s,
        c[0] * b, c[1] * b, c[2] * b,
        1.4 + Math.random() * 0.8,
        1.6,
        -2.6
      );
    }
    for (let i = 0; i < 30; i++) {
      sparks.emit(
        r.x, r.y, r.z,
        (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3,
        2.2, 2.0, 1.5,
        0.5 + Math.random() * 0.4,
        2.5,
        -1.0
      );
    }
    flash = 1;
    flashColor.setRGB(r.color[0], r.color[1], r.color[2]);
    fireworkLight.position.set(r.x, r.y, r.z + 4);
    fireworkLight.color.copy(flashColor);
  }

  function triggerCelebrationFireworks() {
    const shots = 10;
    for (let i = 0; i < shots; i++) {
      pendingLaunches.push({
        at: clock + i * 0.38 + Math.random() * 0.15,
        x: (Math.random() - 0.5) * 16,
        z: -4 + Math.random() * 4,
        burstY: 13 + Math.random() * 6,
        colorIdx: (Math.random() * fireworkPalette.length) | 0
      });
    }
    for (let k = 0; k < 3; k++) {
      pendingLaunches.push({
        at: clock + shots * 0.38 + 0.4 + k * 0.08,
        x: (k - 1) * 6,
        z: -2.5,
        burstY: 17 + k * 0.6,
        colorIdx: k * 2
      });
    }
  }

  function updateFireworks(t, dt) {
    for (let i = pendingLaunches.length - 1; i >= 0; i--) {
      const p = pendingLaunches[i];
      if (clock >= p.at) {
        launchRocket(p.x, p.z, p.burstY, p.colorIdx);
        pendingLaunches.splice(i, 1);
      }
    }
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.vy = r.speed;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;
      for (let k = 0; k < 3; k++) {
        rocketTrail.emit(
          r.x + (Math.random() - 0.5) * 0.08, r.y - Math.random() * 0.3, r.z,
          (Math.random() - 0.5) * 0.4, -1 - Math.random(), (Math.random() - 0.5) * 0.4,
          1.6, 1.25, 0.7,
          0.35 + Math.random() * 0.3,
          2.0,
          -1.5
        );
      }
      if (r.y >= r.burstY) {
        burst(r);
        rockets.splice(i, 1);
      }
    }
    if (flash > 0) {
      flash = Math.max(0, flash - dt * 2.6);
    }
    fireworkLight.intensity = flash * flash * 60;
    sparks.update(t, dt);
    rocketTrail.update(t, dt);
  }

  // --------------------------------------------------------------------------
  // Per-frame update
  // --------------------------------------------------------------------------
  let shadowWarmupFrames = 3;

  // --------------------------------------------------------------------------
  // 8b. Shoveling / Tree-Brushing Snow-Spray Particle Burst Pool
  // --------------------------------------------------------------------------
  const SPRAY_MAX = 220;
  const sprayPos = new Float32Array(SPRAY_MAX * 3);
  const sprayVel = new Float32Array(SPRAY_MAX * 3);
  const sprayLife = new Float32Array(SPRAY_MAX);
  for (let i = 0; i < SPRAY_MAX; i++) sprayPos[i * 3 + 1] = -999;
  const sprayGeo = new THREE.BufferGeometry();
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
  const sprayMat = new THREE.PointsMaterial({
    map: softSpriteTex,
    color: 0xffffff,
    size: 0.22,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
  sprayPoints.frustumCulled = false;
  scene.add(sprayPoints);
  let sprayCursor = 0;

  function spawnSnowSpray(wx, wy, wz, count = 12) {
    for (let k = 0; k < count; k++) {
      const idx = sprayCursor;
      sprayCursor = (sprayCursor + 1) % SPRAY_MAX;
      const i3 = idx * 3;
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 2.1;
      sprayPos[i3] = wx + (Math.random() - 0.5) * 0.28;
      sprayPos[i3 + 1] = wy + 0.08 + Math.random() * 0.16;
      sprayPos[i3 + 2] = wz + (Math.random() - 0.5) * 0.28;
      sprayVel[i3] = Math.cos(ang) * spd;
      sprayVel[i3 + 1] = 1.6 + Math.random() * 2.4;
      sprayVel[i3 + 2] = Math.sin(ang) * spd;
      sprayLife[idx] = 0.45 + Math.random() * 0.45;
    }
  }

  function clearSnowAt(wx, wz, radius = 0.9, strength = 0.85, surfIdx = null) {
    let total = 0;
    if (surfIdx !== null && surfIdx >= 0 && surfIdx < snowSurfaces.length) {
      total += snowSurfaces[surfIdx].clear(wx, wz, radius, strength);
      snowSurfaces[surfIdx].syncGPU(true);
    } else {
      for (let s = 0; s < snowSurfaces.length; s++) {
        total += snowSurfaces[s].clear(wx, wz, radius, strength);
        snowSurfaces[s].syncGPU(true);
      }
    }
    return total;
  }

  let companyTreeRef = null;
  function setCompanyTree(treeObj) {
    companyTreeRef = treeObj;
  }

  function update(t, dt, cardPos, emitTrail) {
    dt = Math.min(Math.max(dt || 0, 0), 0.05);
    clock += dt;

    if (renderer && shadowWarmupFrames > 0) {
      renderer.shadowMap.needsUpdate = true;
      shadowWarmupFrames--;
    }

    // Moon & warm BSL-style volumetric lantern halo pulse
    const pulse = 1 + Math.sin(t * 0.8) * 0.03;
    moonHalo.scale.set(36 * pulse, 36 * pulse, 1);
    moonHalo.material.opacity = 0.84 + Math.sin(t * 0.8) * 0.06;
    starMat.opacity = 0.86 + Math.sin(t * 1.7) * 0.06;
    for (let i = 0; i < volumetricHalos.length; i++) {
      const h = volumetricHalos[i];
      const breathe = 1 + Math.sin(t * 1.8 + h.phase) * 0.045;
      h.sp.scale.set(h.baseS * breathe, h.baseS * breathe, 1);
      h.mat.opacity = h.baseOp * (0.94 + Math.sin(t * 2.4 + h.phase) * 0.06);
    }
    if (bslShaderGroup.visible) {
      glintMat.opacity = 0.55 + Math.sin(t * 3.8) * 0.35;
      godRayMat.opacity = 0.58 + Math.sin(t * 0.7) * 0.14;
    }

    // Aurora Borealis shader time
    for (let i = 0; i < auroraMaterials.length; i++) {
      auroraMaterials[i].uniforms.uTime.value = t;
    }

    // Shooting stars
    updateShootingStars(dt);

    // Clouds drift
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.mesh.position.x = ((((c.baseX + t * c.speed + 34) % 68) + 68) % 68) - 34;
      c.mesh.position.y = c.baseY + Math.sin(t * 0.6 + c.phase) * 0.25;
    }

    // Snowfall + strict hit-testing against organic snowfield surfaces + company Christmas tree
    const posAttr = snowGeo.attributes.position;
    let treeSnowHitCount = 0;
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const x = snowPos[i3] + (snowVel[i3] + Math.sin(t * 0.8 + i) * 0.16) * dt;
      const y = snowPos[i3 + 1] + snowVel[i3 + 1] * dt;
      const z = snowPos[i3 + 2] + (snowVel[i3 + 2] + Math.cos(t * 0.6 + i) * 0.14) * dt;

      // Check company Christmas tree canopy (ONLY company tree at (-0.95, 0.24..3.25, 3.02))
      if (companyTreeRef && y > 0.95 && y < 3.18) {
        const dxT = x + 0.95;
        const dzT = z - 3.02;
        const coneR = Math.max(0.15, (3.22 - y) * 0.44);
        if (dxT * dxT + dzT * dzT <= coneR * coneR) {
          treeSnowHitCount++;
          respawnFlake(i3, false);
          continue;
        }
      }

      const hitSurf = findHitSnowSurface(x, y, z);
      if (hitSurf) {
        hitSurf.deposit(x, z);
        respawnFlake(i3, false);
      } else if (y <= -0.1) {
        respawnFlake(i3, false);
      } else {
        snowPos[i3] = x;
        snowPos[i3 + 1] = y;
        snowPos[i3 + 2] = z;
      }
    }
    posAttr.needsUpdate = true;

    if (companyTreeRef && companyTreeRef.userData?.setTreeSnowLevel) {
      const inc = treeSnowHitCount * 0.025 + dt * 0.024;
      const nextLvl = (companyTreeRef.userData.treeSnowLevel || 0) + inc;
      companyTreeRef.userData.setTreeSnowLevel(nextLvl);
    }

    // Update shoveling/brushing snow-spray bursts
    let sprayActive = false;
    for (let i = 0; i < SPRAY_MAX; i++) {
      if (sprayLife[i] <= 0) continue;
      sprayLife[i] -= dt;
      const i3 = i * 3;
      if (sprayLife[i] <= 0) {
        sprayPos[i3 + 1] = -999;
      } else {
        sprayVel[i3 + 1] -= 7.2 * dt;
        sprayPos[i3] += sprayVel[i3] * dt;
        sprayPos[i3 + 1] += sprayVel[i3 + 1] * dt;
        sprayPos[i3 + 2] += sprayVel[i3 + 2] * dt;
      }
      sprayActive = true;
    }
    if (sprayActive) sprayGeo.attributes.position.needsUpdate = true;

    // Throttle alphaMap + vertex heightfield upload to ~6 Hz (normals every 3rd tick) for locked 60 FPS
    accumSyncTimer += dt;
    if (accumSyncTimer >= 0.16) {
      accumSyncTimer = 0;
      accumSyncTick++;
      const doNormals = (accumSyncTick % 3) === 0;
      for (let s = 0; s < snowSurfaces.length; s++) {
        snowSurfaces[s].syncGPU(doNormals);
      }
    }

    // Stardust trail + fireworks
    updateTrail(dt, cardPos, emitTrail);
    stardust.update(t, dt);
    updateFireworks(t, dt);
  }

  function resetSnowAndFX() {
    resetSnow();
    if (companyTreeRef && companyTreeRef.userData?.setTreeSnowLevel) {
      companyTreeRef.userData.setTreeSnowLevel(0);
    }
    stardust.clear();
    sparks.clear();
    rocketTrail.clear();
    rockets.length = 0;
    pendingLaunches.length = 0;
    flash = 0;
    fireworkLight.intensity = 0;
    hasLastCard = false;
  }

  function hydrateWorldState({ globalSnowAge = 0, clears = [], treeSnowLevel = 0 } = {}) {
    // 1. Pre-fill all snow surfaces to match shared server snow age (reaches ~90% fullness over 180s)
    const fillFrac = Math.min(0.92, globalSnowAge / 180);
    for (let s = 0; s < snowSurfaces.length; s++) {
      snowSurfaces[s].hydrateFill(fillFrac);
    }
    // 2. Replay all shared snow-clearing strokes from teammates
    for (let i = 0; i < clears.length; i++) {
      const c = clears[i];
      clearSnowAt(c.wx, c.wz, c.radius, c.strength, c.surfIdx);
    }
    for (let s = 0; s < snowSurfaces.length; s++) {
      snowSurfaces[s].syncGPU(true);
    }
    // 3. Sync company Christmas tree snow level
    if (companyTreeRef && companyTreeRef.userData?.setTreeSnowLevel) {
      companyTreeRef.userData.setTreeSnowLevel(treeSnowLevel);
    }
  }

  return {
    update,
    triggerCelebrationFireworks,
    resetSnow: resetSnowAndFX,
    snowSurfaces,
    clearSnowAt,
    spawnSnowSpray,
    setCompanyTree,
    hydrateWorldState,
    setHighShader,
    lights: { hemiLight, moonRimLight, warmKeyLight, fireworkLight },
    moonGroup
  };
}
