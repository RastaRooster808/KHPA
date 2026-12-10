/* ============================== v1.7 HILO KAUHALE: homes from albizia lumber ============================== */
// Aunty Clarke (a fictional organizer) is building a kauhale on the inland edge of Hilo: small homes around a shared hale, for
// neighbors who have no home right now. Master Mason fells the big albizia around Hilo (and Puna) and mills them; each home
// takes KH.lumber boards. Fiction: it is not a real program, and it makes no claim about any real organization.
var KH = (STORY && STORY.kauhale) || { homes: 4, lumber: 6, homeKC: 10, homeTrust: 4, doneKC: 30, doneTrust: 10 };
var kauhaleG = { homes: [], pads: [], residents: [] };
function kauhaleSlot(i) { if (i >= KH.homes) { var e = [-38.5, -27.5, 27.5, 38.5]; return e[(i - KH.homes) % 4]; } return (i - (KH.homes - 1) / 2) * 11; }   // homes in a row, 11 m apart; Chapter 3 adds four at the ends
function kauhaleBuildPoint(i) { return at(PLACES.kauhale, kauhaleSlot(i), 5.5); }
(function buildKauhaleLot() {
  var p = PLACES.kauhale; if (!p) return;
  for (var i = 0; i < KH.homes; i++) {   // foundation pads where the homes will go
    var q = at(p, kauhaleSlot(i), 0), pad = box(5.4, 0.3, 4.4, 0x9a8a72); pad.position.set(q.x, groundY(q.x, q.z) + 0.05, q.z); pad.rotation.y = p.face; scene.add(pad); kauhaleG.pads.push(pad);
  }
  var h = at(p, 0, -9), g = new THREE.Group(), post = mat(0x6b4a2b);   // the shared hale: open sides, a thatch-coloured roof
  [[-3, -2.5], [3, -2.5], [-3, 2.5], [3, 2.5]].forEach(function (c) { var ps = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 3, 6), post); ps.position.set(c[0], 1.5, c[1]); g.add(ps); });
  var rf = new THREE.Mesh(roofGeo, mat(0xb89a5a)); rf.scale.set(7.4, 1.9, 6.4); rf.position.y = 3.95; g.add(rf);
  var tb = box(2.4, 0.15, 1.2, 0x8a6a48); tb.position.y = 0.85; g.add(tb);
  g.position.set(h.x, groundY(h.x, h.z), h.z); g.rotation.y = p.face; scene.add(g);
  signPost(at(p, -kauhaleSlot(0) + 6, 8), 'Kauhale · homes for Hilo neighbors', 26);
})();
function kauhaleHome(i) {
  var p = PLACES.kauhale, q = at(p, kauhaleSlot(i), 0), g = new THREE.Group();
  var cols = [0xe8d8b8, 0xc9e0d0, 0xf0d0c0, 0xd6dcea], roofs = [0x7a2b1a, 0x3d5a3a, 0x14233a, 0x6b4a2b];
  var base = box(5.4, 0.5, 4.4, 0x8a6a48); base.position.y = 0.25; g.add(base);
  var wall = box(4.8, 2.8, 3.8, cols[i % 4]); wall.position.y = 1.9; g.add(wall);
  var roof = new THREE.Mesh(roofGeo, mat(roofs[i % 4])); roof.scale.set(5.8, 1.6, 4.8); roof.position.y = 4.1; g.add(roof);
  var door = box(0.9, 1.9, 0.12, 0x5b4028); door.position.set(-1.2, 1.45, 1.92); g.add(door);
  var win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.1), WIN_MAT); win.position.set(1.1, 2.0, 1.93); g.add(win);
  var step = box(1.4, 0.3, 0.8, 0x8a6a48); step.position.set(-1.2, 0.15, 2.6); g.add(step);
  g.position.set(q.x, groundY(q.x, q.z) - 0.1, q.z); g.rotation.y = p.face; scene.add(g);
  colliders.push({ x: q.x, z: q.z, face: p.face, hw: 2.9, hd: 2.4, r: 4 });
  if (kauhaleG.pads[i]) kauhaleG.pads[i].visible = false;   // (Chapter 3 homes have no pads)
  kauhaleG.homes.push(g);
}
function kauhaleResidents(more) {   // the neighbors at home: ordinary people on their own porches (more: the Chapter 3 homes)
  if (!window.IziahRig || !window.IZIAH_DATA || (more ? kauhaleG.residents.length > 3 : kauhaleG.residents.length)) return;
  var p = PLACES.kauhale, looks = more ? [['#7a2b1a', '#2b2b30', '#1d1410', false], ['#1f6f5f', '#3b3227', '#3a2a20', true]] : [['#3d6a8a', '#2b2b30', '#1d1410', true], ['#a8573a', '#3b3227', '#d8d4cc', false], ['#d4af37', '#14233a', '#2a1d14', true]];
  (more ? [KH.homes, KH.homes + 3] : [0, 2, 3]).forEach(function (slot, k) {
    try {
      var rig = window.IziahRig.build(THREE, 0.0155), L = looks[k]; dressRig(rig, { shirt: L[0], pants: L[1], hair: L[2], longHair: L[3], head: 'none' });
      var q = at(p, kauhaleSlot(slot) - 1.2, 3.4); rig.root.position.set(q.x, groundY(q.x, q.z), q.z); rig.root.rotation.y = p.face; scene.add(rig.root);
      kauhaleG.residents.push(rig);
    } catch (e) {}
  });
}
function talkNoe() {
  var L = (STORY && STORY.lines.noe) || {};
  if (!save.kauhale.met) return talkScene('noe', 'kauhaleMeet', function () { save.kauhale.met = true; persist(); refreshHUD(); });
  if (save.kauhale.built >= KH.homes && !save.kauhale.done) return finishKauhale();
  if (save.kauhale.done && save.story.step === 10) return talkScene('noe', 'villageStart', function () { setStep(11); });   // v1.7 Chapter 3 begins
  if (save.story.step >= 11) return openMenu('village');
  if (save.kauhale.done) return say('noe', save.story.step < 10 && L.next ? L.next : L.done);
  say('noe', (L.after || '').replace('{n}', save.kauhale.built).replace('{homes}', KH.homes).replace('{need}', KH.lumber).replace('{lumber}', save.lumber));
}
function buildKauhaleHome() {
  if (save.kauhale.built >= KH.homes || save.lumber < KH.lumber) return;
  save.lumber -= KH.lumber; var i = save.kauhale.built; save.kauhale.built++; kauhaleHome(i);
  save.coins += KH.homeKC; save.trust = clamp(save.trust + KH.homeTrust, 0, 100); persist(); refreshHUD();
  toast('Home ' + (i + 1) + ' of ' + KH.homes + ' built! +' + KH.homeKC + ' KC, community trust +' + KH.homeTrust);
  if (save.kauhale.built >= KH.homes && npcs.noe) finishKauhale();
}
function finishKauhale() {
  talkScene('noe', 'kauhaleDone', function () {
    if (save.kauhale.done) return;
    save.kauhale.done = true; save.coins += KH.doneKC; save.trust = clamp(save.trust + KH.doneTrust, 0, 100); persist(); refreshHUD(); kauhaleResidents();
    toast('The kauhale is complete! +' + KH.doneKC + ' KC, community trust +' + KH.doneTrust);
  });
}
/* ============================== v1.7 CHAPTER 3 · KE KAUHALE: the village farm ============================== */
// The kauhale families plant papaya and pineapple up the hill and sell the fruit at their stand. Of every sale, VC.share (5%)
// goes to the Kingdom and the rest to the village fund, which pays for the village projects in order (A to Z). Crops ripen in
// real time while you play. All of this is game fiction and a game economy, not a real program.
var VC = (STORY && STORY.village) || { share: 0.05, harvestTrust: 2, harvestsNeeded: 3, give: 10, projectKC: 10, projectTrust: 3, doneKC: 100, doneTrust: 10, crops: { papaya: { n: 6, kc: 3, first: 35, regrow: 75 }, pineapple: { n: 8, kc: 6, first: 55, regrow: 120 } }, projects: [] };
var farm3 = { crops: [], stand: null, rows: [], built: {}, workT: 0 };
(function buildVillageFarm() {
  var F = PLACES.kauhaleFarm; if (!F) return;
  [-3.5, 0, 3.5].forEach(function (f) { var q = at(F, 0, f), r = box(30, 0.25, 2.2, 0x6b4a2e); r.position.set(q.x, groundY(q.x, q.z) + 0.05, q.z); r.rotation.y = F.face; scene.add(r); farm3.rows.push(r); });   // tilled rows
  var trunkM = mat(0x8f8d6a), leafM = mat(0x3f8a3a), pineLeaf = mat(0x4f7a3f), crownM = mat(0x3d6a35);
  for (var i = 0; i < VC.crops.papaya.n; i++) {   // papaya: a slim trunk, a crown of big leaves, fruit clustered under it
    var q = at(F, -12.5 + i * 5, 3.5), g = new THREE.Group();
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 4.4, 7), trunkM); tr.position.y = 2.2; g.add(tr);
    for (var k = 0; k < 6; k++) { var lf = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 5), leafM); lf.scale.set(1.5, 0.12, 0.6); lf.position.set(Math.cos(k * 1.05) * 1.1, 4.5, Math.sin(k * 1.05) * 1.1); lf.rotation.y = -k * 1.05; lf.rotation.z = 0.35; g.add(lf); }
    var fm = mat(0x5f8f3a), fruit = [];
    for (var j = 0; j < 5; j++) { var fr = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), fm); fr.scale.set(1, 1.45, 1); fr.position.set(Math.cos(j * 1.26) * 0.32, 3.6 - (j % 2) * 0.3, Math.sin(j * 1.26) * 0.32); g.add(fr); fruit.push(fr); }
    g.position.set(q.x, groundY(q.x, q.z), q.z); g.scale.set(1.3, 1.3, 1.3); g.visible = false; scene.add(g);
    farm3.crops.push({ kind: 'papaya', g: g, fm: fm, fruit: fruit, x: q.x, z: q.z, ripeCol: 0xf0a030, rawCol: 0x5f8f3a, kc: VC.crops.papaya.kc, regrow: VC.crops.papaya.regrow });
  }
  for (var n = 0; n < VC.crops.pineapple.n; n++) {   // pineapple: a rosette of spiky leaves, a golden fruit with a green crown
    var row = n % 2, qq = at(F, -10.5 + Math.floor(n / 2) * 7, row ? -3.5 : 0), pg = new THREE.Group();
    for (var m = 0; m < 9; m++) { var sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1.1, 4), pineLeaf); sp.position.set(Math.cos(m * 0.7) * 0.3, 0.45, Math.sin(m * 0.7) * 0.3); sp.rotation.set(Math.sin(m * 0.7) * 0.8, 0, -Math.cos(m * 0.7) * 0.8); pg.add(sp); }
    var pm = mat(0x7a8a3a), pf = new THREE.Mesh(new THREE.SphereGeometry(0.26, 9, 7), pm); pf.scale.set(1, 1.35, 1); pf.position.y = 1.05; pg.add(pf);
    var cr = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 6), crownM); cr.position.y = 1.55; pg.add(cr);
    pg.position.set(qq.x, groundY(qq.x, qq.z), qq.z); pg.scale.set(1.4, 1.4, 1.4); pg.visible = false; scene.add(pg);
    farm3.crops.push({ kind: 'pineapple', g: pg, fm: pm, fruit: [pf, cr], x: qq.x, z: qq.z, ripeCol: 0xd9a632, rawCol: 0x7a8a3a, kc: VC.crops.pineapple.kc, regrow: VC.crops.pineapple.regrow, grow: pf });
  }
})();
function buildStand() {   // the farm stand: a counter under a little roof, crates of fruit
  if (farm3.stand) return; var S = PLACES.kauhaleStand; if (!S) return;
  var g = new THREE.Group(), wood = 0x8a6a48;
  var ct = box(4, 1.1, 1.4, wood); ct.position.y = 0.55; g.add(ct);
  [[-1.9, -0.6], [1.9, -0.6], [-1.9, 0.6], [1.9, 0.6]].forEach(function (c) { var ps = box(0.15, 2.8, 0.15, 0x5b4028); ps.position.set(c[0], 1.4, c[1]); g.add(ps); });
  var rf = box(4.6, 0.15, 2, 0xb5446e); rf.position.y = 2.85; rf.rotation.x = 0.12; g.add(rf);
  [[-1.1, 0xf0a030], [0, 0xd9a632], [1.1, 0xf0a030]].forEach(function (c) { var cr = box(0.9, 0.35, 0.7, c[1]); cr.position.set(c[0], 1.28, 0); g.add(cr); });
  var lb = label('Kauhale farm stand', 18); lb.position.y = 4.4; g.add(lb);
  g.position.set(S.x, groundY(S.x, S.z), S.z); g.rotation.y = S.face; scene.add(g); colliders.push({ x: S.x, z: S.z, face: S.face, hw: 2.2, hd: 0.9, r: 2.6 }); farm3.stand = g;
}
function cropRipe(i) { return save.village.crops[i] <= 0; }
function nextRipe() { var m = 1e9; save.village.crops.forEach(function (t) { if (t > 0 && t < m) m = t; }); return m === 1e9 ? 0 : Math.ceil(m); }
function ripeCount() { var n = 0; farm3.crops.forEach(function (c, i) { if (cropRipe(i)) n++; }); return n; }
function farmTick(dt) {   // crops ripen while you play
  if (!save.village.planted) return;
  var b = villageBoost(), k = b ? SH.boostGrow : 1; if (b) save.village.boost = Math.max(0, save.village.boost - dt);   // v1.8: golden shots
  var cr = save.village.crops; for (var i = 0; i < cr.length; i++) if (cr[i] > 0) cr[i] = Math.max(0, cr[i] - dt * k);
}
function drawFarm(tt) {
  var on = save.village.planted, near = PLACES.kauhaleFarm && dist(px, pz, PLACES.kauhaleFarm.x, PLACES.kauhaleFarm.z) < 220;
  farm3.crops.forEach(function (c, i) {
    c.g.visible = on && near; if (!c.g.visible) return;
    var left = save.village.crops[i] || 0, k = clamp(1 - left / c.regrow, 0, 1), ripe = left <= 0;
    c.fm.color.setHex(ripe ? c.ripeCol : c.rawCol); if (c.grow) c.grow.scale.set(0.6 + 0.4 * k, (0.6 + 0.4 * k) * 1.35, 0.6 + 0.4 * k);
  });
  if (farm3.workT > 0) farm3.workT -= 1 / 60;
}
function plantFarm() {
  if (save.village.planted) return;
  save.village.planted = true; save.village.crops = farm3.crops.map(function (c) { return c.kind === 'papaya' ? VC.crops.papaya.first : VC.crops.pineapple.first; });
  buildStand(); farm3.workT = 4; save.trust = clamp(save.trust + 3, 0, 100); persist(); refreshHUD();
  toast('Planted ' + VC.crops.papaya.n + ' papaya and ' + VC.crops.pineapple.n + ' pineapple with the kauhale families. Community trust +3');
  if (save.story.step === 11) setStep(12);
}
function harvestFarm() {
  var V = save.village, pap = 0, pin = 0;
  var other = 0, total = 0, names = {}, roots = 0;
  farm3.crops.forEach(function (c, i) { if (cropRipe(i)) { V.crops[i] = c.regrow; if (c.olena) { roots += SH.olena.rootsPer; return; } total += c.kc; if (c.kind === 'papaya') pap++; else if (c.kind === 'pineapple') pin++; else { other++; names[c.label] = (names[c.label] || 0) + 1; } } });
  if (!pap && !pin && !other && !roots) return;
  if (roots) V.olena = (V.olena || 0) + roots;
  var boosted = villageBoost(); if (boosted) total = Math.round(total * SH.boostSale);   // v1.8: golden shots: every sale is worth more
  var extra = Object.keys(names).map(function (n) { return names[n] + ' ' + n; }).join(', '), king = Math.round(total * VC.share * 100) / 100, fund = Math.round((total - king) * 100) / 100;
  V.fund = Math.round((V.fund + fund) * 100) / 100; V.kingdom = Math.round((V.kingdom + king) * 100) / 100; V.sales += total; V.harvests++;
  save.trust = clamp(save.trust + VC.harvestTrust, 0, 100); farm3.workT = 4; persist(); refreshHUD();
  toast('Harvest: ' + pap + ' papaya, ' + pin + ' pineapple' + (extra ? ', ' + extra : '') + (roots ? ', ' + roots + ' ʻōlena roots' : '') + ' · sold for ' + total + ' KC' + (boosted ? ' (golden shot boost)' : '') + ' · South Point harbor 5%: ' + kc2(king) + ' · village fund +' + kc2(fund));
  harborCheck();
  if (save.story.step === 12 && V.harvests >= VC.harvestsNeeded) setStep(13);
}
// v1.9: the Kingdom's 5% builds and grows a harbor at South Point, stage by stage
function harborStage() { var H = (VC.harbor && VC.harbor.stages) || [], n = -1; H.forEach(function (st, i) { if (save.village.kingdom >= st.at) n = i; }); return n; }
function harborText() {
  var H = (VC.harbor && VC.harbor.stages) || [], n = harborStage(), nx = H[n + 1];
  return (n >= 0 ? H[n].name : 'Not started yet') + (nx ? ' · next at ' + nx.at + ' KC: ' + nx.name.toLowerCase() : ' · complete');
}
function harborCheck() {
  var n = harborStage(); if (n > (save.village.harborSeen == null ? -1 : save.village.harborSeen)) {
    save.village.harborSeen = n; persist(); var H = VC.harbor.stages[n]; setTimeout(function () { toast('South Point harbor: ' + H.name + '!'); }, 2400);
  }
}
function kc2(v) { return (Math.round(v * 100) / 100).toFixed(v % 1 ? 2 : 0) + ' KC'; }
function nextProject() { for (var i = 0; i < VC.projects.length; i++) if (!save.village.built[VC.projects[i].id]) return VC.projects[i]; return null; }
function buildProject(id) {
  var P = nextProject(); if (!P || P.id !== id || save.village.harvests < VC.harvestsNeeded || save.village.fund < P.fund || save.lumber < (P.lumber || 0)) return;
  save.village.fund = Math.round((save.village.fund - P.fund) * 100) / 100; save.lumber -= P.lumber || 0; save.village.built[P.id] = true;
  save.coins += VC.projectKC; save.trust = clamp(save.trust + VC.projectTrust, 0, 100); villageVisual(P.id); persist(); refreshHUD(); renderMenu();
  toast(P.name + ' built! +' + VC.projectKC + ' KC, community trust +' + VC.projectTrust);
  if (!nextProject()) { closeOverlay('menu'); menuKind = null; if (npcs.noe) talkScene('noe', 'villageDone'); else runAction('chapter3Complete'); }
  else setTimeout(function () { focusMenu('[data-proj]:not([disabled])'); }, 30);
}
function giveToFund() { if (save.coins < VC.give) return; save.coins -= VC.give; save.village.fund += VC.give; save.village.given += VC.give; persist(); refreshHUD(); renderMenu(); toast('You gave ' + VC.give + ' KC to the village fund'); focusMenu('[data-proj="give"]'); }
/* ---- v1.8: golden shots for the village, and the ʻōlena (turmeric) the families grow to trade for them ---- */
var SH = (STORY && STORY.shots) || { price: 30, boostSecs: 300, boostGrow: 1.5, boostSale: 1.2, trade: 8, olena: { n: 4, rootsPer: 2, first: 45, regrow: 100 } };
function villageBoost() { return (save.village.boost || 0) > 0; }
function boostVillage() { save.village.boost = (save.village.boost || 0) + SH.boostSecs; farm3.workT = 3; }
function buyShots() {
  if (save.coins < SH.price || !save.village.planted) return;
  save.coins -= SH.price; boostVillage(); save.village.shotsBought = (save.village.shotsBought || 0) + 1;
  var first = !save.village.olenaOn; if (first) { save.village.olenaOn = true; addOlena(); }
  persist(); refreshHUD(); renderMenu(); toast(first ? (SH.first || 'Golden shots for the whole kauhale!') : 'Golden shots for the whole kauhale! The village works faster for ' + Math.round(SH.boostSecs / 60) + ' minutes'); focusMenu('[data-proj="shots"]');
}
function tradeOlena() {
  if ((save.village.olena || 0) < SH.trade) return;
  save.village.olena -= SH.trade; boostVillage(); save.village.trades = (save.village.trades || 0) + 1;
  persist(); refreshHUD(); renderMenu(); toast(SH.tradeLine || 'Golden shots for everyone!'); focusMenu('[data-proj="trade"]');
}
function addOlena() {   // ʻōlena: tall broad leaves; the golden rhizome shows at the base when it is ready to dig
  var F = PLACES.kauhaleFarm; if (!F || farm3.olena) return; farm3.olena = true;
  for (var i = 0; i < SH.olena.n; i++) {
    var q = at(F, -14 + i * 2.6, -10.5), g = new THREE.Group(), lm = mat(0x3f8a3a);
    for (var k = 0; k < 5; k++) { var lf = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 5), lm); lf.scale.set(0.22, 1, 0.08); lf.position.set(Math.cos(k * 1.26) * 0.25, 1, Math.sin(k * 1.26) * 0.25); lf.rotation.set(Math.sin(k * 1.26) * 0.3, k * 1.26, -Math.cos(k * 1.26) * 0.3); g.add(lf); }
    var rm = mat(0x9a7a3a), rt = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), rm); rt.scale.set(1.8, 0.7, 1); rt.position.set(0.25, 0.1, 0.2); g.add(rt);
    g.position.set(q.x, groundY(q.x, q.z), q.z); g.scale.set(1.4, 1.4, 1.4); g.visible = false; scene.add(g);
    farm3.crops.push({ kind: 'olena', label: 'ʻōlena', g: g, fm: rm, x: q.x, z: q.z, ripeCol: 0xe08a1e, rawCol: 0x9a7a3a, kc: 0, regrow: SH.olena.regrow, olena: true });
    if (save.village.crops.length < farm3.crops.length) save.village.crops.push(SH.olena.first);
  }
}
// What each project adds to the kauhale (right = +x, forward = toward the bay)
function villageVisual(id) {
  var p = PLACES.kauhale; if (!p || farm3.built[id]) return; farm3.built[id] = true;
  function hale(r, f, w, d, roofCol, labelText) {
    var q = at(p, r, f), g = new THREE.Group(), post = mat(0x6b4a2b);
    [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]].forEach(function (c) { var ps = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.2, 6), post); ps.position.set(c[0], 1.6, c[1]); g.add(ps); });
    var rf = new THREE.Mesh(roofGeo, mat(roofCol)); rf.scale.set(w + 1.4, 2, d + 1.4); rf.position.y = 4.2; g.add(rf);
    if (labelText) { var lb = label(labelText, 18); lb.position.y = 6.6; g.add(lb); }
    g.position.set(q.x, groundY(q.x, q.z), q.z); g.rotation.y = p.face; scene.add(g); return g;
  }
  if (id === 'kitchen') { var k = hale(-12, -9, 6, 5, 0xb89a5a, 'Community kitchen'); var st = box(1.6, 0.9, 1, 0x3d3a37); st.position.set(-1.6, 0.45, 0); k.add(st); var tb = box(3.4, 0.12, 1.2, 0x8a6a48); tb.position.set(1, 0.85, 0); k.add(tb); }
  else if (id === 'water') { [-1.8, 1.8].forEach(function (o) { var q = at(p, 12 + o, -9), t = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 3.2, 14), mat(0x3d6a8a)); t.position.set(q.x, groundY(q.x, q.z) + 1.6, q.z); scene.add(t); colliders.push({ x: q.x, z: q.z, face: 0, hw: 1.5, hd: 1.5, r: 1.8 }); }); }
  else if (id === 'homes') { for (var i = KH.homes; i < KH.homes + 4; i++) kauhaleHome(i); kauhaleResidents(true); }
  else if (id === 'lights') { [-14, -7, 0, 7, 14].forEach(function (r) { var q = at(p, r, -17); addLamp(q.x, q.z); }); }
  else if (id === 'school') { var sc = { x: at(p, 22, 11).x, z: at(p, 22, 11).z, face: p.face }; building(sc, 7, 3, 5, 0xf2e6d0, 0x3d5a3a, 0x5b4028, 'Hale Aʻo · learning hale', 24); }
  else if (id === 'hall') hale(-22, 11, 10, 7, 0xa08048, 'Gathering hale');
}
/* ============================== v1.7 KULEANA FEED & HARDWARE ============================== */
// Tools with lasting effects, feed for Mamacita's flock, and new starts for the kauhale farm (Chapter 3). Fictional store.
var STORE = (STORY && STORY.store) || { name: 'Feed & Hardware', sub: '', tools: [], starts: [], feed: null, guide: '' };
function hasTool(id) { return !!(save.tools && save.tools[id]); }
function carryMax() { return hasTool('barrow') ? 10 : 5; }
var fenceG = null;
function buildFences() {   // posts and a rail around each Puna restoration plot
  if (fenceG) return; fenceG = new THREE.Group(); var post = mat(0x6b4a2b), rail = mat(0x8a6a48);
  plots.forEach(function (p) {
    for (var i = 0; i < 8; i++) { var a = i / 8 * 6.283, x = p.x + Math.cos(a) * 3.2, z = p.z + Math.sin(a) * 3.2, ps = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.2, 5), post); ps.position.set(x, groundY(x, z) + 0.6, z); fenceG.add(ps); }
    var r = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.05, 4, 24), rail); r.rotation.x = Math.PI / 2; r.position.set(p.x, groundY(p.x, p.z) + 1, p.z); fenceG.add(r);
  });
  scene.add(fenceG);
}
var headLight = new THREE.PointLight(0xfff0d0, 0, 26, 1.5); scene.add(headLight);   // always in the scene, so shaders never recompile
function headlampTick() { var on = hasTool('headlamp') && dn.k < 0.5 && !cs; headLight.intensity = on ? 1.2 * (1 - dn.k) : 0; if (on) headLight.position.set(px, groundY(px, pz) + hOff + 3.2, pz); }
// Farm starts: three plants each, beside the papaya and pineapple
var START_SLOTS = { maia: [7, -1], ulu: [7, 1], kalo: [-7, -1], uala: [-7, 1], lilikoi: [10.5, -1], kope: [10.5, 1] };
function addStartCrops(S) {
  var F = PLACES.kauhaleFarm; if (!F || farm3.started && farm3.started[S.id]) return; farm3.started = farm3.started || {}; farm3.started[S.id] = true;
  var slot = START_SLOTS[S.id] || [7, 1];
  for (var i = 0; i < 3; i++) {
    var q = at(F, slot[1] * (4 + i * 4.5), slot[0]), g = new THREE.Group(), fm, rawCol, ripeCol;
    if (S.id === 'maia') { var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 3, 7), mat(0x6f7a3a)); tr.position.y = 1.5; g.add(tr); for (var k = 0; k < 5; k++) { var lf = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 5), mat(0x4f9a3a)); lf.scale.set(1.9, 0.08, 0.45); lf.position.set(Math.cos(k * 1.26) * 1.2, 3.2, Math.sin(k * 1.26) * 1.2); lf.rotation.set(0, -k * 1.26, 0.45); g.add(lf); } fm = mat(0x7a9a3a); var bn = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 0.8, 7), fm); bn.position.set(0.35, 2.4, 0); g.add(bn); rawCol = 0x7a9a3a; ripeCol = 0xe8cc3a; }
    else if (S.id === 'ulu') { var t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3.2, 7), mat(0x7a6a50)); t2.position.y = 1.6; g.add(t2); var cw = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat(0x2f6b2a)); cw.scale.set(2.4, 1.8, 2.4); cw.position.y = 4; g.add(cw); fm = mat(0x8fbf4a); for (var u = 0; u < 4; u++) { var fr = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), fm); fr.position.set(Math.cos(u * 1.57) * 1.9, 3.2, Math.sin(u * 1.57) * 1.9); g.add(fr); } rawCol = 0x5f8f3a; ripeCol = 0xbfd04a; }
    else if (S.id === 'kalo') { var wt = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.08, 14), mat(0x4a5a5a)); wt.position.y = 0.04; g.add(wt); fm = mat(0x3f7a3a); for (var j = 0; j < 5; j++) { var st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.1, 4), mat(0x5a7a4a)); st.position.set(Math.cos(j * 1.26) * 0.3, 0.6, Math.sin(j * 1.26) * 0.3); g.add(st); var lv = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.06, 3), fm); lv.position.set(Math.cos(j * 1.26) * 0.45, 1.2, Math.sin(j * 1.26) * 0.45); lv.rotation.set(0.9, j * 1.26, 0); g.add(lv); } rawCol = 0x3f7a3a; ripeCol = 0x2f9a4a; }
    else if (S.id === 'uala') { var mo = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6, 0, 6.283, 0, 1.57), mat(0x6b4a2e)); mo.scale.set(1.2, 0.4, 1.2); g.add(mo); for (var v = 0; v < 6; v++) { var vl = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 4), mat(0x4f8a3a)); vl.scale.set(1, 0.3, 1); vl.position.set(Math.cos(v) * 0.8, 0.35, Math.sin(v) * 0.8); g.add(vl); } fm = mat(0x6b4a2e); var tb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), fm); tb.scale.set(1.6, 0.9, 1); tb.position.set(0.5, 0.25, 0.4); g.add(tb); rawCol = 0x6b4a2e; ripeCol = 0x8a3a6a; }
    else if (S.id === 'lilikoi') { [-0.9, 0.9].forEach(function (o) { var ps = box(0.1, 2, 0.1, 0x6b4a2b); ps.position.set(o, 1, 0); g.add(ps); }); var bar = box(2, 0.08, 0.08, 0x6b4a2b); bar.position.y = 2; g.add(bar); var vn = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 5), mat(0x3f8a3a)); vn.scale.set(1.1, 0.5, 0.35); vn.position.y = 1.9; g.add(vn); fm = mat(0x6a8a3a); for (var w = 0; w < 4; w++) { var lf2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), fm); lf2.position.set(-0.6 + w * 0.4, 1.55, 0.25); g.add(lf2); } rawCol = 0x6a8a3a; ripeCol = 0xe0c030; }
    else { var sh = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat(0x2f6b3a)); sh.scale.set(0.9, 1.2, 0.9); sh.position.y = 1.2; g.add(sh); fm = mat(0x6a9a3a); for (var c = 0; c < 8; c++) { var ch = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), fm); ch.position.set(Math.cos(c * 0.8) * 0.85, 0.8 + (c % 3) * 0.35, Math.sin(c * 0.8) * 0.85); g.add(ch); } rawCol = 0x6a9a3a; ripeCol = 0xb3262b; }
    g.position.set(q.x, groundY(q.x, q.z), q.z); g.scale.set(1.3, 1.3, 1.3); g.visible = false; scene.add(g);
    farm3.crops.push({ kind: S.id, label: S.name.split(' (')[0], g: g, fm: fm, x: q.x, z: q.z, ripeCol: ripeCol, rawCol: rawCol, kc: S.kc, regrow: S.regrow });
    if (save && save.village && save.village.crops.length < farm3.crops.length) save.village.crops.push(Math.round(S.regrow * 0.5));
  }
}
function buyTool(T) {
  if (hasTool(T.id) || save.coins < T.price) return;
  save.coins -= T.price; save.tools[T.id] = true; if (T.id === 'fence') buildFences();
  persist(); refreshHUD(); renderMenu(); toast(T.name + ': ' + T.desc); focusMenu('[data-store="' + T.id + '"]');
}
function buyFeed() {
  var F = STORE.feed; if (!F || save.coins < F.price) return;
  save.coins -= F.price; save.coop.rainbow = (save.coop.rainbow || 0) + 1; persist(); refreshHUD(); renderMenu(); toast('Mamacita thanks you for the feed: +1 rainbow egg'); focusMenu('[data-store="scratch"]');
}
function buyStart(S) {
  if (!save.village.planted || save.village.starts[S.id] || save.coins < S.price) return;
  save.coins -= S.price; save.village.starts[S.id] = true; addStartCrops(S); persist(); refreshHUD(); renderMenu();
  toast(S.name + ' planted at the kauhale farm. ' + S.zone); focusMenu('[data-store="' + S.id + '"]');
}
function renderStore(list) {
  $('menu-layer').textContent = 'Feed & Hardware'; $('menu-h').textContent = STORE.name; $('menu-sub').textContent = STORE.sub || '';
  $('menu-foot').textContent = 'You have ' + save.coins + ' KC. ' + (STORE.guide || '');
  STORE.tools.forEach(function (T) { var own = hasTool(T.id); list.appendChild(menuRow(T.name + (own ? '' : ' · ' + T.price + ' KC'), T.desc, own ? 'Yours' : '', own ? 'Yours' : 'Buy', own || save.coins < T.price, function () { buyTool(T); }, 'data-store', T.id)); });
  if (STORE.feed) { var F = STORE.feed; list.appendChild(menuRow(F.name + ' · ' + F.price + ' KC', F.desc, 'Rainbow eggs: ' + (save.coop.rainbow || 0), 'Buy', save.coins < F.price, buyFeed, 'data-store', F.id)); }
  v25StoreRows(list);   // v2.5 fingerlings
  STORE.starts.forEach(function (S) { var own = !!save.village.starts[S.id], ok = save.village.planted; list.appendChild(menuRow(S.name + (own ? '' : ' · ' + S.price + ' KC'), 'Starts for the kauhale farm, 3 plants. Grows best: ' + S.zone, own ? 'Growing at the kauhale farm' : ok ? 'Sells for ' + S.kc + ' KC a harvest, per plant' : 'Plant the kauhale farm first (Chapter 3)', own ? 'Planted' : 'Buy', own || !ok || save.coins < S.price, function () { buyStart(S); }, 'data-store', S.id)); });
}

