/* ============================== v4.1 THE SEA VIEW DRUM CIRCLE (Puna) ============================== */
// Down the coast from Kaimū: a palm-ringed lawn by the sea, as in Solo's video of the Sunday Funday drum circle. Drummers sit on
// folding chairs in a big circle (djembes, conga pairs, tall drums played with mallets, snares on stands), dancers move in the
// middle, blue pop-up canopies and cars at the edge. Every day a few drummers keep a groove going; on Sundays (the game's drum
// day, the same as the Kaimū market's) the whole circle comes out, with dancers. Sit in at the open chair to play call and answer:
// the leader plays a bar, you answer it on your drum (bass in the middle, tone toward the edge, slap on the rim). It fills your
// mana; the first circle each game day pays a little KC (more on Sundays). The drummers and dancers are generic, not real people.
var SVD = { place: null, drummers: [], dancers: [], canopies: [], built: false, seat: null, practice: 6 };
var V41D = (STORY && STORY.v41 && STORY.v41.drums) || { bpm: 100, rounds: 8, patterns: [], kc: { day: 5, sunday: 10 }, mana: 6 };
(function seaViewWorld() {
  var C = addPlace('seaView', 'puna', 204, 214, -Math.PI / 2); SVD.place = C;   // faces inland (the sea is behind the open chair)
  CLEARINGS.push({ x: C.x, z: C.z, r: 30 });
  function lam(c, em) { return new THREE.MeshLambertMaterial({ color: c, emissive: em == null ? 0x0c0a08 : em }); }
  var gy = function (x, z) { return groundY(x, z); }, st = new THREE.Group(); scene.add(st);
  // the lawn: a ring of grass that follows the ground
  try { var lg = new THREE.RingGeometry(0.01, 25, 40, 8); lg.rotateX(-Math.PI / 2); var pa = lg.attributes.position;
    for (var i = 0; i < pa.count; i++) { var x = C.x + pa.getX(i), z = C.z + pa.getZ(i); pa.setY(i, gy(x, z) + 0.06); } pa.needsUpdate = true; lg.computeVertexNormals();
    var lawn = new THREE.Mesh(lg, new THREE.MeshLambertMaterial({ color: 0x5f9a3a, emissive: 0x0a1406 })); lawn.position.set(C.x, 0, C.z); st.add(lawn); } catch (e) { }
  // coconut palms around the lawn (open toward the sea)
  var trunkM = lam(0x8a7458), frondM = lam(0x3f7a2a, 0x081406), nutM = lam(0x5a4a22);
  var trunkG = new THREE.CylinderGeometry(0.22, 0.34, 1, 7), frondG = new THREE.BoxGeometry(0.5, 0.06, 3.4), nutG = new THREE.SphereGeometry(0.22, 7, 5);
  for (var p = 0; p < 18; p++) {
    var a = -2.4 + p / 17 * 4.8, rr = 27 + (p % 3) * 3, px2 = C.x + Math.cos(a + Math.PI) * rr, pz2 = C.z + Math.sin(a + Math.PI) * rr; if (!walkable(px2, pz2)) continue;
    var h = 9 + (p * 7 % 5), lean = ((p % 4) - 1.5) * 0.08, pg = new THREE.Group(); pg.position.set(px2, gy(px2, pz2), pz2); pg.rotation.y = p * 1.3; st.add(pg);
    for (var sgm = 0; sgm < 4; sgm++) { var tr = new THREE.Mesh(trunkG, trunkM); tr.scale.set(1 - sgm * 0.08, h / 4, 1 - sgm * 0.08); tr.position.set(lean * sgm * h / 4 * 1.2, h / 8 + sgm * h / 4, 0); tr.rotation.z = -lean * (1 + sgm * 0.4); pg.add(tr); }
    var top = new THREE.Group(); top.position.set(lean * 4 * h / 4 * 1.1, h, 0); pg.add(top);
    for (var f = 0; f < 7; f++) { var fr = new THREE.Mesh(frondG, frondM); fr.position.set(0, 0, 1.5); var piv = new THREE.Group(); piv.rotation.y = f / 7 * 6.283; piv.rotation.x = 0.35 + (f % 2) * 0.15; piv.add(fr); top.add(piv); }
    for (var n = 0; n < 3; n++) { var nt = new THREE.Mesh(nutG, nutM); nt.position.set(Math.cos(n * 2.1) * 0.3, -0.35, Math.sin(n * 2.1) * 0.3); top.add(nt); }
    colliders.push({ x: px2, z: pz2, face: 0, hw: 0.5, hd: 0.5, r: 0.8, h: h });
  }
  // two blue pop-up canopies and three parked cars on the inland side
  [[-15, -8], [-16, 7]].forEach(function (q) { var cq = at(C, q[1], -q[0]), cg = new THREE.Group(); cg.position.set(cq.x, gy(cq.x, cq.z), cq.z); cg.rotation.y = C.face; st.add(cg);
    [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].forEach(function (l) { var po = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 5), lam(0xb8bcc2)); po.position.set(l[0], 1.2, l[1]); cg.add(po); });
    var rf = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.6, 4), lam(0x1f5fb0, 0x06122a)); rf.rotation.y = Math.PI / 4; rf.position.y = 2.65; cg.add(rf);
    var tb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.7), lam(0xe8e4da)); tb.position.y = 0.75; cg.add(tb); SVD.canopies.push(cg); });
  [[-20, -16, 0xe9e4d6], [-21, -11, 0x3a3f48], [-20, 13, 0xb3262b]].forEach(function (q) { var cq = at(C, q[1], -q[0]), car = new THREE.Group(); car.position.set(cq.x, gy(cq.x, cq.z), cq.z); car.rotation.y = C.face + Math.PI / 2; st.add(car);
    var bd = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 1.8), lam(q[2])); bd.position.y = 0.75; car.add(bd); var cb = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 1.6), lam(0x1d2b3a)); cb.position.set(-0.2, 1.5, 0); car.add(cb);
    [[-1.3, 0.85], [1.3, 0.85], [-1.3, -0.85], [1.3, -0.85]].forEach(function (w) { var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 10), lam(0x1f1f22)); wh.rotation.x = Math.PI / 2; wh.position.set(w[0], 0.36, w[1]); car.add(wh); });
    colliders.push({ x: cq.x, z: cq.z, face: C.face + Math.PI / 2, hw: 2.2, hd: 1, r: 2.6, h: 1.8 }); });
  freezeG(st);
  var sg = signPost(at(C, 6, -26), 'Sea View · Sunday Funday Drum Circle', 22);
  // the circle: chairs, drums and drummers (simple seated figures, light on the frame); seat 0 is the open chair, toward the sea
  var skins = [0x8a5a3a, 0x6b4428, 0xc8946a, 0xa8764a, 0x5a3a22, 0xd8a882], shirts = [0x2f8a3a, 0xc8262a, 0xe8c02a, 0x1f3557, 0xf2efe8, 0x6a3a8a, 0x2f6fae, 0x3a3a40, 0xb5446e];
  var drumKinds = ['djembe', 'conga', 'djembe', 'tall', 'djembe', 'snare', 'conga', 'djembe', 'tall', 'djembe', 'conga', 'djembe', 'snare', 'djembe', 'conga', 'djembe', 'tall'];
  var N = 18, R = 9;
  for (var d = 0; d < N; d++) {
    var an = d / N * 6.283, q2 = { x: C.x + Math.cos(an) * R * -1, z: C.z + Math.sin(an) * R }, dg = new THREE.Group(); dg.position.set(q2.x, gy(q2.x, q2.z), q2.z); dg.rotation.y = Math.atan2(C.x - q2.x, C.z - q2.z); scene.add(dg);
    var chair = new THREE.Group(); dg.add(chair); var cm = lam(d % 3 ? 0x2b2b30 : 0x1f5fb0);
    var seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.5), cm); seat.position.set(0, 0.5, -0.1); chair.add(seat); var back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.05), cm); back.position.set(0, 0.8, -0.36); chair.add(back);
    [[-0.24, 0.12], [0.24, 0.12], [-0.24, -0.32], [0.24, -0.32]].forEach(function (l) { var lgM = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 4), lam(0x9aa4ad)); lgM.position.set(l[0], 0.25, l[1]); chair.add(lgM); });
    var kind = d === 0 ? 'djembe' : drumKinds[d % drumKinds.length], drum = new THREE.Group(); dg.add(drum); var wood = lam([0x6b3d1d, 0x8a5a32, 0x5a2a12][d % 3]), head = lam(0xd8c8a0, 0x1a160e);
    if (kind === 'djembe') { var top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.13, 0.4, 12), wood); top.position.set(0, 0.62, 0.38); drum.add(top); var bot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 0.42, 10), wood); bot.position.set(0, 0.21, 0.38); drum.add(bot); var hd = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14), head); hd.rotation.x = -Math.PI / 2; hd.position.set(0, 0.83, 0.38); drum.add(hd); }
    else if (kind === 'conga') { [-0.2, 0.2].forEach(function (o) { var cg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.8, 12), lam(o < 0 ? 0xc8562a : 0x6b3d1d)); cg2.position.set(o, 0.4, 0.42); drum.add(cg2); var ch = new THREE.Mesh(new THREE.CircleGeometry(0.15, 12), head); ch.rotation.x = -Math.PI / 2; ch.position.set(o, 0.81, 0.42); drum.add(ch); }); }
    else if (kind === 'tall') { var tl = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 1.0, 14), wood); tl.position.set(0, 0.5, 0.45); drum.add(tl); var th = new THREE.Mesh(new THREE.CircleGeometry(0.3, 14), head); th.rotation.x = -Math.PI / 2; th.position.set(0, 1.01, 0.45); drum.add(th); }
    else { var sn = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 14), lam(0x7a1a1a)); sn.position.set(0, 0.78, 0.4); drum.add(sn); [-1, 0, 1].forEach(function (l) { var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.75, 4), lam(0x9aa4ad)); leg.position.set(l * 0.12, 0.36, 0.4 + (l === 0 ? -0.12 : 0.06)); drum.add(leg); }); var sh2 = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14), lam(0xf2efe8)); sh2.rotation.x = -Math.PI / 2; sh2.position.set(0, 0.86, 0.4); drum.add(sh2); }
    var fig = new THREE.Group(); dg.add(fig); var skin = lam(skins[d % skins.length]), shirt = lam(shirts[(d * 5) % shirts.length]), pants = lam([0x2b2b30, 0x3b3227, 0x1f3557][d % 3]);
    var torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.62, 8), shirt); torso.position.set(0, 0.86, -0.14); fig.add(torso);
    var headM = new THREE.Mesh(new THREE.SphereGeometry(0.16, 9, 7), skin); headM.position.set(0, 1.32, -0.12); fig.add(headM);
    if (d % 4 === 1) { var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 9), lam([0x1d1d22, 0x2f6b3a, 0xc8262a][d % 3])); cap.position.set(0, 1.45, -0.12); fig.add(cap); }
    if (d % 5 === 2) { var dread = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.4, 8), lam(0x2a1a10)); dread.position.set(0, 1.22, -0.2); fig.add(dread); }
    [-0.12, 0.12].forEach(function (o) { var th2 = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.45), pants); th2.position.set(o, 0.56, 0.08); fig.add(th2); var sh3 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.45, 0.11), pants); sh3.position.set(o, 0.3, 0.3); fig.add(sh3); });
    var arms = [-1, 1].map(function (sd) { var pv = new THREE.Group(); pv.position.set(sd * 0.25, 1.08, -0.1); fig.add(pv); var am = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.5), skin); am.position.set(0, -0.08, 0.24); pv.add(am); if (kind === 'tall') { var ml = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 4), lam(0x3a2a1a)); ml.rotation.x = Math.PI / 2; ml.position.set(0, -0.08, 0.55); pv.add(ml); var mh = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), lam(0x1d1d22)); mh.position.set(0, -0.08, 0.76); pv.add(mh); } return pv; });
    var D = { g: dg, fig: fig, arms: arms, kind: kind, ph: d * 0.37, i: d, x: q2.x, z: q2.z };
    if (d === 0) { fig.visible = false; SVD.seat = D; addPlace('seaViewSeat', 'puna', q2.x - AREAS.puna.ox, q2.z, dg.rotation.y); var sq = at({ x: q2.x, z: q2.z, face: dg.rotation.y }, 0, -0.9); PLACES.seaViewSeat.stand = sq; }
    else colliders.push({ x: q2.x, z: q2.z, face: dg.rotation.y, hw: 0.4, hd: 0.5, r: 0.8, h: 1.4 });
    SVD.drummers.push(D);
  }
  SVD.built = true;
})();
// the dancers (rigs, built one per frame) in the middle of the circle
for (var dz = 0; dz < 5; dz++) (function (i) { queueRig(function () { var f = makeFolk({ shirt: ['#b5446e', '#2f8a3a', '#e8c02a', '#2f6fae', '#c8262a'][i], pants: '#2b2b30', hair: '#1d1410', longHair: i % 2 === 0, head: i === 3 ? 'tam' : 'none' }); f.i = i; f.ph = i * 1.3; SVD.dancers.push(f); }); })(dz);
function svdSunday() { return drumDay(); }
function svdOn(D) { return D.i === 0 ? false : svdSunday() || D.i % 3 === 0; }   // a practice group every day, the whole circle on Sundays
function svdTick(dt) {
  if (!SVD.built) return; var A = areaAt(px).id, C = SVD.place, near = A === 'puna' && dist(px, pz, C.x, C.z) < 140; var sun = svdSunday(); SVD.tt = (SVD.tt || 0) + dt; var tt = SVD.tt, beat = DRUM.on ? DRUM.beatPh : tt * (V41D.bpm || 100) / 60;
  SVD.drummers.forEach(function (D) { var on = svdOn(D); D.fig.visible = D.i !== 0 && on; if (!near || !on) return; var k = Math.sin((beat * 2 + D.ph) * Math.PI); D.arms[0].rotation.x = -0.5 + k * 0.45; D.arms[1].rotation.x = -0.5 - k * 0.45; D.fig.position.y = Math.abs(k) * 0.02; });
  SVD.canopies.forEach(function (c) { c.visible = sun; });
  SVD.dancers.forEach(function (f, i) {
    if (!f.placed) { f.placed = true; var a = i / 5 * 6.283, q = { x: C.x + Math.cos(a) * (2.5 + i % 2 * 1.5), z: C.z + Math.sin(a) * (2.5 + i % 2 * 1.5) }; f.g.position.set(q.x, groundY(q.x, q.z), q.z); f.home = q; }
    f.g.visible = sun && near; if (!f.g.visible) return; var e = DRUM.on ? 0.5 + DRUM.energy : 0.8;
    if (f.rig) f.rig.update(dt, { speed: 0, hula: true, clock: tt * (0.9 + e * 0.4) + f.ph }); else f.pv.rotation.z = Math.sin(tt * 3 + f.ph) * 0.12 * e;
    var a2 = tt * 0.25 * e + f.ph; f.g.position.x = C.x + Math.cos(a2) * (2.5 + i % 2 * 1.5); f.g.position.z = C.z + Math.sin(a2) * (2.5 + i % 2 * 1.5); f.g.position.y = groundY(f.g.position.x, f.g.position.z) + Math.abs(Math.sin(tt * 4 * e + f.ph)) * 0.08; f.g.rotation.y = a2 + Math.PI / 2 + Math.sin(tt * 2 + f.ph) * 0.6;
  });
}
FRAME_HOOKS.push(svdTick);

