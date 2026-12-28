/* ============================== v5.6 CREW MISSIONS and PLAY WITH FRIENDS ============================== */
// Solo's ask: friends weren't playing together, so make Crew HQ better. Two parts:
// 1. Play with friends: a button in the Bag and on the start screen that opens Crew HQ at the Crew Room, and a 3-step checklist
//    at the top of the Crew Room (a parent's okay, a crew nickname, a room code) that shows what is still missing.
// 2. Crew missions: in a crew room, the whole room works on one shared goal (meet up in one town, send shakas, earn KC, pull
//    albizia, catch coquí). Everyone's part adds up on everyone's screen; a finished mission pays 5 KC (the first 3 a day) and the
//    Crew Team badge, then the next mission starts. Anyone can skip a mission. Only counts go over the room (event 'cm': the
//    mission number and my count); nothing is stored online, and nicknames stay the only names.
var CM_LIST = [
  { id: 'meet', name: 'Crew meet-up', text: 'Get everyone in the room to the same town.' },
  { id: 'shaka', name: 'Shaka circle', text: 'Send 8 shakas between you.', goal: 8 },
  { id: 'coins', name: 'Work together', text: 'Earn 60 KC between you: jobs, games, anything.', goal: 60 },
  { id: 'albizia', name: 'Albizia sweep', text: 'Pull 6 albizia saplings between you.', goal: 6 },
  { id: 'coqui', name: 'Coquí Patrol', text: 'Catch 6 coquí between you (they come out after dark).', goal: 6 },
  { id: 'capo', name: 'Capoeira crew', text: "Free 12 people in Ras Randy's Capoeira between you. Two can play on one device, one as Eugene.", goal: 12 }];   // v5.8
