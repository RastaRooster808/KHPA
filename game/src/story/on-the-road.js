/* ============================== v5.1 ON THE ROAD: riding with Faith, the road test, the Kōkua Lift ============================== */
// One truck model and one driving loop, used three ways (the words and numbers are in STORY.v51):
//  ride  Chapter 1: Faith drives you from the Highway 130 gate to the Hilo Bayfront. Talk story, give shakas to the people waiting
//        on the shoulder, and help Aunty Healani load her papaya at the one stop. Gains go to the community trust (save.trust).
//  test  Any time after your KHPA ID (the same day too): you drive Keawe St and Kamehameha Ave and the Road Inspector grades you.
//        Pass and pay the fee for the Motor Vehicle Operator's Certificate (a game certificate). Retakes are free.
//  lift  Chapter 3, Hilo: drive the kauhale's Kōkua Lift truck against the clock. Pick up the people waving at the pull-offs and
//        bring them to the build, the farm or the stand. Cab seats fill first, riders in the bed sit, keiki ride in the cab.
// Nobody can be hit: the truck brakes for people by itself. While a drive is on, blocked() is true (nothing pops up mid-drive)
// and the clock waits. Saved in save.v51. The real road rules are in the field notes 'hitchhike' and 'roadTest'.
var V51 = (STORY && STORY.v51) || { ride: { speed: 11, talk: [], wave: [], stop: null }, test: { limit: 11.2, faults: 3, items: [], lines: {} }, lift: { secs: 150, spots: [], groups: [], drops: {}, help: {}, lines: {} } };
var DRV = { on: false, mode: '', phase: '', x: 0, z: 0, y: 0, h: 0, v: 0, st: 0, hold: 0, t: 0, sig: 0, blink: 0, brake: false, truck: null, manual: false, paused: false,
  card: false, cam: null, bumpT: 0, say: null, ui: null, tk: null, arrow: null, trucks: {}, people: [], R: null, T: null, L: null, exit: null };
var TRUCK = { len: 5.4, wid: 2.0, wb: 3.3 };

function v51Norm() {
  var v = save.v51; if (!v || typeof v !== 'object') v = save.v51 = {};
  v.ride = !!v.ride; v.rideTrust = v.rideTrust | 0; v.pledge = !!v.pledge; v.passed = !!v.passed; v.tests = v.tests | 0;
  ['met', 'waved'].forEach(function (k) { if (!v[k] || typeof v[k] !== 'object' || Array.isArray(v[k])) v[k] = {}; });
  if (typeof v.passDay !== 'number') v.passDay = -1;
  if (!v.lift || typeof v.lift !== 'object') v.lift = {}; var L = v.lift; ['runs', 'best', 'groups', 'people'].forEach(function (k) { L[k] = L[k] | 0; }); L.pledge = !!L.pledge;
}
v51Norm();
function v51Trust(n) { if (!n) return 0; var b = save.trust; save.trust = clamp(save.trust + n, 0, 100); return save.trust - b; }
function v51Tone(f, d, type, vol) {
  var a = typeof gAudio !== 'undefined' ? gAudio : null; if (!a || a.state !== 'running' || !save.sounds) return;
  try { var o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.05, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) { }
}
function v51Chime() { v51Tone(660, 0.18, 'triangle', 0.05); setTimeout(function () { v51Tone(990, 0.22, 'triangle', 0.045); }, 110); }

/* ---- the truck: a pickup made of boxes. Local +z is forward, +x is the driver's (left) side. ---- */
function v51Lam(c, e) { return new THREE.MeshLambertMaterial({ color: c, emissive: e || 0 }); }
function makeTruck(o) {
  var root = new THREE.Group(), g = new THREE.Group(), body = v51Lam(o.color), dark = v51Lam(0x1c1c20), bedM = v51Lam(0x3a3430);
  var L = o.lifted ? 0.72 : 0, R = o.lifted ? 0.74 : 0.42, TW = o.lifted ? 1.08 : 0.92;   // v5.2: lift height, tire radius, track
  g.position.y = L; root.add(g);
  function bx(w, h, d, m, x, y, z) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; }
  bx(1.94, 0.46, 5.3, dark, 0, 0.72, 0);                       // chassis and bumpers
  bx(2.0, 0.78, 1.95, body, 0, 1.36, 1.2);                     // cab, below the windows
  bx(1.98, 0.42, 1.25, body, 0, 1.16, 2.45);                   // hood
  var gl = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 1.72), new THREE.MeshLambertMaterial({ color: 0x223040, transparent: true, opacity: 0.36 })); gl.position.set(0, 2.05, 1.12); g.add(gl);
  bx(2.02, 0.1, 1.86, body, 0, 2.4, 1.12);                     // roof
  [[0.96, 2.0], [-0.96, 2.0], [0.96, 0.26], [-0.96, 0.26]].forEach(function (p) { bx(0.07, 0.62, 0.08, body, p[0], 2.05, p[1]); });   // pillars
  bx(1.98, 0.08, 2.9, bedM, 0, 1.0, -1.17);                    // bed floor (its top at 1.04)
  bx(0.08, 0.5, 2.9, body, 0.96, 1.29, -1.17); bx(0.08, 0.5, 2.9, body, -0.96, 1.29, -1.17);   // bed sides
  bx(2.0, 0.5, 0.08, body, 0, 1.29, 0.22); bx(2.0, 0.5, 0.08, body, 0, 1.29, -2.6);           // front wall, tailgate (shut)
  var hl = v51Lam(0xfff6d8, 0x5a4a20); bx(0.34, 0.14, 0.05, hl, 0.66, 1.18, 3.08); bx(0.34, 0.14, 0.05, hl, -0.66, 1.18, 3.08);
  var tail = v51Lam(0x8a1010, 0x200000); bx(0.24, 0.2, 0.05, tail, 0.78, 1.25, -2.66); bx(0.24, 0.2, 0.05, tail, -0.78, 1.25, -2.66);
  var bl = { L: [], R: [] };
  [1, -1].forEach(function (sd) { [3.07, -2.66].forEach(function (zz) { var m = new THREE.MeshLambertMaterial({ color: 0x7a5418, emissive: 0x000000 }); bx(0.16, 0.12, 0.06, m, sd * 0.9, 1.42, zz); (sd > 0 ? bl.L : bl.R).push(m); }); });
  var wheels = [], TWd = o.lifted ? 0.5 : 0.3, tireG = new THREE.CylinderGeometry(R, R, TWd, 18), hubG = new THREE.CylinderGeometry(R * 0.5, R * 0.5, TWd + 0.02, 10), tireM = v51Lam(0x141416), hubM = v51Lam(o.lifted ? 0x2b2b30 : 0xbfbab0);
  var lugG = o.lifted ? new THREE.BoxGeometry(TWd + 0.04, 0.16, 0.2) : null;
  [[TW, 1.72, 1], [-TW, 1.72, 1], [TW, -1.62, 0], [-TW, -1.62, 0]].forEach(function (w) {
    var piv = new THREE.Group(), spin = new THREE.Group(); piv.position.set(w[0], R, w[1]); piv.add(spin); root.add(piv);
    var t = new THREE.Mesh(tireG, tireM); t.rotation.z = Math.PI / 2; spin.add(t); var hb = new THREE.Mesh(hubG, hubM); hb.rotation.z = Math.PI / 2; spin.add(hb);
    if (lugG) for (var k = 0; k < 12; k++) { var a = k / 12 * Math.PI * 2, lug = new THREE.Mesh(lugG, tireM); lug.position.set(0, Math.cos(a) * R, Math.sin(a) * R); lug.rotation.x = -a; spin.add(lug); }   // mud-tire tread
    wheels.push({ piv: piv, spin: spin, front: !!w[2] });
  });
  if (o.lifted) {   // what shows under a lifted truck: frame rails, axles, links, shocks; fender flares, step bars and a light bar on top
    var frame = v51Lam(0x232326), shock = v51Lam(0xd9822b), mb = function (w, h, d, m, x, y, z) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); root.add(b); return b; };
    mb(0.14, 0.18, 5.1, frame, 0.55, L + 0.38, 0); mb(0.14, 0.18, 5.1, frame, -0.55, L + 0.38, 0);
    [1.72, -1.62].forEach(function (az) { var ax = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, TW * 2, 8), frame); ax.rotation.z = Math.PI / 2; ax.position.set(0, R, az); root.add(ax);
      var df = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), frame); df.position.set(0, R, az); root.add(df);
      [0.55, -0.55].forEach(function (sx) { var lk = mb(0.08, 0.08, 1.2, frame, sx, (R + L + 0.38) / 2, az + (az > 0 ? -0.6 : 0.6)); lk.rotation.x = (az > 0 ? 1 : -1) * Math.atan2(L + 0.38 - R, 1.2);
        var sh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, L + 0.3, 8), shock); sh.position.set(sx * 1.25, R + (L + 0.3) / 2, az + 0.25); sh.rotation.x = 0.18; root.add(sh); }); });
    [1.72, -1.62].forEach(function (az) { [1, -1].forEach(function (sd) { bx(0.22, 0.12, 1.5, dark, sd * 1.02, 0.95, az); }); });   // fender flares
    [1, -1].forEach(function (sd) { bx(0.16, 0.12, 1.7, dark, sd * 1.06, 0.45, 0.9); });                                         // step bars
    bx(1.5, 0.12, 0.14, v51Lam(0xfff6d8, 0x5a4a20), 0, 2.52, 1.9); bx(1.6, 0.06, 0.2, dark, 0, 2.46, 1.9);                    // light bar
  }
  if (o.text) [1, -1].forEach(function (sd) { var p = paintPanel(o.text, 1.7, 0.34, o.fg || '#f6efdc', o.bg || '#1f3557', 'bold {px}px Georgia'); p.position.set(sd * 1.006, 1.38, 1.2); p.rotation.y = sd * Math.PI / 2; g.add(p); });
  root.rotation.order = 'YXZ'; root.visible = false; scene.add(root);
  var T = { g: root, body: g, wheels: wheels, blink: bl, tail: tail, r: R, lift: L, o: o, seats: { drv: [0.5, 1.1 + L, 1.05], cab: [[0, 1.1 + L, 1.05], [-0.5, 1.1 + L, 1.05]], bed: [[0.5, 1.04 + L, -0.55], [-0.5, 1.04 + L, -0.55], [0.5, 1.04 + L, -1.85], [-0.5, 1.04 + L, -1.85]] }, figs: [], x: 0, z: 0, h: 0 };
  if (o.racks) truckRacks(T);
  return T;
}
function truckRacks(T) {   // v5.2: side racks (securely attached) and the Kōkua Lift lettering, added when Faith's truck becomes Iziah's
  if (T.racked) return; T.racked = true; var g = T.body, wd = v51Lam(0x8a6a45);
  function bx(w, h, d, m, x, y, z) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; }
  [-2.55, -1.7, -0.85, 0.15].forEach(function (zz) { bx(0.08, 0.5, 0.08, wd, 0.96, 1.78, zz); bx(0.08, 0.5, 0.08, wd, -0.96, 1.78, zz); });
  bx(0.07, 0.07, 2.85, wd, 0.96, 2.0, -1.2); bx(0.07, 0.07, 2.85, wd, -0.96, 2.0, -1.2); bx(1.95, 0.07, 0.07, wd, 0, 2.0, -2.6);
  if (T.o.liftText) [1, -1].forEach(function (sd) { var p = paintPanel(T.o.liftText, 1.7, 0.34, '#f4d35e', '#22361f', 'bold {px}px Georgia'); p.position.set(sd * 1.006, 1.38, 1.2); p.rotation.y = sd * Math.PI / 2; g.add(p); });
}
// A seated rider: a simple figure that fits on the bench or the bed floor (keiki are smaller)
function seatFig(d, kid) {
  var g = new THREE.Group(), s = kid ? 0.72 : 1, sh = v51Lam(new THREE.Color(d.shirt || '#6b6b6b')), pa = v51Lam(new THREE.Color(d.pants || '#2b2b30')), sk = v51Lam(0x8b5a34), hr = v51Lam(new THREE.Color(d.hair || '#1d1410'));
  function bx(w, h, dd, m, x, y, z) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), m); b.position.set(x, y, z); g.add(b); return b; }
  bx(0.4, 0.16, 0.5, pa, 0, 0.09, 0.2); bx(0.42, 0.5, 0.26, sh, 0, 0.42, 0); bx(0.1, 0.42, 0.12, sh, 0.26, 0.42, 0.05);
  var arm = new THREE.Group(); arm.position.set(-0.26, 0.62, 0.05); var am = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.12), sh); am.position.y = -0.2; arm.add(am); g.add(arm);
  var hd = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), sk); hd.position.set(0, 0.82, 0); g.add(hd);
  var hc = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), hr); hc.scale.set(1, 0.7, 1); hc.position.set(0, 0.88, -0.02); g.add(hc);
  if (d.longHair) bx(0.24, 0.32, 0.08, hr, 0, 0.7, -0.12);
  if (d.head === 'cap') bx(0.2, 0.03, 0.14, v51Lam(0x2b2b30), 0, 0.93, 0.13);
  g.scale.set(s, s, s); g.userData.arm = arm; return g;
}
function truckSeat(T, kind, i, d, kid) {   // put a seated figure on a seat: 'drv', or 'cab' / 'bed' with an index
  var p = kind === 'drv' ? T.seats.drv : T.seats[kind][i], f = seatFig(d, kid); f.position.set(p[0], p[1], p[2]);
  if (kind === 'bed') f.rotation.y = p[0] > 0 ? -Math.PI / 2 : Math.PI / 2;   // facing in, sitting on the floor
  T.g.add(f); T.figs.push(f); return f;
}
function truckClear(T) { T.figs.forEach(function (f) { T.g.remove(f); }); T.figs = []; }
function truckPlace(T, x, z, h) { T.x = x; T.z = z; T.h = h; var y = groundY(x, z); T.g.position.set(x, y, z); T.g.rotation.set(0, h, 0); T.g.visible = true; }
function v51Truck(id) {
  if (id === 'lift' || id === 'iziah') id = 'faith';   // v5.2: Faith's lifted truck becomes Iziah's, the Kōkua Lift
  if (DRV.trucks[id]) return DRV.trucks[id];
  var o = id === 'faith' ? { color: 0x2f7f86, lifted: true, liftText: 'KŌKUA LIFT' } : id === 'test' ? { color: 0xe8e6df, text: 'KHPA ROAD TEST', fg: '#f6efdc', bg: '#1f3557' } : { color: id.color || 0xe8e6df, lifted: !!id.lifted };
  var T = makeTruck(o); if (typeof id === 'string') DRV.trucks[id] = T; if (id === 'faith' && save.v52 && save.v52.truck) truckRacks(T); return T;
}
var IZ_LOOK = { shirt: '#2f6b3a', pants: '#2b2b30', hair: '#1d1410' };
var FAITH_LOOK = (STORY && STORY.npcs && STORY.npcs.faith) || { shirt: '#7b2d4b', pants: '#7b2d4b', hair: '#1d1410', longHair: true };

