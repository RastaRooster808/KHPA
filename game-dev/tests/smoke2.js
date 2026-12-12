// Smoke over older flows the v3.4 changes touch: Chapter 1's reading scene (now with the Attorney General), the AG's advice at the
// Reading Room, the gym menu (Moa Fight), the Kona games, filing a Hale business (its license gets a term), and a quiet minute.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]);
  try {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__puna);
  const P = (f, a) => p.evaluate(f, a);
  const hold = async (ms) => { await P(() => { __puna.touch.act = true; }); await p.waitForTimeout(ms || 900); await P(() => { __puna.touch.act = false; }); await p.waitForTimeout(150); };
  const closeMenu = async () => P(() => { const c = document.getElementById('menu-close'); if (c && getComputedStyle(document.getElementById('menu')).display !== 'none') c.click(); });
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 0; s.rr = ['a', 'b']; s.tod = 10; document.getElementById('start').click(); });
  await p.waitForTimeout(400);
  // 1. Chapter 1: talk to the keeper of the Reading Room after two documents
  await P(() => { const n = __puna.npcs.archivist; __puna.tp(n.x + 1.5, n.z + 1.5); }); await p.waitForTimeout(350);
  const t1 = await P(() => { const t = __puna.target(); return t && t.msg; }); await hold(700); await p.waitForTimeout(300);
  const c1 = await P(() => __puna.cs() && { id: __puna.cs().id, who: __puna.cs().who });
  for (let i = 0; i < 10; i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(100); }
  const st1 = await P(() => __puna.save.story.step);
  log.push(['ch1', { t1, c1, st1 }]); if (!/Attorney General/.test(t1 || '') || !c1 || c1.id !== 'afterReading' || st1 !== 1) fail('ch1', { t1, c1, st1 });
  // 2. after that, he gives advice there too
  await hold(700); await p.waitForTimeout(200);
  const ag = await P(() => ({ h: document.getElementById('menu-h').textContent, layer: document.getElementById('menu-layer').textContent, n: document.querySelectorAll('#menu-items .shop-item').length }));
  await closeMenu(); log.push(['agPuna', ag]); if (ag.h !== 'Office of the Attorney General' || ag.layer !== 'KHPA Reading Room' || ag.n < 6) fail('agPuna', ag);
  // 3. the gym menu and Moa Fight
  await P(() => { const s = __puna.save; s.story.step = 14; s.story.hilo = true; s.khpaId = true; s.v25.gymMet = true; __puna.openGymMenu(); }); await p.waitForTimeout(200);
  const gym = await P(() => [...document.querySelectorAll('#menu-items [data-mf]')].map(b => b.getAttribute('data-mf')).join());
  await P(() => document.querySelector('[data-mf="gym"]').click()); await p.waitForTimeout(300);
  const mf = await P(() => MoaFight.isOpen()); await P(() => MoaFight.close()); await p.waitForTimeout(150);
  log.push(['gym', { gym, mf }]); if (gym !== 'gym,practice,quarry,easier,classic' || !mf) fail('gym', { gym, mf });   // (v5.0: the Quarry row)
  // 4. a Kona game opens
  await P(() => __puna.openKona('fish')); await p.waitForTimeout(200); const kf = await P(() => KonaFun.isOpen()); await P(() => KonaFun.close());
  log.push(['kona', kf]); if (!kf) fail('kona', kf);
  // 5. filing a Hale business gives the license a term
  await P(() => { const s = __puna.save; s.silver = 3; s.ch4.mower = true; s.story.ch2Done = true; }); await P(() => __puna.openMenu('biz')); await p.waitForTimeout(200);
  const biz0 = await P(() => [...document.querySelectorAll('#menu-items button')].map(b => b.textContent).slice(0, 6));
  await P(() => { const b = [...document.querySelectorAll('#menu-items button')].find(b => /^File/.test(b.textContent)); if (b) b.click(); }); await p.waitForTimeout(400);
  for (let i = 0; i < 8; i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(100); }
  await P(() => { const c = document.getElementById('cert-close'); if (c && getComputedStyle(document.getElementById('cert')).display !== 'none') c.click(); });
  const biz = await P(() => ({ cert: __puna.save.biz.cert, ok: __puna.bizOk(), left: __puna.licLeft('biz') }));
  log.push(['biz', { biz0, biz }]); if (!biz.cert || !biz.ok || biz.left !== 30) fail('biz', { biz0, biz });
  // 6. a quiet minute in Hilo and inside the office
  await closeMenu(); await P(() => { const d = __puna.PLACES.hiloOffice.door; __puna.tp(d.x, d.z + 6); }); await p.waitForTimeout(20000);
  await P(() => __puna.enterOffice()); await p.waitForTimeout(2000); for (let i = 0; i < 8; i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(100); }
  await p.waitForTimeout(20000);
  const q = await P(() => ({ area: __puna.save.area, inside: __puna.OFF.inside, zone: __puna.zone() }));
  log.push(['quiet', q]); if (q.area !== 'office' || !q.inside) fail('quiet', q);
  } catch (e) { log.push(['FAILED', String(e.message || e).slice(0, 300)]); }
  for (const [k, v] of log) console.log(k.padEnd(10), JSON.stringify(v));
  console.log('ERRORS:', errs.length ? errs.join(' | ') : 'none');
  await b.close(); })();
