/* ============================== WORLD OBJECTS (seeded) ============================== */
var placed = [HUB, NURSERY];
Object.keys(PLACES).forEach(function (k) { if (PLACES[k].area === 'puna') placed.push(PLACES[k]); });
function farFromPlaced(x, z, d) { for (var i = 0; i < placed.length; i++) if (dist(x, z, placed[i].x, placed[i].z) < d) return false; return true; }
function pick(pred, minD) {
  for (var i = 0; i < 4000; i++) {
    var x = (rng() - 0.5) * (700 - 80), z = (rng() - 0.5) * (700 - 80);
    if (pred(x, z) && farFromPlaced(x, z, minD) && !blockedAt(x, z)) { var p = { x: x, z: z }; placed.push(p); return p; }
  }
  return { x: 0, z: 0 };
}
function farFromHub(x, z, d) { return dist(x, z, HUB.x, HUB.z) > d; }
function nearPlace(x, z, d) { for (var k in PLACES) if (dist(x, z, PLACES[k].x, PLACES[k].z) < d) return true; return false; }
function onRoad(x, z, pad, lines) { lines = lines || roadLines; for (var i = 0; i < lines.length; i++) if (Math.abs(lines[i][0][0] - x) < 1200 && distToLine(x, z, lines[i]) < (lines[i].w || 6) / 2 + (pad || 0)) return true; return false; }   // v2.7: on the pavement itself (+ pad)
function nearRoad(x, z, d) { for (var i = 0; i < roadLines.length; i++) if (Math.abs(roadLines[i][0][0] - x) < 1200 && distToLine(x, z, roadLines[i]) < d) return true; return false; }

