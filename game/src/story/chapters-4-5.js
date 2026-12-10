/* ============================== v2.3 CHAPTER 4 · HOʻOULU: Ka Lae, the mower, the digester, villages ============================== */
// Opens when Chapter 3 is complete (or with the crew code HOOULU). Take the Highway 11 bus from Hilo to Ka Lae. Uncle Kalani gives
// you kī cuttings and a push mower. Plant kī along both sides of the longhouse; mow the grass fields (the mower comes out by itself
// when you walk onto long grass); empty your clipping bag into the digester. Biogas made lights the stove, then the lamps, then the
// longhouse grows into separate hale. Then mow the wild grass at three village sites (Puna, Hilo, Honokaʻa) to grow a village at each.
var C4 = (STORY && STORY.ch4) || { title: 'Chapter 4 · Hoʻoulu', ki: 8, bag: 300, gasPer: 0.25, stages: [40, 110, 180], grow: 0.85, regrow: 240, kc: {}, trust: {}, sites: [], hale: [] };
var ch4Sites = [];
function ch4Open() { return !!(save.story.ch3Done || save.ch4.open); }
function kiCount() { return Object.keys(save.ch4.ki).length; }
function villageCount() { return Object.keys(save.ch4.villages).length; }
// --- grass fields: thousands of tufts in one instanced mesh per field. Cut tufts drop smoothly, grow back after C4.regrow s.
var lawns = [];
var tuftGeo = (function () {   // three blades, dark at the base and light at the tip
  var pos = [], col = [];
  for (var b = 0; b < 3; b++) {
    var a = b * 2.094 + 0.3, cx = Math.cos(a) * 0.07, cz = Math.sin(a) * 0.07, tx = Math.cos(a + 0.6) * 0.12, tz = Math.sin(a + 0.6) * 0.12;
    pos.push(-cz, 0, cx, cz, 0, -cx, tx, 1, tz); col.push(0.55, 0.55, 0.55, 0.55, 0.55, 0.55, 1, 1, 1);
  }
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
})();
var tuftDummy = new THREE.Object3D(), tuftCol = new THREE.Color();
function makeLawn(id, area, cx, cz, w, d, sp, tall, site) {
  var nx = Math.max(2, Math.round(w / sp)), nz = Math.max(2, Math.round(d / sp)), n = nx * nz, x0 = cx - w / 2, z0 = cz - d / 2;
  var L = { id: id, area: area, cx: cx, cz: cz, w: w, d: d, x0: x0, z0: z0, sp: sp, nx: nx, nz: nz, n: n, tall: tall, site: site || null,
            px: new Float32Array(n), pz: new Float32Array(n), py: new Float32Array(n), rot: new Float32Array(n), sc: new Float32Array(n), h: new Float32Array(n),
            state: new Uint8Array(n), t: new Float32Array(n), cutAt: new Float32Array(n), cutN: 0, anim: [], cutList: [], inst: null };
  var mt = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  var inst = new THREE.InstancedMesh(tuftGeo, mt, n); inst.frustumCulled = false; L.inst = inst; L.nv = 0;
  var rds = roadLines.filter(function (l) { return Math.abs(l[0][0] - cx) < 1200 && distToLine(cx, cz, l) < Math.hypot(w, d) / 2 + 12; });   // v2.7: only the roads that pass near this lawn
  for (var i = 0; i < n; i++) {
    var ix = i % nx, iz = (i / nx) | 0, r1 = Math.sin(i * 12.9898 + cx) * 43758.5453, r2 = Math.sin(i * 78.233 + cz) * 12345.678;
    r1 -= Math.floor(r1); r2 -= Math.floor(r2);
    L.px[i] = x0 + (ix + 0.2 + r1 * 0.6) * sp; L.pz[i] = z0 + (iz + 0.2 + r2 * 0.6) * sp; L.py[i] = groundY(L.px[i], L.pz[i]); L.rot[i] = r1 * 6.283; L.sc[i] = 0.85 + r2 * 0.35; L.h[i] = 1;
    if (onRoad(L.px[i], L.pz[i], 1, rds) || !walkable(L.px[i], L.pz[i])) { L.state[i] = 4; L.sc[i] = 0; L.h[i] = 0; L.nv++; }   // v2.7: no grass on the road or in the water (state 4 = bare ground)
    tuftMatrix(L, i); inst.setColorAt(i, tuftCol.setRGB(tall[0] * (0.9 + r2 * 0.2), tall[1] * (0.9 + r1 * 0.2), tall[2]));
  }
  inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true; scene.add(inst); lawns.push(L); return L;
}
function tuftMatrix(L, i) { var s = L.sc[i]; tuftDummy.position.set(L.px[i], L.py[i], L.pz[i]); tuftDummy.rotation.set(0, L.rot[i], 0); tuftDummy.scale.set(s, 0.85 * s * L.h[i], s); tuftDummy.updateMatrix(); L.inst.setMatrixAt(i, tuftDummy.matrix); }
function lawnAt(x, z, pad) { var A = areaAt(x).id; pad = pad || 0; for (var i = 0; i < lawns.length; i++) { var L = lawns[i]; if (L.area === A && x > L.x0 - pad && x < L.x0 + L.w + pad && z > L.z0 - pad && z < L.z0 + L.d + pad) return L; } return null; }
function lawnCut(L) { return L.cutN / Math.max(1, L.n - (L.nv | 0)); }
// Ka Lae fields, then the three village sites around the island
(function () {
  var gold = [0.62, 0.66, 0.3];
  makeLawn('kal1', 'kalae', KAL_OX - 100, -20, 36, 40, 1.15, gold); makeLawn('kal2', 'kalae', KAL_OX + 85, -10, 36, 40, 1.15, gold);
  (C4.sites || []).forEach(function (S) {
    var p = PLACES[S.at]; if (!p || !AREAS[S.area]) return; var q = at(p, S.off[0], S.off[1]), A = AREAS[S.area];
    function clear(x, z) {
      var y0 = groundY(x, z); if (areaAt(x) !== A || y0 < 1.5) return false;
      for (var i = -1; i <= 1; i++) for (var k = -1; k <= 1; k++) { var sx = x + i * 11, sz = z + k * 11; if (!walkable(sx, sz) || Math.abs(groundY(sx, sz) - y0) > 3 || nearRoad(sx, sz, 3)) return false; }
      for (var n in npcs) if (dist(x, z, npcs[n].x, npcs[n].z) < 18) return false;
      for (var pl in PLACES) if (PLACES[pl].area === S.area && dist(x, z, PLACES[pl].x, PLACES[pl].z) < 16) return false;
      for (var c = 0; c < colliders.length; c++) if (dist(x, z, colliders[c].x, colliders[c].z) < 20) return false;
      if (invasives.some(function (o) { return dist(x, z, o.x, o.z) < 16; }) || plots.some(function (o) { return dist(x, z, o.x, o.z) < 16; }) || markers.some(function (o) { return dist(x, z, o.x, o.z) < 16; })) return false;
      return true;
    }
    var f = findGround(q.x, q.z, clear), site = { id: S.id, area: S.area, name: S.name, x: f[0], z: f[1], g: null, grow: 0 };
    site.lawn = makeLawn(S.id, S.area, f[0], f[1], 22, 22, 1.2, [0.3, 0.62, 0.26], site);
    ch4Sites.push(site);
  });
})();
// --- the mower: comes out when you walk onto long grass with it; pushes slower than walking
var mow = { on: false, g: null, swath: 0.9, bagWarnT: 0, snipT: 0, wheel: 0, aud: null, parts: [] };
(function () {
  var g = new THREE.Group(); g.visible = false; player.add(g); mow.g = g;
  var deck = box(0.7, 0.18, 0.55, 0x2f6b3a); deck.position.set(0, 0.22, 1.05); g.add(deck);
  var reel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.62, 10), mat(0x9aa3a8)); reel.rotation.z = Math.PI / 2; reel.position.set(0, 0.18, 1.3); g.add(reel); mow.reel = reel;
  [[-0.38, 0.85], [0.38, 0.85], [-0.38, 1.3], [0.38, 1.3]].forEach(function (w) { var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 10), mat(0x1f1f22)); wh.rotation.z = Math.PI / 2; wh.position.set(w[0], 0.13, w[1]); g.add(wh); });
  [-0.24, 0.24].forEach(function (sx) { var h = box(0.04, 0.04, 1.0, 0x3a3a40); h.position.set(sx, 0.62, 0.62); h.rotation.x = -0.75; g.add(h); });
  var bar = box(0.56, 0.05, 0.05, 0x3a3a40); bar.position.set(0, 0.98, 0.3); g.add(bar);
  var bag = box(0.4, 0.34, 0.45, 0x6b8f4a); bag.position.set(0, 0.42, 0.62); g.add(bag); mow.bag = bag;
  var mt = new THREE.SpriteMaterial({ color: 0x7fbf4a, transparent: true, depthWrite: false });
  for (var i = 0; i < 70; i++) { var sp = new THREE.Sprite(mt); sp.visible = false; sp.scale.set(0.07, 0.07, 1); scene.add(sp); mow.parts.push({ s: sp, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }); }
})();
function mowSound(on, cutting, spd) {   // a soft reel whirr that follows your speed, and little snips as the grass is cut
  var a = gAudio; if (!a || a.state !== 'running') return;
  if (!mow.aud) {
    var n = Math.floor(a.sampleRate * 1.5), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    var src = a.createBufferSource(); src.buffer = buf; src.loop = true; var bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.2;
    var g = a.createGain(); g.gain.value = 0; src.connect(bp); bp.connect(g); g.connect(a.destination); src.start(); mow.aud = { g: g, bp: bp, buf: buf };
  }
  var v = on && save.sounds ? 0.025 + 0.05 * spd + (cutting ? 0.03 : 0) : 0; mow.aud.g.gain.setTargetAtTime(v, a.currentTime, 0.08); mow.aud.bp.frequency.setTargetAtTime(700 + 900 * spd, a.currentTime, 0.1);
  if (on && cutting && save.sounds && mow.snipT <= 0) {
    mow.snipT = 0.07; var s = a.createBufferSource(), hp = a.createBiquadFilter(), sg = a.createGain(), t = a.currentTime; s.buffer = mow.aud.buf; hp.type = 'highpass'; hp.frequency.value = 3500;
    sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(0.05, t + 0.005); sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); s.connect(hp); hp.connect(sg); sg.connect(a.destination); s.start(t, Math.random(), 0.06);
  }
}
function mowTick(dt) {
  var now = performance.now() / 1000, L = lawnAt(px, pz, 0.5), can = save.ch4.mower && L && !cs && !blocked() && !hd.on && !chop.on && !zip.on && !heli.on && hOff < 0.3;
  mow.on = !!can; mow.g.visible = mow.on; mow.snipT -= dt; mow.bagWarnT -= dt;
  var spd = mow.on ? Math.min(1, anim.speed) : 0, cut = 0;
  if (mow.on && spd > 0.05) {
    var hx = px + Math.sin(heading) * 1.2, hz = pz + Math.cos(heading) * 1.2, R = mow.swath, ix0 = Math.floor((hx - R - L.x0) / L.sp) - 1, ix1 = Math.floor((hx + R - L.x0) / L.sp) + 1, iz0 = Math.floor((hz - R - L.z0) / L.sp) - 1, iz1 = Math.floor((hz + R - L.z0) / L.sp) + 1;
    var stripe = Math.abs(Math.cos(heading)) > Math.abs(Math.sin(heading)) ? (Math.cos(heading) > 0 ? 1 : 0) : (Math.sin(heading) > 0 ? 1 : 0);
    for (var iz = Math.max(0, iz0); iz <= Math.min(L.nz - 1, iz1); iz++) for (var ix = Math.max(0, ix0); ix <= Math.min(L.nx - 1, ix1); ix++) {
      var i = iz * L.nx + ix; if (L.state[i] !== 0 && L.state[i] !== 3) continue;
      if (dist(hx, hz, L.px[i], L.pz[i]) > R) continue;
      L.state[i] = 1; L.t[i] = 0; L.anim.push(i); if (L.cutList.indexOf(i) < 0) { L.cutList.push(i); L.cutN++; } cut++;
      L.inst.setColorAt(i, tuftCol.setRGB(stripe ? 0.5 : 0.34, stripe ? 0.78 : 0.6, stripe ? 0.34 : 0.24)); L.inst.instanceColor.needsUpdate = true;
      if (save.ch4.bag < C4.bag) save.ch4.bag++; else if (mow.bagWarnT <= 0) { mow.bagWarnT = 8; toast(C4.fullBag); }
      var P = mow.parts.filter(function (q) { return q.life <= 0; })[0];
      if (P) { P.life = 0.45 + Math.random() * 0.3; P.x = L.px[i]; P.y = L.py[i] + 0.3; P.z = L.pz[i]; P.vx = -Math.sin(heading) * 2 + (Math.random() - 0.5) * 2; P.vz = -Math.cos(heading) * 2 + (Math.random() - 0.5) * 2; P.vy = 1.6 + Math.random() * 1.4; P.s.visible = true; }
    }
    if (cut) { buzz(6); if (L.site) siteCheck(L.site); clipHUD(); if (Math.random() < 0.02) roosterEvent('mow'); }
    if (mow.reel) mow.reel.rotation.x += dt * 22 * spd;
  }
  mowSound(mow.on, cut > 0, spd);
  // every cutting tuft eases down; every cut one grows back after a while
  lawns.forEach(function (L2) {
    var ch = false;
    for (var a = L2.anim.length - 1; a >= 0; a--) {
      var j = L2.anim[a]; L2.t[j] += dt / 0.22; var k = Math.min(1, L2.t[j]), e = 1 - Math.pow(1 - k, 3);
      L2.h[j] = 1 + (0.16 - 1) * e; tuftMatrix(L2, j); ch = true; if (k >= 1) { L2.state[j] = 2; L2.cutAt[j] = now; L2.anim.splice(a, 1); }
    }
    if (L2.cutList.length && (L2.regT = (L2.regT || 0) - dt) <= 0) {
      L2.regT = 1;
      for (var c = L2.cutList.length - 1; c >= 0; c--) {
        var q = L2.cutList[c]; if (L2.state[q] !== 2 && L2.state[q] !== 3) continue; var age = now - L2.cutAt[q] - C4.regrow; if (age < 0) continue;
        L2.state[q] = 3; L2.h[q] = Math.min(1, 0.16 + age / 30 * 0.84); tuftMatrix(L2, q); ch = true;
        if (L2.h[q] >= 1) { L2.state[q] = 0; L2.cutList.splice(c, 1); L2.cutN--; L2.inst.setColorAt(q, tuftCol.setRGB(L2.tall[0], L2.tall[1], L2.tall[2])); L2.inst.instanceColor.needsUpdate = true; }
      }
    }
    if (ch) L2.inst.instanceMatrix.needsUpdate = true;
    L2.inst.visible = L2.area === areaAt(px).id;
  });
  mow.parts.forEach(function (P) { if (P.life <= 0) return; P.life -= dt; P.vy -= 9 * dt; P.x += P.vx * dt; P.y = Math.max(groundY(P.x, P.z) + 0.03, P.y + P.vy * dt); P.z += P.vz * dt; P.s.position.set(P.x, P.y, P.z); if (P.life <= 0) P.s.visible = false; });
}
function clipHUD() { var el = $('clip'); if (!el) return; var show = save.ch4.mower, v = save.v25; el.hidden = !show; if (show) el.textContent = 'Clippings: ' + save.ch4.bag + ' / ' + C4.bag + (save.ch4.bag >= C4.bag ? ' (full)' : '') + ((save.ch4.stage | 0) >= 1 ? ' · biogas ' + Math.floor(save.ch4.gas || 0) : '') + (v && v.mulch ? ' · mulch ' + v.mulch : '') + (v && v.tanks ? ' · tanks ' + v.tanks : '') + (v && v.greens ? ' · greens ' + v.greens : '') + (v && (v.wall.stones || v.wall.posts) ? ' · stones ' + v.wall.stones + ' · posts ' + v.wall.posts : ''); }
// --- the digester: clippings in, biogas out. Stages: the stove, the lamps, then Hoʻoulu.
function feedDigester() {
  var n = save.ch4.bag; if (!n) return; save.ch4.bag = 0; var gas = n * C4.gasPer; save.ch4.made = Math.round((save.ch4.made + gas) * 10) / 10;
  burst(PLACES.kalDigester.x, groundY(PLACES.kalDigester.x, PLACES.kalDigester.z) + 2, PLACES.kalDigester.z, 18);
  save.ch4.gas = Math.round(((save.ch4.gas || 0) + gas) * 10) / 10;   // v2.5: biogas stored for the machine and the methane tanks
  toast('Clippings in! Biogas +' + Math.round(gas) + ' (made ' + Math.round(save.ch4.made) + ', stored ' + Math.floor(save.ch4.gas) + ')'); persist(); clipHUD(); kalVisuals(); ch4StageCheck();
}
function ch4Stage() { var n = 0; C4.stages.forEach(function (v) { if (save.ch4.made >= v) n++; }); return n; }
function ch4StageCheck() {
  var s = ch4Stage(); if (s <= (save.ch4.stage | 0)) return;
  var ids = ['kalStove', 'kalLights', 'kalHooulu'], kcs = [C4.kc.stove, C4.kc.lights, C4.kc.hooulu], next = (save.ch4.stage | 0);
  save.ch4.stage = next + 1; save.coins += kcs[next] || 0; persist(); refreshHUD(); kalVisuals();
  pendingScene = ids[next]; setTimeout(function () { toast((['The biogas stove is lit', 'The lamps are on', 'Hoʻoulu'])[next] + '! +' + (kcs[next] || 0) + ' KC'); }, 400);
}
function kalVisuals(load) {
  var st = save.ch4.stage | 0, dome = KAL.dome; if (dome) dome.scale.y = 0.25 + 0.75 * (st >= 3 ? 1 : Math.min(1, save.ch4.made / C4.stages[Math.min(st, C4.stages.length - 1)]));
  if (KAL.stove) KAL.stove.flame.visible = st >= 1;
  KAL.lamps.forEach(function (b) { b.material.color.setHex(st >= 2 ? (isNight() ? 0xffd77a : 0xf3e7c0) : 0x55534c); });
  KAL.ki.forEach(function (k) { if (save.ch4.ki[k.id] && !k.g) k.g = kiPlant(k.x, k.z); });
  if (load && st >= 3 && !KAL.split) kalSplit(true);
}
function ch4StoryTick() {   // after a scene: make sure the kauhale split happened, and finish the chapter when every village has grown
  ch4StageCheck();   // a big bag can cross two stages: the next one plays after this scene
  if ((save.ch4.stage | 0) >= 3 && !KAL.split) kalSplit(false);
  if (!save.v25.sustain && tradesAll() && !pendingScene) pendingScene = 'ch4Sustain';   // v2.5: the keiki know the four trades
}
function kiPlant(x, z) {   // a kī plant: a stalk and a crown of long leaves
  var g = new THREE.Group(); g.position.set(x, groundY(x, z), z); scene.add(g);
  var stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.3, 6), mat(0x6b5a3a)); stalk.position.y = 0.65; g.add(stalk);
  for (var i = 0; i < 9; i++) { var lf = box(0.14, 0.02, 0.85, i % 3 ? 0x3f7a2e : 0x2f6b2a), arm = new THREE.Group(); arm.position.y = 1.3; arm.rotation.y = i * 0.7; lf.position.z = 0.36; lf.rotation.x = -0.45 - (i % 2) * 0.35; arm.add(lf); g.add(arm); }
  return g;
}
// The longhouse grows into a kauhale: each section slides to its own place and becomes its own hale, with kī around it
var SPLIT = [[-21, -4], [-8, -15], [8, -15], [2, 40], [21, -4]];
function kalSplit(instant) {
  var p = PLACES.kalLonghouse; KAL.split = { t: instant ? 1 : 0, dur: 4 };
  KAL.sections.forEach(function (s, i) { var q = at(p, SPLIT[i][0], SPLIT[i][1]); s.to = { x: q.x, z: q.z }; s.from = { x: s.g.position.x, z: s.g.position.z }; });
  if (instant) kalSplitStep(0);
}
function kalSplitStep(dt) {
  var S = KAL.split; if (!S || S.done) return; S.t = Math.min(1, S.t + dt / S.dur); var e = S.t * S.t * (3 - 2 * S.t), p = PLACES.kalLonghouse;
  KAL.sections.forEach(function (s, i) {
    var k = clamp(e * 1.25 - i * 0.06, 0, 1), x = s.from.x + (s.to.x - s.from.x) * k, z = s.from.z + (s.to.z - s.from.z) * k;
    s.g.position.set(x, groundY(x, z) - 0.3 + Math.sin(k * Math.PI) * 0.8, z); s.g.rotation.y = p.face + (i === 3 ? Math.PI / 2 : 0) * k;
    if (i === 4 && KAL.stove) { var sq = at({ x: x, z: z, face: p.face }, 2.2, 2); KAL.stove.g.position.set(sq.x, groundY(sq.x, sq.z), sq.z); }
  });
  if (S.t >= 1) {
    S.done = true; if (KAL.label) KAL.label.visible = false;
    KAL.sections.forEach(function (s, i) {
      s.col.x = s.to.x; s.col.z = s.to.z; s.col.face = p.face + (i === 3 ? Math.PI / 2 : 0);
      var lb = label((C4.hale && C4.hale[i]) || 'Hale', 18); lb.position.set(s.to.x, groundY(s.to.x, s.to.z) + 7.5, s.to.z); scene.add(lb);
      [[-3.6, 4.4], [3.6, 4.4]].forEach(function (o) { var q = at({ x: s.to.x, z: s.to.z, face: s.col.face }, o[0], o[1]); kiPlant(q.x, q.z); });
    });
  }
}
// --- (v2.5) the village sites are kupuna yards now: siteCheck is in the v2.5 block; growVillage stays for reference but is not used
function growVillage(site, instant) {
  if (site.g) return; var g = new THREE.Group(); scene.add(g); site.g = g; site.grow = instant ? 1 : 0;
  var spots = [[-6, -5, 0], [6, -5, 0], [0, 6, Math.PI]], thatch = 0x9c7a3c;
  spots.forEach(function (s) {
    var h = new THREE.Group(), x = site.x + s[0], z = site.z + s[1]; h.position.set(x, groundY(x, z) - 0.2, z); h.rotation.y = s[2];
    var w = box(4, 2.6, 3.4, 0xb38b5d); w.position.y = 1.3; h.add(w); [-1, 1].forEach(function (sd) { var r = box(4.3, 0.25, 2.5, thatch); r.position.set(0, 3.3, sd * 0.95); r.rotation.x = sd * 0.65; h.add(r); }); g.add(h);
    colliders.push({ x: x, z: z, face: s[2], hw: 2.3, hd: 2, r: 3.2 });
  });
  for (var r = 0; r < 4; r++) { var bed = box(6, 0.25, 0.7, 0x5a3d22), x2 = site.x + 1, z2 = site.z - 0.5 + r * 1.3; bed.position.set(x2, groundY(x2, z2) + 0.12, z2); g.add(bed); for (var c = 0; c < 5; c++) { var pl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), mat(0x4f8f3a)); pl.position.set(x2 - 2.4 + c * 1.2, groundY(x2, z2) + 0.4, z2); g.add(pl); } }
  var dg = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, 1.4, 12), mat(0x2f4a35)), dx = site.x + 9, dz = site.z + 4; dg.position.set(dx, groundY(dx, dz) + 0.7, dz); g.add(dg);
  var lb = label(site.name, 20); lb.position.set(site.x, groundY(site.x, site.z) + 8, site.z); g.add(lb);
  g.scale.y = instant ? 1 : 0.01; if (!instant) burst(site.x, groundY(site.x, site.z) + 1, site.z, 30);
}
function ch4WorldTick(dt) {
  if (KAL.split && !KAL.split.done) kalSplitStep(dt);
  ch4Sites.forEach(function (s) { if (s.g && s.grow < 1) { s.grow = Math.min(1, s.grow + dt / 2.5); var e = 1 - Math.pow(1 - s.grow, 3); s.g.scale.y = Math.max(0.01, e); } });
  if (areaAt(px).id === 'kalae') {
    KAL.turbines.forEach(function (h, i) { h.rotation.z += dt * (1.1 + 0.15 * Math.sin(i)); });
    if (KAL.stove && KAL.stove.flame.visible) { var f = KAL.stove.flame; f.scale.set(0.45 + Math.random() * 0.1, 0.62 + Math.random() * 0.16, 1); }
    if ((KAL.lampT = (KAL.lampT || 0) - dt) <= 0) { KAL.lampT = 2; kalVisuals(); }
  }
}
// --- objective, missions, talk, prompts and actions
function ch4Objective(o) {
  if (!ch4Open() || !(o && o.id === 'done') && !save.ch4.open) return null;
  var ch = C4.title, A = areaAt(px).id, t;
  if (save.v25.sustain) return ch6Objective() || ch5Objective() || { id: 'ch4done', ch: ch, text: 'Chapter 4 complete. The keiki keep Ka Lae going. Kupuna jobs, the Kaimū market and the Hilo Moa Gym are open.', target: null };   // v2.6: then Nā Kauhale
  if (!save.ch4.arrived) return { id: 'ch4bus', ch: ch, toast: 'Chapter 4', text: A === 'hilo' ? 'Take the Highway 11 bus from Hilo down to Ka Lae (South Point)' : 'Go to Hilo and take the Highway 11 bus to Ka Lae (South Point)', target: A === 'hilo' ? 'hiloBusKalae' : A === 'puna' ? 'hiloRoad' : A === 'honokaa' ? 'honBus' : A === 'volcano' ? 'volBus' : null };
  if (!save.ch4.met) return { id: 'ch4meet', ch: ch, toast: 'New objective', text: 'Meet Uncle Kalani at the community longhouse', target: A === 'kalae' ? 'kalani' : null };
  if (kiCount() < C4.ki) return { id: 'ch4ki', ch: ch, text: 'Plant kī along both sides of the longhouse (' + kiCount() + '/' + C4.ki + ')', target: A === 'kalae' ? 'kalLonghouse' : null };
  var st = save.ch4.stage | 0;
  if (st < 3) { var nx = C4.stages[st], what = ['light the stove', 'turn on the lamps', 'grow the longhouse into a kauhale'][st]; return { id: 'ch4gas', ch: ch, text: 'Mow the grass and fill the digester: biogas ' + Math.floor(save.ch4.made) + '/' + nx + ' to ' + what, target: A !== 'kalae' ? null : save.ch4.bag >= 60 ? 'kalDigester' : 'kalField' }; }
  return ch4ObjectiveV25(ch, A);   // v2.5: the machine, the Hale Kula and the trades
}
function ch4Target(t) {   // targets that are not places or people
  var t5 = ch4TargetV25(t) || v26Target(t) || v30Target(t); if (t5) return t5;   // v3.0 too   // v2.5, v2.6
  if (t === 'kalField') { var best = null, bd = 1e9; lawns.forEach(function (L) { if (L.area === 'kalae') { var d = dist(px, pz, L.cx, L.cz); if (d < bd) { bd = d; best = L; } } }); return best ? { x: best.cx, z: best.cz } : null; }
  if (t && t.indexOf('site:') === 0) { var s = ch4Sites.filter(function (q) { return q.id === t.slice(5); })[0]; return s ? { x: s.x, z: s.z } : null; }
  return null;
}
function ch4Missions(out) {
  if (!ch4Open()) return;
  out.push({ text: save.v25.sustain ? 'Chapter 4 · Hoʻoulu: the keiki keep Ka Lae going (done)' : 'Ka Lae: kī ' + kiCount() + '/' + C4.ki + ' · biogas made ' + Math.floor(save.ch4.made) + ' · machine ' + (machineBuilt() ? (machineOn() ? 'on' : 'out of biogas') : 'not built') + ' · trades ' + Object.keys(save.v25.trades).length + '/' + (V5.trades || []).length, done: !!save.v25.sustain });
}
function talkKalani() {
  var L = (STORY && STORY.lines.kalani) || {};
  if (!save.ch4.met) return talkScene('kalani', 'kalMeet', function () { save.ch4.met = true; save.ch4.mower = true; persist(); refreshHUD(); clipHUD(); toast('You got a push mower and kī cuttings'); });
  if (save.v25.sustain) return say('kalani', L.done);
  if (kiCount() < C4.ki) return say('kalani', L.ki);
  return say('kalani', (save.ch4.stage | 0) < 3 ? L.mow : machineBuilt() ? (L.machine || L.grow) : L.grow);   // v2.5
}
function ch4Consider(A, consider) {
  if (A.id === 'hilo') {
    var b = PLACES.hiloBusKalae, open = ch4Open();
    consider('busKalae', b, b.x, b.z, 6, 0.6, !open ? 'Bus to Ka Lae · Highway 11 via Volcano and Kaʻū. It runs from Chapter 4.' : save.khpaId ? 'Hold F to take the bus down Highway 11 to Ka Lae (South Point)' : 'The Ko Hawaiʻi Pae ʻĀina bus needs a KHPA bus pass. Get yours at the KHPA Office on Keawe St.', !open || !save.khpaId);
  }
  if (A.id !== 'kalae') return;
  var kb = PLACES.kalBus; consider('kalBus', kb, kb.x, kb.z, 6, 0.6, 'Hold F to take the bus back to Hilo');
  var pt = PLACES.kalPoint; consider('kalPoint', pt, pt.x, pt.z, 9, 0.4, 'Hold F to look out from Ka Lae');
  if (save.ch4.met) KAL.ki.forEach(function (k) { if (!save.ch4.ki[k.id]) consider('kiPlant', k, k.x, k.z, 2.6, 0.7, 'Hold F to plant kī'); });
  var d = PLACES.kalDigester, dd = d.door;
  consider('digest', d, dd.x, dd.z, 4.5, 0.6, save.ch4.bag ? 'Hold F to empty ' + save.ch4.bag + ' clippings into the digester' : 'Biogas digester · made ' + Math.floor(save.ch4.made) + '. Mow grass to fill your bag.', !save.ch4.bag);
}
function ch4Act(t) {
  if (t.type === 'busKalae') { playCutscene('toKalae', function () { if (!save.ch4.arrived) { save.ch4.arrived = true; persist(); refreshHUD(); } }); return true; }
  if (t.type === 'kalBus') { playCutscene('fromKalae'); return true; }
  if (t.type === 'kalPoint') { roosterSay(C4.point, true); return true; }
  if (t.type === 'kiPlant') {
    save.ch4.ki[t.obj.id] = 1; t.obj.g = kiPlant(t.obj.x, t.obj.z); burst(t.obj.x, groundY(t.obj.x, t.obj.z) + 0.6, t.obj.z, 10); buzz(20);
    var n = kiCount(); if (n >= C4.ki) { save.coins += C4.kc.ki || 10; toast('Kī on both sides of the longhouse! +' + (C4.kc.ki || 10) + ' KC'); } else toast('Kī planted (' + n + '/' + C4.ki + ')');
    persist(); refreshHUD(); return true;
  }
  if (t.type === 'digest') { feedDigester(); return true; }
  return false;
}
function ch4Action(name) {
  if (name === 'toKalae') { teleport(PLACES.kalArrive); return true; }
  if (name === 'fromKalae') { var b = PLACES.hiloBusKalae, q = at(b, 0, 3); teleport({ x: q.x, z: q.z, face: b.face }); return true; }
  if (name === 'kalSplit') { if (!KAL.split) kalSplit(false); return true; }
  if (name === 'chapter4Complete') { save.v25.sustain = true; if (!save.ch4.done) { save.ch4.done = true; save.coins += C4.kc.done || 100; save.trust = clamp(save.trust + (C4.trust.done || 10), 0, 100); persist(); refreshHUD(); toast('Chapter 4 complete! +' + (C4.kc.done || 100) + ' KC'); } return true; }
  return false;
}
// restore what a save already has
kalVisuals(true); clipHUD();
function kalZone(x, z) {
  var lh = PLACES.kalLonghouse, d = z - kalCoast(x - KAL_OX);
  if (dist(x, z, lh.x, lh.z) < 34) return 'Ka Lae · ' + ((save.ch4.stage | 0) >= 3 ? 'The kauhale' : 'Community longhouse');
  if (dist(x, z, PLACES.kalDigester.x, PLACES.kalDigester.z) < 10) return 'Ka Lae · Biogas digester';
  if (lawnAt(x, z)) return 'Ka Lae · Grass field';
  if (dist(x, z, PLACES.kalPoint.x, PLACES.kalPoint.z) < 30 || d < 20) return 'Ka Lae · The point';
  if (z > 180) return 'Ka Lae · Below the wind turbines';
  return 'Ka Lae · South Point';
}

