/* ============================== v4.0 CHAPTER 7 · ʻŌPALA ʻOLE (ZERO WASTE): the gameplay ============================== */
// The world is built in world/zero-waste-center.js. Here: the chapter's steps (meet the Plant Manager, clean up the beaches, sort
// on the line, run the five machines, put what they make to use), the rubbish bag, the sorting line and reactor games (one
// overlay, #zwgame), the machine menus with their sourced field notes, the doors, the board's count, and the Bag's missions.
// The center opens to everyone who reaches Hilo; it becomes the story objective once Chapter 6 is complete.
var V40 = (STORY && STORY.v40) || { chapter: 'Chapter 7', items: [], bins: {}, machines: {}, uses: {}, lines: {}, rooster: {}, kc: {}, need: {} };
var ZWG = { mode: null, raf: 0, items: [], i: 0, t: 0, right: 0, wrong: 0, pause: 0, msg: '', last: 0 };
var ZW_MK = ['crusher', 'reactor', 'baler', 'digester', 'furnace'], ZW_USES = ['bus', 'yard', 'power'];
function zwKC(k) { return ((V40.kc || {})[k]) | 0; }
function zwNorm() {
  var v = save.v40; if (!v || typeof v !== 'object') v = save.v40 = {};
  ['cleaned', 'picked', 'sorted', 'ran', 'out', 'used'].forEach(function (k) { if (!v[k] || typeof v[k] !== 'object' || Array.isArray(v[k])) v[k] = {}; });
  ZW_KINDS.forEach(function (k) { v.sorted[k] = Math.max(0, v.sorted[k] | 0); });
  ['sand', 'fuel', 'bales', 'compost', 'gas', 'kwh', 'bricks'].forEach(function (k) { v.out[k] = Math.max(0, +v.out[k] || 0); });
  ['bag', 'bagNets', 'loads', 'nets', 'sortedTotal', 'rounds', 'best', 'kg', 'tipped'].forEach(function (k) { v[k] = Math.max(0, +v[k] || 0); });
  v.met = !!v.met; v.done = !!v.done; v.news = !!v.news;
}
zwNorm();
function zwBagMax() { return V40.bagMax || 6; }
function zwCleanedN() { return ZW.piles.filter(function (p) { return save.v40.cleaned[p.id]; }).length; }
function zwRanN() { return ZW_MK.filter(function (k) { return save.v40.ran[k]; }).length; }
function zwUsedN() { return ZW_USES.filter(function (k) { return save.v40.used[k] != null; }).length; }
function zwPileOn(p) { var d = save.v40.picked[p.id]; return d == null || (save.day | 0) - d >= (V40.respawnDays || 2); }
function zwPilesShow() { ZW.piles.forEach(function (p) { p.on = zwPileOn(p); p.g.visible = p.on; }); }
function ch7Ready() { var o = typeof _ch6Objective40 === 'function' ? _ch6Objective40() : null; return !!(o && o.id === 'ch6done'); }
function zwNeedFor(k) { var M = (V40.machines || {})[k] || { uses: [] }; return M.uses.reduce(function (n, u) { return n + (save.v40.sorted[u] | 0); }, 0); }
function zwUseReady(k) { var U = (V40.uses || {})[k]; if (!U) return false; var o = save.v40.out; return Object.keys(U.need || {}).every(function (q) { return (o[q] || 0) >= U.need[q]; }); }
function zwKg(n) { return Math.round(n * 10) / 10; }

/* ---- the chapter's objective (after Chapter 6) ---- */
function ch7Objective() {
  var v = save.v40, ch = V40.chapter, A = areaAt(px).id, inZ = A === 'zerowaste';
  if (!v.met) return { id: 'ch7meet', ch: ch, toast: ch, text: inZ ? 'Talk to the Plant Manager by the door' : 'Visit the Zero-Waste Center, up from the Hilo pull-offs, and meet the Plant Manager', target: inZ ? 'zwManager' : A === 'hilo' ? 'zwCenter' : null };
  var N = ZW.piles.length, c = zwCleanedN(), M = zwBagMax();
  if (c < N || v.bag > 0) return { id: 'ch7clean', ch: ch, toast: 'New objective', text: 'Clean up the rubbish at Kaimū and on the Hilo bayfront: piles ' + c + '/' + N + ' · bag ' + v.bag + '/' + M + (v.bag >= M || (c >= N && v.bag) ? ' · empty it at the center or the Puna hub bin' : ''), target: 'zwPile' };
  var goal = V40.sortGoal || 30;
  if (v.sortedTotal < goal) return { id: 'ch7sort', ch: ch, toast: 'New objective', text: 'Sort on the line at the Zero-Waste Center: ' + Math.min(v.sortedTotal, goal) + '/' + goal + ' sorted right', target: inZ ? 'zwSort' : A === 'hilo' ? 'zwCenter' : null };
  var r = zwRanN();
  if (r < ZW_MK.length) { var nk = ZW_MK.filter(function (k) { return !v.ran[k]; })[0]; return { id: 'ch7run', ch: ch, toast: 'New objective', text: 'Run each machine: glass crusher, plastic-to-fuel reactor, baler, digester, energy furnace (' + r + '/' + ZW_MK.length + ')', target: inZ ? (zwNeedFor(nk) >= ((V40.need || {})[nk] || 3) ? 'zwM_' + nk : 'zwSort') : A === 'hilo' ? 'zwCenter' : null }; }
  var u = zwUsedN();
  if (u < ZW_USES.length) {
    var nu = ZW_USES.filter(function (k) { return v.used[k] == null; }), ready = nu.filter(zwUseReady), tg = null;
    var first = ready[0] || nu[0], where = { bus: 'zwFuel', yard: 'zwYard', power: 'zwPower' }[first], wa = where && PLACES[where] && PLACES[where].area;
    if (ready.length && wa === A) tg = where; else if (!ready.length) tg = inZ ? 'zwSort' : A === 'hilo' ? 'zwCenter' : null; else if (A === 'hilo' && wa === 'zerowaste') tg = 'zwCenter'; else if (inZ && wa === 'hilo') tg = 'zwExit';
    var bits = ZW_USES.map(function (k) { var U = V40.uses[k] || {}; return (v.used[k] != null ? '✓ ' : '') + (U.name || k); }).join(' · ');
    return { id: 'ch7use', ch: ch, toast: 'New objective', text: 'Put it to use (' + u + '/' + ZW_USES.length + '): ' + bits + (ready.length ? '' : ' · make more on the line and machines'), target: tg };
  }
  return { id: 'ch7done', ch: ch, text: ch + ' complete: nothing went to the landfill. Bring rubbish any time: the center turns it into fuel, glass sand, bales, compost and power.', target: null };
}
var _ch6Objective40 = ch6Objective; ch6Objective = function () { var o = _ch6Objective40(); if (o && o.id === 'ch6done') return ch7Objective(); return o; };
var _ch4Target40 = ch4Target; ch4Target = function (t) {   // the nearest rubbish pile here, or where to empty a full bag
  if (t === 'zwPile') {
    var A = areaAt(px).id, v = save.v40, full = v.bag >= zwBagMax() || (zwCleanedN() >= ZW.piles.length && v.bag > 0);
    if (full) { if (A === 'puna') return { x: PLACES.zwDrop.x, z: PLACES.zwDrop.z }; if (A === 'hilo') { var d = PLACES.zwCenter.door; return { x: d.x, z: d.z }; } if (A === 'zerowaste') return { x: PLACES.zwTip.x, z: PLACES.zwTip.z }; return null; }
    var best = null, bd = 1e9; ZW.piles.forEach(function (p) { if (p.area === A && p.on && !v.cleaned[p.id]) { var d2 = dist(px, pz, p.x, p.z); if (d2 < bd) { bd = d2; best = p; } } });
    if (!best) ZW.piles.forEach(function (p) { if (p.area === A && p.on) { var d3 = dist(px, pz, p.x, p.z); if (d3 < bd) { bd = d3; best = p; } } });
    return best ? { x: best.x, z: best.z } : null;
  }
  return _ch4Target40(t);
};

