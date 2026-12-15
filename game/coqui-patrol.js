/* Coquí Patrol: a timed night crossing game (self-contained module, Canvas 2D, no libraries). v1.7
 * After dark in Puna the coquí call from the hāpuʻu ferns. Hop Iziah across the night road and the stream (ride the floating
 * logs), and catch the calling coquí in the ferns before the night timer runs out. An original lane-crossing game.
 *
 *   CoquiPatrol.open({ cfg, progress, onResult: function (nightId, result) { return ['reward line', ...]; }, onClose: function () {} })
 *   CoquiPatrol.isOpen(), CoquiPatrol.isPlaying(), CoquiPatrol.close()
 *   progress = { cleared: {}, best: {}, diff: 'normal' }      result = { won, caught, coins, lives, timeLeft, score, diff }
 *
 * Controls: arrow keys or WASD hop one square; swipe or tap the arrow buttons on touch. Esc or P pauses.
 */
(function () {
  'use strict';
  var CQH = { dir: null, t: 0, n: 0, onHold: null, onEnd: null };   /* v5.2: the thumbstick's hold state (one push, one hop) */
  var W = 960, H = 540, C = 40, COLS = 24, TOP = 50, ROWS = 12;   // the board: 24 x 12 squares under a 50 px status bar
  var ROAD = [1, 2, 3, 4], MED = 5, STREAM = [6, 7, 8, 9], BANK = 10, GOAL = 11;
  var BAYS = [2, 7, 11, 16, 20];   // fern bays on the top row: each is 2 squares wide (col and col + 1)
  var DEFAULT = {
    title: 'Coquí Patrol', sub: 'After dark: catch the calling coquí before dawn',
    nights: [
      { id: 'n1', name: 'Night 1 · Puna St', secs: 75, speed: 1, logs: 3.2, cars: 2, reward: 20 },
      { id: 'n2', name: 'Night 2 · The highway', secs: 70, speed: 1.3, logs: 2.6, cars: 3, reward: 30 },
      { id: 'n3', name: 'Night 3 · After the rain', secs: 65, speed: 1.55, logs: 2.2, cars: 3, pigs: true, reward: 45 }
    ],
    difficulty: { easy: { name: 'Easy', speed: 0.8, time: 1.25, lives: 4 }, normal: { name: 'Normal', speed: 1, time: 1, lives: 3 }, hard: { name: 'Hard', speed: 1.25, time: 0.85, lives: 3 } },
    lines: { start: 'Catch all five coquí before the night runs out!', caught: 'Got one! {left} to go.', splash: 'Splash! Ride the logs across the stream.', hit: 'Watch the road!', pig: 'Pig! Stay off the trail.', time: 'The night is over.', win: 'Every coquí caught!' }
  };
  var root = null, cv = null, g = null, opts = {}, cfg = DEFAULT, view = 'menu', st = null, raf = 0, last = 0, diffId = 'normal', actx = null;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function line(k, v) { var s = (cfg.lines && cfg.lines[k]) || DEFAULT.lines[k] || ''; Object.keys(v || {}).forEach(function (q) { s = s.replace('{' + q + '}', v[q]); }); return s; }

  /* ---------- sound: the coquí's two notes, a hop, a splash ---------- */
  function audio() { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } return actx; }
  function tone(f0, f1, t0, dur, vol, type) {
    var a = actx; if (!a) return; var o = a.createOscillator(), gn = a.createGain(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(gn); gn.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function chirp(vol) { if (!actx) return; var t = actx.currentTime; tone(1150, 1100, t, 0.09, vol || 0.08); tone(1900, 2250, t + 0.13, 0.16, vol || 0.08); }   // "ko" then a rising "kee"
  function hopSnd() { if (actx) tone(420, 620, actx.currentTime, 0.06, 0.05, 'triangle'); }
  function badSnd() { if (actx) tone(300, 90, actx.currentTime, 0.35, 0.12, 'sawtooth'); }
  function goodSnd() { if (!actx) return; var t = actx.currentTime; tone(660, 660, t, 0.08, 0.08, 'triangle'); tone(990, 990, t + 0.09, 0.12, 0.08, 'triangle'); }

  /* ---------- markup + styles (scoped to #cq) ---------- */
  var CSS = '' +
    '#cq{position:fixed;inset:0;z-index:20;display:none;align-items:flex-start;justify-content:center;padding:12px;overflow:auto;background:rgba(10,16,30,.97);color:#f6efdc;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-user-select:none;user-select:none}' +
    '#cq .cq-box{width:100%;max-width:980px;text-align:center;margin:auto}' +
    '#cq h2{font-family:Georgia,serif;color:#d4af37;margin:0 0 4px;font-size:28px}' +
    '#cq h3{font-family:Georgia,serif;color:#d4af37;margin:4px 0 8px;font-size:19px;text-align:left}' +
    '#cq .cq-sub{margin:0 0 10px;opacity:.85}' +
    '#cq .cq-note{font-size:14px;opacity:.85;margin:8px auto 10px;max-width:700px;line-height:1.45}' +
    '#cq .cq-btn{min-height:48px;min-width:48px;padding:0 16px;border-radius:10px;border:2px solid #d4af37;background:#14233a;color:#f6efdc;font:600 16px system-ui,sans-serif;cursor:pointer}' +
    '#cq .cq-btn.alt{background:#d4af37;color:#14233a}' +
    '#cq .cq-btn:disabled{opacity:.45;cursor:default}' +
    '#cq .cq-btn:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '#cq .cq-btn[aria-pressed="true"]{background:#d4af37;color:#14233a}' +
    '#cq .cq-diff{display:flex;gap:6px;justify-content:center;margin:0 0 10px;flex-wrap:wrap}' +
    '#cq .cq-list{display:grid;gap:8px;max-width:640px;margin:0 auto}' +
    '#cq .cq-row{display:flex;align-items:center;justify-content:space-between;gap:10px;background:rgba(20,35,58,.95);border:1px solid rgba(212,175,55,.5);border-radius:10px;padding:8px 10px;text-align:left}' +
    '#cq .cq-row small{display:block;opacity:.82;line-height:1.35}' +
    '#cq .cq-actions{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px}' +
    '#cq .cq-wrap{display:flex;align-items:center;justify-content:center;gap:10px}' +
    '#cq canvas#cq-cv{display:block;width:min(960px,calc(100vw - 24px),calc((100vh - 110px) * 1.7778));height:auto;aspect-ratio:16/9;border-radius:12px;background:#0b1530;touch-action:none}' +
    '#cq .cq-stage{position:relative;display:inline-block}' +
    '#cq .cq-tk{position:absolute;inset:0;z-index:0;pointer-events:none}#cq .cq-tk .tk-area,#cq .cq-tk .tk-btn{pointer-events:auto}' +
    '#cq.tk-on .cq-pad{display:none}' +
    /* v5.2 touch: the stick lives in a band under the board (a column beside it on short screens), never over the lanes */
    '#cq.tk-on .cq-stage{padding-bottom:220px}#cq.tk-on canvas#cq-cv{width:min(960px,calc(100vw - 24px),calc((100vh - 330px) * 1.7778))}#cq.tk-on .cq-tk{top:auto;height:220px}' +
    '@media (max-height:640px){#cq.tk-on .cq-stage{padding-bottom:0;padding-left:190px}#cq.tk-on canvas#cq-cv{width:min(960px,calc(100vw - 214px),calc((100vh - 110px) * 1.7778))}#cq.tk-on .cq-tk{top:0;bottom:0;height:auto;right:auto;width:190px}}' +
    '#cq .cq-pause{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(10,16,30,.85);border-radius:12px}' +
    '#cq [hidden]{display:none !important}' +
    '#cq .cq-ctl{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:8px auto 0;width:min(960px,calc(100vw - 24px),calc((100vh - 110px) * 1.7778))}' +
    '#cq .cq-pad{display:grid;grid-template-columns:repeat(3,64px);grid-template-rows:repeat(2,56px);gap:6px}' +
    '#cq .cq-pad .cq-btn{min-height:56px;font-size:22px;padding:0}' +
    '#cq .cq-live{position:absolute;left:-9999px}' +
    '#cq.playing{align-items:center;touch-action:none}' +
    '@media (max-height:500px){#cq h2{font-size:22px}#cq .cq-pad{grid-template-columns:repeat(3,54px);grid-template-rows:repeat(2,46px)}#cq .cq-pad .cq-btn{min-height:46px}}';
  function build() {
    if (root) return;
    var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    root = el('div'); root.id = 'cq'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'cq-h');
    root.innerHTML = '<div class="cq-box">' +
      '<div id="cq-menu"><h2 id="cq-h"></h2><p class="cq-sub" id="cq-sub"></p>' +
      '<div class="cq-diff" id="cq-diff" role="group" aria-label="Difficulty"></div><div class="cq-list" id="cq-nights"></div>' +
      '<p class="cq-note">Hop across the night road and the stream to the hāpuʻu ferns, where the coquí are calling. Catch all five before the night timer runs out. ' +
      'Cars and pigs knock you back. In the stream, stand on a floating log or you fall in. Grab Kanaka Coins on the way. Arrow keys or WASD, swipe, or the arrow buttons.</p>' +
      '<div class="cq-actions"><button class="cq-btn" id="cq-close" type="button">Leave Coquí Patrol</button></div></div>' +
      '<div id="cq-play" hidden><div class="cq-stage"><canvas id="cq-cv" width="' + W + '" height="' + H + '" role="img" aria-label="Night crossing: road, stream and the ferns where the coquí call"></canvas>' +
      '<div class="cq-pause" id="cq-pausebox" hidden><div><h2>Paused</h2><div class="cq-actions"><button class="cq-btn alt" id="cq-resume" type="button">Keep going</button>' +
      '<button class="cq-btn" id="cq-quit" type="button">Back to the nights</button></div></div></div></div>' +
      '<div class="cq-ctl"><button class="cq-btn" id="cq-pause" type="button">Pause</button>' +
      '<div class="cq-pad" role="group" aria-label="Hop"><span></span><button class="cq-btn alt" data-hop="u" type="button" aria-label="Hop up">▲</button><span></span>' +
      '<button class="cq-btn alt" data-hop="l" type="button" aria-label="Hop left">◀</button><button class="cq-btn alt" data-hop="d" type="button" aria-label="Hop down">▼</button><button class="cq-btn alt" data-hop="r" type="button" aria-label="Hop right">▶</button></div></div>' +
      '<p class="cq-live" id="cq-live" aria-live="polite"></p></div>' +
      '<div id="cq-result" hidden><h2 id="cq-rh"></h2><div id="cq-rbody"></div><div class="cq-actions" id="cq-ract"></div></div></div>';
    document.body.appendChild(root);
    cv = $('cq-cv'); g = cv.getContext('2d');
    $('cq-close').addEventListener('click', close);
    $('cq-pause').addEventListener('click', pause); $('cq-resume').addEventListener('click', resume);
    $('cq-quit').addEventListener('click', function () { stopLoop(); showMenu(); });
    [].forEach.call(root.querySelectorAll('[data-hop]'), function (b) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); hop(b.getAttribute('data-hop'), true); }); });
    var tk = tkMount('.cq-stage', 'cq-pausebox');   // v4.6 touch: hold the thumbstick toward where you want to hop
    // v5.2: one push = one hop. Holding repeats only after a beat (0.38 s, then every 0.2 s); the direction sticks unless the other
    // axis clearly wins, so a wobbly thumb doesn't zig-zag. Let go (or ease back) and push again for the next hop.
    var hold = CQH;
    function stickDir(x, y) { var ax = Math.abs(x), ay = Math.abs(y), cur = hold.dir, h = cur === 'l' || cur === 'r';
      if (cur && (h ? ax >= ay * 0.8 : ay >= ax * 0.8)) return cur; return ax > ay ? (x > 0 ? 'r' : 'l') : (y > 0 ? 'u' : 'd'); }
    CQH.onHold = function (x, y, m, dt) {
      var d = m < (hold.dir ? 0.35 : 0.55) ? null : stickDir(x, y);
      if (d !== hold.dir) { hold.dir = d; hold.t = 0; hold.n = 0; if (d) hop(d, true); return; }
      if (!d) return; hold.t += dt || 0.016; if (hold.t >= (hold.n ? 0.2 : 0.38)) { hold.t = 0; hold.n++; hop(d); }
    };
    CQH.onEnd = function () { hold.dir = null; hold.t = 0; hold.n = 0; };
    if (tk) tk.TK.stick(tk.w, { area: { x0: 0, x1: 1, y0: 0, y1: 1 }, size: 140, label: 'Hop', hint: 'Hop', onHold: CQH.onHold, onEnd: CQH.onEnd });
    var sw = null;   // swipe (or tap = hop up) on the board
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); sw = { x: e.clientX, y: e.clientY }; });
    cv.addEventListener('pointerup', function (e) {
      if (!sw) return; var dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
      if (Math.abs(dx) < 20 && Math.abs(dy) < 20) hop('u', true); else if (Math.abs(dx) > Math.abs(dy)) hop(dx > 0 ? 'r' : 'l', true); else hop(dy > 0 ? 'd' : 'u', true);
    });
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('visibilitychange', function () { if (document.hidden && view === 'play' && st && !st.paused) pause(); });
  }
  var KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
  function onKey(e) {
    if (!isOpen()) return;
    var c = e.code;
    if (view === 'play') {
      if (KEYMAP[c]) { e.preventDefault(); if (!e.repeat) hop(KEYMAP[c], true); }
      else if (c === 'Escape' || c === 'KeyP') { e.preventDefault(); if (st && st.paused) resume(); else pause(); }
      e.stopPropagation();
    } else if (c === 'Escape') { e.preventDefault(); e.stopPropagation(); if (view === 'result') showMenu(); else close(); }
    else e.stopPropagation();
  }

  /* ---------- menu + result ---------- */
  function setView(v) { view = v; $('cq-menu').hidden = v !== 'menu'; $('cq-play').hidden = v !== 'play'; $('cq-result').hidden = v !== 'result'; root.classList.toggle('playing', v === 'play'); }
  function prog() { var P = opts.progress = opts.progress || {}; P.cleared = P.cleared || {}; P.best = P.best || {}; return P; }
  function showMenu() {
    setView('menu'); var P = prog();
    $('cq-h').textContent = cfg.title || DEFAULT.title; $('cq-sub').textContent = cfg.sub || DEFAULT.sub;
    var dz = $('cq-diff'); dz.innerHTML = '';
    Object.keys(cfg.difficulty).forEach(function (id) {
      var b = el('button', 'cq-btn', cfg.difficulty[id].name); b.type = 'button'; b.setAttribute('aria-pressed', id === diffId ? 'true' : 'false');
      b.addEventListener('click', function () { diffId = id; P.diff = id; showMenu(); }); dz.appendChild(b);
    });
    var list = $('cq-nights'); list.innerHTML = '';
    cfg.nights.forEach(function (N, i) {
      var open = i === 0 || P.cleared[cfg.nights[i - 1].id], row = el('div', 'cq-row'), info = el('div');
      info.appendChild(el('b', null, N.name)); info.appendChild(el('small', null, P.cleared[N.id] ? 'Cleared · best ' + (P.best[N.id] || 0) + ' points' : open ? 'First clear: +' + N.reward + ' KC' : 'Clear the night before to open it'));
      var b = el('button', 'cq-btn alt', 'Play'); b.type = 'button'; b.disabled = !open; b.setAttribute('data-night', N.id); b.addEventListener('click', function () { start(N.id); });
      row.appendChild(info); row.appendChild(b); list.appendChild(row);
    });
    setTimeout(function () { var f = root.querySelector('#cq-nights button:not([disabled])'); if (f) f.focus(); }, 30);
  }
  function showResult(won) {
    stopLoop(); var N = st.N, r = { won: won, caught: st.caught, coins: st.coins, lives: st.lives, timeLeft: Math.max(0, Math.ceil(st.time)), score: st.score, diff: diffId }, P = prog();
    if (won) { P.cleared[N.id] = true; P.best[N.id] = Math.max(P.best[N.id] || 0, st.score); }
    var lines = (opts.onResult && opts.onResult(N.id, r)) || [];
    setView('result'); $('cq-rh').textContent = won ? N.name + ': cleared!' : N.name + ': ' + (st.why === 'time' ? 'the night ran out' : 'out of ola');
    var body = $('cq-rbody'); body.innerHTML = '';
    [st.caught + ' of 5 coquí caught · ' + st.coins + ' Kanaka Coins · ' + st.score + ' points'].concat(lines).forEach(function (t) { body.appendChild(el('p', null, t)); });
    var act = $('cq-ract'); act.innerHTML = '';
    var idx = cfg.nights.indexOf(N), next = won && cfg.nights[idx + 1];
    if (next) { var nb = el('button', 'cq-btn alt', 'Next: ' + next.name); nb.type = 'button'; nb.addEventListener('click', function () { start(next.id); }); act.appendChild(nb); }
    var ag = el('button', 'cq-btn' + (next ? '' : ' alt'), 'Play again'); ag.type = 'button'; ag.addEventListener('click', function () { start(N.id); }); act.appendChild(ag);
    var bk = el('button', 'cq-btn', 'Back to the nights'); bk.type = 'button'; bk.addEventListener('click', showMenu); act.appendChild(bk);
    setTimeout(function () { act.firstChild.focus(); }, 30);
  }

  /* ---------- the night ---------- */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function start(id) {
    audio();
    var N = cfg.nights.filter(function (n) { return n.id === id; })[0] || cfg.nights[0], D = cfg.difficulty[diffId] || cfg.difficulty.normal, sp = N.speed * D.speed;
    st = { N: N, D: D, col: 11, row: 0, x: 11 * C + C / 2, hopT: 0, fromX: 0, fromRow: 0, time: N.secs * D.time, secs: N.secs * D.time, lives: D.lives, caught: 0, coins: 0, score: 0,
           bays: BAYS.map(function () { return { got: false, ph: Math.random() * 3 }; }), lanes: [], coinsOn: [], paused: false, over: false, flash: 0, msg: line('start'), msgT: 2.5, why: '', t: 0, best: 0 };
    ROAD.forEach(function (r, i) {   // road lanes: alternate directions; cars, trucks and ATVs with headlights
      var dir = i % 2 ? -1 : 1, speed = (55 + i * 18) * sp, kinds = [[1.6, '#b3262b'], [3, '#d8d4cc'], [1, '#2f6b3a'], [1.8, '#1f6fd1']], v = [], n = N.cars + (i === 2 ? 1 : 0), gap = W / n;
      for (var k = 0; k < n; k++) { var q = kinds[(k + i) % kinds.length]; v.push({ x: k * gap + rnd(0, gap * 0.4), len: q[0] * C, col: q[1] }); }
      st.lanes[r] = { kind: 'road', dir: dir, speed: speed, items: v };
    });
    STREAM.forEach(function (r, i) {   // stream lanes: floating logs to ride
      var dir = i % 2 ? 1 : -1, speed = (38 + i * 12) * sp, len = (N.logs - (i % 2) * 0.4) * C, n = 3, gap = W / n, v = [];
      for (var k = 0; k < n; k++) v.push({ x: k * gap + rnd(0, gap * 0.25), len: len });
      st.lanes[r] = { kind: 'water', dir: dir, speed: speed, items: v };
    });
    if (N.pigs) st.lanes[MED] = { kind: 'pigs', dir: 1, speed: 120 * sp, items: [{ x: 100, len: C * 1.2 }, { x: 560, len: C * 1.2 }] };
    [MED, BANK, MED].forEach(function (r, i) { st.coinsOn.push({ row: r, col: 3 + i * 8 + Math.floor(rnd(0, 4)), got: false }); });
    setView('play'); last = performance.now(); startLoop(); say(st.msg);
  }
  function say(t) { var l = $('cq-live'); if (l) l.textContent = t; }
  function setMsg(t, s) { st.msg = t; st.msgT = s || 2; say(t); }
  function respawn() { st.col = 11; st.row = 0; st.x = 11 * C + C / 2; st.hopT = 0; st.qd = null; }
  function hurt(why) {
    if (st.flash > 0) return;
    st.lives--; st.flash = 1.1; badSnd(); setMsg(line(why));
    if (st.lives <= 0) { st.over = true; st.why = 'lives'; setTimeout(function () { showResult(false); }, 700); return; }
    respawn();
  }
