// v3.9: Savy Studio stocks the print tees, shop rows show the print, the top row opens the Wardrobe, the Rasta Rooster Tee wears
// the rooster art, and the one-time note from the Rooster says where to look.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]);
  try {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__puna);
  const P = (f, a) => p.evaluate(f, a);
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 6; s.coins = 300; s.tod = 13; s.rooster.auto = true; document.getElementById('start').click(); });
  await p.waitForTimeout(700); for (let i = 0; i < 6; i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(80); }
  await p.waitForTimeout(5500);
  const news = await P(() => ({ flag: __puna.save.v36.news39, say: (document.getElementById('rsay') || {}).textContent || '' }));
  (news.flag === true && /Wardrobe/.test(news.say) ? ok : fail)('one-time note from the Rooster', news);
  await P(() => __puna.openMenu('studio')); await p.waitForTimeout(300);
  const st = await P(() => { const rows = Array.from(document.querySelectorAll('#menu-items .shop-item')); return { first: rows[0] && rows[0].querySelector('b').textContent, names: rows.map(r => r.querySelector('b').textContent), sw: document.querySelectorAll('#menu-items .shop-item .wd-sw').length, outfits: document.querySelectorAll('#menu-items button[data-outfit]').length }; });
  (st.first === 'Mix & match in the Wardrobe' && st.names.some(n => /^Irie Tribe Tee · 35 KC/.test(n)) && st.names.some(n => /^Kingdom Crest Tee · 40 KC/.test(n)) && st.sw === st.outfits && st.sw >= 12 ? ok : fail)('Savy Studio: every tee, with swatches, and the Wardrobe row', st);
  const rr = await P(() => { const row = Array.from(document.querySelectorAll('#menu-items .shop-item')).find(r => /^Rasta Rooster Tee/.test(r.querySelector('b').textContent)); row.querySelector('button').click(); return __puna.wardrobe(); });
  (rr.torso === 'rooster-tee' && rr.decals.join() === 'print:rooster:front' && rr.tags.indexOf('rasta-rooster') >= 0 ? ok : fail)('Rasta Rooster Tee wears the rooster art', rr);
  await P(() => document.querySelector('#menu-items .wd-open-row button').click()); await p.waitForTimeout(300);
  const wo = await P(() => ({ wardrobe: __puna.wardrobe().open, menu: getComputedStyle(document.getElementById('menu')).display }));
  (wo.wardrobe && wo.menu === 'none' ? ok : fail)('Open Wardrobe from the shop', wo);
  await P(() => __puna.wardClose());
  await p.reload(); await p.waitForFunction(() => window.__puna); await p.waitForTimeout(300);
  await P(() => document.getElementById('start').click()); await p.waitForTimeout(5500);
  const again = await P(() => (document.getElementById('rsay') || {}).textContent || '');
  (!/check your Bag: get one Wardrobe/.test(again) ? ok : fail)('the note shows only once', again);
  ok('errors', errs.length ? errs.slice(0, 5) : 'none'); if (errs.length) fail('page errors', errs.slice(0, 5));
  } catch (e) { fail('exception', e.message); }
  log.forEach(l => console.log(l[0] + ':', JSON.stringify(l[1]).slice(0, 600)));
  console.log(log.filter(l => /^FAILED/.test(l[0])).length ? 'T81 FAIL' : 'T81 PASS');
  await b.close(); })();
