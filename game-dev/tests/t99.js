// v5.5 the cinema and the parafuso. Runs with plain Node (no browser): a fake page stands in for the DOM and the canvas, the
// module is loaded as is, and the fight is stepped through AfricanKungFu._debug.
//   node game-dev/tests/t99.js [path/to/african-kung-fu.js]
// Checks: each stage opens on its title scene with the narrator's line and plays on once it ends; any button skips a scene; a
// retry of the same stage skips the title; a boss gets an entrance scene; full Axé is the parafuso (a leap and turn that lands on
// the boss, knocks the helmet off, then the roda: the boss takes 3 and is stunned) and Ras Randy lands back on the floor; with no
// foes it still works; a cleared stage gets its scene, then the next stage's title; the narrator speaks only when voices are on;
// every scene draws. Not covered: how it looks (see the preview) or sounds.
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
  const d = A._debug, progress = {}, spoken = [];
  win.SpeechSynthesisUtterance = function (t) { this.text = t; }; win.speechSynthesis = { speak: (u) => spoken.push(u.text), cancel() {} };
  const run = (label, fn) => { try { fn(); } catch (e) { errs.push(label + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } };
  let t = Date.now(); const frame = () => { t += 16; if (rafFn) rafFn(t); };
  const S = () => d.state(), step = (sec) => { for (let i = 0; i < Math.round(sec * 60); i++) d.step(1 / 60, 1); };
  const tap = (k) => { d.press(k, 1); d.step(1 / 60, 1); d.press(k, 0); d.step(1 / 60, 1); };
  run('open', () => A.open({ progress, audio: null, touch: true, voices: true }));
  run('title scene', () => {
    d.start({ diff: 'normal', stage: 1 }); d.beatOff(true); const c = S().cine;
    check(c && c.k === 'title' && c.line === d.NARR.stage[0] && spoken[0] === d.NARR.stage[0].replace(/\.\.\./g, ','), 'stage 1 opens on its title scene, with the narrator (voices on)', c && c.line);
    frame(); step(1); frame(); const x0 = S().hero.x; step(4); check(!S().cine && S().phase === 'play', 'the scene ends and the stage plays', { phase: S().phase });
  });
  run('skip', () => { d.start({ diff: 'normal', stage: 2 }); step(0.7); tap('k'); check(!S().cine && S().phase === 'play', 'any button skips a scene', S().phase); });
  run('retry', () => { d.stage(2); check(!S().cine, 'a retry of the same stage skips its title', null); });
  run('boss and parafuso', () => {
    d.start({ diff: 'normal', stage: 1 }); step(0.7); tap('k'); d.boss(); const s = S(); check(s.cine && s.cine.k === 'boss' && s.cine.line.indexOf(d.NARR.boss.chainmaster) === 0 && /His plan: /.test(s.cine.line), 'a boss gets an entrance scene with a line and his plan (v5.9)', s.cine && s.cine.k);
    frame(); step(0.7); tap('s'); check(!s.cine && s.bossIn === 0, 'the boss scene can be skipped too', null);
    const b = s.boss[0], hp0 = b.hp; b.x = s.hero.x + 200; s.axe = 100; tap('x');
    check(s.cine && s.cine.k === 'axe' && s.cine.tgt === b && s.cap && s.cap.w === 'parafuso', 'full Axé starts the parafuso aimed at the boss, and names it', s.cine && s.cine.k);
    let air = 0; for (let i = 0; i < 60 * 3 && s.cine; i++) { d.step(1 / 60, 1); air = Math.max(air, s.hero.y); if (i % 10 === 0) frame(); }
    check(air > 100 && b.hp === hp0 - 3 && s.fx.some(f => f.k === 'helmet') && s.axe === 0, 'he leaps and turns, lands it: helmet off, the boss takes 3', { air: Math.round(air), hp0, hp: b.hp });
    check(!s.cine && s.hero.y === 0 && !s.hero.paraf && s.phase === 'play', 'Ras Randy lands back in the fight', { y: s.hero.y });
  });
  run('parafuso alone', () => { const s = S(); s.boss = []; s.foes = []; s.axe = 100; tap('x'); step(3); check(!s.cine && s.axe === 0 && s.hero.y === 0, 'with nobody around the parafuso still plays and ends', null); });
  run('clear', () => {
    const s = S(); d.boss(); step(0.6); tap('k'); s.boss.forEach(b => { b.hp = 1; }); s.axe = 100; tap('x'); step(3);
    check(s.cleared && (s.cine && s.cine.k === 'clear' || s.phase === 'clear'), 'a cleared stage gets its scene', { cine: s.cine && s.cine.k, phase: s.phase });
    frame(); step(4); check(s.stage === 2 && s.cine && s.cine.k === 'title', 'then the next stage opens on its title', { stage: s.stage, cine: s.cine && s.cine.k });
  });
  run('voices off', () => { A.close(); spoken.length = 0; A.open({ progress, audio: null, voices: false }); d.cine(true); d.start({ diff: 'normal', stage: 3 }); check(S().cine && spoken.length === 0, 'with voices off the narrator is subtitles only', spoken); });
  run('off for tests', () => { d.cine(false); d.start({ diff: 'normal', stage: 4 }); check(!S().cine, 'scenes can be switched off (for the other tests)', null); const s = S(); s.phase = 'play'; s.axe = 100; tap('x'); check(s.axe === 0 && !s.cine, 'and then Axé is the plain roda', null); });
  check(texts.some(x => /Parafuso: a tornado kick/.test(x)), 'the help text names the parafuso', null);
}
errs.forEach(e => log.push(['FAILED error', e]));
let fails = 0; log.forEach(([k, v]) => { if (k.startsWith('FAILED')) fails++; console.log((k.startsWith('FAILED') ? '✗ ' : '✓ ') + k + (v != null && k.startsWith('FAILED') ? '  ' + JSON.stringify(v) : '')); });
console.log(fails ? fails + ' failed' : 'all ' + log.length + ' passed'); process.exit(fails ? 1 : 0);
