/* ============================== PLACES & BUILDINGS ============================== */
var PLACES = {}, roadLines = [];
function addPlace(name, area, lx, z, face) { PLACES[name] = { name: name, area: area, x: AREAS[area].ox + lx, z: z, face: face || 0 }; return PLACES[name]; }
function faceToward(p, t) { p.face = Math.atan2(t.x - p.x, t.z - p.z); return p; }
function findGround(x0, z0, ok) {
  if (ok(x0, z0)) return [x0, z0];
  for (var r = 4; r < 160; r += 4) for (var a = 0; a < 6.283; a += 0.4) { var x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (ok(x, z)) return [x, z]; }
  return [x0, z0];
}
function at(p, r, f) { var R = rightOf(p.face), F = fwdOf(p.face); return { x: p.x + R.x * r + F.x * f, z: p.z + R.z * r + F.z * f }; }

// Puna
var HUB = addPlace('hub', 'puna', 60, -80, 0);
var NURSERY = { x: HUB.x + 14, z: HUB.z + 10 };
faceToward(addPlace('readingRoom', 'puna', 14, -50), HUB);
faceToward(addPlace('emporium', 'puna', 26, -116), HUB);
(function () {
  faceToward(addPlace('kaimu', 'puna', KAIMU[0], KAIMU[1]), HUB);
  var k = findGround(150, 30, function (x, z) { var h = punaH(x, z); return h > 4 && h < 30 && !punaLava(x, z); });
  faceToward(addPlace('karas', 'puna', k[0], k[1]), HUB);
  var g = findGround(118, -322, function (x, z) { var h = punaH(x, z); return h > 3 && h < 40; });
  addPlace('hiloRoad', 'puna', g[0], g[1], 0);
})();
addPlace('punaSt', 'puna', -108, 5, Math.PI / 2);
addPlace('faithHouse', 'puna', -92, 18, -Math.PI / 2);
// Hilo
addPlace('hiloArrive', 'hilo', -30, -12, Math.PI);
addPlace('hiloBus', 'hilo', -16, -4, Math.PI);
addPlace('hiloBay', 'hilo', -50, -80, Math.PI);
addPlace('goldenBar', 'hilo', -10, bayZ(-10) + 24, Math.atan2(0.0032 * -10, -1));
addPlace('hiloOffice', 'hilo', -62, bayZ(-62) + 50, Math.atan2(0.0032 * -62, -1));
addPlace('mokuola', 'hilo', MOKUOLA_L.x, MOKUOLA_L.z, Math.PI);
addPlace('kamStatue', 'hilo', 112, bayZ(112) + 34, Math.PI);   // v1.3: Kamehameha I statue, Wailoa, facing Hilo Bay
addPlace('hiloBus19', 'hilo', -46, 10, Math.PI);
addPlace('honolii', 'hilo', -255, bayZ(-255) + 18, Math.PI);   // Honoliʻi, stylised: up the coast from downtown
// Honokaʻa
addPlace('honArrive', 'honokaa', 12, 50, Math.PI);
addPlace('honBus', 'honokaa', 26, 56, Math.PI);
addPlace('honTheatre', 'honokaa', -40, 64, Math.PI);
addPlace('honLookout', 'honokaa', COVE_X, cliffZ(COVE_X) + 72, Math.PI);
addPlace('honCove', 'honokaa', COVE_X, cliffZ(COVE_X) + 3, Math.PI);
// v1.0: Savy Studio, Master Mason's mill and Mariell and Mahi's hula lot (Puna); the Highway 11 stop (Hilo); Kīlauea
addPlace('savyStudio', 'puna', -92, -34, -Math.PI / 2);
(function () {
  var m = findGround(56, -205, function (x, z) { var h = punaH(x, z); return h > 5 && h < 40 && !punaLava(x, z); });
  addPlace('masonMill', 'puna', m[0], m[1], Math.PI / 2);
  var hl = findGround(182, -42, function (x, z) { var h = punaH(x, z); return h > 3 && h < 5.5 && !punaLava(x, z); });
  addPlace('hulaLot', 'puna', hl[0], hl[1], Math.PI / 2);   // faces the ocean
})();
addPlace('hiloBus11', 'hilo', -4, 22, Math.PI);
addPlace('volArrive', 'volcano', 0, 205, Math.PI);
addPlace('volBus', 'volcano', 14, 210, Math.PI);
addPlace('volHeli', 'volcano', -46, 192, Math.PI);
addPlace('volObs', 'volcano', -158, -62, -Math.PI / 2);   // v1.5: Pae ʻĀina Observatory on the west rim, deck toward the caldera   // v1.4: Ko Hawaiʻi Pae ʻĀina helipad
addPlace('volOverlook', 'volcano', VOL_C.x, VOL_C.z + VOL_R + 9, Math.PI);
addPlace('volSteam', 'volcano', 95, 110, Math.PI);
// v2.3 Chapter 4: Ka Lae, and the Highway 11 bus there from Hilo
addPlace('hiloBusKalae', 'hilo', 14, 24, Math.PI);
addPlace('kalArrive', 'kalae', 10, 118, Math.PI);
addPlace('kalBus', 'kalae', 24, 124, Math.PI);
addPlace('kalLonghouse', 'kalae', -30, -60, Math.PI);   // faces the point (forward = -z = toward the sea)
addPlace('kalDigester', 'kalae', 26, -44, Math.PI);
addPlace('kalPoint', 'kalae', 0, -150, Math.PI);
addPlace('kalSchool', 'kalae', -58, -82, Math.PI / 2);   // v2.5 Hale Kula (west side of the kauhale, facing it)
addPlace('kalMachine', 'kalae', 42, -58, Math.PI);   // v2.5 the hot water and lights machine, beside the digester
addPlace('kalAqua', 'kalae', -10, -90, Math.PI);   // v2.5 aquaponics
addPlace('kalReef', 'kalae', -70, -146, Math.PI);   // v2.5 the reef steps below the point (snorkel)
addPlace('moaGym', 'hilo', 200, bayZ(200) + 30, Math.atan2(0.0032 * 200, -1));   // v2.5 Hilo Moa Gym, Banyan Drive (well clear of the Kamehameha I statue at Wailoa)
// v1.6: hula groups practicing around the island (story.js hulaGroups). Registered here, before the trees, so the forest leaves
// them room; each group is nudged onto clear, level ground once the buildings are up (see HULA GROUPS below).
var HULA_GROUPS = ((STORY && STORY.hulaGroups) || []).filter(function (h) { return PLACES[h.at] && AREAS[h.area] && h.off; });
HULA_GROUPS.forEach(function (h) { var a = PLACES[h.at], q = at(a, h.off[0], h.off[1]); faceToward(addPlace(h.id, h.area, q.x - AREAS[h.area].ox, q.z), a); });

var roofGeo = new THREE.ConeGeometry(0.7071, 1, 4); roofGeo.rotateY(Math.PI / 4);
function building(p, w, h, d, wall, roof, door, text, labelW) {
  var g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z) - 0.4, p.z); g.rotation.y = p.face;
  var b = box(w, h + 0.8, d, wall); b.position.y = (h + 0.8) / 2; g.add(b);
  if (roof) { var r = new THREE.Mesh(roofGeo, mat(roof)); r.scale.set(w * 1.12, h * 0.45, d * 1.12); r.position.y = h + 0.8 + h * 0.225; g.add(r); }
  var dr = box(w * 0.18, h * 0.6, 0.3, door || 0xd4af37); dr.position.set(0, h * 0.3 + 0.4, d / 2 + 0.1); g.add(dr);
  [-1, 1].forEach(function (sd) { var wn = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16, h * 0.22, 0.14), WIN_MAT); wn.position.set(sd * w * 0.3, h * 0.55 + 0.4, d / 2 + 0.08); g.add(wn); });   // v1.7: windows that glow at night
  if (text) { var l = label(text, labelW || 30); l.position.y = h * 1.7 + 4; g.add(l); }
  scene.add(g);
  colliders.push({ x: p.x, z: p.z, face: p.face, hw: w / 2 + 0.6, hd: d / 2 + 0.6, r: Math.hypot(w, d) / 2 + 1.5, h: roof ? h * 1.45 + 1 : h + 0.6 });   // v3.5 h: how tall it is for the camera
  p.door = at(p, 0, d / 2 + 2.5); p.size = [w, h, d];
  return g;
}
function ribbon(pts, width, color, lift) {
  var pos = [], idx = [];
  for (var i = 0; i < pts.length; i++) {
    var p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)];
    var tx = q[0] - o[0], tz = q[1] - o[1], l = Math.hypot(tx, tz) || 1, nx = -tz / l * width / 2, nz = tx / l * width / 2;
    var ax = p[0] + nx, az = p[1] + nz, bx = p[0] - nx, bz = p[1] - nz;
    pos.push(ax, groundY(ax, az) + lift, az, bx, groundY(bx, bz) + lift, bz);
    if (i > 0) { var k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  pts.w = width; roadLines.push(pts);   // v2.7: keep the width so grass and sites can stay off the pavement
}
function densify(pts, step) {
  var out = [];
  for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(dist(a[0], a[1], b[0], b[1]) / step)); for (var k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  out.push(pts[pts.length - 1]); return out;
}
function signPost(p, text, w) {
  var g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z), p.z);
  var post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.2, 6), mat(0x5b4028)); post.position.y = 1.6; g.add(post);
  var l = label(text, w || 14); l.position.y = 4; g.add(l); scene.add(g); return g;
}


// Painted lettering on a flat panel (bus and helicopter livery, signs painted on things). font uses {px} for the size.
function paintPanel(text, w, h, fg, bg, font) {   // the lettering shrinks to fit the panel's width
  var c = document.createElement('canvas'); c.width = 1024; c.height = Math.max(8, Math.round(1024 * h / w)); var x = c.getContext('2d');
  var px = Math.round(Math.min(c.height * 0.62, c.width * 0.62)); x.font = font.replace('{px}', px);
  var tw = x.measureText(text).width; if (tw > c.width * 0.92) { px = Math.floor(px * c.width * 0.92 / tw); }
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg; x.font = font.replace('{px}', px); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, c.width / 2, c.height * 0.54);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
}
// v4.0: a name mounted on a wall or hung from a ceiling: a flat painted panel with a gold edge (faces +z). Inside rooms these
// replace the floating name labels, which crowded the view in small rooms.
function wallSign(text, w, h, fg, bg) {
  var g = new THREE.Group(), p = paintPanel(text, w, h, fg || '#f6efdc', bg || '#1f3557', 'bold {px}px Georgia'); p.material.toneMapped = false; p.position.z = 0.03; g.add(p);
  var f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.04), new THREE.MeshLambertMaterial({ color: 0xd4af37, emissive: 0x3a2c08 })); g.add(f);
  return g;
}
// v1.3: a Ko Hawaiʻi Pae ʻĀina bus parked at every bus stop (instead of a sign). It sits just behind the stop with its door side
// toward you; the destination shows on the front and back. It blocks walking like a building.
function kingdomBus(p, dest) {
  var q = at(p, 0, -4.8), g = new THREE.Group(); g.position.set(q.x, groundY(q.x, q.z), q.z); g.rotation.y = p.face;
  var cream = 0xf3e2c4, navy = 0x14233a, gold = 0xd4af37;
  var body = box(10, 2.7, 2.6, cream); body.position.y = 2.0; g.add(body);
  var skirt = box(10.05, 0.7, 2.65, navy); skirt.position.y = 0.95; g.add(skirt);
  var stripe = box(10.06, 0.16, 2.66, gold); stripe.position.y = 1.38; g.add(stripe);
  var roof = box(9.6, 0.25, 2.4, 0xe6d2ae); roof.position.y = 3.45; g.add(roof);
  var win = box(8.2, 0.85, 2.64, 0x1d2b3a); win.position.set(-0.4, 2.55, 0); g.add(win);
  [-1, 1].forEach(function (end) {   // windshield and rear window
    var ws = box(0.06, 1.1, 2.2, 0x1d2b3a); ws.position.set(end * 5.01, 2.5, 0); g.add(ws);
  });
  var door = box(1.1, 2.1, 0.06, 0x2a3a4a); door.position.set(3.6, 1.55, 1.31); g.add(door);
  [[-3.3, 1.3], [3.3, 1.3], [-3.3, -1.3], [3.3, -1.3]].forEach(function (w) { var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 14), mat(0x1f1f22)); wh.rotation.x = Math.PI / 2; wh.position.set(w[0], 0.5, w[1]); g.add(wh); });
  var paint = paintPanel;
  [1, -1].forEach(function (sd) {   // KO HAWAIʻI PAE ʻĀINA on both sides
    var side = paint('KO HAWAIʻI PAE ʻĀINA', 7.4, 0.62, '#d4af37', '#14233a', 'bold {px}px Georgia'); side.position.set(-0.6, 1.75, sd * 1.315); if (sd < 0) side.rotation.y = Math.PI; g.add(side);
  });
  [1, -1].forEach(function (end) {   // destination boards, front and back
    var d = paint(dest, 2.0, 0.42, '#ffd34d', '#111111', 'bold {px}px system-ui, sans-serif'); d.position.set(end * 5.035, 3.17, 0); d.rotation.y = end * Math.PI / 2; g.add(d);
  });
  scene.add(g);
  colliders.push({ x: q.x, z: q.z, face: p.face, hw: 5.2, hd: 1.45, r: 5.6, bus: dest });
  p.size = [10, 3, 3]; return g;
}

// --- Puna: the Trading Post (Puna's community center) and the native seedling nursery
(function hub() {
  var g = new THREE.Group(); g.position.set(HUB.x, groundY(HUB.x, HUB.z), HUB.z);
  var a = box(10, 5, 8, 0xf1e6c5); a.position.set(-8, 2.5, 0); g.add(a);
  var b = box(10, 5, 8, 0xf1e6c5); b.position.set(8, 2.5, 4); g.add(b);
  var r1 = new THREE.Mesh(new THREE.ConeGeometry(8, 3, 4), mat(0xb3262b)); r1.position.set(-8, 6.5, 0); r1.rotation.y = Math.PI / 4; g.add(r1);
  var r2 = new THREE.Mesh(new THREE.ConeGeometry(8, 3, 4), mat(0xd4af37)); r2.position.set(8, 6.5, 4); r2.rotation.y = Math.PI / 4; g.add(r2);
  var l = label('Trading Post', 26); l.position.set(0, 14, 0); g.add(l); scene.add(g);
  colliders.push({ x: HUB.x - 8, z: HUB.z, face: 0, hw: 5.6, hd: 4.6, r: 9 }, { x: HUB.x + 8, z: HUB.z + 4, face: 0, hw: 5.6, hd: 4.6, r: 9 });
  var nu = new THREE.Group(); nu.position.set(NURSERY.x, groundY(NURSERY.x, NURSERY.z), NURSERY.z);
  var t = box(6, 1.2, 2.5, 0x6b4a2b); t.position.y = 0.6; nu.add(t);
  for (var i = 0; i < 5; i++) { var p = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 5), mat(0x3f9a4a)); p.position.set(-2 + i, 1.9, 0); nu.add(p); }
  var nl = label('Native Seedling Nursery', 30); nl.position.set(0, 8, 0); nu.add(nl); scene.add(nu);
})();
// --- Puna: KHPA Reading Room, Emporium (Kula Mele), Kaimū, KaRas bake stand, Puna St, Highway 130 to Hilo
building(PLACES.readingRoom, 12, 6, 9, 0xf1e6c5, 0x1f3557, 0xd4af37, 'KHPA Reading Room', 30);
(function emporium() {
  var p = PLACES.emporium; building(p, 16, 7, 11, 0xf3e2c4, 0xb3262b, 0x2f6b3a, 'Emporium · Kula Mele', 34);
  [-4.5, 4.5].forEach(function (r) {   // artisan tables out front
    var q = at(p, r, 9), t = box(4, 1, 2, 0x6b4a2b); t.position.set(q.x, groundY(q.x, q.z) + 0.5, q.z); t.rotation.y = p.face; scene.add(t);
    var cloth = box(4.2, 0.1, 2.2, r < 0 ? 0xd4af37 : 0x2f6b3a); cloth.position.set(q.x, groundY(q.x, q.z) + 1.05, q.z); cloth.rotation.y = p.face; scene.add(cloth);
  });
})();
var kaimuPalms = [];   // the Kaimū coconut palms (niu), defended in Palm Guard
(function kaimu() {
  var p = PLACES.kaimu, g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z) - 0.2, p.z); g.rotation.y = p.face;
  [[-4, -3], [4, -3], [-4, 3], [4, 3]].forEach(function (q) { var post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.6, 6), mat(0x6b4a2b)); post.position.set(q[0], 1.8, q[1]); g.add(post); });
  var roof = new THREE.Mesh(roofGeo, mat(0xb08d57)); roof.scale.set(10.5, 3.2, 8.5); roof.position.y = 5.2; g.add(roof);   // thatched hale roof
  var bench = box(6, 0.4, 1, 0x8a6a45); bench.position.set(0, 0.8, -1); g.add(bench);
  var l = label('Kaimū · Kalapana', 26); l.position.y = 10; g.add(l); scene.add(g); p.size = [9, 4, 7];
  // Young coconut palms on the new black sand, low enough to defend in Palm Guard. Each has its own frond colour for damage.
  var trunkM = mat(0x7a6448), fr = mulberry32(5);
  for (var i = 0; i < 9; i++) {
    var a = i / 9 * 6.283 + fr(), r = 12 + fr() * 14, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, y = groundY(x, z);
    if (y < 1) continue;
    var hgt = 3.4 + fr() * 1.8, frondM = windify(mat(0x3f8a3a), 0.16), palm = new THREE.Group(); palm.position.set(x, y, z); palm.rotation.set((fr() - 0.5) * 0.25, fr() * 6.28, (fr() - 0.5) * 0.25);
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, hgt, 6), trunkM); tr.position.y = hgt / 2; palm.add(tr);
    for (var f = 0; f < 6; f++) { var leaf = box(0.35, 0.08, 3.2, 0x3f8a3a); leaf.material = frondM; leaf.position.set(0, hgt, 0); leaf.rotation.set(0.55, f * 1.047, 0); leaf.translateZ(1.4); palm.add(leaf); }
    scene.add(palm); kaimuPalms.push({ x: x, z: z, top: y + hgt, mat: frondM, hp: 100, borers: 0, g: palm, h: hgt });   // v3.0: g and h for the niu
  }
})();
(function karasStand() {
  var p = PLACES.karas, g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z) - 0.2, p.z); g.rotation.y = p.face;
  var counter = box(6, 1.3, 1.6, 0xf3e2c4); counter.position.set(0, 0.65, 0); g.add(counter);
  var top = box(6.4, 0.15, 1.9, 0x8a6a45); top.position.set(0, 1.35, 0); g.add(top);
  [[-2.9, -0.6], [2.9, -0.6]].forEach(function (q) { var post = box(0.2, 3.4, 0.2, 0x6b4a2b); post.position.set(q[0], 1.7, q[1]); g.add(post); });
  [0xb3262b, 0xd4af37, 0x2f6b3a].forEach(function (c, i) { var stripe = box(2.2, 0.12, 2.6, c); stripe.position.set(-2.2 + i * 2.2, 3.45, 0); stripe.rotation.x = -0.12; g.add(stripe); });
  for (var i = 0; i < 4; i++) { var loaf = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), mat(0xb7793d)); loaf.scale.set(1.4, 0.7, 1); loaf.position.set(-1.8 + i * 1.2, 1.6, 0.2); g.add(loaf); }
  var l = label('KaRas Freshly Baked', 26); l.position.y = 7; g.add(l); scene.add(g);
  colliders.push({ x: p.x, z: p.z, face: p.face, hw: 3.4, hd: 1.1, r: 4.5 });
  p.door = at(p, 0, 3); p.size = [6, 3, 2];
})();
ribbon(densify([[-112, -60], [-110, 0], [-106, 40], [-104, 90]], 4), 6, 0x3d3a37, 0.12);
(function kalapanaRoad() { var k = at(PLACES.karas, 0, 7), m = at(PLACES.kaimu, 0, 16); ribbon(densify([[HUB.x + 10, HUB.z + 14], [110, -20], [k.x, k.z], [m.x, m.z]], 5), 6, 0x3d3a37, 0.12); })();
signPost(PLACES.punaSt, 'Puna St', 14);
building(PLACES.faithHouse, 10, 5, 9, 0x8fb59a, 0x9c3b2e, 0xf6efdc, null);
var gateBar = null;
(function road130() {
  var p = PLACES.hiloRoad;
  ribbon(densify([[HUB.x - 4, HUB.z - 14], [80, -160], [100, -240], [p.x, p.z + 4]], 5), 7, 0x3d3a37, 0.12);
  var g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z), p.z); g.rotation.y = p.face;
  [-5, 5].forEach(function (r) { var post = box(0.6, 3, 0.6, 0xf6efdc); post.position.set(r, 1.5, 0); g.add(post); });
  gateBar = box(10, 0.5, 0.4, 0xb3262b); gateBar.position.y = 2.2; g.add(gateBar);
  scene.add(g); kingdomBus({ x: at(p, 9, 2).x, z: at(p, 9, 2).z, face: p.face }, 'HILO'); p.size = [10, 3, 1];
})();

