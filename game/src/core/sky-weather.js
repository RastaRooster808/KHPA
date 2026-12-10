/* ============================== v2.7 SKY, WEATHER & ART ============================== */
// A sky dome painted with vertex colours (deeper blue overhead, the fog colour at the horizon, a warm glow round the sun at dawn and
// dusk), drifting clouds (more over Hilo, fast over Ka Lae), Hilo's afternoon showers, vog over Kīlauea, ripples on the sea, soft
// shadows under people, and the KHPA artwork: the Kingdom coat of arms on the KHPA Office, the Golden Shot labels at the bar, the
// KHPA seal and the island-chain map at every Hale Kula, and the seal on the Rasta Rooster booth. Built-in three.js materials only.
var ART = window.KHPA_ART || {}, SKY27 = { dome: null, clouds: [], rain: null, rainK: 0, key: '', t: 0, last: 0, init: false };
var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
var ZEN = { day: new THREE.Color(0x3d7fc9), dusk: new THREE.Color(0x3b4f8a), night: new THREE.Color(0x03081a) }, GLOW = new THREE.Color(0xffb46b), GREY = new THREE.Color(0x8d969e), VOG = new THREE.Color(0xb5afa4);
var _zen = new THREE.Color(), _sc = new THREE.Color(), _white = new THREE.Color(1, 0.97, 0.88);
(function skyDome() {
  var g = new THREE.SphereGeometry(1250, 24, 14), n = g.attributes.position.count | 0;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, depthTest: false }));
  m.renderOrder = -10; m.frustumCulled = false; scene.add(m); SKY27.dome = m;
})();
function paintDome(k, tw, rain) {
  var g = SKY27.dome.geometry, P = g.attributes.position, C = g.attributes.color, r = 1250, n = P.count | 0, glowK = 0.22 * k + 0.85 * tw;
  _zen.copy(ZEN.night).lerp(ZEN.day, k).lerp(ZEN.dusk, tw * 0.5).lerp(GREY, rain * 0.6);
  for (var i = 0; i < n; i++) {
    var x = P.getX(i) / r, y = P.getY(i) / r, z = P.getZ(i) / r, t = y > 0 ? Math.pow(y, 0.55) : 0;
    _sc.copy(scene.fog.color).lerp(_zen, t);
    var d = x * _sd.x + y * _sd.y + z * _sd.z; if (d > 0 && glowK > 0.01) _sc.lerp(tw > 0.2 ? GLOW : _white, Math.min(0.8, Math.pow(d, 6) * glowK * (1 - rain * 0.8) * (1 - t * 0.6)));
    C.setXYZ(i, _sc.r, _sc.g, _sc.b);
  }
  C.needsUpdate = true;
}
function cloudTex(seed) {
  var c = document.createElement('canvas'); c.width = 256; c.height = 128; var x = c.getContext('2d'); if (!x) return null;
  var rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (var i = 0; i < 16; i++) { var cx = 36 + rnd() * 184, e = 1 - Math.abs(cx - 128) / 150, cy = 70 - rnd() * 22 * e, rr = 16 + rnd() * 30 * e;
    var gr = x.createRadialGradient(cx, cy, 1, cx, cy, rr); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.55, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 128); }
  return new THREE.CanvasTexture(c);
}
(function clouds() {
  var tx = [cloudTex(11), cloudTex(57), cloudTex(203)], rnd = function (i, k) { var v = Math.sin(i * 91.7 + k * 13.3) * 43758.5; return v - Math.floor(v); };
  for (var i = 0; i < 18; i++) {
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx[i % 3], transparent: true, depthWrite: false, fog: false, opacity: 0 })), a = rnd(i, 1) * 6.283, d = 200 + rnd(i, 2) * 700, w = 220 + rnd(i, 3) * 220;
    s.scale.set(w, w * 0.42, 1); s.userData = { x: Math.cos(a) * d, z: Math.sin(a) * d, y: 230 + rnd(i, 4) * 130, base: 0.55 + rnd(i, 5) * 0.35, rank: rnd(i, 6) };
    s.visible = false; scene.add(s); SKY27.clouds.push(s);
  }
})();
(function rain() {
  var N = 900, pos = new Float32Array(N * 6), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  var ln = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc4d4e0, transparent: true, opacity: 0, depthWrite: false }));
  ln.frustumCulled = false; ln.visible = false; scene.add(ln);
  var seed = []; for (var i = 0; i < N; i++) seed.push([Math.random() * 70 - 35, Math.random() * 36, Math.random() * 70 - 35]);
  SKY27.rain = { ln: ln, g: g, pos: pos, seed: seed, N: N };
})();
var WX = { cover: { puna: 0.55, hilo: 1, honokaa: 0.8, volcano: 0.9, oahu: 0.5, kalae: 0.35, kona: 0.25 }, wind: { kalae: 10, honokaa: 5 } };
function rainNow(area, h, day) {   // Hilo: an afternoon shower most days and an early-morning one every other day; Hāmākua: a light one some afternoons
  var w = function (a, b) { return Math.min(smooth01(a, a + 0.3, h), 1 - smooth01(b - 0.3, b, h)); };
  if (area === 'hilo') return Math.max(day % 3 !== 2 ? w(14.5, 16.5) : 0, day % 2 ? w(4, 6) * 0.7 : 0);
  if (area === 'honokaa') return day % 2 ? 0 : w(15, 16.2) * 0.5;
  return 0;
}
function skyTick() {
  var now = performance.now(), dt = Math.min(0.1, (now - (SKY27.last || now)) / 1000); SKY27.last = now; SKY27.t += dt;
  var A = areaAt(px).id, k = dn.k, tw = dn.tw, cp = camera.position, day = save.day | 0;
  var want = Math.max(rainNow(A, save.tod, day), envRain()); SKY27.rainK += (want - SKY27.rainK) * Math.min(1, dt * 0.6); var rk = SKY27.rainK < 0.01 ? 0 : SKY27.rainK;
  // weather on the light and the fog (after applySky has set the clear-sky values)
  if (rk) { scene.fog.color.lerp(GREY, rk * 0.45); scene.background.copy(scene.fog.color); scene.fog.near *= 1 - rk * 0.4; scene.fog.far *= 1 - rk * 0.35; hemi.intensity *= 1 - rk * 0.2; sun.intensity *= 1 - rk * 0.5; }
  if (A === 'volcano') { var v = 0.35 * (0.4 + 0.6 * k); scene.fog.color.lerp(VOG, v); scene.background.copy(scene.fog.color); scene.fog.near *= 0.72; scene.fog.far *= 0.75; }   // vog: volcanic haze
  envApply(dt);   // v3.6 a mission's fog, storm and light, and the interior preset
  // the dome
  if (SKY27.dome) { SKY27.dome.position.copy(cp); var key = A + Math.round(visTod() * 40) + ':' + Math.round(rk * 20) + envKey(); if (key !== SKY27.key) { SKY27.key = key; paintDome(k, tw, rk); } }
  // clouds: drift with the wind, wrap round the camera, tinted by the time of day and the weather
  var cov = Math.max(WX.cover[A] || 0.5, rk), wind = (WX.wind[A] || 3) * dt, cr = 1 - 0.8 * (1 - k), cg = 1 - 0.77 * (1 - k) - 0.18 * tw, cb = 1 - 0.68 * (1 - k) - 0.3 * tw;
  SKY27.clouds.forEach(function (s) { var u = s.userData; u.x += wind;
    while (u.x - cp.x > 900) u.x -= 1800; while (u.x - cp.x < -900) u.x += 1800; while (u.z - cp.z > 900) u.z -= 1800; while (u.z - cp.z < -900) u.z += 1800;
    if (!SKY27.init) { u.x += cp.x; u.z += cp.z; }
    s.visible = u.rank < cov; if (!s.visible) return;
    s.position.set(u.x, cp.y * 0.3 + u.y, u.z); s.material.opacity = Math.min(0.95, u.base * (0.55 + 0.45 * k) + rk * 0.25);
    s.material.color.setRGB(cr - rk * 0.3, cg - rk * 0.28, cb - rk * 0.22);
  });
  SKY27.init = true;
  // rain streaks round the camera (none with reduced motion: the sky still turns grey)
  var R = SKY27.rain; if (R) { var on = rk > 0.02 && !reduceMotion && !heli.on; R.ln.visible = on; if (on) {
    var P = R.pos, fall = SKY27.t * 24, wx = (WX.wind[A] || 3) * 0.06; R.ln.material.opacity = 0.5 * rk; var n = Math.round(R.N * Math.min(1, rk));
    for (var i = 0; i < R.N; i++) { var sd = R.seed[i], o = i * 6; if (i >= n) { P[o + 1] = P[o + 4] = -9999; continue; } var y = ((sd[1] - fall) % 36 + 36) % 36;
      P[o] = cp.x + sd[0]; P[o + 1] = cp.y - 14 + y; P[o + 2] = cp.z + sd[2]; P[o + 3] = P[o] + wx; P[o + 4] = P[o + 1] - 1.2; P[o + 5] = P[o + 2]; }
    R.g.attributes.position.needsUpdate = true; } }
  // the sea moves
  if (RIPPLE) { RIPPLE.offset.x = (SKY27.t * 0.006) % 1; RIPPLE.offset.y = (SKY27.t * 0.0035) % 1; }
  blobTick(dt);
}
var _applySky27 = applySky; applySky = function () { _applySky27(); skyTick(); };
dn.stars.renderOrder = -5; dn.sunS.renderOrder = -4; dn.moonS.renderOrder = -4;   // stars, sun and moon sit behind the clouds
// ripples on the sea: a soft canvas texture as both colour and bump, drifting slowly
var RIPPLE = (function () {
  var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'); if (!x) return null;
  x.fillStyle = '#e3ecf1'; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 1.5;
  for (var i = 0; i < 28; i++) { var y0 = (i * 37) % 128 + Math.sin(i) * 3, x0 = (i * 53) % 128, L = 16 + (i * 7) % 26; x.beginPath(); for (var t = 0; t <= L; t += 2) { var xx = (x0 + t) % 128, yy = y0 + Math.sin(t * 0.33 + i) * 2; if (t === 0 || xx < 2) x.moveTo(xx, yy); else x.lineTo(xx, yy); } x.stroke(); }
  var tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(110, 110); return tx;
})();
if (RIPPLE) OCEAN.forEach(function (o) { o.material.map = RIPPLE; o.material.bumpMap = RIPPLE; o.material.bumpScale = 0.35; o.material.needsUpdate = true; });
// soft round shadows under Iziah, Rooster and the people
var blobTex = (function () { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'); if (!x) return null; var g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.6, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
var blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function blobMesh(s) { var m = new THREE.Mesh(blobGeo, blobMat); m.scale.set(s, 1, s); m.renderOrder = 1; scene.add(m); return m; }
var BLOB = { me: blobMesh(1.3), roo: blobMesh(0.8), ids: Object.keys(npcs), inst: null, t: 0, dummy: new THREE.Object3D() };
BLOB.inst = new THREE.InstancedMesh(blobGeo, blobMat, Math.max(1, BLOB.ids.length)); BLOB.inst.frustumCulled = false; BLOB.inst.renderOrder = 1; scene.add(BLOB.inst);
function blobTick(dt) {
  blobMat.opacity = 0.5 + 0.5 * dn.k;
  var gy = groundY(px, pz), h = Math.max(0, player.position.y - gy), s = 1.3 * clamp(1 - h * 0.12, 0.45, 1);
  BLOB.me.visible = player.visible; BLOB.me.position.set(px, gy + 0.06, pz); BLOB.me.scale.set(s, 1, s);
  if (rooster && rooster.g) { BLOB.roo.visible = rooster.g.visible; var rg = groundY(rooster.g.position.x, rooster.g.position.z); BLOB.roo.position.set(rooster.g.position.x, rg + 0.06, rooster.g.position.z); }
  BLOB.t -= dt; if (BLOB.t > 0) return; BLOB.t = 0.5; var D = BLOB.dummy;
  BLOB.ids.forEach(function (id, i) { var n = npcs[id], on = n && n.g && n.g.visible !== false && dist(px, pz, n.x, n.z) < 160;
    D.position.set(n ? n.x : 0, n ? groundY(n.x, n.z) + 0.06 : -999, n ? n.z : 0); D.scale.set(on ? 1.15 : 0.001, 1, on ? 1.15 : 0.001); D.updateMatrix(); BLOB.inst.setMatrixAt(i, D.matrix); });
  BLOB.inst.instanceMatrix.needsUpdate = true;
}
// the KHPA artwork on buildings
var artTexCache = {}, artPlaced = [], mapBoards = [];
function artTex(key) { var A = ART[key]; if (!A || !A.uri) return null; if (!artTexCache[key]) artTexCache[key] = new THREE.TextureLoader().load(A.uri); return artTexCache[key]; }
function artPanel(key, w, alpha) { var A = ART[key], t = artTex(key); if (!t) return null; var m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * A.h / A.w), new THREE.MeshBasicMaterial({ map: t, transparent: !!alpha, alphaTest: alpha ? 0.04 : 0 })); m.userData.art = key; return m; }
function artOn(p, key, w, lx, ly, lz, alpha, extra) {   // in the building's own frame (the same frame building() uses)
  var m = artPanel(key, w, alpha); if (!m) return null; var g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z) - 0.4, p.z); g.rotation.y = p.face;
  m.position.set(lx, ly, lz); g.add(m); if (extra) extra(g, m); scene.add(g); freezeG(g); artPlaced.push(key); return m;
}
(function placeArt() {
  if (PLACES.hiloOffice) artOn(PLACES.hiloOffice, 'arms', 2.6, 0, 6.15, 4.57, true);   // the Kingdom coat of arms over the KHPA Office door
  if (PLACES.goldenBar) { artOn(PLACES.goldenBar, 'golden', 1.25, -1.9, 2.3, 4.08, false); artOn(PLACES.goldenBar, 'golden2', 1.25, 1.9, 2.3, 4.08, false); }   // Golden Shot labels by the bar door
  KH6.forEach(function (K) {   // the KHPA seal over each Hale Kula door, and the island-chain map on a board by the door
    if (!K.school) return; artOn(K.school, 'logo', 1.15, 0, 3.45, 4.07, true);
    artOn(K.school, 'map', 2.6, 4.6, 2.2, 6.05, false, function (g) {
      var back = box(2.75, 1.75, 0.08, 0x14233a); back.position.set(4.6, 2.2, 6.0); g.add(back);
      [-1.4, 1.4].forEach(function (o) { var post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3, 6), mat(0x6b4a2b)); post.position.set(4.6 + o, 1.5, 5.98); g.add(post); });
    });
    var q = at(K.school, -4.6, 7.2); mapBoards.push({ K: K, x: q.x, z: q.z });   // (a group's +x is at()'s −r)
  });
})();
if (typeof marketBuild === 'function') { var _marketBuild27 = marketBuild; marketBuild = function () { var was = MK.built; _marketBuild27(); if (was) return;
  ((V5.market && V5.market.stalls) || []).forEach(function (S) { if (!S.booth || !S._at) return; artOn({ x: S._at.x, z: S._at.z, face: MK.place.face + (S.off[0] < 0 ? Math.PI / 2 : -Math.PI / 2) }, 'logo', 0.8, 0, 0.85, 0.82, true); });   // the KHPA seal on the Rasta Rooster booth table
}; }
(function titleSeal() { var ts = $('t-seal'); if (ts && ART.logo) { ts.src = ART.logo.uri; ts.alt = ART.logo.alt; ts.hidden = false; } })();
function v27Consider(A, consider) { mapBoards.forEach(function (b) { if (b.K.C.area === A.id && dist(px, pz, b.x, b.z) < 6) consider('paeaina', b, b.x, b.z, 3.5, 0.3, 'Hold F to read the island-chain map'); }); }
function v27Act(t) { if (t.type === 'paeaina') { openNote('paeaina'); return true; } return false; }

