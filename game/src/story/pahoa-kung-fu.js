/* ============================== v4.4 RAS RANDY'S AFRICAN KUNG FU (Pāhoa, on Puna St) ============================== */
// A roda hall on the west side of Puna St, the Pāhoa end of town: an open front onto the street, a roda ring on the floor, a
// berimbau rack, a mural of chains breaking on the back wall, and an arcade cabinet. Ras Randy (who okayed his name and likeness)
// stands at the door in a red, gold and green tam. Hold F at the cabinet to play Ras Randy's Capoeira (african-kung-fu.js);
// talk to Ras Randy the first time for the field note on capoeira; after that (v5.4) talking to him opens the roda with him: he calls
// a kick, you answer, you counter, he answers back, on the berimbau (AfricanKungFu.open({ mode: 'roda' })). Progress is saved in save.v44.akf: each stage's first clear
// pays 10 KC, and the first time Babylon falls pays 40 KC (20 for each later round).
var AKF = { place: null, randy: null, tt: 0 };
(function pahoaHall() {
  var P = addPlace('akfHall', 'puna', -134, 32, Math.PI / 2); AKF.place = P;   // faces east, onto Puna St
  CLEARINGS.push({ x: P.x, z: P.z, r: 12 });
  function lam(c, em) { return new THREE.MeshLambertMaterial({ color: c, emissive: em == null ? 0x0c0a08 : em }); }
  var gy = Math.min(groundY(P.x, P.z), groundY(at(P, -6, -5).x, at(P, -6, -5).z), groundY(at(P, 6, -5).x, at(P, 6, -5).z), groundY(at(P, -6, 5).x, at(P, -6, 5).z), groundY(at(P, 6, 5).x, at(P, 6, 5).z));
  var g = new THREE.Group(); g.position.set(P.x, gy, P.z); g.rotation.y = P.face; scene.add(g);
  var wallM = lam(0xf1e2c0), trimM = lam(0x2f6b3a), postM = lam(0x5b4028), floorM = lam(0x8a6a45);
  var slab = new THREE.Mesh(new THREE.BoxGeometry(13, 3, 10), lam(0x6a6258)); slab.position.y = -1.3; g.add(slab);   // the plinth, down into the slope
  var floor = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.2, 9.4), floorM); floor.position.y = 0.3; g.add(floor);
  var ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.08, 6, 40), lam(0xd4af37, 0x201804)); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.42, 0.6); g.add(ring);   // the roda
  var back = new THREE.Mesh(new THREE.BoxGeometry(12.4, 4.6, 0.4), wallM); back.position.set(0, 2.6, -4.5); g.add(back);
  [-6, 6].forEach(function (x) { var s = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.6, 9.4), wallM); s.position.set(x, 2.6, 0); g.add(s); });
  [-5.8, -1.9, 1.9, 5.8].forEach(function (x) { var p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.6, 0.35), postM); p.position.set(x, 2.6, 4.6); g.add(p); });
  var roof = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.35, 11), lam(0x3a2a20)); roof.position.set(0, 5.05, 0.2); roof.rotation.x = -0.05; g.add(roof);
  [0xc8322a, 0xd4af37, 0x2f8a4a].forEach(function (c, i) { var f = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.28, 0.12), lam(c, 0x100a04)); f.position.set(0, 4.75 - i * 0.28, 5.72); g.add(f); });   // a red, gold and green fascia
  var sign = wallSign("Ras Randy's Capoeira", 7.2, 0.9, '#ffd34d', '#14233a'); sign.position.set(0, 5.75, 5.5); g.add(sign);
  try {   // the mural on the back wall: chains breaking, a player in the ginga, the roda
    var c = document.createElement('canvas'); c.width = 512; c.height = 192; var x = c.getContext('2d');
    var gr = x.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#c8322a'); gr.addColorStop(0.5, '#d4af37'); gr.addColorStop(1, '#2f8a4a'); x.fillStyle = gr; x.fillRect(0, 0, 512, 192);
    x.strokeStyle = '#3a3a3a'; x.lineWidth = 6; for (var i = 0; i < 6; i++) { x.beginPath(); x.ellipse(40 + i * 26, 96 + (i % 2 ? 0 : 4), i % 2 ? 6 : 12, 10, 0, 0, 7); x.stroke(); }
    for (i = 0; i < 6; i++) { x.beginPath(); x.ellipse(330 + i * 26 + (i > 2 ? 20 : 0), 96 + (i % 2 ? 0 : 4), i % 2 ? 6 : 12, 10, i > 2 ? 0.5 : -0.5, 0, 7); x.stroke(); }
    x.strokeStyle = '#14233a'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(256, 60); x.lineTo(256, 112); x.moveTo(256, 112); x.lineTo(226, 160); x.moveTo(256, 112); x.lineTo(300, 140); x.lineTo(318, 160); x.moveTo(256, 74); x.lineTo(214, 46); x.moveTo(256, 74); x.lineTo(296, 96); x.stroke();
    x.fillStyle = '#14233a'; x.beginPath(); x.arc(256, 44, 13, 0, 7); x.fill(); x.font = 'bold 26px Georgia, serif'; x.textAlign = 'center'; x.fillText('Axé', 256, 186);
    var mural = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), toneMapped: false })); mural.position.set(0, 2.7, -4.28); g.add(mural);
  } catch (e) { }
  // the berimbau rack by the left wall: three bows, each with its gourd
  for (var b = 0; b < 3; b++) { var bow = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.6, 5), postM); bow.position.set(-5.3, 1.7, -1.6 + b * 0.9); bow.rotation.z = 0.08; g.add(bow);
    var gourd = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), lam(0xc89a4a)); gourd.position.set(-5.15, 0.9, -1.6 + b * 0.9); g.add(gourd); }
  // the cabinet, at the back right
  var cab = new THREE.Group(); cab.position.set(3.4, 0.4, -3.2); g.add(cab);
  var body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 1), lam(0x14233a, 0x060a14)); body.position.y = 1.1; cab.add(body);
  var deck = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.7), lam(0x2a1d12)); deck.position.set(0, 1.15, 0.6); deck.rotation.x = 0.25; cab.add(deck);
  [0x2f8a4a, 0xc8322a].forEach(function (cl, i) { var bt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10), lam(cl, 0x101010)); bt.position.set(0.2 + i * 0.26, 1.24, 0.62); cab.add(bt); });
  var marquee = wallSign('Capoeira', 1.6, 0.32, '#ffd34d', '#c8322a'); marquee.position.set(0, 2.42, 0.52); cab.add(marquee);
  try { var c2 = document.createElement('canvas'); c2.width = 256; c2.height = 160; var y = c2.getContext('2d'); var g2 = y.createLinearGradient(0, 0, 0, 160); g2.addColorStop(0, '#2a1d3a'); g2.addColorStop(1, '#c8643a'); y.fillStyle = g2; y.fillRect(0, 0, 256, 160); y.fillStyle = '#5d5a63'; y.fillRect(0, 128, 256, 32);
    y.strokeStyle = '#f4f1e8'; y.lineWidth = 6; y.lineCap = 'round'; y.beginPath(); y.moveTo(80, 128); y.lineTo(92, 100); y.lineTo(140, 84); y.moveTo(92, 100); y.lineTo(88, 72); y.stroke(); y.fillStyle = '#c8322a'; y.beginPath(); y.arc(86, 58, 9, 0, 7); y.fill();
    y.strokeStyle = '#8a909a'; y.beginPath(); y.moveTo(190, 128); y.lineTo(196, 96); y.lineTo(200, 128); y.moveTo(196, 96); y.lineTo(196, 66); y.stroke(); y.fillStyle = '#ffd34d'; y.font = 'bold 18px sans-serif'; y.textAlign = 'center'; y.fillText('FREE THEM ALL', 128, 26);
    var sc = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.82), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c2), toneMapped: false })); sc.position.set(0, 1.78, 0.51); sc.rotation.x = -0.08; cab.add(sc); } catch (e) { }
  // walls and the cabinet block the way; the open front faces the street
  var wpt = function (r, f) { return at(P, r, f); }, bk = wpt(0, -4.5), lw = wpt(-6, 0), rw = wpt(6, 0), cb = wpt(3.4, -3.2);
  colliders.push({ x: bk.x, z: bk.z, face: P.face, hw: 6.4, hd: 0.3, r: 6.5, h: 5 });
  colliders.push({ x: lw.x, z: lw.z, face: P.face, hw: 0.3, hd: 4.8, r: 4.9, h: 5 });
  colliders.push({ x: rw.x, z: rw.z, face: P.face, hw: 0.3, hd: 4.8, r: 4.9, h: 5 });
  colliders.push({ x: cb.x, z: cb.z, face: P.face, hw: 0.9, hd: 0.6, r: 1.2, h: 2.4 });
  freezeG(g);
  signPost(at(P, -4.5, 8.5), 'Pāhoa · Capoeira', 16);
  var sp = at(P, 3.4, -1.9); addPlace('akfPlay', 'puna', sp.x - AREAS.puna.ox, sp.z, P.face + Math.PI);
  var dp = at(P, -3.6, 5.6); addPlace('akfRandy', 'puna', dp.x - AREAS.puna.ox, dp.z, P.face);
  queueRig(function () {   // Ras Randy at the door: dreadlocks under a tam, a gold shirt, white capoeira trousers
    var f = makeFolk({ shirt: '#d4af37', pants: '#f4f1e8', hair: '#2b1d12', longHair: true, head: 'tam' }), q = PLACES.akfRandy;
    f.g.position.set(q.x, groundY(q.x, q.z) + 0.05, q.z); f.g.rotation.y = P.face; AKF.randy = f;
    colliders.push({ x: q.x, z: q.z, face: 0, hw: 0.4, hd: 0.4, r: 0.6, h: 2 });
  });
})();
FRAME_HOOKS.push(function (dt) {   // Ras Randy keeps the ginga going when you're nearby
  var f = AKF.randy; if (!f || !started || areaAt(px).id !== 'puna') return; var near = dist(px, pz, f.g.position.x, f.g.position.z) < 60; f.g.visible = dist(px, pz, f.g.position.x, f.g.position.z) < 400;
  if (!near) return; AKF.tt += dt; if (f.rig) f.rig.update(dt, { speed: 0, hula: true, clock: AKF.tt * 0.83 }); else f.pv.rotation.z = Math.sin(AKF.tt * 5.2) * 0.1;
});
function akfOpen(mode, players) {   // v5.8 players: 2 for Ras Randy and Eugene (crew missions)
  if (!window.AfricanKungFu || blocked() || cs) { if (!window.AfricanKungFu) toast('Ras Randy\'s Capoeira did not load. Try reloading the page.'); return; }
  var v = save.v44; v.akfSeen = true; persist();
  window.AfricanKungFu.open({ progress: v.akf, audio: gameAudio(), touch: !!IS_TOUCH, mode: mode === 'roda' ? 'roda' : undefined, voices: !!save.voices, players: players === 2 ? 2 : undefined,
    onChange: function () { persist(); },
    onReward: function (kc, why) { save.coins += kc; persist(); refreshHUD(); toast(why + ' · +' + kc + ' KC'); },
    onClose: function () { persist(); refreshHUD(); } });
}
function akfTalk() {
  var v = save.v44; if (!v.met) { v.met = true; persist(); if (NOTES.capoeira) { openNote('capoeira'); return; } }
  akfOpen('roda');   // v5.4: after the first meeting, Ras Randy plays with you in the roda: he calls, you answer
}
var _v30Consider44 = v30Consider; v30Consider = function (A, consider) {
  _v30Consider44(A, consider); if (A.id !== 'puna' || !PLACES.akfPlay) return; var q = PLACES.akfPlay, r = PLACES.akfRandy;
  consider('akfPlay', q, q.x, q.z, 2.8, 0.4, "Hold F to play Ras Randy's Capoeira");
  if (AKF.randy) consider('akfRandy', r, r.x, r.z, 2.6, 0.3, save.v44.met ? 'Play in the roda with Ras Randy' : 'Meet Ras Randy (and read about capoeira)');
};
var _v30Act44 = v30Act; v30Act = function (t) { if (t.type === 'akfPlay') { akfOpen(); return true; } if (t.type === 'akfRandy') { akfTalk(); return true; } return _v30Act44(t); };
ACT_VERB.akfPlay = 'Play'; ACT_VERB.akfRandy = 'Talk';
var _musicTick44 = musicTick; musicTick = function () { _musicTick44(); if (window.AfricanKungFu && window.AfricanKungFu.isOpen() && window.AreaMusic && AreaMusic.ready && AreaMusic.ready()) AreaMusic.duck(0.25); };
var _zoneName44 = zoneName; zoneName = function (x, z) { if (areaAt(x).id === 'puna' && AKF.place && dist(x, z, AKF.place.x, AKF.place.z) < 16) return 'Pāhoa · Capoeira'; return _zoneName44(x, z); };
var _missions44 = missions; missions = function () { var out = _missions44(), A = save.v44.akf, N = (window.AfricanKungFu && window.AfricanKungFu.STAGES.length) || 6; out.push({ text: "Ras Randy's Capoeira (Pāhoa, Puna St): " + (A.wins ? 'Babylon fell ' + A.wins + '×' : 'best ' + Math.min(N, A.best | 0) + ' of ' + N + ' stages') + (A.freed ? ' · ' + A.freed + ' freed' : ''), done: (A.wins | 0) > 0 }); return out; };
FRAME_HOOKS.push(function () {   // once: the Rooster spots the hall
  var v = save.v44; if (v.akfHint || !started || cs || blocked() || areaAt(px).id !== 'puna' || !AKF.place || dist(px, pz, AKF.place.x, AKF.place.z) > 45) return;
  v.akfHint = true; persist(); roosterSay({ i: 'Eh, Ras Randy\'s Capoeira! Ginga against Babylon, an\' everybody you beat go free. Go try!', p: "Look, Ras Randy's Capoeira! Ginga against Babylon, and everyone you beat goes free. Go try it!" }, true, true);
});
ZW.treesCleared += treesOutOfBuildings();
DEBUG_EXTRA.push({ akfOpen: akfOpen, akfTalk: akfTalk, AKF: AKF });
