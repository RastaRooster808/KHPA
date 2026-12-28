// v5.4 the roda with Ras Randy, and the capoeira words. Runs with plain Node (no browser): a fake page stands in for the DOM and
// the canvas, the module is loaded as is, and the roda is stepped through AfricanKungFu._debug.
//   node game-dev/tests/t97.js [path/to/african-kung-fu.js]
// Checks: the roda opens straight from open({ mode: 'roda' }); the warm-up holds the ginga, negativa, resistência, aú, bananeira
// and rasteira; every call is answered with negativa, resistência or aú, every counter is a rasteira or meia lua; a perfect
// jogo fills the axé (3 stars, both rewards once); wrong answers never hurt and say the right word; a pause stops the roda's
// clock; every word has a meaning; the fighter's captions teach a word the first 3 times; every roda pose draws.
// Not covered here: how it looks and sounds (needs a real browser) and the 3D hall.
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
  const d = A._debug, progress = {}, rewards = [];
  const run = (label, fn) => { try { fn(); } catch (e) { errs.push(label + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } };
  let t = Date.now(); const frame = () => { t += 16; if (rafFn) rafFn(t); };
  run('open roda', () => { A.open({ progress, audio: null, touch: true, mode: 'roda', onReward: (kc, why) => rewards.push([kc, why]), onChange() {} }); });
  const S = () => d.state(), R = () => S().R;
  check(S() && S().mode === 'roda' && d.panel() === null, "open({ mode: 'roda' }) goes straight into the roda", S() && S().mode);
  const items = R().items, warm = items.filter(i => i.k === 'warm').map(i => i.w), calls = items.filter(i => i.k === 'call'), cts = items.filter(i => i.k === 'counter');
  check(['ginga', 'negativa', 'resistencia', 'au', 'bananeira', 'rasteira'].every(w => warm.includes(w)), 'the warm-up holds ginga, negativa, resistência, aú, bananeira, rasteira', warm);
  check(calls.length >= 6 && calls.every(c => ['negativa', 'resistencia', 'au'].includes(c.w) && A.MOVES[c.a]), 'every call is a real kick answered with negativa, resistência or aú', calls.map(c => c.a + '>' + c.w));
  check(cts.length === calls.length && cts.every(c => ['rasteira', 'compasso'].includes(c.w)), 'every call is followed by your counter: rasteira or meia lua de compasso', cts.map(c => c.w));
  check(Object.keys(d.WORDS).length >= 20 && ['ginga', 'negativa', 'resistencia', 'au', 'bananeira', 'rasteira', 'compasso', 'roda', 'axe', 'ie'].every(w => d.WORDS[w] && d.WORDS[w][1].length > 8), 'every word has a meaning', Object.keys(d.WORDS).length);
  // a perfect jogo: answer each prompt right on its beat, drawing a frame now and then
  run('perfect roda', () => {
    let n = 0; const due = () => R().items.filter(i => i.w && i.res == null && i.k !== 'banner');
    for (let f = 0; f < 60 * 120 && !R().done; f++) { const r = R(); const next = due()[0]; if (next && r.now >= next.at - 1 / 120) { d.rodaIn(next.w); n++; } d.step(1 / 60, 1); if (f % 7 === 0) frame(); }
    for (let f = 0; f < 200; f++) d.step(1 / 60, 1);
    check(R().done && R().pts === R().max && R().stars === 3, 'a jogo answered on every beat fills the axé: 3 stars', { pts: R().pts, max: R().max, stars: R().stars, answered: n });
    check(rewards.length === 2 && rewards.every(r => r[0] === 10), 'first jogo and full axé each pay 10 KC, once', rewards);
    check(d.panel() === 'rodaEnd' && texts.some(x => /Words you played: .*Negativa.*/.test(x)), 'the end shows the words you played', texts.filter(x => /Words you played/.test(x)).slice(-1));
    check(progress.roda && progress.roda.best === 100 && progress.roda.stars === 3, 'the best axé is saved', progress.roda);
  });
  run('second roda pays nothing', () => { d.rodaStart(); for (let f = 0; f < 60 * 120 && !R().done; f++) d.step(1 / 60, 1); d.step(1 / 60, 200); check(rewards.length === 2 && R().stars === 1, 'a second roda with no answers pays nothing more, and still ends', { rewards: rewards.length, stars: R().stars }); });
  run('wrong answers', () => {
    d.rodaStart(); const c = R().items.find(i => i.k === 'call'); while (R().now < c.at - 0.02) d.step(1 / 60, 1);
    const wrong = c.w === 'au' ? 'bananeira' : 'au'; d.rodaIn(wrong); d.step(1 / 60, 2);
    const msg = S().fx.filter(f => f.k === 'rtxt').map(f => f.txt);
    check(c.res === 'wrong' && R().you.hurt > 0 && msg.some(m => m.indexOf(d.WORDS[c.w][0]) >= 0) && S().cap && S().cap.w === c.w, 'a wrong answer is only a tap, and says the right word with its meaning', { res: c.res, msg });
    const ct = R().items.find(i => i.k === 'counter' && i.res == null); while (R().now < ct.at) d.step(1 / 60, 1); d.rodaIn(ct.w); d.step(1 / 60, 3);
    check(ct.res === 'perfect' && R().randy.act && R().randy.act.w === ct.esc, 'your counter lands and Ras Randy gets out of it with ' + ct.esc, { res: ct.res, randy: R().randy.act && R().randy.act.w });
  });
  run('free play', () => { const r = R(), p0 = r.pts; r.items.forEach(i => { if (i.k !== 'banner') i.at += 100; }); d.rodaIn('bananeira'); d.step(1 / 60, 1); check(r.pts === p0 && r.you.act.w === 'bananeira' && S().cap.w === 'bananeira', 'between prompts any move still plays and shows its word', S().cap); r.items.forEach(i => { if (i.k !== 'banner') i.at -= 100; }); });
  run('pause', () => { const s = S(), n0 = s.R.now; s.paused = true; d.step(1 / 60, 30); const same = s.R.now === n0; s.paused = false; d.step(1 / 60, 1); check(same && s.R.now > n0, 'a pause stops the roda clock', null); });
  run('poses', () => { ['ginga', 'negativa', 'resistencia', 'au', 'bananeira', 'rasteira', 'compasso', 'armada', 'bencao', 'queixada', 'martelo'].forEach(w => { [0.1, 0.5, 0.9].forEach(p => { const r = R(); r.you.act = { w, t0: r.now - p * 1, dur: 1 }; r.randy.act = { w, t0: r.now - p, dur: 1 }; frame(); }); }); check(true, 'every roda pose draws', null); });
  // the fighter teaches the words: first 3 times only
  run('fighter captions', () => {
    delete progress.words; d.cine(false); d.start({ diff: 'normal', stage: 1 }); d.beatOff(true); const s = S(), h = s.hero; s.phase = 'play'; s.spawnT = 99; s.hazT = 99;
    const tap = (k) => { d.press(k, 1); d.step(1 / 60, 1); d.press(k, 0); };
    tap('u'); const c1 = s.cap && s.cap.w; for (let i = 0; i < 4; i++) { d.step(1 / 60, 90); tap('u'); } d.step(1 / 60, 200);
    check(c1 === 'au' && progress.words.au === 3, 'the fighter shows what Aú means the first 3 times', { c1, n: progress.words.au });
    frame(); s.cap = { w: 'au', t: 2 }; frame(); check(true, 'the caption draws in the fighter', null);
  });
  check(texts.some(x => /Capoeira words and what they mean/.test(x)) || (() => { A.close(); A.open({ progress }); return texts.some(x => /Capoeira words and what they mean/.test(x)); })(), 'the menu lists the capoeira words', null);
  check(texts.some(x => x === 'Play in the roda with Ras Randy'), 'the menu has a button for the roda', null);
  run('difficulty sticks', () => {   // v5.7.1: Solo couldn't pick Hard; the menu snapped back to the last difficulty played
    const p = { diff: 'normal' }; A.close(); A.open({ progress: p }); check(d.menu.diff === 'normal', 'the menu opens on the last difficulty played', d.menu.diff);
    d.menu.diff = 'hard'; d.showMenu(); check(d.menu.diff === 'hard', 'a tap on Hard stays on Hard', d.menu.diff);
    d.menu.diff = 'easy'; d.showMenu(); check(d.menu.diff === 'easy', 'and so does Easy', d.menu.diff);
  });
}
errs.forEach(e => log.push(['FAILED error', e]));
let fails = 0; log.forEach(([k, v]) => { if (k.startsWith('FAILED')) fails++; console.log((k.startsWith('FAILED') ? '✗ ' : '✓ ') + k + (v != null && k.startsWith('FAILED') ? '  ' + JSON.stringify(v) : '')); });
console.log(fails ? fails + ' failed' : 'all ' + log.length + ' passed'); process.exit(fails ? 1 : 0);