// --- Hilo: streets, Bayfront shops, Keawe St with the KHPA Office, Wailuku River bridge, Mokuola, bus stop
function hp(lx, z) { return { x: HILO_OX + lx, z: z }; }
(function hiloTown() {
  var kam = [], kea = [], hwy = [];
  for (var x = -145; x <= 62; x += 5) kam.push([HILO_OX + x, bayZ(x) + 14]);
  for (var x2 = -140; x2 <= 22; x2 += 5) kea.push([HILO_OX + x2, bayZ(x2) + 40]);
  ribbon(kam, 8, 0x3d3a37, 0.12); ribbon(kea, 7, 0x3d3a37, 0.12);
  for (var z = 290; z >= bayZ(-25) + 14; z -= 5) hwy.push([HILO_OX - 25, z]);
  ribbon(hwy, 8, 0x3d3a37, 0.12);
  var cols = [0xe8d5b0, 0xb9d3c2, 0xe6b8a2, 0xc9c3e0, 0xf0e3a8, 0xa9c8d8, 0xe2c6d0];
  function shop(lx, off, i) {
    var s = 0.0032 * lx, p = { x: HILO_OX + lx, z: bayZ(lx) + off, face: Math.atan2(s, -1) };
    building(p, 12, 6 + (i % 3), 8, cols[i % cols.length], null, 0x3d3a37, null);
    var aw = box(12.4, 0.3, 2.2, i % 2 ? 0xb3262b : 0x2f6b3a), q = at(p, 0, 5); aw.position.set(q.x, groundY(q.x, q.z) + 3.6, q.z); aw.rotation.y = p.face; scene.add(aw);
  }
  [-130, -115, -100, -85, -70, -55, -40, 5, 20, 35, 50].forEach(function (x, i) { shop(x, 24, i); });
  (function goldenBar() {
    var p = PLACES.goldenBar; building(p, 12, 6, 8, 0xd4af37, null, 0x14233a, 'Golden Shot Bar', 28);
    [0xb3262b, 0xd4af37, 0x2f6b3a].forEach(function (c, i) { var aw = box(4, 0.3, 2.4, c), q = at(p, -4 + i * 4, 5.1); aw.position.set(q.x, groundY(q.x, q.z) + 3.8, q.z); aw.rotation.y = p.face; scene.add(aw); });
    var bar = box(6, 1.2, 1, 0x6b4a2b), q2 = at(p, 0, 4.8); bar.position.set(q2.x, groundY(q2.x, q2.z) + 0.6, q2.z); bar.rotation.y = p.face; scene.add(bar);
  })();
  [-130, -115, -100, -85, -40, -10, 5].forEach(function (x, i) { shop(x, 50, i + 3); });
  building(PLACES.hiloOffice, 13, 7, 9, 0x1f3557, 0xd4af37, 0xd4af37, 'KHPA Office · 159 Keawe St', 38);
  // Wailuku River bridge and Mokuola footbridge
  var br = box(34, 0.6, 6, 0x8a8a8a); br.position.set(HILO_OX + WB_X, WB_H - 0.25, WB_Z); scene.add(br);
  var fb = box(5, 0.4, 42, 0x8a6a45); fb.position.set(HILO_OX + MOKUOLA_L.x, 1.5, -79); scene.add(fb);
  [['Hilo Bayfront', hp(-60, bayZ(-60) + 8), 26], ['Keawe St', hp(-105, bayZ(-105) + 33), 16], ['Wailuku River', hp(WB_X + 20, WB_Z - 6), 24], ['Mokuola', hp(MOKUOLA_L.x, MOKUOLA_L.z), 18]].forEach(function (s) { signPost(s[1], s[0], s[2]); });
  kingdomBus(PLACES.hiloBus, 'PUNA');
  var shelter = box(5, 0.3, 2.5, 0x2f6b3a), bq = at(PLACES.hiloBus, 3, -1.5); shelter.position.set(bq.x, groundY(bq.x, bq.z) + 3, bq.z); scene.add(shelter);
})();