/* ============================== v1.7 COQUÍ: Coquí Patrol, frogs and their chorus at night ============================== */
var CQ = (STORY && STORY.coqui) || { repeat: 5, worldMax: 10 };
function openCoqui() {
  if (!window.CoquiPatrol) { toast('Coquí Patrol did not load'); return; }
  keys = {}; window.CoquiPatrol.open({ cfg: STORY && STORY.coqui, progress: save.coqui, onResult: coquiResult,
    onClose: function () { persist(); refreshHUD(); if (!save.notes.coqui) pendingNote = 'coqui'; } });
}
function coquiResult(id, r) {
  var N = ((CQ.nights) || []).filter(function (n) { return n.id === id; })[0] || {}, lines = [], kc = r.coins;
  save.coqui.caught += r.caught;
  if (r.won && !save.coqui.paid[id]) { save.coqui.paid[id] = true; kc += N.reward || 0; save.trust = clamp(save.trust + 3, 0, 100); lines.push('First clear: +' + (N.reward || 0) + ' KC, community trust +3.'); }
  else if (r.won) { kc += CQ.repeat || 5; lines.push('Night patrol: +' + (CQ.repeat || 5) + ' KC.'); }
  if (r.coins) lines.push('+' + r.coins + ' KC from the coins you grabbed.');
  save.coins += kc; persist(); refreshHUD(); lines.push('Coquí caught on patrol so far: ' + save.coqui.caught + '.'); return lines;
}
// Frogs in the open world: a few coquí near Iziah after dark in Puna and Hilo, each one calling. Catch them by hand.
var frogTex = (function () {
  var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d');
  x.fillStyle = '#8a6a48'; x.beginPath(); x.ellipse(32, 38, 16, 12, 0, 0, 6.283); x.fill();
  x.fillStyle = '#6b4a2b'; x.beginPath(); x.ellipse(17, 46, 7, 4, 0.5, 0, 6.283); x.fill(); x.beginPath(); x.ellipse(47, 46, 7, 4, -0.5, 0, 6.283); x.fill();
  x.fillStyle = '#ffd34d'; x.beginPath(); x.arc(25, 27, 5, 0, 6.283); x.arc(39, 27, 5, 0, 6.283); x.fill();
  x.fillStyle = '#111'; x.beginPath(); x.arc(25, 27, 2.4, 0, 6.283); x.arc(39, 27, 2.4, 0, 6.283); x.fill();
  return new THREE.CanvasTexture(c);
})();
var frogs = [], frogPaid = 0, chorusT = 0;
for (var fi = 0; fi < 6; fi++) { var fsp = new THREE.Sprite(new THREE.SpriteMaterial({ map: frogTex, transparent: true, depthWrite: false })); fsp.scale.set(0.8, 0.8, 1); fsp.visible = false; scene.add(fsp); frogs.push({ s: fsp, on: false, x: 0, z: 0, area: '', wait: fi * 1.5, call: 0, ph: Math.random() * 3 }); }
var gAudio = null;
function gameAudio() { try { if (!gAudio) gAudio = new (window.AudioContext || window.webkitAudioContext)(); if (gAudio.state === 'suspended') gAudio.resume(); } catch (e) { gAudio = null; } return gAudio; }
['pointerdown', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function () { gameAudio(); }, { once: true }); });   // browsers start sound only after a tap or key
function frogChirp(vol) {   // "ko" then a rising "kee"
  var a = gAudio; if (!a || a.state !== 'running' || !save.sounds) return;
  function tn(f0, f1, t0, d) { var o = a.createOscillator(), gn = a.createGain(); o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + d); gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(gn); gn.connect(a.destination); o.start(t0); o.stop(t0 + d + 0.02); }
  var t = a.currentTime; tn(1150 + Math.random() * 120, 1100, t, 0.09); tn(1900 + Math.random() * 150, 2250, t + 0.13, 0.16);
}
function frogTick(dt, tt) {
  var A = areaAt(px), here = isNight() && (A.id === 'puna' || A.id === 'hilo') && !cs && !blocked();
  frogs.forEach(function (f) {
    if (!here || (f.on && (f.area !== A.id || dist(px, pz, f.x, f.z) > 45))) { f.on = false; f.s.visible = false; if (!here) return; }
    if (!f.on) { f.wait -= dt; if (f.wait > 0) return; for (var i = 0; i < 12; i++) { var a = Math.random() * 6.283, r = 8 + Math.random() * 16, x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r; if (areaAt(x) === A && walkable(x, z) && groundY(x, z) > 1.5) { f.x = x; f.z = z; f.area = A.id; f.on = true; f.ph = Math.random() * 2; break; } } if (!f.on) { f.wait = 2; return; } }
    f.ph -= dt; if (f.ph <= 0) { f.ph = 1 + Math.random() * 2; f.call = 0.4; var d = dist(px, pz, f.x, f.z); frogChirp(Math.max(0.006, 0.06 * (1 - d / 45))); }
    f.call = Math.max(0, f.call - dt); var k = 1 + (f.call > 0 ? 0.25 : 0);
    f.s.visible = true; f.s.position.set(f.x, groundY(f.x, f.z) + 0.45, f.z); f.s.scale.set(0.8 * k, 0.8, 1);
  });
  if (here) { chorusT -= dt; if (chorusT <= 0) { chorusT = 0.3 + Math.random() * 0.7; frogChirp(0.006 + Math.random() * 0.012); } }   // the distant chorus
}
function catchFrog(f) {
  if (!f.on) return; f.on = false; f.s.visible = false; f.wait = 12 + Math.random() * 10; save.coqui.world++;
  var paid = frogPaid < (CQ.worldMax || 10); if (paid) { frogPaid++; save.coins += 1; }
  toast('Coquí caught' + (paid ? ': +1 KC' : '') + ' · ' + save.coqui.world + ' so far'); roomDid('coqui'); roosterEvent('coqui'); if (!save.notes.coqui) pendingNote = 'coqui';
  persist(); refreshHUD();
}

