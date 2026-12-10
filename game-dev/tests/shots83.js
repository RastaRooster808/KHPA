const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); await p.goto(URL); await p.waitForFunction(() => window.__puna); const P = (f, a) => p.evaluate(f, a);
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 9; s.v36.news39 = true; s.v40.news = true; document.getElementById('start').click(); });
  await p.waitForTimeout(700); for (let i = 0; i < 6; i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(80); }
  await P(() => __puna.lmOpen()); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/v41-lm-menu.png' });
  for (const lv of [1, 10, 64, 135]) {
    await P((lv) => { const D = window.LeleMoa._debug; D.start({ mode: 'coop', players: 2, level: lv }); D.step(1 / 60, 150); const S = D.state(); S.players.forEach(q => { q.inv = 0; }); }, lv);
    await p.waitForTimeout(500); await p.screenshot({ path: 'shots/v41-lm-' + lv + '.png' });
  }
  await P(() => window.LeleMoa.close());
  await P(() => { const q = __puna.PLACES.seaViewSeat.stand; __puna.tp(q.x, q.z); __puna.save.day = 6; __puna.drumOpen(); }); await p.waitForTimeout(5600); await p.screenshot({ path: 'shots/v41-drums.png' });
  await b.close(); })();
