// v3.6: the environment manager (the visual hour easing to a mission's hour, fog density → near/far, storm rain and a lightning
// flash, easing back), the interior preset and quick fades at the KHPA Office, the door markers, the data-driven mission
// (ring → letterbox rail with title and dialogue → watch goal and mission bar → outro with the reward once → mood eases back →
// meshes released after you move on; walking away stops it), mission JSON cleaning, E as the context key, far-area culling and
// the Bag's look switches.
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
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 6; s.story.hilo = true; s.v34.welcomed = true; s.v34.photo = true; s.coins = 60; s.tod = 13; s.popoChance = 0; if (s.ai) s.ai.v = 100; document.getElementById('start').click(); });
  await p.waitForTimeout(800); await skipAll(6);

  // --- environment manager: the visual hour eases the short way to night, the fog density becomes near/far, then it eases back
  await P(() => __puna.envPush({ timeOfDay: 'NIGHT', fogDensity: 0.01, fogColor: '#334455', transitionMs: 1500 }));
  await p.waitForTimeout(700); const e1 = await P(() => __puna.env());
  await p.waitForTimeout(1300); const e2 = await P(() => __puna.env());
  ((e1.k > 0.2 && e1.k < 0.9) && e2.k === 1 && Math.abs(e2.vis - 22.5) < 0.01 && Math.abs(e2.near - 30) < 0.01 && Math.abs(e2.far - 200) < 0.01 && Math.abs(e2.tod - 13) < 1 ? ok : fail)('env eases to night (the clock itself untouched)', { mid: +e1.k.toFixed(2), k: e2.k, vis: e2.vis, near: e2.near, far: e2.far, tod: +e2.tod.toFixed(2) });
  await P(() => __puna.envPop(800)); await p.waitForTimeout(1200); const e3 = await P(() => __puna.env());
  (e3.k === 0 && e3.hour === null && Math.abs(e3.vis - e3.tod) < 0.001 ? ok : fail)('env eases back', e3);
  await P(() => __puna.envPush({ weather: 'STORM', transitionMs: 400 })); await p.waitForTimeout(800); await P(() => __puna.envBolt()); await p.waitForTimeout(120);
  const e4 = await P(() => __puna.env()); (e4.rain > 0.9 && e4.flash > 0 ? ok : fail)('storm: rain and a lightning flash', { rain: e4.rain, flash: +e4.flash.toFixed(2) });
  await P(() => __puna.envPop(300)); await p.waitForTimeout(600);
  const bad = await P(() => { __puna.envPush({ timeOfDay: 'TEATIME', weather: 'HAIL', fogColor: 'red', fogDensity: 'lots' }); const e = __puna.env(); __puna.envPop(100); return e; });
  (bad.hour === null && bad.weather === 'CLEAR' && bad.near == null ? ok : fail)('env ignores what it does not know', bad);
  await p.waitForTimeout(300);

  // --- door markers and the quick interior fade: walk into the gold marker at the KHPA Office door
  const D = await P(() => { __puna.tp(__puna.PLACES.hiloOffice.door.x + 5, __puna.PLACES.hiloOffice.door.z); return null; }); await p.waitForTimeout(300);
  const doors = await P(() => __puna.doors()); const din = doors && doors.find(d => d.id === 'officeIn');
  (din && din.live ? ok : fail)('door marker at the office door', doors);
  for (const dx of [3, 2, 1, 0.2]) { if (await P(() => !!__puna.cs() || __puna.fading())) break; await P(([x, z]) => __puna.setPos(x, z), [din.x + dx, din.z]); await p.waitForTimeout(110); }
  let quick = false; for (let i = 0; i < 12 && !quick; i++) { quick = await P(() => document.getElementById('cs-fade').classList.contains('quick')); if (!quick) await p.waitForTimeout(50); }
  await p.waitForTimeout(900); await skipAll(3);
  const inOff = await P(() => ({ area: __puna.pos().area, ik: __puna.env().ik }));
  (inOff.area === 'office' && quick ? ok : fail)('walked through the door marker (300 ms fade)', { inOff, quick });
  await p.waitForTimeout(400); const ik = await P(() => __puna.env().ik); (ik === 1 ? ok : fail)('interior light preset', ik);
  const dout = (await P(() => __puna.doors())).find(d => d.id === 'officeOut');
  for (const dz of [3.5, 2.5, 1.5, 0.6, 0.2]) { if (await P(() => !!__puna.cs() || __puna.fading())) break; await P(([x, z]) => __puna.setPos(x, z), [dout.x, dout.z - dz]); await p.waitForTimeout(110); }
  await p.waitForTimeout(1000); await skipAll(3); await p.waitForTimeout(400);
  const outOff = await P(() => ({ area: __puna.pos().area, ik: __puna.env().ik })); (outOff.area === 'hilo' && outOff.ik === 0 ? ok : fail)('back out the street door marker', outOff);

  // --- E is the context key: hold E by an NPC to talk
  const npcK = await P(() => { const ks = Object.keys(__puna.npcs).filter(k => __puna.npcs[k].area === 'hilo'); return ks[0]; });
  if (npcK) {
    await P(([k]) => { const n = __puna.npcs[k]; __puna.tp(n.x + 3, n.z); }, [npcK]); await p.waitForTimeout(350);
    const tgt = await P(() => __puna.target()); const ipk = await P(() => __puna.iprompt().key);
    await p.keyboard.down('e'); let talked = null; for (let i = 0; i < 12; i++) { await p.waitForTimeout(60); const c = await cs(); const mk = await P(() => __puna.menuKind && __puna.menuKind()); if (c || mk) { talked = c || mk; break; } } await p.keyboard.up('e');
    (tgt && tgt.type === 'talk' && ipk === 'E' && talked ? ok : fail)('hold E to talk', { npcK, tgt: tgt && tgt.type, ipk, talked });
    await skipAll(10); await P(() => { const c = document.getElementById('menu-close'); const m = document.getElementById('menu'); if (c && m && getComputedStyle(m).display !== 'none') c.click(); });
  } else fail('a Hilo NPC for the E test', null);

  // --- the mission: ring at Kaimū → letterbox rail → watch → outro → reward once → mood back → meshes released later
  const ids = await P(() => __puna.missionIds()); (ids.indexOf('mission_01_harbor_watch') >= 0 ? ok : fail)('mission config loaded', ids);
  const R = (await P(() => __puna.missionRings())).find(r => r.id === 'mission_01_harbor_watch');
  (R && R.area === 'puna' ? ok : fail)('mission ring at Kaimū', R);
  await P(([x, z]) => __puna.tp(x + 6, z), [R.x, R.z]); await p.waitForTimeout(300); await skipAll(3);
  const coins0 = await P(() => __puna.save.coins);
  for (const dx of [3, 2, 1, 0.2]) { if (await P(() => !!__puna.cs() || __puna.fading())) break; await P(([x, z]) => __puna.setPos(x, z), [R.x + dx, R.z]); await p.waitForTimeout(120); }
  await p.waitForTimeout(200);
  const intro = await P(() => { const c = __puna.cs(); return c && { id: c.id, t: document.querySelector('#cs-title .t').textContent, lb: document.getElementById('cs').classList.contains('on') || getComputedStyle(document.getElementById('cs')).display === 'block', env: __puna.env().want, hour: __puna.env().hour, m: __puna.mission() }; });
  (intro && intro.id === 'mission' && intro.t === 'Dawn at the Black Sand Cove' && intro.lb && intro.env === 1 && intro.m.ships === 3 && intro.m.assets.join() === 'canoe_fleet_group,npc_elder_01' ? ok : fail)('mission intro: rail, title, mood, assets built', intro);
  await p.waitForTimeout(2100);
  const line = await P(() => ({ who: document.querySelector('#cs-dlg .who').textContent, txt: document.querySelector('#cs-dlg .txt').textContent, shown: document.getElementById('cs-dlg').classList.contains('show') }));
  (line.shown && line.who === 'Kupuna' && /eyes on the horizon/.test(line.txt) ? ok : fail)('mission dialogue line', line);
  await skipAll(3); await p.waitForTimeout(300);
  const play = await P(() => __puna.mission());
  (play && play.phase === 'play' && play.hud && /Keep your eyes on the horizon/.test(play.hudText) ? ok : fail)('mission bar while watching', play);
  const g = await P(() => { const m = __puna.missionDef('mission_01_harbor_watch'); return __puna.mPoint('mission_01_harbor_watch', m.goal.at); });
  await P(([x, z]) => __puna.setPos(x, z), [g.x, g.z]); await p.waitForTimeout(600);
  const pr1 = await P(() => __puna.mission().prog); (pr1 > 0 && pr1 < 0.1 ? ok : fail)('watching fills the bar', pr1);
  await P(() => __puna.missionProg(0.995)); await p.waitForTimeout(700);
  const outro = await P(() => { const c = __puna.cs(); return c && { id: c.id, t: document.querySelector('#cs-title .t').textContent, s: document.querySelector('#cs-title .s').textContent }; });
  (outro && outro.id === 'mission' && outro.t === 'Mission complete' && /\+3 KC/.test(outro.s) ? ok : fail)('mission complete shot', outro);
  await skipAll(4); await p.waitForTimeout(300);
  const after = await P(() => ({ coins: __puna.save.coins, rec: __puna.missionRecord('mission_01_harbor_watch'), cur: __puna.mission(), want: __puna.env().want, linger: __puna.lingering() }));
  (after.coins === coins0 + 3 && after.rec && after.rec.done === 1 && !after.cur && after.want === 0 && after.linger === 1 ? ok : fail)('reward, record, mood easing back, canoes linger', after);
  await P(() => { const h = __puna.HUB; __puna.tp(h.x, h.z); }); await p.waitForTimeout(400);
  ((await P(() => __puna.lingering())) === 0 ? ok : fail)('canoes released after you move on', await P(() => __puna.lingering()));
  // again: no second reward; walking far away stops it
  await p.waitForTimeout(8200);
  await P(([x, z]) => __puna.tp(x + 6, z), [R.x, R.z]); await p.waitForTimeout(300);
  for (const dx of [3, 2, 1, 0.2]) { if (await P(() => !!__puna.cs() || __puna.fading())) break; await P(([x, z]) => __puna.setPos(x, z), [R.x + dx, R.z]); await p.waitForTimeout(120); }
  await p.waitForTimeout(200); await skipAll(4); await p.waitForTimeout(200);
  const play2 = await P(() => __puna.mission()); (play2 && play2.phase === 'play' ? ok : fail)('replay starts', play2);
  await P(([x, z]) => __puna.setPos(x - 170, z), [g.x, g.z]); await p.waitForTimeout(400);
  const stop = await P(() => ({ cur: __puna.mission(), want: __puna.env().want, linger: __puna.lingering(), toast: (document.getElementById('toast') || {}).textContent || '' }));
  (!stop.cur && stop.want === 0 && stop.linger === 0 ? ok : fail)('walking away stops it and cleans up', stop);

  // --- mission JSON is cleaned: bad ids skipped, unknown assets ignored, text stays text, numbers clamped
  const cl = await P(() => { const c = __puna.missionClean({ missionId: 'x y', title: 'bad' }); const d = __puna.missionClean({ missionId: 'mission_t', title: '<b>Hi</b>', relativeTo: 'kaimu', activeAssets: ['nope', 7], reward: { kc: 999 }, goal: { type: 'dance', seconds: -5 }, cutscene: { durationMs: 99999, cameraPos: ['a', 1] } }); return { c, d }; });
  (cl.c === null && cl.d && cl.d.title === '<b>Hi</b>' && cl.d.reward.kc === 25 && cl.d.goal.type === 'none' && cl.d.cutscene.durationMs === 15000 && cl.d.cutscene.cameraPos === null && cl.d.area === 'puna' && cl.d.activeAssets.join() === 'nope' ? ok : fail)('mission JSON cleaning', cl);
  await P(() => __puna.missionAdd({ missionId: 'mission_t2', title: 'Test reach', relativeTo: 'kaimu', trigger: { type: 'ring', at: [-8, 0, 8] }, activeAssets: ['nope'], goal: { type: 'reach', at: [-8, 0, -12], radius: 3, text: 'Go to the hale' } }));
  const st2 = await P(() => { const ok = __puna.missionStart('mission_t2'); return { ok, m: __puna.mission() }; });
  await skipAll(3); await p.waitForTimeout(200);
  const g2 = await P(() => __puna.mPoint('mission_t2', [-8, 0, -12])); await P(([x, z]) => __puna.setPos(x, z), [g2.x, g2.z]); await p.waitForTimeout(500); await skipAll(4); await p.waitForTimeout(200);
  const r2 = await P(() => ({ rec: __puna.missionRecord('mission_t2'), cur: __puna.mission() }));
  (st2.ok && st2.m.assets.length === 0 && r2.rec && r2.rec.done === 1 && !r2.cur ? ok : fail)('a JSON mission with a reach goal (unknown asset skipped)', { st2, r2 });

  // --- far areas: culling is set up (the stub has no real bounds, so only the wiring is checked here)
  const cu = await P(() => __puna.cull()); (cu.ready ? ok : fail)('culling wired', cu);
  // --- the Bag's look switches
  await P(() => document.getElementById('btn-bag') && document.getElementById('btn-bag').click()); await p.waitForTimeout(250);
  const lb = await P(() => ['bag-film', 'bag-glow', 'bag-beats'].map(id => document.getElementById(id) && document.getElementById(id).textContent));
  await P(() => { document.getElementById('bag-film').click(); document.getElementById('bag-beats').click(); });
  const lb2 = await P(() => ({ t: ['bag-film', 'bag-beats'].map(id => document.getElementById(id).textContent), look: __puna.look(), beats: __puna.beats() }));
  (lb.join('|') === 'Film look: On|Glow: On|Mission scenes: On' && lb2.t.join('|') === 'Film look: Off|Mission scenes: Off' && lb2.look.filmSave === false && lb2.beats === false ? ok : fail)('Bag look switches', { lb, lb2 });
  await P(() => { document.getElementById('bag-film').click(); document.getElementById('bag-beats').click(); });

  ok('errors', errs.length ? errs.slice(0, 5) : 'none'); if (errs.length) fail('page errors', errs.slice(0, 5));
  } catch (e) { fail('exception', e.message); }
  log.forEach(l => console.log(l[0] + ':', JSON.stringify(l[1])));
  console.log(log.filter(l => /^FAILED/.test(l[0])).length ? 'T78 FAIL' : 'T78 PASS');
  await b.close(); })();