/* ============================== v1.9 JUICE: the sapling pull, particles, camera kick ============================== */
// Holding Act on an albizia sapling: Iziah squats and strains, the sapling shakes and stretches. When it gives, the roots snap:
// the sapling yanks up with its roots showing and topples, dirt and leaves burst out, and the camera kicks a little.
var juice = { parts: [], pops: [], shake: 0 };
(function () {
  function tex(draw) { var c = document.createElement('canvas'); c.width = c.height = 32; draw(c.getContext('2d')); return new THREE.CanvasTexture(c); }
  var dirt = new THREE.SpriteMaterial({ map: tex(function (g) { g.fillStyle = '#5a3d22'; g.beginPath(); g.arc(16, 16, 12, 0, 6.283); g.fill(); g.fillStyle = '#7a5530'; g.beginPath(); g.arc(12, 12, 5, 0, 6.283); g.fill(); }), transparent: true, depthWrite: false });
  var leaf = new THREE.SpriteMaterial({ map: tex(function (g) { g.fillStyle = '#9ccb52'; g.beginPath(); g.ellipse(16, 16, 13, 6, 0.6, 0, 6.283); g.fill(); g.strokeStyle = '#5f8f2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(5, 24); g.lineTo(27, 8); g.stroke(); }), transparent: true, depthWrite: false });
  for (var i = 0; i < 70; i++) { var sp = new THREE.Sprite(i % 3 ? dirt : leaf); sp.visible = false; scene.add(sp); juice.parts.push({ s: sp, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sz: 0.2, leaf: !(i % 3) }); }
})();
function burst(x, y, z, n) {
  var k = 0;
  for (var i = 0; i < juice.parts.length && k < n; i++) {
    var p = juice.parts[i]; if (p.life > 0) continue; k++;
    var a = Math.random() * 6.283, sp = 2 + Math.random() * 4;
    p.x = x; p.y = y + 0.2; p.z = z; p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = 4 + Math.random() * 5; p.life = 0.9 + Math.random() * 0.6; p.sz = p.leaf ? 0.35 + Math.random() * 0.25 : 0.18 + Math.random() * 0.22;
  }
}
function snapSound() {
  var a = gAudio; if (!a || a.state !== 'running') return;
  var t = a.currentTime, n = a.sampleRate * 0.12, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);   // the crack of roots letting go
  var src = a.createBufferSource(), gn = a.createGain(); src.buffer = buf; gn.gain.value = 0.25; src.connect(gn); gn.connect(a.destination); src.start(t);
  var o = a.createOscillator(), g2 = a.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.25); g2.gain.setValueAtTime(0.3, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g2); g2.connect(a.destination); o.start(t); o.stop(t + 0.32);
}
var rootM = null;
function popSapling(o) { buzz(25);   // the root-snap moment: roots appear, the sapling yanks up and topples, then it is gone
  var g = o.mesh; if (!rootM) rootM = mat(0xc9b28a);
  var roots = new THREE.Group(); for (var i = 0; i < 6; i++) { var r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.9, 4), rootM); r.position.set(Math.cos(i) * 0.15, -0.35, Math.sin(i) * 0.15); r.rotation.set(Math.sin(i * 1.7) * 0.6, 0, Math.cos(i * 1.3) * 0.6); roots.add(r); } g.add(roots);
  juice.pops.push({ g: g, t: 0, y0: g.position.y, roots: roots, dir: Math.atan2(o.x - px, o.z - pz) });
  burst(o.x, groundY(o.x, o.z), o.z, 34); juice.shake = 0.3; snapSound();
}
function fxTick(dt, holdK) {
  juice.parts.forEach(function (p) {
    if (p.life <= 0) { p.s.visible = false; return; }
    p.life -= dt; p.vy -= 14 * dt; if (p.leaf) { p.vx *= 0.97; p.vz *= 0.97; p.vy = Math.max(p.vy, -2.2); }   // leaves flutter down
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; var gy = groundY(p.x, p.z); if (p.y < gy) { p.y = gy; p.vx *= 0.5; p.vz *= 0.5; p.vy = 0; }
    p.s.visible = true; p.s.position.set(p.x, p.y, p.z); var s0 = p.sz * Math.min(1, p.life * 2); p.s.scale.set(s0, s0, 1);
  });
  juice.pops = juice.pops.filter(function (q) {
    q.t += dt; var g = q.g, k = Math.min(1, q.t / 0.55);
    g.position.y = q.y0 + Math.sin(Math.min(q.t / 0.3, 1) * Math.PI * 0.5) * 1.1;   // yanked up out of the ground
    g.rotation.x = 0; g.rotation.z = -k * 1.35;                                       // and topples over
    if (q.t > 0.9) { g.visible = false; g.remove(q.roots); g.position.y = q.y0; g.rotation.z = 0; return false; }
    return true;
  });
  juice.shake = Math.max(0, juice.shake - dt);
}
function sapStrain(o, k, tt) {   // while you hold: the sapling shakes and stretches before it gives
  var g = o.mesh; if (!g || !o.alive) return;
  g.rotation.x = Math.sin(tt * 31) * 0.05 * k; g.rotation.z = Math.cos(tt * 27) * 0.05 * k; g.scale.set(1, 1 + 0.12 * k, 1); g.position.y = groundY(o.x, o.z) + 0.18 * k;
}
function sapRelax(o) { var g = o.mesh; if (!g || !o.alive) return; g.rotation.x = 0; g.rotation.z = 0; g.scale.set(1, 1, 1); g.position.y = groundY(o.x, o.z); }

