/* Explore the ʻĀina · systems/camera-director.js (assembled into puna.js inside its closure by tools/assemble.py)
   v4.8 the camera director: spline glides into, between and out of story scenes; clouds and a route card instead of a black
   screen when you travel; the arrival flight; a wide look the first time you reach a place; closer framing near danger; a
   push-in at doors and game cabinets; and a short camera pan toward a new goal. */
/* ============================== v4.8 CAMERA DIRECTOR ============================== */
// Nothing here loads or unloads anything (the whole island is already in memory); it is about never cutting when a glide will
// do. Every move is a Catmull-Rom spline (crPath in engine.js) walked with a smootherstep (ease5), so it starts and stops softly.
//  · Scenes: the camera glides from where it is onto a shot's rail, swinging round the subject instead of through it, and each
//    shot's own move bends up a little (a crane, not a slide). A shot with no camera of its own holds the move it was on (it used
//    to restart the last shot's move). If the curve would pass through a building or the ground, or the shots are far apart,
//    it cuts as before. When the scene ends the spring arm glides back in behind Iziah's shoulders along a curve (engine.js).
//  · Travel: a ride's fade to black becomes a crane up into the clouds, a small stylised island map draws the route, and the
//    camera drops out of the clouds onto the arrival shot. Chapter 1's opening drops in from the sky the same way.
//  · Begin (a saved game): a short flight over the area with the nearest landmarks named, down onto Iziah. Tap, click, any key
//    or the Skip button ends it at once (the spring arm glides in from wherever it is).
//  · First time in a place (each zone name, once): the boom eases out and up, a little wider lens, for about 4 s; you keep moving.
//  · Danger (the eruption run, close to fountaining lava, a mission storm): the boom comes in over the right shoulder, a slightly
//    narrower lens, a faint sway, and the music and nature sounds go muffled. Palm Guard is left exactly as v4.3 made it.
//  · Doors (the KHPA Office) and game cabinets: the camera pushes in before the fade or the game opens, and glides back out after.
//  · A new goal: a 2-second pan toward it with a gold flare there, then back. Moving or looking around cancels it.
// Camera moves (Bag): Full · Gentle · Off. Gentle (the default with "reduce motion") keeps the glides short and skips the flight,
// the pans (the flare stays), the lens changes and the sway. Off is v4.7. Automated test runs (navigator.webdriver) keep only the
// glides unless a test picks a mode with ?cam= or __puna.camMode().
var CD = { fly: null, over: null, crumbWant: null, crumbCool: 0, reveal: null, zone: { name: '', t: 0, cool: 0, tick: 0 }, tension: 0, tForce: null,
  busy: false, auto: !!(window.navigator && navigator.webdriver), url: ((location.search.match(/[?&]cam=(full|gentle|off)\b/) || [])[1]) || '',
  mod: { len: 1, pitch: 0, side: 0, fov: 0, shake: 0 }, fovOn: false, ph: 0, flares: [], labels: [], muffle: 0, lpA: null, wind: null, routeSvg: false };
function cdMode() { var m = CD.url || (save.v48 && save.v48.cam) || ''; return m === 'full' || m === 'gentle' || m === 'off' ? m : reduceMotion ? 'gentle' : 'full'; }
function cdAllow(f) {   // f: glide, sky, fly, reveal, crumb, push, tension
  var m = cdMode(); if (m === 'off') return false;
  if (CD.auto && !CD.url && !(save.v48 && save.v48.cam) && /^(fly|reveal|crumb|push|tension)$/.test(f)) return false;
  return !(m === 'gentle' && f === 'fly');
}
function cdFull() { return cdMode() === 'full'; }
function v3c(p) { return { x: p.x, y: p.y, z: p.z }; }
function v3lerp(a, b, k) { return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; }
function v3dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }
function cdLook(P, la, lb, e) {   // turn the view from one look point to another by direction (an even turn), not by sliding the point
  var ax = la.x - P.x, ay = la.y - P.y, az = la.z - P.z, bx = lb.x - P.x, by = lb.y - P.y, bz = lb.z - P.z, na = Math.hypot(ax, ay, az) || 1, nb = Math.hypot(bx, by, bz) || 1;
  var x = ax / na + (bx / nb - ax / na) * e, y = ay / na + (by / nb - ay / na) * e, z = az / na + (bz / nb - az / na) * e, n = Math.hypot(x, y, z), r = na + (nb - na) * e;
  if (n < 0.25) return v3lerp(la, lb, e);
  return { x: P.x + x / n * r, y: P.y + y / n * r, z: P.z + z / n * r };
}
function cdSafe(p) {   // keep a scripted camera out of the ground, and under the ceiling indoors
  var g = groundY(p.x, p.z) + 0.6; if (p.y < g) p.y = g;
  var c = camCeil(); if (isFinite(c) && p.y > c - 0.2) p.y = c - 0.2; return p;
}
function cdClear(pts, n) {   // no sample along the curve inside a building (anything with a height) or under the ground
  for (var i = 1; i < n; i++) {
    var p = crPath(pts, i / n); if (p.y < groundY(p.x, p.z) + 0.3) return false;
    for (var j = 0; j < colliders.length; j++) {
      var c = colliders[j]; if (Math.abs(p.x - c.x) > c.r + 0.3 || Math.abs(p.z - c.z) > c.r + 0.3) continue;
      if (c._top == null) c._top = camTop(c); if (!c._top) continue; if (c._gy == null) c._gy = groundY(c.x, c.z);
      if (p.y > c._gy + c._top || (c.bot && p.y < c._gy + c.bot)) continue;
      var dx = p.x - c.x, dz = p.z - c.z, f = dx * Math.sin(c.face) + dz * Math.cos(c.face), r = -dx * Math.cos(c.face) + dz * Math.sin(c.face);
      if (Math.abs(r) < c.hw && Math.abs(f) < c.hd) return false;
    }
  }
  return true;
}

