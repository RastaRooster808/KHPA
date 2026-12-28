/* ============================== v6.0 CAPOEIRA ONLINE: Ras Randy and Eugene, each on their own device ============================== */
// In a crew room, each crew mate's line has a Capoeira button. Whoever asks plays Ras Randy and whoever says yes plays Eugene. Like
// Moa Fight online: the ask and the answer go over the crew room (CrewNet event 'cap'), the match gets its own two-player channel
// ('K' + the match id), and both games run the match while only button presses travel (african-kung-fu.js, lockstep). Nicknames
// only; the parent okay and the nickname are already needed to be in a crew room. One stage (Babylon Gate) for now.
var capNet = { ask: null, inv: null, bid: '', foe: '', side: 0, conn: null };
function capVer() { return window.AfricanKungFu ? String(AfricanKungFu.NETV || 'x') : 'x'; }   // both games must play by the same rules
function capBtn(m) {
  var b = document.createElement('button'); b.type = 'button'; b.className = 'btn alt rm-cap'; b.textContent = 'Capoeira';
  b.setAttribute('aria-label', 'Ask ' + m.nick + ' to play Ras Randy\'s Capoeira together online (you are Ras Randy, ' + m.nick + ' is Eugene)');
  b.addEventListener('click', function () { capAsk(m.id); }); return b;
}
function capBusy() { var el = $('moa-invite'); return !el || !el.hidden || (window.AfricanKungFu && AfricanKungFu.isOpen()) || (window.MoaBattle && MoaBattle.isOpen()) || (typeof mfOpen === 'function' && mfOpen()); }
function capAsk(id) {
  if (!room.on || !room.peers[id] || !window.AfricanKungFu || !AfricanKungFu.NETV) { toast('Ras Randy\'s Capoeira did not load. Try reloading the page.'); return; }
  var t = performance.now(); if (capNet.ask && t - capNet.ask.t < 8000) { toast('Waiting for an answer…'); return; }
  var bid = Math.random().toString(36).slice(2, 10), diff = save.v44 && save.v44.akf && save.v44.akf.diff in { easy: 1, normal: 1, hard: 1 } ? save.v44.akf.diff : 'normal';
  capNet.ask = { to: id, bid: bid, t: t, diff: diff };
  roomSend('cap', { k: 'ask', to: id, bid: bid, ver: capVer(), diff: diff }); toast('You asked ' + room.peers[id].nick + ' to play Capoeira together. You\'ll be Ras Randy.');
}
function capInvite(q, p) {
  if (capBusy() || p.ver !== capVer() || cs) { roomSend('cap', { k: 'no', to: p.id, bid: p.bid, why: p.ver !== capVer() ? 'ver' : 'busy' }); return; }
  invKind = 'cap'; capNet.inv = { from: p.id, bid: p.bid, diff: { easy: 1, normal: 1, hard: 1 }[p.diff] ? p.diff : 'normal' };
  $('moa-inv-t').textContent = q.nick + ' wants to play Ras Randy\'s Capoeira together! You\'ll be Eugene.'; $('moa-inv-yes').textContent = 'Play!';
  $('moa-invite').hidden = false; setTimeout(function () { $('moa-inv-yes').focus(); }, 30);
  clearTimeout(capNet.invT); capNet.invT = setTimeout(function () { if (capNet.inv && capNet.inv.bid === p.bid) capAnswer(false); }, 20000);
}
function capAnswer(yes) {
  var I = capNet.inv; $('moa-invite').hidden = true; $('moa-inv-yes').textContent = 'Battle!'; capNet.inv = null; invKind = 'moa'; if (!I || !room.on) return;
  if (!yes) { roomSend('cap', { k: 'no', to: I.from, bid: I.bid }); return; }
  var seed = (Math.random() * 2147483647) | 0; roomSend('cap', { k: 'yes', to: I.from, bid: I.bid, ver: capVer(), seed: seed });
  capStart(I.from, I.bid, 1, seed, I.diff);
}
var _moaAnswer60 = moaAnswer; moaAnswer = function (yes) { if (invKind === 'cap') return capAnswer(yes); return _moaAnswer60(yes); };
var _moaInvite60 = moaInvite; moaInvite = function (q, p) { if (capNet.inv) { roomSend('moa', { k: 'no', to: p.id, bid: p.bid }); return; } _moaInvite60(q, p); };
function capStart(foeId, bid, side, seed, diff) {
  var q = room.peers[foeId], N = roomNet(); if (!q || !window.AfricanKungFu || !N) return;
  capNet.bid = bid; capNet.foe = foeId; capNet.side = side; keys = {}; if (document.exitPointerLock) document.exitPointerLock();
  var nick = save.crew.nick || 'You', nicks = side === 0 ? [nick, q.nick] : [q.nick, nick], early = [];
  // the match's own channel (just the two of you); messages that come before the game is ready wait a moment
  N.connect({ code: 'K' + bid, me: { id: room.id, nick: nick, color: save.crew.color || '', host: false }, onPresence: function () {}, onStatus: function () {},
    onMessage: function (ev, p) { if (ev !== 'cap' || !p || p.bid !== capNet.bid || p.id !== capNet.foe) return; if (window.AfricanKungFu) AfricanKungFu.netMsg(p); } })
    .then(function (conn) { if (capNet.bid !== bid) { conn.leave(); return; } capNet.conn = conn; early.forEach(function (m) { send(m); }); early = []; }, function () { toast('Could not reach ' + q.nick + '\'s game. Try again in a moment.'); });
  function send(msg) { if (capNet.bid !== bid) return; if (!capNet.conn) { if (early.length < 60) early.push(msg); return; } msg.to = foeId; msg.bid = bid; msg.id = room.id; try { var r = capNet.conn.send('cap', msg); if (r && r.catch) r.catch(function () {}); } catch (e) {} }
  var v = save.v44; v.akfSeen = true; persist();
  AfricanKungFu.open({ progress: v.akf, audio: gameAudio(), touch: !!IS_TOUCH, voices: !!save.voices,
    net: { side: side, seed: seed | 0, diff: diff, nicks: nicks, send: send, onEnd: function (why) { if (why === 'won') toast('Babylon Gate cleared with ' + q.nick + '!'); } },
    onChange: function () { persist(); },
    onReward: function (kc, why) { save.coins += kc; persist(); refreshHUD(); toast(why + ' · +' + kc + ' KC'); },
    onClose: function () { var c = capNet.conn; setTimeout(function () { if (c) c.leave(); }, 600); capNet.conn = null; capNet.bid = ''; capNet.foe = ''; keys = {}; persist(); refreshHUD(); } });
}
function capMessage(q, p) {
  if (p.to !== room.id || typeof p.bid !== 'string' || p.bid.length > 12) return;
  if (p.k === 'ask') capInvite(q, p);
  else if (p.k === 'yes' && capNet.ask && capNet.ask.bid === p.bid && capNet.ask.to === p.id) { var A = capNet.ask; capNet.ask = null; if (p.ver !== capVer()) { toast(q.nick + ' has a different version of the game. Both reload, then try again.'); return; } capStart(p.id, p.bid, 0, p.seed | 0, A.diff); }
  else if (p.k === 'no' && capNet.ask && capNet.ask.bid === p.bid) { capNet.ask = null; toast(p.why === 'ver' ? q.nick + ' has a different version of the game. Both reload, then try again.' : q.nick + ' says no thanks, maybe later'); }
}
var _roomMessage60 = roomMessage; roomMessage = function (ev, p) {
  if (ev === 'cap') { if (!room.on || !p || typeof p !== 'object' || p.id === room.id) return; var q = room.peers[p.id]; if (q) capMessage(q, p); return; }
  return _roomMessage60(ev, p);
};
// "Play Capoeira with your crew" on the crew mission card: points to the Capoeira button beside each crew mate's name
(function capCrewBtn() {
  var host = $('rm-cm-play'); if (!host || !host.parentNode) return;
  var b = document.createElement('button'); b.type = 'button'; b.id = 'rm-cap-crew'; b.className = 'btn'; b.textContent = 'Play Capoeira with your crew';
  b.addEventListener('click', function () {
    var first = document.querySelector('#rm-list .rm-cap');
    if (!room.on) { toast('Join a crew room first, then tap Capoeira beside a crew mate\'s name.'); return; }
    if (!first) { toast('When a crew mate joins the room, tap Capoeira beside their name.'); return; }
    first.focus(); toast('Tap Capoeira beside a crew mate\'s name. You\'ll be Ras Randy and they\'ll be Eugene, each on your own device.');
  });
  host.parentNode.insertBefore(b, host.nextSibling);
})();
DEBUG_EXTRA.push({ capNet: capNet, capAsk: capAsk, capMessage: capMessage, capAnswer: capAnswer, capStart: capStart });
