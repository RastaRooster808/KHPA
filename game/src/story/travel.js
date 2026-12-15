/* ============================== v5.2 NO BUSES: rides, Faith's truck, driving between towns, raising the kauhale homes ============================== */
// Solo's call: buses are pointless. Every old stop is a pull-off. Until Iziah has wheels you wave from the shoulder and somebody
// you know stops (the more community trust, the sooner); each ride is a short drive with talk story, the cloud hop, and the drive
// in. In Chapter 3 Faith gives Iziah her lifted truck (then hitches home herself); from then on he drives every trip, with a
// camera program on the road, and can pull over for people waiting. The kauhale homes go up in a cutscene with the helpers you
// brought in the Kōkua Lift. The kupuna's two silver coins pay for the KHPA ID and the Motor Vehicle Operator's Certificate.
// Saved in save.v52. The trucks and the driving loop are in on-the-road.js (DRV, mode 'trip' uses DRV.hook).
var V52 = (STORY && STORY.v52) || { passes: [{ trust: 0, n: 1 }], passers: [0xe8e6df], drivers: [], handover: [], pickups: { chance: 0, riders: [] }, homes: {} };
function v52Norm() {
  var v = save.v52; if (!v || typeof v !== 'object') v = save.v52 = {};
  v.truck = !!v.truck; v.idSilver = v.idSilver | 0; if (!Array.isArray(v.helpers)) v.helpers = []; if (!v.talked || typeof v.talked !== 'object' || Array.isArray(v.talked)) v.talked = {};
  if (typeof v.pickDay !== 'number') v.pickDay = -1; ['picks', 'rides', 'drives', 'given'].forEach(function (k) { v[k] = v[k] | 0; });
  if (v.opCredit == null) v.opCredit = !!(save.khpaId && !v.idSilver && !(save.svc && save.svc.op));   // an old save paid both coins for the old bus pass
  v.opCredit = !!v.opCredit; if (v.park && (typeof v.park !== 'object' || typeof v.park.x !== 'number' || typeof v.park.area !== 'string')) v.park = null;
}
v52Norm();
function opCanPay() { return !save.svc.op && !!(save.v52.opCredit || (save.silver | 0) >= 1); }
function opFeeText() { return save.v52 && save.v52.opCredit ? 'the second silver coin you already paid' : 'one silver coin'; }

/* ---- the routes: each pull-off, where it goes, the teleport that moves you, and the old scene's arrival beats ---- */
var TRAVEL = {
  road: { from: 'hiloRoad', to: 'hilo', toName: 'Hilo', fromName: 'Puna', act: 'toHilo', scene: 'toHilo', after: function () { if (save.story.step === 3) setStep(4); } },
  bus: { from: 'hiloBus', to: 'puna', toName: 'Puna', fromName: 'Hilo', act: 'toPuna', scene: 'toPuna' },
  bus19: { from: 'hiloBus19', to: 'honokaa', toName: 'Honokaʻa', fromName: 'Hilo', act: 'toHonokaa', scene: 'toHonokaa' },
  busHilo: { from: 'honBus', to: 'hilo', toName: 'Hilo', fromName: 'Honokaʻa', act: 'toHiloFrom19', scene: 'toHiloFrom19' },
  bus11: { from: 'hiloBus11', to: 'volcano', toName: 'the volcano', fromName: 'Hilo', act: 'toVolcano', scene: 'toVolcano', after: function () { storyTick(); } },
  volBus: { from: 'volBus', to: 'hilo', toName: 'Hilo', fromName: 'Kīlauea', act: 'toHiloFrom11', scene: 'toHiloFrom11' },
  busKalae: { from: 'hiloBusKalae', to: 'kalae', toName: 'Ka Lae', fromName: 'Hilo', act: 'toKalae', scene: 'toKalae', after: function () { if (!save.ch4.arrived) { save.ch4.arrived = true; persist(); refreshHUD(); } } },
  kalBus: { from: 'kalBus', to: 'hilo', toName: 'Hilo', fromName: 'Ka Lae', act: 'fromKalae', scene: 'fromKalae' }
};
var PULL_AT = { puna: 'hiloRoad', hilo: 'hiloBus', honokaa: 'honBus', volcano: 'volBus', kalae: 'kalBus' };   // where Iziah's truck waits in each area
function canDrive() { return !!(save.v52.truck && licValid('op')); }
function rideText(type) {
  var T = TRAVEL[type]; if (!T) return '';
  if (!save.khpaId && (type === 'road' || type === 'bus')) return type === 'road' ? 'Hold F to ride to Hilo with Faith' : 'Hold F to ride back to Puna with Faith';
  if (canDrive()) return 'Hold F to drive your truck to ' + T.toName;
  return 'Hold F to wave for a ride to ' + T.toName + (save.v52.truck ? (licHeld('op') ? ' (renew your certificate to drive your truck)' : ' (pass the road test to drive your truck)') : '');
}

