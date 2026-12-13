/* Kins Lei Keiki Gymnastics: three short events for keiki (self-contained module, Canvas 2D, no libraries). v2.3
 * Kinsley runs a keiki gymnastics studio on Keawe St in Hilo. Floor (tumbling run: tap as each ring meets the circle), Beam (keep
 * your balance with left and right, strike the pose) and Trampoline (tap as you land to bounce higher, then tap at the top for a
 * trick). Every event ends with "stick the landing". No falling out: a wobble just costs a few points. Stars, not scores, for keiki.
 *
 *   KinsLei.open({ cfg, progress, onResult: function (eventId, result) { return ['reward line', ...]; }, onClose: function () {} })
 *   KinsLei.isOpen(), KinsLei.isPlaying(), KinsLei.close()
 *   progress = { stars: {}, best: {}, diff: 'keiki' }      result = { stars, score, max, diff }
 *
 * Controls: Go = Space, Enter, F or the big Go button (gamepad Ⓐ). Beam: arrow keys or A/D, or the ◀ ▶ buttons (D-pad). Esc or P pauses.
 */
(function () {
  'use strict';
  var W = 960, H = 540, FLOOR_Y = 430;
  var DEFAULT = {
    title: 'Kins Lei Keiki Gymnastics', sub: 'Coach Kinsley · Keawe St, Hilo', coach: 'Kinsley',
    events: [
      { id: 'floor', name: 'Floor · Tumbling run', how: 'Tap Go when the ring meets the circle. Then stick the landing!', reward: 10 },
      { id: 'beam', name: 'Beam · Balance walk', how: 'Keep the dot in the green with ◀ ▶. Tap Go for the pose, then stick the landing!', reward: 15 },
      { id: 'tramp', name: 'Trampoline · Bounce and trick', how: 'Tap Go as you land to bounce higher. Tap Go at the top for a trick!', reward: 20 }
    ],
    floorMoves: ['Forward roll', 'Cartwheel', 'Round-off', 'Handstand', 'Jump half turn', 'Cartwheel'],
    tricks: ['Tuck jump', 'Star jump', 'Pike jump'],
    difficulty: { keiki: { name: 'Keiki', moves: 4, ring: 1.35, beam: 0.75, win: 0.2, zone: 0.45, push: 2.6, damp: 2.2 }, pro: { name: 'Pro', moves: 6, ring: 0.95, beam: 1.15, win: 0.13, zone: 0.35, push: 3.2, damp: 1.4 } },
    lines: { perfect: 'Perfect!', good: 'Nice!', wobble: 'Little wobble. Keep going!', miss: 'Keep going, you got this!', stuck: 'Stuck it!', hop: 'Little hop. Good landing!', step: 'Step it out. Next time!',
             fall: 'Oops! Hop back up.', higher: 'Higher!', lower: 'Tap as you land!', start: { floor: 'Point your toes and have fun!', beam: 'Eyes on the end of the beam. Arms out!', tramp: 'Land in the middle and tap as you touch!' },
             end: ['Mahalo for coming to class!', 'You did your best. That is all I ask.', 'Proud of you! Come back any time.'] }
  };
  var root = null, cv = null, g = null, opts = {}, cfg = DEFAULT, view = 'menu', st = null, raf = 0, last = 0, diffId = 'keiki', actx = null, held = { l: false, r: false };
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function L(k) { return (cfg.lines && cfg.lines[k]) || DEFAULT.lines[k]; }
  function D() { return cfg.difficulty[diffId] || DEFAULT.difficulty.keiki; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- sound ---------- */
  function audio() { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } return actx; }
  function tone(f0, f1, t0, dur, vol, type) {
    var a = actx; if (!a) return; var o = a.createOscillator(), gn = a.createGain(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(gn); gn.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function chime(q) { if (!actx) return; var t = actx.currentTime; tone(660, 660, t, 0.1, 0.07, 'triangle'); tone(q > 1 ? 1320 : 990, q > 1 ? 1320 : 990, t + 0.09, 0.16, 0.07, 'triangle'); }
  function boing(h) { if (actx) tone(140 + h * 30, 320 + h * 60, actx.currentTime, 0.18, 0.06, 'sine'); }
  function soft() { if (actx) tone(330, 220, actx.currentTime, 0.18, 0.05, 'triangle'); }
  function cheer() {   // a short burst of claps
    if (!actx) return; var a = actx, n = Math.floor(a.sampleRate * 0.9), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) { var k = (i / a.sampleRate * 9) % 1; d[i] = (Math.random() * 2 - 1) * Math.max(0, 1 - k * 6) * 0.5 * (1 - i / n); }
    var s = a.createBufferSource(), f = a.createBiquadFilter(), gn = a.createGain(); f.type = 'bandpass'; f.frequency.value = 1800; gn.gain.value = 0.25; s.buffer = b; s.connect(f); f.connect(gn); gn.connect(a.destination); s.start();
  }

  /* ---------- markup + styles (scoped to #kl) ---------- */
  var CSS = '' +
    '#kl{position:fixed;inset:0;z-index:20;display:none;align-items:flex-start;justify-content:center;padding:12px;overflow:auto;background:rgba(18,20,40,.97);color:#fdf6ec;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-user-select:none;user-select:none}' +
    '#kl .kl-box{width:100%;max-width:980px;text-align:center;margin:auto}' +
    '#kl h2{font-family:Georgia,serif;color:#ffb3c7;margin:0 0 4px;font-size:28px}' +
    '#kl .kl-sub{margin:0 0 10px;opacity:.9}' +
    '#kl .kl-note{font-size:14px;opacity:.88;margin:8px auto 10px;max-width:700px;line-height:1.45}' +
    '#kl .kl-btn{min-height:48px;min-width:48px;padding:0 16px;border-radius:12px;border:2px solid #ff8fb1;background:#232845;color:#fdf6ec;font:700 16px system-ui,sans-serif;cursor:pointer}' +
    '#kl .kl-btn.alt{background:#ff8fb1;color:#1a1530}' +
    '#kl .kl-btn:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '#kl .kl-btn[aria-pressed="true"]{background:#ff8fb1;color:#1a1530}' +
    '#kl .kl-diff{display:flex;gap:6px;justify-content:center;margin:0 0 10px;flex-wrap:wrap}' +
    '#kl .kl-list{display:grid;gap:8px;max-width:640px;margin:0 auto}' +
    '#kl .kl-row{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#232845;border:1px solid rgba(255,143,177,.55);border-radius:12px;padding:8px 12px;text-align:left}' +
    '#kl .kl-row small{display:block;opacity:.85;line-height:1.35}' +
    '#kl .kl-stars{color:#ffd34d;letter-spacing:2px}' +
    '#kl .kl-actions{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px}' +
    '#kl canvas#kl-cv{display:block;width:min(960px,calc(100vw - 24px),calc((100vh - 150px) * 1.7778));height:auto;aspect-ratio:16/9;border-radius:12px;background:#f6e9d6;touch-action:none}' +
    '#kl .kl-stage{position:relative;display:inline-block}' +
    '#kl .kl-tk{position:absolute;inset:0;z-index:0;pointer-events:none}#kl .kl-tk .tk-area,#kl .kl-tk .tk-btn{pointer-events:auto}' +
    '#kl.tk-on #kl-lr,#kl.tk-on #kl-go{display:none}' +
    '#kl .kl-pause{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(18,20,40,.86);border-radius:12px}' +
    '#kl [hidden]{display:none !important}' +
    '#kl .kl-ctl{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:8px auto 0;width:min(960px,calc(100vw - 24px),calc((100vh - 150px) * 1.7778))}' +
    '#kl .kl-side{display:flex;gap:10px}' +
    '#kl .kl-side .kl-btn{min-width:88px;min-height:88px;font-size:30px;padding:0}' +
    '#kl #kl-go{min-width:150px;min-height:96px;font-size:26px;border-radius:20px}' +
    '#kl .kl-live{position:absolute;left:-9999px}' +
    '#kl.playing{align-items:center;touch-action:none}' +
    '@media (max-height:500px){#kl h2{font-size:22px}#kl .kl-side .kl-btn{min-width:70px;min-height:70px}#kl #kl-go{min-height:72px}}';
  function build() {
    if (root) return;
    var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    root = el('div'); root.id = 'kl'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'kl-h');
    root.innerHTML = '<div class="kl-box">' +
      '<div id="kl-menu"><h2 id="kl-h"></h2><p class="kl-sub" id="kl-sub"></p>' +
      '<div class="kl-diff" id="kl-diff" role="group" aria-label="Level"></div><div class="kl-list" id="kl-events"></div>' +
      '<p class="kl-note">Three short events. Earn up to three stars in each. Go is Space, Enter or F, the big Go button, or Ⓐ on a gamepad. On the beam, use the arrow keys, ◀ ▶ or the D-pad.</p>' +
      '<div class="kl-actions"><button class="kl-btn" id="kl-close" type="button">Leave the studio</button></div></div>' +
      '<div id="kl-play" hidden><div class="kl-stage"><canvas id="kl-cv" width="' + W + '" height="' + H + '" role="img" aria-label="Kins Lei studio: the gymnast, the coach and the event"></canvas>' +
      '<div class="kl-pause" id="kl-pausebox" hidden><div><h2>Paused</h2><div class="kl-actions"><button class="kl-btn alt" id="kl-resume" type="button">Keep going</button>' +
      '<button class="kl-btn" id="kl-quit" type="button">Back to the events</button></div></div></div></div>' +
      '<div class="kl-ctl"><div class="kl-side" id="kl-lr"><button class="kl-btn" id="kl-l" type="button" aria-label="Lean left">◀</button><button class="kl-btn" id="kl-r" type="button" aria-label="Lean right">▶</button></div>' +
      '<button class="kl-btn" id="kl-pause" type="button">Pause</button><button class="kl-btn alt" id="kl-go" type="button">Go!</button></div>' +
      '<p class="kl-live" id="kl-live" aria-live="polite"></p></div>' +
      '<div id="kl-result" hidden><h2 id="kl-rh"></h2><div id="kl-rbody"></div><div class="kl-actions" id="kl-ract"></div></div></div>';
    document.body.appendChild(root);
    cv = $('kl-cv'); g = cv.getContext('2d');
    $('kl-close').addEventListener('click', close);
    $('kl-pause').addEventListener('click', pause); $('kl-resume').addEventListener('click', resume);
    $('kl-quit').addEventListener('click', function () { stopLoop(); showMenu(); });
    $('kl-go').addEventListener('pointerdown', function (e) { e.preventDefault(); go(); });
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); if (st && st.ev !== 'beam') go(); });   // tap anywhere on the picture = Go (not on the beam, where thumbs rest on ◀ ▶)
    [['kl-l', 'l'], ['kl-r', 'r']].forEach(function (q) {
      var b = $(q[0]); b.addEventListener('pointerdown', function (e) { e.preventDefault(); held[q[1]] = true; });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { b.addEventListener(ev, function () { held[q[1]] = false; }); });
    });
    var tk = tkMount('.kl-stage', 'kl-pausebox');   // v4.6 touch: the thumbstick leans left and right; a round Go! button
    if (tk) { tk.TK.stick(tk.w, { area: { x0: 0, x1: 0.42, y0: 0.25, y1: 1 }, size: 140, label: 'Lean', hint: '◀ lean ▶', onMove: function (x) { held.l = x < -0.3; held.r = x > 0.3; } });
      tk.TK.button(tk.w, { label: 'Go!', aria: 'Go', size: 104, right: 18, bottom: 18, onDown: function () { go(); } }); }
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKeyUp, true);
    document.addEventListener('visibilitychange', function () { if (document.hidden && view === 'play' && st && !st.paused) pause(); });
  }
  function tkMount(stageSel, pauseId) {   // v4.6: the TouchKit layer over the picture (touch devices only), under the pause box
    var TK = window.TouchKit; if (!TK || !TK.isTouch()) return null; var stage = root.querySelector(stageSel), pb = $(pauseId), w = document.createElement('div'); w.className = stageSel.slice(1).replace('-stage', '-tk');
    if (pb && pb.parentNode === stage) stage.insertBefore(w, pb); else stage.appendChild(w); root.classList.add('tk-on'); return { TK: TK, w: w };
  }
  function onKey(e) {
    if (!isOpen()) return; var c = e.code;
    if (view === 'play') {
      if (c === 'Space' || c === 'Enter' || c === 'KeyF') { e.preventDefault(); if (!e.repeat) go(); }
      else if (c === 'ArrowLeft' || c === 'KeyA') { e.preventDefault(); held.l = true; }
      else if (c === 'ArrowRight' || c === 'KeyD') { e.preventDefault(); held.r = true; }
      else if (c === 'Escape' || c === 'KeyP') { e.preventDefault(); if (st && st.paused) resume(); else pause(); }
      e.stopPropagation();
    } else if (c === 'Escape') { e.preventDefault(); e.stopPropagation(); if (view === 'result') showMenu(); else close(); }
    else e.stopPropagation();
  }
  function onKeyUp(e) { if (!isOpen()) return; if (e.code === 'ArrowLeft' || e.code === 'KeyA') held.l = false; if (e.code === 'ArrowRight' || e.code === 'KeyD') held.r = false; }

  /* ---------- menu + result ---------- */
  function setView(v) { view = v; $('kl-menu').hidden = v !== 'menu'; $('kl-play').hidden = v !== 'play'; $('kl-result').hidden = v !== 'result'; root.classList.toggle('playing', v === 'play'); }
  function prog() { var P = opts.progress = opts.progress || {}; P.stars = P.stars || {}; P.best = P.best || {}; return P; }
  function starStr(n) { return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n); }
  function showMenu() {
    setView('menu'); var P = prog();
    $('kl-h').textContent = cfg.title || DEFAULT.title; $('kl-sub').textContent = cfg.sub || DEFAULT.sub;
    var dz = $('kl-diff'); dz.innerHTML = '';
    Object.keys(cfg.difficulty).forEach(function (id) {
      var b = el('button', 'kl-btn', cfg.difficulty[id].name); b.type = 'button'; b.setAttribute('aria-pressed', id === diffId ? 'true' : 'false');
      b.addEventListener('click', function () { diffId = id; P.diff = id; showMenu(); }); dz.appendChild(b);
    });
    var list = $('kl-events'); list.innerHTML = '';
    cfg.events.forEach(function (E) {
      var row = el('div', 'kl-row'), info = el('div'), s = P.stars[E.id] | 0;
      info.appendChild(el('b', null, E.name)); var sm = el('small', null, E.how + ' '); var sp = el('span', 'kl-stars', starStr(s)); sp.setAttribute('aria-label', s + ' of 3 stars'); sm.appendChild(sp);
      if (!s) sm.appendChild(document.createTextNode('  First stars: +' + E.reward + ' KC')); info.appendChild(sm);
      var b = el('button', 'kl-btn alt', 'Start'); b.type = 'button'; b.setAttribute('data-event', E.id); b.addEventListener('click', function () { start(E.id); });
      row.appendChild(info); row.appendChild(b); list.appendChild(row);
    });
    setTimeout(function () { var f = root.querySelector('#kl-events button'); if (f) f.focus(); }, 30);
  }
  function finish() {
    stopLoop(); var max = st.max, sc = Math.max(0, Math.round(st.score)), k = sc / max, stars = k >= 0.82 ? 3 : k >= 0.55 ? 2 : 1, P = prog(), E = st.E;
    var r = { stars: stars, score: sc, max: max, diff: diffId }, firstStars = !(P.stars[E.id] | 0);
    P.stars[E.id] = Math.max(P.stars[E.id] | 0, stars); P.best[E.id] = Math.max(P.best[E.id] | 0, sc);
    var lines = opts.onResult ? (opts.onResult(E.id, r, firstStars) || []) : [];
    setView('result'); $('kl-rh').textContent = E.name + '  ' + starStr(stars);
    var body = $('kl-rbody'); body.innerHTML = '';
    var endL = L('end'), coach = cfg.coach || 'Kinsley';
    body.appendChild(el('p', 'kl-sub', coach + ': "' + endL[Math.floor(Math.random() * endL.length)] + '"'));
    body.appendChild(el('p', null, 'Points: ' + sc + ' of ' + max + (diffId === 'pro' ? ' (Pro)' : '')));
    lines.forEach(function (t) { body.appendChild(el('p', null, t)); });
    var act = $('kl-ract'); act.innerHTML = '';
    var a = el('button', 'kl-btn alt', 'Go again'); a.type = 'button'; a.addEventListener('click', function () { start(E.id); }); act.appendChild(a);
    var m = el('button', 'kl-btn', 'Back to the events'); m.type = 'button'; m.addEventListener('click', showMenu); act.appendChild(m);
    cheer(); setTimeout(function () { a.focus(); }, 30);
    return r;
  }

  /* ---------- the events ---------- */
  function say(t, live) { st.msg = t; st.msgT = 1.4; if (live !== false) $('kl-live').textContent = t; }
  function start(id) {
    audio(); var E = cfg.events.filter(function (q) { return q.id === id; })[0]; if (!E) return; var d = D();
    st = { ev: id, E: E, t: 0, score: 0, max: 100, msg: '', msgT: 0, paused: false, over: false, x: 170, y: FLOOR_Y, rot: 0, pose: 'stand', flip: 1, anim: null, phase: 'ready', readyT: 2.2, coachSay: L('start')[id] || '' };
    if (id === 'floor') { st.moves = cfg.floorMoves.slice(0, d.moves); st.i = 0; st.max = d.moves * 20 + 20; st.stepX = 560 / d.moves; }
    if (id === 'beam') { st.x = 230; st.y = 330; st.p = 0; st.secs = 20; st.b = 0; st.bv = 0; st.inZone = 0; st.posed = false; st.falls = 0; st.max = 100; }
    if (id === 'tramp') { st.x = W / 2; st.y = 380; st.vy = 0; st.lvl = 1; st.bounces = 0; st.nb = diffId === 'pro' ? 11 : 9; st.contact = 0.18; st.lastTap = -9; st.trick = 0; st.trickOn = false; st.max = st.nb * 6 + 3 * 15 + 20; }
    setView('play'); $('kl-lr').style.visibility = id === 'beam' ? 'visible' : 'hidden'; $('kl-pausebox').hidden = true; held.l = held.r = false;
    $('kl-live').textContent = E.name + '. ' + E.how; startLoop();
  }
  // Floor: a ring shrinks onto the circle above the gymnast; tap when they meet
  function cueStart() { st.cue = { r: 92, t: 0, dur: D().ring }; st.phase = 'cue'; }
  function landStart() { st.phase = 'land'; st.needle = 0; st.nT = 0; say('Stick the landing! Tap Go when the needle is in the middle.', true); }
  function landTap() {
    var n = Math.abs(st.needle), pts = n < 0.18 ? 20 : n < 0.45 ? 12 : 4; st.score += pts; st.pose = 'v'; st.phase = 'done'; st.doneT = 1.3;
    say(pts === 20 ? L('stuck') : pts === 12 ? L('hop') : L('step')); if (pts >= 12) chime(pts === 20 ? 2 : 1); else soft();
  }
  function go() {
    if (!st || st.paused || st.over || view !== 'play') return; audio();
    if (st.phase === 'ready') return;
    if (st.phase === 'land') { landTap(); return; }
    if (st.ev === 'floor' && st.phase === 'cue') {
      var off = Math.abs(st.cue.r - 26), pts = off < 8 ? 20 : off < 20 ? 12 : 4;
      st.score += pts; say(pts === 20 ? L('perfect') : pts === 12 ? L('good') : L('wobble')); if (pts > 4) chime(pts === 20 ? 2 : 1); else soft();
      doMove(st.moves[st.i], pts > 4); return;
    }
    if (st.ev === 'beam' && st.phase === 'cue') { var o2 = Math.abs(st.cue.r - 26), p2 = o2 < 8 ? 20 : o2 < 20 ? 12 : 4; st.score += p2; st.posed = true; st.pose = 'arabesque'; st.poseT = 1.2; st.phase = 'walk'; say(p2 === 20 ? 'Beautiful arabesque!' : p2 === 12 ? 'Nice pose!' : L('wobble')); if (p2 > 4) chime(p2 === 20 ? 2 : 1); else soft(); return; }
    if (st.ev === 'tramp') {
      if (st.trickOn) { var pk = Math.abs(st.vy) < 260; st.score += pk ? 15 : 3; st.trickOn = false; st.anim = { kind: cfg.tricks[st.trick] || 'Tuck jump', t: 0, dur: 0.55 }; say(pk ? cfg.tricks[st.trick] + '!' : 'Almost! Tap right at the top.'); st.trick++; if (pk) chime(2); else soft(); return; }
      st.lastTap = st.t;
    }
  }
  function doMove(name, clean) { st.anim = { kind: clean ? name : 'Wobble', t: 0, dur: clean ? 0.85 : 0.6, x0: st.x }; st.phase = 'move'; $('kl-live').textContent = name; }
  function step(dt) {
    st.t += dt; if (st.msgT > 0) st.msgT -= dt;
    if (st.phase === 'ready') { st.readyT -= dt; if (st.readyT <= 0) { if (st.ev === 'floor') cueStart(); else if (st.ev === 'beam') st.phase = 'walk'; else { st.phase = 'air'; st.vy = -bounceV(1); boing(1); } } }
    if (st.phase === 'land') { st.nT += dt; st.needle = Math.sin(st.nT * (diffId === 'pro' ? 4.2 : 3)) ; }
    if (st.phase === 'done') { st.doneT -= dt; if (st.doneT <= 0) { st.over = true; finish(); } return; }
    if (st.ev === 'floor') stepFloor(dt); else if (st.ev === 'beam') stepBeam(dt); else stepTramp(dt);
  }
  function stepFloor(dt) {
    if (st.phase === 'cue') { st.cue.t += dt; st.cue.r = 92 - 92 * (st.cue.t / st.cue.dur); st.pose = 'run'; st.x += 0.3 * st.stepX * dt / st.cue.dur; if (st.cue.r < 0) { say(L('miss')); doMove(st.moves[st.i], false); } }
    else if (st.phase === 'move') {
      var A = st.anim; A.t += dt; var k = Math.min(1, A.t / A.dur); st.x = A.x0 + 0.7 * st.stepX * k;
      if (k >= 1) { st.anim = null; st.rot = 0; st.flip = 1; st.y = FLOOR_Y; st.i++; if (st.i >= st.moves.length) landStart(); else cueStart(); }
    }
  }
  function stepBeam(dt) {
    if (st.phase !== 'walk' && st.phase !== 'cue') return;
    if (st.phase === 'cue') { st.cue.t += dt; st.cue.r = 92 - 92 * (st.cue.t / st.cue.dur); if (st.cue.r < 0) { st.phase = 'walk'; st.posed = true; say(L('miss')); } return; }   // the pose: balance holds still
    var d = D(), push = (held.r ? 1 : 0) - (held.l ? 1 : 0);
    // the wobble: a gentle push that wanders, plus a lean that grows if you let it go
    st.wob = (st.wob || 0) + (Math.random() - 0.5) * 6 * dt; st.wob = clamp(st.wob, -1, 1);
    st.bv += (st.wob * 0.9 * d.beam + st.b * 1.6 * d.beam + push * (d.push || 3.2) - st.bv * (d.damp || 1.4)) * dt; st.b += st.bv * dt;   // ◀ moves the dot left, ▶ right
    if (Math.abs(st.b) < (d.zone || 0.35)) st.inZone += dt;
    if (Math.abs(st.b) > 1) { st.falls++; st.score -= 8; st.b = 0; st.bv = 0; st.wob = 0; say(L('fall')); soft(); st.hopT = 0.6; }
    if (st.hopT > 0) { st.hopT -= dt; return; }
    st.p += dt / st.secs; st.x = 230 + 500 * st.p; st.pose = st.poseT > 0 ? 'arabesque' : 'balance'; if (st.poseT > 0) st.poseT -= dt;
    if (!st.posed && st.p >= 0.5 && st.phase === 'walk') { st.phase = 'cue'; st.cue = { r: 92, t: 0, dur: D().ring * 1.1 }; say('Pose! Tap Go when the ring meets the circle.', true); }
    if (st.p >= 1) { st.score += Math.round(60 * clamp(st.inZone / (st.secs * 0.9), 0, 1)); st.x = 760; st.y = FLOOR_Y; st.rot = 0; landStart(); }
  }
  function bounceV(lvl) { return Math.sqrt(2 * 1800 * (50 + 30 * lvl)); }
  function stepTramp(dt) {
    if (st.phase === 'land') return;
    var bed = 380;
    if (st.anim) { st.anim.t += dt; if (st.anim.t >= st.anim.dur) st.anim = null; }
    if (st.phase === 'air') {
      st.vy += 1800 * dt; st.y += st.vy * dt;
      if (!st.trickOn && st.lvl >= 3 && st.trick < 3 && st.vy > -520 && st.vy < -200 && !st.anim && st.bounces >= 2 && !st.trickAsked) { st.trickOn = true; st.trickAsked = true; say((cfg.tricks[st.trick] || 'Trick') + ' at the top! Tap Go.', true); }
      if (st.trickOn && st.vy > 380) { st.trickOn = false; st.score += 0; say('Almost! Tap right at the top.'); st.trick++; }
      if (st.y >= bed) { st.y = bed; st.phase = 'contact'; st.ct = 0; st.trickAsked = false; }
    } else if (st.phase === 'contact') {
      st.ct += dt; st.dip = Math.sin(Math.min(1, st.ct / st.contact) * Math.PI) * 22;
      if (st.ct >= st.contact) {
        var w = D().win, good = st.t - st.lastTap < w + st.contact && st.lastTap > -9;
        st.bounces++; st.dip = 0;
        if (st.bounces >= st.nb) { st.pose = 'stand'; landStart(); return; }
        if (good) { st.lvl = Math.min(5, st.lvl + 1); st.score += 6; say(L('higher')); } else { st.lvl = Math.max(1, st.lvl - 1); if (st.bounces > 1) say(L('lower')); }
        st.lastTap = -9; st.phase = 'air'; st.vy = -bounceV(st.lvl); boing(st.lvl);
      }
    }
  }

  /* ---------- drawing ---------- */
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); }
  function room() {
    g.fillStyle = '#f6e9d6'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#efdcc2'; for (var i = 0; i < W; i += 80) g.fillRect(i, 60, 40, FLOOR_Y - 60);   // wall panels
    g.fillStyle = '#1f3557'; g.fillRect(0, 0, W, 54);
    var cols = ['#ff8fb1', '#ffd34d', '#ffffff', '#ff6f91', '#f6a6c1'];   // a lei of flowers across the top
    for (var x = 20; x < W; x += 26) { var yy = 54 + Math.sin(x / W * Math.PI) * 26; g.fillStyle = cols[(x / 26 | 0) % cols.length]; g.beginPath(); g.arc(x, yy, 11, 0, 6.283); g.fill(); g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.arc(x, yy, 4, 0, 6.283); g.fill(); }
    g.fillStyle = '#ffd34d'; g.font = 'bold 26px Georgia,serif'; g.textAlign = 'center'; g.fillText(cfg.title || DEFAULT.title, W / 2, 37);
    g.fillStyle = '#3b6fb6'; g.fillRect(0, FLOOR_Y + 10, W, H - FLOOR_Y - 10); g.fillStyle = '#4a82cc'; for (var m = 0; m < W; m += 120) g.fillRect(m, FLOOR_Y + 10, 2, H);
  }
  // A simple gymnast: head, body, two arms, two legs. Angles are from straight down, in the body's own frame.
  var POSES = {
    stand: [-0.15, 0.15, -0.06, 0.06, 1], v: [-2.6, 2.6, -0.08, 0.08, 1], star: [-2.2, 2.2, -0.62, 0.62, 1], tuck: [1.2, 1.0, 1.7, 1.5, 0.55],
    pike: [1.45, 1.35, 1.5, 1.42, 1], arabesque: [-1.6, 1.6, -1.45, 0.02, 1], balance: [-1.55, 1.55, -0.12, 0.12, 1], hand: [-2.95, 2.95, -0.05, 0.05, 1], wobble: [-2.1, 1.0, -0.2, 0.3, 1]
  };
  function gymnast(x, y, rot, pose, t, flip, color) {
    var P = POSES[pose] || POSES.stand, aL = P[0], aR = P[1], lL = P[2], lR = P[3], ls = P[4];
    if (pose === 'run') { var s = Math.sin(t * 14); aL = 0.9 * s; aR = -0.9 * s; lL = 0.65 * s; lR = -0.65 * s; ls = 1; }
    if (pose === 'balance') { var s2 = Math.sin(t * 5); lL = 0.25 * s2; lR = -0.25 * s2; }
    g.save(); g.translate(x, y); g.scale(flip || 1, 1); g.rotate(rot || 0);
    g.lineCap = 'round'; g.lineWidth = 9; g.strokeStyle = '#7a4a2e';
    function limb(ox, oy, a, len) { g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.sin(a) * len, oy + Math.cos(a) * len); g.stroke(); }
    limb(-4, 0, lL, 40 * ls); limb(4, 0, lR, 40 * ls);   // legs from the hips (0, 0)
    g.fillStyle = color || '#ff6f91'; rr(-11, -40, 22, 44, 9); g.fill();   // leotard
    g.strokeStyle = '#7a4a2e'; g.lineWidth = 7; limb(-9, -34, aL, 30); limb(9, -34, aR, 30);
    g.fillStyle = '#8a5a3a'; g.beginPath(); g.arc(0, -53, 11, 0, 6.283); g.fill();   // head
    g.fillStyle = '#1d1410'; g.beginPath(); g.arc(0, -56, 11, Math.PI, 6.283); g.fill(); g.beginPath(); g.arc(-10, -50, 5, 0, 6.283); g.fill();   // hair in a bun
    g.restore();
  }
  function coach() {   // Coach Kinsley at the side of the mat, clapping when you do well
    var x = 70, y = FLOOR_Y + 4, clap = st.msgT > 0 ? Math.abs(Math.sin(st.t * 12)) : 0;
    g.save(); g.translate(x, y); g.lineCap = 'round'; g.strokeStyle = '#6a4028'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(-6, 0); g.lineTo(-8, 52); g.moveTo(6, 0); g.lineTo(8, 52); g.stroke();
    g.fillStyle = '#1fb5a8'; rr(-15, -56, 30, 60, 10); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 10px system-ui'; g.textAlign = 'center'; g.fillText('COACH', 0, -30);
    g.strokeStyle = '#6a4028'; g.lineWidth = 8; g.beginPath(); g.moveTo(-12, -48); g.lineTo(-4 - clap * 6, -24); g.moveTo(12, -48); g.lineTo(4 + clap * 6, -24); g.stroke();
    g.fillStyle = '#7a4a2e'; g.beginPath(); g.arc(0, -70, 13, 0, 6.283); g.fill(); g.fillStyle = '#2a1d14'; g.beginPath(); g.arc(0, -73, 13, Math.PI, 6.283); g.fill(); g.beginPath(); g.ellipse(14, -66, 5, 13, 0.3, 0, 6.283); g.fill();
    g.restore();
  }
  function ring(x, y, r) {
    g.lineWidth = 5; g.strokeStyle = '#2fa36b'; g.beginPath(); g.arc(x, y, 26, 0, 6.283); g.stroke();
    g.strokeStyle = r > 34 || r < 18 ? '#ff6f91' : '#ffd34d'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, Math.max(1, r), 0, 6.283); g.stroke();
    g.fillStyle = '#1a1530'; g.font = 'bold 14px system-ui'; g.textAlign = 'center'; g.fillText('GO', x, y + 5);
  }
  function needle() {
    var x = W / 2, y = 104, w = 360; g.fillStyle = 'rgba(26,21,48,.85)'; rr(x - w / 2 - 14, y - 34, w + 28, 74, 14); g.fill();
    g.fillStyle = '#ff6f91'; g.fillRect(x - w / 2, y, w, 14); g.fillStyle = '#ffd34d'; g.fillRect(x - w * 0.225, y, w * 0.45, 14); g.fillStyle = '#2fa36b'; g.fillRect(x - w * 0.09, y, w * 0.18, 14);
    var nx = x + st.needle * w / 2; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(nx, y - 4); g.lineTo(nx - 9, y - 20); g.lineTo(nx + 9, y - 20); g.fill();
    g.font = 'bold 18px system-ui'; g.textAlign = 'center'; g.fillText('Stick the landing!', x, y + 34);
  }
  function draw() {
    if (!st) return; room(); var t = st.t, A = st.anim;
    if (st.ev === 'beam') {   // the beam on its legs
      g.fillStyle = '#c99a62'; g.fillRect(200, 336, 560, 14); g.fillStyle = '#8a6a48'; g.fillRect(250, 350, 10, FLOOR_Y + 10 - 350); g.fillRect(700, 350, 10, FLOOR_Y + 10 - 350);
      var bx = W - 170, by = 470; g.fillStyle = 'rgba(26,21,48,.85)'; rr(bx - 130, by - 22, 260, 44, 12); g.fill();   // the balance meter
      g.fillStyle = '#ff6f91'; g.fillRect(bx - 110, by - 6, 220, 12); var zw = (D().zone || 0.35) * 110; g.fillStyle = '#2fa36b'; g.fillRect(bx - zw, by - 6, zw * 2, 12);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(bx + clamp(st.b, -1, 1) * 110, by, 9, 0, 6.283); g.fill();
    }
    if (st.ev === 'tramp') {
      var dip = st.dip || 0; g.fillStyle = '#2b5fa8'; rr(W / 2 - 200, 384, 400, 16, 8); g.fill();
      g.strokeStyle = '#111'; g.lineWidth = 6; g.beginPath(); g.moveTo(W / 2 - 180, 388); g.quadraticCurveTo(W / 2, 388 + dip * 2, W / 2 + 180, 388); g.stroke();
      g.strokeStyle = '#555'; g.lineWidth = 6; g.beginPath(); g.moveTo(W / 2 - 170, 398); g.lineTo(W / 2 - 190, FLOOR_Y + 10); g.moveTo(W / 2 + 170, 398); g.lineTo(W / 2 + 190, FLOOR_Y + 10); g.stroke();
      for (var lv = 1; lv <= 5; lv++) { g.fillStyle = lv <= st.lvl ? '#ffd34d' : 'rgba(26,21,48,.25)'; rr(W - 60, 380 - lv * 44, 30, 36, 8); g.fill(); }
      g.fillStyle = '#1a1530'; g.font = 'bold 14px system-ui'; g.textAlign = 'center'; g.fillText('HEIGHT', W - 45, 400);
    }
    // the gymnast
    var x = st.x, y = st.y, rot = 0, pose = st.pose, flip = 1;
    if (st.ev === 'floor' && A) {
      var k = Math.min(1, A.t / A.dur);
      if (A.kind === 'Forward roll') { pose = 'tuck'; rot = k * 6.283; y = FLOOR_Y - 26 * Math.sin(k * Math.PI) + 18; }
      else if (A.kind === 'Cartwheel') { pose = 'star'; rot = k * 6.283; y = FLOOR_Y - 34 * Math.sin(k * Math.PI); }
      else if (A.kind === 'Round-off') { pose = k < 0.75 ? 'star' : 'v'; rot = Math.min(1, k / 0.75) * 6.283; flip = k > 0.5 ? -1 : 1; y = FLOOR_Y - 34 * Math.sin(Math.min(1, k / 0.75) * Math.PI); }
      else if (A.kind === 'Handstand') { pose = 'hand'; rot = k < 0.3 ? k / 0.3 * Math.PI : k < 0.7 ? Math.PI : Math.PI + (k - 0.7) / 0.3 * Math.PI; y = FLOOR_Y - (k > 0.15 && k < 0.85 ? 34 : 34 * Math.sin(k * Math.PI)); }
      else if (A.kind === 'Jump half turn') { pose = 'v'; y = FLOOR_Y - 70 * Math.sin(k * Math.PI); flip = Math.cos(k * Math.PI) || 0.01; }
      else { pose = 'wobble'; rot = Math.sin(k * 18) * 0.18; }
    }
    if (st.ev === 'beam') { y = st.hopT > 0 ? FLOOR_Y : 296; rot = st.hopT > 0 ? 0 : clamp(st.b, -1.2, 1.2) * 0.45; }
    if (st.ev === 'tramp') { pose = st.phase === 'contact' ? 'stand' : 'v'; y = st.y + (st.dip || 0) - 44; if (A) { var nm = A.kind; pose = /Tuck/.test(nm) ? 'tuck' : /Star/.test(nm) ? 'star' : 'pike'; } }
    if (st.phase === 'land' || st.phase === 'done') { pose = st.phase === 'done' ? 'v' : 'stand'; rot = 0; if (st.ev !== 'tramp') y = FLOOR_Y; }
    gymnast(x, y, rot, pose, t, flip, '#ff6f91');
    coach();
    if (st.phase === 'cue' && st.cue) ring(st.x + 110, st.ev === 'beam' ? 280 : FLOOR_Y - 70, st.cue.r);
    if (st.trickOn) ring(st.x + 100, st.y - 60, 26 + Math.min(60, Math.abs(st.vy) / 8));
    if (st.phase === 'land' || st.phase === 'done' && st.needle !== undefined) needle();
    if (st.phase === 'ready') {   // Kinsley's tip before each event
      g.font = 'bold 17px system-ui'; var cl = (cfg.coach || 'Kinsley') + ': "' + st.coachSay + '"', bw = Math.max(360, g.measureText(cl).width + 40);
      g.fillStyle = 'rgba(26,21,48,.85)'; rr(W / 2 - bw / 2, 130, bw, 92, 14); g.fill(); g.textAlign = 'center';
      g.fillStyle = '#ffd34d'; g.font = 'bold 26px Georgia,serif'; g.fillText(st.E.name.split(' · ')[0] + ': get ready!', W / 2, 168); g.fillStyle = '#fff'; g.font = 'bold 17px system-ui'; g.fillText(cl, W / 2, 202);
    }
    if (st.msgT > 0 && st.msg) { g.font = 'bold 22px system-ui'; g.textAlign = 'center'; var mw = Math.min(W - 40, g.measureText(st.msg).width + 30); g.fillStyle = 'rgba(26,21,48,.8)'; var my = st.ev === 'tramp' ? 452 : 158; rr(W / 2 - mw / 2, my, mw, 40, 12); g.fill(); g.fillStyle = '#fff'; g.fillText(st.msg, W / 2, my + 28); }
    g.fillStyle = '#1a1530'; g.font = 'bold 16px system-ui'; g.textAlign = 'left'; g.fillText(st.E.name, 16, 112);
    if (st.ev === 'floor') g.fillText('Move ' + Math.min(st.i + 1, st.moves.length) + ' of ' + st.moves.length + (st.moves[st.i] ? ': ' + st.moves[st.i] : ''), 16, 134);
    if (st.ev === 'tramp') g.fillText('Bounce ' + Math.min(st.bounces + 1, st.nb) + ' of ' + st.nb, 16, 134);
    if (st.ev === 'beam') { g.fillText('Beam ' + Math.round(st.p * 100) + '%', 16, 134); }
  }

  /* ---------- loop ---------- */
  function frame(now) {
    raf = 0; if (view !== 'play' || !st) return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!st.paused && !st.over) step(dt);
    if (view === 'play') { draw(); raf = requestAnimationFrame(frame); }
  }
  function startLoop() { stopLoop(); last = performance.now(); draw(); raf = requestAnimationFrame(frame); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function pause() { if (!st || st.over) return; st.paused = true; held.l = held.r = false; $('kl-pausebox').hidden = false; $('kl-resume').focus(); }
  function resume() { if (!st) return; st.paused = false; $('kl-pausebox').hidden = true; last = performance.now(); }

  /* ---------- API ---------- */
  function isOpen() { return !!root && root.style.display === 'flex'; }
  function open(o) {
    opts = o || {}; cfg = opts.cfg && opts.cfg.events ? opts.cfg : DEFAULT; ['difficulty', 'lines', 'floorMoves', 'tricks'].forEach(function (k) { if (!cfg[k]) cfg[k] = DEFAULT[k]; }); build();
    var P = prog(); diffId = cfg.difficulty[P.diff] ? P.diff : 'keiki';
    root.style.display = 'flex'; showMenu();
  }
  function close() { stopLoop(); st = null; if (root) { root.style.display = 'none'; root.classList.remove('playing'); } view = 'menu'; if (opts.onClose) opts.onClose(); }
  window.KinsLei = {
    open: open, close: close, isOpen: isOpen, isPlaying: function () { return isOpen() && view === 'play' && !!st && !st.paused && !st.over; },
    _debug: { state: function () { return st; }, view: function () { return view; }, start: start, go: go, held: held, step: function (dt) { if (st && !st.over) step(dt); }, setDiff: function (d) { diffId = d; } }
  };
})();
