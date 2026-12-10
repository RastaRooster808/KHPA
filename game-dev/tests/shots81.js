const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); await p.goto(URL); await p.waitForFunction(() => window.__puna); const P = (f, a) => p.evaluate(f, a);
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 6; s.coins = 801; s.v36.news39 = true; s.wardrobe.owned.push('rooster-tee'); s.wardrobe.wearing = 'rooster-tee'; document.getElementById('start').click(); });
  await p.waitForTimeout(700); for (let i = 0; i < 6; i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(80); }
  await P(() => __puna.openMenu('studio')); await p.waitForTimeout(900); await p.screenshot({ path: 'shots/v39-studio.png' });
  await b.close(); })();
