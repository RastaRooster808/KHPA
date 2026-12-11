/* Honoliʻi Surf: the surf game at Honoliʻi (self-contained module, Canvas 2D, no libraries).
 * Opened from Honoliʻi in the Puna game once Chapter 2 has begun and the manō have moved on.
 *
 *   HonoliiSurf.open({ cfg, progress: { cleared: {}, best: {}, diff: 'normal' }, extraBoards: 0, rooster: true, shirt: '#294d2e',
 *                      onResult: function (setId, result) { return ['reward line', ...]; }, onClose: function () {} })
 *   HonoliiSurf.isOpen(), HonoliiSurf.isPlaying(), HonoliiSurf.close()
 *   result = { won, score, coins, wipeouts, diff }
 *
 * How it plays: you ride along a breaking wave. Up and Down move you on the wave face. Speed comes from the pocket
 * (the middle of the face) and from pumping up and down; the whitewater behind you catches you if you sit on the flats.
 * Stay off the lip too long and it pitches you. Rocks, albizia driftwood, drop-ins and pitching lip sections come at you;
 * coins are bonus. Trick (Space) near the lip launches an air.
 * The final is a heat against a rival (set.rival, e.g. Sushi): a fixed time, and you win if your score beats theirs at the
 * buzzer. Wipeouts in the final cost points instead of boards, so the heat always runs to the end.
 */