var CM = { k: 0, mine: 0, peers: {}, done: {}, code: '', sendT: 0, checkT: 0, coins: null, next: 0, el: null };
function cmSave() { save.v55 = save.v55 || {}; var v = save.v55; v.cm = v.cm || { day: '', paid: 0, done: 0 }; if (v.cm.day !== localDay()) { v.cm.day = localDay(); v.cm.paid = 0; } return v.cm; }
function cmHash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; }
function cmMission(k) { return CM_LIST[(cmHash(room.code || 'x') + (k == null ? CM.k : k)) % CM_LIST.length]; }
function cmReset() { CM.k = 0; CM.mine = 0; CM.peers = {}; CM.done = {}; CM.code = room.code; CM.coins = save.coins | 0; CM.freed = null; CM.next = 0; }
function cmCrew() { return room.list.filter(function (m) { return m.id !== room.id; }); }
function cmTotal() {
  var t = CM.mine; cmCrew().forEach(function (m) { var c = CM.peers[m.id]; if (c && c.k === CM.k) t += c.n; }); return t;
}
function cmMeet() {   // the meet-up: everyone in the room (two or more) in my town
  var crew = cmCrew(); if (!crew.length) return false; var A = areaAt(px).id;
  return crew.every(function (m) { var p = room.peers[m.id]; return p && p.has && p.a === A; });
}
function cmProgress() { var M = cmMission(); if (M.id === 'meet') { var crew = cmCrew(), A = areaAt(px).id, n = 1 + crew.filter(function (m) { var p = room.peers[m.id]; return p && p.has && p.a === A; }).length; return { n: n, goal: crew.length + 1 }; } return { n: Math.min(cmTotal(), M.goal), goal: M.goal }; }
function cmSend() { CM.sendT = 0; roomSend('cm', { k: CM.k, n: CM.mine }); }
function cmAdd(kind, n) {   // my part of the current mission
  if (!room.on || CM.done[CM.k] || cmMission().id !== kind || !cmCrew().length) return;
  CM.mine += n; cmSend(); cmCheck(); cmRender();
}
function cmGo(k, quiet) {   // move the room to mission k (a finished or skipped mission)
  if (k <= CM.k) return; CM.k = k; CM.mine = 0; CM.next = 0; cmSend(); cmRender();
  if (!quiet) toast('Next crew mission: ' + cmMission().name);
}
function cmCheck() {
  var M = cmMission(), p = cmProgress(); if (CM.done[CM.k]) return;
  if (M.id === 'meet' ? !cmMeet() : p.n < p.goal) return;
  CM.done[CM.k] = 1; var S = cmSave(), pay = S.paid < 3; S.done = (S.done | 0) + 1; if (pay) { S.paid++; save.coins += 5; } persist(); refreshHUD();
  toast('Crew mission done: ' + M.name + '!' + (pay ? ' +5 KC' : '')); crewBadge('crewteam'); buzz(30);
  CM.next = performance.now() + 4000; cmRender();
}
function cmTick(dt) {
  if (!room.on) { if (CM.code) { CM.code = ''; cmRender(); } return; }
  if (CM.code !== room.code) { cmReset(); cmSend(); cmRender(); }
  var c = save.coins | 0; if (CM.coins == null) CM.coins = c; var dc = c - CM.coins; CM.coins = c;
  if (dc > 0 && dc <= 60) cmAdd('coins', dc);   // a big jump is a loaded save, not earnings
  var akf = save.v44 && save.v44.akf, fr = akf ? akf.freed | 0 : 0; if (CM.freed == null) CM.freed = fr; var df = fr - CM.freed; CM.freed = fr;
  if (df > 0 && df <= 40) cmAdd('capo', df);   // v5.8 everyone freed in Ras Randy's Capoeira (both players on one device count)
  CM.sendT += dt; if (CM.sendT > 10) cmSend();   // a heartbeat, so late joiners catch up
  CM.checkT += dt; if (CM.checkT > 1) { CM.checkT = 0; cmCheck(); cmRender(); }
  if (CM.next && performance.now() > CM.next) cmGo(CM.k + 1);
}
FRAME_HOOKS.push(cmTick);
// what the room sends: someone's mission number and count
var _roomMessage56 = roomMessage; roomMessage = function (ev, p) {
  _roomMessage56(ev, p);
  if (ev !== 'cm' || !room.on || !p || p.id === room.id || !room.peers[p.id]) return;
  var k = Math.max(0, Math.min(9999, p.k | 0)), n = Math.max(0, Math.min(999, p.n | 0));
  CM.peers[p.id] = { k: k, n: n };
  if (k > CM.k) cmGo(k, false); else { cmCheck(); cmRender(); }
};
// the moments that count
var _roomDid56 = roomDid; roomDid = function (w) { _roomDid56(w); if (w === 'albizia' || w === 'coqui') cmAdd(w, 1); };
var _roomEmote56 = roomEmote; roomEmote = function (e) { var t0 = room.emoteT; _roomEmote56(e); if (e === 'shaka' && room.emoteT !== t0) cmAdd('shaka', 1); };
// on the screen: a mission line in the room strip, and a mission card in the Crew Room tab
function cmRender() {
  var bar = $('rb-cm'); if (bar) { bar.hidden = !room.on; if (room.on) { var M = cmMission(), p = cmProgress(), d = CM.done[CM.k];
    $('rb-cm-t').textContent = (d ? '✓ ' : '') + M.name + ': ' + p.n + ' of ' + p.goal; $('rb-cm-f').style.width = Math.round(Math.min(1, p.n / p.goal) * 100) + '%'; } }
  var card = $('rm-cm'); if (!card || !room.on) return; var M2 = cmMission(), p2 = cmProgress(), d2 = CM.done[CM.k];
  $('rm-cm-name').textContent = (d2 ? 'Done! ' : '') + M2.name; $('rm-cm-text').textContent = d2 ? 'Nice work, crew. The next mission starts in a moment.' : M2.text;
  $('rm-cm-n').textContent = p2.n + ' of ' + p2.goal; $('rm-cm-f').style.width = Math.round(Math.min(1, p2.n / p2.goal) * 100) + '%';
  var who = [], me = safeNick(save.crew.nick); if (M2.id !== 'meet') { if (CM.mine) who.push(me + ' ' + CM.mine); cmCrew().forEach(function (m) { var c = CM.peers[m.id]; if (c && c.k === CM.k && c.n) who.push(m.nick + ' ' + c.n); }); }
  $('rm-cm-who').textContent = M2.id === 'meet' ? (cmCrew().length ? 'Use “Over here” to show where you are.' : 'Waiting for your crew to join.') : who.length ? 'Helped: ' + who.join(' · ') : cmCrew().length ? 'Nobody has helped yet. Go!' : 'Waiting for your crew to join.';
  $('rm-cm-skip').disabled = !!d2; $('rm-cm-play').hidden = M2.id !== 'capo' || !!d2;
}
var _renderRoom56 = renderRoom; renderRoom = function () { _renderRoom56(); cmRender(); pwfRender(); };
var _renderRoomBar56 = renderRoomBar; renderRoomBar = function () { _renderRoomBar56(); cmRender(); };
(function cmBuild() {   // the mission card goes above the player list; the room strip gets a mission line
  var rmIn = $('rm-in'), list = $('rm-list'); if (rmIn && list) {
    var card = document.createElement('div'); card.className = 'hq-step-card cm-card'; card.id = 'rm-cm';
    card.innerHTML = '<h3>Crew mission</h3><p class="cm-name" id="rm-cm-name"></p><p id="rm-cm-text"></p>' +
      '<div class="cm-bar" role="progressbar" aria-labelledby="rm-cm-n"><i id="rm-cm-f"></i></div><p class="cm-n" id="rm-cm-n"></p><p class="hint" id="rm-cm-who"></p>' +
      '<div class="actions" style="justify-content:flex-start"><button id="rm-cm-play" class="btn" type="button" hidden>Play Capoeira with Eugene</button><button id="rm-cm-skip" class="btn alt" type="button">Skip to the next mission</button></div>';
    var h = list.previousElementSibling; rmIn.insertBefore(card, h && h.tagName === 'H3' ? h : list);
    $('rm-cm-play').addEventListener('click', function () { closeOverlay('crew'); setTimeout(function () { akfOpen(null, 2); }, 60); });   // v5.8 two players right away, as Eugene
    $('rm-cm-skip').addEventListener('click', function () { if (room.on && !CM.done[CM.k]) { toast('Skipped: ' + cmMission().name); cmGo(CM.k + 1); } });
  }
  var rb = $('room-bar'); if (rb) {
    var line = document.createElement('button'); line.type = 'button'; line.id = 'rb-cm'; line.className = 'rb-cm'; line.hidden = true;
    line.innerHTML = '<span id="rb-cm-t"></span><span class="cm-bar"><i id="rb-cm-f"></i></span>'; line.addEventListener('click', function () { openCrew('room'); });
    var em = rb.querySelector('.rb-emotes'); rb.insertBefore(line, em);
  }
})();

