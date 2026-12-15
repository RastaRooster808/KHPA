// v5.2 no buses: pull-offs instead of bus stops, rides from neighbors (cars that pass by trust, someone you know stops, talk
// story, the cloud hop, the drive in, the story beats on arrival), Faith's lifted truck (she drives you to Hilo in Chapter 3,
// hands over the keys, hitches home with Uncle Keoni; or waits in Hilo on an older save), driving your own truck (the camera
// program, people waiting on the shoulder, parking), silver for the ID and the driving certificate (and credit on old saves),
// the Kōkua Lift with Iziah's truck, the kauhale homes rising with the helpers, the monorail's words, and Coquí Patrol's stick.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]); const check = (c, k, v) => (c ? ok : fail)(k, v);
  async function open(setup, ctxOpts) {
    const ctx = await b.newContext(Object.assign({ viewport: { width: 1180, height: 820 } }, ctxOpts || {}));
    await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL); await p.waitForFunction(() => window.__puna && window.__puna.TRAVEL);
    const P = (f, a) => p.evaluate(f, a);
    await P((setup) => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 9; s.khpaId = true; s.coins = 100; s.tod = 10; s.day = 3; s.story.volcano = true; s.trust = 20;
      s.v36.news39 = true; s.v40.news = true; s.v41.lmHint = true; s.v44.akfHint = true; s.v45.hint = true; s.v52.idSilver = 1; s.v52.opCredit = false; if (setup) new Function('s', setup)(s); }, setup || '');
    await P(() => document.getElementById('start').click()); await p.waitForTimeout(600);
    for (let i = 0; i < 14; i++) { const c = await P(() => { if (__puna.cs()) { __puna.skip(); return 1; } return 0; }); if (!c) break; await p.waitForTimeout(80); }
    await P(() => { const U = __puna, D = U.DRV;
      window.T94 = {
        tick(n) { for (let i = 0; i < n; i++) U.drvTick(1 / 60, { s: 0, t: 0 }); },
        // run a trip to its end, skipping the cloud hop's scene; returns the phases seen and the camera shots used
        run(max, onTick) { const seen = [], shots = []; let n = 0; while (n++ < (max || 6000)) { const R = U.trip(); if (!R) break; if (seen[seen.length - 1] !== R.phase) seen.push(R.phase);
            if (D.camShot && shots[shots.length - 1] !== D.camShot) shots.push(D.camShot); if (onTick && onTick(R, n)) break;
            if (U.cs()) { if (U.cs().id === 'tripHop') U.skip(); else break; } else U.drvTick(1 / 60, { s: 0, t: 0 }); for (let k = 0; k < 2; k++) U.v52Park && 0; }
          return { seen, shots, n, cs: U.cs() && U.cs().id }; },
        say() { const s = document.getElementById('drv-say'); return s && !s.hidden ? { who: document.getElementById('drv-who').textContent, text: document.getElementById('drv-text').textContent, ch: [...document.querySelectorAll('#drv-choices button')].map(x => x.textContent) } : null; },
        skipAll() { let k = 0; while (U.cs() && k++ < 20) U.skip(); }
      };
    });
    return { ctx, p, P };
  }
  try {
  /* ================= the words, the pull-offs, silver ================= */
  { const { ctx, P } = await open();
    const d = await P(() => { const U = __puna, S = window.KHPA_STORY, j = JSON.stringify, cut = S.cutscenes, oid = cut.officeId || [];
      const busWords = (j(S.lines) + j(S.objectives) + j(oid) + j(cut.kaimuMeet || '') + j(S.placeNames || '')).match(/bus pass|take the bus|Highway 11 bus/gi);
      const T = U.targets51().map(t => t.text).join(' | '), pulls = U.cols51().filter(c => c.pull).length, buses = U.cols51().filter(c => c.bus).length;
      return { busWords, pulls, buses, mono: /online and sustainable/.test(j(S.v29.lines.open)), op: S.v28.services.op.silver === 1, idLine: (oid.find(q => q.who === 'KHPA Clerk') || {}).text, v52: !!S.v52.drivers.length };
    });
    check(!d.busWords && d.pulls === 8 && d.buses === 0 && d.v52, 'no buses: eight pull-offs (a shelter, a bench, a board, "wave from the shoulder") and no bus wording left in the story', d);
    check(d.op && /One silver coin for your KHPA ID/.test(d.idLine) && d.mono, 'silver: one coin for the ID, one for the Motor Vehicle Operator\'s Certificate; the monorail comes once every place is online and sustainable', d);
    const g = await P(() => { const U = __puna, s = U.save; s.khpaId = false; s.silver = 2; s.v52.idSilver = 0; U.runAction('giveId'); const a = { silver: s.silver, id: s.khpaId, mark: s.v52.idSilver };
      s.svc.op = false; s.v51.passed = true; U.svcBuy('op'); return Object.assign(a, { after: s.silver, op: s.svc.op, coins: s.coins }); });
    check(g.silver === 1 && g.id && g.mark === 1 && g.after === 0 && g.op && g.coins === 100, 'the ID takes one silver coin; passing the road test, the certificate takes the other (no KC)', g);
    await ctx.close(); }
  { const { ctx, P } = await open('s.silver = 0; s.v52.idSilver = 0; s.v52.opCredit = null; s.svc.op = false; s.v51.passed = true;');
    const c = await P(() => { const U = __puna, s = U.save; U.v52Norm(); const pre = { credit: s.v52.opCredit, can: U.opCanPay() }; U.svcBuy('op'); return Object.assign(pre, { op: s.svc.op, credit2: s.v52.opCredit, silver: s.silver }); });
    check(c.credit === true && c.can && c.op && c.credit2 === false && c.silver === 0, 'an older save already paid both coins for the old bus pass: its certificate is paid for', c);
    await ctx.close(); }

  /* ================= a ride: wave, cars go by, someone you know stops ================= */
  { const { ctx, p, P } = await open('s.trust = 20;');
    const r0 = await P(() => { const U = __puna, b = U.PLACES.hiloBus11; U.tp(b.x, b.z + 1); const t = { text: U.rideText('bus11') }; U.act51({ type: 'bus11' }); const R = U.trip(), D = U.DRV;
      return { text: t && t.text, on: D.on, mode: D.mode, phase: R && R.phase, passes: R && R.passN, props: U.props().filter(q => q.tag === 'trip').length, player: U.player.visible, fix: !!D.camFix, quit: document.getElementById('drv-quit').textContent }; });
    check(/wave for a ride to the volcano/.test(r0.text) && r0.on && r0.mode === 'trip' && r0.phase === 'wave' && r0.passes === 2 && r0.props === 2 && r0.player && r0.fix && r0.quit === 'Skip ride', 'at the Highway 11 pull-off: wave for a ride; with trust 20 two cars go by first; Iziah stands on the shoulder, the camera holds on the road', r0);
    const r1 = await P(() => { const U = __puna, D = U.DRV, R = U.trip(), seen = []; let n = 0; while (n++ < 2000 && R.phase === 'wave') { U.drvTick(1 / 60, { s: 0, t: 0 }); }
      const meet = { phase: R.phase, t: Math.round(R.t * 10) / 10, say: T94.say(), truck: !!D.truck, v: D.v };
      T94.tick(240); const ch = T94.say(); return Object.assign(meet, { phase2: R.phase, player: U.player.visible, ch: ch && ch.ch.length, chWho: ch && ch.who }); });
    check(r1.phase === 'meet' && r1.t > 3 && r1.t < 10 && r1.say && /Hop in|Going|ride|Jump in/i.test(r1.say.text) && r1.truck && r1.phase2 === 'out' && !r1.player && r1.ch === 2, 'then someone you know pulls over and says hello; Iziah gets in; talk story with two answers', r1);
    const r2 = await P(() => { const U = __puna, t0 = U.save.trust, id = U.trip().drv.id; U.drvChoose(0); const g = U.save.trust - t0; const talked = U.save.v52.talked[id]; return { g, talked, id }; });
    check(r2.g === 1 && r2.talked, 'an answer: +1 community trust the first time with each driver', r2);
    const r3 = await P(() => { const U = __puna; const res = T94.run(4000); return Object.assign(res, { area: U.pos().area, on: U.DRV.on, rides: U.save.v52.rides }); });
    check(r3.seen.indexOf('hop') >= 0 && r3.seen.indexOf('in') >= 0 && r3.area === 'volcano' && !r3.on && r3.rides === 1 && r3.cs === 'tripArrive', 'the cloud hop, the drive up to the volcano, out at the pull-off; then the arrival scene', r3);
    const r4 = await P(() => { const U = __puna, c = U.cs(), lines = c && U.csShots().map(q => q.who || q.title).join(' | '); T94.skipAll(); return { lines, leaving: U.props().some(q => q.tag === 'leave') }; });
    check(/A hui hou|Uncle|Aunty|Bruddah/.test(r4.lines) && /reached the volcano/.test(r4.lines) && r4.leaving, 'the driver says goodbye and drives on; the volcano\'s own arrival beats still play', r4);
    // high trust: the first car stops
    const r5 = await P(() => { const U = __puna; U.save.trust = 75; const v = U.PLACES.volBus; U.tp(v.x, v.z + 1); U.act51({ type: 'volBus' }); const R = U.trip(); return { passes: R.passN, to: R.T.to }; });
    check(r5.passes === 0 && r5.to === 'hilo', 'with community trust 60+, the first car stops for you', r5);
    const r6 = await P(() => { const U = __puna; U.tripSkip(); const c = U.cs() && U.cs().id; T94.skipAll(); return { area: U.pos().area, on: U.DRV.on, trip: !!U.trip(), c }; });
    check(r6.area === 'hilo' && !r6.on && !r6.trip, 'Skip ride: straight to the next town', r6);
    await ctx.close(); }

  /* ================= Chapter 3: Faith picks you up, then gives you her truck ================= */
  { const { ctx, p, P } = await open('s.story.step = 10; s.trust = 20; s.svc.op = true; s.svc.exp = { op: 30 };');
    const f0 = await P(() => { const U = __puna, v = U.PLACES.volBus; U.tp(v.x, v.z + 1); U.act51({ type: 'volBus' }); const R = U.trip(); return { faith: R.faith, drv: R.drv && R.drv.name, passes: R.passN }; });
    check(f0.faith && f0.drv === 'Faith' && f0.passes === 0, 'Chapter 3, waving at the volcano pull-off: Faith is the one who stops', f0);
    const f1 = await P(() => { const U = __puna; let talk = null; const res = T94.run(5000, (R) => { const s = T94.say(); if (s && s.ch.length && !talk) { talk = s.text; U.drvChoose(0); } });
      const c = U.cs(); return Object.assign(res, { talk, cs: c && c.id, shots: c && U.csShots().map(q => q.who || q.title) }); });
    check(f1.cs === 'v52Handover' && /keep showing up/.test(f1.talk || '') && f1.shots.indexOf("Faith's truck is yours") >= 0 && f1.shots.indexOf('Faith hitches home') >= 0, 'on the way Faith talks story; in Hilo she hands Iziah the keys (a cutscene), then hitches home', f1);
    const f2 = await P(() => { const U = __puna, s = U.save; let keoni = false, n = 0; while (U.cs() && n++ < 400) { const c = U.cs(), sh = U.csShots(); if (sh[c.i] && sh[c.i].do === 'v52FaithHome') { U.v52Park(); } const pr = U.props(); if (pr.length) keoni = true; U.skip(); }
      const T = U.DRV.trucks.faith; return { truck: s.v52.truck, racked: !!T.racked, lifted: T.lift > 0.5, r: T.r, park: s.v52.park && s.v52.park.area, parked: T.parked, keoni, canDrive: U.canDrive(), seat: T.seats.drv[1] }; });
    check(f2.truck && f2.racked && f2.lifted && f2.r > 0.7 && f2.park === 'hilo' && f2.parked && f2.canDrive, "the truck is Iziah's: lifted (a tall lift, big tires), side racks on for riders, parked at the Hilo pull-off", f2);
    const f3 = await P(() => { const U = __puna; const t = Object.keys(U.TRAVEL).filter(k => /drive your truck/.test(U.rideText(k))); const k = U.targets51().find(x => x.type === 'kokuaLift'); return { t, lift: k && k.text }; });
    check(f3.t.length >= 3 && /Kōkua Lift/.test(f3.lift || ''), 'every pull-off now offers "drive your truck", and the truck is the Kōkua Lift', f3);
    // drive your own truck: the camera program, someone waiting on the shoulder, parking where you go
    const d0 = await P(() => { const U = __puna, b = U.PLACES.hiloBus19; U.tp(b.x, b.z + 1); U.act51({ type: 'bus19' }); const R = U.trip(); return { own: R.own, phase: R.phase, shot: U.DRV.camShot, seat: U.DRV.truck && U.DRV.truck === U.DRV.trucks.faith }; });
    check(d0.own && d0.phase === 'board' && d0.shot === 'low' && d0.seat, 'Hold F at the Honokaʻa pull-off: Iziah climbs into his own truck (a low camera angle)', d0);
    const d1 = await P(() => { const U = __puna, D = U.DRV; let asked = null; const res = T94.run(6000, (R) => { if (R.phase === 'in' && R.pick && !R.pick.state && R.s > R.pick.s - 25 && !asked) { asked = document.getElementById('drv-time').textContent; U.drvAction(); } });
      return Object.assign(res, { asked, given: U.save.v52.given, area: U.pos().area, park: U.save.v52.park, drives: U.save.v52.drives }); });
    check(d1.shots.join(',').indexOf('low,side,chase') === 0 && d1.shots.indexOf('high') > 0, 'on the road the camera glides through angles: low, alongside, behind; a crane shot coming into town', d1);
    check(/Pull over for/.test(d1.asked || '') && d1.given === 1 && d1.area === 'honokaa' && d1.park && d1.park.area === 'honokaa' && d1.drives === 1, 'someone waiting on the shoulder: F pulls over and they ride along; the truck parks at the Honokaʻa pull-off', d1);
    const d2 = await P(() => { const U = __puna, c = U.cs(), lines = c && U.csShots().map(q => q.who + ':' + (q.text || '')).join(' | '); T94.skipAll(); return { lines }; });
    check(/Mahalo|My knees|class|big tires|hikers/i.test(d2.lines || ''), 'and they thank you when you get there', d2);
    await ctx.close(); }

  /* ================= an older save already in Chapter 3: Faith waits in Hilo ================= */
  { const { ctx, p, P } = await open('s.story.step = 11; s.kauhale = s.kauhale || {}; s.kauhale.met = true; s.svc.op = true; s.svc.exp = { op: 30 };');
    const w0 = await P(() => { const U = __puna, b = U.PLACES.hiloBus; U.tp(b.x, b.z + 2); U.faithWaitTick(); const W = U.faithWait(); const t = U.targets51().find(x => x.type === 'faithKeys'); const lift = U.targets51().find(x => x.type === 'kokuaLift');
      const ms = U.missions().filter(m => /Faith has something/.test(m.text)).length; return { waiting: !!W, t: t && t.text, lift: !!lift, ms, liftOk: U.liftStart() }; });
    check(w0.waiting && /Faith is waiting by her truck/.test(w0.t) && !w0.lift && w0.ms === 1 && !w0.liftOk, 'a save already in Chapter 3: Faith waits by her truck at the Hilo pull-off; no Kōkua Lift until then', w0);
    const w1 = await P(() => { const U = __puna; U.act51({ type: 'faithKeys' }); const c = U.cs() && U.cs().id; T94.skipAll(); return { c, truck: U.save.v52.truck, wait: !!U.faithWait(), liftOk: U.liftStart(), mode: U.DRV.mode }; });
    check(w1.c === 'v52Handover' && w1.truck && !w1.wait && w1.liftOk && w1.mode === 'lift', 'talk to her: the keys; the Kōkua Lift runs in Iziah\'s truck', w1);
    await ctx.close(); }

  /* ================= raising the kauhale homes ================= */
  { const { ctx, p, P } = await open('s.story.step = 10; s.kauhale = s.kauhale || {}; s.kauhale.met = true; s.kauhale.built = 2; s.lumber = 30; s.v52.helpers = ["Bruddah Kawika", "Kauhale volunteers"];');
    const h0 = await P(() => { const U = __puna, K = U.kauhaleG, before = U.save.kauhale.built; U.buildKauhaleHome(); const c = U.cs(), R = U.rise(); const home = K.homes[before];
      return { built: U.save.kauhale.built, c: c && c.id, title: c && U.csShots()[0].title, line: c && U.csShots()[1].text, rising: !!R, people: R ? R.ppl.length : 0, scale: home && home.scale.y }; });
    check(h0.built === 3 && h0.c === 'v52Home' && /Raising home 3 of 4/.test(h0.title) && /Bruddah Kawika and Kauhale volunteers came with you in the Kōkua Lift/.test(h0.line) && h0.rising && h0.people === 2, 'building a home: a cutscene of it going up, with the helpers you brought in the Kōkua Lift named and hammering', h0);
    await p.waitForTimeout(400);
    const h1 = await P(() => { const U = __puna; T94.skipAll(); const home = U.kauhaleG.homes[2]; return { rise: !!U.rise(), helpers: U.save.v52.helpers.length, scale: home && home.scale && home.scale.y }; });
    check(!h1.rise && h1.helpers === 0, 'when it is up, the helpers have done their part (the list clears)', h1);
    const h2 = await P(() => { const U = __puna; U.buildKauhaleHome(); const c1 = U.cs() && U.cs().id, line = U.cs() && U.csShots()[1].text; T94.skipAll(); const c2 = U.cs() && U.cs().id; return { c1, line, built: U.save.kauhale.built, next: c2 }; });
    check(h2.c1 === 'v52Home' && /families raised it together/.test(h2.line) && h2.built === 4, 'the last home (no helpers this time): the families raise it, then the kauhale is finished', h2);
    await ctx.close(); }

  /* ================= the lifted truck model ================= */
  { const { ctx, P } = await open();
    const m = await P(() => { const U = __puna, D = U.DRV, t = U.DRV.trucks; const F = (function () { return null; })(); const T = window.__puna.DRV.trucks.test || null;
      return { faithLifted: (U.DRV.trucks.faith || {}).lift, cmp: null }; });
    const m2 = await P(() => { const U = __puna; U.testStart(); const T = U.DRV.truck, test = { lift: T.lift, r: T.r }; U.testFinish(false); return test; });
    check(m2.lift === 0 && m2.r < 0.5, 'the KHPA road-test truck stays a normal pickup', m2);
    await ctx.close(); }

  /* ================= Coquí Patrol on an iPad: the stick sits under the board, one push = one hop ================= */
  { const { ctx, p, P } = await open('', { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true });
    const q0 = await P(() => { const C = window.CoquiPatrol; C.open({}); C._debug.start('n1'); const st = C._debug.state(), tk = document.querySelector('#cq .cq-tk'), cv = document.getElementById('cq-cv');
      const a = tk && tk.getBoundingClientRect(), c = cv.getBoundingClientRect(); return { tk: !!tk, coarse: document.getElementById('cq').classList.contains('tk-on'), below: a ? a.top >= c.bottom - 1 : null, tkH: a && Math.round(a.height), board: Math.round(c.width) }; });
    check(q0.tk && q0.coarse && q0.below && q0.tkH >= 200 && q0.board > 500, 'touch: the stick lives in a band under the board, never over the lanes', q0);
    const q1 = await P(() => { const C = window.CoquiPatrol, D = C._debug, H = D.stick, st = D.state(); st.paused = false; const r0 = st.row;
      H.onHold(0, 1, 1, 0.016); for (let i = 0; i < 20; i++) { D.step(1 / 60); H.onHold(0, 1, 1, 1 / 60); } const one = st.row - r0;   // a push held 0.33 s: one hop
      const n0 = H.n; for (let i = 0; i < 40; i++) { D.step(1 / 60); H.onHold(0, 1, 1, 1 / 60); } const held = H.n;               // keep holding: it repeats after a beat
      H.onEnd(); return { one, n0, held, cleared: H.dir === null }; });
    check(q1.one === 1 && q1.n0 === 0 && q1.held >= 2 && q1.held <= 4 && q1.cleared, 'one push is one hop; holding repeats only after a beat (no more racing into traffic)', q1);
    const q2 = await P(() => { const C = window.CoquiPatrol, D = C._debug, st = D.state(); D.step(1); const r0 = st.row, c0 = st.col; D.hop('l', true); D.hop('l', true); for (let i = 0; i < 30; i++) D.step(1 / 60); return { moved: c0 - st.col, row: st.row - r0 }; });
    check(q2.moved === 2 && q2.row === 0, 'a second tap during a hop waits for the landing instead of being lost', q2);
    await ctx.close(); }
  } catch (e) { fail('exception', String(e && e.stack || e)); }
  check(errs.length === 0, 'no page errors', errs.slice(0, 6));
  let bad = 0; log.forEach(l => { if (/^FAILED/.test(l[0])) bad++; console.log(l[0], JSON.stringify(l[1]).slice(0, 600)); });
  console.log(bad + ' FAILED'); await b.close(); process.exit(bad ? 1 : 0);
})();
