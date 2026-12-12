/* TouchKit: the minigames' touch controls, in one look (v4.6). A floating thumbstick (a thin light ring with a dark, see-through
 * knob: put your thumb down anywhere in its area and it centres there) and round action buttons (a dark disc with a light centre
 * and a ring, like the iPad's own on-screen button). Shared by Lele Moa, African Kung Fu, Moa Fight, Coquí Patrol, Honoliʻi Surf,
 * Kins Lei and Kona Fun so every minigame moves the same way. Self-contained, no libraries.
 *
 *   var s = TouchKit.stick(host, { area: { x0: 0, x1: 0.45, y0: 0.3, y1: 1 }, size: 140, label: 'Move', onMove(x, y, mag), onEnd(), onHold(x, y, mag, dt) })
 *     host: an element positioned relative/absolute; the stick's touch area covers the given fraction of it.
 *     x, y in -1..1 (y is up = +1), mag 0..1 after the dead zone. s.read(), s.show(bool), s.reset(), s.el (the area).
 *   var b = TouchKit.button(host, { label: 'Kick', aria: 'Kick', size: 92, right: 16, bottom: 16, onDown(), onUp(), cls })
 *     b.el, b.down, b.show(bool), b.setLabel(text)
 *   TouchKit.isTouch(): true on a touch-first device (coarse pointer).
 */