/* ---- Play with friends: the front door and the 3-step checklist ---- */
var pwfWant = false;   // Play with friends on the start screen: open the Crew Room once the opening scene is over
function pwfOpen() { if (!started) return; pwfWant = false; openCrew('room'); }
FRAME_HOOKS.push(function () { if (pwfWant && started && !cs && !blocked()) pwfOpen(); });
function pwfSteps() {
  var N = roomNet(), typed = N && $('rm-code') ? N.cleanCode($('rm-code').value) : '';
  return [{ id: 'ok', done: room.allowed, t: 'A parent or guardian says okay', how: 'Ask a grown-up to tick the box below.' },
    { id: 'nick', done: !!save.crew.nick && !looksPersonal(save.crew.nick), t: 'You have a crew nickname', how: 'Make one up on your Crew Card. Not your real name.' },
    { id: 'code', done: room.on || !!typed || !!room.made, t: 'You have a room code', how: 'Get it from your crew lead, or a grown-up makes one below.' }];
}
function pwfRender() {
  var box = $('rm-pwf'); if (!box) return; box.hidden = room.on; if (room.on) return;
  var ul = $('rm-pwf-list'); ul.innerHTML = ''; var steps = pwfSteps(), left = 0;
  steps.forEach(function (s, i) {
    var li = document.createElement('li'); li.className = s.done ? 'ok' : ''; if (!s.done) left++;
    var mark = document.createElement('span'); mark.className = 'pwf-mark'; mark.setAttribute('aria-hidden', 'true'); mark.textContent = s.done ? '✓' : String(i + 1);
    var txt = document.createElement('span'); txt.innerHTML = '<b></b><small></small>'; txt.firstChild.textContent = s.t; txt.lastChild.textContent = s.done ? 'Done' : s.how;
    li.appendChild(mark); li.appendChild(txt);
    if (!s.done && s.id === 'nick') { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn alt'; b.textContent = 'Make my nickname'; b.addEventListener('click', function () { setCrewTab('card'); $('hq-nick').focus(); }); li.appendChild(b); }
    if (!s.done && s.id === 'ok') { var b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'btn alt'; b2.textContent = 'Show the parent box'; b2.addEventListener('click', function () { var c = $('rm-allow'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'center' }); if (c) c.focus(); }); li.appendChild(b2); }
    if (!s.done && s.id === 'code' && room.allowed) { var b3 = document.createElement('button'); b3.type = 'button'; b3.className = 'btn alt'; b3.textContent = 'Type the code'; b3.addEventListener('click', function () { var c = $('rm-code'); if (c) c.focus(); }); li.appendChild(b3); }
    ul.appendChild(li);
  });
  $('rm-pwf-sum').textContent = left ? left + (left === 1 ? ' step left' : ' steps left') + ' to play with friends.' : 'All set! Tap Join room.';
  $('rm-pwf-online').hidden = !roomFramed;
}
(function pwfBuild() {
  var room0 = $('cp-room'); if (room0) {
    var box = document.createElement('div'); box.className = 'hq-step-card pwf'; box.id = 'rm-pwf';
    box.innerHTML = '<h3>Play with friends</h3><p id="rm-pwf-sum" role="status"></p><ol class="pwf-list" id="rm-pwf-list"></ol>' +
      '<p class="crew-msg bad" id="rm-pwf-online" hidden>Crew rooms only go online when the game is opened on KHPA.io, not in a preview.</p>';
    room0.insertBefore(box, room0.firstChild);
    var code = $('rm-code'); if (code) code.addEventListener('input', pwfRender);
    var allow = $('rm-allow'); if (allow) allow.addEventListener('change', pwfRender);
  }
  var bag = $('bag-crew'); if (bag && bag.parentNode) { var b = document.createElement('button'); b.type = 'button'; b.id = 'bag-friends'; b.className = 'btn'; b.textContent = 'Play with friends'; b.addEventListener('click', function () { openCrew('room'); }); bag.parentNode.insertBefore(b, bag.nextSibling); }
  var st = $('start'); if (st && st.parentNode) { var s2 = document.createElement('button'); s2.type = 'button'; s2.id = 'start-friends'; s2.className = 'btn'; s2.textContent = 'Play with friends';
    s2.addEventListener('click', function () { pwfWant = true; st.click(); }); st.parentNode.appendChild(s2); }
})();
var _setCrewTab56 = setCrewTab; setCrewTab = function (t) { _setCrewTab56(t); if (t === 'room') pwfRender(); };
DEBUG_EXTRA.push({ CM: CM, cmMission: cmMission, cmProgress: cmProgress, cmAdd: cmAdd, cmGo: cmGo, pwfSteps: pwfSteps, pwfOpen: pwfOpen });

