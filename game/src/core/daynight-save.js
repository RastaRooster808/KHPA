/* ============================== v1.7 DAY AND NIGHT ============================== */
// A game clock (save.tod, hours 0-24). Daylight hours pass in DN.dayHour real seconds and night hours in DN.nightHour, so a whole
// day is about 16 minutes. Night changes the world: windows and lamps glow, stars come out, the lava glows brighter, coconut
// rhinoceros beetles get busier (the adults are nocturnal), feral pigs come out to root up seedlings, the hula groups go home,
// and the surf break, the zipline and the helicopter close until sunrise. Rest from the Bag to skip ahead. Rooster crows at dawn.
var DN = (STORY && STORY.daynight) || { dayHour: 50, nightHour: 25, start: 7.5, sunrise: 6, sunset: 18.75, lines: {} };
var NL = DN.lines || {};
var dn = { k: 1, tw: 0, lamps: [], restTo: null };
function smooth01(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function dayK(h) { return Math.min(smooth01(DN.sunrise - 0.6, DN.sunrise + 0.6, h), 1 - smooth01(DN.sunset - 0.6, DN.sunset + 0.6, h)); }
function twilight(h) { return clamp(Math.max(0, 1 - Math.abs(h - DN.sunrise) / 0.9) + Math.max(0, 1 - Math.abs(h - DN.sunset) / 0.9), 0, 1); }
function isNight() { return dayK(save.tod) < 0.3; }
function clockText(h) { var hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10, ap = hh < 12 ? 'AM' : 'PM', h12 = hh % 12 || 12; return h12 + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap; }
function crossed(h0, h1, at) { return h0 <= h1 ? (h0 < at && h1 >= at) : (h0 < at || h1 >= at); }   // h1 may have wrapped past midnight
function tickClock(dt) {
  var h0 = save.tod, rate = 1 / (dayK(h0) > 0.5 ? DN.dayHour : DN.nightHour);
  save.tod = (h0 + dt * rate) % 24;
  if (crossed(h0, save.tod, DN.sunrise)) onSunrise();
  if (crossed(h0, save.tod, DN.sunset)) onSunset();
}
function onSunrise() {   // Rooster crows; the pigs head back into the forest
  rooster.crow = 1.6; toast('🐓 Sunrise · ' + clockText(save.tod)); roosterSay({ i: RTK.sun && RTK.sun.dawn.i, p: NL.dawn }); hogs.forEach(function (h) { h.shooed = false; if (h.st !== 'off') hogFlee(h); });
}
function onSunset() { toast('Night falls · ' + clockText(save.tod)); roosterSay({ i: RTK.sun && RTK.sun.dusk.i, p: NL.dusk }); hogs.forEach(function (h) { h.shooed = false; }); hogPaid = 0; frogPaid = 0; said.hogRoot = false; }
function restUntil(h) {
  closeOverlay('bag'); dn.restTo = h;
  playShots([{ fade: 'out', wait: 0.9 }, { title: h < 12 ? 'Morning' : 'Evening', sub: h < 12 ? 'Rooster crows at sunrise' : 'The sun goes down over the island', wait: 1.8, do: 'restClock' }, { fade: 'in', wait: 0.9 }], null, null, 'rest');
}
function restClock() { if (dn.restTo == null) return; var h0 = save.tod; save.tod = dn.restTo; dn.restTo = null; if (crossed(h0, save.tod, DN.sunrise)) onSunrise(); else if (crossed(h0, save.tod, DN.sunset)) onSunset(); persist(); }
// Sky, fog, lights, stars, the sun and the moon
var SKY = { day: new THREE.Color(0xa9d6ee), dusk: new THREE.Color(0xf2a066), night: new THREE.Color(0x0b1530) }, _sky = new THREE.Color(), _sd = new THREE.Vector3();
function glowTex(r, g, b) {
  var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), rg = x.createRadialGradient(32, 32, 1, 32, 32, 31);
  rg.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',1)'); rg.addColorStop(0.45, 'rgba(' + r + ',' + g + ',' + b + ',.85)'); rg.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)'); x.fillStyle = rg; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