/* ---- the rubbish bag ---- */
function zwPick(p) {
  var v = save.v40; if (!p.on) return;
  if (v.bag >= zwBagMax()) { roosterSay((V40.rooster || {}).full || 'The bag is full!', true, true); return; }
  p.on = false; p.g.visible = false; v.picked[p.id] = save.day | 0; var first = !v.cleaned[p.id]; v.cleaned[p.id] = 1;
  v.bag++; if (p.kind === 'nets') v.bagNets++; save.coins += zwKC('pile'); persist(); refreshHUD();
  toast((p.kind === 'nets' ? 'Ghost net bagged' : 'Rubbish bagged') + ' · bag ' + v.bag + '/' + zwBagMax() + ' · +' + zwKC('pile') + ' KC' + (first && zwCleanedN() === ZW.piles.length ? ' · every beach pile cleaned!' : ''));
  if (v.bag >= zwBagMax()) setTimeout(function () { roosterSay((V40.rooster || {}).full || 'The bag is full!', true, true); }, 700);
}
function zwEmpty(where) {
  var v = save.v40; if (!v.bag) { toast(where === 'drop' ? 'Rubbish drop-off: the truck takes it to the Zero-Waste Center in Hilo' : 'The tipping bay: bring rubbish from the beaches here'); return; }
  var n = v.bag, nn = v.bagNets; v.loads += n; v.nets += nn; v.tipped += n; v.bag = 0; v.bagNets = 0; save.coins += n * zwKC('load'); persist(); refreshHUD(); zwVisuals();
  toast((where === 'drop' ? 'Into the truck bin: ' : 'Tipped: ') + n + ' load' + (n === 1 ? '' : 's') + (nn ? ' (' + nn + ' with nets)' : '') + (where === 'drop' ? ' · the truck runs it to the Zero-Waste Center' : '') + ' · +' + n * zwKC('load') + ' KC');
}

/* ---- in and out ---- */
function zwEnter() {
  if (cs) return; $('cs-fade').classList.add('quick'); playShots([{ fade: 'out', wait: 0.32 }], function () {
    teleport(PLACES.zwLobby); ZW.inside = true; persist(); refreshHUD(); zwVisuals();
    playShots([{ fade: 'out', wait: 0.05 }, { fade: 'in', wait: 0.32 }], function () {
      setTimeout(function () { $('cs-fade').classList.remove('quick'); }, 340);
      if (!save.v40.met) setTimeout(function () { roosterSay((V40.rooster || {}).first || 'This place is huge!', true, true); }, 500);
    }, null, 'zwIn2');
  }, null, 'zwIn');
}
function zwLeave() {
  if (cs) return; $('cs-fade').classList.add('quick'); playShots([{ fade: 'out', wait: 0.32 }], function () {
    var H = PLACES.zwCenter, d = H.door; teleport({ x: d.x, z: d.z, face: H.face }); ZW.inside = false; persist(); refreshHUD();
    playShots([{ fade: 'out', wait: 0.05 }, { fade: 'in', wait: 0.32 }], function () { setTimeout(function () { $('cs-fade').classList.remove('quick'); }, 340); }, null, 'zwOut2');
  }, null, 'zwOut');
}
var _doorsInit40 = doorsInit; doorsInit = function () {
  _doorsInit40();
  [{ id: 'zwIn', area: 'hilo', at: function () { return PLACES.zwCenter && PLACES.zwCenter.door; }, go: zwEnter, when: function () { return !ZW.inside; } },
   { id: 'zwOut', area: 'zerowaste', at: function () { return PLACES.zwExit; }, go: zwLeave, when: function () { return ZW.inside; } }].forEach(function (d) { d.m = ringMake(0xf2c14e, 1.05); d.was = true; DOORS.list.push(d); });
};

