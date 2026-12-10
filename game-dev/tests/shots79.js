// DOM screenshots for v3.7: the Wardrobe sheet (desktop side sheet, phone bottom sheet) and the five prints at full size.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch();
  for (const vp of [{ n: 'ipad', w: 820, h: 1180, touch: true }, { n: 'phone', w: 390, h: 844, touch: true }]) {
    const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: vp.touch, isMobile: vp.touch });
    await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    const p = await ctx.newPage(); await p.goto(URL); await p.waitForFunction(() => window.__puna); const P = (f, a) => p.evaluate(f, a);
    await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 6; s.wardrobe.owned.push('kingdom-crest-tee', 'royal-crown-tee', 'kapa-lattice-tee', 'khpa-tee', 'rooster-tee'); s.wardrobe.wearing = 'kingdom-crest-tee'; document.getElementById('start').click(); });
    await p.waitForTimeout(700); for (let i = 0; i < 6; i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(80); }
    await P(() => __puna.wardOpen()); await p.waitForTimeout(700); await p.screenshot({ path: `shots/v37-wardrobe-${vp.n}.png` });
    if (vp.n === 'ipad') {
      await P(() => { const d = document.createElement('div'); d.id = 'printsheet'; d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#555;display:flex;flex-wrap:wrap;gap:12px;padding:12px';
        [['crest', '#14233c'], ['motto', '#14233c'], ['crown', '#17171b'], ['khpa', '#1b2a4a'], ['lattice', '#efe6cf']].forEach(([id, bg]) => { const t = __puna.printTex(id); }); document.body.appendChild(d); });
      await p.waitForTimeout(500);
      await P(() => { const d = document.getElementById('printsheet'); [['crest', '#14233c'], ['motto', '#14233c'], ['crown', '#17171b'], ['khpa', '#1b2a4a'], ['lattice', '#efe6cf']].forEach(([id, bg]) => { const c = document.createElement('canvas'); c.width = c.height = 256; c.style.background = bg; d.appendChild(c); __puna.printDraw(id, c); }); });
      await p.waitForTimeout(600); await p.screenshot({ path: `shots/v37-prints.png` });
    }
    await ctx.close();
  }
  await b.close(); })();