dn.stars = (function () {
  var n = 700, pos = new Float32Array(n * 3), r = 1100;
  for (var i = 0; i < n; i++) { var v = 0.06 + Math.random() * 0.94, th = Math.random() * 6.283, hr = Math.sqrt(1 - v * v); pos[i * 3] = Math.cos(th) * hr * r; pos[i * 3 + 1] = v * r; pos[i * 3 + 2] = Math.sin(th) * hr * r; }
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  var pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  pts.frustumCulled = false; scene.add(pts); return pts;
})();
dn.sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 236, 170), transparent: true, depthWrite: false, fog: false })); dn.sunS.scale.set(90, 90, 1); scene.add(dn.sunS);
dn.moonS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(232, 238, 255), transparent: true, depthWrite: false, fog: false })); dn.moonS.scale.set(48, 48, 1); scene.add(dn.moonS);
function applySky() {
  var h = visTod(), k = dayK(h), tw = twilight(h); dn.k = k; dn.tw = tw;   // v3.6: the visual hour (a mission can ease it to dawn, dusk or night)
  _sky.copy(SKY.night).lerp(SKY.day, k).lerp(SKY.dusk, tw * 0.55);
  scene.background.copy(_sky); scene.fog.color.copy(_sky); scene.fog.near = 120 + 40 * k; scene.fog.far = 430 + 190 * k;
  hemi.intensity = 0.28 + 0.62 * k; hemi.color.setRGB(0.55 + 0.45 * k, 0.62 + 0.38 * k, 0.88 + 0.12 * k); hemi.groundColor.setRGB(0.1 + 0.19 * k, 0.15 + 0.27 * k, 0.12 + 0.11 * k);
  var a = clamp((h - DN.sunrise) / (DN.sunset - DN.sunrise), 0, 1) * Math.PI, sx = Math.cos(a), sy = Math.max(0.12, Math.sin(a));   // the sun crosses the sky from sunrise to sunset
  sun.position.set(sx * 300, sy * 320, 90); sun.color.setRGB(1 - 0.38 * (1 - k), 0.88 - 0.18 * (1 - k) - 0.1 * tw, 0.74 + 0.26 * (1 - k) - 0.2 * tw); sun.intensity = 0.16 + 0.54 * k;   // at night the same light is a dim blue moon
  WIN_MAT.emissive.setRGB(1, 0.72, 0.38).multiplyScalar(0.9 * (1 - k));
  var cp = camera.position; dn.stars.position.copy(cp); dn.stars.material.opacity = Math.pow(1 - k, 1.5) * 0.9;
  _sd.set(sx, sy, 0.28).normalize(); dn.sunS.visible = k > 0.03; dn.sunS.position.set(cp.x + _sd.x * 1000, cp.y + _sd.y * 1000, cp.z + _sd.z * 1000); dn.sunS.material.opacity = k;
  dn.moonS.visible = k < 0.6; dn.moonS.position.set(cp.x - 520, cp.y + 760, cp.z - 380); dn.moonS.material.opacity = 1 - k;
  dn.lamps.forEach(function (L) { L.bulb.material.color.setRGB(0.55 + 0.45 * (1 - k), 0.52 + 0.33 * (1 - k), 0.45 + 0.1 * (1 - k)); L.glow.material.opacity = 0.85 * (1 - k); L.glow.visible = k < 0.8; });
}
// Street lamps near the places people gather
var lampTex = null, lampPole = null;
function addLamp(x, z) { lamp(x, z); }
function lampKerb(x, z) {   // the nearest spot just off the road (the side the lamp was already on), or null
  var best = null;
  roadLines.forEach(function (L) { if (Math.abs(L[0][0] - x) > 1200) return;
    for (var i = 1; i < L.length; i++) { var ax = L[i - 1][0], az = L[i - 1][1], dx = L[i][0] - ax, dz = L[i][1] - az, ll = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / ll)), cx = ax + dx * t, cz = az + dz * t, d = Math.hypot(x - cx, z - cz);
      if (!best || d < best.d) best = { d: d, cx: cx, cz: cz, w: L.w || 6, nx: -dz, nz: dx }; } });
  if (!best) return null; var ux = x - best.cx, uz = z - best.cz, ul = Math.hypot(ux, uz);
  if (ul < 0.05) { ul = Math.hypot(best.nx, best.nz) || 1; ux = best.nx; uz = best.nz; }
  for (var k = 0; k < 2; k++) { var sg = k ? -1 : 1, o = best.w / 2 + 0.9, qx = best.cx + sg * ux / ul * o, qz = best.cz + sg * uz / ul * o; if (!onRoad(qx, qz, 0.4) && walkable(qx, qz)) return { x: qx, z: qz }; }
  return null;
}
function lamp(x, z) {
  if (!lampTex) { lampTex = glowTex(255, 214, 140); lampPole = mat(0x2b2b30); } var tex = lampTex, pole = lampPole;
    if (onRoad(x, z, 0.4)) { var q = lampKerb(x, z); if (!q) return; x = q.x; z = q.z; }   // v5.1: a lamp that lands on the pavement moves to the roadside
    if (!walkable(x, z)) return; var gy = groundY(x, z), g = new THREE.Group();
    var p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.6, 6), pole); p.position.y = 2.3; g.add(p);
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: 0x8a8577 })); bulb.position.y = 4.7; g.add(bulb);
    var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); glow.scale.set(4.5, 4.5, 1); glow.position.y = 4.7; g.add(glow);
    g.position.set(x, gy, z); scene.add(g); colliders.push({ x: x, z: z, face: 0, hw: 0.25, hd: 0.25, r: 0.5 }); dn.lamps.push({ bulb: bulb, glow: glow });
}
(function lamps() {
  [['hub', [[-10, 12], [10, 12], [-14, -8], [14, -8]]], ['hiloArrive', [[-8, 6], [8, 6], [-22, 14]]], ['goldenBar', [[-9, 9], [9, 9]]], ['honArrive', [[-8, 4], [8, 4], [-30, 8]]], ['volArrive', [[-6, 4], [6, 4]]], ['kauhale', [[-24, 6], [24, 6]]]].forEach(function (L) {
    var P = PLACES[L[0]]; if (!P) return; L[1].forEach(function (o) { var q = at(P, o[0], o[1]); lamp(q.x, q.z); });
  });
})();