/* ---- the Plant Manager and the Line Lead ---- */
function zwFrame(who) { var n = npcs[who]; return n ? { x: n.x, z: n.z, y: groundY(n.x, n.z), a: n.face || 0 } : { x: px, z: pz, y: groundY(px, pz), a: heading }; }
function zwManagerTalk() {
  var v = save.v40, L = V40.lines || {};
  if (!v.met) {
    var F = zwFrame('zwManager'), sh = (L.meet || []).map(function (l, i) { return { who: l.who, text: l.text, cam: i ? null : { at: F, from: [2.4, 2.2, 4.2], to: [1.6, 2, 3.2], look: [0, 1.7, 0], dur: 2.6 } }; });
    sh.forEach(function (s) { if (!s.cam) delete s.cam; });
    playShots(sh, function () { v.met = true; persist(); refreshHUD(); setTimeout(function () { openNote('zwIntro'); }, 200); }, 'zwManager', 'zwMeet'); return;
  }
  if (v.done && !v.doneSeen) { v.doneSeen = true; persist(); playShots((L.done || []).map(function (l) { return { who: l.who, text: l.text }; }), function () { openMenu('zw'); }, 'zwManager', 'zwDone'); return; }
  openMenu('zw');
}
var _talk40 = talk; talk = function (id) {
  if (id === 'zwManager') { zwManagerTalk(); return; }
  if (id === 'zwCrew') { var H = (V40.lines || {}).crewHi || []; say('zwCrew', H[(save.v40.rounds | 0) % Math.max(1, H.length)] || 'Ready to sort?'); setTimeout(zwSortOpen, 900); return; }
  return _talk40(id);
};

/* ---- the menus: the center (from the Plant Manager) and each machine ---- */
var ZW_NOTE_LIST = [['zwIntro', 'Zero waste, and China\'s zero-waste cities'], ['zwGlass', 'Glass to glass sand'], ['zwPlastic', 'Plastic to fuel oil'], ['zwMetal', 'Metal and paper bales'], ['zwFood', 'Food to biogas'], ['zwNets', 'Nets to energy'], ['zwAsh', 'Power, and the bottom ash']];
function zwOutText() { var o = save.v40.out; return 'Glass sand ' + zwKg(o.sand) + ' kg · fuel oil ' + zwKg(o.fuel) + ' L · bales ' + Math.round(o.bales) + ' · compost ' + zwKg(o.compost) + ' kg · biogas ' + Math.round(o.gas) + ' · power ' + Math.round(o.kwh) + ' kWh · ash bricks ' + Math.round(o.bricks); }
function zwSortedText() { var s = save.v40.sorted; return ZW_KINDS.map(function (k) { return ((V40.bins || {})[k] || { name: k }).name + ' ' + (s[k] | 0); }).join(' · '); }
function zwMenu(list) {
  var v = save.v40, L = V40.lines || {}, hi = (L.managerHi || ['Aloha!'])[(v.rounds | 0) % Math.max(1, (L.managerHi || []).length)];
  $('menu-layer').textContent = 'Zero-Waste Center · Hilo'; $('menu-h').textContent = 'ʻŌpala ʻOle · Zero Waste'; $('menu-sub').textContent = 'Plant Manager: ' + hi;
  $('menu-foot').textContent = 'The center is game fiction; kilograms, liters and KC are game numbers. The boards give real facts with sources.';
  list.appendChild(menuRow('The board: kept out of the landfill', zwKg(v.kg) + ' kg came in, and 0 kg went to the landfill. ' + zwOutText() + '.', '0 kg', null));
  list.appendChild(menuRow('Waiting on the line', 'Loads from the beaches: ' + v.loads + (v.nets ? ' (nets ' + v.nets + ')' : '') + ' · sorted and ready for the machines: ' + zwSortedText() + '.', '', 'Go sort', false, function () { closeOverlay('menu'); menuKind = null; zwSortOpen(); }, 'data-zw', 'sort'));
  list.appendChild(menuRow('Your rubbish bag', v.bag + '/' + zwBagMax() + ' loads. Rubbish washes up at Kaimū and on the Hilo bayfront; new piles come in with the tide every ' + (V40.respawnDays || 2) + ' game days.', v.bag ? 'Empty at the tipping bay' : '', null));
  if (ch7Ready() || v.met) { var o = ch7Objective(); list.appendChild(menuRow(V40.chapter, o.text, zwRanN() + '/5 · ' + zwUsedN() + '/3', null)); }
  ZW_NOTE_LIST.forEach(function (n, i) { list.appendChild(menuRow('Board: ' + n[1], ((STORY.fieldNotes || {})[n[0]] || {}).sub || '', save.notes && save.notes[n[0]] ? 'Read' : 'New', 'Read the board', false, function () { closeOverlay('menu'); menuKind = null; openNote(n[0]); }, 'data-zw', 'n' + i)); });
  return true;
}
function zwMachineMenu(list) {
  var k = ZWG.mk, M = (V40.machines || {})[k] || {}, need = (V40.need || {})[k] || 3, have = zwNeedFor(k), v = save.v40;
  $('menu-layer').textContent = 'Zero-Waste Center · the back wall'; $('menu-h').textContent = M.name || k; $('menu-sub').textContent = 'Takes: ' + (M.uses || []).map(function (u) { return ((V40.bins || {})[u] || { name: u }).name; }).join(' and ') + ' · makes ' + (M.out || '');
  $('menu-foot').textContent = 'Game numbers. Read the board for the real-world facts and sources.';
  list.appendChild(menuRow(M.verb || 'Run it', have >= need ? 'Ready: ' + have + ' sorted item' + (have === 1 ? '' : 's') + ' waiting.' : 'Needs ' + need + ' sorted (you have ' + have + '): sort more on the line.', v.ran[k] ? 'Ran ' + v.ran[k] + '×' : 'Not run yet', have >= need ? (M.verb || 'Run it') : 'Sort more first', have < need, function () { closeOverlay('menu'); menuKind = null; zwRun(k); }, 'data-zwm', 'run'));
  var N = (STORY.fieldNotes || {})[M.note] || {};
  list.appendChild(menuRow('Board: ' + (N.title || 'facts'), N.sub || '', '', 'Read the board', false, function () { closeOverlay('menu'); menuKind = null; openNote(M.note); }, 'data-zwm', 'note'));
  if (k === 'furnace') { var NN = (STORY.fieldNotes || {}).zwNets || {}; list.appendChild(menuRow('Board: ' + (NN.title || 'Nets to energy'), NN.sub || '', '', 'Read the board', false, function () { closeOverlay('menu'); menuKind = null; openNote('zwNets'); }, 'data-zwm', 'nets')); }
  list.appendChild(menuRow('Made so far', zwOutText() + '.', '', null));
  return true;
}
var _v26RenderMenu40 = v26RenderMenu; v26RenderMenu = function (list) { if (menuKind === 'zw') return zwMenu(list); if (menuKind === 'zwM') return zwMachineMenu(list); return _v26RenderMenu40(list); };
function zwMachineOpen(k) { ZWG.mk = k; openMenu('zwM'); }

