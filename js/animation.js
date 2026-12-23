// Team 4: Lead Animator — Pixar-style character acting, wait-on-road pickup, POV brush-snow & cinematic camera
// Exports: createAnimator(THREE)

const DROP_TIME = 2.4;
const PHASE1_END = 2.8;
const GROUND_LAND_TIME = 7.8;
const STAFF_WALK_DURATION = 1.0;
const POV_LIFT_DURATION = 1.5;
const PICKUP_TOTAL_DURATION = STAFF_WALK_DURATION + POV_LIFT_DURATION;
const BRUSH_DURATION = 0.75;

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutCubic(t) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createAnimator(THREE) {
  const CARD_START = new THREE.Vector3(0.2, 25.4, -3.4);
  const CARD_GROUND = new THREE.Vector3(0.05, 0.28, 3.65);
  const CARD_POV = new THREE.Vector3(0.05, 1.52, 4.45);

  const GROUND_CAM_POS = new THREE.Vector3(1.15, 1.95, 6.65);
  const GROUND_LOOK = new THREE.Vector3(0.05, 0.30, 3.65);

  const POV_CAM_POS = new THREE.Vector3(0.05, 1.68, 6.25);
  const POV_LOOK = new THREE.Vector3(0.05, 1.48, 4.45);

  // Reusable scratch vectors (zero per-frame GC)
  const _camGoal = new THREE.Vector3();
  const _lookGoal = new THREE.Vector3();
  const _smoothLook = new THREE.Vector3(0, 26, -4);
  const _cardPos = new THREE.Vector3();
  const _cardRot = new THREE.Euler();

  let cameraInitialized = false;
  let bellsPlayed = false;
  let dropPlayed = false;
  let landPlayed = false;

  // Interactive two-step pickup state
  let pickupTriggered = false;
  let pickupElapsed = 0;
  let povReadyNotified = false;

  // Brush-snow state
  let brushActive = false;
  let brushDone = false;
  let brushProgress = 0;
  let brushCallback = null;
  let snowBaseCache = null;

  function cacheSnowChildren(cardSnowGroup) {
    if (!cardSnowGroup || snowBaseCache) return;
    snowBaseCache = cardSnowGroup.children.map((child, idx) => ({
      child,
      pos: child.position.clone(),
      rot: child.rotation.clone(),
      scale: child.scale.clone(),
      dirX: 0.75 + (idx % 4) * 0.28,
      dirY: -0.25 - (idx % 3) * 0.22,
      dirZ: 0.15 + ((idx * 7) % 5) * 0.08,
      delay: (idx / Math.max(1, cardSnowGroup.children.length)) * 0.28
    }));
  }

  function restoreSnowChildren(cardSnowGroup) {
    if (!cardSnowGroup || !snowBaseCache) return;
    for (let i = 0; i < snowBaseCache.length; i++) {
      const item = snowBaseCache[i];
      item.child.position.copy(item.pos);
      item.child.rotation.copy(item.rot);
      item.child.scale.copy(item.scale);
    }
    cardSnowGroup.visible = false;
  }

  function triggerPickup() {
    if (!pickupTriggered) {
      pickupTriggered = true;
      pickupElapsed = 0;
    }
  }

  function brushSnow(onDone) {
    if (brushDone) {
      if (typeof onDone === 'function') onDone();
      return;
    }
    if (!brushActive) {
      brushActive = true;
      brushProgress = 0;
      brushCallback = typeof onDone === 'function' ? onDone : null;
    } else if (typeof onDone === 'function' && !brushCallback) {
      brushCallback = onDone;
    }
  }

  function reset(cardSnowGroup) {
    cameraInitialized = false;
    bellsPlayed = false;
    dropPlayed = false;
    landPlayed = false;
    pickupTriggered = false;
    pickupElapsed = 0;
    povReadyNotified = false;
    brushActive = false;
    brushDone = false;
    brushProgress = 0;
    brushCallback = null;
    if (cardSnowGroup) restoreSnowChildren(cardSnowGroup);
  }

  function animateSanta(santa, t) {
    if (!santa) return;

    const torso = santa.torso || santa.root || santa.group;
    const head = santa.head;
    const rightArm = santa.rightArm;
    const leftArm = santa.leftArm;

    const pLookDown = smoothstep(0.2, 1.4, t) * (1 - smoothstep(1.75, 2.05, t));
    const pReach = smoothstep(1.8, 2.32, t) * (1 - smoothstep(2.38, 2.62, t));
    const pToss = smoothstep(2.36, 2.58, t) * (1 - smoothstep(2.72, 3.05, t));
    const pWave = smoothstep(2.6, 3.1, t);

    if (torso && torso.rotation) {
      const idleBreath = Math.sin(t * 2.6) * 0.03;
      torso.rotation.z =
        idleBreath - 0.06 * pLookDown + 0.26 * pReach - 0.18 * pToss + Math.sin(t * 3.1) * 0.05 * pWave;
      torso.rotation.y = -0.26 * pReach + 0.16 * pToss + 0.12 * pWave;
      torso.rotation.x = Math.cos(t * 2.2) * 0.025 + 0.08 * pReach;
    }

    if (head && head.rotation) {
      const nod = Math.sin(t * 4.2) * 0.045;
      head.rotation.z = -0.18 * pLookDown + 0.1 * pReach - 0.24 * pToss + (-0.08 + nod) * pWave;
      head.rotation.y =
        0.24 * pLookDown - 0.34 * pReach + 0.26 * pToss + (0.32 + Math.sin(t * 2.4) * 0.06) * pWave;
      head.rotation.x = 0.05 * pLookDown - 0.06 * pReach + Math.cos(t * 3.6) * 0.03 * pWave;
    }

    if (rightArm && rightArm.rotation) {
      const waveZ = -0.22 + Math.sin(t * 7.6) * 0.42;
      const waveX = 0.22 + Math.cos(t * 3.8) * 0.14;
      rightArm.rotation.z =
        -0.15 * (1 - pReach - pToss - pWave) + 0.88 * pReach - 0.58 * pToss + waveZ * pWave;
      rightArm.rotation.x = 0.08 * pLookDown - 0.46 * pReach + 0.36 * pToss + waveX * pWave;
      rightArm.rotation.y = -0.32 * pReach + 0.22 * pToss + 0.12 * pWave;
    }

    if (leftArm && leftArm.rotation) {
      leftArm.rotation.z = Math.sin(t * 5.2) * 0.06 - 0.08 * pToss;
      leftArm.rotation.x = Math.cos(t * 3.4) * 0.04;
    }
  }

  function animateLeg(leg, phase, isFront) {
    if (!leg) return;
    const hipObj = leg.hip || leg;
    const kneeObj = leg.knee || (leg.userData && leg.userData.knee) || null;

    if (hipObj && hipObj.rotation) {
      hipObj.rotation.z = Math.sin(phase) * (isFront ? 0.82 : 0.76) + (isFront ? 0.16 : -0.14);
    }
    if (kneeObj && kneeObj.rotation) {
      kneeObj.rotation.z = isFront
        ? -Math.max(0, Math.cos(phase)) * 1.12
        : Math.max(0, -Math.cos(phase)) * 0.86;
    }
  }

  function animateReindeer(reindeerList, t) {
    if (!Array.isArray(reindeerList)) return;

    for (let i = 0; i < reindeerList.length; i++) {
      const r = reindeerList[i];
      if (!r) continue;

      const offset = typeof r.phaseOffset === 'number' ? r.phaseOffset : i * 0.65;
      const phase = t * 7.2 + offset;
      const s = Math.sin(phase);
      const c = Math.cos(phase);

      const body = r.bodyPivot || r.root || r.deer;
      if (body) {
        if (r.bodyPivot) {
          r.bodyPivot.position.y = s * 0.16;
          r.bodyPivot.rotation.z = c * 0.15;
        } else if (body.rotation) {
          body.rotation.z = c * 0.12;
        }
      }

      const headOrNeck = r.neckPivot || r.head;
      if (headOrNeck && headOrNeck.rotation) {
        headOrNeck.rotation.z = -c * 0.16 - 0.04 + Math.sin(t * 3.2 + offset) * 0.04;
        headOrNeck.rotation.y = Math.sin(t * 1.9 + offset) * 0.08;
      }

      const earWiggle = Math.sin(t * 8.5 + offset * 2.1) * 0.14 + Math.sin(t * 3.1 + i) * 0.05;
      if (r.leftEar && r.leftEar.rotation) r.leftEar.rotation.z = 0.35 + earWiggle;
      if (r.rightEar && r.rightEar.rotation) r.rightEar.rotation.z = 0.35 - earWiggle;

      const legs = r.legs;
      if (Array.isArray(legs)) {
        animateLeg(legs[0], phase + 0.15, true);
        animateLeg(legs[1], phase + 0.55, true);
        animateLeg(legs[2], phase + Math.PI + 0.1, false);
        animateLeg(legs[3], phase + Math.PI + 0.5, false);
      } else if (legs) {
        animateLeg(legs.fl, phase + 0.15, true);
        animateLeg(legs.fr, phase + 0.55, true);
        animateLeg(legs.bl, phase + Math.PI + 0.1, false);
        animateLeg(legs.br, phase + Math.PI + 0.5, false);
      }

      if (r.rudolphLight) {
        r.rudolphLight.intensity = 3.2 + Math.sin(t * 5.0) * 0.7;
      }
    }
  }

  function animateStaff(staffRig, t) {
    if (!staffRig || !staffRig.root) return;

    const root = staffRig.root;
    const head = staffRig.head;
    const rightArm = staffRig.rightArm;
    const leftArm = staffRig.leftArm;

    if (!pickupTriggered) {
      // Standing near Target Media porch, watching card fall and rest on the porch terrace
      root.visible = true;
      root.position.set(1.35, 0.16, 4.85);
      root.rotation.set(0, -0.55, 0);

      const watchP = smoothstep(DROP_TIME, GROUND_LAND_TIME, t);
      if (head && head.rotation) {
        head.rotation.x = lerp(-0.55, 0.28, watchP);
        head.rotation.y = lerp(-0.2, -0.35, watchP);
      }
      if (rightArm && rightArm.rotation) {
        rightArm.rotation.x = Math.sin(t * 2.2) * 0.06;
        rightArm.rotation.z = -0.1;
      }
      if (leftArm && leftArm.rotation) {
        leftArm.rotation.x = -Math.sin(t * 2.2) * 0.05;
        leftArm.rotation.z = 0.1;
      }
    } else if (pickupElapsed < STAFF_WALK_DURATION) {
      // User clicked pickup: Staff turns toward card on porch, walks closer & leans down
      root.visible = true;
      const pWalk = easeInOutCubic(pickupElapsed / STAFF_WALK_DURATION);
      const stepBob = Math.abs(Math.sin(pWalk * Math.PI * 3.0)) * 0.07 * (1 - pWalk * 0.5);

      root.position.set(lerp(1.35, 0.58, pWalk), lerp(0.16, 0.24, pWalk) + stepBob, lerp(4.85, 4.15, pWalk));
      root.rotation.y = lerp(-0.55, -0.78, pWalk);
      root.rotation.x = smoothstep(0.45, 1.0, pWalk) * 0.34;

      if (head && head.rotation) {
        head.rotation.x = lerp(0.28, 0.54, pWalk);
        head.rotation.y = -0.15;
      }
      if (rightArm && rightArm.rotation) {
        rightArm.rotation.x = lerp(0.0, -0.95, smoothstep(0.35, 1.0, pWalk));
        rightArm.rotation.z = -0.12;
      }
      if (leftArm && leftArm.rotation) {
        leftArm.rotation.x = lerp(0.0, -0.35, pWalk);
        leftArm.rotation.z = 0.14;
      }
    } else {
      // POV lift: smoothly hide staff once camera enters First-Person POV
      const pLift = clamp01((pickupElapsed - STAFF_WALK_DURATION) / POV_LIFT_DURATION);
      root.visible = pLift < 0.4;
      if (root.visible) {
        root.rotation.x = lerp(0.34, 0.05, pLift / 0.4);
      }
    }
  }

  function updateCardSnow(cardSnowGroup, t, safeDt) {
    if (!cardSnowGroup) return;
    cacheSnowChildren(cardSnowGroup);

    if (t < GROUND_LAND_TIME) {
      cardSnowGroup.visible = false;
      return;
    }

    if (brushDone) {
      cardSnowGroup.visible = false;
      return;
    }

    if (brushActive) {
      cardSnowGroup.visible = true;
      brushProgress = Math.min(1, brushProgress + safeDt / BRUSH_DURATION);

      if (snowBaseCache) {
        for (let i = 0; i < snowBaseCache.length; i++) {
          const item = snowBaseCache[i];
          const localP = clamp01((brushProgress - item.delay) / (1 - item.delay));
          const easeP = easeOutCubic(localP);
          item.child.position.set(
            item.pos.x + item.dirX * easeP,
            item.pos.y + item.dirY * easeP,
            item.pos.z + item.dirZ * easeP
          );
          item.child.rotation.z = item.rot.z + easeP * 4.5;
          const sc = Math.max(0.001, 1 - easeP);
          item.child.scale.set(item.scale.x * sc, item.scale.y * sc, item.scale.z * sc);
        }
      }

      if (brushProgress >= 1) {
        brushActive = false;
        brushDone = true;
        cardSnowGroup.visible = false;
        const cb = brushCallback;
        brushCallback = null;
        if (cb) cb();
      }
      return;
    }

    // Progressively settle flakes one by one while resting on the dark road
    cardSnowGroup.visible = true;
    const elapsedOnGround = Math.max(0, t - GROUND_LAND_TIME);
    if (snowBaseCache) {
      const count = snowBaseCache.length;
      for (let i = 0; i < count; i++) {
        const item = snowBaseCache[i];
        const startDelay = (i / Math.max(1, count)) * 3.6;
        const flkP = easeOutCubic(clamp01((elapsedOnGround - startDelay) / 0.45));
        item.child.position.set(item.pos.x, item.pos.y, item.pos.z + (1 - flkP) * 0.25);
        item.child.scale.set(item.scale.x * flkP, item.scale.y * flkP, item.scale.z * flkP);
      }
    }
  }

  function update({
    t = 0,
    dt = 0.016,
    sleighRig,
    staffRig,
    cardGroup,
    cardSnowGroup,
    camera,
    controls,
    fx,
    audio,
    landed = false
  } = {}) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.05);

    if (t < 0.08 && (dropPlayed || landPlayed || pickupTriggered || povReadyNotified || brushDone)) {
      reset(cardSnowGroup);
    }

    if (pickupTriggered) {
      pickupElapsed += safeDt;
    }

    // 1. Sleigh flight trajectory & character acting
    const sleighX = -21.6 + t * 9.0;
    const climbOut = Math.pow(Math.max(0, t - 2.6), 1.3) * 0.75;
    const sleighY = 26.0 + Math.sin(t * 1.65) * 0.55 + climbOut;
    const sleighZ = -3.8 + Math.cos(t * 0.65) * 0.9 - Math.max(0, t - 2.8) * 0.45;

    if (sleighRig) {
      const sleighRoot = sleighRig.parent && sleighRig.parent.isGroup ? sleighRig.parent : sleighRig;
      sleighRoot.position.set(sleighX, sleighY, sleighZ);

      sleighRig.rotation.z = Math.sin(t * 2.5) * 0.06 + Math.min(0.18, Math.max(0, t - 2.8) * 0.03);
      sleighRig.rotation.x = Math.cos(t * 1.8) * 0.04;

      if (sleighRig.lanternLight) {
        sleighRig.lanternLight.intensity = 2.5 + Math.sin(t * 6.5) * 0.3;
      }

      animateSanta(sleighRig.santa, t);
      animateReindeer(sleighRig.reindeer, t);
    }

    animateStaff(staffRig, t);

    // Audio cues
    if (!bellsPlayed && t >= 0.25) {
      bellsPlayed = true;
      audio?.playSleighBells?.();
    }
    if (!dropPlayed && t >= DROP_TIME) {
      dropPlayed = true;
      audio?.playCardDrop?.();
    }

    // 2. Card flight -> rests on road waiting for user -> interactive POV pickup
    const onGround = t >= GROUND_LAND_TIME;
    const isPovReady = landed || (pickupTriggered && pickupElapsed >= PICKUP_TOTAL_DURATION);
    let emitTrail = false;
    let justLanded = false;
    let justPovReady = false;
    let phase = 1;

    // Dynamically rest the falling card on top of the real current snow layer at the porch
    if (fx && typeof fx.sampleSnowHeightAt === 'function') {
      const snowTopY = fx.sampleSnowHeightAt(CARD_GROUND.x, CARD_GROUND.z);
      CARD_GROUND.y = Math.max(0.28, snowTopY + 0.045);
    }

    if (t < DROP_TIME && !isPovReady) {
      phase = 1;
      // Show the card briefly inside Santa's hand during reach/toss (1.9s -> 2.4s)
      if (cardGroup) cardGroup.visible = t >= 1.9;
      _cardPos.set(sleighX - 0.15, sleighY + 0.35, sleighZ + 0.45);
      _cardRot.set(0.25, Math.sin(t * 2.0) * 0.18, -0.18);
    } else if (!onGround && !isPovReady) {
      // Phase 2: Fluttering descent to the dark road
      phase = 2;
      if (cardGroup) cardGroup.visible = true;
      emitTrail = true;

      const p = clamp01((t - DROP_TIME) / (GROUND_LAND_TIME - DROP_TIME));
      const easeP = easeInOutCubic(p);
      const flutterEnv = Math.sin(p * Math.PI);
      const tossArc = Math.sin(clamp01(p / 0.14) * Math.PI) * 1.15 * (1 - p);

      _cardPos.set(
        lerp(CARD_START.x, CARD_GROUND.x, easeP) + Math.sin(p * Math.PI * 3.0) * 1.95 * flutterEnv,
        lerp(CARD_START.y, CARD_GROUND.y, easeP) + tossArc,
        lerp(CARD_START.z, CARD_GROUND.z, easeP) + Math.cos(p * Math.PI * 2.0) * 1.25 * flutterEnv
      );

      const landSettle = smoothstep(0.75, 1.0, p);
      _cardRot.set(
        lerp(Math.sin(p * Math.PI * 4.0) * 0.45 * flutterEnv, -Math.PI / 2, landSettle),
        lerp(p * Math.PI * 2.0, 0, landSettle),
        Math.cos(p * Math.PI * 3.0) * 0.34 * flutterEnv * (1 - landSettle)
      );
    } else if (!pickupTriggered && !isPovReady) {
      // Phase 3a: Resting cleanly on top of the dark road, waiting for user to click pickup
      phase = 3;
      if (cardGroup) cardGroup.visible = true;
      if (!landPlayed) {
        landPlayed = true;
        justLanded = true;
        audio?.playCardLand?.();
      }
      _cardPos.copy(CARD_GROUND);
      _cardRot.set(-Math.PI / 2, 0, 0);
    } else if (!isPovReady) {
      // Phase 3b: Staff approaches, then lifts card smoothly into First-Person POV
      phase = 4;
      if (cardGroup) cardGroup.visible = true;
      if (pickupElapsed < STAFF_WALK_DURATION) {
        _cardPos.copy(CARD_GROUND);
        _cardRot.set(-Math.PI / 2, 0, 0);
      } else {
        const pLift = easeInOutCubic((pickupElapsed - STAFF_WALK_DURATION) / POV_LIFT_DURATION);
        _cardPos.set(
          lerp(CARD_GROUND.x, CARD_POV.x, pLift),
          lerp(CARD_GROUND.y, CARD_POV.y, pLift) + Math.sin(pLift * Math.PI) * 0.16,
          lerp(CARD_GROUND.z, CARD_POV.z, pLift)
        );
        _cardRot.set(lerp(-Math.PI / 2, -0.09, pLift), Math.sin(pLift * Math.PI) * 0.12, 0);
      }
    } else {
      // Phase 5: POV Ready — held cleanly in front of POV camera with gentle hand-held sway
      phase = 5;
      if (cardGroup) cardGroup.visible = true;
      if (!povReadyNotified) {
        povReadyNotified = true;
        justPovReady = true;
      }
      const holdT = Math.max(0, pickupElapsed - PICKUP_TOTAL_DURATION);
      _cardPos.set(
        CARD_POV.x + Math.sin(holdT * 1.1) * 0.012,
        CARD_POV.y + Math.sin(holdT * 1.9) * 0.018,
        CARD_POV.z
      );
      _cardRot.set(
        -0.09 + Math.sin(holdT * 1.3) * 0.018,
        Math.sin(holdT * 0.9) * 0.035,
        Math.cos(holdT * 1.1) * 0.015
      );
    }

    if (cardGroup) {
      cardGroup.position.copy(_cardPos);
      cardGroup.rotation.copy(_cardRot);
    }

    updateCardSnow(cardSnowGroup, t, safeDt);

    // 3. Cinematic Camera (delta-time-independent exponential smoothing, NO auto-zoom out!)
    if (camera) {
      const camAlpha = 1 - Math.exp(-7.2 * safeDt);
      const lookAlpha = 1 - Math.exp(-8.8 * safeDt);

      if (t < PHASE1_END && !isPovReady) {
        const p1 = easeInOutCubic(t / PHASE1_END);
        _camGoal.set(lerp(-14.5, 1.8, p1), lerp(27.8, 26.5, p1), lerp(13.8, 11.0, p1));
        _lookGoal.set(lerp(sleighX + 2.4, sleighX + 0.6, p1), sleighY - 0.15, sleighZ);

        if (!cameraInitialized) {
          cameraInitialized = true;
          camera.position.copy(_camGoal);
          _smoothLook.copy(_lookGoal);
        } else {
          camera.position.lerp(_camGoal, camAlpha);
          _smoothLook.lerp(_lookGoal, lookAlpha);
        }
        camera.lookAt(_smoothLook);
      } else if (!onGround && !isPovReady) {
        const p2 = clamp01((t - PHASE1_END) / (GROUND_LAND_TIME - PHASE1_END));
        const easeP2 = easeInOutCubic(p2);

        _camGoal.set(
          _cardPos.x + lerp(1.5, 1.1, easeP2),
          Math.max(1.92, _cardPos.y + lerp(1.2, 1.67, easeP2)),
          _cardPos.z + lerp(6.8, 3.0, easeP2)
        );
        _lookGoal.copy(_cardPos);

        camera.position.lerp(_camGoal, camAlpha);
        _smoothLook.lerp(_lookGoal, lookAlpha);
        camera.lookAt(_smoothLook);
      } else if (!pickupTriggered && !isPovReady) {
        // Card resting on road: hold clean view on road card (unless user orbits with controls)
        if (controls && controls.enabled) {
          controls.update?.();
        } else {
          camera.position.lerp(GROUND_CAM_POS, camAlpha);
          _smoothLook.lerp(GROUND_LOOK, lookAlpha);
          camera.lookAt(_smoothLook);
        }
      } else if (!isPovReady) {
        // Pickup transition into First-Person POV
        if (pickupElapsed < STAFF_WALK_DURATION) {
          camera.position.lerp(GROUND_CAM_POS, camAlpha);
          _smoothLook.lerp(GROUND_LOOK, lookAlpha);
          camera.lookAt(_smoothLook);
        } else {
          const pPov = easeInOutCubic((pickupElapsed - STAFF_WALK_DURATION) / POV_LIFT_DURATION);
          _camGoal.set(
            lerp(GROUND_CAM_POS.x, POV_CAM_POS.x, pPov),
            lerp(GROUND_CAM_POS.y, POV_CAM_POS.y, pPov),
            lerp(GROUND_CAM_POS.z, POV_CAM_POS.z, pPov)
          );
          _lookGoal.set(
            lerp(GROUND_LOOK.x, POV_LOOK.x, pPov),
            lerp(GROUND_LOOK.y, POV_LOOK.y, pPov),
            lerp(GROUND_LOOK.z, POV_LOOK.z, pPov)
          );

          camera.position.lerp(_camGoal, camAlpha);
          _smoothLook.lerp(_lookGoal, lookAlpha);
          camera.lookAt(_smoothLook);
        }
      } else {
        // POV Ready: Stay right where we are (never auto-zoom out!)
        if (controls && controls.enabled) {
          controls.update?.();
        } else {
          camera.position.lerp(POV_CAM_POS, camAlpha);
          _smoothLook.lerp(POV_LOOK, lookAlpha);
          camera.lookAt(_smoothLook);
        }
      }
    }

    // 4. Optional FX update hook
    if (fx && typeof fx.update === 'function') {
      fx.update(t, safeDt, _cardPos, emitTrail);
    }

    return {
      phase,
      cardPos: _cardPos,
      cardRot: _cardRot,
      emitTrail,
      onGround,
      landed: onGround,
      justLanded,
      pickupTriggered,
      justPovReady,
      povReady: isPovReady,
      snowBrushed: brushDone
    };
  }

  return {
    update,
    reset,
    triggerPickup,
    brushSnow
  };
}