/* ---- Feral pigs at night ---- */
// They wander near Iziah's area after dark. In Puna they head for planted seedlings and root them up (the seedling loses growth).
// Hold F (or Act) near one to shoo it away: +HOG.shooKC KC (up to HOG.maxPaid times a night). They leave at sunrise.
var HOG = (STORY && STORY.hogs) || { count: { puna: 3, honokaa: 2, hilo: 2 }, speed: 2.4, rootSecs: 8, setback: 0.5, shooKC: 2, maxPaid: 10 };
var hogs = [], hogPaid = 0;
function makeHog(area) {
  var g = new THREE.Group(), hide = mat(0x2b221c), snoutM = mat(0x7a5a4a), tuskM = mat(0xf2ead8);
  var body = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), hide); body.scale.set(0.55, 0.5, 0.95); body.position.y = 0.85; g.add(body);
  var head = new THREE.Group(); head.position.set(0, 0.9, 0.9); g.add(head);
  var hd = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), hide); hd.scale.set(1, 0.95, 1.2); head.add(hd);
  var sn = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.28, 10), snoutM); sn.rotation.x = Math.PI / 2; sn.position.set(0, -0.06, 0.42); head.add(sn);
  [-1, 1].forEach(function (sd) {
    var ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 5), hide); ear.position.set(sd * 0.2, 0.3, 0.05); ear.rotation.z = -sd * 0.4; head.add(ear);
    var tk = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 5), tuskM); tk.position.set(sd * 0.12, -0.08, 0.5); tk.rotation.x = -0.6; head.add(tk);
  });
  var legs = [[0.28, 0.5], [-0.28, 0.5], [0.28, -0.55], [-0.28, -0.55]].map(function (q) { var pv = new THREE.Group(); pv.position.set(q[0], 0.62, q[1]); var lg = box(0.14, 0.6, 0.14, 0x231b16); lg.position.y = -0.3; pv.add(lg); g.add(pv); return pv; });
  var tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.3, 5), hide); tail.position.set(0, 0.95, -0.95); tail.rotation.x = -0.8; g.add(tail);
  g.scale.set(1.5, 1.5, 1.5); g.visible = false; scene.add(g);
  return { g: g, head: head, legs: legs, area: area, st: 'off', x: 0, z: 0, face: 0, t: 0, tgt: null, plot: null, wait: 0, walk: 0, shooed: false };
}
Object.keys(HOG.count).forEach(function (a) { for (var i = 0; i < HOG.count[a]; i++) hogs.push(makeHog(a)); });
function hogSpot(h, rMin, rMax) {
  var A = AREAS[h.area];
  for (var i = 0; i < 40; i++) {
    var a = Math.random() * 6.283, r = rMin + Math.random() * (rMax - rMin), x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
    if (areaAt(x) === A && Math.abs(x - A.ox) < A.half - 20 && Math.abs(z) < A.half - 20 && walkable(x, z) && groundY(x, z) > 2.5 && !(h.area === 'puna' && punaLava(x - A.ox, z))) return { x: x, z: z };
  }
  return null;
}
function hogSpawn(h) { var q = hogSpot(h, 45, 110); if (!q) return; h.x = q.x; h.z = q.z; h.st = 'roam'; h.t = 0; h.tgt = null; h.wait = Math.random() * 2; h.g.visible = true; }
function hogHide(h) { if (h.plot) { h.plot.hog = null; h.plot = null; } h.st = 'off'; h.g.visible = false; }
function hogFlee(h) {
  if (h.plot) { h.plot.hog = null; h.plot = null; }
  var dx = h.x - px, dz = h.z - pz, d = Math.hypot(dx, dz) || 1; h.st = 'flee'; h.t = 0; h.tgt = { x: h.x + dx / d * 40, z: h.z + dz / d * 40 };
}
function shooHog(h) {
  if (h.st === 'off' || h.st === 'flee') return;
  var rooting = h.st === 'root'; hogFlee(h); h.shooed = true;
  var bits = []; if (hogPaid < HOG.maxPaid) { hogPaid++; save.coins += HOG.shooKC; bits.push('+' + HOG.shooKC + ' KC'); }
  toast((rooting ? 'Seedling saved! ' : '') + 'The pig ran off' + (bits.length ? ' · ' + bits.join(' ') : ''));
  if (!save.notes.pig) pendingNote = 'pig'; else if (!said.hogShoo) { said.hogShoo = true; roosterSay(NL.hogShoo); }
  persist(); refreshHUD();
}
function moveHog(h, t, sp, dt, free) {
  var dx = t.x - h.x, dz = t.z - h.z, d = Math.hypot(dx, dz); if (d < 0.6) return true;
  var st = Math.min(d, sp * dt), nx = h.x + dx / d * st, nz = h.z + dz / d * st;
  if (!free && !walkable(nx, nz)) { h.tgt = null; return true; }
  h.x = nx; h.z = nz; h.face = angLerp(h.face, Math.atan2(dx, dz), Math.min(1, dt * 6)); h.walk += st * 3.2; return false;
}
function hogUpdate(dt, tt) {
  var night = isNight(), A = areaAt(px);
  hogs.forEach(function (h) {
    if (h.st === 'off') { if (night && !h.shooed && h.area === A.id && !crb.on) hogSpawn(h); return; }
    if (h.area !== A.id) { hogHide(h); return; }
    if (!night && h.st !== 'flee') hogFlee(h);
    h.t += dt; var moving = false;
    if (h.st === 'roam') {
      if (h.area === 'kalae' && h.t > 3) { var kp = kalHogTarget(h); if (kp) { h.st = 'toPlot'; h.plot = kp; kp.hog = h; h.t = 0; } }   // v2.5: Ka Lae pigs go for the kī (not once the stone wall is done)
      if (h.area === 'puna' && h.t > 3 && !hasTool('fence')) {   // look for planted seedlings to root up (not behind a pig fence)
        var best = null, bd = 70; plots.forEach(function (p) { if (p.planted && p.growth > 0.05 && !p.hog) { var d = dist(h.x, h.z, p.x, p.z); if (d < bd) { bd = d; best = p; } } });
        if (best) { h.st = 'toPlot'; h.plot = best; best.hog = h; h.t = 0; }
      }
      if (h.st === 'roam') {
        if (!h.tgt) { h.wait -= dt; if (h.wait <= 0) { var a = Math.random() * 6.283; h.tgt = { x: h.x + Math.cos(a) * 14, z: h.z + Math.sin(a) * 14 }; h.wait = 1 + Math.random() * 3; } }
        else if (moveHog(h, h.tgt, HOG.speed, dt)) h.tgt = null; else moving = true;
      }
    } else if (h.st === 'toPlot') {
      var P = h.plot;
      if (!P || !P.planted) { if (P) P.hog = null; h.plot = null; h.st = 'roam'; h.tgt = null; return; }
      moving = !moveHog(h, { x: P.x + 1.4, z: P.z }, HOG.speed * 1.15, dt, true);
      if (!moving) { h.st = 'root'; h.t = 0; if (!said.hogRoot) { said.hogRoot = true; roosterSay(NL.hogRoot); } toast('A pig is rooting up your seedlings!'); }
    } else if (h.st === 'root') {
      if (h.t > HOG.rootSecs && h.plot && h.plot.ki) { kiRooted(h.plot); h.plot = null; h.st = 'roam'; h.t = 0; h.tgt = null; }   // v2.5
      else if (h.t > HOG.rootSecs) { var p = h.plot; p.growth = Math.max(0, p.growth - HOG.setback); p.hog = null; h.plot = null; h.st = 'roam'; h.t = 0; h.tgt = null; toast('A pig rooted up a seedling. It will regrow, but shoo them sooner.'); refreshHUD(); }
    } else if (h.st === 'flee') {
      moving = true; moveHog(h, h.tgt, 7.5, dt, true); if (h.t > 3.5) { hogHide(h); return; }
    }
    var gy = groundY(h.x, h.z), sw = moving ? Math.sin(h.walk) * 0.55 : 0;
    h.g.position.set(h.x, gy + (moving ? Math.abs(Math.sin(h.walk)) * 0.05 : 0), h.z); h.g.rotation.y = h.face;
    h.legs[0].rotation.x = sw; h.legs[3].rotation.x = sw; h.legs[1].rotation.x = -sw; h.legs[2].rotation.x = -sw;
    h.head.rotation.x = h.st === 'root' ? 0.55 + Math.sin(tt * 9) * 0.15 : moving ? 0.1 : 0.25 + Math.sin(tt * 1.3) * 0.1;
  });
}
function kauhaleTick(dt) { var p = PLACES.kauhale; if (!kauhaleG.residents.length || !p || dist(px, pz, p.x, p.z) > 150) return; kauhaleG.residents.forEach(function (r) { r.update(dt, { speed: 0, act: farm3.workT > 0 }); }); }   // they kneel to plant and harvest