/* ---- scenes: glide onto each shot, bend each shot's move, hold the move through shots with no camera ---- */
function cdShotPrep(c) {
  var d = v3dist(c.from, c.to); c._mid = d > 0.6 && cdMode() !== 'off' ? { x: (c.from.x + c.to.x) / 2, y: (c.from.y + c.to.y) / 2 + Math.min(1.4, d * 0.08), z: (c.from.z + c.to.z) / 2 } : null;
}
function cdShotPos(c, t) {
  var k = smooth(Math.min(1, t / c.dur)), p = c._mid ? crPath([c.from, c._mid, c.to], k) : v3lerp(c.from, c.to, k);
  p.y = Math.max(p.y, groundY(p.x, p.z) + 0.8); var cl = camCeil(); if (isFinite(cl) && c._mid) p.y = Math.min(p.y, cl - 0.2); return p;
}
function cdGlide(p0, l0, c) {   // a curve from where the camera is onto the new shot's rail; null means cut
  if (!cdAllow('glide')) return null;
  var from = c.from, d = v3dist(p0, from); if (d < 0.4) return null;
  var air = p0.y - groundY(p0.x, p0.z) > 25 || from.y - groundY(from.x, from.z) > 25;   // a crane up to or down from an aerial view may travel further
  if (areaAt(p0.x) !== areaAt(from.x) || d > (air ? 280 : 110) || (indoors() && d > 30)) return null;
  var mx = (p0.x + from.x) / 2, mz = (p0.z + from.z) / 2, my = Math.max(p0.y, from.y) * 0.5 + Math.min(p0.y, from.y) * 0.5;
  var lift = Math.min(indoors() ? 0.5 : 10, 0.6 + d * 0.14), ax = mx - c.look.x, az = mz - c.look.z, an = Math.hypot(ax, az), bow = an > 1 ? Math.min(indoors() ? 0.8 : 6, d * 0.12) : 0;
  var mid = cdSafe({ x: mx + (bow ? ax / an * bow : 0), y: my + lift, z: mz + (bow ? az / an * bow : 0) });   // swing round the subject, not through it
  if (!cdClear([p0, mid, from], 8)) { mid = cdSafe({ x: mx, y: my + lift, z: mz }); if (!cdClear([p0, mid, from], 8)) return null; }
  var full = cdFull(), dur = full ? clamp(0.75 + d / 45, 0.75, air ? 2.6 : 1.9) : clamp(0.45 + d / 90, 0.45, 0.9);
  return { a: v3c(p0), m: mid, l0: v3c(l0), t: 0, dur: dur };
}
function cdTravelAhead() {   // a fade to black that hides a ride: one of the next two shots moves you to another area
  for (var j = cs.i + 1; j <= cs.i + 2 && j < cs.shots.length; j++) { var q = cs.shots[j]; if (typeof q.do === 'string' && /^to[A-Z]/.test(q.do)) return true; }
  return false;
}
var _nextShot48 = nextShot; nextShot = function () {
  if (!cs) return _nextShot48();
  var p0 = v3c(camPos), l0 = v3c(camLook), prevCam = cs.cam, wasBlack = $('cs-fade').classList.contains('black'), sky = cs.sky;
  _nextShot48();
  if (!cs || cs.i >= cs.shots.length) return;
  var s = cs.shots[cs.i] || {}, fadeEl = $('cs-fade');
  if (s.fade === 'out' && cdAllow('sky') && cdTravelAhead()) {   // the ride: clouds instead of black, the camera cranes up
    fadeEl.classList.remove('black'); var b = { x: p0.x - l0.x, z: p0.z - l0.z }, bn = Math.hypot(b.x, b.z) || 1, up = cdFull() ? 70 : 24;
    cs.sky = { from: areaAt(px).id, to: null, l0: l0, t: 0, dur: cdFull() ? 3 : 1.6, pts: [p0, cdSafe({ x: p0.x + b.x / bn * up * 0.3, y: p0.y + up * 0.45, z: p0.z + b.z / bn * up * 0.3 }), { x: p0.x + b.x / bn * up * 0.8, y: p0.y + up, z: p0.z + b.z / bn * up * 0.8 }] };
    cdSkyShow(true); cdRoute(cs.sky.from, null);
  }
  if (s.fade === 'in' && sky) { cs.sky = null; cdSkyShow(false); }
  if (cs.cam && cs.cam !== prevCam) {
    cs.ct = 0; cdShotPrep(cs.cam); cs.glide = null;
    if (sky && s.fade === 'in' && cdAllow('sky')) {   // drop out of the clouds onto the arrival shot
      var c = cs.cam, bx = c.from.x - c.look.x, bz = c.from.z - c.look.z, bl = Math.hypot(bx, bz) || 1, hi = cdFull() ? 85 : 28, back = cdFull() ? 60 : 20;
      var a = { x: c.from.x + bx / bl * back, y: c.from.y + hi, z: c.from.z + bz / bl * back };
      cs.glide = { a: a, m: cdSafe({ x: (a.x + c.from.x) / 2, y: c.from.y + hi * 0.3, z: (a.z + c.from.z) / 2 }), l0: v3c(c.look), t: 0, dur: cdFull() ? 2.6 : 1.2 };
    } else if (!wasBlack) cs.glide = cdGlide(p0, l0, cs.cam);
  }
};
stepCutscene = function (dt) {   // (replaces cutscenes.js stepCutscene: the camera keeps its own clock, cs.ct)
  if (!cs) return;
  cs.t += dt; cs.ct = (cs.ct || 0) + dt;
  if (cs.sky) {   // rising into the clouds; the route card fills in once the ride has moved you
    var S = cs.sky; S.t += dt; var p = crPath(S.pts, ease5(S.t / S.dur)); setCam(p.x, p.y, p.z, S.l0.x, S.l0.y, S.l0.z);
    if (!S.to && areaAt(px).id !== S.from) { S.to = areaAt(px).id; cdRoute(S.from, S.to); }
  } else if (cs.cam) {
    var c = cs.cam, P = cdShotPos(c, cs.ct), L = c.look;
    if (cs.glide) {
      var g = cs.glide; g.t += dt; var e = ease5(g.t / g.dur);
      P = crPath([g.a, g.m, P], e); if (!indoors()) P.y = Math.max(P.y, groundY(P.x, P.z) + 0.6);
      L = cdLook(P, g.l0, c.look, e); if (e >= 1) cs.glide = null;
    }
    setCam(P.x, P.y, P.z, L.x, L.y, L.z);
  }
  if (cs.t >= cs.hold) nextShot();
};
var _playShots48 = playShots; playShots = function (shots, done, npcId, id) {
  _playShots48(shots, done, npcId, id);
  if (cs && id === 'intro' && cs.cam && cdAllow('fly')) {   // Chapter 1 opens with a drop from the sky onto the island
    var c = cs.cam, bx = c.from.x - c.look.x, bz = c.from.z - c.look.z, bl = Math.hypot(bx, bz) || 1, a = { x: c.from.x + bx / bl * 200, y: c.from.y + 140, z: c.from.z + bz / bl * 200 };
    cs.glide = { a: a, m: { x: (a.x + c.from.x) / 2, y: c.from.y + 55, z: (a.z + c.from.z) / 2 }, l0: v3c(c.look), t: 0, dur: 3.6 }; cs.hold += 0.8; cdWind(4.2);
  }
};
var _endCutscene48 = endCutscene; endCutscene = function () { cdSkyShow(false); _endCutscene48(); };

