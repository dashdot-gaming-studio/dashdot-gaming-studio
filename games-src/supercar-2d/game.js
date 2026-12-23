(() => {
  'use strict';

  // ---------- Storage helper (bridge.storage with in-memory fallback) ----------
  const __memStore = {};
    const Storage = {
    get(key) {
      if (key in __memStore) return __memStore[key];
      try {
        if (window.bridge && window.bridge.storage && typeof window.bridge.storage.get === 'function') {
          // bridge.storage is async; we can't sync-read, so return memStore only
        }
        return localStorage.getItem(key);
      } catch (_) { return null; }
    },
    set(key, val) {
      __memStore[key] = val;
      try {
        if (window.bridge && window.bridge.storage && typeof window.bridge.storage.set === 'function') {
          Promise.resolve(window.bridge.storage.set(key, val)).catch(() => {});
        } else {
          localStorage.setItem(key, String(val));
        }
      } catch (_) {}
    },
    remove(key) {
      delete __memStore[key];
      try {
        if (window.bridge && window.bridge.storage && typeof window.bridge.storage.remove === 'function') {
          Promise.resolve(window.bridge.storage.remove(key)).catch(() => {});
        } else {
          localStorage.removeItem(key);
        }
      } catch (_) {}
    },
    async load(key) {
      try {
        if (window.bridge && window.bridge.storage && typeof window.bridge.storage.get === 'function') {
          const v = await window.bridge.storage.get(key);
          if (v !== undefined && v !== null) { __memStore[key] = v; return v; }
        }
      } catch (_) {}
      return Storage.get(key);
    }
  };


  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });

  const els = {
    score: document.getElementById('score'),
    best: document.getElementById('best'),
    bestStart: document.getElementById('bestStart'),
    bestOver: document.getElementById('bestOver'),
    finalScore: document.getElementById('finalScore'),
    startOverlay: document.getElementById('startOverlay'),
    overOverlay: document.getElementById('overOverlay'),
    startBtn: document.getElementById('startBtn'),
    restartBtn: document.getElementById('restartBtn'),
    fsBtn: document.getElementById('fsBtn'),
    pauseBtn: document.getElementById('pauseBtn'),
    pauseOverlay: document.getElementById('pauseOverlay'),
    resumeBtn: document.getElementById('resumeBtn'),
    pauseRestartBtn: document.getElementById('pauseRestartBtn'),
    pauseScore: document.getElementById('pauseScore'),
    settingsBtn: document.getElementById('settingsBtn'),
    settingsOverlay: document.getElementById('settingsOverlay'),
    colorSwatches: document.getElementById('colorSwatches'),
    lightToggle: document.getElementById('lightToggle'),
    speedSeg: document.getElementById('speedSeg'),
    resetBestBtn: document.getElementById('resetBestBtn'),
    settingsDoneBtn: document.getElementById('settingsDoneBtn')
  };

  const BEST_KEY = 'dashdot_supercar2d_best';
  const COINS_KEY = 'dashdot_supercar2d_coins';

  function loadBest() {
    return memoryStore.best;
  }
  function loadCoins() { return memoryStore.coins; }
  function saveCoins(v) {
    memoryStore.coins = v;
    try {
      if (window.bridge && window.bridge.storage && typeof window.bridge.storage.set === 'function') {
        window.bridge.storage.set(COINS_KEY, v).catch(() => {});
      }
    } catch (_) {}
  }
  function addCoins(n) {
    coins += n;
    saveCoins(coins);
    updateCoinUI();
  }
  function updateCoinUI() {
    const el = document.getElementById('coins');
    if (el) el.textContent = String(coins);
  }
  function saveBest(v) {
    memoryStore.best = v;
    try {
      if (window.bridge && window.bridge.storage && typeof window.bridge.storage.set === 'function') {
        Promise.resolve(window.bridge.storage.set(BEST_KEY, v)).catch(() => {});
      }
    } catch (_) {}
  }

  const memoryStore = {
    best: 0,
    coins: 0,
    settings: { presetIndex: 0, lightOff: false, speed: 1 }
  };
  let coins = 0;
  const MILESTONES = [50, 100, 200, 300, 500];

  let best = loadBest();

  const SETTINGS_KEY = 'dashdot_supercar2d_settings';
  const CAR_PRESETS = [
    { name: 'Purple', body: '#9b7bfa', accent: '#67e8f9' },
    { name: 'Cyan',   body: '#22d3ee', accent: '#ffffff' },
    { name: 'Pink',   body: '#f472b6', accent: '#fde68a' },
    { name: 'Green',  body: '#34d399', accent: '#a7f3d0' },
    { name: 'Orange', body: '#fb923c', accent: '#fff7ed' },
    { name: 'Yellow', body: '#fbbf24', accent: '#ffffff' },
    { name: 'Red',    body: '#f87171', accent: '#fee2e2' },
    { name: 'Blue',   body: '#60a5fa', accent: '#e0f2fe' },
    { name: 'White',  body: '#e2e8f0', accent: '#9b7bfa' }
  ];

  function loadSettings() {
    return Object.assign({}, memoryStore.settings);
  }
  function saveSettings() {
    memoryStore.settings = Object.assign({}, settings);
    try {
      if (window.bridge && window.bridge.storage && typeof window.bridge.storage.set === 'function') {
        window.bridge.storage.set(SETTINGS_KEY, JSON.stringify(settings));
      }
    } catch (_) {}
  }
  let settings = loadSettings();

  let W = 0, H = 0, DPR = 1;
  let roadW = 0, roadX = 0, laneW = 0, carW = 0, carH = 0, playerY = 0, minX = 0, maxX = 0;
  let roadGrad = null;
  let gameScale = 1;
  let gameScale = 1;

  const state = {
    mode: 'start',
    paused: false,
    time: 0,
    distance: 0,
    score: 0,
    shownScore: -1,
    coinsEarned: 0,
    milestoneHit: {},
    speed: 0,
    roadOffset: 0,
    shake: 0,
    overAt: 0,
    overTimer: 0,
    spawnTimer: 0.55,
    laneCooldown: [0, 0, 0],
    traffic: [],
    particles: [],
    player: { x: 0, targetX: 0, y: 0, tilt: 0, crashed: false },
    keys: { left: false, right: false },
    pointer: { active: false, x: 0 }
  };

  let lastTs = 0;

  // ---------- Audio ----------
  let actx = null;

  function ensureAudio() {
    if (!actx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) actx = new AC();
      } catch (_) { actx = null; }
    }
    if (actx && actx.state === 'suspended') {
      actx.resume().catch(() => {});
    }
  }

  function tone(freq, dur, gain) {
    if (!actx) return;
    try {
      const t = actx.currentTime;
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch (_) {}
  }

  function playStart() {
    tone(520, 0.09, 0.05);
    setTimeout(() => tone(680, 0.10, 0.045), 90);
  }

  function playCrash() {
    if (!actx) return;
    try {
      const sr = actx.sampleRate;
      const dur = 0.4;
      const buf = actx.createBuffer(1, Math.floor(sr * dur), sr);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        const t = i / sr;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t / dur, 2.2) * 0.7;
      }
      const src = actx.createBufferSource();
      src.buffer = buf;
      const g = actx.createGain();
      g.gain.value = 0.32;
      src.connect(g).connect(actx.destination);
      src.start();
    } catch (_) {}
  }

  // ---------- Helpers ----------
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function rr(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  // ---------- Layout ----------
  function computeLayout() {
    // Reference design: 360x640 -> scale 1.0. Mini screens scale down proportionally.
    const uiScale = Math.max(0.42, Math.min(1.0, Math.min(W / 360, H / 640)));
    gameScale = uiScale;

    // Road: width-proportional, capped, with proportional minimum
    const maxRoad = 460;
    const minRoad = 140 * uiScale;
    roadW = Math.max(minRoad, Math.min(W * 0.86, maxRoad));
    roadX = (W - roadW) / 2;
    laneW = roadW / 3;

    // Car: based on lane width AND on UI scale so it never stays too big on mini screens
    const byLane = laneW * 0.62;
    const byScale = 62 * uiScale;
    carW = Math.max(12, Math.min(byLane, byScale));
    carH = carW * 1.85;

    const bottomPad = Math.max(6, H * 0.04);
    playerY = H - carH * 1.35 - bottomPad;

    minX = roadX + carW / 2 + 4;
    maxX = roadX + roadW - carW / 2 - 4;

    roadGrad = ctx.createLinearGradient(roadX, 0, roadX + roadW, 0);
    roadGrad.addColorStop(0, '#0a0a12');
    roadGrad.addColorStop(0.5, '#10101c');
    roadGrad.addColorStop(1, '#0a0a12');

    // Expose to CSS for HUD scaling if needed
    try { document.documentElement.style.setProperty('--game-scale', uiScale.toFixed(3)); } catch (_) {}
  }


  // V14_CLEAN_HOOK
  const v14Coins = [];
  const v14Borders = [];
  let v14CoinTimer = 0;
  let v14LastKm = 0;
  let v14BannerTimer = 0;
  let v14AudioCtx = null;

  function v14CoinSfx() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!v14AudioCtx) v14AudioCtx = new AC();
      if (v14AudioCtx.state === 'suspended') v14AudioCtx.resume().catch(() => {});
      const t = v14AudioCtx.currentTime;
      const osc = v14AudioCtx.createOscillator();
      const g = v14AudioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, t);
      osc.frequency.exponentialRampToValueAtTime(1480, t + 0.08);
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(v14AudioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    } catch (_) {}
  }

  function v14ShowKmBanner(km) {
    const el = document.getElementById('kmBanner');
    if (!el) return;
    el.textContent = '🏁 ' + km + ' KM CLEAR! +25 COINS';
    el.classList.remove('hidden');
    v14BannerTimer = 2.2;
  }

  function v14DrawZebra(y) {
    if (typeof roadX === 'undefined' || typeof roadW === 'undefined') return;
    const sq = Math.max(10, 18 * gameScale);
    const cols = Math.max(4, Math.ceil(roadW / sq));
    const cellW = roadW / cols;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = ((r + c) % 2 === 0) ? '#f8fafc' : '#0f172a';
        ctx.fillRect(roadX + c * cellW, y + r * sq, cellW + 0.5, sq + 0.5);
      }
    }
  }


  // V15_RUN_COIN_RULES: no auto coin, reset on crash/start, road pickup + 1km border only
  let v15RunCoins = 0;
  function v15SetCoins(val) {
    v15RunCoins = Math.max(0, Math.floor(val));
    const el = document.getElementById('coins');
    if (el) el.textContent = String(v15RunCoins);
    try { Storage.set('supercar2d_run_coins', String(v15RunCoins)); } catch (_) {}
  }
  function v15AddCoins(delta) {
    v15SetCoins(v15RunCoins + delta);
  }
  function v15ResetCoins() {
    v15SetCoins(0);
    if (typeof v14Coins !== 'undefined') v14Coins.length = 0;
    if (typeof v14Borders !== 'undefined') v14Borders.length = 0;
    if (typeof v14LastKm !== 'undefined') v14LastKm = 0;
  }

  // Override addCoins if global/local helper exists by hooking crash/start events
  window.addEventListener('pointerdown', function() {
    if (typeof state !== 'undefined' && state.mode === 'menu' && v15RunCoins !== 0) {
      v15ResetCoins();
    }
  }, { passive: true });

  const __v15OrigCrash = typeof onCrash === 'function' ? onCrash : null;
  if (__v15OrigCrash) {
    onCrash = function() {
      const res = __v15OrigCrash.apply(this, arguments);
      v15ResetCoins();
      return res;
    };
  }

  // Watch mode transitions to gameOver / menu so every crash resets coins
  let v15PrevMode = null;
  setInterval(function() {
    if (typeof state === 'undefined') return;
    if (state.mode !== v15PrevMode) {
      if (state.mode === 'gameover' || state.mode === 'menu') {
        v15ResetCoins();
      }
      v15PrevMode = state.mode;
    }
    const el = document.getElementById('coins');
    if (el && el.textContent !== String(v15RunCoins)) {
      el.textContent = String(v15RunCoins);
    }
  }, 120);


  // V15_BEST_COIN_AND_3X: every coin = 3, BEST COIN persistence, reset on crash/new run
  const V15_BEST_COIN_KEY = 'supercar2d_best_coin_v1';
  let v15BestCoins = 0;
  try {
    v15BestCoins = Math.max(0, parseInt((__memStore[V15_BEST_COIN_KEY] || (()=>{try{return Storage.get(V15_BEST_COIN_KEY)}catch(_){return null}})()) || '0', 10) || 0);
  } catch (_) {}

  function v15SyncBestCoinUI() {
    const el = document.getElementById('bestCoins');
    if (el) el.textContent = String(v15BestCoins);
  }
  v15SyncBestCoinUI();

  const __v15SetCoinsPrev = typeof v15SetCoins === 'function' ? v15SetCoins : null;
  v15SetCoins = function(val) {
    const clean = Math.max(0, Math.floor(val));
    if (clean > v15BestCoins) {
      v15BestCoins = clean;
      try { Storage.set(V15_BEST_COIN_KEY, String(v15BestCoins)); } catch (_) {}
    }
    if (__v15SetCoinsPrev) __v15SetCoinsPrev(clean);
    const el = document.getElementById('coins');
    if (el) el.textContent = String(clean);
    v15SyncBestCoinUI();
  };

  // Hook restart / start buttons so new run always resets current COINS to 0
  ['startBtn', 'restartBtn', 'playAgainBtn'].forEach(function(id) {
    const btn = document.getElementById(id);
    if (btn && !btn.dataset.v15ResetBound) {
      btn.dataset.v15ResetBound = '1';
      btn.addEventListener('click', function() {
        if (typeof v15ResetCoins === 'function') v15ResetCoins();
        v15SyncBestCoinUI();
      });
    }
  });

  function v14StepAndDraw(dt) {
    const safeDt = Math.min(dt || 0.016, 0.05);
    if (typeof state === 'undefined' || typeof roadX === 'undefined' || typeof roadW === 'undefined') return;

    if (state.mode === 'menu') {
      v14LastKm = 0;
      v14Borders.length = 0;
      v14Coins.length = 0;
      return;
    }

    const playing = (state.mode === 'playing' && !state.paused);
    const speedPx = state.speed || 260;

    // Anti-jam spacing between cars in same/adjacent lane
    if (playing && Array.isArray(state.traffic)) {
      for (let i = 0; i < state.traffic.length; i++) {
        for (let j = i + 1; j < state.traffic.length; j++) {
          const a = state.traffic[i];
          const b = state.traffic[j];
          if (Math.abs(a.x - b.x) < 60 && Math.abs(a.y - b.y) < 185) {
            b.y = Math.min(a.y, b.y) - 195;
          }
        }
      }
    }

    // 1km zebra winning border
    const distMeters = Math.floor((state.distance || 0) / 24);
    const kmReached = Math.floor(distMeters / 1000);
    if (playing && kmReached > v14LastKm) {
      v14LastKm = kmReached;
      v14Borders.push({ y: -40, km: kmReached, awarded: false });
    }

    // Spawn coins on road
    if (playing) {
      v14CoinTimer += safeDt;
      if (v14CoinTimer >= 0.78) {
        v14CoinTimer = 0;
        const lanes = [0.18, 0.5, 0.82];
        const cx = roadX + roadW * lanes[Math.floor(Math.random() * lanes.length)];
        const blocked = Array.isArray(state.traffic) && state.traffic.some(t => Math.abs(t.x - cx) < 46 && t.y < 120);
        if (!blocked) v14Coins.push({ x: cx, y: -28, r: Math.max(8, 15 * gameScale) });
      }
    }

    const px = state.player ? state.player.x : (W / 2);
    const py = state.player ? state.player.y : (H * 0.78);

    for (let i = v14Borders.length - 1; i >= 0; i--) {
      const b = v14Borders[i];
      if (playing) b.y += speedPx * safeDt;
      v14DrawZebra(b.y);
      if (!b.awarded && b.y >= py - 24) {
        b.awarded = true;
        v15AddCoins(3);
        v14CoinSfx();
        v14ShowKmBanner(b.km);
      }
      if (b.y > H + 90) v14Borders.splice(i, 1);
    }

    for (let i = v14Coins.length - 1; i >= 0; i--) {
      const c = v14Coins[i];
      if (playing) c.y += speedPx * safeDt;

      ctx.save();
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, 3 * gameScale);
      ctx.strokeStyle = '#fef9c3';
      ctx.stroke();
      ctx.fillStyle = '#713f12';
      ctx.font = 'bold ' + Math.max(8, Math.round(13 * gameScale)) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('C', c.x, c.y + 0.5);
      ctx.restore();

      if (Math.hypot(c.x - px, c.y - py) < c.r + Math.max(14, carW * 0.55)) {
        v14Coins.splice(i, 1);
        v15AddCoins(3);
        v14CoinSfx();
      } else if (c.y > H + 60) {
        v14Coins.splice(i, 1);
      }
    }

    if (v14BannerTimer > 0) {
      v14BannerTimer -= safeDt;
      if (v14BannerTimer <= 0) {
        const el = document.getElementById('kmBanner');
        if (el) el.classList.add('hidden');
      }
    }
  }

  function resize() {
    // iframe-safe: prefer parent size if window is tiny, fallback to 360x640
    let cw = canvas.clientWidth || window.innerWidth || 360;
    let ch = canvas.clientHeight || window.innerHeight || 640;
    if (cw < 200) cw = 360;
    if (ch < 300) ch = 640;

    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = cw;
    H = ch;
    canvas.width = Math.max(1, Math.round(W * DPR));
    canvas.height = Math.max(1, Math.round(H * DPR));
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    computeLayout();

    if (!state.player.x) {
      state.player.x = state.player.targetX = W / 2;
    } else {
      state.player.x = clamp(state.player.x, minX, maxX);
      state.player.targetX = clamp(state.player.targetX, minX, maxX);
    }
    state.player.y = playerY;
  }

  // ---------- UI ----------
  function updateBestUI() {
    const b = String(best);
    els.best.textContent = b;
    els.bestStart.textContent = b;
    els.bestOver.textContent = b;
  }

  // ---------- Game flow ----------
  function resetRun() {
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.shownScore = -1;
    state.coinsEarned = 0;
    state.milestoneHit = {};
    state.speed = 250 * settings.speed;
    state.spawnTimer = 0.55;
    state.laneCooldown = [0, 0, 0];
    state.traffic.length = 0;
    state.particles.length = 0;
    state.shake = 0;
    state.player.crashed = false;
    state.player.x = state.player.targetX = W / 2;
    state.player.tilt = 0;
    state.player.y = playerY;
    state.pointer.active = false;
    state.keys.left = false;
    state.keys.right = false;
    els.score.textContent = '0';

    if (state.overTimer) {
      clearTimeout(state.overTimer);
      state.overTimer = 0;
    }
    els.overOverlay.classList.add('hidden');
    state.paused = false;
    if (els.pauseOverlay) els.pauseOverlay.classList.add('hidden');
    updatePauseBtn();
  }

  function startGame() {
    reviveUsedThisRun = false; trackedRunCoins = 0; loadBank();
    ensureAudio();
    if (state.mode === 'playing' && !state.paused) return;
    if (state.mode === 'over' && performance.now() - state.overAt < 550) return;

    resetRun();
    state.mode = 'playing';
    state.paused = false;
    els.startOverlay.classList.add('hidden');
    els.overOverlay.classList.add('hidden');
    if (els.pauseOverlay) els.pauseOverlay.classList.add('hidden');
    updatePauseBtn();
    playStart();
    lastTs = 0;
  }

  function spawnParticles() {
    const px = state.player.x;
    const py = state.player.y;
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 260;
      const life = 0.55 + Math.random() * 0.45;
      state.particles.push({
        x: px + (Math.random() - 0.5) * carW * 0.6,
        y: py + (Math.random() - 0.5) * carH * 0.5,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life,
        max: life,
        size: 2 + Math.random() * 4,
        color: Math.random() < 0.5 ? '#9b7bfa' : (Math.random() < 0.5 ? '#ffffff' : '#ffb86b')
      });
    }
  }

  function showGameOverAd() {
    try {
      if (window.bridge && window.bridge.advertisement && typeof window.bridge.advertisement.showInterstitial === 'function') {
        window.bridge.advertisement.showInterstitial('game_over');
      }
    } catch (e) {}
  }

  function endGame() {
    state.mode = 'over';
    state.paused = false;
    if (els.pauseOverlay) els.pauseOverlay.classList.add('hidden');
    updatePauseBtn();
    state.overAt = performance.now();
    state.player.crashed = true;
    state.shake = 0.55;
    spawnParticles();
    playCrash();
    setTimeout(showGameOverAd, 600);

    if (state.score > best) {
      best = state.score;
      saveBest(best);
    }
    const earned = state.coinsEarned || 0;
    let bonus = 0;
    for (const m of MILESTONES) { if (state.score >= m && !state.milestoneHit[m]) { bonus += 10; state.milestoneHit[m] = true; } }
    if (earned + bonus > 0) addCoins(earned + bonus);
    updateBestUI();

    state.overTimer = setTimeout(() => {
      if (state.mode !== 'over') return;
      els.finalScore.textContent = String(state.score);
      els.bestOver.textContent = String(best);
      els.overOverlay.classList.remove('hidden');
      showReviveOffer();
    }, 520);

    if (navigator.vibrate) {
      try { navigator.vibrate(40); } catch (_) {}
    }
  }

  // ---------- Pause ----------
  function updatePauseBtn() {
    if (!els.pauseBtn) return;
    const show = state.mode === 'playing' && !state.paused;
    els.pauseBtn.style.display = show ? '' : 'none';
  }

  function pauseGame() {
    if (state.mode !== 'playing' || state.paused) return;
    state.paused = true;
    state.keys.left = false;
    state.keys.right = false;
    state.pointer.active = false;
    if (els.pauseScore) els.pauseScore.textContent = String(state.score);
    if (els.pauseOverlay) els.pauseOverlay.classList.remove('hidden');
    updatePauseBtn();
    tone(400, 0.08, 0.04);
  }

  function resumeGame() {
    if (state.mode !== 'playing' || !state.paused) return;
    state.paused = false;
    if (els.pauseOverlay) els.pauseOverlay.classList.add('hidden');
    updatePauseBtn();
    ensureAudio();
    tone(560, 0.08, 0.04);
    lastTs = 0;
  }

  function togglePause() {
    if (state.mode !== 'playing') return;
    if (state.paused) resumeGame();
    else pauseGame();
  }

  // ---------- Settings ----------
  let settingsPrevPaused = false;
  let settingsResumeAfterClose = false;

  function renderSettingsUI() {
    if (els.colorSwatches) {
      [...els.colorSwatches.children].forEach((btn, i) => {
        btn.classList.toggle('active', i === settings.presetIndex);
      });
    }
    if (els.lightToggle) {
      const on = !settings.lightOff;
      els.lightToggle.textContent = on ? 'ON' : 'OFF';
      els.lightToggle.classList.toggle('on', on);
      els.lightToggle.setAttribute('aria-pressed', String(on));
    }
    if (els.speedSeg) {
      [...els.speedSeg.querySelectorAll('button')].forEach(btn => {
        btn.classList.toggle('active', Number(btn.dataset.speed) === settings.speed);
      });
    }
  }

  function buildSettingsUI() {
    if (els.colorSwatches && !els.colorSwatches.children.length) {
      CAR_PRESETS.forEach((p, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'swatch-btn';
        b.style.background = p.body;
        b.title = p.name;
        b.setAttribute('aria-label', p.name + ' car color');
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          settings.presetIndex = i;
          saveSettings();
          renderSettingsUI();
        });
        els.colorSwatches.appendChild(b);
      });
    }
    if (els.lightToggle) {
      els.lightToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        settings.lightOff = !settings.lightOff;
        saveSettings();
        renderSettingsUI();
      });
    }
    if (els.speedSeg) {
      els.speedSeg.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const v = Number(btn.dataset.speed);
          if ([1.5, 2, 2.5].includes(v)) {
            settings.speed = v;
            saveSettings();
            renderSettingsUI();
          }
        });
      });
    }
    if (els.resetBestBtn) {
      els.resetBestBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        best = 0;
        saveBest(0);
        updateBestUI();
        els.resetBestBtn.textContent = 'Best Reset ✓';
        setTimeout(() => { if (els.resetBestBtn) els.resetBestBtn.textContent = 'Reset Best Score'; }, 1400);
      });
    }
    if (els.settingsDoneBtn) {
      els.settingsDoneBtn.addEventListener('click', (e) => {
        if (typeof saveSettings === "function") saveSettings();
        if (typeof renderSettingsUI === "function") renderSettingsUI();
        e.stopPropagation();
        closeSettings();
      });
    }
    renderSettingsUI();
  }

  function openSettings() {
    if (!els.settingsOverlay) return;
    if (!els.settingsOverlay.classList.contains('hidden')) return;
    settingsPrevPaused = state.paused;
    settingsResumeAfterClose = false;
    if (state.mode === 'playing') {
      if (!state.paused) {
        pauseGame();
        settingsResumeAfterClose = true;
      }
      if (els.pauseOverlay) els.pauseOverlay.classList.add('hidden');
    }
    els.settingsOverlay.classList.remove('hidden');
    renderSettingsUI();
  }

  function closeSettings() {
    if (!els.settingsOverlay) return;
    els.settingsOverlay.classList.add('hidden');
    if (state.mode === 'playing') {
      if (settingsResumeAfterClose && state.paused) {
        settingsResumeAfterClose = false;
        resumeGame();
      } else if (settingsPrevPaused && state.paused && els.pauseOverlay) {
        els.pauseOverlay.classList.remove('hidden');
        updatePauseBtn();
      }
    }
    settingsPrevPaused = false;
    settingsResumeAfterClose = false;
  }

  function toggleSettings() {
    if (!els.settingsOverlay) return;
    if (els.settingsOverlay.classList.contains('hidden')) openSettings();
    else closeSettings();
  }

  // ---------- Spawning / collisions ----------
  function spawnTraffic() {
    const lanes = [0, 1, 2].filter(lane =>
      state.laneCooldown[lane] <= 0 &&
      !state.traffic.some(t => t.lane === lane && t.y < t.h * 2.2 + 40)
    );
    if (!lanes.length) return;

    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    const w = carW * (0.92 + Math.random() * 0.14);
    const h = w * 1.85;
    const x = roadX + laneW * (lane + 0.5) + (Math.random() - 0.5) * laneW * 0.12;
    const colors = ['#38bdf8', '#f472b6', '#fbbf24', '#34d399', '#f87171', '#c084fc', '#e2e8f0', '#fb923c', '#60a5fa'];
    const body = colors[Math.floor(Math.random() * colors.length)];
    const relFactor = 0.34 + Math.random() * 0.24;

    state.traffic.push({
      lane, x, y: -h - Math.random() * 40, w, h, body,
      vy: state.speed * relFactor + 30
    });
    state.laneCooldown[lane] = 0.42;
  }

  function hit(a, b) {
    const padX = Math.min(a.w, b.w) * 0.16;
    const padY = Math.min(a.h, b.h) * 0.10;
    return Math.abs(a.x - b.x) < (a.w + b.w) / 2 - padX &&
           Math.abs(a.y - b.y) < (a.h + b.h) / 2 - padY;
  }

  // ---------- Updates ----------
  function update(dt) {
    state.time += dt;
    const difficulty = Math.min(1, state.time / 70);
    state.speed = (250 + 430 * difficulty) * settings.speed;

    state.distance += state.speed * dt;
    state.score = Math.floor(state.distance / 24);
    const newCoins = Math.floor(state.distance / 480);
    if (newCoins > state.coinsEarned) { state.coinsEarned = newCoins; }

    if (state.score !== state.shownScore) {
      state.shownScore = state.score;
      els.score.textContent = String(state.score);
    }

    state.roadOffset += state.speed * dt;

    // Player steering
    const dir = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0);
    if (dir !== 0) state.player.targetX += dir * 540 * dt;
    if (state.pointer.active) state.player.targetX = state.pointer.x;

    state.player.targetX = clamp(state.player.targetX, minX, maxX);
    const dx = state.player.targetX - state.player.x;
    state.player.x += dx * Math.min(1, dt * 14);

    const targetTilt = clamp(dx / 90, -1, 1) * 0.2;
    state.player.tilt += (targetTilt - state.player.tilt) * Math.min(1, dt * 10);
    state.player.y = playerY;

    // Spawn timing
    state.spawnTimer -= dt;
    for (let i = 0; i < 3; i++) {
      state.laneCooldown[i] = Math.max(0, state.laneCooldown[i] - dt);
    }
    if (state.spawnTimer <= 0) {
      const interval = (0.95 - 0.45 * difficulty) / Math.pow(settings.speed, 0.75);
      state.spawnTimer = Math.max(0.68, interval * 1.45 + (Math.random() - 0.5) * 0.25);
      spawnTraffic();
    }

    // Move traffic
    for (let i = state.traffic.length - 1; i >= 0; i--) {
      const t = state.traffic[i];
      t.y += t.vy * dt;
      if (t.y > H + t.h) state.traffic.splice(i, 1);
    }

    // Collision check
    const p = { x: state.player.x, y: state.player.y, w: carW, h: carH };
    for (const t of state.traffic) {
      if (hit(p, t)) {
        endGame();
        break;
      }
    }

    if (state.shake > 0) {
      state.shake = Math.max(0, state.shake - dt * 1.6);
    }
  }

  function updateOver(dt) {
    if (state.shake > 0) {
      state.shake = Math.max(0, state.shake - dt * 1.8);
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= (1 - Math.min(1, dt * 2.4));
      p.vy *= (1 - Math.min(1, dt * 2.4));
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
  }

  // ---------- Color helpers ----------
  function hexToRgb(hex) {
    hex = String(hex || '#ffffff').replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    const n = parseInt(hex, 16);
    if (!isFinite(n)) return { r: 255, g: 255, b: 255 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function shade(hex, amt) {
    const c = hexToRgb(hex);
    let nr, ng, nb;
    if (amt >= 0) {
      nr = Math.round(c.r + (255 - c.r) * amt);
      ng = Math.round(c.g + (255 - c.g) * amt);
      nb = Math.round(c.b + (255 - c.b) * amt);
    } else {
      nr = Math.round(c.r * (1 + amt));
      ng = Math.round(c.g * (1 + amt));
      nb = Math.round(c.b * (1 + amt));
    }
    return 'rgb(' + nr + ',' + ng + ',' + nb + ')';
  }

  // ---------- Drawing ----------
  function drawCar(cx, cy, w, h, body, accent, isPlayer, tilt) {
    ctx.save();
    ctx.translate(cx, cy);
    if (tilt) ctx.rotate(tilt);

    const rad = w * 0.24;

    // Player underglow (drawn below car)
    if (isPlayer && !settings.lightOff) {
      const uc = hexToRgb(body);
      const ug = ctx.createRadialGradient(0, h * 0.08, w * 0.1, 0, h * 0.08, w * 1.05);
      ug.addColorStop(0, 'rgba(' + uc.r + ',' + uc.g + ',' + uc.b + ',0.42)');
      ug.addColorStop(1, 'rgba(' + uc.r + ',' + uc.g + ',' + uc.b + ',0)');
      ctx.fillStyle = ug;
      ctx.beginPath();
      ctx.ellipse(0, h * 0.08, w * 1.05, h * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(w * 0.04, h * 0.06, w * 0.58, h * 0.50, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wheels
    const wheelW = w * 0.16;
    const wheelH = h * 0.22;
    const wheelX = w * 0.47;
    const wheelYs = [-h * 0.32, h * 0.10];
    ctx.fillStyle = '#08080e';
    for (const wy of wheelYs) {
      rr(-wheelX - wheelW / 2, wy, wheelW, wheelH, wheelW * 0.42); ctx.fill();
      rr(wheelX - wheelW / 2, wy, wheelW, wheelH, wheelW * 0.42); ctx.fill();
    }
    // Wheel rims
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (const wy of wheelYs) {
      rr(-wheelX - wheelW * 0.22, wy + wheelH * 0.30, wheelW * 0.44, wheelH * 0.40, 1.5); ctx.fill();
      rr(wheelX - wheelW * 0.22, wy + wheelH * 0.30, wheelW * 0.44, wheelH * 0.40, 1.5); ctx.fill();
    }

    // Body with vertical gradient
    const bodyGrad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    bodyGrad.addColorStop(0, shade(body, 0.24));
    bodyGrad.addColorStop(0.48, body);
    bodyGrad.addColorStop(1, shade(body, -0.30));
    ctx.fillStyle = bodyGrad;
    rr(-w / 2, -h / 2, w, h, rad);
    ctx.fill();

    // Edge highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = Math.max(1, w * 0.02);
    rr(-w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1, rad);
    ctx.stroke();

    // Hood sheen
    const hoodGrad = ctx.createLinearGradient(0, -h * 0.46, 0, -h * 0.12);
    hoodGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
    hoodGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hoodGrad;
    rr(-w * 0.38, -h * 0.46, w * 0.76, h * 0.30, w * 0.16);
    ctx.fill();

    // Racing stripes (player only)
    if (isPlayer) {
      ctx.fillStyle = accent;
      rr(-w * 0.075, -h * 0.455, w * 0.15, h * 0.28, 2); ctx.fill();
      rr(-w * 0.075, h * 0.13, w * 0.15, h * 0.28, 2); ctx.fill();
    }

    // Windshield
    const wsGrad = ctx.createLinearGradient(0, -h * 0.16, 0, h * 0.04);
    wsGrad.addColorStop(0, 'rgba(22,30,52,0.95)');
    wsGrad.addColorStop(1, 'rgba(6,10,22,0.96)');
    ctx.fillStyle = wsGrad;
    rr(-w * 0.33, -h * 0.16, w * 0.66, h * 0.24, w * 0.12);
    ctx.fill();

    // Windshield reflection
    ctx.save();
    rr(-w * 0.33, -h * 0.16, w * 0.66, h * 0.24, w * 0.12);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.33, -h * 0.16);
    ctx.lineTo(-w * 0.02, -h * 0.16);
    ctx.lineTo(-w * 0.20, h * 0.08);
    ctx.lineTo(-w * 0.33, h * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Roof panel
    ctx.fillStyle = shade(body, -0.14);
    rr(-w * 0.35, h * 0.06, w * 0.70, h * 0.15, w * 0.10);
    ctx.fill();

    // Rear window
    ctx.fillStyle = 'rgba(6,10,22,0.92)';
    rr(-w * 0.30, h * 0.17, w * 0.60, h * 0.15, w * 0.10);
    ctx.fill();

    // Side mirrors
    ctx.fillStyle = shade(body, -0.24);
    rr(-w * 0.55, -h * 0.09, w * 0.11, h * 0.055, 1.5); ctx.fill();
    rr(w * 0.44, -h * 0.09, w * 0.11, h * 0.055, 1.5); ctx.fill();

    // Headlight glow
    const hlY = -h * 0.47;
    const hlX = w * 0.27;
    const hlW = w * 0.20;
    const hlH = h * 0.055;
    if (!settings.lightOff) {
      const hlGlow = ctx.createRadialGradient(0, hlY, 1, 0, hlY, w * 0.85);
      hlGlow.addColorStop(0, 'rgba(255,246,200,0.42)');
      hlGlow.addColorStop(1, 'rgba(255,246,200,0)');
      ctx.fillStyle = hlGlow;
      ctx.beginPath();
      ctx.arc(0, hlY, w * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    // Headlights
    ctx.fillStyle = '#fff7d6';
    rr(-hlX - hlW / 2, hlY, hlW, hlH, 2); ctx.fill();
    rr(hlX - hlW / 2, hlY, hlW, hlH, 2); ctx.fill();

    // Taillights
    const tlY = h * 0.42;
    const tlW = w * 0.20;
    const tlH = h * 0.05;
    ctx.fillStyle = '#ff3b5c';
    rr(-hlX - tlW / 2, tlY, tlW, tlH, 2); ctx.fill();
    rr(hlX - tlW / 2, tlY, tlW, tlH, 2); ctx.fill();
    // Taillight glow
    if (!settings.lightOff) {
      ctx.fillStyle = 'rgba(255,59,92,0.32)';
      ctx.beginPath();
      ctx.arc(-hlX, tlY + tlH / 2, tlW * 0.62, 0, Math.PI * 2);
      ctx.arc(hlX, tlY + tlH / 2, tlW * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player spoiler
    if (isPlayer) {
      ctx.fillStyle = shade(body, -0.38);
      rr(-w * 0.46, h * 0.40, w * 0.92, h * 0.065, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      rr(-w * 0.46, h * 0.40, w * 0.92, h * 0.02, 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function render(dt) {
    ctx.save();

    // Screen shake
    if (state.shake > 0) {
      const s = state.shake;
      ctx.translate((Math.random() - 0.5) * 10 * s, (Math.random() - 0.5) * 10 * s);
    }

    // Background
    ctx.fillStyle = '#000000';
    if (typeof window.supercarFillOuterBg === 'function') {
      window.supercarFillOuterBg(ctx, canvas, '#0d0b14');
    }
    ctx.fillRect(-20, -20, W + 40, H + 40);

    // Road
    if (roadGrad) {
      ctx.fillStyle = roadGrad;
    } else {
      ctx.fillStyle = '#0a0a12';
    }
    ctx.fillRect(roadX, 0, roadW, H);

    // Road edges (scaled)
    const edgeW = Math.max(2, 3 * gameScale);
    ctx.fillStyle = 'rgba(155,123,250,0.35)';
    ctx.fillRect(roadX - edgeW, 0, edgeW, H);
    ctx.fillRect(roadX + roadW, 0, edgeW, H);

    // Lane dashes (scaled)
    const dashLine = Math.max(2, 3 * gameScale);
    const dashLen  = Math.max(10, 26 * gameScale);
    const dashGap  = Math.max(12, 34 * gameScale);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = dashLine;
    ctx.setLineDash([dashLen, dashGap]);
    ctx.lineDashOffset = -state.roadOffset;
    for (let i = 1; i < 3; i++) {
      const lx = roadX + laneW * i;
      ctx.beginPath();
      ctx.moveTo(lx, -40);
      ctx.lineTo(lx, H + 40);
      ctx.stroke();
    }
    ctx.restore();

    // Side speed streaks
    if (state.mode === 'start' || state.speed > 320) {
      const spd = state.mode === 'start' ? 150 : state.speed;
      ctx.save();
      ctx.strokeStyle = 'rgba(155,123,250,0.18)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const baseX = side < 0
          ? roadX - 14 - (i % 3) * 10
          : roadX + roadW + 14 + (i % 3) * 10;
        const len = (30 + (spd / 700) * 70) * Math.max(0.45, gameScale);
        const y = ((i * 173 + state.roadOffset * 1.7) % (H + 160)) - 80;
        ctx.beginPath();
        ctx.moveTo(baseX, y);
        ctx.lineTo(baseX, y + len);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Traffic
    for (const t of state.traffic) {
      drawCar(t.x, t.y, t.w, t.h, t.body, '#ffffff', false, 0);
    }

    // Player
    if (!state.player.crashed) {
      const preset = CAR_PRESETS[settings.presetIndex] || CAR_PRESETS[0];
      drawCar(state.player.x, state.player.y, carW, carH, preset.body, preset.accent, true, state.player.tilt);
    }

    // Particles
    for (const p of state.particles) {
      const a = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.6 + a * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  // ---------- Loop ----------
  function loop(ts) {
    requestAnimationFrame(loop);

    if (!lastTs) lastTs = ts;
    let dt = (ts - lastTs) / 1000;
    lastTs = ts;

    if (!isFinite(dt) || dt < 0) dt = 0;
    if (dt > 0.05) dt = 0.05;

    if (!bridgeGameReadySent && state.mode === 'start') {
      bridgeGameReadySent = true;
      try {
        if (window.bridge && window.bridge.platform && typeof window.bridge.platform.sendMessage === 'function') {
          try { if (typeof window.bridge.platform.reportProgress === 'function') window.bridge.platform.reportProgress(100); } catch (_) {}
          window.bridge.platform.sendMessage('game_ready');
          console.log('Sent game_ready to Playgama');
        }
      } catch (e) {}
    }

    if (state.mode === 'playing') {
      if (state.paused) {
        lastTs = ts;
        render(dt);
        v14StepAndDraw(dt);

        return;
      }
      update(dt);
    } else if (state.mode === 'over') {
      updateOver(dt);
    } else {
      state.roadOffset += 150 * dt;
    }

    render(dt);
    v14StepAndDraw(dt);
  }

  // ---------- Input ----------
  function setPointerFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (typeof window.supercarScreenToRoadX === 'function')
      ? window.supercarScreenToRoadX(e.clientX, rect, (typeof roadW === 'number' && roadW > 0) ? roadW : W, (window.devicePixelRatio || 1))
      : (e.clientX - rect.left);
    state.pointer.x = clamp(x, minX, maxX);
    state.player.targetX = state.pointer.x;
  }

  window.addEventListener('keydown', (e) => {
    const k = e.code;

    if (e.repeat) {
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'KeyA' || k === 'KeyD' || k === 'Space') {
        e.preventDefault();
      }
      return;
    }

    if (els.settingsOverlay && !els.settingsOverlay.classList.contains('hidden')) {
      if (k === 'Escape' || k === 'Space' || k === 'Enter') {
        e.preventDefault();
        closeSettings();
      }
      return;
    }

    if (k === 'ArrowLeft' || k === 'KeyA') {
      if (state.mode === 'playing' && !state.paused) state.keys.left = true;
      e.preventDefault();
    } else if (k === 'ArrowRight' || k === 'KeyD') {
      if (state.mode === 'playing' && !state.paused) state.keys.right = true;
      e.preventDefault();
    } else if (k === 'Space' || k === 'Enter') {
      e.preventDefault();
      if (state.mode === 'playing' && state.paused) {
        resumeGame();
      } else if (state.mode === 'start') {
        startGame();
      } else if (state.mode === 'over' && performance.now() - state.overAt > 550) {
        startGame();
      }
    } else if (k === 'Escape' || k === 'KeyP') {
      e.preventDefault();
      togglePause();
    }
  });

  window.addEventListener('keyup', (e) => {
    const k = e.code;
    if (k === 'ArrowLeft' || k === 'KeyA') state.keys.left = false;
    if (k === 'ArrowRight' || k === 'KeyD') state.keys.right = false;
  });

  window.addEventListener('blur', () => {
    state.keys.left = false;
    state.keys.right = false;
    state.pointer.active = false;
  });

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (state.mode !== 'playing') return;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    state.pointer.active = true;
    setPointerFromEvent(e);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!state.pointer.active || state.mode !== 'playing') return;
    e.preventDefault();
    setPointerFromEvent(e);
  });

  const endPointer = () => { state.pointer.active = false; };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('lostpointercapture', endPointer);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  els.startBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startGame();
  });
  els.startOverlay.addEventListener('pointerdown', (e) => {
    if (e.target === els.startBtn) return;
    startGame();
  });

  const BANK_KEY = 'dashdot_supercar2d_coinbank_v1';
  let coinBank = 0;
  let reviveUsedThisRun = false;

  function loadBank() {
    try {
      const v = parseInt((__memStore[BANK_KEY] || (()=>{try{return Storage.get(BANK_KEY)}catch(_){return null}})()) || '0', 10);
      coinBank = Number.isFinite(v) && v >= 0 ? v : 0;
    } catch (_) { coinBank = 0; }
    renderBankUI();
  }

  function saveBank() {
    try { Storage.set(BANK_KEY, String(coinBank)); } catch (_) {}
    if (window.bridge && window.bridge.storage && typeof window.bridge.storage.set === 'function') {
      Promise.resolve(window.bridge.storage.set(BANK_KEY, coinBank)).catch(() => {});
    }
    renderBankUI();
  }

  function renderBankUI() {
    const bankEl = document.getElementById('coinBankVal');
    if (bankEl) bankEl.textContent = String(coinBank);
  }

  // Credit newly earned run coins into CoinBank once per coin
  let trackedRunCoins = 0;
  function syncBankWithRunCoins() {
    const cur = (state && typeof state.coinsEarned === 'number') ? state.coinsEarned : 0;
    if (cur < trackedRunCoins) {
      trackedRunCoins = cur;
      reviveUsedThisRun = false;
    } else if (cur > trackedRunCoins) {
      coinBank += (cur - trackedRunCoins);
      trackedRunCoins = cur;
      saveBank();
    }
    renderBankUI();
  }

  const origUpdateCoinUI = typeof updateCoinUI === 'function' ? updateCoinUI : null;
  if (origUpdateCoinUI) {
    updateCoinUI = function() {
      origUpdateCoinUI();
      syncBankWithRunCoins();
    };
  }

// COINBANK_FINAL_SYNC

  const resetBestBtn = document.getElementById('resetBestBtn') || els.resetBestBtn;
  if (resetBestBtn) {
    resetBestBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
      best = 0;
      if (typeof saveBest === 'function') saveBest(0);
      if (typeof updateBestUI === 'function') updateBestUI();
      try {
        Storage.remove('dashdot_supercar2d_best');
        Storage.remove('dashdot_supercar2d_best_coin');
        Storage.set('supercar2d_best_coin_v1', '0');
      } catch (_) {}
      if (typeof v15BestCoins !== 'undefined') v15BestCoins = 0;
      if (typeof v15SyncBestCoinUI === 'function') v15SyncBestCoinUI();
      const bestEl = document.getElementById('best') || document.getElementById('bestScore');
      if (bestEl) bestEl.textContent = '0';
      const bestCoinEl = document.getElementById('bestCoins') || document.getElementById('bestCoin');
      if (bestCoinEl) bestCoinEl.textContent = '0';
      resetBestBtn.textContent = 'Best Reset ✓';
      setTimeout(() => { if (resetBestBtn) resetBestBtn.textContent = 'Reset Best Score'; }, 1400);
      if (typeof renderBankUI === 'function') renderBankUI();
    }, true);
  }

  function showReviveOffer() {
    const reviveBtn = document.getElementById("reviveBtn");
    if (reviveBtn) { reviveBtn.style.display = "none"; reviveBtn.hidden = true; }
  }

  loadBank();
  els.restartBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startGame();
  });
  els.overOverlay.addEventListener('pointerdown', (e) => {
    if (e.target === els.restartBtn) return;
    if (performance.now() - state.overAt > 600) startGame();
  });

  function toggleFullscreen() {
    const el = document.documentElement;
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) {
      (document.exitFullscreen || document.webkitExitFullscreen || (() => {})).call(document);
    } else {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) {
        try { req.call(el).catch(() => {}); } catch (_) {}
      }
    }
  }

  if (els.fsBtn) {
    els.fsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFullscreen();
    });
  }

  if (els.settingsBtn) {
    els.settingsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSettings();
    });
  }

  if (els.pauseBtn) {
    els.pauseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      pauseGame();
    });
  }

  if (els.resumeBtn) {
    els.resumeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      resumeGame();
    });
  }

  if (els.pauseRestartBtn) {
    els.pauseRestartBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      startGame();
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      state.keys.left = false;
      state.keys.right = false;
      state.pointer.active = false;
      if (state.mode === 'playing' && !state.paused) pauseGame();
    }
    lastTs = 0;
  });

  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', resize);
    window.visualViewport.addEventListener('scroll', resize);
  }
  if (window.ResizeObserver) {
    try { new ResizeObserver(() => resize()).observe(canvas); } catch (_) {}
    try { new ResizeObserver(() => resize()).observe(document.documentElement); } catch (_) {}
  }
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));

  if (window.ResizeObserver) {
    new ResizeObserver(() => resize()).observe(canvas);
  }



  // ---------- Platform Audio/Mute signals ----------
  let platformMuted = false;
  function applyPlatformMute() {
    try {
      if (!actx) return;
      if (platformMuted) {
        if (actx.state === 'running') actx.suspend().catch(() => {});
      } else {
        if (actx.state === 'suspended') actx.resume().catch(() => {});
      }
    } catch (_) {}
  }
  function setupPlatformAudioListeners() {
    try {
      if (window.bridge && window.bridge.platform && typeof window.bridge.platform.on === 'function') {
        window.bridge.platform.on('audio_state_changed', (isMuted) => {
          platformMuted = !!isMuted;
          applyPlatformMute();
        });
        window.bridge.platform.on('mute', () => {
          platformMuted = true;
          applyPlatformMute();
        });
        window.bridge.platform.on('unmute', () => {
          platformMuted = false;
          applyPlatformMute();
        });
        window.bridge.platform.on('pause_state_changed', (isPaused) => {
          const paused = Boolean(isPaused);
          if (paused) {
            if (typeof actx !== 'undefined' && actx && actx.state === 'running') actx.suspend().catch(() => {});
            if (typeof sfxCtx !== 'undefined' && sfxCtx && sfxCtx.state === 'running') sfxCtx.suspend().catch(() => {});
            if (typeof state !== 'undefined' && state && state.mode === 'playing' && !state.paused) {
              adPausedGame = true;
              state.paused = true;
              state.keys.left = false;
              state.keys.right = false;
              state.pointer.active = false;
              if (typeof updatePauseBtn === 'function') updatePauseBtn();
            }
          } else {
            if (typeof adPausedGame !== 'undefined' && adPausedGame && typeof state !== 'undefined' && state) {
              adPausedGame = false;
              state.paused = false;
              if (typeof updatePauseBtn === 'function') updatePauseBtn();
              if (typeof lastTs !== 'undefined') lastTs = 0;
            }
            if (!isSoundBlocked()) {
              if (typeof actx !== 'undefined' && actx && actx.state === 'suspended') actx.resume().catch(() => {});
              if (typeof sfxCtx !== 'undefined' && sfxCtx && sfxCtx.state === 'suspended') sfxCtx.resume().catch(() => {});
            }
          }
        });
        console.log('Platform audio listeners registered');
      }
    } catch (_) {}
  }

  // ---------- Playgama Ad State Handling ----------
  let adPausedGame = false;
  function setupAdListeners() {
    try {
      if (window.bridge && window.bridge.advertisement && typeof window.bridge.advertisement.on === 'function') {
        window.bridge.advertisement.on('interstitial_state_changed', (adState) => {
          if (adState === 'opened') {
            if (actx && actx.state === 'running') { actx.suspend().catch(() => {}); }
            if (state.mode === 'playing' && !state.paused) {
              adPausedGame = true;
              state.paused = true;
              state.keys.left = false;
              state.keys.right = false;
              state.pointer.active = false;
              updatePauseBtn();
            }
          } else if (adState === 'closed') {
            if (actx && actx.state === 'suspended') { actx.resume().catch(() => {}); }
            if (adPausedGame) {
              adPausedGame = false;
              state.paused = false;
              updatePauseBtn();
              lastTs = 0;
            }
          }
        });
        console.log('Playgama ad listeners registered');
      }
    } catch (e) {}
  }

  // ---------- Init ----------
  coins = loadCoins();
  let bridgeGameReadySent = false;

  async function initBridge() {
    if (window.bridge && typeof window.bridge.initialize === 'function') {
      try {
        await window.bridge.initialize();
        console.log('Playgama Bridge initialized');
        try {
          const p = window.bridge && window.bridge.platform;
          if (p && typeof p.isAudioEnabled === 'boolean') {
            platformMuted = !p.isAudioEnabled;
            if (typeof applyPlatformMute === 'function') applyPlatformMute();
          }
        } catch (_) {}

        if (window.bridge.storage && typeof window.bridge.storage.get === 'function') {
          try {
            const data = await window.bridge.storage.get([BEST_KEY, SETTINGS_KEY, COINS_KEY]);
            if (Array.isArray(data)) {
              if (data[0] !== null && data[0] !== undefined) {
                const b = parseInt(data[0], 10);
                if (isFinite(b) && b > 0) best = b;
              }
              if (data[2] !== null && data[2] !== undefined) { const c = parseInt(data[2], 10); if (isFinite(c) && c > 0) { coins = c; updateCoinUI(); } }
              if (data[1] !== null && data[1] !== undefined) {
                const parsed = typeof data[1] === 'string' ? JSON.parse(data[1]) : data[1];
                if (parsed && typeof parsed === 'object') {
                  const idx = Number(parsed.presetIndex);
                  if (Number.isInteger(idx) && idx >= 0 && idx < CAR_PRESETS.length) settings.presetIndex = idx;
                  if (typeof parsed.lightOff === 'boolean') settings.lightOff = parsed.lightOff;
                  const spd = Number(parsed.speed);
                  if ([1, 1.25, 1.5].includes(spd)) settings.speed = spd;
                }
              }
            }
          } catch (_) {}
        }
      } catch (e) {
        console.warn('Bridge init failed:', e);
      }
    }
  }

  async function startApp() {
    await initBridge();
    setupAdListeners();
    setupPlatformAudioListeners();
    updateBestUI();
    updateCoinUI();
    updatePauseBtn();
    buildSettingsUI();
    resize();
    requestAnimationFrame(loop);
  }


  // Hide external link button when embedded in Playgama (per Playgama rules)
  (function __hidePlayOtherInPlaygama() {
    const inPg = !!(window.bridge && window.bridge.platform);
    const btn = document.getElementById('playOtherGamesBtn');
    if (inPg && btn) {
      btn.style.display = 'none';
      btn.hidden = true;
      btn.setAttribute('aria-hidden', 'true');
    }
  })();

  startApp();
})();

