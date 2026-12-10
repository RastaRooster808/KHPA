/* Dramalani Chicken Run: the chicken run mini-game in Honokaʻa (self-contained module, Canvas 2D, no libraries).
 * Mamacita, mama hen of the Dramalani run, needs help keeping her flock's eggs safe from mongoose.
 *
 *   ChickenRun.open({ cfg, progress, perks: { speed: 1, gather: 1 }, shirt: '#294d2e',
 *                     onResult: function (dayId, result) { return ['reward line', ...]; },
 *                     onChange: function () {}, onClose: function () {} })
 *   ChickenRun.isOpen(), ChickenRun.isPlaying(), ChickenRun.close()
 *   progress = { cleared: {}, best: {}, diff: 'normal', rainbow: 0, items: { crow: 0, ... }, bring: '', gift: false }
 *     (the module banks rainbow eggs, buys and uses power-ups on this object, then calls onChange so the game can save)
 *   result = { won, eggs, rainbow, lost, chased, score, diff }
 *
 * How it plays (top-down): hens lay eggs around the run and Mamacita lays rainbow eggs. Walk over eggs to pick them up
 * (tap or hold where you want to go, or WASD / the arrow keys). Mongoose slip in through holes in the fence and carry eggs off.
 * Bump a mongoose and it drops its egg; Send Rooster (Space or R) and he chases it right out of the run.
 * Rainbow eggs are yours to keep: spend them on Mamacita's power-ups and bring one into each day (E to use it).
 * Win a day by collecting the target before time runs out, without losing too many eggs. The final adds the Big Mongoose:
 * Rooster has to chase it out several times.
 */
