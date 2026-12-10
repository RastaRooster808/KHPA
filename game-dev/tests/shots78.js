// DOM screenshots for v3.6 (the stub draws no 3D): the mission intro (letterbox, title, the line) and the mission bar.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch();
  for (const vp of [{ n: 'ipad', w: 820, h: 1180, touch: true }, { n: 'desk', w: 1180, h: 820, touch: false }]) {
    const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: vp.touch, isMobile: vp.touch });
    await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    const p = await ctx.newPage(); await p.goto(URL); await p.waitForFunction(() => window.__puna); const P = (f, a) => p.evaluate(f, a);
    await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 6; s.tod = 13; document.getElementById('start').click(); });
    await p.waitForTimeout(700); for (let i = 0; i < 6; i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(80); }
    await P(() => __puna.missionStart('mission_01_harbor_watch')); await p.waitForTimeout(2600);
    await p.screenshot({ path: `shots/v36-intro-${vp.n}.png` });
    for (let i = 0; i < 4; i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(90); }
    const g = await P(() => __puna.mPoint('mission_01_harbor_watch', __puna.missionDef('mission_01_harbor_watch').goal.at)); await P(([x, z]) => __puna.setPos(x, z), [g.x, g.z]);
    await P(() => __puna.missionProg(0.4)); await p.waitForTimeout(400); await p.screenshot({ path: `shots/v36-bar-${vp.n}.png` });
    await ctx.close();
  }
  await b.close(); })();