// PLAY_OTHER_GAMES_LINK
(() => {
  const URL = 'https://dashdot.ownowl.app/games.html';

  function hideRevive() {
    const b = document.getElementById('reviveBtn');
    if (b) { b.style.display = 'none'; b.hidden = true; }
  }

  function goOtherGames(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    }
    try {
      if (window.top && window.top !== window) {
        window.top.location.href = URL;
        return;
      }
    } catch (_) {}
    window.location.assign(URL);
  }

  function bindBtn() {
    const btn = document.getElementById('playOtherGamesBtn');
    if (btn && !btn.dataset.capBound) {
      btn.dataset.capBound = '1';
      for (const ev of ['pointerdown', 'touchstart', 'mousedown', 'click']) {
        btn.addEventListener(ev, goOtherGames, true);
      }
    }
  }

  // Fallback capture guard on document in case inner elements are hit
  for (const ev of ['pointerdown', 'touchstart', 'mousedown', 'click']) {
    document.addEventListener(ev, (e) => {
      const target = e.target && e.target.closest ? e.target.closest('#playOtherGamesBtn') : null;
      if (!target) return;
      goOtherGames(e);
    }, true);
  }

  hideRevive();
  bindBtn();
  setInterval(() => { hideRevive(); bindBtn(); }, 500);
})();

