/* Ka Lae Reef Snorkel (v2.5): three short dives on a coral reef (self-contained module, Canvas 2D, no libraries).
 * Swim with the arrow keys or WASD, or hold a finger on the water and the snorkeler swims toward it. Come up for air at the top
 * (Space or the Up for air button). Float above the coral: it is alive, so touching it costs points. Give the honu space:
 * at least 3 m (10 ft). Dives: Reef ID (spot fish), Clean the reef (pick up ʻōpala), Uhu survey (spot uhu and the honu from a
 * respectful distance). The survey starts the aquaponics journey in the game. Stars, not scores, for keiki.
 *
 *   ReefSnorkel.open({ cfg, progress, perks: { fins, air }, onResult: function (diveId, result) { return ['reward line']; }, onClose })
 *   ReefSnorkel.isOpen(), ReefSnorkel.isPlaying(), ReefSnorkel.close()
 *   progress = { stars: {}, best: {}, diff: 'keiki', species: {} }     result = { stars, score, done, diff, touches, honu }
 */
(function () {
  'use strict';
  var W = 960, H = 540, WW = 2600, SURF = 72, M = 36;   // M: pixels per metre (the honu's 3 m ring is 108 px)
  var DEFAULT = {
    title: 'Ka Lae Reef Snorkel', sub: 'Uncle Kalani · the reef below the point',
    dives: [
      { id: 'spot', name: 'Dive 1 · Reef ID', how: 'Swim close to a fish and stay with it to spot it. Spot 5 kinds of fish.', goal: { spot: 5 }, secs: 120, reward: 15 },
      { id: 'clean', name: 'Dive 2 · Clean the reef', how: 'Pick up 8 pieces of ʻōpala (rubbish): swim over them. Float above the coral.', goal: { trash: 8 }, secs: 120, reward: 20 },
      { id: 'survey', name: 'Dive 3 · Uhu survey', how: 'Spot 3 uhu (parrotfish), then spot the honu from at least 3 m away.', goal: { uhu: 3, honu: 1 }, secs: 130, reward: 25 }
    ],
    species: [
      { id: 'lauipala', name: 'Lauʻīpala', en: 'Yellow tang', fact: 'Bright yellow. It grazes limu (algae) off the reef.' },
      { id: 'manini', name: 'Manini', en: 'Convict tang', fact: 'Black bars like stripes. Manini often graze in big schools.' },
      { id: 'humu', name: 'Humuhumunukunukuāpuaʻa', en: 'Reef triggerfish', fact: 'The state fish of Hawaiʻi.' },
      { id: 'kikakapu', name: 'Kikakapu', en: 'Butterflyfish', fact: 'Butterflyfish often swim in pairs around the coral.' },
      { id: 'kala', name: 'Kala', en: 'Unicornfish', fact: 'It has a horn on its forehead and grazes on limu.' },
      { id: 'uhu', name: 'Uhu', en: 'Parrotfish', fact: 'Uhu scrape algae off dead coral with beak-like teeth. Much of the white sand passed through uhu.' },
      { id: 'honu', name: 'Honu', en: 'Green sea turtle', fact: 'Watch from at least 3 m (10 ft) away, in the water and on land.' }
    ],
    difficulty: { keiki: { name: 'Keiki', air: 20, current: 12, speed: 1, fishFlee: 0.6 }, pro: { name: 'Pro', air: 13, current: 34, speed: 1, fishFlee: 1 } },
    lines: { start: 'Breathe easy and float. Look, no touch.', coral: 'Float above the coral: it is alive!', honu: 'Give the honu space: 3 m (10 ft).', air: 'Come up for air!',
             end: ['Mahalo for caring for the reef!', 'The reef looks happier already.', 'Nice and calm. That is how you snorkel.'] }
  };
  var root = null, cv = null, g = null, opts = {}, cfg = DEFAULT, view = 'menu', st = null, raf = 0, last = 0, diffId = 'keiki', actx = null;
  var keys = { l: false, r: false, u: false, d: false, up: false }, ptr = { down: false, x: 0, y: 0 };
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function L(k) { return (cfg.lines && cfg.lines[k]) || DEFAULT.lines[k]; }
  function D() { return cfg.difficulty[diffId] || DEFAULT.difficulty.keiki; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dist(a, b, c, d) { return Math.hypot(a - c, b - d); }
  function sp(id) { return (cfg.species || DEFAULT.species).filter(function (s) { return s.id === id; })[0] || { id: id, name: id, en: '', fact: '' }; }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- sound ---------- */
  function audio() { try { if (!actx) actx = window.__gameAudio ? window.__gameAudio() : new (window.AudioContext || window.webkitAudioContext)(); if (actx && actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } return actx; }
  function tone(f0, f1, dur, vol, type, at) {
    var a = actx; if (!a || a.state !== 'running') return; var t0 = a.currentTime + (at || 0), o = a.createOscillator(), gn = a.createGain(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(gn); gn.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function chime() { tone(880, 880, 0.12, 0.06, 'triangle'); tone(1320, 1320, 0.2, 0.06, 'triangle', 0.1); }
  function pop() { tone(500, 1100, 0.09, 0.06); }
  function bump() { tone(260, 180, 0.2, 0.05, 'triangle'); }
  function breath() { tone(300, 600, 0.35, 0.03, 'sine'); }

  /* ---------- markup + styles (scoped to #rs) ---------- */
  var CSS = '' +
    '#rs{position:fixed;inset:0;z-index:20;display:none;align-items:flex-start;justify-content:center;padding:12px;overflow:auto;background:rgba(6,26,40,.97);color:#effaff;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-user-select:none;user-select:none}' +
    '#rs .rs-box{width:100%;max-width:980px;text-align:center;margin:auto}' +
    '#rs h2{font-family:Georgia,serif;color:#7fe3d2;margin:0 0 4px;font-size:28px}' +
    '#rs .rs-sub{margin:0 0 10px;opacity:.9}' +
    '#rs .rs-note{font-size:14px;opacity:.9;margin:8px auto 10px;max-width:720px;line-height:1.45}' +
    '#rs .rs-btn{min-height:48px;min-width:48px;padding:0 16px;border-radius:12px;border:2px solid #7fe3d2;background:#0f3446;color:#effaff;font:700 16px system-ui,sans-serif;cursor:pointer}' +
    '#rs .rs-btn.alt{background:#7fe3d2;color:#062030}' +
    '#rs .rs-btn:disabled{opacity:.45;cursor:default}' +
    '#rs .rs-btn:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '#rs .rs-btn[aria-pressed="true"]{background:#7fe3d2;color:#062030}' +
    '#rs .rs-diff{display:flex;gap:6px;justify-content:center;margin:0 0 10px;flex-wrap:wrap}' +
    '#rs .rs-list{display:grid;gap:8px;max-width:660px;margin:0 auto}' +
    '#rs .rs-row{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#0f3446;border:1px solid rgba(127,227,210,.55);border-radius:12px;padding:8px 12px;text-align:left}' +
    '#rs .rs-row small{display:block;opacity:.88;line-height:1.35}' +
    '#rs .rs-stars{color:#ffd34d;letter-spacing:2px}' +
    '#rs .rs-ids{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:660px;margin:10px auto 0;font-size:13px}' +
    '#rs .rs-ids span{padding:4px 8px;border-radius:8px;background:#0f3446;border:1px solid rgba(127,227,210,.4)}' +
    '#rs .rs-ids span.got{background:#7fe3d2;color:#062030}' +
    '#rs .rs-actions{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px}' +
    '#rs canvas#rs-cv{display:block;width:min(960px,calc(100vw - 24px),calc((100vh - 130px) * 1.7778));height:auto;aspect-ratio:16/9;border-radius:12px;background:#1b6d8c;touch-action:none}' +
    '#rs .rs-stage{position:relative;display:inline-block}' +
    '#rs .rs-pause{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(6,26,40,.86);border-radius:12px}' +
    '#rs [hidden]{display:none !important}' +
    '#rs .rs-ctl{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:8px auto 0;width:min(960px,calc(100vw - 24px),calc((100vh - 130px) * 1.7778))}' +
    '#rs #rs-air{min-width:170px;min-height:64px;font-size:18px}' +
    '#rs .rs-live{position:absolute;left:-9999px}' +
    '#rs.playing{align-items:center;touch-action:none}' +
    '@media (max-height:500px){#rs h2{font-size:22px}#rs #rs-air{min-height:52px}}';
  function build() {
    if (root) return;
    var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    root = el('div'); root.id = 'rs'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'rs-h');
    root.innerHTML = '<div class="rs-box">' +
      '<div id="rs-menu"><h2 id="rs-h"></h2><p class="rs-sub" id="rs-sub"></p>' +
      '<div class="rs-diff" id="rs-diff" role="group" aria-label="Level"></div><div class="rs-list" id="rs-dives"></div><div class="rs-ids" id="rs-ids" aria-label="Fish you have spotted"></div>' +
      '<p class="rs-note">Swim with the arrow keys, WASD or the left stick, or hold your finger on the water. Come up for air at the top: Space, the Up for air button or Ⓐ. ' +
      'Look, no touch: float above the coral, and give the honu at least 3 m (10 ft). In real life, Ka Lae has strong currents: snorkel only where it is safe, with a grown-up.</p>' +
      '<div class="rs-actions"><button class="rs-btn" id="rs-close" type="button">Back to Ka Lae</button></div></div>' +
      '<div id="rs-play" hidden><div class="rs-stage"><canvas id="rs-cv" width="' + W + '" height="' + H + '" role="img" aria-label="Under the water at Ka Lae: the snorkeler, the coral and the fish"></canvas>' +
      '<div class="rs-pause" id="rs-pausebox" hidden><div><h2>Paused</h2><div class="rs-actions"><button class="rs-btn alt" id="rs-resume" type="button">Keep swimming</button>' +
      '<button class="rs-btn" id="rs-quit" type="button">Back to the dives</button></div></div></div></div>' +
      '<div class="rs-ctl"><button class="rs-btn" id="rs-pause" type="button">Pause</button><button class="rs-btn alt" id="rs-air" type="button">Up for air</button></div>' +
      '<p class="rs-live" id="rs-live" aria-live="polite"></p></div>' +
      '<div id="rs-result" hidden><h2 id="rs-rh"></h2><div id="rs-rbody"></div><div class="rs-actions" id="rs-ract"></div></div></div>';
    document.body.appendChild(root);
    cv = $('rs-cv'); g = cv.getContext('2d');
    $('rs-close').addEventListener('click', close);
    $('rs-pause').addEventListener('click', pause); $('rs-resume').addEventListener('click', resume);
    $('rs-quit').addEventListener('click', function () { stopLoop(); showMenu(); });
    var air = $('rs-air');
    air.addEventListener('pointerdown', function (e) { e.preventDefault(); keys.up = true; });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { air.addEventListener(t, function () { keys.up = false; }); });
    function aim(e) { var r = cv.getBoundingClientRect(); ptr.x = (e.clientX - r.left) / r.width * W; ptr.y = (e.clientY - r.top) / r.height * H; }
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); ptr.down = true; aim(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
    cv.addEventListener('pointermove', function (e) { if (ptr.down) aim(e); });
    ['pointerup', 'pointercancel'].forEach(function (t) { cv.addEventListener(t, function () { ptr.down = false; }); });
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKeyUp, true);
    document.addEventListener('visibilitychange', function () { if (document.hidden && view === 'play' && st && !st.paused) pause(); });
    window.addEventListener('blur', function () { keys.l = keys.r = keys.u = keys.d = keys.up = false; });
  }
  var KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'up' };
  function onKey(e) {
    if (!isOpen()) return; var c = e.code;
    if (view === 'play') {
      if (KEYMAP[c]) { keys[KEYMAP[c]] = true; e.preventDefault(); }
      else if (c === 'Escape' || c === 'KeyP') { e.preventDefault(); if (st && st.paused) resume(); else pause(); }
      e.stopPropagation();
    } else if (c === 'Escape') { e.preventDefault(); e.stopPropagation(); if (view === 'result') showMenu(); else close(); }
    else e.stopPropagation();
  }
  function onKeyUp(e) { if (!isOpen()) return; if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; e.stopPropagation(); }

  /* ---------- menu + result ---------- */
  function setView(v) { view = v; $('rs-menu').hidden = v !== 'menu'; $('rs-play').hidden = v !== 'play'; $('rs-result').hidden = v !== 'result'; root.classList.toggle('playing', v === 'play'); }
  function prog() { var P = opts.progress = opts.progress || {}; P.stars = P.stars || {}; P.best = P.best || {}; P.species = P.species || {}; return P; }
  function starText(n) { return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n); }
  function unlocked(i) { return i === 0 || (prog().stars[cfg.dives[i - 1].id] | 0) > 0; }
  function focus(sel) { var f = root.querySelector(sel); if (f) f.focus(); return !!f; }
  function showMenu() {
    setView('menu'); var P = prog();
    $('rs-h').textContent = cfg.title || DEFAULT.title; $('rs-sub').textContent = cfg.sub || DEFAULT.sub;
    var dz = $('rs-diff'); dz.innerHTML = '';
    Object.keys(cfg.difficulty).forEach(function (id) {
      var b = el('button', 'rs-btn', cfg.difficulty[id].name); b.type = 'button'; b.setAttribute('aria-pressed', id === diffId ? 'true' : 'false'); b.setAttribute('data-diff', id);
      b.addEventListener('click', function () { diffId = id; P.diff = id; changed(); showMenu(); focus('#rs-diff [data-diff="' + id + '"]'); }); dz.appendChild(b);
    });
    var list = $('rs-dives'); list.innerHTML = '';
    cfg.dives.forEach(function (S, i) {
      var row = el('div', 'rs-row'), info = el('div'), ok = unlocked(i), n = P.stars[S.id] | 0;
      info.appendChild(el('b', null, S.name)); var sm = el('small'); sm.textContent = !ok ? 'Get a star on ' + cfg.dives[i - 1].name.split(' · ')[1] + ' first' : S.how + (n ? ' · ' : ' · first stars +' + S.reward + ' KC');
      if (n) { var stx = el('span', 'rs-stars', starText(n)); sm.appendChild(stx); }
      info.appendChild(sm); row.appendChild(info);
      var b = el('button', 'rs-btn' + (ok && !n ? ' alt' : ''), ok ? (n ? 'Dive again' : 'Dive') : 'Locked'); b.type = 'button'; b.disabled = !ok; b.setAttribute('data-dive', S.id);
      b.addEventListener('click', function () { start(S.id); }); row.appendChild(b); list.appendChild(row);
    });
    var ids = $('rs-ids'); ids.innerHTML = '';
    (cfg.species || DEFAULT.species).forEach(function (s) { var t = el('span', P.species[s.id] ? 'got' : '', (P.species[s.id] ? '✓ ' : '') + s.name + (s.en ? ' · ' + s.en : '')); ids.appendChild(t); });
    setTimeout(function () { focus('#rs-dives .rs-btn.alt') || focus('#rs-dives .rs-btn:not([disabled])'); }, 30);
  }
  function changed() { if (opts.onChange) opts.onChange(); }

  /* ---------- the reef ---------- */
  function seabed(x) { return 468 + Math.sin(x * 0.004) * 26 + Math.sin(x * 0.013 + 1) * 10; }
  function makeReef(seed) {
    var r = rng(seed), corals = [], cols = ['#e07a5f', '#d98ab8', '#e9c46a', '#9bc28a', '#c07850', '#a7b8d6'];
    for (var x = 120; x < WW - 80; x += 70 + r() * 70) {
      var kind = ['lobe', 'branch', 'plate'][Math.floor(r() * 3)], rad = 26 + r() * 30, by = seabed(x);
      corals.push({ x: x, y: by - rad * (kind === 'plate' ? 0.7 : 1.1), r: rad, kind: kind, col: cols[Math.floor(r() * cols.length)], hit: 0 });
    }
    var rocks = []; for (var i = 0; i < 14; i++) { var rx = r() * WW; rocks.push({ x: rx, y: seabed(rx) + 6, r: 18 + r() * 26 }); }
    var weed = []; for (var j = 0; j < 40; j++) { var wx = r() * WW; weed.push({ x: wx, h: 20 + r() * 34, ph: r() * 6 }); }
    return { corals: corals, rocks: rocks, weed: weed };
  }
  function makeFish(S, r) {
    var fish = [], plan = { spot: { lauipala: 3, manini: 6, humu: 2, kikakapu: 2, kala: 2, uhu: 2 }, clean: { lauipala: 3, manini: 5, kikakapu: 2, uhu: 2 }, survey: { uhu: 4, manini: 6, lauipala: 2, kala: 2 } }[S.id] || { manini: 6 };
    Object.keys(plan).forEach(function (id) {
      var n = plan[id], schoolX = 200 + r() * (WW - 400);
      for (var i = 0; i < n; i++) {
        var hx = id === 'manini' ? schoolX + (r() - 0.5) * 160 : 200 + r() * (WW - 400), hy = 170 + r() * 230;
        fish.push({ sp: id, x: hx, y: hy, hx: hx, hy: hy, range: 120 + r() * 160, dir: r() < 0.5 ? -1 : 1, v: 26 + r() * 30, ph: r() * 6, size: id === 'uhu' ? 1.35 : id === 'manini' ? 0.8 : id === 'kala' ? 1.2 : 1, flee: 0, spotT: 0 });
      }
    });
    return fish;
  }
  function makeTrash(S, r, reef) {
    var out = [], n = S.id === 'clean' ? 11 : 3, kinds = ['net', 'cap', 'bag', 'line', 'can'];
    for (var i = 0; i < n; i++) { var x = 160 + r() * (WW - 320), floaty = r() < 0.25; out.push({ x: x, y: floaty ? 120 + r() * 120 : seabed(x) - 8 - r() * 18, kind: kinds[i % kinds.length], got: false, bob: r() * 6, floaty: floaty }); }
    return out;
  }

  /* ---------- game ---------- */
  function diveById(id) { for (var i = 0; i < cfg.dives.length; i++) if (cfg.dives[i].id === id) return cfg.dives[i]; return cfg.dives[0]; }
  function start(id) {
    var S = diveById(id), d = D(), pk = opts.perks || {}, r = rng(7 + id.length * 13 + Math.floor(Math.random() * 1000));
    var reef = makeReef(42);
    st = { S: S, d: d, t: 0, left: S.secs, x: 140, y: SURF + 4, vx: 0, vy: 0, face: 1, kick: 0, airMax: d.air * (pk.air || 1), air: d.air * (pk.air || 1), speed: 230 * (pk.fins || 1) * (d.speed || 1),
           reef: reef, fish: makeFish(S, r), trash: makeTrash(S, r, reef), honu: { x: S.id === 'survey' ? 1500 : 2100, y: 250, dir: -1, v: 22, ph: 0, warnT: 0, spotT: 0, spotted: false },
           spotted: {}, uhu: 0, got: 0, touches: 0, honuClose: 0, card: null, cardT: 0, msg: L('start'), msgT: 3, outAir: false, paused: false, over: false, bubbles: [], motes: [], cam: 0, coralT: 0 };
    for (var i = 0; i < 40; i++) st.motes.push({ x: Math.random() * W, y: SURF + Math.random() * (H - SURF), s: 1 + Math.random() * 2 });
    keys.l = keys.r = keys.u = keys.d = keys.up = false; ptr.down = false;
    setView('play'); $('rs-pausebox').hidden = true; announce(S.name + '. ' + S.how); audio(); startLoop();
  }
  function announce(t) { var l = $('rs-live'); if (l) l.textContent = t; }
  function say(t, secs) { st.msg = t; st.msgT = secs || 2.4; }
  function pause() { if (!st || st.over) return; st.paused = true; $('rs-pausebox').hidden = false; setTimeout(function () { $('rs-resume').focus(); }, 20); }
  function resume() { if (!st) return; st.paused = false; $('rs-pausebox').hidden = true; last = performance.now(); }
  function goalText(S) { var gl = S.goal || {}, out = []; if (gl.spot) out.push('Spot ' + gl.spot + ' kinds of fish'); if (gl.trash) out.push('Pick up ' + gl.trash + ' ʻōpala'); if (gl.uhu) out.push('Spot ' + gl.uhu + ' uhu'); if (gl.honu) out.push('spot the honu from 3 m+'); return out.join(', '); }
  function progressText() { var gl = st.S.goal || {}, out = []; if (gl.spot) out.push('Fish ' + Object.keys(st.spotted).filter(function (k) { return k !== 'honu'; }).length + '/' + gl.spot); if (gl.trash) out.push('ʻŌpala ' + st.got + '/' + gl.trash); if (gl.uhu) out.push('Uhu ' + st.uhu + '/' + gl.uhu); if (gl.honu) out.push('Honu ' + (st.honu.spotted ? '✓' : '·')); return out.join('   '); }
  function goalMet() { var gl = st.S.goal || {}; return (!gl.spot || Object.keys(st.spotted).filter(function (k) { return k !== 'honu'; }).length >= gl.spot) && (!gl.trash || st.got >= gl.trash) && (!gl.uhu || st.uhu >= gl.uhu) && (!gl.honu || st.honu.spotted); }
  function spot(f) {
    var P = prog(), S = st.S;
    if (S.id === 'survey' && f.sp === 'uhu') { if (f.counted) return; f.counted = true; st.uhu++; say('Uhu ' + st.uhu + '!', 1.6); chime(); }
    if (!st.spotted[f.sp]) { st.spotted[f.sp] = true; var s = sp(f.sp); st.card = s; st.cardT = 4; if (!P.species[f.sp]) { P.species[f.sp] = 1; changed(); } announce('Spotted: ' + s.name + ', ' + s.en + '. ' + s.fact); chime(); }
  }
  function step(dt) {
    if (!st || st.paused || st.over) return;
    var S = st.S, d = st.d; st.t += dt; st.left = Math.max(0, S.secs - st.t);
    // --- swim
    var ax = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), ay = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
    if (ptr.down) { var tx = ptr.x + st.cam - st.x, ty = ptr.y - st.y, tl = Math.hypot(tx, ty); if (tl > 14) { ax = tx / tl; ay = ty / tl; } }
    if (keys.up) ay = -1.2;
    if (st.outAir) { ax *= 0.3; ay = -1.4; }
    var al = Math.hypot(ax, ay); if (al > 1) { ax /= al; ay /= al; }
    st.vx += ax * st.speed * 3 * dt; st.vy += ay * st.speed * 3 * dt;
    st.vx *= Math.pow(0.08, dt); st.vy *= Math.pow(0.08, dt);
    st.vx += (d.current || 0) * (0.6 + 0.4 * Math.sin(st.t * 0.5)) * dt * 0.9;   // the Ka Lae current pushes you along
    st.vy -= 6 * dt;   // a little float
    st.x = clamp(st.x + st.vx * dt, 30, WW - 30); st.y = clamp(st.y + st.vy * dt, SURF - 6, seabed(st.x) - 18);
    if (Math.abs(st.vx) > 8) st.face = st.vx > 0 ? 1 : -1; st.kick += dt * (4 + Math.hypot(st.vx, st.vy) * 0.04);
    // --- air
    var atTop = st.y < SURF + 14;
    if (atTop) { if (st.air < st.airMax * 0.95 && !st.breathT) { st.breathT = 1; breath(); } st.air = Math.min(st.airMax, st.air + st.airMax * dt / 1.6); if (st.outAir && st.air > st.airMax * 0.6) st.outAir = false; }
    else { st.breathT = 0; st.air = Math.max(0, st.air - dt); if (st.air <= 0 && !st.outAir) { st.outAir = true; say(L('air'), 2.5); announce(L('air')); } if (Math.random() < dt * 3) st.bubbles.push({ x: st.x + st.face * 14, y: st.y - 10, life: 1.6 }); }
    // --- coral: look, no touch
    st.coralT = Math.max(0, st.coralT - dt);
    st.reef.corals.forEach(function (c) {
      c.hit = Math.max(0, c.hit - dt); var cy = c.y + c.r * 0.45, dd = dist(st.x, st.y + 6, c.x, cy), rr = c.r * 0.9 + 12;
      if (dd < rr) {
        var nx = (st.x - c.x) / (dd || 1), ny = (st.y + 6 - cy) / (dd || 1); st.x = c.x + nx * rr; st.y = cy + ny * rr - 6; st.vx = nx * 90; st.vy = ny * 90 - 40;
        if (st.coralT <= 0) { st.coralT = 1.2; st.touches++; c.hit = 0.6; say(L('coral'), 2.2); announce(L('coral')); bump(); }
      }
    });
    // --- fish: swim back and forth near home, move off if you rush them; stay near one to spot it
    var fl = d.fishFlee || 1, focus = null, fbest = 1e9;
    st.fish.forEach(function (f) {
      f.ph += dt; var df = dist(f.x, f.y, st.x, st.y);
      if (df < 60 * fl && Math.hypot(st.vx, st.vy) > 150) f.flee = 1.2;
      if (f.flee > 0) { f.flee -= dt; var ex = (f.x - st.x) / (df || 1); f.x += ex * 90 * dt; f.dir = ex > 0 ? 1 : -1; }
      else { f.x += f.dir * f.v * dt; if (f.x > f.hx + f.range) f.dir = -1; if (f.x < f.hx - f.range) f.dir = 1; }
      f.y = f.hy + Math.sin(f.ph * 0.9) * 18; f.x = clamp(f.x, 40, WW - 40);
      if (df < 100 && df < fbest) { fbest = df; focus = f; }
    });
    st.fish.forEach(function (f) { if (f !== focus) f.spotT = Math.max(0, f.spotT - dt * 2); });
    if (focus) { var need = S.id === 'survey' && focus.sp === 'uhu' ? !focus.counted : !st.spotted[focus.sp]; if (need) { focus.spotT += dt; if (focus.spotT >= 0.75) { focus.spotT = 0; spot(focus); } } }
    st.focus = focus;
    // --- the honu: swims slowly across; 3 m is the line
    var h = st.honu; h.ph += dt; h.x += h.dir * h.v * dt; if (h.x < 260) h.dir = 1; if (h.x > WW - 260) h.dir = -1; h.y = 250 + Math.sin(h.ph * 0.3) * 60;
    var dh = dist(st.x, st.y, h.x, h.y); h.warnT = Math.max(0, h.warnT - dt);
    if (dh < 3 * M) { if (h.warnT <= 0) { h.warnT = 3; st.honuClose++; say(L('honu'), 2.6); announce(L('honu')); bump(); } h.v = 46; h.spotT = 0; }
    else { h.v = 22; if (S.goal && S.goal.honu && !h.spotted && dh < 3 * M + 140) { h.spotT += dt; if (h.spotT > 1) { h.spotted = true; spot({ sp: 'honu' }); say('Honu spotted, with respect!', 2.2); } } else h.spotT = Math.max(0, h.spotT - dt); }
    // --- ʻōpala
    st.trash.forEach(function (q) { if (q.got) return; q.bob += dt; if (dist(st.x, st.y, q.x, q.y + (q.floaty ? Math.sin(q.bob) * 6 : 0)) < 34) { q.got = true; st.got++; pop(); say('ʻŌpala ' + st.got + (S.goal && S.goal.trash ? '/' + S.goal.trash : '') + '!', 1.2); } });
    // --- bubbles, card, message, camera
    for (var i = st.bubbles.length - 1; i >= 0; i--) { var b = st.bubbles[i]; b.life -= dt; b.y -= 60 * dt; b.x += Math.sin(b.life * 8) * 0.6; if (b.life <= 0 || b.y < SURF) st.bubbles.splice(i, 1); }
    st.cardT = Math.max(0, st.cardT - dt); st.msgT = Math.max(0, st.msgT - dt);
    st.cam += (clamp(st.x - W / 2, 0, WW - W) - st.cam) * Math.min(1, dt * 4);
    if (goalMet()) { finish(true); return; }
    if (st.left <= 0) finish(false);
  }
  function finish(done) {
    st.over = true; stopLoop(); var S = st.S, P = prog(), gl = S.goal || {};
    var stars = !done ? 0 : st.touches === 0 && st.honuClose === 0 && st.left > S.secs * 0.3 ? 3 : st.touches <= 2 && st.honuClose <= 1 ? 2 : 1;
    var score = Object.keys(st.spotted).length * 100 + st.got * 60 + st.uhu * 80 - st.touches * 40 - st.honuClose * 80 + Math.round(st.left * 2);
    var prev = P.stars[S.id] | 0; if (stars > prev) P.stars[S.id] = stars; if (score > (P.best[S.id] | 0)) P.best[S.id] = score; changed();
    var res = { stars: stars, score: score, done: done, diff: diffId, touches: st.touches, honu: st.honuClose, first: done && !prev };
    var lines = opts.onResult ? (opts.onResult(S.id, res) || []) : [];
    setView('result'); $('rs-rh').textContent = done ? S.name.split(' · ')[1] + ': ' + starText(stars) : 'Time to come in';
    var body = $('rs-rbody'); body.innerHTML = '';
    var ln = [done ? 'You did it!' : 'Not quite this time: ' + progressText() + '.', 'Coral touches: ' + st.touches + ' · Honu space warnings: ' + st.honuClose + '.', done ? (cfg.lines.end || DEFAULT.lines.end)[Math.floor(Math.random() * 3)] : 'Float above the coral, come up for air early, and take your time.'].concat(lines);
    ln.forEach(function (t) { body.appendChild(el('p', null, t)); });
    var act = $('rs-ract'); act.innerHTML = '';
    function btn(t, alt, f) { var b = el('button', 'rs-btn' + (alt ? ' alt' : ''), t); b.type = 'button'; b.addEventListener('click', f); act.appendChild(b); return b; }
    var idx = cfg.dives.indexOf(S), next = cfg.dives[idx + 1], first = done && next ? btn('Next: ' + next.name.split(' · ')[1], true, function () { start(next.id); }) : null;
    btn(done ? 'Dive again' : 'Try again', !first, function () { start(S.id); }); btn('All dives', false, showMenu); btn('Back to Ka Lae', false, close);
    announce(($('rs-rh').textContent) + '. ' + ln.join(' '));
    setTimeout(function () { var f = act.querySelector('.rs-btn'); if (f) f.focus(); }, 40);
  }

  /* ---------- drawing ---------- */
  function fishShape(f, x, y, t) {
    var s = f.size || 1, dir = f.dir || 1; g.save(); g.translate(x, y); g.scale(dir * s, s);
    var wig = Math.sin(t * 9 + (f.ph || 0)) * 0.25, col = { lauipala: '#ffd400', manini: '#e9eef0', humu: '#d9c38a', kikakapu: '#f6f0dc', kala: '#7f95a8', uhu: '#3fb8a0' }[f.sp] || '#ccc';
    g.fillStyle = col;
    g.beginPath(); g.moveTo(-16, 0); g.lineTo(-28, -10 + wig * 8); g.lineTo(-28, 10 + wig * 8); g.closePath(); g.fill();   // tail
    g.beginPath(); g.ellipse(0, 0, 18, f.sp === 'lauipala' || f.sp === 'kikakapu' ? 13 : 9, 0, 0, 6.283); g.fill();
    if (f.sp === 'manini') { g.fillStyle = '#1b1b1f'; [-8, -2, 4, 10].forEach(function (bx) { g.fillRect(bx, -8, 2.2, 16); }); }
    if (f.sp === 'humu') { g.strokeStyle = '#1f6fd1'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, 2); g.lineTo(10, -3); g.stroke(); g.fillStyle = '#222'; g.fillRect(-4, -9, 6, 4); g.fillStyle = '#f2c14e'; g.fillRect(-14, 3, 8, 3); }
    if (f.sp === 'kikakapu') { g.fillStyle = '#f2c14e'; g.beginPath(); g.ellipse(-4, 0, 10, 10, 0, 0, 6.283); g.fill(); g.fillStyle = '#1b1b1f'; g.fillRect(8, -12, 3, 24); }
    if (f.sp === 'kala') { g.fillStyle = '#5c7186'; g.beginPath(); g.moveTo(10, -6); g.lineTo(22, -10); g.lineTo(14, -2); g.closePath(); g.fill(); }
    if (f.sp === 'uhu') { g.fillStyle = '#2a8f80'; g.beginPath(); g.ellipse(-4, 0, 10, 6, 0, 0, 6.283); g.fill(); g.fillStyle = '#f2e6d0'; g.fillRect(16, -2, 3, 4); }
    g.fillStyle = '#111'; g.beginPath(); g.arc(9, -3, 2, 0, 6.283); g.fill();
    g.restore();
  }
  function draw() {
    if (!st) return; var cam = st.cam, t = st.t;
    var grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#8fd3ea'); grd.addColorStop(SURF / H, '#3aa2c4'); grd.addColorStop(0.55, '#1b6d8c'); grd.addColorStop(1, '#0d3f58'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.07)'; for (var k = 0; k < 6; k++) { var rx = ((k * 211 - cam * 0.3) % (W + 200) + W + 200) % (W + 200) - 100; g.beginPath(); g.moveTo(rx, SURF); g.lineTo(rx + 60, SURF); g.lineTo(rx - 40 + Math.sin(t + k) * 20, H); g.lineTo(rx - 120 + Math.sin(t + k) * 20, H); g.closePath(); g.fill(); }   // light rays
    g.fillStyle = '#bfe9f6'; g.beginPath(); g.moveTo(0, SURF); for (var x = 0; x <= W; x += 20) g.lineTo(x, SURF + Math.sin((x + cam) * 0.04 + t * 2) * 3); g.lineTo(W, 0); g.lineTo(0, 0); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; st.motes.forEach(function (m) { m.x -= (st.d.current || 0) * 0.02; if (m.x < 0) m.x += W; g.fillRect(m.x, m.y, m.s, m.s); });   // drifting specks show the current
    // seabed, rocks, limu, coral
    g.fillStyle = '#d9c99a'; g.beginPath(); g.moveTo(0, H); for (var sx = 0; sx <= W; sx += 16) g.lineTo(sx, seabed(sx + cam)); g.lineTo(W, H); g.closePath(); g.fill();
    st.reef.rocks.forEach(function (r) { var x = r.x - cam; if (x < -60 || x > W + 60) return; g.fillStyle = '#5b5f63'; g.beginPath(); g.ellipse(x, r.y, r.r * 1.3, r.r * 0.7, 0, 0, 6.283); g.fill(); });
    g.strokeStyle = '#3f8a4a'; g.lineWidth = 3; st.reef.weed.forEach(function (w) { var x = w.x - cam; if (x < -20 || x > W + 20) return; var by = seabed(w.x); g.beginPath(); g.moveTo(x, by); g.quadraticCurveTo(x + Math.sin(t * 1.5 + w.ph) * 10, by - w.h * 0.6, x + Math.sin(t * 1.2 + w.ph) * 14, by - w.h); g.stroke(); });
    st.reef.corals.forEach(function (c) {
      var x = c.x - cam; if (x < -80 || x > W + 80) return; g.fillStyle = c.hit > 0 ? '#ffffff' : c.col;
      if (c.kind === 'lobe') { g.beginPath(); g.arc(x, c.y + c.r * 0.6, c.r, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(0,0,0,.12)'; for (var i = 0; i < 5; i++) { g.beginPath(); g.arc(x - c.r * 0.6 + i * c.r * 0.3, c.y + c.r * 0.3, 3, 0, 6.283); g.fill(); } }
      else if (c.kind === 'branch') { g.strokeStyle = c.hit > 0 ? '#fff' : c.col; g.lineWidth = 7; g.lineCap = 'round'; for (var b = -2; b <= 2; b++) { g.beginPath(); g.moveTo(x + b * 6, c.y + c.r * 1.4); g.lineTo(x + b * c.r * 0.35, c.y + Math.abs(b) * 8); g.stroke(); } }
      else { g.beginPath(); g.ellipse(x, c.y + c.r * 0.5, c.r * 1.2, c.r * 0.35, 0, 0, 6.283); g.fill(); g.fillRect(x - 6, c.y + c.r * 0.5, 12, c.r * 0.6); }
    });
    // ʻōpala
    st.trash.forEach(function (q) {
      if (q.got) return; var x = q.x - cam, y = q.y + (q.floaty ? Math.sin(q.bob) * 6 : 0); if (x < -30 || x > W + 30) return;
      g.save(); g.translate(x, y);
      if (q.kind === 'net') { g.strokeStyle = '#2f9a6a'; g.lineWidth = 2; for (var a = -10; a <= 10; a += 5) { g.beginPath(); g.moveTo(a, -10); g.lineTo(a + 6, 10); g.stroke(); g.beginPath(); g.moveTo(-12, a); g.lineTo(12, a + 4); g.stroke(); } }
      else if (q.kind === 'cap') { g.fillStyle = '#d2232a'; g.beginPath(); g.arc(0, 0, 7, 0, 6.283); g.fill(); }
      else if (q.kind === 'bag') { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(-12, -10); g.quadraticCurveTo(0, -20 + Math.sin(q.bob) * 4, 12, -10); g.lineTo(9, 12); g.lineTo(-9, 12); g.closePath(); g.fill(); }
      else if (q.kind === 'line') { g.strokeStyle = '#e8e2a0'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 9, 0, 5); g.stroke(); g.beginPath(); g.arc(3, 2, 6, 1, 6); g.stroke(); }
      else { g.fillStyle = '#9aa3a8'; g.fillRect(-6, -9, 12, 18); g.fillStyle = '#b3262b'; g.fillRect(-6, -3, 12, 6); }
      g.restore();
    });
    // fish, honu
    st.fish.forEach(function (f) { var x = f.x - cam; if (x < -40 || x > W + 40) return; fishShape(f, x, f.y, t); });
    if (st.focus && st.focus.spotT > 0) { var fx = st.focus.x - cam; g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.beginPath(); g.arc(fx, st.focus.y, 26, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, st.focus.spotT / 0.75)); g.stroke(); }
    var h = st.honu, hx = h.x - cam;
    if (hx > -120 && hx < W + 120) {
      g.setLineDash([8, 8]); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(hx, h.y, 3 * M, 0, 6.283); g.stroke(); g.setLineDash([]);
      g.save(); g.translate(hx, h.y); g.scale(h.dir, 1); var fp = Math.sin(t * 2.4) * 0.5;
      g.fillStyle = '#6b8f4a'; [[-14, -16, -1], [14, -16, 1]].forEach(function (q) { g.save(); g.translate(q[0], q[1] * -1); g.rotate(-0.6 + fp * q[2]); g.beginPath(); g.ellipse(10, 0, 18, 6, 0, 0, 6.283); g.fill(); g.restore(); g.save(); g.translate(q[0], q[1]); g.rotate(0.6 - fp * q[2]); g.beginPath(); g.ellipse(10, 0, 18, 6, 0, 0, 6.283); g.fill(); g.restore(); });
      g.fillStyle = '#5a4a2e'; g.beginPath(); g.ellipse(0, 0, 34, 24, 0, 0, 6.283); g.fill(); g.strokeStyle = '#3a2f1e'; g.lineWidth = 2; for (var p = -1; p <= 1; p++) { g.beginPath(); g.ellipse(p * 14, 0, 8, 12, 0, 0, 6.283); g.stroke(); }
      g.fillStyle = '#7a9a5a'; g.beginPath(); g.ellipse(38, -2, 10, 8, 0, 0, 6.283); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(42, -4, 1.8, 0, 6.283); g.fill();
      g.restore();
    }
    // bubbles, the snorkeler
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; st.bubbles.forEach(function (b) { g.beginPath(); g.arc(b.x - cam, b.y, 3, 0, 6.283); g.stroke(); });
    drawDiver(st.x - cam, st.y, st.face, st.kick, opts.shirt);
    // HUD
    g.fillStyle = 'rgba(6,26,40,.78)'; g.fillRect(0, H - 40, W, 40);
    g.font = '700 17px system-ui,sans-serif'; g.textAlign = 'left'; g.fillStyle = '#effaff'; g.fillText(progressText(), 14, H - 14);
    g.textAlign = 'right'; g.fillText(Math.ceil(st.left) + ' s', W - 14, H - 14);
    var aw = 180, ak = st.air / st.airMax; g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(W - aw - 90, H - 28, aw, 14); g.fillStyle = ak < 0.25 ? '#ff6b6b' : '#7fe3d2'; g.fillRect(W - aw - 90, H - 28, aw * ak, 14);
    g.fillStyle = '#effaff'; g.font = '600 13px system-ui,sans-serif'; g.fillText('Air', W - aw - 96, H - 16);
    if (st.cardT > 0 && st.card) {
      var s = st.card, cw = Math.min(520, 40 + g.measureText(s.fact).width * 1.05); g.globalAlpha = Math.min(1, st.cardT * 2); g.fillStyle = 'rgba(6,26,40,.88)'; g.fillRect(12, 12, cw, 66);
      g.textAlign = 'left'; g.fillStyle = '#ffd34d'; g.font = '700 18px system-ui,sans-serif'; g.fillText(s.name + (s.en ? ' · ' + s.en : ''), 24, 38); g.fillStyle = '#effaff'; g.font = '14px system-ui,sans-serif'; g.fillText(s.fact, 24, 62); g.globalAlpha = 1;
    }
    if (st.msgT > 0 && st.msg) { g.globalAlpha = Math.min(1, st.msgT * 2); g.font = '700 22px system-ui,sans-serif'; g.textAlign = 'center'; var mw = g.measureText(st.msg).width + 36; g.fillStyle = 'rgba(6,26,40,.8)'; g.fillRect(W / 2 - mw / 2, 92, mw, 40); g.fillStyle = '#fff'; g.fillText(st.msg, W / 2, 120); g.globalAlpha = 1; }
  }
  function drawDiver(x, y, face, kick, shirt) {
    g.save(); g.translate(x, y); g.scale(face, 1);
    var k = Math.sin(kick * 3) * 0.5;
    g.fillStyle = '#1b1b1f'; g.save(); g.translate(-22, 2); g.rotate(k); g.fillRect(-26, -3, 26, 6); g.fillStyle = '#ffd34d'; g.fillRect(-36, -5, 12, 10); g.restore();   // legs + fins
    g.fillStyle = '#1b1b1f'; g.save(); g.translate(-22, 6); g.rotate(-k); g.fillRect(-26, -3, 26, 6); g.fillStyle = '#ffd34d'; g.fillRect(-36, -5, 12, 10); g.restore();
    g.fillStyle = shirt || '#2f6b3a'; g.beginPath(); g.ellipse(-4, 4, 22, 10, 0, 0, 6.283); g.fill();   // rash guard
    g.fillStyle = '#8a5a3a'; g.beginPath(); g.arc(22, 0, 10, 0, 6.283); g.fill();   // head
    g.fillStyle = '#1d1410'; g.beginPath(); g.arc(20, -4, 10, Math.PI, 0); g.fill();
    g.fillStyle = '#7fe3d2'; g.fillRect(24, -4, 9, 7); g.strokeStyle = '#062030'; g.lineWidth = 2; g.strokeRect(24, -4, 9, 7);   // mask
    g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.beginPath(); g.moveTo(18, -8); g.lineTo(18, -22); g.stroke();   // snorkel
    g.strokeStyle = '#8a5a3a'; g.lineWidth = 5; g.beginPath(); g.moveTo(8, 2); g.lineTo(30 + Math.sin(kick * 2) * 4, 14); g.stroke();   // arm
    g.restore();
  }

  /* ---------- loop ---------- */
  function frame(now) { raf = requestAnimationFrame(frame); var dt = Math.min(0.05, (now - last) / 1000); last = now; try { step(dt); draw(); } catch (e) { if (window.console) console.error(e); } }
  function startLoop() { stopLoop(); last = performance.now(); raf = requestAnimationFrame(frame); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function isOpen() { return !!root && root.style.display === 'flex'; }
  function close() { stopLoop(); st = null; if (root) root.style.display = 'none'; view = 'menu'; if (opts.onClose) opts.onClose(); }
  window.ReefSnorkel = {
    open: function (o) {
      opts = o || {}; cfg = opts.cfg && opts.cfg.dives ? opts.cfg : DEFAULT; ['difficulty', 'lines', 'species'].forEach(function (k) { if (!cfg[k]) cfg[k] = DEFAULT[k]; });
      build(); var P = prog(); diffId = cfg.difficulty[P.diff] ? P.diff : 'keiki'; root.style.display = 'flex'; showMenu();
    },
    close: close, isOpen: isOpen, isPlaying: function () { return isOpen() && view === 'play' && !!st && !st.paused; },
    _debug: { state: function () { return st; }, view: function () { return view; }, start: start, step: step, keys: keys, ptr: ptr, spot: function (id) { if (st) spot({ sp: id }); }, finish: function (d) { if (st) finish(d); }, seabed: seabed }
  };
})();
