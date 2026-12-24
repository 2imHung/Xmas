import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { STORYBOARD, INTERNAL_GREETING } from './storyboard.js';
import { createTargetMediaEnvironment } from './building.js';
import { createSantaAndCard } from './santa-sleigh.js';
import { createAnimator } from './animation.js';
import { createLightingAndFX } from './lighting-fx.js?v=20261224c';
import { createPostProcessing, createSoundEngine } from './post-audio.js';
import { createSnowClearGame } from './snow-game.js?v=20261224c';
import { createWinterPlayground } from './winter-game.js?v=20261224c';

// ============================================================================
// DOM Elements & Internal Staff Greeting Hydration
// ============================================================================
const container = document.getElementById('webgl-container');
const splashScreen = document.getElementById('splash-screen');
const btnStart = document.getElementById('btn-start-experience');
const ctaWrap = document.getElementById('cta-wrap');
const ctaLabel = document.getElementById('cta-label');
const ctaHint = document.getElementById('cta-hint');
const hudActions = document.getElementById('hud-actions');
const cardModal = document.getElementById('card-modal');
const btnOpenCard = document.getElementById('btn-open-card');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnMute = document.getElementById('btn-mute');
const btnViewHero = document.getElementById('btn-view-hero');
const btnReplay = document.getElementById('btn-replay');
const wishForm = document.getElementById('wish-form');
const wishNameInput = document.getElementById('wish-name-input');
const wishNameError = document.getElementById('wish-name-error');
const wishInput = document.getElementById('wish-input');
const wishDisplay = document.getElementById('wish-display');
const wishDisplayText = document.getElementById('wish-display-text');

function populateInternalGreeting() {
  const headingEl = document.getElementById('modal-heading');
  const titleEl = document.getElementById('modal-title');
  const sloganEl = document.getElementById('modal-slogan');
  const paragraphsEl = document.getElementById('modal-paragraphs');
  const signatureEl = document.getElementById('modal-signature');
  const addressEl = document.getElementById('modal-address');

  if (headingEl) headingEl.textContent = `✦ ${INTERNAL_GREETING.heading} ✦`;
  if (titleEl) titleEl.textContent = INTERNAL_GREETING.recipient || INTERNAL_GREETING.title;
  if (sloganEl) sloganEl.textContent = `“${INTERNAL_GREETING.slogan}”`;
  if (paragraphsEl) {
    paragraphsEl.innerHTML = '';
    INTERNAL_GREETING.paragraphs.forEach((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      paragraphsEl.appendChild(p);
    });
  }
  if (signatureEl) signatureEl.textContent = INTERNAL_GREETING.signature;
  if (addressEl) addressEl.textContent = 'Đại gia đình Target Media';
}
populateInternalGreeting();

// ============================================================================
// Scene, Camera & 60 FPS WebGLRenderer
// ============================================================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(STORYBOARD.palette.skyTop);
scene.fog = new THREE.FogExp2(0x1d1c48, 0.0085);

const camera = new THREE.PerspectiveCamera(
  44,
  window.innerWidth / window.innerHeight,
  0.1,
  260
);
camera.position.set(-14, 27.8, 13.5);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  alpha: false
});
// Cap pixelRatio at 1.0 so Windows 125%/150% office laptops stay locked at 60 FPS
renderer.setPixelRatio(1);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
container.appendChild(renderer.domElement);

// ============================================================================
// Team 5 (Lighting & VFX) + Team 6 (Web Audio — Direct Render for 60 FPS)
// ============================================================================
const fx = createLightingAndFX(THREE, scene, renderer);
const audio = createSoundEngine();

// ============================================================================
// Team 3a (Target Media HQ) + Team 3b (Rigged Santa, Staff & Luxury Card)
// ============================================================================
const buildingEnv = createTargetMediaEnvironment(THREE);
if (buildingEnv && buildingEnv.group) {
  scene.add(buildingEnv.group);
}

const santaSystem = createSantaAndCard(THREE);
if (santaSystem) {
  if (santaSystem.sleighGroup) scene.add(santaSystem.sleighGroup);
  if (santaSystem.staffGroup) {
    santaSystem.staffGroup.visible = false;
  }
  if (santaSystem.cardGroup) scene.add(santaSystem.cardGroup);
}