// People standing by the road (the shared rig when it loads; a simple figure otherwise). n figures side by side; keiki smaller.
function v51People(def, n, kidAt, x, z, face, name) {
  var g = new THREE.Group(), rigs = [];
  for (var i = 0; i < n; i++) {
    var kid = kidAt === i, sub = new THREE.Group(), rig = null; sub.position.x = (i - (n - 1) / 2) * 0.95;
    if (window.IziahRig && window.IZIAH_DATA) { try { rig = window.IziahRig.build(THREE, 0.0155 * (kid ? 0.72 : 1)); dressRig(rig, def); sub.add(rig.root); } catch (e) { rig = null; } }
    if (!rig) { simpleFigure(sub, new THREE.Color(def.shirt || '#6b6b6b'), new THREE.Color(def.pants || '#2b2b30'), 0x8b5a34); if (kid) sub.scale.set(0.7, 0.7, 0.7); }
    g.add(sub); if (rig) rigs.push(rig);
  }
  var tag = label(name || def.name, 7); tag.position.y = 4.3; tag.userData.maxFrac = 0.11; g.add(tag);
  g.position.set(x, groundY(x, z), z); g.rotation.y = face; scene.add(g);
  var P = { g: g, rigs: rigs, tag: tag, sh: 0, x: x, z: z }; DRV.people.push(P); return P;
}
function v51Drop(P) { if (!P) return; scene.remove(P.g); var i = DRV.people.indexOf(P); if (i >= 0) DRV.people.splice(i, 1); }

/* ---- paths: a polyline walked by distance (Faith's ride follows one) ---- */
function v51Path(pts) { var c = [0]; for (var i = 1; i < pts.length; i++) c.push(c[i - 1] + dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return { p: pts, c: c, len: c[c.length - 1] }; }
function pathPt(P, s) { s = clamp(s, 0, P.len); var i = 1; while (i < P.c.length - 1 && P.c[i] < s) i++; var a = P.p[i - 1], b = P.p[i], k = (s - P.c[i - 1]) / ((P.c[i] - P.c[i - 1]) || 1); return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k }; }
function pathHead(P, s) { var a = pathPt(P, s - 2.5), b = pathPt(P, s + 3.5); return Math.atan2(b.x - a.x, b.z - a.z); }
function zKeawe(x) { return bayZ(x) + 40; }
function zKam(x) { return bayZ(x) + 14; }
function hl(lx, z) { return [HILO_OX + lx, z]; }
var RIDE = null;
function ridePaths() {
  if (RIDE) return RIDE;
  var g = PLACES.hiloRoad, A = [100, -240], B = [g.x, g.z + 4], dx = B[0] - A[0], dz = B[1] - A[1], dl = Math.hypot(dx, dz) || 1, h = Math.atan2(dx, dz), r = rightOf(h), ln = 1.7;
  var ux = dx / dl, uz = dz / dl, punaPts = [[B[0] - ux * 30 + r.x * ln, B[1] - uz * 30 + r.z * ln], [B[0] + ux * 9 + r.x * ln, B[1] + uz * 9 + r.z * ln]];
  var hp = [hl(-23, 286), hl(-23, -75.25)];   // down the highway in the southbound lane, then a left onto Keawe St
  for (var k = 1; k <= 6; k++) { var th = k / 6 * Math.PI / 2; hp.push(hl(-28.5 + 5.5 * Math.cos(th), -75.25 - 5.5 * Math.sin(th))); }
  for (var x = -31; x >= -46; x -= 3) hp.push(hl(x, zKeawe(x) - 1.75));
  hp.push(hl(-50, zKeawe(-50) - 2.6), hl(-54, zKeawe(-54) - 2.8));
  RIDE = { puna: v51Path(punaPts), hilo: v51Path(hp), corner: 0 };
  RIDE.corner = RIDE.hilo.c[1];
  return RIDE;
}
addPlace('rideHilo', 'hilo', -23, 286, Math.PI);

/* ---- the screen: one layer for all three drives ---- */
function drvUI() {
  if (DRV.ui) return DRV.ui;
  var st = document.createElement('style'); st.id = 'drv-css';
  st.textContent = '#drv-ui{position:fixed;inset:0;z-index:6;pointer-events:none;color:#f6efdc;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}#drv-ui[hidden]{display:none}' +
    'body.cutscene #drv-ui{display:none}#drv-ui .panel{pointer-events:auto}' +
    '#drv-top{position:absolute;left:50%;top:12px;transform:translateX(-50%);display:flex;gap:14px;align-items:baseline;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 150px);font-size:15px}' +
    '#drv-top b{font-family:Georgia,"Times New Roman",serif;font-size:17px}#drv-time{font-variant-numeric:tabular-nums;font-weight:700}#drv-time.low{color:#ffb4a6}' +
    '#drv-side{position:absolute;right:12px;top:64px;width:min(290px,calc(100vw - 24px));max-height:44vh;overflow:auto;font-size:14px;line-height:1.5}#drv-side[hidden]{display:none}' +
    '#drv-side ul{list-style:none;margin:0;padding:0}#drv-side li{display:flex;gap:8px}#drv-side li i{font-style:normal;width:1.2em;flex:none;text-align:center}' +
    '.drv-ok{color:#9fe09f}.drv-x{color:#ffb4a6}.drv-dim{opacity:.7}' +
    '#drv-speed{position:absolute;left:12px;top:64px;font-size:15px;font-variant-numeric:tabular-nums}#drv-speed.over{color:#ffb4a6;font-weight:700}' +
    '#drv-say{position:absolute;left:50%;bottom:168px;transform:translateX(-50%);width:min(580px,calc(100vw - 24px));font-size:16px;line-height:1.45}#drv-say[hidden]{display:none}' +
    '#drv-say b{color:#f4d35e}#drv-choices button{display:block;width:100%;margin-top:8px;text-align:left;font-size:15px;line-height:1.3;padding:8px 14px}' +
    '#drv-quit{position:absolute;left:12px;top:12px;pointer-events:auto;font-size:14px}' +
    '#drv-keys{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);font-size:13px;padding:6px 12px;white-space:nowrap;max-width:calc(100vw - 24px);overflow:hidden;text-overflow:ellipsis}body.touch #drv-keys{display:none}' +
    '#drv-pad{position:absolute;inset:0;pointer-events:none}#drv-pad .tk-area,#drv-pad .tk-btn{pointer-events:auto}' +
    '#drv-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(500px,calc(100vw - 24px));max-height:82vh;overflow:auto;padding:18px 20px;z-index:3}#drv-card[hidden]{display:none}' +
    '#drv-card h2{font-family:Georgia,"Times New Roman",serif;margin:0 0 6px;font-size:22px}#drv-card p{margin:6px 0}#drv-card ul{margin:8px 0;padding-left:0;list-style:none}#drv-card li{margin:3px 0}' +
    '#drv-card .row{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}#drv-card .btn:focus-visible,#drv-ui .btn:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    'body.driving #stick.tk-hide{display:none !important}' +
    '@media (max-width:640px){#drv-side{top:auto;bottom:240px;max-height:26vh}#drv-say{bottom:200px}}';
  document.head.appendChild(st);
  var root = document.createElement('div'); root.id = 'drv-ui'; root.hidden = true;
  root.innerHTML = '<button id="drv-quit" class="btn alt" type="button">Quit</button>' +
    '<div id="drv-top" class="panel" role="status"><b id="drv-title"></b><span id="drv-info"></span><span id="drv-time"></span></div>' +
    '<div id="drv-speed" class="panel" aria-label="Speed"></div><div id="drv-side" class="panel" role="status" aria-live="polite" hidden></div>' +
    '<div id="drv-say" class="panel" role="status" aria-live="polite" hidden><div><b id="drv-who"></b> <span id="drv-text"></span></div><div id="drv-choices"></div></div>' +
    '<div id="drv-pad"></div><div id="drv-keys" class="panel"></div>' +
    '<div id="drv-card" class="panel" role="dialog" aria-modal="true" aria-labelledby="drv-card-h" hidden><h2 id="drv-card-h"></h2><div id="drv-card-b"></div><div class="row" id="drv-card-btns"></div></div>';
  document.body.appendChild(root);
  $('drv-quit').addEventListener('click', function () { if (DRV.mode === 'trip') { if (DRV.hook) DRV.hook.skip(); } else if (DRV.mode === 'ride') rideSkip(); else drvPause(true); });
  DRV.ui = root; return root;
}
function drvText(id, t) { var el = $(id); if (el && el.textContent !== t) el.textContent = t; }
function drvSay(who, text, choices, secs) {
  drvUI(); DRV.say = { who: who, text: text, t: secs || (choices ? 0 : clamp(1.6 + text.length * 0.045, 3, 8)), choices: choices || null };
  drvText('drv-who', who ? who + ':' : ''); drvText('drv-text', text);
  var box = $('drv-choices'); box.innerHTML = '';
  (choices || []).forEach(function (c, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn alt'; b.textContent = (i + 1) + '. ' + c.t; b.addEventListener('click', function () { drvChoose(i); }); box.appendChild(b); });
  $('drv-say').hidden = false;
}
function drvSayTick(dt) { var S = DRV.say; if (!S || (S.choices && !(S.t > 0))) return; S.t -= dt; if (S.t <= 0) { DRV.say = null; $('drv-say').hidden = true; } }
function drvChoose(i) {
  var S = DRV.say; if (!S || !S.choices || !S.choices[i]) return; var c = S.choices[i], on = S.onPick; DRV.say = null;
  if (on) on(c, i);
}
function drvCard(h, html, btns) {
  drvUI(); DRV.card = true; $('drv-card-h').textContent = h; $('drv-card-b').innerHTML = html; var row = $('drv-card-btns'); row.innerHTML = '';
  btns.forEach(function (b, i) { var e = document.createElement('button'); e.type = 'button'; e.className = 'btn' + (i ? ' alt' : ''); e.textContent = b.t; e.addEventListener('click', function () { drvCardClose(); b.go(); }); row.appendChild(e); });
  $('drv-card').hidden = false; keys = {}; setTimeout(function () { var f = row.querySelector('button'); if (f) f.focus(); }, 30);
}
function drvCardClose() { DRV.card = false; if ($('drv-card')) $('drv-card').hidden = true; }
function v51Esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

// Touch: the TouchKit stick steers (push up to go, down to brake) and round buttons act. Built once, shown per drive.
function drvPad(mode) {
  drvUI(); var TK = window.TouchKit, host = $('drv-pad'), coarse = touch.on || !!(TK && TK.isTouch());
  if (!TK || !coarse) { host.hidden = true; if (DRV.tk) DRV.tk.on = false; return; }
  if (!DRV.tk) {
    var lefty = document.body.classList.contains('lefty');
    DRV.tk = { stick: TK.stick(host, { area: lefty ? { x0: 0.55, x1: 1, y0: 0.35, y1: 1 } : { x0: 0, x1: 0.45, y0: 0.35, y1: 1 }, size: 150, label: 'Steer' }) };
    var side = lefty ? 'left' : 'right', o = function (label, bottom, off, size, down, up) { var p = { label: label, aria: label, size: size || 84, bottom: bottom, onDown: down, onUp: up }; p[side] = off; return TK.button(host, p); };
    DRV.tk.go = o('Go', 24, 18, 96); DRV.tk.brake = o('Brake', 24, 124, 80);
    DRV.tk.act = o('Shaka', 132, 18, 84, function () { drvAction(); });
    DRV.tk.sl = o('◀', 132, lefty ? 112 : 200, 62, function () { drvSignal(-1); }); DRV.tk.sr = o('▶', 132, lefty ? 200 : 112, 62, function () { drvSignal(1); });
  }
  var T = DRV.tk; T.on = true; host.hidden = false; var drive = mode !== 'ride' && mode !== 'trip';
  T.stick.show(drive); T.go.show(drive); T.brake.show(drive); T.sl.show(mode === 'test'); T.sr.show(mode === 'test');
  T.act.show(mode !== 'lift'); T.act.setLabel(mode === 'test' ? 'Park' : 'Shaka');
  var s = $('stick'); if (s) s.classList.add('tk-hide');
}
function drvInput() {
  var s = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), t = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0);
  var T = DRV.tk; if (T && T.on) { var r = T.stick.read(); if (r.active) { s += r.x; if (Math.abs(r.y) > 0.3) t += r.y; } if (T.go.down) t += 1; if (T.brake.down) t -= 1; }
  else if (touch.on) { s += touch.mx; if (Math.abs(touch.mz) > 0.3) t += touch.mz; }
  s += pad.mx; if (Math.abs(pad.mz) > 0.3) t += pad.mz; if (pad.run) t += 1;
  return { s: clamp(s, -1, 1), t: clamp(t, -1, 1) };
}

