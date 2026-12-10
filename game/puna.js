/* Explore the ʻĀina: Puna, Hilo, Honokaʻa, Kīlauea + Ka Lae prototype (v3.7)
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
  office: { id: 'office', name: 'KHPA Office', ox: OFF_OX, half: 40, mesh: 80, seg: 8, h: offH, lava: function () { return false; }, deck: null, noSea: true, inside: true }   // v3.4: inside the KHPA Office (through the door on Keawe St)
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
function areaAt(x) { return x > 26000 ? AREAS.office : x > 22000 ? AREAS.kona : x > 18000 ? AREAS.kalae : x > 10000 ? AREAS.volcano : x > 6000 ? AREAS.honokaa : x > 2000 ? AREAS.hilo : AREAS.puna; }
function rawH(x, z) { var A = areaAt(x); return A.h(x - A.ox, z); }
function isLava(x, z) { var A = areaAt(x); return A.lava(x - A.ox, z); }
function groundY(x, z) { var A = areaAt(x), lx = x - A.ox, h = A.h(lx, z); if (A.deck) { var d = A.deck(lx, z); if (d !== null && d > h) return d; } return h; }
var colliders = [];
var camD = 9;
// v3.5 spring-arm camera. A boom from a pivot at Iziah's shoulders swings out to its length; it is swept in small steps against the
// terrain, every collider with a height (buildings, interior walls, furniture; untagged big ones count as 7 m) and, indoors, the
// ceiling. Something in the way pulls the camera in at once; when the way clears it eases back out. Yaw and pitch ease toward
// the input so orbiting stays smooth while moving. camBlend eases from a cutscene's last camera back onto the boom.
var FRAME_HOOKS = [], DEBUG_EXTRA = [];   // v3.7: system modules (game/src/systems/) add per-frame hooks (run just before the draw) and ?debug hooks
var camOnly = [];   // v3.5 camera-only boxes {x, z, face, hw, hd, r, h, bot, _gy}: lintels over doorways, and the office's street door
var camYaw = Math.PI, camPitch = 0.35, camPivY = null, camIdle = 9, camBlend = null, camWant = 9, camLast = { x: 0, z: 0 }, camNear = [], camFrame = 0, camOwn = -9;
var pvel = 0, pvLast = { x: 0, z: 0 };   // v3.5 Iziah's real speed over the ground (drives the gait)
function rigGround(x, z, h) { var c = Math.cos(h), s = Math.sin(h), g0 = groundY(x, z); return function (lx, lz) { return groundY(x + lx * c + lz * s, z - lx * s + lz * c) - g0; }; }
function camTop(c) { return c.h != null ? c.h : (c.hw > 2.2 && c.hd > 2.2 ? 7 : 0); }
function camCeil() { if (OFF.inside) return OFF_Y + OFF.wh - 0.35; if (KINS.inside && KINS.wh) return KINS.fy + KINS.wh - 0.4; return Infinity; }
function camBlocked(x, y, z, ceil) {
  if (y > ceil || y < groundY(x, z) + 0.45) return true;
  for (var i = 0; i < camNear.length; i++) { var c = camNear[i], dx = x - c.x, dz = z - c.z; if (y > c._gy + c._top || (c.bot && y < c._gy + c.bot)) continue;
    var f = dx * Math.sin(c.face) + dz * Math.cos(c.face), r = -dx * Math.cos(c.face) + dz * Math.sin(c.face); if (Math.abs(r) < c.hw + 0.15 && Math.abs(f) < c.hd + 0.15) return true; }
  return false;
}
function springCam(dt, tx, tz, dstc) {
  var gy = groundY(tx, tz), pvT = gy + 2.55 + hOff * 0.75, jump = Math.abs(tx - camLast.x) + Math.abs(tz - camLast.z) > 12; camLast.x = tx; camLast.z = tz;
  if (camPivY == null || jump) { camPivY = pvT; camYaw = yaw; camPitch = pitch; camD = dstc; camBlend = null; }
  else if (camOwn < camFrame - 1) camBlend = { x: camPos.x, y: camPos.y, z: camPos.z, lx: camLook.x, ly: camLook.y, lz: camLook.z, t: 0, dur: 0.55 };
  camOwn = camFrame;
  camPivY += (pvT - camPivY) * Math.min(1, dt * 12);
  var ke = 1 - Math.exp(-dt * 14); camYaw = angLerp(camYaw, yaw, ke); camPitch += (pitch - camPitch) * ke;
  var ceil = camCeil(), py = Math.min(camPivY, ceil - 0.25), bp = isFinite(ceil) && camPitch > 0.14 ? 0.14 + (camPitch - 0.14) * 0.4 : camPitch;   // indoors the boom flattens so it has room under the ceiling
  var cp = Math.cos(bp), ux = Math.sin(camYaw) * cp, uy = Math.sin(bp), uz = Math.cos(camYaw) * cp;
  camNear.length = 0;
  for (var i = 0; i < colliders.length; i++) { var c = colliders[i]; if (c._top == null) c._top = camTop(c); if (!c._top) continue;
    if (Math.abs(c.x - tx) > dstc + c.r + 1 || Math.abs(c.z - tz) > dstc + c.r + 1) continue; if (c._gy == null) c._gy = groundY(c.x, c.z); camNear.push(c); }
  for (var j = 0; j < camOnly.length; j++) { var co = camOnly[j]; if (co._top == null) co._top = co.h; if (Math.abs(co.x - tx) < dstc + co.r + 1 && Math.abs(co.z - tz) < dstc + co.r + 1) camNear.push(co); }
  var want = dstc, N = 24;
  for (var k = 1; k <= N; k++) { var d = dstc * k / N; if (camBlocked(tx + ux * d, py + uy * d, tz + uz * d, ceil)) { want = Math.max(0.9, dstc * (k - 1) / N - 0.25); break; } }
  camWant = want; camD = want < camD ? want : camD + (want - camD) * Math.min(1, dt * 2.2);   // in at once, out slowly
  var len = Math.min(dstc, camD), close = 1 - len / dstc, cx = tx + ux * len, cz = tz + uz * len, cy = py + uy * len + 0.35 * close;   // pulled in: a little over the shoulder
  cy = Math.max(Math.min(cy, ceil), groundY(cx, cz) + 0.5, 0.9);
  var lx = tx, ly = py - 0.45, lz = tz;
  if (camBlend) {   // ease from where the cutscene left the camera
    camBlend.t += dt; var kb = smooth(Math.min(1, camBlend.t / camBlend.dur));
    cx = camBlend.x + (cx - camBlend.x) * kb; cy = camBlend.y + (cy - camBlend.y) * kb; cz = camBlend.z + (cz - camBlend.z) * kb;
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
  else if (punaLava(x, z)) c.setRGB(0.16 + n, 0.14 + n, 0.15 + n);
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

/* ============================== PLACES & BUILDINGS ============================== */
var PLACES = {}, roadLines = [];
function addPlace(name, area, lx, z, face) { PLACES[name] = { name: name, area: area, x: AREAS[area].ox + lx, z: z, face: face || 0 }; return PLACES[name]; }
function faceToward(p, t) { p.face = Math.atan2(t.x - p.x, t.z - p.z); return p; }
function findGround(x0, z0, ok) {
  if (ok(x0, z0)) return [x0, z0];
  for (var r = 4; r < 160; r += 4) for (var a = 0; a < 6.283; a += 0.4) { var x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (ok(x, z)) return [x, z]; }
  return [x0, z0];
}
function at(p, r, f) { var R = rightOf(p.face), F = fwdOf(p.face); return { x: p.x + R.x * r + F.x * f, z: p.z + R.z * r + F.z * f }; }

// Puna
var HUB = addPlace('hub', 'puna', 60, -80, 0);
var NURSERY = { x: HUB.x + 14, z: HUB.z + 10 };
faceToward(addPlace('readingRoom', 'puna', 14, -50), HUB);
faceToward(addPlace('emporium', 'puna', 26, -116), HUB);
(function () {
  faceToward(addPlace('kaimu', 'puna', KAIMU[0], KAIMU[1]), HUB);
  var k = findGround(150, 30, function (x, z) { var h = punaH(x, z); return h > 4 && h < 30 && !punaLava(x, z); });
  faceToward(addPlace('karas', 'puna', k[0], k[1]), HUB);
  var g = findGround(118, -322, function (x, z) { var h = punaH(x, z); return h > 3 && h < 40; });
  addPlace('hiloRoad', 'puna', g[0], g[1], 0);
})();
addPlace('punaSt', 'puna', -108, 5, Math.PI / 2);
addPlace('faithHouse', 'puna', -92, 18, -Math.PI / 2);
// Hilo
addPlace('hiloArrive', 'hilo', -30, -12, Math.PI);
addPlace('hiloBus', 'hilo', -16, -4, Math.PI);
addPlace('hiloBay', 'hilo', -50, -80, Math.PI);
addPlace('goldenBar', 'hilo', -10, bayZ(-10) + 24, Math.atan2(0.0032 * -10, -1));
addPlace('hiloOffice', 'hilo', -62, bayZ(-62) + 50, Math.atan2(0.0032 * -62, -1));
addPlace('mokuola', 'hilo', MOKUOLA_L.x, MOKUOLA_L.z, Math.PI);
addPlace('kamStatue', 'hilo', 112, bayZ(112) + 34, Math.PI);   // v1.3: Kamehameha I statue, Wailoa, facing Hilo Bay
addPlace('hiloBus19', 'hilo', -46, 10, Math.PI);
addPlace('honolii', 'hilo', -255, bayZ(-255) + 18, Math.PI);   // Honoliʻi, stylised: up the coast from downtown
// Honokaʻa
addPlace('honArrive', 'honokaa', 12, 50, Math.PI);
addPlace('honBus', 'honokaa', 26, 56, Math.PI);
addPlace('honTheatre', 'honokaa', -40, 64, Math.PI);
addPlace('honLookout', 'honokaa', COVE_X, cliffZ(COVE_X) + 72, Math.PI);
addPlace('honCove', 'honokaa', COVE_X, cliffZ(COVE_X) + 3, Math.PI);
// v1.0: Savy Studio, Master Mason's mill and Mariell and Mahi's hula lot (Puna); the Highway 11 stop (Hilo); Kīlauea
addPlace('savyStudio', 'puna', -92, -34, -Math.PI / 2);
(function () {
  var m = findGround(56, -205, function (x, z) { var h = punaH(x, z); return h > 5 && h < 40 && !punaLava(x, z); });
  addPlace('masonMill', 'puna', m[0], m[1], Math.PI / 2);
  var hl = findGround(182, -42, function (x, z) { var h = punaH(x, z); return h > 3 && h < 5.5 && !punaLava(x, z); });
  addPlace('hulaLot', 'puna', hl[0], hl[1], Math.PI / 2);   // faces the ocean
})();
addPlace('hiloBus11', 'hilo', -4, 22, Math.PI);
addPlace('volArrive', 'volcano', 0, 205, Math.PI);
addPlace('volBus', 'volcano', 14, 210, Math.PI);
addPlace('volHeli', 'volcano', -46, 192, Math.PI);
addPlace('volObs', 'volcano', -158, -62, -Math.PI / 2);   // v1.5: Pae ʻĀina Observatory on the west rim, deck toward the caldera   // v1.4: Ko Hawaiʻi Pae ʻĀina helipad
addPlace('volOverlook', 'volcano', VOL_C.x, VOL_C.z + VOL_R + 9, Math.PI);
addPlace('volSteam', 'volcano', 95, 110, Math.PI);
// v2.3 Chapter 4: Ka Lae, and the Highway 11 bus there from Hilo
addPlace('hiloBusKalae', 'hilo', 14, 24, Math.PI);
addPlace('kalArrive', 'kalae', 10, 118, Math.PI);
addPlace('kalBus', 'kalae', 24, 124, Math.PI);
addPlace('kalLonghouse', 'kalae', -30, -60, Math.PI);   // faces the point (forward = -z = toward the sea)
addPlace('kalDigester', 'kalae', 26, -44, Math.PI);
addPlace('kalPoint', 'kalae', 0, -150, Math.PI);
addPlace('kalSchool', 'kalae', -58, -82, Math.PI / 2);   // v2.5 Hale Kula (west side of the kauhale, facing it)
addPlace('kalMachine', 'kalae', 42, -58, Math.PI);   // v2.5 the hot water and lights machine, beside the digester
addPlace('kalAqua', 'kalae', -10, -90, Math.PI);   // v2.5 aquaponics
addPlace('kalReef', 'kalae', -70, -146, Math.PI);   // v2.5 the reef steps below the point (snorkel)
addPlace('moaGym', 'hilo', 200, bayZ(200) + 30, Math.atan2(0.0032 * 200, -1));   // v2.5 Hilo Moa Gym, Banyan Drive (well clear of the Kamehameha I statue at Wailoa)
// v1.6: hula groups practicing around the island (story.js hulaGroups). Registered here, before the trees, so the forest leaves
// them room; each group is nudged onto clear, level ground once the buildings are up (see HULA GROUPS below).
var HULA_GROUPS = ((STORY && STORY.hulaGroups) || []).filter(function (h) { return PLACES[h.at] && AREAS[h.area] && h.off; });
HULA_GROUPS.forEach(function (h) { var a = PLACES[h.at], q = at(a, h.off[0], h.off[1]); faceToward(addPlace(h.id, h.area, q.x - AREAS[h.area].ox, q.z), a); });

var roofGeo = new THREE.ConeGeometry(0.7071, 1, 4); roofGeo.rotateY(Math.PI / 4);
function building(p, w, h, d, wall, roof, door, text, labelW) {
  var g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z) - 0.4, p.z); g.rotation.y = p.face;
  var b = box(w, h + 0.8, d, wall); b.position.y = (h + 0.8) / 2; g.add(b);
  if (roof) { var r = new THREE.Mesh(roofGeo, mat(roof)); r.scale.set(w * 1.12, h * 0.45, d * 1.12); r.position.y = h + 0.8 + h * 0.225; g.add(r); }
  var dr = box(w * 0.18, h * 0.6, 0.3, door || 0xd4af37); dr.position.set(0, h * 0.3 + 0.4, d / 2 + 0.1); g.add(dr);
  [-1, 1].forEach(function (sd) { var wn = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16, h * 0.22, 0.14), WIN_MAT); wn.position.set(sd * w * 0.3, h * 0.55 + 0.4, d / 2 + 0.08); g.add(wn); });   // v1.7: windows that glow at night
  if (text) { var l = label(text, labelW || 30); l.position.y = h * 1.7 + 4; g.add(l); }
  scene.add(g);
  colliders.push({ x: p.x, z: p.z, face: p.face, hw: w / 2 + 0.6, hd: d / 2 + 0.6, r: Math.hypot(w, d) / 2 + 1.5, h: roof ? h * 1.45 + 1 : h + 0.6 });   // v3.5 h: how tall it is for the camera
  p.door = at(p, 0, d / 2 + 2.5); p.size = [w, h, d];
  return g;
}
function ribbon(pts, width, color, lift) {
  var pos = [], idx = [];
  for (var i = 0; i < pts.length; i++) {
    var p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)];
    var tx = q[0] - o[0], tz = q[1] - o[1], l = Math.hypot(tx, tz) || 1, nx = -tz / l * width / 2, nz = tx / l * width / 2;
    var ax = p[0] + nx, az = p[1] + nz, bx = p[0] - nx, bz = p[1] - nz;
    pos.push(ax, groundY(ax, az) + lift, az, bx, groundY(bx, bz) + lift, bz);
    if (i > 0) { var k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  pts.w = width; roadLines.push(pts);   // v2.7: keep the width so grass and sites can stay off the pavement
}
function densify(pts, step) {
  var out = [];
  for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(dist(a[0], a[1], b[0], b[1]) / step)); for (var k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  out.push(pts[pts.length - 1]); return out;
}
function signPost(p, text, w) {
  var g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z), p.z);
  var post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.2, 6), mat(0x5b4028)); post.position.y = 1.6; g.add(post);
  var l = label(text, w || 14); l.position.y = 4; g.add(l); scene.add(g); return g;
}


// Painted lettering on a flat panel (bus and helicopter livery, signs painted on things). font uses {px} for the size.
function paintPanel(text, w, h, fg, bg, font) {   // the lettering shrinks to fit the panel's width
  var c = document.createElement('canvas'); c.width = 1024; c.height = Math.max(8, Math.round(1024 * h / w)); var x = c.getContext('2d');
  var px = Math.round(Math.min(c.height * 0.62, c.width * 0.62)); x.font = font.replace('{px}', px);
  var tw = x.measureText(text).width; if (tw > c.width * 0.92) { px = Math.floor(px * c.width * 0.92 / tw); }
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg; x.font = font.replace('{px}', px); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, c.width / 2, c.height * 0.54);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
}
// v1.3: a Ko Hawaiʻi Pae ʻĀina bus parked at every bus stop (instead of a sign). It sits just behind the stop with its door side
// toward you; the destination shows on the front and back. It blocks walking like a building.
function kingdomBus(p, dest) {
  var q = at(p, 0, -4.8), g = new THREE.Group(); g.position.set(q.x, groundY(q.x, q.z), q.z); g.rotation.y = p.face;
  var cream = 0xf3e2c4, navy = 0x14233a, gold = 0xd4af37;
  var body = box(10, 2.7, 2.6, cream); body.position.y = 2.0; g.add(body);
  var skirt = box(10.05, 0.7, 2.65, navy); skirt.position.y = 0.95; g.add(skirt);
  var stripe = box(10.06, 0.16, 2.66, gold); stripe.position.y = 1.38; g.add(stripe);
  var roof = box(9.6, 0.25, 2.4, 0xe6d2ae); roof.position.y = 3.45; g.add(roof);
  var win = box(8.2, 0.85, 2.64, 0x1d2b3a); win.position.set(-0.4, 2.55, 0); g.add(win);
  [-1, 1].forEach(function (end) {   // windshield and rear window
    var ws = box(0.06, 1.1, 2.2, 0x1d2b3a); ws.position.set(end * 5.01, 2.5, 0); g.add(ws);
  });
  var door = box(1.1, 2.1, 0.06, 0x2a3a4a); door.position.set(3.6, 1.55, 1.31); g.add(door);
  [[-3.3, 1.3], [3.3, 1.3], [-3.3, -1.3], [3.3, -1.3]].forEach(function (w) { var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 14), mat(0x1f1f22)); wh.rotation.x = Math.PI / 2; wh.position.set(w[0], 0.5, w[1]); g.add(wh); });
  var paint = paintPanel;
  [1, -1].forEach(function (sd) {   // KO HAWAIʻI PAE ʻĀINA on both sides
    var side = paint('KO HAWAIʻI PAE ʻĀINA', 7.4, 0.62, '#d4af37', '#14233a', 'bold {px}px Georgia'); side.position.set(-0.6, 1.75, sd * 1.315); if (sd < 0) side.rotation.y = Math.PI; g.add(side);
  });
  [1, -1].forEach(function (end) {   // destination boards, front and back
    var d = paint(dest, 2.0, 0.42, '#ffd34d', '#111111', 'bold {px}px system-ui, sans-serif'); d.position.set(end * 5.035, 3.17, 0); d.rotation.y = end * Math.PI / 2; g.add(d);
  });
  scene.add(g);
  colliders.push({ x: q.x, z: q.z, face: p.face, hw: 5.2, hd: 1.45, r: 5.6, bus: dest });
  p.size = [10, 3, 3]; return g;
}

// --- Puna: the Trading Post (Puna's community center) and the native seedling nursery
(function hub() {
  var g = new THREE.Group(); g.position.set(HUB.x, groundY(HUB.x, HUB.z), HUB.z);
  var a = box(10, 5, 8, 0xf1e6c5); a.position.set(-8, 2.5, 0); g.add(a);
  var b = box(10, 5, 8, 0xf1e6c5); b.position.set(8, 2.5, 4); g.add(b);
  var r1 = new THREE.Mesh(new THREE.ConeGeometry(8, 3, 4), mat(0xb3262b)); r1.position.set(-8, 6.5, 0); r1.rotation.y = Math.PI / 4; g.add(r1);
  var r2 = new THREE.Mesh(new THREE.ConeGeometry(8, 3, 4), mat(0xd4af37)); r2.position.set(8, 6.5, 4); r2.rotation.y = Math.PI / 4; g.add(r2);
  var l = label('Trading Post', 26); l.position.set(0, 14, 0); g.add(l); scene.add(g);
  colliders.push({ x: HUB.x - 8, z: HUB.z, face: 0, hw: 5.6, hd: 4.6, r: 9 }, { x: HUB.x + 8, z: HUB.z + 4, face: 0, hw: 5.6, hd: 4.6, r: 9 });
  var nu = new THREE.Group(); nu.position.set(NURSERY.x, groundY(NURSERY.x, NURSERY.z), NURSERY.z);
  var t = box(6, 1.2, 2.5, 0x6b4a2b); t.position.y = 0.6; nu.add(t);
  for (var i = 0; i < 5; i++) { var p = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 5), mat(0x3f9a4a)); p.position.set(-2 + i, 1.9, 0); nu.add(p); }
  var nl = label('Native Seedling Nursery', 30); nl.position.set(0, 8, 0); nu.add(nl); scene.add(nu);
})();
// --- Puna: KHPA Reading Room, Emporium (Kula Mele), Kaimū, KaRas bake stand, Puna St, Highway 130 to Hilo
building(PLACES.readingRoom, 12, 6, 9, 0xf1e6c5, 0x1f3557, 0xd4af37, 'KHPA Reading Room', 30);
(function emporium() {
  var p = PLACES.emporium; building(p, 16, 7, 11, 0xf3e2c4, 0xb3262b, 0x2f6b3a, 'Emporium · Kula Mele', 34);
  [-4.5, 4.5].forEach(function (r) {   // artisan tables out front
    var q = at(p, r, 9), t = box(4, 1, 2, 0x6b4a2b); t.position.set(q.x, groundY(q.x, q.z) + 0.5, q.z); t.rotation.y = p.face; scene.add(t);
    var cloth = box(4.2, 0.1, 2.2, r < 0 ? 0xd4af37 : 0x2f6b3a); cloth.position.set(q.x, groundY(q.x, q.z) + 1.05, q.z); cloth.rotation.y = p.face; scene.add(cloth);
  });
})();
var kaimuPalms = [];   // the Kaimū coconut palms (niu), defended in Palm Guard
(function kaimu() {
  var p = PLACES.kaimu, g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z) - 0.2, p.z); g.rotation.y = p.face;
  [[-4, -3], [4, -3], [-4, 3], [4, 3]].forEach(function (q) { var post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.6, 6), mat(0x6b4a2b)); post.position.set(q[0], 1.8, q[1]); g.add(post); });
  var roof = new THREE.Mesh(roofGeo, mat(0xb08d57)); roof.scale.set(10.5, 3.2, 8.5); roof.position.y = 5.2; g.add(roof);   // thatched hale roof
  var bench = box(6, 0.4, 1, 0x8a6a45); bench.position.set(0, 0.8, -1); g.add(bench);
  var l = label('Kaimū · Kalapana', 26); l.position.y = 10; g.add(l); scene.add(g); p.size = [9, 4, 7];
  // Young coconut palms on the new black sand, low enough to defend in Palm Guard. Each has its own frond colour for damage.
  var trunkM = mat(0x7a6448), fr = mulberry32(5);
  for (var i = 0; i < 9; i++) {
    var a = i / 9 * 6.283 + fr(), r = 12 + fr() * 14, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, y = groundY(x, z);
    if (y < 1) continue;
    var hgt = 3.4 + fr() * 1.8, frondM = windify(mat(0x3f8a3a), 0.16), palm = new THREE.Group(); palm.position.set(x, y, z); palm.rotation.set((fr() - 0.5) * 0.25, fr() * 6.28, (fr() - 0.5) * 0.25);
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, hgt, 6), trunkM); tr.position.y = hgt / 2; palm.add(tr);
    for (var f = 0; f < 6; f++) { var leaf = box(0.35, 0.08, 3.2, 0x3f8a3a); leaf.material = frondM; leaf.position.set(0, hgt, 0); leaf.rotation.set(0.55, f * 1.047, 0); leaf.translateZ(1.4); palm.add(leaf); }
    scene.add(palm); kaimuPalms.push({ x: x, z: z, top: y + hgt, mat: frondM, hp: 100, borers: 0, g: palm, h: hgt });   // v3.0: g and h for the niu
  }
})();
(function karasStand() {
  var p = PLACES.karas, g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z) - 0.2, p.z); g.rotation.y = p.face;
  var counter = box(6, 1.3, 1.6, 0xf3e2c4); counter.position.set(0, 0.65, 0); g.add(counter);
  var top = box(6.4, 0.15, 1.9, 0x8a6a45); top.position.set(0, 1.35, 0); g.add(top);
  [[-2.9, -0.6], [2.9, -0.6]].forEach(function (q) { var post = box(0.2, 3.4, 0.2, 0x6b4a2b); post.position.set(q[0], 1.7, q[1]); g.add(post); });
  [0xb3262b, 0xd4af37, 0x2f6b3a].forEach(function (c, i) { var stripe = box(2.2, 0.12, 2.6, c); stripe.position.set(-2.2 + i * 2.2, 3.45, 0); stripe.rotation.x = -0.12; g.add(stripe); });
  for (var i = 0; i < 4; i++) { var loaf = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), mat(0xb7793d)); loaf.scale.set(1.4, 0.7, 1); loaf.position.set(-1.8 + i * 1.2, 1.6, 0.2); g.add(loaf); }
  var l = label('KaRas Freshly Baked', 26); l.position.y = 7; g.add(l); scene.add(g);
  colliders.push({ x: p.x, z: p.z, face: p.face, hw: 3.4, hd: 1.1, r: 4.5 });
  p.door = at(p, 0, 3); p.size = [6, 3, 2];
})();
ribbon(densify([[-112, -60], [-110, 0], [-106, 40], [-104, 90]], 4), 6, 0x3d3a37, 0.12);
(function kalapanaRoad() { var k = at(PLACES.karas, 0, 7), m = at(PLACES.kaimu, 0, 16); ribbon(densify([[HUB.x + 10, HUB.z + 14], [110, -20], [k.x, k.z], [m.x, m.z]], 5), 6, 0x3d3a37, 0.12); })();
signPost(PLACES.punaSt, 'Puna St', 14);
building(PLACES.faithHouse, 10, 5, 9, 0x8fb59a, 0x9c3b2e, 0xf6efdc, null);
var gateBar = null;
(function road130() {
  var p = PLACES.hiloRoad;
  ribbon(densify([[HUB.x - 4, HUB.z - 14], [80, -160], [100, -240], [p.x, p.z + 4]], 5), 7, 0x3d3a37, 0.12);
  var g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z), p.z); g.rotation.y = p.face;
  [-5, 5].forEach(function (r) { var post = box(0.6, 3, 0.6, 0xf6efdc); post.position.set(r, 1.5, 0); g.add(post); });
  gateBar = box(10, 0.5, 0.4, 0xb3262b); gateBar.position.y = 2.2; g.add(gateBar);
  scene.add(g); kingdomBus({ x: at(p, 9, 2).x, z: at(p, 9, 2).z, face: p.face }, 'HILO'); p.size = [10, 3, 1];
})();

// --- Hilo: streets, Bayfront shops, Keawe St with the KHPA Office, Wailuku River bridge, Mokuola, bus stop
function hp(lx, z) { return { x: HILO_OX + lx, z: z }; }
(function hiloTown() {
  var kam = [], kea = [], hwy = [];
  for (var x = -145; x <= 62; x += 5) kam.push([HILO_OX + x, bayZ(x) + 14]);
  for (var x2 = -140; x2 <= 22; x2 += 5) kea.push([HILO_OX + x2, bayZ(x2) + 40]);
  ribbon(kam, 8, 0x3d3a37, 0.12); ribbon(kea, 7, 0x3d3a37, 0.12);
  for (var z = 290; z >= bayZ(-25) + 14; z -= 5) hwy.push([HILO_OX - 25, z]);
  ribbon(hwy, 8, 0x3d3a37, 0.12);
  var cols = [0xe8d5b0, 0xb9d3c2, 0xe6b8a2, 0xc9c3e0, 0xf0e3a8, 0xa9c8d8, 0xe2c6d0];
  function shop(lx, off, i) {
    var s = 0.0032 * lx, p = { x: HILO_OX + lx, z: bayZ(lx) + off, face: Math.atan2(s, -1) };
    building(p, 12, 6 + (i % 3), 8, cols[i % cols.length], null, 0x3d3a37, null);
    var aw = box(12.4, 0.3, 2.2, i % 2 ? 0xb3262b : 0x2f6b3a), q = at(p, 0, 5); aw.position.set(q.x, groundY(q.x, q.z) + 3.6, q.z); aw.rotation.y = p.face; scene.add(aw);
  }
  [-130, -115, -100, -85, -70, -55, -40, 5, 20, 35, 50].forEach(function (x, i) { shop(x, 24, i); });
  (function goldenBar() {
    var p = PLACES.goldenBar; building(p, 12, 6, 8, 0xd4af37, null, 0x14233a, 'Golden Shot Bar', 28);
    [0xb3262b, 0xd4af37, 0x2f6b3a].forEach(function (c, i) { var aw = box(4, 0.3, 2.4, c), q = at(p, -4 + i * 4, 5.1); aw.position.set(q.x, groundY(q.x, q.z) + 3.8, q.z); aw.rotation.y = p.face; scene.add(aw); });
    var bar = box(6, 1.2, 1, 0x6b4a2b), q2 = at(p, 0, 4.8); bar.position.set(q2.x, groundY(q2.x, q2.z) + 0.6, q2.z); bar.rotation.y = p.face; scene.add(bar);
  })();
  [-130, -115, -100, -85, -40, -10, 5].forEach(function (x, i) { shop(x, 50, i + 3); });
  building(PLACES.hiloOffice, 13, 7, 9, 0x1f3557, 0xd4af37, 0xd4af37, 'KHPA Office · 159 Keawe St', 38);
  // Wailuku River bridge and Mokuola footbridge
  var br = box(34, 0.6, 6, 0x8a8a8a); br.position.set(HILO_OX + WB_X, WB_H - 0.25, WB_Z); scene.add(br);
  var fb = box(5, 0.4, 42, 0x8a6a45); fb.position.set(HILO_OX + MOKUOLA_L.x, 1.5, -79); scene.add(fb);
  [['Hilo Bayfront', hp(-60, bayZ(-60) + 8), 26], ['Keawe St', hp(-105, bayZ(-105) + 33), 16], ['Wailuku River', hp(WB_X + 20, WB_Z - 6), 24], ['Mokuola', hp(MOKUOLA_L.x, MOKUOLA_L.z), 18]].forEach(function (s) { signPost(s[1], s[0], s[2]); });
  kingdomBus(PLACES.hiloBus, 'PUNA');
  var shelter = box(5, 0.3, 2.5, 0x2f6b3a), bq = at(PLACES.hiloBus, 3, -1.5); shelter.position.set(bq.x, groundY(bq.x, bq.z) + 3, bq.z); scene.add(shelter);
})();

// v2.3 Hilo: Kins Lei, Kinsley's keiki gymnastics studio on Keawe St. A lei of flowers across the front, and a mat beside it where
// three keiki tumble in the daytime (a cartwheel, a handstand, star jumps). The keiki are built the first time you come near.
var kinsKeiki = [], kinsT = 0;
// v2.8: Kins Lei is an indoor gym now: walls with a wide door, a sprung floor, a beam and a trampoline inside, and a roof that lifts
// away while you are inside (the camera looks down over the walls). Big coconut palms and kī planted all around it.
var KINS = { roof: null, inside: false, hw: 11, hd: 8, fy: 0 };
(function kinsLeiStudio() {
  var lx = 24, p = addPlace('kinsLei', 'hilo', lx, bayZ(lx) + 55, Math.atan2(0.0032 * lx, -1)), HW = KINS.hw, HD = KINS.hd, WH = 6.5, T = 0.4, RAMP = 5;
  var lo = 1e9, hi = -1e9; for (var r0 = -HW; r0 <= HW; r0 += 1) for (var f0 = -HD; f0 <= HD; f0 += 1) { var q0 = at(p, r0, f0), y0 = groundY(q0.x, q0.z); lo = Math.min(lo, y0); hi = Math.max(hi, y0); }
  var FY = hi + 0.15, rq = at(p, 0, HD + RAMP), ry = groundY(rq.x, rq.z); KINS.fy = FY; KINS.wh = WH;   // v3.5: the camera keeps under the wall tops inside
  KINS_DECK = { x: p.x - AREAS.hilo.ox, z: p.z, s: Math.sin(p.face), c: Math.cos(p.face), hw: HW, hd: HD, y: FY, ramp: RAMP, drop: Math.max(0, FY - ry) };   // the floor is level; a ramp runs down from the door
  var hall = new THREE.Group(); hall.position.set(p.x, FY, p.z); hall.rotation.y = p.face; scene.add(hall);
  var wallM = mat(0xfbeef2);
  var ph = FY - lo + 0.6, floor = box(HW * 2, ph, HD * 2, 0xc89a62); floor.position.y = -ph / 2; hall.add(floor);   // the floor on its plinth
  var ramp = box(5, 0.3, Math.hypot(RAMP, KINS_DECK.drop) + 0.4, 0xb08d57); ramp.position.set(0, -KINS_DECK.drop / 2 - 0.15, HD + RAMP / 2); ramp.rotation.x = Math.atan2(KINS_DECK.drop, RAMP); hall.add(ramp);
  function wall(cx, cz, w, d) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, WH, d), wallM); b.position.set(cx, WH / 2, cz); hall.add(b); var q = at(p, -cx, cz); colliders.push({ x: q.x, z: q.z, face: p.face, hw: Math.max(0.7, w / 2), hd: Math.max(0.7, d / 2), r: Math.max(w, d) / 2 + 1, h: WH, _gy: FY }); }   // thick enough that a running player can't slip through   // (the group's +x is at()'s −r)
  wall(0, -HD, HW * 2, T); wall(-HW, 0, T, HD * 2); wall(HW, 0, T, HD * 2);   // back and sides
  wall(-HW / 2 - 1.25, HD, HW - 2.5, T); wall(HW / 2 + 1.25, HD, HW - 2.5, T);   // the front, with a 5 m door in the middle
  var lintel = box(5, 1.2, T, 0x1fb5a8); lintel.position.set(0, WH - 0.6, HD); hall.add(lintel);
  var lq = at(p, 0, HD); camOnly.push({ x: lq.x, z: lq.z, face: p.face, hw: 2.7, hd: 0.6, r: 3.5, h: WH, bot: WH - 1.3, _gy: FY });   // v3.5 the camera doesn't pass through the lintel
  [-1, 1].forEach(function (sd) { [-4, 4].forEach(function (zz) { var wn = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.6, 2.6), WIN_MAT); wn.position.set(sd * (HW + 0.12), 3.3, zz); hall.add(wn); }); });   // windows that glow at night
  // inside (group x is mirrored from at(): the sprung floor sits at at(p, 5, -1)): the sprung floor, the beam, the trampoline, a mat, lei garlands
  var spring = box(9, 0.12, 9, 0x3b6fb6); spring.position.set(-5, 0.06, -1); hall.add(spring);
  var beam = box(6, 0.18, 0.3, 0xd9c7a3); beam.position.set(3, 0.95, -5.4); hall.add(beam);
  [-2.6, 2.6].forEach(function (o) { var leg = box(0.16, 0.9, 0.7, 0x2b2b30); leg.position.set(3 + o, 0.45, -5.4); hall.add(leg); });
  var tr = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.12, 20), mat(0x1fb5a8)); tr.position.set(7.2, 0.65, -2); hall.add(tr);
  var bed = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.14, 20), mat(0x1b1b1f)); bed.position.set(7.2, 0.67, -2); hall.add(bed);
  for (var lg = 0; lg < 4; lg++) { var tl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.65, 6), mat(0x2b2b30)); tl.position.set(7.2 + Math.cos(lg * 1.57) * 1.45, 0.32, -2 + Math.sin(lg * 1.57) * 1.45); hall.add(tl); }
  var pad = box(3, 0.25, 2, 0xff8fb1); pad.position.set(7, 0.12, 3.6); hall.add(pad);
  var fl = [0xff8fb1, 0xffd34d, 0xffffff, 0xff6f91], geo = new THREE.SphereGeometry(0.3, 8, 6);
  for (var i = 0; i <= 18; i++) { var sp = new THREE.Mesh(geo, mat(fl[i % 4])); sp.position.set(-8 + i * 16 / 18, 5 - Math.sin(i / 18 * Math.PI) * 1.4, -HD + 0.35); hall.add(sp); }   // the lei garland inside
  for (var j2 = 0; j2 <= 12; j2++) { var sp2 = new THREE.Mesh(geo, mat(fl[j2 % 4])); sp2.position.set(-3 + j2 * 0.5, WH - 1.4 - Math.sin(j2 / 12 * Math.PI) * 0.6, HD + 0.35); hall.add(sp2); }   // and over the door
  freezeG(hall);
  // the roof: lifts away while you are inside
  var roof = new THREE.Group(); roof.position.copy(hall.position); roof.rotation.y = p.face; scene.add(roof);
  [-1, 1].forEach(function (sd) { var rf = box(HW * 2 + 1.2, 0.35, HD + 1.2, 0x1fb5a8); rf.position.set(0, WH + 1.5, sd * HD / 2); rf.rotation.x = sd * 0.36; roof.add(rf); });
  var lb = label('Kins Lei Gymnastics · Keiki', 34); lb.position.y = WH + 5; roof.add(lb); freezeG(roof); KINS.roof = roof;
  var sl = label('Kins Lei Gymnastics', 22), sq = at(p, 0, HD + 0.5); sl.position.set(sq.x, FY + WH + 0.8, sq.z); scene.add(sl);
  p.door = at(p, 0, HD + RAMP + 1); p.size = [HW * 2, WH, HD * 2]; p.y0 = FY;
  // big coconut palms and kī all around (on clear ground, off the road)
  var trunkM = mat(0x7a6448), frondM = windify(mat(0x3f8a3a), 0.16), fr = mulberry32(28);
  [[-HW - 4, -HD - 3], [0, -HD - 4], [HW + 4, -HD - 3], [-HW - 5, 0], [HW + 5, 0], [-HW - 4, HD + 3], [HW + 4, HD + 3], [-HW - 9, -HD + 2], [HW + 9, -HD + 2], [-HW - 8, HD - 2], [HW + 8, HD - 2]].forEach(function (o) {
    var q = at(p, o[0], o[1]); if (!walkable(q.x, q.z) || onRoad(q.x, q.z, 1.5)) return; var y = groundY(q.x, q.z), hgt = 12 + fr() * 5, palm = new THREE.Group(); palm.position.set(q.x, y, q.z); palm.rotation.set((fr() - 0.5) * 0.18, fr() * 6.28, (fr() - 0.5) * 0.18);
    var trk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, hgt, 7), trunkM); trk.position.y = hgt / 2; palm.add(trk);
    for (var f = 0; f < 8; f++) { var leaf = box(0.6, 0.1, 5.2, 0x3f8a3a); leaf.material = frondM; leaf.position.set(0, hgt, 0); leaf.rotation.set(0.5, f * 0.785, 0); leaf.translateZ(2.3); palm.add(leaf); }
    for (var c = 0; c < 3; c++) { var nut = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 5), mat(0x6b5a2a)); nut.position.set(Math.cos(c * 2.1) * 0.4, hgt - 0.5, Math.sin(c * 2.1) * 0.4); palm.add(nut); }
    scene.add(palm); colliders.push({ x: q.x, z: q.z, face: 0, hw: 0.45, hd: 0.45, r: 0.8 }); KINS.palms = (KINS.palms | 0) + 1;
  });
  for (var k = 0; k < 28; k++) {   // kī all along the walls (none in front of the door)
    var side = k % 4, t = (Math.floor(k / 4) + 0.5) / 7, o2 = side === 0 ? [-HW + t * HW * 2, -HD - 1.4] : side === 1 ? [-HW - 1.4, -HD + t * HD * 2] : side === 2 ? [HW + 1.4, -HD + t * HD * 2] : [(t < 0.5 ? -HW + t * 2 * (HW - 3.5) : 3.5 + (t - 0.5) * 2 * (HW - 3.5)), HD + 1.4];
    var q2 = at(p, o2[0], o2[1]); if (!walkable(q2.x, q2.z) || onRoad(q2.x, q2.z, 0.8)) continue; var kg = kiPlant(q2.x, q2.z); kg.scale.set(1.4, 1.4, 1.4); freezeG(kg); KINS.ki = (KINS.ki | 0) + 1;
  }
})();
function kinsInside(x, z) { var p = PLACES.kinsLei; if (!p || areaAt(x).id !== 'hilo') return false; var dx = x - p.x, dz = z - p.z, f = dx * Math.sin(p.face) + dz * Math.cos(p.face), r = -dx * Math.cos(p.face) + dz * Math.sin(p.face); return Math.abs(r) < KINS.hw && Math.abs(f) < KINS.hd; }
// v3.1 Kona: Aliʻi Drive along Kailua Bay, the Kailua Pier, the kayak beach, the hale waʻa with a voyaging canoe at anchor and the
// kart track on its pad inland. Stylised, not to scale; the shops are made up. The monorail station is placed later (Chapter 6).
var KONA = { spots: {}, waa: null, karts: [] };
(function konaWorld() {
  var OX = KONA_OX, cz = function (x) { return konaCoast(x); }, P = function (id, lx, lz, face) { return addPlace(id, 'kona', lx, lz, face || 0); };
  // Aliʻi Drive along the shore, and a side road up to the kart track
  var ali = []; for (var x = -270; x <= 270; x += 15) ali.push([OX + x, cz(x) + 30]); ribbon(densify(ali, 5), 7, 0x3d3a37, 0.12);
  ribbon(densify([[OX + 10, cz(10) + 30], [OX + 14, 90], [OX + KART.x - KART.w - 14, KART.z]], 5), 6, 0x3d3a37, 0.12);
  P('konaTown', 0, 70, Math.PI); P('konaArrive', 24, cz(24) + 38, Math.PI);
  // shops along the inland side of the drive (made-up names)
  [[-200, 'Shave Ice', 0xf2d7c4], [-140, 'Kona Coffee', 0xe8dcc0], [200, 'Surf & Snorkel', 0xd9e6e2], [250, 'Poke Shop', 0xf0e2b8]].forEach(function (q, i) {
    var p = P('konaShop' + i, q[0], cz(q[0]) + 46, Math.PI); building(p, 9, 4.5, 7, q[2], 0x2f5d7a, 0xd4af37, q[1], 18);
  });
  // the Kailua Pier
  var z0 = cz(KPIER.x) + 6, z1 = z0 - KPIER.len, pg = new THREE.Group();
  var deck = box(KPIER.w * 2, 0.4, KPIER.len, 0x9a8a72); deck.position.set(OX + KPIER.x, KPIER.y - 0.2, (z0 + z1) / 2); pg.add(deck);
  for (var pz2 = z0 - 3; pz2 > z1; pz2 -= 6) [-1, 1].forEach(function (sd) { var pile = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 8, 6), mat(0x6b5a48)); pile.position.set(OX + KPIER.x + sd * (KPIER.w - 0.3), KPIER.y - 4.2, pz2); pg.add(pile); });
  [-1, 1].forEach(function (sd) { var rail = box(0.12, 0.12, KPIER.len, 0xd9d4c8); rail.position.set(OX + KPIER.x + sd * (KPIER.w - 0.1), KPIER.y + 0.9, (z0 + z1) / 2); pg.add(rail); });
  scene.add(pg);
  var pp = P('konaPier', KPIER.x, z0 + 3, Math.PI); signPost({ x: OX + KPIER.x + KPIER.w + 1.4, z: z0 + 2 }, 'Kailua Pier', 12);
  var fp = P('konaFish', KPIER.x, z1 + 4, Math.PI); KONA.spots.fish = { x: fp.x, z: fp.z };
  var bench = box(3, 0.4, 0.8, 0x8a6a45); bench.position.set(OX + KPIER.x + 1.6, KPIER.y + 0.45, z1 + 6); scene.add(bench);
  signPost({ x: OX + KPIER.x - KPIER.w + 0.4, z: z1 + 8 }, 'Fishing · Kailua Pier', 14);
  // the kayak beach: a rental hut and three kayaks on the sand
  var kx = 60, kp = P('konaKayak', kx, cz(kx) + 16, Math.PI); building(kp, 7, 3.4, 5, 0xf2e8d0, 0x1fb5a8, 0xd4af37, 'Kayaks · Kailua Bay', 18);
  [[-4, 0xf2c230], [0, 0xd2402f], [4, 0x1fb5a8]].forEach(function (q) { var ky = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mat(q[1])); ky.scale.set(0.45, 0.24, 2.1); ky.position.set(OX + kx + q[0], groundY(OX + kx + q[0], cz(kx) + 9) + 0.2, cz(kx) + 9); scene.add(ky); });
  KONA.spots.kayak = { x: kp.door.x, z: kp.door.z };
  // the hale waʻa (canoe house) and the waʻa kaulua at anchor off the beach
  var wx = 150, hp = P('konaSail', wx, cz(wx) + 16, Math.PI), hg = new THREE.Group(); hg.position.set(hp.x, groundY(hp.x, hp.z) - 0.2, hp.z); hg.rotation.y = hp.face;
  [[-5, -3], [5, -3], [-5, 3], [5, 3]].forEach(function (q) { var post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.8, 6), mat(0x6b4a2b)); post.position.set(q[0], 1.9, q[1]); hg.add(post); });
  var roof = new THREE.Mesh(roofGeo, mat(0xb08d57)); roof.scale.set(13, 3.4, 9); roof.position.y = 5.4; hg.add(roof);
  var hl = label('Hale waʻa · sailing', 22); hl.position.y = 10; hg.add(hl); scene.add(hg); colliders.push({ x: hp.x, z: hp.z, face: hp.face, hw: 0.4, hd: 0.4, r: 0.6 }); hp.size = [10, 4, 6];
  KONA.spots.sail = { x: at(hp, 0, 5).x, z: at(hp, 0, 5).z };
  var wg = new THREE.Group(), wz = cz(wx) - 16; wg.position.set(OX + wx, 0.2, wz); wg.rotation.y = 0.4;
  [-2.2, 2.2].forEach(function (hx) {
    var hull = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), mat(0x3a2a1e)); hull.scale.set(0.75, 0.65, 8.5); hull.position.set(hx, 0.25, 0); wg.add(hull);
    [-1, 1].forEach(function (e) { var tip = box(0.3, 1.6, 0.9, 0xe8e4da); tip.position.set(hx, 1.0, e * 8); tip.rotation.x = -e * 0.5; wg.add(tip); });   // the raised bow and stern pieces
  });
  var dk = box(5.4, 0.25, 7, 0x8a6a45); dk.position.set(0, 0.95, 0); wg.add(dk);
  var redM = new THREE.MeshLambertMaterial({ color: 0x8e2a24, side: THREE.DoubleSide });
  [[-1.6, 0.6], [1.4, -2.2]].forEach(function (q) {   // two masts with crab-claw sails: two spars from the foot, the sail between them
    var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 9, 6), mat(0x4a3a2a)); mast.position.set(q[0], 5.4, q[1]); wg.add(mast);
    var pts = [], foot = [q[0], 1.1, q[1]]; for (var i = 0; i <= 10; i++) { var t = i / 10, a = -0.35 + t * 0.95, r = 8.6 - Math.sin(t * Math.PI) * 1.4; pts.push([q[0], foot[1] + Math.cos(a) * r, q[1] + Math.sin(a) * r]); }
    var pos = []; for (var k = 0; k < pts.length - 1; k++) pos.push(foot[0], foot[1], foot[2], pts[k][0], pts[k][1], pts[k][2], pts[k + 1][0], pts[k + 1][1], pts[k + 1][2]);
    var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.computeVertexNormals(); wg.add(new THREE.Mesh(sg, redM));
  });
  var wl = label('Waʻa kaulua', 14); wl.position.y = 11.5; wg.add(wl); scene.add(wg); KONA.waa = wg;
  // the kart track: an oval with a kink, tyre stacks, a checkered start line and a hut
  var trk = []; for (var t = 0; t <= 64; t++) { var a2 = t / 64 * Math.PI * 2; trk.push([OX + KART.x + 62 * Math.cos(a2) + 7 * Math.sin(3 * a2), KART.z + 30 * Math.sin(a2)]); }
  ribbon(trk, 9, 0x2f2e2c, 0.16); KONA.track = trk;
  for (var c2 = 0; c2 < 10; c2++) { var cx2 = (c2 % 2 ? -1 : 1) * 0.5, sq = box(1, 0.05, 1.12, c2 % 2 ? 0xf6f2e8 : 0x1b1b1b); sq.position.set(OX + KART.x + 62 + cx2, KART.y + 0.22, KART.z - 4 + c2 * 0.9); scene.add(sq); }
  [[0.6, 1], [2.2, -1], [3.7, 1], [5.2, -1]].forEach(function (q) { var a3 = q[0], r3 = q[1]; for (var s3 = 0; s3 < 3; s3++) { var tire = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.45, 10), mat(0x1b1b1b)); tire.position.set(OX + KART.x + (62 + r3 * 9) * Math.cos(a3), KART.y + 0.25 + s3 * 0.45, KART.z + (30 + r3 * 9) * Math.sin(a3)); scene.add(tire); } });
  var khp = P('konaKart', KART.x - KART.w - 6, KART.z, Math.PI / 2); building(khp, 7, 3.4, 5, 0xe9e1cf, 0xd2402f, 0xd4af37, 'Kona Kart Track', 18);
  [[0xd2402f], [0x1fb5a8], [0xf2c230]].forEach(function (q, i) { var kg = new THREE.Group(), body = box(1.3, 0.35, 2.1, q[0]); body.position.y = 0.4; kg.add(body);
    [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].forEach(function (w) { var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 10), mat(0x111111)); wh.rotation.z = Math.PI / 2; wh.position.set(w[0], 0.28, w[1]); kg.add(wh); });
    kg.position.set(OX + KART.x - KART.w + 4 + i * 2.2, KART.y, KART.z + 6); scene.add(kg); KONA.karts.push(kg); });
  KONA.spots.kart = { x: khp.door.x, z: khp.door.z };
  // coconut palms along the beach (none on the pier, the huts or the hale waʻa)
  var fr = mulberry32(31), trunkM = mat(0x7a6448), frondM = windify(mat(0x3f8a3a), 0.16), n = 0;
  for (var k2 = 0; k2 < 60 && n < 16; k2++) {
    var px2 = -250 + fr() * 500, d2 = 5 + fr() * 7, pz3 = cz(px2) + d2; if (Math.abs(px2 - KPIER.x) < 10 || Math.abs(px2 - kx) < 10 || Math.abs(px2 - wx) < 12) continue;
    var y2 = groundY(OX + px2, pz3); if (y2 < 1) continue; n++;
    var hgt = 5 + fr() * 3, palm = new THREE.Group(); palm.position.set(OX + px2, y2, pz3); palm.rotation.set((fr() - 0.5) * 0.3, fr() * 6.28, (fr() - 0.5) * 0.3);
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, hgt, 6), trunkM); tr.position.y = hgt / 2; palm.add(tr);
    for (var f = 0; f < 6; f++) { var leaf = box(0.4, 0.08, 3.6, 0x3f8a3a); leaf.material = frondM; leaf.position.set(0, hgt, 0); leaf.rotation.set(0.55, f * 1.047, 0); leaf.translateZ(1.6); palm.add(leaf); }
    scene.add(palm);
  }
})();
// v3.4 KHPA Office inside (its own little area, local coordinates; world x = local x + OFF_OX). Walk in through the door on Keawe
// St: a lobby with the counter (Registration & Licensing), the photo booth for your ID and the Community Opportunities board; behind
// it, the offices of the Minister of Foreign Affairs (west) and the Attorney General (east). v3.5: a ceiling, and the spring-arm
// camera stays inside the rooms (before, there was no ceiling and the camera looked down over the walls). Floor at OFF_Y; walls are boxes with colliders; the furniture is built from simple shapes.
var OFF = { hw: 14, hd: 12, wh: 4.2, t: 0.4, inside: false, flags: [], screen: null, booth: null };
(function officeWorld() {
  var OX = OFF_OX, Y = OFF_Y, HW = OFF.hw, HD = OFF.hd, WH = OFF.wh, T = OFF.t;
  var g = new THREE.Group(); g.position.set(OX, Y, 0); scene.add(g);
  function lam(c, em) { return new THREE.MeshLambertMaterial({ color: c, emissive: em == null ? 0x1e1a16 : em }); }   // a little glow so the rooms read at night too
  var wallM = lam(0xf4ecd8), trimM = lam(0x1f3557, 0x0c1424), goldM = lam(0xd4af37, 0x3a2c08), woodM = lam(0x6b4a2b), koaM = lam(0x8a5a32);
  function bx(w, h, d, m, x, y, z, parent) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); (parent || g).add(b); return b; }
  function col(x, z, hw, hd, h) { colliders.push({ x: OX + x, z: z, face: 0, hw: Math.max(0.5, hw), hd: Math.max(0.5, hd), r: Math.max(hw, hd) + 1, h: h || 1.3, _gy: Y }); }   // v3.5 h for the spring-arm camera   // v3.5 h for the spring-arm camera
  function wall(x0, z0, x1, z1) {   // a straight wall from (x0, z0) to (x1, z1), along x or along z
    var w = Math.max(T, Math.abs(x1 - x0)), d = Math.max(T, Math.abs(z1 - z0)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    bx(w, WH, d, wallM, cx, WH / 2, cz); bx(w + 0.02, 0.35, d + 0.02, trimM, cx, 0.17, cz); bx(w + 0.04, 0.12, d + 0.04, goldM, cx, WH - 0.06, cz);   // baseboard and a gold cap
    col(cx, cz, Math.max(0.7, w / 2), Math.max(0.7, d / 2), WH);
  }
  // floors: polished stone in the lobby, a teal carpet for Foreign Affairs, burgundy for the Attorney General
  function floor(x0, z0, x1, z1, c) { var f = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), lam(c, 0x14120f)); f.rotation.x = -Math.PI / 2; f.position.set((x0 + x1) / 2, 0.02, (z0 + z1) / 2); g.add(f); return f; }
  floor(-HW, 0, HW, HD, 0xd9cfb8); floor(-HW, -HD, 0, 0, 0x2f5f6a); floor(0, -HD, HW, 0, 0x6a2f35);
  // v3.5 a ceiling for the spring-arm camera: one plane facing down (invisible from above), coffered with gold-rimmed light panels
  var ceil = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, HD * 2), lam(0xfaf4e4, 0x2a2620)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, WH - 0.01, 0); g.add(ceil); OFF.ceil = ceil;
  [[-7, 6], [7, 6], [-7, -6], [7, -6]].forEach(function (q) { var pn = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), lam(0xfff6d8, 0x8a7a50)); pn.rotation.x = Math.PI / 2; pn.position.set(q[0], WH - 0.03, q[1]); g.add(pn);
    var rim = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.5), goldM); rim.rotation.x = Math.PI / 2; rim.position.set(q[0], WH - 0.02, q[1]); g.add(rim); });
  var emb = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 40), lam(0xd4af37, 0x3a2c08)); emb.rotation.x = -Math.PI / 2; emb.position.set(0, 0.04, 8); g.add(emb);   // a gold ring in the lobby floor
  // walls: the front with the doorway, the back, the sides, the partition with two office doors, and the wall between the offices
  wall(-HW, HD, -2, HD); wall(2, HD, HW, HD); wall(-HW, -HD, HW, -HD); wall(-HW, -HD, -HW, HD); wall(HW, -HD, HW, HD);
  wall(-HW, 0, -8.3, 0); wall(-5.7, 0, 5.7, 0); wall(8.3, 0, HW, 0); wall(0, -HD, 0, 0);
  camOnly.push({ x: OX, z: HD, face: 0, hw: 2.1, hd: 0.7, r: 3, h: WH, _gy: Y });   // v3.5: the boom doesn't go out the street door (nothing is built out there)
  [[-7, 0], [7, 0]].forEach(function (d) { camOnly.push({ x: OX + d[0], z: d[1], face: 0, hw: 1.6, hd: 0.6, r: 2.5, h: WH, bot: 2.85, _gy: Y }); });   // and not through a lintel
  [[0, HD, 4], [-7, 0, 2.6], [7, 0, 2.6]].forEach(function (d) { bx(d[2] + 0.4, WH - 2.9, T + 0.1, wallM, d[0], 2.9 + (WH - 2.9) / 2, d[1]); bx(d[2] + 0.5, 0.18, T + 0.14, goldM, d[0], 2.95, d[1]); });   // lintels over the doorways
  [-8, -4.8, 4.8, 8].forEach(function (x) { var wn = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 0.16), WIN_MAT); wn.position.set(x, 2.3, HD - 0.05); g.add(wn); });   // front windows (they glow at night)
  // the counter (Registration & Licensing)
  bx(6.4, 1.1, 1, woodM, 0, 0.55, 3.6); bx(6.6, 0.08, 1.2, goldM, 0, 1.14, 3.6); col(0, 3.6, 3.3, 0.6);
  [-2, 2].forEach(function (x) { bx(0.5, 0.5, 0.4, lam(0xf6efdc), x, 1.4, 3.5); });   // trays of forms
  var bell = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 6, 0, 6.283, 0, 1.6), goldM); bell.position.set(0.8, 1.18, 3.7); g.add(bell);
  // benches by the door, potted palms in the corners
  [-6.5, 6.5].forEach(function (x) { bx(3.2, 0.12, 0.8, koaM, x, 0.5, 10.6); [-1.3, 1.3].forEach(function (o) { bx(0.12, 0.5, 0.7, trimM, x + o, 0.25, 10.6); }); col(x, 10.6, 1.6, 0.5); });
  [[-13, 10.8], [13, 10.8], [-13, 1.2], [13, 1.2], [-1.2, -1.2], [1.2, -1.2]].forEach(function (q, i) {
    if (i >= 4) return; var pot = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.6, 10), lam(0xb3622b)); pot.position.set(q[0], 0.3, q[1]); g.add(pot);
    for (var f = 0; f < 6; f++) { var lf = bx(0.18, 0.05, 1.3, lam(0x3f8a3a, 0x0a1a08), q[0], 1.2, q[1]); lf.rotation.set(-0.6, f * 1.05, 0); lf.translateZ(0.5); }
    var st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.9, 6), woodM); st.position.set(q[0], 0.95, q[1]); g.add(st); col(q[0], q[1], 0.5, 0.5);
  });
  // the Hawaiian flag on poles by the counter and in each office (drawn: eight stripes and the Union Jack canton)
  var flagTex = (function () { try { var c = document.createElement('canvas'); c.width = 256; c.height = 128; var x = c.getContext('2d'), cs = ['#ffffff', '#c8102e', '#012169'];
    for (var i = 0; i < 8; i++) { x.fillStyle = cs[i % 3]; x.fillRect(0, i * 16, 256, 16); } x.fillStyle = '#012169'; x.fillRect(0, 0, 112, 64);
    x.strokeStyle = '#ffffff'; x.lineWidth = 12; x.beginPath(); x.moveTo(0, 0); x.lineTo(112, 64); x.moveTo(112, 0); x.lineTo(0, 64); x.stroke(); x.strokeStyle = '#c8102e'; x.lineWidth = 4; x.stroke();
    x.fillStyle = '#ffffff'; x.fillRect(46, 0, 20, 64); x.fillRect(0, 22, 112, 20); x.fillStyle = '#c8102e'; x.fillRect(50, 0, 12, 64); x.fillRect(0, 26, 112, 12); return new THREE.CanvasTexture(c); } catch (e) { return null; } })();
  function flag(x, z, rot) {
    var fg = new THREE.Group(); fg.position.set(x, 0, z); fg.rotation.y = rot || 0; g.add(fg);
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.2, 6), goldM); pole.position.y = 1.6; fg.add(pole);
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.12, 10), trimM); base.position.y = 0.06; fg.add(base);
    var cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6, 6, 1), flagTex ? new THREE.MeshLambertMaterial({ map: flagTex, side: THREE.DoubleSide, emissive: 0x1e1a16 }) : lam(0xc8102e)); cloth.position.set(0.62, 2.75, 0); fg.add(cloth);
    OFF.flags.push(cloth); col(x, z, 0.4, 0.4); return fg;
  }
  flag(-3.8, 2.2); flag(-12.6, -1.4); flag(12.6, -1.4, Math.PI);
  // Community Opportunities board (west of the lobby): a tall lit screen on a stand
  var sc = new THREE.Group(); sc.position.set(-10.8, 0, 8.2); sc.rotation.y = Math.PI / 2 - 0.35; g.add(sc);
  bx(0.2, 1.6, 0.2, trimM, 0, 0.8, 0, sc); var frame = bx(2.6, 1.7, 0.16, trimM, 0, 2.3, 0, sc);
  var scr = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), new THREE.MeshBasicMaterial({ color: 0x2f7fae })); scr.position.set(0, 2.3, 0.09); sc.add(scr); OFF.screen = scr;
  [0.45, 0.1, -0.25].forEach(function (yy, i) { var ln = new THREE.Mesh(new THREE.PlaneGeometry(1.9 - i * 0.4, 0.14), new THREE.MeshBasicMaterial({ color: i ? 0xf6efdc : 0xd4af37 })); ln.position.set(-0.1, 2.3 + yy, 0.1); sc.add(ln); });
  col(-10.8, 8.2, 1.2, 0.6);
  // the photo booth (east of the lobby): a backdrop, a stool, a camera on a tripod and a ring light
  var bo = new THREE.Group(); bo.position.set(10.8, 0, 8.2); bo.rotation.y = -Math.PI / 2 + 0.35; g.add(bo); OFF.booth = bo;
  bx(2.6, 2.8, 0.14, lam(0x2c4a74, 0x0c1424), 0, 1.4, -1.3, bo); bx(2.8, 0.14, 0.3, goldM, 0, 2.85, -1.25, bo);
  var stool = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.6, 12), koaM); stool.position.set(0, 0.3, -0.5); bo.add(stool);
  [-0.35, 0, 0.35].forEach(function (o, i) { var lg = bx(0.04, 1.3, 0.04, trimM, o, 0.62, 1.2 + (i === 1 ? 0.3 : 0), bo); lg.rotation.x = i === 1 ? -0.25 : 0; lg.rotation.z = i === 0 ? 0.2 : i === 2 ? -0.2 : 0; });
  bx(0.4, 0.28, 0.3, lam(0x1b1b1f), 0, 1.36, 1.2, bo); var lens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 10), lam(0x2b2b30)); lens.rotation.x = Math.PI / 2; lens.position.set(0, 1.36, 1.0); bo.add(lens);
  var ringL = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 24), new THREE.MeshBasicMaterial({ color: 0xfff6d8 })); ringL.position.set(0, 1.36, 1.02); bo.add(ringL);
  col(10.8, 8.2, 1.4, 1.4);
  // Foreign Affairs (west office): a koa desk, two chairs, a globe, and the waʻa photo on the wall (placed with the art later)
  bx(3.6, 0.9, 1.6, koaM, -7, 0.45, -7); bx(3.7, 0.06, 1.7, goldM, -7, 0.92, -7); col(-7, -7, 1.9, 0.9);
  [-8.3, -5.7].forEach(function (x) { bx(0.7, 0.5, 0.7, trimM, x, 0.25, -4.9); bx(0.7, 0.9, 0.12, trimM, x, 0.7, -4.6); col(x, -4.9, 0.45, 0.45); });
  var globe = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 12), lam(0x2f7fae, 0x0a1a2a)); globe.position.set(-12, 1.4, -10); g.add(globe);
  var gst = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.25, 0.9, 8), woodM); gst.position.set(-12, 0.45, -10); g.add(gst); col(-12, -10, 0.5, 0.5);
  [[-9, 0.5], [-5, -0.8]].forEach(function (o) { var land = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 6, o[0] * 0.1, 0.8, 0.8 + o[1] * 0.2, 0.5), lam(0x4f8a3a)); land.position.copy(globe.position); land.scale.set(1.01, 1.01, 1.01); g.add(land); });
  // Attorney General (east office): a desk with the scales, law books on the shelves, the survey map on the wall
  bx(3.6, 0.9, 1.6, woodM, 7, 0.45, -7); bx(3.7, 0.06, 1.7, goldM, 7, 0.92, -7); col(7, -7, 1.9, 0.9);
  [5.7, 8.3].forEach(function (x) { bx(0.7, 0.5, 0.7, trimM, x, 0.25, -4.9); bx(0.7, 0.9, 0.12, trimM, x, 0.7, -4.6); col(x, -4.9, 0.45, 0.45); });
  var sca = new THREE.Group(); sca.position.set(6.2, 0.95, -7.1); g.add(sca); bx(0.05, 0.6, 0.05, goldM, 0, 0.3, 0, sca); bx(0.7, 0.04, 0.04, goldM, 0, 0.6, 0, sca);
  [-0.33, 0.33].forEach(function (o) { var pan = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.04, 10), goldM); pan.position.set(o, 0.38, 0); sca.add(pan); });
  var bookC = [0x6a2f35, 0x1f3557, 0x2f6b3a, 0x8a6a2a, 0x3a2a26];
  [3.2, 6.4, 9.6].forEach(function (x) { bx(2.8, 3, 0.6, woodM, x, 1.5, -11.45); for (var sh = 0; sh < 4; sh++) for (var b = 0; b < 9; b++) { var bk = bx(0.24, 0.5 + (b % 3) * 0.06, 0.4, lam(bookC[(b + sh) % 5], 0x0a0806), x - 1.1 + b * 0.27, 0.45 + sh * 0.72, -11.25); bk.rotation.z = b % 4 === 3 ? 0.12 : 0; } col(x, -11.45, 1.4, 0.5); });
  // labels: the counter, the two offices, the board, the booth and the way out
  [['Registration & Licensing', 0, 3.4, 3.6, 22], ['Minister of Foreign Affairs', -7, 4.7, 0.3, 26], ['Attorney General', 7, 4.7, 0.3, 20], ['Community Opportunities', -10.8, 4.1, 8.2, 26], ['ID photo booth', 10.8, 3.6, 8.2, 16], ['Way out · Keawe St', 0, 4.6, 12.2, 20]].forEach(function (L) { var lb = label(L[0], L[4]); lb.position.set(L[1], L[2], L[3]); g.add(lb); });
  freezeG(g);
  // places (the people stand at these; the doors and boards are where you hold F)
  addPlace('offLobby', 'office', 0, 8.4, Math.PI); addPlace('offExit', 'office', 0, 11.3, Math.PI);
  addPlace('offClerk', 'office', 0, 2.4, 0); addPlace('offDesk', 'office', 0, 5.0, Math.PI);
  addPlace('offBooth', 'office', 9.6, 7.4, Math.PI); addPlace('offPortal', 'office', -9.6, 7.4, Math.PI);
  addPlace('offMinister', 'office', -7, -8.8, 0); addPlace('offAG', 'office', 7, -8.8, 0);
  PLACES.offMinister.door = { x: OX - 7, z: -4.2 }; PLACES.offAG.door = { x: OX + 7, z: -4.2 };
})();
// v2.3 Ka Lae (South Point), Chapter 4. A windswept grass plain sloping down to low sea cliffs at the point, a row of wind
// turbines on the rise behind it (stylised, not to scale), the community longhouse lined with kī, and the biogas digester.
var KAL = { sections: [], ki: [], lamps: [], turbines: [], stove: null, steam: [], digester: null, dome: null, label: null, split: null };
(function kalaeWorld() {
  var A = AREAS.kalae, gy = function (x, z) { return groundY(x, z); };
  ribbon(densify([[KAL_OX + 10, 300], [KAL_OX + 10, 120], [KAL_OX + 8, -20], [KAL_OX + 4, -128]], 5), 6, 0x3d3a37, 0.12);   // South Point Road
  kingdomBus(PLACES.kalBus, 'HILO');
  var pt = PLACES.kalPoint; signPost(at(pt, 4, -2), 'Ka Lae · southernmost point of the 50 states', 34);
  // wind turbines on the rise (stylised)
  for (var i = 0; i < 8; i++) {
    var tx = KAL_OX - 210 + i * 60, tz = 236 + Math.sin(i * 1.7) * 18, ty = gy(tx, tz), g = new THREE.Group(); g.position.set(tx, ty, tz); scene.add(g);
    var tw = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 38, 10), mat(0xf2f2ee)); tw.position.y = 19; g.add(tw);
    var nac = box(1.4, 1.4, 3.4, 0xf2f2ee); nac.position.set(0, 38.4, 0.4); g.add(nac);
    var hub = new THREE.Group(); hub.position.set(0, 38.4, -1.4); g.add(hub);
    for (var b = 0; b < 3; b++) { var bl = box(0.7, 15, 0.25, 0xf7f7f3); bl.position.y = 7.5; var arm = new THREE.Group(); arm.rotation.z = b * 2.094; arm.add(bl); hub.add(arm); }
    hub.rotation.z = i; KAL.turbines.push(hub);
  }
  // the community longhouse: five sections under one long thatched roof (they become separate hale in Hoʻoulu)
  var p = PLACES.kalLonghouse, wood = 0xb38b5d, thatch = 0x9c7a3c;
  for (var s = 0; s < 5; s++) {
    var r = -10 + s * 5, q = at(p, r, 0), sg = new THREE.Group(); sg.position.set(q.x, gy(p.x, p.z) - 0.3, q.z); sg.rotation.y = p.face; scene.add(sg);
    var wall = box(5.02, 3.2, 7, wood); wall.position.y = 1.6; sg.add(wall);
    [-1, 1].forEach(function (sd) { var rf = box(5.3, 0.3, 4.9, thatch); rf.position.set(0, 4.3, sd * 1.9); rf.rotation.x = sd * 0.62; sg.add(rf); });
    if (s === 2) { var dr = box(1.4, 2.3, 0.2, 0x5b4028); dr.position.set(0, 1.25, 3.55); sg.add(dr); }
    if (s === 0 || s === 4) { var gab = box(0.2, 2.6, 6, 0xa27a4c); gab.position.set((s === 0 ? -1 : 1) * 2.52, 4, 0); sg.add(gab); }
    var col = { x: q.x, z: q.z, face: p.face, hw: 3.1, hd: 4.1, r: 5.5 }; colliders.push(col);
    KAL.sections.push({ g: sg, col: col, r0: r, home: { x: q.x, z: q.z } });
  }
  KAL.label = label('Community longhouse', 30); KAL.label.position.set(p.x, gy(p.x, p.z) + 10, p.z); scene.add(KAL.label);
  p.door = at(p, 0, 6); p.size = [25, 4, 7];
  // kī spots along both long sides (planted in Chapter 4)
  [-9, -3, 3, 9].forEach(function (r2) { [-5.4, 5.4].forEach(function (f2) { var q2 = at(p, r2, f2); KAL.ki.push({ id: 'k' + KAL.ki.length, x: q2.x, z: q2.z, g: null }); }); });
  // the biogas stove at the east end (blue flame once the digester makes enough gas) and lamps along the path
  var sq = at(p, 12.2, 2), stove = new THREE.Group(); stove.position.set(sq.x, gy(sq.x, sq.z), sq.z); scene.add(stove);
  var body = box(1, 0.9, 0.8, 0x3a3a40); body.position.y = 0.45; stove.add(body);
  var fl = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x4aa3ff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); fl.scale.set(0.5, 0.7, 1); fl.position.y = 1.2; fl.visible = false; stove.add(fl);
  KAL.stove = { g: stove, flame: fl };
  for (var l = 0; l < 6; l++) {
    var lq = at(p, -14 + l * 6, 9.5), lp = new THREE.Group(); lp.position.set(lq.x, gy(lq.x, lq.z), lq.z); scene.add(lp);
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 6), mat(0x3a3a40)); post.position.y = 1.3; lp.add(post);
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0x55534c })); bulb.position.y = 2.7; lp.add(bulb);
    KAL.lamps.push(bulb);
  }
  // the biogas digester: a tank, a gas dome that rises as it fills, a hopper for clippings, and a gas pipe to the longhouse
  var d = PLACES.kalDigester, dg = new THREE.Group(); dg.position.set(d.x, gy(d.x, d.z), d.z); dg.rotation.y = d.face; scene.add(dg);
  var tank = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.9, 2.4, 18), mat(0x2f4a35)); tank.position.y = 1.2; dg.add(tank);
  var dome = new THREE.Mesh(new THREE.SphereGeometry(1.75, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xc9b48a)); dome.position.y = 2.4; dome.scale.y = 0.25; dg.add(dome);
  var hop = box(1.2, 1, 1.2, 0x6b4a2b); hop.position.set(0, 1.4, 2.3); dg.add(hop);
  var pq = at(d, 0, 0), lh = PLACES.kalLonghouse, pipeLen = dist(d.x, d.z, lh.x, lh.z) - 14, pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, Math.max(2, pipeLen), 6), mat(0x8a8a8a));
  pipe.rotation.z = Math.PI / 2; var pg = new THREE.Group(); pg.position.set((d.x + lh.x) / 2 + 3, gy((d.x + lh.x) / 2, (d.z + lh.z) / 2) + 0.12, (d.z + lh.z) / 2); pg.rotation.y = Math.atan2(lh.x - d.x, lh.z - d.z) + Math.PI / 2; pg.add(pipe); scene.add(pg);
  var dl = label('Biogas digester', 22); dl.position.set(d.x, gy(d.x, d.z) + 6.5, d.z); scene.add(dl);
  colliders.push({ x: d.x, z: d.z, face: d.face, hw: 2.2, hd: 2.2, r: 3 });
  d.door = at(d, 0, 3.6);
  KAL.digester = dg; KAL.dome = dome;
})();
// --- Hilo: Highway 19 bus stop and Honoliʻi lookout
kingdomBus(PLACES.hiloBus19, 'HONOKAʻA');
(function honoliiLookout() {
  var p = PLACES.honolii; signPost(at(p, 6, -2), 'Honoliʻi Beach Park', 26); p.size = [6, 2, 2];
  var rail = box(12, 0.15, 0.15, 0xf6efdc), q = at(p, 0, 3); rail.position.set(q.x, groundY(q.x, q.z) + 1.1, q.z); rail.rotation.y = p.face; scene.add(rail);
})();

// v1.3 Hilo: the Kamehameha I statue at Wailoa, on a stone pedestal facing Hilo Bay. Bronze, finished in gold leaf, 14 ft (4.3 m).
// A respectful, simplified figure: feather cloak and sash, crested helmet, right arm extended, spear in the left hand.
(function kamehamehaStatue() {
  var p = PLACES.kamStatue, gy = groundY(p.x, p.z), g = new THREE.Group(); g.position.set(p.x, gy, p.z); g.rotation.y = p.face;
  var stone = 0x6f6a63, bronze = 0x4a3420, gold = 0xd4af37;
  var lawn = new THREE.Mesh(new THREE.CircleGeometry(9, 28), mat(0x5d9a46)); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.06; g.add(lawn);
  var s1 = box(5.2, 0.6, 5.2, 0x5a5650); s1.position.y = 0.3; g.add(s1);
  var s2 = box(3.6, 2.6, 3.6, stone); s2.position.y = 1.9; g.add(s2);
  var s3 = box(4.0, 0.4, 4.0, 0x5a5650); s3.position.y = 3.4; g.add(s3);
  var plaque = box(1.6, 0.9, 0.06, 0x8a6a2a); plaque.position.set(0, 1.9, 1.82); g.add(plaque);
  var F = new THREE.Group(); F.position.y = 3.6; g.add(F);   // the figure, 4.3 m tall from the top of the pedestal
  function part(geo, col, x, y, z, rx, ry, rz) { var m = new THREE.Mesh(geo, mat(col)); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); F.add(m); return m; }
  part(new THREE.CylinderGeometry(0.17, 0.14, 1.9, 8), bronze, -0.26, 0.95, 0);   // legs
  part(new THREE.CylinderGeometry(0.17, 0.14, 1.9, 8), bronze, 0.26, 0.95, 0.06);
  part(new THREE.BoxGeometry(0.8, 0.5, 0.5), gold, 0, 1.95, 0);                   // malo
  part(new THREE.CylinderGeometry(0.42, 0.36, 1.3, 10), bronze, 0, 2.8, 0);         // torso
  part(new THREE.BoxGeometry(0.16, 1.5, 0.9), gold, 0, 2.75, 0.05, 0, 0, 0.55);      // sash across the chest
  var cloak = part(new THREE.CylinderGeometry(0.55, 0.95, 2.6, 14, 1, true, Math.PI * 0.55, Math.PI * 0.9), gold, 0, 2.15, -0.05);   // ʻahuʻula, the feather cloak, behind
  cloak.material.side = THREE.DoubleSide;
  part(new THREE.SphereGeometry(0.28, 12, 10), bronze, 0, 3.72, 0.02);              // head
  part(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold, 0, 3.8, 0);   // mahiole, the helmet
  part(new THREE.BoxGeometry(0.1, 0.32, 0.6), gold, 0, 4.12, 0);                    // its crest
  part(new THREE.CylinderGeometry(0.1, 0.09, 1.25, 8), bronze, 0.62, 3.05, 0.42, 1.3, 0, -0.35);   // right arm, extended forward
  part(new THREE.SphereGeometry(0.12, 8, 6), bronze, 0.82, 3.0, 1.0);               // open hand
  part(new THREE.CylinderGeometry(0.1, 0.09, 1.1, 8), bronze, -0.55, 2.7, 0.05, 0, 0, 0.35);   // left arm, down to the spear
  part(new THREE.CylinderGeometry(0.035, 0.035, 5.2, 6), gold, -0.78, 2.3, 0.1);    // ihe, the spear
  scene.add(g);
  colliders.push({ x: p.x, z: p.z, face: p.face, hw: 2.7, hd: 2.7, r: 3.8 }); p.size = [5, 4, 5];
})();

// --- Honokaʻa: Māmane St storefronts, the People's Theatre, the trail and lookout above the cove
function honP(lx, z) { return { x: HON_OX + lx, z: z }; }
(function honokaaTown() {
  var st = []; for (var x = -150; x <= 160; x += 5) st.push([HON_OX + x, 40 + Math.sin(x * 0.01) * 4]);
  ribbon(st, 8, 0x3d3a37, 0.12);
  var cols = [0xe9dcc0, 0xc9d8c4, 0xe7c3a8, 0xd8d0e6, 0xf0e3a8, 0xbfd3dd];
  [-130, -115, -100, -85, -70, 0, 40, 55, 70, 85, 100, 115].forEach(function (x, i) {
    var z0 = 40 + Math.sin(x * 0.01) * 4, side = i % 2 ? 1 : -1, p = { x: HON_OX + x, z: z0 + side * 14, face: side > 0 ? Math.PI : 0 };
    var g = building(p, 11, 5 + (i % 3), 8, cols[i % cols.length], null, 0x5b4028, null);
    var front = box(11, 2.4, 0.4, cols[(i + 2) % cols.length]); front.position.set(0, 7 + (i % 3), 4.1); g.add(front);   // plantation-era false front
  });
  building(PLACES.honTheatre, 18, 9, 12, 0xd9c7a5, null, 0xb3262b, "Honokaʻa People's Theatre", 40);
  signPost(honP(-10, 48), 'Māmane St', 16);
  kingdomBus(PLACES.honBus, 'HILO');
  var lk = PLACES.honLookout, cv = PLACES.honCove;
  ribbon(densify([[HON_OX + 30, 36], [lk.x, lk.z + 6], [lk.x, lk.z - 20], [cv.x, cv.z + 6]], 4), 3, 0x8a6a45, 0.15);   // trail down to the cove
  signPost(at(lk, 4, 0), 'Lookout · Cove trail', 20); lk.size = [4, 2, 2];
  var rail = box(14, 0.15, 0.15, 0xf6efdc), q = at(lk, 0, 4); rail.position.set(q.x, groundY(q.x, q.z) + 1.1, q.z); rail.rotation.y = lk.face; scene.add(rail);
  var rockM = mat(0x161618), rr = mulberry32(21);
  for (var i = 0; i < 16; i++) {   // boulders along the cove shore
    var x = cv.x + (rr() - 0.5) * 50, z = cliffZ(x - HON_OX) + rr() * 3 - 0.5, rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + rr() * 0.9, 0), rockM);
    rk.position.set(x, Math.max(0.2, groundY(x, z)) + 0.2, z); rk.rotation.set(rr() * 3, rr() * 3, 0); scene.add(rk);
  }
})();

// --- v1.2 Honokaʻa: the Dramalani Chicken Run, Mamacita's fenced run up mauka of Māmane St (the chicken run game: chicken-run.js)
var FARM_L = { x: -16, z: 114 }, FARM_W = 28, FARM_D = 20, farm = { hens: [], mama: null, t: 0 };
addPlace('honFarm', 'honokaa', FARM_L.x, FARM_L.z - FARM_D / 2 - 2.5, Math.PI);   // the gate, on the town side
(function dramalaniFarm() {
  var cx = HON_OX + FARM_L.x, cz = FARM_L.z, hw = FARM_W / 2, hd = FARM_D / 2, gate = PLACES.honFarm;
  ribbon(densify([[cx, 45], [cx, cz - hd - 1]], 4), 3, 0x8a6a45, 0.15);   // dirt road up from Māmane St
  signPost(honP(FARM_L.x - 5, 50), 'Dramalani Chicken Run', 22);
  signPost(at(gate, 3.2, 0.5), 'Dramalani Chicken Run · Mamacita', 26); gate.size = [4, 2, 2];
  // fence: posts every 2 m, two wire rails, a gate gap on the town side
  var posts = [], postM = mat(0x7a5a3a), railM = mat(0xc9ced1);
  for (var x = -hw; x <= hw + 0.01; x += 2) { posts.push([x, -hd]); posts.push([x, hd]); }
  for (var z = -hd + 2; z <= hd - 1.99; z += 2) { posts.push([-hw, z]); posts.push([hw, z]); }
  posts = posts.filter(function (q) { return !(Math.abs(q[1] + hd) < 0.01 && Math.abs(q[0]) < 1.9); });
  var inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1.4, 0.16), postM, posts.length), d = new THREE.Object3D();
  posts.forEach(function (q, i) { d.position.set(cx + q[0], groundY(cx + q[0], cz + q[1]) + 0.7, cz + q[1]); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); });
  scene.add(inst);
  function rail(x0, z0, x1, z1) { [0.55, 1.15].forEach(function (y) { var len = Math.hypot(x1 - x0, z1 - z0), r = box(len, 0.05, 0.05, 0xc9ced1); r.material = railM;
    r.position.set(cx + (x0 + x1) / 2, groundY(cx + (x0 + x1) / 2, cz + (z0 + z1) / 2) + y, cz + (z0 + z1) / 2); r.rotation.y = -Math.atan2(z1 - z0, x1 - x0); scene.add(r); }); }
  rail(-hw, hd, hw, hd); rail(-hw, -hd, -hw, hd); rail(hw, -hd, hw, hd); rail(-hw, -hd, -2, -hd); rail(2, -hd, hw, -hd);
  colliders.push({ x: cx, z: cz + hd, face: 0, hw: hw + 0.3, hd: 0.35, r: hw + 1 }, { x: cx - hw, z: cz, face: 0, hw: 0.35, hd: hd + 0.3, r: hd + 1 },
                 { x: cx + hw, z: cz, face: 0, hw: 0.35, hd: hd + 0.3, r: hd + 1 }, { x: cx - (hw + 2) / 2, z: cz - hd, face: 0, hw: (hw - 2) / 2, hd: 0.35, r: hw },
                 { x: cx + (hw + 2) / 2, z: cz - hd, face: 0, hw: (hw - 2) / 2, hd: 0.35, r: hw });
  var coop = building({ x: cx, z: cz + hd - 3.4, face: Math.PI }, 6, 2.6, 4, 0xb3262b, 0x9aa3a8, 0x3d2a1c, 'Dramalani', 14);
  var ramp = box(1.1, 0.12, 2, 0x8a6a45), rq = { x: cx, z: cz + hd - 6.2 }; ramp.position.set(rq.x, groundY(rq.x, rq.z) + 0.3, rq.z); ramp.rotation.x = 0.25; scene.add(ramp);
  var feeder = box(1.2, 0.5, 0.6, 0xc9c2b3); feeder.position.set(cx - 5, groundY(cx - 5, cz) + 0.25, cz); scene.add(feeder);
  // the hens, and Mamacita by the gate (a hibiscus behind her comb)
  var redM = mat(0xd2232a), beakM = mat(0xf2c14e), legM = mat(0xe08a2a), eyeM = mat(0x111111), cols = [0xf3ead8, 0x8a4a24, 0x2b2b30, 0xc98a55, 0xe9dcc0, 0x6b3a1e];
  function hen3D(col, mama) {
    var g = new THREE.Group(), bm = mat(col);
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), bm); body.scale.set(0.85, 0.8, 1.15); body.position.y = 0.42; g.add(body);
    var tail = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mama ? mat(0x7a3a14) : bm); tail.scale.set(0.6, 1.2, 0.8); tail.position.set(0, 0.62, -0.3); tail.rotation.x = -0.5; g.add(tail);
    var head = new THREE.Group(); head.position.set(0, 0.74, 0.26); g.add(head);
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), bm));
    [[-0.03, 0.12], [0.04, 0.13]].forEach(function (q) { var c = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), redM); c.position.set(0, q[1], q[0]); head.add(c); });
    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.11, 6), beakM); beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.01, 0.14); head.add(beak);
    [-1, 1].forEach(function (sd) { var eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 4), eyeM); eye.position.set(sd * 0.085, 0.03, 0.07); head.add(eye); });
    [-0.08, 0.08].forEach(function (x2) { var l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 5), legM); l.position.set(x2, 0.13, 0); g.add(l); });
    if (mama) {
      [-1, 1].forEach(function (sd) { var w = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), mat(0xd4af37)); w.scale.set(0.05, 0.16, 0.24); w.position.set(sd * 0.25, 0.46, 0); g.add(w); });
      var fl = new THREE.Group(); fl.position.set(0.1, 0.12, -0.04); head.add(fl);
      for (var k = 0; k < 5; k++) { var pt = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), mat(0xe8456b)); pt.position.set(Math.cos(k * 1.257) * 0.05, Math.sin(k * 1.257) * 0.05, 0); pt.scale.set(1.3, 0.9, 0.5); fl.add(pt); }
      fl.add(new THREE.Mesh(new THREE.SphereGeometry(0.02, 5, 4), beakM)); fl.rotation.y = Math.PI / 2;
      var tag = label('Mamacita', 5); tag.position.y = 1.7; g.add(tag);
    }
    g.scale.setScalar(mama ? 1.45 : 1.15); scene.add(g); return { g: g, head: head };
  }
  var rr = mulberry32(77);
  for (var i = 0; i < 6; i++) { var h = hen3D(cols[i], false); h.x = cx + (rr() - 0.5) * (FARM_W - 6); h.z = cz + (rr() - 0.5) * (FARM_D - 8); h.tx = h.x; h.tz = h.z; h.wt = rr() * 2; h.face = rr() * 6; h.peck = 0; farm.hens.push(h); }
  var m = hen3D(0xb5652b, true); m.x = m.tx = cx + 1.5; m.z = m.tz = cz - hd + 2.5; m.wt = 1; m.face = Math.PI; m.peck = 0; m.mama = true; farm.mama = m; farm.hens.push(m);
  farm.c = { x: cx, z: cz, hw: hw - 1.2, hd: hd - 1.2 };
})();
var _lblV = new THREE.Vector3();
function labelTick() {
  var hide = !!cs || zip.on || heli.on || hd.on || chop.on, cp = camera.position, wPer = 2 * Math.tan((camera.fov || 60) * Math.PI / 360) * (camera.aspect || 1.5);
  for (var i = 0; i < LABELS.length; i++) {
    var s = LABELS[i], m = s.material;
    if (hide) { m.opacity = 0; continue; }
    s.getWorldPosition(_lblV); var d = _lblV.distanceTo(cp); if (!(d >= 0)) { m.opacity = 1; continue; }
    var b = s.userData.base, k = Math.min(1, s.userData.maxFrac * wPer * d / b[0]);
    s.scale.set(b[0] * k, b[1] * k, 1);
    m.opacity = clamp((d - 3) / 3, 0, 1) * clamp((260 - d) / 60, 0, 1);
  }
}
function animateFarm(tt) {
  var dt = Math.min(0.05, tt - (farm.t || tt)); farm.t = tt;
  if (areaAt(px) !== AREAS.honokaa || dist(px, pz, farm.c.x, farm.c.z) > 140) return;
  farm.hens.forEach(function (h) {
    h.wt -= dt; h.peck = Math.max(0, h.peck - dt);
    if (h.wt <= 0) {
      h.wt = 1 + Math.random() * 2.5;
      if (Math.random() < 0.45) h.peck = 0.9;
      else if (h.mama) { h.tx = farm.c.x + 1.5 + (Math.random() - 0.5) * 6; h.tz = farm.c.z - farm.c.hd + 1.5 + Math.random() * 3; }
      else { h.tx = farm.c.x + (Math.random() - 0.5) * 2 * farm.c.hw; h.tz = farm.c.z + (Math.random() - 0.5) * 2 * farm.c.hd; }
    }
    var dx = h.tx - h.x, dz = h.tz - h.z, d = Math.hypot(dx, dz);
    if (d > 0.1 && h.peck <= 0) { var sp = Math.min(d, 1.1 * dt); h.x += dx / d * sp; h.z += dz / d * sp; h.face = angLerp(h.face, Math.atan2(dx, dz), Math.min(1, dt * 6)); }
    if (h.mama && dist(px, pz, h.x, h.z) < 9) h.face = angLerp(h.face, Math.atan2(px - h.x, pz - h.z), Math.min(1, dt * 4));
    h.g.position.set(h.x, groundY(h.x, h.z) + (d > 0.1 && h.peck <= 0 ? Math.abs(Math.sin(tt * 12 + h.wt)) * 0.06 : 0), h.z); h.g.rotation.y = h.face;
    h.head.rotation.x = h.peck > 0 ? (Math.sin(tt * 18) > 0 ? 0.9 : 0.3) : 0;
  });
}

// --- v1.3 Honokaʻa: Zippin' Up, Connor's zipline across the gulch west of town, past the falls
// Start tower on the east rim (PLACES.honZip), end tower on the west rim (PLACES.honZipEnd). The cable sags between them.
var ZIPL = { a: { x: HON_OX + GUL.x + 36, z: GUL.wf - 8 }, b: { x: HON_OX + GUL.x - 36, z: GUL.wf - 80 }, sag: 4, fall: null, fallTex: null, spray: [] };
addPlace('honZip', 'honokaa', GUL.x + 40, GUL.wf - 4, 0);        // base of the start tower (the stairs)
addPlace('honZipEnd', 'honokaa', GUL.x - 40, GUL.wf - 85, 0);    // base of the end tower
addPlace('honFalls', 'honokaa', GUL.x, GUL.wf - 24, 0);           // down the gulch from the falls, facing them (map label, cutscene anchor)
(function zipline() {
  var A = ZIPL.a, B = ZIPL.b;
  ZIPL.yA = groundY(A.x, A.z) + 7.5 + 2.6; ZIPL.yB = groundY(B.x, B.z) + 3.2 + 2.6;
  ZIPL.len = Math.hypot(B.x - A.x, B.z - A.z); ZIPL.fx = (B.x - A.x) / ZIPL.len; ZIPL.fz = (B.z - A.z) / ZIPL.len; ZIPL.face = Math.atan2(ZIPL.fx, ZIPL.fz);
  faceToward(PLACES.honZip, A); faceToward(PLACES.honZipEnd, B);
  var wood = 0x7a5a3a;
  function tower(p, hgt) {
    var gy = groundY(p.x, p.z), g = new THREE.Group(); g.position.set(p.x, gy, p.z); g.rotation.y = ZIPL.face;
    [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]].forEach(function (q) { var l = box(0.3, hgt, 0.3, wood); l.position.set(q[0], hgt / 2, q[1]); g.add(l); });
    var deck = box(3.8, 0.3, 3.8, 0x9a7a52); deck.position.y = hgt; g.add(deck);
    [[0, -1.8, 3.8, 0.12], [-1.8, 0, 0.12, 3.8], [1.8, 0, 0.12, 3.8]].forEach(function (r) { var rail = box(r[2], 0.12, r[3], wood); rail.position.set(r[0], hgt + 1.1, r[1]); g.add(rail); });
    var pole = box(0.35, 3.6, 0.35, 0x5b4028); pole.position.set(0, hgt + 1.8, 1.6); g.add(pole);
    var stairs = box(1.2, 0.2, Math.hypot(hgt, hgt * 1.2)); stairs.material = mat(0x9a7a52); stairs.position.set(0, hgt / 2, -1.9 - hgt * 0.6); stairs.rotation.x = -Math.atan2(hgt, hgt * 1.2); g.add(stairs);
    scene.add(g); return g;
  }
  tower(A, 7.5); tower(B, 3.2);
  // the cable, in short straight pieces along the sag
  var cm = mat(0x3d3a37), N = 40;
  for (var i = 0; i < N; i++) {
    var p0 = zipAt(i / N), p1 = zipAt((i + 1) / N), L = Math.hypot(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z), seg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, L, 4), cm);
    seg.position.set((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2); seg.lookAt(p1.x, p1.y, p1.z); seg.rotateX(Math.PI / 2); scene.add(seg);
  }
  signPost(at(PLACES.honZip, 3.5, 1), "Zippin' Up · Connor", 22); PLACES.honZip.size = [4, 8, 4];
  signPost(at(PLACES.honZipEnd, -3, 1), "Zippin' Up · end of the line", 22); PLACES.honZipEnd.size = [4, 4, 4];
  signPost(honP(-148, 47), "Zippin' Up · zipline and falls", 24);
  ribbon(densify([[HON_OX - 150, 42], [HON_OX - 158, 30], [PLACES.honZip.x + 2, PLACES.honZip.z + 4]], 4), 3, 0x8a6a45, 0.15);   // dirt road from Māmane St
  // the falls: two scrolling sheets of water down the headwall, a plunge pool, spray, and the streams above and below
  var HA = AREAS.honokaa, FX = HON_OX + GUL.x, top = groundY(FX, GUL.wf + 1), bot = groundY(FX, GUL.wf - 12), hgt = top - bot;
  function drawnY(x, z) { return Math.max(meshY(HA, x, z), groundY(x, z)); }
  var zv = GUL.wf - 2;   // where the sheet drops: the first spot downstream where the drawn ground is down at the gulch floor
  while (zv > GUL.wf - 16 && Math.max(drawnY(FX - 3, zv), drawnY(FX, zv), drawnY(FX + 3, zv)) > bot + 0.6) zv -= 0.25;
  zv -= 0.6;
  var c = document.createElement('canvas'); c.width = 64; c.height = 256; var g2 = c.getContext('2d');
  g2.fillStyle = '#d6f0f7'; g2.fillRect(0, 0, 64, 256);
  for (var k = 0; k < 110; k++) { g2.fillStyle = 'rgba(255,255,255,' + (0.35 + Math.random() * 0.6) + ')'; g2.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 3, 18 + Math.random() * 60); }
  for (var k2 = 0; k2 < 40; k2++) { g2.fillStyle = 'rgba(120,190,215,' + (0.2 + Math.random() * 0.3) + ')'; g2.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 2, 10 + Math.random() * 30); }
  var tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 3); ZIPL.fallTex = tex;
  // the sheet's path down the middle: over the lip, arcing out, then straight down to the pool. Each point stays above the drawn ground.
  var path = [], lipZ = GUL.wf + 2.5;
  for (var j = 0; j <= 10; j++) { var q = j / 10, z = lipZ + (zv - lipZ) * Math.sin(q * Math.PI / 2), y = top + 0.3 - 3.2 * q * q; path.push([z, y]); }
  for (var j2 = 1; j2 <= 8; j2++) path.push([zv - 0.05 * j2, top - 2.9 - (top - 2.9 - bot - 0.15) * j2 / 8]);
  path.forEach(function (p) { var need = Math.max(drawnY(FX - 3, p[0]), drawnY(FX, p[0]), drawnY(FX + 3, p[0])) + 0.5; if (p[1] < need && p[0] > zv) p[1] = need; });
  var pos = [], uv = [], idx = [], run = 0;
  path.forEach(function (p, i) {
    if (i) run += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]);
    pos.push(FX - 3.2, p[1], p[0], FX + 3.2, p[1], p[0]); uv.push(0, run / 12, 1, run / 12);
    if (i) { var b = (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  });
  var fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(idx);
  var sheet = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })); scene.add(sheet);
  ZIPL.fall = { x: FX, y: bot + hgt * 0.55, z: zv, top: top, bot: bot, zv: zv, path: path };
  // a rainbow in the spray, facing the zipline: seven bands from violet (inside) to red (outside)
  var RB = [0x7a3fb3, 0x3b4cc0, 0x1f6fd1, 0x3f9b4a, 0xf2c14e, 0xf08a24, 0xd2232a], rg = new THREE.RingGeometry(13, 16.5, 48, 6, 0, Math.PI), col = [], cc = new THREE.Color();
  for (var rj = 0; rj <= 6; rj++) for (var ri = 0; ri <= 48; ri++) { cc.setHex(RB[rj]); col.push(cc.r, cc.g, cc.b); }
  rg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  var rainbow = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  var rcx = FX + 4, rcz = zv - 9, aim = zipAt(0.3); rainbow.position.set(rcx, bot - 1, rcz); rainbow.rotation.y = Math.atan2(aim.x - rcx, aim.z - rcz);
  scene.add(rainbow); ZIPL.rainbow = rainbow;
  var pool = new THREE.Mesh(new THREE.CircleGeometry(9, 24), new THREE.MeshLambertMaterial({ color: 0x3a9ec0, transparent: true, opacity: 0.92 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(FX, bot + 0.3, zv - 6); scene.add(pool);
  var sc = document.createElement('canvas'); sc.width = sc.height = 64; var g3 = sc.getContext('2d'), rg = g3.createRadialGradient(32, 32, 2, 32, 32, 32);
  rg.addColorStop(0, 'rgba(255,255,255,.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g3.fillStyle = rg; g3.fillRect(0, 0, 64, 64);
  var smat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, opacity: 0.55, depthWrite: false });
  for (var j3 = 0; j3 < 6; j3++) { var sp = new THREE.Sprite(smat); sp.position.set(FX - 4 + j3 * 1.6, bot + 1.5 + (j3 % 2) * 2, zv - 1.5 - (j3 % 3)); sp.scale.set(9, 7, 1); scene.add(sp); ZIPL.spray.push(sp); }
  function water(pts, w, col) {   // a strip of water following the ground (not a road: no minimap road, no tree clearing)
    var pos = [], idx = [];
    pts.forEach(function (p, i) { var y = Math.max(drawnY(p[0] - w / 2, p[1]), drawnY(p[0], p[1]), drawnY(p[0] + w / 2, p[1])) + 0.25; pos.push(p[0] - w / 2, y, p[1], p[0] + w / 2, y, p[1]); if (i) { var q = (i - 1) * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } });
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  }
  var upPts = [], dnPts = [];
  for (var z = lipZ; z <= 150; z += 3) upPts.push([FX + Math.sin(z * 0.05) * 0.8, z]);
  for (var z2 = zv - 13; z2 >= cliffZ(GUL.x) + 4; z2 -= 3) dnPts.push([FX + Math.sin(z2 * 0.06) * 3, z2]);
  water(upPts, 2.4, 0x4aa9c9); water(dnPts, 5, 0x3a9ec0);
})();
function meshY(A, x, z) {   // height of the drawn terrain (triangles between grid points), which can differ from groundY on steep ground
  var lx = x - A.ox, s = A.mesh / A.seg, h0 = A.mesh / 2, gx = Math.floor((lx + h0) / s), gz = Math.floor((z + h0) / s);
  var x0 = -h0 + gx * s, z0 = -h0 + gz * s, u = (lx - x0) / s, v = (z - z0) / s;
  var ha = A.h(x0, z0), hb = A.h(x0, z0 + s), hc = A.h(x0 + s, z0 + s), hd = A.h(x0 + s, z0);
  return u + v <= 1 ? ha + u * (hd - ha) + v * (hb - ha) : hc + (1 - u) * (hb - hc) + (1 - v) * (hd - hc);
}
function zipAt(t) {   // a point on the cable, t from 0 (start tower) to 1 (end tower)
  var A = ZIPL.a, B = ZIPL.b;
  return { x: A.x + (B.x - A.x) * t, z: A.z + (B.z - A.z) * t, y: ZIPL.yA + (ZIPL.yB - ZIPL.yA) * t - ZIPL.sag * 4 * t * (1 - t) };
}
function zipClear(lx, z) {   // keep trees off the cable line, the towers and the plunge pool
  var A = ZIPL.a, B = ZIPL.b, x = lx + HON_OX, t = clamp(((x - A.x) * (B.x - A.x) + (z - A.z) * (B.z - A.z)) / (ZIPL.len * ZIPL.len), 0, 1);
  return dist(x, z, A.x + (B.x - A.x) * t, A.z + (B.z - A.z) * t) > 10 && dist(lx, z, GUL.x, GUL.wf - 8) > 18;
}
function animateFalls(tt) {
  if (!ZIPL.fallTex || areaAt(px) !== AREAS.honokaa) return;
  ZIPL.fallTex.offset.y = (tt * 0.9) % 1;
  ZIPL.spray.forEach(function (sp, i) { var k = 1 + Math.sin(tt * 2.2 + i * 1.7) * 0.15; sp.scale.set(9 * k, 7 * k, 1); });
  if (ZIPL.rainbow) { ZIPL.rainbow.material.opacity = (0.36 + Math.sin(tt * 0.9) * 0.08) * dn.k; ZIPL.rainbow.visible = dn.k > 0.15; }   // v1.7: a rainbow needs sunshine
}

// The ride. Connor straps you in at the start tower; you ride to the end tower with Rooster flying alongside.
// Selfie (Space, F or the button): a camera at arm's length shoots back at Iziah. The meter shows how well the falls sits in the frame.
var zip = { on: false, s: 0, v: 0, shots: 0, best: null, flash: 0, side: 1, arm: 1, q: 0, said: false, rideCam: null };
var selfieCam = new THREE.PerspectiveCamera(70, 1, 0.1, 1400);
function zipStartTower() { var P = PLACES.honZip; return P; }
function startZip() {
  var Z = (STORY && STORY.zip) || {};
  zip.on = true; zip.s = 0; zip.v = 0; zip.shots = Z.shots || 3; zip.best = null; zip.flash = 0; zip.said = false;
  var F = { x: ZIPL.fx, z: ZIPL.fz }, S = { x: F.z, z: -F.x }, f = ZIPL.fall, toF = { x: f.x - ZIPL.a.x, z: f.z - ZIPL.a.z };
  zip.side = (toF.x * S.x + toF.z * S.z) > 0 ? 1 : -1;   // which side of the line the falls is on
  zip.arm = -zip.side;                                   // hold the camera out on the other side, so the falls ends up behind you
  heading = ZIPL.face; keys = {}; touch.act = false; hOff = 0; vy = 0;
  document.body.classList.add('zipping'); $('zip-hud').hidden = false; $('prompt').style.display = 'none';
  updateZipHud(true);
  roosterSay(RT.zipStart || 'Wait until we pass the falls, then shoot with the falls behind you!', true);
}
// The selfie: a phone at arm's length in front of Iziah's face, held out on the side away from the falls, aimed between his
// face and the falls so both are in the shot. The photo is rendered from that camera at 4:3 (not cropped from the screen).
var SELFIE = { fov: 62, aspect: 4 / 3, w: 480, h: 360 }, _hv = new THREE.Vector3(), selfieRT = null;
function headPos(c) {   // Iziah's face, from the rig's head bone (or an estimate under the trolley)
  if (iziah && iziah.bones && iziah.bones.head && iziah.bones.head.getWorldPosition) {
    player.updateMatrixWorld(true); iziah.bones.head.getWorldPosition(_hv);
    if (isFinite(_hv.x) && isFinite(_hv.y) && Math.abs(_hv.y - c.y) < 4 && dist(_hv.x, _hv.z, c.x, c.z) < 3) return { x: _hv.x, y: _hv.y + 0.12, z: _hv.z };
  }
  return { x: c.x, y: c.y - 0.85, z: c.z };
}
function fallsPoints() { var f = ZIPL.fall, z = f.zv - 0.2; return [{ x: f.x, y: f.top - 1.5, z: z + 0.6 }, { x: f.x, y: (f.top + f.bot) / 2, z: z }, { x: f.x, y: f.bot + 3, z: z }]; }
function selfiePose() {
  var t = clamp(zip.s / ZIPL.len, 0, 1), c = zipAt(t), F = { x: ZIPL.fx, z: ZIPL.fz }, S = { x: F.z, z: -F.x };
  var head = headPos(c), cam = { x: head.x + F.x * 1.15 + S.x * zip.arm * 0.6, y: head.y + 0.3, z: head.z + F.z * 1.15 + S.z * zip.arm * 0.6 };
  var fm = fallsPoints()[1];
  function unit(a, b) { var x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1; return { x: x / l, y: y / l, z: z / l, l: l }; }
  var dH = unit(cam, head), dF = unit(cam, fm), lx = dH.x * 0.55 + dF.x * 0.45, ly = dH.y * 0.55 + dF.y * 0.45, lz = dH.z * 0.55 + dF.z * 0.45, ll = Math.hypot(lx, ly, lz) || 1;
  return { t: t, c: c, head: head, cam: cam, F: F, S: S, look: { x: cam.x + lx / ll * 10, y: cam.y + ly / ll * 10, z: cam.z + lz / ll * 10 }, dir: { x: lx / ll, y: ly / ll, z: lz / ll }, dH: dH, dF: dF };
}
function seen(a, b) {   // is point b visible from a? (no drawn ground in between)
  var HA = AREAS.honokaa;
  for (var i = 1; i < 24; i++) { var k = i / 24, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k; if (y < Math.max(meshY(HA, x, z), groundY(x, z)) + 0.3) return false; }
  return true;
}
function selfieScore() {
  var P = selfiePose(), d = P.dir, f = ZIPL.fall;
  // where the falls sits in the photo: angles off the centre, across and up/down
  var right = { x: -d.z, z: d.x }, rl = Math.hypot(right.x, right.z) || 1; right.x /= rl; right.z /= rl;
  var w = P.dF, fwd = w.x * d.x + w.y * d.y + w.z * d.z, across = Math.atan2(w.x * right.x + w.z * right.z, fwd) * 180 / Math.PI, up = Math.asin(clamp(w.y, -1, 1)) * 180 / Math.PI - Math.asin(clamp(d.y, -1, 1)) * 180 / Math.PI;
  var halfV = SELFIE.fov / 2, halfH = Math.atan(Math.tan(halfV * Math.PI / 180) * SELFIE.aspect) * 180 / Math.PI;
  var inFrame = fwd > 0 && Math.abs(across) < halfH - 4 && Math.abs(up) < halfV - 4;
  var vis = fallsPoints().filter(function (q) { return seen(P.cam, q); }).length / 3;
  var sep = Math.acos(clamp(P.dH.x * w.x + P.dH.y * w.y + P.dH.z * w.z, -1, 1)) * 180 / Math.PI;
  var size = clamp(Math.atan2(f.top - f.bot, w.l) * 180 / Math.PI / 30, 0.3, 1);
  var sepK = sep < 9 ? 0.45 : sep <= 15 ? 0.85 : sep <= 32 ? 1 : Math.max(0.6, 1 - (sep - 32) / 40);   // beside your face, not behind it or off at the edge
  var q = (inFrame ? 1 : 0) * vis * size * sepK;
  var R = rooster, rp = { x: R.x, y: Math.max(groundY(R.x, R.z), 0) + R.y + 0.6, z: R.z }, rx = rp.x - P.cam.x, ry = rp.y - P.cam.y, rz = rp.z - P.cam.z, rlen = Math.hypot(rx, ry, rz) || 1;
  var roo = (rx * d.x + ry * d.y + rz * d.z) / rlen > Math.cos(28 * Math.PI / 180) && q > 0;
  var tip = !inFrame ? (P.t < 0.35 && fwd <= 0.2 ? 'Not yet: the falls is still ahead' : 'The falls is out of the shot') : vis === 0 ? 'The cliff is hiding the falls' : sep < 9 ? 'The falls is behind your head' : q < 0.85 ? (vis < 1 ? 'Part of the falls is hidden' : sep > 32 ? 'Almost: the falls is at the edge of the shot' : 'The falls is getting small') : 'Now!';
  return { q: clamp(q, 0, 1), ang: sep, dist: w.l, rooster: roo, tip: tip, across: across, up: up, vis: vis };
}
function zipStars(q) { return q >= 0.85 ? 3 : q >= 0.5 ? 2 : q > 0.05 ? 1 : 0; }
function starText(n) { return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n); }
function captureSelfie(sc) {
  var out = document.createElement('canvas'); out.width = 360; out.height = 300; var c = out.getContext('2d');
  c.fillStyle = '#f6efdc'; c.fillRect(0, 0, 360, 300);
  try {
    var P = selfiePose(), W = SELFIE.w, H = SELFIE.h;
    selfieCam.fov = SELFIE.fov; selfieCam.aspect = SELFIE.aspect; selfieCam.near = 0.05; selfieCam.updateProjectionMatrix();
    selfieCam.position.set(P.cam.x, P.cam.y, P.cam.z); selfieCam.lookAt(P.look.x, P.look.y, P.look.z);
    if (!selfieRT) selfieRT = new THREE.WebGLRenderTarget(W, H);
    renderer.setRenderTarget(selfieRT); renderer.render(scene, selfieCam);
    var buf = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(selfieRT, 0, 0, W, H, buf); renderer.setRenderTarget(null);
    var img = new ImageData(W, H), row = W * 4;
    for (var y = 0; y < H; y++) img.data.set(buf.subarray((H - 1 - y) * row, (H - y) * row), y * row);   // WebGL rows run bottom-up
    var tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; tmp.getContext('2d').putImageData(img, 0, 0);
    c.drawImage(tmp, 0, 0, W, H, 12, 12, 336, 252);
  } catch (e) { try { renderer.setRenderTarget(null); } catch (e2) {} }
  c.fillStyle = '#14233a'; c.font = 'bold 16px Georgia'; c.textAlign = 'left'; c.fillText("Zippin' Up · Honokaʻa", 14, 288);
  c.fillStyle = '#b8922a'; c.font = 'bold 18px system-ui'; c.textAlign = 'right'; c.fillText(starText(zipStars(sc.q)), 346, 289);
  try { return out.toDataURL('image/jpeg', 0.82); } catch (e) { return ''; }
}
function takeSelfie() {
  if (!zip.on || zip.shots <= 0) return;
  zip.shots--; var sc = selfieScore(), n = zipStars(sc.q), img = captureSelfie(sc);
  zip.flash = 0.35; $('zip-flash').style.opacity = 1;
  if (!zip.best || sc.q > zip.best.q) zip.best = { q: sc.q, stars: n, img: img, rooster: sc.rooster };
  toast('Snap! ' + starText(n) + (sc.rooster ? ' · Rooster photobomb!' : '') + (n === 0 ? ' · no falls in that one' : ''));
  updateZipHud(true);
}
var zipHudKey = '';
function updateZipHud(force) {
  var sc = zip.q, n = zipStars(sc), key = Math.round(sc * 20) + '|' + zip.shots + '|' + zip.tip;
  if (!force && key === zipHudKey) return; zipHudKey = key;
  $('zip-bar').style.width = Math.round(sc * 100) + '%'; $('zip-bar').style.background = n === 3 ? '#ffd34d' : n === 2 ? '#7ee08a' : '#c9ced1';
  $('zip-tip').textContent = (zip.tip || '') + ' · ' + starText(n);
  $('zip-shots').textContent = zip.shots + ' shot' + (zip.shots === 1 ? '' : 's') + ' left';
  $('zip-snap').disabled = zip.shots <= 0;
}
function zipUpdate(dt, realDt) {
  var Z = (STORY && STORY.zip) || {}, vmax = Z.speed || 14, t0 = zip.s / ZIPL.len;
  zip.v += ((t0 < 0.9 ? vmax : 2.5) - zip.v) * Math.min(1, dt * (t0 < 0.9 ? 0.9 : 2.2));
  zip.s = Math.min(ZIPL.len, zip.s + zip.v * dt);
  var P = selfiePose(), sc = selfieScore(); zip.q = sc.q; zip.tip = sc.tip;
  px = P.c.x; pz = P.c.z; heading = ZIPL.face;
  player.position.set(P.c.x, P.c.y - 2.45, P.c.z); player.rotation.y = heading;
  // Rooster flies alongside, on the falls side, a little behind
  var R = rooster, rx = P.c.x + P.S.x * zip.side * 1.8 - P.F.x * 1.2, rz = P.c.z + P.S.z * zip.side * 1.8 - P.F.z * 1.2, ry = P.c.y - 1.2 + Math.sin(performance.now() / 180) * 0.25;
  R.mode = 'zip'; R.x = rx; R.z = rz; R.y = ry - Math.max(groundY(rx, rz), 0); R.face = heading;
  if (!zip.said && sc.q >= 0.85) { zip.said = true; roosterSay(RT.zipNow || 'Now! The falls is right behind you!', true); }
  // camera: behind and off to the side away from the falls, looking ahead toward it
  var cx = P.c.x - P.F.x * 6.5 - P.S.x * zip.side * 3.2, cz = P.c.z - P.F.z * 6.5 - P.S.z * zip.side * 3.2, cy = P.c.y - 0.6;
  setCam(cx, cy, cz, P.c.x + P.F.x * 5 + P.S.x * zip.side * 5, P.c.y - 2.2, P.c.z + P.F.z * 5 + P.S.z * zip.side * 5);
  if (zip.flash > 0) { zip.flash = Math.max(0, zip.flash - realDt); $('zip-flash').style.opacity = zip.flash / 0.35; }
  updateZipHud();
  if (zip.s >= ZIPL.len - 0.01) endZip();
}
function endZip() {
  zip.on = false; document.body.classList.remove('zipping'); $('zip-hud').hidden = true; $('zip-flash').style.opacity = 0;
  var E = PLACES.honZipEnd; px = E.x; pz = E.z; heading = ZIPL.face; yaw = heading + Math.PI; hOff = 0; vy = 0; placePlayer();
  rooster.mode = 'follow'; rooster.x = px - 1.5; rooster.z = pz - 1.5; rooster.y = 0;
  var Z = (STORY && STORY.zip) || {}, b = zip.best, lines = [];
  save.zip.rides++;
  if (save.zip.rides === 1) { save.coins += Z.firstRide || 10; lines.push('First ride: +' + (Z.firstRide || 10) + ' KC.'); }
  if (b && b.stars > save.zip.best) { save.zip.best = b.stars; save.zip.photo = b.img || save.zip.photo; save.zip.rooster = !!b.rooster; }
  if (b && b.stars === 3 && !save.zip.paid3) { save.zip.paid3 = true; save.coins += Z.threeStar || 25; save.trust = clamp(save.trust + 5, 0, 100); lines.push((Z.threeStarLine || "Connor: That one's going on the Zippin' Up wall!") + ' +' + (Z.threeStar || 25) + ' KC, community trust +5.'); }
  persist(); refreshHUD();
  showSelfie(b, lines);
}
function showSelfie(b, lines, viewOnly) {
  var img = $('sf-img'), n = b ? b.stars : 0;
  img.hidden = !(b && b.img); if (b && b.img) img.src = b.img;
  img.alt = 'Selfie of Iziah on the zipline at Honokaʻa' + (n ? ', with the waterfall behind him' : '') + (b && b.rooster ? ' and Rooster flying alongside' : '') + '. ' + n + ' of 3 stars.';
  $('sf-h').textContent = viewOnly ? 'Your best waterfall selfie' : b ? 'Waterfall selfie: ' + starText(n) : 'No selfie this ride';
  $('sf-msg').textContent = viewOnly ? starText(n) + (save.zip.rooster ? ' · with Rooster' : '') : b ? (n === 3 ? 'The falls right behind you. Perfect.' : n === 2 ? 'Nice! Shoot a little sooner after you pass the falls for 3 stars.' : n === 1 ? 'The falls is in there, just small. Shoot sooner, right after you pass it.' : 'No falls in that one. Wait until you pass the falls, then watch the meter.') + (save.zip.best ? ' Best so far: ' + starText(save.zip.best) + '.' : '') : 'Press Selfie (Space or F) while you ride. Watch the meter.';
  $('sf-rewards').textContent = (lines || []).join(' ');
  $('sf-again').hidden = !!viewOnly;
  openOverlay('selfie'); setTimeout(function () { (viewOnly ? $('sf-close') : $('sf-again')).focus(); }, 30);
}
function zipBack() { var P = PLACES.honZip; px = P.x; pz = P.z; heading = ZIPL.face; yaw = heading + Math.PI; hOff = 0; placePlayer(); rooster.x = px - 1.5; rooster.z = pz - 1.5; }


/* ============================== v1.4 KO HAWAIʻI PAE ʻĀINA HELICOPTER (Kīlauea) + ʻIOLANI PALACE BONUS FLIGHT ============================== */
// Hold F at the helipad by the volcano bus stop: choose Easy, Normal or Hard and fly through 10 gold rings around the caldera.
// Steer with the joystick or the arrow keys / WASD (left and right turn, up climbs, down descends). Keep out of the gas plume over
// Halemaʻumaʻu and above the safe height: three warnings and the pilot turns back. Beat Hard to unlock the ʻIolani Palace flight.
var HELI = (STORY && STORY.heli) || { rings: 10, strikes: 3, difficulty: { normal: { name: 'Normal', speed: 24, ring: 12, assist: 0.1, plume: 34, need: 8, reward: 25 } }, lines: {} };
var heli = { on: false, diff: 'normal', D: null, x: 0, y: 0, z: 0, yaw: 0, vy: 0, roll: 0, rings: [], next: 0, got: 0, strikes: 0, warnT: 0, plumeT: 0, lowT: 0, t: 0, inPlume: false, low: false };
var PLUME = { x: VOL_OX + HMM.x, z: HMM.z };
var heliG = (function buildHelipad() {
  var p = PLACES.volHeli, gy = groundY(p.x, p.z);
  var pad = new THREE.Mesh(new THREE.CircleGeometry(7, 32), mat(0x3d3a37)); pad.rotation.x = -Math.PI / 2; pad.position.set(p.x, gy + 0.08, p.z); scene.add(pad);
  var hm = paintPanel('H', 6, 6, '#ffd34d', '#3d3a37', 'bold {px}px system-ui, sans-serif'); hm.rotation.x = -Math.PI / 2; hm.position.set(p.x, gy + 0.1, p.z); scene.add(hm);
  var g = new THREE.Group(), cream = 0xf3e2c4, navy = 0x14233a;
  var body = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat(cream)); body.scale.set(1.25, 1.15, 2.3); body.position.y = 1.7; g.add(body);
  var glass = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x1d2b3a)); glass.scale.set(1.1, 0.9, 1.3); glass.position.set(0, 1.9, 1.3); glass.rotation.x = 0.9; g.add(glass);
  var stripe = box(2.55, 0.25, 3.6, navy); stripe.position.set(0, 1.35, -0.2); g.add(stripe);
  var boom = box(0.35, 0.4, 5, cream); boom.position.set(0, 2.1, -4.4); g.add(boom);
  var fin = box(0.12, 1.4, 0.9, navy); fin.position.set(0, 2.7, -6.8); g.add(fin);
  [-0.75, 0.75].forEach(function (x) { var sk = box(0.12, 0.12, 4.2, 0x2b2b30); sk.position.set(x, 0.1, 0.1); g.add(sk); [-1.2, 1.2].forEach(function (z) { var st = box(0.08, 0.8, 0.08, 0x2b2b30); st.position.set(x * 0.85, 0.5, z); g.add(st); }); });
  [1, -1].forEach(function (sd) { var t = paintPanel('KO HAWAIʻI PAE ʻĀINA', 2.6, 0.38, '#d4af37', '#14233a', 'bold {px}px Georgia'); t.position.set(sd * 1.27, 1.75, -0.3); t.rotation.y = sd * Math.PI / 2; g.add(t); });
  var mast = box(0.25, 0.6, 0.25, 0x2b2b30); mast.position.y = 3.0; g.add(mast);
  var rotor = new THREE.Group(); rotor.position.y = 3.35; g.add(rotor);
  [0, Math.PI / 2].forEach(function (a) { var bl = box(10, 0.06, 0.32, 0x2b2b30); bl.rotation.y = a; rotor.add(bl); });
  var tail = new THREE.Group(); tail.position.set(0.25, 2.7, -6.8); g.add(tail);
  [0, Math.PI / 2].forEach(function (a) { var tb = box(0.05, 1.6, 0.18, 0x2b2b30); tb.rotation.x = a; tail.add(tb); });
  g.position.set(p.x, gy, p.z); g.rotation.y = p.face; scene.add(g);
  colliders.push({ x: p.x, z: p.z, face: p.face, hw: 1.6, hd: 4.5, r: 5.5 });
  g.userData = { rotor: rotor, tail: tail, home: { x: p.x, y: gy, z: p.z, face: p.face } };
  return g;
})();
var plumeSprites = (function () {   // the gas plume over Halemaʻumaʻu: soft grey puffs drifting up
  var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), rg = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  rg.addColorStop(0, 'rgba(225,222,215,.85)'); rg.addColorStop(1, 'rgba(225,222,215,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  var m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.6, depthWrite: false, fog: true }), out = [];
  for (var i = 0; i < 14; i++) { var s = new THREE.Sprite(m); s.userData = { k: i / 14, r: 6 + Math.random() * 10, a: Math.random() * 6.283 }; scene.add(s); out.push(s); }
  return out;
})();
function animatePlume(tt) {
  if (!volcanoInView()) return;
  var base = groundY(PLUME.x, PLUME.z), ek = typeof erupt !== 'undefined' && eruptOn() ? erupt.k : 0;   // v1.7: the eruption plume rises higher, wider and darker
  plumeSprites.forEach(function (s) {
    var u = (s.userData.k + tt * (0.02 + 0.015 * ek)) % 1, h = u * 220 * (1 + 0.8 * ek), w = (28 + u * 60) * (1 + 0.5 * ek);
    s.position.set(PLUME.x + Math.cos(s.userData.a + tt * 0.1) * s.userData.r + u * 30, base + 8 + h, PLUME.z + Math.sin(s.userData.a) * s.userData.r);
    s.scale.set(w, w * 0.8, 1); s.material.opacity = 0.55 + 0.15 * ek;
  });
  if (plumeSprites[0]) { var gr = 1 - 0.35 * ek; plumeSprites[0].material.color.setRGB(gr, gr * 0.97, gr * 0.93); }
  var hs = heliG.userData;
  if (!heli.on) { hs.rotor.rotation.y += 0.02; }
}
function heliRoute() {   // the rings, from story.js (heli.route): around the caldera, beside the plume, down in and back out over the rim
  var R = HELI.route || [[-40, 120, 40], [-115, 40, 50], [-150, -60, 35], [-95, -160, 70], ['plume', 50], [40, -125, 45], [70, -40, 40], [135, 15, 45], [75, 110, 45], [0, 150, 40]];
  return R.map(function (q) {
    var x, z, h;
    if (q[0] === 'plume') { x = PLUME.x; z = PLUME.z - (heli.D.plume + 18); h = q[1]; } else { x = VOL_OX + q[0]; z = q[1]; h = q[2]; }
    return { x: x, z: z, y: groundY(x, z) + h };
  });
}
function startHeli(diff) {
  closeOverlay('heli-menu');
  heli.diff = HELI.difficulty[diff] ? diff : 'normal'; heli.D = Object.assign({}, HELI.difficulty[heli.diff]);
  if (eruptOn()) heli.D.plume = Math.round(heli.D.plume * (ERUPT.heliPlume || 1.3));   // v1.7: the eruption plume is bigger
  var h = heliG.userData.home;
  heli.on = true; heli.x = h.x; heli.z = h.z; heli.y = h.y + 2; heli.yaw = h.face; heli.vy = 0; heli.roll = 0; heli.t = 0;
  heli.next = 0; heli.got = 0; heli.strikes = 0; heli.warnT = 3; heli.plumeT = 0; heli.lowT = 0; heli.climb = 4;
  var pts = heliRoute();
  heli.rings = pts.map(function (q, i) {
    var nx = (pts[i + 1] || pts[i]).x - (pts[i - 1] || { x: h.x }).x, nz = (pts[i + 1] || pts[i]).z - (pts[i - 1] || { z: h.z }).z;
    var m = new THREE.Mesh(new THREE.TorusGeometry(heli.D.ring, 0.7, 8, 36), new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.85 }));
    m.position.set(q.x, q.y, q.z); m.rotation.y = Math.atan2(nx, nz); scene.add(m);
    return { x: q.x, y: q.y, z: q.z, m: m, st: 'open' };
  });
  player.visible = false; if (rooster && rooster.g) rooster.g.visible = false;
  document.body.classList.add('flying'); $('heli-hud').hidden = false; keys = {}; clearLook();
  roosterSay(HELI.lines.start || 'Buckle up!', true); heliHud(true);
}
function heliSteer() {
  var sx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0) + (touch.on ? touch.mx : 0) + pad.mx;
  var sy = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0) + (touch.on ? touch.mz : 0) + pad.mz;
  return { x: clamp(sx, -1, 1), y: clamp(sy, -1, 1) };
}
function heliUpdate(dt, realDt) {
  var D = heli.D, st = heliSteer(), R = heli.rings[heli.next];
  heli.t += dt;
  if (heli.climb > 0) { heli.climb -= dt; heli.y += 10 * dt; }   // lift-off: about 40 m in 4 s
  // steering, with a gentle assist toward the next ring on Easy and Normal
  var turn = -st.x * 1.15, vy = st.y * 13;
  if (R && D.assist) {
    var want = Math.atan2(R.x - heli.x, R.z - heli.z), dA = Math.atan2(Math.sin(want - heli.yaw), Math.cos(want - heli.yaw));
    turn += clamp(dA * 1.6, -1, 1) * D.assist * (1 - Math.abs(st.x)); vy += clamp((R.y - heli.y) * 0.5, -10, 10) * D.assist * (1 - Math.abs(st.y));
  }
  heli.yaw += turn * dt; heli.vy += (vy - heli.vy) * Math.min(1, dt * 3);
  var sp = heli.climb > 0 ? D.speed * 0.4 : D.speed;
  heli.x += Math.sin(heli.yaw) * sp * dt; heli.z += Math.cos(heli.yaw) * sp * dt; heli.y += heli.vy * dt;
  var g = groundY(heli.x, heli.z); heli.y = clamp(heli.y, g + 6, g + 170);
  heli.roll += (turn * 0.35 - heli.roll) * Math.min(1, dt * 4);
  // warnings: in the plume, or below the safe height (30 m) for more than a second
  heli.warnT = Math.max(0, heli.warnT - dt);
  heli.inPlume = dist(heli.x, heli.z, PLUME.x, PLUME.z) < D.plume;
  heli.low = heli.climb <= 0 && heli.y - g < 30;
  heli.plumeT = heli.inPlume ? heli.plumeT + dt : 0; heli.lowT = heli.low ? heli.lowT + dt : 0;
  if ((heli.plumeT > 0.4 || heli.lowT > 1.2) && heli.warnT <= 0) {
    heli.strikes++; heli.warnT = 2.5; roosterSay(heli.inPlume ? HELI.lines.plume : HELI.lines.low, true);
    if (heli.strikes >= HELI.strikes) { endHeli(false, 'warnings'); return; }
  }
  // rings, in order: through it (within its radius), or past it (missed)
  if (R) {
    var d3 = Math.hypot(R.x - heli.x, R.y - heli.y, R.z - heli.z), fwd = Math.sin(heli.yaw) * (R.x - heli.x) + Math.cos(heli.yaw) * (R.z - heli.z);
    if (d3 < D.ring) { R.st = 'got'; heli.got++; R.m.material.color.setHex(0x5ee05e); R.m.material.opacity = 0.35; heli.next++; toast(HELI.lines.ring || 'Through the ring!'); }
    else if (fwd < -6 && d3 < D.ring * 4 + 20) { R.st = 'miss'; R.m.material.color.setHex(0xb3262b); R.m.material.opacity = 0.3; heli.next++; roosterSay(HELI.lines.miss, true); }
    else if (fwd < -40) { R.st = 'miss'; R.m.material.opacity = 0.2; heli.next++; }
  }
  heli.rings.forEach(function (r, i) { if (r.st === 'open') { var on = i === heli.next; r.m.material.color.setHex(on ? 0xffd34d : 0xb8922a); r.m.material.opacity = on ? 0.95 : 0.55; r.m.rotation.z += dt * (on ? 1.2 : 0); } });
  // the helicopter, Iziah's position and the chase camera
  var G = heliG; G.position.set(heli.x, heli.y, heli.z); G.rotation.set(0, heli.yaw, 0); G.rotateZ(-heli.roll); G.rotateX(0.08);
  G.userData.rotor.rotation.y += dt * 30; G.userData.tail.rotation.x += dt * 40;
  px = heli.x; pz = heli.z; heading = heli.yaw;
  var cx = heli.x - Math.sin(heli.yaw) * 16, cz = heli.z - Math.cos(heli.yaw) * 16, cy = heli.y + 6;
  setCam(cx, cy, cz, heli.x + Math.sin(heli.yaw) * 22, heli.y - 2, heli.z + Math.cos(heli.yaw) * 22);
  $('heli-haze').style.opacity = heli.inPlume ? 0.55 : 0;
  heliHud();
  if (heli.next >= heli.rings.length) endHeli(heli.got >= D.need, 'route');
}
var heliHudKey = '';
function heliHud(force) {
  var R = heli.rings[heli.next], g = groundY(heli.x, heli.z), alt = Math.round(heli.y - g);
  var key = heli.got + '|' + heli.next + '|' + heli.strikes + '|' + (heli.inPlume ? 1 : 0) + '|' + (heli.low ? 1 : 0) + '|' + Math.round(alt / 5) + '|' + (R ? Math.round(dist(heli.x, heli.z, R.x, R.z) / 10) : 0);
  if (!force && key === heliHudKey) return; heliHudKey = key;
  $('heli-rings').textContent = 'Rings ' + heli.got + ' of ' + heli.rings.length + ' · need ' + heli.D.need + ' · ' + heli.D.name;
  $('heli-strikes').textContent = 'Warnings ' + '●●●●●'.slice(0, heli.strikes) + '○○○○○'.slice(0, Math.max(0, HELI.strikes - heli.strikes));
  $('heli-alt').textContent = 'Height ' + alt + ' m' + (heli.low ? ' · too low!' : '') + (heli.inPlume ? ' · in the plume!' : '');
  $('heli-alt').classList.toggle('warn', heli.low || heli.inPlume);
  $('heli-next').textContent = R ? 'Next ring: ' + Math.round(dist(heli.x, heli.z, R.x, R.z)) + ' m ' + relDir(R.x, R.z) + (R.y - heli.y > 8 ? ', climb' : R.y - heli.y < -8 ? ', go lower' : '') : '';
}
function endHeli(won, why) {
  heli.on = false; document.body.classList.remove('flying'); $('heli-hud').hidden = true; $('heli-haze').style.opacity = 0;
  heli.rings.forEach(function (r) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); }); var got = heli.got, n = heli.rings.length; heli.rings = [];
  var h = heliG.userData.home; heliG.position.set(h.x, h.y, h.z); heliG.rotation.set(0, h.face, 0);
  var p = PLACES.volHeli, side = at(p, 5, 0); px = side.x; pz = side.z; heading = p.face; yaw = heading + Math.PI; hOff = 0; vy = 0; placePlayer();
  player.visible = true; if (rooster && rooster.g) { rooster.g.visible = true; rooster.mode = 'follow'; rooster.x = px - 1.5; rooster.z = pz - 1.5; rooster.y = 0; }
  var S = save.heli, lines = [], D = heli.D;
  S.best[heli.diff] = Math.max(S.best[heli.diff] || 0, got);
  if (won) {
    S.cleared[heli.diff] = true;
    if (!S.paid[heli.diff]) { S.paid[heli.diff] = true; save.coins += D.reward; save.trust = clamp(save.trust + 3, 0, 100); lines.push('First clear on ' + D.name + ': +' + D.reward + ' KC, community trust +3.'); }
    if (heli.diff === 'hard' && !S.palace) { S.palace = true; lines.push(HELI.lines.unlocked || 'The ʻIolani Palace flight is unlocked.'); }
  }
  persist(); refreshHUD();
  $('hr-h').textContent = won ? (HELI.lines.win || 'Great flying!') : why === 'warnings' ? (HELI.lines.lose || 'Your pilot turns back.') : 'Not enough rings this time';
  $('hr-msg').textContent = got + ' of ' + n + ' rings on ' + D.name + ' (you needed ' + D.need + ').' + (won ? '' : why === 'warnings' ? ' Three warnings: keep out of the plume and above 30 m.' : ' The next ring glows bright gold; the panel says which way it is.');
  $('hr-rewards').textContent = lines.join(' ');
  $('hr-palace').hidden = !S.palace;
  openOverlay('heli-res'); setTimeout(function () { (S.palace && won && heli.diff === 'hard' ? $('hr-palace') : $('hr-again')).focus(); }, 30);
}
function openHeliMenu() {
  var S = save.heli, box2 = $('hm-diff'); box2.innerHTML = '';
  Object.keys(HELI.difficulty).forEach(function (id, i) {
    var D = HELI.difficulty[id], b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (i === 1 ? ' alt' : '');
    b.textContent = 'Fly · ' + D.name + (S.cleared[id] ? ' (cleared, best ' + (S.best[id] || 0) + ')' : ' · need ' + D.need + ' of ' + HELI.rings);
    b.setAttribute('data-heli', id); b.addEventListener('click', function () { startHeli(id); }); box2.appendChild(b);
  });
  $('hm-intro').textContent = HELI.intro || '';
  $('hm-palace').disabled = !S.palace; $('hm-palace').textContent = S.palace ? 'Fly over ʻIolani Palace (bonus)' : 'ʻIolani Palace flight: beat Hard to unlock';
  openOverlay('heli-menu'); setTimeout(function () { var f = document.querySelector('#hm-diff .btn.alt'); if (f) f.focus(); }, 30);
}
// ʻIolani Palace: a simplified model far from the island areas (x 16000), built the first time you take the bonus flight
var palaceBuilt = false;
PLACES.iolaniPalace = { name: 'iolaniPalace', area: 'oahu', x: 16000, z: 0, face: 0, y0: 0 };
function buildPalace() {
  if (palaceBuilt) return; palaceBuilt = true;
  var O = { x: 16000, z: 0 }, G = new THREE.Group(); G.position.set(O.x, 0, O.z); scene.add(G);
  function add(m, x, y, z, ry) { m.position.set(x, y, z); if (ry) m.rotation.y = ry; G.add(m); return m; }
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), mat(0x6f8f5a)); ground.rotation.x = -Math.PI / 2; add(ground, 0, 0, 0);
  var sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 500), mat(0x1f78b0)); sea.rotation.x = -Math.PI / 2; add(sea, 0, 0.05, -560);
  [[-260, 380, 120], [-40, 420, 150], [200, 400, 130], [420, 360, 110]].forEach(function (k) { var c = new THREE.Mesh(new THREE.ConeGeometry(k[2], k[2] * 1.2, 7), mat(0x3f6b3a)); add(c, k[0], k[2] * 0.6, k[1]); });   // mountains behind
  for (var sx = -560; sx <= 560; sx += 140) { var st = box(8, 0.1, 1100, 0x4a4a4c); add(st, sx + 70, 0.08, 0); }
  for (var sz = -280; sz <= 560; sz += 140) { var st2 = box(1100, 0.1, 8, 0x4a4a4c); add(st2, 0, 0.09, sz + 70); }
  var rr = mulberry32(5);
  for (var bx = -560; bx < 560; bx += 140) for (var bz = -280; bz < 560; bz += 140) {
    if (Math.abs(bx + 70) < 140 && Math.abs(bz + 70) < 140) continue;   // the palace grounds
    for (var k = 0; k < 4; k++) { var w = 18 + rr() * 30, d = 18 + rr() * 30, h = 8 + rr() * (Math.abs(bx) < 300 ? 40 : 18); var b = box(w, h, d, [0xd9d2c4, 0xc8c2b6, 0xe6dccb, 0xb9b3a8][k]); add(b, bx + 20 + (k % 2) * 60 + rr() * 10, h / 2, bz + 20 + Math.floor(k / 2) * 60 + rr() * 10); }
  }
  var lawn = box(170, 0.2, 150, 0x5d9a46); add(lawn, 0, 0.1, 0);
  [[0, -75, 170, 1], [0, 75, 170, 1], [-85, 0, 1, 150], [85, 0, 1, 150]].forEach(function (f) { var wall = box(f[2] || 1, 1.4, f[3] === 1 ? 1 : 150, 0xd8d0c0); if (f[3] === 1) wall = box(170, 1.4, 1, 0xd8d0c0); else wall = box(1, 1.4, 150, 0xd8d0c0); add(wall, f[0], 0.7, f[1]); });
  var drive = new THREE.Mesh(new THREE.RingGeometry(26, 31, 40), mat(0xd9cfb8)); drive.rotation.x = -Math.PI / 2; add(drive, 0, 0.25, 0);
  // the palace: two storeys over a raised basement, verandas with columns all round, four corner towers and taller centre towers
  var wallC = 0xcdb894, trim = 0xf3efe6, roofC = 0x55565c, P = new THREE.Group(); G.add(P);
  function pb(w, h, d, c, x, y, z) { var m = box(w, h, d, c); m.position.set(x, y, z); P.add(m); return m; }
  pb(44, 2.4, 32, 0xb9a988, 0, 1.2, 0);           // raised basement
  pb(40, 12, 28, wallC, 0, 8.4, 0);               // two storeys
  pb(41, 0.6, 29, trim, 0, 8.4, 0); pb(42, 0.8, 30, trim, 0, 14.6, 0);   // floor line and cornice
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (c) {   // corner towers
    var x = c[0] * 19, z = c[1] * 13; pb(7, 15.5, 7, wallC, x, 9.95, z); pb(7.6, 0.6, 7.6, trim, x, 17.8, z);
    var rf = new THREE.Mesh(new THREE.ConeGeometry(5.2, 4.2, 4), mat(roofC)); rf.rotation.y = Math.PI / 4; rf.position.set(x, 20.2, z); P.add(rf);
  });
  [[0, -15.5, 24], [0, 15.5, 21]].forEach(function (c, i) {   // centre towers, front (taller) and back
    pb(10, c[2] - 2.4, 6, wallC, c[0], 2.4 + (c[2] - 2.4) / 2, c[1]); pb(10.6, 0.6, 6.6, trim, c[0], c[2], c[1]);
    var rf = new THREE.Mesh(new THREE.ConeGeometry(6.6, 5, 4), mat(roofC)); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.65); rf.position.set(c[0], c[2] + 2.8, c[1]); P.add(rf);
    if (i === 0) { var pole = box(0.2, 7, 0.2, 0xeeeeee); pole.position.set(0, c[2] + 7, c[1]); P.add(pole); var fl = hawaiianFlag(); fl.position.set(1.6, c[2] + 9.2, c[1]); P.add(fl); }
  });
  [-1, 1].forEach(function (side) {   // verandas, front and back: two levels of columns
    var z = side * 16.5; pb(34, 0.5, 4, trim, 0, 8.5, z); pb(34, 0.5, 4, trim, 0, 14.7, z);
    for (var x = -16; x <= 16; x += 3.2) { if (Math.abs(x) < 5.5) continue; pb(0.45, 6, 0.45, trim, x, 5.5, z + side * 1.6); pb(0.45, 6, 0.45, trim, x, 11.7, z + side * 1.6); }
  });
  [-1, 1].forEach(function (side) { var x = side * 21; for (var z = -10; z <= 10; z += 3.4) { pb(0.45, 12, 0.45, trim, x + side * 1.5, 8.6, z); } pb(3.2, 0.5, 24, trim, x + side * 0.8, 14.7, 0); });
  for (var wy = 0; wy < 2; wy++) for (var wx = -14; wx <= 14; wx += 4.6) { if (Math.abs(wx) < 5) continue; [-14.05, 14.05].forEach(function (wz) { pb(1.6, 3.2, 0.1, 0x2e3a48, wx, 5.4 + wy * 6.2, wz); }); }
  var steps = pb(10, 2.4, 6, trim, 0, 1.2, -19); steps.scale.y = 1;
  // the Coronation Pavilion: an open, round pavilion with a dome, front left on the lawn
  var pv = new THREE.Group(); pv.position.set(-34, 0, -40); G.add(pv);
  var pvb = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.4, 1.2, 8), mat(trim)); pvb.position.y = 0.6; pv.add(pvb);
  for (var c8 = 0; c8 < 8; c8++) { var col = box(0.35, 4.5, 0.35, trim); col.position.set(Math.cos(c8 * Math.PI / 4) * 4.4, 3.4, Math.sin(c8 * Math.PI / 4) * 4.4); pv.add(col); }
  var dome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x6f9a8a)); dome.position.y = 5.7; pv.add(dome);
  // ʻIolani Barracks: a crenellated building on the grounds
  var ba = new THREE.Group(); ba.position.set(55, 0, 40); G.add(ba);
  var bb = box(26, 7, 12, 0xeae4d6); bb.position.y = 3.5; ba.add(bb);
  for (var cx = -12; cx <= 12; cx += 3) { var mer = box(1.4, 1.4, 12.2, 0xeae4d6); mer.position.set(cx, 7.7, 0); ba.add(mer); }
  [[-60, -50], [62, -48], [-58, 52], [-20, 58], [30, -60], [70, 5]].forEach(function (t) {   // banyan and monkeypod trees
    var tr = box(1.6, 6, 1.6, 0x5b4028); add(tr, t[0], 3, t[1]); var cn = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8), mat(0x3d7a3a)); cn.scale.y = 0.6; add(cn, t[0], 9, t[1]);
  });
}
function hawaiianFlag() {   // eight stripes (white, red, blue) with the Union Jack in the canton
  var c = document.createElement('canvas'); c.width = 256; c.height = 128; var g = c.getContext('2d');
  ['#ffffff', '#c8102e', '#012169'].forEach(function (col, i) { for (var s = i; s < 8; s += 3) { g.fillStyle = col; g.fillRect(0, s * 16, 256, 16); } });
  g.fillStyle = '#012169'; g.fillRect(0, 0, 128, 64);
  g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 64); g.moveTo(128, 0); g.lineTo(0, 64); g.stroke();
  g.strokeStyle = '#c8102e'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 64); g.moveTo(128, 0); g.lineTo(0, 64); g.stroke();
  g.fillStyle = '#ffffff'; g.fillRect(52, 0, 24, 64); g.fillRect(0, 22, 128, 20); g.fillStyle = '#c8102e'; g.fillRect(57, 0, 14, 64); g.fillRect(0, 26, 128, 12);
  return new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
}
function startPalaceFlight() {
  if (!save.heli.palace) return;
  closeOverlay('heli-res'); closeOverlay('heli-menu'); buildPalace();
  var shots = (STORY && STORY.cutscenes.palaceFlight) || [];
  playShots([{ fade: 'out', wait: 0.9 }].concat(shots), function () {
    var first = !save.heli.palaceSeen; save.heli.palaceSeen = true;
    if (first) { save.coins += HELI.palaceReward || 20; toast('Bonus flight: +' + (HELI.palaceReward || 20) + ' KC'); }
    persist(); refreshHUD(); if (!save.notes.iolani) pendingNote = 'iolani';
    roosterPalace();   // v2.4: Rooster's talk story about the Queen
  }, null, 'palaceFlight');
}

/* ============================== v1.5 PAE ʻĀINA OBSERVATORY (Kīlauea, west rim) ============================== */
// A lookout with exhibits about ka pae ʻāina, the Hawaiian archipelago: a map you can tap (each island's age), how the
// islands formed, the chain across the Pacific, Kamaʻehuakanaloa, and the real Hawaiian Volcano Observatory's history.
var OBS = (STORY && STORY.observatory) || { islands: [], sections: [], sources: [] }, obsPick = null;
(function buildObservatory() {
  var p = PLACES.volObs, gy = groundY(p.x, p.z), g = new THREE.Group(); g.position.set(p.x, gy, p.z); g.rotation.y = p.face;
  var white = 0xf3efe6, steel = 0xb9c2c9, navy = 0x14233a;
  var base = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.4, 6, 20), mat(white)); base.position.set(0, 3, -4); g.add(base);
  var band = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, 0.5, 20), mat(0xd4af37)); band.position.set(0, 5.6, -4); g.add(band);
  var dome = new THREE.Mesh(new THREE.SphereGeometry(5.9, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(steel)); dome.position.set(0, 6, -4); g.add(dome);
  var slit = box(1.4, 0.2, 6.2, 0x2b2b30); slit.position.set(0, 9.2, -2.2); slit.rotation.x = -0.75; g.add(slit);
  var annex = box(9, 4, 6, white); annex.position.set(0, 2, 3.2); g.add(annex);
  var roof = box(9.6, 0.4, 6.6, navy); roof.position.set(0, 4.2, 3.2); g.add(roof);
  var door = box(1.6, 2.6, 0.1, 0x3d2a1c); door.position.set(0, 1.3, 6.25); g.add(door);
  var sign = paintPanel('PAE ʻĀINA OBSERVATORY', 7.6, 0.7, '#14233a', '#f3efe6', 'bold {px}px Georgia'); sign.position.set(0, 3.4, 6.26); g.add(sign);
  var mast = box(0.18, 7, 0.18, 0x5b6168); mast.position.set(3.6, 7.5, 4.4); g.add(mast);
  var dish = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(white)); dish.rotation.x = Math.PI / 2.4; dish.position.set(3.6, 9.6, 4.6); g.add(dish);
  // a viewing deck toward the caldera, with a rail
  var deck = box(10, 0.3, 4, 0x9a7a52); deck.position.set(0, 0.15, -12.5); g.add(deck);
  var rail = box(10, 0.12, 0.12, 0x5b4028); rail.position.set(0, 1.1, -14.4); g.add(rail);
  scene.add(g);
  colliders.push({ x: at(p, 0, -4).x, z: at(p, 0, -4).z, face: p.face, hw: 6.4, hd: 6.4, r: 7.2 }, { x: at(p, 0, 3.2).x, z: at(p, 0, 3.2).z, face: p.face, hw: 4.6, hd: 3.1, r: 5.6 });
  p.size = [12, 8, 12]; p.door = at(p, 0, 8);
})();
var OBS_MAP = { w: 640, h: 420, lon0: -160.6, lon1: -154.5, lat0: 18.55, lat1: 22.45 };
function obsXY(lon, lat) { var M = OBS_MAP; return { x: 20 + (lon - M.lon0) / (M.lon1 - M.lon0) * (M.w - 40), y: 20 + (M.lat1 - lat) / (M.lat1 - M.lat0) * (M.h - 40) }; }
function obsScale() { var M = OBS_MAP; return { sx: (M.w - 40) / (M.lon1 - M.lon0), sy: (M.h - 40) / (M.lat1 - M.lat0) }; }
function drawObsMap() {
  var c = $('obs-cv').getContext('2d'), M = OBS_MAP, K = obsScale();
  var sea = c.createLinearGradient(0, 0, 0, M.h); sea.addColorStop(0, '#1f5f8b'); sea.addColorStop(1, '#174b70'); c.fillStyle = sea; c.fillRect(0, 0, M.w, M.h);
  // plate motion arrow (northwest) and the hot spot
  var hs = obsXY(-155.3, 19.0); c.strokeStyle = 'rgba(246,239,220,.55)'; c.lineWidth = 3; c.setLineDash([8, 6]);
  c.beginPath(); c.moveTo(hs.x - 40, hs.y + 30); c.lineTo(obsXY(-159.2, 21.2).x, obsXY(-159.2, 21.2).y + 40); c.stroke(); c.setLineDash([]);
  var ah = obsXY(-159.2, 21.2); c.fillStyle = 'rgba(246,239,220,.75)'; c.beginPath(); c.moveTo(ah.x - 6, ah.y + 30); c.lineTo(ah.x + 12, ah.y + 36); c.lineTo(ah.x + 2, ah.y + 50); c.closePath(); c.fill();
  c.font = '600 13px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('Pacific Plate moves northwest · islands get older', obsXY(-157.6, 19.3).x, obsXY(-157.6, 19.3).y);
  var glow = c.createRadialGradient(hs.x, hs.y, 2, hs.x, hs.y, 34); glow.addColorStop(0, 'rgba(255,140,60,.75)'); glow.addColorStop(1, 'rgba(255,140,60,0)'); c.fillStyle = glow; c.beginPath(); c.arc(hs.x, hs.y, 34, 0, 6.283); c.fill();
  c.fillStyle = '#ffcf8a'; c.fillText('hot spot', hs.x + 46, hs.y + 22);
  // islands: older = deeper green, younger = warmer; the picked one in gold
  OBS.islands.forEach(function (I) {
    var q = obsXY(I.lon, I.lat), rx = I.rx * K.sx, ry = I.ry * K.sy, pick = obsPick === I.id, seenIt = save.obs.islands[I.id];
    c.beginPath(); c.ellipse(q.x, q.y, Math.max(rx, 6), Math.max(ry, 6), I.id === 'molokai' ? -0.08 : 0, 0, 6.283);
    if (I.under) { c.setLineDash([4, 4]); c.strokeStyle = pick ? '#ffd34d' : '#9fd3e6'; c.lineWidth = 2.5; c.stroke(); c.setLineDash([]); }
    else { c.fillStyle = pick ? '#d4af37' : I.id === 'hawaii' ? '#6f8f4a' : I.id === 'maui' || I.id === 'kahoolawe' || I.id === 'lanai' ? '#5d8a46' : I.id === 'molokai' || I.id === 'oahu' ? '#4f7a3f' : '#3f6b35'; c.fill(); c.strokeStyle = seenIt ? '#ffd34d' : '#f6efdc'; c.lineWidth = seenIt ? 2.5 : 1.5; c.stroke(); }
    c.font = '600 14px system-ui, sans-serif'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(12,30,46,.9)'; var ly = I.id === 'kahoolawe' || I.id === 'kamaehu' ? q.y + Math.max(ry, 6) + 16 : q.y - Math.max(ry, 6) - 6;
    c.strokeText(I.name, q.x, ly); c.fillStyle = pick ? '#ffd34d' : '#ffffff'; c.fillText(I.name, q.x, ly);
  });
  var here = obsXY(-155.29, 19.41); c.fillStyle = '#ff5a3a'; c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4 : 9; c.lineTo(here.x + Math.cos(a) * r, here.y + Math.sin(a) * r); } c.closePath(); c.fill();
  c.fillStyle = '#ffd0c4'; c.font = '600 12px system-ui, sans-serif'; c.fillText('You are here', here.x + 46, here.y + 4);
}
function obsShow(id) {
  var I = OBS.islands.filter(function (q) { return q.id === id; })[0]; if (!I) return;
  obsPick = id; var first = !save.obs.islands[id]; save.obs.islands[id] = true;
  $('obs-ih').textContent = I.name; $('obs-ip').textContent = I.ages;
  var n = OBS.islands.filter(function (q) { return save.obs.islands[q.id]; }).length;
  $('obs-count').textContent = n + ' of ' + OBS.islands.length + ' islands explored';
  if (first && n === OBS.islands.length && !save.obs.allPaid) { save.obs.allPaid = true; save.coins += OBS.allIslands || 15; toast('Every island explored: +' + (OBS.allIslands || 15) + ' KC'); refreshHUD(); }
  persist(); drawObsMap();
  [].forEach.call(document.querySelectorAll('#obs-list button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-island') === id ? 'true' : 'false'); });
}
function openObservatory() {
  var first = !save.obs.visited; save.obs.visited = true;
  $('obs-h').textContent = OBS.name || 'Pae ʻĀina Observatory'; $('obs-sub').textContent = OBS.sub || ''; $('obs-intro').textContent = OBS.intro || '';
  var list = $('obs-list'); list.innerHTML = '';
  OBS.islands.forEach(function (I) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = I.name; b.setAttribute('data-island', I.id); b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', function () { obsShow(I.id); }); list.appendChild(b); });
  var secs = $('obs-secs'); secs.innerHTML = '';
  OBS.sections.forEach(function (S) { var d = document.createElement('details'), sm = document.createElement('summary'), pp = document.createElement('p'); sm.textContent = S.h; pp.textContent = S.p; d.appendChild(sm); d.appendChild(pp); secs.appendChild(d); });
  $('obs-src').innerHTML = 'Sources: ' + OBS.sources.map(function (s) { return '<a href="' + s.url + '" target="_blank" rel="noopener">' + s.label.replace(/[<>&"]/g, '') + '</a>'; }).join(' · ');
  if (first) { save.coins += OBS.firstVisit || 10; save.trust = clamp(save.trust + 3, 0, 100); toast('First visit to the observatory: +' + (OBS.firstVisit || 10) + ' KC, community trust +3'); refreshHUD(); }
  persist(); openOverlay('obs'); obsShow(obsPick || 'hawaii'); setTimeout(function () { var f = document.querySelector('#obs-list [aria-pressed="true"]'); if (f) f.focus(); }, 30);
}
function obsClick(e) {
  var cv = $('obs-cv'), r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * OBS_MAP.w, my = (e.clientY - r.top) / r.height * OBS_MAP.h, K = obsScale(), best = null, bd = 1e9;
  OBS.islands.forEach(function (I) { var q = obsXY(I.lon, I.lat), rx = Math.max(I.rx * K.sx, 14), ry = Math.max(I.ry * K.sy, 14), d = Math.pow((mx - q.x) / rx, 2) + Math.pow((my - q.y) / ry, 2); if (d < bd) { bd = d; best = I; } });
  if (best && bd < 2.2) obsShow(best.id);
}

// --- v1.0 Puna: Savy Studio (Puna St), Master Mason's mill (Hwy 130), Mariell and Mahi's hula studio (by the beach)
(function savyStudio() {
  var p = PLACES.savyStudio; building(p, 12, 6, 9, 0xf3e2c4, 0x14233a, 0xd4af37, 'Savy Studio', 24);
  [0xb3262b, 0xd4af37, 0x2f6b3a].forEach(function (c, i) { var aw = box(4, 0.3, 2.2, c), q = at(p, -4 + i * 4, 5.6); aw.position.set(q.x, groundY(q.x, q.z) + 3.6, q.z); aw.rotation.y = p.face; scene.add(aw); });
  [-3.5, 3.5].forEach(function (r) {   // clothing racks out front
    var q = at(p, r, 7), rack = new THREE.Group(); rack.position.set(q.x, groundY(q.x, q.z), q.z); rack.rotation.y = p.face;
    var bar = box(2.4, 0.1, 0.1, 0x3d3a37); bar.position.y = 1.9; rack.add(bar);
    [-1.1, 1.1].forEach(function (x) { var leg = box(0.1, 1.9, 0.1, 0x3d3a37); leg.position.set(x, 0.95, 0); rack.add(leg); });
    [0xb3262b, 0xd4af37, 0x2f6b3a, 0x1f6f8b].forEach(function (c, k) { var sh = box(0.5, 0.8, 0.1, c); sh.position.set(-0.8 + k * 0.53, 1.45, 0); rack.add(sh); });
    scene.add(rack);
  });
})();
(function masonMill() {
  var p = PLACES.masonMill, g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z) - 0.2, p.z); g.rotation.y = p.face;
  [[-6, -4], [6, -4], [-6, 4], [6, 4]].forEach(function (q) { var post = box(0.4, 5, 0.4, 0x6b4a2b); post.position.set(q[0], 2.5, q[1]); g.add(post); });
  var roof = box(14, 0.3, 10, 0x5b5a56); roof.position.y = 5.1; roof.rotation.x = 0.08; g.add(roof);
  var table = box(8, 1, 1.4, 0x8a6a45); table.position.set(0, 0.7, 0); g.add(table);
  var blade = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 20), mat(0xb8bcc2)); blade.rotation.x = Math.PI / 2; blade.position.set(0, 1.3, 0); g.add(blade);
  var logM = mat(0xd9d3c3), lumM = mat(0xe8dcc0);
  for (var i = 0; i < 5; i++) { var lg = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 6, 10), logM); lg.rotation.z = Math.PI / 2; lg.position.set(-9.5 + (i % 3) * 0.2, 0.45 + Math.floor(i / 3) * 0.85, -2 + (i % 3) * 0.95); g.add(lg); }
  for (var j = 0; j < 4; j++) { var stk = new THREE.Mesh(new THREE.BoxGeometry(4, 0.25, 1.2), lumM); stk.position.set(9, 0.15 + j * 0.27, 1.5); g.add(stk); }
  var l = label("Mason's Mill", 24); l.position.y = 9; g.add(l); scene.add(g);
  colliders.push({ x: p.x, z: p.z, face: p.face, hw: 4.5, hd: 1.2, r: 6 });
  p.door = at(p, 0, 6.5); p.size = [14, 5, 10];
})();
var hula = { lot: null, studio: null, students: [] };
(function hulaStudio() {
  var p = PLACES.hulaLot, y0 = groundY(p.x, p.z);
  var lot = new THREE.Group(); lot.position.set(p.x, y0, p.z); lot.rotation.y = p.face;   // stakes and string on the empty lot
  [[-7, -5], [7, -5], [-7, 5], [7, 5]].forEach(function (q) { var sk = box(0.15, 1, 0.15, 0xd4af37); sk.position.set(q[0], 0.5, q[1]); lot.add(sk); });
  [[0, -5, 14, 0], [0, 5, 14, 0], [-7, 0, 10, 1], [7, 0, 10, 1]].forEach(function (q) { var ln = box(q[3] ? 0.04 : q[2], 0.04, q[3] ? q[2] : 0.04, 0xf6efdc); ln.position.set(q[0], 0.8, q[1]); lot.add(ln); });
  var sg = label('Future hula studio · Mariell & Mahi', 34); sg.position.y = 5; lot.add(sg); scene.add(lot);
  var st = new THREE.Group(); st.position.set(p.x, y0, p.z); st.rotation.y = p.face;   // the finished studio: open-sided, wooden floor, by the beach
  var floor = box(14, 0.3, 10, 0xc9a26b); floor.position.y = 0.15; st.add(floor);
  [[-6.7, -4.7], [0, -4.7], [6.7, -4.7], [-6.7, 4.7], [0, 4.7], [6.7, 4.7]].forEach(function (q) { var post = box(0.35, 4.2, 0.35, 0x8a6a45); post.position.set(q[0], 2.4, q[1]); st.add(post); });
  var roof = new THREE.Mesh(roofGeo, mat(0xb08d57)); roof.scale.set(17, 3.4, 13); roof.position.y = 6.2; st.add(roof);
  var back = box(14, 2.6, 0.2, 0xe8dcc0); back.position.set(0, 1.6, -4.9); st.add(back);
  var l = label('Hula Studio · Mariell & Mahi', 32); l.position.y = 10.5; st.add(l);
  [[-4.5, 1.5], [-1.5, 2.5], [1.5, 2.5], [4.5, 1.5]].forEach(function (q, i) {   // students in class
    var f = new THREE.Group(); simpleFigure(f, [0xb5446e, 0x1f6f5f, 0xd4af37, 0xf2e6d0][i], 0xf2e6d0, 0x8b5a34); f.scale.set(0.85, 0.85, 0.85); f.position.set(q[0], 0.3, q[1]); f.rotation.y = Math.PI; st.add(f); hula.students.push(f);
  });
  st.visible = false; scene.add(st);
  hula.lot = lot; hula.studio = st; p.size = [14, 4, 10];
})();
kingdomBus(PLACES.hiloBus11, 'KĪLAUEA');
kingdomBus(PLACES.hiloBusKalae, 'KA LAE');   // v2.3 Chapter 4

// --- Kīlauea: Highway 11, the rim trail and railing, the overlook, Halemaʻumaʻu's glow and steam vents (stylised)
var lavaLake = null, steam = [];
(function volcano() {
  ribbon(densify([[VOL_OX, 292], [VOL_OX + 2, 210], [VOL_OX, VOL_C.z + VOL_R + 16]], 5), 7, 0x3d3a37, 0.12);   // Highway 11 to the summit
  var trail = []; for (var a = 0.12; a <= Math.PI - 0.12; a += 0.05) trail.push([VOL_OX + VOL_C.x + Math.cos(a) * (VOL_R + 10), VOL_C.z + Math.sin(a) * (VOL_R + 10)]);
  ribbon(trail, 3, 0x8a7a66, 0.15);   // rim trail
  var N = 90, posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 5), mat(0x6b4a2b), N), rails = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 1), mat(0xf6efdc), N), d = new THREE.Object3D();
  for (var i = 0; i < N; i++) {   // railing all the way round the rim
    var b0 = i / N * Math.PI * 2, b1 = (i + 1) / N * Math.PI * 2, x0 = VOL_OX + VOL_C.x + Math.cos(b0) * (VOL_R + 4), z0 = VOL_C.z + Math.sin(b0) * (VOL_R + 4);
    var x1 = VOL_OX + VOL_C.x + Math.cos(b1) * (VOL_R + 4), z1 = VOL_C.z + Math.sin(b1) * (VOL_R + 4), y0 = groundY(x0, z0);
    d.position.set(x0, y0 + 0.55, z0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); posts.setMatrixAt(i, d.matrix);
    d.position.set((x0 + x1) / 2, y0 + 1.05, (z0 + z1) / 2); d.rotation.set(0, Math.atan2(x1 - x0, z1 - z0), 0); d.scale.set(1, 1, dist(x0, z0, x1, z1)); d.updateMatrix(); rails.setMatrixAt(i, d.matrix);
  }
  scene.add(posts); scene.add(rails);
  lavaLake = new THREE.Mesh(new THREE.CircleGeometry(HMM_R - 15, 40), new THREE.MeshBasicMaterial({ color: 0xff5a1f }));
  lavaLake.rotation.x = -Math.PI / 2; lavaLake.position.set(VOL_OX + HMM.x, -52, HMM.z); scene.add(lavaLake);
  var c = document.createElement('canvas'); c.width = c.height = 64; var gg = c.getContext('2d'), rg = gg.createRadialGradient(32, 32, 2, 32, 32, 30);
  rg.addColorStop(0, 'rgba(255,255,255,.85)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); gg.fillStyle = rg; gg.fillRect(0, 0, 64, 64);
  var tex = new THREE.CanvasTexture(c), sv = PLACES.volSteam;
  [[sv.x, sv.z, 0], [sv.x + 8, sv.z - 6, 0], [sv.x - 7, sv.z + 5, 0], [VOL_OX + HMM.x + 10, HMM.z + 6, 1], [VOL_OX + HMM.x - 12, HMM.z - 8, 1], [VOL_OX + VOL_C.x + 60, VOL_C.z + 20, 1]].forEach(function (v, i) {
    for (var k = 0; k < 3; k++) { var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.6 })); sp.scale.set(4, 4, 1); scene.add(sp); steam.push({ s: sp, x: v[0], z: v[1], y0: groundY(v[0], v[1]), ph: k / 3 + i * 0.17, big: !!v[2] }); }
  });
  var ov = PLACES.volOverlook;
  signPost(at(ov, 6, -1), 'Kīlauea Overlook', 22); signPost(at(ov, -6, -1), 'Wahi pana · stay behind the rail', 30); ov.size = [4, 2, 2];
  kingdomBus(PLACES.volBus, 'HILO');
  signPost(PLACES.volSteam, 'Steam vents', 16);
})();

/* ============================== v1.7 KĪLAUEA ERUPTION ============================== */
// Win the Honoliʻi final against Sushi on Hard and Kīlauea erupts (a game trigger, not a claim about the real volcano).
// Like the real summit eruption that began in December 2024, it comes in episodes: lava fountains from a vent on the floor of
// Halemaʻumaʻu, then a quiet pause. Stylised and scaled down: the real fountains have topped 150 m. See the 'eruption' field note.
var ERUPT = (STORY && STORY.eruption) || { on: 150, off: 75, height: 80 };
var erupt = { t: 0, k: 0, parts: [], core: null, glow: null, light: null, vent: { x: VOL_OX + HMM.x + 6, z: HMM.z - 4, y: -52 } };
(function buildEruption() {
  var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), rg = g.createRadialGradient(32, 32, 1, 32, 32, 31);
  rg.addColorStop(0, 'rgba(255,240,180,1)'); rg.addColorStop(0.35, 'rgba(255,150,40,.9)'); rg.addColorStop(1, 'rgba(255,60,10,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  var tex = new THREE.CanvasTexture(c), pm = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  for (var i = 0; i < 110; i++) { var sp = new THREE.Sprite(pm); sp.visible = false; scene.add(sp); erupt.parts.push({ s: sp, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: -1, sz: 2 + Math.random() * 3 }); }
  erupt.core = new THREE.Mesh(new THREE.ConeGeometry(5, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
  erupt.core.visible = false; scene.add(erupt.core);
  erupt.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 }));
  erupt.glow.position.set(erupt.vent.x, -10, erupt.vent.z); erupt.glow.scale.set(150, 110, 1); erupt.glow.visible = false; scene.add(erupt.glow);
  erupt.light = new THREE.PointLight(0xff7a2a, 0, 420, 1.6); erupt.light.position.set(erupt.vent.x, 10, erupt.vent.z); scene.add(erupt.light);   // always in the scene, so shaders never recompile
})();
function eruptOn() { return !!(save.erupt && save.erupt.on); }
// v1.9: the eruption seen from far away: a glow and a rising plume on the Hilo and Puna horizons (no fog, so it reads at distance)
var farErupt = {};
(function () {
  var F = ERUPT.far || { hilo: [-150, 950], puna: [-900, -900] };
  Object.keys(F).forEach(function (id) {
    var A = AREAS[id]; if (!A) return;
    var x = A.ox + F[id][0], z = F[id][1], gm = new THREE.SpriteMaterial({ map: glowTex(255, 140, 50), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 });
    var glow = new THREE.Sprite(gm); glow.scale.set(260, 150, 1); glow.position.set(x, 55, z); glow.visible = false; scene.add(glow);
    var pm = new THREE.SpriteMaterial({ map: plumeSprites[0] ? plumeSprites[0].material.map : null, transparent: true, depthWrite: false, fog: false, opacity: 0.5, color: 0x9a948c }), pl = [];
    for (var i = 0; i < 7; i++) { var s0 = new THREE.Sprite(pm); s0.visible = false; s0.userData.k = i / 7; scene.add(s0); pl.push(s0); }
    farErupt[id] = { x: x, z: z, glow: glow, plume: pl, pm: pm };
  });
})();
function farEruptTick(tt, night) {
  var A = areaAt(px), on = eruptOn();
  Object.keys(farErupt).forEach(function (id) {
    var E = farErupt[id], show = on && A.id === id; E.glow.visible = show; E.plume.forEach(function (s0) { s0.visible = show; });
    if (!show) return;
    var k = erupt.k; E.glow.material.opacity = (0.2 + 0.8 * night) * (0.35 + 0.65 * k);
    E.pm.color.setRGB(0.6 + 0.4 * night * k, 0.58 + 0.12 * night * k, 0.55); E.pm.opacity = 0.35 + 0.25 * k;   // lit orange from below at night
    E.plume.forEach(function (s0) { var u = (s0.userData.k + tt * 0.015) % 1, w = 90 + u * 160; s0.position.set(E.x + u * 120, 70 + u * 420, E.z); s0.scale.set(w, w * 0.8, 1); });
  });
}
/* ---- v1.9: the eruption run: a timed dash from Honoliʻi to the overlook ---- */
var eRun = { t: 0, wait: 0 };
function runOn() { return save.erupt && save.erupt.run === 'active'; }
function startEruptRun(secs) { save.erupt.run = 'active'; eRun.t = secs; erupt.t = 0; erupt.k = Math.max(erupt.k, 0.7); persist(); refreshHUD(); }
function eruptRunTick(dt) {
  if (!save.erupt || !save.erupt.on) return;
  if (runOn()) {
    erupt.t = Math.min(erupt.t, ERUPT.on - 5);   // the fountains keep going while the run is on
    eRun.t -= dt;
    var ov = PLACES.volOverlook;
    if (areaAt(px) === AREAS.volcano && dist(px, pz, ov.x, ov.z) < 18) return finishEruptRun();
    if (eRun.t <= 0) { save.erupt.run = 'missed'; eRun.wait = ERUPT.waitSecs || 25; persist(); refreshHUD(); toast('The fountains died down. The next episode starts in ' + Math.round(eRun.wait) + ' s: get ready to run again.'); }
  } else if (save.erupt.run === 'missed') {
    eRun.wait -= dt; if (eRun.wait <= 0) { startEruptRun(ERUPT.retrySecs || 100); toast('A new episode is starting! ' + Math.round(eRun.t) + ' s to reach the overlook.'); }
  }
}
// v2.0: the last sapling: Puna's forest, then down the coast to Hilo (with the manō leaving, if they were there)
function albiziaClearScene() {
  var shots = STORY.cutscenes.albiziaClear.slice(), mano = save.story.chapterDone && !save.story.seen.manoLeave;
  if (mano) { shots = shots.concat(STORY.cutscenes.manoLeave); save.story.seen.manoLeave = true; }
  else shots.push({ cam: { at: 'honolii', from: [-12, 8, 6], to: [-6, 6, 22], look: [10, 0, 90], dur: 3.5 }, who: 'Rooster', text: 'Even Hilo is talking about Puna. When the forest comes back, the birds come back.' });
  shots.push({ fade: 'out', wait: 0.6 }); shots.push({ fade: 'in', wait: 0.6 });
  STORY.cutscenes.albiziaClearFull = shots; save.story.seen.albiziaClear = true; persist(); return 'albiziaClearFull';
}
// v1.9: the eruption scene opens at Honoliʻi, looking inland at the glow, then flies to the crater
function eruptionScene() {
  var E = farErupt.hilo, h = PLACES.honolii; if (!E || !h || !STORY.cutscenes.eruption) return 'eruption';
  PLACES.eruptView = { name: 'eruptView', area: 'hilo', x: h.x, z: h.z, face: Math.atan2(E.x - h.x, E.z - h.z) };
  STORY.cutscenes.eruptionHilo = [
    { cam: { at: 'eruptView', from: [3, 4, -8], to: [1, 5, -3], look: [0, 60, 600], dur: 4.4 }, title: 'A glow on the horizon', sub: 'Far up the mountain, the crater wakes', wait: 3.8 },
    { fade: 'out', wait: 0.6 }
  ].concat(STORY.cutscenes.eruption);
  return 'eruptionHilo';
}
function finishEruptRun() {
  save.erupt.run = 'done'; save.coins += ERUPT.runKC || 40; save.trust = clamp(save.trust + (ERUPT.runTrust || 5), 0, 100); persist(); refreshHUD();
  playShots([{ cam: { at: 'volOverlook', from: [0, 6, -6], to: [0, 9, 3], look: [-24, -20, 150], dur: 4.5 }, title: 'You made it!', sub: 'Lava fountains, seen from behind the rail', wait: 3.8 }],
    function () { toast('Eruption run complete: +' + (ERUPT.runKC || 40) + ' KC, community trust +' + (ERUPT.runTrust || 5)); }, null, 'eruptRunDone');
}
function runClock() { var t = Math.max(0, Math.ceil(eRun.t)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }

function fountaining() { if (!eruptOn()) return false; var cyc = ERUPT.on + ERUPT.off; return (erupt.t % cyc) < ERUPT.on; }
function volcanoInView() { return areaAt(px) === AREAS.volcano || areaAt(camera.position.x) === AREAS.volcano; }
function animateEruption(tt, dt, night) {
  if (!eruptOn()) { erupt.light.intensity = 0; return; }
  erupt.t += dt;
  var want = fountaining() ? 1 : 0; erupt.k += (want - erupt.k) * Math.min(1, dt * 0.35);   // fountains build up and die down over several seconds
  var show = volcanoInView(), k = erupt.k, V = erupt.vent, g = 20;
  erupt.light.intensity = show ? (0.4 + 1.6 * k) * (0.35 + 0.65 * night) : 0;
  erupt.glow.visible = show; erupt.glow.material.opacity = (0.25 + 0.55 * k) * (0.3 + 0.7 * night);
  if (lavaLake) lavaLake.scale.set(1 + 0.15 * k, 1 + 0.15 * k, 1);
  var c = erupt.core; c.visible = show && k > 0.05;
  if (c.visible) { var hh = ERUPT.height * 0.55 * k * (0.85 + Math.sin(tt * 3.1) * 0.15); c.scale.set(0.6 + 0.4 * k, hh, 0.6 + 0.4 * k); c.position.set(V.x, V.y + hh / 2, V.z); c.rotation.x = Math.PI; }
  var vmax = Math.sqrt(2 * g * ERUPT.height);
  erupt.parts.forEach(function (p) {
    if (p.life < 0) {
      if (!show || Math.random() > k * 0.12) { p.s.visible = false; return; }
      var a = Math.random() * 6.283, h = 1.5 + Math.random() * 5, up = vmax * (0.55 + Math.random() * 0.45) * (0.5 + 0.5 * k);
      p.x = V.x + Math.cos(a); p.y = V.y; p.z = V.z + Math.sin(a); p.vx = Math.cos(a) * h + 2.5; p.vz = Math.sin(a) * h; p.vy = up; p.life = 2 * up / g + 0.3;   // drift: the wind carries tephra to the west and south
    }
    p.life -= dt; p.vy -= g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.life < 0 || p.y < V.y - 2) { p.life = -1; p.s.visible = false; return; }
    p.s.visible = show; p.s.position.set(p.x, p.y, p.z); var sz = p.sz * (p.vy > 0 ? 1 : 0.8); p.s.scale.set(sz, sz, 1);
  });
}

/* ============================== WORLD OBJECTS (seeded) ============================== */
var placed = [HUB, NURSERY];
Object.keys(PLACES).forEach(function (k) { if (PLACES[k].area === 'puna') placed.push(PLACES[k]); });
function farFromPlaced(x, z, d) { for (var i = 0; i < placed.length; i++) if (dist(x, z, placed[i].x, placed[i].z) < d) return false; return true; }
function pick(pred, minD) {
  for (var i = 0; i < 4000; i++) {
    var x = (rng() - 0.5) * (700 - 80), z = (rng() - 0.5) * (700 - 80);
    if (pred(x, z) && farFromPlaced(x, z, minD) && !blockedAt(x, z)) { var p = { x: x, z: z }; placed.push(p); return p; }
  }
  return { x: 0, z: 0 };
}
function farFromHub(x, z, d) { return dist(x, z, HUB.x, HUB.z) > d; }
function nearPlace(x, z, d) { for (var k in PLACES) if (dist(x, z, PLACES[k].x, PLACES[k].z) < d) return true; return false; }
function onRoad(x, z, pad, lines) { lines = lines || roadLines; for (var i = 0; i < lines.length; i++) if (Math.abs(lines[i][0][0] - x) < 1200 && distToLine(x, z, lines[i]) < (lines[i].w || 6) / 2 + (pad || 0)) return true; return false; }   // v2.7: on the pavement itself (+ pad)
function nearRoad(x, z, d) { for (var i = 0; i < roadLines.length; i++) if (Math.abs(roadLines[i][0][0] - x) < 1200 && distToLine(x, z, roadLines[i]) < d) return true; return false; }

// Trees (instanced). Puna: native-forest stand-ins. Hilo: greens plus banyans along Banyan Drive.
function forest(N, seed, ok, crownCol, area, bloomCol) {
  var crown = new THREE.InstancedMesh(new THREE.SphereGeometry(3, 7, 6), windify(mat(crownCol), 0.22), N), trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.45, 5, 5), mat(0x5b4028), N);
  var bloom = bloomCol ? new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 6, 5), windify(mat(bloomCol), 0.22), N * 3) : null, nb = 0;   // lehua blossoms
  var d = new THREE.Object3D(), n = 0, tries = 0, r2 = mulberry32(seed), A = AREAS[area];
  while (n < N && tries < 30000) {
    tries++;
    var lx = (r2() - 0.5) * (A.half * 2 - 40), z = (r2() - 0.5) * (A.half * 2 - 40), x = A.ox + lx, h = A.h(lx, z);
    if (!ok(lx, z, h) || nearPlace(x, z, 24) || nearRoad(x, z, 7) || blockedAt(x, z)) continue;
    d.position.set(x, h + 2.5, z); d.scale.set(1, 1, 1); d.updateMatrix(); trunk.setMatrixAt(n, d.matrix);
    d.position.set(x, h + 6.2, z); d.scale.set(1.2, 0.9, 1.2); d.updateMatrix(); crown.setMatrixAt(n, d.matrix); FOREST_POS.push({ x: x, z: z, h: h, a: area });
    if (bloom) for (var b = 0; b < 3; b++) { d.position.set(x + Math.cos(b * 2.1 + n) * 3, h + 6.9 + (b % 2) * 0.9, z + Math.sin(b * 2.1 + n) * 3); d.scale.set(1, 1, 1); d.updateMatrix(); bloom.setMatrixAt(nb++, d.matrix); }
    n++;
  }
  crown.count = n; trunk.count = n; scene.add(crown); scene.add(trunk);
  if (bloom) { bloom.count = nb; scene.add(bloom); }
  return { bloom: bloom, nb: nb };
}
// Full-grown albizia beside the Puna roads: pale bark, flat umbrella crowns. Too big to pull (a job for a certified arborist).
// v1.7: the kauhale lot on the inland edge of Hilo: small homes for houseless neighbors, built from albizia lumber
(function () {
  var A = AREAS.hilo, q = (STORY && STORY.kauhale && STORY.kauhale.lot) || [40, 150];
  var f = findGround(A.ox + q[0], q[1], function (x, z) {
    var lx = x - A.ox, h = hiloH(lx, z); if (areaAt(x) !== A || h < 3 || Math.abs(lx - riverX(z)) < 30 || nearPlace(x, z, 40) || nearRoad(x, z, 8)) return false;
    for (var dx = -44; dx <= 44; dx += 11) for (var dz = -14; dz <= 34; dz += 12) if (blockedAt(x + dx, z + dz) || Math.abs(hiloH(lx + dx, z + dz) - h) > 4) return false;   // room for the Chapter 3 village and farm
    return true;
  });
  addPlace('kauhale', 'hilo', f[0] - A.ox, f[1], Math.PI);   // homes face downhill, toward the bay (forward = -z, right = +x)
  addPlace('kauhaleFarm', 'hilo', f[0] - A.ox, f[1] + 26, Math.PI);   // v1.7 Chapter 3: the farm, up the hill behind the homes
  addPlace('kauhaleStand', 'hilo', f[0] - A.ox + 8, f[1] - 13, Math.PI);   // and the farm stand by the road
})();
// v1.7: the Coquí Patrol post on Puna St (a timed night crossing game; see coqui-patrol.js)
(function () {
  var f = findGround(-72, 42, function (x, z) { return areaAt(x) === AREAS.puna && punaH(x, z) > 3 && !punaLava(x, z) && walkable(x, z) && walkable(x + 3, z) && walkable(x, z + 3) && !nearPlace(x, z, 20) && !nearRoad(x, z, 5); });
  var p = addPlace('coquiPost', 'puna', f[0], f[1], 0); faceToward(p, PLACES.punaSt); signPost(p, 'Coquí Patrol · after dark', 22);
})();
// v1.7: Kuleana Feed & Hardware (fictional), on the way from downtown Hilo to the kauhale
(function () {
  var A = AREAS.hilo, f = findGround(A.ox - 95, 70, function (x, z) {
    var lx = x - A.ox, h = hiloH(lx, z); if (areaAt(x) !== A || h < 2.5 || Math.abs(lx - riverX(z)) < 24 || nearPlace(x, z, 30) || nearRoad(x, z, 7)) return false;
    for (var dx = -9; dx <= 9; dx += 4.5) for (var dz = -7; dz <= 9; dz += 4) if (blockedAt(x + dx, z + dz)) return false;
    return true;
  });
  var p = addPlace('feedStore', 'hilo', f[0] - A.ox, f[1], Math.PI);
  building(p, 13, 5, 9, 0xc9b48a, 0x7a2b1a, 0x5b4028, 'Kuleana Feed & Hardware', 30);
  var mt = label('Honor the kūpuna · mālama keiki · mālama ke Akua', 26); var mq = at(p, 0, 6.5); mt.position.set(mq.x, groundY(mq.x, mq.z) + 4.2, mq.z); mt.userData.maxFrac = 0.22; scene.add(mt);
})();
var bigAlbizia = [];
(function () {
  var barkM = mat(0xd9d3c3), leafM = windify(mat(0x8fbf4a), 0.35), sph = new THREE.SphereGeometry(1, 14, 8);
  function tree(x, z, h, area) {
    var g = new THREE.Group(); g.position.set(x, h - 0.3, z); g.rotation.y = x;
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 15, 8), barkM); tr.position.y = 7.5; g.add(tr);
    [[-1, 0.5], [1, -0.4], [0.2, 1]].forEach(function (q) { var br = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 7, 6), barkM); br.position.set(q[0] * 2.2, 15.5, q[1] * 2.2); br.rotation.set(q[1] * 0.7, 0, -q[0] * 0.7); g.add(br); });
    var c1 = new THREE.Mesh(sph, leafM); c1.scale.set(11, 2.4, 11); c1.position.y = 19; g.add(c1);
    var c2 = new THREE.Mesh(sph, leafM); c2.scale.set(7, 2, 7); c2.position.set(4, 17.6, -3); g.add(c2);
    var col = { x: x, z: z, face: 0, hw: 1.1, hd: 1.1, r: 1.6 }; scene.add(g); colliders.push(col);
    bigAlbizia.push({ x: x, z: z, g: g, col: col, i: bigAlbizia.length, fall: -1, felled: false, h: h, area: area });
  }
  roadLines.filter(function (L) { return areaAt(L[0][0]) === AREAS.puna; }).forEach(function (L) {
    [[0.2, 1], [0.5, -1], [0.78, 1]].forEach(function (w) {
      var i = Math.floor((L.length - 1) * w[0]), a = L[i], b = L[i + 1], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1;
      var x = a[0] - tz / l * 11 * w[1], z = a[1] + tx / l * 11 * w[1], h = punaH(x, z);
      if (h < 3 || punaLava(x, z) || nearPlace(x, z, 26) || blockedAt(x, z)) return;
      tree(x, z, h, 'puna');
    });
  });
  // v1.7: big albizia on the outskirts of Hilo (added after the Puna trees, so saved tree numbers stay the same).
  // Master Mason mills them into lumber for the kauhale homes (see KAUHALE below).
  var A = AREAS.hilo, spots = (STORY && STORY.kauhale && STORY.kauhale.trees) || [[-215, 185], [-130, 245], [55, 240], [165, 205], [235, 120], [-245, 110]];
  spots.forEach(function (q) {
    var f = findGround(A.ox + q[0], q[1], function (x, z) {
      var lx = x - A.ox, h = hiloH(lx, z);
      return areaAt(x) === A && h >= 2.5 && Math.abs(lx - riverX(z)) > 22 && !nearPlace(x, z, 26) && !nearRoad(x, z, 6) && !blockedAt(x, z) &&
             bigAlbizia.every(function (t) { return dist(x, z, t.x, t.z) > 28; });
    });
    tree(f[0], f[1], groundY(f[0], f[1]), 'hilo');
  });
})();
var punaForest = forest(450, 99, function (x, z, h) { return h >= 3 && !punaLava(x, z) && dist(x, z, HUB.x, HUB.z) >= 30; }, 0x2c6b35, 'puna', 0xd2232a);
if (punaForest.bloom) punaForest.bloom.count = 0;   // v2.0: Puna's lehua bloom as the Stewardship Index improves
forest(220, 13, function (x, z, h) { var d = z - cliffZ(x); return h >= 3 && d > 30 && Math.abs(z - 40) > 26 && dist(x, z, FARM_L.x, FARM_L.z) > 30 && zipClear(x, z); }, 0x2f6b3a, 'honokaa');
forest(320, 41, function (x, z, h) { return dist(x, z, VOL_C.x, VOL_C.z) > VOL_R + 28 && h > 0.8 && Math.abs(x) > 9; }, 0x4f7a3f, 'volcano', 0xd2232a);   // ʻōhiʻa lehua
forest(260, 7, function (x, z, h) { var d = z - bayZ(x); return h >= 2 && Math.abs(x - riverX(z)) > 16 && !(x > -150 && x < 70 && d > 4 && d < 72) && !(x > 100 && d < 55); }, 0x2a7a3c, 'hilo');
(function banyans() {
  for (var x = 112; x <= 232; x += 15) {
    var z = bayZ(x) + 24 + (x % 2 ? 6 : 0), wx = HILO_OX + x, h = groundY(wx, z);
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.8, 7, 7), mat(0x6b5440)); tr.position.set(wx, h + 3.5, z); scene.add(tr);
    var cr = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat(0x2f6b35)); cr.scale.set(8, 3.4, 8); cr.position.set(wx, h + 8, z); scene.add(cr);
  }
})();

var youngTrees = [];   // v2.0 (filled below the saplings)
// Albizia saplings (Falcataria moluccana): young enough to pull by hand. Save ids stay 'inv0'..'inv13' so old saves carry over.
var invasives = [];
(function () {
  var barkM = mat(0xd9d3c3), leafM = windify(mat(0x9ccb52), 0.1), trunkG = new THREE.CylinderGeometry(0.09, 0.15, 2.6, 6), canG = new THREE.SphereGeometry(1, 9, 6);
  for (var i = 0; i < 14; i++) {
    var p = pick(function (x, z) { var h = punaH(x, z); return h > 3 && h < 45 && !punaLava(x, z) && farFromHub(x, z, 40); }, 18);
    var g = new THREE.Group(); g.position.set(p.x, groundY(p.x, p.z), p.z); g.rotation.y = i * 1.7;
    var tr = new THREE.Mesh(trunkG, barkM); tr.position.y = 1.3; tr.rotation.z = 0.06; g.add(tr);
    var c1 = new THREE.Mesh(canG, leafM); c1.scale.set(1.7, 0.32, 1.7); c1.position.set(0.1, 2.75, 0); g.add(c1);   // flat umbrella crown
    var c2 = new THREE.Mesh(canG, leafM); c2.scale.set(1.1, 0.26, 1.1); c2.position.set(-0.5, 2.25, 0.35); g.add(c2);
    scene.add(g); invasives.push({ id: 'inv' + i, x: p.x, z: p.z, mesh: g, alive: true });
  }
})();
// Restoration plots (bare ground that regrows after planting)
var plots = [];
(function () {
  for (var i = 0; i < 6; i++) {
    var p = pick(function (x, z) { return z > 90 && z < 230 && punaH(x, z) > 3 && farFromHub(x, z, 40); }, 28);
    var y = groundY(p.x, p.z) + 0.2;
    var disk = new THREE.Mesh(new THREE.CircleGeometry(5, 20).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6b5a48 }));
    disk.position.set(p.x, y, p.z); scene.add(disk);
    var ring = new THREE.Mesh(new THREE.RingGeometry(5, 5.6, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd4af37 }));
    ring.position.set(p.x, y + 0.05, p.z); scene.add(ring);
    var sap = new THREE.Group(); sap.position.set(p.x, y, p.z);
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 2, 5), mat(0x5b4028)); tr.position.y = 1; sap.add(tr);
    var cr = new THREE.Mesh(new THREE.SphereGeometry(1.2, 7, 6), mat(0x3f9a4a)); cr.position.y = 2.4; sap.add(cr);
    sap.visible = false; scene.add(sap);
    plots.push({ id: 'plot' + i, x: p.x, z: p.z, disk: disk, sap: sap, planted: false, growth: 0 });
  }
})();
// History markers: decrees and events that happened in each area (history-markers.js, with sources).
// The Kingdom's founding documents from the KHPA archive are in the Reading Room (archive-links.js).
var READING_ROOM = window.KHPA_READING_ROOM || [], HISTORY = (window.KHPA_HISTORY && window.KHPA_HISTORY.markers) || [];
var markers = [];
(function () {
  var royal = { 'Royal decree': 1, 'Royal order': 1 };
  HISTORY.forEach(function (D, i) {
    var A = AREAS[D.area], at0 = D.at || {}, x, z; if (!A) return;
    if (at0.place && PLACES[at0.place]) { var q = at(PLACES[at0.place], (at0.off || [0, 0])[0], (at0.off || [0, 0])[1]); x = q.x; z = q.z; }
    else if (at0.bay) { x = HILO_OX + at0.bay[0]; z = bayZ(at0.bay[0]) + at0.bay[1]; }
    else if (at0.local) { x = A.ox + at0.local[0]; z = at0.local[1]; }
    else if (at0.lava) { x = at0.lava[0]; z = at0.lava[1]; }
    else { x = A.ox; z = 0; }
    var ok = at0.lava ? function (x1, z1) { return punaLava(x1, z1) && punaH(x1, z1) > 3 && walkable(x1, z1) && !nearKaimu(x1, z1, 90); }
                      : function (x1, z1) { return areaAt(x1) === A && walkable(x1, z1) && groundY(x1, z1) > 1.2; };
    var gp = findGround(x, z, ok); x = gp[0]; z = gp[1];
    var gold = !!royal[D.kind], g = new THREE.Group(); g.position.set(x, groundY(x, z), z);
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 4, 6), mat(0x6b4a2b)); post.position.y = 2; g.add(post);
    var cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), new THREE.MeshLambertMaterial({ color: gold ? 0xd4af37 : 0x5ec3ff, emissive: gold ? 0x6b5410 : 0x1d6a99 })); cap.position.y = 4.8; g.add(cap);
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 24, 6), new THREE.MeshBasicMaterial({ color: gold ? 0xffe08a : 0x9bdcff, transparent: true, opacity: 0.35 })); beam.position.y = 14; g.add(beam);
    // v2.2: the story stone at the foot of the marker (mossy, with a glint while it is still hidden)
    var stone = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1), mat(0x6f7563)); stone.scale.set(1.35, 0.7, 1.15); stone.position.y = 0.45; g.add(stone);
    var moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9), mat(0x4f7a3a)); moss.scale.set(1.2, 0.35, 1); moss.position.y = 0.85; g.add(moss);
    var glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 230, 150), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); glint.scale.set(2.6, 2.6, 1); glint.position.y = 1.6; g.add(glint);
    scene.add(g); markers.push({ id: D.id, area: D.area, x: x, z: z, idx: i, cap: cap, def: D, gold: gold, post: post, beam: beam, moss: moss, glint: glint });
  });
})();
// Honu at the Honokaʻa cove: revealed once the invasive-plant goal is met (a game reward, not an ecology model)
var HONU_GOAL = 5, honu = [];
(function honuPod() {
  var shellM = mat(0x5b5a36), skinM = mat(0x6f7a55), cv = PLACES.honCove, r = mulberry32(77);
  function turtle() {
    var g = new THREE.Group(), shell = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), shellM); shell.scale.set(0.5, 0.2, 0.6); shell.position.y = 0.18; g.add(shell);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), skinM); head.position.set(0, 0.16, 0.68); g.add(head);
    var fl = [[0.5, 0.25, 0.62, 0.22], [-0.5, 0.25, 0.62, 0.22], [0.32, -0.42, 0.34, 0.16], [-0.32, -0.42, 0.34, 0.16]].map(function (q) {
      var f = new THREE.Mesh(new THREE.BoxGeometry(q[2], 0.05, q[3]), skinM); f.position.set(q[0], 0.1, q[1]); g.add(f); return f;
    });
    g.visible = false; scene.add(g); return { g: g, fl: fl };
  }
  for (var i = 0; i < 4; i++) { var t = turtle(); t.swim = true; t.cx = cv.x + (r() - 0.5) * 20; t.cz = cv.z - 14 - r() * 10; t.rad = 6 + r() * 6; t.ph = r() * 6.28; t.sp = 0.12 + r() * 0.08; honu.push(t); }
  for (var j = 0; j < 2; j++) {   // two resting on the shore rocks
    var b = turtle(), x = cv.x - 6 + j * 11, z = cliffZ(x - HON_OX) + 1.6; b.swim = false; b.g.position.set(x, Math.max(0.4, groundY(x, z)) + 0.05, z); b.g.rotation.y = Math.PI * 0.9 + j; b.x = x; b.z = z; honu.push(b);
  }
})();
function honuVisible() { return save.removed.length >= HONU_GOAL; }
// Surfers at Honoliʻi: revealed once Chapter 2 is reached
var surf = { riders: [], lineup: [], waves: [] };
(function honoliiSurf() {
  var p = PLACES.honolii, boardCols = [0xd4af37, 0xb3262b, 0xf6efdc, 0x5ec3ff, 0x2f6b3a, 0xff9d5c], k = 0;
  function surfer(standing) {
    var g = new THREE.Group(), board = box(0.55, 0.1, 2.3, boardCols[k++ % boardCols.length]); board.position.y = 0.05; g.add(board);
    var fig = new THREE.Group(); simpleFigure(fig, [0x14233a, 0x3d3a37, 0x1f6f5f][k % 3], 0x14233a, 0x8b5a34); fig.scale.set(0.8, 0.8, 0.8);
    if (standing) { fig.rotation.y = Math.PI / 2; fig.position.y = 0.1; } else { fig.position.set(0, -0.55, 0.2); }
    g.add(fig); g.visible = false; scene.add(g); return g;
  }
  for (var i = 0; i < 2; i++) { var w = box(46, 0.5, 2.6, 0xf6efdc); w.material.transparent = true; w.material.opacity = 0.75; w.visible = false; scene.add(w); surf.waves.push({ m: w, off: i * 0.5 }); }
  for (var j = 0; j < 2; j++) surf.riders.push({ g: surfer(true), wave: j, dx: j ? 9 : -7 });
  for (var m = 0; m < 4; m++) { var s2 = surfer(false); s2.position.set(p.x - 15 + m * 9, -0.2, p.z - 82 - (m % 2) * 5); s2.rotation.y = Math.PI + (m - 1.5) * 0.15; surf.lineup.push(s2); }
})();
function surfVisible() { return !!save.story.chapterDone; }
// Manō in the Honoliʻi lineup until every albizia sapling in Puna is pulled (a game rule). Nobody fights them; they move on.
var manoExit = { on: false, t0: null };   // v2.0: while on, the manō visibly swim out to deep water (the manoLeave cinematic)
var mano = [], manoSign = null;
(function () {
  var p = PLACES.honolii, finM = mat(0x4a5560), shadowM = new THREE.MeshBasicMaterial({ color: 0x0b2a40, transparent: true, opacity: 0.45 });
  for (var i = 0; i < 3; i++) {
    var g = new THREE.Group(), fin = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 4), finM); fin.scale.set(1, 1, 0.25); fin.position.y = 0.5; g.add(fin);
    var tail = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 4), finM); tail.scale.set(1, 1, 0.25); tail.position.set(0, 0.3, -2.4); g.add(tail);
    var body = new THREE.Mesh(new THREE.CircleGeometry(1, 16), shadowM); body.rotation.x = -Math.PI / 2; body.scale.set(0.9, 3, 1); body.position.y = -0.1; g.add(body);
    g.visible = false; scene.add(g); mano.push({ g: g, cx: p.x - 10 + i * 12, cz: p.z - 84 + (i % 2) * 8, rad: 9 + i * 3, ph: i * 2.1, sp: 0.25 + i * 0.05 });
  }
  manoSign = signPost(at(p, -6, -2), 'Shark sighting · Water closed', 30); manoSign.visible = false;
})();
function sharksPresent() { return invasives.some(function (o) { return o.alive; }); }
function saplingsLeft() { return invasives.filter(function (o) { return o.alive; }).length; }
function animateWildlife(tt) {
  var hv = honuVisible() && areaAt(px) === AREAS.honokaa;
  honu.forEach(function (t, i) {
    t.g.visible = hv; if (!hv) return;
    var flap = Math.sin(tt * (t.swim ? 2.2 : 0.4) + i) * (t.swim ? 0.5 : 0.08);
    t.fl[0].rotation.z = flap; t.fl[1].rotation.z = -flap; t.fl[2].rotation.z = flap * 0.4; t.fl[3].rotation.z = -flap * 0.4;
    if (t.swim) {
      var a = t.ph + tt * t.sp, x = t.cx + Math.cos(a) * t.rad, z = t.cz + Math.sin(a) * t.rad * 0.6;
      var breathe = Math.max(0, Math.sin(tt * 0.35 + i * 1.7));   // surfaces now and then to breathe
      t.g.position.set(x, -0.7 + breathe * 0.75, z); t.g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a) * 0.6) + Math.PI / 2;
    }
  });
  // v2.0: in a cutscene, what is shown follows the camera, so a scene can cut to Hilo while Iziah is still in Puna
  var inHilo = (cs ? areaAt(camPos.x) : areaAt(px)) === AREAS.hilo, ex = manoExit.on, sh = sharksPresent(), sv = surfVisible() && !sh && !ex && inHilo, p = PLACES.honolii;
  manoSign.visible = sh && !ex && inHilo;
  if (ex && manoExit.t0 == null) manoExit.t0 = tt;
  mano.forEach(function (m, i) {
    m.g.visible = (sh || ex) && inHilo; if (!m.g.visible) return;
    var a = m.ph + tt * m.sp;
    if (!ex) { m.g.position.set(m.cx + Math.cos(a) * m.rad, -0.05, m.cz + Math.sin(a) * m.rad * 0.6); m.g.rotation.y = Math.atan2(-Math.sin(a), 0.6 * Math.cos(a)); return; }
    // v2.0: the manō leave: the circling widens into a turn, then they swim straight out to deep water and dive
    var e = Math.max(0, tt - manoExit.t0 - i * 0.35), k = Math.min(1, e / 2.5), circ = 1 - k;
    var x = m.cx + Math.cos(a) * m.rad * circ + Math.sin(e * 1.3 + i) * 0.8, z = m.cz + Math.sin(a) * m.rad * 0.6 * circ - Math.max(0, e - 1) * (5 + i) - e * e * 0.25;
    m.g.position.set(x, -0.05 - Math.max(0, e - 9) * 0.12, z); m.g.rotation.y = circ > 0.5 ? Math.atan2(-Math.sin(a), 0.6 * Math.cos(a)) : Math.PI + Math.sin(e * 1.3 + i) * 0.12;
  });
  surf.waves.forEach(function (w) {
    var k = ((tt / 10 + w.off) % 1), z = p.z - 95 + k * 65, y = 0.15 + Math.sin(k * Math.PI) * 0.6;
    w.m.visible = sv; w.m.position.set(p.x, y, z); w.m.material.opacity = 0.75 * Math.sin(k * Math.PI); w.k = k; w.z = z; w.y = y;
  });
  surf.riders.forEach(function (r) {
    var w = surf.waves[r.wave], k = w.k || 0; r.g.visible = sv && k > 0.15 && k < 0.85;
    r.g.position.set(p.x + r.dx + (k - 0.5) * 22 * (r.dx > 0 ? 1 : -1), (w.y || 0) + 0.25, (w.z || 0) + 1.6); r.g.rotation.y = Math.PI + (r.dx > 0 ? -0.5 : 0.5);
  });
  surf.lineup.forEach(function (g, i) { g.visible = sv; g.position.y = -0.2 + Math.sin(tt * 1.3 + i) * 0.12; });
}
/* ============================== PALM GUARD: coconut rhinoceros beetles at Kaimū ============================== */
// A game version of a real pest (see the CRB field note). Difficulty levels live in story.js (palmGuard.levels).
var PG_LEVELS = (STORY && STORY.palmGuard && STORY.palmGuard.levels) || {}, NOTES = (STORY && STORY.fieldNotes) || {};
(function () {
  var k = PLACES.kaimu, a = at(k, -9, 15), b = at(k, 15, 4);
  var q = findGround(a.x, a.z, function (x, z) { return groundY(x, z) > 1.6 && !blockedAt(x, z); });
  faceToward(addPlace('palmGuard', 'puna', q[0], q[1]), k);
  var r = findGround(b.x, b.z, function (x, z) { return groundY(x, z) > 1.4 && !blockedAt(x, z) && kaimuPalms.every(function (p) { return dist(x, z, p.x, p.z) > 5; }); });
  faceToward(addPlace('crbPile', 'puna', r[0], r[1]), k);
})();
var pgSign = signPost(PLACES.palmGuard, 'Palm Guard', 12), pgBang = bangSprite(); pgBang.position.y = 6; pgSign.add(pgBang);
var crbPileG = (function () {   // green waste pile: the beetles' breeding site
  var P = PLACES.crbPile, g = new THREE.Group(); g.position.set(P.x, groundY(P.x, P.z) - 0.2, P.z);
  [[0, 0, 2.2, 0x5b4a2e], [1.6, 0.6, 1.4, 0x6b7a3a], [-1.5, 0.4, 1.5, 0x4a3a24], [0.4, -1.4, 1.3, 0x7a6a3a], [-0.6, 1.3, 1.1, 0x55702f]].forEach(function (q) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 6), mat(q[3])); m.scale.set(q[2], q[2] * 0.55, q[2]); m.position.set(q[0], q[2] * 0.3, q[1]); g.add(m);
  });
  scene.add(g); return g;
})();
var crb = { on: false, id: null, L: null, beetles: [], ola: 0, ola0: 0, cd: 0, swing: 0, dive: 0 }, beetlePool = [], swatReq = false;   // swatReq: a quick tap still swats
function makeBeetle() {
  var g = new THREE.Group(), shell = new THREE.MeshLambertMaterial({ color: 0x18120e });
  var body = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), shell); body.scale.set(0.42, 0.26, 0.6); body.position.y = 0.3; g.add(body);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), shell); head.position.set(0, 0.32, 0.62); g.add(head);
  var horn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 6), shell); horn.position.set(0, 0.56, 0.78); horn.rotation.x = 0.5; g.add(horn);
  var legM = mat(0x2a211a);
  for (var i = 0; i < 6; i++) { var sd = i < 3 ? 1 : -1, leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.06), legM); leg.position.set(sd * 0.42, 0.12, -0.25 + (i % 3) * 0.25); leg.rotation.z = sd * 0.5; g.add(leg); }
  var wingM = new THREE.MeshBasicMaterial({ color: 0xc9b98a, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  var wings = [1, -1].map(function (sd) { var w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), wingM); w.position.set(sd * 0.45, 0.5, -0.1); w.rotation.x = -Math.PI / 2; g.add(w); return w; });
  g.visible = false; scene.add(g); return { g: g, mat: shell, wings: wings };
}
var swatRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 6, 20, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.85 }));
swatRing.visible = false; scene.add(swatRing);
function crbWon() { return !!(save.crb.won.easy || save.crb.won.normal || save.crb.won.hard); }
function tintPalm(p) { var k = 1 - p.hp / 100; p.mat.color.setRGB(0.247 + 0.3 * k, 0.541 - 0.13 * k, 0.227); }
function crbChest() { return { x: px, y: groundY(px, pz) + hOff + 1.3, z: pz }; }
function crbLive(b) { return b.st !== 'dead' && b.st !== 'gone'; }
function crbWaypoint() {   // a point over land in the grove, at cruising height
  var k = PLACES.kaimu, L = crb.L, x = k.x, z = k.z;
  for (var i = 0; i < 12; i++) { var a = Math.random() * 6.283, r = 6 + Math.random() * 18; x = k.x + Math.cos(a) * r; z = k.z + Math.sin(a) * r; if (groundY(x, z) > 1.2) break; }
  return { x: x, z: z, y: Math.max(0, groundY(x, z)) + L.alt[0] + Math.random() * (L.alt[1] - L.alt[0]) };
}
function fleePoint(b) {
  var dx = b.x - px, dz = b.z - pz, d = Math.hypot(dx, dz) || 1, w = crbWaypoint(), x = b.x + dx / d * 9, z = b.z + dz / d * 9;
  return dist(x, z, PLACES.kaimu.x, PLACES.kaimu.z) < 30 && groundY(x, z) > 1.2 ? { x: x, z: z, y: w.y - Math.max(0, groundY(w.x, w.z)) + Math.max(0, groundY(x, z)) } : w;
}
function moveTo(b, t, sp, dt) {
  var dx = t.x - b.x, dy = t.y - b.y, dz = t.z - b.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), st = sp * dt;
  if (d <= st || d < 0.05) { b.x = t.x; b.y = t.y; b.z = t.z; return true; }
  b.x += dx / d * st; b.y += dy / d * st; b.z += dz / d * st; if (dx * dx + dz * dz > 0.01) b.face = Math.atan2(dx, dz); return false;
}
function pickPalm() { var ok = kaimuPalms.filter(function (p) { return p.hp > 0 && p.borers < 2; }); return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null; }
function leavePalm(b) { if (b.palm) { b.palm.borers = Math.max(0, b.palm.borers - 1); b.palm = null; } }
function startPalmGuard(id) {
  var L = PG_LEVELS[id]; if (!L) return;
  if (isNight()) L = Object.assign({}, L, { speed: L.speed * 1.15, reward: Math.round(L.reward * 1.5), night: true, name: L.name + ' · night watch' });   // v1.7: CRB adults are nocturnal
  closeOverlay('crb');
  save.crb.last = id; save.crb.pileBagged = false; persist();
  crb.on = true; crb.id = id; crb.L = L; crb.ola = crb.ola0 = L.ola; crb.cd = 0; crb.swing = 0; crb.dive = 0; crbHudKey = '';
  kaimuPalms.forEach(function (p) { p.hp = 100; p.borers = 0; tintPalm(p); });
  var n = L.beetles + (L.alpha ? 1 : 0), P = PLACES.crbPile; crb.beetles = [];
  while (beetlePool.length < n) beetlePool.push(makeBeetle());
  for (var i = 0; i < n; i++) {
    var alpha = !!L.alpha && i === n - 1, m = beetlePool[i], sc = alpha ? 1.5 : 0.9, hp = alpha ? (L.alphaHp || 10) : L.hp;
    var b = { m: m, alpha: alpha, s: sc, hp: hp, hp0: hp, x: P.x + (Math.random() - 0.5) * 3, y: groundY(P.x, P.z) + 0.6, z: P.z + (Math.random() - 0.5) * 3, st: 'fly', t: 0, delay: 0.4 + i * 0.7, face: Math.random() * 6.28, vy: 0, flash: 0, palm: null };
    b.tgt = crbWaypoint(); m.g.scale.set(sc, sc, sc); m.g.visible = true; crb.beetles.push(b);
  }
  document.body.classList.add('crb'); $('crbhud').hidden = false; renderCrbHud();
  said.dive = false; rooster.cd = 2;
  playCutscene('palmGuardStart', function () { roosterSay(save.mana >= MANA.pulse && RT.mana ? RT.mana : RT.fight); renderMana(); });
}
function stopPalmGuard() {
  crb.on = false; crb.dive = 0; crb.swing = 0;
  crb.beetles.forEach(function (b) { leavePalm(b); b.m.g.visible = false; });
  document.body.classList.remove('crb'); $('crbhud').hidden = true;
}
function palmGuardWin() {
  var L = crb.L, id = crb.id, saved = kaimuPalms.filter(function (p) { return p.hp > 0; }).length, first = !save.crb.won[id];
  stopPalmGuard();
  save.crb.won[id] = true; save.crb.best[id] = Math.max(save.crb.best[id] || 0, saved);
  var kc = Math.round((first ? L.reward + 2 * saved : 5) * (L.night && !first ? 1.5 : 1)); save.coins += kc; if (first) save.trust = clamp(save.trust + 5, 0, 100);
  persist(); refreshHUD(); toast(L.name + ': ' + saved + '/' + kaimuPalms.length + ' palms saved! +' + kc + ' KC');
  setTimeout(function () {
    if (npcs.kupuna && !cs && !blocked() && !crb.on) talkScene('kupuna', 'palmGuardWin', function () { toast('Bag the green waste pile'); });
    else toast('Bag the green waste pile');
  }, 1600);
}
function palmGuardLose(why) {
  stopPalmGuard();
  if (why === 'left') { toast('You left the palms. Palm Guard stopped.'); return; }
  toast(why === 'ola' ? 'Out of ola. The beetles won this round.' : 'The palms were lost this round.');
  var P = PLACES.palmGuard, q = at(P, 0, -3);
  teleport(walkable(q.x, q.z) ? { x: q.x, z: q.z, face: P.face } : { x: P.x, z: P.z, face: P.face });
  setTimeout(function () { toast('Try again at the Palm Guard post'); }, 2300);
}
function hurtPlayer(b) {
  var L = crb.L; if (!L.hurt) return;
  crb.ola = Math.max(0, crb.ola - L.hurt);
  var h = $('hurt'); h.classList.add('on'); setTimeout(function () { h.classList.remove('on'); }, 280);
  var dx = px - b.x, dz = pz - b.z, d = Math.hypot(dx, dz) || 1, nx = px + dx / d * 2.4, nz = pz + dz / d * 2.4;
  if (walkable(nx, nz)) { px = nx; pz = nz; }
  if (hOff <= 0.001) vy = 5;
  if (crb.ola <= 0) palmGuardLose('ola'); else toast('Ola −' + L.hurt);
}
function endDive(b) { crb.dive = Math.max(0, crb.dive - 1); b.st = 'fly'; b.t = 0; b.tgt = fleePoint(b); }
function crbUpdate(dt) {
  if (!crb.on) return;
  var L = crb.L, ch = crbChest(), live = 0, dying = 0;
  crb.cd = Math.max(0, crb.cd - dt); crb.swing = Math.max(0, crb.swing - dt);
  crb.beetles.forEach(function (b) {
    if (!crb.on) return;
    b.flash = Math.max(0, b.flash - dt);
    if (b.st === 'gone') return;
    if (b.st === 'dead') {
      dying++; var gy = Math.max(0, groundY(b.x, b.z)) + 0.2;
      if (b.y > gy) { b.vy -= 20 * dt; b.y = Math.max(gy, b.y + b.vy * dt); } else { b.t += dt; if (b.t > 1.4) b.st = 'gone'; }
      return;
    }
    live++;
    if (b.delay > 0) { b.delay -= dt; return; }
    b.t += dt;
    var sp = L.speed * (b.alpha ? 0.85 : 1);
    if (b.st === 'fly') {
      if (moveTo(b, b.tgt, sp, dt)) { var pl = pickPalm(); if (pl && Math.random() < 0.6) { b.st = 'toPalm'; b.palm = pl; pl.borers++; var a = Math.random() * 6.28; b.tgt = { x: pl.x + Math.cos(a) * 0.5, y: pl.top - 0.15, z: pl.z + Math.sin(a) * 0.5 }; } else b.tgt = crbWaypoint(); }
      if (L.charge > 0 && crb.dive < L.maxDive && dist(b.x, b.z, px, pz) < 14 && Math.random() < L.charge * dt) { leavePalm(b); b.st = 'windup'; b.t = 0; crb.dive++; }
    } else if (b.st === 'toPalm') {
      if (b.palm.hp <= 0) { leavePalm(b); b.st = 'fly'; b.tgt = crbWaypoint(); }
      else if (moveTo(b, b.tgt, sp, dt)) { b.st = 'bore'; b.t = 0; b.dur = 6 + Math.random() * 3; }
    } else if (b.st === 'bore') {
      b.palm.hp = Math.max(0, b.palm.hp - L.bore * (b.alpha ? 1.5 : 1) * dt); tintPalm(b.palm);
      if (b.t > b.dur || b.palm.hp <= 0) { leavePalm(b); b.st = 'fly'; b.tgt = crbWaypoint(); }
    } else if (b.st === 'windup') {   // hovers and flashes red before diving: the tell to dodge or swat
      b.face = Math.atan2(px - b.x, pz - b.z);
      if (b.t > 0.7) { b.st = 'dive'; b.t = 0; b.tgt = { x: ch.x, y: ch.y, z: ch.z }; }
    } else if (b.st === 'dive') {
      var arrived = moveTo(b, b.tgt, sp * 2.3, dt), dx = b.x - ch.x, dy = b.y - ch.y, dz = b.z - ch.z;
      if (dx * dx + dy * dy + dz * dz < 1.7) { endDive(b); hurtPlayer(b); }
      else if (arrived || b.t > 2.5) endDive(b);
    } else if (b.st === 'stun') {
      b.y = Math.max(Math.max(0, groundY(b.x, b.z)) + 0.6, b.y - 1.2 * dt);
      if (b.t > 1) { b.st = 'fly'; b.t = 0; b.tgt = fleePoint(b); }
    }
  });
  if (!crb.on) return;
  if (!live && !dying) { palmGuardWin(); return; }
  if (kaimuPalms.every(function (p) { return p.hp <= 0; })) { palmGuardLose('palms'); return; }
  if (areaAt(px) !== AREAS.puna || dist(px, pz, PLACES.kaimu.x, PLACES.kaimu.z) > 110) { palmGuardLose('left'); return; }
  renderCrbHud();
}
// Swat reach: 3.4 m sideways, and from 1.8 m below to 2.4 m above Iziah's chest. Jumping lifts the reach.
function swatTarget() {
  if (!crb.on) return null;
  var ch = crbChest(), best = null, bd = 1e9, high = null;
  crb.beetles.forEach(function (b) {
    if (!crbLive(b) || b.delay > 0) return;
    var hd = dist(px, pz, b.x, b.z), dy = b.y - ch.y;
    if (hd > 3.4 + (perk('reach') || 0)) return;
    if (dy > 2.4 || dy < -1.8) { if (!high) high = b; return; }
    if (hd < bd) { bd = hd; best = b; }
  });
  return best ? { b: best } : high ? { high: high } : null;
}
function swat(b) {
  crb.cd = 0.4; crb.swing = 0.25; heading = Math.atan2(b.x - px, b.z - pz); placePlayer();
  var ch = crbChest(); swatRing.position.set(px + Math.sin(heading) * 1.1, ch.y, pz + Math.cos(heading) * 1.1); swatRing.rotation.set(0, heading, 0);
  b.hp--; b.flash = 0.15;
  if (b.st === 'windup' || b.st === 'dive') crb.dive = Math.max(0, crb.dive - 1);
  leavePalm(b);
  if (b.hp <= 0) { b.st = 'dead'; b.vy = 2; b.t = 0; roosterEvent('beetle'); return; }
  var dx = b.x - px, dz = b.z - pz, d = Math.hypot(dx, dz) || 1, push = b.alpha ? 0.6 : 1.5;
  b.x += dx / d * push; b.z += dz / d * push;
  if (b.alpha) { if (b.st === 'windup' || b.st === 'dive' || b.st === 'bore' || b.st === 'toPalm') { b.st = 'fly'; b.tgt = fleePoint(b); } }   // the alpha shrugs off the stun
  else { b.st = 'stun'; b.t = 0; }
}
function pips(b) { var s = ''; for (var i = 0; i < b.hp0; i++) s += i < b.hp ? '●' : '○'; return s; }
var crbHudKey = '', crbBarW = '';
function renderCrbHud() {
  if (!crb.on) return;
  var left = crb.beetles.filter(crbLive).length, standing = kaimuPalms.filter(function (p) { return p.hp > 0; }).length, hp = 0;
  kaimuPalms.forEach(function (p) { hp += p.hp; }); var wPct = Math.round(hp / (kaimuPalms.length || 1)) + '%'; if (wPct !== crbBarW) { crbBarW = wPct; $('crb-palms').style.width = wPct; }
  var key = crb.id + '|' + left + '|' + crb.ola + '|' + standing; if (key === crbHudKey) return; crbHudKey = key;
  $('crb-title').textContent = 'Palm Guard · ' + crb.L.name;
  $('crb-left').textContent = 'Beetles left: ' + left + ' of ' + crb.beetles.length;
  $('crb-pcount').textContent = 'Palms standing: ' + standing + ' of ' + kaimuPalms.length;
  var o = $('crb-ola'), hearts = ''; for (var i = 0; i < crb.ola0; i++) hearts += i < crb.ola ? '♥' : '♡';
  o.hidden = !crb.L.hurt; o.textContent = 'Ola ' + hearts; o.setAttribute('aria-label', 'Ola ' + crb.ola + ' of ' + crb.ola0);
}
function crbDraw(tt, dt) {
  pgBang.visible = !crbWon() && !crb.on && !cs;
  crbPileG.visible = crb.on || !save.crb.pileBagged;
  swatRing.visible = crb.on && crb.swing > 0.1;
  if (!crb.on) { kaimuPalms.forEach(function (p) { if (p.hp < 100) { p.hp = Math.min(100, p.hp + 4 * dt); tintPalm(p); } }); return; }
  crb.beetles.forEach(function (b, i) {
    var g = b.m.g; g.visible = b.st !== 'gone'; if (!g.visible) return;
    var flying = b.st === 'fly' || b.st === 'toPalm' || b.st === 'stun', bob = flying ? Math.sin(tt * 6 + i) * 0.12 : 0, shake = b.st === 'bore' ? Math.sin(tt * 40 + i) * 0.04 : 0;
    g.position.set(b.x + shake, b.y + bob, b.z); g.rotation.set(b.st === 'dive' ? 0.5 : 0, b.face, b.st === 'dead' ? Math.PI : 0);
    var still = b.st === 'bore' || b.st === 'dead' || b.delay > 0, flap = still ? 0 : Math.sin(tt * 38 + i) * 0.7;
    b.m.wings[0].rotation.z = flap; b.m.wings[1].rotation.z = -flap; b.m.wings[0].visible = b.m.wings[1].visible = !still;
    b.m.mat.emissive.setHex(b.flash > 0 ? 0x777777 : b.st === 'windup' && Math.sin(tt * 30) > 0 ? 0xb3262b : 0x000000);
    var k = b.st === 'dead' ? Math.max(0.05, 1 - Math.max(0, b.t - 0.5)) : 1; g.scale.set(b.s * k, b.s * k, b.s * k);
  });
}
function openPalmGuardMenu() {
  var list = $('crb-levels'); list.innerHTML = '';
  if (isNight() && NL.palm) { var nn = document.createElement('p'); nn.className = 'meta'; nn.textContent = NL.palm; list.appendChild(nn); }   // v1.7
  ['easy', 'normal', 'hard'].forEach(function (id) {
    var L = PG_LEVELS[id]; if (!L) return;
    var row = document.createElement('div'), info = document.createElement('div'), nm = document.createElement('b'), d = document.createElement('small'), ef = document.createElement('span');
    row.className = 'shop-item'; nm.textContent = L.name; d.textContent = L.desc; ef.className = 'ef';
    ef.textContent = save.crb.won[id] ? 'Won · best ' + (save.crb.best[id] || 0) + ' of ' + kaimuPalms.length + ' palms saved · replays +5 KC' : 'First win: +' + L.reward + ' KC, plus 2 KC for each palm saved';
    info.appendChild(nm); info.appendChild(d); info.appendChild(ef); row.appendChild(info);
    var bt = document.createElement('div'), btn = document.createElement('button'); bt.className = 'shop-btns';
    btn.type = 'button'; btn.className = 'btn alt'; btn.textContent = 'Play ' + L.name; btn.setAttribute('data-level', id);
    btn.addEventListener('click', function () { startPalmGuard(id); }); bt.appendChild(btn); row.appendChild(bt); list.appendChild(row);
  });
  openOverlay('crb');
  setTimeout(function () { var f = document.querySelector('[data-level="' + (save.crb.last || 'normal') + '"]'); if (f) f.focus(); }, 30);
}
// Field notes: real-world facts with sources (story.js fieldNotes). Re-readable from the Bag.
var pendingNote = null, pendingScene = null;
function openNote(id) {
  var N = NOTES[id]; if (!N) return;
  save.notes[id] = true; persist();
  $('note-h').textContent = N.title; $('note-sub').textContent = N.sub || '';
  var body = $('note-body'); body.innerHTML = '';
  N.paras.forEach(function (t) { var p0 = document.createElement('p'); p0.textContent = t; body.appendChild(p0); });
  var fig = $('note-fig'), AR = window.KHPA_ART || {};   // v2.7: a note can carry one of the KHPA images
  if (fig) { var im = N.img && AR[N.img]; fig.hidden = !im; if (im) { fig.querySelector('img').src = im.uri; fig.querySelector('img').alt = im.alt; fig.querySelector('figcaption').textContent = N.credit || ''; } }
  var src = $('note-src'); src.innerHTML = ''; src.appendChild(document.createTextNode('Sources: '));
  (N.sources || []).forEach(function (sr, i) { if (i) src.appendChild(document.createTextNode(' · ')); var a = document.createElement('a'); a.href = sr.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = sr.label; src.appendChild(a); });
  openOverlay('note'); setTimeout(function () { $('note-close').focus(); }, 30);
}
// Objective beacon (gold column over the current story target)
var beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 70, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.32, fog: false, side: THREE.DoubleSide }));
scene.add(beacon);

/* ============================== PLAYER + NPCS ============================== */
var player = new THREE.Group(), iziah = null, anim = { speed: 0, run: false, act: false, air: false };
if (window.IziahRig && window.IZIAH_DATA) { try { iziah = window.IziahRig.build(THREE, 0.0155); player.add(iziah.root); } catch (e) { iziah = null; } }
function simpleFigure(g, body, legs, head) {
  var b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.6, 8), mat(body)); b.position.y = 1.1; g.add(b);
  var s = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.7, 8), mat(legs)); s.position.y = 0.45; g.add(s);
  var h = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), mat(head)); h.position.y = 2.25; g.add(h);
}
if (!iziah) simpleFigure(player, 0x7a4f2e, 0x2f6b3a, 0x8b5a34);
scene.add(player);

function bangSprite() {
  var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
  g.fillStyle = '#d4af37'; g.beginPath(); g.arc(64, 64, 56, 0, 6.283); g.fill(); g.strokeStyle = '#14233a'; g.lineWidth = 8; g.stroke();
  g.fillStyle = '#14233a'; g.font = 'bold 84px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 64, 70);
  var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: true, fog: false, transparent: true })); s.scale.set(1.6, 1.6, 1); return regLabel(s, 0.045);
}
function dressRig(rig, def) {
  rig.root.traverse(function (o) {
    if (!o.isMesh) return;
    var n = o.name || '';
    if (n.indexOf('helmet:') === 0 || n.indexOf('equipment:') === 0) o.visible = false;
    else if (/M_Iziah_Shirt$/.test(n)) o.material.color.set(def.shirt);
    else if (/M_Iziah_Pants$/.test(n)) o.material.color.set(def.pants);
    else if (def.accents && /M_Iziah_Fiber$/.test(n) && def.accents.fiber) o.material.color.set(def.accents.fiber);   // v2.0: accent colours (Savy: greys only)
    else if (def.accents && /M_Iziah_Gold$/.test(n) && def.accents.gold) o.material.color.set(def.accents.gold);
    else if (def.accents && /M_Iziah_Charcoal$/.test(n) && def.accents.shoes) o.material = new THREE.MeshPhongMaterial({ color: new THREE.Color(def.accents.shoes), shininess: 90, specular: 0x777777 });
  });
  rig.bones.head.add(headwear(def.tam ? 'tam' : def.head || 'none', def.hair, def.longHair, def.hairStyle));
  if (def.figure === 'tall') shapeTall(rig);
  if (def.shoes === 'heels') addHeels(rig, def.accents && def.accents.shoes);
}
// v2.0: a tall, slender, runway figure (Savy, Mariell and Mahi): longer and slimmer through the body and legs, with the head kept
// in proportion so it doesn't stretch. The figure keeps the shared rig and its animations.
var TALL = { w: 0.86, h: 1.1, head: 0.94 };
function shapeTall(rig) {
  var s = rig.root.scale.y; rig.root.scale.set(s * TALL.w, s * TALL.h, s * TALL.w);
  rig.bones.head.scale.set(TALL.head / TALL.w, TALL.head / TALL.h, TALL.head / TALL.w);
  [['spine_02', 0.8, 0.78], ['spine_03', 0.88, 0.84], ['spine_04', 0.9, 0.86]].forEach(function (q) {   // a slim waist and a narrower chest
    rig.bones[q[0]].children.forEach(function (c) { if (c.isMesh && /Shirt$|Fiber$/.test(c.name)) c.scale.set(q[1], 1, q[2]); });
  });
  rig.tall = true;
}
// v2.0: heeled boots. The foot tips toe-down and slims to a pointed shoe, a slim heel goes under the back of it, and the whole
// figure rises so the toe meets the ground. Positions come from the foot mesh itself, so the heel sits right on any rig.
function addHeels(rig, color) {
  var tilt = 0.42, k = { x: 0.8, y: 0.85, z: 0.86 }, c = Math.cos(tilt), sn = Math.sin(tilt), D = window.IZIAH_DATA, pts = [];
  (D && D.meshes || []).forEach(function (m) { if (m.bone === 'foot_l' && m.group === 'body') for (var i = 0; i < m.p.length; i += 3) { var y = m.p[i + 1] * k.y, z = m.p[i + 2] * k.z; pts.push([y * c - z * sn, y * sn + z * c]); } });
  if (!pts.length) return;
  var ground = Math.min.apply(null, pts.map(function (q) { return q[0]; })), back = pts.reduce(function (a, q) { return q[1] < a[1] ? q : a; }), heelPt = pts.filter(function (q) { return q[1] < back[1] + 4; }).reduce(function (a, q) { return q[0] < a[0] ? q : a; });
  var ankle = rig.bones.foot_l.position.y + rig.bones.calf_l.position.y + rig.bones.thigh_l.position.y + rig.bones.pelvis.position.y, H = -ground - ankle;   // rise so the toe touches the ground
  var m = new THREE.MeshPhongMaterial({ color: new THREE.Color(color || '#0e0e10'), shininess: 90, specular: 0x777777 }), len = heelPt[0] - (-ankle - H) + 0.6;
  ['foot_l', 'foot_r'].forEach(function (f) {
    var b = rig.bones[f]; b.children.forEach(function (ch) { if (ch.isMesh) { ch.rotation.x = tilt; ch.scale.set(k.x, k.y, k.z); } });
    var heel = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.55, len, 8), m); heel.position.set(0, heelPt[0] + 0.6 - len / 2, heelPt[1] + 1.4); b.add(heel);
  });
  rig.root.position.y += Math.max(0, H) * rig.root.scale.y; rig.heelH = H;
}
// Hair plus optional headwear, in head-bone units. kind: 'none', 'tam' (red, gold and green knitted tam) or 'cap'.
function headwear(kind, hair, longHair, style, tint) {
  var g = new THREE.Group(), hm = new THREE.MeshLambertMaterial({ color: new THREE.Color(hair || '#1d1410') });
  var cap = new THREE.Mesh(new THREE.SphereGeometry(9.4, 14, 10), hm); cap.scale.set(1, 0.82, 1.08); cap.position.set(0, 13.5, 0.2); g.add(cap);
  if (longHair) { var lh = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), hm); lh.scale.set(8.4, 15, 4.5); lh.position.set(0, 1, -7.5); g.add(lh); }
  if (style === 'pony') {   // v2.0 (Savy): a sleek high bun with a long ponytail down the back, and small silver hoops
    var hs = new THREE.MeshPhongMaterial({ color: new THREE.Color(hair || '#120d0b'), shininess: 60, specular: 0x333333 }), sph = new THREE.SphereGeometry(1, 12, 9);
    cap.material = hs;
    var bun = new THREE.Mesh(sph, hs); bun.scale.set(4.4, 4, 4.4); bun.position.set(0, 22.4, -5.2); g.add(bun);
    var tie = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.7, 6, 14), mat(0xc7c7cc)); tie.position.set(0, 20.6, -7.6); tie.rotation.x = 1.1; g.add(tie);
    [[3.2, 6.5, 3, 16.5, -10.6, 0.25], [3, 6.5, 2.8, 8.5, -12, 0.1], [2.6, 6.5, 2.4, 0.5, -11.8, -0.12], [1.9, 5.5, 1.8, -7.5, -10.4, -0.3]].forEach(function (q) {
      var seg = new THREE.Mesh(sph, hs); seg.scale.set(q[0], q[1], q[2]); seg.position.set(0, q[3], q[4]); seg.rotation.x = q[5]; g.add(seg);
    });
    [-1, 1].forEach(function (sd) { var hoop = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.35, 6, 16), mat(0xd9d9de)); hoop.position.set(sd * 9.2, 4.6, 1.2); hoop.rotation.y = Math.PI / 2; g.add(hoop); });
  }
  if (kind === 'mahiole') {   // v2.0: Kanaka royal helmet, red and gold, in the shape of the mahiole of the aliʻi (cloth in the game, no feathers)
    var red = mat(0xb3161c), gold = mat(0xe3b23c);
    var dome = new THREE.Mesh(new THREE.SphereGeometry(10.9, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), red); dome.scale.set(1, 0.98, 1.1); dome.position.set(0, 12.6, 0.2); g.add(dome);
    var band = new THREE.Mesh(new THREE.CylinderGeometry(11.15, 11.15, 1.8, 20, 1, true), gold); band.scale.set(1, 1, 1.1); band.position.set(0, 13, 0.2); g.add(band);
    // the crest: an arc that sits on the dome from brow to nape (arc centred on the top, turned into the front-to-back plane)
    function crestArc(R, tube, color, thick, a0, x) { var a = Math.PI - 2 * a0, m = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 8, 26, a), color); m.rotation.set(0, Math.PI / 2, a0); m.scale.set(1.1, 0.98, thick); m.position.set(x || 0, 12.6, 0.2); g.add(m); return m; }
    crestArc(11, 2.7, gold, 0.55, 0.16 * Math.PI);           // gold crest
    crestArc(13.6, 0.75, red, 0.7, 0.18 * Math.PI);          // red line along its top
    crestArc(10.1, 0.5, gold, 1, 0.1 * Math.PI, 4.3); crestArc(10.1, 0.5, gold, 1, 0.1 * Math.PI, -4.3);   // gold stripes down each side
  }

  if (kind === 'tam') {
    [[0x2f6b3a, 10.4, 13], [0xd4af37, 11.4, 16.5], [0xb3262b, 11.8, 20]].forEach(function (b) { var band = new THREE.Mesh(new THREE.CylinderGeometry(b[1], b[1] - 0.6, 3.6, 16), mat(b[0])); band.position.set(0, b[2], -1.5); band.rotation.x = -0.15; g.add(band); });
    var crown = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xb3262b)); crown.scale.set(11.8, 6, 11.8); crown.position.set(0, 21.6, -2); crown.rotation.x = -0.15; g.add(crown);
  } else if (kind === 'helmet') {   // zipline helmet: an orange shell with a dark strap
    var shell = new THREE.Mesh(new THREE.SphereGeometry(10.8, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xf08a24)); shell.scale.set(1, 0.95, 1.08); shell.position.set(0, 14.5, 0.2); g.add(shell);
    var strap = box(0.8, 9, 0.8, 0x2b2b30); strap.position.set(9.6, 8.5, 2); g.add(strap); var strap2 = strap.clone(); strap2.position.x = -9.6; g.add(strap2);
  } else if (kind === 'cap') {
    var top = new THREE.Mesh(new THREE.SphereGeometry(10.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), tint ? new THREE.MeshLambertMaterial({ color: new THREE.Color(tint) }) : mat(0x6b7a3a)); top.position.set(0, 15.5, 0.2); g.add(top);
    var brim = box(13, 0.8, 9, tint ? 0x14233a : 0x4a5a2a); brim.position.set(0, 15.8, 10); g.add(brim);   // v2.1: tint = the crew cap color
  }
  return g;
}
var npcs = {};
if (STORY) Object.keys(STORY.npcs).forEach(function (id) {
  var def = STORY.npcs[id], P = PLACES[def.at]; if (!P) return;
  var q = at(P, def.offset[0], def.offset[1]), g = new THREE.Group(), rig = null;
  if (window.IziahRig && window.IZIAH_DATA) { try { rig = window.IziahRig.build(THREE, 0.0155); dressRig(rig, def); g.add(rig.root); } catch (e) { rig = null; } }
  if (!rig) simpleFigure(g, new THREE.Color(def.shirt), new THREE.Color(def.pants), 0x8b5a34);
  var tag = label(def.name, 7); tag.position.y = 4.3; tag.userData.maxFrac = 0.11; g.add(tag);
  var bang = bangSprite(); bang.position.y = 5.7; bang.visible = false; g.add(bang);
  g.position.set(q.x, groundY(q.x, q.z), q.z); g.rotation.y = P.face; scene.add(g);
  npcs[id] = { id: id, def: def, g: g, rig: rig, x: q.x, z: q.z, face: P.face, home: P.face, bang: bang, area: P.area };
});

/* ============================== HULA GROUPS (v1.6) ============================== */
// Three dancers in pāʻū, lei and haku lei, and a hoʻopaʻa kneeling with an ipu heke to keep time. They share one clock, so
// they move together, and Iziah joins on the same count. Dance with a group (Hold F) for mana; then the group rests a while.
var MANA = (STORY && STORY.mana) || { max: 20, pulse: 5, radius: 12, dmg: 1, alphaDmg: 2, stun: 0.6, hula: 3, hulaCd: 90, shaka: 1, shakaCd: 45, shakaKC: 2 };
var HL = (STORY && STORY.hulaLines) || { join: '', done: 'Mahalo!', rest: 'The group is resting between songs.' };
var hulaGroups = [], hulaDancer = null, HULA_LOOKS = [];   // v2.3: the dancer maker and looks are shared with the mana spread
(function buildHulaGroups() {
  var LOOKS = HULA_LOOKS = [   // [top, pāʻū, hair, lei, haku]: sample palettes, not any particular hālau
    ['#f2e6d0', '#b5446e', '#1d1410', 0xf2c14e, 0x3f7a3a], ['#1f6f5f', '#f2e6d0', '#2a1b12', 0xd2232a, 0xf2c14e],
    ['#d4af37', '#2f6b3a', '#140e0a', 0xf6efdc, 0xb5446e], ['#7a2b1a', '#f2c14e', '#1d1410', 0x3f7a3a, 0xf6efdc]
  ];
  var skin = '#8a5a3a', skirtGeo = new THREE.CylinderGeometry(19, 27, 48, 18, 1, true), leiGeo = new THREE.TorusGeometry(15, 3.2, 6, 20), hakuGeo = new THREE.TorusGeometry(11, 2.4, 6, 18);
  function dancer(look, kneel) {
    var g = new THREE.Group(), rig = null;
    if (window.IziahRig && window.IZIAH_DATA) {
      try {
        rig = window.IziahRig.build(THREE, 0.0155); dressRig(rig, { shirt: look[0], pants: kneel ? '#2b2b30' : skin, hair: look[2], longHair: !kneel, head: 'none' });
        if (!kneel) {   // pāʻū skirt from the waist to just above the knee
          var sk = new THREE.Mesh(skirtGeo, new THREE.MeshLambertMaterial({ color: new THREE.Color(look[1]), side: THREE.DoubleSide })); sk.position.y = -18; sk.scale.z = 0.82; rig.bones.pelvis.add(sk);
        }
        var lei = new THREE.Mesh(leiGeo, mat(look[3])); lei.position.set(0, 6, 1.5); lei.rotation.x = Math.PI / 2 + 0.35; lei.scale.set(1.35, 1, 1); rig.bones.spine_05.add(lei);
        var haku = new THREE.Mesh(hakuGeo, mat(look[4])); haku.position.set(0, 12, 0.6); haku.rotation.x = Math.PI / 2 + 0.15; rig.bones.head.add(haku);
        g.add(rig.root);
      } catch (e) { rig = null; }
    }
    if (!rig) simpleFigure(g, new THREE.Color(look[0]), new THREE.Color(look[1]), 0x8b5a34);
    return { g: g, rig: rig };
  }
  hulaDancer = dancer;
  function ipuHeke() {   // a double gourd: the heke (top) is fixed onto the larger base
    var g = new THREE.Group(), gm = mat(0xc9a25a), dm = mat(0x6b4a2b);
    var base = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 9), gm); base.scale.set(1, 0.9, 1); base.position.y = 0.3; g.add(base);
    var top = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), gm); top.position.y = 0.78; g.add(top);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 5, 12), dm); ring.rotation.x = Math.PI / 2; ring.position.y = 0.6; g.add(ring);
    var pad = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.06, 12), mat(0x7a5a3a)); pad.position.y = 0.03; g.add(pad);   // the pad it is struck down on
    return g;
  }
  HULA_GROUPS.forEach(function (h, gi) {
    var p = PLACES[h.id], A = AREAS[h.area];
    var slots = [[-3, 0.6], [0, 1.2], [3, 0.6], [0, -2.4], [-6, 3.2]];   // three dancers, Iziah's back-row spot, the hoʻopaʻa
    function clear(x, z) {
      var q = { x: x, z: z, face: p.face }, y0 = groundY(x, z);
      if (areaAt(x) !== A || y0 < 1.2) return false;
      for (var i = 0; i < slots.length; i++) { var s0 = at(q, slots[i][0], slots[i][1]); if (!walkable(s0.x, s0.z) || Math.abs(groundY(s0.x, s0.z) - y0) > 1.4) return false; }
      for (var k in PLACES) if (k !== h.id && HULA_GROUPS.every(function (o) { return o.id !== k; }) && dist(x, z, PLACES[k].x, PLACES[k].z) < 7) return false;
      for (var n in npcs) if (dist(x, z, npcs[n].x, npcs[n].z) < 8) return false;
      if (markers.some(function (m) { return dist(x, z, m.x, m.z) < 7; })) return false;
      if (kaimuPalms.some(function (m) { return dist(x, z, m.x, m.z) < 5; })) return false;
      return !nearRoad(x, z, 4.5);
    }
    var f = findGround(p.x, p.z, clear); p.x = f[0]; p.z = f[1];
    var root = new THREE.Group(); scene.add(root);
    var grp = { id: h.id, area: h.area, p: p, x: p.x, z: p.z, root: root, dancers: [], next: 0, spot: at(p, slots[3][0], slots[3][1]) };
    for (var i = 0; i < 3; i++) {
      var d = dancer(LOOKS[(gi + i) % LOOKS.length], false), q = at(p, slots[i][0], slots[i][1]);
      d.g.position.set(q.x, groundY(q.x, q.z), q.z); d.g.rotation.y = p.face; root.add(d.g); grp.dancers.push(d);
    }
    var k0 = dancer(LOOKS[(gi + 3) % LOOKS.length], true), kq = at(p, slots[4][0], slots[4][1]), kf = p.face + Math.PI * 0.3;
    k0.g.position.set(kq.x, groundY(kq.x, kq.z), kq.z); k0.g.rotation.y = kf; root.add(k0.g); grp.kumu = k0;
    var ipu = ipuHeke(), iq = { x: kq.x + Math.sin(kf) * 0.8, z: kq.z + Math.cos(kf) * 0.8 }; ipu.scale.set(1.5, 1.5, 1.5); ipu.position.set(iq.x, groundY(iq.x, iq.z), iq.z); root.add(ipu);   // scaled to match the characters
    grp.ipu = ipu; grp.ipuY = ipu.position.y;
    hulaGroups.push(grp);
  });
})();
function hulaRest(g) { return Math.max(0, g.next - performance.now() / 1000); }
// Animate only the groups near Iziah (or in the cutscene with them); the rest are hidden, which also keeps the draw count down.
function animateHula(tt, dt) {
  var cx = cs && cs.cam ? camera.position.x : px, cz = cs && cs.cam ? camera.position.z : pz;
  hulaGroups.forEach(function (g) {
    var on = !isNight() && (dist(cx, cz, g.x, g.z) < 120 || dist(px, pz, g.x, g.z) < 120); g.root.visible = on; if (!on) return;   // v1.7: the groups go home after dark
    g.dancers.forEach(function (d) { if (d.rig) d.rig.update(dt, { speed: 0, hula: true, clock: tt }); else d.g.rotation.z = Math.sin(tt * Math.PI) * 0.1; });
    if (g.kumu.rig) g.kumu.rig.update(dt, { speed: 0, act: true });
    var beat = Math.sin(tt * Math.PI * 2); g.ipu.position.y = g.ipuY + Math.max(0, beat) * 0.22;   // lifted and struck down on the pad, twice per step
  });
}
function joinHula(g) {
  if (hulaRest(g) > 0 || cs || hd.on) return;
  g.next = performance.now() / 1000 + MANA.hulaCd;
  hOff = 0; vy = 0; px = g.spot.x; pz = g.spot.z; heading = g.p.face; placePlayer();   // Iziah takes the back-row spot
  playShots([{ cam: { at: g.id, from: [12, 4.8, 14], to: [6, 4, 11], look: [0, 1.7, 0], dur: 3 }, dance: true, text: HL.join, wait: 3 }], function () { startHulaDance(g); }, null, 'hulaJoin');
}

/* ---- v1.7: dancing hula fills a mana meter ---- */
// The hoʻopaʻa strikes the ipu down on every beat (one a second) and the dancers step to one side, then the other. A beat track
// shows each step coming: press ◀ or ▶ (A / D, the arrow keys, or the touch buttons) as it reaches the line. On time and the
// right way fills the meter; late, early or the wrong way drains it a little. At the end the meter becomes mana (up to MANA.hulaMax).
var hd = { on: false, g: null, beats: [], meter: 0, endT: 0, n: { perfect: 0, good: 0, miss: 0 }, fbT: 0, lastBeat: -1, els: [] };
var hAudio = null;
function hulaThump(hi) {   // a soft ipu sound: a low thump for the strike on the pad, a lighter slap between beats
  try {
    if (!hAudio) hAudio = new (window.AudioContext || window.webkitAudioContext)(); if (hAudio.state === 'suspended') hAudio.resume();
    var t = hAudio.currentTime, o = hAudio.createOscillator(), gn = hAudio.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(hi ? 330 : 140, t); o.frequency.exponentialRampToValueAtTime(hi ? 240 : 70, t + (hi ? 0.1 : 0.3));
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(hi ? 0.18 : 0.5, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + (hi ? 0.12 : 0.35));
    o.connect(gn); gn.connect(hAudio.destination); o.start(t); o.stop(t + 0.4);
  } catch (e) { hAudio = null; }
}
function startHulaDance(g) {
  var now = performance.now() / 1000, N = MANA.hulaBeats || 16, k0 = Math.ceil(now + 2.6 - 0.5);   // a count-in of at least 2.6 s
  hd.on = true; hd.g = g; hd.meter = 0; hd.n = { perfect: 0, good: 0, miss: 0 }; hd.fbT = 0; hd.lastBeat = Math.floor(now - 0.5); hd.beats = [];
  for (var i = 0; i < N; i++) { var k = k0 + i; hd.beats.push({ t: k + 0.5, dir: (k % 2 === 0) ? 'R' : 'L', res: null }); }   // even k: the step to the right (matches the dancers' sway)
  hd.endT = hd.beats[N - 1].t + 1.2;
  keys = {}; touch.act = false; jumpHeld = false; prog = 0; holdObj = null; hideShaka();
  var lane = $('hu-lane'); hd.els.forEach(function (e) { e.remove(); }); hd.els = hd.beats.map(function (b) { var e = document.createElement('span'); e.className = 'hu-beat ' + b.dir; e.textContent = b.dir === 'R' ? '▶' : '◀'; lane.appendChild(e); return e; });
  $('hu-fb').textContent = 'Get ready: follow the ipu'; $('hu-count').textContent = N + ' steps';
  document.body.classList.add('hula-play'); $('hula-ui').hidden = false; renderHulaMeter();
  try { $('hu-r').focus({ preventScroll: true }); } catch (e) {}
}
function renderHulaMeter() { $('hu-fill').style.width = Math.round(hd.meter) + '%'; $('hu-pct').textContent = Math.round(hd.meter) + '%'; $('hula-ui').querySelector('.hu-meter').setAttribute('aria-valuenow', Math.round(hd.meter)); }
function hulaJudge(b, res) {
  b.res = res; hd.n[res]++; hd.meter = clamp(hd.meter + (res === 'perfect' ? MANA.hulaPerfect || 8 : res === 'good' ? MANA.hulaGood || 5 : -(MANA.hulaMiss || 4)), 0, 100);
  var fb = $('hu-fb'); fb.textContent = res === 'perfect' ? 'Perfect!' : res === 'good' ? 'Good' : 'Missed step'; fb.className = res; hd.fbT = 0.8; renderHulaMeter();
  var left = hd.beats.filter(function (q) { return !q.res; }).length; $('hu-count').textContent = left + ' step' + (left === 1 ? '' : 's') + ' left';
}
function hulaHit(dir) {
  if (!hd.on) return;
  var now = performance.now() / 1000, best = null, bd = 0.45;
  hd.beats.forEach(function (b) { if (!b.res && Math.abs(b.t - now) < bd) { bd = Math.abs(b.t - now); best = b; } });
  if (!best) return;   // a stray tap between steps costs nothing
  hulaJudge(best, best.dir !== dir ? 'miss' : bd < (MANA.hulaPerfectWin || 0.13) ? 'perfect' : bd < (MANA.hulaGoodWin || 0.27) ? 'good' : 'miss');
}
function hulaUpdate(dt, realDt) {
  var now = performance.now() / 1000, g = hd.g;
  var bk = Math.floor(now - 0.5); if (bk !== hd.lastBeat) { hd.lastBeat = bk; hulaThump(false); } else if (now - 0.5 - bk > 0.5 && !hd.half) { hd.half = true; hulaThump(true); }
  if (now - 0.5 - bk < 0.5) hd.half = false;
  hd.beats.forEach(function (b, i) {
    if (!b.res && now > b.t + (MANA.hulaGoodWin || 0.27) + 0.05) hulaJudge(b, 'miss');
    var e = hd.els[i], dx = b.t - now; e.style.left = (16 + dx * 28) + '%'; e.style.opacity = b.res ? 0 : dx > 3 ? 0 : 1;
  });
  hd.fbT -= realDt; if (hd.fbT <= 0) { $('hu-fb').textContent = ''; $('hu-fb').className = ''; }
  var F = { x: px, z: pz, y: groundY(px, pz), a: heading }, sway = Math.sin(now * 0.4) * 1.2, c = framePoint(F, [1.6 + sway, 4.4, -7.5]), l = framePoint(F, [0, 1.8, 9]);   // over Iziah's shoulder, the group ahead
  setCam(c.x, c.y, c.z, l.x, l.y, l.z);
  if (now > hd.endT) endHulaDance(false);
}
function endHulaDance(quit) {
  if (!hd.on) return; var g = hd.g;
  hd.on = false; document.body.classList.remove('hula-play'); $('hula-ui').hidden = true; yaw = heading + Math.PI; pitch = 0.35;
  var m = hd.meter, max = MANA.hulaMax || 5, gain = Math.min(Math.round(m / 100 * max), MANA.max - save.mana), counts = m >= (MANA.hulaCount || 30);
  var firstDance = counts && !save.dances[g.id]; if (firstDance && MANA.hulaTrust) save.trust = clamp(save.trust + MANA.hulaTrust, 0, 100);
  save.mana = Math.min(MANA.max, save.mana + Math.max(0, gain)); if (counts) save.dances[g.id] = true;
  var all = hulaGroups.every(function (o) { return save.dances[o.id]; }), msg = (quit ? 'You stepped out. ' : '') + 'Mana meter ' + Math.round(m) + '%: ' + (gain > 0 ? 'mana +' + gain : save.mana >= MANA.max ? (MANA.full || 'your mana is full') : 'keep practicing') + (firstDance && MANA.hulaTrust ? ' · community trust +' + MANA.hulaTrust : '');
  if (all && !save.danceAll) { save.danceAll = true; save.coins += 20; save.trust = clamp(save.trust + 3, 0, 100); msg += ' · Every hula group danced: +20 KC'; }
  persist(); refreshHUD(); toast(msg); if (!quit && m >= 80) setTimeout(function () { toast(HL.done || 'Mahalo for dancing with us!'); }, 1200);
}
$('hu-l').addEventListener('pointerdown', function (e) { e.preventDefault(); hulaHit('L'); });
$('hu-r').addEventListener('pointerdown', function (e) { e.preventDefault(); hulaHit('R'); });
$('hu-stop').addEventListener('click', function () { endHulaDance(true); });

/* ============================== MANA (v1.6) ============================== */
// A game meter: fill it by dancing with the hula groups (and a little from each shaka). At Palm Guard, Q / the Mana button
// spends MANA.pulse on a pulse that hits every beetle within MANA.radius metres: regular beetles drop stunned, the alpha flees.
var manaFx = { t: 9, ring: new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 56), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })) };
manaFx.ring.rotation.x = -Math.PI / 2; manaFx.ring.visible = false; scene.add(manaFx.ring);
function renderMana() {
  var m = save.mana, ok = m >= MANA.pulse, show = m > 0 || crb.on || Object.keys(save.dances).length > 0;
  $('mana').hidden = !show; $('mana-n').textContent = m + ' / ' + MANA.max; $('b-mana').style.width = Math.round(m / MANA.max * 100) + '%';
  var b = $('crb-mana'); b.disabled = !ok; b.textContent = (MANA.pulseName || 'Mana pulse') + (touch.on ? '' : ' (Q)') + ' · ' + MANA.pulse + ' mana';
  var t = $('t-mana'); t.classList.toggle('low', !ok); t.setAttribute('aria-label', 'Mana pulse: knock nearby beetles down. ' + m + ' of ' + MANA.max + ' mana, ' + MANA.pulse + ' per pulse.');
}
function manaPulse() {
  if (!crb.on || cs) return;
  if (save.mana < MANA.pulse) { toast(MANA.none || 'Not enough mana yet.'); return; }
  save.mana -= MANA.pulse; persist();
  var ch = crbChest(), hit = 0;
  crb.beetles.forEach(function (b) {
    if (!crbLive(b) || b.delay > 0 || dist(px, pz, b.x, b.z) > MANA.radius || Math.abs(b.y - ch.y) > 10) return;
    hit++; if (b.st === 'windup' || b.st === 'dive') crb.dive = Math.max(0, crb.dive - 1);
    leavePalm(b); b.hp = Math.max(0, b.hp - (b.alpha ? MANA.alphaDmg : MANA.dmg)); b.flash = 0.3;
    if (b.hp <= 0) { b.st = 'dead'; b.vy = 2; b.t = 0; }
    else if (b.alpha) { b.st = 'fly'; b.t = 0; b.tgt = fleePoint(b); }   // the alpha is too big to knock down; it backs off
    else { b.st = 'stun'; b.t = -(MANA.stun || 0); }                     // a longer stun than a swat
  });
  manaFx.t = 0; manaFx.ring.position.set(px, groundY(px, pz) + hOff + 0.6, pz);
  var nm = MANA.pulseName || 'Mana pulse';
  toast(hit ? nm + '! ' + hit + ' beetle' + (hit === 1 ? '' : 's') + ' hit' : nm + ': no beetles close enough');
  refreshHUD(); renderCrbHud();
}
function manaFxTick(dt) {
  manaFx.t += dt; var k = manaFx.t / 0.7, r = manaFx.ring; r.visible = k < 1;
  if (r.visible) { var sc = 1 + (MANA.radius - 1) * k; r.scale.set(sc, sc, sc); r.material.opacity = 0.85 * (1 - k); }
}
$('crb-mana').addEventListener('click', manaPulse);

/* ============================== SHAKA (v1.6) ============================== */
// After every conversation Iziah can give a shaka, and the person shakas back. The first shaka with each person earns Kanaka
// Coin; each shaka adds a little mana (once per person every MANA.shakaCd seconds, so it can't be farmed).
var SHK = (STORY && STORY.shaka) || { ask: 'Give {name} a shaka', first: '{name} throws a shaka right back.', again: '{name} shakas back.' };
var shakaFx = { offer: null, t: 0, me: 0, last: {}, who: null };
function emojiSprite(ch) {
  var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
  g.font = '96px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 70);
  var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, fog: false }));
  s.scale.set(1.2, 1.2, 1); s.renderOrder = 5; s.visible = false; scene.add(s); return s;
}
shakaFx.sprMe = emojiSprite('🤙'); shakaFx.sprNpc = emojiSprite('🤙');
function shakaReady(id) { var l = shakaFx.last[id]; return l == null || performance.now() / 1000 - l >= MANA.shakaCd; }
function offerShaka(id) {
  var n = npcs[id]; if (!n || cs || blocked() || zip.on || heli.on || crb.on || pendingDone || pendingNote || pendingScene) return;
  var parts = [];
  if (!save.shaka[id]) { parts.push('+' + MANA.shakaKC + ' KC'); if (MANA.shakaTrust) parts.push('trust +' + MANA.shakaTrust); }
  if (shakaReady(id) && save.mana < MANA.max) parts.push('+' + MANA.shaka + ' mana');
  shakaFx.offer = id; shakaFx.t = 8;
  $('shaka-t').textContent = SHK.ask.replace('{name}', n.def.name) + (touch.on ? '' : ' (G)');
  $('shaka-sub').textContent = parts.join(' · '); $('shaka-sub').hidden = !parts.length;
  $('shaka').hidden = false;
}
function hideShaka() { shakaFx.offer = null; var el = $('shaka'); if (el) el.hidden = true; }
function giveShaka() {
  var id = shakaFx.offer, n = npcs[id]; hideShaka(); if (!n || cs) return;
  heading = Math.atan2(n.x - px, n.z - pz); placePlayer(); n.face = Math.atan2(px - n.x, pz - n.z);
  shakaFx.me = 1.8; shakaFx.who = id; n.shakaT = 2.2;   // the person answers a beat later (their shaka shows while shakaT < 1.8)
  var first = !save.shaka[id], msg = (first ? SHK.first : SHK.again).replace('{name}', n.def.name), bits = [];
  if (first) { save.shaka[id] = true; save.coins += MANA.shakaKC; bits.push('+' + MANA.shakaKC + ' KC'); if (MANA.shakaTrust) { save.trust = clamp(save.trust + MANA.shakaTrust, 0, 100); bits.push('trust +' + MANA.shakaTrust); } }
  if (shakaReady(id)) { shakaFx.last[id] = performance.now() / 1000; if (save.mana < MANA.max) { save.mana = Math.min(MANA.max, save.mana + MANA.shaka); bits.push('+' + MANA.shaka + ' mana'); } }
  persist(); refreshHUD(); toast(msg + (bits.length ? ' ' + bits.join(', ') : ''));
}
function shakaTick(dt) {
  if (shakaFx.offer) { var n = npcs[shakaFx.offer]; shakaFx.t -= dt; if (shakaFx.t <= 0 || cs || blocked() || zip.on || heli.on || !n || dist(px, pz, n.x, n.z) > 9) hideShaka(); }
  shakaFx.me = Math.max(0, shakaFx.me - dt);
}
function shakaDraw(tt) {
  var a = shakaFx.sprMe, b = shakaFx.sprNpc, n = npcs[shakaFx.who];
  a.visible = shakaFx.me > 0 && !cs;
  if (a.visible) { var R = rightOf(heading); a.position.set(px + R.x * 0.7, groundY(px, pz) + hOff + 3.4 + Math.sin(tt * 8) * 0.06, pz + R.z * 0.7); }
  b.visible = !!(n && n.shakaT > 0 && n.shakaT < 1.8 && !cs);
  if (b.visible) { var R2 = rightOf(n.face); b.position.set(n.x + R2.x * 0.7, groundY(n.x, n.z) + 3.4 + Math.sin(tt * 8 + 1) * 0.06, n.z + R2.z * 0.7); }
}
$('shaka-b').addEventListener('click', giveShaka);
$('shaka-x').addEventListener('click', hideShaka);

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
function lamp(x, z) {
  if (!lampTex) { lampTex = glowTex(255, 214, 140); lampPole = mat(0x2b2b30); } var tex = lampTex, pole = lampPole;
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
             ai: { v: 70, hint: 0, day: -1, picked: [], lowDay: -1, eaten: 0, niu: 0, fruit: {} }, v30: { h: {}, n: {}, learned: {}, cr: null, rb: 0, rbDbl: 0 }, duke: { met: false, mode: 'wait', shoo: {}, away: {}, pen: 0, caught: 0, fed: 0, hinted: false }, v31: { art: [], gsb: 0 }, kona: { visited: false, told: false, best: {}, cleared: {}, plays: {}, medals: {}, fishDay: -1, fishKept: 0 }, mf: { wins: 0, losses: 0, best: 0, lvl: 2, first: {} }, v36: { missions: {}, film: true, glow: true }, v35: { rings: {}, beats: true }, v34: { welcomed: false, seeAg: false, agMet: false, stamps: [], been: {}, warned: {}, photo: null, tip: 0, hi: 0, visits: 0 },   // v3.1, v3.2, v3.4   // v3.0 ʻAi and the homestead operations
             svc: { seen: false, op: false, veh: false, ves: false, moaReg: false, wallet: false, exDay: -1, exN: 0, days: {} },   // v2.8 KHPA Office services _t: 0,
             lore: { found: {}, uncovered: {}, hints: 0 }, voices: true, fb: { secs: 0, next: 1800, done: false, never: false, asked: 0 },   // v2.2 quick feedback   // v2.2 story stones; read-aloud voices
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
    ['wardrobe', 'mason', 'hula', 'surf', 'rooster', 'lei', 'coop', 'zip', 'heli', 'obs', 'erupt', 'kauhale', 'village', 'coqui', 'crew', 'lore', 'fb', 'kins', 'ch4', 'v25', 'moa', 'reef', 'biz', 'v26', 'svc', 'v29', 'ai', 'v30', 'duke', 'v31', 'kona', 'mf', 'v34', 'v35', 'v36'].forEach(function (k) { if (s0[k] && typeof s0[k] === 'object') Object.keys(save[k]).forEach(function (f) { if (s0[k][f] !== undefined) save[k][f] = s0[k][f]; }); });
    if (!Array.isArray(save.wardrobe.owned) || save.wardrobe.owned.indexOf('classic') < 0) save.wardrobe.owned = ['classic'].concat(Array.isArray(save.wardrobe.owned) ? save.wardrobe.owned : []);
    if (!Array.isArray(save.mason.felled)) save.mason.felled = [];
    if (s0.area === 'volcano') save.area = 'volcano';
    if (s0.area === 'kalae') save.area = 'kalae';   // v2.3
    if (s0.area === 'kona') save.area = 'kona';   // v3.1
    if (s0.area === 'office') save.area = 'office';   // v3.4: inside the KHPA Office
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
    if (typeof s0.voices === 'boolean') save.voices = s0.voices;   // v2.2   // v2.0: the kupuna's two silver coins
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
if (save.area === 'hilo') teleport(PLACES.hiloArrive); else if (save.area === 'honokaa') teleport(PLACES.honArrive); else if (save.area === 'volcano') teleport(PLACES.volArrive); else if (save.area === 'kalae') teleport(PLACES.kalArrive); else if (save.area === 'kona') teleport((PLACES.rail_kona && PLACES.rail_kona.door) || PLACES.konaArrive); else if (save.area === 'office') teleport(PLACES.offLobby); else placePlayer();

/* ============================== HUD ============================== */
var QUESTS = [
  { id: 'q1', pillar: 'Mālama ʻĀina', text: function () { return 'Pull 5 albizia saplings (' + Math.min(5, save.removed.length) + '/5) and plant 3 seedlings (' + Math.min(3, save.planted.length) + '/3)'; }, done: function () { return save.removed.length >= 5 && save.planted.length >= 3; } },
  { id: 'q2', pillar: 'ʻOhana', text: function () { return 'Play at the Kula Mele in the Emporium (60%+ in Pāʻani Mele or 4 rounds of Hoʻopili)'; }, done: function () { return save.meleDone; } },
  { id: 'q3', pillar: 'Kuleana', text: function () { return 'Uncover 3 story stones in Puna, Hilo or Honokaʻa (' + Math.min(3, save.read.length) + '/3)'; }, done: function () { return save.read.length >= 3; } }
];
// v2.7 message log: every note, Rooster line, story line and new objective is kept (newest 80) so it can be read again from
// the Messages button (L). Toasts stay up for a time that fits their length, and stop while the game is paused.
var msgLog = [], msgUnread = 0, sceneMap = {}, sceneKeys = [], sceneSeq = 0, gamePaused = false;
function logMsg(kind, who, text, scene) {
  if (!text) return; text = String(text); var last = msgLog[msgLog.length - 1];
  if (last && last.text === text && last.who === (who || '')) return;
  var ck = document.getElementById('clock'); msgLog.push({ kind: kind, who: who || '', text: text, scene: scene || null, at: ck ? ck.textContent : '' });
  if (msgLog.length > 80) msgLog.shift();
  msgUnread++; msgBadge();
}
function msgBadge() { var b = document.getElementById('log-n'); if (!b) return; b.hidden = !msgUnread; b.textContent = msgUnread > 9 ? '9+' : String(msgUnread); }
function toast(t, noLog) {
  if (!noLog) logMsg('note', '', t);
  var d = document.createElement('div'), box = $('toasts'), life = Math.min(10, Math.max(4.5, 2.6 + String(t).length * 0.06));
  d.className = 'toast'; d.textContent = t; d.style.animationDuration = life.toFixed(1) + 's'; box.appendChild(d);
  while (box.children.length > 4) box.removeChild(box.firstChild);
  d.addEventListener('animationend', function () { d.remove(); });
  var left = life + 1; (function chk() { setTimeout(function () { if (!d.parentNode) return; if (gamePaused || document.hidden) { chk(); return; } left -= 1; if (left <= 0) d.remove(); else chk(); }, 1000); })();   // backup if the animation never ends
}
function indicators() {
  var nat = 0; plots.forEach(function (p) { if (p.planted) nat += p.growth; }); nat = nat / plots.length * 100;
  var all = invasives.concat(youngTrees || []), inv = all.filter(function (o) { return o.alive; }).length / all.length * 100;   // v2.0: young albizia count too
  return { nat: nat, inv: inv, soil: clamp(0.5 * nat + 0.5 * (100 - inv), 0, 100), trust: clamp(save.trust, 0, 100) };
}
function objective() {
  if (!STORY) return null;
  var o = STORY.objectives[Math.min(save.story.step, STORY.objectives.length - 1)];
  if (save.erupt && (save.erupt.run === 'active' || save.erupt.run === 'missed')) {   // v1.9: the eruption run takes over, highlighted
    var A0 = areaAt(px).id, tg = A0 === 'volcano' ? 'volOverlook' : A0 === 'hilo' ? 'hiloBus11' : A0 === 'honokaa' ? 'honBus' : 'hiloRoad';
    return { id: 'eruptRun', ch: 'Eruption run', toast: 'Eruption run', urgent: true, target: tg,
             text: save.erupt.run === 'active' ? (A0 === 'volcano' ? 'Run to the overlook before the fountains stop · ' : 'Take the Highway 11 bus up to the overlook before the fountains stop · ') + runClock()
                                                : 'Missed it. The next episode starts in ' + Math.max(0, Math.ceil(eRun.wait)) + ' s: get close to the Highway 11 bus' };
  }
  var c4o = ch4Objective(o); if (c4o) return c4o;   // v2.3 Chapter 4
  if (o && o.id === 'ch3homes') {   // v1.7 Chapter 3
    if (save.kauhale.done) return { id: 'ch3talk', ch: o.ch, toast: o.toast, text: "Talk to Aunty Clarke about the families' plans for the land", target: 'noe' };
    return { id: 'ch3homes', ch: o.ch, toast: o.toast, text: !save.kauhale.met ? 'Meet Aunty Clarke at the kauhale lot on the inland edge of Hilo' : 'Build the kauhale homes in Hilo with Aunty Clarke (' + save.kauhale.built + '/' + KH.homes + ')', target: save.kauhale.met ? 'kauhale' : 'noe' };
  }
  if (o && o.id === 'ch3harvest') return Object.assign({}, o, { text: o.text.replace('{harv}', Math.min(save.village.harvests, VC.harvestsNeeded)) });
  if (o && o.id === 'ch3grow') return Object.assign({}, o, { text: o.text.replace('{proj}', Object.keys(save.village.built).length).replace('{projN}', VC.projects.length) });
  if (o && o.id === 'kaimu' && save.story.kupunaAsk) {   // v1.7: the palms and the pile come before the kupuna's story
    if (save.crb.bagged) return { id: 'kaimuBack', text: 'Tell the kupuna the green waste pile is gone', target: 'kupuna' };
    return crbWon() ? { id: 'kaimuPile', text: 'Bag the green waste pile at Kaimū so the beetles cannot breed', target: 'crbPile' }
                    : { id: 'kaimuPalm', text: 'Defend the Kaimū palms at Palm Guard (any level)', target: 'palmGuard' };
  }
  if (o && o.id === 'overlook' && !save.lei.got) {   // come to Kīlauea with a hoʻokupu: the studio, then the ceremony
    var need = (HULA && HULA.lumber) || 24;
    return save.hula.built ? { id: 'overlookCeremony', ch: o.ch, toast: o.toast, text: o.ceremony || o.text, target: 'mariell' }
                           : save.hula.met && save.lumber < need && !masonReady() ? { id: 'overlookTrust', ch: o.ch, toast: o.toast, text: 'Bring a hoʻokupu: Master Mason will mill lumber for the hula studio once you have full community support (trust ' + Math.round(save.trust) + '/' + trustNeed() + ')', target: 'emporium' }
                           : { id: 'overlookBuild', ch: o.ch, toast: o.toast, text: (o.build || o.text).replace('{lumber}', Math.min(save.lumber, need)), target: save.hula.met ? 'hulaLot' : 'mariell' };
  }
  return o;
}
function targetPos() {
  var o = objective(); var stp = $('story'); if (stp) stp.classList.toggle('urgent', !!(o && o.urgent));   // v1.9 if (!o || !o.target) return null;
  if (o.target === 'albizia') {   // the nearest sapling still standing
    var best = null, bd = 1e9; invasives.forEach(function (q) { if (q.alive && dist(px, pz, q.x, q.z) < bd) { bd = dist(px, pz, q.x, q.z); best = q; } });
    return best ? { x: best.x, z: best.z } : null;
  }
  var c4t = ch4Target(o.target); if (c4t) return c4t;   // v2.3
  if (npcs[o.target]) return { x: npcs[o.target].x, z: npcs[o.target].z };
  var p = PLACES[o.target]; return p ? { x: p.door ? p.door.x : p.x, z: p.door ? p.door.z : p.z } : null;
}
// v1.9: the contextual action button (touch). One big button: its word says what holding it will do right now.
var ACT_VERB = { invasive: 'Pull', plot: 'Plant', nursery: 'Collect', talk: 'Talk', swat: 'Swat', marker: 'Listen', lore: 'Brush', hog: 'Shoo', hogTrap: 'Trap', frog: 'Catch', hulaGroup: 'Dance',
  hulaClass: 'Watch', hulaBuild: 'Build', road: 'Ride', bus: 'Ride', bus19: 'Ride', bus11: 'Ride', busHilo: 'Ride', volBus: 'Ride', zip: 'Zip', zipBack: 'Return', heli: 'Fly',
  shop: 'Shop', store: 'Shop', studio: 'Shop', mill: 'Mill', reading: 'Enter', office: 'Enter', obs: 'Enter', overlook: 'Look', pile: 'Bag it', stones: 'Gather', palmGuard: 'Guard', coop: 'Play',
  coquiPatrol: 'Play', kula: 'Play', surf: 'Surf', bigAlbizia: 'Call', farmPlant: 'Plant', harvest: 'Harvest', ledger: 'Ledger', kauhaleBuild: 'Build', hookupu: 'Offer', honu: 'Watch', young: 'Chop', find: 'Look', busKalae: 'Ride', kalBus: 'Ride', kiPlant: 'Plant', digest: 'Empty', kalPoint: 'Look', niu30: 'Pick', mala30: 'Tend', aq30: 'Tend', khKi: 'Read', archArt: 'Look', gsb: 'Look', konaFun: 'Play', offDesk: 'Counter', offBooth: 'Photo', offPortal: 'Look', offExit: 'Exit', bioDig: 'Empty', bioMulch: 'Bag it', bioTank: 'Fill' };
var actShown = '';
function setActButton(t) {
  var b = $('t-act'); if (!b) return;
  var verb = t ? (ACT_VERB[t.type] || 'Act') : 'Act', key = verb + (t ? (t.locked ? ':L' : ':1') : ':0');
  if (key === actShown) return; actShown = key;
  b.textContent = verb; b.classList.toggle('idle', !t); b.classList.toggle('locked', !!(t && t.locked));
  b.setAttribute('aria-label', t ? (t.locked ? verb + ' (not available yet)' : verb + ': hold to ' + verb.toLowerCase()) : 'Act: nothing nearby');
}
function refreshHUD() {
  $('coins').textContent = save.coins + ' KC' + (save.silver ? ' · ' + save.silver + ' silver' : '');   // v2.5: silver coins $('clock').textContent = (isNight() ? '☾ ' : '☀ ') + clockText(save.tod) + (isNight() ? ' · night' : ''); $('carry').textContent = 'Seedlings carried: ' + carry + ' / ' + carryMax(); $('carry').hidden = !carry && areaAt(px) !== AREAS.puna;
  var ix = indicators();
  $('b-nat').style.width = ix.nat + '%'; $('b-inv').style.width = ix.inv + '%'; $('b-soil').style.width = ix.soil + '%'; $('b-trust').style.width = ix.trust + '%';
  $('qlist').innerHTML = QUESTS.map(function (q) { return '<li class="' + (q.done() ? 'done' : '') + '"><b>' + q.pillar + ':</b> ' + q.text() + (q.done() ? ' (done)' : '') + '</li>'; }).join('');
  var ml = $('mlist'); if (ml) {   // v1.9: the HUD shows the next three open missions; the Bag lists them all
    ml.innerHTML = ''; var all = missions(), open = all.filter(function (m) { return !m.done; });
    open.slice(0, 3).forEach(function (m) { var li = document.createElement('li'); li.textContent = m.text; ml.appendChild(li); });
    if (all.length > 3) { var mo = document.createElement('li'); mo.className = 'more'; mo.textContent = (open.length > 3 ? '+' + (open.length - 3) + ' more · ' : '') + 'all ' + all.length + ' in the Bag'; ml.appendChild(mo); }
  }
  var ix2 = indicators(), sm = $('stew-sum'); if (sm) sm.textContent = 'Native ' + Math.round(ix2.nat) + '% · trust ' + Math.round(save.trust) + ((save.stewTier | 0) ? ' · ' + SW.tiers[save.stewTier - 1].name : '');
  renderBuffs(); renderMana(); renderAi();   // v3.0
  if (!save.trustFull && save.trust >= trustNeed()) { save.trustFull = true; persist(); toast('Full community support! Community trust ' + trustNeed()); if (save.mason.met && RT.trustFull) roosterSay(RT.trustFull); }   // v1.7
  var o = objective();
  if (o) {
    $('story').hidden = false; $('st-ch').textContent = o.ch || STORY.chapter;
    $('st-obj').textContent = o.text.replace('{rr}', Math.min(2, save.rr.length)).replace('{alb}', invasives.length - saplingsLeft()).replace('{surf}', STORY.surf ? STORY.surf.sets.filter(function (q) { return save.surf.cleared[q.id]; }).length : 0);
    var t = targetPos(), dd = t && areaAt(t.x) === areaAt(px) ? Math.round(dist(px, pz, t.x, t.z)) : -1;
    $('st-dist').textContent = dd < 0 ? '' : dd < 10 ? "You're here" : dd + ' m · follow the gold beam';
  } else $('story').hidden = true;
}
// Side missions shown under the Kuleana tasks
function missions() {
  if (!STUDIO) return [];
  var pa = bigAlbizia.filter(function (t) { return t.area === 'puna'; }), felled = pa.filter(function (t) { return t.felled; }).length, out = [];
  out.push({ text: save.mason.met ? 'Master Mason: take down the big albizia in Puna (' + felled + '/' + pa.length + ') · lumber ' + save.lumber : 'Meet Master Mason at the mill on Highway 130', done: felled === pa.length && pa.length > 0 });
  if ((save.stewTier | 0) >= 2) out.push({ text: 'Native plant finds in Puna: ' + Object.keys(save.finds).length + '/' + findSpots.length, done: Object.keys(save.finds).length >= findSpots.length });   // v2.0
  var yl = youngTrees.filter(function (o) { return o.alive; }).length; if (youngTrees.length) out.push({ text: yl ? 'Young albizia (koʻi + ʻōʻō): ' + (youngTrees.length - yl) + '/' + youngTrees.length + ' cleared' : 'Young albizia: all ' + youngTrees.length + ' cleared', done: !yl });
  if (save.erupt && save.erupt.on) out.push({ text: save.erupt.run === 'done' ? 'Eruption run: made it to the overlook in time (done)' : 'Eruption run: reach the Kīlauea overlook before the fountains stop', done: save.erupt.run === 'done' });
  if (save.story.step >= 11) out.push({ text: (save.story.ch3Done ? 'Ke Kauhale village: complete' : 'Ke Kauhale village: projects ' + Object.keys(save.village.built).length + '/' + VC.projects.length) + ' · fund ' + kc2(save.village.fund) + ' · South Point harbor ' + kc2(save.village.kingdom), done: !!save.story.ch3Done });
  if (save.story.hilo || save.kauhale.met) {   // v1.7: Hilo kauhale
    var ha = bigAlbizia.filter(function (t) { return t.area === 'hilo'; }), hf = ha.filter(function (t) { return t.felled; }).length;
    out.push({ text: save.kauhale.done ? 'Hilo kauhale: ' + KH.homes + ' homes built for houseless neighbors (done)' : save.kauhale.met ? 'Hilo kauhale: build homes from albizia lumber (' + save.kauhale.built + '/' + KH.homes + ') · Hilo albizia down ' + hf + '/' + ha.length : 'Meet Aunty Clarke at the kauhale lot on the inland edge of Hilo', done: !!save.kauhale.done });
  }
  out.push({ text: save.hula.built ? "Mariell and Mahi's hula studio is open (done)" : save.hula.met ? "Build Mariell and Mahi's hula studio (lumber " + Math.min(save.lumber, HULA.lumber) + '/' + HULA.lumber + ')' : 'Meet Mariell and Mahi at the beach lot on the Puna coast', done: !!save.hula.built });
  if (save.hula.built) out.push({ text: save.lei.offered ? 'Hoʻokupu offered at Kīlauea (done)' : save.lei.got ? 'Offer the hoʻokupu at Kīlauea with Mariell and Mahi' : "Join the hula ceremony at Mariell and Mahi's studio", done: !!save.lei.offered });
  if (STORY.chickenRun) {
    var CD = STORY.chickenRun.days, nc = CD.filter(function (d) { return save.coop.cleared[d.id]; }).length, rb = ' · rainbow eggs ' + save.coop.rainbow;
    out.push({ text: save.coop.cleared.final ? 'Dramalani Chicken Run: Mamacita\'s run is safe (done)' + rb : save.coop.gift ? 'Dramalani Chicken Run, Honokaʻa: help Mamacita (' + nc + '/' + CD.length + ' days)' + rb : 'Meet Mamacita at the Dramalani Chicken Run in Honokaʻa', done: !!save.coop.cleared.final });
  }
  if (save.story.volcano) { var no = OBS.islands.filter(function (q) { return save.obs.islands[q.id]; }).length; out.push({ text: save.obs.allPaid ? 'Pae ʻĀina Observatory: every island explored (done)' : save.obs.visited ? 'Pae ʻĀina Observatory: explore every island on the map (' + no + '/' + OBS.islands.length + ')' : "Visit the Pae ʻĀina Observatory on Kīlauea's west rim", done: !!save.obs.allPaid }); }
  if (save.story.volcano) out.push({ text: save.heli.palaceSeen ? 'Ko Hawaiʻi Pae ʻĀina helicopter: Kīlauea on Hard and the ʻIolani Palace flight (done)' : save.heli.palace ? 'Ko Hawaiʻi Pae ʻĀina helicopter: take the bonus flight over ʻIolani Palace' : 'Ko Hawaiʻi Pae ʻĀina helicopter at Kīlauea: beat the flight on Hard to unlock the ʻIolani Palace flight' + (Object.keys(save.heli.cleared).length ? ' (cleared: ' + Object.keys(save.heli.cleared).map(function (k) { return HELI.difficulty[k] ? HELI.difficulty[k].name : k; }).join(', ') + ')' : ''), done: !!save.heli.palaceSeen });
  out.push({ text: save.zip.best >= 3 ? "Zippin' Up, Honokaʻa: 3-star waterfall selfie (done)" : save.zip.met ? "Zippin' Up, Honokaʻa: take a 3-star waterfall selfie" + (save.zip.rides ? ' (best ' + starText(save.zip.best) + ')' : '') : "Meet Connor at Zippin' Up, west of Māmane St in Honokaʻa", done: save.zip.best >= 3 });
  if (hulaGroups && hulaGroups.length) { var nd = hulaGroups.filter(function (o) { return save.dances[o.id]; }).length; out.push({ text: save.danceAll ? 'Hula around the island: danced with every group (done)' : 'Hula around the island: dance with every hula group (' + nd + '/' + hulaGroups.length + ')', done: !!save.danceAll }); }
  ch4Missions(out);   // v2.3
  v25Missions(out);   // v2.5
  v26Missions(out);   // v2.6
  v28Missions(out);   // v2.8
  v29Missions(out);   // v2.9
  v30Missions(out);   // v3.0
  out.push({ text: 'Savy Studio, Puna St: ' + (save.wardrobe.owned.length - 1) + ' of ' + Math.max(0, STUDIO.outfits.length - 1) + ' outfits', done: save.wardrobe.owned.length >= STUDIO.outfits.length });
  return out;
}
var pendingDone = false;
function checkQuests() {
  var all = true;
  QUESTS.forEach(function (q) {
    if (q.done() && !save.q[q.id]) { save.q[q.id] = true; save.coins += 25; toast(q.pillar + ' complete! +25 KC'); }
    if (!q.done()) all = false;
  });
  persist(); refreshHUD();
  if (all && !save.finished) { save.finished = true; persist(); pendingDone = true; }
  storyTick();
}
// Chapter 2 moves forward on its own when its conditions are met
function storyTick() {
  if (!STORY || cs) return;
  ch4StoryTick();   // v2.3
  var st = save.story.step;
  if (st === 6 && !sharksPresent()) setStep(7);
  else if (st === 7 && save.surf.cleared.boss) setStep(8);
  else if (st === 8 && areaAt(px) === AREAS.volcano) setStep(9);
}

/* ============================== OVERLAYS ============================== */
var openSet = { title: 1 };
function openOverlay(id) { openSet[id] = 1; if (document.exitPointerLock) document.exitPointerLock(); $(id).style.display = 'flex'; keys = {}; jumpHeld = false; }
function closeOverlay(id) { delete openSet[id]; $(id).style.display = 'none'; }
function kulaOpen() { return !!(window.KulaMele && window.KulaMele.isOpen()); }
function surfOpen() { return !!(window.HonoliiSurf && window.HonoliiSurf.isOpen()); }
function coopOpen() { return !!(window.ChickenRun && window.ChickenRun.isOpen()); }
function coquiOpen() { return !!(window.CoquiPatrol && window.CoquiPatrol.isOpen()); }
function blocked() { return Object.keys(openSet).length > 0 || kulaOpen() || surfOpen() || coopOpen() || coquiOpen() || kinsOpen() || v25Open() || !!(typeof RAIL !== 'undefined' && RAIL && RAIL.on); }   // v2.9: nothing pops up mid-ride
function kinsOpen() { return !!(window.KinsLei && window.KinsLei.isOpen()); }
$('m-close').addEventListener('click', function () { closeOverlay('modal'); });
$('d-close').addEventListener('click', function () { closeOverlay('done'); });
$('note-close').addEventListener('click', function () { closeOverlay('note'); });
$('crb-close').addEventListener('click', function () { closeOverlay('crb'); });
$('menu-close').addEventListener('click', function () { closeOverlay('menu'); menuKind = null; });
canvas.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && !blocked() && !cs && canvas.requestPointerLock) canvas.requestPointerLock(); });

/* ============================== DOCUMENTS (markers + reading room) ============================== */
function renderDoc(el, L, hid) {
  el.innerHTML = '';
  function add(tag, cls, text, id) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (id) e.id = id; el.appendChild(e); return e; }
  var verify = L.status && L.status.indexOf('imported-needs-verification') >= 0;
  add('p', 'layer', L.layer + (verify ? ' · source being verified' : ''));
  add('h2', null, L.heading, hid);
  add('p', 'meta', L.DateOrDateRange + ' · ' + L.AuthorOrIssuingBody);
  L.excerpt.forEach(function (e) {
    var q = document.createElement('blockquote'); q.lang = e.lang;
    var sm = document.createElement('small'); sm.textContent = e.label; q.appendChild(sm); q.appendChild(document.createTextNode(e.text)); el.appendChild(q);
  });
  add('p', 'meta', 'Quoted from ' + L.excerpt_source + '.');
  if (L.context) add('p', 'ctx', L.context);
  add('p', 'meta small', L.DocumentID + ' · ' + L.Title + ' · ' + L.DocumentType + ' · Confidence: ' + L.SourceConfidence);
  // On KHPA.io open the file from the same site; elsewhere use the canonical khpa.io address.
  return /(^|\.)khpa\.io$/i.test(location.hostname) ? '/' + encodeURI(L.path) : L.OriginalSourceURL;
}
function showMarker(m) {   // a history marker: place, kind, text, optional quote, sources
  var D = m.def, el = $('m-body'); el.innerHTML = '';
  function add(tag, cls, text, id) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (id) e.id = id; el.appendChild(e); return e; }
  add('p', 'layer', 'Place history · ' + AREAS[D.area].name + ' · ' + D.kind);
  add('h2', null, D.title, 'm-h');
  add('p', 'meta', D.date + ' · ' + D.place);
  D.paras.forEach(function (t) { add('p', null, t); });
  if (D.quote) {
    var q = document.createElement('blockquote'), sm = document.createElement('small'); sm.textContent = D.quote.label; q.appendChild(sm);
    D.quote.lines.forEach(function (l, i) { if (i) q.appendChild(document.createElement('br')); q.appendChild(document.createTextNode(l)); });
    el.appendChild(q);
  }
  if (D.note) add('p', 'ctx', D.note);
  var src = add('p', 'meta small', 'Sources: ');
  (D.sources || []).forEach(function (sr, i) { if (i) src.appendChild(document.createTextNode(' · ')); var a = document.createElement('a'); a.href = sr.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = sr.label; src.appendChild(a); });
  add('p', 'meta small', 'Place history from the sources listed. The Kingdom\'s founding documents are in the KHPA Reading Room in Puna.');
  var mo = $('m-open'); if (D.sources && D.sources[0]) { mo.href = D.sources[0].url; mo.textContent = 'Read the main source'; mo.hidden = false; } else mo.hidden = true;
}
function renderReadingList() {
  var box0 = $('rr-items'); box0.innerHTML = '';
  READING_ROOM.forEach(function (L, i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'rr-item';
    var left = document.createElement('span'), t = document.createElement('b'), sm = document.createElement('small');
    t.textContent = L.heading; sm.textContent = L.layer + ' · ' + String(L.DateOrDateRange).split(' (')[0]; left.appendChild(t); left.appendChild(sm);
    var chk = document.createElement('span'); chk.className = 'chk'; chk.textContent = save.rr.indexOf(L.DocumentID) >= 0 ? 'Read ✓' : 'Read';
    b.appendChild(left); b.appendChild(chk); b.addEventListener('click', function () { openDocStory(i); });   // v2.2: as story cards
    box0.appendChild(b);
  });
  $('rr-count').textContent = 'Read ' + Math.min(save.rr.length, READING_ROOM.length) + ' of ' + READING_ROOM.length + (save.story.step === 0 ? '. Read any two to continue the story.' : '.');
}
function openReading() { renderReadingList(); $('rr-list').hidden = false; $('rr-detail').hidden = true; openOverlay('reading'); setTimeout(function () { var f = document.querySelector('.rr-item'); if (f) f.focus(); }, 30); }
function openReadingDoc(i) {
  var L = READING_ROOM[i];
  $('rr-open').href = renderDoc($('rr-body'), L, 'rr-doc-h');
  $('rr-list').hidden = true; $('rr-detail').hidden = false; $('reading').scrollTop = 0;
  if (save.rr.indexOf(L.DocumentID) < 0) { save.rr.push(L.DocumentID); save.coins += 3; toast('+3 KC'); persist(); refreshHUD(); }
}
function closeReading() {
  closeOverlay('reading');
  if (STORY && save.story.step === 0 && save.rr.length >= 2 && npcs.archivist) talkScene('archivist', 'afterReading', function () { setStep(1); });
}
$('rr-back').addEventListener('click', function () { renderReadingList(); $('rr-detail').hidden = true; $('rr-list').hidden = false; });
$('rr-close').addEventListener('click', closeReading);

/* ============================== KULA MELE BRIDGE ============================== */
function kulaResult(game, r) {
  var msg = '';
  if (game === 'learn') {   // Aʻo Ipu: the ipu lesson, rewarded once
    if (save.ipuLearned) return 'Mahalo for practicing.';
    save.ipuLearned = true; save.coins += 10; save.trust = clamp(save.trust + 3, 0, 100); persist(); refreshHUD(); return '+10 KC, community trust +3.';
  } else if (game === 'paani') {
    var gain = Math.round(r.acc * 20); save.trust = clamp(save.trust + gain, 0, 100); save.coins += r.hits * 2;
    if (r.acc >= 0.6) save.meleDone = true;
    msg = '+' + r.hits * 2 + ' KC, community trust +' + gain + (r.acc >= 0.6 ? '. Mahalo for sharing.' : '. 60% or better completes the ʻOhana task.');
  } else if (game === 'hoopili') {
    var kc = r.rounds * 4, g = Math.min(20, r.rounds * 3); save.coins += kc; save.trust = clamp(save.trust + g, 0, 100);
    if (r.rounds >= 4) save.meleDone = true;
    msg = '+' + kc + ' KC, community trust +' + g + (r.rounds >= 4 ? '. Mahalo for sharing.' : '. 4 rounds completes the ʻOhana task.');
  }
  persist(); refreshHUD(); checkQuests();
  return msg;
}
function openKula() {
  if (!window.KulaMele) { toast('The Kula Mele is closed (games not loaded)'); return; }
  if (document.exitPointerLock) document.exitPointerLock();
  keys = {}; window.KulaMele.open({ onResult: kulaResult, onClose: function () { refreshHUD(); } });
}
function enterKula() {
  if (STORY && !save.kumuMet && npcs.kumu) talkScene('kumu', 'kumu', function () { save.kumuMet = true; persist(); openKula(); });
  else openKula();
}

/* ============================== SHOPS, BAG AND POWER-UPS ============================== */
// Menus come from story.js (KaRas Freshly Baked, Golden Shot Bar). Effects are game power-ups only.
var SHOPS = (STORY && STORY.shops) || {}, buffs = {}, shopId = null;
var EFFECT_TEXT = { speed: 'Run 50% faster', jump: 'Jump higher', gather: 'Pull albizia, collect and plant twice as fast', golden: 'Run faster and jump higher', trust: 'Community trust', food: 'ʻAi' };
var BUFF_NAME = { speed: 'Speed', jump: 'Jump', gather: 'Quick hands', golden: 'Golden' };
function effectText(e) { return e.type === 'trust' || e.type === 'food' ? EFFECT_TEXT[e.type] + ' +' + e.amount : EFFECT_TEXT[e.type] + ' for ' + e.secs + ' s'; }
function foodText(it) { return it && it.food && it.effect && it.effect.type !== 'food' ? ' · ʻAi +' + it.food : ''; }   // v3.0
function findItem(id) { for (var k in SHOPS) for (var i = 0; i < SHOPS[k].items.length; i++) if (SHOPS[k].items[i].id === id) return SHOPS[k].items[i]; return typeof V30 !== 'undefined' && V30 ? foodItem(id) : null; }   // v3.0: the niu
function speedMult() { return (mow && mow.on ? (motorMower() ? 1 : 0.6) : 1) * (buffs.speed > 0 ? 1.5 : 1) * (buffs.golden > 0 ? 1.3 : 1) * (perk('speed') || 1) * labMult('walk'); }
function jumpMult() { return (buffs.jump > 0 ? 1.55 : 1) * (buffs.golden > 0 ? 1.35 : 1) * (perk('jump') || 1) * labMult('jump'); }
function labMult(id) { return window.KeikiCrewLab ? window.KeikiCrewLab.mult(id) : 1; }   // v2.1 Crew Lab
function gatherMult() { return (buffs.gather > 0 ? 2 : 1) * (perk('gather') || 1) * (hasTool('gloves') ? 1.25 : 1); }
function useItem(id) {
  var it = findItem(id); if (!it || !(save.bag[id] > 0)) return;
  save.bag[id]--; if (!save.bag[id]) delete save.bag[id];
  var e = it.effect, fd = foodOf(it);
  if (e.type === 'trust') { save.trust = clamp(save.trust + e.amount, 0, 100); }
  else if (e.type !== 'food') buffs[e.type] = Math.max(buffs[e.type] || 0, e.secs);
  if (fd) { aiAdd(fd); save.ai.eaten++; }   // v3.0: food fills ʻAi
  toast(it.name + ': ' + effectText(e) + foodText(it)); persist(); refreshHUD(); renderShop(); renderBag();
}
function buyItem(id) {
  var it = findItem(id); if (!it) return;
  if (save.coins < it.price) { toast('Not enough Kanaka Coin'); return; }
  save.coins -= it.price; save.bag[id] = (save.bag[id] || 0) + 1;
  toast(it.name + ' added to your Bag'); persist(); refreshHUD(); renderShop();
  var again = document.querySelector('[data-buy="' + id + '"]'); if (again && !again.disabled) again.focus();   // keep keyboard focus on the same item
}
function itemRow(it, inShop) {
  var row = document.createElement('div'); row.className = 'shop-item';
  var info = document.createElement('div'), nm = document.createElement('b'), d = document.createElement('small'), ef = document.createElement('span');
  nm.textContent = it.name + (inShop ? ' · ' + it.price + ' KC' : ' × ' + save.bag[it.id]); d.textContent = it.desc; ef.className = 'ef'; ef.textContent = effectText(it.effect) + foodText(it);
  info.appendChild(nm); info.appendChild(d); info.appendChild(ef); row.appendChild(info);
  var btns = document.createElement('div'); btns.className = 'shop-btns';
  if (inShop) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn alt'; b.textContent = 'Buy'; b.setAttribute('data-buy', it.id); b.disabled = save.coins < it.price; b.addEventListener('click', function () { buyItem(it.id); }); btns.appendChild(b); }
  if (save.bag[it.id] > 0) { var u = document.createElement('button'); u.type = 'button'; u.className = 'btn'; u.textContent = inShop ? 'Use (' + save.bag[it.id] + ')' : 'Use'; u.addEventListener('click', function () { useItem(it.id); }); btns.appendChild(u); }
  row.appendChild(btns); return row;
}
function renderShop() {
  if (!shopId || !openSet.shop) return;
  var S = SHOPS[shopId], list = $('shop-items'); $('shop-h').textContent = S.name; $('shop-sub').textContent = S.sub || '';
  $('shop-kc').textContent = 'You have ' + save.coins + ' KC'; list.innerHTML = '';
  S.items.forEach(function (it) { list.appendChild(itemRow(it, true)); });
}
function openShop(id) { if (!SHOPS[id]) return; shopId = id; openOverlay('shop'); renderShop(); setTimeout(function () { var b = document.querySelector('#shop-items button:not([disabled])'); if (b) b.focus(); }, 30); }
function renderBag() {
  v25BagRender();   // v2.5 music switch, silver and merch
  if (!openSet.bag) return;
  renderJournal(); renderRoosterStories(); renderCtl(); renderCoop(); $('bag-voices').textContent = 'Voices: ' + (save.voices ? 'On' : 'Off'); $('bag-voices').setAttribute('aria-pressed', save.voices ? 'true' : 'false');   // v2.2
  var list = $('bag-items'); list.innerHTML = ''; var n = 0;
  if (GEAR.binoculars) {   // gear you always carry: the Binoculars
    var B = GEAR.binoculars, row = document.createElement('div'); row.className = 'shop-item';
    var info = document.createElement('div'), nm = document.createElement('b'), d = document.createElement('small'), ef = document.createElement('span');
    nm.textContent = B.name; d.textContent = B.desc; ef.className = 'ef'; ef.textContent = 'Always with you · V'; info.appendChild(nm); info.appendChild(d); info.appendChild(ef); row.appendChild(info);
    var bb = document.createElement('div'); bb.className = 'shop-btns'; var u = document.createElement('button'); u.type = 'button'; u.className = 'btn alt'; u.textContent = 'Use'; u.setAttribute('data-gear', 'binoculars');
    u.addEventListener('click', function () { closeOverlay('bag'); useBinoculars(); }); bb.appendChild(u); row.appendChild(bb); list.appendChild(row);
  }
  (function restRow() {   // v1.7: rest until sunrise or sunset
    var night = isNight(), to = night ? DN.sunrise + 0.25 : DN.sunset + 0.6, row = document.createElement('div'); row.className = 'shop-item';
    var info = document.createElement('div'), nm = document.createElement('b'), d = document.createElement('small'), ef = document.createElement('span');
    nm.textContent = 'Rest'; d.textContent = 'It is ' + clockText(save.tod) + '. ' + (night ? 'Rest until morning: the surf, the zipline, the helicopter and the hula groups are back after sunrise.' : 'Rest until evening: night brings the stars, glowing lava, busier beetles and feral pigs.'); ef.className = 'ef'; ef.textContent = night ? 'Wakes you at ' + clockText(to) : 'Wakes you at ' + clockText(to);
    info.appendChild(nm); info.appendChild(d); info.appendChild(ef); row.appendChild(info);
    var bb = document.createElement('div'); bb.className = 'shop-btns'; var u = document.createElement('button'); u.type = 'button'; u.className = 'btn alt'; u.textContent = night ? 'Rest until morning' : 'Rest until evening'; u.setAttribute('data-rest', night ? 'morning' : 'evening');
    u.addEventListener('click', function () { restUntil(to); }); bb.appendChild(u); row.appendChild(bb); list.appendChild(row);
  })();
  Object.keys(save.bag).forEach(function (id) { var it = findItem(id); if (it && save.bag[id] > 0) { list.appendChild(itemRow(it, false)); n++; } });
  if (!n) { var e = document.createElement('p'); e.className = 'meta'; e.textContent = 'No treats yet. Buy them at KaRas Freshly Baked (Puna) or shots at the Golden Shot Bar (Hilo Bayfront).'; list.appendChild(e); }
  var nl = $('bag-notes'); nl.innerHTML = '';
  Object.keys(NOTES).forEach(function (id) {
    if (!save.notes[id]) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = 'Field note: ' + NOTES[id].title;
    b.addEventListener('click', function () { closeOverlay('bag'); openNote(id); }); nl.appendChild(b);
  });
  nl.hidden = !nl.childNodes.length;
  var w = wearing();
  $('bag-gear').textContent = (save.khpaId ? 'KHPA bus pass · ' : '') + (save.silver ? 'Silver coins: ' + save.silver + ' · ' : '') + 'Wearing: ' + (w ? w.name + (w.perk ? ' (' + w.perk.text + ')' : '') : 'Iziah Classic') + ' · Lumber: ' + save.lumber + (save.surf.board ? ' · Albizia surfboard' : '') + (save.coop.gift ? ' · Rainbow eggs: ' + save.coop.rainbow : '') + (save.kins.ribbon ? ' · Kins Lei ribbon lei' : '') + (save.zip.best ? ' · Waterfall selfie ' + starText(save.zip.best) : '') + (save.lei.got ? ' · Kukui nut lei' + (save.lei.offered ? '' : ' · Lāʻī lei for the hoʻokupu') : '');
  var bm = $('bag-missions'); bm.innerHTML = ''; missions().forEach(function (m) { var li = document.createElement('li'); li.textContent = m.text + (m.done ? ' (done)' : ''); bm.appendChild(li); });
  $('bag-selfie').hidden = !save.zip.photo;
  $('bag-sounds').textContent = 'Sounds: ' + (save.sounds ? 'On' : 'Off'); $('bag-sounds').setAttribute('aria-pressed', save.sounds ? 'true' : 'false');
  $('bag-rooster').textContent = 'Rooster tips: ' + (save.rooster.auto ? 'On' : 'Off'); $('bag-rooster').setAttribute('aria-pressed', save.rooster.auto ? 'true' : 'false');
  var act = Object.keys(buffs).filter(function (k) { return buffs[k] > 0; }).map(function (k) { return BUFF_NAME[k] + ' ' + Math.ceil(buffs[k]) + ' s'; });
  $('bag-active').textContent = act.length ? 'Active: ' + act.join(' · ') : 'No power-ups active.';
}
function openBag() { openOverlay('bag'); renderBag(); }
function renderBuffs() {
  var el = $('buffs'), parts = Object.keys(buffs).filter(function (k) { return buffs[k] > 0; }).map(function (k) { return '<span class="buff">' + BUFF_NAME[k] + ' ' + Math.ceil(buffs[k]) + 's</span>'; });
  if (save.village && save.village.boost > 0) parts.push('<span class="buff">Village golden shots ' + Math.ceil(save.village.boost) + 's</span>');   // v1.8
  el.innerHTML = parts.join(''); el.hidden = !parts.length;
}
$('shop-close').addEventListener('click', closeShop);
function closeShop() {   // leaving the Golden Shot Bar counter: JAH Run signs off
  var was = shopId; closeOverlay('shop'); shopId = null;
  var L = (STORY && STORY.lines.jahrun) || {}, n = npcs.jahrun;
  if (was === 'golden' && L.bye && n && dist(px, pz, n.x, n.z) < 14) say('jahrun', L.bye);
}
$('bag-close').addEventListener('click', function () { closeOverlay('bag'); });

/* ============================== v2.2 LORE: story stones, the story viewer, voices ============================== */
// Each history marker starts as a hidden, mossy story stone. Walk near it to find it; hold Act to brush it clean; the story plays
// as short cards (the sourced marker text, one paragraph at a time), read aloud if Voices are on. Reading Room documents use the
// same viewer. Kūpuna storytellers hint where the hidden stones are. The moʻolelo journal in the Bag keeps every story.
var LORE = (STORY && STORY.lore) || { findRadius: 22, kc: 3, storytellers: {}, lines: {}, voices: {}, hawaiian: [] };
function loreFound(m) { return !!(save.lore.found[m.id] || save.lore.uncovered[m.id]); }
function loreOpen(m) { return !!save.lore.uncovered[m.id]; }
function loreVisual(m) {   // hidden: just the mossy stone. Uncovered: the marker post, its cap and beam rise from it.
  var up = loreOpen(m); m.post.visible = m.cap.visible = m.beam.visible = up; m.moss.visible = !up;
}
function loreTick() {   // find hidden stones you walk near (a few times a second)
  if (cs) return; var A = areaAt(px);
  markers.forEach(function (m) {
    if (m.area !== A.id || loreFound(m) || dist(px, pz, m.x, m.z) > (LORE.findRadius || 22)) return;
    save.lore.found[m.id] = 1; persist(); toast(LORE.lines.found || 'You found a story stone!'); burst(m.x, groundY(m.x, m.z) + 1, m.z, 14);
    if (!said.loreFound && LORE.lines.rooster) { said.loreFound = true; roosterSay(LORE.lines.rooster); }
  });
}
function loreDraw(tt) {
  markers.forEach(function (m) { var show = !loreOpen(m) && dist(px, pz, m.x, m.z) < 45; m.glint.visible = show; if (show) m.glint.material.opacity = (loreFound(m) ? 0.75 : 0.4) + Math.sin(tt * 3 + m.idx) * 0.2; });
}
function uncoverStone(m) { buzz(30);
  save.lore.found[m.id] = 1; save.lore.uncovered[m.id] = 1; roomDid('stone'); burst(m.x, groundY(m.x, m.z) + 0.8, m.z, 26); juice.shake = Math.max(juice.shake || 0, 0.25);
  loreVisual(m); persist(); setTimeout(function () { openMarkerStory(m); }, 350);
}
function loreHint(area, from) {   // a storyteller's hint: the nearest stone still hidden in their area
  var best = null, bd = 1e9;
  markers.forEach(function (m) { if (m.area !== area || loreOpen(m)) return; var d = dist(from.x, from.z, m.x, m.z); if (d < bd) { bd = d; best = m; } });
  if (!best) return LORE.lines.done || '';
  var at0 = best.def.at || {}, place = (at0.place && STORY.places[at0.place]) || best.def.place || 'here';
  var H = LORE.lines.hint || ['Look near {place}.']; save.lore.hints = (save.lore.hints | 0) + 1;
  return H[save.lore.hints % H.length].replace('{place}', place);
}
// The story viewer: a deck of cards
var lore = { cards: [], i: 0, onClose: null };
function openLoreCards(cards, onClose) { lore.cards = cards; lore.i = 0; lore.onClose = onClose || null; openOverlay('lore'); renderLoreCard(); setTimeout(function () { $('lo-next').focus(); }, 30); }
function openMarkerStory(m) {
  var D = m.def, cards = [{ kind: 'title', layer: 'Story stone · ' + AREAS[D.area].name + ' · ' + D.kind, title: D.title, meta: D.date + ' · ' + D.place, say: D.title + '. ' + D.date + '.' }];
  D.paras.forEach(function (t) { cards.push({ kind: 'para', text: t, say: t }); });
  if (D.quote) {   // read the English lines aloud; ʻōlelo Hawaiʻi is shown, not voiced, until a fluent speaker can record it
    var eng = [], seenBlank = false; D.quote.lines.forEach(function (l) { if (!l) { seenBlank = true; return; } if (seenBlank) eng.push(l); });
    cards.push({ kind: 'quote', label: D.quote.label, lines: D.quote.lines, say: eng.join(' ') });
  }
  if (D.note) cards.push({ kind: 'para', text: D.note, say: D.note });
  var first = save.read.indexOf(m.id) < 0;
  if (first) { save.read.push(m.id); save.coins += LORE.kc || 3; persist(); refreshHUD(); }
  cards.push({ kind: 'end', first: first, sources: D.sources || [], kc: LORE.kc || 3, say: first ? 'Story added to your journal.' : '' });
  openLoreCards(cards);
}
function openDocStory(i) {   // a Reading Room document, as cards
  var L = READING_ROOM[i], url = renderDoc(document.createElement('div'), L, null);
  var cards = [{ kind: 'title', layer: L.layer, title: L.heading, meta: L.DateOrDateRange + ' · ' + L.AuthorOrIssuingBody, say: L.heading + '.' }];
  L.excerpt.forEach(function (e) { cards.push({ kind: 'excerpt', label: e.label, text: e.text, lang: e.lang, say: /^en/i.test(e.lang || 'en') ? e.text : '' }); });
  if (L.context) cards.push({ kind: 'para', text: L.context, say: L.context });
  var first = save.rr.indexOf(L.DocumentID) < 0;
  if (first) { save.rr.push(L.DocumentID); save.coins += 3; persist(); refreshHUD(); }
  cards.push({ kind: 'end', first: first, doc: true, url: url, meta: L.DocumentID + ' · ' + L.DocumentType + ' · Confidence: ' + L.SourceConfidence, kc: 3, say: '' });
  closeOverlay('reading'); openLoreCards(cards, function () { openReading(); });
}
function renderLoreCard() {
  var c = lore.cards[lore.i], el = $('lo-card'), n = lore.cards.length; el.innerHTML = '';
  function add(tag, cls, text, id) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (id) e.id = id; el.appendChild(e); return e; }
  if (c.kind === 'title') { add('p', 'lo-layer', c.layer); add('h2', 'lo-title', c.title, 'lo-h'); add('p', 'lo-meta', lore.rooster ? (rStyle() === 'plain' ? 'Plain English' : 'Island style') : c.meta); }
  else if (c.kind === 'para') add('p', 'lo-text', c.text);
  else if (c.kind === 'rpara') { var rp = add('p', 'lo-text lo-rooster', rv(c.line)); c.say = rv(c.line); if (rStyle() === 'island') rp.lang = 'hwc'; }   // v2.4 (hwc: Hawaiʻi Creole English)
  else if (c.kind === 'excerpt') { add('p', 'lo-meta', c.label); var q = add('blockquote', 'lo-quote', c.text); if (c.lang) q.lang = c.lang; }
  else if (c.kind === 'quote') { add('p', 'lo-meta', c.label); var b = add('blockquote', 'lo-quote'); c.lines.forEach(function (l, j) { if (j) b.appendChild(document.createElement('br')); b.appendChild(document.createTextNode(l)); }); }
  else if (c.kind === 'end') {
    add('h2', 'lo-title', c.first ? (c.doc ? 'Document read' : 'Story added to your journal') : (c.doc ? 'Document' : 'From your journal'), 'lo-h');
    if (c.first) add('p', 'lo-kc', '+' + c.kc + ' KC');
    if (c.doc) { add('p', 'lo-meta', c.meta); var a0 = add('a', 'btn alt', 'Open the full document'); a0.href = c.url; a0.target = '_blank'; a0.rel = 'noopener'; }
    else {
      add('p', 'lo-meta', 'Sources');
      var ul = add('ul', 'lo-src'); c.sources.forEach(function (sr) { var li = document.createElement('li'), a = document.createElement('a'); a.href = sr.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = sr.label; li.appendChild(a); ul.appendChild(li); });
      add('p', 'lo-meta', c.rooster ? 'Rooster\'s talk story, from the sources listed. Hear it again any time from your Bag.' : 'Place history from the sources listed. The Kingdom\'s founding documents are in the KHPA Reading Room in Puna.');
    }
  }
  if (!el.querySelector('#lo-h')) { var h = document.createElement('h2'); h.id = 'lo-h'; h.textContent = (lore.cards[0] && lore.cards[0].title) || 'Story'; h.style.cssText = 'position:absolute;left:-9999px'; el.insertBefore(h, el.firstChild); }
  $('lo-count').textContent = (lore.i + 1) + ' of ' + n;
  var dots = $('lo-dots'); dots.innerHTML = ''; for (var k = 0; k < n; k++) { var d = document.createElement('i'); if (k === lore.i) d.className = 'on'; dots.appendChild(d); }
  $('lo-back').disabled = lore.i === 0; $('lo-next').textContent = lore.i === n - 1 ? 'Done' : 'Next';
  $('lo-style').hidden = !lore.rooster; if (lore.rooster) { $('lo-style').textContent = rStyle() === 'plain' ? 'Plain English' : 'Island style'; $('lo-style').setAttribute('aria-label', 'Rooster talks: ' + $('lo-style').textContent + '. Tap to switch.'); }
  $('lo-voice').textContent = 'Voice: ' + (save.voices ? 'On' : 'Off'); $('lo-voice').setAttribute('aria-pressed', save.voices ? 'true' : 'false');
  if (c.say) speakLine(c.say, 'story'); else stopSpeaking();
}
function loreNext() { if (lore.i < lore.cards.length - 1) { lore.i++; renderLoreCard(); } else closeLore(); }
function loreBack() { if (lore.i > 0) { lore.i--; renderLoreCard(); } }
function closeLore() { stopSpeaking(); closeOverlay('lore'); var f = lore.onClose; lore.onClose = null; refreshHUD(); if (f) f(); }
$('lo-next').addEventListener('click', loreNext);
$('lo-back').addEventListener('click', loreBack);
$('lo-close').addEventListener('click', closeLore);
$('lo-voice').addEventListener('click', function () { save.voices = !save.voices; persist(); if (!save.voices) stopSpeaking(); renderLoreCard(); });
// Voices: the device's own text-to-speech, with a helper so Hawaiian words are said the Hawaiian way.
// Placeholders until real recorded voices of kūpuna (with their permission) can replace them.
var HAW = {}; (LORE.hawaiian || []).forEach(function (w) { HAW[w] = 1; });
var spoken = [];   // the last lines handed to the voice (kept for testing)
function hawSay(word) {   // a respelling for the voice only; the screen always shows the real spelling
  var w = word.toLowerCase().replace(/ā/g, 'a').replace(/ē/g, 'e').replace(/ī/g, 'i').replace(/ō/g, 'o').replace(/ū/g, 'u'), out = [], i = 0;
  var V = { a: 'ah', e: 'eh', i: 'ee', o: 'oh', u: 'oo' }, D2 = { ai: 'eye', ae: 'eye', ao: 'ow', au: 'ow', ei: 'ay', eu: 'eh-oo', oi: 'oy', ou: 'oh', iu: 'ew' };
  var C = { eye: { w: 'why', h: 'high', k: 'kye', l: 'lie', m: 'my', n: 'nye', p: 'pie' }, ow: { h: 'how', k: 'cow', l: 'low', m: 'mow', n: 'now', p: 'pow', w: 'wow' } };
  while (i < w.length) {
    var ch = w[i]; if (ch === 'ʻ' || ch === "'") { i++; continue; }
    var con = ''; if (!V[ch]) { con = ch; i++; if (i >= w.length) { out.push(con); break; } }
    var v1 = w[i], v2 = w[i + 1], pair = v2 && D2[v1 + v2] ? v1 + v2 : null, snd;
    if (pair) { snd = D2[pair]; i += 2; } else { snd = V[v1] || v1; i++; }
    out.push(C[snd] && C[snd][con] ? C[snd][con] : con + snd);
  }
  return out.join('-');
}
function voiceText(t) {
  return String(t).replace(/[A-Za-zʻāēīōūĀĒĪŌŪ']+/g, function (w) {
    var plain = w.toLowerCase().replace(/[ʻ']/g, '').replace(/[āēīōū]/g, function (c) { return 'aeiou'['āēīōū'.indexOf(c)]; });
    return (/[ʻāēīōūĀĒĪŌŪ]/.test(w) || HAW[plain]) && /^[aeiouhklmnpwāēīōūʻ']+$/i.test(w) ? hawSay(w) : w;
  }).replace(/·/g, ',');
}
var voicePick = null;
function pickVoice() {
  if (voicePick || !window.speechSynthesis) return voicePick; var vs = speechSynthesis.getVoices().filter(function (v) { return /^en/i.test(v.lang); });
  voicePick = vs.filter(function (v) { return /enhanced|premium|natural|neural/i.test(v.name); })[0] || vs.filter(function (v) { return /en-US/i.test(v.lang); })[0] || vs[0] || null; return voicePick;
}
function speakLine(text, who) {
  if (!save.voices || !text) return; var t = voiceText(text); spoken.push({ who: who || '', text: t }); if (spoken.length > 20) spoken.shift();
  if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
  try {
    speechSynthesis.cancel(); var VO = LORE.voices || {}, P = VO[who] || VO[String(who || '').split(' ')[0]] || VO[''] || {};
    var u = new SpeechSynthesisUtterance(t); u.pitch = P.pitch || 1; u.rate = P.rate || 0.95; u.lang = 'en-US'; var v = pickVoice(); if (v) u.voice = v; speechSynthesis.speak(u);
  } catch (e) {}
}
function stopSpeaking() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} }
function renderJournal() {
  var el = $('bag-lore'); if (!el) return; el.innerHTML = '';
  var open = markers.filter(loreOpen), h = document.createElement('p'); h.className = 'meta';
  var hb = document.createElement('b'); hb.textContent = 'Moʻolelo journal'; h.appendChild(hb); h.appendChild(document.createTextNode(' · ' + open.length + ' of ' + markers.length + ' story stones')); el.appendChild(h);
  if (!open.length) { var e = document.createElement('p'); e.className = 'meta'; e.textContent = LORE.lines.journal || ''; el.appendChild(e); return; }
  var g = document.createElement('div'); g.className = 'lo-journal';
  open.forEach(function (m) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn alt'; b.textContent = m.def.title.split(':')[0]; b.title = m.def.title; b.addEventListener('click', function () { closeOverlay('bag'); openMarkerStory(m); }); g.appendChild(b); });
  el.appendChild(g);
}

/* ============================== v2.1 KEIKI CREW ============================== */
// For the Keiki Design Crew (kids who playtest and help design the game). Three tabs:
//  Save code: copy this game as a code (back it up, or send it with a bug) or load one. Saves hold game progress only.
//  Crew Lab: sliders for the numbers in crew-lab.js; "Use these settings" saves them on this device and restarts the game.
//  Crew report: nickname only, the five huddle questions, sent by a parent by email (or copied). Text that looks like an
//  email address or phone number is refused, so personal details stay out.
var CREW_TO = 'info@rastarooster.com', crewTab = 'card', labPending = {};
var CREW = (STORY && STORY.crew) || { ranks: [{ name: 'Rookie', xp: 0 }], missionXP: 5, reportXP: 10, colors: [], badges: [], codes: {} };
function localDay() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
// XP, ranks and badges
function crewXP() {
  var x = 0; CREW.badges.forEach(function (b) { if (save.crew.badges[b.id]) x += b.xp; });
  return x + missions().filter(function (m) { return m.done; }).length * (CREW.missionXP || 0) + (save.crew.reports | 0) * (CREW.reportXP || 0);
}
function crewRank(xp) { var r = 0; CREW.ranks.forEach(function (R, i) { if (xp >= R.xp) r = i; }); return r; }
var hqPopT = null;
function hqPop(text) { var el = $('hq-pop'); el.textContent = text; el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); clearTimeout(hqPopT); hqPopT = setTimeout(function () { el.hidden = true; }, 3500); }
function crewRankCheck() {
  var r = crewRank(crewXP()); if (r <= (save.crew.rankSeen | 0)) return;
  save.crew.rankSeen = r; persist(); var n = CREW.ranks[r].name;
  setTimeout(function () { toast('Rank up: ' + n + '!'); hqPop('Rank up: ' + n + '!'); if (openSet.crew) renderCard(); }, 900);
}
function crewBadge(id) {
  if (save.crew.badges[id]) return false;
  var b = CREW.badges.filter(function (q) { return q.id === id; })[0]; if (!b) return false;
  save.crew.badges[id] = localDay(); persist(); toast('Badge unlocked: ' + b.name); hqPop('Badge unlocked: ' + b.name + '  +' + b.xp + ' XP');
  if (openSet.crew) renderCard(id); crewRankCheck(); return true;
}
function crewCheck() {   // badges earned by playing (checked a few times a second; each only once)
  if ((save.stewTier | 0) >= 1) crewBadge('forest');
  if (save.coqui && save.coqui.cleared && save.coqui.cleared.n3) crewBadge('nightowl');
  if (save.wardrobe.wearing === 'kanaka-royal') crewBadge('royal');
  if (save.kins && Object.keys(save.kins.stars).some(function (k) { return save.kins.stars[k] >= 3; })) crewBadge('tumbler');
}
function setCrewColor(hex) { save.crew.color = hex; $('crew').style.setProperty('--crew', hex); if (save.wardrobe.wearing === 'crew-tee') applyOutfit(); persist(); renderCard(); }
function renderCard(newId) {
  var C = save.crew, xp = crewXP(), r = crewRank(xp), cur = CREW.ranks[r], nx = CREW.ranks[r + 1];
  $('crew').style.setProperty('--crew', C.color);
  $('hq-name').textContent = C.nick || 'New crew member'; $('hq-rank').textContent = cur.name;
  var pct = nx ? Math.round((xp - cur.xp) / (nx.xp - cur.xp) * 100) : 100;
  $('hq-xpfill').style.width = pct + '%'; $('hq-xpbar').setAttribute('aria-valuenow', pct);
  $('hq-xpt').textContent = xp + ' XP · ' + (nx ? (nx.xp - xp) + ' more to ' + nx.name : 'Top rank!');
  var sw = $('hq-swatches'); sw.innerHTML = '';
  CREW.colors.forEach(function (c, i) {
    var b = document.createElement('button'), on = c.hex === C.color; b.type = 'button'; b.className = 'hq-swatch'; b.style.background = c.hex;
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', on ? 'true' : 'false'); b.setAttribute('aria-label', c.name); b.tabIndex = on ? 0 : -1;
    b.addEventListener('click', function () { setCrewColor(c.hex); $('hq-swatches').children[i].focus(); });
    b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return; e.preventDefault(); var n = (i + d + CREW.colors.length) % CREW.colors.length; setCrewColor(CREW.colors[n].hex); $('hq-swatches').children[n].focus(); });
    sw.appendChild(b);
  });
  var tee = $('hq-tee'), wearingTee = save.wardrobe.wearing === 'crew-tee';
  tee.disabled = !C.tee || wearingTee; tee.textContent = !C.tee ? 'Crew tee: redeem a crew code to unlock it' : wearingTee ? 'Wearing the crew tee' : 'Wear the crew tee';
  var grid = $('hq-badges'), got = 0; grid.innerHTML = '';
  CREW.badges.forEach(function (b) {
    var has = !!C.badges[b.id], t = document.createElement('div'); if (has) got++;
    t.className = 'hq-badge' + (has ? ' got' : '') + (b.id === newId ? ' new' : ''); t.style.setProperty('--b', b.color);
    t.setAttribute('role', 'img'); t.setAttribute('aria-label', b.name + (has ? ', unlocked' : ', locked') + '. ' + b.how + '. ' + b.xp + ' XP.');
    t.innerHTML = '<span class="gl" aria-hidden="true"></span><span class="xp" aria-hidden="true"></span><b aria-hidden="true"></b><small aria-hidden="true"></small>';
    t.querySelector('.gl').textContent = has ? b.glyph : '?'; t.querySelector('.xp').textContent = '+' + b.xp; t.querySelector('b').textContent = b.name; t.querySelector('small').textContent = has ? 'Unlocked ' + C.badges[b.id] : b.how;
    grid.appendChild(t);
  });
  $('hq-bcount').textContent = got + ' of ' + CREW.badges.length;
  if (document.activeElement !== $('hq-nick')) $('hq-nick').value = C.nick;
}
$('hq-nick-save').addEventListener('click', function () {
  var v = $('hq-nick').value.trim();
  if (!v) { crewMsg('hq-msg', 'Type a nickname first.', true); return; }
  if (looksPersonal(v)) { crewMsg('hq-msg', 'That looks like an email or phone number. Make up a nickname instead.', true); return; }
  save.crew.nick = v; persist(); crewMsg('hq-msg', 'Nickname saved. Welcome to the crew, ' + v + '!'); crewBadge('crew'); renderCard();
});
$('hq-tee').addEventListener('click', function () {
  if (!save.crew.tee) return; if (save.wardrobe.owned.indexOf('crew-tee') < 0) save.wardrobe.owned.push('crew-tee');
  save.wardrobe.wearing = 'crew-tee'; applyOutfit(); persist(); refreshHUD(); crewMsg('hq-msg', 'Looking sharp! Change the color any time.'); renderCard();
});
$('hq-redeem').addEventListener('click', function () {
  var code = $('hq-code').value.toUpperCase().replace(/[\s-]+/g, ''), C = CREW.codes[code];
  if (!code) { crewMsg('hq-msg', 'Type a crew code first.', true); return; }
  if (!C) { crewMsg('hq-msg', "That code doesn't work. Check the spelling.", true); return; }
  if (save.crew.codes[code]) { crewMsg('hq-msg', 'You already redeemed that code.', true); return; }
  save.crew.codes[code] = localDay();
  if (C.tee) { save.crew.tee = true; if (save.wardrobe.owned.indexOf('crew-tee') < 0) save.wardrobe.owned.push('crew-tee'); }
  if (C.kc) { save.coins += C.kc; refreshHUD(); }
  if (C.ch4) { save.ch4.open = true; refreshHUD(); }   // v2.3: crew testers can open Chapter 4
  persist(); $('hq-code').value = ''; crewMsg('hq-msg', C.text + (C.kc ? ' +' + C.kc + ' KC.' : ''));
  if (C.badge) crewBadge(C.badge); renderCard();
});
$('hq-code').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('hq-redeem').click(); });
$('hq-nick').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('hq-nick-save').click(); });
function crewReported() {   // a report went out (sent or copied)
  var d = localDay(); if (save.crew.lastReport !== d) { save.crew.lastReport = d; save.crew.reports = (save.crew.reports | 0) + 1; }
  if (!save.crew.nick && $('cr-nick').value.trim()) save.crew.nick = $('cr-nick').value.trim();
  persist(); crewBadge('reporter'); if ($('cr-bug').value.trim()) crewBadge('bughunter'); if ($('cr-q4').value.trim()) crewBadge('ideas'); crewRankCheck();
}
function b64e(str) { return btoa(unescape(encodeURIComponent(str))); }
function b64d(str) { return decodeURIComponent(escape(atob(str))); }
/* Save codes (v2.1, simpler): only the parts of the game that differ from a new game, squeezed small (deflate) and written as
   KHPA2-…  Kids never type one: Copy puts it on the clipboard, "Paste and load" reads it back. Older KHPASAVE1: codes still load. */
var saveCodeCache = '';
function saveDiff() {
  var d = { _khpa: 2 };
  Object.keys(save).forEach(function (k) { if (JSON.stringify(save[k]) !== JSON.stringify(SAVE_DEFAULTS[k])) d[k] = save[k]; });
  return d;
}
function b64url(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unb64url(str) { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; var b = atob(str), out = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) out[i] = b.charCodeAt(i); return out; }
function streamBytes(bytes, stream) { return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(function (ab) { return new Uint8Array(ab); }); }
function makeSaveCode() {   // resolves to the short code (or the long one where the browser can't compress)
  persist(); var json = JSON.stringify(saveDiff());
  if (typeof CompressionStream === 'undefined') return Promise.resolve(saveCodeCache = 'KHPASAVE1:' + b64e(JSON.stringify(save)));
  return streamBytes(new TextEncoder().encode(json), new CompressionStream('deflate-raw')).then(function (z) { return (saveCodeCache = 'KHPA2-' + b64url(z)); },
    function () { return (saveCodeCache = 'KHPASAVE1:' + b64e(JSON.stringify(save))); });
}
function saveCode() { return saveCodeCache || ('KHPASAVE1:' + b64e(JSON.stringify(save))); }   // what Copy uses right away (the short one is made when the tab opens)
function validSave(o) { return o && typeof o === 'object' && !Array.isArray(o) ? o : null; }
function readSaveCode(code) {   // resolves to the save to load, or null
  code = String(code || '').replace(/\s+/g, '');
  if (code.indexOf('KHPASAVE1:') === 0) { try { var o = JSON.parse(b64d(code.slice(10))); return Promise.resolve(o && o.story && typeof o.coins === 'number' ? o : null); } catch (e) { return Promise.resolve(null); } }
  if (code.indexOf('KHPA2-') !== 0 || typeof DecompressionStream === 'undefined') return Promise.resolve(null);
  try {
    return streamBytes(unb64url(code.slice(6)), new DecompressionStream('deflate-raw')).then(function (b) {
      var o = JSON.parse(new TextDecoder().decode(b)); if (!o || o._khpa !== 2) return null; delete o._khpa; return validSave(o);
    }, function () { return null; });
  } catch (e) { return Promise.resolve(null); }
}
function crewMsg(id, text, bad) { var m = $(id); m.textContent = text; m.classList.toggle('bad', !!bad); }
function copyText(text, msgId, okText, onFail) {
  function fallback() {
    var ta = document.createElement('textarea'), ok = false; ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
    document.body.appendChild(ta); try { ta.select(); ta.setSelectionRange(0, text.length); ok = document.execCommand('copy'); } catch (e) {} document.body.removeChild(ta);
    if (ok) crewMsg(msgId, okText); else { crewMsg(msgId, "Couldn't copy by itself. Use the box below: select all, then Copy.", true); if (onFail) onFail(); }
  }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { crewMsg(msgId, okText); }, fallback); else fallback();
}
function openCrew(tab) { closeOverlay('bag'); openOverlay('crew'); $('crew').style.setProperty('--crew', save.crew.color); setCrewTab(tab || crewTab); crewCheck(); crewRankCheck(); }
function setCrewTab(t) {
  crewTab = t;
  if (t === 'card') { renderCard(); crewMsg('hq-msg', ''); }
  ['card', 'save', 'lab', 'report', 'room'].forEach(function (k) { var b = $('ct-' + k), on = k === t; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; $('cp-' + k).hidden = !on; });
  if (t === 'save') { cloudStatus(); saveCodeCache = ''; makeSaveCode().then(function (c) { $('sc-code').value = c; $('sc-len').textContent = c.length + ' letters'; }); crewMsg('sc-msg', ''); crewMsg('sc-msg2', ''); disarmLoad(); $('sc-manual').hidden = true; }
  if (t === 'lab') { labPending = Object.assign({}, window.KeikiCrewLab ? window.KeikiCrewLab.active : {}); renderLab(); crewMsg('cl-msg', window.KeikiCrewLab ? '' : 'The Crew Lab did not load. Reload the game to try again.', !window.KeikiCrewLab); }
  if (t === 'room') { renderRoom(); }   // v2.3 crew rooms
  if (t === 'report') { makeSaveCode(); if (!$('cr-nick').value && save.crew.nick) $('cr-nick').value = save.crew.nick; var L = window.KeikiCrewLab; $('cr-lab').disabled = !(L && L.on()); if (!(L && L.on())) $('cr-lab').checked = false; crewMsg('cr-msg', ''); }
}
['card', 'save', 'lab', 'report', 'room'].forEach(function (k, i, all) {
  $('ct-' + k).addEventListener('click', function () { setCrewTab(k); });
  $('ct-' + k).addEventListener('keydown', function (e) {   // arrow keys move between the tabs
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
    e.preventDefault(); var n = all[(i + d + all.length) % all.length]; setCrewTab(n); $('ct-' + n).focus();
  });
});
$('bag-crew').addEventListener('click', function () { openCrew(); });
$('crew-close').addEventListener('click', function () { closeOverlay('crew'); });
// Save code: Copy, then Paste and load (two taps, because it replaces the game here)
var pendingLoad = null;
function disarmLoad() { pendingLoad = null; $('sc-paste-load').textContent = 'Paste and load'; $('sc-load').textContent = 'Load this save'; if ($('sc-open')) $('sc-open').textContent = 'Load from a file'; }
$('sc-copy').addEventListener('click', function () {
  copyText(saveCode(), 'sc-msg', 'Copied! Now open Notes, tap and hold, and choose Paste. That is your backup.', function () { $('sc-show').open = true; });
  crewBadge('backup');
});
function armLoad(o, btn) {
  if (!o) { crewMsg('sc-msg2', "That doesn't look like a save code. Copy the whole code from your notes and try again.", true); disarmLoad(); return; }
  if (pendingLoad !== o) { pendingLoad = o; btn.textContent = 'Tap again to load it'; crewMsg('sc-msg2', 'Found your save! Loading replaces the game on this iPad.', true); return; }
  o._t = Date.now(); crewLoading = true; crewMsg('sc-msg2', 'Loading your game…');   // v2.5: the loaded game becomes the newest save (and goes to the cloud save too)
  var go = function () { handoffAndReload(o); };
  if (cloud.ref && cloud.ready) { var body = { t: o._t, v: '2.5', s: JSON.stringify(o) }; cloud.ref.set(body).then(function () { setTimeout(go, 200); }, function () { setTimeout(go, 200); }); } else setTimeout(go, 500);
}
$('sc-paste-load').addEventListener('click', function () {
  var btn = this;
  if (pendingLoad) { armLoad(pendingLoad, btn); return; }
  function manual() { $('sc-manual').hidden = false; crewMsg('sc-msg2', 'Paste your save code in the box, then tap Load this save.'); $('sc-paste').focus(); }
  if (!(navigator.clipboard && navigator.clipboard.readText)) { manual(); return; }
  navigator.clipboard.readText().then(function (t) { if (!t || !t.trim()) { manual(); return; } readSaveCode(t).then(function (o) { armLoad(o, btn); }); }, manual);
});
$('sc-load').addEventListener('click', function () {
  var btn = this; if (pendingLoad) { armLoad(pendingLoad, btn); return; }
  readSaveCode($('sc-paste').value).then(function (o) { armLoad(o, btn); });
});
$('sc-paste').addEventListener('input', disarmLoad);
// v2.5: save code to a file and back (the Claude app's download, or a normal download on KHPA.io)
function saveFile() {
  makeSaveCode().then(function (c) {
    var name = 'explore-aina-save-' + new Date().toISOString().slice(0, 10) + '.txt', C = window.claude;
    function plain() { try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([c], { type: 'text/plain' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); crewMsg('sc-msg', 'Saved as a file: ' + name + '. Keep it safe.'); } catch (e) { crewMsg('sc-msg', "Couldn't save a file here. Use Copy my save code instead.", true); $('sc-show').open = true; } }
    (C && C.use ? C.use('downloads') : Promise.resolve(null)).then(function (dl) {
      if (!dl) { plain(); return; }
      dl.save({ filename: name, data: c }).then(function (r) { crewMsg('sc-msg', r && r.status === 'delivered' ? 'Sent.' : 'Saved as a file: ' + name + '. Keep it safe.'); },
        function (e) { if (e && e.code === 'declined') crewMsg('sc-msg', 'Not saved. Tap again when you are ready.'); else { crewMsg('sc-msg', "Couldn't save a file here. Use Copy my save code instead.", true); $('sc-show').open = true; } });
    }, plain);
    crewBadge('backup');
  });
}
if ($('sc-file')) $('sc-file').addEventListener('click', saveFile);
if ($('sc-open')) {
  $('sc-open').addEventListener('click', function () { if (pendingLoad) { armLoad(pendingLoad, this); return; } $('sc-input').value = ''; $('sc-input').click(); });
  $('sc-input').addEventListener('change', function () {
    var f = this.files && this.files[0], btn = $('sc-open'); if (!f) return;
    if (f.size > 2000000) { crewMsg('sc-msg2', "That file is too big to be a save code.", true); return; }
    var rd = new FileReader(); rd.onload = function () { disarmLoad(); readSaveCode(String(rd.result || '').replace(/^Save code:\s*/i, '')).then(function (o) { armLoad(o, btn); }); };
    rd.onerror = function () { crewMsg('sc-msg2', "Couldn't open that file.", true); }; rd.readAsText(f);
  });
}
if ($('cloud-load')) { $('cloud-load').addEventListener('click', cloudLoadNewer); $('cloud-keep').addEventListener('click', cloudKeep); }
// Crew Lab
function labFmt(d, v) { return d.unit === 'x' ? v.toFixed(1) + 'x' : d.unit === 's' ? v + ' s' : String(v); }
function renderLab() {
  var L = window.KeikiCrewLab, el = $('cl-list'); el.innerHTML = ''; if (!L) return;
  var group = null;
  L.defs.forEach(function (d) {
    if (d.group !== group) { group = d.group; var h = document.createElement('div'); h.className = 'lab-group'; h.textContent = group; el.appendChild(h); }
    var v = d.id in labPending ? labPending[d.id] : d.normal, row = document.createElement('div'); row.className = 'lab-row';
    var lab = document.createElement('label'), id = 'lab-' + d.id; lab.htmlFor = id;
    var nm = document.createElement('span'); nm.textContent = d.label; var out = document.createElement('output'); out.htmlFor = id; lab.appendChild(nm); lab.appendChild(out);
    var r = document.createElement('input'); r.type = 'range'; r.id = id; r.min = d.min; r.max = d.max; r.step = d.step; r.value = v;
    var hint = document.createElement('small'); hint.className = 'hint'; hint.id = id + '-h'; r.setAttribute('aria-describedby', hint.id);
    function show() { var x = +r.value, ch = Math.abs(x - d.normal) > 1e-9; out.textContent = labFmt(d, x) + (ch ? '' : ' (normal)'); out.classList.toggle('changed', ch); hint.textContent = d.help + ' Normal: ' + labFmt(d, d.normal) + '.'; r.setAttribute('aria-valuetext', labFmt(d, x)); }
    r.addEventListener('input', function () { var x = +r.value; if (Math.abs(x - d.normal) < 1e-9) delete labPending[d.id]; else labPending[d.id] = x; show(); showLabCode(); crewMsg('cl-msg', 'Tap "Use these settings" to play with them.'); });
    var key = document.createElement('span'); key.className = 'lab-key'; key.textContent = d.key; key.title = 'Share code letter'; nm.prepend(key);
    show(); row.appendChild(lab); row.appendChild(r); row.appendChild(hint); el.appendChild(row);
  });
  showLabCode();
}
function showLabCode() { var L = window.KeikiCrewLab, c = L ? L.code(labPending) : ''; $('cl-code').textContent = c || 'All normal (no code yet)'; $('cl-code').classList.toggle('empty', !c); }
$('cl-apply').addEventListener('click', function () {
  var L = window.KeikiCrewLab; if (!L) return; L.save(labPending); if (Object.keys(labPending).length) crewBadge('tinker'); persist();
  crewMsg('cl-msg', Object.keys(labPending).length ? 'Settings saved. Restarting the game with them…' : 'Back to normal. Restarting the game…'); setTimeout(function () { location.reload(); }, 600);
});
$('cl-reset').addEventListener('click', function () { labPending = {}; renderLab(); crewMsg('cl-msg', 'All sliders are back to normal. Tap "Use these settings" to play.'); });
$('cl-copy').addEventListener('click', function () { var L = window.KeikiCrewLab; if (!L) return; var c = L.code(labPending); if (!c) { crewMsg('cl-msg', 'Move a slider first. Then you will have a code to share.', true); return; } copyText(c, 'cl-msg', 'Copied ' + c + '. Send it to your crew, or read it out loud!'); crewBadge('sharer'); });
$('cl-load').addEventListener('click', function () {
  var L = window.KeikiCrewLab, c = L && L.fromCode($('cl-paste').value);
  if (!c) { crewMsg('cl-msg', 'That is not a share code. Share codes look like LAB-W1.5-P0.', true); return; }
  labPending = c; renderLab(); crewMsg('cl-msg', 'Got it! Tap "Use these settings" to play with your friend\'s settings.');
});
// Crew report
var CREW_QS = [['cr-q1', 'Best moment'], ['cr-q2', 'Most confusing'], ['cr-q3', 'Too hard'], ['cr-q4', 'Idea to add'], ['cr-q5', 'Thing to cut'], ['cr-bug', 'Something broke']];
function looksPersonal(t) { return /[^\s@]+@[^\s@]+\.[^\s@]+/.test(t) || /(\d[\s().-]*){7,}/.test(t); }
function crewReport(withCodes) {
  var nick = $('cr-nick').value.trim(), fields = [['cr-nick', nick]].concat(CREW_QS.map(function (q) { return [q[0], $(q[0]).value.trim()]; }));
  if (!nick) { crewMsg('cr-msg', 'Add your crew nickname first.', true); $('cr-nick').focus(); return null; }
  for (var i = 0; i < fields.length; i++) if (looksPersonal(fields[i][1])) { crewMsg('cr-msg', 'That looks like an email or phone number. Please take it out: nicknames only.', true); $(fields[i][0]).focus(); return null; }
  if (!$('cr-parent').checked) { crewMsg('cr-msg', 'A parent or guardian needs to send this. Ask them to tick the box.', true); $('cr-parent').focus(); return null; }
  var L = window.KeikiCrewLab, lines = ['Keiki Crew report', 'Nickname: ' + nick, 'Job today: ' + $('cr-job').value, 'Game: Explore the ʻĀina, Puna prototype v2.4', 'Date: ' + localDay(), ''];
  CREW_QS.forEach(function (q) { var v = $(q[0]).value.trim(); if (v) lines.push(q[1] + ': ' + v); });
  if ($('cr-lab').checked && L && L.on()) { lines.push('', 'Crew Lab settings: ' + L.summary().join('; '), 'Share code: ' + L.code()); }
  if (withCodes && $('cr-save').checked) lines.push('', 'Save code: ' + saveCode());
  return lines.join('\n');
}
$('cr-copy').addEventListener('click', function () { var t = crewReport(true); if (t) { copyText(t, 'cr-msg', 'Report copied. Paste it into an email to ' + CREW_TO + '.'); crewReported(); } });
$('cr-send').addEventListener('click', function () {
  var full = crewReport(true); if (!full) return;
  var subject = 'Keiki Crew report: ' + $('cr-nick').value.trim(), url = 'mailto:' + CREW_TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(full);
  if (url.length > 1900) {   // too long for some email apps: send the answers, and copy the whole report (with the save code) to paste in
    var short = crewReport(false) + '\n\n(The save code is on the clipboard: tap and hold here, then Paste.)';
    url = 'mailto:' + CREW_TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(short);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText('Save code: ' + saveCode()).catch(function () {});
  }
  crewMsg('cr-msg', 'Your email app should open with the report. If it does not, tap "Copy report" and paste it into an email to ' + CREW_TO + '.'); crewReported();
  try { window.location.href = url; } catch (e) {}
});
function labBadge() { var L = window.KeikiCrewLab, b = $('lab-badge'); if (b) { b.hidden = !(L && L.on()); b.title = L && L.on() ? L.summary().join('; ') : ''; } }
labBadge();
$('bag-hint').addEventListener('click', function () { closeOverlay('bag'); askRooster(); });   // v1.9: Rooster's hint lives in the Bag on touch
(function () {   // v1.9: collapsible Stewardship Index and Controls
  var st = $('stew-toggle'), stew = $('stew'), collapsed = true;
  try { collapsed = localStorage.getItem('khpa_stew_open') !== '1'; } catch (e) {}
  function setStew(c) { collapsed = c; stew.classList.toggle('collapsed', c); st.setAttribute('aria-expanded', c ? 'false' : 'true'); try { localStorage.setItem('khpa_stew_open', c ? '0' : '1'); } catch (e) {} }
  setStew(collapsed); st.addEventListener('click', function () { setStew(!collapsed); });
  var ht = $('help-toggle'), help = $('help'); function setHelp(o) { help.classList.toggle('open', o); ht.setAttribute('aria-expanded', o ? 'true' : 'false'); }
  setHelp(false); ht.addEventListener('click', function () { setHelp(!help.classList.contains('open')); });
})();
$('bag-voices').addEventListener('click', function () { save.voices = !save.voices; persist(); if (!save.voices) stopSpeaking(); renderBag(); });   // v2.2
$('bag-sounds').addEventListener('click', function () { save.sounds = !save.sounds; persist(); renderBag(); });   // v1.7: the coquí chorus
$('bag-selfie').addEventListener('click', function () { closeOverlay('bag'); showSelfie({ stars: save.zip.best, img: save.zip.photo, rooster: save.zip.rooster }, [], true); });
$('sf-close').addEventListener('click', function () { closeOverlay('selfie'); });
$('minimap').addEventListener('click', function () { openMap(); });
$('minimap').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openMap(); } });
$('map-cv').addEventListener('click', mapClick);
$('hm-close').addEventListener('click', function () { closeOverlay('heli-menu'); });
$('obs-close').addEventListener('click', function () { closeOverlay('obs'); });
$('obs-cv').addEventListener('click', obsClick);
$('hm-palace').addEventListener('click', startPalaceFlight);
$('hr-again').addEventListener('click', function () { closeOverlay('heli-res'); openHeliMenu(); });
$('hr-palace').addEventListener('click', startPalaceFlight);
$('hr-close').addEventListener('click', function () { closeOverlay('heli-res'); });
$('map-close').addEventListener('click', function () { closeOverlay('map'); });
$('map-clear').addEventListener('click', function () { clearWaypoint(); renderMap(); });
$('map-look').addEventListener('click', function () { closeOverlay('map'); useBinoculars(); });
$('sf-again').addEventListener('click', function () { closeOverlay('selfie'); zipBack(); startZip(); });
$('zip-snap').addEventListener('pointerdown', function (e) { e.preventDefault(); takeSelfie(); });
$('zip-snap').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); } });
$('rsay').addEventListener('pointerdown', function (e) { if (e.target && e.target.id === 'rsay-go') return; rsayT = 0; $('rsay').hidden = true; });   // tap to dismiss (v2.4: not the Talk story button)
$('bag-rooster').addEventListener('click', function () { save.rooster.auto = !save.rooster.auto; persist(); renderBag(); });

/* ============================== SAVY STUDIO, MASTER MASON'S MILL, HULA STUDIO ============================== */
// Outfits, the mill and the hula studio come from story.js (studio, mill, hula). Power-ups are game effects only.
var STUDIO = (STORY && STORY.studio) || { name: 'Savy Studio', outfits: [] }, MILL = (STORY && STORY.mill) || { lumberPerTree: 6, sellPrice: 3, board: { lumber: 10 } };
function trustNeed() { return (MILL && MILL.trustNeeded) || 100; }
function masonReady() { return save.trust >= trustNeed(); }   // v1.7: Master Mason helps only with full community support
var HULA = (STORY && STORY.hula) || { lumber: 24, trust: 30, coins: 40 }, menuKind = null, fellTarget = null, headExtra = null;
function outfitById(id) { for (var i = 0; i < STUDIO.outfits.length; i++) if (STUDIO.outfits[i].id === id) return STUDIO.outfits[i]; return STUDIO.outfits[0] || null; }
function wearing() { return outfitById(save.wardrobe.wearing); }
function perk(type) { var o = wearing(); return o && o.perk && o.perk.type === type ? o.perk.value : null; }
function extraBoards() { return (perk('boards') || 0) + (save.surf.board ? 1 : 0); }
function applyOutfit() {
  var o = wearing(); if (!o || !iziah) return;
  iziah.root.traverse(function (m) {
    if (!m.isMesh) return; var n = m.name || '';
    if (n.indexOf('helmet:') === 0) m.visible = o.head === 'ipu';
    else if (/M_Iziah_Shirt$/.test(n)) m.material.color.set(o.id === 'crew-tee' ? save.crew.color : o.shirt);   // v2.1: the crew tee wears the crew color
    else if (/M_Iziah_Pants$/.test(n)) m.material.color.set(o.pants);
    else if (/M_Iziah_Gold$/.test(n)) { if (m.userData.gold0 == null) m.userData.gold0 = m.material.color.getHex(); m.material.color.set(o.accents && o.accents.gold ? o.accents.gold : m.userData.gold0); }   // v2.5 accents
  });
  if (headExtra) iziah.bones.head.remove(headExtra);
  headExtra = o.head === 'ipu' ? null : headwear(o.head, '#1d1410', false, null, o.id === 'crew-tee' ? save.crew.color : null); if (headExtra) iziah.bones.head.add(headExtra);
  if (typeof applyLei === 'function' && leiKukui !== undefined) applyLei();   // keep the lei sitting right with the new headwear
}
function buyOutfit(o) {
  if (save.coins < o.price) { toast('Not enough Kanaka Coin'); return; }
  save.coins -= o.price; save.wardrobe.owned.push(o.id); toast(o.name + ' is yours'); wearOutfit(o);
}
function wearOutfit(o) { save.wardrobe.wearing = o.id; applyOutfit(); persist(); refreshHUD(); toast('Wearing ' + o.name + (o.perk ? ': ' + o.perk.text : '')); renderMenu(); focusMenu('[data-outfit="' + o.id + '"]'); }
function menuRow(name, desc, ef, label, disabled, onClick, key, val) {
  var row = document.createElement('div'), info = document.createElement('div'), nm = document.createElement('b'), d = document.createElement('small'), e = document.createElement('span');
  row.className = 'shop-item'; nm.textContent = name; d.textContent = desc || ''; e.className = 'ef'; e.textContent = ef || '';
  info.appendChild(nm); info.appendChild(d); if (ef) info.appendChild(e); row.appendChild(info);
  if (label) { var bt = document.createElement('div'), b = document.createElement('button'); bt.className = 'shop-btns'; b.type = 'button'; b.className = 'btn alt'; b.textContent = label; b.disabled = !!disabled; if (key) b.setAttribute(key, val); b.addEventListener('click', onClick); bt.appendChild(b); row.appendChild(bt); }
  return row;
}
function focusMenu(sel) { var b = document.querySelector(sel); if (b && !b.disabled) b.focus(); else { b = document.querySelector('#menu-items button:not([disabled])') || $('menu-close'); b.focus(); } }
function openMenu(kind) { menuKind = kind; openOverlay('menu'); renderMenu(); setTimeout(function () { focusMenu('#menu-items button:not([disabled])'); }, 30); }
function renderMenu() {
  if (!openSet.menu) return;
  var list = $('menu-items'); list.innerHTML = '';
  if (v29RailMenu(list) || v28PopoMenu(list) || v28RenderMenu(list) || v25RenderMenu(list) || v26RenderMenu(list)) return;   // v2.8: KHPA Office services   // v2.5, v2.6: merch, KHPA registration, the Rasta Rooster booth, your stall, the Hale Kula
  if (menuKind === 'studio') {
    $('menu-layer').textContent = 'Wardrobe'; $('menu-h').textContent = STUDIO.name; $('menu-sub').textContent = STUDIO.sub || '';
    $('menu-foot').textContent = 'You have ' + save.coins + ' KC. A power-up works while you wear that outfit. Sample looks for the game.';
    STUDIO.outfits.forEach(function (o) {
      var owned = save.wardrobe.owned.indexOf(o.id) >= 0, on = save.wardrobe.wearing === o.id;
      if (o.crew && !owned) return;   // v2.1: the crew tee shows here once a crew code unlocks it
      if (o.booth && !owned) return;   // v2.5: the Ko Hawaiʻi Pae ʻĀina tee is sold at the Rasta Rooster booth (Kaimū market)
      list.appendChild(menuRow(o.name + (owned ? '' : ' · ' + o.price + ' KC'), o.desc, o.perk ? o.perk.text : 'No power-up', on ? 'Wearing' : owned ? 'Wear' : 'Buy', on || (!owned && save.coins < o.price),
        function () { if (owned) wearOutfit(o); else buyOutfit(o); }, 'data-outfit', o.id));
    });
  } else if (menuKind === 'store') { renderStore(list);   // v1.7 Kuleana Feed & Hardware
  } else if (menuKind === 'village') {   // v1.7 Chapter 3: the village ledger
    var V = save.village, nxt = nextProject(), pr = 0, pn = 0, ready = V.harvests >= VC.harvestsNeeded;
    var po = 0; farm3.crops.forEach(function (c, i) { if (cropRipe(i)) { if (c.kind === 'papaya') pr++; else if (c.kind === 'pineapple') pn++; else po++; } });
    $('menu-layer').textContent = 'Village ledger'; $('menu-h').textContent = 'Ke Kauhale'; $('menu-sub').textContent = "Farm sales, the 5% for the South Point harbor, and the village projects, in order";
    list.appendChild(menuRow('South Point harbor (Ka Lae)', "The Kingdom's 5% of every sale builds and grows a harbor at South Point.", harborText(), null));
    $('menu-foot').textContent = 'Village fund ' + kc2(V.fund) + ' · South Point harbor fund (the Kingdom\'s 5% of every sale) ' + kc2(V.kingdom) + ' · Sales ' + V.sales + ' KC · Your lumber ' + save.lumber + ' · Your KC ' + save.coins + '. A game economy: Kanaka Coin is in-game only.';
    list.appendChild(menuRow('The farm', V.planted ? 'Ripe now: ' + pr + ' papaya, ' + pn + ' pineapple' + (po ? ', ' + po + ' more' : '') + '. Harvest at the farm up the hill. New starts: Kuleana Feed & Hardware.' : 'Not planted yet.', 'Harvests sold: ' + V.harvests + (ready ? '' : ' (projects open after ' + VC.harvestsNeeded + ')'), null));
    var bs = Math.ceil(V.boost || 0);
    list.appendChild(menuRow('Golden shots for the whole kauhale · ' + SH.price + ' KC', 'A round from the Golden Shot Bar for every family. For ' + Math.round(SH.boostSecs / 60) + ' minutes the crops ripen ' + SH.boostGrow + 'x faster and sales are worth ' + Math.round((SH.boostSale - 1) * 100) + '% more.' + (V.olenaOn ? '' : ' The first round gets the families growing ʻōlena.'), bs > 0 ? 'Boost on: ' + Math.floor(bs / 60) + ':' + ('0' + bs % 60).slice(-2) + ' left' : '', 'Buy a round', save.coins < SH.price || !V.planted, buyShots, 'data-proj', 'shots'));
    if (V.olenaOn) list.appendChild(menuRow('Trade ʻōlena for golden shots', 'The families dig ʻōlena (turmeric) and trade ' + SH.trade + ' roots to the Golden Shot Bar for another round.', 'ʻŌlena in stock: ' + (V.olena || 0) + ' roots', 'Trade ' + SH.trade, (V.olena || 0) < SH.trade, tradeOlena, 'data-proj', 'trade'));
    list.appendChild(menuRow('Give to the village fund', 'Chip in from your own Kanaka Coin.', V.given ? 'You have given ' + V.given + ' KC' : '', 'Give ' + VC.give + ' KC', save.coins < VC.give, giveToFund, 'data-proj', 'give'));
    VC.projects.forEach(function (P, i) {
      var done = !!V.built[P.id], isNext = !!nxt && nxt.id === P.id, cost = P.fund + ' KC from the fund' + (P.lumber ? ' + ' + P.lumber + ' lumber' : '');
      var can = isNext && ready && V.fund >= P.fund && save.lumber >= (P.lumber || 0);
      list.appendChild(menuRow((i + 1) + '. ' + P.name, P.desc, done ? 'Built' : cost, done ? 'Built' : isNext ? 'Build' : 'Later', done || !can, function () { buildProject(P.id); }, 'data-proj', P.id));
    });
  } else if (menuKind === 'mill') {
    var B = MILL.board || { lumber: 10 };
    $('menu-layer').textContent = 'Lumber'; $('menu-h').textContent = MILL.name || "Mason's Mill"; $('menu-sub').textContent = MILL.sub || '';
    $('menu-foot').textContent = 'Your lumber: ' + save.lumber + ' boards · ' + save.coins + ' KC. ' + (masonReady() ? 'Call Master Mason over at any big albizia by the road to get more.' : 'Master Mason drops trees once you have full community support (trust ' + Math.round(save.trust) + '/' + trustNeed() + ').');
    STORE.tools.filter(function (T) { return T.id === 'koi' || T.id === 'oo'; }).forEach(function (T) { var own = hasTool(T.id); list.appendChild(menuRow(T.name + (own ? '' : ' · ' + T.price + ' KC'), T.desc, own ? 'Yours' : '', own ? 'Yours' : 'Buy', own || save.coins < T.price, function () { buyTool(T); }, 'data-store', T.id)); });   // v2.0
    list.appendChild(menuRow('Sell 1 board', MILL.sellPrice + ' KC a board', '', 'Sell 1', save.lumber < 1, function () { sellLumber(1); }, 'data-mill', 'sell1'));
    list.appendChild(menuRow('Sell 5 boards', (MILL.sellPrice * 5) + ' KC', '', 'Sell 5', save.lumber < 5, function () { sellLumber(5); }, 'data-mill', 'sell5'));
    list.appendChild(menuRow((B.name || 'Albizia surfboard') + ' · ' + B.lumber + ' lumber', B.desc, B.text, save.surf.board ? 'Yours' : 'Shape it', save.surf.board || save.lumber < B.lumber, function () {
      save.lumber -= B.lumber; save.surf.board = true; persist(); refreshHUD(); toast((B.name || 'Surfboard') + ' shaped! ' + (B.text || '')); renderMenu(); focusMenu('[data-mill="sell1"]');
    }, 'data-mill', 'board'));
    if (!save.hula.built) list.appendChild(menuRow("Mariell and Mahi's hula studio", 'Needs ' + HULA.lumber + ' lumber. Take it to the beach lot on the Puna coast.', '', null));
    if (!save.kauhale.done) list.appendChild(menuRow('Hilo kauhale homes', KH.lumber + ' lumber a home, ' + KH.homes + ' homes. Take it to Aunty Clarke\'s lot on the inland edge of Hilo.', '', null));
  }
}
function sellLumber(n) { if (save.lumber < n) return; save.lumber -= n; save.coins += n * MILL.sellPrice; persist(); refreshHUD(); toast('Sold ' + n + ' lumber: +' + n * MILL.sellPrice + ' KC'); renderMenu(); focusMenu('[data-mill="sell' + n + '"]'); }
function callMason(t) {
  var n = npcs.mason; if (!n || !masonReady()) return;
  fellTarget = t;
  PLACES.fellSite = { name: 'fellSite', area: t.area || 'puna', x: t.x, z: t.z, face: Math.atan2(px - t.x, pz - t.z) };   // the camera frames the tree from Iziah's side
  var home = { x: n.x, z: n.z }, q = findGround(t.x + (px - t.x) * 0.25 + 3, t.z + (pz - t.z) * 0.25 + 3, function (x, z) { return walkable(x, z); });
  n.x = q[0]; n.z = q[1]; n.g.position.set(n.x, groundY(n.x, n.z), n.z); n.face = Math.atan2(t.x - n.x, t.z - n.z);
  playCutscene('masonFell', function () { n.x = home.x; n.z = home.z; n.g.position.set(n.x, groundY(n.x, n.z), n.z); n.face = n.home; refreshHUD(); }, 'mason');
}
function fellTree() { var t = fellTarget; if (!t || t.felled || t.fall >= 0) return; t.g.rotation.order = 'YXZ'; t.g.rotation.y = Math.atan2(t.x - px, t.z - pz); t.fall = 0; }
function millTree() {
  var t = fellTarget; if (!t || t.felled) return;
  t.felled = true; t.fall = 1; t.g.visible = false; t.col.hw = t.col.hd = 0; stumpAt(t);
  save.mason.felled.push(t.i); save.lumber += MILL.lumberPerTree;
  var same = bigAlbizia.filter(function (q) { return q.area === t.area; }), all = same.every(function (q) { return q.felled; }), bonus = t.area === 'hilo' ? 15 : 25;
  if (all) { save.coins += bonus; save.trust = clamp(save.trust + (t.area === 'hilo' ? 5 : 10), 0, 100); }
  persist(); refreshHUD(); toast('+' + MILL.lumberPerTree + ' lumber' + (all ? '. Every big albizia ' + (t.area === 'hilo' ? 'around Hilo' : 'in Puna') + ' is down: +' + bonus + ' KC' : ''));
}
function talkMason() {
  if (!save.mason.met) return talkScene('mason', 'masonMeet', function () { save.mason.met = true; persist(); refreshHUD(); });
  if (!masonReady()) {   // v1.7: no trees until the whole community backs you; the mill menu still opens after his line
    var L = (STORY && STORY.lines.mason) || {}; faceOff('mason');
    return playShots([{ cam: { at: 'npc', from: [1.4, 2.6, 6.4], to: [1.2, 2.4, 5.6], look: [0, 2.1, 0], dur: 1.6 }, who: npcs.mason.def.name, text: (L.notReady || '').replace('{t}', Math.round(save.trust)).replace('{need}', trustNeed()) }], function () { openMenu('mill'); }, 'mason', 'line');
  }
  var swl = stewLine('mason');   // v2.0: Mason notices the forest too, then the mill opens
  if (swl) { save.stewHeard.mason = save.stewTier | 0; persist(); faceOff('mason'); return playShots([{ cam: { at: 'npc', from: [1.4, 2.6, 6.4], to: [1.2, 2.4, 5.6], look: [0, 2.1, 0], dur: 1.6 }, who: npcs.mason.def.name, text: swl }], function () { openMenu('mill'); }, 'mason', 'line'); }
  openMenu('mill');
}
function talkHula(id) {
  var L = (STORY && STORY.lines[id]) || {};
  if (!save.hula.met) return talkScene(id, 'hulaMeet', function () { save.hula.met = true; persist(); refreshHUD(); });
  if (save.hula.built && save.hula.opened && !save.lei.got) return talkScene(id, 'hulaCeremony', function () { save.lei.got = true; applyLei(); persist(); refreshHUD(); });
  if (save.hula.built) return say(id, L.built);
  say(id, L.after + ' You have ' + save.lumber + ' of ' + HULA.lumber + '.');
}
function buildHula() { save.hula.built = true; persist(); placeHulaNpcs(); }
function openHula() {
  if (save.hula.opened) return;
  save.hula.opened = true; save.trust = clamp(save.trust + HULA.trust, 0, 100); save.coins += HULA.coins; persist(); refreshHUD();
  toast('Hula studio open! Community trust +' + HULA.trust + ', +' + HULA.coins + ' KC');
}

applyOutfit();

/* ============================== LEI AND HOʻOKUPU ============================== */
// After the hula studio opens, Mariell and Mahi give Iziah a lei poʻo of lāʻī (ti leaves) and a kukui nut lei.
// The lāʻī lei, with their hula, is the hoʻokupu at Kīlauea; Iziah keeps the kukui lei. See the field note (story.js).
var leiPoo = null, leiKukui = null, offeringG = null;
function applyLei() {
  if (iziah) {
    var o = wearing(), big = !o || o.head === 'ipu' || o.head === 'mahiole', neck = iziah.bones.neck_01 || iziah.bones.spine_03 || iziah.bones.head;
    if (leiPoo) { iziah.bones.head.remove(leiPoo); leiPoo = null; }
    if (leiKukui) { neck.remove(leiKukui); leiKukui = null; }
    if (save.lei.got && !save.lei.offered) {   // lei poʻo: a crown of lāʻī
      leiPoo = new THREE.Group(); var leafM = mat(0x3f8a3a), R = big ? 12.5 : 10;
      for (var i = 0; i < 14; i++) { var a = i / 14 * Math.PI * 2, lf = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), leafM); lf.scale.set(1.6, 0.7, 3.4); lf.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); lf.rotation.y = -a; leiPoo.add(lf); }
      leiPoo.position.set(0, big ? 19 : 15.5, 0.5); iziah.bones.head.add(leiPoo);
    }
    if (save.lei.got) {   // kukui nut lei, worn around the neck
      leiKukui = new THREE.Group(); var nutM = mat(0x2a1c12);
      for (var j = 0; j < 18; j++) { var b = j / 18 * Math.PI * 2, nut = new THREE.Mesh(new THREE.SphereGeometry(1.6, 6, 5), nutM); nut.position.set(Math.cos(b) * 10, -Math.max(0, Math.sin(b)) * 6, Math.sin(b) * 9); leiKukui.add(nut); }
      leiKukui.position.set(0, -2, 1); neck.add(leiKukui);
    }
  }
  if (save.lei.offered && !offeringG) {   // the lāʻī lei laid at the rail
    var ov = PLACES.volOverlook, q = at(ov, 0, 3.2); offeringG = new THREE.Group(); offeringG.position.set(q.x, groundY(q.x, q.z) + 0.08, q.z);
    for (var k = 0; k < 10; k++) { var c = k / 10 * Math.PI * 2, l2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), mat(0x3f8a3a)); l2.scale.set(1.2, 0.4, 2.2); l2.position.set(Math.cos(c) * 0.4, 0, Math.sin(c) * 0.4); l2.rotation.y = -c; offeringG.add(l2); }
    scene.add(offeringG);
  }
}
applyLei();
function hookupu() {
  var ov = PLACES.volOverlook;
  ['mariell', 'mahi'].forEach(function (id, i) {   // Mariell and Mahi come up for the hoʻokupu
    var n = npcs[id]; if (!n) return; var q = at(ov, i ? 3 : -3, 1.5);
    n.x = q.x; n.z = q.z; n.g.position.set(q.x, groundY(q.x, q.z), q.z); n.home = n.face = ov.face; n.area = 'volcano'; n.dance = true;
  });
  var me = at(ov, 0, 1); px = me.x; pz = me.z; heading = ov.face; placePlayer();
  playCutscene('hookupu', function () {
    ['mariell', 'mahi'].forEach(function (id) { if (npcs[id]) npcs[id].area = 'puna'; }); placeHulaNpcs();
    save.trust = clamp(save.trust + 10, 0, 100); persist(); refreshHUD(); toast('Hoʻokupu offered with Mariell and Mahi. Community trust +10');
    if (save.story.step === 9) playCutscene('volcanoOverlook', function () { if (!save.notes.hookupu) pendingNote = 'hookupu'; });
    else if (!save.notes.hookupu) pendingNote = 'hookupu';
  });
}

/* ============================== ROOSTER: Iziah's companion ============================== */
// Follows Iziah, gives hints (H or the Hint button) and pecks low beetles in Palm Guard. His lines live in story.js (rooster).
var RT = (STORY && STORY.rooster) || { objectives: {}, areas: {}, tips: [] };
var rooster = (function () {
  var g = new THREE.Group(), bodyM = mat(0x8a2b1a), goldM = mat(0xd4af37), redM = mat(0xd2232a);
  var torso = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), bodyM); torso.scale.set(0.85, 0.8, 1.15); torso.position.y = 0.62; g.add(torso);
  var hackle = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), goldM); hackle.scale.set(1, 1.2, 1); hackle.position.set(0, 0.86, 0.22); g.add(hackle);
  var head = new THREE.Group(); head.position.set(0, 1.08, 0.3); g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), bodyM));
  [[-0.05, 0.14], [0.03, 0.17], [0.1, 0.13]].forEach(function (q) { var c = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), redM); c.position.set(0, q[1], q[0]); head.add(c); });   // comb
  var wattle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), redM); wattle.scale.set(1, 1.6, 1); wattle.position.set(0, -0.12, 0.1); head.add(wattle);
  var beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 6), mat(0xf2c14e)); beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.01, 0.17); head.add(beak);
  [-1, 1].forEach(function (sd) { var eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 4), mat(0x111111)); eye.position.set(sd * 0.1, 0.03, 0.08); head.add(eye); });
  [[0x2f6b3a, -0.35], [0xd4af37, 0], [0xb3262b, 0.35]].forEach(function (q) { var f = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), mat(q[0])); f.scale.set(0.06, 0.38, 0.14); f.position.set(q[1] * 0.25, 1.0, -0.38); f.rotation.set(-0.5, 0, q[1]); g.add(f); });   // tail
  var wings = [-1, 1].map(function (sd) { var w = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), goldM); w.scale.set(0.06, 0.2, 0.3); w.position.set(sd * 0.3, 0.66, -0.02); g.add(w); return w; });
  var legM = mat(0xe08a2a); [-0.1, 0.1].forEach(function (x) { var l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 5), legM); l.position.set(x, 0.18, 0); g.add(l); });
  g.scale.set(1.25, 1.25, 1.25); scene.add(g);
  return { g: g, head: head, wings: wings, x: px - 2, z: pz - 2, y: 0, face: 0, mode: 'follow', cd: 2, tgt: null, t: 0, peck: 0, hop: 0, pecks: 0 };
})();
// Reward for the final at the Dramalani Chicken Run: two more tail feathers, blue and violet, for a rainbow tail
function applyRainbowTail() {
  if (!save.coop.cleared.final || rooster.rainbow) return;
  rooster.rainbow = [[0x1f6fd1, -0.6], [0x7a3fb3, 0.6]].map(function (q) { var f = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), mat(q[0])); f.scale.set(0.06, 0.36, 0.13); f.position.set(q[1] * 0.28, 0.97, -0.36); f.rotation.set(-0.45, 0, q[1]); rooster.g.add(f); return f; });
}
applyRainbowTail();
function roosterPeck(b) {
  b.hp--; b.flash = 0.15; rooster.peck = 0.35; rooster.pecks++;
  if (b.st === 'windup' || b.st === 'dive') crb.dive = Math.max(0, crb.dive - 1);
  leavePalm(b);
  if (b.hp <= 0) { b.st = 'dead'; b.vy = 2; b.t = 0; return; }
  if (!b.alpha) { b.st = 'stun'; b.t = 0; }
}
function roosterUpdate(dt) {
  var R = rooster;
  if (zip.on) return;   // on the zipline, zipUpdate flies him alongside
  if (areaAt(R.x) !== areaAt(px) || dist(R.x, R.z, px, pz) > 40) { R.x = px - Math.sin(heading) * 2; R.z = pz - Math.cos(heading) * 2; R.y = 0; R.mode = 'follow'; R.tgt = null; }
  R.cd = Math.max(0, R.cd - dt); R.peck = Math.max(0, R.peck - dt);
  if (crb.on && R.mode === 'follow' && R.cd <= 0) {   // battle help: fly up and peck a beetle he can reach
    var best = null, bd = 14;
    crb.beetles.forEach(function (b) { if (!crbLive(b) || b.delay > 0) return; var d = dist(R.x, R.z, b.x, b.z), alt = b.y - Math.max(0, groundY(b.x, b.z)); if (alt <= 4.6 && d < bd) { bd = d; best = b; } });
    if (best) { R.mode = 'attack'; R.tgt = best; R.t = 0; } else R.cd = 0.6;
  }
  if (R.mode === 'attack') {
    var b = R.tgt; R.t += dt;
    if (!crb.on || !b || !crbLive(b) || R.t > 4) { R.mode = 'return'; R.cd = 1; return; }
    var gy = Math.max(0, groundY(R.x, R.z)), cy = gy + R.y, dx = b.x - R.x, dy = b.y - 0.4 - cy, dz = b.z - R.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), st = Math.min(15 * dt, d);
    if (d < 0.9) { roosterPeck(b); R.mode = 'return'; R.cd = (crb.L && crb.L.rooster) || 3.5; return; }
    R.x += dx / d * st; R.z += dz / d * st; R.y = Math.max(0, cy + dy / d * st - Math.max(0, groundY(R.x, R.z))); R.face = Math.atan2(dx, dz);
    return;
  }
  // follow a couple of metres behind Iziah's left shoulder
  var tx = px - Math.sin(heading) * 1.8 - Math.cos(heading) * 1.4, tz = pz - Math.cos(heading) * 1.8 + Math.sin(heading) * 1.4;
  var dx2 = tx - R.x, dz2 = tz - R.z, d2 = Math.hypot(dx2, dz2), sp = Math.min(d2 * 3, 18) * dt;
  if (d2 > 0.3) { R.x += dx2 / d2 * Math.min(sp, d2); R.z += dz2 / d2 * Math.min(sp, d2); R.face = angLerp(R.face, Math.atan2(dx2, dz2), Math.min(1, dt * 10)); R.hop += dt * 14; }
  else R.face = angLerp(R.face, heading, Math.min(1, dt * 3));
  R.y = Math.max(0, R.y - 6 * dt);
  if (R.mode === 'return' && R.y <= 0) R.mode = 'follow';
}
function roosterDraw(tt) {
  var R = rooster, gy = Math.max(groundY(R.x, R.z), 0), hop = R.mode === 'follow' && R.y <= 0 ? Math.abs(Math.sin(R.hop)) * 0.18 : 0;
  if (R.crow > 0) R.crow = Math.max(0, R.crow - 1 / 60);   // v1.7: crowing at sunrise
  R.g.position.set(R.x, gy + R.y + hop, R.z); R.g.rotation.y = R.face;
  var flying = R.mode !== 'follow' || R.y > 0.05, crow = R.crow > 0, flap = flying || crow ? Math.sin(tt * 30) * 0.9 : Math.sin(tt * 2) * 0.05;
  R.wings[0].rotation.z = 0.2 + flap; R.wings[1].rotation.z = -0.2 - flap;
  R.head.rotation.x = crow ? -0.7 : R.peck > 0 ? 0.8 : (Math.sin(tt * 1.3) > 0.97 ? 0.5 : 0);
}
// Hints: H or the Hint button asks; Rooster also speaks up on his own (new area, manō, a fight, or when you seem stuck)
var rsayT = 0, lastHintAt = -1e9, lastAskAt = -1e9, tipIdx = 0, idleT = 0, idleCoins = -1, said = {};
function roosterSay(text, asked, raw, quip) {
  if (text && typeof text === 'object') { text = rv(text); raw = true; }   // v2.4: a line with island and plain versions
  if (!text) return;
  if (!asked && !save.rooster.auto) return;
  if (rq && rq.offer && offerOpen()) { if (quip) return; rq.near[rq.offer.id] = false; rq.offer = null; }   // v2.4: a quip never covers a story offer; anything else does, and the offer comes back after
  if (!raw && asked) text = rOpener(text);   // openers only on hints you ask for
  $('rsay-go').hidden = true;
  $('rsay-t').textContent = text; $('rsay').hidden = false; rsayT = Math.max(8, text.length / 10); lastHintAt = performance.now(); idleT = 0; logMsg('rooster', 'Rooster', text);   // v2.7: longer, and kept in Messages
}
function fmt(t) { return String(t || '').replace('{left}', saplingsLeft()); }
function roosterHint() {
  var o = objective(), A = areaAt(px), now = performance.now(), again = now - lastAskAt < 12000; lastAskAt = now;
  if (crb.on) {
    if (crb.beetles.some(function (b) { return b.st === 'windup'; })) return RT.dive;
    if (RT.mana && save.mana >= MANA.pulse && crb.beetles.filter(function (b) { return crbLive(b) && dist(px, pz, b.x, b.z) < MANA.radius; }).length >= 2) return RT.mana;   // v1.6
    var sw = swatTarget(); return sw && sw.high ? RT.high : RT.fight;
  }
  if (save.wp) return wpHint();   // a waypoint you set comes first
  if (A.id === 'hilo' && sharksPresent() && dist(px, pz, PLACES.honolii.x, PLACES.honolii.z) < 70) return fmt(RT.sharks);
  if (!save.mason.met && bigAlbizia.some(function (t) { return !t.felled && t.area === A.id && dist(px, pz, t.x, t.z) < 14; })) return RT.bigTree;
  if (save.mason.met && !masonReady() && RT.masonTrust && (bigAlbizia.some(function (t) { return !t.felled && t.area === A.id && dist(px, pz, t.x, t.z) < 14; }) || (save.hula.met && !save.hula.built))) return RT.masonTrust.replace('{t}', Math.round(save.trust)).replace('{need}', trustNeed());
  if (save.hula.met && !save.hula.built && save.lumber >= HULA.lumber) return RT.lumberReady;
  if (!again && o && RT.objectives[o.id]) return RT.objectives[o.id];
  return RT.tips && RT.tips.length ? RT.tips[tipIdx++ % RT.tips.length] : 'Bok!';
}
function roosterWatch(dt) {   // auto hints, checked a few times a second
  var A = areaAt(px);
  if (!save.rooster.areas[A.id] && rArea(A.id)) { save.rooster.areas[A.id] = true; persist(); roosterSay(rArea(A.id)); return; }
  if (A.id === 'hilo' && sharksPresent() && !said.sharks && dist(px, pz, PLACES.honolii.x, PLACES.honolii.z) < 60) { said.sharks = true; roosterSay(fmt(RT.sharks)); return; }
  if (crb.on && !said.dive && crb.beetles.some(function (b) { return b.st === 'windup'; })) { said.dive = true; roosterSay(RT.dive); return; }
  if (A.id === 'volcano' && !save.lei.got && !said.empty && RT.emptyHanded) { said.empty = true; roosterSay(RT.emptyHanded); return; }
  if (A.id === 'volcano' && eruptOn() && !said.erupt && RT.erupt) { said.erupt = true; roosterSay(RT.erupt); return; }   // v1.7
  if (A.id === 'puna' && !said.youngTree && RT.youngTree && !hasChopTools() && youngTrees.some(function (o) { return o.alive && dist(px, pz, o.x, o.z) < 9; })) { said.youngTree = true; roosterSay(RT.youngTree); return; }   // v2.0
  roosterContext(dt);   // v2.4: quips and talk-story offers
  if (save.coins !== idleCoins) { idleCoins = save.coins; idleT = 0; rq.idleSaid = false; } else idleT += dt;
  if (idleT > 45 && !rq.idleSaid) rq.idleSaid = roosterQuip('idle');
  if (idleT > 75 && performance.now() - lastHintAt > 60000) roosterSay(roosterHint());
}

/* ============================== v2.4 ROOSTER'S VOICE: island style, quips and talk story ============================== */
// Rooster talks "island style" (Hawaiʻi Pidgin with a little Caribbean Rasta spice) or plain English (Bag › Rooster talks).
// He says a few things on his own at the right moments (sunrise, KaRas, a sapling pulled, mowing, Kins Lei and so on), never
// more than one every 45 seconds and never in scenes or menus, and only when Rooster tips are on. At certain places he offers
// a "Talk story" about Hawaiʻi's history; it plays as cards (with the same style switch) and stays in the Bag to hear again.
var RTK = (STORY && STORY.roosterTalk) || { quips: {}, stories: [], areas: {}, openers: [] };
var rq = { last: -1e9, keyT: {}, opener: 0, offer: null, wear: null, dawnDay: -1, nightDay: -1, near: {}, toldAt: 0 };
function rStyle() { return save.rooster.style === 'plain' ? 'plain' : 'island'; }
function rv(line) { if (!line) return ''; if (typeof line === 'string') return line; return rStyle() === 'plain' ? (line.p || line.i) : (line.i || line.p); }
function rArea(id) { var a = RTK.areas && RTK.areas[id]; return a ? { i: a.i, p: a.p || RT.areas[id] } : RT.areas[id]; }
function rOpener(text) {   // island style: now and then a greeting in front of a plain hint
  if (!RTK || !rq || rStyle() !== 'island' || !RTK.openers || !RTK.openers.length || /^(Eh|Ho|Shoots|Wah|Irie|Bredren|Bok|Cock)/.test(text)) return text;
  rq.opener++; return rq.opener % 2 ? RTK.openers[(rq.opener >> 1) % RTK.openers.length] + text : text;
}
function roosterQuip(key, vars, force) {   // one of his lines for this moment, if he hasn't spoken lately
  var L = RTK.quips && RTK.quips[key], now = performance.now(); if (!L || !L.length || !save.rooster.auto || cs || blocked() || offerOpen()) return false;
  if (!force && (now - rq.last < 45000 || now - lastHintAt < 20000 || now - (rq.keyT[key] || -1e9) < 240000)) return false;
  var n = (save.rooster.q[key] | 0), line = L[n % L.length], t = rv(line);
  if (vars) Object.keys(vars).forEach(function (k) { t = t.split('{' + k + '}').join(vars[k]); });
  save.rooster.q[key] = n + 1; rq.last = now; rq.keyT[key] = now; roosterSay(t, false, true, true); rooster.crow = Math.max(rooster.crow || 0, 0.5); return true;
}
function roosterEvent(key) { if (Math.random() < 0.6) roosterQuip(key); }   // from the game: albizia, coquí, mowing, a beetle
// Talk story: offers, the card viewer, the journal list
function storyById(id) { return (RTK.stories || []).filter(function (s) { return s.id === id; })[0]; }
function storyReady(S, ev) { return !save.rooster.told[S.id] && (!!ev || !S.after || (save.rooster.told[S.after] && performance.now() - rq.toldAt > 60000)); }
function storyHere(S, ev) {
  return (S.at || []).some(function (a) {
    if (ev) return a.event === ev;
    if (a.place) { var p = PLACES[a.place]; return p && p.area === areaAt(px).id && dist(px, pz, p.x, p.z) < (a.r || 16); }
    if (a.marker) { var m = markers.filter(function (q) { return q.id === a.marker; })[0]; return m && m.area === areaAt(px).id && dist(px, pz, m.x, m.z) < (a.r || 20); }
    return false;
  });
}
function offerStory(S) {
  rq.offer = null; rq.near[S.id] = true;
  var key = inputMode === 'pad' ? ' (RB)' : inputMode === 'kbd' ? ' (H)' : '';
  roosterSay(rv(RTK.offer) + ' · ' + S.title + (S.title.indexOf(S.years) < 0 ? ' (' + S.years + ')' : ''), true, true); rsayT = 15;
  rq.offer = { id: S.id, until: performance.now() + 15000 }; rq.last = performance.now();
  var b = $('rsay-go'); b.hidden = false; b.textContent = 'Talk story' + key; rooster.crow = 0.6;
}
function offerOpen() { return !!(rq.offer && performance.now() < rq.offer.until && !$('rsay').hidden); }
function askRooster() { if (offerOpen()) { openRoosterStory(rq.offer.id); return; } roosterSay(roosterHint(), true); }   // H, the Hint button, gamepad RB
function storyCards(S) {
  var cards = [{ kind: 'title', layer: 'Talk story with Rooster · ' + S.years, title: S.title, meta: rStyle() === 'plain' ? 'Plain English' : 'Island style', say: S.title + '.' }];
  S.cards.forEach(function (c) { cards.push({ kind: 'rpara', line: c }); });
  cards.push({ kind: 'end', first: !save.rooster.told[S.id], sources: S.sources || [], kc: 3, rooster: true, say: '' });
  return cards;
}
function openRoosterStory(id) {
  var S = storyById(id); if (!S) return; rq.offer = null; $('rsay-go').hidden = true; $('rsay').hidden = true; rsayT = 0;
  var cards = storyCards(S);
  if (!save.rooster.told[S.id]) { save.rooster.told[S.id] = 1; rq.toldAt = performance.now(); save.coins += 3; persist(); refreshHUD(); }
  lore.rooster = true; openLoreCards(cards, function () { lore.rooster = false; $('lo-style').hidden = true; if (openSet.bag) renderBag(); });
}
function renderRoosterStories() {
  var el = $('bag-rstories'); if (!el) return; el.innerHTML = '';
  var all = RTK.stories || [], told = all.filter(function (s) { return save.rooster.told[s.id]; });
  var h = document.createElement('p'); h.className = 'meta'; var hb = document.createElement('b'); hb.textContent = 'Talk story with Rooster'; h.appendChild(hb);
  h.appendChild(document.createTextNode(' · ' + told.length + ' of ' + all.length + ' stories')); el.appendChild(h);
  var g = document.createElement('div'); g.className = 'lo-journal';
  all.forEach(function (S) {
    if (save.rooster.told[S.id]) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn alt'; b.textContent = S.years + ': ' + S.title; b.addEventListener('click', function () { closeOverlay('bag'); openRoosterStory(S.id); }); g.appendChild(b); }
    else { var p = document.createElement('p'); p.className = 'meta'; p.textContent = S.years + ': Rooster tells this one ' + S.where + '.'; g.appendChild(p); }
  });
  el.appendChild(g);
  var st = $('bag-rstyle'); st.textContent = 'Rooster talks: ' + (rStyle() === 'plain' ? 'Plain English' : 'Island style'); st.setAttribute('aria-pressed', rStyle() === 'island' ? 'true' : 'false');
}
function toggleRStyle() { save.rooster.style = rStyle() === 'plain' ? 'island' : 'plain'; persist(); }
$('bag-rstyle').addEventListener('click', function () { toggleRStyle(); renderRoosterStories(); roosterSay(rStyle() === 'plain' ? 'Okay, plain English from now on.' : 'Shoots! Island style, brah.', true, true); });
$('lo-style').addEventListener('click', function () { toggleRStyle(); renderLoreCard(); });
$('rsay-go').addEventListener('click', function () { if (rq.offer) openRoosterStory(rq.offer.id); });
// What Rooster notices (checked a few times a second from roosterWatch)
function roosterContext(dt) {
  if (cs || blocked()) return;
  var A = areaAt(px).id, now = performance.now(), day = Math.floor(performance.now() / 600000);
  // a story at this place, once you've stepped away and come back if you passed it up
  var S = !crb.on && (RTK.stories || []).filter(function (s) { return storyReady(s) && storyHere(s); })[0];
  (RTK.stories || []).forEach(function (s) { if (rq.near[s.id] && !storyHere(s)) rq.near[s.id] = false; });
  if (S && !rq.near[S.id] && !offerOpen() && now - lastHintAt > 4000) { offerStory(S); return; }
  if (crb.on) return;
  // the time of day
  if (save.tod >= 7 && save.tod < 9 && rq.dawnDay !== day) { if (roosterQuip('dawn')) rq.dawnDay = day; return; }   // (sunrise itself has its own line)
  if (save.tod >= 21 && save.tod < 23 && rq.nightDay !== day) { if (roosterQuip('night')) rq.nightDay = day; return; }
  // what you're wearing
  var w = save.wardrobe.wearing; if (w !== rq.wear) { var was = rq.wear; rq.wear = w; if (was !== null) { if (w === 'kanaka-royal') roosterQuip('mahiole', null, true); else if (w === 'rooster-tee') roosterQuip('tee', null, true); } return; }
  // Kanaka Coin milestones
  var M = [100, 250, 500, 1000, 2000], m = M.filter(function (v) { return save.coins >= v; }).pop() || 0;
  if (m > (save.rooster.kcm | 0)) { if (roosterQuip('coins', { kc: m })) save.rooster.kcm = m; return; }
  // places
  function near(id, r) { var p = PLACES[id]; return p && p.area === A && dist(px, pz, p.x, p.z) < r; }
  if (near('karas', 14)) { roosterQuip('karas'); return; }
  if (near('savyStudio', 14)) { roosterQuip('savy'); return; }
  if (near('kinsLei', 26) && !isNight()) { roosterQuip('kinsLei'); return; }
  if (near('honolii', 40)) { roosterQuip('surf'); return; }
  if (near('kalDigester', 10)) { roosterQuip('digester'); return; }
  if (A === 'kalae' && pz > 170) { roosterQuip('turbines'); return; }
  if (near('honFarm', 30)) { roosterQuip('mongoose'); return; }
  if (save.mana >= 5 && hulaGroups.some(function (g) { return g.area === A && dist(px, pz, g.x, g.z) < 18; })) { roosterQuip('hula'); return; }
}
function roosterPalace() { var S = storyById('queen'); if (S && storyReady(S, 'palace')) setTimeout(function () { if (!cs && !blocked()) offerStory(S); }, 900); }

/* ============================== HONOLIʻI SURF BRIDGE ============================== */
// Dramalani Chicken Run (chicken-run.js): opened at Mamacita's gate in Honokaʻa
function openCoop() {
  if (!window.ChickenRun || !STORY || !STORY.chickenRun) { toast('Dramalani Chicken Run did not load'); return; }
  window.ChickenRun.open({ cfg: STORY.chickenRun, progress: save.coop, perks: { speed: perk('speed') || 1, gather: perk('gather') || 1 }, shirt: (wearing() || {}).shirt,
                           rainbowTail: !!save.coop.cleared.final, onResult: coopResult, onChange: persist,
                           onClose: function () { persist(); refreshHUD(); if (!save.notes.mongoose) pendingNote = 'mongoose'; } });
}
function coopResult(id, r) {
  var C = STORY.chickenRun, D = C.days.filter(function (q) { return q.id === id; })[0] || {}, lines = [];
  if (r.won && !save.coop.paid[id]) {
    save.coop.paid[id] = true; save.coins += D.reward || 0; save.trust = clamp(save.trust + (id === 'final' ? 10 : 3), 0, 100);
    lines.push('First clear: +' + (D.reward || 0) + ' KC' + (id === 'final' ? '.' : ', community trust +3.'));
    if (id === 'final') { applyRainbowTail(); if (C.finalWin) lines.push(C.finalWin); }
  }
  persist(); refreshHUD(); return lines;
}
function openSurf() {
  if (!window.HonoliiSurf || !STORY || !STORY.surf) { toast('Honoliʻi Surf did not load'); return; }
  if (document.exitPointerLock) document.exitPointerLock();
  keys = {}; touch.act = false;
  window.HonoliiSurf.open({ cfg: STORY.surf, progress: save.surf, extraBoards: extraBoards(), rooster: true, shirt: (wearing() || {}).shirt,
                            onResult: surfResult, onClose: function () { persist(); refreshHUD(); storyTick(); } });
}
function surfResult(id, r) {
  var S = STORY.surf.sets.filter(function (q) { return q.id === id; })[0] || {}, lines = [];
  if (r.coins) { save.coins += r.coins; lines.push('+' + r.coins + ' KC from the coins you grabbed.'); }
  if (r.won && !save.surf.paid[id]) { save.surf.paid[id] = true; save.coins += S.reward || 0; save.trust = clamp(save.trust + 3, 0, 100); lines.push('First clear: +' + (S.reward || 0) + ' KC.'); }
  if (r.won && id === 'boss' && !save.story.volcano) { save.story.volcano = true; lines.push('Take the Highway 11 bus from Hilo to the volcano.'); }
  if (r.won && id === 'boss' && r.diff === 'hard' && !save.erupt.on) {   // v1.7: beat Sushi on Hard and Kīlauea erupts
    save.erupt.on = true; erupt.t = 0; erupt.k = 0.6; pendingScene = eruptionScene(); lines.push(ERUPT.surfLine || 'You beat Sushi on Hard! Up the mountain, Kīlauea begins to erupt.');
  }
  persist(); refreshHUD(); return lines;
}

/* ============================== STORY & CUTSCENES ============================== */
function setStep(n) {
  save.story.step = n; persist(); refreshHUD();
  var o = objective(); if (o) { toast(o.toast || 'New objective', true); logMsg('goal', o.toast || 'New objective', o.text); }
}
function talk(id) {
  if (v26Talk(id)) return;   // v2.6 Aunty Clarke in every community
  if (v25Talk(id)) return;   // v2.5 kupuna, Kumu Hōkū, Coach Kimo
  var st = save.story.step, L = (STORY && STORY.lines[id]) || {};
  var swl = stewLine(id); if (swl && !needsTalk(id)) { save.stewHeard[id] = save.stewTier | 0; persist(); return say(id, swl); }   // v2.0: people notice the forest coming back
  if (LORE.storytellers[id] && id !== 'kupuna') return say(id, loreHint(LORE.storytellers[id], npcs[id]));   // v2.2 storytellers
  if (id === 'archivist') { if (st === 0 && save.rr.length >= 2) return talkScene(id, 'afterReading', function () { setStep(1); }); return say(id, st === 0 ? L.before : L.after); }
  if (id === 'kupuna') {
    if (st === 1) {   // v1.7: the kupuna talks about Faith only once the beetles' green waste pile is bagged
      if (save.crb.bagged) return talkScene(id, 'kupuna', function () { setStep(2); });
      if (!save.story.kupunaAsk) return talkScene(id, 'kupunaBeetles', function () { save.story.kupunaAsk = true; persist(); refreshHUD(); toast('New objective'); });
      return say(id, crbWon() ? L.pile : L.beetles);
    }
    if (st >= 2 && markers.some(function (m) { return m.area === 'puna' && !loreOpen(m); })) return say(id, loreHint('puna', npcs.kupuna));   // v2.2: the kupuna knows where the story stones are
    return say(id, st < 1 ? L.before : L.after);
  }
  if (id === 'faith') { if (st === 2) return talkScene(id, 'faith', function () { setStep(3); }); return say(id, st < 2 ? L.before : L.after); }
  if (id === 'kumu') return enterKula();
  if (id === 'jahrun') { if (st === 4) return talkScene(id, 'jahrun', function () { setStep(5); }); return openShop('golden'); }
  if (id === 'savy') { if (!save.sights.savy) { save.sights.savy = true; persist(); return say(id, L.after); } return openMenu('studio'); }
  if (id === 'mason') return talkMason();
  if (id === 'noe') return talkNoe();
  if (id === 'mariell' || id === 'mahi') return talkHula(id);
  if (id === 'kinsley') return talkKins();   // v2.3
  if (id === 'kalani') return talkKalani();   // v2.3 Chapter 4
  if (id === 'connor') { if (!save.zip.met) return talkScene(id, 'zipMeet', function () { save.zip.met = true; persist(); startZip(); }); return say(id, save.zip.best >= 3 ? L.done : L.after); }
}
function needsTalk(id) {
  var st = save.story.step;
  if (v25NeedsTalk(id) || v26NeedsTalk(id)) return true;   // v2.5, v2.6
  return (id === 'archivist' && st === 0 && save.rr.length >= 2) || (id === 'kupuna' && st === 1 && (!save.story.kupunaAsk || save.crb.bagged)) || (id === 'faith' && st === 2) || (id === 'kumu' && !save.kumuMet) || (id === 'jahrun' && st === 4) ||
         (id === 'mason' && !save.mason.met) || (id === 'noe' && (!save.kauhale.met || (save.kauhale.built >= KH.homes && !save.kauhale.done) || (save.kauhale.done && save.story.step === 10))) || (id === 'connor' && !save.zip.met) || (id === 'kinsley' && !save.kins.met && !isNight()) || (id === 'kalani' && !save.ch4.met) || ((id === 'mariell' || id === 'mahi') && (!save.hula.met || (save.hula.opened && !save.lei.got)));
}
// Stand Iziah and the NPC face to face before a conversation
function faceOff(id) {
  var n = npcs[id], d = dist(px, pz, n.x, n.z);
  if (d > 4.5 || d < 2) {
    var ux = d > 0.5 ? (px - n.x) / d : Math.sin(n.face), uz = d > 0.5 ? (pz - n.z) / d : Math.cos(n.face), nx = n.x + ux * 3.2, nz = n.z + uz * 3.2;
    if (walkable(nx, nz)) { px = nx; pz = nz; }
  }
  heading = Math.atan2(n.x - px, n.z - pz); n.face = Math.atan2(px - n.x, pz - n.z); placePlayer();
}
function talkScene(npcId, csId, done) { faceOff(npcId); playCutscene(csId, done, npcId); }
function say(npcId, text) {
  if (!text) return; faceOff(npcId);
  playShots([{ cam: { at: 'npc', from: [1.4, 2.6, 6.4], to: [1.2, 2.4, 5.6], look: [0, 2.1, 0], dur: 1.6 }, who: npcs[npcId].def.name, text: text }], null, npcId, 'line');
}

var cs = null;
function playCutscene(id, done, npcId) {
  var shots = STORY && STORY.cutscenes[id];
  if (!shots) { if (done) done(); return; }
  save.story.seen[id] = true; persist();
  playShots(shots, done, npcId, id);
}
function playShots(shots, done, npcId, id) {
  hOff = 0; vy = 0; anim.air = false;
  cs = { id: id, shots: shots, i: -1, done: done, npc: npcId ? npcs[npcId] : null, npcId: npcId && npcs[npcId] ? npcId : null, t: 0, hold: 0, cam: null };
  cs.ran = {}; cs.replay = id === 'replay';
  if (!cs.replay && shots.some(function (q) { return q.text || q.title; })) { var sk = 's' + (++sceneSeq); sceneMap[sk] = { id: id, shots: shots, npcId: cs.npcId }; sceneKeys.push(sk); if (sceneKeys.length > 12) delete sceneMap[sceneKeys.shift()]; cs.key = sk; }   // v2.7: kept for Replay
  hideShaka();
  keys = {}; touch.act = false; prog = 0; holdObj = null;
  if (document.exitPointerLock) document.exitPointerLock();
  document.body.classList.add('cutscene'); $('cs').style.display = 'block';
  setTimeout(function () { $('cs').classList.add('on'); }, 20);
  nextShot();
}
function anchorFrame(a) {
  if (a === 'player') return { x: px, z: pz, y: groundY(px, pz), a: heading };
  if (a === 'npc' && cs && cs.npc) { var n = cs.npc; return { x: n.x, z: n.z, y: groundY(n.x, n.z), a: Math.atan2(px - n.x, pz - n.z) }; }
  if (a === 'convo' && cs && cs.npc) { var m = cs.npc, mx = (px + m.x) / 2, mz = (pz + m.z) / 2; return { x: mx, z: mz, y: groundY(mx, mz), a: Math.atan2(m.x - px, m.z - pz) + Math.PI / 2 }; }
  var p = PLACES[a]; if (p) return { x: p.x, z: p.z, y: p.y0 != null ? p.y0 : groundY(p.x, p.z), a: p.face };
  return { x: px, z: pz, y: groundY(px, pz), a: heading };
}
function framePoint(F, o) { var f = fwdOf(F.a), r = rightOf(F.a); return { x: F.x + r.x * o[0] + f.x * o[2], y: F.y + o[1], z: F.z + r.z * o[0] + f.z * o[2] }; }
function nextShot() {
  if (!cs) return;
  cs.i++;
  if (cs.i >= cs.shots.length) { endCutscene(); return; }
  var s = cs.shots[cs.i]; cs.t = 0;
  if (s.do && !cs.ran[cs.i]) { cs.ran[cs.i] = 1; runAction(s.do); }   // v2.7: a line read again never repeats its action
  if (!cs) return;
  if (s.dance !== undefined) cs.dance = !!s.dance;
  if (s.cam) { var F = anchorFrame(s.cam.at); cs.cam = { from: framePoint(F, s.cam.from), to: framePoint(F, s.cam.to || s.cam.from), look: framePoint(F, s.cam.look || [0, 1.8, 0]), dur: s.cam.dur || 2 }; }
  if (s.fade === 'out') $('cs-fade').classList.add('black'); else if (s.fade === 'in') $('cs-fade').classList.remove('black');
  var tc = $('cs-title');
  if (s.title) { tc.querySelector('.t').textContent = s.title; tc.querySelector('.s').textContent = s.sub || ''; tc.classList.add('show'); } else tc.classList.remove('show');
  var dl = $('cs-dlg');
  if (s.text) { dl.querySelector('.who').textContent = s.who || ''; dl.classList.toggle('narr', !s.who); dl.querySelector('.txt').textContent = s.text; dl.classList.add('show'); speakLine(s.text, s.who || ''); }   // v2.2 voices
  if (!cs.replay && !cs.seenI) cs.seenI = {};
  if (!cs.replay && !cs.seenI[cs.i]) { cs.seenI[cs.i] = 1; if (s.title) logMsg('title', '', s.title + (s.sub ? ' · ' + s.sub : ''), cs.key); if (s.text) logMsg('line', s.who || '', s.text, cs.key); }   // v2.7 Messages
  var bk = $('cs-back'); if (bk) bk.hidden = !s.text || prevTextShot() < 0;
  else dl.classList.remove('show');
  cs.hold = s.text && s.wait == null ? Infinity : (s.wait != null ? s.wait : (s.fade ? 0.9 : (s.cam ? s.cam.dur || 2 : 1.5)));   // text waits for a tap unless the shot sets its own wait
}
function stepCutscene(dt) {
  if (!cs) return;
  cs.t += dt;
  if (cs.cam) {
    var c = cs.cam, k = smooth(cs.t / c.dur), x = c.from.x + (c.to.x - c.from.x) * k, z = c.from.z + (c.to.z - c.from.z) * k;
    var y = Math.max(c.from.y + (c.to.y - c.from.y) * k, groundY(x, z) + 0.8);
    setCam(x, y, z, c.look.x, c.look.y, c.look.z);
  }
  if (cs.t >= cs.hold) nextShot();
}
function advanceCutscene() {
  if (!cs) return; var s = cs.shots[cs.i];
  if (s && cs.t > (s.text ? 0.3 : 0.6)) nextShot();
}
function prevTextShot() { if (!cs) return -1; for (var j = cs.i - 1; j >= 0; j--) if (cs.shots[j].text) return j; return -1; }
function backCutscene() {   // v2.7: read the line before again (its camera too; its action has already run)
  var j = prevTextShot(); if (j < 0) return false; cs.i = j - 1; nextShot(); return true;
}
function skipCutscene() {
  if (!cs) return;
  for (var j = cs.i + 1; j < cs.shots.length; j++) if (cs.shots[j].do && !cs.ran[j]) { cs.ran[j] = 1; runAction(cs.shots[j].do); }
  endCutscene();
}
function endCutscene() {
  var d = cs && cs.done, who = cs && !cs.replay && cs.npcId; cs = null; manoExit.on = false; stopSpeaking();
  var el = $('cs'); el.classList.remove('on'); el.style.display = 'none';
  $('cs-fade').classList.remove('black'); $('cs-title').classList.remove('show'); $('cs-dlg').classList.remove('show');
  document.body.classList.remove('cutscene');
  Object.keys(npcs).forEach(function (k) { npcs[k].face = npcs[k].home; });
  yaw = heading + Math.PI; pitch = 0.35; persist(); refreshHUD();
  if (d) d();
  if (who) offerShaka(who);   // v1.6: after every conversation, the option to give a shaka
}
function runAction(name) {
  if (ch4Action(name)) return;   // v2.3 Chapter 4
  if (name === 'unlockHilo') { save.story.hilo = true; if (gateBar) gateBar.visible = false; persist(); }
  else if (name === 'toHilo') teleport(PLACES.hiloArrive);
  else if (name === 'toPuna') { var g = PLACES.hiloRoad, q = at(g, 0, 10); teleport({ x: q.x, z: q.z, face: g.face }); }
  else if (name === 'toHonokaa') teleport(PLACES.honArrive);
  else if (name === 'toHiloFrom19') { var hb = PLACES.hiloBus19, hq = at(hb, 0, 3); teleport({ x: hq.x, z: hq.z, face: hb.face }); }
  else if (name === 'chapterComplete') { if (!save.story.chapterDone) { save.story.chapterDone = true; save.coins += 50; persist(); toast('Chapter 1 complete! +50 KC'); } }
  else if (name === 'toVolcano') teleport(PLACES.volArrive);
  else if (name === 'toHiloFrom11') { var b11 = PLACES.hiloBus11, q11 = at(b11, 0, 3); teleport({ x: q11.x, z: q11.z, face: b11.face }); }
  else if (name === 'chapter2Complete') { if (!save.story.ch2Done) { save.story.ch2Done = true; save.coins += 75; save.trust = clamp(save.trust + 10, 0, 100); persist(); toast('Chapter 2 complete! +75 KC'); } if (save.story.step < 10) setStep(10); }
  else if (name === 'restClock') restClock();
  else if (name === 'chapter3Complete') { if (!save.story.ch3Done) { save.story.ch3Done = true; save.coins += VC.doneKC; save.trust = clamp(save.trust + VC.doneTrust, 0, 100); persist(); toast('Chapter 3 complete! +' + VC.doneKC + ' KC'); } if (save.story.step < 14) setStep(14); }
  else if (name === 'giveId') { if (!save.khpaId) { save.khpaId = true; save.silver = Math.max(0, (save.silver | 0) - 2); persist(); refreshHUD(); toast('Paid two silver coins: KHPA bus pass issued (in the game). You can ride any Ko Hawaiʻi Pae ʻĀina bus.'); } }
  else if (name === 'manoExit') { manoExit.on = true; manoExit.t0 = null; }   // v2.0
  else if (name === 'manoGone') { manoExit.on = false; }
  else if (name === 'giveSilver') { if (!save.silverGot) { save.silverGot = true; save.silver = (save.silver | 0) + 2; persist(); refreshHUD(); toast('The kupuna gave you two silver coins. They pay for your KHPA bus pass at the office in Hilo.'); } }   // v2.0
  else if (name === 'eruptNote') { save.erupt.seen = true; persist(); if (!save.notes.eruption) pendingNote = 'eruption'; if (!save.erupt.run || save.erupt.run === 'none') { startEruptRun(ERUPT.runSecs || 150); roosterSay(RT.eruptRun); } }   // v1.9: the eruption run
  else if (name === 'fellTree') fellTree();
  else if (name === 'millTree') millTree();
  else if (name === 'buildHula') buildHula();
  else if (name === 'openHula') openHula();
  else if (name === 'giveLei') { save.lei.got = true; applyLei(); persist(); }
  else if (name === 'offerLei') { save.lei.offered = true; applyLei(); persist(); }
}
$('cs').addEventListener('pointerdown', function (e) { if (e.target.id === 'cs-skip' || e.target.id === 'cs-back') return; e.preventDefault(); advanceCutscene(); });
$('cs-back').addEventListener('click', function (e) { e.stopPropagation(); backCutscene(); });
$('cs-skip').addEventListener('click', function (e) { e.stopPropagation(); skipCutscene(); });

$('start').addEventListener('click', function () {
  closeOverlay('title');
  if (STORY && !save.story.seen.intro) playCutscene('intro', function () { playCutscene('roosterJoin'); });
  else if (STORY && !save.story.seen.roosterJoin) playCutscene('roosterJoin');
  else if (!touch.on && canvas.requestPointerLock) canvas.requestPointerLock();
});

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
  if (w.area !== areaAt(px).id) return 'Your waypoint, ' + w.name + ', is in ' + AREA_NAMES[w.area] + '. Head for the bus stop and ride there.';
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
  if (e.pointerId !== touch.lookId || blocked() || cs) return;
  yaw -= (e.clientX - touch.lx) * 0.006; pitch = clamp(pitch + (e.clientY - touch.ly) * 0.004, -0.2, 1.2); camIdle = 0; touch.lx = e.clientX; touch.ly = e.clientY;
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
    yaw -= rx * 2.6 * dt; pitch = clamp(pitch + ry * 1.6 * dt, -0.2, 1.2); if (Math.abs(rx) > 0.15 || Math.abs(ry) > 0.15) camIdle = 0;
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
  if (save.removed.length === HONU_GOAL) setTimeout(function () { toast('Honu have been seen at Honokaʻa (bus from Hilo, Hwy 19)'); }, 1200);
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
function freezeG(g) { g.updateMatrixWorld(true); g.traverse(function (o) { o.matrixAutoUpdate = false; }); return g; }   // static scenery: no per-frame matrix work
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
    $('menu-layer').textContent = 'Kaimū Farmers Market'; $('menu-h').textContent = 'Rasta Rooster'; $('menu-sub').textContent = 'Ko Hawaiʻi Pae ʻĀina tees and the Rasta Rooster tee';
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
      [['#1b2a4a', -1.2], ['#1b2a4a', -0.4], ['#b3262b', 0.4], ['#1b2a4a', 1.2]].forEach(function (t) { var tee = box(0.6, 0.7, 0.06, new THREE.Color(t[0]).getHex()); tee.position.set(t[1], 1.8, -0.75); st.add(tee); });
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

/* ============================== v2.9 CHAPTER 6 · KAʻAAHI KAU LEWA ============================== */
// After Chapter 5 Aunty Clarke tells you the plan: the four homesteads pool their savings for an electric monorail, but the land comes
// first. Every region gets a nursery table and bare spots for its own native plant (ʻōhiʻa in Puna, māmaki in Hilo, koa in Honokaʻa,
// hāpuʻu in Volcano, ʻaʻaliʻi at Ka Lae). When a homestead region's spots are planted, that homestead pays its share into the fund;
// with all four shares in, the Kaʻaahi Kau Lewa opens: an elevated electric train with a station in every region. Rides are free.
var V9 = (STORY && STORY.v29) || { regions: [], lines: {} }, R9 = [], RAIL = { on: false, phase: '', t: 0 }, carryKind = null;
function v29Norm() { var v = save.v29; if (!v || typeof v !== 'object') v = save.v29 = {}; v.open = !!v.open; v.built = !!v.built; v.fund = v.fund | 0; v.rides = v.rides | 0; ['p', 'paid', 'at'].forEach(function (k) { if (!v[k] || typeof v[k] !== 'object') v[k] = {}; }); }
v29Norm();
function ch6Open() { return !!(save.v26 && save.v26.done); }   // Chapter 6 follows Chapter 5
function v29Goal() { return (V9.share || 100) * V9.regions.filter(function (r) { return r.homestead; }).length; }
function v29Fill(t, o) { t = String(t || ''); Object.keys(o).forEach(function (k) { t = t.split('{' + k + '}').join(o[k]); }); return t; }
function toW9(S, lx, lz) { var c = Math.cos(S.rot), sn = Math.sin(S.rot); return { x: S.x + lx * c + lz * sn, z: S.z - lx * sn + lz * c }; }   // a station group's local x/z to the world
function plantModel(kind) {   // a young native plant, about 2 m when grown
  var g = new THREE.Group(), leaf = 0x3f7a3a;
  function sph(r, c, x, y, z, sx, sy, sz) { var m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat(c)); m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz); g.add(m); return m; }
  function trunk(h, c) { var t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, h, 6), mat(c || 0x5b4028)); t.position.y = h / 2; g.add(t); }
  if (kind === 'ohia') { trunk(2, 0x6b4a32); sph(0.9, leaf, 0, 2.3, 0, 1.2, 0.8, 1.2); for (var i = 0; i < 7; i++) sph(0.17, 0xd2232a, Math.cos(i * 0.9) * 0.85, 2.5 + (i % 2) * 0.3, Math.sin(i * 0.9) * 0.85); }
  else if (kind === 'mamaki') { trunk(0.6); sph(0.7, 0x5c9a4a, 0, 1, 0); sph(0.55, 0x6aa957, 0.45, 1.4, 0.2); sph(0.5, 0x4f8a40, -0.4, 1.3, -0.2); }
  else if (kind === 'koa') { trunk(2.4, 0x7a5a3a); sph(1.1, 0x4f7a3a, 0, 2.7, 0, 1.4, 0.55, 1.2); sph(0.7, 0x56824a, 0.6, 2.4, 0.3, 1.2, 0.5, 1); }
  else if (kind === 'hapuu') { var t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.3, 7), mat(0x5a3e26)); t2.position.y = 0.65; g.add(t2);
    for (var f = 0; f < 8; f++) { var fr = box(0.45, 0.05, 2.2, 0x3f8a3a); fr.position.set(0, 1.35, 0); fr.rotation.set(0.55, f * 0.785, 0); fr.translateZ(1); g.add(fr); } }
  else { sph(0.6, 0x6a8a3a, 0, 0.6, 0, 1.2, 0.9, 1.2); sph(0.45, 0x758f3f, 0.4, 0.8, 0.2); for (var j = 0; j < 6; j++) sph(0.1, 0xb3262b, Math.cos(j) * 0.6, 0.9 + (j % 2) * 0.2, Math.sin(j) * 0.6); }   // ʻaʻaliʻi with its red seed capsules
  return g;
}
function v29Spots(r, A, cx, cz, n, extra) {   // n bare spots in open ground around (cx, cz), off roads, away from busy things and each other
  var B = khBusy({ area: r.id, host: '' }, A).concat(extra || []), out = [];
  for (var rad = 46; rad <= 190 && out.length < n; rad += 8) for (var a = rad * 0.37; a < rad * 0.37 + 6.283 && out.length < n; a += 0.35) {
    var x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad, ok = areaAt(x) === A && walkable(x, z) && groundY(x, z) > 1.5 && !onRoad(x, z, 4);
    for (var b = 0; b < B.length && ok; b++) if (Math.hypot(x - B[b][0], z - B[b][1]) - B[b][2] < 7) ok = false;
    for (var k = 0; k < out.length && ok; k++) if (Math.hypot(x - out[k].x, z - out[k].z) < 18) ok = false;
    if (ok) out.push({ x: x, z: z });
  }
  return out;
}
(function buildChapter6() {
  var used = [];
  V9.regions.forEach(function (r, ri) {
    var A = AREAS[r.id]; if (!A) return;
    var K = r.homestead ? KH6.filter(function (k) { return k.C.id === r.homestead; })[0] : null, home = K ? K.site : r.stationOnly ? PLACES[r.anchor] : PLACES.kalSchool || PLACES[r.anchor];
    if (!home) return;
    var R = { r: r, A: A, spots: [], nursery: null, st: null, home: home };
    if (r.stationOnly) { R9.push(R); return; }   // v3.1 Kona: a station only (no seedlings there)
    // the nursery table by the longhouse (or the Ka Lae Hale Kula)
    var nq = K ? at(home, -16, 32) : at(home, 12, 12), ng = findGround(nq.x, nq.z, function (x, z) { return walkable(x, z) && !onRoad(x, z, 2) && !blockedAt(x, z); });
    var nx = ng[0], nz = ng[1], ny = groundY(nx, nz), tb = new THREE.Group(); tb.position.set(nx, ny, nz); tb.rotation.y = home.face || 0;
    var top = box(2.6, 0.12, 1.2, 0x8a6a45); top.position.y = 0.9; tb.add(top);
    [[-1.15, -0.5], [1.15, -0.5], [-1.15, 0.5], [1.15, 0.5]].forEach(function (q) { var lg = box(0.1, 0.9, 0.1, 0x6b4a2b); lg.position.set(q[0], 0.45, q[1]); tb.add(lg); });
    for (var i = 0; i < 6; i++) { var pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.26, 7), mat(0x8a4a24)); pot.position.set(-1 + (i % 3) * 1, 1.09, i < 3 ? -0.3 : 0.3); tb.add(pot); var sp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), mat(0x4f9a4a)); sp.position.set(pot.position.x, 1.32, pot.position.z); tb.add(sp); }
    var nl = label('Native seedlings · ' + r.plant, 13); nl.position.y = 2.4; tb.add(nl); tb.visible = false; scene.add(tb); colliders.push({ x: nx, z: nz, face: home.face || 0, hw: 1.3, hd: 0.6, r: 1.6 });
    R.nursery = { x: nx, z: nz, g: tb, R: R }; addPlace('n9_' + r.id, r.id, nx - A.ox, nz, home.face || 0); used.push([nx, nz, 4]);
    // the bare spots
    v29Spots(r, A, home.x, home.z, V9.spots || 3, used).forEach(function (q, k) {
      var y = groundY(q.x, q.z) + 0.12, id = 's9_' + r.id + '_' + k, grp = new THREE.Group(); grp.position.set(q.x, y, q.z);
      var disk = new THREE.Mesh(new THREE.CircleGeometry(3.4, 18).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6b5a48 })); grp.add(disk);
      var ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 3.85, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd4af37 })); ring.position.y = 0.04; grp.add(ring);
      var pl = plantModel(r.kind); pl.visible = false; grp.add(pl); grp.visible = false; scene.add(grp);
      var S = { id: id, x: q.x, z: q.z, g: grp, plant: pl, ring: ring, planted: false, R: R }; R.spots.push(S); addPlace(id, r.id, q.x - A.ox, q.z, 0); used.push([q.x, q.z, 6]);
      if ((save.v29.p[r.id] || []).indexOf(id) >= 0) { S.planted = true; pl.visible = true; ring.visible = false; }
    });
    R9.push(R);
  });
  // the stations and the track: a straight elevated beam through each station, pylons every 20 m, the platform on one side
  R9.forEach(function (R) {
    var r = R.r, A = R.A, an = PLACES[r.anchor] || R.home, B = khBusy({ area: r.id, host: '' }, A).concat(used), best = null;
    for (var rad = 40; rad <= 260 && !best; rad += 12) for (var a = 0; a < 6.283 && !best; a += 0.3) {
      var x = an.x + Math.cos(a) * rad, z = an.z + Math.sin(a) * rad, m = 1e9; if (areaAt(x) !== A) continue;
      for (var b = 0; b < B.length; b++) m = Math.min(m, Math.hypot(x - B[b][0], z - B[b][1]) - B[b][2]);
      if (m >= 14 && khRoomy(A, x, z, 14, 7, 4)) best = [x, z];
    }
    if (!best) { var fg = findGround(an.x + 30, an.z + 30, function (x, z) { return khRoomy(A, x, z, 10, 5, 5); }); best = [fg[0], fg[1]]; }
    var L = 160, rot = 0, bestN = -1;
    for (var k = 0; k < 16; k++) {   // the direction with the most pylon spots on clear ground
      var th = k * Math.PI / 16, dx = Math.sin(th), dz = Math.cos(th), nOk = 0;
      for (var s0 = -L; s0 <= L; s0 += 20) { var qx = best[0] + dx * s0, qz = best[1] + dz * s0; if (areaAt(qx) === A && !blockedAt(qx, qz) && !onRoad(qx, qz, 1)) nOk++; }
      if (nOk > bestN) { bestN = nOk; rot = th; }
    }
    var S = { R: R, x: best[0], z: best[1], rot: rot, L: L, y0: groundY(best[0], best[1]), tops: [], g: new THREE.Group(), beam: new THREE.Group(), train: null, amb: { s: 0, phase: 'dwell', t: 2, dir: 1 } };
    S.g.position.set(S.x, 0, S.z); S.g.rotation.y = rot; scene.add(S.g); S.g.add(S.beam);
    for (var s1 = -L; s1 <= L; s1 += 20) { var w = toW9(S, 0, s1), gy = Math.max(0.5, groundY(w.x, w.z)); S.tops.push({ s: s1, gy: gy, y: Math.abs(s1) <= 20 ? S.y0 + 7 : gy + 7 }); }
    for (var sm = 1; sm < S.tops.length - 1; sm++) if (Math.abs(S.tops[sm].s) > 20) S.tops[sm].y = (S.tops[sm - 1].y + S.tops[sm].y * 2 + S.tops[sm + 1].y) / 4;   // smooth the hills
    var pyM = mat(0xd9d4c8), bmM = mat(0xe8e4da);
    S.tops.forEach(function (T, i) {
      if (T.gy > 0.6) { var py = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, T.y - T.gy, 8), pyM); py.position.set(0, T.gy + (T.y - T.gy) / 2 - 0.9, T.s); S.g.add(py); }
      var N = S.tops[i + 1]; if (!N) return; var seg = new THREE.Mesh(new THREE.BoxGeometry(1, 0.9, Math.hypot(20, N.y - T.y) + 0.05), bmM);
      seg.position.set(0, (T.y + N.y) / 2 - 0.45, (T.s + N.s) / 2); seg.rotation.x = -Math.atan2(N.y - T.y, 20); S.beam.add(seg);
    });
    var deckY = S.y0 + 7.3, deck = box(4.2, 0.4, 26, 0xc9c2b2); deck.position.set(3.4, deckY - 0.2, 0); S.g.add(deck);
    [[-11], [0], [11]].forEach(function (q) { var post = box(0.5, deckY - S.y0, 0.5, 0xd9d4c8); post.position.set(4.6, S.y0 + (deckY - S.y0) / 2, q[0]); S.g.add(post); });
    var roofP = box(4.6, 0.25, 22, 0x1fb5a8); roofP.position.set(3.6, deckY + 3.3, 0); S.g.add(roofP);
    [-9, 9].forEach(function (zz) { var cp = box(0.25, 3.3, 0.25, 0xd4af37); cp.position.set(5.4, deckY + 1.65, zz); S.g.add(cp); });
    var ramp = box(2.2, 0.3, Math.hypot(14, deckY - S.y0), 0xb0a894); ramp.position.set(4.6, S.y0 + (deckY - S.y0) / 2, 13 + 7); ramp.rotation.x = Math.atan2(deckY - S.y0, 14); S.g.add(ramp);
    var sl = label('Kaʻaahi Kau Lewa · ' + r.name, 24); sl.position.set(3.6, deckY + 5, 0); S.g.add(sl);
    // the train: three white cars with a teal and gold stripe, straddling the beam
    var tr = new THREE.Group();
    [-7.4, 0, 7.4].forEach(function (cz, ci) {
      var body = box(2.6, 2.3, 7, 0xf4f1e8); body.position.set(0, 1.55, cz); tr.add(body);
      var skirt = box(1.5, 0.9, 6.8, 0x50565e); skirt.position.set(0, 0.1, cz); tr.add(skirt);
      var win = box(2.64, 0.62, 6.1, 0x1b2b44); win.position.set(0, 1.95, cz); tr.add(win);
      var st1 = box(2.66, 0.2, 7, 0x1fb5a8); st1.position.set(0, 1.2, cz); tr.add(st1);
      var st2 = box(2.66, 0.08, 7, 0xd4af37); st2.position.set(0, 1.0, cz); tr.add(st2);
      if (ci !== 1) { var nose = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat(0xf4f1e8)); nose.scale.set(1.3, 1.15, 1.6); nose.position.set(0, 1.5, cz + (ci === 2 ? 3.5 : -3.5)); tr.add(nose); }
    });
    S.g.add(tr); S.train = tr;
    S.exit = toW9(S, 4.6, 29); var ex = findGround(S.exit.x, S.exit.z, function (x, z) { return walkable(x, z) && !blockedAt(x, z); }); S.exit = { x: ex[0], z: ex[1], face: rot + Math.PI };
    addPlace('rail_' + r.id, r.id, S.x - A.ox, S.z, rot); PLACES['rail_' + r.id].y0 = S.y0; PLACES['rail_' + r.id].door = S.exit;
    R.st = S;
  });
})();
function topAt(S, s) { var T = S.tops, i = Math.max(0, Math.min(T.length - 2, Math.floor((s + S.L) / 20))), a = T[i], b = T[i + 1], f = clamp((s - a.s) / 20, 0, 1); return { y: a.y + (b.y - a.y) * f, slope: (b.y - a.y) / 20 }; }
function placeTrain(S, s) { var t = topAt(S, s); S.train.position.set(0, t.y, s); S.train.rotation.x = -Math.atan(t.slope); }
function v29Visuals() {
  var v = save.v29, key = (v.open ? 1 : 0) + ':' + (v.built ? 1 : 0); if (v29Visuals.key === key) return; v29Visuals.key = key;
  R9.forEach(function (R) { if (R.nursery) R.nursery.g.visible = v.open; R.spots.forEach(function (S) { S.g.visible = v.open; }); if (R.st) { R.st.g.visible = R.r.stationOnly ? v.built : v.open || v.built; R.st.beam.visible = v.built; R.st.train.visible = v.built; if (v.built) placeTrain(R.st, 0); } });
}
function spotGrow(S) { var t0 = save.v29.at[S.id]; if (t0 == null) return 1; return clamp(0.35 + 0.65 * ((save.day + save.tod / 24) - t0) / 1.5, 0.35, 1); }
function v29Tick(dt) {
  v29Visuals(); var A = areaAt(px).id;
  R9.forEach(function (R) {
    if (R.r.id !== A) return; R.spots.forEach(function (S) { if (S.planted) { var g = spotGrow(S); S.plant.scale.set(g, g, g); } });
    var S = R.st; if (!S || !save.v29.built || (RAIL.on && (RAIL.S === S))) return;
    var m = S.amb; m.t -= dt;   // the train shuttles: dwell at the station, out to one end, back, out to the other end, back
    if (m.phase === 'dwell') { if (m.t <= 0) { m.phase = 'go'; m.from = m.s; m.to = m.s === 0 ? m.dir * (S.L - 8) : 0; if (m.s !== 0) m.dir = -m.dir; m.t = 0; m.T = Math.abs(m.to - m.from) / ((V9.speed || 30) * 0.6); } }
    else { m.t += dt * 2; var u = clamp(m.t / m.T, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; m.s = m.from + (m.to - m.from) * e; if (u >= 1) { m.s = m.to; m.phase = 'dwell'; m.t = m.s === 0 ? 7 : 2.5; } }
    placeTrain(S, m.s);
  });
}
function regionOf(id) { return R9.filter(function (R) { return R.r.id === id; })[0]; }
function regionDone(R) { return R.spots.length > 0 && R.spots.every(function (S) { return S.planted; }); }
function v29Plant(S) {
  var R = S.R, r = R.r, v = save.v29; if (S.planted || carry <= 0 || carryKind !== r.id) return;
  S.planted = true; S.plant.visible = true; S.ring.visible = false; carry--; if (carry <= 0) carryKind = null; save.v30.cr = carryKind && carry > 0 ? [carryKind, carry] : null;
  (v.p[r.id] = v.p[r.id] || []).push(S.id); v.at[S.id] = save.day + save.tod / 24; if (save.planted.indexOf(S.id) < 0) save.planted.push(S.id);
  save.coins += V9.plantKC || 10; save.trust = clamp(save.trust + 1, 0, 100); toast('Planted a ' + r.plant + ' seedling · +' + (V9.plantKC || 10) + ' KC');
  if (regionDone(R)) {
    save.coins += V9.regionKC || 25; setTimeout(function () { toast(v29Fill(V9.lines.region, { plant: r.plant, name: r.name, kc: V9.regionKC || 25 })); }, 1600);
    if (r.homestead && !v.paid[r.id]) { var K9 = khById(r.homestead); if (!(K9 && v30Share(K9, 3400))) { var H9 = save.v30.h[r.homestead]; setTimeout(function () { toast(v29Fill(V9.lines.shareWait, { name: r.name, kc: V9.share || 100, have: Math.floor(H9 ? H9.fund : 0) })); }, 3400); } }   // v3.0: the share comes from the market
    if (R9.filter(function (R) { return !R.r.stationOnly; }).every(regionDone)) crewBadge('planter');   // v3.1: Kona is a station only
    if (!v.built && v.fund >= v29Goal()) setTimeout(v29Built, 5200);
  }
  persist(); refreshHUD();
}
function v29Built() {
  var v = save.v29; if (v.built) return; v.built = true; save.coins += V9.finalKC || 150; crewBadge('kaaahi'); persist(); v29Visuals(); refreshHUD();
  var R = regionOf(areaAt(px).id) || R9[1] || R9[0], S = R && R.st; if (S) { S.amb = { s: -(S.L - 10), phase: 'go', from: -(S.L - 10), to: 0, t: 0, T: 6, dir: 1 }; }
  var id = S ? 'rail_' + R.r.id : null, shots = [];
  if (id) shots.push({ cam: { at: id, from: [26, 16, -40], to: [20, 12, -14], look: [0, 8, 0], dur: 5 }, title: V9.rail.name, sub: V9.rail.sub, wait: 4.6 });
  (V9.lines.built || []).forEach(function (l) { shots.push({ who: l.who, text: l.text }); });
  playShots(shots, function () { toast(V9.chapter + ' complete! +' + (V9.finalKC || 150) + ' KC · ride free from any station'); }, null, 'railOpen');
}
function v29Meet() { save.v29.open = true; persist(); v29Visuals(); playShots((V9.lines.open || []).map(function (l) { return { who: l.who, text: l.text }; }), function () { setStep(save.story.step); refreshHUD(); }, 'clarkePuna', 'ch6Open'); }
function v29Consider(A, consider) {
  if (!save.v29.open && !save.v29.built) return; var R = regionOf(A.id); if (!R) return; var r = R.r, L9 = V9.lines;
  if (save.v29.open && R.nursery && !(carryKind === r.id && carry >= carryMax())) { var ns9 = nurseryStock(r.id); consider('n9', R.nursery, R.nursery.x, R.nursery.z, 4.5, 0.6, ns9 > 0 ? v29Fill(L9.nursery, { plant: r.plant }) + ' (' + ns9 + ' ready)' : nurseryWait(R), ns9 <= 0); }   // v3.0: the nursery grows them
  var other = carry > 0 && carryKind && carryKind !== r.id ? regionOf(carryKind) : null;
  if (save.v29.open) R.spots.forEach(function (S) { if (!S.planted) consider('s9', S, S.x, S.z, 5, 1.0, carry > 0 && carryKind === r.id ? v29Fill(L9.spot, { plant: r.plant }) : other ? 'You have ' + other.r.plant + ' seedlings for ' + other.r.name + '. This spot needs ' + r.plant + ' from the ' + r.name + ' nursery table' : v29Fill(L9.empty, { plant: r.plant }), !(carry > 0 && carryKind === r.id)); });
  var S9 = R.st; if (S9 && (!r.stationOnly || save.v29.built)) consider('rail', S9, S9.exit.x, S9.exit.z, 6, 0.4, save.v29.built ? 'Hold F to ride the ' + V9.rail.name + ' (free)' : V9.rail.name + ' · ' + r.name + ' station: the homesteads\' fund is ' + save.v29.fund + '/' + v29Goal() + ' KC', !save.v29.built);
}
function v29Act(t) {
  if (t.type === 'n9') {   // v3.0: seedlings come from the nursery's stock
    var R = t.obj.R, id = R.r.id, n9 = save.v30.n[id]; if (!n9 || n9.s <= 0) return true;
    if (carry > 0 && carryKind && carryKind !== id) { var RO = regionOf(carryKind); if (RO && save.v30.n[carryKind]) { save.v30.n[carryKind].s += carry; toast('Your ' + carry + ' ' + RO.r.plant + ' seedlings go back to the ' + RO.r.name + ' nursery'); } carry = 0; }
    if (carryKind !== id) carry = 0;
    var take = Math.min(carryMax() - carry, n9.s); carry += take; carryKind = id; n9.s -= take; save.v30.cr = [id, carry]; persist();
    toast(R.r.plant + ' seedlings: ' + carry + ' to plant' + (n9.s ? ' · ' + n9.s + ' left in the nursery' : ' · the nursery is growing more')); return true; }
  if (t.type === 's9') { v29Plant(t.obj); return true; }
  if (t.type === 'rail') { if (save.v29.built) { v29cur = t.obj; openMenu('rail'); } return true; }
  return false;
}
var v29cur = null;
function v29RailMenu(list) {
  if (menuKind !== 'rail') return false; var from = v29cur;
  $('menu-layer').textContent = V9.rail.name + ' · ' + (from ? from.R.r.name : '') + ' station'; $('menu-h').textContent = 'Where to?'; $('menu-sub').textContent = V9.rail.sub;
  $('menu-foot').textContent = 'Free: the four homesteads paid for it. Electric (uila) and elevated (kau lewa).';
  R9.forEach(function (R) { if (!R.st || R.st === from) return; list.appendChild(menuRow('Ride to ' + R.r.name, R.r.stationOnly ? R.r.name + ' station · kayaking, sailing, go-karts and fishing' : R.r.name + ' station · ' + R.r.plant + ' country', '', 'Ride', false, function () { closeOverlay('menu'); menuKind = null; railRide(from, R.st); }, 'data-rail', R.r.id)); });
  return true;
}
// a ride: the train leaves the station and zips to the end of the line, a quick fade, then it glides into the other station
function railRide(from, to) {
  if (!from || !to || RAIL.on) return; RAIL = { on: true, phase: 'depart', t: 0, S: from, to: to, T: 4.6 }; save.v29.rides++;
  player.visible = false; if (rooster && rooster.g) rooster.g.visible = false; keys = {}; prog = 0; holdObj = null; placeTrain(from, 0); railHum(0.4);
}
function railHum(dur) { var a = window.__gameAudio && window.__gameAudio(); if (!a || a.state !== 'running') return; try { var o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime; o.type = 'sawtooth'; o.frequency.setValueAtTime(90, t0); o.frequency.exponentialRampToValueAtTime(420, t0 + dur * 6); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.03, t0 + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 6 + 0.3); o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur * 6 + 0.4); } catch (e) {} }
function railCam(S, s) {
  var t = topAt(S, s), w = toW9(S, 0, s), d = { x: Math.sin(S.rot), z: Math.cos(S.rot) }, back = RAIL.phase === 'depart' ? 1 : 1, sx = Math.cos(S.rot), sz = -Math.sin(S.rot);
  setCam(w.x - d.x * 18 * back + sx * 7, t.y + 7, w.z - d.z * 18 * back + sz * 7, w.x + d.x * 10, t.y + 1.5, w.z + d.z * 10);
}
function railTick(dt) {
  var R = RAIL; R.t += dt; var S = R.S, u = clamp(R.t / R.T, 0, 1);
  if (R.phase === 'depart') { var s = (S.L - 6) * u * u; placeTrain(S, s); railCam(S, s); if (u > 0.82) $('rail-fade').classList.add('on');
    if (u >= 1) { R.phase = 'switch'; R.t = 0; S.amb = { s: 0, phase: 'dwell', t: 3, dir: 1 }; placeTrain(S, 0); teleport(R.to.exit); R.S = R.to; } return; }
  if (R.phase === 'switch') { placeTrain(R.S, -(R.S.L - 6)); railCam(R.S, -(R.S.L - 6)); if (R.t > 0.35) { R.phase = 'arrive'; R.t = 0; $('rail-fade').classList.remove('on'); } return; }
  if (R.phase === 'arrive') { var s2 = -(R.S.L - 6) * (1 - u) * (1 - u); placeTrain(R.S, s2); railCam(R.S, s2);
    if (u >= 1) { R.on = false; R.S.amb = { s: 0, phase: 'dwell', t: 6, dir: 1 }; player.visible = true; if (rooster && rooster.g) rooster.g.visible = true; toast(V9.rail.name + ': ' + R.S.R.r.name + ' station'); persist(); refreshHUD(); } }
}
function ch6Objective() {
  if (!ch6Open()) return null; var v = save.v29, ch = V9.chapter, A = areaAt(px).id;
  if (!v.open) return { id: 'ch6meet', ch: ch, toast: 'Chapter 6', text: 'Talk to Aunty Clarke at the Puna kauhale: the homesteads have a plan for their savings', target: A === 'puna' ? 'clarkePuna' : null };
  var prog9 = R9.filter(function (R) { return R.r.homestead; }).map(function (R) { var h = save.v30.h[R.r.id]; return R.r.name + ' ' + R.spots.filter(function (S) { return S.planted; }).length + '/' + R.spots.length + (v.paid[R.r.id] ? ' ✓' : ' · ' + Math.floor(h ? h.fund : 0) + ' KC'); }).join(' · ');
  if (!v.built) {   // v3.0: seedlings from each nursery, and the share from the market
    var R = regionOf(A), tgt = null;
    if (R && R.r.homestead && !v.paid[R.r.id]) {
      if (!regionDone(R)) { if (carry > 0 && carryKind === R.r.id) { var nx = R.spots.filter(function (S) { return !S.planted; }).sort(function (a, b) { return dist(px, pz, a.x, a.z) - dist(px, pz, b.x, b.z); })[0]; tgt = nx ? nx.id : null; } else if (nurseryStock(R.r.id) > 0) tgt = 'n9_' + R.r.id; }
      if (!tgt) tgt = v30Next(R.r.homestead);
    }
    return { id: 'ch6plant', ch: ch, toast: 'New objective', text: 'Plant native seedlings from each nursery and grow food for the market: a homestead pays its ' + (V9.share || 100) + ' KC share once its seedlings are in (' + prog9 + ')', target: tgt }; }
  var kl = regionOf('kalae'), more = kl && !regionDone(kl) ? ' Ka Lae still needs its ʻaʻaliʻi.' : '';
  var KK = khById('kona');   // v3.1: Kona and its kauhale
  if (KK && !(save.kona && save.kona.visited)) return { id: 'konaGo', ch: 'Kona', toast: 'New objective', text: 'Ride the ' + V9.rail.name + ' to Kona: kayaking, sailing, go-karts, fishing, and a new kauhale', target: null };
  if (KK && !khState('kona').lesson) { var ks = khStep(KK, A); return { id: 'konaKh', ch: 'Kona', toast: 'New objective', text: 'Kona kauhale · ' + ks.text, target: ks.target }; }
  return { id: 'ch6done', ch: ch, text: ch + ' complete: the monorail runs up and down the island. Ride it free from any station.' + more, target: null };
}
function v29Missions(out) {
  if (!ch6Open()) return; var v = save.v29;
  out.push({ text: V9.rail.name + ': fund ' + v.fund + '/' + v29Goal() + ' KC · native seedlings ' + R9.filter(function (R) { return !R.r.stationOnly; }).map(function (R) { return R.r.name + ' ' + R.spots.filter(function (S) { return S.planted; }).length + '/' + R.spots.length + (save.v29.open ? ' (' + nurseryStock(R.r.id) + ' in the nursery)' : ''); }).join(' · '), done: v.built && R9.every(regionDone) });
}
function v29Zone(x, z) { var A = areaAt(x).id, R = regionOf(A); if (!R || !R.st || !(save.v29.open || save.v29.built) || (R.r.stationOnly && !save.v29.built)) return null; return dist(x, z, R.st.x, R.st.z) < 26 ? AREAS[A].name + ' · ' + V9.rail.name + ' station' : null; }

/* ============================== v2.8 KHPA OFFICE SERVICES & THE TREASURY WINDOW ============================== */
// After Chapter 2 the KHPA Office counter on Keawe St offers Registration & Licensing: the identification certificate (your bus
// pass), a motor vehicle operator's certificate and a vehicle registration (together they put a motor on your mower), a vessel
// registration (Uncle Kalani's canoe: reef dives pay more), vital records (the moa registry: more gym XP), business registration,
// the KHPA Wallet in your Bag, and the Treasury window, where Kanaka Coin buys silver coins (a few a day). All game services.
var V28 = (STORY && STORY.v28) || { services: {}, exchange: { kc: 30, perDay: 3 }, bizKC: 25 };
function svcNorm() { if (!save.svc || typeof save.svc !== 'object') save.svc = {}; if (!save.svc.days || typeof save.svc.days !== 'object') save.svc.days = {}; ['seen', 'op', 'veh', 'ves', 'moaReg', 'wallet'].forEach(function (k) { save.svc[k] = !!save.svc[k]; }); save.svc.exDay = save.svc.exDay == null ? -1 : save.svc.exDay | 0; save.svc.exN = save.svc.exN | 0; }
svcNorm();
function ch2Past() { var st = save.story; return !!(st.ch2Done || st.ch3Done || st.kupunaAsk || (save.ch4 && save.ch4.met) || (save.v25 && save.v25.sustain)); }   // saves from before the flag count too
if (!save.story.ch2Done && ch2Past()) save.story.ch2Done = true;
function officeDoorText() { return 'Hold F to go into the KHPA Office' + (save.story.step === 5 ? ' (your ID and bus pass)' : ch2Past() ? ': Registration & Licensing, the Minister, the Attorney General' : ''); }   // v3.4
function officeDoorTextOld() { return save.story.step === 5 ? 'Hold F to visit the KHPA Office' : ch2Past() ? 'Hold F for the KHPA Office: Registration & Licensing, certificates, the Treasury window' : (save.ch4.mower || (save.silver | 0) > 0) ? 'Hold F for the KHPA Office: Registration & Licensing' : 'Hold F to visit the KHPA Office'; }
function motorMower() { return !!(save.svc && save.svc.op && save.svc.veh && save.ch4.mower); }
function svcBuy(id) {
  var S = (V28.services || {})[id]; if (!S || save.svc[id]) return; var price = S.price | 0;
  if (save.coins < price) { toast(S.name + ': ' + price + ' KC'); return; }
  save.coins -= price; save.svc[id] = true; if (!save.svc.days || typeof save.svc.days !== 'object') save.svc.days = {}; save.svc.days[id] = save.day | 0; persist(); refreshHUD(); renderMenu();
  toast(S.name + ': issued (in the game)' + (id === 'veh' || id === 'op' ? (motorMower() ? ' · your mower has a motor now' : '') : ''));
  if ((id === 'op' || id === 'veh') && motorMower()) roosterSay({ i: 'Ho, da mower get one motor now! Walking speed an\' one wider cut. Shoots!', p: 'The mower has a motor now: walking speed and a wider cut!' }, true, true);
  focusMenu('[data-svc="' + id + '"]');
}
function exchangeLeft() { var E = V28.exchange || { perDay: 3 }; return (save.svc.exDay === (save.day | 0) ? Math.max(0, (E.perDay | 0) - save.svc.exN) : (E.perDay | 0)); }
function silverExchange() {
  var E = V28.exchange || { kc: 30, perDay: 3 }; if (exchangeLeft() <= 0) { toast('The Treasury window is closed for today. Come back tomorrow.'); return; }
  if (save.coins < E.kc) { toast('One silver coin costs ' + E.kc + ' KC at the Treasury window'); return; }
  if (save.svc.exDay !== (save.day | 0)) { save.svc.exDay = save.day | 0; save.svc.exN = 0; }
  save.coins -= E.kc; save.silver = (save.silver | 0) + 1; save.svc.exN++; persist(); refreshHUD(); renderMenu(); toast('+1 silver coin for ' + E.kc + ' KC (Treasury window, in the game)'); focusMenu('[data-svc="ex"]');
}
function v28RenderMenu(list) {
  if (menuKind !== 'khpa') return false;
  var SV = V28.services || {}, sv = save.svc; if (!sv.seen) { sv.seen = true; persist(); }
  $('menu-layer').textContent = 'KHPA Office · Keawe St'; $('menu-h').textContent = 'Registration & Licensing'; $('menu-sub').textContent = 'Certificates, registrations, records and the Treasury window';
  $('menu-foot').textContent = (V28.note || '') + ' You have ' + save.coins + ' KC and ' + silverText(save.silver | 0) + '.';
  list.appendChild(menuRow('Identification Certificate', save.khpaId ? 'Issued: your KHPA ID and bus pass.' : 'Issued with your bus pass in Chapter 1.', save.khpaId ? 'In your Bag' : '', null));
  ['op', 'veh', 'ves', 'moaReg'].forEach(function (id) { var S = SV[id]; if (!S) return; var have = sv[id];
    list.appendChild(menuRow(S.name + (have ? '' : ' · ' + S.price + ' KC'), S.desc, have ? 'Issued ✓' + (id === 'veh' && !save.ch4.mower ? ' (you get the mower from Uncle Kalani at Ka Lae)' : '') : '', have ? 'View certificate' : 'Apply', !have && save.coins < S.price, function () { if (save.svc[id]) openCert(id); else svcBuy(id); }, 'data-svc', id)); });
  list.appendChild(menuRow('Business Registration · Merchandise License', bizOk() ? save.biz.name + ': certificate in order.' : 'File your Hale business paperwork: ' + silverText(V5B.feeSilver || 1) + ' or ' + (V28.bizKC || 25) + ' KC.', '', bizOk() ? 'View certificate' : 'File', false, function () { if (bizOk()) openCert('biz'); else openMenu('biz'); }, 'data-svc', 'biz'));
  var W = SV.wallet || { name: 'KHPA Wallet', desc: '' };
  list.appendChild(menuRow(W.name + (sv.wallet ? '' : ' · free'), W.desc, sv.wallet ? 'In your Bag ✓' : '', sv.wallet ? 'Set up' : 'Set it up', sv.wallet, function () { svcBuy('wallet'); }, 'data-svc', 'wallet'));
  var E = V28.exchange || { kc: 30, perDay: 3 }, left = exchangeLeft();
  list.appendChild(menuRow('Treasury window · 1 silver coin for ' + E.kc + ' KC', 'Silver is scarce: trade Kanaka Coin for silver, up to ' + E.perDay + ' a day. ' + left + ' left today.', '', 'Trade ' + E.kc + ' KC', left <= 0 || save.coins < E.kc, silverExchange, 'data-svc', 'ex'));
  return true;
}
function v28Act(t) { if (t.type === 'officeSvc') { openMenu('khpa'); return true; } return false; }
function v28Missions(out) { if (ch2Past() && !save.svc.seen) out.push({ text: 'KHPA Office on Keawe St, Hilo: new Registration & Licensing services and the Treasury window (silver for KC)', done: false }); }
function walletLine() {
  if (!save.svc || !save.svc.wallet) return ''; var SV = V28.services || {}, c = [];
  if (save.khpaId) c.push('Identification Certificate'); ['op', 'veh', 'ves', 'moaReg'].forEach(function (id) { if (save.svc[id] && SV[id]) c.push(SV[id].name); }); if (bizOk()) c.push('Business Registration (' + save.biz.name + ')');
  return 'KHPA Wallet: ' + (c.length ? c.join(' · ') : 'no certificates yet');
}
function v28Tick() { if (mow) mow.swath = motorMower() ? 1.35 : 0.9; if (popo.pending && !openSet.menu && !cs) popoEnd(); }

/* ---- v2.8: KHPA certificates with the gold seal, and sharing aloha with the popo ---- */
// Certificates look like the KHPA license paper: the heading, License No., Non-Transferable, Issue Date, Valid To, Company, Business
// Activity, GRANTED, the signature line and a gold seal. Every one says it is a game certificate, not a real license, and there is
// no print or download.
var CERT = { list: [], i: 0 };
function certNo(id) { var h = 2166136261, k = id + '|' + (save.biz.name || 'Iziah'); for (var i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 16777619); } return 'KHPA-G-' + (1000 + ((h >>> 0) % 9000)); }
function certList() {
  var C = V28.certs || {}, L = [], days = (save.svc && save.svc.days) || {};
  if (bizOk()) L.push({ id: 'biz', title: (C.biz || {}).title || 'Merchandise License', holderL: 'Company:', holder: save.biz.name, whatL: 'For Business Activity of:', what: (C.biz || {}).what || 'Lawn care, mulch, methane and greens', day: save.biz.day | 0 });
  ['op', 'veh', 'ves', 'moaReg'].forEach(function (id) { if (save.svc && save.svc[id] && C[id]) L.push({ id: id, title: C[id].title, holderL: 'Holder:', holder: 'Iziah' + (save.crew && save.crew.nick ? ' (' + save.crew.nick + ')' : ''), whatL: 'For:', what: C[id].what, day: days[id] != null ? days[id] | 0 : save.day | 0 }); });
  return L;
}
function sealSVG() {   // a gold starburst seal with the KHPA seal in the middle
  var pts = [], n = 28; for (var i = 0; i < n * 2; i++) { var a = i / (n * 2) * 6.2832, r = i % 2 ? 88 : 100; pts.push((100 + Math.cos(a) * r).toFixed(1) + ',' + (100 + Math.sin(a) * r).toFixed(1)); }
  var logo = ART.logo ? '<image href="' + ART.logo.uri + '" x="58" y="58" width="84" height="84"/>' : '';
  return '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Gold seal of the KHPA Office"><defs><radialGradient id="sg" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff1a8"/><stop offset=".45" stop-color="#e2b93b"/><stop offset="1" stop-color="#9c7414"/></radialGradient>' +
    '<path id="sp" d="M100,100 m-66,0 a66,66 0 1,1 132,0 a66,66 0 1,1 -132,0"/></defs><polygon points="' + pts.join(' ') + '" fill="url(#sg)" stroke="#8a6410" stroke-width="2"/>' +
    '<circle cx="100" cy="100" r="76" fill="none" stroke="#fff3c4" stroke-width="2"/><circle cx="100" cy="100" r="56" fill="#f7e7b0" stroke="#8a6410" stroke-width="2"/>' + logo +
    '<text font-family="Georgia, serif" font-size="13" font-weight="700" fill="#5a420c" letter-spacing="1.5"><textPath href="#sp">KO HAWAIʻI PAE ʻĀINA · KHPA OFFICE · </textPath></text></svg>';
}
function renderCert() {
  var c = CERT.list[CERT.i], C = V28.certs || {}; if (!c) return;
  $('cert-head').textContent = C.head || 'Kingdom of the Hawaiian Islands'; $('cert-dept').textContent = C.dept || 'Department of Interior';
  $('cert-no').textContent = certNo(c.id); $('cert-title').textContent = c.title; $('cert-date').textContent = dayName(c.day) + ', game day ' + (c.day + 1);
  $('cert-valid').textContent = 'While you play'; $('cert-holder-l').textContent = c.holderL; $('cert-holder').textContent = c.holder; $('cert-what-l').textContent = c.whatL; $('cert-what').textContent = c.what;
  $('cert-issuer').textContent = C.issuer || 'KHPA Office'; $('cert-gnote').textContent = C.note || 'A game certificate. Not a real license.';
  var wm = $('cert-wm'); if (ART.logo) { wm.src = ART.logo.uri; wm.hidden = false; } else wm.hidden = true;
  if (!$('cert-seal').firstChild) $('cert-seal').innerHTML = sealSVG();
  $('cert-count').textContent = CERT.list.length > 1 ? (CERT.i + 1) + ' of ' + CERT.list.length : '';
  $('cert-prev').hidden = $('cert-next').hidden = CERT.list.length < 2;
  $('cert-paper').setAttribute('aria-label', c.title + ', game certificate, ' + c.holder);
}
function openCert(id) {
  CERT.list = certList(); if (!CERT.list.length) { toast('No KHPA certificates yet. The KHPA Office is on Keawe St in Hilo.'); return; }
  var i = 0; CERT.list.forEach(function (c, k) { if (c.id === id) i = k; }); CERT.i = i;
  if (openSet.bag) closeOverlay('bag'); if (openSet.menu) { closeOverlay('menu'); menuKind = null; }
  openOverlay('cert'); renderCert(); setTimeout(function () { $('cert-close').focus(); }, 30);
}
$('cert-close').addEventListener('click', function () { closeOverlay('cert'); });
$('cert-prev').addEventListener('click', function () { CERT.i = (CERT.i - 1 + CERT.list.length) % CERT.list.length; renderCert(); });
$('cert-next').addEventListener('click', function () { CERT.i = (CERT.i + 1) % CERT.list.length; renderCert(); });
if ($('bag-certs')) $('bag-certs').addEventListener('click', function () { openCert(); });
function certBagRender() { var b = $('bag-certs'); if (b) { var n = certList().length; b.hidden = !n; b.textContent = 'My KHPA certificates (' + n + ')'; } }
// The popo stop: once they have said their piece, welcome them to Ko Hawaiʻi Pae ʻĀina and share aloha (or say a hui hou).
function popoChoice(g, taken) { popo.pending = { g: g, taken: taken | 0 }; openMenu('popo'); }
function popoEnd() { var P = popo.pending; popo.pending = null; if (P && P.g) P.g.visible = false; popo.on = false; refreshHUD(); }
function popoAloha() {
  var Pd = popo.pending; if (!Pd) return; closeOverlay('menu'); menuKind = null;
  var A = V28.aloha || {}, day = save.day | 0, taxes = save.biz.taxDay === day ? save.biz.taxToday | 0 : 0, can = Math.min(A.max || 3, Pd.taken + taxes), back = 0, gift = 0;
  var tb = clamp(save.trust | 0, 0, 100) / 250, roll = Math.random();
  if (can > 0) { if (roll < (A.chance == null ? 0.4 : A.chance) + tb) back = can; } else if (roll < (A.giftChance == null ? 0.25 : A.giftChance) + tb) gift = 1;
  save.biz.aloha = (save.biz.aloha | 0) + 1; save.trust = clamp(save.trust + 1, 0, 100);
  var lines = [{ cam: { at: 'player', from: [1.8, 2.4, 4.6], to: [1.4, 2.3, 4.0], look: [0, 2.1, 0], dur: 2 }, who: 'Iziah', text: A.welcome || 'Aloha! Welcome to our country.' }, { who: 'Rooster', text: A.rooster || 'Aloha!' }];
  if (back) { var fromTax = Math.max(0, back - Pd.taken); save.silver = (save.silver | 0) + back; save.biz.back = (save.biz.back | 0) + back; if (fromTax) save.biz.taxToday = Math.max(0, taxes - fromTax); lines.push({ who: 'Popo', text: A.back || 'Keep um.' }); }
  else if (gift) { save.silver = (save.silver | 0) + 1; save.biz.back = (save.biz.back | 0) + 1; lines.push({ who: 'Popo', text: A.gift || 'Here, one silver.' }); }
  else lines.push({ who: 'Popo', text: A.thanks || 'Mahalo fo\' da aloha.' });
  persist(); refreshHUD();
  playShots(lines, function () { popoEnd(); if (back || gift) toast('+' + silverText(back || 1) + ' from the popo · aloha goes a long way (in the game)'); else toast(A.bye || 'A hui hou! The popo drive off.'); }, null, 'popoAloha');
}
function popoBye() { if (!popo.pending) return; closeOverlay('menu'); menuKind = null; popoEnd(); toast(((V28.aloha || {}).bye) || 'A hui hou! The popo drive off.'); }
function v28PopoMenu(list) {
  if (menuKind !== 'popo') return false; var A = V28.aloha || {};
  $('menu-layer').textContent = 'On the road'; $('menu-h').textContent = 'The popo stopped by'; $('menu-sub').textContent = A.ask || 'Share aloha?';
  $('menu-foot').textContent = 'Game fiction. Aloha is always a good start.';
  list.appendChild(menuRow('Share aloha', 'Welcome them to Ko Hawaiʻi Pae ʻĀina with a shaka and a smile.', '', 'Share aloha', false, popoAloha, 'data-popo', 'aloha'));
  list.appendChild(menuRow('A hui hou', 'Say goodbye and keep going.', '', 'A hui hou', false, popoBye, 'data-popo', 'bye'));
  return true;
}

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

/* ============================== v2.7 PAUSE & MESSAGES ============================== */
// Pause (P or the HUD button) stops the world, the clock, the music, the voices and the toasts; Messages (L) lists everything said
// lately, newest first, and any story scene in it can be watched again (its actions never run twice). The game pauses itself when
// the page is hidden (switching apps on the iPad), so nothing happens while you are away.
function setPaused(on) {
  on = !!on; if (on === gamePaused) return; gamePaused = on;
  document.body.classList.toggle('paused', on);
  if (on) { keys = {}; touch.act = false; prog = 0; holdObj = null; jumpHeld = false; openOverlay('pause'); try { if (gAudio && gAudio.state === 'running') gAudio.suspend(); } catch (e) {} try { if (window.speechSynthesis) speechSynthesis.pause(); } catch (e) {} setTimeout(function () { var b = $('pause-go'); if (b) b.focus(); }, 30); }
  else { closeOverlay('pause'); try { if (gAudio && gAudio.state === 'suspended') gAudio.resume(); } catch (e) {} try { if (window.speechSynthesis) speechSynthesis.resume(); } catch (e) {} last = performance.now(); }
  var pb = $('btn-pause'); if (pb) { pb.setAttribute('aria-pressed', on ? 'true' : 'false'); pb.textContent = on ? 'Paused' : 'Pause'; }
}
function canPause() { return !openSet.title && !cs && !zip.on && !heli.on && !hd.on && !chop.on && !kulaOpen() && !surfOpen() && !coopOpen() && !coquiOpen() && !kinsOpen() && !v25Open(); }
function togglePause() { if (gamePaused) setPaused(false); else if (canPause()) setPaused(true); }
function renderLog() {
  var ol = $('ml-list'); ol.innerHTML = ''; $('ml-empty').hidden = msgLog.length > 0;
  var shown = {};
  for (var i = msgLog.length - 1; i >= 0; i--) {
    var m = msgLog[i], li = document.createElement('li'); li.className = m.kind;
    if (m.at) { var a = document.createElement('span'); a.className = 'ml-at'; a.textContent = m.at; li.appendChild(a); }
    if (m.who) { var w = document.createElement('span'); w.className = 'ml-who'; w.textContent = m.who + (m.kind === 'goal' ? ':' : ''); li.appendChild(w); }
    li.appendChild(document.createTextNode(m.text));
    if (m.scene && sceneMap[m.scene] && !shown[m.scene] && (i === 0 || msgLog[i - 1].scene !== m.scene)) {   // one Replay button, on the first line of each scene
      shown[m.scene] = 1; var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = 'Watch this scene again';
      b.setAttribute('data-scene', m.scene); b.addEventListener('click', function () { replayScene(this.getAttribute('data-scene')); }); li.appendChild(document.createElement('br')); li.appendChild(b);
    }
    ol.appendChild(li);
  }
}
function openLog() { if (openSet.title || cs) return; msgUnread = 0; msgBadge(); renderLog(); openOverlay('msglog'); setTimeout(function () { var c = $('ml-close'); if (c) c.focus(); }, 30); }
function closeLog() { closeOverlay('msglog'); }
function replayScene(key) {
  var S = sceneMap[key || sceneKeys[sceneKeys.length - 1]]; if (!S || cs) return false;
  if (openSet.msglog) closeLog(); if (gamePaused) setPaused(false);
  if (blocked()) return false;
  var shots = S.shots.filter(function (q) { return q.text || q.title || q.cam || q.fade; }).map(function (q) { var o = {}; for (var k in q) if (k !== 'do') o[k] = q[k]; return o; });   // action-only shots are left out
  playShots(shots, null, S.npcId && npcs[S.npcId] ? S.npcId : null, 'replay'); return true;
}
$('btn-pause').addEventListener('click', togglePause);
$('btn-log').addEventListener('click', openLog);
$('pause-go').addEventListener('click', function () { setPaused(false); });
$('pause-log').addEventListener('click', function () { closeOverlay('pause'); openLog(); });
$('pause-replay').addEventListener('click', function () { replayScene(); });
$('ml-close').addEventListener('click', function () { closeLog(); if (gamePaused) openOverlay('pause'); });
document.addEventListener('visibilitychange', function () { if (document.hidden && !gamePaused && canPause() && !blocked()) setPaused(true); });
function v27Keys(e) {   // returns true when the key was used here
  if (e.repeat) return false;
  if (openSet.msglog) { if (e.code === 'Escape' || e.code === 'KeyL') { e.preventDefault(); $('ml-close').click(); } return true; }
  if (gamePaused) { if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); setPaused(false); } else if (e.code === 'KeyL') { e.preventDefault(); $('pause-log').click(); } return true; }
  if (e.code === 'KeyP' && canPause() && !blocked()) { e.preventDefault(); setPaused(true); return true; }
  if (e.code === 'KeyL' && !cs && canPause() && !blocked()) { e.preventDefault(); openLog(); return true; }
  return false;
}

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
  list.appendChild(menuRow('Moa Fight · practice', 'Pick any moa you have and practise against the CPU. No rewards, no pressure.', mfRoster().length + ' moa', 'Practice', false, function () { mfStart('practice'); }, 'data-mf', 'practice'));
  if (L > 1) list.appendChild(menuRow('Make Big Moku easier', 'Coach Kimo turns Big Moku down a level (to ' + (L - 1) + '). Beat it to go back up.', '', 'Easier', false, function () { f.lvl = Math.max(1, f.lvl - 1); persist(); renderMenu(); focusMenu('[data-mf="easier"]'); }, 'data-mf', 'easier'));
  list.appendChild(menuRow('Classic Moa Smash', 'The turn-based battles: Attack, Block or Super each turn, the four trainers and the KC power-up stand.', save.moa.badge ? 'Hilo Feather ✓' : '', 'Play Classic', false, function () { closeOverlay('menu'); menuKind = null; _openGymClassic(); }, 'data-mf', 'classic'));
  return true;
}
var _v26RenderMenu32 = v26RenderMenu; v26RenderMenu = function (list) { if (menuKind === 'moaPick') return mfMenu(list); return _v26RenderMenu32(list); };
function mfStart(mode) {
  closeOverlay('menu'); menuKind = null; keys = {}; if (document.exitPointerLock) document.exitPointerLock();
  var R = mfRoster(), me = mode === 'gym' ? 'rooster' : (R.indexOf(save.moa.pick) >= 0 ? save.moa.pick : 'rooster');
  MoaFight.open({ cfg: MFC, mode: mode, me: me, foe: 'bigMoku', cpuLevel: mode === 'gym' ? save.mf.lvl : (MFC.practiceLvl || 3), foeTrainer: mode === 'gym' ? 'Coach Kimo · level ' + save.mf.lvl : 'practice', roster: R,
    title: mode === 'gym' ? 'Moa Fight · Hilo Moa Gym' : 'Moa Fight · practice', onResult: mfResult, onClose: function () { keys = {}; persist(); refreshHUD(); } });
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
  var bid = Math.random().toString(36).slice(2, 10), moa = mfPick(); mfNet.ask = { to: id, bid: bid, t: t, moa: moa };
  roomSend('mf', { k: 'ask', to: id, bid: bid, moa: moa, ver: mfVer() }); toast('You asked ' + room.peers[id].nick + ' for a Moa Fight');
}
function mfInvite(q, p) {
  var el = $('moa-invite'), busy = !el || mfOpen() || (window.MoaBattle && MoaBattle.isOpen()) || !el.hidden || !window.MoaFight;
  if (busy || p.ver !== mfVer()) { roomSend('mf', { k: 'no', to: p.id, bid: p.bid, why: !busy ? 'ver' : 'busy' }); return; }
  invKind = 'mf'; mfNet.inv = { from: p.id, bid: p.bid, moa: String(p.moa || ''), t: performance.now() };
  $('moa-inv-t').textContent = q.nick + ' wants a Moa Fight (real-time)!'; el.hidden = false; setTimeout(function () { $('moa-inv-yes').focus(); }, 30);
  clearTimeout(mfNet.invT); mfNet.invT = setTimeout(function () { if (mfNet.inv && mfNet.inv.bid === p.bid) mfAnswer(false); }, 20000);
}
function mfAnswer(yes) {
  var I = mfNet.inv; $('moa-invite').hidden = true; mfNet.inv = null; invKind = 'moa'; if (!I || !room.on) return;
  if (!yes) { roomSend('mf', { k: 'no', to: I.from, bid: I.bid }); return; }
  var me = mfPick(); roomSend('mf', { k: 'yes', to: I.from, bid: I.bid, moa: me, ver: mfVer() });
  mfStartNet(I.from, I.bid, 1, [I.moa, me]);
}
var _moaInvite33 = moaInvite; moaInvite = function (q, p) { if (mfNet.inv) { roomSend('moa', { k: 'no', to: p.id, bid: p.bid }); return; } invKind = 'moa'; _moaInvite33(q, p); };
var _moaAnswer33 = moaAnswer; moaAnswer = function (yes) { if (invKind === 'mf') return mfAnswer(yes); return _moaAnswer33(yes); };
function mfStartNet(foeId, bid, side, picks) {
  var q = room.peers[foeId], N = roomNet(); if (!q || !window.MoaFight || !N) return;
  picks = picks.map(function (id) { return MoaFight.FIGHTERS[id] ? id : 'rooster'; });
  mfNet.bid = bid; mfNet.foe = foeId; mfNet.side = side; keys = {}; if (document.exitPointerLock) document.exitPointerLock();
  var nick = save.crew.nick || 'You', nicks = side === 0 ? [nick, q.nick] : [q.nick, nick];
  // the fight's own channel (just the two of you)
  N.connect({ code: 'F' + bid, me: { id: room.id, nick: nick, color: save.crew.color || '', host: false }, onPresence: function () {}, onStatus: function () {},
    onMessage: function (ev, p) { if (ev === 'mf' && p && p.bid === mfNet.bid && p.id === mfNet.foe && window.MoaFight) MoaFight.netMsg(p); } })
    .then(function (conn) { if (mfNet.bid !== bid) { conn.leave(); return; } mfNet.conn = conn; }, function () {});
  MoaFight.open({ cfg: MFC, mode: 'net', backLabel: 'Back to the crew room',
    net: { side: side, fighters: picks, nicks: nicks, send: function (msg) { if (!mfNet.conn || mfNet.bid !== bid) return; msg.to = foeId; msg.bid = bid; msg.id = room.id; try { var r = mfNet.conn.send('mf', msg); if (r && r.catch) r.catch(function () {}); } catch (e) {} } },
    onResult: mfResult, onClose: function () { var c = mfNet.conn; setTimeout(function () { if (c) c.leave(); }, 600); mfNet.conn = null; mfNet.bid = ''; mfNet.foe = ''; keys = {}; persist(); refreshHUD(); } });
}
function mfMessage(q, p) {
  if (p.to !== room.id || typeof p.bid !== 'string' || p.bid.length > 12) return;
  if (p.k === 'ask') mfInvite(q, p);
  else if (p.k === 'yes' && mfNet.ask && mfNet.ask.bid === p.bid && mfNet.ask.to === p.id) { var A = mfNet.ask; mfNet.ask = null; if (p.ver !== mfVer()) { toast(q.nick + ' has a different version of the game. Both reload, then try again.'); return; } mfStartNet(p.id, p.bid, 0, [A.moa, String(p.moa || '')]); }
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
/* Explore the ʻĀina · systems/interaction.js (assembled into puna.js inside its closure by tools/assemble.py)
   v3.5 interaction: one interact sphere, the floating prompt and walk-in, mission rings, story beats. */
/* ============================== v3.5 FEEL: ONE INTERACT SPHERE, FLOATING PROMPT, MISSION RINGS, BEATS ============================== */
// Interaction: findTarget() asks everything nearby whether you are inside its reach (one sphere around Iziah) and picks the
// nearest, with what you face winning a near tie. The pick carries its position, so a prompt floats over it ([F], Ⓐ or Tap,
// with a ring that fills while you hold). Holding turns you to face it and walks you in, timed to arrive as the hold completes.
var IPR = { el: null, key: '', v: null, shown: false };
var APPROACH = { talk: 2.3, reading: 1.4, office: 1.4, obs: 1.4, kula: 1.4, offExit: 1.4, offDesk: 1.8, offBooth: 1.6, offPortal: 1.8, bus: 2, bus19: 2, bus11: 2, busHilo: 2, volBus: 2, busKalae: 2, kalBus: 2, zip: 2, heli: 3, palmGuard: 2.4, coop: 2.2, coquiPatrol: 2.2 };
function pulling35(t) { return t.type === 'invasive'; }   // the sapling pull already turns you to the stem
function promptHeight(t) { return t.type === 'talk' ? 3.6 : APPROACH[t.type] != null ? 3.1 : 2.4; }
function promptText(msg) { var m = String(msg || '').replace(/^(Hold [EF]|Hold Ⓐ|Hold Act|Press [EF]|Tap Act)\s+(to\s+|for\s+)?/i, ''); return m.charAt(0).toUpperCase() + m.slice(1); }
function approachTick(t, dt, prog) {
  var dx = t.x - px, dz = t.z - pz, d = Math.hypot(dx, dz); if (d < 0.05) return;
  heading = angLerp(heading, Math.atan2(dx, dz), 1 - Math.exp(-dt * 14));
  var stand = APPROACH[t.type]; if (stand == null || d <= stand) return;
  var left = Math.max(0.06, (1 - prog) * (t.time || 0.25)), st = Math.min(d - stand, Math.min(12, (d - stand) / left) * dt), nx = px + dx / d * st, nz = pz + dz / d * st;
  if (walkable(nx, pz)) px = nx; if (walkable(px, nz)) pz = nz; placePlayer();
}
function floatPrompt(t, prog) {
  var el = IPR.el || (IPR.el = $('iprompt')); if (!el) return false;
  var show = !!(t && t.x != null && !cs && !blocked());
  if (show) {
    var v = IPR.v || (IPR.v = new THREE.Vector3()); v.set(t.x, groundY(t.x, t.z) + promptHeight(t), t.z); v.project(camera);
    var w = window.innerWidth, h = window.innerHeight, sx = (v.x * 0.5 + 0.5) * w, sy = (-v.y * 0.5 + 0.5) * h;
    if (!(v.z < 1) || !isFinite(sx) || !isFinite(sy)) show = false;
    else el.style.transform = 'translate(' + clamp(sx, 110, w - 110).toFixed(1) + 'px,' + clamp(sy, 80, h - 150).toFixed(1) + 'px) translate(-50%,-100%)';
  }
  if (show) {
    var glyph = inputMode === 'pad' ? 'A' : inputMode === 'touch' ? 'Tap' : 'E', txt = promptText(t.msg), key = glyph + '|' + txt + '|' + !!t.locked;
    if (key !== IPR.key) { IPR.key = key; el.className = 'iprompt ' + inputMode + (t.locked ? ' locked' : ''); el.querySelector('.ik b').textContent = t.locked ? '·' : glyph; el.querySelector('.it').textContent = txt; el.setAttribute('aria-label', (t.locked ? '' : (glyph === 'Tap' ? 'Tap and hold: ' : 'Hold ' + glyph + ': ')) + txt); }
    el.style.setProperty('--p', Math.max(0, Math.min(1, prog || 0)).toFixed(3));
  }
  if (show !== IPR.shown) { IPR.shown = show; el.hidden = !show; }
  return show;
}
(function () {   // tap (or click) and hold the floating prompt to act
  var el = $('iprompt'); if (!el) return;
  el.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); touch.act = true; try { el.setPointerCapture(e.pointerId); } catch (er) { } });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ty) { el.addEventListener(ty, function () { touch.act = false; }); });
})();

// World triggers. Glowing rings stand where missions start: gold for the current story objective (when it points at a place),
// teal for the mini-game missions. Walk into one (a teleport doesn't count) and a short letterboxed beat plays, a title and a
// sweep of the camera, then the mission launches and control comes back. A gold ring also circles an NPC you need to talk to;
// when a conversation moves the story on, a beat looks toward the new objective before handing control back.
var RINGS = { list: [], tex: null, story: null, npc: null, t: 0 };
var RING_DEFS = [
  { id: 'palmGuard', type: 'palmGuard', place: 'palmGuard', title: 'Palm Guard', when: function () { return !crb.on; } },
  { id: 'coop', type: 'coop', place: 'honFarm', title: 'Dramalani Chicken Run', when: function () { return true; } },
  { id: 'coquiPatrol', type: 'coquiPatrol', place: 'coquiPost', title: 'Coquí Patrol', when: function () { return isNight(); } }
];
var RING_NO_AUTO = ['talk', 'invasive', 'plot', 'nursery', 'swat', 'high', 'space', 'hog', 'hogTrap', 'frog', 'farmPlant', 'harvest', 'young', 'find', 'stones', 'kiPlant', 'niu30', 'mala30', 'aq30'];
function ringTex() {
  if (RINGS.tex) return RINGS.tex;
  var c = document.createElement('canvas'); c.width = 4; c.height = 64; var x = c.getContext('2d');
  if (x) { var gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 64); }
  return (RINGS.tex = new THREE.CanvasTexture(c));
}
function ringMake(color, r) {
  var g = new THREE.Group(); function M(o) { return new THREE.MeshBasicMaterial(Object.assign({ color: color, transparent: true, depthWrite: false, side: THREE.DoubleSide }, o)); }
  var band = new THREE.Mesh(new THREE.RingGeometry(r - 0.24, r, 48), M({ opacity: 0.95 })); band.rotation.x = -Math.PI / 2; band.position.y = 0.07; g.add(band);
  var disc = new THREE.Mesh(new THREE.CircleGeometry(r - 0.24, 40), M({ opacity: 0.16 })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.06; g.add(disc);
  var wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.7, 40, 1, true), M({ map: ringTex(), opacity: 0.6, blending: THREE.AdditiveBlending })); wall.position.y = 0.85; g.add(wall);
  [band, disc, wall].forEach(function (q) { q.material.toneMapped = false; }); g.userData.noCull = true;   // v3.6
  g.visible = false; scene.add(g); return { g: g, band: band, disc: disc, wall: wall, r: r };
}
function objText35(o) { try { refreshHUD(); } catch (e) { } var el = $('st-obj'); return (el && el.textContent) || String(o.text || '').replace(/\{[a-zA-Z]+\}/g, '…'); }   // the objective as the HUD words it
function objKey(o) { o = o === undefined ? objective() : o; return o ? String(o.id || o.text || '') + '|' + (o.target || '') : ''; }
function ringSpot(p) { if (!p) return null; var q = p.door || p, fs = freeSpot(q.x, q.z); return { x: fs.x, z: fs.z }; }
function ringsInit() {
  if (RINGS.init) return; RINGS.init = true;
  RING_DEFS.forEach(function (d) { var P = PLACES[d.place]; if (!P) return; var sp = ringSpot(P); RINGS.list.push({ def: d, x: sp.x, z: sp.z, area: areaAt(sp.x).id, m: ringMake(0x3fd0c0, 1.7), was: dist(px, pz, sp.x, sp.z) < 1.7, cool: 0 }); });
  RINGS.story = { m: ringMake(0xf2c14e, 2.0), key: '', was: true, x: 0, z: 0, on: false };
  RINGS.npc = { m: ringMake(0xf2c14e, 1.35) };
}
function storyRing() {   // where the gold ring stands for the current objective, if it points at a place
  var o = objective(); if (!o || !o.target || o.urgent) return null;
  if (npcs[o.target]) return { npc: npcs[o.target], key: objKey(o), o: o };
  var P = PLACES[o.target]; if (!P) return null;
  var k = objKey(o); if (RINGS.spotKey !== k) { RINGS.spotKey = k; RINGS.spot = ringSpot(P); }
  return { x: RINGS.spot.x, z: RINGS.spot.z, key: k, o: o, place: o.target };
}
function ringLaunch(type) {   // after the beat: start what the ring stands for
  var t = findTarget(); if (!t || t.locked || RING_NO_AUTO.indexOf(t.type) >= 0) return;
  if (type && t.type !== type) return;
  if (t.x != null && dist(px, pz, t.x, t.z) > 9) return;
  act(t);
}
function ringBeat(title, sub, place, done) {
  var F = { x: px, z: pz, y: groundY(px, pz), a: heading };
  var shots = [{ cam: { at: F, from: [3.4, 1.4, 5.4], to: [-2.8, 1.9, 5.8], look: [0, 1.8, 0], dur: 2 }, title: title, sub: sub, wait: 2 }];
  if (place && PLACES[place] && dist(px, pz, PLACES[place].x, PLACES[place].z) > 6) shots.push({ cam: { at: place, from: [7, 4.5, 15], to: [5, 4, 12], look: [0, 2.4, 0], dur: 1.6 }, wait: 1.5 });
  playShots(shots, done, null, 'beat');
}
function objectiveBeat(who) {   // after a conversation moved the story on: look toward the new objective, then hand back control
  var o = objective(); if (!o) { if (who) offerShaka(who); return; }
  var t = targetPos(), same = !!t && areaAt(t.x) === areaAt(px), a = same ? Math.atan2(t.x - px, t.z - pz) : heading, far = same ? Math.min(40, Math.max(10, dist(px, pz, t.x, t.z))) : 12;
  var F = { x: px, z: pz, y: groundY(px, pz), a: a };
  playShots([{ cam: { at: F, from: [1.8, 2.4, -5.6], to: [1.1, 3, -4.4], look: [0, 2.2, far], dur: 2.3 }, title: 'New objective', sub: objText35(o), wait: 2.3 }], function () { if (who) offerShaka(who); }, null, 'beat');
}
function ringsTick(dt) {
  ringsInit(); var A = areaAt(px).id, moved = RINGS.lx == null ? 99 : Math.hypot(px - RINGS.lx, pz - RINGS.lz), walked = moved < 1.5; RINGS.lx = px; RINGS.lz = pz;   // a teleport (here or between ticks, even a short one) is not walking in: a step is under 1.5 m
  for (var i = 0; i < RINGS.list.length; i++) {
    var r = RINGS.list[i], live = r.area === A && r.def.when(), d = dist(px, pz, r.x, r.z), inside = live && d < r.m.r;
    r.cool = Math.max(0, r.cool - dt); r.live = live;
    if (inside && !r.was && walked && !r.cool && !cs) {
      r.cool = 8; r.was = true; var ty = r.def.type, sub = '';
      var t0 = findTarget(); if (t0 && t0.type === ty) sub = promptText(t0.msg);
      var tl = r.def.title + ':'; if (sub.indexOf(tl) === 0) sub = promptText(sub.slice(tl.length).trim());   // "Palm Guard: defend…" under the title "Palm Guard"
      ringBeat(r.def.title, sub, null, function () { ringLaunch(ty); }); return;
    }
    r.was = inside;
  }
  var S = RINGS.story, sr = storyRing(); S.on = !!(sr && !sr.npc && !save.v35.rings[sr.key]); S.npcOn = !!(sr && sr.npc && sr.npc.area === A);
  if (sr && sr.npc) RINGS.npcRef = sr.npc;
  if (S.on) {
    if (S.key !== sr.key) { S.key = sr.key; S.x = sr.x; S.z = sr.z; S.was = dist(px, pz, sr.x, sr.z) < S.m.r; }
    S.area = areaAt(S.x).id; var ds = dist(px, pz, S.x, S.z), inS = S.area === A && ds < S.m.r;
    if (inS && !S.was && walked && !cs) {
      S.was = true; save.v35.rings[sr.key] = 1; persist();
      var o = sr.o; ringBeat(o.ch || (STORY && STORY.chapter) || 'Mission', objText35(o), sr.place, function () { ringLaunch(null); }); return;
    }
    S.was = inS;
  }
}
function ringsDraw(dt) {
  if (!RINGS.init) return; RINGS.t += dt; var A = areaAt(px).id, pulse = 0.5 + 0.5 * Math.sin(RINGS.t * 3);
  function glow(m, on, x, z, k) {
    m.g.visible = on; if (!on) return;
    m.g.position.set(x, groundY(x, z), z); m.band.material.opacity = 0.7 + 0.3 * pulse; m.wall.material.opacity = (0.35 + 0.3 * pulse) * k;
    m.wall.scale.set(1, 0.85 + 0.25 * pulse, 1); m.g.rotation.y = RINGS.t * 0.4;
  }
  RINGS.list.forEach(function (r) { glow(r.m, !!r.live && !(cs && cs.id !== 'beat'), r.x, r.z, 1); });
  var S = RINGS.story; glow(S.m, !!S.on && S.area === A && !(cs && cs.id !== 'beat'), S.x, S.z, 1.2);
  var n = RINGS.npcRef; glow(RINGS.npc.m, !!(S.npcOn && n) && !cs, n ? n.x : 0, n ? n.z : 0, 0.8);
}
// conversations: note the objective as a scene starts, and if the scene moved the story on, play the beat after it
var _playShots35 = playShots; playShots = function (shots, done, npcId, id) { var k = id === 'beat' ? null : objKey(); _playShots35(shots, done, npcId, id); if (cs) cs.objK = k; };
var _endCs35 = endCutscene; endCutscene = function () {
  var c = cs, k0 = c ? c.objK : null, who = c && !c.replay && c.npcId; _endCs35();
  if (who && k0 != null && !cs && !blocked() && save.v35.beats !== false) { var k1 = objKey(); if (k1 && k1 !== k0) { hideShaka(); objectiveBeat(who); } }
};
var _anchorFrame35 = anchorFrame; anchorFrame = function (a) { return a && typeof a === 'object' ? a : _anchorFrame35(a); };   // a shot can be framed on any point
/* Explore the ʻĀina · systems/scene-switcher.js (assembled into puna.js inside its closure by tools/assemble.py)
   v3.6 environment manager (mood lerps), quick fades and door markers, far-area culling, film look and glow. */
/* ============================== v3.6 ENVIRONMENT MANAGER ============================== */
// A mission can change the open world's mood without loading anything. The sky runs on a "visual" hour that eases to the
// mission's hour (sun, dome, stars, light and stars all follow, like a short time-lapse), the fog eases to the mission's colour
// and density, and the weather eases to clear, drizzle, rain or a storm with lightning, over about 2.5 s; when the mission ends it
// all eases back. The game keeps THREE.Fog (linear) rather than switching to FogExp2: changing the fog type rebuilds every
// shader, a stutter on the iPad, so a FogExp2-style density is turned into the matching near and far. Indoors (the KHPA Office)
// a warm interior preset takes over the light within 0.3 s.
var ENV = { k: 0, want: 0, dur: 2.5, cfg: null, flash: 0, nextBolt: 3, ik: 0, tbuf: null,
  warm: new THREE.Color(0xfff0d8), floor: new THREE.Color(0x6a5038), inBg: new THREE.Color(0x1c1612), storm: new THREE.Color(0x46505a), bolt: new THREE.Color(0xdfe8ff) };
var TOD_PRESET = { DAWN: function () { return DN.sunrise + 0.35; }, MORNING: 9, NOON: 12.5, AFTERNOON: 15.5, SUNSET: function () { return DN.sunset - 0.3; }, DUSK: function () { return DN.sunset + 0.45; }, NIGHT: 22.5, MIDNIGHT: 0.5 };
function envHour(v) { if (typeof v === 'number' && isFinite(v)) return ((v % 24) + 24) % 24; var p = TOD_PRESET[String(v || '').toUpperCase()]; return p == null ? null : typeof p === 'function' ? p() : p; }
function envCfg(o) {   // a mission's settingOverride → what the manager eases toward (anything it doesn't know is ignored)
  o = o || {}; var hex = /^#[0-9a-f]{6}$/i, c = { hour: envHour(o.timeOfDay), weather: String(o.weather || 'CLEAR').toUpperCase(), dur: clamp((+o.transitionMs || 2500) / 1000, 0.3, 8) };
  if (['CLEAR', 'DRIZZLE', 'RAIN', 'STORM'].indexOf(c.weather) < 0) c.weather = 'CLEAR';
  if (hex.test(o.fogColor || '')) c.fogColor = new THREE.Color(o.fogColor);
  var d = +o.fogDensity; if (d > 0) { d = clamp(d, 0.0008, 0.05); c.near = 0.3 / d; c.far = 2 / d; }   // FogExp2 density → linear near/far with about the same look
  if (hex.test(o.sunColor || '')) c.sunColor = new THREE.Color(o.sunColor);
  if (o.sunIntensity != null && isFinite(+o.sunIntensity)) c.sunInt = clamp(+o.sunIntensity, 0, 2);
  return c;
}
function envPush(o) { ENV.cfg = envCfg(o); ENV.dur = ENV.cfg.dur; ENV.want = 1; }
function envPop(ms) { ENV.want = 0; if (ms) ENV.dur = clamp(ms / 1000, 0.3, 8); }
function envTick(dt) {
  var st = dt / Math.max(0.05, ENV.dur); ENV.k = ENV.want > ENV.k ? Math.min(ENV.want, ENV.k + st) : Math.max(ENV.want, ENV.k - st); if (!ENV.k && !ENV.want) ENV.cfg = null;
  var iw = OFF.inside ? 1 : 0; ENV.ik = iw > ENV.ik ? Math.min(iw, ENV.ik + dt / 0.3) : Math.max(iw, ENV.ik - dt / 0.3);
}
function visTod() {   // the hour the sky shows: the clock, eased toward a mission's hour the short way round
  var h0 = save.tod; if (!ENV || !ENV.cfg || ENV.cfg.hour == null || ENV.k <= 0) return h0;
  var d = (((ENV.cfg.hour - h0) % 24) + 36) % 24 - 12; return ((h0 + d * smooth(ENV.k)) % 24 + 24) % 24;
}
function envRain() { if (!ENV || !ENV.cfg || OFF.inside) return 0; var w = ENV.cfg.weather; return (w === 'STORM' ? 1 : w === 'RAIN' ? 0.85 : w === 'DRIZZLE' ? 0.4 : 0) * smooth(ENV.k); }
function envKey() { return ENV ? ':' + Math.round(ENV.k * 20) + (ENV.cfg ? ENV.cfg.weather : '') + ':' + Math.round(ENV.flash * 8) + ':' + Math.round(ENV.ik * 8) : ''; }
function envApply(dt) {
  if (!ENV) return; var c = ENV.cfg, k = c ? smooth(ENV.k) : 0;
  if (k > 0.001) {
    if (c.fogColor) scene.fog.color.lerp(c.fogColor, k);
    if (c.near != null) { scene.fog.near += (c.near - scene.fog.near) * k; scene.fog.far += (c.far - scene.fog.far) * k; }
    if (c.sunColor) sun.color.lerp(c.sunColor, k); if (c.sunInt != null) sun.intensity += (c.sunInt - sun.intensity) * k;
    if (c.weather === 'STORM') {
      scene.fog.color.lerp(ENV.storm, 0.5 * k); hemi.intensity *= 1 - 0.35 * k; sun.intensity *= 1 - 0.6 * k;
      ENV.nextBolt -= dt; if (ENV.nextBolt <= 0 && k > 0.6 && !OFF.inside) { ENV.nextBolt = 3.5 + Math.random() * 6; if (!reduceMotion) { ENV.flash = 1; thunder(); } }   // never more than one flash every few seconds
    }
    scene.background.copy(scene.fog.color);
  }
  if (ENV.flash > 0) { var f = ENV.flash; hemi.intensity += 1.3 * f; scene.fog.color.lerp(ENV.bolt, 0.3 * f); scene.background.copy(scene.fog.color); ENV.flash = Math.max(0, f - dt * 3); }
  if (ENV.ik > 0.001) {   // the interior preset: warm, even light, no fog in the room
    var q = smooth(ENV.ik); hemi.color.lerp(ENV.warm, q); hemi.groundColor.lerp(ENV.floor, q); hemi.intensity += (0.95 - hemi.intensity) * q; sun.intensity += (0.32 - sun.intensity) * q;
    scene.fog.near += (500 - scene.fog.near) * q; scene.fog.far += (1300 - scene.fog.far) * q; scene.background.lerp(ENV.inBg, q);
  }
}
function thunder() {   // a low rumble a moment after the flash (when sounds are on)
  var a = gAudio; if (!a || a.state !== 'running' || !save.sounds) return;
  try { var t = a.currentTime + 0.4 + Math.random() * 1.2, src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); src.buffer = ENV.tbuf || (ENV.tbuf = noiseBuf(a, 3));
    fl.type = 'lowpass'; fl.frequency.value = 160; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.8, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    src.connect(fl); fl.connect(g); g.connect(a.destination); src.start(t); src.stop(t + 2.8); } catch (e) { }
}

/* ============================== v3.6 FADES AND DOOR MARKERS ============================== */
// fadeSwap: a 300 ms fade to black, the swap (a teleport, a lighting preset), a 300 ms fade back; input waits in between.
// Door markers: a small gold ring at the KHPA Office door on Keawe St and at the street door inside. Walk into one and you go
// through (Hold E still works too). A teleport onto a marker doesn't count; walk out and back in.
var FADE = { on: false };
function fadeSwap(mid, after) {
  var el = $('blackout'); FADE.on = true; if (el) el.classList.add('on');
  setTimeout(function () { try { if (mid) mid(); } catch (e) { console.error(e); } if (el) el.classList.remove('on');
    setTimeout(function () { FADE.on = false; if (after) after(); }, 320); }, 320);
}
var _blocked36 = blocked; blocked = function () { return FADE.on || _blocked36(); };
var DOORS = { list: null, lx: null, lz: null };
function doorsInit() {
  DOORS.list = [
    { id: 'officeIn', area: 'hilo', at: function () { return PLACES.hiloOffice && PLACES.hiloOffice.door; }, go: function () { enterOffice(); }, when: function () { return !OFF.inside; } },
    { id: 'officeOut', area: 'office', at: function () { return PLACES.offExit; }, go: function () { leaveOffice(); }, when: function () { return OFF.inside; } }
  ];
  DOORS.list.forEach(function (d) { d.m = ringMake(0xf2c14e, 1.05); d.was = true; });
}
function doorsTick() {
  if (!DOORS.list) doorsInit(); var A = areaAt(px).id, moved = DOORS.lx == null ? 99 : Math.hypot(px - DOORS.lx, pz - DOORS.lz); DOORS.lx = px; DOORS.lz = pz;
  for (var i = 0; i < DOORS.list.length; i++) {
    var d = DOORS.list[i], q = d.at(); if (!q) continue; d.x = q.x; d.z = q.z;
    var live = A === d.area && d.when(), inside = live && dist(px, pz, q.x, q.z) < d.m.r; d.live = live;
    var storyHere = RINGS.story && RINGS.story.on && dist(q.x, q.z, RINGS.story.x, RINGS.story.z) < 3;   // the story ring there plays its beat first
    if (inside && !d.was && moved < 1.5 && !cs && !storyHere) { d.was = true; d.go(); return; }
    d.was = inside;
  }
}
function glowRing(m, on, x, z, k, t) {
  m.g.visible = on; if (!on) return; var pulse = 0.5 + 0.5 * Math.sin(t * 3);
  m.g.position.set(x, groundY(x, z), z); m.band.material.opacity = 0.7 + 0.3 * pulse; m.wall.material.opacity = (0.35 + 0.3 * pulse) * k; m.wall.scale.set(1, 0.85 + 0.25 * pulse, 1); m.g.rotation.y = t * 0.4;
}
var _ringsDraw36 = ringsDraw; ringsDraw = function (dt) {
  _ringsDraw36(dt); var t = RINGS.t, hide = !!(cs && cs.id !== 'beat' && cs.id !== 'mission');
  if (DOORS.list) DOORS.list.forEach(function (d) { glowRing(d.m, !!d.live && !hide && !FADE.on, d.x, d.z, 1.1, t); });
  MSN.rings.forEach(function (r) { glowRing(r.m, !!r.live && !hide, r.x, r.z, 1.2, t); });
};

/* ============================== v3.6 FAR AREAS SLEEP (visibility culling) ============================== */
// Each part of the island sits 4 km from the next, so from anywhere only one is in camera range (the far plane is 1.4 km). After
// the shaders are built, scenery that lies wholly inside one area is gathered into that area's group, and a group is hidden
// whenever the camera is farther than the far plane from all of it: nothing you could see is ever hidden, and three.js skips the
// whole hidden subtree each frame. Anything that moves (people, the companion, rings, vehicles) stays out: a watchdog hands
// back anything that does move, within a few frames.
var CULL = { groups: {}, list: [], ready: false, i: 0, hidden: 0 };
function cullInit() {
  if (CULL.ready) return; CULL.ready = true;
  var skip = []; try { skip.push(player, beacon); } catch (e) { } Object.keys(npcs).forEach(function (k) { if (npcs[k].g) skip.push(npcs[k].g); }); if (p2 && p2.g) skip.push(p2.g);
  var box = new THREE.Box3();
  scene.children.slice().forEach(function (o) {
    if (skip.indexOf(o) >= 0 || o.isLight || o.isCamera || o.isSprite || o.frustumCulled === false || (o.userData && o.userData.noCull) || !(o.isMesh || o.isGroup || o.isPoints || o.isLine)) return;
    var odd = false; o.traverse(function (q) { if (q.isInstancedMesh || q.isSkinnedMesh || q.frustumCulled === false || (q.userData && q.userData.noCull)) odd = true; }); if (odd) return;   // instanced and skinned meshes have no honest bounds
    box.setFromObject(o); if (box.isEmpty() || !isFinite(box.min.x) || !isFinite(box.max.x) || box.max.x - box.min.x > 3600) return;
    var a0 = areaAt(box.min.x).id; if (a0 !== areaAt(box.max.x).id) return;
    var G = CULL.groups[a0]; if (!G) { G = CULL.groups[a0] = { g: new THREE.Group(), x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, n: 0 }; G.g.name = 'cull:' + a0; G.g.userData.noCull = true; }
    G.x0 = Math.min(G.x0, box.min.x); G.x1 = Math.max(G.x1, box.max.x); G.z0 = Math.min(G.z0, box.min.z); G.z1 = Math.max(G.z1, box.max.z); G.n++;
    G.g.add(o); CULL.list.push({ o: o, x: o.position.x, y: o.position.y, z: o.position.z, G: G });
  });
  Object.keys(CULL.groups).forEach(function (a) { scene.add(CULL.groups[a].g); });
}
var _sceneRemove36 = scene.remove; scene.remove = function () {   // things gathered into an area group are still removed by scene.remove
  for (var i = 0; i < arguments.length; i++) { var q = arguments[i]; if (q && q.parent && q.parent !== scene && q.parent.name && String(q.parent.name).indexOf('cull:') === 0) q.parent.remove(q); else _sceneRemove36.call(scene, q); }
  return scene;
};
function cullTick() {
  if (!CULL.ready) return; var cp = camera.position, far = camera.far + 50, hid = 0;
  for (var a in CULL.groups) { var G = CULL.groups[a], ddx = cp.x < G.x0 ? G.x0 - cp.x : cp.x > G.x1 ? cp.x - G.x1 : 0, ddz = cp.z < G.z0 ? G.z0 - cp.z : cp.z > G.z1 ? cp.z - G.z1 : 0; G.g.visible = Math.hypot(ddx, ddz) < far; if (!G.g.visible) hid += G.n; }
  CULL.hidden = hid;
  for (var k = 0; k < 120 && CULL.list.length; k++) {   // the watchdog: anything that moved (or was taken out) goes back to the scene
    CULL.i = (CULL.i + 1) % CULL.list.length; var e = CULL.list[CULL.i], o = e.o;
    if (o.parent !== e.G.g) { CULL.list.splice(CULL.i, 1); continue; }
    if (Math.abs(o.position.x - e.x) > 20 || Math.abs(o.position.z - e.z) > 20 || Math.abs(o.position.y - e.y) > 20) { scene.add(o); e.G.n--; CULL.list.splice(CULL.i, 1); }
  }
}
setTimeout(function () { guard('cull', cullInit); }, 1500);   // after renderer.compile (0.4 s) has built every shader

/* ============================== v3.6 THE LOOK: FILM TONE MAPPING AND GLOW ============================== */
// Film look: ACES filmic tone mapping (exposure 1.1) on the lit world; the sky dome, sun, moon, clouds, labels and markers keep
// their own colours. Glow: a gentle bloom (UnrealBloomPass, threshold 0.82) so markers, lava, lamps and sun on the water pop.
// Its three.js r128 add-on files load when Glow is on: from game/vendor/three-examples/ if present, else cdn.jsdelivr.net. If
// the frame rate falls under 40 for 3 seconds, Glow turns itself off (Bag → Glow turns it back on). Both are toggles in the Bag.
var GLOW = window.GLOW = { composer: null, bloom: null, loading: false, failed: false, warm: 0, acc: 0, n: 0, film: null };
var GLOW_FILES = ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/UnrealBloomPass.js'];
function filmApply() {
  var on = save.v36.film !== false; if (GLOW.film === on) return; GLOW.film = on;
  renderer.toneMapping = on ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping; renderer.toneMappingExposure = on ? 1.1 : 1;
  scene.traverse(function (o) { var mm = o.material; (Array.isArray(mm) ? mm : mm ? [mm] : []).forEach(function (q) { if (o.isSprite || q === (SKY27.dome && SKY27.dome.material) || (o.isPoints && o === dn.stars)) q.toneMapped = false; q.needsUpdate = true; }); });
}
function glowLoad(done) {
  if (THREE.EffectComposer && THREE.UnrealBloomPass && THREE.RenderPass) return done(true);
  if (GLOW.loading) return; GLOW.loading = true;
  var bases = ['vendor/three-examples/', 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/'], bi = 0, i = 0;
  (function next() {
    if (i >= GLOW_FILES.length) { GLOW.loading = false; return done(!!(THREE.EffectComposer && THREE.UnrealBloomPass && THREE.RenderPass)); }
    var sc = document.createElement('script'), f = GLOW_FILES[i]; sc.src = bases[bi] + (bi === 0 ? f.split('/').pop() : f); sc.async = false;
    sc.onload = function () { i++; next(); };
    sc.onerror = function () { if (bi < bases.length - 1) { bi++; i = 0; next(); } else { GLOW.loading = false; done(false); } };
    document.head.appendChild(sc);
  })();
}
function glowSetup() {
  if (save.v36.glow === false || GLOW.failed || GLOW.composer || GLOW.loading || glLost) return;
  if (/[?&]debug\b/.test(location.search) && !/[?&]glow\b/.test(location.search)) return;   // the test browser has no network
  glowLoad(function (ok) {
    if (!ok) { GLOW.failed = true; return; }
    try {
      var w = window.innerWidth, h = window.innerHeight, pr = renderer.getPixelRatio(), rt;
      if (renderer.capabilities.isWebGL2 && !IS_TOUCH && THREE.WebGLMultisampleRenderTarget) rt = new THREE.WebGLMultisampleRenderTarget(w * pr, h * pr, { format: THREE.RGBAFormat });   // keep desktop anti-aliasing
      var C = new THREE.EffectComposer(renderer, rt); C.setPixelRatio(pr); C.setSize(w, h);
      C.addPass(new THREE.RenderPass(scene, camera)); var bp = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), 0.55, 0.4, 0.82); C.addPass(bp);
      GLOW.composer = C; GLOW.bloom = bp; GLOW.warm = 0; GLOW.acc = 0; GLOW.n = 0;
    } catch (e) { GLOW.failed = true; GLOW.composer = null; console.warn('[glow] off', e); }
  });
}
function glowOff(auto) {
  var C = GLOW.composer; GLOW.composer = null;
  try { if (C) { if (C.renderTarget1) C.renderTarget1.dispose(); if (C.renderTarget2) C.renderTarget2.dispose(); } if (GLOW.bloom && GLOW.bloom.dispose) GLOW.bloom.dispose(); } catch (e) { }
  GLOW.bloom = null; if (auto) { save.v36.glow = false; persist(); toast('Glow turned itself off to keep the game smooth. Bag → Glow turns it back on.'); }
}
function glowRender(dt) {
  try { filmApply(); } catch (e) { }
  if (GLOW.composer && save.v36.glow !== false && !glLost) {
    try { GLOW.composer.render(dt); } catch (e) { console.warn('[glow] off', e); GLOW.failed = true; glowOff(false); renderer.render(scene, camera); return; }
    GLOW.warm += dt; if (GLOW.warm > 5 && !cs && !blocked()) { GLOW.acc += dt; GLOW.n++; if (GLOW.acc >= 3) { var fps = GLOW.n / GLOW.acc; GLOW.acc = 0; GLOW.n = 0; if (fps < 40) glowOff(true); } }
  } else { if (GLOW.composer && save.v36.glow === false) glowOff(false); renderer.render(scene, camera); if (save.v36.glow !== false && !GLOW.composer) glowSetup(); }
}
// The Bag: Film look, Glow and Mission scenes switches
function lookButtons() {
  var set = function (id, on, label) { var b = $(id); if (!b) return; b.textContent = label + ': ' + (on ? 'On' : 'Off'); b.setAttribute('aria-pressed', on ? 'true' : 'false'); };
  set('bag-film', save.v36.film !== false, 'Film look'); set('bag-glow', save.v36.glow !== false && !GLOW.failed, 'Glow'); set('bag-beats', save.v35.beats !== false, 'Mission scenes');
  var gb = $('bag-glow'); if (gb && GLOW.failed) gb.title = 'Glow could not load its files on this connection';
}
var _renderBag36 = renderBag; renderBag = function () { _renderBag36(); lookButtons(); };
(function () {
  var b1 = $('bag-film'), b2 = $('bag-glow'), b3 = $('bag-beats');
  if (b1) b1.addEventListener('click', function () { save.v36.film = save.v36.film === false; persist(); lookButtons(); });
  if (b2) b2.addEventListener('click', function () { save.v36.glow = save.v36.glow === false; GLOW.failed = false; if (save.v36.glow === false) glowOff(false); persist(); lookButtons(); });
  if (b3) b3.addEventListener('click', function () { save.v35.beats = save.v35.beats === false; persist(); lookButtons(); });
})();
if (beacon && beacon.material) beacon.material.toneMapped = false;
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
/* Explore the ʻĀina · systems/prints.js (assembled into puna.js by tools/assemble.py)
   v3.7 shirt print artwork. The KHPA seal print uses KHPA_ART.logo from art.js (the Hawaiian Kingdom coat of arms with the motto).
   crown: the royal crown illustration from the KHPA project files, background removed, 192 px WebP. */
window.PRINT_IMG = {
  crown: { alt: 'The royal crown in red and gold', uri: 'data:image/webp;base64,UklGRmJDAABXRUJQVlA4WAoAAAAQAAAAvwAAvwAAQUxQSH4jAAAB8IZt22qn2bbt55xxgSQEdxLcIWhxLe5aoZQCdcFpS5EC5aJYi0NxSnEvBAiuJcWLFIcImhCIJ3Mc+485xpiDhM7neeVHREwA/n8JFToc2x95MOpA5J4/d+/ctnnz5s1bDnaAcp+g/JfR5c154E4r5NluTrg3H9zt8H9N8XZFuNsKPR1iJI5+UO4WlMcWip5wq03BULk7Nig9oGESDVOawkDB3bV92AzKwPcPo315oa/QqIdyb/DLgw6A0sFH2QbjYNzywSy4tQpT+GJcIPSrPtBLamfgP/oZp7g7U0me7hQIQCn/aIrTrTJKAfBpcZDkVDdImLXjg+IAsIMkhUc9ARTs+3sK3SQKmXVjw8dtCq+mkOShel0+X3slnRR3SV+yE5Opq2VlC43dJ9FoVjRxv6z/f2mIuFsiThnZeloaSYq4UUI6rm/4sd8RitO5XmOW/5VEirsk5P2Zbcr4Auv0DgL2IrXG36GbJIwZUQAAlO0gdS+FwLngdzHuEXfWAmwAEHqZ4nSvkpMCam0mp7g7/+OsICjoNn1G3dQeTs55JvN/7g3UuImAgrPCcBpONgJGjlHujS2/B4wDI/n0zs3btx9kH89vwh7k5pgPaN+6Stnw8PDyjToEmXCrFUwq5YYpAMHVOn84qH+dQgCU+4WgnssuPHilaZmx/2wcWgpud+gX1x00Kc+mlXez6h8kRYxEI2/1cKMU2j2gCE0L+eoz9wkNY2hp+vtQbpFCyHlaKowtA+UefU+xhMKF7hGKXKXl8bXhFnd74YpmgiPco+kiLoiZVV7ukO9GvsZDoe5QvqjXcbaIO+S74XXsC3aDFMZTrBJOV27RgCxanvUBlPsDlLxp3YPKcIcVJlGsEa6Aco8KXqbFj8u7RwAaxViT/j4U3GOFtnesePEh3OmIvdlx22YP+0p30qLIBJ5rB+VOIahRlQAYq+A63UvCPVZKOeUNgr6H3W6Hvk9+HaWU26IUnPNUfHfMsOqALS/Qf9WKFStGKFQKAwp8MeXLJkUUACjlngD2vPWGrfjndvQnpeDVYUdXhCeSpKMl3rryfQEU7BUVezNqarfi3gCg3AmlAPiXa/fd7jiNaUf7+sOn0wHtYqD9NwopPORnW8873xWHarziEZl05ue+lYIBKOUe2AAENvt2yz0hmbiyow88Om9zUOuH5i+om/YhGr8kr4wsClQdf4Uk4yOndioGwKb+6xQA/2bTzjyj86P5dT2AlrtekjxbwPsPGp4M9dxKIa98HQiUHHzWQZIvr//WM5/Cf7oCUKDFtKvZdJYbPxRXsL21Lp2kOL5Bk1QjvodeaXS+ODAUCOy5O4nO2sMlHYsBUP9NCrA3mHg0i6Qm5IkviwOoueAFKSSvlcRKip7wL688p5yEPNzfA/DsuCqB1Ejy3IwWPoD6L0JI3z3xJEVIx8l3CgIIHf+QFJLCmaiUTGNxtMMXFJJCpm2pA8ArYu5zUoTks0MfFcB/rFJA+W9vaCQpZNqBnn4A/Af8S+O06phMMcGttpBYGifNKA4A4bPvkiIk5f7U6l6A+u8AImbeJ0VIoWN3bz8AqL9BKHrCKFvoeZqOrYm5FD0hz7/nAQVUnHiXFFLIJ6s6ewHqP0JVXRxLipCkdrhLAKDg9108KTT6CN1TxZQ2Gk3TaDZ9TUk4h099RpIi5Mu9Hb3wH6iAKgsSaZh9qo/NO78CGhwkhSZjy9kW0MV9/iEnTZE3e9iB4HwInxdPCp2z9rT3BdQbTQHlpsWTQlLIc5/kRf0fG8Fn+GMKTQr/8C58wZWkOphMMSNMmVkYJWZ8aEf9ZSl0FjLj98aAepMheNhtUqj7eFxh5Ju+rxkKrXHQ1W/QMtsF4TdolUjTQp6qi4rr9zUAWh8UOgv5ZF4Y3tgKvt2jSSFJYfLKcggcFHcgDLVP0+VnjTGD4spxW8gFc6Tw8Qfwmv5iaQV4ffgvKdSNGVvwzaSAOr9nUUhSyCM9gPb7+UcI2t+l63/l8b/mCplcEYuomSOZPsEXX2bcHRmK0v97QXES8kQ/O9SbB34/xJFC3YQxISix9CVX+uKDBIorwoWol0lXNfkYfTVxRagtDMRnWTzVCWh+kroiTP2jPN6wCmh+mBTqZu+sgYAv7pG/B6phGXRdtG74jporwh0onEAr1wViaCYdyyrCb2w8hfrxg/yh3iAKeb97RqGz8MEnvmi8m+S2EPv3Dlr5vLBtDy28XsS2j2IBV4ZgnIO89WUg6keR4iTM2lge6s2BGgdJof6eGsj7wxMKjxbC8CyKa8I9Kvy2FUntMd4S4VI/j/kUagciEDQphUKSQl7r+aZQ8BocS31h4khfNDpBkteq4rNsWin8Ed1TrOBYdNZo7QJ70G6SfDrCH+2vUV+Y8WtBqDeAQuGFGkWPFzsiYPQTCiW5DbqmUqyg1g5TKVb8YS8fZ41wBEpfI4XcVgNhqzQd52ON8Casd4wU6q8ribJbhULhWNS8RaGlseU8NtLS6IJBR6whX3VDmyRSyPvvwGv4KyM+HgqoXObx4XPqC1+OA3rdoe4W/8AoCq09FFj8ujVpdbGAYg1vVMBETUih/JwXbW4YCDkvFCoXKeT5KZOiI7zfG/4T0yhOcTXxPS1fgIhka9gfnzlorcatPoVOUui8qxIq7yWF+vurQuUeFN0mFOqfr41CGzUKSeG3qPvKuq8xkJYKZ6JlgkUUfoi2WXQW3mmFkOU0FN5phtxb728aCncUR8Rf1BWe9/XbR7EqsS1mU6zZh/DbVpHXS2A1hboJH8BzUibFicKEAYDKDQrtb1MMuKwAOt2i6MkADEyn5TfL2PZbQ8aFeh61jv9TEc+oK3w51sNjVCbFicKX39qRK3s/o8lFvuiTQOPzBfJG0fojtvzPaK1k1cMiimXxFewL9Uhmz/DAJ6k0dszwzQXq82Qaa7N8MPQVjWU8OmqWCWehfrZVMgRDRbNKOBUNnxmRC/zxwSsjcnUwVE77Ipn6Qk71xZevaDK+NjZSLNO64xsRazSuRLVMWhdXyHMnxYirgzAgmaIn3JQfKmd9nkaTcz0wOp1mD9jDkmn9y5JYQ4vIM/7+9ygWUfg5BosJ4epAfOagoXB7AeRgZfsmg4Yi830xKosmNQ7HSGpWCU+qAv/Q8rgIbLCO3O9ZJJGm1wZgbKYByd0FoXKIAr5OpaHw92AMT6fp5PL2A7Rc+CNaJ5oSMSOZH+ETvsb4OthNMSFc6e0xgWIg3B4KlTOAT9NoKNwfiv7pNCs8r8LvWsfsVvhWTLm6GHVevgbtG3xG08Kf4bmcokfhxiDkSIVBqTR5ozw6PqULv6Bn2mu4UMhvD00KI1elmbpaJPikdcJFthYOU2T2cOTfS7NrfHKCQpfHNPmiPSLuUEyR72E8LRfOtdVMNMPdwZiUbcbRERMoVpEngkrfcYEveqHSLYoRf7a/PoV6j2gsHIN85yg072hmX28dk7tgDMXE1TDAbyPFQPgbGj6j9RcLF/zbFT6qis5ZNBbH8NeH8MsUA+FWD88lFLr4rGLwqddwNsD3upkXzdD0XRS8SDF6WhRbXkNc2bxHXBEeD8UkEQPyVf/XFrKXZu9WxIepdPlKkUIXLBN+hr4iNJThKHklqQmaPqahcCyaZFiXHOEX6QrJWV5BUTR7vwHUa1G/UkxkD0XlB3T974KFL1klPO7rf5iGwu3ePivIs0UxUgzIf4rhF4pV6Q399lqQ1hVNn5oQXikMZZ3CYI1mt3n57KZYctkiYWIDDMoy4qO6+JwULrf5HaAYcCKKnKZYlNHYCuHtQphIMaBwnR8sV6j/mMbChCr4mkLXLxUudMEaYcYXqHCdoif8H6o9plC099As3UC0R01R7y7Fmqxm/vtdo3CBCv6HYkBmDlOWIXgvTU1BpTu0crt/iZvWMPYrL4zMyKauMLaw9y7q3gjHVooOHWmzbKh7lhZ3ss+3gHzZGu/S9NNaVikMo5jgjRL2XykuCdcVQNByjeKSaGuKAPAp2u7XSw6d8Xg/Q0c4XTVLp/PtZb1L+gIInJVhSWQZeP7gENe41y9glxnhHi9lRtkAKJsCUP4xzTpGoWECXRYeDbFXhe/oZIorzP7CI09IsAeAwkP/IplYy28fxYmMqegfSeGt0eEAvEJCgrx6vXRJyF/yoU4+LKa4ltUfPVJMUDgUClAKgAKUh6eHBwCFqaSYuF0KGykuMekt9H8wLwTvJtL1JyfPX750fPOPjYBCPyZzv3/jdOoLv8FoyqryQNOp205dvnzxdBwtnGpXo+LmoMg5uiw87+971Ax5whcA7J6engq9Fh85dvzP2X2r+iL0h0cUPeEvqJMpdH0Byv5LHi6D99LFJeP0Xe2B9s/mYSRNRKFP8iig8a50Wi3aPA+/eWR2dwzNdonCdzCYoid8uSQcqnT77zYfO3ZkcbdY6j/a0Mcf9XfSILMe5lJz7Ul9/EpNeLwQfqS4JiKkRqbPCkG7rmo9RY+M96//KTyHPSc1UkTEJWFkPu+lFPJcQGi0FZHeBeMpOozuCrRYeI36KbWiKCJCMvVIGwRMzXQSRtsLXaHLwkiP8CSSwvU+/mcoLhkKuSwQyvMvMwmhduD7LAotf1kV4ymkSC9MouYK+awhVhj8UQhVf39OUkQ0Xm6NfKtEqJ/yUzDeTdSZgJ6prmnyBcZTo/MIdMjk65xnUx7HzAEDNVovnIGOSSQp3GWrmk4Lx6GfkGTWDC+PL5/T+GgFAH5zaPJQBfRKoDCrHebQwsyqvseo/6BcwIHXog2AfYOZx8GoFM/XGV8pMIpC5/uVPc5bsc+vXIzTOI/QZRrF4EgJKCj4rjcSnq+Jj7LJ+6WDTrkmjA2oFqMn/AEjLRIdXi+NsUbCvzztGymvY5WtU7ZQN6MPllJcexgeeIjCubaQ7TQUnigNBeeiZwwovFQJs4VH81Z8asUhtEsyOmNvkWCFkEyMSyY5Ae01Gs1Cl2QyKzEh2SLHx1hEA47BCCvYFovIPcE+G2nyXh3oKzR4QdGh8Ehg0Wiuwtvi7MoafOjQI18WL3XLCj78bUibOl0mn+U/hYtfNyDf9VrLu/PebdOq67TLliS0tEcbCOfhA7ooIsJPMYpP6mEiTTr6QelBYawRhaPQjT+jH10XrsZgMZCshgEXrdhQGboFxiS/p5ZS9O6Xqfx0aRh0i8+24nlz3/sm5mKAK7qz8Alnol6ykXCFUjAZtIsm75a1X5qDfvE7Fixef0ujmFmPdi9MNA64SI0iIkYiS+yoNmHbvvm9gtFlsUfnZOrPt40eDVvL6Xv+nN0EGJEuJsSZCc197xpQhuNLF279sXDu1rsrMPB5Sc9tFAPeKA2zCnUfm9BG44tZKFUbAMp8c4NmLtqrPTRgeuWCV6kvBowM8hzxiM5HWqCSX56/9ZI7ozIqrssgyeRp/t5zaSjUT2jpfc8ouSuWUAyE90eXAYDwOvhoA5o+p3HqAJhXGEsx4E7/Eo2Bdmv27V1YC2XPU/TIlHCvY0ZxeRo9vz/3o35f/faIhi87YlAmRUTIJ32hMIua05UCQM0LpIgIZRpK3TJgxp9jBg7+8aLjM3XE6HZpr2tGwru1UWrizn1r+niidgNMpugJ13rbzAE+xygGMRWAvIscJJn0MWrE01mE5LcYTnES7kT3WcHIG+yH8A2id8K3UAyF+kmdgfbZQgqXA5UvU6grmQ0xm6LzZ0P4hOSF58ihmK0nXIA2JCk6qR3QLYYktahyQOBOGj8Kg3JBoe1LGmY2hO9SUkhhYitMFpJC7cbhs1u9QqIpOl8hADVmRB3f+UVe3zkUUuMMDBSNxndKIV88SdEGwTeSQn2Nc9Bd01kb5Dlo87GDs+rAEwPpLLxdEpPOHbyRTZLCld7VY6mRIjxdHCUuGYh8AQVXlccCih5b4COH0FkYhSbPSfJQ5+J58pexo10GnbWWQPcYkpQtwT5RFGryKX6lGAmXwn6YQmZUwhcUGgpPeFfOIIWX8nnMyyLJuD5AzUQnSn+oQoUCi7Vdl04ypTuWUag/X5W8ZsCDQbCywm0aNs1/icYZlfKcJ1NGeqNgmSIAAnboPK6Mpo+owwlom0mKNhCrDYQkE1tgmtPDgBI3SVJ0yGi/sulOg/Cxg7qPW6DEJZ3IvABCShfzRNc48nbZfM9NJNcpapTcDlYqDKPoZNbuSWNNG4xN1Eah2oJz9y+vaq3wfrrTidCAPylO5LkC+aNJjV9iPDWSQlJILvb4hBT+iVEaKSSFpPCAR/VMkjHhfnuoKzyQ13uLU+ZQoPL/Tty9seVttInlaXsrBw2FM0td1RGu8bAEKvA8xel51RUUA+FcTOcB3+o36JwwBvkuUsgd3h0yhfpp9W2rSOE09BYhyZR/E0hhTOnOTrPyn6CQKTeTSKHG6ejvEPJQYLl4PTK7ExZRyJsl0P0WnRM6Yxz34CvRTPxb9KAOX1SAsgY9suh8tfJ9U0swNft9bKW+jFGTndZ5L6FQREiyA2ZRyL8CijynMPnXyig8LI7kO9VSKfysQTaZPK+6vfjwZ6Rkt8ASCrnNs1oKSRGhcAXmk8Kl6J9GZ+FVz9rP1uF7GpEZtRY5CadAweI8O3X21E6lsXA1fnpUO99zA75qWzmd5K9eN2nsaIkFTsmdsYCSPhol3w5D04fkmppJJFuNJZM/RWjTkuj8XHjSq/RNktzjWzWZxrd9ZpKS3abGI4oTmVXL75+d+M6M5ug6gULyRhlY3yHJaUmjDDGzBDMelKubbcT9Bc5QODMkjeTfs3Ymk0nVff+k8zafKrE86N351ovb7+A9By9WvkOm1N5FLlPVop/e7IFpzOqCcQ6nv/KVjSeT/5y1L52SWfJ7Cu8X2EhDye7k+c9xc8KJk3S+Va/BvsNpQe8sIYWpD5+SXIwNseVrmNDYYxiF06pnSsZwL6DROUaHlrrjJPwQX6a0KXKT5KMG+JvPq58nYyPu8lX5vCdIxtYKebYQtR7SObFa4CFeagqgU4JkNRhN4azWIk7i1N7zn0ueQzTyycN0itOiH52ulYT1Cs0yhFzYx4knu1dt9P09TrUdT6ib7xmFTNwfTTKyUTo5v30m56DB1F4+FV6stXV2iJPE1vDtY/skmxQu9JjMlBaHyYv1kxiFgZmkcIatTbHQoxSSwo+wMKmaZ4/p7fAFtQGTSHZcQfL6yWSSTA3P929M6cZ8NOGtan2O0Wn+JFI4Gso6KPtOCre1SxfySHFUCEOtKwPyX3MMxG4KLzXzL/DhY7566yS5tJeWWLnUdab+hNGDsI5OFJ6vBK/NdD4b2pfa27vIY62yOMe2mM6H8qDIbuoKD6Lvt5iSyqdVC1/np1PJu289ZvLXxULevkzhWfV2SlLTQudaoVg5FN5PatqXP1F4Lx9ep0LrDOG19ilkUhvvZWmpUz2qFW36nBvt3R18WBdlS6DFM23gXHJld7lYsCPJtCbwLJ8i1BXe6NTuqc6V4s0vnY2YdenSnIizl973W6fz8p3Gf9E4qwnQIJUah/rt5Ls/k2u7Zaf0ReEyiHhAGaLm0DEYRfH189Q1vvWfUMvou5nC4VCvA8izh5Le9V/yoPdgkllfAF86JKlJYCQn44PYmx9gHKd/KoxsJZcKdCSFq6F+owHJ9ASSwv3NFLy9YfPxVfDyBSpsdGJGGo2F+/JiJikc4rGJ7VaQI8dwsUeTS/eH4AeeDikfS861oUcyya/wOyW5203ydhhe98As4ZRfyZ+wnkJeK4olFB61179dp9g18kV4hYRjHV9kn660e5Z/qTMkX7X7Op0mhbqJYX5jVy1btnz5smXLly9ftvKnwiGxFJIUI9Ixo9VjCi9VwJgDlX/PTO21Vzp5nCUfVgqL64i1FB70DzhEIQ/ZPtIY9bFD+LPttYWeJx8tJ7/CdidOanKHFP6kKto7vqJwKn4e6d+qWh4EhBREwf0UOui68DreoYvjsUfPxWwKj5VEwULBdu+wxgGfLcrXlsLMAaiOERQypeMQOkf7dMnmustkXG28boWxFGZr/AZrddLj6Zw6DPhShKl9gHy1Og/85n8b9x4fbu/gEFopfOhT8bTDdHw3nLNCSE17F18dP7bzt7GfvtO8hEKZaAonAu+/pPPTlxSSpz27OJhF4TqlXhdQ9CmFwskYT41m06bX3knhj6r7vqsxqdS9X6JsJq0Vx+co3rBWDcOaDSp7vpsltDarYcA16jqe3To1zruDg4wsP/IlzQo3orcmpDha4/UpzNPZpVrR1UySUrdELJ3TEh5cOPUFBmhiDZmxJh+qd2rfvn37du061YfXzDRaLNon+PD4xYcJGdRtUfgWyVdCFz/DD9QoPOWpkAOap1CE98N85+9ONiV07hC48NrelVM+7Ny4go8d9a7SauG5AlUf0fBlwzw7KRaRN5rC5l+xSfch01bvu7yyQN1XdFGYsWdZsYBjFCGHIAcAwVEkk5YXAfy7vDDjLNzv71c6yNcvrOng8VMKYAatFj5sgO0UPeEBVfEGxSrORMiEWZ81L+nnF1TS1+d3igt81S9AwX/6Q428VxY586vnZz4vmKdip2+qYBzFHIWHaqDsmRdZ2UKu9cm/iRQLRBjb3DaeQkPhdFuD26RYIOSGfN6/kczOfHq2PkrsptC8cBKqD+tROcS356b4X+w5pEgzv5KDt8aSf/rVSqHL8fUwkaRoIvw1T9CcDIq4IuSRuvg+nabTx9uq7CbFFRGmz86bZzZFNCG5SZWIdokpEQEHycd7v62H2uHIqZUW3xaS3GuFNgjhTyl0Fm4oorqc1uhyzKggn18z6WLW4rwBn92ny44THVFyM/VFMjui8SuKC8k1A6Po/PjPLrYc4j06mSRTLk4q7TWTYkqYPRUBOyk0vtHHz957270ME9mxx74K8Wx7mhae6+CT58sTsdkm0u5s6oaAd27S7PUw9H9FMSWc41V24rlkknSsD80Z5WJIPlzSNQ9QOo2mhRk/ePnN12hSqO3qmxfleo9fd+jQ4cOHtvw0oIbNq926FIprwvStXfxsNQZMXn/gyNHDhzaM71EGoe9HkmKGewtgwGOKGTK9KhDQad5NkmyRMwLn3T/6ebhnicnzAj1HpxgJyX96w2O+g66mX5rdMRR++UOCgkMD4dNo3MkkUmihkMlnJrUMgF9wcHBwqD+COs+/kkUXhTuC0OikufSf/D2mTipvL/HOjgfbi+QM2Hw8AjtuTiSX5EWb4y/1mPz3N0EI20xLsxPOb/9t9JCvZq0/FcfX/vjM+mmfDhk2b/u5J9m09HAd+H56Nskg+VQn+Mwkk/f1yWf3tiNnKgBvp5Ai3FMb/h2m7jp28ciuKV1CEDDoKs0KRdNEaDo7M/H+hUsn9kZGRkZuW2Ny9aY9kZF79x68eOHGk5RsB82LaEIxIYwZWQB52k/afuTC8d3Tu+ZB+GpNhOTHyNH5LwpJYczUUoBPUKG8PkDRz05l0mVxZGXGXTu5Z+0vkz/r27dtw/qVShUsFOzn7AWzdl8/Pz+/wIIFi5Wr9VbjLn37fPLjnDV/Hr12JzPLodH1cyNLAV55Cgb5AIWGX6OzxNTMWZhOoe7zTcO6VQur33vU1ickRfQk5emtv/evn/Jpt8ZVgmBo8wkJDS0RViascr1mnbt27Wa2S/vmDWqUDQ8LK5U/NH+Atw2GPhXrdBw0/vd9524/TxU9EZIJO0b2iggr3/7zNfHUFe5AjlaolaonJJkYk0aSGp3TYg5unD20W+PSfnDOU7hcRJP3Pvp2wqwV63edjD57O+ZhzLPUbLqcnfYiJiYm5m702eio7X8snznhh08Hdqpbs3g+OwD4hTXvPuSXTWceZdPZISSTY56SpOhpfaByEpTXEYoTKTTWsm5tndatXpkADwBeRat0HjFtcdSF63din2ZpdF3M01rtVVzMv1eOr539/dBGYYEAPPOVbTJ4/v6YLKGxCJ2Fd/MiZysMNaIIydR7UXP7VvIBkLd0rb7jFh+8k5jpYO4VkkKTkpUWF71y6sAGYcEKCKwxaMmRB6kkRagvnAGV08o/pLMIybi9P/UoD6Bgg3enrDn2IJn6ommSW8yLaJpQNyPu5Oop7zcuDtiq9Ji2J4YkxYlpzXMa4LOepJBa3NqBYf5AmU4/7/7ncSZ1RUT4phUR6mY9/Tdqdu+ygH/pPgvvOqh7sgBy/sfZQsZs7huIgAr9FvyV7OB/qpYavei9CoHw67LyJikyHirnVXrIyxOrI6TTlMhnJCnaf4kIST7fP61bQZT84iiTWiAX2v73ZRG8NfdKMkmK8D9XhCRTri1uhZBe0/LmBiCk7+FsuoHZZz4pgtzZ5ihJ+e8Tkhc/8Mp5Sg1IJIVuoZAZkzxzHMrHUOg2CrOa5rxyD0mKeyAkXzWCymn2jpvWH6VbKDy7enMfT4Wcb7f1y3APtM+VHblSofRNt4Ax1aFUrgDUOsp/n3CnHblVob9oOUdMWiVOYjbnaPI5VO4p+JSvWSiaJuJkYWZSUtKrVy9fvnyZmpLuoKUimiby2pgcnnugbJsoFomeriMzPenF81s3rkbuWDtzxPDh73fv3bt7u+YNIyIi6tSJqBNRp17deg2adOrdu3fPj4aPGDZ24YadZ27cev4iOTNL+PqFx70Ucg8GigsiIjokUx9dP39i14Lxn/fr0qBixfKVIxq0atm8V7/+Q0ZMXbhgwcJNBw8fPnzo0OHDhw8dOnRw86KFCxYs/Gn4oH79+vds2bxuRNUqFWu/3XPI11N+23vq8s3EDCMRcekH2HJTpXgaiybUfXHl0LrJXw3o2KhS+bda9xj4zZQlK/dFHb71LIk5OOnZvVNRfy5bOPHL97u2aFq5eqtuH438defZWKGzaCJGzGiCXB201wSZ+fKfXRPebRlRrlLTTgOnrj/418WYpEy6KKS8XgPTGQkx58/sXTa8V5u6Zas37jVm47lnGUKSoneuaK5SGCfilHH78IohbapWrNtxyJwj1xLSs4WGYpYiwpwoIhRDCg21rJSYvzeP7dOyeuUm782PupJAZ+FiW64C2iaRSbt/6Fa3Vrev5+27kUJ9EU1ENBG6npaenvwk9uG/Vy9Hnzlz+syZ02fOnD578eq1mzGxT1PT0tMz6LIYUz/u+MKvu1Uu12Tg7CMppPYJcnmx6Mj3I2q8M+/s/Uw6izONHdnpaQn/nD+xacPSyRO+frd161Zv1anXoH7N6tVqVq9asXz58hUqVKpQvlyFytWrV6tevVaDhvXq1mnWuvXbH3334+w/Np05f/tVWma20FBEhLoZ96LXft2oVO13tl2vn8sUQmsN3pesUVeE+slP7pzeu27OsC5vVSxbukyl6tXrNW//wdBPJvw05deNe45Hn7/wT2xcXFx8/KP4R08fx8fHx8XFPbh04Vz0mYNbV06f8tOIIUO6NW9Qq0bVsMrlGjR/d+zijQcvPkzUqCsi1M18sKxnlRDk9iZLnpIUITU6Zz06tnLaJ+3qlClSuma7gcPGzVu6M/pW/LMM5sLsF/H3zx1YNfeH4YO6RJStUqtx/zG/bLz0groaRSPJ2CVtFVTuUWrwU1KEuplPIqf2iahSvFDF7pOW7Llw61EKzYuLFoirNJ/++NalqDWTBzUIK1uz0ZBfjidk0lmE5ItpnsjFoS8p1P132/CIkpXr9Jq07lJihkZjMZN7hcaSmXx9y6SeERVL1Pny9/Mp1NdqQeUa5X+aImTS1kF1Gg+avftBFnVFxOBNKiIadTNvb5/1eZuGvRbfJanxcXguAirtdZC8v2xN9FPqigjf6CJC3Vc39q8+KSRvdVDI1d4dN93T6Cya03+lJkLnpye/KYTcX2XQ0iP3hM6iibzpRDSh7pO/1nzdzB+5XwFQ+cu1/mzu8XvpDuEbWwxIcWTGR68d2btyEU8AKveZVJ6BFbt/PGnrqUt3nqZYIaZfi5g2RzI18cG1v/+c8VXfevk8bXBWeJMqG/S9gss36zHkk0lL1+7efeLv68/S07OdcmtGxvOrfx/ZvW35L8OH9Gxbragv9JVNKbyBlVIKxsorT56CxUpXrVunRZ8+vYd8N23+omV7og4cOHDo739N3rpz587tm/+ajY6KOnAgcumi+dPGDO7dt3u9ulVLFcufx98GY6WUwn+2snvY7XYPTy+z3t7e3l6mPT087HY7/v8EAVZQOCC+HwAA0G4AnQEqwADAAD5hJo9FJCIhF8wF5EAGBLYAap8FLg8uvtH5RfkR8pVYfsf9v/V39k90fVJ0N+nPqB80f8//Eflx85v9j/tPYp+lf+z/afgA/Vv/kf3z3Df8v9dvct/b/+f6gP6T/kf2b963/Yftz7oP7X/lfyA+QP+i/5T//+2L/yPYY/cP2Bv5F/tP//66n7m/B5/ZP+F+4P/i+Q3+g/3r/7ewB/5vUA/63qAdjB/VfxA/Xf5UeD/5zw38gvsrvM96DJ31uZq/vx/M/wXoN3w/MTUF/JP6d/ufRr+T7ayzHoI+xn1z/seEXq9eF/YB/mH9f9Jf9H4hP3T/Z+wF/KP7T/3P8L7qf9l/6P9B+YXt3/Nf8t/6v9H8An8q/q3/g/wftYewv9ufYo/Wj/jp+lhaUB5H5kpiCdSLFB+evMsR5iuGo2nITiU3ogNSQKOxt4+BOE+ztQdFiMwkiLQ+Hpr+3wIPvnzfqEUfwArxfFvuIR8CgTeiBBnb1l0AbnmTRURY7cex7aFlpmd5WiZPZ+NoMadDczfAWVSSg3wPUNuf6Xg/zb9kim+JdZusv2+8BV0z/5Mv10keX+qDF9esI0dbQYhbcKEL6ZKiBdmHtBAJeCZ5bJ7c5S7OyYvp4I+sxANGM7T1P8y/jTACnivXdlZNTYrtsUe0VqzduSBxKhd+4rLoo55vgDDlOMgDedZKdYvdNOO0MtA5QRdTCIHrfrrgy0V/8zx3OhniUwGgo7RTaE5O9fDiQLjSadKuPjuV71yCA5TD/nf/aV9qq3JtuZMItN+xk+IzDyVHAItoYO35CTmO+jHAzUUmHGUbBvdu/rR7sg4oPGtjTWCFux2hvq/ArQUGT4in7ftnYFDL0aGRpUcCFQe7OdJu1Hdn+iQLaYZd9mfetFlxC2lnW90yFlFVB1iEwIkDWtRoJJnbNnpZEp1Y90PTPg6O0OsfbixonKxXU02BGgnJ6HXAPukVAW9CyELU0fMz6Jeomy+esnWBvAzkpAnuPc6TIy/k2bUWyu7+P9MzQFaWRtAiSuX5fuVv3JzsQGlJJhXZ2h3GrIx9voZXiHXa6dPKDtkN6Zippaq0+XWkdYEGqSusg7762y2V4dJ7RG8VEmnr3GdQ1U9805h9pJkXEDV+O8kxeRhgO1C9AI3JvoPJ5zrJI3iQvQluEcnR9lwePRPFw8bWiAD+/gbQP0LvhtS/TXHJ7qah1WyfQDAzPRQu7L0efdNSWqzB+9o4PERxce4vkJf3qLPnUJZeYGDhpBBcqdZvhdWP1D5DsO7HkPdQ5ZF2UlrnzAgw917AN+d3nEzKCgZjzpNTqNCO2iOhT+txRpdhTOONqjKRq2AziNz6gu0xWGddfQkcNqgj3Z9h/t+EoPOz5qdAdArlq17TkvsIiwbzz50+x7XOqPw/Xh8YKCDdOFBrtRhDlLvNlER1aYCTRasVIvbmLWJaDbfZGCUl/oNUKyGBR2t/v+fzMYobl2ueGZMsJE08Yh8PqdVarrPdrXlD+KbVtvcuA4mo/NQY5fpdKU80+l+SBYuwPtHGaZyFrJZxKyVoVoqzUOAAEENCIOdsJq7oSWW+0HRAPwnHPejmfcbOSXJl1TlBTK7aLz+cDjunWtBYDb6TAG71IArWh7JplIwNUXdCfpDZqv7L207EardfMmn7FBOVMZQgRs9si+5SeiF2PYOsaCTMf2TcVDYwQkLpwe+tEWxphoC/U5kFMzGt3Y7GavrHK0kxe02DBvPQevQ257OAjbxunjfFXERHeILtql5tSr8CsVNun7TEbrBSt7UcMuEKWs41ou2svUm8XfnjDaZhijBza6KNk02Jp2E1bCzneDdpy6zvgVIRRe1aUBKHbKtEQqtIAAA5UrxvNXlntbh+t7N07n5956TC4AffXAJnU6XMaK0Tyzafsc16dwA996AywhFf5D6QJvfPxmhsHmFr/iZV6vx47VirbdzzBXykhc027Pnxpb7o5zbRHlu7jMN3e1TVZKaUCLCzDnnN93NTZK08pL/F/edumcReSW2RwcSJ7sIe/nqogSisP52Bg6aPWLAMEJpmDowcZ8Q/Te+qyzbDrdv4AGwZTh/5nSbeZBdPT/F9Az7rq5XaHzwpr1H/qXbpJ1m1kpooAAfmP8j5wQdb58K3emCB5D3Y8NuCnzw75cxY5ZAbGeo+WWPgRLAmb7ft+76XEli8K4wwy6zFdvdOEEcxVJd+4LlQAd4vdDYvvmSSMPe20YqnWkQZ+icIw0GiKetDhs6mwuYHMaFuKKb0yIKkGo0qZLFQ0O4pI3W4qroS1+bP/oV1Mtpc5rtvL5UWQV+eTbv+8+W3rWjl8k4AEwOPh6uJ9HdG6DdlkIx20cTa61+uEVIaVka9+YPGvnwu5zKhleiOdD/KBKG/TiMpkDPHGJwDua8rTUvxWYPyrPTvHTt9yYn9p+qV3kuioNBj/IOOzVovEitEWzAVrCALmWLAm70kIO/Zr5Qyt9QDFr7vjthE10bsNiS/0d36Hx5LYbbu2MCU20veBjmNk6hxYSLWDCdoCuJqgU/N+JmOJ+/oZpvI+RGtq9VpV/9zdP9TDkWg0QbftMqOK0axoiS+rdXu8LC1dd7t5Zwo33eN4WHjLFkiCKcpYWzcPypSzW/Aa96+a3W4VgwJ70BpdfuN5dMNlugbDSOmsC/qNpOpoBnqBiV40ZyfDIIBKvLQR/9XZk7N2Io0PVEFS/dBLI+Javoacj7CftGSjuyE1NDt5MlPZCO3lrE1VLTdgbE1ne5uchsehGVupwojOD6Atbf/4w7D0YeMRz2O5lj9ELLRx4wWIVm2d/JqXGEKy7AVjq14gEouhxGIs+jHe2rLy020PLJcx/dlTMxmJUcYQudNuSfe3YfTwVhx+8cS+MEmNff9H+Qehf1AzoMVUQEiO1VSjp3szuR/EIzeqcBKkb5wLYuvV+GdEBrWwzv+J1KyvENzi59LMkMkpzQU0aYjADXWRt7oWLU0wih2D5BwJLSf28RuLc+uZ+mQRks9as+XupeTi8vXZipRj6cY0lOywJYDtGhzqTebGdDmpHfM2/7zU0tCJlSzxNYE/vGGWtxca0VROVxggv7Ex0S5E9gRheGe3saZDIhLLSZgVWQ4sFPYAW3an85v4dN7aDnnFdFoGiq6GlJ3SJ5+9XG3+wxVNfqgc7+HqRR7SnY4sxHYvsQ+50UZvrXZiVuGfUzZfpf7KFpB85EiLWdrb/UflGDGD933UFmnndjzR4jVCnd4mPPMF3V4h61hGQca2HjSy3g2khf8H6xgqmlMspGu3o5/RIVBvnEqfcDXTkVC2v6ad6D6LVVCL6yMaP+vZWaymCORfZudglJFIdCif1STmoqabvh+ZJ1YXCzxhRAd6HVqGupiJleBtqnAE2CD7T4gPPJGgH3MW+w60q1VZyQHgz6ReprNn2X+fgQjA/HinsAiDSsga4kyApQ8KkpTBWvDU8qNxKLaeLxdzUWdxXBdTcT3WCiit2jqmHz4HAYl1JQZVC6voUEYeaho9tJvxeSZctkAL6AevdJmxTcym19S3sg4XUaBEiAQiFzhRPUJaNF4Gyj1AjJp8VgfTpLChTV6EJ7GxM3Ir6KqCDgB1IwjGz0gEF9cQx4jHNJlLDJ+AEBYn7Vr7o56rLved6yqMgWqqind6Y5DFYC4qkVqKETUIYr7D6eLHxGgxhgLl0CUX/tTrtMHWMF6OhrXG01gXdxml+bMLfexloiwZ1SdkZfSnJHd8tj09l9NS454pldgvj0xgYl0K7ILNgpH0m5V9wamdjcX5505B3AvDFDfhCQkKl1Hs/LR1vIuInxZn6W0tZ8spYBwbqm0YKL/yh5P796LXyHU4eCBky/MF8B7grhRDJjn6L6hhiCgFnKGGFDN8yl64iTXYnxfFIRUSTGnOYDpUgCvhq/hP+w2fxnzT7gfL3vcMVA7rKd/3tixXMHal9O+jFSdpxjJPQ0GuixfAwt3PfXC2p9+nuSr6wAP3xYyEmrJf4PVCKFi0D2vDw+T2fvoKyB4TKIp9Rw5xuhEP0s1bH9H8MeTaTjWwlmcqMrvKQKFjNZBC8BP+UFjrEguuXTUVjpXOh/EY5PldpjK2J/KYf3fboaa6rbmiMJTteIvAcGHZgSxcN+TWW93jcmwOtRKAYwJO7l7dlrBsq/2UA2ZlXHDdrItyGRVaq2rY1BUz2c6GgVQ+ayVyfl+VRNqIwSbavWl3fS1RvU1VOT99vF6zBc05Z1OmBF8AkN6IkGxhlCzMojbjOmUUhlzH9Zsoi9ZovQSNMvgjMV19QEKiVfXhUwRwiqGon/ivVxvlBRrAGqvVd/wU1SRn2LbUvsYgoUcoAXmCMWp4PJ+dcMk3r+R0EKm4q/7ClsN816wAGT+5w8Wb97oX5KW2bdEPy3eHOeC7sSC+xg1ijRYAYJAKo4uCdwt3hPOqyqG725oxQg8OBddrUVJQEIhmy94GeD+HjL2MqpUWvEutj2cc/A4xSKIn7u9bie2rbUXA6IEk2gqF508u/MNO1CK3AXFQFUHsHVd6/BipYArujNqjayDhrFh26wHupGUmpmVqWhULZntmi6zTUazt920qNcgwxnI5jyp0el47FBfE/Ai9y3MInZVjcCw00l+uFULipKYMTLFmlw1uUBukj2p/+InHXXJQ3MzyEyYW5CQ/h2aLlO40ZyizfMULy+Pwvyrt67NxPt1MugIaq6E8DZZ1n4ZCDrmW1N1FUG0/+6w5gyHM/NR8w1EmkWX/lqwJuQZ/N+zVBuUyVoc35Qb2rDasBnGUz2Frqi11Z0ZreS5KNrrR85wfz+htHayfJn+2yA+DHDY0Sje7PvqO05HMFeVHWu0ov225pJo64EUt44o/uLUk9qbN3wKTqi8oV2mohuzPOlT6iUUxEkFBxv6Vjp+8qYnzyKHQsDzRiFXmpgoVlUWvej3bEHbsN9TLCNHHOpKtg83GuLFArZMG8D/vaOwbtLK7lKKFzXKE0hH0p27U4cpiYFtl1EQ9raJGdYXAE7vbkNlwiHZHFnS4L/6kknRREobj+dcipLA+1PgcISniUDBTynLamFC+uSz6Jwh0xvvluHjbRyLj+YywPxeH80blcBYqMHuwRo+qTR9Jn1GYjd7BT/3mbASTg/u5Axzw6kuuFr5JC1Zo2EbO7i9f2rupyWQvTj5HEMnMX1Vy3L2APw8HEWIRX6ynkyiA48Q3+ip9Sf6mSG63cSjuCz0dihho08yzb1jWaM53lTAH/U98/ufy7K76caFO6M2dPOsWmknAxjH3HZJPHut9L7oHa0JBKf43aCE2KOOgk32F4N/GgRii7z/qVtp+AV+WAou6h4TMraRt14+xdaPJIhrLNbAupVWb9p31nGsAdGPRy5KSW6pvIfSd13pOPAn7S8LUHOMvbbcnKa5jOWm4NGMIFwkhB1/MMC6sc/qUGUAP3Ud6z3T+hO08HPQJ9V7G51itxGMhJgt5RRuYPQXHLaagbEvOqokWTv1UmcQghoc3AEKB1B8SXMudW1wjXU2nF87Y8hzYcGXIVcrgyUkUJYhV3t5aarjhQov9YL5ZsgLRP66J0whvR7x93db4jXb3SGak5buMsZ6f98GGiR963uaORIL7VJOfcwlt6RlCYCB/VuJfhWDhTeXqyfXvVaA8thfKKscHBCyKS6DkO9xq4Gb8DmAMlHq9pLWrHmTBi+YwLmwcYLvgxSDv9ZWlkLtpac4JK9mYS3rg3Z1cVxqAdBxSbv9ZgTdRe7eqqMGZ/d66glSlngEbmNL8nesCTRdj/nPR3zLFp74U2O3mWQeRizpCWOcuUE+k3FiZ1jnO3s4VgWYSrSBaoD/AaruV/uQTD3pFg/aNnrZARJXN59xLajvXLxRuyMIMcGVjVPOV4Cs6mTBwuXp1r8y/Z9Y8PQNOmXh3Ayw5+rGV2mrRyQHinivRE7TO2iB+7BKnspArDu5iVj3PEPTU0AhAEljkyedyyE159XLbaQfnct47ySuxUhGIkO/9/fA1o9VhTi1r9KNXQ0gHecsNt1pvHRhS/1qqcL6trTZSzG0JJVsw1EGo7eyvtr+Nywnz/9xbrDHynvma2/IjR8gog/bmQkiFF2YafwV92f8Q6RaWg87cRTXTioe+pPJR3g/UpiZt8oWCfoTDGmogCBg6GPMrOqj0sSaJQGc7jf0Szu3YVPKu9S/rXrcK5K2bJaS/KEjTsIamybWPEh78CW2sJP9PiEu+DK1FZdUF9wYr7ZPqT8QSsoyHiV89mPk7ha15uErskm94c+AqsZcdAGYdVDp2VXqP2RDKOPvkJ7QsemkpSiixt+hqQmqV1hCFFaJsq6kB7vGFaPQKcAXJp1Vt41KeHjT3jP+LJszAOfhGbe0TBxcqLtAiRb32FKjSgbYuigLysPq5tFgq8w8foicrxvnLx9BVjKSbd8H1KRACp7WzPD0F1z3dVUCssiiTGjTVjXv8JqNGs78879Y9xroZvX9z/7aKgoC30chgmC/Vjso0Csfuz4gM1vMKThIO7gNxRDgwqUmtWaUNKFHKwJDp5SwG6AsmjgCFTCo9/iK7yyJcRguccsNr1c3+BfNC7WKJwdCjGoic1Mh4LUtQg4o1vypZtKZnpHHhOuD8I4ltqWyUrqD7rmOj/x3lvngLwnwd0Hq2nuycjpDkvMGiiyjIuc8vgsnWiAVh3Eujg2BmPwNGCMt9GLLpJX+pG2th0EqRSTLirVhNfQY4PxqaR1T6Sm4RGAZO5fzBvbIxHZtwlMd7aX7kQBekBwmIWTj9Z2WWXLho/ADGRC+jVXXR6+/+umj/1KPibl3YhSROTCUVyjhV06/VkC0IbMJD3J6zJjokKK1sLPbVqUlPgcdI3RdUVk6ABY/d3BM3FJMCpyLgMZSLtxro8FEw6bG0S/qPI7K5xUbHasADZU3A/4aHUM45j2Kiv1W+qoF8VZ0ag896+aok4bDSDO3ntYvYIqabFj+zGETk6hg0k8r286sLJf2kWhu4lnISxIOIEhEwyC9rHRTM/VsfK+WR+0edEjuzxmXwbl7KtfoHWr/ofVJEHu+12ZNjT/POnu94ljBhaQj/IZuqBMbWQyiH2TbFcZgvrrC5CoOML3cjw8gshHIGveVQvTrFMP20ZfkK1UjfdxOYhtQqlBYGQZT2ncc6KdEOJaf/0RpmcHmp20BihgYLfG+PMJyEHypH6LO70pxWgWX/Rl8qUUNEXb4oPCrdPGkVRUtjUjwk3zMSa4BhfukPTTgMK9aBP7D+h1sz45U7AQiOUhTR0O2OOuy5asNSCJNI3rWrmRQOsKvx0GVhwcSUp7O5tABKejOuCgcZIIQe6az8QHAU912vCiBlPNH0OZvTgbnaa9XjrV5jmZ3NZ9SqXyZOwxt+JX+TJk3eZKhTgKkJ0KmFjnRa/WpVnMwuzvzNqJAS/2Rpfh7Qi98KO4xJxpq6sI9eT7p9sqhgDLvJKt45UAIwDp4MSW3jSXwsxvXU1u+0x7MYhRcv013L/RnbOj7HZsm/4mnGx9cay3+Pkou3DisuG80JR8ZIzzu6rhdjgA8TBMbFliWJs6UkzJRXDQo1GuxQ+68dP9tkqag1lmOI1OkTYzAyE83ArDjcUEUpWiIlX+nFU2ZGL9q2VOsLlkjN20w+k5MJUoq1l4DEhlzBh91FarJidZ9vQgcQPaoUF5I8bW1gkqteLSaIEFRufX3ac8CwhAJyLy3vBQgTbxv7d9DLvVtg2Lu5PkYh9A3yxD2pG+a+7Gnu+AKxqiOOmJy+cycER8izjcVUMXAJpoe4jckMgSsMUBHCGDbAUV58Ay667Myo1o7SyWDRtI40OGl0v3tsd5nFzmPPT2S5bu2vIJ4Ac4BjaHUKR23o/Vqs+FLINndZW+PVYheUNELMkbO6t2V6E8QsthNsgJLyDBiaLOB9xC5lPyfz/icc+YsxCEVngEaMl4+rwsd0KjmfmcYA7mNZkS1//LOMoCVb4SLNMLoyisFjC1islBFTZx8kJupDTD4040Qo4J42i0O0b257Gcr7UXH/MUFez1MZtGkWUwGhMcEDC6WP1rsb49/B9FqAh48JPj6OHV1Mczx1ff/0Eg7IDpQGRhc+39/xWbax0MJwyT1orxN7ZeGwlG2RB0K+7W30oUs88fLeVqkV5Camqu5DR6fZjZTfzb/jThAM7mmZASIlYUwKp9Vh3IyHeRijUVKlG0jRZifkP0eQI+i4YlcInWEAqnja+5pMBBeT2bGRZ170djkRv3mSjvz2keeStyOwZz2UMQTznRfIn8PkWLULdkJQiClomoiBkIBxGlTikJeHUbI5aBuzdnaSBpyO+PfEUPjY3rtunzYG4ut/E7vg+oW6JNN7nZ8CisUeaEo0W2vf7GJOZ4r6mIaSoaxEAsovcfbJ+hun8kcRfH6ypVuIvoKqqjWVeGfxXEZC5rb+nEQBllYRnibVxKe3w4Z+NtIV2i9LjQVB4LtlEAhEdCLlnL/Sr7B+TnDsIxgW6cyyGPxvfuYePgVPVFC7oZa1K11euwdMehv43FeSDAUrLkT7TaPzQAkSEWe/TGDqyLuf+OnzZrmHMJh899ukkwFvBeuCpIxt0imB9vCiviEgnprR/gIkkmw3nM8NZieQqFydxrYoAstJ4zJUABpKCRm74Uo95WSJczruyvRadI7BHUOqAWqnl0/r136GTimQYEbRzSngeTgFPX+feAbZymAhVsEKIhgDJRclJzj8TpU7ov38OZTihVpNvbaK5IPQYsl2a+Iqb8PAyNa4EROGPypETDH/peFZvI8iwnOkcI49YW5abOXiL/lXKWvEQIv0li/re8Eg1zBFW4ADX6H/18uDATzc4mk7E0ZLs8TQS3HeZZkI7vKK0+ZXZAJbu/M7uNk3NmW0heLpBvZgKcm5bDzPZPZpIUNEe8ecudtjEYYBhn8cQpfTNLe6A/VjVv7iJmSKpyUoYMCFwlhGXvqIOzkH6PMgPympK4RDvFUAbcHL+F9q9fjGoCU5Y3pRU29Faj+8bvPk2kXrjYvg4XQBQZdKAiorllOrPsK12Cw/g30zXCZoKsWpu04V9FKCDwW8pSxl+mjfWYoKsbWfJ7yKv2KpK8CD9WFl4AqR/+6NdcNVQlUC02BDR+apRQZJKvLIfaEafYVf7i9CjQb5rUVnTinHzfnHMYR1et3Enlq/cBWk750U2Y1ZjoR4M+YDNqHuWVjNPUCWJ2tFoe8q/Ylqu314WwXmTgOFoMey8tC7poo68+OaSMzXZMp1s240Gn0WIGs4wWOqxyRsvs0dum5WifTG3sAAAzCf8UbCp5NN/aQAACZFTF9zXCx0AeCVTk4vBe3FGTUWXCbRRZQ8r8FC8q+tfNCHDX+tBdkPaC23QsfPdb7JHocGHinVrNkc688oPyBoK7Sw3hPJeLMWkr9GIua1aKSSB2TLrKtZNqYwhr6jj+O9tQgQNHanPbxxFveZfL49Wyo80ehf5ZVA5qmSC4VTgQ6RDy6FRF/6kWvNLNqSdgKUAl3GjCiVEMQ2swmLEKJ1J9WsOmKGCk3D68SNI6BiU6OGP540/qLtpbnycVOnwbWloZiKc9fUXreKN8+pkInCZBQu7HwEbyWCKzENuwH6rw0j4M6QdRjD9/saPzTKV+r6h1j7gJbvvHVDHllxGKe9nOkxRp522cX2yEa3BZHcuXWsNYUIBrbQ39A73WGrRGFRZUr0W1k9LsDw5YN/DQrKxecNZplrqPPC+dW5b1+y7X84c53ZMlxmdpUoli8BCzJKbL0mBYGy/m8nbR466WOXW/ELNjoMA0w0HTm6RLPmcTVSqpYxlMX0ZFJznVObTti+a0K2ZTqeUSBUlag6kd0L1+FntRIkY/odzDQ4t0e5Aacx0CTYY/mP+fjdySiiPmLs8BYeTG3xTI0m8uVioDdlrMn9nm4zcV547sGxvizZA2ho81qHPYV8tmqpUM0W4rov8f3fIHDW4CQHqNPty0+XfHfyVddCq6bkcuB7MiMtbfVLcnfxMDMUCJeXlAry015LH0i0TNvK/A6FYaUQK1raKJXxot9bZuZIHmmNRl0lQG6urhLPySjAnMRE1DNQkfpT7bTSuICkIcuBg4gxe2Hv14SfS0rOrST6rNiqTR6q0RcEeV/YaSn+D1UNTlQWNsvkAMkSYJ+AXT3rVh6jhGiLmDzM46l5pQ5fV/DLKoCFWCWkju2Cp2ltDYaqqma1rtDRsLOJlanzIs42IjqQ6iILVl39L1kZmY1e5b146rwxIpCFNhGnz9y40Vh/TTmyO3LxN0E5RrJ+xMkjbDAnBCLsmM27IWRDWh4Ns9Z8hpQ+bwpojWzP6KxJ/vnlbsGpuWtQY2fWOBB06vK3mDY6Xgmb5nYH7UgMzg48yt/V1reOtf3MskC1UZ5w1y9ol+1eBYgYlthkz42VoR0OKvFLIqY42B42SRIgwEi5fPXcgU3ezdh3Ty2AXMLObe+hTZy72J/kGjvmZJ4EED6s421hj0QcWP5wGt9AApQpQSuOrLXkbdrBjfLekDiBUs1s+4jAbQz2wKiBgS+1UwlJjKnrAnJJoIx6SyYiR8unCj+BIm3t93Kd+ENSpkibQRAsEFcjy/F5q1eQqaG6oMkm2Dj0BDSWwCeJ1OjGE3HGjin7nrzg5G8pF6qDTAWocQHfO4NyzA28h3rYAlJDDDHYUBMfXiMk0F7zOApxh7D4frf9e6ILG0ZxHLjxjcJYNGOfCT+ZmpSRR5eu7n1MRg6Fp2VIUT5bLJ0OYPgju0n+28RaYh7SXCFXh8oO1XksVSsYacZvR3yexNluPIsM5fn80burp8ZZfM2R67SY6NMB5kNArohyYYAGECzvLSKWOFbWwelhw3h7Zx7rG+mh7ikLUAAAAA=' }
};
/* Explore the ʻĀina · systems/wardrobe.js (assembled into puna.js inside its closure by tools/assemble.py)
   v3.7 Wardrobe: mix and match by slot, and shirt prints.
   - Slots: Shirt (the outfit you wear: it sets the power-up), Head and Shorts (taken from any outfit you own). Outfits are the
     Savy Studio and Rasta Rooster booth outfits in story.js (studio.outfits); save.wardrobe.mix holds the head and shorts picks.
   - Prints: an outfit can carry print: { front, back }. Each print is drawn on a 256 px canvas and laid on Iziah's shirt as a decal
     shaped to his chest (or back) from the shirt mesh itself, so it moves with every animation. Prints: crest (the KHPA seal: the
     Hawaiian Kingdom coat of arms with the motto, from art.js), crown (the royal crown), khpa (Ko Hawaiʻi Pae ʻĀina in gold),
     motto (Ua Mau ke Ea o ka ʻĀina i ka Pono, for the back), lattice (the diamond lattice from KHPA's kapa watermark).
   - Outfit tags (story.js) let a mission ask for a look: missions.json "outfit": { "tags": ["kingdom"], "hint": "…" }.
   - Bag → Wardrobe opens a side sheet with the camera in front of Iziah, slowly turning. */
var WARD = { decals: [], open: false, t: 0 };
var PRINT_TEX = {};
function printDraw(id, c) {   // draws print `id` on canvas c (256 x 256, transparent); images redraw themselves when loaded
  var x = c.getContext('2d'); if (!x) return; x.clearRect(0, 0, 256, 256);
  function img(src, w) { var im = new Image(); im.onload = function () { var s = Math.min(w / im.width, w / im.height), iw = im.width * s, ih = im.height * s; x.drawImage(im, (256 - iw) / 2, (256 - ih) / 2, iw, ih); if (c._tex) c._tex.needsUpdate = true; if (c._thumb) c._thumb(); }; im.src = src; }
  function words(lines, size, color) {
    x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach(function (ln, i) { var f = size; x.font = '700 ' + f + 'px Georgia, "Times New Roman", serif'; while (x.measureText(ln).width > 236 && f > 10) { f--; x.font = '700 ' + f + 'px Georgia, "Times New Roman", serif'; } x.fillText(ln, 128, 128 + (i - (lines.length - 1) / 2) * size * 1.25); });
  }
  if (id === 'crest' && window.KHPA_ART && KHPA_ART.logo) img(KHPA_ART.logo.uri, 236);
  else if (id === 'crown' && window.PRINT_IMG && PRINT_IMG.crown) img(PRINT_IMG.crown.uri, 210);
  else if (id === 'khpa') { words(['KO HAWAIʻI', 'PAE ʻĀINA'], 46, '#d4af37'); x.fillStyle = '#d4af37'; x.fillRect(48, 186, 160, 4); x.fillRect(48, 66, 160, 4); }
  else if (id === 'motto') { words(['UA MAU KE EA', 'O KA ʻĀINA', 'I KA PONO'], 36, '#d4af37'); }
  else if (id === 'lattice') {   // the diamond lattice of KHPA's kapa watermark, in navy
    x.strokeStyle = 'rgba(27,42,74,0.9)'; x.lineWidth = 3;
    for (var k = -256; k <= 512; k += 42) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 256, 256); x.stroke(); x.beginPath(); x.moveTo(k, 256); x.lineTo(k + 256, 0); x.stroke(); }
  }
}
function printTex(id) {
  if (PRINT_TEX[id]) return PRINT_TEX[id];
  var c = document.createElement('canvas'); c.width = c.height = 256; var t = new THREE.CanvasTexture(c); c._tex = t; printDraw(id, c); t.needsUpdate = true;
  return (PRINT_TEX[id] = t);
}
var DECAL_GEO = {};
function shirtZ(m, x, y, side) {   // where a ray along z meets the shirt mesh at (x, y), from the front (side 1) or the back (side -1)
  var P = m.p, I = m.i, best = null;
  for (var t = 0; t < I.length; t += 3) {
    var a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, d = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]); if (Math.abs(d) < 1e-9) continue;
    var l1 = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / d, l2 = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / d, l3 = 1 - l1 - l2;
    if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
    var z = l1 * P[a + 2] + l2 * P[b + 2] + l3 * P[c + 2]; if (best === null || z * side > best * side) best = z;
  }
  return best;
}
function decalGeo(side) {   // a 20 cm square laid on Iziah's chest (side 1) or back (side -1): each vertex 4 mm off the shirt mesh (rig cm)
  if (DECAL_GEO[side]) return DECAL_GEO[side];
  var D = window.IZIAH_DATA, sh = null; (D && D.meshes || []).forEach(function (m) { if (!sh && m.bone === 'spine_04' && m.group === 'body' && /Shirt$/.test(m.mat)) sh = m; });
  var S = 20, N = 8, g = new THREE.PlaneGeometry(S, S, N, N), pos = g.attributes.position, cy = side > 0 ? 1.5 : 2.5;
  for (var i = 0; i < pos.count; i++) {
    var x = pos.getX(i) * side, y = pos.getY(i) + cy, z = sh ? shirtZ(sh, x, y, side) : null;
    pos.setXYZ(i, x, y, (z === null ? 12 * side : z) + side * 0.4);
  }
  g.computeVertexNormals(); return (DECAL_GEO[side] = g);
}
function decal(side, id) {
  var mt = new THREE.MeshLambertMaterial({ map: printTex(id), transparent: true, alphaTest: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  var m = new THREE.Mesh(decalGeo(side), mt); m.name = 'print:' + id + (side > 0 ? ':front' : ':back'); m.renderOrder = 2; return m;
}
function outfitOwned(id) { return save.wardrobe.owned.indexOf(id) >= 0; }
function wardMix() { var w = save.wardrobe; if (!w.mix || typeof w.mix !== 'object') w.mix = { head: null, legs: null }; return w.mix; }
function wardLook() {   // what Iziah has on, slot by slot
  var o = wearing() || {}, mx = wardMix(), H = mx.head && outfitOwned(mx.head) ? outfitById(mx.head) : o, L = mx.legs && outfitOwned(mx.legs) ? outfitById(mx.legs) : o;
  return { torso: o, head: H || o, legs: L || o };
}
function outfitTags() { var k = wardLook(), t = []; [k.torso, k.head, k.legs].forEach(function (o) { (o && o.tags || []).forEach(function (g) { if (t.indexOf(g) < 0) t.push(g); }); }); return t; }
function outfitHas(tags) { var t = outfitTags(); return !tags || !tags.length || tags.some(function (g) { return t.indexOf(g) >= 0; }); }
function wardrobeApply() {
  if (!iziah) return; var k = wardLook(), crewC = save.crew && save.crew.color;
  // head: the ipu helmet, or headwear from the outfit you picked for your head
  var hk = k.head.head || 'none';
  iziah.root.traverse(function (m) { if (m.isMesh && (m.name || '').indexOf('helmet:') === 0) m.visible = hk === 'ipu'; });
  if (headExtra) iziah.bones.head.remove(headExtra);
  headExtra = hk === 'ipu' ? null : headwear(hk, '#1d1410', false, null, k.head.id === 'crew-tee' ? crewC : null); if (headExtra) iziah.bones.head.add(headExtra);
  // shorts
  iziah.root.traverse(function (m) { if (m.isMesh && /M_Iziah_Pants$/.test(m.name || '')) m.material.color.set(k.legs.pants || '#2b2b30'); });
  // prints
  WARD.decals.forEach(function (d) { if (d.parent) d.parent.remove(d); if (d.material) d.material.dispose(); }); WARD.decals = [];
  var pr = k.torso.print; if (pr) [[1, pr.front], [-1, pr.back]].forEach(function (q) { if (!q[1]) return; var d = decal(q[0], q[1]); iziah.bones.spine_04.add(d); WARD.decals.push(d); });
  if (typeof applyLei === 'function' && typeof leiKukui !== 'undefined') applyLei();
}
var _applyOutfit37 = applyOutfit; applyOutfit = function () { _applyOutfit37(); wardrobeApply(); };
var _wearOutfit37 = wearOutfit; wearOutfit = function (o) { var m = wardMix(); m.head = null; m.legs = null; _wearOutfit37(o); };   // a whole outfit from Savy Studio or the booth comes as a set

// ---- the Wardrobe sheet (Bag → Wardrobe)
function wardSwatch(o, slot) {   // a 44 px swatch: the colour, and the print if the shirt has one
  var c = document.createElement('canvas'); c.width = c.height = 88; c.className = 'wd-sw'; c.setAttribute('aria-hidden', 'true'); var x = c.getContext('2d'); if (!x) return c;
  var col = slot === 'legs' ? o.pants : slot === 'head' ? (o.head === 'ipu' ? '#c9a45a' : o.head === 'tam' ? '#b3262b' : o.head === 'cap' ? (o.id === 'crew-tee' && save.crew ? save.crew.color : '#6b7a3a') : o.head === 'mahiole' ? '#b3161c' : '#2b2117') : o.shirt;
  x.fillStyle = col || '#888'; x.beginPath(); x.arc(44, 44, 42, 0, Math.PI * 2); x.fill();
  if (slot === 'torso' && o.print && o.print.front) { var pc = document.createElement('canvas'); pc.width = pc.height = 256; var draw = function () { x.save(); x.beginPath(); x.arc(44, 44, 42, 0, Math.PI * 2); x.clip(); x.drawImage(pc, 8, 8, 72, 72); x.restore(); }; pc._thumb = draw; printDraw(o.print.front, pc); draw(); }
  return c;
}
function headName(o) { return { ipu: 'Ipu helmet', tam: 'Knitted tam', cap: 'Cap', helmet: 'Helmet', mahiole: 'Royal helmet', none: 'No hat' }[o.head || 'none'] || 'Hat'; }
function wardRender() {
  var k = wardLook(), owned = STUDIO.outfits.filter(function (o) { return outfitOwned(o.id); });
  function row(slot, list, label, isOn, pick) {
    var el = $('wd-' + slot); if (!el) return; el.textContent = '';
    list.forEach(function (o) {
      var b = document.createElement('button'), on = isOn(o), sp = document.createElement('span'); b.type = 'button'; b.className = 'wd-item' + (on ? ' on' : ''); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.dataset.id = o.id;
      b.appendChild(wardSwatch(o, slot)); sp.textContent = label(o); b.appendChild(sp); b.addEventListener('click', function () { pick(o); }); el.appendChild(b);
    });
  }
  row('torso', owned, function (o) { return o.name; }, function (o) { return o.id === k.torso.id; }, function (o) { save.wardrobe.wearing = o.id; applyOutfit(); persist(); refreshHUD(); wardRender(); wardFocus('torso', o.id); });
  var heads = [], seen = {}; owned.forEach(function (o) { var h = o.head || 'none', key = h + (h === 'cap' && o.id === 'crew-tee' ? ':crew' : ''); if (!seen[key]) { seen[key] = 1; heads.push(o); } });
  row('head', heads, headName, function (o) { return (o.head || 'none') === (k.head.head || 'none') && (o.head !== 'cap' || (o.id === 'crew-tee') === (k.head.id === 'crew-tee')); }, function (o) { wardMix().head = o.id; applyOutfit(); persist(); wardRender(); wardFocus('head', o.id); });
  var legs = [], seenL = {}; owned.forEach(function (o) { if (!seenL[o.pants]) { seenL[o.pants] = 1; legs.push(o); } });
  row('legs', legs, function (o) { return o.name.replace(/ (Tee|Kit)$/, '') + ' shorts'; }, function (o) { return o.pants === k.legs.pants; }, function (o) { wardMix().legs = o.id; applyOutfit(); persist(); wardRender(); wardFocus('legs', o.id); });
  var pk = $('wd-perk'); if (pk) pk.textContent = (k.torso.perk ? 'Power-up from your shirt: ' + k.torso.perk.text : 'Your shirt has no power-up.') + (outfitTags().length ? ' · Look: ' + outfitTags().join(', ') : '');
}
function wardFocus(slot, id) { var b = document.querySelector('#wd-' + slot + ' [data-id="' + id + '"]'); if (b) b.focus(); }
function wardOpen() { if (openSet.bag) closeOverlay('bag'); openOverlay('wardrobe'); WARD.open = true; WARD.t = 0; wardRender(); var f = document.querySelector('#wd-torso .wd-item.on') || $('wd-close'); if (f) f.focus(); }
function wardClose() { closeOverlay('wardrobe'); WARD.open = false; }
(function () {
  var b = $('bag-wardrobe'); if (b) b.addEventListener('click', wardOpen);
  var c = $('wd-close'); if (c) c.addEventListener('click', wardClose);
  document.addEventListener('keydown', function (e) { if (openSet.wardrobe && (e.code === 'Escape' || e.code === 'KeyB')) { e.preventDefault(); e.stopPropagation(); wardClose(); } }, true);
})();
// the preview camera: in front of Iziah, slowly turning, while the sheet is open
FRAME_HOOKS.push(function (dt) {
  if (!openSet.wardrobe || !iziah) return; WARD.t += dt;
  var a = heading + Math.sin(WARD.t * 0.35) * 0.55, wide = window.innerWidth > 700 ? -0.9 : 0, F = { x: px, z: pz, y: groundY(px, pz) + hOff, a: a }, c = framePoint(F, [wide, 2.1, 4.6]), l = framePoint(F, [wide, 1.55, 0]);
  setCam(c.x, c.y, c.z, l.x, l.y, l.z);
});
wardrobeApply();
DEBUG_EXTRA.push({   // debug hooks (only with ?debug)
  wardrobe: function () { var k = wardLook(); return { torso: k.torso.id, head: k.head.id, headKind: k.head.head, legs: k.legs.id, tags: outfitTags(), decals: WARD.decals.map(function (d) { return d.name; }), open: !!openSet.wardrobe }; },
  wardOpen: wardOpen, wardClose: wardClose, outfitHas: outfitHas, printTex: function (id) { return !!printTex(id); }, printDraw: printDraw
});
(function () { var b = $('btn-eat'); if (b) b.addEventListener('click', function () { eatBest(); }); })();   // the Eat button by the ʻAi bar
var _onSunrise30 = onSunrise; onSunrise = function () { _onSunrise30(); v30Sunrise(); };
var _kalV25Hour30 = kalV25Hour; kalV25Hour = function (h) { _kalV25Hour30(h); v30Hour(h); aiHour(h); rbHour(h); };
var _v27Keys30 = v27Keys; v27Keys = function (e) { if (_v27Keys30(e)) return true; if (e.code === 'KeyE' && !e.repeat && !cs && !blocked() && aiOn() && !findTarget()) { e.preventDefault(); eatBest(); return true; } return false; };   // v3.6: E acts when there's something to act on, else eats
Object.assign(v25dbg, { V30: V30, HS: HS, aiAdd: aiAdd, eatBest: eatBest, pickNiu: pickNiu, niuReady: niuReady, v30Hour: v30Hour, v30Sunrise: v30Sunrise, v30Open: v30Open, v30Share: v30Share, v30Class: v30Class, v30Meal: v30Meal, v30Cook: v30Cook, bedGrow: bedGrow, pantryTotal: pantryTotal, nurseryStock: nurseryStock, aiOn: aiOn, aiWork: aiWork, aiCanRun: aiCanRun, v30Next: v30Next, BIO: BIO, DUKE: DUKE, PEN: function () { return PEN; }, dukeReady: dukeReady, dukeTake: dukeTake, dukeSunrise: dukeSunrise, hogPrompt: hogPrompt, hogs: hogs, v30Give: v30Give, RB: RB, rbStart: rbStart, rbSun: rbSun, rbSky: rbSky, rbHour: rbHour, buyItem: buyItem, useItem: useItem, findItem: findItem, openShop: openShop, openBag: openBag, renderAi: renderAi, hsOf: hsOf, ARB: ARB, ART31: ART31, openArt: openArt, artStep: artStep, artItems: artItems, GSB31: GSB31, gsbIn: gsbIn, KONA: KONA, KCF: KCF, openKona: openKona, konaResult: konaResult, fishLeft: fishLeft, konaZone: konaZone, khCore: khCore, khStep: khStep, kiLite: kiLite, khDoneN: khDoneN, openReading: openReading, mapAreas: mapAreas, v29Visuals: v29Visuals, openGymMenu: function () { openGym(); }, mfStart: mfStart, mfResult: mfResult, mfRoster: mfRoster, blocked: blocked, mfNet: mfNet, mfAsk: mfAsk, mfVer: mfVer, OFF: OFF, enterOffice: enterOffice, leaveOffice: leaveOffice, licLeft: licLeft, licValid: licValid, licRenew: licRenew, licStatus: licStatus, openIdPhoto: openIdPhoto, drawIdPhoto: drawIdPhoto, stampsNew: stampsNew, stampBook: stampBook, oppsGame: oppsGame, oppsPosts: oppsPosts, OPPS: OPPS, V34: V34, objective: function () { return objective(); }, missions: function () { return missions(); }, popoStop: function () { return popoStop(); }, bizOk: function () { return bizOk(); }, motorMower: function () { return motorMower(); }, certList: function () { return certList(); } });

/* ============================== INPUT ============================== */
window.addEventListener('keydown', function (e) {
  if (kulaOpen() || surfOpen() || coopOpen() || coquiOpen() || kinsOpen() || v25Open()) return;
  if (v27Keys(e)) return;   // v2.7 pause and messages   // (and v2.3 Kins Lei) the Kula Mele, Honoliʻi Surf, the chicken run and Coquí Patrol handle their own keys
  if (zip.on) { if ((e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter') && !e.repeat) takeSelfie(); if (e.code !== 'Tab') e.preventDefault(); return; }   // on the zipline: Selfie only
  if (heli.on) { keys[e.code] = true; if (e.code !== 'Tab') e.preventDefault(); return; }   // flying: steering keys only
  if (chop.on) {   // v2.0 koʻi and ʻōʻō: Space / F / Enter to chop or hold the lever; Esc steps back
    if (e.code === 'Escape') endChop(false, 'You stepped back from the tree.');
    else if (!e.repeat && (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter')) chopPress();
    e.preventDefault(); return;
  }
  if (hd.on) {   // v1.7 hula: step left or right with the ipu
    if (!e.repeat && (e.code === 'ArrowLeft' || e.code === 'KeyA')) hulaHit('L');
    else if (!e.repeat && (e.code === 'ArrowRight' || e.code === 'KeyD')) hulaHit('R');
    else if (e.code === 'Escape') endHulaDance(true);
    if (e.code !== 'Tab') e.preventDefault(); return;
  }
  if (cs) {
    if (e.code === 'Escape') { e.preventDefault(); skipCutscene(); }
    else if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF') && !e.repeat) { e.preventDefault(); advanceCutscene(); }
    else if ((e.code === 'ArrowLeft' || e.code === 'Backspace') && !e.repeat) { e.preventDefault(); backCutscene(); }
    return;
  }
  if (openSet.lore) {   // v2.2 story viewer: arrows or Space/Enter to turn cards, Esc to close
    var onBtn = document.activeElement && document.activeElement.tagName === 'BUTTON';
    if (e.code === 'Escape') { e.preventDefault(); closeLore(); }
    else if ((e.code === 'ArrowRight' || ((e.code === 'Space' || e.code === 'Enter') && !onBtn)) && !e.repeat) { e.preventDefault(); loreNext(); }
    else if (e.code === 'ArrowLeft' && !e.repeat) { e.preventDefault(); loreBack(); }
    return;
  }
  if (openSet.artv && !e.repeat && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); artStep(e.code === 'ArrowLeft' ? -1 : 1); return; }   // v3.1
  if (e.code === 'KeyB' && openSet.bag && !e.repeat) { closeOverlay('bag'); return; }
  if (e.code === 'Escape') {
    if (shakaFx.offer) { hideShaka(); return; }
    if (openSet.artv) { closeArt(); return; }   // v3.1 the art viewer sits over the Reading Room
    if (openSet.idphoto) { closeOverlay('idphoto'); return; }   // v3.4 the ID photo booth
    if (openSet.reading) { if (!$('rr-detail').hidden) $('rr-back').click(); else closeReading(); return; }
    if (openSet.shop) { closeShop(); return; }
    if (openSet.qfb) { $('qfb-later').click(); return; }   // Esc on the feedback card = Later
    ['modal', 'done', 'shop', 'bag', 'note', 'crb', 'menu', 'selfie', 'map', 'heli-menu', 'heli-res', 'obs', 'crew', 'cert'].forEach(function (id) { if (openSet[id]) closeOverlay(id); });
    return;
  }
  if (blocked()) return;
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) >= 0) e.preventDefault();
  if (e.code === 'KeyM' && nearEmporium()) enterKula();
  if (e.code === 'Space') { if (!e.repeat) jumpReq = true; jumpHeld = true; }
  if (e.code === 'KeyN' && !e.repeat) openMap();
  if (e.code === 'KeyK' && !e.repeat) openCrew();   // v2.1 Crew HQ
  if (e.code === 'KeyV' && !e.repeat) useBinoculars();
  if (e.code === 'KeyF' && !e.repeat && crb.on) swatReq = true;
  if (e.code === 'KeyB' && !e.repeat) openBag();
  if (e.code === 'KeyH' && !e.repeat) askRooster();
  if (e.code === 'KeyG' && !e.repeat && shakaFx.offer) giveShaka();   // v1.6
  if (e.code === 'KeyQ' && !e.repeat && crb.on) manaPulse();
});
window.addEventListener('keyup', function (e) {
  if (chop.on && (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter')) chopRelease(); keys[e.code] = false; if (e.code === 'Space') jumpHeld = false; });
window.addEventListener('blur', function () { jumpHeld = false; });
window.addEventListener('blur', function () { keys = {}; });
document.addEventListener('mousemove', function (e) { if (document.pointerLockElement === canvas && !cs) { yaw -= e.movementX * 0.003; pitch = clamp(pitch + e.movementY * 0.003, -0.2, 1.2); if (e.movementX || e.movementY) camIdle = 0; } });
function nearEmporium() { var p = PLACES.emporium; return dist(px, pz, p.x, p.z) < 32; }

/* ============================== INTERACTION ============================== */
var holdObj = null, prog = 0;
function findTarget() {
  var best = null, bd = 1e9, A = areaAt(px), key = actKey();
  var sw = swatTarget();
  if (sw && sw.b) return { type: 'swat', obj: sw.b, time: 0, msg: (touch.on ? 'Tap Act' : 'Press F') + ' to swat the ' + (sw.b.alpha ? 'alpha beetle ' : 'beetle ') + pips(sw.b), locked: false };
  if (sw && sw.high) return { type: 'high', obj: sw.high, time: 1, msg: 'Too high! ' + (touch.on ? 'Tap Jump' : 'Press Space') + ' to reach the beetle', locked: true };
  function consider(type, obj, x, z, r, time, msg, locked) {   // v3.5: one interact sphere; what you face wins a near tie, and the pick knows where it is
    var d = dist(px, pz, x, z); if (d >= r) return;
    var sc = d - 0.9 * Math.max(0, (Math.sin(heading) * (x - px) + Math.cos(heading) * (z - pz)) / Math.max(d, 0.01));
    if (sc < bd) { bd = sc; best = { type: type, obj: obj, time: time, msg: msg.replace('Hold F', key), locked: !!locked, x: x, z: z }; }
  }
  if (A.id === 'puna') {
    invasives.forEach(function (o) { if (o.alive) consider('invasive', o, o.x, o.z, 4.5, 1.5, 'Hold F to pull the albizia sapling'); });
    var sd = PLACES.savyStudio.door; consider('studio', PLACES.savyStudio, sd.x, sd.z, 5, 0.3, 'Hold F to enter Savy Studio');
    var md = PLACES.masonMill.door; consider('mill', PLACES.masonMill, md.x, md.z, 6, 0.3, save.mason.met ? "Hold F to use Mason's Mill" : 'Hold F to talk with Master Mason');
    var hl0 = PLACES.hulaLot;
    if (save.hula.built) consider('hulaClass', hl0, hl0.x, hl0.z, 8, 0.4, save.hula.opened && !save.lei.got ? 'Hold F to join the hula ceremony' : 'Hold F to watch the hula class');
    else if (save.hula.met) consider('hulaBuild', hl0, hl0.x, hl0.z, 8, 1.0, save.lumber >= HULA.lumber ? 'Hold F to build the hula studio with ' + HULA.lumber + ' lumber' : 'Studio lot. Bring ' + HULA.lumber + ' albizia lumber from Master Mason (' + save.lumber + '/' + HULA.lumber + ')', save.lumber < HULA.lumber);
    if (!crb.on) { var pg = PLACES.palmGuard; consider('palmGuard', pg, pg.x, pg.z, 6, 0.4, 'Hold F for Palm Guard: defend the Kaimū palms from coconut rhinoceros beetles'); }
    if (!crb.on && !save.crb.pileBagged) { var pl = PLACES.crbPile; consider('pile', pl, pl.x, pl.z, 5, 1.2, crbWon() ? 'Hold F to bag the green waste for the county green waste facility' : 'Green waste pile. Beetles breed in piles like this. Start Palm Guard at the post first.', !crbWon()); }
    plots.forEach(function (p) { if (!p.planted) consider('plot', p, p.x, p.z, 6, 1.2, carry > 0 ? 'Hold F to plant a native seedling' : 'Bare restoration plot: collect a seedling at the nursery first', carry <= 0); });
    if (carry < carryMax()) consider('nursery', NURSERY, NURSERY.x, NURSERY.z, 7, 0.8, 'Hold F to collect native seedlings');
    var rr = PLACES.readingRoom.door; consider('reading', PLACES.readingRoom, rr.x, rr.z, 6, 0.4, 'Hold F to enter the KHPA Reading Room');
    var em = PLACES.emporium.door; consider('kula', PLACES.emporium, em.x, em.z, 6, 0.4, 'Hold F to enter the Kula Mele');
    var kd = PLACES.karas.door; consider('shop', 'karas', kd.x, kd.z, 5, 0.3, 'Hold F to order at KaRas Freshly Baked');
    var g = PLACES.hiloRoad; consider('road', g, g.x, g.z, 10, 0.6, !save.story.hilo ? 'Highway 130 to Hilo. The road opens later in the story.' : save.khpaId ? 'Hold F to take the Ko Hawaiʻi Pae ʻĀina bus to Hilo' : 'Hold F to ride to Hilo with Faith (the bus needs a KHPA bus pass)', !save.story.hilo);
  } else if (A.id === 'hilo') {
    var b = PLACES.hiloBus; consider('bus', b, b.x, b.z, 6, 0.6, save.khpaId ? 'Hold F to take the bus back to Puna' : 'Hold F to ride back to Puna with Faith (the bus needs a KHPA bus pass)');
    var noId = 'The Ko Hawaiʻi Pae ʻĀina bus needs a KHPA bus pass. Get yours at the KHPA Office on Keawe St.';
    var od = PLACES.hiloOffice.door; consider('office', PLACES.hiloOffice, od.x, od.z, 6, 0.5, officeDoorText());   // v2.8: the door opens Registration & Licensing
    var gd = PLACES.goldenBar.door; consider('shop', 'golden', gd.x, gd.z, 4, 0.3, 'Hold F to order at the Golden Shot Bar');
    var b19 = PLACES.hiloBus19; consider('bus19', b19, b19.x, b19.z, 6, 0.6, save.khpaId ? 'Hold F to take the bus up Highway 19 to Honokaʻa' : noId, !save.khpaId);
    var hl = PLACES.honolii, shk = sharksPresent();
    var dark = isNight() && surfVisible() && !shk;   // v1.7: no surfing after dark
    consider('surf', hl, hl.x, hl.z, 9, 0.4, !surfVisible() ? 'Honoliʻi Beach Park. Surfers paddle out here once Chapter 2 begins.' : shk ? 'Manō in the lineup, so the water is closed. They move on once every albizia sapling in Puna is pulled (' + saplingsLeft() + ' to go).' : dark ? (NL.surf || 'Too dark to surf. Come back after sunrise.') : 'Hold F to surf Honoliʻi', !surfVisible() || shk || dark);
    var b11 = PLACES.hiloBus11; consider('bus11', b11, b11.x, b11.z, 6, 0.6, !save.khpaId ? noId : save.story.volcano ? 'Hold F to take the bus up Highway 11 to the volcano' : 'Bus to the volcano · Hwy 11. Beat Sushi in the final at Honoliʻi to open the road.', !save.story.volcano || !save.khpaId);
  } else if (A.id === 'honokaa') {
    var hb = PLACES.honBus; consider('busHilo', hb, hb.x, hb.z, 6, 0.6, 'Hold F to take the bus back to Hilo');
    var zs = PLACES.honZip, ze = PLACES.honZipEnd;
    consider('zip', zs, zs.x, zs.z, 6, 0.5, isNight() ? (NL.zip || "Zippin' Up runs from sunrise to sunset.") : save.zip.met ? "Hold F to ride Zippin' Up across the gulch" : "Hold F to meet Connor at Zippin' Up", isNight());
    consider('zipBack', ze, ze.x, ze.z, 5, 0.4, "Hold F to ride Connor's truck back to the start tower");
    var fg = PLACES.honFarm; consider('coop', fg, fg.x, fg.z, 6, 0.4, save.coop.gift ? 'Hold F to play Dramalani Chicken Run with Mamacita' : 'Hold F to meet Mamacita at the Dramalani Chicken Run');
    if (farm.mama && dist(px, pz, farm.mama.x, farm.mama.z) < 4) consider('coop', fg, farm.mama.x, farm.mama.z, 4, 0.4, 'Hold F to play Dramalani Chicken Run with Mamacita');
    var lk = PLACES.honLookout, left = Math.max(0, HONU_GOAL - save.removed.length);
    consider('honu', lk, lk.x, lk.z, 9, 0.4, honuVisible() ? 'Hold F to watch the honu in the cove' : 'Cove lookout. Honu will show up here once you pull ' + left + ' more albizia sapling' + (left === 1 ? '' : 's') + ' in Puna.', !honuVisible());
    if (honuVisible()) honu.forEach(function (t) { if (!t.swim && dist(px, pz, t.x, t.z) < 3) { bd = -1; best = { type: 'space', obj: t, time: 1, msg: 'Give honu space: stay at least 10 feet (3 m) away.', locked: true }; } });
  } else if (A.id === 'volcano') {
    var vb = PLACES.volBus; consider('volBus', vb, vb.x, vb.z, 6, 0.6, 'Hold F to take the bus back to Hilo');
    var hp2 = PLACES.volHeli; consider('heli', hp2, hp2.x, hp2.z, 10, 0.4, isNight() ? (NL.heli || 'Flights run in daylight.') : 'Hold F for a Ko Hawaiʻi Pae ʻĀina helicopter flight', isNight());
    var ob = PLACES.volObs; consider('obs', ob, ob.door.x, ob.door.z, 6, 0.4, 'Hold F to visit the Pae ʻĀina Observatory: the islands and how they formed');
    var ov = PLACES.volOverlook;
    if (save.lei.got && !save.lei.offered) consider('hookupu', ov, ov.x, ov.z, 8, 0.6, 'Hold F to offer the hoʻokupu with Mariell and Mahi');
    else consider('overlook', ov, ov.x, ov.z, 8, 0.5, eruptOn() ? (fountaining() ? 'Hold F to watch the lava fountains from behind the rail' : 'Hold F to look out: the vents are quiet between eruption episodes') : 'Hold F to look out over Halemaʻumaʻu');
  }
  ch4Consider(A, consider);   // v2.3 Chapter 4
  v25Consider(A, consider);   // v2.5 Mālama
  v26Consider(A, consider);   // v2.6 Nā Kauhale
  v27Consider(A, consider);   // v2.7 the island-chain map at each Hale Kula
  v29Consider(A, consider);   // v2.9 native seedlings and the monorail
  v30Consider(A, consider);   // v3.0 niu, māla beds, aquaponics
  bigAlbizia.forEach(function (o) {   // Puna and (v1.7) the outskirts of Hilo
    if (o.area === A.id && !o.felled && o.fall < 0) consider('bigAlbizia', o, o.x, o.z, 6, 0.6, !save.mason.met ? 'Full-grown albizia: too big to pull. Master Mason at the mill on Highway 130 in Puna can take it down safely.'
      : !masonReady() ? 'Master Mason takes down big albizia once you have full community support (trust ' + Math.round(save.trust) + '/' + trustNeed() + ')'
      : 'Hold F to call Master Mason to take down this albizia' + (o.area === 'hilo' && !save.kauhale.done ? ' (lumber for the kauhale homes)' : ''), !save.mason.met || !masonReady());
  });
  if (A.id === 'hilo' && save.kauhale.met && save.kauhale.built < KH.homes) {   // v1.7: build the next kauhale home
    var kb = kauhaleBuildPoint(save.kauhale.built);
    consider('kauhaleBuild', PLACES.kauhale, kb.x, kb.z, 6, 1.0, save.lumber >= KH.lumber ? 'Hold F to build home ' + (save.kauhale.built + 1) + ' of ' + KH.homes + ' with ' + KH.lumber + ' lumber' : 'Kauhale lot: the next home needs ' + KH.lumber + ' albizia lumber (you have ' + save.lumber + '). Call Master Mason to a big albizia.', save.lumber < KH.lumber);
  }
  if (A.id === 'puna' && (save.stewTier | 0) >= 2) findSpots.forEach(function (f) { if (!save.finds[f.id]) consider('find', f, f.x, f.z, 4, 0.4, 'Hold F to look closely at this native plant'); });   // v2.0
  if (A.id === 'puna') youngTrees.forEach(function (o) {   // v2.0: young albizia: koʻi and ʻōʻō
    if (o.alive) consider('young', o, o.x, o.z, 5, 0.25, hasChopTools() ? 'Hold F to clear this young albizia with your koʻi and ʻōʻō' : 'Young albizia: too big to pull by hand. Get a koʻi (adze) and an ʻōʻō (digging stick) at Mason\'s Mill or Kuleana Feed & Hardware.', !hasChopTools());
  });
  if (A.id === 'puna' && PLACES.coquiPost) { var cqp = PLACES.coquiPost; consider('coquiPatrol', cqp, cqp.x, cqp.z, 6, 0.4, isNight() ? 'Hold F for Coquí Patrol: catch the calling coquí before the night runs out' : 'Coquí Patrol starts after dark, when the coquí call. Rest in your Bag to skip ahead.', !isNight()); }
  frogs.forEach(function (f) { if (f.on && f.area === A.id) consider('frog', f, f.x, f.z, 3.2, 0.35, 'Hold F to catch the coquí'); });   // v1.7
  hogs.forEach(function (h) { if (h.area === A.id && (h.st === 'roam' || h.st === 'toPlot' || h.st === 'root')) { var hp = hogPrompt(h); consider(hp.type, h, h.x, h.z, 5.5, 0.2, hp.msg); } });   // v1.7; v3.0.3 Bruddah Duke
  if (A.id === 'hilo' && PLACES.feedStore && PLACES.feedStore.door) { var fd = PLACES.feedStore.door; consider('store', PLACES.feedStore, fd.x, fd.z, 6, 0.3, 'Hold F to shop at Kuleana Feed & Hardware'); }
  if (A.id === 'hilo' && save.story.step >= 11 && PLACES.kauhaleFarm) {   // v1.7 Chapter 3: the village farm and stand
    var Fm = PLACES.kauhaleFarm;
    if (!save.village.planted) consider('farmPlant', Fm, Fm.x, Fm.z, 15, 1.2, 'Hold F to plant papaya and pineapple with the kauhale families');
    else { var rc = ripeCount(); consider('harvest', Fm, Fm.x, Fm.z, 15, 1.0, rc ? 'Hold F to harvest with the kauhale families (' + rc + ' ripe)' : 'Kauhale farm: the fruit is still ripening (next in ' + nextRipe() + ' s)', !rc); }
    var Sd = PLACES.kauhaleStand; if (save.village.planted) consider('ledger', Sd, Sd.x, Sd.z, 6, 0.3, 'Hold F to open the village ledger');
  }
  hulaGroups.forEach(function (g) {   // v1.6: dance with a hula group for mana (daytime only, v1.7)
    if (g.area !== A.id || crb.on || isNight()) return; var r = hulaRest(g);
    consider('hulaGroup', g, g.x, g.z, 7.5, 0.4, r > 0 ? HL.rest + ' (' + Math.ceil(r) + ' s)' : 'Hold F to dance hula with the group: step with the ipu to fill your mana meter', r > 0);
  });
  markers.forEach(function (m) {   // v2.2: story stones
    if (m.area !== A.id) return;
    if (!loreOpen(m)) consider('lore', m, m.x, m.z, 5, 1.1, 'Hold F to brush the story stone clean');
    else consider('marker', m, m.x, m.z, 5, 0.3, 'Hold F to hear the story again: ' + m.def.title);
  });
  Object.keys(npcs).forEach(function (k) { var n = npcs[k]; if (n.area === A.id) consider('talk', n, n.x, n.z, 4.5, 0.25, 'Hold F to talk with ' + n.def.name); });
  return best;
}
function act(t) {
  if (v26Act(t)) return;   // v2.6 Nā Kauhale
  if (v27Act(t)) return;   // v2.7
  if (v28Act(t)) return;   // v2.8 KHPA Office services
  if (v29Act(t)) return;   // v2.9 Chapter 6
  if (v30Act(t)) return;   // v3.0
  if (v25Act(t)) return;   // v2.5 Mālama
  if (ch4Act(t)) return;   // v2.3 Chapter 4
  if (t.type === 'hulaGroup') { joinHula(t.obj); return; }
  if (t.type === 'kauhaleBuild') { buildKauhaleHome(); return; }
  if (t.type === 'hog' || t.type === 'hogTrap') { shooHog(t.obj); return; }   // v3.0.3: in trap mode the same hold calls Bruddah Duke
  if (t.type === 'farmPlant') { plantFarm(); return; }
  if (t.type === 'harvest') { harvestFarm(); return; }
  if (t.type === 'ledger') { openMenu('village'); return; }
  if (t.type === 'store') { openMenu('store'); return; }
  if (t.type === 'young') { startChop(t.obj); return; }
  if (t.type === 'find') { lookFind(t.obj); return; }
  if (t.type === 'coquiPatrol') { openCoqui(); return; }
  if (t.type === 'frog') { catchFrog(t.obj); return; }
  if (t.type === 'invasive') { pullSapling(t.obj); }   // v2.2: shared with Player 2
  else if (t.type === 'bigAlbizia') { callMason(t.obj); return; }
  else if (t.type === 'studio') { talk('savy'); return; }
  else if (t.type === 'mill') { talkMason(); return; }
  else if (t.type === 'hulaBuild') { if (save.lumber < HULA.lumber) return; save.lumber -= HULA.lumber; persist(); playCutscene('hulaBuild', function () { refreshHUD(); }); return; }
  else if (t.type === 'hulaClass') { if (save.hula.opened && !save.lei.got) talkHula('mariell'); else playCutscene('hulaClass'); return; }
  else if (t.type === 'hookupu') { hookupu(); return; }
  else if (t.type === 'coop') { openCoop(); return; }
  else if (t.type === 'zip') { if (!save.zip.met && npcs.connor) talkScene('connor', 'zipMeet', function () { save.zip.met = true; persist(); startZip(); }); else startZip(); return; }
  else if (t.type === 'zipBack') { zipBack(); return; }
  else if (t.type === 'heli') { openHeliMenu(); return; }
  else if (t.type === 'obs') { openObservatory(); return; }
  else if (t.type === 'bus11') { playCutscene('toVolcano', storyTick); return; }
  else if (t.type === 'volBus') { playCutscene('toHiloFrom11'); return; }
  else if (t.type === 'overlook') {
    if (save.story.step === 9 && save.lei.offered) playCutscene('volcanoOverlook');
    else playShots([{ cam: { at: 'volOverlook', from: [0, 6, -6], to: [0, 9, 3], look: [-24, eruptOn() ? -20 : -40, 150], dur: 4 }, title: eruptOn() && fountaining() ? 'Lava fountains' : 'At the overlook', sub: 'Looking into the crater, with respect', wait: 3.6 }], save.story.step === 9 && !save.lei.got ? function () { roosterSay(RT.emptyHanded, true); } : null, null, 'view');
    return;
  }
  else if (t.type === 'plot') { if (carry <= 0) return; t.obj.planted = true; t.obj.sap.visible = true; t.obj.growth = 0; carry--; save.planted.push(t.obj.id); save.coins += 10; toast('Planted! +10 KC'); }
  else if (t.type === 'nursery') { carry = carryMax(); carryKind = null; toast('Seedlings collected'); }
  else if (t.type === 'marker') { openMarkerStory(t.obj); return; }   // v2.2: the story viewer
  else if (t.type === 'lore') { uncoverStone(t.obj); return; }
  else if (t.type === 'talk') { talk(t.obj.id); return; }
  else if (t.type === 'palmGuard') { openPalmGuardMenu(); return; }
  else if (t.type === 'pile') {
    var firstBag = !save.crb.bagged; save.crb.pileBagged = true; save.crb.bagged = true;
    if (firstBag) { save.coins += 5; toast('Green waste bagged! +5 KC'); } else toast('Green waste bagged');
    if (save.story.step === 1 && save.story.kupunaAsk) setTimeout(function () { toast('Go tell the kupuna'); }, 2300);
    if (!save.notes.crb) pendingNote = 'crb';
  }
  else if (t.type === 'reading') { openReading(); return; }
  else if (t.type === 'kula') { enterKula(); return; }
  else if (t.type === 'shop') { openShop(t.obj); return; }
  else if (t.type === 'road') { playCutscene(save.khpaId ? 'toHilo' : 'toHiloFaith', function () { if (save.story.step === 3) setStep(4); }); return; }   // v1.7: no ID, ride with Faith
  else if (t.type === 'bus') { playCutscene(save.khpaId ? 'toPuna' : 'toPunaFaith'); return; }
  else if (t.type === 'bus19') { playCutscene('toHonokaa'); return; }
  else if (t.type === 'busHilo') { playCutscene('toHiloFrom19'); return; }
  else if (t.type === 'honu' || t.type === 'surf') {
    var first = !save.sights[t.type]; save.sights[t.type] = true;
    if (t.type === 'surf' && !first) { openSurf(); return; }
    playCutscene(t.type === 'honu' ? 'honu' : 'honolii', function () {
      if (first) { save.coins += 15; save.trust = clamp(save.trust + 5, 0, 100); persist(); refreshHUD(); toast((t.type === 'honu' ? 'First honu sighting' : 'First look at the surf') + '! +15 KC'); }
      if (t.type === 'surf') setTimeout(openSurf, first ? 900 : 0);
    });
    return;
  }
  else if (t.type === 'office') {
    enterOffice(); return;   // v3.4: walk into the KHPA Office (the counter inside does what the door used to)
    if (save.story.step === 5) playCutscene('hiloOffice', function () { setStep(6); setTimeout(function () { toast('Surfers are out at Honoliʻi'); }, 2400); });
    else if (ch2Past()) openMenu('khpa');   // v2.8: Registration & Licensing, certificates, the Treasury window
    else if (save.ch4.mower || (save.silver | 0) > 0) openMenu('biz');
    else toast(save.story.step > 5 ? 'More KHPA services open after Chapter 2. Chapter 2 is out on the water: the manō at Honoliʻi.' : save.story.step === 4 ? 'JAH Run is waving you over at the Golden Shot Bar first.' : 'The KHPA Office on Keawe St.');
    return;
  }
  persist(); refreshHUD(); checkQuests();
}
function zoneName(x, z) {
  var z5 = v29Zone(x, z) || v26Zone(x, z) || v25Zone(x, z); if (z5) return z5;   // v2.5, v2.6, v2.9
  var A = areaAt(x);
  if (A.id === 'kalae') return kalZone(x, z);   // v2.3
  if (A.id === 'volcano') {
    var vr = dist(x - VOL_OX, z, VOL_C.x, VOL_C.z);
    if (dist(x, z, PLACES.volOverlook.x, PLACES.volOverlook.z) < 20) return 'Kīlauea · Overlook';
    if (dist(x, z, PLACES.volBus.x, PLACES.volBus.z) < 20) return 'Kīlauea · Bus stop';
    if (dist(x, z, PLACES.volHeli.x, PLACES.volHeli.z) < 18) return 'Kīlauea · Helipad';
    if (dist(x, z, PLACES.volObs.x, PLACES.volObs.z) < 26) return 'Kīlauea · Pae ʻĀina Observatory';
    if (dist(x, z, PLACES.volSteam.x, PLACES.volSteam.z) < 22) return 'Kīlauea · Steam vents';
    return vr < VOL_R + 30 ? 'Kīlauea · Crater rim' : 'Kīlauea · ʻŌhiʻa forest';
  }
  if (A.id === 'honokaa') {
    var hx = x - HON_OX, hd = z - cliffZ(hx);
    if (hd < 0) return 'Hāmākua Coast · ocean';
    if (Math.abs(hx - COVE_X) < 40 && hd < 30) return 'Honokaʻa · Cove';
    if (dist(x, z, PLACES.honLookout.x, PLACES.honLookout.z) < 22) return 'Honokaʻa · Lookout';
    if (Math.abs(hx - FARM_L.x) < FARM_W / 2 + 8 && Math.abs(z - FARM_L.z) < FARM_D / 2 + 8) return 'Honokaʻa · Dramalani Chicken Run';
    if (dist(x, z, PLACES.honZip.x, PLACES.honZip.z) < 16 || dist(x, z, PLACES.honZipEnd.x, PLACES.honZipEnd.z) < 16) return "Honokaʻa · Zippin' Up";
    if (Math.abs(hx - GUL.x) < 30 && z < GUL.wf + 6 && z > GUL.wf - 40) return 'Honokaʻa · The falls';
    if (Math.abs(hx - GUL.x) < 30 && z < GUL.wf) return 'Honokaʻa · The gulch';
    if (Math.abs(z - 40) < 26 && hx > -160 && hx < 170) return 'Honokaʻa · Māmane St';
    return 'Honokaʻa · Hāmākua Coast';
  }
  if (A.id === 'hilo') {
    var lx = x - HILO_OX, d = z - bayZ(lx);
    if (dist(x, z, PLACES.honolii.x, PLACES.honolii.z) < 40) return 'Hilo · Honoliʻi';
    if (dist(x, z, PLACES.hiloBus11.x, PLACES.hiloBus11.z) < 10) return 'Hilo · Highway 11 bus';
    if (dist(lx, z, MOKUOLA_L.x, MOKUOLA_L.z) < 20) return 'Hilo · Mokuola';
    if (dist(x, z, PLACES.kamStatue.x, PLACES.kamStatue.z) < 26) return 'Hilo · Wailoa · Kamehameha I statue';
    if (Math.abs(lx - riverX(z)) < 22 && d > -5) return 'Hilo · Wailuku River';
    if (Math.abs(lx + 10) < 9 && d > 0 && d < 32) return 'Hilo · Bayfront · Golden Shot Bar';
    if (lx > -150 && lx < 70 && d > 0 && d < 32) return 'Hilo · Bayfront';
    if (dist(x, z, PLACES.kinsLei.x, PLACES.kinsLei.z) < 22) return 'Hilo · Keawe St · Kins Lei Gymnastics';
    if (lx > -150 && lx < 30 && d >= 32 && d < 64) return 'Hilo · Keawe St';
    if (lx > 100 && d < 50) return 'Hilo · Banyan Drive';
    return groundY(x, z) < 0.8 ? 'Hilo Bay' : 'Hilo';
  }
  if (dist(x, z, PLACES.kaimu.x, PLACES.kaimu.z) < 45) return 'Kalapana · Kaimū';
  if (dist(x, z, PLACES.karas.x, PLACES.karas.z) < 20) return 'Black Sands · KaRas Freshly Baked';
  if (dist(x, z, PLACES.savyStudio.x, PLACES.savyStudio.z) < 16) return 'Puna St · Savy Studio';
  if (dist(x, z, PLACES.masonMill.x, PLACES.masonMill.z) < 22) return "Highway 130 · Mason's Mill";
  if (dist(x, z, PLACES.hulaLot.x, PLACES.hulaLot.z) < 22) return 'Puna coast · ' + (save.hula.built ? 'Hula studio' : 'Hula studio lot');
  if (Math.abs(x + 108) < 22 && z > -60 && z < 90) return 'Puna · Puna St';
  if (dist(x, z, HUB.x, HUB.z) < 75) return 'Puna · Trading Post';
  var h = rawH(x, z); if (h < 0.8) return 'Ocean'; if (isLava(x, z)) return 'Puna · Lava field'; if (h < 3) return 'Puna · Coast'; return 'Puna · Forest';
}

/* ============================== LOOP ============================== */
function animateWorld(dt) {
  var tt = performance.now() * 0.001;
  plots.forEach(function (p) {
    if (!p.planted) return; p.growth = Math.min(1, p.growth + dt / 40);
    var k = 0.3 + 1.4 * p.growth; p.sap.scale.set(k, k, k); p.disk.material.color.setRGB(0.42 - 0.22 * p.growth, 0.35 + 0.15 * p.growth, 0.28 - 0.08 * p.growth);
  });
  markers.forEach(function (m) { m.cap.rotation.y = tt * 1.5; }); loreDraw(tt);
  Object.keys(npcs).forEach(function (k) {
    var n = npcs[k], near = dist(px, pz, n.x, n.z) < 12;
    if (!cs && near) n.face = angLerp(n.face, Math.atan2(px - n.x, pz - n.z), Math.min(1, dt * 4));
    else if (!cs) n.face = angLerp(n.face, n.home, Math.min(1, dt * 2));
    n.g.rotation.y = n.face;
    if (n.shakaT > 0) { n.shakaT -= dt; if (n.shakaT <= 0) n.shakaT = 0; }
    if (n.rig && (Math.abs(n.x - px) < 260 && Math.abs(n.z - pz) < 260 || (cs && cs.npc === n))) n.rig.update(dt, { speed: 0, hula: !!n.dance, clock: tt, shaka: n.shakaT > 0 && n.shakaT < 1.8 });   // v3.6: far ones rest
    n.bang.visible = needsTalk(k) && !cs; n.bang.position.y = 5.7 + Math.sin(tt * 3) * 0.2;
  });
  var outdoors = !OFF.inside;   // v3.6: indoors the island's scenery animation rests (the clock, crops and story keep going)
  applySky(); animateEruption(tt, dt, 1 - dn.k); if (outdoors) { farEruptTick(tt, 1 - dn.k); shaftTick(tt); } WIND.value = tt;   // v1.7 / v1.9
  if (outdoors) { animateWildlife(tt); animateFalls(tt); animatePlume(tt); } animateFarm(tt); animateHula(tt, dt); animateManaSpread(tt, dt);
  crbDraw(tt, dt); manaFxTick(dt); shakaDraw(tt); kauhaleTick(dt); drawFarm(tt); headlampTick();
  bigAlbizia.forEach(function (t) { if (t.fall >= 0 && t.fall < 1 && !t.felled) { t.fall = Math.min(1, t.fall + dt / 1.8); t.g.rotation.x = t.fall * t.fall * 1.5; } });
  if (volcanoInView() || (cs && cs.id && /olcano/.test(cs.id))) {
    steam.forEach(function (q) { var k = (tt * 0.22 + q.ph) % 1, sz = (q.big ? 10 : 3) * (0.5 + k); q.s.position.set(q.x, q.y0 + k * (q.big ? 30 : 9), q.z); q.s.scale.set(sz, sz, 1); q.s.material.opacity = 0.55 * (1 - k); });
    if (lavaLake) { var gl = 0.75 + Math.sin(tt * 1.7) * 0.15; lavaLake.material.color.setRGB(1, 0.35 * gl, 0.12 * gl); }
  }
  if (save.hula.built) hula.students.forEach(function (f, i) { f.rotation.z = Math.sin(tt * 2.2 + i * 0.8) * 0.12; f.position.y = 0.3 + Math.abs(Math.sin(tt * 2.2 + i * 0.8)) * 0.08; });
  roosterDraw(tt);
  var t = targetPos();
  beacon.visible = !!t && (!cs || cs.id === 'beat') && areaAt(t.x) === areaAt(px);   // v3.5: the beat looks toward it
  if (beacon.visible) beacon.position.set(t.x, groundY(t.x, t.z) + 35, t.z);
}
var hudTimer = 0;
var stuckT = 0;
function update(dt, realDt) {
  if (blocked()) return;
  if (hOff <= 0.01 && !walkable(px, pz)) { stuckT += dt; if (stuckT > 0.25) { var fs = freeSpot(px, pz); px = fs.x; pz = fs.z; stuckT = 0; placePlayer(); } } else stuckT = 0;   // inside a bus, a statue or a wall: step out
  var arrowsCam = !(p2.on && p2.src === 'kbd');   // v2.2: Player 2 on the keyboard uses the arrows
  if (arrowsCam && keys.ArrowLeft) yaw += 1.8 * dt; if (arrowsCam && keys.ArrowRight) yaw -= 1.8 * dt;
  if (arrowsCam && (keys.ArrowLeft || keys.ArrowRight || keys.ArrowUp || keys.ArrowDown)) camIdle = 0;
  if (arrowsCam && keys.ArrowUp) pitch = clamp(pitch - 1.2 * dt, -0.2, 1.2); if (arrowsCam && keys.ArrowDown) pitch = clamp(pitch + 1.2 * dt, -0.2, 1.2);
  var f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + touch.mz + pad.mz, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + touch.mx + pad.mx;   // v2.2 + gamepad
  var mag = Math.min(1, Math.hypot(f, s));
  if (mag > 0.15) {
    var fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx, mx = fx * f + rx * s, mz = fz * f + rz * s, len = Math.hypot(mx, mz); mx /= len; mz /= len;
    var sp = ((keys.ShiftLeft || keys.ShiftRight || touch.run || pad.run) && aiCanRun() ? 20 : 11) * mag * speedMult() * aiWalk(), nx = px + mx * sp * dt, nz = pz + mz * sp * dt;
    if (walkable(nx, pz)) px = nx; if (walkable(px, nz)) pz = nz; heading = Math.atan2(mx, mz);
  }
  // Jump: Space or the Jump button. Power-ups raise the jump.
  if ((jumpReq || jumpHeld) && hOff <= 0.001 && vy <= 0) vy = JUMP_V * jumpMult();
  jumpReq = false;
  if (hOff > 0 || vy > 0) { hOff += vy * dt; vy -= GRAV * dt; if (hOff <= 0) { hOff = 0; vy = 0; } }
  Object.keys(buffs).forEach(function (k) { if (buffs[k] > 0) buffs[k] = Math.max(0, buffs[k] - realDt); });
  placePlayer();
  crbUpdate(dt);
  roosterUpdate(dt);
  hogUpdate(dt, performance.now() * 0.001); frogTick(dt); birdTick(dt, performance.now() * 0.001);
  anim.swing = crb.swing > 0;
  anim.speed = mag > 0.15 ? mag : 0; anim.run = !!(keys.ShiftLeft || keys.ShiftRight || touch.run || pad.run) && aiCanRun(); anim.air = hOff > 0.05;
  // v3.5 auto-follow: sprinting or riding the mower with the camera left alone for a second, the boom drifts in behind you
  camIdle += dt;
  if (mag > 0.15 && (anim.run || (mow && mow.on)) && camIdle > 1 && !p2.on) {
    var kf = (mow && mow.on ? 1 : 0.7) * Math.min(1, (camIdle - 1) * 2);
    yaw = angLerp(yaw, heading + Math.PI, 1 - Math.exp(-dt * kf)); pitch += (0.32 - pitch) * (1 - Math.exp(-dt * 0.8));
  }

  // Interaction
  var t = findTarget(), prompt = t ? t.msg : '';
  if (t && t.type === 'swat') { prog = 0; holdObj = null; if ((keys.KeyF || keys.KeyE || touch.act || pad.act || swatReq) && crb.cd <= 0) swat(t.obj); }
  else if (t && !t.locked && (keys.KeyF || keys.KeyE || touch.act || pad.act)) {
    if (holdObj !== t.obj) { holdObj = t.obj; prog = 0; }
    var quick = t.type === 'invasive' || t.type === 'plot' || t.type === 'nursery';
    prog += realDt / t.time * (quick ? gatherMult() : 1) * aiWork();   // v3.0: slower hands when pōloli   // real time, so slow devices are not penalised
    if (t.x != null && !pulling35(t)) approachTick(t, dt, Math.min(1, prog));   // v3.5
    if (prog >= 1) { prog = 0; holdObj = null; keys.KeyF = false; keys.KeyE = false; touch.act = false; act(t); }
  } else { prog = 0; holdObj = null; }
  swatReq = false;
  var pulling = prog > 0 && t && t.type === 'invasive';   // v1.9: the pull
  anim.act = prog > 0 && t && (t.type === 'plot' || t.type === 'nursery'); anim.pull = pulling; anim.strain = pulling ? Math.min(1, prog * 1.3) : 0;
  if (pulling) { heading = angLerp(heading, Math.atan2(t.obj.x - px, t.obj.z - pz), Math.min(1, dt * 10)); sapStrain(t.obj, prog, performance.now() * 0.001); if (Math.random() < prog * 0.25) burst(t.obj.x, groundY(t.obj.x, t.obj.z), t.obj.z, 1); }
  if (juice.lastSap && (!pulling || juice.lastSap !== t.obj)) sapRelax(juice.lastSap); juice.lastSap = pulling ? t.obj : null;
  if (STORY && save.story.step === 4 && npcs.jahrun && areaAt(px) === AREAS.hilo && dist(px, pz, npcs.jahrun.x, npcs.jahrun.z) < 14) { talkScene('jahrun', 'jahrun', function () { setStep(5); }); return; }
  var em = nearEmporium();
  if (!prompt && em) prompt = touch.on ? 'Tap Mele for the Kula Mele games' : 'Press M for the Kula Mele games';
  $('t-mele').style.display = em ? 'block' : 'none';
  setActButton(t);   // v1.9: one action button whose word changes with what you're next to
  $('prompt').style.display = prompt && !cs ? 'block' : 'none'; $('prompt').textContent = prompt;
  var flt = floatPrompt(t, prog); $('prompt').classList.toggle('ghost', !!(flt && t && prompt === t.msg));   // v3.5: the floating prompt carries it
  $('prog').style.display = prog > 0 ? 'block' : 'none'; $('prog').firstChild.style.width = (prog * 100) + '%';

  hudTimer += dt; if (hudTimer > 0.25) { roosterWatch(hudTimer); hudTimer = 0; refreshHUD(); $('loc').textContent = zoneName(px, pz); storyTick(); stewTick(); crewCheck(); loreTick(); }

  ringsTick(dt); if (cs || blocked()) return;   // v3.5 mission rings (may start a beat)
  missionTick(dt); doorsTick(); if (cs || blocked()) return;   // v3.6 missions and door markers
  p2Tick(dt);   // v2.2 Player 2
  // Camera follows Iziah (with Player 2: the point between them, pulled back to keep both in view)
  var tx = px, tz = pz, dstc = 9;
  if (p2.on) { tx = (px + p2.x) / 2; tz = (pz + p2.z) / 2; dstc = clamp(9 + dist(px, pz, p2.x, p2.z) * 0.6, 9, 32); }
  springCam(dt, tx, tz, dstc);   // v3.5 spring arm (was: a 2D wall check and a look-down view indoors)
}

var last = performance.now();
/* v2.3.1: the frame loop asks for the next frame first and runs each part on its own, so one bad frame or one broken part
   can never freeze the whole game. Anything that goes wrong is kept for the "Something glitched" chip (see GLITCHES). */
function loop(now) {
  requestAnimationFrame(loop);
  var realDt = Math.min(0.5, (now - last) / 1000), dt = Math.min(0.05, realDt), sdt = Math.min(0.1, realDt); last = now;
  if (window.MoaFight && window.MoaFight.isOpen()) { guard('crew room', function () { roomTick(sdt); }); return; }   // v3.2: the world waits while you fight (Moa Fight draws its own scene)
  if (gamePaused) { guard('input', function () { padPoll(realDt); }); guard('crew room', function () { roomTick(sdt); }); guard('render', function () { glowRender(0); }); return; }   // v2.7: paused
  guard('input', function () { padPoll(realDt); renderBinds(); fbTick(realDt); });   // v2.2 gamepad, the key prompt strip, play time for the feedback card
  guard('crew room', function () { roomTick(sdt); });
  guard('v2.3 world', function () { kinsTick(sdt); manaPeakCheck(); manaGlowTick(sdt); mowTick(sdt); ch4WorldTick(sdt); });
  guard('v2.5 world', function () { v25Tick(sdt); v28Tick(); v29Tick(sdt); v30Tick(sdt); });
  guard('world', function () { envTick(realDt); animateWorld(dt); missionAssetsTick(realDt); });   // v3.6
  guard('play', function () { if (cs) stepCutscene(realDt); else if (RAIL.on) railTick(realDt); else if (zip.on) zipUpdate(dt, realDt); else if (heli.on) heliUpdate(dt, realDt); else if (hd.on) hulaUpdate(dt, realDt); else if (chop.on) { chopTick(realDt); } else update(dt, realDt); });
  guard('clock', function () { if (!cs && !blocked() && !hd.on && !chop.on) { tickClock(realDt); farmTick(realDt); eruptRunTick(realDt); } });   // v1.7: the clock runs while you play, not in scenes or menus
  guard('player', function () {
    chopSwing = Math.max(0, chopSwing - realDt);
    var ist = chop.on ? { speed: 0, swing: chopSwing > 0, pull: chop.phase === 'lever', strain: chop.held ? chop.press : 0 } : cs || hd.on ? { speed: 0, hula: hd.on || !!cs.dance, clock: now * 0.001 } : zip.on ? { speed: 0, hang: true } : blocked() ? { speed: 0, dance: !!((window.KulaMele && window.KulaMele.isPlaying()) || (window.HonoliiSurf && window.HonoliiSurf.isPlaying())) } : anim;
    ist.shaka = !cs && !zip.on && shakaFx.me > 0; shakaTick(realDt);
    camFrame++; var mv = Math.hypot(px - pvLast.x, pz - pvLast.z); pvLast.x = px; pvLast.z = pz;   // v3.5 velocity-matched gait + foot IK
    pvel += ((dt > 0 && mv < 3 ? mv / dt : 0) - pvel) * Math.min(1, dt * 15);
    ist.v = zip.on || heli.on || (typeof RAIL !== 'undefined' && RAIL && RAIL.on) ? 0 : pvel; ist.ground = rigGround(px, pz, heading);
    if (iziah) iziah.update(dt, ist);
  });
  guard('hud', function () {
    wpTick(realDt); lookTick(realDt); labelTick(); ringsDraw(realDt);
    if (IPR.shown && (cs || blocked() || zip.on || heli.on || hd.on || chop.on)) floatPrompt(null, 0);   // v3.5
    if (rsayT > 0) { rsayT -= realDt; if (rsayT <= 0 || cs) { rsayT = 0; $('rsay').hidden = true; } }
    if (pendingDone && !cs && !blocked()) { pendingDone = false; openOverlay('done'); }
    else if (pendingNote && !cs && !blocked()) { var nid = pendingNote; pendingNote = null; openNote(nid); }
    else if (pendingScene && !cs && !blocked()) { var psc = pendingScene; pendingScene = null; playCutscene(psc, storyTick); }
  });
  guard('effects', function () { fxTick(realDt); ambTick(realDt); });
  guard('render', function () {
    var kick = juice.shake > 0 ? juice.shake * 0.5 : 0; if (kick) { camera.position.x += (Math.random() - 0.5) * kick; camera.position.y += (Math.random() - 0.5) * kick; }   // v1.9 camera kick
  });   // (the camera is placed afresh every frame, so the kick never accumulates)
  guard('minimap', drawMinimap); guard('cull', cullTick);   // v3.6: each in its own guard, so nothing can stop the frame being drawn
  guard('hooks', function () { for (var hi = 0; hi < FRAME_HOOKS.length; hi++) FRAME_HOOKS[hi](realDt); });   // v3.7: per-frame hooks from system modules (e.g. the wardrobe preview camera)
  guard('draw', function () { glowRender(realDt); });   // the frame (with bloom when Glow is on)
  if (glLost && performance.now() - glLost > 4000 && $('glfail').hidden) $('glfail').hidden = false;
}
// Initial camera so the title screen has a view behind it
setCam(px + 8, groundY(px, pz) + 6, pz + 12, px, groundY(px, pz) + 2, pz);
refreshHUD();
requestAnimationFrame(loop);
setTimeout(function () { guard('compile', function () { renderer.compile(scene, camera); }); }, 400);   // v2.3.1: build the shaders behind the title screen

/* ============================== DEBUG HOOK (?debug only) ============================== */
// Used by automated tests and developers; not exposed in normal play.
if (/[?&]debug\b/.test(location.search)) {
  window.__puna = {
    save: save, invasives: invasives, plots: plots, markers: markers, NURSERY: NURSERY, HUB: HUB, PLACES: PLACES, npcs: npcs, touch: touch,
    tp: function (x, z) { px = x; pz = z; placePlayer(); }, pos: function () { return { x: px, z: pz, yaw: yaw, heading: heading, area: areaAt(px).id }; },
    carry: function () { return carry; }, paused: function () { return !!cs || blocked(); }, indicators: indicators,
    cs: function () { if (!cs) return null; var s = cs.shots[cs.i] || {}; return { id: cs.id, i: cs.i, n: cs.shots.length, who: s.who, text: s.text || '', title: s.title || '' }; },
    advance: advanceCutscene, skip: skipCutscene, cam: function () { return { pos: camPos, look: camLook }; },
    R9: R9, V9: V9, RAIL: function () { return RAIL; }, v29Meet: v29Meet, v29Plant: v29Plant, v29Built: v29Built, railRide: railRide, ch6Objective: ch6Objective, carryInfo: function () { return [carry, carryKind]; }, topAt: topAt,
    msgLog: msgLog, toast: toast, camD: function () { return camD; }, KINS: KINS, kinsInside: kinsInside, motorMower: motorMower, svcBuy: svcBuy, openCert: openCert, certList: certList, popoStop: popoStop, popo: popo, popoAloha: popoAloha, bizAfterWork: bizAfterWork, silverExchange: silverExchange, walletLine: walletLine, openGym: openGym, V28: V28, SKY27: SKY27, artPlaced: artPlaced, mapBoards: mapBoards, rainNow: rainNow, OCEAN: OCEAN, RIPPLE: function () { return RIPPLE; }, BLOB: BLOB, setPaused: setPaused, isPaused: function () { return gamePaused; }, openLog: openLog, replayScene: replayScene, backCutscene: backCutscene, sceneKeys: sceneKeys,
    roadDist: function (x, z) { var m = 1e9; roadLines.forEach(function (l) { if (Math.abs(l[0][0] - x) < 1200) m = Math.min(m, distToLine(x, z, l) - (l.w || 6) / 2); }); return m; }, hulaGroups: hulaGroups,
    walkable: walkable, groundY: groundY, target: function () { var t = findTarget(); return t ? { type: t.type, msg: t.msg, locked: t.locked } : null; },
    objective: objective, zone: function () { return zoneName(px, pz); }, colliders: colliders,
    honu: honu, surf: surf, honuVisible: honuVisible, surfVisible: surfVisible,
    crb: crb, palms: kaimuPalms, bigAlbizia: bigAlbizia, startPalmGuard: startPalmGuard, openPalmGuardMenu: openPalmGuardMenu, swatTarget: swatTarget, chest: crbChest, openNote: openNote,
    rooster: rooster, roosterHint: roosterHint, roosterSay: roosterSay, sharksPresent: sharksPresent, saplingsLeft: saplingsLeft, mano: mano, openSurf: openSurf, surfResult: surfResult,
    storyTick: storyTick, setStep: setStep, openMenu: openMenu, wearing: wearing, perk: perk, applyOutfit: applyOutfit, extraBoards: extraBoards, missions: missions, hula: hula,
    say: say, stopPalmGuard: stopPalmGuard, openFeedback: openFeedback, fbText: fbText, yaw: function () { return yaw; }, setYaw: function (v) { yaw = v; }, p2: p2, p2Join: p2Join, p2Leave: p2Leave, p2Start: p2Start, invasives2: function () { return invasives; }, inputMode: function () { return inputMode; }, setInputMode: setInputMode, pad: pad, CTL: CTL, bindCtx: bindCtx, openMarkerStory: openMarkerStory, openDocStory: openDocStory, uncoverStone: uncoverStone, loreHint: loreHint, voiceText: voiceText, hawSay: hawSay, spoken: spoken, lore: lore, loreNext: loreNext, closeLore: closeLore, crewXP: crewXP, crewRank: crewRank, crewBadge: crewBadge, saveCode: saveCode, makeSaveCode: makeSaveCode, readSaveCode: readSaveCode, openCrew: openCrew, crewReport: crewReport, looksPersonal: looksPersonal, speedMult: speedMult, jumpMult: jumpMult, playCutscene: playCutscene, manoExit: manoExit, birds: birds, ambience: ambience, findSpots: findSpots, stewTierNow: stewTierNow, stewTick: stewTick, stewLine: stewLine, lookFind: lookFind, albiziaClearScene: albiziaClearScene, indicators: indicators, youngTrees: youngTrees, chop: chop, startChop: startChop, chopPress: chopPress, chopRelease: chopRelease, chopMarker: chopMarker, chopZone: chopZone, endChop: endChop, punaForest: punaForest, shafts: shafts, FOREST_POS: FOREST_POS, WIND: WIND, windCompile: windCompile, wetCompile: wetCompile, fx: juice, burst: burst, popSapling: popSapling, anim: anim, eRun: eRun, startEruptRun: startEruptRun, farErupt: farErupt, eruptionScene: eruptionScene, buyShots: buyShots, tradeOlena: tradeOlena, villageBoost: villageBoost, frogs: frogs, frogTick: frogTick, catchFrog: catchFrog, openCoqui: openCoqui, coquiResult: coquiResult, hd: hd, farm3: farm3, buyTool: buyTool, buyStart: buyStart, buyFeed: buyFeed, STORE: STORE, carryMax: carryMax, headLight: headLight, plantFarm: plantFarm, harvestFarm: harvestFarm, buildProject: buildProject, nextProject: nextProject, ripeCount: ripeCount, VC: VC, openMenu: openMenu, giveToFund: giveToFund, hulaHit: hulaHit, endHulaDance: endHulaDance, startHulaDance: startHulaDance, talk: talk, act: act, hogs: hogs, hogUpdate: hogUpdate, shooHog: shooHog, isNight: isNight, dn: dn, restUntil: restUntil, tickClock: tickClock, applySky: applySky, clockText: clockText,
    erupt: erupt, eruptOn: eruptOn, fountaining: fountaining, kauhaleG: kauhaleG, buildKauhaleHome: buildKauhaleHome, KH: KH, masonReady: masonReady, palmGuardWin: palmGuardWin, crbWon: crbWon, pending: function () { return { note: pendingNote, scene: pendingScene }; }, hulaGroups: hulaGroups, joinHula: joinHula, hulaRest: hulaRest, MANA: MANA, manaPulse: manaPulse, offerShaka: offerShaka, giveShaka: giveShaka, shakaFx: shakaFx, renderMana: renderMana,
    callMason: callMason, hookupu: hookupu, applyLei: applyLei, csDance: function () { return !!(cs && cs.dance); }, VOL: { ox: VOL_OX, c: VOL_C, r: VOL_R }, steam: steam,
    openMap: openMap, renderMap: renderMap, setWaypoint: setWaypoint, clearWaypoint: clearWaypoint, wpHint: wpHint, useBinoculars: useBinoculars, look: look, lookThings: lookThings, relDir: relDir,
    jumpHeld: function (v) { if (v !== undefined) jumpHeld = v; return jumpHeld; }, vy: function () { return vy; },
    openObservatory: openObservatory, obsShow: obsShow, OBS: OBS,
    heli: heli, HELI: HELI, heliG: heliG, player: player, freeSpot: freeSpot, runAction: runAction, startHeli: startHeli, heliUpdate: heliUpdate, endHeli: endHeli, openHeliMenu: openHeliMenu, startPalaceFlight: startPalaceFlight, PLUME: PLUME, heliRoute: heliRoute,
    colliders: colliders, AREAS: AREAS, areaAt: areaAt, playCutscene: playCutscene,
    zip: zip, ZIPL: ZIPL, GUL: GUL, meshY: meshY, LABELS: LABELS, labelTick: labelTick, startZip: startZip, zipUpdate: zipUpdate, takeSelfie: takeSelfie, selfieScore: selfieScore, zipAt: zipAt, endZip: endZip, zipBack: zipBack, showSelfie: showSelfie,
    farm: farm, openCoop: openCoop, coopResult: coopResult, applyRainbowTail: applyRainbowTail, coopOpen: coopOpen,
    buffs: buffs, hOff: function () { return hOff; }, speedMult: speedMult, jumpMult: jumpMult, gatherMult: gatherMult, jump: function () { jumpReq = true; },
    lawns: lawns, mow: mow, KAL: KAL, ch4Sites: ch4Sites, feedDigester: feedDigester, ch4Stage: ch4Stage, ch4Objective: ch4Objective, kalSplit: kalSplit, lawnCut: lawnCut, mowTick: mowTick, talkKalani: talkKalani, kalH: kalH, KAL_OX: KAL_OX, kalZone: kalZone,
    manaTier: manaTier, manaGlow: manaGlow, manaGlowTick: manaGlowTick, animateManaSpread: animateManaSpread, manaPeakCheck: manaPeakCheck,
    quietRooster: function () { lastHintAt = -1e9; rq.last = -1e9; rq.keyT = {}; }, rq: rq, rv: rv, rStyle: rStyle, roosterQuip: roosterQuip, roosterEvent: roosterEvent, openRoosterStory: openRoosterStory, askRooster: askRooster, storyById: storyById, roosterContext: roosterContext, roosterPalace: roosterPalace, rooster: rooster, offerOpen: offerOpen,
    glitches: glitches, reportError: reportError, guard: guard, glLostAt: function (t) { glLost = t; },
    openKins: openKins, kinsResult: kinsResult, talkKins: talkKins, kinsKeiki: kinsKeiki, kinsTick: kinsTick,
    room: room, roomJoin: roomJoin, roomLeave: roomLeave, roomEmote: roomEmote, roomPresence: roomPresence, roomMessage: roomMessage, renderRoom: renderRoom, roomKick: roomKick
  };
  Object.keys(v25dbg).forEach(function (k) { window.__puna[k] = v25dbg[k]; });   // v2.5
  DEBUG_EXTRA.forEach(function (o) { Object.assign(window.__puna, o); });   // v3.7: hooks from the system modules
  Object.assign(window.__puna, {   // v3.5 feel: camera, gait, prompt, rings, beats
    cam35: function () { return { x: camPos.x, y: camPos.y, z: camPos.z, lx: camLook.x, ly: camLook.y, lz: camLook.z, len: camD, want: camWant, yaw: camYaw, pitch: camPitch, idle: camIdle, ceil: camCeil(), blend: !!camBlend }; },
    camBlocked: function (x, y, z) { return camBlocked(x, y, z, camCeil()); }, setPitch: function (v) { pitch = v; }, setHeading: function (v) { heading = v; }, camIdle: function (v) { if (v != null) camIdle = v; return camIdle; },
    gait: function () { return iziah && iziah.gait ? iziah.gait() : null; }, pvel: function () { return pvel; },
    iprompt: function () { var el = $('iprompt'); return { shown: IPR.shown, text: el ? el.querySelector('.it').textContent : '', key: el ? el.querySelector('.ik b').textContent : '', cls: el ? el.className : '', ghost: $('prompt').classList.contains('ghost') }; },
    rings: function () { ringsInit(); return { list: RINGS.list.map(function (r) { return { id: r.def.id, x: r.x, z: r.z, area: r.area, live: !!r.live, cool: r.cool }; }), story: { on: RINGS.story.on, x: RINGS.story.x, z: RINGS.story.z, key: RINGS.story.key, npcOn: !!RINGS.story.npcOn }, done: save.v35.rings }; },
    objKey: function () { return objKey.apply(null, arguments); }, objectiveBeat: function () { return objectiveBeat.apply(null, arguments); }, beats: function (v) { if (v != null) save.v35.beats = !!v; return save.v35.beats; }, ringBeat: function () { return ringBeat.apply(null, arguments); }, ringsTick: function () { return ringsTick.apply(null, arguments); },
    setPos: function (x, z) { px = x; pz = z; placePlayer(); }, colliders: function () { return colliders; }
  });
  Object.assign(window.__puna, { cloud: cloud, cloudFlush: cloudFlush, takeHandoff: takeHandoff, saveFile: saveFile, needsTalk: needsTalk, persist: persist, talk: talk, kalHogTarget: kalHogTarget, kiRooted: kiRooted, ch4ObjectiveV25: ch4ObjectiveV25, kupById: kupById, v25Open: v25Open, roosterQuip: roosterQuip, hogs: hogs, renderMenu: renderMenu, openMenu: openMenu, menuKind: function () { return menuKind; }, objective: objective, missions: missions, zoneName: zoneName });
}
})();