// Pre-warm: compile ALL shaders (including off-screen Santa & Card) & upload textures
// while the splash screen is still covering the viewport so first-time PCs never hitch!
function prewarmGPU() {
  const toggledVis = [];
  const toggledCull = [];
  scene.traverse((o) => {
    if (!o.visible) { toggledVis.push(o); o.visible = true; }
    if (o.frustumCulled) { toggledCull.push(o); o.frustumCulled = false; }
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    mats.forEach((m) => {
      ['map', 'alphaMap', 'bumpMap', 'normalMap', 'emissiveMap', 'roughnessMap'].forEach((k) => {
        if (m[k] && m[k].isTexture) renderer.initTexture(m[k]);
      });
    });
  });
  renderer.compile(scene, camera);
  renderer.render(scene, camera);
  toggledVis.forEach((o) => { o.visible = false; });
  toggledCull.forEach((o) => { o.frustumCulled = true; });
}
try { prewarmGPU(); } catch (e) { console.warn('prewarm skipped', e); }

// Team 4 (Lead Animator — POV Pickup & Brush-Snow)
const animator = createAnimator(THREE);

// ============================================================================
// OrbitControls (Optional 360° inspect via "Góc chuẩn")
// ============================================================================
const HERO_CAM_POS = new THREE.Vector3(0.3, 3.8, 14.2);
const HERO_TARGET = new THREE.Vector3(0, 3.8, 2.0);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enabled = false;
controls.target.copy(HERO_TARGET);
controls.minDistance = 1.5;
controls.maxDistance = 36;
controls.maxPolarAngle = Math.PI * 0.485;
controls.minPolarAngle = 0.12;

// ============================================================================
// Experience State, Two-Step Road Pickup -> POV Brush-Snow & Wish Submission
// ============================================================================
let experienceStarted = false;
let storyboardStart = 0;
let cardOnGround = false;
let pickupTriggered = false;
let povReady = false;
let snowBrushed = false;
let brushingNow = false;
let cardDismissed = false;
let fireworkPopTimers = [];

function clearFireworkPopTimers() {
  fireworkPopTimers.forEach((id) => clearTimeout(id));
  fireworkPopTimers = [];
}

function updateMuteButton() {
  if (!btnMute) return;
  const muted = audio.isMuted();
  btnMute.textContent = muted ? '🔇 Đã tắt' : '🔊 Âm thanh';
}

function triggerFireworksAndAudio() {
  audio.playCardOpen();
  fx.triggerCelebrationFireworks();
  clearFireworkPopTimers();
  [260, 620, 1020, 1450].forEach((delay) => {
    fireworkPopTimers.push(setTimeout(() => audio.playFireworkPop(), delay));
  });
}

function openGreetingModal() {
  cardModal.classList.add('open');
  triggerFireworksAndAudio();
}

function closeGreetingModal() {
  if (!cardModal.classList.contains('open')) return;
  cardModal.classList.remove('open');
  cardDismissed = true;
  try { localStorage.setItem('tm_card_viewed', '1'); } catch {}
  if (hudActions) hudActions.classList.add('visible');
  if (santaSystem?.cardGroup) santaSystem.cardGroup.visible = false;
  // Unlock free 360° look-around right from current camera view without auto-zooming out
  if (!controls.enabled) {
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    controls.target.copy(camera.position).addScaledVector(forward, 3.5);
    controls.enabled = true;
    controls.update();
  }
}

function handleCardAction() {
  if (brushingNow) return;

  // Step 1: Card is resting on the dark road -> trigger pickup into POV
  if (cardOnGround && !pickupTriggered) {
    pickupTriggered = true;
    ctaWrap.classList.remove('visible');
    audio.playCardDrop();
    if (typeof animator.triggerPickup === 'function') {
      animator.triggerPickup();
    }
    return;
  }

  // Step 2: Card is held in POV -> brush off snow, then open greeting modal
  if (povReady && !snowBrushed) {
    brushingNow = true;
    audio.playCardDrop();
    animator.brushSnow(() => {
      brushingNow = false;
      snowBrushed = true;
      if (ctaLabel) ctaLabel.textContent = '✦ Mở Thiệp Target Media ✦';
      if (ctaHint) ctaHint.textContent = 'Chạm để đọc lại lời chúc & gửi điều ước';
      openGreetingModal();
    });
    return;
  }

  // Step 3: Already brushed -> reopen greeting modal (without zooming out!)
  if (povReady && snowBrushed) {
    openGreetingModal();
  }
}