/* ---- running a machine ---- */
function zwRun(k, oil) {
  var v = save.v40, M = (V40.machines || {})[k] || {}, need = (V40.need || {})[k] || 3, n = zwNeedFor(k), kg = n * (V40.itemKg || 2); if (n < need) return;
  if (k === 'reactor' && oil == null) { zwReactorOpen(); return; }
  var o = v.out, got = '';
  if (k === 'crusher') { o.sand += kg; got = zwKg(kg) + ' kg of glass sand'; }
  if (k === 'reactor') { var L = kg * oil / 0.8; o.fuel += L; got = zwKg(L) + ' L of fuel oil (' + Math.round(oil * 100) + '% oil)'; }
  if (k === 'baler') { var b = Math.max(1, Math.round(n / 3)); o.bales += b; got = b + ' bale' + (b === 1 ? '' : 's') + ' for the mills'; }
  if (k === 'digester') { o.gas += n * 3; o.compost += kg * 0.4; got = n * 3 + ' biogas and ' + zwKg(kg * 0.4) + ' kg of compost'; }
  if (k === 'furnace') { var e = n * 3, br = Math.max(1, Math.round(n / 3)); o.kwh += e; o.bricks += br; got = e + ' kWh and ' + br + ' ash brick' + (br === 1 ? '' : 's'); }
  (M.uses || []).forEach(function (u) { v.sorted[u] = 0; });
  var first = !v.ran[k]; v.ran[k] = (v.ran[k] | 0) + 1; var kc = zwKC('run') + (first ? zwKC('firstRun') : 0) + (k === 'baler' ? n : 0); save.coins += kc; persist(); refreshHUD();
  var m = ZW.m[k], F = { x: ZW_OX + m.x, z: m.z, y: ZW_Y, a: 0 }, S = M.shots || [];
  ZW.run = k;
  playShots([{ cam: { at: F, from: [-4.5, 3.4, 8.5], to: [-3, 3, 7], look: [0, 2.2, 0], dur: 3 }, title: M.name || k, sub: 'Made ' + got + ' · +' + kc + ' KC', text: S[0] || '', wait: 3 },
             { cam: { at: F, from: [-3, 3, 7], to: [3, 2.6, 6.5], look: [0, 1.8, 0], dur: 3.4 }, text: S[1] || '', wait: 3.4 }],
    function () { ZW.run = null; zwVisuals(); toast(M.name + ': ' + got + (first ? ' · first run +' + zwKC('firstRun') + ' KC' : '')); zwCheckDone(); }, null, 'zwRun');
  zwVisuals();
}

/* ---- putting it to use ---- */
function zwUse(k) {
  var v = save.v40, U = (V40.uses || {})[k]; if (!U || v.used[k] != null) return;
  if (!zwUseReady(k)) { toast(U.name + ': needs ' + Object.keys(U.need).map(function (q) { return U.need[q] + (q === 'fuel' ? ' L of fuel' : q === 'sand' ? ' kg of glass sand' : q === 'bricks' ? ' ash bricks' : ' kWh'); }).join(' and ') + ' from the machines'); return; }
  Object.keys(U.need).forEach(function (q) { v.out[q] = Math.max(0, v.out[q] - U.need[q]); });
  v.used[k] = save.day | 0; save.coins += zwKC('use'); persist(); refreshHUD(); zwVisuals();
  var P = PLACES[{ bus: 'zwFuel', yard: 'zwYard', power: 'zwPower' }[k]], F = { x: P.x, z: P.z, y: groundY(P.x, P.z), a: P.face || 0 };
  playShots([{ cam: { at: F, from: [3.5, 2.8, 6], to: [2.2, 2.4, 4.6], look: [0, 1.4, 0], dur: 3 }, title: U.name, sub: '+' + zwKC('use') + ' KC', text: U.text, wait: 3.2 }], function () { zwCheckDone(); }, null, 'zwUse');
}
function zwCheckDone() {
  var v = save.v40; if (v.done || zwUsedN() < ZW_USES.length || zwRanN() < ZW_MK.length || v.sortedTotal < (V40.sortGoal || 30) || zwCleanedN() < ZW.piles.length || !v.met) return;
  v.done = true; save.coins += zwKC('done'); persist(); refreshHUD();
  setTimeout(function () { toast(V40.chapter + ' complete · +' + zwKC('done') + ' KC'); roosterSay((V40.rooster || {}).done || 'Chapter 7 done!', true, true); }, 400);
}