// SPEED_TIERS_15_2_25
(() => {
  const ALLOWED = [1.5, 2, 2.5];
  function applySpeed(val) {
    const num = Number(val);
    const chosen = ALLOWED.includes(num) ? num : 1.5;
    try { Storage.set('dashdot_supercar2d_speed', String(chosen)); } catch (_) {}
    if (typeof state !== 'undefined' && state) {
      state.speed = chosen;
      state.speedMultiplier = chosen;
    }
    if (typeof speedMultiplier !== 'undefined') {
      try { speedMultiplier = chosen; } catch (_) {}
    }
    const seg = document.getElementById('speedSeg');
    if (seg) {
      seg.querySelectorAll('[data-speed]').forEach((btn) => {
        const v = Number(btn.getAttribute('data-speed'));
        btn.classList.toggle('active', v === chosen);
      });
    }
  }

  document.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest ? e.target.closest('#speedSeg [data-speed]') : null;
    if (!btn) return;
    applySpeed(btn.getAttribute('data-speed'));
  }, true);

  let saved = 1.5;
  try {
    const raw = parseFloat((__memStore['dashdot_supercar2d_speed'] || (()=>{try{return Storage.get('dashdot_supercar2d_speed')}catch(_){return null}})()) || '1.5');
    if (ALLOWED.includes(raw)) saved = raw;
  } catch (_) {}
  applySpeed(saved);
})();


