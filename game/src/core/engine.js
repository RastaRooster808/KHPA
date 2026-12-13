/* Explore the ʻĀina: Puna, Hilo, Honokaʻa, Kīlauea + Ka Lae prototype (v5.0)
 * BUILT FILE (v3.7): game/puna.js is joined from game/src/ (order in src/manifest.txt) by tools/assemble.py. Edit the src files, then run it.
 * Terrain is synthetic and stylised (not USGS elevation data, not to scale). See README provenance register.
 * Story text, characters and cutscenes live in story.js. Kula Mele games live in kula-mele.js; Honoliʻi Surf in honolii-surf.js;
 * the Dramalani Chicken Run (Honokaʻa) in chicken-run.js; v2.5: area music in area-music.js, the reef snorkel in reef-snorkel.js, moa battles in moa-battle.js.
 * Sections: helpers · areas & terrain · scene · places & buildings · world objects · NPCs · state · HUD · documents ·
 *           reading room · Kula Mele bridge · story & cutscenes · minimap · touch · input · interaction · loop · debug
 */
(function () {
'use strict';
var STORY = window.KHPA_STORY || null;
var IS_TOUCH = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;

/* ============================== HELPERS ============================== */
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function dist(a, b, c, d) { return Math.hypot(a - c, b - d); }
function $(id) { return document.getElementById(id); }
function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
// Seeded RNG: the same seed always produces the same world.
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
var rng = mulberry32(1337);
// Facing angle a: forward = (sin a, cos a); right = (-cos a, sin a).
function fwdOf(a) { return { x: Math.sin(a), z: Math.cos(a) }; }
function rightOf(a) { return { x: -Math.cos(a), z: Math.sin(a) }; }
// v4.8 splines for the camera: a Catmull-Rom curve through points {x, y, z} with chord-length knots (Barry-Goldman), walked by
// distance along the chords. Chord-length knots keep the speed even through each point, however different the legs' lengths.
function crKnot(a, b) { return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1e-6; }
function crPath(pts, u) {
  var n = pts.length; if (n < 2) return { x: pts[0].x, y: pts[0].y, z: pts[0].z }; u = Math.max(0, Math.min(1, u));
  var L = [0], tot = 0; for (var i = 1; i < n; i++) { tot += crKnot(pts[i - 1], pts[i]); L.push(tot); }
  var s = u * tot, k = 0; while (k < n - 2 && s > L[k + 1]) k++;
  var P1 = pts[k], P2 = pts[k + 1], P0 = pts[k - 1] || { x: 2 * P1.x - P2.x, y: 2 * P1.y - P2.y, z: 2 * P1.z - P2.z }, P3 = pts[k + 2] || { x: 2 * P2.x - P1.x, y: 2 * P2.y - P1.y, z: 2 * P2.z - P1.z };
  var t1 = L[k], t2 = L[k + 1], t0 = t1 - crKnot(P0, P1), t3 = t2 + crKnot(P2, P3), t = s, out = {};
  ['x', 'y', 'z'].forEach(function (c) {
    var a1 = ((t1 - t) * P0[c] + (t - t0) * P1[c]) / (t1 - t0), a2 = ((t2 - t) * P1[c] + (t - t1) * P2[c]) / (t2 - t1), a3 = ((t3 - t) * P2[c] + (t - t2) * P3[c]) / (t3 - t2);
    var b1 = ((t2 - t) * a1 + (t - t0) * a2) / (t2 - t0), b2 = ((t3 - t) * a2 + (t - t1) * a3) / (t3 - t1);
    out[c] = ((t2 - t) * b1 + (t - t1) * b2) / (t2 - t1);
  });
  return out;
}
function ease5(t) { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (t * 6 - 15) + 10); }   // smootherstep: no jolt at either end
function angLerp(a, b, t) { var d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
function distToSeg(px_, pz_, ax, az, bx, bz) { var vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz, t = l2 ? clamp(((px_ - ax) * vx + (pz_ - az) * vz) / l2, 0, 1) : 0; return dist(px_, pz_, ax + vx * t, az + vz * t); }
function distToLine(x, z, pts) { var m = 1e9; for (var i = 1; i < pts.length; i++) m = Math.min(m, distToSeg(x, z, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return m; }

/* ============================== AREAS & TERRAIN ============================== */
// Puna: east coast on the right, land rising to the west, a lava field across the south (world = local coordinates).
function punaCoastX(z) { return 230 + 25 * Math.sin(z * 0.012) + 12 * Math.sin(z * 0.037); }
function punaH(x, z) {
  var h = (punaCoastX(z) - x) * 0.12;
  if (h > -3) h += Math.sin(x * 0.03) * Math.cos(z * 0.025) * 2.2 + Math.sin(x * 0.07 + z * 0.05) * 0.9;
  return h;
}
function punaLava(x, z) { return z > 110 + 25 * Math.sin(x * 0.02) && punaH(x, z) > 0.8; }
// Kaimū: on the 1990 lava coast at Kalapana, with a new black sand beach
var KAIMU = findGround(206, 112, function (x, z) { var h = punaH(x, z); return h > 2.6 && h < 6 && punaLava(x, z); });
function nearKaimu(x, z, d) { return dist(x, z, KAIMU[0], KAIMU[1]) < d; }

// Hilo (local coordinates; world x = local x + HILO_OX). Bay to the north, land rising inland, Wailuku River to the west.
var HILO_OX = 4000, MOKUOLA_L = { x: 175, z: -110 };
function bayZ(x) { return -120 + 0.0016 * x * x; }
function riverX(z) { return -150 + 12 * Math.sin(z * 0.015); }
function hiloH(x, z) {
  var h = (z - bayZ(x)) * 0.09;
  if (h > -3) h += Math.sin(x * 0.035) * Math.cos(z * 0.03) * 1.4 + Math.sin(x * 0.08 + z * 0.06) * 0.5;
  var dx = Math.abs(x - riverX(z));
  if (z > bayZ(x) - 10) { if (dx < 7) h = Math.min(h, -1.4); else if (dx < 15) { var t = (dx - 7) / 8; h = Math.min(h, h * t - 1.4 * (1 - t)); } }
  var dm = dist(x, z, MOKUOLA_L.x, MOKUOLA_L.z); if (dm < 16) h = Math.max(h, 3.2 * (1 - (dm / 16) * (dm / 16)));
  return h;
}
var WB_Z = -40, WB_X = riverX(WB_Z), WB_H = Math.min(hiloH(WB_X + 17, WB_Z), hiloH(WB_X - 17, WB_Z));   // Wailuku River bridge
var KINS_DECK = null;   // v2.8: the Kins Lei gym floor and its ramp (local Hilo coordinates)
function hiloDeck(x, z) {
  if (Math.abs(z - WB_Z) < 3 && Math.abs(x - WB_X) < 17) return WB_H;
  if (KINS_DECK && Math.abs(x - KINS_DECK.x) < 16 && Math.abs(z - KINS_DECK.z) < 16) { var K = KINS_DECK, dx = x - K.x, dz = z - K.z, f = dx * K.s + dz * K.c, r = -dx * K.c + dz * K.s;
    if (Math.abs(r) < K.hw && Math.abs(f) < K.hd) return K.y; if (Math.abs(r) < 2.6 && f >= K.hd && f < K.hd + K.ramp) return K.y - (f - K.hd) / K.ramp * K.drop; }
  if (Math.abs(x - MOKUOLA_L.x) < 2.5 && z > -100 && z < -58) return 1.7;   // footbridge to Mokuola
  return null;
}

// Honokaʻa (local coordinates; world x = local x + HON_OX). Hāmākua sea cliffs to the north, the town on the plateau,
// and a cove below the lookout where a trail reaches the shore.
var HON_OX = 8000, COVE_X = 60;
function cliffZ(x) { return -140 + 18 * Math.sin(x * 0.012) + 8 * Math.sin(x * 0.035); }
function honH0(x, z) {
  var d = z - cliffZ(x);
  if (d < 0) return Math.max(-8, d * 0.15);                       // sea
  var cove = Math.exp(-Math.pow((x - COVE_X) / 32, 2));
  var cliffH = 1 + 27 * smooth(d / 16);                             // steep sea cliff
  var rampH = Math.min(28, 0.9 + d * 0.36);                         // the trail slope down into the cove
  var h = cliffH + (rampH - cliffH) * cove;
  if (d > 16) h += (d - 16) * 0.035;                                // plateau rises gently inland
  return h + Math.sin(x * 0.05) * Math.cos(z * 0.04) * 0.6;
}

// Kīlauea summit (local coordinates; world x = local x + VOL_OX). Stylised, not to scale: a caldera with
// Halemaʻumaʻu inside it and ʻōhiʻa forest around the rim. Players stay behind the rim railing.
var VOL_OX = 12000, VOL_C = { x: 0, z: -70 }, VOL_R = 120, HMM = { x: -24, z: -92 }, HMM_R = 40;
function volH(x, z) {
  var r = dist(x, z, VOL_C.x, VOL_C.z), base = 22 + (z - VOL_C.z) * 0.012 + Math.sin(x * 0.04) * Math.cos(z * 0.035) * 1.2;
  if (r > VOL_R) return base + Math.min(5, (r - VOL_R) * 0.03);
  var h = base + (-26 - base) * smooth((VOL_R - r) / 16);                                   // caldera wall, then floor
  var rc = dist(x, z, HMM.x, HMM.z); if (rc < HMM_R) h += (-60 - h) * smooth((HMM_R - rc) / 12);   // Halemaʻumaʻu
  return h;
}
// v2.3 Ka Lae (South Point), Chapter 4 (local coordinates; world x = local x + KAL_OX). Stylised, not to scale: a grass plain that
// slopes down to low sea cliffs around a rounded point (the sea is to the south, -z, and on both sides).
var KAL_OX = 20000;
function kalCoast(x) { return -170 + 0.0032 * x * x; }
function kalH(x, z) {
  var d = z - kalCoast(x), n = 0.7 * Math.sin(x * 0.031) * Math.cos(z * 0.027) + 0.35 * Math.sin(x * 0.11 + z * 0.07);
  if (d < 0) return Math.max(-14, -3 + d * 0.08);
  var land = 9 + Math.min(d, 320) * 0.028 + n;
  return gsbH(x, z, -3 + (land + 3) * smooth(d / 4.5));   // low cliffs at the water; v3.1 the green sand cove
}
// v3.1 Papakōlea (Green Sand Beach), east of the point: a cove cut into the old cone of Puʻu Mahana, its sand floor open to the
// sea on one side, steep tuff walls around the rest and a trail down the north wall. Stylised, not to scale.
var GSB = { x: 214, z: 2, R: 24, sx: 0.82, sz: -0.57, tx: 0.57, tz: 0.82 };
function gsbH(x, z, h) {
  var dx = x - GSB.x, dz = z - GSB.z, r = Math.hypot(dx, dz); if (r > GSB.R + 18) return h;
  var s = dx * GSB.sx + dz * GSB.sz, face = r > 0.01 ? s / r : 0, along = r > 0.01 ? (dx * GSB.tx + dz * GSB.tz) / r : 0;
  var floor = Math.max(-4, 1.4 - Math.max(0, s) * 0.11);                 // the sand slopes down into the water on the sea side
  var ramp = along > 0.94 && r > GSB.R - 5 ? floor + (h - floor) * clamp((r - (GSB.R - 5)) / 22, 0, 1) : null;   // the trail down
  if (r < GSB.R) return ramp !== null ? Math.min(ramp, h) : floor;
  var wall = clamp((0.3 - face) / 0.5, 0, 1) * (ramp !== null ? 0 : 1), bump = r < GSB.R + 4 ? smooth((r - GSB.R) / 4) : 1 - smooth((r - GSB.R - 4) / 14);
  var rim = h + (15 - h) * bump * wall;
  return ramp !== null ? Math.min(ramp, h) : Math.max(h, rim);
}
// v3.1 Kona (local coordinates; world x = local x + KONA_OX). Stylised, not to scale: Kailua Bay curves into the shore (the sea is to
// the south, -z), a sand beach and Aliʻi Drive along it, the town behind, then dry grass and old ʻaʻā flows rising toward Hualālai.
// The Kailua Pier runs out into the bay; the kart track sits on a levelled pad inland.
var KONA_OX = 24000, KPIER = { x: -60, w: 3.2, len: 52, y: 1.9 }, KART = { x: 115, z: 150, w: 78, d: 46, y: 0 };
function konaCoast(x) { return -40 + 38 * Math.exp(-Math.pow(x / 85, 2)) + 6 * Math.sin(x * 0.013); }
function konaH0(x, z) {
  var d = z - konaCoast(x), n = 0.5 * Math.sin(x * 0.045) * Math.cos(z * 0.038);
  if (d < 0) return Math.max(-10, -0.6 + d * 0.1);
  return 0.6 + 1.7 * smooth(d / 10) + Math.max(0, d - 70) * 0.05 + n * smooth((d - 20) / 30);
}
KART.y = konaH0(KART.x, KART.z);
function konaH(x, z) {
  var h = konaH0(x, z), pad = Math.max(Math.abs(x - KART.x) / KART.w, Math.abs(z - KART.z) / KART.d);
  if (pad < 1.25) h += (KART.y - h) * smooth((1.25 - pad) / 0.25);   // the kart track pad, levelled
  return h;
}
var OFF_OX = 28000, OFF_Y = 1;   // v3.4 KHPA Office inside
function offH(x, z) { return OFF_Y; }
var ZW_OX = 32000, ZW_Y = 1;   // v4.0 inside the Zero-Waste Center (Chapter 7)
function zwH(x, z) { return ZW_Y; }
function konaLava(x, z) { var d = z - konaCoast(x); return d > 120 && Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.017) + 0.35 * Math.sin(x * 0.04) > 0.55; }   // old ʻaʻā flows
function konaDeck(x, z) { var z0 = konaCoast(KPIER.x) + 6; if (Math.abs(x - KPIER.x) < KPIER.w && z < z0 && z > z0 - KPIER.len) return KPIER.y; return null; }   // the pier deck
function volBlock(x, z) { return dist(x, z, VOL_C.x, VOL_C.z) < VOL_R + 3; }   // keep behind the rim railing

var AREAS = {
  puna: { id: 'puna', name: 'Puna', ox: 0, half: 350, mesh: 700, seg: 140, h: punaH, lava: punaLava, deck: null },
  hilo: { id: 'hilo', name: 'Hilo', ox: HILO_OX, half: 300, mesh: 1200, seg: 160, h: hiloH, lava: function () { return false; }, deck: hiloDeck },
  honokaa: { id: 'honokaa', name: 'Honokaʻa', ox: HON_OX, half: 260, mesh: 900, seg: 150, h: honH, lava: function () { return false; }, deck: null },
  volcano: { id: 'volcano', name: 'Kīlauea', ox: VOL_OX, half: 300, mesh: 1000, seg: 160, h: volH, lava: function () { return false; }, deck: null, noSea: true, block: volBlock },
  kalae: { id: 'kalae', name: 'Ka Lae', ox: KAL_OX, half: 290, mesh: 900, seg: 150, h: kalH, lava: function () { return false; }, deck: null },   // v2.3 Chapter 4
  kona: { id: 'kona', name: 'Kona', ox: KONA_OX, half: 290, mesh: 900, seg: 150, h: konaH, lava: function () { return false; }, deck: konaDeck },   // v3.1, by the monorail
  office: { id: 'office', name: 'KHPA Office', ox: OFF_OX, half: 40, mesh: 80, seg: 8, h: offH, lava: function () { return false; }, deck: null, noSea: true, inside: true },   // v3.4: inside the KHPA Office (through the door on Keawe St)
  zerowaste: { id: 'zerowaste', name: 'Zero-Waste Center', ox: ZW_OX, half: 60, mesh: 120, seg: 8, h: zwH, lava: function () { return false; }, deck: null, noSea: true, inside: true }   // v4.0 Chapter 7: inside the Zero-Waste Center (through its door in Hilo)
};
// v1.3: a stream gulch west of town (local x GUL.x). Upstream the stream runs in a shallow channel; at z = GUL.wf it drops
// over a waterfall into a flat-floored gulch with steep walls, whose floor falls toward the sea cliff. Connor's zipline crosses it.
var GUL = { x: -205, wf: 12 }; GUL.dwf = GUL.wf - cliffZ(GUL.x);
function honH(x, z) {
  var h = honH0(x, z), a = x - GUL.x, d = z - cliffZ(x);
  if (Math.abs(a) > 70 || d < 0) return h;
  var up = 3.2 * Math.exp(-Math.pow(a / 6, 2)) * smooth((z - GUL.wf + 3) / 2) * (1 - smooth((z - 150) / 40));
  var head = smooth((GUL.wf - z) / 3), floor = 1.6 + 9.5 * clamp((d - 8) / (GUL.dwf - 8), 0, 1);
  var wall = 1 - Math.exp(-Math.pow(Math.abs(a) / 22, 4));
  return h - Math.max(up, Math.max(0, (h - floor) * (1 - wall)) * head);
}
function areaAt(x) { return x > 30000 ? AREAS.zerowaste : x > 26000 ? AREAS.office : x > 22000 ? AREAS.kona : x > 18000 ? AREAS.kalae : x > 10000 ? AREAS.volcano : x > 6000 ? AREAS.honokaa : x > 2000 ? AREAS.hilo : AREAS.puna; }
function rawH(x, z) { var A = areaAt(x); return A.h(x - A.ox, z); }
function isLava(x, z) { var A = areaAt(x); return A.lava(x - A.ox, z); }
function groundY(x, z) { var A = areaAt(x), lx = x - A.ox, h = A.h(lx, z); if (A.deck) { var d = A.deck(lx, z); if (d !== null && d > h) return d; } return h; }
var colliders = [];
var camD = 9;
// v3.5 spring-arm camera. A boom from a pivot at Iziah's shoulders swings out to its length; it is swept in small steps against
// every collider with a height (buildings, interior walls, furniture; untagged big ones count as 7 m) and, indoors, the ceiling
// and floor. A wall in the way pulls the camera in at once; when the way clears it eases back out. Yaw and pitch ease toward
// the input so orbiting stays smooth while moving. camBlend eases from a cutscene's last camera back onto the boom.
// v4.3 (Palm Guard on the iPad): outdoors the ground no longer pulls the camera in. The far end of the boom lifts so the whole
// boom clears the ground (up to 5 m; only a cliff right behind Iziah still pulls it in). Looking up no longer swings the boom
// down into the sand: past BOOM_MIN the boom holds and the aim tilts up over Iziah instead, so you can watch beetles overhead.
// In Palm Guard the aim also sits a little higher.
var FRAME_HOOKS = [], DEBUG_EXTRA = [];   // v3.7: system modules (game/src/systems/) add per-frame hooks (run just before the draw) and ?debug hooks
var camOnly = [];   // v3.5 camera-only boxes {x, z, face, hw, hd, r, h, bot, _gy}: lintels over doorways, and the office's street door
var camYaw = Math.PI, camPitch = 0.35, camPivY = null, camIdle = 9, camBlend = null, camWant = 9, camLast = { x: 0, z: 0 }, camNear = [], camFrame = 0, camOwn = -9;
var PITCH_MIN = -0.55, PITCH_MAX = 1.2, BOOM_MIN = -0.08, camLift = 0, camAim = 0, camTilt = 0;   // v4.3: the look range, the boom's lowest angle, the lift over the ground, the aim
// v4.8 the camera director's live adjustments (systems/camera-director.js eases them): boom length (x), extra pitch, a step
// to the side (over the shoulder), and how the camera glides back after a scene or a menu: along a curve, for outDur seconds.
var CAMMOD = { len: 1, pitch: 0, side: 0, outDur: 0.55, spline: false };
var pvel = 0, pvLast = { x: 0, z: 0 };   // v3.5 Iziah's real speed over the ground (drives the gait)
function rigGround(x, z, h) { var c = Math.cos(h), s = Math.sin(h), g0 = groundY(x, z); return function (lx, lz) { return groundY(x + lx * c + lz * s, z - lx * s + lz * c) - g0; }; }
function camTop(c) { return c.h != null ? c.h : (c.hw > 2.2 && c.hd > 2.2 ? 7 : 0); }
function indoors() { return !!((OFF && OFF.inside) || (ZW && ZW.inside)); }   // v4.0: the office or the Zero-Waste Center
function camCeil() { if (OFF.inside) return OFF_Y + OFF.wh - 0.35; if (ZW && ZW.inside) return ZW_Y + ZW.wh - 0.5; if (KINS.inside && KINS.wh) return KINS.fy + KINS.wh - 0.4; return Infinity; }
function camBlocked(x, y, z, ceil) { return y < groundY(x, z) + 0.45 || camWall(x, y, z, ceil); }
function camWall(x, y, z, ceil) {   // v4.3: the ceiling and the colliders, not the ground
  if (y > ceil) return true;
  for (var i = 0; i < camNear.length; i++) { var c = camNear[i], dx = x - c.x, dz = z - c.z; if (y > c._gy + c._top || (c.bot && y < c._gy + c.bot)) continue;
    var f = dx * Math.sin(c.face) + dz * Math.cos(c.face), r = -dx * Math.cos(c.face) + dz * Math.sin(c.face); if (Math.abs(r) < c.hw + 0.15 && Math.abs(f) < c.hd + 0.15) return true; }
  return false;
}
function springCam(dt, tx, tz, dstc) {
  var gy = groundY(tx, tz), pvT = gy + 2.55 + hOff * 0.75, jump = Math.abs(tx - camLast.x) + Math.abs(tz - camLast.z) > 12; camLast.x = tx; camLast.z = tz;
  var gap = camOwn < camFrame - 1, near = CAMMOD.spline && Math.hypot(camPos.x - tx, camPos.z - tz) < 70;   // v4.8: a scene that ended close by (even after a teleport) still glides back
  var fresh = camPivY == null || jump;
  if (fresh) { camPivY = pvT; camYaw = yaw; camPitch = pitch; camD = dstc; camBlend = null; camLift = 0; }
  if (gap && (!fresh || near)) camBlend = { x: camPos.x, y: camPos.y, z: camPos.z, lx: camLook.x, ly: camLook.y, lz: camLook.z, t: 0, dur: CAMMOD.outDur, m: null };
  dstc *= CAMMOD.len;   // v4.8: wider for a first look at a place, closer near danger (walls still pull it in)
  camOwn = camFrame;
  camPivY += (pvT - camPivY) * Math.min(1, dt * 12);
  var ke = 1 - Math.exp(-dt * 14); camYaw = angLerp(camYaw, yaw, ke); camPitch += (pitch - camPitch) * ke;
  var ceil = camCeil(), inside = isFinite(ceil), boom = Math.max(camPitch + (inside ? 0 : CAMMOD.pitch), BOOM_MIN);   // v4.3: below BOOM_MIN the boom holds and the aim tilts up
  camTilt = Math.min(0.62, Math.max(0, BOOM_MIN - camPitch) * 1.3);
  var py = Math.min(camPivY, ceil - 0.25), bp = inside && boom > 0.14 ? 0.14 + (boom - 0.14) * 0.4 : boom;   // indoors the boom flattens so it has room under the ceiling
  var cp = Math.cos(bp), ux = Math.sin(camYaw) * cp, uy = Math.sin(bp), uz = Math.cos(camYaw) * cp;
  camNear.length = 0;
  for (var i = 0; i < colliders.length; i++) { var c = colliders[i]; if (c._top == null) c._top = camTop(c); if (!c._top) continue;
    if (Math.abs(c.x - tx) > dstc + c.r + 1 || Math.abs(c.z - tz) > dstc + c.r + 1) continue; if (c._gy == null) c._gy = groundY(c.x, c.z); camNear.push(c); }
  for (var j = 0; j < camOnly.length; j++) { var co = camOnly[j]; if (co._top == null) co._top = co.h; if (Math.abs(co.x - tx) < dstc + co.r + 1 && Math.abs(co.z - tz) < dstc + co.r + 1) camNear.push(co); }
  var want = dstc, N = 24, lift = 0, cut = N + 1;
  if (!inside) for (var q = 1; q <= N; q++) {   // v4.3: how far the far end must rise for the whole boom to clear the ground
    var dq = dstc * q / N, need = groundY(tx + ux * dq, tz + uz * dq) + 0.6 + 0.6 * q / N - (py + uy * dq); if (need <= 0) continue;   // 0.6 m clear by Iziah, 1.2 m at the camera
    var L = need * N / q; if (L > 5) { cut = q; break; } if (L > lift) lift = L;
  }
  camLift += (lift - camLift) * Math.min(1, dt * (lift > camLift ? 12 : 3));   // up quickly, down gently
  for (var k = 1; k <= N; k++) { var d = dstc * k / N, yk = py + uy * d + camLift * k / N;
    if (k >= cut || (inside ? camBlocked(tx + ux * d, yk, tz + uz * d, ceil) : camWall(tx + ux * d, yk, tz + uz * d, ceil))) { want = Math.max(0.9, dstc * (k - 1) / N - 0.25); break; } }
  camWant = want; camD = want < camD ? want : camD + (want - camD) * Math.min(1, dt * 3);   // in at once, out smoothly
  var len = Math.min(dstc, camD), close = 1 - len / dstc, cx = tx + ux * len, cz = tz + uz * len, cy = py + uy * len + camLift * len / dstc + 0.35 * close;   // pulled in: a little over the shoulder
  cy = Math.max(Math.min(cy, ceil), groundY(cx, cz) + 0.5, 0.9);
  camAim += ((crb && crb.on ? 0.7 : 0) - camAim) * Math.min(1, dt * 3);   // v4.3: Palm Guard frames the beetles a little higher
  var lx = tx, ly = py - 0.45 + camAim + Math.tan(camTilt) * Math.max(len, 2.5), lz = tz;
  if (inside) ly = Math.min(ly, ceil - 0.2);
  if (CAMMOD.side && !inside) { var sx = Math.cos(camYaw) * CAMMOD.side, sz = -Math.sin(camYaw) * CAMMOD.side; cx += sx; cz += sz; lx += sx * 0.6; lz += sz * 0.6; }   // v4.8 over the right shoulder
  if (camBlend) {   // ease from where the cutscene left the camera (v4.8: along a curve that rises a little and swings in behind)
    camBlend.t += dt; var kb = CAMMOD.spline ? ease5(camBlend.t / camBlend.dur) : smooth(Math.min(1, camBlend.t / camBlend.dur));
    if (CAMMOD.spline) {
      if (!camBlend.m) { var bd = Math.hypot(cx - camBlend.x, cy - camBlend.y, cz - camBlend.z); camBlend.m = { x: (camBlend.x + cx) / 2, y: Math.min((camBlend.y + cy) / 2 + Math.min(3, 0.4 + bd * 0.12), inside ? ceil - 0.2 : 1e9), z: (camBlend.z + cz) / 2 }; }
      var bp3 = crPath([camBlend, camBlend.m, { x: cx, y: cy, z: cz }], kb); cx = bp3.x; cy = inside ? Math.min(bp3.y, ceil) : Math.max(bp3.y, groundY(bp3.x, bp3.z) + 0.5); cz = bp3.z;
    } else { cx = camBlend.x + (cx - camBlend.x) * kb; cy = camBlend.y + (cy - camBlend.y) * kb; cz = camBlend.z + (cz - camBlend.z) * kb; }
    lx = camBlend.lx + (lx - camBlend.lx) * kb; ly = camBlend.ly + (ly - camBlend.ly) * kb; lz = camBlend.lz + (lz - camBlend.lz) * kb; if (kb >= 1) camBlend = null;
  }
  setCam(cx, cy, cz, lx, ly, lz);
}
function blockedAt(x, z) {
  for (var i = 0; i < colliders.length; i++) {
    var c = colliders[i], dx = x - c.x, dz = z - c.z;
    if (Math.abs(dx) > c.r || Math.abs(dz) > c.r) continue;
    var f = dx * Math.sin(c.face) + dz * Math.cos(c.face), r = -dx * Math.cos(c.face) + dz * Math.sin(c.face);
    if (Math.abs(r) < c.hw && Math.abs(f) < c.hd) return true;
  }
  return false;
}
function walkable(x, z) {
  var A = areaAt(x), lx = x - A.ox;
  if (Math.abs(lx) >= A.half - 10 || Math.abs(z) >= A.half - 10) return false;
  if (A.block && A.block(lx, z)) return false;
  return !blockedAt(x, z) && groundY(x, z) > 0.8;
}

/* ============================== THREE SETUP ============================== */
var canvas = $('game');
var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !IS_TOUCH });   // v2.3.1: no multisampling on tablets (it takes a lot of graphics memory)
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_TOUCH ? 1.5 : 2)); // lighter on tablets
/* GLITCHES (v2.3.1). guard() runs one part of a frame; if it throws, the rest of the game keeps going and the error is kept
   (once each) for the "Something glitched" chip, which copies the details for a bug report. If the browser drops the 3D view
   (an iPad low on graphics memory), three.js brings it back when the browser allows; after 4 seconds without it, a card offers
   a restart, and progress is saved first. */
