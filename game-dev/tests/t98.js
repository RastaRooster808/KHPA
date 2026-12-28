// v5.4 the Golden Shot Bar register. Runs with plain Node (no browser): a fake page stands in for the DOM, the module is loaded
// as is, and a shift is played through GoldenRegister._debug.
//   node game-dev/tests/t98.js [path/to/golden-register.js]
// Checks: every order uses the bar's menu and prices; the tray catches too many of a drink and moves on once it matches; Easy
// rings up the total, Normal needs the typed total (a wrong total shows the lines); exact money skips the change; the change
// must be right (a wrong count shows what is due); quick, careful service tips 2; a customer who runs out of patience just
// leaves; a shift is 8 customers and pays once, capped, with the first-shift bonus only once. Not covered: how it looks.
const fs = require('fs'), vm = require('vm'), path = require('path');
const FILE = process.argv[2] || path.join(__dirname, '..', '..', 'game', 'golden-register.js');
const log = [], errs = []; const check = (c, k, v) => log.push([(c ? '' : 'FAILED ') + k, v]);

// a fake page: every element, style and canvas call works and remembers what was set
const texts = [];
function fake(name) {
  const store = {};
  const fn = function () { return fake(name + '()'); };
  return new Proxy(fn, {
    get(t, k) {
      if (k in store) return store[k];
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === 'then') return undefined;
      if (k === 'style' || k === 'classList' || k === 'dataset') return (store[k] = fake(name + '.' + String(k)));
      if (k === 'appendChild') return function (c) { return c; };
      if (k === 'querySelector') return function () { return null; };
      if (k === 'querySelectorAll') return function () { return []; };
      if (k === 'getContext') return function () { return ctx; };
      if (k === 'width' || k === 'height') return 0;
      return fake(name + '.' + String(k));
    },
    set(t, k, v) { store[k] = v; if (k === 'textContent' && typeof v === 'string') texts.push(v); return true; },
    apply() { return fake(name + '()'); }
  });
}
const ctx = fake('ctx'); let rafFn = null;
const doc = fake('document');
const document = new Proxy(doc, { get(t, k) {
  if (k === 'createElement') return (tag) => { const e = fake(tag); return e; };
  if (k === 'body' || k === 'head') return fake(String(k));
  if (k === 'createTextNode') return (s) => { texts.push(String(s)); return fake('text'); };
  return doc[k];
} });
const win = { document, innerWidth: 1180, innerHeight: 820, devicePixelRatio: 1, matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {},
  requestAnimationFrame: (f) => { rafFn = f; return 1; }, cancelAnimationFrame() {}, performance: { now: () => Date.now() }, navigator: { getGamepads: () => [] }, setTimeout: () => 0, clearTimeout() {}, console, Math, Date, JSON };
