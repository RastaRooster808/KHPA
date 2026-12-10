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