var glitches = [], glitchShown = false, glLost = 0;
function reportError(e, where) {
  var msg = (where ? where + ': ' : '') + ((e && e.message) || String(e)), stack = e && e.stack ? String(e.stack).split('\n').slice(0, 4).join(' | ') : '';
  if (glitches.length < 12 && !glitches.some(function (g) { return g.msg === msg; })) glitches.push({ msg: msg, stack: stack, n: 1 }); else glitches.forEach(function (g) { if (g.msg === msg) g.n++; });
  if (!glitchShown) { glitchShown = true; var c = document.getElementById('glitch'); if (c) c.hidden = false; }
  if (window.console && console.error) console.error(where, e);
}
function guard(where, fn) { try { fn(); } catch (e) { reportError(e, where); } }
window.addEventListener('error', function (e) { reportError(e.error || e.message, 'page'); });
canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); glLost = performance.now(); try { persist(); } catch (x) {} }, false);
canvas.addEventListener('webglcontextrestored', function () { glLost = 0; document.getElementById('glfail').hidden = true; try { toast('The 3D view is back'); } catch (x) {} }, false);
var scene = new THREE.Scene();
scene.background = new THREE.Color(0xa9d6ee);
scene.fog = new THREE.Fog(0xa9d6ee, 160, 620);
var camera = new THREE.PerspectiveCamera(65, 1, 0.25, 1400);   // v3.5: near 0.25 so the spring arm can come in close without clipping
var hemi = new THREE.HemisphereLight(0xffffff, 0x4a6b3a, 0.9); scene.add(hemi);
var sun = new THREE.DirectionalLight(0xfff2d0, 0.7); sun.position.set(150, 300, 100); scene.add(sun);
function resize() { renderer.setSize(window.innerWidth, window.innerHeight, false); camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); if (window.GLOW && GLOW.composer) GLOW.composer.setSize(window.innerWidth, window.innerHeight); }
window.addEventListener('resize', resize); resize();
var camPos = { x: 0, y: 0, z: 0 }, camLook = { x: 0, y: 0, z: 0 };
function setCam(x, y, z, lx, ly, lz) { camPos.x = x; camPos.y = y; camPos.z = z; camLook.x = lx; camLook.y = ly; camLook.z = lz; camera.position.set(x, y, z); camera.lookAt(lx, ly, lz); }