/* ---- roads: a lane-following path through a point (the nearest road ribbon in the same area) ---- */
function nearestRoad(x, z) {
  var best = null;
  roadLines.forEach(function (L) { if (Math.abs(L[0][0] - x) > 1200 || L.length < 2) return;
    for (var i = 1; i < L.length; i++) { var ax = L[i - 1][0], az = L[i - 1][1], dx = L[i][0] - ax, dz = L[i][1] - az, ll = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / ll, 0, 1), cx = ax + dx * t, cz = az + dz * t, d = Math.hypot(x - cx, z - cz);
      if (!best || d < best.d) best = { L: L, i: i, t: t, d: d, cx: cx, cz: cz }; } });
  return best;
}
function roadPath(x, z, before, after) {   // returns { p: path (see v51Path), sPull: distance to the point nearest (x, z) }
  var B = nearestRoad(x, z); if (!B || B.d > 45) return null; var L = B.L;
  var AR = areaAt(x);
  function walk(dir, need) {   // points from the projection along the ribbon, dir +1 / -1, until `need` metres; past a road's end
    var out = [], last = [B.cx, B.cz], prev = null, len = 0, j = dir > 0 ? B.i : B.i - 1;   // (a gate) it carries straight on, inside the area
    while (len < need && j >= 0 && j < L.length) { var q = L[j], d = dist(last[0], last[1], q[0], q[1]); if (d > 0.05) { out.push([q[0], q[1]]); len += d; prev = last; last = q; } j += dir; }
    if (len < need) { var ref = prev || (dir > 0 ? L[Math.max(0, B.i - 1)] : L[Math.min(L.length - 1, B.i)]), ux = last[0] - ref[0], uz = last[1] - ref[1], ul = Math.hypot(ux, uz);
      if (ul > 0.01) { ux /= ul; uz /= ul; while (len < need) { var nx = last[0] + ux * 5, nz = last[1] + uz * 5; if (Math.abs(nx - AR.ox) > AR.half - 14 || Math.abs(nz) > AR.half - 14) break; out.push([nx, nz]); len += 5; last = [nx, nz]; } } }
    return { pts: out, len: len };
  }
  var dir = 1, f = walk(1, after), b = walk(-1, before), f2 = walk(-1, after), b2 = walk(1, before);
  if (Math.min(1, f2.len / after) + Math.min(1, b2.len / before) > Math.min(1, f.len / after) + Math.min(1, b.len / before) + 0.05) { dir = -1; f = f2; b = b2; }
  var raw = b.pts.slice().reverse().concat([[B.cx, B.cz]]).concat(f.pts), w = L.w || 6, ln = Math.min(1.9, w / 4), pts = [];
  for (var k = 0; k < raw.length; k++) {   // keep to the right-hand lane
    var a = raw[Math.max(0, k - 1)], c = raw[Math.min(raw.length - 1, k + 1)], h = Math.atan2(c[0] - a[0], c[1] - a[1]), r = rightOf(h);
    pts.push([raw[k][0] + r.x * ln, raw[k][1] + r.z * ln]);
  }
  if (pts.length < 2) return null; var P = v51Path(pts), sp = 0; for (var m = 0; m < b.pts.length; m++) sp += dist(raw[m][0], raw[m][1], raw[m + 1][0], raw[m + 1][1]);
  return { p: P, sPull: sp, dir: dir };
}
function pathPose(P, s) { var a = pathPt(P, s); return { x: a.x, z: a.z, h: pathHead(P, s) }; }

/* ---- trucks driving by themselves (cars passing the pull-off, Keoni giving Faith a ride home, a ride driving on) ---- */
var PROPS = [];
function propDrive(T, P, s0, s1, v, o) { o = o || {}; var q = { T: T, P: P, s: s0, end: s1, v: v, vNow: o.v0 != null ? o.v0 : v, stop: !!o.stop, hide: o.hide !== false, onEnd: o.onEnd || null, delay: o.delay || 0, tag: o.tag || '' }; PROPS.push(q); return q; }
function propTick(dt) {
  for (var i = PROPS.length - 1; i >= 0; i--) {
    var q = PROPS[i]; if (q.delay > 0) { q.delay -= dt; continue; }
    var want = q.stop ? Math.min(q.v, Math.sqrt(Math.max(0, 2 * 2.8 * (q.end - q.s)))) : q.v; q.vNow += clamp(want - q.vNow, -4 * dt, 3 * dt); q.s = Math.min(q.end, q.s + Math.max(0, q.vNow) * dt);
    var a = pathPose(q.P, q.s); truckPlace(q.T, a.x, a.z, a.h); q.T.wheels.forEach(function (w) { w.spin.rotation.x += q.vNow * dt / (q.T.r || 0.42); });
    if (q.s >= q.end - 0.05 && (!q.stop || q.vNow < 0.1)) { PROPS.splice(i, 1); if (q.hide) q.T.g.visible = false; if (q.onEnd) q.onEnd(); }
  }
}
var PASS_CARS = [];
function passCar(i) {
  if (!PASS_CARS[i]) { var c = (V52.passers || [0xe8e6df])[i % (V52.passers || [1]).length]; PASS_CARS[i] = makeTruck({ color: c, lifted: i % 2 === 0 }); }
  return PASS_CARS[i];
}
var DRIVER_CARS = {};
function driverCar(d) { if (!DRIVER_CARS[d.id]) DRIVER_CARS[d.id] = makeTruck({ color: d.color || 0xe8e6df, lifted: !!d.lifted }); return DRIVER_CARS[d.id]; }