/* ---- v1.9: sun shafts through the canopy ---- */
// Soft, additive light beams that lean with the sun, placed beside trees near Iziah in the daytime. Cheap: 14 quads, no post-processing.
var shafts = [];
(function () {
  var c = document.createElement('canvas'); c.width = 32; c.height = 128; var g = c.getContext('2d');
  var gx = g.createLinearGradient(0, 0, 32, 0); gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.5, 'rgba(255,255,255,1)'); gx.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gx; g.fillRect(0, 0, 32, 128); g.globalCompositeOperation = 'destination-in';
  var gy = g.createLinearGradient(0, 0, 0, 128); gy.addColorStop(0, 'rgba(0,0,0,.9)'); gy.addColorStop(0.7, 'rgba(0,0,0,.35)'); gy.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gy; g.fillRect(0, 0, 32, 128);
  var tex = new THREE.CanvasTexture(c), geo = new THREE.PlaneGeometry(3.2, 18); geo.translate(0, -9, 0);   // hangs down from the canopy
  for (var i = 0; i < 14; i++) {
    var m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: 0xfff1c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.visible = false; m.rotation.order = 'YXZ'; scene.add(m); shafts.push({ m: m, tree: null, ox: 0, oz: 0, ph: Math.random() * 6 });
  }
})();
function shaftTick(tt) {
  var A = areaAt(px), on = dn.k > 0.55 && (A.id === 'puna' || A.id === 'hilo' || A.id === 'honokaa' || A.id === 'volcano') && FOREST_POS.length;
  var df = clamp((save.tod - DN.sunrise) / (DN.sunset - DN.sunrise), 0, 1), lean = (0.15 + 0.35 * (1 - Math.sin(df * Math.PI))) * (df < 0.5 ? 1 : -1);   // they lean with the sun: more when it is low
  shafts.forEach(function (S, i) {
    if (!on) { S.m.visible = false; S.tree = null; return; }
    if (!S.tree || S.tree.a !== A.id || dist(px, pz, S.tree.x, S.tree.z) > 85) {
      S.tree = null; for (var k = 0; k < 40; k++) { var T = FOREST_POS[(Math.random() * FOREST_POS.length) | 0], d = dist(px, pz, T.x, T.z); if (T.a === A.id && d > 12 && d < 70) { S.tree = T; S.ox = (Math.random() - 0.5) * 6; S.oz = (Math.random() - 0.5) * 6; break; } }
      if (!S.tree) { S.m.visible = false; return; }
    }
    var x = S.tree.x + S.ox, z = S.tree.z + S.oz, m = S.m; m.visible = true;
    m.position.set(x, S.tree.h + 9, z); m.rotation.set(0, Math.atan2(camera.position.x - x, camera.position.z - z), lean);
    m.material.opacity = (0.08 + 0.05 * Math.sin(tt * 0.6 + S.ph)) * dn.k * (1 - 0.5 * dn.tw);
    m.material.color.setRGB(1, 0.94 - 0.12 * dn.tw, 0.78 - 0.25 * dn.tw);   // warmer at golden hour
  });
}

