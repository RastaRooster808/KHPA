// v4.0: Chapter 7 · ʻŌpala ʻOle (the Zero-Waste Center), the office koi pond and Kanaka flag, wall signs instead of floating
// names in the office, label overlap culling, the four new Kaimū missions, and no trees through buildings.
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
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 6; s.story.hilo = true; s.khpaId = true; s.coins = 100; s.tod = 13; s.rooster.auto = true; s.v36.news39 = true; document.getElementById('start').click(); });
  await p.waitForTimeout(700); await skipAll();
  // the area and the news
  const ar = await P(() => ({ a: __puna.areaAt(32010).id, name: __puna.AREAS.zerowaste.name, c: !!__puna.PLACES.zwCenter, piles: __puna.ZW.piles.length }));
  (ar.a === 'zerowaste' && ar.c && ar.piles >= 8 ? ok : fail)('Zero-Waste Center area, the Hilo building and the beach piles', ar);
  for (let i = 0; i < 30; i++) { await p.waitForTimeout(500); if (await P(() => __puna.save.v40.news)) break; }
  await p.waitForTimeout(200); const nw = await P(() => ({ flag: __puna.save.v40.news, say: (document.getElementById('rsay') || {}).textContent || '' }));
  (nw.flag && /Zero-Waste Center/.test(nw.say) ? ok : fail)('Rooster says the center is open (once)', nw);
  // in through the door in Hilo
  await P(() => { const d = __puna.PLACES.zwCenter.door; __puna.tp(d.x, d.z); }); await p.waitForTimeout(250);
  const tg = await P(() => __puna.target()); (tg && tg.type === 'zwDoor' ? ok : fail)('Hold F at the center door', tg);
  await P(() => __puna.actTarget()); await p.waitForTimeout(1400); await skipAll();
  const inn = await P(() => ({ area: __puna.pos().area, inside: __puna.ZW.inside, zone: __puna.zone() }));
  (inn.area === 'zerowaste' && inn.inside && /Zero-Waste Center/.test(inn.zone) ? ok : fail)('inside the center', inn);
  // meet the Plant Manager
  await P(() => { const n = __puna.npcs.zwManager; __puna.tp(n.x, n.z + 2); }); await p.waitForTimeout(200);
  const tm = await P(() => __puna.target()); (tm && tm.type === 'talk' ? ok : fail)('the Plant Manager is there to talk to', tm);
  const lines = []; await P(() => __puna.actTarget()); for (let i = 0; i < 8; i++) { await p.waitForTimeout(150); const c = await P(() => __puna.cs()); if (!c) break; lines.push(c.who + ': ' + c.text.slice(0, 40)); await P(() => __puna.advance()); }
  await skipAll(); await p.waitForTimeout(400);
  const met = await P(() => ({ met: __puna.save.v40.met, note: getComputedStyle(document.getElementById('note')).display, h: document.getElementById('note-h').textContent, src: document.querySelectorAll('#note-src a').length }));
  (met.met && lines.length >= 4 && met.note === 'flex' && /Zero waste/.test(met.h) && met.src >= 4 ? ok : fail)('meeting the Plant Manager, then the zero-waste board with sources', { met, lines: lines.slice(0, 3) });
  await P(() => document.getElementById('note-close').click());
  // the objective (Chapter 6 not finished: the center still works, the chapter shows in the Bag's missions)
  const ob = await P(() => ({ o: __puna.ch7Objective(), m: __puna.missions().filter(x => /Chapter 7/.test(x.text)).length }));
  (ob.o.id === 'ch7clean' && ob.m === 1 ? ok : fail)('next step: clean up the beaches', ob);
  // the beaches: bag every pile (emptying at the Puna bin and the tipping bay)
  const bag = await P(() => { const out = []; __puna.ZW.piles.forEach((q, i) => { if (__puna.save.v40.bag >= 6) __puna.zwEmpty(q.area === 'puna' ? 'drop' : 'tip'); __puna.zwPick(q); out.push(__puna.save.v40.bag); }); return { out, cleaned: __puna.zwCleanedN(), n: __puna.ZW.piles.length, hidden: __puna.ZW.piles.filter(q => !q.g.visible).length }; });
  (bag.cleaned === bag.n && bag.hidden === bag.n ? ok : fail)('every beach pile bagged', bag);
  await P(() => { const q = __puna.PLACES.zwTip; __puna.tp(q.x, q.z); }); await p.waitForTimeout(200);
  const tt = await P(() => __puna.target()); await P(() => __puna.actTarget()); await p.waitForTimeout(200);
  const tip = await P(() => ({ bag: __puna.save.v40.bag, loads: __puna.save.v40.loads, nets: __puna.save.v40.nets, o: __puna.ch7Objective().id }));
  (tt && tt.type === 'zwTip' && tip.bag === 0 && tip.loads >= 8 && tip.nets >= 2 && tip.o === 'ch7sort' ? ok : fail)('tipping the bag; next: sort', { tt, tip });
  // the sorting line: answer right with the keyboard, one wrong on purpose
  await P(() => { const q = __puna.PLACES.zwSort; __puna.tp(q.x, q.z); }); await p.waitForTimeout(200);
  await P(() => __puna.actTarget()); await p.waitForTimeout(300);
  const kinds = ['glass', 'plastic', 'metal', 'paper', 'food', 'nets', 'other']; let rounds = 0, wrongDone = false, why = '';
  for (let r = 0; r < 4; r++) {
    for (let step = 0; step < 40; step++) {
      const st = await P(() => ({ mode: __puna.ZWG.mode, pause: __puna.ZWG.pause, it: __puna.zwCurItem() })); if (st.mode !== 'sort') break;
      if (st.pause > 0) { await P(() => __puna.zwGameTick(3)); continue; }
      if (!st.it) { await P(() => __puna.zwGameTick(0.1)); continue; }
      let k = st.it.k; if (!wrongDone && k !== 'other') { k = 'other'; wrongDone = true; await page_key(p, String(kinds.indexOf(k) + 1)); why = await P(() => document.getElementById('zw-why').textContent); continue; }
      await page_key(p, String(kinds.indexOf(k) + 1));
    }
    rounds++; const res = await P(() => ({ mode: __puna.ZWG.mode, res: document.getElementById('zw-result').textContent, total: __puna.save.v40.sortedTotal })); if (res.total >= 30) break;
    await P(() => document.getElementById('zw-again').click()); await p.waitForTimeout(150);
  }
  async function page_key(pg, k) { await pg.keyboard.press(k); await pg.waitForTimeout(30); }
  const so = await P(() => ({ total: __puna.save.v40.sortedTotal, sorted: __puna.save.v40.sorted, rounds: __puna.save.v40.rounds, res: document.getElementById('zw-result').textContent, o: __puna.ch7Objective().id, kg: __puna.save.v40.kg }));
  (so.total >= 30 && /goes in/.test(why) && so.o === 'ch7run' && so.kg > 0 && /0 went to the landfill/.test(so.res) ? ok : fail)('sorting rounds (keys 1–7, a wrong answer explained)', { so, why });
  await P(() => document.getElementById('zw-close').click()); await p.waitForTimeout(150);
  // the machines: menus, the reactor game, and the cutscenes
  const runs = {};
  for (const k of ['crusher', 'baler', 'digester', 'furnace']) {
    await P((k) => { const q = __puna.PLACES['zwM_' + k]; __puna.tp(q.x, q.z); }, k); await p.waitForTimeout(150);
    const t = await P(() => __puna.target()); await P(() => __puna.actTarget()); await p.waitForTimeout(200);
    const menu = await P(() => ({ h: document.getElementById('menu-h').textContent, rows: document.querySelectorAll('#menu-items .shop-item').length }));
    await P(() => { const b = document.querySelector('[data-zwm="run"]'); if (b && !b.disabled) b.click(); }); await p.waitForTimeout(250);
    const c = await P(() => __puna.cs()); await skipAll(); await p.waitForTimeout(150);
    runs[k] = { t: t && t.type, menu, cs: c && c.title, ran: await P((k) => __puna.save.v40.ran[k], k) };
  }
  // the reactor: hold Heat in pulses
  await P(() => { const q = __puna.PLACES.zwM_reactor; __puna.tp(q.x, q.z); }); await p.waitForTimeout(150);
  await P(() => __puna.zwRun('reactor')); await p.waitForTimeout(200);
  const rx0 = await P(() => ({ mode: __puna.ZWG.mode, vis: !document.getElementById('zw-reactor').hidden }));
  for (let i = 0; i < 80; i++) { await P((i) => { const Z = __puna.ZWG; if (Z.mode !== 'reactor') return; Z.heat = Z.T < 450; __puna.zwGameTick(0.2); }, i); }
  const rx1 = await P(() => ({ mode: __puna.ZWG.mode, oil: __puna.ZWG.oil, res: document.getElementById('zw-result').textContent }));
  await P(() => document.getElementById('zw-close').click()); await p.waitForTimeout(300); const rc = await P(() => __puna.cs()); await skipAll(); await p.waitForTimeout(200);
  const out = await P(() => ({ out: __puna.save.v40.out, ran: __puna.save.v40.ran, o: __puna.ch7Objective().id }));
  runs.reactor = { rx0, rx1, cs: rc && rc.title };
  (Object.keys(out.ran).length === 5 && out.out.sand > 0 && out.out.fuel > 0 && out.out.bales > 0 && out.out.kwh > 0 && out.out.bricks > 0 && rx1.oil >= 0.6 && out.o === 'ch7use' ? ok : fail)('all five machines run (the reactor kept in the green)', { runs, out });
  // put it to use: make enough first (another round and machine runs), then the power board, the yard and the bus
  for (let g = 0; g < 4; g++) {
    const need = await P(() => { const o = __puna.save.v40.out; return o.sand < 10 || o.bricks < 3 || o.fuel < 5 || o.kwh < 10; }); if (!need) break;
    await P(() => { __puna.zwSortOpen(); }); for (let step = 0; step < 60; step++) { const st = await P(() => ({ mode: __puna.ZWG.mode, pause: __puna.ZWG.pause, it: __puna.zwCurItem() })); if (st.mode !== 'sort') break; if (st.pause > 0 || !st.it) { await P(() => __puna.zwGameTick(3)); continue; } await P((k) => __puna.zwChoose(k), st.it.k); }
    await P(() => document.getElementById('zw-close').click());
    for (const k of ['crusher', 'baler', 'digester', 'furnace']) { await P((k) => __puna.zwRun(k), k); await skipAll(); }
    await P(() => __puna.zwRun('reactor')); for (let i = 0; i < 80; i++) await P(() => { const Z = __puna.ZWG; if (Z.mode !== 'reactor') return; Z.heat = Z.T < 450; __puna.zwGameTick(0.2); });
    await P(() => document.getElementById('zw-close').click()); await p.waitForTimeout(250); await skipAll();
  }
  await P(() => { const q = __puna.PLACES.zwPower; __puna.tp(q.x, q.z); }); await p.waitForTimeout(150);
  const pt = await P(() => __puna.target()); await P(() => __puna.actTarget()); await p.waitForTimeout(200); await skipAll();
  await P(() => { const q = __puna.PLACES.zwExit; __puna.tp(q.x, q.z - 2.5); }); await p.waitForTimeout(150); await P(() => { const q = __puna.PLACES.zwExit; __puna.tp(q.x, q.z); }); await p.waitForTimeout(250);
  let outside = await P(() => __puna.pos().area); if (outside !== 'hilo') { await P(() => __puna.zwLeave()); await p.waitForTimeout(1400); await skipAll(); outside = await P(() => __puna.pos().area); }
  await P(() => { const q = __puna.PLACES.zwYard; __puna.tp(q.x, q.z); }); await p.waitForTimeout(150);
  const yt = await P(() => __puna.target()); await P(() => __puna.actTarget()); await p.waitForTimeout(200); await skipAll();
  await P(() => { const q = __puna.PLACES.zwFuel; __puna.tp(q.x, q.z); }); await p.waitForTimeout(150);
  const ft = await P(() => __puna.target()); await P(() => __puna.actTarget()); await p.waitForTimeout(200); await skipAll(); await p.waitForTimeout(600);
  const fin = await P(() => ({ used: __puna.save.v40.used, done: __puna.save.v40.done, yard: __puna.ZW.yard.g.visible, o: __puna.ch7Objective(), say: (document.getElementById('rsay') || {}).textContent || '' }));
  (outside === 'hilo' && pt && pt.type === 'zwPower' && yt && yt.type === 'zwYard' && ft && ft.type === 'zwFuel' && fin.done && fin.yard && fin.o.id === 'ch7done' && /Chapter 7/.test(fin.say) ? ok : fail)('power, yard and bus: Chapter 7 complete', { outside, pt, yt, ft, fin });
  // the menu from the Plant Manager
  await P(() => __puna.openMenu('zw')); await p.waitForTimeout(200);
  const zm = await P(() => ({ h: document.getElementById('menu-h').textContent, rows: Array.from(document.querySelectorAll('#menu-items .shop-item b')).map(x => x.textContent) }));
  (/Zero Waste/.test(zm.h) && zm.rows.filter(r => /^Board:/.test(r)).length === 7 ? ok : fail)('the center menu: the count and seven sourced boards', zm);
  await P(() => document.getElementById('menu-close').click());
  // saved inside: loading puts you back in the center
  await P(() => { const q = __puna.PLACES.zwCenter.door; __puna.tp(q.x, q.z + 3); }); await P(() => __puna.zwEnter()); await p.waitForTimeout(1400); await skipAll();
  await p.reload(); await p.waitForFunction(() => window.__puna); await p.waitForTimeout(300);
  const ld = await P(() => ({ area: __puna.pos().area, done: __puna.save.v40.done, used: Object.keys(__puna.save.v40.used).length }));
  (ld.area === 'zerowaste' && ld.done && ld.used === 3 ? ok : fail)('save and load inside the center', ld);
  await P(() => document.getElementById('start').click()); await p.waitForTimeout(600); await skipAll();

  // the KHPA Office: koi pond, Kanaka flag, wall signs (no floating names in the rooms)
  await P(() => __puna.zwLeave()); await p.waitForTimeout(1400); await skipAll();
  await P(() => { const d = __puna.PLACES.hiloOffice.door; __puna.tp(d.x, d.z + 2); }); await P(() => { __puna.save.v34.welcomed = true; });
  await P(() => { const d = __puna.PLACES.hiloOffice.door; __puna.tp(d.x, d.z); }); await p.waitForTimeout(300); await P(() => __puna.actTarget()); await p.waitForTimeout(1400); await skipAll();
  await P(() => { const k = __puna.PLACES.offKoi; __puna.tp(k.x, k.z); }); await p.waitForTimeout(200);
  const kt = await P(() => __puna.target()); await P(() => __puna.actTarget()); await p.waitForTimeout(400);
  const koi = await P(() => ({ area: __puna.pos().area, fish: __puna.KOI.fish.length, feed: __puna.KOI.feedT, flag: !!__puna.KOI.flag, zone: __puna.zone(),
    officeLabels: __puna.LABELS.filter(s => { const v = { x: 0 }; try { const w = s.getWorldPosition ? s : null; } catch (e) {} return s.parent && s.parent.position && Math.abs((s.parent.position.x || 0) - 28000) < 60; }).length }));
  (koi.area === 'office' && kt && kt.type === 'koi' && koi.fish === 5 && koi.feed > 0 && koi.flag && /koi pond/.test(koi.zone) && koi.officeLabels === 0 ? ok : fail)('KHPA Office koi pond (feed the koi), Kanaka flag, no floating names', { kt, koi });

  // the new Kaimū missions
  const ids = await P(() => __puna.missionIds()); (['mission_02_ghost_nets', 'mission_03_beach_sweep', 'mission_04_honu_rest', 'mission_05_new_land'].every(i => ids.indexOf(i) >= 0) ? ok : fail)('four new Kaimū missions', ids);
  const defs = await P(() => ['mission_02_ghost_nets', 'mission_04_honu_rest', 'mission_05_new_land'].map(i => { const d = __puna.missionDef(i); return [i, d.goal.type, d.goal.count || d.goal.minDist || (d.goal.points || []).length, d.note]; }));
  (defs[0][1] === 'collect' && defs[1][1] === 'watch' && defs[1][2] === 3 && defs[2][1] === 'route' && defs[2][2] === 4 ? ok : fail)('mission goal types', defs);
  await P(() => __puna.zwLeave && __puna.save); await P(() => { const k = __puna.PLACES.kaimu; __puna.tp(k.x - 20, k.z); }); await p.waitForTimeout(300);
  // ghost nets: collect 5 (into the Chapter 7 loads)
  const loads0 = await P(() => __puna.save.v40.loads);
  await P(() => __puna.missionStart('mission_02_ghost_nets')); await p.waitForTimeout(900); await skipAll(); await p.waitForTimeout(300);
  const gp = await P(() => ({ m: __puna.mission(), n: __puna.msnPieces().length, beam: (() => { const t = __puna.msnPieces()[0]; return t; })() }));
  await P(() => { const pc = __puna.msnPieces()[0]; __puna.tp(pc.x, pc.z); }); await p.waitForTimeout(200); const pk = await P(() => __puna.target()); await P(() => __puna.actTarget());
  for (let i = 1; i < 5; i++) await P((i) => __puna.msnPick(i), i);
  await p.waitForTimeout(400); await skipAll(); await p.waitForTimeout(3600); await skipAll(); await p.waitForTimeout(700);
  const gn = await P(() => ({ rec: __puna.missionRecord('mission_02_ghost_nets'), loads: __puna.save.v40.loads, note: document.getElementById('note-h').textContent, nd: getComputedStyle(document.getElementById('note')).display }));
  (gp.n === 5 && pk && pk.type === 'msnPick' && gn.rec && gn.rec.done === 1 && gn.loads > loads0 && /Nets to energy/.test(gn.note) ? ok : fail)('Ghost Nets: collect 5, to the center, then the sourced note', { gp: { n: gp.n, m: gp.m && gp.m.phase }, pk, gn });
  await P(() => document.getElementById('note-close').click()); await P(() => { __puna.save.v40.loads = 0; });
  // honu: watching from too close doesn't count
  await p.waitForTimeout(8600);
  await P(() => __puna.missionStart('mission_04_honu_rest')); await p.waitForTimeout(900); await skipAll(); await p.waitForTimeout(300);
  await p.waitForTimeout(300); const hg = await P(() => __puna.msnGoal());
  await P((g) => __puna.tp(g.x + 1.2, g.z + 0.9), hg); await p.waitForTimeout(1500);
  const hc = await P(() => ({ prog: __puna.mission().prog, hud: document.querySelector('#mission .mg').textContent }));
  await P((g) => __puna.tp(g.x + 5, g.z + 3), hg); await p.waitForTimeout(1500);
  const hf = await P(() => ({ prog: __puna.mission().prog, hud: document.querySelector('#mission .mg').textContent }));
  (hg && hc.prog === 0 && /Too close/.test(hc.hud) && hf.prog > 0 ? ok : fail)('Honu: too close does not count, 3 m+ does', { hg, hc, hf });
  await P(() => __puna.missionProg(0.99)); await p.waitForTimeout(1200); await skipAll(); await p.waitForTimeout(3000); await skipAll();
  const hr = await P(() => __puna.missionRecord('mission_04_honu_rest')); (hr && hr.done ? ok : fail)('honu mission completes', hr);
  await P(() => { if (getComputedStyle(document.getElementById('note')).display === 'flex') document.getElementById('note-close').click(); });
  // walk the new land: four rings, each with a line
  await p.waitForTimeout(8600);
  await P(() => __puna.missionStart('mission_05_new_land')); await p.waitForTimeout(1200); await skipAll(); await p.waitForTimeout(300);
  const seen = [];
  for (let i = 0; i < 4; i++) {
    const rt = await P(() => __puna.msnRoute()); if (!rt) { await p.waitForTimeout(200); continue; }
    const q = rt.pts[rt.i]; if (!q) break; await P((q) => __puna.tp(q.x, q.z), q); await p.waitForTimeout(250);
    const c = await P(() => __puna.cs()); if (c) seen.push(c.text.slice(0, 50)); await skipAll(); await p.waitForTimeout(200);
  }
  await p.waitForTimeout(400); await skipAll(); await p.waitForTimeout(3000); await skipAll(); await p.waitForTimeout(600);
  const nl = await P(() => ({ rec: __puna.missionRecord('mission_05_new_land'), note: document.getElementById('note-h').textContent, src: document.querySelectorAll('#note-src a').length }));
  (seen.length === 4 && /1990/.test(seen[0]) && nl.rec && nl.rec.done === 1 && /Kaimū/.test(nl.note) && nl.src === 4 ? ok : fail)('Walk the New Land: four rings, sourced lines, then the note', { seen, nl });
  await P(() => { if (getComputedStyle(document.getElementById('note')).display === 'flex') document.getElementById('note-close').click(); });

  // no trees through buildings: the Moa Gym's banyan is gone and no forest tree stands in a building
  const tr = await P(() => { const g = __puna.PLACES.moaGym; return { cleared: __puna.ZW.treesCleared, again: __puna.treesOutOfBuildings() }; });
  (tr.cleared >= 0 && tr.again === 0 ? ok : fail)('no forest tree inside a building', tr);
  ok('errors', errs.length ? errs.slice(0, 5) : 'none'); if (errs.length) fail('page errors', errs.slice(0, 5));
  } catch (e) { fail('exception', e.message + ' ' + (e.stack || '').split('\n')[1]); }
  log.forEach(l => console.log(l[0] + ':', JSON.stringify(l[1]).slice(0, 700)));
  console.log(log.filter(l => /^FAILED/.test(l[0])).length ? 'T82 FAIL' : 'T82 PASS');
  await b.close(); })();
