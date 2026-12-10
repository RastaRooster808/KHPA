/* ============================== v4.0 MORE MISSIONS (collect, route, watch from a distance) ============================== */
// The v3.6 Mission Manager learns three things, so story.js and missions.json can describe more missions like "Dawn at the Black
// Sand Cove": goal type 'collect' (pick up `count` things a mission asset scatters, with an optional time limit; `toCenter` sends
// them to the Zero-Waste Center), goal type 'route' (walk to each point in turn; each point can carry a line), and for 'watch',
// `minDist` (no closer than this) and `atAsset` (watch what an asset built, like a resting honu). A mission can name a field note
// (`note`) that opens after the first finish. New assets: ghost_nets, beach_rubbish, honu_basking.
var _missionClean40 = missionClean; missionClean = function (m) {
  var out = _missionClean40(m); if (!out) return out; var g = (m && m.goal) || {}, str = function (v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; };
  if (g.type === 'collect') out.goal = { type: 'collect', count: clamp((g.count | 0) || 5, 1, 20), limit: +g.seconds > 0 ? clamp(+g.seconds, 20, 600) : 0, text: str(g.text, 90), fail: str(g.fail, 120), toCenter: !!g.toCenter, radius: 4 };
  if (g.type === 'route' && Array.isArray(g.points)) {
    var pts = g.points.slice(0, 8).map(function (q) { return q && { at: mVec(q.at), line: str(q.line, 240) }; }).filter(function (q) { return q && q.at; });
    out.goal = pts.length ? { type: 'route', points: pts, radius: clamp(+g.radius || 4, 2, 12), text: str(g.text, 90), speaker: str(g.speaker, 40) } : { type: 'none' };
  }
  if (out.goal.type === 'watch') { if (+g.minDist > 0) out.goal.minDist = clamp(+g.minDist, 1, 20); if (typeof g.atAsset === 'string') out.goal.atAsset = g.atAsset; out.goal.close = str(g.close, 90); }
  out.note = typeof m.note === 'string' && NOTES[m.note] ? m.note : null;
  return out;
};
((STORY && STORY.v36 && STORY.v36.missions) || []).forEach(missionAdd);   // again, now that the new goal types are understood

