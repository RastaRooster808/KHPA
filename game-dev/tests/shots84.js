const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); await p.goto(URL); await p.waitForFunction(() => window.__puna); const P = (f, a) => p.evaluate(f, a);
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 9; s.v36.news39 = true; s.v40.news = true; document.getElementById('start').click(); });
  await p.waitForTimeout(700); for (let i = 0; i < 6; i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(80); }
  await P(() => __puna.lmOpen()); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/v42-menu.png' });
  const set = [[3, ['dread', 'iziah'], 0, 'start'], [18, ['rooster', 'hen'], 1300, 'rise'], [7, ['iziah', 'dread'], 0, 'surge'], [20, ['hen', 'rooster'], 0, 'boss']];
  for (const s of set) {
    await P((s) => { const D = window.LeleMoa._debug; D.start({ mode: 'coop', players: 2, skins: s[1], level: s[0] }); const S = D.state(); S.players.forEach(q => { q.inv = 999; }); if (S.cloud) S.cloud.wait = 0;
      if (s[3] === 'surge') { D.step(1 / 30, 60); S.surgeT = 0; D.step(1 / 30, 110); } else if (s[3] === 'boss') { D.step(1 / 30, 400); } else D.step(1 / 30, s[2] || 140);
      if (s[3] === 'rise') { S.cloud.x = 480; S.cloud.wait = 0; D.rain(0); D.step(1 / 30, 25); }
      S.players.forEach(q => { q.inv = 0; }); }, s);
    await p.waitForTimeout(300); await p.screenshot({ path: 'shots/v42-' + s[3] + '.png' });
  }
  await b.close(); })();
