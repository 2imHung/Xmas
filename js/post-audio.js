// Team 6 — Post-production & Sound Design
// Pastel Pixar bloom pipeline + 100% procedural Web Audio (no external audio files).

/**
 * createPostProcessing(THREE, renderer, scene, camera, EffectComposer, RenderPass, UnrealBloomPass, [OutputPass])
 * Returns { composer, bloomPass, resize(w, h) }.
 * Bloom is computed at half resolution for performance; ACES Filmic tone mapping is
 * applied (via OutputPass when supplied, which is required for correct tone mapping/sRGB with composers).
 */
export function createPostProcessing(THREE, renderer, scene, camera, EffectComposer, RenderPass, UnrealBloomPass, OutputPass) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;

  const size = new THREE.Vector2();
  renderer.getSize(size);
  const pr = Math.min(renderer.getPixelRatio ? renderer.getPixelRatio() : 1, 2);

  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(pr);
  composer.setSize(size.x, size.y);

  composer.addPass(new RenderPass(scene, camera));

  // Soft, dreamy pastel glow: low strength, wide radius, high threshold so only lights/snow sparkle.
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, (size.x * pr) / 2), Math.max(1, (size.y * pr) / 2)),
    0.55, // strength
    0.65, // radius
    0.82  // threshold
  );
  composer.addPass(bloomPass);

  if (OutputPass) composer.addPass(new OutputPass());

  function resize(w, h) {
    composer.setSize(w, h);
    // composer.setSize resizes every pass to full res — force bloom back to half resolution.
    const p = composer._pixelRatio || pr;
    bloomPass.setSize(Math.max(1, (w * p) / 2), Math.max(1, (h * p) / 2));
  }
  resize(size.x, size.y);

  return { composer, bloomPass, resize };
}

/**
 * createSoundEngine() — pure Web Audio API. Browsers require a user gesture: call unlock() on first click/tap.
 */
