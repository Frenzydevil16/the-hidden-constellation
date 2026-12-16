/* ==========================================================================
   Rätsel 3: The Legend of the Hidden Melody
   Web Audio API Ocarina Playback + Real YIN Pitch Detection + Pause Segmentation
   100% Standalone Vanilla JS
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Configuration, Canonical Melody ("Zelda's Lullaby") & Level 4 Hook
     ------------------------------------------------------------------------ */

  const LEVEL_CONFIG = {
    /**
     * Optional: Trage hier 'assets/zeldas-lullaby.mp3' ein, sobald du eine
     * eigene lizenzierte Audioaufnahme unter level3/assets/zeldas-lullaby.mp3 ablegst.
     */
    customAudioUrl: '',
    nextLevelUrl: '', // Später z. B. '../level4/index.html' eintragen

    // Pitch-Detection & Whistling Tolerance Parameters
    minFreqHz: 150,
    maxFreqHz: 2800,
    minRms: 0.011,
    yinThreshold: 0.16,
    minClarity: 0.74,
    stableDurationMs: 115,         // Wie lange ein Ton stabil gehalten werden muss
    pauseGapMs: 85,                // Mindestpause zwischen zwei Tönen
    legatoJumpSemitones: 1.65,     // Tonhöhensprung bei gebundenem Pfeifen ohne Pause
    pitchToleranceSemitones: 1.25, // Natürliche Toleranz beim Pfeifen/Singen
  };

  /**
   * Original-Okarina-Melodie von "Zelda's Lullaby" (Ocarina of Time):
   * 6 Töne in 2 Abschnitten: H4 – D5 – A4 | H4 – D5 – A4
   * (Internationale Notation: B4 – D5 – A4 | B4 – D5 – A4)
   * Relative Halbton-Intervalle ab Ton 1: [0, +3, -2, 0, +3, -2]
   */
  const ZELDAS_LULLABY = [
    { symbol: '◀', noteDe: 'H4', midi: 71, freq: 493.88, offset: 0,  duration: 0.72, gap: 0.06, phrase: 1 },
    { symbol: '▲', noteDe: 'D5', midi: 74, freq: 587.33, offset: 3,  duration: 0.42, gap: 0.06, phrase: 1 },
    { symbol: '▶', noteDe: 'A4', midi: 69, freq: 440.00, offset: -2, duration: 0.90, gap: 0.22, phrase: 1 },
    { symbol: '◀', noteDe: 'H4', midi: 71, freq: 493.88, offset: 0,  duration: 0.72, gap: 0.06, phrase: 2 },
    { symbol: '▲', noteDe: 'D5', midi: 74, freq: 587.33, offset: 3,  duration: 0.42, gap: 0.06, phrase: 2 },
    { symbol: '▶', noteDe: 'A4', midi: 69, freq: 440.00, offset: -2, duration: 1.05, gap: 0.08, phrase: 2 },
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
     Detects true pitched frequency (Hz) & harmonic clarity — NEVER volume only!
     ------------------------------------------------------------------------ */

  function detectPitchYIN(buffer, sampleRate) {
    const len = buffer.length;
    const halfLen = Math.floor(len / 2);

    // 1. RMS Energy Gate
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

    // 2. YIN Difference Function & Cumulative Mean Normalized Difference (CMNDF)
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

    // 3. Absolute Threshold Search (avoids octave jumping!)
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

    // Fallback to global minimum within valid pitch range if slightly above threshold
    if (bestTau === -1) {
      let minVal = 1;
      for (let tau = minTau; tau <= maxTau; tau++) {
        if (yin[tau] < minVal) {
          minVal = yin[tau];
          bestTau = tau;
        }
      }
      if (bestTau === -1 || minVal > 0.32) {
        return { freq: null, clarity: Math.max(0, 1 - minVal), rms };
      }
    }

    // 4. Parabolic Interpolation for sub-sample frequency precision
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
     3. Melody Evaluation (Interval Contour + Phrase/Section Diagnostics)
     Works accurately in any whistling octave or starting key!
     ------------------------------------------------------------------------ */

  function evaluateMelodySequence(capturedNotes) {
    if (!Array.isArray(capturedNotes) || capturedNotes.length < ZELDAS_LULLABY.length) {
      return {
        isMatch: false,
        phrase1Ok: false,
        phrase2Ok: false,
        noteResults: [],
        message: 'Die Melodie ist noch nicht vollständig.',
      };
    }

    const midis = capturedNotes.slice(0, 6).map((n) => (typeof n === 'number' ? n : n.midi));

    // Reject monotone / flat noise (Zelda's Lullaby spans 5 semitones from A4 to D5)
    const minMidi = Math.min(...midis);
    const maxMidi = Math.max(...midis);
    const hasPitchVariation = maxMidi - minMidi >= 2.4;

    // Anchor reference pitch to Note 1 (and compare every note against relative intervals [0, +3, -2, 0, +3, -2])
    const refMidi = midis[0];
    const tol = LEVEL_CONFIG.pitchToleranceSemitones;

    const noteResults = midis.map((m, idx) => {
      const expectedMidi = refMidi + ZELDAS_LULLABY[idx].offset;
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

    const phrase1Ok = noteResults[0].ok && noteResults[1].ok && noteResults[2].ok;
    const phrase2Ok = noteResults[3].ok && noteResults[4].ok && noteResults[5].ok;
    const isMatch = hasPitchVariation && phrase1Ok && phrase2Ok;

    let message = '';
    if (isMatch) {
      message = 'Die Melodie hat das Geheimnis gelüftet. Der Weg ist frei.';
    } else if (!hasPitchVariation) {
      message =
        'Die Tonhöhen waren zu gleichförmig – achte auf das Auf und Ab der Melodie (erst hoch ▲, dann tief ▶).';
    } else if (phrase1Ok && !phrase2Ok) {
      message =
        'Abschnitt 1 (Töne 1–3) war richtig! In Abschnitt 2 (Töne 4–6) passten die Tonhöhen noch nicht ganz – versuche es noch einmal.';
    } else if (!phrase1Ok && phrase2Ok) {
      message =
        'Abschnitt 2 klang schon gut, aber in Abschnitt 1 (Töne 1–3) stimmten die Tonhöhen noch nicht.';
    } else {
      message =
        'In Abschnitt 1 und Abschnitt 2 stimmte die Tonfolge noch nicht ganz. Hör dir die Melodie gerne noch einmal an.';
    }

    return { isMatch, phrase1Ok, phrase2Ok, noteResults, message };
  }

  /* ------------------------------------------------------------------------
     4. Web Audio Ocarina Synthesizer & Optional Custom Recording Player
     ------------------------------------------------------------------------ */

  const AudioEngine = (() => {
    let ctx = null;
    let customAudioAvailable = null; // null = unchecked, true/false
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

    async function checkCustomAudio() {
      if (customAudioAvailable !== null) return customAudioAvailable;
      if (!LEVEL_CONFIG.customAudioUrl) {
        customAudioAvailable = false;
        return false;
      }
      try {
        const res = await fetch(LEVEL_CONFIG.customAudioUrl, { method: 'HEAD' });
        customAudioAvailable = res.ok;
      } catch (_) {
        customAudioAvailable = false;
      }
      return customAudioAvailable;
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

    /**
     * Synthesizes a warm, breathy ceramic Ocarina note using Web Audio API:
     * Pure fundamental + gentle 2nd harmonic + soft vibrato + filtered breath air
     */
    function scheduleOcarinaNote(ac, freq, startTime, duration) {
      const master = ac.createGain();
      master.gain.setValueAtTime(0.0001, startTime);
      master.gain.linearRampToValueAtTime(0.18, startTime + 0.065);
      master.gain.setValueAtTime(0.16, startTime + Math.max(0.08, duration - 0.12));
      master.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.08);
      master.connect(ac.destination);

      // Fundamental sine (Ocarina is a Helmholtz resonator -> strong clean fundamental)
      const osc1 = ac.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, startTime);

      // Gentle 2nd harmonic warmth
      const osc2 = ac.createOscillator();
      const gain2 = ac.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, startTime);
      gain2.gain.setValueAtTime(0.032, startTime);

      // Natural expressive vibrato after attack
      const lfo = ac.createOscillator();
      const lfoGain = ac.createGain();
      lfo.frequency.setValueAtTime(5.2, startTime);
      lfoGain.gain.setValueAtTime(0, startTime);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.007, startTime + 0.22);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      // Subtle filtered air-breath transient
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
      noiseGain.gain.setValueAtTime(0.035, startTime);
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

    async function playZeldasLullaby(onNoteStart, onComplete) {
      stopDemo();
      const ac = ensureCtx();
      const hasCustom = await checkCustomAudio();

      if (hasCustom) {
        try {
          activeAudioEl = new Audio(LEVEL_CONFIG.customAudioUrl);
          activeAudioEl.volume = 0.85;
          await activeAudioEl.play();
        } catch (_) {
          // Fall back to Web Audio Ocarina if custom playback fails
        }
      }

      let offsetSec = 0.08;
      const now = ac ? ac.currentTime : 0;

      ZELDAS_LULLABY.forEach((note, idx) => {
        if (!hasCustom && ac) {
          scheduleOcarinaNote(ac, note.freq, now + offsetSec, note.duration);
        }
        const startMs = Math.round(offsetSec * 1000);
        demoTimers.push(
          window.setTimeout(() => {
            if (onNoteStart) onNoteStart(idx, note);
          }, startMs)
        );
        offsetSec += note.duration + note.gap;
      });

      demoTimers.push(
        window.setTimeout(() => {
          if (onComplete) onComplete();
        }, Math.round((offsetSec + 0.25) * 1000))
      );
    }

    function playDoorUnlockFanfare() {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;

      // Iconic magical discovery arpeggio + deep ancient stone rumble
      const chime = [493.88, 587.33, 739.99, 880.0, 987.77, 1174.66];
      chime.forEach((freq, i) => {
        scheduleOcarinaNote(ac, freq, now + i * 0.11, 0.7);
      });

      // Low stone door rumble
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
      osc.frequency.linearRampToValueAtTime(207.65, now + 0.28);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    }

    return {
      ensureCtx,
      playZeldasLullaby,
      stopDemo,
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
    phrase1: document.getElementById('phrase-1'),
    phrase2: document.getElementById('phrase-2'),
    noteSlots: Array.from(document.querySelectorAll('.note-slot')),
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
    victoryOverlay: document.getElementById('victory-overlay'),
    btnNextLevel: document.getElementById('btn-next-level'),
    btnReplayLevel: document.getElementById('btn-replay-level'),
    nextLevelStatus: document.getElementById('next-level-status'),
  };

  const state = {
    hasHeardDemo: false,
    isPlayingDemo: false,
    isListening: false,
    isSolved: false,
    attempts: 0,
    capturedNotes: [],

    // Live Microphone & Pitch Segmentation State
    micStream: null,
    micSource: null,
    analyser: null,
    timeBuffer: null,
    pitchRafId: null,

    // Note Stability & Pause Segmentation State
    candidateMidiSum: 0,
    candidateCount: 0,
    candidateStartTs: 0,
    lastLockedMidi: null,
    awaitingPauseOrJump: false,
    silenceStartTs: 0,
    inErrorCooldown: false,
    cooldownTimer: null,
  };

  /* ------------------------------------------------------------------------
     6. Responsive 16:9 Temple Stage & Magical Notes Canvas
     ------------------------------------------------------------------------ */

  const ctx2d = dom.canvas.getContext('2d');
  const dustMotes = [];
  const magicNotes = [];
  let lastCanvasTs = 0;

  function layoutTempleStage() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const ratio = 16 / 9;
    const viewRatio = vw / vh;

    let stageW;
    let stageH;
    if (viewRatio >= ratio) {
      stageW = vw * 1.16;
      stageH = stageW / ratio;
    } else {
      stageH = vh * 1.16;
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

    // 1. Floating temple dust in moonlight shaft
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

    // 2. Rising magical musical notes from the Ocarina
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
     7. UI Updates & Phase 1 (Listening to Zelda's Lullaby)
     ------------------------------------------------------------------------ */

  function setFeedback(text, mode = '') {
    dom.feedback.textContent = text;
    dom.feedback.classList.remove('is-error', 'is-success');
    if (mode === 'error') dom.feedback.classList.add('is-error');
    if (mode === 'success') dom.feedback.classList.add('is-success');
  }

  function updateProgressUI() {
    const count = state.capturedNotes.length;
    dom.progressLabel.textContent = `Fortschritt: ${count} / 6 Töne`;
    dom.progressBarWrap.setAttribute('aria-valuenow', String(count));
    dom.progressFill.style.width = `${Math.round((count / 6) * 100)}%`;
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
    dom.phrase1.classList.remove('is-phrase-ok', 'is-phrase-error');
    dom.phrase2.classList.remove('is-phrase-ok', 'is-phrase-error');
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
      setFeedback('Pfeife die 6 Töne der Melodie mit kurzen Pausen zwischen den Tönen.');
    }
  }

  function startMelodyDemo() {
    if (state.isSolved) return;

    // Pause live capture while the Ocarina plays so the mic doesn't hear the speakers!
    const wasListening = state.isListening;
    if (wasListening) {
      stopMicrophone(false);
    }

    state.isPlayingDemo = true;
    dom.root.classList.add('is-playing');
    dom.btnListen.disabled = true;
    dom.btnReplayMelody.disabled = true;
    setFeedback('Die Okarina spielt „Zelda\'s Lullaby“ (H4 – D5 – A4 · H4 – D5 – A4) …');

    AudioEngine.playZeldasLullaby(
      (idx) => {
        dom.noteSlots.forEach((s, i) => s.classList.toggle('is-demo-active', i === idx));
        spawnMagicNote(idx % 2 === 0 ? '♪' : '♫', 2);
      },
      () => {
        state.isPlayingDemo = false;
        state.hasHeardDemo = true;
        dom.root.classList.remove('is-playing');
        dom.noteSlots.forEach((s) => s.classList.remove('is-demo-active'));
        dom.btnListen.disabled = false;
        dom.btnReplayMelody.disabled = false;
        setFeedback('Aktiviere jetzt das Mikrofon und pfeife die Melodie nach.');
      }
    );
  }

  /* ------------------------------------------------------------------------
     8. Phase 2 & 3: Microphone Consent, Live Pitch Tracking & Note Capture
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
      dom.btnReplayMelody.disabled = !state.hasHeardDemo;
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
      // Disable voice-only filters so pure whistling frequencies are NOT suppressed!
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
      setFeedback('Mikrofon aktiv – pfeife jetzt die Melodie in deiner bequemen Tonlage!');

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
    // Update live readout HUD
    dom.clarityFill.style.width = `${Math.round(clarity * 100)}%`;

    if (!freq) {
      dom.liveNote.textContent = '—';
      dom.liveHz.textContent = 'Pause …';

      // Track pause between notes!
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
    const noteName = midiToGermanNoteName(midi);
    dom.liveNote.textContent = noteName;
    dom.liveHz.textContent = `${Math.round(freq)} Hz`;
    state.silenceStartTs = 0;

    if (state.inErrorCooldown || state.isSolved) return;

    // If we already locked a note, require EITHER a pause OR a clear legato pitch jump
    if (state.awaitingPauseOrJump && state.lastLockedMidi !== null) {
      if (Math.abs(midi - state.lastLockedMidi) < LEVEL_CONFIG.legatoJumpSemitones) {
        return;
      }
      // Clear pitch jump detected -> begin stabilizing the new note!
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
    if (Math.abs(midi - avgMidi) <= 0.9) {
      state.candidateMidiSum += midi;
      state.candidateCount += 1;

      if (nowTs - state.candidateStartTs >= LEVEL_CONFIG.stableDurationMs) {
        const finalMidi = state.candidateMidiSum / state.candidateCount;
        const finalFreq = 440 * Math.pow(2, (finalMidi - 69) / 12);
        lockCapturedNote(finalMidi, finalFreq);
      }
    } else {
      // Pitch shifted before stabilizing -> start fresh candidate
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
    if (state.isSolved || state.capturedNotes.length >= 6) return;

    const noteObj = {
      midi,
      freq,
      noteName: midiToGermanNoteName(midi),
    };

    state.capturedNotes.push(noteObj);
    state.lastLockedMidi = midi;
    state.awaitingPauseOrJump = true;
    state.candidateCount = 0;
    state.candidateMidiSum = 0;
    state.candidateStartTs = 0;

    spawnMagicNote('♪', 1);
    updateProgressUI();

    if (state.capturedNotes.length === 3) {
      // Mid-point encouragement after Abschnitt 1
      const p1Diff1 = Math.abs((state.capturedNotes[1].midi - state.capturedNotes[0].midi) - 3);
      const p1Diff2 = Math.abs((state.capturedNotes[2].midi - state.capturedNotes[0].midi) - (-2));
      if (p1Diff1 <= LEVEL_CONFIG.pitchToleranceSemitones && p1Diff2 <= LEVEL_CONFIG.pitchToleranceSemitones) {
        dom.phrase1.classList.add('is-phrase-ok');
        setFeedback('Abschnitt 1 klingt super! Jetzt Abschnitt 2 (Töne 4–6) …', 'success');
      } else {
        setFeedback('Noch 3 Töne für Abschnitt 2 …');
      }
    }

    if (state.capturedNotes.length === 6) {
      finalizeAttempt();
    }
  }

  function finalizeAttempt() {
    const result = evaluateMelodySequence(state.capturedNotes);

    dom.phrase1.classList.toggle('is-phrase-ok', result.phrase1Ok);
    dom.phrase1.classList.toggle('is-phrase-error', !result.phrase1Ok);
    dom.phrase2.classList.toggle('is-phrase-ok', result.phrase2Ok);
    dom.phrase2.classList.toggle('is-phrase-error', !result.phrase2Ok);

    result.noteResults.forEach((nr, idx) => {
      const slot = dom.noteSlots[idx];
      if (!slot) return;
      slot.classList.toggle('is-match', nr.ok);
      slot.classList.toggle('is-mismatch', !nr.ok);
      const det = document.getElementById(`detected-${idx}`);
      if (det && !nr.ok) {
        det.textContent = nr.direction === 'high' ? `${state.capturedNotes[idx].noteName} ↑` : `${state.capturedNotes[idx].noteName} ↓`;
      }
    });

    if (result.isMatch) {
      triggerVictorySequence();
    } else {
      AudioEngine.playSoftErrorCue();
      setFeedback(result.message, 'error');
      state.inErrorCooldown = true;

      // Keep feedback visible briefly, then automatically prepare the next attempt
      state.cooldownTimer = window.setTimeout(() => {
        state.attempts += 1;
        dom.attemptLabel.textContent = `Versuch ${state.attempts}`;
        state.inErrorCooldown = false;
        state.capturedNotes = [];
        resetPitchSegmentation();
        clearPhraseStates();
        updateProgressUI();
        if (state.isListening) {
          setFeedback('Neuer Versuch bereit – pfeife die Melodie noch einmal von vorn.');
        }
      }, 2800);
    }
  }

  /* ------------------------------------------------------------------------
     9. Victory Sequence (Glowing Ocarina, Altar, Notes & Sliding Stone Door!)
     ------------------------------------------------------------------------ */

  function triggerVictorySequence() {
    if (state.isSolved) return;
    state.isSolved = true;
    stopMicrophone(false);

    dom.root.classList.add('is-solved');
    setFeedback('„Die Melodie hat das Geheimnis gelüftet. Der Weg ist frei.“', 'success');
    dom.hintText.textContent = '„Die Melodie hat das Geheimnis gelüftet. Der Weg ist frei.“';

    AudioEngine.playDoorUnlockFanfare();

    // Burst of rising luminous musical notes
    spawnMagicNote(null, 14);
    window.setTimeout(() => spawnMagicNote(null, 12), 650);
    window.setTimeout(() => spawnMagicNote(null, 10), 1400);

    // Rumble & slowly slide the heavy stone double doors open!
    window.setTimeout(() => {
      dom.root.classList.add('is-rumbling', 'door-opening');
    }, 450);

    window.setTimeout(() => {
      dom.root.classList.remove('is-rumbling');
    }, 2700);

    // Reveal the clean completion card after the player watches the stone doors open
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
        detail: { completedLevel: 3, melody: "Zelda's Lullaby" },
      })
    );

    dom.nextLevelStatus.textContent =
      'Das Tor zu Rätsel 4 ist bereit – sobald das nächste Kapitel erstellt ist, geht deine Reise hier direkt weiter.';
  }

  function restartLevel3() {
    AudioEngine.stopDemo();
    stopMicrophone(false);
    clearCurrentAttempt(true);

    state.isSolved = false;
    state.attempts = 0;
    dom.root.classList.remove('is-solved', 'door-opening', 'is-rumbling', 'victory-shown', 'is-playing');
    dom.victoryOverlay.setAttribute('aria-hidden', 'true');
    dom.attemptLabel.textContent = 'Bereit';
    dom.nextLevelStatus.textContent = '';
    dom.hintText.textContent =
      '„Manche Geheimnisse lassen sich nicht mit Worten öffnen. Nur die richtige Melodie kann den Weg freigeben.“';
    setFeedback('Höre dir zuerst die Melodie der Okarina an und pfeife sie anschließend nach.');
    updateProgressUI();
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
    dom.btnNextLevel.addEventListener('click', proceedToNextLevel);
    dom.btnReplayLevel.addEventListener('click', restartLevel3);
  }

  function init() {
    initTempleDust();
    layoutTempleStage();
    updateProgressUI();
    bindEvents();
    requestAnimationFrame(renderTempleCanvas);
  }

  // Public API for integration & DSP verification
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
    // Pure DSP & verification exports for automated pitch & melody testing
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
