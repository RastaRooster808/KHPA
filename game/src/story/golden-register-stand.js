/* ============================== v5.4 THE GOLDEN SHOT REGISTER (Hilo bayfront) ============================== */
// Beside the Golden Shot Bar's door, JAH Run's register: hold F there to work a shift (golden-register.js). Take each customer's
// order, make it, ring it up and count the change. Pay and tips are Kanaka Coin; progress is saved in save.v54.gsr.
var GSR = { place: null };
(function goldenRegisterSpot() {
  var p = PLACES.goldenBar; if (!p) return; var q = at(p, 4.5, 6.5);
  GSR.place = addPlace('goldenRegister', 'hilo', q.x - AREAS.hilo.ox, q.z, p.face);
})();
function gsrSave() { save.v54 = save.v54 || {}; var v = save.v54; v.gsr = v.gsr || { shifts: 0, served: 0, best: 0, diff: 'normal', paid: {} }; return v.gsr; }
function gsrOpen() {
  if (!window.GoldenRegister || blocked() || cs) { if (!window.GoldenRegister) toast('The Golden Shot register did not load. Try reloading the page.'); return; }
  var menu = (STORY.shops && STORY.shops.golden && STORY.shops.golden.items) || null;
  window.GoldenRegister.open({ progress: gsrSave(), menu: menu, audio: gameAudio(),
    onChange: function () { persist(); },
    onReward: function (kc, why) { save.coins += kc; persist(); refreshHUD(); toast(why + ' · +' + kc + ' KC'); },
    onClose: function () { persist(); refreshHUD(); } });
}
var _v30Consider54g = v30Consider; v30Consider = function (A, consider) {
  _v30Consider54g(A, consider); if (A.id !== 'hilo' || !PLACES.goldenRegister) return; var q = PLACES.goldenRegister;
  consider('goldenRegister', q, q.x, q.z, 2.6, 0.4, 'Hold F to work the register at the Golden Shot Bar');
};
var _v30Act54g = v30Act; v30Act = function (t) { if (t.type === 'goldenRegister') { gsrOpen(); return true; } return _v30Act54g(t); };
ACT_VERB.goldenRegister = 'Work';
var _missions54g = missions; missions = function () { var out = _missions54g(), G = gsrSave(); if (G.shifts) out.push({ text: 'Golden Shot Bar register (Hilo bayfront): ' + G.shifts + ' shift' + (G.shifts === 1 ? '' : 's') + ', ' + G.served + ' customers served', done: G.best >= 8 }); return out; };
var _musicTick54g = musicTick; musicTick = function () { _musicTick54g(); if (window.GoldenRegister && window.GoldenRegister.isOpen() && window.AreaMusic && AreaMusic.ready && AreaMusic.ready()) AreaMusic.duck(0.4); };
FRAME_HOOKS.push(function () {   // once: the Rooster spots the register
  var G = gsrSave(); if (G.hint || !started || cs || blocked() || areaAt(px).id !== 'hilo' || !GSR.place || dist(px, pz, GSR.place.x, GSR.place.z) > 14) return;
  G.hint = true; persist(); roosterSay({ i: 'Eh, JAH Run need one hand at da register! Make da order, ring \'em up, count da change. Easy money, braddah!', p: 'JAH Run needs a hand at the register! Make the order, ring it up, and count the change. You can earn some coin!' }, true, true);
});
DEBUG_EXTRA.push({ gsrOpen: gsrOpen, GSR: GSR });