function startExperience() {
  if (experienceStarted) return;
  experienceStarted = true;
  storyboardStart = performance.now() / 1000;
  cardOnGround = false;
  pickupTriggered = false;
  povReady = false;
  snowBrushed = false;
  brushingNow = false;
  cardDismissed = false;
  controls.minDistance = 1.5;
  controls.enabled = false;
  animator.reset(santaSystem?.cardSnowGroup);

  audio.unlock();
  audio.startMusic();
  updateMuteButton();

  splashScreen.classList.add('hidden');
  if (hudActions) hudActions.classList.remove('visible');
}

function replayExperience() {
  clearFireworkPopTimers();
  storyboardStart = performance.now() / 1000;
  cardOnGround = false;
  pickupTriggered = false;
  povReady = false;
  snowBrushed = false;
  brushingNow = false;
  cardDismissed = false;
  if (hudActions) hudActions.classList.remove('visible');
  if (snowGame?.isSnowMode()) snowGame.setSnowMode(false);
  if (winterGame?.isPlayMode()) winterGame.setPlayMode(false);
  if (snowFullBanner) { snowFullBanner.style.display = 'none'; snowFullShown = false; }
  controls.minDistance = 1.5;
  controls.enabled = false;
  ctaWrap.classList.remove('visible');
  cardModal.classList.remove('open');
  if (ctaLabel) ctaLabel.textContent = '✉️ Nhặt thiệp lên';
  if (ctaHint) ctaHint.textContent = 'Chạm vào tấm thiệp trên đường hoặc bấm nút để nhặt lên';
  animator.reset(santaSystem?.cardSnowGroup);
  fx.resetSnow();
}

btnStart.addEventListener('click', startExperience);
btnOpenCard.addEventListener('click', handleCardAction);
btnCloseModal.addEventListener('click', closeGreetingModal);
cardModal.addEventListener('click', (e) => {
  if (e.target === cardModal) closeGreetingModal();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeGreetingModal();
    closeTreeModal();
  }
});

if (btnMute) {
  btnMute.addEventListener('click', () => {
    audio.setMuted(!audio.isMuted());
    updateMuteButton();
  });
}

if (btnViewHero) {
  btnViewHero.addEventListener('click', () => {
    if (!cardOnGround && !povReady) return;
    controls.enabled = true;
    camera.position.copy(HERO_CAM_POS);
    controls.target.copy(HERO_TARGET);
    controls.update();
  });
}

btnReplay.addEventListener('click', replayExperience);

// Returning visitors (already viewed the card before F5): jump straight into the live 3D world!
try {
  if (localStorage.getItem('tm_card_viewed') === '1') {
    experienceStarted = true;
    storyboardStart = performance.now() / 1000 - 30;
    cardOnGround = true;
    pickupTriggered = true;
    povReady = true;
    snowBrushed = true;
    cardDismissed = true;
    if (splashScreen) splashScreen.classList.add('hidden');
    if (hudActions) hudActions.classList.add('visible');
    if (santaSystem?.cardGroup) santaSystem.cardGroup.visible = false;
    camera.position.copy(HERO_CAM_POS);
    controls.target.copy(HERO_TARGET);
    controls.enabled = true;
    controls.update();
  }
} catch {}

// Wish form inside the greeting modal (name is required!)
if (wishNameInput) {
  try {
    const savedName = localStorage.getItem('tm_player_name') || '';
    if (savedName && !savedName.startsWith('TM-')) wishNameInput.value = savedName;
  } catch {}
  wishNameInput.addEventListener('input', () => {
    if (wishNameError) wishNameError.style.display = 'none';
  });
}
if (wishForm) {
  wishForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const senderName = (wishNameInput?.value || '').trim().slice(0, 40);
    if (!senderName) {
      if (wishNameError) wishNameError.style.display = 'block';
      wishNameInput?.focus();
      return;
    }
    const text = (wishInput?.value || '').trim();
    if (!text) {
      wishInput?.focus();
      return;
    }
    if (wishNameError) wishNameError.style.display = 'none';
    try { localStorage.setItem('tm_player_name', senderName); } catch {}
    if (wishDisplayText) wishDisplayText.textContent = `“${text}” — ${senderName}`;
    if (wishDisplay) wishDisplay.classList.add('visible');
    if (wishInput) wishInput.value = '';
    // Save wish privately to server with sender's real name (admin-only viewable at /admin/wishes)
    fetch('/api/wish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        wish: text,
        name: senderName,
      }),
    }).catch(() => {});
    triggerFireworksAndAudio();
  });
}

