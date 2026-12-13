/* Kona Fun for Explore the ʻĀina (v3.1): four short games on the Kona side, each with something to learn.
   KonaFun.open({ game: 'kayak' | 'sail' | 'kart' | 'fish', cfg: STORY.kona, progress: save.kona, onStart(game) -> bool, onResult(game, r), onClose })
   Kayaking (Kailua Bay): paddle the buoys in order; give honu 10 ft (3 m) and spinner dolphins 50 yd (46 m).
   Sailing (waʻa kaulua): the wind pushes you; you can't sail straight into it, so zigzag to the upwind mark.
   Kart (Kona Kart Track): three laps, stay on the track, boost strips.
   Fishing (Kailua Pier): cast, wait for the bite, reel without snapping the line; small ones go back.
   Canvas 2D with big touch buttons, keyboard (arrows / WASD, Space, P), pause, and a live region for screen readers. */
(function () {
  'use strict';
  var W = 960, H = 540, PX = 10;   // 10 canvas pixels to a metre
  var root = null, cv = null, g = null, opts = {}, cfg = {}, game = null, view = 'menu', st = null, raf = 0, last = 0;
  var held = { left: false, right: false, go: false, back: false }, keys = { left: false, right: false, go: false, back: false }, goTap = false;
  var reduce = false; try { reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
  function rng(seed) { var a = seed | 0; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function C(k) { return (cfg && cfg[k]) || {}; }
  function announce(t) { var l = $('kf-live'); if (l) { l.textContent = ''; setTimeout(function () { l.textContent = t; }, 30); } }
  function say(t, secs) { if (!st) return; st.msg = t; st.msgT = secs || 2.6; announce(t); }
  function down(k) { return held[k] || keys[k]; }

  /* ---------- markup + styles (scoped to #kf) ---------- */
  var CSS = '' +
    '#kf{position:fixed;inset:0;z-index:20;display:none;align-items:center;justify-content:center;padding:12px;overflow:auto;background:rgba(10,18,32,.95);color:#f6efdc;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;touch-action:manipulation}' +
    '#kf .kf-box{width:100%;max-width:980px;text-align:center}' +
    '#kf h2{font-family:Georgia,serif;color:#d4af37;margin:0 0 4px;font-size:28px}' +
    '#kf .kf-sub{margin:0 0 10px;opacity:.85}' +
    '#kf .kf-note{font-size:15px;opacity:.9;margin:6px auto 12px;max-width:660px;line-height:1.5}' +
    '#kf .kf-btn{min-height:48px;min-width:48px;padding:0 18px;border-radius:10px;border:2px solid #d4af37;background:#14233a;color:#f6efdc;font:600 16px system-ui,sans-serif;cursor:pointer}' +
    '#kf .kf-btn.alt{background:#d4af37;color:#14233a}' +
    '#kf .kf-btn:disabled{opacity:.45;cursor:default}' +
    '#kf .kf-btn:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '#kf .kf-actions{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px}' +
    '#kf canvas{display:block;margin:0 auto;width:min(960px,calc(100vw - 24px),calc((100vh - 210px) * 1.7778));height:auto;aspect-ratio:16/9;border-radius:12px;background:#2a7fb0;touch-action:none}' +
    '#kf .kf-ctl{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:10px auto 0;width:min(960px,calc(100vw - 24px),max(560px,calc((100vh - 210px) * 1.7778)))}' +
    '#kf .kf-ctl .grp{display:flex;gap:12px}' +
    '#kf .kf-ctl .kf-btn{min-height:88px;min-width:112px;font-size:22px;font-weight:800;border-radius:18px;border-width:3px;touch-action:none;-webkit-user-select:none;user-select:none}' +
    '#kf .kf-ctl #kf-pause{min-height:56px;min-width:84px;font-size:17px;border-radius:12px}' +
    '#kf .kf-ctl .kf-btn.on{background:#d4af37;color:#14233a}' +
    '#kf .kf-stage{position:relative;display:inline-block}' +
    '#kf .kf-tk{position:absolute;inset:0;z-index:0;pointer-events:none}#kf .kf-tk .tk-area,#kf .kf-tk .tk-btn{pointer-events:auto}' +
    '#kf.tk-on .kf-ctl .grp{display:none}' +
    '#kf .kf-pausebox{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(10,18,32,.8);border-radius:12px}' +
    '#kf [hidden]{display:none!important}' +
    '#kf .kf-live{position:absolute;left:-9999px}' +
    '#kf .kf-res p{margin:4px 0}' +
    '@media (max-height:500px){#kf h2{font-size:22px}#kf .kf-ctl .kf-btn{min-height:68px;min-width:88px;font-size:18px}#kf canvas,#kf .kf-ctl{width:min(960px,calc(100vw - 24px),calc((100vh - 150px) * 1.7778))}}' +
    '@media (max-width:560px){#kf .kf-ctl .kf-btn{min-width:72px;font-size:17px}#kf .kf-ctl .grp{gap:8px}}';

  function build() {
    if (root) return;
    var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    root = el('div'); root.id = 'kf'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'kf-h');
    root.innerHTML = '<div class="kf-box">' +
      '<div id="kf-menu"><h2 id="kf-h">Kona</h2><p class="kf-sub" id="kf-sub"></p><p class="kf-note" id="kf-how"></p><p class="kf-note" id="kf-best"></p>' +
      '<div class="kf-actions"><button class="kf-btn alt" id="kf-start" type="button">Start</button><button class="kf-btn" id="kf-close" type="button">Back to Kona</button></div></div>' +
      '<div id="kf-play" hidden><div class="kf-stage"><canvas id="kf-cv" width="' + W + '" height="' + H + '" role="img" aria-label="Kona game"></canvas>' +
      '<div class="kf-pausebox" id="kf-pausebox" hidden><div><h2>Paused</h2><div class="kf-actions"><button class="kf-btn alt" id="kf-resume" type="button">Keep going</button>' +
      '<button class="kf-btn" id="kf-quit" type="button">Stop</button></div></div></div></div>' +
      '<div class="kf-ctl"><div class="grp"><button class="kf-btn" id="kf-left" type="button" aria-label="Turn left">◀ Left</button><button class="kf-btn" id="kf-right" type="button" aria-label="Turn right">Right ▶</button></div>' +
      '<button class="kf-btn" id="kf-pause" type="button">Pause</button>' +
      '<div class="grp"><button class="kf-btn" id="kf-back" type="button">Brake</button><button class="kf-btn alt" id="kf-go" type="button">Go</button></div></div>' +
      '<p class="kf-live" id="kf-live" aria-live="polite"></p></div>' +
      '<div id="kf-result" class="kf-res" hidden><h2 id="kf-rh"></h2><div id="kf-rbody"></div><div class="kf-actions" id="kf-ract"></div></div>' +
      '</div>';
    document.body.appendChild(root);
    cv = $('kf-cv'); g = cv.getContext('2d');
    $('kf-close').addEventListener('click', close);
    $('kf-start').addEventListener('click', start);
    $('kf-resume').addEventListener('click', resume);
    $('kf-quit').addEventListener('click', function () { stopLoop(); showMenu(); });
    $('kf-pause').addEventListener('click', pause);
    hold($('kf-left'), 'left'); hold($('kf-right'), 'right'); hold($('kf-back'), 'back'); hold($('kf-go'), 'go');
    var tk = tkMount('.kf-stage', 'kf-pausebox');   // v4.6 touch: the thumbstick steers; round Go and Brake buttons (hold them)
    if (tk) { tk.TK.stick(tk.w, { area: { x0: 0, x1: 0.42, y0: 0.25, y1: 1 }, size: 140, label: 'Steer', hint: '◀ steer ▶', onMove: function (x) { held.left = x < -0.3; held.right = x > 0.3; } });
      tk.TK.button(tk.w, { label: 'Go', aria: 'Go (hold)', size: 104, right: 18, bottom: 18, onDown: function () { if (!held.go) goTap = true; held.go = true; }, onUp: function () { held.go = false; } });
      tk.TK.button(tk.w, { label: 'Brake', aria: 'Brake (hold)', size: 80, right: 136, bottom: 12, onDown: function () { held.back = true; }, onUp: function () { held.back = false; } }); }
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKeyUp, true);
    document.addEventListener('visibilitychange', function () { if (document.hidden && view === 'play' && st && !st.paused) pause(); });
    window.addEventListener('blur', function () { keys.left = keys.right = keys.go = keys.back = false; });
  }
function tkMount(stageSel, pauseId) {   // v4.6: the TouchKit layer over the picture (touch devices only), under the pause box
    var TK = window.TouchKit; if (!TK || !TK.isTouch()) return null; var stage = root.querySelector(stageSel), pb = $(pauseId), w = document.createElement('div'); w.className = stageSel.slice(1).replace('-stage', '-tk');
    if (pb && pb.parentNode === stage) stage.insertBefore(w, pb); else stage.appendChild(w); root.classList.add('tk-on'); return { TK: TK, w: w };
  }
  function hold(b, k) {
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); if (!held[k] && k === 'go') goTap = true; held[k] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) {} });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { b.addEventListener(t, function () { held[k] = false; b.classList.remove('on'); }); });
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!held[k] && k === 'go') goTap = true; held[k] = true; } });
    b.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') held[k] = false; });
  }
  var KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'go', KeyW: 'go', Space: 'go', ArrowDown: 'back', KeyS: 'back' };
  function onKey(e) {
    if (!isOpen()) return;
    var k = KEYMAP[e.code];
    if (view === 'play') {
      if (k) { e.preventDefault(); if (k === 'go' && !keys.go && !e.repeat) goTap = true; keys[k] = true; }
      else if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (st && st.paused) resume(); else pause(); }
      e.stopPropagation();
    } else if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); if (view === 'result') showMenu(); else close(); }
    else e.stopPropagation();
  }
  function onKeyUp(e) { if (!isOpen()) return; var k = KEYMAP[e.code]; if (k) keys[k] = false; e.stopPropagation(); }

  /* ---------- views ---------- */
  function setView(v) { view = v; $('kf-menu').hidden = v !== 'menu'; $('kf-play').hidden = v !== 'play'; $('kf-result').hidden = v !== 'result'; }
  function prog() { var p = opts.progress || (opts.progress = {}); p.best = p.best || {}; p.cleared = p.cleared || {}; return p; }
  function fmt(t) { return (Math.round(t * 10) / 10).toFixed(1) + ' s'; }
  function showMenu() {
    setView('menu'); var G = GAMES[game], c = C(game), p = prog();
    $('kf-h').textContent = c.name || G.title; $('kf-sub').textContent = (cfg.sub || 'Kona') + (c.fee ? ' · ' + c.fee + ' KC to rent' : ' · free');
    $('kf-how').textContent = c.how || G.how;
    $('kf-best').textContent = p.best[game] ? 'Your best: ' + (game === 'fish' ? p.best[game] + ' fish in a trip' : fmt(p.best[game])) : 'First time? ' + (c.first ? 'The first clear pays ' + c.first + ' KC.' : '');
    $('kf-start').textContent = G.startLabel + (c.fee ? ' (' + c.fee + ' KC)' : '');
    setTimeout(function () { var b = $('kf-start'); if (b) b.focus(); }, 30);
  }
  function start() {
    var ok = opts.onStart ? opts.onStart(game) : true;   // the game can say no (e.g. not enough KC to rent): a string is shown on the menu
    if (ok === false || typeof ok === 'string') { if (typeof ok === 'string') { $('kf-best').textContent = ok; announce(ok); } return; }
    var G = GAMES[game]; st = { t: 0, paused: false, msg: '', msgT: 0, over: false, game: game };
    G.init(st, C(game)); setView('play');
    $('kf-go').textContent = G.go; $('kf-back').hidden = !G.back; if (G.back) $('kf-back').textContent = G.back;
    $('kf-left').hidden = $('kf-right').hidden = !!G.noSteer;
    cv.setAttribute('aria-label', G.title + ': ' + (C(game).how || G.how));
    $('kf-pausebox').hidden = true; held.left = held.right = held.go = held.back = false; goTap = false;
    say(G.hello || 'Go!', 2.2); startLoop(); setTimeout(function () { $('kf-go').focus(); }, 30);
  }
  function pause() { if (!st || st.over) return; st.paused = true; $('kf-pausebox').hidden = false; setTimeout(function () { $('kf-resume').focus(); }, 20); }
  function resume() { if (!st) return; st.paused = false; $('kf-pausebox').hidden = true; last = performance.now(); $('kf-go').focus(); }
  function finish(r) {
    if (!st || st.over) return; st.over = true; stopLoop(); r.game = game;
    var p = prog(), c = C(game), lines = [];
    if (game === 'fish') { if (r.kept > (p.best.fish | 0)) p.best.fish = r.kept; }
    else if (r.won && (!p.best[game] || r.time < p.best[game])) { p.best[game] = Math.round(r.time * 10) / 10; r.record = true; }
    var extra = opts.onResult ? opts.onResult(game, r) || [] : [];
    setView('result'); $('kf-rh').textContent = r.title || (r.won ? 'Nice!' : 'Try again');
    var body = $('kf-rbody'); body.innerHTML = '';
    (r.lines || []).concat(extra).forEach(function (t) { body.appendChild(el('p', null, t)); });
    var act = $('kf-ract'); act.innerHTML = '';
    var again = el('button', 'kf-btn alt', 'Again'); again.type = 'button'; again.addEventListener('click', start); act.appendChild(again);
    var back = el('button', 'kf-btn', 'Back to Kona'); back.type = 'button'; back.addEventListener('click', close); act.appendChild(back);
    announce(($('kf-rh').textContent) + '. ' + (r.lines || []).concat(extra).join(' '));
    setTimeout(function () { again.focus(); }, 30);
  }

  /* ---------- loop ---------- */
  function startLoop() { stopLoop(); last = performance.now(); raf = requestAnimationFrame(frame); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function frame(now) { raf = requestAnimationFrame(frame); var dt = Math.min(0.05, (now - last) / 1000); last = now; if (st && !st.paused && !st.over) step(dt); draw(); }
  function step(dt) { if (!st || st.over) return; st.t += dt; if (st.msgT > 0) st.msgT -= dt; GAMES[game].step(st, dt, C(game)); goTap = false; }
  function draw() { if (!st || !g) return; GAMES[game].draw(st, C(game)); if (st.msgT > 0 && st.msg) { g.font = '600 22px system-ui,sans-serif'; var w = g.measureText(st.msg).width + 30; g.fillStyle = 'rgba(10,18,32,.82)'; g.fillRect(W / 2 - w / 2, 18, w, 40); g.fillStyle = '#f6efdc'; g.textAlign = 'center'; g.fillText(st.msg, W / 2, 46); g.textAlign = 'left'; } }
  function hud(text, x, y, al) { g.font = '700 20px system-ui,sans-serif'; g.textAlign = al || 'left'; var w = g.measureText(text).width + 20; var x0 = al === 'right' ? x - w : al === 'center' ? x - w / 2 : x; g.fillStyle = 'rgba(10,18,32,.72)'; g.fillRect(x0, y - 24, w, 34); g.fillStyle = '#f6efdc'; g.fillText(text, al === 'right' ? x - 10 : al === 'center' ? x : x + 10, y); g.textAlign = 'left'; }

  /* ================= KAYAKING · Kailua Bay ================= */
  var KAYAK = {
    title: 'Kayaking · Kailua Bay', startLabel: 'Rent a kayak', go: 'Paddle', back: null, hello: 'Paddle to buoy 1!',
    how: 'Hold Paddle to move, Left and Right to turn. Paddle the buoys in order, then back to the beach.',
    init: function (s, c) {
      var r = rng(7); s.x = 1500; s.y = 230; s.h = Math.PI; s.v = 0; s.limit = c.secs || 120; s.pen = 0; s.close = 0;
      s.buoys = [[1250, 640], [800, 1050], [1450, 1420], [2250, 1230], [2550, 720], [1950, 450]]; s.next = 0; s.home = false;
      s.honu = []; for (var i = 0; i < 4; i++) s.honu.push({ x: 700 + r() * 1700, y: 600 + r() * 800, h: r() * 6.28, dive: 0, near: false });
      s.pod = { x: 300, y: 1300, near: false }; s.wake = [];
    },
    step: function (s, dt, c) {
      var turn = (down('right') ? 1 : 0) - (down('left') ? 1 : 0); s.h = wrap(s.h + turn * 1.7 * dt);
      if (down('go')) s.v = Math.min(60, s.v + 45 * dt); else s.v *= Math.max(0, 1 - 0.9 * dt);
      s.x += Math.sin(s.h) * s.v * dt; s.y -= Math.cos(s.h) * s.v * dt;
      s.x = clamp(s.x, 40, 2960); if (s.y < 190) { s.y = 190; s.v *= 0.5; } s.y = clamp(s.y, 190, 1760);
      if (!reduce && s.v > 8) { s.wake.push({ x: s.x, y: s.y, t: 1.2 }); if (s.wake.length > 40) s.wake.shift(); } s.wake.forEach(function (w) { w.t -= dt; });
      // honu: drift, dive away if crowded
      var hm = (c.honuM || 3) * PX + 18;
      s.honu.forEach(function (t) {
        if (t.dive > 0) { t.dive -= dt; return; }
        t.h += (Math.sin(s.t * 0.3 + t.x) * 0.4) * dt; t.x = clamp(t.x + Math.sin(t.h) * 6 * dt, 500, 2700); t.y = clamp(t.y + Math.cos(t.h) * 6 * dt, 500, 1600);
        var d = dist(s.x, s.y, t.x, t.y), near = d < hm;
        if (near && !t.near) { s.pen += 3; s.close++; t.dive = 4; say((c.honu || 'Too close! Give honu 10 feet.') + ' (+3 s)', 3); }
        t.near = near;
      });
      // the dolphin pod rests and drifts across the bay
      s.pod.x = 300 + ((s.t * 18) % 2600); s.pod.y = 1300 + Math.sin(s.t * 0.2) * 120;
      var inPod = dist(s.x, s.y, s.pod.x, s.pod.y) < (c.naiaM || 46) * PX;
      if (inPod && !s.pod.near) { s.pen += 5; s.close++; say((c.naia || 'Stay 50 yards from spinner dolphins.') + ' (+5 s)', 3.4); }
      s.pod.near = inPod;
      // buoys, then the beach
      if (s.next < s.buoys.length) { var B = s.buoys[s.next]; if (dist(s.x, s.y, B[0], B[1]) < 48) { s.next++; say(s.next < s.buoys.length ? 'Buoy ' + s.next + '! Next: buoy ' + (s.next + 1) : 'All the buoys! Back to the beach.', 2); } }
      else if (s.y < 260 && Math.abs(s.x - 1500) < 260) {
        var tm = s.t + s.pen; finish({ won: tm <= s.limit, time: tm, close: s.close, respect: s.close === 0, title: tm <= s.limit ? 'Back on the beach!' : 'Back on the beach (over time)',
          lines: ['Time ' + fmt(tm) + ' (' + fmt(s.t) + ' paddling' + (s.pen ? ', +' + s.pen + ' s for getting too close' : '') + ')', s.close ? 'Close calls with honu or naiʻa: ' + s.close + '. Next time give them more room.' : 'You gave the honu and the naiʻa plenty of room. Respect!'] });
        return;
      }
      if (s.t + s.pen > s.limit + 20) finish({ won: false, time: s.t + s.pen, close: s.close, title: 'Out of time', lines: ['The rental time ran out. Try a straighter line between the buoys.'] });
    },
    draw: function (s, c) {
      var ox = clamp(s.x - W / 2, 0, 3000 - W), oy = clamp(s.y - H / 2, 0, 1800 - H);
      var gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2f9ac8'); gr.addColorStop(1, '#1d6c9e'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.save(); g.translate(-ox, -oy);
      g.fillStyle = '#e8dcae'; g.beginPath(); g.moveTo(0, 0); g.lineTo(3000, 0); g.lineTo(3000, 150); for (var x = 3000; x >= 0; x -= 100) g.lineTo(x, 150 + 40 * Math.exp(-Math.pow((x - 1500) / 700, 2))); g.closePath(); g.fill();
      g.fillStyle = '#7a6a52'; g.fillRect(1180, 0, 46, 520);   // the pier
      g.strokeStyle = 'rgba(255,255,255,.25)'; s.wake.forEach(function (w) { if (w.t > 0) { g.beginPath(); g.arc(w.x, w.y, 10 * (1.3 - w.t), 0, 6.283); g.stroke(); } });
      // the dolphins' 50-yard zone, then the pod
      var zr = (c.naiaM || 46) * PX; g.setLineDash([16, 12]); g.strokeStyle = s.pod.near ? '#ffb4a6' : 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.arc(s.pod.x, s.pod.y, zr, 0, 6.283); g.stroke(); g.setLineDash([]);
      for (var i = 0; i < 5; i++) { var dx = s.pod.x + Math.cos(i * 1.3 + s.t) * 40, dy = s.pod.y + Math.sin(i * 2.1) * 30; g.fillStyle = '#7d8a96'; g.beginPath(); g.ellipse(dx, dy, 22, 8, 0.2, 0, 6.283); g.fill(); }
      // honu, with their 10-foot ring
      s.honu.forEach(function (t) { if (t.dive > 0) return; var rr = (c.honuM || 3) * PX + 18; g.setLineDash([6, 6]); g.strokeStyle = t.near ? '#ffb4a6' : 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.beginPath(); g.arc(t.x, t.y, rr, 0, 6.283); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#4f7a3a'; g.beginPath(); g.ellipse(t.x, t.y, 13, 10, t.h, 0, 6.283); g.fill(); g.fillStyle = '#7fa35a'; g.beginPath(); g.arc(t.x + Math.sin(t.h) * 14, t.y + Math.cos(t.h) * 14, 4.5, 0, 6.283); g.fill(); });
      // buoys
      s.buoys.forEach(function (B, i) { var done = i < s.next, nx = i === s.next; g.fillStyle = done ? 'rgba(255,255,255,.35)' : nx ? '#f2c230' : '#e36b3a'; g.beginPath(); g.arc(B[0], B[1], nx ? 16 : 12, 0, 6.283); g.fill();
        g.fillStyle = '#14233a'; g.font = '700 16px system-ui'; g.textAlign = 'center'; g.fillText(String(i + 1), B[0], B[1] + 6); g.textAlign = 'left'; if (nx) { g.strokeStyle = '#f2c230'; g.lineWidth = 3; g.beginPath(); g.arc(B[0], B[1], 48, 0, 6.283); g.stroke(); } });
      // the kayak
      g.save(); g.translate(s.x, s.y); g.rotate(s.h); g.fillStyle = '#f2c230'; g.beginPath(); g.ellipse(0, 0, 7, 22, 0, 0, 6.283); g.fill(); g.fillStyle = '#14233a'; g.beginPath(); g.arc(0, 0, 5, 0, 6.283); g.fill();
      var pa = Math.sin(s.t * 6) * (s.v > 5 ? 0.5 : 0); g.strokeStyle = '#3b2b1b'; g.lineWidth = 3; g.beginPath(); g.moveTo(-18 * Math.cos(pa), -18 * Math.sin(pa)); g.lineTo(18 * Math.cos(pa), 18 * Math.sin(pa)); g.stroke(); g.restore();
      g.restore();
      var left = Math.max(0, s.limit - s.t - s.pen);
      hud('Time ' + Math.ceil(left) + ' s', 16, 40); hud(s.next < s.buoys.length ? 'Buoy ' + (s.next + 1) + ' of ' + s.buoys.length : 'Back to the beach', W - 16, 40, 'right');
      // a small arrow toward the next target
      var T = s.next < s.buoys.length ? s.buoys[s.next] : [1500, 200], a = Math.atan2(T[0] - s.x, -(T[1] - s.y)); g.save(); g.translate(W / 2, H - 46); g.rotate(a); g.fillStyle = 'rgba(242,194,48,.9)'; g.beginPath(); g.moveTo(0, -22); g.lineTo(12, 10); g.lineTo(-12, 10); g.closePath(); g.fill(); g.restore();
    }
  };

  /* ================= SAILING · waʻa kaulua ================= */
  var SAIL = {
    title: 'Sailing · waʻa kaulua', startLabel: 'Sail with the crew', go: null, back: null, hello: 'Head for the upwind flag!', noGo: true,
    how: 'Steer with Left and Right; the wind does the rest. Zigzag to reach the upwind flag.',
    init: function (s, c) {
      s.x = 1500; s.y = 1700; s.h = -0.9; s.v = 30; s.limit = c.secs || 150; s.wind = 0; s.irons = 0; s.ironsSaid = 0;
      s.marks = [[1500, 380, 'upwind flag'], [2500, 900, 'reach flag'], [1500, 1720, 'finish']]; s.next = 0; s.streaks = []; for (var i = 0; i < 40; i++) s.streaks.push([Math.random() * 3000, Math.random() * 2000]);
    },
    speedFor: function (off) {   // off = angle between the bow and where the wind comes from (0 = straight into it)
      var a = Math.abs(off); if (a < 0.75) return 0; return clamp((a - 0.75) / 0.6, 0, 1) * (1 - 0.3 * clamp((a - 1.75) / 1.4, 0, 1));
    },
    step: function (s, dt, c) {
      s.wind = Math.sin(s.t * 0.07) * 0.17;   // the wind backs and veers a little
      var turn = (down('right') ? 1 : 0) - (down('left') ? 1 : 0); s.h = wrap(s.h + turn * 1.15 * dt);
      var off = wrap(s.h - s.wind), want = 75 * SAIL.speedFor(off); s.v += (want - s.v) * Math.min(1, dt * 0.9);
      s.x += Math.sin(s.h) * s.v * dt; s.y -= Math.cos(s.h) * s.v * dt; s.x = clamp(s.x, 60, 2940); s.y = clamp(s.y, 60, 1940);
      if (Math.abs(off) < 0.75) { s.irons += dt; if (s.irons > 1 && s.t - s.ironsSaid > 6) { s.ironsSaid = s.t; say(c.irons || 'Too close to the wind: turn off it!', 3); } } else s.irons = 0;
      s.streaks.forEach(function (q) { q[0] += Math.sin(s.wind) * 90 * dt; q[1] += Math.cos(s.wind) * 90 * dt; if (q[1] > 2000) { q[1] = 0; q[0] = Math.random() * 3000; } });
      var M = s.marks[s.next]; if (dist(s.x, s.y, M[0], M[1]) < 70) { s.next++; if (s.next < s.marks.length) say(s.next === 1 ? 'Round it! Now reach across to the next flag.' : 'Now run home with the wind behind you.', 2.6);
        else { finish({ won: s.t <= s.limit, time: s.t, title: s.t <= s.limit ? 'Home with the wind!' : 'Home, a little late', lines: ['Time ' + fmt(s.t), 'Upwind you zigzag (tack); across the wind is fastest; downwind the wind pushes from behind.'] }); return; } }
      if (s.t > s.limit + 30) finish({ won: false, time: s.t, title: 'The wind won today', lines: ['Try zigzagging sooner: aim about halfway between the wind and across it.'] });
    },
    draw: function (s) {
      var ox = clamp(s.x - W / 2, 0, 3000 - W), oy = clamp(s.y - H / 2, 0, 2000 - H);
      g.fillStyle = '#1f6fa0'; g.fillRect(0, 0, W, H); g.save(); g.translate(-ox, -oy);
      g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2; s.streaks.forEach(function (q) { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] - Math.sin(s.wind) * 26, q[1] - Math.cos(s.wind) * 26); g.stroke(); });
      s.marks.forEach(function (M, i) { if (i < s.next) return; g.fillStyle = i === s.next ? '#f2c230' : '#e36b3a'; g.fillRect(M[0] - 3, M[1] - 40, 6, 40); g.beginPath(); g.moveTo(M[0] + 3, M[1] - 40); g.lineTo(M[0] + 30, M[1] - 30); g.lineTo(M[0] + 3, M[1] - 20); g.fill(); if (i === s.next) { g.strokeStyle = '#f2c230'; g.lineWidth = 3; g.beginPath(); g.arc(M[0], M[1], 70, 0, 6.283); g.stroke(); } });
      // the canoe: two hulls, a deck, red sails leaning away from the wind
      g.save(); g.translate(s.x, s.y); g.rotate(s.h);
      [-9, 9].forEach(function (hx) { g.fillStyle = '#3a2a1e'; g.beginPath(); g.ellipse(hx, 0, 5, 30, 0, 0, 6.283); g.fill(); });
      g.fillStyle = '#8a6a45'; g.fillRect(-12, -12, 24, 24);
      var side = wrap(s.h - s.wind) > 0 ? -1 : 1, slack = Math.abs(wrap(s.h - s.wind)) < 0.75;
      g.fillStyle = slack ? '#b88a84' : '#8e2a24'; [-8, 8].forEach(function (my) { g.beginPath(); g.moveTo(0, my); g.lineTo(side * (slack ? 4 : 26), my - 18); g.lineTo(side * (slack ? 2 : 14), my + 14); g.closePath(); g.fill(); });
      g.restore(); g.restore();
      // the compass: wind arrow and the no-go zone you can't sail into
      var cx = W - 80, cy = 90; g.fillStyle = 'rgba(10,18,32,.72)'; g.beginPath(); g.arc(cx, cy, 62, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(227,107,58,.45)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 58, -Math.PI / 2 + s.wind - 0.75, -Math.PI / 2 + s.wind + 0.75); g.closePath(); g.fill();
      g.strokeStyle = '#d4af37'; g.lineWidth = 2; for (var k = 0; k < 32; k++) { var a = k / 32 * 6.283; g.beginPath(); g.moveTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52); g.lineTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58); g.stroke(); }
      g.strokeStyle = '#f6efdc'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + Math.sin(s.h) * 40, cy - Math.cos(s.h) * 40); g.lineTo(cx, cy); g.stroke();
      g.fillStyle = '#f6efdc'; g.font = '600 14px system-ui'; g.textAlign = 'center'; g.fillText('wind', cx + Math.sin(s.wind) * 40, cy - Math.cos(s.wind) * 40 - 4); g.textAlign = 'left';
      hud('Time ' + Math.ceil(Math.max(0, s.limit - s.t)) + ' s', 16, 40); hud('Speed ' + Math.round(s.v / PX * 1.94) + ' knots', 16, 84);
      hud(s.next < s.marks.length ? 'Next: ' + s.marks[s.next][2] : '', W / 2, H - 20, 'center');
    }
  };

  /* ================= KART · Kona Kart Track ================= */
  var KS = 12;   // kart pixels per metre
  function trackPts() { var out = []; for (var t = 0; t < 128; t++) { var a = t / 128 * Math.PI * 2; out.push([(62 * Math.cos(a) + 7 * Math.sin(3 * a)) * KS + 1000, 30 * Math.sin(a) * KS + 600]); } return out; }
  function nearestOn(pts, x, y) { var best = 1e9, bi = 0; for (var i = 0; i < pts.length; i++) { var d = dist(x, y, pts[i][0], pts[i][1]); if (d < best) { best = d; bi = i; } } return { d: best, i: bi }; }
  var KART = {
    title: 'Kona Kart Track', startLabel: 'Rent a kart', go: 'Gas', back: 'Brake', hello: 'Three laps. Go!',
    how: 'Hold Gas to go and Brake to slow down; Left and Right steer. Three laps.',
    init: function (s, c) {
      s.pts = trackPts(); s.x = s.pts[0][0]; s.y = s.pts[0][1] + 40; s.h = Math.PI; s.v = 0; s.lap = 0; s.laps = c.laps || 3; s.cp = 0; s.best = 0; s.lapT = 0; s.boost = 0;
      s.boosts = [32, 96]; s.cps = []; for (var i = 0; i < 8; i++) s.cps.push(i * 16); s.next = 1; s.auto = false;
    },
    step: function (s, dt, c) {
      var n = nearestOn(s.pts, s.x, s.y), on = n.d < 4.5 * KS, vmax = (on ? 22 : 8) * KS * (s.boost > 0 ? 1.35 : 1);
      var turn = (down('right') ? 1 : 0) - (down('left') ? 1 : 0), gas = down('go'), brake = down('back');
      if (s.auto) { var T = s.pts[(n.i + 9) % s.pts.length], want = Math.atan2(T[0] - s.x, -(T[1] - s.y)), e = wrap(want - s.h); turn = clamp(e * 3, -1, 1); gas = true; brake = Math.abs(e) > 0.9 && s.v > 12 * KS; }
      s.h = wrap(s.h + turn * 2.4 * Math.sqrt(clamp(s.v / (22 * KS), 0.15, 1)) * dt);
      if (gas) s.v += 9 * KS * dt; if (brake) s.v -= 18 * KS * dt; if (!gas && !brake) s.v -= 3 * KS * dt;
      if (s.v > vmax) s.v += (vmax - s.v) * Math.min(1, dt * 3); s.v = clamp(s.v, 0, 40 * KS);
      s.x += Math.sin(s.h) * s.v * dt; s.y -= Math.cos(s.h) * s.v * dt; s.x = clamp(s.x, 40, 1960); s.y = clamp(s.y, 40, 1160);
      if (s.boost > 0) s.boost -= dt; s.boosts.forEach(function (bi) { var B = s.pts[bi]; if (dist(s.x, s.y, B[0], B[1]) < 40 && s.boost <= 0) { s.boost = 1.6; if (!s.auto) say('Boost!', 1); } });
      s.lapT += dt; var target = s.cps[s.next % s.cps.length], P = s.pts[target];
      if (dist(s.x, s.y, P[0], P[1]) < 5.5 * KS) {
        if (s.next % s.cps.length === 0) { s.lap++; if (!s.best || s.lapT < s.best) s.best = s.lapT; if (s.lap >= s.laps) { var M = c.medals || { gold: 60, silver: 72, bronze: 90 }, medal = s.t <= M.gold ? 'gold' : s.t <= M.silver ? 'silver' : s.t <= M.bronze ? 'bronze' : null;
          finish({ won: true, time: s.t, medal: medal, title: medal ? 'Finished: ' + medal + '!' : 'Finished!', lines: ['Total ' + fmt(s.t) + ' · best lap ' + fmt(s.best), medal ? 'Medal times: gold ' + M.gold + ' s, silver ' + M.silver + ' s, bronze ' + M.bronze + ' s.' : 'Under ' + M.bronze + ' s earns a medal. Stay on the track and use the boost strips.'] }); return; }
          say('Lap ' + (s.lap + 1) + ' of ' + s.laps + ' · last lap ' + fmt(s.lapT), 2); s.lapT = 0; }
        s.next++;
      }
      if (s.t > 240) finish({ won: false, time: s.t, title: 'Time for a break', lines: ['Follow the dark track and the gold arrows.'] });
    },
    draw: function (s) {
      var ox = clamp(s.x - W / 2, 0, 2000 - W), oy = clamp(s.y - H / 2, 0, 1200 - H);
      g.fillStyle = '#4f8a3e'; g.fillRect(0, 0, W, H); g.save(); g.translate(-ox, -oy);
      g.lineJoin = 'round'; g.strokeStyle = '#d9d4c8'; g.lineWidth = 9 * KS + 10; g.beginPath(); s.pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.stroke();
      g.strokeStyle = '#2f2e2c'; g.lineWidth = 9 * KS; g.stroke();
      g.setLineDash([20, 20]); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.stroke(); g.setLineDash([]);
      s.boosts.forEach(function (bi) { var B = s.pts[bi]; g.fillStyle = '#d4af37'; g.fillRect(B[0] - 24, B[1] - 8, 48, 16); });
      var S0 = s.pts[0]; for (var k = 0; k < 9; k++) { g.fillStyle = k % 2 ? '#fff' : '#111'; g.fillRect(S0[0] - 54 + k * 12, S0[1] - 6, 12, 12); }
      var P = s.pts[s.cps[s.next % s.cps.length]]; g.strokeStyle = 'rgba(242,194,48,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(P[0], P[1], 5.5 * KS, 0, 6.283); g.stroke();
      g.save(); g.translate(s.x, s.y); g.rotate(s.h); g.fillStyle = '#d2402f'; g.fillRect(-9, -15, 18, 30); g.fillStyle = '#111'; [[-12, -10], [8, -10], [-12, 6], [8, 6]].forEach(function (w) { g.fillRect(w[0], w[1], 4, 8); }); g.fillStyle = '#f2c230'; g.beginPath(); g.arc(0, 2, 5, 0, 6.283); g.fill(); g.restore();
      g.restore();
      hud('Lap ' + Math.min(s.lap + 1, s.laps) + '/' + s.laps, 16, 40); hud(fmt(s.t), W - 16, 40, 'right'); hud(Math.round(s.v / KS * 3.6) + ' km/h', 16, 84);
    }
  };

  /* ================= FISHING · Kailua Pier ================= */
  var FISH = {
    title: 'Fishing · Kailua Pier', startLabel: 'Grab a pole', go: 'Cast', back: null, hello: 'Hold Cast, then let go!', noSteer: true,
    how: 'Hold Cast and let go to throw. When the bobber dips, tap Reel fast, then hold Reel to bring the fish in. Let go when the line turns red.',
    init: function (s, c) { s.phase = 'ready'; s.casts = c.casts || 6; s.used = 0; s.kept = 0; s.released = 0; s.trash = 0; s.pow = 0; s.bx = 0; s.wait = 0; s.bite = 0; s.D = 0; s.T = 0; s.fish = null; s.r = rng(Date.now() & 0xffff); s.log = []; s.card = null; s.cardT = 0; },
    pick: function (s, c) { var L = c.species || [{ id: 'weke', name: 'Weke', min: 18, max: 34, keep: 22, w: 1 }], tot = 0; L.forEach(function (q) { tot += q.w || 1; }); var r = s.r() * tot; for (var i = 0; i < L.length; i++) { r -= L[i].w || 1; if (r <= 0) return L[i]; } return L[0]; },
    step: function (s, dt, c) {
      var goHeld = down('go'); $('kf-go').textContent = s.phase === 'ready' || s.phase === 'charge' ? 'Cast' : s.phase === 'card' ? 'OK' : 'Reel';
      if (s.phase === 'ready') { if (goHeld) { s.phase = 'charge'; s.pow = 0; s.pt = 0; } }
      else if (s.phase === 'charge') { s.pt += dt; s.pow = Math.abs(Math.sin(s.pt * 1.9)); if (!goHeld) { s.phase = 'fly'; s.bx = 300 + s.pow * 560; s.fly = 0; s.used++; } }
      else if (s.phase === 'fly') { s.fly += dt; if (s.fly > 0.7) { s.phase = 'wait'; s.wait = 1.5 + s.r() * 3.5; } }
      else if (s.phase === 'wait') { s.wait -= dt; if (goTap) say('Wait for the dip...', 1.2); if (s.wait <= 0) { s.phase = 'bite'; s.bite = 1.3; say('Bite! Tap Reel!', 1.3); } }
      else if (s.phase === 'bite') { s.bite -= dt; if (goTap) { s.fish = FISH.pick(s, c); s.phase = 'fight'; s.D = s.bx - 300; s.T = 0.2; s.pull = 0; say(s.fish.trash ? 'Something heavy... reel it in' : 'Fish on! Hold Reel', 1.6); } else if (s.bite <= 0) { s.phase = 'ready'; say('Too slow: it got away', 2); FISH.after(s, c); } }
      else if (s.phase === 'fight') {
        var f = s.fish, burst = f.trash ? 0.1 : 0.35 + 0.35 * Math.max(0, Math.sin(s.t * 2.3 + (f.id || '').length)); s.pull = burst;
        if (goHeld) { s.D -= 140 * (1 - burst * 0.6) * dt; s.T += (0.28 + burst * 0.55) * dt; } else { s.T -= 0.7 * dt; s.D += burst * 60 * dt; }
        s.T = clamp(s.T, 0, 1.2); s.D = Math.min(s.D, 900);
        if (s.T >= 1) { s.phase = 'ready'; say('Snap! The line broke. That happens.', 2.4); FISH.after(s, c); }
        else if (s.D <= 0) FISH.land(s, c);
      }
      else if (s.phase === 'card') { s.cardT -= dt; if (goTap && s.cardT < 2.4) { s.phase = 'ready'; FISH.after(s, c); } }
    },
    land: function (s, c) {
      var f = s.fish, keepCap = opts.keepLeft ? opts.keepLeft() : (c.keep || 3), text;
      if (f.trash) { s.trash++; text = f.name + ': out of the ocean it goes.'; }
      else { var size = Math.round(f.min + s.r() * (f.max - f.min));
        if (size < f.keep) { s.released++; text = f.name + ', ' + size + ' cm: too small. Let it go so it can grow up.'; }
        else if (s.kept < keepCap) { s.kept++; text = f.name + ', ' + size + ' cm: a keeper!'; }
        else { s.released++; text = f.name + ', ' + size + ' cm: you have enough for today. Let it go.'; } }
      s.card = text; s.cardT = 3; s.phase = 'card'; say(text, 3);
    },
    after: function (s, c) { if (s.used >= s.casts && s.phase === 'ready') finish({ won: true, kept: s.kept, released: s.released, trash: s.trash, time: s.t, title: s.kept ? 'A good day on the pier' : 'Nothing to keep today',
      lines: ['Kept ' + s.kept + ' · let go ' + s.released + (s.trash ? ' · trash out of the ocean ' + s.trash : ''), 'Letting the small ones go gives them time to grow up and have young.'] }); },
    draw: function (s) {
      var sky = g.createLinearGradient(0, 0, 0, 260); sky.addColorStop(0, '#8fc8e8'); sky.addColorStop(1, '#cfe6f2'); g.fillStyle = sky; g.fillRect(0, 0, W, 260);
      var sea = g.createLinearGradient(0, 260, 0, H); sea.addColorStop(0, '#2f8ab8'); sea.addColorStop(1, '#174f78'); g.fillStyle = sea; g.fillRect(0, 260, W, H - 260);
      g.fillStyle = '#7a6a52'; g.fillRect(0, 196, 270, 16); for (var i = 0; i < 5; i++) g.fillRect(20 + i * 56, 212, 10, 330);
      g.fillStyle = '#14233a'; g.fillRect(222, 140, 18, 56); g.beginPath(); g.arc(231, 128, 13, 0, 6.283); g.fill();   // Iziah
      var tipX = 300, tipY = 112; g.strokeStyle = '#3b2b1b'; g.lineWidth = 4; g.beginPath(); g.moveTo(238, 160); g.lineTo(tipX, tipY); g.stroke();
      if (s.phase === 'charge') { g.fillStyle = 'rgba(10,18,32,.7)'; g.fillRect(40, 60, 24, 120); g.fillStyle = '#d4af37'; g.fillRect(40, 180 - 120 * s.pow, 24, 120 * s.pow); }
      if (s.phase !== 'ready' && s.phase !== 'charge') {
        var bx = s.phase === 'fight' ? 300 + Math.max(0, s.D) : s.bx, by = 262 + (s.phase === 'bite' ? 10 : Math.sin(s.t * 3) * 2);
        if (s.phase === 'fly') { var k = clamp(s.fly / 0.7, 0, 1); bx = tipX + (s.bx - tipX) * k; by = tipY + (262 - tipY) * k - Math.sin(k * Math.PI) * 90; }
        g.strokeStyle = s.phase === 'fight' && s.T > 0.75 ? '#ff5a4a' : 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(tipX, tipY); g.quadraticCurveTo((tipX + bx) / 2, Math.min(tipY, by) + 30, bx, by); g.stroke();
        g.fillStyle = '#e8402f'; g.beginPath(); g.arc(bx, by, 7, 0, 6.283); g.fill(); g.fillStyle = '#fff'; g.fillRect(bx - 7, by - 8, 14, 4);
        if (s.phase === 'fight') { g.fillStyle = s.fish && s.fish.trash ? '#6a5a4a' : '#c9b46a'; g.beginPath(); g.ellipse(bx + 4, by + 40, 22, 9, Math.sin(s.t * 8) * 0.3, 0, 6.283); g.fill();
          g.fillStyle = 'rgba(10,18,32,.72)'; g.fillRect(W - 60, 60, 26, 200); g.fillStyle = s.T > 0.75 ? '#ff5a4a' : '#5ad35a'; g.fillRect(W - 60, 260 - 200 * clamp(s.T, 0, 1), 26, 200 * clamp(s.T, 0, 1)); g.fillStyle = '#f6efdc'; g.font = '600 14px system-ui'; g.fillText('line', W - 64, 280); }
      }
      if (s.phase === 'card' && s.card) { g.font = '700 22px system-ui'; var w = Math.min(W - 80, g.measureText(s.card).width + 40); g.fillStyle = 'rgba(10,18,32,.86)'; g.fillRect(W / 2 - w / 2, 330, w, 70); g.fillStyle = '#f6efdc'; g.textAlign = 'center'; g.fillText(s.card, W / 2, 374); g.textAlign = 'left'; }
      hud('Casts ' + Math.max(0, s.casts - s.used) + ' left', 16, 40); hud('Kept ' + s.kept, W - 16, 40, 'right');
    }
  };
  var GAMES = { kayak: KAYAK, sail: SAIL, kart: KART, fish: FISH };

  /* ---------- API ---------- */
  function isOpen() { return !!root && root.style.display === 'flex'; }
  function open(o) {
    build(); opts = o || {}; cfg = opts.cfg || {}; game = GAMES[opts.game] ? opts.game : 'kayak';
    root.style.display = 'flex'; showMenu();
  }
  function close() { stopLoop(); st = null; if (root) root.style.display = 'none'; view = 'menu'; held.left = held.right = held.go = held.back = false; if (opts.onClose) opts.onClose(); }
  window.KonaFun = { open: open, close: close, isOpen: isOpen,
    _debug: { held: held, state: function () { return st; }, view: function () { return view; }, start: start, step: function (dt) { step(dt); }, hold: function (k, on) { held[k] = !!on; if (k === 'go' && on) goTap = true; }, tap: function () { goTap = true; }, finish: finish, GAMES: GAMES, game: function () { return game; } } };
})();