/* ---- v5.7 invite links: "Copy invite link" sends a khpa.io link with the room code; opening it fills the code in ---- */
// The link only fills in the code and opens the Crew Room. The parent's okay, the nickname and the Join tap stay the same.
// It always points at khpa.io, so a link copied in a preview (where rooms can't go online) still works for friends.
var JOIN_HOST = 'https://khpa.io/game/puna.html';
function joinLink(code) { var N = roomNet(); return JOIN_HOST + '?room=' + (N ? N.show(code) : code); }
function joinInvite(code) { return 'Join our crew in Explore the ʻĀina! Tap this link, then tap Join room: ' + joinLink(code) + '  (Room code ' + (roomNet() ? roomNet().show(code) : code) + ')'; }
var joinWant = '';
(function joinRead() {   // ?room=K7M-2QX in the address
  try { var m = /[?&]room=([A-Za-z0-9-]{6,8})(?:&|$)/.exec(location.search || ''); if (m) joinWant = m[1]; } catch (e) {}
})();
function joinFill() {
  var N = roomNet(), c = N && N.cleanCode(joinWant); joinWant = ''; if (!c) return;   // a code that isn't a real room code is ignored
  var box = $('rm-code'); if (box) box.value = N.show(c);
  openCrew('room');
  roomMsg(room.allowed ? 'Your crew sent you room ' + N.show(c) + '. Tap Join room.' : 'Your crew sent you room ' + N.show(c) + '. A parent or guardian needs to say okay first.');
  pwfRender();
}
FRAME_HOOKS.push(function () { if (joinWant && started && !cs && !blocked()) joinFill(); });
(function joinBuild() {
  var copy = $('rm-made-copy'); if (copy) {   // the grown-up's invite now carries a link (replaces the old text-only copy)
    var fresh = copy.cloneNode ? copy.cloneNode(true) : null;
    if (fresh && copy.parentNode && copy.parentNode.replaceChild) { copy.parentNode.replaceChild(fresh, copy); copy = fresh; }
    copy.textContent = 'Copy invite link';
    copy.addEventListener('click', function () { if (room.made) copyText(joinInvite(room.made), 'rm-msg', 'Copied! Paste it in a text to your crew.'); });
  }
  var leave = $('rm-leave'); if (leave && leave.parentNode) {   // anyone in a room can invite one more
    var b = document.createElement('button'); b.type = 'button'; b.id = 'rm-in-copy'; b.className = 'btn'; b.textContent = 'Copy invite link';
    b.addEventListener('click', function () { if (room.on) copyText(joinInvite(room.code), 'rm-msg', 'Copied! Paste it in a text to your crew.'); });
    leave.parentNode.insertBefore(b, leave);
  }
})();
DEBUG_EXTRA.push({ joinLink: joinLink, joinInvite: joinInvite, joinFill: joinFill, joinWant: function () { return joinWant; } });
