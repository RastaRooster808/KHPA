// v3.8 Rasta Rooster tees: at the booth, bought and worn, with the right prints front and back, and their look tags.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]);
  try {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__puna);
  const P = (f, a) => p.evaluate(f, a);
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 6; s.coins = 200; s.tod = 13; document.getElementById('start').click(); });
  await p.waitForTimeout(800); for (let i = 0; i < 6; i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(80); }
  (await P(() => ['irie', 'jah', 'rooster', 'drum'].every(id => __puna.printTex(id))) ? ok : fail)('Rasta Rooster print textures', true);
  await P(() => __puna.openMenu('rrBooth')); await p.waitForTimeout(300);
  const booth = await P(() => ({ sub: document.getElementById('menu-sub').textContent, items: Array.from(document.querySelectorAll('#menu .shop-item b')).map(e => e.textContent) }));
  (booth.sub === 'Kingdom tees and Rasta Rooster tees' && ['Irie Tribe Tee · 35 KC', 'Jah Kingdom Come Tee · 35 KC', 'Rasta Rooster Kendama Tee · 40 KC'].every(t => booth.items.indexOf(t) >= 0) ? ok : fail)('booth stocks the Rasta Rooster tees', booth);
  const want = { 'Irie Tribe Tee': 'print:irie:front,print:drum:back', 'Jah Kingdom Come Tee': 'print:jah:front', 'Rasta Rooster Kendama Tee': 'print:rooster:front' };
  let coins = 200;
  for (const name of Object.keys(want)) {
    const r = await P((name) => { const row = Array.from(document.querySelectorAll('#menu .shop-item')).find(x => x.querySelector('b').textContent.indexOf(name) === 0); row.querySelector('button').click(); return { coins: __puna.save.coins, w: __puna.wardrobe() }; }, name);
    const cost = name === 'Rasta Rooster Kendama Tee' ? 40 : 35; coins -= cost;
    (r.coins === coins && r.w.decals.join() === want[name] && r.w.tags.indexOf('rasta-rooster') >= 0 ? ok : fail)('buy and wear ' + name, r);
    await p.waitForTimeout(150);
  }
  const head = await P(() => __puna.wardrobe().headKind); (head === 'cap' ? ok : fail)('Kendama tee comes with a cap', head);
  ok('errors', errs.length ? errs.slice(0, 5) : 'none'); if (errs.length) fail('page errors', errs.slice(0, 5));
  } catch (e) { fail('exception', e.message); }
  log.forEach(l => console.log(l[0] + ':', JSON.stringify(l[1])));
  console.log(log.filter(l => /^FAILED/.test(l[0])).length ? 'T80 FAIL' : 'T80 PASS');
  await b.close(); })();