/* ---- starting and ending a drive ---- */
function truckSpot(x, z, h) {   // the nearest place the whole truck fits
  if (drvFoot(x, z, h)) return { x: x, z: z };
  for (var r = 1; r <= 24; r++) for (var k = 0; k < 16; k++) { var a = k / 16 * 6.283, qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r; if (drvFoot(qx, qz, h)) return { x: qx, z: qz }; }
  return { x: x, z: z };
}
function drvBegin(mode, T, x, z, h) {
  drvUI(); DRV.on = true; DRV.mode = mode; DRV.truck = T; DRV.x = x; DRV.z = z; DRV.h = h; DRV.v = 0; DRV.st = 0; DRV.hold = 0; DRV.t = 0; DRV.sig = 0; DRV.blink = 0;
  DRV.paused = false; DRV.card = false; DRV.say = null; DRV.bumpT = 0; DRV.cam = null; DRV.later = []; DRV.camShot = null; DRV.camFix = null; DRV.y = groundY(x, z); truckPlace(T, x, z, h);
  player.visible = false; if (rooster && rooster.g) rooster.g.visible = false; keys = {}; if (typeof clearLook === 'function') clearLook(); hideShaka();
  document.body.classList.add('flying', 'driving'); DRV.ui.hidden = false; $('drv-say').hidden = true; drvCardClose(); $('drv-side').hidden = true;
  drvText('drv-quit', mode === 'ride' || mode === 'trip' ? 'Skip ride' : 'Pause'); drvPad(mode);
  drvText('drv-keys', mode === 'trip' ? 'F or Space: pick up / shaka · 1 / 2: answer · Esc: skip the ride' : mode === 'ride' ? 'F or Space: shaka · 1 / 2: answer · Esc: skip the ride'
    : mode === 'test' ? 'W/S or ↑/↓: go and brake (hold to reverse) · A/D or ←/→: steer · Q / E: signal · F: park · Esc: pause'
      : 'W/S or ↑/↓: go and brake (hold to reverse) · A/D or ←/→: steer · Esc: pause');
  px = x; pz = z; heading = h;
}
function drvEnd(exit) {
  if (!DRV.on) return; DRV.on = false; DRV.mode = ''; DRV.say = null; DRV.camShot = null; DRV.camFix = null; DRV.hook = null; drvCardClose();
  document.body.classList.remove('flying', 'driving'); if (DRV.ui) DRV.ui.hidden = true; if (DRV.arrow) DRV.arrow.visible = false;
  var s = $('stick'); if (s) s.classList.remove('tk-hide'); if (DRV.tk) { DRV.tk.on = false; DRV.tk.stick.reset(); }
  if (exit) { var fs = freeSpot(exit.x, exit.z); px = fs.x; pz = fs.z; heading = exit.face || 0; }
  yaw = heading + Math.PI; pitch = 0.35; hOff = 0; vy = 0; save.area = areaAt(px).id; placePlayer(); player.visible = true; keys = {};
  if (rooster && rooster.g) { rooster.g.visible = true; rooster.mode = 'follow'; rooster.x = px - 1.5; rooster.z = pz - 1.5; rooster.y = 0; }
  persist(); refreshHUD();
}
function drvPause(on) {
  if (!DRV.on || DRV.mode === 'ride') return;
  if (on) { DRV.paused = true; drvCard('Paused', '<p>' + (DRV.mode === 'test' ? 'The Road Inspector waits.' : 'The riders wait.') + '</p>', [{ t: 'Keep driving', go: function () { DRV.paused = false; } }, { t: DRV.mode === 'test' ? 'End the test' : 'End the run', go: function () { DRV.paused = false; if (DRV.mode === 'test') testQuit(); else liftFinish(true); } }]); }
}
function drvSignal(d) { if (DRV.mode !== 'test') return; DRV.sig = DRV.sig === d ? 0 : d; DRV.blink = 0; if (DRV.T) { if (d < 0) DRV.T.chk.L = true; else DRV.T.chk.R = true; } }
function drvAction() { if (!DRV.on || DRV.paused || DRV.card) return; if (DRV.mode === 'trip') { if (DRV.hook) DRV.hook.act(); } else if (DRV.mode === 'ride') rideAction(); else if (DRV.mode === 'test') testPark(); }
function drvKey(e) {   // keydown while driving (steering keys are kept in keys[] by the caller)
  var a = document.activeElement, onBtn = a && a.tagName === 'BUTTON' && DRV.ui && DRV.ui.contains(a);
  if (e.repeat) return true;
  if (DRV.card) { if (e.code === 'Escape') { var b = $('drv-card-btns').querySelector('button'); if (b) b.click(); } return onBtn && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Tab'); }
  if (onBtn && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Tab')) return true;   // let the focused button take it
  if (e.code === 'Escape') { if (DRV.mode === 'trip') { if (DRV.hook) DRV.hook.skip(); } else if (DRV.mode === 'ride') rideSkip(); else drvPause(true); }
  else if (e.code === 'Digit1' || e.code === 'Numpad1') drvChoose(0);
  else if (e.code === 'Digit2' || e.code === 'Numpad2') drvChoose(1);
  else if (e.code === 'KeyQ') drvSignal(-1);
  else if (e.code === 'KeyE') drvSignal(1);
  else if (e.code === 'KeyF' || e.code === 'Space' || e.code === 'Enter') drvAction();
  return false;
}

/* ---- driving: arcade physics, the footprint against walls, and people ---- */
function drvFoot(x, z, h) {   // the truck's outline: 7 points, all on open ground
  var f = fwdOf(h), r = rightOf(h), P = [[2.75, 0.95], [2.75, -0.95], [-2.65, 0.95], [-2.65, -0.95], [0, 1.0], [0, -1.0], [2.95, 0]];
  for (var i = 0; i < P.length; i++) { var qx = x + f.x * P[i][0] + r.x * P[i][1], qz = z + f.z * P[i][0] + r.z * P[i][1]; if (!walkable(qx, qz)) return false; if (DRV.cones && DRV.cones.on && v51ConeHit(qx, qz)) return false; }
  return true;
}
function drvPeopleAhead() {   // the gap from the bumper to the nearest person in the truck's way, for the automatic brake
  var f = fwdOf(DRV.h), r = rightOf(DRV.h), dir = DRV.v >= 0 ? 1 : -1, end = dir > 0 ? 2.95 : 2.7, best = 1e9; DRV.aheadPed = false;
  function chk(x, z, ped) { var dx = x - DRV.x, dz = z - DRV.z, fd = (dx * f.x + dz * f.z) * dir, ld = Math.abs(dx * r.x + dz * r.z), gap = fd - end; if (fd > 0 && ld < 1.6 && gap < best) { best = gap; DRV.aheadPed = !!ped; } }
  for (var k in npcs) { var n = npcs[k]; if (n && n.g && n.g.visible !== false && Math.abs(n.x - DRV.x) < 30 && Math.abs(n.z - DRV.z) < 30) chk(n.x, n.z); }
  DRV.people.forEach(function (P) { if (P.g.visible !== false && Math.abs(P.x - DRV.x) < 30 && Math.abs(P.z - DRV.z) < 30) chk(P.x, P.z, DRV.T && P === DRV.T.ped); });
  return best;
}
function drvPhysics(dt, inp, top) {
  var V = DRV, acc = 5.2, brk = 13, rev = 4.2, onR = onRoad(V.x, V.z, 1);
  if (!onR) top *= (V.mode === 'lift' ? (V51.lift.offRoad || 0.65) : 0.6);
  V.brake = false;
  if (V.hold > 0) { V.hold -= dt; V.v = 0; if (inp.t >= -0.05) V.hold = 0; }
  else if (inp.t > 0.05) { if (V.v < -0.2) { V.v = Math.min(0, V.v + brk * dt * inp.t); V.brake = true; } else V.v += acc * dt * inp.t * Math.max(0, 1 - V.v / top); }
  else if (inp.t < -0.05) {
    if (V.v > 0.2) { V.v = Math.max(0, V.v - brk * dt * -inp.t); V.brake = true; if (V.v === 0) V.hold = 0.5; }   // brake to a stop, a beat, then reverse
    else V.v = Math.max(-rev, V.v - acc * 0.6 * dt * -inp.t);
  } else { var c = (0.8 + 0.06 * Math.abs(V.v)) * dt; V.v = Math.abs(V.v) <= c ? 0 : V.v - Math.sign(V.v) * c; }
  if (V.v > top) V.v = Math.max(top, V.v - 7 * dt);
  var ahead = drvPeopleAhead(), stopAt = 1.8 + Math.abs(V.v) * 0.12;   // nobody gets hit: ease off, then stop short of them
  if (ahead < stopAt + 7) { var cap = Math.max(0, (ahead - stopAt) * 1.5); if (Math.abs(V.v) > cap) { if (Math.abs(V.v) > cap + 0.4) { V.brake = true; V.autoBrake = 0.4; if (DRV.aheadPed) V.pedBrake = true; } V.v = Math.sign(V.v) * cap; } }   // never creeps closer
  V.autoBrake = Math.max(0, (V.autoBrake || 0) - dt);
  V.st += (inp.s - V.st) * Math.min(1, dt * 7);
  var maxD = 0.6 * (1 - 0.5 * Math.min(1, Math.abs(V.v) / 20));
  V.h += (V.v / TRUCK.wb) * Math.tan(-V.st * maxD) * dt;
  var f = fwdOf(V.h), nx = V.x + f.x * V.v * dt, nz = V.z + f.z * V.v * dt;
  if (drvFoot(nx, nz, V.h)) { V.x = nx; V.z = nz; }
  else if (drvFoot(nx, V.z, V.h) && Math.abs(nx - V.x) > 1e-4) { V.x = nx; V.v *= 0.9; drvBump(0.4); }
  else if (drvFoot(V.x, nz, V.h) && Math.abs(nz - V.z) > 1e-4) { V.z = nz; V.v *= 0.9; drvBump(0.4); }
  else { if (Math.abs(V.v) > 0.5) drvBump(1); V.v *= -0.15; }
}
function drvBump(k) {
  if (DRV.bumpT > 0) return; DRV.bumpT = 1.6; v51Tone(90, 0.18, 'sine', 0.08 * k); buzz(30);
  if (DRV.mode === 'test') testFault('smooth', V51.test.lines.bump); else if (DRV.mode === 'lift' && DRV.L) { DRV.L.bumped = true; if (DRV.L.load.length) drvSay('', V51.lift.lines.bump || 'Easy!', null, 2); }
}
function drvPose(dt) {
  var T = DRV.truck, V = DRV; if (!T) return; var f = fwdOf(V.h), r = rightOf(V.h);
  var yc = groundY(V.x, V.z), yf = groundY(V.x + f.x * 1.8, V.z + f.z * 1.8), yb = groundY(V.x - f.x * 1.7, V.z - f.z * 1.7), yl = groundY(V.x - r.x * 0.9, V.z - r.z * 0.9), yr = groundY(V.x + r.x * 0.9, V.z + r.z * 0.9);
  V.y = Math.max(yc, (yf + yb) / 2); T.x = V.x; T.z = V.z; T.h = V.h;
  T.g.position.set(V.x, V.y, V.z); T.g.rotation.set(-Math.atan2(yf - yb, 3.5), V.h, Math.atan2(yl - yr, 1.8)); T.g.visible = true;
  T.wheels.forEach(function (w) { w.spin.rotation.x += V.v * dt / (T.r || 0.42); if (w.front) w.piv.rotation.y = -V.st * 0.5; });
  V.blink += dt; var on = V.sig && (V.blink % 0.8) < 0.4;
  if (V.sig && Math.floor((V.blink - dt) / 0.4) !== Math.floor(V.blink / 0.4)) v51Tone(on ? 1400 : 1100, 0.03, 'square', 0.02);
  T.blink.L.forEach(function (m) { m.emissive.setHex(on && V.sig < 0 ? 0xffa020 : 0x000000); }); T.blink.R.forEach(function (m) { m.emissive.setHex(on && V.sig > 0 ? 0xffa020 : 0x000000); });
  T.tail.emissive.setHex(V.brake || V.v < -0.2 ? 0xc01010 : 0x200000);
}
var CAMS = {   // v5.2 the camera program's angles: back (behind the truck; negative is ahead), up, side (right), look ahead
  chase: { b: 9.6, u: 4.6, s: 0, la: 6 }, ride: { b: 8.2, u: 3.5, s: 1.1, la: 6 }, front: { b: -10.5, u: 1.7, s: -2.6, la: 0 },
  side: { b: 0.6, u: 2.3, s: 7.8, la: 2.5 }, high: { b: 16, u: 11, s: 4, la: 9 }, low: { b: 6.5, u: 1.1, s: -2.2, la: 7 } };
function drvCamera(dt) {   // a chase camera on a spring; the ride sits a little to the passenger side, like riding along
  var V = DRV; if (!V.on) return;
  if (!V.cam) V.cam = { x: camPos.x, y: camPos.y, z: camPos.z, lx: camLook.x, ly: camLook.y, lz: camLook.z };
  var C = V.cam, k = 1 - Math.exp(-dt * (V.camShot ? 2.4 : 3.4)), kl = 1 - Math.exp(-dt * 6), tx, ty, tz, lx, ly, lz;
  if (V.camFix) { var F = V.camFix; tx = F.x; ty = F.y; tz = F.z; lx = F.lx; ly = F.ly; lz = F.lz; }   // a fixed framing (waving at the pull-off)
  else {
    var f = fwdOf(V.h), r = rightOf(V.h), A = CAMS[V.camShot] || (V.mode === 'ride' ? CAMS.ride : CAMS.chase), up = A.u + (V.truck && V.truck.lift ? 0.4 : 0);
    tx = V.x - f.x * A.b + r.x * A.s; tz = V.z - f.z * A.b + r.z * A.s; ty = V.y + up; lx = V.x + f.x * A.la; lz = V.z + f.z * A.la; ly = V.y + 1.4 + (V.truck && V.truck.lift ? 0.5 : 0);
  }
  C.x += (tx - C.x) * k; C.z += (tz - C.z) * k; C.y += (ty - C.y) * k; C.y = Math.max(C.y, groundY(C.x, C.z) + 0.9);
  C.lx += (lx - C.lx) * kl; C.ly += (ly - C.ly) * kl; C.lz += (lz - C.lz) * kl;
  setCam(C.x, C.y, C.z, C.lx, C.ly, C.lz);
}
function drvArrow(tx, tz) {
  if (!DRV.arrow) { var g = new THREE.Group(), m = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.3, 10), new THREE.MeshLambertMaterial({ color: 0xf4d35e, emissive: 0x5a4a10 })); m.rotation.x = Math.PI / 2; g.add(m); scene.add(g); DRV.arrow = g; }
  var A = DRV.arrow; if (tx == null) { A.visible = false; return; }
  A.visible = true; A.position.set(DRV.x, DRV.y + 3.7 + Math.sin(DRV.t * 3) * 0.12, DRV.z); A.rotation.y = Math.atan2(tx - DRV.x, tz - DRV.z);
}
function drvUpdate(dt, realDt) {   // the frame loop's turn while a drive is on
  if (!DRV.on) return;
  if (!DRV.paused && !DRV.card && !DRV.manual) drvTick(Math.min(dt, 0.05), drvInput());
  drvCamera(realDt); v51RigTick(realDt);
}
function drvLater(secs, fn) { (DRV.later = DRV.later || []).push({ t: secs, fn: fn }); }
function drvTick(dt, inp) {
  if (!DRV.on || DRV.paused || DRV.card) return; DRV.t += dt; DRV.bumpT = Math.max(0, DRV.bumpT - dt); drvSayTick(dt);
  if (DRV.later && DRV.later.length) { var due = []; DRV.later = DRV.later.filter(function (q) { q.t -= dt; if (q.t <= 0) { due.push(q.fn); return false; } return true; }); due.forEach(function (fn) { if (DRV.on) fn(); }); }
  if (DRV.mode === 'trip') { if (DRV.hook) DRV.hook.tick(dt, inp); } else if (DRV.mode === 'ride') rideTick(dt); else if (DRV.mode === 'test') { var TT = DRV.T; if (TT && (TT.crit || TT.end)) { DRV.v = 0; DRV.brake = true; } else drvPhysics(dt, TT && TT.phase === 'check' ? { s: inp.s, t: Math.min(0, inp.t) } : inp, 14); if (DRV.on) testTick(dt, inp); } else if (DRV.mode === 'lift') { drvPhysics(dt, inp, V51.lift.top || 17); if (DRV.on) liftTick(dt); }
  if (!DRV.on) return; drvPose(dt); px = DRV.x; pz = DRV.z; heading = DRV.h; drvHUD();
}
function drvHUD() {
  var mph = Math.round(Math.abs(DRV.v) * 2.237), sp = $('drv-speed');
  if (sp) { drvText('drv-speed', mph + ' mph' + (DRV.v < -0.2 ? ' · R' : '')); sp.classList.toggle('over', DRV.mode === 'test' && Math.abs(DRV.v) > (V51.test.limit || 11.2) + 0.9); }
  if (DRV.mode === 'trip') { if (DRV.hook) DRV.hook.hud(); } else if (DRV.mode === 'ride') rideHUD(); else if (DRV.mode === 'test') testHUD(); else if (DRV.mode === 'lift') liftHUD();
}
function v51RigTick(dt) {   // roadside people: wave (shaka) when a truck is near
  DRV.people.forEach(function (P) {
    if (P.g.visible === false || !P.rigs.length) return; if (Math.abs(P.x - camPos.x) > 160 || Math.abs(P.z - camPos.z) > 160) return;
    var near = DRV.on && dist(P.x, P.z, DRV.x, DRV.z) < (P.waveR || 40); P.sh = Math.max(0, P.sh - dt);
    P.rigs.forEach(function (rg) { rg.update(dt, { speed: 0, shaka: near || P.sh > 0 }); });
  });
}

