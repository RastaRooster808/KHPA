// v6.1 Hale Paʻakai, the world side. Runs with plain Node (no browser): game/src/story/sea-salt-stand.js is loaded on its own with
// the three.js stand-in (stub.js) and small stand-ins for the game's helpers, then each hook is called.
//   node game-dev/tests/t106.js
// Checks: the salt house is placed on land at Ka Lae (the sea is south, past the coast line), clear of the other Ka Lae places;
// the door spot is in front of the open end; the prompt shows only at Ka Lae near the door and opens the salt game with the saved
// progress; KC rewards reach the coins; the zone name, the missions line (after a first batch or with a batch drying) and the
// Rooster's one-time line work. Not covered: how the tunnel looks (needs a real browser).
const fs = require('fs'), vm = require('vm'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', '..', 'game', 'src', 'story', 'sea-salt-stand.js'), 'utf8');
const STUB = fs.readFileSync(path.join(__dirname, 'stub.js'), 'utf8');
const log = [], errs = []; const check = (c, k, v) => log.push([(c ? '' : 'FAILED ') + k, v]);
const KAL_OX = 20000, kalCoast = (x) => -170 + 0.0032 * x * x;
const ctx = { console, Math, JSON, window: {}, self: {} };
ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(STUB, ctx);
const said = [], toasts = [], opened = [];
Object.assign(ctx, {
  AREAS: { kalae: { id: 'kalae', ox: KAL_OX }, puna: { id: 'puna', ox: 0 } }, PLACES: {},
  addPlace(name, area, lx, z, face) { return (ctx.PLACES[name] = { name, area, x: ctx.AREAS[area].ox + lx, z, face: face || 0 }); },
  at(p, r, f) { const R = { x: -Math.cos(p.face), z: Math.sin(p.face) }, F = { x: Math.sin(p.face), z: Math.cos(p.face) }; return { x: p.x + R.x * r + F.x * f, z: p.z + R.z * r + F.z * f }; },
  CLEARINGS: [], colliders: [], groundY: () => 10, scene: { add() {} }, mat: () => ({}), box: () => new ctx.THREE.Mesh(), wallSign: () => new ctx.THREE.Group(), freezeG: (g) => g, signPost: () => ({}),
  ZW: { treesCleared: 0 }, treesOutOfBuildings: () => 0, FRAME_HOOKS: [], DEBUG_EXTRA: [], ACT_VERB: {},
  v30Consider() {}, v30Act() { return false; }, musicTick() {}, zoneName: () => 'elsewhere', missions: () => [],
  save: { coins: 5 }, persist() {}, refreshHUD() {}, toast: (t) => toasts.push(t), blocked: () => false, cs: null, started: true, px: 0, pz: 0,
  dist: (a, b, c, d) => Math.hypot(a - c, b - d), areaAt: (x) => (x > 18000 ? ctx.AREAS.kalae : ctx.AREAS.puna), gameAudio: () => null,
  roosterSay: (t) => said.push(t), SeaSalt: { open: (o) => opened.push(o), isOpen: () => false }
});
ctx.PLACES.kalPoint = { x: KAL_OX, z: -150, face: Math.PI };
['kalLonghouse:-30:-60', 'kalDigester:26:-44', 'kalMachine:42:-58', 'kalAqua:-10:-90', 'kalReef:-70:-146', 'kalSchool:-58:-82'].forEach(s => { const [n, x, z] = s.split(':'); ctx.PLACES[n] = { x: KAL_OX + +x, z: +z, face: 0 }; });
try { vm.runInContext(SRC, ctx, { filename: 'sea-salt-stand.js' }); } catch (e) { errs.push('load: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
const run = (label, fn) => { try { fn(); } catch (e) { errs.push(label + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } };
run('place', () => {
  const P = ctx.PLACES.kalSalt, D = ctx.PLACES.kalSaltDoor; check(!!P && !!D, 'the salt house and its door spot are placed', !!P);
  const lx = P.x - KAL_OX; check(P.z - 4.6 > kalCoast(lx) + 20, 'the whole tunnel stands on land, well back from the shore', { back: P.z - 4.6, coast: kalCoast(lx) });
  const near = Object.keys(ctx.PLACES).filter(n => /^kal/.test(n) && !/^kalSalt/.test(n)).map(n => [n, Math.hypot(ctx.PLACES[n].x - P.x, ctx.PLACES[n].z - P.z)]).filter(q => q[1] < 20);
  check(!near.length, 'clear of the other Ka Lae places (20 m)', near);
  check(D.z > P.z + 5 && Math.abs(D.x - P.x) < 0.01, 'the door spot is in front of the open end, inland', D);
  check(ctx.colliders.length === 1 && ctx.CLEARINGS.length === 1, 'it blocks walking like a building and clears trees', ctx.colliders);
});
run('prompt and open', () => {
  const got = []; ctx.v30Consider({ id: 'kalae' }, (...a) => got.push(a)); check(got.length === 1 && got[0][0] === 'seaSalt' && /sea salt/.test(got[0][6]), 'at Ka Lae the door asks you to make sea salt', got[0] && got[0][6]);
  const none = []; ctx.v30Consider({ id: 'puna' }, (...a) => none.push(a)); check(!none.length, 'no prompt in other areas', none.length);
  check(ctx.v30Act({ type: 'seaSalt' }) === true && opened.length === 1, 'Hold F opens the salt game', opened.length);
  const o = opened[0]; check(o.progress === ctx.save.v61.salt && o.progress.batches === 0, 'with the saved progress (save.v61.salt)', o.progress);
  o.onReward(13, 'Sea salt batch: 9 jars sold'); check(ctx.save.coins === 18 && /\+13 KC/.test(toasts.pop()), 'KC rewards reach the coins', ctx.save.coins);
  check(ctx.ACT_VERB.seaSalt === 'Make salt', 'the action reads Make salt', ctx.ACT_VERB.seaSalt);
});
run('zone, missions, rooster', () => {
  const P = ctx.PLACES.kalSalt; check(/Hale Paʻakai/.test(ctx.zoneName(P.x, P.z + 3)) && ctx.zoneName(P.x + 40, P.z) === 'elsewhere', 'the zone name near the salt house', ctx.zoneName(P.x, P.z));
  check(!ctx.missions().length, 'no missions line before the first batch', null);
  ctx.save.v61.salt.cur = { day: 6, step: 'evap', target: {} }; check(/drying \(day 6\)/.test(ctx.missions()[0].text), 'a batch drying shows in the missions', ctx.missions()[0]);
  ctx.save.v61.salt.cur = null; ctx.save.v61.salt.batches = 3; ctx.save.v61.salt.jars = 30; check(ctx.missions()[0].done === true, 'three batches count as done', ctx.missions()[0]);
  ctx.px = P.x; ctx.pz = P.z + 20; ctx.FRAME_HOOKS.forEach(f => f()); ctx.FRAME_HOOKS.forEach(f => f()); check(said.length === 1 && /paʻakai/.test(said[0].p), 'the Rooster points it out once', said);
  check(ctx.DEBUG_EXTRA.length === 1 && typeof ctx.DEBUG_EXTRA[0].saltOpen === 'function', 'debug hooks', null);
});
errs.forEach(e => log.push(['FAILED error', e]));
let fails = 0; log.forEach(([k, v]) => { if (k.startsWith('FAILED')) fails++; console.log((k.startsWith('FAILED') ? '✗ ' : '✓ ') + k + (v != null && k.startsWith('FAILED') ? '  ' + JSON.stringify(v) : '')); });
console.log(fails ? fails + ' failed' : 'all ' + log.length + ' passed'); process.exit(fails ? 1 : 0);