/* ============================== STATE + SAVE ============================== */
var save = { coins: 0, removed: [], planted: [], read: [], trust: 5, meleDone: false, q: { q1: false, q2: false, q3: false }, finished: false,
             rr: [], kumuMet: false, ipuLearned: false, wp: null, area: 'puna', bag: {}, sights: {}, notes: {}, crb: { won: {}, best: {}, pileBagged: false, bagged: false, last: 'normal' }, v: 2,
             lumber: 0, wardrobe: { owned: ['classic'], wearing: 'classic', mix: { head: null, legs: null } }, mason: { met: false, felled: [] }, hula: { met: false, built: false, opened: false }, lei: { got: false, offered: false },
             surf: { cleared: {}, best: {}, paid: {}, diff: 'normal', board: false }, rooster: { auto: true, areas: {}, style: 'island', told: {}, q: {}, kcm: 0 },
             coop: { cleared: {}, best: {}, paid: {}, diff: 'normal', rainbow: 0, items: {}, bring: '', gift: false },
             zip: { met: false, rides: 0, best: 0, photo: '', rooster: false, paid3: false },
             heli: { best: {}, cleared: {}, paid: {}, palace: false, palaceSeen: false },
             obs: { visited: false, islands: {}, allPaid: false },
             mana: 0, dances: {}, danceAll: false, shaka: {},
             erupt: { on: false, seen: false, run: 'none' }, kauhale: { met: false, built: 0, done: false }, trustFull: false, khpaId: false, silver: 0, silverGot: false,
             coqui: { cleared: {}, best: {}, paid: {}, diff: 'normal', caught: 0, world: 0 }, sounds: true,
             kins: { met: false, stars: {}, best: {}, paid: {}, diff: 'keiki', ribbon: false },   // v2.3 Kins Lei gymnastics
             manaPeak: 0,
             ch4: { open: false, arrived: false, met: false, ki: {}, mower: false, bag: 0, made: 0, stage: 0, villages: {}, done: false, gas: 0 },   // v2.3 Chapter 4 · Hoʻoulu   // v2.3: the highest mana reached (the hula keeps spreading even after you spend mana)
             young: [], finds: {}, stewTier: 0, stewHeard: {},
             v25: { jobs: {}, mulch: 0, tanks: 0, greens: 0, machine: {}, school: false, trades: {}, give: { mulch: 0, tanks: 0 }, wall: { built: {}, stones: 0, posts: 0 }, aqua: { parts: {} }, rooted: {}, kiaweCut: {}, pileT: {} },   // v2.5 Mālama
             moa: { pick: 'rooster', owned: { rooster: true }, lvl: {}, xp: {}, beat: {}, badge: false, wins: 0, losses: 0, crewDay: -1, items: {}, silverDay: -1 }, reef: { stars: {}, best: {}, diff: 'keiki', species: {}, paid: {} },
             biz: { cert: false, name: '', day: 0, jobs: 0, earned: 0, taxes: 0, tickets: 0, warned: false, sales: 0, pick: 0, taxDay: -1, taxToday: 0, aloha: 0, back: 0 }, merch: {}, day: 0, music: true,
             v26: { c: {}, done: false },   // v2.6 Nā Kauhale
             v29: { open: false, built: false, fund: 0, rides: 0, p: {}, paid: {}, at: {} },   // v2.9 Chapter 6
             ai: { v: 70, hint: 0, day: -1, picked: [], lowDay: -1, eaten: 0, niu: 0, fruit: {} }, v30: { h: {}, n: {}, learned: {}, cr: null, rb: 0, rbDbl: 0 }, duke: { met: false, mode: 'wait', shoo: {}, away: {}, pen: 0, caught: 0, fed: 0, hinted: false }, v31: { art: [], gsb: 0 }, kona: { visited: false, told: false, best: {}, cleared: {}, plays: {}, medals: {}, fishDay: -1, fishKept: 0 }, mf: { wins: 0, losses: 0, best: 0, lvl: 2, first: {}, arena: 'island' }, v41: { drum: { plays: 0, best: 0, day: -1, sundays: 0, heard: -1, cheer: false }, lm: { cps: { coop: 1, rivals: 1 }, best: { coop: 0, rivals: 0 }, hi: { coop: 0, rivals: 0 }, paid: {}, plays: 0, eggs: 0 }, lmSeen: false, lmHint: false }, v45: { beds: [], carry: { mulch: 0, soil: 0, slips: 0 }, made: 0, harvests: 0, busted: 0, hint: false }, v48: { cam: '', zones: {} }, v51: { ride: false, rideTrust: 0, pledge: false, met: {}, waved: {}, passed: false, passDay: -1, tests: 0, lift: { runs: 0, best: 0, groups: 0, people: 0, pledge: false } }, v52: { truck: false, idSilver: 0, opCredit: null, helpers: [], talked: {}, pickDay: -1, picks: 0, rides: 0, drives: 0, given: 0, park: null }, v44: { akf: { stage: 1, best: 0, hi: 0, plays: 0, freed: 0, wins: 0, paid: {}, diff: 'normal' }, akfSeen: false, akfHint: false, met: false }, v40: { met: false, bag: 0, bagNets: 0, cleaned: {}, picked: {}, loads: 0, nets: 0, sorted: {}, sortedTotal: 0, rounds: 0, best: 0, ran: {}, out: {}, used: {}, kg: 0, done: false, doneSeen: false, news: false, tipped: 0 }, v36: { missions: {}, film: true, glow: true, news39: false }, v35: { rings: {}, beats: true }, v34: { welcomed: false, seeAg: false, agMet: false, stamps: [], been: {}, warned: {}, photo: null, tip: 0, hi: 0, visits: 0 },   // v3.1, v3.2, v3.4   // v3.0 ʻAi and the homestead operations
             svc: { seen: false, op: false, veh: false, ves: false, moaReg: false, wallet: false, exDay: -1, exN: 0, days: {} },   // v2.8 KHPA Office services _t: 0,
             lore: { found: {}, uncovered: {}, hints: 0 }, voices: false, voicesV59: true, fb: { secs: 0, next: 1800, done: false, never: false, asked: 0 },   // v2.2 quick feedback   // v2.2 story stones; read-aloud voices
             crew: { nick: '', color: '#1ec8e8', badges: {}, codes: {}, reports: 0, lastReport: '', rankSeen: 0, tee: false },   // v2.1 Crew HQ (on this device only)
             village: { harborSeen: -1, planted: false, crops: [], fund: 0, kingdom: 0, sales: 0, harvests: 0, built: {}, given: 0, starts: {}, boost: 0, olenaOn: false, olena: 0, shotsBought: 0, trades: 0 }, tools: {}, tod: (STORY && STORY.daynight && STORY.daynight.start) || 7.5,
             story: { step: 0, seen: {}, hilo: false, chapterDone: false, volcano: false, ch2Done: false, kupunaAsk: false } };