// ============================================================================
// Interactive Christmas Tree Ornaments (per-user card decoration, localStorage)
// NOTE: Ready to swap load/save with a server API when deployed.
// ============================================================================
const ORNAMENT_STORAGE_KEY = 'tm_xmas_ornaments_v2';
try { localStorage.removeItem('tm_xmas_ornaments_v1'); } catch {}
const ORNAMENT_TYPES = [
  { id: 'star', icon: '⭐', label: 'Sao vàng', color: 0xffd166 },
  { id: 'red_ball', icon: '🔴', label: 'Châu đỏ', color: 0xe63946 },
  { id: 'bell', icon: '🔔', label: 'Chuông', color: 0xf4a261 },
  { id: 'gift', icon: '🎁', label: 'Hộp quà', color: 0x2a9d8f },
  { id: 'snow', icon: '❄️', label: 'Bông tuyết', color: 0xe0f2fe },
  { id: 'gem', icon: '💎', label: 'Châu xanh', color: 0x38bdf8 },
  { id: 'candycane', icon: '🍬', label: 'Kẹo gậy', color: 0xff4d6d },
  { id: 'snowman', icon: '⛄', label: 'Người tuyết', color: 0xf8fafc },
  { id: 'gingerbread', icon: '🍪', label: 'Bánh gừng', color: 0xc67c3b },
  { id: 'sock', icon: '🧦', label: 'Tất Noel', color: 0xd62828 },
  { id: 'wreath', icon: '🌿', label: 'Vòng thông', color: 0x2d9b4e },
  { id: 'santahat', icon: '🎅', label: 'Nón Noel', color: 0xe11d48 },
];

const treeModal = document.getElementById('tree-modal');
const btnDecorateTree = document.getElementById('btn-decorate-tree');
const btnCloseTreeModal = document.getElementById('btn-close-tree-modal');
const btnOpenTreeFromWish = document.getElementById('btn-open-tree-from-wish');
const btnOpenTreeFooter = document.getElementById('btn-open-tree-footer');
const treeOrnamentForm = document.getElementById('tree-ornament-form');
const ornamentNameInput = document.getElementById('ornament-name');
const ornamentNameError = document.getElementById('ornament-name-error');
const ornamentNoteInput = document.getElementById('ornament-note');
const ornamentPicker = document.getElementById('ornament-picker');
const ornamentList = document.getElementById('ornament-list');
const ornamentCount = document.getElementById('ornament-count');

let selectedOrnamentId = ORNAMENT_TYPES[0].id;
const christmasTreeObj = buildingEnv?.group?.getObjectByName?.('ChristmasTree') || null;
const customOrnamentGroup = new THREE.Group();
customOrnamentGroup.name = 'CustomOrnaments';
if (christmasTreeObj) christmasTreeObj.add(customOrnamentGroup);