/* ============================== A TRIP: hitch a ride, or drive your truck ============================== */
var TRIP = null;
function pickDriver() {
  var pool = (V52.drivers || []).filter(function (d) { return !save.v51 || !save.v51.ride || save.v51.met[d.id]; });
  if (!pool.length) pool = V52.drivers || []; return pool.length ? pool[save.v52.rides % pool.length] : null;
}
function tripPasses() { var n = 0, rows = V52.passes || []; for (var i = 0; i < rows.length; i++) if ((save.trust | 0) >= rows[i].trust) { n = rows[i].n; break; } return n; }
function faithPending() { return !save.v52.truck && (save.story.step | 0) >= 10 && !!save.khpaId; }
function tripStart(type) {
  var T = TRAVEL[type]; if (!T || DRV.on || cs) return false; var P = PLACES[T.from]; if (!P) return false;
  var own = canDrive(), faith = !own && faithPending() && T.to === 'hilo', road = roadPath(P.x, P.z, 55, 70);
  if (!road) { playCutscene(T.scene, T.after); return true; }
  var drv = own ? null : faith ? { id: 'faith', name: 'Faith', hi: (V52.faithDrives || {}).hi, talk: (V52.faithDrives || {}).talk } : pickDriver();
  if (!own && !drv) { playCutscene(T.scene, T.after); return true; }
  var car = own ? v51Truck('iziah') : faith ? v51Truck('faith') : driverCar(drv), look = faith ? FAITH_LOOK : drv;
  var stand = { x: px, z: pz, h: heading }, start = pathPose(road.p, own ? road.sPull : 0);
  truckClear(car); car.held = true; car.parked = false;
  if (own) DRV.izFig = truckSeat(car, 'drv', 0, IZ_LOOK); else { truckSeat(car, 'drv', 0, look); }
  drvBegin('trip', car, start.x, start.z, start.h);
  TRIP = { type: type, T: T, own: own, faith: faith, drv: drv, car: car, road: road, s: own ? road.sPull : 0, phase: own ? 'board' : 'wave', t: 0, pt: 0, stand: stand, camQ: [], arr: null, pick: null, rider: null, said: {} };
  DRV.hook = TRIP_HOOK; drvText('drv-title', own ? 'Driving to ' + T.toName : faith ? 'Riding with Faith' : 'Asking for a ride'); drvText('drv-info', T.fromName + ' → ' + T.toName); drvText('drv-time', '');
  if (own) { DRV.camShot = 'low'; tripCams([['low', 2.2], ['side', 2.8], ['chase', 0]]); player.visible = false; drvSay('', 'Your truck. ' + T.toName + ' is up the road.', null, 3); v51Tone(140, 0.5, 'sawtooth', 0.03); }
  else {   // wave from the shoulder: cars go by, then someone you know pulls over
    DRV.truck = null; car.g.visible = false; player.visible = true; DRV.x = stand.x; DRV.z = stand.z; DRV.h = stand.h;
    var Q = pathPose(road.p, road.sPull), d = fwdOf(Q.h), ax = stand.x - Q.x, az = stand.z - Q.z, al = Math.hypot(ax, az) || 1;
    DRV.camFix = { x: stand.x + ax / al * 4 + d.x * 3.5, y: groundY(stand.x, stand.z) + 2.3, z: stand.z + az / al * 4 + d.z * 3.5, lx: Q.x - d.x * 16, ly: groundY(Q.x, Q.z) + 1.3, lz: Q.z - d.z * 16 };
    var n = faith ? 0 : tripPasses(); TRIP.passN = n;
    for (var i = 0; i < n; i++) propDrive(passCar(i), road.p, Math.max(0, road.sPull - 40), road.p.len, 15, { delay: 0.5 + i * 1.8, tag: 'trip' });
    TRIP.carDelay = 0.7 + n * 1.8; TRIP.carS = Math.max(0, road.sPull - 30); TRIP.carV = 10;
    drvSay('', n ? 'Wave from the shoulder. Not everybody can stop.' : 'Wave from the shoulder…', null, 3);
  }
  return true;
}
function tripCams(list) { TRIP.camQ = list.map(function (c) { return { shot: c[0], secs: c[1] }; }); TRIP.camT = 0; DRV.camShot = TRIP.camQ.length ? TRIP.camQ[0].shot : null; }
function tripCamTick(dt) {
  var Q = TRIP.camQ; if (!Q.length) return; TRIP.camT += dt;
  if (Q[0].secs > 0 && TRIP.camT >= Q[0].secs && Q.length > 1) { Q.shift(); TRIP.camT = 0; } DRV.camShot = Q[0].shot;
}
function tripTalk() {   // the driver says hello, then one talk-story moment (+trust the first time with each driver)
  var R = TRIP, d = R.drv; if (!d) return; drvSay(d.name, (d.hi || 'Hop in!').replace('{to}', R.T.toName), null, 3.4);
  if (d.talk) drvLater(3.2, function () {
    if (!TRIP || TRIP !== R) return; drvSay(d.name, d.talk.text, d.talk.choices, 0); DRV.say.t = 14;
    DRV.say.onPick = function (c) { var g = 0; if (!save.v52.talked[d.id]) { save.v52.talked[d.id] = 1; g = v51Trust(c.trust | 0); } persist(); drvSay(d.name, c.reply, null, 3.6); if (g) toast('Community trust +' + g, true); };
  });
}
var TRIP_HOOK = {
  tick: function (dt) {
    var R = TRIP; if (!R) return; R.t += dt; R.pt += dt; tripCamTick(dt);
    if (R.phase === 'wave') {   // shaka at the cars; the last one slows and stops by you
      if (typeof shakaFx !== 'undefined') shakaFx.me = Math.max(shakaFx.me || 0, 0.4);
      R.carDelay -= dt; if (R.carDelay > 0) return;
      var want = Math.min(R.carV, Math.sqrt(Math.max(0, 2 * 2.8 * (R.road.sPull - R.carS)))); R.v = R.v == null ? R.carV : R.v; R.v += clamp(want - R.v, -4 * dt, 3 * dt); R.carS = Math.min(R.road.sPull, R.carS + Math.max(0, R.v) * dt);
      var a = pathPose(R.road.p, R.carS); truckPlace(R.car, a.x, a.z, a.h); R.car.wheels.forEach(function (w) { w.spin.rotation.x += R.v * dt / (R.car.r || 0.42); });
      if (DRV.camFix) { var k = Math.min(1, dt * 2.5); DRV.camFix.lx += (a.x - DRV.camFix.lx) * k; DRV.camFix.lz += (a.z - DRV.camFix.lz) * k; }
      if (R.carS >= R.road.sPull - 0.05 && R.v < 0.12) { R.phase = 'meet'; R.pt = 0; DRV.truck = R.car; DRV.x = a.x; DRV.z = a.z; DRV.h = a.h; DRV.v = 0; R.s = R.road.sPull; tripTalk(); }
      return;
    }
    if (R.phase === 'meet') { DRV.v = 0; if (R.pt > 1.5) { R.phase = 'out'; R.pt = 0; player.visible = false; DRV.izFig = truckSeat(R.car, 'cab', 1, IZ_LOOK); DRV.camFix = null; DRV.cam = null; tripCams([['side', 2.4], ['ride', 0]]); } return; }
    if (R.phase === 'board') { DRV.v = 0; if (R.pt > 1.6) { R.phase = 'out'; R.pt = 0; } return; }
    if (R.phase === 'out') {
      var P = R.road.p; DRV.v += clamp(12 - DRV.v, -4 * dt, 2.6 * dt); R.s = Math.min(P.len, R.s + DRV.v * dt); var o = pathPose(P, R.s); DRV.x = o.x; DRV.z = o.z; DRV.h = o.h;
      if (R.s >= P.len - 0.3 || R.pt > 9) tripHop();
      return;
    }
    if (R.phase === 'in') {
      var A = R.arr, Pp = A.p, stopAt = A.sPull, pk = R.pick;
      if (pk && pk.state === 'yes') stopAt = Math.min(stopAt, pk.s - 1);
      var w = Math.min(11, Math.sqrt(Math.max(0, 2 * 2.6 * (stopAt - 0.3 - R.s)))); DRV.v += clamp(w - DRV.v, -4 * dt, 2.6 * dt); if (DRV.v < 0) DRV.v = 0; R.s = Math.min(Pp.len, R.s + DRV.v * dt);
      var o2 = pathPose(Pp, R.s); DRV.x = o2.x; DRV.z = o2.z; DRV.h = o2.h;
      if (pk && pk.state === 'yes' && R.s >= stopAt - 0.45 && DRV.v < 0.15) tripBoardRider();
      if (pk && !pk.state && R.s > pk.s - 2) { pk.state = 'passed'; if (pk.P) pk.P.sh = 2; }
      if (R.s >= A.sPull - 0.45 && DRV.v < 0.15 && (!pk || pk.state !== 'yes')) { R.phase = 'end'; tripEnd(); }
      if (R.s > A.sPull - 14 && TRIP && TRIP.camQ.length && TRIP.camQ[0].shot === 'chase') tripCams([['side', 0]]);
    }
  },
  hud: function () {
    var R = TRIP; if (!R) return; var pk = R.pick, ask = pk && !pk.state && R.phase === 'in' && R.s > pk.s - 30 && R.s < pk.s - 3;
    drvText('drv-time', ask ? 'Pull over for ' + pk.r.name + '? (F)' : R.phase === 'wave' ? (R.passN ? 'Waiting for a ride…' : 'Somebody is slowing down') : '');
    if (DRV.tk && DRV.tk.on) { DRV.tk.act.show(!!ask); DRV.tk.act.setLabel('Pick up'); DRV.tk.act.el.classList.toggle('hot', !!ask); }
  },
  act: function () { var R = TRIP, pk = R && R.pick; if (pk && !pk.state && R.phase === 'in' && R.s > pk.s - 30 && R.s < pk.s - 3) { pk.state = 'yes'; drvSay('', 'Pulling over for ' + pk.r.name + '.', null, 2.4); } },
  skip: function () { tripSkip(); }
};
function tripHop() {   // the long road between towns: up into the clouds, down onto the road into the next town
  var R = TRIP; if (!R || R.phase === 'hop') return; R.phase = 'hop'; R.pt = 0;
  playShots([{ fade: 'out', wait: 0.9 }, { title: (R.own ? 'Driving to ' : 'Riding to ') + R.T.toName, sub: R.T.fromName + ' → ' + R.T.toName, wait: 2.2, do: R.T.act },
    { fade: 'in', cam: { at: 'v52Arr', from: [-3.5, 4.8, -12], to: [-2.4, 4.2, -9], look: [0, 1.8, 6], dur: 2.2 }, wait: 1.3 }],
    function () { var Q = TRIP; if (!Q || !DRV.on) return; if (!Q.arr) { Q.phase = 'end'; tripEnd(); return; } Q.phase = 'in'; Q.pt = 0; DRV.cam = null; tripCams([['high', 2.6], ['chase', 0]]); }, null, 'tripHop');
}
var _runAction52 = runAction; runAction = function (name) {
  _runAction52(name);
  var R = TRIP; if (!R || name !== R.T.act || R.arr) return;   // the teleport has moved Iziah: set up the drive into town
  var ex = { x: px, z: pz, face: heading }, A = roadPath(ex.x, ex.z, 75, 40); R.exit = ex; R.arr = A; R.s = 0;
  if (!A) return; var a = pathPose(A.p, 0); addPlace('v52Arr', areaAt(a.x).id, a.x - AREAS[areaAt(a.x).id].ox, a.z, a.h);
  DRV.x = a.x; DRV.z = a.z; DRV.h = a.h; DRV.v = 9; truckPlace(R.car, a.x, a.z, a.h); px = a.x; pz = a.z; save.area = areaAt(a.x).id;
  if (R.own) tripPickSetup();
};
function tripPickSetup() {   // your own trips: maybe someone is waiting on the shoulder on the way in
  var R = TRIP, PK = V52.pickups || {}, A = R.arr; if (!A || A.sPull < 30) return;
  var n = (save.v52.drives * 7 + 3) % 100; if (n >= (PK.chance || 0) * 100) return;
  var pool = (PK.riders || []).filter(function (r) { return !r.met || !save.v51 || !save.v51.ride || save.v51.met[r.id]; }); if (!pool.length) return;
  var r = pool[save.v52.drives % pool.length], s = A.sPull * 0.5, a = pathPose(A.p, s), rt = rightOf(a.h), x = a.x + rt.x * 4.4, z = a.z + rt.z * 4.4;
  var P = v51People({ name: r.name, shirt: ['#6f5a9a', '#3f6f8f', '#c25a7a', '#4f8f5a'][save.v52.drives % 4], pants: '#2b2b30', hair: '#1d1410' }, Math.min(2, r.n || 1), r.keiki ? 1 : -1, x, z, Math.atan2(a.x - x, a.z - z), r.name);
  P.waveR = 60; R.pick = { r: r, s: s, P: P, state: null };
}
function tripBoardRider() {
  var R = TRIP, pk = R.pick; if (!pk || pk.state !== 'yes') return; pk.state = 'aboard'; v51Drop(pk.P);
  var n = pk.r.n || 1; for (var i = 0; i < n; i++) { var kid = pk.r.keiki && i === n - 1; if (i < 2) truckSeat(R.car, 'cab', kid ? 0 : i, { shirt: '#6f5a9a', pants: '#2b2b30', hair: '#1d1410' }, kid); else truckSeat(R.car, 'bed', i - 2, { shirt: '#6f5a9a' }); }
  var day = save.day | 0; if (save.v52.pickDay !== day) { save.v52.pickDay = day; save.v52.picks = 0; }
  var g = 0; if (save.v52.picks < ((V52.pickups || {}).perDay || 3)) { save.v52.picks++; g = v51Trust((V52.pickups || {}).trust || 1); } save.v52.given++; persist();
  drvSay(pk.r.name, 'Mahalo for stopping!', null, 2.6); if (g) toast('You stopped for ' + pk.r.name + ' · community trust +' + g, true); v51Chime();
}
function arrivalShots(T) {   // the old travel scene's beats after the teleport (arrival titles and lines), without the fade
  var sh = ((STORY && STORY.cutscenes) || {})[T.scene] || [], at = -1; sh.forEach(function (q, k) { if (q.do === T.act) at = k; });
  return sh.slice(at + 1).map(function (q) { var c = Object.assign({}, q); delete c.fade; return c; }).filter(function (q) { return q.who || q.title || q.text; });
}
function tripEnd() {
  var R = TRIP; if (!R) return; TRIP = null; DRV.hook = null; PROPS = PROPS.filter(function (q) { if (q.tag === 'trip') { q.T.g.visible = false; return false; } return true; });
  var T = R.T, car = R.car, A = R.arr, ex = R.exit || { x: px, z: pz, face: heading }, end = A ? pathPose(A.p, A.sPull) : { x: DRV.x, z: DRV.z, h: DRV.h };
  var extra = [];
  if (R.pick && R.pick.state === 'aboard') extra.push({ cam: { at: 'player', from: [2.2, 2.6, 6], to: [1.6, 2.4, 4.8], look: [0, 2, 0], dur: 2.2 }, who: R.pick.r.name, text: R.pick.r.thanks || 'Mahalo, Iziah!' });
  if (R.own) { save.v52.drives++; truckClear(car); truckPlace(car, end.x, end.z, end.h); car.parked = true; car.area = T.to; car.held = false; save.v52.park = { area: T.to, x: end.x, z: end.z, h: end.h }; }
  else { save.v52.rides++; if (!R.faith) { truckClear(car); truckSeat(car, 'drv', 0, R.drv); if (A) propDrive(car, A.p, A.sPull, A.p.len, 10, { v0: 0, tag: 'leave' }); else car.g.visible = false; } }
  persist();
  var r = rightOf(end.h); drvEnd({ x: end.x + r.x * 2.6, z: end.z + r.z * 2.6, face: end.h - Math.PI / 2 }); void ex;
  if (R.faith) { car.held = true; truckClear(car); handoverPlay(car, end, T); return; }
  var shots = (R.own ? [] : [{ cam: { at: 'player', from: [2.4, 2.8, 6.4], to: [1.8, 2.5, 5], look: [0, 2, 0], dur: 2.2 }, who: R.drv.name, text: 'A hui hou, Iziah! Keep stopping for people.' }]).concat(extra, arrivalShots(T));
  if (shots.length) playShots(shots, function () { if (T.after) T.after(); }, null, 'tripArrive'); else if (T.after) T.after();
}
function tripSkip() {   // straight to the next town (no more trust from this trip)
  var R = TRIP; if (!R || R.phase === 'hop' || R.phase === 'end' || cs) return;
  if (R.phase !== 'in') { DRV.say = null; R.phase = 'hop'; runAction(R.T.act); }
  if (R.pick && R.pick.state !== 'aboard') { v51Drop(R.pick.P); R.pick = null; }
  if (R.arr) { R.s = R.arr.sPull; var a = pathPose(R.arr.p, R.s); DRV.x = a.x; DRV.z = a.z; DRV.h = a.h; DRV.v = 0; DRV.truck = R.car; }
  R.phase = 'end'; tripEnd();
}