/* ---- the new assets ---- */
function msnSpots(m, prm, n, lo, hi) {   // n open spots on the beach near prm.near, at least 4 m apart
  var c = mPoint(m, mVec(prm.near) || [0, 0]) || { x: px, z: pz }, R = clamp(+prm.spread || 40, 10, 120), out = [];
  for (var t = 0; t < 600 && out.length < n; t++) {
    var a = t * 2.399 + (prm.seed || 0), r = 4 + (t % 50) * R / 50, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, h = groundY(x, z);
    if (h < lo || h > hi || !walkable(x, z) || out.some(function (q) { return dist(q.x, q.z, x, z) < 4; })) continue; out.push({ x: x, z: z });
  }
  return out;
}
function buildPieces(m, prm, kind) {
  var n = clamp((prm.count | 0) || (m.goal.count | 0) || 5, 1, 20), spots = msnSpots(m, prm, n, 0.8, +prm.maxH || 6), g = new THREE.Group(), pieces = [];
  var L = function (c) { return new THREE.MeshLambertMaterial({ color: c, emissive: 0x14120f }); };
  var netG = new THREE.SphereGeometry(0.75, 9, 7), netM = new THREE.MeshLambertMaterial({ color: 0x2a8a7a, wireframe: true }), net2 = L(0x1f6a5f), flG = new THREE.SphereGeometry(0.15, 8, 6), flM = L(0xe8742a);
  var botG = new THREE.CylinderGeometry(0.1, 0.12, 0.42, 8), canG = new THREE.CylinderGeometry(0.09, 0.09, 0.18, 8), bagG = new THREE.SphereGeometry(0.3, 8, 6), ropeG = new THREE.TorusGeometry(0.32, 0.07, 6, 14);
  var looks = [['plastic bottle', botG, L(0xcfe2e6)], ['plastic bag', bagG, L(0xf2f0ea)], ['can', canG, L(0xb8bcc2)], ['tangled rope', ropeG, L(0x2f8a5a)], ['bottle cap pile', canG, L(0x2f6fae)], ['foam cup', botG, L(0xf6f2e8)]];
  spots.forEach(function (q, i) {
    var p = new THREE.Group(); p.position.set(q.x, groundY(q.x, q.z), q.z); p.rotation.y = i * 1.9; g.add(p); var name;
    if (kind === 'nets') { var a = new THREE.Mesh(netG, netM); a.scale.set(1.3, 0.42, 0.9); a.position.y = 0.3; p.add(a); var b = new THREE.Mesh(netG, net2); b.scale.set(1.1, 0.33, 0.75); b.position.y = 0.24; p.add(b);
      for (var f = 0; f < 3; f++) { var fl = new THREE.Mesh(flG, flM); fl.position.set(-0.7 + f * 0.7, 0.42, (f % 2 ? 0.3 : -0.3)); p.add(fl); } name = 'ghost net'; }
    else { var lk = looks[i % looks.length], o = new THREE.Mesh(lk[1], lk[2]); o.position.y = lk[1] === bagG ? 0.28 : 0.15; if (lk[1] === botG || lk[1] === canG) o.rotation.z = Math.PI / 2; if (lk[1] === ropeG) o.rotation.x = Math.PI / 2; p.add(o); name = lk[0]; }
    pieces.push({ x: q.x, z: q.z, g: p, on: true, name: name });
  });
  var c = spots[0] || { x: px, z: pz };
  return { g: g, pieces: pieces, tick: function (pr, t) { pieces.forEach(function (pc, i) { if (pc.on) pc.g.position.y = groundY(pc.x, pc.z) + Math.sin(t * 2 + i) * 0.03; }); }, focus: function () { var on = pieces.filter(function (p) { return p.on; })[0] || pieces[0] || c; return { x: on.x, y: groundY(on.x, on.z) + 0.6, z: on.z }; } };
}
function buildHonuRest(m, prm) {   // a green sea turtle resting on the sand, facing the sea
  var s = msnSpots(m, { near: prm.near, spread: prm.spread || 30, seed: 3 }, 1, 0.8, 3)[0] || mPoint(m, mVec(prm.near) || [0, 0]); if (!s) return null;
  var g = new THREE.Group(), y = groundY(s.x, s.z), L = function (c) { return new THREE.MeshLambertMaterial({ color: c, emissive: 0x0c0a06 }); };
  var hon = new THREE.Group(); hon.position.set(s.x, y + 0.05, s.z); hon.rotation.y = +prm.face || 0; g.add(hon);
  var shell = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 8), L(0x5a4a2a)); shell.scale.set(1, 0.42, 1.25); shell.position.y = 0.22; hon.add(shell);
  var belly = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 6), L(0xd8c89a)); belly.scale.set(1, 0.2, 1.2); belly.position.y = 0.1; hon.add(belly);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), L(0x6b7a4a)); head.scale.set(1, 0.85, 1.3); head.position.set(0, 0.2, 0.78); hon.add(head);
  [[0.55, 0.35, 0.5], [-0.55, 0.35, -0.5], [0.4, -0.5, 0.3], [-0.4, -0.5, -0.3]].forEach(function (q) { var fl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.22), L(0x6b7a4a)); fl.position.set(q[0], 0.08, q[1]); fl.rotation.y = q[2]; hon.add(fl); });
  return { g: g, honu: hon, tick: function (pr, t) { head.position.y = 0.2 + Math.max(0, Math.sin(t * 0.4)) * 0.04; }, focus: function () { return { x: s.x, y: y + 0.4, z: s.z }; } };
}
MISSION_ASSETS.ghost_nets = { build: function (m, prm) { return buildPieces(m, prm, 'nets'); }, unique: true };
MISSION_ASSETS.beach_rubbish = { build: function (m, prm) { return buildPieces(m, prm, 'mixed'); }, unique: true };
MISSION_ASSETS.honu_basking = { build: buildHonuRest, unique: true };