var SAVE_DEFAULTS = JSON.parse(JSON.stringify(save));   // v2.1: a new game, so a save code only carries what changed
var bootT = 0;   // v2.5: when the save this game started from was made (0 = a new game); the cloud save compares against it
try {
  var s0 = takeHandoff() || JSON.parse(localStorage.getItem('khpa_puna_save') || 'null');   // v2.5: a save handed across a reload comes first
  if (s0) {
    save._t = bootT = typeof s0._t === 'number' ? s0._t : 0;   // v2.5: when this game was last saved (for the cloud save)
    ['coins', 'trust'].forEach(function (k) { if (typeof s0[k] === 'number') save[k] = s0[k]; });
    ['removed', 'planted', 'read', 'rr'].forEach(function (k) { if (Array.isArray(s0[k])) save[k] = s0[k]; });
    save.meleDone = !!s0.meleDone; save.finished = !!s0.finished; save.kumuMet = !!s0.kumuMet; save.ipuLearned = !!s0.ipuLearned; save.wp = s0.wp && typeof s0.wp.x === 'number' ? s0.wp : null; if (s0.q) save.q = s0.q;
    if (s0.area === 'hilo') save.area = 'hilo';
    if (s0.story) { save.story.step = s0.story.step | 0; save.story.seen = s0.story.seen || {}; save.story.hilo = !!s0.story.hilo; save.story.chapterDone = !!s0.story.chapterDone; save.story.volcano = !!s0.story.volcano; save.story.ch2Done = !!s0.story.ch2Done; save.story.kupunaAsk = !!s0.story.kupunaAsk; save.story.ch3Done = !!s0.story.ch3Done; }
    if (typeof s0.lumber === 'number') save.lumber = s0.lumber;
    ['wardrobe', 'mason', 'hula', 'surf', 'rooster', 'lei', 'coop', 'zip', 'heli', 'obs', 'erupt', 'kauhale', 'village', 'coqui', 'crew', 'lore', 'fb', 'kins', 'ch4', 'v25', 'moa', 'reef', 'biz', 'v26', 'svc', 'v29', 'ai', 'v30', 'duke', 'v31', 'kona', 'mf', 'v34', 'v35', 'v36', 'v40', 'v41', 'v44', 'v45', 'v48', 'v51', 'v52'].forEach(function (k) { if (s0[k] && typeof s0[k] === 'object') Object.keys(save[k]).forEach(function (f) { if (s0[k][f] !== undefined) save[k][f] = s0[k][f]; }); });
    if (!Array.isArray(save.wardrobe.owned) || save.wardrobe.owned.indexOf('classic') < 0) save.wardrobe.owned = ['classic'].concat(Array.isArray(save.wardrobe.owned) ? save.wardrobe.owned : []);
    if (!Array.isArray(save.mason.felled)) save.mason.felled = [];
    if (s0.area === 'volcano') save.area = 'volcano';
    if (s0.area === 'kalae') save.area = 'kalae';   // v2.3
    if (s0.area === 'kona') save.area = 'kona';   // v3.1
    if (s0.area === 'office') save.area = 'office';   // v3.4: inside the KHPA Office
    if (s0.area === 'zerowaste') save.area = 'zerowaste';   // v4.0: inside the Zero-Waste Center
    if (!s0.v && save.story.step >= 4) save.story.step += 1;   // v0.6 saves: make room for the JAH Run step
    if (s0.bag && typeof s0.bag === 'object') save.bag = s0.bag;
    if (s0.sights && typeof s0.sights === 'object') save.sights = s0.sights;
    if (s0.area === 'honokaa') save.area = 'honokaa';
    if (s0.notes && typeof s0.notes === 'object') save.notes = s0.notes;
    if (typeof s0.mana === 'number') save.mana = Math.max(0, Math.min(s0.mana, (STORY && STORY.mana && STORY.mana.max) || 20));   // v1.6
    save.manaPeak = Math.max(save.mana, typeof s0.manaPeak === 'number' ? Math.min(s0.manaPeak, (STORY && STORY.mana && STORY.mana.max) || 20) : 0);   // v2.3
    if (s0.dances && typeof s0.dances === 'object') save.dances = s0.dances; save.danceAll = !!s0.danceAll;
    if (s0.shaka && typeof s0.shaka === 'object') save.shaka = s0.shaka;
    if (s0.tools && typeof s0.tools === 'object') save.tools = s0.tools;
    if (s0.sounds === false) save.sounds = false;
    if (s0.music === false) save.music = false; save.day = Math.max(0, s0.day | 0); if (s0.merch && typeof s0.merch === 'object') save.merch = s0.merch;   // v2.5
    if (Array.isArray(s0.young)) save.young = s0.young; if (s0.finds && typeof s0.finds === 'object') save.finds = s0.finds;   // v2.0
    save.stewTier = s0.stewTier | 0; if (s0.stewHeard && typeof s0.stewHeard === 'object') save.stewHeard = s0.stewHeard;
    save.trustFull = !!s0.trustFull;
    if (save.erupt && save.erupt.run === 'active') save.erupt.run = 'missed';   // v1.9: a reload mid-run waits for the next episode
    save.khpaId = !!s0.khpaId || (s0.story && (s0.story.step | 0) >= 6);   // v1.7: saves past the KHPA Office already have the ID
    save.silver = Math.max(0, s0.silver | 0); save.silverGot = !!s0.silverGot;
    if (typeof s0.voices === 'boolean') save.voices = s0.voices;
    if (!s0.voicesV59) save.voices = false; save.voicesV59 = true;   // v5.9 the device voices sounded robotic (Solo): off for everyone once; Bag > Voices turns them back on   // v2.2   // v2.0: the kupuna's two silver coins
    if (!save.silverGot && (save.khpaId || save.story.step >= 2)) { save.silverGot = true; if (!save.khpaId) save.silver = Math.max(save.silver, 2); }   // saves from before v2.0 that are past the kupuna
    if (typeof s0.tod === 'number' && s0.tod >= 0 && s0.tod < 24) save.tod = s0.tod;   // v1.7 time of day (v2.0: restored, a v1.9 edit had folded these lines into a comment)
    if (s0.crb && typeof s0.crb === 'object') {
      save.crb.won = s0.crb.won || {}; save.crb.best = s0.crb.best || {}; save.crb.pileBagged = !!s0.crb.pileBagged; save.crb.bagged = !!s0.crb.bagged;
      if (PG_LEVELS[s0.crb.last]) save.crb.last = s0.crb.last;
    }
  }
} catch (e) {}
var crewLoading = false;   // v2.1: true while a loaded save code is replacing this game (nothing may overwrite it before the reload)
function persist() { if (crewLoading) return; save._t = Date.now(); try { localStorage.setItem('khpa_puna_save', JSON.stringify(save)); } catch (e) {} cloudMark(); }
/* ---- v2.5 SAVES THAT LAST ----
   In the hosted game (an artifact on claude.ai, often inside the Claude app on an iPad) browser storage can be blocked or wiped,
   so progress and a loaded save code could vanish on reload. Three things fix that:
   1. Hand-off: a save is carried across a reload in window.name, so loading a save code (or a cloud save) works with no storage.
   2. Cloud save: where the page runs with the artifact `db` capability, each player's game is kept in their own private
      document (data/users/<id>/khpa_save; nobody else, not even the artifact's owner, can read it). It is written a few
      seconds after progress and when the page is hidden. On start, a newer cloud save is loaded from the title screen;
      after Begin, a card asks first. On KHPA.io there is no capability, and normal browser storage is used.
   3. Save codes go to a file and come back from a file, as well as copy and paste (Crew HQ › Save Code). */
