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
