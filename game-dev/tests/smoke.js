// Smoke test: the game loads with the three.js stand-in, starts, runs for a few seconds, and reports page errors.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.goto(URL); try { await p.waitForFunction(() => window.__puna, null, { timeout: 15000 }); } catch (e) { console.log('NO __puna'); }
  console.log('loaded', await p.evaluate(() => ({ puna: !!window.__puna, kf: !!window.KonaFun, mf: !!window.MoaFight, art: !!window.KHPA_ART })));
  await p.evaluate(() => { const st = document.getElementById('start'); if (st) st.click(); }); await p.waitForTimeout(3000);
  console.log('area', await p.evaluate(() => window.__puna && __puna.save && __puna.save.area));
  console.log('ERRORS:', errs.length ? errs.join(' || ') : 'none'); await b.close(); })();