/* ============================== v2.3 MANA SPREADS: more hula, and people glow with your mana ============================== */
// As your mana meter fills, the hula spreads. Each hula group gains a dancer at 5, 10 and 15 mana, and from 10 mana neighbors
// start their own community hula at the kauhale, on the Bayfront, at KaRas and in Honokaʻa. That growth follows the highest mana
// you have reached, so spending mana in the Palm Guard never sends dancers home. When you talk with someone, you both glow and
// rings of light radiate out with your mana right now; from 10 mana, people near you glow softly too.
var MS = (STORY && STORY.manaSpread) || {}, MANA_TIERS = MS.tiers || [5, 10, 15];
function manaTier(m) { m = m === undefined ? (save.manaPeak | 0) : m; var t = 0; MANA_TIERS.forEach(function (v) { if (m >= v) t++; }); return t; }
var glowTex = (function () {
  var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(255,240,190,1)'); gr.addColorStop(0.35, 'rgba(255,211,77,.55)'); gr.addColorStop(1, 'rgba(255,190,60,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
function auraSprite() { var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd34d, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); s.visible = false; return s; }
var manaGlow = { auras: {}, me: null, rings: [], ringT: 0, last: null, lastT: 0, circles: [] };
(function () {   // a small pool of rings that radiate out along the ground
  var geo = new THREE.RingGeometry(0.92, 1, 40); geo.rotateX(-Math.PI / 2);
  for (var i = 0; i < 8; i++) { var r = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); r.visible = false; scene.add(r); manaGlow.rings.push({ m: r, t: 0, life: 0, max: 1 }); }
})();
function manaPeakCheck() {
  var m = save.mana | 0; if (m <= (save.manaPeak | 0)) return;
  var t0 = manaTier(), t1 = manaTier(m); save.manaPeak = m; persist();
  if (t1 > t0) { var L = MS.lines || []; toast(L[t1 - 1] || 'Your mana is spreading: more hula in the communities'); }
}
// Community hula: small lines of dancers (no hoʻopaʻa) at community places, placed now and dressed the first time they show
(MS.circles || []).forEach(function (c, ci) {
  var p = PLACES[c.at]; if (!p) return; var q = at(p, c.off[0], c.off[1]), A = areaAt(q.x);
  function clear(x, z) {
    var y0 = groundY(x, z); if (areaAt(x) !== A || y0 < 1.2) return false;
    for (var i = -1; i <= 1; i++) { var s = at({ x: x, z: z, face: p.face }, i * 3, 0); if (!walkable(s.x, s.z) || Math.abs(groundY(s.x, s.z) - y0) > 1.2) return false; }
    for (var n in npcs) if (dist(x, z, npcs[n].x, npcs[n].z) < 6) return false;
    return !nearRoad(x, z, 4);
  }
  var f = findGround(q.x, q.z, clear), root = new THREE.Group(); root.visible = false; scene.add(root);
  manaGlow.circles.push({ id: 'circle' + ci, at: c.at, tier: c.tier || 2, x: f[0], z: f[1], face: p.face, root: root, dancers: [], name: c.name || '' });
});
function animateManaSpread(tt, dt) {
  var tier = manaTier(), cx = cs && cs.cam ? camera.position.x : px, cz = cs && cs.cam ? camera.position.z : pz, k = save.mana / MANA.max;
  // more dancers in each hula group
  hulaGroups.forEach(function (g) {
    if (!g.root.visible) return; g.extra = g.extra || [];
    var slots = [[-6, 0.2], [6, 0.2], [0, 3.6]];
    if (g.extra.length < Math.min(tier, slots.length) && hulaDancer) {   // one new dancer a frame, so the game never stalls building them
      var i = g.extra.length, s = at(g.p, slots[i][0], slots[i][1]), d = hulaDancer(HULA_LOOKS[(i + 1) % HULA_LOOKS.length], false);
      d.ok = walkable(s.x, s.z) && Math.abs(groundY(s.x, s.z) - groundY(g.p.x, g.p.z)) < 1.4; d.g.position.set(s.x, groundY(s.x, s.z), s.z); d.g.rotation.y = g.p.face; d.g.visible = d.ok; g.root.add(d.g); g.extra.push(d);
    }
    g.extra.forEach(function (d, i) { d.g.visible = d.ok && i < tier; if (d.g.visible && d.rig) d.rig.update(dt, { speed: 0, hula: true, clock: tt + 0.05 * (i + 1) }); });
    if (tier >= 2) { if (!g.aura) { g.aura = auraSprite(); g.aura.position.set(g.p.x, groundY(g.p.x, g.p.z) + 2, g.p.z); g.root.add(g.aura); } g.aura.visible = k > 0; g.aura.scale.set(9 + 5 * k, 6 + 3 * k, 1); g.aura.material.opacity = (0.08 + 0.18 * k) * (0.8 + 0.2 * Math.sin(tt * 2)); }
  });
  // community hula
  manaGlow.circles.forEach(function (c) {
    var on = tier >= c.tier && !isNight() && dist(cx, cz, c.x, c.z) < 110; c.root.visible = on; if (!on) return;
    if (c.dancers.length < 3 && hulaDancer) { var i = c.dancers.length, s = at(c, (i - 1) * 3, i === 1 ? 0.8 : 0), d = hulaDancer(HULA_LOOKS[(i + 2) % HULA_LOOKS.length], false); d.g.position.set(s.x, groundY(s.x, s.z), s.z); d.g.rotation.y = c.face; c.root.add(d.g); c.dancers.push(d); }   // one a frame
    c.dancers.forEach(function (d, i) { if (d.rig) d.rig.update(dt, { speed: 0, hula: true, clock: tt + i * 0.03 }); });
  });
}
// The glow: whoever you are talking with (and you) glow and radiate with your mana; at 10 mana or more, people nearby glow softly
function manaGlowTick(dt) {
  var now = performance.now() / 1000, k = save.mana / MANA.max, talkId = cs && cs.npcId ? cs.npcId : null;
  if (talkId) { manaGlow.last = talkId; manaGlow.lastT = now; } else if (manaGlow.last && now - manaGlow.lastT < 1.5) talkId = manaGlow.last;
  var A = areaAt(px).id, soft = save.mana >= (MS.softAt || 10), pulse = 0.85 + 0.15 * Math.sin(now * 3);
  Object.keys(npcs).forEach(function (id) {
    var n = npcs[id], near = n.area === A && dist(px, pz, n.x, n.z) < 14 && n.g.visible !== false, a = manaGlow.auras[id];
    var inten = k <= 0 ? 0 : id === talkId ? 0.35 + 0.65 * k : near && soft ? 0.22 * k : 0;
    if (!inten && !a) return;
    if (!a) { a = manaGlow.auras[id] = auraSprite(); a.position.y = 1.5; n.g.add(a); a.cur = 0; }
    a.cur += (inten - a.cur) * Math.min(1, dt * 4); a.visible = a.cur > 0.01;
    if (a.visible) { var sz = 2.2 + 3.2 * a.cur; a.scale.set(sz, sz * 1.25, 1); a.material.opacity = Math.min(0.9, a.cur * 0.85) * pulse; }
  });
  if (!manaGlow.me) { manaGlow.me = auraSprite(); manaGlow.me.position.y = 1.5; player.add(manaGlow.me); manaGlow.me.cur = 0; }
  var me = manaGlow.me, mi = talkId && k > 0 ? 0.25 + 0.5 * k : 0; me.cur += (mi - me.cur) * Math.min(1, dt * 4); me.visible = me.cur > 0.01;
  if (me.visible) { var ms = 2 + 2.6 * me.cur; me.scale.set(ms, ms * 1.25, 1); me.material.opacity = Math.min(0.8, me.cur * 0.8) * pulse; }
  // rings of light radiate out from the person you're talking with
  manaGlow.ringT -= dt;
  if (talkId && k > 0 && npcs[talkId] && manaGlow.ringT <= 0) {
    manaGlow.ringT = 1.3 - 0.6 * k; var R = manaGlow.rings.filter(function (r) { return r.life <= 0; })[0], n2 = npcs[talkId];
    if (R) { R.life = R.t = 1.6; R.max = 2.5 + 7 * k; R.k = k; R.m.position.set(n2.x, groundY(n2.x, n2.z) + 0.15, n2.z); R.m.visible = true; }
  }
  manaGlow.rings.forEach(function (r) {
    if (r.life <= 0) return; r.life -= dt; var u = 1 - Math.max(0, r.life) / r.t, s = 0.6 + (r.max - 0.6) * u;
    r.m.scale.set(s, 1, s); r.m.material.opacity = (0.25 + 0.5 * r.k) * (1 - u); if (r.life <= 0) r.m.visible = false;
  });
}

/* ============================== v2.3 KINS LEI: Kinsley's keiki gymnastics studio (Keawe St, Hilo) ============================== */
// Talk to Kinsley to open the keiki course (kins-lei.js): floor, beam and trampoline, up to three stars each. Rewards: each
// event's KC the first time you earn stars, a small bonus for two-star repeats, and the Kins Lei ribbon lei for two stars or
// more in all three. Outside, three keiki tumble on the mat in the daytime.
function talkKins() {
  var L = (STORY && STORY.lines.kinsley) || {};
  if (isNight()) return say('kinsley', L.night || 'Class is over for tonight.');
  if (!save.kins.met) return talkScene('kinsley', 'kinsMeet', function () { save.kins.met = true; persist(); refreshHUD(); openKins(); });
  openKins();
}
function openKins() {
  if (!window.KinsLei) { toast('Kins Lei did not load'); return; }
  keys = {}; window.KinsLei.open({ cfg: STORY && STORY.kinsLei, progress: save.kins, onResult: kinsResult, onClose: function () { persist(); refreshHUD(); } });
}
function kinsResult(id, r) {
  var K = (STORY && STORY.kinsLei) || {}, E = (K.events || []).filter(function (e) { return e.id === id; })[0] || {}, lines = [], kc = 0;
  if (!save.kins.paid[id]) { save.kins.paid[id] = true; kc += E.reward || 0; save.trust = clamp(save.trust + 2, 0, 100); lines.push('First stars: +' + (E.reward || 0) + ' KC, community trust +2.'); }
  else if (r.stars >= 2) { kc += K.repeat || 3; lines.push('Class bonus: +' + (K.repeat || 3) + ' KC.'); }
  if (!save.kins.ribbon && (K.events || []).length && K.events.every(function (e) { return (save.kins.stars[e.id] | 0) >= 2; })) {
    save.kins.ribbon = true; kc += K.ribbonKC || 25; lines.push('Kinsley gives you a ribbon lei: the Kins Lei! +' + (K.ribbonKC || 25) + ' KC.');
  }
  if (r.stars >= 3) crewBadge('tumbler');
  save.coins += kc; persist(); refreshHUD(); return lines;
}
function kinsBuild() {
  var looks = [['cart', '#ff6f91', '#ff6f91', 0.0105, true], ['hand', '#1fb5a8', '#1fb5a8', 0.0098, false], ['star', '#ffd34d', '#2b2b30', 0.0112, true]];
  looks.forEach(function (L, i) {
    var g = new THREE.Group(), pv = new THREE.Group(), k = { kind: L[0], g: g, pv: pv, rig: null, hip: L[3] * 52, ph: i * 1.7 };
    g.add(pv); scene.add(g);
    if (window.IziahRig && window.IZIAH_DATA) { try { k.rig = window.IziahRig.build(THREE, L[3]); dressRig(k.rig, { shirt: L[1], pants: L[2], hair: '#1d1410', longHair: L[4], head: 'none' }); k.rig.root.position.y = -k.hip; pv.add(k.rig.root); } catch (e) { k.rig = null; } }
    if (!k.rig) { var b = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 1.1, 8), mat(L[1])); b.position.y = 0.55 - k.hip; pv.add(b); }
    pv.position.y = k.hip; kinsKeiki.push(k);
  });
}
function kinsTick(dt) {
  KINS.inside = kinsInside(px, pz); if (KINS.roof) KINS.roof.visible = !KINS.inside && !(cs && cs.id === 'kinsMeet');   // v2.8: the roof lifts away inside
  var p = PLACES.kinsLei, near = p && areaAt(px).id === 'hilo' && dist(px, pz, p.x, p.z) < 140;
  if (!near) { kinsKeiki.forEach(function (k) { k.g.visible = false; }); return; }
  if (!kinsKeiki.length) kinsBuild();
  var day = !isNight(); kinsT += dt;
  kinsKeiki.forEach(function (k, i) {
    k.g.visible = day; if (!day) return;
    var t = kinsT + k.ph, pos, up = 0, arms = false;
    if (k.kind === 'cart') {   // cartwheels back and forth across the mat
      var c = t % 3, leg = Math.floor(t / 3) % 2 ? -1 : 1, s = Math.min(1, c / 1.3);
      pos = at(p, 5 + leg * (-2.6 + 5.2 * s), -1); k.pv.rotation.z = c < 1.3 ? -leg * s * 6.283 : 0; arms = c < 1.3; up = c < 1.3 ? 0.3 * Math.sin(s * Math.PI) : 0;
    } else if (k.kind === 'hand') {   // kick up to a handstand, hold, come down
      var h = t % 5, a = h < 0.5 ? h / 0.5 : h < 2.5 ? 1 : h < 3 ? 1 - (h - 2.5) / 0.5 : 0;
      pos = at(p, 7.5, 2.5); k.pv.rotation.x = a * Math.PI; up = a * 0.25; arms = a > 0;
    } else {   // star jumps
      var j = (t * 1.6) % 1; pos = at(p, -7.2, -2); up = 0.6 + Math.sin(j * Math.PI) * 0.9;   // on the trampoline arms = j > 0.15 && j < 0.85;
    }
    k.g.position.set(pos.x, groundY(pos.x, pos.z) + 0.16 + up, pos.z); k.g.rotation.y = p.face;
    if (k.rig) k.rig.update(dt, { speed: 0, hang: arms });
  });
}