/* ---- running the new goals ---- */
function msnPieces(C) { var out = []; (C.assets || []).forEach(function (a) { if (a.obj && a.obj.pieces) out = out.concat(a.obj.pieces); }); return out; }
function msnRing(C, on, x, z) { if (!C.ring) { if (!on) return; C.ring = ringMake(0xffd34d, 1.6); } glowRing(C.ring, on, x, z, 1.1, MSN.tt || 0); }
var _missionTick40 = missionTick; missionTick = function (dt) {
  var C = MSN.cur; if (!C || C.phase !== 'play') { if (C && C.ring && C.phase !== 'play') msnRing(C, false); return _missionTick40(dt); }
  var m = C.m, g = m.goal, special = g.type === 'collect' || g.type === 'route' || (g.type === 'watch' && (g.minDist || g.atAsset));
  if (!special) return _missionTick40(dt);
  if (m.area && areaAt(px).id !== m.area) { msnRing(C, false); missionEnd('Mission stopped: you left the area.'); return; }
  C.t += dt; var txt = g.text || m.title;
  if (g.type === 'collect') {
    var P = msnPieces(C), got = P.filter(function (p) { return !p.on; }).length, need = Math.min(g.count, P.length || g.count); C.got = got; C.prog = need ? got / need : 1; txt += ' · ' + got + '/' + need;
    if (g.limit) { var left = g.limit - C.t; txt += ' · ' + Math.max(0, Math.ceil(left)) + ' s'; if (left <= 0 && got < need) { missionEnd(g.fail || 'Out of time: the tide came in. Try again from the orange ring.'); return; } }
  } else if (g.type === 'route') {
    var pts = C.pts || (C.pts = g.points.map(function (q) { var p = mPoint(m, q.at), fs = freeSpot(p.x, p.z); return { x: fs.x, z: fs.z, line: q.line }; })), i = C.ri || 0, cur = pts[i];
    if (cur) { C.goal = cur; msnRing(C, !cs, cur.x, cur.z);
      if (dist(px, pz, cur.x, cur.z) <= g.radius && !cs) { C.ri = i + 1; msnRing(C, false);
        if (cur.line) playShots([{ cam: { at: 'player', from: [2.4, 2, 4.2], to: [-1.6, 2.3, 4.8], look: [0, 1.6, 0], dur: 4.6 }, who: g.speaker ? npcName(g.speaker) : '', text: cur.line, wait: 4.6 }], null, null, 'mission'); } }
    C.prog = Math.min(1, (C.ri || 0) / pts.length); txt += ' · ' + (C.ri || 0) + '/' + pts.length;
    if (C.prog >= 1 && cs) { missionHud(m.title, txt, C.prog); return; }   // the last line plays first
  } else {   // watch, from a distance, maybe at what an asset built
    var foc = null; if (g.atAsset) C.assets.forEach(function (a) { if (!foc && a.name === g.atAsset && a.obj && a.obj.focus) foc = a.obj.focus(0); });
    var q = C.goal || (C.goal = foc || mPoint(m, g.at) || { x: px, z: pz }), d = dist(px, pz, q.x, q.z);
    if (d > g.radius * 4) { missionEnd('Mission stopped: you walked away.'); return; }
    if (g.minDist && d < g.minDist) txt = g.close || ('Too close: stay ' + g.minDist + ' m away');
    else if (d <= g.radius) C.prog = Math.min(1, C.prog + dt / g.seconds); else txt = g.away || 'Head back';
  }
  missionHud(m.title, txt, C.prog);
  if (C.prog >= 1) { msnRing(C, false); missionComplete(); }
};
var _missionComplete40 = missionComplete; missionComplete = function () {
  var C = MSN.cur, m = C && C.m;
  if (m && m.goal.type === 'collect' && m.goal.toCenter && save.v40) { var P = msnPieces(C), n = P.filter(function (p) { return !p.on; }).length, nets = P.filter(function (p) { return !p.on && p.name === 'ghost net'; }).length;
    save.v40.loads += Math.max(1, Math.ceil(n / 4)); save.v40.nets += nets; persist(); setTimeout(function () { toast('The Kingdom truck takes ' + n + ' piece' + (n === 1 ? '' : 's') + ' to the Zero-Waste Center in Hilo'); }, 3200); }
  return _missionComplete40();
};
var _missionFinish40 = missionFinish; missionFinish = function (C) {
  if (C.ring) msnRing(C, false); _missionFinish40(C);
  var rec = save.v36.missions[C.m.missionId]; if (C.m.note && rec && rec.done === 1) setTimeout(function () { if (!cs && !blocked()) openNote(C.m.note); }, 500);
};
var _missionEnd40 = missionEnd; missionEnd = function (msg) { var C = MSN.cur; if (C && C.ring) msnRing(C, false); return _missionEnd40(msg); };
var _targetPos40 = targetPos; targetPos = function () {   // the gold beam: the next route point, or the nearest thing left to pick up
  var C = MSN.cur; if (C && C.phase === 'play') {
    if (C.m.goal.type === 'route' && C.goal) return C.goal;
    if (C.m.goal.type === 'collect') { var best = null, bd = 1e9; msnPieces(C).forEach(function (p) { if (p.on) { var d = dist(px, pz, p.x, p.z); if (d < bd) { bd = d; best = p; } } }); if (best) return { x: best.x, z: best.z }; }
  }
  return _targetPos40();
};
var _v30Consider40m = v30Consider; v30Consider = function (A, consider) {
  _v30Consider40m(A, consider); var C = MSN.cur; if (!C || C.phase !== 'play' || C.m.goal.type !== 'collect') return;
  msnPieces(C).forEach(function (p) { if (p.on) consider('msnPick', p, p.x, p.z, 2.8, 0.35, 'Hold F to pick up the ' + p.name); });
};
var _v30Act40m = v30Act; v30Act = function (t) { if (t.type === 'msnPick') { var p = t.obj; if (p.on) { p.on = false; p.g.visible = false; } return true; } return _v30Act40m(t); };
ACT_VERB.msnPick = 'Pick up';
DEBUG_EXTRA.push({ msnGoal: function () { var C = MSN.cur; return C && C.goal ? { x: C.goal.x, z: C.goal.z } : null; }, msnPick: function (i) { var C = MSN.cur, P = C ? msnPieces(C) : []; if (P[i] && P[i].on) { P[i].on = false; P[i].g.visible = false; return true; } return false; }, msnPieces: function () { var C = MSN.cur; return C ? msnPieces(C).map(function (p) { return { x: p.x, z: p.z, on: p.on, name: p.name }; }) : []; }, msnRoute: function () { var C = MSN.cur; return C && C.pts ? { i: C.ri || 0, pts: C.pts } : null; } });
