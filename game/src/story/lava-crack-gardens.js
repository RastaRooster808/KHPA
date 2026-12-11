/* ============================== v4.5 THE NEW LAVA (Puna) AND THE CRACK GARDENS ============================== */
// From Solo's videos of the Kalapana flow: pāhoehoe with a glassy blue-grey sheen, rounded lobes and toes, long cracks with young
// ferns coming up in them (yellow-green, and the red young fronds of ʻamaʻu). The terrain colour does the sheen (core/engine.js);
// here: lobes and toes, cracks and ferns, all instanced or merged, and drawn only while you're in Puna.
// The crack gardens (Solo: "bust down the cracks, add mulch and dirt, and you have an easy garden bed"): a ring of eight cracks
// round a garden table on the new lava inland from Kaimū. Bust a crack open, add mulch, add soil, plant ʻuala slips; the ʻuala is
// ready in a game day, and each harvest gives two ʻuala to eat (and 2 KC). The table gives mulch, soil and slips; your own mulch
// bags work too. Saved in save.v45. The field note crackGardens (sourced) opens after the first crack you bust.
var LAVA = { meshes: [], on: null, site: null, beds: [], table: null, t: 0 };
var CG_N = 8, CG_GROW = 1.0, CG_MAX = 3;   // beds, game days to grow, carry limit of each
function cgSiteOk(x, z) {
  var h = punaH(x, z); if (!punaLava(x, z) || h < 3.5 || h > 14 || !walkable(x, z) || nearPlace(x, z, 22) || onRoad(x, z, 8)) return false;
  for (var i = 0; i < CLEARINGS.length; i++) if (dist(x, z, CLEARINGS[i].x, CLEARINGS[i].z) < CLEARINGS[i].r + 14) return false;
  for (var a = 0; a < 6.28; a += 0.785) { var bx = x + Math.cos(a) * 10, bz = z + Math.sin(a) * 10; if (!punaLava(bx, bz) || !walkable(bx, bz) || punaH(bx, bz) < 3) return false; }
  return true;
}
function fernGeo() {   // a fern clump: seven arching fronds, each a tapering strip
  var pos = [], idx = [];
  for (var i = 0; i < 7; i++) {
    var a = i / 7 * Math.PI * 2 + (i % 2) * 0.3, L = 0.9 + (i % 3) * 0.15, lean = 0.55 + (i % 2) * 0.2, ca = Math.cos(a), sa = Math.sin(a), base = pos.length / 3;
    for (var k = 0; k <= 4; k++) { var t = k / 4, r = lean * L * t * t + 0.04, y = L * (t * 1.1 - 0.35 * t * t), w = 0.13 * (1 - t) + 0.012; pos.push(ca * r - sa * w, y, sa * r + ca * w, ca * r + sa * w, y, sa * r - ca * w); }
    for (k = 0; k < 4; k++) { var b0 = base + k * 2; idx.push(b0, b0 + 1, b0 + 2, b0 + 1, b0 + 3, b0 + 2); }
  }
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
(function newLava() {
  var r = mulberry32(4545), A = AREAS.puna, d = new THREE.Object3D();
  var s = findGround(KAIMU[0] - 40, KAIMU[1] + 12, cgSiteOk); LAVA.site = { x: s[0], z: s[1] }; CLEARINGS.push({ x: s[0], z: s[1], r: 13 });
  function okDecor(x, z) {
    var h = punaH(x, z); if (!punaLava(x, z) || h < 2.9 || (h < 3.2 && nearKaimu(x, z, 110)) || nearPlace(x, z, 12) || onRoad(x, z, 3) || dist(x, z, LAVA.site.x, LAVA.site.z) < 16) return false;
    for (var i = 0; i < CLEARINGS.length; i++) if (dist(x, z, CLEARINGS[i].x, CLEARINGS[i].z) < CLEARINGS[i].r) return false;
    return true;
  }
  function spot(near) { for (var k = 0; k < 60; k++) { var x = near ? near.x + (r() - 0.5) * near.r * 2 : (r() - 0.5) * (A.half * 2 - 30), z = near ? near.z + (r() - 0.5) * near.r * 2 : 105 + r() * (A.half - 110); if (okDecor(x, z)) return { x: x, z: z }; } return null; }
  var hot = { x: KAIMU[0], z: KAIMU[1] + 20, r: 120 };   // more of it near Kaimū and the gardens
  // lobes and toes: low rounded domes with a glassy sheen
  var NL = 380, lobes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0x3a3e48, specular: 0x8a94a8, shininess: 70 }), NL), nl = 0;
  for (var i = 0; i < NL * 3 && nl < NL; i++) { var p = spot(i % 2 ? hot : null); if (!p) continue; var toe = r() < 0.4, w = toe ? 0.7 + r() * 1.2 : 1.6 + r() * 3.2;
    d.position.set(p.x, groundY(p.x, p.z) - 0.05, p.z); d.rotation.set(0, r() * Math.PI, 0); d.scale.set(w, toe ? 0.18 + r() * 0.25 : 0.25 + r() * 0.5, w * (toe ? 1.6 + r() : 0.6 + r() * 0.8)); d.updateMatrix(); lobes.setMatrixAt(nl++, d.matrix); }
  lobes.count = nl; lobes.frustumCulled = false; lobes.userData.noCull = true; scene.add(lobes); LAVA.meshes.push(lobes);
  // cracks (one merged mesh) with ferns along them
  var cp = [], ci = [], fernAt = [];
  for (var c = 0; c < 170; c++) {
    var st = spot(c % 2 ? hot : null); if (!st) continue; var ang = r() * Math.PI * 2, x0 = st.x, z0 = st.z, n = 3 + ((r() * 5) | 0), wd = 0.12 + r() * 0.22;
    for (var k = 0; k < n; k++) {
      ang += (r() - 0.5) * 1.0; var L = 1.4 + r() * 2.2, x1 = x0 + Math.cos(ang) * L, z1 = z0 + Math.sin(ang) * L; if (!okDecor(x1, z1)) break;
      var nx = -Math.sin(ang) * wd, nz = Math.cos(ang) * wd, b = cp.length / 3;
      [[x0 + nx, z0 + nz], [x0 - nx, z0 - nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz]].forEach(function (q) { cp.push(q[0], groundY(q[0], q[1]) + 0.04, q[1]); });
      ci.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      if (r() < 0.7) fernAt.push({ x: x0 + (x1 - x0) * r(), z: z0 + (z1 - z0) * r(), red: r() < 0.17 });
      x0 = x1; z0 = z1;
    }
  }
  if (cp.length) { var cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setIndex(ci);
    var cm = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0x0c0c0e, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); cm.userData.noCull = true; cm.frustumCulled = false; scene.add(cm); LAVA.meshes.push(cm); }
  for (var f = 0; f < 140; f++) { var q = spot(f % 2 ? hot : null); if (q) fernAt.push({ x: q.x, z: q.z, red: r() < 0.15 }); }   // and a few ferns on their own
  var fg = fernGeo(), greens = fernAt.filter(function (q) { return !q.red; }), reds = fernAt.filter(function (q) { return q.red; });
  [[greens, 0x9ccc48], [reds, 0xb04a2e]].forEach(function (set) {
    if (!set[0].length) return; var im = new THREE.InstancedMesh(fg, windify(new THREE.MeshLambertMaterial({ color: set[1], side: THREE.DoubleSide }), 0.06), set[0].length);
    set[0].forEach(function (q, j) { var sc = 0.35 + r() * 0.65; d.position.set(q.x, groundY(q.x, q.z) + 0.02, q.z); d.rotation.set(0, r() * 6.28, 0); d.scale.set(sc, sc * (0.8 + r() * 0.5), sc); d.updateMatrix(); im.setMatrixAt(j, d.matrix); });
    im.frustumCulled = false; im.userData.noCull = true; scene.add(im); LAVA.meshes.push(im);
  });
  LAVA.counts = { lobes: nl, crackQuads: ci.length / 6, ferns: greens.length, red: reds.length };
})();
FRAME_HOOKS.push(function () {   // drawn only while you're in Puna
  var on = !!started && areaAt(px).id === 'puna'; if (on === LAVA.on) return; LAVA.on = on; LAVA.meshes.forEach(function (m) { m.visible = on; });
});