/* ============================== v2.3 CREW ROOMS: play online with your crew ============================== */
// A parent turns crew rooms on for this device (Crew HQ, Crew Room tab). A grown-up makes a room code (like K7M-2QX) and
// shares it with the crew; everyone types it in. In a room you see each other as crew-colored figures with nickname tags and
// can send four preset signals: shaka, wave, over here, help (keys 1-4, the D-pad, or the buttons). Nicknames only, no chat,
// nothing is saved anywhere. Up to 8 per room. The connection itself is crew-net.js (Supabase Realtime).
var ROOM_MAX = 8, ROOM_KEY = 'khpa_crew_rooms';
var EMOTES = { shaka: { g: '🤙', t: 'Shaka!' }, wave: { g: '👋', t: 'Wave!' }, here: { g: '📍', t: 'Over here!' }, help: { g: '🆘', t: 'Help!' } };
var EMOTE_ORDER = ['shaka', 'wave', 'here', 'help'];
var DID = { albizia: 'pulled an albizia!', coqui: 'caught a coquí!', stone: 'uncovered a story stone!' };
var room = { allowed: false, on: false, connecting: false, code: '', made: '', host: false, conn: null, id: '', t: 0, list: [], peers: {}, sendT: 0, beatT: 0, last: null, didT: {}, didShown: 0, lost: false, emoteT: 0 };
try { room.allowed = localStorage.getItem(ROOM_KEY) === 'on'; } catch (e) {}
room.id = 'p' + Math.random().toString(36).slice(2, 10);   // a throwaway id for this visit only
function roomNet() { return window.CrewNet || null; }
var roomFramed = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();   // inside a preview frame (claude.ai): no online connection there
function roomBlocked(code) { try { return sessionStorage.getItem('khpa_room_out_' + code) === '1'; } catch (e) { return false; } }
function safeNick(n) { n = String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24); return !n || looksPersonal(n) ? 'Crew mate' : n; }
function safeColor(c) { return /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#1ec8e8'; }
function roomMeta() { return { id: room.id, nick: safeNick(save.crew.nick), color: safeColor(save.crew.color), host: room.host, t: room.t, a: areaAt(px).id }; }
function areaName(id) { return (AREAS[id] && AREAS[id].name) || 'the island'; }
function roomMsg(text, bad) { crewMsg('rm-msg', text, bad); }
// Join (or make and join) a room
function roomJoin(code, asHost) {
  var N = roomNet(); if (!N) { roomMsg('Crew rooms did not load. Reload the game to try again.', true); return; }
  code = N.cleanCode(code); if (!code) { roomMsg('Room codes have 6 letters and numbers, like K7M-2QX. Check it and try again.', true); return; }
  if (!save.crew.nick) { roomMsg('First make a crew nickname on your Crew Card. That is the name your crew sees.', true); return; }
  if (looksPersonal(save.crew.nick)) { roomMsg('Your crew nickname looks like an email or phone number. Pick a made-up name on your Crew Card first.', true); return; }
  if (roomBlocked(code)) { roomMsg('The host took you out of that room. Ask your crew lead for a new code.', true); return; }
  if (room.on || room.connecting) roomLeave(true);
  room.connecting = true; room.code = code; room.host = !!asHost; room.t = Date.now(); room.list = []; room.lost = false;
  roomMsg('Joining room ' + N.show(code) + '…'); renderRoom();
  var mine = room.t;
  N.connect({ code: code, me: roomMeta(), onPresence: roomPresence, onMessage: roomMessage, onStatus: function (s) { if (s === 'lost' && room.on) { room.lost = true; renderRoomBar(); if (openSet.crew && crewTab === 'room') renderRoom(); } } })
    .then(function (conn) {
      if (!room.connecting || room.t !== mine) { conn.leave(); return; }   // left before it connected
      room.conn = conn; room.on = true; room.connecting = false; room.sendT = 0; room.beatT = 0; room.last = null;
      roomMsg(''); toast('You joined crew room ' + N.show(code)); crewBadge('roomie'); renderRoom(); renderRoomBar();
    }, function (err) {
      if (room.t !== mine) return; room.connecting = false; room.code = ''; renderRoom();
      roomMsg(roomFramed ? "This preview can't go online, so crew rooms are blocked here. Open the game on KHPA.io to play in a crew room." :
        String(err && err.message) === 'lib' ? "Couldn't load crew rooms. Check the internet and try again." : "Couldn't reach the crew room. Check the internet and try again.", true);
    });
}
function roomLeave(quiet, why) {
  if (room.conn) try { room.conn.leave(); } catch (e) {}
  var was = room.on; room.conn = null; room.on = false; room.connecting = false; room.list = []; room.host = false; room.lost = false;
  Object.keys(room.peers).forEach(roomDropPeer); room.code = '';
  if (was && !quiet) toast(why || 'You left the crew room');
  renderRoomBar(); if (openSet.crew && crewTab === 'room') renderRoom();
}
// Who is here (presence)
function roomPresence(list) {
  var seen = {}, prev = room.list.map(function (m) { return m.id; });
  list = list.filter(function (m) { return m && typeof m.id === 'string' && m.id.length < 40; })
    .map(function (m) { return { id: m.id, nick: safeNick(m.nick), color: safeColor(m.color), host: !!m.host, t: +m.t || 0, a: AREAS[m.a] ? m.a : '' }; })
    .sort(function (a, b) { return a.t - b.t || (a.id < b.id ? -1 : 1); });
  var mine = list.map(function (m) { return m.id; }).indexOf(room.id);
  if (mine >= ROOM_MAX) { roomLeave(false, 'That crew room is full (8 players). Ask your crew lead.'); roomMsg('That crew room is full (8 players).', true); return; }
  list = list.slice(0, ROOM_MAX); room.list = list; room.lost = false;
  list.forEach(function (m) {
    seen[m.id] = 1; if (m.id === room.id) return;
    var p = room.peers[m.id] || (room.peers[m.id] = { id: m.id, x: 0, z: 0, h: 0, s: 0, vx: 0, vz: 0, at: 0, has: false, a: m.a, gx: 0, gz: 0, gh: 0, g: null, bub: null, bubT: 0, beam: null, beamT: 0 });
    p.nick = m.nick; if (p.color !== m.color) { p.color = m.color; if (p.g) roomRestyle(p); } p.host = m.host; if (m.a && !p.has) p.a = m.a;
    if (room.on && prev.length && prev.indexOf(m.id) < 0) toast(m.nick + ' joined the room');
  });
  Object.keys(room.peers).forEach(function (id) { if (!seen[id]) { if (room.on) toast(room.peers[id].nick + ' left the room'); roomDropPeer(id); } });
  renderRoomBar(); if (openSet.crew && crewTab === 'room') renderRoom();
}
// What they send (broadcast): positions, signals, the host's remove, and little "did it" moments
function roomMessage(ev, p) {
  if (!room.on || !p || typeof p !== 'object' || p.id === room.id) return;
  var q = room.peers[p.id];
  if (ev === 'kick') { if (p.to === room.id && q && q.host) { try { sessionStorage.setItem('khpa_room_out_' + room.code, '1'); } catch (e) {} roomLeave(false, 'The room host took you out of the crew room.'); } return; }
  if (!q) return;
  if (ev === 'pos') {
    var x = +p.x, z = +p.z; if (!isFinite(x) || !isFinite(z) || !AREAS[p.a]) return;
    var now = performance.now() / 1000, dtm = q.has ? Math.max(0.2, now - q.at) : 1;
    q.vx = q.has && q.a === p.a ? clamp((x - q.x) / dtm, -25, 25) : 0; q.vz = q.has && q.a === p.a ? clamp((z - q.z) / dtm, -25, 25) : 0;
    if (!q.has || q.a !== p.a) { q.gx = x; q.gz = z; }
    q.x = x; q.z = z; q.h = +p.h || 0; q.s = clamp(+p.s || 0, 0, 1); q.a = p.a; q.at = now; q.has = true;
  } else if (ev === 'emote' && EMOTES[p.e]) roomShowEmote(q, p.e);
  else if (ev === 'moa') moaMessage(q, p);   // v2.5 crew moa battles
  else if (ev === 'did' && DID[p.w]) { var t = performance.now(); if (!room.didShown || t - room.didShown > 4000) { room.didShown = t; toast(q.nick + ' ' + DID[p.w]); } }
}
function roomSend(ev, payload) { if (!room.on || !room.conn) return; payload.id = room.id; try { var r = room.conn.send(ev, payload); if (r && r.catch) r.catch(function () {}); } catch (e) {} }
function roomEmote(e) {
  if (!room.on || !EMOTES[e]) return; var t = performance.now(); if (room.emoteT && t - room.emoteT < 1200) return; room.emoteT = t;   // one signal a second or so
  roomSend('emote', { e: e }); toast('You sent: ' + EMOTES[e].g + ' ' + EMOTES[e].t); buzz(15);
}
function roomDid(w) { if (!room.on || !DID[w]) return; var t = performance.now(); if (room.didT[w] && t - room.didT[w] < 20000) return; room.didT[w] = t; roomSend('did', { w: w }); }
function roomKick(id) { if (!room.on || !room.host || !room.peers[id]) return; roomSend('kick', { to: id }); toast(room.peers[id].nick + ' was taken out of the room'); }
// Crew mates in the world: a figure in their crew color, a nickname tag, and signal bubbles
function roomTagTex(text, color) {
  var c = document.createElement('canvas'); c.width = 256; c.height = 64; var x = c.getContext('2d'), fs = 30;
  x.font = 'bold ' + fs + 'px system-ui,sans-serif'; while (x.measureText(text).width > 220 && fs > 14) { fs -= 2; x.font = 'bold ' + fs + 'px system-ui,sans-serif'; }
  var w = Math.min(248, x.measureText(text).width + 30); x.fillStyle = 'rgba(10,18,32,.85)'; x.beginPath(); x.rect(128 - w / 2, 8, w, 48); x.fill();
  x.fillStyle = color; x.fillRect(128 - w / 2, 8, 8, 48); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 132, 33);
  return new THREE.CanvasTexture(c);
}
function roomBuild(p) {
  var g = new THREE.Group(); g.visible = false; scene.add(g); p.g = g;
  if (window.IziahRig && window.IZIAH_DATA) { try { p.rig = window.IziahRig.build(THREE, 0.0155); dressRig(p.rig, { shirt: p.color, pants: '#1b1b1f', hair: '#1d1410', head: 'cap' }); g.add(p.rig.root); } catch (e) { p.rig = null; } }
  if (!p.rig) { p.body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 1.8, 8), mat(p.color)); p.body.position.y = 0.9; g.add(p.body); }
  p.ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.05, 24), new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
  p.ring.rotation.x = -Math.PI / 2; p.ring.position.y = 0.06; g.add(p.ring);
  p.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: roomTagTex(p.nick, p.color), transparent: true, depthWrite: false })); p.tag.scale.set(3.2, 0.8, 1); p.tag.position.y = 3.5; g.add(p.tag); p.tagNick = p.nick;
}
function roomRestyle(p) {
  if (p.rig) dressRig(p.rig, { shirt: p.color, pants: '#1b1b1f', hair: '#1d1410', head: 'cap' }); if (p.body) p.body.material.color.set(p.color);
  if (p.ring) p.ring.material.color.set(p.color); if (p.tag) { p.tag.material.map = roomTagTex(p.nick, p.color); p.tag.material.needsUpdate = true; p.tagNick = p.nick; }
}
function roomShowEmote(q, e) {
  var E = EMOTES[e], here = q.has && q.a === areaAt(px).id;
  toast(q.nick + ': ' + E.g + ' ' + E.t + (q.has && !here ? ' (in ' + areaName(q.a) + ')' : ''));
  if (!q.g) return;
  if (!q.bub) { q.bub = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); q.bub.scale.set(1.5, 1.5, 1); q.bub.position.y = 4.9; q.g.add(q.bub); }
  var c = document.createElement('canvas'); c.width = c.height = 96; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(48, 48, 44, 0, 6.283); x.fill(); x.font = '56px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(E.g, 48, 52);
  q.bub.material.map = new THREE.CanvasTexture(c); q.bub.material.needsUpdate = true; q.bub.visible = true; q.bubT = 3;
  if (e === 'here' || e === 'help') {   // a light beam so you can find them
    if (!q.beam) { q.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 60, 8, 1, true), new THREE.MeshBasicMaterial({ color: q.color, transparent: true, opacity: 0.35, depthWrite: false })); q.beam.position.y = 30; q.g.add(q.beam); }
    q.beam.material.color.set(e === 'help' ? '#ff4d5e' : q.color); q.beam.visible = true; q.beamT = 8;
  }
}
function roomDropPeer(id) {
  var p = room.peers[id]; if (!p) return; delete room.peers[id];
  if (p.g) { scene.remove(p.g); p.g.traverse(function (o) { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); if (o.material && o.material.map && o.material.map.dispose) o.material.map.dispose(); }); }
}
function roomTick(dt) {
  if (!room.on) return;
  // send where I am: about twice a second while moving (less in a full room), and a heartbeat every 5 seconds
  var n = Math.max(2, room.list.length), hz = Math.min(2, 40 / (n * (n - 1)));
  room.sendT -= dt; room.beatT -= dt;
  if (room.sendT <= 0 && !document.hidden) {
    var A = areaAt(px).id, L = room.last, moved = !L || L.a !== A || Math.hypot(px - L.x, pz - L.z) > 0.4 || Math.abs(heading - L.h) > 0.25;
    if (moved || room.beatT <= 0) {
      room.last = { x: px, z: pz, h: heading, a: A }; room.sendT = 1 / hz; room.beatT = 5;
      roomSend('pos', { a: A, x: Math.round(px * 10) / 10, z: Math.round(pz * 10) / 10, h: Math.round(heading * 100) / 100, s: Math.round((cs ? 0 : anim.speed) * 10) / 10 });
    }
  }
  var myA = areaAt(px).id, now = performance.now() / 1000, k = 1 - Math.exp(-8 * dt);
  Object.keys(room.peers).forEach(function (id) {
    var p = room.peers[id]; if (!p.has) return; if (!p.g) roomBuild(p); if (p.tagNick !== p.nick) roomRestyle(p);
    var vis = p.a === myA; p.g.visible = vis; if (!vis) return;
    var age = Math.min(1, now - p.at), ex = p.x + p.vx * age, ez = p.z + p.vz * age;   // a little prediction between messages
    p.gx += (ex - p.gx) * k; p.gz += (ez - p.gz) * k; var dh = Math.atan2(Math.sin(p.h - p.gh), Math.cos(p.h - p.gh)); p.gh += dh * k;
    p.g.position.set(p.gx, groundY(p.gx, p.gz), p.gz); p.g.rotation.y = p.gh;
    var sp = now - p.at < 1.5 ? p.s : 0;
    if (p.rig) p.rig.update(dt, { speed: sp, run: sp > 0.9 });
    if (p.bub && p.bubT > 0) { p.bubT -= dt; p.bub.position.y = 4.9 + Math.sin(now * 6) * 0.08; if (p.bubT <= 0) p.bub.visible = false; }
    if (p.beam && p.beamT > 0) { p.beamT -= dt; p.beam.material.opacity = 0.35 * Math.min(1, p.beamT / 2); if (p.beamT <= 0) p.beam.visible = false; }
  });
}
// The room strip on the screen (only while in a room)
function renderRoomBar() {
  var b = $('room-bar'); if (!b) return; b.hidden = !room.on; document.body.classList.toggle('in-room', room.on); if (!room.on) return;
  $('rb-code').textContent = 'Room ' + roomNet().show(room.code); var n = room.list.length || 1;
  $('rb-n').textContent = room.lost ? 'reconnecting…' : n + (n === 1 ? ' here' : ' in room');
}
EMOTE_ORDER.forEach(function (e, i) { var b = $('rb-' + e); if (b) b.addEventListener('click', function () { roomEmote(e); }); });
$('rb-open').addEventListener('click', function () { openCrew('room'); });
window.addEventListener('keydown', function (e) {   // keys 1-4 send signals while you're in a room
  if (!room.on || e.repeat || blocked() || cs) return; var m = /^Digit([1-4])$/.exec(e.code); if (m) roomEmote(EMOTE_ORDER[+m[1] - 1]);
});
window.addEventListener('pagehide', function () { if (room.conn) try { room.conn.leave(); } catch (e) {} });
// The Crew Room tab in Crew HQ
function renderRoom() {
  var N = roomNet(), st = !room.allowed ? 'off' : room.on ? 'in' : 'lobby';
  $('rm-off').hidden = st !== 'off'; $('rm-lobby').hidden = st !== 'lobby'; $('rm-in').hidden = st !== 'in';
  $('rm-allow').checked = room.allowed;
  if (st === 'lobby') {
    $('rm-join').disabled = room.connecting; $('rm-join').textContent = room.connecting ? 'Joining…' : 'Join room';
    $('rm-made').hidden = !room.made; if (room.made && N) $('rm-made-code').textContent = N.show(room.made);
    $('rm-preview').hidden = !roomFramed;
    $('rm-nick').textContent = save.crew.nick ? 'You will show up as "' + safeNick(save.crew.nick) + '".' : 'Make a crew nickname on your Crew Card first.';
  }
  if (st === 'in') {
    $('rm-code-show').textContent = N.show(room.code); $('rm-status').textContent = room.lost ? 'Reconnecting…' : room.host ? 'You made this room. You can take someone out of it.' : 'You are in the room.';
    var ul = $('rm-list'); ul.innerHTML = '';
    room.list.forEach(function (m) {
      var li = document.createElement('li'), dot = document.createElement('i'), nm = document.createElement('b'), where = document.createElement('span');
      dot.style.background = m.color; dot.setAttribute('aria-hidden', 'true'); nm.textContent = m.nick + (m.id === room.id ? ' (you)' : '') + (m.host ? ' · host' : '');
      var p = room.peers[m.id], a = m.id === room.id ? areaAt(px).id : p && p.has ? p.a : m.a; where.textContent = a ? 'in ' + areaName(a) : '';
      li.appendChild(dot); li.appendChild(nm); li.appendChild(where);
      if (room.host && m.id !== room.id) { var k = document.createElement('button'); k.type = 'button'; k.className = 'btn alt rm-kick'; k.textContent = 'Take out'; k.setAttribute('aria-label', 'Take ' + m.nick + ' out of the room'); k.addEventListener('click', function () { roomKick(m.id); }); li.appendChild(k); }
      if (m.id !== room.id && window.MoaBattle) li.appendChild(moaBtn(m));   // v2.5: ask for a moa battle
      if (m.id !== room.id && window.MoaFight) li.appendChild(mfBtn(m));   // v3.3: ask for a real-time Moa Fight
      ul.appendChild(li);
    });
    $('rm-count').textContent = room.list.length + ' of ' + ROOM_MAX;
  }
}
$('rm-allow').addEventListener('change', function () {
  room.allowed = this.checked; try { localStorage.setItem(ROOM_KEY, room.allowed ? 'on' : 'off'); } catch (e) {}
  if (!room.allowed) { roomLeave(true); room.made = ''; } roomMsg(room.allowed ? 'Crew rooms are on for this device.' : 'Crew rooms are off for this device.'); renderRoom();
});
$('rm-turnoff').addEventListener('click', function () { $('rm-allow').checked = false; $('rm-allow').dispatchEvent(new Event('change')); });
$('rm-join').addEventListener('click', function () { roomJoin($('rm-code').value, room.made && roomNet() && roomNet().cleanCode($('rm-code').value) === room.made); });
$('rm-code').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('rm-join').click(); });
$('rm-code').addEventListener('input', function () { var N = roomNet(), c = this.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); this.value = c.length > 3 ? c.slice(0, 3) + '-' + c.slice(3) : c; });
$('rm-make').addEventListener('click', function () { var N = roomNet(); if (!N) { roomMsg('Crew rooms did not load. Reload the game to try again.', true); return; } room.made = N.makeCode(); roomMsg(''); renderRoom(); });
$('rm-made-copy').addEventListener('click', function () {
  var N = roomNet(); copyText('Join our crew room in Explore the ʻĀina! Open Crew HQ, tap Crew Room, and type this code: ' + N.show(room.made), 'rm-msg', 'Copied! Paste it in a message to your crew.');
});
$('rm-made-join').addEventListener('click', function () { roomJoin(room.made, true); });
$('rm-to-card').addEventListener('click', function () { setCrewTab('card'); $('hq-nick').focus(); });
EMOTE_ORDER.forEach(function (e) { var b = $('rm-' + e); if (b) b.addEventListener('click', function () { roomEmote(e); }); });
$('rm-leave').addEventListener('click', function () { roomLeave(false); roomMsg('You left the room.'); });

/* ============================== v2.5 MĀLAMA: silver coins, kupuna jobs, the KHPA certificate, the market, Ka Lae grows up ============================== */
// The kupuna pay silver coins for lawn care, mulch, methane and greens (one job a day each). Silver buys merch for the mini-games
// at the Emporium. A Hale business needs a KHPA certificate (KHPA Office, Hilo); after Chapter 3 the popo check, and there are
// taxes without one (game rules only). At Ka Lae: the hot water and lights machine, the Hale Kula and four trades for the keiki,
// a stone wall against the pigs, Rooster grazing, the reef snorkel and aquaponics. The Kaimū farmers market (bands, the Rasta
// Rooster booth, a drum circle every 7th day) and the Hilo Moa Gym (moa battles, and crew battles in a crew room). Area music too.
var V5 = (STORY && STORY.v25) || {}, V5J = V5.jobs || { kupuna: [], pay: {}, need: {}, ask: {}, thanks: [] }, V5B = V5.biz || { fee: 10, names: ['My Hale business'], popo: {} };
var v25dbg = {};
function v25Norm() {
  var v = save.v25;
  ['jobs', 'trades', 'machine', 'give', 'rooted', 'kiaweCut', 'pileT'].forEach(function (k) { if (!v[k] || typeof v[k] !== 'object') v[k] = {}; });
  if (!v.wall || typeof v.wall !== 'object') v.wall = {}; if (!v.wall.built || typeof v.wall.built !== 'object') v.wall.built = {}; v.wall.stones = v.wall.stones | 0; v.wall.posts = v.wall.posts | 0;
  if (!v.aqua || typeof v.aqua !== 'object') v.aqua = {}; if (!v.aqua.parts || typeof v.aqua.parts !== 'object') v.aqua.parts = {};
  ['mulch', 'tanks', 'greens'].forEach(function (k) { v[k] = Math.max(0, v[k] | 0); }); v.give.mulch = v.give.mulch | 0; v.give.tanks = v.give.tanks | 0;
  if (typeof save.ch4.gas !== 'number') save.ch4.gas = 0;
  if (!v.gasInit) { v.gasInit = true; if ((save.ch4.stage | 0) >= 3) save.ch4.gas = Math.max(save.ch4.gas, 30); }   // saves from before v2.5 start the machine with a little gas
  var M = save.moa; if (!M.owned || typeof M.owned !== 'object') M.owned = { rooster: true }; M.owned.rooster = true;
  ['lvl', 'xp', 'beat'].forEach(function (k) { if (!M[k] || typeof M[k] !== 'object') M[k] = {}; });
  var R = save.reef; ['stars', 'best', 'species', 'paid'].forEach(function (k) { if (!R[k] || typeof R[k] !== 'object') R[k] = {}; });
  if (!save.merch || typeof save.merch !== 'object') save.merch = {};
  save.day = Math.max(0, save.day | 0);
}
v25Norm();
function merchHas(id) { return !!save.merch[id]; }
function ch3Done() { return !!save.story.ch3Done; }
function bizOk() { return !!save.biz.cert; }
function v25Open() { return !!((window.ReefSnorkel && window.ReefSnorkel.isOpen()) || (window.MoaBattle && window.MoaBattle.isOpen()) || (window.KonaFun && window.KonaFun.isOpen()) || (window.MoaFight && window.MoaFight.isOpen())); }   // v3.1: and the Kona games; v3.2 Moa Fight
window.__gameAudio = function () { return gameAudio(); };   // the mini-games share the game's one audio context
function freezeG(g) { g.updateMatrixWorld(true); g.traverse(function (o) { if (!o.isSprite) o.matrixAutoUpdate = false; }); return g; }   // v4.0: name labels (sprites) stay live, so their size can follow the camera   // static scenery: no per-frame matrix work
function moveNpc(n, x, z, face) { if (!n) return; n.x = x; n.z = z; n.face = n.home = face; n.area = areaAt(x).id; n.g.position.set(x, groundY(x, z), z); n.g.rotation.y = face; }
function silverText(n) { return n + ' silver coin' + (n === 1 ? '' : 's'); }
function dayName(d) { return ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][((d | 0) % 7 + 7) % 7]; }
function drumDay() { return (save.day | 0) % ((V5.market && V5.market.drumEvery) || 7) === 6; }
// One rig per frame, so meeting a crowd never stalls a frame (v2.5; the same idea as the hula dancers in v2.3.1)
var rigQueue = [];
function queueRig(fn) { rigQueue.push(fn); }
function rigQueueTick() { if (rigQueue.length) { var f = rigQueue.shift(); try { f(); } catch (e) { reportError(e, 'rig build'); } } }
function makeFolk(def, scale) {   // a background person: a rig if one is available, else a simple figure
  var g = new THREE.Group(), pv = new THREE.Group(), rig = null, sc = scale || 0.0155; g.add(pv); scene.add(g);
  if (window.IziahRig && window.IZIAH_DATA) { try { rig = window.IziahRig.build(THREE, sc); dressRig(rig, def); pv.add(rig.root); } catch (e) { rig = null; } }
  if (!rig) simpleFigure(pv, new THREE.Color(def.shirt), new THREE.Color(def.pants), 0x8b5a34);
  return { g: g, pv: pv, rig: rig };
}

/* ---- the day counter (for the kupuna jobs, the market and the drum circle) ---- */
var _onSunrise25 = onSunrise;
onSunrise = function () { save.day = (save.day | 0) + 1; _onSunrise25(); persist(); };

/* ---- music: a track for each area; the market band and the Sunday drum circle at Kaimū ---- */
function musicWant() {
  var A = areaAt(px).id;
  if (window.MoaBattle && window.MoaBattle.isOpen()) return 'battle';
  if (window.ReefSnorkel && window.ReefSnorkel.isOpen()) return 'reef';
  if (cs && cs.id === 'palaceFlight') return 'palace';
  var t = { puna: 'puna', hilo: 'hilo', honokaa: 'honokaa', volcano: 'volcano', kalae: 'kalae' }[A] || 'puna';
  if (t === 'puna' && marketOn() && MK.place && dist(px, pz, MK.place.x, MK.place.z) < 75) t = 'market';
  return t;
}
function musicTick() {
  if (!window.AreaMusic || !gAudio || gAudio.state !== 'running') return;
  if (!AreaMusic.ready()) { AreaMusic.start(gAudio); AreaMusic.volume((V5.music && V5.music.volume) || 0.5); }
  var on = save.music !== false, want = musicWant();
  var duck = !on || kulaOpen() ? 0 : kinsOpen() || coquiOpen() ? 0.35 : cs && cs.id !== 'palaceFlight' ? 0.6 : 1;
  AreaMusic.duck(duck); AreaMusic.track(on && duck > 0 ? want : null);
  var dk = want === 'market' && drumDay() && MK.place ? clamp(1.15 - dist(px, pz, MK.place.x, MK.place.z) / 60, 0, 1) : 0;
  AreaMusic.layer('drums', on && duck > 0 ? dk : 0);
}
function toggleMusic() { save.music = save.music === false; persist(); musicTick(); toast(save.music ? 'Music on' : 'Music off'); }