export function createSoundEngine() {
  let ctx = null;
  let master = null, musicBus = null, sfxBus = null, ambBus = null, reverbSend = null;
  let muted = false;
  let musicTimer = null, musicPlaying = false, nextNoteTime = 0, noteIndex = 0;
  let windNodes = null;
  let noiseBuffer = null;

  const MASTER_VOL = 0.7;

  function ensure() {
    if (ctx) return ctx;
    const AC = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : MASTER_VOL;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3.5; comp.attack.value = 0.005; comp.release.value = 0.2;
    master.connect(comp).connect(ctx.destination);

    // Simple synthetic reverb (decaying noise impulse) for warmth.
    const convolver = ctx.createConvolver();
    convolver.buffer = makeImpulse(2.4, 2.8);
    reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.35;
    reverbSend.connect(convolver).connect(master);

    musicBus = ctx.createGain(); musicBus.gain.value = 0.42;
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.85;
    ambBus = ctx.createGain(); ambBus.gain.value = 0.18;
    for (const b of [musicBus, sfxBus, ambBus]) { b.connect(master); b.connect(reverbSend); }

    noiseBuffer = makeNoise(2);
    return ctx;
  }

  function makeImpulse(seconds, decay) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  function makeNoise(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  const ready = () => ctx && ctx.state !== 'closed' && !muted;
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  // ---------- Instruments ----------

  // Music-box tine: sine fundamental + inharmonic partials with fast attack and bell-like decay.
  function musicBoxNote(freq, t, dur = 1.6, vol = 0.22, dest = musicBus) {
    const partials = [[1, 1], [2.0, 0.35], [3.01, 0.12], [5.4, 0.05]];
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    out.connect(dest);
    for (const [ratio, amp] of partials) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq * ratio;
      g.gain.setValueAtTime(amp, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur / (ratio * 0.8));
      o.connect(g).connect(out);
      o.start(t); o.stop(t + dur + 0.05);
    }
  }

  // Jingle bell: cluster of high inharmonic metallic partials + noise shimmer.
  function bell(t, base = 2400, vol = 0.12) {
    const ratios = [1, 1.47, 2.09, 2.56, 3.2];
    const out = ctx.createGain();
    out.gain.setValueAtTime(vol, t);
    out.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    out.connect(sfxBus);
    for (const r of ratios) {
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = base * r * (0.98 + Math.random() * 0.04);
      const g = ctx.createGain();
      g.gain.value = 0.18 / r;
      o.connect(g).connect(out);
      o.start(t); o.stop(t + 0.4);
    }
    const n = noiseSrc(t, 0.08);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6000;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(vol * 0.6, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    n.connect(hp).connect(ng).connect(sfxBus);
  }

  function noiseSrc(t, dur, loop = false) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuffer;
    s.loop = loop;
    s.start(t, Math.random() * 1.5);
    if (!loop) s.stop(t + dur + 0.05);
    return s;
  }

  // ---------- Music: "We Wish You a Merry Christmas" in G major (music box) ----------
  // [midi note, beats]; 3/4 time. 0 = rest.
  const MELODY = [
    [62, 1],
    [67, 1], [67, 0.5], [69, 0.5], [67, 0.5], [66, 0.5],
    [64, 1], [64, 1], [64, 1],
    [69, 1], [69, 0.5], [71, 0.5], [69, 0.5], [67, 0.5],
    [66, 1], [62, 1], [62, 1],
    [71, 1], [71, 0.5], [72, 0.5], [71, 0.5], [69, 0.5],
    [67, 1], [64, 1], [62, 0.5], [62, 0.5],
    [64, 1], [69, 1], [66, 1],
    [67, 2], [0, 1],
    // second phrase: "Good tidings we bring..."
    [62, 1],
    [67, 1], [67, 1], [67, 1],
    [66, 2], [66, 1],
    [67, 1], [66, 1], [64, 1],
    [62, 2], [69, 1],
    [71, 1], [69, 1], [67, 1],
    [74, 1], [62, 1], [62, 0.5], [62, 0.5],
    [64, 1], [69, 1], [66, 1],
    [67, 2], [0, 1],
  ];
  // Warm arpeggiated bass/chords — one chord per 3-beat bar, cycled to align roughly with melody.
  const CHORDS = [
    [43, 50, 55], [36, 43, 52], [45, 52, 57], [38, 45, 54],
    [47, 54, 59], [36, 43, 52], [38, 45, 54], [43, 50, 55],
  ];
  const BPM = 112;
  const BEAT = 60 / BPM;
  let beatCount = 0;

  function scheduler() {
    if (!musicPlaying || !ctx) return;
    while (nextNoteTime < ctx.currentTime + 0.25) {
      const [note, beats] = MELODY[noteIndex];
      if (note) musicBoxNote(midi(note + 12), nextNoteTime, 1.4 + beats * 0.6, 0.2);
      // Arpeggio on each beat inside this note's duration.
      const steps = Math.max(1, Math.round(beats * 2));
      for (let s = 0; s < steps; s++) {
        const bt = beatCount + s * 0.5;
        if (Number.isInteger(bt)) {
          const chord = CHORDS[Math.floor(bt / 3) % CHORDS.length];
          const tone = chord[bt % 3];
          musicBoxNote(midi(tone + 12), nextNoteTime + s * BEAT * 0.5, 1.8, bt % 3 === 0 ? 0.1 : 0.06);
        }
      }
      beatCount += beats;
      nextNoteTime += beats * BEAT;
      noteIndex = (noteIndex + 1) % MELODY.length;
      if (noteIndex === 0) { beatCount = 0; nextNoteTime += BEAT; }
    }
  }

  function startWind() {
    if (windNodes || !ctx) return;
    const src = noiseSrc(ctx.currentTime, 0, true);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.8;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 320;
    lfo.connect(lfoGain).connect(bp.frequency);
    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.13;
    const lfo2Gain = ctx.createGain(); lfo2Gain.gain.value = 0.35;
    const g = ctx.createGain(); g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(0.6, ctx.currentTime + 3);
    lfo2.connect(lfo2Gain).connect(g.gain);
    src.connect(bp).connect(g).connect(ambBus);
    lfo.start(); lfo2.start();
    windNodes = { src, lfo, lfo2, g };
  }

  function stopWind() {
    if (!windNodes || !ctx) return;
    const { src, lfo, lfo2, g } = windNodes;
    const t = ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0, t + 1);
    src.stop(t + 1.1); lfo.stop(t + 1.1); lfo2.stop(t + 1.1);
    windNodes = null;
  }

  // ---------- Public API ----------
  return {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume();
      return c ? c.state !== 'closed' : false;
    },
    setMuted(v) {
      muted = !!v;
      if (master && ctx) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(muted ? 0 : MASTER_VOL, ctx.currentTime, 0.08);
      }
    },
    isMuted() { return muted; },

    playSleighBells(duration = 1.6) {
      if (!ready()) return;
      const t0 = ctx.currentTime;
      // Shaken jingle rhythm: groups of rapid hits.
      for (let t = 0; t < duration; t += 0.11 + Math.random() * 0.05) {
        bell(t0 + t, 2200 + Math.random() * 900, 0.06 + Math.random() * 0.06);
        if (Math.random() < 0.5) bell(t0 + t + 0.03, 3000 + Math.random() * 800, 0.04);
      }
    },

    playCardDrop() {
      if (!ready()) return;
      const t = ctx.currentTime;
      // Whoosh: filtered noise sweep high→low with swell.
      const n = noiseSrc(t, 0.9);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
      bp.frequency.setValueAtTime(3200, t);
      bp.frequency.exponentialRampToValueAtTime(400, t + 0.85);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      n.connect(bp).connect(g).connect(sfxBus);
      // Sparkly descending glissando.
      [88, 84, 81, 76, 72].forEach((m, i) => musicBoxNote(midi(m), t + i * 0.07, 0.6, 0.06, sfxBus));
    },

    playCardLand() {
      if (!ready()) return;
      const t = ctx.currentTime;
      // Soft thump.
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.18);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      o.connect(g).connect(sfxBus); o.start(t); o.stop(t + 0.3);
      // Magical rising chime (G major arpeggio + sparkle).
      [79, 83, 86, 91, 95].forEach((m, i) => musicBoxNote(midi(m), t + 0.05 + i * 0.06, 1.8, 0.11, sfxBus));
      bell(t + 0.35, 4200, 0.05);
    },

    playCardOpen() {
      if (!ready()) return;
      const t = ctx.currentTime;
      // Paper rustle.
      const n = noiseSrc(t, 0.3);
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
      const ng = ctx.createGain(); ng.gain.setValueAtTime(0.25, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      n.connect(hp).connect(ng).connect(sfxBus);
      // Warm swelling Gmaj9 chord pad (detuned triangles) + music-box sparkle.
      const chord = [55, 59, 62, 66, 69];
      chord.forEach((m) => {
        for (const det of [-6, 6]) {
          const o = ctx.createOscillator(); o.type = 'triangle';
          o.frequency.value = midi(m + 12); o.detune.value = det;
          const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.045, t + 0.35);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
          o.connect(lp).connect(g).connect(sfxBus);
          o.start(t); o.stop(t + 2.7);
        }
      });
      [79, 83, 86, 90, 91].forEach((m, i) => musicBoxNote(midi(m + 12), t + 0.15 + i * 0.09, 1.5, 0.07, sfxBus));
    },

    playFireworkPop(intensity = 1) {
      if (!ready()) return;
      const t = ctx.currentTime;
      const v = Math.min(1.5, Math.max(0.2, intensity));
      // Launch whistle.
      const w = ctx.createOscillator(); w.type = 'sine';
      w.frequency.setValueAtTime(900, t); w.frequency.exponentialRampToValueAtTime(2600, t + 0.35);
      const wg = ctx.createGain(); wg.gain.setValueAtTime(0.0001, t);
      wg.gain.exponentialRampToValueAtTime(0.05 * v, t + 0.05); wg.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      w.connect(wg).connect(sfxBus); w.start(t); w.stop(t + 0.4);
      // Pop/boom.
      const tb = t + 0.38;
      const n = noiseSrc(tb, 0.6);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.setValueAtTime(5000, tb); lp.frequency.exponentialRampToValueAtTime(300, tb + 0.5);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.7 * v, tb); g.gain.exponentialRampToValueAtTime(0.0001, tb + 0.6);
      n.connect(lp).connect(g).connect(sfxBus);
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(140, tb); o.frequency.exponentialRampToValueAtTime(40, tb + 0.3);
      const og = ctx.createGain(); og.gain.setValueAtTime(0.5 * v, tb); og.gain.exponentialRampToValueAtTime(0.0001, tb + 0.35);
      o.connect(og).connect(sfxBus); o.start(tb); o.stop(tb + 0.4);
      // Crackle tail.
      for (let i = 0; i < 14; i++) {
        const ct = tb + 0.15 + Math.random() * 0.9;
        const c = noiseSrc(ct, 0.02);
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000 + Math.random() * 4000;
        const cg = ctx.createGain(); cg.gain.setValueAtTime(0.18 * v * Math.random(), ct); cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.02);
        c.connect(hp).connect(cg).connect(sfxBus);
      }
    },

    startMusic() {
      if (!ensure() || musicPlaying) return;
      if (ctx.state === 'suspended') ctx.resume();
      musicPlaying = true;
      noteIndex = 0; beatCount = 0;
      nextNoteTime = ctx.currentTime + 0.1;
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setValueAtTime(0.0001, ctx.currentTime);
      musicBus.gain.exponentialRampToValueAtTime(0.42, ctx.currentTime + 1.5);
      scheduler();
      musicTimer = setInterval(scheduler, 50);
      startWind();
    },

    stopMusic() {
      musicPlaying = false;
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
      if (ctx && musicBus) {
        const t = ctx.currentTime;
        musicBus.gain.cancelScheduledValues(t);
        musicBus.gain.setValueAtTime(musicBus.gain.value, t);
        musicBus.gain.linearRampToValueAtTime(0, t + 0.8);
        musicBus.gain.setValueAtTime(0.42, t + 2.5); // restore for future notes / SFX bus unaffected
      }
      stopWind();
    },
  };
}