(function () {
  'use strict';
  var W = 960, H = 540, SX = 330, PXM = 15, LIP_Y = 150, BOT_Y = 470, AIR = 0.9;
  var DEFAULT = {
    title: 'Honoliʻi Surf', sub: '',
    sets: [{ id: 's1', name: 'Set 1', secs: 40, foam: 6.6, base: 8.5, density: 0.5, kinds: ['coin', 'rock', 'log'], reward: 15 }],
    difficulty: { normal: { name: 'Normal', speed: 1, density: 1, lipTime: 0.7, boards: 3 } }, bossWin: ''
  };
  var root = null, cv = null, g = null, opts = {}, cfg = DEFAULT, view = 'menu', st = null, raf = 0, last = 0;
  var keys = { up: false, down: false }, held = { up: false, down: false }, pointerZone = 0, selSet = null, diffId = 'normal';
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* ---------- markup + styles (scoped to #hs) ---------- */
  var CSS = '' +
    '#hs{position:fixed;inset:0;z-index:20;display:none;align-items:center;justify-content:center;padding:12px;overflow:auto;background:rgba(10,18,32,.95);color:#f6efdc;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;touch-action:none;-webkit-user-select:none;user-select:none}' +
    '#hs .hs-box{width:100%;max-width:980px;text-align:center}' +
    '#hs h2{font-family:Georgia,serif;color:#d4af37;margin:0 0 4px;font-size:28px}' +
    '#hs .hs-sub{margin:0 0 10px;opacity:.85}' +
    '#hs .hs-note{font-size:14px;opacity:.85;margin:6px auto 12px;max-width:640px;line-height:1.45}' +
    '#hs .hs-btn{min-height:48px;min-width:48px;padding:0 18px;border-radius:10px;border:2px solid #d4af37;background:#14233a;color:#f6efdc;font:600 16px system-ui,sans-serif;cursor:pointer}' +
    '#hs .hs-btn.alt{background:#d4af37;color:#14233a}' +
    '#hs .hs-btn:disabled{opacity:.45;cursor:default}' +
    '#hs .hs-btn:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '#hs .hs-sets{display:grid;gap:8px;max-width:640px;margin:0 auto 12px}' +
    '#hs .hs-set{display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;background:rgba(20,35,58,.9);border:1px solid rgba(212,175,55,.5);border-radius:10px;padding:8px 10px}' +
    '#hs .hs-set small{display:block;opacity:.8}' +
    '#hs .hs-diff{display:flex;gap:6px;justify-content:center;margin:0 0 10px;flex-wrap:wrap}' +
    '#hs .hs-diff .hs-btn[aria-pressed="true"]{background:#d4af37;color:#14233a}' +
    '#hs .hs-actions{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px}' +
    '#hs canvas{display:block;margin:0 auto;width:min(960px,calc(100vw - 24px),calc((100vh - 210px) * 1.7778));height:auto;aspect-ratio:16/9;border-radius:12px;background:#2a7fb0;touch-action:none}' +
    '#hs .hs-ctl{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:10px auto 0;width:min(960px,calc(100vw - 24px),max(560px,calc((100vh - 210px) * 1.7778)))}' +
    '#hs .hs-ctl .grp{display:flex;gap:12px}' +
    /* v2.2: big thumb buttons. Up and Down on the left, Trick on the right, Pause small in the middle */
    '#hs .hs-ctl .hs-btn{min-height:96px;min-width:128px;font-size:24px;font-weight:800;border-radius:20px;border-width:3px;touch-action:none;-webkit-user-select:none;user-select:none}' +
    '#hs .hs-ctl #hs-trick{min-width:168px}' +
    '#hs .hs-ctl #hs-pause{min-height:56px;min-width:88px;font-size:17px;border-radius:12px}' +
    '#hs .hs-ctl .hs-btn.on{background:#d4af37;color:#14233a}' +
    '#hs .hs-pause{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(10,18,32,.8);border-radius:12px}' +
    '#hs .hs-pause[hidden],#hs [hidden]{display:none}' +   /* the pause panel must stay hidden while you surf */
    '#hs .hs-stage{position:relative;display:inline-block}' +
    '#hs .hs-tk{position:absolute;inset:0;z-index:0;pointer-events:none}#hs .hs-tk .tk-area,#hs .hs-tk .tk-btn{pointer-events:auto}' +
    '#hs.tk-on .hs-ctl .grp,#hs.tk-on #hs-trick{display:none}' +
    '#hs .hs-live{position:absolute;left:-9999px}' +
    '#hs .hs-res p{margin:4px 0}' +
    '@media (max-height:500px){#hs h2{font-size:22px}#hs .hs-ctl .hs-btn{min-height:72px;min-width:96px;font-size:19px}#hs .hs-ctl #hs-trick{min-width:120px}#hs canvas,#hs .hs-ctl{width:min(960px,calc(100vw - 24px),calc((100vh - 150px) * 1.7778))}}' +
    '@media (max-width:560px){#hs .hs-ctl .hs-btn{min-width:84px;font-size:19px}#hs .hs-ctl #hs-trick{min-width:104px}#hs .hs-ctl #hs-pause{min-width:64px}}';

  function build() {
    if (root) return;
    var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    root = el('div'); root.id = 'hs'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'hs-h');
    root.innerHTML = '<div class="hs-box">' +
      '<div id="hs-menu"><h2 id="hs-h">Honoliʻi Surf</h2><p class="hs-sub" id="hs-sub"></p>' +
      '<div class="hs-diff" id="hs-diff" role="group" aria-label="Difficulty"></div>' +
      '<div class="hs-sets" id="hs-sets"></div>' +
      '<p class="hs-note" id="hs-how">Up and Down move you on the wave face (W/S or the arrow keys, or the buttons). Ride the middle of the face, the pocket, for speed. ' +
      'Sit on the flats and the whitewater catches you; hang on the lip too long and it pitches you. Dodge rocks, driftwood and drop-ins. ' +
      'Trick (Space) near the lip launches an air. Land it and 3 seconds come off the clock (not in the final heat, where the clock is the same for both surfers).</p>' +
      '<div class="hs-actions"><button class="hs-btn" id="hs-close" type="button">Leave the beach</button></div></div>' +
      '<div id="hs-play" hidden><div class="hs-stage"><canvas id="hs-cv" width="' + W + '" height="' + H + '" role="img" aria-label="Surfing at Honoliʻi"></canvas>' +
      '<div class="hs-pause" id="hs-pausebox" hidden><div><h2>Paused</h2><div class="hs-actions"><button class="hs-btn alt" id="hs-resume" type="button">Keep surfing</button>' +
      '<button class="hs-btn" id="hs-quit" type="button">Back to the sets</button></div></div></div></div>' +
      '<div class="hs-ctl"><div class="grp"><button class="hs-btn" id="hs-up" type="button" aria-label="Up the wave">▲ Up</button><button class="hs-btn" id="hs-down" type="button" aria-label="Down the wave">▼ Down</button></div>' +
      '<button class="hs-btn" id="hs-pause" type="button">Pause</button>' +
      '<button class="hs-btn alt" id="hs-trick" type="button">Trick</button></div><p class="hs-live" id="hs-live" aria-live="polite"></p></div>' +
      '<div id="hs-result" class="hs-res" hidden><h2 id="hs-rh"></h2><div id="hs-rbody"></div><div class="hs-actions" id="hs-ract"></div></div>' +
      '</div>';
    document.body.appendChild(root);
    cv = $('hs-cv'); g = cv.getContext('2d');
    $('hs-close').addEventListener('click', close);
    $('hs-resume').addEventListener('click', resume);
    $('hs-quit').addEventListener('click', function () { stopLoop(); showMenu(); });
    $('hs-pause').addEventListener('click', pause);
    hold($('hs-up'), 'up'); hold($('hs-down'), 'down');
    $('hs-trick').addEventListener('pointerdown', function (e) { e.preventDefault(); trick(); });
    $('hs-trick').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); trick(); } });
    var tk = tkMount('.hs-stage', 'hs-pausebox');   // v4.6 touch: the thumbstick moves you up and down the wave; a round Trick button
    if (tk) { tk.TK.stick(tk.w, { area: { x0: 0, x1: 0.42, y0: 0.2, y1: 1 }, size: 140, label: 'Up and down the wave', hint: '▲ up · ▼ down', onMove: function (x, y) { held.up = y > 0.3; held.down = y < -0.3; } });
      tk.TK.button(tk.w, { label: 'Trick', aria: 'Trick', size: 100, right: 18, bottom: 18, onDown: function () { trick(); } }); }
    // Touch the top or bottom half of the wave to move up or down
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); var r = cv.getBoundingClientRect(); pointerZone = (e.clientY - r.top) / r.height < 0.5 ? -1 : 1; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
    cv.addEventListener('pointermove', function (e) { if (!pointerZone) return; var r = cv.getBoundingClientRect(); pointerZone = (e.clientY - r.top) / r.height < 0.5 ? -1 : 1; });
    ['pointerup', 'pointercancel'].forEach(function (t) { cv.addEventListener(t, function () { pointerZone = 0; }); });
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKeyUp, true);
    document.addEventListener('visibilitychange', function () { if (document.hidden && view === 'play' && st && !st.paused) pause(); });
    window.addEventListener('blur', function () { keys.up = keys.down = false; });
  }