/* ---- kupuna yards (the v2.3 village sites) and their jobs ---- */
var KUP = [];
(function () {
  (V5J.kupuna || []).forEach(function (K, i) {
    var s = ch4Sites.filter(function (q) { return q.id === K.site; })[0], n = npcs[K.id]; if (!s) return;
    // v3.0.1: keep clear of building footprints that have no collider (the open-sided hula studio sat on Tūtū Malia's house)
    var roomy = function (x, z) { for (var id in PLACES) { var q = PLACES[id]; if (q.area !== s.area || !q.size) continue; if (dist(x, z, q.x, q.z) < Math.hypot(q.size[0], q.size[2]) / 2 + 4.5) return false; } return true; };
    var spot = null; [[17, -6], [-17, -6], [0, 17], [0, -17], [17, 6], [-17, 6], [24, 0], [-24, 0]].some(function (o) { var x = s.x + o[0], z = s.z + o[1]; if (walkable(x, z) && walkable(x + 3, z) && walkable(x - 3, z) && roomy(x, z)) { spot = { x: x, z: z }; return true; } return false; });
    if (!spot) spot = { x: s.x + 15, z: s.z };
    var face = Math.atan2(s.x - spot.x, s.z - spot.z), g = new THREE.Group(); g.position.set(spot.x, groundY(spot.x, spot.z) - 0.2, spot.z); g.rotation.y = face + Math.PI;
    var w = box(5, 2.8, 4, [0xe9dcc0, 0xd9c7a3, 0xf2e6d0][i % 3]); w.position.y = 1.4; g.add(w);
    [-1, 1].forEach(function (sd) { var r = box(5.4, 0.25, 2.8, 0x7a5a3a); r.position.set(0, 3.4, sd * 1.05); r.rotation.x = sd * 0.62; g.add(r); });
    var dr = box(1, 1.8, 0.15, 0x5b4028); dr.position.set(0, 0.9, -2.05); g.add(dr);
    var lb = label(K.yard, 18); lb.position.set(0, 7, 0); g.add(lb); scene.add(freezeG(g));
    colliders.push({ x: spot.x, z: spot.z, face: face, hw: 2.9, hd: 2.4, r: 3.8 });
    var nq = { x: spot.x + (s.x - spot.x) * 0.3, z: spot.z + (s.z - spot.z) * 0.3 };
    if (n) moveNpc(n, nq.x, nq.z, Math.atan2(s.x - nq.x, s.z - nq.z));
    KUP.push({ K: K, s: s, n: n, home: spot });
  });
})();
function kupById(id) { return KUP.filter(function (k) { return k.K.id === id; })[0]; }
function aquaRunning() { var a = save.v25.aqua; return !!(a.parts.tank && a.parts.beds && a.parts.pump && machineOn()); }
function jobTypes() { var t = ['lawn']; if (save.ch4.met) t.push('mulch'); if ((save.ch4.stage | 0) >= 1) t.push('methane'); if (save.v25.aqua.harvested) t.push('greens'); return t; }
function jobFor(k) {
  var J = save.v25.jobs[k.K.id];
  if (!J || J.day !== (save.day | 0)) {
    var ty = jobTypes(), i = KUP.indexOf(k); J = save.v25.jobs[k.K.id] = { day: save.day | 0, type: ty[((save.day | 0) + i) % ty.length], done: false, paid: false, taken: false };
  }
  return J;
}
function regrowLawn(L) {   // a fresh yard for a lawn job
  for (var i = 0; i < L.n; i++) { if (L.state[i] === 4) continue; L.state[i] = 0; L.h[i] = 1; tuftMatrix(L, i); L.inst.setColorAt(i, tuftCol.setRGB(L.tall[0], L.tall[1], L.tall[2])); }
  L.cutList = []; L.cutN = 0; L.anim = []; L.inst.instanceMatrix.needsUpdate = true; if (L.inst.instanceColor) L.inst.instanceColor.needsUpdate = true;
}
function jobReady(k, J) {
  if (J.type === 'lawn') return J.taken && lawnCut(k.s.lawn) >= (V5J.lawn || 0.7);
  var need = (V5J.need || {})[J.type] || 1;
  return J.type === 'mulch' ? save.v25.mulch >= need : J.type === 'methane' ? save.v25.tanks >= need : save.v25.greens >= need;
}
function jobText(k, J) { var need = (V5J.need || {})[J.type] || 1; return String((V5J.ask || {})[J.type] || '').replace('{n}', need); }
function talkKupuna(id) {
  var k = kupById(id); if (!k) return false;
  if (!save.ch4.mower) { kupGreet(k, ((V5J.greet || {})[id] || {}).need || V5J.locked); return true; }   // v3.0.2: aloha, a fruit, what they need
  var J = jobFor(k);
  if (J.paid) { say(id, V5J.done); return true; }
  if (!J.taken) { J.taken = true; if (J.type === 'lawn') regrowLawn(k.s.lawn); persist(); kupGreet(k, jobText(k, J)); toast('Kupuna job: ' + jobLabel(J.type) + ' for ' + k.n.def.name + ' · pays ' + silverText(jobPay(J.type))); refreshHUD(); return true; }
  if (!jobReady(k, J)) { say(id, jobText(k, J) + (J.type === 'lawn' ? ' (' + Math.round(lawnCut(k.s.lawn) * 100) + '% mowed)' : '')); return true; }
  payJob(k, J); return true;
}
// v3.0.2: a kupuna leads with aloha and, the first time each game day, a fruit from the yard for your Bag; then what they need
function kupGreet(k, line) {
  var id = k.K.id, G = (V5J.greet || {})[id] || {}, f = save.ai.fruit || (save.ai.fruit = {}), day = save.day | 0, fresh = !!(G.fruit && G.hi && f[id] !== day);
  if (fresh) { f[id] = day; save.bag[G.fruit] = (save.bag[G.fruit] | 0) + 1; persist(); refreshHUD(); }
  var who = npcs[id].def.name, cam = { at: 'npc', from: [1.4, 2.6, 6.4], to: [1.2, 2.4, 5.6], look: [0, 2.1, 0], dur: 1.6 }, rest = fresh || /^Aloha/.test(line) ? line : (V5J.hello || 'Aloha, keiki!') + ' ' + line;
  faceOff(id);
  playShots(fresh ? [{ cam: cam, who: who, text: G.hi }, { who: who, text: rest }] : [{ cam: cam, who: who, text: rest }], fresh ? function () {
    var it = findItem(G.fruit); toast('+1 ' + (it ? it.name : G.fruit) + ' in your Bag' + (it && foodOf(it) ? ' · ʻAi +' + foodOf(it) + ' when you eat it' : ''));
  } : null, id, 'line');
}
function jobLabel(t) { return { lawn: 'lawn care', mulch: 'mulch', methane: 'a methane tank', greens: 'greens' }[t] || t; }
function jobPay(t) { return (V5J.pay || {})[t] || 1; }
function payJob(k, J) {
  var need = (V5J.need || {})[J.type] || 1, pay = jobPay(J.type), tax = 0;
  if (J.type === 'mulch') save.v25.mulch -= need; else if (J.type === 'methane') save.v25.tanks -= need; else if (J.type === 'greens') save.v25.greens -= need;
  if (ch3Done() && !bizOk()) { tax = Math.max(1, Math.ceil(pay * (V5B.tax || 0.25))); pay = Math.max(0, pay - tax); save.biz.taxes = (save.biz.taxes | 0) + tax; }
  if (tax) { if (save.biz.taxDay !== (save.day | 0)) { save.biz.taxDay = save.day | 0; save.biz.taxToday = 0; } save.biz.taxToday = (save.biz.taxToday | 0) + tax; }   // v2.8: the popo can hand today's taxes back
  J.done = J.paid = true; save.silver = (save.silver | 0) + pay; save.biz.jobs = (save.biz.jobs | 0) + 1; save.biz.earned = (save.biz.earned | 0) + pay;
  save.trust = clamp(save.trust + 1, 0, 100); persist(); refreshHUD();
  var th = V5J.thanks || ['Mahalo!']; say(k.K.id, th[(save.biz.jobs | 0) % th.length]);
  setTimeout(function () { toast('+' + silverText(pay) + ' from ' + k.n.def.name + (tax ? ' · taxes −' + tax + ' (no KHPA certificate)' : '')); }, 300);
  if ((save.biz.jobs | 0) >= 5) crewBadge('kupuna');
  if ((save.biz.jobs | 0) === 1) pendingNote = 'silver';
  if (!bizOk() && !save.v25.fileSaid) { save.v25.fileSaid = true; persist(); setTimeout(function () { roosterQuip('file', null, true); toast('Next: file your Hale business paperwork at the KHPA Office on Keawe St (' + silverText(V5B.feeSilver || 1) + ')'); }, 2400); }   // v2.6
  bizAfterWork();
}
// lawn jobs: the yard counts as done once enough is mowed (by you or by Rooster)
function siteCheck(site) {
  var k = KUP.filter(function (q) { return q.s === site; })[0]; if (!k) return; var J = save.v25.jobs[k.K.id];
  if (J && J.day === (save.day | 0) && J.type === 'lawn' && J.taken && !J.paid && !J.told && lawnCut(site.lawn) >= (V5J.lawn || 0.7)) { J.told = true; persist(); toast('Yard mowed! Go tell ' + k.n.def.name + '.'); }
}

/* ---- the Hale business, the KHPA certificate and the popo (game rules only) ---- */
var popo = { g: null, on: false };
function popoCar() {
  if (popo.g) return popo.g; var g = new THREE.Group();
  var body = box(2.2, 1, 4.6, 0xf2f2ee); body.position.y = 0.8; g.add(body);
  var cab = box(2, 0.8, 2.4, 0x1b2a4a); cab.position.set(0, 1.65, -0.2); g.add(cab);
  var stripe = box(2.25, 0.25, 4.62, 0x1f4f9a); stripe.position.y = 0.95; g.add(stripe);
  var bar = box(1.4, 0.18, 0.4, 0x1b1b1f); bar.position.set(0, 2.15, -0.2); g.add(bar);
  popo.red = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.36), new THREE.MeshBasicMaterial({ color: 0xff3b3b })); popo.red.position.set(-0.4, 2.27, -0.2); g.add(popo.red);
  popo.blue = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.36), new THREE.MeshBasicMaterial({ color: 0x3b7bff })); popo.blue.position.set(0.4, 2.27, -0.2); g.add(popo.blue);
  [[-1, 1.5], [1, 1.5], [-1, -1.5], [1, -1.5]].forEach(function (w) { var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10), mat(0x1b1b1f)); wh.rotation.z = Math.PI / 2; wh.position.set(w[0] * 1.1, 0.42, w[1]); g.add(wh); });
  var tag = label('Popo', 6); tag.position.y = 4; g.add(tag); g.visible = false; scene.add(g); popo.g = g; return g;
}
function popoTick(t) { if (!popo.g || !popo.g.visible) return; var k = Math.floor(t * 4) % 2; popo.red.visible = !!k; popo.blue.visible = !k; }
function bizAfterWork() {   // after a job or a market sale: maybe the popo come by
  if (!ch3Done()) return;
  if (bizOk()) { var rr = Math.random(); if (rr < 0.15) setTimeout(popoStop, 1600); else if (rr < 0.3) setTimeout(function () { toast((V5B.popo || {}).wave || 'The popo drives by and waves.'); }, 1800); return; }   // v2.8: now and then they stop to say hi
  if (Math.random() < (V5B.popoChance == null ? 0.5 : V5B.popoChance)) setTimeout(popoStop, 1600);
}
function popoStop() {
  if (cs || blocked()) { setTimeout(popoStop, 1500); return; }
  var g = popoCar(), P = V5B.popo || {}, side = at({ x: px, z: pz, face: heading }, 5, -3);
  if (!walkable(side.x, side.z)) side = at({ x: px, z: pz, face: heading }, -5, -3);
  g.position.set(side.x, groundY(side.x, side.z), side.z); g.rotation.y = heading; g.visible = true; popo.on = true;
  var warned = !!save.biz.warned, n = V5B.ticket || 1, lines = [{ cam: { at: 'player', from: [6, 3.4, 9], to: [4.5, 3, 7], look: [2, 1.5, 0], dur: 2.2 }, who: 'Popo', text: P.ask || 'You get one business certificate?' }];
  var taken = 0;
  if (bizOk()) lines.push({ who: 'Popo', text: P.ok || 'All good.' });
  else if (!warned) { lines.push({ who: 'Popo', text: P.warn || 'Dis time one warning.' }); save.biz.warned = true; }
  else { taken = Math.min(n, save.silver | 0); lines.push({ who: 'Popo', text: String(P.ticket || 'One ticket: {n} silver.').replace('{n}', n) }); save.silver = Math.max(0, (save.silver | 0) - n); save.biz.tickets = (save.biz.tickets | 0) + 1; }
  lines.push({ who: 'Rooster', text: bizOk() ? 'Eh, share da aloha! Welcome dem to our country.' : 'Get da KHPA certificate fo\' da Hale business at da KHPA Office on Keawe St. An\' share da aloha, ah? Welcome dem to our country.' });
  persist(); refreshHUD();
  playShots(lines, function () { popoChoice(g, taken); refreshHUD(); }, null, 'popo');   // v2.8: then the choice to share aloha
}
function bizRegister(name, payKC) {   // v2.6: filing is one tap and one silver coin, once the kupuna have paid you (v2.8: or KC after Chapter 2)
  if (bizOk()) return; var fee = V5B.feeSilver || 1, kfee = V28.bizKC || 25;
  if (payKC) { if (!ch2Past() || save.coins < kfee) { toast('The filing fee is ' + kfee + ' KC'); return; } save.coins -= kfee; }
  else if ((save.silver | 0) < fee) { toast('The filing fee is ' + silverText(fee) + ': do a kupuna job first, they pay in silver'); return; }
  else save.silver -= fee;
   save.biz.cert = true; save.biz.name = name; save.biz.day = save.day | 0; persist(); refreshHUD(); closeOverlay('menu'); menuKind = null;
  playCutscene('bizCert', function () { toast('KHPA certificate: ' + name + ' (in the game)'); refreshHUD(); openCert('biz'); });
}

/* ---- Emporium merch counter (silver only), the Rasta Rooster booth, your market stall, the school ---- */
function buyMerch(M) {
  if (merchHas(M.id) || (save.silver | 0) < M.price) return;
  save.silver -= M.price; save.merch[M.id] = save.day | 0 || 1; persist(); refreshHUD(); renderMenu(); toast(M.name + ': ' + M.desc); focusMenu('[data-merch="' + M.id + '"]');
}
function v25RenderMenu(list) {
  if (menuKind === 'merch') {
    $('menu-layer').textContent = 'Emporium'; $('menu-h').textContent = 'Merch counter'; $('menu-sub').textContent = 'Gear for the mini-games · silver coins only';
    $('menu-foot').textContent = 'You have ' + silverText(save.silver | 0) + '. The kupuna pay silver for lawn care, mulch, methane and greens, Coach Kimo pays silver for your first gym win each day' + (ch2Past() ? ', and the Treasury window at the KHPA Office trades KC for silver' : '') + '. Game coins have no real value.';
    (V5.merch || []).forEach(function (M) { var own = merchHas(M.id); list.appendChild(menuRow(M.name + (own ? '' : ' · ' + silverText(M.price)), M.game + ': ' + M.desc, own ? 'Yours' : '', own ? 'Yours' : 'Buy with silver', own || (save.silver | 0) < M.price, function () { buyMerch(M); }, 'data-merch', M.id)); });
    return true;
  }
  if (menuKind === 'biz') {
    $('menu-layer').textContent = 'KHPA Office'; $('menu-h').textContent = 'Registration & Licensing'; $('menu-sub').textContent = 'Register your Hale business: lawn care, mulch, methane and greens for the kupuna';
    $('menu-foot').textContent = (V5B.note || '') + ' You have ' + silverText(save.silver | 0) + '.';
    var nmL = V5B.names || ['My Hale business'], pk = clamp(save.biz.pick | 0, 0, nmL.length - 1), fs = V5B.feeSilver || 1;
    if (bizOk()) list.appendChild(menuRow(V5B.cert || 'KHPA Business Registration', save.biz.name + ' · registered on ' + dayName(save.biz.day) + ' (game day ' + ((save.biz.day | 0) + 1) + ')', 'Certificate in order', null));
    else {
      list.appendChild(menuRow('File my paperwork · ' + silverText(fs), 'Business name: ' + nmL[pk] + '. One tap and you are registered.', (save.silver | 0) < fs ? 'Do a kupuna job first: they pay in silver' : '', 'File it', (save.silver | 0) < fs, function () { bizRegister(nmL[pk]); }, 'data-biz', 'file'));
      if (ch2Past()) list.appendChild(menuRow('File my paperwork · ' + (V28.bizKC || 25) + ' KC', 'Same certificate, paid with Kanaka Coin.', '', 'File with KC', save.coins < (V28.bizKC || 25), function () { bizRegister(nmL[pk], true); }, 'data-biz', 'filekc'));
      nmL.forEach(function (nm, i) { if (i === pk) return; list.appendChild(menuRow(nm, 'Use this business name instead.', '', 'Use this name', false, function () { save.biz.pick = i; persist(); renderMenu(); focusMenu('[data-biz="file"]'); }, 'data-biz', String(i))); });
    }
    return true;
  }
  if (menuKind === 'rrBooth') {
    $('menu-layer').textContent = 'Kaimū Farmers Market'; $('menu-h').textContent = 'Rasta Rooster'; $('menu-sub').textContent = 'Kingdom tees and Rasta Rooster tees';
    $('menu-foot').textContent = 'You have ' + save.coins + ' KC. Sample looks for the game.';
    STUDIO.outfits.filter(function (o) { return o.booth || o.id === 'rooster-tee'; }).forEach(function (o) {
      var owned = save.wardrobe.owned.indexOf(o.id) >= 0, on = save.wardrobe.wearing === o.id;
      list.appendChild(menuRow(o.name + (owned ? '' : ' · ' + o.price + ' KC'), o.desc, o.perk ? o.perk.text : 'No power-up', on ? 'Wearing' : owned ? 'Wear' : 'Buy', on || (!owned && save.coins < o.price), function () { if (owned) wearOutfit(o); else buyOutfit(o); if (o.id === 'khpa-tee') roosterQuip('khpaTee', null, true); }, 'data-outfit', o.id));
    });
    return true;
  }
  if (menuKind === 'stall') {
    var S = (V5.market && V5.market.sell) || { greens: 6, mulch: 4 };
    $('menu-layer').textContent = 'Kaimū Farmers Market'; $('menu-h').textContent = bizOk() ? save.biz.name : 'Your Hale business stall'; $('menu-sub').textContent = 'Sell greens and mulch to market shoppers (they pay Kanaka Coin)';
    $('menu-foot').textContent = (bizOk() ? 'KHPA certificate in order.' : 'No KHPA certificate yet: the popo may check (after Chapter 3). Register at the KHPA Office on Keawe St.') + ' You have ' + save.coins + ' KC.';
    list.appendChild(menuRow('Basket of aquaponics greens · ' + S.greens + ' KC', 'From the aquaponics at Ka Lae.', 'You have ' + save.v25.greens, 'Sell one', save.v25.greens < 1, function () { stallSell('greens'); }, 'data-sell', 'greens'));
    list.appendChild(menuRow('Bag of mulch · ' + S.mulch + ' KC', 'From your grass clippings, made at a mulch bin (Ka Lae, Puna or Honokaʻa).', 'You have ' + save.v25.mulch, 'Sell one', save.v25.mulch < 1, function () { stallSell('mulch'); }, 'data-sell', 'mulch'));
    return true;
  }
  if (menuKind === 'school') {
    var T = V5.trades || [], v = save.v25;
    $('menu-layer').textContent = 'Ka Lae'; $('menu-h').textContent = 'Hale Kula'; $('menu-sub').textContent = 'Kumu Hōkū teaches the keiki four trades, so the village can keep itself going';
    $('menu-foot').textContent = 'Trades learned: ' + Object.keys(v.trades).length + ' of ' + T.length + '. You carry ' + v.mulch + ' mulch and ' + v.tanks + ' methane tanks.';
    T.forEach(function (tr) {
      var done = !!v.trades[tr.id], ok = tradeReady(tr.id);
      list.appendChild(menuRow(tr.name, tr.need + ' · ' + tradeProgress(tr.id), done ? 'Learned' : ok ? 'Ready for class' : '', done ? 'Learned' : 'Start class', done || !ok, function () { startTrade(tr); }, 'data-trade', tr.id));
      if (!done && tr.id === 'mahiai' && v.give.mulch < 3) list.appendChild(menuRow('Give mulch to the school garden', 'Given ' + v.give.mulch + ' of 3.', '', 'Give 1 mulch', v.mulch < 1, function () { v.mulch--; v.give.mulch++; persist(); renderMenu(); toast('Mulch for the garden (' + v.give.mulch + '/3)'); focusMenu('[data-give="mulch"]'); }, 'data-give', 'mulch'));
      if (!done && tr.id === 'ikehu' && v.give.tanks < 2) list.appendChild(menuRow('Give a methane tank to the school', 'Given ' + v.give.tanks + ' of 2.', '', 'Give 1 tank', v.tanks < 1, function () { v.tanks--; v.give.tanks++; persist(); renderMenu(); toast('Methane tank for the school (' + v.give.tanks + '/2)'); focusMenu('[data-give="tanks"]'); }, 'data-give', 'tanks'));
    });
    return true;
  }
  return false;
}
function stallSell(what) {
  var S = (V5.market && V5.market.sell) || { greens: 6, mulch: 4 }, v = save.v25; if (v[what] < 1) return;
  v[what]--; save.coins += S[what]; save.biz.sales = (save.biz.sales | 0) + 1; persist(); refreshHUD(); renderMenu(); toast('Sold! +' + S[what] + ' KC'); focusMenu('[data-sell="' + what + '"]');
  if (((save.biz.sales | 0) % 3) === 1) { closeOverlay('menu'); menuKind = null; bizAfterWork(); }
}