// v2.3 Hilo: Kins Lei, Kinsley's keiki gymnastics studio on Keawe St. A lei of flowers across the front, and a mat beside it where
// three keiki tumble in the daytime (a cartwheel, a handstand, star jumps). The keiki are built the first time you come near.
var kinsKeiki = [], kinsT = 0;
// v2.8: Kins Lei is an indoor gym now: walls with a wide door, a sprung floor, a beam and a trampoline inside, and a roof that lifts
// away while you are inside (the camera looks down over the walls). Big coconut palms and kī planted all around it.
var KINS = { roof: null, inside: false, hw: 11, hd: 8, fy: 0 };
(function kinsLeiStudio() {
  var lx = 24, p = addPlace('kinsLei', 'hilo', lx, bayZ(lx) + 55, Math.atan2(0.0032 * lx, -1)), HW = KINS.hw, HD = KINS.hd, WH = 6.5, T = 0.4, RAMP = 5;
  var lo = 1e9, hi = -1e9; for (var r0 = -HW; r0 <= HW; r0 += 1) for (var f0 = -HD; f0 <= HD; f0 += 1) { var q0 = at(p, r0, f0), y0 = groundY(q0.x, q0.z); lo = Math.min(lo, y0); hi = Math.max(hi, y0); }
  var FY = hi + 0.15, rq = at(p, 0, HD + RAMP), ry = groundY(rq.x, rq.z); KINS.fy = FY; KINS.wh = WH;   // v3.5: the camera keeps under the wall tops inside
  KINS_DECK = { x: p.x - AREAS.hilo.ox, z: p.z, s: Math.sin(p.face), c: Math.cos(p.face), hw: HW, hd: HD, y: FY, ramp: RAMP, drop: Math.max(0, FY - ry) };   // the floor is level; a ramp runs down from the door
  var hall = new THREE.Group(); hall.position.set(p.x, FY, p.z); hall.rotation.y = p.face; scene.add(hall);
  var wallM = mat(0xfbeef2);
  var ph = FY - lo + 0.6, floor = box(HW * 2, ph, HD * 2, 0xc89a62); floor.position.y = -ph / 2; hall.add(floor);   // the floor on its plinth
  var ramp = box(5, 0.3, Math.hypot(RAMP, KINS_DECK.drop) + 0.4, 0xb08d57); ramp.position.set(0, -KINS_DECK.drop / 2 - 0.15, HD + RAMP / 2); ramp.rotation.x = Math.atan2(KINS_DECK.drop, RAMP); hall.add(ramp);
  function wall(cx, cz, w, d) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, WH, d), wallM); b.position.set(cx, WH / 2, cz); hall.add(b); var q = at(p, -cx, cz); colliders.push({ x: q.x, z: q.z, face: p.face, hw: Math.max(0.7, w / 2), hd: Math.max(0.7, d / 2), r: Math.max(w, d) / 2 + 1, h: WH, _gy: FY }); }   // thick enough that a running player can't slip through   // (the group's +x is at()'s −r)
  wall(0, -HD, HW * 2, T); wall(-HW, 0, T, HD * 2); wall(HW, 0, T, HD * 2);   // back and sides
  wall(-HW / 2 - 1.25, HD, HW - 2.5, T); wall(HW / 2 + 1.25, HD, HW - 2.5, T);   // the front, with a 5 m door in the middle
  var lintel = box(5, 1.2, T, 0x1fb5a8); lintel.position.set(0, WH - 0.6, HD); hall.add(lintel);
  var lq = at(p, 0, HD); camOnly.push({ x: lq.x, z: lq.z, face: p.face, hw: 2.7, hd: 0.6, r: 3.5, h: WH, bot: WH - 1.3, _gy: FY });   // v3.5 the camera doesn't pass through the lintel
  [-1, 1].forEach(function (sd) { [-4, 4].forEach(function (zz) { var wn = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.6, 2.6), WIN_MAT); wn.position.set(sd * (HW + 0.12), 3.3, zz); hall.add(wn); }); });   // windows that glow at night
  // inside (group x is mirrored from at(): the sprung floor sits at at(p, 5, -1)): the sprung floor, the beam, the trampoline, a mat, lei garlands
  var spring = box(9, 0.12, 9, 0x3b6fb6); spring.position.set(-5, 0.06, -1); hall.add(spring);
  var beam = box(6, 0.18, 0.3, 0xd9c7a3); beam.position.set(3, 0.95, -5.4); hall.add(beam);
  [-2.6, 2.6].forEach(function (o) { var leg = box(0.16, 0.9, 0.7, 0x2b2b30); leg.position.set(3 + o, 0.45, -5.4); hall.add(leg); });
  var tr = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.12, 20), mat(0x1fb5a8)); tr.position.set(7.2, 0.65, -2); hall.add(tr);
  var bed = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.14, 20), mat(0x1b1b1f)); bed.position.set(7.2, 0.67, -2); hall.add(bed);
  for (var lg = 0; lg < 4; lg++) { var tl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.65, 6), mat(0x2b2b30)); tl.position.set(7.2 + Math.cos(lg * 1.57) * 1.45, 0.32, -2 + Math.sin(lg * 1.57) * 1.45); hall.add(tl); }
  var pad = box(3, 0.25, 2, 0xff8fb1); pad.position.set(7, 0.12, 3.6); hall.add(pad);
  var fl = [0xff8fb1, 0xffd34d, 0xffffff, 0xff6f91], geo = new THREE.SphereGeometry(0.3, 8, 6);
  for (var i = 0; i <= 18; i++) { var sp = new THREE.Mesh(geo, mat(fl[i % 4])); sp.position.set(-8 + i * 16 / 18, 5 - Math.sin(i / 18 * Math.PI) * 1.4, -HD + 0.35); hall.add(sp); }   // the lei garland inside
  for (var j2 = 0; j2 <= 12; j2++) { var sp2 = new THREE.Mesh(geo, mat(fl[j2 % 4])); sp2.position.set(-3 + j2 * 0.5, WH - 1.4 - Math.sin(j2 / 12 * Math.PI) * 0.6, HD + 0.35); hall.add(sp2); }   // and over the door
  freezeG(hall);
  // the roof: lifts away while you are inside
  var roof = new THREE.Group(); roof.position.copy(hall.position); roof.rotation.y = p.face; scene.add(roof);
  [-1, 1].forEach(function (sd) { var rf = box(HW * 2 + 1.2, 0.35, HD + 1.2, 0x1fb5a8); rf.position.set(0, WH + 1.5, sd * HD / 2); rf.rotation.x = sd * 0.36; roof.add(rf); });
  var lb = label('Kins Lei Gymnastics · Keiki', 34); lb.position.y = WH + 5; roof.add(lb); freezeG(roof); KINS.roof = roof;
  var sl = label('Kins Lei Gymnastics', 22), sq = at(p, 0, HD + 0.5); sl.position.set(sq.x, FY + WH + 0.8, sq.z); scene.add(sl);
  p.door = at(p, 0, HD + RAMP + 1); p.size = [HW * 2, WH, HD * 2]; p.y0 = FY;
  // big coconut palms and kī all around (on clear ground, off the road)
  var trunkM = mat(0x7a6448), frondM = windify(mat(0x3f8a3a), 0.16), fr = mulberry32(28);
  [[-HW - 4, -HD - 3], [0, -HD - 4], [HW + 4, -HD - 3], [-HW - 5, 0], [HW + 5, 0], [-HW - 4, HD + 3], [HW + 4, HD + 3], [-HW - 9, -HD + 2], [HW + 9, -HD + 2], [-HW - 8, HD - 2], [HW + 8, HD - 2]].forEach(function (o) {
    var q = at(p, o[0], o[1]); if (!walkable(q.x, q.z) || onRoad(q.x, q.z, 1.5)) return; var y = groundY(q.x, q.z), hgt = 12 + fr() * 5, palm = new THREE.Group(); palm.position.set(q.x, y, q.z); palm.rotation.set((fr() - 0.5) * 0.18, fr() * 6.28, (fr() - 0.5) * 0.18);
    var trk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, hgt, 7), trunkM); trk.position.y = hgt / 2; palm.add(trk);
    for (var f = 0; f < 8; f++) { var leaf = box(0.6, 0.1, 5.2, 0x3f8a3a); leaf.material = frondM; leaf.position.set(0, hgt, 0); leaf.rotation.set(0.5, f * 0.785, 0); leaf.translateZ(2.3); palm.add(leaf); }
    for (var c = 0; c < 3; c++) { var nut = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 5), mat(0x6b5a2a)); nut.position.set(Math.cos(c * 2.1) * 0.4, hgt - 0.5, Math.sin(c * 2.1) * 0.4); palm.add(nut); }
    scene.add(palm); colliders.push({ x: q.x, z: q.z, face: 0, hw: 0.45, hd: 0.45, r: 0.8 }); KINS.palms = (KINS.palms | 0) + 1;
  });
  for (var k = 0; k < 28; k++) {   // kī all along the walls (none in front of the door)
    var side = k % 4, t = (Math.floor(k / 4) + 0.5) / 7, o2 = side === 0 ? [-HW + t * HW * 2, -HD - 1.4] : side === 1 ? [-HW - 1.4, -HD + t * HD * 2] : side === 2 ? [HW + 1.4, -HD + t * HD * 2] : [(t < 0.5 ? -HW + t * 2 * (HW - 3.5) : 3.5 + (t - 0.5) * 2 * (HW - 3.5)), HD + 1.4];
    var q2 = at(p, o2[0], o2[1]); if (!walkable(q2.x, q2.z) || onRoad(q2.x, q2.z, 0.8)) continue; var kg = kiPlant(q2.x, q2.z); kg.scale.set(1.4, 1.4, 1.4); freezeG(kg); KINS.ki = (KINS.ki | 0) + 1;
  }
})();
function kinsInside(x, z) { var p = PLACES.kinsLei; if (!p || areaAt(x).id !== 'hilo') return false; var dx = x - p.x, dz = z - p.z, f = dx * Math.sin(p.face) + dz * Math.cos(p.face), r = -dx * Math.cos(p.face) + dz * Math.sin(p.face); return Math.abs(r) < KINS.hw && Math.abs(f) < KINS.hd; }
// v3.1 Kona: Aliʻi Drive along Kailua Bay, the Kailua Pier, the kayak beach, the hale waʻa with a voyaging canoe at anchor and the
// kart track on its pad inland. Stylised, not to scale; the shops are made up. The monorail station is placed later (Chapter 6).
var KONA = { spots: {}, waa: null, karts: [] };
(function konaWorld() {
  var OX = KONA_OX, cz = function (x) { return konaCoast(x); }, P = function (id, lx, lz, face) { return addPlace(id, 'kona', lx, lz, face || 0); };
  // Aliʻi Drive along the shore, and a side road up to the kart track
  var ali = []; for (var x = -270; x <= 270; x += 15) ali.push([OX + x, cz(x) + 30]); ribbon(densify(ali, 5), 7, 0x3d3a37, 0.12);
  ribbon(densify([[OX + 10, cz(10) + 30], [OX + 14, 90], [OX + KART.x - KART.w - 14, KART.z]], 5), 6, 0x3d3a37, 0.12);
  P('konaTown', 0, 70, Math.PI); P('konaArrive', 24, cz(24) + 38, Math.PI);
  // shops along the inland side of the drive (made-up names)
  [[-200, 'Shave Ice', 0xf2d7c4], [-140, 'Kona Coffee', 0xe8dcc0], [200, 'Surf & Snorkel', 0xd9e6e2], [250, 'Poke Shop', 0xf0e2b8]].forEach(function (q, i) {
    var p = P('konaShop' + i, q[0], cz(q[0]) + 46, Math.PI); building(p, 9, 4.5, 7, q[2], 0x2f5d7a, 0xd4af37, q[1], 18);
  });
  // the Kailua Pier
  var z0 = cz(KPIER.x) + 6, z1 = z0 - KPIER.len, pg = new THREE.Group();
  var deck = box(KPIER.w * 2, 0.4, KPIER.len, 0x9a8a72); deck.position.set(OX + KPIER.x, KPIER.y - 0.2, (z0 + z1) / 2); pg.add(deck);
  for (var pz2 = z0 - 3; pz2 > z1; pz2 -= 6) [-1, 1].forEach(function (sd) { var pile = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 8, 6), mat(0x6b5a48)); pile.position.set(OX + KPIER.x + sd * (KPIER.w - 0.3), KPIER.y - 4.2, pz2); pg.add(pile); });
  [-1, 1].forEach(function (sd) { var rail = box(0.12, 0.12, KPIER.len, 0xd9d4c8); rail.position.set(OX + KPIER.x + sd * (KPIER.w - 0.1), KPIER.y + 0.9, (z0 + z1) / 2); pg.add(rail); });
  scene.add(pg);
  var pp = P('konaPier', KPIER.x, z0 + 3, Math.PI); signPost({ x: OX + KPIER.x + KPIER.w + 1.4, z: z0 + 2 }, 'Kailua Pier', 12);
  var fp = P('konaFish', KPIER.x, z1 + 4, Math.PI); KONA.spots.fish = { x: fp.x, z: fp.z };
  var bench = box(3, 0.4, 0.8, 0x8a6a45); bench.position.set(OX + KPIER.x + 1.6, KPIER.y + 0.45, z1 + 6); scene.add(bench);
  signPost({ x: OX + KPIER.x - KPIER.w + 0.4, z: z1 + 8 }, 'Fishing · Kailua Pier', 14);
  // the kayak beach: a rental hut and three kayaks on the sand
  var kx = 60, kp = P('konaKayak', kx, cz(kx) + 16, Math.PI); building(kp, 7, 3.4, 5, 0xf2e8d0, 0x1fb5a8, 0xd4af37, 'Kayaks · Kailua Bay', 18);
  [[-4, 0xf2c230], [0, 0xd2402f], [4, 0x1fb5a8]].forEach(function (q) { var ky = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mat(q[1])); ky.scale.set(0.45, 0.24, 2.1); ky.position.set(OX + kx + q[0], groundY(OX + kx + q[0], cz(kx) + 9) + 0.2, cz(kx) + 9); scene.add(ky); });
  KONA.spots.kayak = { x: kp.door.x, z: kp.door.z };
  // the hale waʻa (canoe house) and the waʻa kaulua at anchor off the beach
  var wx = 150, hp = P('konaSail', wx, cz(wx) + 16, Math.PI), hg = new THREE.Group(); hg.position.set(hp.x, groundY(hp.x, hp.z) - 0.2, hp.z); hg.rotation.y = hp.face;
  [[-5, -3], [5, -3], [-5, 3], [5, 3]].forEach(function (q) { var post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.8, 6), mat(0x6b4a2b)); post.position.set(q[0], 1.9, q[1]); hg.add(post); });
  var roof = new THREE.Mesh(roofGeo, mat(0xb08d57)); roof.scale.set(13, 3.4, 9); roof.position.y = 5.4; hg.add(roof);
  var hl = label('Hale waʻa · sailing', 22); hl.position.y = 10; hg.add(hl); scene.add(hg); colliders.push({ x: hp.x, z: hp.z, face: hp.face, hw: 0.4, hd: 0.4, r: 0.6 }); hp.size = [10, 4, 6];
  KONA.spots.sail = { x: at(hp, 0, 5).x, z: at(hp, 0, 5).z };
  var wg = new THREE.Group(), wz = cz(wx) - 16; wg.position.set(OX + wx, 0.2, wz); wg.rotation.y = 0.4;
  [-2.2, 2.2].forEach(function (hx) {
    var hull = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), mat(0x3a2a1e)); hull.scale.set(0.75, 0.65, 8.5); hull.position.set(hx, 0.25, 0); wg.add(hull);
    [-1, 1].forEach(function (e) { var tip = box(0.3, 1.6, 0.9, 0xe8e4da); tip.position.set(hx, 1.0, e * 8); tip.rotation.x = -e * 0.5; wg.add(tip); });   // the raised bow and stern pieces
  });
  var dk = box(5.4, 0.25, 7, 0x8a6a45); dk.position.set(0, 0.95, 0); wg.add(dk);
  var redM = new THREE.MeshLambertMaterial({ color: 0x8e2a24, side: THREE.DoubleSide });
  [[-1.6, 0.6], [1.4, -2.2]].forEach(function (q) {   // two masts with crab-claw sails: two spars from the foot, the sail between them
    var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 9, 6), mat(0x4a3a2a)); mast.position.set(q[0], 5.4, q[1]); wg.add(mast);
    var pts = [], foot = [q[0], 1.1, q[1]]; for (var i = 0; i <= 10; i++) { var t = i / 10, a = -0.35 + t * 0.95, r = 8.6 - Math.sin(t * Math.PI) * 1.4; pts.push([q[0], foot[1] + Math.cos(a) * r, q[1] + Math.sin(a) * r]); }
    var pos = []; for (var k = 0; k < pts.length - 1; k++) pos.push(foot[0], foot[1], foot[2], pts[k][0], pts[k][1], pts[k][2], pts[k + 1][0], pts[k + 1][1], pts[k + 1][2]);
    var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.computeVertexNormals(); wg.add(new THREE.Mesh(sg, redM));
  });
  var wl = label('Waʻa kaulua', 14); wl.position.y = 11.5; wg.add(wl); scene.add(wg); KONA.waa = wg;
  // the kart track: an oval with a kink, tyre stacks, a checkered start line and a hut
  var trk = []; for (var t = 0; t <= 64; t++) { var a2 = t / 64 * Math.PI * 2; trk.push([OX + KART.x + 62 * Math.cos(a2) + 7 * Math.sin(3 * a2), KART.z + 30 * Math.sin(a2)]); }
  ribbon(trk, 9, 0x2f2e2c, 0.16); KONA.track = trk;
  for (var c2 = 0; c2 < 10; c2++) { var cx2 = (c2 % 2 ? -1 : 1) * 0.5, sq = box(1, 0.05, 1.12, c2 % 2 ? 0xf6f2e8 : 0x1b1b1b); sq.position.set(OX + KART.x + 62 + cx2, KART.y + 0.22, KART.z - 4 + c2 * 0.9); scene.add(sq); }
  [[0.6, 1], [2.2, -1], [3.7, 1], [5.2, -1]].forEach(function (q) { var a3 = q[0], r3 = q[1]; for (var s3 = 0; s3 < 3; s3++) { var tire = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.45, 10), mat(0x1b1b1b)); tire.position.set(OX + KART.x + (62 + r3 * 9) * Math.cos(a3), KART.y + 0.25 + s3 * 0.45, KART.z + (30 + r3 * 9) * Math.sin(a3)); scene.add(tire); } });
  var khp = P('konaKart', KART.x - KART.w - 6, KART.z, Math.PI / 2); building(khp, 7, 3.4, 5, 0xe9e1cf, 0xd2402f, 0xd4af37, 'Kona Kart Track', 18);
  [[0xd2402f], [0x1fb5a8], [0xf2c230]].forEach(function (q, i) { var kg = new THREE.Group(), body = box(1.3, 0.35, 2.1, q[0]); body.position.y = 0.4; kg.add(body);
    [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].forEach(function (w) { var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 10), mat(0x111111)); wh.rotation.z = Math.PI / 2; wh.position.set(w[0], 0.28, w[1]); kg.add(wh); });
    kg.position.set(OX + KART.x - KART.w + 4 + i * 2.2, KART.y, KART.z + 6); scene.add(kg); KONA.karts.push(kg); });
  KONA.spots.kart = { x: khp.door.x, z: khp.door.z };
  // coconut palms along the beach (none on the pier, the huts or the hale waʻa)
  var fr = mulberry32(31), trunkM = mat(0x7a6448), frondM = windify(mat(0x3f8a3a), 0.16), n = 0;
  for (var k2 = 0; k2 < 60 && n < 16; k2++) {
    var px2 = -250 + fr() * 500, d2 = 5 + fr() * 7, pz3 = cz(px2) + d2; if (Math.abs(px2 - KPIER.x) < 10 || Math.abs(px2 - kx) < 10 || Math.abs(px2 - wx) < 12) continue;
    var y2 = groundY(OX + px2, pz3); if (y2 < 1) continue; n++;
    var hgt = 5 + fr() * 3, palm = new THREE.Group(); palm.position.set(OX + px2, y2, pz3); palm.rotation.set((fr() - 0.5) * 0.3, fr() * 6.28, (fr() - 0.5) * 0.3);
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, hgt, 6), trunkM); tr.position.y = hgt / 2; palm.add(tr);
    for (var f = 0; f < 6; f++) { var leaf = box(0.4, 0.08, 3.6, 0x3f8a3a); leaf.material = frondM; leaf.position.set(0, hgt, 0); leaf.rotation.set(0.55, f * 1.047, 0); leaf.translateZ(1.6); palm.add(leaf); }
    scene.add(palm);
  }
})();
// v3.4 KHPA Office inside (its own little area, local coordinates; world x = local x + OFF_OX). Walk in through the door on Keawe
// St: a lobby with the counter (Registration & Licensing), the photo booth for your ID and the Community Opportunities board; behind
// it, the offices of the Minister of Foreign Affairs (west) and the Attorney General (east). v3.5: a ceiling, and the spring-arm
// camera stays inside the rooms (before, there was no ceiling and the camera looked down over the walls). Floor at OFF_Y; walls are boxes with colliders; the furniture is built from simple shapes.
var OFF = { hw: 14, hd: 12, wh: 4.2, t: 0.4, inside: false, flags: [], screen: null, booth: null };
(function officeWorld() {
  var OX = OFF_OX, Y = OFF_Y, HW = OFF.hw, HD = OFF.hd, WH = OFF.wh, T = OFF.t;
  var g = new THREE.Group(); g.position.set(OX, Y, 0); scene.add(g);
  function lam(c, em) { return new THREE.MeshLambertMaterial({ color: c, emissive: em == null ? 0x1e1a16 : em }); }   // a little glow so the rooms read at night too
  var wallM = lam(0xf4ecd8), trimM = lam(0x1f3557, 0x0c1424), goldM = lam(0xd4af37, 0x3a2c08), woodM = lam(0x6b4a2b), koaM = lam(0x8a5a32);
  function bx(w, h, d, m, x, y, z, parent) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); (parent || g).add(b); return b; }
  function col(x, z, hw, hd, h) { colliders.push({ x: OX + x, z: z, face: 0, hw: Math.max(0.5, hw), hd: Math.max(0.5, hd), r: Math.max(hw, hd) + 1, h: h || 1.3, _gy: Y }); }   // v3.5 h for the spring-arm camera   // v3.5 h for the spring-arm camera
  function wall(x0, z0, x1, z1) {   // a straight wall from (x0, z0) to (x1, z1), along x or along z
    var w = Math.max(T, Math.abs(x1 - x0)), d = Math.max(T, Math.abs(z1 - z0)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    bx(w, WH, d, wallM, cx, WH / 2, cz); bx(w + 0.02, 0.35, d + 0.02, trimM, cx, 0.17, cz); bx(w + 0.04, 0.12, d + 0.04, goldM, cx, WH - 0.06, cz);   // baseboard and a gold cap
    col(cx, cz, Math.max(0.7, w / 2), Math.max(0.7, d / 2), WH);
  }
  // floors: polished stone in the lobby, a teal carpet for Foreign Affairs, burgundy for the Attorney General
  function floor(x0, z0, x1, z1, c) { var f = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), lam(c, 0x14120f)); f.rotation.x = -Math.PI / 2; f.position.set((x0 + x1) / 2, 0.02, (z0 + z1) / 2); g.add(f); return f; }
  floor(-HW, 0, HW, HD, 0xd9cfb8); floor(-HW, -HD, 0, 0, 0x2f5f6a); floor(0, -HD, HW, 0, 0x6a2f35);
  // v3.5 a ceiling for the spring-arm camera: one plane facing down (invisible from above), coffered with gold-rimmed light panels
  var ceil = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, HD * 2), lam(0xfaf4e4, 0x2a2620)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, WH - 0.01, 0); g.add(ceil); OFF.ceil = ceil;
  [[-7, 6], [7, 6], [-7, -6], [7, -6]].forEach(function (q) { var pn = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), lam(0xfff6d8, 0x8a7a50)); pn.rotation.x = Math.PI / 2; pn.position.set(q[0], WH - 0.03, q[1]); g.add(pn);
    var rim = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.5), goldM); rim.rotation.x = Math.PI / 2; rim.position.set(q[0], WH - 0.02, q[1]); g.add(rim); });
  var emb = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 40), lam(0xd4af37, 0x3a2c08)); emb.rotation.x = -Math.PI / 2; emb.position.set(0, 0.04, 8); g.add(emb);   // a gold ring in the lobby floor
  // walls: the front with the doorway, the back, the sides, the partition with two office doors, and the wall between the offices
  wall(-HW, HD, -2, HD); wall(2, HD, HW, HD); wall(-HW, -HD, HW, -HD); wall(-HW, -HD, -HW, HD); wall(HW, -HD, HW, HD);
  wall(-HW, 0, -8.3, 0); wall(-5.7, 0, 5.7, 0); wall(8.3, 0, HW, 0); wall(0, -HD, 0, 0);
  camOnly.push({ x: OX, z: HD, face: 0, hw: 2.1, hd: 0.7, r: 3, h: WH, _gy: Y });   // v3.5: the boom doesn't go out the street door (nothing is built out there)
  [[-7, 0], [7, 0]].forEach(function (d) { camOnly.push({ x: OX + d[0], z: d[1], face: 0, hw: 1.6, hd: 0.6, r: 2.5, h: WH, bot: 2.85, _gy: Y }); });   // and not through a lintel
  [[0, HD, 4], [-7, 0, 2.6], [7, 0, 2.6]].forEach(function (d) { bx(d[2] + 0.4, WH - 2.9, T + 0.1, wallM, d[0], 2.9 + (WH - 2.9) / 2, d[1]); bx(d[2] + 0.5, 0.18, T + 0.14, goldM, d[0], 2.95, d[1]); });   // lintels over the doorways
  [-8, -4.8, 4.8, 8].forEach(function (x) { var wn = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 0.16), WIN_MAT); wn.position.set(x, 2.3, HD - 0.05); g.add(wn); });   // front windows (they glow at night)
  // the counter (Registration & Licensing)
  bx(6.4, 1.1, 1, woodM, 0, 0.55, 3.6); bx(6.6, 0.08, 1.2, goldM, 0, 1.14, 3.6); col(0, 3.6, 3.3, 0.6);
  [-2, 2].forEach(function (x) { bx(0.5, 0.5, 0.4, lam(0xf6efdc), x, 1.4, 3.5); });   // trays of forms
  var bell = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 6, 0, 6.283, 0, 1.6), goldM); bell.position.set(0.8, 1.18, 3.7); g.add(bell);
  // benches by the door, potted palms in the corners
  [-6.5, 6.5].forEach(function (x) { bx(3.2, 0.12, 0.8, koaM, x, 0.5, 10.6); [-1.3, 1.3].forEach(function (o) { bx(0.12, 0.5, 0.7, trimM, x + o, 0.25, 10.6); }); col(x, 10.6, 1.6, 0.5); });
  [[-13, 10.8], [13, 10.8], [-13, 1.2], [13, 1.2], [-1.2, -1.2], [1.2, -1.2]].forEach(function (q, i) {
    if (i >= 4) return; var pot = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.6, 10), lam(0xb3622b)); pot.position.set(q[0], 0.3, q[1]); g.add(pot);
    for (var f = 0; f < 6; f++) { var lf = bx(0.18, 0.05, 1.3, lam(0x3f8a3a, 0x0a1a08), q[0], 1.2, q[1]); lf.rotation.set(-0.6, f * 1.05, 0); lf.translateZ(0.5); }
    var st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.9, 6), woodM); st.position.set(q[0], 0.95, q[1]); g.add(st); col(q[0], q[1], 0.5, 0.5);
  });
  // the Hawaiian flag on poles by the counter and in each office (drawn: eight stripes and the Union Jack canton)
  var flagTex = (function () { try { var c = document.createElement('canvas'); c.width = 256; c.height = 128; var x = c.getContext('2d'), cs = ['#ffffff', '#c8102e', '#012169'];
    for (var i = 0; i < 8; i++) { x.fillStyle = cs[i % 3]; x.fillRect(0, i * 16, 256, 16); } x.fillStyle = '#012169'; x.fillRect(0, 0, 112, 64);
    x.strokeStyle = '#ffffff'; x.lineWidth = 12; x.beginPath(); x.moveTo(0, 0); x.lineTo(112, 64); x.moveTo(112, 0); x.lineTo(0, 64); x.stroke(); x.strokeStyle = '#c8102e'; x.lineWidth = 4; x.stroke();
    x.fillStyle = '#ffffff'; x.fillRect(46, 0, 20, 64); x.fillRect(0, 22, 112, 20); x.fillStyle = '#c8102e'; x.fillRect(50, 0, 12, 64); x.fillRect(0, 26, 112, 12); return new THREE.CanvasTexture(c); } catch (e) { return null; } })();
  function flag(x, z, rot) {
    var fg = new THREE.Group(); fg.position.set(x, 0, z); fg.rotation.y = rot || 0; g.add(fg);
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.2, 6), goldM); pole.position.y = 1.6; fg.add(pole);
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.12, 10), trimM); base.position.y = 0.06; fg.add(base);
    var cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6, 6, 1), flagTex ? new THREE.MeshLambertMaterial({ map: flagTex, side: THREE.DoubleSide, emissive: 0x1e1a16 }) : lam(0xc8102e)); cloth.position.set(0.62, 2.75, 0); fg.add(cloth);
    OFF.flags.push(cloth); col(x, z, 0.4, 0.4); return fg;
  }
  flag(-3.8, 2.2); flag(-12.6, -1.4); flag(12.6, -1.4, Math.PI);
  // Community Opportunities board (west of the lobby): a tall lit screen on a stand
  var sc = new THREE.Group(); sc.position.set(-10.8, 0, 8.2); sc.rotation.y = Math.PI / 2 - 0.35; g.add(sc);
  bx(0.2, 1.6, 0.2, trimM, 0, 0.8, 0, sc); var frame = bx(2.6, 1.7, 0.16, trimM, 0, 2.3, 0, sc);
  var scr = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), new THREE.MeshBasicMaterial({ color: 0x2f7fae })); scr.position.set(0, 2.3, 0.09); sc.add(scr); OFF.screen = scr;
  [0.45, 0.1, -0.25].forEach(function (yy, i) { var ln = new THREE.Mesh(new THREE.PlaneGeometry(1.9 - i * 0.4, 0.14), new THREE.MeshBasicMaterial({ color: i ? 0xf6efdc : 0xd4af37 })); ln.position.set(-0.1, 2.3 + yy, 0.1); sc.add(ln); });
  col(-10.8, 8.2, 1.2, 0.6);
  // the photo booth (east of the lobby): a backdrop, a stool, a camera on a tripod and a ring light
  var bo = new THREE.Group(); bo.position.set(10.8, 0, 8.2); bo.rotation.y = -Math.PI / 2 + 0.35; g.add(bo); OFF.booth = bo;
  bx(2.6, 2.8, 0.14, lam(0x2c4a74, 0x0c1424), 0, 1.4, -1.3, bo); bx(2.8, 0.14, 0.3, goldM, 0, 2.85, -1.25, bo);
  var stool = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.6, 12), koaM); stool.position.set(0, 0.3, -0.5); bo.add(stool);
  [-0.35, 0, 0.35].forEach(function (o, i) { var lg = bx(0.04, 1.3, 0.04, trimM, o, 0.62, 1.2 + (i === 1 ? 0.3 : 0), bo); lg.rotation.x = i === 1 ? -0.25 : 0; lg.rotation.z = i === 0 ? 0.2 : i === 2 ? -0.2 : 0; });
  bx(0.4, 0.28, 0.3, lam(0x1b1b1f), 0, 1.36, 1.2, bo); var lens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 10), lam(0x2b2b30)); lens.rotation.x = Math.PI / 2; lens.position.set(0, 1.36, 1.0); bo.add(lens);
  var ringL = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 24), new THREE.MeshBasicMaterial({ color: 0xfff6d8 })); ringL.position.set(0, 1.36, 1.02); bo.add(ringL);
  col(10.8, 8.2, 1.4, 1.4);
  // Foreign Affairs (west office): a koa desk, two chairs, a globe, and the waʻa photo on the wall (placed with the art later)
  bx(3.6, 0.9, 1.6, koaM, -7, 0.45, -7); bx(3.7, 0.06, 1.7, goldM, -7, 0.92, -7); col(-7, -7, 1.9, 0.9);
  [-8.3, -5.7].forEach(function (x) { bx(0.7, 0.5, 0.7, trimM, x, 0.25, -4.9); bx(0.7, 0.9, 0.12, trimM, x, 0.7, -4.6); col(x, -4.9, 0.45, 0.45); });
  var globe = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 12), lam(0x2f7fae, 0x0a1a2a)); globe.position.set(-12, 1.4, -10); g.add(globe);
  var gst = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.25, 0.9, 8), woodM); gst.position.set(-12, 0.45, -10); g.add(gst); col(-12, -10, 0.5, 0.5);
  [[-9, 0.5], [-5, -0.8]].forEach(function (o) { var land = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 6, o[0] * 0.1, 0.8, 0.8 + o[1] * 0.2, 0.5), lam(0x4f8a3a)); land.position.copy(globe.position); land.scale.set(1.01, 1.01, 1.01); g.add(land); });
  // Attorney General (east office): a desk with the scales, law books on the shelves, the survey map on the wall
  bx(3.6, 0.9, 1.6, woodM, 7, 0.45, -7); bx(3.7, 0.06, 1.7, goldM, 7, 0.92, -7); col(7, -7, 1.9, 0.9);
  [5.7, 8.3].forEach(function (x) { bx(0.7, 0.5, 0.7, trimM, x, 0.25, -4.9); bx(0.7, 0.9, 0.12, trimM, x, 0.7, -4.6); col(x, -4.9, 0.45, 0.45); });
  var sca = new THREE.Group(); sca.position.set(6.2, 0.95, -7.1); g.add(sca); bx(0.05, 0.6, 0.05, goldM, 0, 0.3, 0, sca); bx(0.7, 0.04, 0.04, goldM, 0, 0.6, 0, sca);
  [-0.33, 0.33].forEach(function (o) { var pan = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.04, 10), goldM); pan.position.set(o, 0.38, 0); sca.add(pan); });
  var bookC = [0x6a2f35, 0x1f3557, 0x2f6b3a, 0x8a6a2a, 0x3a2a26];
  [3.2, 6.4, 9.6].forEach(function (x) { bx(2.8, 3, 0.6, woodM, x, 1.5, -11.45); for (var sh = 0; sh < 4; sh++) for (var b = 0; b < 9; b++) { var bk = bx(0.24, 0.5 + (b % 3) * 0.06, 0.4, lam(bookC[(b + sh) % 5], 0x0a0806), x - 1.1 + b * 0.27, 0.45 + sh * 0.72, -11.25); bk.rotation.z = b % 4 === 3 ? 0.12 : 0; } col(x, -11.45, 1.4, 0.5); });
  // labels: the counter, the two offices, the board, the booth and the way out
  // v4.0 the names are signs on the walls now (the floating labels crowded the small rooms): over the counter, over each office
  // door, on the board and the booth, and over the way out
  [['Registration & Licensing', 4.6, 0.62, 0, 3.55, 2.95, 0], ['Minister of Foreign Affairs', 3.6, 0.5, -7, 3.58, 0.24, 0], ['Attorney General', 3.2, 0.5, 7, 3.58, 0.24, 0],
   ['Community Opportunities', 2.6, 0.42, -10.8, 3.5, 8.2, Math.PI / 2 - 0.35, 0.12], ['ID photo booth', 2.3, 0.4, 10.8, 3.3, 8.2, -Math.PI / 2 + 0.35, -1.18], ['Way out · Keawe St', 3.4, 0.5, 0, 3.58, HD - 0.24, Math.PI]].forEach(function (L) {
    var sg = wallSign(L[0], L[1], L[2]); sg.rotation.y = L[6]; sg.position.set(L[3], L[4], L[5]); if (L[7]) sg.translateZ(L[7]); g.add(sg);
  });
  [-1.9, 1.9].forEach(function (x) { bx(0.04, 0.6, 0.04, goldM, x, 4.2 - 0.3, 2.95); });   // the counter sign hangs from the ceiling
  freezeG(g);
  // places (the people stand at these; the doors and boards are where you hold F)
  addPlace('offLobby', 'office', 0, 8.4, Math.PI); addPlace('offExit', 'office', 0, 11.3, Math.PI);
  addPlace('offClerk', 'office', 0, 2.4, 0); addPlace('offDesk', 'office', 0, 5.0, Math.PI);
  addPlace('offBooth', 'office', 9.6, 7.4, Math.PI); addPlace('offPortal', 'office', -9.6, 7.4, Math.PI);
  addPlace('offMinister', 'office', -7, -8.8, 0); addPlace('offAG', 'office', 7, -8.8, 0);
  PLACES.offMinister.door = { x: OX - 7, z: -4.2 }; PLACES.offAG.door = { x: OX + 7, z: -4.2 };
})();
// v2.3 Ka Lae (South Point), Chapter 4. A windswept grass plain sloping down to low sea cliffs at the point, a row of wind
// turbines on the rise behind it (stylised, not to scale), the community longhouse lined with kī, and the biogas digester.
var KAL = { sections: [], ki: [], lamps: [], turbines: [], stove: null, steam: [], digester: null, dome: null, label: null, split: null };
(function kalaeWorld() {
  var A = AREAS.kalae, gy = function (x, z) { return groundY(x, z); };
  ribbon(densify([[KAL_OX + 10, 300], [KAL_OX + 10, 120], [KAL_OX + 8, -20], [KAL_OX + 4, -128]], 5), 6, 0x3d3a37, 0.12);   // South Point Road
  kingdomBus(PLACES.kalBus, 'HILO');
  var pt = PLACES.kalPoint; signPost(at(pt, 4, -2), 'Ka Lae · southernmost point of the 50 states', 34);
  // wind turbines on the rise (stylised)
  for (var i = 0; i < 8; i++) {
    var tx = KAL_OX - 210 + i * 60, tz = 236 + Math.sin(i * 1.7) * 18, ty = gy(tx, tz), g = new THREE.Group(); g.position.set(tx, ty, tz); scene.add(g);
    var tw = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 38, 10), mat(0xf2f2ee)); tw.position.y = 19; g.add(tw);
    var nac = box(1.4, 1.4, 3.4, 0xf2f2ee); nac.position.set(0, 38.4, 0.4); g.add(nac);
    var hub = new THREE.Group(); hub.position.set(0, 38.4, -1.4); g.add(hub);
    for (var b = 0; b < 3; b++) { var bl = box(0.7, 15, 0.25, 0xf7f7f3); bl.position.y = 7.5; var arm = new THREE.Group(); arm.rotation.z = b * 2.094; arm.add(bl); hub.add(arm); }
    hub.rotation.z = i; KAL.turbines.push(hub);
  }
  // the community longhouse: five sections under one long thatched roof (they become separate hale in Hoʻoulu)
  var p = PLACES.kalLonghouse, wood = 0xb38b5d, thatch = 0x9c7a3c;
  for (var s = 0; s < 5; s++) {
    var r = -10 + s * 5, q = at(p, r, 0), sg = new THREE.Group(); sg.position.set(q.x, gy(p.x, p.z) - 0.3, q.z); sg.rotation.y = p.face; scene.add(sg);
    var wall = box(5.02, 3.2, 7, wood); wall.position.y = 1.6; sg.add(wall);
    [-1, 1].forEach(function (sd) { var rf = box(5.3, 0.3, 4.9, thatch); rf.position.set(0, 4.3, sd * 1.9); rf.rotation.x = sd * 0.62; sg.add(rf); });
    if (s === 2) { var dr = box(1.4, 2.3, 0.2, 0x5b4028); dr.position.set(0, 1.25, 3.55); sg.add(dr); }
    if (s === 0 || s === 4) { var gab = box(0.2, 2.6, 6, 0xa27a4c); gab.position.set((s === 0 ? -1 : 1) * 2.52, 4, 0); sg.add(gab); }
    var col = { x: q.x, z: q.z, face: p.face, hw: 3.1, hd: 4.1, r: 5.5 }; colliders.push(col);
    KAL.sections.push({ g: sg, col: col, r0: r, home: { x: q.x, z: q.z } });
  }
  KAL.label = label('Community longhouse', 30); KAL.label.position.set(p.x, gy(p.x, p.z) + 10, p.z); scene.add(KAL.label);
  p.door = at(p, 0, 6); p.size = [25, 4, 7];
  // kī spots along both long sides (planted in Chapter 4)
  [-9, -3, 3, 9].forEach(function (r2) { [-5.4, 5.4].forEach(function (f2) { var q2 = at(p, r2, f2); KAL.ki.push({ id: 'k' + KAL.ki.length, x: q2.x, z: q2.z, g: null }); }); });
  // the biogas stove at the east end (blue flame once the digester makes enough gas) and lamps along the path
  var sq = at(p, 12.2, 2), stove = new THREE.Group(); stove.position.set(sq.x, gy(sq.x, sq.z), sq.z); scene.add(stove);
  var body = box(1, 0.9, 0.8, 0x3a3a40); body.position.y = 0.45; stove.add(body);
  var fl = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x4aa3ff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); fl.scale.set(0.5, 0.7, 1); fl.position.y = 1.2; fl.visible = false; stove.add(fl);
  KAL.stove = { g: stove, flame: fl };
  for (var l = 0; l < 6; l++) {
    var lq = at(p, -14 + l * 6, 9.5), lp = new THREE.Group(); lp.position.set(lq.x, gy(lq.x, lq.z), lq.z); scene.add(lp);
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 6), mat(0x3a3a40)); post.position.y = 1.3; lp.add(post);
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0x55534c })); bulb.position.y = 2.7; lp.add(bulb);
    KAL.lamps.push(bulb);
  }
  // the biogas digester: a tank, a gas dome that rises as it fills, a hopper for clippings, and a gas pipe to the longhouse
  var d = PLACES.kalDigester, dg = new THREE.Group(); dg.position.set(d.x, gy(d.x, d.z), d.z); dg.rotation.y = d.face; scene.add(dg);
  var tank = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.9, 2.4, 18), mat(0x2f4a35)); tank.position.y = 1.2; dg.add(tank);
  var dome = new THREE.Mesh(new THREE.SphereGeometry(1.75, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xc9b48a)); dome.position.y = 2.4; dome.scale.y = 0.25; dg.add(dome);
  var hop = box(1.2, 1, 1.2, 0x6b4a2b); hop.position.set(0, 1.4, 2.3); dg.add(hop);
  var pq = at(d, 0, 0), lh = PLACES.kalLonghouse, pipeLen = dist(d.x, d.z, lh.x, lh.z) - 14, pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, Math.max(2, pipeLen), 6), mat(0x8a8a8a));
  pipe.rotation.z = Math.PI / 2; var pg = new THREE.Group(); pg.position.set((d.x + lh.x) / 2 + 3, gy((d.x + lh.x) / 2, (d.z + lh.z) / 2) + 0.12, (d.z + lh.z) / 2); pg.rotation.y = Math.atan2(lh.x - d.x, lh.z - d.z) + Math.PI / 2; pg.add(pipe); scene.add(pg);
  var dl = label('Biogas digester', 22); dl.position.set(d.x, gy(d.x, d.z) + 6.5, d.z); scene.add(dl);
  colliders.push({ x: d.x, z: d.z, face: d.face, hw: 2.2, hd: 2.2, r: 3 });
  d.door = at(d, 0, 3.6);
  KAL.digester = dg; KAL.dome = dome;
})();
// --- Hilo: Highway 19 bus stop and Honoliʻi lookout
kingdomBus(PLACES.hiloBus19, 'HONOKAʻA');
(function honoliiLookout() {
  var p = PLACES.honolii; signPost(at(p, 6, -2), 'Honoliʻi Beach Park', 26); p.size = [6, 2, 2];
  var rail = box(12, 0.15, 0.15, 0xf6efdc), q = at(p, 0, 3); rail.position.set(q.x, groundY(q.x, q.z) + 1.1, q.z); rail.rotation.y = p.face; scene.add(rail);
})();