/* ============================== v2.0 STEWARDSHIP CONSEQUENCES ============================== */
// The world answers the Stewardship Index (Puna): tier 1 ʻamakihi return; tier 2 lehua bloom and native plants turn up to find;
// tier 3 the forest is full of birds. People notice too: new lines for the kupuna, Faith, Master Mason, JAH Run and Mariell.
var SW = (STORY && STORY.steward) || { tiers: [], birds: [0, 3, 6, 10], toasts: [], finds: [], findKC: 3 };
function stewTierNow() {
  var ix = indicators(), t = 0; (SW.tiers || []).forEach(function (T, i) { if (ix.inv <= T.inv && ix.nat >= T.nat) t = i + 1; }); return t;
}
function stewTick() {   // tiers only go up (planting and clearing do not undo)
  var t = Math.max(save.stewTier | 0, stewTierNow());
  if (t > (save.stewTier | 0)) {
    save.stewTier = t; persist(); refreshHUD(); toast((SW.toasts && SW.toasts[t - 1]) || 'Puna is recovering');
    if (t === 1) { roosterSay(RT.birdsBack); if (!save.notes.birds) pendingNote = 'birds'; }
    applyStewardship();
  }
}
function applyStewardship() {
  var t = save.stewTier | 0;
  if (punaForest && punaForest.bloom) punaForest.bloom.count = Math.floor(punaForest.nb * Math.max(0, t - 1) / 2);   // lehua from tier 2
  findSpots.forEach(function (f) { f.g.visible = t >= 2 && !save.finds[f.id]; });
}
function stewLine(id) {   // a new line when the tier has gone up since you last talked
  var L = STORY && STORY.lines[id], t = save.stewTier | 0;
  if (!L || !L.steward || !t || (save.stewHeard[id] | 0) >= t) return null;
  return L.steward[Math.min(t, L.steward.length) - 1];
}
// Native plant finds (tier 2+): six spots in Puna with a soft sparkle; hold F to look closely
var findSpots = [];
(function () {
  var r = mulberry32(77), cols = { ilima: 0xf0a030, naupaka: 0xf6efdc, hapuu: 0x3f8a3a, maile: 0x2f6b3a, ohia: 0xd2232a, palapalai: 0x5fa04a };
  var spark = new THREE.SpriteMaterial({ map: glowTex(255, 236, 170), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 });
  (SW.finds || []).forEach(function (F, i) {
    var p = null; for (var k = 0; k < 500 && !p; k++) { var x = (r() - 0.5) * 880, z = (r() - 0.5) * 880, h = punaH(x, z); if (areaAt(x) === AREAS.puna && h > 2.5 && h < 45 && !punaLava(x, z) && walkable(x, z) && !nearPlace(x, z, 18) && nearRoad(x, z, 30) && !nearRoad(x, z, 5) && findSpots.every(function (o) { return dist(x, z, o.x, o.z) > 60; })) p = { x: x, z: z }; }
    if (!p) return;
    var g = new THREE.Group(), leaf = mat(0x3f8a3a), fl = mat(cols[F.id] || 0xf0a030);
    if (F.id === 'hapuu' || F.id === 'palapalai') { for (var j = 0; j < 7; j++) { var fr = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), j % 2 ? fl : leaf); fr.scale.set(0.18, 0.08, 0.9); fr.position.set(Math.cos(j * 0.9) * 0.5, 0.7, Math.sin(j * 0.9) * 0.5); fr.rotation.set(0.5, -j * 0.9, 0); g.add(fr); } }
    else { var bu = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), leaf); bu.scale.set(1, 0.7, 1); bu.position.y = 0.45; g.add(bu); for (var q = 0; q < 6; q++) { var f0 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), fl); f0.position.set(Math.cos(q) * 0.45, 0.75, Math.sin(q) * 0.45); g.add(f0); } }
    var sp = new THREE.Sprite(spark); sp.scale.set(1.6, 1.6, 1); sp.position.y = 1.4; g.add(sp);
    g.position.set(p.x, groundY(p.x, p.z), p.z); g.scale.set(1.4, 1.4, 1.4); g.visible = false; scene.add(g);
    findSpots.push({ id: F.id, def: F, x: p.x, z: p.z, g: g, spark: sp });
  });
})();
function lookFind(f) {
  if (save.finds[f.id]) return; save.finds[f.id] = true; save.coins += SW.findKC || 3; f.g.visible = false; persist(); refreshHUD();
  var n = Object.keys(save.finds).length; toast(f.def.name + ': ' + f.def.text + ' (+' + (SW.findKC || 3) + ' KC · ' + n + '/' + findSpots.length + ' found)');
}
// Birds you can see: small honeycreepers that flit between perches near Iziah in the daytime and scatter if you get close.
// Puna: Hawaiʻi ʻamakihi, more as the tier rises. Up at the volcano: ʻapapane and ʻamakihi. Hilo and Honokaʻa: a few ʻamakihi.
var birds = [];
(function () {
  function birdTex(body, wing) { var c = document.createElement('canvas'); c.width = c.height = 32; var g = c.getContext('2d'); g.fillStyle = body; g.beginPath(); g.ellipse(16, 18, 9, 6, -0.2, 0, 6.283); g.fill(); g.beginPath(); g.arc(23, 13, 4.5, 0, 6.283); g.fill(); g.fillStyle = wing; g.beginPath(); g.ellipse(13, 17, 6, 3.5, -0.4, 0, 6.283); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(27, 13); g.quadraticCurveTo(31, 14, 30, 17); g.stroke(); g.fillStyle = '#111'; g.fillRect(23, 11, 2, 2); return new THREE.CanvasTexture(c); }
  var amakihi = new THREE.SpriteMaterial({ map: birdTex('#b9c43a', '#7d8a2a'), transparent: true, depthWrite: false }), apapane = new THREE.SpriteMaterial({ map: birdTex('#c8202a', '#1a1a1a'), transparent: true, depthWrite: false });
  for (var i = 0; i < 12; i++) { var s0 = new THREE.Sprite(i % 3 === 2 ? apapane : amakihi); s0.scale.set(0.7, 0.7, 1); s0.visible = false; scene.add(s0); birds.push({ s: s0, red: i % 3 === 2, on: false, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0, tx: 0, ty: 0, tz: 0, t: 0, dur: 0, wait: Math.random() * 3, sing: Math.random() * 6 }); }
})();
function birdCount(A) { if (dn.k < 0.4) return 0; if (A.id === 'puna') return SW.birds[save.stewTier | 0] || 0; if (A.id === 'volcano') return 7; if (A.id === 'hilo' || A.id === 'honokaa') return 2; return 0; }
function birdPerch(A) { for (var i = 0; i < 10; i++) { var a = Math.random() * 6.283, r = 10 + Math.random() * 26, x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r; if (areaAt(x) === A) return { x: x, y: Math.max(groundY(x, z), 0) + 3 + Math.random() * 5, z: z }; } return null; }
function birdTick(dt, tt) {
  var A = areaAt(px), n = cs ? 0 : birdCount(A), singers = 0, used = 0;
  birds.forEach(function (b, i) {
    var want = used < n && (A.id === 'volcano' || !b.red); if (want) used++;   // red ʻapapane only up at the volcano
    if (!want) { b.on = false; b.s.visible = false; return; }
    if (!b.on) { var p = birdPerch(A); if (!p) return; b.on = true; b.x = b.tx = p.x; b.y = b.ty = p.y; b.z = b.tz = p.z; b.t = b.dur = 0; b.wait = 1 + Math.random() * 3; }
    var near = dist(px, pz, b.x, b.z) < 5, far = dist(px, pz, b.x, b.z) > 50;
    if (b.t < b.dur) { b.t += dt; var k = Math.min(1, b.t / b.dur); b.x = b.fx + (b.tx - b.fx) * k; b.z = b.fz + (b.tz - b.fz) * k; b.y = b.fy + (b.ty - b.fy) * k + Math.sin(k * Math.PI) * 2.5; }
    else { b.wait -= dt; if (b.wait <= 0 || near || far) { var q = birdPerch(A); if (q) { b.fx = b.x; b.fy = b.y; b.fz = b.z; b.tx = q.x; b.ty = q.y; b.tz = q.z; b.t = 0; b.dur = 0.8 + dist(b.x, b.z, q.x, q.z) / 14; } b.wait = 2 + Math.random() * 4; } }
    var flying = b.t < b.dur, flap = flying ? 0.75 + Math.abs(Math.sin(tt * 30 + i)) * 0.35 : 1;
    b.s.visible = true; b.s.position.set(b.x, b.y + (flying ? 0 : Math.abs(Math.sin(tt * 4 + i)) * 0.05), b.z); b.s.scale.set(0.7 * (b.tx < b.fx && flying ? -1 : 1), 0.7 * flap, 1);
    if (!flying) singers++;
  });
  ambience.birds = singers; ambience.red = A.id === 'volcano';
}