/* ============================== RIDE: Faith drives you to Hilo ============================== */
var RD = V51.ride || {};
function rideReady() { return !!(save.story.hilo && !save.khpaId && !save.v51.ride && PLACES.hiloRoad); }
function rideStart() {
  if (DRV.on || cs || !rideReady()) return false;
  var P = ridePaths(), T = v51Truck('faith'), a = pathPt(P.puna, 0);
  truckClear(T); truckSeat(T, 'drv', 0, FAITH_LOOK); DRV.izFig = truckSeat(T, 'cab', 1, IZ_LOOK);
  drvBegin('ride', T, a.x, a.z, pathHead(P.puna, 0));
  DRV.R = { seg: 'puna', s: 0, talkI: 0, gain: 0, waved: {}, stop: 'ahead', boxes: [], boxN: 0, stopT: 0, wait: 1.4, people: {}, helped: false };
  drvText('drv-title', 'Riding with Faith'); drvText('drv-info', 'Highway 130'); drvText('drv-time', '');
  rideTalk(RD.punaTalk); return true;
}
function rideTalk(tk) {
  if (!tk) return; drvSay(tk.who || 'Faith', tk.text, tk.choices, tk.choices ? 0 : null);
  if (tk.choices) { DRV.say.t = RD.choiceSecs || 14; DRV.say.onPick = function (c) { var g = v51Trust(c.trust | 0); DRV.R.gain += g; if (c.pledge) save.v51.pledge = true; persist(); drvSay(tk.who || 'Faith', c.reply); if (g > 0) toast('Community trust +' + g, true); }; }
}
function rideBuildHilo() {   // the people on the shoulder and Aunty Healani's stop
  var P = RIDE.hilo, R = DRV.R;
  (RD.wave || []).forEach(function (w) {
    var a = pathPt(P, w.at), h = pathHead(P, w.at), r = rightOf(h), off = w.side > 0 ? 4.4 : -8.4, x = a.x + r.x * off, z = a.z + r.z * off;
    R.people[w.id] = v51People(w, w.keiki ? 2 : 1, w.keiki ? 1 : -1, x, z, Math.atan2(a.x - x, a.z - z), w.name);
  });
  var S = RD.stop; if (S) {
    var b = pathPt(P, S.at), hh = pathHead(P, S.at), rr = rightOf(hh), q = { x: b.x + rr.x * 4.6, z: b.z + rr.z * 4.6 };
    R.people[S.id] = v51People(S, 1, -1, q.x, q.z, Math.atan2(b.x - q.x, b.z - q.z), S.name);
    for (var i = 0; i < (S.boxes || 3); i++) { var bx = box(0.55, 0.38, 0.42, 0xd9a632), f = fwdOf(hh); bx.position.set(q.x + f.x * (1.2 + i * 0.7), groundY(q.x, q.z) + 0.19, q.z + f.z * (1.2 + i * 0.7)); scene.add(bx); R.boxes.push({ m: bx, t: -1 }); }
  }
}
function rideHop() {   // the long road around to Hilo: up into the clouds, down onto the highway into town
  var R = DRV.R; R.seg = 'hop'; DRV.say = null; $('drv-say').hidden = true;
  playShots([{ fade: 'out', wait: 0.9 }, { title: 'Highway 130 to Hilo', sub: 'Faith takes the long road around to Hilo', wait: 2.2, do: 'toHiloRide' },
    { fade: 'in', cam: { at: 'rideHilo', from: [-3.5, 4.2, -11], to: [-2.4, 3.6, -8.6], look: [0, 1.6, 6], dur: 2.2 }, wait: 1.6 }],
    function () { if (!DRV.on) return; DRV.cam = null; R.seg = 'hilo'; R.s = 0; R.t = 0; drvText('drv-info', 'Into Hilo'); }, null, 'rideHop');
}
var _runAction51 = runAction; runAction = function (name) {
  if (name === 'toHiloRide') {
    var P = ridePaths(), a = pathPt(P.hilo, 0), h = pathHead(P.hilo, 0); DRV.x = a.x; DRV.z = a.z; DRV.h = h; DRV.v = 0;
    if (DRV.truck) truckPlace(DRV.truck, a.x, a.z, h); px = a.x; pz = a.z; heading = h; save.area = 'hilo'; if (DRV.R) rideBuildHilo(); return;
  }
  return _runAction51(name);
};
function rideTarget(R, s) {   // how fast Faith wants to go here
  var P = RIDE.hilo, v = RD.speed || 11, S = RD.stop;
  v = Math.min(v, 3 + R.t * 2.2);                                               // pulling away
  if (S && R.stop !== 'done') v = Math.min(v, Math.sqrt(Math.max(0, 2 * 2.6 * (S.at - 1.5 - s))));
  var c0 = RIDE.corner - 12; if (s > c0 - 30 && s < RIDE.corner + 9) v = Math.min(v, 5 + Math.max(0, c0 - s) * 0.22);   // slow for the left onto Keawe St
  v = Math.min(v, Math.sqrt(Math.max(0, 2 * 2.4 * (P.len - 0.3 - s))));
  return v;
}
function rideTick(dt) {
  var R = DRV.R; R.t = (R.t || 0) + dt;
  if (R.seg === 'puna') {
    var P = RIDE.puna; R.wait -= dt; var want = R.wait > 0 ? 0 : 4; DRV.v += clamp(want - DRV.v, -3 * dt, 2 * dt); R.s = Math.min(P.len, R.s + DRV.v * dt);
    var a = pathPt(P, R.s); DRV.x = a.x; DRV.z = a.z; DRV.h = pathHead(P, R.s);
    if (R.s >= P.len - 0.05 && !(DRV.say && DRV.say.choices)) rideHop();
    return;
  }
  if (R.seg !== 'hilo') return;
  var H = RIDE.hilo, S = RD.stop;
  if (R.stop === 'help') { DRV.v = 0; R.stopT += dt; rideBoxes(dt); if (R.stopT > (S.waitSecs || 16) && R.boxN < R.boxes.length) rideAlone();
    if (R.boxN >= R.boxes.length && R.boxes.every(function (B) { return B.t >= 1; })) rideLoaded(R.mine >= R.boxes.length); }
  else { var w = rideTarget(R, R.s); DRV.v += clamp(w - DRV.v, -3.6 * dt, 2.6 * dt); if (DRV.v < 0) DRV.v = 0; R.s = Math.min(H.len, R.s + DRV.v * dt); }
  var a2 = pathPt(H, R.s); DRV.x = a2.x; DRV.z = a2.z; DRV.h = pathHead(H, R.s);
  if (S && R.stop === 'ahead' && R.s >= S.at - 2.2 && DRV.v < 0.25) { R.stop = 'help'; R.stopT = 0; drvSay('', S.ask, null, 3.5); drvLater(2.2, function () { if (R.stop === 'help') drvSay('Faith', S.faith + ' (' + (S.help || 'Tap Help') + ')', null, 6); }); }
  if (R.stop === 'loaded') { R.goT = (R.goT || 0) + dt; if (R.goT > 1.4) R.stop = 'done'; }
  while (RD.talk && R.talkI < RD.talk.length && R.s >= RD.talk[R.talkI].at && !(DRV.say && DRV.say.choices)) { rideTalk(RD.talk[R.talkI]); R.talkI++; }
  if (R.s >= H.len - 0.4 && DRV.v < 0.15) rideArrive();
}
function rideWaver() {   // who is beside the truck right now (for a shaka)
  var R = DRV.R; if (!R || R.seg !== 'hilo') return null;
  for (var i = 0; i < (RD.wave || []).length; i++) { var w = RD.wave[i]; if (!R.waved[w.id] && R.s > w.at - 16 && R.s < w.at + 5) return w; }
  return null;
}
function rideAction() {
  var R = DRV.R; if (!R) return;
  if (R.stop === 'help' && R.boxN < R.boxes.length) { var B = R.boxes[R.boxN++]; R.mine = (R.mine | 0) + 1; B.t = 0; B.f = { x: B.m.position.x, y: B.m.position.y, z: B.m.position.z }; v51Tone(520 + R.boxN * 90, 0.12, 'triangle', 0.05); return; }
  var w = rideWaver(); if (!w) return;
  R.waved[w.id] = true; var first = !save.v51.waved[w.id]; save.v51.waved[w.id] = true;
  var P = R.people[w.id]; if (P) P.sh = 2.2;
  if (DRV.izFig) { DRV.izFig.userData.arm.rotation.z = 2.6; DRV.izShk = 1.6; }
  var g = first ? v51Trust(RD.shaka || 1) : 0; R.gain += g; persist();
  var sp = emojiSprite('🤙'); sp.position.set(DRV.x, DRV.y + 3.2, DRV.z); sp.userData.life = 1.4; scene.add(sp); DRV.fx = (DRV.fx || []).concat([sp]);
  drvSay(w.name, w.hi || 'Shaka!', null, 2.6); toast('Shaka to ' + w.name + (g ? ' · community trust +' + g : ''), true); v51Chime();
}
function rideBoxes(dt) {   // each box swings up into the bed
  var R = DRV.R, f = fwdOf(DRV.h);
  R.boxes.forEach(function (B, i) {
    if (B.t < 0 || B.t >= 1) return; B.t = Math.min(1, B.t + dt / 0.6);
    var to = { x: DRV.x - f.x * (0.9 + i * 0.75), y: DRV.y + 1.25, z: DRV.z - f.z * (0.9 + i * 0.75) }, k = ease5(B.t);
    B.m.position.set(B.f.x + (to.x - B.f.x) * k, B.f.y + (to.y - B.f.y) * k + Math.sin(k * Math.PI) * 1.1, B.f.z + (to.z - B.f.z) * k);
  });
}
function rideLoaded(helped) {
  var R = DRV.R, S = RD.stop; if (R.stop === 'loaded' || R.stop === 'done') return; R.stop = 'loaded'; R.goT = 0; R.helped = helped; save.v51.met[S.id] = true;
  var g = helped ? v51Trust(RD.help || 2) : 0; R.gain += g; persist();
  v51Drop(R.people[S.id]); R.people[S.id] = null; truckSeat(DRV.truck, 'cab', 0, S);
  R.boxes.forEach(function (B, i) { scene.remove(B.m); var b = box(0.55, 0.38, 0.42, 0xd9a632); b.position.set(0, 1.23 + (DRV.truck.lift || 0), -0.9 - i * 0.75); DRV.truck.g.add(b); DRV.truck.figs.push(b); });
  drvSay(S.name, helped ? S.thanks : S.alone, null, 4); if (g) toast('Helped ' + S.name + ' · community trust +' + g, true); if (helped) v51Chime();
}
function rideAlone() { var R = DRV.R; R.boxes.forEach(function (B) { if (B.t < 0) { B.t = 0; B.f = { x: B.m.position.x, y: B.m.position.y, z: B.m.position.z }; } }); R.boxN = R.boxes.length; }
function rideHUD() {
  var R = DRV.R; if (!R) return; var w = rideWaver(), help = R.stop === 'help' && R.boxN < R.boxes.length;
  if (DRV.tk && DRV.tk.on) { DRV.tk.act.setLabel(help ? 'Help' : 'Shaka'); DRV.tk.act.el.classList.toggle('hot', !!(w || help)); }
  drvText('drv-time', help ? 'Help: box ' + (R.boxN + 1) + ' of ' + R.boxes.length : w ? 'Shaka for ' + w.name + '!' : '');
  if (DRV.izShk) { DRV.izShk -= 1 / 60; if (DRV.izShk <= 0 && DRV.izFig) { DRV.izFig.userData.arm.rotation.z = 0; DRV.izShk = 0; } }
  if (DRV.fx) DRV.fx = DRV.fx.filter(function (sp) { sp.userData.life -= 1 / 60; sp.position.y += 0.02; if (sp.userData.life <= 0) { scene.remove(sp); return false; } return true; });
}
function rideSkip() {   // straight to the Bayfront (no more trust from this ride)
  var R = DRV.R; if (!R || R.seg === 'end') return;
  if (R.seg === 'hop' || cs) return;
  if (R.seg === 'puna') { runAction('toHiloRide'); R.seg = 'hilo'; }
  if (RD.stop && R.stop !== 'loaded' && R.stop !== 'done') { if (R.boxes.length) { rideAlone(); rideLoaded(R.mine >= R.boxes.length); } else R.stop = 'done'; }
  R.s = RIDE.hilo.len; DRV.v = 0; var a = pathPt(RIDE.hilo, R.s); DRV.x = a.x; DRV.z = a.z; DRV.h = pathHead(RIDE.hilo, R.s); drvPose(0); rideArrive();
}
function rideArrive() {
  var R = DRV.R; if (!R || R.seg === 'end') return; R.seg = 'end'; DRV.v = 0; DRV.say = null; $('drv-say').hidden = true;
  (RD.wave || []).forEach(function (w) { save.v51.met[w.id] = true; }); if (RD.stop) save.v51.met[RD.stop.id] = true;
  save.v51.ride = true; save.v51.rideTrust = R.gain; persist();
  var names = (RD.wave || []).map(function (w) { return w.name; }).concat(RD.stop ? [RD.stop.name] : []);
  drvCard('Riding with Faith', '<p>' + v51Esc(RD.arrive || 'The Bayfront.') + '</p><p><b>Community trust +' + R.gain + '</b> on the ride.</p><p>' + v51Esc((RD.met || 'People you met: {names}.').replace('{names}', names.join(', '))) + '</p>',
    [{ t: 'Continue', go: function () { rideFinish(false); } }, { t: 'Read: giving and getting a ride', go: function () { rideFinish(true); } }]);
}
function rideFinish(note) {
  var T = DRV.truck, f = rightOf(DRV.h), ex = { x: DRV.x + f.x * 2.4, z: DRV.z + f.z * 2.4, face: DRV.h - Math.PI / 2 };
  (DRV.R.boxes || []).forEach(function (B) { if (B.m.parent === scene) scene.remove(B.m); });
  Object.keys(DRV.R.people).forEach(function (k) { v51Drop(DRV.R.people[k]); });
  drvEnd(ex); truckClear(T); truckSeat(T, 'drv', 0, FAITH_LOOK); DRV.leave = { T: T, t: 0 };
  var sh = ((STORY.cutscenes || {}).toHiloFaith || []).filter(function (q) { return q.who; });
  playShots([{ cam: { at: 'player', from: [2.4, 3, 7], to: [1.8, 2.6, 5.2], look: [0, 1.8, 0], dur: 2.4 }, title: 'You have arrived', sub: 'Hilo Bayfront', wait: 2.4 }].concat(sh), function () {
    if (save.story.step === 3) setStep(4); if (note && NOTES.hitchhike) pendingNote = 'hitchhike';
  }, null, 'rideArrive');
}