/* ---- the sorting line and the reactor: one overlay ---- */
function zwShuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function zwRoundItems() {
  var v = save.v40, N = V40.roundN || 12, pool = V40.items || [], sea = v.nets > 0, out = [];
  var kinds = ['glass', 'plastic', 'metal', 'paper', 'food', 'other']; if (sea) kinds.push('nets', 'nets');
  kinds.forEach(function (k) { var P = pool.filter(function (it) { return it.k === k; }); if (P.length) out.push(P[Math.floor(Math.random() * P.length)]); });
  var rest = pool.filter(function (it) { return !it.sea || sea; }); while (out.length < N && rest.length) out.push(rest[Math.floor(Math.random() * rest.length)]);
  if (sea) v.nets = Math.max(0, v.nets - 2); if (v.loads) v.loads = Math.max(0, v.loads - 3);
  return zwShuffle(out.slice(0, N)).map(function (it) { return { e: it.e, n: it.n, k: it.k, why: it.why, again: false }; });
}
function zwBinsBuild() {
  var el = $('zw-bins'); if (!el || el.childElementCount) return;
  ZW_KINDS.forEach(function (k, i) { var B = (V40.bins || {})[k] || { name: k }, b = document.createElement('button'); b.type = 'button'; b.className = 'zw-bin zw-' + k; b.setAttribute('data-bin', k);
    b.innerHTML = '<span class="zb-n">' + (i + 1) + '</span><span class="zb-i" aria-hidden="true"></span><span class="zb-t"></span><span class="zb-h"></span>';
    b.querySelector('.zb-i').textContent = B.icon || ''; b.querySelector('.zb-t').textContent = B.name; b.querySelector('.zb-h').textContent = B.hint || '';
    b.setAttribute('aria-label', (i + 1) + ': ' + B.name + (B.hint ? ', ' + B.hint : ''));
    b.addEventListener('click', function () { zwChoose(k); }); el.appendChild(b); });
}
function zwShow(mode) { $('zw-sort').hidden = mode !== 'sort'; $('zw-reactor').hidden = mode !== 'reactor'; $('zw-end').hidden = mode !== 'end'; $('zw-again').hidden = true; }
function zwSortOpen() {
  if (blocked() || cs) return; zwBinsBuild(); ZWG.mode = 'sort'; ZWG.items = zwRoundItems(); ZWG.n0 = ZWG.items.length; ZWG.i = 0; ZWG.t = 0; ZWG.right = 0; ZWG.wrong = 0; ZWG.pause = 0; ZWG.msg = '';
  $('zw-layer').textContent = 'Zero-Waste Center · Sorting line'; $('zw-h').textContent = 'Sort the line';
  $('zw-sub').textContent = 'Tap the bin for each thing on the belt (keys 1–7). Nothing goes to the landfill: if you miss one, it goes around again.';
  zwShow('sort'); openOverlay('zwgame'); zwItemShow(); zwLoopStart(); setTimeout(function () { var b = document.querySelector('#zw-bins button'); if (b) b.focus(); }, 30);
}
function zwItemShow() {
  var it = ZWG.items[ZWG.i]; if (!it) return zwSortEnd();
  $('zw-e').textContent = it.e; $('zw-n').textContent = it.n; $('zw-why').textContent = ZWG.msg || ''; ZWG.t = 0;
  $('zw-count').textContent = 'Item ' + (ZWG.i + 1) + ' of ' + ZWG.items.length + ' · right ' + ZWG.right;
  document.querySelectorAll('#zw-bins .zw-bin').forEach(function (b) { b.classList.remove('ok', 'bad', 'show'); b.disabled = false; });
  $('zw-time').style.width = '100%';
}
function zwChoose(k) {
  if (ZWG.mode !== 'sort' || ZWG.pause > 0) return; var it = ZWG.items[ZWG.i]; if (!it) return; var v = save.v40, B = (V40.bins || {})[it.k] || { name: it.k };
  var ok = k === it.k; v.sorted[it.k] = (v.sorted[it.k] | 0) + 1; v.kg += V40.itemKg || 2;
  if (ok) { ZWG.right++; v.sortedTotal++; ZWG.msg = '✓ ' + it.why; ZWG.pause = 1.1; } else { ZWG.wrong++; ZWG.msg = 'That one goes in ' + B.name + ': ' + it.why + ' (the Line Lead moves it over)'; ZWG.pause = 2.6; }
  var bb = document.querySelector('#zw-bins [data-bin="' + it.k + '"]'); if (bb) bb.classList.add(ok ? 'ok' : 'show'); if (!ok) { var wb = document.querySelector('#zw-bins [data-bin="' + k + '"]'); if (wb) wb.classList.add('bad'); }
  $('zw-why').textContent = ZWG.msg; $('zw-count').textContent = (ZWG.i + 1) + ' of ' + ZWG.items.length + ' · right ' + ZWG.right;
  document.querySelectorAll('#zw-bins .zw-bin').forEach(function (b) { b.disabled = true; });
  ZWG.i++; persist();
}
function zwSortEnd() {
  ZWG.mode = 'end'; zwLoopStop(); var v = save.v40, n = ZWG.n0 || ZWG.items.length, r = ZWG.right, kc = r * zwKC('item') + (r >= n - 2 ? zwKC('round') : 0);
  v.rounds++; v.best = Math.max(v.best, r); save.coins += kc; persist(); refreshHUD(); zwVisuals();
  zwShow('end'); $('zw-h').textContent = 'Round done';
  $('zw-result').textContent = r + ' of ' + n + ' sorted right · +' + kc + ' KC' + (r >= n - 2 ? ' (sharp eyes bonus)' : '') + '. Everything went to a bin, so 0 went to the landfill. Sorted for the machines: ' + zwSortedText() + '. Objective: ' + Math.min(v.sortedTotal, V40.sortGoal || 30) + '/' + (V40.sortGoal || 30) + ' sorted right.';
  $('zw-again').hidden = false; setTimeout(function () { $('zw-again').focus(); }, 30); zwCheckDone();
}
// the reactor: hold to heat, keep it between 400 and 500 °C
function zwReactorOpen() {
  if (blocked() || cs) return; ZWG.mode = 'reactor'; ZWG.T = 260; ZWG.heat = false; ZWG.t = 0; ZWG.band = 0; ZWG.hot = 0; ZWG.cold = 0; ZWG.dur = 15;
  $('zw-layer').textContent = 'Zero-Waste Center · Plastic-to-fuel reactor'; $('zw-h').textContent = 'Run the reactor';
  $('zw-sub').textContent = 'Hold Heat to keep the reactor in the green, 400–500 °C, for as long as you can. Too cool makes wax; too hot makes gas instead of oil.';
  zwShow('reactor'); openOverlay('zwgame'); zwLoopStart(); setTimeout(function () { $('zw-heat').focus(); }, 30);
}
function zwReactorEnd() {
  ZWG.mode = 'end'; zwLoopStop(); ZWG.heat = false; var d = ZWG.dur, oil = clamp(0.3 + 0.5 * ZWG.band / d - 0.15 * ZWG.hot / d, 0.25, 0.8), gas = clamp(0.12 + 0.3 * ZWG.hot / d, 0.1, 0.5), ch = Math.max(0.02, 1 - oil - gas);
  ZWG.oil = oil; zwShow('end'); $('zw-h').textContent = 'Reactor run done';
  $('zw-result').textContent = 'In the green ' + Math.round(ZWG.band) + ' of ' + d + ' seconds. Out came about ' + Math.round(oil * 100) + '% oil, ' + Math.round(gas * 100) + '% gas and ' + Math.round(ch * 100) + '% char/wax (game numbers). Close to see the oil come out.';
  setTimeout(function () { $('zw-close').focus(); }, 30);
}
function zwGameClose() {
  var wasReactor = ZWG.mode === 'end' && ZWG.oil != null; zwLoopStop(); closeOverlay('zwgame'); var oil = ZWG.oil; ZWG.mode = null; ZWG.oil = null; ZWG.heat = false;
  if (wasReactor) setTimeout(function () { zwRun('reactor', oil); }, 60);
}
function zwLoopStart() { zwLoopStop(); ZWG.last = performance.now(); var step = function (now) { var dt = Math.min(0.1, (now - ZWG.last) / 1000); ZWG.last = now; zwGameTick(dt); ZWG.raf = requestAnimationFrame(step); }; ZWG.raf = requestAnimationFrame(step); }
function zwLoopStop() { if (ZWG.raf) cancelAnimationFrame(ZWG.raf); ZWG.raf = 0; }
function zwGameTick(dt) {
  if (ZWG.mode === 'sort') {
    if (ZWG.pause > 0) { ZWG.pause -= dt; if (ZWG.pause <= 0) { ZWG.pause = 0; zwItemShow(); } return; }
    var it = ZWG.items[ZWG.i]; if (!it) { zwSortEnd(); return; }
    var lim = V40.itemSec || 7; ZWG.t += dt; var f = clamp(ZWG.t / lim, 0, 1);
    $('zw-time').style.width = Math.round((1 - f) * 100) + '%'; if (!reduceMotion) $('zw-item').style.transform = 'translateX(' + Math.round((f - 0.5) * 60) + '%)';
    if (f >= 1) {
      if (!it.again) { it.again = true; ZWG.items.push(it); ZWG.msg = 'Missed: the ' + it.n.toLowerCase() + ' goes around the belt again.'; }
      else { var v = save.v40; v.sorted[it.k] = (v.sorted[it.k] | 0) + 1; ZWG.msg = 'The Line Lead sorts the ' + it.n.toLowerCase() + ' into ' + ((V40.bins || {})[it.k] || { name: it.k }).name + '.'; }
      $('zw-why').textContent = ZWG.msg; ZWG.i++; ZWG.pause = 1.2;
    }
  } else if (ZWG.mode === 'reactor') {
    ZWG.t += dt; ZWG.T = clamp(ZWG.T + (ZWG.heat ? 120 : -75) * dt, 150, 700); var T = ZWG.T;
    if (T >= 400 && T <= 500) ZWG.band += dt; else if (T > 550) ZWG.hot += dt; else if (T < 350) ZWG.cold += dt;
    var nd = $('zw-needle'); if (nd) nd.style.left = Math.round((T - 150) / 550 * 100) + '%';
    var st = T < 350 ? 'Too cool: wax, not oil' : T < 400 ? 'Warming up' : T <= 500 ? 'Just right: oil vapor' : T <= 550 ? 'Getting hot' : 'Too hot: more gas, less oil';
    $('zw-temp').textContent = Math.round(T) + ' °C · ' + st + ' · ' + Math.max(0, Math.ceil(ZWG.dur - ZWG.t)) + ' s left · green ' + Math.round(ZWG.band) + ' s';
    if (ZWG.t >= ZWG.dur) zwReactorEnd();
  }
}
(function zwGameWire() {
  var h = $('zw-heat'); if (h) {
    var on = function (e) { if (e && e.preventDefault) e.preventDefault(); ZWG.heat = true; h.classList.add('on'); }, off = function () { ZWG.heat = false; h.classList.remove('on'); };
    h.addEventListener('pointerdown', on); h.addEventListener('pointerup', off); h.addEventListener('pointerleave', off); h.addEventListener('pointercancel', off);
    h.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') on(e); }); h.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') off(); });
  }
  var c = $('zw-close'); if (c) c.addEventListener('click', zwGameClose);
  var a = $('zw-again'); if (a) a.addEventListener('click', function () { closeOverlay('zwgame'); ZWG.mode = null; zwSortOpen(); });
  document.addEventListener('keydown', function (e) {
    if (!openSet.zwgame) return;
    if (e.key === 'Escape') { e.preventDefault(); zwGameClose(); return; }
    if (ZWG.mode === 'sort' && /^[1-7]$/.test(e.key)) { e.preventDefault(); zwChoose(ZW_KINDS[+e.key - 1]); }
  });
})();

