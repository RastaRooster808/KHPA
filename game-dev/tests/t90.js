// v4.8 the camera director: spline glides into, between and out of scenes; the hold on shots with no camera; cloud travel with
// the route card; the arrival flight (and its skip); push-ins at a game cabinet and a door; the goal pan and flare; the wide look
// at a new place; danger framing; Gentle and Off; the Bag button.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const BASE = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
const withCam = (m) => BASE + (BASE.indexOf('?') >= 0 ? '&' : '?') + 'cam=' + m;
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]); const check = (c, k, v) => (c ? ok : fail)(k, v);
  const d3 = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
  async function open(url, fresh) {
    const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
    await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(url.slice(-12) + ': ' + e.message));
    await p.goto(url); await p.waitForFunction(() => window.__puna && window.AfricanKungFu);
    const P = (f, a) => p.evaluate(f, a);
    if (!fresh) await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 9; s.khpaId = true; s.coins = 100; s.tod = 10; s.day = 3; s.v36.news39 = true; s.v40.news = true; s.v41.lmHint = true; s.v44.akfHint = true; s.v45.hint = true; });
    return { ctx, p, P };
  }
  const sampler = (P, ms) => P((ms) => new Promise(res => { const out = []; const t0 = performance.now(); (function f(ts) { const c = __puna.cam35(); out.push([c.x, c.y, c.z, c.lx, c.ly, c.lz, ts || performance.now()]); if (performance.now() - t0 < ms) requestAnimationFrame(f); else res(out); })(); }), ms);   // the frame's own timestamp: the clock the game moves by
  const sampleAct = (P, src, ms) => P(([src, ms]) => new Promise(res => { const out = []; let n = 0; const t0 = performance.now(); (function f(ts) { const c = __puna.cam35(); out.push([c.x, c.y, c.z, c.lx, c.ly, c.lz, ts || performance.now()]); if (++n === 4) new Function(src)(); if (n < 8 || performance.now() - t0 < ms) requestAnimationFrame(f); else res(out); })(); }), [src, ms]);   // 3 frames before the action, then on
  const until = (p, fn, arg, ms) => p.waitForFunction(fn, arg, { timeout: ms || 10000, polling: 'raf' }).then(() => true, () => false);
  const sampleUntil = (P, cond, ms) => P(([cond, ms]) => new Promise(res => { const out = [], t0 = performance.now(), c0 = new Function('return (' + cond + ')'); (function f(ts) { const c = __puna.cam35(); out.push([c.x, c.y, c.z, c.lx, c.ly, c.lz, ts || performance.now()]); if ((out.length < 4 || !c0()) && performance.now() - t0 < ms) requestAnimationFrame(f); else res(out); })(); }), [cond, ms || 10000]);
  const maxStep = (S) => { let m = 0; for (let i = 1; i < S.length; i++) m = Math.max(m, d3(S[i - 1], S[i])); return m; };
  const maxSpeed = (S) => { let m = 0; for (let i = 1; i < S.length; i++) m = Math.max(m, d3(S[i - 1], S[i]) / Math.max(0.008, (S[i][6] - S[i - 1][6]) / 1000)); return m; };   // m/s
  const cuts = (S) => { const v = []; for (let i = 1; i < S.length; i++) v.push([d3(S[i - 1], S[i]), d3(S[i - 1], S[i]) / Math.max(0.008, (S[i][6] - S[i - 1][6]) / 1000)]); let n = 0; for (let i = 1; i < v.length - 1; i++) if (v[i][0] > 3 && v[i][1] > 6 * Math.max(v[i - 1][1], v[i + 1][1], 1)) n++; return n; };   // a cut: one frame far faster than the frames either side
  const skipAll = async (P, p) => { for (let i = 0; i < 12; i++) { const c = await P(() => { if (__puna.cs()) { __puna.skip(); return 1; } return 0; }); if (!c) break; await p.waitForTimeout(90); } };
  try {
  /* ================= A: default (an automated run: glides only) ================= */
  { const { ctx, p, P } = await open(BASE);
    await P(() => document.getElementById('start').click()); await p.waitForTimeout(700); await skipAll(P, p);
    const st = await P(() => __puna.cdState()); check(st.mode === 'full' && st.spline && st.outDur > 1 && !st.fly && !st.busy, 'default: Full, curved glides back (1.15 s), and no flight in an automated run', st);
    const m = await P(() => { const A = { x: 0, y: 0, z: 0 }, M = { x: 5, y: 4, z: 0 }, C = { x: 10, y: 0, z: 0 }, f = __puna.crPath; return { a: f([A, M, C], 0), c: f([A, M, C], 1), m: f([A, M, C], 0.5), e: [__puna.ease5(0), __puna.ease5(0.5), __puna.ease5(1), __puna.ease5(0.1)] }; });
    const kn = await P(() => { const f = __puna.crPath, pts = [{ x: 0, y: 0, z: 0 }, { x: 300, y: 0, z: 0 }, { x: 400, y: 20, z: 0 }], e = 1e-4, u1 = 300 / (300 + Math.hypot(100, 20));
      const sp = (u) => { const a = f(pts, u - e), c = f(pts, u + e); return Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z) / (2 * e); }; return { before: sp(u1 - 0.002), after: sp(u1 + 0.002) }; });
    check(Math.abs(kn.before / kn.after - 1) < 0.05, 'the spline keeps an even speed through a point between a long and a short leg', kn);
    check(m.a.x === 0 && m.c.x === 10 && Math.abs(m.m.y - 4) < 0.3 && m.e[0] === 0 && m.e[1] === 0.5 && m.e[2] === 1 && m.e[3] < 0.01, 'the spline passes through its points; the ease starts and stops softly', m);

    // a line of dialogue: the camera glides onto the shot instead of cutting
    const n = await P(() => { const k = __puna.npcs.kupuna; __puna.tp(k.x + 7, k.z + 5); return { x: k.x, z: k.z }; }); await p.waitForTimeout(1300);
    const S1a = await sampleAct(P, "__puna.say('kupuna', 'Testing the glide.'); window.__g = __puna.cdState().glide;", 200); const gl = await P(() => window.__g);
    const S1 = S1a.concat(await sampleUntil(P, '!__puna.cdState().glide', 10000)); const g0 = await P(() => __puna.cdState());
    const travel = d3(S1[0], S1[S1.length - 1]);
    check(travel > 1.5 && gl && cuts(S1) === 0, 'a dialogue shot: the camera glides from the play camera onto the shot (no cut)', { travel: +travel.toFixed(2), glide: gl, cuts: cuts(S1), maxSpeed: +maxSpeed(S1).toFixed(1) });
    check(!g0.glide && (await P(() => !!__puna.cs())), 'the glide lands on the shot (and the scene carries on)', g0.glide);
    // the end: the spring arm glides back in behind Iziah along a curve
    const S2 = (await sampleAct(P, "__puna.skip();", 150)).concat(await sampleUntil(P, '!__puna.cam35().blend', 10000)); const tr2 = d3(S2[0], S2[S2.length - 1]);
    check(tr2 > 1 && cuts(S2) === 0, 'when the scene ends the camera glides back to the shoulder (no cut)', { travel: +tr2.toFixed(2), cuts: cuts(S2), maxSpeed: +maxSpeed(S2).toFixed(1) });
    // the same line with Camera moves Off cuts (and the cut detector sees it)
    await P(() => __puna.camMode('off')); await p.waitForTimeout(1300);
    const S3 = await sampleAct(P, "__puna.say('kupuna', 'Testing the cut.');", 700); await skipAll(P, p); await P(() => __puna.camMode('')); await p.waitForTimeout(1300);
    check(cuts(S3) >= 1, 'with Camera moves Off the same line cuts (the detector catches it)', { cuts: cuts(S3) });

    // a shot with no camera holds the move it was on (it used to jump back to the start of the last move)
    await p.waitForTimeout(400);
    await P(() => __puna.cdPlay([{ cam: { at: 'player', from: [0, 3, 9], to: [0, 3, 4], look: [0, 2, 0], dur: 0.8 }, who: 'Test', text: 'one' }, { who: 'Test', text: 'two' }]));
    await until(p, () => !__puna.cdState().glide); await p.waitForTimeout(1200); await until(p, () => !__puna.cdState().glide); const h0 = await P(() => { const c = __puna.cam35(); return [c.x, c.y, c.z]; });
    await P(() => __puna.advance()); await p.waitForTimeout(250); const h1 = await P(() => { const c = __puna.cam35(); return [c.x, c.y, c.z, __puna.cs() && __puna.cs().text]; });
    check(h1[3] === 'two' && d3(h0, h1) < 0.2, 'a line with no camera of its own keeps the camera where the last move ended', { moved: +d3(h0, h1).toFixed(3) });
    await skipAll(P, p);

    // a ride: clouds instead of black, the route card, then a drop out of the clouds
    await P(() => { const q = __puna.PLACES.hiloBay; __puna.tp(q.x, q.z + 6); }); await p.waitForTimeout(900);
    await P(() => __puna.playCutscene('toPuna')); await p.waitForTimeout(120);
    const r0 = await P(() => ({ sky: document.getElementById('cs-sky').classList.contains('on'), black: document.getElementById('cs-fade').classList.contains('black'), cap: document.getElementById('cd-route-cap').textContent, y: __puna.cam35().y }));
    await until(p, (y) => __puna.cam35().y > y + 3, r0.y, 8000); const r1 = await P(() => ({ y: __puna.cam35().y }));
    check(r0.sky && !r0.black && /Leaving Hilo/.test(r0.cap) && r1.y > r0.y + 3, 'a ride: the camera cranes up into clouds (not black) and the card says where you are leaving', { r0, r1 });
    await until(p, () => document.getElementById('cd-route-cap').textContent.indexOf('→') > 0, null, 10000); await p.waitForTimeout(60);
    const r2 = await P(() => ({ cap: document.getElementById('cd-route-cap').textContent, go: document.getElementById('cd-route').classList.contains('go'), area: __puna.pos().area, line: document.getElementById('cd-line').getAttribute('d'), isle: document.getElementById('cd-isle').getAttribute('d').length, label: document.getElementById('cd-route-svg').getAttribute('aria-label') }));
    check(r2.cap === 'Hilo → Puna' && r2.go && r2.area === 'puna' && /^M[\d.]+ [\d.]+ Q/.test(r2.line) && r2.isle > 200 && /Route from Hilo to Puna/.test(r2.label), 'once the ride moves you, the stylised island map draws the route', r2);
    await until(p, () => !document.getElementById('cs-sky').classList.contains('on'), null, 12000);
    const r3 = await P(() => { const st = __puna.cdState(), c = __puna.cam35(), pp = __puna.pos(); return { st: { sky: st.sky, glide: st.glide }, skyOn: document.getElementById('cs-sky').classList.contains('on'), high: c.y - __puna.groundY(pp.x, pp.z) }; });
    await until(p, (h) => { const c = __puna.cam35(), pp = __puna.pos(); return c.y - __puna.groundY(pp.x, pp.z) < h - 5; }, r3.high, 8000); const r4 = await P(() => { const c = __puna.cam35(), pp = __puna.pos(); return c.y - __puna.groundY(pp.x, pp.z); });
    check(!r3.skyOn && r3.st.glide && r3.high > 20 && r4 < r3.high - 5, 'on arrival the clouds clear and the camera drops onto the arrival shot', { r3, r4: +r4.toFixed(1) });
    await skipAll(P, p);
    // Off: the old black fade, no clouds, cuts
    await P(() => __puna.camMode('off')); await P(() => { const q = __puna.PLACES.hiloBay; __puna.tp(q.x, q.z + 6); }); await p.waitForTimeout(600);
    await P(() => __puna.playCutscene('toPuna')); await p.waitForTimeout(150);
    const o1 = await P(() => ({ sky: document.getElementById('cs-sky').classList.contains('on'), black: document.getElementById('cs-fade').classList.contains('black'), st: __puna.cdState() }));
    check(!o1.sky && o1.black && !o1.st.spline && o1.st.outDur === 0.55, 'Camera moves Off: the black fade and the v4.7 return', o1);
    await skipAll(P, p);
    // the Bag button cycles Full → Gentle → Off → Full and is saved
    const bag = await P(() => { __puna.camMode(''); const btn = document.getElementById('bag-cam'), out = [btn.textContent]; for (let i = 0; i < 3; i++) { btn.click(); out.push(btn.textContent); } __puna.persist && __puna.persist(); return { out, saved: __puna.save.v48.cam, ls: (localStorage.getItem('khpa_puna_save') || '').indexOf('"v48"') >= 0 }; });
    check(bag.out.join('|') === 'Camera moves: Full|Camera moves: Gentle|Camera moves: Off|Camera moves: Full' && bag.saved === 'full' && bag.ls, 'the Bag button: Camera moves Full / Gentle / Off, saved with the game', bag);
    // no push-in in an automated run unless a mode is picked: the cabinet opens at once
    await P(() => __puna.camMode('')); await P(() => { const q = __puna.PLACES.akfPlay; __puna.tp(q.x, q.z); }); await p.waitForTimeout(700);
    const ak = await P(() => { const t = __puna.target(); const r = t && t.type === 'akfPlay' ? __puna.actTarget() : null; return { r, open: AfricanKungFu.isOpen(), busy: __puna.cdState().busy }; });
    check(ak.r === 'akfPlay' && ak.open && !ak.busy, 'automated run, no mode picked: the cabinet opens at once (no push-in)', ak);
    await P(() => AfricanKungFu.close()); await p.waitForTimeout(300);
    await ctx.close();
  }

  /* ================= B: Full (picked) ================= */
  { const { ctx, p, P } = await open(withCam('full'));
    await P(() => document.getElementById('start').click()); await p.waitForTimeout(250);
    const f0 = await P(() => { const st = __puna.cdState(), c = __puna.cam35(), pp = __puna.pos(); return { st, high: c.y - __puna.groundY(pp.x, pp.z), body: document.body.classList.contains('cd-fly'), shown: !document.getElementById('cd-fly').hidden, title: document.querySelector('#cd-fly .t').textContent, labels: __puna.CD.labels.length, paused: __puna.paused(), far: Math.hypot(c.x - pp.x, c.z - pp.z) }; });
    check(f0.st.fly && f0.st.busy && f0.body && f0.shown && f0.paused && f0.high > 90 && f0.far > 120 && f0.title === 'Puna', 'Begin on a saved game: the arrival flight starts high over the area, the player waits', f0);
    check(f0.labels >= 1, 'the flight names nearby landmarks', f0.labels);
    await until(p, () => __puna.CD.fly && __puna.CD.fly.t > 1.5, null, 10000); const fm = await sampleUntil(P, '!__puna.CD.fly || __puna.CD.fly.t > 2.6', 10000); check(cuts(fm) === 0, 'the flight moves smoothly (no cut)', { cuts: cuts(fm), maxSpeed: +maxSpeed(fm).toFixed(1) });
    await P(() => document.getElementById('cd-skip').click()); const fs1 = await P(() => ({ skip: __puna.CD.fly && __puna.CD.fly.skip, dur: __puna.CD.fly && __puna.CD.fly.dur }));
    const fsS = await sampleUntil(P, '!__puna.CD.fly', 10000); await until(p, () => !__puna.cam35().blend, null, 10000); const f2 = await P(() => { const st = __puna.cdState(), c = __puna.cam35(), pp = __puna.pos(); return { fly: st.fly, busy: st.busy, body: document.body.classList.contains('cd-fly'), labels: __puna.CD.labels.length, d: Math.hypot(c.x - pp.x, c.z - pp.z), high: c.y - __puna.groundY(pp.x, pp.z) }; });
    check(fs1.skip && fs1.dur >= 0.9 && fs1.dur <= 1.8 && !f2.fly && !f2.busy && !f2.body && f2.labels === 0 && f2.d < 16 && f2.high < 12, 'Skip: a quick drop to Iziah (0.9 to 1.8 s), then the controls are back', { fs1, f2 });
    check(cuts(fsS) === 0, 'the skip drop is a glide, not a cut', { cuts: cuts(fsS), maxSpeed: +maxSpeed(fsS).toFixed(1) });
    check((await P(() => __puna.save.v48.zones[__puna.zone()])) === 1, 'where the flight lands counts as seen (no second wide look)', 1);
    await skipAll(P, p); await p.waitForTimeout(500);

    // the wide look the first time you reach a place
    await P(() => { __puna.save.v48.zones[__puna.zone()] = 1; __puna.CD.reveal = null; }); await p.waitForTimeout(300);
    const z0 = await P(() => __puna.cdState().zones);
    await P(() => { const q = __puna.PLACES.kaimu; __puna.tp(q.x, q.z); __puna.CD.zone.cool = 0; }); await until(p, () => { const st = __puna.cdState(); return st.reveal && st.len > 1.8 && st.fov > 68.5; }, null, 12000);
    const zv = await P(() => ({ st: __puna.cdState(), card: document.getElementById('cd-zone').classList.contains('show'), t: document.querySelector('#cd-zone .t').textContent, zone: __puna.zone() }));
    check(zv.st.reveal && zv.st.len > 1.5 && zv.st.pitch > 0.1 && zv.st.fov > 68.4 && zv.card && zv.t.length > 1 && zv.st.zones === z0 + 1, 'first time in a place: the camera eases out, up and wider, and the place name shows', zv);
    await until(p, () => { const st = __puna.cdState(); return !st.reveal && Math.abs(st.fov - 65) < 0.2 && Math.abs(st.len - 1) < 0.01; }, null, 15000); await p.waitForTimeout(200); const zw = await P(() => __puna.cdState()); check(!zw.reveal && Math.abs(zw.len - 1) < 0.02 && Math.abs(zw.fov - 65) < 0.3, 'then it eases back to the normal view', zw);

    // the goal: a pan toward it and a flare there; moving gives the view back
    await P(() => { const s = __puna.save; s.story.step = 0; const q = __puna.PLACES.readingRoom; __puna.tp(q.x + 55, q.z + 40); __puna.CD.crumbCool = 0; __puna.CD.zone.cool = 99; }); await p.waitForTimeout(1200);
    await P(() => __puna.setStep(0)); await until(p, () => { const st = __puna.cdState(); return st.over === 'crumb' && st.w > 0.95; }, null, 10000);
    const cr = await P(() => { const st = __puna.cdState(), c = __puna.cam35(), q = __puna.PLACES.readingRoom, t = __puna.objective(); const vx = c.lx - c.x, vz = c.lz - c.z, tx = q.x - c.x, tz = q.z - c.z; const ang = Math.acos((vx * tx + vz * tz) / (Math.hypot(vx, vz) * Math.hypot(tx, tz))); return { over: st.over, w: st.w, flares: st.flares, ang: +ang.toFixed(2), target: t && t.target }; });
    check(cr.over === 'crumb' && cr.w > 0.9 && cr.flares === 1 && cr.ang < 0.3 && cr.target === 'readingRoom', 'a new goal: the camera pans toward it and a gold flare marks it', cr);
    await p.keyboard.down('KeyW'); await until(p, () => __puna.cdState().over === null, null, 8000); await p.keyboard.up('KeyW'); const cr2 = await P(() => __puna.cdState());
    check(cr2.over === null, 'moving gives the view straight back', cr2.over);
    check(await until(p, () => __puna.cdState().flares === 0, null, 15000), 'the flare fades away', 0);
    await P(() => { __puna.save.story.step = 9; });

    // danger: closer, over the shoulder, narrower, muffled
    await P(() => __puna.cdTension(1)); await until(p, () => __puna.cdState().tension > 0.95, null, 12000);
    const tn = await P(() => __puna.cdState());
    check(tn.tension > 0.9 && tn.len < 0.8 && tn.side > 0.45 && tn.fov < 61 && tn.muffle > 0.6, 'danger: the camera comes in over the shoulder, a narrower lens, sounds muffled', tn);
    await P(() => __puna.cdTension(null)); await until(p, () => __puna.cdState().tension < 0.01, null, 15000); await p.waitForTimeout(100); const tn2 = await P(() => __puna.cdState()); check(tn2.tension < 0.05 && Math.abs(tn2.len - 1) < 0.03 && tn2.muffle < 0.05, 'and eases back when it passes', tn2);
    const src = await P(() => { const s = __puna.save, was = s.erupt.run, R = {}; s.erupt.run = 'active'; R.run = __puna.cdTensionNow(); __puna.crb.on = true; R.palm = __puna.cdTensionNow(); __puna.crb.on = false; s.erupt.run = was; return R; });
    check(src.run === 1 && src.palm === 0, 'the eruption run counts as danger; Palm Guard keeps its own camera', src);

    // a game cabinet: push in, then the game; glide back out after
    await P(() => { const q = __puna.PLACES.akfPlay; __puna.tp(q.x, q.z); }); await p.waitForTimeout(900);
    const pc0 = await P(() => { const c = __puna.cam35(), q = __puna.PLACES.akfPlay; return Math.hypot(c.x - q.x, c.z - q.z); });
    const pu = await P(() => { const t = __puna.target(); const r = t && t.type === 'akfPlay' ? __puna.actTarget() : null; return { r, open: AfricanKungFu.isOpen(), st: __puna.cdState() }; });
    const pc1 = await P(() => new Promise(res => { const q = __puna.PLACES.akfPlay, t0 = performance.now(); let d = 1e9, fov = 99; (function f() { const c = __puna.cam35(); d = Math.min(d, Math.hypot(c.x - q.x, c.z - q.z)); fov = Math.min(fov, __puna.cdState().fov); if (!AfricanKungFu.isOpen() && performance.now() - t0 < 8000) requestAnimationFrame(f); else res({ d, fov }); })(); }));   // until the game opens
    const pu2 = await P(() => ({ open: AfricanKungFu.isOpen(), busy: __puna.cdState().busy }));
    check(pu.r === 'akfPlay' && !pu.open && pu.st.busy && pu.st.over === 'push' && pc1.d < pc0 - 0.5 && pc1.fov < 64.5 && pu2.open && !pu2.busy, 'a game cabinet: the camera pushes in, then the game opens', { pc0: +pc0.toFixed(2), pc1, pu: { r: pu.r, open: pu.open, over: pu.st.over }, pu2 });
    const boS = await sampleAct(P, "AfricanKungFu.close(); setTimeout(function () { window.__bo = __puna.cam35().blend; }, 80);", 1300); const bo = await P(() => window.__bo);
    check(bo && cuts(boS) === 0, 'closing the game: the camera glides back out', { blend: bo, cuts: cuts(boS) });
    // a door (any fadeSwap): push in during the fade, start close behind Iziah, glide out
    await p.waitForTimeout(400); await P(() => __puna.fadeSwap(function () {}, null)); const dr0 = await P(() => __puna.cdState().over);
    await p.waitForFunction(() => !__puna.fading(), null, { timeout: 8000 }); await p.waitForTimeout(60);
    const drS = await P(() => new Promise(res => { const out = [], t0 = performance.now(); (function f(ts) { const c = __puna.cam35(); out.push([c.x, c.y, c.z, c.lx, c.ly, c.lz, ts || performance.now()]); if ((c.blend || out.length < 3) && performance.now() - t0 < 10000) requestAnimationFrame(f); else res(out); })(); }));   // until the glide out has landed
    const dPl = await P(() => __puna.pos()); const dist0 = Math.hypot(drS[0][0] - dPl.x, drS[0][2] - dPl.z), dist1 = Math.hypot(drS[drS.length - 1][0] - dPl.x, drS[drS.length - 1][2] - dPl.z);
    check(dr0 === 'push' && dist0 < 5 && dist1 > dist0 + 2 && cuts(drS) === 0, 'a door: push in during the fade, then glide back out from close behind Iziah', { dr0, dist0: +dist0.toFixed(2), dist1: +dist1.toFixed(2) });
    await ctx.close();
  }

  /* ================= C: Gentle ================= */
  { const { ctx, p, P } = await open(withCam('gentle'));
    await P(() => document.getElementById('start').click()); await p.waitForTimeout(300);
    const g0 = await P(() => __puna.cdState()); check(g0.mode === 'gentle' && !g0.fly && g0.spline && g0.outDur === 0.75, 'Gentle: no flight, shorter glides', g0);
    await skipAll(P, p); await p.waitForTimeout(400);
    await P(() => { const s = __puna.save; s.story.step = 0; const q = __puna.PLACES.readingRoom; __puna.tp(q.x + 55, q.z + 40); __puna.CD.crumbCool = 0; __puna.CD.zone.cool = 99; }); await p.waitForTimeout(1200);
    await P(() => __puna.setStep(0)); await until(p, () => __puna.cdState().flares > 0, null, 10000); await p.waitForTimeout(300); const g1 = await P(() => __puna.cdState());
    check(g1.flares === 1 && g1.over === null, 'Gentle: a new goal gets the flare but no camera pan', g1);
    await P(() => { const q = __puna.PLACES.kaimu; __puna.tp(q.x, q.z); __puna.CD.zone.cool = 0; }); await until(p, () => { const st = __puna.cdState(); return st.reveal && st.len > 1.34; }, null, 12000);
    const g2 = await P(() => __puna.cdState()); check(g2.reveal && g2.len > 1.2 && g2.len < 1.4 && Math.abs(g2.fov - 65) < 0.05, 'Gentle: a smaller wide look, no lens change', g2);
    await P(() => __puna.cdTension(1)); await until(p, () => __puna.cdState().tension > 0.95, null, 12000); const g3 = await P(() => __puna.cdState());
    check(g3.len > 0.8 && Math.abs(g3.fov - 65) < 0.05 && g3.muffle > 0.6, 'Gentle danger: a little closer, sounds muffled, no lens change or sway', g3);
    await ctx.close();
  }

  /* ================= D: Full, a new game: Chapter 1 drops in from the sky ================= */
  { const { ctx, p, P } = await open(withCam('full'), true);
    await P(() => document.getElementById('start').click()); await p.waitForTimeout(150);
    const d0 = await P(() => { const c = __puna.cam35(), s = __puna.cs(); return { id: s && s.id, glide: __puna.cdState().glide, high: c.y - __puna.groundY(c.x, c.z) }; });
    const dS = await sampleUntil(P, '__puna.cam35().y - __puna.groundY(__puna.cam35().x, __puna.cam35().z) < ' + (d0.high - 25), 12000); const d1 = await P(() => { const c = __puna.cam35(); return c.y - __puna.groundY(c.x, c.z); });
    check(d0.id === 'intro' && d0.glide && d0.high > 100 && d1 < d0.high - 20 && cuts(dS) === 0, 'a new game: Chapter 1 opens with a drop from the sky onto the island', { d0, d1: +d1.toFixed(1), cuts: cuts(dS) });
    await ctx.close();
  }
  } catch (e) { fail('exception', e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')); }
  log.forEach(l => console.log(l[0], JSON.stringify(l[1]))); console.log('ERRORS', errs.length ? errs : 'none');
  console.log(log.filter(l => /^FAILED/.test(l[0])).length + ' FAILED'); await b.close();
})();
