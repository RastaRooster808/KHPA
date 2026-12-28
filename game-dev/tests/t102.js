// v5.9 the Babylon bosses: more sinister, more devious. Runs with plain Node (no browser): a fake page stands in for the DOM and
// the canvas, the module is loaded as is, and each boss fight is stepped through AfricanKungFu._debug.
//   node game-dev/tests/t102.js [path/to/african-kung-fu.js]
// Checks: every boss has his own colours and eye glow; each signature trick works and can be beaten: the Chainmaster's hook yanks
// you in (crouch under it), the Overseer's steam vents hit only on the glowing spot, the Jailer's cage locks you until you shake
// free, the Baron's gold steals Axé and his shield blocks hits until his guards are freed, the Fencer's wall blocks the way until
// it is kicked down, the Twin Wardens rush from both sides; at half strength each boss gets angrier (a taunt, faster attacks); a
// twin gets angry when his brother is freed; the Bronze Emperor (can only be kicked when he bows after a slam), the Marble General
// (soldiers on command, a legion shield) and Senator Goldsmile (red tape, promises, the flip-flop) appear after the Baron, the
// Fencer and the Jailer; every boss has a plain plan said in his entrance; every boss and trick draws; the voices start off.
// Not covered: how it looks (see the preview).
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
const A = win.AfricanKungFu;
check(!!A && !!A._debug, 'the module loads in a fake page', !!A);
if (A) {
  const d = A._debug, progress = {};
  const run = (label, fn) => { try { fn(); } catch (e) { errs.push(label + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } };
  let t = Date.now(); const frame = () => { t += 16; if (rafFn) rafFn(t); };
  const S = () => d.state(), step = (sec) => { for (let i = 0; i < Math.round(sec * 60); i++) d.step(1 / 60, 1); };
  A.open({ progress, audio: null, touch: true }); d.cine(false); d.beatOff(true);
  const fight = (stage) => { d.start({ diff: 'normal', stage }); step(2.2); d.boss(); step(0.1); const s = S(); s.bossIn = 0; s.foes = []; s.shots = []; return s; };
  const force = (b, atk) => { b.atk = atk; b.state = 'tele'; b.t = 0; b.hitDone = false; b.cd = 99; };
  const calm = (s) => s.boss.forEach(b => { b.cd = 99; if (b.state === 'walk') b.stun = 0; });
  run('looks', () => {
    const coats = {}; [1, 2, 3, 4, 5, 6].forEach(n => { const s = fight(n); s.boss.forEach(b => { coats[b.type + (b.sub || '')] = d.SCHEME[b.type].look[b.sub ? 'coat2' : 'coat']; }); for (let i = 0; i < 20; i++) frame(); });
    const vals = Object.values(coats); check(new Set(vals).size === vals.length && vals.length === 7, 'every boss (and each twin) has his own colours', coats);
    check(Object.keys(d.SCHEME).every(k => d.SCHEME[k].taunt.length >= 3 && d.SCHEME[k].mad && d.SCHEME[k].sig), 'every boss has taunts, a phase-two line and a signature trick', null);
  });
  run('hook', () => {
    const s = fight(1), b = s.boss[0], h = s.hero; calm(s); h.x = b.x - b.face * -1 * 0 + (b.face > 0 ? 300 : -300); b.face = h.x > b.x ? 1 : -1; h.hurtT = 0;
    force(b, 'hook'); step(1.2); check(Math.abs(h.x - b.x) < 90 && h.hp < h.max, 'the Chainmaster\'s hook yanks you in', [Math.round(h.x - b.x), h.hp]);
    const s2 = fight(1), b2 = s2.boss[0], h2 = s2.hero; calm(s2); h2.x = b2.x + (b2.face > 0 ? 300 : -300); b2.face = h2.x > b2.x ? 1 : -1; h2.hurtT = 0; d.press('d', 1); force(b2, 'hook'); step(1.2); d.press('d', 0);
    check(h2.hp === h2.max && Math.abs(h2.x - b2.x) > 200, 'crouch and it misses', [h2.hp, Math.round(h2.x - b2.x)]);
  });
  run('vent', () => {
    const s = fight(2), b = s.boss[0], h = s.hero; calm(s); h.hurtT = 0; force(b, 'vent'); step(0.7); const x0 = h.x;
    check(s.shots.some(q => q.kind === 'vent' && Math.abs(q.x - x0) < 2), 'the Overseer\'s vent glows under you first', null);
    d.press(h.x > b.x ? 'r' : 'l', 1); step(0.6); d.press('r', 0); d.press('l', 0); step(0.8);
    check(h.hp === h.max, 'step off the glowing spot and the steam misses', h.hp);
    calm(s); h.hurtT = 0; force(b, 'vent'); step(1.6); check(h.hp < h.max, 'stand on it and the steam hits', h.hp);
  });
  run('cage', () => {
    const s = fight(4), b = s.boss[0], h = s.hero; calm(s); h.hurtT = 0; force(b, 'cage'); step(1.9);
    check(h.lock > 0, 'the Jailer\'s cage locks you in', h.lock); const x0 = h.x; d.press('r', 1); step(0.3); d.press('r', 0);
    check(Math.abs(h.x - x0) < 1, 'caged, you can\'t move', h.x - x0);
    for (let i = 0; i < 12; i++) { d.press(i % 2 ? 'l' : 'r', 1); d.step(1 / 60, 1); d.press('l', 0); d.press('r', 0); d.step(1 / 60, 1); }
    check(!(h.lock > 0), 'shake ◀ ▶ to break out', h.lock);
  });
  run('bribe', () => {
    const s = fight(5), b = s.boss[0], h = s.hero; calm(s); h.x = b.x + (b.face > 0 ? 250 : -250); b.face = h.x > b.x ? 1 : -1; h.hurtT = 0; s.axe = 80;
    force(b, 'bribe'); step(1.4); check(s.axe <= 40 && h.hp < h.max, 'the Baron\'s gold steals Axé', s.axe);
  });
  run('shield', () => {
    const s = fight(5), b = s.boss[0], h = s.hero; calm(s); b.rage = true; force(b, 'shield'); step(0.7); calm(s);
    check(b.shield && s.foes.filter(o => o.baronGuard).length === 2, 'in phase two the Baron hides behind two guards', s.foes.length);
    const hp0 = b.hp; h.x = b.x - b.face * 0 - 60 * (b.x > h.x ? 1 : -1); h.face = b.x > h.x ? 1 : -1; s.foes.forEach(o => { o.stun = 9; o.x = b.x + 400; });
    d.press('k', 1); d.step(1 / 60, 1); d.press('k', 0); step(0.4); check(b.hp === hp0, 'his shield blocks your kicks', hp0 - b.hp);
    s.foes.forEach(o => { o.hp = 0; o.freed = 1; }); step(0.2); check(!b.shield, 'free his guards and the shield drops', b.shield);
  });
  run('wall', () => {
    const s = fight(6), b = s.boss[0], h = s.hero; calm(s); h.x = b.x + (b.face > 0 ? 300 : -300); b.face = h.x > b.x ? 1 : -1; h.hurtT = 9;
    force(b, 'wall'); step(1.2); const w = s.shots.find(q => q.kind === 'wall'); check(w && w.vx === 0, 'the Fencer\'s wall slides out and stands', w && w.vx);
    h.hurtT = 9; h.x = w.x + (b.face > 0 ? 80 : -80); const dir = b.face > 0 ? 'l' : 'r'; d.press(dir, 1); step(1); d.press(dir, 0);
    check(Math.abs(h.x - w.x) >= w.r, 'it blocks the way', Math.round(h.x - w.x));
    h.face = w.x > h.x ? 1 : -1; d.press('s', 1); d.step(1 / 60, 1); d.press('s', 0); step(0.6); check(w.dead, 'a spin kick knocks it down', w.dead);
  });
  Math.random = (function () { let x = 0.37; return () => { x = (x * 9301 + 49297) % 233280 / 233280; return x; }; })();
  run('pincer2', () => {
    const s = fight(3), h = s.hero; calm(s); const [a, b] = s.boss; a.x = h.x - 250; b.x = h.x + 250; h.hurtT = 9;
    d.pincer(a); check(a.state === 'tele' && b.state === 'tele' && a.atk === 'charge' && b.atk === 'charge' && a.face === 1 && b.face === -1, 'the Twin Wardens rush from both sides', [a.state, b.state, a.face, b.face]);
  });
  run('rage', () => {
    const s = fight(2), b = s.boss[0]; calm(s); b.hp = Math.floor(b.max / 2); const sp0 = b.sp; step(0.1);
    check(b.rage && b.sp > sp0 && s.fx.some(f => f.k === 'say' && f.txt === d.SCHEME.overseer.mad), 'at half strength a boss gets angry, says so and moves faster', [b.rage, b.sp, sp0]);
    const s3 = fight(3); calm(s3); s3.boss[0].hp = 0; s3.boss[0].freed = 1.6; step(0.1); check(s3.boss[1].rage, 'a twin gets angry when his brother is freed', s3.boss[1].rage);
  });
  const clearBoss = (s) => { s.boss.forEach(b => { b.hp = 0; b.freed = 1.6; b.state = 'freed'; }); step(0.2); };
  run('emperor', () => {
    const s = fight(5); calm(s); clearBoss(s); const e = s.boss[0];
    check(e && e.type === 'emperor' && s.phase === 'play', 'when the Baron falls, the Bronze Emperor rises (the stage goes on)', e && e.type);
    s.bossIn = 0; e.cd = 0; const h = s.hero; h.x = e.x - (s.dir > 0 ? 70 : -70); h.face = e.x > h.x ? 1 : -1; const hp0 = e.hp;
    d.press('k', 1); d.step(1 / 60, 1); d.press('k', 0); step(0.3); check(e.hp === hp0, 'floating high, he can\'t be kicked', hp0 - e.hp);
    e.state = 'atk'; e.atk = 'slam'; e.t = 0; e.y = 10; h.hurtT = 9; step(0.6); check(e.state === 'bow', 'after a slam he bows low', e.state);
    h.x = e.x - (s.dir > 0 ? 80 : -80); h.face = e.x > h.x ? 1 : -1; h.act = null; h.lock = 0; h.grabbed = []; const hp1 = e.hp; d.press('k', 1); d.step(1 / 60, 1); d.press('k', 0); step(0.3);
    check(e.hp < hp1, 'and then he can be kicked', hp1 - e.hp);
    e.state = 'atk'; e.atk = 'stare'; e.hiT = 'high'; e.t = 0; e.hitDone = false; h.hurtT = 0; h.hp = h.max; d.press('d', 1); step(0.1); d.press('d', 0); check(h.hp === h.max, 'crouch under his high stare', h.hp);
    clearBoss(s); check(s.cleared && s.phase === 'clear', 'free him and the Tower is cleared', s.phase);
  });
  run('general', () => {
    const s = fight(6); calm(s); clearBoss(s); const gnl = s.boss[0];
    check(gnl && gnl.type === 'general', 'when the Fencer falls, the Marble General steps down', gnl && gnl.type);
    s.bossIn = 0; s.foes = []; force(gnl, 'command'); step(0.7); check(s.foes.filter(o => o.marble && !o.freed).length === 2, 'he points and two marble soldiers march', s.foes.length);
    s.foes = []; gnl.rage = true; force(gnl, 'legion'); step(0.7); check(gnl.shield && s.foes.filter(o => o.baronGuard).length === 3, 'in phase two his legion shields him', s.foes.length);
  });
  run('senator', () => {
    const s = fight(4); calm(s); clearBoss(s); const sn = s.boss[0];
    check(sn && sn.type === 'senator', 'when the Jailer falls, Senator Goldsmile steps out', sn && sn.type);
    s.bossIn = 0; const h = s.hero; h.x = sn.x + (sn.face > 0 ? 260 : -260); sn.face = h.x > sn.x ? 1 : -1; h.hurtT = 0; force(sn, 'redtape'); step(1.4);
    check(h.lock > 0 && h.lockKind === 'tape', 'his red tape ties you up', h.lock);
    for (let i = 0; i < 12; i++) { d.press(i % 2 ? 'l' : 'r', 1); d.step(1 / 60, 1); d.press('l', 0); d.press('r', 0); d.step(1 / 60, 1); } check(!(h.lock > 0), 'shake to get free', h.lock);
    calm(s); force(sn, 'promise'); step(0.7); check(s.shots.filter(q => q.kind === 'balloon').length === 2, 'he sends promises in speech balloons', s.shots.length);
    s.shots = []; calm(s); sn.state = 'walk'; sn.cd = 0; const keep = Math.random; Math.random = () => 0.01; d.step(1 / 60, 1); Math.random = keep; step(0.65);
    check(Math.sign(sn.x - h.x) === -h.face || (sn.x - h.x) * h.face < 0, 'the flip-flop: he pops up behind you', [Math.round(sn.x - h.x), h.face]);
  });
  run('plans', () => {
    check(Object.keys(d.SCHEME).length === 9 && Object.keys(d.SCHEME).every(k => d.SCHEME[k].plan && d.SCHEME[k].plan.length > 20 && d.SCHEME[k].shout), 'all nine bosses have a plain, ruthless plan and a shout', Object.keys(d.SCHEME));
    const s = fight(2); check(true, '', null); log.pop();
    d.cine(true); d.start({ diff: 'normal', stage: 3 }); step(0.1); d.boss(); const c = S().cine; check(c && /His plan: Fence off the cane road/.test(c.line), 'the entrance scene says the plan out loud', c && c.line); d.cine(false);
  });
  run('draw', () => { [1, 2, 3, 4, 5, 6].forEach(n => { const s = fight(n); s.boss.forEach(b => b.rage = true); ['hook', 'vent', 'cage', 'bribe', 'wall', 'whirl'].forEach(k => { force(s.boss[0], k); step(0.7); for (let i = 0; i < 6; i++) frame(); });
    if (n >= 4) { clearBoss(s); s.bossIn = 1; for (let i = 0; i < 6; i++) frame(); s.bossIn = 0; ['slam', 'stare', 'decree', 'command', 'legion', 'redtape', 'promise2', 'laurelHigh'].forEach(k => { const b = s.boss[0]; if (b.type === 'emperor') { b.state = 'tele'; b.atk = k === 'slam' || k === 'stare' || k === 'decree' ? k : 'stare'; b.t = 0; b.hiT = 'low'; b.tx = s.hero.x; } else force(b, k); step(0.9); for (let i = 0; i < 6; i++) frame(); }); } });
    check(true, 'every boss and trick draws (the Emperor, the General and the Senator too)', null); });
  run('voices', () => { const src = fs.readFileSync(path.join(__dirname, '..', '..', 'game', 'src', 'core', 'daynight-save.js'), 'utf8'); check(/voices: false, voicesV59: true/.test(src) && /if \(!s0\.voicesV59\) save\.voices = false/.test(src), 'the game\'s voices start off (and are switched off once for old saves)', null); });
}
errs.forEach(e => log.push(['FAILED error', e]));
log.forEach(([k, v]) => console.log((k.startsWith('FAILED') ? '✗ ' : '✓ ') + k + (v != null && k.startsWith('FAILED') ? '  ' + JSON.stringify(v) : '')));
const bad = log.filter(([k]) => k.startsWith('FAILED')).length;
console.log(bad ? bad + ' FAILED' : 'all ' + log.length + ' passed'); process.exit(bad ? 1 : 0);
