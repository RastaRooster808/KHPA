/* Golden Shot Register (v5.4): work the register at the Golden Shot Bar on the Hilo bayfront, with JAH Run.
 * Self-contained module (DOM only, no libraries), built for an iPad first: big buttons, nothing to drag.
 *
 *   GoldenRegister.open({ progress, menu: [{ id, name, price }], onChange, onReward: function (kc, why) {}, onClose, audio: AudioContext|null })
 *   GoldenRegister.isOpen(), GoldenRegister.close()
 *   progress = { shifts: 0, served: 0, best: 0, diff: 'normal', paid: {} }   (updated here; onChange lets the game save it)
 *
 * How it plays: a shift is 8 customers (people from around the island). Each one asks for a few drinks from the menu.
 *   1. Make it: tap the drinks onto the tray until it matches the order (too many of a drink is caught, and Clear starts over).
 *   2. Ring it up: Easy rings the total up for you; Normal and Hard have you type the total on the keypad (the line totals show
 *      after a wrong try, and on Normal from the start).
 *   3. Give change: the customer pays with bills; tap 1, 5, 10 and 20 coins until the change is right (Easy shows the change due;
 *      the others show it after a wrong try). Exact money needs no change.
 * Each customer has a patience bar. If it runs out they say "no worries, I come back" and go: nobody is upset and nothing is lost
 * but the tip. Pay: 1 KC for each customer served, a tip for quick service and one for no mistakes; the first shift adds 5 KC.
 * Prices are Kanaka Coin, the game's own money. The Golden Shot and the Ginger Shot are the bar's non-alcoholic wellness shots.
 */
