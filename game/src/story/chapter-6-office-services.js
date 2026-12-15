/* ============================== v2.9 CHAPTER 6 · KAʻAAHI KAU LEWA ============================== */
// After Chapter 5 Aunty Clarke tells you the plan: the four homesteads pool their savings for an electric monorail, but the land comes
// first. Every region gets a nursery table and bare spots for its own native plant (ʻōhiʻa in Puna, māmaki in Hilo, koa in Honokaʻa,
// hāpuʻu in Volcano, ʻaʻaliʻi at Ka Lae). When a homestead region's spots are planted, that homestead pays its share into the fund;
// with all four shares in, the Kaʻaahi Kau Lewa opens: an elevated electric train with a station in every region. Rides are free.
var V9 = (STORY && STORY.v29) || { regions: [], lines: {} }, R9 = [], RAIL = { on: false, phase: '', t: 0 }, carryKind = null;
function v29Norm() { var v = save.v29; if (!v || typeof v !== 'object') v = save.v29 = {}; v.open = !!v.open; v.built = !!v.built; v.fund = v.fund | 0; v.rides = v.rides | 0; ['p', 'paid', 'at'].forEach(function (k) { if (!v[k] || typeof v[k] !== 'object') v[k] = {}; }); }
v29Norm();
function ch6Open() { return !!(save.v26 && save.v26.done); }   // Chapter 6 follows Chapter 5
function v29Goal() { return (V9.share || 100) * V9.regions.filter(function (r) { return r.homestead; }).length; }
function v29Fill(t, o) { t = String(t || ''); Object.keys(o).forEach(function (k) { t = t.split('{' + k + '}').join(o[k]); }); return t; }
function toW9(S, lx, lz) { var c = Math.cos(S.rot), sn = Math.sin(S.rot); return { x: S.x + lx * c + lz * sn, z: S.z - lx * sn + lz * c }; }   // a station group's local x/z to the world
function plantModel(kind) {   // a young native plant, about 2 m when grown
  var g = new THREE.Group(), leaf = 0x3f7a3a;
  function sph(r, c, x, y, z, sx, sy, sz) { var m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat(c)); m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz); g.add(m); return m; }
  function trunk(h, c) { var t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, h, 6), mat(c || 0x5b4028)); t.position.y = h / 2; g.add(t); }
  if (kind === 'ohia') { trunk(2, 0x6b4a32); sph(0.9, leaf, 0, 2.3, 0, 1.2, 0.8, 1.2); for (var i = 0; i < 7; i++) sph(0.17, 0xd2232a, Math.cos(i * 0.9) * 0.85, 2.5 + (i % 2) * 0.3, Math.sin(i * 0.9) * 0.85); }
  else if (kind === 'mamaki') { trunk(0.6); sph(0.7, 0x5c9a4a, 0, 1, 0); sph(0.55, 0x6aa957, 0.45, 1.4, 0.2); sph(0.5, 0x4f8a40, -0.4, 1.3, -0.2); }
  else if (kind === 'koa') { trunk(2.4, 0x7a5a3a); sph(1.1, 0x4f7a3a, 0, 2.7, 0, 1.4, 0.55, 1.2); sph(0.7, 0x56824a, 0.6, 2.4, 0.3, 1.2, 0.5, 1); }
  else if (kind === 'hapuu') { var t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.3, 7), mat(0x5a3e26)); t2.position.y = 0.65; g.add(t2);
    for (var f = 0; f < 8; f++) { var fr = box(0.45, 0.05, 2.2, 0x3f8a3a); fr.position.set(0, 1.35, 0); fr.rotation.set(0.55, f * 0.785, 0); fr.translateZ(1); g.add(fr); } }
  else { sph(0.6, 0x6a8a3a, 0, 0.6, 0, 1.2, 0.9, 1.2); sph(0.45, 0x758f3f, 0.4, 0.8, 0.2); for (var j = 0; j < 6; j++) sph(0.1, 0xb3262b, Math.cos(j) * 0.6, 0.9 + (j % 2) * 0.2, Math.sin(j) * 0.6); }   // ʻaʻaliʻi with its red seed capsules
  return g;
}
function v29Spots(r, A, cx, cz, n, extra) {   // n bare spots in open ground around (cx, cz), off roads, away from busy things and each other
  var B = khBusy({ area: r.id, host: '' }, A).concat(extra || []), out = [];
  for (var rad = 46; rad <= 190 && out.length < n; rad += 8) for (var a = rad * 0.37; a < rad * 0.37 + 6.283 && out.length < n; a += 0.35) {
    var x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad, ok = areaAt(x) === A && walkable(x, z) && groundY(x, z) > 1.5 && !onRoad(x, z, 4);
    for (var b = 0; b < B.length && ok; b++) if (Math.hypot(x - B[b][0], z - B[b][1]) - B[b][2] < 7) ok = false;
    for (var k = 0; k < out.length && ok; k++) if (Math.hypot(x - out[k].x, z - out[k].z) < 18) ok = false;
    if (ok) out.push({ x: x, z: z });
  }
  return out;
}
(function buildChapter6() {
  var used = [];
  V9.regions.forEach(function (r, ri) {
    var A = AREAS[r.id]; if (!A) return;
    var K = r.homestead ? KH6.filter(function (k) { return k.C.id === r.homestead; })[0] : null, home = K ? K.site : r.stationOnly ? PLACES[r.anchor] : PLACES.kalSchool || PLACES[r.anchor];
    if (!home) return;
    var R = { r: r, A: A, spots: [], nursery: null, st: null, home: home };
    if (r.stationOnly) { R9.push(R); return; }   // v3.1 Kona: a station only (no seedlings there)
    // the nursery table by the longhouse (or the Ka Lae Hale Kula)
    var nq = K ? at(home, -16, 32) : at(home, 12, 12), ng = findGround(nq.x, nq.z, function (x, z) { return walkable(x, z) && !onRoad(x, z, 2) && !blockedAt(x, z); });
    var nx = ng[0], nz = ng[1], ny = groundY(nx, nz), tb = new THREE.Group(); tb.position.set(nx, ny, nz); tb.rotation.y = home.face || 0;
    var top = box(2.6, 0.12, 1.2, 0x8a6a45); top.position.y = 0.9; tb.add(top);
    [[-1.15, -0.5], [1.15, -0.5], [-1.15, 0.5], [1.15, 0.5]].forEach(function (q) { var lg = box(0.1, 0.9, 0.1, 0x6b4a2b); lg.position.set(q[0], 0.45, q[1]); tb.add(lg); });
    for (var i = 0; i < 6; i++) { var pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.26, 7), mat(0x8a4a24)); pot.position.set(-1 + (i % 3) * 1, 1.09, i < 3 ? -0.3 : 0.3); tb.add(pot); var sp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), mat(0x4f9a4a)); sp.position.set(pot.position.x, 1.32, pot.position.z); tb.add(sp); }
    var nl = label('Native seedlings · ' + r.plant, 13); nl.position.y = 2.4; tb.add(nl); tb.visible = false; scene.add(tb); colliders.push({ x: nx, z: nz, face: home.face || 0, hw: 1.3, hd: 0.6, r: 1.6 });
    R.nursery = { x: nx, z: nz, g: tb, R: R }; addPlace('n9_' + r.id, r.id, nx - A.ox, nz, home.face || 0); used.push([nx, nz, 4]);
    // the bare spots
    v29Spots(r, A, home.x, home.z, V9.spots || 3, used).forEach(function (q, k) {
      var y = groundY(q.x, q.z) + 0.12, id = 's9_' + r.id + '_' + k, grp = new THREE.Group(); grp.position.set(q.x, y, q.z);
      var disk = new THREE.Mesh(new THREE.CircleGeometry(3.4, 18).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6b5a48 })); grp.add(disk);
      var ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 3.85, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd4af37 })); ring.position.y = 0.04; grp.add(ring);
      var pl = plantModel(r.kind); pl.visible = false; grp.add(pl); grp.visible = false; scene.add(grp);
      var S = { id: id, x: q.x, z: q.z, g: grp, plant: pl, ring: ring, planted: false, R: R }; R.spots.push(S); addPlace(id, r.id, q.x - A.ox, q.z, 0); used.push([q.x, q.z, 6]);
      if ((save.v29.p[r.id] || []).indexOf(id) >= 0) { S.planted = true; pl.visible = true; ring.visible = false; }
    });
    R9.push(R);
  });
  // the stations and the track: a straight elevated beam through each station, pylons every 20 m, the platform on one side
  R9.forEach(function (R) {
    var r = R.r, A = R.A, an = PLACES[r.anchor] || R.home, B = khBusy({ area: r.id, host: '' }, A).concat(used), best = null;
    for (var rad = 40; rad <= 260 && !best; rad += 12) for (var a = 0; a < 6.283 && !best; a += 0.3) {
      var x = an.x + Math.cos(a) * rad, z = an.z + Math.sin(a) * rad, m = 1e9; if (areaAt(x) !== A) continue;
      for (var b = 0; b < B.length; b++) m = Math.min(m, Math.hypot(x - B[b][0], z - B[b][1]) - B[b][2]);
      if (m >= 14 && khRoomy(A, x, z, 14, 7, 4)) best = [x, z];
    }
    if (!best) { var fg = findGround(an.x + 30, an.z + 30, function (x, z) { return khRoomy(A, x, z, 10, 5, 5); }); best = [fg[0], fg[1]]; }
    var L = 160, rot = 0, bestN = -1;
    for (var k = 0; k < 16; k++) {   // the direction with the most pylon spots on clear ground
      var th = k * Math.PI / 16, dx = Math.sin(th), dz = Math.cos(th), nOk = 0;
      for (var s0 = -L; s0 <= L; s0 += 20) { var qx = best[0] + dx * s0, qz = best[1] + dz * s0; if (areaAt(qx) === A && !blockedAt(qx, qz) && !onRoad(qx, qz, 1)) nOk++; }
      if (nOk > bestN) { bestN = nOk; rot = th; }
    }
    var S = { R: R, x: best[0], z: best[1], rot: rot, L: L, y0: groundY(best[0], best[1]), tops: [], g: new THREE.Group(), beam: new THREE.Group(), train: null, amb: { s: 0, phase: 'dwell', t: 2, dir: 1 } };
    S.g.position.set(S.x, 0, S.z); S.g.rotation.y = rot; scene.add(S.g); S.g.add(S.beam);
    for (var s1 = -L; s1 <= L; s1 += 20) { var w = toW9(S, 0, s1), gy = Math.max(0.5, groundY(w.x, w.z)); S.tops.push({ s: s1, gy: gy, y: Math.abs(s1) <= 20 ? S.y0 + 7 : gy + 7 }); }
    for (var sm = 1; sm < S.tops.length - 1; sm++) if (Math.abs(S.tops[sm].s) > 20) S.tops[sm].y = (S.tops[sm - 1].y + S.tops[sm].y * 2 + S.tops[sm + 1].y) / 4;   // smooth the hills
    var pyM = mat(0xd9d4c8), bmM = mat(0xe8e4da);
    S.tops.forEach(function (T, i) {
      if (T.gy > 0.6) { var py = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, T.y - T.gy, 8), pyM); py.position.set(0, T.gy + (T.y - T.gy) / 2 - 0.9, T.s); S.g.add(py); }
      var N = S.tops[i + 1]; if (!N) return; var seg = new THREE.Mesh(new THREE.BoxGeometry(1, 0.9, Math.hypot(20, N.y - T.y) + 0.05), bmM);
      seg.position.set(0, (T.y + N.y) / 2 - 0.45, (T.s + N.s) / 2); seg.rotation.x = -Math.atan2(N.y - T.y, 20); S.beam.add(seg);
    });
    var deckY = S.y0 + 7.3, deck = box(4.2, 0.4, 26, 0xc9c2b2); deck.position.set(3.4, deckY - 0.2, 0); S.g.add(deck);
    [[-11], [0], [11]].forEach(function (q) { var post = box(0.5, deckY - S.y0, 0.5, 0xd9d4c8); post.position.set(4.6, S.y0 + (deckY - S.y0) / 2, q[0]); S.g.add(post); });
    var roofP = box(4.6, 0.25, 22, 0x1fb5a8); roofP.position.set(3.6, deckY + 3.3, 0); S.g.add(roofP);
    [-9, 9].forEach(function (zz) { var cp = box(0.25, 3.3, 0.25, 0xd4af37); cp.position.set(5.4, deckY + 1.65, zz); S.g.add(cp); });
    var ramp = box(2.2, 0.3, Math.hypot(14, deckY - S.y0), 0xb0a894); ramp.position.set(4.6, S.y0 + (deckY - S.y0) / 2, 13 + 7); ramp.rotation.x = Math.atan2(deckY - S.y0, 14); S.g.add(ramp);
    var sl = label('Kaʻaahi Kau Lewa · ' + r.name, 24); sl.position.set(3.6, deckY + 5, 0); S.g.add(sl);
    // the train: three white cars with a teal and gold stripe, straddling the beam
    var tr = new THREE.Group();
    [-7.4, 0, 7.4].forEach(function (cz, ci) {
      var body = box(2.6, 2.3, 7, 0xf4f1e8); body.position.set(0, 1.55, cz); tr.add(body);
      var skirt = box(1.5, 0.9, 6.8, 0x50565e); skirt.position.set(0, 0.1, cz); tr.add(skirt);
      var win = box(2.64, 0.62, 6.1, 0x1b2b44); win.position.set(0, 1.95, cz); tr.add(win);
      var st1 = box(2.66, 0.2, 7, 0x1fb5a8); st1.position.set(0, 1.2, cz); tr.add(st1);
      var st2 = box(2.66, 0.08, 7, 0xd4af37); st2.position.set(0, 1.0, cz); tr.add(st2);
      if (ci !== 1) { var nose = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat(0xf4f1e8)); nose.scale.set(1.3, 1.15, 1.6); nose.position.set(0, 1.5, cz + (ci === 2 ? 3.5 : -3.5)); tr.add(nose); }
    });
    S.g.add(tr); S.train = tr;
    S.exit = toW9(S, 4.6, 29); var ex = findGround(S.exit.x, S.exit.z, function (x, z) { return walkable(x, z) && !blockedAt(x, z); }); S.exit = { x: ex[0], z: ex[1], face: rot + Math.PI };
    addPlace('rail_' + r.id, r.id, S.x - A.ox, S.z, rot); PLACES['rail_' + r.id].y0 = S.y0; PLACES['rail_' + r.id].door = S.exit;
    R.st = S;
  });
})();
function topAt(S, s) { var T = S.tops, i = Math.max(0, Math.min(T.length - 2, Math.floor((s + S.L) / 20))), a = T[i], b = T[i + 1], f = clamp((s - a.s) / 20, 0, 1); return { y: a.y + (b.y - a.y) * f, slope: (b.y - a.y) / 20 }; }
function placeTrain(S, s) { var t = topAt(S, s); S.train.position.set(0, t.y, s); S.train.rotation.x = -Math.atan(t.slope); }
function v29Visuals() {
  var v = save.v29, key = (v.open ? 1 : 0) + ':' + (v.built ? 1 : 0); if (v29Visuals.key === key) return; v29Visuals.key = key;
  R9.forEach(function (R) { if (R.nursery) R.nursery.g.visible = v.open; R.spots.forEach(function (S) { S.g.visible = v.open; }); if (R.st) { R.st.g.visible = R.r.stationOnly ? v.built : v.open || v.built; R.st.beam.visible = v.built; R.st.train.visible = v.built; if (v.built) placeTrain(R.st, 0); } });
}
function spotGrow(S) { var t0 = save.v29.at[S.id]; if (t0 == null) return 1; return clamp(0.35 + 0.65 * ((save.day + save.tod / 24) - t0) / 1.5, 0.35, 1); }
function v29Tick(dt) {
  v29Visuals(); var A = areaAt(px).id;
  R9.forEach(function (R) {
    if (R.r.id !== A) return; R.spots.forEach(function (S) { if (S.planted) { var g = spotGrow(S); S.plant.scale.set(g, g, g); } });
    var S = R.st; if (!S || !save.v29.built || (RAIL.on && (RAIL.S === S))) return;
    var m = S.amb; m.t -= dt;   // the train shuttles: dwell at the station, out to one end, back, out to the other end, back
    if (m.phase === 'dwell') { if (m.t <= 0) { m.phase = 'go'; m.from = m.s; m.to = m.s === 0 ? m.dir * (S.L - 8) : 0; if (m.s !== 0) m.dir = -m.dir; m.t = 0; m.T = Math.abs(m.to - m.from) / ((V9.speed || 30) * 0.6); } }
    else { m.t += dt * 2; var u = clamp(m.t / m.T, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; m.s = m.from + (m.to - m.from) * e; if (u >= 1) { m.s = m.to; m.phase = 'dwell'; m.t = m.s === 0 ? 7 : 2.5; } }
    placeTrain(S, m.s);
  });
}
function regionOf(id) { return R9.filter(function (R) { return R.r.id === id; })[0]; }
function regionDone(R) { return R.spots.length > 0 && R.spots.every(function (S) { return S.planted; }); }
function v29Plant(S) {
  var R = S.R, r = R.r, v = save.v29; if (S.planted || carry <= 0 || carryKind !== r.id) return;
  S.planted = true; S.plant.visible = true; S.ring.visible = false; carry--; if (carry <= 0) carryKind = null; save.v30.cr = carryKind && carry > 0 ? [carryKind, carry] : null;
  (v.p[r.id] = v.p[r.id] || []).push(S.id); v.at[S.id] = save.day + save.tod / 24; if (save.planted.indexOf(S.id) < 0) save.planted.push(S.id);
  save.coins += V9.plantKC || 10; save.trust = clamp(save.trust + 1, 0, 100); toast('Planted a ' + r.plant + ' seedling · +' + (V9.plantKC || 10) + ' KC');
  if (regionDone(R)) {
    save.coins += V9.regionKC || 25; setTimeout(function () { toast(v29Fill(V9.lines.region, { plant: r.plant, name: r.name, kc: V9.regionKC || 25 })); }, 1600);
    if (r.homestead && !v.paid[r.id]) { var K9 = khById(r.homestead); if (!(K9 && v30Share(K9, 3400))) { var H9 = save.v30.h[r.homestead]; setTimeout(function () { toast(v29Fill(V9.lines.shareWait, { name: r.name, kc: V9.share || 100, have: Math.floor(H9 ? H9.fund : 0) })); }, 3400); } }   // v3.0: the share comes from the market
    if (R9.filter(function (R) { return !R.r.stationOnly; }).every(regionDone)) crewBadge('planter');   // v3.1: Kona is a station only
    if (!v.built && v.fund >= v29Goal()) setTimeout(v29Built, 5200);
  }
  persist(); refreshHUD();
}
function v29Built() {
  var v = save.v29; if (v.built) return; v.built = true; save.coins += V9.finalKC || 150; crewBadge('kaaahi'); persist(); v29Visuals(); refreshHUD();
  var R = regionOf(areaAt(px).id) || R9[1] || R9[0], S = R && R.st; if (S) { S.amb = { s: -(S.L - 10), phase: 'go', from: -(S.L - 10), to: 0, t: 0, T: 6, dir: 1 }; }
  var id = S ? 'rail_' + R.r.id : null, shots = [];
  if (id) shots.push({ cam: { at: id, from: [26, 16, -40], to: [20, 12, -14], look: [0, 8, 0], dur: 5 }, title: V9.rail.name, sub: V9.rail.sub, wait: 4.6 });
  (V9.lines.built || []).forEach(function (l) { shots.push({ who: l.who, text: l.text }); });
  playShots(shots, function () { toast(V9.chapter + ' complete! +' + (V9.finalKC || 150) + ' KC · ride free from any station'); }, null, 'railOpen');
}
function v29Meet() { save.v29.open = true; persist(); v29Visuals(); playShots((V9.lines.open || []).map(function (l) { return { who: l.who, text: l.text }; }), function () { setStep(save.story.step); refreshHUD(); }, 'clarkePuna', 'ch6Open'); }
function v29Consider(A, consider) {
  if (!save.v29.open && !save.v29.built) return; var R = regionOf(A.id); if (!R) return; var r = R.r, L9 = V9.lines;
  if (save.v29.open && R.nursery && !(carryKind === r.id && carry >= carryMax())) { var ns9 = nurseryStock(r.id); consider('n9', R.nursery, R.nursery.x, R.nursery.z, 4.5, 0.6, ns9 > 0 ? v29Fill(L9.nursery, { plant: r.plant }) + ' (' + ns9 + ' ready)' : nurseryWait(R), ns9 <= 0); }   // v3.0: the nursery grows them
  var other = carry > 0 && carryKind && carryKind !== r.id ? regionOf(carryKind) : null;
  if (save.v29.open) R.spots.forEach(function (S) { if (!S.planted) consider('s9', S, S.x, S.z, 5, 1.0, carry > 0 && carryKind === r.id ? v29Fill(L9.spot, { plant: r.plant }) : other ? 'You have ' + other.r.plant + ' seedlings for ' + other.r.name + '. This spot needs ' + r.plant + ' from the ' + r.name + ' nursery table' : v29Fill(L9.empty, { plant: r.plant }), !(carry > 0 && carryKind === r.id)); });
  var S9 = R.st; if (S9 && (!r.stationOnly || save.v29.built)) consider('rail', S9, S9.exit.x, S9.exit.z, 6, 0.4, save.v29.built ? 'Hold F to ride the ' + V9.rail.name + ' (free)' : V9.rail.name + ' · ' + r.name + ' station: the homesteads\' fund is ' + save.v29.fund + '/' + v29Goal() + ' KC', !save.v29.built);
}
function v29Act(t) {
  if (t.type === 'n9') {   // v3.0: seedlings come from the nursery's stock
    var R = t.obj.R, id = R.r.id, n9 = save.v30.n[id]; if (!n9 || n9.s <= 0) return true;
    if (carry > 0 && carryKind && carryKind !== id) { var RO = regionOf(carryKind); if (RO && save.v30.n[carryKind]) { save.v30.n[carryKind].s += carry; toast('Your ' + carry + ' ' + RO.r.plant + ' seedlings go back to the ' + RO.r.name + ' nursery'); } carry = 0; }
    if (carryKind !== id) carry = 0;
    var take = Math.min(carryMax() - carry, n9.s); carry += take; carryKind = id; n9.s -= take; save.v30.cr = [id, carry]; persist();
    toast(R.r.plant + ' seedlings: ' + carry + ' to plant' + (n9.s ? ' · ' + n9.s + ' left in the nursery' : ' · the nursery is growing more')); return true; }
  if (t.type === 's9') { v29Plant(t.obj); return true; }
  if (t.type === 'rail') { if (save.v29.built) { v29cur = t.obj; openMenu('rail'); } return true; }
  return false;
}
var v29cur = null;
function v29RailMenu(list) {
  if (menuKind !== 'rail') return false; var from = v29cur;
  $('menu-layer').textContent = V9.rail.name + ' · ' + (from ? from.R.r.name : '') + ' station'; $('menu-h').textContent = 'Where to?'; $('menu-sub').textContent = V9.rail.sub;
  $('menu-foot').textContent = 'Free: the four homesteads paid for it. Electric (uila) and elevated (kau lewa).';
  R9.forEach(function (R) { if (!R.st || R.st === from) return; list.appendChild(menuRow('Ride to ' + R.r.name, R.r.stationOnly ? R.r.name + ' station · kayaking, sailing, go-karts and fishing' : R.r.name + ' station · ' + R.r.plant + ' country', '', 'Ride', false, function () { closeOverlay('menu'); menuKind = null; railRide(from, R.st); }, 'data-rail', R.r.id)); });
  return true;
}
// a ride: the train leaves the station and zips to the end of the line, a quick fade, then it glides into the other station
function railRide(from, to) {
  if (!from || !to || RAIL.on) return; RAIL = { on: true, phase: 'depart', t: 0, S: from, to: to, T: 4.6 }; save.v29.rides++;
  player.visible = false; if (rooster && rooster.g) rooster.g.visible = false; keys = {}; prog = 0; holdObj = null; placeTrain(from, 0); railHum(0.4);
}
function railHum(dur) { var a = window.__gameAudio && window.__gameAudio(); if (!a || a.state !== 'running') return; try { var o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime; o.type = 'sawtooth'; o.frequency.setValueAtTime(90, t0); o.frequency.exponentialRampToValueAtTime(420, t0 + dur * 6); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.03, t0 + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 6 + 0.3); o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur * 6 + 0.4); } catch (e) {} }
function railCam(S, s) {
  var t = topAt(S, s), w = toW9(S, 0, s), d = { x: Math.sin(S.rot), z: Math.cos(S.rot) }, back = RAIL.phase === 'depart' ? 1 : 1, sx = Math.cos(S.rot), sz = -Math.sin(S.rot);
  setCam(w.x - d.x * 18 * back + sx * 7, t.y + 7, w.z - d.z * 18 * back + sz * 7, w.x + d.x * 10, t.y + 1.5, w.z + d.z * 10);
}
function railTick(dt) {
  var R = RAIL; R.t += dt; var S = R.S, u = clamp(R.t / R.T, 0, 1);
  if (R.phase === 'depart') { var s = (S.L - 6) * u * u; placeTrain(S, s); railCam(S, s); if (u > 0.82) $('rail-fade').classList.add('on');
    if (u >= 1) { R.phase = 'switch'; R.t = 0; S.amb = { s: 0, phase: 'dwell', t: 3, dir: 1 }; placeTrain(S, 0); teleport(R.to.exit); R.S = R.to; } return; }
  if (R.phase === 'switch') { placeTrain(R.S, -(R.S.L - 6)); railCam(R.S, -(R.S.L - 6)); if (R.t > 0.35) { R.phase = 'arrive'; R.t = 0; $('rail-fade').classList.remove('on'); } return; }
  if (R.phase === 'arrive') { var s2 = -(R.S.L - 6) * (1 - u) * (1 - u); placeTrain(R.S, s2); railCam(R.S, s2);
    if (u >= 1) { R.on = false; R.S.amb = { s: 0, phase: 'dwell', t: 6, dir: 1 }; player.visible = true; if (rooster && rooster.g) rooster.g.visible = true; toast(V9.rail.name + ': ' + R.S.R.r.name + ' station'); persist(); refreshHUD(); } }
}
function ch6Objective() {
  if (!ch6Open()) return null; var v = save.v29, ch = V9.chapter, A = areaAt(px).id;
  if (!v.open) return { id: 'ch6meet', ch: ch, toast: 'Chapter 6', text: 'Talk to Aunty Clarke at the Puna kauhale: the homesteads have a plan for their savings', target: A === 'puna' ? 'clarkePuna' : null };
  var prog9 = R9.filter(function (R) { return R.r.homestead; }).map(function (R) { var h = save.v30.h[R.r.id]; return R.r.name + ' ' + R.spots.filter(function (S) { return S.planted; }).length + '/' + R.spots.length + (v.paid[R.r.id] ? ' ✓' : ' · ' + Math.floor(h ? h.fund : 0) + ' KC'); }).join(' · ');
  if (!v.built) {   // v3.0: seedlings from each nursery, and the share from the market
    var R = regionOf(A), tgt = null;
    if (R && R.r.homestead && !v.paid[R.r.id]) {
      if (!regionDone(R)) { if (carry > 0 && carryKind === R.r.id) { var nx = R.spots.filter(function (S) { return !S.planted; }).sort(function (a, b) { return dist(px, pz, a.x, a.z) - dist(px, pz, b.x, b.z); })[0]; tgt = nx ? nx.id : null; } else if (nurseryStock(R.r.id) > 0) tgt = 'n9_' + R.r.id; }
      if (!tgt) tgt = v30Next(R.r.homestead);
    }
    return { id: 'ch6plant', ch: ch, toast: 'New objective', text: 'Plant native seedlings from each nursery and grow food for the market: a homestead pays its ' + (V9.share || 100) + ' KC share once its seedlings are in (' + prog9 + ')', target: tgt }; }
  var kl = regionOf('kalae'), more = kl && !regionDone(kl) ? ' Ka Lae still needs its ʻaʻaliʻi.' : '';
  var KK = khById('kona');   // v3.1: Kona and its kauhale
  if (KK && !(save.kona && save.kona.visited)) return { id: 'konaGo', ch: 'Kona', toast: 'New objective', text: 'Ride the ' + V9.rail.name + ' to Kona: kayaking, sailing, go-karts, fishing, and a new kauhale', target: null };
  if (KK && !khState('kona').lesson) { var ks = khStep(KK, A); return { id: 'konaKh', ch: 'Kona', toast: 'New objective', text: 'Kona kauhale · ' + ks.text, target: ks.target }; }
  return { id: 'ch6done', ch: ch, text: ch + ' complete: the monorail runs up and down the island. Ride it free from any station.' + more, target: null };
}
function v29Missions(out) {
  if (!ch6Open()) return; var v = save.v29;
  out.push({ text: V9.rail.name + ': fund ' + v.fund + '/' + v29Goal() + ' KC · native seedlings ' + R9.filter(function (R) { return !R.r.stationOnly; }).map(function (R) { return R.r.name + ' ' + R.spots.filter(function (S) { return S.planted; }).length + '/' + R.spots.length + (save.v29.open ? ' (' + nurseryStock(R.r.id) + ' in the nursery)' : ''); }).join(' · '), done: v.built && R9.every(regionDone) });
}
function v29Zone(x, z) { var A = areaAt(x).id, R = regionOf(A); if (!R || !R.st || !(save.v29.open || save.v29.built) || (R.r.stationOnly && !save.v29.built)) return null; return dist(x, z, R.st.x, R.st.z) < 26 ? AREAS[A].name + ' · ' + V9.rail.name + ' station' : null; }

