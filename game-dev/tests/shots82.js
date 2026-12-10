const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch();
  for (const vp of [[1180, 820, 'land'], [820, 1180, 'port']]) {
  const ctx = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, hasTouch: true, isMobile: true });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); await p.goto(URL); await p.waitForFunction(() => window.__puna); const P = (f, a) => p.evaluate(f, a);
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 6; s.v36.news39 = true; s.v40.news = true; s.v40.met = true; document.getElementById('start').click(); });
  await p.waitForTimeout(700); for (let i = 0; i < 6; i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(80); }
  await P(() => __puna.zwSortOpen()); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/v40-sort-' + vp[2] + '.png' });
  await P(() => { const it = __puna.zwCurItem(); __puna.zwChoose(it.k === 'glass' ? 'metal' : 'glass'); }); await p.waitForTimeout(200); await p.screenshot({ path: 'shots/v40-sort-wrong-' + vp[2] + '.png' });
  await P(() => document.getElementById('zw-close').click()); await P(() => { __puna.save.v40.sorted.plastic = 5; __puna.zwReactorOpen(); }); await p.waitForTimeout(300);
  await P(() => { const Z = __puna.ZWG; Z.heat = true; for (let i = 0; i < 12; i++) __puna.zwGameTick(0.15); Z.heat = false; }); await p.waitForTimeout(100); await p.screenshot({ path: 'shots/v40-reactor-' + vp[2] + '.png' });
  await P(() => document.getElementById('zw-close').click()); await P(() => __puna.openMenu('zw')); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/v40-menu-' + vp[2] + '.png' });
  await ctx.close(); }
  await b.close(); })();
