// storyboard.js — Team 2: Pre-production (Concept & Storyboard)
// Single source of truth for look, timing, acting beats, camera & lighting mood.
// Pure data (no THREE dependency): colors are hex numbers usable by THREE.Color / CSS via toCss().

const PHASE1_END = 2.8; // end of Phase 1 (Santa fly-by + toss)
const DROP_TIME = 2.4;  // card leaves Santa's hand
const LAND_TIME = 8.6;  // card settles in front of Target Media HQ

export const STORYBOARD = Object.freeze({
  title: 'Target Media — Giáng Sinh An Lành',
  style: 'Pixar 3D Cartoon — soft, rounded, warm, pastel-glow night',

  // ---------------- Color palette (Pixar 3D Cartoon) ----------------
  palette: Object.freeze({
    // Sky & night
    skyTop: 0x1b1446,        // deep indigo
    skyMid: 0x3a2a7a,        // twilight violet
    skyHorizon: 0x7a5aa8,    // lavender glow
    moon: 0xfff4d6,
    moonGlow: 0xffe7a8,
    cloudLight: 0xd9d4f2,
    cloudShadow: 0x6e66a3,
    star: 0xfff8e1,
    // Snow & ground
    snow: 0xf4f8ff,
    snowShadow: 0xc9d6f0,
    street: 0x4a4f66,
    sidewalk: 0x9aa0b5,
    // Target Media brand / building
    brandRed: 0xe2231a,
    brandNavy: 0x14245c,
    brandGold: 0xf6c744,
    buildingCream: 0xfaf1e0,
    buildingTrim: 0xe8d9bd,
    windowWarm: 0xffc76b,
    glass: 0x9fd3ff,
    // Christmas accents
    santaRed: 0xd7262e,
    santaFur: 0xfffaf0,
    santaBelt: 0x2b1d14,
    santaSkin: 0xffcfa8,
    sleighRed: 0xc21f2b,
    sleighGold: 0xf2b632,
    reindeerBrown: 0x8a5a3b,
    rudolphNose: 0xff3b3b,
    treeGreen: 0x2f9e55,
    treeDark: 0x1f6e3c,
    ornamentRed: 0xff4d5e,
    ornamentGold: 0xffd166,
    ornamentBlue: 0x4cc9f0,
    giftPink: 0xff8fab,
    giftMint: 0x7ee0c3,
    // Card & VFX
    cardRed: 0xc8102e,
    cardGold: 0xffd56b,
    cardPaper: 0xfff8ec,
    stardust: 0xffe08a,
    fireworks: Object.freeze([0xff5d73, 0xffd166, 0x5ee6a8, 0x5ab8ff, 0xc792ff, 0xfff1f1]),
  }),

  // ---------------- 3-phase timing (seconds) ----------------
  timing: Object.freeze({
    PHASE1_END,
    DROP_TIME,
    LAND_TIME,
    phases: Object.freeze([
      Object.freeze({ id: 1, name: 'Santa Fly-by & Toss', start: 0.0, end: PHASE1_END }),
      Object.freeze({ id: 2, name: 'Card Flight & Descent', start: DROP_TIME, end: LAND_TIME }),
      Object.freeze({ id: 3, name: 'Landed — Hover & Open Greeting', start: LAND_TIME, end: Infinity }),
    ]),
    sleighExitTime: 5.2,       // sleigh fully off-screen
    cardHoverStart: LAND_TIME,
    openPromptDelay: 0.6,      // after LAND_TIME, show "tap to open"
  }),

  // ---------------- Santa acting beats ----------------
  santaBeats: Object.freeze([
    Object.freeze({ id: 'glide', start: 0.0, end: 1.8, desc: 'Glides in smoothly, leans over the sleigh edge, looks down at Target Media HQ with a warm smile.' }),
    Object.freeze({ id: 'reachSack', start: 1.8, end: DROP_TIME, desc: 'Leans back, twists torso, right arm reaches into the gift sack and pulls out the glowing card.' }),
    Object.freeze({ id: 'tossCard', start: DROP_TIME, end: 2.6, desc: 'Cheerful overhead arm arc — releases the Target Media card at DROP_TIME.' }),
    Object.freeze({ id: 'waveGoodbye', start: 2.6, end: 5.2, desc: 'Waves warmly with the left hand, head tilt & nod, as the sleigh climbs away.' }),
  ]),

  reindeerBeats: Object.freeze({
    gallopHz: 2.2,
    legPhaseOffset: Math.PI / 2,
    headBobAmp: 0.08,
    earWiggleHz: 3.5,
  }),

  // ---------------- Camera shot targets ----------------
  // position = camera eye, target = look-at, fov in degrees, lambda = smoothing rate.
  cameraShots: Object.freeze([
    Object.freeze({ id: 'establishSanta', start: 0.0, end: 1.8, position: [-6, 9, 18], target: 'sleigh', fallbackTarget: [0, 8, 4], fov: 45, lambda: 2.5 }),
    Object.freeze({ id: 'closeupToss', start: 1.8, end: 2.8, position: [-3, 8.5, 11], target: 'santa', fallbackTarget: [0, 8, 4], fov: 38, lambda: 3.5 }),
    Object.freeze({ id: 'swoopWithCard', start: 2.8, end: LAND_TIME, position: [2.5, 5, 14], target: 'card', fallbackTarget: [0, 4, 7.6], fov: 42, lambda: 2.2 }),
    Object.freeze({ id: 'heroHQ', start: LAND_TIME, end: Infinity, position: [0, 3.6, 15.5], target: [0, 2.6, 6.5], fov: 40, lambda: 1.6 }),
  ]),
  cardLandPosition: Object.freeze([0, 2.35, 7.6]),
  porchTreePosition: Object.freeze([-1.18, 0.24, null]), // z = FRONT_Z - 0.58 (see building.js)

  // ---------------- Lighting mood ----------------
  lighting: Object.freeze({
    toneMapping: 'ACESFilmic',
    exposure: 1.05,
    ambient: Object.freeze({ color: 0x6f6aa8, intensity: 0.55 }),
    hemisphere: Object.freeze({ sky: 0x8f86d9, ground: 0x2a2440, intensity: 0.6 }),
    keyLight: Object.freeze({ color: 0xffd39a, intensity: 1.6, position: [6, 12, 10], castShadow: true, shadowMapSize: 1024 }),
    moonRim: Object.freeze({ color: 0x9fb8ff, intensity: 0.9, position: [-10, 14, -8] }),
    windowGlow: Object.freeze({ color: 0xffb85c, intensity: 1.2, distance: 6 }),
    cardGlow: Object.freeze({ color: 0xffd56b, intensity: 2.0, distance: 4 }),
    fog: Object.freeze({ color: 0x2b2160, near: 25, far: 80 }),
    bloom: Object.freeze({ strength: 0.65, radius: 0.5, threshold: 0.82, halfResolution: true }),
    moods: Object.freeze({
      phase1: 'Magical twilight — cool violet sky, sparkling stars, golden sleigh glints.',
      phase2: 'Wonder — golden stardust trail warms the frame as the card descends.',
      phase3: 'Cozy home — warm window glow, porch tree twinkle, celebration fireworks on open.',
    }),
  }),
});