function loadOrnaments() {
  try {
    const raw = localStorage.getItem(ORNAMENT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveOrnaments(list) {
  try {
    localStorage.setItem(ORNAMENT_STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

let userOrnaments = loadOrnaments();

function createOrnamentMesh(spec) {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: spec.color,
    emissive: spec.color,
    emissiveIntensity: 0.3,
    roughness: 0.28,
    metalness: 0.4,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff8e7,
    emissiveIntensity: 0.18,
    roughness: 0.45,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xffb703,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.65,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xe63946,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });

  if (spec.id === 'star') {
    g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat));
  } else if (spec.id === 'gift') {
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), baseMat));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.028, 0.142), goldMat));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.142, 0.142), goldMat));
  } else if (spec.id === 'bell') {
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.14, 10), goldMat);
    g.add(bell);
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), redMat);
    clapper.position.y = -0.07;
    g.add(clapper);
  } else if (spec.id === 'snow') {
    for (let a = 0; a < 3; a++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.024), baseMat);
      bar.rotation.z = (a * Math.PI) / 3;
      g.add(bar);
    }
  } else if (spec.id === 'candycane') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 8), whiteMat);
    g.add(stem);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.02, 8, 12, Math.PI), redMat);
    hook.position.set(0.036, 0.075, 0);
    g.add(hook);
    [-0.04, 0.0, 0.04].forEach((sy) => {
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.022, 8), redMat);
      stripe.position.y = sy;
      g.add(stripe);
    });
  } else if (spec.id === 'snowman') {
    const bot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), whiteMat);
    bot.position.y = -0.045;
    g.add(bot);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), whiteMat);
    head.position.y = 0.05;
    g.add(head);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 6, 12), redMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.01;
    g.add(scarf);
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.012, 0.04, 6),
      new THREE.MeshStandardMaterial({ color: 0xff7b00, roughness: 0.5 })
    );
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.05, 0.055);
    g.add(nose);
  } else if (spec.id === 'gingerbread') {
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), baseMat);
    head.scale.set(1, 1, 0.45);
    head.position.y = 0.065;
    g.add(head);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.10, 0.03), baseMat);
    torso.position.y = -0.01;
    g.add(torso);
    const arms = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.032, 0.026), baseMat);
    arms.position.y = 0.015;
    g.add(arms);
    [0.01, -0.03].forEach((by) => {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), whiteMat);
      btn.position.set(0, by, 0.018);
      g.add(btn);
    });
  } else if (spec.id === 'sock') {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.13, 10), redMat);
    g.add(leg);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), redMat);
    foot.scale.set(1.35, 0.85, 0.9);
    foot.position.set(0.035, -0.055, 0);
    g.add(foot);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.036, 10), whiteMat);
    cuff.position.y = 0.068;
    g.add(cuff);
  } else if (spec.id === 'wreath') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.026, 8, 14), baseMat);
    g.add(ring);
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.032, 0.032), redMat);
    bow.position.set(0, 0.072, 0.02);
    g.add(bow);
  } else if (spec.id === 'santahat') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.145, 10), redMat);
    cone.position.y = 0.02;
    g.add(cone);
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 8, 14), whiteMat);
    brim.rotation.x = Math.PI / 2;
    brim.position.y = -0.05;
    g.add(brim);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), whiteMat);
    pom.position.y = 0.095;
    g.add(pom);
  } else {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), baseMat));
  }
  return g;
}

function addOrnament3D(item, idx) {
  if (!christmasTreeObj) return;
  const spec = ORNAMENT_TYPES.find((o) => o.id === item.type) || ORNAMENT_TYPES[0];
  const mesh = createOrnamentMesh(spec);
  // Distribute neatly in a spiral around the outer pine tiers
  const angle = (idx * 2.39996) % (Math.PI * 2);
  const tier = (idx % 12) / 12;
  const y = 0.84 + tier * 1.56;
  const radius = Math.max(0.20, 0.88 - tier * 0.62);
  mesh.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
  mesh.rotation.y = angle;
  customOrnamentGroup.add(mesh);
}

function rebuildOrnamentsUI() {
  while (customOrnamentGroup.children.length > 0) {
    customOrnamentGroup.remove(customOrnamentGroup.children[0]);
  }
  userOrnaments.forEach((item, idx) => addOrnament3D(item, idx));
  if (ornamentCount) ornamentCount.textContent = String(userOrnaments.length);
  if (ornamentList) {
    ornamentList.innerHTML = '';
    if (userOrnaments.length === 0) {
      ornamentList.innerHTML = '<div style="opacity:0.7;">Chưa có món trang trí nào — hãy là người đầu tiên!</div>';
    } else {
      userOrnaments.slice().reverse().forEach((item) => {
        const spec = ORNAMENT_TYPES.find((o) => o.id === item.type) || ORNAMENT_TYPES[0];
        const row = document.createElement('div');
        row.style.cssText = 'padding:6px 10px;border-radius:10px;background:rgba(255,249,236,0.1);display:flex;gap:8px;align-items:center;';
        row.textContent = `${spec.icon} ${item.name || 'Thành viên TM'}${item.note ? `: “${item.note}”` : ''}`;
        ornamentList.appendChild(row);
      });
    }
  }
}