/* ---- the clouds and the route card (a stylised map of Hawaiʻi Island; areas placed roughly where the towns are) ---- */
var ISLE = [[-155.855, 20.27], [-155.733, 20.205], [-155.585, 20.125], [-155.465, 20.095], [-155.37, 20.04], [-155.24, 19.99], [-155.12, 19.86], [-155.08, 19.84], [-155.07, 19.73], [-155.03, 19.72],
  [-154.93, 19.62], [-154.81, 19.52], [-154.85, 19.46], [-154.97, 19.36], [-155.1, 19.3], [-155.27, 19.27], [-155.5, 19.13], [-155.63, 18.97], [-155.681, 18.911], [-155.75, 18.98], [-155.91, 19.19],
  [-155.9, 19.38], [-155.93, 19.48], [-155.995, 19.64], [-156.06, 19.73], [-155.93, 19.86], [-155.89, 19.94], [-155.83, 20.035], [-155.9, 20.18]];
var ISLE_AT = { puna: [-154.96, 19.44], hilo: [-155.09, 19.72], honokaa: [-155.465, 20.08], volcano: [-155.29, 19.41], kalae: [-155.68, 18.93], kona: [-155.99, 19.64], office: [-155.09, 19.72], zerowaste: [-155.09, 19.72] };
function isleXY(ll) { return { x: 8 + (ll[0] + 156.1) * 0.942 * 150, y: 6 + (20.3 - ll[1]) * 150 }; }
function cdSkyShow(on) {
  var el = $('cs-sky'); if (!el) return; el.classList.toggle('on', !!on);
  if (!on) { var r = $('cd-route'); if (r) r.classList.remove('go'); }
}
function cdRoute(from, to) {
  var svg = $('cd-route-svg'), cap = $('cd-route-cap'); if (!svg || !cap) return;
  if (!CD.routeSvg) { CD.routeSvg = true; $('cd-isle').setAttribute('d', ISLE.map(function (ll, i) { var q = isleXY(ll); return (i ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(1); }).join(' ') + ' Z'); }
  var A = isleXY(ISLE_AT[from] || ISLE_AT.puna), B = to && ISLE_AT[to] ? isleXY(ISLE_AT[to]) : null, dotA = $('cd-dot-a'), dotB = $('cd-dot-b'), line = $('cd-line');
  dotA.setAttribute('cx', A.x.toFixed(1)); dotA.setAttribute('cy', A.y.toFixed(1)); dotB.style.display = B ? '' : 'none'; $('cd-route').classList.remove('go');
  var nm = function (k) { return (typeof AREA_NAMES !== 'undefined' && AREA_NAMES[k]) || k; };
  if (B) {
    dotB.setAttribute('cx', B.x.toFixed(1)); dotB.setAttribute('cy', B.y.toFixed(1));
    var mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, nx = -(B.y - A.y), ny = B.x - A.x, nl = Math.hypot(nx, ny) || 1, bend = Math.min(30, nl * 0.22), cx = mx + nx / nl * bend, cy = my + ny / nl * bend;
    var C = isleXY([-155.5, 19.6]);   // about the middle of the island: bow away from it, out over the sea
    if (Math.hypot(cx - C.x, cy - C.y) < Math.hypot(mx - C.x, my - C.y)) { cx = mx - nx / nl * bend; cy = my - ny / nl * bend; }
    line.setAttribute('d', 'M' + A.x.toFixed(1) + ' ' + A.y.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + B.x.toFixed(1) + ' ' + B.y.toFixed(1));
    setTimeout(function () { var r = $('cd-route'); if (r) r.classList.add('go'); }, 30);
    cap.textContent = nm(from) + ' → ' + nm(to); svg.setAttribute('aria-label', 'Route from ' + nm(from) + ' to ' + nm(to) + ' on a stylised map of Hawaiʻi Island');
  } else { line.setAttribute('d', ''); cap.textContent = 'Leaving ' + nm(from); svg.setAttribute('aria-label', 'Leaving ' + nm(from) + ', on a stylised map of Hawaiʻi Island'); }
}

/* ---- overlays on the live camera: push-ins and the goal pan. The spring arm keeps running underneath (except while a door
   or a game holds the screen), so letting go is just a weight going back to 0. ---- */
function cdPushTo(T, dur, done) {   // move most of the way toward a point (a door, a cabinet) and narrow the lens a little
  var eye = { x: T.x, y: groundY(T.x, T.z) + 1.6, z: T.z }, p0 = v3c(camPos), to = cdSafe(v3lerp(p0, eye, 0.62));
  CD.over = { kind: 'push', a: p0, l0: v3c(camLook), m: cdSafe({ x: (p0.x + to.x) / 2, y: Math.max(p0.y, to.y) + 0.3, z: (p0.z + to.z) / 2 }), b: to, lb: eye, t: 0, dur: dur, fov: cdFull() ? -7 : 0, done: done };
}
function cdCloseBehind() {   // after a door: start close behind Iziah, so the spring arm glides back out
  var f = fwdOf(heading), gy = groundY(px, pz), p = cdSafe({ x: px - f.x * 2.2, y: gy + 2.75, z: pz - f.z * 2.2 }); setCam(p.x, p.y, p.z, px + f.x * 2, gy + 2.1, pz + f.z * 2);
}
var _fadeSwap48 = fadeSwap; fadeSwap = function (mid, after) {
  if (!cdAllow('push') || cs) return _fadeSwap48(mid, after);
  var f = fwdOf(heading); cdPushTo({ x: px + f.x * 2.5, z: pz + f.z * 2.5 }, 0.32, null);
  _fadeSwap48(function () { if (mid) mid(); CD.over = null; if (!cs) cdCloseBehind(); }, after);
};
function cdGameType(t) { var v = ACT_VERB[t.type]; return v === 'Play' || v === 'Surf'; }
var _act48 = act; act = function (t) {
  if (!t || CD.busy || t.locked || !cdGameType(t) || !cdAllow('push') || cs) return _act48(t);
  var o = t.obj || t, x = t.x != null ? t.x : o.x, z = t.z != null ? t.z : o.z; if (x == null || z == null) return _act48(t);
  CD.busy = true; cdPushTo({ x: x, z: z }, cdFull() ? 0.5 : 0.3, function () { CD.busy = false; _act48(t); });
};
var _blocked48 = blocked; blocked = function () { return CD.busy || _blocked48(); };
var _setStep48 = setStep; setStep = function (n) { _setStep48(n); CD.crumbWant = { t: 0, step: n }; };
function cdFlare(x, z, secs) {   // a tall gold glow at a goal, seen through anything, fading out
  try { var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 211, 77), transparent: true, depthWrite: false, depthTest: false, fog: false, blending: THREE.AdditiveBlending }));
    s.scale.set(5, 52, 1); s.position.set(x, groundY(x, z) + 24, z); s.renderOrder = 12; scene.add(s); CD.flares.push({ s: s, t: 0, dur: secs }); } catch (e) { }
}
function cdCrumbStart(T) {
  var P = { x: px, y: groundY(px, pz) + 2.2, z: pz }, ux = T.x - P.x, uz = T.z - P.z, ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
  var look = { x: T.x, y: groundY(T.x, T.z) + 3, z: T.z }, cam = cdSafe({ x: P.x - ux * 7 + uz * 1.4, y: P.y + 3.6, z: P.z - uz * 7 - ux * 1.4 });
  CD.over = { kind: 'crumb', b: cam, lb: look, t: 0, tin: 0.7, hold: 0.9, tout: 0.8, w: 0, out: false, yaw0: yaw, pitch0: pitch };
}
function cdInput() { return !!(keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || keys.Space || keys.KeyF || keys.KeyE || Math.abs(touch.mx) + Math.abs(touch.mz) > 0.2 || touch.act || Math.abs(pad.mx) + Math.abs(pad.mz) > 0.2 || pad.act); }
function cdOverTick(dt) {
  var O = CD.over; if (!O) return;
  if (O.kind === 'push') {
    O.t += dt; var e = ease5(O.t / O.dur), P = crPath([O.a, O.m, O.b], e), L = cdLook(P, O.l0, O.lb, e); CD.mod.fov = O.fov * e;
    setCam(P.x, P.y, P.z, L.x, L.y, L.z);
    if (e >= 1 && O.done) { var d = O.done; O.done = null; CD.over = null; d(); }
    return;
  }
  if (O.kind === 'crumb') {   // in, hold, out; the base pose is the spring arm's this frame
    if (cs || blocked()) { CD.over = null; return; }
    O.t += dt; if (!O.out && (cdInput() || Math.abs(Math.atan2(Math.sin(yaw - O.yaw0), Math.cos(yaw - O.yaw0))) > 0.04 || Math.abs(pitch - O.pitch0) > 0.04)) { O.out = true; O.t0 = O.t; O.wOut = O.w; }   // you moved: give the view back
    if (O.out) { O.w = O.wOut * (1 - ease5((O.t - O.t0) / O.tout)); if (O.w <= 0.001) { CD.over = null; return; } }
    else if (O.t < O.tin) O.w = ease5(O.t / O.tin);
    else if (O.t < O.tin + O.hold) O.w = 1;
    else { O.out = true; O.t0 = O.t; O.wOut = 1; }
    var base = v3c(camPos), bl = v3c(camLook), mid = { x: (base.x + O.b.x) / 2, y: Math.max(base.y, O.b.y) + 1.2, z: (base.z + O.b.z) / 2 };
    var Q = cdSafe(crPath([base, mid, O.b], O.w)), LQ = cdLook(Q, bl, O.lb, O.w); setCam(Q.x, Q.y, Q.z, LQ.x, LQ.y, LQ.z);
  }
}

