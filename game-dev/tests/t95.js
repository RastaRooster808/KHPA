// v5.3 Ras Randy's Capoeira: the moves from Solo's reference clip. Runs with plain Node (no browser): a fake page stands in
// for the DOM and the canvas, the module is loaded as is, and the fight is stepped through AfricanKungFu._debug.
//   node game-dev/tests/t95.js [path/to/african-kung-fu.js]
// Checks: the kick string (martelo, ponteira, bênção), the spin string (armada, meia lua de frente, chapa giratória), bênção
// and queixada on the move, the rolê (low, moving, under high throws), the macaquinho (back flip away), the chapa stopping a
// boss charge, a guard freed by each new move, the help text, every pose drawn without errors, and no thrown errors.
// v5.4: the crouch is the negativa (named once per crouch). Not covered here: how the poses look (needs a real browser) and the 3D roda hall.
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
  const d = A._debug; const progress = {};
  try { A.open({ progress, audio: null, touch: true }); } catch (e) { errs.push('open: ' + e.message); }
  check(texts.some(t => /Ras Randy's Capoeira/.test(t)), "the menu is titled Ras Randy's Capoeira", texts.filter(t => /Capoeira/.test(t)).slice(0, 2));
  check(texts.some(t => /Ponteira/.test(t) && /Bênção/.test(t) && /Chapa giratória/.test(t) && /Queixada/.test(t) && /Rolê/.test(t) && /Macaquinho/.test(t)), 'the help text names every new move', null);
  ['ponteira', 'bencao', 'meialua', 'chapa', 'queixada'].forEach(m => check(!!A.MOVES[m], 'move ' + m + ' exists', A.MOVES[m] && A.MOVES[m].name));
  d.cine(false); d.start({ diff: 'normal', stage: 1 }); d.beatOff(true);
  const S = () => d.state();
  const reset = () => { const s = S(), h = s.hero; s.foes = []; s.shots = []; s.boss = []; s.fx = []; h.act = null; h.air = false; h.maca = false; h.y = 0; h.crouch = false; h.role = false; h.hurtT = 0; h.grabbed = []; h.hp = h.max; h.face = 1; h.x = 900; s.phase = 'play'; s.spawnT = 99; s.hazT = 99; s.arena = false; ['l', 'r', 'u', 'd', 'k', 's', 'x'].forEach(k => d.press(k, 0)); d.step(1 / 60, 2); };
  const tap = (k) => { d.press(k, 1); d.step(1 / 60, 1); d.press(k, 0); };
  const seen = (fn, frames) => { const out = []; for (let i = 0; i < frames; i++) { fn(i); d.step(1 / 60, 1); const a = S().hero.act; if (a && out[out.length - 1] !== a.mv) out.push(a.mv); } return out; };
  const run = (label, fn) => { try { fn(); } catch (e) { errs.push(label + ': ' + e.message); } };

  run('kick string', () => { reset(); const got = seen(i => { if (i === 0 || i === 12 || i === 24) tap('k'); }, 70); check(got.join(',') === 'martelo,ponteira,bencao', 'Kick ×3: martelo → ponteira → bênção', got); });
  run('spin string', () => { reset(); const got = seen(i => { if (i === 0 || i === 20 || i === 38) tap('s'); }, 100); check(got.join(',') === 'armada,meialua,chapa', 'Spin ×3: armada → meia lua de frente → chapa giratória', got); });
  run('single kick', () => { reset(); const got = seen(i => { if (i === 0) tap('k'); }, 40); check(got.join(',') === 'martelo', 'one Kick is still just the martelo', got); });
  run('bencao on the move', () => { reset(); d.press('r', 1); d.step(1 / 60, 3); const x0 = S().hero.x; tap('k'); const mv = S().hero.act && S().hero.act.mv; d.press('r', 0); d.step(1 / 60, 20); check(mv === 'bencao' && S().hero.x > x0 + 10, 'Kick while walking: bênção, stepping in', { mv, moved: Math.round(S().hero.x - x0) }); });
  run('queixada on the move', () => { reset(); d.press('l', 1); d.step(1 / 60, 3); const x0 = S().hero.x; tap('s'); const h = S().hero, mv = h.act && h.act.mv, face = h.face; d.press('l', 0); d.step(1 / 60, 24); check(mv === 'queixada' && face === -1 && S().hero.x < x0 - 10, 'Spin while walking left: queixada, stepping left', { mv, face, moved: Math.round(S().hero.x - x0) }); });
  run('role', () => { reset(); d.press('d', 1); d.step(1 / 60, 2); const x0 = S().hero.x; d.press('r', 1); d.step(1 / 60, 30); const h = S().hero; check(h.role && h.crouch && h.x > x0 + 40, 'Crouch + move: the rolê rolls low', { role: h.role, crouch: h.crouch, moved: Math.round(h.x - x0) }); d.press('r', 0); d.press('d', 0); d.step(1 / 60, 2); check(!S().hero.role, 'let go: the rolê stops', S().hero.role); });
  run('negativa', () => { reset(); d.press('d', 1); d.step(1 / 60, 3); const s = S(), h = s.hero, named = s.fx.some(f => f.txt === 'Negativa'); const hp0 = h.hp; s.shots.push({ kind: 'bola', x: h.x + 40, y: 120, vx: -300, h: 'high', r: 14, t: 0 }); d.step(1 / 60, 20);
    d.step(1 / 60, 10); const again = s.fx.filter(f => f.txt === 'Negativa').length; d.press('d', 0); d.step(1 / 60, 2);
    check(h.crouch === false && named && again === 1 && s.hero.hp === hp0, 'v5.4 crouch is the Negativa: named once, a high throw passes over', { named, again, hp0, hp: s.hero.hp }); });
  run('macaquinho', () => { reset(); d.press('d', 1); d.step(1 / 60, 2); const x0 = S().hero.x; d.press('u', 1); d.step(1 / 60, 1); d.press('u', 0); d.press('d', 0); const h = S().hero, up = h.air && h.maca; d.step(1 / 60, 6); tap('k'); const kicked = !!(S().hero.act); d.step(1 / 60, 80); check(up && S().hero.x < x0 - 40 && !S().hero.air && !S().hero.maca && !kicked, 'Crouch + Aú: macaquinho flips back, lands, no air kick', { up, moved: Math.round(S().hero.x - x0), kicked }); });
  run('au still forward', () => { reset(); tap('u'); const h = S().hero; check(h.air && !h.maca, 'Aú standing is still the cartwheel', { air: h.air, maca: h.maca }); d.step(1 / 60, 80); });
  ['ponteira', 'bencao', 'meialua', 'chapa', 'queixada'].forEach(mv => run('free ' + mv, () => { reset(); const g = d.spawn('guard', 1); g.x = S().hero.x + 60; g.stun = 2; S().hero.act = { mv, t: 0, hits: {} }; d.step(1 / 60, 40); check(!!g.freed, 'a guard in front is freed by the ' + A.MOVES[mv].name, { freed: !!g.freed }); }));
  run('chapa stops a charge', () => { reset(); d.boss(); const s = S(), b = s.boss[0]; b.state = 'charge'; b.x = s.hero.x + 150 * s.hero.face; const hp0 = b.hp; s.hero.act = { mv: 'chapa', t: 0, hits: {} }; for (let i = 0; i < 30; i++) { b.state = 'charge'; d.step(1 / 60, 1); } check(b.hp < hp0, 'the chapa giratória lands on a charging boss (a spin stops a charge)', { hp0, hp: b.hp }); });
  run('ponteira no charge', () => { reset(); d.boss(); const s = S(), b = s.boss[0]; b.x = s.hero.x + 100 * s.hero.face; const hp0 = b.hp; s.hero.act = { mv: 'ponteira', t: 0, hits: {} }; for (let i = 0; i < 14; i++) { b.state = 'charge'; d.step(1 / 60, 1); } check(b.hp === hp0, 'a ponteira does not stop a charge', { hp0, hp: b.hp }); });
  run('role under high', () => { reset(); d.press('d', 1); d.press('r', 1); d.step(1 / 60, 4); const s = S(), hp0 = s.hero.hp; s.shots.push({ kind: 'bola', x: s.hero.x + 30, y: 120, vx: -300, h: 'high', r: 14, t: 0 }); d.step(1 / 60, 20); check(s.hero.hp === hp0, 'a high throw passes over the rolê', { hp0, hp: s.hero.hp }); d.press('d', 0); d.press('r', 0); });
  run('poses', () => {   // draw a frame in the middle of every move, the rolê and the macaquinho (frames run the module's own loop)
    let t = 1000, frames = 0; const frame = () => { t += 16; if (rafFn) { rafFn(t); frames++; } };
    ['martelo', 'ponteira', 'bencao', 'armada', 'meialua', 'chapa', 'queixada', 'rasteira', 'compasso'].forEach(mv => { reset(); [0.1, 0.3, 0.6, 0.9].forEach(f => { S().hero.act = { mv, t: A.MOVES[mv].dur * f, hits: {} }; frame(); }); });
    reset(); d.press('d', 1); d.press('r', 1); d.step(1 / 60, 3); frame(); frame(); d.press('r', 0); d.step(1 / 60, 1); d.press('u', 1); d.step(1 / 60, 1); d.press('u', 0); d.press('d', 0); for (let i = 0; i < 20; i++) frame();
    check(frames > 30, 'every new pose is drawn without an error', frames); });
  run('roda', () => { reset(); const s = S(); s.axe = 100; d.roda(); check(s.axe === 0, 'the roda opens (Iê!) and spends the Axé', s.axe); });
}
console.log(JSON.stringify(log, null, 1));
console.log('ERRORS:', errs.length ? errs.join(' || ') : 'none');
console.log(log.filter(l => /^FAILED/.test(l[0])).length ? 'SOME CHECKS FAILED' : 'ALL CHECKS PASSED');
