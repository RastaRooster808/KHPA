// v6.1 Hale Paʻakai, sea salt at Kalapana. Runs with plain Node (no browser): a fake page stands in for the DOM, the module is loaded
// as is, and batches are played through SeaSalt._debug.
//   node game-dev/tests/t105.js [path/to/sea-salt.js]
// Checks: the numbers match Solo's plan (35 g a litre, 0.29 lb a gallon, 75% harvest, 4.6 gallons a lb, one gallon about one
// 3.5 oz jar, 230 to 460 gallons for a 50 to 100 lb pilot); only the rocky point at high tide is accepted and every bad spot says
// why; the gallons must cover the order; filters go coarse, 50, 5; open ponds and metal pans are turned down; decanting before 80%
// is caught and every batch passes through the 80 to 90% window; the brine is filtered again; harvesting early is caught and late
// costs salt and taste; drying is 150 to 200°F; the grown-up steps (lab test, DOH call, GET license) and the iodide line come
// before selling, with the shortcuts turned down; prices outside $8 to $20 are turned down; buyers get the grade they ask for;
// a batch pays once (first batch bonus only once), a batch in progress survives closing. Not covered: how it looks.
const fs = require('fs'), vm = require('vm'), path = require('path');
const FILE = process.argv[2] || path.join(__dirname, '..', '..', 'game', 'sea-salt.js');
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
try { vm.runInContext(fs.readFileSync(FILE, 'utf8'), sb, { filename: 'sea-salt.js' }); } catch (e) { errs.push('load: ' + e.message); }
const SS = win.SeaSalt; check(!!SS && !!SS._debug, 'the module loads in a fake page', !!SS);
if (SS) {
  const d = SS._debug, F = SS.FACTS, progress = {}, rewards = []; let seed = 11; d.seed(() => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; });
  const run = (label, fn) => { try { fn(); } catch (e) { errs.push(label + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } };
  run('open', () => SS.open({ progress, onReward: (kc, why) => rewards.push([kc, why]), onChange() {} }));
  check(texts.some(t => /Tūtū Kehau/.test(t) && /salt/.test(t)), 'Tūtū Kehau invites you to make salt', null);
  const B = () => d.batch();
  run('numbers', () => {
    check(F.gPerL === 35 && F.lbPerGal === 0.29 && F.harvest === 0.75 && F.galPerLb === 4.6 && F.jarOz === 3.5, 'the plan\'s numbers', F);
    check(Math.abs(1 / (F.lbPerGal * F.harvest) - F.galPerLb) < 0.01, '4.6 gallons a lb follows from 0.29 lb a gallon at 75%', 1 / (F.lbPerGal * F.harvest));
    check(Math.abs(F.gPerL * 3.785 / 453.6 - F.lbPerGal) < 0.005, '35 g a litre is about 0.29 lb a gallon', F.gPerL * 3.785 / 453.6);
    const oz = d.ozFrom(1, F.harvest); check(Math.abs(oz - 3.5) < 0.1, 'one gallon makes about one 3.5 oz jar', oz);
    check(F.pilotGal[0] === Math.round(F.pilotLb[0] * F.galPerLb) && F.pilotGal[1] === Math.round(F.pilotLb[1] * F.galPerLb), '50 to 100 lb a month is 230 to 460 gallons', F.pilotGal);
    check(SS.IODIDE === 'This salt does not supply iodide, a necessary nutrient.', 'the iodide line is word for word', SS.IODIDE);
  });
  // play one batch through, with or without mistakes
  const play = (diff, oops) => {
    d.start(diff); const b = B();
    const bad = b.spots.filter(id => id !== 'point'); if (oops) { d.spot(bad[0]); check(b.step === 'water' && b.mistakes === 1 && b.tried[bad[0]] && b.note.length > 30, diff + ': a bad water spot is turned down with a reason', b.note); }
    d.spot('point'); check(b.step === 'haul', diff + ': the rocky point at high tide is the spot', b.step);
    const g = d.galFor(b.target);
    if (oops) { d.haul(Math.max(1, Math.floor(g / 2))); check(b.step === 'haul' && /too little/.test(b.note), diff + ': too few gallons is caught', b.note); }
    if (d.batch().diff === 'hard') { String(g).split('').forEach(k => d.key(k)); d.haul(parseInt(b.typed, 10)); } else { check(d.choices().indexOf(g) >= 0, diff + ': the right gallons is one of the choices', d.choices()); d.haul(g); }
    check(b.step === 'filter' && b.gal === g, diff + ': hauled ' + g + ' gallons for ' + b.target.n + ' ' + b.target.kind, b.note);
    if (oops) { d.filter('f5'); check(b.step === 'filter' && /coarse/.test(b.note), diff + ': the fine filter first is caught', b.note); }
    ['coarse', 'f50', 'f5'].forEach(f => d.filter(f)); check(b.step === 'trays', diff + ': filters in order', b.filters);
    if (oops) { d.tray('where', 1); check(/rain/.test(b.note), diff + ': an open pond is turned down (rain)', b.note); d.tray('tray', 2); check(/metal/.test(b.note), diff + ': a metal pan is turned down', b.note); }
    d.tray('where', 0); d.tray('depth', 0); d.tray('tray', 0); check(b.step === 'evap', diff + ': covered, 2 to 4 inches, food-grade trays', b.trays);
    if (oops) { d.decant(); check(b.step === 'evap' && /80 to 90/.test(b.note), diff + ': decanting too soon is caught', b.note); }
    let seen = false, guard = 0; while (b.evap < F.decant[0] && guard++ < 200) d.day(); seen = b.evap >= F.decant[0] && b.evap <= F.decant[1];
    check(seen, diff + ': the batch reaches the 80 to 90% window (no skipping past it)', b.evap);
    d.decant(); check(b.step === 'brine', diff + ': decanted', b.note);
    if (oops) { d.brine('coarse'); check(b.step === 'brine', diff + ': the brine needs the fine filter', b.note); }
    d.brine('f5'); check(b.step === 'crystal', diff + ': the brine is filtered again', b.step);
    if (oops) { d.harvest(); check(b.step === 'crystal' && /Not yet/.test(b.note), diff + ': harvesting too soon is caught', b.note); }
    guard = 0; let inWin = false; while (b.liq > 25 && guard++ < 200) d.day(); inWin = b.liq <= 25 && b.liq >= 10;
    check(inWin, diff + ': the liquid reaches the harvest window before the bittern dries in', b.liq);
    d.harvest(); check(b.step === 'drain' && b.taste === 'clean', diff + ': harvested clean', b.note); d.drain();
    if (oops) { d.dry(0); check(/150 to 200/.test(b.note), diff + ': too cool is turned down', b.note); d.dry(2); check(/150 to 200/.test(b.note), diff + ': too hot is turned down', b.note); }
    d.dry(1); check(b.step === 'sieve' && b.jars >= 1, diff + ': dried at low heat', b.note);
    if (b.target.kind === 'lb') check(b.oz / 16 >= b.target.n - 0.05, diff + ': the salt covers the order of ' + b.target.n + ' lb', b.oz);
    else check(Math.abs(b.jars - b.target.n) <= 1, diff + ': about one jar a gallon', { jars: b.jars, gal: b.gal });
    d.sieve(); const gr = b.grades; check(gr.flake + gr.fine + gr.coarse === b.jars && b.step === 'ready', diff + ': sieved into flake, fine and coarse', gr);
    if (oops) { d.check('skiplab'); check(/concentrates/.test(b.note) && b.step === 'ready', diff + ': skipping the lab test is turned down', b.note); d.check('cottage'); check(/Department of Health/.test(b.note), diff + ': assuming the rules is turned down', b.note); }
    ['lab', 'doh', 'get'].forEach(id => d.check(id)); check(b.step === 'label', diff + ': lab test, DOH call and GET license before the label', b.checks);
    if (oops) { d.label(2); check(b.step === 'label' && /iodide/.test(b.note), diff + ': leaving the iodide line off is turned down', b.note); }
    d.label(0); check(b.step === 'price', diff + ': the iodide line goes right after the product name', b.note);
    if (oops) { d.price(3); check(/too low/.test(b.note), diff + ': $3 is too low', b.note); d.price(40); check(/\$8 to \$20/.test(b.note), diff + ': $40 is too much', b.note); }
    d.price(12); check(b.step === 'sell' && b.buyers.length === 3, diff + ': $12 a jar, three buyers', b.buyers.length);
    b.buyers.forEach((bu, i) => {
      const want = bu.want === 'any' ? ['flake', 'fine', 'coarse'].find(g2 => b.stock[g2]) : bu.want;
      if (oops && bu.want !== 'any') { const wrong = ['flake', 'fine', 'coarse'].find(g2 => g2 !== bu.want && b.stock[g2]); if (wrong) { const m = b.mistakes; d.sell(i, wrong); check(b.mistakes === m + 1 && !bu.done, diff + ': the wrong grade is turned down', b.note); oops = false; } }
      if (want && b.stock[want]) d.sell(i, want); else d.out(i);
    });
    check(b.buyers.every(x => x.done), diff + ': every buyer is served or told', b.buyers);
    d.finish(); return b;
  };
  run('easy careful batch', () => { rewards.length = 0; const b = play('easy', false); check(b.step === 'done' && rewards.length === 1, 'easy: a batch ends and pays once', rewards);
    check(rewards[0][0] === Math.min(20, b.sold) + 3 + 10 && /first batch/.test(rewards[0][1]), 'easy: jars (up to 20) + 3 careful + 10 first batch', rewards[0]);
    check(progress.batches === 1 && progress.paid.first === 1 && progress.cur === null && progress.ready.doh && progress.ready.get, 'progress is saved, the one-time steps remembered', progress); });
  run('normal batch with every mistake', () => { rewards.length = 0; const b = play('normal', true); check(rewards.length === 1 && rewards[0][0] === Math.min(20, b.sold) && !/first/.test(rewards[0][1]), 'normal: mistakes are explained, never fatal; no careful bonus; no second first-batch bonus', rewards[0]); });
  run('hard batch', () => { rewards.length = 0; const b = play('hard', true); check(b.step === 'done' && b.spots.length === 7, 'hard: all seven water spots, typed gallons', b.spots); });
  run('later batch skips the one-time steps', () => {
    d.start('normal'); const b = B(); d.spot('point'); d.haul(d.galFor(b.target)); ['coarse', 'f50', 'f5'].forEach(f => d.filter(f)); d.tray('where', 0); d.tray('depth', 0); d.tray('tray', 0);
    let g = 0; while (b.evap < 80 && g++ < 200) d.day(); d.decant(); d.brine('f5'); g = 0; while (b.liq > 25 && g++ < 200) d.day(); d.harvest(); d.drain(); d.dry(1); d.sieve();
    d.check('lab'); check(b.step === 'label', 'a later batch needs only the lab test (DOH and GET are done once)', b.checks);
  });
  run('late harvest', () => {
    d.start('easy'); const b = B(); d.spot('point'); d.haul(d.galFor(b.target)); ['coarse', 'f50', 'f5'].forEach(f => d.filter(f)); d.tray('where', 0); d.tray('depth', 0); d.tray('tray', 0);
    let g = 0; while (b.evap < 80 && g++ < 200) d.day(); d.decant(); d.brine('f5'); g = 0; while (b.liq > 0 && g++ < 400) d.day(); d.harvest();
    check(b.taste === 'bitter' && b.factor < F.harvest, 'letting the bittern dry in costs salt and makes it bitter', { taste: b.taste, factor: b.factor });
  });
  run('a batch survives closing', () => {
    d.start('normal'); const b = B(); d.spot('point'); d.haul(d.galFor(b.target)); SS.close(); check(progress.cur === b && progress.cur.step === 'filter', 'closing keeps the batch in progress', progress.cur && progress.cur.step);
    SS.open({ progress, onReward: () => {}, onChange() {} }); check(texts.some(t => /Carry on with your batch/.test(t)), 'opening again offers to carry on', null);
    const j = JSON.parse(JSON.stringify(progress)); check(j.cur && j.cur.step === 'filter', 'the saved batch is plain data (it can go in the save)', null);
  });
  run('spot reasons', () => { const bad = ['harbor', 'stream', 'drain', 'cesspool', 'rain', 'low']; let ok = 0; bad.forEach(id => { d.start('hard'); d.spot(id); if (B().step === 'water' && B().note.length > 30) ok++; }); check(ok === bad.length, 'every bad spot is turned down with a reason', ok); });
  run('gallon math', () => { check(d.galFor({ kind: 'lb', n: 2 }) === 10 && d.galOk({ kind: 'lb', n: 2 }, 10) && !d.galOk({ kind: 'lb', n: 2 }, 9) && d.galFor({ kind: 'jars', n: 8 }) === 8, '2 lb takes 10 gallons (9.2 rounded up), 8 jars take 8', null); });
}
errs.forEach(e => log.push(['FAILED error', e]));
let fails = 0; log.forEach(([k, v]) => { if (k.startsWith('FAILED')) fails++; console.log((k.startsWith('FAILED') ? '✗ ' : '✓ ') + k + (v != null && k.startsWith('FAILED') ? '  ' + JSON.stringify(v) : '')); });
console.log(fails ? fails + ' failed' : 'all ' + log.length + ' passed'); process.exit(fails ? 1 : 0);