/* ============================== FAITH'S TRUCK (Chapter 3) ============================== */
var FAITHWAIT = null;
function handoverPlay(T, at, route) {
  T = T || v51Truck('faith'); T.held = true; var A = areaAt(at.x).id; addPlace('v52Truck', A, at.x - AREAS[A].ox, at.z, at.h);
  var rt = rightOf(at.h), fx = at.x + rt.x * 2.4 - fwdOf(at.h).x * 1.2, fz = at.z + rt.z * 2.4 - fwdOf(at.h).z * 1.2;
  var Fp = v51People(FAITH_LOOK, 1, -1, fx, fz, Math.atan2(px - fx, pz - fz), 'Faith'); Fp.waveR = 0;
  var lines = (V52.handover || []).map(function (q) { return Object.assign({}, q); }), shots = [];
  lines.forEach(function (q, i) {
    if (q.title && i < 3) { q.cam = { at: 'v52Truck', from: [-6.5, 1.2, -5], to: [-6.8, 1.0, 3.5], look: [0, 2.2, 0], dur: 3.4 }; q.wait = 3.6; q.do = 'v52Keys'; }
    else if (q.title) { q.cam = { at: 'v52Truck', from: [9, 3.2, -14], to: [8, 2.6, -8], look: [0, 1.4, 10], dur: 6 }; q.wait = 6.6; q.do = 'v52FaithHome'; }
    else if (!shots.length) q.cam = { at: 'v52Truck', from: [6.5, 2.4, 7], to: [4.8, 2.0, 5.6], look: [0, 1.8, 0], dur: 3 };
    else if (q.who === 'Iziah') q.cam = { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 };
    shots.push(q);
    if (q.who === 'Iziah' && !licHeld('op')) shots.push({ who: 'Faith', text: V52.noCert || 'Pass your road test first.' });
  });
  HANDOVER = { T: T, at: at, Fp: Fp };
  playShots(shots, function () {
    var H = HANDOVER; HANDOVER = null; if (H && H.Fp) v51Drop(H.Fp); runAction('v52Keys');
    T.held = false; T.parked = true; T.area = A; truckClear(T); truckPlace(T, at.x, at.z, at.h); save.v52.park = { area: A, x: at.x, z: at.z, h: at.h }; persist(); refreshHUD();
    toast(canDrive() ? "Faith's truck is yours: hold F at any pull-off to drive" : "Faith's truck is yours: pass the road test to drive it", true);
    if (route && route.after) route.after();
  }, null, 'v52Handover');
}
var HANDOVER = null;
var _runAction52b = runAction; runAction = function (name) {
  if (name === 'v52Keys') { if (!save.v52.truck) { save.v52.truck = true; truckRacks(v51Truck('faith')); persist(); refreshHUD(); } return; }
  if (name === 'v52FaithHome') {   // Faith waves on the shoulder; Uncle Keoni stops; she climbs in and they go
    var H = HANDOVER; if (!H) return; var R = roadPath(H.at.x, H.at.z, 45, 60); if (!R) { if (H.Fp) H.Fp.g.visible = false; return; }
    var kd = (V52.drivers || []).filter(function (d) { return d.id === 'keoni'; })[0] || { id: 'keoni', color: 0xe8e6df, lifted: true }, car = driverCar(kd);
    truckClear(car); truckSeat(car, 'drv', 0, kd);
    propDrive(car, R.p, 0, Math.max(0, R.sPull - 7), 13, { stop: true, hide: false, delay: 0.4, onEnd: function () {
      if (H.Fp) H.Fp.g.visible = false; truckSeat(car, 'cab', 1, FAITH_LOOK);
      propDrive(car, R.p, Math.max(0, R.sPull - 7), R.p.len, 12, { v0: 0, delay: 0.6 });
    } });
    return;
  }
  return _runAction52b(name);
};
function faithWaitTick() {   // a save already in Chapter 3 without the truck: Faith waits in Hilo by her truck
  var want = faithPending() && !DRV.on && !HANDOVER && areaAt(px).id === 'hilo' && !(TRIP);
  if (!want) { if (FAITHWAIT && !HANDOVER) { v51Drop(FAITHWAIT.Fp); FAITHWAIT.T.held = false; FAITHWAIT.T.g.visible = false; FAITHWAIT = null; } return; }
  if (FAITHWAIT) return; var P = PLACES.hiloBus, R = P && roadPath(P.x, P.z, 10, 10); if (!R) return;
  var at = pathPose(R.p, R.sPull), T = v51Truck('faith'); truckClear(T); truckSeat(T, 'drv', 0, FAITH_LOOK); T.held = true; truckPlace(T, at.x, at.z, at.h);
  var rt = rightOf(at.h), fx = at.x + rt.x * 2.6, fz = at.z + rt.z * 2.6, Fp = v51People(FAITH_LOOK, 1, -1, fx, fz, at.h - Math.PI / 2, 'Faith'); Fp.waveR = 0;
  FAITHWAIT = { T: T, at: at, Fp: Fp, x: fx, z: fz };
}

