/* ============================== MINIMAP ============================== */
var mmc = $('minimap').getContext('2d'), MM = {};
function mmExtent(A) { return A.id === 'puna' ? 700 : A.id === 'honokaa' ? 520 : A.id === 'volcano' ? 640 : 600; }
Object.keys(AREAS).forEach(function (k) {
  var A = AREAS[k], ext = mmExtent(A), c = document.createElement('canvas'); c.width = c.height = 160;
  var g = c.getContext('2d'), img = g.createImageData(160, 160);
  for (var py = 0; py < 160; py++) for (var qx = 0; qx < 160; qx++) {
    var lx = (qx / 160 - 0.5) * ext, z = (py / 160 - 0.5) * ext, x = A.ox + lx, h = groundY(x, z), i = (py * 160 + qx) * 4, r, gg, b;
    if (A.block && A.block(lx, z)) { r = 58; gg = 52; b = 54; if (dist(lx, z, HMM.x, HMM.z) < HMM_R - 12) { r = 200; gg = 80; b = 30; } } else if (h < 0.8) { r = 31; gg = 120; b = 176; } else if (A.lava(lx, z)) { r = 55; gg = 50; b = 55; } else if (h < 2.5) { r = 220; gg = 200; b = 143; } else { r = 50; gg = 110; b = 55; }
    if (nearRoad(x, z, 3)) { r = 70; gg = 70; b = 72; }
    img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); MM[k] = c;
});
function drawMinimap() {
  var A = areaAt(px), ext = mmExtent(A);
  function mx(x) { return ((x - A.ox) / ext + 0.5) * 160; } function mz(z) { return (z / ext + 0.5) * 160; }
  function dot(x, z, col, s) { mmc.fillStyle = col; mmc.fillRect(mx(x) - s / 2, mz(z) - s / 2, s, s); }
  mmc.drawImage(MM[A.id], 0, 0);
  if (A.id === 'puna') {
    invasives.forEach(function (o) { if (o.alive) dot(o.x, o.z, '#ff5a7a', 4); });
    plots.forEach(function (p) { dot(p.x, p.z, p.planted ? '#5ee05e' : '#b98a5a', 6); });
    dot(HUB.x, HUB.z, '#fff', 8); dot(PLACES.palmGuard.x, PLACES.palmGuard.z, '#ff9d5c', 6);
    if (crb.on) crb.beetles.forEach(function (b) { if (crbLive(b)) { dot(b.x, b.z, '#fff', 6); dot(b.x, b.z, '#111', 4); } });
  }
  if (save.mason.met) bigAlbizia.forEach(function (t) { if (!t.felled && t.area === A.id) dot(t.x, t.z, '#e8dcc0', 5); });   // v1.7: Puna and Hilo
  hogs.forEach(function (h) { if (h.area === A.id && h.st !== 'off' && h.st !== 'flee') dot(h.x, h.z, h.st === 'root' ? '#ff5a3d' : '#c98a5a', 6); });
  frogs.forEach(function (f) { if (f.on && f.area === A.id) dot(f.x, f.z, '#ffd34d', 3); });   // v1.7: feral pigs at night
  markers.forEach(function (m) { if (m.area === A.id && loreFound(m)) dot(m.x, m.z, loreOpen(m) ? (m.gold ? '#ffd34d' : '#5ec3ff') : '#c9d4a0', 5); });
  if (A.id === 'honokaa' && honuVisible()) honu.forEach(function (t) { var q = t.swim ? t.g.position : t; dot(q.x, q.z, '#5ee0c8', 4); });
  Object.keys(PLACES).forEach(function (k) { var p = PLACES[k]; if (p.area === A.id && p.size) dot(p.x, p.z, '#f6efdc', 6); });
  Object.keys(npcs).forEach(function (k) { var n = npcs[k]; if (n.area === A.id) dot(n.x, n.z, needsTalk(k) ? '#ffd34d' : '#e2c6d0', 5); });
  if (save.wp && save.wp.area === A.id) { var wx = mx(save.wp.x), wz = mz(save.wp.z); mmc.fillStyle = '#ffd34d'; mmc.beginPath(); mmc.moveTo(wx, wz - 7); mmc.lineTo(wx + 5, wz); mmc.lineTo(wx, wz + 7); mmc.lineTo(wx - 5, wz); mmc.closePath(); mmc.fill(); mmc.strokeStyle = '#14233a'; mmc.lineWidth = 1.5; mmc.stroke(); }
  var t = targetPos();
  if (t && areaAt(t.x) === A) { var r = 5 + Math.sin(performance.now() / 250) * 1.5; mmc.strokeStyle = '#ffd34d'; mmc.lineWidth = 2.5; mmc.beginPath(); mmc.arc(mx(t.x), mz(t.z), r, 0, 6.283); mmc.stroke(); }
  mmc.save(); mmc.translate(mx(px), mz(pz)); mmc.rotate(-heading + Math.PI); mmc.fillStyle = '#ffd34d'; mmc.beginPath(); mmc.moveTo(0, -6); mmc.lineTo(4, 5); mmc.lineTo(-4, 5); mmc.closePath(); mmc.fill(); mmc.restore();
}