/* ============================== v2.8 KHPA OFFICE SERVICES & THE TREASURY WINDOW ============================== */
// After Chapter 2 the KHPA Office counter on Keawe St offers Registration & Licensing: the identification certificate (your bus
// pass), a motor vehicle operator's certificate and a vehicle registration (together they put a motor on your mower), a vessel
// registration (Uncle Kalani's canoe: reef dives pay more), vital records (the moa registry: more gym XP), business registration,
// the KHPA Wallet in your Bag, and the Treasury window, where Kanaka Coin buys silver coins (a few a day). All game services.
var V28 = (STORY && STORY.v28) || { services: {}, exchange: { kc: 30, perDay: 3 }, bizKC: 25 };
function svcNorm() { if (!save.svc || typeof save.svc !== 'object') save.svc = {}; if (!save.svc.days || typeof save.svc.days !== 'object') save.svc.days = {}; ['seen', 'op', 'veh', 'ves', 'moaReg', 'wallet'].forEach(function (k) { save.svc[k] = !!save.svc[k]; }); save.svc.exDay = save.svc.exDay == null ? -1 : save.svc.exDay | 0; save.svc.exN = save.svc.exN | 0; }
svcNorm();
function ch2Past() { var st = save.story; return !!(st.ch2Done || st.ch3Done || st.kupunaAsk || (save.ch4 && save.ch4.met) || (save.v25 && save.v25.sustain)); }   // saves from before the flag count too
if (!save.story.ch2Done && ch2Past()) save.story.ch2Done = true;
function officeDoorText() { return 'Hold F to go into the KHPA Office' + (save.story.step === 5 ? ' (your KHPA ID)' : ch2Past() ? ': Registration & Licensing, the Minister, the Attorney General' : ''); }   // v3.4
function officeDoorTextOld() { return save.story.step === 5 ? 'Hold F to visit the KHPA Office' : ch2Past() ? 'Hold F for the KHPA Office: Registration & Licensing, certificates, the Treasury window' : (save.ch4.mower || (save.silver | 0) > 0) ? 'Hold F for the KHPA Office: Registration & Licensing' : 'Hold F to visit the KHPA Office'; }
function motorMower() { return !!(save.svc && save.svc.op && save.svc.veh && save.ch4.mower); }
function svcBuy(id) {
  var S = (V28.services || {})[id]; if (!S || save.svc[id]) return; var price = S.silver ? 0 : S.price | 0;
  if (S.silver) {   // v5.2: paid in silver (the operator's certificate: the kupuna's second coin, or credit from an old save)
    if (save.v52 && save.v52.opCredit && id === 'op') save.v52.opCredit = false;
    else if ((save.silver | 0) < S.silver) { toast(S.name + ': ' + S.silver + ' silver coin' + (S.silver > 1 ? 's' : '') + ' (the Treasury window trades Kanaka Coin for silver)'); return; }
    else save.silver = (save.silver | 0) - S.silver;
  } else if (save.coins < price) { toast(S.name + ': ' + price + ' KC'); return; }
  save.coins -= price; save.svc[id] = true; if (!save.svc.days || typeof save.svc.days !== 'object') save.svc.days = {}; save.svc.days[id] = save.day | 0; persist(); refreshHUD(); renderMenu();
  toast(S.name + ': issued (in the game)' + (id === 'veh' || id === 'op' ? (motorMower() ? ' · your mower has a motor now' : '') : ''));
  if ((id === 'op' || id === 'veh') && motorMower()) roosterSay({ i: 'Ho, da mower get one motor now! Walking speed an\' one wider cut. Shoots!', p: 'The mower has a motor now: walking speed and a wider cut!' }, true, true);
  focusMenu('[data-svc="' + id + '"]');
}
function exchangeLeft() { var E = V28.exchange || { perDay: 3 }; return (save.svc.exDay === (save.day | 0) ? Math.max(0, (E.perDay | 0) - save.svc.exN) : (E.perDay | 0)); }
function silverExchange() {
  var E = V28.exchange || { kc: 30, perDay: 3 }; if (exchangeLeft() <= 0) { toast('The Treasury window is closed for today. Come back tomorrow.'); return; }
  if (save.coins < E.kc) { toast('One silver coin costs ' + E.kc + ' KC at the Treasury window'); return; }
  if (save.svc.exDay !== (save.day | 0)) { save.svc.exDay = save.day | 0; save.svc.exN = 0; }
  save.coins -= E.kc; save.silver = (save.silver | 0) + 1; save.svc.exN++; persist(); refreshHUD(); renderMenu(); toast('+1 silver coin for ' + E.kc + ' KC (Treasury window, in the game)'); focusMenu('[data-svc="ex"]');
}
function v28RenderMenu(list) {
  if (menuKind !== 'khpa') return false;
  var SV = V28.services || {}, sv = save.svc; if (!sv.seen) { sv.seen = true; persist(); }
  $('menu-layer').textContent = 'KHPA Office · Keawe St'; $('menu-h').textContent = 'Registration & Licensing'; $('menu-sub').textContent = 'Certificates, registrations, records and the Treasury window';
  $('menu-foot').textContent = (V28.note || '') + ' You have ' + save.coins + ' KC and ' + silverText(save.silver | 0) + '.';
  list.appendChild(menuRow('Identification Certificate', save.khpaId ? 'Issued: your KHPA ID (one silver coin).' : 'Issued in Chapter 1 for one silver coin.', save.khpaId ? 'In your Bag' : '', null));
  ['op', 'veh', 'ves', 'moaReg'].forEach(function (id) { var S = SV[id]; if (!S) return; var have = sv[id];
    var test = id === 'op' && !have && !(save.v51 && save.v51.passed);   // v5.1: the operator's certificate needs the road test first
    list.appendChild(menuRow(S.name + (have ? '' : ' · ' + (S.silver ? opFeeText() : S.price + ' KC')), S.desc, have ? 'Issued ✓' + (id === 'veh' && !save.ch4.mower ? ' (you get the mower from Uncle Kalani at Ka Lae)' : '') : id === 'op' && !test ? 'Road test passed ✓' : '', have ? 'View certificate' : test ? 'Take the road test' : 'Apply', !have && !test && (S.silver ? !opCanPay() : save.coins < S.price), function () { if (save.svc[id]) openCert(id); else if (id === 'op' && !(save.v51 && save.v51.passed)) { closeOverlay('menu'); menuKind = null; testStart(); } else svcBuy(id); }, 'data-svc', id)); });
  list.appendChild(menuRow('Business Registration · Merchandise License', bizOk() ? save.biz.name + ': certificate in order.' : 'File your Hale business paperwork: ' + silverText(V5B.feeSilver || 1) + ' or ' + (V28.bizKC || 25) + ' KC.', '', bizOk() ? 'View certificate' : 'File', false, function () { if (bizOk()) openCert('biz'); else openMenu('biz'); }, 'data-svc', 'biz'));
  var W = SV.wallet || { name: 'KHPA Wallet', desc: '' };
  list.appendChild(menuRow(W.name + (sv.wallet ? '' : ' · free'), W.desc, sv.wallet ? 'In your Bag ✓' : '', sv.wallet ? 'Set up' : 'Set it up', sv.wallet, function () { svcBuy('wallet'); }, 'data-svc', 'wallet'));
  var E = V28.exchange || { kc: 30, perDay: 3 }, left = exchangeLeft();
  list.appendChild(menuRow('Treasury window · 1 silver coin for ' + E.kc + ' KC', 'Silver is scarce: trade Kanaka Coin for silver, up to ' + E.perDay + ' a day. ' + left + ' left today.', '', 'Trade ' + E.kc + ' KC', left <= 0 || save.coins < E.kc, silverExchange, 'data-svc', 'ex'));
  return true;
}
function v28Act(t) { if (t.type === 'officeSvc') { openMenu('khpa'); return true; } return false; }
function v28Missions(out) { if (ch2Past() && !save.svc.seen) out.push({ text: 'KHPA Office on Keawe St, Hilo: new Registration & Licensing services and the Treasury window (silver for KC)', done: false }); }
function walletLine() {
  if (!save.svc || !save.svc.wallet) return ''; var SV = V28.services || {}, c = [];
  if (save.khpaId) c.push('Identification Certificate'); ['op', 'veh', 'ves', 'moaReg'].forEach(function (id) { if (save.svc[id] && SV[id]) c.push(SV[id].name); }); if (bizOk()) c.push('Business Registration (' + save.biz.name + ')');
  return 'KHPA Wallet: ' + (c.length ? c.join(' · ') : 'no certificates yet');
}
function v28Tick() { if (mow) mow.swath = motorMower() ? 1.35 : 0.9; if (popo.pending && !openSet.menu && !cs) popoEnd(); }