// v1.3 Hilo: the Kamehameha I statue at Wailoa, on a stone pedestal facing Hilo Bay. Bronze, finished in gold leaf, 14 ft (4.3 m).
// A respectful, simplified figure: feather cloak and sash, crested helmet, right arm extended, spear in the left hand.
(function kamehamehaStatue() {
  var p = PLACES.kamStatue, gy = groundY(p.x, p.z), g = new THREE.Group(); g.position.set(p.x, gy, p.z); g.rotation.y = p.face;
  var stone = 0x6f6a63, bronze = 0x4a3420, gold = 0xd4af37;
  var lawn = new THREE.Mesh(new THREE.CircleGeometry(9, 28), mat(0x5d9a46)); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.06; g.add(lawn);
  var s1 = box(5.2, 0.6, 5.2, 0x5a5650); s1.position.y = 0.3; g.add(s1);
  var s2 = box(3.6, 2.6, 3.6, stone); s2.position.y = 1.9; g.add(s2);
  var s3 = box(4.0, 0.4, 4.0, 0x5a5650); s3.position.y = 3.4; g.add(s3);
  var plaque = box(1.6, 0.9, 0.06, 0x8a6a2a); plaque.position.set(0, 1.9, 1.82); g.add(plaque);
  var F = new THREE.Group(); F.position.y = 3.6; g.add(F);   // the figure, 4.3 m tall from the top of the pedestal
  function part(geo, col, x, y, z, rx, ry, rz) { var m = new THREE.Mesh(geo, mat(col)); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); F.add(m); return m; }
  part(new THREE.CylinderGeometry(0.17, 0.14, 1.9, 8), bronze, -0.26, 0.95, 0);   // legs
  part(new THREE.CylinderGeometry(0.17, 0.14, 1.9, 8), bronze, 0.26, 0.95, 0.06);
  part(new THREE.BoxGeometry(0.8, 0.5, 0.5), gold, 0, 1.95, 0);                   // malo
  part(new THREE.CylinderGeometry(0.42, 0.36, 1.3, 10), bronze, 0, 2.8, 0);         // torso
  part(new THREE.BoxGeometry(0.16, 1.5, 0.9), gold, 0, 2.75, 0.05, 0, 0, 0.55);      // sash across the chest
  var cloak = part(new THREE.CylinderGeometry(0.55, 0.95, 2.6, 14, 1, true, Math.PI * 0.55, Math.PI * 0.9), gold, 0, 2.15, -0.05);   // ʻahuʻula, the feather cloak, behind
  cloak.material.side = THREE.DoubleSide;
  part(new THREE.SphereGeometry(0.28, 12, 10), bronze, 0, 3.72, 0.02);              // head
  part(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold, 0, 3.8, 0);   // mahiole, the helmet
  part(new THREE.BoxGeometry(0.1, 0.32, 0.6), gold, 0, 4.12, 0);                    // its crest
  part(new THREE.CylinderGeometry(0.1, 0.09, 1.25, 8), bronze, 0.62, 3.05, 0.42, 1.3, 0, -0.35);   // right arm, extended forward
  part(new THREE.SphereGeometry(0.12, 8, 6), bronze, 0.82, 3.0, 1.0);               // open hand
  part(new THREE.CylinderGeometry(0.1, 0.09, 1.1, 8), bronze, -0.55, 2.7, 0.05, 0, 0, 0.35);   // left arm, down to the spear
  part(new THREE.CylinderGeometry(0.035, 0.035, 5.2, 6), gold, -0.78, 2.3, 0.1);    // ihe, the spear
  scene.add(g);
  colliders.push({ x: p.x, z: p.z, face: p.face, hw: 2.7, hd: 2.7, r: 3.8 }); p.size = [5, 4, 5];
})();

// --- Honokaʻa: Māmane St storefronts, the People's Theatre, the trail and lookout above the cove
function honP(lx, z) { return { x: HON_OX + lx, z: z }; }
(function honokaaTown() {
  var st = []; for (var x = -150; x <= 160; x += 5) st.push([HON_OX + x, 40 + Math.sin(x * 0.01) * 4]);
  ribbon(st, 8, 0x3d3a37, 0.12);
  var cols = [0xe9dcc0, 0xc9d8c4, 0xe7c3a8, 0xd8d0e6, 0xf0e3a8, 0xbfd3dd];
  [-130, -115, -100, -85, -70, 0, 40, 55, 70, 85, 100, 115].forEach(function (x, i) {
    var z0 = 40 + Math.sin(x * 0.01) * 4, side = i % 2 ? 1 : -1, p = { x: HON_OX + x, z: z0 + side * 14, face: side > 0 ? Math.PI : 0 };
    var g = building(p, 11, 5 + (i % 3), 8, cols[i % cols.length], null, 0x5b4028, null);
    var front = box(11, 2.4, 0.4, cols[(i + 2) % cols.length]); front.position.set(0, 7 + (i % 3), 4.1); g.add(front);   // plantation-era false front
  });
  building(PLACES.honTheatre, 18, 9, 12, 0xd9c7a5, null, 0xb3262b, "Honokaʻa People's Theatre", 40);
  signPost(honP(-10, 48), 'Māmane St', 16);
  kingdomBus(PLACES.honBus, 'HILO');
  var lk = PLACES.honLookout, cv = PLACES.honCove;
  ribbon(densify([[HON_OX + 30, 36], [lk.x, lk.z + 6], [lk.x, lk.z - 20], [cv.x, cv.z + 6]], 4), 3, 0x8a6a45, 0.15);   // trail down to the cove
  signPost(at(lk, 4, 0), 'Lookout · Cove trail', 20); lk.size = [4, 2, 2];
  var rail = box(14, 0.15, 0.15, 0xf6efdc), q = at(lk, 0, 4); rail.position.set(q.x, groundY(q.x, q.z) + 1.1, q.z); rail.rotation.y = lk.face; scene.add(rail);
  var rockM = mat(0x161618), rr = mulberry32(21);
  for (var i = 0; i < 16; i++) {   // boulders along the cove shore
    var x = cv.x + (rr() - 0.5) * 50, z = cliffZ(x - HON_OX) + rr() * 3 - 0.5, rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + rr() * 0.9, 0), rockM);
    rk.position.set(x, Math.max(0.2, groundY(x, z)) + 0.2, z); rk.rotation.set(rr() * 3, rr() * 3, 0); scene.add(rk);
  }
})();

// --- v1.2 Honokaʻa: the Dramalani Chicken Run, Mamacita's fenced run up mauka of Māmane St (the chicken run game: chicken-run.js)
var FARM_L = { x: -16, z: 114 }, FARM_W = 28, FARM_D = 20, farm = { hens: [], mama: null, t: 0 };
addPlace('honFarm', 'honokaa', FARM_L.x, FARM_L.z - FARM_D / 2 - 2.5, Math.PI);   // the gate, on the town side
(function dramalaniFarm() {
  var cx = HON_OX + FARM_L.x, cz = FARM_L.z, hw = FARM_W / 2, hd = FARM_D / 2, gate = PLACES.honFarm;
  ribbon(densify([[cx, 45], [cx, cz - hd - 1]], 4), 3, 0x8a6a45, 0.15);   // dirt road up from Māmane St
  signPost(honP(FARM_L.x - 5, 50), 'Dramalani Chicken Run', 22);
  signPost(at(gate, 3.2, 0.5), 'Dramalani Chicken Run · Mamacita', 26); gate.size = [4, 2, 2];
  // fence: posts every 2 m, two wire rails, a gate gap on the town side
  var posts = [], postM = mat(0x7a5a3a), railM = mat(0xc9ced1);
  for (var x = -hw; x <= hw + 0.01; x += 2) { posts.push([x, -hd]); posts.push([x, hd]); }
  for (var z = -hd + 2; z <= hd - 1.99; z += 2) { posts.push([-hw, z]); posts.push([hw, z]); }
  posts = posts.filter(function (q) { return !(Math.abs(q[1] + hd) < 0.01 && Math.abs(q[0]) < 1.9); });
  var inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1.4, 0.16), postM, posts.length), d = new THREE.Object3D();
  posts.forEach(function (q, i) { d.position.set(cx + q[0], groundY(cx + q[0], cz + q[1]) + 0.7, cz + q[1]); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); });
  scene.add(inst);
  function rail(x0, z0, x1, z1) { [0.55, 1.15].forEach(function (y) { var len = Math.hypot(x1 - x0, z1 - z0), r = box(len, 0.05, 0.05, 0xc9ced1); r.material = railM;
    r.position.set(cx + (x0 + x1) / 2, groundY(cx + (x0 + x1) / 2, cz + (z0 + z1) / 2) + y, cz + (z0 + z1) / 2); r.rotation.y = -Math.atan2(z1 - z0, x1 - x0); scene.add(r); }); }
  rail(-hw, hd, hw, hd); rail(-hw, -hd, -hw, hd); rail(hw, -hd, hw, hd); rail(-hw, -hd, -2, -hd); rail(2, -hd, hw, -hd);
  colliders.push({ x: cx, z: cz + hd, face: 0, hw: hw + 0.3, hd: 0.35, r: hw + 1 }, { x: cx - hw, z: cz, face: 0, hw: 0.35, hd: hd + 0.3, r: hd + 1 },
                 { x: cx + hw, z: cz, face: 0, hw: 0.35, hd: hd + 0.3, r: hd + 1 }, { x: cx - (hw + 2) / 2, z: cz - hd, face: 0, hw: (hw - 2) / 2, hd: 0.35, r: hw },
                 { x: cx + (hw + 2) / 2, z: cz - hd, face: 0, hw: (hw - 2) / 2, hd: 0.35, r: hw });
  var coop = building({ x: cx, z: cz + hd - 3.4, face: Math.PI }, 6, 2.6, 4, 0xb3262b, 0x9aa3a8, 0x3d2a1c, 'Dramalani', 14);
  var ramp = box(1.1, 0.12, 2, 0x8a6a45), rq = { x: cx, z: cz + hd - 6.2 }; ramp.position.set(rq.x, groundY(rq.x, rq.z) + 0.3, rq.z); ramp.rotation.x = 0.25; scene.add(ramp);
  var feeder = box(1.2, 0.5, 0.6, 0xc9c2b3); feeder.position.set(cx - 5, groundY(cx - 5, cz) + 0.25, cz); scene.add(feeder);
  // the hens, and Mamacita by the gate (a hibiscus behind her comb)
  var redM = mat(0xd2232a), beakM = mat(0xf2c14e), legM = mat(0xe08a2a), eyeM = mat(0x111111), cols = [0xf3ead8, 0x8a4a24, 0x2b2b30, 0xc98a55, 0xe9dcc0, 0x6b3a1e];
  function hen3D(col, mama) {
    var g = new THREE.Group(), bm = mat(col);
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), bm); body.scale.set(0.85, 0.8, 1.15); body.position.y = 0.42; g.add(body);
    var tail = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mama ? mat(0x7a3a14) : bm); tail.scale.set(0.6, 1.2, 0.8); tail.position.set(0, 0.62, -0.3); tail.rotation.x = -0.5; g.add(tail);
    var head = new THREE.Group(); head.position.set(0, 0.74, 0.26); g.add(head);
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), bm));
    [[-0.03, 0.12], [0.04, 0.13]].forEach(function (q) { var c = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), redM); c.position.set(0, q[1], q[0]); head.add(c); });
    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.11, 6), beakM); beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.01, 0.14); head.add(beak);
    [-1, 1].forEach(function (sd) { var eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 4), eyeM); eye.position.set(sd * 0.085, 0.03, 0.07); head.add(eye); });
    [-0.08, 0.08].forEach(function (x2) { var l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 5), legM); l.position.set(x2, 0.13, 0); g.add(l); });
    if (mama) {
      [-1, 1].forEach(function (sd) { var w = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), mat(0xd4af37)); w.scale.set(0.05, 0.16, 0.24); w.position.set(sd * 0.25, 0.46, 0); g.add(w); });
      var fl = new THREE.Group(); fl.position.set(0.1, 0.12, -0.04); head.add(fl);
      for (var k = 0; k < 5; k++) { var pt = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), mat(0xe8456b)); pt.position.set(Math.cos(k * 1.257) * 0.05, Math.sin(k * 1.257) * 0.05, 0); pt.scale.set(1.3, 0.9, 0.5); fl.add(pt); }
      fl.add(new THREE.Mesh(new THREE.SphereGeometry(0.02, 5, 4), beakM)); fl.rotation.y = Math.PI / 2;
      var tag = label('Mamacita', 5); tag.position.y = 1.7; g.add(tag);
    }
    g.scale.setScalar(mama ? 1.45 : 1.15); scene.add(g); return { g: g, head: head };
  }
  var rr = mulberry32(77);
  for (var i = 0; i < 6; i++) { var h = hen3D(cols[i], false); h.x = cx + (rr() - 0.5) * (FARM_W - 6); h.z = cz + (rr() - 0.5) * (FARM_D - 8); h.tx = h.x; h.tz = h.z; h.wt = rr() * 2; h.face = rr() * 6; h.peck = 0; farm.hens.push(h); }
  var m = hen3D(0xb5652b, true); m.x = m.tx = cx + 1.5; m.z = m.tz = cz - hd + 2.5; m.wt = 1; m.face = Math.PI; m.peck = 0; m.mama = true; farm.mama = m; farm.hens.push(m);
  farm.c = { x: cx, z: cz, hw: hw - 1.2, hd: hd - 1.2 };
})();
var _lblV = new THREE.Vector3();
function labelTick() {   // v4.0: names never fill the view, and where two overlap on screen the nearer one wins (the other fades)
  var hide = !!cs || zip.on || heli.on || hd.on || chop.on, cp = camera.position, asp = camera.aspect || 1.5, wPer = 2 * Math.tan((camera.fov || 60) * Math.PI / 360) * asp, hPer = wPer / asp;
  var ins = indoors(), vis = [];
  for (var i = 0; i < LABELS.length; i++) {
    var s = LABELS[i], m = s.material;
    if (hide) { m.opacity = 0; continue; }
    s.getWorldPosition(_lblV); var d = _lblV.distanceTo(cp); if (!(d >= 0)) { m.opacity = 1; continue; }
    var b = s.userData.base, k = Math.min(1, (ins ? 0.12 : s.userData.maxFrac) * wPer * d / b[0]);
    s.scale.set(b[0] * k, b[1] * k, 1);
    var want = clamp((d - (ins ? 5 : 3)) / 3, 0, 1) * clamp((260 - d) / 60, 0, 1);
    if (want > 0.02) { _lblV.project(camera); var nx = _lblV.x, ny = _lblV.y; if (_lblV.z < 1 && Math.abs(nx) < 1.3 && Math.abs(ny) < 1.3 && isFinite(nx) && isFinite(ny)) vis.push({ s: s, d: d, want: want, x: nx, y: ny, w: b[0] * k / (wPer * d), h: b[1] * k / (hPer * d) }); else s.userData.want = want; }
    else s.userData.want = 0;
  }
  vis.sort(function (a, c) { return a.d - c.d; });
  var kept = [];
  for (var q = 0; q < vis.length; q++) {
    var L = vis[q], clash = false;
    for (var r = 0; r < kept.length && !clash; r++) { var K = kept[r], ox = Math.min(L.x + L.w, K.x + K.w) - Math.max(L.x - L.w, K.x - K.w), oy = Math.min(L.y + L.h, K.y + K.h) - Math.max(L.y - L.h, K.y - K.h); if (ox > 0 && oy > 0 && ox * oy > 0.25 * (4 * L.w * L.h)) clash = true; }
    L.s.userData.want = clash ? 0 : L.want; if (!clash) kept.push(L);
  }
  if (hide) return;
  for (var n = 0; n < LABELS.length; n++) { var S = LABELS[n], M = S.material, w = S.userData.want; if (w == null || !isFinite(M.opacity)) continue; M.opacity += (w - M.opacity) * 0.2; if (Math.abs(w - M.opacity) < 0.01) M.opacity = w; }
}
function animateFarm(tt) {
  var dt = Math.min(0.05, tt - (farm.t || tt)); farm.t = tt;
  if (areaAt(px) !== AREAS.honokaa || dist(px, pz, farm.c.x, farm.c.z) > 140) return;
  farm.hens.forEach(function (h) {
    h.wt -= dt; h.peck = Math.max(0, h.peck - dt);
    if (h.wt <= 0) {
      h.wt = 1 + Math.random() * 2.5;
      if (Math.random() < 0.45) h.peck = 0.9;
      else if (h.mama) { h.tx = farm.c.x + 1.5 + (Math.random() - 0.5) * 6; h.tz = farm.c.z - farm.c.hd + 1.5 + Math.random() * 3; }
      else { h.tx = farm.c.x + (Math.random() - 0.5) * 2 * farm.c.hw; h.tz = farm.c.z + (Math.random() - 0.5) * 2 * farm.c.hd; }
    }
    var dx = h.tx - h.x, dz = h.tz - h.z, d = Math.hypot(dx, dz);
    if (d > 0.1 && h.peck <= 0) { var sp = Math.min(d, 1.1 * dt); h.x += dx / d * sp; h.z += dz / d * sp; h.face = angLerp(h.face, Math.atan2(dx, dz), Math.min(1, dt * 6)); }
    if (h.mama && dist(px, pz, h.x, h.z) < 9) h.face = angLerp(h.face, Math.atan2(px - h.x, pz - h.z), Math.min(1, dt * 4));
    h.g.position.set(h.x, groundY(h.x, h.z) + (d > 0.1 && h.peck <= 0 ? Math.abs(Math.sin(tt * 12 + h.wt)) * 0.06 : 0), h.z); h.g.rotation.y = h.face;
    h.head.rotation.x = h.peck > 0 ? (Math.sin(tt * 18) > 0 ? 0.9 : 0.3) : 0;
  });
}

