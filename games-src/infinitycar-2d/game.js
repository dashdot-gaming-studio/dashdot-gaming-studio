(() => {
  'use strict';

  // ---------- Storage helper (bridge.storage + localStorage fallback) ----------
  const __memStore = {};
  const Storage = {
    get(key) {
      if (key in __memStore) return __memStore[key];
      try { return localStorage.getItem(key); } catch (_) { return null; }
    },
    set(key, val) {
      __memStore[key] = val;
      try {
        if (window.bridge && window.bridge.storage && typeof window.bridge.storage.set === 'function') {
          Promise.resolve(window.bridge.storage.set(key, val)).catch(() => {});
        } else { localStorage.setItem(key, String(val)); }
      } catch (_) {}
    },
    remove(key) {
      delete __memStore[key];
      try {
        if (window.bridge && window.bridge.storage && typeof window.bridge.storage.remove === 'function') {
          Promise.resolve(window.bridge.storage.remove(key)).catch(() => {});
        } else { localStorage.removeItem(key); }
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
    distance: document.getElementById('distance'),
    best: document.getElementById('best'),
    bestStart: document.getElementById('bestStart'),
    bestOver: document.getElementById('bestOver'),
    finalScore: document.getElementById('finalScore'),
    overTitle: document.getElementById('overTitle'),
    coins: document.getElementById('coins'),
    bestCoins: document.getElementById('bestCoins'),
    startOverlay: document.getElementById('startOverlay'),
    overOverlay: document.getElementById('overOverlay'),
    pauseOverlay: document.getElementById('pauseOverlay'),
    settingsOverlay: document.getElementById('settingsOverlay'),
    startBtn: document.getElementById('startBtn'),
    restartBtn: document.getElementById('restartBtn'),
    resumeBtn: document.getElementById('resumeBtn'),
    pauseRestartBtn: document.getElementById('pauseRestartBtn'),
    pauseBtn: document.getElementById('pauseBtn'),
    pauseScore: document.getElementById('pauseScore'),
    settingsBtn: document.getElementById('settingsBtn'),
    settingsDoneBtn: document.getElementById('settingsDoneBtn'),
    resetBestBtn: document.getElementById('resetBestBtn'),
    soundToggle: document.getElementById('soundToggle'),
    speedSeg: document.getElementById('speedSeg'),
    colorSwatches: document.getElementById('colorSwatches'),
    gasBtn: document.getElementById('gasBtn'),
    brakeBtn: document.getElementById('brakeBtn')
  };

  const BEST_KEY = 'dashdot_infinitycar2d_best';
  const BEST_COINS_KEY = 'dashdot_infinitycar2d_bestcoins';
  const SETTINGS_KEY = 'dashdot_infinitycar2d_settings';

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

  let best = 0;
  let bestCoins = 0;
  let runCoins = 0;
  let settings = { presetIndex: 0, soundOn: true, speed: 1 };

  // World state
  let W = 0, H = 0, DPR = 1, uiScale = 1;
  let camX = 0;
  let terrain = [];     // array of { x, y } heightmap points
  let coinsList = [];
  let obstacles = [];

  const state = {
    mode: 'start',      // start | playing | paused | over
    dist: 0,
    speed: 0,
    time: 0,
    crashed: false,
    runCoins: 0
  };

  // Player body (simple physics)
  const player = {
    x: 0, y: 0,
    vx: 0, vy: 0,
    angle: 0,
    angVel: 0,
    onGround: false,
    w: 78, h: 42,
    wheelBase: 54
  };

  // Controls
  const input = { gas: false, brake: false };

  // ---------- Load / Save ----------
  async function loadAll() {
    best = parseInt(await Storage.load(BEST_KEY) || '0', 10) || 0;
    bestCoins = parseInt(await Storage.load(BEST_COINS_KEY) || '0', 10) || 0;
    try {
      const s = await Storage.load(SETTINGS_KEY);
      if (s) {
        const parsed = typeof s === 'string' ? JSON.parse(s) : s;
        settings.presetIndex = Number.isInteger(parsed.presetIndex) ? Math.max(0, Math.min(CAR_PRESETS.length - 1, parsed.presetIndex)) : 0;
        settings.soundOn = parsed.soundOn !== false;
        settings.speed = [1, 1.4, 1.8].includes(Number(parsed.speed)) ? Number(parsed.speed) : 1;
      }
    } catch (_) {}
  }
  function saveBest() { Storage.set(BEST_KEY, String(best)); }
  function saveBestCoins() { Storage.set(BEST_COINS_KEY, String(bestCoins)); }
  function saveSettings() { Storage.set(SETTINGS_KEY, JSON.stringify(settings)); }

  function updateUI() {
    els.distance.textContent = String(Math.floor(state.dist));
    els.best.textContent = String(best);
    els.bestStart.textContent = String(best);
    els.bestOver.textContent = String(best);
    els.coins.textContent = String(state.runCoins);
    els.bestCoins.textContent = String(bestCoins);
  }

  // ---------- Resize ----------
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || window.innerWidth || 360;
    H = canvas.clientHeight || window.innerHeight || 640;
    canvas.width = Math.max(1, Math.round(W * DPR));
    canvas.height = Math.max(1, Math.round(H * DPR));
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    uiScale = Math.max(0.42, Math.min(1, Math.min(W / 360, H / 640)));
  }

  // ---------- Terrain generation (Hill Climb style rolling hills) ----------
  function generateTerrain(fromX, toX) {
    // terrain is an array of points with step 24px
    const step = 24;
    if (terrain.length === 0) {
      for (let x = -step * 4; x <= step * 4; x += step) {
        terrain.push({ x, y: H * 0.72 });
      }
    }
    const last = terrain[terrain.length - 1];
    let x = last.x;
    while (x < toX) {
      x += step;
      const prev = terrain[terrain.length - 1];
      const phase = x / 260;
      const baseY = H * 0.70;
      const amp = Math.min(H * 0.26, 140 * uiScale + 40);
      const hill = Math.sin(phase) * amp * 0.45 + Math.sin(phase * 2.3 + 1.2) * amp * 0.25;
      const y = baseY + hill;
      terrain.push({ x, y });
      // coins every ~7 steps
      if (terrain.length % 7 === 0 && Math.random() < 0.55) {
        coinsList.push({ x: x + (Math.random() - 0.5) * 20, y: y - 46 - Math.random() * 40, r: 11, got: false });
      }
      // occasional obstacle (rock/traffic cone)
      if (terrain.length % 11 === 0 && Math.random() < 0.22) {
        const kind = Math.random() < 0.5 ? 'rock' : 'cone';
        obstacles.push({ x: x + (Math.random() - 0.5) * 20, y: y, w: 34, h: 26, kind });
      }
    }
    // trim far-behind points
    while (terrain.length > 400 && terrain[0].x < camX - 200) terrain.shift();
    while (coinsList.length > 200 && coinsList[0].x < camX - 300) coinsList.shift();
    while (obstacles.length > 60 && obstacles[0].x < camX - 300) obstacles.shift();
  }

  function terrainYAt(x) {
    if (terrain.length < 2) return H * 0.7;
    if (x <= terrain[0].x) return terrain[0].y;
    if (x >= terrain[terrain.length - 1].x) return terrain[terrain.length - 1].y;
    for (let i = 0; i < terrain.length - 1; i++) {
      const a = terrain[i], b = terrain[i + 1];
      if (x >= a.x && x <= b.x) {
        const t = (x - a.x) / (b.x - a.x);
        return a.y + (b.y - a.y) * t;
      }
    }
    return terrain[terrain.length - 1].y;
  }

  function terrainSlopeAt(x) {
    const d = 8;
    return (terrainYAt(x + d) - terrainYAt(x - d)) / (2 * d);
  }

  // ---------- Audio ----------
  let actx = null;
  function ensureAudio() {
    if (!actx) {
      try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); } catch (_) {}
    }
    if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  }
  function playCoin() {
    if (!settings.soundOn) return;
    ensureAudio();
    if (!actx) return;
    try {
      const t = actx.currentTime;
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(1040, t);
      o.frequency.exponentialRampToValueAtTime(1560, t + 0.12);
      g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.55, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.27);
    } catch (_) {}
  }
  function playCrash() {
    if (!settings.soundOn) return;
    ensureAudio();
    if (!actx) return;
    try {
      const t = actx.currentTime;
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(180, t);
      o.frequency.exponentialRampToValueAtTime(34, t + 0.36);
      g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.6, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.42);
    } catch (_) {}
  }

  // ---------- Start / Restart ----------
  function resetRun() {
    state.dist = 0;
    state.speed = 0;
    state.time = 0;
    state.crashed = false;
    state.runCoins = 0;
    runCoins = 0;
    camX = 0;
    terrain.length = 0;
    coinsList.length = 0;
    obstacles.length = 0;

    generateTerrain(-200, W + 600);

    const startX = 80;
    const y = terrainYAt(startX) - player.h / 2 - 22;
    player.x = startX;
    player.y = y;
    player.vx = 0;
    player.vy = 0;
    player.angle = Math.atan(terrainSlopeAt(startX));
    player.angVel = 0;
    player.onGround = true;
    updateUI();
  }

  function startGame() {
    ensureAudio();
    resetRun();
    state.mode = 'playing';
    els.startOverlay.classList.add('hidden');
    els.overOverlay.classList.add('hidden');
    els.pauseOverlay.classList.add('hidden');
    els.settingsOverlay.classList.add('hidden');
    els.pauseBtn.style.display = '';
  }

  function pauseGame() {
    if (state.mode !== 'playing') return;
    state.mode = 'paused';
    els.pauseScore.textContent = String(Math.floor(state.dist));
    els.pauseOverlay.classList.remove('hidden');
    els.pauseBtn.style.display = 'none';
  }
  function resumeGame() {
    if (state.mode !== 'paused') return;
    state.mode = 'playing';
    els.pauseOverlay.classList.add('hidden');
    els.pauseBtn.style.display = '';
  }

  function crash() {
    state.mode = 'over';
    state.crashed = true;
    playCrash();
    if (state.dist > best) { best = Math.floor(state.dist); saveBest(); }
    if (state.runCoins > bestCoins) { bestCoins = state.runCoins; saveBestCoins(); }
    els.finalScore.textContent = String(Math.floor(state.dist));
    els.overTitle.textContent = 'Overturned!';
    els.overOverlay.classList.remove('hidden');
    els.pauseBtn.style.display = 'none';
    updateUI();
  }

  // ---------- Physics (simple side-view car) ----------
  function update(dt) {
    if (state.mode !== 'playing') return;

    state.time += dt;
    const throttle = (input.gas ? 1 : 0) - (input.brake ? 0.8 : 0);

    // engine accel along slope tangent
    const slope = terrainSlopeAt(player.x);
    const angle = Math.atan(slope);
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const engine = throttle * 480 * settings.speed;
    const gravity = 900;

    // forward velocity
    player.vx += (engine * cos) * dt;
    // vertical: gravity + ground reaction
    player.vy += gravity * dt;

    // integrate
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // collide with terrain
    const groundY = terrainYAt(player.x) - player.h / 2 - 22;
    if (player.y >= groundY) {
      player.y = groundY;
      player.vy = 0;
      player.onGround = true;
      // friction / drag
      player.vx *= (1 - Math.min(1, dt * 0.6));
      // target angle follows slope
      const targetAngle = angle;
      player.angle += (targetAngle - player.angle) * Math.min(1, dt * 6);
      // launch if going fast downhill
      const nextSlope = terrainSlopeAt(player.x + 8);
      if (Math.abs(nextSlope) > 0.7 && player.vx > 260) {
        player.vy = -220;
        player.onGround = false;
      }
    } else {
      player.onGround = false;
      // in air: rotate slightly
      player.angle += 0.5 * dt * Math.sign(player.vx || 1) * 0.2;
    }

    // clamp angle for gameplay
    if (!player.onGround) {
      if (player.angle < -Math.PI / 2.2) { crash(); return; }
      if (player.angle > Math.PI / 2.2) { crash(); return; }
    }

    // distance in meters
    state.dist = player.x / 10;
    if (state.dist < 0) state.dist = 0;

    // speed = vx used
    state.speed = player.vx;

    // camera follow
    camX += (player.x - W * 0.32 - camX) * Math.min(1, dt * 5);

    // ensure terrain ahead
    generateTerrain(camX - 200, camX + W + 800);

    // coin pickup
    for (const c of coinsList) {
      if (c.got) continue;
      if (Math.hypot(c.x - player.x, c.y - player.y) < c.r + 40) {
        c.got = true;
        state.runCoins += 1;
        playCoin();
        updateUI();
      }
    }

    // obstacle collision
    for (const o of obstacles) {
      if (Math.abs(o.x - player.x) < 40 && Math.abs(o.y - (player.y + 20)) < 40 && Math.abs(player.vx) > 30) {
        crash();
        return;
      }
    }

    // auto crash if fallen too low (off screen)
    if (player.y > H + 400) crash();

    // HUD update every frame (cheap)
    els.distance.textContent = String(Math.floor(state.dist));
    els.coins.textContent = String(state.runCoins);

    // if very slow after 2s, crash? No — allow player to accelerate
    // Prevent negative reverse: clamp vx
    if (player.vx < -60) player.vx = -60;
  }

  // ---------- Render ----------
  function render() {
    ctx.fillStyle = '#0a0d18';
    ctx.fillRect(0, 0, W, H);

    // sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.7);
    sky.addColorStop(0, '#0d1230');
    sky.addColorStop(1, '#1a1230');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.7);

    // moon
    ctx.fillStyle = 'rgba(183,160,255,0.9)';
    ctx.beginPath();
    ctx.arc(W * 0.78, H * 0.18, Math.max(18, 30 * uiScale), 0, Math.PI * 2);
    ctx.fill();

    // hills parallax behind
    ctx.fillStyle = 'rgba(60,50,120,0.55)';
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = H * 0.6 + Math.sin((x + camX * 0.25) / 160) * 30 * uiScale;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

    // terrain
    ctx.save();
    ctx.translate(-camX, 0);
    ctx.beginPath();
    if (terrain.length) {
      ctx.moveTo(terrain[0].x, terrain[0].y);
      for (let i = 1; i < terrain.length; i++) ctx.lineTo(terrain[i].x, terrain[i].y);
      ctx.lineTo(terrain[terrain.length - 1].x, H + 200);
      ctx.lineTo(terrain[0].x, H + 200);
      ctx.closePath();
    }
    const g = ctx.createLinearGradient(0, H * 0.6, 0, H);
    g.addColorStop(0, '#221a44');
    g.addColorStop(1, '#0d0b1a');
    ctx.fillStyle = g;
    ctx.fill();

    // road line (top of terrain)
    ctx.strokeStyle = '#9b7bfa';
    ctx.lineWidth = Math.max(3, 5 * uiScale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (terrain.length) {
      ctx.moveTo(terrain[0].x, terrain[0].y - 3);
      for (let i = 1; i < terrain.length; i++) ctx.lineTo(terrain[i].x, terrain[i].y - 3);
    }
    ctx.stroke();

    // coins
    for (const c of coinsList) {
      if (c.got) continue;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.lineWidth = Math.max(2, 3 * uiScale);
      ctx.strokeStyle = '#fef9c3';
      ctx.stroke();
      ctx.fillStyle = '#713f12';
      ctx.font = 'bold ' + Math.max(9, Math.round(13 * uiScale)) + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('C', c.x, c.y + 1);
    }

    // obstacles
    for (const o of obstacles) {
      if (o.kind === 'rock') {
        ctx.fillStyle = '#6b7280';
        ctx.beginPath();
        ctx.moveTo(o.x - o.w/2, o.y);
        ctx.lineTo(o.x, o.y - o.h);
        ctx.lineTo(o.x + o.w/2, o.y);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.moveTo(o.x - o.w/2, o.y);
        ctx.lineTo(o.x, o.y - o.h);
        ctx.lineTo(o.x + o.w/2, o.y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillRect(o.x - o.w*0.3, o.y - o.h*0.5, o.w*0.6, Math.max(3, 6*uiScale));
      }
    }

    // player car
    drawPlayerCar();

    ctx.restore();

    // HUD done via DOM
  }

  function drawPlayerCar() {
    const preset = CAR_PRESETS[settings.presetIndex] || CAR_PRESETS[0];
    const w = player.w, h = player.h;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, h * 0.55, w * 0.58, h * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // body
    ctx.fillStyle = preset.body;
    roundRect(-w/2, -h/2, w, h, h * 0.3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // cabin
    ctx.fillStyle = 'rgba(8,12,26,0.92)';
    roundRect(-w*0.28, -h*0.42, w*0.5, h*0.5, h*0.22);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(-w*0.24, -h*0.38, w*0.2, h*0.16, 4);
    ctx.fill();

    // racing stripe
    ctx.fillStyle = preset.accent;
    ctx.fillRect(-w*0.04, -h*0.46, w*0.08, h*0.42);

    // wheel (single visible big wheel like Hill Climb)
    const wheelR = h * 0.5;
    const wheelX = w * 0.18;
    const wheelY = h * 0.62;
    ctx.fillStyle = '#0b0b12';
    ctx.beginPath();
    ctx.arc(wheelX, wheelY, wheelR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b2b3d';
    ctx.lineWidth = 3;
    ctx.stroke();
    // rim
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(wheelX, wheelY, wheelR * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b0b12';
    ctx.beginPath();
    ctx.arc(wheelX, wheelY, wheelR * 0.18, 0, Math.PI * 2);
    ctx.fill();

    // headlight
    ctx.fillStyle = '#fff7d6';
    ctx.beginPath();
    ctx.arc(-w*0.44, -h*0.1, h*0.11, 0, Math.PI * 2);
    ctx.fill();
    // taillight
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.arc(-w*0.44, h*0.2, h*0.09, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function roundRect(x, y, w, h, r) {
    const rad = Math.min(r, w/2, h/2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  // ---------- Loop ----------
  let lastTs = 0;
  let gameReadySent = false;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!lastTs) lastTs = ts;
    let dt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (dt > 0.05) dt = 0.05;

    if (!gameReadySent && state.mode === 'start') {
      gameReadySent = true;
      try {
        if (window.bridge && window.bridge.platform) {
          if (typeof window.bridge.platform.reportProgress === 'function') window.bridge.platform.reportProgress(100);
          if (typeof window.bridge.platform.sendMessage === 'function') window.bridge.platform.sendMessage('game_ready');
        }
      } catch (_) {}
    }

    if (state.mode === 'playing') update(dt);
    render();
  }

  // ---------- Input wiring ----------
  function bindHoldButton(el, key) {
    if (!el) return;
    const on = (e) => { e.preventDefault(); input[key] = true; el.classList.add('pressed'); };
    const off = (e) => { e.preventDefault(); input[key] = false; el.classList.remove('pressed'); };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('pointerleave', off);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  bindHoldButton(els.gasBtn, 'gas');
  bindHoldButton(els.brakeBtn, 'brake');

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { input.gas = true; e.preventDefault(); }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { input.brake = true; e.preventDefault(); }
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (state.mode === 'start') startGame();
      else if (state.mode === 'over') startGame();
      else if (state.mode === 'paused') resumeGame();
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (state.mode === 'playing') pauseGame();
      else if (state.mode === 'paused') resumeGame();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.gas = false;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.brake = false;
  });

  els.startBtn.addEventListener('click', (e) => { e.stopPropagation(); startGame(); });
  els.restartBtn.addEventListener('click', (e) => { e.stopPropagation(); startGame(); });
  els.resumeBtn.addEventListener('click', (e) => { e.stopPropagation(); resumeGame(); });
  els.pauseRestartBtn.addEventListener('click', (e) => { e.stopPropagation(); startGame(); });
  els.pauseBtn.addEventListener('click', (e) => { e.stopPropagation(); pauseGame(); });

  els.settingsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const hidden = els.settingsOverlay.classList.contains('hidden');
    if (hidden) {
      if (state.mode === 'playing') pauseGame();
      els.settingsOverlay.classList.remove('hidden');
      renderSettingsUI();
    } else {
      els.settingsOverlay.classList.add('hidden');
      if (state.mode === 'paused') resumeGame();
    }
  });
  els.settingsDoneBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    els.settingsOverlay.classList.add('hidden');
    if (state.mode === 'paused') resumeGame();
  });

  // Settings UI
  function renderSettingsUI() {
    if (els.colorSwatches) {
      [...els.colorSwatches.children].forEach((b, i) => b.classList.toggle('active', i === settings.presetIndex));
    }
    if (els.soundToggle) {
      els.soundToggle.textContent = settings.soundOn ? 'ON' : 'OFF';
      els.soundToggle.classList.toggle('on', settings.soundOn);
      els.soundToggle.setAttribute('aria-pressed', String(settings.soundOn));
    }
    if (els.speedSeg) {
      [...els.speedSeg.querySelectorAll('button')].forEach(b => b.classList.toggle('active', Number(b.dataset.speed) === settings.speed));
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
        b.setAttribute('aria-label', p.name);
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          settings.presetIndex = i;
          saveSettings();
          renderSettingsUI();
        });
        els.colorSwatches.appendChild(b);
      });
    }
    if (els.soundToggle) {
      els.soundToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        settings.soundOn = !settings.soundOn;
        saveSettings();
        renderSettingsUI();
      });
    }
    if (els.speedSeg) {
      els.speedSeg.querySelectorAll('button').forEach(b => {
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          const v = Number(b.dataset.speed);
          if ([1, 1.4, 1.8].includes(v)) {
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
        best = 0; bestCoins = 0;
        saveBest(); saveBestCoins();
        updateUI();
        els.resetBestBtn.textContent = 'Reset ✓';
        setTimeout(() => els.resetBestBtn.textContent = 'Reset Best Distance', 1400);
      });
    }
    renderSettingsUI();
  }

  // ---------- Playgama SDK ----------
  function setupAdListeners() {
    try {
      if (window.bridge && window.bridge.advertisement && typeof window.bridge.advertisement.on === 'function') {
        window.bridge.advertisement.on('interstitial_state_changed', (st) => {
          if (st === 'opened') {
            if (state.mode === 'playing') pauseGame();
          } else if (st === 'closed') {
            // stay paused until user presses resume (safe)
          }
        });
      }
    } catch (_) {}
  }
  function setupPlatformListeners() {
    try {
      if (window.bridge && window.bridge.platform && typeof window.bridge.platform.on === 'function') {
        window.bridge.platform.on('pause_state_changed', (isPaused) => {
          if (isPaused) { if (state.mode === 'playing') pauseGame(); }
        });
        window.bridge.platform.on('audio_state_changed', (enabled) => {
          settings.soundOn = !!enabled;
          renderSettingsUI();
        });
        window.bridge.platform.on('mute', () => { settings.soundOn = false; renderSettingsUI(); });
        window.bridge.platform.on('unmute', () => { settings.soundOn = true; renderSettingsUI(); });
      }
    } catch (_) {}
  }

  async function initBridge() {
    try {
      if (window.bridge && typeof window.bridge.initialize === 'function') {
        await window.bridge.initialize();
      }
    } catch (_) {}
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      input.gas = false; input.brake = false;
      if (state.mode === 'playing') pauseGame();
    }
  });

  // ---------- Init ----------
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));

  async function boot() {
    await loadAll();
    updateUI();
    resize();
    buildSettingsUI();
    setupAdListeners();
    setupPlatformListeners();
    // On localhost (no bridge), auto start for quick testing:
    requestAnimationFrame(loop);
  }

  // Hide external link if inside Playgama
  (function hideExternal() {
    try {
      if (window.bridge && window.bridge.platform) {
        const btn = document.getElementById('playOtherGamesBtn');
        if (btn) btn.style.display = 'none';
      }
    } catch (_) {}
  })();

  boot();
})();