/* ---- v2.0 environmental audio: surf, wind in the canopy, rustling ferns, and bird song (made in the browser) ---- */
var ambience = { on: false, birds: 0, red: false, nodes: null, coast: 0, coastT: 0, songT: 2 };
function noiseBuf(a, secs) { var n = a.sampleRate * secs, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0), last = 0; for (var i = 0; i < n; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.5 + last * 3; } return b; }
function ambStart() {
  var a = gAudio; if (!a || a.state !== 'running' || ambience.nodes) return;
  var buf = noiseBuf(a, 3), master = a.createGain(); master.gain.value = 0.55; master.connect(a.destination);
  function layer(type, f, q) { var src = a.createBufferSource(); src.buffer = buf; src.loop = true; src.playbackRate.value = 0.8 + Math.random() * 0.4; var fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7; var g = a.createGain(); g.gain.value = 0; src.connect(fl); fl.connect(g); g.connect(master); src.start(); return { g: g, f: fl }; }
  ambience.nodes = { master: master, surf: layer('lowpass', 600), wind: layer('lowpass', 380), howl: layer('bandpass', 260, 7), fern: layer('bandpass', 3800, 1.2) };
  ambience.on = true;
}
function nearCoast() {   // how close the sea is (0 far, 1 on the beach), sampled around Iziah
  var A = areaAt(px), best = 0; for (var i = 0; i < 8; i++) { var a = i * 0.785; for (var r = 15; r <= 75; r += 30) { var x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r; if (areaAt(x) === A && A.h(x - A.ox, z) < 0.3) best = Math.max(best, 1 - r / 90); } } return best;
}
function birdSong(red) {   // ʻamakihi: a quick trill. ʻapapane: varied whistles and buzzy chirps.
  var a = gAudio; if (!a) return; var t = a.currentTime + 0.05, m = ambience.nodes.master;
  function note(f0, f1, t0, d, v, type) { var o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + d); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(g); g.connect(m); o.start(t0); o.stop(t0 + d + 0.02); }
  var v = 0.012 + Math.random() * 0.02;
  if (!red) { var base = 3600 + Math.random() * 900, n = 8 + (Math.random() * 6 | 0); for (var i = 0; i < n; i++) note(base - i * 40, base - i * 40 - 200, t + i * 0.055, 0.045, v); }
  else { for (var j = 0; j < 3 + (Math.random() * 3 | 0); j++) { var f = 1800 + Math.random() * 1800; note(f, f * (Math.random() < 0.5 ? 1.3 : 0.7), t + j * 0.16, 0.12, v, j % 2 ? 'sine' : 'triangle'); } }
}
function ambTick(dt) {
  if (!ambience.nodes) { if (gAudio && gAudio.state === 'running') ambStart(); return; }
  var N = ambience.nodes, a = gAudio, t = a.currentTime, on = save.sounds && !blocked() && !hd.on, A = areaAt(px), k = dn.k;
  ambience.coastT -= dt; if (ambience.coastT <= 0) { ambience.coastT = 1; ambience.coast = nearCoast(); }
  var forest = A.id === 'puna' || A.id === 'hilo' || A.id === 'honokaa' || A.id === 'volcano' ? 1 : A.id === 'kalae' ? 1.6 : 0, swell = 0.55 + 0.45 * Math.sin(t * 0.8) * Math.sin(t * 0.13 + 1);
  function set(n, v) { n.g.gain.setTargetAtTime(on ? v : 0, t, 0.4); }
  set(N.surf, 0.22 * ambience.coast * swell);
  var gust = 0.6 + 0.4 * Math.sin(t * 0.21) * Math.sin(t * 0.07 + 2);
  set(N.wind, 0.10 * forest * gust); set(N.howl, (A.id === 'kalae' ? 0.06 : A.id === 'puna' || A.id === 'volcano' ? 0.035 : 0.015) * forest * gust * gust);
  set(N.fern, 0.025 * forest * (0.4 + 0.6 * gust) * (1 - ambience.coast * 0.6));
  ambience.songT -= dt;
  if (on && ambience.songT <= 0) { ambience.songT = ambience.birds ? 1.2 + Math.random() * 5 / ambience.birds : 3; if (ambience.birds && k > 0.4) birdSong(ambience.red && Math.random() < 0.6); }
}