/* ---- the board, the piles and the machines: how they look ---- */
function zwBoardDraw() {
  var cv = ZW.boardCv; if (!cv || !cv.getContext) return; var x = cv.getContext('2d'); if (!x) return; var v = save.v40, o = v.out;
  x.fillStyle = '#17311f'; x.fillRect(0, 0, 1024, 320); x.strokeStyle = '#d4af37'; x.lineWidth = 10; x.strokeRect(6, 6, 1012, 308);
  x.fillStyle = '#f2c14e'; x.font = 'bold 54px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ʻŌpala ʻOle · Zero Waste', 512, 62);
  x.fillStyle = '#f6efdc'; x.font = 'bold 44px Georgia'; x.fillText('Kept out of the landfill: ' + Math.round(v.kg) + ' kg', 512, 140);
  x.fillStyle = '#7fe08a'; x.font = 'bold 50px Georgia'; x.fillText('To the landfill: 0 kg', 512, 205);
  x.fillStyle = '#d9cfb8'; x.font = '28px Georgia'; x.fillText('glass sand ' + Math.round(o.sand) + ' kg · fuel ' + Math.round(o.fuel) + ' L · bales ' + Math.round(o.bales) + ' · power ' + Math.round(o.kwh) + ' kWh · bricks ' + Math.round(o.bricks), 512, 268);
  if (ZW.boardTex) ZW.boardTex.needsUpdate = true;
}
function zwVisuals() {
  var v = save.v40, o = v.out, s = function (m, k) { if (m) m.scale.set(k, k, k); };
  s(ZW.sand, clamp(0.4 + o.sand / 40, 0.4, 1.6)); s(ZW.compost, clamp(0.4 + o.compost / 20, 0.4, 1.5));
  ZW.fuelDrums.forEach(function (d, i) { d.visible = i < Math.ceil(o.fuel / 3); });
  ZW.bales.forEach(function (b, i) { b.visible = i < Math.round(o.bales); });
  ZW.bricks.forEach(function (b, i) { b.visible = i < Math.round(o.bricks); });
  if (ZW.tip) { var k = clamp(0.5 + v.loads / 6, 0.5, 1.4); ZW.tip.scale.set(k, k, k); ZW.tip.visible = v.loads > 0 || v.tipped === 0; }
  if (ZW.yard) ZW.yard.g.visible = v.used.yard != null;
  if (ZW.power) ZW.power.lights.forEach(function (l, i) { var on = v.used.power != null || i < Math.min(5, Math.floor(o.kwh / 3)); l.material.color.setHex(on ? 0x3fbf5a : 0x3a1a1a); l.material.emissive.setHex(on ? 0x1a6a24 : 0x220808); });
  ZW.lamps.forEach(function (l) { l.material.emissive.setHex(v.used.power != null ? 0xc8bc8c : 0x8a8060); });
  zwBoardDraw();
}
FRAME_HOOKS.push(function (dt) {   // inside: the belt rolls, and the machine in its cutscene runs
  var inZ = areaAt(px).id === 'zerowaste'; ZW.inside = inZ; if (!inZ || !dt) return; ZW.tt = (ZW.tt || 0) + dt; var t = ZW.tt;
  ZW.belt.forEach(function (b) { b.position.x += dt * 1.2; if (b.position.x > 10.5) b.position.x -= 27; });
  ZW.spin.forEach(function (q) { var on = ZW.run === q.k; if (q.axis === 'x') { if (on) q.m.rotation.x += dt * 6; } else if (q.axis === 'ram') q.m.position.y = q.y0 - (on ? (0.5 + 0.5 * Math.sin(t * 2.4)) * 0.9 : 0); });
  ZW.glow.forEach(function (q) { var on = ZW.run === q.k, f = on ? 0.75 + 0.25 * Math.sin(t * 9) : 0; q.m.material.emissive.setHex(on ? q.hot : q.base); if (on) q.m.material.emissive.multiplyScalar(f); });
  if (ZW.dome) ZW.dome.scale.y = 1 + (ZW.run === 'digester' ? 0.06 * Math.sin(t * 2) : 0);
});
var _onSunrise40 = onSunrise; onSunrise = function () { _onSunrise40(); zwPilesShow(); };   // the tide brings more