/* ---- Begin on a saved game: the arrival flight ---- */
function cdLandmarks(n) {
  var f = fwdOf(heading), ahead = { x: px + f.x * 60, z: pz + f.z * 60 }, out = [];
  mapThings(areaAt(px).id).filter(function (o) { var d = dist(px, pz, o.x, o.z); return o.kind === 'place' && d > 40 && d < 180; })
    .sort(function (a, b) { return dist(ahead.x, ahead.z, a.x, a.z) - dist(ahead.x, ahead.z, b.x, b.z); })
    .forEach(function (o) { if (out.length < n && out.every(function (q) { return dist(q.x, q.z, o.x, o.z) > 50; })) out.push(o); });
  return out;
}
function cdFlyStart() {
  var f = fwdOf(heading), gy = groundY(px, pz), P = { x: px, y: gy + 2.2, z: pz }, piv = gy + 2.55, cp = Math.cos(0.35) * 9, sp = Math.sin(0.35) * 9;
  var lm = cdLandmarks(2), r = rightOf(heading), pts = [], looks = [];
  var s0 = { x: px - f.x * 220, z: pz - f.z * 220 }; s0.y = Math.max(groundY(s0.x, s0.z), 0) + 130; pts.push(s0);
  var L1 = lm[0] ? { x: lm[0].x, y: groundY(lm[0].x, lm[0].z) + 3, z: lm[0].z } : { x: px + f.x * 60, y: gy + 3, z: pz + f.z * 60 };
  looks.push(L1);
  var s1 = v3lerp(s0, L1, 0.7); s1.y = Math.max(groundY(s1.x, s1.z) + 80, L1.y + 75);   // the fastest part of the flight stays high, where it reads slower pts.push(s1); looks.push(L1);
  var L2 = lm[1] ? { x: lm[1].x, y: groundY(lm[1].x, lm[1].z) + 3, z: lm[1].z } : P;
  var s2 = lm[1] ? { x: L2.x - f.x * 30 + r.x * 25, y: L2.y + 32, z: L2.z - f.z * 30 + r.z * 25 } : { x: px - f.x * 30 + r.x * 40, y: gy + 28, z: pz - f.z * 30 + r.z * 40 };
  s2.y = Math.max(s2.y, groundY(s2.x, s2.z) + 22); pts.push(s2); looks.push(L2);
  var end = { x: px - f.x * cp, y: piv + sp, z: pz - f.z * cp }, endL = { x: px, y: piv - 0.45, z: pz };
  if (!cdClear([s2, end], 6)) end.y += 4;   // something tall right behind Iziah: finish a little higher; the spring arm sorts out the rest
  pts.push(end); looks.push(endL);
  CD.labels = lm.map(function (o) { try { var s = lookLabel(o.name, 140); s.position.set(o.x, groundY(o.x, o.z) + 10, o.z); scene.add(s); return s; } catch (e) { return null; } }).filter(Boolean);
  setCam(s0.x, s0.y, s0.z, L1.x, L1.y, L1.z);   // the first frame after the title is already the opening shot
  var len = 0; for (var q = 1; q < pts.length; q++) len += v3dist(pts[q - 1], pts[q]);
  CD.fly = { pts: pts, looks: looks, t: 0, dur: clamp(len / 85, 6, 9), card: false, end: end, endL: endL }; CD.busy = true;
  document.body.classList.add('cd-fly'); var fl = $('cd-fly'); if (fl) { fl.hidden = false; fl.querySelector('.t').textContent = AREA_NAMES[areaAt(px).id] || ''; fl.querySelector('.s').textContent = ''; }
  cdWind(CD.fly.dur + 0.2);
}
function cdFlyEnd() {
  if (!CD.fly) return; CD.fly = null; save.v48.zones[zoneName(px, pz)] = 1; CD.zone.cool = Math.max(CD.zone.cool, 20); /* the flight was this place's wide look */ CD.busy = false; document.body.classList.remove('cd-fly'); var fl = $('cd-fly'); if (fl) fl.hidden = true;
  CD.labels.forEach(function (s) { scene.remove(s); if (s.material && s.material.map) s.material.map.dispose(); if (s.material) s.material.dispose(); }); CD.labels = [];
  if (CD.wind) { try { var a = gAudio, g = CD.wind; g.gain.cancelScheduledValues(a.currentTime); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.4); } catch (e) { } CD.wind = null; }
  yaw = heading + Math.PI; pitch = 0.35;   // the spring arm glides in from wherever the flight stopped
}
function cdFlySkip() {   // a quick drop from wherever the flight is to the end (rather than a cut)
  var F = CD.fly; if (!F || F.skip) return; if (v3dist(camPos, F.end) < 12) return cdFlyEnd();
  var a = v3c(camPos); F.pts = [a, { x: (a.x + F.end.x) / 2, y: Math.max(a.y, F.end.y + 12), z: (a.z + F.end.z) / 2 }, F.end]; F.looks = [v3c(camLook), F.endL]; F.t = 0; F.dur = clamp(0.8 + v3dist(a, F.end) / 250, 0.9, 1.8); F.skip = true;
}
function cdFlyTick(dt) {
  var F = CD.fly; if (!F) return;
  F.t += dt; var u = ease5(F.t / F.dur), P = crPath(F.pts, u), L = crPath(F.looks, u); P.y = Math.max(P.y, groundY(P.x, P.z) + 3);
  setCam(P.x, P.y, P.z, L.x, L.y, L.z);
  if (!F.card && u > 0.55) { F.card = true; var fl = $('cd-fly'); if (fl) fl.querySelector('.s').textContent = zoneName(px, pz); }
  if (F.t >= F.dur) cdFlyEnd();
}
function cdWind(secs) {   // a rush of air for a flight or a drop (when sounds are on)
  var a = gAudio; if (!a || a.state !== 'running' || !save.sounds) return;
  try { var t = a.currentTime, src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); src.buffer = CD.wbuf || (CD.wbuf = noiseBuf(a, 3)); src.loop = true;
    fl.type = 'bandpass'; fl.Q.value = 0.8; fl.frequency.setValueAtTime(320, t); fl.frequency.linearRampToValueAtTime(820, t + secs * 0.45); fl.frequency.linearRampToValueAtTime(260, t + secs);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + secs * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + secs);
    src.connect(fl); fl.connect(g); g.connect(a.destination); src.start(t); src.stop(t + secs + 0.1); CD.wind = g; } catch (e) { }
}
$('start').addEventListener('click', function () {   // (runs after the Begin handler in cutscenes.js)
  if (cs || CD.fly || !cdAllow('fly')) return;
  try { gameAudio(); } catch (e) { } if (!blocked()) cdFlyStart();
});
(function () {
  var fl = $('cd-fly'), sk = $('cd-skip'); if (!fl) return;
  fl.addEventListener('pointerdown', function (e) { if (e.target === sk) return; e.preventDefault(); cdFlySkip(); });
  if (sk) sk.addEventListener('click', function (e) { e.stopPropagation(); cdFlySkip(); });
  window.addEventListener('keydown', function (e) { if (CD.fly && !e.repeat) cdFlySkip(); });
})();