(function () {
  'use strict';
  var W = 960, H = 540, X0 = 40, X1 = 920, Y0 = 122, Y1 = 520;   // the run (inside the fence)
  // Holes under the fence: in = just inside, out = just outside. Days open the first N.
  var HOLES = [
    { x: X0, y: 250, side: 'left' }, { x: X1, y: 420, side: 'right' }, { x: 250, y: Y1, side: 'bottom' }, { x: 730, y: Y1, side: 'bottom' },
    { x: X0, y: 440, side: 'left' }, { x: X1, y: 230, side: 'right' }, { x: 150, y: Y0, side: 'back' }, { x: 820, y: Y0, side: 'back' }
  ].map(function (h) {
    var nx = h.side === 'left' ? 1 : h.side === 'right' ? -1 : 0, ny = h.side === 'back' ? 1 : h.side === 'bottom' ? -1 : 0;
    h.inX = h.x + nx * 34; h.inY = h.y + ny * 34; h.outX = h.x - nx * 30; h.outY = h.y - ny * 30; return h;
  });
  var EGG_COLS = ['#c98a55', '#f3ead8', '#9fd3d0', '#a9c58a', '#8a5a3a', '#e8c9a8'];   // brown, cream, blue, green, chocolate, tinted
  var RAINBOW = ['#d2232a', '#f08a24', '#f2c14e', '#3f9b4a', '#1f6fd1', '#7a3fb3'];
  var DEFAULT = {
    title: 'Dramalani Chicken Run', sub: '',
    days: [{ id: 'd1', name: 'Day 1', secs: 60, target: 12, lost: 6, hens: 5, holes: 2, mongoose: { every: 7, max: 1 }, lay: [6, 9], rainbow: [9, 12], reward: 15 }],
    difficulty: { normal: { name: 'Normal', speed: 1, rate: 1, rooster: 3.5, target: 1, lost: 0, bossHp: 3 } },
    powerups: [], mamacita: {}, rooster: {}
  };
  var LINES = {   // fallbacks; story.js (chickenRun.rooster / chickenRun.mamacita) overrides these
    start: 'Grab the eggs. When a mongoose sneaks in, send me after it!', enter: 'Mongoose at the {side} fence!', grab: 'It has an egg! Send me after it, or bump it!',
    rainbow: 'Mamacita laid a rainbow egg! Get it before the mongoose do.', lost: 'Lost one. Send me sooner!', ready: 'Ready when you are!',
    none: 'No mongoose in the run right now.', resting: 'Catching my breath. Bump that mongoose yourself!', boss: 'The Big Mongoose! Send me at it {hp} times.',
    bossBack: 'The Big Mongoose is back! {hp} more.', bossHit: 'The Big Mongoose ran off! It will be back: {hp} more.', bossGone: 'The Big Mongoose is gone for good!', crow: 'COCK-A-DOODLE-DOO!'
  };
  var root = null, cv = null, g = null, bgC = null, opts = {}, cfg = DEFAULT, view = 'menu', st = null, raf = 0, last = 0, diffId = 'normal';
  var keys = { l: false, r: false, u: false, d: false }, ptr = { down: false };
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function dist(a, b, c, d) { return Math.hypot(a - c, b - d); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function line(k, vars) { var R = (cfg.rooster && cfg.rooster[k]) || LINES[k] || ''; Object.keys(vars || {}).forEach(function (v) { R = R.replace('{' + v + '}', vars[v]); }); return R; }

  /* ---------- markup + styles (scoped to #cr) ---------- */
  var CSS = '' +
    '#cr{position:fixed;inset:0;z-index:20;display:none;align-items:flex-start;justify-content:center;padding:12px;overflow:auto;background:rgba(18,24,16,.96);color:#f6efdc;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-user-select:none;user-select:none}' +
    '#cr .cr-box{width:100%;max-width:980px;text-align:center;margin:auto}' +
    '#cr h2{font-family:Georgia,serif;color:#d4af37;margin:0 0 4px;font-size:28px}' +
    '#cr h3{font-family:Georgia,serif;color:#d4af37;margin:4px 0 8px;font-size:19px;text-align:left}' +
    '#cr .cr-sub{margin:0 0 10px;opacity:.85}' +
    '#cr .cr-note{font-size:14px;opacity:.85;margin:8px auto 10px;max-width:700px;line-height:1.45}' +
    '#cr .cr-btn{min-height:48px;min-width:48px;padding:0 16px;border-radius:10px;border:2px solid #d4af37;background:#1d2a18;color:#f6efdc;font:600 16px system-ui,sans-serif;cursor:pointer}' +
    '#cr .cr-btn.alt{background:#d4af37;color:#14233a}' +
    '#cr .cr-btn:disabled{opacity:.45;cursor:default}' +
    '#cr .cr-btn:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '#cr .cr-btn[aria-pressed="true"]{background:#d4af37;color:#14233a}' +
    '#cr .cr-mama{display:flex;align-items:center;gap:10px;max-width:700px;margin:0 auto 10px;text-align:left;background:rgba(246,239,220,.08);border:1px solid rgba(212,175,55,.45);border-radius:12px;padding:8px 12px;line-height:1.4}' +
    '#cr .cr-mama canvas{flex:none;width:64px;height:64px}' +
    '#cr .cr-diff{display:flex;gap:6px;justify-content:center;margin:0 0 10px;flex-wrap:wrap}' +
    '#cr .cr-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;text-align:left}' +
    '#cr .cr-list{display:grid;gap:8px}' +
    '#cr .cr-row{display:flex;align-items:center;justify-content:space-between;gap:10px;background:rgba(29,42,24,.95);border:1px solid rgba(212,175,55,.5);border-radius:10px;padding:8px 10px}' +
    '#cr .cr-row small{display:block;opacity:.82;line-height:1.35}' +
    '#cr .cr-bank{font-weight:700;color:#f2c14e;margin:0 0 8px}' +
    '#cr .cr-bring{display:flex;gap:6px;flex-wrap:wrap}' +
    '#cr .cr-actions{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px}' +
    '#cr canvas#cr-cv{display:block;margin:0 auto;width:min(960px,calc(100vw - 24px),calc((100vh - 110px) * 1.7778));height:auto;aspect-ratio:16/9;border-radius:12px;background:#5d8a3c;touch-action:none}' +
    '#cr .cr-ctl{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:8px auto 0;width:min(960px,calc(100vw - 24px),calc((100vh - 110px) * 1.7778))}' +
    '#cr .cr-ctl .cr-btn{min-height:56px;font-size:17px}' +
    '#cr #cr-roo{min-width:180px}' +
    '#cr .cr-stage{position:relative;display:inline-block}' +
    '#cr .cr-pause{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(18,24,16,.82);border-radius:12px}' +
    '#cr .cr-pause[hidden],#cr [hidden]{display:none}' +   /* hidden panels must stay hidden (display:flex would override [hidden]) */
    '#cr .cr-live{position:absolute;left:-9999px}' +
    '#cr .cr-res p{margin:4px 0}' +
    '#cr.playing{align-items:center;touch-action:none}' +
    '@media (max-height:500px){#cr h2{font-size:22px}#cr .cr-ctl .cr-btn{min-height:48px;font-size:15px}#cr #cr-roo{min-width:140px}}';

  function build() {
    if (root) return;
    var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    root = el('div'); root.id = 'cr'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'cr-h');
    root.innerHTML = '<div class="cr-box">' +
      '<div id="cr-menu"><h2 id="cr-h">Dramalani Chicken Run</h2><p class="cr-sub" id="cr-sub"></p>' +
      '<div class="cr-mama"><canvas id="cr-mamapic" width="128" height="128" aria-hidden="true"></canvas><p id="cr-mamasay"></p></div>' +
      '<div class="cr-diff" id="cr-diff" role="group" aria-label="Difficulty"></div>' +
      '<div class="cr-cols"><section aria-labelledby="cr-days-h"><h3 id="cr-days-h">Days</h3><div class="cr-list" id="cr-days"></div></section>' +
      '<section aria-labelledby="cr-shop-h"><h3 id="cr-shop-h">Mamacita\'s power-ups</h3><p class="cr-bank" id="cr-bank"></p><div class="cr-list" id="cr-shop"></div>' +
      '<h3 id="cr-bring-h">Bring into the next day</h3><div class="cr-bring" id="cr-bring" role="group" aria-labelledby="cr-bring-h"></div></section></div>' +
      '<p class="cr-note" id="cr-how">Tap or hold where you want to go (or use WASD or the arrow keys) and walk over eggs to pick them up. ' +
      'Mongoose sneak in under the fence and carry eggs off. Bump one and it drops the egg; Send Rooster (Space or R) and he chases it out of the run. ' +
      'Rainbow eggs are yours to keep: spend them here on power-ups, and use the one you bring with the Power-up button (E).</p>' +
      '<div class="cr-actions"><button class="cr-btn" id="cr-close" type="button">Leave the chicken run</button></div></div>' +
      '<div id="cr-play" hidden><div class="cr-stage"><canvas id="cr-cv" width="' + W + '" height="' + H + '" role="img" aria-label="The Dramalani chicken run, seen from above"></canvas>' +
      '<div class="cr-pause" id="cr-pausebox" hidden><div><h2>Paused</h2><div class="cr-actions"><button class="cr-btn alt" id="cr-resume" type="button">Keep going</button>' +
      '<button class="cr-btn" id="cr-quit" type="button">Back to the days</button></div></div></div></div>' +
      '<div class="cr-ctl"><button class="cr-btn" id="cr-pause" type="button">Pause</button>' +
      '<button class="cr-btn" id="cr-power" type="button">No power-up</button>' +
      '<button class="cr-btn alt" id="cr-roo" type="button">Send Rooster</button></div><p class="cr-live" id="cr-live" aria-live="polite"></p></div>' +
      '<div id="cr-result" class="cr-res" hidden><h2 id="cr-rh"></h2><div id="cr-rbody"></div><div class="cr-actions" id="cr-ract"></div></div>' +
      '</div>';
    document.body.appendChild(root);
    cv = $('cr-cv'); g = cv.getContext('2d');
    $('cr-close').addEventListener('click', close);
    $('cr-resume').addEventListener('click', resume);
    $('cr-quit').addEventListener('click', function () { stopLoop(); showMenu(); });
    $('cr-pause').addEventListener('click', pause);
    $('cr-roo').addEventListener('click', function () { send(); });
    $('cr-power').addEventListener('click', function () { usePower(); });
    // Tap or hold on the run: Iziah walks to that spot (and follows your finger while you hold)
    function aim(e) { var r = cv.getBoundingClientRect(); if (!st) return; st.tx = (e.clientX - r.left) / r.width * W; st.ty = (e.clientY - r.top) / r.height * H; }
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); ptr.down = true; aim(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
    cv.addEventListener('pointermove', function (e) { if (ptr.down) aim(e); });
    ['pointerup', 'pointercancel'].forEach(function (t) { cv.addEventListener(t, function () { ptr.down = false; }); });
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKeyUp, true);
    document.addEventListener('visibilitychange', function () { if (document.hidden && view === 'play' && st && !st.paused) pause(); });
    window.addEventListener('blur', function () { keys.l = keys.r = keys.u = keys.d = false; });
    bgC = document.createElement('canvas'); bgC.width = W; bgC.height = H; drawBackground(bgC.getContext('2d'));
  }
  var KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
  function onKey(e) {
    if (!isOpen()) return;
    var c = e.code;
    if (view === 'play') {
      if (KEYMAP[c]) { keys[KEYMAP[c]] = true; e.preventDefault(); }
      else if (c === 'Space' || c === 'KeyR') { e.preventDefault(); if (!e.repeat) send(); }
      else if (c === 'KeyE' || c === 'KeyQ') { e.preventDefault(); if (!e.repeat) usePower(); }
      else if (c === 'Escape' || c === 'KeyP') { e.preventDefault(); if (st && st.paused) resume(); else pause(); }
      e.stopPropagation();
    } else if (c === 'Escape') { e.preventDefault(); e.stopPropagation(); if (view === 'result') showMenu(); else close(); }
    else e.stopPropagation();
  }
  function onKeyUp(e) { if (!isOpen()) return; if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; e.stopPropagation(); }

  /* ---------- views ---------- */
  function setView(v) { view = v; $('cr-menu').hidden = v !== 'menu'; $('cr-play').hidden = v !== 'play'; $('cr-result').hidden = v !== 'result'; root.classList.toggle('playing', v === 'play'); }
  function prog() {
    var P = opts.progress = opts.progress || {};
    P.cleared = P.cleared || {}; P.best = P.best || {}; P.items = P.items || {}; P.rainbow = P.rainbow | 0;
    (cfg.powerups || []).forEach(function (u) { P.items[u.id] = P.items[u.id] | 0; });
    if (P.bring && !P.items[P.bring]) P.bring = '';
    return P;
  }
  function changed() { if (opts.onChange) opts.onChange(); }
  function unlocked(i) { return i === 0 || !!prog().cleared[cfg.days[i - 1].id]; }
  function pu(id) { return (cfg.powerups || []).filter(function (u) { return u.id === id; })[0]; }
  function mamaLine() {
    var M = cfg.mamacita || {}, P = prog();
    if (opts._gift) return M.gift || 'Here is a Big Crow, on the house.';
    if (P.cleared.final) return M.champion || 'Rooster, you and Iziah are welcome in my run any time.';
    var tips = M.tips || []; return tips.length ? tips[Math.floor(Math.random() * tips.length)] : (M.intro || '');
  }
  function showMenu(keepLine) {
    setView('menu'); var P = prog();
    $('cr-h').textContent = cfg.title || 'Dramalani Chicken Run'; $('cr-sub').textContent = cfg.sub || '';
    if (!keepLine) $('cr-mamasay').innerHTML = '';
    if (!$('cr-mamasay').textContent) { var b = el('b', null, 'Mamacita: '); $('cr-mamasay').appendChild(b); $('cr-mamasay').appendChild(document.createTextNode(mamaLine())); }
    opts._gift = false;
    var mp = $('cr-mamapic').getContext('2d'); mp.clearRect(0, 0, 128, 128); var keep = g; g = mp; drawHen(64, 104, 1, '#b5652b', true, 0, 0, 2.1); g = keep;
    var dz = $('cr-diff'); dz.innerHTML = '';
    Object.keys(cfg.difficulty).forEach(function (id) {
      var D = cfg.difficulty[id], b = el('button', 'cr-btn', D.name); b.type = 'button'; b.setAttribute('aria-pressed', id === diffId ? 'true' : 'false'); b.setAttribute('data-diff', id);
      b.addEventListener('click', function () { diffId = id; P.diff = id; changed(); showMenu(true); focus('#cr-diff [data-diff="' + id + '"]'); });
      dz.appendChild(b);
    });
    var list = $('cr-days'); list.innerHTML = '';
    cfg.days.forEach(function (S, i) {
      var row = el('div', 'cr-row'), info = el('div'), sm = el('small'), ok = unlocked(i);
      info.appendChild(el('b', null, S.name));
      sm.textContent = !ok ? 'Clear ' + cfg.days[i - 1].name.split(' · ')[0] + ' first' : P.cleared[S.id] ? 'Cleared · best ' + (P.best[S.id] || 0) + ' points' : goalText(S, cfg.difficulty[diffId]) + ' · first clear +' + S.reward + ' KC';
      info.appendChild(sm); row.appendChild(info);
      var b = el('button', 'cr-btn' + (ok && !P.cleared[S.id] ? ' alt' : ''), ok ? (P.cleared[S.id] ? 'Play again' : 'Start') : 'Locked');
      b.type = 'button'; b.disabled = !ok; b.setAttribute('data-day', S.id); b.addEventListener('click', function () { start(S.id); });
      row.appendChild(b); list.appendChild(row);
    });
    $('cr-bank').textContent = 'Rainbow eggs: ' + P.rainbow;
    var shop = $('cr-shop'); shop.innerHTML = '';
    (cfg.powerups || []).forEach(function (u) {
      var row = el('div', 'cr-row'), info = el('div');
      info.appendChild(el('b', null, u.name + ' · ' + u.price + ' rainbow egg' + (u.price === 1 ? '' : 's')));
      info.appendChild(el('small', null, u.desc + ' You have ' + P.items[u.id] + '.'));
      row.appendChild(info);
      var b = el('button', 'cr-btn', 'Buy'); b.type = 'button'; b.disabled = P.rainbow < u.price; b.setAttribute('data-buy', u.id);
      b.setAttribute('aria-label', 'Buy ' + u.name + ' for ' + u.price + ' rainbow eggs');
      b.addEventListener('click', function () {
        if (P.rainbow < u.price) return; P.rainbow -= u.price; P.items[u.id]++; if (!P.bring) P.bring = u.id; changed(); announce(u.name + ' bought.');
        showMenu(true); focus('[data-buy="' + u.id + '"]:not([disabled])') || focus('[data-bring="' + u.id + '"]');
      });
      row.appendChild(b); shop.appendChild(row);
    });
    var br = $('cr-bring'); br.innerHTML = '';
    [{ id: '', name: 'Nothing' }].concat((cfg.powerups || []).filter(function (u) { return P.items[u.id] > 0; })).forEach(function (u) {
      var b = el('button', 'cr-btn', u.id ? u.name + ' (' + P.items[u.id] + ')' : u.name); b.type = 'button'; b.setAttribute('data-bring', u.id);
      b.setAttribute('aria-pressed', (P.bring || '') === u.id ? 'true' : 'false');
      b.addEventListener('click', function () { P.bring = u.id; changed(); showMenu(true); focus('[data-bring="' + u.id + '"]'); });
      br.appendChild(b);
    });
    if (!keepLine) setTimeout(function () { focus('#cr-days .cr-btn.alt') || focus('#cr-days .cr-btn:not([disabled])'); }, 30);
  }
  function focus(sel) { var f = root.querySelector(sel); if (f) f.focus(); return !!f; }
  function goalText(S, D) {
    var t = targetOf(S, D), out = 'Collect ' + t + ' eggs';
    if (S.rainbowTarget) out += ', ' + S.rainbowTarget + ' of them rainbow';
    if (S.boss) out += ' and chase off the ' + S.boss.name;
    return out + ' in ' + S.secs + ' s';
  }
  function targetOf(S, D) { return Math.max(1, Math.round(S.target * ((D && D.target) || 1))); }
  function dayById(id) { for (var i = 0; i < cfg.days.length; i++) if (cfg.days[i].id === id) return cfg.days[i]; return cfg.days[0]; }

  /* ---------- game ---------- */
  function start(id) {
    var S = dayById(id), D = cfg.difficulty[diffId] || cfg.difficulty.normal, P = prog(), perks = opts.perks || {};
    st = { S: S, D: D, t: 0, eggs: 0, rainbow: 0, lost: 0, chased: 0, laidR: 0, target: targetOf(S, D), lostMax: Math.max(2, (S.lost || 6) + (D.lost || 0)),
           px: W / 2, py: Y0 + 150, face: 1, walk: 0, tx: null, ty: null, speed: 240 * (perks.speed || 1), pick: 30 * (perks.gather || 1),
           hens: [], egg: [], mon: [], pops: [], spawnT: (S.mongoose.first != null ? S.mongoose.first : 4), item: P.bring || '', itemUsed: false, pw: { feed: 0, basket: 0, guard: 0 }, crowT: 0,
           R: { x: W / 2 - 40, y: Y0 + 170, mode: 'follow', tgt: null, cd: 0, t: 0, face: 1, hop: 0 }, call: '', callT: 0, callQ: [], paused: false, over: false, msg: S.name, msgT: 2.2,
           holes: HOLES.slice(0, clamp(S.holes || 2, 1, HOLES.length)), boss: null, uid: 0, said: {} };
    for (var i = 0; i < (S.hens || 5); i++) st.hens.push(makeHen(false, i));
    st.hens.push(makeHen(true, 0));
    if (S.boss) st.boss = { hp: D.bossHp || 3, hp0: D.bossHp || 3, at: S.boss.at || 5, back: 0, name: S.boss.name || 'Big Mongoose', gone: false };
    keys.l = keys.r = keys.u = keys.d = false; ptr.down = false;
    setView('play'); $('cr-pausebox').hidden = true; updateButtons(true);
    announce(S.name + '. ' + goalText(S, D) + '.'); say(line('start'));
    startLoop();
  }
  function makeHen(mama, i) {
    return { mama: mama, x: mama ? W / 2 + 60 : rnd(X0 + 60, X1 - 60), y: mama ? Y0 + 60 : rnd(Y0 + 60, Y1 - 40), vx: 0, vy: 0, wt: rnd(0, 1.5), panic: 0, face: 1, peck: 0, bob: rnd(0, 6),
             layT: mama ? rnd(st.S.rainbow[0] * 0.5, st.S.rainbow[0]) : rnd(1.5, st.S.lay[1]), col: mama ? '#b5652b' : ['#f3ead8', '#8a4a24', '#2b2b30', '#c98a55', '#e9dcc0', '#6b3a1e'][i % 6] };
  }
  function announce(t) { var l = $('cr-live'); if (l) l.textContent = t; }
  function say(t, urgent) { if (!st || !t) return; if (urgent || st.callT <= 0.6) { st.call = t; st.callT = 3; } else if (st.callQ.indexOf(t) < 0 && st.callQ.length < 2) st.callQ.push(t); }
  function pop(x, y, t, col) { st.pops.push({ x: x, y: y, t: t, col: col || '#fff', life: 1.1 }); }
  function pause() { if (!st || st.over) return; st.paused = true; $('cr-pausebox').hidden = false; setTimeout(function () { $('cr-resume').focus(); }, 20); }
  function resume() { if (!st) return; st.paused = false; $('cr-pausebox').hidden = true; last = performance.now(); }
  var lastBtn = '';
  function updateButtons(force) {
    if (!st) return;
    var R = st.R, s = R.cd > 0 && R.mode === 'follow' ? 'Rooster resting ' + Math.ceil(R.cd) + ' s' : R.mode !== 'follow' ? 'Rooster is chasing' : 'Send Rooster';
    var U = pu(st.item), p = !st.item ? 'No power-up' : st.itemUsed ? U.name + ' used' : 'Power-up: ' + U.name, key = s + '|' + p;
    if (!force && key === lastBtn) return; lastBtn = key;
    $('cr-roo').textContent = s; $('cr-roo').classList.toggle('alt', s === 'Send Rooster');
    $('cr-power').textContent = p; $('cr-power').disabled = !st.item || st.itemUsed;
  }
  function liveMon() { return st.mon.filter(function (m) { return m.st !== 'flee' && m.st !== 'gone'; }); }
  function send(auto) {
    if (!st || st.paused || st.over) return false;
    var R = st.R;
    if (R.mode !== 'follow') return false;
    if (R.cd > 0) { if (!auto) say(line('resting'), true); return false; }
    var c = liveMon(); if (!c.length) { if (!auto) say(line('none'), true); return false; }
    // Priority: one carrying a rainbow egg, then any carrier, then the closest to an egg, then the closest to Rooster
    c.sort(function (a, b) { return score(b) - score(a); });
    function score(m) { return (m.egg ? (m.egg.rainbow ? 3000 : 2000) : 0) + (m.boss ? 500 : 0) - dist(m.x, m.y, R.x, R.y); }
    R.mode = 'dash'; R.tgt = c[0]; R.t = 0; return true;
  }
  function usePower() {
    if (!st || st.paused || st.over || !st.item || st.itemUsed) return;
    var id = st.item, P = prog(), U = pu(id); st.itemUsed = true; P.items[id] = Math.max(0, (P.items[id] | 0) - 1); if (!P.items[id]) P.bring = ''; changed();
    if (id === 'crow') {
      st.crowT = 1.2; say(line('crow'), true);
      st.mon.forEach(function (m) { if (m.st !== 'flee' && m.st !== 'gone') chase(m); });
      st.hens.forEach(function (h) { h.panic = 0.6; h.vx = rnd(-1, 1) * 120; h.vy = rnd(-1, 1) * 120; });
    } else if (id === 'feed') {
      st.pw.feed = 12; var mama = st.hens.filter(function (h) { return h.mama; })[0]; if (mama) mama.layT = 0.2;
    } else if (id === 'basket') st.pw.basket = 15;
    else if (id === 'guard') { st.pw.guard = 15; st.R.cd = 0; }
    st.msg = U ? U.name + '!' : 'Power-up!'; st.msgT = 1.6; announce(st.msg); updateButtons(true);
  }
  function chase(m) {   // Rooster (or the Big Crow) sends a mongoose running out of the run
    if (m.egg) { dropEgg(m); }
    st.chased++;
    if (m.boss) {
      st.boss.hp = Math.max(0, st.boss.hp - 1); st.boss.back = (st.S.boss.back || 4);
      if (st.boss.hp <= 0) { st.boss.gone = true; say(line('bossGone'), true); announce('The Big Mongoose is gone for good.'); }
      else say(line('bossHit', { hp: st.boss.hp }), true);
    }
    m.st = 'flee'; m.hole = nearestHole(m.x, m.y); m.out = false; pop(m.x, m.y - 30, m.boss ? 'Shoo!' : '+25', '#f2c14e');
  }
  function dropEgg(m) { var e = m.egg; if (!e) return; e.car = null; e.x = clamp(m.x, X0 + 16, X1 - 16); e.y = clamp(m.y + 4, Y0 + 14, Y1 - 10); m.egg = null; }
  function nearestHole(x, y) { var b = st.holes[0], bd = 1e9; st.holes.forEach(function (h) { var d = dist(x, y, h.inX, h.inY); if (d < bd) { bd = d; b = h; } }); return b; }
  function spawnMon(boss) {
    var h = st.holes[Math.floor(Math.random() * st.holes.length)];
    var m = { id: ++st.uid, x: h.outX, y: h.outY, hole: h, st: 'enter', tgt: null, egg: null, stun: 0, bump: 0, face: h.side === 'right' ? -1 : 1, boss: !!boss, run: 0,
              sp: 118 * (st.D.speed || 1) * (boss ? 1.05 : 1) * rnd(0.92, 1.08), re: 0 };
    st.mon.push(m);
    if (boss) { say(st.boss.hp < st.boss.hp0 ? line('bossBack', { hp: st.boss.hp }) : line('boss', { hp: st.boss.hp }), true); announce(st.boss.name + ' in the run.'); }
    else if (!st.said['enter' + h.side] || Math.random() < 0.5) { st.said['enter' + h.side] = 1; say(line('enter', { side: h.side })); }
    return m;
  }
  function moveTo(o, x, y, sp, dt) { var dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy); if (d < 0.001) return 0; var s = Math.min(d, sp * dt); o.x += dx / d * s; o.y += dy / d * s; if (Math.abs(dx) > 2) o.face = dx > 0 ? 1 : -1; return d - s; }
  function freeEggs() { return st.egg.filter(function (e) { return !e.car; }); }
  function step(dt) {
    var S = st.S, D = st.D, R = st.R;
    st.t += dt; st.msgT = Math.max(0, st.msgT - dt); st.callT = Math.max(0, st.callT - dt); st.crowT = Math.max(0, st.crowT - dt);
    if (st.callT <= 0 && st.callQ.length) { st.call = st.callQ.shift(); st.callT = 2.6; }
    Object.keys(st.pw).forEach(function (k) { st.pw[k] = Math.max(0, st.pw[k] - dt); });
    // --- Iziah
    var kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), ky = (keys.d ? 1 : 0) - (keys.u ? 1 : 0), mvx = 0, mvy = 0;
    if (kx || ky) { st.tx = null; var kl = Math.hypot(kx, ky); mvx = kx / kl; mvy = ky / kl; }
    else if (st.tx != null) { var dx = st.tx - st.px, dy = st.ty - st.py, dd = Math.hypot(dx, dy); if (dd > 6) { mvx = dx / dd; mvy = dy / dd; } else if (!ptr.down) st.tx = null; }
    if (mvx || mvy) {
      var sp = st.speed * dt; st.px = clamp(st.px + mvx * sp, X0 + 14, X1 - 14); st.py = clamp(st.py + mvy * sp, Y0 + 8, Y1 - 6);
      if (Math.abs(mvx) > 0.2) st.face = mvx > 0 ? 1 : -1; st.walk += dt * 12;
    }
    // --- eggs: pick up (and the Egg Basket pulls nearby eggs in)
    var pick = st.pick * (st.pw.basket > 0 ? 2 : 1);
    for (var i = st.egg.length - 1; i >= 0; i--) {
      var e = st.egg[i]; e.t += dt; if (e.car) continue;
      var d = dist(e.x, e.y, st.px, st.py);
      if (st.pw.basket > 0 && d < 170 && d > 1) { var pull = Math.min(d, 220 * dt); e.x += (st.px - e.x) / d * pull; e.y += (st.py - e.y) / d * pull; d -= pull; }
      if (d < pick) {
        st.egg.splice(i, 1); st.eggs++;
        if (e.rainbow) { st.rainbow++; pop(e.x, e.y - 20, 'Rainbow!', '#f2c14e'); announce('Rainbow egg. ' + st.eggs + ' of ' + st.target + ' eggs.'); }
        else pop(e.x, e.y - 18, '+1', '#fff');
      }
    }
    // --- hens: wander, panic (the drama) when a mongoose comes close, lay eggs
    var feed = st.pw.feed > 0 ? 2.2 : 1, onGround = freeEggs().length, cap = S.cap || 12;
    st.hens.forEach(function (h) {
      h.bob += dt * 8; h.peck = Math.max(0, h.peck - dt);
      var near = null, nd = 110; st.mon.forEach(function (m) { if (m.st === 'gone') return; var dm = dist(m.x, m.y, h.x, h.y); if (dm < nd) { nd = dm; near = m; } });
      if (near && h.panic <= 0) { var ax = h.x - near.x, ay = h.y - near.y, al = Math.hypot(ax, ay) || 1; h.vx = ax / al * 150; h.vy = ay / al * 150; h.panic = 0.9; if (Math.random() < 0.6) pop(h.x, h.y - 34, h.mama ? 'Auē!' : 'Bawk!', '#ffe6a8'); }
      if (h.panic > 0) h.panic -= dt;
      else { h.wt -= dt; if (h.wt <= 0) { h.wt = rnd(1, 2.6); if (Math.random() < 0.4) { h.vx = h.vy = 0; h.peck = 0.8; } else { var a = rnd(0, 6.283), v = h.mama ? 28 : 40; h.vx = Math.cos(a) * v; h.vy = Math.sin(a) * v; } } }
      h.x += h.vx * dt; h.y += h.vy * dt;
      if (h.x < X0 + 24 || h.x > X1 - 24) { h.vx = -h.vx; h.x = clamp(h.x, X0 + 24, X1 - 24); }
      if (h.y < Y0 + 30 || h.y > Y1 - 14) { h.vy = -h.vy; h.y = clamp(h.y, Y0 + 30, Y1 - 14); }
      if (Math.abs(h.vx) > 3) h.face = h.vx > 0 ? 1 : -1;
      if (h.panic > 0) return;
      h.layT -= dt * feed;
      if (h.layT <= 0) {
        if (h.mama) {
          if (st.egg.filter(function (q) { return q.rainbow; }).length < 2) { lay(h, true); h.layT = rnd(S.rainbow[0], S.rainbow[1]); } else h.layT = 1.5;
        } else if (onGround < cap) { lay(h, false); onGround++; h.layT = rnd(S.lay[0], S.lay[1]); } else h.layT = 1;
      }
    });
    // --- mongoose: come in through a hole, go for an egg (rainbow first), carry it out
    st.spawnT -= dt * (D.rate || 1);
    var regular = st.mon.filter(function (m) { return !m.boss && m.st !== 'gone'; }).length;
    if (st.spawnT <= 0) { if (regular < S.mongoose.max) spawnMon(false); st.spawnT = S.mongoose.every * rnd(0.8, 1.2); }
    if (st.boss && !st.boss.gone) {
      var bossIn = st.mon.some(function (m) { return m.boss && m.st !== 'gone'; });
      if (!bossIn) { if (st.t >= st.boss.at) { st.boss.back -= dt; if (st.boss.back <= 0) spawnMon(true); } }
    }
    st.mon.forEach(function (m) {
      m.bump = Math.max(0, m.bump - dt); m.run += dt * 14;
      if (m.st === 'stun') { m.stun -= dt; if (m.stun <= 0) m.st = m.egg ? 'carry' : 'seek'; return; }
      if (m.st === 'enter') { if (moveTo(m, m.hole.inX, m.hole.inY, m.sp, dt) < 2) m.st = 'seek'; return; }
      if (m.st === 'flee') { var h0 = m.hole; if (dist(m.x, m.y, h0.inX, h0.inY) > 6 && !m.out) { moveTo(m, h0.inX, h0.inY, m.sp * 1.7, dt); if (dist(m.x, m.y, h0.inX, h0.inY) <= 6) m.out = true; } else { m.out = true; if (moveTo(m, h0.outX, h0.outY, m.sp * 1.7, dt) < 2) m.st = 'gone'; } return; }
      if (m.st === 'carry') {
        var e = m.egg; if (!e) { m.st = 'seek'; return; }
        var hh = m.hole; if (!m.toHole) { m.hole = hh = nearestHole(m.x, m.y); m.toHole = true; }
        if (!m.out) { if (moveTo(m, hh.inX, hh.inY, m.sp * 0.82, dt) < 3) m.out = true; }
        else if (moveTo(m, hh.outX, hh.outY, m.sp * 0.82, dt) < 2) {   // gone with the egg
          st.egg.splice(st.egg.indexOf(e), 1); m.egg = null; m.st = 'gone'; st.lost++;
          pop(hh.x, hh.y - 20, e.rainbow ? 'Rainbow egg lost!' : 'Egg lost!', '#ff9d8a'); announce('A mongoose got an egg. ' + st.lost + ' lost of ' + st.lostMax + '.');
          say(line('lost'), true);
          if (m.boss) st.boss.back = (st.S.boss.back || 4);
        }
        if (e && m.egg) { e.x = m.x + m.face * 14; e.y = m.y - 2; }
        return;
      }
      // seek
      m.re -= dt;
      if (!m.tgt || m.tgt.car || st.egg.indexOf(m.tgt) < 0 || m.re <= 0) {
        m.re = 0.4; var best = null, bd = 1e9;
        freeEggs().forEach(function (q) { var dq = dist(q.x, q.y, m.x, m.y) - (q.rainbow ? 260 : 0); if (dq < bd) { bd = dq; best = q; } });
        m.tgt = best;
      }
      if (m.tgt) {
        if (moveTo(m, m.tgt.x, m.tgt.y, m.sp, dt) < 12) { m.egg = m.tgt; m.tgt.car = m; m.tgt = null; m.st = 'carry'; m.out = false; m.toHole = false;
          if (!st.said.grab || st.t - st.said.grab > 6) { st.said.grab = st.t; say(line('grab'), true); } }
      } else { if (!m.prowl || dist(m.x, m.y, m.prowl.x, m.prowl.y) < 10) m.prowl = { x: rnd(X0 + 80, X1 - 80), y: rnd(Y0 + 60, Y1 - 40) }; moveTo(m, m.prowl.x, m.prowl.y, m.sp * 0.6, dt); }
    });
    // Iziah bumps a mongoose: it drops what it carries and backs off (only Rooster runs it out of the run)
    st.mon.forEach(function (m) {
      if (m.st === 'gone' || m.st === 'flee' || m.st === 'enter' || m.bump > 0) return;
      var dm = dist(m.x, m.y, st.px, st.py);
      if (dm < (m.boss ? 34 : 28)) {
        if (m.egg) { dropEgg(m); pop(m.x, m.y - 26, 'Drop it!', '#fff'); }
        var ax = m.x - st.px, ay = m.y - st.py, al = Math.hypot(ax, ay) || 1;
        m.x = clamp(m.x + ax / al * 40, X0 + 10, X1 - 10); m.y = clamp(m.y + ay / al * 40, Y0 + 10, Y1 - 6);
        m.st = 'stun'; m.stun = m.boss ? 0.5 : 0.9; m.bump = 1.2; m.tgt = null; m.out = false; m.toHole = false;
      }
    });
    st.mon = st.mon.filter(function (m) { return m.st !== 'gone'; });
    // --- Rooster: follows Iziah; Send Rooster to chase a mongoose out. Guard Rooster sends him on his own.
    R.cd = Math.max(0, R.cd - dt); R.hop += dt * 12;
    if (st.pw.guard > 0 && R.mode === 'follow' && R.cd <= 0) send(true);
    if (R.mode === 'dash') {
      var m2 = R.tgt; R.t += dt;
      if (!m2 || m2.st === 'gone' || m2.st === 'flee' || R.t > 3) { R.mode = 'return'; R.cd = (st.pw.guard > 0 ? 0.4 : (D.rooster || 3.5) * 0.5); }
      else if (moveTo(R, m2.x, m2.y - 4, 560, dt) < 24) { chase(m2); R.mode = 'return'; R.cd = st.pw.guard > 0 ? 0.4 : (D.rooster || 3.5); }
    } else {
      var fx = st.px - st.face * 34, fy = st.py + 14, fd = dist(R.x, R.y, fx, fy);
      if (fd > 4) moveTo(R, fx, fy, R.mode === 'return' ? 420 : Math.min(fd * 4, 320), dt);
      if (R.mode === 'return' && fd < 30) { R.mode = 'follow'; if (R.cd > 1.2 && !st.said.ready) { st.said.ready = 1; st.readyCall = true; } }
      if (R.mode === 'follow' && R.cd <= 0 && st.readyCall) { st.readyCall = false; say(line('ready')); }
    }
    // pops
    for (var k = st.pops.length - 1; k >= 0; k--) { st.pops[k].life -= dt; st.pops[k].y -= 28 * dt; if (st.pops[k].life <= 0) st.pops.splice(k, 1); }
    updateButtons();
    // --- win / lose
    var bossDone = !st.boss || st.boss.gone;
    if (st.eggs >= st.target && st.rainbow >= (S.rainbowTarget || 0) && bossDone) { finish(true); return; }
    if (st.lost >= st.lostMax) { finish(false, 'The mongoose got too many eggs'); return; }
    if (st.t >= S.secs) finish(false, 'Time is up');
  }
  function lay(h, rainbow) {
    var e = { x: clamp(h.x - h.face * 10, X0 + 16, X1 - 16), y: clamp(h.y + 6, Y0 + 16, Y1 - 10), rainbow: rainbow, col: EGG_COLS[Math.floor(Math.random() * EGG_COLS.length)], t: 0, car: null };
    st.egg.push(e);
    if (rainbow) { st.laidR++; pop(h.x, h.y - 40, 'Rainbow egg!', '#f2c14e'); if (st.laidR <= 2 || Math.random() < 0.4) say(line('rainbow')); }
  }
  function finish(won, why) {
    st.over = true; stopLoop(); draw();
    var S = st.S, P = prog(), left = Math.max(0, S.secs - st.t);
    var res = { won: won, eggs: st.eggs, rainbow: st.rainbow, lost: st.lost, chased: st.chased, diff: diffId,
                score: Math.max(0, Math.round(st.eggs * 10 + st.rainbow * 40 + st.chased * 25 - st.lost * 10 + (won ? left * 5 : 0))) };
    P.rainbow += st.rainbow;   // rainbow eggs are yours to keep, win or lose
    if (won) { P.cleared[S.id] = true; P.best[S.id] = Math.max(P.best[S.id] || 0, res.score); }
    changed();
    var lines = (opts.onResult && opts.onResult(S.id, res)) || [];
    setView('result');
    var M = cfg.mamacita || {};
    $('cr-rh').textContent = won ? (S.boss ? (cfg.finalTitle || 'Dramalani is safe!') : S.name.split(' · ')[0] + ' cleared!') : (why || 'Not this time');
    var body = $('cr-rbody'); body.innerHTML = '';
    [res.eggs + ' egg' + (res.eggs === 1 ? '' : 's') + ' (' + res.rainbow + ' rainbow) · ' + res.lost + ' lost · ' + res.chased + ' mongoose chased · ' + res.score + ' points · ' + (st.D.name || '')]
      .concat(res.rainbow ? ['You keep ' + res.rainbow + ' rainbow egg' + (res.rainbow === 1 ? '' : 's') + '. You have ' + P.rainbow + ' to spend on power-ups.'] : [])
      .concat(won ? [S.boss ? (M.bossWin || '') : (M.win || '')] : [why === 'Time is up' ? (M.lateTip || 'Try a power-up, or pick Easy.') : (M.lostTip || 'Send Rooster as soon as a mongoose grabs an egg.')])
      .concat(lines).filter(Boolean)
      .forEach(function (t) { body.appendChild(el('p', null, t)); });
    announce($('cr-rh').textContent + '. ' + res.eggs + ' eggs.');
    var act = $('cr-ract'); act.innerHTML = '';
    var idx = cfg.days.indexOf(S), next = cfg.days[idx + 1];
    function btn(t, alt, f) { var b = el('button', 'cr-btn' + (alt ? ' alt' : ''), t); b.type = 'button'; b.addEventListener('click', f); act.appendChild(b); return b; }
    var first = won && next ? btn('Next: ' + next.name.split(' · ')[0], true, function () { start(next.id); }) : null;
    var again = btn(won ? 'Play again' : 'Try again', !first, function () { start(S.id); });
    btn('Power-ups and days', false, function () { showMenu(); });
    btn('Leave the chicken run', false, close);
    setTimeout(function () { (first || again).focus(); }, 30);
  }

  /* ---------- drawing ---------- */
  function drawBackground(b) {
    var keep = g; g = b;
    var sky = g.createLinearGradient(0, 0, 0, 70); sky.addColorStop(0, '#9fcfe6'); sky.addColorStop(1, '#d9ecf2'); g.fillStyle = sky; g.fillRect(0, 0, W, 70);
    g.fillStyle = '#7d9c8a'; g.beginPath(); g.moveTo(560, 70); g.quadraticCurveTo(760, 8, 960, 52); g.lineTo(960, 70); g.fill();   // Mauna Kea, far off
    g.fillStyle = '#6f9b4a'; g.fillRect(0, 62, W, H - 62);   // pasture
    var gr = g.createLinearGradient(0, Y0, 0, Y1); gr.addColorStop(0, '#78a552'); gr.addColorStop(1, '#5f8f40'); g.fillStyle = gr; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    var r = 7; function rr() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
    g.fillStyle = 'rgba(160,122,80,.55)'; for (var i = 0; i < 14; i++) { g.beginPath(); g.ellipse(X0 + 40 + rr() * (X1 - X0 - 80), Y0 + 40 + rr() * (Y1 - Y0 - 60), 30 + rr() * 50, 12 + rr() * 16, 0, 0, 6.283); g.fill(); }   // scratched dirt
    g.strokeStyle = 'rgba(40,70,30,.35)'; g.lineWidth = 2; for (var k = 0; k < 220; k++) { var x = X0 + rr() * (X1 - X0), y = Y0 + rr() * (Y1 - Y0); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 6); g.stroke(); }
    // ti plants and a banana patch outside the fence
    [[18, 160], [14, 330], [940, 300], [946, 470], [60, 92], [900, 96]].forEach(function (p) { for (var j = 0; j < 6; j++) { g.fillStyle = j % 2 ? '#2f6b3a' : '#3f8a46'; g.save(); g.translate(p[0], p[1]); g.rotate(-1.2 + j * 0.45); g.beginPath(); g.ellipse(0, -14, 5, 16, 0, 0, 6.283); g.fill(); g.restore(); } });
    // the coop, at the back of the run
    var cx = 470, cy = 58; g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(cx - 74, Y0 - 4, 160, 14);
    g.fillStyle = '#b3262b'; g.fillRect(cx - 70, cy + 10, 140, Y0 - cy - 6);
    g.fillStyle = '#9aa3a8'; g.beginPath(); g.moveTo(cx - 86, cy + 14); g.lineTo(cx, cy - 18); g.lineTo(cx + 86, cy + 14); g.closePath(); g.fill();   // tin roof
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (var t = -70; t <= 70; t += 14) { g.beginPath(); g.moveTo(cx + t * 1.1, cy + 13); g.lineTo(cx + t * 0.2, cy - 15); g.stroke(); }
    g.fillStyle = '#3d2a1c'; g.fillRect(cx - 18, cy + 34, 36, Y0 - cy - 30);   // door
    g.fillStyle = '#d4af37'; g.fillRect(cx - 52, cy + 20, 26, 18); g.fillRect(cx + 26, cy + 20, 26, 18);   // nest-box windows
    g.fillStyle = '#f6efdc'; g.font = 'bold 13px Georgia'; g.textAlign = 'center'; g.fillText('DRAMALANI', cx, cy + 16);
    g.fillStyle = '#8a6a45'; g.save(); g.translate(cx, Y0 + 4); g.fillRect(-12, 0, 24, 26); g.restore();   // ramp
    // feeder and waterer
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(300, 330, 30, 10, 0, 0, 6.283); g.ellipse(660, 300, 24, 9, 0, 0, 6.283); g.fill();
    g.fillStyle = '#c9c2b3'; g.fillRect(278, 306, 44, 22); g.fillStyle = '#d4af37'; g.fillRect(282, 300, 36, 8);
    g.fillStyle = '#1f6f8b'; g.beginPath(); g.ellipse(660, 292, 20, 9, 0, 0, 6.283); g.fill(); g.fillStyle = '#7fc4ea'; g.beginPath(); g.ellipse(660, 290, 14, 5, 0, 0, 6.283); g.fill();
    // the fence: posts and wire
    g.strokeStyle = 'rgba(220,224,226,.85)'; g.lineWidth = 1;
    for (var w = 0; w < 3; w++) { var o = w * 5; g.strokeRect(X0 - o + 2, Y0 - 6 - o, X1 - X0 + o * 2 - 4, Y1 - Y0 + 8 + o * 2); }
    g.fillStyle = '#7a5a3a';
    for (var fx = X0; fx <= X1; fx += 40) { g.fillRect(fx - 3, Y0 - 16, 6, 18); g.fillRect(fx - 3, Y1 - 6, 6, 14); }
    for (var fy = Y0; fy <= Y1; fy += 40) { g.fillRect(X0 - 4, fy - 12, 7, 16); g.fillRect(X1 - 3, fy - 12, 7, 16); }
    g = keep;
  }
  function drawEgg(x, y, e, s) {
    s = s || 1; g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(0, 9, 9, 3, 0, 0, 6.283); g.fill();
    g.beginPath(); g.ellipse(0, 0, 8, 11, 0, 0, 6.283);
    if (e.rainbow) {
      g.save(); g.clip(); RAINBOW.forEach(function (c, i) { g.fillStyle = c; g.fillRect(-9, -12 + i * 4, 18, 4.2); }); g.restore();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, 0, 8, 11, 0, 0, 6.283); g.stroke();
      var tw = Math.sin((e.t || 0) * 6) * 0.5 + 0.5; g.fillStyle = 'rgba(255,255,255,' + (0.4 + tw * 0.6) + ')'; g.beginPath(); g.arc(-3, -5, 2 + tw * 1.5, 0, 6.283); g.fill();
    } else { g.fillStyle = e.col; g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(-3, -4, 2.5, 4, -0.3, 0, 6.283); g.fill(); }
    g.restore();
  }
  function drawHen(x, y, face, col, mama, peck, bob, s) {
    s = (s || 1) * (mama ? 1.25 : 1); g.save(); g.translate(x, y); g.scale(face * s, s);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 2, 15, 5, 0, 0, 6.283); g.fill();
    g.strokeStyle = '#e08a2a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-3, 0); g.lineTo(-3, -8); g.moveTo(4, 0); g.lineTo(4, -8); g.stroke();
    var by = -16 + Math.sin(bob || 0) * 0.8;
    g.fillStyle = mama ? '#7a3a14' : col; g.beginPath(); g.ellipse(-14, by - 6, 6, 9, -0.6, 0, 6.283); g.fill();   // tail
    g.fillStyle = col; g.beginPath(); g.ellipse(0, by, 15, 10, 0, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(-2, by + 1, 8, 5, 0.2, 0, 6.283); g.fill();   // wing
    var hx = 11, hy = by - 9 + (peck > 0 ? 9 : 0);
    g.fillStyle = col; g.beginPath(); g.arc(hx, hy, 6.5, 0, 6.283); g.fill();
    g.fillStyle = '#d2232a'; g.beginPath(); g.arc(hx - 1, hy - 7, 2.6, 0, 6.283); g.arc(hx + 2.5, hy - 7.5, 2.4, 0, 6.283); g.fill(); g.beginPath(); g.arc(hx + 3, hy + 5, 2, 0, 6.283); g.fill();
    g.fillStyle = '#f2c14e'; g.beginPath(); g.moveTo(hx + 5, hy - 2); g.lineTo(hx + 11, hy); g.lineTo(hx + 5, hy + 2); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(hx + 2, hy - 1.5, 1.2, 0, 6.283); g.fill();
    if (mama) {   // Mamacita: golden feathers and a hibiscus behind her comb
      g.fillStyle = '#d4af37'; g.beginPath(); g.ellipse(4, by - 6, 7, 4, 0.4, 0, 6.283); g.fill();
      g.save(); g.translate(hx - 6, hy - 6); for (var p = 0; p < 5; p++) { g.fillStyle = '#e8456b'; g.beginPath(); g.ellipse(Math.cos(p * 1.257) * 3.6, Math.sin(p * 1.257) * 3.6, 3.2, 2.2, p * 1.257, 0, 6.283); g.fill(); }
      g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(0, 0, 1.6, 0, 6.283); g.fill(); g.restore();
    }
    g.restore();
  }
  function drawRooster(x, y, s, face) {
    g.save(); g.translate(x, y); g.scale(s * (face || 1), s);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 2, 16, 5, 0, 0, 6.283); g.fill();
    g.strokeStyle = '#e08a2a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-3, 0); g.lineTo(-3, -9); g.moveTo(4, 0); g.lineTo(4, -9); g.stroke();
    (opts.rainbowTail ? [['#7a3fb3', -1.25], ['#2f6b3a', -1.0], ['#d4af37', -0.75], ['#b3262b', -0.5], ['#1f6fd1', -0.25]] : [['#2f6b3a', -1.0], ['#d4af37', -0.75], ['#b3262b', -0.5]])
      .forEach(function (f) { g.fillStyle = f[0]; g.beginPath(); g.ellipse(-14, -26, 6, 16, f[1], 0, 6.283); g.fill(); });   // the final win adds blue and violet: a rainbow tail
    g.fillStyle = '#8a2b1a'; g.beginPath(); g.ellipse(0, -18, 14, 11, 0, 0, 6.283); g.fill();
    g.fillStyle = '#d4af37'; g.beginPath(); g.ellipse(8, -28, 7, 8, 0, 0, 6.283); g.fill();
    g.fillStyle = '#8a2b1a'; g.beginPath(); g.arc(11, -37, 6, 0, 6.283); g.fill();
    g.fillStyle = '#d2232a'; g.beginPath(); g.arc(9, -44, 3, 0, 6.283); g.arc(13, -45, 3, 0, 6.283); g.fill(); g.beginPath(); g.arc(15, -32, 2.5, 0, 6.283); g.fill();
    g.fillStyle = '#f2c14e'; g.beginPath(); g.moveTo(16, -38); g.lineTo(23, -36); g.lineTo(16, -34); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(13, -39, 1.3, 0, 6.283); g.fill();
    g.restore();
  }
  function drawMongoose(m) {
    var s = m.boss ? 1.5 : 1, legs = Math.sin(m.run) * 3;
    g.save(); g.translate(m.x, m.y); g.scale(m.face * s, s);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(0, 2, 22, 5, 0, 0, 6.283); g.fill();
    var fur = m.boss ? '#5d4a38' : '#86705a';
    g.strokeStyle = fur; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14, -7); g.quadraticCurveTo(-26, -6, -32, -1 + Math.sin(m.run * 0.5) * 2); g.stroke();   // tail
    g.lineWidth = 3; g.strokeStyle = '#4a3a2c'; g.beginPath(); g.moveTo(-9, -4); g.lineTo(-9 + legs, 1); g.moveTo(8, -4); g.lineTo(8 - legs, 1); g.stroke();
    g.fillStyle = fur; g.beginPath(); g.ellipse(0, -8, 16, 6.5, 0, 0, 6.283); g.fill();
    g.beginPath(); g.ellipse(17, -10, 7, 5, 0.2, 0, 6.283); g.fill();
    g.fillStyle = '#3a2c20'; g.beginPath(); g.arc(23, -9, 1.6, 0, 6.283); g.fill(); g.beginPath(); g.arc(14, -15, 2.2, 0, 6.283); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(19, -11, 1.2, 0, 6.283); g.fill();
    g.lineCap = 'butt'; g.restore();
    if (m.st === 'stun') { g.fillStyle = '#fff'; g.font = 'bold 14px system-ui'; g.textAlign = 'center'; g.fillText('?!', m.x, m.y - 22 * s); }
    if (m.boss && st.boss) { for (var i = 0; i < st.boss.hp0; i++) { g.fillStyle = i < st.boss.hp ? '#d2232a' : 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(m.x - (st.boss.hp0 - 1) * 7 + i * 14, m.y - 34, 5, 0, 6.283); g.fill(); } }
  }
  function drawIziah(x, y, face, walk, moving) {
    var lg = moving ? Math.sin(walk) * 5 : 0;
    g.save(); g.translate(x, y); g.scale(face, 1);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(0, 2, 16, 5, 0, 0, 6.283); g.fill();
    g.strokeStyle = '#2b2b30'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-4, -20); g.lineTo(-4 + lg, 0); g.moveTo(4, -20); g.lineTo(4 - lg, 0); g.stroke();
    g.fillStyle = opts.shirt || '#294d2e'; g.fillRect(-10, -46, 20, 28);
    g.strokeStyle = '#8b5a34'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(-9, -40); g.lineTo(-13 - lg * 0.6, -24); g.moveTo(9, -40); g.lineTo(13 + lg * 0.6, -24); g.stroke();
    g.fillStyle = '#8b5a34'; g.beginPath(); g.arc(0, -55, 9, 0, 6.283); g.fill();
    g.fillStyle = '#1d1410'; g.beginPath(); g.arc(-1, -59, 8.5, Math.PI * 0.95, Math.PI * 2.1); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(4, -55, 1.3, 0, 6.283); g.fill();
    g.lineCap = 'butt'; g.restore();
  }
  function draw() {
    var S = st.S, R = st.R;
    g.drawImage(bgC, 0, 0);
    st.holes.forEach(function (h) {   // dug-out holes under the fence
      g.fillStyle = '#3a2a1c'; g.beginPath(); g.ellipse(h.x, h.y, h.side === 'left' || h.side === 'right' ? 10 : 18, h.side === 'left' || h.side === 'right' ? 18 : 9, 0, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(160,122,80,.8)'; g.beginPath(); g.ellipse(h.inX + (h.x - h.inX) * 0.4, h.inY + (h.y - h.inY) * 0.4, 9, 5, 0, 0, 6.283); g.fill();
    });
    if (st.pw.feed > 0) { g.fillStyle = 'rgba(242,193,78,.8)'; for (var f = 0; f < 40; f++) { g.fillRect(300 + Math.sin(f * 7.1) * 200, 320 + Math.cos(f * 3.3) * 120, 3, 3); } }
    if (st.pw.basket > 0) { g.strokeStyle = 'rgba(242,193,78,.6)'; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.arc(st.px, st.py - 10, 170, 0, 6.283); g.stroke(); g.setLineDash([]); }
    if (st.tx != null) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.beginPath(); g.ellipse(st.tx, st.ty, 12, 5, 0, 0, 6.283); g.stroke(); }
    st.egg.forEach(function (e) { if (!e.car) drawEgg(e.x, e.y, e); });
    var list = [];
    st.hens.forEach(function (h) { list.push({ y: h.y, f: function () { drawHen(h.x, h.y, h.face, h.col, h.mama, h.peck, h.bob); if (h.mama) { g.fillStyle = '#f6efdc'; g.font = '600 12px system-ui'; g.textAlign = 'center'; g.fillText('Mamacita', h.x, h.y - 44); } } }); });
    st.mon.forEach(function (m) { list.push({ y: m.y, f: function () { drawMongoose(m); if (m.egg) drawEgg(m.egg.x, m.egg.y - 6, m.egg, 0.9); } }); });
    list.push({ y: R.y, f: function () {
      var hop = R.mode === 'follow' ? Math.abs(Math.sin(R.hop)) * 2 : 0;
      drawRooster(R.x, R.y - hop, 0.8, R.face);
      if (R.cd > 0 && R.mode === 'follow') { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(R.x, R.y - 50, 7, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - R.cd / Math.max(0.5, st.D.rooster || 3.5))); g.stroke(); }
      if (st.pw.guard > 0) { g.strokeStyle = '#f2c14e'; g.lineWidth = 2; g.beginPath(); g.arc(R.x, R.y - 14, 26, 0, 6.283); g.stroke(); }
    } });
    list.push({ y: st.py, f: function () { var mv = keys.l || keys.r || keys.u || keys.d || st.tx != null; drawIziah(st.px, st.py, st.face, st.walk, mv); } });
    list.sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { o.f(); });
    if (st.crowT > 0) { var k = 1 - st.crowT / 1.2; g.strokeStyle = 'rgba(242,193,78,' + (1 - k) + ')'; g.lineWidth = 6; g.beginPath(); g.arc(R.x, R.y - 20, 30 + k * 420, 0, 6.283); g.stroke(); }
    st.pops.forEach(function (p) { g.globalAlpha = clamp(p.life / 0.5, 0, 1); g.fillStyle = p.col; g.font = 'bold 18px system-ui'; g.textAlign = 'center'; g.fillText(p.t, p.x, p.y); g.globalAlpha = 1; });
    // HUD
    g.fillStyle = 'rgba(20,35,58,.86)'; g.fillRect(0, 0, W, 44);
    g.font = '600 18px system-ui'; g.textAlign = 'left'; g.fillStyle = '#f6efdc';
    g.fillText('Eggs ' + st.eggs + '/' + st.target, 14, 28);
    drawEgg(150, 22, { rainbow: true, t: st.t }, 1); g.fillStyle = '#f2c14e'; g.fillText(st.rainbow + (S.rainbowTarget ? '/' + S.rainbowTarget : ''), 164, 28);
    g.fillStyle = st.lost >= st.lostMax - 1 ? '#ff9d8a' : '#f6efdc'; g.fillText('Lost ' + st.lost + '/' + st.lostMax, 232, 28);
    if (st.boss) { g.fillStyle = '#f6efdc'; g.fillText(st.boss.name, 380, 28); for (var i = 0; i < st.boss.hp0; i++) { g.fillStyle = i < st.boss.hp ? '#d2232a' : 'rgba(246,239,220,.3)'; g.beginPath(); g.arc(530 + i * 18, 22, 6, 0, 6.283); g.fill(); } }
    var act = Object.keys(st.pw).filter(function (k2) { return st.pw[k2] > 0; });
    if (act.length) { var U = pu(act[0]); g.fillStyle = '#f2c14e'; g.textAlign = 'right'; g.fillText((U ? U.name : act[0]) + ' ' + Math.ceil(st.pw[act[0]]) + ' s', 840, 28); }
    g.textAlign = 'right'; g.fillStyle = '#f6efdc'; var left = Math.max(0, Math.ceil(S.secs - st.t)); g.fillText(Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2), W - 14, 28);
    if (st.msgT > 0) { g.fillStyle = '#ffffff'; g.font = 'bold 30px Georgia'; g.textAlign = 'center'; g.fillText(st.msg, W / 2, 96); }
    if (st.callT > 0 && st.call) {
      g.font = '600 17px system-ui'; var tw = Math.min(W - 28, g.measureText(st.call).width + 80); g.fillStyle = 'rgba(20,35,58,.9)';
      g.fillRect(14, H - 58, tw, 44); drawRooster(40, H - 22, 0.62, 1); g.fillStyle = '#f6efdc'; g.textAlign = 'left'; g.fillText(st.call, 64, H - 30);
    }
  }

  /* ---------- loop ---------- */
  function frame(now) {
    raf = 0; if (view !== 'play' || !st || st.over) return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!st.paused) { step(dt); if (st.over) return; }
    draw(); raf = requestAnimationFrame(frame);
  }
  function startLoop() { stopLoop(); last = performance.now(); draw(); raf = requestAnimationFrame(frame); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  /* ---------- API ---------- */
  function isOpen() { return !!root && root.style.display === 'flex'; }
  function open(o) {
    opts = o || {}; cfg = opts.cfg || DEFAULT; build();
    var P = prog();
    diffId = cfg.difficulty[P.diff] ? P.diff : (cfg.difficulty.normal ? 'normal' : Object.keys(cfg.difficulty)[0]);
    if (!P.gift && cfg.gift && pu(cfg.gift)) { P.gift = true; P.items[cfg.gift]++; if (!P.bring) P.bring = cfg.gift; opts._gift = true; changed(); }
    root.style.display = 'flex'; showMenu();
  }
  function close() { stopLoop(); st = null; if (root) { root.style.display = 'none'; root.classList.remove('playing'); } view = 'menu'; if (opts.onClose) opts.onClose(); }
  window.ChickenRun = {
    open: open, close: close, isOpen: isOpen, isPlaying: function () { return isOpen() && view === 'play' && !!st && !st.paused; },
    _debug: { state: function () { return st; }, view: function () { return view; }, start: start, send: send, usePower: usePower, keys: keys, ptr: ptr,
              step: function (dt) { if (st && !st.over) step(dt); }, setDiff: function (d) { diffId = d; }, draw: function () { if (st) draw(); }, holes: HOLES, bounds: [X0, Y0, X1, Y1] }
  };
})();