function takeHandoff() { var H = 'KHPA_SAVE:'; try { var n = window.name || ''; if (n.indexOf(H) !== 0) return null; window.name = ''; var o = JSON.parse(n.slice(H.length)); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
function handoffAndReload(o) { try { window.name = 'KHPA_SAVE:' + JSON.stringify(o); } catch (e) {} try { localStorage.setItem('khpa_puna_save', JSON.stringify(o)); } catch (e) {} location.reload(); }
var cloud = { ref: null, ready: false, dirty: false, busy: false, newer: null, last: 0, err: '' };
function cloudMark() { if (!cloud.ref) return; cloud.dirty = true; }
function cloudBody() { var s = JSON.stringify(save); if (s.length > 230000) s = JSON.stringify(saveDiff()); return { t: save._t || Date.now(), v: '2.5', s: s }; }
function cloudFlush(force) {
  if (!cloud.ref || !cloud.ready || cloud.busy || crewLoading || (!cloud.dirty && !force)) return Promise.resolve(false);
  cloud.busy = true; cloud.dirty = false;
  return cloud.ref.set(cloudBody()).then(function () { cloud.busy = false; cloud.last = Date.now(); cloud.err = ''; cloudStatus(); return true; },
    function (e) { cloud.busy = false; cloud.err = (e && e.code) || 'error'; if (cloud.err === 'unavailable') cloud.dirty = true; cloudStatus(); return false; });
}
function cloudStatus() { var el = $('sc-cloud'); if (!el) return; el.hidden = !cloud.ref; el.textContent = cloud.err ? 'Cloud save: not saved just now (' + cloud.err + '). Your save code still works.' : cloud.last ? 'Saved in the cloud for your account ✓ (' + new Date(cloud.last).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + ')' : 'Cloud save is on for your account.'; }
function cloudOffer(o) {   // a newer game in the cloud, found after Begin: ask
  cloud.newer = o; var c = $('cloud-card'); if (!c) return; c.hidden = false;
  var lv = o.coins != null ? o.coins + ' KC' : ''; $('cloud-t').textContent = 'Your account has a newer saved game' + (lv ? ' (' + lv + ')' : '') + '. Load it?';
  setTimeout(function () { var b = $('cloud-load'); if (b) b.focus(); }, 30);
}
function cloudLoadNewer() { var o = cloud.newer; $('cloud-card').hidden = true; if (!o) return; crewLoading = true; handoffAndReload(o); }
function cloudKeep() { $('cloud-card').hidden = true; cloud.newer = null; persist(); cloudFlush(true); }
(function cloudInit() {
  var C = window.claude; if (!C || typeof C.use !== 'function') return;
  Promise.all([C.use('db'), C.use('user')]).then(function (r) {
    var db = r[0], user = r[1]; if (!db || !user) return null;
    return user.id().then(function (id) {
      if (!id) return null; cloud.ref = db.doc('data/users/' + id + '/khpa_save');
      return cloud.ref.get().then(function (snap) {
        cloud.ready = true; var d = snap && snap.exists ? snap.data() : null, o = null;
        if (d && typeof d.s === 'string' && (d.t || 0) > bootT + 1000) { try { o = JSON.parse(d.s); } catch (e) { o = null; } }
        if (o && typeof o === 'object') {
          o._t = d.t;
          // on the title screen, or a brand-new game here (nothing to lose): just load it
          if ((openSet.title || bootT === 0) && !crewLoading) { var tc = $('t-cloud'); if (tc) { tc.hidden = false; tc.textContent = 'Loading your saved game…'; } if (!openSet.title) toast('Loading your saved game…'); crewLoading = true; setTimeout(function () { handoffAndReload(o); }, 300); return; }
          cloudOffer(o); return;
        }
        cloud.dirty = true; cloudStatus(); return cloudFlush();
      });
    });
  }).catch(function () { cloud.ref = null; });
})();
setInterval(function () { if (cloud.dirty && !(cloud.newer)) cloudFlush(); }, 8000);   // a few seconds after progress
document.addEventListener('visibilitychange', function () { if (document.hidden) { persist(); cloudFlush(true); } });
window.addEventListener('pagehide', function () { if (cloud.ref && !crewLoading) cloudFlush(true); });
invasives.forEach(function (o) { if (save.removed.indexOf(o.id) >= 0) { o.alive = false; o.mesh.visible = false; } });
plots.forEach(function (p) { if (save.planted.indexOf(p.id) >= 0) { p.planted = true; p.growth = 1; p.sap.visible = true; } });
if (save.story.hilo && gateBar) gateBar.visible = false;
// Restore Master Mason's felled trees and the hula studio
function stumpAt(t) { var st0 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1, 0.6, 10), mat(0xd9d3c3)); st0.position.set(t.x, t.h - 0.1, t.z); scene.add(st0); }
if (typeof save.coop.rainbow !== 'number') save.coop.rainbow = 0;
if (!save.coop.items || typeof save.coop.items !== 'object') save.coop.items = {};
bigAlbizia.forEach(function (t) { if (save.mason.felled.indexOf(t.i) >= 0) { t.felled = true; t.g.visible = false; t.col.hw = t.col.hd = 0; stumpAt(t); } });
if (typeof save.kauhale.built !== 'number') save.kauhale.built = 0;   // v1.7: rebuild the kauhale homes from the save
for (var kj = 0; kj < Math.min(save.kauhale.built, KH.homes); kj++) kauhaleHome(kj);
if (save.kauhale.done) kauhaleResidents();
if (!save.village.starts || typeof save.village.starts !== 'object') save.village.starts = {};
STORE.starts.forEach(function (S) { if (save.village.starts[S.id]) addStartCrops(S); });   // v1.7: farm starts bought at the store
if (save.village.olenaOn) addOlena();   // v1.8: the families' ʻōlena
youngTrees.forEach(function (o) { if (save.young.indexOf(o.id) >= 0) { o.alive = false; o.mesh.visible = false; o.col.hw = o.col.hd = 0; } });   // v2.0
applyStewardship();
save.read.forEach(function (id) { save.lore.found[id] = 1; save.lore.uncovered[id] = 1; });   // v2.2: markers read before story stones are already uncovered
markers.forEach(loreVisual);
if (!Array.isArray(save.village.crops) || save.village.crops.length !== farm3.crops.length) save.village.crops = farm3.crops.map(function (c, i) { return (save.village.crops && save.village.crops[i]) || 0; });   // v1.7 Chapter 3: rebuild the village
if (hasTool('fence')) buildFences();
if (!save.village.built || typeof save.village.built !== 'object') save.village.built = {};
if (save.village.planted) buildStand();
VC.projects.forEach(function (P) { if (save.village.built[P.id]) villageVisual(P.id); });
function placeHulaNpcs() {
  var p = PLACES.hulaLot, built = !!save.hula.built;
  ['mariell', 'mahi'].forEach(function (id, i) {
    var n = npcs[id]; if (!n) return;
    var q = built ? at(p, i ? 2.5 : -2.5, -1.2) : at(p, i ? 3 : -3, 9);
    n.x = q.x; n.z = q.z; n.g.position.set(q.x, groundY(p.x, p.z) + (built ? 0.3 : 0), q.z); n.dance = built;
    if (built) { n.home = p.face + Math.PI; n.face = n.home; }   // teaching: facing the class
  });
  hula.lot.visible = !built; hula.studio.visible = built;
}
placeHulaNpcs();

