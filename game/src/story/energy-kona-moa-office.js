/* ============================== v3.0 ENERGY AND TIME: ʻAI AND THE HOMESTEAD OPERATIONS ============================== */
// ʻAi: Iziah gets hungry (pōloli) with time and work, from the start of the game. Food: niu from the Kaimū palms (free, one a palm a
// game day), the KaRas and Golden Shot menus, and laulau plates (KaRas, or cooked at a homestead). Kid-friendly on purpose: hunger
// only slows you down (no running when pōloli, slower hands; at 0 a slower walk). Nothing worse, ever.
// The homesteads run on energy (each digester's biogas) and time (game hours): three māla beds (kalo, ʻuala, maiʻa), an aquaponics
// tank and, in Chapter 6, the native nursery. At sunrise the keiki eat from the pantry and the rest sells at the market (the
// homestead fund, which pays the monorail share, and a cut for you). Classes at the Hale Kula teach the keiki to run it themselves.
var V30 = (STORY && STORY.v30) || { ai: {}, foods: [], crops: [], skills: [], lines: {}, aqua: {}, nursery: { hours: [12] } };
var AI = V30.ai || {}, A30 = V30.aqua || {}, N30 = V30.nursery || { hours: [12], max: 6 }, HS = [], aiT = 0, v30T = 0, aiKey = '';
function aiMax() { return AI.max || 100; }
function aiNorm() {
  var a = save.ai; if (!a || typeof a !== 'object') a = save.ai = {};
  a.v = typeof a.v === 'number' && isFinite(a.v) ? clamp(a.v, 0, aiMax()) : (AI.start || 70); a.hint = a.hint | 0; a.eaten = a.eaten | 0; a.niu = a.niu | 0;
  a.day = a.day == null ? -1 : a.day | 0; a.lowDay = a.lowDay == null ? -1 : a.lowDay | 0; if (!Array.isArray(a.picked)) a.picked = []; if (!a.fruit || typeof a.fruit !== 'object') a.fruit = {};
}
function v30Norm() {
  var v = save.v30; if (!v || typeof v !== 'object') v = save.v30 = {}; ['h', 'n', 'learned'].forEach(function (k) { if (!v[k] || typeof v[k] !== 'object') v[k] = {}; });
  KH6.forEach(function (K) {
    var id = K.C.id, h = v.h[id]; if (!h || typeof h !== 'object') h = v.h[id] = {};
    h.open = !!h.open; h.fund = +h.fund || 0; h.sold = h.sold | 0; h.shortDay = h.shortDay == null ? -1 : h.shortDay | 0; h.mealDay = h.mealDay == null ? -1 : h.mealDay | 0;
    if (!h.p || typeof h.p !== 'object') h.p = {}; ['kalo', 'uala', 'maia', 'fish', 'greens', 'pork'].forEach(function (k) { h.p[k] = Math.max(0, h.p[k] | 0); });
    if (!Array.isArray(h.beds)) h.beds = []; for (var i = 0; i < 3; i++) { var b = h.beds[i]; if (!b || typeof b !== 'object') b = h.beds[i] = {}; b.on = !!b.on; b.t = +b.t || 0; }
    if (!h.aq || typeof h.aq !== 'object') h.aq = {}; h.aq.on = !!h.aq.on; h.aq.off = !!h.aq.off; h.aq.t = +h.aq.t || 0; h.aq.g = +h.aq.g || 0;
    if (!h.sk || typeof h.sk !== 'object') h.sk = {}; (V30.skills || []).forEach(function (S) { h.sk[S.id] = clamp(h.sk[S.id] | 0, 0, 3); });
  });
  (V9.regions || []).forEach(function (r) { var n = v.n[r.id]; if (!n || typeof n !== 'object') n = v.n[r.id] = { s: N30.start == null ? 2 : N30.start, t: 0 }; n.s = Math.max(0, n.s | 0); n.t = +n.t || 0; });
}
aiNorm(); v30Norm();
if (save.v30.cr && save.v30.cr[0] && (save.v30.cr[1] | 0) > 0 && regionOf(save.v30.cr[0])) { carryKind = save.v30.cr[0]; carry = save.v30.cr[1] | 0; }   // Chapter 6 seedlings in your hands survive a reload
function lc(t) { return String(t || '').toLowerCase(); }

/* ---- ʻAi: your food ---- */
function aiOn() { return !!(save.story && ((save.story.seen && save.story.seen.roosterJoin) || (save.story.step | 0) >= 2)); }
function aiAdd(n) { save.ai.v = clamp(save.ai.v + n, 0, aiMax()); }
function aiLow() { return aiOn() && save.ai.v < (AI.low || 25); }
function aiCanRun() { return !aiLow(); }
function aiWalk() { return aiOn() && save.ai.v <= 0 ? 0.8 : 1; }
function aiWork() { return !aiOn() ? 1 : save.ai.v <= 0 ? 0.65 : aiLow() ? 0.8 : 1; }
function aiWord() { var v = save.ai.v; return v <= 0 ? 'very pōloli' : v < (AI.low || 25) ? 'pōloli' : v >= (AI.full || 75) ? 'māʻona' : ''; }
function foodOf(it) { return it ? ((it.food | 0) || (it.effect && it.effect.type === 'food' ? it.effect.amount | 0 : 0)) : 0; }
function foodItem(id) { return (V30.foods || []).filter(function (q) { return q.id === id; })[0] || null; }
function foodInBag() { var n = 0; Object.keys(save.bag).forEach(function (id) { var it = findItem(id); if (it && foodOf(it) > 0) n += save.bag[id] | 0; }); return n; }
function renderAi() {
  var row = $('ai'); if (!row) return; var on = aiOn(), v = Math.round(save.ai.v), n = on ? foodInBag() : 0, w = aiWord(), key = on + ':' + v + ':' + n + ':' + w;
  if (key === aiKey) return; aiKey = key; row.hidden = !on; if (!on) return;
  $('ai-n').textContent = v + (w ? ' · ' + w : ''); $('b-ai').style.width = v + '%'; row.classList.toggle('bad', v < (AI.low || 25));
  var b = $('btn-eat'); b.disabled = !n; b.textContent = 'Eat' + (n ? ' (' + n + ')' : '');
  b.setAttribute('aria-label', n ? 'Eat something from your Bag (E). You have ' + n + ' food item' + (n === 1 ? '' : 's') + '. ʻAi ' + v + ' of ' + aiMax() + '.' : 'Nothing to eat in your Bag. ʻAi ' + v + ' of ' + aiMax() + '.');
}
function eatBest() {
  if (!aiOn()) return; var gap = aiMax() - save.ai.v;
  var ids = Object.keys(save.bag).filter(function (id) { var it = findItem(id); return it && save.bag[id] > 0 && foodOf(it) > 0; });
  if (!ids.length) { toast('Nothing to eat in your Bag: pick a niu from the Kaimū palms, or try KaRas Freshly Baked'); return; }
  if (gap < 3) { toast('Māʻona: you are full!'); return; }
  ids.sort(function (a, b) { return foodOf(findItem(a)) - foodOf(findItem(b)); });
  var fit = ids.filter(function (id) { return foodOf(findItem(id)) <= gap; }); useItem(fit.length ? fit[fit.length - 1] : ids[0]);   // the biggest food that fits, else the smallest
}
function aiHour(h) { if (aiOn()) aiAdd(-(h > 3 ? (AI.sleep || 1) : (AI.perHour || 2)) * h); }   // a long jump of the clock is a rest: half the hunger
function aiTick(dt) {
  if (!aiOn()) return;
  if (!cs && !blocked()) {
    var running = !!(keys.ShiftLeft || keys.ShiftRight || touch.run || pad.run) && anim.speed > 0 && aiCanRun();
    var drain = (running ? (AI.run || 0.04) : 0) + (prog > 0 ? (AI.work || 0.25) : 0); if (drain) aiAdd(-drain * dt);
  }
  aiT -= dt; if (aiT > 0) return; aiT = 1;
  var a = save.ai, L = V30.lines || {}, free = !cs && !blocked();
  if (free && !a.hint && a.v < (AI.hint || 60)) { a.hint = 1; persist(); roosterSay(L.hint, true, true); }
  else if (free && a.v < (AI.low || 25) && a.lowDay !== (save.day | 0)) { a.lowDay = save.day | 0; persist(); roosterSay(L.low, true, true); }
  if (areaAt(px).id === 'puna') kaimuPalms.forEach(function (p) { if (p.niu) p.niu.visible = niuReady(p); });
}
// niu on the Kaimū palms: three on each palm, picked from the ground (the palms are young and low), back the next game day
(function niuOnPalms() {
  kaimuPalms.forEach(function (p, i) {
    p.i = i; if (!p.g) return; var c = new THREE.Group();
    for (var k = 0; k < 3; k++) { var m = new THREE.Mesh(new THREE.SphereGeometry(0.21, 8, 6), mat(k === 1 ? 0x8f7f2c : 0x6f8f2c)); m.position.set(Math.cos(k * 2.1) * 0.3, -0.28 - (k % 2) * 0.14, Math.sin(k * 2.1) * 0.3); c.add(m); }
    c.position.y = (p.h || 4) - 0.05; p.g.add(c); p.niu = c;
  });
})();
function niuDay() { var a = save.ai; if (a.day !== (save.day | 0)) { a.day = save.day | 0; a.picked = []; } }
function niuReady(p) { niuDay(); return p.hp > 0 && save.ai.picked.indexOf(p.i) < 0; }
function pickNiu(p) {
  if (crb.on || !niuReady(p)) return;
  if ((save.bag.niu | 0) >= (AI.bagNiu || 5)) { toast('Your Bag holds ' + (AI.bagNiu || 5) + ' niu: eat one first (E)'); return; }
  save.ai.picked.push(p.i); save.bag.niu = (save.bag.niu | 0) + 1; save.ai.niu++; if (p.niu) p.niu.visible = false; buzz(15);
  toast('Picked a niu (coconut) · ' + save.bag.niu + ' in your Bag' + (save.ai.v < aiMax() - 20 ? ' · Eat (E) when you are pōloli' : ''));
  persist(); refreshHUD(); if (save.ai.niu === 1 && !save.notes.ai) pendingNote = 'ai';
}

