/* ==========================================================================
   The Hidden Constellation – Escape Room Puzzle (Level 1)
   Vanilla JS – Independent star coordinates, drag sunset, constellation logic
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Configuration & Level 2 Integration Hook
     ------------------------------------------------------------------------ */

  /**
   * Trage hier später die URL oder den relativen Pfad zu Level 2 ein
   * (z. B. "../level-2/index.html" oder "https://dein-name.github.io/escape-level-2/").
   * Bleibt der Wert leer, erscheint ein eleganter Platzhalter-Hinweis.
   */
  const LEVEL_CONFIG = {
    nextLevelUrl: 'level2/index.html',
    sunStartY: 33.7,       // % in 16:9 scene coordinates (matches original sky)
    sunEndY: 64.5,         // % where sun has completely set behind the mountains
    sunCompleteThreshold: 0.88,
    sunReleaseSnapThreshold: 0.74,
    svgWidth: 1600,
    svgHeight: 900,
  };

  const HINTS = {
    day: '„Manchmal muss man das Licht verschwinden lassen, um die Wahrheit zu erkennen.“',
    night: '„Einige Sterne erzählen gemeinsam eine Geschichte. Kannst du erkennen, welche zu dir gehören?“',
  };

  /* ------------------------------------------------------------------------
     2. Star Field & Capricorn Solution (defined purely in JS, image-independent)
     Coordinates are percentages (x: 0..100, y: 0..100) within the 16:9 scene.
     ------------------------------------------------------------------------ */

  const STARS = [
    // --- Capricorn (Steinbock) – 8 Constellation Stars ---
    // Positioned cleanly below the hint banner & above the central mountain peaks
    { id: 'cap-1', x: 54.6, y: 14.0, size: 'lg', tint: 'blue',   flare: 28, threshold: 0.44 },
    { id: 'cap-2', x: 54.6, y: 19.2, size: 'md', tint: 'blue',   flare: 18, threshold: 0.48 },
    { id: 'cap-3', x: 49.6, y: 31.2, size: 'md', tint: 'warm',   flare: 0,  threshold: 0.54 },
    { id: 'cap-4', x: 45.0, y: 36.0, size: 'md', tint: 'blue',   flare: 0,  threshold: 0.58 },
    { id: 'cap-5', x: 43.3, y: 40.8, size: 'lg', tint: 'blue',   flare: 24, threshold: 0.46 },
    { id: 'cap-6', x: 46.7, y: 40.6, size: 'sm', tint: 'warm',   flare: 0,  threshold: 0.64 },
    { id: 'cap-7', x: 51.8, y: 40.1, size: 'md', tint: 'blue',   flare: 0,  threshold: 0.56 },
    { id: 'cap-8', x: 57.8, y: 35.4, size: 'lg', tint: 'blue',   flare: 24, threshold: 0.47 },

    // --- Distraction Stars (Ablenkungssterne) – clear of clouds & mountain peaks ---
    { id: 'dec-01', x: 18.4, y: 11.2, size: 'md', tint: 'blue',   flare: 18, threshold: 0.50 },
    { id: 'dec-02', x: 25.2, y: 16.4, size: 'sm', tint: 'violet', flare: 0,  threshold: 0.62 },
    { id: 'dec-03', x: 31.8, y: 12.6, size: 'md', tint: 'warm',   flare: 0,  threshold: 0.55 },
    { id: 'dec-04', x: 35.6, y: 21.0, size: 'lg', tint: 'blue',   flare: 22, threshold: 0.48 },
    { id: 'dec-05', x: 39.2, y: 14.4, size: 'sm', tint: 'blue',   flare: 0,  threshold: 0.66 },
    { id: 'dec-06', x: 46.0, y: 14.6, size: 'lg', tint: 'warm',   flare: 24, threshold: 0.45 },
    { id: 'dec-07', x: 41.6, y: 24.8, size: 'md', tint: 'violet', flare: 0,  threshold: 0.58 },
    { id: 'dec-08', x: 34.4, y: 32.6, size: 'md', tint: 'blue',   flare: 16, threshold: 0.52 },
    { id: 'dec-09', x: 38.4, y: 35.0, size: 'sm', tint: 'violet', flare: 0,  threshold: 0.65 },
    { id: 'dec-10', x: 28.6, y: 22.0, size: 'sm', tint: 'violet', flare: 0,  threshold: 0.61 },
    { id: 'dec-11', x: 47.4, y: 22.4, size: 'sm', tint: 'blue',   flare: 0,  threshold: 0.63 },
    { id: 'dec-12', x: 51.0, y: 46.8, size: 'sm', tint: 'warm',   flare: 0,  threshold: 0.68 },
    { id: 'dec-13', x: 61.8, y: 14.8, size: 'md', tint: 'blue',   flare: 0,  threshold: 0.54 },
    { id: 'dec-14', x: 64.4, y: 22.4, size: 'lg', tint: 'blue',   flare: 22, threshold: 0.49 },
    { id: 'dec-15', x: 60.2, y: 26.8, size: 'sm', tint: 'warm',   flare: 0,  threshold: 0.64 },
    { id: 'dec-16', x: 69.2, y: 14.8, size: 'lg', tint: 'blue',   flare: 24, threshold: 0.46 },
    { id: 'dec-17', x: 74.6, y: 18.8, size: 'md', tint: 'warm',   flare: 0,  threshold: 0.57 },
    { id: 'dec-18', x: 63.6, y: 32.0, size: 'sm', tint: 'blue',   flare: 0,  threshold: 0.66 },
    { id: 'dec-19', x: 55.4, y: 44.2, size: 'sm', tint: 'blue',   flare: 0,  threshold: 0.67 },
    { id: 'dec-20', x: 72.4, y: 28.2, size: 'md', tint: 'blue',   flare: 18, threshold: 0.53 },
    { id: 'dec-21', x: 81.2, y: 12.6, size: 'md', tint: 'blue',   flare: 0,  threshold: 0.55 },
    { id: 'dec-22', x: 92.2, y: 23.4, size: 'lg', tint: 'warm',   flare: 22, threshold: 0.50 },
    { id: 'dec-23', x: 21.4, y: 37.2, size: 'sm', tint: 'blue',   flare: 0,  threshold: 0.65 },
    { id: 'dec-24', x: 79.4, y: 38.0, size: 'sm', tint: 'warm',   flare: 0,  threshold: 0.64 },
  ];

  const STAR_MAP = new Map(STARS.map((s) => [s.id, s]));

  /**
   * Fest hinterlegte Lösung für das Sternzeichen Steinbock (Capricorn):
   * Prüft sowohl die exakten Stern-IDs als auch ihre korrekte sequenzielle Verbindung.
   *
   * Reihenfolge des Sternbilds:
   * cap-1 (Hornspitze) -> cap-2 (oberer Scheitel) -> cap-3 -> cap-4 ->
   * cap-5 (untere linke Spitze) -> cap-6 -> cap-7 -> cap-8 (untere rechte Spitze) -> cap-2 (Schluss des Dreiecks)
   */
  const CAPRICORN_SOLUTION = {
    starIds: new Set(['cap-1', 'cap-2', 'cap-3', 'cap-4', 'cap-5', 'cap-6', 'cap-7', 'cap-8']),
    canonicalSequence: [
      'cap-1',
      'cap-2',
      'cap-3',
      'cap-4',
      'cap-5',
      'cap-6',
      'cap-7',
      'cap-8',
      'cap-2',
    ],
    acceptedNames: new Set(['steinbock', 'capricorn', 'capricornus', 'der steinbock']),
  };

  function makeEdgeKey(idA, idB) {
    return idA < idB ? `${idA}__${idB}` : `${idB}__${idA}`;
  }

  // Required ordered edges derived directly from canonicalSequence
  const REQUIRED_EDGES = new Set();
  for (let i = 0; i < CAPRICORN_SOLUTION.canonicalSequence.length - 1; i++) {
    REQUIRED_EDGES.add(
      makeEdgeKey(
        CAPRICORN_SOLUTION.canonicalSequence[i],
        CAPRICORN_SOLUTION.canonicalSequence[i + 1]
      )
    );
  }

  /* ------------------------------------------------------------------------
     3. Gentle Web Audio Synthesizer (Zero External Files, Subtle & Muteable)
     ------------------------------------------------------------------------ */

  const SoundEngine = (() => {
    let ctx = null;
    let enabled = true;

    function ensureContext() {
      if (!enabled) return null;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) ctx = new AudioCtx();
      }
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function playTone(freq, duration = 0.45, gainPeak = 0.06, type = 'sine', delay = 0) {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    }

    // Pentatonic celestial notes for star selection
    const starScale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

    return {
      isEnabled: () => enabled,
      toggle() {
        enabled = !enabled;
        return enabled;
      },
      playStarSelect(stepIndex) {
        const freq = starScale[stepIndex % starScale.length];
        playTone(freq, 0.55, 0.055, 'sine', 0);
        playTone(freq * 2, 0.32, 0.018, 'triangle', 0.02);
      },
      playUndo() {
        playTone(392.0, 0.25, 0.04, 'sine', 0);
      },
      playNightfall() {
        [261.63, 329.63, 392.0, 523.25].forEach((f, idx) => {
          playTone(f, 1.4, 0.04, 'sine', idx * 0.12);
        });
      },
      playError() {
        playTone(233.08, 0.32, 0.045, 'triangle', 0);
        playTone(207.65, 0.4, 0.04, 'triangle', 0.11);
      },
      playConstellationSolved() {
        const chord = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
        chord.forEach((f, idx) => {
          playTone(f, 2.2, 0.048, 'sine', idx * 0.09);
        });
      },
      playLevelComplete() {
        const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51];
        fanfare.forEach((f, idx) => {
          playTone(f, 1.9, 0.052, 'sine', idx * 0.1);
        });
      },
    };
  })();

  /* ------------------------------------------------------------------------
     4. DOM References & Game State
     ------------------------------------------------------------------------ */

  const dom = {
    root: document.getElementById('game-root'),
    viewport: document.getElementById('scene-viewport'),
    world: document.getElementById('scene-world'),
    sunsetGlow: document.getElementById('sunset-glow'),
    sunHandle: document.getElementById('sun-handle'),
    sunCore: document.querySelector('.sun-core'),
    skyCanvas: document.getElementById('sky-canvas'),
    constellationSvg: document.getElementById('constellation-svg'),
    previewGroup: document.getElementById('preview-line-group'),
    linesGroup: document.getElementById('drawn-lines-group'),
    starsLayer: document.getElementById('stars-layer'),
    hintText: document.getElementById('hint-text'),
    feedbackToast: document.getElementById('feedback-toast'),
    btnSound: document.getElementById('btn-sound'),
    btnUndo: document.getElementById('btn-undo'),
    btnReset: document.getElementById('btn-reset'),
    btnCheck: document.getElementById('btn-check'),
    questionPanel: document.getElementById('question-panel'),
    zodiacForm: document.getElementById('zodiac-form'),
    zodiacInput: document.getElementById('zodiac-input'),
    zodiacError: document.getElementById('zodiac-error'),
    completionOverlay: document.getElementById('completion-overlay'),
    btnNextLevel: document.getElementById('btn-next-level'),
    btnReplay: document.getElementById('btn-replay'),
    btnTopRestart: document.getElementById('btn-top-restart'),
    nextLevelStatus: document.getElementById('next-level-status'),
  };

  const state = {
    phase: 'day', // 'day' | 'night' | 'solved' | 'complete'
    nightProgress: 0,
    isDraggingSun: false,
    dragPointerId: null,
    dragOffsetY: 0,
    sunAnimFrame: null,
    selectedIds: [],
    hoverPoint: null,
    toastTimer: null,
    errorFlashTimer: null,
    starButtons: new Map(),
  };

  /* ------------------------------------------------------------------------
     5. Responsive 16:9 Stage Sizing
     Ensures 100% fullscreen cover on desktop/landscape while keeping the
     central Capricorn starfield & sun comfortably inside portrait viewports.
     ------------------------------------------------------------------------ */

  function layoutSceneWorld() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const targetRatio = 16 / 9;
    const viewRatio = vw / vh;

    let worldW;
    let worldH;

    if (viewRatio >= targetRatio) {
      // Wide desktop / browser bar: fill width & pin sky to top so upper stars are never cropped!
      worldW = vw;
      worldH = vw / targetRatio;
      dom.viewport.classList.add('is-wide-sky');
    } else if (viewRatio >= 0.85) {
      // Standard tablet / near-square: fill height (cover)
      worldH = vh;
      worldW = vh * targetRatio;
      dom.viewport.classList.remove('is-wide-sky');
    } else {
      // Portrait phone: keep at least central 52% of width visible so all
      // Capricorn stars (x: 42.9%..57.8%) and plenty of distraction stars fit comfortably
      const desiredWorldW = vw / 0.52;
      worldW = Math.min(vh * targetRatio, Math.max(vw * 1.48, desiredWorldW));
      worldH = worldW / targetRatio;
      if (worldH < vh) {
        // Let sky extend smoothly above/below with full-height cover if tall enough
        worldH = Math.max(worldH, vh * 0.86);
        worldW = worldH * targetRatio;
      }
      dom.viewport.classList.remove('is-wide-sky');
    }

    dom.world.style.width = `${Math.round(worldW)}px`;
    dom.world.style.height = `${Math.round(worldH)}px`;
    resizeSkyCanvas();
  }

  /* ------------------------------------------------------------------------
     6. Ambient Twinkling Stardust & Celebration Particle Canvas
     ------------------------------------------------------------------------ */

  const skyCtx = dom.skyCanvas.getContext('2d');
  const ambientDust = [];
  const celebrationParticles = [];
  let shootingStar = null;
  let lastCanvasTime = 0;

  function initAmbientDust() {
    ambientDust.length = 0;
    // Deterministic pseudo-random generator for stable starfield across reloads
    let seed = 42197;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 155; i++) {
      const x = rand();
      const y = rand() * 0.56; // Strictly in the sky above the hills
      ambientDust.push({
        x,
        y,
        r: 0.5 + rand() * 1.35,
        baseAlpha: 0.18 + rand() * 0.55,
        speed: 0.6 + rand() * 2.2,
        phase: rand() * Math.PI * 2,
        threshold: 0.38 + rand() * 0.52,
        hue: rand() > 0.72 ? '210, 230, 255' : rand() > 0.45 ? '236, 224, 255' : '255, 250, 236',
      });
    }
  }

  function resizeSkyCanvas() {
    const rect = dom.world.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dom.skyCanvas.width = Math.max(1, Math.round(rect.width * dpr));
    dom.skyCanvas.height = Math.max(1, Math.round(rect.height * dpr));
    skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnCelebrationBurst() {
    const capStars = STARS.filter((s) => CAPRICORN_SOLUTION.starIds.has(s.id));
    for (const s of capStars) {
      for (let i = 0; i < 14; i++) {
        const angle = (Math.PI * 2 * i) / 14 + Math.random() * 0.4;
        const speed = 16 + Math.random() * 58;
        celebrationParticles.push({
          xPct: s.x,
          yPct: s.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 18,
          life: 1,
          decay: 0.36 + Math.random() * 0.45,
          size: 1.4 + Math.random() * 2.4,
          color: Math.random() > 0.42 ? '210, 238, 255' : '255, 234, 166',
        });
      }
    }
  }

  function renderSkyLoop(timestamp) {
    const dt = lastCanvasTime ? Math.min((timestamp - lastCanvasTime) / 1000, 0.05) : 0.016;
    lastCanvasTime = timestamp;

    const w = dom.world.clientWidth;
    const h = dom.world.clientHeight;
    skyCtx.clearRect(0, 0, w, h);

    const p = state.nightProgress;

    // 1. Subtle twinkling background stardust
    if (p > 0.35) {
      const t = timestamp * 0.001;
      for (let i = 0; i < ambientDust.length; i++) {
        const d = ambientDust[i];
        const vis = clamp((p - d.threshold) / 0.25, 0, 1);
        if (vis <= 0) continue;
        const twinkle = 0.55 + 0.45 * Math.sin(t * d.speed + d.phase);
        const alpha = d.baseAlpha * twinkle * vis;
        skyCtx.fillStyle = `rgba(${d.hue}, ${alpha.toFixed(3)})`;
        skyCtx.beginPath();
        skyCtx.arc(d.x * w, d.y * h, d.r, 0, Math.PI * 2);
        skyCtx.fill();
      }
    }

    // 2. Occasional distant shooting star once night has fallen
    if (p >= 0.99) {
      if (!shootingStar && Math.random() < dt * 0.14) {
        shootingStar = {
          x: (0.14 + Math.random() * 0.52) * w,
          y: (0.04 + Math.random() * 0.18) * h,
          vx: (240 + Math.random() * 140) * (Math.random() > 0.3 ? 1 : -1),
          vy: 75 + Math.random() * 65,
          life: 1,
        };
      }
      if (shootingStar) {
        shootingStar.x += shootingStar.vx * dt;
        shootingStar.y += shootingStar.vy * dt;
        shootingStar.life -= dt * 1.45;
        if (shootingStar.life <= 0) {
          shootingStar = null;
        } else {
          const tailLen = 0.14;
          const tx = shootingStar.x - shootingStar.vx * tailLen;
          const ty = shootingStar.y - shootingStar.vy * tailLen;
          const grad = skyCtx.createLinearGradient(shootingStar.x, shootingStar.y, tx, ty);
          grad.addColorStop(0, `rgba(255, 255, 255, ${(0.85 * shootingStar.life).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(180, 215, 255, 0)');
          skyCtx.strokeStyle = grad;
          skyCtx.lineWidth = 1.6;
          skyCtx.beginPath();
          skyCtx.moveTo(shootingStar.x, shootingStar.y);
          skyCtx.lineTo(tx, ty);
          skyCtx.stroke();
        }
      }
    }

    // 3. Celebration starlight particles (when Capricorn is solved)
    if (celebrationParticles.length > 0) {
      for (let i = celebrationParticles.length - 1; i >= 0; i--) {
        const pt = celebrationParticles[i];
        pt.xPct += (pt.vx / Math.max(w, 1)) * 100 * dt;
        pt.yPct += (pt.vy / Math.max(h, 1)) * 100 * dt;
        pt.vy += 12 * dt; // gentle float drift
        pt.life -= pt.decay * dt;
        if (pt.life <= 0) {
          celebrationParticles.splice(i, 1);
          continue;
        }
        const px = (pt.xPct / 100) * w;
        const py = (pt.yPct / 100) * h;
        skyCtx.fillStyle = `rgba(${pt.color}, ${Math.max(0, pt.life).toFixed(3)})`;
        skyCtx.shadowColor = `rgba(${pt.color}, 0.85)`;
        skyCtx.shadowBlur = 8;
        skyCtx.beginPath();
        skyCtx.arc(px, py, pt.size * pt.life, 0, Math.PI * 2);
        skyCtx.fill();
      }
      skyCtx.shadowBlur = 0;
    }

    requestAnimationFrame(renderSkyLoop);
  }

  /* ------------------------------------------------------------------------
     7. Sun Drag Interaction & Smooth Day-to-Night Transition
     ------------------------------------------------------------------------ */

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function applyNightProgress(progress) {
    const p = clamp(progress, 0, 1);
    state.nightProgress = p;

    // 1. Update CSS custom property driving day/night landscape crossfade
    dom.root.style.setProperty('--night-progress', p.toFixed(4));

    // 2. Position the sun vertically as it sets behind the mountain valley
    const sunY = LEVEL_CONFIG.sunStartY + (LEVEL_CONFIG.sunEndY - LEVEL_CONFIG.sunStartY) * p;
    const sunScale = 1 - p * 0.16;
    const sunOpacity = p < 0.78 ? 1 : clamp(1 - (p - 0.78) / 0.22, 0, 1);

    dom.sunHandle.style.top = `${sunY.toFixed(2)}%`;
    dom.sunHandle.style.transform = `translate(-50%, -50%) scale(${sunScale.toFixed(3)})`;
    dom.sunHandle.style.opacity = sunOpacity.toFixed(3);
    dom.sunHandle.setAttribute('aria-valuenow', String(Math.round(p * 100)));

    // 3. Shift sun hue from golden noon to glowing sunset ember
    const sunsetWarmth = clamp(p * 1.45, 0, 1);
    const gMid = Math.round(247 - sunsetWarmth * 96);
    const bMid = Math.round(168 - sunsetWarmth * 124);
    const gEdge = Math.round(209 - sunsetWarmth * 124);
    const bEdge = Math.round(82 - sunsetWarmth * 56);
    dom.sunCore.style.background =
      `radial-gradient(circle at 46% 44%, #fffef2 0%, rgb(255, ${gMid}, ${bMid}) 50%, rgb(255, ${gEdge}, ${bEdge}) 100%)`;

    // 4. Bell-curve sunset/twilight glow behind the mountain ridge
    const twilightIntensity = Math.sin(p * Math.PI) * 0.92;
    dom.sunsetGlow.style.opacity = twilightIntensity.toFixed(3);

    // 5. Gradually reveal interactive stars according to each star's threshold
    state.starButtons.forEach((btn, id) => {
      const star = STAR_MAP.get(id);
      const vis = clamp((p - star.threshold) / 0.26, 0, 1);
      btn.style.opacity = vis.toFixed(3);
    });
  }

  function animateNightProgressTo(target, durationMs, onDone) {
    if (state.sunAnimFrame) {
      cancelAnimationFrame(state.sunAnimFrame);
      state.sunAnimFrame = null;
    }
    const startVal = state.nightProgress;
    const startTime = performance.now();

    function step(now) {
      const t = clamp((now - startTime) / durationMs, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      applyNightProgress(startVal + (target - startVal) * eased);
      if (t < 1) {
        state.sunAnimFrame = requestAnimationFrame(step);
      } else {
        state.sunAnimFrame = null;
        if (onDone) onDone();
      }
    }

    state.sunAnimFrame = requestAnimationFrame(step);
  }

  function enterNightPhase() {
    if (state.phase !== 'day') return;
    state.phase = 'night';
    state.isDraggingSun = false;
    dom.sunHandle.classList.remove('is-dragging');
    dom.sunHandle.classList.add('is-gone');
    dom.root.classList.remove('phase-day');
    dom.root.classList.add('phase-night');

    SoundEngine.playNightfall();
    updateHintText(HINTS.night);
  }

  function completeSunset() {
    animateNightProgressTo(1, 520, () => {
      enterNightPhase();
    });
  }

  function onSunPointerDown(e) {
    if (state.phase !== 'day') return;
    e.preventDefault();

    if (state.sunAnimFrame) {
      cancelAnimationFrame(state.sunAnimFrame);
      state.sunAnimFrame = null;
    }

    const worldRect = dom.world.getBoundingClientRect();
    const currentSunYpx =
      worldRect.top +
      ((LEVEL_CONFIG.sunStartY +
        (LEVEL_CONFIG.sunEndY - LEVEL_CONFIG.sunStartY) * state.nightProgress) /
        100) *
        worldRect.height;

    state.isDraggingSun = true;
    state.dragPointerId = e.pointerId;
    state.dragOffsetY = e.clientY - currentSunYpx;
    dom.sunHandle.classList.add('is-dragging');

    try {
      dom.sunHandle.setPointerCapture(e.pointerId);
    } catch (_) {
      // Fallback handled by window listeners
    }
  }

  function onSunPointerMove(e) {
    if (!state.isDraggingSun || state.phase !== 'day') return;
    if (state.dragPointerId !== null && e.pointerId !== state.dragPointerId) return;
    e.preventDefault();

    const worldRect = dom.world.getBoundingClientRect();
    const targetYPx = e.clientY - state.dragOffsetY;
    const targetYPct = ((targetYPx - worldRect.top) / worldRect.height) * 100;
    const rawProgress =
      (targetYPct - LEVEL_CONFIG.sunStartY) /
      (LEVEL_CONFIG.sunEndY - LEVEL_CONFIG.sunStartY);

    const clamped = clamp(rawProgress, 0, 1);
    applyNightProgress(clamped);

    if (clamped >= LEVEL_CONFIG.sunCompleteThreshold) {
      state.isDraggingSun = false;
      state.dragPointerId = null;
      completeSunset();
    }
  }

  function onSunPointerUp(e) {
    if (!state.isDraggingSun) return;
    if (state.dragPointerId !== null && e.pointerId !== state.dragPointerId) return;

    state.isDraggingSun = false;
    state.dragPointerId = null;
    dom.sunHandle.classList.remove('is-dragging');

    if (state.nightProgress >= LEVEL_CONFIG.sunReleaseSnapThreshold) {
      completeSunset();
    }
  }

  // Keyboard accessibility for moving the sun down with ArrowDown / PageDown
  function onSunKeyDown(e) {
    if (state.phase !== 'day') return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      const next = clamp(state.nightProgress + (e.key === 'PageDown' ? 0.25 : 0.1), 0, 1);
      applyNightProgress(next);
      if (next >= LEVEL_CONFIG.sunCompleteThreshold) {
        completeSunset();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      applyNightProgress(clamp(state.nightProgress - 0.1, 0, 1));
    }
  }

  /* ------------------------------------------------------------------------
     8. Interactive Stars Creation & Constellation Drawing
     ------------------------------------------------------------------------ */

  function buildInteractiveStars() {
    dom.starsLayer.innerHTML = '';
    state.starButtons.clear();

    STARS.forEach((star, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'star-node';
      btn.dataset.starId = star.id;
      btn.dataset.size = star.size;
      btn.dataset.tint = star.tint;
      btn.style.left = `${star.x}%`;
      btn.style.top = `${star.y}%`;
      btn.style.setProperty('--twinkle-dur', `${(2.8 + (index % 7) * 0.45).toFixed(2)}s`);
      btn.style.setProperty('--twinkle-delay', `${((index * 0.37) % 3.2).toFixed(2)}s`);
      btn.setAttribute('aria-label', `Stern ${index + 1}`);

      const glow = document.createElement('span');
      glow.className = 'star-glow';
      btn.appendChild(glow);

      if (star.flare > 0) {
        const flare = document.createElement('span');
        flare.className = 'star-flare';
        flare.style.setProperty('--flare-size', `${star.flare}px`);
        btn.appendChild(flare);
      }

      const ring = document.createElement('span');
      ring.className = 'star-ring';
      btn.appendChild(ring);

      const core = document.createElement('span');
      core.className = 'star-core';
      btn.appendChild(core);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleStarSelect(star.id);
      });

      dom.starsLayer.appendChild(btn);
      state.starButtons.set(star.id, btn);
    });
  }

  function toSvgPoint(xPct, yPct) {
    return {
      x: (xPct / 100) * LEVEL_CONFIG.svgWidth,
      y: (yPct / 100) * LEVEL_CONFIG.svgHeight,
    };
  }

  function renderConstellationLines(lineModifierClass = '') {
    dom.linesGroup.innerHTML = '';

    for (let i = 0; i < state.selectedIds.length - 1; i++) {
      const fromStar = STAR_MAP.get(state.selectedIds[i]);
      const toStar = STAR_MAP.get(state.selectedIds[i + 1]);
      if (!fromStar || !toStar) continue;

      const p1 = toSvgPoint(fromStar.x, fromStar.y);
      const p2 = toSvgPoint(toStar.x, toStar.y);

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', p1.x.toFixed(1));
      line.setAttribute('y1', p1.y.toFixed(1));
      line.setAttribute('x2', p2.x.toFixed(1));
      line.setAttribute('y2', p2.y.toFixed(1));
      line.setAttribute(
        'class',
        lineModifierClass ? `constellation-line ${lineModifierClass}` : 'constellation-line'
      );
      dom.linesGroup.appendChild(line);
    }

    updateStarVisualStates();
    updateControlButtons();
    renderPreviewLine();
  }

  function renderPreviewLine() {
    dom.previewGroup.innerHTML = '';
    if (state.phase !== 'night' || state.selectedIds.length === 0 || !state.hoverPoint) {
      return;
    }

    const lastStar = STAR_MAP.get(state.selectedIds[state.selectedIds.length - 1]);
    if (!lastStar) return;

    const p1 = toSvgPoint(lastStar.x, lastStar.y);
    const p2 = toSvgPoint(state.hoverPoint.xPct, state.hoverPoint.yPct);

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', p1.x.toFixed(1));
    line.setAttribute('y1', p1.y.toFixed(1));
    line.setAttribute('x2', p2.x.toFixed(1));
    line.setAttribute('y2', p2.y.toFixed(1));
    line.setAttribute('class', 'preview-line');
    dom.previewGroup.appendChild(line);
  }

  function updateStarVisualStates() {
    const selectedSet = new Set(state.selectedIds);
    const lastId = state.selectedIds[state.selectedIds.length - 1] || null;

    state.starButtons.forEach((btn, id) => {
      const isSelected = selectedSet.has(id);
      const isActive = id === lastId && state.phase === 'night';
      btn.classList.toggle('is-selected', isSelected);
      btn.classList.toggle('is-active', isActive);
    });
  }

  function updateControlButtons() {
    const count = state.selectedIds.length;
    dom.btnUndo.disabled = count === 0 || state.phase !== 'night';
    dom.btnReset.disabled = count === 0 || state.phase !== 'night';
    dom.btnCheck.disabled = count < 2 || state.phase !== 'night';
  }

  function handleStarSelect(starId) {
    if (state.phase !== 'night') return;

    const lastId = state.selectedIds[state.selectedIds.length - 1];
    // Prevent accidental double-click on the exact same immediately preceding star
    if (lastId === starId) return;

    clearErrorFlash();
    state.selectedIds.push(starId);
    SoundEngine.playStarSelect(state.selectedIds.length - 1);
    renderConstellationLines();

    // Auto-recognize as soon as the exact Capricorn constellation is cleanly completed!
    const validation = validateConstellation(state.selectedIds);
    if (validation.isValid) {
      triggerConstellationSolved();
    }
  }

  function undoLastStar() {
    if (state.phase !== 'night' || state.selectedIds.length === 0) return;
    clearErrorFlash();
    state.selectedIds.pop();
    SoundEngine.playUndo();
    renderConstellationLines();
  }

  function resetConstellation() {
    if (state.phase !== 'night' || state.selectedIds.length === 0) return;
    clearErrorFlash();
    state.selectedIds = [];
    state.hoverPoint = null;
    SoundEngine.playUndo();
    renderConstellationLines();
  }

  /* ------------------------------------------------------------------------
     9. Puzzle Validation (Star IDs & Sequential Connection Order)
     ------------------------------------------------------------------------ */

  function validateConstellation(selectedIds) {
    if (selectedIds.length < 2) {
      return { isValid: false, reason: 'too_short' };
    }

    const drawnEdges = new Set();
    let hasInvalidStar = false;
    let hasInvalidOrder = false;

    for (let i = 0; i < selectedIds.length; i++) {
      if (!CAPRICORN_SOLUTION.starIds.has(selectedIds[i])) {
        hasInvalidStar = true;
      }
      if (i < selectedIds.length - 1) {
        const edgeKey = makeEdgeKey(selectedIds[i], selectedIds[i + 1]);
        if (!REQUIRED_EDGES.has(edgeKey)) {
          hasInvalidOrder = true;
        }
        drawnEdges.add(edgeKey);
      }
    }

    if (hasInvalidStar || hasInvalidOrder) {
      return { isValid: false, reason: 'wrong_combination' };
    }

    if (drawnEdges.size < REQUIRED_EDGES.size) {
      return {
        isValid: false,
        reason: drawnEdges.size === REQUIRED_EDGES.size - 1 ? 'almost_complete' : 'incomplete',
      };
    }

    // All stars belong to Capricorn, every consecutive pair follows the exact
    // Capricorn sequential order, and every single edge of the constellation is connected!
    return { isValid: true, reason: 'solved' };
  }

  function checkCurrentSelection() {
    if (state.phase !== 'night') return;

    const result = validateConstellation(state.selectedIds);
    if (result.isValid) {
      triggerConstellationSolved();
      return;
    }

    SoundEngine.playError();
    flashErrorLines();

    if (result.reason === 'almost_complete') {
      showToast('Du bist ganz nah dran – vielleicht fehlt noch eine Verbindung zwischen deinen Sternen.');
    } else if (result.reason === 'incomplete') {
      showToast('Das Sternbild scheint noch unvollständig zu sein. Verbinde alle zugehörigen Sterne.');
    } else {
      showToast('Diese Sternenverbindung stimmt noch nicht ganz. Versuche es noch einmal.');
    }
  }

  function flashErrorLines() {
    clearErrorFlash();
    renderConstellationLines('is-error');
    state.errorFlashTimer = window.setTimeout(() => {
      if (state.phase === 'night') {
        renderConstellationLines();
      }
    }, 850);
  }

  function clearErrorFlash() {
    if (state.errorFlashTimer) {
      clearTimeout(state.errorFlashTimer);
      state.errorFlashTimer = null;
    }
  }

  function showToast(message) {
    if (state.toastTimer) clearTimeout(state.toastTimer);
    dom.feedbackToast.textContent = message;
    dom.feedbackToast.classList.add('is-visible');
    state.toastTimer = window.setTimeout(() => {
      dom.feedbackToast.classList.remove('is-visible');
    }, 3400);
  }

  function updateHintText(newText) {
    dom.hintText.classList.add('is-fading');
    window.setTimeout(() => {
      dom.hintText.textContent = newText;
      dom.hintText.classList.remove('is-fading');
    }, 340);
  }

  /* ------------------------------------------------------------------------
     10. Victory Animation, Zodiac Question & Level Completion
     ------------------------------------------------------------------------ */

  function triggerConstellationSolved() {
    if (state.phase !== 'night') return;
    state.phase = 'solved';
    state.hoverPoint = null;
    dom.feedbackToast.classList.remove('is-visible');

    dom.root.classList.remove('phase-night');
    dom.root.classList.add('phase-solved');

    // Render solved constellation lines with bright bloom glow
    renderConstellationLines('is-solved');

    // Enhance Capricorn stars and gently soften unrelated distraction stars
    state.starButtons.forEach((btn, id) => {
      if (CAPRICORN_SOLUTION.starIds.has(id)) {
        btn.classList.add('is-solved-star');
      } else {
        btn.classList.add('is-dimmed');
      }
    });

    SoundEngine.playConstellationSolved();
    spawnCelebrationBurst();
    window.setTimeout(spawnCelebrationBurst, 620);

    // Reveal the zodiac question panel gracefully
    dom.questionPanel.setAttribute('aria-hidden', 'false');
    window.setTimeout(() => {
      if (window.innerWidth > 720) {
        dom.zodiacInput.focus();
      }
    }, 820);
  }

  function handleZodiacSubmit(e) {
    e.preventDefault();
    if (state.phase !== 'solved') return;

    const rawAnswer = dom.zodiacInput.value.trim().toLowerCase();
    const normalized = rawAnswer.replace(/[.!?]+$/g, '').trim();

    if (!normalized) {
      triggerZodiacError('Bitte gib den Namen des Sternzeichens ein.');
      return;
    }

    if (CAPRICORN_SOLUTION.acceptedNames.has(normalized)) {
      dom.zodiacError.textContent = '';
      completeLevel();
    } else {
      triggerZodiacError('Noch nicht ganz – betrachte die leuchtende Form am Himmel noch einmal genau.');
    }
  }

  function triggerZodiacError(msg) {
    SoundEngine.playError();
    dom.zodiacError.textContent = msg;
    dom.zodiacInput.classList.remove('is-shake');
    void dom.zodiacInput.offsetWidth; // restart CSS shake animation
    dom.zodiacInput.classList.add('is-shake');
    dom.zodiacInput.focus();
  }

  function completeLevel() {
    state.phase = 'complete';
    dom.root.classList.remove('phase-solved');
    dom.root.classList.add('phase-complete');
    dom.questionPanel.setAttribute('aria-hidden', 'true');
    dom.completionOverlay.setAttribute('aria-hidden', 'false');
    dom.zodiacInput.blur();

    SoundEngine.playLevelComplete();
    spawnCelebrationBurst();

    // Persist progress gently in localStorage for multi-level escape rooms
    try {
      window.localStorage.setItem('escapeRoom_level1_solved', 'true');
    } catch (_) {
      // Ignore storage errors in private browsing
    }
  }

  /**
   * Saubere Schnittstelle zum Einbinden von Level 2.
   * Kann über LEVEL_CONFIG.nextLevelUrl konfiguriert oder über
   * window.EscapeRoom.setNextLevelHandler(fn) dynamisch überschrieben werden.
   */
  let customNextLevelHandler = null;

  function proceedToLevel2() {
    if (typeof customNextLevelHandler === 'function') {
      customNextLevelHandler();
      return;
    }

    if (LEVEL_CONFIG.nextLevelUrl) {
      window.location.href = LEVEL_CONFIG.nextLevelUrl;
      return;
    }

    // Dispatch custom event for parent/wrapper integration
    const ev = new CustomEvent('escaperoom:nextlevel', {
      detail: { completedLevel: 1, constellation: 'Capricorn' },
    });
    window.dispatchEvent(ev);

    dom.nextLevelStatus.textContent =
      'Das Tor zu Rätsel 2 ist bereit – sobald Kapitel II hinterlegt ist, geht die Reise hier direkt weiter.';
  }

  function restartGame() {
    if (state.sunAnimFrame) {
      cancelAnimationFrame(state.sunAnimFrame);
      state.sunAnimFrame = null;
    }

    state.phase = 'day';
    state.selectedIds = [];
    state.hoverPoint = null;
    state.isDraggingSun = false;
    state.dragPointerId = null;

    dom.root.classList.remove('phase-night', 'phase-solved', 'phase-complete');
    dom.root.classList.add('phase-day');
    dom.sunHandle.classList.remove('is-gone', 'is-dragging');

    dom.questionPanel.setAttribute('aria-hidden', 'true');
    dom.completionOverlay.setAttribute('aria-hidden', 'true');
    dom.zodiacInput.value = '';
    dom.zodiacError.textContent = '';
    dom.nextLevelStatus.textContent = '';
    dom.feedbackToast.classList.remove('is-visible');

    state.starButtons.forEach((btn) => {
      btn.classList.remove('is-selected', 'is-active', 'is-solved-star', 'is-dimmed');
    });

    dom.linesGroup.innerHTML = '';
    dom.previewGroup.innerHTML = '';
    applyNightProgress(0);
    updateControlButtons();
    updateHintText(HINTS.day);
  }

  /* ------------------------------------------------------------------------
     11. Event Binding & Initialization
     ------------------------------------------------------------------------ */

  function bindEvents() {
    window.addEventListener('resize', layoutSceneWorld);

    // Sun drag (unified Pointer Events cover Mouse + Touch + Pen smoothly)
    dom.sunHandle.addEventListener('pointerdown', onSunPointerDown);
    window.addEventListener('pointermove', onSunPointerMove, { passive: false });
    window.addEventListener('pointerup', onSunPointerUp);
    window.addEventListener('pointercancel', onSunPointerUp);
    dom.sunHandle.addEventListener('keydown', onSunKeyDown);

    // Subtle pointer preview line on desktop while connecting stars
    dom.world.addEventListener('pointermove', (e) => {
      if (state.phase !== 'night' || e.pointerType !== 'mouse' || state.selectedIds.length === 0) {
        return;
      }
      const rect = dom.world.getBoundingClientRect();
      state.hoverPoint = {
        xPct: clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100),
        yPct: clamp(((e.clientY - rect.top) / rect.height) * 100, 0, 100),
      };
      renderPreviewLine();
    });

    dom.world.addEventListener('pointerleave', () => {
      if (state.hoverPoint) {
        state.hoverPoint = null;
        renderPreviewLine();
      }
    });

    // Night puzzle controls
    dom.btnUndo.addEventListener('click', undoLastStar);
    dom.btnReset.addEventListener('click', resetConstellation);
    dom.btnCheck.addEventListener('click', checkCurrentSelection);

    // Keyboard shortcuts in night phase
    window.addEventListener('keydown', (e) => {
      if (state.phase !== 'night') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undoLastStar();
      } else if (e.key === 'Backspace' && document.activeElement !== dom.zodiacInput) {
        e.preventDefault();
        undoLastStar();
      } else if (e.key === 'Escape') {
        resetConstellation();
      }
    });

    // Sound toggle
    dom.btnSound.addEventListener('click', () => {
      const on = SoundEngine.toggle();
      dom.btnSound.setAttribute('aria-pressed', String(on));
    });

    // Zodiac form & completion buttons
    dom.zodiacForm.addEventListener('submit', handleZodiacSubmit);
    dom.btnNextLevel.addEventListener('click', proceedToLevel2);
    dom.btnReplay.addEventListener('click', restartGame);
    if (dom.btnTopRestart) {
      dom.btnTopRestart.addEventListener('click', () => {
        try {
          window.localStorage.removeItem('escapeRoom_level1_solved');
          window.localStorage.removeItem('escapeRoom_level2_solved');
          window.localStorage.removeItem('escapeRoom_level3_solved');
          window.localStorage.removeItem('escapeRoom_level4_finale_done');
        } catch (_) {}
        restartGame();
      });
    }
  }

  function init() {
    initAmbientDust();
    buildInteractiveStars();
    layoutSceneWorld();
    applyNightProgress(0);
    updateControlButtons();
    bindEvents();
    requestAnimationFrame(renderSkyLoop);
  }

  // Expose clean public API for future Escape Room chapters (Level 2+)
  window.EscapeRoom = {
    level: 1,
    goToNextLevel: proceedToLevel2,
    setNextLevelUrl(url) {
      LEVEL_CONFIG.nextLevelUrl = url;
    },
    setNextLevelHandler(fn) {
      customNextLevelHandler = fn;
    },
    restart: restartGame,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