/* ---- v2.8: KHPA certificates with the gold seal, and sharing aloha with the popo ---- */
// Certificates look like the KHPA license paper: the heading, License No., Non-Transferable, Issue Date, Valid To, Company, Business
// Activity, GRANTED, the signature line and a gold seal. Every one says it is a game certificate, not a real license, and there is
// no print or download.
var CERT = { list: [], i: 0 };
function certNo(id) { var h = 2166136261, k = id + '|' + (save.biz.name || 'Iziah'); for (var i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 16777619); } return 'KHPA-G-' + (1000 + ((h >>> 0) % 9000)); }
function certList() {
  var C = V28.certs || {}, L = [], days = (save.svc && save.svc.days) || {};
  if (bizOk()) L.push({ id: 'biz', title: (C.biz || {}).title || 'Merchandise License', holderL: 'Company:', holder: save.biz.name, whatL: 'For Business Activity of:', what: (C.biz || {}).what || 'Lawn care, mulch, methane and greens', day: save.biz.day | 0 });
  ['op', 'veh', 'ves', 'moaReg'].forEach(function (id) { if (save.svc && save.svc[id] && C[id]) L.push({ id: id, title: C[id].title, holderL: 'Holder:', holder: 'Iziah' + (save.crew && save.crew.nick ? ' (' + save.crew.nick + ')' : ''), whatL: 'For:', what: C[id].what, day: days[id] != null ? days[id] | 0 : save.day | 0 }); });
  return L;
}
function sealSVG() {   // a gold starburst seal with the KHPA seal in the middle
  var pts = [], n = 28; for (var i = 0; i < n * 2; i++) { var a = i / (n * 2) * 6.2832, r = i % 2 ? 88 : 100; pts.push((100 + Math.cos(a) * r).toFixed(1) + ',' + (100 + Math.sin(a) * r).toFixed(1)); }
  var logo = ART.logo ? '<image href="' + ART.logo.uri + '" x="58" y="58" width="84" height="84"/>' : '';
  return '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Gold seal of the KHPA Office"><defs><radialGradient id="sg" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff1a8"/><stop offset=".45" stop-color="#e2b93b"/><stop offset="1" stop-color="#9c7414"/></radialGradient>' +
    '<path id="sp" d="M100,100 m-66,0 a66,66 0 1,1 132,0 a66,66 0 1,1 -132,0"/></defs><polygon points="' + pts.join(' ') + '" fill="url(#sg)" stroke="#8a6410" stroke-width="2"/>' +
    '<circle cx="100" cy="100" r="76" fill="none" stroke="#fff3c4" stroke-width="2"/><circle cx="100" cy="100" r="56" fill="#f7e7b0" stroke="#8a6410" stroke-width="2"/>' + logo +
    '<text font-family="Georgia, serif" font-size="13" font-weight="700" fill="#5a420c" letter-spacing="1.5"><textPath href="#sp">KO HAWAIʻI PAE ʻĀINA · KHPA OFFICE · </textPath></text></svg>';
}
function renderCert() {
  var c = CERT.list[CERT.i], C = V28.certs || {}; if (!c) return;
  $('cert-head').textContent = C.head || 'Kingdom of the Hawaiian Islands'; $('cert-dept').textContent = C.dept || 'Department of Interior';
  $('cert-no').textContent = certNo(c.id); $('cert-title').textContent = c.title; $('cert-date').textContent = dayName(c.day) + ', game day ' + (c.day + 1);
  $('cert-valid').textContent = 'While you play'; $('cert-holder-l').textContent = c.holderL; $('cert-holder').textContent = c.holder; $('cert-what-l').textContent = c.whatL; $('cert-what').textContent = c.what;
  $('cert-issuer').textContent = C.issuer || 'KHPA Office'; $('cert-gnote').textContent = C.note || 'A game certificate. Not a real license.';
  var wm = $('cert-wm'); if (ART.logo) { wm.src = ART.logo.uri; wm.hidden = false; } else wm.hidden = true;
  if (!$('cert-seal').firstChild) $('cert-seal').innerHTML = sealSVG();
  $('cert-count').textContent = CERT.list.length > 1 ? (CERT.i + 1) + ' of ' + CERT.list.length : '';
  $('cert-prev').hidden = $('cert-next').hidden = CERT.list.length < 2;
  $('cert-paper').setAttribute('aria-label', c.title + ', game certificate, ' + c.holder);
}
function openCert(id) {
  CERT.list = certList(); if (!CERT.list.length) { toast('No KHPA certificates yet. The KHPA Office is on Keawe St in Hilo.'); return; }
  var i = 0; CERT.list.forEach(function (c, k) { if (c.id === id) i = k; }); CERT.i = i;
  if (openSet.bag) closeOverlay('bag'); if (openSet.menu) { closeOverlay('menu'); menuKind = null; }
  openOverlay('cert'); renderCert(); setTimeout(function () { $('cert-close').focus(); }, 30);
}
$('cert-close').addEventListener('click', function () { closeOverlay('cert'); });
$('cert-prev').addEventListener('click', function () { CERT.i = (CERT.i - 1 + CERT.list.length) % CERT.list.length; renderCert(); });
$('cert-next').addEventListener('click', function () { CERT.i = (CERT.i + 1) % CERT.list.length; renderCert(); });
if ($('bag-certs')) $('bag-certs').addEventListener('click', function () { openCert(); });
function certBagRender() { var b = $('bag-certs'); if (b) { var n = certList().length; b.hidden = !n; b.textContent = 'My KHPA certificates (' + n + ')'; } }
// The popo stop: once they have said their piece, welcome them to Ko Hawaiʻi Pae ʻĀina and share aloha (or say a hui hou).
function popoChoice(g, taken) { popo.pending = { g: g, taken: taken | 0 }; openMenu('popo'); }
function popoEnd() { var P = popo.pending; popo.pending = null; if (P && P.g) P.g.visible = false; popo.on = false; refreshHUD(); }
function popoAloha() {
  var Pd = popo.pending; if (!Pd) return; closeOverlay('menu'); menuKind = null;
  var A = V28.aloha || {}, day = save.day | 0, taxes = save.biz.taxDay === day ? save.biz.taxToday | 0 : 0, can = Math.min(A.max || 3, Pd.taken + taxes), back = 0, gift = 0;
  var tb = clamp(save.trust | 0, 0, 100) / 250, roll = Math.random();
  if (can > 0) { if (roll < (A.chance == null ? 0.4 : A.chance) + tb) back = can; } else if (roll < (A.giftChance == null ? 0.25 : A.giftChance) + tb) gift = 1;
  save.biz.aloha = (save.biz.aloha | 0) + 1; save.trust = clamp(save.trust + 1, 0, 100);
  var lines = [{ cam: { at: 'player', from: [1.8, 2.4, 4.6], to: [1.4, 2.3, 4.0], look: [0, 2.1, 0], dur: 2 }, who: 'Iziah', text: A.welcome || 'Aloha! Welcome to our country.' }, { who: 'Rooster', text: A.rooster || 'Aloha!' }];
  if (back) { var fromTax = Math.max(0, back - Pd.taken); save.silver = (save.silver | 0) + back; save.biz.back = (save.biz.back | 0) + back; if (fromTax) save.biz.taxToday = Math.max(0, taxes - fromTax); lines.push({ who: 'Popo', text: A.back || 'Keep um.' }); }
  else if (gift) { save.silver = (save.silver | 0) + 1; save.biz.back = (save.biz.back | 0) + 1; lines.push({ who: 'Popo', text: A.gift || 'Here, one silver.' }); }
  else lines.push({ who: 'Popo', text: A.thanks || 'Mahalo fo\' da aloha.' });
  persist(); refreshHUD();
  playShots(lines, function () { popoEnd(); if (back || gift) toast('+' + silverText(back || 1) + ' from the popo · aloha goes a long way (in the game)'); else toast(A.bye || 'A hui hou! The popo drive off.'); }, null, 'popoAloha');
}
function popoBye() { if (!popo.pending) return; closeOverlay('menu'); menuKind = null; popoEnd(); toast(((V28.aloha || {}).bye) || 'A hui hou! The popo drive off.'); }
function v28PopoMenu(list) {
  if (menuKind !== 'popo') return false; var A = V28.aloha || {};
  $('menu-layer').textContent = 'On the road'; $('menu-h').textContent = 'The popo stopped by'; $('menu-sub').textContent = A.ask || 'Share aloha?';
  $('menu-foot').textContent = 'Game fiction. Aloha is always a good start.';
  list.appendChild(menuRow('Share aloha', 'Welcome them to Ko Hawaiʻi Pae ʻĀina with a shaka and a smile.', '', 'Share aloha', false, popoAloha, 'data-popo', 'aloha'));
  list.appendChild(menuRow('A hui hou', 'Say goodbye and keep going.', '', 'A hui hou', false, popoBye, 'data-popo', 'bye'));
  return true;
}