/* ---- Ka Lae: the machine, the Hale Kula, the stone wall, kiawe posts, the aquaponics, the reef steps ---- */
var K5 = { parts: {}, school: null, beds: [], wall: [], kiawe: [], piles: [], aqua: {}, steam: [], haleLamps: [], keiki: [], keikiT: 0, lastTod: null, outSaid: false };
var WALL_C = { x: KAL_OX - 30, z: -72 }, WALL_R = 42, WALL_A = [40, 96, 152, 208, 264];   // five arcs of 40°, the east side open for the road
var MULCH_AT = at(PLACES.kalDigester, -7, -5);
function machineBuilt() { var P = (V5.machine && V5.machine.parts) || []; return P.length > 0 && P.every(function (p) { return save.v25.machine[p.id]; }); }
function machineOn() { return machineBuilt() && save.ch4.gas > 0; }
function wallDone() { return Object.keys(save.v25.wall.built).length >= ((V5.wall && V5.wall.segments) || 5); }
function tradesAll() { var T = V5.trades || []; return T.length > 0 && T.every(function (t) { return save.v25.trades[t.id]; }); }
(function kalaeV25() {
  var gy = function (x, z) { return groundY(x, z); };
  // the machine: a slab, the gas tank, the water heater, the pipe and the light line (each shows once built)
  var m = PLACES.kalMachine, mg = new THREE.Group(); mg.position.set(m.x, gy(m.x, m.z), m.z); mg.rotation.y = m.face; scene.add(mg);
  var slab = box(7, 0.3, 5, 0x9a9a92); slab.position.y = 0.15; mg.add(slab);
  var tank = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.8, 14), mat(0xcfd3d6)); tank.position.set(-2, 1.7, 0); mg.add(tank); K5.parts.tank = tank;
  // (each part keeps its own material in userData.mat and shows as a see-through ghost until it is built)
  var heater = box(1.8, 2.2, 1.6, 0x2f5d7a); heater.position.set(0.8, 1.4, 0); mg.add(heater); K5.parts.heater = heater;
  var pipes = box(0.25, 0.25, 6, 0xb87333); pipes.position.set(0.8, 0.4, 3.2); mg.add(pipes); K5.parts.pipes = pipes;
  var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 6), mat(0x3a3a40)); pole.position.set(2.9, 1.8, -1.5); mg.add(pole); K5.parts.lights = pole;
  K5.mBulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0x55534c })); K5.mBulb.position.set(2.9, 3.7, -1.5); mg.add(K5.mBulb);
  K5.ghost = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 });
  var ml = label('Mīkini Wai Wela', 18); ml.position.y = 6.5; mg.add(ml); K5.machineG = mg;
  colliders.push({ x: m.x, z: m.z, face: m.face, hw: 3.6, hd: 2.6, r: 4.5 });
  // the mulch bin beside the digester
  var mb = new THREE.Group(); mb.position.set(MULCH_AT.x, gy(MULCH_AT.x, MULCH_AT.z), MULCH_AT.z); var bin = box(2.4, 1.1, 1.6, 0x6b4a2b); bin.position.y = 0.55; mb.add(bin);
  var mlb = label('Mulch bin', 10); mlb.position.y = 3; mb.add(mlb); scene.add(freezeG(mb));
  // the Hale Kula, with a garden in front
  var sp = PLACES.kalSchool; K5.school = building(sp, 11, 4, 8, 0xe9dcc0, 0x9c7a3c, 0x2f6b3a, 'Hale Kula', 18); freezeG(K5.school);
  for (var r = 0; r < 3; r++) {
    var bq = at(sp, -8 + r * 2.2, 9), bed = box(1.4, 0.3, 5, 0x5a3d22); bed.position.set(bq.x, gy(bq.x, bq.z) + 0.15, bq.z); bed.rotation.y = sp.face; scene.add(bed);
    var plants = new THREE.Group(); for (var c = 0; c < 4; c++) { var pl = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 5), mat(0x4f8f3a)); pl.position.set(0, 0.35, -1.8 + c * 1.2); plants.add(pl); }
    plants.position.copy(bed.position); plants.rotation.y = sp.face; plants.visible = false; scene.add(plants); K5.beds.push(plants);
  }
  // hale lamps (the light line) and hot water steam for the five split hale
  for (var h = 0; h < 5; h++) { var lb2 = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshBasicMaterial({ color: 0x55534c })); lb2.visible = false; scene.add(lb2); K5.haleLamps.push(lb2); }
  var stM = new THREE.SpriteMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
  for (var s2 = 0; s2 < 10; s2++) { var st = new THREE.Sprite(stM); st.scale.set(1.2, 1.2, 1); st.visible = false; scene.add(st); K5.steam.push({ s: st, t: Math.random() * 3, h: s2 % 5 }); }
  // the pā pōhaku: five arcs, each built from stones and a kiawe post
  var stoneM = mat(0x6b6b66), stoneM2 = mat(0x55554f), capM = mat(0x77776f), ghostM = new THREE.MeshLambertMaterial({ color: 0xd9d3c3, transparent: true, opacity: 0.35 });
  var stoneGeo = new THREE.BoxGeometry(4.2, 1.1, 1), capGeo = new THREE.BoxGeometry(3.6, 0.35, 0.8), ghostGeo = new THREE.BoxGeometry(4, 0.15, 0.9), postGeo = new THREE.CylinderGeometry(0.16, 0.2, 2.2, 6), postM = mat(0x5b3a22);
  WALL_A.slice(0, (V5.wall && V5.wall.segments) || 5).forEach(function (a0, i) {
    var seg = { id: 'w' + i, a0: a0, g: new THREE.Group(), ghost: new THREE.Group(), cols: [], mid: null }; scene.add(seg.g); scene.add(seg.ghost);
    for (var a = a0; a < a0 + 40; a += 5.5) {
      var th = a * Math.PI / 180, x = WALL_C.x + Math.cos(th) * WALL_R, z = WALL_C.z + Math.sin(th) * WALL_R, f = Math.PI / 2 - th, y = gy(x, z);
      var st0 = new THREE.Mesh(stoneGeo, (a / 5.5 | 0) % 2 ? stoneM : stoneM2); st0.position.set(x, y + 0.55, z); st0.rotation.y = f; seg.g.add(st0);
      var cap = new THREE.Mesh(capGeo, capM); cap.position.set(x, y + 1.25, z); cap.rotation.y = f; seg.g.add(cap);
      var gh = new THREE.Mesh(ghostGeo, ghostM); gh.position.set(x, y + 0.1, z); gh.rotation.y = f; seg.ghost.add(gh);
      seg.cols.push({ x: x, z: z, face: f, hw: 2.2, hd: 0.6, r: 2.4 });
    }
    var tm = (a0 + 20) * Math.PI / 180; seg.mid = { x: WALL_C.x + Math.cos(tm) * (WALL_R - 2.5), z: WALL_C.z + Math.sin(tm) * (WALL_R - 2.5) };
    var post = new THREE.Mesh(postGeo, postM), pe = (a0 + 39) * Math.PI / 180, pxx = WALL_C.x + Math.cos(pe) * WALL_R, pzz = WALL_C.z + Math.sin(pe) * WALL_R;
    post.position.set(pxx, gy(pxx, pzz) + 1.1, pzz); seg.g.add(post);
    seg.g.visible = false; freezeG(seg.g); freezeG(seg.ghost); K5.wall.push(seg);
  });
  // kiawe trees (posts) and stone piles in the fields
  [[-150, 40], [-170, -10], [-140, 95], [130, 60], [160, -40]].forEach(function (q, i) {
    var x = KAL_OX + q[0], z = q[1], g = new THREE.Group(); g.position.set(x, gy(x, z), z); g.rotation.y = i * 1.3;
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 2.6, 6), mat(0x4a3a28)); tr.position.y = 1.3; tr.rotation.z = 0.25; g.add(tr);
    var cr = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), mat(0x5f7a3a)); cr.scale.set(3.2, 0.9, 2.6); cr.position.set(0.5, 3, 0); g.add(cr);
    var stump = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.4, 7), mat(0xc9b48a)); stump.position.y = 0.2; stump.visible = false; g.add(stump);
    scene.add(g); K5.kiawe.push({ id: 'kw' + i, x: x, z: z, g: g, tr: tr, cr: cr, stump: stump });
  });
  [[-90, -95], [60, -100], [-125, -60], [95, 40]].forEach(function (q, i) {
    var x = KAL_OX + q[0], z = q[1], g = new THREE.Group(); g.position.set(x, gy(x, z), z);
    for (var k = 0; k < 7; k++) { var rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (k % 3) * 0.15), mat(k % 2 ? 0x6b6b66 : 0x5d5d58)); rk.position.set(Math.cos(k * 2.1) * (k ? 0.9 : 0), 0.35 + (k ? 0 : 0.5), Math.sin(k * 2.1) * (k ? 0.9 : 0)); g.add(rk); }
    scene.add(freezeG(g)); K5.piles.push({ id: 'pl' + i, x: x, z: z, g: g });
  });
  // the aquaponics: a fish tank, grow beds, a pump
  var aq = PLACES.kalAqua, ag = new THREE.Group(); ag.position.set(aq.x, gy(aq.x, aq.z), aq.z); ag.rotation.y = aq.face; scene.add(ag);
  var ft = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1.3, 16), mat(0x2f5d7a)); ft.userData.m = ft.material; ft.position.set(-3, 0.65, 0); ag.add(ft); K5.aqua.tank = ft;
  var wtr = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.05, 16), new THREE.MeshBasicMaterial({ color: 0x3aa2c4 })); wtr.position.set(-3, 1.25, 0); ag.add(wtr); K5.aqua.water = wtr;
  var beds = new THREE.Group(); [-0.9, 0.9].forEach(function (o) { var bd = box(4.2, 0.6, 1.2, 0x8a6a48); bd.position.set(1.6, 0.7, o); beds.add(bd); }); ag.add(beds); K5.aqua.beds = beds;
  var greens = new THREE.Group(); for (var gi = 0; gi < 10; gi++) { var lf = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 5), mat(0x7fbf4a)); lf.position.set(0 + (gi % 5) * 0.8, 1.15, gi < 5 ? -0.9 : 0.9); greens.add(lf); } ag.add(greens); K5.aqua.greens = greens;
  var pump = box(0.8, 0.7, 0.8, 0x3a3a40); pump.position.set(-0.6, 0.35, 1.8); ag.add(pump); K5.aqua.pump = pump;
  var al = label('Aquaponics', 12); al.position.y = 4.5; ag.add(al); K5.aquaG = ag;
  colliders.push({ x: aq.x, z: aq.z, face: aq.face, hw: 4.6, hd: 2.4, r: 5 });
  // the reef steps at the point
  var rf = PLACES.kalReef; signPost(at(rf, 2.5, 0), 'Reef steps · look, no touch', 22);
  v25dbg.K5 = K5;
})();
function kalV25Visuals() {
  var v = save.v25, P = (V5.machine && V5.machine.parts) || [], on = machineOn(), night = isNight();
  P.forEach(function (p) { var o = K5.parts[p.id]; if (!o) return; if (!o.userData.mat) o.userData.mat = o.material; o.material = v.machine[p.id] ? o.userData.mat : K5.ghost; });
  K5.mBulb.material.color.setHex(on ? 0xffd77a : 0x55534c);
  var split = KAL.split && KAL.split.done;
  K5.haleLamps.forEach(function (b, i) { var s = KAL.sections[i]; b.visible = !!(split && v.machine.lights); if (b.visible && s) { var q = at({ x: s.col.x, z: s.col.z, face: s.col.face }, 0, 4.2); b.position.set(q.x, groundY(q.x, q.z) + 3.2, q.z); b.material.color.setHex(on ? (night ? 0xffd77a : 0xf3e7c0) : 0x55534c); } });
  K5.wall.forEach(function (seg) { var b = !!v.wall.built[seg.id]; seg.g.visible = b; seg.ghost.visible = !b && !!v.school; if (b && !seg.colOn) { seg.colOn = true; seg.cols.forEach(function (c) { colliders.push(c); }); } });
  K5.kiawe.forEach(function (k) { var cut = v.kiaweCut[k.id] === (save.day | 0); k.tr.visible = k.cr.visible = !cut; k.stump.visible = cut; });
  K5.beds.forEach(function (b) { b.visible = !!v.trades.mahiai || v.give.mulch >= 3; });
  var A = v.aqua; K5.aqua.tank.material = A.parts.tank ? K5.aqua.tank.userData.m : K5.ghost; K5.aqua.water.visible = !!(A.parts.tank && A.fish);
  K5.aqua.beds.visible = !!A.parts.beds; K5.aqua.pump.visible = !!A.parts.pump; K5.aqua.greens.visible = !!A.planted; K5.aqua.greens.scale.set(1, 0.4 + 0.6 * Math.min(1, (A.ready | 0) / 2 + 0.3), 1);
  KAL.ki.forEach(function (k) { if (k.g) k.g.rotation.z = v.rooted[k.id] ? 1.25 : 0; });
}
// biogas use: the machine burns a little every game hour; once the keiki learn ikehu they keep the digester fed
function kalV25Hour(h) {
  var v = save.v25;
  if (v.trades.ikehu) { save.ch4.gas += (V5.keikiGas || 3) * h; save.ch4.made += (V5.keikiGas || 3) * h; }
  if (machineBuilt()) { var before = save.ch4.gas; save.ch4.gas = Math.max(0, save.ch4.gas - ((V5.machine && V5.machine.burn) || 1) * h); if (before > 0 && save.ch4.gas <= 0 && !K5.outSaid) { K5.outSaid = true; toast('The machine is out of biogas: mow and feed the digester'); } if (save.ch4.gas > 0) K5.outSaid = false; }
  if (aquaRunning() && v.aqua.planted) { v.aqua.growT = (v.aqua.growT || 0) + h; var gh = (V5.aqua && V5.aqua.growHours) || 6; while (v.aqua.growT >= gh) { v.aqua.growT -= gh; v.aqua.ready = Math.min((V5.aqua && V5.aqua.max) || 4, (v.aqua.ready | 0) + 1); } }
  save.ch4.gas = Math.round(save.ch4.gas * 100) / 100;
}
function kalV25Tick(dt) {
  var t0 = K5.lastTod; K5.lastTod = save.tod;
  if (t0 != null) { var d = (save.tod - t0 + 24) % 24; if (d > 0 && d < 23) { K5.hAcc = (K5.hAcc || 0) + d; if (K5.hAcc >= 0.25) { kalV25Hour(K5.hAcc); K5.hAcc = 0; } } }   // whole quarter hours, so nothing rounds away
  if (areaAt(px).id !== 'kalae') { K5.keiki.forEach(function (k) { k.g.visible = false; }); return; }
  K5.vT = (K5.vT || 0) - dt; if (K5.vT <= 0) { K5.vT = 1; kalV25Visuals(); clipHUD(); }
  var on = machineOn(), tt = performance.now() / 1000;
  K5.steam.forEach(function (q) {   // hot water: steam over the hale
    var s = KAL.sections[q.h]; q.s.visible = !!(on && save.v25.machine.pipes && KAL.split && KAL.split.done && s); if (!q.s.visible) return;
    q.t += dt; if (q.t > 3) q.t = 0; var k = q.t / 3; q.s.position.set(s.col.x + Math.sin(q.t * 2 + q.h) * 0.6, groundY(s.col.x, s.col.z) + 5 + k * 4, s.col.z); q.s.material.opacity = 0.35 * (1 - k);
  });
  keikiTick(dt, tt);
}
// the keiki of Ka Lae: at the Hale Kula in the daytime once it opens; after each trade, some go to work
var KEIKI_LOOK = [['#ff6f91', '#2b2b30', true], ['#1fb5a8', '#3b3227', false], ['#ffd34d', '#2b2b30', true], ['#7a3fb3', '#1b1b1f', false], ['#2f6b3a', '#4a3a24', true], ['#d2232a', '#2b2b30', false]];
function keikiTick(dt, tt) {
  var v = save.v25, sp = PLACES.kalSchool;
  if (!v.school || dist(px, pz, sp.x, sp.z) > 170) { K5.keiki.forEach(function (k) { k.g.visible = false; }); return; }
  if (!K5.keiki.length && !K5.keikiQ) { K5.keikiQ = true; KEIKI_LOOK.forEach(function (L, i) { queueRig(function () { var f = makeFolk({ shirt: L[0], pants: L[1], hair: '#1d1410', longHair: L[2], head: 'none' }, 0.0105); f.i = i; f.hip = 0.0105 * 52; f.pv.position.y = 0; K5.keiki.push(f); }); }); }
  var day = !isNight(), jobs = [];
  if (v.trades.mahiai) jobs.push({ at: at(sp, -6, 9), act: true }); if (v.trades.kamana) jobs.push({ walk: true });
  if (v.trades.ikehu) jobs.push({ at: at(PLACES.kalDigester, -3, 3), act: true }); if (v.trades.aqua) jobs.push({ at: at(PLACES.kalAqua, 1, -2.5), act: true });
  K5.keiki.forEach(function (k, i) {
    var job = i < jobs.length ? jobs[i] : null, show = day || (machineOn() && i < 2);
    k.g.visible = show; if (!show) return;
    var pos, face = sp.face, speed = 0, act = false;
    if (job && day && job.walk) { var th = (40 + ((tt * 4) % 200)) * Math.PI / 180; pos = { x: WALL_C.x + Math.cos(th) * (WALL_R - 1.6), z: WALL_C.z + Math.sin(th) * (WALL_R - 1.6) }; face = -th; speed = 0.4; }
    else if (job && day) { pos = { x: job.at.x + Math.sin(i) * 0.8, z: job.at.z + Math.cos(i) * 0.8 }; act = job.act; face = Math.atan2(job.at.x - pos.x + 0.01, job.at.z - pos.z); }
    else { var row = i % 3, col = (i / 3) | 0; pos = at(sp, -2 + row * 2, 6.5 + col * 1.6); face = sp.face + Math.PI; }
    k.g.position.set(pos.x, groundY(pos.x, pos.z), pos.z); k.g.rotation.y = face;
    if (k.rig) k.rig.update(dt, { speed: speed, act: act });
  });
}
// Rooster grazes: on long grass he pecks the tufts around him, and his clippings go in your bag
var graze = { t: 0, n: 0 };
function grazeTick(dt) {
  if (!save.ch4.mower || crb.on || cs || blocked() || rooster.mode !== 'follow' || zip.on || heli.on) return;
  graze.t -= dt; if (graze.t > 0) return; graze.t = 0.45;
  var R = rooster, L = lawnAt(R.x, R.z, 0); if (!L) return;
  var best = -1, bd = 2.2, ix0 = Math.floor((R.x - 2.2 - L.x0) / L.sp), ix1 = Math.floor((R.x + 2.2 - L.x0) / L.sp), iz0 = Math.floor((R.z - 2.2 - L.z0) / L.sp), iz1 = Math.floor((R.z + 2.2 - L.z0) / L.sp);
  for (var iz = Math.max(0, iz0); iz <= Math.min(L.nz - 1, iz1); iz++) for (var ix = Math.max(0, ix0); ix <= Math.min(L.nx - 1, ix1); ix++) { var i = iz * L.nx + ix; if (L.state[i] !== 0 && L.state[i] !== 3) continue; var d = dist(R.x, R.z, L.px[i], L.pz[i]); if (d < bd) { bd = d; best = i; } }
  if (best < 0) return;
  L.state[best] = 1; L.t[best] = 0; L.anim.push(best); if (L.cutList.indexOf(best) < 0) { L.cutList.push(best); L.cutN++; }
  L.inst.setColorAt(best, tuftCol.setRGB(0.42, 0.66, 0.3)); L.inst.instanceColor.needsUpdate = true;
  if (save.ch4.bag < C4.bag) save.ch4.bag++; R.peck = 0.3; R.face = Math.atan2(L.px[best] - R.x, L.pz[best] - R.z); graze.n++;
  if (L.site) siteCheck(L.site);
  if (!save.v25.grazed) { save.v25.grazed = true; persist(); toast('Rooster is eating grass! His clippings go in your bag too.'); roosterQuip('graze', null, true); }
  else if (graze.n % 60 === 0) roosterEvent('graze');
  clipHUD();
}

/* ---- the Kaimū farmers market (after Chapter 3, in the daytime) ---- */
var MK = { place: null, g: null, built: false, band: [], drums: [], vendors: [], seen: false };
(function () {
  var k = PLACES.kaimu; if (!k) return;
  function clear(x, z) { if (!walkable(x, z) || groundY(x, z) < 1.5) return false; for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) if (!walkable(x + i * 9, z + j * 9)) return false; for (var c = 0; c < colliders.length; c++) if (dist(x, z, colliders[c].x, colliders[c].z) < 14) return false; for (var n in npcs) if (dist(x, z, npcs[n].x, npcs[n].z) < 12) return false; return !plots.some(function (o) { return dist(x, z, o.x, o.z) < 14; }); }
  var q = at(k, 36, 14), f = findGround(q.x, q.z, clear);
  MK.place = addPlace('kaimuMarket', 'puna', f[0] - AREAS.puna.ox, f[1], 0); faceToward(MK.place, k);
})();
function marketOn() { return ch3Done() && save.tod >= ((V5.market && V5.market.open) || 8) && save.tod < ((V5.market && V5.market.close) || 16); }
function marketBuild() {
  if (MK.built) return; MK.built = true; var p = MK.place, g = new THREE.Group(); scene.add(g); MK.g = g; var gy = function (x, z) { return groundY(x, z); };
  ((V5.market && V5.market.stalls) || []).forEach(function (S) {
    var q = at(p, S.off[0], S.off[1]), st = new THREE.Group(); st.position.set(q.x, gy(q.x, q.z), q.z); st.rotation.y = p.face + (S.off[0] < 0 ? Math.PI / 2 : -Math.PI / 2);
    var tbl = box(4.2, 0.9, 1.6, 0x8a6a48); tbl.position.y = 0.45; st.add(tbl);
    [[-1.9, -0.7], [1.9, -0.7], [-1.9, 0.9], [1.9, 0.9]].forEach(function (o) { var ps = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 5), mat(0xd9d3c3)); ps.position.set(o[0], 1.3, o[1]); st.add(ps); });
    var roof = box(4.6, 0.12, 2.6, S.col); roof.position.set(0, 2.65, 0.1); roof.rotation.x = -0.12; st.add(roof);
    if (S.booth) {   // the tee rack: navy and gold Ko Hawaiʻi Pae ʻĀina tees, and Rasta Rooster tees
      [['#1b2a4a', -1.5], ['#f2efe8', -0.75], ['#b3262b', 0], ['#17171b', 0.75], ['#1b2a4a', 1.5]].forEach(function (t) { var tee = box(0.6, 0.7, 0.06, new THREE.Color(t[0]).getHex()); tee.position.set(t[1], 1.8, -0.75); st.add(tee); });   // v3.8: white and black Rasta Rooster tees on the rack too
      var pn = paintPanel('KO HAWAIʻI PAE ʻĀINA TEES', 4.2, 0.5, '#d4af37', '#1b2a4a', '800 {px}px Georgia,serif'); pn.position.set(0, 2.25, -0.85); st.add(pn);
    } else { for (var c = 0; c < 6; c++) { var it = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 5), mat(S.mine ? 0x7fbf4a : S.id === 'flowers' ? [0xd2232a, 0xf2c14e, 0xb5446e][c % 3] : [0xf2c14e, 0x7a9a3a, 0x4f6b2a][c % 3])); it.position.set(-1.5 + c * 0.6, 1.05, 0); st.add(it); } }
    var lb = label(S.name, 16); lb.position.y = 4.4; st.add(lb); var sl = label(S.sign, 16); sl.position.y = 3.5; sl.scale.multiplyScalar(0.7); st.add(sl);
    g.add(st); S._at = q;
  });
  // the stage
  var sq = at(p, 0, -16), stg = new THREE.Group(); stg.position.set(sq.x, gy(sq.x, sq.z), sq.z); stg.rotation.y = p.face;
  var deck = box(10, 0.7, 6, 0x6b4a2b); deck.position.y = 0.35; stg.add(deck);
  var back = box(10, 4, 0.3, 0x2f6b3a); back.position.set(0, 2.7, -2.9); stg.add(back);
  [[0xb3262b, -3.3], [0xd4af37, 0], [0x2f6b3a, 3.3]].forEach(function (q2) { var b = box(3.3, 0.6, 0.32, q2[0]); b.position.set(q2[1], 5, -2.9); stg.add(b); });
  [-4.6, 4.6].forEach(function (o) { var sp2 = box(0.9, 1.6, 0.8, 0x1b1b1f); sp2.position.set(o, 1.5, 1.6); stg.add(sp2); });
  var bl = label((V5.market && V5.market.band) || 'The Kaimū Market Band', 22); bl.position.y = 7; stg.add(bl); g.add(stg); MK.stage = sq;
  colliders.push({ x: sq.x, z: sq.z, face: p.face, hw: 5.4, hd: 3.4, r: 6.5 });
  ((V5.market && V5.market.stalls) || []).forEach(function (S) { colliders.push({ x: S._at.x, z: S._at.z, face: p.face + (S.off[0] < 0 ? Math.PI / 2 : -Math.PI / 2), hw: 2.4, hd: 1.2, r: 3 }); });
  freezeG(g);
  // the band (rigs, built one per frame) and the vendors
  [['#b3262b', '#2b2b30', -3, 'guitar'], ['#d4af37', '#2b2b30', -1, 'bass'], ['#2f6b3a', '#1b1b1f', 1, 'keys'], ['#f2e6d0', '#5c3d26', 3, 'drums']].forEach(function (L) {
    queueRig(function () { var f = makeFolk({ shirt: L[0], pants: L[1], hair: '#1d1410', longHair: L[3] === 'keys', head: L[3] === 'drums' ? 'tam' : 'none' }); f.slot = L[2]; f.kind = L[3]; MK.band.push(f); });
  });
  ((V5.market && V5.market.stalls) || []).forEach(function (S, i) { if (S.mine) return; queueRig(function () { var f = makeFolk({ shirt: ['#f2c14e', '#b5446e', '#b3262b'][i % 3], pants: '#2b2b30', hair: '#1d1410', longHair: i % 2 === 1, head: S.booth ? 'tam' : 'none' }); f.S = S; MK.vendors.push(f); }); });
  for (var d = 0; d < 6; d++) {   // the drum circle: simple seated figures with hand drums (light on the frame)
    var a = d / 6 * 6.283, dq = at(p, Math.cos(a) * 4.5, 6 + Math.sin(a) * 4.5), dg = new THREE.Group(); dg.position.set(dq.x, gy(dq.x, dq.z), dq.z); dg.rotation.y = Math.atan2(at(p, 0, 6).x - dq.x, at(p, 0, 6).z - dq.z);
    var bod = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.1, 8), mat([0xb3262b, 0xd4af37, 0x2f6b3a][d % 3])); bod.position.y = 0.95; dg.add(bod);
    var hd = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), mat(0x8a5a3a)); hd.position.y = 1.75; dg.add(hd);
    var drm = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.8, 10), mat(0x8a6a48)); drm.position.set(0, 0.4, 0.55); dg.add(drm);
    var arms = [-1, 1].map(function (sd) { var am = box(0.12, 0.12, 0.6, 0x8a5a3a); am.position.set(sd * 0.25, 1.15, 0.35); dg.add(am); return am; });
    dg.visible = false; scene.add(dg); MK.drums.push({ g: dg, arms: arms, ph: d * 0.7 });
  }
}
function marketTick(dt) {
  var p = MK.place; if (!p) return; var A = areaAt(px).id, near = A === 'puna' && dist(px, pz, p.x, p.z) < 220, on = marketOn();
  if (!near || !on) { if (MK.g) { MK.g.visible = false; MK.band.concat(MK.vendors).forEach(function (f) { f.g.visible = false; }); MK.drums.forEach(function (d) { d.g.visible = false; }); } return; }
  marketBuild(); MK.g.visible = true; var tt = performance.now() / 1000;
  if (!save.v25.marketSeen && dist(px, pz, p.x, p.z) < 40 && !cs && !blocked()) { save.v25.marketSeen = true; persist(); pendingScene = 'marketOpen'; }
  MK.band.forEach(function (f) {
    var q = at({ x: MK.stage.x, z: MK.stage.z, face: p.face }, f.slot, -0.5); f.g.visible = true; f.g.position.set(q.x, groundY(q.x, q.z) + 0.7 + (f.kind === 'drums' ? 0 : Math.abs(Math.sin(tt * 2.6 + f.slot)) * 0.06), q.z); f.g.rotation.y = p.face + Math.PI;
    if (f.rig) f.rig.update(dt, { speed: 0, dance: true, clock: tt });
  });
  MK.vendors.forEach(function (f) { var S = f.S, q = at({ x: S._at.x, z: S._at.z, face: p.face + (S.off[0] < 0 ? Math.PI / 2 : -Math.PI / 2) }, 0, -1.6); f.g.visible = true; f.g.position.set(q.x, groundY(q.x, q.z), q.z); f.g.rotation.y = Math.atan2(S._at.x - q.x, S._at.z - q.z); if (f.rig && dist(px, pz, q.x, q.z) < 60) f.rig.update(dt, { speed: 0 }); });
  var dd = drumDay(); MK.drums.forEach(function (d) { d.g.visible = dd; if (dd) { var k = Math.sin(tt * 8 + d.ph); d.arms[0].rotation.x = -0.4 + k * 0.5; d.arms[1].rotation.x = -0.4 - k * 0.5; } });
  if (dist(px, pz, p.x, p.z) < 30) roosterQuip(dd ? 'drums' : 'market');
}