// --- v1.3 Honokaʻa: Zippin' Up, Connor's zipline across the gulch west of town, past the falls
// Start tower on the east rim (PLACES.honZip), end tower on the west rim (PLACES.honZipEnd). The cable sags between them.
var ZIPL = { a: { x: HON_OX + GUL.x + 36, z: GUL.wf - 8 }, b: { x: HON_OX + GUL.x - 36, z: GUL.wf - 80 }, sag: 4, fall: null, fallTex: null, spray: [] };
addPlace('honZip', 'honokaa', GUL.x + 40, GUL.wf - 4, 0);        // base of the start tower (the stairs)
addPlace('honZipEnd', 'honokaa', GUL.x - 40, GUL.wf - 85, 0);    // base of the end tower
addPlace('honFalls', 'honokaa', GUL.x, GUL.wf - 24, 0);           // down the gulch from the falls, facing them (map label, cutscene anchor)
(function zipline() {
  var A = ZIPL.a, B = ZIPL.b;
  ZIPL.yA = groundY(A.x, A.z) + 7.5 + 2.6; ZIPL.yB = groundY(B.x, B.z) + 3.2 + 2.6;
  ZIPL.len = Math.hypot(B.x - A.x, B.z - A.z); ZIPL.fx = (B.x - A.x) / ZIPL.len; ZIPL.fz = (B.z - A.z) / ZIPL.len; ZIPL.face = Math.atan2(ZIPL.fx, ZIPL.fz);
  faceToward(PLACES.honZip, A); faceToward(PLACES.honZipEnd, B);
  var wood = 0x7a5a3a;
  function tower(p, hgt) {
    var gy = groundY(p.x, p.z), g = new THREE.Group(); g.position.set(p.x, gy, p.z); g.rotation.y = ZIPL.face;
    [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]].forEach(function (q) { var l = box(0.3, hgt, 0.3, wood); l.position.set(q[0], hgt / 2, q[1]); g.add(l); });
    var deck = box(3.8, 0.3, 3.8, 0x9a7a52); deck.position.y = hgt; g.add(deck);
    [[0, -1.8, 3.8, 0.12], [-1.8, 0, 0.12, 3.8], [1.8, 0, 0.12, 3.8]].forEach(function (r) { var rail = box(r[2], 0.12, r[3], wood); rail.position.set(r[0], hgt + 1.1, r[1]); g.add(rail); });
    var pole = box(0.35, 3.6, 0.35, 0x5b4028); pole.position.set(0, hgt + 1.8, 1.6); g.add(pole);
    var stairs = box(1.2, 0.2, Math.hypot(hgt, hgt * 1.2)); stairs.material = mat(0x9a7a52); stairs.position.set(0, hgt / 2, -1.9 - hgt * 0.6); stairs.rotation.x = -Math.atan2(hgt, hgt * 1.2); g.add(stairs);
    scene.add(g); return g;
  }
  tower(A, 7.5); tower(B, 3.2);
  // the cable, in short straight pieces along the sag
  var cm = mat(0x3d3a37), N = 40;
  for (var i = 0; i < N; i++) {
    var p0 = zipAt(i / N), p1 = zipAt((i + 1) / N), L = Math.hypot(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z), seg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, L, 4), cm);
    seg.position.set((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2); seg.lookAt(p1.x, p1.y, p1.z); seg.rotateX(Math.PI / 2); scene.add(seg);
  }
  signPost(at(PLACES.honZip, 3.5, 1), "Zippin' Up · Connor", 22); PLACES.honZip.size = [4, 8, 4];
  signPost(at(PLACES.honZipEnd, -3, 1), "Zippin' Up · end of the line", 22); PLACES.honZipEnd.size = [4, 4, 4];
  signPost(honP(-148, 47), "Zippin' Up · zipline and falls", 24);
  ribbon(densify([[HON_OX - 150, 42], [HON_OX - 158, 30], [PLACES.honZip.x + 2, PLACES.honZip.z + 4]], 4), 3, 0x8a6a45, 0.15);   // dirt road from Māmane St
  // the falls: two scrolling sheets of water down the headwall, a plunge pool, spray, and the streams above and below
  var HA = AREAS.honokaa, FX = HON_OX + GUL.x, top = groundY(FX, GUL.wf + 1), bot = groundY(FX, GUL.wf - 12), hgt = top - bot;
  function drawnY(x, z) { return Math.max(meshY(HA, x, z), groundY(x, z)); }
  var zv = GUL.wf - 2;   // where the sheet drops: the first spot downstream where the drawn ground is down at the gulch floor
  while (zv > GUL.wf - 16 && Math.max(drawnY(FX - 3, zv), drawnY(FX, zv), drawnY(FX + 3, zv)) > bot + 0.6) zv -= 0.25;
  zv -= 0.6;
  var c = document.createElement('canvas'); c.width = 64; c.height = 256; var g2 = c.getContext('2d');
  g2.fillStyle = '#d6f0f7'; g2.fillRect(0, 0, 64, 256);
  for (var k = 0; k < 110; k++) { g2.fillStyle = 'rgba(255,255,255,' + (0.35 + Math.random() * 0.6) + ')'; g2.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 3, 18 + Math.random() * 60); }
  for (var k2 = 0; k2 < 40; k2++) { g2.fillStyle = 'rgba(120,190,215,' + (0.2 + Math.random() * 0.3) + ')'; g2.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 2, 10 + Math.random() * 30); }
  var tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 3); ZIPL.fallTex = tex;
  // the sheet's path down the middle: over the lip, arcing out, then straight down to the pool. Each point stays above the drawn ground.
  var path = [], lipZ = GUL.wf + 2.5;
  for (var j = 0; j <= 10; j++) { var q = j / 10, z = lipZ + (zv - lipZ) * Math.sin(q * Math.PI / 2), y = top + 0.3 - 3.2 * q * q; path.push([z, y]); }
  for (var j2 = 1; j2 <= 8; j2++) path.push([zv - 0.05 * j2, top - 2.9 - (top - 2.9 - bot - 0.15) * j2 / 8]);
  path.forEach(function (p) { var need = Math.max(drawnY(FX - 3, p[0]), drawnY(FX, p[0]), drawnY(FX + 3, p[0])) + 0.5; if (p[1] < need && p[0] > zv) p[1] = need; });
  var pos = [], uv = [], idx = [], run = 0;
  path.forEach(function (p, i) {
    if (i) run += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]);
    pos.push(FX - 3.2, p[1], p[0], FX + 3.2, p[1], p[0]); uv.push(0, run / 12, 1, run / 12);
    if (i) { var b = (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  });
  var fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(idx);
  var sheet = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })); scene.add(sheet);
  ZIPL.fall = { x: FX, y: bot + hgt * 0.55, z: zv, top: top, bot: bot, zv: zv, path: path };
  // a rainbow in the spray, facing the zipline: seven bands from violet (inside) to red (outside)
  var RB = [0x7a3fb3, 0x3b4cc0, 0x1f6fd1, 0x3f9b4a, 0xf2c14e, 0xf08a24, 0xd2232a], rg = new THREE.RingGeometry(13, 16.5, 48, 6, 0, Math.PI), col = [], cc = new THREE.Color();
  for (var rj = 0; rj <= 6; rj++) for (var ri = 0; ri <= 48; ri++) { cc.setHex(RB[rj]); col.push(cc.r, cc.g, cc.b); }
  rg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  var rainbow = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  var rcx = FX + 4, rcz = zv - 9, aim = zipAt(0.3); rainbow.position.set(rcx, bot - 1, rcz); rainbow.rotation.y = Math.atan2(aim.x - rcx, aim.z - rcz);
  scene.add(rainbow); ZIPL.rainbow = rainbow;
  var pool = new THREE.Mesh(new THREE.CircleGeometry(9, 24), new THREE.MeshLambertMaterial({ color: 0x3a9ec0, transparent: true, opacity: 0.92 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(FX, bot + 0.3, zv - 6); scene.add(pool);
  var sc = document.createElement('canvas'); sc.width = sc.height = 64; var g3 = sc.getContext('2d'), rg = g3.createRadialGradient(32, 32, 2, 32, 32, 32);
  rg.addColorStop(0, 'rgba(255,255,255,.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g3.fillStyle = rg; g3.fillRect(0, 0, 64, 64);
  var smat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, opacity: 0.55, depthWrite: false });
  for (var j3 = 0; j3 < 6; j3++) { var sp = new THREE.Sprite(smat); sp.position.set(FX - 4 + j3 * 1.6, bot + 1.5 + (j3 % 2) * 2, zv - 1.5 - (j3 % 3)); sp.scale.set(9, 7, 1); scene.add(sp); ZIPL.spray.push(sp); }
  function water(pts, w, col) {   // a strip of water following the ground (not a road: no minimap road, no tree clearing)
    var pos = [], idx = [];
    pts.forEach(function (p, i) { var y = Math.max(drawnY(p[0] - w / 2, p[1]), drawnY(p[0], p[1]), drawnY(p[0] + w / 2, p[1])) + 0.25; pos.push(p[0] - w / 2, y, p[1], p[0] + w / 2, y, p[1]); if (i) { var q = (i - 1) * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } });
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  }
  var upPts = [], dnPts = [];
  for (var z = lipZ; z <= 150; z += 3) upPts.push([FX + Math.sin(z * 0.05) * 0.8, z]);
  for (var z2 = zv - 13; z2 >= cliffZ(GUL.x) + 4; z2 -= 3) dnPts.push([FX + Math.sin(z2 * 0.06) * 3, z2]);
  water(upPts, 2.4, 0x4aa9c9); water(dnPts, 5, 0x3a9ec0);
})();
function meshY(A, x, z) {   // height of the drawn terrain (triangles between grid points), which can differ from groundY on steep ground
  var lx = x - A.ox, s = A.mesh / A.seg, h0 = A.mesh / 2, gx = Math.floor((lx + h0) / s), gz = Math.floor((z + h0) / s);
  var x0 = -h0 + gx * s, z0 = -h0 + gz * s, u = (lx - x0) / s, v = (z - z0) / s;
  var ha = A.h(x0, z0), hb = A.h(x0, z0 + s), hc = A.h(x0 + s, z0 + s), hd = A.h(x0 + s, z0);
  return u + v <= 1 ? ha + u * (hd - ha) + v * (hb - ha) : hc + (1 - u) * (hb - hc) + (1 - v) * (hd - hc);
}
function zipAt(t) {   // a point on the cable, t from 0 (start tower) to 1 (end tower)
  var A = ZIPL.a, B = ZIPL.b;
  return { x: A.x + (B.x - A.x) * t, z: A.z + (B.z - A.z) * t, y: ZIPL.yA + (ZIPL.yB - ZIPL.yA) * t - ZIPL.sag * 4 * t * (1 - t) };
}
function zipClear(lx, z) {   // keep trees off the cable line, the towers and the plunge pool
  var A = ZIPL.a, B = ZIPL.b, x = lx + HON_OX, t = clamp(((x - A.x) * (B.x - A.x) + (z - A.z) * (B.z - A.z)) / (ZIPL.len * ZIPL.len), 0, 1);
  return dist(x, z, A.x + (B.x - A.x) * t, A.z + (B.z - A.z) * t) > 10 && dist(lx, z, GUL.x, GUL.wf - 8) > 18;
}
function animateFalls(tt) {
  if (!ZIPL.fallTex || areaAt(px) !== AREAS.honokaa) return;
  ZIPL.fallTex.offset.y = (tt * 0.9) % 1;
  ZIPL.spray.forEach(function (sp, i) { var k = 1 + Math.sin(tt * 2.2 + i * 1.7) * 0.15; sp.scale.set(9 * k, 7 * k, 1); });
  if (ZIPL.rainbow) { ZIPL.rainbow.material.opacity = (0.36 + Math.sin(tt * 0.9) * 0.08) * dn.k; ZIPL.rainbow.visible = dn.k > 0.15; }   // v1.7: a rainbow needs sunshine
}

// The ride. Connor straps you in at the start tower; you ride to the end tower with Rooster flying alongside.
// Selfie (Space, F or the button): a camera at arm's length shoots back at Iziah. The meter shows how well the falls sits in the frame.
var zip = { on: false, s: 0, v: 0, shots: 0, best: null, flash: 0, side: 1, arm: 1, q: 0, said: false, rideCam: null };
var selfieCam = new THREE.PerspectiveCamera(70, 1, 0.1, 1400);
function zipStartTower() { var P = PLACES.honZip; return P; }
function startZip() {
  var Z = (STORY && STORY.zip) || {};
  zip.on = true; zip.s = 0; zip.v = 0; zip.shots = Z.shots || 3; zip.best = null; zip.flash = 0; zip.said = false;
  var F = { x: ZIPL.fx, z: ZIPL.fz }, S = { x: F.z, z: -F.x }, f = ZIPL.fall, toF = { x: f.x - ZIPL.a.x, z: f.z - ZIPL.a.z };
  zip.side = (toF.x * S.x + toF.z * S.z) > 0 ? 1 : -1;   // which side of the line the falls is on
  zip.arm = -zip.side;                                   // hold the camera out on the other side, so the falls ends up behind you
  heading = ZIPL.face; keys = {}; touch.act = false; hOff = 0; vy = 0;
  document.body.classList.add('zipping'); $('zip-hud').hidden = false; $('prompt').style.display = 'none';
  updateZipHud(true);
  roosterSay(RT.zipStart || 'Wait until we pass the falls, then shoot with the falls behind you!', true);
}
// The selfie: a phone at arm's length in front of Iziah's face, held out on the side away from the falls, aimed between his
// face and the falls so both are in the shot. The photo is rendered from that camera at 4:3 (not cropped from the screen).
var SELFIE = { fov: 62, aspect: 4 / 3, w: 480, h: 360 }, _hv = new THREE.Vector3(), selfieRT = null;
function headPos(c) {   // Iziah's face, from the rig's head bone (or an estimate under the trolley)
  if (iziah && iziah.bones && iziah.bones.head && iziah.bones.head.getWorldPosition) {
    player.updateMatrixWorld(true); iziah.bones.head.getWorldPosition(_hv);
    if (isFinite(_hv.x) && isFinite(_hv.y) && Math.abs(_hv.y - c.y) < 4 && dist(_hv.x, _hv.z, c.x, c.z) < 3) return { x: _hv.x, y: _hv.y + 0.12, z: _hv.z };
  }
  return { x: c.x, y: c.y - 0.85, z: c.z };
}
function fallsPoints() { var f = ZIPL.fall, z = f.zv - 0.2; return [{ x: f.x, y: f.top - 1.5, z: z + 0.6 }, { x: f.x, y: (f.top + f.bot) / 2, z: z }, { x: f.x, y: f.bot + 3, z: z }]; }
function selfiePose() {
  var t = clamp(zip.s / ZIPL.len, 0, 1), c = zipAt(t), F = { x: ZIPL.fx, z: ZIPL.fz }, S = { x: F.z, z: -F.x };
  var head = headPos(c), cam = { x: head.x + F.x * 1.15 + S.x * zip.arm * 0.6, y: head.y + 0.3, z: head.z + F.z * 1.15 + S.z * zip.arm * 0.6 };
  var fm = fallsPoints()[1];
  function unit(a, b) { var x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1; return { x: x / l, y: y / l, z: z / l, l: l }; }
  var dH = unit(cam, head), dF = unit(cam, fm), lx = dH.x * 0.55 + dF.x * 0.45, ly = dH.y * 0.55 + dF.y * 0.45, lz = dH.z * 0.55 + dF.z * 0.45, ll = Math.hypot(lx, ly, lz) || 1;
  return { t: t, c: c, head: head, cam: cam, F: F, S: S, look: { x: cam.x + lx / ll * 10, y: cam.y + ly / ll * 10, z: cam.z + lz / ll * 10 }, dir: { x: lx / ll, y: ly / ll, z: lz / ll }, dH: dH, dF: dF };
}
function seen(a, b) {   // is point b visible from a? (no drawn ground in between)
  var HA = AREAS.honokaa;
  for (var i = 1; i < 24; i++) { var k = i / 24, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k; if (y < Math.max(meshY(HA, x, z), groundY(x, z)) + 0.3) return false; }
  return true;
}
function selfieScore() {
  var P = selfiePose(), d = P.dir, f = ZIPL.fall;
  // where the falls sits in the photo: angles off the centre, across and up/down
  var right = { x: -d.z, z: d.x }, rl = Math.hypot(right.x, right.z) || 1; right.x /= rl; right.z /= rl;
  var w = P.dF, fwd = w.x * d.x + w.y * d.y + w.z * d.z, across = Math.atan2(w.x * right.x + w.z * right.z, fwd) * 180 / Math.PI, up = Math.asin(clamp(w.y, -1, 1)) * 180 / Math.PI - Math.asin(clamp(d.y, -1, 1)) * 180 / Math.PI;
  var halfV = SELFIE.fov / 2, halfH = Math.atan(Math.tan(halfV * Math.PI / 180) * SELFIE.aspect) * 180 / Math.PI;
  var inFrame = fwd > 0 && Math.abs(across) < halfH - 4 && Math.abs(up) < halfV - 4;
  var vis = fallsPoints().filter(function (q) { return seen(P.cam, q); }).length / 3;
  var sep = Math.acos(clamp(P.dH.x * w.x + P.dH.y * w.y + P.dH.z * w.z, -1, 1)) * 180 / Math.PI;
  var size = clamp(Math.atan2(f.top - f.bot, w.l) * 180 / Math.PI / 30, 0.3, 1);
  var sepK = sep < 9 ? 0.45 : sep <= 15 ? 0.85 : sep <= 32 ? 1 : Math.max(0.6, 1 - (sep - 32) / 40);   // beside your face, not behind it or off at the edge
  var q = (inFrame ? 1 : 0) * vis * size * sepK;
  var R = rooster, rp = { x: R.x, y: Math.max(groundY(R.x, R.z), 0) + R.y + 0.6, z: R.z }, rx = rp.x - P.cam.x, ry = rp.y - P.cam.y, rz = rp.z - P.cam.z, rlen = Math.hypot(rx, ry, rz) || 1;
  var roo = (rx * d.x + ry * d.y + rz * d.z) / rlen > Math.cos(28 * Math.PI / 180) && q > 0;
  var tip = !inFrame ? (P.t < 0.35 && fwd <= 0.2 ? 'Not yet: the falls is still ahead' : 'The falls is out of the shot') : vis === 0 ? 'The cliff is hiding the falls' : sep < 9 ? 'The falls is behind your head' : q < 0.85 ? (vis < 1 ? 'Part of the falls is hidden' : sep > 32 ? 'Almost: the falls is at the edge of the shot' : 'The falls is getting small') : 'Now!';
  return { q: clamp(q, 0, 1), ang: sep, dist: w.l, rooster: roo, tip: tip, across: across, up: up, vis: vis };
}
function zipStars(q) { return q >= 0.85 ? 3 : q >= 0.5 ? 2 : q > 0.05 ? 1 : 0; }
function starText(n) { return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n); }
function captureSelfie(sc) {
  var out = document.createElement('canvas'); out.width = 360; out.height = 300; var c = out.getContext('2d');
  c.fillStyle = '#f6efdc'; c.fillRect(0, 0, 360, 300);
  try {
    var P = selfiePose(), W = SELFIE.w, H = SELFIE.h;
    selfieCam.fov = SELFIE.fov; selfieCam.aspect = SELFIE.aspect; selfieCam.near = 0.05; selfieCam.updateProjectionMatrix();
    selfieCam.position.set(P.cam.x, P.cam.y, P.cam.z); selfieCam.lookAt(P.look.x, P.look.y, P.look.z);
    if (!selfieRT) selfieRT = new THREE.WebGLRenderTarget(W, H);
    renderer.setRenderTarget(selfieRT); renderer.render(scene, selfieCam);
    var buf = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(selfieRT, 0, 0, W, H, buf); renderer.setRenderTarget(null);
    var img = new ImageData(W, H), row = W * 4;
    for (var y = 0; y < H; y++) img.data.set(buf.subarray((H - 1 - y) * row, (H - y) * row), y * row);   // WebGL rows run bottom-up
    var tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; tmp.getContext('2d').putImageData(img, 0, 0);
    c.drawImage(tmp, 0, 0, W, H, 12, 12, 336, 252);
  } catch (e) { try { renderer.setRenderTarget(null); } catch (e2) {} }
  c.fillStyle = '#14233a'; c.font = 'bold 16px Georgia'; c.textAlign = 'left'; c.fillText("Zippin' Up · Honokaʻa", 14, 288);
  c.fillStyle = '#b8922a'; c.font = 'bold 18px system-ui'; c.textAlign = 'right'; c.fillText(starText(zipStars(sc.q)), 346, 289);
  try { return out.toDataURL('image/jpeg', 0.82); } catch (e) { return ''; }
}
function takeSelfie() {
  if (!zip.on || zip.shots <= 0) return;
  zip.shots--; var sc = selfieScore(), n = zipStars(sc.q), img = captureSelfie(sc);
  zip.flash = 0.35; $('zip-flash').style.opacity = 1;
  if (!zip.best || sc.q > zip.best.q) zip.best = { q: sc.q, stars: n, img: img, rooster: sc.rooster };
  toast('Snap! ' + starText(n) + (sc.rooster ? ' · Rooster photobomb!' : '') + (n === 0 ? ' · no falls in that one' : ''));
  updateZipHud(true);
}
var zipHudKey = '';
function updateZipHud(force) {
  var sc = zip.q, n = zipStars(sc), key = Math.round(sc * 20) + '|' + zip.shots + '|' + zip.tip;
  if (!force && key === zipHudKey) return; zipHudKey = key;
  $('zip-bar').style.width = Math.round(sc * 100) + '%'; $('zip-bar').style.background = n === 3 ? '#ffd34d' : n === 2 ? '#7ee08a' : '#c9ced1';
  $('zip-tip').textContent = (zip.tip || '') + ' · ' + starText(n);
  $('zip-shots').textContent = zip.shots + ' shot' + (zip.shots === 1 ? '' : 's') + ' left';
  $('zip-snap').disabled = zip.shots <= 0;
}
function zipUpdate(dt, realDt) {
  var Z = (STORY && STORY.zip) || {}, vmax = Z.speed || 14, t0 = zip.s / ZIPL.len;
  zip.v += ((t0 < 0.9 ? vmax : 2.5) - zip.v) * Math.min(1, dt * (t0 < 0.9 ? 0.9 : 2.2));
  zip.s = Math.min(ZIPL.len, zip.s + zip.v * dt);
  var P = selfiePose(), sc = selfieScore(); zip.q = sc.q; zip.tip = sc.tip;
  px = P.c.x; pz = P.c.z; heading = ZIPL.face;
  player.position.set(P.c.x, P.c.y - 2.45, P.c.z); player.rotation.y = heading;
  // Rooster flies alongside, on the falls side, a little behind
  var R = rooster, rx = P.c.x + P.S.x * zip.side * 1.8 - P.F.x * 1.2, rz = P.c.z + P.S.z * zip.side * 1.8 - P.F.z * 1.2, ry = P.c.y - 1.2 + Math.sin(performance.now() / 180) * 0.25;
  R.mode = 'zip'; R.x = rx; R.z = rz; R.y = ry - Math.max(groundY(rx, rz), 0); R.face = heading;
  if (!zip.said && sc.q >= 0.85) { zip.said = true; roosterSay(RT.zipNow || 'Now! The falls is right behind you!', true); }
  // camera: behind and off to the side away from the falls, looking ahead toward it
  var cx = P.c.x - P.F.x * 6.5 - P.S.x * zip.side * 3.2, cz = P.c.z - P.F.z * 6.5 - P.S.z * zip.side * 3.2, cy = P.c.y - 0.6;
  setCam(cx, cy, cz, P.c.x + P.F.x * 5 + P.S.x * zip.side * 5, P.c.y - 2.2, P.c.z + P.F.z * 5 + P.S.z * zip.side * 5);
  if (zip.flash > 0) { zip.flash = Math.max(0, zip.flash - realDt); $('zip-flash').style.opacity = zip.flash / 0.35; }
  updateZipHud();
  if (zip.s >= ZIPL.len - 0.01) endZip();
}
function endZip() {
  zip.on = false; document.body.classList.remove('zipping'); $('zip-hud').hidden = true; $('zip-flash').style.opacity = 0;
  var E = PLACES.honZipEnd; px = E.x; pz = E.z; heading = ZIPL.face; yaw = heading + Math.PI; hOff = 0; vy = 0; placePlayer();
  rooster.mode = 'follow'; rooster.x = px - 1.5; rooster.z = pz - 1.5; rooster.y = 0;
  var Z = (STORY && STORY.zip) || {}, b = zip.best, lines = [];
  save.zip.rides++;
  if (save.zip.rides === 1) { save.coins += Z.firstRide || 10; lines.push('First ride: +' + (Z.firstRide || 10) + ' KC.'); }
  if (b && b.stars > save.zip.best) { save.zip.best = b.stars; save.zip.photo = b.img || save.zip.photo; save.zip.rooster = !!b.rooster; }
  if (b && b.stars === 3 && !save.zip.paid3) { save.zip.paid3 = true; save.coins += Z.threeStar || 25; save.trust = clamp(save.trust + 5, 0, 100); lines.push((Z.threeStarLine || "Connor: That one's going on the Zippin' Up wall!") + ' +' + (Z.threeStar || 25) + ' KC, community trust +5.'); }
  persist(); refreshHUD();
  showSelfie(b, lines);
}
function showSelfie(b, lines, viewOnly) {
  var img = $('sf-img'), n = b ? b.stars : 0;
  img.hidden = !(b && b.img); if (b && b.img) img.src = b.img;
  img.alt = 'Selfie of Iziah on the zipline at Honokaʻa' + (n ? ', with the waterfall behind him' : '') + (b && b.rooster ? ' and Rooster flying alongside' : '') + '. ' + n + ' of 3 stars.';
  $('sf-h').textContent = viewOnly ? 'Your best waterfall selfie' : b ? 'Waterfall selfie: ' + starText(n) : 'No selfie this ride';
  $('sf-msg').textContent = viewOnly ? starText(n) + (save.zip.rooster ? ' · with Rooster' : '') : b ? (n === 3 ? 'The falls right behind you. Perfect.' : n === 2 ? 'Nice! Shoot a little sooner after you pass the falls for 3 stars.' : n === 1 ? 'The falls is in there, just small. Shoot sooner, right after you pass it.' : 'No falls in that one. Wait until you pass the falls, then watch the meter.') + (save.zip.best ? ' Best so far: ' + starText(save.zip.best) + '.' : '') : 'Press Selfie (Space or F) while you ride. Watch the meter.';
  $('sf-rewards').textContent = (lines || []).join(' ');
  $('sf-again').hidden = !!viewOnly;
  openOverlay('selfie'); setTimeout(function () { (viewOnly ? $('sf-close') : $('sf-again')).focus(); }, 30);
}
function zipBack() { var P = PLACES.honZip; px = P.x; pz = P.z; heading = ZIPL.face; yaw = heading + Math.PI; hOff = 0; placePlayer(); rooster.x = px - 1.5; rooster.z = pz - 1.5; }