function renderOrnamentPicker() {
  if (!ornamentPicker) return;
  ornamentPicker.innerHTML = '';
  ORNAMENT_TYPES.forEach((spec) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const active = spec.id === selectedOrnamentId;
    btn.style.cssText = `padding:8px 6px;border-radius:12px;border:2px solid ${active ? '#ffd97d' : 'rgba(255,217,125,0.32)'};background:${active ? 'rgba(255,217,125,0.22)' : 'rgba(24,8,18,0.35)'};color:#fff9ec;font-family:inherit;font-size:0.8rem;font-weight:700;cursor:pointer;`;
    btn.textContent = `${spec.icon} ${spec.label}`;
    btn.addEventListener('click', () => {
      selectedOrnamentId = spec.id;
      renderOrnamentPicker();
    });
    ornamentPicker.appendChild(btn);
  });
}

function openTreeModal() {
  if (!treeModal) return;
  renderOrnamentPicker();
  rebuildOrnamentsUI();
  treeModal.classList.add('open');
}

function closeTreeModal() {
  if (treeModal) treeModal.classList.remove('open');
}

if (btnDecorateTree) btnDecorateTree.addEventListener('click', openTreeModal);
if (btnCloseTreeModal) btnCloseTreeModal.addEventListener('click', closeTreeModal);
if (btnOpenTreeFromWish) {
  btnOpenTreeFromWish.addEventListener('click', () => {
    closeGreetingModal();
    openTreeModal();
  });
}
if (btnOpenTreeFooter) {
  btnOpenTreeFooter.addEventListener('click', () => {
    closeGreetingModal();
    openTreeModal();
  });
}
if (treeModal) {
  treeModal.addEventListener('click', (e) => {
    if (e.target === treeModal) closeTreeModal();
  });
}
if (ornamentNameInput) {
  ornamentNameInput.addEventListener('input', () => {
    if (ornamentNameError) ornamentNameError.style.display = 'none';
    ornamentNameInput.style.borderColor = '';
  });
}
if (treeOrnamentForm) {
  treeOrnamentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = (ornamentNameInput?.value || '').trim();
    if (!name) {
      if (ornamentNameError) ornamentNameError.style.display = 'block';
      if (ornamentNameInput) {
        ornamentNameInput.style.borderColor = '#fde047';
        ornamentNameInput.focus();
      }
      return;
    }
    if (ornamentNameError) ornamentNameError.style.display = 'none';
    const note = (ornamentNoteInput?.value || '').trim();
    const item = { type: selectedOrnamentId, name, note, ts: Date.now() };
    userOrnaments.push(item);
    saveOrnaments(userOrnaments);
    if (snowGame) {
      snowGame.sendOrnament(item);
      snowGame.setPlayerName(name);
      if (snowPlayerNameInput) snowPlayerNameInput.value = name;
    }
    if (ornamentNameInput) ornamentNameInput.value = '';
    if (ornamentNoteInput) ornamentNoteInput.value = '';
    rebuildOrnamentsUI();
    audio.playCardOpen();
    fx.triggerCelebrationFireworks();
  });
}

renderOrnamentPicker();
rebuildOrnamentsUI();

// ============================================================================
// Co-op 3D Snow-Clearing Mini-Game + Real-Time Multiplayer Sync
// ============================================================================
const onlineCountEl = document.getElementById('online-count');
const btnSnowMode = document.getElementById('btn-snow-mode');
const snowPlayerNameInput = document.getElementById('snow-player-name');
const btnBrushTreeQuick = document.getElementById('btn-brush-tree-quick');
const snowFullBanner = document.getElementById('snow-full-banner');
let snowFullShown = false;
if (snowFullBanner) {
  snowFullBanner.addEventListener('click', () => {
    snowGame.setSnowMode(true);
  });
}

const snowGame = createSnowClearGame({
  THREE,
  scene,
  camera,
  renderer,
  controls,
  fx,
  christmasTreeObj,
  onOnlineCount: (cnt) => {
    if (onlineCountEl) onlineCountEl.textContent = String(Math.max(1, cnt));
  },
  onRemoteOrnament: (singleItem, fullList) => {
    if (Array.isArray(fullList)) {
      userOrnaments = fullList;
      saveOrnaments(userOrnaments);
      rebuildOrnamentsUI();
    } else if (singleItem) {
      userOrnaments.push(singleItem);
      saveOrnaments(userOrnaments);
      rebuildOrnamentsUI();
    }
  },
});

