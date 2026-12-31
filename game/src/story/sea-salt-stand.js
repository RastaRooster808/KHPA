/* ============================== v6.1 HALE PAʻAKAI: SEA SALT AT KA LAE ============================== */
// East of the point at Ka Lae, Tūtū Kehau's salt house: a small high tunnel (a clear plastic greenhouse) with black drying trays on
// tables inside and seawater jugs by the door. Hold F at the door to make a batch of sea salt with her (sea-salt.js): clean water at
// high tide, staged filters, covered trays, decant off the chalky minerals, harvest before the bittern, dry, sieve, the grown-up
// steps before selling, and the market. Progress is saved in save.v61.salt (a batch in progress is kept, so weeks of sun survive).
// Tūtū Kehau is made up for the game (not a real person).
var SALT = { place: null };
(function seaSaltWorld() {
  var P = addPlace('kalSalt', 'kalae', 46, -116, 0); SALT.place = P;   // the open end faces inland (+z), the sea is behind it
  CLEARINGS.push({ x: P.x, z: P.z, r: 9 });
  var gy = groundY(P.x, P.z), g = new THREE.Group(); g.position.set(P.x, gy, P.z); g.rotation.y = P.face; scene.add(g);
  // the hoops and the clear cover: half a cylinder lying along z
  var cover = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 9, 18, 1, true, Math.PI / 2, Math.PI),
    new THREE.MeshLambertMaterial({ color: 0xe4f4fb, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
  cover.rotation.x = Math.PI / 2; cover.position.y = 0.1; g.add(cover);
  var hoopM = mat(0xb8bfc4);
  for (var k = 0; k < 4; k++) { var hp = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.05, 5, 18, Math.PI), hoopM); hp.position.set(0, 0.1, -4.5 + k * 3); g.add(hp); }
  var back = new THREE.Mesh(new THREE.CircleGeometry(2.4, 18, 0, Math.PI), cover.material); back.position.set(0, 0.1, -4.5); g.add(back);   // the sea end is closed
  // two tables of black trays inside, the brine a little paler than the water
  [-1.15, 1.15].forEach(function (x, i) {
    var tb = box(1.3, 0.08, 7.4, 0x8a6a48); tb.position.set(x, 0.85, -0.4); g.add(tb);
    [-3.4, 3.4].forEach(function (z) { [-0.55, 0.55].forEach(function (dx) { var lg = box(0.08, 0.85, 0.08, 0x6b4a2b); lg.position.set(x + dx, 0.42, -0.4 + z); g.add(lg); }); });
    for (var t = 0; t < 4; t++) {
      var tr = box(1.1, 0.12, 1.6, 0x1c1e20); tr.position.set(x, 0.95, -3.4 + t * 1.8); g.add(tr);
      var w = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), new THREE.MeshBasicMaterial({ color: (i + t) % 3 === 0 ? 0xeef3f2 : 0x7fb8c8 })); w.rotation.x = -Math.PI / 2; w.position.set(x, 1.02, -3.4 + t * 1.8); g.add(w);
    }
  });
  // seawater jugs and the filter stand by the door
  [-2.9, -2.3, -1.7].forEach(function (x) { var j = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.7, 10), mat(0x2f6fb4)); j.position.set(x, 0.35, 5.2); g.add(j); });
  var fs = box(0.7, 1.2, 0.5, 0x5a6670); fs.position.set(2.6, 0.6, 5.0); g.add(fs);
  [0.25, 0.6, 0.95].forEach(function (y) { var c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.22, 10), mat(0xdfe8ec)); c.position.set(2.6, y + 0.2, 5.3); g.add(c); });
  var sign = wallSign('Hale Paʻakai · Sea Salt', 3.0, 0.5, '#f6efdc', '#1f4a5a'); sign.position.set(0, 2.25, 4.62); g.add(sign);
  colliders.push({ x: P.x, z: P.z, face: P.face, hw: 2.5, hd: 4.6, r: 5.2, h: 2.6 });
  freezeG(g);
  var pt = PLACES.kalPoint; if (pt) signPost(at(pt, 14, -10), 'Hale Paʻakai · sea salt →', 18);
  var sp = at(P, 0, 6.2); addPlace('kalSaltDoor', 'kalae', sp.x - AREAS.kalae.ox, sp.z, P.face + Math.PI);
})();
function saltSave() { save.v61 = save.v61 || {}; var v = save.v61; v.salt = v.salt || { batches: 0, jars: 0, oz: 0, best: 0, diff: 'normal', paid: {}, ready: {}, cur: null }; return v.salt; }
function saltOpen() {
  if (!window.SeaSalt || blocked() || cs) { if (!window.SeaSalt) toast('The sea salt game did not load. Try reloading the page.'); return; }
  window.SeaSalt.open({ progress: saltSave(), audio: gameAudio(),
    onChange: function () { persist(); },
    onReward: function (kc, why) { save.coins += kc; persist(); refreshHUD(); toast(why + ' · +' + kc + ' KC'); },
    onClose: function () { persist(); refreshHUD(); } });
}
var _v30Consider61s = v30Consider; v30Consider = function (A, consider) {
  _v30Consider61s(A, consider); if (A.id !== 'kalae' || !PLACES.kalSaltDoor) return; var q = PLACES.kalSaltDoor;
  consider('seaSalt', q, q.x, q.z, 2.8, 0.4, 'Hold F to make sea salt with Tūtū Kehau');
};
var _v30Act61s = v30Act; v30Act = function (t) { if (t.type === 'seaSalt') { saltOpen(); return true; } return _v30Act61s(t); };
ACT_VERB.seaSalt = 'Make salt';
var _musicTick61s = musicTick; musicTick = function () { _musicTick61s(); if (window.SeaSalt && window.SeaSalt.isOpen() && window.AreaMusic && AreaMusic.ready && AreaMusic.ready()) AreaMusic.duck(0.4); };
var _zoneName61s = zoneName; zoneName = function (x, z) { if (areaAt(x).id === 'kalae' && SALT.place && dist(x, z, SALT.place.x, SALT.place.z) < 12) return 'Ka Lae · Hale Paʻakai (sea salt)'; return _zoneName61s(x, z); };
var _missions61s = missions; missions = function () {
  var out = _missions61s(), S = saltSave();
  if (S.batches || S.cur) out.push({ text: 'Hale Paʻakai sea salt (Ka Lae): ' + S.batches + ' batch' + (S.batches === 1 ? '' : 'es') + ', ' + S.jars + ' jars sold' + (S.cur ? ' · a batch is drying (day ' + (S.cur.day | 0) + ')' : ''), done: S.batches >= 3 });
  return out;
};
FRAME_HOOKS.push(function () {   // once: the Rooster spots the salt house
  var S = saltSave(); if (S.hint || !started || cs || blocked() || areaAt(px).id !== 'kalae' || !SALT.place || dist(px, pz, SALT.place.x, SALT.place.z) > 30) return;
  S.hint = true; persist(); roosterSay({ i: 'Eh, Tūtū Kehau stay making paʻakai! Clean ocean water, plenny sun, and patience. She like one helper, braddah!', p: 'Tūtū Kehau is making paʻakai, sea salt! Clean ocean water, lots of sun and patience. She would love a helper!' }, true, true);
});
ZW.treesCleared += treesOutOfBuildings();
DEBUG_EXTRA.push({ saltOpen: saltOpen, SALT: SALT });