(function () {
  'use strict';
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function css() {
    if (document.getElementById('tk-css')) return; var st = document.createElement('style'); st.id = 'tk-css';
    st.textContent =
      '.tk-area{position:absolute;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;z-index:5}' +
      '.tk-base{position:absolute;border-radius:50%;border:3px solid rgba(232,234,238,.88);background:rgba(255,255,255,.05);box-shadow:0 0 0 1px rgba(0,0,0,.28),inset 0 0 0 1px rgba(0,0,0,.22);pointer-events:none;opacity:.55;transition:opacity .12s}' +
      '.tk-area.on .tk-base{opacity:1}' +
      '.tk-knob{position:absolute;left:50%;top:50%;border-radius:50%;pointer-events:none;background:radial-gradient(circle at 38% 32%,rgba(110,112,120,.78),rgba(30,30,36,.78) 70%);border:2px solid rgba(18,18,22,.55);box-shadow:0 3px 8px rgba(0,0,0,.4),inset 0 0 0 3px rgba(255,255,255,.08)}' +
      '.tk-hint{position:absolute;left:0;right:0;bottom:-22px;text-align:center;font:600 12px system-ui,sans-serif;color:rgba(255,255,255,.8);text-shadow:0 1px 2px rgba(0,0,0,.8);pointer-events:none}' +
      '.tk-area.on .tk-hint{display:none}' +
      '.tk-btn{position:absolute;border-radius:50% !important;border:0 !important;padding:0 !important;min-width:0 !important;min-height:0 !important;background:rgba(28,28,34,.62) !important;box-shadow:0 3px 10px rgba(0,0,0,.38) !important;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;cursor:pointer;z-index:6;display:grid;place-items:center;font-family:system-ui,sans-serif}' +
      '.tk-btn::before{content:"";position:absolute;inset:11%;border-radius:50%;border:2px solid rgba(255,255,255,.3);pointer-events:none}' +
      '.tk-btn::after{content:"";position:absolute;inset:24%;border-radius:50%;background:rgba(238,238,242,.9);pointer-events:none;transition:background .08s}' +
      '.tk-btn span{position:relative;z-index:1;color:#1c1c22;font-weight:800;line-height:1;pointer-events:none;text-align:center}' +
      '.tk-btn.on{transform:scale(.93)}.tk-btn.on::after{background:#ffd34d}.tk-btn.on{background:rgba(28,28,34,.75) !important}' +   // (minigames style their own buttons by id; the kit wins here)
      '.tk-btn:focus-visible{outline:3px solid #fff;outline-offset:3px}' +
      '.tk-btn.hot::after{background:#ffd34d}' +
      (reduce ? '.tk-btn.on{transform:none}' : '');
    document.head.appendChild(st);
  }
  function isTouch() { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0); }

  function stick(host, o) {
    css(); o = o || {}; var A = o.area || { x0: 0, x1: 0.45, y0: 0.3, y1: 1 }, size = o.size || 140, kn = Math.round(size * 0.44), R = size / 2 - kn * 0.15, dead = o.dead == null ? 0.18 : o.dead;
    var area = document.createElement('div'); area.className = 'tk-area'; area.setAttribute('role', 'group'); area.setAttribute('aria-label', (o.label || 'Move') + ': drag your thumb to move');
    area.style.left = (A.x0 * 100) + '%'; area.style.width = ((A.x1 - A.x0) * 100) + '%'; area.style.top = (A.y0 * 100) + '%'; area.style.height = ((A.y1 - A.y0) * 100) + '%';
    var base = document.createElement('div'); base.className = 'tk-base'; base.style.width = base.style.height = size + 'px';
    var knob = document.createElement('div'); knob.className = 'tk-knob'; knob.style.width = knob.style.height = kn + 'px'; knob.style.margin = (-kn / 2) + 'px 0 0 ' + (-kn / 2) + 'px'; base.appendChild(knob);
    if (o.hint !== false) { var hint = document.createElement('div'); hint.className = 'tk-hint'; hint.textContent = o.hint || o.label || 'Move'; base.appendChild(hint); }
    area.appendChild(base); host.appendChild(area);
    var S = { x: 0, y: 0, mag: 0, active: false, id: null, cx: 0, cy: 0, raf: 0, last: 0 };
    function rest() {   // where the stick waits: low in its area, toward the outer edge
      var w = area.clientWidth || 300, h = area.clientHeight || 300, rx = o.restX == null ? 0.32 : o.restX, ry = o.restY == null ? 0.66 : o.restY;
      place(Math.max(size / 2 + 6, Math.min(w - size / 2 - 6, w * rx)), Math.max(size / 2 + 6, Math.min(h - size / 2 - 6, h * ry)));
    }
    function place(x, y) { S.cx = x; S.cy = y; base.style.left = (x - size / 2) + 'px'; base.style.top = (y - size / 2) + 'px'; }
    function setKnob(dx, dy) { knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
    function upd(e) {
      var r = area.getBoundingClientRect(), dx = e.clientX - r.left - S.cx, dy = e.clientY - r.top - S.cy, l = Math.hypot(dx, dy), k = l > R ? R / l : 1;
      dx *= k; dy *= k; setKnob(dx, dy); var m = Math.min(1, l / R), mm = m < dead ? 0 : (m - dead) / (1 - dead), ux = l ? dx / (l * k) : 0, uy = l ? dy / (l * k) : 0;
      S.mag = mm; S.x = ux * mm; S.y = -uy * mm; if (o.onMove) try { o.onMove(S.x, S.y, S.mag); } catch (x) { }
    }
    function tick(t) { if (!S.active) return; S.raf = requestAnimationFrame(tick); var dt = Math.min(0.05, (t - S.last) / 1000 || 0); S.last = t; if (o.onHold) try { o.onHold(S.x, S.y, S.mag, dt); } catch (x) { } }
    function end(e) {
      if (e && e.pointerId !== S.id) return; S.active = false; S.id = null; S.x = S.y = S.mag = 0; area.classList.remove('on'); setKnob(0, 0); cancelAnimationFrame(S.raf);
      if (o.floating !== false) rest(); if (o.onEnd) try { o.onEnd(); } catch (x) { } if (o.onMove) try { o.onMove(0, 0, 0); } catch (x) { }
    }
    area.addEventListener('pointerdown', function (e) {
      if (S.active) return; e.preventDefault(); e.stopPropagation(); S.id = e.pointerId; S.active = true; area.classList.add('on'); try { area.setPointerCapture(e.pointerId); } catch (x) { }
      var r = area.getBoundingClientRect(); if (o.floating !== false) place(Math.max(size / 2, Math.min(r.width - size / 2, e.clientX - r.left)), Math.max(size / 2, Math.min(r.height - size / 2, e.clientY - r.top)));
      upd(e); S.last = performance.now(); cancelAnimationFrame(S.raf); S.raf = requestAnimationFrame(tick);
    });
    area.addEventListener('pointermove', function (e) { if (S.active && e.pointerId === S.id) { e.preventDefault(); upd(e); } });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { area.addEventListener(t, end); });
    area.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    setTimeout(rest, 0); window.addEventListener('resize', function () { if (!S.active) rest(); });
    return { el: area, read: function () { return { x: S.x, y: S.y, mag: S.mag, active: S.active }; }, show: function (on) { area.style.display = on ? '' : 'none'; if (!on && S.active) end(null); if (on) setTimeout(rest, 0); },
      reset: function () { if (S.active) { S.id = null; end(null); } else rest(); }, _move: function (x, y) { S.active = true; S.x = x; S.y = y; S.mag = Math.min(1, Math.hypot(x, y)); if (o.onMove) o.onMove(x, y, S.mag); }, _end: function () { end(null); } };
  }

  function button(host, o) {
    css(); o = o || {}; var size = o.size || 88, b = document.createElement('button'); b.type = 'button'; b.className = 'tk-btn' + (o.cls ? ' ' + o.cls : ''); b.setAttribute('aria-label', o.aria || o.label);
    b.style.width = b.style.height = size + 'px'; ['left', 'right', 'top', 'bottom'].forEach(function (k) { if (o[k] != null) b.style[k] = typeof o[k] === 'number' ? o[k] + 'px' : o[k]; });
    var sp = document.createElement('span'); sp.textContent = o.label || ''; sp.style.fontSize = Math.max(11, Math.round(size * (String(o.label || '').length > 5 ? 0.13 : 0.17))) + 'px'; b.appendChild(sp); host.appendChild(b);
    var B = { el: b, down: false, ids: {} };
    function dn(e) { e.preventDefault(); e.stopPropagation(); B.ids[e.pointerId] = 1; try { b.setPointerCapture(e.pointerId); } catch (x) { } if (B.down) return; B.down = true; b.classList.add('on'); if (o.onDown) try { o.onDown(); } catch (x) { } }
    function up(e) { if (e && e.pointerId != null) delete B.ids[e.pointerId]; if (Object.keys(B.ids).length || !B.down) return; B.down = false; b.classList.remove('on'); if (o.onUp) try { o.onUp(); } catch (x) { } }
    b.addEventListener('pointerdown', dn); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { b.addEventListener(t, up); });
    b.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !B.down) { e.preventDefault(); B.down = true; b.classList.add('on'); if (o.onDown) o.onDown(); } });
    b.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') { B.ids = {}; up(null); } });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    B.show = function (on) { b.style.display = on ? '' : 'none'; if (!on && B.down) { B.ids = {}; up(null); } };
    B.setLabel = function (t) { sp.textContent = t; };
    return B;
  }
  window.TouchKit = { stick: stick, button: button, isTouch: isTouch, css: css };
})();