/* ---- the homesteads: māla beds, aquaponics, the nursery ---- */
function cropModel(kind) {
  var g = new THREE.Group();
  function sph(r, c, x, y, z, sx, sy, sz) { var m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat(c)); m.position.set(x, y, z); m.scale.set(sx || 1, sy || 1, sz || 1); g.add(m); return m; }
  if (kind === 'kalo') {   // big heart-shaped leaves on tall stalks
    for (var i = 0; i < 6; i++) { var x = -1.05 + (i % 3) * 1.05, z = i < 3 ? -0.38 : 0.38, st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 5), mat(0x7a9a4a)); st.position.set(x, 0.45, z); g.add(st);
      var lf = sph(0.42, 0x3f7f3a, x, 0.95, z + 0.12, 1, 0.12, 0.8); lf.rotation.x = 0.45; }
  } else if (kind === 'uala') {   // low vines in mounds
    for (var j = 0; j < 5; j++) { sph(0.38, j % 2 ? 0x4f8a3a : 0x5f7a36, -1.2 + j * 0.6, 0.14, j % 2 ? 0.3 : -0.3, 1.25, 0.42, 1); sph(0.12, 0x6a4a7a, -1.2 + j * 0.6, 0.3, j % 2 ? 0.2 : -0.2); }
  } else {   // maiʻa: two banana plants with a bunch
    [-0.8, 0.8].forEach(function (x0, q) {
      var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.8, 7), mat(0x6f8a3a)); tr.position.set(x0, 0.9, 0); g.add(tr);
      for (var f = 0; f < 6; f++) { var lf2 = box(0.45, 0.04, 1.7, 0x4f9a3a); lf2.position.set(x0, 1.8, 0); lf2.rotation.set(0.6, f * 1.05 + q, 0); lf2.translateZ(0.75); g.add(lf2); }
      if (q === 0) { var bn = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.12, 0.5, 7), mat(0x9aa83a)); bn.position.set(x0 + 0.25, 1.45, 0); g.add(bn); }
    });
  }
  return g;
}
(function buildHomesteadOps() {
  KH6.forEach(function (K) {
    var site = K.site, face = site.face || 0, H = { K: K, beds: [], aq: null };
    var okG = function (x, z) { return walkable(x, z) && !blockedAt(x, z) && !onRoad(x, z, 2); };
    for (var i = 0; i < 3; i++) {   // the māla: three beds in a row between the longhouse and the digester
      var q = at(site, 14 + i * 5.5, -13), g0 = findGround(q.x, q.z, okG), y = groundY(g0[0], g0[1]), grp = new THREE.Group(); grp.position.set(g0[0], y, g0[1]); grp.rotation.y = face;
      var rim = box(3.4, 0.32, 1.9, 0x6b4a2b); rim.position.y = 0.16; grp.add(rim); var soil = box(3.1, 0.06, 1.6, 0x3e2c1e); soil.position.y = 0.34; grp.add(soil);
      var C = (V30.crops || [])[i] || { id: 'kalo', name: 'Māla' }, crop = cropModel(C.id); crop.position.y = 0.36; crop.visible = false; grp.add(crop);
      var lb = label(C.name + ' · ' + K.C.name, 9); lb.position.y = 2.9; grp.add(lb); grp.visible = false; scene.add(grp);
      H.beds.push({ H: H, i: i, x: g0[0], z: g0[1], g: grp, crop: crop });
    }
    var aq = at(site, -18, -14), a0 = findGround(aq.x, aq.z, okG), ag = new THREE.Group(); ag.position.set(a0[0], groundY(a0[0], a0[1]), a0[1]); ag.rotation.y = face;
    var tank = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.45, 1.1, 18), mat(0x8f8f88)); tank.position.set(-1.6, 0.55, 0); ag.add(tank);
    var waterM = new THREE.MeshLambertMaterial({ color: 0x7a9aa6 }), water = new THREE.Mesh(new THREE.CircleGeometry(1.3, 18).rotateX(-Math.PI / 2), waterM); water.position.set(-1.6, 1.12, 0); ag.add(water);
    var gb = box(2.6, 0.35, 1.3, 0x7a7a72); gb.position.set(1.4, 1.0, 0); ag.add(gb);
    [[0.3, -0.5], [2.5, -0.5], [0.3, 0.5], [2.5, 0.5]].forEach(function (l) { var leg = box(0.1, 0.85, 0.1, 0x50565e); leg.position.set(l[0], 0.42, l[1]); ag.add(leg); });
    var greens = new THREE.Group(); for (var k = 0; k < 5; k++) { var gm = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), mat(k % 2 ? 0x5aa84a : 0x4a9a3e)); gm.scale.set(1, 0.6, 1); gm.position.set(0.4 + k * 0.5, 1.3, k % 2 ? 0.25 : -0.25); greens.add(gm); }
    greens.visible = false; ag.add(greens);
    var pump = box(0.5, 0.5, 0.5, 0x2f5d7a); pump.position.set(-0.1, 0.25, 0.9); ag.add(pump); var pipe = box(3, 0.1, 0.1, 0x50565e); pipe.position.set(0, 1.25, 0.55); ag.add(pipe);
    var light = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0x55534c })); light.position.set(-0.1, 0.62, 0.9); ag.add(light);
    var al = label('Aquaponics · ' + K.C.name, 10); al.position.y = 3.2; ag.add(al); ag.visible = false; scene.add(ag);
    H.aq = { H: H, x: a0[0], z: a0[1], g: ag, water: water, greens: greens, light: light, col: { x: a0[0], z: a0[1], face: face, hw: 3.1, hd: 1.6, r: 3.3 }, colOn: false };
    HS.push(H);
  });
})();
function hsOf(id) { return HS.filter(function (H) { return H.K.C.id === id; })[0]; }
function bedGrow(h, i) { var b = h.beds[i], C = (V30.crops || [])[i]; return b && b.on && C ? clamp(b.t / C.hours, 0, 1) : 0; }
function cropYield(h, C) { return (C.yield | 0) + (h.sk.mahiai >= 3 ? 1 : 0); }
function pantryTotal(h) { var n = 0; for (var k in h.p) n += h.p[k] | 0; return n; }
function pantryTake(h, n) { while (n > 0) { var best = null; for (var k in h.p) if ((h.p[k] | 0) > 0 && (!best || h.p[k] > h.p[best])) best = k; if (!best) break; h.p[best]--; n--; } }
function pantryText(h) { return (V30.crops || []).map(function (C) { return lc(C.name) + ' ' + (h.p[C.id] | 0); }).concat(['fish ' + (h.p.fish | 0), 'greens ' + (h.p.greens | 0)]).concat(h.p.pork ? ['kālua pig ' + h.p.pork] : []).join(' · '); }
function hsNeed(K) { return Math.ceil((V30.need || 2) + (khState(K.C.id).seats | 0) * (V30.perSeat || 0.25)); }
function nurseryStock(id) { var n = save.v30.n[id]; return n ? n.s | 0 : 0; }
function nurseryHours(id) { var R = regionOf(id); if (!R || !R.r.homestead) return N30.kalaeHours || 8; var h = save.v30.h[R.r.homestead], hr = N30.hours || [12]; return hr[Math.min(hr.length - 1, h ? h.sk.nursery | 0 : 0)]; }
function nurseryPowered(id) { var R = regionOf(id); if (!R || !R.r.homestead) return true; var s = khState(R.r.homestead); return !!(s && khBuilt(s) && s.gas > 0); }
function nurseryWait(R) {
  var id = R.r.id, n = save.v30.n[id], left = Math.max(1, Math.ceil(nurseryHours(id) - (n ? n.t : 0)));
  return 'The ' + R.r.plant + ' nursery is growing: the next seedling in about ' + left + ' game hour' + (left === 1 ? '' : 's') + (nurseryPowered(id) ? '' : ' (it needs biogas at the ' + R.r.name + ' homestead: feed the digester)');
}
function v30Vis(H) {
  var K = H.K, h = save.v30.h[K.C.id], open = !!h.open;
  H.beds.forEach(function (B, i) { B.g.visible = open; var b = h.beds[i]; B.crop.visible = open && b.on; if (b.on) { var sc = 0.25 + 0.75 * bedGrow(h, i); B.crop.scale.set(sc, sc, sc); } });
  var Q = H.aq, a = h.aq; Q.g.visible = open; if (open && !Q.colOn) { Q.colOn = true; colliders.push(Q.col); }
  Q.water.material.color.setHex(a.on ? 0x2f7fa8 : 0x7a9aa6); Q.greens.visible = a.on && a.g >= 0.5; Q.light.material.color.setHex(a.on ? (a.off ? 0xb03a2e : 0x5ad35a) : 0x55534c);
}
// a homestead opens its operations once its Chapter 5 class is done (old saves too)
function v30Open() {
  KH6.forEach(function (K) {
    var s = khState(K.C.id), h = save.v30.h[K.C.id]; if (!h || h.open || !s.lesson) return;
    h.open = true; var sf = V30.startFood || {}; for (var k in sf) h.p[k] = (h.p[k] | 0) + (sf[k] | 0); h.fund += V30.startFund || 0; persist();
    if (K.C.area === areaAt(px).id) setTimeout(function () { toast(v29Fill((V30.lines || {}).open, { name: K.C.name })); }, 2500);
  });
}
// every game hour: the beds grow (faster with digestate), the pump and the nursery burn biogas, hungry keiki make less of it
function v30Hour(h) {
  var day = save.day | 0;
  KH6.forEach(function (K) {
    var id = K.C.id, s = khState(id), H = save.v30.h[id]; if (!H || !H.open) return;
    if (H.shortDay === day && khBuilt(s)) s.gas = Math.max(0, s.gas - ((s.seats | 0) / 4) * (V6.keikiGas || 1) * h * 0.5);
    (V30.crops || []).forEach(function (C, i) {
      var b = H.beds[i]; if (!b.on) return; b.t += h * (s.gas > 0 ? (V30.digestate || 1.25) : 1);
      if (H.sk.mahiai >= 2 && b.t >= C.hours) { H.p[C.id] = (H.p[C.id] | 0) + cropYield(H, C); b.t = 0; }   // the keiki harvest and replant
    });
    var a = H.aq;
    if (a.on) {
      var need = (A30.gas || 0.5) * h, was = a.off;
      if (s.gas >= need) {
        s.gas -= need; a.off = false; var f = H.sk.aqua >= 3 ? (A30.fast || 1.5) : 1; a.t += h * f; a.g = Math.min(A30.greensMax || 3, a.g + h * f / (A30.greensHours || 8));
        if (H.sk.aqua >= 2 && a.t >= (A30.hours || 24)) { H.p.fish += A30.fish || 4; H.p.greens += Math.floor(a.g); a.g = 0; a.t = 0; if (H.fund >= (A30.kc || 15)) H.fund -= A30.kc || 15; else a.on = false; }   // the keiki harvest and restock from the fund
      } else { a.off = true; if (!was && K.C.area === areaAt(px).id) toast(v29Fill((V30.lines || {}).pump, { name: K.C.name })); }
    }
    s.gas = Math.round(s.gas * 100) / 100;
  });
  if (save.v29 && save.v29.open) (V9.regions || []).forEach(function (r) {   // the native nurseries (Ka Lae runs on time alone)
    var n = save.v30.n[r.id], max = N30.max || 6; if (r.stationOnly) return; if (!n || n.s >= max) { if (n) n.t = 0; return; }
    if (r.homestead) { var s2 = khState(r.homestead), need2 = (N30.gas || 0.25) * h; if (!s2 || !khBuilt(s2) || s2.gas < need2) return; s2.gas = Math.round((s2.gas - need2) * 100) / 100; }
    n.t += h; var hrs = nurseryHours(r.id); while (n.t >= hrs && n.s < max) { n.t -= hrs; n.s++; } if (n.s >= max) n.t = 0;
  });
}
// sunrise: the keiki eat, the rest sells at the market, a homestead that has its seedlings in and enough in the fund pays its share
function v30Sunrise() {
  var day = save.day | 0, sold = [], short = [], you = 0;
  KH6.forEach(function (K) {
    var id = K.C.id, H = save.v30.h[id]; if (!H || !H.open) return;
    var need = hsNeed(K), ate = Math.min(need, pantryTotal(H)); pantryTake(H, ate);
    if (ate < need && H.sk.mahiai >= 1) { H.shortDay = day; short.push(K.C.name); }
    var extra = Math.max(0, pantryTotal(H) - need * (V30.reserve || 2)), fk = 0;
    if (extra > 0) { pantryTake(H, extra); fk = extra * (V30.sellFund || 3); H.fund += fk; you += extra * (V30.sellYou || 1); H.sold += extra; }
    var seed = 0; if (H.sk.nursery >= 3 && save.v29.open) { var n = save.v30.n[id]; if (n && n.s >= (N30.max || 6)) { n.s--; seed = 1; H.fund += N30.sellKC || 5; fk += N30.sellKC || 5; } }   // the keiki sell an extra seedling
    if (extra > 0 || seed) sold.push(K.C.name + ' ' + extra + ' food' + (seed ? ' and a seedling' : '') + ' (+' + fk + ' fund)');
  });
  save.coins += you; persist(); refreshHUD();
  var L = V30.lines || {};
  if (sold.length) setTimeout(function () { toast(v29Fill(L.market, { list: sold.join(' · '), you: you })); }, 1400);
  if (short.length) setTimeout(function () { toast(v29Fill(L.short, { names: short.join(', ') })); }, 4200);
}
function v30Share(K, delay) {
  var v = save.v29, id = K.C.id, R = regionOf(id), h = save.v30.h[id], share = V9.share || 100;
  if (K.C.extra || !v.open || v.paid[id] || !R || !regionDone(R) || !h || h.fund < share) return false;
  h.fund -= share; v.paid[id] = true; v.fund += share; persist(); refreshHUD();
  var f = v.fund; setTimeout(function () { toast(v29Fill(V9.lines.share, { name: K.C.name, kc: share, fund: f, goal: v29Goal() })); }, delay || 0);
  if (!v.built && v.fund >= v29Goal()) setTimeout(v29Built, (delay || 0) + 2000);
  return true;
}
function v30Tick(dt) {
  aiTick(dt);
  v30T -= dt; if (v30T > 0) return; v30T = 1;
  v30Open(); save.v30.cr = carryKind && carry > 0 ? [carryKind, carry] : null;
  if (save.v29.open) KH6.forEach(function (K) { v30Share(K, 600); });
  var A = areaAt(px).id; HS.forEach(function (H) { if (H.K.C.area === A && dist(px, pz, H.K.site.x, H.K.site.z) < 200) v30Vis(H); });
}
// talking points: the niu, the beds and the tanks
function v30Consider(A, consider) {
  bioConsider(A, consider);   // v3.0.4 biogas and mulch in Puna and Honokaʻa (v3.1: and Kona)
  v31Consider(A, consider);   // v3.1 archive art boards, Papakōlea, Kona
  v34Consider(A, consider);   // v3.4 inside the KHPA Office
  if (A.id === 'puna' && aiOn() && !crb.on) kaimuPalms.forEach(function (p) { if (niuReady(p)) consider('niu30', p, p.x, p.z, 3.4, 0.8, (save.bag.niu | 0) >= (AI.bagNiu || 5) ? 'Your Bag holds ' + (AI.bagNiu || 5) + ' niu: eat one first (E)' : 'Hold F to pick a niu (coconut)', (save.bag.niu | 0) >= (AI.bagNiu || 5)); });
  HS.forEach(function (H) {
    var K = H.K, h = save.v30.h[K.C.id]; if (!h || !h.open || K.C.area !== A.id || dist(px, pz, K.site.x, K.site.z) > 90) return;
    var s = khState(K.C.id), name = K.C.name, fast = s.gas > 0 ? (V30.digestate || 1.25) : 1;
    H.beds.forEach(function (B, i) {
      var b = h.beds[i], C = V30.crops[i], g = bedGrow(h, i), msg, lk = false;
      if (h.sk.mahiai < 1) { msg = C.name + ' bed: hold the Mahiʻai class at the ' + name + ' Hale Kula first'; lk = true; }
      else if (!b.on) msg = 'Hold F to plant ' + lc(C.name) + ' (about ' + Math.ceil(C.hours / fast) + ' game hours to grow)';
      else if (g >= 1) msg = 'Hold F to harvest the ' + lc(C.name) + ' (+' + cropYield(h, C) + ' for the pantry)';
      else { var left = Math.max(1, Math.ceil((C.hours - b.t) / fast)); msg = C.name + ' growing ' + Math.round(g * 100) + '% · about ' + left + ' game hour' + (left === 1 ? '' : 's') + (s.gas > 0 ? ' (digestate helps)' : ' (faster with biogas in the digester)'); lk = true; }
      consider('mala30', B, B.x, B.z, 3.4, 0.9, msg, lk);
    });
    var Q = H.aq, a = h.aq, kc = A30.kc || 15, hrs = A30.hours || 24;
    if (h.sk.aqua < 1) consider('aq30', Q, Q.x, Q.z, 4.8, 0.9, 'Aquaponics tank: hold the Aquaponics class at the ' + name + ' Hale Kula first', true);
    else if (!a.on) consider('aq30', Q, Q.x, Q.z, 4.8, 0.9, save.coins >= kc ? 'Hold F to stock the tank with fingerlings (' + kc + ' KC)' : 'Fingerlings for the tank cost ' + kc + ' KC', save.coins < kc);
    else if (a.t >= hrs) consider('aq30', Q, Q.x, Q.z, 4.8, 0.9, 'Hold F to harvest the fish (+' + (A30.fish || 4) + ') and the greens (+' + Math.floor(a.g) + ')');
    else consider('aq30', Q, Q.x, Q.z, 4.8, 0.9, 'Aquaponics: fish ' + Math.round(a.t / hrs * 100) + '% · greens ' + Math.floor(a.g) + ' · pump ' + (a.off ? 'stopped (no biogas: feed the digester)' : 'on (biogas)'), true);
  });
}
function v30Act(t) {
  if (t.type === 'bioDig' || t.type === 'bioMulch' || t.type === 'bioTank') return bioAct(t);   // v3.0.4
  if (t.type === 'archArt' || t.type === 'gsb' || t.type === 'konaFun') return v31Act(t);   // v3.1
  if (t.type === 'offDesk' || t.type === 'offBooth' || t.type === 'offPortal' || t.type === 'offExit') return v34Act(t);   // v3.4
  if (t.type === 'niu30') { pickNiu(t.obj); return true; }
  if (t.type === 'mala30') {
    var B = t.obj, K = B.H.K, h = save.v30.h[K.C.id], b = h.beds[B.i], C = V30.crops[B.i]; if (h.sk.mahiai < 1) return true;
    if (!b.on) { b.on = true; b.t = 0; toast('Planted ' + lc(C.name) + ' · ' + C.why); }
    else if (bedGrow(h, B.i) >= 1) { var y = cropYield(h, C); h.p[C.id] = (h.p[C.id] | 0) + y; b.t = 0; b.on = h.sk.mahiai >= 2; burst(B.x, groundY(B.x, B.z) + 1, B.z, 10); toast('Harvested ' + lc(C.name) + ': pantry +' + y + ' (' + pantryTotal(h) + ' food)' + (b.on ? ' · the keiki replanted it' : ' · plant it again')); }
    else return true;
    buzz(15); persist(); refreshHUD(); v30Vis(B.H); return true;
  }
  if (t.type === 'aq30') {
    var Q = t.obj, K2 = Q.H.K, h2 = save.v30.h[K2.C.id], a = h2.aq, kc = A30.kc || 15; if (h2.sk.aqua < 1) return true;
    if (!a.on) { if (save.coins < kc) return true; save.coins -= kc; a.on = true; a.t = 0; a.g = 0; a.off = false; toast('Fingerlings in the ' + K2.C.name + ' tank! Fish in about ' + (A30.hours || 24) + ' game hours while the pump has biogas'); }
    else if (a.t >= (A30.hours || 24)) {
      var gg = Math.floor(a.g); h2.p.fish += A30.fish || 4; h2.p.greens += gg; a.g = 0; a.t = 0; a.on = false;
      if (h2.sk.aqua >= 2 && h2.fund >= kc) { h2.fund -= kc; a.on = true; }
      toast('Fish +' + (A30.fish || 4) + ', greens +' + gg + ' for the ' + K2.C.name + ' pantry' + (a.on ? ' · the keiki restocked the tank' : ' · stock the tank again'));
    } else return true;
    buzz(15); persist(); refreshHUD(); v30Vis(Q.H); return true;
  }
  return false;
}
// the kauhale menu: the pantry, the fund, the beds, the tank, the nursery, a meal, the laulau kitchen and the classes
function v30Rows(list) {
  var K = khById(v26cur) || KH6[0]; if (!K) return; var id = K.C.id, s = khState(id), h = save.v30.h[id]; if (!h || !h.open) return;
  var need = hsNeed(K), tot = pantryTotal(h), day = save.day | 0, R = K.C.extra ? null : regionOf(id), share = V9.share || 100;   // v3.1: Kona has no nursery or share
  list.appendChild(menuRow('Pantry · ' + tot + ' food', pantryText(h) + '. At sunrise the keiki eat ' + need + ', ' + need * (V30.reserve || 2) + ' stay in the pantry and the rest sells at the market: ' + (V30.sellFund || 3) + ' KC each to the fund, ' + (V30.sellYou || 1) + ' to you.', h.shortDay === day ? 'Pōloli today: half the biogas' : '', null));
  list.appendChild(menuRow('Homestead fund · ' + Math.floor(h.fund) + ' KC', K.C.extra ? 'Market money for the ' + K.C.name + ' homestead. The fund keeps the tank stocked.' : !save.v29.open ? 'Market money for the homestead (and later the Kaʻaahi Kau Lewa).' : save.v29.paid[id] ? 'The monorail share is paid. The fund keeps the tank stocked.' : 'The monorail share: ' + share + ' KC once the native seedlings are in' + (R ? ' (' + R.spots.filter(function (S) { return S.planted; }).length + '/' + R.spots.length + ' planted)' : '') + '.', '', null));
  list.appendChild(menuRow('Māla beds', (V30.crops || []).map(function (C, i) { var b = h.beds[i], g = bedGrow(h, i); return C.name + ' ' + (!b.on ? 'empty' : g >= 1 ? 'ready' : Math.round(g * 100) + '%'); }).join(' · ') + (h.sk.mahiai < 1 ? '. Needs the Mahiʻai class.' : s.gas > 0 ? '. Digestate on: faster.' : '. No biogas: slower.'), '', null));
  var a = h.aq; list.appendChild(menuRow('Aquaponics', h.sk.aqua < 1 ? 'Needs the Aquaponics class.' : !a.on ? 'The tank is empty: stock fingerlings at the tank (' + (A30.kc || 15) + ' KC).' : 'Fish ' + Math.round(Math.min(1, a.t / (A30.hours || 24)) * 100) + '% · greens ' + Math.floor(a.g) + ' · pump ' + (a.off ? 'stopped (no biogas)' : 'on'), '', null));
  if (save.v29.open && R) { var n = save.v30.n[id]; list.appendChild(menuRow('Native nursery · ' + n.s + ' ' + R.r.plant + ' seedling' + (n.s === 1 ? '' : 's'), n.s >= (N30.max || 6) ? 'Full.' + (h.sk.nursery >= 3 ? ' The keiki sell an extra at sunrise.' : '') : nurseryWait(R), '', null)); }
  (V30.skills || []).forEach(function (S) {
    var lv = h.sk[S.id] | 0, gasN = (V30.classGas || [2])[Math.min(lv, 2)], seatN = (V30.classSeats || [0])[Math.min(lv, 2)] | 0;
    if (lv >= 3) { list.appendChild(menuRow('Class: ' + S.name + ' ✓', S.levels.join(' · '), 'Level 3 of 3', null)); return; }
    var why = (s.seats | 0) < seatN ? 'Needs ' + seatN + ' seats of learning capacity (now ' + (s.seats | 0) + ').' : s.gas < gasN ? 'Needs ' + gasN + ' biogas for the lights and hot water (stored ' + Math.floor(s.gas) + ').' : 'One game hour and ' + gasN + ' biogas.';
    list.appendChild(menuRow('Class: ' + S.name + ' · level ' + lv + ' → ' + (lv + 1), 'Next: ' + S.levels[lv] + '. ' + why, lv ? 'Level ' + lv + ' of 3' : '', 'Hold the class', (s.seats | 0) < seatN || s.gas < gasN, function () { v30Class(K, S); }, 'data-hs', 'class-' + S.id));
  });
  var gv = (STORY && STORY.duke && STORY.duke.give) || 10;   // v3.0.3: chip in to the fund
  list.appendChild(menuRow('Give to the homestead fund', 'Chip in from your own Kanaka Coin. The fund pays the monorail share and keeps the tank stocked.', h.given ? 'You have given ' + h.given + ' KC' : '', 'Give ' + gv + ' KC', save.coins < gv, function () { v30Give(K); }, 'data-hs', 'give'));
  var M = V30.meal || { food: 2, ai: 50 }, ate = h.mealDay === day;
  list.appendChild(menuRow('Share a meal with the keiki', ate ? 'You ate here today. Come back tomorrow.' : 'Uses ' + M.food + ' food from the pantry: ʻAi +' + M.ai + '.', '', 'Eat together', ate || tot < M.food || !aiOn(), function () { v30Meal(K); }, 'data-hs', 'meal'));
  var Kt = V30.kitchen || { kalo: 1, fish: 1, plates: 2 };
  list.appendChild(menuRow('Cook laulau', 'Lūʻau (kalo leaves) and fish from the tank or kālua pig, wrapped in kī from beside the longhouse: ' + Kt.kalo + ' kalo and ' + Kt.fish + ' fish or pork make ' + Kt.plates + ' Laulau Plates for your Bag (ʻAi +' + foodOf(findItem('laulau')) + ' each).', '', 'Cook laulau', (h.p.kalo | 0) < Kt.kalo || ((h.p.fish | 0) < Kt.fish && (h.p.pork | 0) < Kt.fish), function () { v30Cook(K); }, 'data-hs', 'cook'));
}
var _v26RenderMenu30 = v26RenderMenu;
v26RenderMenu = function (list) { if (menuKind === 'duke') return dukeMenu(list); var r = _v26RenderMenu30(list); if (r && menuKind === 'kauhale') v30Rows(list); return r; };
function v30Meal(K) {
  var h = save.v30.h[K.C.id], M = V30.meal || { food: 2, ai: 50 }; if (!h || h.mealDay === (save.day | 0) || pantryTotal(h) < M.food) return;
  pantryTake(h, M.food); h.mealDay = save.day | 0; aiAdd(M.ai); persist(); refreshHUD(); renderMenu(); toast('A meal with the ' + K.C.name + ' keiki · ʻAi +' + M.ai); focusMenu('[data-hs="cook"]');
}
function v30Cook(K) {
  var h = save.v30.h[K.C.id], Kt = V30.kitchen || { kalo: 1, fish: 1, plates: 2 }; if (!h || (h.p.kalo | 0) < Kt.kalo || ((h.p.fish | 0) < Kt.fish && (h.p.pork | 0) < Kt.fish)) return;
  var meat = (h.p.pork | 0) >= Kt.fish && (h.p.pork | 0) >= (h.p.fish | 0) ? 'pork' : 'fish';   // v3.0.3: pork or fish, whichever there is more of
  h.p.kalo -= Kt.kalo; h.p[meat] -= Kt.fish; save.bag.laulau = (save.bag.laulau | 0) + Kt.plates; persist(); refreshHUD(); renderMenu();
  toast('Laulau! ' + Kt.plates + ' Laulau Plates in your Bag'); focusMenu('[data-hs="cook"]');
}
function v30Class(K, S) {
  var id = K.C.id, s = khState(id), h = save.v30.h[id], lv = h.sk[S.id] | 0, gasN = (V30.classGas || [2])[Math.min(lv, 2)], seatN = (V30.classSeats || [0])[Math.min(lv, 2)] | 0;
  if (lv >= 3 || s.gas < gasN || (s.seats | 0) < seatN) return; closeOverlay('menu'); menuKind = null;
  var first = !save.v30.learned[S.id], cam = { at: 'kh_' + id, from: [-42, 6, 12], to: [-38, 5, 10], look: [-32, 1.5, 0], dur: 3 }, shots = [];
  shots.push({ cam: cam, title: 'Hale Kula class · ' + S.name, sub: (first ? S.sub : 'One game hour with the keiki') + ' · ' + K.C.name, wait: first ? 2.4 : 2 });
  if (first) S.lines.forEach(function (t) { shots.push({ who: 'Aunty Clarke', text: t }); });
  shots.push({ title: S.name + ' · level ' + (lv + 1), sub: S.levels[lv], wait: 2 });
  playShots(shots, function () {
    s.gas = Math.round(Math.max(0, s.gas - gasN) * 100) / 100; h.sk[S.id] = lv + 1; save.v30.learned[S.id] = true;
    dn.restTo = (save.tod + (V30.classHours || 1)) % 24; restClock(); persist(); refreshHUD();
    toast(K.C.name + ': ' + S.name + ' level ' + (lv + 1) + ' · ' + S.levels[lv]); if (first && S.note && !save.notes[S.note]) pendingNote = S.note;
  }, K.C.host, 'v30Class');
}
// objective help: what to do next at a homestead, as a gold-beam target
function v30Next(id) {
  var h = save.v30.h[id], H = hsOf(id); if (!h || !h.open || !H) return null;
  if (h.sk.mahiai < 1) return 'kh_' + id + '_school';
  for (var i = 0; i < H.beds.length; i++) if (!h.beds[i].on || bedGrow(h, i) >= 1) return 'hs30_' + id + '_b' + i;
  if (h.sk.aqua >= 1 && (!h.aq.on || h.aq.t >= (A30.hours || 24)) && (h.aq.on || save.coins >= (A30.kc || 15))) return 'hs30_' + id + '_aq';
  if (h.sk.aqua < 1) return 'kh_' + id + '_school';
  return null;
}
function v30Target(t) {
  var m = /^hs30_([a-z]+)_(b(\d)|aq)$/.exec(t || ''); if (!m) return null; var H = hsOf(m[1]); if (!H) return null;
  var o = m[2] === 'aq' ? H.aq : H.beds[+m[3]]; return o ? { x: o.x, z: o.z } : null;
}
function v30Missions(out) {
  var open = KH6.filter(function (K) { var h = save.v30.h[K.C.id]; return h && h.open; }); if (!open.length) return;
  out.push({ text: 'Homesteads (energy and time): ' + open.map(function (K) { var h = save.v30.h[K.C.id]; return K.C.name + ' pantry ' + pantryTotal(h) + ' · fund ' + Math.floor(h.fund); }).join(' · '), done: false });
}