/* ============================== v2.0 YOUNG ALBIZIA: koʻi and ʻōʻō ============================== */
// Trees too big to pull, too small for Master Mason. Chop with the koʻi when the marker is in the gold zone (three hits, the zone
// shrinks each time), then lever the roots with the ʻōʻō: hold to build pressure and let go in the green.
var YG = (STORY && STORY.young) || { n: 8, zone: [0.17, 0.13, 0.1], speed: 2.6, misses: 4, lever: [0.68, 0.9], leverSecs: 1.6, slips: 3, kc: 12, lumber: 2, trust: 1 };
(function () {
  var barkM = mat(0xd9d3c3), leafM = windify(mat(0x95c64e), 0.18), sph = new THREE.SphereGeometry(1, 10, 7), r = mulberry32(2024);
  for (var i = 0; i < YG.n; i++) {
    var p = null; for (var k = 0; k < 400 && !p; k++) { var x = (r() - 0.5) * 900, z = (r() - 0.5) * 900, h = punaH(x, z); if (areaAt(x) === AREAS.puna && h > 4 && h < 50 && !punaLava(x, z) && !nearPlace(x, z, 22) && walkable(x, z) && farFromHub(x, z, 40) && invasives.concat(youngTrees).every(function (o) { return dist(x, z, o.x, o.z) > 25; })) p = { x: x, z: z }; }
    if (!p) continue;
    var g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z), p.z); g.rotation.y = i * 2.3;
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 5.4, 7), barkM); tr.position.y = 2.7; g.add(tr);
    var c1 = new THREE.Mesh(sph, leafM); c1.scale.set(3.2, 0.6, 3.2); c1.position.y = 5.8; g.add(c1);
    var c2 = new THREE.Mesh(sph, leafM); c2.scale.set(2, 0.5, 2); c2.position.set(1.2, 5.1, -0.8); g.add(c2);
    scene.add(g); var col = { x: p.x, z: p.z, face: 0, hw: 0.5, hd: 0.5, r: 0.8 }; colliders.push(col);
    youngTrees.push({ id: 'yt' + i, x: p.x, z: p.z, mesh: g, alive: true, col: col, notch: 0 });
  }
})();
var chop = { on: false, tree: null, phase: 'chop', t: 0, hits: 0, miss: 0, press: 0, slips: 0, held: false, cd: 0 };
function hasChopTools() { return hasTool('koi') && hasTool('oo'); }
function startChop(o) {
  if (chop.on || !hasChopTools() || !o.alive) return;
  chop.on = true; chop.tree = o; chop.phase = 'chop'; chop.t = 0; chop.hits = 0; chop.miss = 0; chop.press = 0; chop.slips = 0; chop.held = false;
  heading = Math.atan2(o.x - px, o.z - pz); placePlayer(); keys = {}; touch.act = false; prog = 0; holdObj = null;
  document.body.classList.add('chopping'); $('chop-ui').hidden = false; renderChop('Chop with the koʻi: tap when the marker is in the gold');
  try { $('cu-btn').focus({ preventScroll: true }); } catch (e) {}
}
function chopZone() { return YG.zone[Math.min(chop.hits, YG.zone.length - 1)]; }
function chopMarker() { return (Math.sin(chop.t * YG.speed * (1 + chop.hits * 0.18)) + 1) / 2; }
function renderChop(msg) {
  var z = chopZone(); $('cu-zone').style.left = ((0.5 - z) * 100) + '%'; $('cu-zone').style.width = (z * 200) + '%';
  $('cu-title').textContent = chop.phase === 'chop' ? 'Koʻi · chop ' + (chop.hits + 1) + ' of 3' : 'ʻŌʻō · lever the roots';
  $('cu-btn').textContent = chop.phase === 'chop' ? 'Chop' : (chop.held ? 'Let go!' : 'Hold to lever');
  $('cu-bar').classList.toggle('lever', chop.phase === 'lever');
  if (msg != null) $('cu-msg').textContent = msg;
}
function chopPress() {
  if (!chop.on || chop.cd > 0) return;
  if (chop.phase === 'chop') {
    var m = chopMarker(), z = chopZone(), o = chop.tree; chop.cd = 0.25; chopSwing = 0.35;
    if (Math.abs(m - 0.5) <= z) {
      chop.hits++; o.notch = chop.hits; burst(o.x, groundY(o.x, o.z) + 0.9, o.z, 10); juice.shake = 0.12; thunk(true);
      o.mesh.rotation.z = 0.06 * chop.hits;
      if (chop.hits >= 3) { chop.phase = 'lever'; chop.press = 0; renderChop('The trunk is cut. Now the ʻōʻō: hold, and let go in the green.'); }
      else renderChop(['Clean hit!', 'Deep cut!'][chop.hits - 1] || 'Hit!');
    } else {
      chop.miss++; thunk(false); renderChop('Glanced off! (' + (YG.misses - chop.miss) + ' tries left)');
      if (chop.miss >= YG.misses) endChop(false, 'Your arms are tired. Rest a moment and try again.');
    }
  } else if (!chop.held) { chop.held = true; chop.press = 0; renderChop(''); }
}
function chopRelease() {
  if (!chop.on || chop.phase !== 'lever' || !chop.held) return;
  chop.held = false; var p = chop.press;
  if (p >= YG.lever[0] && p <= YG.lever[1]) endChop(true);
  else if (p < YG.lever[0]) renderChop('Not enough leverage. Hold a little longer.');
  else { chop.slips++; chop.press = 0; thunk(false); renderChop('Too much! The ʻōʻō slipped (' + (YG.slips - chop.slips) + ' tries left)'); if (chop.slips >= YG.slips) endChop(false, 'The roots held this time. Try again.'); }
}
function chopTick(dt) {
  if (!chop.on) return;
  chop.t += dt; chop.cd = Math.max(0, chop.cd - dt);
  var o = chop.tree, m;
  if (chop.phase === 'chop') { m = chopMarker(); $('cu-mark').style.left = (m * 100) + '%'; }
  else {
    if (chop.held) {
      chop.press += dt / YG.leverSecs; o.mesh.rotation.z = 0.18 + chop.press * 0.12 + Math.sin(chop.t * 40) * 0.02;
      if (chop.press > 1.02) { chop.held = false; chop.slips++; chop.press = 0; thunk(false); renderChop('The ʻōʻō slipped! (' + (YG.slips - chop.slips) + ' tries left)'); if (chop.slips >= YG.slips) return endChop(false, 'The roots held this time. Try again.'); }
    } else chop.press = Math.max(0, chop.press - dt * 0.8);
    $('cu-mark').style.left = (Math.min(1, chop.press) * 100) + '%'; $('cu-zone').style.left = (YG.lever[0] * 100) + '%'; $('cu-zone').style.width = ((YG.lever[1] - YG.lever[0]) * 100) + '%';
    $('cu-btn').textContent = chop.held ? 'Let go!' : 'Hold to lever';
  }
}
function endChop(won, msg) {
  var o = chop.tree; chop.on = false; document.body.classList.remove('chopping'); $('chop-ui').hidden = true; if (!o) return;
  if (!won) { o.mesh.rotation.z = 0; o.notch = 0; toast(msg || 'Try again'); return; }
  o.mesh.rotation.z = 0; o.alive = false; o.col.hw = o.col.hd = 0; popSapling(o); burst(o.x, groundY(o.x, o.z), o.z, 30); juice.shake = 0.45;
  save.young.push(o.id); save.coins += YG.kc; save.lumber += YG.lumber; save.trust = clamp(save.trust + YG.trust, 0, 100); persist(); refreshHUD();
  toast('Young albizia cleared! +' + YG.kc + ' KC, +' + YG.lumber + ' lumber, community trust +' + YG.trust);
  if (youngTrees.every(function (y) { return !y.alive; })) setTimeout(function () { toast('Every young albizia in Puna is down. The canopy is opening for natives.'); }, 1400);
}
var chopSwing = 0;
function thunk(hit) { buzz(hit ? 15 : 40);   // the adze biting wood (or glancing off)
  var a = gAudio; if (!a || a.state !== 'running' || !save.sounds) return; var t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = hit ? 'triangle' : 'square'; o.frequency.setValueAtTime(hit ? 180 : 600, t); o.frequency.exponentialRampToValueAtTime(hit ? 70 : 300, t + 0.12);
  g.gain.setValueAtTime(hit ? 0.35 : 0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.17);
}
(function () {
  var b = $('cu-btn');
  b.addEventListener('pointerdown', function (e) { e.preventDefault(); chopPress(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { b.addEventListener(ev, function () { chopRelease(); }); });
  $('cu-stop').addEventListener('click', function () { endChop(false, 'You stepped back from the tree.'); });
})();