win.window = win; win.self = win;
const sb = vm.createContext(win);
try { vm.runInContext(fs.readFileSync(FILE, 'utf8'), sb, { filename: 'golden-register.js' }); } catch (e) { errs.push('load: ' + e.message); }
const GR = win.GoldenRegister; check(!!GR && !!GR._debug, 'the module loads in a fake page', !!GR);
if (GR) {
  const d = GR._debug, progress = {}, rewards = []; let seed = 7; d.seed(() => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; });
  const run = (label, fn) => { try { fn(); } catch (e) { errs.push(label + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } };
  const menu = [{ id: 'golden-shot', name: 'Golden Shot', price: 18 }, { id: 'ginger-shot', name: 'Ginger Shot', price: 10 }, { id: 'coconut-water', name: 'Coconut Water', price: 6 }];
  run('open', () => GR.open({ progress, menu, onReward: (kc, why) => rewards.push([kc, why]), onChange() {} }));
  check(texts.some(t => /JAH Run/.test(t) && /register/.test(t)), 'JAH Run asks you to cover the register', null);
  const G = () => d.state(), C = () => G().cust;
  const make = () => { const c = C(); Object.keys(c.order).forEach(id => { for (let i = 0; i < c.order[id]; i++) d.add(id); }); };
  const typeTotal = (v) => String(v).split('').forEach(k => d.key(k));
  const change = () => { const c = C(); let due = c.paid - c.total; [20, 10, 5, 1].forEach(v => { while (due >= v) { d.coin(v); due -= v; } }); };
  const serve = () => { make(); if (C().step === 'ring') { if (!G().d.autoTotal) typeTotal(C().total); d.ring(); } if (C().step === 'change') { change(); d.give(); } };
  run('easy customer', () => {
    d.start('easy'); const c = C();
    check(Object.keys(c.order).every(id => menu.some(m => m.id === id)) && c.total === Object.keys(c.order).reduce((s, id) => s + menu.find(m => m.id === id).price * c.order[id], 0), 'the order uses the bar menu and its prices', c.order);
    const first = Object.keys(c.order)[0]; for (let i = 0; i < c.order[first]; i++) d.add(first); d.add(first);
    check(c.tray[first] === c.order[first] && c.mistakes === 1 && /enough/.test(c.note), 'too many of a drink is caught, kindly', c.note);
    make(); check(c.step === 'ring', 'a matching tray moves on to ringing it up', c.step);
    d.ring(); check(c.step === 'change' || c.step === 'done', 'Easy rings the total up for you', c.step);
    if (c.step === 'change') { d.coin(1); d.give(); check(c.showDue && /change is/.test(c.note), 'a wrong change count says what is due', c.note); d.undo(); change(); d.give(); }
    check(c.step === 'done', 'the right change finishes the customer', c.note);
  });
  run('normal totals', () => {
    d.start('normal'); const c = C(); make(); typeTotal(c.total + 1); d.ring();
    check(c.step === 'ring' && c.showLines && c.mistakes === 1, 'Normal: a wrong total is caught and the line totals show', c.note);
    typeTotal(c.total); d.ring(); check(c.step === 'change' || c.step === 'done', 'the right total rings up', c.step);
  });
  run('exact money', () => { let tries = 0; do { d.start('normal'); tries++; } while (!(C().total % 10 === 0 && C().paid === C().total) && tries < 400);
    if (C().paid === C().total) { make(); typeTotal(C().total); d.ring(); check(C().step === 'done' && /exactly/.test(C().note), 'exact money skips the change', C().note); } else check(true, 'exact money (not drawn in 400 tries)', null); });
  run('tips', () => { d.start('normal'); serve(); check(C().tip === 2 && G().tips === 2, 'quick, careful service tips 2 KC', { tip: C().tip, note: C().note }); });
  run('patience', () => { d.start('easy'); d.tick(1); const c = C(); for (let i = 0; i < 80; i++) d.tick(1); check(c.step === 'done' && /no worries/.test(c.note) && G().left === 1, 'a customer out of patience just leaves, no worries', c.note); d.tick(2); check(C() && C() !== c, 'and the next customer comes up', null); });
  run('full shift', () => {
    rewards.length = 0; d.start('normal'); let guard = 0; while (!G().done && guard++ < 50) { serve(); d.tick(2); }
    check(G().done && G().served === 8 && rewards.length === 1, 'a shift is 8 customers and pays once at the end', { served: G().served, rewards });
    check(rewards[0][0] === Math.min(24, G().wages + G().tips) + 5 && /first shift/.test(rewards[0][1]), 'pay is wages and tips (capped) plus the first-shift bonus', rewards[0]);
    check(progress.shifts >= 1 && progress.best === 8 && progress.paid.first === 1, 'progress is saved', progress);
    rewards.length = 0; d.start('hard'); guard = 0; while (!G().done && guard++ < 50) { serve(); d.tick(2); }
    check(rewards.length === 1 && !/first shift/.test(rewards[0][1]) && rewards[0][0] <= 24, 'a later shift pays wages and tips only', rewards[0]);
  });
  run('keyboard order sizes', () => { ['easy', 'normal', 'hard'].forEach(k => { for (let i = 0; i < 30; i++) { d.start(k); const n = Object.values(C().order).reduce((a, b) => a + b, 0), D = G().d; if (n < D.items[0] || n > D.items[1]) errs.push(k + ' order size ' + n); } }); check(true, 'order sizes stay within each level', null); });
}
errs.forEach(e => log.push(['FAILED error', e]));
let fails = 0; log.forEach(([k, v]) => { if (k.startsWith('FAILED')) fails++; console.log((k.startsWith('FAILED') ? '✗ ' : '✓ ') + k + (v != null && k.startsWith('FAILED') ? '  ' + JSON.stringify(v) : '')); });
console.log(fails ? fails + ' failed' : 'all ' + log.length + ' passed'); process.exit(fails ? 1 : 0);