/* ---- first time in a place, danger, and the per-frame work ---- */
function cdZoneCard(name) {
  var el = $('cd-zone'); if (!el) return; var parts = String(name).split(' · ');
  el.querySelector('.t').textContent = parts.length > 1 ? parts.slice(1).join(' · ') : parts[0]; el.querySelector('.s').textContent = parts.length > 1 ? parts[0] : '';
  el.classList.add('show'); clearTimeout(CD.zoneT); CD.zoneT = setTimeout(function () { el.classList.remove('show'); }, 3200);
}
function cdQuiet() { return !cs && !blocked() && !zip.on && !heli.on && !hd.on && !chop.on && !(typeof RAIL !== 'undefined' && RAIL && RAIL.on) && !p2.on && !(crb && crb.on) && !CD.fly && !(MSN && MSN.cur); }
function cdTensionNow() {
  if (CD.tForce != null) return CD.tForce;
  if (indoors() || (crb && crb.on)) return 0;   // Palm Guard keeps its own (v4.3) camera
  var k = 0;
  if (save.erupt && save.erupt.run === 'active') k = 1;
  if (areaAt(px).id === 'volcano' && fountaining()) k = Math.max(k, 0.7 * clamp((260 - dist(px - VOL_OX, pz, VOL_C.x, VOL_C.z)) / 160, 0, 1));
  if (ENV.cfg && ENV.cfg.weather === 'STORM') k = Math.max(k, 0.4 * smooth(ENV.k));
  return k;
}
function cdMuffle(k) {   // a low-pass on the area music and the nature sounds
  if (k < 0.01) k = 0; if (Math.abs(k - CD.muffle) < 0.03 && !(k === 0 && CD.muffle !== 0)) return; CD.muffle = k;   // (back to fully open once danger has passed)
  if (window.AreaMusic && AreaMusic.muffle) AreaMusic.muffle(k);
  var a = gAudio; if (!a || !ambience.nodes) return;
  try { if (!CD.lpA) { CD.lpA = a.createBiquadFilter(); CD.lpA.type = 'lowpass'; CD.lpA.frequency.value = 18000; ambience.nodes.master.disconnect(); ambience.nodes.master.connect(CD.lpA); CD.lpA.connect(a.destination); }
    CD.lpA.frequency.setTargetAtTime(18000 * Math.pow(900 / 18000, k), a.currentTime, 0.2); } catch (e) { }
}
FRAME_HOOKS.push(function (dt) {
  var m = cdMode(), full = m === 'full', M = CD.mod;
  CAMMOD.spline = m !== 'off'; CAMMOD.outDur = m === 'off' ? 0.55 : full ? 1.15 : 0.75;
  if (CD.fly) { if (!CD.fly.skip && (Math.abs(touch.mx) + Math.abs(touch.mz) > 0.3 || Math.abs(pad.mx) + Math.abs(pad.mz) > 0.3 || pad.act)) cdFlySkip(); cdFlyTick(dt); }
  cdOverTick(dt);
  // first time in a place: wait until you've been there a moment, then the wide look (once per zone, at most every 40 s)
  CD.zone.cool = Math.max(0, CD.zone.cool - dt); CD.zone.tick += dt;
  if (CD.zone.tick > 0.4) {
    var zn = zoneName(px, pz); if (zn !== CD.zone.name) { CD.zone.name = zn; CD.zone.t = 0; } else CD.zone.t += CD.zone.tick; CD.zone.tick = 0;
    if (!CD.reveal && CD.zone.t >= 1.2 && CD.zone.cool <= 0 && !save.v48.zones[zn] && !indoors() && cdQuiet() && !CD.over && cdAllow('reveal')) {
      save.v48.zones[zn] = 1; persist(); CD.reveal = { t: 0 }; CD.zone.cool = 40; cdZoneCard(zn);
    }
  }
  var rv = 0;
  if (CD.reveal) { var R = CD.reveal; R.t += (cs || blocked()) ? dt * 4 : dt; rv = R.t < 1.2 ? ease5(R.t / 1.2) : R.t < 3 ? 1 : 1 - ease5((R.t - 3) / 1.6); if (R.t > 4.6) CD.reveal = null; }
  var tw = cdAllow('tension') ? cdTensionNow() : 0; CD.tension += (tw - CD.tension) * Math.min(1, dt * 1.6); var T = CD.tension < 0.01 ? 0 : CD.tension;
  M.len = (1 + rv * (full ? 0.85 : 0.35)) * (1 - T * (full ? 0.26 : 0.15)); M.pitch = rv * (full ? 0.2 : 0.08); M.side = T * (full ? 0.55 : 0.3);
  var fovW = full ? rv * 6 - T * 5 : 0; if (!(CD.over && CD.over.kind === 'push')) M.fov += (fovW - M.fov) * Math.min(1, dt * 3);   // (a push sets its own)
  M.shake = full ? T * 0.028 : 0;
  CAMMOD.len = M.len; CAMMOD.pitch = M.pitch; CAMMOD.side = M.side;
  cdMuffle(m === 'off' ? 0 : T * 0.75);
  if (Math.abs(M.fov) > 0.02 || CD.fovOn) { var fv = 65 + M.fov; if (Math.abs(camera.fov - fv) > 0.02) { camera.fov = fv; camera.updateProjectionMatrix(); } CD.fovOn = Math.abs(M.fov) > 0.02; if (!CD.fovOn && camera.fov !== 65) { camera.fov = 65; camera.updateProjectionMatrix(); } }
  // a new goal: once things are quiet, pan toward it (Full) or just light it up (Gentle)
  CD.crumbCool = Math.max(0, CD.crumbCool - dt);
  if (CD.crumbWant) {
    var W = CD.crumbWant; W.t += dt;
    if (W.t > 25 || save.story.step !== W.step) CD.crumbWant = null;
    else if (W.t > 0.8 && cdQuiet() && !CD.over && CD.crumbCool <= 0) {
      CD.crumbWant = null; var tg = targetPos(), dd = tg ? dist(px, pz, tg.x, tg.z) : 0;
      if (tg && areaAt(tg.x) === areaAt(px) && dd > 14 && dd < 500 && cdAllow('crumb')) { cdFlare(tg.x, tg.z, 3.6); if (full) cdCrumbStart(tg); CD.crumbCool = 30; }
    }
  }
  for (var i = CD.flares.length - 1; i >= 0; i--) { var F = CD.flares[i]; F.t += dt; var k = F.t / F.dur; F.s.material.opacity = k < 0.15 ? k / 0.15 : 1 - smooth((k - 0.15) / 0.85); if (k >= 1) { scene.remove(F.s); F.s.material.dispose(); CD.flares.splice(i, 1); } }
  if (M.shake > 0.001 && !cs && !CD.fly) {   // a slow, faint sway (two sine waves per axis), on the drawn camera only, so it never builds up
    CD.ph += dt; var ph = CD.ph; camera.position.x += M.shake * (Math.sin(ph * 2.1) + 0.5 * Math.sin(ph * 5.3 + 1.7)); camera.position.y += M.shake * 0.7 * (Math.sin(ph * 2.7 + 0.6) + 0.5 * Math.sin(ph * 6.1));
  }
});

