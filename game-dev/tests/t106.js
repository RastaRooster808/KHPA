// v6.1 Hale Paʻakai, the world side. Runs with plain Node (no browser): game/src/story/sea-salt-stand.js is loaded on its own with
// the three.js stand-in (stub.js) and small stand-ins for the game's helpers, then each hook is called.
//   node game-dev/tests/t106.js
// Checks: the salt house is placed by Kaimū, Kalapana, on land with the sea behind it (east), clear of the other Puna places;
// the door spot is in front of the open end, inland; before Ka Lae the door says it opens after Ka Lae and the game stays shut;
// after Ka Lae (save.ch4.arrived) the prompt opens the salt game with the saved progress; KC rewards reach the coins; the zone
// name, the missions line (after a first batch or with a batch drying) and the Rooster's one-time line (only after Ka Lae) work.
// Not covered: how the tunnel looks (needs a real browser). The whole world was also loaded in Node once to check the real spot.
const fs = require('fs'), vm = require('vm'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', '..', 'game', 'src', 'story', 'sea-salt-stand.js'), 'utf8');
const STUB = fs.readFileSync(path.join(__dirname, 'stub.js'), 'utf8');
const log = [], errs = []; const check = (c, k, v) => log.push([(c ? '' : 'FAILED ') + k, v]);
const coastX = (z) => 230 + 25 * Math.sin(z * 0.012) + 12 * Math.sin(z * 0.037), KAIMU = [206, 112];
const ctx = { console, Math, JSON, window: {}, self: {} };
ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(STUB, ctx);
const said = [], toasts = [], opened = [];
Object.assign(ctx, {
  AREAS: { kalae: { id: 'kalae', ox: 20000 }, puna: { id: 'puna', ox: 0 } }, PLACES: {}, KAIMU,
  findGround(x0, z0, ok) { if (ok(x0, z0)) return [x0, z0]; for (let r = 4; r < 160; r += 4) for (let a = 0; a < 6.283; a += 0.4) { const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (ok(x, z)) return [x, z]; } return [x0, z0]; },
  walkable: (x, z) => x < coastX(z) - 8, blockedAt: () => false, nearRoad: () => false, npcs: {}, invasives: [], plots: [], markers: [],
  addPlace(name, area, lx, z, face) { return (ctx.PLACES[name] = { name, area, x: ctx.AREAS[area].ox + lx, z, face: face || 0 }); },
  at(p, r, f) { const R = { x: -Math.cos(p.face), z: Math.sin(p.face) }, F = { x: Math.sin(p.face), z: Math.cos(p.face) }; return { x: p.x + R.x * r + F.x * f, z: p.z + R.z * r + F.z * f }; },
  CLEARINGS: [], colliders: [], groundY: (x, z) => (coastX(z) - x) * 0.12, scene: { add() {} }, mat: () => ({}), box: () => new ctx.THREE.Mesh(), wallSign: () => new ctx.THREE.Group(), freezeG: (g) => g, signPost: () => ({}),
  ZW: { treesCleared: 0 }, treesOutOfBuildings: () => 0, FRAME_HOOKS: [], DEBUG_EXTRA: [], ACT_VERB: {},
  v30Consider() {}, v30Act() { return false; }, musicTick() {}, zoneName: () => 'elsewhere', missions: () => [],
  save: { coins: 5, ch4: { arrived: false } }, persist() {}, refreshHUD() {}, toast: (t) => toasts.push(t), blocked: () => false, cs: null, started: true, px: 0, pz: 0,
  dist: (a, b, c, d) => Math.hypot(a - c, b - d), areaAt: (x) => (x > 18000 ? ctx.AREAS.kalae : ctx.AREAS.puna), gameAudio: () => null,
  roosterSay: (t) => said.push(t), SeaSalt: { open: (o) => opened.push(o), isOpen: () => false }
});
['kaimu:206:112', 'kaimuMarket:194:140', 'seaView:204:214', 'karas:150:30'].forEach(s => { const [n, x, z] = s.split(':'); ctx.PLACES[n] = { x: +x, z: +z, face: 0, area: 'puna' }; });
try { vm.runInContext(SRC, ctx, { filename: 'sea-salt-stand.js' }); } catch (e) { errs.push('load: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
const run = (label, fn) => { try { fn(); } catch (e) { errs.push(label + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } };
run('place', () => {
  const P = ctx.PLACES.kalapanaSalt, D = ctx.PLACES.kalapanaSaltDoor; check(!!P && !!D && P.area === 'puna', 'the salt house and its door spot are placed in Puna', P);
  check(Math.hypot(P.x - KAIMU[0], P.z - KAIMU[1]) < 120, 'by Kaimū, Kalapana', P);
  check(P.x + 4.6 < coastX(P.z) - 8, 'the whole tunnel stands on land, back from the shore', { back: P.x + 4.6, coast: coastX(P.z) });
  const near = Object.keys(ctx.PLACES).filter(n => ctx.PLACES[n].area === 'puna' && !/^kalapanaSalt/.test(n)).map(n => [n, Math.hypot(ctx.PLACES[n].x - P.x, ctx.PLACES[n].z - P.z)]).filter(q => q[1] < 18);
  check(!near.length, 'clear of the other Puna places (18 m)', near);
  check(D.x < P.x - 5 && Math.abs(D.z - P.z) < 0.01, 'the door spot is in front of the open end, inland (west)', D);
  check(ctx.colliders.length === 1 && ctx.CLEARINGS.length === 1, 'it blocks walking like a building and clears trees', ctx.colliders);
});
run('prompt and open', () => {
  const lk = []; ctx.v30Consider({ id: 'puna' }, (...a) => lk.push(a)); check(lk.length === 1 && lk[0][0] === 'seaSaltLocked' && lk[0][7] === true && /after you reach Ka Lae/.test(lk[0][6]), 'before Ka Lae the door says it opens after Ka Lae', lk[0] && lk[0][6]);
  ctx.v30Act({ type: 'seaSaltLocked' }); check(!opened.length && /after you reach Ka Lae/.test(toasts.pop() || ''), 'and the salt game stays shut', opened.length);
  ctx.save.ch4.arrived = true;
  const got = []; ctx.v30Consider({ id: 'puna' }, (...a) => got.push(a)); check(got.length === 1 && got[0][0] === 'seaSalt' && /sea salt/.test(got[0][6]), 'after Ka Lae the door asks you to make sea salt', got[0] && got[0][6]);
  const none = []; ctx.v30Consider({ id: 'kalae' }, (...a) => none.push(a)); check(!none.length, 'no prompt in other areas', none.length);
  check(ctx.v30Act({ type: 'seaSalt' }) === true && opened.length === 1, 'Hold F opens the salt game', opened.length);
  const o = opened[0]; check(o.progress === ctx.save.v61.salt && o.progress.batches === 0, 'with the saved progress (save.v61.salt)', o.progress);
  o.onReward(13, 'Sea salt batch: 9 jars sold'); check(ctx.save.coins === 18 && /\+13 KC/.test(toasts.pop()), 'KC rewards reach the coins', ctx.save.coins);
  check(ctx.ACT_VERB.seaSalt === 'Make salt', 'the action reads Make salt', ctx.ACT_VERB.seaSalt);
});
run('zone, missions, rooster', () => {
  const P = ctx.PLACES.kalapanaSalt; check(/Kalapana · Hale Paʻakai/.test(ctx.zoneName(P.x, P.z + 3)) && ctx.zoneName(P.x + 40, P.z) === 'elsewhere', 'the zone name near the salt house', ctx.zoneName(P.x, P.z));
  check(!ctx.missions().length, 'no missions line before the first batch', null);
  ctx.save.v61.salt.cur = { day: 6, step: 'evap', target: {} }; check(/drying \(day 6\)/.test(ctx.missions()[0].text), 'a batch drying shows in the missions', ctx.missions()[0]);
  ctx.save.v61.salt.cur = null; ctx.save.v61.salt.batches = 3; ctx.save.v61.salt.jars = 30; check(ctx.missions()[0].done === true, 'three batches count as done', ctx.missions()[0]);
  ctx.save.ch4.arrived = false; ctx.px = P.x; ctx.pz = P.z + 20; ctx.FRAME_HOOKS.forEach(f => f()); check(!said.length, 'the Rooster waits until Ka Lae', said); ctx.save.ch4.arrived = true; ctx.FRAME_HOOKS.forEach(f => f()); ctx.FRAME_HOOKS.forEach(f => f()); check(said.length === 1 && /paʻakai/.test(said[0].p), 'the Rooster points it out once', said);
  check(ctx.DEBUG_EXTRA.length === 1 && typeof ctx.DEBUG_EXTRA[0].saltOpen === 'function', 'debug hooks', null);
});
errs.forEach(e => log.push(['FAILED error', e]));
let fails = 0; log.forEach(([k, v]) => { if (k.startsWith('FAILED')) fails++; console.log((k.startsWith('FAILED') ? '✗ ' : '✓ ') + k + (v != null && k.startsWith('FAILED') ? '  ' + JSON.stringify(v) : '')); });
console.log(fails ? fails + ' failed' : 'all ' + log.length + ' passed'); process.exit(fails ? 1 : 0);
