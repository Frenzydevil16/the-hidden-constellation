/* ==========================================================================
   Rätsel 3: The Legend of the Hidden Melody
   3 Progressive Melodies (Leicht -> Mittel -> Mittel)
   Web Audio API Ocarina Playback + Real YIN Pitch Detection + Pause Segmentation
   100% Standalone Vanilla JS
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Configuration & 3 Progressive Zelda Ocarina Melodies
     ------------------------------------------------------------------------ */

  const LEVEL_CONFIG = {
    /**
     * Optional: Trage hier Pfade zu eigenen lizenzierten Audioaufnahmen pro Siegel
     * ein (z. B. 'assets/zeldas-lullaby.mp3'), falls gewünscht.
     */
    customAudioUrls: {
      epona: '',
      lullaby: '',
      saria: '',
    },
    nextLevelUrl: '', // Später z. B. '../level4/index.html' eintragen

    // Real-World Whistling & Pitch Detection Parameters (responsive yet pitch-strict!)
    minFreqHz: 150,
    maxFreqHz: 2800,
    minRms: 0.008,
    yinThreshold: 0.16,
    minClarity: 0.70,
    stableDurationMs: 95,
    pauseGapMs: 80,
    legatoJumpSemitones: 1.55,
  };

  /**
   * 3 echte Ocarina-of-Time-Melodien in steigender Schwierigkeit:
   * - Siegel I (Leicht, 4 Töne):  Eponas Lied – D5 · H4 · A4 · D5
   * - Siegel II (Mittel, 6 Töne): Zelda's Lullaby – H4 · D5 · A4 | H4 · D5 · A4
   * - Siegel III (Mittel, 6 Töne): Salias Lied (Saria's Song) – F4 · A4 · H4 | F4 · A4 · H4
   */
  const MELODIES = [
    {
      id: 'epona',
      sealLabel: 'Siegel I',
      title: 'Eponas Lied',
      difficulty: 'Leicht',
      difficultyClass: 'is-easy',
      tolerance: 1.55,
      minSpanSemitones: 2.2,
      phrases: [
        { label: 'Abschnitt 1', indices: [0, 1] },
        { label: 'Abschnitt 2', indices: [2, 3] },
      ],
      notes: [
        { symbol: '▲', noteDe: 'D5', midi: 74, freq: 587.33, offset: 0,  duration: 0.56, gap: 0.07 },
        { symbol: '◀', noteDe: 'H4', midi: 71, freq: 493.88, offset: -3, duration: 0.52, gap: 0.07 },
        { symbol: '▶', noteDe: 'A4', midi: 69, freq: 440.00, offset: -5, duration: 0.72, gap: 0.14 },
        { symbol: '▲', noteDe: 'D5', midi: 74, freq: 587.33, offset: 0,  duration: 0.85, gap: 0.08 },
      ],
    },
    {
      id: 'lullaby',
      sealLabel: 'Siegel II',
      title: "Zelda's Lullaby",
      difficulty: 'Mittel',
      difficultyClass: 'is-medium',
      tolerance: 1.40,
      minSpanSemitones: 2.4,
      phrases: [
        { label: 'Abschnitt 1', indices: [0, 1, 2] },
        { label: 'Abschnitt 2', indices: [3, 4, 5] },
      ],
      notes: [
        { symbol: '◀', noteDe: 'H4', midi: 71, freq: 493.88, offset: 0,  duration: 0.70, gap: 0.06 },
        { symbol: '▲', noteDe: 'D5', midi: 74, freq: 587.33, offset: 3,  duration: 0.42, gap: 0.06 },
        { symbol: '▶', noteDe: 'A4', midi: 69, freq: 440.00, offset: -2, duration: 0.88, gap: 0.22 },
        { symbol: '◀', noteDe: 'H4', midi: 71, freq: 493.88, offset: 0,  duration: 0.70, gap: 0.06 },
        { symbol: '▲', noteDe: 'D5', midi: 74, freq: 587.33, offset: 3,  duration: 0.42, gap: 0.06 },
        { symbol: '▶', noteDe: 'A4', midi: 69, freq: 440.00, offset: -2, duration: 1.00, gap: 0.08 },
      ],
    },
    {
      id: 'saria',
      sealLabel: 'Siegel III',
      title: 'Salias Lied',
      difficulty: 'Mittel',
      difficultyClass: 'is-medium',
      tolerance: 1.40,
      minSpanSemitones: 2.8,
      phrases: [
        { label: 'Abschnitt 1', indices: [0, 1, 2] },
        { label: 'Abschnitt 2', indices: [3, 4, 5] },
      ],
      notes: [
        { symbol: '▼', noteDe: 'F4', midi: 65, freq: 349.23, offset: 0, duration: 0.40, gap: 0.06 },
        { symbol: '▶', noteDe: 'A4', midi: 69, freq: 440.00, offset: 4, duration: 0.40, gap: 0.06 },
        { symbol: '◀', noteDe: 'H4', midi: 71, freq: 493.88, offset: 6, duration: 0.72, gap: 0.20 },
        { symbol: '▼', noteDe: 'F4', midi: 65, freq: 349.23, offset: 0, duration: 0.40, gap: 0.06 },
        { symbol: '▶', noteDe: 'A4', midi: 69, freq: 440.00, offset: 4, duration: 0.40, gap: 0.06 },
        { symbol: '◀', noteDe: 'H4', midi: 71, freq: 493.88, offset: 6, duration: 0.88, gap: 0.08 },
      ],
    },
  ];

  const NOTE_NAMES_DE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'H'];

  function freqToMidi(freq) {
    return 69 + 12 * Math.log2(freq / 440);
  }

  function midiToGermanNoteName(midiFloat) {
    const rounded = Math.round(midiFloat);
    const name = NOTE_NAMES_DE[((rounded % 12) + 12) % 12];
    const octave = Math.floor(rounded / 12) - 1;
    return `${name}${octave}`;
  }

  /* ------------------------------------------------------------------------
     2. Real Pitch Detection Algorithm (YIN Fundamental Frequency Estimator)
     ------------------------------------------------------------------------ */

  function detectPitchYIN(buffer, sampleRate) {
    const len = buffer.length;
    const halfLen = Math.floor(len / 2);

    let sumSq = 0;
    for (let i = 0; i < len; i++) {
      sumSq += buffer[i] * buffer[i];
    }
    const rms = Math.sqrt(sumSq / len);
    if (rms < LEVEL_CONFIG.minRms) {
      return { freq: null, clarity: 0, rms };
    }

    const minTau = Math.max(2, Math.floor(sampleRate / LEVEL_CONFIG.maxFreqHz));
    const maxTau = Math.min(halfLen - 2, Math.floor(sampleRate / LEVEL_CONFIG.minFreqHz));
    if (maxTau <= minTau) {
      return { freq: null, clarity: 0, rms };
    }

    const yin = new Float32Array(maxTau + 1);
    yin[0] = 1;
    let runningSum = 0;

    for (let tau = 1; tau <= maxTau; tau++) {
      let diff = 0;
      for (let i = 0; i < halfLen; i++) {
        const delta = buffer[i] - buffer[i + tau];
        diff += delta * delta;
      }
      runningSum += diff;
      yin[tau] = runningSum > 0 ? (diff * tau) / runningSum : 1;
    }

    let bestTau = -1;
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (yin[tau] < LEVEL_CONFIG.yinThreshold) {
        while (tau + 1 <= maxTau && yin[tau + 1] < yin[tau]) {
          tau++;
        }
        bestTau = tau;
        break;
      }
    }

    if (bestTau === -1) {
      let minVal = 1;
      for (let tau = minTau; tau <= maxTau; tau++) {
        if (yin[tau] < minVal) {
          minVal = yin[tau];
          bestTau = tau;
        }
      }
      if (bestTau === -1 || minVal > 0.34) {
        return { freq: null, clarity: Math.max(0, 1 - minVal), rms };
      }
    }

    let betterTau = bestTau;
    if (bestTau > minTau && bestTau < maxTau) {
      const s0 = yin[bestTau - 1];
      const s1 = yin[bestTau];
      const s2 = yin[bestTau + 1];
      const denom = 2 * (2 * s1 - s2 - s0);
      if (Math.abs(denom) > 1e-8) {
        betterTau = bestTau + (s2 - s0) / denom;
      }
    }

    const freq = sampleRate / betterTau;
    const clarity = Math.max(0, Math.min(1, 1 - yin[bestTau]));

    if (
      !Number.isFinite(freq) ||
      freq < LEVEL_CONFIG.minFreqHz ||
      freq > LEVEL_CONFIG.maxFreqHz ||
      clarity < LEVEL_CONFIG.minClarity
    ) {
      return { freq: null, clarity, rms };
    }

    return { freq, clarity, rms };
  }

  /* ------------------------------------------------------------------------
     3. Melody Evaluation (Transpose-Friendly Relative Interval Contour)
     ------------------------------------------------------------------------ */

  function evaluateMelodySequence(capturedNotes, melodyIndex = state.currentMelodyIndex) {
    const melody = MELODIES[melodyIndex] || MELODIES[0];
    const targetNotes = melody.notes;

    if (!Array.isArray(capturedNotes) || capturedNotes.length < targetNotes.length) {
      return {
        isMatch: false,
        phrase1Ok: false,
        phrase2Ok: false,
        noteResults: [],
        message: 'Die Melodie ist noch nicht vollständig.',
      };
    }

    const midis = capturedNotes.slice(0, targetNotes.length).map((n) => (typeof n === 'number' ? n : n.midi));
    const minMidi = Math.min(...midis);
    const maxMidi = Math.max(...midis);
    const hasPitchVariation = maxMidi - minMidi >= melody.minSpanSemitones;

    const refMidi = midis[0];
    const tol = melody.tolerance;

    const noteResults = midis.map((m, idx) => {
      const expectedMidi = refMidi + targetNotes[idx].offset;
      const diff = m - expectedMidi;
      const ok = hasPitchVariation && Math.abs(diff) <= tol;
      return {
        index: idx,
        midi: m,
        expectedMidi,
        diff,
        ok,
        direction: diff > tol ? 'high' : diff < -tol ? 'low' : 'ok',
      };
    });

    const p1Indices = melody.phrases[0].indices;
    const p2Indices = melody.phrases[1].indices;
    const phrase1Ok = p1Indices.every((i) => noteResults[i] && noteResults[i].ok);
    const phrase2Ok = p2Indices.every((i) => noteResults[i] && noteResults[i].ok);
    const isMatch = hasPitchVariation && phrase1Ok && phrase2Ok;

    let message = '';
    if (isMatch) {
      message =
        melodyIndex < MELODIES.length - 1
          ? `${melody.sealLabel} (${melody.title}) wurde entsiegelt!`
          : 'Die Melodie hat das Geheimnis gelüftet. Der Weg ist frei.';
    } else if (!hasPitchVariation) {
      message = 'Die Tonhöhen lagen zu nah beieinander – achte auf das Auf und Ab der Symbole.';
    } else if (phrase1Ok && !phrase2Ok) {
      message =
        'Abschnitt 1 war richtig! In Abschnitt 2 stimmten die Tonhöhen noch nicht ganz – versuche es noch einmal.';
    } else if (!phrase1Ok && phrase2Ok) {
      message =
        'Abschnitt 2 klang schon gut, aber in Abschnitt 1 passten die Tonhöhen noch nicht.';
    } else {
      message =
        'In Abschnitt 1 und Abschnitt 2 stimmte die Tonfolge noch nicht ganz. Hör dir die Melodie gerne noch einmal an.';
    }

    return { isMatch, phrase1Ok, phrase2Ok, noteResults, message };
  }

  /* ------------------------------------------------------------------------
     4. Web Audio Ocarina Synthesizer & Optional Custom Audio Support
     ------------------------------------------------------------------------ */

  const AudioEngine = (() => {
    let ctx = null;
    let activeAudioEl = null;
    let demoTimers = [];

    function ensureCtx() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) ctx = new AudioCtx();
      }
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function stopDemo() {
      demoTimers.forEach((t) => clearTimeout(t));
      demoTimers = [];
      if (activeAudioEl) {
        activeAudioEl.pause();
        activeAudioEl.currentTime = 0;
        activeAudioEl = null;
      }
    }

    function scheduleOcarinaNote(ac, freq, startTime, duration) {
      const master = ac.createGain();
      master.gain.setValueAtTime(0.0001, startTime);
      master.gain.linearRampToValueAtTime(0.18, startTime + 0.06);
      master.gain.setValueAtTime(0.16, startTime + Math.max(0.08, duration - 0.1));
      master.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.08);
      master.connect(ac.destination);

      const osc1 = ac.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, startTime);

      const osc2 = ac.createOscillator();
      const gain2 = ac.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, startTime);
      gain2.gain.setValueAtTime(0.032, startTime);

      const lfo = ac.createOscillator();
      const lfoGain = ac.createGain();
      lfo.frequency.setValueAtTime(5.2, startTime);
      lfoGain.gain.setValueAtTime(0, startTime);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.007, startTime + 0.2);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      const noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * duration), ac.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.25;
      }
      const noise = ac.createBufferSource();
      noise.buffer = noiseBuf;
      const bandpass = ac.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(freq * 1.8, startTime);
      bandpass.Q.setValueAtTime(4.5, startTime);
      const noiseGain = ac.createGain();
      noiseGain.gain.setValueAtTime(0.032, startTime);
      noise.connect(bandpass);
      bandpass.connect(noiseGain);
      noiseGain.connect(master);

      osc1.connect(master);
      osc2.connect(gain2);
      gain2.connect(master);

      osc1.start(startTime);
      osc2.start(startTime);
      lfo.start(startTime);
      noise.start(startTime);

      const stopAt = startTime + duration + 0.1;
      osc1.stop(stopAt);
      osc2.stop(stopAt);
      lfo.stop(stopAt);
      noise.stop(stopAt);
    }

    async function playMelody(melody, onNoteStart, onComplete) {
      stopDemo();
      const ac = ensureCtx();
      const customUrl = LEVEL_CONFIG.customAudioUrls[melody.id];
      let usedCustom = false;

      if (customUrl) {
        try {
          activeAudioEl = new Audio(customUrl);
          activeAudioEl.volume = 0.85;
          await activeAudioEl.play();
          usedCustom = true;
        } catch (_) {
          usedCustom = false;
        }
      }

      let offsetSec = 0.08;
      const now = ac ? ac.currentTime : 0;

      melody.notes.forEach((note, idx) => {
        if (!usedCustom && ac) {
          scheduleOcarinaNote(ac, note.freq, now + offsetSec, note.duration);
        }
        demoTimers.push(
          window.setTimeout(() => {
            if (onNoteStart) onNoteStart(idx, note);
          }, Math.round(offsetSec * 1000))
        );
        offsetSec += note.duration + note.gap;
      });

      demoTimers.push(
        window.setTimeout(() => {
          if (onComplete) onComplete();
        }, Math.round((offsetSec + 0.22) * 1000))
      );
    }

    function playSealChime() {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        scheduleOcarinaNote(ac, freq, now + i * 0.09, 0.48);
      });
    }

    function playDoorUnlockFanfare() {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;

      const chime = [493.88, 587.33, 739.99, 880.0, 987.77, 1174.66];
      chime.forEach((freq, i) => {
        scheduleOcarinaNote(ac, freq, now + i * 0.11, 0.72);
      });

      const rumbleBuf = ac.createBuffer(1, ac.sampleRate * 2.6, ac.sampleRate);
      const d = rumbleBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        d[i] = Math.random() * 2 - 1;
      }
      const src = ac.createBufferSource();
      src.buffer = rumbleBuf;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(95, now + 0.45);
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.0001, now + 0.45);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.9);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.0);
      src.connect(lp);
      lp.connect(gain);
      gain.connect(ac.destination);
      src.start(now + 0.45);
      src.stop(now + 3.05);
    }

    function playSoftErrorCue() {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(246.94, now);
      osc.frequency.linearRampToValueAtTime(207.65, now + 0.26);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.34);
    }

    return {
      ensureCtx,
      playMelody,
      stopDemo,
      playSealChime,
      playDoorUnlockFanfare,
      playSoftErrorCue,
    };
  })();

  /* ------------------------------------------------------------------------
     5. DOM References & Game State
     ------------------------------------------------------------------------ */

  const dom = {
    root: document.getElementById('level3-root'),
    stage: document.getElementById('temple-stage'),
    canvas: document.getElementById('temple-canvas'),
    hintText: document.getElementById('hint-text'),
    btnOcarinaHotspot: document.getElementById('btn-ocarina-hotspot'),
    sealChips: Array.from(document.querySelectorAll('.seal-chip')),
    melodyTitle: document.getElementById('melody-title'),
    melodyDifficulty: document.getElementById('melody-difficulty'),
    melodyStaff: document.getElementById('melody-staff'),
    progressLabel: document.getElementById('progress-label'),
    attemptLabel: document.getElementById('attempt-label'),
    progressBarWrap: document.getElementById('progress-bar-wrap'),
    progressFill: document.getElementById('progress-fill'),
    liveNote: document.getElementById('live-note'),
    liveHz: document.getElementById('live-hz'),
    clarityFill: document.getElementById('clarity-fill'),
    feedback: document.getElementById('melody-feedback'),
    btnListen: document.getElementById('btn-listen'),
    btnReplayMelody: document.getElementById('btn-replay-melody'),
    btnMic: document.getElementById('btn-mic'),
    btnMicLabel: document.getElementById('btn-mic-label'),
    btnClearAttempt: document.getElementById('btn-clear-attempt'),
    btnSkipSeal: document.getElementById('btn-skip-seal'),
    victoryOverlay: document.getElementById('victory-overlay'),
    btnNextLevel: document.getElementById('btn-next-level'),
    btnReplayLevel: document.getElementById('btn-replay-level'),
    nextLevelStatus: document.getElementById('next-level-status'),
    // Populated dynamically when building each melody staff
    phrase1: null,
    phrase2: null,
    noteSlots: [],
  };

  const state = {
    currentMelodyIndex: 0,
    heardMelodies: new Set(),
    isPlayingDemo: false,
    isListening: false,
    isSolved: false,
    attempts: 0,
    capturedNotes: [],

    micStream: null,
    micSource: null,
    analyser: null,
    timeBuffer: null,
    pitchRafId: null,

    candidateMidiSum: 0,
    candidateCount: 0,
    candidateStartTs: 0,
    lastLockedMidi: null,
    awaitingPauseOrJump: false,
    silenceStartTs: 0,
    inErrorCooldown: false,
    cooldownTimer: null,
  };

  function getCurrentMelody() {
    return MELODIES[state.currentMelodyIndex];
  }

  /* ------------------------------------------------------------------------
     6. Responsive 16:9 Temple Stage & Magical Notes Canvas
     ------------------------------------------------------------------------ */

  const ctx2d = dom.canvas.getContext('2d');
  const dustMotes = [];
  const magicNotes = [];
  let lastCanvasTs = 0;

  function layoutTempleStage() {
    const parent = dom.stage.parentElement;
    const vw = parent ? parent.clientWidth : window.innerWidth;
    const vh = parent ? parent.clientHeight : window.innerHeight;
    const ratio = 16 / 9;
    const viewRatio = vw / Math.max(1, vh);

    let stageW;
    let stageH;
    if (viewRatio >= ratio) {
      stageW = vw;
      stageH = stageW / ratio;
    } else {
      stageH = vh;
      stageW = stageH * ratio;
    }

    dom.stage.style.width = `${Math.round(stageW)}px`;
    dom.stage.style.height = `${Math.round(stageH)}px`;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dom.canvas.width = Math.max(1, Math.round(stageW * dpr));
    dom.canvas.height = Math.max(1, Math.round(stageH * dpr));
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initTempleDust() {
    dustMotes.length = 0;
    for (let i = 0; i < 42; i++) {
      dustMotes.push({
        x: 0.25 + Math.random() * 0.5,
        y: Math.random() * 0.85,
        r: 0.8 + Math.random() * 1.8,
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.004 - Math.random() * 0.01,
        phase: Math.random() * Math.PI * 2,
        gold: Math.random() > 0.45,
      });
    }
  }

  function spawnMagicNote(symbol = null, burstCount = 1) {
    const glyphs = ['♪', '♫', '✦', '♩'];
    for (let i = 0; i < burstCount; i++) {
      magicNotes.push({
        glyph: symbol || glyphs[Math.floor(Math.random() * glyphs.length)],
        x: 0.48 + Math.random() * 0.04,
        y: 0.64 + (Math.random() - 0.5) * 0.03,
        vx: (Math.random() - 0.5) * 0.045,
        vy: -0.09 - Math.random() * 0.075,
        wobblePhase: Math.random() * Math.PI * 2,
        size: 16 + Math.random() * 11,
        life: 1,
        decay: 0.28 + Math.random() * 0.16,
        color: Math.random() > 0.42 ? '124, 232, 255' : '248, 220, 146',
      });
    }
  }

  function renderTempleCanvas(ts) {
    const dt = lastCanvasTs ? Math.min((ts - lastCanvasTs) / 1000, 0.05) : 0.016;
    lastCanvasTs = ts;

    const w = dom.stage.clientWidth;
    const h = dom.stage.clientHeight;
    ctx2d.clearRect(0, 0, w, h);

    const t = ts * 0.001;

    for (let i = 0; i < dustMotes.length; i++) {
      const m = dustMotes[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < 0.02) {
        m.y = 0.88;
        m.x = 0.28 + Math.random() * 0.44;
      }
      const alpha = 0.2 + 0.25 * Math.sin(t * 1.4 + m.phase);
      ctx2d.fillStyle = m.gold
        ? `rgba(248, 222, 152, ${alpha.toFixed(3)})`
        : `rgba(164, 228, 255, ${alpha.toFixed(3)})`;
      ctx2d.beginPath();
      ctx2d.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx2d.fill();
    }

    if (magicNotes.length > 0) {
      ctx2d.textAlign = 'center';
      ctx2d.textBaseline = 'middle';
      for (let i = magicNotes.length - 1; i >= 0; i--) {
        const n = magicNotes[i];
        n.x += (n.vx + Math.sin(t * 3 + n.wobblePhase) * 0.012) * dt;
        n.y += n.vy * dt;
        n.life -= n.decay * dt;
        if (n.life <= 0) {
          magicNotes.splice(i, 1);
          continue;
        }
        ctx2d.font = `600 ${Math.round(n.size)}px Georgia, serif`;
        ctx2d.fillStyle = `rgba(${n.color}, ${Math.min(1, n.life).toFixed(3)})`;
        ctx2d.shadowColor = `rgba(${n.color}, 0.9)`;
        ctx2d.shadowBlur = 14;
        ctx2d.fillText(n.glyph, n.x * w, n.y * h);
      }
      ctx2d.shadowBlur = 0;
    }

    requestAnimationFrame(renderTempleCanvas);
  }

  /* ------------------------------------------------------------------------
     7. Dynamic Staff Rendering & Melody Demo Playback
     ------------------------------------------------------------------------ */

  function renderMelodyStage(melodyIndex) {
    state.currentMelodyIndex = melodyIndex;
    const melody = getCurrentMelody();

    // Update Seal Chips
    dom.sealChips.forEach((chip, idx) => {
      chip.classList.toggle('is-done', idx < melodyIndex || state.isSolved);
      chip.classList.toggle('is-active', idx === melodyIndex && !state.isSolved);
    });

    // Update Title & Difficulty Badge
    dom.melodyTitle.textContent = melody.title;
    dom.melodyDifficulty.textContent = melody.difficulty;
    dom.melodyDifficulty.className = `difficulty-badge ${melody.difficultyClass}`;

    // Build Phrase Groups & Note Slots dynamically with vertical staff elevation
    const getPitchLevel = (midi) => {
      if (midi >= 74) return 'high';
      if (midi >= 71) return 'mid-high';
      if (midi >= 69) return 'mid-low';
      return 'low';
    };

    const buildPhraseHtml = (phraseObj, phraseNum) => {
      const slots = phraseObj.indices
        .map((noteIdx) => {
          const n = melody.notes[noteIdx];
          const level = getPitchLevel(n.midi);
          return `
            <div class="note-slot" data-index="${noteIdx}" data-level="${level}">
              <span class="note-symbol" aria-hidden="true">${n.symbol}</span>
              <span class="note-meta-pill">
                <span class="note-name">${n.noteDe}</span>
                <span class="note-detected" id="detected-${noteIdx}">·</span>
              </span>
            </div>
          `;
        })
        .join('');
      return `
        <div class="phrase-group" id="phrase-${phraseNum}" data-phrase="${phraseNum}">
          <span class="phrase-label">${phraseObj.label}</span>
          <div class="note-slots">${slots}</div>
        </div>
      `;
    };

    dom.melodyStaff.innerHTML = `
      ${buildPhraseHtml(melody.phrases[0], 1)}
      <div class="phrase-divider" aria-hidden="true"></div>
      ${buildPhraseHtml(melody.phrases[1], 2)}
    `;

    dom.phrase1 = document.getElementById('phrase-1');
    dom.phrase2 = document.getElementById('phrase-2');
    dom.noteSlots = Array.from(dom.melodyStaff.querySelectorAll('.note-slot'));

    dom.progressBarWrap.setAttribute('aria-valuemax', String(melody.notes.length));
    dom.btnReplayMelody.disabled = !state.heardMelodies.has(melody.id);

    state.capturedNotes = [];
    resetPitchSegmentation();
    updateProgressUI();
  }

  function setFeedback(text, mode = '') {
    dom.feedback.textContent = text;
    dom.feedback.classList.remove('is-error', 'is-success');
    if (mode === 'error') dom.feedback.classList.add('is-error');
    if (mode === 'success') dom.feedback.classList.add('is-success');
  }

  function updateProgressUI() {
    const melody = getCurrentMelody();
    const total = melody.notes.length;
    const count = state.capturedNotes.length;

    dom.progressLabel.textContent = `Fortschritt: ${count} / ${total} Töne`;
    dom.progressBarWrap.setAttribute('aria-valuenow', String(count));
    dom.progressFill.style.width = `${Math.round((count / total) * 100)}%`;
    dom.btnClearAttempt.disabled = count === 0 || state.isSolved;

    dom.noteSlots.forEach((slot, idx) => {
      slot.classList.toggle('is-current-target', state.isListening && idx === count && !state.inErrorCooldown);
      const detectedEl = document.getElementById(`detected-${idx}`);
      if (idx < count) {
        const note = state.capturedNotes[idx];
        slot.classList.add('is-captured');
        if (detectedEl) detectedEl.textContent = note.noteName;
      } else {
        slot.classList.remove('is-captured', 'is-match', 'is-mismatch');
        if (detectedEl) detectedEl.textContent = '·';
      }
    });
  }

  function clearPhraseStates() {
    if (dom.phrase1) dom.phrase1.classList.remove('is-phrase-ok', 'is-phrase-error');
    if (dom.phrase2) dom.phrase2.classList.remove('is-phrase-ok', 'is-phrase-error');
    dom.noteSlots.forEach((slot) => slot.classList.remove('is-match', 'is-mismatch'));
  }

  function clearCurrentAttempt(keepFeedback = false) {
    if (state.cooldownTimer) {
      clearTimeout(state.cooldownTimer);
      state.cooldownTimer = null;
    }
    state.inErrorCooldown = false;
    state.capturedNotes = [];
    resetPitchSegmentation();
    clearPhraseStates();
    updateProgressUI();
    if (!keepFeedback && state.isListening) {
      const m = getCurrentMelody();
      setFeedback(`Pfeife die ${m.notes.length} Töne von „${m.title}“ mit kurzen Pausen zwischen den Tönen.`);
    }
  }

  function startMelodyDemo() {
    if (state.isSolved) return;

    const melody = getCurrentMelody();
    if (state.isListening) {
      stopMicrophone(false);
    }

    state.isPlayingDemo = true;
    dom.root.classList.add('is-playing');
    dom.btnListen.disabled = true;
    dom.btnReplayMelody.disabled = true;
    const noteSeqText = melody.notes.map((n) => n.noteDe).join(' – ');
    setFeedback(`Die Okarina spielt ${melody.sealLabel}: „${melody.title}“ (${noteSeqText}) …`);

    AudioEngine.playMelody(
      melody,
      (idx) => {
        dom.noteSlots.forEach((s, i) => s.classList.toggle('is-demo-active', i === idx));
        spawnMagicNote(idx % 2 === 0 ? '♪' : '♫', 2);
      },
      () => {
        state.isPlayingDemo = false;
        state.heardMelodies.add(melody.id);
        dom.root.classList.remove('is-playing');
        dom.noteSlots.forEach((s) => s.classList.remove('is-demo-active'));
        dom.btnListen.disabled = false;
        dom.btnReplayMelody.disabled = false;
        setFeedback(`Aktiviere das Mikrofon und pfeife „${melody.title}“ in deiner bequemen Tonlage nach.`);
      }
    );
  }

  /* ------------------------------------------------------------------------
     8. Microphone Consent, Live Pitch Tracking & Note Capture
     ------------------------------------------------------------------------ */

  function resetPitchSegmentation() {
    state.candidateMidiSum = 0;
    state.candidateCount = 0;
    state.candidateStartTs = 0;
    state.lastLockedMidi = null;
    state.awaitingPauseOrJump = false;
    state.silenceStartTs = 0;
  }

  async function toggleMicrophone() {
    if (state.isSolved) return;
    if (state.isListening) {
      stopMicrophone(true);
      return;
    }

    if (state.isPlayingDemo) {
      AudioEngine.stopDemo();
      state.isPlayingDemo = false;
      dom.root.classList.remove('is-playing');
      dom.noteSlots.forEach((s) => s.classList.remove('is-demo-active'));
      dom.btnListen.disabled = false;
      dom.btnReplayMelody.disabled = !state.heardMelodies.has(getCurrentMelody().id);
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setFeedback(
        'Dein Browser unterstützt keinen Mikrofonzugriff (HTTPS oder localhost erforderlich).',
        'error'
      );
      return;
    }

    setFeedback('Bitte bestätige den Mikrofonzugriff in deinem Browser …');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      const ac = AudioEngine.ensureCtx();
      const source = ac.createMediaStreamSource(stream);
      const analyser = ac.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0;
      source.connect(analyser);

      state.micStream = stream;
      state.micSource = source;
      state.analyser = analyser;
      state.timeBuffer = new Float32Array(analyser.fftSize);
      state.isListening = true;

      dom.root.classList.add('is-listening');
      dom.btnMic.classList.add('is-mic-active');
      dom.btnMicLabel.textContent = 'Mikrofon stoppen';
      dom.liveHz.textContent = 'Lauscht …';

      clearCurrentAttempt(true);
      if (state.attempts === 0) state.attempts = 1;
      dom.attemptLabel.textContent = `Versuch ${state.attempts}`;
      const m = getCurrentMelody();
      setFeedback(`Mikrofon aktiv – pfeife jetzt „${m.title}“ (${m.notes.length} Töne) nach!`);

      state.pitchRafId = requestAnimationFrame(pitchDetectionLoop);
    } catch (err) {
      const denied = err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      setFeedback(
        denied
          ? 'Mikrofonzugriff wurde nicht erlaubt. Bitte erlaube das Mikrofon im Browser, um die Melodie zu pfeifen.'
          : 'Mikrofon konnte nicht gestartet werden. Prüfe, ob ein Mikrofon angeschlossen ist.',
        'error'
      );
    }
  }

  function stopMicrophone(updateText = true) {
    if (state.pitchRafId) {
      cancelAnimationFrame(state.pitchRafId);
      state.pitchRafId = null;
    }
    if (state.micSource) {
      try { state.micSource.disconnect(); } catch (_) {}
      state.micSource = null;
    }
    if (state.micStream) {
      state.micStream.getTracks().forEach((t) => t.stop());
      state.micStream = null;
    }
    state.analyser = null;
    state.isListening = false;
    resetPitchSegmentation();

    dom.root.classList.remove('is-listening');
    dom.btnMic.classList.remove('is-mic-active');
    dom.btnMicLabel.textContent = 'Mikrofon aktivieren';
    dom.liveNote.textContent = '—';
    dom.liveHz.textContent = 'Mikrofon aus';
    dom.clarityFill.style.width = '0%';
    updateProgressUI();

    if (updateText && !state.isSolved) {
      setFeedback('Mikrofon pausiert. Du kannst die Melodie erneut anhören oder das Mikrofon wieder aktivieren.');
    }
  }

  function processDetectedFrame(freq, clarity, nowTs) {
    dom.clarityFill.style.width = `${Math.round(clarity * 100)}%`;

    if (!freq) {
      dom.liveNote.textContent = '—';
      dom.liveHz.textContent = 'Pause …';

      if (state.silenceStartTs === 0) {
        state.silenceStartTs = nowTs;
      } else if (nowTs - state.silenceStartTs >= LEVEL_CONFIG.pauseGapMs) {
        state.awaitingPauseOrJump = false;
        state.candidateCount = 0;
        state.candidateMidiSum = 0;
        state.candidateStartTs = 0;
      }
      return;
    }

    const midi = freqToMidi(freq);
    dom.liveNote.textContent = midiToGermanNoteName(midi);
    dom.liveHz.textContent = `${Math.round(freq)} Hz`;
    state.silenceStartTs = 0;

    if (state.inErrorCooldown || state.isSolved) return;

    if (state.awaitingPauseOrJump && state.lastLockedMidi !== null) {
      if (Math.abs(midi - state.lastLockedMidi) < LEVEL_CONFIG.legatoJumpSemitones) {
        return;
      }
      state.awaitingPauseOrJump = false;
      state.candidateCount = 0;
      state.candidateMidiSum = 0;
      state.candidateStartTs = 0;
    }

    if (state.candidateCount === 0) {
      state.candidateMidiSum = midi;
      state.candidateCount = 1;
      state.candidateStartTs = nowTs;
      return;
    }

    const avgMidi = state.candidateMidiSum / state.candidateCount;
    if (Math.abs(midi - avgMidi) <= 0.95) {
      state.candidateMidiSum += midi;
      state.candidateCount += 1;

      if (nowTs - state.candidateStartTs >= LEVEL_CONFIG.stableDurationMs) {
        const finalMidi = state.candidateMidiSum / state.candidateCount;
        const finalFreq = 440 * Math.pow(2, (finalMidi - 69) / 12);
        lockCapturedNote(finalMidi, finalFreq);
      }
    } else {
      state.candidateMidiSum = midi;
      state.candidateCount = 1;
      state.candidateStartTs = nowTs;
    }
  }

  function pitchDetectionLoop(nowTs) {
    if (!state.isListening || !state.analyser) return;

    state.analyser.getFloatTimeDomainData(state.timeBuffer);
    const sampleRate = AudioEngine.ensureCtx().sampleRate;
    const { freq, clarity } = detectPitchYIN(state.timeBuffer, sampleRate);
    processDetectedFrame(freq, clarity, nowTs);

    state.pitchRafId = requestAnimationFrame(pitchDetectionLoop);
  }

  function lockCapturedNote(midi, freq) {
    const melody = getCurrentMelody();
    const total = melody.notes.length;
    if (state.isSolved || state.capturedNotes.length >= total) return;

    state.capturedNotes.push({
      midi,
      freq,
      noteName: midiToGermanNoteName(midi),
    });
    state.lastLockedMidi = midi;
    state.awaitingPauseOrJump = true;
    state.candidateCount = 0;
    state.candidateMidiSum = 0;
    state.candidateStartTs = 0;

    spawnMagicNote('♪', 1);
    updateProgressUI();

    const p1Len = melody.phrases[0].indices.length;
    if (state.capturedNotes.length === p1Len) {
      const refMidi = state.capturedNotes[0].midi;
      const p1Ok = melody.phrases[0].indices.every((i) => {
        const diff = (state.capturedNotes[i].midi - refMidi) - melody.notes[i].offset;
        return Math.abs(diff) <= melody.tolerance;
      });
      if (p1Ok && dom.phrase1) {
        dom.phrase1.classList.add('is-phrase-ok');
        setFeedback(`Abschnitt 1 klingt super! Jetzt Abschnitt 2 …`, 'success');
      } else {
        setFeedback(`Noch ${total - p1Len} Töne für Abschnitt 2 …`);
      }
    }

    if (state.capturedNotes.length === total) {
      finalizeAttempt();
    }
  }

  function finalizeAttempt() {
    const melody = getCurrentMelody();
    const result = evaluateMelodySequence(state.capturedNotes, state.currentMelodyIndex);

    if (dom.phrase1) {
      dom.phrase1.classList.toggle('is-phrase-ok', result.phrase1Ok);
      dom.phrase1.classList.toggle('is-phrase-error', !result.phrase1Ok);
    }
    if (dom.phrase2) {
      dom.phrase2.classList.toggle('is-phrase-ok', result.phrase2Ok);
      dom.phrase2.classList.toggle('is-phrase-error', !result.phrase2Ok);
    }

    result.noteResults.forEach((nr, idx) => {
      const slot = dom.noteSlots[idx];
      if (!slot) return;
      slot.classList.toggle('is-match', nr.ok);
      slot.classList.toggle('is-mismatch', !nr.ok);
      const det = document.getElementById(`detected-${idx}`);
      if (det && !nr.ok) {
        det.textContent =
          nr.direction === 'high'
            ? `${state.capturedNotes[idx].noteName} ↑`
            : `${state.capturedNotes[idx].noteName} ↓`;
      }
    });

    if (result.isMatch) {
      // Check if more seals remain or if all 3 seals are unlocked!
      if (state.currentMelodyIndex < MELODIES.length - 1) {
        advanceToNextSeal();
      } else {
        triggerVictorySequence();
      }
    } else {
      AudioEngine.playSoftErrorCue();
      setFeedback(result.message, 'error');
      state.inErrorCooldown = true;

      state.cooldownTimer = window.setTimeout(() => {
        state.attempts += 1;
        dom.attemptLabel.textContent = `Versuch ${state.attempts}`;
        state.inErrorCooldown = false;
        state.capturedNotes = [];
        resetPitchSegmentation();
        clearPhraseStates();
        updateProgressUI();
        if (state.isListening) {
          setFeedback(`Neuer Versuch bereit – pfeife „${melody.title}“ noch einmal von vorn.`);
        }
      }, 2600);
    }
  }

  function skipCurrentSeal() {
    if (state.isSolved) return;

    AudioEngine.stopDemo();
    state.isPlayingDemo = false;
    dom.root.classList.remove('is-playing');
    dom.btnListen.disabled = false;
    stopMicrophone(false);

    if (state.cooldownTimer) {
      clearTimeout(state.cooldownTimer);
      state.cooldownTimer = null;
    }
    state.inErrorCooldown = false;

    const melody = getCurrentMelody();
    // Visually mark all slots of the skipped seal as completed
    state.capturedNotes = melody.notes.map((n) => ({
      midi: n.midi,
      freq: n.freq,
      noteName: n.noteDe,
    }));
    updateProgressUI();
    dom.noteSlots.forEach((slot) => slot.classList.add('is-match'));
    if (dom.phrase1) dom.phrase1.classList.add('is-phrase-ok');
    if (dom.phrase2) dom.phrase2.classList.add('is-phrase-ok');

    if (state.currentMelodyIndex < MELODIES.length - 1) {
      const nextIdx = state.currentMelodyIndex + 1;
      const nextMelody = MELODIES[nextIdx];
      AudioEngine.playSealChime();
      spawnMagicNote(null, 6);
      state.attempts = 0;
      dom.attemptLabel.textContent = 'Bereit';
      renderMelodyStage(nextIdx);
      setFeedback(
        `${melody.sealLabel} übersprungen. Jetzt aktiv: ${nextMelody.sealLabel} – „${nextMelody.title}“ (${nextMelody.difficulty}).`,
        'success'
      );
    } else {
      triggerVictorySequence();
    }
  }

  function advanceToNextSeal() {
    const completed = getCurrentMelody();
    const nextIdx = state.currentMelodyIndex + 1;
    const nextMelody = MELODIES[nextIdx];

    state.inErrorCooldown = true;
    stopMicrophone(false);
    AudioEngine.playSealChime();
    spawnMagicNote(null, 8);
    setFeedback(
      `${completed.sealLabel} (${completed.title}) entsiegelt! Nächste Melodie: ${nextMelody.title} (${nextMelody.difficulty}) …`,
      'success'
    );

    state.cooldownTimer = window.setTimeout(() => {
      state.inErrorCooldown = false;
      state.attempts = 0;
      dom.attemptLabel.textContent = 'Bereit';
      renderMelodyStage(nextIdx);
      setFeedback(
        `${nextMelody.sealLabel}: Höre dir „${nextMelody.title}“ (${nextMelody.difficulty}) an und pfeife sie nach.`
      );
    }, 2100);
  }

  /* ------------------------------------------------------------------------
     9. Victory Sequence (Glowing Ocarina, Altar, Notes & Sliding Stone Door!)
     ------------------------------------------------------------------------ */

  function triggerVictorySequence() {
    if (state.isSolved) return;
    state.isSolved = true;
    stopMicrophone(false);

    dom.sealChips.forEach((chip) => {
      chip.classList.remove('is-active');
      chip.classList.add('is-done');
    });

    dom.root.classList.add('is-solved');
    setFeedback('„Die Melodie hat das Geheimnis gelüftet. Der Weg ist frei.“', 'success');
    dom.hintText.textContent = '„Die Melodie hat das Geheimnis gelüftet. Der Weg ist frei.“';

    AudioEngine.playDoorUnlockFanfare();

    spawnMagicNote(null, 14);
    window.setTimeout(() => spawnMagicNote(null, 12), 650);
    window.setTimeout(() => spawnMagicNote(null, 10), 1400);

    window.setTimeout(() => {
      dom.root.classList.add('is-rumbling', 'door-opening');
    }, 450);

    window.setTimeout(() => {
      dom.root.classList.remove('is-rumbling');
    }, 2700);

    window.setTimeout(() => {
      dom.root.classList.add('victory-shown');
      dom.victoryOverlay.setAttribute('aria-hidden', 'false');
    }, 3400);

    try {
      window.localStorage.setItem('escapeRoom_level3_solved', 'true');
    } catch (_) {
      // Ignore storage errors
    }
  }

  /* ------------------------------------------------------------------------
     10. Next Level Hook (Rätsel 4) & Replay
     ------------------------------------------------------------------------ */

  let customNextLevelHandler = null;

  function proceedToNextLevel() {
    if (typeof customNextLevelHandler === 'function') {
      customNextLevelHandler();
      return;
    }

    if (LEVEL_CONFIG.nextLevelUrl) {
      window.location.href = LEVEL_CONFIG.nextLevelUrl;
      return;
    }

    window.dispatchEvent(
      new CustomEvent('escaperoom:nextlevel', {
        detail: { completedLevel: 3, melodies: MELODIES.map((m) => m.title) },
      })
    );

    dom.nextLevelStatus.textContent =
      'Das Tor zu Rätsel 4 ist bereit – sobald das nächste Kapitel erstellt ist, geht deine Reise hier direkt weiter.';
  }

  function restartLevel3() {
    AudioEngine.stopDemo();
    stopMicrophone(false);
    if (state.cooldownTimer) {
      clearTimeout(state.cooldownTimer);
      state.cooldownTimer = null;
    }

    state.isSolved = false;
    state.inErrorCooldown = false;
    state.attempts = 0;
    state.heardMelodies.clear();

    dom.root.classList.remove('is-solved', 'door-opening', 'is-rumbling', 'victory-shown', 'is-playing');
    dom.victoryOverlay.setAttribute('aria-hidden', 'true');
    dom.attemptLabel.textContent = 'Bereit';
    dom.nextLevelStatus.textContent = '';
    dom.hintText.textContent =
      '„Manche Geheimnisse lassen sich nicht mit Worten öffnen. Nur die richtige Melodie kann den Weg freigeben.“';

    renderMelodyStage(0);
    setFeedback('Siegel I (Leicht): Höre dir zuerst „Eponas Lied“ an und pfeife die 4 Töne nach.');
  }

  /* ------------------------------------------------------------------------
     11. Event Binding & Initialization
     ------------------------------------------------------------------------ */

  function bindEvents() {
    window.addEventListener('resize', layoutTempleStage);

    dom.btnListen.addEventListener('click', startMelodyDemo);
    dom.btnReplayMelody.addEventListener('click', startMelodyDemo);
    dom.btnOcarinaHotspot.addEventListener('click', startMelodyDemo);
    dom.btnMic.addEventListener('click', toggleMicrophone);
    dom.btnClearAttempt.addEventListener('click', () => clearCurrentAttempt(false));
    dom.btnSkipSeal.addEventListener('click', skipCurrentSeal);
    dom.btnNextLevel.addEventListener('click', proceedToNextLevel);
    dom.btnReplayLevel.addEventListener('click', restartLevel3);
  }

  function init() {
    initTempleDust();
    layoutTempleStage();
    renderMelodyStage(0);
    setFeedback('Siegel I (Leicht): Höre dir zuerst „Eponas Lied“ an und pfeife die 4 Töne nach.');
    bindEvents();
    requestAnimationFrame(renderTempleCanvas);
  }

  window.EscapeRoomLevel3 = {
    level: 3,
    goToNextLevel: proceedToNextLevel,
    setNextLevelUrl(url) {
      LEVEL_CONFIG.nextLevelUrl = url;
    },
    setNextLevelHandler(fn) {
      customNextLevelHandler = fn;
    },
    restart: restartLevel3,
    detectPitchYIN,
    evaluateMelodySequence,
    _processDetectedFrame: processDetectedFrame,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
