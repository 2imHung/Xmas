// 3D Pixar Cartoon Santa, Chunky Stylized Sleigh, 4 Cute Reindeer (2x2),
// Stylized Target Media Christmas Card & Magical Stardust Trail
// Exported factory: createSantaAndCard(THREE) — 60 FPS lightweight MeshStandardMaterial clay/velvet shading

export function createSantaAndCard(THREE) {
  // ==================== SHARED PIXAR CARTOON MATERIALS (60 FPS lightweight) ====================
  const candyRedMat = new THREE.MeshStandardMaterial({
    color: 0xd9232e,
    roughness: 0.36,
    metalness: 0.12
  });

  const warmGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffcf48,
    roughness: 0.28,
    metalness: 0.72,
    emissive: 0x5c3c00,
    emissiveIntensity: 0.25
  });

  const cozyVelvetMat = new THREE.MeshStandardMaterial({
    color: 0x7d1424,
    roughness: 0.84,
    metalness: 0.04
  });

  const santaSuitMat = new THREE.MeshStandardMaterial({
    color: 0xe02832,
    roughness: 0.72,
    metalness: 0.04
  });

  const fluffyWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xfffaf2,
    roughness: 0.92,
    metalness: 0.0
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x2b1d16,
    roughness: 0.52,
    metalness: 0.1
  });

  const peachSkinMat = new THREE.MeshStandardMaterial({
    color: 0xffcca8,
    roughness: 0.62,
    metalness: 0.0
  });

  const rosyCheekMat = new THREE.MeshStandardMaterial({
    color: 0xff7582,
    roughness: 0.65,
    metalness: 0.0
  });

  const eyeBlackMat = new THREE.MeshStandardMaterial({
    color: 0x12151e,
    roughness: 0.12,
    metalness: 0.2
  });

  const eyeSparkleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const deerFurMat = new THREE.MeshStandardMaterial({
    color: 0xb67a4c,
    roughness: 0.78,
    metalness: 0.02
  });

  const deerCreamMat = new THREE.MeshStandardMaterial({
    color: 0xf7e3c6,
    roughness: 0.85,
    metalness: 0.0
  });

  const antlerClayMat = new THREE.MeshStandardMaterial({
    color: 0xead8be,
    roughness: 0.6,
    metalness: 0.04
  });

  const hoofMat = new THREE.MeshStandardMaterial({
    color: 0x3b271c,
    roughness: 0.45,
    metalness: 0.08
  });

  const scarfRedMat = new THREE.MeshStandardMaterial({
    color: 0xd92638,
    roughness: 0.76,
    metalness: 0.04
  });

  const scarfGreenMat = new THREE.MeshStandardMaterial({
    color: 0x1fa35b,
    roughness: 0.76,
    metalness: 0.04
  });

  // ==================== 1. CHUNKY STYLIZED 3D SLEIGH ====================
  const sleighGroup = new THREE.Group();
  const sleighRig = new THREE.Group();
  sleighGroup.add(sleighRig);

  // --- Playful Curled Golden Runners (Left & Right) ---
  function createCartoonRunner(zOffset) {
    const group = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.55, -0.34, zOffset),
      new THREE.Vector3(-1.32, -0.58, zOffset),
      new THREE.Vector3(-0.35, -0.62, zOffset),
      new THREE.Vector3(0.88, -0.62, zOffset),
      new THREE.Vector3(1.62, -0.42, zOffset),
      new THREE.Vector3(1.98, 0.02, zOffset),
      new THREE.Vector3(1.88, 0.42, zOffset),
      new THREE.Vector3(1.52, 0.48, zOffset),
      new THREE.Vector3(1.42, 0.24, zOffset)
    ]);
    const runner = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, 0.068, 10, false),
      warmGoldMat
    );
    group.add(runner);

    // Cute gold tip ball on the front curl
    const tipBall = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), warmGoldMat);
    tipBall.position.set(1.42, 0.24, zOffset);
    group.add(tipBall);

    // Chunky curved struts
    [-0.95, 0.0, 0.82].forEach((sx) => {
      const strutCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, -0.58, zOffset),
        new THREE.Vector3(sx + 0.06, -0.32, zOffset * 0.92),
        new THREE.Vector3(sx, -0.06, zOffset * 0.85)
      ]);
      group.add(
        new THREE.Mesh(new THREE.TubeGeometry(strutCurve, 10, 0.042, 8, false), warmGoldMat)
      );
    });
    return group;
  }

  sleighRig.add(createCartoonRunner(-0.68));
  sleighRig.add(createCartoonRunner(0.68));

  // Crossbars
  [-0.95, 0.82].forEach((cx) => {
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 1.36, 8),
      warmGoldMat
    );
    bar.rotation.x = Math.PI / 2;
    bar.position.set(cx, -0.44, 0);
    sleighRig.add(bar);
  });

  // --- Smooth Rounded Candy-Apple Red Sleigh Body ---
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-1.38, -0.14);
  sideShape.bezierCurveTo(-1.62, 0.34, -1.62, 0.98, -1.24, 1.15);
  sideShape.bezierCurveTo(-0.92, 1.24, -0.7, 0.82, -0.35, 0.56);
  sideShape.bezierCurveTo(0.05, 0.34, 0.52, 0.34, 0.96, 0.58);
  sideShape.bezierCurveTo(1.26, 0.74, 1.48, 0.96, 1.62, 0.84);
  sideShape.bezierCurveTo(1.74, 0.68, 1.56, 0.22, 1.28, -0.1);
  sideShape.bezierCurveTo(0.82, -0.24, -0.82, -0.24, -1.38, -0.14);

  const sideGeo = new THREE.ExtrudeGeometry(sideShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 4,
    curveSegments: 22
  });

  const leftWall = new THREE.Mesh(sideGeo, candyRedMat);
  leftWall.position.set(0, 0, -0.68);
  sleighRig.add(leftWall);

  const rightWall = new THREE.Mesh(sideGeo, candyRedMat);
  rightWall.position.set(0, 0, 0.58);
  sleighRig.add(rightWall);

  // Chunky Gold Trim Rail along top of both sides
  [-0.63, 0.63].forEach((zPos) => {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.26, 1.14, zPos),
      new THREE.Vector3(-0.78, 0.82, zPos),
      new THREE.Vector3(-0.28, 0.52, zPos),
      new THREE.Vector3(0.42, 0.42, zPos),
      new THREE.Vector3(1.02, 0.62, zPos),
      new THREE.Vector3(1.58, 0.86, zPos)
    ]);
    sleighRig.add(
      new THREE.Mesh(new THREE.TubeGeometry(railCurve, 26, 0.042, 8, false), warmGoldMat)
    );
  });

  // Rounded Floor & Backrest & Prow
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.16, 1.24), candyRedMat);
  floorMesh.position.set(-0.02, -0.1, 0);
  sleighRig.add(floorMesh);

  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.12, 1.24), candyRedMat);
  backPanel.position.set(-1.38, 0.46, 0);
  backPanel.rotation.z = 0.22;
  sleighRig.add(backPanel);

  const prowMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 1.24, 16, 1, false, -Math.PI * 0.28, Math.PI * 0.56),
    candyRedMat
  );
  prowMesh.rotation.x = Math.PI / 2;
  prowMesh.position.set(0.95, 0.34, 0);
  sleighRig.add(prowMesh);

  // Plump Cozy Velvet Seat
  const seatCushion = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 12), cozyVelvetMat);
  seatCushion.scale.set(0.85, 0.36, 1.05);
  seatCushion.position.set(-0.05, 0.12, 0);
  sleighRig.add(seatCushion);

  const backCushion = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 12), cozyVelvetMat);
  backCushion.scale.set(0.32, 0.85, 1.05);
  backCushion.position.set(-0.44, 0.48, 0);
  backCushion.rotation.z = 0.2;
  sleighRig.add(backCushion);

  // --- Overflowing Toy Sack & Colorful Cartoon Gift Boxes ---
  const sackProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.05),
    new THREE.Vector2(0.58, 0.28),
    new THREE.Vector2(0.52, 0.6),
    new THREE.Vector2(0.32, 0.84),
    new THREE.Vector2(0.4, 0.98),
    new THREE.Vector2(0.28, 1.02)
  ];
  const sackMat = new THREE.MeshStandardMaterial({
    color: 0x8f2932,
    roughness: 0.86,
    metalness: 0.02
  });
  const toySack = new THREE.Mesh(new THREE.LatheGeometry(sackProfile, 18), sackMat);
  toySack.scale.set(1.06, 1.0, 1.15);
  toySack.position.set(-0.96, 0.0, 0);
  toySack.rotation.z = 0.16;
  sleighRig.add(toySack);

  const sackTie = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 8, 18), warmGoldMat);
  sackTie.rotation.x = Math.PI / 2;
  sackTie.position.set(-1.08, 0.8, 0);
  sleighRig.add(sackTie);

  const giftConfigs = [
    { x: -0.88, y: 0.96, z: -0.22, s: 0.3, col: 0x22c55e, r: 0.25 },
    { x: -1.1, y: 1.02, z: 0.18, s: 0.32, col: 0x3b82f6, r: -0.28 },
    { x: -0.78, y: 0.84, z: 0.32, s: 0.24, col: 0xf59e0b, r: 0.42 },
    { x: -1.16, y: 0.82, z: -0.3, s: 0.26, col: 0xec4899, r: -0.22 }
  ];
  giftConfigs.forEach((g) => {
    const gift = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(g.s, g.s * 0.88, g.s),
      new THREE.MeshStandardMaterial({ color: g.col, roughness: 0.42, metalness: 0.08 })
    );
    gift.add(box);
    const ribA = new THREE.Mesh(
      new THREE.BoxGeometry(g.s * 1.05, g.s * 0.92, g.s * 0.2),
      warmGoldMat
    );
    const ribB = new THREE.Mesh(
      new THREE.BoxGeometry(g.s * 0.2, g.s * 0.92, g.s * 1.05),
      warmGoldMat
    );
    gift.add(ribA, ribB);
    const bow = new THREE.Mesh(new THREE.SphereGeometry(g.s * 0.18, 8, 8), warmGoldMat);
    bow.position.y = g.s * 0.52;
    gift.add(bow);
    gift.position.set(g.x, g.y, g.z);
    gift.rotation.set(g.r * 0.4, g.r, g.r * 0.3);
    sleighRig.add(gift);
  });

  // --- Warm Glowing Cartoon Lantern at the Bow ---
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(1.66, 0.88, 0);

  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.14, 12), warmGoldMat);
  lanternCap.position.y = 0.14;
  lanternGroup.add(lanternCap);

  const lanternGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfff0b3,
      emissive: 0xffb833,
      emissiveIntensity: 2.2,
      roughness: 0.2
    })
  );
  lanternGlass.scale.set(0.95, 1.15, 0.95);
  lanternGroup.add(lanternGlass);

  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.06, 12), warmGoldMat);
  lanternBase.position.y = -0.14;
  lanternGroup.add(lanternBase);

  const lanternLight = new THREE.PointLight(0xffcf6e, 4.8, 18);
  lanternLight.position.set(0.15, 0.0, 0);
  lanternGroup.add(lanternLight);

  sleighRig.add(lanternGroup);

  // ==================== 2. PIXAR-STYLE 3D CARTOON SANTA ====================
  const santaGroup = new THREE.Group();
  santaGroup.position.set(0.02, 0.18, 0);
  sleighRig.add(santaGroup);

  // Waist / Torso Pivot (parent of torso, head, and both arms so Santa can lean back & reach into sack)
  const santaTorsoPivot = new THREE.Group();
  santaTorsoPivot.position.set(0, 0.18, 0);
  santaGroup.add(santaTorsoPivot);

  const santaUpperOffset = new THREE.Group();
  santaUpperOffset.position.set(0, -0.18, 0);
  santaTorsoPivot.add(santaUpperOffset);

  // Jolly Round Belly & Puffy Red Velvet Suit
  const santaBelly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 16), santaSuitMat);
  santaBelly.scale.set(1.08, 1.18, 1.05);
  santaBelly.position.y = 0.44;
  santaUpperOffset.add(santaBelly);

  // Chunky White Fur Hem & Collar
  const hemFur = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 10, 20), fluffyWhiteMat);
  hemFur.rotation.x = Math.PI / 2;
  hemFur.position.y = 0.1;
  santaGroup.add(hemFur);

  const collarFur = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 10, 18), fluffyWhiteMat);
  collarFur.rotation.x = Math.PI / 2;
  collarFur.position.y = 0.86;
  santaUpperOffset.add(collarFur);

  // Oversized Leather Belt & Big Gold Buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.44, 0.13, 20), leatherMat);
  belt.position.y = 0.36;
  santaUpperOffset.add(belt);

  const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.026, 8, 4), warmGoldMat);
  buckle.rotation.y = Math.PI / 2;
  buckle.rotation.x = Math.PI / 4;
  buckle.position.set(0.45, 0.36, 0);
  santaUpperOffset.add(buckle);

  // Expressive Pixar-Style Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0.04, 1.1, 0);
  santaUpperOffset.add(headGroup);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.245, 18, 16), peachSkinMat);
  headSphere.scale.set(1.02, 1.05, 1.0);
  headGroup.add(headSphere);

  // Cute round button nose & rosy cheeks
  const santaNose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), rosyCheekMat);
  santaNose.position.set(0.23, -0.01, 0);
  headGroup.add(santaNose);

  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), rosyCheekMat);
    cheek.scale.set(0.7, 0.85, 1.0);
    cheek.position.set(0.18, -0.04, side * 0.135);
    headGroup.add(cheek);

    // Big bright smiling cartoon eyes with white catchlight
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), eyeBlackMat);
    eye.position.set(0.2, 0.06, side * 0.088);
    headGroup.add(eye);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), eyeSparkleMat);
    catchlight.position.set(0.226, 0.072, side * 0.078);
    headGroup.add(catchlight);

    // Fluffy white eyebrows
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.055, 4, 8), fluffyWhiteMat);
    brow.rotation.x = Math.PI / 2;
    brow.rotation.z = side * 0.18;
    brow.position.set(0.2, 0.125, side * 0.09);
    headGroup.add(brow);
  });

  // Big Fluffy Cloud-like White Beard & Curled Mustache
  const beardMain = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), fluffyWhiteMat);
  beardMain.scale.set(0.85, 1.15, 1.08);
  beardMain.position.set(0.1, -0.17, 0);
  headGroup.add(beardMain);

  [-1, 1].forEach((side) => {
    const beardPuff = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), fluffyWhiteMat);
    beardPuff.position.set(0.12, -0.1, side * 0.14);
    headGroup.add(beardPuff);

    const stache = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), fluffyWhiteMat);
    stache.scale.set(0.85, 0.65, 1.35);
    stache.position.set(0.22, -0.065, side * 0.085);
    stache.rotation.y = side * -0.25;
    headGroup.add(stache);
  });

  // Floppy Red Santa Hat with Big Fluffy Pom-Pom
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.068, 10, 20), fluffyWhiteMat);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.rotation.y = -0.16;
  hatBrim.position.set(-0.01, 0.16, 0);
  headGroup.add(hatBrim);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 16), santaSuitMat);
  hatCone.position.set(-0.07, 0.36, 0);
  hatCone.rotation.z = 0.36;
  headGroup.add(hatCone);

  const hatFlopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, 0.2, 0),
    new THREE.Vector3(-0.1, 0.46, 0.02),
    new THREE.Vector3(-0.3, 0.52, 0.06),
    new THREE.Vector3(-0.44, 0.36, 0.08)
  ]);
  headGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(hatFlopCurve, 14, 0.078, 8, false), santaSuitMat)
  );

  const pomPom = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), fluffyWhiteMat);
  pomPom.position.set(-0.46, 0.33, 0.08);
  headGroup.add(pomPom);

  // Left Arm gripping Golden Reins + Right Arm waving joyfully!
  const leftHandPos = new THREE.Vector3(0.64, 0.72, -0.24);
  const leftArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, 0.74, -0.34),
    new THREE.Vector3(0.32, 0.62, -0.4),
    new THREE.Vector3(0.6, 0.56, -0.24)
  ]);
  // Left Arm Pivot at shoulder (children authored in santaGroup space, offset by pivot origin)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(0.04, 0.74, -0.34);
  santaUpperOffset.add(leftArmPivot);
  const leftArmInner = new THREE.Group();
  leftArmInner.position.set(-0.04, -0.74, 0.34);
  leftArmPivot.add(leftArmInner);

  leftArmInner.add(
    new THREE.Mesh(new THREE.TubeGeometry(leftArmCurve, 12, 0.095, 8, false), santaSuitMat)
  );
  const leftCuff = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.036, 8, 14), fluffyWhiteMat);
  leftCuff.rotation.y = Math.PI / 2;
  leftCuff.position.set(0.56, 0.56, -0.25);
  leftArmInner.add(leftCuff);
  const leftMitten = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), leatherMat);
  leftMitten.position.set(0.64, 0.56, -0.24);
  leftArmInner.add(leftMitten);

  // Waving Right Arm Pivot
  const wavingArmPivot = new THREE.Group();
  wavingArmPivot.position.set(0.04, 0.74, 0.34);
  santaUpperOffset.add(wavingArmPivot);

  const rightArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.14, 0.22, 0.16),
    new THREE.Vector3(0.22, 0.48, 0.2)
  ]);
  wavingArmPivot.add(
    new THREE.Mesh(new THREE.TubeGeometry(rightArmCurve, 12, 0.095, 8, false), santaSuitMat)
  );
  const rightCuff = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.036, 8, 14), fluffyWhiteMat);
  rightCuff.rotation.x = Math.PI / 2;
  rightCuff.position.set(0.21, 0.44, 0.2);
  wavingArmPivot.add(rightCuff);
  const rightMitten = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), leatherMat);
  rightMitten.position.set(0.22, 0.54, 0.2);
  wavingArmPivot.add(rightMitten);

  // ==================== 3. 4 CUTE 3D CARTOON REINDEER (2x2 FORMATION) ====================
  const reindeerRigs = [];

  function createCartoonReindeer(isRudolph, phaseOffset, idx) {
    const deer = new THREE.Group();
    const bodyPivot = new THREE.Group();
    deer.add(bodyPivot);

    // Chubby rounded cartoon body
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), deerFurMat);
    torso.scale.set(1.55, 0.92, 0.88);
    bodyPivot.add(torso);

    // Cream fluffy belly & chest puff
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), deerCreamMat);
    chest.position.set(0.32, 0.02, 0);
    bodyPivot.add(chest);

    // Cute bouncy white tail
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), deerCreamMat);
    tail.scale.set(1.2, 0.9, 0.9);
    tail.position.set(-0.52, 0.12, 0);
    bodyPivot.add(tail);

    // Cozy festive scarf/collar with gold bells
    const scarfMat = idx % 2 === 0 ? scarfRedMat : scarfGreenMat;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), scarfMat);
    collar.rotation.y = Math.PI / 2;
    collar.rotation.x = 0.25;
    collar.position.set(0.34, 0.12, 0);
    bodyPivot.add(collar);

    for (let b = 0; b < 5; b++) {
      const ang = (b / 5) * Math.PI * 2;
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), warmGoldMat);
      bell.position.set(0.38, 0.12 + Math.sin(ang) * 0.24, Math.cos(ang) * 0.24);
      bodyPivot.add(bell);
    }

    // Neck & Big Cute Expressive Head
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0.34, 0.16, 0);
    bodyPivot.add(neckPivot);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.38, 12), deerFurMat);
    neck.position.set(0.1, 0.18, 0);
    neck.rotation.z = -0.35;
    neckPivot.add(neck);

    const head = new THREE.Group();
    head.position.set(0.22, 0.42, 0);
    neckPivot.add(head);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), deerFurMat);
    cranium.scale.set(1.08, 1.02, 0.95);
    head.add(cranium);

    // Rounded cute snout
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), deerCreamMat);
    snout.scale.set(1.25, 0.85, 0.92);
    snout.position.set(0.2, -0.05, 0);
    head.add(snout);

    // Big glossy Pixar eyes with white catchlights & cute ears
    let leftEar = null;
    let rightEar = null;
    [-1, 1].forEach((side) => {
      const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), eyeSparkleMat);
      eyeWhite.position.set(0.12, 0.05, side * 0.145);
      head.add(eyeWhite);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), eyeBlackMat);
      pupil.position.set(0.155, 0.052, side * 0.158);
      head.add(pupil);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), eyeSparkleMat);
      glint.position.set(0.182, 0.068, side * 0.152);
      head.add(glint);

      // Ear pivot at the ear base so wiggles rotate naturally
      const earPivot = new THREE.Group();
      earPivot.position.set(-0.06, 0.08, side * 0.13);
      earPivot.rotation.set(side * 0.55, 0, 0.35);
      head.add(earPivot);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), deerFurMat);
      ear.scale.set(0.65, 1.45, 0.55);
      ear.position.set(0, 0.1, 0);
      earPivot.add(ear);
      if (side < 0) leftEar = earPivot; else rightEar = earPivot;
    });

    // Big Glowing Red Rudolph Nose (or cute dark button nose)
    let rudolphLight = null;
    if (isRudolph) {
      const nose = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 14, 14),
        new THREE.MeshStandardMaterial({
          color: 0xff2222,
          emissive: 0xff1a1a,
          emissiveIntensity: 3.0,
          roughness: 0.18
        })
      );
      nose.position.set(0.36, -0.03, 0);
      head.add(nose);

      rudolphLight = new THREE.PointLight(0xff3333, 3.6, 10);
      rudolphLight.position.set(0.45, -0.03, 0);
      head.add(rudolphLight);
    } else {
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), hoofMat);
      nose.position.set(0.35, -0.03, 0);
      head.add(nose);
    }

    // Chunky Cute Antlers
    [-1, 1].forEach((side) => {
      const mainBeam = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.02, 0.16, side * 0.07),
        new THREE.Vector3(-0.08, 0.36, side * 0.18),
        new THREE.Vector3(0.02, 0.54, side * 0.26)
      ]);
      head.add(
        new THREE.Mesh(new THREE.TubeGeometry(mainBeam, 12, 0.028, 8, false), antlerClayMat)
      );

      const tine = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.05, 0.32, side * 0.15),
        new THREE.Vector3(0.12, 0.42, side * 0.18)
      ]);
      head.add(
        new THREE.Mesh(new THREE.TubeGeometry(tine, 8, 0.022, 6, false), antlerClayMat)
      );
    });

    // Articulated Chunky Cartoon Legs
    function createCartoonLeg(xPos, zPos) {
      const hip = new THREE.Group();
      hip.position.set(xPos, -0.14, zPos);

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.2, 4, 8), deerFurMat);
      upper.position.y = -0.14;
      hip.add(upper);

      const knee = new THREE.Group();
      knee.position.set(0, -0.26, 0);
      hip.add(knee);

      const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.18, 4, 8), deerFurMat);
      lower.position.y = -0.12;
      knee.add(lower);

      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.08, 8), hoofMat);
      hoof.position.y = -0.25;
      knee.add(hoof);

      bodyPivot.add(hip);
      return { hip, knee };
    }

    const legs = {
      fl: createCartoonLeg(0.28, -0.16),
      fr: createCartoonLeg(0.28, 0.16),
      bl: createCartoonLeg(-0.3, -0.16),
      br: createCartoonLeg(-0.3, 0.16)
    };

    // Expose knee on each hip for external animators
    Object.keys(legs).forEach((k) => { legs[k].hip.userData.knee = legs[k].knee; });

    return { deer, bodyPivot, neckPivot, head, leftEar, rightEar, legs, phaseOffset, rudolphLight };
  }

  const teamLayout = [
    { x: 3.15, y: 0.16, z: -0.72, isRudolph: false, phase: 0.0 },
    { x: 3.15, y: 0.16, z: 0.72, isRudolph: false, phase: 0.6 },
    { x: 5.4, y: 0.24, z: -0.72, isRudolph: false, phase: 1.2 },
    { x: 5.4, y: 0.24, z: 0.72, isRudolph: true, phase: 1.8 }
  ];

  teamLayout.forEach((cfg, idx) => {
    const rig = createCartoonReindeer(cfg.isRudolph, cfg.phase, idx);
    rig.deer.position.set(cfg.x, cfg.y, cfg.z);
    sleighRig.add(rig.deer);
    reindeerRigs.push(rig);
  });

  // Golden Reins from Santa's left mitten to both rows of reindeer
  [-1, 1].forEach((side) => {
    const zTarget = side * 0.72;
    const reinCurve = new THREE.CatmullRomCurve3([
      leftHandPos,
      new THREE.Vector3(1.65, 0.62, side * 0.45),
      new THREE.Vector3(3.15, 0.4, zTarget),
      new THREE.Vector3(4.3, 0.42, zTarget),
      new THREE.Vector3(5.45, 0.48, zTarget)
    ]);
    sleighRig.add(
      new THREE.Mesh(new THREE.TubeGeometry(reinCurve, 28, 0.02, 8, false), warmGoldMat)
    );
  });

  // ==================== 4. LUXURY TARGET MEDIA CHRISTMAS ENVELOPE ====================
  function createLuxuryEnvelopeTextures() {
    const w = 1024, h = 680;

    // --- Front: Deep Burgundy-Velvet Paper + Champagne-Gold Foil ---
    const cFront = document.createElement('canvas');
    cFront.width = w;
    cFront.height = h;
    const ctx = cFront.getContext('2d');

    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, '#5a0c1b');
    bgGrad.addColorStop(0.5, '#6e1022');
    bgGrad.addColorStop(1, '#420713');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle matte velvet-paper grain
    ctx.fillStyle = 'rgba(255, 240, 225, 0.028)';
    for (let i = 0; i < 1200; i++) {
      const gx = (i * 197) % w;
      const gy = (i * 313) % h;
      ctx.fillRect(gx, gy, 2, 2);
    }

    // Ultra-fine champagne-gold foil gradient
    const goldGrad = ctx.createLinearGradient(0, 0, w, h);
    goldGrad.addColorStop(0, '#fff4cf');
    goldGrad.addColorStop(0.35, '#dfc07a');
    goldGrad.addColorStop(0.68, '#f8e6b0');
    goldGrad.addColorStop(1, '#b68c3a');

    // Fine double hairline border
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, w - 52, h - 52);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(36, 36, w - 72, h - 72);

    // Subtle V-flap seam shadow & fine gold trim on front
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(26, 26);
    ctx.lineTo(w / 2, h * 0.54);
    ctx.lineTo(w - 26, 26);
    ctx.strokeStyle = 'rgba(20, 2, 6, 0.42)';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    // Keep top V-flap clean & minimal (logo moved to center wax seal)

    // Clean high-res serif typography below the seal
    ctx.textAlign = 'center';
    ctx.fillStyle = goldGrad;
    ctx.font = '400 60px Georgia, "Times New Roman", serif';
    ctx.fillText('Merry Christmas', w / 2, 515);

    ctx.fillStyle = 'rgba(248, 232, 192, 0.85)';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText("Season's Greetings · 2026", w / 2, 566);

    const frontTex = new THREE.CanvasTexture(cFront);
    frontTex.colorSpace = THREE.SRGBColorSpace;
    frontTex.anisotropy = 4;

    // --- Back Texture ---
    const cBack = document.createElement('canvas');
    cBack.width = w;
    cBack.height = h;
    const bctx = cBack.getContext('2d');
    bctx.fillStyle = bgGrad;
    bctx.fillRect(0, 0, w, h);
    bctx.strokeStyle = goldGrad;
    bctx.lineWidth = 2.5;
    bctx.strokeRect(28, 28, w - 56, h - 56);
    bctx.textAlign = 'center';
    bctx.fillStyle = '#f5e2b0';
    bctx.font = '400 32px Georgia, serif';
    bctx.fillText('Target Media', w / 2, h / 2 - 12);
    bctx.font = '400 20px system-ui, sans-serif';
    bctx.fillStyle = 'rgba(245, 226, 176, 0.78)';
    bctx.fillText('156 Hoàng Trọng Mậu · KDC Him Lam', w / 2, h / 2 + 26);

    const backTex = new THREE.CanvasTexture(cBack);
    backTex.colorSpace = THREE.SRGBColorSpace;

    return { frontTex, backTex };
  }

  const { frontTex, backTex } = createLuxuryEnvelopeTextures();
  const cardGroup = new THREE.Group();

  // Sleek Refined Luxury Envelope (1.55 x 1.02 x 0.045)
  const envW = 1.55, envH = 1.02, envD = 0.045;
  const burgundyVelvetMat = new THREE.MeshStandardMaterial({
    color: 0x5c0c1c,
    roughness: 0.72,
    metalness: 0.08
  });
  const champagneGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe6c87c,
    roughness: 0.28,
    metalness: 0.82,
    emissive: 0x453108,
    emissiveIntensity: 0.22
  });

  const cardBody = new THREE.Mesh(
    new THREE.BoxGeometry(envW, envH, envD),
    burgundyVelvetMat
  );
  cardGroup.add(cardBody);

  // Crisp self-lit front & back faces
  const frontFace = new THREE.Mesh(
    new THREE.PlaneGeometry(envW - 0.008, envH - 0.008),
    new THREE.MeshStandardMaterial({
      map: frontTex,
      emissiveMap: frontTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.42,
      roughness: 0.55,
      metalness: 0.22
    })
  );
  frontFace.position.z = envD / 2 + 0.002;
  cardGroup.add(frontFace);

  const backFace = new THREE.Mesh(
    new THREE.PlaneGeometry(envW - 0.008, envH - 0.008),
    new THREE.MeshStandardMaterial({
      map: backTex,
      emissiveMap: backTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.3,
      roughness: 0.6,
      metalness: 0.18
    })
  );
  backFace.rotation.y = Math.PI;
  backFace.position.z = -(envD / 2 + 0.002);
  cardGroup.add(backFace);

  // Crisp 3D V-Shaped Folded Envelope Flap
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-envW / 2 + 0.02, envH / 2 - 0.02);
  flapShape.lineTo(envW / 2 - 0.02, envH / 2 - 0.02);
  flapShape.lineTo(0, -0.04);
  flapShape.closePath();

  const flapMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(flapShape, {
      depth: 0.006,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2
    }),
    new THREE.MeshStandardMaterial({
      color: 0x6b1022,
      roughness: 0.68,
      metalness: 0.1,
      transparent: true,
      opacity: 0.22
    })
  );
  flapMesh.position.z = envD / 2 + 0.001;
  cardGroup.add(flapMesh);

  // Classy Christmas-Concept Circular Target Media Emblem Seal (zero glare, zero "T" leak!)
  function createChristmasSealTexture() {
    const s = 512;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d');

    const cx = s / 2, cy = s / 2;

    function renderSeal(img) {
      ctx.clearRect(0, 0, s, s);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.49, 0, Math.PI * 2);
      ctx.clip();

      // Rich deep festive crimson outer medallion (well-contrasted, never overexposed white)
      const outerBg = ctx.createRadialGradient(cx, cy - 25, 40, cx, cy, s * 0.5);
      outerBg.addColorStop(0, '#8a1426');
      outerBg.addColorStop(0.72, '#690d1b');
      outerBg.addColorStop(1, '#450710');
      ctx.fillStyle = outerBg;
      ctx.fillRect(0, 0, s, s);

      // Champagne-gold outer ring framing the wreath
      ctx.strokeStyle = '#d9b566';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.465, 0, Math.PI * 2);
      ctx.stroke();

      // Delicate green holly/pine Christmas wreath ring
      const wreathR = s * 0.415;
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2;
        const lx = cx + Math.cos(ang) * wreathR;
        const ly = cy + Math.sin(ang) * wreathR;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(ang + Math.PI / 2 + (i % 2 === 0 ? 0.28 : -0.28));
        ctx.fillStyle = i % 2 === 0 ? '#1d6b40' : '#2a8552';
        ctx.beginPath();
        ctx.ellipse(0, 0, 16, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Red holly berries & tiny golden stars/snowflakes around the wreath
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + 0.18;
        const bx = cx + Math.cos(ang) * wreathR;
        const by = cy + Math.sin(ang) * wreathR;
        ctx.fillStyle = '#e02432';
        ctx.beginPath();
        ctx.arc(bx - 4, by - 2, 4.5, 0, Math.PI * 2);
        ctx.arc(bx + 4, by - 2, 4.5, 0, Math.PI * 2);
        ctx.arc(bx, by + 4, 4.5, 0, Math.PI * 2);
        ctx.fill();

        const sa = ang + Math.PI / 8;
        const sx = cx + Math.cos(sa) * wreathR;
        const sy = cy + Math.sin(sa) * wreathR;
        ctx.fillStyle = '#f2d282';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Inner clipped circle (radius 178) containing the EXACT official Target Media circular logo
      ctx.save();
      ctx.beginPath();
      ctx.arc(256, 256, 178, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(256 - 178, 256 - 178, 356, 356);

      if (img) {
        const icx = img.width * 0.130;
        const icy = img.height * 0.505;
        const irad = img.height * 0.345;
        ctx.drawImage(
          img,
          icx - irad, icy - irad, irad * 2, irad * 2,
          256 - 178, 256 - 178, 356, 356
        );
      }
      ctx.restore();

      // Champagne-gold inner ring border
      ctx.strokeStyle = '#c9a04a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(256, 256, 178, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    renderSeal(null);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      renderSeal(img);
      tex.needsUpdate = true;
    };
    img.src = './assets/targetmedia-logo.jpg';
    return tex;
  }

  const waxSealTex = createChristmasSealTexture();

  // Matte-gold backing + refined thin gold rim (zero bloom glare)
  const sealRimMat = new THREE.MeshStandardMaterial({
    color: 0xc9a14a,
    roughness: 0.42,
    metalness: 0.65,
    emissive: 0x000000,
    emissiveIntensity: 0
  });

  const waxSeal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112, 0.116, 0.014, 28),
    sealRimMat
  );
  waxSeal.rotation.x = Math.PI / 2;
  waxSeal.position.set(0, -0.04, envD / 2 + 0.011);
  cardGroup.add(waxSeal);

  const waxRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.008, 8, 28),
    sealRimMat
  );
  waxRim.position.set(0, -0.04, envD / 2 + 0.018);
  cardGroup.add(waxRim);

  // Christmas-concept circular Target Media emblem face (muted satin, emissiveIntensity: 0 -> zero glare!)
  const waxLogoFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.106, 28),
    new THREE.MeshStandardMaterial({
      map: waxSealTex,
      color: 0xd8d0c4,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.72,
      metalness: 0.04
    })
  );
  waxLogoFace.position.set(0, -0.04, envD / 2 + 0.019);
  cardGroup.add(waxLogoFace);

  // Delicate Matte Snow Patches resting on the front face (soft feathered alpha, zero bloom glow)
  function createCardSnowPatchTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    g.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.45, 'rgba(245, 250, 255, 0.85)');
    g.addColorStop(0.75, 'rgba(225, 238, 250, 0.35)');
    g.addColorStop(1, 'rgba(220, 235, 250, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const cardSnowGroup = new THREE.Group();
  cardSnowGroup.visible = false;
  const cardSnowMat = new THREE.MeshStandardMaterial({
    map: createCardSnowPatchTexture(),
    color: 0xc8d4e0,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
    roughness: 0.95,
    metalness: 0,
    transparent: true,
    opacity: 0.92,
    depthWrite: false
  });
  const snowFlakeCoords = [
    [-0.52, 0.32, 0.14], [-0.26, 0.24, 0.11], [0.18, 0.34, 0.13], [0.48, 0.28, 0.15],
    [-0.44, 0.02, 0.12], [-0.14, 0.08, 0.10], [0.28, 0.04, 0.13], [0.55, -0.06, 0.11],
    [-0.48, -0.28, 0.13], [-0.12, -0.32, 0.12], [0.22, -0.26, 0.11], [0.46, -0.34, 0.14]
  ];
  const flakeGeo = new THREE.CircleGeometry(1, 20);
  snowFlakeCoords.forEach(([fx, fy, fr], idx) => {
    const flake = new THREE.Mesh(flakeGeo, cardSnowMat);
    flake.scale.set(fr, fr * (0.8 + (idx % 3) * 0.12), 1);
    flake.position.set(fx, fy, envD / 2 + 0.022 + idx * 0.0003);
    flake.rotation.z = idx * 0.55;
    cardSnowGroup.add(flake);
  });
  cardGroup.add(cardSnowGroup);

  // Gentle warm fill light on the envelope (toned down so nothing ever blows out)
  const cardLight = new THREE.PointLight(0xffe08a, 1.2, 8);
  cardLight.position.set(0, 0.12, 0.85);
  cardGroup.add(cardLight);

  cardGroup.visible = true;

  // ==================== 4B. PIXAR 3D CARTOON TARGET MEDIA STAFF CHARACTER ====================
  const staffGroup = new THREE.Group();
  staffGroup.position.set(1.6, 0, 4.6);

  const staffRoot = new THREE.Group();
  staffGroup.add(staffRoot);

  const sweaterMat = new THREE.MeshStandardMaterial({ color: 0x2b4c7e, roughness: 0.78, metalness: 0.02 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e2536, roughness: 0.82, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x221712, roughness: 0.62, metalness: 0.06 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x2a1d17, roughness: 0.5, metalness: 0.08 });
  const badgeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });

  // Legs & Boots
  [-0.12, 0.12].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.46, 4, 8), pantsMat);
    leg.position.set(lx, 0.34, 0);
    staffRoot.add(leg);

    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), shoeMat);
    shoe.scale.set(0.95, 0.65, 1.35);
    shoe.position.set(lx, 0.06, 0.04);
    staffRoot.add(shoe);
  });

  // Cozy Winter Sweater Torso
  const staffTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.36, 6, 12), sweaterMat);
  staffTorso.scale.set(1.05, 1.0, 0.85);
  staffTorso.position.set(0, 0.92, 0);
  staffRoot.add(staffTorso);

  // Cozy Red Winter Scarf
  const staffScarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 16), scarfRedMat);
  staffScarf.rotation.x = Math.PI / 2;
  staffScarf.position.set(0, 1.24, 0);
  staffRoot.add(staffScarf);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.04), scarfRedMat);
  scarfTail.position.set(0.1, 1.1, 0.18);
  scarfTail.rotation.z = -0.14;
  staffRoot.add(scarfTail);

  // Tiny Target Media Lanyard & ID Badge on Chest
  const lanyard = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.01, 6, 14, Math.PI), candyRedMat);
  lanyard.rotation.z = Math.PI;
  lanyard.position.set(0, 1.18, 0.16);
  staffRoot.add(lanyard);

  const idBadge = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.014), badgeWhiteMat);
  idBadge.position.set(0, 0.99, 0.2);
  staffRoot.add(idBadge);

  const badgeDot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 10), candyRedMat);
  badgeDot.rotation.x = Math.PI / 2;
  badgeDot.position.set(0, 1.01, 0.205);
  staffRoot.add(badgeDot);

  // Pivoted Head (at neck)
  const staffHead = new THREE.Group();
  staffHead.position.set(0, 1.32, 0);
  staffRoot.add(staffHead);

  const staffFace = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), peachSkinMat);
  staffFace.position.y = 0.16;
  staffHead.add(staffFace);

  // Cute Stylized Hair Cap
  const staffHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.225, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  staffHair.position.set(0, 0.18, -0.02);
  staffHair.rotation.x = -0.22;
  staffHead.add(staffHair);

  // Expressive Pixar Eyes + Rosy Cheeks
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeBlackMat);
    eye.position.set(side * 0.075, 0.18, 0.185);
    staffHead.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), eyeSparkleMat);
    glint.position.set(side * 0.068, 0.19, 0.208);
    staffHead.add(glint);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), rosyCheekMat);
    cheek.scale.set(1.0, 0.75, 0.5);
    cheek.position.set(side * 0.115, 0.12, 0.168);
    staffHead.add(cheek);
  });

  // Pivoted Left & Right Arms (at shoulders)
  function createStaffArm(side) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.26, 1.15, 0);
    staffRoot.add(armPivot);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.34, 4, 8), sweaterMat);
    sleeve.position.set(0, -0.18, 0);
    armPivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), peachSkinMat);
    hand.position.set(0, -0.4, 0);
    armPivot.add(hand);

    return armPivot;
  }

  const staffLeftArm = createStaffArm(-1);
  const staffRightArm = createStaffArm(1);

  const staffRig = {
    root: staffRoot,
    head: staffHead,
    rightArm: staffRightArm,
    leftArm: staffLeftArm
  };

  // ==================== 5. MAGICAL TWINKLING STARDUST TRAIL ====================
  function createSparkleTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 255, 240, 1)');
    grad.addColorStop(0.3, 'rgba(255, 224, 128, 0.9)');
    grad.addColorStop(0.65, 'rgba(255, 196, 70, 0.28)');
    grad.addColorStop(1, 'rgba(255, 196, 70, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  const MAX_TRAIL = 140;
  const trailPositions = new Float32Array(MAX_TRAIL * 3);
  const trailColors = new Float32Array(MAX_TRAIL * 3);
  const trailLife = new Float32Array(MAX_TRAIL);
  const trailVel = new Float32Array(MAX_TRAIL * 3);

  for (let i = 0; i < MAX_TRAIL; i++) {
    trailPositions[i * 3 + 1] = -9999;
    trailLife[i] = 0;
  }

  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));

  const trailMat = new THREE.PointsMaterial({
    size: 0.42,
    map: createSparkleTexture(),
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const trailPoints = new THREE.Points(trailGeo, trailMat);
  trailPoints.frustumCulled = false;

  let trailCursor = 0;

  // ==================== 6. ANIMATION UPDATE FUNCTIONS (Zero per-frame allocations) ====================
  function updateSleigh(t, x, y, z) {
    if (typeof x === 'number' && typeof y === 'number' && typeof z === 'number') {
      sleighGroup.position.set(x, y, z);
    }

    // Playful bouncy sleigh glide
    sleighRig.rotation.z = Math.sin(t * 2.6) * 0.065;
    sleighRig.rotation.x = Math.cos(t * 1.8) * 0.04;

    // Warm lantern cozy glow pulse
    lanternLight.intensity = 4.6 + Math.sin(t * 9.0) * 0.4;

    // Jolly Santa bounce & enthusiastic wave
    santaGroup.position.y = 0.18 + Math.sin(t * 5.2) * 0.03;
    wavingArmPivot.rotation.z = Math.sin(t * 6.5) * 0.35;
    wavingArmPivot.rotation.x = Math.cos(t * 3.2) * 0.15;

    // Bouncy joyful cartoon galloping animation for all 4 reindeer
    const gallopSpeed = 8.4;
    for (let i = 0; i < reindeerRigs.length; i++) {
      const r = reindeerRigs[i];
      const p = t * gallopSpeed + r.phaseOffset;
      const s = Math.sin(p);
      const c = Math.cos(p);

      // Exaggerated Pixar-style bounce & pitch
      r.bodyPivot.position.y = s * 0.16;
      r.bodyPivot.rotation.z = c * 0.16;
      r.neckPivot.rotation.z = -c * 0.15 - 0.04;

      // Front legs
      const flPhase = p;
      const frPhase = p + 0.45;
      r.legs.fl.hip.rotation.z = Math.sin(flPhase) * 0.8 + 0.15;
      r.legs.fl.knee.rotation.z = -Math.max(0, Math.cos(flPhase)) * 1.1;

      r.legs.fr.hip.rotation.z = Math.sin(frPhase) * 0.8 + 0.15;
      r.legs.fr.knee.rotation.z = -Math.max(0, Math.cos(frPhase)) * 1.1;

      // Hind legs
      const blPhase = p + Math.PI;
      const brPhase = p + Math.PI + 0.45;
      r.legs.bl.hip.rotation.z = Math.sin(blPhase) * 0.75 - 0.15;
      r.legs.bl.knee.rotation.z = Math.max(0, -Math.cos(blPhase)) * 0.85;

      r.legs.br.hip.rotation.z = Math.sin(brPhase) * 0.75 - 0.15;
      r.legs.br.knee.rotation.z = Math.max(0, -Math.cos(brPhase)) * 0.85;

      if (r.rudolphLight) {
        r.rudolphLight.intensity = 3.4 + Math.sin(t * 6.5) * 0.8;
      }
    }
  }

  function updateCard(t, pos, rot, emitTrail) {
    if (pos) {
      cardGroup.position.set(pos.x, pos.y, pos.z);
    }
    if (rot) {
      cardGroup.rotation.set(rot.x, rot.y, rot.z);
    }

    if (emitTrail && pos) {
      for (let e = 0; e < 2; e++) {
        const idx = trailCursor;
        trailCursor = (trailCursor + 1) % MAX_TRAIL;

        trailPositions[idx * 3] = pos.x + (Math.random() - 0.5) * 0.65;
        trailPositions[idx * 3 + 1] = pos.y + (Math.random() - 0.5) * 0.4;
        trailPositions[idx * 3 + 2] = pos.z + (Math.random() - 0.5) * 0.4;

        trailVel[idx * 3] = (Math.random() - 0.5) * 0.014;
        trailVel[idx * 3 + 1] = 0.008 + Math.random() * 0.015;
        trailVel[idx * 3 + 2] = (Math.random() - 0.5) * 0.014;

        trailLife[idx] = 1.0;
      }
    }

    for (let i = 0; i < MAX_TRAIL; i++) {
      if (trailLife[i] > 0) {
        trailLife[i] -= 0.02;
        if (trailLife[i] <= 0) {
          trailLife[i] = 0;
          trailPositions[i * 3 + 1] = -9999;
          trailColors[i * 3] = 0;
          trailColors[i * 3 + 1] = 0;
          trailColors[i * 3 + 2] = 0;
        } else {
          trailPositions[i * 3] += trailVel[i * 3] + Math.sin(t * 4.5 + i) * 0.003;
          trailPositions[i * 3 + 1] += trailVel[i * 3 + 1];
          trailPositions[i * 3 + 2] += trailVel[i * 3 + 2];

          const fade = trailLife[i] * (0.72 + 0.28 * Math.sin(t * 13.0 + i));
          trailColors[i * 3] = 1.0 * fade;
          trailColors[i * 3 + 1] = 0.86 * fade;
          trailColors[i * 3 + 2] = 0.42 * fade;
        }
      }
    }

    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.color.needsUpdate = true;
  }

  // Rig handles for external animators (animation.js).
  sleighRig.santa = {
    root: santaGroup,
    torso: santaTorsoPivot,
    head: headGroup,
    rightArm: wavingArmPivot,
    leftArm: leftArmPivot
  };
  sleighRig.reindeer = reindeerRigs.map((r) => ({
    root: r.bodyPivot,
    deer: r.deer,
    head: r.neckPivot,
    leftEar: r.leftEar,
    rightEar: r.rightEar,
    legs: [r.legs.fl.hip, r.legs.fr.hip, r.legs.bl.hip, r.legs.br.hip],
    phaseOffset: r.phaseOffset,
    rudolphLight: r.rudolphLight
  }));
  sleighRig.sack = toySack;
  sleighRig.lanternLight = lanternLight;

  return {
    sleighGroup,
    sleighRig,
    staffGroup,
    staffRig,
    cardGroup,
    cardSnowGroup,
    trailPoints,
    updateSleigh,
    updateCard
  };
}
