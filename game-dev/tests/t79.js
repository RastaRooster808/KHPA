// v3.7 Wardrobe: slots (shirt / head / shorts) from owned outfits, prints on the shirt (front and back decals), the side sheet with
// its preview camera, the Kingdom tees at the Rasta Rooster booth, the mix surviving a reload, and a mission that asks for a look.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]);
  try {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__puna);
  const P = (f, a) => p.evaluate(f, a);
  const skipAll = async (n) => { for (let i = 0; i < (n || 8); i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(80); } };
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 6; s.coins = 200; s.tod = 13; s.popoChance = 0; document.getElementById('start').click(); });
  await p.waitForTimeout(800); await skipAll(6);

  const w0 = await P(() => __puna.wardrobe()); (w0.torso === 'classic' && w0.headKind === 'ipu' && w0.decals.length === 0 ? ok : fail)('starts in Iziah Classic', w0);
  (await P(() => ['crest', 'crown', 'khpa', 'motto', 'lattice'].every(id => __puna.printTex(id))) ? ok : fail)('print textures', true);

  // the booth sells the Kingdom tees
  await P(() => { const h = __puna.HUB; __puna.tp(h.x, h.z); __puna.openMenu('rrBooth'); }); await p.waitForTimeout(300);
  const booth = await P(() => Array.from(document.querySelectorAll('#menu .shop-item b')).map(e => e.textContent));
  (['Kingdom Crest Tee · 40 KC', 'Royal Crown Tee · 35 KC', 'Kapa Lattice Tee · 30 KC'].every(t => booth.indexOf(t) >= 0) ? ok : fail)('Kingdom tees at the booth', booth);
  const bought = await P(() => { const row = Array.from(document.querySelectorAll('#menu .shop-item')).find(r => /Kingdom Crest Tee/.test(r.textContent)); const btn = row && row.querySelector('button'); if (btn) btn.click(); return { coins: __puna.save.coins, owned: __puna.save.wardrobe.owned.slice(), w: __puna.wardrobe() }; });
  (bought.owned.indexOf('kingdom-crest-tee') >= 0 && bought.coins === 160 && bought.w.torso === 'kingdom-crest-tee' && bought.w.decals.join() === 'print:crest:front,print:motto:back' ? ok : fail)('buy and wear the crest tee (prints front and back)', bought);
  await P(() => { const c = document.getElementById('menu-close'); if (c) c.click(); }); await p.waitForTimeout(200);

  // the sheet: Bag → Wardrobe
  await P(() => { __puna.save.wardrobe.owned.push('rooster-tee', 'work-kit', 'royal-crown-tee', 'khpa-tee'); });
  await P(() => __puna.openBag()); await p.waitForTimeout(250);
  await P(() => document.getElementById('bag-wardrobe').click()); await p.waitForTimeout(400);
  const sheet = await P(() => { const o = document.getElementById('wardrobe'); return { shown: getComputedStyle(o).display !== 'none', torso: document.querySelectorAll('#wd-torso .wd-item').length, head: Array.from(document.querySelectorAll('#wd-head .wd-item span')).map(e => e.textContent), legs: document.querySelectorAll('#wd-legs .wd-item').length, on: document.querySelector('#wd-torso .wd-item.on span').textContent, focus: document.activeElement && document.activeElement.className, perk: document.getElementById('wd-perk').textContent, w: __puna.wardrobe() }; });
  (sheet.shown && sheet.torso === 6 && sheet.head.indexOf('Knitted tam') >= 0 && sheet.head.indexOf('Ipu helmet') >= 0 && sheet.on === 'Kingdom Crest Tee' && /wd-item/.test(sheet.focus) && /no power-up/.test(sheet.perk) && /kingdom/.test(sheet.perk) && sheet.w.open ? ok : fail)('Wardrobe sheet', sheet);
  // the preview camera sits in front of Iziah
  const pc = await P(() => { const c = __puna.cam35(), q = __puna.pos(); return (c.x - q.x) * Math.sin(q.heading) + (c.z - q.z) * Math.cos(q.heading); });
  (pc > 2 ? ok : fail)('preview camera in front', +pc.toFixed(2));
  // mix: tam on the head, work-kit shorts, shirt stays
  await P(() => { const btn = Array.from(document.querySelectorAll('#wd-head .wd-item')).find(x => /tam/.test(x.textContent)); btn.click(); });
  await P(() => { const btn = document.querySelector('#wd-legs .wd-item[data-id="work-kit"]'); if (btn) btn.click(); });
  const mix = await P(() => __puna.wardrobe());
  (mix.torso === 'kingdom-crest-tee' && mix.headKind === 'tam' && mix.legs === 'work-kit' && mix.decals.length === 2 ? ok : fail)('mix and match', mix);
  await P(() => document.querySelector('#wd-torso .wd-item[data-id="royal-crown-tee"]').click());
  const crown = await P(() => __puna.wardrobe()); (crown.torso === 'royal-crown-tee' && crown.decals.join() === 'print:crown:front' && crown.headKind === 'tam' ? ok : fail)('shirt swap keeps the head', crown);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  ((await P(() => __puna.wardrobe().open)) === false ? ok : fail)('Escape closes the sheet', null);

  // a mission that asks for a look
  await P(() => __puna.missionAdd({ missionId: 'mission_dress', title: 'Dress test', relativeTo: 'kaimu', trigger: { type: 'none' }, outfit: { tags: ['khpa'], hint: 'Wear a KHPA tee for this one.' }, goal: { type: 'reach', at: [0, 0, 0], radius: 200 } }));
  const r1 = await P(() => ({ ok: __puna.missionStart('mission_dress'), toast: document.getElementById('toasts').textContent }));
  await P(() => { __puna.save.wardrobe.wearing = 'kapa-lattice-tee'; __puna.save.wardrobe.owned.push('kapa-lattice-tee'); __puna.applyOutfit ? __puna.applyOutfit() : null; });
  const r2 = await P(() => ({ tags: __puna.wardrobe().tags, has: __puna.outfitHas(['khpa']), ok: __puna.missionStart('mission_dress') }));
  await skipAll(4); await p.waitForTimeout(300); await skipAll(4);
  (r1.ok === false && /KHPA tee/.test(r1.toast || '') && r2.has && r2.ok ? ok : fail)('mission asks for a look', { r1, r2 });

  // the mix survives a reload
  await P(() => { __puna.save.wardrobe.wearing = 'royal-crown-tee'; __puna.persist ? __puna.persist() : __puna.save && localStorage.setItem('khpa_puna_save', JSON.stringify(__puna.save)); });
  await p.reload(); await p.waitForFunction(() => window.__puna); await p.waitForTimeout(600);
  const re = await P(() => __puna.wardrobe()); (re.torso === 'royal-crown-tee' && re.headKind === 'tam' && re.legs === 'work-kit' && re.decals.join() === 'print:crown:front' ? ok : fail)('mix survives a reload', re);

  ok('errors', errs.length ? errs.slice(0, 5) : 'none'); if (errs.length) fail('page errors', errs.slice(0, 5));
  } catch (e) { fail('exception', e.message); }
  log.forEach(l => console.log(l[0] + ':', JSON.stringify(l[1])));
  console.log(log.filter(l => /^FAILED/.test(l[0])).length ? 'T79 FAIL' : 'T79 PASS');
  await b.close(); })();