if (snowPlayerNameInput) {
  snowPlayerNameInput.value = snowGame.getPlayerName();
  snowPlayerNameInput.addEventListener('change', (e) => snowGame.setPlayerName(e.target.value));
  snowPlayerNameInput.addEventListener('blur', (e) => snowGame.setPlayerName(e.target.value));
}
if (btnSnowMode) {
  btnSnowMode.addEventListener('click', () => {
    if (!cardDismissed) return;
    const next = !snowGame.isSnowMode();
    if (next && winterGame?.isPlayMode()) winterGame.setPlayMode(false);
    snowGame.setSnowMode(next);
  });
}

// ============================================================================
// 3D Multiplayer Winter Playground (Avatars, Outfits, Snowball Fight, Sled, Snowmen)
// ============================================================================
const winterGame = createWinterPlayground({
  THREE,
  scene,
  camera,
  renderer,
  controls,
  fx,
  snowGame,
});

const btnPlayMode = document.getElementById('btn-play-mode');
const btnToggleView = document.getElementById('btn-toggle-view');
const btnToggleSled = document.getElementById('btn-toggle-sled');
const btnBuildSnowman = document.getElementById('btn-build-snowman');
const gamePlayerNameInput = document.getElementById('game-player-name');
const outfitCoatSel = document.getElementById('outfit-coat');
const outfitHatSel = document.getElementById('outfit-hat');
const outfitScarfSel = document.getElementById('outfit-scarf');

if (btnPlayMode) {
  btnPlayMode.addEventListener('click', () => {
    btnPlayMode.blur();
    if (!cardDismissed) return;
    winterGame.setPlayMode(!winterGame.isPlayMode());
  });
}
if (btnToggleView) {
  btnToggleView.addEventListener('click', () => {
    btnToggleView.blur();
    winterGame.toggleViewMode();
  });
}
if (btnToggleSled) {
  btnToggleSled.addEventListener('click', () => {
    btnToggleSled.blur();
    winterGame.toggleSled();
  });
}
if (btnBuildSnowman) {
  btnBuildSnowman.addEventListener('click', () => {
    btnBuildSnowman.blur();
    winterGame.buildSnowmanHere();
  });
}
if (gamePlayerNameInput) {
  gamePlayerNameInput.value = snowGame.getPlayerName();
  const syncName = (val) => {
    snowGame.setPlayerName(val);
    if (snowPlayerNameInput) snowPlayerNameInput.value = snowGame.getPlayerName();
    winterGame.refreshLocalBadge();
  };
  gamePlayerNameInput.addEventListener('change', (e) => syncName(e.target.value));
  gamePlayerNameInput.addEventListener('blur', (e) => syncName(e.target.value));
}
const curOutfit = winterGame.getOutfit();
if (outfitCoatSel) {
  outfitCoatSel.value = curOutfit.coat;
  outfitCoatSel.addEventListener('change', (e) => winterGame.setOutfit({ coat: e.target.value }));
}
if (outfitHatSel) {
  outfitHatSel.value = curOutfit.hat;
  outfitHatSel.addEventListener('change', (e) => winterGame.setOutfit({ hat: e.target.value }));
}
if (outfitScarfSel) {
  outfitScarfSel.value = curOutfit.scarf;
  outfitScarfSel.addEventListener('change', (e) => winterGame.setOutfit({ scarf: e.target.value }));
}
document.querySelectorAll('.snow-tool-btn[data-tool]').forEach((btn) => {
  btn.addEventListener('click', () => snowGame.setTool(btn.dataset.tool));
});
if (btnBrushTreeQuick) {
  btnBrushTreeQuick.addEventListener('click', () => {
    snowGame.brushCompanyTree(1.0, true);
  });
}