/* ---- the drum: call and answer ---- */
var DRUM = { on: false, ctx: null, t0: 0, phase: 'count', rounds: [], score: 0, max: 0, timer: 0, energy: 0.3, beatPh: 0, results: [] };
var DRUM_SLOT = 60 / (V41D.bpm || 100) / 2;   // an eighth note
function drumAudio() { var A = gameAudio(); return A || null; }
function drumSound(kind, t0, vol) {
  var A = DRUM.ctx; if (!A || A.state !== 'running') return; vol = vol == null ? 1 : vol; var t = A.currentTime + Math.max(0, t0 - drumNow()); try {
    var o = A.createOscillator(), g = A.createGain(); o.connect(g); g.connect(A.destination);
    if (kind === 'B') { o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.3); g.gain.setValueAtTime(0.55 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38); o.start(t); o.stop(t + 0.4); }
    else if (kind === 'T') { o.type = 'triangle'; o.frequency.setValueAtTime(340, t); o.frequency.exponentialRampToValueAtTime(300, t + 0.15); g.gain.setValueAtTime(0.35 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.start(t); o.stop(t + 0.22); }
    else if (kind === 'S') { o.type = 'square'; o.frequency.setValueAtTime(720, t); g.gain.setValueAtTime(0.12 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); o.start(t); o.stop(t + 0.06); }
    else if (kind === 'dun') { o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.35); g.gain.setValueAtTime(0.4 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.start(t); o.stop(t + 0.42); }
    else if (kind === 'bell') { o.type = 'square'; o.frequency.setValueAtTime(1320, t); g.gain.setValueAtTime(0.05 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); o.start(t); o.stop(t + 0.1); }
    if (kind === 'S' || kind === 'T' || kind === 'shk') {   // a short noise burst: the skin's snap, or the shaker
      var len = kind === 'shk' ? 0.04 : kind === 'S' ? 0.07 : 0.03, buf = A.createBuffer(1, Math.ceil(A.sampleRate * len), A.sampleRate), ch = buf.getChannelData(0); for (var i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
      var src = A.createBufferSource(), f = A.createBiquadFilter(), g2 = A.createGain(); src.buffer = buf; f.type = 'highpass'; f.frequency.value = kind === 'T' ? 900 : 2400; g2.gain.value = (kind === 'shk' ? 0.05 : kind === 'S' ? 0.3 : 0.12) * vol; src.connect(f); f.connect(g2); g2.connect(A.destination); src.start(t);
      if (kind === 'shk') { o.disconnect(); }
    }
  } catch (e) { }
}
function drumPattern(round) {   // round 0..7: easier first, then the circle gets busier
  var P = V41D.patterns || [], tier = Math.min(P.length - 1, Math.floor(round * P.length / (V41D.rounds || 8))), pool = P[tier] || [['B', null, 'B', null, 'B', null, 'B', null]];
  return pool[Math.floor(Math.random() * pool.length)].slice(0, 8);
}
function drumOpen() {
  if (blocked() || cs) return; var A = drumAudio(); DRUM.ctx = A;
  var S = PLACES.seaViewSeat; if (S && S.stand) { hOff = 0; vy = 0; px = S.stand.x; pz = S.stand.z; heading = S.face; placePlayer(); }
  DRUM.on = true; DRUM.score = 0; DRUM.max = 0; DRUM.results = []; DRUM.energy = 0.3; DRUM.rounds = []; DRUM.extra = 0;
  $('dr-h').textContent = 'Sit in with the drum circle'; $('dr-sub').textContent = (svdSunday() ? 'Sunday Funday: the whole circle is out. ' : 'The evening groove. ') + 'Listen to the leader’s bar, then answer it on your drum: Bass in the middle, Tone toward the edge, Slap on the rim (keys J, K, L).';
  $('dr-end').hidden = true; $('dr-play').hidden = false; $('dr-again').hidden = true; openOverlay('drumgame');
  drumLane(); DRUM.audioClock = !!(A && A.state === 'running'); DRUM.t0 = drumNow() + 0.3; DRUM.phase = 'play'; DRUM.nextSched = DRUM.t0;
  clearInterval(DRUM.timer); DRUM.timer = setInterval(drumScheduler, 25); cancelAnimationFrame(DRUM.raf); DRUM.raf = requestAnimationFrame(drumFrame);
  setTimeout(function () { var b = document.querySelector('#dr-pads button'); if (b) b.focus(); }, 30);
}
function drumNow() { return DRUM.audioClock && DRUM.ctx ? DRUM.ctx.currentTime : performance.now() / 1000; }   // the audio clock when sound is running (tight timing), else the page clock
// the timeline: 1 bar of count-in, then rounds of 2 bars (the call, then your answer)
function drumWhere(t) { var s = Math.floor((t - DRUM.t0) / DRUM_SLOT), bar = Math.floor(s / 8); if (s < 0) return { s: s, bar: -1 }; if (bar < 1) return { s: s, bar: 0, kind: 'count', slot: s }; var r = Math.floor((bar - 1) / 2); return { s: s, bar: bar, round: r, kind: (bar - 1) % 2 ? 'answer' : 'call', slot: s % 8 }; }
function drumScheduler() {
  if (!DRUM.on) return; var now = drumNow(), ahead = now + 0.12, rounds = V41D.rounds || 8;
  while (DRUM.nextSched < ahead) {
    var t = DRUM.nextSched, w = drumWhere(t + 0.001); if (w.round >= rounds) { DRUM.nextSched = 1e9; break; }
    if (w.kind === 'call' && w.slot === 0) { var pat = drumPattern(w.round), t0 = t; DRUM.rounds[w.round] = { start: t0, pat: pat, scored: false, notes: pat.map(function (k, i) { return k ? { k: k, t: t0 + (8 + i) * DRUM_SLOT, slot: i, hit: false } : null; }).filter(Boolean) }; }
    // the groove under everything: the low drum on 1 and 3, the bell, a shaker on every eighth
    if (w.slot === 0 || w.slot === 4 || (w.slot === 7 && w.bar % 2)) drumSound('dun', t, 0.9); if (w.slot === 0 || w.slot === 3 || w.slot === 6) drumSound('bell', t, 1); drumSound('shk', t, w.slot % 2 ? 0.6 : 1);
    var R = DRUM.rounds[w.round]; if (w.kind === 'call' && R && R.pat[w.slot]) drumSound(R.pat[w.slot], t, 1);   // the leader plays the call
    if (w.kind === 'count' && w.slot % 2 === 0) drumSound('S', t, 0.6);   // 1, 2, 3, 4
    DRUM.nextSched += DRUM_SLOT;
  }
}
function drumHit(k) {
  if (!DRUM.on || DRUM.phase === 'end') return; var t = drumNow(); drumSound(k, t, 1); var pad = document.querySelector('#dr-pads [data-k="' + k + '"]'); if (pad) { pad.classList.add('hit'); setTimeout(function () { pad.classList.remove('hit'); }, 110); }
  var best = null, bd = 0.2, tt = t - 0.03;   // 30 ms for the screen and the speakers
  DRUM.rounds.forEach(function (R) { if (!R || R.scored) return; R.notes.forEach(function (n) { if (n.hit) return; var dd = Math.abs(n.t - tt); if (dd < bd) { bd = dd; best = n; } }); });
  if (!best) { DRUM.extra = (DRUM.extra || 0) + 1; return; }
  best.hit = true; var pts = best.k === k ? (bd <= 0.07 ? 100 : bd <= 0.13 ? 70 : 40) : 15; best.pts = pts; best.got = k;
  $('dr-fb').textContent = best.k !== k ? 'Right time, wrong stroke: that one was ' + { B: 'Bass', T: 'Tone', S: 'Slap' }[best.k] : pts === 100 ? 'Right on!' : pts === 70 ? 'Good' : 'A little off';
}
function drumScore(R) { var m = R.notes.length * 100, s2 = R.notes.reduce(function (a, n) { return a + (n.pts || 0); }, 0); R.scored = true; DRUM.score += s2; DRUM.max += m; DRUM.results.push(Math.round(s2 / Math.max(1, m) * 100)); DRUM.energy = clamp(DRUM.score / Math.max(1, DRUM.max), 0, 1); }
function drumFrame() {
  if (!DRUM.on) return; DRUM.raf = requestAnimationFrame(drumFrame);
  var t = drumNow(), w = drumWhere(t), rounds = V41D.rounds || 8; DRUM.beatPh = Math.max(0, (t - DRUM.t0) / (DRUM_SLOT * 2));
  DRUM.rounds.forEach(function (R) { if (R && !R.scored && t > R.start + 16 * DRUM_SLOT + 0.25) drumScore(R); });
  if (t > DRUM.t0 + (1 + 2 * rounds) * 8 * DRUM_SLOT + 0.3) { DRUM.rounds.forEach(function (R) { if (R && !R.scored) drumScore(R); }); drumEnd(); return; }
  var status = w.kind === 'count' || w.bar < 0 ? 'Count in: 1, 2, 3, 4' : w.kind === 'call' ? 'Round ' + (w.round + 1) + ' of ' + rounds + ' · listen to the leader' : 'Round ' + (w.round + 1) + ' of ' + rounds + ' · your answer!';
  if ($('dr-status').textContent !== status) { $('dr-status').textContent = status; if (w.kind === 'call') $('dr-fb').textContent = ''; }
  var R = DRUM.rounds[w.round], pat = (R && R.pat) || [], cells = document.querySelectorAll('#dr-lane .dr-cell');
  cells.forEach(function (c, i) { var k = w.kind === 'count' || w.bar < 0 ? '' : pat[i] || ''; c.textContent = w.kind === 'count' || w.bar < 0 ? '' : k || '·';
    var cl = 'dr-cell' + (k ? ' k' + k : '') + (w.kind === 'answer' ? ' ans' : '') + (w.slot === i && w.kind !== 'count' ? ' now' : '');
    if (w.kind === 'answer' && R) { var n = R.notes.filter(function (q) { return q.slot === i; })[0]; if (n && n.hit) cl += n.pts >= 70 ? ' good' : ' meh'; }
    if (c.className !== cl) c.className = cl; });
  $('dr-acc').textContent = DRUM.max ? 'In time: ' + Math.round(DRUM.score / DRUM.max * 100) + '%' : '';
}
function drumLane() { var L = $('dr-lane'); if (!L || L.childElementCount) return; for (var i = 0; i < 8; i++) { var c = document.createElement('span'); c.className = 'dr-cell'; L.appendChild(c); } }
function drumEnd() {
  DRUM.phase = 'end'; clearInterval(DRUM.timer); cancelAnimationFrame(DRUM.raf); var acc = DRUM.max ? DRUM.score / DRUM.max : 0, v = save.v41.drum, today = save.day | 0, sun = svdSunday();
  var gain = Math.min(Math.round(acc * (V41D.mana || 6)), Math.max(0, MANA.max - save.mana)); save.mana = Math.min(MANA.max, save.mana + Math.max(0, gain));
  var kc = 0; if (v.day !== today && acc >= 0.3) { kc = ((V41D.kc || {})[sun ? 'sunday' : 'day'] || 5) + Math.round(acc * 10); v.day = today; save.coins += kc; }
  v.plays = (v.plays | 0) + 1; v.best = Math.max(v.best | 0, Math.round(acc * 100)); if (sun) v.sundays = (v.sundays | 0) + 1; persist(); refreshHUD();
  $('dr-play').hidden = true; $('dr-end').hidden = false; $('dr-again').hidden = false; $('dr-h').textContent = acc >= 0.85 ? 'The circle is cooking!' : acc >= 0.6 ? 'Nice groove' : 'Keep drumming';
  $('dr-result').textContent = 'In time ' + Math.round(acc * 100) + '% over ' + DRUM.results.length + ' rounds (' + DRUM.results.join(' · ') + '). ' + (gain > 0 ? 'Mana +' + gain + '. ' : 'Your mana is full. ') + (kc ? '+' + kc + ' KC (the first circle today' + (sun ? ', Sunday Funday' : '') + ').' : 'The KC comes once a game day.');
  setTimeout(function () { $('dr-again').focus(); }, 30);
  if (acc >= 0.85 && !v.cheer) { v.cheer = true; persist(); setTimeout(function () { roosterSay({ i: 'Ho, you get da groove! Da whole circle feel um.', p: 'You found the groove! The whole circle feels it.' }, true, true); }, 600); }
}
function drumClose() { DRUM.on = false; DRUM.phase = 'end'; clearInterval(DRUM.timer); cancelAnimationFrame(DRUM.raf); closeOverlay('drumgame'); }
(function drumWire() {
  var pads = $('dr-pads'); if (pads) pads.querySelectorAll('button').forEach(function (b) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); drumHit(b.getAttribute('data-k')); }); b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); drumHit(b.getAttribute('data-k')); } }); });
  var head = $('dr-head'); if (head) head.addEventListener('pointerdown', function (e) { e.preventDefault(); var r = head.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) / (r.width / 2); drumHit(d < 0.45 ? 'B' : d < 0.82 ? 'T' : 'S'); });
  var c = $('dr-close'); if (c) c.addEventListener('click', drumClose); var a = $('dr-again'); if (a) a.addEventListener('click', function () { closeOverlay('drumgame'); DRUM.on = false; drumOpen(); });
  document.addEventListener('keydown', function (e) { if (!openSet.drumgame) return; var k = { KeyJ: 'B', KeyK: 'T', KeyL: 'S', KeyF: 'B', KeyG: 'T', KeyH: 'S' }[e.code]; if (k && !e.repeat) { e.preventDefault(); drumHit(k); } else if (e.key === 'Escape') { e.preventDefault(); drumClose(); } });
})();
var _musicTick41 = musicTick; musicTick = function () {   // the circle's drums carry across the lawn; your own drumming plays over a quiet island
  _musicTick41(); if (!window.AreaMusic || !gAudio || gAudio.state !== 'running' || !AreaMusic.ready()) return;
  if (DRUM.on) { AreaMusic.duck(0); return; }
  var on = save.music !== false, C = SVD.place, A = areaAt(px).id; if (!on || !C || A !== 'puna') return;
  var d = dist(px, pz, C.x, C.z), k = clamp(1.15 - d / 70, 0, 1) * (svdSunday() ? 1 : 0.55), mk = musicWant() === 'market' && drumDay() && MK.place ? clamp(1.15 - dist(px, pz, MK.place.x, MK.place.z) / 60, 0, 1) : 0;
  if (k > mk) AreaMusic.layer('drums', k);
};
function svdConsider(A, consider) {
  if (A.id !== 'puna' || !SVD.seat) return; var S = PLACES.seaViewSeat, q = S.stand || S;
  consider('drumSeat', S, q.x, q.z, 3, 0.4, svdSunday() ? 'Hold F to sit in with the Sunday Funday drum circle' : 'Hold F to sit in with the drum circle');
}
var _v30Consider41 = v30Consider; v30Consider = function (A, consider) { _v30Consider41(A, consider); svdConsider(A, consider); };
var _v30Act41 = v30Act; v30Act = function (t) { if (t.type === 'drumSeat') { drumOpen(); return true; } return _v30Act41(t); };
ACT_VERB.drumSeat = 'Drum';
var _zoneName41 = zoneName; zoneName = function (x, z) { if (areaAt(x).id === 'puna' && SVD.place && dist(x, z, SVD.place.x, SVD.place.z) < 32) return 'Puna · Sea View · drum circle'; return _zoneName41(x, z); };
var _missions41 = missions; missions = function () { var out = _missions41(); out.push({ text: 'Sea View drum circle: sit in any day (the whole circle on Sundays) · best ' + ((save.v41.drum.best) | 0) + '% in time', done: (save.v41.drum.plays | 0) > 0 }); return out; };
var _blocked41 = blocked; blocked = function () { return _blocked41() || !!(window.LeleMoa && window.LeleMoa.isOpen()); };
FRAME_HOOKS.push(function (dt) {   // on Sundays, once: the Rooster hears the drums
  if (!started || cs || blocked() || !svdSunday() || areaAt(px).id !== 'puna') return; var v = save.v41.drum; if (v.heard === (save.day | 0)) return;
  v.heard = save.day | 0; persist(); roosterSay({ i: 'Eh, hear dat? Sunday Funday at Sea View! Da drum circle stay going, down da coast from Kaimū.', p: 'Hear that? Sunday Funday at Sea View! The drum circle is going, down the coast from Kaimū.' }, true, true);
});
DEBUG_EXTRA.push({ drumRounds: function (n) { V41D.rounds = n; }, SVD: SVD, DRUM: DRUM, drumOpen: drumOpen, drumHit: drumHit, drumClose: drumClose, drumWhere: drumWhere, drumNow: drumNow, svdSunday: svdSunday });