/* ============================== v1.4 KO HAWAIʻI PAE ʻĀINA HELICOPTER (Kīlauea) + ʻIOLANI PALACE BONUS FLIGHT ============================== */
// Hold F at the helipad by the volcano bus stop: choose Easy, Normal or Hard and fly through 10 gold rings around the caldera.
// Steer with the joystick or the arrow keys / WASD (left and right turn, up climbs, down descends). Keep out of the gas plume over
// Halemaʻumaʻu and above the safe height: three warnings and the pilot turns back. Beat Hard to unlock the ʻIolani Palace flight.
var HELI = (STORY && STORY.heli) || { rings: 10, strikes: 3, difficulty: { normal: { name: 'Normal', speed: 24, ring: 12, assist: 0.1, plume: 34, need: 8, reward: 25 } }, lines: {} };
var heli = { on: false, diff: 'normal', D: null, x: 0, y: 0, z: 0, yaw: 0, vy: 0, roll: 0, rings: [], next: 0, got: 0, strikes: 0, warnT: 0, plumeT: 0, lowT: 0, t: 0, inPlume: false, low: false };
var PLUME = { x: VOL_OX + HMM.x, z: HMM.z };
var heliG = (function buildHelipad() {
  var p = PLACES.volHeli, gy = groundY(p.x, p.z);
  var pad = new THREE.Mesh(new THREE.CircleGeometry(7, 32), mat(0x3d3a37)); pad.rotation.x = -Math.PI / 2; pad.position.set(p.x, gy + 0.08, p.z); scene.add(pad);
  var hm = paintPanel('H', 6, 6, '#ffd34d', '#3d3a37', 'bold {px}px system-ui, sans-serif'); hm.rotation.x = -Math.PI / 2; hm.position.set(p.x, gy + 0.1, p.z); scene.add(hm);
  var g = new THREE.Group(), cream = 0xf3e2c4, navy = 0x14233a;
  var body = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat(cream)); body.scale.set(1.25, 1.15, 2.3); body.position.y = 1.7; g.add(body);
  var glass = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x1d2b3a)); glass.scale.set(1.1, 0.9, 1.3); glass.position.set(0, 1.9, 1.3); glass.rotation.x = 0.9; g.add(glass);
  var stripe = box(2.55, 0.25, 3.6, navy); stripe.position.set(0, 1.35, -0.2); g.add(stripe);
  var boom = box(0.35, 0.4, 5, cream); boom.position.set(0, 2.1, -4.4); g.add(boom);
  var fin = box(0.12, 1.4, 0.9, navy); fin.position.set(0, 2.7, -6.8); g.add(fin);
  [-0.75, 0.75].forEach(function (x) { var sk = box(0.12, 0.12, 4.2, 0x2b2b30); sk.position.set(x, 0.1, 0.1); g.add(sk); [-1.2, 1.2].forEach(function (z) { var st = box(0.08, 0.8, 0.08, 0x2b2b30); st.position.set(x * 0.85, 0.5, z); g.add(st); }); });
  [1, -1].forEach(function (sd) { var t = paintPanel('KO HAWAIʻI PAE ʻĀINA', 2.6, 0.38, '#d4af37', '#14233a', 'bold {px}px Georgia'); t.position.set(sd * 1.27, 1.75, -0.3); t.rotation.y = sd * Math.PI / 2; g.add(t); });
  var mast = box(0.25, 0.6, 0.25, 0x2b2b30); mast.position.y = 3.0; g.add(mast);
  var rotor = new THREE.Group(); rotor.position.y = 3.35; g.add(rotor);
  [0, Math.PI / 2].forEach(function (a) { var bl = box(10, 0.06, 0.32, 0x2b2b30); bl.rotation.y = a; rotor.add(bl); });
  var tail = new THREE.Group(); tail.position.set(0.25, 2.7, -6.8); g.add(tail);
  [0, Math.PI / 2].forEach(function (a) { var tb = box(0.05, 1.6, 0.18, 0x2b2b30); tb.rotation.x = a; tail.add(tb); });
  g.position.set(p.x, gy, p.z); g.rotation.y = p.face; scene.add(g);
  colliders.push({ x: p.x, z: p.z, face: p.face, hw: 1.6, hd: 4.5, r: 5.5 });
  g.userData = { rotor: rotor, tail: tail, home: { x: p.x, y: gy, z: p.z, face: p.face } };
  return g;
})();
var plumeSprites = (function () {   // the gas plume over Halemaʻumaʻu: soft grey puffs drifting up
  var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), rg = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  rg.addColorStop(0, 'rgba(225,222,215,.85)'); rg.addColorStop(1, 'rgba(225,222,215,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  var m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.6, depthWrite: false, fog: true }), out = [];
  for (var i = 0; i < 14; i++) { var s = new THREE.Sprite(m); s.userData = { k: i / 14, r: 6 + Math.random() * 10, a: Math.random() * 6.283 }; scene.add(s); out.push(s); }
  return out;
})();
function animatePlume(tt) {
  if (!volcanoInView()) return;
  var base = groundY(PLUME.x, PLUME.z), ek = typeof erupt !== 'undefined' && eruptOn() ? erupt.k : 0;   // v1.7: the eruption plume rises higher, wider and darker
  plumeSprites.forEach(function (s) {
    var u = (s.userData.k + tt * (0.02 + 0.015 * ek)) % 1, h = u * 220 * (1 + 0.8 * ek), w = (28 + u * 60) * (1 + 0.5 * ek);
    s.position.set(PLUME.x + Math.cos(s.userData.a + tt * 0.1) * s.userData.r + u * 30, base + 8 + h, PLUME.z + Math.sin(s.userData.a) * s.userData.r);
    s.scale.set(w, w * 0.8, 1); s.material.opacity = 0.55 + 0.15 * ek;
  });
  if (plumeSprites[0]) { var gr = 1 - 0.35 * ek; plumeSprites[0].material.color.setRGB(gr, gr * 0.97, gr * 0.93); }
  var hs = heliG.userData;
  if (!heli.on) { hs.rotor.rotation.y += 0.02; }
}
function heliRoute() {   // the rings, from story.js (heli.route): around the caldera, beside the plume, down in and back out over the rim
  var R = HELI.route || [[-40, 120, 40], [-115, 40, 50], [-150, -60, 35], [-95, -160, 70], ['plume', 50], [40, -125, 45], [70, -40, 40], [135, 15, 45], [75, 110, 45], [0, 150, 40]];
  return R.map(function (q) {
    var x, z, h;
    if (q[0] === 'plume') { x = PLUME.x; z = PLUME.z - (heli.D.plume + 18); h = q[1]; } else { x = VOL_OX + q[0]; z = q[1]; h = q[2]; }
    return { x: x, z: z, y: groundY(x, z) + h };
  });
}
function startHeli(diff) {
  closeOverlay('heli-menu');
  heli.diff = HELI.difficulty[diff] ? diff : 'normal'; heli.D = Object.assign({}, HELI.difficulty[heli.diff]);
  if (eruptOn()) heli.D.plume = Math.round(heli.D.plume * (ERUPT.heliPlume || 1.3));   // v1.7: the eruption plume is bigger
  var h = heliG.userData.home;
  heli.on = true; heli.x = h.x; heli.z = h.z; heli.y = h.y + 2; heli.yaw = h.face; heli.vy = 0; heli.roll = 0; heli.t = 0;
  heli.next = 0; heli.got = 0; heli.strikes = 0; heli.warnT = 3; heli.plumeT = 0; heli.lowT = 0; heli.climb = 4;
  var pts = heliRoute();
  heli.rings = pts.map(function (q, i) {
    var nx = (pts[i + 1] || pts[i]).x - (pts[i - 1] || { x: h.x }).x, nz = (pts[i + 1] || pts[i]).z - (pts[i - 1] || { z: h.z }).z;
    var m = new THREE.Mesh(new THREE.TorusGeometry(heli.D.ring, 0.7, 8, 36), new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.85 }));
    m.position.set(q.x, q.y, q.z); m.rotation.y = Math.atan2(nx, nz); scene.add(m);
    return { x: q.x, y: q.y, z: q.z, m: m, st: 'open' };
  });
  player.visible = false; if (rooster && rooster.g) rooster.g.visible = false;
  document.body.classList.add('flying'); $('heli-hud').hidden = false; keys = {}; clearLook();
  roosterSay(HELI.lines.start || 'Buckle up!', true); heliHud(true);
}
function heliSteer() {
  var sx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0) + (touch.on ? touch.mx : 0) + pad.mx;
  var sy = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0) + (touch.on ? touch.mz : 0) + pad.mz;
  return { x: clamp(sx, -1, 1), y: clamp(sy, -1, 1) };
}
function heliUpdate(dt, realDt) {
  var D = heli.D, st = heliSteer(), R = heli.rings[heli.next];
  heli.t += dt;
  if (heli.climb > 0) { heli.climb -= dt; heli.y += 10 * dt; }   // lift-off: about 40 m in 4 s
  // steering, with a gentle assist toward the next ring on Easy and Normal
  var turn = -st.x * 1.15, vy = st.y * 13;
  if (R && D.assist) {
    var want = Math.atan2(R.x - heli.x, R.z - heli.z), dA = Math.atan2(Math.sin(want - heli.yaw), Math.cos(want - heli.yaw));
    turn += clamp(dA * 1.6, -1, 1) * D.assist * (1 - Math.abs(st.x)); vy += clamp((R.y - heli.y) * 0.5, -10, 10) * D.assist * (1 - Math.abs(st.y));
  }
  heli.yaw += turn * dt; heli.vy += (vy - heli.vy) * Math.min(1, dt * 3);
  var sp = heli.climb > 0 ? D.speed * 0.4 : D.speed;
  heli.x += Math.sin(heli.yaw) * sp * dt; heli.z += Math.cos(heli.yaw) * sp * dt; heli.y += heli.vy * dt;
  var g = groundY(heli.x, heli.z); heli.y = clamp(heli.y, g + 6, g + 170);
  heli.roll += (turn * 0.35 - heli.roll) * Math.min(1, dt * 4);
  // warnings: in the plume, or below the safe height (30 m) for more than a second
  heli.warnT = Math.max(0, heli.warnT - dt);
  heli.inPlume = dist(heli.x, heli.z, PLUME.x, PLUME.z) < D.plume;
  heli.low = heli.climb <= 0 && heli.y - g < 30;
  heli.plumeT = heli.inPlume ? heli.plumeT + dt : 0; heli.lowT = heli.low ? heli.lowT + dt : 0;
  if ((heli.plumeT > 0.4 || heli.lowT > 1.2) && heli.warnT <= 0) {
    heli.strikes++; heli.warnT = 2.5; roosterSay(heli.inPlume ? HELI.lines.plume : HELI.lines.low, true);
    if (heli.strikes >= HELI.strikes) { endHeli(false, 'warnings'); return; }
  }
  // rings, in order: through it (within its radius), or past it (missed)
  if (R) {
    var d3 = Math.hypot(R.x - heli.x, R.y - heli.y, R.z - heli.z), fwd = Math.sin(heli.yaw) * (R.x - heli.x) + Math.cos(heli.yaw) * (R.z - heli.z);
    if (d3 < D.ring) { R.st = 'got'; heli.got++; R.m.material.color.setHex(0x5ee05e); R.m.material.opacity = 0.35; heli.next++; toast(HELI.lines.ring || 'Through the ring!'); }
    else if (fwd < -6 && d3 < D.ring * 4 + 20) { R.st = 'miss'; R.m.material.color.setHex(0xb3262b); R.m.material.opacity = 0.3; heli.next++; roosterSay(HELI.lines.miss, true); }
    else if (fwd < -40) { R.st = 'miss'; R.m.material.opacity = 0.2; heli.next++; }
  }
  heli.rings.forEach(function (r, i) { if (r.st === 'open') { var on = i === heli.next; r.m.material.color.setHex(on ? 0xffd34d : 0xb8922a); r.m.material.opacity = on ? 0.95 : 0.55; r.m.rotation.z += dt * (on ? 1.2 : 0); } });
  // the helicopter, Iziah's position and the chase camera
  var G = heliG; G.position.set(heli.x, heli.y, heli.z); G.rotation.set(0, heli.yaw, 0); G.rotateZ(-heli.roll); G.rotateX(0.08);
  G.userData.rotor.rotation.y += dt * 30; G.userData.tail.rotation.x += dt * 40;
  px = heli.x; pz = heli.z; heading = heli.yaw;
  var cx = heli.x - Math.sin(heli.yaw) * 16, cz = heli.z - Math.cos(heli.yaw) * 16, cy = heli.y + 6;
  setCam(cx, cy, cz, heli.x + Math.sin(heli.yaw) * 22, heli.y - 2, heli.z + Math.cos(heli.yaw) * 22);
  $('heli-haze').style.opacity = heli.inPlume ? 0.55 : 0;
  heliHud();
  if (heli.next >= heli.rings.length) endHeli(heli.got >= D.need, 'route');
}
var heliHudKey = '';
function heliHud(force) {
  var R = heli.rings[heli.next], g = groundY(heli.x, heli.z), alt = Math.round(heli.y - g);
  var key = heli.got + '|' + heli.next + '|' + heli.strikes + '|' + (heli.inPlume ? 1 : 0) + '|' + (heli.low ? 1 : 0) + '|' + Math.round(alt / 5) + '|' + (R ? Math.round(dist(heli.x, heli.z, R.x, R.z) / 10) : 0);
  if (!force && key === heliHudKey) return; heliHudKey = key;
  $('heli-rings').textContent = 'Rings ' + heli.got + ' of ' + heli.rings.length + ' · need ' + heli.D.need + ' · ' + heli.D.name;
  $('heli-strikes').textContent = 'Warnings ' + '●●●●●'.slice(0, heli.strikes) + '○○○○○'.slice(0, Math.max(0, HELI.strikes - heli.strikes));
  $('heli-alt').textContent = 'Height ' + alt + ' m' + (heli.low ? ' · too low!' : '') + (heli.inPlume ? ' · in the plume!' : '');
  $('heli-alt').classList.toggle('warn', heli.low || heli.inPlume);
  $('heli-next').textContent = R ? 'Next ring: ' + Math.round(dist(heli.x, heli.z, R.x, R.z)) + ' m ' + relDir(R.x, R.z) + (R.y - heli.y > 8 ? ', climb' : R.y - heli.y < -8 ? ', go lower' : '') : '';
}
function endHeli(won, why) {
  heli.on = false; document.body.classList.remove('flying'); $('heli-hud').hidden = true; $('heli-haze').style.opacity = 0;
  heli.rings.forEach(function (r) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); }); var got = heli.got, n = heli.rings.length; heli.rings = [];
  var h = heliG.userData.home; heliG.position.set(h.x, h.y, h.z); heliG.rotation.set(0, h.face, 0);
  var p = PLACES.volHeli, side = at(p, 5, 0); px = side.x; pz = side.z; heading = p.face; yaw = heading + Math.PI; hOff = 0; vy = 0; placePlayer();
  player.visible = true; if (rooster && rooster.g) { rooster.g.visible = true; rooster.mode = 'follow'; rooster.x = px - 1.5; rooster.z = pz - 1.5; rooster.y = 0; }
  var S = save.heli, lines = [], D = heli.D;
  S.best[heli.diff] = Math.max(S.best[heli.diff] || 0, got);
  if (won) {
    S.cleared[heli.diff] = true;
    if (!S.paid[heli.diff]) { S.paid[heli.diff] = true; save.coins += D.reward; save.trust = clamp(save.trust + 3, 0, 100); lines.push('First clear on ' + D.name + ': +' + D.reward + ' KC, community trust +3.'); }
    if (heli.diff === 'hard' && !S.palace) { S.palace = true; lines.push(HELI.lines.unlocked || 'The ʻIolani Palace flight is unlocked.'); }
  }
  persist(); refreshHUD();
  $('hr-h').textContent = won ? (HELI.lines.win || 'Great flying!') : why === 'warnings' ? (HELI.lines.lose || 'Your pilot turns back.') : 'Not enough rings this time';
  $('hr-msg').textContent = got + ' of ' + n + ' rings on ' + D.name + ' (you needed ' + D.need + ').' + (won ? '' : why === 'warnings' ? ' Three warnings: keep out of the plume and above 30 m.' : ' The next ring glows bright gold; the panel says which way it is.');
  $('hr-rewards').textContent = lines.join(' ');
  $('hr-palace').hidden = !S.palace;
  openOverlay('heli-res'); setTimeout(function () { (S.palace && won && heli.diff === 'hard' ? $('hr-palace') : $('hr-again')).focus(); }, 30);
}
function openHeliMenu() {
  var S = save.heli, box2 = $('hm-diff'); box2.innerHTML = '';
  Object.keys(HELI.difficulty).forEach(function (id, i) {
    var D = HELI.difficulty[id], b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (i === 1 ? ' alt' : '');
    b.textContent = 'Fly · ' + D.name + (S.cleared[id] ? ' (cleared, best ' + (S.best[id] || 0) + ')' : ' · need ' + D.need + ' of ' + HELI.rings);
    b.setAttribute('data-heli', id); b.addEventListener('click', function () { startHeli(id); }); box2.appendChild(b);
  });
  $('hm-intro').textContent = HELI.intro || '';
  $('hm-palace').disabled = !S.palace; $('hm-palace').textContent = S.palace ? 'Fly over ʻIolani Palace (bonus)' : 'ʻIolani Palace flight: beat Hard to unlock';
  openOverlay('heli-menu'); setTimeout(function () { var f = document.querySelector('#hm-diff .btn.alt'); if (f) f.focus(); }, 30);
}
// ʻIolani Palace: a simplified model far from the island areas (x 16000), built the first time you take the bonus flight
var palaceBuilt = false;
PLACES.iolaniPalace = { name: 'iolaniPalace', area: 'oahu', x: 16000, z: 0, face: 0, y0: 0 };
function buildPalace() {
  if (palaceBuilt) return; palaceBuilt = true;
  var O = { x: 16000, z: 0 }, G = new THREE.Group(); G.position.set(O.x, 0, O.z); scene.add(G);
  function add(m, x, y, z, ry) { m.position.set(x, y, z); if (ry) m.rotation.y = ry; G.add(m); return m; }
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), mat(0x6f8f5a)); ground.rotation.x = -Math.PI / 2; add(ground, 0, 0, 0);
  var sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 500), mat(0x1f78b0)); sea.rotation.x = -Math.PI / 2; add(sea, 0, 0.05, -560);
  [[-260, 380, 120], [-40, 420, 150], [200, 400, 130], [420, 360, 110]].forEach(function (k) { var c = new THREE.Mesh(new THREE.ConeGeometry(k[2], k[2] * 1.2, 7), mat(0x3f6b3a)); add(c, k[0], k[2] * 0.6, k[1]); });   // mountains behind
  for (var sx = -560; sx <= 560; sx += 140) { var st = box(8, 0.1, 1100, 0x4a4a4c); add(st, sx + 70, 0.08, 0); }
  for (var sz = -280; sz <= 560; sz += 140) { var st2 = box(1100, 0.1, 8, 0x4a4a4c); add(st2, 0, 0.09, sz + 70); }
  var rr = mulberry32(5);
  for (var bx = -560; bx < 560; bx += 140) for (var bz = -280; bz < 560; bz += 140) {
    if (Math.abs(bx + 70) < 140 && Math.abs(bz + 70) < 140) continue;   // the palace grounds
    for (var k = 0; k < 4; k++) { var w = 18 + rr() * 30, d = 18 + rr() * 30, h = 8 + rr() * (Math.abs(bx) < 300 ? 40 : 18); var b = box(w, h, d, [0xd9d2c4, 0xc8c2b6, 0xe6dccb, 0xb9b3a8][k]); add(b, bx + 20 + (k % 2) * 60 + rr() * 10, h / 2, bz + 20 + Math.floor(k / 2) * 60 + rr() * 10); }
  }
  var lawn = box(170, 0.2, 150, 0x5d9a46); add(lawn, 0, 0.1, 0);
  [[0, -75, 170, 1], [0, 75, 170, 1], [-85, 0, 1, 150], [85, 0, 1, 150]].forEach(function (f) { var wall = box(f[2] || 1, 1.4, f[3] === 1 ? 1 : 150, 0xd8d0c0); if (f[3] === 1) wall = box(170, 1.4, 1, 0xd8d0c0); else wall = box(1, 1.4, 150, 0xd8d0c0); add(wall, f[0], 0.7, f[1]); });
  var drive = new THREE.Mesh(new THREE.RingGeometry(26, 31, 40), mat(0xd9cfb8)); drive.rotation.x = -Math.PI / 2; add(drive, 0, 0.25, 0);
  // the palace: two storeys over a raised basement, verandas with columns all round, four corner towers and taller centre towers
  var wallC = 0xcdb894, trim = 0xf3efe6, roofC = 0x55565c, P = new THREE.Group(); G.add(P);
  function pb(w, h, d, c, x, y, z) { var m = box(w, h, d, c); m.position.set(x, y, z); P.add(m); return m; }
  pb(44, 2.4, 32, 0xb9a988, 0, 1.2, 0);           // raised basement
  pb(40, 12, 28, wallC, 0, 8.4, 0);               // two storeys
  pb(41, 0.6, 29, trim, 0, 8.4, 0); pb(42, 0.8, 30, trim, 0, 14.6, 0);   // floor line and cornice
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (c) {   // corner towers
    var x = c[0] * 19, z = c[1] * 13; pb(7, 15.5, 7, wallC, x, 9.95, z); pb(7.6, 0.6, 7.6, trim, x, 17.8, z);
    var rf = new THREE.Mesh(new THREE.ConeGeometry(5.2, 4.2, 4), mat(roofC)); rf.rotation.y = Math.PI / 4; rf.position.set(x, 20.2, z); P.add(rf);
  });
  [[0, -15.5, 24], [0, 15.5, 21]].forEach(function (c, i) {   // centre towers, front (taller) and back
    pb(10, c[2] - 2.4, 6, wallC, c[0], 2.4 + (c[2] - 2.4) / 2, c[1]); pb(10.6, 0.6, 6.6, trim, c[0], c[2], c[1]);
    var rf = new THREE.Mesh(new THREE.ConeGeometry(6.6, 5, 4), mat(roofC)); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.65); rf.position.set(c[0], c[2] + 2.8, c[1]); P.add(rf);
    if (i === 0) { var pole = box(0.2, 7, 0.2, 0xeeeeee); pole.position.set(0, c[2] + 7, c[1]); P.add(pole); var fl = hawaiianFlag(); fl.position.set(1.6, c[2] + 9.2, c[1]); P.add(fl); }
  });
  [-1, 1].forEach(function (side) {   // verandas, front and back: two levels of columns
    var z = side * 16.5; pb(34, 0.5, 4, trim, 0, 8.5, z); pb(34, 0.5, 4, trim, 0, 14.7, z);
    for (var x = -16; x <= 16; x += 3.2) { if (Math.abs(x) < 5.5) continue; pb(0.45, 6, 0.45, trim, x, 5.5, z + side * 1.6); pb(0.45, 6, 0.45, trim, x, 11.7, z + side * 1.6); }
  });
  [-1, 1].forEach(function (side) { var x = side * 21; for (var z = -10; z <= 10; z += 3.4) { pb(0.45, 12, 0.45, trim, x + side * 1.5, 8.6, z); } pb(3.2, 0.5, 24, trim, x + side * 0.8, 14.7, 0); });
  for (var wy = 0; wy < 2; wy++) for (var wx = -14; wx <= 14; wx += 4.6) { if (Math.abs(wx) < 5) continue; [-14.05, 14.05].forEach(function (wz) { pb(1.6, 3.2, 0.1, 0x2e3a48, wx, 5.4 + wy * 6.2, wz); }); }
  var steps = pb(10, 2.4, 6, trim, 0, 1.2, -19); steps.scale.y = 1;
  // the Coronation Pavilion: an open, round pavilion with a dome, front left on the lawn
  var pv = new THREE.Group(); pv.position.set(-34, 0, -40); G.add(pv);
  var pvb = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.4, 1.2, 8), mat(trim)); pvb.position.y = 0.6; pv.add(pvb);
  for (var c8 = 0; c8 < 8; c8++) { var col = box(0.35, 4.5, 0.35, trim); col.position.set(Math.cos(c8 * Math.PI / 4) * 4.4, 3.4, Math.sin(c8 * Math.PI / 4) * 4.4); pv.add(col); }
  var dome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x6f9a8a)); dome.position.y = 5.7; pv.add(dome);
  // ʻIolani Barracks: a crenellated building on the grounds
  var ba = new THREE.Group(); ba.position.set(55, 0, 40); G.add(ba);
  var bb = box(26, 7, 12, 0xeae4d6); bb.position.y = 3.5; ba.add(bb);
  for (var cx = -12; cx <= 12; cx += 3) { var mer = box(1.4, 1.4, 12.2, 0xeae4d6); mer.position.set(cx, 7.7, 0); ba.add(mer); }
  [[-60, -50], [62, -48], [-58, 52], [-20, 58], [30, -60], [70, 5]].forEach(function (t) {   // banyan and monkeypod trees
    var tr = box(1.6, 6, 1.6, 0x5b4028); add(tr, t[0], 3, t[1]); var cn = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8), mat(0x3d7a3a)); cn.scale.y = 0.6; add(cn, t[0], 9, t[1]);
  });
}
function hawaiianFlag() {   // eight stripes (white, red, blue) with the Union Jack in the canton
  var c = document.createElement('canvas'); c.width = 256; c.height = 128; var g = c.getContext('2d');
  ['#ffffff', '#c8102e', '#012169'].forEach(function (col, i) { for (var s = i; s < 8; s += 3) { g.fillStyle = col; g.fillRect(0, s * 16, 256, 16); } });
  g.fillStyle = '#012169'; g.fillRect(0, 0, 128, 64);
  g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 64); g.moveTo(128, 0); g.lineTo(0, 64); g.stroke();
  g.strokeStyle = '#c8102e'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 64); g.moveTo(128, 0); g.lineTo(0, 64); g.stroke();
  g.fillStyle = '#ffffff'; g.fillRect(52, 0, 24, 64); g.fillRect(0, 22, 128, 20); g.fillStyle = '#c8102e'; g.fillRect(57, 0, 14, 64); g.fillRect(0, 26, 128, 12);
  return new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
}
function startPalaceFlight() {
  if (!save.heli.palace) return;
  closeOverlay('heli-res'); closeOverlay('heli-menu'); buildPalace();
  var shots = (STORY && STORY.cutscenes.palaceFlight) || [];
  playShots([{ fade: 'out', wait: 0.9 }].concat(shots), function () {
    var first = !save.heli.palaceSeen; save.heli.palaceSeen = true;
    if (first) { save.coins += HELI.palaceReward || 20; toast('Bonus flight: +' + (HELI.palaceReward || 20) + ' KC'); }
    persist(); refreshHUD(); if (!save.notes.iolani) pendingNote = 'iolani';
    roosterPalace();   // v2.4: Rooster's talk story about the Queen
  }, null, 'palaceFlight');
}

