// v5.4 the Rooster coach (game/src/story/rooster-coach.js). Runs with plain Node: the module is loaded on its own with the real
// words from game/story.js and stand-ins for the game around it (the objective, the goal, the map, Rooster's speech).
//   node game-dev/tests/t96.js
// Checks: a cheer when a step is done (once per step, with which way to go), wrong way, wandering, the help growing each time
// (way → hint → light the goal), right at the spot, a goal in another town (ride or truck), silence in scenes, menus, games and
// drives, the 40 s gap, Rooster tips off, teleports not counting as walking, and every line in both styles filled in.
const fs = require('fs'), vm = require('vm'), path = require('path');
const G = path.join(__dirname, '..', '..', 'game');
const log = [], errs = []; const check = (c, k, v) => log.push([(c ? '' : 'FAILED ') + k, v]);
const said = [], flares = [], crumbs = [];
let clock = 100000;
const ctx = {
  window: {}, console, Math, JSON, performance: { now: () => clock },
  started: true, cs: null, openN: 0, mini: false, offer: false, inputMode: 'kbd',
  px: 0, pz: 0, heading: 0, lastHintAt: -1e9, rooster: { crow: 0 },
  save: { rooster: { auto: true, style: 'island' }, v52: { truck: false } },
  FRAME_HOOKS: [], DEBUG_EXTRA: [], DRV: { on: false },
  OBJ: { id: 'faith', text: 'Find Faith on Puna St', target: 'faith' }, TGT: { x: 0, z: 100 },
};
ctx.window.KHPA_STORY = null;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(G, 'story.js'), 'utf8'), ctx, { filename: 'story.js' });
vm.runInContext(`
  var STORY = window.KHPA_STORY;
  var RT = STORY.rooster;
  var AREAS = { puna: { id: 'puna', name: 'Puna' }, hilo: { id: 'hilo', name: 'Hilo' } };
  function areaAt(x) { return x > 2000 ? AREAS.hilo : AREAS.puna; }
  function dist(a, b, c, d) { return Math.hypot(a - c, b - d); }
  function objective() { return OBJ; }
  function targetPos() { return TGT; }
  function blocked() { return openN > 0; }
  function minigameOpen() { return mini; }
  function offerOpen() { return offer; }
  function persist() {}
  function rv(line) { if (!line) return ''; if (typeof line === 'string') return line; return save.rooster.style === 'plain' ? (line.p || line.i) : (line.i || line.p); }
  function roosterSay(text, asked, raw, quip) { if (!asked && !save.rooster.auto) return; said.push(text); lastHintAt = performance.now(); }
  function cdFlare(x, z) { flares.push([x, z]); }
  function cdCrumbStart(t) { crumbs.push(t); }
`, ctx);
Object.assign(ctx, { said, flares, crumbs });
try { vm.runInContext(fs.readFileSync(path.join(G, 'src', 'story', 'rooster-coach.js'), 'utf8'), ctx, { filename: 'rooster-coach.js' }); } catch (e) { errs.push('load: ' + e.message); }
const R = () => vm.runInContext('RC', ctx);
const tick = (secs, move) => { const n = Math.round(secs * 10); for (let i = 0; i < n; i++) { clock += 100; if (move) move(); try { ctx.FRAME_HOOKS.forEach(f => f(0.1)); } catch (e) { errs.push('tick: ' + e.message); return; } } };
const last = () => said[said.length - 1] || '';
const quiet = () => { clock += 61000; };   // let the 40 s gap and 20 s since any Rooster line pass
const W = ctx.window.KHPA_STORY && ctx.window.KHPA_STORY.v54;
check(!!W && W.cheer.length >= 2 && W.wrongWay.length && W.wander.length && W.hint.length && W.showMe.length && W.close.length && W.otherArea.length, 'story.js has the v54 words', W && Object.keys(W));

// every line, both styles, fills in with no braces left
if (W) {
  const all = [].concat(W.cheer, W.wrongWay, W.wander, W.hint, W.showMe, W.close, W.otherArea, [W.way, W.otherWay, W.how.ride, W.how.truck]);
  let bad = [];
  ['island', 'plain'].forEach(st => { ctx.save.rooster.style = st; all.forEach(l => { const t = vm.runInContext('rcFill', ctx)(l, { goal: 'G.', way: 'W.', dir: 'left', far: 'near', key: 'hold F', area: 'Hilo', how: 'ride.' }); if (/[{}]/.test(t) || !t) bad.push(t); }); });
  ctx.save.rooster.style = 'island';
  check(!bad.length, 'every line fills in, both styles, nothing left in braces', bad);
}

// start: the first step, no cheer (only a step that changes)
tick(1); check(said.length === 0, 'no cheer for the step you load into', said);

// a step done: the cheer says what is next and which way (the goal is straight ahead, 100 m)
ctx.OBJ = { id: 'hilo', text: 'Meet Faith at the gate', target: 'faith' }; ctx.TGT = { x: 0, z: 100 }; tick(5);
check(said.length === 1 && /straight ahead/.test(last()) && /steps/.test(last()) && /Faith is waiting/.test(last()), 'step done: a cheer, the next step, straight ahead about N steps', last());
tick(70); check(said.length === 1, 'the cheer comes once', said.length);
// the same step again later: no second cheer
vm.runInContext("save.v54.cheered.faith = 1", ctx); ctx.OBJ = { id: 'faith', text: 'x', target: 'faith' }; tick(1); ctx.OBJ = { id: 'hilo', text: 'Meet Faith at the gate', target: 'faith' }; tick(6);
check(said.length === 1, 'a step is cheered only once per save', said.length);