/* ============================== THE ROAD TEST ============================== */
var RT51 = V51.test || {}, RTL = RT51.lines || {};
var TSP = null;
function testStartPt() { if (!TSP) { var q = truckSpot(HILO_OX - 80, zKeawe(-80) + 1.6, Math.PI / 2); TSP = { x: q.x, z: q.z, h: Math.PI / 2 }; } return TSP; }
function testCourse() {   // stop signs, stop lines, the crosswalk, the parking space and its cones (built once)
  if (DRV.course) return DRV.course; var C = DRV.course = { cones: [] }, white = v51Lam(0xf2f0ea), red = v51Lam(0xb3262b, 0x220000);
  function flat(w, d, x, z, rot) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), white); m.position.set(x, groundY(x, z) + 0.15, z); m.rotation.y = rot || 0; scene.add(m); return m; }
  function sign(x, z, face) {
    var g = new THREE.Group(), post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), v51Lam(0x9a9a9a)); post.position.y = 1.2; g.add(post);
    var oct = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 8), red); oct.rotation.x = Math.PI / 2; oct.rotation.y = Math.PI / 8; oct.position.y = 2.55; g.add(oct);
    var t = label('STOP', 2.2); t.position.set(0, 2.55, 0.06); t.userData.maxFrac = 0.05; g.add(t);
    g.position.set(x, groundY(x, z), z); g.rotation.y = face; scene.add(g); return g;
  }
  flat(0.4, 3.4, HILO_OX - 30.5, zKeawe(-30.5) + 1.75);                    // Keawe St eastbound stop line
  sign(HILO_OX - 31.5, zKeawe(-31.5) + 4.7, -Math.PI / 2);
  flat(3.6, 0.4, HILO_OX - 23, -100.2);                                    // the highway's stop line at Kamehameha Ave
  sign(HILO_OX - 20.4, -99.6, 0);
  for (var i = 0; i < 6; i++) flat(0.5, 7.6, HILO_OX - 5 + i * 1.0, zKam(-2.5));   // the crosswalk on Kamehameha Ave
  var zc = zKam(9.5) + 2.9; C.space = { x: HILO_OX + 9.5, z: zc };   // (east of the shops the Bayfront is too low to drive)
  flat(9, 0.12, HILO_OX + 9.5, zc - 1.4); flat(0.12, 2.8, HILO_OX + 5, zc); flat(0.12, 2.8, HILO_OX + 14, zc);
  [4.6, 14.4].forEach(function (cx) { var g = new THREE.Group(), c = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 10), v51Lam(0xff7a2f, 0x301000)); c.position.y = 0.38; g.add(c);
    var X = HILO_OX + cx, Z = zc + 1.5; g.position.set(X, groundY(X, Z), Z); /* on the curb edge: they mark the space */ g.visible = false; scene.add(g); C.cones.push({ g: g, x: X, z: Z }); });
  return C;
}
function v51ConeHit(x, z) { var C = DRV.course; if (!C) return false; for (var i = 0; i < C.cones.length; i++) if (dist(x, z, C.cones[i].x, C.cones[i].z) < 0.42) return true; return false; }
function testItems() { var o = {}; (RT51.items || []).forEach(function (it) { o[it.id] = { n: 0, done: false }; }); return o; }
function testStart() {
  if (DRV.on || cs) return false; if (!save.khpaId) { toast('Get your KHPA ID at the office first'); return false; }
  if (typeof OFF !== 'undefined' && OFF.inside) { OFF.inside = false; if (typeof agPlace === 'function') agPlace(); }   // the test truck is out front on Keawe St
  var C = testCourse(), T = v51Truck('test'), p = testStartPt(); truckClear(T); DRV.izFig = truckSeat(T, 'drv', 0, IZ_LOOK);
  truckSeat(T, 'cab', 1, { shirt: '#f2f0ea', pants: '#1f3557', hair: '#2a2220', head: 'cap' });
  if (DRV.insp) DRV.insp.g.visible = false;
  C.cones.forEach(function (c) { c.g.visible = true; }); DRV.cones = { on: true };
  drvBegin('test', T, p.x, p.z, p.h);
  DRV.T = { phase: 'check', items: testItems(), crit: false, chk: { L: false, R: false, B: false }, stopT: 0, stopped: false, sigOK: false, overT: 0, sped: {}, offT: 0, offCd: 0, rev: 0, past: false, parkTries: 0, ped: null, pedT: 0, said: {} };
  save.v51.tests++; persist();
  drvText('drv-title', 'Road test'); drvText('drv-info', RT51.inspector || 'Road Inspector'); drvText('drv-time', '');
  $('drv-side').hidden = false; drvSay(RT51.inspector || 'Road Inspector', RTL.hello || 'Show me your signals and brakes.', null, 9);
  return true;
}
function testFault(id, line) {
  var T = DRV.T; if (!T || !T.items[id]) return; var cap = id === 'smooth' || id === 'stop' || id === 'signal' ? 2 : 1;
  if (T.items[id].n < cap) T.items[id].n++; if (line) drvSay(RT51.inspector || 'Road Inspector', line, null, 3.5); v51Tone(220, 0.25, 'sine', 0.05);
}
function testFaults() { var T = DRV.T, n = 0; for (var k in T.items) n += T.items[k].n; return n; }
function testCheckpoint(ph) {
  var T = DRV.T, p = ph === 'keawe' ? testStartPt() : ph === 'hwy' ? { x: HILO_OX - 23, z: zKeawe(-23) - 7, h: Math.PI } : { x: HILO_OX - 19, z: zKam(-19) + 2, h: Math.PI / 2 };
  DRV.x = p.x; DRV.z = p.z; DRV.h = p.h; DRV.v = 0; DRV.sig = 0; T.resets = (T.resets | 0) + 1; T.phase = ph; T.stopped = false; T.stopT = 0; T.sigOK = false; DRV.cam = null;
  drvSay(RT51.inspector || 'Road Inspector', RTL.offRoute, null, 4);
}
function testTick(dt, inp) {
  var T = DRV.T, V = DRV, lx = V.x - HILO_OX, f = fwdOf(V.h), fx = lx + f.x * 2.9, fz = V.z + f.z * 2.9, lim = RT51.limit || 11.2, I = T.items;
  // speed: over the limit (by about 2 mph) for more than a second, once per street
  if (T.phase !== 'check') { if (V.v > lim + 0.9) T.overT += dt; else T.overT = Math.max(0, T.overT - dt * 2); if (T.overT > 1.2 && !T.sped[T.phase]) { T.sped[T.phase] = 1; testFault('speed', RTL.fast); } }
  // keep to the road
  T.offCd = Math.max(0, T.offCd - dt); if (!onRoad(V.x, V.z, 0.6)) T.offT += dt; else T.offT = 0; if (T.offT > 1.5 && T.offCd <= 0) { T.offCd = 5; testFault('smooth', RTL.offRoad); }
  if (T.phase === 'check') {
    if (V.brake || (inp && inp.t < -0.3)) T.chk.B = true;
    if (T.chk.L && T.chk.R && T.chk.B && !T.said.go) { T.said.go = 1; I.check.done = true; T.phase = 'keawe'; DRV.sig = 0; drvSay(RT51.inspector, RTL.go, null, 8); }
    else if (V.v > 0.5 && !T.said.chk) { T.said.chk = 1; drvSay(RT51.inspector, RTL.check, null, 5); }
    V.v = 0;   // the truck waits at the curb for the check
    return;
  }
  if (T.phase === 'keawe') {
    if (fx > -38 && fx < -30.5 && Math.abs(V.v) < 0.35) { T.stopT += dt; if (T.stopT > 0.25) T.stopped = true; } else T.stopT = 0;
    if (fx > -46 && DRV.sig < 0) T.sigOK = true;
    if (fx >= -30.5 && !T.crossed) { T.crossed = true; if (!T.stopped) testFault('stop', RTL.noStop); }
    if (Math.abs(lx + 23) < 4.5 && V.z < zKeawe(-25) - 4.5 && f.z < -0.5) {   // turned left onto the highway
      if (!T.sigOK) testFault('signal', RTL.noSignal); T.phase = 'hwy'; T.crossed = false; T.stopped = false; T.stopT = 0; T.sigOK = false; DRV.sig = 0; drvSay(RT51.inspector, RTL.turn2, null, 6);
    } else if (lx > -14 || V.z > zKeawe(lx) + 8) testCheckpoint('keawe');
    return;
  }
  if (T.phase === 'hwy') {
    if (fz < -93 && fz > -100.2 && Math.abs(V.v) < 0.35) { T.stopT += dt; if (T.stopT > 0.25) T.stopped = true; } else T.stopT = 0;
    if (fz < -84 && DRV.sig > 0) T.sigOK = true;
    if (fz <= -100.2 && !T.crossed) { T.crossed = true; if (!T.stopped) testFault('stop', RTL.noStop); }
    if (lx > -21 && Math.abs(V.z - (zKam(lx) + 2)) < 3.6 && f.x > 0.5) {   // turned right onto Kamehameha Ave
      if (!T.sigOK) testFault('signal', RTL.noSignal); if (!I.stop.n) I.stop.done = true; if (!I.signal.n) I.signal.done = true;
      T.phase = 'kam'; DRV.sig = 0; drvSay(RT51.inspector, RTL.walk, null, 4);
    } else if (V.z > zKeawe(-25) + 4 || (V.z < -97 && lx < -31)) testCheckpoint('hwy');
    return;
  }
  if (T.phase === 'kam') {
    if (!T.ped) { var pz0 = zKam(-2.5) - 5.2; T.ped = v51People({ name: 'A neighbor', shirt: '#6f5a9a', pants: '#2b2b30', hair: '#1d1410' }, 1, -1, HILO_OX - 2.5, pz0, 0, 'A neighbor'); T.ped.waveR = 0; T.pedZ = pz0; }
    var pd = T.ped, onRd = Math.abs(T.pedZ - zKam(-2.5)) < 4.3;
    if (!T.pedGo && lx > -22) T.pedGo = true;
    if (T.pedGo && T.pedZ < zKam(-2.5) + 5.4) { T.pedZ += 1.25 * dt; pd.z = T.pedZ; pd.g.position.set(HILO_OX - 2.5, groundY(HILO_OX - 2.5, T.pedZ), T.pedZ); pd.rigs.forEach(function (rg) { rg.update(dt, { speed: 0.5 }); }); }
    if (onRd && T.pedGo && ((fx > -5.2 && V.v > 0.3) || V.pedBrake) && !T.crit) { V.pedBrake = false; T.crit = true; I.yield.n = 1; V.v = 0; drvSay(RT51.inspector, RTL.noYield, null, 5); drvLater(2.6, function () { if (DRV.mode === 'test') testDone(); }); return; }
    if (!onRd && T.pedGo && !I.yield.n) I.yield.done = true;
    if (lx > 16 && !T.past) { T.past = true; drvSay(RT51.inspector, RTL.park, null, 6); }
    if (lx > 1.5 && !T.said.park && !T.crit) { T.said.park = 1; if (!T.past) drvSay(RT51.inspector, RTL.park, null, 6); }
    if (T.past && V.v < -0.2) T.rev += -V.v * dt;
    if (lx < -34 || lx > 30) testCheckpoint('kam');
  }
}
function testPark() {
  var T = DRV.T; if (!T || T.phase !== 'kam' || T.crit) return; var C = DRV.course, S = C.space, dh = Math.atan2(Math.sin(DRV.h - Math.PI / 2), Math.cos(DRV.h - Math.PI / 2));
  var ok = Math.abs(DRV.x - S.x) < 2.0 && Math.abs(DRV.z - S.z) < 0.6 && Math.abs(dh) < 0.35 && Math.abs(DRV.v) < 0.35;
  if (!ok) { T.parkTries++; if (T.parkTries > 1) testFault('park', RTL.parkOff); else drvSay(RT51.inspector, RTL.parkOff, null, 3); return; }
  DRV.v = 0; if (T.rev < 2.5) testFault('reverse', RTL.noReverse); else T.items.reverse.done = true; if (!T.items.park.n) T.items.park.done = true;
  testDone();
}
function testHUD() {
  var T = DRV.T; if (!T) return; var html = '<ul>';
  (RT51.items || []).forEach(function (it) { var s = T.items[it.id], bad = s.n > 0, ok = s.done && !bad; html += '<li class="' + (bad ? 'drv-x' : ok ? 'drv-ok' : 'drv-dim') + '"><i aria-hidden="true">' + (bad ? '✗' : ok ? '✓' : '○') + '</i><span>' + v51Esc(it.name) + (bad ? ' (' + s.n + ')' : '') + '<span class="sr"> ' + (bad ? 'fault' : ok ? 'done' : 'to do') + '</span></span></li>'; });
  html += '</ul><p class="drv-dim">Faults ' + testFaults() + ' of ' + (RT51.faults || 3) + ' allowed</p>';
  if (T.phase === 'check') html += '<p>' + (T.chk.L ? '✓' : '○') + ' Left signal (Q / ◀) · ' + (T.chk.R ? '✓' : '○') + ' Right (E / ▶) · ' + (T.chk.B ? '✓' : '○') + ' Brake (S / Brake)</p>';
  if (T.html !== html) { T.html = html; $('drv-side').innerHTML = html; }
  var C = DRV.course, tx = null, tz = null;
  if (T.phase === 'keawe') { tx = HILO_OX - 23; tz = zKeawe(-25) - 8; } else if (T.phase === 'hwy') { tx = HILO_OX - 15; tz = zKam(-15) + 2; } else if (T.phase === 'kam' && C) { tx = T.past ? C.space.x : HILO_OX + 19; tz = C.space.z; }
  drvArrow(tx, tz); drvText('drv-time', T.phase === 'check' ? 'Pre-drive check' : T.phase === 'kam' ? (T.past ? 'Back into the space' : 'Kamehameha Ave') : T.phase === 'hwy' ? 'Highway to the bay' : 'Keawe St');
}
function testDone() {
  var T = DRV.T; if (!T || T.end) return; T.end = true; DRV.v = 0; var n = testFaults(), pass = !T.crit && n <= (RT51.faults || 3);
  var S = (V28.services || {}).op || { name: "Motor Vehicle Operator's Certificate", price: 15 }, li = '';
  (RT51.items || []).forEach(function (it) { var s = T.items[it.id]; li += '<li>' + (s.n ? '✗ ' : '✓ ') + v51Esc(it.name) + (s.n ? ' (' + s.n + ' fault' + (s.n > 1 ? 's' : '') + ')' : '') + '</li>'; });
  if (pass) { save.v51.passed = true; save.v51.passDay = save.day | 0; persist(); }
  var b = pass ? [{ t: 'Get my certificate', go: function () { testFinish(true); } }] : [{ t: 'Try again', go: function () { testFinish(false); testStart(); } }, { t: 'Done for now', go: function () { testFinish(false); } }];
  drvCard(pass ? 'You passed the road test' : 'Not this time', '<p>' + v51Esc(pass ? RTL.pass : T.crit ? RTL.noYield : RTL.fail) + '</p><ul>' + li + '</ul><p class="drv-dim">Faults ' + n + ' (up to ' + (RT51.faults || 3) + ' to pass).' + (pass ? ' Fee: ' + opFeeText() + '.' : ' Retakes are free.') + '</p>', b);
}
function testFinish(pass) {
  var C = DRV.course, p = testStartPt(); if (C) C.cones.forEach(function (c) { c.g.visible = false; }); DRV.cones = null;
  if (DRV.T && DRV.T.ped) v51Drop(DRV.T.ped); DRV.T = null; if (DRV.arrow) DRV.arrow.visible = false;
  var T = DRV.truck; drvEnd({ x: p.x + 0, z: p.z + 3.4, face: Math.PI }); if (T) { truckClear(T); truckPlace(T, p.x, p.z, p.h); } v51Parked(0); if (DRV.insp) DRV.insp.g.visible = true;
  if (pass) testPay();
}
function testPay() {   // the certificate fee (one silver coin, v5.2) is paid once you pass; svcBuy issues it (and starts its term)
  if (save.svc.op) return;
  if (!opCanPay()) { toast('Road test passed! Bring one silver coin to the Road Inspector or the counter for your certificate (the Treasury window trades Kanaka Coin for silver).'); return; }
  svcBuy('op'); if (save.svc.op) setTimeout(function () { if (!DRV.on && !cs) openCert('op'); }, 600);
}
function testQuit() { if (DRV.T) DRV.T.end = true; testFinish(false); toast('Road test ended. The Road Inspector is by the test truck on Keawe St whenever you are ready.'); }