// SPEED_DEFAULTS_15_2_25
(() => {
  const ALLOWED = [1.5, 2, 2.5];
  if (typeof settings !== 'undefined' && settings) {
    if (!ALLOWED.includes(Number(settings.speed))) {
      settings.speed = 1.5;
      if (typeof saveSettings === 'function') saveSettings();
    }
    if (typeof renderSettingsUI === 'function') renderSettingsUI();
  }
})();

// ENGINE_MP3_FADE_V6
(() => {
  const START_DELAY_MS = 2500; // ~2.5s clear window for coin sound on start/replay
  const FADE_IN_MS = 1400;     // smooth fade-in after delay
  const DUCK_HOLD_MS = 650;    // keep MP3 low while coin chime finishes

  const tracks = {
    '1.5': new Audio('audio/speed_1_5.mp3'),
    '2.0': new Audio('audio/speed_2_0.mp3'),
    '2.5': new Audio('audio/speed_2_5.mp3')
  };

  for (const key of Object.keys(tracks)) {
    const a = tracks[key];
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0;
  }

  window.__supercarEngineTracks = tracks;
  window.__supercarStopEngineTracks = function() {
    for (const key of Object.keys(tracks)) {
      try {
        tracks[key].pause();
        tracks[key].muted = true;
        tracks[key].volume = 0;
      } catch (_) {}
    }
    activeTier = null;
  };
  let activeTier = null;
  let unlocked = false;
  let runStartMs = 0;
  let wasPlaying = false;
  let duckUntil = 0;
  let crashMuteUntil = 0;
  let lastCoinsSeen = 0;
  let lastCrashedSeen = false;

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let sfxCtx = null;

  function isSoundBlocked() {
    try {
      if (document.hidden) return true;
      if (typeof platformMuted !== 'undefined' && platformMuted) return true;
      if (typeof adPausedGame !== 'undefined' && adPausedGame) return true;
      if (typeof settings !== 'undefined' && settings && (settings.muted === true || settings.sound === false)) return true;
      const btn = document.getElementById('soundToggle');
      if (btn && btn.getAttribute('aria-pressed') === 'false') return true;
    } catch (_) {}
    return false;
  }

  function ensureSfxCtx() {
    if (!AudioCtx || isSoundBlocked()) return null;
    try {
      if (!sfxCtx) sfxCtx = new AudioCtx();
      if (sfxCtx.state === 'suspended') sfxCtx.resume().catch(() => {});
      return sfxCtx;
    } catch (_) {
      return null;
    }
  }

  function playCoinChime() {
    if (isSoundBlocked()) return;
    for (const fn of ['playCoinSound', 'sfxCoin', 'coinSound']) {
      if (typeof window[fn] === 'function') {
        try { window[fn](); return; } catch (_) {}
      }
    }
    const c = ensureSfxCtx();
    if (!c) return;
    const now = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(1040, now);
    o.frequency.exponentialRampToValueAtTime(1560, now + 0.12);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.55, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    o.connect(g);
    g.connect(c.destination);
    o.start(now);
    o.stop(now + 0.27);
  }

  function playCrashBoom() {
    if (isSoundBlocked()) return;
    for (const fn of ['playCrashSound', 'sfxCrash', 'crashSound']) {
      if (typeof window[fn] === 'function') {
        try { window[fn](); return; } catch (_) {}
      }
    }
    const c = ensureSfxCtx();
    if (!c) return;
    const now = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(175, now);
    o.frequency.exponentialRampToValueAtTime(34, now + 0.36);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.7, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    o.connect(g);
    g.connect(c.destination);
    o.start(now);
    o.stop(now + 0.42);
  }

  function currentTier() {
    let spd = 1.5;
    if (typeof settings !== 'undefined' && settings && Number(settings.speed)) {
      spd = Number(settings.speed);
    } else if (typeof state !== 'undefined' && state && Number(state.speedMultiplier)) {
      spd = Number(state.speedMultiplier);
    }
    if (spd >= 2.4) return '2.5';
    if (spd >= 1.9) return '2.0';
    return '1.5';
  }

  function isCrashScreenOpen() {
    const over = document.getElementById('overOverlay');
    return !!(over && !over.classList.contains('hidden'));
  }

  function isPlayingNow() {
    if (performance.now() < crashMuteUntil) return false;
    if (isCrashScreenOpen()) return false;
    for (const id of ['pauseOverlay', 'overOverlay', 'settingsOverlay']) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) return false;
    }
    if (document.hidden) return false;
    if (typeof state !== 'undefined' && state) {
      if (state.mode && state.mode !== 'playing') return false;
      if (state.paused) return false;
      if (state.player && state.player.crashed) return false;
    }
    return true;
  }

  function stopAll() {
    for (const key of Object.keys(tracks)) {
      try {
        tracks[key].pause();
        tracks[key].currentTime = 0;
        tracks[key].volume = 0;
        tracks[key].muted = Boolean(
          (typeof platformMuted !== 'undefined' && platformMuted) ||
          (typeof adPausedGame !== 'undefined' && adPausedGame) ||
          document.hidden
        );
      } catch (_) {}
    }
    activeTier = null;
  }

  function triggerCoinDuck() {
    duckUntil = performance.now() + DUCK_HOLD_MS;
    playCoinChime();
  }

  function triggerCrashMute() {
    crashMuteUntil = performance.now() + 1000;
    wasPlaying = false;
    stopAll();
    playCrashBoom();
  }

  if (typeof addCoins === 'function' && !addCoins._fadeWrapped) {
    const origAddCoins = addCoins;
    addCoins = function(n) {
      const res = origAddCoins.apply(this, arguments);
      if ((Number(n) || 0) > 0) triggerCoinDuck();
      return res;
    };
    addCoins._fadeWrapped = true;
  }

  function computeTargetVolume(tier, nowMs) {
    const maxVol = tier === '2.5' ? 0.72 : 0.60;
    const elapsed = nowMs - runStartMs;
    if (elapsed < START_DELAY_MS) return 0;
    const fadeProgress = Math.min(1, (elapsed - START_DELAY_MS) / FADE_IN_MS);
    let vol = maxVol * fadeProgress;
    if (nowMs < duckUntil) {
      vol = Math.min(vol, 0.08);
    }
    return Math.max(0, Math.min(1, vol));
  }

  function syncAudio() {
    const blockedByBridge = (typeof platformMuted !== 'undefined' && platformMuted)
      || (typeof adPausedGame !== 'undefined' && adPausedGame)
      || document.hidden;
    if (blockedByBridge) {
      wasPlaying = false;
      stopAll();
      return;
    }
    const nowMs = performance.now();
    const crashedNow = isCrashScreenOpen() ||
      (typeof state !== 'undefined' && state && state.player && state.player.crashed);

    if (crashedNow && !lastCrashedSeen) {
      lastCrashedSeen = true;
      triggerCrashMute();
      return;
    }
    if (!crashedNow) {
      lastCrashedSeen = false;
    }

    if (typeof state !== 'undefined' && state && typeof state.coinsEarned === 'number') {
      if (state.coinsEarned > lastCoinsSeen) {
        lastCoinsSeen = state.coinsEarned;
        triggerCoinDuck();
      } else if (state.coinsEarned < lastCoinsSeen) {
        lastCoinsSeen = state.coinsEarned;
      }
    }

    const playing = isPlayingNow();
    if (!unlocked || !playing) {
      wasPlaying = false;
      stopAll();
      return;
    }

    if (!wasPlaying) {
      wasPlaying = true;
      runStartMs = nowMs;
      stopAll();
    }

    const tier = currentTier();
    const targetVol = computeTargetVolume(tier, nowMs);

    if (activeTier !== tier) {
      for (const k of Object.keys(tracks)) {
        if (k !== tier) {
          try { tracks[k].pause(); tracks[k].currentTime = 0; tracks[k].volume = 0; } catch (_) {}
        }
      }
      activeTier = tier;
      const a = tracks[tier];
      a.currentTime = 0;
      a.volume = targetVol;
      if (targetVol > 0) a.play().catch(() => {});
    } else {
      const a = tracks[tier];
      if (!a) return;
      // Smooth step toward targetVol so fade-in and ducking never click
      const step = nowMs < duckUntil ? 0.35 : 0.09;
      a.volume += (targetVol - a.volume) * step;
      if (a.volume < 0.005) a.volume = 0;
      if (targetVol > 0 && a.paused) {
        a.play().catch(() => {});
      } else if (targetVol === 0 && a.volume === 0 && !a.paused) {
        a.pause();
      }
    }
  }

  function unlock() {
    unlocked = true;
    ensureSfxCtx();
    syncAudio();
  }

  for (const ev of ['pointerdown', 'touchstart', 'keydown', 'click']) {
    window.addEventListener(ev, unlock, { passive: true });
  }
  document.addEventListener('visibilitychange', syncAudio);
  setInterval(syncAudio, 60);
})();


