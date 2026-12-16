/* ==========================================================================
   Level 2: Das vergessene Passwort – Escape Room Puzzle
   100% Standalone Vanilla JS – No external dependencies or Level 1 coupling
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Configuration & Level 3 Integration Hook
     ------------------------------------------------------------------------ */

  const LEVEL_CONFIG = {
    expectedPassword: 'mond',
    nextLevelUrl: '../level3/index.html',
  };

  /**
   * Die vier logisch verknüpften Spuren (ergeben kombiniert I -> II -> III -> IV = M-O-N-D).
   * Jedes Objekt im Raum gibt einen nachvollziehbaren physischen/visuellen Hinweis.
   */
  const CLUES = {
    1: {
      roman: 'I',
      source: 'Blaues Buch im Regal',
      riddle:
        'Drei unterstrichene Worte auf der markierten Seite: „Meere · Mitternacht · Magie“ – ihr gemeinsamer Anfangsbuchstabe ist Zeichen I.',
    },
    2: {
      roman: 'II',
      source: 'Gemälde an der Wand',
      riddle:
        'Auf dem Gemälde leuchtet ein perfekter goldener Ring (○). Der Buchstabe, der genau diese Form hat, ist Zeichen II.',
    },
    3: {
      roman: 'III',
      source: 'Regenfenster',
      riddle:
        'Im Frost ist ein Kompass eingeritzt (O · S · W sichtbar) – die oberste Himmelsrichtung (?) fehlt und gibt Zeichen III.',
    },
    4: {
      roman: 'IV',
      source: 'Zettel im Licht der Lampe',
      riddle:
        'In goldener Geheimtinte leuchtet die Reihe: A (1) · B (2) · C (3) · ? (4) – der vierte Buchstabe des Alphabets ist Zeichen IV.',
    },
  };

  const SHELF_BOOKS = [
    {
      mark: '✦',
      title: 'Sternenatlas',
      isClue: false,
      text: 'Vergilbte Sternenkarten aus dem 19. Jahrhundert. Am Rand ist eine kleine Skizze des Steinbocks eingezeichnet – eine Erinnerung an deinen Weg hierher.',
    },
    {
      mark: '◈',
      title: 'Tagebuch',
      isClue: false,
      text: 'Eintrag des Besitzers: „Ich habe die empfindliche Bernstein-Glühbirne meiner Schreibtischlampe sicher im Geheimfach des Globus verschlossen. Den kleinen Messingschlüssel bewahre ich bei meinem Ledersessel auf.“',
    },
    {
      mark: 'I',
      title: 'Himmelskunde',
      isClue: true,
      text: CLUES[1].riddle,
    },
    {
      mark: '❖',
      title: 'Alte Briefe',
      isClue: false,
      text: 'Ein Bündel Briefe mit Wachssiegel. Obenauf liegt eine kurze Zeile: „Falls du das Passwort vergessen hast – lies zuerst den Zettel neben dem Laptop auf dem Schreibtisch.“',
    },
    {
      mark: '✧',
      title: 'Notizen',
      isClue: false,
      text: 'Skizzen über wärmeempfindliche Geheimtinte: „Sie bleibt auf dem Papier völlig unsichtbar, bis das warme Licht einer Bernstein-Glühbirne direkt darauf fällt.“',
    },
  ];

  /* ------------------------------------------------------------------------
     2. Subtle Web Audio Soundscape (Zero External Files)
     ------------------------------------------------------------------------ */

  const SoundFX = (() => {
    let ctx = null;
    let enabled = true;

    function getCtx() {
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

    function tone(freq, dur = 0.28, vol = 0.045, type = 'sine', delay = 0) {
      const ac = getCtx();
      if (!ac) return;
      const now = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    }

    return {
      toggle() {
        enabled = !enabled;
        return enabled;
      },
      click() {
        tone(420, 0.12, 0.032, 'triangle');
      },
      lampSwitch(on) {
        tone(on ? 540 : 320, 0.14, 0.045, 'triangle');
        tone(on ? 720 : 240, 0.18, 0.025, 'sine', 0.04);
      },
      clueFound() {
        [523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.48, 0.042, 'sine', i * 0.08));
      },
      error() {
        tone(220, 0.22, 0.048, 'triangle');
        tone(185, 0.3, 0.042, 'triangle', 0.1);
      },
      unlock() {
        [392.0, 493.88, 587.33, 783.99, 1046.5].forEach((f, i) =>
          tone(f, 1.4, 0.048, 'sine', i * 0.09)
        );
      },
    };
  })();

  /* ------------------------------------------------------------------------
     3. DOM References & Game State
     ------------------------------------------------------------------------ */

  const dom = {
    root: document.getElementById('level2-root'),
    viewport: document.getElementById('room-viewport'),
    stage: document.getElementById('room-stage'),
    canvas: document.getElementById('atmosphere-canvas'),
    bannerText: document.getElementById('banner-text'),
    toast: document.getElementById('room-toast'),
    btnJournal: document.getElementById('btn-journal'),
    inventoryPill: document.getElementById('inventory-pill'),
    inventoryIcon: document.getElementById('inventory-icon'),
    inventoryText: document.getElementById('inventory-text'),
    btnSound: document.getElementById('btn-sound'),
    clueDots: Array.from(document.querySelectorAll('.clue-dot')),
    hotspots: Array.from(document.querySelectorAll('.hotspot')),
    dockButtons: Array.from(document.querySelectorAll('.dock-btn')),
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalBody: document.getElementById('modal-body'),
    btnModalClose: document.getElementById('btn-modal-close'),
    completeOverlay: document.getElementById('complete-overlay'),
    btnNextLevel: document.getElementById('btn-next-level'),
    btnReplay: document.getElementById('btn-replay-level'),
    nextLevelStatus: document.getElementById('next-level-status'),
  };

  const state = {
    hasKey: false,
    globeUnlocked: false,
    hasBulb: false,
    bulbInserted: false,
    lampOn: false,
    windowWiped: false,
    paintingFlipped: false,
    selectedBookIndex: null,
    discoveredClues: new Set(),
    inspectedObjects: new Set(),
    solved: false,
    activeModal: null,
    toastTimer: null,
  };

  /* ------------------------------------------------------------------------
     4. Responsive 16:9 Stage Layout (Fullscreen Desktop / Pannable Portrait)
     ------------------------------------------------------------------------ */

  function layoutRoomStage() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const ratio = 16 / 9;
    const viewRatio = vw / vh;

    if (viewRatio < 1.15) {
      // Portrait / narrow tablet: keep full height, allow horizontal pan across room
      const stageH = vh;
      const stageW = Math.round(stageH * ratio);
      dom.stage.style.width = `${stageW}px`;
      dom.stage.style.height = `${stageH}px`;
      dom.viewport.classList.add('is-pannable');
      // Center initial scroll on the desk & laptop
      if (!dom.viewport.dataset.centeredOnce) {
        dom.viewport.scrollLeft = Math.max(0, (stageW - vw) / 2);
        dom.viewport.dataset.centeredOnce = '1';
      }
    } else {
      dom.viewport.classList.remove('is-pannable');
      let stageW;
      let stageH;
      if (viewRatio >= ratio) {
        stageW = vw;
        stageH = vw / ratio;
      } else {
        stageH = vh;
        stageW = vh * ratio;
      }
      dom.stage.style.width = `${Math.round(stageW)}px`;
      dom.stage.style.height = `${Math.round(stageH)}px`;
    }

    resizeAtmosphereCanvas();
  }

  /* ------------------------------------------------------------------------
     5. Ambient Rain & Floating Warm Lamp Dust Motes
     ------------------------------------------------------------------------ */

  const atmoCtx = dom.canvas.getContext('2d');
  const rainDrops = [];
  const dustMotes = [];
  let lastFrame = 0;

  function initAtmosphereParticles() {
    rainDrops.length = 0;
    dustMotes.length = 0;

    // Rain streaks confined cleanly to the two rainy window rectangles
    for (let i = 0; i < 65; i++) {
      const inLeftWindow = i < 22;
      rainDrops.push({
        x: inLeftWindow ? 0.01 + Math.random() * 0.11 : 0.275 + Math.random() * 0.19,
        y: 0.08 + Math.random() * 0.48,
        len: 10 + Math.random() * 14,
        speed: 0.34 + Math.random() * 0.26,
        alpha: 0.14 + Math.random() * 0.22,
        leftWin: inLeftWindow,
      });
    }

    // Subtle golden dust motes floating near the desk lamp
    for (let i = 0; i < 26; i++) {
      dustMotes.push({
        x: 0.46 + Math.random() * 0.24,
        y: 0.38 + Math.random() * 0.3,
        r: 0.9 + Math.random() * 1.6,
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.004 - Math.random() * 0.008,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function resizeAtmosphereCanvas() {
    const w = dom.stage.clientWidth || 1;
    const h = dom.stage.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dom.canvas.width = Math.round(w * dpr);
    dom.canvas.height = Math.round(h * dpr);
    atmoCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function renderAtmosphere(ts) {
    const dt = lastFrame ? Math.min((ts - lastFrame) / 1000, 0.05) : 0.016;
    lastFrame = ts;

    const w = dom.stage.clientWidth;
    const h = dom.stage.clientHeight;
    atmoCtx.clearRect(0, 0, w, h);

    // 1. Rain streaks outside windows
    atmoCtx.lineWidth = 1;
    for (let i = 0; i < rainDrops.length; i++) {
      const r = rainDrops[i];
      r.y += r.speed * dt;
      r.x -= r.speed * 0.08 * dt;
      const maxY = r.leftWin ? 0.58 : 0.55;
      const minY = r.leftWin ? 0.07 : 0.16;
      if (r.y > maxY) {
        r.y = minY;
        r.x = r.leftWin ? 0.01 + Math.random() * 0.11 : 0.275 + Math.random() * 0.19;
      }
      const px = r.x * w;
      const py = r.y * h;
      atmoCtx.strokeStyle = `rgba(182, 206, 236, ${r.alpha.toFixed(3)})`;
      atmoCtx.beginPath();
      atmoCtx.moveTo(px, py);
      atmoCtx.lineTo(px - 2, py + r.len);
      atmoCtx.stroke();
    }

    // 2. Warm floating dust motes in lamp beam
    const lampBoost = state.lampOn ? 1.55 : 0.72;
    const t = ts * 0.001;
    for (let i = 0; i < dustMotes.length; i++) {
      const m = dustMotes[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < 0.36 || m.x < 0.44 || m.x > 0.72) {
        m.x = 0.5 + Math.random() * 0.18;
        m.y = 0.64 + Math.random() * 0.06;
      }
      const alpha = (0.14 + 0.18 * Math.sin(t * 1.4 + m.phase)) * lampBoost;
      atmoCtx.fillStyle = `rgba(255, 224, 152, ${Math.min(0.65, Math.max(0, alpha)).toFixed(3)})`;
      atmoCtx.beginPath();
      atmoCtx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      atmoCtx.fill();
    }

    requestAnimationFrame(renderAtmosphere);
  }

  /* ------------------------------------------------------------------------
     6. Clue Tracking, HUD & Toast Feedback
     ------------------------------------------------------------------------ */

  function markObjectInspected(objId) {
    state.inspectedObjects.add(objId);
    const btn = dom.hotspots.find((el) => el.dataset.object === objId);
    if (btn) btn.classList.add('is-inspected');
  }

  function registerClue(clueNumber, objectId) {
    const isNew = !state.discoveredClues.has(clueNumber);
    state.discoveredClues.add(clueNumber);

    const dot = dom.clueDots.find((d) => Number(d.dataset.clue) === clueNumber);
    if (dot) dot.classList.add('is-found');

    const hotspot = dom.hotspots.find((el) => el.dataset.object === objectId);
    if (hotspot) hotspot.classList.add('is-clue-found');

    const dockBtn = dom.dockButtons.find((b) => b.dataset.object === objectId);
    if (dockBtn) dockBtn.classList.add('is-done');

    if (isNew) {
      SoundFX.clueFound();
      const count = state.discoveredClues.size;
      if (count < 4) {
        showToast(`Spur ${CLUES[clueNumber].roman} entdeckt (${count}/4) – im Notizbuch gespeichert.`);
      } else {
        showToast('Alle 4 Spuren entdeckt! Kombiniere die Zeichen I–IV am Laptop.');
        dom.bannerText.textContent =
          'Alle vier Spuren wurden gefunden. Kombiniere sie in der richtigen Reihenfolge am Laptop.';
      }
    }
  }

  function showToast(msg) {
    if (state.toastTimer) clearTimeout(state.toastTimer);
    dom.toast.textContent = msg;
    dom.toast.classList.add('is-visible');
    state.toastTimer = window.setTimeout(() => {
      dom.toast.classList.remove('is-visible');
    }, 3600);
  }

  function updateInventoryUI() {
    if (state.hasBulb && !state.bulbInserted) {
      dom.inventoryPill.classList.add('is-visible');
      dom.inventoryIcon.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 18h6"></path>
          <path d="M10 22h4"></path>
          <path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"></path>
        </svg>
      `;
      dom.inventoryText.textContent = 'Bernstein-Glühbirne';
    } else if (state.hasKey && !state.globeUnlocked) {
      dom.inventoryPill.classList.add('is-visible');
      dom.inventoryIcon.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="7.5" cy="15.5" r="5.5"></circle>
          <path d="M21 2l-9.6 9.6"></path>
          <path d="M15.5 7.5l3 3L22 7l-3-3"></path>
        </svg>
      `;
      dom.inventoryText.textContent = 'Messingschlüssel';
    } else {
      dom.inventoryPill.classList.remove('is-visible');
      dom.inventoryIcon.innerHTML = '';
      dom.inventoryText.textContent = '';
    }
  }

  /* ------------------------------------------------------------------------
     7. Modal System & Interactive Object Handlers
     ------------------------------------------------------------------------ */

  function openModal(name, htmlContent, onMount) {
    state.activeModal = name;
    dom.modalBody.innerHTML = htmlContent;
    dom.modalBackdrop.classList.add('is-open');
    dom.modalBackdrop.setAttribute('aria-hidden', 'false');
    if (typeof onMount === 'function') onMount();
  }

  function closeModal() {
    state.activeModal = null;
    dom.modalBackdrop.classList.remove('is-open');
    dom.modalBackdrop.setAttribute('aria-hidden', 'true');
  }

  // --- Object 1: Alter Laptop (Password System) ---
  function openLaptopModal() {
    markObjectInspected('laptop');
    SoundFX.click();

    if (state.solved) {
      openModal(
        'laptop',
        `
        <span class="modal-kicker">Schreibtisch · Entsperrt</span>
        <h2 id="modal-title" class="modal-title">Alter Laptop</h2>
        <div class="laptop-bezel">
          <div class="laptop-screen">
            <div class="laptop-lock-icon is-unlocked">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 9.9-1"></path>
              </svg>
            </div>
            <div class="laptop-user">Zugang gewährt</div>
            <p class="laptop-sub">Passwort „MOND“ akzeptiert</p>
            <div class="laptop-unlocked-msg">
              Die geheime Nachricht wurde entschlüsselt. Der Weg zum nächsten Kapitel ist geöffnet.
            </div>
            <button id="btn-open-complete" class="action-btn action-btn-gold" type="button">
              <span>Weiter zum Abschluss</span>
            </button>
          </div>
        </div>
        `,
        () => {
          const btn = document.getElementById('btn-open-complete');
          if (btn) {
            btn.addEventListener('click', () => {
              closeModal();
              showCompleteOverlay();
            });
          }
        }
      );
      return;
    }

    openModal(
      'laptop',
      `
      <span class="modal-kicker">Schreibtisch · Gesperrt</span>
      <h2 id="modal-title" class="modal-title">Alter Laptop</h2>
      <div class="laptop-bezel">
        <div class="laptop-screen">
          <div id="laptop-lock-icon" class="laptop-lock-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
          </div>
          <div class="laptop-user">Archiv-Terminal</div>
          <p class="laptop-sub">Passwort-Hinweis: „Mein 4-Buchstaben-Code – die Reihenfolge liegt auf dem Zettel direkt rechts neben diesem Laptop.“</p>
          <form id="laptop-password-form" class="password-form" autocomplete="off" novalidate>
            <div class="password-row">
              <input
                id="laptop-password-input"
                class="password-input"
                type="text"
                maxlength="24"
                placeholder="Passwort eingeben …"
                aria-label="Passwort für den Laptop eingeben"
                spellcheck="false"
              >
              <button class="action-btn action-btn-gold" type="submit">Entsperren</button>
            </div>
            <p id="laptop-password-error" class="password-error" role="alert" aria-live="polite"></p>
          </form>
        </div>
      </div>
      `,
      () => {
        const form = document.getElementById('laptop-password-form');
        const input = document.getElementById('laptop-password-input');
        const err = document.getElementById('laptop-password-error');
        const lockIcon = document.getElementById('laptop-lock-icon');

        if (window.innerWidth > 720) {
          window.setTimeout(() => input.focus(), 120);
        }

        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const val = input.value.trim().toLowerCase();

          if (!val) {
            SoundFX.error();
            err.textContent = 'Bitte gib ein Passwort ein.';
            shakeInput(input);
            return;
          }

          if (val === LEVEL_CONFIG.expectedPassword) {
            err.textContent = '';
            state.solved = true;
            dom.root.classList.add('is-solved');
            SoundFX.unlock();

            try {
              window.localStorage.setItem('escapeRoom_level2_solved', 'true');
            } catch (_) {
              // Ignore storage errors
            }

            lockIcon.classList.add('is-unlocked');
            lockIcon.innerHTML = `
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 9.9-1"></path>
              </svg>
            `;

            form.innerHTML = `
              <div class="laptop-unlocked-msg">
                <strong>Zugang gewährt!</strong><br>
                Das vergessene Passwort wurde entschlüsselt – der Laptop öffnet eine verborgene Nachricht.
              </div>
              <button id="btn-proceed-complete" class="action-btn action-btn-gold" type="button">
                <span>Nachricht öffnen</span>
              </button>
            `;

            dom.bannerText.textContent =
              'Der Laptop ist entsperrt! Öffne die entschlüsselte Nachricht, um fortzufahren.';

            const proceedBtn = document.getElementById('btn-proceed-complete');
            proceedBtn.addEventListener('click', () => {
              closeModal();
              showCompleteOverlay();
            });
          } else {
            SoundFX.error();
            err.textContent = 'Zugriff verweigert – dieses Passwort stimmt nicht. Kombiniere die vier Spuren im Raum.';
            shakeInput(input);
            input.select();
          }
        });
      }
    );
  }

  function shakeInput(el) {
    el.classList.remove('is-shake');
    void el.offsetWidth;
    el.classList.add('is-shake');
  }

  // --- Object 2: Geheimnisvoller Zettel auf dem Schreibtisch (Master Order + Clue IV under Lamp Light) ---
  function openNoteModal() {
    markObjectInspected('note');
    SoundFX.click();

    if (state.lampOn) {
      registerClue(4, 'note');
    }

    const inkSection = state.lampOn
      ? `
        <div class="invisible-ink-box is-revealed">
          <span class="modal-kicker" style="margin-bottom:6px;">Im warmen Licht der Lampe sichtbar geworden · Spur IV</span>
          <p class="ink-riddle">
            „Das vierte Zeichen ist der vierte Buchstabe des Alphabets – gemeinsam ergeben I bis IV den stillen Begleiter der Nacht:“
          </p>
          <div class="ink-alphabet" aria-label="Alphabetreihe A, B, C, Fragezeichen">
            <span class="ink-letter">A</span>
            <span class="ink-letter">B</span>
            <span class="ink-letter">C</span>
            <span class="ink-letter is-mystery">?</span>
          </div>
        </div>
      `
      : `
        <div class="invisible-ink-box is-hidden-ink">
          <p class="ink-hint">
            Am unteren Rand des Papiers sind blasse Linien aus wärmeempfindlicher Geheimtinte zu erahnen …<br>
            <em>Schalte die Schreibtischlampe direkt daneben ein, um Spur IV sichtbar zu machen.</em>
          </p>
        </div>
      `;

    openModal(
      'note',
      `
      <span class="modal-kicker">Schreibtisch · Handgeschriebener Zettel</span>
      <h2 id="modal-title" class="modal-title">Erinnerung an mein Passwort</h2>
      <div class="parchment-card">
        <p class="parchment-lead">
          „Falls ich mein Passwort vergesse: Vier einzelne Buchstaben ergeben mein Wort – genau in dieser Reihenfolge:“
        </p>
        <ul class="parchment-list">
          <li><span class="roman-badge">I.</span><span>Im <strong>blauen Buch</strong> im großen Bücherregal (markierte Seite)</span></li>
          <li><span class="roman-badge">II.</span><span>Hinter dem <strong>Finsternis-Gemälde</strong> links an der Wand</span></li>
          <li><span class="roman-badge">III.</span><span>Auf dem beschlagenen <strong>Regenfenster</strong> hinter dem Schreibtisch</span></li>
          <li><span class="roman-badge">IV.</span><span>Direkt unten auf diesem Blatt – sobald die <strong>Schreibtischlampe</strong> leuchtet</span></li>
        </ul>
        ${inkSection}
      </div>
      `
    );
  }

  // --- Object 3: Schreibtischlampe (Requires finding the missing Amber Bulb first!) ---
  function handleLampInteraction() {
    markObjectInspected('lamp');

    // If the bulb is already installed, clicking simply toggles the warm light
    if (state.bulbInserted) {
      state.lampOn = !state.lampOn;
      dom.root.classList.toggle('lamp-active', state.lampOn);
      SoundFX.lampSwitch(state.lampOn);
      if (state.lampOn) {
        showToast('Die Schreibtischlampe leuchtet wieder warm auf den Zettel.');
      } else {
        showToast('Die Schreibtischlampe wurde ausgeschaltet.');
      }
      return;
    }

    // Bulb not yet installed -> open tactile inspection modal
    SoundFX.click();

    const actionHtml = state.hasBulb
      ? `
        <div class="item-banner-box">
          <p style="font-size:0.92rem; color: var(--text-main);">
            Du hast die passende <strong>Bernstein-Glühbirne</strong> gefunden!
          </p>
          <button id="btn-insert-bulb" class="action-btn action-btn-gold" type="button">
            Glühbirne einsetzen &amp; einschalten
          </button>
        </div>
      `
      : `
        <div class="item-banner-box">
          <p style="font-size:0.9rem; color: var(--text-muted); line-height:1.5;">
            Der Schalter klickt hohl – die Fassung unter dem Messingschirm ist <strong>leer</strong>.
          </p>
          <div class="lead-hint-tag">
            Gravur am Lampenfuß: „Ersatz-Glühbirne sicher im Geheimfach des <strong>antiken Globus</strong> (rechtes Regal) verschlossen.“
          </div>
        </div>
      `;

    openModal(
      'lamp',
      `
      <span class="modal-kicker">Schreibtisch · Messinglampe</span>
      <h2 id="modal-title" class="modal-title">Die dunkle Schreibtischlampe</h2>
      <p class="modal-intro">
        Eine schwere antike Messinglampe steht direkt neben dem geheimnisvollen Zettel. Doch als du den Schalter drückst, bleibt sie dunkel.
      </p>
      ${actionHtml}
      `,
      () => {
        const insertBtn = document.getElementById('btn-insert-bulb');
        if (insertBtn) {
          insertBtn.addEventListener('click', () => {
            state.bulbInserted = true;
            state.lampOn = true;
            dom.root.classList.add('lamp-active');
            updateInventoryUI();
            SoundFX.lampSwitch(true);
            SoundFX.clueFound();

            const lampHotspot = dom.hotspots.find((el) => el.dataset.object === 'lamp');
            if (lampHotspot) lampHotspot.classList.add('is-clue-found');
            const lampDock = dom.dockButtons.find((b) => b.dataset.object === 'lamp');
            if (lampDock) lampDock.classList.add('is-done');

            closeModal();
            showToast(
              'Die Bernstein-Glühbirne leuchtet warm auf den Schreibtisch – schau dir jetzt den Zettel noch einmal an!'
            );
          });
        }
      }
    );
  }

  // --- Object 4: Bücherregal (Interactive 5-Book Shelf -> Clue I) ---
  function openBookshelfModal() {
    markObjectInspected('bookshelf');
    SoundFX.click();

    const spinesHtml = SHELF_BOOKS.map(
      (book, idx) => `
        <button
          type="button"
          class="book-spine ${state.selectedBookIndex === idx ? 'is-selected' : ''}"
          data-book="${idx}"
          aria-label="Buch ${book.title} herausziehen"
        >
          <span class="spine-mark">${book.mark}</span>
          <span class="spine-title">${book.title}</span>
        </button>
      `
    ).join('');

    const initialDetail =
      state.selectedBookIndex !== null
        ? renderBookDetail(SHELF_BOOKS[state.selectedBookIndex])
        : '<p style="color: var(--text-muted);">Wähle eines der alten Bücher aus dem Regal aus, um es genauer zu untersuchen.</p>';

    openModal(
      'bookshelf',
      `
      <span class="modal-kicker">Rechte Wand · Altes Bücherregal</span>
      <h2 id="modal-title" class="modal-title">Verborgenes zwischen alten Seiten</h2>
      <p class="modal-intro">
        Fünf abgegriffene Bände stehen besonders locker im Regal. Ziehe sie heraus, um nach einer Spur zu suchen.
      </p>
      <div class="shelf-row" id="shelf-row">${spinesHtml}</div>
      <div class="book-detail-box" id="book-detail-box">${initialDetail}</div>
      `,
      () => {
        const detailBox = document.getElementById('book-detail-box');
        const buttons = Array.from(document.querySelectorAll('.book-spine'));
        buttons.forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.book);
            state.selectedBookIndex = idx;
            buttons.forEach((b) => b.classList.toggle('is-selected', b === btn));

            const book = SHELF_BOOKS[idx];
            detailBox.innerHTML = renderBookDetail(book);

            if (book.isClue) {
              registerClue(1, 'bookshelf');
            } else {
              SoundFX.click();
            }
          });
        });
      }
    );
  }

  function renderBookDetail(book) {
    if (book.isClue) {
      return `
        <span class="modal-kicker" style="margin-bottom:6px;">Markierte Seite im blauen Buch · Spur I</span>
        <p style="color: var(--text-muted); font-size:0.9rem; margin-bottom:4px;">
          Auf der aufgeschlagenen Seite wurden drei Worte dick unterstrichen:
        </p>
        <div class="book-underlined-words">
          <span>Meere</span>
          <span>Mitternacht</span>
          <span>Magie</span>
        </div>
        <p class="riddle-quote" style="font-size:1.06rem; text-align:center;">
          „Alle drei beginnen mit demselben Buchstaben – das ist mein erstes Zeichen (I).“
        </p>
      `;
    }
    return `
      <strong style="display:block; margin-bottom:4px; color: var(--gold-soft);">${book.title}</strong>
      <p style="color: var(--text-muted);">${book.text}</p>
    `;
  }

  // --- Object 5: Gemälde an der Wand (3D Flip Frame -> Clue II) ---
  function openPaintingModal() {
    markObjectInspected('painting');
    SoundFX.click();

    openModal(
      'painting',
      `
      <span class="modal-kicker">Linke Wand · Ölgemälde</span>
      <h2 id="modal-title" class="modal-title">Das Gemälde der Finsternis</h2>
      <p class="modal-intro">
        Ein dunkles Ölgemälde zeigt einen leuchtenden Ring am Nachthimmel. Der Rahmen hängt auffällig locker an seinem Haken …
      </p>
      <div class="painting-scene">
        <div id="painting-card" class="painting-card ${state.paintingFlipped ? 'is-flipped' : ''}">
          <div class="painting-face painting-front">
            <div class="eclipse-art" aria-hidden="true"></div>
            <span class="painting-plaque">II · ECLIPSE</span>
          </div>
          <div class="painting-face painting-back">
            <div class="chalk-circle" aria-hidden="true"></div>
            <span class="modal-kicker" style="margin-bottom:6px;">Rückseite des Rahmens · Spur II</span>
            <p class="riddle-quote">
              „Schau dir den vollkommenen goldenen Ring auf der Vorderseite genau an – welcher Buchstabe sieht genauso aus wie dieser Kreis?“
            </p>
          </div>
        </div>
      </div>
      <div class="modal-actions-center">
        <button id="btn-flip-painting" class="action-btn action-btn-gold" type="button">
          ${state.paintingFlipped ? 'Vorderseite ansehen' : 'Rahmen anheben & Rückseite ansehen'}
        </button>
      </div>
      `,
      () => {
        const card = document.getElementById('painting-card');
        const flipBtn = document.getElementById('btn-flip-painting');

        flipBtn.addEventListener('click', () => {
          state.paintingFlipped = !state.paintingFlipped;
          card.classList.toggle('is-flipped', state.paintingFlipped);
          flipBtn.textContent = state.paintingFlipped
            ? 'Vorderseite ansehen'
            : 'Rahmen anheben & Rückseite ansehen';

          if (state.paintingFlipped) {
            registerClue(2, 'painting');
          } else {
            SoundFX.click();
          }
        });
      }
    );
  }

  // --- Object 6: Regenfenster (Interactive Condensation Wipe -> Clue III) ---
  function openWindowModal() {
    markObjectInspected('window');
    SoundFX.click();

    openModal(
      'window',
      `
      <span class="modal-kicker">Fensterfront · Nachtregen</span>
      <h2 id="modal-title" class="modal-title">Das beschlagene Regenfenster</h2>
      <p class="modal-intro">
        Regentropfen laufen über die dunkle Scheibe. Im dichten Beschlag schimmert feine Schrift …
      </p>
      <div id="window-pane" class="window-pane ${state.windowWiped ? 'is-wiped' : ''}">
        <div id="window-fog" class="window-fog">
          <p>Die Scheibe ist dicht beschlagen. Wische oder klicke, um den Beschlag zu entfernen.</p>
          <button id="btn-wipe-window" class="action-btn action-btn-gold" type="button">
            Scheibe freiwischen
          </button>
        </div>
        <div class="window-riddle-wrap">
          <span class="modal-kicker" style="margin-bottom:6px;">In den Frost gezeichnet · Spur III</span>
          <svg class="compass-rose" viewBox="0 0 120 120" fill="none" aria-label="Kompass mit fehlender oberster Himmelsrichtung">
            <circle cx="60" cy="60" r="44" stroke="rgba(184,216,255,0.35)" stroke-width="1.4" />
            <circle cx="60" cy="60" r="3" fill="#ffe69c" />
            <!-- North arrow highlighted -->
            <polygon points="60,24 54,54 60,48 66,54" fill="#ffe69c" />
            <polygon points="60,96 55,66 60,72 65,66" fill="rgba(184,216,255,0.4)" />
            <polygon points="96,60 66,55 72,60 66,65" fill="rgba(184,216,255,0.4)" />
            <polygon points="24,60 54,55 48,60 54,65" fill="rgba(184,216,255,0.4)" />
            <!-- Labels: ? at top, O right, S bottom, W left -->
            <text x="60" y="16" text-anchor="middle" fill="#ffe69c" font-family="Cinzel, serif" font-size="16" font-weight="700">?</text>
            <text x="108" y="65" text-anchor="middle" fill="rgba(210,232,255,0.82)" font-family="Cinzel, serif" font-size="13">O</text>
            <text x="60" y="114" text-anchor="middle" fill="rgba(210,232,255,0.82)" font-family="Cinzel, serif" font-size="13">S</text>
            <text x="12" y="65" text-anchor="middle" fill="rgba(210,232,255,0.82)" font-family="Cinzel, serif" font-size="13">W</text>
          </svg>
          <p class="riddle-quote" style="font-size:1.08rem;">
            „Mein Fenster zeigt genau in die oberste Himmelsrichtung – der fehlende Buchstabe oben am Kompass ist Zeichen III.“
          </p>
        </div>
      </div>
      `,
      () => {
        const pane = document.getElementById('window-pane');
        const fog = document.getElementById('window-fog');
        const wipeBtn = document.getElementById('btn-wipe-window');

        const doWipe = () => {
          if (state.windowWiped) return;
          state.windowWiped = true;
          pane.classList.add('is-wiped');
          registerClue(3, 'window');
        };

        if (wipeBtn) {
          wipeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            doWipe();
          });
        }
        if (fog) {
          fog.addEventListener('click', doWipe);
          // Also support actual mouse/touch wipe gesture across the fogged glass!
          let dragStart = null;
          fog.addEventListener('pointerdown', (e) => {
            dragStart = { x: e.clientX, y: e.clientY };
          });
          fog.addEventListener('pointermove', (e) => {
            if (!dragStart) return;
            const dist = Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y);
            if (dist > 28) {
              dragStart = null;
              doWipe();
            }
          });
          fog.addEventListener('pointerup', () => { dragStart = null; });
        }
      }
    );
  }

  // --- Object 7: Antiker Globus (Locked Base Compartment -> Hidden Amber Bulb!) ---
  function openGlobeModal() {
    markObjectInspected('globe');
    SoundFX.click();

    let compartmentHtml = '';
    if (!state.globeUnlocked) {
      if (state.hasKey) {
        compartmentHtml = `
          <div class="item-banner-box">
            <p style="font-size:0.9rem; color: var(--text-main);">
              Im Holzsockel des Globus befindet sich ein kleines Messingschloss. Dein gefundener Schlüssel scheint genau zu passen!
            </p>
            <button id="btn-unlock-globe" class="action-btn action-btn-gold" type="button">
              Sockel mit Messingschlüssel öffnen
            </button>
          </div>
        `;
      } else {
        compartmentHtml = `
          <div class="item-banner-box">
            <p style="font-size:0.88rem; color: var(--text-muted); line-height:1.5;">
              Am Holzsockel entdeckst du ein winziges, verschlossenes Geheimfach – darin klappert eine Glühbirne!
            </p>
            <div class="lead-hint-tag">
              Kleine Notiz unter dem Sockel: „Schlüssel beim Lesen im <strong>Ledersessel</strong> (links im Raum) verloren.“
            </div>
          </div>
        `;
      }
    } else if (!state.hasBulb) {
      compartmentHtml = `
        <div class="item-banner-box">
          <p style="font-size:0.92rem; color: var(--text-main);">
            Im offenen Geheimfach liegt sicher eingebettet eine warme <strong>Bernstein-Glühbirne</strong>!
          </p>
          <button id="btn-take-bulb" class="action-btn action-btn-gold" type="button">
            Bernstein-Glühbirne nehmen
          </button>
        </div>
      `;
    } else {
      compartmentHtml = `
        <div class="item-banner-box is-collected">
          <p style="font-size:0.88rem;">
            Das Geheimfach im Sockel ist geöffnet – du hast die Bernstein-Glühbirne bereits entnommen.
          </p>
        </div>
      `;
    }

    openModal(
      'globe',
      `
      <span class="modal-kicker">Bücherregal · Messing-Globus</span>
      <h2 id="modal-title" class="modal-title">Antiker Himmelsglobus</h2>
      <div id="globe-visual" class="globe-visual" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="9"></circle>
          <ellipse cx="12" cy="12" rx="4" ry="9"></ellipse>
          <line x1="3" y1="12" x2="21" y2="12"></line>
          <path d="M5 7.5c4.5 1.8 9.5 1.8 14 0"></path>
          <path d="M5 16.5c4.5-1.8 9.5-1.8 14 0"></path>
        </svg>
      </div>
      <div class="book-detail-box" style="text-align:center; margin-bottom:14px;">
        <p class="riddle-quote">
          „Vier Zeichen aus den Schatten dieses Zimmers – richtig zusammengesetzt nennen sie den stillen Begleiter der Nacht.“
        </p>
      </div>
      <div class="modal-actions-center">
        <button id="btn-spin-globe" class="action-btn action-btn-subtle" type="button">Globus drehen</button>
      </div>
      <div id="globe-compartment">${compartmentHtml}</div>
      `,
      () => {
        const globeEl = document.getElementById('globe-visual');
        const spinBtn = document.getElementById('btn-spin-globe');
        spinBtn.addEventListener('click', () => {
          SoundFX.click();
          globeEl.classList.remove('is-spinning');
          void globeEl.offsetWidth;
          globeEl.classList.add('is-spinning');
        });

        const bindUnlock = () => {
          const unlockBtn = document.getElementById('btn-unlock-globe');
          if (unlockBtn) {
            unlockBtn.addEventListener('click', () => {
              state.globeUnlocked = true;
              SoundFX.clueFound();
              updateInventoryUI();
              const comp = document.getElementById('globe-compartment');
              comp.innerHTML = `
                <div class="item-banner-box">
                  <p style="font-size:0.92rem; color: var(--text-main);">
                    <em>Klack!</em> Das Geheimfach springt auf – darin liegt eine warme <strong>Bernstein-Glühbirne</strong>!
                  </p>
                  <button id="btn-take-bulb" class="action-btn action-btn-gold" type="button">
                    Bernstein-Glühbirne nehmen
                  </button>
                </div>
              `;
              bindTakeBulb();
            });
          }
        };

        const bindTakeBulb = () => {
          const takeBtn = document.getElementById('btn-take-bulb');
          if (takeBtn) {
            takeBtn.addEventListener('click', () => {
              state.hasBulb = true;
              SoundFX.clueFound();
              updateInventoryUI();
              const globeHotspot = dom.hotspots.find((el) => el.dataset.object === 'globe');
              if (globeHotspot) globeHotspot.classList.add('is-clue-found');
              const globeDock = dom.dockButtons.find((b) => b.dataset.object === 'globe');
              if (globeDock) globeDock.classList.add('is-done');
              closeModal();
              showToast('Bernstein-Glühbirne erhalten – sie passt in die Schreibtischlampe!');
            });
          }
        };

        bindUnlock();
        bindTakeBulb();
      }
    );
  }

  // --- Object 8: Alte Tasse auf dem Schreibtisch ---
  function openMugModal() {
    markObjectInspected('mug');
    SoundFX.click();

    openModal(
      'mug',
      `
      <span class="modal-kicker">Schreibtisch · Keramiktasse</span>
      <h2 id="modal-title" class="modal-title">Abgekühlter Tee</h2>
      <div class="book-detail-box">
        <p style="margin-bottom:10px;">
          Du hebst die schwere Tasse leicht an. Auf dem Untersetzer darunter hat jemand hastig gekritzelt:
        </p>
        <p class="riddle-quote">
          „Kein einzelner Hinweis verrät das ganze Wort – erst wenn du alle vier Spuren I bis IV verbindest, öffnet sich der Laptop. Und falls die Lampe dunkel bleibt: Schau in der Leseecke und beim Globus nach.“
        </p>
      </div>
      `
    );
  }

  // --- Object 9: Ledersessel & Bücherstapel links (Contains the hidden Brass Key!) ---
  function openArmchairModal() {
    markObjectInspected('armchair');
    SoundFX.click();

    const keySection = !state.hasKey
      ? `
        <div class="item-banner-box">
          <p style="font-size:0.9rem; color: var(--text-main);">
            Beim Anheben des Lederkissens blitzt etwas Metallisches auf: ein <strong>kleiner Messingschlüssel</strong>!
          </p>
          <button id="btn-take-key" class="action-btn action-btn-gold" type="button">
            Messingschlüssel einstecken
          </button>
        </div>
      `
      : `
        <div class="item-banner-box is-collected">
          <p style="font-size:0.88rem;">
            Du hast den kleinen Messingschlüssel bereits aus dem Sesselpolster genommen.
          </p>
        </div>
      `;

    openModal(
      'armchair',
      `
      <span class="modal-kicker">Leseecke · Alter Ledersessel</span>
      <h2 id="modal-title" class="modal-title">Versteck in der Leseecke</h2>
      <div class="book-detail-box">
        <p style="margin-bottom:10px;">
          Zwischen dem abgenutzten Lederkissen und dem Bücherstapel steckt eine kleine Karte aus festem Papier:
        </p>
        <p class="riddle-quote">
          „Wer den Steinbock am Nachthimmel erkannt hat, hat den ersten Schritt bereits gemeistert. Im Geheimfach des Globus ruht das Licht, das die letzte Spur enthüllt.“
        </p>
      </div>
      ${keySection}
      `,
      () => {
        const takeKeyBtn = document.getElementById('btn-take-key');
        if (takeKeyBtn) {
          takeKeyBtn.addEventListener('click', () => {
            state.hasKey = true;
            SoundFX.clueFound();
            updateInventoryUI();
            const chairHotspot = dom.hotspots.find((el) => el.dataset.object === 'armchair');
            if (chairHotspot) chairHotspot.classList.add('is-clue-found');
            const chairDock = dom.dockButtons.find((b) => b.dataset.object === 'armchair');
            if (chairDock) chairDock.classList.add('is-done');
            closeModal();
            showToast('Kleiner Messingschlüssel gefunden! Wo könnte er passen?');
          });
        }
      }
    );
  }

  // --- Clue Journal Modal (Shows ONLY already discovered clues!) ---
  function openJournalModal() {
    SoundFX.click();

    const entriesHtml = [1, 2, 3, 4]
      .map((num) => {
        const clue = CLUES[num];
        const found = state.discoveredClues.has(num);
        return `
          <div class="journal-entry ${found ? 'is-discovered' : ''}">
            <div class="journal-entry-head">
              <span>Spur ${clue.roman} · ${found ? clue.source : 'Noch verborgen'}</span>
              <span>${found ? 'Entdeckt' : '???'}</span>
            </div>
            ${
              found
                ? `<p class="journal-entry-text">${clue.riddle}</p>`
                : `<p class="journal-entry-locked">Untersuche den Raum weiter, um diese Spur zu finden.</p>`
            }
          </div>
        `;
      })
      .join('');

    openModal(
      'journal',
      `
      <span class="modal-kicker">Notizbuch · ${state.discoveredClues.size} von 4 Spuren</span>
      <h2 id="modal-title" class="modal-title">Gesammelte Hinweise</h2>
      <p class="modal-intro">
        Jede der vier Spuren beschreibt genau einen Buchstaben. Kombiniere I → II → III → IV für das Passwort am Laptop.
      </p>
      <div class="journal-entries">${entriesHtml}</div>
      `
    );
  }

  function handleObjectInteraction(objectId) {
    switch (objectId) {
      case 'laptop':
        openLaptopModal();
        break;
      case 'note':
        openNoteModal();
        break;
      case 'lamp':
        handleLampInteraction();
        break;
      case 'bookshelf':
        openBookshelfModal();
        break;
      case 'painting':
        openPaintingModal();
        break;
      case 'window':
        openWindowModal();
        break;
      case 'globe':
        openGlobeModal();
        break;
      case 'mug':
        openMugModal();
        break;
      case 'armchair':
        openArmchairModal();
        break;
      default:
        break;
    }
  }

  /* ------------------------------------------------------------------------
     8. Completion Overlay & Level 3 Integration Hook
     ------------------------------------------------------------------------ */

  function showCompleteOverlay() {
    dom.completeOverlay.classList.add('is-visible');
    dom.completeOverlay.setAttribute('aria-hidden', 'false');
  }

  let customNextLevelHandler = null;

  function proceedToLevel3() {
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
        detail: { completedLevel: 2, password: 'MOND' },
      })
    );

    dom.nextLevelStatus.textContent =
      'Das Tor zu Rätsel 3 ist vorbereitet – sobald Kapitel III erstellt ist, geht dein Abenteuer hier direkt weiter.';
  }

  function resetLevel2() {
    closeModal();
    state.hasKey = false;
    state.globeUnlocked = false;
    state.hasBulb = false;
    state.bulbInserted = false;
    state.lampOn = false;
    state.windowWiped = false;
    state.paintingFlipped = false;
    state.selectedBookIndex = null;
    state.discoveredClues.clear();
    state.inspectedObjects.clear();
    state.solved = false;

    dom.root.classList.remove('lamp-active', 'is-solved');
    updateInventoryUI();
    dom.completeOverlay.classList.remove('is-visible');
    dom.completeOverlay.setAttribute('aria-hidden', 'true');
    dom.nextLevelStatus.textContent = '';

    dom.clueDots.forEach((d) => d.classList.remove('is-found'));
    dom.hotspots.forEach((h) => h.classList.remove('is-inspected', 'is-clue-found'));
    dom.dockButtons.forEach((b) => b.classList.remove('is-done'));

    dom.bannerText.textContent =
      'Klicke zuerst auf den Laptop oder den Zettel auf dem Schreibtisch, um der ersten Spur zu folgen.';
  }

  /* ------------------------------------------------------------------------
     9. Event Listeners & Init
     ------------------------------------------------------------------------ */

  function bindEvents() {
    window.addEventListener('resize', layoutRoomStage);

    dom.hotspots.forEach((btn) => {
      btn.addEventListener('click', () => handleObjectInteraction(btn.dataset.object));
    });

    dom.dockButtons.forEach((btn) => {
      btn.addEventListener('click', () => handleObjectInteraction(btn.dataset.object));
    });

    dom.btnJournal.addEventListener('click', openJournalModal);

    dom.btnSound.addEventListener('click', () => {
      const on = SoundFX.toggle();
      dom.btnSound.setAttribute('aria-pressed', String(on));
    });

    dom.btnModalClose.addEventListener('click', closeModal);
    dom.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === dom.modalBackdrop) closeModal();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.activeModal) {
        closeModal();
      }
    });

    dom.btnNextLevel.addEventListener('click', proceedToLevel3);
    dom.btnReplay.addEventListener('click', resetLevel2);
  }

  function init() {
    initAtmosphereParticles();
    layoutRoomStage();
    bindEvents();
    requestAnimationFrame(renderAtmosphere);
  }

  // Saubere API zur späteren Einbindung in eine Hauptwebsite oder für Level 3
  window.EscapeRoomLevel2 = {
    level: 2,
    goToNextLevel: proceedToLevel3,
    setNextLevelUrl(url) {
      LEVEL_CONFIG.nextLevelUrl = url;
    },
    setNextLevelHandler(fn) {
      customNextLevelHandler = fn;
    },
    restart: resetLevel2,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