/* ============================== THE KŌKUA LIFT ============================== */
var LF = V51.lift || {}, LFL = LF.lines || {};
function liftOpen() { return ((save.story.step | 0) >= 10 || !!(save.kauhale && save.kauhale.met)) && !!(save.v52 && save.v52.truck); }   // v5.2: with Iziah's own truck (from Faith)
var LHOME = null;
function liftHome() { if (LHOME) return LHOME; var S = PLACES.kauhaleStand; if (!S) return null; var q = at(S, -9, 3), h = S.face + Math.PI / 2, fs = truckSpot(q.x, q.z, h); return (LHOME = { x: fs.x, z: fs.z, h: h }); }
function liftDrops() {
  if (DRV.drops) return DRV.drops; var D = DRV.drops = {}, col = { build: 0xd4af37, farm: 0x5ea85e, stand: 0xff8a3d };
  [['build', PLACES.kauhale, 0, 14], ['farm', PLACES.kauhaleFarm, 0, -8], ['stand', PLACES.kauhaleStand, 0, 7]].forEach(function (d) {
    var P = d[1]; if (!P) return; var q = at(P, d[2], d[3]), fs = freeSpot(q.x, q.z), r = new THREE.Mesh(new THREE.RingGeometry(4.6, 5.4, 32), new THREE.MeshBasicMaterial({ color: col[d[0]], transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    r.rotation.x = -Math.PI / 2; r.position.set(fs.x, groundY(fs.x, fs.z) + 0.2, fs.z); r.visible = false; scene.add(r);
    var t = label((LF.drops || {})[d[0]] || d[0], 9); t.position.set(fs.x, groundY(fs.x, fs.z) + 3.4, fs.z); t.visible = false; scene.add(t);
    D[d[0]] = { id: d[0], x: fs.x, z: fs.z, ring: r, tag: t };
  });
  return D;
}
function liftSpots() { return (LF.spots || []).map(function (s) { var fs = freeSpot(HILO_OX + s.at[0], s.at[1]); return { id: s.id, name: s.name, x: fs.x, z: fs.z, g: null }; }); }
function liftPool(L) {   // who is waiting this run: everyone you met (or everyone, on a save from before the ride), then the crews
  var G = (LF.groups || []).filter(function (g) { return !g.met || save.v51.met[g.id] || !save.v51.ride; }), n = L.seed, out = G.slice();
  for (var i = out.length - 1; i > 0; i--) { n = (n * 9301 + 49297) % 233280; var j = Math.floor(n / 233280 * (i + 1)), t = out[i]; out[i] = out[j]; out[j] = t; }
  return out;
}
function liftStart() {
  if (DRV.on || cs) return false; if (!liftOpen()) return false;
  if (!licHeld('op')) { toast('The Kōkua Lift needs a Motor Vehicle Operator\'s Certificate: take the road test at the KHPA Office on Keawe St'); return false; }
  if (!licValid('op')) { toast('Your Motor Vehicle Operator\'s Certificate has lapsed: renew it at the KHPA Office'); return false; }
  var T = v51Truck('lift'), h = T.parked && T.area === 'hilo' ? { x: T.x, z: T.z, h: T.h } : liftHome(); if (!h) return false; truckClear(T); DRV.izFig = truckSeat(T, 'drv', 0, IZ_LOOK);
  liftDrops(); drvBegin('lift', T, h.x, h.z, h.h);
  var L = DRV.L = { time: LF.secs || 150, spots: liftSpots(), wait: [], load: [], seats: { cab: [], bed: [] }, done: 0, people: 0, gain: 0, kc: 0, lumber: 0, boost: 0, fund: 0, bumped: false, seed: 7 + save.v51.lift.runs * 31, queue: [], next: 0, combo: 0, best: [] };
  L.queue = liftPool(L); for (var i = 0; i < (LF.waiting || 4); i++) liftSpawn();
  drvText('drv-title', 'Kōkua Lift'); drvText('drv-info', ''); $('drv-side').hidden = false;
  drvSay('', LFL.start || 'The Kōkua Lift is rolling!', null, 5);
  if (save.v51.pledge && !save.v51.lift.pledge) { save.v51.lift.pledge = true; persist(); drvLater(5.2, function () { if (DRV.mode === 'lift') drvSay('Faith (remembered)', LFL.pledge, null, 5); }); }
  return true;
}
function liftSpawn() {
  var L = DRV.L; if (!L.queue.length) L.queue = liftPool(L); var busy = {}; L.wait.forEach(function (w) { busy[w.spot.id] = 1; });
  var free = L.spots.filter(function (s) { return !busy[s.id] && dist(s.x, s.z, DRV.x, DRV.z) > 25; }); if (!free.length) return;
  L.seed = (L.seed * 9301 + 49297) % 233280; var sp = free[Math.floor(L.seed / 233280 * free.length)], g = L.queue.shift(); if (!g) return;
  var look = (RD.wave || []).concat(RD.stop ? [RD.stop] : []).filter(function (w) { return w.id === g.id; })[0] || { shirt: ['#3f6f8f', '#c25a7a', '#e0b040', '#4f8f5a', '#6f5a9a'][L.seed % 5], pants: '#2b2b30', hair: '#1d1410' };
  var best = nearRoadPoint(sp.x, sp.z), face = Math.atan2(best.x - sp.x, best.z - sp.z);
  var P = v51People(look, Math.min(3, g.n), g.keiki ? Math.min(3, g.n) - 1 : -1, sp.x, sp.z, face, g.name + ' → ' + ((LF.drops || {})[g.to] || g.to));
  var ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.1, 28), new THREE.MeshBasicMaterial({ color: 0xf4d35e, transparent: true, opacity: 0.75, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(sp.x, groundY(sp.x, sp.z) + 0.2, sp.z); scene.add(ring);
  L.wait.push({ g: g, spot: sp, P: P, ring: ring, look: look });
}
function nearRoadPoint(x, z) {   // the closest point on a road, so people face the traffic
  var b = { x: x, z: z + 1, d: 1e9 };
  roadLines.forEach(function (l) { if (Math.abs(l[0][0] - x) > 1200) return; for (var i = 0; i < l.length; i++) { var d = dist(x, z, l[i][0], l[i][1]); if (d < b.d) b = { x: l[i][0], z: l[i][1], d: d }; } });
  return b;
}
function liftFree(L) { return { cab: (LF.cab || 2) - L.seats.cab.length, bed: (LF.bed || 4) - L.seats.bed.length }; }
function liftSeatAll(L) {   // cab seats first (keiki only there), then the bed; riders sit
  var T = DRV.truck; truckClear(T); DRV.izFig = truckSeat(T, 'drv', 0, IZ_LOOK); L.seats = { cab: [], bed: [] };
  var ppl = []; L.load.forEach(function (r) { for (var i = 0; i < r.g.n; i++) ppl.push({ r: r, kid: !!(r.g.keiki && i === r.g.n - 1) }); });
  ppl.sort(function (a, b) { return (b.kid ? 1 : 0) - (a.kid ? 1 : 0); });
  ppl.forEach(function (p) { var d = p.r.look;
    if (L.seats.cab.length < (LF.cab || 2)) { truckSeat(T, 'cab', L.seats.cab.length, d, p.kid); L.seats.cab.push(p); } else { truckSeat(T, 'bed', L.seats.bed.length, d, p.kid); L.seats.bed.push(p); } });
}
function liftTick(dt) {
  var L = DRV.L; L.time -= dt; if (L.time <= 0) { L.time = 0; liftFinish(false); return; }
  L.next -= dt; if (L.next <= 0 && L.wait.length < (LF.waiting || 4)) { liftSpawn(); L.next = 3; }
  var slow = Math.abs(DRV.v) < 2.6;
  for (var i = 0; i < L.wait.length; i++) {   // pick up: pull up beside them and slow down
    var w = L.wait[i]; w.ring.rotation.z += dt;
    if (slow && dist(DRV.x, DRV.z, w.spot.x, w.spot.z) < 7.5) {
      var fr = liftFree(L), kidN = w.g.keiki ? 1 : 0, kids = L.load.reduce(function (a, r) { return a + (r.g.keiki ? 1 : 0); }, 0);
      if (kidN && kids + kidN > (LF.cab || 2)) { if (!w.told) { w.told = 1; drvSay('', LFL.cabFull, null, 3); } continue; }
      if (fr.cab + fr.bed < w.g.n) { if (!w.told) { w.told = 1; drvSay('', LFL.full, null, 3); } continue; }
      L.wait.splice(i, 1); i--; v51Drop(w.P); scene.remove(w.ring); w.t0 = DRV.t; w.smooth = true; L.load.push(w); liftSeatAll(L); L.bumped = false;
      L.time += LF.pickSecs || 6; v51Chime(); var met = save.v51.waved[w.g.id];
      drvSay(w.g.name, (met ? 'The shaka from the highway! ' : '') + (w.g.hi || 'Mahalo!'), null, 3.5);
      if (L.seats.bed.length && !L.bedSaid) { L.bedSaid = true; drvLater(3.6, function () { if (DRV.mode === 'lift') drvSay('', LFL.bedRule, null, 4); }); }
      L.next = Math.min(L.next, 4);
    }
  }
  if (L.bumped) { L.load.forEach(function (r) { r.smooth = false; }); L.bumped = false; }
  var D = liftDrops(); if (slow) for (var k in D) {   // drop off: stop in the ring
    if (dist(DRV.x, DRV.z, D[k].x, D[k].z) > 5.6) continue; var off = L.load.filter(function (r) { return r.g.to === k; }); if (!off.length) continue;
    liftDeliver(off, D[k]);
  }
}
function liftDeliver(off, D) {
  var L = DRV.L, H = LF.help || {}, full = off.length >= 3 || (L.seats.cab.length + L.seats.bed.length) >= (LF.cab || 2) + (LF.bed || 4), msgs = [], kc = 0;
  off.forEach(function (r) {
    L.load.splice(L.load.indexOf(r), 1); L.done++; L.people += r.g.n; L.time += LF.dropSecs || 9; kc += LF.kcPer || 2;
    if (L.gain < (LF.trustMax || 8)) L.gain += v51Trust(Math.min(LF.trustPer || 1, (LF.trustMax || 8) - L.gain));
    if (DRV.t - r.t0 < (LF.quick || 35)) { kc += LF.quickKC || 2; L.time += 3; msgs.push(LFL.quick || 'Quick drop!'); }
    if (r.smooth) { kc += LF.smoothKC || 2; msgs.push(LFL.smooth || 'Smooth ride!'); }
    if (D.id === 'build' && save.v52) { var hp = save.v52.helpers; if (hp.indexOf(r.g.name) < 0) hp.push(r.g.name); if (hp.length > 8) hp.shift(); }   // v5.2: they raise the next home
    if (D.id === 'build' && H.build && L.lumber < H.build.max) { var lb = Math.min(H.build.lumber || 1, H.build.max - L.lumber); L.lumber += lb; save.lumber = (save.lumber | 0) + lb; }
    if (D.id === 'farm' && H.farm && L.boost < H.farm.max) { var bs = Math.min(H.farm.boost || 40, H.farm.max - L.boost); L.boost += bs; save.village.boost = (save.village.boost || 0) + bs; }
    if (D.id === 'stand' && H.stand && L.fund < H.stand.max) { var fd = Math.min(H.stand.fund || 4, H.stand.max - L.fund); L.fund += fd; save.village.fund = (save.village.fund | 0) + fd; }
  });
  if (full) { kc += LF.fullKC || 4; msgs.unshift(LFL.fullDrop || 'Full truck!'); }
  L.kc += kc; save.coins += kc; L.combo = msgs.length; liftSeatAll(L); persist(); refreshHUD(); v51Chime(); setTimeout(v51Chime, 260);
  burst(D.x, groundY(D.x, D.z) + 1.5, D.z, 14);
  drvSay('', off.map(function (r) { return r.g.name; }).join(' and ') + ' at the ' + ((LF.drops || {})[D.id] || D.id).toLowerCase() + '. +' + kc + ' KC' + (msgs.length ? ' · ' + msgs.join(' ') : ''), null, 3.5);
}
function liftTarget() {   // where the arrow points: the nearest drop for someone aboard, or the nearest person waiting
  var L = DRV.L, D = liftDrops(), best = null, bd = 1e9;
  if (L.load.length) L.load.forEach(function (r) { var d = D[r.g.to]; if (!d) return; var q = dist(DRV.x, DRV.z, d.x, d.z); if (q < bd) { bd = q; best = { x: d.x, z: d.z, name: (LF.drops || {})[d.id] || d.id }; } });
  else L.wait.forEach(function (w) { var q = dist(DRV.x, DRV.z, w.spot.x, w.spot.z); if (q < bd) { bd = q; best = { x: w.spot.x, z: w.spot.z, name: w.g.name }; } });
  if (best) best.d = bd; return best;
}
function liftHUD() {
  var L = DRV.L; if (!L) return; var s = Math.ceil(L.time), tm = $('drv-time'); drvText('drv-time', Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2)); if (tm) tm.classList.toggle('low', s <= 15);
  drvText('drv-info', L.done + ' groups · ' + L.people + ' people');
  var tg = liftTarget(), D = liftDrops(), need = {}; L.load.forEach(function (r) { need[r.g.to] = 1; });
  for (var k in D) { D[k].ring.visible = !!need[k]; D[k].tag.visible = !!need[k]; }
  drvArrow(tg ? tg.x : null, tg ? tg.z : null);
  var cab = L.seats.cab.length, bed = L.seats.bed.length, html = '<p><b>Next:</b> ' + (tg ? v51Esc(tg.name) + ' · ' + Math.round(tg.d) + ' m' : 'Look for people waving') + '</p>' +
    '<p>Cab ' + '●'.repeat(cab) + '○'.repeat(Math.max(0, (LF.cab || 2) - cab)) + ' · Bed ' + '●'.repeat(bed) + '○'.repeat(Math.max(0, (LF.bed || 4) - bed)) + '<span class="sr"> ' + cab + ' of ' + (LF.cab || 2) + ' cab seats and ' + bed + ' of ' + (LF.bed || 4) + ' bed seats taken</span></p>';
  if (L.load.length) html += '<ul>' + L.load.map(function (r) { return '<li><i aria-hidden="true">→</i><span>' + v51Esc(r.g.name) + ': ' + v51Esc((LF.drops || {})[r.g.to] || r.g.to) + '</span></li>'; }).join('') + '</ul>';
  html += '<p class="drv-dim">Trust +' + L.gain + ' · +' + L.kc + ' KC</p>';
  if (L.html !== html) { L.html = html; $('drv-side').innerHTML = html; }
}
function liftFinish(quit) {
  var L = DRV.L; if (!L || L.end) return; L.end = true; DRV.v = 0; var S = save.v51.lift;
  S.runs++; S.groups += L.done; S.people += L.people; var best = L.done > S.best; if (best) S.best = L.done; persist();
  var help = []; if (L.lumber) help.push('+' + L.lumber + ' lumber for the kauhale build'); if (L.boost) help.push('the village works faster for ' + Math.round(L.boost / 60 * 10) / 10 + ' more minutes'); if (L.fund) help.push('+' + L.fund + ' KC in the village fund');
  drvCard(quit ? 'Kōkua Lift' : (LFL.end || 'Time!'), '<p>You brought <b>' + L.done + ' group' + (L.done === 1 ? '' : 's') + '</b> (' + L.people + ' people) to the kauhale.' + (best && L.done ? ' A new best!' : '') + '</p>' +
    '<p>Community trust +' + L.gain + ' · +' + L.kc + ' KC</p>' + (help.length ? '<p>' + v51Esc(help.join(' · ')) + '</p>' : '') + (L.load.length ? '<p class="drv-dim">The riders still aboard hop off on the way.</p>' : ''),
    [{ t: 'Drive again', go: function () { liftClose(); liftStart(); } }, { t: 'Done', go: function () { liftClose(); } }]);
}
function liftClose() {
  var L = DRV.L; if (L) { L.wait.forEach(function (w) { v51Drop(w.P); scene.remove(w.ring); }); } var D = DRV.drops; if (D) for (var k in D) { D[k].ring.visible = false; D[k].tag.visible = false; }
  var T = DRV.truck, h = liftHome(); DRV.L = null; var r = h ? rightOf(h.h) : { x: 0, z: 0 }; drvEnd(h ? { x: h.x + r.x * 2.6, z: h.z + r.z * 2.6, face: h.h } : null); if (T && h) { truckClear(T); truckPlace(T, h.x, h.z, h.h); if (save.v52) { save.v52.park = { area: 'hilo', x: h.x, z: h.z, h: h.h }; persist(); } }
}

/* ---- the parked trucks, the Road Inspector, and their prompts ---- */
function v51Parked(dt) {
  var A = areaAt(px).id;
  var F = (save.v52 && save.v52.truck) ? null : DRV.trucks.faith || (rideReady() ? v51Truck('faith') : null);
  if (F && !(DRV.on && DRV.truck === F) && !DRV.leave && !F.held) {
    if (rideReady() && A === 'puna') { if (!F.parked) { var P = ridePaths(), a = pathPt(P.puna, 0); truckClear(F); truckSeat(F, 'drv', 0, FAITH_LOOK); truckPlace(F, a.x, a.z, pathHead(P.puna, 0)); F.parked = true; } }
    else if (F.parked) { F.g.visible = false; F.parked = false; }
  }
  if (DRV.leave) {   // Faith waves and drives off along Keawe St
    var Lv = DRV.leave, T = Lv.T; if (cs) return; Lv.t += dt; var f = fwdOf(T.h), sp = Math.min(9, Lv.t * 3); T.x += f.x * sp * dt; T.z += f.z * sp * dt; T.g.position.set(T.x, groundY(T.x, T.z), T.z);
    if (Lv.t > 6) { T.g.visible = false; truckClear(T); DRV.leave = null; }
  }
  if (save.khpaId && A === 'hilo' && !(DRV.on && DRV.mode === 'test')) {
    var TT = v51Truck('test'); if (!TT.parked) { var p = testStartPt(); truckPlace(TT, p.x, p.z, p.h); TT.parked = true; }
    if (!DRV.insp) { var p2 = testStartPt(); DRV.insp = v51People({ name: RT51.inspector || 'Road Inspector', shirt: '#f2f0ea', pants: '#1f3557', hair: '#2a2220', head: 'cap' }, 1, -1, p2.x - 3.4, p2.z + 3.2, Math.PI / 2 + 0.6, RT51.inspector || 'Road Inspector'); DRV.insp.waveR = 0; }
  }
}
FRAME_HOOKS.push(function (dt) { if (!started) return; v51Parked(Math.min(dt, 0.1)); if (!DRV.on) v51RigTick(dt); });
var _v30Consider51 = v30Consider; v30Consider = function (A, consider) {
  _v30Consider51(A, consider); if (DRV.on) return;
  if (A.id === 'hilo' && save.khpaId && DRV.insp) {
    var I = DRV.insp, S = (V28.services || {}).op || { price: 15 };
    if (!save.svc.op) consider('roadTest', DRV.insp, I.x, I.z, 3.2, 0.4, save.v51.passed ? 'Hold F to pay ' + opFeeText() + ' for your Motor Vehicle Operator\'s Certificate (road test passed)' : 'Hold F: road test with the Road Inspector (Motor Vehicle Operator\'s Certificate)');
    else consider('roadTestTalk', DRV.insp, I.x, I.z, 3.2, 0.3, licValid('op') ? 'Talk with the Road Inspector' : 'Road Inspector: your certificate has lapsed (renew at the counter)');
  }
  if (A.id === 'hilo' && liftOpen() && DRV.trucks.faith && DRV.trucks.faith.parked && DRV.trucks.faith.area === 'hilo') {
    var LT = DRV.trucks.faith; consider('kokuaLift', LT, LT.x, LT.z, 4.2, 0.4, !licHeld('op') ? 'Kōkua Lift: pass the road test at the KHPA Office first' : !licValid('op') ? 'Kōkua Lift: renew your operator\'s certificate at the KHPA Office' : 'Hold F to drive the Kōkua Lift (pick up helpers for the kauhale)');
  }
};
var _v30Act51 = v30Act; v30Act = function (t) {
  if (t.type === 'road' && rideReady() && !t.locked) { rideStart(); return true; }
  if (t.type === 'roadTest') { if (save.v51.passed && !save.svc.op) testPay(); else testStart(); return true; }
  if (t.type === 'roadTestTalk') { toast(licValid('op') ? 'Road Inspector: "Drive with aloha. Signal, stop, and watch for people in the crosswalk."' : 'Road Inspector: "Your certificate lapsed. Renew it at the counter inside."'); return true; }
  if (t.type === 'kokuaLift') { liftStart(); return true; }
  return _v30Act51(t);
};
ACT_VERB.roadTest = 'Drive'; ACT_VERB.roadTestTalk = 'Talk'; ACT_VERB.kokuaLift = 'Drive';
var _blocked51 = blocked; blocked = function () { return DRV.on || _blocked51(); };
var _missions51 = missions; missions = function () {
  var out = _missions51();
  if (save.khpaId && !save.svc.op) out.push({ text: save.v51.passed ? 'Road test passed: pay ' + opFeeText() + ' for your Motor Vehicle Operator\'s Certificate (Road Inspector, Keawe St, Hilo)' : 'Road test with the Road Inspector on Keawe St, Hilo: earn your Motor Vehicle Operator\'s Certificate', done: false });
  if (liftOpen()) out.push({ text: 'Kōkua Lift (the kauhale, Hilo): bring helpers to the kauhale' + (save.v51.lift.runs ? ' · best ' + save.v51.lift.best + ' groups' : ''), done: false });
  return out;
};
DEBUG_EXTRA.push({ DRV: DRV, V51: V51, rideStart: rideStart, rideSkip: rideSkip, rideAction: rideAction, rideReady: rideReady, ridePaths: ridePaths, testStart: testStart, testPark: testPark, testFinish: testFinish, testCourse: testCourse,
  liftStart: liftStart, liftFinish: liftFinish, liftClose: liftClose, liftDrops: liftDrops, drvTick: drvTick, drvChoose: drvChoose, drvSignal: drvSignal, drvAction: drvAction, drvKey: drvKey, drvPause: drvPause,
  drvCardBtn: function (i) { var b = $('drv-card-btns') && $('drv-card-btns').querySelectorAll('button')[i | 0]; if (b) b.click(); return !!b; }, zKam: zKam, zKeawe: zKeawe, licValid: licValid, liftSpawn: liftSpawn,
  drvFoot: drvFoot, truckSpot: truckSpot, testStartPt: testStartPt, liftHome: liftHome, liftSpots: liftSpots, walkable: walkable, onRoad: onRoad, groundY: groundY, pathPt: pathPt, pathHead: pathHead, v51Parked: v51Parked, cols51: function () { return colliders; },
  blockedNow: function () { return blocked(); }, touch51: touch, act51: function (t) { act(t); }, targets51: function () { var out = []; v30Consider(areaAt(px), function (type, obj, x, z, r, pr, text) { out.push({ type: type, text: text, x: x, z: z }); }); return out; } });