/* ---- v3.0.2 ĀNUENUE: random rainbows on every map. A rainbow sits about 42° around the point straight opposite the sun, so one only
 * shows while the sun is low, with the sun at your back. Each game hour in that light the area rolls for one (wetter places more
 * often), and a shower that just ended almost always leaves one. Additive colour bands (no shader): black at the edges so they
 * fade softly into the sky. Like a real rainbow it stays centred opposite the sun from wherever you stand. ---- */
var RBW = (V30.rainbow) || { maxSun: 40, chance: {}, afterRain: 0.85, hours: [0.8, 1.7], double: 0.3, opacity: 0.55 }, RB = { on: false, a: 0, end: 0, dbl: false, area: null, wet: 0, said: false }, RB_D = 700;
function rbRing(d0, d1, cols) {   // a half ring from d0° to d1° around the antisolar point, colours from the inside out
  var r0 = RB_D * Math.tan(d0 * Math.PI / 180), r1 = RB_D * Math.tan(d1 * Math.PI / 180), g = new THREE.RingGeometry(r0, r1, 96, cols.length - 1, 0, Math.PI);
  var P = g.attributes.position, n = P.count, c = new Float32Array(n * 3), a = new THREE.Color(), b = new THREE.Color();
  for (var i = 0; i < n; i++) { var t = clamp((Math.hypot(P.getX(i), P.getY(i)) - r0) / (r1 - r0), 0, 1) * (cols.length - 1), j = Math.min(cols.length - 2, Math.floor(t)); a.setHex(cols[j]).lerp(b.setHex(cols[j + 1]), t - j); c[i * 3] = a.r; c[i * 3 + 1] = a.g; c[i * 3 + 2] = a.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  m.renderOrder = -3; m.frustumCulled = false; m.visible = false; scene.add(m); return m;
}
RB.bow = rbRing(39.6, 43, [0x000000, 0x6a2bb8, 0x2f5bd8, 0x3fae52, 0xf2e23a, 0xf28a2a, 0xe0352f, 0x000000]);   // violet inside, red outside
RB.bow2 = rbRing(49.6, 54, [0x000000, 0xe0352f, 0xf28a2a, 0xf2e23a, 0x3fae52, 0x2f5bd8, 0x6a2bb8, 0x000000]);   // the second bow: colours reversed
function rbSun() {   // where the sun is, the same path the sky uses: [direction toward the sun, elevation in degrees]
  var a = clamp((save.tod - DN.sunrise) / (DN.sunset - DN.sunrise), 0, 1) * Math.PI, x = Math.cos(a), y = Math.max(0.12, Math.sin(a)), L = Math.hypot(x, y, 0.28);
  RB.sx = x / L; RB.sy = y / L; RB.sz = 0.28 / L; return Math.asin(RB.sy) * 180 / Math.PI;
}
function rbSky() { var el = rbSun(); return dayK(save.tod) > 0.6 && el <= (RBW.maxSun || 40) && !kinsInside(px, pz) && !(typeof RAIL !== 'undefined' && RAIL && RAIL.on); }
function rbStart(why) {
  if (RB.on || !rbSky()) return false; var hr = RBW.hours || [0.8, 1.7];
  RB.on = true; RB.area = areaAt(px).id; RB.dbl = Math.random() < (RBW.double || 0.3); RB.end = (save.day | 0) * 24 + save.tod + hr[0] + Math.random() * (hr[1] - hr[0]); RB.said = false; RB.why = why || 'roll';
  return true;
}
function rbHour(h) { if (RB.on || !rbSky()) return; if (Math.random() < ((RBW.chance || {})[areaAt(px).id] || 0.25) * Math.min(1, h)) rbStart('roll'); }
function rbFrame() {
  var now = performance.now(), dt = Math.min(0.1, (now - (RB.last || now)) / 1000); RB.last = now;
  var A = areaAt(px).id, rk = SKY27.rainK || 0;
  if (rk > RB.wet) RB.wet = rk; else if (RB.wet > 0.3 && rk < 0.12) { RB.wet = 0; if (Math.random() < (RBW.afterRain || 0.85)) rbStart('rain'); } else if (rk < 0.02) RB.wet = 0;   // the shower just ended
  if (RB.on && ((save.day | 0) * 24 + save.tod > RB.end || !rbSky() || A !== RB.area)) RB.on = false;
  RB.a += ((RB.on ? 1 : 0) - RB.a) * Math.min(1, dt * 0.35); if (!RB.on && RB.a < 0.01) RB.a = 0;
  var vis = RB.a > 0.01; RB.bow.visible = vis; RB.bow2.visible = vis && RB.dbl; if (!vis) return;
  var el = rbSun(), cp = camera.position, op = (RBW.opacity || 0.55) * RB.a * clamp(((RBW.maxSun || 40) - el) / 8, 0, 1) * (A === 'volcano' ? 0.7 : 1) * (1 - rk * 0.4);
  [RB.bow, RB.bow2].forEach(function (m) { m.position.set(cp.x - RB.sx * RB_D, cp.y - RB.sy * RB_D, cp.z - RB.sz * RB_D); m.lookAt(cp); });
  RB.bow.material.opacity = op; RB.bow2.material.opacity = op * 0.45;
  if (RB.on && RB.a > 0.5 && !RB.said && !cs && !blocked()) {   // the first rainbow (and the first double) gets a word from Rooster and the field note
    RB.said = true; var v = save.v30; v.rb = (v.rb | 0) + 1; if (RB.dbl) v.rbDbl = (v.rbDbl | 0) + 1; persist();
    if (v.rb === 1) { roosterSay(RBW.first, true, true); if (!save.notes.anuenue) pendingNote = 'anuenue'; }
    else if (RB.dbl && v.rbDbl === 1) roosterSay(RBW.dbl, true, true);
  }
}
var _applySky30 = applySky; applySky = function () { _applySky30(); rbFrame(); };

/* ---- v3.0.3 BRUDDAH DUKE: the pig trapper at Ka Lae. Like Master Mason he works for someone the whole community stands behind.
 * A pig shooed more than DUKE.after times is picked up on its next shoo (or every pig the first time, if you chose that when you
 * met him). His pen holds them; at sunrise they go to the community: kālua pig for a homestead pantry, market money for its
 * fund, manure biogas for its digester. The homesteads that need it most come first (share unpaid, smallest fund). ---- */
var DUKE = (STORY && STORY.duke) || { after: 3, regrowDays: 3, food: 6, fundKC: 15, gas: 8, kalaeGas: 4, give: 10, meet: [], lines: {} }, DL = DUKE.lines || {}, PEN = null;
function dukeNorm() {
  var d = save.duke; if (!d || typeof d !== 'object') d = save.duke = {};
  d.met = !!d.met; d.mode = d.mode === 'now' ? 'now' : 'wait'; if (!d.shoo || typeof d.shoo !== 'object') d.shoo = {}; if (!d.away || typeof d.away !== 'object') d.away = {};
  d.pen = Math.max(0, d.pen | 0); d.caught = d.caught | 0; d.fed = d.fed | 0; d.hinted = !!d.hinted;
}
dukeNorm();
function dukeReady() { return save.duke.met && masonReady(); }
function hogIdx(h) { return hogs.indexOf(h); }
function dukeAway(h) { var a = save.duke.away[hogIdx(h)]; return a != null && (save.day | 0) < a; }
function dukeFill(t, o) { return v29Fill(t, o); }
(function buildPen() {
  var K = PLACES.kalArrive, Ar = AREAS.kalae; if (!K || !Ar || !npcs.duke) return;
  var clear = function (x, z) {
    for (var dx = -7; dx <= 7; dx += 3.5) for (var dz = -6; dz <= 6; dz += 3) if (!walkable(x + dx, z + dz) || blockedAt(x + dx, z + dz) || onRoad(x + dx, z + dz, 3)) return false;
    for (var id in PLACES) { var q = PLACES[id]; if (q.area !== 'kalae' || id === 'kalArrive') continue; if (dist(x, z, q.x, q.z) < (q.size ? Math.hypot(q.size[0], q.size[2]) / 2 + 9 : 14)) return false; }
    for (var i = 0; i < lawns.length; i++) { var L = lawns[i]; if (L.area === 'kalae' && Math.abs(x - L.cx) < L.w / 2 + 8 && Math.abs(z - L.cz) < L.d / 2 + 8) return false; }
    return true;
  };
  var spot = null; [[40, -30], [-40, -30], [45, 5], [-45, 5], [30, -60], [-30, -60], [60, -40], [-60, -40], [70, 0], [-70, 0]].some(function (o) { var x = K.x + o[0], z = K.z + o[1]; if (clear(x, z)) { spot = { x: x, z: z }; return true; } return false; });
  if (!spot) spot = { x: K.x + 40, z: K.z - 30 };
  var face = Math.atan2(K.x - spot.x, K.z - spot.z), P = addPlace('dukePen', 'kalae', spot.x - Ar.ox, spot.z, face); P.size = [10, 2, 8];
  var g = new THREE.Group(); g.position.set(spot.x, groundY(spot.x, spot.z), spot.z); g.rotation.y = face;
  for (var i = 0; i <= 5; i++) [-4, 4].forEach(function (zz) { if (zz === 4 && (i === 2 || i === 3)) return; var p = box(0.22, 1.4, 0.22, 0x6b4a2b); p.position.set(-5 + i * 2, 0.7, zz); g.add(p); });   // posts (a gate at the front)
  for (var j = 1; j < 4; j++) [-5, 5].forEach(function (xx) { var p = box(0.22, 1.4, 0.22, 0x6b4a2b); p.position.set(xx, 0.7, -4 + j * 2); g.add(p); });
  [0.55, 1.1].forEach(function (y) {
    var back = box(10, 0.12, 0.12, 0x8a6a42); back.position.set(0, y, -4); g.add(back);
    [-5, 5].forEach(function (xx) { var sd = box(0.12, 0.12, 8, 0x8a6a42); sd.position.set(xx, y, 0); g.add(sd); });
    [-3.5, 3.5].forEach(function (xx) { var fr = box(3, 0.12, 0.12, 0x8a6a42); fr.position.set(xx, y, 4); g.add(fr); });
  });
  var gate = box(2, 1, 0.1, 0x9a7a4a); gate.position.set(0, 0.7, 4); g.add(gate);
  var mud = box(9.6, 0.04, 7.6, 0x4a3a2a); mud.position.y = 0.03; g.add(mud);
  var trough = box(2.2, 0.4, 0.6, 0x7a7a72); trough.position.set(-2.8, 0.2, -3.2); g.add(trough);
  var roof = box(4.2, 0.12, 3.2, 0x6b6b64); roof.position.set(2.8, 1.95, -2.5); g.add(roof);
  [[1, -3.9], [4.6, -3.9], [1, -1.1], [4.6, -1.1]].forEach(function (q) { var rp = box(0.14, 1.9, 0.14, 0x6b4a2b); rp.position.set(q[0], 0.95, q[1]); g.add(rp); });
  var lb = label("Bruddah Duke's pen", 10); lb.position.y = 3.4; g.add(lb); scene.add(g);
  colliders.push({ x: spot.x, z: spot.z, face: face, hw: 5.2, hd: 4.2, r: 6.8 });
  var c = Math.cos(face), sn = Math.sin(face), pigs = [];
  for (var k = 0; k < 4; k++) { var hg = makeHog('kalae'), lx = -2.4 + (k % 2) * 3.4, lz = -1 + Math.floor(k / 2) * 2.4, wx = spot.x + lx * c + lz * sn, wz = spot.z - lx * sn + lz * c;
    hg.g.position.set(wx, groundY(spot.x, spot.z), wz); hg.g.rotation.y = face + k * 1.7; hg.g.scale.set(1.2, 1.2, 1.2); hg.g.visible = false; pigs.push(hg); }
  var gx = spot.x + 6.4 * sn + 1.8 * c, gz = spot.z + 6.4 * c - 1.8 * sn;   // Duke stands just outside, beside the gate
  moveNpc(npcs.duke, gx, gz, face); npcs.duke.g.scale.set(1.22, 1.1, 1.22);   // a big man
  PEN = { g: g, x: spot.x, z: spot.z, face: face, pigs: pigs, gate: { x: gx, z: gz } };
})();
function penVis() { if (!PEN) return; var n = save.duke.pen | 0; PEN.pigs.forEach(function (hg, i) { hg.g.visible = i < n; }); }
// a pig goes to Duke: paid like a shoo, it leaves the area for a few game days, then a new one wanders in
function dukeTake(h, why) {
  var i = hogIdx(h), d = save.duke, n = (d.shoo[i] | 0); hogHide(h); h.shooed = true;
  d.away[i] = (save.day | 0) + (DUKE.regrowDays || 3); d.shoo[i] = 0; d.pen++; d.caught++;
  var bits = []; if (hogPaid < HOG.maxPaid) { hogPaid++; save.coins += HOG.shooKC; bits.push('+' + HOG.shooKC + ' KC'); }
  persist(); refreshHUD(); penVis(); buzz(20);
  toast(dukeFill(why === 'now' ? DL.trap : DL.pickup, { n: n }) + (bits.length ? ' · ' + bits.join(' ') : ''));
  if (d.caught === 1 && DUKE.rooster) setTimeout(function () { roosterSay(DUKE.rooster, true, true); }, 1600);
}
var _shooHog31 = shooHog;
shooHog = function (h) {
  if (h.st === 'off' || h.st === 'flee') return;
  var i = hogIdx(h), d = save.duke; if (i < 0) return _shooHog31(h);
  if (dukeReady() && d.mode === 'now') return dukeTake(h, 'now');
  d.shoo[i] = (d.shoo[i] | 0) + 1;
  if (dukeReady() && d.shoo[i] > (DUKE.after || 3)) return dukeTake(h, 'wait');
  _shooHog31(h);
  if (d.shoo[i] > (DUKE.after || 3) && !d.met && save.ch4 && save.ch4.arrived && !d.hinted) { d.hinted = true; persist(); setTimeout(function () { toast(DL.hint); }, 1500); }
};
var _hogSpawn31 = hogSpawn; hogSpawn = function (h) { if (dukeAway(h)) return; var i = hogIdx(h); if (save.duke.away[i] != null) { delete save.duke.away[i]; save.duke.shoo[i] = 0; } _hogSpawn31(h); };   // a new pig in that spot
function hogPrompt(h) {
  var d = save.duke, i = hogIdx(h), n = d.shoo[i] | 0, after = DUKE.after || 3;
  if (dukeReady() && d.mode === 'now') return { type: 'hogTrap', msg: 'Hold F to trap the pig for Bruddah Duke' };
  var base = h.st === 'root' ? 'Hold F to shoo the pig off your seedlings' : 'Hold F to shoo the feral pig away';
  if (n >= after && dukeReady()) return { type: 'hog', msg: base + ' (shooed ' + n + ' times: Bruddah Duke picks it up)' };
  if (n > 0) return { type: 'hog', msg: base + ' (shooed ' + n + ' time' + (n === 1 ? '' : 's') + ')' };
  return { type: 'hog', msg: base };
}
// Duke: talk, the meeting, and his menu
function dukeTalk() {
  var d = save.duke;
  if (!d.met) { faceOff('duke'); playShots((DUKE.meet || []).slice(), function () { d.met = true; persist(); refreshHUD(); openMenu('duke'); }, 'duke', 'dukeMeet'); return; }
  openMenu('duke');
}
function dukeMenu(list) {
  var d = save.duke, ready = masonReady();
  $('menu-layer').textContent = 'Ka Lae'; $('menu-h').textContent = 'Bruddah Duke'; $('menu-sub').textContent = 'Pig trapper · his pen at Ka Lae';
  $('menu-foot').textContent = 'Pigs caught ' + d.caught + ' · in the pen ' + d.pen + ' (they go to the community at sunrise) · sent to the homesteads ' + d.fed;
  if (!ready) list.appendChild(menuRow('Not yet', dukeFill(DL.trust, { t: Math.round(save.trust), need: trustNeed() }), 'Community trust ' + Math.round(save.trust) + '/' + trustNeed(), null));
  list.appendChild(menuRow('Pick up the pigs that keep coming back', 'You shoo the pigs. A pig shooed more than ' + (DUKE.after || 3) + ' times gets picked up on its next shoo.', d.mode === 'wait' ? 'Chosen' : '', d.mode === 'wait' ? 'Chosen' : 'Choose this', d.mode === 'wait', function () { d.mode = 'wait'; persist(); renderMenu(); toast('Bruddah Duke: ' + DL.wait); focusMenu('[data-duke="now"]'); }, 'data-duke', 'wait'));
  list.appendChild(menuRow('Trap them the first time you see them', 'Hold F at any pig and Bruddah Duke traps it right away. Same pay as a shoo.', d.mode === 'now' ? 'Chosen' : '', d.mode === 'now' ? 'Chosen' : 'Choose this', d.mode === 'now', function () { d.mode = 'now'; persist(); renderMenu(); toast('Bruddah Duke: ' + DL.now); focusMenu('[data-duke="wait"]'); }, 'data-duke', 'now'));
  list.appendChild(menuRow('Where the pigs go', 'At sunrise each pig in the pen becomes kālua pig for a homestead pantry (+' + (DUKE.food || 6) + ' food), market money for its fund (+' + (DUKE.fundKC || 15) + ' KC) and manure for its digester (+' + (DUKE.gas || 8) + ' biogas). The homesteads that need it most come first.', '', null));
  return true;
}
// sunrise: the pen goes to the community, neediest homestead first
function dukeSunrise() {
  var d = save.duke, n = d.pen | 0; if (!n) return;
  var open = KH6.filter(function (K) { var h = save.v30.h[K.C.id]; return h && h.open; }), got = {};
  for (var i = 0; i < n; i++) {
    if (!open.length) break;
    open.sort(function (a, b) { var ha = save.v30.h[a.C.id], hb = save.v30.h[b.C.id], pa = save.v29.paid[a.C.id] ? 1 : 0, pb = save.v29.paid[b.C.id] ? 1 : 0; return pa - pb || ha.fund - hb.fund || pantryTotal(ha) - pantryTotal(hb); });
    var K = open[0], h = save.v30.h[K.C.id], s = khState(K.C.id);
    h.p.pork = (h.p.pork | 0) + (DUKE.food || 6); h.fund += DUKE.fundKC || 15; if (khBuilt(s)) s.gas = Math.round((s.gas + (DUKE.gas || 8)) * 100) / 100;
    got[K.C.name] = (got[K.C.name] | 0) + 1;
  }
  if (save.ch4) save.ch4.gas = (save.ch4.gas || 0) + (DUKE.kalaeGas || 4) * n;   // the Ka Lae digester gets manure too
  d.fed += n; d.pen = 0; persist(); refreshHUD(); penVis();
  var list = Object.keys(got).map(function (k) { return k + ' +' + got[k] * (DUKE.food || 6) + ' food, +' + got[k] * (DUKE.fundKC || 15) + ' KC fund'; }).join(' · ') || 'Ka Lae kauhale';
  setTimeout(function () { toast(dukeFill(DL.sunrise, { n: n, s: n === 1 ? '' : 's', list: list })); }, 2600);
}
// chip in to a homestead fund (kauhale menu)
function v30Give(K) { var h = save.v30.h[K.C.id], g = DUKE.give || 10; if (!h || save.coins < g) return; save.coins -= g; h.fund += g; h.given = (h.given | 0) + g; persist(); refreshHUD(); renderMenu(); toast('You gave ' + g + ' KC to the ' + K.C.name + ' homestead fund (' + Math.floor(h.fund) + ' KC)'); focusMenu('[data-hs="give"]'); }
var _talk31 = talk; talk = function (id) { if (id === 'duke') return dukeTalk(); return _talk31(id); };
var _needsTalk31 = needsTalk; needsTalk = function (id) { if (id === 'duke') return !save.duke.met; return _needsTalk31(id); };
var _onSunrise31 = onSunrise; onSunrise = function () { _onSunrise31(); dukeSunrise(); };
penVis();

/* ---- v3.0.4 BIOGAS AND MULCH IN PUNA AND HONOKAʻA: a small community digester with a mulch bin and a methane tank rack near the
 * kupuna yards (Tūtū Malia, Aunty Lehua), so the kupuna jobs don't need the bus to Ka Lae. Clippings go into your stored biogas
 * (the same store as Ka Lae's, which fills the methane tanks); Ka Lae's own digester still drives the Chapter 4 story. ---- */
var BIO = [];
function bioLocal(B, lx, lz) { var c = Math.cos(B.face), s = Math.sin(B.face); return { x: B.x + lx * c + lz * s, z: B.z - lx * s + lz * c }; }
(function buildBioStations() {
  // near the kupuna yards in Puna and Honokaʻa; v3.1: and beside the Kona kauhale (clear of its longhouse, gardens and lawn)
  var list = [['vPuna', 'Puna'], ['vHon', 'Honokaʻa']].map(function (pair) { var K = KUP.filter(function (k) { return k.s.id === pair[0]; })[0]; return K ? { s: K.s, home: K.home, name: pair[1], near: 13, ring: 1 } : null; });
  var KK = khById('kona'); if (KK) list.push({ s: { x: KK.site.x, z: KK.site.z, area: 'kona' }, home: KK.site, name: 'Kona', near: 46, ring: 1.6 });
  list.forEach(function (Q) {
    if (!Q) return; var s = Q.s, area = s.area, Ar = AREAS[area], pair = [null, Q.name]; if (!Ar) return;
    var clear = function (x, z) {
      for (var dx = -5; dx <= 5; dx += 2.5) for (var dz = -3.5; dz <= 3.5; dz += 3.5) if (!walkable(x + dx, z + dz) || blockedAt(x + dx, z + dz) || onRoad(x + dx, z + dz, 3)) return false;
      if (dist(x, z, Q.home.x, Q.home.z) < Q.near) return false;
      for (var id in PLACES) { var q = PLACES[id]; if (q.area !== area) continue; if (dist(x, z, q.x, q.z) < (q.size ? Math.hypot(q.size[0], q.size[2]) / 2 + 7 : 9)) return false; }
      for (var i = 0; i < lawns.length; i++) { var L = lawns[i]; if (L.area === area && Math.abs(x - L.cx) < L.w / 2 + 4 && Math.abs(z - L.cz) < L.d / 2 + 4) return false; }
      return true;
    };
    var spot = null; [[0, -28], [28, 0], [-28, 0], [0, 28], [24, -24], [-24, -24], [24, 24], [-24, 24], [0, -38], [38, 0], [-38, 0], [0, 38]].some(function (o) { var x = s.x + o[0] * Q.ring, z = s.z + o[1] * Q.ring; if (clear(x, z)) { spot = { x: x, z: z }; return true; } return false; });
    if (!spot) spot = { x: s.x + 28 * Q.ring, z: s.z };
    var face = Math.atan2(s.x - spot.x, s.z - spot.z), B = { area: area, name: pair[1], x: spot.x, z: spot.z, face: face };
    var g = new THREE.Group(); g.position.set(spot.x, groundY(spot.x, spot.z), spot.z); g.rotation.y = face;
    var base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 1.3, 16), mat(0x6f7f5a)); base.position.set(-2.4, 0.65, 0); g.add(base);
    var dome = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 10), mat(0x8a9a72)); dome.scale.y = 0.65; dome.position.set(-2.4, 1.3, 0); g.add(dome);
    var pipe = box(1.6, 0.14, 0.14, 0x50565e); pipe.position.set(-0.9, 1.6, 0); g.add(pipe);
    var meter = box(0.4, 0.5, 0.3, 0x2f5d7a); meter.position.set(-0.2, 1.2, 0.2); g.add(meter);
    for (var t = 0; t < 3; t++) { var tk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.95, 10), mat(0x3f6fa0)); tk.position.set(-0.3 + t * 0.6, 0.48, -1.5); g.add(tk); }
    var rack = box(2.2, 0.1, 0.8, 0x6b4a2b); rack.position.set(0.3, 0.05, -1.5); g.add(rack);
    var bin = box(2.3, 1, 1.5, 0x6b4a2b); bin.position.set(2.8, 0.5, 0.2); g.add(bin); var fill = box(2, 0.06, 1.2, 0x3e2c1e); fill.position.set(2.8, 1.02, 0.2); g.add(fill);
    var l1 = label('Biogas digester · ' + pair[1], 9); l1.position.set(-2.4, 3.2, 0); g.add(l1); var l2 = label('Mulch bin', 9); l2.position.set(2.8, 2.4, 0.2); g.add(l2);
    scene.add(freezeG(g)); colliders.push({ x: spot.x, z: spot.z, face: face, hw: 4.3, hd: 2.3, r: 4.8 });
    var P = addPlace('bio_' + area, area, spot.x - Ar.ox, spot.z, face); P.size = [9, 2, 5];
    B.dig = bioLocal(B, -2.4, 3.4); B.mulch = bioLocal(B, 2.8, 3.4); B.tank = bioLocal(B, 0.3, 3.4); B.g = g; BIO.push(B);
  });
})();
function bioConsider(A, consider) {
  BIO.forEach(function (B) {
    if (B.area !== A.id) return; var v = save.v25, bag = save.ch4.bag | 0, per = V5.mulchPer || 30, gas = save.ch4.gas || 0;
    if (!save.ch4.mower) { consider('bioDig', B, B.dig.x, B.dig.z, 2.6, 0.6, 'Biogas digester · ' + B.name + ': grass clippings from mowing go in here', true); return; }
    consider('bioDig', B, B.dig.x, B.dig.z, 2.6, 0.6, bag ? 'Hold F to empty ' + bag + ' clippings into the digester (biogas for methane tanks)' : 'Biogas digester · ' + B.name + ' · stored biogas ' + Math.floor(gas) + '. Mow grass to fill your bag.', !bag);
    consider('bioMulch', B, B.mulch.x, B.mulch.z, 2.6, 0.8, bag >= per ? (v.mulch >= (V5.mulchMax || 6) ? 'Your mulch bags are full (' + v.mulch + ')' : 'Hold F to make a bag of mulch from ' + per + ' clippings') : 'Mulch bin: ' + per + ' clippings make a bag (you have ' + bag + ')', bag < per || v.mulch >= (V5.mulchMax || 6));
    if ((save.ch4.stage | 0) >= 1) { var tg = V5.tankGas || 20, need = tg + (machineBuilt() ? 5 : 0);
      consider('bioTank', B, B.tank.x, B.tank.z, 2.4, 0.9, v.tanks >= (V5.tankMax || 3) ? 'You are carrying ' + v.tanks + ' methane tanks (full)' : gas >= need ? 'Hold F to fill a methane tank (' + tg + ' biogas)' : 'Methane tanks: ' + tg + ' biogas each (stored ' + Math.floor(gas) + ')', v.tanks >= (V5.tankMax || 3) || gas < need); }
  });
}
function bioAct(t) {
  var B = t.obj, v = save.v25, gy2 = function () { return groundY(B.x, B.z) + 1.2; };
  if (t.type === 'bioDig') { var n = save.ch4.bag | 0; if (!n) return true; var gas = n * C4.gasPer; save.ch4.bag = 0; save.ch4.gas = Math.round(((save.ch4.gas || 0) + gas) * 10) / 10; v.bioFed = (v.bioFed | 0) + n;
    burst(B.dig.x, gy2(), B.dig.z, 14); toast('Clippings in at ' + B.name + '! Biogas +' + Math.round(gas) + ' (stored ' + Math.floor(save.ch4.gas) + ')'); persist(); clipHUD(); refreshHUD(); return true; }
  if (t.type === 'bioMulch') { if ((save.ch4.bag | 0) < (V5.mulchPer || 30) || v.mulch >= (V5.mulchMax || 6)) return true; save.ch4.bag -= (V5.mulchPer || 30); v.mulch++; burst(B.mulch.x, gy2(), B.mulch.z, 8); toast('A bag of mulch! (' + v.mulch + ')'); persist(); clipHUD(); refreshHUD(); return true; }
  if (t.type === 'bioTank') { var tg = V5.tankGas || 20; if (v.tanks >= (V5.tankMax || 3) || (save.ch4.gas || 0) < tg + (machineBuilt() ? 5 : 0)) return true; save.ch4.gas -= tg; v.tanks++; toast('Methane tank filled (' + v.tanks + ')'); persist(); clipHUD(); refreshHUD(); return true; }
  return false;
}
/* ============================== v3.1 ARCHIVE ART, PAPAKŌLEA AND KONA ============================== */
// The KHPA archive's art and maps (art.js, captions and sources in story.js archiveArt): a gallery in the Reading Room, boards outside
// it and at the learning centers (every Hale Kula, and the Kona hale waʻa), each opening the viewer. Papakōlea, the green sand beach
// east of Ka Lae. Kona, once the monorail runs there: kayaking, sailing, go-karts and fishing (kona-fun.js), and its own kauhale.
var ART31 = (STORY && STORY.archiveArt) || [], KCF = (STORY && STORY.kona) || {}, ARB = [], artList = [], artI = 0, v31T = 0;   // board textures come from artTex (v2.7)
function v31Norm() {
  var v = save.v31; if (!v || typeof v !== 'object') v = save.v31 = {}; if (!Array.isArray(v.art)) v.art = []; v.gsb = v.gsb | 0;
  var k = save.kona; if (!k || typeof k !== 'object') k = save.kona = {}; k.visited = !!k.visited; k.told = !!k.told;
  ['best', 'cleared', 'plays', 'medals'].forEach(function (f) { if (!k[f] || typeof k[f] !== 'object') k[f] = {}; });
  k.fishDay = k.fishDay == null ? -1 : k.fishDay | 0; k.fishKept = k.fishKept | 0;
}
v31Norm();
function artOf(id) { return (window.KHPA_ART || {})[id] || null; }
function artItems(where) { return ART31.filter(function (a) { return artOf(a.id) && (!where || (a.where || []).indexOf(where) >= 0); }); }
// the viewer: one picture at a time, with prev / next, zoom, its caption and sources; the first look at each pays a little KC
function openArt(list, i) { artList = list && list.length ? list : artItems(); artI = clamp(i | 0, 0, artList.length - 1); if (!artList.length) return; renderArt(); openOverlay('artv'); setTimeout(function () { $('artv-close').focus(); }, 30); }
function renderArt() {
  var A = artList[artI], im = artOf(A.id); if (!im) return;
  $('artv-h').textContent = A.title; $('artv-meta').textContent = A.meta || '';
  var img = $('artv-img'); img.src = im.uri; img.alt = im.alt || A.title; img.width = im.w; img.height = im.h;
  $('artv-wrap').classList.remove('zoom'); $('artv-zoom').textContent = 'Zoom in'; $('artv-zoom').setAttribute('aria-pressed', 'false'); $('artv-wrap').scrollTop = 0;
  $('artv-text').textContent = A.text || '';
  var src = $('artv-src'); src.innerHTML = ''; if ((A.sources || []).length) { src.appendChild(document.createTextNode('Sources: ')); A.sources.forEach(function (sr, i) { if (i) src.appendChild(document.createTextNode(' · ')); var a = document.createElement('a'); a.href = sr.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = sr.label; src.appendChild(a); }); }
  else src.textContent = 'From the KHPA archive.';
  $('artv-n').textContent = 'Picture ' + (artI + 1) + ' of ' + artList.length; $('artv-prev').disabled = $('artv-next').disabled = artList.length < 2;
  if (save.v31.art.indexOf(A.id) < 0) { save.v31.art.push(A.id); save.coins += A.kc || 2; persist(); refreshHUD(); toast('New in your archive: ' + A.title + ' · +' + (A.kc || 2) + ' KC'); }
}
function artStep(d) { if (artList.length < 2) return; artI = (artI + d + artList.length) % artList.length; renderArt(); }
function closeArt() { closeOverlay('artv'); if (openSet.reading) renderArtList(); if (openSet.reading) setTimeout(function () { var b = document.querySelector('#rr-art .rr-item'); if (b) b.focus(); }, 30); }
$('artv-prev').addEventListener('click', function () { artStep(-1); });
$('artv-next').addEventListener('click', function () { artStep(1); });
$('artv-close').addEventListener('click', closeArt);
$('artv-zoom').addEventListener('click', function () { var w = $('artv-wrap'), z = !w.classList.contains('zoom'); w.classList.toggle('zoom', z); this.textContent = z ? 'Zoom out' : 'Zoom in'; this.setAttribute('aria-pressed', z ? 'true' : 'false'); });
// the Reading Room lists the art and maps under the documents
function renderArtList() {
  var box0 = $('rr-art'); if (!box0) return; box0.innerHTML = ''; var L = artItems('reading');
  L.forEach(function (A, i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'rr-item';
    var left = document.createElement('span'), t = document.createElement('b'), sm = document.createElement('small'); t.textContent = A.title; sm.textContent = A.meta || ''; left.appendChild(t); left.appendChild(sm);
    var chk = document.createElement('span'); chk.className = 'chk'; chk.textContent = save.v31.art.indexOf(A.id) >= 0 ? 'Seen ✓' : 'Look';
    b.appendChild(left); b.appendChild(chk); b.addEventListener('click', function () { openArt(L, i); }); box0.appendChild(b);
  });
  $('rr-art-h').hidden = !L.length;
}
var _renderReadingList31 = renderReadingList; renderReadingList = function () { _renderReadingList31(); renderArtList(); };
// picture boards: two posts, a frame and the picture (a texture from art.js), facing the same way as the building beside them
function artBoard(p, cands, id, where, title) {
  var im = artOf(id); if (!im || !p) return null; var face = p.face || 0, A = areaAt(p.x).id, spot = null;
  var clear = function (q) {
    if (!walkable(q.x, q.z) || blockedAt(q.x, q.z) || onRoad(q.x, q.z, 1.5)) return false;
    var st = { x: q.x + Math.sin(face) * 2.4, z: q.z + Math.cos(face) * 2.4 }; if (!walkable(st.x, st.z) || blockedAt(st.x, st.z)) return false;
    for (var i = 0; i < ARB.length; i++) if (dist(q.x, q.z, ARB[i].x, ARB[i].z) < 5) return false;
    return true;
  };
  cands.some(function (o) { var q = at(p, o[0], o[1]); if (clear(q)) { spot = q; return true; } return false; }); if (!spot) spot = at(p, cands[0][0], cands[0][1]);
  var g = new THREE.Group(); g.position.set(spot.x, groundY(spot.x, spot.z), spot.z); g.rotation.y = face;
  [-1.35, 1.35].forEach(function (x) { var post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.9, 6), mat(0x5b4028)); post.position.set(x, 1.45, 0); g.add(post); });
  var ar = im.w / im.h, bw = ar >= 1.3 ? 2.5 : 1.9 * ar, bh = ar >= 1.3 ? 2.5 / ar : 1.9;
  var fr = box(bw + 0.24, bh + 0.24, 0.1, 0x3a2a1e); fr.position.set(0, 2.3, 0); g.add(fr);
  var pic = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ map: artTex(id) })); pic.position.set(0, 2.3, 0.06); g.add(pic);
  var lb = label(title, 12); lb.position.y = 4.3; g.add(lb);
  scene.add(freezeG(g)); colliders.push({ x: spot.x, z: spot.z, face: face, hw: 1.5, hd: 0.3, r: 1.6 });
  var B = { id: id, where: where, area: A, x: spot.x, z: spot.z, face: face, sx: spot.x + Math.sin(face) * 2.2, sz: spot.z + Math.cos(face) * 2.2, title: title, g: g };
  ARB.push(B); return B;
}
(function buildArtBoards() {
  artBoard(PLACES.readingRoom, [[-8.8, 6], [-8.8, 2], [8.8, 6], [8.8, 2]], 'buggy', 'reading', 'Archive art and maps');   // v3.4: the side away from the Attorney General, so talking to him isn't crowded
  KH6.forEach(function (K) { if (K.school) artBoard(K.school, [[6.6, 5.4], [-6.6, 5.4], [7.4, 1]], 'surveyMap', 'kula', 'Map · Island of Hawaiʻi'); });
  if (PLACES.kalSchool) artBoard(PLACES.kalSchool, [[7, 5.6], [-7, 5.6], [8, 1]], 'waa', 'kula', 'Waʻa kaulua');
  if (PLACES.konaSail) artBoard(PLACES.konaSail, [[-8, 3], [8, 3], [-8, -1]], 'waa', 'kona', 'Waʻa kaulua');
})();
// Papakōlea: the green sand beach (terrain in kalH / gsbH). Down the trail from the rim; the first visit pays a little and opens the note.
var GSB31 = (function () {
  var ox = AREAS.kalae.ox, c = { x: ox + GSB.x, z: GSB.z }, b = { x: c.x - GSB.sx * 8, z: c.z - GSB.sz * 8 }, top = { x: c.x + GSB.tx * (GSB.R + 20) + GSB.sx * 4, z: c.z + GSB.tz * (GSB.R + 20) + GSB.sz * 4 };
  var sg = signPost(top, 'Papakōlea · Green Sand Beach trail', 18);
  // a scatter of olivine glints on the sand
  var gm = new THREE.MeshBasicMaterial({ color: 0x8fbf4a }), gr = new THREE.Group(), r = mulberry32(214);
  for (var i = 0; i < 26; i++) { var a = r() * 6.283, d = 3 + r() * (GSB.R - 7), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (groundY(x, z) < 0.6) continue; var m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 5, 4), gm); m.position.set(x, groundY(x, z) + 0.04, z); gr.add(m); }
  scene.add(freezeG(gr));
  return { c: c, beach: b, top: top, sign: sg };
})();
function gsbIn(x, z) { return dist(x, z, GSB31.c.x, GSB31.c.z) < GSB.R; }
// Kona games
function fishDay() { var k = save.kona; if (k.fishDay !== (save.day | 0)) { k.fishDay = save.day | 0; k.fishKept = 0; } }
function fishLeft() { fishDay(); return Math.max(0, ((KCF.fish || {}).keep || 3) - save.kona.fishKept); }
function konaOpen() { return !!(window.KonaFun && window.KonaFun.isOpen()); }
function openKona(g) {
  if (!window.KonaFun) { toast('Kona games are still loading'); return; }
  window.KonaFun.open({ game: g, cfg: KCF, progress: save.kona, keepLeft: fishLeft,
    onStart: function (gm) { var fee = (KCF[gm] || {}).fee | 0; if (save.coins < fee) return 'Renting costs ' + fee + ' KC. You have ' + save.coins + ' KC.'; if (fee) save.coins -= fee; save.kona.plays[gm] = (save.kona.plays[gm] | 0) + 1; persist(); refreshHUD(); return true; },
    onResult: konaResult, onClose: function () { keys = {}; refreshHUD(); } });
}
function konaResult(g, r) {
  var k = save.kona, c = KCF[g] || {}, out = [], kc = 0;
  aiAdd(-(KCF.ai || 4));
  if (g === 'fish') {
    fishDay(); var n = Math.min(r.kept | 0, fishLeft());
    if (n > 0) { save.bag['kona-fish'] = (save.bag['kona-fish'] | 0) + n; k.fishKept += n; out.push(n + ' Fresh Fish in your Bag: eat one with E when you are pōloli.');
      if (!k.cleared.fish) { k.cleared.fish = true; kc += c.first || 10; out.push('Your first fish off the Kailua Pier: +' + (c.first || 10) + ' KC.'); } }
    if (r.trash) out.push('Mahalo for taking trash out of the ocean.');
  } else if (r.won) {
    if (!k.cleared[g]) { k.cleared[g] = true; kc += c.first || 0; out.push('First time: +' + (c.first || 0) + ' KC.'); } else if (c.again) { kc += c.again; out.push('+' + c.again + ' KC.'); }
    if (g === 'kayak' && r.respect && c.respect) { kc += c.respect; out.push('You gave the honu and naiʻa room: +' + c.respect + ' KC.'); }
    if (g === 'kart' && r.medal) { var m = (c.kc || {})[r.medal] | 0; kc += m; k.medals[r.medal] = (k.medals[r.medal] | 0) + 1; out.push(r.medal.charAt(0).toUpperCase() + r.medal.slice(1) + ' medal: +' + m + ' KC.'); }
  }
  if (r.record) out.push('A new best time!');
  out.push('ʻAi −' + (KCF.ai || 4) + ' (hungry work).');
  if (kc) save.coins += kc; if (!save.notes.kona) pendingNote = 'kona';
  persist(); refreshHUD(); return out;
}
var KONA_VERB = { kayak: 'rent a kayak', sail: 'sail the waʻa kaulua with the crew', kart: 'rent a go-kart', fish: 'fish off the pier' };
function v31Consider(A, consider) {
  ARB.forEach(function (B) { if (B.area === A.id && dist(px, pz, B.x, B.z) < 30) consider('archArt', B, B.sx, B.sz, 3, 0.3, 'Hold F to look at the ' + (B.where === 'reading' ? 'KHPA archive art and maps' : B.title.toLowerCase().indexOf('map') === 0 ? 'map of the Island of Hawaiʻi' : 'waʻa kaulua picture')); });
  if (A.id === 'kalae' && dist(px, pz, GSB31.c.x, GSB31.c.z) < GSB.R + 6) consider('gsb', GSB31, GSB31.beach.x, GSB31.beach.z, 7, 0.4, 'Hold F to look at the green sand · Papakōlea');
  if (A.id === 'kona') ['kayak', 'sail', 'kart', 'fish'].forEach(function (g) {
    var S = KONA.spots[g]; if (!S || dist(px, pz, S.x, S.z) > 20) return; var c = KCF[g] || {}, fee = c.fee | 0, poor = save.coins < fee;
    var extra = g === 'fish' ? (fishLeft() ? ' · ' + fishLeft() + ' to keep today' : ' · you have kept enough for today (catch and release)') : fee ? ' (' + fee + ' KC)' : ' (free)';
    consider('konaFun', (KONA.fx || (KONA.fx = {}))[g] || (KONA.fx[g] = { g: g }), S.x, S.z, 4.2, 0.5, poor ? (c.name || g) + ': renting costs ' + fee + ' KC (you have ' + save.coins + ')' : 'Hold F to ' + KONA_VERB[g] + extra, poor);
  });
}
function v31Act(t) {
  if (t.type === 'archArt') { var B = t.obj, L = artItems(B.where), i = 0; L.forEach(function (a, k) { if (a.id === B.id) i = k; }); openArt(L, i); return true; }
  if (t.type === 'gsb') { openNote('papakolea'); return true; }
  if (t.type === 'konaFun') { openKona(t.obj.g); return true; }
  return false;
}
function konaZone(x, z) {
  var ox = KONA_OX, lx = x - ox, near = function (id, r) { var p = PLACES[id]; return p && dist(x, z, p.x, p.z) < r; };
  if (lx > KPIER.x - KPIER.w - 2 && lx < KPIER.x + KPIER.w + 2 && z < konaCoast(KPIER.x) + 8) return 'Kona · Kailua Pier';
  if (near('konaKayak', 22)) return 'Kona · Kailua Bay · kayaks'; if (near('konaSail', 22)) return 'Kona · Hale waʻa';
  if (Math.abs(lx - KART.x) < KART.w + 10 && Math.abs(z - KART.z) < KART.d + 10) return 'Kona · Kona Kart Track';
  if (z < konaCoast(lx) + 14) return 'Kona · Kailua Bay'; if (z < konaCoast(lx) + 60) return 'Kona · Aliʻi Drive';
  return 'Kona · toward Hualālai';
}
var _zoneName31 = zoneName; zoneName = function (x, z) {
  var A = areaAt(x).id; if (A === 'kalae' && dist(x, z, GSB31.c.x, GSB31.c.z) < GSB.R + 10) return 'Ka Lae · Papakōlea · Green Sand Beach';
  if (A === 'kona') return v29Zone(x, z) || v26Zone(x, z) || konaZone(x, z);   // the older zones fall through to Puna's
  if (A === 'office') { var lx = x - OFF_OX; return 'KHPA Office · ' + (z > 0 ? 'Lobby' : lx < 0 ? 'Minister of Foreign Affairs' : 'Attorney General'); }   // v3.4
  return _zoneName31(x, z);
};
// every second: Kona opens with the monorail, the first visit to Kona and to Papakōlea
function v31Tick(dt) {
  v31T -= dt; if (v31T > 0) return; v31T = 1; var A = areaAt(px).id, k = save.kona, free = !cs && !blocked();
  if (save.v29 && save.v29.built && !k.told && free) { k.told = true; persist(); toast(KCF.open || 'The monorail runs to Kona now'); }
  if (A === 'kona' && !k.visited && free) { k.visited = true; k.told = true; persist(); refreshHUD(); roosterSay(KCF.arrive || 'Kona!', true, true); }
  if (A === 'kalae' && !save.v31.gsb && free && gsbIn(px, pz)) { var P = KCF.papakolea || {}; save.v31.gsb = 1; save.coins += P.kc || 5; persist(); refreshHUD(); toast('Papakōlea, the green sand beach · +' + (P.kc || 5) + ' KC'); roosterSay(P, true, true); if (!save.notes.papakolea) pendingNote = 'papakolea'; }
}
var _v30Tick31 = v30Tick; v30Tick = function (dt) { _v30Tick31(dt); v31Tick(dt); };
/* ============================== v3.2 MOA FIGHT: a real-time 3D fighter at the Hilo Moa Gym ============================== */
// The gym door and Coach Kimo now offer Moa Fight (real-time, moa-fight.js) and Classic Moa Smash (turn-based, moa-battle.js).
// Moa Fight against the CPU first: Coach Kimo's Big Moku at a level that goes up as you beat it (1 to 9), or practice with any moa
// you own. A first win at each level pays KC; a win at level `featherLvl` or higher earns the Hilo Feather (if Classic hasn't
// already). Coach Kimo's daily silver is shared with Classic. Crew-room fights come next (the simulation is input-driven for that).
var MFC = (STORY && STORY.fight) || {};
function mfNorm() { var f = save.mf; if (!f || typeof f !== 'object') f = save.mf = {}; f.wins = f.wins | 0; f.losses = f.losses | 0; f.best = f.best | 0; f.lvl = clamp(f.lvl | 0 || (MFC.startLvl || 2), 1, 9); if (!f.first || typeof f.first !== 'object') f.first = {}; }
mfNorm();
function mfOpen() { return !!(window.MoaFight && window.MoaFight.isOpen()); }
function mfRoster() { var o = ['rooster']; ['kalakoa', 'lava'].forEach(function (id) { if (save.moa.owned[id]) o.push(id); }); if (save.mf.best >= 1) o.push('bigMoku'); return o; }
var _openGymClassic = openGym;
openGym = function () { if (!window.MoaFight) return _openGymClassic(); moaUnlocks(); keys = {}; openMenu('moaPick'); };
function mfMenu(list) {
  var f = save.mf, L = f.lvl;
  $('menu-layer').textContent = 'Banyan Drive · Hilo'; $('menu-h').textContent = 'Hilo Moa Gym'; $('menu-sub').textContent = 'Friendly moa battles: nobody gets hurt';
  $('menu-foot').textContent = 'Moa Fight: ' + f.wins + ' win' + (f.wins === 1 ? '' : 's') + (f.best ? ' · best: beat Big Moku at level ' + f.best : '') + ' · Classic: ' + (save.moa.wins | 0) + ' win' + ((save.moa.wins | 0) === 1 ? '' : 's');
  list.appendChild(menuRow('Moa Fight · Coach Kimo\'s Big Moku', 'New! Real-time: run, jump, attack and block on a floating island above Hilo Bay. Knock Big Moku off the stage three times. Nobody gets hurt: a moa knocked off floats back on a cloud.', 'Level ' + L + ' of 9', 'Fight', false, function () { mfStart('gym'); }, 'data-mf', 'gym'));
  list.appendChild(menuRow('Moa Fight · practice', 'Pick any moa you have and practise against the CPU. No rewards, no pressure.', mfRoster().length + ' moa', 'Practice', false, function () { mfStart('practice', 'island'); }, 'data-mf', 'practice'));
  list.appendChild(menuRow('Moa Fight · the Quarry', 'New! Energy battles in an old rock quarry: Spark Shots you can send back, Sunrise Beams, beam clashes, rock pillars that crumble and craters everywhere. Against the CPU, no rewards.', 'Energy arena', 'Fight', false, function () { mfStart('practice', 'quarry'); }, 'data-mf', 'quarry'));   // v5.0
  if (L > 1) list.appendChild(menuRow('Make Big Moku easier', 'Coach Kimo turns Big Moku down a level (to ' + (L - 1) + '). Beat it to go back up.', '', 'Easier', false, function () { f.lvl = Math.max(1, f.lvl - 1); persist(); renderMenu(); focusMenu('[data-mf="easier"]'); }, 'data-mf', 'easier'));
  list.appendChild(menuRow('Classic Moa Smash', 'The turn-based battles: Attack, Block or Super each turn, the four trainers and the KC power-up stand.', save.moa.badge ? 'Hilo Feather ✓' : '', 'Play Classic', false, function () { closeOverlay('menu'); menuKind = null; _openGymClassic(); }, 'data-mf', 'classic'));
  return true;
}
var _v26RenderMenu32 = v26RenderMenu; v26RenderMenu = function (list) { if (menuKind === 'moaPick') return mfMenu(list); return _v26RenderMenu32(list); };
function mfStart(mode, arena) {   // (v5.0 arena: 'island' or 'quarry'; remembered for practice and for asking crew mates)
  closeOverlay('menu'); menuKind = null; keys = {}; if (document.exitPointerLock) document.exitPointerLock();
  var R = mfRoster(), me = mode === 'gym' ? 'rooster' : (R.indexOf(save.moa.pick) >= 0 ? save.moa.pick : 'rooster');
  MoaFight.open({ cfg: MFC, sounds: save.sounds !== false, mode: mode, me: me, foe: 'bigMoku', cpuLevel: mode === 'gym' ? save.mf.lvl : (MFC.practiceLvl || 3), foeTrainer: mode === 'gym' ? 'Coach Kimo · level ' + save.mf.lvl : 'practice', roster: R,
    title: mode === 'gym' ? 'Moa Fight · Hilo Moa Gym' : arena === 'quarry' ? 'Moa Fight · the Quarry' : 'Moa Fight · practice', arena: mode === 'gym' ? 'island' : (arena || save.mf.arena || 'island'),
    onArena: function (id) { save.mf.arena = id; persist(); }, onResult: mfResult, onClose: function () { keys = {}; persist(); refreshHUD(); } });
  if (mode !== 'gym' && arena) { save.mf.arena = arena; persist(); }
}
function mfResult(r) {
  var f = save.mf, lines = [], kc = 0, L = r.cpuLevel | 0, day = save.day | 0, pays = MFC.firstKC || [0, 8, 10, 12, 15, 18, 22, 26, 32, 40];
  if (r.won) f.wins++; else if (!r.tie) f.losses++;
  if (aiOn()) { aiAdd(-(MFC.ai || 6)); lines.push('ʻAi −' + (MFC.ai || 6) + ' (hungry work).'); }
  if (r.won && r.mode === 'gym') {
    var hadBM = f.best >= 1;
    if (!f.first[L]) { f.first[L] = true; kc += pays[L] | 0; lines.push('First win at level ' + L + ': +' + (pays[L] | 0) + ' KC.'); }
    f.best = Math.max(f.best, L);
    if (L >= (MFC.featherLvl || 6) && !save.moa.badge) { save.moa.badge = true; crewBadge('feather'); lines.push('Coach Kimo gives you the Hilo Feather badge!'); }
    if (save.moa.silverDay !== day) { var sv = (V5.moa && V5.moa.daySilver) || 1; save.moa.silverDay = day; save.silver = (save.silver | 0) + sv; lines.push('Coach Kimo pays ' + silverText(sv) + ' for today\'s win.'); }
    if (L === f.lvl && f.lvl < 9) { f.lvl++; lines.push('Next time Big Moku fights at level ' + f.lvl + '.'); }
    if (!hadBM) lines.push('Big Moku joins your practice roster.');
  }
  if (r.mode === 'net') { f.crew = (f.crew | 0) + (r.won ? 1 : 0); if (r.won && f.crewDay !== day) { f.crewDay = day; var ck = MFC.crewKC || 5; kc += ck; lines.push('Crew fight win: +' + ck + ' KC (once a day).'); } }   // v3.3
  if (r.won) setTimeout(function () { roosterQuip('moaWin', null, true); }, 600);
  save.coins += kc; persist(); refreshHUD(); return lines;
}
/* ============================== v3.3 MOA FIGHT ONLINE: real-time fights in crew rooms ============================== */
// Ask a crew mate in your crew room for a Moa Fight; they answer with two buttons (no typing). The ask and the answer go over the
// crew room; the fight itself gets its own two-player channel so the rest of the room isn't flooded. Both games run the fight and
// only inputs travel (moa-fight.js rollback netcode, CrewNet event 'mf', under 8 messages a second each). Nicknames only. Each side
// picks its own moa (red side: the one who asked). A win pays the crew battle KC once a game day (shared with nothing else).
var mfNet = { ask: null, inv: null, bid: '', foe: '', side: 0, conn: null }, invKind = 'moa';
function mfPick() { var R = mfRoster(); return R.indexOf(save.moa.pick) >= 0 ? save.moa.pick : 'rooster'; }
function mfVer() { var s = JSON.stringify(MFC || {}), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (window.MoaFight ? MoaFight.VERSION : 'x') + '.' + (h >>> 0).toString(36); }   // both games must fight by the same rules
function mfBtn(m) {
  var b = document.createElement('button'); b.type = 'button'; b.className = 'btn alt rm-mf'; b.textContent = 'Moa Fight'; b.setAttribute('aria-label', 'Ask ' + m.nick + ' for a real-time Moa Fight');
  b.addEventListener('click', function () { mfAsk(m.id); }); return b;
}
function mfAsk(id) {
  if (!room.on || !room.peers[id] || !window.MoaFight) return; var t = performance.now(); if (mfNet.ask && t - mfNet.ask.t < 8000) { toast('Waiting for an answer…'); return; }
  var bid = Math.random().toString(36).slice(2, 10), moa = mfPick(), ar = save.mf.arena === 'quarry' ? 'quarry' : 'island'; mfNet.ask = { to: id, bid: bid, t: t, moa: moa, arena: ar };
  roomSend('mf', { k: 'ask', to: id, bid: bid, moa: moa, ver: mfVer(), arena: ar }); toast('You asked ' + room.peers[id].nick + ' for a Moa Fight' + (ar === 'quarry' ? ' in the Quarry' : ''));   // v5.0 your last arena
}
function mfInvite(q, p) {
  var el = $('moa-invite'), busy = !el || mfOpen() || (window.MoaBattle && MoaBattle.isOpen()) || !el.hidden || !window.MoaFight;
  if (busy || p.ver !== mfVer()) { roomSend('mf', { k: 'no', to: p.id, bid: p.bid, why: !busy ? 'ver' : 'busy' }); return; }
  invKind = 'mf'; mfNet.inv = { from: p.id, bid: p.bid, moa: String(p.moa || ''), t: performance.now(), arena: p.arena === 'quarry' ? 'quarry' : 'island' };
  $('moa-inv-t').textContent = q.nick + ' wants a Moa Fight (real-time)' + (mfNet.inv.arena === 'quarry' ? ' in the Quarry' : '') + '!'; el.hidden = false; setTimeout(function () { $('moa-inv-yes').focus(); }, 30);
  clearTimeout(mfNet.invT); mfNet.invT = setTimeout(function () { if (mfNet.inv && mfNet.inv.bid === p.bid) mfAnswer(false); }, 20000);
}
function mfAnswer(yes) {
  var I = mfNet.inv; $('moa-invite').hidden = true; mfNet.inv = null; invKind = 'moa'; if (!I || !room.on) return;
  if (!yes) { roomSend('mf', { k: 'no', to: I.from, bid: I.bid }); return; }
  var me = mfPick(); roomSend('mf', { k: 'yes', to: I.from, bid: I.bid, moa: me, ver: mfVer() });
  mfStartNet(I.from, I.bid, 1, [I.moa, me], I.arena);
}
var _moaInvite33 = moaInvite; moaInvite = function (q, p) { if (mfNet.inv) { roomSend('moa', { k: 'no', to: p.id, bid: p.bid }); return; } invKind = 'moa'; _moaInvite33(q, p); };
var _moaAnswer33 = moaAnswer; moaAnswer = function (yes) { if (invKind === 'mf') return mfAnswer(yes); return _moaAnswer33(yes); };
function mfStartNet(foeId, bid, side, picks, arena) {
  var q = room.peers[foeId], N = roomNet(); if (!q || !window.MoaFight || !N) return;
  picks = picks.map(function (id) { return MoaFight.FIGHTERS[id] ? id : 'rooster'; });
  mfNet.bid = bid; mfNet.foe = foeId; mfNet.side = side; keys = {}; if (document.exitPointerLock) document.exitPointerLock();
  var nick = save.crew.nick || 'You', nicks = side === 0 ? [nick, q.nick] : [q.nick, nick];
  // the fight's own channel (just the two of you)
  N.connect({ code: 'F' + bid, me: { id: room.id, nick: nick, color: save.crew.color || '', host: false }, onPresence: function () {}, onStatus: function () {},
    onMessage: function (ev, p) { if (ev === 'mf' && p && p.bid === mfNet.bid && p.id === mfNet.foe && window.MoaFight) MoaFight.netMsg(p); } })
    .then(function (conn) { if (mfNet.bid !== bid) { conn.leave(); return; } mfNet.conn = conn; }, function () {});
  MoaFight.open({ cfg: MFC, sounds: save.sounds !== false, mode: 'net', backLabel: 'Back to the crew room',
    net: { side: side, fighters: picks, nicks: nicks, arena: arena === 'quarry' ? 'quarry' : 'island', send: function (msg) { if (!mfNet.conn || mfNet.bid !== bid) return; msg.to = foeId; msg.bid = bid; msg.id = room.id; try { var r = mfNet.conn.send('mf', msg); if (r && r.catch) r.catch(function () {}); } catch (e) {} } },
    onResult: mfResult, onClose: function () { var c = mfNet.conn; setTimeout(function () { if (c) c.leave(); }, 600); mfNet.conn = null; mfNet.bid = ''; mfNet.foe = ''; keys = {}; persist(); refreshHUD(); } });
}
function mfMessage(q, p) {
  if (p.to !== room.id || typeof p.bid !== 'string' || p.bid.length > 12) return;
  if (p.k === 'ask') mfInvite(q, p);
  else if (p.k === 'yes' && mfNet.ask && mfNet.ask.bid === p.bid && mfNet.ask.to === p.id) { var A = mfNet.ask; mfNet.ask = null; if (p.ver !== mfVer()) { toast(q.nick + ' has a different version of the game. Both reload, then try again.'); return; } mfStartNet(p.id, p.bid, 0, [A.moa, String(p.moa || '')], A.arena); }
  else if (p.k === 'no' && mfNet.ask && mfNet.ask.bid === p.bid) { mfNet.ask = null; toast(p.why === 'ver' ? q.nick + ' has a different version of the game. Both reload, then try again.' : q.nick + ' says no thanks, maybe later'); }
}
var _roomMessage33 = roomMessage; roomMessage = function (ev, p) {
  if (ev === 'mf') { if (!room.on || !p || typeof p !== 'object' || p.id === room.id) return; var q = room.peers[p.id]; if (q) mfMessage(q, p); return; }
  return _roomMessage33(ev, p);
};
/* ============================== v3.4 KHPA OFFICE INSIDE ============================== */
// Walk in through the door on Keawe St (the room itself is built near the top, `officeWorld`). The Minister of Foreign Affairs
// welcomes you to his country (the first time, in the lobby; after that in his office, with the Aloha Stamp Book). The Attorney
// General (the Reading Room's keeper, the same person) has his office here too: whenever you are inside the KHPA Office he is at his
// desk, and he gives advice on keeping your licenses in order. The counter does Registration & Licensing and now renewals. The photo
// booth draws your ID photo (no camera is used). The Community Opportunities board lists things to do in the game and posts from
// KHPA. On the road, when the popo pull you over, Rooster says to go see the AG. All game fiction; certificates are game certificates.
var V34 = (STORY && STORY.v34) || { term: 30, warn: 5, renew: { op: 8, veh: 5, ves: 5, biz: 10 }, stampKC: 3, stamps: [], minister: { hello: ['Aloha!'] }, ag: { hello: ['Aloha.'], popo: [], tips: [] }, photo: { bgs: [], poses: [] }, community: [] };
var LIC = ['op', 'veh', 'ves', 'biz'], AG_HOME = null, OPPS = { remote: [], tried: false, armed: '' }, IDP = { bg: 'blue', pose: 'smile', shot: false };
function v34Norm() {
  var v = save.v34; if (!v || typeof v !== 'object') v = save.v34 = {};
  v.welcomed = !!v.welcomed; v.seeAg = !!v.seeAg; v.agMet = !!v.agMet; v.tip = v.tip | 0; v.hi = v.hi | 0; v.visits = v.visits | 0;
  if (!Array.isArray(v.stamps)) v.stamps = []; if (!v.been || typeof v.been !== 'object') v.been = {}; if (!v.warned || typeof v.warned !== 'object') v.warned = {};
  if (!v.photo || typeof v.photo !== 'object' || typeof v.photo.bg !== 'string') v.photo = null;
  var sv = save.svc, day = save.day | 0, term = V34.term || 30; if (!sv.exp || typeof sv.exp !== 'object') sv.exp = {};
  LIC.forEach(function (k) { if (licHeld(k) && typeof sv.exp[k] !== 'number') sv.exp[k] = day + term; });   // licenses from before v3.4: a full term from now
}
/* ---- license upkeep (game certificates) ---- */
function licHeld(k) { return k === 'biz' ? !!(save.biz && save.biz.cert) : !!(save.svc && save.svc[k]); }
function licLeft(k) { if (!licHeld(k)) return null; var e = save.svc && save.svc.exp ? save.svc.exp[k] : null; return typeof e === 'number' ? e - (save.day | 0) : 999; }   // game days left; 0 or less: lapsed
function licValid(k) { var l = licLeft(k); return l !== null && l > 0; }
function licName(k) { var S = (V28.services || {})[k]; return k === 'biz' ? 'Merchandise License' : S ? S.name : k; }
function licDue(k) { var l = licLeft(k); return l !== null && l <= (V34.warn || 5); }   // lapsing soon, or lapsed: time to renew
function licIssue(k) { if (!save.svc.exp || typeof save.svc.exp !== 'object') save.svc.exp = {}; save.svc.exp[k] = (save.day | 0) + (V34.term || 30); }
function licRenew(k) {
  if (!licHeld(k)) return false; var price = (V34.renew || {})[k] | 0;
  if (save.coins < price) { toast('Renewing the ' + licName(k) + ' costs ' + price + ' KC'); return false; }
  save.coins -= price; var day = save.day | 0, e = save.svc.exp[k]; save.svc.exp[k] = Math.max(typeof e === 'number' ? e : day, day) + (V34.term || 30); delete save.v34.warned[k];
  persist(); refreshHUD(); toast(licName(k) + ' renewed: valid to game day ' + (save.svc.exp[k] + 1) + ' (in the game)');
  if ((k === 'op' || k === 'veh') && motorMower()) toast('Your mower has its motor back');
  return true;
}
function licStatus(k) {   // one line for a license: valid to when, lapsing, lapsed, or not held
  var l = licLeft(k), e = save.svc && save.svc.exp ? save.svc.exp[k] : 0;
  if (l === null) return 'Not held.';
  if (l <= 0) return 'Lapsed on game day ' + (e + 1) + '. Renew at the counter (' + ((V34.renew || {})[k] | 0) + ' KC).';
  return 'Valid to game day ' + (e + 1) + ' (' + l + ' day' + (l === 1 ? '' : 's') + ' left)' + (l <= (V34.warn || 5) ? ': renew soon.' : '.');
}
var LIC_WHAT = { op: { does: 'lets you run a motor mower', lapse: 'the mower motor stops until you renew' }, veh: { does: 'registers your mower as a motor vehicle', lapse: 'the mower motor stops until you renew' },
  ves: { does: "registers Uncle Kalani's canoe: reef trips pay more", lapse: 'no reef bonus until you renew' }, biz: { does: 'lets your Hale business work for the kupuna and sell at the market', lapse: 'it counts as none: taxes on kupuna pay, and the popo may ticket' } };