// Trees (instanced). Puna: native-forest stand-ins. Hilo: greens plus banyans along Banyan Drive.
function forest(N, seed, ok, crownCol, area, bloomCol) {
  var crown = new THREE.InstancedMesh(new THREE.SphereGeometry(3, 7, 6), windify(mat(crownCol), 0.22), N), trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.45, 5, 5), mat(0x5b4028), N);
  var bloom = bloomCol ? new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 6, 5), windify(mat(bloomCol), 0.22), N * 3) : null, nb = 0;   // lehua blossoms
  var d = new THREE.Object3D(), n = 0, tries = 0, r2 = mulberry32(seed), A = AREAS[area];
  while (n < N && tries < 30000) {
    tries++;
    var lx = (r2() - 0.5) * (A.half * 2 - 40), z = (r2() - 0.5) * (A.half * 2 - 40), x = A.ox + lx, h = A.h(lx, z);
    if (!ok(lx, z, h) || nearPlace(x, z, 24) || nearRoad(x, z, 7) || blockedAt(x, z)) continue;
    d.position.set(x, h + 2.5, z); d.scale.set(1, 1, 1); d.updateMatrix(); trunk.setMatrixAt(n, d.matrix);
    d.position.set(x, h + 6.2, z); d.scale.set(1.2, 0.9, 1.2); d.updateMatrix(); crown.setMatrixAt(n, d.matrix); FOREST_POS.push({ x: x, z: z, h: h, a: area, i: n, crown: crown, trunk: trunk, bloom: bloom, b0: nb });
    if (bloom) for (var b = 0; b < 3; b++) { d.position.set(x + Math.cos(b * 2.1 + n) * 3, h + 6.9 + (b % 2) * 0.9, z + Math.sin(b * 2.1 + n) * 3); d.scale.set(1, 1, 1); d.updateMatrix(); bloom.setMatrixAt(nb++, d.matrix); }
    n++;
  }
  crown.count = n; trunk.count = n; scene.add(crown); scene.add(trunk);
  if (bloom) { bloom.count = nb; scene.add(bloom); }
  return { bloom: bloom, nb: nb };
}
// Full-grown albizia beside the Puna roads: pale bark, flat umbrella crowns. Too big to pull (a job for a certified arborist).
// v1.7: the kauhale lot on the inland edge of Hilo: small homes for houseless neighbors, built from albizia lumber
(function () {
  var A = AREAS.hilo, q = (STORY && STORY.kauhale && STORY.kauhale.lot) || [40, 150];
  var f = findGround(A.ox + q[0], q[1], function (x, z) {
    var lx = x - A.ox, h = hiloH(lx, z); if (areaAt(x) !== A || h < 3 || Math.abs(lx - riverX(z)) < 30 || nearPlace(x, z, 40) || nearRoad(x, z, 8)) return false;
    for (var dx = -44; dx <= 44; dx += 11) for (var dz = -14; dz <= 34; dz += 12) if (blockedAt(x + dx, z + dz) || Math.abs(hiloH(lx + dx, z + dz) - h) > 4) return false;   // room for the Chapter 3 village and farm
    return true;
  });
  addPlace('kauhale', 'hilo', f[0] - A.ox, f[1], Math.PI);   // homes face downhill, toward the bay (forward = -z, right = +x)
  addPlace('kauhaleFarm', 'hilo', f[0] - A.ox, f[1] + 26, Math.PI);   // v1.7 Chapter 3: the farm, up the hill behind the homes
  addPlace('kauhaleStand', 'hilo', f[0] - A.ox + 8, f[1] - 13, Math.PI);   // and the farm stand by the road
})();
// v1.7: the Coquí Patrol post on Puna St (a timed night crossing game; see coqui-patrol.js)
(function () {
  var f = findGround(-72, 42, function (x, z) { return areaAt(x) === AREAS.puna && punaH(x, z) > 3 && !punaLava(x, z) && walkable(x, z) && walkable(x + 3, z) && walkable(x, z + 3) && !nearPlace(x, z, 20) && !nearRoad(x, z, 5); });
  var p = addPlace('coquiPost', 'puna', f[0], f[1], 0); faceToward(p, PLACES.punaSt); signPost(p, 'Coquí Patrol · after dark', 22);
})();
// v1.7: Kuleana Feed & Hardware (fictional), on the way from downtown Hilo to the kauhale
(function () {
  var A = AREAS.hilo, f = findGround(A.ox - 95, 70, function (x, z) {
    var lx = x - A.ox, h = hiloH(lx, z); if (areaAt(x) !== A || h < 2.5 || Math.abs(lx - riverX(z)) < 24 || nearPlace(x, z, 30) || nearRoad(x, z, 7)) return false;
    for (var dx = -9; dx <= 9; dx += 4.5) for (var dz = -7; dz <= 9; dz += 4) if (blockedAt(x + dx, z + dz)) return false;
    return true;
  });
  var p = addPlace('feedStore', 'hilo', f[0] - A.ox, f[1], Math.PI);
  building(p, 13, 5, 9, 0xc9b48a, 0x7a2b1a, 0x5b4028, 'Kuleana Feed & Hardware', 30);
  var mt = label('Honor the kūpuna · mālama keiki · mālama ke Akua', 26); var mq = at(p, 0, 6.5); mt.position.set(mq.x, groundY(mq.x, mq.z) + 4.2, mq.z); mt.userData.maxFrac = 0.22; scene.add(mt);
})();
var bigAlbizia = [];
(function () {
  var barkM = mat(0xd9d3c3), leafM = windify(mat(0x8fbf4a), 0.35), sph = new THREE.SphereGeometry(1, 14, 8);
  function tree(x, z, h, area) {
    var g = new THREE.Group(); g.position.set(x, h - 0.3, z); g.rotation.y = x;
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 15, 8), barkM); tr.position.y = 7.5; g.add(tr);
    [[-1, 0.5], [1, -0.4], [0.2, 1]].forEach(function (q) { var br = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 7, 6), barkM); br.position.set(q[0] * 2.2, 15.5, q[1] * 2.2); br.rotation.set(q[1] * 0.7, 0, -q[0] * 0.7); g.add(br); });
    var c1 = new THREE.Mesh(sph, leafM); c1.scale.set(11, 2.4, 11); c1.position.y = 19; g.add(c1);
    var c2 = new THREE.Mesh(sph, leafM); c2.scale.set(7, 2, 7); c2.position.set(4, 17.6, -3); g.add(c2);
    var col = { x: x, z: z, face: 0, hw: 1.1, hd: 1.1, r: 1.6 }; scene.add(g); colliders.push(col);
    bigAlbizia.push({ x: x, z: z, g: g, col: col, i: bigAlbizia.length, fall: -1, felled: false, h: h, area: area });
  }
  roadLines.filter(function (L) { return areaAt(L[0][0]) === AREAS.puna; }).forEach(function (L) {
    [[0.2, 1], [0.5, -1], [0.78, 1]].forEach(function (w) {
      var i = Math.floor((L.length - 1) * w[0]), a = L[i], b = L[i + 1], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1;
      var x = a[0] - tz / l * 11 * w[1], z = a[1] + tx / l * 11 * w[1], h = punaH(x, z);
      if (h < 3 || punaLava(x, z) || nearPlace(x, z, 26) || blockedAt(x, z)) return;
      tree(x, z, h, 'puna');
    });
  });
  // v1.7: big albizia on the outskirts of Hilo (added after the Puna trees, so saved tree numbers stay the same).
  // Master Mason mills them into lumber for the kauhale homes (see KAUHALE below).
  var A = AREAS.hilo, spots = (STORY && STORY.kauhale && STORY.kauhale.trees) || [[-215, 185], [-130, 245], [55, 240], [165, 205], [235, 120], [-245, 110]];
  spots.forEach(function (q) {
    var f = findGround(A.ox + q[0], q[1], function (x, z) {
      var lx = x - A.ox, h = hiloH(lx, z);
      return areaAt(x) === A && h >= 2.5 && Math.abs(lx - riverX(z)) > 22 && !nearPlace(x, z, 26) && !nearRoad(x, z, 6) && !blockedAt(x, z) &&
             bigAlbizia.every(function (t) { return dist(x, z, t.x, t.z) > 28; });
    });
    tree(f[0], f[1], groundY(f[0], f[1]), 'hilo');
  });
})();
var punaForest = forest(450, 99, function (x, z, h) { return h >= 3 && !punaLava(x, z) && dist(x, z, HUB.x, HUB.z) >= 30; }, 0x2c6b35, 'puna', 0xd2232a);
if (punaForest.bloom) punaForest.bloom.count = 0;   // v2.0: Puna's lehua bloom as the Stewardship Index improves
forest(220, 13, function (x, z, h) { var d = z - cliffZ(x); return h >= 3 && d > 30 && Math.abs(z - 40) > 26 && dist(x, z, FARM_L.x, FARM_L.z) > 30 && zipClear(x, z); }, 0x2f6b3a, 'honokaa');
forest(320, 41, function (x, z, h) { return dist(x, z, VOL_C.x, VOL_C.z) > VOL_R + 28 && h > 0.8 && Math.abs(x) > 9; }, 0x4f7a3f, 'volcano', 0xd2232a);   // ʻōhiʻa lehua
forest(260, 7, function (x, z, h) { var d = z - bayZ(x); return h >= 2 && Math.abs(x - riverX(z)) > 16 && !(x > -150 && x < 70 && d > 4 && d < 72) && !(x > 100 && d < 55); }, 0x2a7a3c, 'hilo');
(function banyans() {
  for (var x = 112; x <= 232; x += 15) {
    var z = bayZ(x) + 24 + (x % 2 ? 6 : 0), wx = HILO_OX + x, h = groundY(wx, z), gm = PLACES.moaGym;
    if (gm && dist(wx, z, gm.x, gm.z) < 19) continue;   // v4.0: none through the Hilo Moa Gym
    colliders.push({ x: wx, z: z, face: 0, hw: 1.5, hd: 1.5, r: 2.1, h: 11 });   // v4.0: you can't walk through the trunk
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.8, 7, 7), mat(0x6b5440)); tr.position.set(wx, h + 3.5, z); scene.add(tr);
    var cr = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat(0x2f6b35)); cr.scale.set(8, 3.4, 8); cr.position.set(wx, h + 8, z); scene.add(cr);
  }
})();

