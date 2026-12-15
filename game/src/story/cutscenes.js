/* ============================== STORY & CUTSCENES ============================== */
function setStep(n) {
  save.story.step = n; persist(); refreshHUD();
  var o = objective(); if (o) { toast(o.toast || 'New objective', true); logMsg('goal', o.toast || 'New objective', o.text); }
}
function talk(id) {
  if (v26Talk(id)) return;   // v2.6 Aunty Clarke in every community
  if (v25Talk(id)) return;   // v2.5 kupuna, Kumu Hōkū, Coach Kimo
  var st = save.story.step, L = (STORY && STORY.lines[id]) || {};
  var swl = stewLine(id); if (swl && !needsTalk(id)) { save.stewHeard[id] = save.stewTier | 0; persist(); return say(id, swl); }   // v2.0: people notice the forest coming back
  if (LORE.storytellers[id] && id !== 'kupuna') return say(id, loreHint(LORE.storytellers[id], npcs[id]));   // v2.2 storytellers
  if (id === 'archivist') { if (st === 0 && save.rr.length >= 2) return talkScene(id, 'afterReading', function () { setStep(1); }); return say(id, st === 0 ? L.before : L.after); }
  if (id === 'kupuna') {
    if (st === 1) {   // v1.7: the kupuna talks about Faith only once the beetles' green waste pile is bagged
      if (save.crb.bagged) return talkScene(id, 'kupuna', function () { setStep(2); });
      if (!save.story.kupunaAsk) return talkScene(id, 'kupunaBeetles', function () { save.story.kupunaAsk = true; persist(); refreshHUD(); toast('New objective'); });
      return say(id, crbWon() ? L.pile : L.beetles);
    }
    if (st >= 2 && markers.some(function (m) { return m.area === 'puna' && !loreOpen(m); })) return say(id, loreHint('puna', npcs.kupuna));   // v2.2: the kupuna knows where the story stones are
    return say(id, st < 1 ? L.before : L.after);
  }
  if (id === 'faith') { if (st === 2) return talkScene(id, 'faith', function () { setStep(3); }); return say(id, st < 2 ? L.before : L.after); }
  if (id === 'kumu') return enterKula();
  if (id === 'jahrun') { if (st === 4) return talkScene(id, 'jahrun', function () { setStep(5); }); return openShop('golden'); }
  if (id === 'savy') { if (!save.sights.savy) { save.sights.savy = true; persist(); return say(id, L.after); } return openMenu('studio'); }
  if (id === 'mason') return talkMason();
  if (id === 'noe') return talkNoe();
  if (id === 'mariell' || id === 'mahi') return talkHula(id);
  if (id === 'kinsley') return talkKins();   // v2.3
  if (id === 'kalani') return talkKalani();   // v2.3 Chapter 4
  if (id === 'connor') { if (!save.zip.met) return talkScene(id, 'zipMeet', function () { save.zip.met = true; persist(); startZip(); }); return say(id, save.zip.best >= 3 ? L.done : L.after); }
}
function needsTalk(id) {
  var st = save.story.step;
  if (v25NeedsTalk(id) || v26NeedsTalk(id)) return true;   // v2.5, v2.6
  return (id === 'archivist' && st === 0 && save.rr.length >= 2) || (id === 'kupuna' && st === 1 && (!save.story.kupunaAsk || save.crb.bagged)) || (id === 'faith' && st === 2) || (id === 'kumu' && !save.kumuMet) || (id === 'jahrun' && st === 4) ||
         (id === 'mason' && !save.mason.met) || (id === 'noe' && (!save.kauhale.met || (save.kauhale.built >= KH.homes && !save.kauhale.done) || (save.kauhale.done && save.story.step === 10))) || (id === 'connor' && !save.zip.met) || (id === 'kinsley' && !save.kins.met && !isNight()) || (id === 'kalani' && !save.ch4.met) || ((id === 'mariell' || id === 'mahi') && (!save.hula.met || (save.hula.opened && !save.lei.got)));
}
// Stand Iziah and the NPC face to face before a conversation
function faceOff(id) {
  var n = npcs[id], d = dist(px, pz, n.x, n.z);
  if (d > 4.5 || d < 2) {
    var ux = d > 0.5 ? (px - n.x) / d : Math.sin(n.face), uz = d > 0.5 ? (pz - n.z) / d : Math.cos(n.face), nx = n.x + ux * 3.2, nz = n.z + uz * 3.2;
    if (walkable(nx, nz)) { px = nx; pz = nz; }
  }
  heading = Math.atan2(n.x - px, n.z - pz); n.face = Math.atan2(px - n.x, pz - n.z); placePlayer();
}
function talkScene(npcId, csId, done) { faceOff(npcId); playCutscene(csId, done, npcId); }
function say(npcId, text) {
  if (!text) return; faceOff(npcId);
  playShots([{ cam: { at: 'npc', from: [1.4, 2.6, 6.4], to: [1.2, 2.4, 5.6], look: [0, 2.1, 0], dur: 1.6 }, who: npcs[npcId].def.name, text: text }], null, npcId, 'line');
}

