// v5.1 on the road: Faith's ride (talk story, shakas, the help stop, the sky hop, the arrival, trust, people met, skip, once only),
// the same-day road test (the Road Inspector, the pre-drive check, a clean autopilot run that passes and issues the certificate,
// a sloppy run that fails, the crosswalk, off route, bumps, retakes, the counter row, paying later), and the Kōkua Lift (Chapter 3
// only, needs the certificate, pickups, cab first, keiki in the cab, bed only once the cab is full, drops and what they bring, the
// clock, the automatic brake), plus controls, the HUD, saves and accessibility.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]); const check = (c, k, v) => (c ? ok : fail)(k, v);
  async function open(setup) {
    const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
    await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL); await p.waitForFunction(() => window.__puna && window.__puna.DRV);
    const P = (f, a) => p.evaluate(f, a);
    await P((setup) => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 9; s.khpaId = true; s.coins = 100; s.tod = 10; s.day = 3; s.v36.news39 = true; s.v40.news = true; s.v41.lmHint = true; s.v44.akfHint = true; s.v45.hint = true; s.silver = 1; s.v52.idSilver = 1; s.v52.opCredit = false;
      if (setup) new Function('s', setup)(s); }, setup || '');
    await P(() => document.getElementById('start').click()); await p.waitForTimeout(600);
    for (let i = 0; i < 14; i++) { const c = await P(() => { if (__puna.cs()) { __puna.skip(); return 1; } return 0; }); if (!c) break; await p.waitForTimeout(80); }
    await P(() => { const U = __puna, D = U.DRV, HO = 4000, clamp = (v, a, c) => Math.max(a, Math.min(c, v)), ang = a => Math.atan2(Math.sin(a), Math.cos(a));
      window.T93 = { HO,
        tick(n, inp) { for (let i = 0; i < n; i++) U.drvTick(1 / 60, inp || { s: 0, t: 0 }); },
        // follow legs: { to: [local x, z], v, stop, rev, hold, until(), pre(), post() }
        drive(legs, max) {
          let li = 0, held = 0, steps = 0; const done = [], trail = [];
          const r0 = D.T ? D.T.resets | 0 : 0;
          while (li < legs.length && steps < (max || 9000) && D.on && !D.card && !(legs.stopOnReset && D.T && (D.T.resets | 0) > r0)) {
            const L = legs[li]; if (L.pre && !L._pre) { L._pre = 1; L.pre(); }
            const tx = HO + L.to[0], tz = L.to[1], dx = tx - D.x, dz = tz - D.z, d = Math.hypot(dx, dz), f = { x: Math.sin(D.h), z: Math.cos(D.h) };
            const along = (dx * f.x + dz * f.z) * (L.rev ? -1 : 1), want = L.rev ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz), e = ang(want - D.h);
            let s = d < 1.2 ? 0 : clamp(-e * 2.5, -1, 1) * (L.rev ? -1 : 1), vt = L.v; if (L.stop) vt = Math.min(vt, Math.sqrt(2 * 3 * Math.max(0, along)));
            const sv = L.rev ? -D.v : D.v; let t = clamp((vt - sv) * 0.9, -1, 1); if (L.rev) t = -t; if (L.rev && D.v > -0.05 && vt > 0.3) t = -1;
            U.drvTick(1 / 60, { s, t }); steps++; if (steps % 20 === 0) trail.push([Math.round((D.x - HO) * 10) / 10, Math.round(D.z * 10) / 10]);
            const fin = L.stop ? (along < 0.4 && Math.abs(D.v) < 0.12) : along < 2.5;
            if (fin) { if (L.stop && (held += 1 / 60) < (L.hold || 0.4)) continue; if (L.until && !L.until()) continue; held = 0; done.push([li, steps]); if (L.post) L.post(); li++; }
          }
          return { li, steps, done, on: D.on, card: D.card, phase: D.T && D.T.phase, trail: trail.slice(-6) };
        },
        card() { const c = document.getElementById('drv-card'); return c && !c.hidden ? { h: document.getElementById('drv-card-h').textContent, b: document.getElementById('drv-card-b').textContent, btns: [...document.querySelectorAll('#drv-card-btns button')].map(x => x.textContent) } : null; },
        say() { const s = document.getElementById('drv-say'); return s && !s.hidden ? { who: document.getElementById('drv-who').textContent, text: document.getElementById('drv-text').textContent, ch: [...document.querySelectorAll('#drv-choices button')].map(x => x.textContent) } : null; }
      };
    });
    return { ctx, p, P };
  }
  const zk = x => -120 + 0.0016 * x * x + 40, zm = x => -120 + 0.0016 * x * x + 14;
  // the clean route: Keawe St east, stop, signal left, the highway, stop, signal right, Kamehameha Ave, yield, past the cones, back in
  const CLEAN = (sig) => [
    { to: [-45, zk(-45) + 1.75], v: 8, pre: () => { if (sig) __puna.drvSignal(-1); } },
    { to: [-34.4, zk(-34.4) + 1.75], v: 6, stop: true, hold: 0.5 },
    { to: [-29.5, zk(-29.5) + 1.6], v: 4 }, { to: [-25.6, -79.6], v: 4 }, { to: [-23.3, -84], v: 4 }, { to: [-23, -90], v: 5 },
    { to: [-23, -96.7], v: 5, stop: true, hold: 0.5, pre: () => { if (sig) __puna.drvSignal(1); } },
    { to: [-22.4, -100.6], v: 4 }, { to: [-20, -103.2], v: 4 }, { to: [-15.5, zm(-15.5) + 2], v: 4 },
    { to: [-9.1, zm(-9.1) + 2], v: 5, stop: true, hold: 0.3, until: () => { const T = __puna.DRV.T; return T && T.pedGo && Math.abs(T.pedZ - __puna.zKam(-2.5)) > 4.4; } },
    { to: [2, zm(2) + 2], v: 5 }, { to: [17.6, zm(17.6) + 2], v: 5, stop: true, hold: 0.5 },
    { to: [9.5, zm(9.5) + 2.9], v: 3, rev: true, stop: true, hold: 0.4 }
  ];
  try {
  /* ================= data, saves and the field notes ================= */
  { const { ctx, P } = await open();
    const d = await P(() => { const U = __puna, S = U.save.v51, V = U.V51, N = (window.KHPA_STORY || {}).fieldNotes || {};
      const urls = [].concat((N.hitchhike || {}).sources || [], (N.roadTest || {}).sources || []).map(s => s.url);
      const oid = ((window.KHPA_STORY.cutscenes || {}).officeId || []), gi = oid.findIndex(q => q.do === 'giveId'), nx = oid[gi + 1] || {};
      return { save: S && typeof S.met === 'object' && S.passDay === -1 && S.lift && S.lift.runs === 0, ride: V.ride.wave.length, stop: !!V.ride.stop, talk: V.ride.talk.length, items: V.test.items.length, groups: V.lift.groups.length, spots: V.lift.spots.length,
        notes: !!(N.hitchhike && N.roadTest), urls: urls.length, https: urls.every(u => /^https:\/\//.test(u)), law: /291C-77/.test(JSON.stringify(N.hitchhike)) && /291-14/.test(JSON.stringify(N.hitchhike)), cert: /game certificate/.test(JSON.stringify(N.roadTest)),
        sameDay: /Road Inspector/.test(nx.text || '') && /today/.test(nx.text || ''), op: /road test/.test(window.KHPA_STORY.v28.services.op.desc), ver: /Prototype v5\.[1-9]/.test(document.body.innerHTML) };
    });
    check(d.save && d.ride === 4 && d.stop && d.talk === 3 && d.items === 8 && d.groups >= 8 && d.spots === 7, 'v5.1 data: the ride (4 people on the shoulder, a stop, talk story), 8 road-test items, the lift riders and pull-offs; save.v51 defaults', d);
    check(d.notes && d.urls >= 8 && d.https && d.law && d.cert, 'two sourced field notes (HRS 291C-77 and 291-14; the real road test), all https; the certificate stays a game certificate', d);
    check(d.sameDay && d.op && d.ver, 'the same-day road test: the clerk says so right after the ID; the operator certificate needs the road test; v5.1', d);
    await ctx.close(); }

  /* ================= Faith's ride ================= */
  { const { ctx, p, P } = await open('s.story.step = 3; s.story.hilo = true; s.khpaId = false; s.trust = 20;');
    const a = await P(() => { const U = __puna, g = U.PLACES.hiloRoad; U.tp(g.x, g.z + 14); U.v51Parked(0.016); const F = U.DRV.trucks.faith;
      const tg = U.targets51 ? null : null; return { parked: !!(F && F.parked && F.g.visible), figs: F ? F.figs.length : 0, ready: U.rideReady(), road: true }; });
    check(a.parked && a.figs === 1 && a.ready, 'step 3 (no ID yet): Faith waits in her truck at the Highway 130 gate', a);
    const s0 = await P(() => { const U = __puna, D = U.DRV; U.act51({ type: 'road', obj: U.PLACES.hiloRoad }); D.manual = true;
      return { on: D.on, mode: D.mode, blocked: U.blockedNow(), cls: document.body.classList.contains('driving') && document.body.classList.contains('flying'), hud: !document.getElementById('drv-ui').hidden, player: U.player.visible, say: T93.say(), quit: document.getElementById('drv-quit').textContent }; });
    check(s0.on && s0.mode === 'ride' && s0.blocked && s0.cls && s0.hud && !s0.player && s0.say && s0.say.ch.length === 2 && s0.quit === 'Skip ride', 'Hold F at the gate: the ride starts (Faith drives), nothing pops up mid-ride, Faith asks a question with two answers', s0);
    const s1 = await P(() => { const U = __puna, t0 = U.save.trust; U.drvChoose(0); const say = T93.say(); T93.tick(120); return { gain: U.save.trust - t0, reply: say && say.text, moved: U.DRV.R.s > 0 }; });
    check(s1.gain === 1 && /my turn/.test(s1.reply) && s1.moved, 'answer 1: community trust +1 and Faith answers; the truck rolls toward the gate', s1);
    const s2 = await P(() => { const U = __puna, D = U.DRV; let n = 0; while (D.R.seg === 'puna' && n++ < 3000) T93.tick(1); return { seg: D.R.seg, cs: !!U.cs(), n }; });
    check(s2.seg === 'hop' && s2.cs, 'through the gate: the long road to Hilo is a sky hop', s2);
    await P(() => __puna.skip()); await p.waitForTimeout(150);
    const s3 = await P(() => { const U = __puna, D = U.DRV, R = D.R; return { seg: R.seg, area: U.pos().area, people: Object.keys(R.people).length, s: R.s, x: Math.round(D.x - 4000) }; });
    check(s3.seg === 'hilo' && s3.area === 'hilo' && s3.people === 5 && s3.x === -23, 'down onto the highway into Hilo; four people wait on the shoulder and Aunty Healani at a pull-off', s3);
    const s4 = await P(() => { const U = __puna, D = U.DRV, t0 = U.save.trust; let n = 0, w = null; while (n++ < 4000 && !(w = (D.R.s > 56 && D.R.s < 73) ? 1 : null)) T93.tick(1);
      const hud = document.getElementById('drv-time').textContent; U.drvAction(); const g = U.save.trust - t0, sh = T93.say(); U.drvAction(); return { hud, gain: g, waved: U.save.v51.waved.keoni, say: sh && sh.who, again: U.save.trust - t0 }; });
    check(/Shaka for Uncle Keoni/.test(s4.hud) && s4.gain === 1 && s4.waved && s4.say === 'Uncle Keoni:' && s4.again === 1, 'passing Uncle Keoni: a shaka (F) gives +1 trust and he answers; once each', s4);
    const s5 = await P(() => { const U = __puna, D = U.DRV, R = D.R; let n = 0; while (R.stop !== 'help' && n++ < 4000) T93.tick(1);
      const at = { stop: R.stop, v: D.v, s: Math.round(R.s) }; const t0 = U.save.trust; T93.tick(140); const say = T93.say(); for (let i = 0; i < 3; i++) { U.drvAction(); T93.tick(12); } T93.tick(60);
      return Object.assign(at, { faith: say && say.who, loaded: R.stop, gain: U.save.trust - t0, cab: D.truck.figs.length, met: U.save.v51.met.healani }); });
    check(s5.stop === 'help' && s5.v < 0.25 && s5.s >= 165 && s5.faith === 'Faith:' && (s5.loaded === 'loaded' || s5.loaded === 'done') && s5.gain === 2 && s5.cab >= 6 && s5.met, 'the stop: Faith pulls over for Aunty Healani; you load her 3 boxes (+2 trust), she rides up front, boxes in the bed', s5);
    const s6 = await P(() => { const U = __puna, D = U.DRV, R = D.R, t0 = U.save.trust; let n = 0, q = null; while (n++ < 9000 && R.seg === 'hilo') { T93.tick(1); const y = T93.say(); if (y && y.ch.length && !q) { q = y; U.drvChoose(0); } else if (R.s > 260 && R.s < 300 && T93.say() && /never hitch alone/.test(T93.say().text)) R.keiki = 1; }
      return { q: q && q.text, keiki: !!R.keiki, pledge: U.save.v51.pledge, gain: U.save.trust - t0, seg: R.seg, card: T93.card() }; });
    check(/own wheels/.test(s6.q || '') && s6.pledge && s6.keiki, 'talk story on the way: keiki never hitch alone; "stop for the next person waiting" is remembered', s6);
    check(s6.seg === 'end' && s6.card && /Riding with Faith/.test(s6.card.h) && /Community trust \+/.test(s6.card.b) && /Uncle Keoni/.test(s6.card.b) && s6.card.btns.length === 2, 'the Bayfront: a card with the trust from the ride and the people you met', s6);
    const s7 = await P(() => { const U = __puna, v = U.save.v51; return { ride: v.ride, met: Object.keys(v.met).sort().join(','), rt: v.rideTrust, trust: U.save.trust }; });
    check(s7.ride && s7.met === 'healani,kawika,keoni,leilani,pua' && s7.rt >= 6 && s7.trust === 20 + s7.rt, 'saved: the ride is done, five people met, all of it in the existing community trust (no new meter)', s7);
    await P(() => { document.querySelectorAll('#drv-card-btns button')[0].click(); }); await p.waitForTimeout(100);
    const s8 = await P(() => { const U = __puna; return { on: U.DRV.on, player: U.player.visible, cs: !!U.cs(), leave: !!U.DRV.leave, area: U.pos().area }; });
    for (let i = 0; i < 6; i++) { const c = await P(() => { if (__puna.cs()) { __puna.skip(); return 1; } return 0; }); if (!c) break; await p.waitForTimeout(80); }
    await P(() => { for (let i = 0; i < 400; i++) __puna.v51Parked(1 / 60); });
    const s9 = await P(() => { const U = __puna, F = U.DRV.trucks.faith; return { step: U.save.story.step, gone: !F.g.visible, leave: !!U.DRV.leave, ready: U.rideReady(), blocked: U.blockedNow() }; });
    check(!s8.on && s8.player && s8.cs && s8.leave && s8.area === 'hilo', 'Continue: you step out at the Bayfront and Faith says goodbye', s8);
    check(s9.step === 4 && s9.gone && !s9.leave && !s9.ready && !s9.blocked, 'then the story moves on (meet JAH Run), Faith drives off, and the ride does not repeat', s9);
    await ctx.close(); }

  /* ================= the ride, skipped ================= */
  { const { ctx, p, P } = await open('s.story.step = 3; s.story.hilo = true; s.khpaId = false; s.trust = 20;');
    const k = await P(() => { const U = __puna, g = U.PLACES.hiloRoad; U.tp(g.x, g.z + 14); U.rideStart(); U.DRV.manual = true; U.rideSkip(); return { card: T93.card(), trust: U.save.trust, ride: U.save.v51.ride, area: U.pos().area }; });
    check(k.card && /\+0/.test(k.card.b) && k.trust === 20 && k.ride && k.area === 'hilo', 'Skip ride: straight to the Bayfront card, no trust added', k);
    await P(() => { document.querySelectorAll('#drv-card-btns button')[1].click(); }); await p.waitForTimeout(80);
    for (let i = 0; i < 6; i++) { const c = await P(() => { if (__puna.cs()) { __puna.skip(); return 1; } return 0; }); if (!c) break; await p.waitForTimeout(80); }
    await p.waitForTimeout(200); const k2 = await P(() => ({ step: __puna.save.story.step, note: !!document.querySelector('#note:not([hidden]), .note.on, #note.on') || document.body.innerText.indexOf('Giving and getting a ride') >= 0 }));
    check(k2.step === 4 && k2.note, 'the second button opens the field note "Giving and getting a ride"', k2);
    await ctx.close(); }

  /* ================= the road test ================= */
  { const { ctx, p, P } = await open('s.coins = 100;');
    const t0 = await P(() => { const U = __puna, s = U.testStartPt(); U.tp(s.x, s.z + 4); U.v51Parked(0.016); const tg = U.targets51().filter(t => /road test|Road Inspector/i.test(t.text));
      return { truck: !!(U.DRV.trucks.test && U.DRV.trucks.test.parked), insp: !!U.DRV.insp, tg: tg.map(t => t.type + ': ' + t.text) }; });
    check(t0.truck && t0.insp && t0.tg.some(t => /^roadTest: Hold F: road test with the Road Inspector/.test(t)), 'with the KHPA ID: the test truck and the Road Inspector wait on Keawe St, by the office', t0);
    const t1 = await P(() => { const U = __puna, D = U.DRV; U.act51({ type: 'roadTest' }); D.manual = true; const x0 = D.x; T93.tick(90, { s: 0, t: 1 });
      return { on: D.on, mode: D.mode, phase: D.T.phase, crept: Math.round((D.x - x0) * 10) / 10, side: document.getElementById('drv-side').textContent, say: T93.say(), tests: U.save.v51.tests }; });
    check(t1.on && t1.mode === 'test' && t1.phase === 'check' && t1.crept === 0 && /Pre-drive check/.test(t1.side) && /Road Inspector/.test(t1.say.who) && t1.tests === 1, 'the pre-drive check first: the truck waits at the curb until you show your signals and brake', t1);
    const t2 = await P(() => { const U = __puna, D = U.DRV; U.drvSignal(-1); U.drvSignal(-1); U.drvSignal(1); T93.tick(5); U.drvSignal(1); T93.tick(3, { s: 0, t: -1 }); return { phase: D.T.phase, check: D.T.items.check.done, sig: D.sig, say: T93.say() && T93.say().text }; });
    check(t2.phase === 'keawe' && t2.check && t2.sig === 0 && /stop sign, signal left/.test(t2.say), 'left, right, brake: check done; the Inspector gives the route', t2);
    const t3 = await P((src) => { const legs = new Function('zk', 'zm', 'return (' + src + ')(true)')((x) => -120 + 0.0016 * x * x + 40, (x) => -120 + 0.0016 * x * x + 14);
      const r = T93.drive(legs, 9000); const D = __puna.DRV, T = D.T; const left = { x: Math.round((D.x - 4000) * 10) / 10, z: Math.round(D.z * 10) / 10, h: Math.round(D.h * 100) / 100, rev: Math.round(T.rev * 10) / 10 };
      __puna.testPark(); return Object.assign(r, { left, faults: Object.keys(T.items).filter(k => T.items[k].n).join(','), card: T93.card(), crit: T.crit }); }, CLEAN.toString());
    check(t3.li === CLEAN(true).length && !t3.crit && t3.faults === '' && t3.card && /You passed/.test(t3.card.h), 'a clean drive: full stops, signals, 25 mph, yield to the neighbor in the crosswalk, past the cones, back into the space: passed with no faults', t3);
    const t4 = await P(() => { const U = __puna, c0 = U.save.coins, s0 = U.save.silver; document.querySelector('#drv-card-btns button').click(); return { on: U.DRV.on, op: U.save.svc.op, paid: c0 - U.save.coins, silver: s0 - U.save.silver, valid: U.licValid('op'), passed: U.save.v51.passed, day: U.save.v51.passDay, player: U.player.visible }; });
    await p.waitForTimeout(800);
    const t4b = await P(() => ({ cert: !!document.querySelector('#cert:not([hidden]), .cert-card, #cert-card') || /Motor Vehicle Operator/.test(document.body.innerText) }));
    check(!t4.on && t4.op && t4.paid === 0 && t4.silver === 1 && t4.valid && t4.passed && t4.day === 3 && t4.player && t4b.cert, 'Get my certificate: one silver coin (the kupuna\'s second), the Motor Vehicle Operator\'s Certificate issued with its term, the certificate shown', Object.assign(t4, t4b));
    const t5 = await P(() => { const U = __puna; U.openMenu('khpa'); const row = [...document.querySelectorAll('[data-svc="op"]')].map(e => e.textContent).join(' '); const tg = U.targets51().filter(t => /Road Inspector/i.test(t.text)).map(t => t.type); return { row, tg }; });
    check(/View certificate/.test(t5.row) && t5.tg.indexOf('roadTestTalk') >= 0, 'afterwards: the counter shows the certificate; the Road Inspector just talks', t5);
    await ctx.close(); }

  { const { ctx, p, P } = await open('s.coins = 100; s.svc = s.svc || {}; s.story.step = 9;');
    // the counter row before the test, then a sloppy run
    const c0 = await P(() => { const U = __puna; U.save.story.ch2Done = true; U.openMenu('khpa'); const row = [...document.querySelectorAll('[data-svc="op"]')].map(e => e.textContent).join(' '); return { row }; });
    check(/Take the road test/.test(c0.row), 'the counter\'s operator certificate row now says Take the road test', c0);
    const c1 = await P(() => { const U = __puna; document.querySelector('[data-svc="op"] button, button[data-svc="op"]').click(); const D = U.DRV; D.manual = true; return { on: D.on, mode: D.mode, menu: !!document.querySelector('#menu:not([hidden]).on') }; });
    check(c1.on && c1.mode === 'test', 'and starts the road test (the truck is out front)', c1);
    const s1 = await P((src) => { const U = __puna, D = U.DRV; U.drvSignal(-1); U.drvSignal(-1); U.drvSignal(1); U.drvSignal(1); T93.tick(3, { s: 0, t: -1 });
      const legs = new Function('zk', 'zm', 'return (' + src + ')(false)')((x) => -120 + 0.0016 * x * x + 40, (x) => -120 + 0.0016 * x * x + 14).map(l => { const q = Object.assign({}, l); if (q.stop && !q.rev && q.until == null && q.to[0] < -20) { q.stop = false; q.v = 6; } return q; });
      const r = T93.drive(legs, 9000); U.testPark(); const T = D.T; return Object.assign(r, { items: Object.keys(T.items).filter(k => T.items[k].n).map(k => k + T.items[k].n).join(','), card: T93.card() }); }, CLEAN.toString());
    check(/stop2/.test(s1.items) && /signal2/.test(s1.items) && s1.card && /Not this time/.test(s1.card.h) && s1.card.btns[0] === 'Try again', 'rolling through both stop signs without signalling: 4 faults, not passed, Try again', s1);
    const s2 = await P(() => { const U = __puna; document.querySelector('#drv-card-btns button').click(); const D = U.DRV; D.manual = true; return { on: D.on, phase: D.T && D.T.phase, tests: U.save.v51.tests, op: U.save.svc.op }; });
    check(s2.on && s2.phase === 'check' && s2.tests === 2 && !s2.op, 'Try again starts a fresh test (no fee for a retake, no certificate yet)', s2);
    // off route: straight past the highway on Keawe St
    const s3 = await P(() => { const U = __puna, D = U.DRV; U.drvSignal(-1); U.drvSignal(-1); U.drvSignal(1); U.drvSignal(1); T93.tick(3, { s: 0, t: -1 });
      const legs = [{ to: [-14, zk(-14) + 1.75], v: 7 }, { to: [-8, zk(-8) + 1.75], v: 7 }]; legs.stopOnReset = true; const r = T93.drive(legs, 3000); const s = U.testStartPt(); function zk(x) { return -120 + 0.0016 * x * x + 40; }
      return { phase: D.T.phase, resets: D.T.resets, back: Math.hypot(D.x - s.x, D.z - s.z) < 0.5, say: T93.say() && T93.say().text }; });
    check(s3.phase === 'keawe' && s3.back && /not our route/.test(s3.say), 'off the route: the Inspector brings you back to try that part again', s3);
    // a bump: drive into the office side; the truck stops at the wall, a fault
    const s4 = await P(() => { const U = __puna, D = U.DRV, O = U.PLACES.hiloOffice, n0 = D.T.items.smooth.n; D.x = O.x; D.z = -74.5; D.h = 0; D.v = 0; let inside = false; for (let i = 0; i < 200; i++) { U.drvTick(1 / 60, { s: 0, t: 1 }); if (!U.drvFoot(D.x, D.z, D.h)) inside = true; }
      return { smooth: D.T.items.smooth.n - n0, inside }; });
    check(s4.smooth >= 1 && !s4.inside, 'driving into the curb and the buildings: a bump fault, and the truck never goes through', s4);
    await ctx.close(); }

  { const { ctx, p, P } = await open('s.coins = 100;');
    // the crosswalk: drive through while the neighbor is crossing
    const x1 = await P((src) => { const U = __puna, D = U.DRV; U.testStart(); D.manual = true; U.drvSignal(-1); U.drvSignal(-1); U.drvSignal(1); U.drvSignal(1); T93.tick(3, { s: 0, t: -1 });
      const all = new Function('zk', 'zm', 'return (' + src + ')(true)')((x) => -120 + 0.0016 * x * x + 40, (x) => -120 + 0.0016 * x * x + 14), legs = all.slice(0, 10).concat([{ to: [6, -103.8], v: 7 }]);
      let minGap = 1e9; const r = T93.drive(legs.map(l => Object.assign({}, l, { post: null })), 8000);
      return Object.assign(r, { crit: D.T && D.T.crit, yield: D.T && D.T.items.yield.n, say: T93.say() && T93.say().text, v: D.v }); }, CLEAN.toString());
    const x2 = await P(() => { const U = __puna, D = U.DRV, T = D.T, pd = T && T.ped; let gap = 1e9; if (pd) { const f = { x: Math.sin(D.h), z: Math.cos(D.h) }, dx = pd.x - D.x, dz = pd.z - D.z; gap = (dx * f.x + dz * f.z) - 2.95; } T93.tick(200); return { card: T93.card(), gap: Math.round(gap * 10) / 10, held: Math.abs(D.v) < 0.01 }; });
    check(x1.crit && x1.yield === 1 && /yield to people in the crosswalk/.test(x1.say) && x2.card && /Not this time/.test(x2.card.h) && x2.gap > 0.5 && x2.held, 'not yielding in the crosswalk: the Inspector stops the truck short of the neighbor, holds it, and ends the test', Object.assign({}, x1, x2));
    // passing with too few coins: the fee waits
    const x3 = await P((src) => { const U = __puna; document.querySelectorAll('#drv-card-btns button')[1].click(); U.save.silver = 0; U.testStart(); const D = U.DRV; D.manual = true; U.drvSignal(-1); U.drvSignal(-1); U.drvSignal(1); U.drvSignal(1); T93.tick(3, { s: 0, t: -1 });
      const legs = new Function('zk', 'zm', 'return (' + src + ')(true)')((x) => -120 + 0.0016 * x * x + 40, (x) => -120 + 0.0016 * x * x + 14); T93.drive(legs, 9000); U.testPark(); const card = T93.card(); document.querySelector('#drv-card-btns button').click();
      const tg = U.targets51().filter(t => t.type === 'roadTest').map(t => t.text); return { card: card && card.h, op: U.save.svc.op, passed: U.save.v51.passed, silver: U.save.silver, tg }; }, CLEAN.toString());
    check(/You passed/.test(x3.card) && !x3.op && x3.passed && x3.silver === 0 && /pay one silver coin/.test(x3.tg[0] || ''), 'passing without a silver coin: the pass is kept and the Road Inspector takes the coin later', x3);
    const x4 = await P(() => { const U = __puna; U.save.silver = 1; U.act51({ type: 'roadTest' }); return { op: U.save.svc.op, silver: U.save.silver, on: U.DRV.on }; });
    check(x4.op && x4.silver === 0 && !x4.on, 'with a silver coin in hand: the certificate is issued (no second test)', x4);
    await ctx.close(); }

  /* ================= the Kōkua Lift ================= */
  { const { ctx, p, P } = await open('s.coins = 100; s.svc = s.svc || {}; s.v52.truck = true;');
    const l0 = await P(() => { const U = __puna, K = U.PLACES.kauhaleStand; U.tp(K.x, K.z + 6); U.v51Parked(0.016); U.v52Park(); return { lift: U.targets51().some(t => t.type === 'kokuaLift') }; });
    check(!l0.lift, 'before Chapter 3 there is no Kōkua Lift', l0);
    const l1 = await P(() => { const U = __puna; U.save.story.step = 11; U.v52Park(); const tg = U.targets51().filter(t => t.type === 'kokuaLift').map(t => t.text); const ok = U.liftStart(); return { parked: U.DRV.trucks.faith.parked, tg, ok, on: U.DRV.on }; });
    check(l1.parked && /pass the road test/.test(l1.tg[0] || '') && !l1.ok && !l1.on, 'Chapter 3: Iziah\'s truck is the Kōkua Lift, but you need the operator\'s certificate first', l1);
    const l1b = await P(() => { const U = __puna; U.save.svc.op = true; U.save.svc.exp = U.save.svc.exp || {}; U.save.svc.exp.op = (U.save.day | 0) - 1; const tg = U.targets51().filter(t => t.type === 'kokuaLift').map(t => t.text); const ok = U.liftStart(); return { tg, ok }; });
    check(/renew/.test(l1b.tg[0] || '') && !l1b.ok, 'a lapsed certificate: renew it first', l1b);
    const l2 = await P(() => { const U = __puna, D = U.DRV; U.save.svc.exp.op = (U.save.day | 0) + 20; U.save.v51.pledge = true; U.save.v51.ride = true; U.save.v51.met = { keoni: 1, pua: 1, kawika: 1, leilani: 1, healani: 1 }; U.save.trust = 40; const ok = U.liftStart(); D.manual = true; const L = D.L;
      return { ok, mode: D.mode, wait: L.wait.length, time: L.time, rings: L.wait.every(w => w.ring), say: T93.say(), keys: document.getElementById('drv-keys').textContent, spots: new Set(L.wait.map(w => w.spot.id)).size }; });
    check(l2.ok && l2.mode === 'lift' && l2.wait === 4 && l2.time === 150 && l2.rings && l2.spots === 4 && /Kōkua Lift is rolling/.test(l2.say.text), 'the Kōkua Lift: 4 groups waving at 4 pull-offs, 2:30 on the clock', l2);
    // set up who waits where, so the test knows: an adult group of 3, a family with keiki, two singles
    const l3 = await P(() => { const U = __puna, D = U.DRV, L = D.L, G = id => U.V51.lift.groups.find(g => g.id === id);
      L.wait[0].g = G('crew1'); L.wait[1].g = G('pua'); L.wait[2].g = G('crew3'); L.wait[3].g = G('kawika');
      window.T93.go = w => { D.x = w.spot.x; D.z = w.spot.z + 0.01; D.v = 0; const n = L.load.length; T93.tick(2); return L.load.length > n; };
      const go = T93.go, t0 = L.time; const a = go(L.wait[0]); const seats = { cab: L.seats.cab.length, bed: L.seats.bed.length, time: Math.round(L.time - t0) };
      const b2 = go(L.wait.find(w => w.g.id === 'pua')); const seats2 = { cab: L.seats.cab.length, bed: L.seats.bed.length, kidsCab: L.seats.cab.filter(s => s.kid).length, kidsBed: L.seats.bed.filter(s => s.kid).length };
      const c = go(L.wait.find(w => w.g.id === 'crew3')); const said = T93.say();
      return { a, seats, b2, seats2, c, said: said && said.text, load: L.load.map(r => r.g.id) }; });
    check(l3.a && l3.seats.cab === 2 && l3.seats.bed === 1 && l3.seats.time === 6, 'pick up 3 volunteers: the cab fills first, then one sits in the bed; +6 s', l3);
    check(l3.b2 && l3.seats2.kidsCab === 1 && l3.seats2.kidsBed === 0 && l3.seats2.cab === 2 && l3.seats2.bed === 3, 'Aunty Pua and Makana: Makana (a keiki) gets a cab seat, a grown-up moves to the bed', l3);
    check(!l3.c && /truck is full/.test(l3.said || '') && l3.load.join() === 'crew1,pua', 'no seat left for two more: they wait for the next trip', l3);
    const l4 = await P(() => { const U = __puna, D = U.DRV, L = D.L, Dr = U.liftDrops(), s0 = { lum: U.save.lumber | 0, fund: U.save.village.fund | 0, boost: U.save.village.boost || 0, kc: U.save.coins, tr: U.save.trust, t: L.time };
      D.x = Dr.build.x; D.z = Dr.build.z; D.v = 0; T93.tick(2); const after = { done: L.done, people: L.people, lum: (U.save.lumber | 0) - s0.lum, kc: U.save.coins - s0.kc, tr: U.save.trust - s0.tr, t: Math.round(L.time - s0.t), load: L.load.map(r => r.g.id), cab: L.seats.cab.length, bed: L.seats.bed.length, say: T93.say() && T93.say().text };
      const c3 = T93.go(L.wait.find(w => w.g.id === 'crew3')); after.c3 = c3; after.kidsCab = L.seats.cab.filter(s => s.kid).length; after.bed2 = L.seats.bed.length;
      const w = L.wait.find(w => w.g.id === 'kawika'); w.g = { id: 'kx', name: 'A test family', n: 2, keiki: true, to: 'farm' }; after.kx = T93.go(w); after.kxSay = T93.say() && T93.say().text;
      D.x = Dr.farm.x; D.z = Dr.farm.z; D.v = 0; T93.tick(2); after.boost = Math.round((U.save.village.boost || 0) - s0.boost); after.done2 = L.done; after.left = L.load.length; return after; });
    check(l4.done === 1 && l4.people === 3 && l4.lum === 1 && l4.tr === 1 && l4.kc >= 4 && l4.t >= 12 && /Quick drop/.test(l4.say), 'drop the volunteers at the build: +1 lumber, +1 trust, KC with a quick-drop bonus, more time', l4);
    check(l4.load.join() === 'pua' && l4.cab === 2 && l4.bed === 0, 'with a cab seat free again, nobody rides in the bed', l4);
    check(l4.c3 && l4.kidsCab === 2 && l4.bed2 === 2, 'a kupuna and her moʻopuna: both keiki ride up front, the grown-ups sit in the bed', l4);
    check(!l4.kx && /Keiki ride up front/.test(l4.kxSay || ''), 'a third keiki has no cab seat, so that family waits (keiki never ride in the bed)', l4);
    check(l4.done2 === 3 && l4.boost === 80 && l4.left === 0, 'drop both families at the farm: the village works faster (+40 s of boost each)', l4);
    const l5 = await P(() => { const U = __puna, D = U.DRV, L = D.L, n = U.npcs.noe || Object.values(U.npcs)[0], hx = D.x; D.v = 0; D.h = Math.atan2(n.x - D.x, n.z - D.z); D.x = n.x - Math.sin(D.h) * 22; D.z = n.z - Math.cos(D.h) * 22;
      let minGap = 1e9; for (let i = 0; i < 400; i++) { U.drvTick(1 / 60, { s: 0, t: 1 }); const g = Math.hypot(n.x - D.x, n.z - D.z) - 2.95; if (g < minGap) minGap = g; }
      const x0 = D.x, z0 = D.z; for (let i = 0; i < 600; i++) U.drvTick(1 / 60, { s: 0, t: 1 }); return { minGap: Math.round(minGap * 10) / 10, v: Math.round(D.v * 10) / 10, who: n.id, still: Math.hypot(D.x - x0, D.z - z0) < 0.05 }; });
    check(l5.minGap > 0.8 && l5.v === 0 && l5.still, 'nobody gets hit: full throttle at a person, and the truck stops short by itself', l5);
    const l6 = await P(() => { const U = __puna, D = U.DRV, L = D.L, r0 = U.save.v51.lift.runs; L.time = 0.01; T93.tick(2); const c = T93.card(); const s = U.save.v51.lift; return { card: c, runs: s.runs - r0, best: s.best, groups: s.groups }; });
    check(l6.card && /Time!/.test(l6.card.h) && /3 groups/.test(l6.card.b) && l6.runs === 1 && l6.best === 3 && /Drive again/.test(l6.card.btns[0]), 'time runs out: the results (3 groups, the trust and what it brought) and a new best', l6);
    const l7 = await P(() => { const U = __puna; document.querySelectorAll('#drv-card-btns button')[1].click(); const H = U.liftHome(), T = U.DRV.trucks.faith; return { on: U.DRV.on, player: U.player.visible, parked: Math.hypot(T.x - H.x, T.z - H.z) < 0.1, near: Math.hypot(U.pos().x - H.x, U.pos().z - H.z) < 6, blocked: U.blockedNow() }; });
    check(!l7.on && l7.player && l7.parked && l7.near && !l7.blocked, 'Done: the truck goes back to the stand and you step out beside it', l7);
    const l8 = await P(() => { const U = __puna; return { pledge: U.save.v51.lift.pledge, ms: U.missions().filter(m => /Kōkua Lift/.test(m.text)).map(m => m.text) }; });
    check(l8.pledge && /best 3 groups/.test(l8.ms[0] || ''), 'Faith\'s words come back on the first run; the missions list shows the best run', l8);
    await ctx.close(); }

  /* ================= controls, pause and accessibility ================= */
  { const { ctx, p, P } = await open('s.coins = 100;');
    const k1 = await P(() => { const U = __puna, D = U.DRV; U.testStart(); D.manual = false; return D.on; });
    await p.keyboard.press('KeyQ'); await p.keyboard.press('KeyE'); await p.keyboard.down('KeyS'); await p.waitForTimeout(150); await p.keyboard.up('KeyS'); await p.waitForTimeout(100);
    const k2 = await P(() => ({ phase: __puna.DRV.T.phase, chk: __puna.DRV.T.chk }));
    await p.keyboard.down('KeyW'); await p.waitForTimeout(700); await p.keyboard.up('KeyW');
    const k3 = await P(() => ({ v: __puna.DRV.v, x: __puna.DRV.x - __puna.testStartPt().x, speed: document.getElementById('drv-speed').textContent }));
    check(k1 && k2.phase === 'keawe' && k2.chk.L && k2.chk.R && k2.chk.B && k3.x > 0.03 && k3.v > 0.5 && /mph/.test(k3.speed), 'keyboard: Q / E signal, S brakes, W drives; the speed shows in mph', { k2, k3 });
    await p.keyboard.press('Escape'); await p.waitForTimeout(60);
    const k4 = await P(() => ({ paused: __puna.DRV.paused, card: T93.card(), focus: document.activeElement && document.activeElement.textContent }));
    const a11y = await P(() => { const btns = [...document.querySelectorAll('#drv-card-btns button, #drv-quit')]; const c = document.getElementById('drv-card');
      return { h: btns.map(b => b.getBoundingClientRect().height), dialog: c.getAttribute('role') === 'dialog' && c.getAttribute('aria-modal') === 'true' && !!c.getAttribute('aria-labelledby'), live: document.getElementById('drv-say').getAttribute('aria-live') === 'polite' }; });
    check(k4.paused && k4.card && k4.card.h === 'Paused' && /Keep driving/.test(k4.focus || ''), 'Esc pauses the test (a card, focus on Keep driving)', k4);
    check(a11y.h.every(h => h >= 44) && a11y.dialog && a11y.live, 'buttons at least 44 px tall; the card is a labelled modal dialog; lines are read out politely', a11y);
    await p.keyboard.press('Enter'); await p.waitForTimeout(60);
    const k5 = await P(() => ({ paused: __puna.DRV.paused, on: __puna.DRV.on }));
    check(!k5.paused && k5.on, 'Enter on Keep driving resumes', k5);
    // touch: the TouchKit stick and buttons
    const t1 = await P(() => { const U = __puna, D = U.DRV; U.testFinish(false); U.touch51.on = true; U.testStart(); D.manual = true; const T = D.tk; if (!T) return { tk: false };
      const vis = el => el && el.style.display !== 'none'; return { tk: true, stick: vis(T.stick.el), go: vis(T.go.el), park: T.act.el.textContent, sl: vis(T.sl.el), worldStick: document.getElementById('stick') && document.getElementById('stick').classList.contains('tk-hide') }; });
    check(t1.tk && t1.stick && t1.go && /Park/.test(t1.park) && t1.sl && t1.worldStick, 'touch: the TouchKit stick steers, Go / Brake, signals and Park; the world stick hides', t1);
    const t2 = await P(() => { const U = __puna, D = U.DRV, T = D.tk; T.sl.el.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 3, bubbles: true })); T.sl.el.dispatchEvent(new PointerEvent('pointerup', { pointerId: 3, bubbles: true }));
      T.stick._move(0.8, 0.9); const i = (function () { return null; })(); U.drvTick(1 / 60, { s: 0, t: 0 }); T.stick._end(); return { sig: D.sig, chk: D.T.chk.L }; });
    check(t2.sig === -1 && t2.chk, 'tapping ◀ on screen signals left', t2);
    const t3 = await P(() => { const U = __puna; U.testFinish(false); U.touch51.on = false; return { stick: document.getElementById('stick') && document.getElementById('stick').classList.contains('tk-hide'), on: U.DRV.on }; });
    check(!t3.stick && !t3.on, 'after the drive the world stick comes back', t3);
    await ctx.close(); }

  } catch (e) { fail('exception', String(e && e.stack || e)); }
  check(errs.length === 0, 'no page errors', errs.slice(0, 6));
  let bad = 0; log.forEach(l => { if (/^FAILED/.test(l[0])) bad++; console.log(l[0], JSON.stringify(l[1]).slice(0, 700)); });
  console.log(bad + ' FAILED'); await b.close(); process.exit(bad ? 1 : 0);
})();
