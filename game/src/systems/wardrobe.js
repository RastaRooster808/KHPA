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
function printDraw(id, c) {   // draws print `id` on canvas c (transparent; 256 x 256 unless the print says otherwise); images redraw themselves when loaded
  var x = c.getContext('2d'); if (!x) return; var CW = c.width, CH = c.height; x.clearRect(0, 0, CW, CH);
  function img(src, w, fill) { var im = new Image(); im.onload = function () {
      var s = fill ? Math.max(CW / im.width, CH / im.height) : Math.min(w / im.width, w / im.height), iw = im.width * s, ih = im.height * s; x.drawImage(im, (CW - iw) / 2, (CH - ih) / 2, iw, ih);
      if (c._tex) c._tex.needsUpdate = true; if (c._thumb) c._thumb(); }; im.src = src; }
  var PI = window.PRINT_IMG && PRINT_IMG[id];
  if (PI && id !== 'crown') { img(PI.uri, Math.min(CW, CH) - 8, !!PI.panel); return; }   // v3.8 Rasta Rooster designs: lettering fits inside, art panels fill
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
function printSpec(id) {   // canvas size and decal size (rig cm) for a print; art panels are bigger, the beach scene is wide
  var PI = window.PRINT_IMG && PRINT_IMG[id];
  if (id === 'rooster') return { cw: 320, ch: 320, w: 23, h: 23, cy: 0 };
  if (id === 'drum') return { cw: 384, ch: 214, w: 25, h: 14, cy: 0 };
  return { cw: 256, ch: 256, w: 20, h: 20, cy: null };
}
function printTex(id) {
  if (PRINT_TEX[id]) return PRINT_TEX[id];
  var sp = printSpec(id), c = document.createElement('canvas'); c.width = sp.cw; c.height = sp.ch; var t = new THREE.CanvasTexture(c); c._tex = t; printDraw(id, c); t.needsUpdate = true;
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
function decalGeo(side, W, H, CY) {   // a W x H cm print (20 x 20 unless set) laid on Iziah's chest (side 1) or back (side -1): each vertex 4 mm off the shirt mesh (rig cm)
  W = W || 20; H = H || W; var key = side + ':' + W + ':' + H + ':' + CY; if (DECAL_GEO[key]) return DECAL_GEO[key];
  var D = window.IZIAH_DATA, sh = null; (D && D.meshes || []).forEach(function (m) { if (!sh && m.bone === 'spine_04' && m.group === 'body' && /Shirt$/.test(m.mat)) sh = m; });
  var N = 8, g = new THREE.PlaneGeometry(W, H, N, N), pos = g.attributes.position, cy = CY != null ? CY : side > 0 ? 1.5 : 2.5;
  for (var i = 0; i < pos.count; i++) {
    var x = pos.getX(i) * side, y = pos.getY(i) + cy, z = sh ? shirtZ(sh, x, y, side) : null;
    pos.setXYZ(i, x, y, (z === null ? 12 * side : z) + side * 0.4);
  }
  g.computeVertexNormals(); return (DECAL_GEO[key] = g);
}
function decal(side, id) {
  var mt = new THREE.MeshLambertMaterial({ map: printTex(id), transparent: true, alphaTest: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  var sp = printSpec(id), m = new THREE.Mesh(decalGeo(side, sp.w, sp.h, sp.cy), mt); m.name = 'print:' + id + (side > 0 ? ':front' : ':back'); m.renderOrder = 2; return m;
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
// v3.9: the shops show what you're buying. Savy Studio and the Rasta Rooster booth rows get a swatch with the shirt's print, and a
// first row that opens the Wardrobe (mix and match). A one-time note from the Rooster says where the new tees are.
var _renderMenu39 = renderMenu; renderMenu = function () {
  _renderMenu39.apply(this, arguments);
  if (menuKind !== 'studio' && menuKind !== 'rrBooth') return;
  var list = $('menu-items'); if (!list) return;
  Array.prototype.forEach.call(list.querySelectorAll('button[data-outfit]'), function (b) {
    var o = outfitById(b.getAttribute('data-outfit')), row = b.closest('.shop-item'); if (!o || !row || row.querySelector('.wd-sw')) return;
    row.insertBefore(wardSwatch(o, 'torso'), row.firstChild); row.classList.add('has-sw');
  });
  if (!list.querySelector('.wd-open-row')) {
    var r = menuRow('Mix & match in the Wardrobe', 'Wear any shirt you own with any hat and shorts. Your shirt sets the power-up.', '', 'Open Wardrobe', false, function () { closeOverlay('menu'); wardOpen(); });
    r.classList.add('wd-open-row'); list.insertBefore(r, list.firstChild);
  }
};
FRAME_HOOKS.push(function (dt) {   // the one-time note, about 4 s into play, when nothing else is on screen
  if (save.v36.news39 || !started || cs || blocked()) return; WARD.newsT = (WARD.newsT || 0) + (dt || 0); if (WARD.newsT < 4) return;
  save.v36.news39 = true; persist();
  roosterSay('Eh, check your Bag: get one Wardrobe now! Mix an\' match your shirt, hat an\' shorts. Fresh tees wit\' real prints at Savy Studio an\' da Rasta Rooster booth.', true, true);
});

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