function mat(c) { return new THREE.MeshLambertMaterial({ color: c }); }
var WIN_MAT = new THREE.MeshLambertMaterial({ color: 0x2a3644, emissive: 0x000000 });   // v1.7: shared window glass; lights up after dark
/* v1.9 shader touches, kept cheap for the iPad. Each patches three.js's built-in shaders (one shared program per kind). */
var WIND = { value: 0 }, FOREST_POS = [];
function windCompile(sh) {   // foliage sways in the trade wind: a small world-space drift, phased by position so leaves move unevenly
  sh.uniforms.uWind = WIND; sh.uniforms.uAmp = { value: (this.userData && this.userData.windAmp) || 0.2 };
  sh.vertexShader = 'uniform float uWind;\nuniform float uAmp;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
    '#include <begin_vertex>',
    'vec4 wP = vec4(transformed, 1.0); float wS = max(length(modelMatrix[0].xyz), 0.0001);',
    '#ifdef USE_INSTANCING', 'wP = instanceMatrix * wP; wS *= max(length(instanceMatrix[0].xyz), 0.0001);', '#endif',
    'wP = modelMatrix * wP; float wk = uAmp / wS;',
    'transformed.x += sin(uWind * 1.7 + wP.x * 0.21 + wP.z * 0.17) * wk;',
    'transformed.z += cos(uWind * 1.3 + wP.x * 0.13 + wP.z * 0.23) * wk * 0.7;'].join('\n'));
}
function windify(m, amp) { m.userData = m.userData || {}; m.userData.windAmp = amp; m.onBeforeCompile = windCompile; return m; }
function wetCompile(sh) {   // black sand and lava rock: dark ground gets a wet specular sheen; grass stays matte
  sh.fragmentShader = sh.fragmentShader.replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\n  specularStrength = smoothstep(0.30, 0.06, dot(vColor, vec3(0.299, 0.587, 0.114)));');
}
function box(w, h, d, col) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(col)); }
// Every floating name board and "!" mark is registered here. labelTick() hides them during cutscenes and the zipline ride,
// fades them when the camera is very close or far, and caps how much of the screen one can cover (so close-ups stay clear).
var LABELS = [];
function regLabel(s, maxFrac) { s.userData.base = [s.scale.x, s.scale.y]; s.userData.maxFrac = maxFrac || 0.2; LABELS.push(s); return s; }
function label(text, w) {
  var c = document.createElement('canvas'); c.width = 512; c.height = 96; var g = c.getContext('2d');
  g.fillStyle = 'rgba(20,35,58,.85)'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#d4af37'; g.lineWidth = 5; g.strokeRect(3, 3, 506, 90);
  g.fillStyle = '#f6efdc'; g.font = 'bold 40px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (var fs = 40; fs > 16 && g.measureText(text).width > 488; fs -= 2) g.font = 'bold ' + fs + 'px Georgia';   // v1.7: long names shrink to fit
  g.fillText(text, 256, 50);
  var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: true, fog: false, transparent: true, toneMapped: false })); s.scale.set(w || 30, (w || 30) * 96 / 512, 1); return regLabel(s, 0.2);
}

