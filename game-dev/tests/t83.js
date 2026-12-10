// v4.1: Lele Moa · Rooster vs Mongoose (the stand at Kīlauea, 300 generated levels, flapping, bumping, lava, level clears,
// checkpoints and KC, rivals, pause) and the Sea View drum circle (the lawn, drummers, the call-and-answer drum game).
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]);
  try {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__puna);
  const P = (f, a) => p.evaluate(f, a);
  const skipAll = async (n) => { for (let i = 0; i < (n || 12); i++) { const c = await P(() => { if (__puna.cs()) { __puna.skip(); return 1; } return 0; }); if (!c) break; await p.waitForTimeout(90); } };
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 9; s.story.hilo = true; s.story.volcano = true; s.khpaId = true; s.coins = 100; s.tod = 13; s.rooster.auto = true; s.v36.news39 = true; s.v40.news = true; document.getElementById('start').click(); });
  await p.waitForTimeout(700); await skipAll();

  // levels: generated, deterministic, with the right specials
  const lv = await P(() => { const L = window.LeleMoa, out = { bad: [], bosses: 0, bonus: 0, kings: 0, maxEn: 0, mods: {} };
    for (let n = 1; n <= 300; n++) { const d = L.levelDef(n), d2 = L.levelDef(n);
      if (JSON.stringify(d.ledges) !== JSON.stringify(d2.ledges) || d.ledges.length < 3 || !d.vents.length) out.bad.push(n);
      if (d.boss) { out.bosses++; if (d.enemies.indexOf('king') >= 0) out.kings++; } if (d.bonus) { out.bonus++; if (d.enemies.length || !d.blossoms) out.bad.push('bonus' + n); }
      out.maxEn = Math.max(out.maxEn, d.enemies.length); d.mods.forEach(m => { const k = m.split(':')[0].split(' ')[0]; out.mods[k] = (out.mods[k] || 0) + 1; }); }
    const e = L.levelDef(301); out.endless = { k: e.k, d: e.d }; out.first = L.levelDef(1).title; return out; });
  (lv.bad.length === 0 && lv.bosses === 30 && lv.kings === 30 && lv.bonus === 30 && lv.maxEn <= 16 && lv.mods.Wind && lv.mods.Vog && lv.mods.Night && lv.mods.The && lv.endless.k === 1 && lv.endless.d > 0.2 ? ok : fail)('300 generated levels (bosses, bonus rounds, modifiers, endless after)', lv);

  // the stand at Kīlauea
  await P(() => { const q = __puna.PLACES.leleMoaPlay; __puna.tp(q.x, q.z); }); await p.waitForTimeout(250);
  const tg = await P(() => ({ t: __puna.target(), zone: __puna.zone(), area: __puna.pos().area }));
  (tg.t && tg.t.type === 'leleMoa' && tg.area === 'volcano' && /Lele Moa/.test(tg.zone) ? ok : fail)('the Lele Moa cabinet at Kīlauea', tg);
  await P(() => __puna.actTarget()); await p.waitForTimeout(300);
  const op = await P(() => ({ open: window.LeleMoa.isOpen(), blocked: __puna.paused(), h: document.querySelector('#lelemoa h2').textContent, btns: Array.from(document.querySelectorAll('#lelemoa .lm-panel button')).map(b => b.textContent) }));
  (op.open && op.blocked && /Rooster vs Mongoose/.test(op.h) && op.btns.indexOf('2 players') >= 0 && op.btns.indexOf('Together (team up)') >= 0 && op.btns.indexOf('Start') >= 0 ? ok : fail)('the menu (players, mode, start level)', op);
  // start 2 players together, from the menu
  await P(() => document.querySelector('[data-lm="start"]').click()); await p.waitForTimeout(200);
  const st = await P(() => { const S = window.LeleMoa._debug.state(); return { n: S.n, players: S.players.map(q => q.kind), mode: S.mode, panel: window.LeleMoa._debug.panel() }; });
  (st.n === 1 && st.players.join() === 'rooster,mongoose' && st.mode === 'coop' && st.panel === null ? ok : fail)('two players, together, level 1', st);
  // flap: player 1 rises, player 2 by the keyboard
  const fl = await P(() => { const D = window.LeleMoa._debug, S = D.state(), p1 = S.players[0]; D.step(1 / 60, 30); const y0 = p1.y; D.press(0, 'f', true); D.step(1 / 60, 2); D.press(0, 'f', false); D.step(1 / 60, 6); return { y0, y1: p1.y, vy: p1.vy }; });
  await p.keyboard.down('ArrowUp'); await p.waitForTimeout(120); await p.keyboard.up('ArrowUp');
  const fl2 = await P(() => { const S = window.LeleMoa._debug.state(); return { y: S.players[1].y, vy: S.players[1].vy }; });
  (fl.y1 < fl.y0 - 5 && fl2.vy < 50 ? ok : fail)('flapping (touch button for P1, ↑ for P2)', { fl, fl2 });
  // bump a raider from above: points, a blown-away raider, a lehua to grab
  const bk = await P(() => { const D = window.LeleMoa._debug, S = D.state(); D.step(1 / 60, 140); const e = S.enemies.find(q => q.state === 'fly') || S.enemies[0]; if (!e) return { none: true, q: S.queue.length };
    e.state = 'fly'; const p1 = S.players[0]; p1.inv = 0; p1.dead = 0; p1.x = e.x; p1.y = e.y - 22; p1.vy = 120; e.vy = 0; const s0 = p1.score; D.step(1 / 120, 2); return { s0, s1: p1.score, st: e.state, picks: S.picks.length }; });
  (bk.s1 > bk.s0 && bk.st === 'blown' && bk.picks >= 1 ? ok : fail)('bumping a raider from above', bk);
  // into the lava: a life lost, then back on a ledge
  const lava = await P(() => { const D = window.LeleMoa._debug, S = D.state(), p2 = S.players[1]; p2.inv = 0; p2.dead = 0; const l0 = p2.lives; p2.x = 480; p2.y = 495; p2.vy = 200; D.step(1 / 60, 2); const l1 = p2.lives; D.step(1 / 60, 110); return { l0, l1, y: p2.y, dead: p2.dead }; });
  (lava.l1 === lava.l0 - 1 && lava.y < 470 ? ok : fail)('the lava costs a life, then you come back on a ledge', lava);
  // clear levels: through level 10 (checkpoint and 10 KC), past the King ʻIole level
  const c0 = await P(() => __puna.save.coins);
  const cl = await P(() => { const D = window.LeleMoa._debug, S = D.state(); const seen = []; for (let i = 0; i < 12 && S.n <= 10; i++) { const n = S.n; S.phase = 'play'; D.clearNow(); D.step(1 / 30, 2); seen.push([n, S.phase]); D.step(1 / 30, 90); S.players.forEach(q => { q.inv = 3; }); } return { n: S.n, seen: seen.slice(0, 11) }; });
  const prog = await P(() => JSON.parse(JSON.stringify(__puna.save.v41.lm)));
  const c1 = await P(() => __puna.save.coins);
  (cl.n === 11 && prog.cps.coop === 11 && prog.best.coop === 10 && prog.paid['coop:10'] && c1 === c0 + 10 ? ok : fail)('levels clear, checkpoint at 11, +10 KC once', { cl, prog, c0, c1 });
  // pause with Escape, then the menu
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  const pz = await P(() => ({ panel: window.LeleMoa._debug.panel(), paused: window.LeleMoa._debug.state().paused, btns: Array.from(document.querySelectorAll('#lelemoa .lm-panel button')).map(b => b.textContent) }));
  (pz.panel === 'pause' && pz.paused && pz.btns.indexOf('Resume') >= 0 ? ok : fail)('Escape pauses', pz);
  await P(() => document.querySelector('[data-lm="menu"]').click()); await p.waitForTimeout(150);
  const mn = await P(() => Array.from(document.querySelectorAll('#lelemoa [data-lm^="level:"]')).map(b => b.textContent));
  (mn.indexOf('11') >= 0 ? ok : fail)('the menu offers the checkpoint at level 11', mn);
  // rivals: a bump from above costs the other a life
  await P(() => document.querySelector('[data-lm="mode:rivals"]').click()); await P(() => document.querySelector('[data-lm="start"]').click()); await p.waitForTimeout(150);
  const rv = await P(() => { const D = window.LeleMoa._debug, S = D.state(); D.step(1 / 60, 30); const a = S.players[0], b2 = S.players[1]; a.inv = b2.inv = 0; b2.x = 480; b2.y = 300; b2.vy = 0; a.x = 480; a.y = 280; a.vy = 100; const l0 = b2.lives, s0 = a.score; D.step(1 / 120, 2); return { mode: S.mode, l0, l1: b2.lives, s0, s1: a.score }; });
  (rv.mode === 'rivals' && rv.l1 === rv.l0 - 1 && rv.s1 === rv.s0 + 500 ? ok : fail)('rivals: bump the other player from above', rv);
  // a bonus round (level 5): lehua to collect, no raiders
  const bn = await P(() => { const D = window.LeleMoa._debug; D.start({ mode: 'coop', players: 1, solo: 'mongoose', level: 5 }); const S = D.state(); return { n: S.n, picks: S.picks.length, q: S.queue.length, kinds: S.players.map(q => q.kind), bonus: S.L.bonus }; });
  (bn.bonus && bn.picks >= 12 && bn.q === 0 && bn.kinds.join() === 'mongoose' ? ok : fail)('a lehua bonus round, one player as Mongoose', bn);
  await P(() => window.LeleMoa.close()); await p.waitForTimeout(150);
  const cz = await P(() => ({ open: window.LeleMoa.isOpen(), blocked: __puna.paused(), saved: JSON.parse(localStorage.getItem('khpa_puna_save') || '{}').v41 }));
  (!cz.open && !cz.blocked && cz.saved && cz.saved.lm && cz.saved.lm.cps.coop === 11 ? ok : fail)('close, and progress saved', { open: cz.open, blocked: cz.blocked, lm: cz.saved && cz.saved.lm });

  // the Sea View drum circle
  const sv = await P(() => { const S = __puna.SVD, C = S.place, near = __puna.PLACES.seaViewSeat; return { built: S.built, drummers: S.drummers.length, area: C.area, cx: C.x, cz: C.z, seat: !!near }; });
  await P(() => { const q = __puna.PLACES.seaViewSeat.stand; __puna.tp(q.x, q.z); }); await p.waitForTimeout(300);
  const dt = await P(() => ({ t: __puna.target(), zone: __puna.zone(), m: __puna.missions().filter(x => /Sea View/.test(x.text)).length, vis: __puna.SVD.drummers.filter(d => d.fig.visible).length, sunday: __puna.svdSunday() }));
  (sv.built && sv.drummers === 18 && sv.area === 'puna' && dt.t && dt.t.type === 'drumSeat' && /Sea View/.test(dt.zone) && dt.m === 1 && dt.vis >= 5 ? ok : fail)('the Sea View lawn, 18 chairs, a practice group, the open chair', { sv, dt });
  // Sunday: the whole circle
  const sun = await P(() => { const s = __puna.save, d0 = s.day; s.day = 6; const on = __puna.svdSunday(); return { on, d0 }; }); await p.waitForTimeout(400);
  const sunVis = await P(() => __puna.SVD.drummers.filter(d => d.fig.visible).length);
  (sun.on && sunVis === 17 ? ok : fail)('Sunday Funday: all 17 drummers', { sun, sunVis });
  // play 3 rounds with a bot that hits every note on time
  await P(() => { __puna.drumRounds(3); __puna.actTarget(); }); await p.waitForTimeout(200);
  const dop = await P(() => ({ open: getComputedStyle(document.getElementById('drumgame')).display, on: __puna.DRUM.on }));
  await P(() => { window.__bot = setInterval(() => { const D = __puna.DRUM, t = __puna.drumNow(); (D.rounds || []).forEach(R => { if (!R) return; R.notes.forEach(n => { if (!n.bot && t >= n.t + 0.025) { n.bot = true; __puna.drumHit(n.k); } }); }); }, 4); });
  await p.waitForTimeout(18500);
  const dres = await P(() => { clearInterval(window.__bot); return { phase: __puna.DRUM.phase, res: document.getElementById('dr-result').textContent, results: __puna.DRUM.results, v: __puna.save.v41.drum, h: document.getElementById('dr-h').textContent, mana: __puna.save.mana }; });
  (dop.open === 'flex' && dres.phase === 'end' && dres.results.length === 3 && dres.results.every(r => r >= 70) && /KC/.test(dres.res) && dres.v.plays === 1 && dres.v.sundays === 1 ? ok : fail)('the call-and-answer drum game (3 rounds, a bot on time)', { dop, dres });
  // a wrong stroke at the right time is explained
  await P(() => document.getElementById('dr-again').click()); await p.waitForTimeout(200);
  await P(() => { window.__bot2 = setInterval(() => { const D = __puna.DRUM, t = __puna.drumNow(); (D.rounds || []).forEach(R => { if (!R) return; R.notes.forEach(n => { if (!n.bot && t >= n.t + 0.02) { n.bot = true; __puna.drumHit(n.k === 'B' ? 'S' : 'B'); } }); }); }, 4); });
  await p.waitForTimeout(6700);
  const wr = await P(() => { clearInterval(window.__bot2); return document.getElementById('dr-fb').textContent; });
  (/wrong stroke/.test(wr) ? ok : fail)('a wrong stroke is explained', wr);
  await P(() => document.getElementById('dr-close').click()); await p.waitForTimeout(150);
  // no forest trees on the lawn or in the pavilion
  const tr = await P(() => ({ again: __puna.treesOutOfBuildings() }));
  (tr.again === 0 ? ok : fail)('no trees left on the lawn or in the pavilion', tr);
  ok('errors', errs.length ? errs.slice(0, 5) : 'none'); if (errs.length) fail('page errors', errs.slice(0, 5));
  } catch (e) { fail('exception', e.message + ' ' + (e.stack || '').split('\n')[1]); }
  log.forEach(l => console.log(l[0] + ':', JSON.stringify(l[1]).slice(0, 700)));
  console.log(log.filter(l => /^FAILED/.test(l[0])).length ? 'T83 FAIL' : 'T83 PASS');
  await b.close(); })();