(function () {
  'use strict';
  var MENU0 = [{ id: 'golden-shot', name: 'Golden Shot', price: 18 }, { id: 'ginger-shot', name: 'Ginger Shot', price: 10 }, { id: 'coconut-water', name: 'Coconut Water', price: 6 }];
  var LOOK = { 'golden-shot': ['#e8b923', '#7a5a10'], 'ginger-shot': ['#f0a14a', '#7a4a10'], 'coconut-water': ['#eef4e6', '#4a6a3a'] };
  var FOLKS = ['Aunty Healani', 'Uncle Keoni', 'Bruddah Kawika', 'Aunty Clarke', 'Aunty Pua', 'Makana', 'Uncle Sonny', 'A surfer from Honoliʻi', 'A family from Kona', 'Two kupuna from the farmers market'];
  var DIFF = { easy: { label: 'Easy', items: [1, 3], kinds: 2, patience: 75, autoTotal: true, showDue: true, lines: true },
    normal: { label: 'Normal', items: [2, 4], kinds: 3, patience: 55, autoTotal: false, showDue: false, lines: true },
    hard: { label: 'Hard', items: [2, 5], kinds: 3, patience: 40, autoTotal: false, showDue: false, lines: false } };
  var COINS = [1, 5, 10, 20], PER_SHIFT = 8, CAP = 24;
  var root = null, ui = {}, opts = {}, P = null, G = null, raf = 0, last = 0, menu = MENU0, rnd = Math.random;

  function el(tag, attrs, text) { var e = document.createElement(tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text != null) e.textContent = text; return e; }
  function btn(parent, text, fn, cls, data) { var b = el('button', { type: 'button', class: cls || '' }, text); if (data) b.setAttribute('data-gsr', data); b.addEventListener('click', fn); parent.appendChild(b); return b; }
  function say(t) { if (ui.live) ui.live.textContent = t; }
  function changed() { if (opts.onChange) try { opts.onChange(); } catch (e) { } }
  function price(id) { for (var i = 0; i < menu.length; i++) if (menu[i].id === id) return menu[i].price; return 0; }
  function nameOf(id, n) { for (var i = 0; i < menu.length; i++) if (menu[i].id === id) return menu[i].name + (n > 1 ? (/s$/.test(menu[i].name) ? '' : 's') : ''); return id; }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  function blip(kind) {
    var a = opts.audio; if (!a || a.state !== 'running') return; try {
      var t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination);
      var f = { add: [660, 0.08], coin: [1320, 0.06], ding: [880, 0.35], oops: [220, 0.18], cash: [523, 0.5] }[kind] || [440, 0.1];
      o.type = kind === 'oops' ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f[0], t); if (kind === 'cash' || kind === 'ding') o.frequency.exponentialRampToValueAtTime(f[0] * 2, t + f[1]);
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + f[1] + 0.05); o.start(t); o.stop(t + f[1] + 0.08);
    } catch (e) { }
  }

  /* ---------- the shift ---------- */
  function startShift(diff) {
    var d = DIFF[diff] ? diff : 'normal'; P.diff = d;
    G = { d: DIFF[d], dname: d, n: 0, served: 0, left: 0, wages: 0, tips: 0, perfect: 0, cust: null, done: false, used: [] };
    nextCustomer();
  }
  function makeOrder() {
    var D = G.d, total = D.items[0] + Math.floor(rnd() * (D.items[1] - D.items[0] + 1)), kinds = menu.slice(0), o = {};
    for (var i = kinds.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = kinds[i]; kinds[i] = kinds[j]; kinds[j] = t; }
    kinds = kinds.slice(0, Math.max(1, Math.min(D.kinds, 1 + Math.floor(rnd() * D.kinds))));
    for (var k = 0; k < total; k++) { var id = kinds[k % kinds.length].id; o[id] = (o[id] | 0) + 1; }
    return o;
  }
  function orderTotal(o) { var s = 0; Object.keys(o).forEach(function (id) { s += price(id) * o[id]; }); return s; }
  function payWith(total) {   // the bills a customer hands over
    var opts2 = [Math.ceil(total / 10) * 10, Math.ceil(total / 20) * 20, 50, 100].filter(function (v, i, a) { return v >= total && a.indexOf(v) === i; });
    if (total % 10 === 0 && rnd() < 0.25) return total;   // exact money now and then
    return opts2[Math.floor(rnd() * Math.min(2, opts2.length))];
  }
  function nextCustomer() {
    if (G.n >= PER_SHIFT) { endShift(); return; }
    G.n++; var who = FOLKS.filter(function (f) { return G.used.indexOf(f) < 0; }); var name = pick(who.length ? who : FOLKS); G.used.push(name);
    var o = makeOrder(), tot = orderTotal(o);
    G.cust = { name: name, order: o, total: tot, paid: payWith(tot), patience: G.d.patience, max: G.d.patience, step: 'make', tray: {}, typed: '', given: [], mistakes: 0, tries: 0, note: '' };
    render(); say(name + ': ' + orderText(o) + ', please.');
  }
  function orderText(o) { var parts = Object.keys(o).map(function (id) { return o[id] + ' ' + nameOf(id, o[id]); }); return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0]; }
  function trayCount(t) { var n = 0; Object.keys(t).forEach(function (k) { n += t[k]; }); return n; }
  function trayMatches(c) { var ok = true; Object.keys(c.order).forEach(function (id) { if ((c.tray[id] | 0) !== c.order[id]) ok = false; }); Object.keys(c.tray).forEach(function (id) { if (c.tray[id] && !c.order[id]) ok = false; }); return ok; }
  function addDrink(id) {
    var c = G && G.cust; if (!c || c.step !== 'make') return;
    if ((c.tray[id] | 0) >= (c.order[id] | 0)) { c.mistakes++; c.note = c.order[id] ? 'That is enough ' + nameOf(id, 2) + '. They asked for ' + c.order[id] + '.' : 'They did not ask for ' + nameOf(id, 2) + '.'; blip('oops'); render(); say(c.note); return; }
    c.tray[id] = (c.tray[id] | 0) + 1; c.note = ''; blip('add');
    if (trayMatches(c)) { c.step = 'ring'; c.note = 'Order made! Now ring it up.'; if (G.d.autoTotal) c.note = 'Order made! Tap Ring it up.'; blip('ding'); }
    render(); say(c.note || nameOf(id, 1) + ' on the tray.');
  }
  function clearTray() { var c = G && G.cust; if (!c || c.step !== 'make') return; c.tray = {}; c.note = 'Tray cleared.'; render(); }
  function key(k) {   // the register keypad
    var c = G && G.cust; if (!c || c.step !== 'ring' || G.d.autoTotal) return;
    if (k === 'C') c.typed = ''; else if (k === '⌫') c.typed = c.typed.slice(0, -1); else if (c.typed.length < 4) c.typed += k;
    render();
  }
  function ringUp() {
    var c = G && G.cust; if (!c || c.step !== 'ring') return;
    if (!G.d.autoTotal) {
      var v = parseInt(c.typed, 10);
      if (v !== c.total) { c.mistakes++; c.tries++; c.typed = ''; c.showLines = true; c.note = c.tries >= 2 ? 'The total is ' + c.total + ' KC. Add the lines: ' + lineText(c) + '.' : (isNaN(v) ? 'Type the total first.' : 'Not quite. Add up each line and try again.'); blip('oops'); render(); say(c.note); return; }
    }
    blip('cash'); c.tries = 0;
    if (c.paid === c.total) { c.note = c.name + ' pays ' + c.paid + ' KC exactly. No change needed!'; finishCustomer(); return; }
    c.step = 'change'; c.note = c.name + ' pays with ' + c.paid + ' KC. Count out the change.'; render(); say(c.note);
  }
  function lineText(c) { return Object.keys(c.order).map(function (id) { return c.order[id] + ' × ' + price(id) + ' = ' + c.order[id] * price(id); }).join(', '); }
  function given(c) { return c.given.reduce(function (a, b) { return a + b; }, 0); }
  function coin(v) { var c = G && G.cust; if (!c || c.step !== 'change') return; if (given(c) + v > 999) return; c.given.push(v); c.note = ''; blip('coin'); render(); }
  function undoCoin() { var c = G && G.cust; if (!c || c.step !== 'change') return; c.given.pop(); render(); }
  function giveChange() {
    var c = G && G.cust; if (!c || c.step !== 'change') return; var due = c.paid - c.total, got = given(c);
    if (got !== due) { c.mistakes++; c.tries++; c.showDue = true; c.note = got < due ? 'A little more: the change is ' + due + ' KC. Count up from ' + c.total + ' to ' + c.paid + '.' : 'Too much: the change is ' + due + ' KC. Tap Undo to take a coin back.'; blip('oops'); render(); say(c.note); return; }
    c.note = 'Mahalo! ' + due + ' KC change, just right.'; finishCustomer();
  }
  function finishCustomer() {
    var c = G.cust, fast = c.patience > c.max * 0.5, clean = c.mistakes === 0, tip = (fast ? 1 : 0) + (clean ? 1 : 0);
    G.served++; G.wages += 1; G.tips += tip; if (clean) G.perfect++; c.step = 'done'; c.tip = tip;
    c.note = (c.note ? c.note + ' ' : '') + c.name + ': "Mahalo!"' + (tip ? ' Tip: ' + tip + ' KC' + (fast && clean ? ' for quick, careful service.' : fast ? ' for quick service.' : ' for no mistakes.') : '');
    blip('ding'); render(); say(c.note); c.wait = 1.6;
  }
  function walkOut() { var c = G.cust; G.left++; c.step = 'done'; c.tip = 0; c.note = c.name + ': "Ah, no worries, I come back later." Next customer!'; c.wait = 1.6; blip('oops'); render(); say(c.note); }
  function endShift() {
    G.done = true; G.cust = null; var pay = Math.min(CAP, G.wages + G.tips), first = !P.paid.first; if (first) P.paid.first = 1;
    G.pay = pay + (first ? 5 : 0); P.shifts = (P.shifts | 0) + 1; P.served = (P.served | 0) + G.served; if (G.served > (P.best | 0)) P.best = G.served; changed();
    if (G.pay && opts.onReward) try { opts.onReward(G.pay, 'Golden Shot Bar shift: ' + G.served + ' served' + (first ? ' (first shift bonus)' : '')); } catch (e) { }
    render(); say('Shift done. ' + G.served + ' served, ' + G.tips + ' KC in tips. JAH Run says mahalo!');
  }
  function tick(dt) {
    if (!G || G.done || !G.cust) return; var c = G.cust;
    if (c.step === 'done') { c.wait -= dt; if (c.wait <= 0) nextCustomer(); return; }
    c.patience -= dt; if (c.patience <= 0) { c.patience = 0; walkOut(); return; }
    if (ui.pat) { ui.pat.style.width = Math.max(0, c.patience / c.max * 100) + '%'; ui.pat.style.background = c.patience / c.max > 0.5 ? '#4ac06a' : c.patience / c.max > 0.25 ? '#e8b923' : '#e07a3a'; }
  }
  function loop(now) { raf = requestAnimationFrame(loop); var dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; tick(dt); }

  /* ---------- the page ---------- */
  function css() {
    if (document.getElementById('gsr-css')) return; var st = document.createElement('style'); st.id = 'gsr-css';
    st.textContent = '#gsr{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 20%,#3a2a12,#120c06);font-family:system-ui,sans-serif;color:#f6efdc;touch-action:manipulation;user-select:none;-webkit-user-select:none}' +
      '#gsr .gsr-box{width:min(920px,96vw);max-height:96vh;overflow:auto;background:rgba(20,35,58,.95);border:2px solid #d4af37;border-radius:16px;padding:12px 16px;box-sizing:border-box}' +
      '#gsr h2{font-family:Georgia,serif;color:#f2c14e;margin:0;font-size:26px}#gsr .gsr-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}#gsr .gsr-sub{color:#d9cfb8;margin:4px 0 8px}' +
      '#gsr button{min-height:52px;min-width:52px;padding:0 14px;font-size:17px;font-weight:700;border-radius:12px;border:2px solid #d4af37;background:#14233a;color:#f6efdc;cursor:pointer;font-family:inherit}#gsr button:disabled{opacity:.4;cursor:default}' +
      '#gsr button.go{background:#2f6b3a}#gsr button:focus-visible{outline:3px solid #fff;outline-offset:2px}#gsr button[aria-pressed=true]{background:#d4af37;color:#14233a}' +
      '#gsr .gsr-cust{display:flex;gap:12px;align-items:center;background:rgba(0,0,0,.25);border-radius:12px;padding:10px}#gsr .gsr-face{width:64px;height:64px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font:700 22px Georgia,serif;color:#14233a}' +
      '#gsr .gsr-say{font-size:19px;line-height:1.35}#gsr .gsr-pat{height:10px;background:#333;border-radius:6px;overflow:hidden;margin-top:6px}#gsr .gsr-pat i{display:block;height:100%;width:100%;background:#4ac06a}' +
      '#gsr .gsr-steps{display:flex;gap:6px;margin:10px 0;font-size:15px}#gsr .gsr-steps span{flex:1;text-align:center;padding:6px;border-radius:8px;background:rgba(255,255,255,.08)}#gsr .gsr-steps span.on{background:#d4af37;color:#14233a;font-weight:700}#gsr .gsr-steps span.ok{background:#2f6b3a}' +
      '#gsr .gsr-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}#gsr .gsr-drink{flex:1 1 150px;min-height:78px;display:flex;flex-direction:column;align-items:center;justify-content:center}#gsr .gsr-drink small{font-weight:600;opacity:.85}' +
      '#gsr .gsr-tray{min-height:54px;display:flex;flex-wrap:wrap;gap:6px;align-items:flex-end;padding:8px;margin:8px 0;border-radius:10px;background:#6a4a2e}#gsr .gsr-cup{width:26px;height:40px;border-radius:4px 4px 8px 8px;border:2px solid rgba(0,0,0,.35)}' +
      '#gsr .gsr-reg{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media (max-width:640px){#gsr .gsr-reg{grid-template-columns:1fr}}#gsr .gsr-screen{background:#0e1a10;color:#9fe870;font:700 20px ui-monospace,monospace;border-radius:10px;padding:10px;min-height:120px;line-height:1.5}' +
      '#gsr .gsr-keys{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#gsr .gsr-note{min-height:26px;margin:8px 0 0;color:#ffe9a8;font-size:16px}#gsr .gsr-coin{border-radius:50%;width:66px;height:66px;background:#b8952e;color:#14233a}' +
      '#gsr .gsr-sr{position:absolute;left:-9999px}';
    document.head.appendChild(st);
  }
  function build() {
    css(); root = el('div', { id: 'gsr', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Golden Shot Bar register' }); document.body.appendChild(root);
    ui.box = el('div', { class: 'gsr-box' }); root.appendChild(ui.box); ui.live = el('p', { class: 'gsr-sr', 'aria-live': 'polite' }); root.appendChild(ui.live);
    window.addEventListener('keydown', onKey, true);
  }
  function header(title, sub) {
    var top = el('div', { class: 'gsr-top' }); top.appendChild(el('h2', {}, title)); btn(top, 'Close', close, '', 'close'); ui.box.appendChild(top);
    if (sub) ui.box.appendChild(el('p', { class: 'gsr-sub' }, sub));
  }
  var FACE = ['#e8b923', '#9fd04a', '#f0a14a', '#7fd8ff', '#f2c14e', '#e0b48a'];
  function render() {
    if (!root) return; var b = ui.box; b.innerHTML = ''; ui.pat = null;
    if (!G) {   // the start: JAH Run asks you to cover the register
      header('Golden Shot Bar · the register', 'JAH Run: "Eh, can you cover the register? When someone orders: make it, ring it up, and count the change. Prices are in Kanaka Coin."');
      var fs = el('div', { class: 'gsr-row', role: 'group', 'aria-label': 'How hard' }); fs.appendChild(el('b', {}, 'How hard: '));
      Object.keys(DIFF).forEach(function (k) { var x = btn(fs, DIFF[k].label, function () { P.diff = k; render(); }, '', 'diff:' + k); x.setAttribute('aria-pressed', String((P.diff || 'normal') === k)); }); b.appendChild(fs);
      b.appendChild(el('p', { class: 'gsr-sub' }, 'Easy: the register adds it up and shows the change. Normal: you add up the total. Hard: bigger orders, less time, fewer hints.'));
      b.appendChild(el('p', { class: 'gsr-sub' }, 'Menu: ' + menu.map(function (m) { return m.name + ' ' + m.price + ' KC'; }).join(' · ') + '. Shifts worked: ' + (P.shifts | 0) + (P.best ? ' · most served in a shift: ' + P.best : '') + '.'));
      var row = el('div', { class: 'gsr-row' }); btn(row, 'Start a shift', function () { startShift(P.diff || 'normal'); }, 'go', 'start'); b.appendChild(row); return;
    }
    if (G.done) {
      header('Shift done!', 'JAH Run: "' + (G.served >= 7 ? 'Ho, you one natural! Mahalo plenty.' : G.served >= 4 ? 'Good shift, mahalo!' : 'Mahalo for helping. Come back anytime.') + '"');
      b.appendChild(el('p', { class: 'gsr-say' }, 'Served ' + G.served + ' of ' + PER_SHIFT + (G.perfect ? ' · ' + G.perfect + ' with no mistakes' : '') + ' · pay ' + G.wages + ' KC and tips ' + G.tips + ' KC' + (G.pay > Math.min(CAP, G.wages + G.tips) ? ' · first shift bonus 5 KC' : '') + '. You earned ' + G.pay + ' KC.'));
      var r2 = el('div', { class: 'gsr-row' }); btn(r2, 'Another shift', function () { startShift(P.diff); }, 'go', 'again'); btn(r2, 'Done for now', close, '', 'done'); b.appendChild(r2); return;
    }
    var c = G.cust; header('Golden Shot Bar · customer ' + G.n + ' of ' + PER_SHIFT, null);
    var cu = el('div', { class: 'gsr-cust' }), face = el('div', { class: 'gsr-face', 'aria-hidden': 'true' }, c.name.replace(/^(Aunty|Uncle|Bruddah|A|Two) /, '').charAt(0)); face.style.background = FACE[G.n % FACE.length]; cu.appendChild(face);
    var col = el('div', {}); col.style.flex = '1'; col.appendChild(el('div', { class: 'gsr-say' }, c.name + ': "' + orderText(c.order) + ', please."'));
    var pat = el('div', { class: 'gsr-pat', role: 'img', 'aria-label': 'Patience' }), bar = el('i'); bar.style.width = (c.patience / c.max * 100) + '%'; pat.appendChild(bar); col.appendChild(pat); ui.pat = bar; cu.appendChild(col); b.appendChild(cu);
    var steps = el('div', { class: 'gsr-steps' }), order = ['make', 'ring', 'change'], at = c.step === 'done' ? 3 : order.indexOf(c.step);
    ['1 Make it', '2 Ring it up', '3 Give change'].forEach(function (t, i) { steps.appendChild(el('span', { class: i === at ? 'on' : i < at ? 'ok' : '' }, (i < at ? '✓ ' : '') + t)); }); b.appendChild(steps);
    // the tray: cups for what you have made
    var tray = el('div', { class: 'gsr-tray', role: 'img', 'aria-label': 'Tray: ' + (trayCount(c.tray) ? orderText(c.tray) : 'empty') });
    Object.keys(c.tray).forEach(function (id) { for (var i = 0; i < c.tray[id]; i++) { var cup = el('span', { class: 'gsr-cup' }); cup.style.background = (LOOK[id] || ['#ccc'])[0]; tray.appendChild(cup); } });
    if (!trayCount(c.tray)) tray.appendChild(el('span', {}, 'The tray is empty'));
    b.appendChild(tray);
    if (c.step === 'make') {
      var dr = el('div', { class: 'gsr-row' });
      menu.forEach(function (m) { var x = el('button', { type: 'button', class: 'gsr-drink', 'data-gsr': 'drink:' + m.id }); x.appendChild(el('span', {}, m.name)); x.appendChild(el('small', {}, m.price + ' KC · ' + (c.tray[m.id] | 0) + ' of ' + (c.order[m.id] | 0))); x.style.borderColor = (LOOK[m.id] || ['#d4af37'])[0]; x.addEventListener('click', function () { addDrink(m.id); }); dr.appendChild(x); });
      b.appendChild(dr); var r3 = el('div', { class: 'gsr-row' }); r3.style.marginTop = '8px'; btn(r3, 'Clear tray', clearTray, '', 'clear'); b.appendChild(r3);
    } else if (c.step === 'ring') {
      var reg = el('div', { class: 'gsr-reg' }), scr = el('div', { class: 'gsr-screen', 'aria-live': 'polite' });
      Object.keys(c.order).forEach(function (id) { scr.appendChild(el('div', {}, c.order[id] + ' × ' + nameOf(id, 1) + ' @ ' + price(id) + ((G.d.lines || c.showLines) ? ' = ' + c.order[id] * price(id) : ''))); });
      scr.appendChild(el('div', {}, 'TOTAL: ' + (G.d.autoTotal ? '?' : (c.typed || '_')) + ' KC')); reg.appendChild(scr);
      var right = el('div', {});
      if (!G.d.autoTotal) { var keys = el('div', { class: 'gsr-keys', role: 'group', 'aria-label': 'Register keys' }); ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'C', '0', '⌫'].forEach(function (k) { btn(keys, k, function () { key(k); }, '', 'key:' + k); }); right.appendChild(keys); }
      var r4 = el('div', { class: 'gsr-row' }); r4.style.marginTop = '8px'; btn(r4, G.d.autoTotal ? 'Ring it up' : 'Enter total', ringUp, 'go', 'ring'); right.appendChild(r4); reg.appendChild(right); b.appendChild(reg);
    } else if (c.step === 'change') {
      var due = c.paid - c.total; b.appendChild(el('p', { class: 'gsr-say' }, 'Total ' + c.total + ' KC · they paid ' + c.paid + ' KC' + (G.d.showDue || c.showDue ? ' · change due ' + due + ' KC' : '') + ' · your change: ' + given(c) + ' KC'));
      var cr = el('div', { class: 'gsr-row' }); COINS.forEach(function (v) { btn(cr, String(v), function () { coin(v); }, 'gsr-coin', 'coin:' + v).setAttribute('aria-label', 'Add ' + v + ' KC'); });
      btn(cr, 'Undo', undoCoin, '', 'undo'); btn(cr, 'Give change', giveChange, 'go', 'give'); b.appendChild(cr);
    }
    b.appendChild(el('p', { class: 'gsr-note' }, c.note || ''));
  }
  function onKey(e) {   // keyboard: 1 2 3 add drinks, digits type the total, Enter rings up or gives change, Esc closes
    if (!isOpen() || e.type !== 'keydown') return; var c = G && G.cust;
    if (e.code === 'Escape') { close(); e.preventDefault(); e.stopPropagation(); return; }
    if (c && c.step === 'make' && /^Digit[1-9]$/.test(e.code)) { var m = menu[+e.code.slice(5) - 1]; if (m) addDrink(m.id); e.preventDefault(); }
    else if (c && c.step === 'ring' && /^(Digit|Numpad)[0-9]$/.test(e.code)) { key(e.code.slice(-1)); e.preventDefault(); }
    else if (c && c.step === 'ring' && e.code === 'Backspace') { key('⌫'); e.preventDefault(); }
    else if (c && (e.code === 'Enter' || e.code === 'NumpadEnter') && document.activeElement && document.activeElement.tagName !== 'BUTTON') { if (c.step === 'ring') ringUp(); else if (c.step === 'change') giveChange(); e.preventDefault(); }
    e.stopPropagation();
  }
  function open(o) {
    opts = o || {}; P = opts.progress || {}; P.paid = P.paid || {}; P.shifts = P.shifts | 0; P.served = P.served | 0; P.best = P.best | 0; if (!DIFF[P.diff]) P.diff = 'normal';
    menu = (opts.menu && opts.menu.length ? opts.menu : MENU0).map(function (m) { return { id: m.id, name: m.name, price: m.price | 0 }; }).filter(function (m) { return m.price > 0; }).slice(0, 4); if (!menu.length) menu = MENU0;
    if (!root) build(); root.style.display = 'flex'; G = null; render(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    setTimeout(function () { var f = root.querySelector('button.go'); if (f) f.focus(); }, 30);
  }
  function close() { if (!root) return; cancelAnimationFrame(raf); raf = 0; root.style.display = 'none'; G = null; if (opts.onClose) try { opts.onClose(); } catch (e) { } }
  function isOpen() { return !!root && root.style.display === 'flex'; }
  window.GoldenRegister = { open: open, close: close, isOpen: isOpen,
    _debug: { state: function () { return G; }, start: function (d) { startShift(d); }, tick: tick, add: addDrink, clear: clearTray, key: key, ring: ringUp, coin: coin, undo: undoCoin, give: giveChange, seed: function (fn) { rnd = fn || Math.random; }, total: orderTotal } };
})();
