// screenshots: the booth before and after the photo, and the ID certificate, at desktop and iPad portrait sizes
const { chromium, devices } = require('playwright'); const fs = require('fs'); const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8');
(async () => { const b = await chromium.launch();
  for (const [name, opt] of [['desk', { viewport: { width: 1180, height: 820 } }], ['ipad', devices['iPad (gen 7)']]]) {
    const ctx = await b.newContext(opt); await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    const p = await ctx.newPage(); await p.goto('file:///home/claude/khpa-game/game/puna.html?debug'); await p.waitForFunction(() => window.__puna);
    await p.evaluate(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 6; s.khpaId = true; document.getElementById('start').click(); }); await p.waitForTimeout(400);
    await p.evaluate(() => __puna.openIdPhoto()); await p.waitForTimeout(200); await p.screenshot({ path: __dirname + '/shots/booth-' + name + '.png' });
    await p.evaluate(() => document.getElementById('idp-snap').click()); await p.waitForTimeout(2500); await p.screenshot({ path: __dirname + '/shots/booth2-' + name + '.png' });
    await p.evaluate(() => document.getElementById('idp-use').click()); await p.waitForTimeout(200);
    await p.evaluate(() => __puna.openCert('id')); await p.waitForTimeout(300); await p.screenshot({ path: __dirname + '/shots/cert-' + name + '.png' });
    await ctx.close(); }
  await b.close(); })();