var cs = null;
function playCutscene(id, done, npcId) {
  var shots = STORY && STORY.cutscenes[id];
  if (!shots) { if (done) done(); return; }
  save.story.seen[id] = true; persist();
  playShots(shots, done, npcId, id);
}
function playShots(shots, done, npcId, id) {
  hOff = 0; vy = 0; anim.air = false;
  cs = { id: id, shots: shots, i: -1, done: done, npc: npcId ? npcs[npcId] : null, npcId: npcId && npcs[npcId] ? npcId : null, t: 0, hold: 0, cam: null };
  cs.ran = {}; cs.replay = id === 'replay';
  if (!cs.replay && shots.some(function (q) { return q.text || q.title; })) { var sk = 's' + (++sceneSeq); sceneMap[sk] = { id: id, shots: shots, npcId: cs.npcId }; sceneKeys.push(sk); if (sceneKeys.length > 12) delete sceneMap[sceneKeys.shift()]; cs.key = sk; }   // v2.7: kept for Replay
  hideShaka();
  keys = {}; touch.act = false; prog = 0; holdObj = null;
  if (document.exitPointerLock) document.exitPointerLock();
  document.body.classList.add('cutscene'); $('cs').style.display = 'block';
  setTimeout(function () { $('cs').classList.add('on'); }, 20);
  nextShot();
}
function anchorFrame(a) {
  if (a === 'player') return { x: px, z: pz, y: groundY(px, pz), a: heading };
  if (a === 'npc' && cs && cs.npc) { var n = cs.npc; return { x: n.x, z: n.z, y: groundY(n.x, n.z), a: Math.atan2(px - n.x, pz - n.z) }; }
  if (a === 'convo' && cs && cs.npc) { var m = cs.npc, mx = (px + m.x) / 2, mz = (pz + m.z) / 2; return { x: mx, z: mz, y: groundY(mx, mz), a: Math.atan2(m.x - px, m.z - pz) + Math.PI / 2 }; }
  var p = PLACES[a]; if (p) return { x: p.x, z: p.z, y: p.y0 != null ? p.y0 : groundY(p.x, p.z), a: p.face };
  return { x: px, z: pz, y: groundY(px, pz), a: heading };
}
function framePoint(F, o) { var f = fwdOf(F.a), r = rightOf(F.a); return { x: F.x + r.x * o[0] + f.x * o[2], y: F.y + o[1], z: F.z + r.z * o[0] + f.z * o[2] }; }
function nextShot() {
  if (!cs) return;
  cs.i++;
  if (cs.i >= cs.shots.length) { endCutscene(); return; }
  var s = cs.shots[cs.i]; cs.t = 0;
  if (s.do && !cs.ran[cs.i]) { cs.ran[cs.i] = 1; runAction(s.do); }   // v2.7: a line read again never repeats its action
  if (!cs) return;
  if (s.dance !== undefined) cs.dance = !!s.dance;
  if (s.cam) { var F = anchorFrame(s.cam.at); cs.cam = { from: framePoint(F, s.cam.from), to: framePoint(F, s.cam.to || s.cam.from), look: framePoint(F, s.cam.look || [0, 1.8, 0]), dur: s.cam.dur || 2 }; }
  if (s.fade === 'out') $('cs-fade').classList.add('black'); else if (s.fade === 'in') $('cs-fade').classList.remove('black');
  var tc = $('cs-title');
  if (s.title) { tc.querySelector('.t').textContent = s.title; tc.querySelector('.s').textContent = s.sub || ''; tc.classList.add('show'); } else tc.classList.remove('show');
  var dl = $('cs-dlg');
  if (s.text) { dl.querySelector('.who').textContent = s.who || ''; dl.classList.toggle('narr', !s.who); dl.querySelector('.txt').textContent = s.text; dl.classList.add('show'); speakLine(s.text, s.who || ''); }   // v2.2 voices
  if (!cs.replay && !cs.seenI) cs.seenI = {};
  if (!cs.replay && !cs.seenI[cs.i]) { cs.seenI[cs.i] = 1; if (s.title) logMsg('title', '', s.title + (s.sub ? ' · ' + s.sub : ''), cs.key); if (s.text) logMsg('line', s.who || '', s.text, cs.key); }   // v2.7 Messages
  var bk = $('cs-back'); if (bk) bk.hidden = !s.text || prevTextShot() < 0;
  else dl.classList.remove('show');
  cs.hold = s.text && s.wait == null ? Infinity : (s.wait != null ? s.wait : (s.fade ? 0.9 : (s.cam ? s.cam.dur || 2 : 1.5)));   // text waits for a tap unless the shot sets its own wait
}
function stepCutscene(dt) {
  if (!cs) return;
  cs.t += dt;
  if (cs.cam) {
    var c = cs.cam, k = smooth(cs.t / c.dur), x = c.from.x + (c.to.x - c.from.x) * k, z = c.from.z + (c.to.z - c.from.z) * k;
    var y = Math.max(c.from.y + (c.to.y - c.from.y) * k, groundY(x, z) + 0.8);
    setCam(x, y, z, c.look.x, c.look.y, c.look.z);
  }
  if (cs.t >= cs.hold) nextShot();
}
function advanceCutscene() {
  if (!cs) return; var s = cs.shots[cs.i];
  if (s && cs.t > (s.text ? 0.3 : 0.6)) nextShot();
}
function prevTextShot() { if (!cs) return -1; for (var j = cs.i - 1; j >= 0; j--) if (cs.shots[j].text) return j; return -1; }
function backCutscene() {   // v2.7: read the line before again (its camera too; its action has already run)
  var j = prevTextShot(); if (j < 0) return false; cs.i = j - 1; nextShot(); return true;
}
function skipCutscene() {
  if (!cs) return;
  for (var j = cs.i + 1; j < cs.shots.length; j++) if (cs.shots[j].do && !cs.ran[j]) { cs.ran[j] = 1; runAction(cs.shots[j].do); }
  endCutscene();
}
function endCutscene() {
  var d = cs && cs.done, who = cs && !cs.replay && cs.npcId; cs = null; manoExit.on = false; stopSpeaking();
  var el = $('cs'); el.classList.remove('on'); el.style.display = 'none';
  $('cs-fade').classList.remove('black'); $('cs-title').classList.remove('show'); $('cs-dlg').classList.remove('show');
  document.body.classList.remove('cutscene');
  Object.keys(npcs).forEach(function (k) { npcs[k].face = npcs[k].home; });
  yaw = heading + Math.PI; pitch = 0.35; persist(); refreshHUD();
  if (d) d();
  if (who) offerShaka(who);   // v1.6: after every conversation, the option to give a shaka
}
function runAction(name) {
  if (ch4Action(name)) return;   // v2.3 Chapter 4
  if (name === 'unlockHilo') { save.story.hilo = true; if (gateBar) gateBar.visible = false; persist(); }
  else if (name === 'toHilo') teleport(PLACES.hiloArrive);
  else if (name === 'toPuna') { var g = PLACES.hiloRoad, q = at(g, 0, 10); teleport({ x: q.x, z: q.z, face: g.face }); }
  else if (name === 'toHonokaa') teleport(PLACES.honArrive);
  else if (name === 'toHiloFrom19') { var hb = PLACES.hiloBus19, hq = at(hb, 0, 3); teleport({ x: hq.x, z: hq.z, face: hb.face }); }
  else if (name === 'chapterComplete') { if (!save.story.chapterDone) { save.story.chapterDone = true; save.coins += 50; persist(); toast('Chapter 1 complete! +50 KC'); } }
  else if (name === 'toVolcano') teleport(PLACES.volArrive);
  else if (name === 'toHiloFrom11') { var b11 = PLACES.hiloBus11, q11 = at(b11, 0, 3); teleport({ x: q11.x, z: q11.z, face: b11.face }); }
  else if (name === 'chapter2Complete') { if (!save.story.ch2Done) { save.story.ch2Done = true; save.coins += 75; save.trust = clamp(save.trust + 10, 0, 100); persist(); toast('Chapter 2 complete! +75 KC'); } if (save.story.step < 10) setStep(10); }
  else if (name === 'restClock') restClock();
  else if (name === 'chapter3Complete') { if (!save.story.ch3Done) { save.story.ch3Done = true; save.coins += VC.doneKC; save.trust = clamp(save.trust + VC.doneTrust, 0, 100); persist(); toast('Chapter 3 complete! +' + VC.doneKC + ' KC'); } if (save.story.step < 14) setStep(14); }
  else if (name === 'giveId') { if (!save.khpaId) { save.khpaId = true; save.silver = Math.max(0, (save.silver | 0) - 1); if (save.v52) save.v52.idSilver = 1; persist(); refreshHUD(); toast('Paid one silver coin: KHPA ID issued (in the game). Keep the other for your Motor Vehicle Operator\'s Certificate.'); } }
  else if (name === 'manoExit') { manoExit.on = true; manoExit.t0 = null; }   // v2.0
  else if (name === 'manoGone') { manoExit.on = false; }
  else if (name === 'giveSilver') { if (!save.silverGot) { save.silverGot = true; save.silver = (save.silver | 0) + 2; persist(); refreshHUD(); toast('The kupuna gave you two silver coins. They pay for your KHPA bus pass at the office in Hilo.'); } }   // v2.0
  else if (name === 'eruptNote') { save.erupt.seen = true; persist(); if (!save.notes.eruption) pendingNote = 'eruption'; if (!save.erupt.run || save.erupt.run === 'none') { startEruptRun(ERUPT.runSecs || 150); roosterSay(RT.eruptRun); } }   // v1.9: the eruption run
  else if (name === 'fellTree') fellTree();
  else if (name === 'millTree') millTree();
  else if (name === 'buildHula') buildHula();
  else if (name === 'openHula') openHula();
  else if (name === 'giveLei') { save.lei.got = true; applyLei(); persist(); }
  else if (name === 'offerLei') { save.lei.offered = true; applyLei(); persist(); }
}
$('cs').addEventListener('pointerdown', function (e) { if (e.target.id === 'cs-skip' || e.target.id === 'cs-back') return; e.preventDefault(); advanceCutscene(); });
$('cs-back').addEventListener('click', function (e) { e.stopPropagation(); backCutscene(); });
$('cs-skip').addEventListener('click', function (e) { e.stopPropagation(); skipCutscene(); });

$('start').addEventListener('click', function () {
  closeOverlay('title');
  if (STORY && !save.story.seen.intro) playCutscene('intro', function () { playCutscene('roosterJoin'); });
  else if (STORY && !save.story.seen.roosterJoin) playCutscene('roosterJoin');
  else if (!touch.on && canvas.requestPointerLock) canvas.requestPointerLock();
});