var youngTrees = [];   // v2.0 (filled below the saplings)
// Albizia saplings (Falcataria moluccana): young enough to pull by hand. Save ids stay 'inv0'..'inv13' so old saves carry over.
var invasives = [];
(function () {
  var barkM = mat(0xd9d3c3), leafM = windify(mat(0x9ccb52), 0.1), trunkG = new THREE.CylinderGeometry(0.09, 0.15, 2.6, 6), canG = new THREE.SphereGeometry(1, 9, 6);
  for (var i = 0; i < 14; i++) {
    var p = pick(function (x, z) { var h = punaH(x, z); return h > 3 && h < 45 && !punaLava(x, z) && farFromHub(x, z, 40); }, 18);
    var g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z), p.z); g.rotation.y = i * 1.7;
    var tr = new THREE.Mesh(trunkG, barkM); tr.position.y = 1.3; tr.rotation.z = 0.06; g.add(tr);
    var c1 = new THREE.Mesh(canG, leafM); c1.scale.set(1.7, 0.32, 1.7); c1.position.set(0.1, 2.75, 0); g.add(c1);   // flat umbrella crown
    var c2 = new THREE.Mesh(canG, leafM); c2.scale.set(1.1, 0.26, 1.1); c2.position.set(-0.5, 2.25, 0.35); g.add(c2);
    scene.add(g); invasives.push({ id: 'inv' + i, x: p.x, z: p.z, mesh: g, alive: true });
  }
})();
// Restoration plots (bare ground that regrows after planting)
var plots = [];
(function () {
  for (var i = 0; i < 6; i++) {
    var p = pick(function (x, z) { return z > 90 && z < 230 && punaH(x, z) > 3 && farFromHub(x, z, 40); }, 28);
    var y = groundY(p.x, p.z) + 0.2;
    var disk = new THREE.Mesh(new THREE.CircleGeometry(5, 20).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6b5a48 }));
    disk.position.set(p.x, y, p.z); scene.add(disk);
    var ring = new THREE.Mesh(new THREE.RingGeometry(5, 5.6, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd4af37 }));
    ring.position.set(p.x, y + 0.05, p.z); scene.add(ring);
    var sap = new THREE.Group(); sap.position.set(p.x, y, p.z);
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 2, 5), mat(0x5b4028)); tr.position.y = 1; sap.add(tr);
    var cr = new THREE.Mesh(new THREE.SphereGeometry(1.2, 7, 6), mat(0x3f9a4a)); cr.position.y = 2.4; sap.add(cr);
    sap.visible = false; scene.add(sap);
    plots.push({ id: 'plot' + i, x: p.x, z: p.z, disk: disk, sap: sap, planted: false, growth: 0 });
  }
})();
// History markers: decrees and events that happened in each area (history-markers.js, with sources).
// The Kingdom's founding documents from the KHPA archive are in the Reading Room (archive-links.js).
var READING_ROOM = window.KHPA_READING_ROOM || [], HISTORY = (window.KHPA_HISTORY && window.KHPA_HISTORY.markers) || [];
var markers = [];
(function () {
  var royal = { 'Royal decree': 1, 'Royal order': 1 };
  HISTORY.forEach(function (D, i) {
    var A = AREAS[D.area], at0 = D.at || {}, x, z; if (!A) return;
    if (at0.place && PLACES[at0.place]) { var q = at(PLACES[at0.place], (at0.off || [0, 0])[0], (at0.off || [0, 0])[1]); x = q.x; z = q.z; }
    else if (at0.bay) { x = HILO_OX + at0.bay[0]; z = bayZ(at0.bay[0]) + at0.bay[1]; }
    else if (at0.local) { x = A.ox + at0.local[0]; z = at0.local[1]; }
    else if (at0.lava) { x = at0.lava[0]; z = at0.lava[1]; }
    else { x = A.ox; z = 0; }
    var ok = at0.lava ? function (x1, z1) { return punaLava(x1, z1) && punaH(x1, z1) > 3 && walkable(x1, z1) && !nearKaimu(x1, z1, 90); }
                      : function (x1, z1) { return areaAt(x1) === A && walkable(x1, z1) && groundY(x1, z1) > 1.2; };
    var gp = findGround(x, z, ok); x = gp[0]; z = gp[1];
    var gold = !!royal[D.kind], g = new THREE.Group(); g.position.set(x, groundY(x, z), z);
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 4, 6), mat(0x6b4a2b)); post.position.y = 2; g.add(post);
    var cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), new THREE.MeshLambertMaterial({ color: gold ? 0xd4af37 : 0x5ec3ff, emissive: gold ? 0x6b5410 : 0x1d6a99 })); cap.position.y = 4.8; g.add(cap);
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 24, 6), new THREE.MeshBasicMaterial({ color: gold ? 0xffe08a : 0x9bdcff, transparent: true, opacity: 0.35 })); beam.position.y = 14; g.add(beam);
    // v2.2: the story stone at the foot of the marker (mossy, with a glint while it is still hidden)
    var stone = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1), mat(0x6f7563)); stone.scale.set(1.35, 0.7, 1.15); stone.position.y = 0.45; g.add(stone);
    var moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9), mat(0x4f7a3a)); moss.scale.set(1.2, 0.35, 1); moss.position.y = 0.85; g.add(moss);
    var glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 230, 150), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); glint.scale.set(2.6, 2.6, 1); glint.position.y = 1.6; g.add(glint);
    scene.add(g); markers.push({ id: D.id, area: D.area, x: x, z: z, idx: i, cap: cap, def: D, gold: gold, post: post, beam: beam, moss: moss, glint: glint });
  });
})();
// Honu at the Honokaʻa cove: revealed once the invasive-plant goal is met (a game reward, not an ecology model)
var HONU_GOAL = 5, honu = [];
(function honuPod() {
  var shellM = mat(0x5b5a36), skinM = mat(0x6f7a55), cv = PLACES.honCove, r = mulberry32(77);
  function turtle() {
    var g = new THREE.Group(), shell = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), shellM); shell.scale.set(0.5, 0.2, 0.6); shell.position.y = 0.18; g.add(shell);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), skinM); head.position.set(0, 0.16, 0.68); g.add(head);
    var fl = [[0.5, 0.25, 0.62, 0.22], [-0.5, 0.25, 0.62, 0.22], [0.32, -0.42, 0.34, 0.16], [-0.32, -0.42, 0.34, 0.16]].map(function (q) {
      var f = new THREE.Mesh(new THREE.BoxGeometry(q[2], 0.05, q[3]), skinM); f.position.set(q[0], 0.1, q[1]); g.add(f); return f;
    });
    g.visible = false; scene.add(g); return { g: g, fl: fl };
  }
  for (var i = 0; i < 4; i++) { var t = turtle(); t.swim = true; t.cx = cv.x + (r() - 0.5) * 20; t.cz = cv.z - 14 - r() * 10; t.rad = 6 + r() * 6; t.ph = r() * 6.28; t.sp = 0.12 + r() * 0.08; honu.push(t); }
  for (var j = 0; j < 2; j++) {   // two resting on the shore rocks
    var b = turtle(), x = cv.x - 6 + j * 11, z = cliffZ(x - HON_OX) + 1.6; b.swim = false; b.g.position.set(x, Math.max(0.4, groundY(x, z)) + 0.05, z); b.g.rotation.y = Math.PI * 0.9 + j; b.x = x; b.z = z; honu.push(b);
  }
})();
function honuVisible() { return save.removed.length >= HONU_GOAL; }
// Surfers at Honoliʻi: revealed once Chapter 2 is reached
var surf = { riders: [], lineup: [], waves: [] };
(function honoliiSurf() {
  var p = PLACES.honolii, boardCols = [0xd4af37, 0xb3262b, 0xf6efdc, 0x5ec3ff, 0x2f6b3a, 0xff9d5c], k = 0;
  function surfer(standing) {
    var g = new THREE.Group(), board = box(0.55, 0.1, 2.3, boardCols[k++ % boardCols.length]); board.position.y = 0.05; g.add(board);
    var fig = new THREE.Group(); simpleFigure(fig, [0x14233a, 0x3d3a37, 0x1f6f5f][k % 3], 0x14233a, 0x8b5a34); fig.scale.set(0.8, 0.8, 0.8);
    if (standing) { fig.rotation.y = Math.PI / 2; fig.position.y = 0.1; } else { fig.position.set(0, -0.55, 0.2); }
    g.add(fig); g.visible = false; scene.add(g); return g;
  }
  for (var i = 0; i < 2; i++) { var w = box(46, 0.5, 2.6, 0xf6efdc); w.material.transparent = true; w.material.opacity = 0.75; w.visible = false; scene.add(w); surf.waves.push({ m: w, off: i * 0.5 }); }
  for (var j = 0; j < 2; j++) surf.riders.push({ g: surfer(true), wave: j, dx: j ? 9 : -7 });
  for (var m = 0; m < 4; m++) { var s2 = surfer(false); s2.position.set(p.x - 15 + m * 9, -0.2, p.z - 82 - (m % 2) * 5); s2.rotation.y = Math.PI + (m - 1.5) * 0.15; surf.lineup.push(s2); }
})();
function surfVisible() { return !!save.story.chapterDone; }
// Manō in the Honoliʻi lineup until every albizia sapling in Puna is pulled (a game rule). Nobody fights them; they move on.
var manoExit = { on: false, t0: null };   // v2.0: while on, the manō visibly swim out to deep water (the manoLeave cinematic)
var mano = [], manoSign = null;
(function () {
  var p = PLACES.honolii, finM = mat(0x4a5560), shadowM = new THREE.MeshBasicMaterial({ color: 0x0b2a40, transparent: true, opacity: 0.45 });
  for (var i = 0; i < 3; i++) {
    var g = new THREE.Group(), fin = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 4), finM); fin.scale.set(1, 1, 0.25); fin.position.y = 0.5; g.add(fin);
    var tail = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 4), finM); tail.scale.set(1, 1, 0.25); tail.position.set(0, 0.3, -2.4); g.add(tail);
    var body = new THREE.Mesh(new THREE.CircleGeometry(1, 16), shadowM); body.rotation.x = -Math.PI / 2; body.scale.set(0.9, 3, 1); body.position.y = -0.1; g.add(body);
    g.visible = false; scene.add(g); mano.push({ g: g, cx: p.x - 10 + i * 12, cz: p.z - 84 + (i % 2) * 8, rad: 9 + i * 3, ph: i * 2.1, sp: 0.25 + i * 0.05 });
  }
  manoSign = signPost(at(p, -6, -2), 'Shark sighting · Water closed', 30); manoSign.visible = false;
})();
function sharksPresent() { return invasives.some(function (o) { return o.alive; }); }
function saplingsLeft() { return invasives.filter(function (o) { return o.alive; }).length; }
function animateWildlife(tt) {
  var hv = honuVisible() && areaAt(px) === AREAS.honokaa;
  honu.forEach(function (t, i) {
    t.g.visible = hv; if (!hv) return;
    var flap = Math.sin(tt * (t.swim ? 2.2 : 0.4) + i) * (t.swim ? 0.5 : 0.08);
    t.fl[0].rotation.z = flap; t.fl[1].rotation.z = -flap; t.fl[2].rotation.z = flap * 0.4; t.fl[3].rotation.z = -flap * 0.4;
    if (t.swim) {
      var a = t.ph + tt * t.sp, x = t.cx + Math.cos(a) * t.rad, z = t.cz + Math.sin(a) * t.rad * 0.6;
      var breathe = Math.max(0, Math.sin(tt * 0.35 + i * 1.7));   // surfaces now and then to breathe
      t.g.position.set(x, -0.7 + breathe * 0.75, z); t.g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a) * 0.6) + Math.PI / 2;
    }
  });
  // v2.0: in a cutscene, what is shown follows the camera, so a scene can cut to Hilo while Iziah is still in Puna
  var inHilo = (cs ? areaAt(camPos.x) : areaAt(px)) === AREAS.hilo, ex = manoExit.on, sh = sharksPresent(), sv = surfVisible() && !sh && !ex && inHilo, p = PLACES.honolii;
  manoSign.visible = sh && !ex && inHilo;
  if (ex && manoExit.t0 == null) manoExit.t0 = tt;
  mano.forEach(function (m, i) {
    m.g.visible = (sh || ex) && inHilo; if (!m.g.visible) return;
    var a = m.ph + tt * m.sp;
    if (!ex) { m.g.position.set(m.cx + Math.cos(a) * m.rad, -0.05, m.cz + Math.sin(a) * m.rad * 0.6); m.g.rotation.y = Math.atan2(-Math.sin(a), 0.6 * Math.cos(a)); return; }
    // v2.0: the manō leave: the circling widens into a turn, then they swim straight out to deep water and dive
    var e = Math.max(0, tt - manoExit.t0 - i * 0.35), k = Math.min(1, e / 2.5), circ = 1 - k;
    var x = m.cx + Math.cos(a) * m.rad * circ + Math.sin(e * 1.3 + i) * 0.8, z = m.cz + Math.sin(a) * m.rad * 0.6 * circ - Math.max(0, e - 1) * (5 + i) - e * e * 0.25;
    m.g.position.set(x, -0.05 - Math.max(0, e - 9) * 0.12, z); m.g.rotation.y = circ > 0.5 ? Math.atan2(-Math.sin(a), 0.6 * Math.cos(a)) : Math.PI + Math.sin(e * 1.3 + i) * 0.12;
  });
  surf.waves.forEach(function (w) {
    var k = ((tt / 10 + w.off) % 1), z = p.z - 95 + k * 65, y = 0.15 + Math.sin(k * Math.PI) * 0.6;
    w.m.visible = sv; w.m.position.set(p.x, y, z); w.m.material.opacity = 0.75 * Math.sin(k * Math.PI); w.k = k; w.z = z; w.y = y;
  });
  surf.riders.forEach(function (r) {
    var w = surf.waves[r.wave], k = w.k || 0; r.g.visible = sv && k > 0.15 && k < 0.85;
    r.g.position.set(p.x + r.dx + (k - 0.5) * 22 * (r.dx > 0 ? 1 : -1), (w.y || 0) + 0.25, (w.z || 0) + 1.6); r.g.rotation.y = Math.PI + (r.dx > 0 ? -0.5 : 0.5);
  });
  surf.lineup.forEach(function (g, i) { g.visible = sv; g.position.y = -0.2 + Math.sin(tt * 1.3 + i) * 0.12; });
}
/* ============================== PALM GUARD: coconut rhinoceros beetles at Kaimū ============================== */
// A game version of a real pest (see the CRB field note). Difficulty levels live in story.js (palmGuard.levels).
var PG_LEVELS = (STORY && STORY.palmGuard && STORY.palmGuard.levels) || {}, NOTES = (STORY && STORY.fieldNotes) || {};
(function () {
  var k = PLACES.kaimu, a = at(k, -9, 15), b = at(k, 15, 4);
  var q = findGround(a.x, a.z, function (x, z) { return groundY(x, z) > 1.6 && !blockedAt(x, z); });
  faceToward(addPlace('palmGuard', 'puna', q[0], q[1]), k);
  var r = findGround(b.x, b.z, function (x, z) { return groundY(x, z) > 1.4 && !blockedAt(x, z) && kaimuPalms.every(function (p) { return dist(x, z, p.x, p.z) > 5; }); });
  faceToward(addPlace('crbPile', 'puna', r[0], r[1]), k);
})();
var pgSign = signPost(PLACES.palmGuard, 'Palm Guard', 12), pgBang = bangSprite(); pgBang.position.y = 6; pgSign.add(pgBang);
var crbPileG = (function () {   // green waste pile: the beetles' breeding site
  var P = PLACES.crbPile, g = new THREE.Group(); g.position.set(P.x, groundY(P.x, P.z) - 0.2, P.z);
  [[0, 0, 2.2, 0x5b4a2e], [1.6, 0.6, 1.4, 0x6b7a3a], [-1.5, 0.4, 1.5, 0x4a3a24], [0.4, -1.4, 1.3, 0x7a6a3a], [-0.6, 1.3, 1.1, 0x55702f]].forEach(function (q) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 6), mat(q[3])); m.scale.set(q[2], q[2] * 0.55, q[2]); m.position.set(q[0], q[2] * 0.3, q[1]); g.add(m);
  });
  scene.add(g); return g;
})();
var crb = { on: false, id: null, L: null, beetles: [], ola: 0, ola0: 0, cd: 0, swing: 0, dive: 0 }, beetlePool = [], swatReq = false;   // swatReq: a quick tap still swats
function makeBeetle() {
  var g = new THREE.Group(), shell = new THREE.MeshLambertMaterial({ color: 0x18120e });
  var body = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), shell); body.scale.set(0.42, 0.26, 0.6); body.position.y = 0.3; g.add(body);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), shell); head.position.set(0, 0.32, 0.62); g.add(head);
  var horn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 6), shell); horn.position.set(0, 0.56, 0.78); horn.rotation.x = 0.5; g.add(horn);
  var legM = mat(0x2a211a);
  for (var i = 0; i < 6; i++) { var sd = i < 3 ? 1 : -1, leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.06), legM); leg.position.set(sd * 0.42, 0.12, -0.25 + (i % 3) * 0.25); leg.rotation.z = sd * 0.5; g.add(leg); }
  var wingM = new THREE.MeshBasicMaterial({ color: 0xc9b98a, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  var wings = [1, -1].map(function (sd) { var w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), wingM); w.position.set(sd * 0.45, 0.5, -0.1); w.rotation.x = -Math.PI / 2; g.add(w); return w; });
  g.visible = false; scene.add(g); return { g: g, mat: shell, wings: wings };
}
var swatRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 6, 20, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.85 }));
swatRing.visible = false; scene.add(swatRing);
function crbWon() { return !!(save.crb.won.easy || save.crb.won.normal || save.crb.won.hard); }
function tintPalm(p) { var k = 1 - p.hp / 100; p.mat.color.setRGB(0.247 + 0.3 * k, 0.541 - 0.13 * k, 0.227); }
function crbChest() { return { x: px, y: groundY(px, pz) + hOff + 1.3, z: pz }; }
function crbLive(b) { return b.st !== 'dead' && b.st !== 'gone'; }
function crbWaypoint() {   // a point over land in the grove, at cruising height
  var k = PLACES.kaimu, L = crb.L, x = k.x, z = k.z;
  for (var i = 0; i < 12; i++) { var a = Math.random() * 6.283, r = 6 + Math.random() * 18; x = k.x + Math.cos(a) * r; z = k.z + Math.sin(a) * r; if (groundY(x, z) > 1.2) break; }
  return { x: x, z: z, y: Math.max(0, groundY(x, z)) + L.alt[0] + Math.random() * (L.alt[1] - L.alt[0]) };
}
function fleePoint(b) {
  var dx = b.x - px, dz = b.z - pz, d = Math.hypot(dx, dz) || 1, w = crbWaypoint(), x = b.x + dx / d * 9, z = b.z + dz / d * 9;
  return dist(x, z, PLACES.kaimu.x, PLACES.kaimu.z) < 30 && groundY(x, z) > 1.2 ? { x: x, z: z, y: w.y - Math.max(0, groundY(w.x, w.z)) + Math.max(0, groundY(x, z)) } : w;
}
function moveTo(b, t, sp, dt) {
  var dx = t.x - b.x, dy = t.y - b.y, dz = t.z - b.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), st = sp * dt;
  if (d <= st || d < 0.05) { b.x = t.x; b.y = t.y; b.z = t.z; return true; }
  b.x += dx / d * st; b.y += dy / d * st; b.z += dz / d * st; if (dx * dx + dz * dz > 0.01) b.face = Math.atan2(dx, dz); return false;
}
function pickPalm() { var ok = kaimuPalms.filter(function (p) { return p.hp > 0 && p.borers < 2; }); return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null; }
function leavePalm(b) { if (b.palm) { b.palm.borers = Math.max(0, b.palm.borers - 1); b.palm = null; } }
function startPalmGuard(id) {
  var L = PG_LEVELS[id]; if (!L) return;
  if (isNight()) L = Object.assign({}, L, { speed: L.speed * 1.15, reward: Math.round(L.reward * 1.5), night: true, name: L.name + ' · night watch' });   // v1.7: CRB adults are nocturnal
  closeOverlay('crb');
  save.crb.last = id; save.crb.pileBagged = false; persist();
  crb.on = true; crb.id = id; crb.L = L; crb.ola = crb.ola0 = L.ola; crb.cd = 0; crb.swing = 0; crb.dive = 0; crbHudKey = '';
  kaimuPalms.forEach(function (p) { p.hp = 100; p.borers = 0; tintPalm(p); });
  var n = L.beetles + (L.alpha ? 1 : 0), P = PLACES.crbPile; crb.beetles = [];
  while (beetlePool.length < n) beetlePool.push(makeBeetle());
  for (var i = 0; i < n; i++) {
    var alpha = !!L.alpha && i === n - 1, m = beetlePool[i], sc = alpha ? 1.5 : 0.9, hp = alpha ? (L.alphaHp || 10) : L.hp;
    var b = { m: m, alpha: alpha, s: sc, hp: hp, hp0: hp, x: P.x + (Math.random() - 0.5) * 3, y: groundY(P.x, P.z) + 0.6, z: P.z + (Math.random() - 0.5) * 3, st: 'fly', t: 0, delay: 0.4 + i * 0.7, face: Math.random() * 6.28, vy: 0, flash: 0, palm: null };
    b.tgt = crbWaypoint(); m.g.scale.set(sc, sc, sc); m.g.visible = true; crb.beetles.push(b);
  }
  document.body.classList.add('crb'); $('crbhud').hidden = false; renderCrbHud();
  said.dive = false; rooster.cd = 2;
  playCutscene('palmGuardStart', function () { roosterSay(save.mana >= MANA.pulse && RT.mana ? RT.mana : RT.fight); renderMana(); });
}
function stopPalmGuard() {
  crb.on = false; crb.dive = 0; crb.swing = 0;
  crb.beetles.forEach(function (b) { leavePalm(b); b.m.g.visible = false; });
  document.body.classList.remove('crb'); $('crbhud').hidden = true;
}
function palmGuardWin() {
  var L = crb.L, id = crb.id, saved = kaimuPalms.filter(function (p) { return p.hp > 0; }).length, first = !save.crb.won[id];
  stopPalmGuard();
  save.crb.won[id] = true; save.crb.best[id] = Math.max(save.crb.best[id] || 0, saved);
  var kc = Math.round((first ? L.reward + 2 * saved : 5) * (L.night && !first ? 1.5 : 1)); save.coins += kc; if (first) save.trust = clamp(save.trust + 5, 0, 100);
  persist(); refreshHUD(); toast(L.name + ': ' + saved + '/' + kaimuPalms.length + ' palms saved! +' + kc + ' KC');
  setTimeout(function () {
    if (npcs.kupuna && !cs && !blocked() && !crb.on) talkScene('kupuna', 'palmGuardWin', function () { toast('Bag the green waste pile'); });
    else toast('Bag the green waste pile');
  }, 1600);
}
function palmGuardLose(why) {
  stopPalmGuard();
  if (why === 'left') { toast('You left the palms. Palm Guard stopped.'); return; }
  toast(why === 'ola' ? 'Out of ola. The beetles won this round.' : 'The palms were lost this round.');
  var P = PLACES.palmGuard, q = at(P, 0, -3);
  teleport(walkable(q.x, q.z) ? { x: q.x, z: q.z, face: P.face } : { x: P.x, z: P.z, face: P.face });
  setTimeout(function () { toast('Try again at the Palm Guard post'); }, 2300);
}
function hurtPlayer(b) {
  var L = crb.L; if (!L.hurt) return;
  crb.ola = Math.max(0, crb.ola - L.hurt);
  var h = $('hurt'); h.classList.add('on'); setTimeout(function () { h.classList.remove('on'); }, 280);
  var dx = px - b.x, dz = pz - b.z, d = Math.hypot(dx, dz) || 1, nx = px + dx / d * 2.4, nz = pz + dz / d * 2.4;
  if (walkable(nx, nz)) { px = nx; pz = nz; }
  if (hOff <= 0.001) vy = 5;
  if (crb.ola <= 0) palmGuardLose('ola'); else toast('Ola −' + L.hurt);
}
function endDive(b) { crb.dive = Math.max(0, crb.dive - 1); b.st = 'fly'; b.t = 0; b.tgt = fleePoint(b); }
function crbUpdate(dt) {
  if (!crb.on) return;
  var L = crb.L, ch = crbChest(), live = 0, dying = 0;
  crb.cd = Math.max(0, crb.cd - dt); crb.swing = Math.max(0, crb.swing - dt);
  crb.beetles.forEach(function (b) {
    if (!crb.on) return;
    b.flash = Math.max(0, b.flash - dt);
    if (b.st === 'gone') return;
    if (b.st === 'dead') {
      dying++; var gy = Math.max(0, groundY(b.x, b.z)) + 0.2;
      if (b.y > gy) { b.vy -= 20 * dt; b.y = Math.max(gy, b.y + b.vy * dt); } else { b.t += dt; if (b.t > 1.4) b.st = 'gone'; }
      return;
    }
    live++;
    if (b.delay > 0) { b.delay -= dt; return; }
    b.t += dt;
    var sp = L.speed * (b.alpha ? 0.85 : 1);
    if (b.st === 'fly') {
      if (moveTo(b, b.tgt, sp, dt)) { var pl = pickPalm(); if (pl && Math.random() < 0.6) { b.st = 'toPalm'; b.palm = pl; pl.borers++; var a = Math.random() * 6.28; b.tgt = { x: pl.x + Math.cos(a) * 0.5, y: pl.top - 0.15, z: pl.z + Math.sin(a) * 0.5 }; } else b.tgt = crbWaypoint(); }
      if (L.charge > 0 && crb.dive < L.maxDive && dist(b.x, b.z, px, pz) < 14 && Math.random() < L.charge * dt) { leavePalm(b); b.st = 'windup'; b.t = 0; crb.dive++; }
    } else if (b.st === 'toPalm') {
      if (b.palm.hp <= 0) { leavePalm(b); b.st = 'fly'; b.tgt = crbWaypoint(); }
      else if (moveTo(b, b.tgt, sp, dt)) { b.st = 'bore'; b.t = 0; b.dur = 6 + Math.random() * 3; }
    } else if (b.st === 'bore') {
      b.palm.hp = Math.max(0, b.palm.hp - L.bore * (b.alpha ? 1.5 : 1) * dt); tintPalm(b.palm);
      if (b.t > b.dur || b.palm.hp <= 0) { leavePalm(b); b.st = 'fly'; b.tgt = crbWaypoint(); }
    } else if (b.st === 'windup') {   // hovers and flashes red before diving: the tell to dodge or swat
      b.face = Math.atan2(px - b.x, pz - b.z);
      if (b.t > 0.7) { b.st = 'dive'; b.t = 0; b.tgt = { x: ch.x, y: ch.y, z: ch.z }; }
    } else if (b.st === 'dive') {
      var arrived = moveTo(b, b.tgt, sp * 2.3, dt), dx = b.x - ch.x, dy = b.y - ch.y, dz = b.z - ch.z;
      if (dx * dx + dy * dy + dz * dz < 1.7) { endDive(b); hurtPlayer(b); }
      else if (arrived || b.t > 2.5) endDive(b);
    } else if (b.st === 'stun') {
      b.y = Math.max(Math.max(0, groundY(b.x, b.z)) + 0.6, b.y - 1.2 * dt);
      if (b.t > 1) { b.st = 'fly'; b.t = 0; b.tgt = fleePoint(b); }
    }
  });
  if (!crb.on) return;
  if (!live && !dying) { palmGuardWin(); return; }
  if (kaimuPalms.every(function (p) { return p.hp <= 0; })) { palmGuardLose('palms'); return; }
  if (areaAt(px) !== AREAS.puna || dist(px, pz, PLACES.kaimu.x, PLACES.kaimu.z) > 110) { palmGuardLose('left'); return; }
  renderCrbHud();
}
// Swat reach: 3.4 m sideways, and from 1.8 m below to 2.4 m above Iziah's chest. Jumping lifts the reach.
function swatTarget() {
  if (!crb.on) return null;
  var ch = crbChest(), best = null, bd = 1e9, high = null;
  crb.beetles.forEach(function (b) {
    if (!crbLive(b) || b.delay > 0) return;
    var hd = dist(px, pz, b.x, b.z), dy = b.y - ch.y;
    if (hd > 3.4 + (perk('reach') || 0)) return;
    if (dy > 2.4 || dy < -1.8) { if (!high) high = b; return; }
    if (hd < bd) { bd = hd; best = b; }
  });
  return best ? { b: best } : high ? { high: high } : null;
}
function swat(b) {
  crb.cd = 0.4; crb.swing = 0.25; heading = Math.atan2(b.x - px, b.z - pz); placePlayer();
  var ch = crbChest(); swatRing.position.set(px + Math.sin(heading) * 1.1, ch.y, pz + Math.cos(heading) * 1.1); swatRing.rotation.set(0, heading, 0);
  b.hp--; b.flash = 0.15;
  if (b.st === 'windup' || b.st === 'dive') crb.dive = Math.max(0, crb.dive - 1);
  leavePalm(b);
  if (b.hp <= 0) { b.st = 'dead'; b.vy = 2; b.t = 0; roosterEvent('beetle'); return; }
  var dx = b.x - px, dz = b.z - pz, d = Math.hypot(dx, dz) || 1, push = b.alpha ? 0.6 : 1.5;
  b.x += dx / d * push; b.z += dz / d * push;
  if (b.alpha) { if (b.st === 'windup' || b.st === 'dive' || b.st === 'bore' || b.st === 'toPalm') { b.st = 'fly'; b.tgt = fleePoint(b); } }   // the alpha shrugs off the stun
  else { b.st = 'stun'; b.t = 0; }
}
function pips(b) { var s = ''; for (var i = 0; i < b.hp0; i++) s += i < b.hp ? '●' : '○'; return s; }
var crbHudKey = '', crbBarW = '';
function renderCrbHud() {
  if (!crb.on) return;
  var left = crb.beetles.filter(crbLive).length, standing = kaimuPalms.filter(function (p) { return p.hp > 0; }).length, hp = 0;
  kaimuPalms.forEach(function (p) { hp += p.hp; }); var wPct = Math.round(hp / (kaimuPalms.length || 1)) + '%'; if (wPct !== crbBarW) { crbBarW = wPct; $('crb-palms').style.width = wPct; }
  var key = crb.id + '|' + left + '|' + crb.ola + '|' + standing; if (key === crbHudKey) return; crbHudKey = key;
  $('crb-title').textContent = 'Palm Guard · ' + crb.L.name;
  $('crb-left').textContent = 'Beetles left: ' + left + ' of ' + crb.beetles.length;
  $('crb-pcount').textContent = 'Palms standing: ' + standing + ' of ' + kaimuPalms.length;
  var o = $('crb-ola'), hearts = ''; for (var i = 0; i < crb.ola0; i++) hearts += i < crb.ola ? '♥' : '♡';
  o.hidden = !crb.L.hurt; o.textContent = 'Ola ' + hearts; o.setAttribute('aria-label', 'Ola ' + crb.ola + ' of ' + crb.ola0);
}
function crbDraw(tt, dt) {
  pgBang.visible = !crbWon() && !crb.on && !cs;
  crbPileG.visible = crb.on || !save.crb.pileBagged;
  swatRing.visible = crb.on && crb.swing > 0.1;
  if (!crb.on) { kaimuPalms.forEach(function (p) { if (p.hp < 100) { p.hp = Math.min(100, p.hp + 4 * dt); tintPalm(p); } }); return; }
  crb.beetles.forEach(function (b, i) {
    var g = b.m.g; g.visible = b.st !== 'gone'; if (!g.visible) return;
    var flying = b.st === 'fly' || b.st === 'toPalm' || b.st === 'stun', bob = flying ? Math.sin(tt * 6 + i) * 0.12 : 0, shake = b.st === 'bore' ? Math.sin(tt * 40 + i) * 0.04 : 0;
    g.position.set(b.x + shake, b.y + bob, b.z); g.rotation.set(b.st === 'dive' ? 0.5 : 0, b.face, b.st === 'dead' ? Math.PI : 0);
    var still = b.st === 'bore' || b.st === 'dead' || b.delay > 0, flap = still ? 0 : Math.sin(tt * 38 + i) * 0.7;
    b.m.wings[0].rotation.z = flap; b.m.wings[1].rotation.z = -flap; b.m.wings[0].visible = b.m.wings[1].visible = !still;
    b.m.mat.emissive.setHex(b.flash > 0 ? 0x777777 : b.st === 'windup' && Math.sin(tt * 30) > 0 ? 0xb3262b : 0x000000);
    var k = b.st === 'dead' ? Math.max(0.05, 1 - Math.max(0, b.t - 0.5)) : 1; g.scale.set(b.s * k, b.s * k, b.s * k);
  });
}
function openPalmGuardMenu() {
  var list = $('crb-levels'); list.innerHTML = '';
  if (isNight() && NL.palm) { var nn = document.createElement('p'); nn.className = 'meta'; nn.textContent = NL.palm; list.appendChild(nn); }   // v1.7
  ['easy', 'normal', 'hard'].forEach(function (id) {
    var L = PG_LEVELS[id]; if (!L) return;
    var row = document.createElement('div'), info = document.createElement('div'), nm = document.createElement('b'), d = document.createElement('small'), ef = document.createElement('span');
    row.className = 'shop-item'; nm.textContent = L.name; d.textContent = L.desc; ef.className = 'ef';
    ef.textContent = save.crb.won[id] ? 'Won · best ' + (save.crb.best[id] || 0) + ' of ' + kaimuPalms.length + ' palms saved · replays +5 KC' : 'First win: +' + L.reward + ' KC, plus 2 KC for each palm saved';
    info.appendChild(nm); info.appendChild(d); info.appendChild(ef); row.appendChild(info);
    var bt = document.createElement('div'), btn = document.createElement('button'); bt.className = 'shop-btns';
    btn.type = 'button'; btn.className = 'btn alt'; btn.textContent = 'Play ' + L.name; btn.setAttribute('data-level', id);
    btn.addEventListener('click', function () { startPalmGuard(id); }); bt.appendChild(btn); row.appendChild(bt); list.appendChild(row);
  });
  openOverlay('crb');
  setTimeout(function () { var f = document.querySelector('[data-level="' + (save.crb.last || 'normal') + '"]'); if (f) f.focus(); }, 30);
}
// Field notes: real-world facts with sources (story.js fieldNotes). Re-readable from the Bag.
var pendingNote = null, pendingScene = null;
function openNote(id) {
  var N = NOTES[id]; if (!N) return;
  save.notes[id] = true; persist();
  $('note-h').textContent = N.title; $('note-sub').textContent = N.sub || '';
  var body = $('note-body'); body.innerHTML = '';
  N.paras.forEach(function (t) { var p0 = document.createElement('p'); p0.textContent = t; body.appendChild(p0); });
  var fig = $('note-fig'), AR = window.KHPA_ART || {};   // v2.7: a note can carry one of the KHPA images
  if (fig) { var im = N.img && AR[N.img]; fig.hidden = !im; if (im) { fig.querySelector('img').src = im.uri; fig.querySelector('img').alt = im.alt; fig.querySelector('figcaption').textContent = N.credit || ''; } }
  var src = $('note-src'); src.innerHTML = ''; src.appendChild(document.createTextNode('Sources: '));
  (N.sources || []).forEach(function (sr, i) { if (i) src.appendChild(document.createTextNode(' · ')); var a = document.createElement('a'); a.href = sr.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = sr.label; src.appendChild(a); });
  openOverlay('note'); setTimeout(function () { $('note-close').focus(); }, 30);
}
// Objective beacon (gold column over the current story target)
var beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 70, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.32, fog: false, side: THREE.DoubleSide }));
scene.add(beacon);