// wire the upkeep into the v2.8 services: the mower motor, the canoe bonus, the business license, issuing and the counter menu
bizOk = function () { return !!save.biz.cert && licValid('biz'); };
motorMower = function () { return !!(save.svc && licValid('op') && licValid('veh') && save.ch4.mower); };
var _svcBuy34 = svcBuy; svcBuy = function (id) { var had = !!save.svc[id]; _svcBuy34(id); if (!had && save.svc[id] && LIC.indexOf(id) >= 0) { licIssue(id); persist(); } };
var _bizRegister34 = bizRegister; bizRegister = function (name, payKC) {
  if (save.biz.cert && !licValid('biz')) { if (licRenew('biz')) { closeOverlay('menu'); menuKind = null; openCert('biz'); } return; }   // a lapsed license renews (same name)
  var had = !!save.biz.cert; _bizRegister34(name, payKC); if (!had && save.biz.cert) { licIssue('biz'); persist(); }
};
var _v28RenderMenu34 = v28RenderMenu; v28RenderMenu = function (list) {
  if (!_v28RenderMenu34(list)) return false;
  var first = list.firstChild, due = LIC.filter(function (k) { return licHeld(k) && licDue(k); });
  due.forEach(function (k) { var price = (V34.renew || {})[k] | 0;
    var row = menuRow('Renew · ' + licName(k), licStatus(k) + ' It ' + LIC_WHAT[k].does + '; if it lapses, ' + LIC_WHAT[k].lapse + '.', '', 'Renew · ' + price + ' KC', save.coins < price, function () { if (licRenew(k)) { renderMenu(); focusMenu('[data-renew="' + k + '"]'); } }, 'data-renew', k);
    list.insertBefore(row, first); });
  if (due.length) $('menu-sub').textContent = 'Renewals due: ' + due.map(licName).join(', ') + '. Certificates, registrations, records and the Treasury window';
  return true;
};
/* ---- the ID photo (the game draws it: no camera is used) ---- */
function idLook() { var o = typeof wearing === 'function' ? wearing() : null; return { shirt: o ? (o.id === 'crew-tee' ? save.crew.color : o.shirt) || '#2f6b3a' : '#2f6b3a', skin: '#8a5a3a', hair: '#1d1410' }; }
function drawIdPhoto(cv, P) {
  var x = cv.getContext && cv.getContext('2d'); if (!x || !P) return; var w = cv.width, h = cv.height, L = idLook(), B = ((V34.photo || {}).bgs || []).filter(function (b) { return b.id === P.bg; })[0] || { c: ['#1f3557', '#2c4a74'] };
  var gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, B.c[0]); gr.addColorStop(1, B.c[1]); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  if (P.bg === 'mauna') { x.fillStyle = '#5d6c76'; x.beginPath(); x.moveTo(0, h * 0.62); x.lineTo(w * 0.45, h * 0.34); x.lineTo(w, h * 0.6); x.lineTo(w, h); x.lineTo(0, h); x.fill(); x.fillStyle = '#eef3f6'; x.beginPath(); x.moveTo(w * 0.36, h * 0.4); x.lineTo(w * 0.45, h * 0.34); x.lineTo(w * 0.55, h * 0.4); x.fill(); }
  if (P.bg === 'bay') { x.fillStyle = '#2f7fae'; x.fillRect(0, h * 0.6, w, h * 0.4); x.fillStyle = '#3f7a3a'; x.beginPath(); x.ellipse(w * 0.8, h * 0.6, w * 0.2, h * 0.05, 0, 0, 6.283); x.fill(); }
  var cx = w / 2, s = w / 300;
  x.fillStyle = L.shirt; x.beginPath(); x.ellipse(cx, h + 10 * s, 120 * s, 105 * s, 0, 0, 6.283); x.fill();   // shoulders
  x.fillStyle = L.skin; x.fillRect(cx - 24 * s, h * 0.56, 48 * s, 50 * s);   // neck
  x.beginPath(); x.ellipse(cx, h * 0.43, 62 * s, 76 * s, 0, 0, 6.283); x.fill();   // face
  x.beginPath(); x.ellipse(cx - 62 * s, h * 0.45, 11 * s, 18 * s, 0, 0, 6.283); x.ellipse(cx + 62 * s, h * 0.45, 11 * s, 18 * s, 0, 0, 6.283); x.fill();   // ears
  x.fillStyle = L.hair; x.beginPath(); x.ellipse(cx, h * 0.31, 66 * s, 40 * s, 0, Math.PI, 0); x.fill(); x.fillRect(cx - 66 * s, h * 0.3, 132 * s, 14 * s);   // short hair
  x.fillStyle = '#1b1b1f'; [-1, 1].forEach(function (d) { x.beginPath(); x.ellipse(cx + d * 24 * s, h * 0.42, 7 * s, P.pose === 'serious' ? 6 * s : 8 * s, 0, 0, 6.283); x.fill(); x.fillRect(cx + d * 24 * s - 13 * s, h * 0.37, 26 * s, 4 * s); });   // eyes and brows
  x.strokeStyle = '#4a2618'; x.lineWidth = 5 * s; x.lineCap = 'round'; x.beginPath();
  if (P.pose === 'serious') { x.moveTo(cx - 20 * s, h * 0.53); x.lineTo(cx + 20 * s, h * 0.53); } else x.arc(cx, h * 0.5, 26 * s, 0.2 * Math.PI, 0.8 * Math.PI);
  x.stroke();
  if (P.pose === 'shaka') {   // a shaka by the cheek: thumb and little finger out
    var hx = cx + 92 * s, hy = h * 0.66; x.fillStyle = L.skin; x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2 * s;
    x.beginPath(); x.ellipse(hx, hy, 26 * s, 22 * s, 0, 0, 6.283); x.fill(); x.stroke();
    x.save(); x.translate(hx - 18 * s, hy - 10 * s); x.rotate(-0.9); x.fillRect(-7 * s, -34 * s, 14 * s, 34 * s); x.restore();
    x.save(); x.translate(hx + 18 * s, hy + 2 * s); x.rotate(0.9); x.fillRect(-7 * s, -32 * s, 14 * s, 32 * s); x.restore();
  }
  x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, 0, w, 6 * s);
}
function openIdPhoto() {
  var P = save.v34.photo; IDP.bg = P ? P.bg : 'blue'; IDP.pose = P ? P.pose : 'smile'; IDP.shot = false;
  renderIdPhoto(); openOverlay('idphoto'); setTimeout(function () { $('idp-snap').focus(); }, 30);
}
function renderIdPhoto() {
  var C = V34.photo || {}; ['bg', 'pose'].forEach(function (kind) {
    var box0 = $('idp-' + kind), L = kind === 'bg' ? C.bgs || [] : C.poses || []; box0.innerHTML = '';
    L.forEach(function (o) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (IDP[kind] === o.id ? ' alt' : ''); b.textContent = o.name; b.setAttribute('aria-pressed', IDP[kind] === o.id ? 'true' : 'false'); b.disabled = IDP.shot;
      b.addEventListener('click', function () { IDP[kind] = o.id; renderIdPhoto(); var f = document.querySelector('#idp-' + kind + ' [aria-pressed="true"]'); if (f) f.focus(); }); box0.appendChild(b); });
  });
  drawIdPhoto($('idp-cv'), { bg: IDP.bg, pose: IDP.pose });
  $('idp-cv').setAttribute('aria-label', 'ID photo of Iziah: ' + IDP.pose + ', ' + IDP.bg + ' background' + (IDP.shot ? ' (taken)' : ' (preview)'));
  $('idp-snap').hidden = IDP.shot; $('idp-use').hidden = $('idp-again').hidden = !IDP.shot;
  $('idp-note').textContent = IDP.shot ? 'Like it? Use it for your KHPA ID, or try again.' : 'Pick a background and a look, then take the photo.';
}
function snapIdPhoto() {
  if (IDP.counting) return; IDP.counting = true; var n = 3, cnt = $('idp-count');
  (function tick() {
    if (!openSet.idphoto) { IDP.counting = false; cnt.textContent = ''; return; }
    if (n > 0) { cnt.textContent = String(n); n--; setTimeout(tick, 650); return; }
    cnt.textContent = ''; IDP.counting = false; IDP.shot = true; var fl = $('idp-flash'); if (!reduceMotion) { fl.style.opacity = '0.95'; setTimeout(function () { fl.style.opacity = '0'; }, 140); }
    renderIdPhoto(); $('idp-live').textContent = 'Click! Photo taken.'; setTimeout(function () { $('idp-use').focus(); }, 30);
  })();
}
function useIdPhoto() {
  var first = !save.v34.photo; save.v34.photo = { bg: IDP.bg, pose: IDP.pose, day: save.day | 0 }; persist(); closeOverlay('idphoto'); refreshHUD();
  toast(first ? 'ID photo saved. ' + (save.khpaId ? 'It is on your KHPA ID now (Bag → My KHPA certificates).' : 'Now take it to the counter for your ID and bus pass.') : 'New ID photo saved');
  if (first && save.story.step === 5) setTimeout(function () { roosterSay({ i: 'Ho, looking sharp! Now da counter, fo\' your ID an\' bus pass.', p: 'Looking sharp! Now to the counter for your ID and bus pass.' }, true, true); }, 600);
}
$('idp-snap').addEventListener('click', snapIdPhoto);
$('idp-again').addEventListener('click', function () { IDP.shot = false; renderIdPhoto(); $('idp-snap').focus(); });
$('idp-use').addEventListener('click', useIdPhoto);
$('idp-close').addEventListener('click', function () { closeOverlay('idphoto'); });
// the ID on the certificate viewer: the first certificate, with the photo
var _certList34 = certList; certList = function () {
  var L = _certList34(), C = V28.certs || {};
  if (licHeld('biz') && !bizOk() && !L.some(function (c) { return c.id === 'biz'; })) L.unshift({ id: 'biz', title: (C.biz || {}).title || 'Merchandise License', holderL: 'Company:', holder: save.biz.name, whatL: 'For Business Activity of:', what: (C.biz || {}).what || 'Lawn care, mulch, methane and greens', day: save.biz.day | 0 });
  if (save.khpaId) L.unshift({ id: 'id', title: 'Identification Certificate', holderL: 'Holder:', holder: 'Iziah' + (save.crew && save.crew.nick ? ' (' + save.crew.nick + ')' : ''), whatL: 'For:', what: 'KHPA ID and bus pass: the Ko Hawaiʻi Pae ʻĀina buses', day: save.v34.photo ? save.v34.photo.day | 0 : 0 });
  return L;
};
var _renderCert34 = renderCert; renderCert = function () {
  _renderCert34(); var c = CERT.list[CERT.i]; if (!c) return; var ph = $('cert-photo');
  if (c.id === 'id') { ph.hidden = false; if (save.v34.photo) { drawIdPhoto(ph, save.v34.photo); ph.setAttribute('aria-label', 'ID photo of Iziah'); } else { var x = ph.getContext && ph.getContext('2d'); if (x) { x.fillStyle = '#d9cfb8'; x.fillRect(0, 0, ph.width, ph.height); x.fillStyle = '#5a4a3a'; x.font = '600 15px system-ui'; x.textAlign = 'center'; x.fillText('Photo needed', ph.width / 2, ph.height / 2); x.fillText('(photo booth)', ph.width / 2, ph.height / 2 + 20); } ph.setAttribute('aria-label', 'No ID photo yet: the photo booth is in the KHPA Office lobby'); } $('cert-valid').textContent = 'Does not lapse'; }
  else { ph.hidden = true; if (LIC.indexOf(c.id) >= 0) { var l = licLeft(c.id), e = save.svc.exp[c.id]; $('cert-valid').textContent = l === null ? 'While you play' : l <= 0 ? 'Lapsed (game day ' + (e + 1) + '): renew at the counter' : dayName(e) + ', game day ' + (e + 1); } }
};
/* ---- getting in and out ---- */
function enterOffice() {
  if (cs) return; $('cs-fade').classList.add('quick'); playShots([{ fade: 'out', wait: 0.32 }], function () {   // v3.6: a 300 ms fade, not 700
    teleport(PLACES.offLobby); OFF.inside = true; save.v34.visits++; agPlace(); persist(); refreshHUD();
    playShots([{ fade: 'out', wait: 0.05 }, { fade: 'in', wait: 0.32 }], function () {
      setTimeout(function () { $('cs-fade').classList.remove('quick'); }, 340);
      if (!save.v34.welcomed) return ministerWelcome();
      if (save.story.step === 5 && !save.v34.photo) toast('Your ID needs a photo first: the photo booth is on the right');
    }, null, 'offIn2');
  }, null, 'offIn');
}
function leaveOffice() {
  if (cs) return; $('cs-fade').classList.add('quick'); playShots([{ fade: 'out', wait: 0.32 }], function () {
    var d = PLACES.hiloOffice.door; teleport({ x: d.x, z: d.z, face: PLACES.hiloOffice.face }); OFF.inside = false; agPlace(); persist(); refreshHUD();
    playShots([{ fade: 'out', wait: 0.05 }, { fade: 'in', wait: 0.32 }], function () { setTimeout(function () { $('cs-fade').classList.remove('quick'); }, 340); }, null, 'offOut2');
  }, null, 'offOut');
}
function ministerWelcome() {   // he comes out to the lobby to welcome you, then goes back to his office
  var M = npcs.minister; if (!M) { save.v34.welcomed = true; persist(); return; }
  var q = PLACES.offLobby; moveNpc(M, q.x - 2.2, q.z - 2.6, 0); M.g.scale.set(1.3, 1.18, 1.3);
  playCutscene('officeWelcome', function () {
    save.v34.welcomed = true; persist(); var H = PLACES.offMinister; moveNpc(M, H.x, H.z, H.face); refreshHUD();
    if (save.story.step === 5 && !save.v34.photo) toast('Next: your ID photo at the photo booth (on the right)');
    else toast('The Minister of Foreign Affairs and the Attorney General have offices at the back');
  }, 'minister');
}
function agPlace() {   // the Attorney General works at his desk here whenever you are inside, and at the Reading Room otherwise
  var G = npcs.archivist; if (!G) return; if (!AG_HOME) AG_HOME = { x: G.x, z: G.z, face: G.face };
  var inside = areaAt(px).id === 'office', there = G.area === 'office';
  if (inside && !there) { var P = PLACES.offAG; moveNpc(G, P.x, P.z, P.face); }
  else if (!inside && there) moveNpc(G, AG_HOME.x, AG_HOME.z, AG_HOME.face);
}
/* ---- the counter, the booth and the board ---- */
function deskPrompt() {
  var st = save.story.step;
  if (st < 5) return 'KHPA Clerk · the counter: ID and bus passes, Registration & Licensing';
  if (st === 5) return save.v34.photo ? 'Hold F for your KHPA ID and bus pass' : 'Hold F: the clerk needs your ID photo first';
  var due = LIC.filter(function (k) { return licHeld(k) && licDue(k); });
  return 'Hold F for Registration & Licensing' + (due.length ? ' · renewals due: ' + due.map(licName).join(', ') : '');
}
function deskAct() {
  var st = save.story.step;
  if (st < 5) { say('offClerk', st === 4 ? 'Aloha! Come back with the kupuna\'s two silver coins and we make your bus pass.' : 'Aloha! The KHPA Office issues the ID and bus pass. Come back when you are ready.'); return; }
  if (st === 5) {
    if (!save.v34.photo) { say('offClerk', 'Aloha! First we need your photo for the ID. The photo booth is over there, by the window.'); return; }
    playCutscene('officeId', function () { setStep(6); setTimeout(function () { toast('Surfers are out at Honoliʻi'); }, 2400); }, 'offClerk'); return;
  }
  if (ch2Past()) openMenu('khpa'); else if (save.ch4.mower || (save.silver | 0) > 0) openMenu('biz');
  else say('offClerk', 'More KHPA services open after Chapter 2. Your ID and bus pass are in your Bag.');
}
function v34Consider(A, consider) {
  if (A.id !== 'office') return;
  var D = PLACES.offDesk, B = PLACES.offBooth, P = PLACES.offPortal, E = PLACES.offExit;
  consider('offDesk', D, D.x, D.z, 2.6, 0.4, deskPrompt());
  consider('offBooth', B, B.x, B.z, 2.6, 0.3, save.v34.photo ? 'Hold F to retake your ID photo' : 'Hold F to take your ID photo');
  consider('offPortal', P, P.x, P.z, 2.6, 0.3, 'Hold F for Community Opportunities');
  consider('offExit', E, E.x, E.z, 2.4, 0.3, 'Hold F to go back out to Keawe St');
}
function v34Act(t) {
  if (t.type === 'offDesk') { deskAct(); return true; }
  if (t.type === 'offBooth') { openIdPhoto(); return true; }
  if (t.type === 'offPortal') { openMenu('opps'); oppsFetch(); return true; }
  if (t.type === 'offExit') { leaveOffice(); return true; }
  return false;
}
/* ---- talking: the Minister, the Attorney General, the clerk ---- */
function v34Talk(id) {
  if (id === 'minister') { if (!save.v34.welcomed) { ministerWelcome(); return true; } save.v34.hi++; openMenu('mfa'); return true; }
  if (id === 'offClerk') { deskAct(); return true; }
  if (id === 'archivist' && save.story.step >= 1) { save.v34.hi++; openMenu('ag'); return true; }   // after Chapter 1's reading, the Attorney General gives advice
  return false;
}
var _talk34 = talk; talk = function (id) { if (v34Talk(id)) return; return _talk34(id); };
/* ---- the Aloha Stamp Book (a game keepsake) ---- */
function stampBeen(id) {
  var v = save.v34.been || {};
  if (id === 'puna') return true; if (id === 'hilo') return !!(v.hilo || save.story.hilo || save.story.step >= 4);
  if (id === 'volcano') return !!(v.volcano || save.story.volcano); if (id === 'kalae') return !!(v.kalae || (save.ch4 && save.ch4.arrived));
  if (id === 'papakolea') return !!(save.v31 && save.v31.gsb); if (id === 'kona') return !!(v.kona || (save.kona && save.kona.visited));
  return !!v[id];
}
function stampsNew() { return (V34.stamps || []).filter(function (s) { return stampBeen(s.id) && save.v34.stamps.indexOf(s.id) < 0; }); }
function stampBook() {
  var N = stampsNew(); if (!N.length) return; var kc = (V34.stampKC || 3) * N.length;
  N.forEach(function (s) { save.v34.stamps.push(s.id); }); save.coins += kc; persist(); refreshHUD();
  toast('Stamped: ' + N.map(function (s) { return s.name; }).join(', ') + ' · +' + kc + ' KC');
  if (save.v34.stamps.length >= (V34.stamps || []).length) roosterSay({ i: 'Ho, da whole book stamped! You been all ova da island.', p: 'The whole book is stamped! You have been all over the island.' }, true, true);
}
/* ---- the menus ---- */
function mfaMenu(list) {
  var M = V34.minister || {}, hi = (M.hello || ['Aloha!'])[save.v34.hi % Math.max(1, (M.hello || []).length)], N = stampsNew();
  $('menu-layer').textContent = 'KHPA Office'; $('menu-h').textContent = 'Office of the Minister of Foreign Affairs'; $('menu-sub').textContent = hi;
  $('menu-foot').textContent = 'Game fiction. The Aloha Stamp Book is a game keepsake.';
  var got = (V34.stamps || []).map(function (s) { return (save.v34.stamps.indexOf(s.id) >= 0 ? '✓ ' : stampBeen(s.id) ? '• ' : '○ ') + s.name; }).join('   ');
  list.appendChild(menuRow('Aloha Stamp Book', got + (N.length ? ' · New: ' + N.map(function (s) { return s.name; }).join(', ') : ' · Visit more of the island for more stamps.'), save.v34.stamps.length + '/' + (V34.stamps || []).length,
    N.length ? 'Stamp my book · +' + (V34.stampKC || 3) * N.length + ' KC' : 'Nothing new yet', !N.length, function () { stampBook(); renderMenu(); focusMenu('[data-mfa="stamp"]'); }, 'data-mfa', 'stamp'));
  list.appendChild(menuRow('Welcoming visitors', (M.visitors || '') + ((save.biz && save.biz.aloha) ? ' You have shared aloha with the popo ' + save.biz.aloha + ' time' + (save.biz.aloha === 1 ? '' : 's') + '.' : ''), '', null));
  list.appendChild(menuRow('Next door: the Attorney General', 'He keeps the archive and gives advice on keeping your licenses in order.', '', null));
  return true;
}
function agMenu(list) {
  var G = V34.ag || {}, v = save.v34; v.seeAg = false; if (!v.agMet && areaAt(px).id === 'office') v.agMet = true;
  var tips = G.tips || [], tip = tips.length ? tips[v.tip % tips.length] : ''; v.tip++; persist(); refreshHUD();
  $('menu-layer').textContent = areaAt(px).id === 'office' ? 'KHPA Office' : 'KHPA Reading Room'; $('menu-h').textContent = 'Office of the Attorney General';
  $('menu-sub').textContent = (G.hello || ['Aloha.'])[v.hi % Math.max(1, (G.hello || []).length)];
  $('menu-foot').textContent = 'Advice about the game\'s certificates (game fiction, not legal advice). Renewals are at the counter in the KHPA Office.';
  var idLine = save.khpaId ? (v.photo ? 'Your ID and bus pass, with your photo. It does not lapse.' : 'Your ID and bus pass. It needs a photo: the booth is in the KHPA Office lobby.') : 'Not yet: the KHPA Office issues it with your bus pass.';
  list.appendChild(menuRow('License check-up · Identification Certificate', idLine, save.khpaId ? (v.photo ? '✓' : 'photo needed') : '', null));
  LIC.forEach(function (k) { var held = licHeld(k), price = k === 'biz' ? (V28.bizKC || 25) : (((V28.services || {})[k]) || {}).price | 0;
    list.appendChild(menuRow('License check-up · ' + licName(k), held ? licStatus(k) + ' It ' + LIC_WHAT[k].does + '. If it lapses, ' + LIC_WHAT[k].lapse + '.' : 'Not held. It ' + LIC_WHAT[k].does + (price ? ' (' + price + ' KC at the counter).' : '.'), held ? (licValid(k) ? (licDue(k) ? 'renew soon' : '✓') : 'lapsed') : '', null)); });
  list.appendChild(menuRow('If the popo stop you', (G.popo || []).join(' ') + ' ' + (G.real || ''), '', null));
  if (tip) list.appendChild(menuRow('Kingdom tip', tip, '', null));
  return true;
}
/* ---- Community Opportunities ---- */
function oppsGame() {   // things to do right now, each with a waypoint where there is one
  var out = [], add = function (title, desc, p) { out.push({ title: title, desc: desc, p: p || null }); };
  try { if (save.ch4 && save.ch4.mower && KUP.length) add('Help the kupuna', 'Lawn care, mulch, methane and greens for the kupuna in Puna and Honokaʻa: they pay in silver.', KUP[0].home ? { area: 'puna', x: KUP[0].home.x, z: KUP[0].home.z, name: 'Kupuna yard, Puna' } : null); } catch (e) {}
  try { var KK = khById('hilo'); if (KK && save.v30 && save.v30.h && save.v30.h.hilo && save.v30.h.hilo.open) add('Homestead work', 'Tend the māla beds and the fish tank, cook laulau, and help at the sunrise market.', { area: 'hilo', x: KK.site.x, z: KK.site.z, name: 'Hilo kauhale' }); } catch (e) {}
  try { if (save.duke && save.duke.met && PLACES.dukePen) add('Bruddah Duke at Ka Lae', 'Pigs shooed three times go to Duke\'s pen: food for the community and gas for the digester.', { area: 'kalae', x: PLACES.dukePen.x, z: PLACES.dukePen.z, name: 'Bruddah Duke\'s pen' }); } catch (e) {}
  try { if (save.v29 && save.v29.open && !save.v29.built) add('Native nursery and the monorail', 'Plant native seedlings at every stop and help the homesteads pay for the Kaʻaahi Kau Lewa.', null); } catch (e) {}
  try { if (save.v29 && save.v29.built && PLACES.rail_kona) add('Kona by monorail', 'Kayaking, sailing, go-karts and fishing, and the Kona kauhale.', { area: 'kona', x: PLACES.rail_kona.x, z: PLACES.rail_kona.z, name: 'Kona station' }); } catch (e) {}
  try { if (save.story.hilo && PLACES.moaGym) add('Hilo Moa Gym', 'Moa Fight against Coach Kimo\'s Big Moku (level ' + ((save.mf && save.mf.lvl) || 2) + ' of 9), or Classic.', { area: 'hilo', x: PLACES.moaGym.door ? PLACES.moaGym.door.x : PLACES.moaGym.x, z: PLACES.moaGym.door ? PLACES.moaGym.door.z : PLACES.moaGym.z, name: 'Hilo Moa Gym' }); } catch (e) {}
  try { if (PLACES.readingRoom && (save.rr || []).length < 5) add('Reading Room', 'Documents in the KHPA archive you have not read yet, and the art and maps.', { area: 'puna', x: PLACES.readingRoom.x, z: PLACES.readingRoom.z, name: 'KHPA Reading Room' }); } catch (e) {}
  return out;
}
function oppsPosts() {   // posts from KHPA: story.js (v34.community) and community-opportunities.json on the web server
  var L = [].concat(V34.community || [], OPPS.remote || []), out = [];
  L.forEach(function (o) { if (!o || typeof o.title !== 'string' || !o.title.trim()) return;
    var s = function (v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }, url = s(o.url, 300);
    out.push({ title: s(o.title, 90), when: s(o.when, 80), where: s(o.where, 80), desc: s(o.desc, 300), url: /^https:\/\/[^\s"'<>]+$/.test(url) ? url : '' }); });
  return out.slice(0, 30);
}
function oppsFetch() {   // once per visit to the page, and only from a web server
  if (OPPS.tried || !/^https?:$/.test(location.protocol) || !window.fetch) return; OPPS.tried = true;
  var done = false, to = setTimeout(function () { done = true; }, 4000);
  fetch('community-opportunities.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    clearTimeout(to); if (done || !j) return; var items = Array.isArray(j) ? j : j.items; if (!Array.isArray(items)) return; OPPS.remote = items.slice(0, 30);
    if (openSet.menu && menuKind === 'opps') renderMenu();
  }).catch(function () {});
}
function oppsMenu(list) {
  $('menu-layer').textContent = 'KHPA Office'; $('menu-h').textContent = 'Community Opportunities'; $('menu-sub').textContent = 'Ways to help and grow, in the game and from KHPA';
  $('menu-foot').textContent = 'Links open pages outside the game: check with a grown-up first.';
  var G = oppsGame(); G.forEach(function (o, i) {
    list.appendChild(menuRow(o.title, o.desc, '', o.p ? 'Set waypoint' : null, false, o.p ? function () { setWaypoint(o.p.area, o.p.x, o.p.z, o.p.name); } : null, 'data-opp', 'g' + i)); });
  var more = []; try { more = missions().filter(function (m) { return !m.done; }).slice(0, 5); } catch (e) {}
  if (more.length) list.appendChild(menuRow('More to do', more.map(function (m) { return '• ' + m.text; }).join('  '), '', null));
  var P = oppsPosts();
  if (!P.length) list.appendChild(menuRow('From KHPA', 'No community posts right now. KHPA posts real opportunities here: classes, workdays and events. Check back soon.', '', null));
  P.forEach(function (o, i) {
    var meta = [o.when, o.where].filter(Boolean).join(' · ');
    list.appendChild(menuRow('From KHPA · ' + o.title, (meta ? meta + '. ' : '') + o.desc + (o.url ? ' (' + o.url.replace(/^https:\/\//, '').slice(0, 60) + ')' : ''), '', o.url ? (OPPS.armed === o.url ? 'Ask a grown-up, then tap again' : 'Open link') : null, false,
      o.url ? function () { if (OPPS.armed !== o.url) { OPPS.armed = o.url; renderMenu(); focusMenu('[data-opp="k' + i + '"]'); return; } OPPS.armed = ''; try { window.open(o.url, '_blank', 'noopener'); } catch (e) {} renderMenu(); } : null, 'data-opp', 'k' + i));
  });
  return true;
}
var _v26RenderMenu34 = v26RenderMenu; v26RenderMenu = function (list) {
  if (menuKind === 'mfa') return mfaMenu(list); if (menuKind === 'ag') return agMenu(list); if (menuKind === 'opps') return oppsMenu(list);
  return _v26RenderMenu34(list);
};
/* ---- the popo: Rooster says to go see the AG ---- */
var _popoStop34 = popoStop; popoStop = function () {
  if (cs || blocked()) { setTimeout(popoStop, 1500); return; }
  var _ps = playShots; playShots = function (lines, done, npcId, id) {
    playShots = _ps; if (id === 'popo' && Array.isArray(lines) && lines.length) { lines.splice(1, 0, { who: 'Rooster', text: V34.seeAg || 'After dis, go see da AG at da KHPA Office.' }); save.v34.seeAg = true; persist(); }
    return _ps(lines, done, npcId, id);
  };
  try { _popoStop34(); } finally { playShots = _ps; }
};
/* ---- objectives and missions ---- */
var _objective34 = objective; objective = function () {
  var o = _objective34();
  if (o && o.id === 'office' && save.story.step === 5 && areaAt(px).id === 'office') return save.v34.photo ? { id: 'officeDesk', ch: o.ch, toast: o.toast, text: 'Get your KHPA ID and bus pass at the counter', target: 'offDesk' } : { id: 'officePhoto', ch: o.ch, toast: o.toast, text: 'Take your ID photo at the photo booth', target: 'offBooth' };
  return o;
};
function v34Missions(out) {
  var v = save.v34;
  if (v.seeAg) out.push({ text: 'See the Attorney General at the KHPA Office on Keawe St, Hilo: advice on keeping your licenses in order', done: false });
  if (save.khpaId && !v.photo) out.push({ text: 'Your KHPA ID needs a photo: the photo booth is in the KHPA Office lobby', done: false });
  LIC.forEach(function (k) { if (licHeld(k) && licDue(k)) out.push({ text: (licValid(k) ? 'Renew soon: ' : 'Lapsed: ') + licName(k) + ' · ' + licStatus(k), done: false }); });
  var N = stampsNew(); if (N.length && v.welcomed) out.push({ text: 'The Minister of Foreign Affairs can stamp ' + N.length + ' new place' + (N.length === 1 ? '' : 's') + ' in your Aloha Stamp Book (KHPA Office)', done: false });
}
var _v28Missions34 = v28Missions; v28Missions = function (out) { _v28Missions34(out); v34Missions(out); };
/* ---- every second, and at sunrise ---- */
var v34T = 0;
function v34Tick(dt) {
  var inside = areaAt(px).id === 'office'; OFF.inside = inside;
  if (OFF.screen && inside) { var k = 0.75 + 0.25 * Math.sin(performance.now() / 900); OFF.screen.material.color.setRGB(0.18 * k, 0.5 * k, 0.68 * k); }
  v34T -= dt; if (v34T > 0) return; v34T = 1; agPlace();
  var A = areaAt(px).id; if (A !== 'office' && !save.v34.been[A]) { save.v34.been[A] = true; persist(); }
  if (npcs.minister && !npcs.minister.big) { npcs.minister.big = true; npcs.minister.g.scale.set(1.3, 1.18, 1.3); }   // one big Hawaiian
}
function v34Sunrise() {   // reminders before a license lapses, and when it does
  var w = V34.warn || 5; LIC.forEach(function (k) { if (!licHeld(k)) return; var l = licLeft(k), key = k + ':' + (save.svc.exp[k] | 0) + ':' + (l <= 0 ? 'x' : l === 1 ? '1' : l <= w ? 'w' : '');
    if ((l <= w) && !save.v34.warned[key]) { save.v34.warned[key] = 1; persist(); setTimeout(function () { toast(l <= 0 ? 'Your ' + licName(k) + ' lapsed: renew it at the KHPA Office counter (' + ((V34.renew || {})[k] | 0) + ' KC)' : 'Your ' + licName(k) + ' lapses in ' + l + ' game day' + (l === 1 ? '' : 's') + ': renew at the KHPA Office counter'); }, 1800); } });
}
var _v30Tick34 = v30Tick; v30Tick = function (dt) { _v30Tick34(dt); v34Tick(dt); };
var _onSunrise34 = onSunrise; onSunrise = function () { _onSunrise34(); v34Sunrise(); };
v34Norm();