// wrong way: walk away from the goal (heading south while the goal is north)
quiet(); ctx.px = 0; ctx.pz = 0; ctx.heading = Math.PI; tick(1); tick(22, () => { ctx.pz -= 0.3; });
check(said.length === 2 && /wrong way|went past/i.test(last()) && /behind us/.test(last()), 'wrong way: Rooster says so and that the goal is behind us', last());

// nudge 2 (wandering, 2.5 min no closer, moving): the step's own hint
quiet(); ctx.heading = 0; tick(160, () => { ctx.px += Math.sin(clock / 3000) * 0.4; });
check(said.length === 3 && /Faith is waiting/.test(last()) && /(help fo|real tip|big map)/i.test(last()), 'second nudge on the step: the real hint', last());

// nudge 3: he lights the goal and glides the camera
quiet(); tick(160, () => { ctx.px += Math.sin(clock / 3000) * 0.4; });
check(said.length === 4 && flares.length === 1 && crumbs.length === 1 && /(light|glow|shine)/i.test(last()), 'third nudge: Rooster lights the goal and the camera shows it', { last: last(), flares: flares.length });

// right at the spot but nothing happens for 40 s
ctx.OBJ = { id: 'jahrun', text: 'Say hi to JAH Run', target: 'jahrun' }; ctx.TGT = { x: 3, z: 3 }; ctx.px = 0; ctx.pz = 0; tick(6); const n0 = said.length;
quiet(); tick(42); check(said.length === n0 + 1 && /hold F/.test(last()), 'at the spot for 40 s: walk up close and hold F', last());
ctx.inputMode = 'touch'; quiet(); tick(42); check(/big action button/.test(last()), 'on an iPad: hold the big action button', last()); ctx.inputMode = 'kbd';

// the goal is in another town: a ride, then the truck
ctx.OBJ = { id: 'office', text: 'Go to the KHPA Office', target: 'hiloOffice' }; ctx.TGT = { x: 3000, z: 0 }; tick(6);
check(/Hilo/.test(last()) && /pull-off/.test(last()) && /wave/.test(last()), 'cheer for a step in another town: where it is and how (a ride)', last());
quiet(); tick(125); check(/Hilo/.test(last()) && /wave/.test(last()), 'two minutes later in the wrong town: Rooster says where and how', last());
ctx.save.v52.truck = true; quiet(); tick(125); check(/drive/.test(last()), 'with Faith\'s truck: drive from a pull-off', last()); ctx.save.v52.truck = false;

// silence: scenes, menus, minigames, drives, an offer on screen, Rooster tips off
const quietCases = [['a scene', () => { ctx.cs = {}; }, () => { ctx.cs = null; }], ['a menu', () => { ctx.openN = 1; }, () => { ctx.openN = 0; }], ['a minigame', () => { ctx.mini = true; }, () => { ctx.mini = false; }],
  ['a drive', () => { ctx.DRV.on = true; }, () => { ctx.DRV.on = false; }], ['tips off', () => { ctx.save.rooster.auto = false; }, () => { ctx.save.rooster.auto = true; }],
  ['Ras Randy\'s Capoeira open', () => { ctx.window.AfricanKungFu = { isOpen: () => true }; }, () => { delete ctx.window.AfricanKungFu; }]];
quietCases.forEach(([name, on, off]) => {
  ctx.OBJ = { id: 'q_' + name, text: 'Do it', target: 'x' }; ctx.TGT = { x: 0, z: 100 }; const n = said.length; on(); quiet(); tick(200, () => { ctx.px += 0.3; });
  check(said.length === n, 'nothing during ' + name, said.length - n); off(); ctx.OBJ = { id: 'faith', text: 'x', target: 'faith' }; tick(1);
});

// a teleport is not walking: jumping far away does not count as going the wrong way
ctx.OBJ = { id: 'tp', text: 'x', target: 'x' }; ctx.TGT = { x: 0, z: 100 }; ctx.px = 0; ctx.pz = 0; tick(6); quiet(); const nT = said.length;
tick(1); ctx.pz = -400; tick(21); check(said.length === nT, 'a teleport is not walking the wrong way', said.slice(nT));

// the gap: two lost moments in a row, the second waits for 40 s
ctx.OBJ = { id: 'gap', text: 'x', target: 'x' }; ctx.px = 0; ctx.pz = 0; ctx.heading = Math.PI; tick(6); quiet(); const nG = said.length;
tick(22, () => { ctx.pz -= 0.3; }); tick(22, () => { ctx.pz -= 0.3; }); check(said.length === nG + 1, 'at most one line every 40 s', said.slice(nG));

// plain English
ctx.save.rooster.style = 'plain'; ctx.OBJ = { id: 'plain1', text: 'x', target: 'x' }; ctx.TGT = { x: -100, z: 0 }; ctx.heading = 0; ctx.px = 0; ctx.pz = 0; tick(6);
check(/to your left/.test(last()) && !/ da /.test(last()), 'plain English: to your left, no Pidgin', last());
check(vm.runInContext('save.v54.nudges', ctx) >= 6 && vm.runInContext('save.v54.lit', ctx) === 1, 'save.v54 counts nudges and lit goals', vm.runInContext('save.v54', ctx));

console.log(JSON.stringify(log, null, 1));
console.log('ERRORS:', errs.length ? errs.join(' || ') : 'none');
console.log(log.filter(l => /^FAILED/.test(l[0])).length || errs.length ? 'SOME CHECKS FAILED' : 'ALL CHECKS PASSED');