function hitTestTree(clientX, clientY) {
  if (!christmasTreeObj) return false;
  pointer.x = (clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  return raycaster.intersectObject(christmasTreeObj, true).length > 0;
}

// Raycaster: click card on road to pick up, or click/swipe card in POV to brush snow & open
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDown = false;

function hitTestCard(clientX, clientY) {
  if (cardDismissed || !santaSystem?.cardGroup || !santaSystem.cardGroup.visible) return false;
  pointer.x = (clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  return raycaster.intersectObject(santaSystem.cardGroup, true).length > 0;
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDown = true;
  if (cardOnGround && !pickupTriggered && hitTestCard(e.clientX, e.clientY)) {
    handleCardAction();
    return;
  }
  if (povReady && !snowBrushed && hitTestCard(e.clientX, e.clientY)) {
    handleCardAction();
    return;
  }
  if (experienceStarted && cardDismissed && !snowGame.isSnowMode() && hitTestTree(e.clientX, e.clientY)) {
    openTreeModal();
  }
});

renderer.domElement.addEventListener('pointermove', (e) => {
  if (!pointerDown || !povReady || snowBrushed || brushingNow) return;
  if (hitTestCard(e.clientX, e.clientY)) {
    handleCardAction();
  }
});

renderer.domElement.addEventListener('pointerup', (e) => {
  pointerDown = false;
  if (povReady && snowBrushed && !controls.enabled && hitTestCard(e.clientX, e.clientY)) {
    openGreetingModal();
  }
});

// ============================================================================
// Resize Handler (Half-Res Bloom Maintained)
// ============================================================================
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});

// ============================================================================
// Main 60 FPS Animation Loop
// ============================================================================
let prevTime = performance.now() / 1000;

function animate() {
  requestAnimationFrame(animate);

  const now = performance.now() / 1000;
  const dt = Math.min(Math.max(now - prevTime, 0.001), 0.05);
  prevTime = now;

  if (buildingEnv && typeof buildingEnv.update === 'function') {
    buildingEnv.update(now);
  }
  if (snowGame) {
    snowGame.update(now, dt);
  }
  if (snowFullBanner && fx?.getSnowFullness) {
    if (!cardDismissed) {
      if (snowFullShown) {
        snowFullShown = false;
        snowFullBanner.style.display = 'none';
      }
    } else {
      const fullness = fx.getSnowFullness();
      if (!snowFullShown && fullness >= 0.75) {
        snowFullShown = true;
        snowFullBanner.style.display = 'block';
      } else if (snowFullShown && fullness < 0.58) {
        snowFullShown = false;
        snowFullBanner.style.display = 'none';
      }
    }
  }

  if (!experienceStarted) {
    camera.position.set(Math.sin(now * 0.15) * 2.2, 5.2, 15.5);
    camera.lookAt(HERO_TARGET);
    fx.update(now, dt, null, false);
    if (santaSystem?.cardGroup) santaSystem.cardGroup.visible = false;
  } else {
    const elapsed = now - storyboardStart;
    const state = animator.update({
      t: elapsed,
      dt,
      sleighRig: santaSystem?.sleighRig,
      staffRig: santaSystem?.staffRig,
      cardGroup: santaSystem?.cardGroup,
      cardSnowGroup: santaSystem?.cardSnowGroup,
      camera,
      controls,
      fx,
      audio,
      landed: povReady
    });
    if (cardDismissed && santaSystem?.cardGroup) santaSystem.cardGroup.visible = false;

    if (state && state.onGround && !cardOnGround) {
      cardOnGround = true;
      if (ctaLabel) ctaLabel.textContent = '✉️ Nhặt thiệp lên';
      if (ctaHint) ctaHint.textContent = 'Chạm vào tấm thiệp trên đường hoặc bấm nút để nhặt lên';
      ctaWrap.classList.add('visible');
    }

    if (state && state.povReady && !povReady) {
      povReady = true;
      if (ctaLabel) ctaLabel.textContent = '❄️ Chạm hoặc quẹt để gạt tuyết & mở thiệp';
      if (ctaHint) ctaHint.textContent = 'Quẹt hoặc chạm lên tấm thiệp để gạt tuyết';
      ctaWrap.classList.add('visible');
    }
  }

  // Run Winter Playground AFTER animator so 1st/3rd-person follow camera always takes priority
  if (winterGame) {
    winterGame.update(now, dt);
  }

  renderer.render(scene, camera);
}

animate();
