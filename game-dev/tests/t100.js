// v5.6 crew missions and Play with friends. Runs with plain Node (no browser): game/src/story/crew-missions.js is loaded on its
// own into two fake games (A and B) whose crew rooms are joined by a fake room that passes each 'cm' message to the other.
//   node game-dev/tests/t100.js
// Checks: both games pick the same mission from the room code; one player's part shows on the other's screen; a shared goal
// finishes on both and pays 5 KC (3 a day) and the Crew Team badge once; the room moves on to the next mission together; a skip
// moves both; earning KC counts for "Work together" (a loaded save does not); the meet-up needs everyone in one town; a mission
// needs a crew mate (alone nothing counts); bad counts from the room are clamped; the checklist shows the 3 steps and what is left.
// Not covered: how it looks, real networking (crew-net.js), the Begin button.
const fs = require('fs'), vm = require('vm'), path = require('path');
const FILE = path.join(__dirname, '..', '..', 'game', 'src', 'story', 'crew-missions.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const log = [], errs = []; const check = (c, k, v) => log.push([(c ? '' : 'FAILED ') + k, v]);

function el(id) {
  const e = { id, textContent: '', hidden: false, disabled: false, value: '', className: '', type: '', style: {}, children: [], handlers: {}, tagName: 'DIV', _html: '',
    setAttribute() {}, focus() { e.focused = true; }, scrollIntoView() {},
    addEventListener(t, f) { (e.handlers[t] = e.handlers[t] || []).push(f); },
    click() { (e.handlers.click || []).forEach(f => f({})); },
    appendChild(c) { e.children.push(c); c.parentNode = e; return c; },
    insertBefore(c, ref) { const i = e.children.indexOf(ref); if (i < 0) e.children.push(c); else e.children.splice(i, 0, c); c.parentNode = e; return c; },
    querySelector() { return null; }, previousElementSibling: null, parentNode: null,
    cloneNode() { const c = el(e.id); c.textContent = e.textContent; return c; },
    replaceChild(n, o) { const i = e.children.indexOf(o); if (i >= 0) e.children[i] = n; else e.children.push(n); n.parentNode = e; return o; } };
  Object.defineProperty(e, 'innerHTML', { get() { return e._html; }, set(v) { e._html = v; e.children = []; if (v === '<b></b><small></small>') { e.children = [el('b'), el('small')]; } } });
  Object.defineProperty(e, 'firstChild', { get() { return e.children[0]; } });
  Object.defineProperty(e, 'lastChild', { get() { return e.children[e.children.length - 1]; } });
  return e;
}
function game(name, myId, area, search) {
  const els = {}, toasts = [], badges = [], hooks = [];
  const $ = (id) => els[id] || (els[id] = el(id));
  ['rm-in', 'rm-list', 'cp-room', 'room-bar', 'bag-crew', 'start', 'rm-code', 'rm-allow', 'hq-nick'].forEach($);
  $('rm-in').appendChild($('rm-list')); $('bag-crew').parentNode = $('bag-actions'); $('start').parentNode = $('start-actions');
  $('rm-made-actions').appendChild($('rm-made-copy')); $('rm-in-actions').appendChild($('rm-leave'));
  const room = { on: true, code: 'K7M2QX', id: myId, list: [], peers: {}, emoteT: 0, allowed: true, made: '' };
  const save = { coins: 100, crew: { nick: 'Kai', badges: {} }, v55: null };
  const ctx = { console, Math, Date, JSON, String, Object, performance: { now: () => ctx.now }, now: 1000,
    $, room, save, toasts, badges, FRAME_HOOKS: hooks, DEBUG_EXTRA: [], px: area, started: true, cs: null, openSet: {}, crewTab: 'card',
    document: { createElement: (t) => { const e = el(''); e.tagName = t.toUpperCase(); return e; } },
    localDay: () => ctx.day || '2026-12-28', areaAt: (x) => ({ id: x < 2000 ? 'puna' : 'hilo' }), toast: (t) => toasts.push(t), buzz() {}, persist() {}, refreshHUD() {},
    crewBadge: (id) => { if (save.crew.badges[id]) return false; save.crew.badges[id] = 1; badges.push(id); return true; },
    safeNick: (n) => n || 'Crew mate', looksPersonal: (t) => /@/.test(t), blocked: () => false, opened: [],
    openCrew: (t) => ctx.opened.push(t), closeOverlay: () => {}, akfOpened: [], akfOpen: (m, n) => ctx.akfOpened.push(n), setCrewTab: () => {}, renderRoom: () => {}, renderRoomBar: () => {}, roomFramed: false,
    roomNet: () => ({ cleanCode: (c) => { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0'); return /^[A-HJKMNP-Z2-9]{6}$/.test(c) ? c : null; }, show: (c) => c.slice(0, 3) + '-' + c.slice(3) }),
    location: { search: search || '' }, msgs: [], roomMsg: (t) => ctx.msgs.push(t), copied: [], copyText: (t) => ctx.copied.push(t),
    sent: [], roomSend: (ev, p) => { p.id = room.id; ctx.sent.push([ev, JSON.parse(JSON.stringify(p))]); },
    roomMessage: () => {}, roomDid: () => {}, roomEmote: (e) => { room.emoteT = ctx.now; } };
  vm.createContext(ctx);
  vm.runInContext(SRC + '\n;this.__d = DEBUG_EXTRA[0]; this.__rm = function(e,p){ roomMessage(e,p); }; this.__did = function(w){ roomDid(w); }; this.__emote = function(e){ roomEmote(e); };', ctx, { filename: 'crew-missions.js (' + name + ')' });
  ctx.tick = (dt) => { ctx.now += dt * 1000; hooks.forEach(h => h(dt)); };
  return ctx;
}
const run = (label, fn) => { try { fn(); } catch (e) { errs.push(label + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } };
let A, B;
run('load', () => { A = game('A', 'pA', 500); B = game('B', 'pB', 500); });
check(A && B && A.__d && B.__d, 'the module loads twice in fake games', null);
function join() {   // both in one room, in Puna
  [A, B].forEach(g => { g.room.list = [{ id: 'pA', nick: 'Kai' }, { id: 'pB', nick: 'Noe' }]; });
  A.room.peers.pB = { id: 'pB', has: true, a: 'puna', nick: 'Noe' }; B.room.peers.pA = { id: 'pA', has: true, a: 'puna', nick: 'Kai' };
}
function pump() {   // the fake room: every 'cm' each game sent reaches the other
  for (let i = 0; i < 5; i++) { const a = A.sent.splice(0), b = B.sent.splice(0); a.forEach(([e, p]) => B.__rm(e, p)); b.forEach(([e, p]) => A.__rm(e, p)); if (!a.length && !b.length) break; }
}
function doPart(g, M) {   // one player's part of mission M
  if (M.id === 'shaka') { g.now += 1500; g.__emote('shaka'); }
  else if (M.id === 'albizia' || M.id === 'coqui') g.__did(M.id);
  else if (M.id === 'coins') { g.save.coins += 10; g.tick(0.1); }
}
if (A && B) {
  run('alone', () => {
    A.tick(0.1); const M = A.__d.cmMission(); const before = A.__d.CM.mine; doPart(A, M);
    check(A.__d.CM.mine === before, 'alone in the room, nothing counts yet', M.id);
  });
  run('same mission', () => {
    join(); A.tick(0.1); B.tick(0.1); pump();
    check(A.__d.cmMission().id === B.__d.cmMission().id, 'both games pick the same mission from the room code', A.__d.cmMission().id);
    // skip a meet-up first so a counted mission is tested, then come back to the meet-up below
    let guard = 0; while (A.__d.cmMission().id === 'meet' && guard++ < 6) { A.$('rm-cm-skip').click(); pump(); }
    check(A.__d.CM.k === B.__d.CM.k, 'a skip moves both games', [A.__d.CM.k, B.__d.CM.k]);
  });
  run('shared progress', () => {
    const M = A.__d.cmMission(); A.tick(0.1); B.tick(0.1); A.sent.length = 0; B.sent.length = 0;
    doPart(A, M); pump(); B.tick(1.1);
    const pa = A.__d.cmProgress(), pb = B.__d.cmProgress();
    check(pa.n >= 1 && pa.n === pb.n, "one player's part shows on the other's screen", [M.id, pa.n, pb.n]);
    check(/Kai/.test(B.$('rm-cm-who').textContent), 'the card says who helped', B.$('rm-cm-who').textContent);
    const coinsA = A.save.coins, coinsB = B.save.coins, k0 = A.__d.CM.k;
    let i = 0; while (!A.__d.CM.done[k0] && i++ < 80) { doPart(i % 2 ? B : A, M); pump(); A.tick(1.1); B.tick(1.1); pump(); }
    check(A.__d.CM.done[k0] && B.__d.CM.done[k0], 'the shared goal finishes on both screens', [M.id, A.__d.cmProgress(), i]);
    const earned = M.id === 'coins' ? 0 : 5;   // "Work together" adds the KC they earned too
    check(M.id === 'coins' ? A.save.coins > coinsA : A.save.coins === coinsA + earned, 'a finished mission pays 5 KC', [A.save.coins - coinsA, B.save.coins - coinsB]);
    check(A.badges.indexOf('crewteam') >= 0 && B.badges.indexOf('crewteam') >= 0, 'both get the Crew Team badge', [A.badges, B.badges]);
    check(A.toasts.some(t => /Crew mission done/.test(t)), 'the game says the mission is done', A.toasts.slice(-2));
    A.tick(4.5); B.tick(4.5); pump();
    check(A.__d.CM.k === k0 + 1 && B.__d.CM.k === k0 + 1, 'the room moves on to the next mission together', [A.__d.CM.k, B.__d.CM.k]);
    check(A.__d.CM.mine === 0 && !A.__d.CM.done[A.__d.CM.k], 'the next mission starts from zero', A.__d.CM.mine);
  });
  run('three a day', () => {
    const S = A.save.v55.cm; S.paid = 3; const c0 = A.save.coins, k = A.__d.CM.k;
    A.__d.CM.done[k] = 0; const M = A.__d.cmMission();
    if (M.id !== 'meet') { A.__d.CM.mine = M.goal; A.tick(1.1); }
    else A.tick(1.1);
    check(A.__d.CM.done[k] && A.save.coins === c0, 'after 3 missions in a day there is no more KC (the mission still counts)', [M.id, A.save.coins - c0]);
    A.day = '2026-12-29'; A.__d.CM.done[k + 5] = 0; check(true, '', null); log.pop();
  });
  run('coins', () => {
    // find "Work together" and check a loaded save does not count
    let guard = 0; while (A.__d.cmMission().id !== 'coins' && guard++ < 10) { A.__d.CM.done[A.__d.CM.k] = 0; A.__d.cmGo(A.__d.CM.k + 1, true); pump(); }
    A.tick(0.1); const m0 = A.__d.CM.mine; A.save.coins += 500; A.tick(0.1);
    check(A.__d.CM.mine === m0, 'a big jump in KC (a loaded save) does not count', A.__d.CM.mine - m0);
    A.save.coins += 12; A.tick(0.1);
    check(A.__d.CM.mine === m0 + 12, 'earning KC counts for "Work together"', A.__d.CM.mine - m0);
  });
  run('meet-up', () => {
    A.room.peers.pB.a = 'hilo';
    let guard = 0; while (A.__d.cmMission().id !== 'meet' && guard++ < 10) { A.__d.cmGo(A.__d.CM.k + 1, true); pump(); }
    const k = A.__d.CM.k; A.tick(1.1);
    check(!A.__d.CM.done[k] && A.__d.cmProgress().n === 1, 'the meet-up waits while a crew mate is in another town', A.__d.cmProgress());
    A.room.peers.pB.a = 'puna'; A.tick(1.1);
    check(A.__d.CM.done[k], 'the meet-up finishes once everyone is in the same town', A.__d.cmProgress());
  });
  run('clamp', () => {
    A.__rm('cm', { id: 'pB', k: A.__d.CM.k, n: 99999 }); const c = A.__d.CM.peers.pB;
    check(c.n <= 999, 'a huge count from the room is clamped', c.n);
    A.__rm('cm', { id: 'stranger', k: 50, n: 3 });
    check(!A.__d.CM.peers.stranger && A.__d.CM.k < 50, 'a message from someone not in the room is ignored', A.__d.CM.k);
  });
  run('checklist', () => {
    const C = game('C', 'pC', 500); C.room.on = false; C.room.allowed = false; C.save.crew.nick = '';
    C.renderRoom(); let s = C.__d.pwfSteps();
    check(s.length === 3 && s.every(x => !x.done), 'the checklist has 3 steps, none done at first', s.map(x => x.t));
    check(/3 steps left/.test(C.$('rm-pwf-sum').textContent), 'it says how many steps are left', C.$('rm-pwf-sum').textContent);
    C.room.allowed = true; C.save.crew.nick = 'Kai'; C.$('rm-code').value = 'K7M-2QX'; C.renderRoom();
    s = C.__d.pwfSteps(); check(s.every(x => x.done) && /All set/.test(C.$('rm-pwf-sum').textContent), 'with a parent okay, a nickname and a code it says all set', C.$('rm-pwf-sum').textContent);
    C.save.crew.nick = 'kai@mail.com'; check(!C.__d.pwfSteps()[1].done, 'a nickname that looks like an email does not count', null);
    const bag = C.$('bag-actions').children.filter(c => c.id === 'bag-friends')[0];
    check(!!bag && bag.textContent === 'Play with friends', 'the Bag has a Play with friends button', bag && bag.textContent);
    bag.click(); check(C.opened.pop() === 'room', 'it opens Crew HQ at the Crew Room', null);
    const st = C.$('start-actions').children.filter(c => c.id === 'start-friends')[0];
    C.started = false; st.click(); C.tick(0.1); check(C.opened.length === 0, 'on the start screen it waits for the game to start', null);
    C.started = true; C.cs = { id: 'intro' }; C.tick(0.1); check(C.opened.length === 0, 'and for the opening scene to end', null);
    C.cs = null; C.tick(0.1); check(C.opened.pop() === 'room', 'then it opens the Crew Room', null);
    C.roomFramed = true;   // the pinned page note
    C.renderRoom(); check(true, '', null); log.pop();
  });
}
run('invite link', () => {
  const D = game('D', 'pD', 500); D.room.on = false; D.room.made = 'K7M2QX';
  D.$('rm-made-actions').children.filter(c => c.id === 'rm-made-copy')[0].click();
  const t = D.copied.pop() || '';
  check(t.indexOf('https://khpa.io/game/puna.html?room=K7M-2QX') >= 0, 'Copy invite link copies a khpa.io link with the room code', t);
  check(D.$('rm-made-actions').children.filter(c => c.id === 'rm-made-copy')[0].textContent === 'Copy invite link', 'the button says Copy invite link', null);
  D.room.on = true; D.room.code = 'P2R9TX'; D.$('rm-in-actions').children.filter(c => c.id === 'rm-in-copy')[0].click();
  check(/room=P2R-9TX/.test(D.copied.pop() || ''), 'anyone in a room can copy an invite link', null);
  const E = game('E', 'pE', 500, '?room=K7M-2QX'); E.room.on = false; E.room.allowed = false;
  E.started = false; E.tick(0.1); check(E.opened.length === 0, 'opening the link waits for the game to start', null);
  E.started = true; E.tick(0.1);
  check(E.opened.pop() === 'room' && E.$('rm-code').value === 'K7M-2QX', 'opening the link opens the Crew Room with the code filled in', E.$('rm-code').value);
  check(/parent or guardian/.test(E.msgs.pop() || ''), 'without a parent okay it says a grown-up has to say okay first', null);
  check(!E.room.on, 'the link never joins by itself', null);
  const F = game('F', 'pF', 500, '?room=<script>'); F.tick(0.1); check(F.opened.length === 0 && !F.$('rm-code').value, 'a link with a bad code is ignored', null);
});
run('capoeira crew', () => {   // v5.8: everyone freed in Ras Randy's Capoeira counts, and the card opens it for two players
  let guard = 0; while (A.__d.cmMission().id !== 'capo' && guard++ < 12) { A.__d.cmGo(A.__d.CM.k + 1, true); pump(); }
  check(A.__d.cmMission().id === 'capo', 'the room gets to the Capoeira crew mission', A.__d.cmMission().id);
  A.room.peers.pB.a = 'puna'; A.save.v44 = { akf: { freed: 5 } }; A.tick(0.1); const m0 = A.__d.CM.mine;
  A.save.v44.akf.freed += 4; A.tick(0.1); check(A.__d.CM.mine === m0 + 4, 'people freed in the capoeira game count for it', A.__d.CM.mine - m0);
  A.tick(1.1); check(!A.$('rm-cm-play').hidden, 'the mission card shows Play Capoeira with Eugene', null);
});
run('crew-net events', () => {   // every event the game sends must be one crew-net.js listens for, or the other side never gets it
  const net = fs.readFileSync(path.join(__dirname, '..', '..', 'game', 'crew-net.js'), 'utf8');
  const ev = JSON.parse((/var EVENTS = (\[[^\]]*\])/.exec(net) || [, '[]'])[1].replace(/'/g, '"'));
  const src = fs.readdirSync(path.join(__dirname, '..', '..', 'game', 'src')).flatMap(d => { const D = path.join(__dirname, '..', '..', 'game', 'src', d); return fs.statSync(D).isDirectory() ? fs.readdirSync(D).map(f => fs.readFileSync(path.join(D, f), 'utf8')) : []; }).join('\n');
  const sent = [...new Set([...src.matchAll(/roomSend\('([a-z]+)'/g)].map(m => m[1]))];
  const missing = sent.filter(e => ev.indexOf(e) < 0);
  check(sent.length > 3 && !missing.length, 'crew-net.js listens for every event the game sends (cm included)', { sent, missing });
});
errs.forEach(e => log.push(['FAILED error', e]));
log.forEach(([k, v]) => console.log((k.startsWith('FAILED') ? '✗ ' : '✓ ') + k + (v != null && k.startsWith('FAILED') ? '  ' + JSON.stringify(v) : '')));
const bad = log.filter(([k]) => k.startsWith('FAILED')).length;
console.log(bad ? bad + ' FAILED' : 'all ' + log.length + ' passed'); process.exit(bad ? 1 : 0);