function tkMount(stageSel, pauseId) {   // v4.6: the TouchKit layer over the picture (touch devices only), under the pause box
    var TK = window.TouchKit; if (!TK || !TK.isTouch()) return null; var stage = root.querySelector(stageSel), pb = $(pauseId), w = document.createElement('div'); w.className = stageSel.slice(1).replace('-stage', '-tk');
    if (pb && pb.parentNode === stage) stage.insertBefore(w, pb); else stage.appendChild(w); root.classList.add('tk-on'); return { TK: TK, w: w };
  }
  function hop(d, fresh) {   // fresh: a new press (a key, a tap, a new push of the stick); one made mid-hop waits for the landing
    if (st && fresh && st.hopT > 0 && !st.over && !st.paused) { st.qd = d; return; }
    if (!st || st.over || st.paused || view !== 'play' || st.hopT > 0 || st.flash > 0.6) return;
    audio();
    var col = Math.round((st.x - C / 2) / C), row = st.row, nc = col + (d === 'l' ? -1 : d === 'r' ? 1 : 0), nr = row + (d === 'u' ? 1 : d === 'd' ? -1 : 0);
    if (nc < 0 || nc >= COLS || nr < 0 || nr > GOAL) return;
    if (nr === GOAL) {   // the fern row: only the bays with a calling coquí let you in
      var bi = -1; BAYS.forEach(function (b, i) { if (nc === b || nc === b + 1) bi = i; });
      if (bi < 0 || st.bays[bi].got) { setMsg('Thick brush. Find a fern where a coquí is calling.', 1.5); return; }
    }
    st.fromX = st.x; st.fromRow = row; st.row = nr; st.col = nc; st.toX = nc * C + C / 2; st.hopT = 0.13; hopSnd();
  }
  function landed() {
    var r = st.row, L = st.lanes[r];
    if (r > st.best) { st.best = r; st.score += 10; }
    st.coinsOn.forEach(function (c) { if (!c.got && c.row === r && Math.abs((c.col * C + C / 2) - st.x) < C * 0.6) { c.got = true; st.coins++; st.score += 25; goodSnd(); setMsg('Kanaka Coin!', 1); } });
    if (r === GOAL) {
      var bi = -1; BAYS.forEach(function (b, i) { if (st.col === b || st.col === b + 1) bi = i; });
      if (bi >= 0 && !st.bays[bi].got) {
        st.bays[bi].got = true; st.caught++; st.score += 100; goodSnd(); st.best = 0;
        if (st.caught >= BAYS.length) { st.over = true; st.score += Math.ceil(st.time) * 5; setMsg(line('win')); setTimeout(function () { showResult(true); }, 900); return; }
        setMsg(line('caught', { left: BAYS.length - st.caught }), 1.6); respawn();
      }
    }
  }
  function overlap(items, x, pad) { for (var i = 0; i < items.length; i++) { var it = items[i]; if (x > it.x - pad && x < it.x + it.len + pad) return it; } return null; }
  function step(dt) {
    st.t += dt; st.time -= dt; st.flash = Math.max(0, st.flash - dt); st.msgT -= dt;
    if (st.time <= 0) { st.time = 0; st.over = true; st.why = 'time'; badSnd(); setMsg(line('time')); setTimeout(function () { showResult(false); }, 700); return; }
    st.lanes.forEach(function (L, r) {
      if (!L) return;
      L.items.forEach(function (it) { it.x += L.dir * L.speed * dt; if (L.dir > 0 && it.x > W + 20) it.x = -it.len - rnd(0, 120); if (L.dir < 0 && it.x + it.len < -20) it.x = W + rnd(0, 120); });
    });
    if (st.hopT > 0) { st.hopT -= dt; var k = 1 - Math.max(0, st.hopT) / 0.13; st.x = st.fromX + (st.toX - st.fromX) * k; if (st.hopT <= 0) { st.x = st.toX; landed(); if (st && st.qd && !st.over) { var q = st.qd; st.qd = null; hop(q); } } return; }
    var L = st.lanes[st.row];
    if (L && L.kind === 'water') {
      var log = overlap(L.items, st.x, -C * 0.15);
      if (!log) { hurt('splash'); return; }
      st.x += L.dir * L.speed * dt; if (st.x < C * 0.3 || st.x > W - C * 0.3) { hurt('splash'); return; }
    } else if (L && (L.kind === 'road' || L.kind === 'pigs')) {
      if (overlap(L.items, st.x, -C * 0.25)) { hurt(L.kind === 'pigs' ? 'pig' : 'hit'); return; }
    }
    // the coquí call: each bay still holding a frog chirps now and then
    st.bays.forEach(function (b) { if (b.got) return; b.ph -= dt; if (b.ph <= 0) { b.ph = rnd(1.2, 2.6); b.call = 0.35; chirp(0.05); } b.call = Math.max(0, (b.call || 0) - dt); });
  }

  /* ---------- drawing ---------- */
  function rowY(r) { return TOP + (ROWS - 1 - r) * C; }
  function draw() {
    if (!st) return;
    g.fillStyle = '#0b1530'; g.fillRect(0, 0, W, H);
    for (var i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.3 + (i % 3) * 0.2) + ')'; g.fillRect((i * 173) % W, 4 + (i * 37) % 40, 2, 2); }   // stars over the status bar
    for (var r = 0; r < ROWS; r++) {
      var y = rowY(r);
      if (ROAD.indexOf(r) >= 0) { g.fillStyle = '#2b2b30'; g.fillRect(0, y, W, C); if (r !== 4) { g.fillStyle = '#d4af37'; for (var x = 0; x < W; x += 60) g.fillRect(x, y - 1, 30, 2); } }
      else if (STREAM.indexOf(r) >= 0) { g.fillStyle = '#123a5a'; g.fillRect(0, y, W, C); g.strokeStyle = 'rgba(160,200,230,.25)'; g.beginPath(); for (var x2 = (st.t * 30) % 40 - 40; x2 < W; x2 += 40) { g.moveTo(x2, y + 20); g.quadraticCurveTo(x2 + 10, y + 14, x2 + 20, y + 20); } g.stroke(); }
      else if (r === GOAL) { g.fillStyle = '#123a1e'; g.fillRect(0, y, W, C); }
      else { g.fillStyle = r === MED && st.N.pigs ? '#3d3020' : '#24482a'; g.fillRect(0, y, W, C); }
    }
    BAYS.forEach(function (b, i) {   // hāpuʻu fern bays; the coquí sits on a frond, its throat puffing as it calls
      var x = b * C, y = rowY(GOAL), B = st.bays[i];
      g.fillStyle = '#2f6b3a'; g.fillRect(x, y, C * 2, C);
      g.strokeStyle = '#5fb04a'; g.lineWidth = 3; for (var f = 0; f < 5; f++) { g.beginPath(); g.moveTo(x + C, y + C - 2); g.quadraticCurveTo(x + 10 + f * 15, y + 6, x + 4 + f * 18, y + 4); g.stroke(); }
      if (!B.got) drawFrog(x + C, y + C * 0.55, B.call > 0); else { g.fillStyle = '#d4af37'; g.font = 'bold 16px system-ui'; g.textAlign = 'center'; g.fillText('✓', x + C, y + 26); }
    });
    st.lanes.forEach(function (L, r) {
      if (!L) return; var y = rowY(r);
      L.items.forEach(function (it) {
        if (L.kind === 'water') { g.fillStyle = '#6b4a2b'; rr(it.x, y + 6, it.len, C - 12, 10); g.fill(); g.strokeStyle = '#8a6a48'; g.lineWidth = 2; for (var k = 12; k < it.len - 6; k += 22) { g.beginPath(); g.moveTo(it.x + k, y + 10); g.lineTo(it.x + k, y + C - 10); g.stroke(); } }
        else if (L.kind === 'pigs') { g.fillStyle = '#2b221c'; rr(it.x, y + 9, it.len, C - 18, 10); g.fill(); g.fillStyle = '#7a5a4a'; g.fillRect(L.dir > 0 ? it.x + it.len - 4 : it.x - 4, y + 15, 8, 9); }
        else {
          g.fillStyle = it.col; rr(it.x, y + 7, it.len, C - 14, 6); g.fill(); g.fillStyle = 'rgba(20,30,40,.6)'; g.fillRect(it.x + it.len * 0.3, y + 10, it.len * 0.35, C - 20);
          var hx = L.dir > 0 ? it.x + it.len : it.x, gr = g.createRadialGradient(hx, y + C / 2, 2, hx, y + C / 2, 70); gr.addColorStop(0, 'rgba(255,240,170,.55)'); gr.addColorStop(1, 'rgba(255,240,170,0)');
          g.fillStyle = gr; g.beginPath(); g.moveTo(hx, y + 10); g.lineTo(hx + L.dir * 80, y - 6); g.lineTo(hx + L.dir * 80, y + C + 6); g.lineTo(hx, y + C - 10); g.fill();
        }
      });
    });
    st.coinsOn.forEach(function (c) { if (c.got) return; var x = c.col * C + C / 2, y = rowY(c.row) + C / 2, s = 1 + Math.sin(st.t * 5) * 0.1; g.fillStyle = '#d4af37'; g.beginPath(); g.arc(x, y, 9 * s, 0, 6.283); g.fill(); g.fillStyle = '#14233a'; g.font = 'bold 10px system-ui'; g.textAlign = 'center'; g.fillText('KC', x, y + 4); });
    // Iziah, from above: ipu helmet, green shirt; blinks after a knock
    if (!(st.flash > 0 && Math.floor(st.flash * 10) % 2)) {
      var px = st.x, py = rowY(st.row) + C / 2 - (st.hopT > 0 ? Math.sin((1 - st.hopT / 0.13) * Math.PI) * 8 : 0);
      if (st.hopT > 0) py = rowY(st.fromRow) + C / 2 + (rowY(st.row) - rowY(st.fromRow)) * (1 - st.hopT / 0.13) - Math.sin((1 - st.hopT / 0.13) * Math.PI) * 8;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(px, rowY(st.row) + C - 6, 12, 4, 0, 0, 6.283); g.fill();
      g.fillStyle = '#294d2e'; g.beginPath(); g.ellipse(px, py + 4, 13, 10, 0, 0, 6.283); g.fill();
      g.fillStyle = '#c9a25a'; g.beginPath(); g.arc(px, py - 4, 9, 0, 6.283); g.fill(); g.fillStyle = '#7a5a2e'; g.fillRect(px - 9, py - 5, 18, 3);
    }
    // status bar: coquí caught, ola, coins, the night timer
    g.fillStyle = 'rgba(20,35,58,.92)'; g.fillRect(0, 0, W, 44); g.fillStyle = '#d4af37'; g.font = 'bold 18px Georgia'; g.textAlign = 'left'; g.fillText(st.N.name, 12, 28);
    g.font = 'bold 16px system-ui'; g.fillStyle = '#f6efdc'; g.fillText('Coquí ' + st.caught + '/5   Ola ' + new Array(st.lives + 1).join('♥') + '   KC ' + st.coins, 300, 28);
    var tw = 220, k = st.time / st.secs; g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(W - tw - 16, 14, tw, 16); g.fillStyle = k > 0.3 ? '#d4af37' : '#ff6a4a'; g.fillRect(W - tw - 16, 14, tw * k, 16);
    g.fillStyle = '#f6efdc'; g.textAlign = 'right'; g.fillText(Math.ceil(st.time) + ' s', W - tw - 24, 28);
    if (st.msgT > 0 && st.msg) { g.font = 'bold 20px system-ui'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,.55)'; var mw = g.measureText(st.msg).width + 30; g.fillRect(W / 2 - mw / 2, rowY(MED) + 4, mw, 32); g.fillStyle = '#ffd34d'; g.fillText(st.msg, W / 2, rowY(MED) + 27); }
  }
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); }
  function drawFrog(x, y, calling) {   // a small brown coquí with big eyes; the throat sac glows as it calls
    g.fillStyle = '#8a6a48'; g.beginPath(); g.ellipse(x, y, 9, 7, 0, 0, 6.283); g.fill();
    g.fillStyle = '#6b4a2b'; g.beginPath(); g.ellipse(x - 8, y + 4, 4, 2.5, 0.5, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(x + 8, y + 4, 4, 2.5, -0.5, 0, 6.283); g.fill();
    g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(x - 4, y - 5, 2.6, 0, 6.283); g.arc(x + 4, y - 5, 2.6, 0, 6.283); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(x - 4, y - 5, 1.2, 0, 6.283); g.arc(x + 4, y - 5, 1.2, 0, 6.283); g.fill();
    if (calling) { g.fillStyle = 'rgba(255,230,180,.85)'; g.beginPath(); g.arc(x, y + 3, 5, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(255,211,77,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 15, -2.4, -0.7); g.stroke(); }
  }

  /* ---------- loop ---------- */
  function frame(now) {
    raf = 0; if (view !== 'play' || !st) return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!st.paused && !st.over) step(dt);
    draw(); if (view === 'play') raf = requestAnimationFrame(frame);
  }
  function startLoop() { stopLoop(); last = performance.now(); draw(); raf = requestAnimationFrame(frame); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function pause() { if (!st || st.over) return; st.paused = true; $('cq-pausebox').hidden = false; $('cq-resume').focus(); }
  function resume() { if (!st) return; st.paused = false; $('cq-pausebox').hidden = true; last = performance.now(); }

  /* ---------- API ---------- */
  function isOpen() { return !!root && root.style.display === 'flex'; }
  function open(o) {
    opts = o || {}; cfg = opts.cfg || DEFAULT; if (!cfg.nights) cfg = DEFAULT; build();
    var P = prog(); diffId = cfg.difficulty[P.diff] ? P.diff : 'normal';
    root.style.display = 'flex'; showMenu();
  }
  function close() { stopLoop(); st = null; if (root) { root.style.display = 'none'; root.classList.remove('playing'); } view = 'menu'; if (opts.onClose) opts.onClose(); }
  window.CoquiPatrol = {
    open: open, close: close, isOpen: isOpen, isPlaying: function () { return isOpen() && view === 'play' && !!st && !st.paused && !st.over; },
    _debug: { stick: CQH, state: function () { return st; }, view: function () { return view; }, start: start, hop: hop, step: function (dt) { if (st && !st.over) step(dt); }, setDiff: function (d) { diffId = d; }, bays: BAYS, rows: { ROAD: ROAD, MED: MED, STREAM: STREAM, BANK: BANK, GOAL: GOAL }, C: C }
  };
})();
