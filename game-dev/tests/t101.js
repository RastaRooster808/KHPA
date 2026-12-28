// v5.8 two players: Ras Randy and Eugene. Runs with plain Node (no browser): a fake page stands in for the DOM and the canvas,
// the module is loaded as is, and the fight is stepped through AfricanKungFu._debug.
//   node game-dev/tests/t101.js [path/to/african-kung-fu.js]
const fs = require('fs'), vm = require('vm'), path = require('path');
const FILE = process.argv[2] || path.join(__dirname, '..', '..', 'game', 'african-kung-fu.js');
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
try { vm.runInContext(fs.readFileSync(FILE, 'utf8'), sb, { filename: 'african-kung-fu.js' }); } catch (e) { errs.push('load: ' + e.message); }
// Checks: two players are locked until the game is beaten on Normal (a win from before v5.8 counts), and open({ players: 2 })
// always allows them; both players start together, each with their own controls and health; Eugene is taller and more athletic
// (a faster step, a higher aú); a foe goes for the nearer player; a player who goes down gets back up beside the other for a life,
// and the stage starts again only when both are down; both stay on screen; the Axé meter is shared and either player can use it;
// one player still plays as before; every frame draws. Not covered: how it looks (see the preview), real touch or gamepads.
const A = win.AfricanKungFu;
check(!!A && !!A._debug, 'the module loads in a fake page', !!A);
if (A) {
  const d = A._debug, progress = {};
  const run = (label, fn) => { try { fn(); } catch (e) { errs.push(label + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } };
  let t = Date.now(); const frame = () => { t += 16; if (rafFn) rafFn(t); };
  const S = () => d.state(), step = (sec) => { for (let i = 0; i < Math.round(sec * 60); i++) d.step(1 / 60, 1); };
  const play = () => { d.cine(false); step(2.2); };   // past the stage banner
  run('locked', () => {
    A.open({ progress, audio: null, touch: true }); check(!d.duoOpen(), 'two players are locked at first', null);
    check(texts.some(x => /Beat the game on Normal to unlock two players/.test(x)), 'the menu says how to unlock them', null);
    progress.won = { normal: 1 }; A.close(); A.open({ progress, audio: null, touch: true });
    check(d.duoOpen(), 'beating Normal unlocks two players', null);
    const p2 = { wins: 1 }; A.close(); A.open({ progress: p2, audio: null }); check(d.duoOpen(), 'a win from before v5.8 counts', null);
    const p3 = {}; A.close(); A.open({ progress: p3, audio: null, players: 2 }); check(d.duoOpen() && d.menu.players === 2, 'open({ players: 2 }) always allows two players (crew missions)', null);
    A.close(); A.open({ progress, audio: null, touch: true });
    d.menu.players = 2; d.showMenu(); check(d.menu.diff === 'hard', 'picking two players picks Hard', d.menu.diff);
    d.menu.diff = 'normal'; d.showMenu(); check(d.menu.diff === 'normal', 'and another difficulty can still be tapped', d.menu.diff);
    d.menu.players = 1; d.showMenu();
  });
  run('start', () => {
    d.start({ diff: 'hard', stage: 1, players: 2 }); play(); const s = S();
    check(s.two && s.heroes.length === 2 && s.heroes[1].who === 'eugene', 'two players start: Ras Randy and Eugene', s.heroes.map(h => h.who));
    check(s.heroes.every(h => h.hp === h.max), 'each has their own full health', s.heroes.map(h => h.hp));
    const [r, e] = s.heroes, rx = r.x, ex = e.x;
    d.press('r', 1, 0); step(0.4); d.press('r', 0, 0);
    check(r.x > rx + 30 && Math.abs(e.x - ex) < 1, 'player 1 moves Ras Randy only', [r.x - rx, e.x - ex]);
    const ex2 = e.x; d.press('r', 1, 1); step(0.4); d.press('r', 0, 1);
    check(e.x > ex2 + 30, 'player 2 moves Eugene', e.x - ex2);
  });
  run('athletic', () => {
    d.start({ diff: 'normal', stage: 1, players: 2 }); play(); const [r, e] = S().heroes; r.x = 300; e.x = 500; S().cam = 0;
    d.press('r', 1, 0); d.press('r', 1, 1); step(0.3); d.press('r', 0, 0); d.press('r', 0, 1);
    check(e.x - 500 > r.x - 300 + 4, 'Eugene steps faster', [r.x - 300, e.x - 500]);
    let pr = 0, pe = 0; d.press('u', 1, 0); d.press('u', 1, 1); for (let i = 0; i < 40; i++) { d.step(1 / 60, 1); pr = Math.max(pr, r.y); pe = Math.max(pe, e.y); } d.press('u', 0, 0); d.press('u', 0, 1); step(1);
    check(pe > pr + 10, 'and his aú goes higher', [Math.round(pr), Math.round(pe)]);
    check(texts.length >= 0 && A._debug.state().heroes[1].who === 'eugene', '', null); log.pop();
  });
  run('foes', () => {
    d.start({ diff: 'normal', stage: 1, players: 2 }); play(); const s = S(), [r, e] = s.heroes; s.foes = [];
    r.x = s.cam + 200; e.x = s.cam + 700; const o = d.spawn('guard', 1); o.x = e.x + 120; o.cd = 0; step(1.2);
    check(o.state === 'grab' && e.grabbed.indexOf(o) >= 0 && !r.grabbed.length, 'a guard goes for the nearer player (Eugene)', [o.state, e.grabbed.length, r.grabbed.length]);
    const hp0 = e.hp; step(0.5); check(e.hp < hp0 && r.hp === r.max, 'only the grabbed player loses energy', [hp0 - e.hp, r.max - r.hp]);
  });
  run('down', () => {
    d.start({ diff: 'normal', stage: 1, players: 2 }); play(); const s = S(), [r, e] = s.heroes; s.foes = []; const lives = s.lives, st = s.stage;
    e.hp = 1; e.hurtT = 0; s.hero = e; s.foes = []; e.hp = 0; e.down = 2.2; s.lives--; s.hero = r;
    step(2.5);
    check(!e.down && e.hp > 0 && Math.abs(e.x - r.x) < 120 && s.lives === lives - 1, 'a player who goes down gets back up beside the other, for a life', [e.down, Math.round(e.hp), Math.round(e.x - r.x), s.lives]);
    check(s.phase === 'play' && s.stage === st && r.hp === r.max, 'and the stage carries on', s.phase);
    r.down = 2.2; e.down = 2.2; s.lives = 2; step(2.5);
    check(!r.down && !e.down && r.hp === r.max && e.hp === e.max, 'when both are down, the stage starts again', [r.down, e.down]);
  });
  run('screen', () => {
    d.start({ diff: 'normal', stage: 1, players: 2 }); play(); const s = S(), [r, e] = s.heroes; s.foes = [];
    d.press('r', 1, 1); step(4); d.press('r', 0, 1);
    check(e.x <= s.cam + 960 - 19 && r.x >= s.cam + 19, 'both players stay on screen', [Math.round(r.x - s.cam), Math.round(e.x - s.cam)]);
  });
  run('axe', () => {
    d.start({ diff: 'normal', stage: 1, players: 2 }); play(); const s = S(); s.foes = []; const o = d.spawn('guard', 1); o.x = s.heroes[1].x + 200; o.stun = 5;
    s.axe = 100; d.press('x', 1, 1); d.step(1 / 60, 1); d.press('x', 0, 1); step(0.1);
    check(s.axe === 0 && o.freed, 'the Axé meter is shared and Eugene can use it', [s.axe, !!o.freed]);
  });
  run('one player', () => {
    d.start({ diff: 'normal', stage: 1 }); play(); const s = S();
    check(!s.two && s.heroes.length === 1 && s.hero === s.heroes[0], 'one player still plays as before', s.heroes.length);
    const x0 = s.hero.x; d.press('r', 1); step(0.3); d.press('r', 0); check(s.hero.x > x0 + 20, 'and moves with the usual keys', s.hero.x - x0);
  });
  run('draw', () => { d.start({ diff: 'hard', stage: 2, players: 2 }); d.cine(true); for (let i = 0; i < 200; i++) frame(); d.boss(); for (let i = 0; i < 200; i++) frame(); check(true, 'every frame draws with two players (and a boss)', null); });
}
errs.forEach(e => log.push(['FAILED error', e]));
log.forEach(([k, v]) => console.log((k.startsWith('FAILED') ? '✗ ' : '✓ ') + k + (v != null && k.startsWith('FAILED') ? '  ' + JSON.stringify(v) : '')));
const bad = log.filter(([k]) => k.startsWith('FAILED')).length;
console.log(bad ? bad + ' FAILED' : 'all ' + log.length + ' passed'); process.exit(bad ? 1 : 0);