/* === SuperCar2D_QA_MP3_Fix === */
(() => {
  const trackedAudio = new Set();
  const OrigAudio = window.Audio;
  if (typeof OrigAudio === 'function' && !OrigAudio.__qaWrapped) {
    function WrappedAudio(src) {
      const el = new OrigAudio(src);
      trackedAudio.add(el);
      return el;
    }
    WrappedAudio.prototype = OrigAudio.prototype;
    Object.setPrototypeOf(WrappedAudio, OrigAudio);
    WrappedAudio.__qaWrapped = true;
    window.Audio = WrappedAudio;
  }

  function allAudioEls() {
    const set = new Set([...trackedAudio, ...document.querySelectorAll('audio')]);
    try {
      const et = window.__supercarEngineTracks;
      if (et && typeof et === 'object') {
        for (const k of Object.keys(et)) {
          if (et[k]) set.add(et[k]);
        }
      }
    } catch (_) {}
    for (const k of Object.keys(window)) {
      try {
        const v = window[k];
        if (v instanceof HTMLAudioElement) set.add(v);
      } catch (_) {}
    }
    return [...set];
  }

  let qaMuted = false;
  let qaPaused = false;

  function syncMp3State() {
    const shouldStop = qaMuted || qaPaused || document.hidden;
    for (const a of allAudioEls()) {
      try {
        a.muted = shouldStop;
        if (shouldStop) {
          a.volume = 0;
          a.pause();
        }
      } catch (_) {}
    }
  }

  const p = window.bridge && window.bridge.platform;
  if (p && typeof p.on === 'function') {
    p.on('mute', () => { qaMuted = true; syncMp3State(); });
    p.on('unmute', () => { qaMuted = false; syncMp3State(); });
    p.on('audio_state_changed', (v) => {
      qaMuted = (typeof v === 'boolean') ? !v : Boolean(v);
      syncMp3State();
    });
    p.on('pause_state_changed', (isPaused) => {
      qaPaused = Boolean(isPaused);
      syncMp3State();
    });
  }

  document.addEventListener('visibilitychange', syncMp3State);
  setInterval(syncMp3State, 400);
  syncMp3State();
})();

/* === SuperCar2D_OuterBG_Drag_Fix === */
(() => {
  window.supercarFillOuterBg = function(ctx, canvas, color = '#0d0b14') {
    if (!ctx || !canvas) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  };
  window.supercarScreenToRoadX = function(clientX, rect, gameWidth, dpr = 1) {
    const w = (rect && rect.width) || window.innerWidth || 1;
    const h = (rect && rect.height) || window.innerHeight || 1;
    const scale = Math.min(w / gameWidth, h / (gameWidth * 1.5));
    const drawW = gameWidth * scale;
    const offsetX = (w - drawW) * 0.5;
    const localX = clientX - ((rect && rect.left) || 0);
    return ((localX - offsetX) / Math.max(scale, 0.0001)) * (dpr ? 1 : 1);
  };
})();