// Oceans and terrain, one per area
var OCEAN = [];   // v2.7: kept so the sea can ripple
Object.keys(AREAS).forEach(function (k) {
  var A = AREAS[k]; if (A.noSea) return;
  var o = new THREE.Mesh(new THREE.PlaneGeometry(A.mesh + 1400, A.mesh + 1400).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0x1f78b0, transparent: true, opacity: 0.92, specular: 0x9ab8cc, shininess: 90 }));   // v1.9: sun glints on the sea
  o.position.x = A.ox; scene.add(o); OCEAN.push(o);
});
function buildTerrain(A, colour) {
  var g = new THREE.PlaneGeometry(A.mesh, A.mesh, A.seg, A.seg); g.rotateX(-Math.PI / 2);
  var pos = g.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (var i = 0; i < pos.count; i++) {
    var x = pos.getX(i), z = pos.getZ(i), h = A.h(x, z); pos.setY(i, h);
    colour(x, z, h, c, Math.sin(x * 0.4) * Math.cos(z * 0.33) * 0.03);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  var tm = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, specular: 0x6a6a6a, shininess: 48 }); tm.onBeforeCompile = wetCompile;   // v1.9 wet look
  var m = new THREE.Mesh(g, tm); m.position.x = A.ox; scene.add(m);
}
buildTerrain(AREAS.puna, function (x, z, h, c, n) {
  if (h < 0.8) c.setRGB(0.55, 0.5, 0.35);
  else if (h < 2.8 && nearKaimu(x, z, 110)) c.setRGB(0.07 + n, 0.07 + n, 0.08 + n);   // Kaimū black sand
  else if (punaLava(x, z)) { var lb = Math.sin(x * 0.23 + Math.sin(z * 0.17) * 2.2) * Math.cos(z * 0.21 + Math.sin(x * 0.11) * 2.0) * 0.05; c.setRGB(0.17 + n + lb, 0.18 + n + lb, 0.22 + n + lb * 1.3); }   // v4.5: pāhoehoe, blue-grey with a glassy sheen in lobes
  else if (h < 2.5) c.setRGB(0.86, 0.79, 0.56);
  else c.setRGB(0.18 + n, 0.42 + Math.min(0.12, h * 0.002) + n * 2, 0.2 + n);
});
buildTerrain(AREAS.hilo, function (x, z, h, c, n) {
  if (h < 0.8) c.setRGB(0.36, 0.33, 0.3);
  else if (h < 1.8) c.setRGB(0.46, 0.43, 0.38);                                  // dark Hilo shoreline sand
  else if (Math.abs(x - riverX(z)) < 18 && z > bayZ(x)) c.setRGB(0.22, 0.4, 0.22);   // riverbank
  else c.setRGB(0.15 + n, 0.44 + n * 2, 0.19 + n);                                // wet windward green
});
buildTerrain(AREAS.honokaa, function (x, z, h, c, n) {
  var d = z - cliffZ(x), cove = Math.exp(-Math.pow((x - COVE_X) / 32, 2));
  if (h < 0.8) c.setRGB(0.2, 0.22, 0.24);
  else if (h < 2.2) c.setRGB(0.11 + n, 0.11 + n, 0.12 + n);                       // black boulder shore
  else if (d < 16 && cove < 0.5) c.setRGB(0.33 + n, 0.29 + n, 0.22 + n);           // cliff face
  else c.setRGB(0.27 + n, 0.52 + n * 2, 0.24 + n);                                 // Hāmākua pasture green
});
buildTerrain(AREAS.volcano, function (x, z, h, c, n) {
  var r = dist(x, z, VOL_C.x, VOL_C.z);
  if (r < VOL_R) { if (dist(x, z, HMM.x, HMM.z) < HMM_R - 6) c.setRGB(0.24 + n, 0.11, 0.07); else c.setRGB(0.2 + n, 0.19 + n, 0.2 + n); }   // caldera floor, crater
  else if (r < VOL_R + 25) c.setRGB(0.36 + n, 0.34 + n, 0.31 + n);                                // rim: ash and rock
  else c.setRGB(0.2 + n, 0.38 + n * 2, 0.2 + n);                                                    // ʻōhiʻa forest floor
});
buildTerrain(AREAS.kalae, function (x, z, h, c, n) {   // v2.3: wind-dried grass, dark rock at the cliffs and the shore
  var d = z - kalCoast(x), gr = dist(x, z, GSB.x, GSB.z);
  if (gr < GSB.R + 1 && h < 3.2) c.setRGB(0.36 + n, 0.44 + n * 2, 0.2 + n);               // v3.1 Papakōlea: olivine green sand
  else if (gr < GSB.R + 14 && h > 2.5) c.setRGB(0.46 + n, 0.33 + n, 0.24 + n);            // the tuff walls of Puʻu Mahana
  else if (h < 0.8) c.setRGB(0.18, 0.18, 0.2);
  else if (d < 7) c.setRGB(0.2 + n, 0.18 + n, 0.17 + n);
  else c.setRGB(0.46 + n * 2, 0.52 + n * 2, 0.27 + n);
});
buildTerrain(AREAS.office, function (x, z, h, c, n) { c.setRGB(0.16, 0.15, 0.14); });   // v3.4: under the office floors
buildTerrain(AREAS.zerowaste, function (x, z, h, c, n) { c.setRGB(0.42, 0.43, 0.41); });   // v4.0: the Zero-Waste Center's concrete floor
buildTerrain(AREAS.kona, function (x, z, h, c, n) {   // v3.1: sand, the town's green, dry grass and black ʻaʻā toward Hualālai
  var d = z - konaCoast(x);
  if (h < 0.5) c.setRGB(0.6, 0.55, 0.4);
  else if (d < 14) c.setRGB(0.86 + n, 0.8 + n, 0.6 + n);                           // the beach
  else if (Math.abs(x - KART.x) < KART.w && Math.abs(z - KART.z) < KART.d) c.setRGB(0.3 + n, 0.5 + n * 2, 0.24 + n);   // the kart track grass
  else if (konaLava(x, z)) c.setRGB(0.13 + n, 0.12 + n, 0.13 + n);                  // ʻaʻā
  else if (d < 70) c.setRGB(0.3 + n, 0.52 + n * 2, 0.26 + n);                       // town green
  else c.setRGB(0.6 + n * 2, 0.55 + n * 2, 0.32 + n);                                // dry grass
});
(function konaBackdrop() {   // v3.1 Hualālai behind Kona (stylised)
  var hu = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6f7a6a, fog: false }));
  hu.scale.set(700, 190, 520); hu.position.set(KONA_OX + 60, 0, 900); scene.add(hu);
})();
(function volcanoBackdrop() {   // Mauna Loa behind the summit (stylised)
  var ml = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x7f7a80, fog: false }));
  ml.scale.set(760, 170, 760); ml.position.set(VOL_OX - 950, 0, -300); scene.add(ml);
})();
// Hilo backdrop: Mauna Kea and Mauna Loa (stylised, not to scale), drawn without fog so they read on the horizon
(function backdrop() {
  var mk = new THREE.Mesh(new THREE.ConeGeometry(520, 300, 28, 1, true), new THREE.MeshLambertMaterial({ color: 0x7d8ea6, fog: false }));
  mk.position.set(HILO_OX - 760, 140, 220); scene.add(mk);
  var cap = new THREE.Mesh(new THREE.ConeGeometry(130, 75, 28), new THREE.MeshLambertMaterial({ color: 0xf2f4f7, fog: false }));
  cap.position.set(HILO_OX - 760, 252.5, 220); scene.add(cap);
  var ml = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x8796ad, fog: false }));
  ml.scale.set(650, 210, 650); ml.position.set(HILO_OX - 250, 0, 860); scene.add(ml);
})();