/* ============================== v1.5 PAE ʻĀINA OBSERVATORY (Kīlauea, west rim) ============================== */
// A lookout with exhibits about ka pae ʻāina, the Hawaiian archipelago: a map you can tap (each island's age), how the
// islands formed, the chain across the Pacific, Kamaʻehuakanaloa, and the real Hawaiian Volcano Observatory's history.
var OBS = (STORY && STORY.observatory) || { islands: [], sections: [], sources: [] }, obsPick = null;
(function buildObservatory() {
  var p = PLACES.volObs, gy = groundY(p.x, p.z), g = new THREE.Group(); g.position.set(p.x, gy, p.z); g.rotation.y = p.face;
  var white = 0xf3efe6, steel = 0xb9c2c9, navy = 0x14233a;
  var base = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.4, 6, 20), mat(white)); base.position.set(0, 3, -4); g.add(base);
  var band = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, 0.5, 20), mat(0xd4af37)); band.position.set(0, 5.6, -4); g.add(band);
  var dome = new THREE.Mesh(new THREE.SphereGeometry(5.9, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(steel)); dome.position.set(0, 6, -4); g.add(dome);
  var slit = box(1.4, 0.2, 6.2, 0x2b2b30); slit.position.set(0, 9.2, -2.2); slit.rotation.x = -0.75; g.add(slit);
  var annex = box(9, 4, 6, white); annex.position.set(0, 2, 3.2); g.add(annex);
  var roof = box(9.6, 0.4, 6.6, navy); roof.position.set(0, 4.2, 3.2); g.add(roof);
  var door = box(1.6, 2.6, 0.1, 0x3d2a1c); door.position.set(0, 1.3, 6.25); g.add(door);
  var sign = paintPanel('PAE ʻĀINA OBSERVATORY', 7.6, 0.7, '#14233a', '#f3efe6', 'bold {px}px Georgia'); sign.position.set(0, 3.4, 6.26); g.add(sign);
  var mast = box(0.18, 7, 0.18, 0x5b6168); mast.position.set(3.6, 7.5, 4.4); g.add(mast);
  var dish = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(white)); dish.rotation.x = Math.PI / 2.4; dish.position.set(3.6, 9.6, 4.6); g.add(dish);
  // a viewing deck toward the caldera, with a rail
  var deck = box(10, 0.3, 4, 0x9a7a52); deck.position.set(0, 0.15, -12.5); g.add(deck);
  var rail = box(10, 0.12, 0.12, 0x5b4028); rail.position.set(0, 1.1, -14.4); g.add(rail);
  scene.add(g);
  colliders.push({ x: at(p, 0, -4).x, z: at(p, 0, -4).z, face: p.face, hw: 6.4, hd: 6.4, r: 7.2 }, { x: at(p, 0, 3.2).x, z: at(p, 0, 3.2).z, face: p.face, hw: 4.6, hd: 3.1, r: 5.6 });
  p.size = [12, 8, 12]; p.door = at(p, 0, 8);
})();
var OBS_MAP = { w: 640, h: 420, lon0: -160.6, lon1: -154.5, lat0: 18.55, lat1: 22.45 };
function obsXY(lon, lat) { var M = OBS_MAP; return { x: 20 + (lon - M.lon0) / (M.lon1 - M.lon0) * (M.w - 40), y: 20 + (M.lat1 - lat) / (M.lat1 - M.lat0) * (M.h - 40) }; }
function obsScale() { var M = OBS_MAP; return { sx: (M.w - 40) / (M.lon1 - M.lon0), sy: (M.h - 40) / (M.lat1 - M.lat0) }; }
function drawObsMap() {
  var c = $('obs-cv').getContext('2d'), M = OBS_MAP, K = obsScale();
  var sea = c.createLinearGradient(0, 0, 0, M.h); sea.addColorStop(0, '#1f5f8b'); sea.addColorStop(1, '#174b70'); c.fillStyle = sea; c.fillRect(0, 0, M.w, M.h);
  // plate motion arrow (northwest) and the hot spot
  var hs = obsXY(-155.3, 19.0); c.strokeStyle = 'rgba(246,239,220,.55)'; c.lineWidth = 3; c.setLineDash([8, 6]);
  c.beginPath(); c.moveTo(hs.x - 40, hs.y + 30); c.lineTo(obsXY(-159.2, 21.2).x, obsXY(-159.2, 21.2).y + 40); c.stroke(); c.setLineDash([]);
  var ah = obsXY(-159.2, 21.2); c.fillStyle = 'rgba(246,239,220,.75)'; c.beginPath(); c.moveTo(ah.x - 6, ah.y + 30); c.lineTo(ah.x + 12, ah.y + 36); c.lineTo(ah.x + 2, ah.y + 50); c.closePath(); c.fill();
  c.font = '600 13px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('Pacific Plate moves northwest · islands get older', obsXY(-157.6, 19.3).x, obsXY(-157.6, 19.3).y);
  var glow = c.createRadialGradient(hs.x, hs.y, 2, hs.x, hs.y, 34); glow.addColorStop(0, 'rgba(255,140,60,.75)'); glow.addColorStop(1, 'rgba(255,140,60,0)'); c.fillStyle = glow; c.beginPath(); c.arc(hs.x, hs.y, 34, 0, 6.283); c.fill();
  c.fillStyle = '#ffcf8a'; c.fillText('hot spot', hs.x + 46, hs.y + 22);
  // islands: older = deeper green, younger = warmer; the picked one in gold
  OBS.islands.forEach(function (I) {
    var q = obsXY(I.lon, I.lat), rx = I.rx * K.sx, ry = I.ry * K.sy, pick = obsPick === I.id, seenIt = save.obs.islands[I.id];
    c.beginPath(); c.ellipse(q.x, q.y, Math.max(rx, 6), Math.max(ry, 6), I.id === 'molokai' ? -0.08 : 0, 0, 6.283);
    if (I.under) { c.setLineDash([4, 4]); c.strokeStyle = pick ? '#ffd34d' : '#9fd3e6'; c.lineWidth = 2.5; c.stroke(); c.setLineDash([]); }
    else { c.fillStyle = pick ? '#d4af37' : I.id === 'hawaii' ? '#6f8f4a' : I.id === 'maui' || I.id === 'kahoolawe' || I.id === 'lanai' ? '#5d8a46' : I.id === 'molokai' || I.id === 'oahu' ? '#4f7a3f' : '#3f6b35'; c.fill(); c.strokeStyle = seenIt ? '#ffd34d' : '#f6efdc'; c.lineWidth = seenIt ? 2.5 : 1.5; c.stroke(); }
    c.font = '600 14px system-ui, sans-serif'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(12,30,46,.9)'; var ly = I.id === 'kahoolawe' || I.id === 'kamaehu' ? q.y + Math.max(ry, 6) + 16 : q.y - Math.max(ry, 6) - 6;
    c.strokeText(I.name, q.x, ly); c.fillStyle = pick ? '#ffd34d' : '#ffffff'; c.fillText(I.name, q.x, ly);
  });
  var here = obsXY(-155.29, 19.41); c.fillStyle = '#ff5a3a'; c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4 : 9; c.lineTo(here.x + Math.cos(a) * r, here.y + Math.sin(a) * r); } c.closePath(); c.fill();
  c.fillStyle = '#ffd0c4'; c.font = '600 12px system-ui, sans-serif'; c.fillText('You are here', here.x + 46, here.y + 4);
}
function obsShow(id) {
  var I = OBS.islands.filter(function (q) { return q.id === id; })[0]; if (!I) return;
  obsPick = id; var first = !save.obs.islands[id]; save.obs.islands[id] = true;
  $('obs-ih').textContent = I.name; $('obs-ip').textContent = I.ages;
  var n = OBS.islands.filter(function (q) { return save.obs.islands[q.id]; }).length;
  $('obs-count').textContent = n + ' of ' + OBS.islands.length + ' islands explored';
  if (first && n === OBS.islands.length && !save.obs.allPaid) { save.obs.allPaid = true; save.coins += OBS.allIslands || 15; toast('Every island explored: +' + (OBS.allIslands || 15) + ' KC'); refreshHUD(); }
  persist(); drawObsMap();
  [].forEach.call(document.querySelectorAll('#obs-list button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-island') === id ? 'true' : 'false'); });
}
function openObservatory() {
  var first = !save.obs.visited; save.obs.visited = true;
  $('obs-h').textContent = OBS.name || 'Pae ʻĀina Observatory'; $('obs-sub').textContent = OBS.sub || ''; $('obs-intro').textContent = OBS.intro || '';
  var list = $('obs-list'); list.innerHTML = '';
  OBS.islands.forEach(function (I) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = I.name; b.setAttribute('data-island', I.id); b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', function () { obsShow(I.id); }); list.appendChild(b); });
  var secs = $('obs-secs'); secs.innerHTML = '';
  OBS.sections.forEach(function (S) { var d = document.createElement('details'), sm = document.createElement('summary'), pp = document.createElement('p'); sm.textContent = S.h; pp.textContent = S.p; d.appendChild(sm); d.appendChild(pp); secs.appendChild(d); });
  $('obs-src').innerHTML = 'Sources: ' + OBS.sources.map(function (s) { return '<a href="' + s.url + '" target="_blank" rel="noopener">' + s.label.replace(/[<>&"]/g, '') + '</a>'; }).join(' · ');
  if (first) { save.coins += OBS.firstVisit || 10; save.trust = clamp(save.trust + 3, 0, 100); toast('First visit to the observatory: +' + (OBS.firstVisit || 10) + ' KC, community trust +3'); refreshHUD(); }
  persist(); openOverlay('obs'); obsShow(obsPick || 'hawaii'); setTimeout(function () { var f = document.querySelector('#obs-list [aria-pressed="true"]'); if (f) f.focus(); }, 30);
}
function obsClick(e) {
  var cv = $('obs-cv'), r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * OBS_MAP.w, my = (e.clientY - r.top) / r.height * OBS_MAP.h, K = obsScale(), best = null, bd = 1e9;
  OBS.islands.forEach(function (I) { var q = obsXY(I.lon, I.lat), rx = Math.max(I.rx * K.sx, 14), ry = Math.max(I.ry * K.sy, 14), d = Math.pow((mx - q.x) / rx, 2) + Math.pow((my - q.y) / ry, 2); if (d < bd) { bd = d; best = I; } });
  if (best && bd < 2.2) obsShow(best.id);
}

// --- v1.0 Puna: Savy Studio (Puna St), Master Mason's mill (Hwy 130), Mariell and Mahi's hula studio (by the beach)
(function savyStudio() {
  var p = PLACES.savyStudio; building(p, 12, 6, 9, 0xf3e2c4, 0x14233a, 0xd4af37, 'Savy Studio', 24);
  [0xb3262b, 0xd4af37, 0x2f6b3a].forEach(function (c, i) { var aw = box(4, 0.3, 2.2, c), q = at(p, -4 + i * 4, 5.6); aw.position.set(q.x, groundY(q.x, q.z) + 3.6, q.z); aw.rotation.y = p.face; scene.add(aw); });
  [-3.5, 3.5].forEach(function (r) {   // clothing racks out front
    var q = at(p, r, 7), rack = new THREE.Group(); rack.position.set(q.x, groundY(q.x, q.z), q.z); rack.rotation.y = p.face;
    var bar = box(2.4, 0.1, 0.1, 0x3d3a37); bar.position.y = 1.9; rack.add(bar);
    [-1.1, 1.1].forEach(function (x) { var leg = box(0.1, 1.9, 0.1, 0x3d3a37); leg.position.set(x, 0.95, 0); rack.add(leg); });
    [0xb3262b, 0xd4af37, 0x2f6b3a, 0x1f6f8b].forEach(function (c, k) { var sh = box(0.5, 0.8, 0.1, c); sh.position.set(-0.8 + k * 0.53, 1.45, 0); rack.add(sh); });
    scene.add(rack);
  });
})();
(function masonMill() {
  var p = PLACES.masonMill, g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z) - 0.2, p.z); g.rotation.y = p.face;
  [[-6, -4], [6, -4], [-6, 4], [6, 4]].forEach(function (q) { var post = box(0.4, 5, 0.4, 0x6b4a2b); post.position.set(q[0], 2.5, q[1]); g.add(post); });
  var roof = box(14, 0.3, 10, 0x5b5a56); roof.position.y = 5.1; roof.rotation.x = 0.08; g.add(roof);
  var table = box(8, 1, 1.4, 0x8a6a45); table.position.set(0, 0.7, 0); g.add(table);
  var blade = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 20), mat(0xb8bcc2)); blade.rotation.x = Math.PI / 2; blade.position.set(0, 1.3, 0); g.add(blade);
  var logM = mat(0xd9d3c3), lumM = mat(0xe8dcc0);
  for (var i = 0; i < 5; i++) { var lg = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 6, 10), logM); lg.rotation.z = Math.PI / 2; lg.position.set(-9.5 + (i % 3) * 0.2, 0.45 + Math.floor(i / 3) * 0.85, -2 + (i % 3) * 0.95); g.add(lg); }
  for (var j = 0; j < 4; j++) { var stk = new THREE.Mesh(new THREE.BoxGeometry(4, 0.25, 1.2), lumM); stk.position.set(9, 0.15 + j * 0.27, 1.5); g.add(stk); }
  var l = label("Mason's Mill", 24); l.position.y = 9; g.add(l); scene.add(g);
  colliders.push({ x: p.x, z: p.z, face: p.face, hw: 4.5, hd: 1.2, r: 6 });
  p.door = at(p, 0, 6.5); p.size = [14, 5, 10];
})();
var hula = { lot: null, studio: null, students: [] };
(function hulaStudio() {
  var p = PLACES.hulaLot, y0 = groundY(p.x, p.z);
  var lot = new THREE.Group(); lot.position.set(p.x, y0, p.z); lot.rotation.y = p.face;   // stakes and string on the empty lot
  [[-7, -5], [7, -5], [-7, 5], [7, 5]].forEach(function (q) { var sk = box(0.15, 1, 0.15, 0xd4af37); sk.position.set(q[0], 0.5, q[1]); lot.add(sk); });
  [[0, -5, 14, 0], [0, 5, 14, 0], [-7, 0, 10, 1], [7, 0, 10, 1]].forEach(function (q) { var ln = box(q[3] ? 0.04 : q[2], 0.04, q[3] ? q[2] : 0.04, 0xf6efdc); ln.position.set(q[0], 0.8, q[1]); lot.add(ln); });
  var sg = label('Future hula studio · Mariell & Mahi', 34); sg.position.y = 5; lot.add(sg); scene.add(lot);
  var st = new THREE.Group(); st.position.set(p.x, y0, p.z); st.rotation.y = p.face;   // the finished studio: open-sided, wooden floor, by the beach
  var floor = box(14, 0.3, 10, 0xc9a26b); floor.position.y = 0.15; st.add(floor);
  [[-6.7, -4.7], [0, -4.7], [6.7, -4.7], [-6.7, 4.7], [0, 4.7], [6.7, 4.7]].forEach(function (q) { var post = box(0.35, 4.2, 0.35, 0x8a6a45); post.position.set(q[0], 2.4, q[1]); st.add(post); });
  var roof = new THREE.Mesh(roofGeo, mat(0xb08d57)); roof.scale.set(17, 3.4, 13); roof.position.y = 6.2; st.add(roof);
  var back = box(14, 2.6, 0.2, 0xe8dcc0); back.position.set(0, 1.6, -4.9); st.add(back);
  var l = label('Hula Studio · Mariell & Mahi', 32); l.position.y = 10.5; st.add(l);
  [[-4.5, 1.5], [-1.5, 2.5], [1.5, 2.5], [4.5, 1.5]].forEach(function (q, i) {   // students in class
    var f = new THREE.Group(); simpleFigure(f, [0xb5446e, 0x1f6f5f, 0xd4af37, 0xf2e6d0][i], 0xf2e6d0, 0x8b5a34); f.scale.set(0.85, 0.85, 0.85); f.position.set(q[0], 0.3, q[1]); f.rotation.y = Math.PI; st.add(f); hula.students.push(f);
  });
  st.visible = false; scene.add(st);
  hula.lot = lot; hula.studio = st; p.size = [14, 4, 10];
})();
kingdomBus(PLACES.hiloBus11, 'KĪLAUEA');
kingdomBus(PLACES.hiloBusKalae, 'KA LAE');   // v2.3 Chapter 4