/* ---- what you can hold F on ---- */
function zwConsider(A, consider) {
  var v = save.v40, full = v.bag >= zwBagMax();
  if (A.id === 'hilo') {
    var H = PLACES.zwCenter, d = H.door; consider('zwDoor', H, d.x, d.z, 5, 0.4, 'Hold F to go into the Zero-Waste Center');
    if (v.used.yard == null && v.met) { var Y = PLACES.zwYard; consider('zwYard', Y, Y.x, Y.z, 3.5, 0.5, zwUseReady('yard') ? 'Hold F to lay the glass-sand path and the ash-brick bench' : 'The yard: glass sand and ash bricks from the machines will build a path and a bench here', !zwUseReady('yard')); }
    if (v.used.bus == null && v.met && (v.out.fuel > 0 || zwRanN())) { var Fu = PLACES.zwFuel; consider('zwFuel', Fu, Fu.x, Fu.z, 3, 0.6, zwUseReady('bus') ? 'Hold F to fuel the Kōkua Lift with plastic fuel (5 L)' : 'The Kōkua Lift takes 5 L of plastic fuel from the reactor (you have ' + zwKg(v.out.fuel) + ' L)', !zwUseReady('bus')); }
  }
  if (A.id === 'puna') { var D = PLACES.zwDrop; consider('zwDrop', D, D.x, D.z, 4.5, 0.4, v.bag ? 'Hold F to empty your rubbish bag into the truck bin (' + v.bag + ' load' + (v.bag === 1 ? '' : 's') + ')' : 'Rubbish drop-off: the truck takes it to the Zero-Waste Center in Hilo', !v.bag); }
  if (A.id === 'puna' || A.id === 'hilo') ZW.piles.forEach(function (p) { if (p.area === A.id && p.on) consider('zwPile', p, p.x, p.z, 3.2, 0.6, full ? 'Your rubbish bag is full (' + zwBagMax() + '/' + zwBagMax() + '): empty it at the center or the Puna hub bin' : 'Hold F to bag the ' + (p.kind === 'nets' ? 'ghost net' : 'washed-up rubbish'), full); });
  if (A.id !== 'zerowaste') return;
  var E = PLACES.zwExit; consider('zwExit', E, E.x, E.z, 2.6, 0.3, 'Hold F to go back out to Hilo');
  var T = PLACES.zwTip; consider('zwTip', T, T.x, T.z, 3.2, 0.4, v.bag ? 'Hold F to tip your rubbish bag (' + v.bag + ')' : 'The tipping bay: ' + v.loads + ' load' + (v.loads === 1 ? '' : 's') + ' waiting for the line', !v.bag);
  var S = PLACES.zwSort; consider('zwSort', S, S.x, S.z, 2.8, 0.3, 'Hold F to sort on the line');
  ZW_MK.forEach(function (k) { var P = PLACES['zwM_' + k], M = (V40.machines || {})[k] || {}, n = zwNeedFor(k), need = (V40.need || {})[k] || 3; consider('zwMach', P, P.x, P.z, 3, 0.3, 'Hold F for the ' + (M.name || k).toLowerCase() + (n >= need ? ' · ready to run' : ' · read the board'), false); });
  var Pw = PLACES.zwPower; if (Pw) consider('zwPower', Pw, Pw.x, Pw.z, 2.8, 0.5, v.used.power != null ? 'Power to the grid: on' : zwUseReady('power') ? 'Hold F to send the power out to the grid' : 'Power to the grid: needs 10 kWh from the energy furnace (you have ' + Math.round(v.out.kwh) + ')', v.used.power != null || !zwUseReady('power'));
}
function zwAct(t) {
  var y = t.type;
  if (y === 'zwDoor') { zwEnter(); return true; } if (y === 'zwExit') { zwLeave(); return true; }
  if (y === 'zwPile') { zwPick(t.obj); return true; } if (y === 'zwDrop') { zwEmpty('drop'); return true; } if (y === 'zwTip') { zwEmpty('tip'); return true; }
  if (y === 'zwSort') { zwSortOpen(); return true; }
  if (y === 'zwMach') { var k = t.obj.name.replace('zwM_', ''); zwMachineOpen(k); return true; }
  if (y === 'zwPower') { zwUse('power'); return true; } if (y === 'zwYard') { zwUse('yard'); return true; } if (y === 'zwFuel') { zwUse('bus'); return true; }
  return false;
}
var _v30Consider40 = v30Consider; v30Consider = function (A, consider) { _v30Consider40(A, consider); zwConsider(A, consider); };
var _v30Act40 = v30Act; v30Act = function (t) { if (zwAct(t)) return true; return _v30Act40(t); };
Object.assign(ACT_VERB, { zwDoor: 'Enter', zwExit: 'Exit', zwPile: 'Bag it', zwDrop: 'Empty', zwTip: 'Tip', zwSort: 'Sort', zwMach: 'Use', zwPower: 'Switch', zwYard: 'Build', zwFuel: 'Fuel' });

