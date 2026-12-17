/* ==========================================================================
   Final Level – The Mystery Computer
   Interactive 90s CRT Archive Search, 32+ Hidden Entries, Mini-Game & Finale
   100% Standalone Local Assets – GitHub Pages Compatible
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Configuration – Geheimes Final-Wort (hier jederzeit anpassbar!)
     ------------------------------------------------------------------------ */

  const FINALE_CONFIG = {
    // Eines dieser geheimen Wörter löst das große Finale ("Dreh dich um.") aus:
    secretWords: ['geschenk', 'überraschung', 'ueberraschung'],
    storageKey: 'escapeRoom_level4_finale_done',
  };

  /* ------------------------------------------------------------------------
     2. Retro Web Audio Synthesizer (Keyboard clicks, UFO, Zelda, Glitch, Finale)
     ------------------------------------------------------------------------ */

  const RetroAudio = (() => {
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

    function beep(freq, dur = 0.08, vol = 0.035, type = 'square', delay = 0) {
      const ac = getCtx();
      if (!ac) return;
      const now = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    return {
      toggle() {
        enabled = !enabled;
        return enabled;
      },
      keyTick() {
        beep(720 + Math.random() * 240, 0.024, 0.014, 'square');
      },
      enterFound() {
        beep(520, 0.07, 0.03, 'square', 0);
        beep(780, 0.11, 0.03, 'square', 0.06);
      },
      unknown() {
        beep(260, 0.12, 0.03, 'sawtooth', 0);
        beep(210, 0.16, 0.025, 'sawtooth', 0.09);
      },
      errorBuzz() {
        beep(150, 0.18, 0.04, 'sawtooth', 0);
        beep(130, 0.24, 0.04, 'sawtooth', 0.14);
      },
      powerDown() {
        const ac = getCtx();
        if (!ac) return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.45);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.5);
      },
      ufoSweep() {
        const ac = getCtx();
        if (!ac) return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const lfo = ac.createOscillator();
        const lfoGain = ac.createGain();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.linearRampToValueAtTime(980, now + 1.2);
        osc.frequency.linearRampToValueAtTime(420, now + 2.6);
        lfo.frequency.setValueAtTime(7.5, now);
        lfoGain.gain.setValueAtTime(45, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.045, now + 0.4);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.7);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + 2.75);
        lfo.stop(now + 2.75);
      },
      zeldaChime() {
        const notes = [493.88, 587.33, 440.0, 493.88, 587.33, 440.0];
        const times = [0, 0.36, 0.62, 1.1, 1.46, 1.72];
        notes.forEach((f, i) => beep(f, 0.36, 0.045, 'sine', times[i]));
      },
      chiptune() {
        [330, 392, 494, 587, 659, 587, 494, 659].forEach((f, i) =>
          beep(f, 0.14, 0.032, 'square', i * 0.13)
        );
      },
      dollPop(step) {
        beep(360 + step * 115, 0.11, 0.038, 'triangle');
      },
      finalePulse() {
        beep(110, 0.45, 0.04, 'sine', 0);
        beep(165, 0.6, 0.025, 'triangle', 0.12);
      },
      popupOpen() {
        beep(440, 0.05, 0.025, 'square', 0);
        beep(660, 0.08, 0.028, 'square', 0.045);
      },
      jumpscareBurst() {
        const ac = getCtx();
        if (!ac) return;
        const now = ac.currentTime;
        // Sudden loud startling comedic brass/synth shock + funny cat screech slide!
        [155, 220, 311, 622, 880].forEach((f) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, now);
          osc.frequency.exponentialRampToValueAtTime(f * 1.42, now + 0.14);
          osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.62);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.085, now + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(now);
          osc.stop(now + 0.72);
        });
        // Short snappy white-noise burst for instant jump impact
        const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.22), ac.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1);
        const src = ac.createBufferSource();
        src.buffer = buf;
        const nGain = ac.createGain();
        nGain.gain.setValueAtTime(0.18, now);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        src.connect(nGain);
        nGain.connect(ac.destination);
        src.start(now);
        src.stop(now + 0.23);
      },
    };
  })();

  /* ------------------------------------------------------------------------
     3. DOM References & State
     ------------------------------------------------------------------------ */

  const dom = {
    root: document.getElementById('level4-root'),
    stage: document.getElementById('desk-stage'),
    video: document.getElementById('computer-video'),
    keyboardHotspot: document.getElementById('keyboard-hotspot'),
    crtScreen: document.getElementById('crt-screen'),
    crtOs: document.getElementById('crt-os'),
    ufoStage: document.getElementById('ufo-stage'),
    chaosLayer: document.getElementById('chaos-layer'),
    montagOverlay: document.getElementById('montag-overlay'),
    historyList: document.getElementById('history-list'),
    foundCounter: document.getElementById('found-counter'),
    crtClock: document.getElementById('crt-clock'),
    output: document.getElementById('terminal-output'),
    queryForm: document.getElementById('query-form'),
    queryInput: document.getElementById('query-input'),
    blinkCursor: document.getElementById('blink-cursor'),
    crtFinaleScreen: document.getElementById('crt-finale-screen'),
    finaleLines: document.getElementById('finale-terminal-lines'),
    blackoutFinale: document.getElementById('blackout-finale'),
    btnRestartRoom: document.getElementById('btn-restart-room'),
    btnFullRestart: document.getElementById('btn-full-restart'),
    btnZoom: document.getElementById('btn-zoom'),
    btnZoomLabel: document.getElementById('btn-zoom-label'),
    btnAudio: document.getElementById('btn-audio'),
    btnAudioLabel: document.getElementById('btn-audio-label'),
    imagePopupOverlay: document.getElementById('image-popup-overlay'),
    popupTitle: document.getElementById('popup-title'),
    popupImg: document.getElementById('popup-img'),
    popupQuote: document.getElementById('popup-quote'),
    popupSub: document.getElementById('popup-sub'),
    btnPopupClose: document.getElementById('btn-popup-close'),
    btnPopupOk: document.getElementById('btn-popup-ok'),
    jumpscareOverlay: document.getElementById('jumpscare-overlay'),
  };

  const state = {
    history: [],
    discoveredEntries: new Set(),
    unknownCount: 0,
    finaleTriggered: false,
    activeMiniLoop: null,
    activeSnakeKeyHandler: null,
    catIndex: -1,
  };

  /* ------------------------------------------------------------------------
     4. Responsive 16:9 Stage Layout (locks CRT terminal to video monitor glass!)
     ------------------------------------------------------------------------ */

  function layoutDeskStage() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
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
  }

  function updateClock() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    dom.crtClock.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  /* ------------------------------------------------------------------------
     5. Helper Utilities (Cleanup active animations, render cards, glitch)
     ------------------------------------------------------------------------ */

  function stopActiveMiniEffects() {
    if (state.activeMiniLoop) {
      cancelAnimationFrame(state.activeMiniLoop);
      clearInterval(state.activeMiniLoop);
      state.activeMiniLoop = null;
    }
    if (state.activeSnakeKeyHandler) {
      window.removeEventListener('keydown', state.activeSnakeKeyHandler);
      state.activeSnakeKeyHandler = null;
    }
    dom.chaosLayer.innerHTML = '';
  }

  function triggerScreenGlitch() {
    dom.crtScreen.classList.remove('is-glitching');
    void dom.crtScreen.offsetWidth;
    dom.crtScreen.classList.add('is-glitching');
  }

  function addHistoryEntry(label, rawQuery) {
    if (dom.historyList.querySelector('.history-empty')) {
      dom.historyList.innerHTML = '';
    }
    state.history.unshift({ label, rawQuery });
    if (state.history.length > 18) state.history.pop();

    dom.historyList.innerHTML = '';
    state.history.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = 'history-item';
      li.textContent = `${String(state.history.length - idx).padStart(2, '0')}: ${item.label}`;
      li.title = `Erneut suchen: ${item.rawQuery}`;
      li.addEventListener('click', () => {
        if (state.finaleTriggered) return;
        dom.queryInput.value = item.rawQuery;
        executeQuery(item.rawQuery);
      });
      dom.historyList.appendChild(li);
    });
  }

  function recordDiscovery(entryKey) {
    state.discoveredEntries.add(entryKey);
    dom.foundCounter.textContent = String(state.discoveredEntries.size).padStart(2, '0');
  }

  function renderResultCard(tag, title, innerHtml, extraClass = '') {
    const card = document.createElement('article');
    card.className = `result-card ${extraClass}`.trim();
    card.innerHTML = `
      <div class="result-card-head">
        <span>[${tag}]</span>
        <span>${title}</span>
      </div>
      ${innerHtml}
    `;
    // Keep terminal clean & readable (show latest 3 cards + current active result)
    while (dom.output.children.length > 3) {
      dom.output.removeChild(dom.output.firstElementChild);
    }
    dom.output.appendChild(card);
    dom.output.scrollTop = dom.output.scrollHeight;
    return card;
  }

  function openImagePopup({ title, imgSrc, imgAlt, quote, subtext }) {
    dom.popupTitle.textContent = `[■] ARCHIVE_VIEWER // ${title}.IMG`;
    dom.popupImg.src = imgSrc;
    dom.popupImg.alt = imgAlt || title;
    dom.popupQuote.textContent = quote;
    dom.popupSub.textContent = subtext || '';
    dom.imagePopupOverlay.classList.add('is-open');
    dom.imagePopupOverlay.setAttribute('aria-hidden', 'false');
    RetroAudio.popupOpen();
  }

  function closeImagePopup() {
    if (!dom.imagePopupOverlay.classList.contains('is-open')) return;
    dom.imagePopupOverlay.classList.remove('is-open');
    dom.imagePopupOverlay.setAttribute('aria-hidden', 'true');
    if (!state.finaleTriggered && window.innerWidth > 720) {
      dom.queryInput.focus();
    }
  }

  function renderImageEntry({ tag, title, imgSrc, imgAlt, quote, subtext }) {
    const card = renderResultCard(
      tag,
      title,
      `
      <p class="result-msg">${quote}</p>
      <p class="result-subtext">${subtext}</p>
      <div>
        <button type="button" class="mini-btn btn-reopen-popup">⛶ POP-UP ÖFFNEN</button>
      </div>
      `
    );
    const data = { title, imgSrc, imgAlt, quote, subtext };
    card.querySelector('.btn-reopen-popup').addEventListener('click', () => openImagePopup(data));
    openImagePopup(data);
  }

  function normalizeQuery(raw) {
    return raw
      .trim()
      .toLowerCase()
      .replace(/[!?.]+$/g, '')
      .replace(/\s+/g, ' ');
  }

  /* ------------------------------------------------------------------------
     6. Database of 32+ Hidden Search Terms (Core + Secret + Mini-Games!)
     ------------------------------------------------------------------------ */

  const UNKNOWN_RESPONSES = [
    'Unbekannter Suchbegriff.',
    'Interessant ... warum suchst du das?',
    'Datenbank durchsuchen ... nichts gefunden.',
    'Ich beobachte dich.',
    'Versuch es noch einmal.',
    'Archiv-Sektor leer. Probiere ein anderes Wort.',
    'Das System erkennt dieses Wort nicht – noch nicht.',
  ];

  const RARE_SYSTEM_WHISPERS = [
    '[SYSTEM-NOTIZ]: Irgendetwas in dieser Datenbank wartet auf das richtige Schlüsselwort …',
    '[ANOMALIE_LOG]: Tipp – versuche einmal „GEHEIMNIS“ oder „ADMIN“ einzugeben.',
    '[ARC-OS]: Die Dateien aus den vorherigen Rätseln (STEINBOCK, MOND, ZELDA) sind hier ebenfalls verzeichnet.',
    '[WARNUNG]: Unbekannter Prozess beobachtet deine Eingaben.',
  ];

  const SEARCH_DATABASE = {
    // 1. PUMA
    puma: {
      key: 'puma',
      run() {
        renderImageEntry({
          tag: 'FILE #007',
          title: 'PUMA',
          imgSrc: 'assets/puma-cats.jpg',
          imgAlt: 'Schwarze Katzen im Schatten',
          quote: '„Subject identified: The Shadow.“',
          subtext: 'Status: lautlos · Augen leuchten im Dunkeln · 100 % unberechenbar.',
        });
      },
    },

    // 2. MOND
    mond: {
      key: 'mond',
      run() {
        renderImageEntry({
          tag: 'FILE #012',
          title: 'MOND',
          imgSrc: 'assets/moon-gallery.jpg',
          imgAlt: 'Vollmond und goldene Mondsichel',
          quote: '„Still wacht der silberne Gefährte über verborgene Wege und vergessene Passwörter.“',
          subtext: 'Verknüpfung erkannt: Kapitel II – Das vergessene Passwort.',
        });
      },
    },

    // 3. LIDL
    lidl: {
      key: 'lidl',
      run() {
        renderImageEntry({
          tag: 'AKTION #99',
          title: 'LIDL',
          imgSrc: 'assets/lidl-haul.jpg',
          imgAlt: 'Bunte Sammlung von Supermarkt-Sonderangeboten',
          quote: '„Willkommen im Paradies der Sonderangebote.“',
          subtext: 'Backshop-Status: Brezeln noch warm · Einkaufswagen zu 140 % überfüllt.',
        });
      },
    },

    // 4. STEINBOCK
    steinbock: {
      key: 'steinbock',
      aliases: ['capricorn'],
      run() {
        renderImageEntry({
          tag: 'ZODIAC #10',
          title: 'STEINBOCK',
          imgSrc: 'assets/steinbock.jpg',
          imgAlt: 'Stolzer Steinbock auf einem Berggipfel',
          quote: '„Zielstrebigkeit erkannt. Gefahr: Sturheit.“',
          subtext: 'Verknüpfung erkannt: Kapitel I – Sternbild erfolgreich entdeckt.',
        });
      },
    },

    // 5. RUSSLAND
    russland: {
      key: 'russland',
      aliases: ['russia', 'россия'],
      run() {
        renderImageEntry({
          tag: 'GEO #001',
          title: 'RUSSLAND',
          imgSrc: 'assets/russland.jpg',
          imgAlt: 'Verschneite russische Landschaft bei Sonnenuntergang',
          quote: '„Матушка Россия!“',
          subtext: 'Birkenwälder, Winterlicht und endlose Weiten geladen.',
        });
      },
    },

    // 6. MATRJOSCHKA (Interactive Opening Nesting Doll!)
    matrjoschka: {
      key: 'matrjoschka',
      aliases: ['matroschka', 'matryoshka', 'puppe'],
      run() {
        RetroAudio.dollPop(0);
        let stage = 1;
        const maxStage = 4;

        const makeDollSvg = (size, color, idx) => `
          <svg class="doll-svg is-popped" width="${size}" height="${Math.round(size * 1.35)}" viewBox="0 0 60 80" data-doll="${idx}">
            <ellipse cx="30" cy="52" rx="22" ry="25" fill="${color}" stroke="#a6ffc5" stroke-width="2" />
            <circle cx="30" cy="24" r="15" fill="${color}" stroke="#a6ffc5" stroke-width="2" />
            <circle cx="30" cy="24" r="9.5" fill="#fde3c4" />
            <circle cx="26.5" cy="23" r="1.4" fill="#182218" />
            <circle cx="33.5" cy="23" r="1.4" fill="#182218" />
            <path d="M27 27.5 Q30 30 33 27.5" stroke="#c84848" stroke-width="1.4" fill="none" />
            <circle cx="30" cy="52" r="8" fill="#ffd866" opacity="0.85" />
            <circle cx="30" cy="52" r="3.5" fill="#d94646" />
          </svg>
        `;

        const card = renderResultCard(
          'ANIM #06',
          'MATRJOSCHKA',
          `
          <div class="matryoshka-box">
            <div class="doll-stage" id="doll-stage">${makeDollSvg(46, '#b8324a', 1)}</div>
            <button type="button" class="mini-btn" id="btn-open-doll">ÖFFNEN (1/4)</button>
          </div>
          <p class="result-msg" id="doll-msg">Klicke auf „ÖFFNEN“, um die Matrjoschka zu öffnen …</p>
          `
        );

        const dollStage = card.querySelector('#doll-stage');
        const btnOpen = card.querySelector('#btn-open-doll');
        const dollMsg = card.querySelector('#doll-msg');

        const openNext = () => {
          if (stage >= maxStage) return;
          stage += 1;
          RetroAudio.dollPop(stage);
          if (stage === 2) {
            dollStage.innerHTML += makeDollSvg(36, '#2d7fa8', 2);
            dollMsg.textContent = 'Eine kleinere Matrjoschka erscheint darin!';
            btnOpen.textContent = 'WEITER ÖFFNEN (2/4)';
          } else if (stage === 3) {
            dollStage.innerHTML += makeDollSvg(27, '#c78b2a', 3);
            dollMsg.textContent = 'Und noch eine kleinere Puppe versteckt sich innen!';
            btnOpen.textContent = 'LETZTE ÖFFNEN (3/4)';
          } else if (stage === 4) {
            dollStage.innerHTML += makeDollSvg(19, '#39a86b', 4);
            dollMsg.textContent = 'Im Innersten der kleinsten Puppe glitzert ein winziges Geheimnis ✦';
            btnOpen.textContent = 'ALLE GEÖFFNET';
            btnOpen.disabled = true;
          }
        };

        btnOpen.addEventListener('click', openNext);
        dollStage.addEventListener('click', openNext);
        // Auto-open the first nested doll after 750ms so animation is immediately visible!
        window.setTimeout(() => {
          if (stage === 1 && document.body.contains(card)) openNext();
        }, 750);
      },
    },

    // 7. KATZE (Random Cat Images in 90s Pop-Up!)
    katze: {
      key: 'katze',
      aliases: ['katzen', 'cat', 'cats'],
      run() {
        const catFiles = ['assets/cat-1.jpg', 'assets/cat-2.jpg', 'assets/cat-3.jpg', 'assets/cat-4.jpg', 'assets/katze-grid.jpg'];
        let nextIdx = Math.floor(Math.random() * catFiles.length);
        if (nextIdx === state.catIndex) nextIdx = (nextIdx + 1) % catFiles.length;
        state.catIndex = nextIdx;

        renderImageEntry({
          tag: 'FELIS #' + (nextIdx + 1),
          title: 'KATZE',
          imgSrc: catFiles[nextIdx],
          imgAlt: 'Zufällige süße Katze',
          quote: '„Die Menschheit ist noch nicht verloren.“',
          subtext: 'Tipp: Gib „KATZE“ erneut ein für ein anderes Zufallsbild.',
        });
      },
    },

    // 7b. LOL (Funny Startling Cat Jumpscare – erschreckt, aber zum Lachen!)
    lol: {
      key: 'lol',
      aliases: ['lmao', 'haha', 'rofl'],
      run() {
        renderResultCard(
          'HUMOR.DAT',
          'LOL',
          `<p class="result-subtext">Suche harmlosen Witz in der Datenbank ...</p>`
        );

        // Short innocent beat so she leans in, then BOOM -> startled lunge cat!
        window.setTimeout(() => {
          if (state.finaleTriggered) return;
          closeImagePopup();
          RetroAudio.jumpscareBurst();
          dom.jumpscareOverlay.classList.add('is-active');
          dom.jumpscareOverlay.setAttribute('aria-hidden', 'false');

          window.setTimeout(() => {
            dom.jumpscareOverlay.classList.remove('is-active');
            dom.jumpscareOverlay.setAttribute('aria-hidden', 'true');
            renderResultCard(
              'GOTCHA',
              'LOL',
              `
              <p class="result-msg term-warn">„... Hahaha. Hab ich dich erwischt? 😼“</p>
              <p class="result-subtext">Puls-Check: noch da? Keine Sorge, war nur eine sehr motivierte Katze.</p>
              `
            );
          }, 1050);
        }, 550);
      },
    },

    // 8. KAFFEE
    kaffee: {
      key: 'kaffee',
      aliases: ['coffee', 'espresso'],
      run() {
        RetroAudio.enterFound();
        renderResultCard(
          'CAFFEINE.EXE',
          'KAFFEE',
          `
          <p class="result-msg">„System benötigt Koffein. Bitte warten ...“</p>
          <div class="retro-progress"><div class="retro-progress-fill"></div></div>
          <p class="result-subtext">Brühvorgang läuft · Betriebstemperatur kritisch niedrig.</p>
          `
        );
      },
    },

    // 9. ARBEIT
    arbeit: {
      key: 'arbeit',
      aliases: ['work', 'job'],
      run() {
        RetroAudio.errorBuzz();
        triggerScreenGlitch();
        renderResultCard(
          'ERR 404',
          'ARBEIT',
          `
          <p class="result-msg term-err">„Fehler 404: Motivation nicht gefunden.“</p>
          <p class="result-subtext">Empfohlene Maßnahme: Pause einlegen oder „KAFFEE“ suchen.</p>
          `
        );
      },
    },

    // 10. MONTAG (Brief blackout -> "Bitte nicht.")
    montag: {
      key: 'montag',
      aliases: ['monday'],
      run() {
        RetroAudio.powerDown();
        dom.montagOverlay.classList.add('is-active');
        dom.montagOverlay.classList.remove('show-text');

        window.setTimeout(() => {
          dom.montagOverlay.classList.add('show-text');
        }, 550);

        window.setTimeout(() => {
          dom.montagOverlay.classList.remove('is-active', 'show-text');
          renderResultCard(
            'CALENDAR_ERR',
            'MONTAG',
            `<p class="result-msg term-warn">„Bitte nicht.“</p>`
          );
        }, 2100);
      },
    },

    // 11. GELD
    geld: {
      key: 'geld',
      aliases: ['money', 'euro'],
      run() {
        RetroAudio.errorBuzz();
        renderResultCard(
          'BANK_TERM',
          'GELD',
          `
          <p class="result-msg term-warn">„Kontostand: emotional erschöpft.“</p>
          <p class="result-subtext">Verfügbare Guthabenpunkte: 0,00 € · Aber reich an Rätsel-Skill.</p>
          `
        );
      },
    },

    // 12. 42
    '42': {
      key: '42',
      run() {
        RetroAudio.enterFound();
        renderResultCard(
          'DEEP_THOUGHT',
          '42',
          `
          <p class="result-msg">„Die Antwort auf alles. Die Frage wurde leider vergessen.“</p>
          <p class="result-subtext">Berechnungszeit: 7,5 Millionen Jahre.</p>
          `
        );
      },
    },

    // 13. BANANE
    banane: {
      key: 'banane',
      aliases: ['banana'],
      run() {
        RetroAudio.enterFound();
        renderResultCard(
          'FRUIT_SCAN',
          'BANANE',
          `
          <div style="display:flex; align-items:center; gap:10px;">
            <span class="banana-spin" aria-hidden="true">🍌</span>
            <p class="result-msg">„Gelb. Krumm. Verdächtig.“</p>
          </div>
          `
        );
      },
    },

    // 14. ALIEN (Flying UFO across screen!)
    alien: {
      key: 'alien',
      aliases: ['ufo', 'aliens'],
      run() {
        RetroAudio.ufoSweep();
        dom.ufoStage.innerHTML = `
          <svg class="ufo-flyer" viewBox="0 0 120 72" fill="none">
            <polygon points="44,44 76,44 96,72 24,72" fill="rgba(70,255,136,0.28)" />
            <ellipse cx="60" cy="36" rx="42" ry="12" fill="#174d2c" stroke="#66ff9e" stroke-width="2.5" />
            <path d="M36 32 C38 14 82 14 84 32" fill="rgba(140,255,186,0.45)" stroke="#a6ffc5" stroke-width="2" />
            <circle cx="36" cy="36" r="3" fill="#ffd866" />
            <circle cx="60" cy="40" r="3" fill="#ffd866" />
            <circle cx="84" cy="36" r="3" fill="#ffd866" />
          </svg>
        `;
        window.setTimeout(() => { dom.ufoStage.innerHTML = ''; }, 3700);

        renderResultCard(
          'X-ARCHIVE',
          'ALIEN',
          `
          <p class="result-msg">„Sie beobachten dich.“</p>
          <p class="result-subtext">Unidentifiziertes Flugobjekt über Sektor 51 registriert.</p>
          `
        );
      },
    },

    // 15. ZELDA (Ocarina Animation + Mysterious Chime!)
    zelda: {
      key: 'zelda',
      aliases: ['okarina', 'ocarina', 'hyrule'],
      run() {
        RetroAudio.zeldaChime();
        renderResultCard(
          'TEMPLE_ECHO',
          'ZELDA',
          `
          <div class="zelda-anim">
            <svg class="ocarina-retro-svg" viewBox="0 0 80 56" fill="none">
              <path d="M18 36 C16 20 34 10 56 14 C72 17 72 34 56 42 C42 48 20 48 18 36 Z" fill="#1d5fa8" stroke="#8cecff" stroke-width="2.2" />
              <rect x="20" y="10" width="9" height="15" rx="2" fill="#2774c9" stroke="#8cecff" stroke-width="2" />
              <line x1="19" y1="22" x2="30" y2="22" stroke="#ffd866" stroke-width="2.5" />
              <circle cx="38" cy="28" r="2.6" fill="#041222" />
              <circle cx="47" cy="25" r="2.6" fill="#041222" />
              <circle cx="56" cy="24" r="2.4" fill="#041222" />
              <circle cx="44" cy="34" r="2.4" fill="#041222" />
            </svg>
            <div>
              <p class="result-msg">♪ ◀ ▲ ▶ · ◀ ▲ ▶ ♪</p>
              <p class="result-subtext">Die alte Melodie hallt durch den Speicher des Computers …</p>
            </div>
          </div>
          `
        );
      },
    },

    // 16. HILFE
    hilfe: {
      key: 'hilfe',
      aliases: ['help', '?'],
      run() {
        RetroAudio.unknown();
        renderResultCard('SUPPORT', 'HILFE', `<p class="result-msg">„Nein.“</p>`);
      },
    },

    // 17. SCHLAFEN
    schlafen: {
      key: 'schlafen',
      aliases: ['schlaf', 'sleep', 'müde', 'muede'],
      run() {
        RetroAudio.unknown();
        renderResultCard('SLEEP_MODE', 'SCHLAFEN', `<p class="result-msg">„Du hast keine Zeit dafür.“</p>`);
      },
    },

    // 18. CHAOS (Screen flickers & shifting pop-up windows!)
    chaos: {
      key: 'chaos',
      run() {
        RetroAudio.errorBuzz();
        triggerScreenGlitch();
        const msgs = [
          'ERR_0x99: GRAVITATION INVERTIERT',
          'WARNUNG: REALITÄT INSTABIL',
          'FENSTER_SYNCHRONISATION FEHLGESCHLAGEN',
        ];
        dom.chaosLayer.innerHTML = '';
        msgs.forEach((m, i) => {
          const box = document.createElement('div');
          box.className = 'chaos-win';
          box.style.left = `${10 + i * 22}%`;
          box.style.top = `${14 + i * 24}%`;
          box.innerHTML = `<strong>[!] ${m}</strong>`;
          box.addEventListener('click', () => box.remove());
          dom.chaosLayer.appendChild(box);
        });

        const card = renderResultCard(
          'CRITICAL',
          'CHAOS',
          `
          <p class="result-msg term-err">System-Instabilität ausgelöst! Fenster verschieben sich …</p>
          <button type="button" class="mini-btn" id="btn-fix-chaos">SYSTEM STABILISIEREN</button>
          `
        );
        card.querySelector('#btn-fix-chaos').addEventListener('click', () => {
          dom.chaosLayer.innerHTML = '';
          RetroAudio.enterFound();
        });
      },
    },

    // 19. GEHEIMNIS
    geheimnis: {
      key: 'geheimnis',
      aliases: ['secret'],
      run() {
        RetroAudio.enterFound();
        renderResultCard(
          'ENCRYPTED',
          'GEHEIMNIS',
          `
          <p class="result-msg">„Du bist näher dran, als du denkst.“</p>
          <p class="result-subtext">Hinweis im Speicher: Versuche auch seltene Systembefehle wie „ADMIN“ oder „FINAL“ …</p>
          `
        );
      },
    },

    // === 5 RARE SECRET SYSTEM TERMS (Section 5) ===

    // 20. ADMIN
    admin: {
      key: 'admin',
      aliases: ['root', 'sudo'],
      run() {
        RetroAudio.enterFound();
        triggerScreenGlitch();
        renderResultCard(
          'ROOT_ACCESS',
          'ADMIN',
          `
          <p class="result-msg term-warn">WARNUNG: ADMINISTRATOR-BEREICH GEÖFFNET</p>
          <p class="result-subtext">
            &gt; USER: GEBURTSTAGSKIND [VERIFIZIERT]<br>
            &gt; KAPITEL I–III: ABGESCHLOSSEN<br>
            &gt; GEHEIMER AUSLÖSER IM TRESOR: Such nach dem Wort für das, was heute auf dich wartet …
          </p>
          `
        );
      },
    },

    // 21. SYSTEM
    system: {
      key: 'system',
      aliases: ['status', 'info'],
      run() {
        RetroAudio.enterFound();
        renderResultCard(
          'DIAGNOSTIC',
          'SYSTEM',
          `
          <p class="result-msg">ARC-OS v9.14 // RETRO-MYSTERY KERNEL</p>
          <p class="result-subtext">
            CPU: 486-MYSTERY @ 33 MHz · RAM: 640 KB OK<br>
            ENTDECKTE EINTRÄGE: ${state.discoveredEntries.size} / 32<br>
            EXTERNE ANOMALIE: Aktiv direkt hinter diesem Stuhl.
          </p>
          `
        );
      },
    },

    // 22. 404
    '404': {
      key: '404',
      run() {
        RetroAudio.errorBuzz();
        triggerScreenGlitch();
        renderResultCard(
          'REALITY_404',
          '404',
          `
          <p class="result-msg term-err">404 // SEITE EXISTIERT NICHT IN DIESER DIMENSION</p>
          <p class="result-subtext">Bitte prüfe, ob du dich noch in der richtigen Realität befindest.</p>
          `
        );
      },
    },

    // 23. GOODBYE
    goodbye: {
      key: 'goodbye',
      aliases: ['bye', 'tschüss', 'tschuess', 'ciao'],
      run() {
        RetroAudio.powerDown();
        renderResultCard(
          'EXIT_DENIED',
          'GOODBYE',
          `
          <p class="result-msg term-warn">„Verbindung trennen? … Abgelehnt.“</p>
          <p class="result-subtext">Du kannst erst gehen, wenn du das letzte Geheimnis ausgelöst hast.</p>
          `
        );
      },
    },

    // 24. FINAL (Gives subtle encrypted key to the Grand Finale word!)
    final: {
      key: 'final',
      aliases: ['finale', 'ende', 'end'],
      run() {
        RetroAudio.enterFound();
        triggerScreenGlitch();
        renderResultCard(
          'VAULT_LOCK',
          'FINAL',
          `
          <p class="result-msg term-warn">ENDSEQUENZ BEREIT – SCHLÜSSELWORT ERFORDERLICH</p>
          <p class="result-subtext">
            „FINAL“ öffnet nur die Vorstufe. Gib das geheime Wort für das ein, was am Ende dieses Abenteuers auf dich wartet:<br>
            <strong style="color:#a6ffc5; letter-spacing:0.15em;">G _ S C H _ N K</strong>
          </p>
          `
        );
      },
    },

    // === BONUS INTERACTIVE ENTRIES & MINI-GAMES (25–32+) ===

    // 25. SNAKE (Real Playable Retro CRT Mini-Game!)
    snake: {
      key: 'snake',
      aliases: ['spiel', 'game', 'minispiel'],
      run() {
        RetroAudio.enterFound();
        const card = renderResultCard(
          'MINIGAME',
          'SNAKE.EXE',
          `
          <canvas class="mini-canvas" id="snake-canvas" width="240" height="120"></canvas>
          <div class="snake-controls">
            <span id="snake-score" class="result-subtext">SCORE: 0</span>
            <div style="display:flex; gap:4px;">
              <button type="button" class="mini-btn" data-dir="left">◀</button>
              <button type="button" class="mini-btn" data-dir="up">▲</button>
              <button type="button" class="mini-btn" data-dir="down">▼</button>
              <button type="button" class="mini-btn" data-dir="right">▶</button>
            </div>
          </div>
          `
        );
        startSnakeGame(card);
      },
    },

    // 26. MATRIX (Animated Green Digital Rain Canvas!)
    matrix: {
      key: 'matrix',
      aliases: ['hack', 'hacker', 'code'],
      run() {
        RetroAudio.enterFound();
        const card = renderResultCard(
          'CIPHER_STREAM',
          'MATRIX',
          `
          <canvas class="mini-canvas" id="matrix-canvas" width="240" height="110"></canvas>
          <p class="result-subtext">„Folge dem weißen Kaninchen – oder gib GEHEIMNIS ein.“</p>
          `
        );
        startMatrixRain(card.querySelector('#matrix-canvas'));
      },
    },

    // 27. LIEBE
    liebe: {
      key: 'liebe',
      aliases: ['herz', 'love'],
      run() {
        RetroAudio.chiptune();
        renderResultCard(
          'HEART.DAT',
          'LIEBE',
          `
          <p class="result-msg">♥ DATENSATZ GESICHERT: UNENDLICH ♥</p>
          <p class="result-subtext">Dieses gesamte Escape-Room-Spiel wurde nur für dich gebaut.</p>
          `
        );
      },
    },

    // 28. PIZZA
    pizza: {
      key: 'pizza',
      aliases: ['essen', 'hunger'],
      run() {
        RetroAudio.enterFound();
        renderResultCard(
          'DELIVERY',
          'PIZZA',
          `
          <p class="result-msg">„Bestellung empfangen. Geschätzte Lieferzeit: 999 Jahre.“</p>
          <p class="result-subtext">Extra Käse: bestätigt · Geduld: erforderlich.</p>
          `
        );
      },
    },

    // 29. MUSIK
    musik: {
      key: 'musik',
      aliases: ['music', 'song', 'melodie'],
      run() {
        RetroAudio.chiptune();
        renderResultCard(
          'AUDIO_SYNTH',
          'MUSIK',
          `
          <div class="eq-bars" aria-hidden="true">
            <span class="eq-bar" style="animation-delay:0s"></span>
            <span class="eq-bar" style="animation-delay:0.12s"></span>
            <span class="eq-bar" style="animation-delay:0.25s"></span>
            <span class="eq-bar" style="animation-delay:0.08s"></span>
            <span class="eq-bar" style="animation-delay:0.2s"></span>
            <span class="eq-bar" style="animation-delay:0.32s"></span>
          </div>
          <p class="result-msg">8-Bit-Synthesizer aktiv. Frequenz stabil.</p>
          `
        );
      },
    },

    // 30. GEBURTSTAG
    geburtstag: {
      key: 'geburtstag',
      aliases: ['birthday', 'party'],
      run() {
        RetroAudio.chiptune();
        renderResultCard(
          'EVENT_LOG',
          'GEBURTSTAG',
          `
          <p class="result-msg">★ ALLES GUTE ZUM GEBURTSTAG! ★</p>
          <p class="result-subtext">Ein echtes Geheimnis wartet bereits – probiere das Wort „GESCHENK“!</p>
          `
        );
      },
    },

    // 31. GRAVITY
    gravity: {
      key: 'gravity',
      aliases: ['mystery', 'bill', 'cipher'],
      run() {
        RetroAudio.ufoSweep();
        renderResultCard(
          'JOURNAL #3',
          'ANOMALIE',
          `
          <p class="result-msg">„Traue niemandem … außer demjenigen, der dieses Rätsel versteckt hat.“</p>
          <p class="result-subtext">Koordinaten verschlüsselt · Realität bleibt verdächtig.</p>
          `
        );
      },
    },

    // 32. STERN
    stern: {
      key: 'stern',
      aliases: ['sterne', 'himmel', 'sternbild'],
      run() {
        RetroAudio.enterFound();
        renderResultCard(
          'STAR_MAP',
          'STERN',
          `
          <p class="result-msg">✦ „Du hast deinen Platz zwischen den Sternen gefunden.“ ✦</p>
          <p class="result-subtext">Archiv-Eintrag aus Kapitel I geladen.</p>
          `
        );
      },
    },
  };

  // Build quick lookup map including all aliases
  const ENTRY_LOOKUP = new Map();
  Object.entries(SEARCH_DATABASE).forEach(([mainKey, entry]) => {
    ENTRY_LOOKUP.set(mainKey, entry);
    if (Array.isArray(entry.aliases)) {
      entry.aliases.forEach((a) => ENTRY_LOOKUP.set(a, entry));
    }
  });

  /* ------------------------------------------------------------------------
     7. Mini-Game Implementations (Retro CRT Snake & Matrix Rain)
     ------------------------------------------------------------------------ */

  function startSnakeGame(card) {
    const canvas = card.querySelector('#snake-canvas');
    const scoreEl = card.querySelector('#snake-score');
    const ctx = canvas.getContext('2d');
    const cell = 10;
    const cols = canvas.width / cell;
    const rows = canvas.height / cell;

    let snake = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }];
    let dir = { x: 1, y: 0 };
    let nextDir = { x: 1, y: 0 };
    let food = { x: 16, y: 6 };
    let score = 0;
    let alive = true;

    const placeFood = () => {
      food = {
        x: Math.floor(Math.random() * cols),
        y: Math.floor(Math.random() * rows),
      };
    };

    const setDir = (dx, dy) => {
      if (dx === -dir.x && dy === -dir.y) return;
      nextDir = { x: dx, y: dy };
    };

    card.querySelectorAll('[data-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = btn.dataset.dir;
        if (d === 'up') setDir(0, -1);
        if (d === 'down') setDir(0, 1);
        if (d === 'left') setDir(-1, 0);
        if (d === 'right') setDir(1, 0);
      });
    });

    state.activeSnakeKeyHandler = (e) => {
      if (document.activeElement === dom.queryInput) return;
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); setDir(0, -1); }
      if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); setDir(0, 1); }
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); setDir(-1, 0); }
      if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); setDir(1, 0); }
    };
    window.addEventListener('keydown', state.activeSnakeKeyHandler);

    state.activeMiniLoop = window.setInterval(() => {
      if (!alive || !document.body.contains(canvas)) {
        clearInterval(state.activeMiniLoop);
        return;
      }
      dir = nextDir;
      const head = {
        x: (snake[0].x + dir.x + cols) % cols,
        y: (snake[0].y + dir.y + rows) % rows,
      };

      if (snake.some((seg) => seg.x === head.x && seg.y === head.y)) {
        alive = false;
        RetroAudio.errorBuzz();
        scoreEl.textContent = `GAME OVER · SCORE: ${score}`;
        return;
      }

      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score += 10;
        RetroAudio.keyTick();
        scoreEl.textContent = `SCORE: ${score}`;
        placeFood();
      } else {
        snake.pop();
      }

      ctx.fillStyle = '#020b05';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#ffd866';
      ctx.fillRect(food.x * cell + 1, food.y * cell + 1, cell - 2, cell - 2);

      snake.forEach((s, idx) => {
        ctx.fillStyle = idx === 0 ? '#a6ffc5' : '#46ff88';
        ctx.fillRect(s.x * cell + 1, s.y * cell + 1, cell - 2, cell - 2);
      });
    }, 135);
  }

  function startMatrixRain(canvas) {
    const ctx = canvas.getContext('2d');
    const cols = Math.floor(canvas.width / 10);
    const drops = Array(cols).fill(1);
    const chars = '01アイウエオカキクケコMYSTERY42';

    state.activeMiniLoop = window.setInterval(() => {
      if (!document.body.contains(canvas)) {
        clearInterval(state.activeMiniLoop);
        return;
      }
      ctx.fillStyle = 'rgba(2, 11, 5, 0.18)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#46ff88';
      ctx.font = '10px monospace';

      for (let i = 0; i < drops.length; i++) {
        const ch = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(ch, i * 10, drops[i] * 10);
        if (drops[i] * 10 > canvas.height && Math.random() > 0.94) {
          drops[i] = 0;
        }
        drops[i]++;
      }
    }, 65);
  }

  /* ------------------------------------------------------------------------
     8. Main Query Dispatcher & Unknown-Word Reactions
     ------------------------------------------------------------------------ */

  function executeQuery(rawInput) {
    if (state.finaleTriggered) return;

    const normalized = normalizeQuery(rawInput);
    if (!normalized) return;

    stopActiveMiniEffects();
    closeImagePopup();
    dom.queryInput.value = '';

    // 1. Check Secret Finale Word (triggers ONCE only!)
    if (FINALE_CONFIG.secretWords.includes(normalized)) {
      addHistoryEntry(normalized.toUpperCase(), rawInput.trim());
      triggerGrandFinale();
      return;
    }

    // 2. Check Known Database Entry
    const entry = ENTRY_LOOKUP.get(normalized);
    if (entry) {
      addHistoryEntry(normalized.toUpperCase(), rawInput.trim());
      recordDiscovery(entry.key);
      entry.run();
      return;
    }

    // 3. Unknown Query -> Rotating mysterious responses + occasional rare system whisper
    state.unknownCount += 1;
    addHistoryEntry(normalized.toUpperCase(), rawInput.trim());
    RetroAudio.unknown();

    const msg = UNKNOWN_RESPONSES[(state.unknownCount - 1) % UNKNOWN_RESPONSES.length];
    let whisperHtml = '';
    if (state.unknownCount % 3 === 0) {
      const whisper =
        RARE_SYSTEM_WHISPERS[Math.floor(state.unknownCount / 3 - 1) % RARE_SYSTEM_WHISPERS.length];
      whisperHtml = `<p class="result-subtext term-warn">${whisper}</p>`;
    }

    renderResultCard(
      'NO_MATCH',
      normalized.toUpperCase(),
      `
      <p class="result-msg">„${msg}“</p>
      ${whisperHtml}
      `
    );
  }

  /* ------------------------------------------------------------------------
     9. The Grand Finale Sequence ("Dreh dich um.") – Strictly One-Time!
     ------------------------------------------------------------------------ */

  function typeTextSlowly(el, text, speedMs = 52) {
    return new Promise((resolve) => {
      let i = 0;
      const tick = () => {
        if (i < text.length) {
          el.textContent += text[i];
          if (text[i] !== ' ') RetroAudio.keyTick();
          i++;
          window.setTimeout(tick, speedMs);
        } else {
          resolve();
        }
      };
      tick();
    });
  }

  async function triggerGrandFinale() {
    if (state.finaleTriggered) return;
    state.finaleTriggered = true;

    try {
      window.localStorage.setItem(FINALE_CONFIG.storageKey, 'true');
    } catch (_) {
      // Ignore storage restrictions
    }

    stopActiveMiniEffects();
    dom.queryInput.disabled = true;
    dom.queryInput.blur();
    dom.blinkCursor.classList.add('is-frozen');
    dom.root.classList.add('finale-active');

    // Step 1: Screen flickers intensely & all open windows close
    RetroAudio.finalePulse();
    dom.crtScreen.classList.add('is-finale-flicker');
    dom.chaosLayer.innerHTML = '';
    dom.ufoStage.innerHTML = '';

    await wait(950);
    dom.output.innerHTML = '';
    dom.crtFinaleScreen.classList.add('is-active');
    dom.crtFinaleScreen.setAttribute('aria-hidden', 'false');

    // Step 2: Slowly type Line 1
    await wait(700);
    const p1 = document.createElement('p');
    dom.finaleLines.appendChild(p1);
    await typeTextSlowly(p1, '„Du hast es tatsächlich bis hierher geschafft.“', 56);

    // Step 3: Pause, then slowly type Line 2
    await wait(1400);
    const p2 = document.createElement('p');
    dom.finaleLines.appendChild(p2);
    await typeTextSlowly(
      p2,
      '„Ich glaube, du suchst etwas. Aber vielleicht solltest du nicht länger auf diesen Bildschirm schauen.“',
      52
    );

    // Step 4: Pause, then CRT powers off into complete pitch black
    await wait(2400);
    RetroAudio.powerDown();
    dom.blackoutFinale.classList.add('is-active', 'is-shutting-down');
    dom.blackoutFinale.setAttribute('aria-hidden', 'false');

    // Step 5: Brief suspenseful darkness -> "Dreh dich um."
    await wait(2200);
    dom.blackoutFinale.classList.add('show-reveal');
  }

  function restartComputerRoom() {
    // Clear any saved finale lock and reload cleanly into fresh Mystery Computer
    try {
      window.localStorage.removeItem(FINALE_CONFIG.storageKey);
    } catch (_) {}
    window.location.href = 'index.html';
  }

  function clearAllSavedProgress() {
    try {
      window.localStorage.removeItem('escapeRoom_level1_solved');
      window.localStorage.removeItem('escapeRoom_level2_solved');
      window.localStorage.removeItem('escapeRoom_level3_solved');
      window.localStorage.removeItem(FINALE_CONFIG.storageKey);
    } catch (_) {}
  }

  function wait(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  /* ------------------------------------------------------------------------
     10. Event Binding & Initialization
     ------------------------------------------------------------------------ */

  function bindEvents() {
    window.addEventListener('resize', layoutDeskStage);

    // Clicking anywhere on CRT monitor or the keyboard in the video focuses the search prompt!
    dom.crtScreen.addEventListener('click', (e) => {
      if (state.finaleTriggered) return;
      if (e.target.closest('button, .history-item, .doll-svg, .chaos-win')) return;
      dom.queryInput.focus();
    });

    dom.keyboardHotspot.addEventListener('click', () => {
      if (state.finaleTriggered) return;
      RetroAudio.keyTick();
      dom.queryInput.focus();
    });

    dom.queryInput.addEventListener('input', () => {
      RetroAudio.keyTick();
    });

    dom.queryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      executeQuery(dom.queryInput.value);
    });

    // Retro Image Pop-Up close handlers
    dom.btnPopupClose.addEventListener('click', closeImagePopup);
    dom.btnPopupOk.addEventListener('click', closeImagePopup);
    dom.imagePopupOverlay.addEventListener('click', (e) => {
      if (e.target === dom.imagePopupOverlay) closeImagePopup();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeImagePopup();
    });

    // Top-left Room Restart & Full Game Restart controls
    if (dom.btnRestartRoom) {
      dom.btnRestartRoom.addEventListener('click', restartComputerRoom);
    }
    if (dom.btnFullRestart) {
      dom.btnFullRestart.addEventListener('click', clearAllSavedProgress);
    }

    // Zoom Monitor toggle
    dom.btnZoom.addEventListener('click', () => {
      const zoomed = dom.root.classList.toggle('is-zoomed');
      dom.btnZoom.setAttribute('aria-pressed', String(zoomed));
      dom.btnZoomLabel.textContent = zoomed ? '⊟ TISCHANSICHT' : '⛶ MONITOR ZOOM';
    });

    // Sound toggle
    dom.btnAudio.addEventListener('click', () => {
      const on = RetroAudio.toggle();
      dom.btnAudio.setAttribute('aria-pressed', String(on));
      dom.btnAudioLabel.textContent = on ? '♪ AUDIO: AN' : '♪ AUDIO: AUS';
    });

    // Ensure seamless looping video starts cleanly if autoplay was paused
    document.addEventListener(
      'pointerdown',
      () => {
        if (dom.video && dom.video.paused) {
          dom.video.play().catch(() => {});
        }
      },
      { once: true }
    );
  }

  function init() {
    layoutDeskStage();
    updateClock();
    window.setInterval(updateClock, 1000);
    bindEvents();

    // Clear any old sticky finale lock so reloading never traps the user on "Dreh dich um."
    try {
      window.localStorage.removeItem(FINALE_CONFIG.storageKey);
    } catch (_) {}

    if (window.innerWidth > 720) {
      window.setTimeout(() => dom.queryInput.focus(), 250);
    }
  }

  window.EscapeRoomLevel4 = {
    level: 4,
    search: executeQuery,
    resetFinaleLock() {
      try { window.localStorage.removeItem(FINALE_CONFIG.storageKey); } catch (_) {}
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