/* ---- the Hilo Moa Gym ---- */
(function () { var p = PLACES.moaGym; if (!p) return; var g = building(p, 16, 6, 12, 0xf3e2c4, 0xb3262b, 0xd4af37, 'Hilo Moa Gym', 22); freezeG(g); signPost(at(p, -10, 6), 'Moa battles · friendly, no moa gets hurt', 26); })();
function moaUnlocks() { var M = save.moa; M.owned.rooster = true; if (save.coop.cleared.d3 || save.coop.cleared.final) M.owned.kalakoa = true; if (M.beat.t2) M.owned.lava = true; }
var MOA_KC = { t1: 10, t2: 15, t3: 20, leader: 40 };
function openGym() {
  if (!window.MoaBattle) { toast('Moa Battles did not load'); return; }
  moaUnlocks(); keys = {}; if (document.exitPointerLock) document.exitPointerLock();
  MoaBattle.open({ cfg: V5.moa && V5.moa.moves ? V5.moa : null, progress: save.moa, perks: { band: merchHas('moaBand'), bandana: merchHas('moaBandana'), xpMul: save.svc && save.svc.moaReg ? 1.25 : 1 }, mode: 'gym', onResult: moaResult, onChange: persist,
                   wallet: { kc: function () { return save.coins | 0; }, spend: function (n) { if ((save.coins | 0) < n) return false; save.coins -= n; persist(); refreshHUD(); return true; } },   // v2.8 KC power-ups
                   onClose: function () { persist(); refreshHUD(); } });
}
function moaResult(kind, r) {
  var lines = [], kc = 0;
  if (kind === 'gym' && r.won && r.first && MOA_KC[r.trainer]) { kc += MOA_KC[r.trainer]; lines.push('First win: +' + MOA_KC[r.trainer] + ' KC.'); if (r.trainer === 'leader') { crewBadge('feather'); lines.push('Coach Kimo gives you the Hilo Feather badge!'); } if (r.trainer === 't2') lines.push('Lava the rooster wants to join your team!'); }
  if (kind === 'gym' && r.won && r.trainer !== 'practice' && save.moa.silverDay !== (save.day | 0)) { var sv = (V5.moa && V5.moa.daySilver) || 1; save.moa.silverDay = save.day | 0; save.silver = (save.silver | 0) + sv; lines.push('Coach Kimo pays ' + silverText(sv) + ' for your first gym win today.'); }   // v2.8: more silver
  if (kind === 'gym' && r.won && r.first && r.trainer === 'leader') { var ls = (V5.moa && V5.moa.leaderSilver) || 2; save.silver = (save.silver | 0) + ls; lines.push('And ' + silverText(ls) + ' from the gym for the Hilo Feather.'); }
  if (kind === 'net' && r.won && save.moa.crewDay !== (save.day | 0)) { save.moa.crewDay = save.day | 0; kc += (V5.moa && V5.moa.crewKC) || 5; lines.push('Crew battle win: +' + ((V5.moa && V5.moa.crewKC) || 5) + ' KC (once a day).'); }
  if (r.won) setTimeout(function () { roosterQuip('moaWin', null, true); }, 600);
  save.coins += kc; moaUnlocks(); persist(); refreshHUD(); return lines;
}
// Crew battles: challenge a crew mate in your crew room. Only moves go over the network; both games work out each turn the same way.
var moaNet = { ask: null, inv: null, bid: '', foe: '' };
function moaSnapFrom(p) {   // rebuild a crew mate's moa from our own data (only the id, level and bandana come from them)
  if (!p || typeof p !== 'object' || !window.MoaBattle) return null;
  var base = MoaBattle.snapshot({ pick: 'rooster', owned: { rooster: true, kalakoa: true, lava: true }, lvl: {}, xp: {}, beat: {} }, null, V5.moa && V5.moa.moves ? V5.moa : null);
  var ids = { rooster: 1, kalakoa: 1, lava: 1 }, id = ids[p.id] ? p.id : 'rooster', lv = clamp(p.lvl | 0, 1, 10);
  var s = MoaBattle.snapshot({ pick: id, owned: { rooster: true, kalakoa: true, lava: true }, lvl: (function () { var o = {}; o[id] = lv; return o; })(), xp: {}, beat: {} }, { bandana: !!p.bandana }, V5.moa && V5.moa.moves ? V5.moa : null);
  return s || base;
}
function moaBtn(m) {
  var b = document.createElement('button'); b.type = 'button'; b.className = 'btn alt rm-moa'; b.textContent = 'Moa battle'; b.setAttribute('aria-label', 'Ask ' + m.nick + ' for a moa battle');
  b.addEventListener('click', function () { moaAsk(m.id); }); return b;
}
function moaAsk(id) {
  if (!room.on || !room.peers[id] || !window.MoaBattle) return; var t = performance.now(); if (moaNet.ask && t - moaNet.ask.t < 8000) { toast('Waiting for an answer…'); return; }
  moaUnlocks(); var bid = Math.random().toString(36).slice(2, 10); moaNet.ask = { to: id, bid: bid, t: t };
  roomSend('moa', { k: 'ask', to: id, bid: bid, snap: MoaBattle.snapshot(save.moa, { bandana: merchHas('moaBandana') }) }); toast('You asked ' + room.peers[id].nick + ' for a moa battle');
}
function moaInvite(q, p) {   // a crew mate asks: Battle! or No thanks (no typing, just two buttons)
  var el = $('moa-invite'); if (!el || (window.MoaBattle && MoaBattle.isOpen())) { roomSend('moa', { k: 'no', to: p.id, bid: p.bid }); return; }
  moaNet.inv = { from: p.id, bid: p.bid, snap: p.snap, t: performance.now() }; $('moa-inv-t').textContent = q.nick + ' wants a moa battle!'; el.hidden = false; setTimeout(function () { $('moa-inv-yes').focus(); }, 30);
  clearTimeout(moaNet.invT); moaNet.invT = setTimeout(function () { if (moaNet.inv && moaNet.inv.bid === p.bid) moaAnswer(false); }, 20000);
}
function moaAnswer(yes) {
  var I = moaNet.inv; $('moa-invite').hidden = true; moaNet.inv = null; if (!I || !room.on) return;
  if (!yes) { roomSend('moa', { k: 'no', to: I.from, bid: I.bid }); return; }
  moaUnlocks(); roomSend('moa', { k: 'yes', to: I.from, bid: I.bid, snap: MoaBattle.snapshot(save.moa, { bandana: merchHas('moaBandana') }) });
  moaStart(I.from, I.bid, 'B', I.snap);
}
function moaStart(foeId, bid, side, snap) {
  var q = room.peers[foeId], foe = moaSnapFrom(snap); if (!q || !foe) return;
  moaNet.bid = bid; moaNet.foe = foeId; keys = {}; if (document.exitPointerLock) document.exitPointerLock();
  MoaBattle.open({ cfg: V5.moa && V5.moa.moves ? V5.moa : null, progress: save.moa, perks: { bandana: merchHas('moaBandana') }, mode: 'net', onResult: moaResult, onChange: persist,
                   net: { side: side, seed: parseInt(bid, 36) >>> 0, foeNick: q.nick, foe: foe, send: function (msg) { msg.to = foeId; msg.bid = bid; roomSend('moa', msg); } },
                   onClose: function () { moaNet.bid = ''; moaNet.foe = ''; persist(); refreshHUD(); } });
}
function moaMessage(q, p) {
  if (p.to !== room.id || typeof p.bid !== 'string' || p.bid.length > 12) return;
  if (p.k === 'ask') moaInvite(q, p);
  else if (p.k === 'yes' && moaNet.ask && moaNet.ask.bid === p.bid && moaNet.ask.to === p.id) { moaNet.ask = null; moaStart(p.id, p.bid, 'A', p.snap); }
  else if (p.k === 'no' && moaNet.ask && moaNet.ask.bid === p.bid) { moaNet.ask = null; toast(q.nick + ' says no thanks, maybe later'); }
  else if ((p.k === 'move' || p.k === 'quit') && p.bid === moaNet.bid && p.id === moaNet.foe && window.MoaBattle) MoaBattle.netMsg({ k: p.k, turn: p.turn | 0, m: String(p.m || '') });
}

/* ---- the reef and the aquaponics ---- */
function openReef() {
  if (!window.ReefSnorkel) { toast('Reef Snorkel did not load'); return; }
  keys = {}; if (document.exitPointerLock) document.exitPointerLock();
  ReefSnorkel.open({ cfg: V5.reef, progress: save.reef, perks: { fins: merchHas('reefFins') ? 1.2 : 1, air: merchHas('reefMask') ? 1.25 : 1 }, shirt: (wearing() || {}).shirt, onResult: reefResult, onChange: persist,
                     onClose: function () { persist(); refreshHUD(); if (!save.notes.reef) pendingNote = 'reef'; if (save.v25.aquaUnlock && !save.v25.aquaSeen) { save.v25.aquaSeen = true; persist(); pendingScene = 'aquaStart'; } } });
}
function reefResult(id, r) {
  var D = ((V5.reef && V5.reef.dives) || []).filter(function (d) { return d.id === id; })[0] || {}, lines = [], kc = 0;
  if (r.done && !save.reef.paid[id]) { save.reef.paid[id] = true; kc += D.reward || 10; save.trust = clamp(save.trust + 2, 0, 100); lines.push('First stars: +' + (D.reward || 10) + ' KC, community trust +2.'); }
  if (r.done && save.svc && save.svc.ves) { var vk = (V28.vesselKC || 5); kc += vk; lines.push('Registered canoe: Uncle Kalani pays +' + vk + ' KC for the trip.'); }   // v2.8
  if (r.stars >= 3) crewBadge('reef');
  if (id === 'survey' && r.done && !save.v25.aquaUnlock) { save.v25.aquaUnlock = true; lines.push('The aquaponics journey begins! Uncle Kalani has a plan for the tanks.'); }
  save.coins += kc; persist(); refreshHUD(); return lines;
}

/* ---- prompts and actions (called from findTarget and act) ---- */
function v25Consider(A, consider) {
  var v = save.v25, key = '';
  if (A.id === 'puna') {
    var em = PLACES.emporium, mq = at(em, 7, 7); consider('merch', em, mq.x, mq.z, 3.5, 0.4, 'Hold F for the Emporium merch counter (silver coins only)');
    if (MK.place && marketOn() && MK.built) ((V5.market && V5.market.stalls) || []).forEach(function (S) {
      if (!S._at) return; var tq = at({ x: S._at.x, z: S._at.z, face: MK.place.face + (S.off[0] < 0 ? Math.PI / 2 : -Math.PI / 2) }, 0, 1.8);
      consider('stall', S, tq.x, tq.z, 3.2, 0.3, S.booth ? 'Hold F for the Rasta Rooster booth: Ko Hawaiʻi Pae ʻĀina tees' : S.mine ? 'Hold F to sell at your Hale business stall' : 'Hold F to visit ' + S.name);
    });
  }
  if (A.id === 'hilo') {
    var of = PLACES.hiloOffice, bq = at(of, 6, 6);
    if (ch2Past()) consider('officeSvc', of, bq.x, bq.z, 3.5, 0.4, 'Hold F for KHPA Registration & Licensing (' + (bizOk() ? 'certificates, records, the Treasury window' : 'business filing, certificates, the Treasury window') + ')');   // v2.8
    else if (save.ch4.mower || (save.silver | 0) > 0) consider('biz', of, bq.x, bq.z, 3.5, 0.4, bizOk() ? 'Registration & Licensing · your KHPA certificate: ' + save.biz.name : (save.silver | 0) >= (V5B.feeSilver || 1) ? 'Hold F to file your Hale business paperwork (' + silverText(V5B.feeSilver || 1) + ')' : 'Registration & Licensing: do a kupuna job first; they pay in silver');
    var gm = PLACES.moaGym; if (gm && gm.door) consider('gym', gm, gm.door.x, gm.door.z, 5, 0.4, 'Hold F to enter the Hilo Moa Gym');
  }
  if (A.id !== 'kalae' || !save.ch4.met) return;
  var st = save.ch4.stage | 0;
  consider('mulch', 'mulch', MULCH_AT.x, MULCH_AT.z, 3.6, 0.8, save.ch4.bag >= (V5.mulchPer || 30) ? (v.mulch >= (V5.mulchMax || 6) ? 'Your mulch bags are full (' + v.mulch + ')' : 'Hold F to make a bag of mulch from ' + (V5.mulchPer || 30) + ' clippings') : 'Mulch bin: ' + (V5.mulchPer || 30) + ' clippings make a bag of mulch (you have ' + save.ch4.bag + ')', save.ch4.bag < (V5.mulchPer || 30) || v.mulch >= (V5.mulchMax || 6));
  var mc = PLACES.kalMachine, nextPart = ((V5.machine && V5.machine.parts) || []).filter(function (p) { return !v.machine[p.id]; })[0];
  if (st >= 3 && nextPart) consider('machine', nextPart, mc.x, mc.z - 3.4, 4.5, 1.2, save.ch4.gas >= nextPart.gas ? 'Hold F to build the ' + nextPart.name.toLowerCase() + ' (' + nextPart.gas + ' biogas)' : 'Next: the ' + nextPart.name.toLowerCase() + ' needs ' + nextPart.gas + ' biogas stored (you have ' + Math.floor(save.ch4.gas) + '). Mow and feed the digester.', save.ch4.gas < nextPart.gas);
  if (st >= 1) { var tg = V5.tankGas || 20; consider('tank', 'tank', mc.x - 3.6, mc.z, 3.2, 0.9, v.tanks >= (V5.tankMax || 3) ? 'You are carrying ' + v.tanks + ' methane tanks (full)' : save.ch4.gas >= tg + (machineBuilt() ? 5 : 0) ? 'Hold F to fill a methane tank (' + tg + ' biogas)' : 'Methane tanks: ' + tg + ' biogas each (stored ' + Math.floor(save.ch4.gas) + ')', v.tanks >= (V5.tankMax || 3) || save.ch4.gas < tg + (machineBuilt() ? 5 : 0)); }
  if (v.school) {
    var W5 = V5.wall || { stones: 4, posts: 1, stoneCarry: 8, postCarry: 3, pileStones: 4, kiawePosts: 2 };
    K5.wall.forEach(function (seg) { if (!v.wall.built[seg.id]) consider('wall', seg, seg.mid.x, seg.mid.z, 6, 1.4, v.wall.stones >= W5.stones && v.wall.posts >= W5.posts ? 'Hold F to build this stretch of pā pōhaku (' + W5.stones + ' stones + ' + W5.posts + ' kiawe post)' : 'Pā pōhaku: this stretch needs ' + W5.stones + ' stones and ' + W5.posts + ' kiawe post (you have ' + v.wall.stones + ' and ' + v.wall.posts + ')', v.wall.stones < W5.stones || v.wall.posts < W5.posts); });
    K5.piles.forEach(function (pl) { var ready = !v.pileT[pl.id] || performance.now() / 1000 - v.pileT[pl.id] > 45 || v.pileT[pl.id] > performance.now() / 1000; consider('stones', pl, pl.x, pl.z, 3.6, 0.9, v.wall.stones >= W5.stoneCarry ? 'You can carry ' + W5.stoneCarry + ' stones' : ready ? 'Hold F to gather stones' : 'You took the loose stones here. Try another pile.', v.wall.stones >= W5.stoneCarry || !ready); });
    K5.kiawe.forEach(function (k) { var cut = v.kiaweCut[k.id] === (save.day | 0); if (!cut) consider('kiawe', k, k.x, k.z, 3.8, hasTool('gloves') ? 1.2 : 1.8, v.wall.posts >= W5.postCarry ? 'You can carry ' + W5.postCarry + ' kiawe posts' : 'Hold F to cut kiawe posts (thorny: work gloves help)', v.wall.posts >= W5.postCarry); });
  }
  KAL.ki.forEach(function (k) { if (v.rooted[k.id]) consider('kiReplant', k, k.x, k.z, 2.6, 0.8, 'Hold F to replant the kī the pig dug up'); });
  var rf = PLACES.kalReef; consider('reef', rf, rf.x, rf.z, 6, 0.5, 'Hold F to snorkel the reef below the point');
  if (v.aquaUnlock) {
    var aq = PLACES.kalAqua, a = v.aqua, nx = ((V5.aqua && V5.aqua.parts) || []).filter(function (p) { return !a.parts[p.id]; })[0], msg, lock = false, time = 0.8;
    if (nx) { msg = nx.id === 'pump' && !machineOn() ? 'The pump runs on the machine: get the Mīkini Wai Wela running first' : 'Hold F to build the ' + nx.name.toLowerCase(); lock = nx.id === 'pump' && !machineOn(); time = 1.2; }
    else if (!a.fish) { msg = a.bought ? 'Hold F to put the fingerlings in the tank' : 'Get fingerlings at Kuleana Feed & Hardware in Hilo'; lock = !a.bought; }
    else if (!a.planted) msg = 'Hold F to plant greens in the grow beds';
    else if ((a.ready | 0) > 0) msg = 'Hold F to harvest ' + a.ready + ' basket' + (a.ready > 1 ? 's' : '') + ' of greens';
    else { msg = aquaRunning() ? 'The greens are growing. Fish and plants, around and around.' : 'The pump is off: the machine needs biogas'; lock = true; }
    consider('aqua', a, aq.x, aq.z + 3.4, 5, time, msg, lock);
  }
}
function v25Act(t) {
  var v = save.v25, ty = t.type, W5 = V5.wall || { stones: 4, posts: 1, stoneCarry: 8, postCarry: 3, pileStones: 4, kiawePosts: 2 };
  if (ty === 'merch') { openMenu('merch'); return true; }
  if (ty === 'biz') { openMenu('biz'); return true; }
  if (ty === 'gym') { if (!save.v25.gymMet && npcs.coachKimo) { save.v25.gymMet = true; persist(); talkScene('coachKimo', 'gymMeet', openGym); } else openGym(); return true; }
  if (ty === 'stall') { var S = t.obj; if (S.booth) openMenu('rrBooth'); else if (S.mine) openMenu('stall'); else { toast(S.name + ': ' + ((V5.market || {})[S.id] || 'Aloha!')); } return true; }
  if (ty === 'mulch') { save.ch4.bag -= (V5.mulchPer || 30); v.mulch++; persist(); clipHUD(); refreshHUD(); burst(MULCH_AT.x, groundY(MULCH_AT.x, MULCH_AT.z) + 1, MULCH_AT.z, 8); toast('A bag of mulch! (' + v.mulch + ')'); return true; }
  if (ty === 'tank') { save.ch4.gas -= (V5.tankGas || 20); v.tanks++; persist(); clipHUD(); refreshHUD(); toast('Methane tank filled (' + v.tanks + ')'); return true; }
  if (ty === 'machine') {
    var P = t.obj; if (save.ch4.gas < P.gas) return true; save.ch4.gas -= P.gas; v.machine[P.id] = true; burst(PLACES.kalMachine.x, groundY(PLACES.kalMachine.x, PLACES.kalMachine.z) + 1.5, PLACES.kalMachine.z, 14); buzz(20);
    kalV25Visuals(); persist(); refreshHUD();
    if (machineBuilt()) { save.coins += (V5.machine && V5.machine.kc) || 30; persist(); refreshHUD(); playCutscene('kalMachine', function () { toast('Hot water and lights for every hale! +' + ((V5.machine && V5.machine.kc) || 30) + ' KC'); roosterQuip('machine', null, true); storyTick(); }, 'kalani'); }
    else toast(P.name + ' built');
    return true;
  }
  if (ty === 'wall') { v.wall.stones -= W5.stones; v.wall.posts -= W5.posts; v.wall.built[t.obj.id] = true; kalV25Visuals(); burst(t.obj.mid.x, groundY(t.obj.mid.x, t.obj.mid.z) + 1, t.obj.mid.z, 12); buzz(20); var n = Object.keys(v.wall.built).length; toast(wallDone() ? 'The pā pōhaku is finished! The pigs stay out now.' : 'Stone wall ' + n + '/' + K5.wall.length); if (n === 1) pendingNote = 'wall'; persist(); refreshHUD(); return true; }
  if (ty === 'stones') { v.wall.stones = Math.min(W5.stoneCarry, v.wall.stones + W5.pileStones);   // v3.0.1: was 'pile', which swallowed the Kaimū green waste pile
    v.pileT[t.obj.id] = performance.now() / 1000; toast('Stones: ' + v.wall.stones + ' (carry up to ' + W5.stoneCarry + ')'); persist(); refreshHUD(); return true; }
  if (ty === 'kiawe') { v.wall.posts = Math.min(W5.postCarry, v.wall.posts + W5.kiawePosts); v.kiaweCut[t.obj.id] = save.day | 0; kalV25Visuals(); toast('Kiawe posts: ' + v.wall.posts + ' (it grows back)'); persist(); refreshHUD(); return true; }
  if (ty === 'kiReplant') { delete v.rooted[t.obj.id]; kalV25Visuals(); burst(t.obj.x, groundY(t.obj.x, t.obj.z) + 0.6, t.obj.z, 6); toast('Kī replanted'); persist(); return true; }
  if (ty === 'reef') { if (!v.reefMet && npcs.kalani) { v.reefMet = true; persist(); playCutscene('reefIntro', openReef, 'kalani'); } else openReef(); return true; }
  if (ty === 'aqua') {
    var a = v.aqua, nx = ((V5.aqua && V5.aqua.parts) || []).filter(function (p) { return !a.parts[p.id]; })[0];
    if (nx) { a.parts[nx.id] = true; toast(nx.name + ' built'); }
    else if (!a.fish && a.bought) { a.fish = true; toast('Fingerlings in the tank. Feed them, and they feed the plants.'); pendingNote = 'aqua'; }
    else if (a.fish && !a.planted) { a.planted = true; a.growT = 0; a.ready = 0; toast('Greens planted. They grow while the pump runs.'); }
    else if ((a.ready | 0) > 0) { var n2 = a.ready; a.ready = 0; v.greens += n2; a.harvested = (a.harvested | 0) + n2; toast('Harvested ' + n2 + ' basket' + (n2 > 1 ? 's' : '') + ' of greens (' + v.greens + ' carried)'); }
    kalV25Visuals(); persist(); refreshHUD(); return true;
  }
  return false;
}
function v25StoreRows(list) {   // Kuleana Feed & Hardware: fingerlings for the aquaponics
  if (!save.v25.aquaUnlock) return; var a = save.v25.aqua, pr = (V5.aqua && V5.aqua.fingerlings) || 20;
  list.appendChild(menuRow('Fingerlings for the aquaponics · ' + pr + ' KC', 'Young food fish from a hatchery, for the tank at Ka Lae. The reef fish stay wild.', a.bought ? 'Yours: put them in the tank at Ka Lae' : '', a.bought ? 'Yours' : 'Buy', !!a.bought || save.coins < pr, function () { save.coins -= pr; a.bought = true; persist(); refreshHUD(); renderMenu(); toast('Fingerlings: take them to the aquaponics at Ka Lae'); focusMenu('[data-store="fingerlings"]'); }, 'data-store', 'fingerlings'));
}
function v25Talk(id) {
  if (kupById(id)) return talkKupuna(id);
  if (id === 'kumuHoku') {
    var L = (STORY && STORY.lines.kumuHoku) || {};
    if (!machineBuilt()) { say(id, L.before); return true; }
    if (!save.v25.school) { talkScene(id, 'schoolOpen', function () { save.v25.school = true; persist(); refreshHUD(); roosterQuip('school', null, true); kalV25Visuals(); }); return true; }
    if (tradesAll()) { say(id, L.done); return true; }
    openMenu('school'); return true;
  }
  if (id === 'coachKimo') { if (!save.v25.gymMet) { save.v25.gymMet = true; persist(); talkScene(id, 'gymMeet', openGym); } else openGym(); return true; }
  return false;
}
function v25NeedsTalk(id) {
  var k = kupById(id); if (k) { if (!save.ch4.mower) return false; var J = save.v25.jobs[id]; return !J || J.day !== (save.day | 0) || (!J.paid && jobReady(k, J)); }
  if (id === 'kumuHoku') return machineBuilt() && (!save.v25.school || (!tradesAll() && (V5.trades || []).some(function (t) { return !save.v25.trades[t.id] && tradeReady(t.id); })));
  if (id === 'coachKimo') return !save.v25.gymMet;
  return false;
}
function tradeReady(id) { var v = save.v25; return id === 'mahiai' ? v.give.mulch >= 3 : id === 'kamana' ? wallDone() : id === 'ikehu' ? v.give.tanks >= 2 && machineOn() : id === 'aqua' ? (v.aqua.harvested | 0) > 0 : false; }
function tradeProgress(id) { var v = save.v25; return id === 'mahiai' ? 'mulch ' + Math.min(3, v.give.mulch) + '/3' : id === 'kamana' ? 'wall ' + Object.keys(v.wall.built).length + '/' + K5.wall.length : id === 'ikehu' ? 'tanks ' + Math.min(2, v.give.tanks) + '/2' + (machineOn() ? '' : ' · the machine needs biogas') : id === 'aqua' ? ((v.aqua.harvested | 0) ? 'greens harvested' : v.aquaUnlock ? 'aquaponics: ' + Object.keys(v.aqua.parts).length + '/3 parts' : 'snorkel the Uhu survey at the reef first') : ''; }
function startTrade(tr) {
  if (save.v25.trades[tr.id] || !tradeReady(tr.id)) return; closeOverlay('menu'); menuKind = null;
  playCutscene(tr.scene, function () { save.v25.trades[tr.id] = true; save.coins += tr.kc || 15; save.trust = clamp(save.trust + 3, 0, 100); persist(); refreshHUD(); toast(tr.name.split(' · ')[0] + ' learned! +' + (tr.kc || 15) + ' KC'); storyTick(); }, 'kumuHoku');
}
// the Chapter 4 objective after Hoʻoulu (the v2.3 village steps are now the machine, the school and the trades)
function ch4ObjectiveV25(ch, A) {
  var v = save.v25, P = (V5.machine && V5.machine.parts) || [];
  if (!machineBuilt()) { var nb = P.filter(function (p) { return v.machine[p.id]; }).length, np = P.filter(function (p) { return !v.machine[p.id]; })[0]; return { id: 'ch4machine', ch: ch, toast: 'New objective', text: 'Build the hot water and lights machine by the digester (' + nb + '/' + P.length + ' · next: ' + np.name.toLowerCase() + ', ' + np.gas + ' biogas · stored ' + Math.floor(save.ch4.gas) + ')', target: A === 'kalae' ? (save.ch4.gas >= np.gas ? 'kalMachine' : save.ch4.bag >= 60 ? 'kalDigester' : 'kalField') : null }; }
  if (!v.school) return { id: 'ch4school', ch: ch, toast: 'New objective', text: 'Meet Kumu Hōkū at the Hale Kula', target: A === 'kalae' ? 'kumuHoku' : null };
  var T = (V5.trades || []).filter(function (t) { return !v.trades[t.id]; }), n = (V5.trades || []).length - T.length;
  if (T.length) {
    var r = T.filter(function (t) { return tradeReady(t.id); })[0], nx = r || T[0], tg = null;
    if (A === 'kalae') tg = r ? 'kumuHoku' : nx.id === 'mahiai' ? (v.mulch > 0 ? 'kumuHoku' : save.ch4.bag >= 30 ? 'kalMulch' : 'kalField') : nx.id === 'kamana' ? 'kalWall' : nx.id === 'ikehu' ? (v.tanks > 0 ? 'kumuHoku' : 'kalMachine') : (!v.aquaUnlock ? 'kalReef' : 'kalAqua');
    return { id: 'ch4trades', ch: ch, toast: 'New objective', text: 'The keiki learn the trades at the Hale Kula (' + n + '/' + (V5.trades || []).length + ') · ' + (r ? 'ready: ' + r.name.split(' · ')[0] + ' class with Kumu Hōkū' : 'next: ' + nx.need.charAt(0).toLowerCase() + nx.need.slice(1)), target: tg };
  }
  return null;
}
function ch4TargetV25(t) {
  if (t === 'kalMulch') return { x: MULCH_AT.x, z: MULCH_AT.z };
  if (t === 'kalWall') { var s = K5.wall.filter(function (q) { return !save.v25.wall.built[q.id]; })[0]; if (!s) return null; var v = save.v25, W5 = V5.wall || { stones: 4, posts: 1 }; if (v.wall.stones < W5.stones) { var pl = nearestOf2(K5.piles); return pl; } if (v.wall.posts < W5.posts) return nearestOf2(K5.kiawe.filter(function (k) { return v.kiaweCut[k.id] !== (save.day | 0); })); return { x: s.mid.x, z: s.mid.z }; }
  return null;
}
function nearestOf2(arr) { var b = null, bd = 1e9; arr.forEach(function (o) { var d = dist(px, pz, o.x, o.z); if (d < bd) { bd = d; b = o; } }); return b ? { x: b.x, z: b.z } : null; }
function v25Missions(out) {
  if (save.story.hilo) out.push({ text: 'Hilo Moa Gym: ' + (save.moa.badge ? 'Hilo Feather badge (done)' : 'beat the trainers and Coach Kimo · ' + Object.keys(save.moa.beat).length + '/4 beaten'), done: !!save.moa.badge });
  if (!save.ch4.mower) return;
  var done = KUP.filter(function (k) { var J = save.v25.jobs[k.K.id]; return J && J.day === (save.day | 0) && J.paid; }).length;
  out.push({ text: 'Kupuna jobs today (' + dayName(save.day) + '): ' + done + '/' + KUP.length + ' · paid in silver · you have ' + silverText(save.silver | 0), done: done >= KUP.length && KUP.length > 0 });
  out.push({ text: bizOk() ? 'Hale business: ' + save.biz.name + ' · KHPA certificate in order (done)' : 'Hale business: file your paperwork at the KHPA Office on Keawe St, Hilo · ' + silverText(V5B.feeSilver || 1) + ', one tap', done: bizOk() });
  var rs = ((V5.reef && V5.reef.dives) || []).map(function (d) { return save.reef.stars[d.id] | 0; }); if (save.ch4.met) out.push({ text: 'Ka Lae Reef Snorkel: ' + rs.map(function (n) { return n ? '★'.repeat(n) : '·'; }).join(' '), done: rs.every(function (n) { return n >= 3; }) });
}
function v25Zone(x, z) {
  var A = areaAt(x).id;
  if (A === 'puna' && MK.place && marketOn() && dist(x, z, MK.place.x, MK.place.z) < 26) return 'Kalapana · Kaimū Farmers Market';
  if (A === 'hilo' && PLACES.moaGym && dist(x, z, PLACES.moaGym.x, PLACES.moaGym.z) < 20) return 'Hilo · Banyan Drive · Hilo Moa Gym';
  if (A === 'kalae') {
    if (dist(x, z, PLACES.kalSchool.x, PLACES.kalSchool.z) < 14) return 'Ka Lae · Hale Kula';
    if (dist(x, z, PLACES.kalMachine.x, PLACES.kalMachine.z) < 8) return 'Ka Lae · Mīkini Wai Wela';
    if (dist(x, z, PLACES.kalAqua.x, PLACES.kalAqua.z) < 9) return 'Ka Lae · Aquaponics';
    if (dist(x, z, PLACES.kalReef.x, PLACES.kalReef.z) < 12) return 'Ka Lae · Reef steps';
  }
  for (var i = 0; i < KUP.length; i++) { var k = KUP[i]; if (k.s.area === A && dist(x, z, k.s.x, k.s.z) < 18) return areaName(A) + ' · ' + k.K.yard; }
  return null;
}
// pigs at Ka Lae go for the kī unless the stone wall is finished (called from hogUpdate)
var kiPlots = {};
function kalHogTarget(h) {
  if (wallDone()) return null; var best = null, bd = 90;
  KAL.ki.forEach(function (k) {
    if (!save.ch4.ki[k.id] || save.v25.rooted[k.id]) return; var P = kiPlots[k.id] || (kiPlots[k.id] = { x: k.x, z: k.z, planted: true, growth: 1, hog: null, ki: k });
    if (P.hog) return; var d = dist(h.x, h.z, k.x, k.z); if (d < bd) { bd = d; best = P; }
  });
  return best;
}
function kiRooted(P) { save.v25.rooted[P.ki.id] = true; P.hog = null; kalV25Visuals(); persist(); toast('A pig dug up a kī plant! Replant it, and build the stone wall to keep them out.'); roosterQuip('pigs', null, true); }

