/* Explore the ʻĀina · systems/missions.js (assembled into puna.js inside its closure by tools/assemble.py)
   v3.6 data-driven Mission Manager: missions from story.js v36.missions and missions.json. */
/* ============================== v3.6 MISSION MANAGER (data-driven) ============================== */
// Missions are data: story.js → v36.missions, plus game/missions.json on the web server (same format, read at start; bad
// entries are skipped). The manager reads a mission and does the switching: an orange ring where it starts; walk in and the
// mood eases over (environment manager), you're moved to the spawn point (with a fade if it's far), the mission's assets are
// built while a letterboxed camera rail plays the title and a line of dialogue, then the goal runs (watch or reach) with a small
// mission bar at the top. At the end: a short closing shot, the reward (first time only), the mood eases back and the
// mission's own meshes are released (geometry, materials and textures disposed) once you've moved on.
var MSN = { list: [], byId: {}, cur: null, rings: [], lx: null, lz: null, lingering: [], ext: 0 };
function mVec(v) { return Array.isArray(v) && v.length >= 2 && v.length <= 3 && v.every(function (q) { return typeof q === 'number' && isFinite(q) && Math.abs(q) < 1e6; }) ? v.slice() : null; }
function missionClean(m) {   // keep only what the manager understands; every text stays text (shown with textContent)
  if (!m || typeof m !== 'object' || !/^[a-z0-9_]{3,60}$/i.test(m.missionId || '')) return null;
  var str = function (v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }, c = m.cutscene || {}, g = m.goal || {}, tr = m.trigger || {}, o = m.outro || {};
  var out = { missionId: m.missionId, title: str(m.title, 80) || m.missionId, area: AREAS[m.area] ? m.area : null, relativeTo: PLACES[m.relativeTo] ? m.relativeTo : null,
    trigger: { type: tr.type === 'ring' ? 'ring' : 'none', at: mVec(tr.at) },
    settingOverride: m.settingOverride && typeof m.settingOverride === 'object' ? m.settingOverride : null,
    cutscene: { durationMs: clamp(+c.durationMs || 4500, 1500, 15000), cameraPos: mVec(c.cameraPos), cameraTarget: mVec(c.cameraTarget), dialogue: str(c.dialogue, 240), speaker: str(c.speaker, 40) },
    spawnPoint: mVec(m.spawnPoint), activeAssets: Array.isArray(m.activeAssets) ? m.activeAssets.filter(function (a) { return typeof a === 'string'; }).slice(0, 8) : [],
    assetParams: m.assetParams && typeof m.assetParams === 'object' ? m.assetParams : {},
    goal: { type: ['watch', 'reach'].indexOf(g.type) >= 0 ? g.type : 'none', at: mVec(g.at), radius: clamp(+g.radius || (g.type === 'reach' ? 4 : 30), 1.5, 120), seconds: clamp(+g.seconds || 30, 3, 300), text: str(g.text, 90), away: str(g.away, 90) },
    outro: { title: str(o.title, 60) || 'Mission complete', line: str(o.line, 200) },
    reward: { kc: clamp((m.reward && m.reward.kc) | 0, 0, 25) },
    outfit: m.outfit && Array.isArray(m.outfit.tags) ? { tags: m.outfit.tags.filter(function (t) { return typeof t === 'string' && /^[a-z0-9-]{2,20}$/.test(t); }).slice(0, 6), hint: str(m.outfit.hint, 120) } : null };   // v3.7: a look the mission asks for
  if (!out.area && out.relativeTo) out.area = areaAt(PLACES[out.relativeTo].x).id;
  return out;
}
function missionAdd(raw) { var m = missionClean(raw); if (!m) { if (raw) console.warn('[missions] skipped an entry with no valid missionId'); return; } if (MSN.byId[m.missionId]) MSN.list = MSN.list.filter(function (q) { return q.missionId !== m.missionId; }); MSN.byId[m.missionId] = m; MSN.list.push(m); MSN.ringsDirty = true; }
function missionsLoad() {
  ((STORY && STORY.v36 && STORY.v36.missions) || []).forEach(missionAdd);
  try { fetch('missions.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && Array.isArray(j.missions)) { j.missions.slice(0, 40).forEach(missionAdd); MSN.ext = j.missions.length; } }).catch(function () { }); } catch (e) { }
}
function mPoint(m, v) {   // [x, y, z] or [x, z]: metres from the mission's place (x east, z south, y above the ground), or world coordinates
  if (!v) return null; var x = v[0], y = v.length > 2 ? v[1] : 0, z = v.length > 2 ? v[2] : v[1], P = m.relativeTo && PLACES[m.relativeTo];
  if (P) { x += P.x; z += P.z; return { x: x, z: z, y: Math.max(groundY(x, z), 0) + y }; }
  return { x: x, z: z, y: v.length > 2 ? Math.max(y, groundY(x, z) + 0.3) : Math.max(groundY(x, z), 0) };
}
function npcName(k) { var n = STORY && STORY.npcs && STORY.npcs[k]; return n ? n.name : k; }
// assets a mission can switch on: built while the intro plays, released after
var MISSION_ASSETS = {
  canoe_fleet_group: { build: buildCanoeFleet, unique: true },
  npc_elder_01: { npc: 'kupuna' }   // the Kupuna at Kaimū, already there
};
function assetUse(name, m) {
  var d = MISSION_ASSETS[name]; if (!d) { console.warn('[missions] unknown asset', name); return null; }
  if (d.npc) return npcs[d.npc] ? { name: name, npc: d.npc } : null;
  var o = d.build(m, m.assetParams[name] || {}); if (!o) return null; o.g.userData.noCull = true; scene.add(o.g); return { name: name, obj: o, unique: d.unique };
}
function assetsRelease(list) {
  (list || []).forEach(function (a) {
    if (!a.obj) return; scene.remove(a.obj.g);
    if (a.unique) a.obj.g.traverse(function (o) { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); var mm = o.material; (Array.isArray(mm) ? mm : mm ? [mm] : []).forEach(function (q) { if (q.map && q.map.dispose) q.map.dispose(); if (q.dispose) q.dispose(); }); });
  });
}
function buildCanoeFleet(m, prm) {   // double-hulled sailing canoes (twin hulls, cross beams, a deck, two masts with crab-claw sails)
  var n = clamp((prm.count | 0) || 3, 1, 6), A = mPoint(m, mVec(prm.from) || [175, -10]), B = mPoint(m, mVec(prm.to) || [34, -4]); if (!A || !B) return null;
  var dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L, rx = -fz, rz = fx, face = Math.atan2(fx, fz);
  var g = new THREE.Group(), hullM = new THREE.MeshLambertMaterial({ color: 0x5b3a22 }), deckM = new THREE.MeshLambertMaterial({ color: 0x9c7c52 }), sparM = new THREE.MeshLambertMaterial({ color: 0x4a3420 }), sailM = new THREE.MeshLambertMaterial({ color: 0xd8a266, side: THREE.DoubleSide });
  var hullG = new THREE.CylinderGeometry(0.5, 0.42, 11, 8); hullG.rotateX(Math.PI / 2);
  var endG = new THREE.ConeGeometry(0.46, 1.8, 8); endG.rotateX(Math.PI / 2);
  var beamG = new THREE.BoxGeometry(5, 0.18, 0.24), deckG = new THREE.BoxGeometry(3, 0.12, 4.6), mastG = new THREE.CylinderGeometry(0.07, 0.1, 6.4, 5);
  var sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(-1.3, 5.9); sh.quadraticCurveTo(0.5, 4.5, 2.3, 5.5); sh.lineTo(0, 0); var sailG = new THREE.ShapeGeometry(sh, 6);
  var ships = [], form = [[0, 0], [-15, -11], [-15, 11], [-30, 0], [-30, -20], [-30, 20]];
  for (var i = 0; i < n; i++) {
    var c = new THREE.Group();
    [-2.1, 2.1].forEach(function (sx) {
      var h = new THREE.Mesh(hullG, hullM); h.position.set(sx, 0.35, 0); c.add(h);
      var bow = new THREE.Mesh(endG, hullM); bow.position.set(sx, 0.6, 6.2); bow.rotation.x = -0.35; c.add(bow);
      var st = new THREE.Mesh(endG, hullM); st.position.set(sx, 0.6, -6.2); st.rotation.x = Math.PI + 0.35; c.add(st);
    });
    [-3.6, -1.2, 1.2, 3.6].forEach(function (bz) { var b = new THREE.Mesh(beamG, deckM); b.position.set(0, 0.92, bz); c.add(b); });
    var dk = new THREE.Mesh(deckG, deckM); dk.position.set(0, 1.02, 0); c.add(dk);
    [[-0.9, -1.4], [0.9, 1.8]].forEach(function (q) { var ms = new THREE.Mesh(mastG, sparM); ms.position.set(q[0], 4.1, q[1]); ms.rotation.x = -0.12; c.add(ms);
      var sl = new THREE.Mesh(sailG, sailM); sl.position.set(q[0], 1.1, q[1]); sl.rotation.y = Math.PI / 2 + 0.25; c.add(sl); });
    c.rotation.y = face; g.add(c);
    ships.push({ g: c, ox: form[i][0] * fx + form[i][1] * rx, oz: form[i][0] * fz + form[i][1] * rz, ph: i * 1.7 });
  }
  function place(p, t) { var e = 1 - (1 - p) * (1 - p); ships.forEach(function (s) { var x = A.x + dx * e + s.ox, z = A.z + dz * e + s.oz; s.g.position.set(x, 0.12 + Math.sin(t * 1.3 + s.ph) * 0.12, z); s.g.rotation.z = Math.sin(t * 1.1 + s.ph) * 0.04; s.g.rotation.x = Math.sin(t * 0.9 + s.ph) * 0.03; }); }
  place(0, 0);
  return { g: g, ships: ships, tick: place, focus: function (p) { var e = 1 - (1 - p) * (1 - p); return { x: A.x + dx * e, y: 1.5, z: A.z + dz * e }; } };
}
function missionRingsTick() {
  if (MSN.ringsDirty || !MSN.ringsBuilt) { MSN.ringsDirty = false; MSN.ringsBuilt = true;
    MSN.list.forEach(function (m) { if (m.trigger.type !== 'ring' || MSN.rings.some(function (r) { return r.id === m.missionId; })) return; var p = mPoint(m, m.trigger.at); if (!p) return; var fs = freeSpot(p.x, p.z);
      MSN.rings.push({ id: m.missionId, x: fs.x, z: fs.z, area: areaAt(fs.x).id, m: ringMake(0xff8a4c, 1.8), was: true, cool: 0 }); }); }
  var A = areaAt(px).id, moved = MSN.lx == null ? 99 : Math.hypot(px - MSN.lx, pz - MSN.lz); MSN.lx = px; MSN.lz = pz;
  for (var i = 0; i < MSN.rings.length; i++) {
    var r = MSN.rings[i], live = !MSN.cur && r.area === A && !!MSN.byId[r.id], inside = live && dist(px, pz, r.x, r.z) < r.m.r; r.live = live;
    if (inside && !r.was && moved < 1.5 && !cs && Date.now() > (MSN.coolUntil || 0)) { r.was = true; missionStart(r.id); return; }
    r.was = inside;
  }
}
function missionStart(id) {
  var m = MSN.byId[id]; if (!m || MSN.cur || cs || blocked()) return false;
  if (m.outfit && m.outfit.tags.length && typeof outfitHas === 'function' && !outfitHas(m.outfit.tags)) { toast(m.outfit.hint || ('This mission asks for a ' + m.outfit.tags.join(' or ') + ' look: Bag → Wardrobe.')); return false; }   // v3.7
  var C = MSN.cur = { m: m, phase: 'intro', prog: 0, t: 0, assets: [] };
  if (m.settingOverride) envPush(m.settingOverride);
  var go = function () {
    m.activeAssets.forEach(function (n) { var a = assetUse(n, m); if (a) C.assets.push(a); });   // built now, behind the intro
    missionIntro(m);
  };
  var sp = mPoint(m, m.spawnPoint);
  if (sp && dist(px, pz, sp.x, sp.z) > 8) fadeSwap(function () { var tg = mPoint(m, m.cutscene.cameraTarget); teleport({ x: sp.x, z: sp.z, face: tg ? Math.atan2(tg.x - sp.x, tg.z - sp.z) : heading }); }, go);
  else go();
  return true;
}
function missionIntro(m) {
  var c = m.cutscene, dur = c.durationMs / 1000, cp = mPoint(m, c.cameraPos), ct = mPoint(m, c.cameraTarget), shots;
  if (!cp || !ct) { var F = { x: px, z: pz, y: groundY(px, pz), a: heading }; cp = framePoint(F, [3.4, 1.8, 5.2]); ct = framePoint(F, [0, 1.8, 0]); }
  var mid = { x: cp.x + (ct.x - cp.x) * 0.1, y: cp.y + (ct.y - cp.y) * 0.1, z: cp.z + (ct.z - cp.z) * 0.1 }, end = { x: cp.x + (ct.x - cp.x) * 0.2, y: cp.y + (ct.y - cp.y) * 0.2, z: cp.z + (ct.z - cp.z) * 0.2 };
  var who = c.speaker ? npcName(c.speaker) : '';
  if (c.dialogue) shots = [{ camAbs: { from: cp, to: mid, look: ct, dur: dur * 0.42 }, title: m.title, sub: 'Mission', wait: dur * 0.42 }, { camAbs: { from: mid, to: end, look: ct, dur: dur * 0.58 }, who: who, text: c.dialogue, wait: dur * 0.58 }];
  else shots = [{ camAbs: { from: cp, to: end, look: ct, dur: dur }, title: m.title, sub: 'Mission', wait: dur }];
  playShots(shots, function () { if (MSN.cur && MSN.cur.m === m) { MSN.cur.phase = 'play'; MSN.cur.t = 0; } }, null, 'mission');
}
function missionHud(title, text, p) {
  var el = $('mission'); if (!el) return; if (!title) { el.hidden = true; return; }
  el.hidden = false; el.querySelector('.mt').textContent = title; el.querySelector('.mg').textContent = text || ''; el.style.setProperty('--p', Math.round(clamp(p || 0, 0, 1) * 100) + '%');
}
function missionTick(dt) {
  var C = MSN.cur; if (!C) { missionRingsTick(); return; }
  if (C.phase !== 'play') return;
  var m = C.m, g = m.goal, A = areaAt(px).id, txt = g.text || m.title; C.t += dt;
  if (m.area && A !== m.area) { missionEnd('Mission stopped: you left the area.'); return; }
  if (g.type === 'watch' || g.type === 'reach') {
    var p = C.goal || (C.goal = mPoint(m, g.at) || { x: px, z: pz }), d = dist(px, pz, p.x, p.z);
    if (C.d0 == null) C.d0 = Math.max(d, g.radius + 1);
    if (g.type === 'watch') { if (d > g.radius * 4) { missionEnd('Mission stopped: you walked away.'); return; } if (d <= g.radius) C.prog = Math.min(1, C.prog + dt / g.seconds); else txt = g.away || 'Head back'; }
    else C.prog = d <= g.radius ? 1 : clamp(1 - (d - g.radius) / C.d0, 0, 0.99);
  } else C.prog = 1;
  missionHud(m.title, txt, C.prog);
  if (C.prog >= 1) missionComplete();
}
function missionAssetsTick(dt) {
  MSN.tt = (MSN.tt || 0) + dt; var C = MSN.cur;
  if (C) C.assets.forEach(function (a) { if (a.obj && a.obj.tick) a.obj.tick(C.prog, MSN.tt); });
  for (var i = MSN.lingering.length - 1; i >= 0; i--) {   // finished missions: their meshes stay until you've moved on, then go
    var L = MSN.lingering[i]; L.t += dt; L.assets.forEach(function (a) { if (a.obj && a.obj.tick) a.obj.tick(1, MSN.tt); });
    if (L.t > 45 || areaAt(px).id !== L.area || (L.x != null && dist(px, pz, L.x, L.z) > 160)) { assetsRelease(L.assets); MSN.lingering.splice(i, 1); }
  }
}
var _targetPos36 = targetPos; targetPos = function () { var C = MSN.cur; if (C && C.phase === 'play' && C.goal && C.m.goal.type === 'reach') return C.goal; return _targetPos36(); };   // a reach goal gets the gold beam
function missionComplete() {
  var C = MSN.cur, m = C.m; C.phase = 'outro'; missionHud(null);
  var rec = save.v36.missions[m.missionId] || (save.v36.missions[m.missionId] = { done: 0 }), first = !rec.done; rec.done++; rec.day = save.day | 0;
  var kc = m.reward.kc; if (first && kc > 0) save.coins += kc; persist(); refreshHUD();
  var foc = null; C.assets.forEach(function (a) { if (!foc && a.obj && a.obj.focus) foc = a.obj.focus(1); });
  var shots = [];
  if (foc) { var F = { x: px, z: pz, y: groundY(px, pz), a: Math.atan2(foc.x - px, foc.z - pz) }, from = framePoint(F, [2.2, 2.6, -4.5]), to = framePoint(F, [1.4, 2.9, -3.2]); shots.push({ camAbs: { from: from, to: to, look: foc, dur: 2.8 }, title: m.outro.title, sub: m.title + (first && kc ? ' · +' + kc + ' KC' : ''), wait: 2.8 }); }
  else shots.push({ cam: { at: 'player', from: [2.6, 1.8, 4.4], to: [-2.2, 2.2, 5], look: [0, 1.8, 0], dur: 2.6 }, title: m.outro.title, sub: m.title + (first && kc ? ' · +' + kc + ' KC' : ''), wait: 2.6 });
  if (m.outro.line) shots.push({ text: m.outro.line, wait: 2.4 });
  playShots(shots, function () { missionFinish(C); }, null, 'mission');
}
function missionFinish(C) {
  envPop(2500); if (MSN.cur === C) MSN.cur = null; MSN.coolUntil = Date.now() + 8000;
  var g = C.goal; MSN.lingering.push({ assets: C.assets, t: 0, area: C.m.area || areaAt(px).id, x: g ? g.x : px, z: g ? g.z : pz });
}
function missionEnd(msg) { var C = MSN.cur; if (!C) return; MSN.cur = null; missionHud(null); envPop(2000); toast(msg); assetsRelease(C.assets); MSN.coolUntil = Date.now() + 4000; }
var _nextShot36 = nextShot; nextShot = function () {   // camAbs: a shot's camera rail in world coordinates (from → to, looking at a point)
  _nextShot36(); if (!cs || cs.i < 0) return; var s = cs.shots[cs.i]; if (s && s.camAbs) { var c = s.camAbs; cs.cam = { from: c.from, to: c.to || c.from, look: c.look, dur: c.dur || 2 }; }
};

missionsLoad();

// debug hooks (only with ?debug)
DEBUG_EXTRA.push({   // v3.6 environment, interiors, missions, culling, look
    env: function () { return { k: ENV.k, want: ENV.want, hour: ENV.cfg ? ENV.cfg.hour : null, weather: ENV.cfg ? ENV.cfg.weather : null, near: ENV.cfg ? ENV.cfg.near : null, far: ENV.cfg ? ENV.cfg.far : null, vis: visTod(), tod: save.tod, ik: ENV.ik, flash: ENV.flash, rain: envRain(), dur: ENV.dur }; },
    envPush: envPush, envPop: envPop, envBolt: function () { ENV.nextBolt = 0; },
    missionIds: function () { return MSN.list.map(function (m) { return m.missionId; }); }, missionDef: function (id) { return MSN.byId[id] || null; },
    missionRings: function () { missionRingsTick(); return MSN.rings.map(function (r) { return { id: r.id, x: r.x, z: r.z, area: r.area, live: !!r.live }; }); },
    missionStart: missionStart, missionAdd: missionAdd, missionClean: missionClean, mPoint: function (id, v) { return mPoint(MSN.byId[id], v); },
    mission: function () { var C = MSN.cur; return C ? { id: C.m.missionId, phase: C.phase, prog: C.prog, assets: C.assets.map(function (a) { return a.name; }), ships: C.assets.reduce(function (n, a) { return n + (a.obj && a.obj.ships ? a.obj.ships.length : 0); }, 0), hud: !$('mission').hidden, hudText: $('mission').innerText } : null; },
    missionProg: function (p) { if (MSN.cur) MSN.cur.prog = p; }, lingering: function () { return MSN.lingering.length; }, missionRecord: function (id) { return save.v36.missions[id] || null; },
    cull: function () { return { ready: CULL.ready, groups: Object.keys(CULL.groups).length, list: CULL.list.length, hidden: CULL.hidden }; },
    fading: function () { return FADE.on; }, fadeSwap: fadeSwap, doors: function () { return DOORS.list ? DOORS.list.map(function (d) { return { id: d.id, x: d.x, z: d.z, live: !!d.live }; }) : null; },
    look: function () { return { film: GLOW.film, composer: !!GLOW.composer, failed: GLOW.failed, glowSave: save.v36.glow, filmSave: save.v36.film }; }
  });