/* ============================== FULL MAP, WAYPOINT AND BINOCULARS (v1.3) ============================== */
// Tap or click the minimap (or press N) for the full map. Tap a place, a person or any open ground to set a waypoint:
// a gold beam marks it in the world, the minimap shows it, the HUD gives the distance, and Rooster's hint points the way.
// The Binoculars (Bag, the map, or V) label the people, places and things around you for a few seconds.
var PLACE_NAMES = (STORY && STORY.places) || {}, GEAR = (STORY && STORY.gear) || {}, AREA_NAMES = { puna: 'Puna', hilo: 'Hilo', honokaa: 'Honokaʻa', volcano: 'Kīlauea', kalae: 'Ka Lae', kona: 'Kona', office: 'KHPA Office' };
var bigMM = {}, mapArea = 'puna', MAP_PX = 640;
function bigBase(id) {   // the full-map terrain, drawn once per area at 320 × 320 and scaled up
  if (bigMM[id]) return bigMM[id];
  var A = AREAS[id], ext = mmExtent(A), N = 320, c = document.createElement('canvas'); c.width = c.height = N;
  var g = c.getContext('2d'), img = g.createImageData(N, N);
  for (var py = 0; py < N; py++) for (var qx = 0; qx < N; qx++) {
    var lx = (qx / N - 0.5) * ext, z = (py / N - 0.5) * ext, x = A.ox + lx, h = groundY(x, z), i = (py * N + qx) * 4, r, gg, b;
    if (A.block && A.block(lx, z)) { r = 58; gg = 52; b = 54; if (dist(lx, z, HMM.x, HMM.z) < HMM_R - 12) { r = 200; gg = 80; b = 30; } }
    else if (h < 0.8) { r = 31; gg = 120; b = 176; } else if (A.lava(lx, z)) { r = 55; gg = 50; b = 55; } else if (h < 2.5) { r = 220; gg = 200; b = 143; }
    else { var sh = clamp((h - 2.5) / 45, 0, 1); r = 50 + sh * 30; gg = 110 + sh * 25; b = 55 + sh * 20; }
    if (nearRoad(x, z, 3)) { r = 70; gg = 70; b = 72; }
    img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); return (bigMM[id] = c);
}
function mapAreas() { var out = ['puna']; if (save.story.hilo) out.push('hilo', 'honokaa'); if (save.story.volcano) out.push('volcano'); if (save.ch4.arrived) out.push('kalae'); if ((save.kona && save.kona.visited) || (save.v29 && save.v29.built)) out.push('kona'); var cur = areaAt(px).id; if (out.indexOf(cur) < 0) out.push(cur); return out; }
function mapThings(id) {   // named places and people in an area: what the map labels and lists
  var out = [];
  Object.keys(PLACES).forEach(function (k) { var p = PLACES[k]; if (p.area === id && PLACE_NAMES[k]) out.push({ name: PLACE_NAMES[k], x: p.x, z: p.z, kind: 'place' }); });
  Object.keys(npcs).forEach(function (k) { var n = npcs[k]; if (n.area === id && n.g.visible !== false) out.push({ name: n.def.name, x: n.x, z: n.z, kind: 'npc', talk: needsTalk(k) }); });
  return out.sort(function (a, b) { return a.name.localeCompare(b.name); });
}
function mapXY(A, x, z) { var ext = mmExtent(A); return { x: ((x - A.ox) / ext + 0.5) * MAP_PX, y: (z / ext + 0.5) * MAP_PX }; }
function drawBigMap() {
  var A = AREAS[mapArea], c = $('map-cv').getContext('2d'), things = mapThings(mapArea);
  c.imageSmoothingEnabled = true; c.drawImage(bigBase(mapArea), 0, 0, MAP_PX, MAP_PX);
  markers.forEach(function (m) {
    if (m.area !== mapArea) return; var q = mapXY(A, m.x, m.z);
    if (!loreFound(m)) { c.fillStyle = 'rgba(255,255,255,.75)'; c.font = 'bold 13px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('?', q.x, q.y + 4); return; }   // v2.2: a hidden story stone
    c.fillStyle = loreOpen(m) ? (m.gold ? '#ffd34d' : '#5ec3ff') : '#c9d4a0'; c.beginPath(); c.arc(q.x, q.y, 4, 0, 6.283); c.fill();
  });
  var t = targetPos();
  if (t && areaAt(t.x) === A) { var tq = mapXY(A, t.x, t.z); c.strokeStyle = '#ffd34d'; c.lineWidth = 3; c.beginPath(); c.arc(tq.x, tq.y, 11, 0, 6.283); c.stroke(); }
  var boxes = [];   // labels already placed: a label tries above, below, right and left of its dot, and is left off only when there is no room
  function place(text, x, y, col) {
    c.font = '600 13px system-ui, sans-serif'; var w = c.measureText(text).width + 6, h = 16;
    var tries = [[x, y - 10], [x, y + 20], [x + w / 2 + 8, y + 4], [x - w / 2 - 8, y + 4]];
    for (var i = 0; i < tries.length; i++) {
      var b = { l: tries[i][0] - w / 2, r: tries[i][0] + w / 2, t: tries[i][1] - 12, b: tries[i][1] + 4 };
      if (b.l < 0 || b.r > MAP_PX || b.t < 0 || b.b > MAP_PX) continue;
      if (boxes.some(function (o) { return !(b.r < o.l || b.l > o.r || b.b < o.t || b.t > o.b); })) continue;
      boxes.push(b); tag(c, text, tries[i][0], tries[i][1], col); return;
    }
  }
  things.forEach(function (o) {
    var q = mapXY(A, o.x, o.z); c.fillStyle = o.kind === 'npc' ? (o.talk ? '#ffd34d' : '#e2c6d0') : '#f6efdc';
    c.beginPath(); if (o.kind === 'npc') c.arc(q.x, q.y, 5, 0, 6.283); else c.rect(q.x - 5, q.y - 5, 10, 10); c.fill(); c.strokeStyle = '#14233a'; c.lineWidth = 1.5; c.stroke();
    boxes.push({ l: q.x - 6, r: q.x + 6, t: q.y - 6, b: q.y + 6 });
  });
  if (areaAt(px) === A) { var me0 = mapXY(A, px, pz); boxes.push({ l: me0.x - 10, r: me0.x + 10, t: me0.y - 12, b: me0.y + 30 }); }
  if (t && areaAt(t.x) === A) { var tq2 = mapXY(A, t.x, t.z); place('Your goal', tq2.x, tq2.y + 6, '#ffd34d'); }
  things.filter(function (o) { return o.kind === 'place'; }).concat(things.filter(function (o) { return o.kind === 'npc'; })).forEach(function (o) {
    var q = mapXY(A, o.x, o.z); place(o.name, q.x, q.y, o.kind === 'npc' ? '#ffe3ec' : '#ffffff');
  });
  if (save.wp && save.wp.area === mapArea) { var w = mapXY(A, save.wp.x, save.wp.z); c.fillStyle = '#ffd34d'; c.beginPath(); c.moveTo(w.x, w.y - 18); c.lineTo(w.x + 9, w.y - 4); c.lineTo(w.x, w.y + 10); c.lineTo(w.x - 9, w.y - 4); c.closePath(); c.fill(); c.strokeStyle = '#14233a'; c.lineWidth = 2; c.stroke(); }
  if (areaAt(px) === A) { var me = mapXY(A, px, pz); c.save(); c.translate(me.x, me.y); c.rotate(-heading + Math.PI); c.fillStyle = '#ff5a3a'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -12); c.lineTo(8, 9); c.lineTo(-8, 9); c.closePath(); c.fill(); c.stroke(); c.restore(); tag(c, 'You', me.x, me.y + 24, '#ff9d8a'); }
  function tag(cx, text, x, y, col) { cx.font = '600 13px system-ui, sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 4; cx.lineJoin = 'round'; cx.strokeStyle = 'rgba(20,35,58,.95)'; cx.strokeText(text, x, y); cx.fillStyle = col; cx.fillText(text, x, y); }
}
function renderMap() {
  var tabs = $('map-tabs'); tabs.innerHTML = '';
  mapAreas().forEach(function (id) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = AREA_NAMES[id] + (areaAt(px).id === id ? ' (you are here)' : '');
    b.setAttribute('aria-pressed', id === mapArea ? 'true' : 'false'); b.addEventListener('click', function () { mapArea = id; renderMap(); var f = document.querySelector('#map-tabs [aria-pressed="true"]'); if (f) f.focus(); }); tabs.appendChild(b);
  });
  drawBigMap();
  $('map-cv').setAttribute('aria-label', 'Map of ' + AREA_NAMES[mapArea] + '. Choose a place from the list to set a waypoint.');
  var list = $('map-list'); list.innerHTML = '';
  mapThings(mapArea).forEach(function (o) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'map-item';
    var here = areaAt(px).id === mapArea, d = here ? Math.round(dist(px, pz, o.x, o.z)) : null;
    b.textContent = o.name + (o.kind === 'npc' ? (o.talk ? ' · wants to talk' : ' · person') : '') + (d != null ? ' · ' + d + ' m' : '');
    b.addEventListener('click', function () { setWaypoint(mapArea, o.x, o.z, o.name); renderMap(); }); list.appendChild(b);
  });
  $('map-wp').textContent = save.wp ? 'Waypoint: ' + save.wp.name + (save.wp.area === areaAt(px).id ? ' · ' + Math.round(dist(px, pz, save.wp.x, save.wp.z)) + ' m away' : ' · in ' + AREA_NAMES[save.wp.area] + ': take the bus') : 'No waypoint set.';
  $('map-clear').disabled = !save.wp;
}
function openMap() { if (cs || zip.on) return; mapArea = areaAt(px).id; openOverlay('map'); renderMap(); setTimeout(function () { var f = document.querySelector('#map-tabs [aria-pressed="true"]'); if (f) f.focus(); }, 30); }
function mapClick(e) {
  var cv = $('map-cv'), r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * MAP_PX, my = (e.clientY - r.top) / r.height * MAP_PX, A = AREAS[mapArea];
  var best = null, bd = 26;
  mapThings(mapArea).forEach(function (o) { var q = mapXY(A, o.x, o.z), d = Math.hypot(q.x - mx, q.y - my); if (d < bd) { bd = d; best = o; } });
  if (best) { setWaypoint(mapArea, best.x, best.z, best.name); renderMap(); return; }
  var ext = mmExtent(A), x = A.ox + (mx / MAP_PX - 0.5) * ext, z = (my / MAP_PX - 0.5) * ext;
  if (groundY(x, z) < 0.8 || (A.block && A.block(x - A.ox, z))) { $('map-wp').textContent = 'You cannot walk there. Pick a spot on land.'; return; }
  setWaypoint(mapArea, x, z, 'Marked spot'); renderMap();
}
// waypoint: a gold beam in the world (same area only), a diamond on the minimap, a HUD line, and arrival
var wpBeam = (function () {
  var g = new THREE.Group(), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 70, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 35; g.add(beam);
  var ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 2, 24), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.9, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.2; g.add(ring);
  g.visible = false; scene.add(g); return g;
})();
function setWaypoint(area, x, z, name) {
  save.wp = { area: area, x: x, z: z, name: name }; persist();
  toast('Waypoint set: ' + name + (area !== areaAt(px).id ? ' (in ' + AREA_NAMES[area] + ')' : ''));
}
function clearWaypoint() { save.wp = null; persist(); wpBeam.visible = false; $('wp-line').hidden = true; }
function relDir(x, z) {   // which way something is, seen from the camera: ahead, to your left, behind you…
  var cx = camera.position.x, cz = camera.position.z, fx = px - cx, fz = pz - cz;
  if (!(typeof cx === 'number' && Math.hypot(fx, fz) > 0.2)) { fx = Math.sin(heading); fz = Math.cos(heading); }
  var dx = x - px, dz = z - pz, a = Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz) * 180 / Math.PI, aa = Math.abs(a), side = a > 0 ? 'right' : 'left';
  return aa < 30 ? 'ahead' : aa < 75 ? 'ahead to your ' + side : aa < 120 ? 'to your ' + side : aa < 160 ? 'behind you to the ' + side : 'behind you';
}
var wpTickT = 0;
function wpTick(dt) {
  var w = save.wp, line = $('wp-line');
  if (!w) { wpBeam.visible = false; if (!line.hidden) line.hidden = true; return; }
  var here = w.area === areaAt(px).id, d = here ? dist(px, pz, w.x, w.z) : 0;
  wpBeam.visible = here; if (here) { wpBeam.position.set(w.x, groundY(w.x, w.z), w.z); wpBeam.children[1].rotation.z += dt; }
  if (here && d < 6 && !cs && !zip.on) { toast('You reached ' + w.name); clearWaypoint(); return; }
  wpTickT -= dt; if (wpTickT > 0) return; wpTickT = 0.4;
  line.hidden = false; line.textContent = 'Waypoint: ' + w.name + (here ? ' · ' + Math.round(d) + ' m ' + relDir(w.x, w.z) : ' · in ' + AREA_NAMES[w.area]);
}
function wpHint() {
  var w = save.wp; if (!w) return null;
  if (w.area !== areaAt(px).id) return 'Your waypoint, ' + w.name + ', is in ' + AREA_NAMES[w.area] + '. Head for the pull-off and get a ride there.';
  return w.name + ' is ' + Math.round(dist(px, pz, w.x, w.z)) + ' m ' + relDir(w.x, w.z) + '. Follow the gold beam!';
}
// Binoculars: labels over what is near you, and a list with distance and direction
var look = { t: 0, sprites: [], items: [], listT: 0 };
function lookThings() {
  var A = areaAt(px), out = mapThings(A.id).map(function (o) { return { name: o.name + (o.talk ? ' (wants to talk)' : ''), x: o.x, z: o.z, h: o.kind === 'npc' ? 5.4 : 7 }; });
  markers.forEach(function (m) { if (m.area === A.id) out.push({ name: 'History marker' + (m.def && m.def.title ? ': ' + m.def.title.split(':')[0] : ''), x: m.x, z: m.z, h: 4.2 }); });
  var t = targetPos(); if (t && areaAt(t.x) === A) out.push({ name: 'Your goal', x: t.x, z: t.z, h: 9 });
  if (save.wp && save.wp.area === A.id) out.push({ name: 'Waypoint: ' + save.wp.name, x: save.wp.x, z: save.wp.z, h: 8 });
  function nearestOf(arr, name, h) { var b = null, bd = 1e9; arr.forEach(function (o) { var d = dist(px, pz, o.x, o.z); if (d < bd) { bd = d; b = o; } }); if (b) out.push({ name: name, x: b.x, z: b.z, h: h }); }
  if (A.id === 'puna') nearestOf(invasives.filter(function (o) { return o.alive; }), 'Albizia sapling (pull it)', 3);
  nearestOf(hogs.filter(function (h) { return h.area === A.id && h.st !== 'off' && h.st !== 'flee'; }), 'Feral pig (shoo it away)', 2.5);
  nearestOf(bigAlbizia.filter(function (o) { return !o.felled && o.area === A.id; }), save.mason.met ? 'Big albizia (call Master Mason)' : 'Big albizia (Master Mason can take it down)', 12);
  if (A.id === 'honokaa' && honuVisible()) nearestOf(honu.map(function (h) { return h.swim ? h.g.position : h; }), 'Honu (watch from 10 ft away)', 3);
  var R = (GEAR.binoculars && GEAR.binoculars.range) || 170;
  return out.map(function (o) { o.d = dist(px, pz, o.x, o.z); return o; }).filter(function (o) { return o.d < R && o.d > 2; }).sort(function (a, b) { return a.d - b.d; });
}
function lookLabel(text, d) {
  var c = document.createElement('canvas'), g = c.getContext('2d'); g.font = 'bold 34px system-ui, sans-serif';
  var w = Math.ceil(g.measureText(text).width) + 36; c.width = Math.min(1024, w); c.height = 56; g = c.getContext('2d');
  g.fillStyle = 'rgba(20,35,58,.88)'; g.fillRect(0, 0, c.width, 56); g.strokeStyle = '#ffd34d'; g.lineWidth = 4; g.strokeRect(2, 2, c.width - 4, 52);
  g.fillStyle = '#ffffff'; g.font = 'bold 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, 30);
  var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, fog: false })), k = Math.max(1, d / 45) * 0.11;
  s.scale.set(c.width / 56 * 1.1 * k * 5, 1.1 * k * 5, 1); s.renderOrder = 10; return s;
}
function clearLook() { look.sprites.forEach(function (s) { scene.remove(s); if (s.material.map) s.material.map.dispose(); s.material.dispose(); }); look.sprites = []; look.t = 0; $('look').hidden = true; }
function useBinoculars() {
  if (cs || zip.on || blocked()) return;
  clearLook(); var B = GEAR.binoculars || {}; look.t = B.secs || 12; look.items = lookThings(); look.listT = 0;
  look.items.slice(0, 14).forEach(function (o) { var s = lookLabel(o.name + ' · ' + Math.round(o.d) + ' m', o.d); s.position.set(o.x, groundY(o.x, o.z) + o.h, o.z); scene.add(s); look.sprites.push(s); });
  $('look-vig').classList.remove('on'); void $('look-vig').offsetWidth; $('look-vig').classList.add('on');
  $('look').hidden = false; lookTick(0, true);
  var n = look.items[0];
  roosterSay(n ? 'Closest: ' + n.name + ', ' + Math.round(n.d) + ' m ' + relDir(n.x, n.z) + '.' : 'Nothing nearby. Try the map: tap the minimap.', true);
}
function lookTick(dt, force) {
  if (look.t <= 0) return;
  look.t -= dt; if (look.t <= 0 || cs || zip.on) { clearLook(); return; }
  look.listT -= dt; if (look.listT > 0 && !force) return; look.listT = 0.4;
  var ul = $('look-list'); ul.innerHTML = '';
  look.items.map(function (o) { o.d = dist(px, pz, o.x, o.z); return o; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 6).forEach(function (o) {
    var li = document.createElement('li'); li.textContent = o.name + ' · ' + Math.round(o.d) + ' m ' + relDir(o.x, o.z); ul.appendChild(li);
  });
  $('look-t').textContent = Math.ceil(look.t) + ' s';
}

/* ============================== TOUCH CONTROLS (iPad) ============================== */
var touch = { on: false, mx: 0, mz: 0, act: false, run: false, stickId: null, lookId: null, lx: 0, ly: 0 };
function enableTouch() { if (touch.on) return; touch.on = true; document.body.classList.add('touch'); }
if (IS_TOUCH) enableTouch();
window.addEventListener('touchstart', enableTouch, { passive: true });
function capP(el, e) { try { el.setPointerCapture(e.pointerId); } catch (err) {} }
(function () {
  var stick = $('stick'), knob = $('knob'), R = 62;
  function move(e) {
    var r = stick.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy);
    if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; touch.mx = dx / R; touch.mz = -dy / R;
    var push = Math.hypot(dx, dy) / R; touch.run = push > 0.88; knob.classList.toggle('run', touch.run);   // v1.9: push the stick all the way to run (no Run button)
  }
  function end(e) { if (e.pointerId !== touch.stickId) return; touch.stickId = null; touch.mx = touch.mz = 0; knob.style.transform = ''; }
  stick.addEventListener('pointerdown', function (e) { e.preventDefault(); enableTouch(); touch.stickId = e.pointerId; capP(stick, e); move(e); });
  stick.addEventListener('pointermove', function (e) { if (e.pointerId === touch.stickId) move(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { stick.addEventListener(t, end); });
})();
canvas.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; enableTouch(); touch.lookId = e.pointerId; touch.lx = e.clientX; touch.ly = e.clientY; capP(canvas, e); });
canvas.addEventListener('pointermove', function (e) {
  if (e.pointerId !== touch.lookId) return;
  if (blocked() || cs) { touch.lx = e.clientX; touch.ly = e.clientY; return; }   // v4.3: keep up during a scene, so the view doesn't jump when it ends
  yaw -= (e.clientX - touch.lx) * 0.006; pitch = clamp(pitch + (e.clientY - touch.ly) * 0.004, PITCH_MIN, PITCH_MAX); camIdle = 0; touch.lx = e.clientX; touch.ly = e.clientY;
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { canvas.addEventListener(t, function (e) { if (e.pointerId === touch.lookId) touch.lookId = null; }); });
(function () {
  var a = $('t-act'), run = $('t-run');
  a.addEventListener('pointerdown', function (e) { e.preventDefault(); capP(a, e); touch.act = true; if (crb.on) swatReq = true; a.classList.add('on'); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { a.addEventListener(t, function () { touch.act = false; a.classList.remove('on'); }); });
  run.addEventListener('pointerdown', function (e) { e.preventDefault(); touch.run = !touch.run; run.classList.toggle('on', touch.run); run.setAttribute('aria-pressed', touch.run); });
  $('t-mele').addEventListener('pointerdown', function (e) { e.preventDefault(); touch.act = false; enterKula(); });
  $('t-jump').addEventListener('pointerdown', function (e) { e.preventDefault(); jumpReq = true; jumpHeld = true; capP($('t-jump'), e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { $('t-jump').addEventListener(t, function () { jumpHeld = false; }); });
  $('t-bag').addEventListener('pointerdown', function (e) { e.preventDefault(); touch.act = false; if (!blocked() && !cs) openBag(); });
  $('t-hint').addEventListener('pointerdown', function (e) { e.preventDefault(); if (!blocked() && !cs) askRooster(); });
  $('t-mana').addEventListener('pointerdown', function (e) { e.preventDefault(); touch.act = false; if (!blocked() && !cs) manaPulse(); });
  a.addEventListener('contextmenu', function (e) { e.preventDefault(); });
})();


/* ============================== v2.2 CONTROLS: touch, keyboard and gamepad ============================== */
// The game follows whatever you last used. Touch: the on-screen stick and buttons (with Large buttons, Left-handed and
// Vibrate options). Keyboard or gamepad: the on-screen buttons hide and a small strip shows the keys or buttons for what you
// are doing right now. Gamepads use the standard layout (Xbox / PlayStation / Switch Pro over Bluetooth or USB).
var inputMode = IS_TOUCH ? 'touch' : 'kbd', padSynth = false;
var CTL = { big: false, lefty: false, buzz: true };
try { var c0 = JSON.parse(localStorage.getItem('khpa_controls') || '{}'); ['big', 'lefty', 'buzz'].forEach(function (k) { if (typeof c0[k] === 'boolean') CTL[k] = c0[k]; }); } catch (e) {}
function applyCtl() { document.body.classList.toggle('big-btns', CTL.big); document.body.classList.toggle('lefty', CTL.lefty); try { localStorage.setItem('khpa_controls', JSON.stringify(CTL)); } catch (e) {} }
applyCtl();
function buzz(ms) { if (CTL.buzz && inputMode === 'touch' && navigator.vibrate) try { navigator.vibrate(ms || 12); } catch (e) {} }
function setInputMode(m) {
  if (m === inputMode && (m !== 'touch' || touch.on)) return;
  inputMode = m;
  if (m === 'touch') { touch.on = true; document.body.classList.add('touch'); }
  else { touch.on = false; touch.mx = touch.mz = 0; touch.act = false; document.body.classList.remove('touch'); }
  document.body.classList.toggle('kbd', m === 'kbd'); document.body.classList.toggle('pad', m === 'pad');
  bindsKey = ''; if (openSet.bag) renderBag();
}
document.body.classList.toggle('kbd', inputMode === 'kbd');
['stick', 't-act', 't-jump', 't-bag', 't-run', 't-mele', 't-mana', 't-hint'].forEach(function (id) { var el = $(id); if (el) el.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') setInputMode('touch'); }, true); });
canvas.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch' || e.pointerType === 'pen') setInputMode('touch'); }, true);
window.addEventListener('keydown', function (e) { if (e.isTrusted && !padSynth && !/^(Meta|Control|Alt|OS)/.test(e.code)) setInputMode('kbd'); }, true);
$('t-act').addEventListener('pointerdown', function () { buzz(10); });
// What to show in the prompt strip, by what you are doing
var BINDS = {
  kbd: { world: [['E / F', 'Act (hold)'], ['Space', 'Jump'], ['Shift', 'Run'], ['B', 'Bag'], ['K', 'Crew HQ'], ['N', 'Map'], ['H', 'Hint']],
         cs: [['Space', 'Next'], ['Esc', 'Skip']], chop: [['Space', 'Chop, hold to lever'], ['Esc', 'Step back']], hula: [['A / ←', 'Left'], ['D / →', 'Right'], ['Esc', 'Stop']],
         menu: [['Tab', 'Move'], ['Enter', 'Select'], ['Esc', 'Back']], game: [['Arrows', 'Move'], ['Space', 'Action'], ['Esc', 'Back']] },
  pad: { world: [['Ⓐ', 'Act (hold)'], ['Ⓧ', 'Jump'], ['RT', 'Run'], ['Ⓨ', 'Bag'], ['View', 'Crew HQ'], ['Menu', 'Map'], ['RB', 'Hint'], ['LB', 'Binoculars']],
         cs: [['Ⓐ', 'Next'], ['Ⓑ', 'Skip']], chop: [['Ⓐ', 'Chop, hold to lever'], ['Ⓑ', 'Step back']], hula: [['◀', 'Left'], ['▶', 'Right'], ['Ⓑ', 'Stop']],
         menu: [['✚', 'Move'], ['Ⓐ', 'Select'], ['Ⓑ', 'Back']], game: [['✚', 'Move'], ['Ⓐ', 'Action'], ['Ⓑ', 'Back']] }
};
function minigameOpen() { return kulaOpen() || surfOpen() || coopOpen() || coquiOpen() || kinsOpen() || v25Open(); }
function bindCtx() { if (cs) return 'cs'; if (chop.on) return 'chop'; if (hd.on) return 'hula'; if (minigameOpen() || zip.on || heli.on) return 'game'; if (Object.keys(openSet).length) return 'menu'; return 'world'; }
var bindsKey = '';
function renderBinds() {
  if (inputMode === 'touch') return; var ctx = bindCtx(), k = inputMode + ':' + ctx; if (k === bindsKey) return; bindsKey = k;
  var el = $('binds'); el.innerHTML = '';
  BINDS[inputMode][ctx].forEach(function (b) { var s = document.createElement('span'), key = document.createElement('kbd'); key.textContent = b[0]; s.appendChild(key); s.appendChild(document.createTextNode(' ' + b[1])); el.appendChild(s); });
  el.dataset.ctx = ctx;
}
function actKey() { return inputMode === 'pad' ? 'Hold Ⓐ' : inputMode === 'touch' ? 'Hold Act' : 'Hold E'; }   // v3.6: E (F still works)
// Gamepad (standard mapping): A0 B1 X2 Y3 LB4 RB5 LT6 RT7 View8 Menu9 L3 10 R3 11 Up12 Down13 Left14 Right15
var pad = { index: -1, mx: 0, mz: 0, act: false, run: false, prev: [], synth: {}, rep: 0, dirPrev: {} };
function synthKey(code, down) {
  if (!!pad.synth[code] === !!down) return; pad.synth[code] = !!down;
  padSynth = true; try { window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: code, key: code === 'Space' ? ' ' : code, bubbles: true })); } finally { padSynth = false; }
}
function releaseSynth() { Object.keys(pad.synth).forEach(function (c) { synthKey(c, false); }); }
function topOverlay() { var all = Array.prototype.slice.call(document.querySelectorAll('.overlay')).filter(function (o) { return o.style.display === 'flex' || getComputedStyle(o).display !== 'none'; }); return all[all.length - 1] || null; }
function menuMove(d) {
  var top = topOverlay(); if (!top) return;
  var f = Array.prototype.slice.call(top.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select, textarea, summary, [role=radio]')).filter(function (e) { return e.offsetParent !== null || e.getClientRects().length; });
  if (!f.length) return; var i = f.indexOf(document.activeElement); i = i < 0 ? (d > 0 ? 0 : f.length - 1) : (i + d + f.length) % f.length; f[i].focus(); if (f[i].scrollIntoView) f[i].scrollIntoView({ block: 'nearest' });
}
function menuSide(d) {
  var a = document.activeElement;
  if (a && a.type === 'range') { var st = +a.step || 1; a.value = Math.min(+a.max, Math.max(+a.min, +a.value + d * st)); a.dispatchEvent(new Event('input', { bubbles: true })); return; }
  if (openSet.lore) { if (d > 0) loreNext(); else loreBack(); return; }
  if (a && (a.getAttribute('role') === 'tab' || a.getAttribute('role') === 'radio')) { a.dispatchEvent(new KeyboardEvent('keydown', { key: d > 0 ? 'ArrowRight' : 'ArrowLeft', bubbles: true })); return; }
  menuMove(d);
}
function menuSelect() {
  var a = document.activeElement, top = topOverlay();
  if (openSet.lore && (!a || a.tagName !== 'BUTTON' || !top || !top.contains(a))) { loreNext(); return; }
  if (!a || !top || !top.contains(a) || a === document.body) { menuMove(1); return; }
  if (a.tagName === 'SUMMARY') { a.parentNode.open = !a.parentNode.open; return; }
  if (a.click) a.click();
}
function padPoll(dt) {
  var gps = navigator.getGamepads ? navigator.getGamepads() : [], gp = null;
  for (var g = 0; g < (gps ? gps.length : 0); g++) if (gps[g] && gps[g].connected !== false && !(p2.on && p2.src === 'pad' && g === p2.pad) && !(p2.waiting && g !== pad.index && pad.index >= 0)) { gp = gps[g]; pad.index = g; break; }
  if (!gp) { if (pad.act || pad.mx || pad.mz) { pad.act = false; pad.mx = pad.mz = 0; pad.run = false; } return; }
  var now = [], ax = gp.axes || []; for (var i = 0; i < 16; i++) { var b = gp.buttons[i]; now[i] = !!(b && (b.pressed || b.value > 0.5)); }
  function dz(v) { v = v || 0; return Math.abs(v) < 0.2 ? 0 : v; }
  var lx = dz(ax[0]), ly = dz(ax[1]), rx = dz(ax[2]), ry = dz(ax[3]);
  function hit(i) { return now[i] && !pad.prev[i]; }
  if (now.some(Boolean) || lx || ly || rx || ry) setInputMode('pad');
  var dir = { ArrowUp: now[12] || ly < -0.55, ArrowDown: now[13] || ly > 0.55, ArrowLeft: now[14] || lx < -0.55, ArrowRight: now[15] || lx > 0.55 };
  var ctx = bindCtx();
  if (ctx === 'world') {
    releaseSynth(); pad.mx = lx; pad.mz = -ly; pad.act = now[0]; pad.run = now[7] || now[10];
    yaw -= rx * 2.6 * dt; pitch = clamp(pitch + ry * 1.6 * dt, PITCH_MIN, PITCH_MAX); if (Math.abs(rx) > 0.15 || Math.abs(ry) > 0.15) camIdle = 0;
    if (hit(2)) jumpReq = true; jumpHeld = now[2];
    if (hit(3)) openBag(); if (hit(9)) openMap(); if (hit(8)) openCrew(); if (hit(5)) askRooster(); if (hit(4)) useBinoculars();
    if (hit(6) && crb.on) manaPulse();
    if (room.on) { if (hit(12)) roomEmote('shaka'); if (hit(15)) roomEmote('wave'); if (hit(13)) roomEmote('here'); if (hit(14)) roomEmote('help'); }   // v2.3 crew signals on the D-pad
  } else if (ctx === 'menu') {
    releaseSynth(); pad.mx = pad.mz = 0; pad.act = false; pad.run = false; jumpHeld = false;
    pad.rep -= dt;
    ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].forEach(function (k) {
      var first = dir[k] && !pad.dirPrev[k]; if (!(first || (dir[k] && pad.rep <= 0))) return; pad.rep = first ? 0.4 : 0.14;
      if (k === 'ArrowUp') menuMove(-1); else if (k === 'ArrowDown') menuMove(1); else menuSide(k === 'ArrowLeft' ? -1 : 1);
    });
    if (hit(0)) menuSelect(); if (hit(1)) { synthKey('Escape', true); synthKey('Escape', false); }
  } else {   // cutscenes, the koʻi, hula, zipline, helicopter and the mini-games read keys
    pad.act = false; pad.run = false; jumpHeld = false;
    if (ctx === 'game' && heli.on) { pad.mx = lx; pad.mz = -ly; } else { pad.mx = pad.mz = 0; }
    Object.keys(dir).forEach(function (k) { synthKey(k, dir[k]); });
    synthKey('Space', now[0]); synthKey('KeyX', now[2]);
    if (hit(1)) { synthKey('Escape', true); synthKey('Escape', false); }
  }
  pad.dirPrev = dir; pad.prev = now;
}
// Touch options in the Bag
function renderCtl() {
  var el = $('bag-controls'); if (!el) return;
  $('ctl-mode').textContent = 'Playing with: ' + (inputMode === 'pad' ? 'a gamepad' : inputMode === 'kbd' ? 'the keyboard' : 'touch');
  [['ctl-big', 'big', 'Large buttons'], ['ctl-lefty', 'lefty', 'Left-handed'], ['ctl-buzz', 'buzz', 'Vibrate']].forEach(function (q) { var b = $(q[0]); b.textContent = q[2] + ': ' + (CTL[q[1]] ? 'On' : 'Off'); b.setAttribute('aria-pressed', CTL[q[1]] ? 'true' : 'false'); });
  $('ctl-touch').hidden = inputMode !== 'touch';
}
[['ctl-big', 'big'], ['ctl-lefty', 'lefty'], ['ctl-buzz', 'buzz']].forEach(function (q) { $(q[0]).addEventListener('click', function () { CTL[q[1]] = !CTL[q[1]]; applyCtl(); renderCtl(); if (q[1] === 'buzz') buzz(30); }); });


/* ============================== v2.2 QUICK FEEDBACK after 30 minutes of play ============================== */
// Play time counts while the game is on screen (any mode: walking, mini-games, scenes). At 30 minutes, at a calm moment
// (no scene, menu or mini-game), a card asks for two taps: a star rating and the best parts, plus one optional line.
// Send opens the device's email app to info@rastarooster.com; Later asks again after 30 more minutes; No thanks never asks.
var started = false; $('start').addEventListener('click', function () { started = true; });
$('glitch').addEventListener('click', function () {   // v2.3.1: copy what went wrong, for a crew report or an email
  var txt = ['Explore the ʻĀina v2.4 glitch report', 'Area: ' + areaAt(px).id + (crb.on ? ' · Palm Guard ' + crb.id : '') + (cs ? ' · scene ' + (cs.id || '') : ''), 'Device: ' + navigator.userAgent]
    .concat(glitches.map(function (g) { return g.msg + (g.n > 1 ? ' (x' + g.n + ')' : '') + (g.stack ? '\n  ' + g.stack : ''); })).join('\n');
  function ok() { toast('Glitch details copied. Paste them in a crew report or an email to info@rastarooster.com.'); }
  function bad() { toast('Copy did not work here. Take a screenshot of this screen instead.'); }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, bad); else bad();
  $('glitch').hidden = true;
});
$('glfail-go').addEventListener('click', function () { try { persist(); } catch (e) {} location.reload(); });
var FB_TO = 'info@rastarooster.com', FB_BEST = ['Pulling albizia', 'Surfing', 'Story stones', 'Coquí Patrol', 'Chicken run', 'Hula', 'Eruption run', 'Exploring', 'Crew HQ'];
var FB_WORDS = ['', 'Not fun yet', 'Meh', 'OK', 'Fun', 'Awesome!'], fbState = { stars: 0, best: {} }, fbSaveT = 0;
function fbCalm() { return !cs && !blocked() && !chop.on && !hd.on && !zip.on && !heli.on && !minigameOpen() && !pendingScene && !pendingNote; }
function fbTick(dt) {
  if (!started || document.hidden) return;
  var F = save.fb; F.secs += dt; fbSaveT += dt; if (fbSaveT > 15) { fbSaveT = 0; persist(); }
  if (!F.done && !F.never && F.secs >= F.next && fbCalm()) openFeedback();
}
function openFeedback() {
  fbState = { stars: 0, best: {} }; save.fb.asked = (save.fb.asked | 0) + 1; persist();
  var mins = Math.round(save.fb.secs / 60); $('qfb-sub').textContent = "You've played for " + (mins >= 60 ? Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min' : mins + ' minutes') + '. Mahalo! Two quick taps help us make it better.';
  var st = $('qfb-stars'); st.innerHTML = '';
  for (var i = 1; i <= 5; i++) (function (n) { var b = document.createElement('button'); b.type = 'button'; b.textContent = '★'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.setAttribute('aria-label', n + (n === 1 ? ' star: ' : ' stars: ') + FB_WORDS[n]); b.addEventListener('click', function () { fbStars(n); }); st.appendChild(b); })(i);
  var ch = $('qfb-chips'); ch.innerHTML = '';
  FB_BEST.forEach(function (t) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', function () { fbState.best[t] = !fbState.best[t]; b.setAttribute('aria-pressed', fbState.best[t] ? 'true' : 'false'); }); ch.appendChild(b); });
  $('qfb-text').value = ''; $('qfb-rate').textContent = 'Tap the stars'; fbMsg('');
  openOverlay('qfb'); setTimeout(function () { var f = st.firstChild; if (f) f.focus(); }, 30);
}
function fbStars(n) { fbState.stars = n; Array.prototype.forEach.call($('qfb-stars').children, function (b, i) { b.classList.toggle('lit', i < n); b.setAttribute('aria-checked', i === n - 1 ? 'true' : 'false'); }); $('qfb-rate').textContent = FB_WORDS[n]; fbMsg(''); }
function fbMsg(t, bad) { var m = $('qfb-msg'); m.textContent = t; m.classList.toggle('bad', !!bad); }
function fbText() {
  var best = FB_BEST.filter(function (t) { return fbState.best[t]; }), line = $('qfb-text').value.trim();
  return ['Quick feedback: Explore the ʻĀina, Puna prototype v2.4', 'Rating: ' + fbState.stars + ' of 5 (' + FB_WORDS[fbState.stars] + ')', 'Best part: ' + (best.join(', ') || '(none picked)'),
    'Change: ' + (line || '(none)'), 'Played: ' + Math.round(save.fb.secs / 60) + ' minutes · ' + (inputMode === 'pad' ? 'gamepad' : inputMode === 'kbd' ? 'keyboard' : 'touch') + (p2.on ? ' · two players' : ''), 'Date: ' + localDay()].join('\n');
}
$('qfb-send').addEventListener('click', function () {
  if (!fbState.stars) { fbMsg('Tap the stars first (1 to 5).', true); $('qfb-stars').firstChild.focus(); return; }
  if (looksPersonal($('qfb-text').value)) { fbMsg('That looks like an email or phone number. Please take it out.', true); $('qfb-text').focus(); return; }
  var body = fbText(), url = 'mailto:' + FB_TO + '?subject=' + encodeURIComponent('Quick feedback: ' + fbState.stars + ' stars') + '&body=' + encodeURIComponent(body);
  save.fb.done = true; persist(); closeOverlay('qfb'); toast('Mahalo for the feedback!');
  try { window.location.href = url; } catch (e) {}
});
$('qfb-later').addEventListener('click', function () { save.fb.next = save.fb.secs + 1800; persist(); closeOverlay('qfb'); });
$('qfb-never').addEventListener('click', function () { save.fb.never = true; persist(); closeOverlay('qfb'); });
/* ============================== v2.2 PLAY TOGETHER: local co-op on one screen ============================== */
// Player 2 joins from the Bag ("Add Player 2"), then presses Ⓐ on a second gamepad, or Enter on the keyboard (arrow keys
// to move, Enter to act, Right Shift to run; Player 1 keeps WASD and F). The camera keeps both in view. Player 2 helps pull
// albizia saplings and catch coquí; everything goes into the same game. Nothing is online: both players share this device.
var p2 = { on: false, waiting: false, src: null, pad: -1, x: 0, z: 0, heading: 0, g: null, rig: null, hold: 0, holdObj: null, act: false, run: false, mx: 0, mz: 0, prevA: false, keys: {}, prompt: '' };
function p2Build() {
  if (p2.g) return;
  var g = new THREE.Group(); g.visible = false; scene.add(g); p2.g = g;
  if (window.IziahRig && window.IZIAH_DATA) { try { p2.rig = window.IziahRig.build(THREE, 0.0155); dressRig(p2.rig, { shirt: '#ff7a2f', pants: '#1b1b1f', hair: '#1d1410', head: 'cap' }); g.add(p2.rig.root); } catch (e) { p2.rig = null; } }
  if (!p2.rig) { var b = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 1.8, 8), mat(0xff7a2f)); b.position.y = 0.9; g.add(b); }
  var c = document.createElement('canvas'); c.width = 128; c.height = 64; var x = c.getContext('2d'); x.fillStyle = '#ff7a2f'; x.beginPath(); x.arc(64, 32, 28, 0, 6.283); x.fill(); x.fillStyle = '#0d1726'; x.font = 'bold 30px system-ui,sans-serif'; x.textAlign = 'center'; x.fillText('P2', 64, 43);
  var tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); tag.scale.set(1.6, 0.8, 1); tag.position.y = 3.6; g.add(tag);
}
function p2Start() { p2.waiting = true; toast('Player 2: press Ⓐ on a gamepad, or Enter on the keyboard'); renderBag(); }
function p2Join(src, padIndex) {
  p2Build(); p2.waiting = false; p2.on = true; p2.src = src; p2.pad = padIndex; var fs = freeSpot(px + 2, pz + 2); p2.x = fs.x; p2.z = fs.z; p2.heading = heading;
  p2.g.visible = true; document.body.classList.add('coop'); toast('Player 2 joined! ' + (src === 'kbd' ? 'Arrows to move, Enter to act.' : 'Left stick to move, Ⓐ to act.')); if (openSet.bag) renderBag();
}
function p2Leave() { p2.on = false; p2.waiting = false; p2.keys = {}; if (p2.g) p2.g.visible = false; document.body.classList.remove('coop'); $('p2-prompt').hidden = true; toast('Player 2 left'); if (openSet.bag) renderBag(); }
window.addEventListener('keydown', function (e) {   // Player 2 on the keyboard: arrows, Enter, Right Shift
  if (p2.waiting && e.code === 'Enter' && !blocked() && !cs) { e.preventDefault(); p2Join('kbd', -1); return; }
  if (p2.on && p2.src === 'kbd' && /^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Enter|ShiftRight)$/.test(e.code)) { p2.keys[e.code] = true; }
}, true);
window.addEventListener('keyup', function (e) { if (p2.on && p2.src === 'kbd') p2.keys[e.code] = false; }, true);
function p2Pad() {   // read Player 2's gamepad (and let a waiting Player 2 join with Ⓐ)
  var gps = navigator.getGamepads ? navigator.getGamepads() : [];
  if (p2.waiting) for (var i = 0; i < (gps ? gps.length : 0); i++) { var q = gps[i]; if (q && q.buttons[0] && q.buttons[0].pressed && i !== pad.index) { p2Join('pad', i); return; } }
  if (!p2.on || p2.src !== 'pad') return; var gp = gps && gps[p2.pad]; if (!gp) { p2.mx = p2.mz = 0; p2.act = false; return; }
  function dz(v) { v = v || 0; return Math.abs(v) < 0.2 ? 0 : v; }
  var ax = gp.axes || [], b = function (k) { return !!(gp.buttons[k] && gp.buttons[k].pressed); };
  p2.mx = dz(ax[0]) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0); p2.mz = -dz(ax[1]) + (b(12) ? 1 : 0) - (b(13) ? 1 : 0); p2.act = b(0); p2.run = b(7) || b(10);
}
function pullSapling(o) {   // the albizia pull (shared by both players)
  sapRelax(o); o.alive = false; popSapling(o); save.removed.push(o.id); save.coins += 5; toast('Albizia pulled! +5 KC'); roomDid('albizia'); roosterEvent('albizia');   // v1.9: the root snap
  if (!save.notes.albizia) pendingNote = 'albizia';
  if (save.removed.length === HONU_GOAL) setTimeout(function () { toast('Honu have been seen at Honokaʻa (a ride up Hwy 19 from Hilo)'); }, 1200);
  if (!sharksPresent()) setTimeout(function () {
    toast('Every albizia sapling in Puna is pulled!');
    if (STORY && STORY.cutscenes.albiziaClear && !save.story.seen.albiziaClear) pendingScene = albiziaClearScene();   // v2.0: a cinematic down the coast to Hilo
    else if (save.story.chapterDone && STORY && !save.story.seen.manoLeave) pendingScene = 'manoLeave';   // plays as soon as nothing else is open
  }, 1400);
}
function p2Tick(dt) {
  p2Pad(); if (!p2.on) return;
  if (p2.src === 'kbd') { var K = p2.keys; p2.mx = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0); p2.mz = (K.ArrowUp ? 1 : 0) - (K.ArrowDown ? 1 : 0); p2.act = !!K.Enter; p2.run = !!K.ShiftRight; }
  var A = areaAt(px);
  if (areaAt(p2.x) !== A || dist(px, pz, p2.x, p2.z) > 38) { var fs = freeSpot(px + 2, pz + 2); p2.x = fs.x; p2.z = fs.z; burst(p2.x, groundY(p2.x, p2.z) + 1, p2.z, 10); }   // keep up with Player 1
  var mag = Math.min(1, Math.hypot(p2.mx, p2.mz)), moving = mag > 0.15;
  if (moving) {   // move relative to the shared camera, like Player 1
    var fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx, mx = fx * p2.mz + rx * p2.mx, mz = fz * p2.mz + rz * p2.mx, len = Math.hypot(mx, mz) || 1; mx /= len; mz /= len;
    var sp = (p2.run ? 20 : 11) * mag, nx = p2.x + mx * sp * dt, nz = p2.z + mz * sp * dt;
    if (walkable(nx, p2.z)) p2.x = nx; if (walkable(p2.x, nz)) p2.z = nz; p2.heading = Math.atan2(mx, mz);
  }
  // what Player 2 can do: pull albizia saplings, catch coquí
  var best = null, bd = 3.2;
  if (A.id === 'puna') invasives.forEach(function (o) { if (!o.alive) return; var d = dist(p2.x, p2.z, o.x, o.z); if (d < bd) { bd = d; best = { type: 'invasive', obj: o, time: 0.6, verb: 'pull the albizia' }; } });
  frogs.forEach(function (f) { if (!f.on) return; var d = dist(p2.x, p2.z, f.x, f.z); if (d < Math.min(bd, 2.6)) { bd = d; best = { type: 'frog', obj: f, time: 0, verb: 'catch the coquí' }; } });
  var key = p2.src === 'kbd' ? 'Enter' : 'Ⓐ', pr = best ? 'P2: hold ' + key + ' to ' + best.verb : '';
  if (best && p2.act) {
    if (best.time === 0) { if (!p2.prevA) catchFrog(best.obj); }
    else { if (p2.holdObj !== best.obj) { p2.holdObj = best.obj; p2.hold = 0; } p2.hold += dt; sapStrain(best.obj, Math.min(1, p2.hold / best.time), performance.now() * 0.001); if (p2.hold >= best.time) { pullSapling(best.obj); p2.hold = 0; p2.holdObj = null; } }
  } else { if (p2.holdObj) sapRelax(p2.holdObj); p2.hold = 0; p2.holdObj = null; }
  p2.prevA = p2.act;
  var pe = $('p2-prompt'); pe.hidden = !pr; if (pr) pe.textContent = pr;
  p2.g.position.set(p2.x, groundY(p2.x, p2.z), p2.z); p2.g.rotation.y = p2.heading;
  var mv2 = p2.lx != null ? Math.hypot(p2.x - p2.lx, p2.z - p2.lz) : 0; p2.lx = p2.x; p2.lz = p2.z; p2.v = (p2.v || 0) + ((dt > 0 && mv2 < 3 ? mv2 / dt : 0) - (p2.v || 0)) * Math.min(1, dt * 15);   // v3.5
  if (p2.rig) p2.rig.update(dt, { speed: moving ? mag : 0, run: p2.run, pull: !!p2.holdObj, strain: p2.holdObj ? Math.min(1, p2.hold / 0.6) : 0, v: p2.v, ground: rigGround(p2.x, p2.z, p2.heading) });
}
function renderCoop() {
  var el = $('bag-coop'); if (!el) return;
  $('coop-btn').textContent = p2.on ? 'Player 2: Leave' : p2.waiting ? 'Waiting for Player 2…' : 'Add Player 2';
  $('coop-btn').disabled = p2.waiting && !p2.on;
  $('coop-help').textContent = p2.on ? (p2.src === 'kbd' ? 'Player 2 is on the keyboard: arrow keys move, Enter acts, Right Shift runs. Player 1: WASD and F.' : 'Player 2 is on gamepad ' + (p2.pad + 1) + '.') :
    'Two players on one screen: Player 2 uses a second gamepad, or the arrow keys and Enter. You pull albizia and catch coquí together.';
}
$('coop-btn').addEventListener('click', function () { if (p2.on) p2Leave(); else p2Start(); renderCoop(); });

