// v4.5: the new lava in Puna (lobes, cracks, ferns: built, counted, only shown in Puna) and the crack gardens (bust, mulch, soil,
// plant, grow, harvest, eat), plus African Kung Fu's sixth stage on the new land.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]); const check = (c, k, v) => (c ? ok : fail)(k, v);
  try {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__puna && window.AfricanKungFu);
  const P = (f, a) => p.evaluate(f, a);
  const skipAll = async (n) => { for (let i = 0; i < (n || 12); i++) { const c = await P(() => { if (__puna.cs()) { __puna.skip(); return 1; } return 0; }); if (!c) break; await p.waitForTimeout(90); } };
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 9; s.khpaId = true; s.coins = 100; s.tod = 10; s.day = 3; s.v36.news39 = true; s.v40.news = true; s.v41.lmHint = true; s.v44.akfHint = true; document.getElementById('start').click(); });
  await p.waitForTimeout(800); await skipAll();

  /* ---- the new lava ---- */
  const lv = await P(() => { const L = __puna.LAVA; return { counts: L.counts, meshes: L.meshes.length, site: L.site, siteLava: L.beds.every(Bd => __puna.walkable(Bd.x, Bd.z)), beds: L.beds.length, on: L.on, vis: L.meshes.every(m => m.visible) }; });
  check(lv.counts.lobes > 250 && lv.counts.crackQuads > 300 && lv.counts.ferns > 200 && lv.counts.red > 30 && lv.meshes === 4, 'the new lava: lobes and toes, cracks, ferns (green and red ʻamaʻu)', lv.counts);
  check(lv.siteLava && lv.beds === 8 && lv.on === true && lv.vis, 'the crack-garden site is open lava with eight cracks; the lava shows in Puna', { site: lv.site, beds: lv.beds });
  await P(() => { __puna.tp(4000 + 20, 0); }); await p.waitForTimeout(500);
  const hid = await P(() => ({ on: __puna.LAVA.on, vis: __puna.LAVA.meshes.some(m => m.visible) })); check(hid.on === false && !hid.vis, 'out of Puna the lava decor is not drawn', hid);
  const near = await P(() => { const S = __puna.LAVA.site, PL = __puna.PLACES; return Object.keys(PL).filter(k => PL[k].area === 'puna' && Math.hypot(PL[k].x - S.x, PL[k].z - S.z) < 20); });
  check(near.length === 0, 'the gardens keep clear of other places', near);

  /* ---- the crack gardens ---- */
  await P(() => { const S = __puna.LAVA.site; __puna.tp(S.x + 3, S.z + 22); }); await p.waitForTimeout(900);
  const hint = await P(() => __puna.save.v45.hint); check(hint, 'the Rooster points out the cracks once', hint); await skipAll();
  const g = await P(() => { const R = {}, s = __puna.save, v = s.v45; s.v25.mulch = 0;
    R.p0 = __puna.cgPrompt(0)[0]; __puna.cgDo(0); R.s1 = v.beds[0].s; R.note = __puna.pendingNote !== undefined ? null : null;
    R.p1 = __puna.cgPrompt(0); __puna.cgDo(0); R.noMulch = v.beds[0].s;   // nothing to add yet
    __puna.cgTake(); R.carry = JSON.parse(JSON.stringify(v.carry));
    __puna.cgDo(0); R.s2 = v.beds[0].s; __puna.cgDo(0); R.s3 = v.beds[0].s; R.made = v.made; __puna.cgDo(0); R.s4 = v.beds[0].s; R.grow0 = __puna.cgGrow(0); R.p4 = __puna.cgPrompt(0);
    R.carryAfter = JSON.parse(JSON.stringify(v.carry));
    // own mulch bags count: bed 1 with no carried mulch
    v.carry.mulch = 0; s.v25.mulch = 2; __puna.cgDo(1); __puna.cgDo(1); R.bagUsed = s.v25.mulch; R.s1b = v.beds[1].s;
    // grow a game day, then harvest
    const c0 = s.coins, u0 = s.bag.uala | 0; s.day += 1; s.tod += 0.1; R.grow1 = __puna.cgGrow(0); R.p5 = __puna.cgPrompt(0)[0]; __puna.cgDo(0); R.uala = (s.bag.uala | 0) - u0; R.kc = s.coins - c0; R.after = v.beds[0].s; R.harvests = v.harvests;
    __puna.cgShow(true); const Bd = __puna.LAVA.beds[0]; R.vis = { rub: Bd.rub.visible, mu: Bd.mu.visible, so: Bd.so.visible, pl: Bd.pl.visible };
    return R; });
  check(/bust open the crack/.test(g.p0) && g.s1 === 1, 'hold F to bust open a crack', { p: g.p0, s: g.s1 });
  check(g.p1[2] === true && g.noMulch === 1, 'no mulch yet: the bed waits (fill up at the table)', g.p1[0]);
  check(g.carry.mulch === 3 && g.carry.soil === 3 && g.carry.slips === 3, 'the table fills you up: mulch, soil, ʻuala slips', g.carry);
  check(g.s2 === 2 && g.s3 === 3 && g.made === 1 && g.s4 === 4 && g.grow0 < 0.05 && /growing/.test(g.p4[0]) && g.p4[2], 'mulch, then soil (a bed), then slips: the ʻuala grows', { s: [g.s2, g.s3, g.s4], p: g.p4[0] });
  check(g.carryAfter.mulch === 2 && g.carryAfter.soil === 2 && g.carryAfter.slips === 2, 'each step uses one of what you carry', g.carryAfter);
  check(g.bagUsed === 1 && g.s1b === 2, 'your own mulch bags work too', { bags: g.bagUsed, s: g.s1b });
  check(g.grow1 === 1 && /harvest/.test(g.p5) && g.uala === 2 && g.kc === 2 && g.after === 3 && g.harvests === 1, 'a game day later: harvest two ʻuala (+2 KC); the bed stays for the next planting', { p: g.p5, uala: g.uala, kc: g.kc, after: g.after });
  check(g.vis.rub && g.vis.mu && g.vis.so && !g.vis.pl, 'the bed shows its rubble, mulch and soil (plants gone after the harvest)', g.vis);
  const eat = await P(() => { const s = __puna.save; s.ai.v = 30; const before = s.ai.v, n0 = s.bag.uala; const it = document.getElementById('btn-eat'); it.click(); return { gain: s.ai.v - before, left: s.bag.uala, n0 }; });
  check(eat.gain > 0, 'ʻuala is food: Eat fills ʻAi', eat);
  await p.waitForTimeout(400); const note = await P(() => { const N = (window.KHPA_STORY || {}).fieldNotes, open = document.getElementById('note').style.display === 'flex', h = document.getElementById('note-h').textContent; if (open) document.getElementById('note-close').click(); return { has: !!(N && N.crackGardens && N.crackGardens.sources.length >= 6), open, h, saved: !!__puna.save.notes.crackGardens }; });
  check(note.has && note.open && /cracks of new lava/.test(note.h) && note.saved, 'the first busted crack brings up the sourced crack-garden field note', note);
  await P(() => { const S = __puna.LAVA.site, Bd = __puna.LAVA.beds[2]; __puna.tp(Bd.x, Bd.z + 0.4); }); await p.waitForTimeout(500);
  const tgt = await P(() => { const t = __puna.target(); return t ? t.type : null; });
  check(tgt === 'cgBed' || tgt === 'cgTake', 'at a crack: the garden prompt', tgt);
  await p.waitForFunction(() => /Crack Gardens/.test(document.getElementById('loc').textContent), null, { timeout: 4000 }).catch(() => {});
  const zone = await P(() => document.getElementById('loc').textContent); check(/Kaimū · Crack Gardens/.test(zone), 'the zone reads Kaimū · Crack Gardens', zone);
  const ms = await P(() => __puna.missions().map(m => m.text).filter(t => /Crack gardens/.test(t))); check(ms.length === 1 && /1 of 8 beds/.test(ms[0]) && /1 ʻuala harvest\b/.test(ms[0]), 'the missions list counts beds and harvests', ms);
  await P(() => __puna.persist()); await p.reload(); await p.waitForFunction(() => window.__puna);
  const sv = await P(() => { const v = JSON.parse(localStorage.getItem('khpa_puna_save') || '{}').v45 || {}; return { beds: (v.beds || []).map(q => q.s).join(''), harvests: v.harvests }; });
  check(sv.beds.startsWith('32') && sv.harvests === 1, 'the beds are saved', sv);

  /* ---- African Kung Fu: the sixth stage ---- */
  const k6 = await P(() => { const A = window.AfricanKungFu, d = A._debug; A.open({ progress: {} }); d.start({ diff: 'normal', stage: 6 }); d.step(1/60, 130); const S = d.state(), R = { name: S.st.name, dir: S.dir, phase: S.phase };
    d.boss(); d.step(1/60, 10); const B = S.boss[0]; R.boss = S.bossName;
    // a fence slides in low: aú over it
    S.hero.hp = S.hero.max; S.hero.hurtT = 0; S.shots = []; B.state = 'walk'; B.cd = 99; S.shots.push({ kind: 'fence', x: S.hero.x + S.hero.face * 140, y: 20, vx: -S.hero.face * 320, h: 'low', r: 22 }); d.step(1/60, 10); d.press('u', 1); d.step(1/60, 1); d.press('u', 0); d.step(1/60, 50); R.auFence = S.hero.hp === S.hero.max;
    // or break it with a rasteira
    S.shots = []; S.hero.hp = S.hero.max; S.hero.hurtT = 0; d.step(1/60, 30); S.shots.push({ kind: 'fence', x: S.hero.x + S.hero.face * 160, y: 20, vx: -S.hero.face * 320, h: 'low', r: 22 }); d.step(1/60, 14); d.press('d', 1); d.step(1/60, 1); d.press('k', 1); d.step(1/60, 1); d.press('k', 0); d.step(1/60, 20); d.press('d', 0); R.broke = S.shots.length === 0 && S.hero.hp === S.hero.max;
    B.cd = 0; B.state = 'walk'; let kinds = {}; for (let i = 0; i < 900; i++) { if (B.state === 'tele') kinds[B.atk] = 1; S.hero.hurtT = 9; d.step(1/60, 1); }
    R.kinds = Object.keys(kinds).sort().join(',');
    S.boss.forEach(b => { b.hp = 0; b.freed = 1; b.state = 'freed'; }); d.step(1/60, 3); d.step(1/60, 200); d.step(1/60, 200); R.end = S.phase; R.panel = d.panel(); A.close(); return R; });
  check(k6.name === 'The New Land' && k6.boss === 'The Chain Fencer', 'stage 6 is the New Land, with the Chain Fencer', k6);
  check(k6.auFence && k6.broke, 'his chain fence: aú over it, or break it low', [k6.auFence, k6.broke]);
  check(/fence/.test(k6.kinds) && /posts|swingHigh/.test(k6.kinds), 'he throws posts, slides fences and swings his chain', k6.kinds);
  check(k6.end === 'zion' && k6.panel === 'win', 'after the New Land: Zion, home on the lava, and the win', [k6.end, k6.panel]);
  const gl = await P(() => (__puna.glitches || []).map(g => g.msg)); check(gl.length === 0, 'no glitches', gl);
  } catch (e) { log.push(['FAILED exception', String(e && e.stack || e)]); }
  log.forEach(l => console.log(l[0], JSON.stringify(l[1])));
  console.log('ERRORS', errs.length ? errs.slice(0, 5) : 'none'); console.log(log.filter(l => /^FAILED/.test(l[0])).length + ' FAILED');
  await b.close();
})();