/* ---- Iziah's truck waits at the pull-off in whatever area he is in ---- */
function parkSpot(A) {
  if (save.v52.park && save.v52.park.area === A) return save.v52.park;
  var P = PLACES[PULL_AT[A]]; if (!P) return null; var R = roadPath(P.x, P.z, 12, 12); if (!R) return null; var a = pathPose(R.p, Math.max(0, R.sPull - 8));
  return { area: A, x: a.x, z: a.z, h: a.h };
}
function v52Park() {
  if (!save.v52.truck) return; var T = v51Truck('iziah'); if (T.held || (DRV.on && DRV.truck === T)) return;
  var A = areaAt(px).id; if (T.parked && T.area === A) return;
  var w = parkSpot(A); if (!w) { T.g.visible = false; T.parked = false; T.area = null; return; }
  truckClear(T); truckPlace(T, w.x, w.z, w.h); T.parked = true; T.area = A;
}
FRAME_HOOKS.push(function (dt) { if (!started) return; propTick(Math.min(dt, 0.1)); faithWaitTick(); v52Park(); riseTick(Math.min(dt, 0.1)); });

/* ============================== RAISING THE KAUHALE HOMES ============================== */
var RISE = null;
function riseTick(dt) {
  var R = RISE; if (!R) return; R.t += dt; var k = ease5(R.t / R.dur); if (R.g) R.g.scale.y = Math.max(0.04, k);
  if (R.t - (R.tick || 0) > 0.35 && k < 1) { R.tick = R.t; v51Tone(180 + (R.n++ % 3) * 40, 0.06, 'square', 0.03); }
  R.ppl.forEach(function (P) { P.rigs.forEach(function (rg) { rg.update(dt, { speed: 0, swing: Math.sin(R.t * 7 + P.x) > 0.3 }); }); });
  if (R.t >= R.dur && !R.cs) { if (R.g) R.g.scale.y = 1; }
}
function homeRaise(i, then) {
  var H = (typeof kauhaleG !== 'undefined' && kauhaleG.homes) ? kauhaleG.homes[i] : null, p = PLACES.kauhale; if (!p) { if (then) then(); return; }
  var bp = kauhaleBuildPoint(i), q = at(p, kauhaleSlot(i), 0); addPlace('v52Home', 'hilo', q.x - AREAS.hilo.ox, q.z, p.face);
  var names = save.v52.helpers.slice(-4), ppl = [], HM = V52.homes || {};
  names.forEach(function (nm, k) { var a = (k / Math.max(1, names.length)) * Math.PI * 2 + 0.6, x = q.x + Math.cos(a) * 4.2, z = q.z + Math.sin(a) * 3.6; ppl.push(v51People({ name: nm, shirt: ['#3f6f8f', '#e0b040', '#c25a7a', '#4f8f5a'][k % 4], pants: '#2b2b30', hair: '#1d1410' }, 1, -1, x, z, Math.atan2(q.x - x, q.z - z), nm)); });
  if (H) H.scale.y = 0.04; RISE = { g: H, t: 0, dur: 2.8, n: 0, ppl: ppl, cs: true };
  var tt = (HM.title || 'Raising home {n} of {homes}').replace('{n}', i + 1).replace('{homes}', (typeof KH !== 'undefined' ? KH.homes : 4)), line = names.length ? (HM.helpers || '{names} raised the walls.').replace('{names}', names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0]) : (HM.none || 'The kauhale families raised it together.');
  void bp;
  playShots([{ cam: { at: 'v52Home', from: [10, 6.5, 13], to: [6.5, 4.2, 9.5], look: [0, 1.6, 0], dur: 3.4 }, title: tt, sub: HM.sub || 'Built together', wait: 3.6 },
    { cam: { at: 'v52Home', from: [-7.5, 2.4, 6.5], to: [-5.2, 2.2, 4.6], look: [0, 2.2, 0], dur: 3 }, who: 'Aunty Clarke', text: line },
    { cam: { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 }, who: 'Iziah', text: HM.iziah || 'Mahalo, everybody.' }],
    function () { var Rr = RISE; RISE = null; if (Rr) { if (Rr.g) Rr.g.scale.y = 1; Rr.ppl.forEach(v51Drop); } save.v52.helpers = []; persist(); if (then) then(); }, 'noe', 'v52Home');
}
var _buildHome52 = buildKauhaleHome; buildKauhaleHome = function () {
  var before = save.kauhale.built, fin = false, fk = finishKauhale; finishKauhale = function () { fin = true; };
  try { _buildHome52(); } finally { finishKauhale = fk; }
  if (save.kauhale.built > before) homeRaise(before, fin ? function () { finishKauhale(); } : null); else if (fin) finishKauhale();
};

