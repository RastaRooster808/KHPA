// v6.0 Capoeira online, the crew room side. Runs with plain Node (no browser): game/src/story/capoeira-online.js is loaded on its own
// into two fake games (A and B) whose crew rooms pass each 'cap' message to the other, with a stand-in for the Capoeira game.
//   node game-dev/tests/t104.js
// Checks: each crew mate's line gets a Capoeira button; asking shows the other player a Play! / No thanks question that says who
// they'll be; Play! opens the online match on both devices (the asker as Ras Randy, the other as Eugene) with the same starting
// number and difficulty; the match's presses go over its own channel to the right game only; No thanks and a different game version
// are told to the asker; a second ask while one waits is held; the invite goes away by itself; leaving closes the match channel;
// "Play Capoeira with your crew" points to the buttons. Not covered: the match itself (t103), real networking (crew-net.js).
const fs = require('fs'), vm = require('vm'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', '..', 'game', 'src', 'story', 'capoeira-online.js'), 'utf8');
const log = [], errs = []; const check = (c, k, v) => log.push([(c ? '' : 'FAILED ') + k, v]);
function el(id) {
  const e = { id, textContent: '', hidden: true, className: '', type: '', children: [], handlers: {}, parentNode: null, attrs: {},
    setAttribute(k, v) { e.attrs[k] = v; }, focus() { e.focused = true; }, addEventListener(t, f) { (e.handlers[t] = e.handlers[t] || []).push(f); },
    click() { (e.handlers.click || []).forEach(f => f({})); }, appendChild(c) { e.children.push(c); c.parentNode = e; return c; },
    insertBefore(c, ref) { const i = e.children.indexOf(ref); e.children.splice(i < 0 ? e.children.length : i, 0, c); c.parentNode = e; return c; } };
  Object.defineProperty(e, 'nextSibling', { get() { const p = e.parentNode; return p ? p.children[p.children.indexOf(e) + 1] || null : null; } });
  return e;
}
const channels = {};   // the fake match channels: code -> list of members
function game(name, myId, ver) {
  const els = {}, toasts = [], sent = [], opened = [], netIn = []; let timers = [];
  const $ = (id) => els[id] || (els[id] = el(id));
  const actions = el('actions'); const play = $('rm-cm-play'); actions.appendChild(play);
  const room = { on: true, id: myId, peers: {} };
  const AKF = { NETV: ver, open: (o) => { opened.push(o); AKF.isOpenV = true; }, isOpen: () => !!AKF.isOpenV, netMsg: (p) => netIn.push(p) };
  const N = { connect: (o) => { const ch = channels[o.code] = channels[o.code] || []; const me = { id: o.me.id, on: o.onMessage, left: false }; ch.push(me);
    return Promise.resolve({ send: (ev, p) => { ch.forEach(m => { if (m !== me && !m.left) m.on(ev, JSON.parse(JSON.stringify(p))); }); return Promise.resolve(); }, leave: () => { me.left = true; } }); } };
  const firstCap = { cap: null };
  const ctx = { $, room, toasts, save: { crew: { nick: name === 'A' ? 'Kai' : 'Lani', color: '#f00' }, v44: { akf: { diff: name === 'A' ? 'hard' : 'easy' } }, voices: false, coins: 0 },
    window: { AfricanKungFu: AKF }, AfricanKungFu: AKF, performance: { now: () => Date.now() }, Math, JSON, String, Promise, document: { createElement: () => el('button'), exitPointerLock: null, querySelector: (s) => firstCap.cap },
    toast: (t) => toasts.push(t), roomSend: (ev, p) => { p.id = myId; sent.push([ev, p]); }, roomNet: () => N, keys: {}, invKind: 'moa', cs: null, IS_TOUCH: true,
    moaAnswer: () => { ctx.moaAnswered = true; }, moaInvite: () => { ctx.moaInvited = true; }, roomMessage: () => {}, mfOpen: () => false, gameAudio: () => null,
    persist: () => {}, refreshHUD: () => {}, clearTimeout: () => {}, setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; }, DEBUG_EXTRA: [] };
  vm.createContext(ctx);
  vm.runInContext(SRC + '\n;this.__d = DEBUG_EXTRA[0]; this.__rm = function (e, p) { roomMessage(e, p); }; this.__btn = function (m) { return capBtn(m); }; this.__ans = function (y) { moaAnswer(y); };', ctx, { filename: 'capoeira-online.js (' + name + ')' });
  return { ctx, els, toasts, sent, opened, netIn, room, AKF, firstCap, timers: () => timers, clearTimers: () => { timers = []; } };
}
const tick = () => new Promise(r => setImmediate(r));
(async () => {
  try {
    const A = game('A', 'a1', 'cap1.x'), B = game('B', 'b1', 'cap1.x');
    A.room.peers.b1 = { nick: 'Lani' }; B.room.peers.a1 = { nick: 'Kai' };
    const pass = (from, to) => { const msgs = from.sent.splice(0); msgs.forEach(([ev, p]) => to.ctx.__rm(ev, p)); return msgs; };
    // the button beside a crew mate
    const btn = A.ctx.__btn({ id: 'b1', nick: 'Lani' });
    check(btn.textContent === 'Capoeira' && /Lani is Eugene/.test(btn.attrs['aria-label']), 'a Capoeira button beside each crew mate (says who is who)', btn.attrs['aria-label']);
    btn.click(); check(A.toasts.some(t => /You'll be Ras Randy/.test(t)), 'asking tells you that you\'ll be Ras Randy', A.toasts.slice(-1));
    btn.click(); check(A.toasts.slice(-1)[0] === 'Waiting for an answer…' && A.sent.length === 1, 'a second ask while one waits is held', A.sent.length);
    pass(A, B);
    check(!B.els['moa-invite'].hidden && /Kai wants to play Ras Randy's Capoeira together! You'll be Eugene\./.test(B.els['moa-inv-t'].textContent), 'the crew mate is asked, and told they\'ll be Eugene', B.els['moa-inv-t'].textContent);
    check(B.els['moa-inv-yes'].textContent === 'Play!', 'the yes button says Play!', B.els['moa-inv-yes'].textContent);
    B.ctx.__ans(true); const yes = pass(B, A);
    check(B.els['moa-invite'].hidden && B.els['moa-inv-yes'].textContent === 'Battle!', 'the question goes away and its button is put back', null);
    await tick();
    check(A.opened.length === 1 && B.opened.length === 1, 'Play! opens the online match on both devices', [A.opened.length, B.opened.length]);
    const na = A.opened[0].net, nb = B.opened[0].net;
    check(na.side === 0 && nb.side === 1, 'the asker plays Ras Randy, the other Eugene', [na.side, nb.side]);
    check(na.seed === nb.seed && na.seed === yes[0][1].seed, 'both start from the same number', [na.seed, nb.seed]);
    check(na.diff === 'hard' && nb.diff === 'hard', 'both play the asker\'s difficulty', [na.diff, nb.diff]);
    check(JSON.stringify(na.nicks) === '["Kai","Lani"]' && JSON.stringify(nb.nicks) === '["Kai","Lani"]', 'both know the two nicknames, in order', na.nicks);
    check(A.opened[0].touch === true && !A.opened[0].mode, 'the match opens straight in (no menu, no roda)', null);
    // presses over the match's own channel
    na.send({ k: 'in', f: 0, s: '0a0b', a: 7 }); nb.send({ k: 'in', f: 0, s: '0c', a: 7 }); await tick();
    check(B.netIn.length === 1 && B.netIn[0].s === '0a0b' && A.netIn.length === 1 && A.netIn[0].s === '0c', 'each game\'s presses reach the other game', [A.netIn.length, B.netIn.length]);
    const code = Object.keys(channels)[0]; check(/^K[a-z0-9]{1,12}$/.test(code), 'the match has its own channel, not the crew room', code);
    const mB = channels[code].find(m => m.id === 'b1'), mA = channels[code].find(m => m.id === 'a1'); mB.on('cap', { k: 'in', bid: 'other', id: 'a1', s: '0z' }); mA.on('cap', { k: 'in', bid: A.ctx.__d.capNet.bid, id: 'zz', s: '0z' });
    check(A.netIn.length === 1 && B.netIn.length === 1, 'messages for another match or from someone else are ignored', [A.netIn.length, B.netIn.length]);
    // leaving
    A.opened[0].onClose(); A.timers().forEach(([f]) => f());
    check(channels[code].find(m => m.id === 'a1').left && !channels[code].find(m => m.id === 'b1').left, 'leaving closes your side of the match channel', null);
    // No thanks
    const C = game('A', 'a1', 'cap1.x'), D = game('B', 'b1', 'cap1.x'); C.room.peers.b1 = { nick: 'Lani' }; D.room.peers.a1 = { nick: 'Kai' };
    C.ctx.__d.capAsk('b1'); pass(C, D); D.ctx.__ans(false); pass(D, C);
    check(C.toasts.some(t => /Lani says no thanks, maybe later/.test(t)) && C.opened.length === 0, 'No thanks is told to the asker, and nothing opens', C.toasts.slice(-1));
    // a different version of the game
    const E = game('A', 'a1', 'cap1.x'), F = game('B', 'b1', 'cap1.y'); E.room.peers.b1 = { nick: 'Lani' }; F.room.peers.a1 = { nick: 'Kai' };
    E.ctx.__d.capAsk('b1'); pass(E, F); pass(F, E);
    check(F.els['moa-invite'].hidden && E.toasts.some(t => /different version of the game\. Both reload/.test(t)), 'a different game version: both are told to reload', E.toasts.slice(-1));
    // busy: already in a game
    const G = game('A', 'a1', 'cap1.x'), H = game('B', 'b1', 'cap1.x'); G.room.peers.b1 = { nick: 'Lani' }; H.room.peers.a1 = { nick: 'Kai' }; H.AKF.isOpenV = true;
    G.ctx.__d.capAsk('b1'); pass(G, H); pass(H, G);
    check(G.toasts.some(t => /says no thanks/.test(t)) && H.els['moa-invite'].hidden, 'a crew mate already playing says no for them', G.toasts.slice(-1));
    // the invite goes away by itself after 20 seconds
    const I = game('A', 'a1', 'cap1.x'), J = game('B', 'b1', 'cap1.x'); I.room.peers.b1 = { nick: 'Lani' }; J.room.peers.a1 = { nick: 'Kai' };
    I.ctx.__d.capAsk('b1'); J.clearTimers(); pass(I, J); const t20 = J.timers().find(([f, ms]) => ms === 20000); check(!!t20, 'the question has a 20 second timer', null);
    if (t20) { t20[0](); pass(J, I); } check(J.els['moa-invite'].hidden && I.toasts.some(t => /no thanks/.test(t)), 'unanswered, it goes away and counts as no', null);
    // other invites wait while this one is open
    const K = game('B', 'b1', 'cap1.x'); K.room.peers.a1 = { nick: 'Kai' }; K.ctx.__rm('cap', { k: 'ask', to: 'b1', id: 'a1', bid: 'q1', ver: 'cap1.x', diff: 'normal' });
    K.ctx.__ans(false); check(!K.ctx.moaAnswered, 'the shared question box answers the Capoeira ask, not a moa battle', null);
    // the crew mission button
    const L = game('A', 'a1', 'cap1.x'); const crew = L.els['rm-cm-play'].nextSibling;
    check(crew && crew.textContent === 'Play Capoeira with your crew', 'the crew mission card has Play Capoeira with your crew', crew && crew.textContent);
    crew.click(); check(/When a crew mate joins the room/.test(L.toasts.slice(-1)[0]), 'with nobody to ask yet, it says to wait for a crew mate', L.toasts.slice(-1));
    const capB = el('button'); L.firstCap.cap = capB; crew.click(); check(capB.focused && /Tap Capoeira beside a crew mate's name/.test(L.toasts.slice(-1)[0]), 'with a crew mate there, it points to their Capoeira button', L.toasts.slice(-1));
    L.room.on = false; crew.click(); check(/Join a crew room first/.test(L.toasts.slice(-1)[0]), 'outside a room, it says to join one first', null);
  } catch (e) { errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')); }
  const failed = log.filter(l => /^FAILED/.test(l[0]));
  log.forEach(l => console.log((l[0].startsWith('FAILED') ? '✗ ' : '✓ ') + l[0] + (l[1] !== null && l[1] !== undefined ? '  ' + JSON.stringify(l[1]) : '')));
  errs.forEach(e => console.log('ERROR ' + e));
  console.log(failed.length || errs.length ? 'FAILED ' + (failed.length + errs.length) : 'all ' + log.length + ' passed');
  process.exit(failed.length || errs.length ? 1 : 0);
})();
