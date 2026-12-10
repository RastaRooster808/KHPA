// DOM screenshots for v3.5 (the stub draws no 3D): the floating prompt, its hold ring, and a mission beat's letterbox title.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch();
  for (const vp of [{ n: 'desk', w: 1180, h: 820, touch: false }, { n: 'ipad', w: 820, h: 1180, touch: true }]) {
    const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: vp.touch, isMobile: vp.touch });
    await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    const p = await ctx.newPage(); await p.goto(URL); await p.waitForFunction(() => window.__puna); const P = (f, a) => p.evaluate(f, a);
    await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 1; s.tod = 10; document.getElementById('start').click(); });
    await p.waitForTimeout(700); for (let i = 0; i < 6; i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(80); }
    const ku = await P(() => { const n = __puna.npcs.kupuna; return { x: n.x, z: n.z }; });
    await P(([x, z]) => __puna.tp(x + 3.5, z), [ku.x, ku.z]); await p.waitForTimeout(400);
    await P(() => { document.querySelector('#iprompt').style.setProperty('--p', '0.45'); });
    await p.screenshot({ path: `shots/v35-prompt-${vp.n}.png` });
    const R = await P(() => __puna.rings()); const pg = R.list.find(r => r.id === 'palmGuard');
    await P(([x, z]) => __puna.tp(x + 6, z), [pg.x, pg.z]); await p.waitForTimeout(250);
    for (const dx of [3, 2, 1, 0.2]) { await P(([x, z]) => __puna.setPos(x, z), [pg.x + dx, pg.z]); await p.waitForTimeout(120); }
    await p.waitForTimeout(700); await p.screenshot({ path: `shots/v35-beat-${vp.n}.png` });
    await ctx.close();
  }
  await b.close(); })();