/* ---- the v2.5 tick (from the frame loop) ---- */
function v25Tick(dt) {
  rigQueueTick(); musicTick(); grazeTick(dt); kalV25Tick(dt); marketTick(dt); popoTick(performance.now() / 1000);
  var A = areaAt(px).id;
  if (A === 'hilo' && PLACES.moaGym && dist(px, pz, PLACES.moaGym.x, PLACES.moaGym.z) < 30) roosterQuip('gym');
  if (A === 'kalae' && dist(px, pz, PLACES.kalReef.x, PLACES.kalReef.z) < 20) roosterQuip('reef');
  if ((save.silver | 0) > 2 && !save.v25.silverSaid) { save.v25.silverSaid = roosterQuip('silver'); }
  if (save.biz.tickets && !save.v25.popoSaid) save.v25.popoSaid = roosterQuip('popo');
  khTick(dt);   // v2.6
}
Object.assign(v25dbg, { V5: V5, KUP: KUP, MK: MK, K5: K5, jobFor: jobFor, talkKupuna: talkKupuna, payJob: payJob, popoStop: popoStop, bizRegister: bizRegister, buyMerch: buyMerch, openGym: openGym, openReef: openReef,
  reefResult: reefResult, moaResult: moaResult, moaAsk: moaAsk, moaAnswer: moaAnswer, moaMessage: moaMessage, moaNet: moaNet, machineBuilt: machineBuilt, machineOn: machineOn, wallDone: wallDone, tradesAll: tradesAll,
  tradeReady: tradeReady, startTrade: startTrade, kalV25Hour: kalV25Hour, kalV25Visuals: kalV25Visuals, marketOn: marketOn, marketBuild: marketBuild, musicWant: musicWant, musicTick: musicTick, toggleMusic: toggleMusic,
  grazeTick: grazeTick, graze: graze, drumDay: drumDay, keikiTick: keikiTick, kalV25Tick: kalV25Tick, regrowLawn: regrowLawn, v25Consider: v25Consider, popo: popo, rigQueue: rigQueue, kiPlots: kiPlots, siteCheck: siteCheck, moaUnlocks: moaUnlocks });