// --- Kīlauea: Highway 11, the rim trail and railing, the overlook, Halemaʻumaʻu's glow and steam vents (stylised)
var lavaLake = null, steam = [];
(function volcano() {
  ribbon(densify([[VOL_OX, 292], [VOL_OX + 2, 210], [VOL_OX, VOL_C.z + VOL_R + 16]], 5), 7, 0x3d3a37, 0.12);   // Highway 11 to the summit
  var trail = []; for (var a = 0.12; a <= Math.PI - 0.12; a += 0.05) trail.push([VOL_OX + VOL_C.x + Math.cos(a) * (VOL_R + 10), VOL_C.z + Math.sin(a) * (VOL_R + 10)]);
  ribbon(trail, 3, 0x8a7a66, 0.15);   // rim trail
  var N = 90, posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 5), mat(0x6b4a2b), N), rails = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 1), mat(0xf6efdc), N), d = new THREE.Object3D();
  for (var i = 0; i < N; i++) {   // railing all the way round the rim
    var b0 = i / N * Math.PI * 2, b1 = (i + 1) / N * Math.PI * 2, x0 = VOL_OX + VOL_C.x + Math.cos(b0) * (VOL_R + 4), z0 = VOL_C.z + Math.sin(b0) * (VOL_R + 4);
    var x1 = VOL_OX + VOL_C.x + Math.cos(b1) * (VOL_R + 4), z1 = VOL_C.z + Math.sin(b1) * (VOL_R + 4), y0 = groundY(x0, z0);
    d.position.set(x0, y0 + 0.55, z0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); posts.setMatrixAt(i, d.matrix);
    d.position.set((x0 + x1) / 2, y0 + 1.05, (z0 + z1) / 2); d.rotation.set(0, Math.atan2(x1 - x0, z1 - z0), 0); d.scale.set(1, 1, dist(x0, z0, x1, z1)); d.updateMatrix(); rails.setMatrixAt(i, d.matrix);
  }
  scene.add(posts); scene.add(rails);
  lavaLake = new THREE.Mesh(new THREE.CircleGeometry(HMM_R - 15, 40), new THREE.MeshBasicMaterial({ color: 0xff5a1f }));
  lavaLake.rotation.x = -Math.PI / 2; lavaLake.position.set(VOL_OX + HMM.x, -52, HMM.z); scene.add(lavaLake);
  var c = document.createElement('canvas'); c.width = c.height = 64; var gg = c.getContext('2d'), rg = gg.createRadialGradient(32, 32, 2, 32, 32, 30);
  rg.addColorStop(0, 'rgba(255,255,255,.85)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); gg.fillStyle = rg; gg.fillRect(0, 0, 64, 64);
  var tex = new THREE.CanvasTexture(c), sv = PLACES.volSteam;
  [[sv.x, sv.z, 0], [sv.x + 8, sv.z - 6, 0], [sv.x - 7, sv.z + 5, 0], [VOL_OX + HMM.x + 10, HMM.z + 6, 1], [VOL_OX + HMM.x - 12, HMM.z - 8, 1], [VOL_OX + VOL_C.x + 60, VOL_C.z + 20, 1]].forEach(function (v, i) {
    for (var k = 0; k < 3; k++) { var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.6 })); sp.scale.set(4, 4, 1); scene.add(sp); steam.push({ s: sp, x: v[0], z: v[1], y0: groundY(v[0], v[1]), ph: k / 3 + i * 0.17, big: !!v[2] }); }
  });
  var ov = PLACES.volOverlook;
  signPost(at(ov, 6, -1), 'Kīlauea Overlook', 22); signPost(at(ov, -6, -1), 'Wahi pana · stay behind the rail', 30); ov.size = [4, 2, 2];
  kingdomBus(PLACES.volBus, 'HILO');
  signPost(PLACES.volSteam, 'Steam vents', 16);
})();

/* ============================== v1.7 KĪLAUEA ERUPTION ============================== */
// Win the Honoliʻi final against Sushi on Hard and Kīlauea erupts (a game trigger, not a claim about the real volcano).
// Like the real summit eruption that began in December 2024, it comes in episodes: lava fountains from a vent on the floor of
// Halemaʻumaʻu, then a quiet pause. Stylised and scaled down: the real fountains have topped 150 m. See the 'eruption' field note.
var ERUPT = (STORY && STORY.eruption) || { on: 150, off: 75, height: 80 };
var erupt = { t: 0, k: 0, parts: [], core: null, glow: null, light: null, vent: { x: VOL_OX + HMM.x + 6, z: HMM.z - 4, y: -52 } };
(function buildEruption() {
  var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), rg = g.createRadialGradient(32, 32, 1, 32, 32, 31);
  rg.addColorStop(0, 'rgba(255,240,180,1)'); rg.addColorStop(0.35, 'rgba(255,150,40,.9)'); rg.addColorStop(1, 'rgba(255,60,10,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  var tex = new THREE.CanvasTexture(c), pm = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  for (var i = 0; i < 110; i++) { var sp = new THREE.Sprite(pm); sp.visible = false; scene.add(sp); erupt.parts.push({ s: sp, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: -1, sz: 2 + Math.random() * 3 }); }
  erupt.core = new THREE.Mesh(new THREE.ConeGeometry(5, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
  erupt.core.visible = false; scene.add(erupt.core);
  erupt.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 }));
  erupt.glow.position.set(erupt.vent.x, -10, erupt.vent.z); erupt.glow.scale.set(150, 110, 1); erupt.glow.visible = false; scene.add(erupt.glow);
  erupt.light = new THREE.PointLight(0xff7a2a, 0, 420, 1.6); erupt.light.position.set(erupt.vent.x, 10, erupt.vent.z); scene.add(erupt.light);   // always in the scene, so shaders never recompile
})();
function eruptOn() { return !!(save.erupt && save.erupt.on); }
// v1.9: the eruption seen from far away: a glow and a rising plume on the Hilo and Puna horizons (no fog, so it reads at distance)
var farErupt = {};
(function () {
  var F = ERUPT.far || { hilo: [-150, 950], puna: [-900, -900] };
  Object.keys(F).forEach(function (id) {
    var A = AREAS[id]; if (!A) return;
    var x = A.ox + F[id][0], z = F[id][1], gm = new THREE.SpriteMaterial({ map: glowTex(255, 140, 50), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 });
    var glow = new THREE.Sprite(gm); glow.scale.set(260, 150, 1); glow.position.set(x, 55, z); glow.visible = false; scene.add(glow);
    var pm = new THREE.SpriteMaterial({ map: plumeSprites[0] ? plumeSprites[0].material.map : null, transparent: true, depthWrite: false, fog: false, opacity: 0.5, color: 0x9a948c }), pl = [];
    for (var i = 0; i < 7; i++) { var s0 = new THREE.Sprite(pm); s0.visible = false; s0.userData.k = i / 7; scene.add(s0); pl.push(s0); }
    farErupt[id] = { x: x, z: z, glow: glow, plume: pl, pm: pm };
  });
})();
function farEruptTick(tt, night) {
  var A = areaAt(px), on = eruptOn();
  Object.keys(farErupt).forEach(function (id) {
    var E = farErupt[id], show = on && A.id === id; E.glow.visible = show; E.plume.forEach(function (s0) { s0.visible = show; });
    if (!show) return;
    var k = erupt.k; E.glow.material.opacity = (0.2 + 0.8 * night) * (0.35 + 0.65 * k);
    E.pm.color.setRGB(0.6 + 0.4 * night * k, 0.58 + 0.12 * night * k, 0.55); E.pm.opacity = 0.35 + 0.25 * k;   // lit orange from below at night
    E.plume.forEach(function (s0) { var u = (s0.userData.k + tt * 0.015) % 1, w = 90 + u * 160; s0.position.set(E.x + u * 120, 70 + u * 420, E.z); s0.scale.set(w, w * 0.8, 1); });
  });
}
/* ---- v1.9: the eruption run: a timed dash from Honoliʻi to the overlook ---- */
var eRun = { t: 0, wait: 0 };
function runOn() { return save.erupt && save.erupt.run === 'active'; }
function startEruptRun(secs) { save.erupt.run = 'active'; eRun.t = secs; erupt.t = 0; erupt.k = Math.max(erupt.k, 0.7); persist(); refreshHUD(); }
function eruptRunTick(dt) {
  if (!save.erupt || !save.erupt.on) return;
  if (runOn()) {
    erupt.t = Math.min(erupt.t, ERUPT.on - 5);   // the fountains keep going while the run is on
    eRun.t -= dt;
    var ov = PLACES.volOverlook;
    if (areaAt(px) === AREAS.volcano && dist(px, pz, ov.x, ov.z) < 18) return finishEruptRun();
    if (eRun.t <= 0) { save.erupt.run = 'missed'; eRun.wait = ERUPT.waitSecs || 25; persist(); refreshHUD(); toast('The fountains died down. The next episode starts in ' + Math.round(eRun.wait) + ' s: get ready to run again.'); }
  } else if (save.erupt.run === 'missed') {
    eRun.wait -= dt; if (eRun.wait <= 0) { startEruptRun(ERUPT.retrySecs || 100); toast('A new episode is starting! ' + Math.round(eRun.t) + ' s to reach the overlook.'); }
  }
}
// v2.0: the last sapling: Puna's forest, then down the coast to Hilo (with the manō leaving, if they were there)
function albiziaClearScene() {
  var shots = STORY.cutscenes.albiziaClear.slice(), mano = save.story.chapterDone && !save.story.seen.manoLeave;
  if (mano) { shots = shots.concat(STORY.cutscenes.manoLeave); save.story.seen.manoLeave = true; }
  else shots.push({ cam: { at: 'honolii', from: [-12, 8, 6], to: [-6, 6, 22], look: [10, 0, 90], dur: 3.5 }, who: 'Rooster', text: 'Even Hilo is talking about Puna. When the forest comes back, the birds come back.' });
  shots.push({ fade: 'out', wait: 0.6 }); shots.push({ fade: 'in', wait: 0.6 });
  STORY.cutscenes.albiziaClearFull = shots; save.story.seen.albiziaClear = true; persist(); return 'albiziaClearFull';
}
// v1.9: the eruption scene opens at Honoliʻi, looking inland at the glow, then flies to the crater
function eruptionScene() {
  var E = farErupt.hilo, h = PLACES.honolii; if (!E || !h || !STORY.cutscenes.eruption) return 'eruption';
  PLACES.eruptView = { name: 'eruptView', area: 'hilo', x: h.x, z: h.z, face: Math.atan2(E.x - h.x, E.z - h.z) };
  STORY.cutscenes.eruptionHilo = [
    { cam: { at: 'eruptView', from: [3, 4, -8], to: [1, 5, -3], look: [0, 60, 600], dur: 4.4 }, title: 'A glow on the horizon', sub: 'Far up the mountain, the crater wakes', wait: 3.8 },
    { fade: 'out', wait: 0.6 }
  ].concat(STORY.cutscenes.eruption);
  return 'eruptionHilo';
}
function finishEruptRun() {
  save.erupt.run = 'done'; save.coins += ERUPT.runKC || 40; save.trust = clamp(save.trust + (ERUPT.runTrust || 5), 0, 100); persist(); refreshHUD();
  playShots([{ cam: { at: 'volOverlook', from: [0, 6, -6], to: [0, 9, 3], look: [-24, -20, 150], dur: 4.5 }, title: 'You made it!', sub: 'Lava fountains, seen from behind the rail', wait: 3.8 }],
    function () { toast('Eruption run complete: +' + (ERUPT.runKC || 40) + ' KC, community trust +' + (ERUPT.runTrust || 5)); }, null, 'eruptRunDone');
}
function runClock() { var t = Math.max(0, Math.ceil(eRun.t)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }

function fountaining() { if (!eruptOn()) return false; var cyc = ERUPT.on + ERUPT.off; return (erupt.t % cyc) < ERUPT.on; }
function volcanoInView() { return areaAt(px) === AREAS.volcano || areaAt(camera.position.x) === AREAS.volcano; }
function animateEruption(tt, dt, night) {
  if (!eruptOn()) { erupt.light.intensity = 0; return; }
  erupt.t += dt;
  var want = fountaining() ? 1 : 0; erupt.k += (want - erupt.k) * Math.min(1, dt * 0.35);   // fountains build up and die down over several seconds
  var show = volcanoInView(), k = erupt.k, V = erupt.vent, g = 20;
  erupt.light.intensity = show ? (0.4 + 1.6 * k) * (0.35 + 0.65 * night) : 0;
  erupt.glow.visible = show; erupt.glow.material.opacity = (0.25 + 0.55 * k) * (0.3 + 0.7 * night);
  if (lavaLake) lavaLake.scale.set(1 + 0.15 * k, 1 + 0.15 * k, 1);
  var c = erupt.core; c.visible = show && k > 0.05;
  if (c.visible) { var hh = ERUPT.height * 0.55 * k * (0.85 + Math.sin(tt * 3.1) * 0.15); c.scale.set(0.6 + 0.4 * k, hh, 0.6 + 0.4 * k); c.position.set(V.x, V.y + hh / 2, V.z); c.rotation.x = Math.PI; }
  var vmax = Math.sqrt(2 * g * ERUPT.height);
  erupt.parts.forEach(function (p) {
    if (p.life < 0) {
      if (!show || Math.random() > k * 0.12) { p.s.visible = false; return; }
      var a = Math.random() * 6.283, h = 1.5 + Math.random() * 5, up = vmax * (0.55 + Math.random() * 0.45) * (0.5 + 0.5 * k);
      p.x = V.x + Math.cos(a); p.y = V.y; p.z = V.z + Math.sin(a); p.vx = Math.cos(a) * h + 2.5; p.vz = Math.sin(a) * h; p.vy = up; p.life = 2 * up / g + 0.3;   // drift: the wind carries tephra to the west and south
    }
    p.life -= dt; p.vy -= g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.life < 0 || p.y < V.y - 2) { p.life = -1; p.s.visible = false; return; }
    p.s.visible = show; p.s.position.set(p.x, p.y, p.z); var sz = p.sz * (p.vy > 0 ? 1 : 0.8); p.s.scale.set(sz, sz, 1);
  });
}