/* ---- the Bag's missions, the zone names, and the news ---- */
var _missions40 = missions; missions = function () {
  var out = _missions40(), v = save.v40;
  if (v.met || ch7Ready()) out.push({ text: v.done ? V40.chapter + ': complete · ' + Math.round(v.kg) + ' kg kept out of the landfill' : V40.chapter + ': ' + ch7Objective().text, done: v.done });
  var on = ZW.piles.filter(function (p) { return p.on; }).length; if (v.met && on) out.push({ text: 'Washed-up rubbish: ' + on + ' pile' + (on === 1 ? '' : 's') + ' at Kaimū and the Hilo bayfront · bag ' + v.bag + '/' + zwBagMax(), done: false });
  return out;
};
var _zoneName40 = zoneName; zoneName = function (x, z) {
  var A = areaAt(x).id;
  if (A === 'zerowaste') { var lx = x - ZW_OX; return 'Zero-Waste Center · ' + (z > 8 ? (lx < -14 ? 'Tipping bay' : lx > 16 ? 'Power board' : 'Lobby') : z > -2 ? 'Sorting line' : (lx < -15 ? 'Glass crusher' : lx < -5 ? 'Fuel reactor' : lx < 5 ? 'Baler' : lx < 15 ? 'Digester' : 'Energy furnace')); }
  if (A === 'hilo' && PLACES.zwCenter && dist(x, z, PLACES.zwCenter.x, PLACES.zwCenter.z) < 34) return 'Hilo · Zero-Waste Center';
  return _zoneName40(x, z);
};
FRAME_HOOKS.push(function (dt) {   // once: Rooster tells you the center is open
  var v = save.v40; if (v.news || !started || cs || blocked() || !(save.v36 && save.v36.news39)) return; var A = areaAt(px).id; if (A !== 'hilo' && A !== 'puna') return;   // after the v3.9 Wardrobe note
  ZWG.newsT = (ZWG.newsT || 0) + (dt || 0); if (ZWG.newsT < 6) return; v.news = true; persist(); roosterSay((V40.rooster || {}).news || 'New in Hilo: the Zero-Waste Center!', true, true);
});
zwPilesShow(); zwVisuals();

/* ---- v4.0 no tree grows through a building ---- */
// The forests are scattered before some buildings went up (the Hilo Moa Gym, the Zero-Waste Center, ...). Now that every building
// is standing, any forest tree whose trunk is inside a building's footprint (plus a little room) is taken out.
var CLEARINGS = [];   // v4.1: open lawns and yards (circles) where no forest tree stands either
function treesOutOfBuildings() {
  var B = colliders.filter(function (c) { return (c.hw || 0) >= 3 && (c.hd || 0) >= 3 && c._gy == null; }), zero = new THREE.Matrix4(), touched = [], n = 0;
  zero.makeScale(0, 0, 0);
  FOREST_POS.forEach(function (T) {
    if (T.gone || !T.crown) return;
    var inClear = CLEARINGS.some(function (q) { return dist(q.x, q.z, T.x, T.z) < q.r; });
    if (inClear) { T.gone = true; n++; T.crown.setMatrixAt(T.i, zero); T.trunk.setMatrixAt(T.i, zero); if (touched.indexOf(T.crown) < 0) touched.push(T.crown, T.trunk); if (T.bloom) { for (var bb = 0; bb < 3; bb++) T.bloom.setMatrixAt(T.b0 + bb, zero); if (touched.indexOf(T.bloom) < 0) touched.push(T.bloom); } return; }
    for (var i = 0; i < B.length; i++) {
      var c = B[i]; if (Math.abs(c.x - T.x) > 80 || Math.abs(c.z - T.z) > 80) continue;
      var R = rightOf(c.face || 0), F = fwdOf(c.face || 0), dx = T.x - c.x, dz = T.z - c.z, u = Math.abs(dx * R.x + dz * R.z), w = Math.abs(dx * F.x + dz * F.z);
      if (u < c.hw + 3 && w < c.hd + 3) {
        T.gone = true; n++; T.crown.setMatrixAt(T.i, zero); T.trunk.setMatrixAt(T.i, zero); if (touched.indexOf(T.crown) < 0) touched.push(T.crown, T.trunk);
        if (T.bloom) { for (var b = 0; b < 3; b++) T.bloom.setMatrixAt(T.b0 + b, zero); if (touched.indexOf(T.bloom) < 0) touched.push(T.bloom); }
        break;
      }
    }
  });
  touched.forEach(function (m) { if (m.instanceMatrix) m.instanceMatrix.needsUpdate = true; });
  for (var k = FOREST_POS.length - 1; k >= 0; k--) if (FOREST_POS[k].gone) FOREST_POS.splice(k, 1);
  return n;
}
ZW.treesCleared = treesOutOfBuildings();

DEBUG_EXTRA.push({   // v4.0
  ZW: ZW, ZWG: ZWG, ch7Objective: ch7Objective, zwPick: zwPick, zwEmpty: zwEmpty, zwEnter: zwEnter, zwLeave: zwLeave, zwSortOpen: zwSortOpen, zwChoose: zwChoose, zwRun: zwRun, zwUse: zwUse,
  zwReactorOpen: zwReactorOpen, zwGameClose: zwGameClose, zwGameTick: zwGameTick, zwMachineOpen: zwMachineOpen, zwPilesShow: zwPilesShow, zwVisuals: zwVisuals, zwCleanedN: zwCleanedN, zwRanN: zwRanN, zwUsedN: zwUsedN,
  actTarget: function () { var t = findTarget(); if (!t) return null; if (t.locked) return 'locked:' + t.type; act(t); return t.type; }, treesOutOfBuildings: treesOutOfBuildings,
  zwState: function () { var v = save.v40; return JSON.parse(JSON.stringify(v)); }, zwCurItem: function () { var it = ZWG.items[ZWG.i]; return it ? { n: it.n, k: it.k } : null; }
});
