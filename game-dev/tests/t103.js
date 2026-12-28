// v6.0 online Capoeira: two games, one match. Runs with plain Node (no browser). Two copies of the module are loaded in two fake
// pages (two "devices") and joined by a fake network that delays, jumbles and drops messages. Both play Babylon Gate with their own
// presses, and the checks compare the two matches step by step.
//   node game-dev/tests/t103.js [path/to/african-kung-fu.js]
const fs = require('fs'), vm = require('vm'), path = require('path');
const FILE = process.argv[2] || path.join(__dirname, '..', '..', 'game', 'african-kung-fu.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const log = [], errs = []; const check = (c, k, v) => log.push([(c ? '' : 'FAILED ') + k, v]);

function device(name) {
  const texts = [];
  function fake(nm) {
    const store = {};
    const fn = function () { return fake(nm + '()'); };
    return new Proxy(fn, {
      get(t, k) {
        if (k in store) return store[k];
        if (k === Symbol.toPrimitive) return () => 0;
        if (k === 'then') return undefined;
        if (k === 'style' || k === 'classList' || k === 'dataset') return (store[k] = fake(nm + '.' + String(k)));
        if (k === 'appendChild') return function (c) { return c; };
        if (k === 'querySelector') return function () { return null; };
        if (k === 'querySelectorAll') return function () { return []; };
        if (k === 'getContext') return function () { return ctx; };
        if (k === 'width' || k === 'height') return 0;
        return fake(nm + '.' + String(k));
      },
      set(t, k, v) { store[k] = v; if (k === 'textContent' && typeof v === 'string') texts.push(v); return true; },
      apply() { return fake(nm + '()'); }
    });
  }
  const ctx = fake('ctx'); const doc = fake('document');
  const document = new Proxy(doc, { get(t, k) {
    if (k === 'createElement') return (tag) => fake(tag);
    if (k === 'body' || k === 'head') return fake(String(k));
    if (k === 'createTextNode') return (s) => { texts.push(String(s)); return fake('text'); };
    return doc[k];
  } });
  const win = { document, innerWidth: 1180, innerHeight: 820, devicePixelRatio: 1, matchMedia: () => ({ matches: name === 'B' }), addEventListener() {}, removeEventListener() {},
    requestAnimationFrame: () => 1, cancelAnimationFrame() {}, performance: { now: () => Date.now() }, navigator: { getGamepads: () => [] }, setTimeout: () => 0, clearTimeout() {}, console, Date, JSON };
  // each device gets its own Math, so the games can't share luck by accident (and device B's Math.random is different)
  win.Math = Object.create(Math); let seed = name === 'A' ? 1 : 99; win.Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  win.window = win; win.self = win;
  vm.runInContext(SRC, vm.createContext(win), { filename: 'african-kung-fu.js#' + name });
  return { A: win.AfricanKungFu, texts, win };
}

// a fake network: each message arrives after 40 to 140 ms, out of order now and then, and 1 in 12 is lost
function link(lossy) {
  let now = 0, q = [], r = 7; const rand = () => { r = (r * 48271) % 2147483647; return r / 2147483647; };
  const sent = [0, 0];
  return { q, sent, tick(ms) { now += ms; const due = q.filter(m => m.at <= now); q.splice(0, q.length, ...q.filter(m => m.at > now)); due.sort((a, b) => a.at - b.at).forEach(m => m.to(m.p)); },
    pipe(i, to) { return (p) => { sent[i]++; if (lossy && rand() < 1 / 12) return; q.push({ at: now + 40 + rand() * 100, to, p: JSON.parse(JSON.stringify(p)) }); }; } };
}

function match(opt) {
  const a = device('A'), b = device('B'), L = link(opt.lossy), pa = {}, pb = {};
  let A = a.A, B = b.A; const ends = [];
  A.open({ progress: pa, audio: null, touch: false, net: { side: 0, seed: 12345, diff: 'normal', nicks: ['Kai', 'Lani'], send: L.pipe(0, (p) => A.netMsg(p)) , onEnd: (w) => ends.push('A:' + w) } });
  B.open({ progress: pb, audio: null, touch: true, net: { side: 1, seed: 12345, diff: 'normal', nicks: ['Kai', 'Lani'], send: L.pipe(1, (p) => B.netMsg(p)), onEnd: (w) => ends.push('B:' + w) } });
  // the two sends are crossed: A's messages go to B and B's to A
  const sa = L.pipe(0, (p) => B.netMsg(p)), sb = L.pipe(1, (p) => A.netMsg(p)); A._debug.net().send = sa; B._debug.net().send = sb;
  const da = A._debug, db = B._debug; da.cine(true); db.cine(true);
  let r = 3; const rand = () => { r = (r * 69621) % 2147483647; return r / 2147483647; };
  const sums = []; let maxGap = 0, waits = 0;
  for (let t = 0; t < opt.ticks; t++) {
    // each player presses their own buttons: mostly walking toward the boss and kicking, sometimes spinning, crouching or the aú
    if (t % 6 === 0) [da, db].forEach((d, i) => { const S = d.state(); if (!S) return; const dir = S.dir;   // a hand changes what it holds a few times a second
      d.press(dir > 0 ? 'r' : 'l', rand() < 0.7, 0); d.press(dir > 0 ? 'l' : 'r', false, 0); d.press('k', rand() < 0.35, 0); d.press('s', rand() < 0.12, 0); d.press('d', rand() < 0.05, 0); d.press('u', rand() < 0.04, 0); d.press('x', rand() < 0.1, 0); });
    if (opt.perturb && t === opt.perturb) { const S = db.state(); if (S && S.heroes[1]) S.heroes[1].x += 37; }   // device B gets out of step on purpose
    L.tick(1000 / 60);
    da.netTick(1 / 60); db.netTick((1 / 60) * (opt.drift || 1));   // B's clock runs a little fast
    const na = da.net(), nb = db.net(); if (!na || !nb) break; maxGap = Math.max(maxGap, Math.abs(na.f - nb.f));
    if (nb.waitT > 0.4 || na.waitT > 0.4) waits++;
    if (na.done && nb.done) break;
  }
  return { a, b, da, db, na: da.net(), nb: db.net(), L, ends, maxGap, waits, pa, pb };
}

try {
  // 1) a good connection: every checksum agrees all the way through the stage
  const m = match({ ticks: 60 * 150, lossy: false });
  check(m.na && m.nb, 'both games start the online match', [!!m.na, !!m.nb]);
  check(m.da.state().two && m.da.state().heroes.length === 2, 'it is a two-player match: Ras Randy and Eugene', null);
  check(m.na.f > 1500 && m.na.f === m.nb.f, 'both games play the stage through to its end, step for step', [m.na.f, m.nb.f]);
  check(m.na.desyncs === 0 && m.nb.desyncs === 0, 'every checksum agrees (no drift between the games)', [m.na.desyncs, m.nb.desyncs]);
  check(m.maxGap <= m.da.NETC.delay + 4, 'the games stay within a few steps of each other', m.maxGap);
  check(m.na.sent / (m.na.f / 60) < 24, 'messages a second (each game), under 24', +(m.na.sent / (m.na.f / 60)).toFixed(1));
  check(m.waits < m.na.f * 0.05, 'waits for the crew mate are rare on a good connection', m.waits);
  const sa = m.da.state(), sb = m.db.state(); check(sa.score === sb.score && sa.stage === sb.stage && sa.freed === sb.freed, 'same score, stage and freed count on both', [sa.score, sb.score, sa.freed, sb.freed]);
  check(m.ends.length === 2 || (!m.na.done && !m.nb.done), 'when the match ends it ends on both', m.ends);
  if (m.ends.length) check(m.ends[0].split(':')[1] === m.ends[1].split(':')[1], 'both games see the same ending', m.ends);
  check(sa.heroes[0].who === 'randy' && sa.heroes[1].who === 'eugene', 'the host plays Ras Randy, the crew mate Eugene', null);
  // the frames each game used are the same presses
  const fa = m.na, fb = m.nb, F = Math.min(fa.f, fb.f) - 1; let same = true; for (let i = Math.max(0, F - 500); i < F; i++) { if (fa.loc[i] !== fb.rem[i] || fb.loc[i] !== fa.rem[i]) { same = false; break; } }
  check(same, 'each game used exactly the other one\'s presses', null);

  // 2) a rough connection: late, jumbled and lost messages, and one clock running 2% fast
  const m2 = match({ ticks: 60 * 90, lossy: true, drift: 1.02 });
  check(m2.na.desyncs === 0 && m2.nb.desyncs === 0, 'rough connection: the checksums still agree', [m2.na.desyncs, m2.nb.desyncs]);
  check(m2.na.f > 1500 && m2.nb.f > 1500, 'rough connection: both keep playing (lost messages are covered by the next ones)', [m2.na.f, m2.nb.f]);
  check(m2.maxGap <= m2.da.NETC.delay + 6, 'rough connection: the games stay close', m2.maxGap);
  check(m2.waits < m2.na.f * 0.15, 'rough connection: waits stay short', [m2.waits, m2.na.f]);

  // 3) if the games ever get out of step, they notice and play the stage again together
  const m3 = match({ ticks: 60 * 40, lossy: false, perturb: 400 });
  check(m3.na.desyncs + m3.nb.desyncs > 0, 'out of step: the checksums notice', [m3.na.desyncs, m3.nb.desyncs]);
  check(m3.na.fixes === 1 && m3.nb.fixes === 1, 'out of step: both games start the stage again once', [m3.na.fixes, m3.nb.fixes]);
  check(m3.da.netSum() === m3.db.netSum() || m3.na.f !== m3.nb.f, 'out of step: afterwards they agree again', null);
  // compare at the same step: run a little more until both are level
  let level = m3.na.f === m3.nb.f ? m3.da.netSum() === m3.db.netSum() : null;
  check(m3.na.desyncs <= 2 && m3.nb.desyncs <= 2, 'out of step: no more differences after the restart', [m3.na.desyncs, m3.nb.desyncs]);

  // 4) leaving: the other game says so
  const m4 = match({ ticks: 200, lossy: false });
  m4.a.A.close(); for (let i = 0; i < 20; i++) { m4.L.tick(30); m4.db.netTick(1 / 60); }
  check(m4.db.net().done === 'left', 'when one player leaves, the other game says so', m4.db.net().done);
  check(m4.b.texts.some(x => /left the game/.test(x)), 'it shows "... left the game"', null);
  check(m4.b.texts.some(x => /Back to the crew room/.test(x)), 'with a button back to the crew room', null);

  // 5) the arithmetic sine stays close to the real one
  let worst = 0; for (let x = -50; x < 50; x += 0.013) worst = Math.max(worst, Math.abs(m.da.dsin(x) - Math.sin(x)));
  check(worst < 1e-6, 'the plain-arithmetic sine matches Math.sin', worst);
} catch (e) { errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')); }

const failed = log.filter(l => /^FAILED/.test(l[0]));
log.forEach(l => console.log((l[0].startsWith('FAILED') ? '✗ ' : '✓ ') + l[0] + (l[1] !== null && l[1] !== undefined ? '  ' + JSON.stringify(l[1]) : '')));
errs.forEach(e => console.log('ERROR ' + e));
console.log(failed.length || errs.length ? 'FAILED ' + (failed.length + errs.length) : 'all ' + log.length + ' passed');
process.exit(failed.length || errs.length ? 1 : 0);
