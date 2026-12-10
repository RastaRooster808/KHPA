/* ============================== v4.0 CHAPTER 7 · THE ZERO-WASTE CENTER (the world) ============================== */
// ʻŌpala ʻOle: a Zero-Waste Center up from the Hilo bus stops. Outside, a long hall with a solar roof and a stack. Inside (its own
// little area, local coordinates; world x = local x + ZW_OX), the line that takes in whatever people bring: the tipping bay, the
// sorting line with seven bins, and five machines along the back wall. Nothing leaves for a landfill: glass becomes glass sand,
// plastic becomes fuel oil, metal and paper are baled for the mills, food feeds the digester, and the nets and leftovers feed the
// energy furnace, whose bottom ash becomes bricks. The center is game fiction; the boards beside each machine give the real-world
// facts with sources (story.js v40, fieldNotes zw*). Rubbish piles wash up at Kaimū and along the Hilo bayfront; the Puna hub has
// a drop-off bin whose truck runs to the center. The gameplay is in story/chapter-7-zero-waste.js.
var ZW = { hw: 26, hd: 18, wh: 8, t: 0.4, inside: false, piles: [], m: {}, bins: [], belt: [], spin: [], glow: [], board: null, boardCv: null, yard: null, fuelDrums: [], bales: [], bricks: [], sand: null, compost: null, tip: null, power: null, lamps: [], bus: null };
var ZW_KINDS = ['glass', 'plastic', 'metal', 'paper', 'food', 'nets', 'other'];
var ZW_COL = { glass: 0x2f8a5a, plastic: 0x2f6fae, metal: 0x9aa4ad, paper: 0xb08a55, food: 0x6a8a2a, nets: 0x1f8a8a, other: 0xc0562f };
(function zeroWasteWorld() {
  function lam(c, em) { return new THREE.MeshLambertMaterial({ color: c, emissive: em == null ? 0x14120f : em }); }
  function bx(w, h, d, m, x, y, z, parent) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); parent.add(b); return b; }
  function cyl(rt, rb, h, m, x, y, z, parent, seg) { var c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 14), m); c.position.set(x, y, z); parent.add(c); return c; }

  /* ---- outside, in Hilo: the hall, its solar roof and stack, the sign and the yard ---- */
  var H = addPlace('zwCenter', 'hilo', 20, 70, Math.PI);   // faces down toward the bus stops
  var gy = groundY(H.x, H.z);
  var pad = box(40, 4, 26, 0x8d8a83); pad.position.set(H.x, gy - 2.25, H.z); pad.rotation.y = H.face; scene.add(pad);   // a concrete pad: the slope falls away in front
  building(H, 36, 8, 22, 0xe9e4d6, null, 0x2f6b3a, 'Zero-Waste Center · ʻŌpala ʻOle', 34);
  var ext = new THREE.Group(); ext.position.set(H.x, gy - 0.4, H.z); ext.rotation.y = H.face; scene.add(ext);
  var panelM = lam(0x1b2f52, 0x050a14), frameM = lam(0xb8bcc2);
  for (var r = 0; r < 4; r++) for (var c = 0; c < 6; c++) { var pn = bx(5, 0.12, 3.6, panelM, -13.5 + c * 5.4, 9.2 + r * 0.02, -7.5 + r * 5, ext); pn.rotation.x = -0.18; bx(5.1, 0.05, 0.1, frameM, -13.5 + c * 5.4, 9.05, -5.75 + r * 5, ext); }   // the solar roof
  cyl(1.1, 1.3, 20, lam(0xd8d4cc), 14, 10, -8, ext); cyl(1.15, 1.15, 0.6, lam(0x2f6b3a), 14, 19.6, -8, ext);   // the stack, with a green band
  bx(36.2, 0.5, 0.3, lam(0x2f6b3a, 0x081408), 0, 6.2, 11.1, ext);   // a green band over the front
  var binC = [ZW_COL.glass, ZW_COL.plastic, ZW_COL.metal, ZW_COL.paper, ZW_COL.food];   // drop-off bins by the door
  binC.forEach(function (bc, i) { bx(1.2, 1.4, 1.1, lam(bc), -11 + i * 1.5, 1.1, 12.4, ext); bx(1.3, 0.12, 1.2, lam(0x2b2b30), -11 + i * 1.5, 1.86, 12.4, ext); });
  colliders.push({ x: at(H, 8, 12.4).x, z: at(H, 8, 12.4).z, face: H.face, hw: 4.2, hd: 0.9, r: 4.6, h: 2 });
  freezeG(ext);
  // the yard out front (Chapter 7's last step lays it): a glass-sand path to the door and an ash-brick planter bench
  var Y = { g: new THREE.Group() }; Y.g.visible = false; scene.add(Y.g);
  var d0 = H.door, d1 = at(H, 0, 22), sandM = new THREE.MeshLambertMaterial({ color: 0xdfe8df, emissive: 0x1a221c });
  for (var k = 0; k < 7; k++) { var q = { x: d0.x + (d1.x - d0.x) * k / 6, z: d0.z + (d1.z - d0.z) * k / 6 }, st = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 2.6), sandM); st.position.set(q.x, groundY(q.x, q.z) + 0.07, q.z); st.rotation.y = H.face; Y.g.add(st); }
  var bq = at(H, 7, 16), bench = new THREE.Group(); bench.position.set(bq.x, groundY(bq.x, bq.z), bq.z); bench.rotation.y = H.face; Y.g.add(bench);
  var brickM = lam(0x8f8a84);
  for (var bi = 0; bi < 5; bi++) for (var bl = 0; bl < 3; bl++) bx(0.78, 0.34, 0.5, brickM, -1.6 + bi * 0.8 + (bl % 2) * 0.4, 0.17 + bl * 0.35, 0, bench);
  bx(4.2, 0.12, 0.9, lam(0x6b4a2b), 0, 1.1, 0, bench); bx(4.2, 0.35, 0.6, lam(0x3f2a18), 0, 1.3, -0.9, bench);
  for (var pl = 0; pl < 3; pl++) { var tuft = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), lam(0x3f8a3a, 0x0a1a08)); tuft.position.set(-1.4 + pl * 1.4, 1.55, -0.9); tuft.scale.set(1, 0.7, 1); bench.add(tuft); }
  ZW.yard = Y; addPlace('zwYard', 'hilo', at(H, 4.5, 16).x - AREAS.hilo.ox, at(H, 4.5, 16).z, H.face);
  signPost(at(H, -12, 26), 'Zero-Waste Center · bring your ʻōpala', 22);
  // the Hilo bus's fuel cap (Chapter 7: plastic fuel for the bus): at the back of the bus parked at the stop
  var hb = PLACES.hiloBus, fq = at(hb, -5.6, -3.4); addPlace('zwFuel', 'hilo', fq.x - AREAS.hilo.ox, fq.z, hb.face);

  /* ---- the Puna drop-off: a bin and the truck that runs to Hilo ---- */
  var dp = findGround(HUB.x - 34, HUB.z + 22, function (x, z) { if (!walkable(x, z)) return false; for (var i = 0; i < colliders.length; i++) { var o = colliders[i]; if (Math.abs(o.x - x) < 40 && dist(o.x, o.z, x, z) < (o.r || 2) + 5) return false; } return true; });
  var D = addPlace('zwDrop', 'puna', dp[0], dp[1], 0); faceToward(D, HUB);
  var dg = new THREE.Group(); dg.position.set(D.x, groundY(D.x, D.z), D.z); dg.rotation.y = D.face; scene.add(dg);
  bx(2.6, 1.6, 1.6, lam(0x2f6b3a), 0, 0.8, -1.2, dg); bx(2.7, 0.14, 1.7, lam(0x1f3a24), 0, 1.66, -1.2, dg);
  var tr = new THREE.Group(); tr.position.set(4.2, 0, -2.2); tr.rotation.y = Math.PI / 2; dg.add(tr);   // a little box truck
  bx(4, 2.2, 2.2, lam(0xe9e4d6), -0.6, 1.6, 0, tr); bx(1.6, 1.6, 2.1, lam(0x2f6b3a), 2.2, 1.3, 0, tr); bx(0.06, 0.7, 1.8, lam(0x1d2b3a), 3.01, 1.7, 0, tr);
  [[-1.6, 1], [1.8, 1], [-1.6, -1], [1.8, -1]].forEach(function (w) { var wh = cyl(0.45, 0.45, 0.3, lam(0x1f1f22), w[0], 0.45, w[1], tr); wh.rotation.x = Math.PI / 2; });
  var sl = label('Rubbish drop-off · truck to the Zero-Waste Center', 22); sl.position.set(0, 4.4, -1.2); dg.add(sl);
  colliders.push({ x: D.x, z: D.z, face: D.face, hw: 3.4, hd: 2.4, r: 5, h: 2.4 }); freezeG(dg);

  /* ---- rubbish washed up: Kaimū black sand beach and the Hilo bayfront ---- */
  var pileGeo = { bottle: new THREE.CylinderGeometry(0.09, 0.11, 0.38, 7), can: new THREE.CylinderGeometry(0.08, 0.08, 0.16, 8), bag: new THREE.SphereGeometry(0.28, 7, 5), crate: new THREE.BoxGeometry(0.5, 0.32, 0.4), base: new THREE.CylinderGeometry(1.1, 1.3, 0.12, 10), net: new THREE.SphereGeometry(0.85, 9, 7), float: new THREE.SphereGeometry(0.16, 8, 6) };
  var pileMat = { green: lam(0x2f7a4a), brown: lam(0x6b3d1d), clear: lam(0xcfe2e6), can: lam(0xb8bcc2), bag: lam(0xf2f0ea), blue: lam(0x2f6fae), base: lam(0x3a352f), net: new THREE.MeshLambertMaterial({ color: 0x2a8a7a, wireframe: true }), net2: lam(0x1f6a5f), float: lam(0xe8742a) };
  function pileMesh(kind, seed) {
    var g = new THREE.Group(), rnd = function (i) { var v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
    if (kind === 'nets') {
      var n1 = new THREE.Mesh(pileGeo.net, pileMat.net); n1.scale.set(1.4, 0.45, 1); n1.position.y = 0.32; g.add(n1);
      var n2 = new THREE.Mesh(pileGeo.net, pileMat.net2); n2.scale.set(1.25, 0.38, 0.9); n2.position.y = 0.26; g.add(n2);
      for (var f = 0; f < 4; f++) { var fl = new THREE.Mesh(pileGeo.float, pileMat.float); fl.position.set((rnd(f) - 0.5) * 2, 0.4 + rnd(f + 9) * 0.2, (rnd(f + 4) - 0.5) * 1.2); g.add(fl); }
      return g;
    }
    var b = new THREE.Mesh(pileGeo.base, pileMat.base); b.position.y = 0.06; g.add(b);
    var list = ['bottle', 'bottle', 'can', 'can', 'bag', 'bag', 'crate', 'bottle'], mats = { bottle: [pileMat.green, pileMat.brown, pileMat.clear], can: [pileMat.can], bag: [pileMat.bag, pileMat.blue], crate: [pileMat.blue] };
    list.forEach(function (t, i) { var M = mats[t], m = new THREE.Mesh(pileGeo[t], M[Math.floor(rnd(i + 20) * M.length)]); m.position.set((rnd(i) - 0.5) * 1.6, t === 'bag' ? 0.32 : 0.24, (rnd(i + 7) - 0.5) * 1.6); m.rotation.set(t === 'bottle' || t === 'can' ? Math.PI / 2 : 0, rnd(i + 3) * 6, 0); g.add(m); });
    return g;
  }
  function beachSpot(c, R, lo, hi, taken) {
    for (var tries = 0; tries < 400; tries++) {
      var a = tries * 2.399, rr = 6 + (tries % 40) * R / 40, x = c.x + Math.cos(a) * rr, z = c.z + Math.sin(a) * rr, h = groundY(x, z);
      if (h < lo || h > hi || !walkable(x, z)) continue;
      if (taken.some(function (t) { return dist(t.x, t.z, x, z) < 9; })) continue;
      var clear = true; for (var i = 0; i < colliders.length && clear; i++) { var o = colliders[i]; if (Math.abs(o.x - x) < 30 && dist(o.x, o.z, x, z) < (o.r || 2) + 2) clear = false; }
      if (clear) return { x: x, z: z };
    }
    return null;
  }
  var spots = [['puna', PLACES.kaimu, 70, 0.9, 4.5, ['mixed', 'nets', 'mixed', 'mixed', 'nets', 'mixed']], ['hilo', PLACES.hiloBay, 80, 0.9, 4.5, ['mixed', 'mixed', 'nets', 'mixed']]];
  spots.forEach(function (S) {
    var taken = [];
    S[5].forEach(function (kind, i) {
      var q = beachSpot(S[1], S[2], S[3], S[4], taken); if (!q) return; taken.push(q);
      var id = S[0] + '_' + i, g = pileMesh(kind, ZW.piles.length + 1); g.position.set(q.x, groundY(q.x, q.z), q.z); g.rotation.y = (ZW.piles.length * 1.7) % 6.28; scene.add(g);
      ZW.piles.push({ id: id, area: S[0], kind: kind, x: q.x, z: q.z, g: g, on: true });
    });
  });

  /* ---- inside: the hall ---- */
  var OX = ZW_OX, Yf = ZW_Y, HW = ZW.hw, HD = ZW.hd, WH = ZW.wh, T = ZW.t;
  var g = new THREE.Group(); g.position.set(OX, Yf, 0); scene.add(g);
  var mov = new THREE.Group(); mov.position.set(OX, Yf, 0); scene.add(mov);   // the parts that move or change stay unfrozen
  var wallM = lam(0xe9e4d6, 0x1e1c18), trimM = lam(0x2f6b3a, 0x081408), steelM = lam(0x9aa4ad, 0x15181b), darkM = lam(0x2b2b30), yellowM = lam(0xe8c02a, 0x2a2206), concM = lam(0x8d8a83);
  function col(x, z, hw, hd, h) { colliders.push({ x: OX + x, z: z, face: 0, hw: Math.max(0.5, hw), hd: Math.max(0.5, hd), r: Math.max(hw, hd) + 1, h: h || 1.3, _gy: Yf }); }
  function wall(x0, z0, x1, z1) {
    var w = Math.max(T, Math.abs(x1 - x0)), d = Math.max(T, Math.abs(z1 - z0)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    bx(w, WH, d, wallM, cx, WH / 2, cz, g); bx(w + 0.02, 0.5, d + 0.02, trimM, cx, 0.25, cz, g);
    col(cx, cz, Math.max(0.7, w / 2), Math.max(0.7, d / 2), WH);
  }
  var fl = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, HD * 2), lam(0x9a978f, 0x14130f)); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.02, 0); g.add(fl);
  [[0, 9.2, HW * 2 - 2, 0.25], [0, -6.5, HW * 2 - 2, 0.25], [-HW + 1, 1.4, 0.25, 15.6], [HW - 1, 1.4, 0.25, 15.6]].forEach(function (L) { var ln = new THREE.Mesh(new THREE.PlaneGeometry(L[2], L[3]), yellowM); ln.rotation.x = -Math.PI / 2; ln.position.set(L[0], 0.03, L[1]); g.add(ln); });   // walkway lines
  var ceil = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, HD * 2), lam(0xf2efe6, 0x2a2824)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, WH - 0.01, 0); g.add(ceil);
  for (var sk = -2; sk <= 2; sk++) { var sky = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.2), lam(0xfff8e0, 0x8a8060)); sky.rotation.x = Math.PI / 2; sky.position.set(sk * 10, WH - 0.03, 0); g.add(sky); ZW.lamps.push(sky); }   // skylights (the solar roof's gaps)
  wall(-HW, HD, -2.4, HD); wall(2.4, HD, HW, HD); wall(-HW, -HD, HW, -HD); wall(-HW, -HD, -HW, HD); wall(HW, -HD, HW, HD);
  bx(5.2, WH - 3.4, T + 0.1, wallM, 0, 3.4 + (WH - 3.4) / 2, HD, g); bx(5.3, 0.25, T + 0.16, trimM, 0, 3.45, HD, g);   // the lintel over the doorway
  camOnly.push({ x: OX, z: HD, face: 0, hw: 2.6, hd: 0.7, r: 3.2, h: WH, _gy: Yf });   // the boom doesn't go out the door
  [-16, -9, 9, 16].forEach(function (x) { var wn = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 0.16), WIN_MAT); wn.position.set(x, 3, HD - 0.05); g.add(wn); });
  // the big board on the back wall: ʻŌpala ʻOle, and how much the island has kept out of the landfill (redrawn as you work)
  try { var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 320; ZW.boardCv = cv; var bt = new THREE.CanvasTexture(cv); ZW.boardTex = bt;
    var bd = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.375), new THREE.MeshBasicMaterial({ map: bt, toneMapped: false })); bd.position.set(0, 5.4, -HD + T / 2 + 0.05); g.add(bd); ZW.board = bd; } catch (e) { }
  bx(14.5, 4.8, 0.12, trimM, 0, 5.4, -HD + T / 2 + 0.01, g);

  // the tipping bay (front left): low concrete walls, and the heap of what came in today
  bx(8, 1.4, 0.5, concM, -19, 0.7, 7.6, g); bx(0.5, 1.4, 7, concM, -22.8, 0.7, 11, g); bx(0.5, 1.4, 4, concM, -15.2, 0.7, 9.6, g);
  col(-19, 7.6, 4, 0.4, 1.4); col(-22.8, 11, 0.4, 3.5, 1.4); col(-15.2, 9.6, 0.4, 2, 1.4);
  var heap = new THREE.Group(); heap.position.set(-19.5, 0, 10); mov.add(heap); ZW.tip = heap;
  [0x2f7a4a, 0xf2f0ea, 0x2f6fae, 0xb8bcc2, 0xb08a55, 0x6a8a2a, 0xc0562f].forEach(function (cc, i) { var m = new THREE.Mesh(new THREE.SphereGeometry(0.9 - i * 0.05, 7, 5), lam(cc)); m.position.set(Math.cos(i * 2.1) * 1.2, 0.35, Math.sin(i * 2.1) * 0.9); m.scale.y = 0.55; heap.add(m); });
  // the sorting line: a belt on legs, the crew's side toward the lobby, seven bins on the far side
  bx(28, 0.25, 1.6, darkM, -3, 1.0, 4, g); bx(28.4, 0.18, 0.12, yellowM, -3, 1.2, 4.86, g); bx(28.4, 0.18, 0.12, yellowM, -3, 1.2, 3.14, g);
  for (var lg = -16; lg <= 10; lg += 3.25) { bx(0.16, 1.0, 1.4, steelM, lg, 0.5, 4, g); }
  col(-3, 4, 14.2, 0.9, 1.3);
  ZW_KINDS.forEach(function (k, i) {
    var x = -14.5 + i * 3.8, bn = new THREE.Group(); bn.position.set(x, 0, 1.2); g.add(bn);
    bx(2.6, 1.2, 1.6, lam(ZW_COL[k]), 0, 0.6, 0, bn); bx(2.7, 0.1, 1.7, darkM, 0, 1.22, 0, bn);
    var t = (STORY && STORY.v40 && STORY.v40.bins && STORY.v40.bins[k]) || { name: k }; var lb = wallSign((i + 1) + ' · ' + t.name, 2.4, 0.42, '#ffffff', '#14233a'); lb.position.set(0, 1.85, 0.05); bn.add(lb);
    ZW.bins.push({ kind: k, x: x });
  });
  col(-3, 1.2, 13.4, 0.9, 1.3);
  for (var it = 0; it < 9; it++) { var ib = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.34), lam([0x2f7a4a, 0xf2f0ea, 0x2f6fae, 0xb8bcc2, 0xb08a55, 0x6a8a2a, 0xc0562f][it % 7])); ib.position.set(-16 + it * 3.1, 1.28, 4 + (it % 2 ? 0.3 : -0.3)); mov.add(ib); ZW.belt.push(ib); }
  // the five machines along the back wall
  var MZ = -11.5;
  // 1. glass crusher: hopper, drum, chute, and the glass-sand pile
  (function () { var x = -20; cyl(1.5, 0.5, 1.6, steelM, x, 3.4, MZ, g); var dr = cyl(0.9, 0.9, 2.2, lam(0x2f8a5a, 0x081a10), x, 1.6, MZ, mov); dr.rotation.z = Math.PI / 2; ZW.spin.push({ m: dr, axis: 'x', on: false, k: 'crusher' });
    bx(2.6, 0.6, 2.2, steelM, x, 0.3, MZ, g); var ch = bx(0.8, 0.12, 2.2, steelM, x + 1.8, 0.9, MZ + 1.2, g); ch.rotation.z = -0.5;
    var sp = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1, 14), new THREE.MeshLambertMaterial({ color: 0xdfe8df, emissive: 0x1a221c })); sp.position.set(x + 3.2, 0.3, MZ + 2.2); sp.scale.set(0.4, 0.4, 0.4); mov.add(sp); ZW.sand = sp;
    col(x, MZ, 1.6, 1.4, 3); ZW.m.crusher = { x: x, z: MZ }; })();
  // 2. plastic-to-fuel reactor: shredder, the tall reactor with its heat band, the condenser, and the fuel drums
  (function () { var x = -10; bx(2, 1.4, 1.6, darkM, x - 2.4, 0.7, MZ + 1.2, g); cyl(1.3, 1.3, 5.2, steelM, x, 2.6, MZ, g); cyl(1.35, 1.35, 0.25, steelM, x, 5.3, MZ, g);
    var band = cyl(1.34, 1.34, 0.9, lam(0x5a2a10, 0x100400), x, 1.6, MZ, mov); ZW.glow.push({ m: band, k: 'reactor', base: 0x100400, hot: 0xff6a10 });
    var pipe = cyl(0.18, 0.18, 4, steelM, x + 1.9, 4.6, MZ, g); pipe.rotation.z = Math.PI / 2; var cond = cyl(0.5, 0.5, 2.6, lam(0x6fa8c8), x + 3.6, 3.4, MZ, g); cond.rotation.x = Math.PI / 2;
    for (var i = 0; i < 6; i++) { var dm = cyl(0.42, 0.42, 1.1, lam(0x2f6fae, 0x050a14), x + 2.6 + (i % 3) * 0.95, 0.55, MZ + 2.2 + Math.floor(i / 3) * 0.95, mov); dm.visible = false; ZW.fuelDrums.push(dm); }
    col(x, MZ, 1.6, 1.6, 5); col(x - 2.4, MZ + 1.2, 1.1, 0.9, 1.4); col(x + 3.6, MZ, 0.7, 1.4, 4); ZW.m.reactor = { x: x, z: MZ }; })();
  // 3. baler: the press, its ram, and bales of metal and paper
  (function () { var x = 0; bx(3.4, 2.6, 2.2, lam(0x2f6b3a, 0x081408), x, 1.3, MZ, g); bx(3.6, 0.3, 2.4, darkM, x, 2.75, MZ, g);
    var ram = bx(3, 0.5, 1.8, steelM, x, 3.3, MZ, mov); ZW.spin.push({ m: ram, axis: 'ram', on: false, k: 'baler', y0: 3.3 });
    for (var i = 0; i < 8; i++) { var bl = bx(1, 0.9, 0.9, lam(i % 2 ? 0xb08a55 : 0xb8bcc2), x + 2.4 + (i % 4) * 1.05, 0.45 + Math.floor(i / 4) * 0.92, MZ + 1.6, mov); bl.visible = false; ZW.bales.push(bl); }
    col(x, MZ, 1.8, 1.2, 3); ZW.m.baler = { x: x, z: MZ }; })();
  // 4. food digester: the green tank and dome, a gas line, and the compost (digestate) pile
  (function () { var x = 10; cyl(1.8, 1.8, 2.4, lam(0x3f6a2a, 0x0a1404), x, 1.2, MZ, g); var dm = new THREE.Mesh(new THREE.SphereGeometry(1.8, 16, 8, 0, 6.283, 0, 1.57), lam(0x6a8a2a, 0x0a1404)); dm.position.set(x, 2.4, MZ); mov.add(dm); ZW.dome = dm;
    var gl = cyl(0.12, 0.12, 3, yellowM, x + 2.2, 3.2, MZ, g); gl.rotation.z = Math.PI / 2;
    var cp = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1, 12), lam(0x4a3220)); cp.position.set(x + 2.6, 0.3, MZ + 2.4); cp.scale.set(0.4, 0.4, 0.4); mov.add(cp); ZW.compost = cp;
    col(x, MZ, 1.9, 1.9, 4); ZW.m.digester = { x: x, z: MZ }; })();
  // 5. energy furnace: the boiler with its fire window, the turbine, the stack, and the ash bricks
  (function () { var x = 20; bx(5, 5, 4, lam(0x6a6f75, 0x101214), x, 2.5, MZ, g); var win = bx(1.6, 1, 0.1, lam(0x401808, 0x200800), x, 1.6, MZ + 2.02, mov); ZW.glow.push({ m: win, k: 'furnace', base: 0x200800, hot: 0xff7a1a });
    var tb = cyl(0.8, 0.8, 2.6, lam(0x3b5a7a), x + 3.9, 1, MZ + 1.2, g); tb.rotation.x = Math.PI / 2; cyl(0.9, 0.9, WH - 5, lam(0xd8d4cc), x + 1.5, 5 + (WH - 5) / 2, MZ - 1, g);
    for (var i = 0; i < 9; i++) { var br = bx(0.8, 0.36, 0.5, lam(0x8f8a84), x - 4.6 + (i % 3) * 0.85, 0.18 + Math.floor(i / 3) * 0.38, MZ + 2.8, mov); br.visible = false; ZW.bricks.push(br); }
    col(x, MZ, 2.6, 2.1, 5); col(x + 3.9, MZ + 1.2, 0.9, 1.4, 2); ZW.m.furnace = { x: x, z: MZ }; })();
  // the power board (front right): where Chapter 7 sends the furnace and solar power out to the grid
  (function () { var pw = new THREE.Group(); pw.position.set(22.6, 0, 11); pw.rotation.y = -Math.PI / 2; g.add(pw); bx(3, 2.4, 0.5, darkM, 0, 1.6, 0, pw); bx(3.1, 0.1, 0.55, yellowM, 0, 2.85, 0, pw);
    var lights = []; for (var i = 0; i < 6; i++) { var lt = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), lam(0x3a1a1a, 0x220808)); lt.position.set(-1 + i * 0.4, 2.2, 0.27); pw.add(lt); lights.push(lt); }
    ZW.power = { lights: lights }; col(22.6, 11, 0.6, 1.6, 2.6); })();
  // labels
  var L = (STORY && STORY.v40 && STORY.v40.labels) || {};
  // names: signs over each machine and over the bay, the line, the power board and the way out (not floating labels)
  [['crusher', -20, 5.2, 2.4], ['reactor', -10, 6.4, 1.6], ['baler', 0, 4.4, 1.3], ['digester', 10, 5.0, 2.0], ['furnace', 20, 6.0, 2.2]].forEach(function (q) { var sg = wallSign(L[q[0]] || q[0], 5.2, 0.7); sg.position.set(q[1], q[2], MZ + q[3]); g.add(sg); });
  [[L.tip || 'Tipping bay', 4, -19, 2.2, 7.9, 0], [L.sort || 'Sorting line', 4, -3, 2.3, 5.0, 0], [L.power || 'Power to the grid', 3.2, 22.3, 3.4, 11, -Math.PI / 2], [L.exit || 'Way out · Hilo', 3.6, 0, 3.9, HD - 0.24, Math.PI]].forEach(function (q) { var sg = wallSign(q[0], q[1], 0.55); sg.rotation.y = q[5]; sg.position.set(q[2], q[3], q[4]); g.add(sg); });
  freezeG(g);
  // places: where you hold F, and where the people stand
  addPlace('zwLobby', 'zerowaste', 0, 14.2, Math.PI); addPlace('zwExit', 'zerowaste', 0, 16.8, Math.PI);
  addPlace('zwManager', 'zerowaste', -5.5, 12.6, 0); addPlace('zwCrew', 'zerowaste', 6, 6.6, Math.PI);
  addPlace('zwTip', 'zerowaste', -19, 6.2, Math.PI); addPlace('zwSort', 'zerowaste', -3, 6.4, Math.PI); addPlace('zwPower', 'zerowaste', 21.2, 11, -Math.PI / 2);
  ['crusher', 'reactor', 'baler', 'digester', 'furnace'].forEach(function (k) { var m = ZW.m[k]; addPlace('zwM_' + k, 'zerowaste', m.x, MZ + 4.6, Math.PI); });
})();