function tkMount(stageSel, pauseId) {   // v4.6: the TouchKit layer over the picture (touch devices only), under the pause box
    var TK = window.TouchKit; if (!TK || !TK.isTouch()) return null; var stage = root.querySelector(stageSel), pb = $(pauseId), w = document.createElement('div'); w.className = stageSel.slice(1).replace('-stage', '-tk');
    if (pb && pb.parentNode === stage) stage.insertBefore(w, pb); else stage.appendChild(w); root.classList.add('tk-on'); return { TK: TK, w: w };
  }
  function hold(b, k) {
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); held[k] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) {} });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { b.addEventListener(t, function () { held[k] = false; b.classList.remove('on'); }); });
  }
  function onKey(e) {
    if (!isOpen()) return;
    var c = e.code;
    if (view === 'play') {
      if (c === 'ArrowUp' || c === 'KeyW') { keys.up = true; e.preventDefault(); }
      else if (c === 'ArrowDown' || c === 'KeyS') { keys.down = true; e.preventDefault(); }
      else if (c === 'Space') { e.preventDefault(); if (!e.repeat) trick(); }
      else if (c === 'Escape' || c === 'KeyP') { e.preventDefault(); if (st && st.paused) resume(); else pause(); }
      e.stopPropagation();
    } else if (c === 'Escape') { e.preventDefault(); e.stopPropagation(); if (view === 'result') showMenu(); else close(); }
    else e.stopPropagation();
  }
  function onKeyUp(e) {
    if (!isOpen()) return;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
    e.stopPropagation();
  }

  /* ---------- views ---------- */
  function setView(v) { view = v; $('hs-menu').hidden = v !== 'menu'; $('hs-play').hidden = v !== 'play'; $('hs-result').hidden = v !== 'result'; }
  function prog() { opts.progress = opts.progress || {}; opts.progress.cleared = opts.progress.cleared || {}; opts.progress.best = opts.progress.best || {}; return opts.progress; }
  function unlocked(i) { return i === 0 || !!prog().cleared[cfg.sets[i - 1].id]; }
  function showMenu() {
    setView('menu');
    $('hs-h').textContent = cfg.title || 'Honoliʻi Surf'; $('hs-sub').textContent = cfg.sub || '';
    var dz = $('hs-diff'); dz.innerHTML = '';
    Object.keys(cfg.difficulty).forEach(function (id) {
      var D = cfg.difficulty[id], b = el('button', 'hs-btn', D.name); b.type = 'button'; b.setAttribute('aria-pressed', id === diffId ? 'true' : 'false'); b.setAttribute('data-diff', id);
      b.addEventListener('click', function () { diffId = id; prog().diff = id; showMenu(); var f = document.querySelector('#hs-diff [data-diff="' + id + '"]'); if (f) f.focus(); });
      dz.appendChild(b);
    });
    var list = $('hs-sets'); list.innerHTML = '';
    cfg.sets.forEach(function (S, i) {
      var row = el('div', 'hs-set'), info = el('div'), nm = el('b', null, S.name), sm = el('small');
      var P = prog(), ok = unlocked(i);
      sm.textContent = !ok ? 'Clear ' + cfg.sets[i - 1].name.split(' · ')[0] + ' first' : P.cleared[S.id] ? 'Cleared · best ' + (P.best[S.id] || 0) + ' points' : (S.rival ? 'Final heat vs ' + S.rival.name + ' · first win +' + S.reward + ' KC' : 'First clear +' + S.reward + ' KC');
      info.appendChild(nm); info.appendChild(sm); row.appendChild(info);
      var b = el('button', 'hs-btn' + (ok && !P.cleared[S.id] ? ' alt' : ''), ok ? (P.cleared[S.id] ? 'Ride again' : 'Paddle out') : 'Locked');
      b.type = 'button'; b.disabled = !ok; b.setAttribute('data-set', S.id); b.addEventListener('click', function () { start(S.id); });
      row.appendChild(b); list.appendChild(row);
    });
    setTimeout(function () { var f = document.querySelector('#hs-sets .hs-btn.alt') || document.querySelector('#hs-sets .hs-btn:not([disabled])'); if (f) f.focus(); }, 30);
  }
  function setById(id) { for (var i = 0; i < cfg.sets.length; i++) if (cfg.sets[i].id === id) return cfg.sets[i]; return cfg.sets[0]; }
  function start(id) {
    var S = setById(id), D = cfg.difficulty[diffId] || cfg.difficulty.normal; selSet = id;
    st = { set: S, D: D, t: 0, y: 0.45, vy: 0, v: S.base * D.speed, D0: 10, gap: 10, boards: (D.boards || 3) + (opts.extraBoards || 0), coins: 0, score: 0,
           air: 0, inv: 1.2, lip: 0, obs: [], spawnT: 1.4, coinT: 0.6, power: S.power || 0, pump: 0, lastDir: 0, wipeouts: 0, tricks: 0,
           msg: S.name, msgT: 2.2, call: '', callT: 0, paused: false, over: false, foamPh: 0, wob: 0 };
    st.boards0 = st.boards;
    if (S.rival) {   // the rival's rides: points come in while they are up and riding; the total lands on their target
      var R = S.rival, tgt = (R.score && (R.score[diffId] || R.score.normal)) || 800, n = 6, w = [], sw = 0, span = (S.secs - 6) / n;
      for (var k = 0; k < n; k++) { w.push(0.7 + Math.random() * 0.6); sw += w[k]; }
      st.rival = { name: R.name || 'Sushi', target: Math.round(tgt * (0.94 + Math.random() * 0.12)), rides: [], called: {} };
      for (var j = 0; j < n; j++) { var s0 = 2 + j * span + Math.random() * span * 0.3; st.rival.rides.push({ s: s0, e: s0 + span * 0.55, pts: st.rival.target * w[j] / sw }); }
    }
    keys.up = keys.down = held.up = held.down = false; pointerZone = 0;
    setView('play'); $('hs-pausebox').hidden = true; announce(S.name + '. ' + st.boards + ' boards.');
    if (opts.rooster) say(S.rival ? 'Final heat! Beat ' + st.rival.name + '\'s score: ride the pocket for double points, land airs, grab coins.' : 'Stay in the pocket, the middle of the wave. I will call out what is coming.');
    startLoop();
  }
  function announce(t) { var l = $('hs-live'); if (l) l.textContent = t; }
  function say(t) { if (!st) return; st.call = t; st.callT = 3; }
  function pause() { if (!st || st.over) return; st.paused = true; $('hs-pausebox').hidden = false; setTimeout(function () { $('hs-resume').focus(); }, 20); }
  function resume() { if (!st) return; st.paused = false; $('hs-pausebox').hidden = true; last = performance.now(); }

  /* ---------- game ---------- */
  function lipAt(x) { return LIP_Y + Math.max(0, x - SX - 140) * 0.12 + Math.sin(x * 0.02 + (st ? st.foamPh : 0)) * 3; }
  function faceY(x, y) { var l = lipAt(x); return l + y * (BOT_Y - l); }
  var KIND = {
    rock:   function () { return { k: 'rock', y: 0.82 + Math.random() * 0.12, h: 0.13, len: 1.4, rel: 1 }; },
    log:    function () { return { k: 'log', y: 0.45 + Math.random() * 0.4, h: 0.1, len: 3.2, rel: 1 }; },
    dropin: function () { return { k: 'dropin', y: 0.25 + Math.random() * 0.35, h: 0.13, len: 1.8, rel: 1 }; },
    lip:    function () { return { k: 'lip', y: 0.16, h: 0.18, len: 12, rel: 1 }; }
  };
  var CALL = { rock: 'Rock below! Stay up the face.', log: 'Driftwood! Go over it or under it.', dropin: 'Drop-in! Go around him.', lip: 'The lip is throwing! Get low!' };
  function spawn() {
    var kinds = st.set.kinds.filter(function (k) { return k !== 'coin' && KIND[k]; }); if (!kinds.length) return;
    var o = KIND[kinds[Math.floor(Math.random() * kinds.length)]](), lastEnd = -99, lastLip = false;
    st.obs.forEach(function (q) { if (q.k !== 'coin' && q.x + q.len / 2 > lastEnd) { lastEnd = q.x + q.len / 2; lastLip = q.k === 'lip'; } });
    // One hazard at a time: leave a clear stretch after the previous one, so there is always a line through
    o.x = Math.max(48 + o.len / 2, lastEnd + (o.k === 'lip' || lastLip ? 10 : 7) + o.len / 2); o.called = false; st.obs.push(o);
  }
  function spawnCoin() { st.obs.push({ k: 'coin', y: 0.12 + Math.random() * 0.7, h: 0.1, len: 0.8, rel: 1, x: 48 }); }
  function trick() {
    if (!st || st.paused || st.over) return;
    if (st.air > 0) return;
    if (st.trickCd > 0) { st.msg = 'Catch your breath'; st.msgT = 0.8; return; }
    if (st.y > 0.24) { st.msg = 'Get up near the lip to launch'; st.msgT = 1.2; return; }
    st.air = AIR; st.trickCd = 3; st.tricks++; var pts = 50 * (st.gap < 7 ? 2 : 1); st.score += pts; st.msg = 'Air! +' + pts; st.msgT = 1.2;
    if (st.set.boss) st.power = Math.max(0, st.power - 6);   // boss: each air wears the Nalu Nui down a little
  }
  // v3.0.1: a landed air takes cfg.trickSecs (3) off the clock in the regular sets, where you ride until the time is up.
  // Not in the final heat or against the Nalu Nui: a shorter clock would only hurt you there.
  function landed() {
    var S = st.set, cut = cfg.trickSecs == null ? 3 : +cfg.trickSecs || 0; if (S.rival || S.boss || cut <= 0 || st.over) return;
    var before = Math.max(0, S.secs - st.t); cut = Math.min(cut, before); st.t += cut; st.saved = (st.saved || 0) + cut;
    st.msg = 'Landed! −' + Math.round(cut) + ' s'; st.msgT = 1.4; announce('Landed it. ' + Math.round(cut) + ' seconds off the clock, ' + Math.max(0, Math.ceil(S.secs - st.t)) + ' left.');
  }
  function rivalScore() { var r = st.rival, sc = 0; if (!r) return 0; r.rides.forEach(function (q) { sc += q.pts * clamp((st.t - q.s) / (q.e - q.s), 0, 1); }); return Math.round(sc); }
  function rivalRiding() { var r = st.rival; return !!r && r.rides.some(function (q) { return st.t > q.s && st.t < q.e; }); }
  function wipe(why) {
    if (st.inv > 0 || st.air > 0 || st.over) return;
    if (st.rival) {   // the final: a wipeout costs points, and the heat goes on
      st.wipeouts++; st.score = Math.max(0, st.score - 60); st.msg = 'Wipeout! −60'; st.msgT = 1.8; announce('Wipeout, minus 60 points.');
      st.inv = 1.8; st.gap = 10; st.y = 0.45; st.vy = 0; st.v = st.set.base * st.D.speed; st.lip = 0;
      st.obs = st.obs.filter(function (o) { return o.x > 14; });
      if (opts.rooster) say('Shake it off and get back in the pocket!');
      return;
    }
    st.boards--; st.wipeouts++;
    if (st.set.boss) st.power = Math.min(st.set.power, st.power + 10);
    if (st.boards <= 0) { st.msg = 'Wipeout! ' + why; finish(false, 'Wipeout: ' + why + '.'); return; }
    st.msg = 'Wipeout! ' + why; st.msgT = 1.8; announce('Wipeout. ' + st.boards + ' boards left.');
    st.inv = 1.8; st.gap = 10; st.y = 0.45; st.vy = 0; st.v = st.set.base * st.D.speed; st.lip = 0;
    st.obs = st.obs.filter(function (o) { return o.x > 14; });
    if (opts.rooster) say(why.indexOf('whitewater') >= 0 ? 'Stay up in the pocket so the whitewater cannot catch you!' : why.indexOf('lip') >= 0 ? 'Do not hang on the lip. Drop back down!' : 'Shake it off. Watch what I call out!');
  }
  function step(dt) {
    var S = st.set, D = st.D;
    st.t += dt; st.foamPh += dt * 0.8; st.inv = Math.max(0, st.inv - dt); st.trickCd = Math.max(0, (st.trickCd || 0) - dt); st.msgT = Math.max(0, st.msgT - dt); st.callT = Math.max(0, st.callT - dt);
    var dir = ((keys.up || held.up || pointerZone < 0) ? -1 : 0) + ((keys.down || held.down || pointerZone > 0) ? 1 : 0);
    if (st.air > 0) {
      st.air = Math.max(0, st.air - dt); var k = 1 - st.air / AIR; st.y = 0.14 - 0.5 * Math.sin(Math.PI * k);
      if (st.air === 0) { st.y = 0.14; st.vy = 0.6; landed(); }
    } else {
      st.vy += (dir * 1.9 - st.vy) * Math.min(1, dt * 8); st.y = clamp(st.y + st.vy * dt, 0, 1);
      if (dir && dir !== st.lastDir) { if (st.lastDir) { st.pump = Math.min(2.2, st.pump + 0.9); st.score += 5; } st.lastDir = dir; }
    }
    st.pump = Math.max(0, st.pump - dt * 0.8);
    var pocket = 1 - Math.min(1, Math.abs(st.y - 0.4) / 0.45), vt = S.base * D.speed * (0.72 + 0.4 * pocket) + st.pump;
    st.v += (vt - st.v) * Math.min(1, dt * 1.5);
    var foam = S.foam * D.speed + (S.boss ? st.t * 0.015 : 0);
    st.gap = Math.min(24, st.gap + (st.v - foam) * dt);
    if (st.gap <= 0) { st.gap = 0; wipe('caught by the whitewater'); }
    if (st.y < 0.08 && st.air <= 0) { st.lip += dt; if (st.lip > D.lipTime) wipe('pitched by the lip'); } else st.lip = 0;
    var inPocket = st.gap < 7 && st.y > 0.12 && st.y < 0.72;
    st.score += st.v * dt * (inPocket ? 2 : 1);
    if (S.boss && inPocket) st.power = Math.max(0, st.power - 1.4 * dt);   // riding the pocket wears it down slowly
    // hazards and coins
    st.spawnT -= dt; if (st.spawnT <= 0) { spawn(); st.spawnT = (1.7 + Math.random() * 1.5) / Math.max(0.2, S.density * D.density); }
    if (S.kinds.indexOf('coin') >= 0) { st.coinT -= dt; if (st.coinT <= 0) { spawnCoin(); st.coinT = 0.7 + Math.random() * 0.9; } }
    for (var i = st.obs.length - 1; i >= 0; i--) {
      var o = st.obs[i]; o.x -= st.v * o.rel * dt;
      if (opts.rooster && o.k !== 'coin' && !o.called && o.x / Math.max(1, st.v * o.rel) < 1.4) { o.called = true; say(CALL[o.k]); }
      var over = Math.abs(o.x) < o.len / 2 + 0.4;
      if (o.k === 'coin') { if (over && Math.abs(st.y - o.y) < 0.11) { st.coins++; st.score += 10; if (S.boss) st.power = Math.max(0, st.power - 1.5); st.obs.splice(i, 1); continue; } }
      else if (over && !o.hit) {
        var hitNow = o.k === 'lip' ? st.y < o.y + o.h : Math.abs(st.y - o.y) < o.h;
        if (hitNow && st.inv <= 0 && st.air <= 0) { o.hit = true; wipe(o.k === 'rock' ? 'hit a rock' : o.k === 'log' ? 'hit driftwood' : o.k === 'dropin' ? 'ran into a drop-in' : 'caught under the lip'); if (st.over) return; }
      }
      if (o.x < -o.len - 6) st.obs.splice(i, 1);
    }
    if (st.rival) {
      var rv = rivalScore(), left = S.secs - st.t;
      [40, 25, 10].forEach(function (mark) {   // Rooster calls the score now and then
        if (opts.rooster && left < mark && !st.rival.called[mark]) { st.rival.called[mark] = true; var dff = Math.round(st.score) - rv; say(dff >= 0 ? 'You are ahead of ' + st.rival.name + ' by ' + dff + '. Keep it clean!' : st.rival.name + ' is ahead by ' + (-dff) + '. Ride the pocket and go for airs!'); }
      });
      if (st.t >= S.secs) { var mine = Math.round(st.score); st.rival.final = rivalScore(); finish(mine > st.rival.final, st.rival.name + ' wins this heat'); }
      return;
    }
    if (S.boss) { if (st.power <= 0) { finish(true); return; } if (st.t >= S.secs) { finish(false, 'The Nalu Nui wins this time.'); return; } }
    else if (st.t >= S.secs) finish(true);
  }
  function finish(won, why) {
    st.over = true; stopLoop(); draw();
    var S = st.set, P = prog(), res = { won: won, score: Math.round(st.score), coins: st.coins, wipeouts: st.wipeouts, diff: diffId };
    if (won) { P.cleared[S.id] = true; P.best[S.id] = Math.max(P.best[S.id] || 0, res.score); }
    var lines = (opts.onResult && opts.onResult(S.id, res)) || [];
    setView('result');
    $('hs-rh').textContent = won ? (st.rival ? 'You beat ' + st.rival.name + '!' : S.boss ? 'Nalu Nui tamed!' : S.name.split(' · ')[0] + ' cleared!') : (why || 'Wipeout');
    if (st.rival) { res.rival = st.rival.final; res.rivalName = st.rival.name; }
    var body = $('hs-rbody'); body.innerHTML = '';
    (st.rival ? ['You ' + res.score + ' · ' + st.rival.name + ' ' + st.rival.final + (won ? '' : res.score > st.rival.final * 0.85 ? '. So close! Try again.' : '. Try again, or pick Easy.')] : []).concat([res.score + ' points · ' + res.coins + ' coins · ' + res.wipeouts + ' wipeout' + (res.wipeouts === 1 ? '' : 's') + ' · ' + (st.D.name || '')])
      .concat(won && (S.boss || st.rival) && cfg.bossWin ? [cfg.bossWin] : []).concat(lines)
      .forEach(function (t) { body.appendChild(el('p', null, t)); });
    announce($('hs-rh').textContent + '. ' + res.score + ' points.');
    var act = $('hs-ract'); act.innerHTML = '';
    var idx = cfg.sets.indexOf(S), next = cfg.sets[idx + 1];
    function btn(t, alt, f) { var b = el('button', 'hs-btn' + (alt ? ' alt' : ''), t); b.type = 'button'; b.addEventListener('click', f); act.appendChild(b); return b; }
    var first = won && next ? btn('Next: ' + next.name.split(' · ')[0], true, function () { start(next.id); }) : null;
    var again = btn(won ? 'Ride again' : 'Try again', !first, function () { start(S.id); });
    btn('Back to the sets', false, showMenu);
    btn('Leave the beach', false, close);
    setTimeout(function () { (first || again).focus(); }, 30);
  }

  /* ---------- drawing ---------- */
  function draw() {
    var S = st.set, t = st.t, gx = SX - st.gap * PXM;
    var sky = g.createLinearGradient(0, 0, 0, 130); sky.addColorStop(0, '#7fc4ea'); sky.addColorStop(1, '#d5ecf7'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#5f8f62'; g.beginPath(); g.moveTo(0, 112); for (var hx = 0; hx <= W; hx += 40) g.lineTo(hx, 104 - Math.sin(hx * 0.01) * 10 - (hx > 700 ? (hx - 700) * 0.1 : 0)); g.lineTo(W, 118); g.lineTo(0, 118); g.fill();   // Hāmākua-side shoreline
    g.fillStyle = '#2a7fb0'; g.fillRect(0, 116, W, H - 116);
    // wave face
    var face = g.createLinearGradient(0, LIP_Y, 0, BOT_Y); face.addColorStop(0, '#47c0cf'); face.addColorStop(0.55, '#1c86a6'); face.addColorStop(1, '#0f5e84');
    g.fillStyle = face; g.beginPath(); g.moveTo(0, BOT_Y + 40); for (var x = 0; x <= W; x += 16) g.lineTo(x, lipAt(x)); g.lineTo(W, BOT_Y + 40); g.closePath(); g.fill();
    g.fillStyle = '#2f93b8'; g.fillRect(0, BOT_Y + 30, W, H - BOT_Y - 30);   // flats
    g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2;   // face texture lines, moving past
    for (var i = 0; i < 9; i++) { var lx = ((i * 140 - t * st.v * PXM * 0.6) % (W + 140) + W + 140) % (W + 140) - 70, ly = 0.25 + (i % 4) * 0.18; g.beginPath(); g.moveTo(lx, faceY(lx, ly)); g.lineTo(lx + 60, faceY(lx + 60, ly + 0.03)); g.stroke(); }
    // lip line, with darker pitching sections
    g.strokeStyle = '#eaf7fb'; g.lineWidth = 6; g.beginPath(); for (var x2 = 0; x2 <= W; x2 += 16) { if (x2 === 0) g.moveTo(x2, lipAt(x2)); else g.lineTo(x2, lipAt(x2)); } g.stroke();
    st.obs.forEach(function (o) {
      if (o.k !== 'lip') return;
      var x0 = SX + (o.x - o.len / 2) * PXM, x1 = SX + (o.x + o.len / 2) * PXM;
      g.fillStyle = 'rgba(8,60,90,.55)'; g.beginPath(); g.moveTo(x0, lipAt(x0)); for (var xx = x0; xx <= x1; xx += 12) g.lineTo(xx, lipAt(xx) + 26 + Math.sin(xx * 0.08 + t * 6) * 6); g.lineTo(x1, lipAt(x1)); g.closePath(); g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.beginPath(); for (var x3 = x0; x3 <= x1; x3 += 12) { var yy = lipAt(x3) + 26 + Math.sin(x3 * 0.08 + t * 6) * 6; if (x3 === x0) g.moveTo(x3, yy); else g.lineTo(x3, yy); } g.stroke();
    });
    // whitewater behind (left of gx) and the curl
    g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(0, LIP_Y - 10, Math.max(0, gx - 30), BOT_Y - LIP_Y + 60);
    for (var f = 0; f < 26; f++) { var fy = LIP_Y + (f / 26) * (BOT_Y - LIP_Y + 40), fx = gx - 30 + Math.sin(f * 1.7 + t * 7) * 14; g.beginPath(); g.arc(fx, fy, 18 + Math.sin(f + t * 5) * 6, 0, 6.283); g.fill(); }
    g.strokeStyle = '#eaf7fb'; g.lineWidth = 10; g.beginPath(); g.arc(gx + 10, LIP_Y + 40, 60, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
    // hazards and coins
    st.obs.forEach(function (o) {
      var ox = SX + o.x * PXM, oy = faceY(ox, o.y);
      if (ox < -60 || ox > W + 80) return;
      if (o.k === 'coin') { g.fillStyle = '#d4af37'; g.beginPath(); g.arc(ox, oy, 11, 0, 6.283); g.fill(); g.fillStyle = '#14233a'; g.font = 'bold 11px system-ui'; g.textAlign = 'center'; g.fillText('KC', ox, oy + 4); }
      else if (o.k === 'rock') { g.fillStyle = '#2b2b30'; g.beginPath(); g.ellipse(ox, oy + 4, 26, 14, 0, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(ox - 30, oy + 4, 60, 3); }
      else if (o.k === 'log') { g.save(); g.translate(ox, oy); g.rotate(-0.12); g.fillStyle = '#d9d3c3'; g.fillRect(-o.len * PXM / 2, -6, o.len * PXM, 12); g.fillStyle = '#9c8f74'; g.beginPath(); g.ellipse(o.len * PXM / 2, 0, 4, 6, 0, 0, 6.283); g.fill(); g.restore(); }
      else if (o.k === 'dropin') { drawSurfer(ox, oy, '#7a2b1a', 0.15, false, true); }
      if (opts.rooster && o.called && o.k !== 'coin' && o.x > 0) { g.fillStyle = '#d4af37'; g.font = 'bold 22px system-ui'; g.textAlign = 'center'; g.fillText('!', ox, (o.k === 'lip' ? lipAt(ox) : oy) - 26); }
    });
    // Iziah
    var sy = faceY(SX, Math.max(0, st.y)) - (st.y < 0 ? -st.y * 160 : 0);
    if (!(st.inv > 0 && Math.floor(t * 10) % 2)) drawSurfer(SX, sy, opts.shirt || '#294d2e', clamp(st.vy * 0.35, -0.5, 0.5) + (st.air > 0 ? (1 - st.air / AIR) * Math.PI * 2 : 0), !!opts.rooster, false);
    // HUD
    g.fillStyle = 'rgba(20,35,58,.82)'; g.fillRect(0, 0, W, 40);
    g.fillStyle = '#f6efdc'; g.font = '600 18px system-ui'; g.textAlign = 'left'; g.fillText(Math.round(st.score) + ' pts · ' + st.coins + ' KC', 14, 26);
    if (!st.rival) for (var b = 0; b < st.boards0; b++) { g.fillStyle = b < st.boards ? '#d4af37' : 'rgba(246,239,220,.25)'; g.beginPath(); g.ellipse(250 + b * 26, 20, 10, 4, -0.5, 0, 6.283); g.fill(); }
    if (st.rival) {
      var rs = rivalScore(), me = Math.round(st.score), top = Math.max(rs, me, 1), ahead = me >= rs;
      g.textAlign = 'left'; g.fillStyle = '#d4af37'; g.fillText('You ' + me, 250, 26);
      g.fillStyle = '#47c0cf'; g.fillText(st.rival.name + ' ' + rs, 400, 26);
      g.fillStyle = 'rgba(246,239,220,.2)'; g.fillRect(570, 10, 260, 8); g.fillRect(570, 22, 260, 8);
      g.fillStyle = '#d4af37'; g.fillRect(570, 10, 260 * me / top, 8); g.fillStyle = '#47c0cf'; g.fillRect(570, 22, 260 * rs / top, 8);
      g.fillStyle = '#f6efdc'; g.fillText(Math.max(0, Math.ceil(S.secs - st.t)) + ' s', 842, 26);
      g.font = 'bold 16px system-ui'; g.textAlign = 'center'; g.fillStyle = ahead ? '#d4af37' : '#47c0cf'; g.fillText(ahead ? 'You lead' : st.rival.name + ' leads', W / 2 + 120, 60);
      if (rivalRiding()) {   // the rival, riding a wave further out
        var rr = st.rival.rides.filter(function (q) { return st.t > q.s && st.t < q.e; })[0], kk = (st.t - rr.s) / (rr.e - rr.s), rx = 560 + kk * 340, ry = 122;
        g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(rx - 60, ry + 4, 70, 3);
        g.save(); g.translate(rx, ry); g.scale(0.45, 0.45); g.fillStyle = '#f6efdc'; g.beginPath(); g.ellipse(0, 0, 30, 6, 0, 0, 6.283); g.fill();
        g.fillStyle = '#1f6f8b'; g.fillRect(-9, -46, 18, 26); g.fillStyle = '#8b5a34'; g.beginPath(); g.arc(0, -55, 8, 0, 6.283); g.fill(); g.restore();
        g.fillStyle = '#f6efdc'; g.font = '600 12px system-ui'; g.textAlign = 'center'; g.fillText(st.rival.name, rx, ry - 30);
      }
    } else if (S.boss) {
      g.fillStyle = '#f6efdc'; g.textAlign = 'right'; g.fillText('Nalu Nui', 560, 26); g.fillStyle = 'rgba(246,239,220,.2)'; g.fillRect(570, 12, 260, 16);
      g.fillStyle = '#47c0cf'; g.fillRect(570, 12, 260 * st.power / S.power, 16); g.textAlign = 'left'; g.fillStyle = '#f6efdc'; g.fillText(Math.max(0, Math.ceil(S.secs - st.t)) + ' s', 842, 26);
    } else { g.fillStyle = 'rgba(246,239,220,.2)'; g.fillRect(570, 12, 260, 16); g.fillStyle = '#d4af37'; g.fillRect(570, 12, 260 * Math.min(1, st.t / S.secs), 16); g.textAlign = 'left'; g.fillStyle = '#f6efdc'; g.fillText(Math.max(0, Math.ceil(S.secs - st.t)) + ' s', 842, 26); }
    if (st.gap < 7 && st.y > 0.12 && st.y < 0.72) { g.fillStyle = '#d4af37'; g.font = 'bold 18px system-ui'; g.textAlign = 'center'; g.fillText('In the pocket ×2', SX, sy - 70); }
    if (st.msgT > 0) { g.fillStyle = '#ffffff'; g.font = 'bold 30px Georgia'; g.textAlign = 'center'; g.fillText(st.msg, W / 2 + 120, 90); }
    if (opts.rooster && st.callT > 0 && st.call) {
      g.font = '600 17px system-ui'; var tw = Math.min(W - 28, g.measureText(st.call).width + 80); g.fillStyle = 'rgba(20,35,58,.9)';
      g.fillRect(14, H - 58, tw, 44); drawRooster(40, H - 34, 0.7); g.fillStyle = '#f6efdc'; g.textAlign = 'left'; g.fillText(st.call, 64, H - 30);
    }
  }
  function drawSurfer(x, y, shirt, ang, withRooster, other) {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.fillStyle = other ? '#f6efdc' : '#d4af37'; g.beginPath(); g.ellipse(0, 0, 30, 6, 0, 0, 6.283); g.fill();
    g.strokeStyle = '#3d2a1c'; g.lineWidth = 5; g.beginPath(); g.moveTo(-9, -3); g.lineTo(-5, -22); g.lineTo(5, -22); g.lineTo(9, -3); g.stroke();
    g.fillStyle = shirt; g.fillRect(-9, -46, 18, 26);
    g.strokeStyle = '#8b5a34'; g.lineWidth = 4; g.beginPath(); g.moveTo(-9, -40); g.lineTo(-24, -32); g.moveTo(9, -40); g.lineTo(24, -48); g.stroke();
    g.fillStyle = '#8b5a34'; g.beginPath(); g.arc(0, -55, 8, 0, 6.283); g.fill();
    if (withRooster) drawRooster(22, -8, 0.55);
    g.restore();
  }
  function drawRooster(x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    [['#2f6b3a', -1.0], ['#d4af37', -0.75], ['#b3262b', -0.5]].forEach(function (f) { g.fillStyle = f[0]; g.beginPath(); g.ellipse(-14, -16, 6, 16, f[1], 0, 6.283); g.fill(); });
    g.fillStyle = '#8a2b1a'; g.beginPath(); g.ellipse(0, -10, 14, 11, 0, 0, 6.283); g.fill();
    g.fillStyle = '#d4af37'; g.beginPath(); g.ellipse(8, -20, 7, 8, 0, 0, 6.283); g.fill();
    g.fillStyle = '#8a2b1a'; g.beginPath(); g.arc(11, -29, 6, 0, 6.283); g.fill();
    g.fillStyle = '#d2232a'; g.beginPath(); g.arc(9, -36, 3, 0, 6.283); g.arc(13, -37, 3, 0, 6.283); g.fill(); g.beginPath(); g.arc(15, -24, 2.5, 0, 6.283); g.fill();
    g.fillStyle = '#f2c14e'; g.beginPath(); g.moveTo(16, -30); g.lineTo(23, -28); g.lineTo(16, -26); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(13, -31, 1.3, 0, 6.283); g.fill();
    g.restore();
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
    diffId = (opts.progress && cfg.difficulty[opts.progress.diff]) ? opts.progress.diff : (cfg.difficulty.normal ? 'normal' : Object.keys(cfg.difficulty)[0]);
    root.style.display = 'flex'; showMenu();
  }
  function close() { stopLoop(); st = null; if (root) root.style.display = 'none'; view = 'menu'; if (opts.onClose) opts.onClose(); }
  window.HonoliiSurf = {
    open: open, close: close, isOpen: isOpen, isPlaying: function () { return isOpen() && view === 'play' && !!st && !st.paused; },
    _debug: { held: held, state: function () { return st; }, rivalScore: function () { return st ? rivalScore() : 0; }, view: function () { return view; }, start: start, trick: trick, step: function (dt) { if (st && !st.over) step(dt); }, held: held, keys: keys,
              setDiff: function (d) { diffId = d; } }
  };
})();
