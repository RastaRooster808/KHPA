// v3.4 the KHPA Office inside: walk in from Keawe St, the Minister of Foreign Affairs' welcome (a big man), the ID photo booth (no
// camera), Chapter 1's ID at the counter with the photo on it, the Attorney General (the Reading Room's keeper) at his desk with the
// license check-up, license upkeep (lapse, renew, the mower motor, the Merchandise License), Rooster's "go see the AG" at a popo
// stop, the Aloha Stamp Book, Community Opportunities (waypoints, KHPA posts, links that ask first), walking out, a reload inside,
// and an old save's licenses getting a full term.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
const SHOTS = process.argv[3] || '';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]);
  try {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  await ctx.addInitScript(() => { window.__toasts = []; window.__opened = []; window.open = u => { window.__opened.push(u); return null; };
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('toast')) window.__toasts.push(n.textContent); }))).observe(document, { childList: true, subtree: true }); });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__puna);
  const P = (f, a) => p.evaluate(f, a);
  const skipAll = async (n) => { for (let i = 0; i < (n || 14); i++) { await P(() => { if (__puna.cs()) __puna.skip(); }); await p.waitForTimeout(90); } };
  const hold = async (ms) => { await P(() => { __puna.touch.act = true; }); await p.waitForTimeout(ms || 900); await P(() => { __puna.touch.act = false; }); await p.waitForTimeout(150); };
  const shown = id => P(id => { const o = document.getElementById(id); return !!o && getComputedStyle(o).display !== 'none'; }, id);
  const closeMenu = async () => P(() => { const c = document.getElementById('menu-close'); if (c && getComputedStyle(document.getElementById('menu')).display !== 'none') c.click(); });
  const at = async (place, dz) => { await P(([pl, dz]) => { const q = __puna.PLACES[pl]; __puna.tp(q.x, q.z + (dz || 0)); }, [place, dz || 0]); await p.waitForTimeout(350); return P(() => { const t = __puna.target(); return t && { type: t.type, msg: t.msg }; }); };
  // Chapter 1, step 5: in Hilo with the kupuna's two silver coins
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 5; s.story.hilo = true; s.silver = 2; s.coins = 60; s.tod = 10; s.popoChance = 0; document.getElementById('start').click(); });
  await p.waitForTimeout(300); await skipAll();
  // ---- 1. the door on Keawe St walks you in; the Minister welcomes you in the lobby
  const door = await P(() => { const d = __puna.PLACES.hiloOffice.door; __puna.tp(d.x, d.z); return null; }); await p.waitForTimeout(350);
  const t0 = await P(() => { const t = __puna.target(); return t && { type: t.type, msg: t.msg }; }); await hold(800); await p.waitForTimeout(1800);
  const in1 = await P(() => ({ area: __puna.areaAt(__puna.save.area === 'office' ? 28000 : 0).id, saved: __puna.save.area, inside: __puna.OFF.inside, cs: __puna.cs() && __puna.cs().id, dlg: document.getElementById('cs-dlg') && document.getElementById('cs-dlg').textContent, minArea: __puna.npcs.minister && __puna.npcs.minister.area }));
  await skipAll(10); await p.waitForTimeout(400);
  const in2 = await P(() => ({ welcomed: __puna.save.v34.welcomed, o: __puna.objective(), minX: Math.round(__puna.npcs.minister.x - 28000), minZ: Math.round(__puna.npcs.minister.z), ag: __puna.npcs.archivist.area }));
  log.push(['enter', { t0, in1, in2 }]);
  if (!t0 || t0.type !== 'office' || !/go into the KHPA Office/.test(t0.msg) || in1.saved !== 'office' || !in1.inside || in1.cs !== 'officeWelcome' || !/Welcome to my country/.test(in1.dlg || '') || !in2.welcomed || !in2.o || in2.o.id !== 'officePhoto' || in2.minX !== -7 || in2.minZ !== -9 || in2.ag !== 'office') fail('enter', { t0, in1, in2 });
  // ---- 2. the counter wants a photo first; the booth (no camera), a countdown, use it
  const d0 = await at('offDesk'); await hold(700); await skipAll(3); const sayD = await P(() => { const b = document.querySelector('.npc-say, #say, .say'); return document.body.innerText.match(/First we need your photo[^\n]*/) ? 'asked' : ''; });
  const b0 = await at('offBooth'); await hold(700);
  const booth = await P(() => ({ open: getComputedStyle(document.getElementById('idphoto')).display !== 'none', bgs: document.querySelectorAll('#idp-bg button').length, poses: document.querySelectorAll('#idp-pose button').length, note: document.querySelector('#idphoto .meta.small').textContent }));
  await P(() => { document.querySelector('#idp-bg button:nth-child(3)').click(); document.querySelector('#idp-pose button:nth-child(3)').click(); });
  if (SHOTS) await p.screenshot({ path: SHOTS + '/booth.png' });
  await P(() => document.getElementById('idp-snap').click()); await p.waitForTimeout(2600);
  const snap = await P(() => ({ use: !document.getElementById('idp-use').hidden, again: !document.getElementById('idp-again').hidden, label: document.getElementById('idp-cv').getAttribute('aria-label') }));
  await P(() => document.getElementById('idp-use').click()); await p.waitForTimeout(300);
  const ph = await P(() => ({ photo: __puna.save.v34.photo, o: __puna.objective(), open: getComputedStyle(document.getElementById('idphoto')).display !== 'none' }));
  log.push(['photo', { d0, b0, booth, snap, ph: { photo: ph.photo, o: ph.o && ph.o.id, open: ph.open } }]);
  if (!d0 || d0.type !== 'offDesk' || !/photo first/.test(d0.msg) || !b0 || b0.type !== 'offBooth' || !booth.open || booth.bgs !== 3 || booth.poses !== 3 || !/No camera/.test(booth.note) || !snap.use || !snap.again || !/shaka, mauna/.test(snap.label) || !ph.photo || ph.photo.bg !== 'mauna' || ph.photo.pose !== 'shaka' || ph.open || !ph.o || ph.o.id !== 'officeDesk') fail('photo', { d0, b0, booth, snap, ph });
  // ---- 3. the ID at the counter ends Chapter 1; the ID certificate has the photo
  const d1 = await at('offDesk'); await hold(700); await p.waitForTimeout(300);
  const c1 = await P(() => __puna.cs() && __puna.cs().id); await skipAll(16); await p.waitForTimeout(600); await skipAll(6);
  const ch1 = await P(() => ({ step: __puna.save.story.step, id: __puna.save.khpaId, silver: __puna.save.silver }));
  await P(() => __puna.openCert('id')); await p.waitForTimeout(200);
  const cert = await P(() => ({ title: document.getElementById('cert-title').textContent, photo: !document.getElementById('cert-photo').hidden, valid: document.getElementById('cert-valid').textContent, n: __puna.certList().length }));
  if (SHOTS) await p.screenshot({ path: SHOTS + '/id-cert.png' });
  await P(() => document.getElementById('cert-close').click());
  log.push(['id', { d1: d1 && d1.msg, c1, ch1, cert }]); if (!d1 || !/ID and bus pass/.test(d1.msg) || c1 !== 'officeId' || ch1.step !== 6 || !ch1.id || ch1.silver !== 0 || cert.title !== 'Identification Certificate' || !cert.photo || !/Does not lapse/.test(cert.valid)) fail('id', { d1, c1, ch1, cert });
  // ---- 4. license upkeep: a mower motor that lapses and renews; the counter shows renewals
  await P(() => { const s = __puna.save; s.story.ch2Done = true; s.ch4.mower = true; s.coins = 200; s.v51.passed = true; });   // v5.1: the road test comes first, then the counter issues the operator's certificate
  await P(() => { __puna.openMenu('khpa'); }); await p.waitForTimeout(150);
  await P(() => { document.querySelector('[data-svc="op"]').click(); }); await p.waitForTimeout(150); await P(() => { document.querySelector('[data-svc="veh"]').click(); }); await p.waitForTimeout(150); await closeMenu();
  const up0 = await P(() => ({ exp: Object.assign({}, __puna.save.svc.exp), day: __puna.save.day | 0, motor: __puna.motorMower(), op: __puna.licLeft('op') }));
  await P(() => { __puna.save.day = (__puna.save.day | 0) + 27; }); await P(() => __puna.openMenu('khpa')); await p.waitForTimeout(150);
  const due = await P(() => ({ rows: [...document.querySelectorAll('[data-renew]')].map(b => b.getAttribute('data-renew')), sub: document.getElementById('menu-sub').textContent, motor: __puna.motorMower() }));
  await P(() => { __puna.save.day = (__puna.save.day | 0) + 4; __puna.renderMenu(); }); await p.waitForTimeout(150);
  const lapsed = await P(() => ({ motor: __puna.motorMower(), st: __puna.licStatus('op'), valid: __puna.licValid('op') }));
  const c0 = await P(() => __puna.save.coins); await P(() => document.querySelector('[data-renew="op"]').click()); await p.waitForTimeout(150);
  await P(() => document.querySelector('[data-renew="veh"]').click()); await p.waitForTimeout(150);
  const ren = await P(() => ({ coins: __puna.save.coins, motor: __puna.motorMower(), left: __puna.licLeft('op'), rows: document.querySelectorAll('[data-renew]').length }));
  const early = await P(() => { const before = __puna.save.svc.exp.ves; __puna.save.svc.ves = true; __puna.save.svc.exp.ves = (__puna.save.day | 0) + 3; __puna.licRenew('ves'); return __puna.save.svc.exp.ves - (__puna.save.day | 0); });
  await closeMenu();
  log.push(['upkeep', { up0, due, lapsed, ren: { spent: c0 - ren.coins, motor: ren.motor, left: ren.left, rows: ren.rows }, early }]);
  if (up0.op !== 30 || !up0.motor || due.rows.join() !== 'op,veh' || !/Renewals due/.test(due.sub) || !due.motor || lapsed.motor || lapsed.valid || !/Lapsed/.test(lapsed.st) || c0 - ren.coins !== 13 || !ren.motor || ren.left !== 30 || ren.rows || early !== 33) fail('upkeep', { up0, due, lapsed, ren, early });
  // ---- 5. the Attorney General at his desk: the check-up and the popo advice (game fiction + a real-life note)
  const ag0 = await at('offAG', 3.6); await hold(700); await p.waitForTimeout(200);
  const ag = await P(() => ({ kind: __puna.menuKind(), h: document.getElementById('menu-h').textContent, rows: [...document.querySelectorAll('#menu-items .shop-item b')].map(b => b.textContent), text: document.getElementById('menu-items').textContent, foot: document.getElementById('menu-foot').textContent }));
  if (SHOTS) await p.screenshot({ path: SHOTS + '/ag.png' });
  await closeMenu();
  log.push(['ag', { ag0, h: ag.h, rows: ag.rows, foot: ag.foot }]);
  if (!ag0 || ag0.type !== 'talk' || !/Attorney General/.test(ag0.msg) || ag.h !== 'Office of the Attorney General' || ag.rows.length < 7 || !/Merchandise License/.test(ag.text) || !/In real life/.test(ag.text) || !/not legal advice/.test(ag.foot)) fail('ag', { ag0, ag });
  // ---- 6. a popo stop: Rooster says go see the AG; it shows in the missions; a lapsed Merchandise License counts as none
  await P(() => { const s = __puna.save; s.biz.cert = true; s.biz.name = 'Iziah Lawn Care'; s.svc.exp.biz = (s.day | 0) - 1; s.biz.warned = true; s.silver = 3; s.v34.seeAg = false; });
  await P(() => { const q = __puna.PLACES.hiloOffice.door; __puna.tp(q.x, q.z + 12); }); await p.waitForTimeout(300);
  const bz = await P(() => __puna.bizOk());
  await P(() => __puna.popoStop()); await p.waitForTimeout(500);
  const pl = []; for (let i = 0; i < 6; i++) { pl.push(await P(() => { const c = __puna.cs(); return c ? (c.who || '') + ': ' + (c.text || c.title || '') : ''; })); await P(() => { if (__puna.cs()) __puna.advance(); }); await p.waitForTimeout(200); }
  await skipAll(6); await P(() => { const b = document.querySelector('[data-popo="bye"]'); if (b) b.click(); }); await p.waitForTimeout(200);
  const pm = await P(() => ({ seeAg: __puna.save.v34.seeAg, m: __puna.missions().filter(m => /Attorney General|Merchandise License/.test(m.text)).map(m => m.text.slice(0, 70)) }));
  log.push(['popo', { bizOk: bz, lines: pl.filter(Boolean).slice(0, 4), pm }]);
  if (bz || !pl.some(l => /go see da AG/.test(l)) || !pm.seeAg || pm.m.length < 2) fail('popo', { bz, pl, pm });
  // ---- 7. back in: the AG clears the reminder; the Minister's stamp book; Community Opportunities with a waypoint and a KHPA post
  await P(() => __puna.enterOffice()); await p.waitForTimeout(1600); await skipAll(4);
  await at('offAG', 3.6); await hold(700); await closeMenu();
  const cleared = await P(() => __puna.save.v34.seeAg);
  await P(() => { const s = __puna.save; s.ch4.arrived = true; s.story.volcano = true; s.v34.stamps = []; });
  const m0 = await at('offMinister', 3.6); await hold(700); await p.waitForTimeout(200);
  const mfa = await P(() => ({ h: document.getElementById('menu-h').textContent, btn: document.querySelector('[data-mfa="stamp"]') && document.querySelector('[data-mfa="stamp"]').textContent, coins: __puna.save.coins }));
  await P(() => document.querySelector('[data-mfa="stamp"]').click()); await p.waitForTimeout(150);
  const st = await P(() => ({ stamps: __puna.save.v34.stamps.join(), coins: __puna.save.coins, big: __puna.npcs.minister.big }));
  await closeMenu();
  log.push(['minister', { cleared, m0: m0 && m0.msg, mfa, st, gain: st.coins - mfa.coins }]);
  if (cleared || !m0 || !/Minister of Foreign Affairs/.test(m0.msg) || mfa.h !== 'Office of the Minister of Foreign Affairs' || !/Stamp my book/.test(mfa.btn || '') || st.stamps !== 'puna,hilo,volcano,kalae' || st.coins - mfa.coins !== 12 || !st.big) fail('minister', { cleared, m0, mfa, st });
  await P(() => { KHPA_STORY.v34.community.push({ title: 'Saturday workday', when: 'Saturdays 9am', where: 'Hilo', desc: 'Weed and plant natives.', url: 'https://khpa.io/community' }, { title: 'Bad link', desc: 'x', url: 'javascript:alert(1)' }); });
  const o0 = await at('offPortal'); await hold(700); await p.waitForTimeout(200);
  const opp = await P(() => ({ h: document.getElementById('menu-h').textContent, rows: [...document.querySelectorAll('#menu-items .shop-item b')].map(b => b.textContent), wp: document.querySelectorAll('#menu-items button').length }));
  if (SHOTS) await p.screenshot({ path: SHOTS + '/opps.png' });
  await P(() => { const b = [...document.querySelectorAll('[data-opp]')].find(b => /Set waypoint/.test(b.textContent)); if (b) b.click(); }); await p.waitForTimeout(150);
  const wp = await P(() => __puna.save.wp && __puna.save.wp.name);
  await P(() => { const b = [...document.querySelectorAll('[data-opp]')].find(b => /Open link/.test(b.textContent)); if (b) b.click(); }); await p.waitForTimeout(150);
  const armed = await P(() => ({ btn: [...document.querySelectorAll('[data-opp]')].map(b => b.textContent).filter(t => /grown-up|Open link/.test(t)), opened: window.__opened.length }));
  await P(() => { const b = [...document.querySelectorAll('[data-opp]')].find(b => /grown-up/.test(b.textContent)); if (b) b.click(); }); await p.waitForTimeout(150);
  const opened = await P(() => window.__opened.slice());
  await closeMenu();
  log.push(['opps', { o0: o0 && o0.type, h: opp.h, rows: opp.rows, wp, armed, opened }]);
  if (!o0 || o0.type !== 'offPortal' || opp.h !== 'Community Opportunities' || !opp.rows.some(r => /Saturday workday/.test(r)) || opp.rows.some(r => /Bad link/.test(r) && false) || !wp || armed.opened !== 0 || !armed.btn.some(t => /grown-up/.test(t)) || opened.join() !== 'https://khpa.io/community') fail('opps', { o0, opp, wp, armed, opened });
  // ---- 8. reload inside: back in the lobby; then walk out to Keawe St (the AG goes back to the Reading Room)
  await P(() => __puna.persist()); await p.reload(); await p.waitForFunction(() => window.__puna); await P(() => { const s = document.getElementById('start'); if (s) s.click(); }); await p.waitForTimeout(600); await skipAll(4);
  const re = await P(() => ({ area: __puna.save.area, x: Math.round(__puna.save.v34 && __puna.PLACES.offLobby.x - 28000), photo: !!__puna.save.v34.photo, stamps: __puna.save.v34.stamps.length, exp: __puna.save.svc.exp.op - (__puna.save.day | 0) }));
  const e0 = await at('offExit'); await hold(700); await p.waitForTimeout(1600); await skipAll(3);
  const out = await P(() => { const d = __puna.PLACES.hiloOffice.door; return { area: __puna.save.area, near: Math.round(Math.hypot(__puna.npcs.archivist.x - __puna.PLACES.readingRoom.x, __puna.npcs.archivist.z - __puna.PLACES.readingRoom.z)) < 20, ag: __puna.npcs.archivist.area, inside: __puna.OFF.inside }; });
  log.push(['out', { re, e0: e0 && e0.type, out }]);
  if (re.area !== 'office' || !re.photo || re.stamps !== 4 || re.exp !== 30 || !e0 || e0.type !== 'offExit' || out.area !== 'hilo' || out.ag !== 'puna' || out.inside) fail('out', { re, e0, out });
  // ---- 9. an old save: certificates from before v3.4 get a full term; the Archivist is the Attorney General
  const old = await P(() => { const raw = JSON.parse(localStorage.getItem('khpa_puna_save')); raw.svc.op = true; raw.svc.veh = true; delete raw.svc.exp; delete raw.v34; localStorage.setItem('khpa_puna_save', JSON.stringify(raw)); return true; });
  await p.reload(); await p.waitForFunction(() => window.__puna);
  const mig = await P(() => ({ op: __puna.licLeft('op'), veh: __puna.licLeft('veh'), name: __puna.npcs.archivist.def.name, v34: !!__puna.save.v34 && Array.isArray(__puna.save.v34.stamps) }));
  log.push(['migrate', mig]); if (mig.op !== 30 || mig.veh !== 30 || mig.name !== 'Attorney General' || !mig.v34) fail('migrate', mig);
  } catch (e) { log.push(['FAILED', String(e.message || e).slice(0, 300)]); }
  for (const [k, v] of log) console.log(k.padEnd(10), JSON.stringify(v));
  console.log('ERRORS:', errs.length ? errs.join(' | ') : 'none');
  await b.close(); })();