/* ---- the Bag button: Camera moves ---- */
function camButton() { var b = $('bag-cam'); if (!b) return; var m = cdMode(); b.textContent = 'Camera moves: ' + (m === 'full' ? 'Full' : m === 'gentle' ? 'Gentle' : 'Off'); b.title = m === 'full' ? 'Glides, the arrival flight, wide looks at new places and pans toward goals' : m === 'gentle' ? 'Short glides only: no flight, pans, lens changes or sway' : 'Cuts, as before'; }
var _renderBag48 = renderBag; renderBag = function () { _renderBag48(); camButton(); };
(function () {
  var b = $('bag-cam'); if (!b) return;
  b.addEventListener('click', function () { var m = cdMode(); save.v48.cam = m === 'full' ? 'gentle' : m === 'gentle' ? 'off' : 'full'; CD.url = ''; persist(); camButton(); });
})();

DEBUG_EXTRA.push({   // v4.8 camera director
  fadeSwap: function (mid, after) { fadeSwap(mid, after); },   // (the v3.6 hook kept the unwrapped one)
  cdPlay: function (shots) { playShots(shots, null, null, 'test'); }, camMode: function (m) { if (m !== undefined) { save.v48.cam = m || ''; CD.url = ''; } return cdMode(); }, CD: CD, CAMMOD: CAMMOD, crPath: crPath, ease5: ease5, cdClear: cdClear,
  cdFly: cdFlyStart, cdFlyEnd: cdFlyEnd, cdCrumb: function () { var t = targetPos(); if (t) { cdFlare(t.x, t.z, 3.6); cdCrumbStart(t); } return !!t; }, cdTensionNow: cdTensionNow, cdTension: function (k) { CD.tForce = k == null ? null : k; return CD.tension; },
  cdState: function () { return { mode: cdMode(), fly: !!CD.fly, over: CD.over ? CD.over.kind : null, w: CD.over && CD.over.w, reveal: !!CD.reveal, tension: CD.tension, len: CAMMOD.len, side: CAMMOD.side, pitch: CAMMOD.pitch, fov: 65 + CD.mod.fov, outDur: CAMMOD.outDur, spline: CAMMOD.spline, flares: CD.flares.length, muffle: CD.muffle, busy: CD.busy, zones: Object.keys(save.v48.zones).length, glide: !!(cs && cs.glide), sky: !!(cs && cs.sky), crumbWant: !!CD.crumbWant }; }
});
