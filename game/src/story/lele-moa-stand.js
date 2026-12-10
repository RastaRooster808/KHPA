/* ============================== v4.1 LELE MOA AT KĪLAUEA (the stand) ============================== */
// An open-sided arcade pavilion on the flat west of the volcano arrival, with a two-player cabinet: hold E/F at it to play Lele Moa ·
// Rooster vs Mongoose (lele-moa.js). Progress (checkpoints, best levels, high scores) is saved in save.v41.lm; every 10 levels
// cleared pays 10 KC the first time. A sign by the volcano bus stop points the way.
var LMS = { place: null, screen: null };
(function leleMoaWorld() {
  var P = addPlace('leleMoa', 'volcano', -112, 178, Math.PI / 2); LMS.place = P;   // faces east, toward the bus stop
  CLEARINGS.push({ x: P.x, z: P.z, r: 9 });
  function lam(c, em) { return new THREE.MeshLambertMaterial({ color: c, emissive: em == null ? 0x0c0a08 : em }); }
  var gy = groundY(P.x, P.z), g = new THREE.Group(); g.position.set(P.x, gy, P.z); g.rotation.y = P.face; scene.add(g);
  var post = lam(0x5b4028), roofM = lam(0x7a2b1a, 0x140604);
  var floor = new THREE.Mesh(new THREE.BoxGeometry(7, 0.2, 6), lam(0x3a352f)); floor.position.y = 0.1; g.add(floor);
  [[-3.2, -2.7], [3.2, -2.7], [-3.2, 2.7], [3.2, 2.7]].forEach(function (q) { var p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.2, 6), post); p.position.set(q[0], 1.7, q[1]); g.add(p); });
  var roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 1.6, 4), roofM); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.85); roof.position.y = 4.1; g.add(roof);
  // the cabinet: two sets of buttons, a screen with Rooster and Mongoose on it
  var cab = new THREE.Group(); cab.position.set(0, 0.2, -1.2); g.add(cab);
  var body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 1), lam(0x1b2a4a, 0x060a14)); body.position.y = 1.1; cab.add(body);
  var deck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.7), lam(0x14233a)); deck.position.set(0, 1.15, 0.6); deck.rotation.x = 0.25; cab.add(deck);
  [[-0.6, 0xffd34d], [0.6, 0x7fd8ff]].forEach(function (b) { for (var i = 0; i < 3; i++) { var bt = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), lam(b[1], 0x202010)); bt.position.set(b[0] - 0.15 + i * 0.15, 1.24, 0.62); cab.add(bt); } });
  var marquee = wallSign('Lele Moa · Rooster vs Mongoose', 2.2, 0.36, '#ffd34d', '#7a2b1a'); marquee.position.set(0, 2.42, 0.52); cab.add(marquee);
  try { var c = document.createElement('canvas'); c.width = 256; c.height = 160; var x = c.getContext('2d');
    var gr = x.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, '#1b1b44'); gr.addColorStop(1, '#b0482a'); x.fillStyle = gr; x.fillRect(0, 0, 256, 160); x.fillStyle = '#c8320a'; x.fillRect(0, 138, 256, 22);
    x.fillStyle = '#5b4a3e'; x.fillRect(30, 100, 70, 6); x.fillRect(160, 70, 70, 6); x.fillStyle = '#c8462a'; x.beginPath(); x.ellipse(62, 86, 12, 9, 0, 0, 7); x.fill(); x.fillStyle = '#e0202a'; x.fillRect(68, 66, 8, 5);
    x.fillStyle = '#8a6a44'; x.beginPath(); x.ellipse(196, 58, 13, 8, 0, 0, 7); x.fill(); x.fillStyle = '#3f8a3a'; x.fillRect(178, 44, 34, 5); x.fillStyle = '#ffd34d'; x.font = 'bold 18px sans-serif'; x.textAlign = 'center'; x.fillText('2 PLAYERS', 128, 28);
    var sc = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.06), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), toneMapped: false })); sc.position.set(0, 1.78, 0.51); sc.rotation.x = -0.08; cab.add(sc); LMS.screen = sc; } catch (e) { }
  colliders.push({ x: P.x + Math.sin(P.face) * -1.2, z: P.z + Math.cos(P.face) * -1.2, face: P.face, hw: 1.2, hd: 0.6, r: 1.6, h: 2.4 });
  freezeG(g);
  var st = PLACES.volBus; if (st) signPost(at(st, -8, -4), 'Lele Moa · Rooster vs Mongoose →', 20);
  var sp = at(P, 0, 0.6); addPlace('leleMoaPlay', 'volcano', sp.x - AREAS.volcano.ox, sp.z, P.face + Math.PI);
})();
function lmOpen() {
  if (!window.LeleMoa || blocked() || cs) { if (!window.LeleMoa) toast('Lele Moa did not load. Try reloading the page.'); return; }
  var v = save.v41; v.lmSeen = true; persist();
  window.LeleMoa.open({ progress: v.lm, audio: gameAudio(), touch: !!IS_TOUCH,
    onChange: function () { persist(); },
    onReward: function (kc, why) { save.coins += kc; persist(); refreshHUD(); toast(why + ' · +' + kc + ' KC'); },
    onClose: function () { persist(); refreshHUD(); } });
}
var _v30Consider41l = v30Consider; v30Consider = function (A, consider) {
  _v30Consider41l(A, consider); if (A.id !== 'volcano' || !PLACES.leleMoaPlay) return; var q = PLACES.leleMoaPlay;
  consider('leleMoa', q, q.x, q.z, 3.2, 0.4, 'Hold F to play Lele Moa · Rooster vs Mongoose (1 or 2 players)');
};
var _v30Act41l = v30Act; v30Act = function (t) { if (t.type === 'leleMoa') { lmOpen(); return true; } return _v30Act41l(t); };
ACT_VERB.leleMoa = 'Play';
var _musicTick41l = musicTick; musicTick = function () { _musicTick41l(); if (window.LeleMoa && window.LeleMoa.isOpen() && window.AreaMusic && AreaMusic.ready && AreaMusic.ready()) AreaMusic.duck(0.25); };
var _zoneName41l = zoneName; zoneName = function (x, z) { if (areaAt(x).id === 'volcano' && LMS.place && dist(x, z, LMS.place.x, LMS.place.z) < 14) return 'Kīlauea · Lele Moa'; return _zoneName41l(x, z); };
var _missions41l = missions; missions = function () { var out = _missions41l(), L = save.v41.lm; out.push({ text: 'Lele Moa at Kīlauea: best level ' + Math.max(L.best.coop | 0, L.best.rivals | 0) + ' of ' + ((window.LeleMoa && window.LeleMoa.LEVELS) || 300) + ' · checkpoint ' + Math.max(L.cps.coop | 0, L.cps.rivals | 0), done: Math.max(L.best.coop | 0, L.best.rivals | 0) >= 300 }); return out; };
FRAME_HOOKS.push(function () {   // once: the Rooster spots the cabinet
  var v = save.v41; if (v.lmHint || !started || cs || blocked() || areaAt(px).id !== 'volcano' || !LMS.place || dist(px, pz, LMS.place.x, LMS.place.z) > 60) return;
  v.lmHint = true; persist(); roosterSay({ i: 'Ho, one arcade! Lele Moa: da mongoose stay stealing eggs. Bring one friend, we go all night!', p: 'An arcade! Lele Moa: the mongooses are stealing eggs. Bring a friend and we can play all night!' }, true, true);
});
ZW.treesCleared += treesOutOfBuildings();   // the drum circle's lawn and the pavilion: no trees in them
DEBUG_EXTRA.push({ lmOpen: lmOpen, LMS: LMS });
