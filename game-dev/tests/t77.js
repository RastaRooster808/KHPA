// v3.5 feel: the spring-arm camera (office walls and ceiling, buildings, terrain, the eased orbit and the sprint auto-follow),
// the velocity-matched gait (speed from real ground travel, cadence and contact length, idle), the single interact sphere with its
// floating prompt (text, key, the HUD prompt stepping back) and the walk-in while holding, the mission rings (teal mini-game rings,
// the gold story ring, no trigger on a teleport) with their letterboxed beats, and the beat after a conversation moves the story on.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]);
  try {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__puna);
  const P = (f, a) => p.evaluate(f, a);
  const csIds = []; const skipAll = async (n) => { for (let i = 0; i < (n || 12); i++) { const id = await P(() => { const c = __puna.cs(); if (c) { const id = c.id; __puna.skip(); return id; } return null; }); if (id) csIds.push(id); await p.waitForTimeout(90); } };
  const cs = () => P(() => { const c = __puna.cs(); return c ? c.id : null; });
  const cam = () => P(() => __puna.cam35());
  const closeMenu = async () => { for (let i = 0; i < 4; i++) { const open = await P(() => { const m = document.getElementById('menu'); const c = document.getElementById('menu-close'); if (m && c && getComputedStyle(m).display !== 'none') { c.click(); return true; } return false; }); if (!open) break; await p.waitForTimeout(120); } };
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 5; s.story.hilo = true; s.silver = 2; s.coins = 60; s.tod = 10; s.popoChance = 0; if (s.ai) s.ai.v = 100; document.getElementById('start').click(); });
  await p.waitForTimeout(800); await skipAll(6);

  // --- the gold story ring (step 5: the KHPA Office on Keawe St) launches the mission when you walk in, not when you teleport in
  let R = await P(() => __puna.rings());
  (R.list.map(r => r.id).join() === 'palmGuard,coop,coquiPatrol' ? ok : fail)('teal rings', R.list.map(r => r.id + '@' + r.area).join(' '));
  (R.story.on ? ok : fail)('story ring on', R.story);
  const S = R.story;
  await P(([x, z]) => __puna.tp(x, z), [S.x, S.z]); await p.waitForTimeout(400);
  ((await cs()) !== 'beat' ? ok : fail)('teleport into ring: no beat', await cs());
  await P(([x, z]) => __puna.tp(x + 6, z), [S.x, S.z]); await p.waitForTimeout(250);
  for (const dx of [3, 2, 1, 0.3]) { if (await P(() => !!__puna.cs())) break; await P(([x, z]) => __puna.setPos(x, z), [S.x + dx, S.z]); await p.waitForTimeout(120); }
  const b1 = await P(() => { const c = __puna.cs(); return c && { id: c.id, title: document.querySelector('#cs-title .t').textContent, sub: document.querySelector('#cs-title .s').textContent, letterbox: document.getElementById('cs').classList.contains('on') }; });
  (b1 && b1.id === 'beat' && /Office/.test(b1.sub) ? ok : fail)('story ring beat', b1);
  await skipAll(4); await p.waitForTimeout(500); await skipAll(6);
  const afterRing = await P(() => ({ area: __puna.pos().area, done: Object.keys(__puna.save.v35.rings), menu: __puna.menuKind ? __puna.menuKind() : null }));
  (afterRing.done.length === 1 && (afterRing.area === 'office' || afterRing.menu) ? ok : fail)('story ring launched the office', afterRing);
  if (afterRing.area !== 'office') { await P(() => __puna.enterOffice()); await p.waitForTimeout(1200); await skipAll(8); }
  await P(() => { const c = document.getElementById('menu-close'); if (c) c.click(); });

  // --- spring arm inside the office: the front wall and the ceiling keep the camera in the lobby
  const OX = 28000;
  await P(([x]) => { __puna.tp(x + 6, 9); __puna.setHeading(Math.PI); __puna.setYaw(0); __puna.setPitch(0.35); }, [OX]); await p.waitForTimeout(700);
  let c1 = await cam();
  (c1.z < 11.2 && c1.y <= c1.ceil + 0.01 && c1.len < 3.5 ? ok : fail)('office: front wall stops the boom', { z: +c1.z.toFixed(2), y: +c1.y.toFixed(2), ceil: c1.ceil, len: +c1.len.toFixed(2) });
  await P(([x]) => { __puna.tp(x, 9.5); __puna.setYaw(0); __puna.setPitch(0.15); }, [OX]); await p.waitForTimeout(700);
  let cd = await cam(); (cd.z < 11.3 ? ok : fail)('office: the boom stays in at the street door', { z: +cd.z.toFixed(2), len: +cd.len.toFixed(2) });
  await P(([x]) => { __puna.tp(x - 7, 2.5); __puna.setYaw(Math.PI); __puna.setPitch(0.5); }, [OX]); await p.waitForTimeout(700);
  let cl = await cam(); (!(cl.z < 0.7 && cl.z > -0.7 && cl.y > OX * 0 + 3.85) ? ok : fail)('office: not through the lintel', { z: +cl.z.toFixed(2), y: +cl.y.toFixed(2), len: +cl.len.toFixed(2) });
  await P(([x]) => { __puna.tp(x - 6, 6); __puna.setYaw(Math.PI / 2); __puna.setPitch(0.35); }, [OX]); await p.waitForTimeout(700);
  let c2 = await cam();
  (c2.y <= c2.ceil + 0.01 && c2.len < 7 && c2.len > 4 && c2.x < OX + 14 ? ok : fail)('office: ceiling shortens the boom', { y: +c2.y.toFixed(2), ceil: c2.ceil, len: +c2.len.toFixed(2), x: +(c2.x - OX).toFixed(2) });
  await P(() => __puna.setPitch(1.1)); await p.waitForTimeout(700);
  let c3 = await cam(); (c3.y <= c3.ceil + 0.01 && c3.len < 3.2 ? ok : fail)('office: steep look-down stays under the ceiling', { y: +c3.y.toFixed(2), len: +c3.len.toFixed(2) });
  // wall at the camera's back (west wall x = -14): the camera ends up inside, never past it
  await P(([x]) => { __puna.tp(x - 11, 6); __puna.setYaw(-Math.PI / 2); __puna.setPitch(0.2); }, [OX]); await p.waitForTimeout(700);
  let c4 = await cam(); (c4.x - OX > -13.4 && !(await P(([x, y, z]) => __puna.camBlocked(x, y, z), [c4.x, c4.y - 0.2, c4.z])) ? ok : fail)('office: west wall', { x: +(c4.x - OX).toFixed(2), len: +c4.len.toFixed(2) });

  // --- the floating prompt and the walk-in: the Minister in his office
  const npc = await P(() => { const n = __puna.npcs.minister; return n && { x: n.x, z: n.z }; });
  if (!npc) fail('minister present', null); else {
    await P(([x, z]) => { __puna.tp(x + 3.9, z); __puna.setHeading(Math.PI / 2); }, [npc.x, npc.z]); await p.waitForTimeout(400);   // facing away from him
    const ip = await P(() => __puna.iprompt()), tg = await P(() => __puna.target());
    (tg && tg.type === 'talk' && ip.shown && /^Talk with/.test(ip.text) && ip.key === 'E' && ip.ghost ? ok : fail)('floating prompt', { tg, ip });
    await P(() => { __puna.touch.act = true; }); let d0 = null, hd = null;
    for (let i = 0; i < 12; i++) { await p.waitForTimeout(40); const r = await P(([x, z]) => { const q = __puna.pos(); return { cs: !!__puna.cs() || !!(__puna.menuKind && __puna.menuKind()), d: Math.hypot(q.x - x, q.z - z), h: q.heading, want: Math.atan2(x - q.x, z - q.z) }; }, [npc.x, npc.z]); if (r.cs) { d0 = r.d; hd = Math.abs(Math.atan2(Math.sin(r.h - r.want), Math.cos(r.h - r.want))); break; } }
    await P(() => { __puna.touch.act = false; });
    (d0 != null && d0 > 1.8 && d0 < 2.9 && hd < 0.5 ? ok : fail)('walk-in: arrives and faces him as the talk starts', { d: d0 && +d0.toFixed(2), headingErr: hd && +hd.toFixed(2) });
    ((await P(() => __puna.iprompt().shown)) === false ? ok : fail)('prompt hidden while talking', await P(() => __puna.iprompt()));
    await skipAll(10); await closeMenu(); await skipAll(4); await closeMenu();
  }
  await closeMenu();

  // --- outdoors: a building behind the camera, and terrain never above the camera
  const ho = await P(() => { const q = __puna.PLACES.hiloOffice; return { x: q.x, z: q.z, dx: q.door.x, dz: q.door.z }; });
  await P(([q]) => { __puna.tp(q.dx, q.dz); __puna.setYaw(Math.atan2(q.x - q.dx, q.z - q.dz)); __puna.setPitch(0.25); }, [ho]); await p.waitForTimeout(800);
  let c5 = await cam();
  const inBox = await P(([x, z]) => __puna.colliders().some(c => { if (c._top == null || !c._top) return false; const dx = x - c.x, dz = z - c.z, f = dx * Math.sin(c.face) + dz * Math.cos(c.face), r = -dx * Math.cos(c.face) + dz * Math.sin(c.face); return Math.abs(r) < c.hw && Math.abs(f) < c.hd && __puna.cam35().y < c._gy + c._top; }), [c5.x, c5.z]);
  (!inBox && c5.len < 9 ? ok : fail)('building: the boom stops at the wall', { len: +c5.len.toFixed(2), want: c5.want, inBox });
  const terr = await P(() => { const out = []; const spots = [__puna.PLACES.volOverlook, __puna.PLACES.palmGuard, __puna.PLACES.honFarm, __puna.PLACES.hiloOffice.door].filter(Boolean); return spots.map(q => ({ x: q.x, z: q.z })); });
  let worst = 9;
  for (const q of terr) for (const yw of [0, 1.6, 3.2, 4.8]) {
    await P(([q, yw]) => { __puna.tp(q.x + 3, q.z + 3); __puna.setYaw(yw); __puna.setPitch(-0.2); }, [q, yw]); await p.waitForTimeout(260);
    const c = await cam(); const g = await P(([x, z]) => __puna.groundY(x, z), [c.x, c.z]); worst = Math.min(worst, c.y - g);
  }
  (worst >= 0.45 ? ok : fail)('terrain: camera clears the ground (low pitch, 16 views)', +worst.toFixed(2));

  // --- gait: speed from real travel, cadence and contact, then idle
  await P(() => { const h = __puna.HUB; __puna.tp(h.x - 12, h.z + 20); __puna.setYaw(Math.PI); __puna.setPitch(0.35); }); await p.waitForTimeout(300);
  await P(() => { __puna.touch.mz = 1; }); await p.waitForTimeout(900);
  const gw = await P(() => { const g = __puna.gait(); return { pv: __puna.pvel(), g: g && { v: g.v, f: g.f, c: g.c, beta: g.beta, a: g.a } }; });
  await P(() => { __puna.touch.run = true; }); await p.waitForTimeout(900);
  const gs = await P(() => { const g = __puna.gait(); return { pv: __puna.pvel(), g: g && { v: g.v, f: g.f, c: g.c, beta: g.beta, a: g.a } }; });
  await P(() => { __puna.touch.mz = 0; __puna.touch.run = false; }); await p.waitForTimeout(700);
  const gi = await P(() => { const g = __puna.gait(); return { pv: __puna.pvel(), a: g && g.a }; });
  if (!gw.g) fail('gait available', gw); else {
    (Math.abs(gw.pv - 11) < 2.5 && gw.g.f > 2 && gw.g.f < 4 && gw.g.c < 100 && gw.g.beta > 0.3 ? ok : fail)('walk/jog gait', gw);
    (Math.abs(gs.pv - 20) < 4 && gs.g.beta < 0.3 && gs.g.c > gw.g.c ? ok : fail)('sprint gait', gs);
    (gi.pv < 0.5 && gi.a < 0.1 ? ok : fail)('idle', gi);
  }

  // --- auto-follow: sprinting with the camera left alone swings it in behind; walking or a fresh camera move does not
  const yawAfter = async (run, idle, ms) => { await P(([run, idle]) => { const h = __puna.HUB; __puna.tp(h.x - 12, h.z + 20); __puna.setYaw(Math.PI); __puna.camIdle(idle); __puna.touch.mx = 0.6; __puna.touch.mz = 0.8; __puna.touch.run = run; }, [run, idle]); const y0 = await P(() => __puna.pos().yaw); await p.waitForTimeout(ms); const y1 = await P(() => __puna.pos().yaw); await P(() => { __puna.touch.mx = 0; __puna.touch.mz = 0; __puna.touch.run = false; }); await p.waitForTimeout(200); return Math.abs(y1 - y0); };
  const dSprint = await yawAfter(true, 5, 1400), dWalk = await yawAfter(false, 5, 1400), dFresh = await yawAfter(true, 0, 700);
  (dSprint > 0.2 && dWalk < 0.02 && dFresh < 0.05 ? ok : fail)('auto-follow (sprint / walk / right after a camera move)', { dSprint: +dSprint.toFixed(3), dWalk: +dWalk.toFixed(3), dFresh: +dFresh.toFixed(3) });

  // --- teal ring: Palm Guard by day launches its menu after the beat
  R = await P(() => __puna.rings()); const pg = R.list.find(r => r.id === 'palmGuard');
  await P(([x, z]) => __puna.tp(x + 6, z), [pg.x, pg.z]); await p.waitForTimeout(300);
  for (const dx of [3, 2, 1, 0.2]) { if (await P(() => !!__puna.cs())) break; await P(([x, z]) => __puna.setPos(x, z), [pg.x + dx, pg.z]); await p.waitForTimeout(120); }
  const b2 = await P(() => { const c = __puna.cs(); return c && { id: c.id, title: document.querySelector('#cs-title .t').textContent, sub: document.querySelector('#cs-title .s').textContent }; });
  (b2 && b2.id === 'beat' && b2.title === 'Palm Guard' ? ok : fail)('palm guard ring beat', b2);
  await skipAll(3); await p.waitForTimeout(300);
  const pgOpen = await P(() => { const o = document.getElementById('crb'); return { shown: !!o && getComputedStyle(o).display !== 'none', levels: document.querySelectorAll('#crb-levels [data-level]').length }; });
  (pgOpen.shown && pgOpen.levels >= 3 ? ok : fail)('palm guard launched (levels overlay)', pgOpen);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); await closeMenu();
  const stillOpen = await P(() => { const o = document.getElementById('crb'); return !!o && getComputedStyle(o).display !== 'none'; }); if (stillOpen) await P(() => { const c = document.querySelector('#crb .close, #crb [data-close], #crb button.secondary'); if (c) c.click(); });
  // cooldown: stepping out and straight back in does not replay it
  for (const dx of [3, 2, 1, 0.2]) { if (await P(() => !!__puna.cs())) break; await P(([x, z]) => __puna.setPos(x, z), [pg.x + dx, pg.z]); await p.waitForTimeout(120); }
  ((await cs()) !== 'beat' ? ok : fail)('ring cooldown', await cs());

  // --- a conversation that moves the story on: the beat after it looks toward the new objective
  await closeMenu(); await skipAll(3); await P(() => { __puna.setStep(1); const s = __puna.save; s.story.kupunaAsk = false; }); await p.waitForTimeout(200);
  const ku = await P(() => { const n = __puna.npcs.kupuna; return n && { x: n.x, z: n.z }; });
  await P(([x, z]) => { __puna.tp(x + 3, z); }, [ku.x, ku.z]); await p.waitForTimeout(400);
  const k0 = await P(() => __puna.objKey());
  await P(() => { __puna.touch.act = true; }); await p.waitForTimeout(500); await P(() => { __puna.touch.act = false; });
  csIds.length = 0; await skipAll(16);
  const k1 = await P(() => __puna.objKey());
  (k0 !== k1 && csIds.indexOf('beat') > 0 ? ok : fail)('objective beat after the kupuna', { k0, k1, csIds });
  await P(() => __puna.beats(false)); const offOn = await P(() => __puna.beats()); (offOn === false ? ok : fail)('beats toggle', offOn); await P(() => __puna.beats(true));

  ok('errors', errs.length ? errs.slice(0, 5) : 'none'); if (errs.length) fail('page errors', errs.slice(0, 5));
  } catch (e) { fail('exception', e.message); }
  log.forEach(l => console.log(l[0] + ':', JSON.stringify(l[1])));
  console.log(log.filter(l => /^FAILED/.test(l[0])).length ? 'T77 FAIL' : 'T77 PASS');
  await b.close(); })();