var px = HUB.x - 12, pz = HUB.z + 20, heading = 0, yaw = Math.PI, pitch = 0.35, carry = 0, keys = {};
var hOff = 0, vy = 0, jumpReq = false, jumpHeld = false, GRAV = 28, JUMP_V = 9.5;   // jumping (hold Jump to keep bouncing)
function placePlayer() { player.position.set(px, groundY(px, pz) + hOff, pz); player.rotation.y = heading; }
function freeSpot(x, z) {   // the nearest open, walkable ground (arrivals, and getting unstuck)
  if (walkable(x, z)) return { x: x, z: z };
  for (var r = 1; r <= 18; r++) for (var k = 0; k < 16; k++) { var a = k / 16 * 6.283, qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r; if (walkable(qx, qz)) return { x: qx, z: qz }; }
  return { x: x, z: z };
}
function teleport(p) { var fs = freeSpot(p.x, p.z); p = { x: fs.x, z: fs.z, face: p.face }; hOff = 0; vy = 0; px = p.x; pz = p.z; heading = p.face || 0; yaw = heading + Math.PI; save.area = areaAt(px).id; placePlayer(); persist(); }
if (save.area === 'hilo') teleport(PLACES.hiloArrive); else if (save.area === 'honokaa') teleport(PLACES.honArrive); else if (save.area === 'volcano') teleport(PLACES.volArrive); else if (save.area === 'kalae') teleport(PLACES.kalArrive); else if (save.area === 'kona') teleport((PLACES.rail_kona && PLACES.rail_kona.door) || PLACES.konaArrive); else if (save.area === 'zerowaste') teleport(PLACES.zwLobby); else if (save.area === 'office') teleport(PLACES.offLobby); else placePlayer();