export const INTERNAL_GREETING = Object.freeze({
  recipient: 'Gửi Đại gia đình Target Media',
  address: 'Đại gia đình Target Media',
  slogan: 'Keeping innovative, Moving ahead',
  heading: 'Merry Christmas & Happy New Year',
  title: 'Gửi Đại gia đình Target Media,',
  paragraphs: Object.freeze([
    'Một mùa Giáng Sinh ấm áp nữa lại về trên ngôi nhà chung Target Media — nơi mỗi ngày đều được thắp sáng bởi sự sáng tạo, nhiệt huyết và tiếng cười của từng thành viên.',
    'Nhìn lại hành trình một năm qua, mỗi chiến dịch thành công và mỗi thử thách vượt qua đều mang đậm dấu ấn nỗ lực và tinh thần đồng đội gắn kết của tất cả chúng ta. Cảm ơn bạn đã luôn đổi mới, dám nghĩ khác và sát cánh cùng Đại gia đình Target Media.',
    'Chúc bạn và gia đình một mùa Giáng Sinh an lành, tràn ngập yêu thương cùng một năm mới thật nhiều sức khỏe, niềm vui và những thành công rực rỡ trên chặng đường phía trước.',
  ]),
  closingMotto: '',
  signature: 'Thân mến,\nBan Lãnh đạo Target Media',
});

// Helper: hex number -> CSS color string
export function toCss(hex) {
  return '#' + hex.toString(16).padStart(6, '0');
}

export default STORYBOARD;