/* ---- the pull-offs, Faith waiting, and the menus ---- */
var _v30Consider52 = v30Consider; v30Consider = function (A, consider) {
  _v30Consider52(A, consider); if (DRV.on) return;
  if (A.id === 'hilo' && FAITHWAIT) consider('faithKeys', FAITHWAIT, FAITHWAIT.x, FAITHWAIT.z, 3.6, 0.7, 'Hold F: Faith is waiting by her truck');
};
var _v30Act52 = v30Act; v30Act = function (t) {
  if (t.type === 'faithKeys' && FAITHWAIT) { var W = FAITHWAIT; v51Drop(W.Fp); FAITHWAIT = null; handoverPlay(W.T, W.at, null); return true; }
  if (TRAVEL[t.type] && save.khpaId && !t.locked) { tripStart(t.type); return true; }
  return _v30Act52(t);
};
ACT_VERB.faithKeys = 'Talk';
var _missions52 = missions; missions = function () {
  var out = _missions52();
  if (faithPending()) out.push({ text: 'Faith has something for you in Hilo (Chapter 3)', done: false });
  return out;
};
DEBUG_EXTRA.push({ V52: V52, TRAVEL: TRAVEL, tripStart: tripStart, tripSkip: tripSkip, trip: function () { return TRIP; }, handoverPlay: handoverPlay, homeRaise: homeRaise, rideText: rideText,
  opCanPay: opCanPay, v52Norm: v52Norm, csShots: function () { return cs ? cs.shots : null; }, roadPath: roadPath, v52Park: v52Park, props: function () { return PROPS; }, faithWait: function () { return FAITHWAIT; }, faithWaitTick: faithWaitTick, rise: function () { return RISE; }, canDrive: canDrive, parkSpot: parkSpot });