/* ---- the crack gardens ---- */
function cgV() {
  var v = save.v45; if (!v.beds || v.beds.length !== CG_N) { var old = v.beds || []; v.beds = []; for (var i = 0; i < CG_N; i++) v.beds.push(old[i] && typeof old[i].s === 'number' ? old[i] : { s: 0, t: null }); }
  v.carry = v.carry || { mulch: 0, soil: 0, slips: 0 }; return v;
}
function cgGrow(B) { if (B.s < 4 || B.t == null) return 0; return clamp(((save.day | 0) + save.tod / 24 - B.t) / CG_GROW, 0, 1); }
(function cgBuild() {
  var S = LAVA.site, gy = groundY(S.x, S.z); function lam(c) { return new THREE.MeshLambertMaterial({ color: c }); }
  var dark = new THREE.MeshBasicMaterial({ color: 0x0c0c0e }), rockM = new THREE.MeshPhongMaterial({ color: 0x50545c, specular: 0x6a7080, shininess: 40 }), fg = fernGeo(), fernM = lam(0x9ccc48);
  var mulchM = lam(0x7a5232), soilM = lam(0x3a2414), leafM = lam(0x3e8a34), leaf2 = lam(0x5aa83e), tuberM = lam(0x7a3a6a);
  // the garden table: mulch (ʻamaʻu fronds and green waste), soil (compost and cinder), and a bucket of ʻuala slips
  var T = new THREE.Group(); T.position.set(S.x, gy, S.z); scene.add(T); LAVA.table = T;
  var top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.2), lam(0x8a6a45)); top.position.y = 0.9; T.add(top);
  [[-1.15, -0.5], [1.15, -0.5], [-1.15, 0.5], [1.15, 0.5]].forEach(function (q) { var l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), lam(0x5b4028)); l.position.set(q[0], 0.45, q[1]); T.add(l); });
  var mp = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.7, 10), mulchM); mp.position.set(-2.2, 0.35, 0.2); T.add(mp);
  for (var i = 0; i < 3; i++) { var fr = new THREE.Mesh(fg, fernM); fr.position.set(-2.2 + (i - 1) * 0.3, 0.5, 0.2); fr.scale.setScalar(0.5); T.add(fr); }
  var sp = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.6, 10), soilM); sp.position.set(2.2, 0.3, 0.2); T.add(sp);
  var bk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.4, 10), lam(0x2a5a8a)); bk.position.set(0.6, 1.16, 0); T.add(bk);
  for (i = 0; i < 5; i++) { var lf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), leaf2); lf.scale.set(1, 0.5, 1.4); lf.position.set(0.6 + Math.cos(i * 1.3) * 0.15, 1.42, Math.sin(i * 1.3) * 0.15); T.add(lf); }
  var sign = wallSign('Crack Gardens', 2.4, 0.5, '#f6efdc', '#2f6b3a'); sign.position.set(0, 1.7, -0.62); T.add(sign);
  colliders.push({ x: S.x, z: S.z, face: 0, hw: 1.3, hd: 0.6, r: 1.5, h: 1 });
  signPost({ x: S.x + 6, z: S.z - 13 }, 'Crack Gardens · new lava', 16);
  // eight cracks in a ring round the table
  for (var b = 0; b < CG_N; b++) {
    var a = b / CG_N * Math.PI * 2 + 0.2, rr = 7.5 + (b % 2) * 1.6, x = S.x + Math.cos(a) * rr, z = S.z + Math.sin(a) * rr, G = new THREE.Group();
    G.position.set(x, groundY(x, z), z); G.rotation.y = -a + Math.PI / 2 + (b % 3 - 1) * 0.3; scene.add(G);
    var crack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.3), dark); crack.position.y = 0.03; G.add(crack);
    var rub = new THREE.Group(); G.add(rub); for (i = 0; i < 7; i++) { var rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + (i % 3) * 0.06, 0), rockM); rk.position.set(-1.3 + i * 0.42, 0.1, (i % 2 ? 1 : -1) * 0.62); rk.rotation.set(i, i * 2, 0); rub.add(rk); }
    var mu = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.66), mulchM); mu.position.y = 0.06; G.add(mu);
    var so = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.6), soilM); so.position.y = 0.12; G.add(so);
    var pl = new THREE.Group(); pl.position.y = 0.2; G.add(pl); for (i = 0; i < 10; i++) { var lv = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 4), i % 2 ? leafM : leaf2); lv.scale.set(1, 0.4, 1.3); lv.position.set(-1 + i * 0.22, 0.08 + (i % 3) * 0.06, (i % 2 ? 0.14 : -0.14)); lv.rotation.y = i; pl.add(lv); }
    var tub = new THREE.Group(); tub.position.y = 0.18; G.add(tub); for (i = 0; i < 4; i++) { var tb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), tuberM); tb.scale.set(1.6, 0.8, 0.9); tb.position.set(-0.8 + i * 0.52, 0.02, 0.3); tub.add(tb); }
    [-1.25, 1.25].forEach(function (ex) { var fe = new THREE.Mesh(fg, fernM); fe.position.set(ex, 0, 0.18); fe.scale.setScalar(0.42); G.add(fe); });
    LAVA.beds.push({ i: b, x: x, z: z, g: G, crack: crack, rub: rub, mu: mu, so: so, pl: pl, tub: tub, shown: -1 });
  }
})();
function cgShow(force) {   // the beds as the save has them
  var v = cgV(); LAVA.beds.forEach(function (Bd) {
    var B = v.beds[Bd.i], gr = cgGrow(B), key = B.s + ':' + Math.round(gr * 10); if (!force && key === Bd.shown) return; Bd.shown = key;
    Bd.crack.scale.set(1, 1, B.s >= 1 ? 2.4 : 1); Bd.rub.visible = B.s >= 1; Bd.mu.visible = B.s >= 2; Bd.so.visible = B.s >= 3; Bd.pl.visible = B.s >= 4;
    var g2 = B.s >= 4 ? 0.3 + 0.7 * gr : 0; Bd.pl.scale.set(0.6 + 0.4 * g2, g2, 0.6 + 0.4 * g2); Bd.tub.visible = B.s >= 4 && gr >= 1;
  });
}
function cgMins(B) { return Math.max(1, Math.round((1 - cgGrow(B)) * CG_GROW * 15)); }
function cgPrompt(Bd) {
  var v = cgV(), B = v.beds[Bd.i], C = v.carry, mulchHave = C.mulch + (save.v25 ? save.v25.mulch | 0 : 0);
  if (B.s === 0) return ['Hold F to bust open the crack', 1.4, false];
  if (B.s === 1) return mulchHave ? ['Hold F to add mulch' + (C.mulch ? '' : ' (one of your mulch bags)'), 0.6, false] : ['Add mulch: fill up at the Crack Gardens table', 0, true];
  if (B.s === 2) return C.soil ? ['Hold F to add soil', 0.6, false] : ['Add soil: fill up at the Crack Gardens table', 0, true];
  if (B.s === 3) return C.slips ? ['Hold F to plant ʻuala slips', 0.6, false] : ['Plant ʻuala: get slips at the Crack Gardens table', 0, true];
  if (cgGrow(B) < 1) return ['ʻUala growing · ready in about ' + cgMins(B) + ' min of play', 0, true];
  return ['Hold F to harvest ʻuala', 0.6, false];
}
function cgDo(Bd) {
  var v = cgV(), B = v.beds[Bd.i], C = v.carry, y = groundY(Bd.x, Bd.z) + 0.6;
  if (B.s === 0) { B.s = 1; v.busted = (v.busted | 0) + 1; burst(Bd.x, y, Bd.z, 10); buzz(25); toast('Busted the crack open: the rubble comes out and there\'s room for a bed'); if (v.busted === 1 && NOTES.crackGardens && !save.notes.crackGardens) pendingNote = 'crackGardens'; }
  else if (B.s === 1) { if (C.mulch > 0) C.mulch--; else if (save.v25 && save.v25.mulch > 0) save.v25.mulch--; else return; B.s = 2; toast('Mulch in: it holds the water and keeps the weeds down'); }
  else if (B.s === 2) { if (C.soil < 1) return; C.soil--; B.s = 3; v.made = (v.made | 0) + 1; toast('Soil on top: a garden bed in the lava (' + v.beds.filter(function (q) { return q.s >= 3; }).length + ' of ' + CG_N + ')'); }
  else if (B.s === 3) { if (C.slips < 1) return; C.slips--; B.s = 4; B.t = (save.day | 0) + save.tod / 24; toast('Planted ʻuala slips: ready in about ' + Math.round(CG_GROW * 15) + ' minutes of play'); }
  else if (B.s === 4 && cgGrow(B) >= 1) {
    var room = Math.max(0, 8 - (save.bag.uala | 0)), got = Math.min(2, room); save.bag.uala = (save.bag.uala | 0) + got; save.coins += 2; v.harvests = (v.harvests | 0) + 1; B.s = 3; B.t = null;
    burst(Bd.x, y, Bd.z, 8); toast(got ? 'Harvested ʻuala · ' + got + ' in your Bag (eat with E) · +2 KC · plant more slips' : 'Harvested ʻuala, but your Bag is full of ʻuala: eat some first · +2 KC');
  } else return;
  persist(); refreshHUD(); cgShow(true);
}
function cgTake() {
  var v = cgV(), C = v.carry; if (C.mulch >= CG_MAX && C.soil >= CG_MAX && C.slips >= CG_MAX) { toast('You\'re carrying all you can: mulch, soil and slips (' + CG_MAX + ' each)'); return; }
  C.mulch = CG_MAX; C.soil = CG_MAX; C.slips = CG_MAX; persist(); toast('Filled up: mulch ×' + CG_MAX + ', soil ×' + CG_MAX + ', ʻuala slips ×' + CG_MAX);
}
var _v30Consider45 = v30Consider; v30Consider = function (A, consider) {
  _v30Consider45(A, consider); if (A.id !== 'puna' || !LAVA.site || dist(px, pz, LAVA.site.x, LAVA.site.z) > 20) return; var v = cgV(), C = v.carry, S = LAVA.site;
  consider('cgTake', S, S.x, S.z + 0.9, 2.6, 0.4, 'Hold F to fill up: mulch, soil and ʻuala slips (you have ' + C.mulch + ' / ' + C.soil + ' / ' + C.slips + ')');
  LAVA.beds.forEach(function (Bd) { var pr = cgPrompt(Bd); consider('cgBed', Bd, Bd.x, Bd.z, 2.2, pr[1], pr[0], pr[2]); });
};
var _v30Act45 = v30Act; v30Act = function (t) { if (t.type === 'cgTake') { cgTake(); return true; } if (t.type === 'cgBed') { cgDo(t.obj); return true; } return _v30Act45(t); };
ACT_VERB.cgTake = 'Fill up'; ACT_VERB.cgBed = 'Garden';
var _zoneName45 = zoneName; zoneName = function (x, z) { if (areaAt(x).id === 'puna' && LAVA.site && dist(x, z, LAVA.site.x, LAVA.site.z) < 16) return 'Kaimū · Crack Gardens'; return _zoneName45(x, z); };
var _missions45 = missions; missions = function () { var out = _missions45(), v = cgV(), made = v.beds.filter(function (q) { return q.s >= 3; }).length; out.push({ text: 'Crack gardens on the new lava (Kaimū): ' + made + ' of ' + CG_N + ' beds made · ' + (v.harvests | 0) + ' ʻuala harvest' + ((v.harvests | 0) === 1 ? '' : 's'), done: made >= CG_N && (v.harvests | 0) > 0 }); return out; };
FRAME_HOOKS.push(function (dt) {
  if (!started || !LAVA.site || areaAt(px).id !== 'puna') return; var dd = dist(px, pz, LAVA.site.x, LAVA.site.z);
  LAVA.t += dt; if (dd < 120 && LAVA.t > 1) { LAVA.t = 0; cgShow(false); }
  var v = cgV(); if (!v.hint && !cs && !blocked() && dd < 35) { v.hint = true; persist(); roosterSay({ i: 'Ho, look da cracks in da new lava! Bust \'um open, put mulch an\' dirt, an\' you get one garden bed. Plant ʻuala!', p: 'Look at the cracks in the new lava! Bust them open, add mulch and soil, and you have a garden bed. Plant ʻuala!' }, true, true); }
});
cgShow(true);
DEBUG_EXTRA.push({ LAVA: LAVA, cgDo: function (i) { cgDo(LAVA.beds[i]); }, cgTake: cgTake, cgPrompt: function (i) { return cgPrompt(LAVA.beds[i]); }, cgShow: cgShow, cgGrow: function (i) { return cgGrow(cgV().beds[i]); } });