/* ---- merch perks in the mini-games (bought with silver at the Emporium) ---- */
var _extraBoards25 = extraBoards; extraBoards = function () { return _extraBoards25() + (merchHas('surfWax') ? 1 : 0); };
function cloneDiff(cfg, f) { if (!cfg || !cfg.difficulty) return cfg; var c = Object.assign({}, cfg), d = {}; Object.keys(cfg.difficulty).forEach(function (k) { d[k] = Object.assign({}, cfg.difficulty[k]); f(d[k]); }); c.difficulty = d; return c; }
if (window.ChickenRun) { var _crOpen25 = window.ChickenRun.open; window.ChickenRun.open = function (o) { if (o && merchHas('crScoop')) { o.perks = Object.assign({}, o.perks); o.perks.gather = (o.perks.gather || 1) * 1.25; } return _crOpen25.call(this, o); }; }
if (window.KinsLei) { var _klOpen25 = window.KinsLei.open; window.KinsLei.open = function (o) { if (o && merchHas('klGrips') && o.cfg) o.cfg = cloneDiff(o.cfg, function (d) { if (d.zone) d.zone = Math.min(0.6, d.zone * 1.1); }); return _klOpen25.call(this, o); }; }
if (window.CoquiPatrol) { var _cqOpen25 = window.CoquiPatrol.open; window.CoquiPatrol.open = function (o) { if (o && merchHas('cpLamp') && o.cfg) o.cfg = cloneDiff(o.cfg, function (d) { d.lives = (d.lives || 3) + 1; }); return _cqOpen25.call(this, o); }; }
if ($('bag-music')) $('bag-music').addEventListener('click', function () { toggleMusic(); renderBag(); });
if ($('moa-inv-yes')) { $('moa-inv-yes').addEventListener('click', function () { moaAnswer(true); }); $('moa-inv-no').addEventListener('click', function () { moaAnswer(false); }); }
function v25BagRender() {
  certBagRender();   // v2.8
  var b = $('bag-music'); if (b) { var on = save.music !== false, w = window.AreaMusic ? AreaMusic.names[musicWant()] : ''; b.textContent = 'Music: ' + (on ? 'On' : 'Off') + (on && w ? ' · ' + w : ''); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  var m = $('bag-merch'); if (m) { var own = (V5.merch || []).filter(function (q) { return merchHas(q.id); }); m.textContent = 'Silver coins: ' + (save.silver | 0) + (own.length ? ' · Merch: ' + own.map(function (q) { return q.name; }).join(', ') : ' · Merch: none yet (Emporium, Puna)') + (bizOk() ? ' · KHPA certificate: ' + save.biz.name : '') + (walletLine() ? ' · ' + walletLine() : ''); }
}

/* ============================== v2.6 NĀ KAUHALE: a longhouse and a Hale Kula in every community ============================== */
// After Ka Lae keeps itself going (Chapter 4), Aunty Clarke brings the same way of living to Puna, Hilo, Honokaʻa and Volcano:
// raise a longhouse, mow the commons and feed the digester, build the hot water and lights machine, and open a Hale Kula whose
// learning capacity grows with classrooms (bought with the kupuna's silver). Each community has its own lesson. Keiki at the
// school keep the digester going. One site per community, placed on clear ground when the game starts; static parts are frozen.
var V6 = (STORY && STORY.v26) || { communities: [], parts: [], lines: {} }, KH6 = [], v26cur = null;
function v26Norm() {
  if (!save.v26 || typeof save.v26 !== 'object') save.v26 = { c: {}, done: false }; if (!save.v26.c || typeof save.v26.c !== 'object') save.v26.c = {};
  (V6.communities || []).forEach(function (C) { var s = save.v26.c[C.id]; if (!s || typeof s !== 'object') s = save.v26.c[C.id] = {}; s.sec = s.sec | 0; s.gas = +s.gas || 0; s.made = +s.made || 0; s.seats = s.seats | 0; if (!s.parts || typeof s.parts !== 'object') s.parts = {}; });
}
v26Norm();
function ch5Open() { return !!save.v25.sustain; }
function khState(id) { return save.v26.c[id]; }
function khBuilt(s) { return (V6.parts || []).every(function (p) { return s.parts[p.id]; }); }
function khOn(s) { return khBuilt(s) && s.gas > 0; }
function khSeats() { return KH6.reduce(function (n, k) { return n + (khState(k.C.id).seats | 0); }, 0); }
function khCore() { return KH6.filter(function (k) { return !k.C.extra; }); }   // v3.1: Kona's kauhale (extra) comes after the monorail, outside Chapter 5
function khDoneN() { return khCore().filter(function (k) { return khState(k.C.id).lesson; }).length; }
function khLine(k, vars) { var t = (V6.lines || {})[k] || ''; Object.keys(vars || {}).forEach(function (q) { t = t.split('{' + q + '}').join(vars[q]); }); return t; }
// v2.7: find each community a roomy spot away from the crowd. Candidates ring the anchor out to 340 m; each is scored by how far it
// sits from the busy things (places, people, hula, buildings, lawns, the other kauhale), then the best few are checked on the ground:
// a 72 m square that is walkable, fairly level and has no road through it.
function khBusy(C, A) {
  var B = [];
  for (var pl in PLACES) if (PLACES[pl].area === C.area) B.push([PLACES[pl].x, PLACES[pl].z, 4]);
  for (var n in npcs) if (n !== C.host && areaAt(npcs[n].x) === A) B.push([npcs[n].x, npcs[n].z, 0]);
  hulaGroups.forEach(function (g) { if (g.area === C.area) B.push([g.x, g.z, 14]); });
  colliders.forEach(function (c) { if (areaAt(c.x) === A) B.push([c.x, c.z, c.r || 5]); });
  lawns.forEach(function (L) { if (L.area === C.area) B.push([L.cx, L.cz, Math.hypot(L.w, L.d) / 2]); });
  KH6.forEach(function (k) { if (k.C.area === C.area) B.push([k.site.x, k.site.z, 60]); });
  [invasives, plots, markers].forEach(function (arr) { arr.forEach(function (o) { if (areaAt(o.x) === A) B.push([o.x, o.z, 2]); }); });
  return B;
}
function khRoomy(A, x, z, half, step, rise) {
  var y0 = groundY(x, z); if (areaAt(x) !== A || y0 < 1.5) return false;
  for (var i = -half; i <= half + 0.1; i += step) for (var k = -half; k <= half + 0.1; k += step) { var sx = x + i, sz = z + k; if (!walkable(sx, sz) || Math.abs(groundY(sx, sz) - y0) > rise || onRoad(sx, sz, step / 2 + 1)) return false; }
  return true;
}
function khSite(C, A, q) {
  var B = khBusy(C, A), cand = [];
  for (var r = 30; r <= 340; r += 10) for (var a = 0; a < 6.283; a += 0.26) {
    var x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r; if (areaAt(x) !== A) continue;
    var m = 1e9; for (var b = 0; b < B.length; b++) { var d = Math.hypot(x - B[b][0], z - B[b][1]) - B[b][2]; if (d < m) m = d; }
    cand.push({ x: x, z: z, m: m, cost: -Math.min(m, 70) + r * 0.15 });
  }
  cand.sort(function (u, v) { return u.cost - v.cost; });
  var tries = [[56, 36, 12, 7], [48, 30, 10, 7], [40, 24, 8, 6]];
  for (var t = 0; t < tries.length; t++) { var T = tries[t], n = 0;
    for (var c = 0; c < cand.length && n < 160; c++) { var o = cand[c]; if (o.m < T[0]) continue; n++; if (khRoomy(A, o.x, o.z, T[1], T[2], T[3])) return [o.x, o.z, true, t]; }
  }
  var g = findGround(q.x, q.z, function (x, z) { return khRoomy(A, x, z, 20, 10, 5); }); return [g[0], g[1], khRoomy(A, g[0], g[1], 20, 10, 5), 9];
}
// v3.1: kī beside every longhouse. A light kī: a stalk and a crown of eight arching leaves in one shared geometry (two meshes a plant).
var KI_LITE = null;
function kiLiteGeo() {
  if (KI_LITE) return KI_LITE; var pos = [];
  for (var i = 0; i < 8; i++) {
    var a = i / 8 * 6.283 + (i % 2) * 0.3, dx = Math.cos(a), dz = Math.sin(a), qx = -dz, qz = dx, L = i % 2 ? 0.95 : 0.8;
    var b = [[qx * 0.04, 0, qz * 0.04], [-qx * 0.04, 0, -qz * 0.04]], m = [[dx * L * 0.45 + qx * 0.1, 0.3, dz * L * 0.45 + qz * 0.1], [dx * L * 0.45 - qx * 0.1, 0.3, dz * L * 0.45 - qz * 0.1]], t = [dx * L, -0.05, dz * L];
    [b[0], b[1], m[1], b[0], m[1], m[0], m[0], m[1], t].forEach(function (v) { pos.push(v[0], v[1], v[2]); });
  }
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  KI_LITE = { geo: g, leaf: [new THREE.MeshLambertMaterial({ color: 0x3f7a2e, side: THREE.DoubleSide }), new THREE.MeshLambertMaterial({ color: 0x2f6b2a, side: THREE.DoubleSide })], stalk: mat(0x6b5a3a), sg: new THREE.CylinderGeometry(0.05, 0.07, 1.4, 6) };
  return KI_LITE;
}
function kiLite(x, z, k) {
  var L = kiLiteGeo(), g = new THREE.Group(); g.position.set(x, groundY(x, z), z); g.rotation.y = (k || 0) * 1.7;
  var st = new THREE.Mesh(L.sg, L.stalk); st.position.y = 0.7; g.add(st); var cr = new THREE.Mesh(L.geo, L.leaf[(k | 0) % 2]); cr.position.y = 1.4; g.add(cr);
  var sc = 0.9 + ((k | 0) % 3) * 0.12; g.scale.set(sc, sc, sc); g.visible = false; scene.add(g); return g;
}
(function buildKauhale() {
  var ghostM = new THREE.MeshLambertMaterial({ color: 0xd9d3c3, transparent: true, opacity: 0.3 }), wallM = mat(0xc9a46a), roofM = mat(0x8a6a3a), thatchM = mat(0x9c7a3c);
  (V6.communities || []).forEach(function (C) {
    var p = PLACES[C.at], A = AREAS[C.area]; if (!p || !A) return; var q = at(p, C.off[0], C.off[1]);
    var f = khSite(C, A, q), face = Math.atan2(p.x - f[0], p.z - f[1]), okSpot = f[2];
    var site = addPlace('kh_' + C.id, C.area, f[0] - A.ox, f[1], face), K = { C: C, site: site, ok: okSpot, tier: f[3], secs: [], lamps: [], keiki: [], q: false, vT: 0 };
    var gy = function (x, z) { return groundY(x, z); };
    // the longhouse: three sections, a see-through outline until each is raised
    for (var i = 0; i < 3; i++) {
      var sq = at(site, -9 + i * 9, 8), g = new THREE.Group(), gh = new THREE.Group(); g.position.set(sq.x, gy(sq.x, sq.z), sq.z); g.rotation.y = face; gh.position.copy(g.position); gh.rotation.y = face;
      var w = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.4, 6), wallM); w.position.y = 1.2; g.add(w);
      [-1, 1].forEach(function (sd) { var r = new THREE.Mesh(new THREE.BoxGeometry(7, 0.3, 3.9), sd < 0 ? roofM : thatchM); r.position.set(0, 3.4, sd * 1.5); r.rotation.x = sd * 0.62; g.add(r); });
      if (i === 1) { var lb = label('Longhouse · ' + C.name, 18); lb.position.y = 6; g.add(lb); }
      var o = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.15, 5.8), ghostM); o.position.y = 0.1; gh.add(o);
      g.visible = false; scene.add(g); scene.add(gh); freezeG(g); freezeG(gh);
      var lp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0x55534c })); var lq = at(site, -9 + i * 9, 4.6); lp.position.set(lq.x, gy(lq.x, lq.z) + 2.6, lq.z); lp.visible = false; scene.add(lp); K.lamps.push(lp);
      // v3.1: kī on both sides of each section: two behind, one in front at the corner
      var kiP = [[-2.4, 12.8], [2.4, 12.8], [i === 0 ? -3.6 : 3.6, 3.4]].map(function (o) { return at(site, -9 + i * 9 + o[0], o[1]); }), kis = kiP.map(function (kq, k) { return freezeG(kiLite(kq.x, kq.z, i * 3 + k)); });
      K.secs.push({ g: g, gh: gh, at: sq, ki: kis, kiP: kiP, col: { x: sq.x, z: sq.z, face: face, hw: 3.4, hd: 3.1, r: 4.6 }, colOn: false });
    }
    K.kiAt = at(site, 0, 13.6);   // where you can read about kī
    // the digester and the machine (parts show as outlines until built)
    var dq = at(site, 28, -6), dg = new THREE.Group(); dg.position.set(dq.x, gy(dq.x, dq.z), dq.z); dg.rotation.y = face;
    var dome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 8, 0, 6.283, 0, Math.PI / 2), mat(0x3a3a40)); dome.position.y = 0.6; dg.add(dome);
    var ring = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.4, 0.6, 14), mat(0x6b6b66)); ring.position.y = 0.3; dg.add(ring);
    var hop = box(1.2, 1, 1.2, 0x6b4a2b); hop.position.set(0, 0.5, 3); dg.add(hop); var dl = label('Digester', 10); dl.position.y = 4.4; dg.add(dl);
    scene.add(freezeG(dg)); colliders.push({ x: dq.x, z: dq.z, face: face, hw: 2.5, hd: 2.5, r: 3.4 }); K.dig = at(site, 28, -2.6);
    var mq = at(site, 30, 12), mg = new THREE.Group(); mg.position.set(mq.x, gy(mq.x, mq.z), mq.z); mg.rotation.y = face; scene.add(mg);
    var slab = box(5, 0.3, 4, 0x9a9a92); slab.position.y = 0.15; mg.add(slab);
    var heater = box(1.6, 2, 1.4, 0x2f5d7a); heater.position.set(-0.9, 1.3, 0); mg.add(heater);
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.4, 6), mat(0x3a3a40)); pole.position.set(1.4, 1.7, 0); mg.add(pole);
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), new THREE.MeshBasicMaterial({ color: 0x55534c })); bulb.position.set(1.4, 3.5, 0); mg.add(bulb);
    K.parts = { heater: heater, lights: pole }; K.bulb = bulb; heater.userData.mat = heater.material; pole.userData.mat = pole.material; K.machine = mq;
    colliders.push({ x: mq.x, z: mq.z, face: face, hw: 2.6, hd: 2.1, r: 3.4 });
    // the Hale Kula
    var hk = { x: 0, z: 0, face: face }, hq = at(site, -32, 0); hk.x = hq.x; hk.z = hq.z; K.schoolG = building(hk, 10, 3.6, 8, 0xe9dcc0, 0x9c7a3c, 0x2f6b3a, 'Hale Kula · ' + C.name, 18); freezeG(K.schoolG); K.school = hk;
    var sl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0x55534c })); sl.position.set(hk.door.x, gy(hk.door.x, hk.door.z) + 3.2, hk.door.z); sl.visible = false; scene.add(sl); K.lamps.push(sl);
    // the kauhale board and the commons lawn (mow it for clippings)
    K.board = at(site, 10, 24); signPost(K.board, 'Kauhale board · ' + C.name, 18);
    var lq2 = at(site, 0, -30); K.lawn = makeLawn('c_' + C.id, C.area, lq2.x, lq2.z, 30, 16, 1.2, [0.3, 0.62, 0.26]);
    // Aunty Clarke stands by the longhouse (in Hilo she stays at her kauhale lot)
    if (C.host !== 'noe' && npcs[C.host]) { var cq = at(site, -4, 22); moveNpc(npcs[C.host], cq.x, cq.z, face + Math.PI); }
    KH6.push(K);
  });
})();
function khById(id) { return KH6.filter(function (k) { return k.C.id === id; })[0]; }
function khVisuals(K) {
  var s = khState(K.C.id), on = khOn(s), night = isNight();
  K.secs.forEach(function (S, i) { var b = i < s.sec; S.g.visible = b; S.gh.visible = !b && !!s.met; if (S.ki) S.ki.forEach(function (k) { k.visible = b; }); if (b && !S.colOn) { S.colOn = true; colliders.push(S.col); } });
  (V6.parts || []).forEach(function (p) { var o = K.parts[p.id]; if (o) o.material = s.parts[p.id] ? o.userData.mat : K5.ghost; });
  K.bulb.material.color.setHex(on ? 0xffd77a : 0x55534c);
  K.lamps.forEach(function (l, i) { l.visible = !!s.parts.lights && (i < s.sec || i === 3); l.material.color.setHex(on ? (night ? 0xffd77a : 0xf3e7c0) : 0x55534c); });
}
function khHour(h) {   // keiki keep the digesters going; the machines burn a little
  KH6.forEach(function (K) { var s = khState(K.C.id); if (!khBuilt(s)) return; s.gas = Math.max(0, s.gas + ((s.seats | 0) / 4) * (V6.keikiGas || 1) * h - h); s.gas = Math.round(s.gas * 100) / 100; });
}
var _kalV25Hour26 = kalV25Hour; kalV25Hour = function (h) { _kalV25Hour26(h); khHour(h); };
function khTick(dt) {
  var A = areaAt(px).id, tt = performance.now() / 1000;
  KH6.forEach(function (K) {
    var near = K.C.area === A && dist(px, pz, K.site.x, K.site.z) < 200, s = khState(K.C.id);
    if (!near) { K.keiki.forEach(function (f) { f.g.visible = false; }); return; }
    K.vT -= dt; if (K.vT <= 0) { K.vT = 1; khVisuals(K); }
    if (dist(px, pz, K.site.x, K.site.z) < 50 && ch5Open()) roosterQuip(s.seats >= 8 ? 'learning' : 'kauhale');
    // keiki at the Hale Kula: one for every two seats (up to 6); in the evening, two study under the lights
    var want = s.school ? Math.min(6, Math.floor((s.seats | 0) / 2)) : 0;
    if (K.keiki.length < want && !K.q) { K.q = true; queueRig(function () { var L = KEIKI_LOOK[K.keiki.length % KEIKI_LOOK.length]; var f = makeFolk({ shirt: L[0], pants: L[1], hair: '#1d1410', longHair: L[2], head: 'none' }, 0.0105); K.keiki.push(f); K.q = false; }); }
    var day = !isNight();
    K.keiki.forEach(function (f, i) {
      var show = i < want && (day || (khOn(s) && i < 2)); f.g.visible = show; if (!show) return;
      var row = i % 3, col = (i / 3) | 0, pos = at(K.school, -2 + row * 2, 6.2 + col * 1.6);
      f.g.position.set(pos.x, groundY(pos.x, pos.z), pos.z); f.g.rotation.y = K.school.face + Math.PI; if (f.rig && dist(px, pz, pos.x, pos.z) < 60) f.rig.update(dt, { speed: 0, clock: tt + i });
    });
  });
}
// talking to Aunty Clarke, the board, and the menu
function khMeet(K) {
  var s = khState(K.C.id), first = !KH6.some(function (k) { return khState(k.C.id).met; }), host = K.C.host;
  var L = (first ? V6.lines.meet1 : V6.lines.meet) || [], shots = [{ cam: { at: 'kh_' + K.C.id, from: [-24, 12, 34], to: [-17, 10, 27], look: [0, 1.5, 4], dur: 3.5 }, title: (V6.chapter || 'Chapter 5'), sub: 'A longhouse and a Hale Kula in ' + K.C.name, wait: 3 }];
  L.forEach(function (t, i) { shots.push(i === 0 && host !== 'noe' ? { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Aunty Clarke', text: t.replace('{name}', K.C.name) } : { who: 'Aunty Clarke', text: t.replace('{name}', K.C.name) }); });
  if (first) shots.push({ who: 'Rooster', text: 'Aunty Clarke everywhere! Same aunty, every town. Dass how you know it one good plan.' });
  s.met = true; persist(); khVisuals(K);
  playShots(shots, function () { refreshHUD(); storyTick(); }, host, 'khMeet');
}
function v26Talk(id) {
  if (id === 'clarkePuna' && ch6Open() && !save.v29.open) { v29Meet(); return true; }   // v2.9: Chapter 6 starts with Aunty Clarke
  var K = KH6.filter(function (k) { return k.C.host === id; })[0]; if (!K) return false;
  if (!ch5Open()) { if (id === 'noe') return false; say(id, khLine('wait')); return true; }
  if (id === 'noe' && !save.story.ch3Done) return false;
  if (!khState(K.C.id).met) { khMeet(K); return true; }
  v26cur = K.C.id; openMenu('kauhale'); return true;
}
function v26NeedsTalk(id) { var K = KH6.filter(function (k) { return k.C.host === id; })[0]; return !!(K && ch5Open() && (id !== 'noe' || save.story.ch3Done) && !khState(K.C.id).met); }
function khAddClass(K) {
  var s = khState(K.C.id), pr = V6.classroom || 2; if (!s.school || s.seats >= (V6.maxSeats || 12) || (save.silver | 0) < pr) return;
  save.silver -= pr; s.seats += 4; persist(); refreshHUD(); renderMenu(); toast('A new classroom in ' + K.C.name + '! Learning capacity: ' + s.seats + ' seats'); focusMenu('[data-kh="class"]'); roosterQuip('learning', null, true);
}
function khLesson(K) {
  var s = khState(K.C.id), C = K.C; if (s.lesson || !s.school || s.seats < (V6.needSeats || 8) || !khOn(s)) return; closeOverlay('menu'); menuKind = null;
  var shots = [{ cam: { at: 'kh_' + C.id, from: [-42, 6, 12], to: [-38, 5, 10], look: [-32, 1.5, 0], dur: 3 }, title: C.lesson.title, sub: 'Hale Kula · ' + C.name, wait: 2.6 }];
  C.lesson.lines.forEach(function (t) { shots.push({ who: 'Aunty Clarke', text: t }); });
  shots.push({ title: C.lesson.title + ' learned', sub: 'The keiki of ' + C.name + ' carry it on', wait: 2.4 });
  playShots(shots, function () {
    s.lesson = true; save.coins += V6.kc || 40; save.trust = clamp(save.trust + 3, 0, 100); persist(); refreshHUD(); toast(C.name + ': ' + C.lesson.title + ' learned! +' + (V6.kc || 40) + ' KC');
    if (C.id === 'volcano' && !save.notes.rod) pendingNote = 'rod';
    if (C.id === 'kona' && !save.notes.kuaiwi) pendingNote = 'kuaiwi';
    if (khDoneN() >= khCore().length && !save.v26.done) khFinal();
  }, C.host, 'khLesson');
}
function khFinal() {
  save.v26.done = true; save.coins += V6.finalKC || 100; crewBadge('kauhale'); persist(); refreshHUD();
  var shots = [{ cam: { at: 'player', from: [2, 3, 7], to: [1.5, 2.6, 5.5], look: [0, 2, 0], dur: 3 }, title: (V6.chapter || 'Chapter 5') + ' complete', sub: 'A Hale Kula in every community · learning capacity ' + khSeats() + ' seats', wait: 3 }];
  ((V6.lines || {}).final || []).forEach(function (t) { shots.push({ who: 'Aunty Clarke', text: t }); });
  shots.push({ who: 'Rooster', text: 'Every keiki learning, every town glowing. Irie! ...Now who teaching me fo\' read?' });
  setTimeout(function () { playShots(shots, function () { toast('+' + (V6.finalKC || 100) + ' KC · Kauhale Builder badge'); refreshHUD(); }, null, 'khFinal'); }, 400);
}
function v26RenderMenu(list) {
  if (menuKind !== 'kauhale') return false;
  var K = khById(v26cur) || KH6[0]; if (!K) return false; var s = khState(K.C.id), P = V6.parts || [], built = khBuilt(s);
  $('menu-layer').textContent = V6.chapter || 'Nā Kauhale'; $('menu-h').textContent = 'Kauhale · ' + K.C.name; $('menu-sub').textContent = 'With Aunty Clarke: the longhouse, the digester, hot water and lights, and the Hale Kula';
  $('menu-foot').textContent = 'Learning capacity across the island: ' + khSeats() + ' seats. You have ' + silverText(save.silver | 0) + ' (the kupuna pay in silver) and ' + save.coins + ' KC.';
  list.appendChild(menuRow('Longhouse ' + s.sec + '/3', s.sec < 3 ? 'Raise each section by the longhouse outline (' + (V6.section || 15) + ' KC each).' : 'Standing strong.', s.sec >= 3 ? 'Done' : '', null));
  list.appendChild(menuRow('Digester and machine', 'Biogas stored: ' + Math.floor(s.gas) + '. ' + (built ? (khOn(s) ? 'Hot water and lights are on.' : 'The machine is out of biogas: mow the commons and feed the digester.') : 'Next: ' + (P.filter(function (p) { return !s.parts[p.id]; })[0] || {}).name + '.'), built ? (khOn(s) ? 'On' : 'Out of biogas') : '', null));
  if (!s.school) list.appendChild(menuRow('Hale Kula', 'Opens once the hot water and lights machine runs.', '', null));
  else {
    list.appendChild(menuRow('Hale Kula · learning capacity ' + s.seats + ' seats', 'Keiki learning now: ' + Math.min(s.seats, 12) + '. They also keep the digester fed.', '', null));
    if (s.seats < (V6.maxSeats || 12)) list.appendChild(menuRow('Add a classroom (+4 seats) · ' + silverText(V6.classroom || 2), 'More classrooms, more keiki learning.', '', 'Add a classroom', (save.silver | 0) < (V6.classroom || 2), function () { khAddClass(K); }, 'data-kh', 'class'));
    if (s.lesson) list.appendChild(menuRow(K.C.lesson.title + ' ✓', 'The keiki of ' + K.C.name + ' learned it.', 'Learned', null));
    else { var need = V6.needSeats || 8, why = s.seats < need ? 'Needs ' + need + ' seats of learning capacity (now ' + s.seats + ').' : !khOn(s) ? 'Needs the machine running (feed the digester).' : 'Ready!'; list.appendChild(menuRow('Hold the class: ' + K.C.lesson.title, why, '', 'Hold the class', s.seats < need || !khOn(s), function () { khLesson(K); }, 'data-kh', 'lesson')); }
  }
  return true;
}
// prompts and actions at the sites
function v26Consider(A, consider) {
  if (!ch5Open()) return;
  KH6.forEach(function (K) {
    if (K.C.area !== A.id || dist(px, pz, K.site.x, K.site.z) > 75) return; var s = khState(K.C.id), C = K.C, P = V6.parts || [];
    consider('khBoard', K, K.board.x, K.board.z, 3.6, 0.3, s.met ? 'Hold F for the kauhale board · ' + C.name : 'Talk to Aunty Clarke to start the ' + C.name + ' kauhale', !s.met && C.host !== 'noe');
    if (!s.met) return;
    if (s.sec > 0 && K.kiAt) consider('khKi', K, K.kiAt.x, K.kiAt.z, 3, 0.2, 'Kī (ti) beside the ' + C.name + ' longhouse · Hold F to read about kī');   // v3.1
    if (s.sec < 3) { var S = K.secs[s.sec]; consider('khSec', K, S.at.x, S.at.z, 6, 1.2, save.coins >= (V6.section || 15) ? 'Hold F to raise longhouse section ' + (s.sec + 1) + '/3 (' + (V6.section || 15) + ' KC)' : 'A longhouse section costs ' + (V6.section || 15) + ' KC', save.coins < (V6.section || 15)); return; }
    consider('khDig', K, K.dig.x, K.dig.z, 4, 0.8, save.ch4.bag > 0 ? 'Hold F to feed ' + save.ch4.bag + ' clippings to the ' + C.name + ' digester' : 'Digester (biogas stored ' + Math.floor(s.gas) + '): mow the commons for clippings', save.ch4.bag <= 0);
    var np = P.filter(function (p) { return !s.parts[p.id]; })[0];
    if (np) consider('khPart', (K.po || (K.po = {}))[np.id] || (K.po[np.id] = { K: K, P: np }), K.machine.x, K.machine.z, 4.5, 1.2, s.gas >= np.gas ? 'Hold F to build the ' + np.name.toLowerCase() + ' (' + np.gas + ' biogas)' : 'Next: the ' + np.name.toLowerCase() + ' needs ' + np.gas + ' biogas (stored ' + Math.floor(s.gas) + ')', s.gas < np.gas);
    var d = K.school.door; if (d) consider('khSchool', K, d.x, d.z, 4.2, 0.4, s.school ? 'Hold F for the Hale Kula · learning capacity ' + s.seats + ' seats' : 'Hale Kula: opens once the hot water and lights machine runs', !s.school);
  });
}
function v26Act(t) {
  var ty = t.type; if (ty.indexOf('kh') !== 0) return false;
  if (ty === 'khPart') { var K = t.obj.K, s = khState(K.C.id), P = t.obj.P; if (s.gas < P.gas) return true; s.gas -= P.gas; s.parts[P.id] = true; khVisuals(K); buzz(20); burst(K.machine.x, groundY(K.machine.x, K.machine.z) + 1.5, K.machine.z, 12); persist(); refreshHUD();
    if (khBuilt(s) && !s.school) { s.school = true; s.seats = V6.seats || 4; persist(); playShots([{ cam: { at: 'kh_' + K.C.id, from: [-46, 7, 14], to: [-40, 6, 11], look: [-32, 1.5, 0], dur: 3.2 }, title: 'Hale Kula · ' + K.C.name, sub: 'Hot water and lights: the school opens', wait: 2.6 }, { who: 'Aunty Clarke', text: khLine('school', { name: K.C.name, seats: s.seats }) }], function () { refreshHUD(); storyTick(); }, K.C.host, 'khSchool'); }
    else toast(P.name + ' built in ' + K.C.name);
    return true; }
  if (ty === 'khKi') { openNote('ki'); return true; }   // v3.1
  var K2 = t.obj, s2 = khState(K2.C.id);
  if (ty === 'khBoard' || ty === 'khSchool') { if (!s2.met) { var hn = npcs[K2.C.host]; if (hn) talk(K2.C.host); return true; } v26cur = K2.C.id; openMenu('kauhale'); return true; }
  if (ty === 'khSec') { var pr = V6.section || 15; if (save.coins < pr) return true; save.coins -= pr; s2.sec++; khVisuals(K2); var S = K2.secs[s2.sec - 1]; burst(S.at.x, groundY(S.at.x, S.at.z) + 2, S.at.z, 14); buzz(20); persist(); refreshHUD(); toast(s2.sec >= 3 ? 'The ' + K2.C.name + ' longhouse stands! Now mow the commons and feed the digester.' : 'Longhouse section ' + s2.sec + '/3 raised'); return true; }
  if (ty === 'khDig') { var n = save.ch4.bag, gas = n * (C4.gasPer || 0.25); if (n <= 0) return true; save.ch4.bag = 0; s2.gas = Math.round((s2.gas + gas) * 100) / 100; s2.made += gas; clipHUD(); persist(); refreshHUD(); burst(K2.dig.x, groundY(K2.dig.x, K2.dig.z) + 1.4, K2.dig.z, 10); toast(K2.C.name + ' digester: biogas +' + Math.round(gas) + ' (stored ' + Math.floor(s2.gas) + ')'); return true; }
  return false;
}
// the Chapter 5 objective (after Ka Lae keeps itself going)
function ch5Objective() {
  var ch = V6.chapter || 'Chapter 5', A = areaAt(px).id;
  if (save.v26.done || (KH6.length && khDoneN() >= khCore().length)) return { id: 'ch5done', ch: ch, text: ch + ' complete: every community has a longhouse and a Hale Kula. Learning capacity ' + khSeats() + ' seats. Keep the kupuna jobs going for silver.', target: null };
  var todo = khCore().filter(function (k) { return !khState(k.C.id).lesson; }), K = todo.filter(function (k) { return k.C.area === A; })[0] || todo[0]; if (!K) return null;
  var n = khDoneN(), st = khStep(K, A);
  return { id: 'ch5_' + K.C.id, ch: ch, toast: 'New objective', text: 'Nā Kauhale ' + n + '/' + khCore().length + ' · ' + st.text, target: st.target };
}
function khStep(K, A) {   // the next step at one kauhale (v3.1: shared by Chapter 5 and the Kona kauhale)
  var s = khState(K.C.id), C = K.C, here = C.area === A, P = V6.parts || [], np = P.filter(function (p) { return !s.parts[p.id]; })[0], text, tg = null;
  if (!s.met) { text = 'Meet Aunty Clarke in ' + C.name; tg = here ? C.host : null; }
  else if (s.sec < 3) { text = 'Raise the ' + C.name + ' longhouse (' + s.sec + '/3, ' + (V6.section || 15) + ' KC a section)'; tg = here ? 'kh_' + C.id : null; }
  else if (np) { if (s.gas >= np.gas) { text = 'Build the ' + np.name.toLowerCase() + ' in ' + C.name; tg = here ? 'kh_' + C.id + '_machine' : null; } else { text = 'Mow the ' + C.name + ' commons and feed the digester (biogas ' + Math.floor(s.gas) + '/' + np.gas + ')'; tg = here ? (save.ch4.bag >= 40 ? 'kh_' + C.id + '_dig' : 'kh_' + C.id + '_lawn') : null; } }
  else if (s.seats < (V6.needSeats || 8)) { text = 'Add a classroom at the ' + C.name + ' Hale Kula (learning capacity ' + s.seats + '/' + (V6.needSeats || 8) + ', ' + silverText(V6.classroom || 2) + ' each)'; tg = here ? 'kh_' + C.id + '_school' : null; }
  else if (!khOn(s)) { text = 'Feed the ' + C.name + ' digester so the lights come on (mow the commons)'; tg = here ? 'kh_' + C.id + '_lawn' : null; }
  else { text = 'Hold the ' + C.lesson.title + ' class at the ' + C.name + ' Hale Kula'; tg = here ? 'kh_' + C.id + '_school' : null; }
  return { text: text, target: tg };
}
function v26Target(t) {
  var m = /^kh_([a-z]+)_(machine|dig|lawn|school)$/.exec(t || ''); if (!m) return null; var K = khById(m[1]); if (!K) return null;
  if (m[2] === 'machine') return { x: K.machine.x, z: K.machine.z }; if (m[2] === 'dig') return { x: K.dig.x, z: K.dig.z };
  if (m[2] === 'lawn') return { x: K.lawn.cx, z: K.lawn.cz }; return K.school.door ? { x: K.school.door.x, z: K.school.door.z } : { x: K.school.x, z: K.school.z };
}
function v26Missions(out) {
  if (!ch5Open()) return;
  out.push({ text: 'Nā Kauhale: ' + khCore().map(function (k) { var s = khState(k.C.id); return k.C.name + (s.lesson ? ' ✓' : s.met ? ' ' + Math.min(5, s.sec + (khBuilt(s) ? 1 : 0) + (s.school ? 1 : 0)) + '/5' : ' ·'); }).join(' · ') + ' · learning capacity ' + khSeats() + ' seats', done: !!save.v26.done });
}
function v26Zone(x, z) { var A = areaAt(x).id; for (var i = 0; i < KH6.length; i++) { var K = KH6[i]; if (K.C.area === A && dist(x, z, K.site.x, K.site.z) < 46) return (K.C.id === 'volcano' ? 'Volcano village' : areaName(A)) + ' · Kauhale (Aunty Clarke)'; } return null; }
Object.assign(v25dbg, { KH: KH6, V6: V6, khState: khState, khBuilt: khBuilt, khOn: khOn, khSeats: khSeats, khMeet: khMeet, khAddClass: khAddClass, khLesson: khLesson, khHour: khHour, khVisuals: khVisuals, ch5Objective: ch5Objective, v26Talk: v26Talk, khTick: khTick, v26cur: function () { return v26cur; } });

