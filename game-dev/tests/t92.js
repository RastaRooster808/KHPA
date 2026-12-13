// v5.0 the Quarry: the energy arena for Moa Fight. Sparks (fire, volley, gauge, fizzle, hit, cliff and floor craters), deflects
// (timed block, swat, late block just blocks), sparks cancelling, beams swallowing sparks, rock pillars (solid, stand on top, crack,
// break, fall off, rise again, wall bounce), the Sunrise Beam (cost, big beam, startup, hover, multi-hit, breaks pillars, cliff
// crater), beam clashes (lock, mashing wins, holding Block helps, dead even), craters, CPU fights, determinism and rollback, and
// the scene, HUD, clash overlay, menus and gym entry.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]); const check = (c, k, v) => (c ? ok : fail)(k, v);
  try {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__puna && window.MoaFight);
  const P = (f, a) => p.evaluate(f, a);
  await P(() => { const MF = MoaFight, N = MF._debug.noInput;
    window.T92 = { I: o => Object.assign(N(), o || {}), N,
      mk: (a, b2, ar) => new MF.Match({ me: a || 'rooster', foe: b2 || 'rooster', seed: 5, countdown: 0, arena: ar || 'quarry' }),
      place: (M, xa, xb) => { M.f[0].move.x = xa; M.f[1].move.x = xb; M.f[0].move.face = 1; M.f[1].move.face = -1; },
      clear: M => { M.props.forEach(P => { P.down = 1e9; }); M.stage.plats.forEach(Q => { if (Q.pillar != null) Q.gone = true; }); },
      run: (M, n, fa, fb, on) => { const ev = []; for (let i = 0; i < n; i++) { M.step(fa ? fa(i, M) : N(), fb ? fb(i, M) : N()); M.events.forEach(e => ev.push(Object.assign({ i }, e))); M.events.length = 0; if (on) on(i, M); } return ev; } }; });

  /* ---- the arenas ---- */
  const ar = await P(() => { const { mk, place, I, N, run } = T92, R = {}; let M = mk(); R.q = { half: M.stage.half, props: M.props.length, plats: M.stage.plats.length, energy: !!M.stage.energy, spark: M.f[0].ability.spark };
    M = mk('rooster', 'rooster', 'island'); place(M, -3, 3); const ev = run(M, 30, i => i === 0 ? I({ spc: true, x: 1 }) : N()); R.island = { half: M.stage.half, props: M.props.length, shots: ev.filter(e => e.type === 'shot').length, swing: (ev.find(e => e.type === 'swing') || {}).a }; return R; });
  check(ar.q.half === 9.5 && ar.q.props === 2 && ar.q.plats === 4 && ar.q.energy && ar.q.spark === 100, 'the Quarry: a wider floor, two rock pillars (their tops are platforms), energy on', ar.q);
  check(ar.island.half === 7 && ar.island.props === 0 && ar.island.shots === 0 && ar.island.swing === 'spin', 'the floating island is unchanged: side + Special is still the signature move', ar.island);

  /* ---- sparks ---- */
  const sp = await P(() => { const { mk, place, I, N, run, clear } = T92, R = {};
    let M = mk(); clear(M); place(M, -1.5, 1.5); let ev = run(M, 40, i => i === 0 ? I({ spc: true, x: 1 }) : N()); const h = ev.find(e => e.type === 'hit');
    R.hit = { shot: ev.some(e => e.type === 'shot'), pct: M.f[1].health.pct, hs: h && h.a.hs, mv: h && h.a.mv, shooterFrozen: false };
    M = mk(); clear(M); place(M, -1.5, 1.5); M.step(I({ spc: true, x: 1 }), N()); let fr = false; for (let i = 0; i < 30; i++) { M.step(N(), N()); if (M.f[1].combat.stop > 0 && M.f[0].combat.stop > 0) fr = true; } R.hit.shooterFrozen = fr;
    M = mk(); place(M, -6, 6); ev = run(M, 40, i => i === 0 ? I({ spc: true, x: 1 }) : N()); R.pillar = { hp: M.props[0].hp, chip: ev.some(e => e.type === 'chip'), hit: ev.some(e => e.type === 'hit') };
    M = mk(); place(M, -6, 6); ev = run(M, 80, (i, M) => i === 0 ? I({ spc: true, x: -1 }) : N()); const cc = ev.find(e => e.type === 'crater'); R.cliff = cc && cc.a;
    M = mk(); clear(M); place(M, -6, 6); ev = run(M, 60, i => i === 0 ? I({ jump: true }) : i === 14 ? I({ spc: true, x: 1 }) : N()); const fc = ev.find(e => e.type === 'crater'); R.air = fc && fc.a;
    M = mk(); place(M, -6, 6); ev = run(M, 90, i => (i % 4 === 0 && i < 80) ? I({ spc: true, x: 1 }) : N()); const sf = ev.filter(e => e.type === 'shot').map(e => e.i), gaps = sf.slice(1).map((v, k) => v - sf[k]); R.volley = { shots: sf.length, gaps };   /* keep pressing: 5 quick shots, then a pause (the recovery) before a new volley */
    M = mk(); place(M, -6, 6); M.f[0].ability.spark = 10; ev = run(M, 20, i => i === 0 ? I({ spc: true, x: 1 }) : N()); R.fizzle = { fizzle: ev.some(e => e.type === 'fizzle' && e.a === 'spark'), shots: M.shots.length };
    M = mk(); place(M, -6, 6); M.f[0].ability.spark = 0; run(M, 120); R.refill = Math.round(M.f[0].ability.spark);
    return R; });
  check(sp.hit.shot && sp.hit.pct === 3 && sp.hit.hs === 4 && sp.hit.mv === 'Spark Shot' && !sp.hit.shooterFrozen, 'Side + Special: a Spark Shot flies and hits (3%, a short 4-frame freeze for the one hit; the shooter keeps moving)', sp.hit);
  check(sp.pillar.chip && sp.pillar.hp === 31 && !sp.pillar.hit, 'a rock pillar soaks up a spark (and cracks)', sp.pillar);
  check(sp.cliff && sp.cliff.k === 'cliff' && sp.cliff.x === -13.5 && sp.air && sp.air.k === 'floor', 'sparks that fly off crater the quarry wall; from the air they angle down and crater the floor', { cliff: sp.cliff, air: sp.air });
  check(sp.volley.gaps.slice(0, 4).every(g => g <= 8) && sp.volley.gaps[4] >= 14 && sp.fizzle.fizzle && sp.fizzle.shots === 0 && sp.refill >= 50, 'tap again for a volley (5 at most); an empty gauge fizzles; the gauge refills on its own', { volley: sp.volley, fizzle: sp.fizzle, refill: sp.refill });

  /* ---- sending sparks back ---- */
  const df = await P(() => { const { mk, place, I, N, run, clear } = T92, R = {};
    let M = mk(); clear(M); place(M, -1.5, 3.5); let ev = run(M, 80, i => i === 0 ? I({ spc: true, x: 1 }) : N(), (i, M) => { const s = M.shots[0]; return I({ block: !!(s && s.o === 0 && Math.abs(s.x - M.f[1].move.x) < 1.6) }); });
    R.timed = { deflect: ev.some(e => e.type === 'deflect'), aPct: M.f[0].health.pct, bPct: M.f[1].health.pct };
    M = mk(); clear(M); place(M, -1.5, 3.5); ev = run(M, 80, i => i === 0 ? I({ spc: true, x: 1 }) : N(), () => I({ block: true })); R.late = { deflect: ev.some(e => e.type === 'deflect'), block: ev.some(e => e.type === 'block'), bPct: M.f[1].health.pct, shield: Math.round(M.f[1].combat.shield) };
    M = mk(); clear(M); place(M, -3.5, 1.5); let swung = false; ev = run(M, 80, i => i === 0 ? I({ spc: true, x: 1 }) : N(), (i, M) => { const s = M.shots[0]; if (!swung && s && s.o === 0 && Math.abs(s.x - M.f[1].move.x) < 2.5) { swung = true; return I({ atk: true }); } return N(); });   /* swing early enough that the Peck is active when the spark arrives */
    const sw = ev.find(e => e.type === 'deflect'); R.swat = { swat: sw && sw.a.swat, aPct: M.f[0].health.pct };
    M = mk(); clear(M); place(M, -4, 4); ev = run(M, 60, i => i === 0 ? I({ spc: true, x: 1 }) : N(), i => i === 0 ? I({ spc: true, x: -1 }) : N()); R.cancel = { pop: ev.some(e => e.type === 'pop'), hits: ev.filter(e => e.type === 'hit').length };
    return R; });
  check(df.timed.deflect && df.timed.aPct === 3 && df.timed.bPct === 0, 'block just as a spark arrives and it goes back and hits the one who fired it', df.timed);
  check(!df.late.deflect && df.late.block && df.late.bPct === 0 && df.late.shield < 60, 'a block held long before just blocks it (the shield takes a little)', df.late);
  check(df.swat.swat === true && df.swat.aPct === 3, 'hit a spark with an attack and it is swatted back', df.swat);
  check(df.cancel.pop && df.cancel.hits === 0, 'two sparks that meet cancel each other', df.cancel);

  /* ---- rock pillars ---- */
  const pl = await P(() => { const { mk, place, I, N, run } = T92, R = {};
    let M = mk(); place(M, -5, 7); run(M, 90, () => I({ x: 1 })); R.block = +M.f[0].move.x.toFixed(2);
    M = mk(); place(M, -2.6, 7); M.f[0].move.y = 3.2; M.f[0].move.ground = false; run(M, 40); R.top = { y: +M.f[0].move.y.toFixed(2), ground: M.f[0].move.ground, plat: M.f[0].move.plat };
    M.props[0].hp = 1; M.f[1].move.x = -3.7; M.f[1].move.face = 1; M.f[1].move.y = 0; let ev = run(M, 30, null, i => i === 0 ? I({ atk: true, x: 1 }) : N());
    R.brk = { brk: ev.some(e => e.type === 'break'), gone: M.stage.plats[M.f[0].move.plat >= 0 ? M.f[0].move.plat : 2].gone, fell: M.f[0].move.y < 2.4, crater: ev.some(e => e.type === 'crater' && e.a.k === 'floor') };
    M.f[1].move.x = 6; M.stage.rise = 30; M.props[0].down = 30; M.f[0].move.x = -2.6; M.f[0].move.y = 0; M.f[0].move.ground = true; M.f[0].move.plat = -1; let rise = -1; ev = run(M, 60, null, null, (i, M) => { if (rise < 0 && M.props[0].down === 0) rise = i; }); R.rise = { blocked: rise, down: M.props[0].down };
    M.f[0].move.x = -6; run(M, 10); R.rise.after = M.props[0].down === 0 && M.props[0].hp === 40;
    M = mk(); place(M, -1.0, -6); M.f[0].combat.state = 'hitstun'; M.f[0].combat.stun = 30; M.f[0].move.vx = -14; M.f[0].move.ground = false; M.f[0].move.y = 0.5; ev = run(M, 6);
    R.wall = { wall: ev.some(e => e.type === 'wall'), vx: +M.f[0].move.vx.toFixed(1), hp: M.props[0].hp };
    return R; });
  check(pl.block <= -3.2 && pl.block >= -3.6, 'a rock pillar is solid: you can\'t walk through it', pl.block);
  check(pl.top.y === 2.4 && pl.top.ground && pl.top.plat >= 2, 'you can stand on top of a pillar', pl.top);
  check(pl.brk.brk && pl.brk.gone && pl.brk.fell && pl.brk.crater, 'crack it enough and it crumbles: whoever stood on it drops, and it leaves a crater', pl.brk);
  check(pl.rise.blocked === -1 && pl.rise.after, 'it rises again when its time is up, but not while a moa stands where it goes', pl.rise);
  check(pl.wall.wall && pl.wall.vx > 0 && pl.wall.hp < 40, 'knocked hard into a pillar: you bounce off and the rock cracks', pl.wall);

  /* ---- the Sunrise Beam ---- */
  const bm = await P(() => { const { mk, place, I, N, run, clear } = T92, R = {};
    let M = mk(); place(M, -6, 6); let ev = run(M, 10, i => i === 0 ? I({ spc: true, y: -1 }) : N()); R.noMeter = { fizzle: ev.some(e => e.type === 'fizzle' && e.a === 'beam'), state: M.f[0].combat.state };
    M = mk(); clear(M); place(M, -6, 2); M.f[0].ability.meter = 60; M.step(I({ spc: true, y: -1 }), N()); const meterAfter = M.f[0].ability.meter, lens = []; let firstBox = -1;
    for (let i = 1; i < 40; i++) { M.step(N(), N()); const bb = M.f[0].combat.beamBox(); if (bb && firstBox < 0) firstBox = i; if (bb) lens.push(+bb.w.toFixed(1)); M.events.length = 0; }
    R.beam = { meter: meterAfter, firstBox, grow: lens.slice(0, 3), big: M.f[0].combat.big };
    M = mk(); clear(M); place(M, -8.5, -4); M.f[0].ability.meter = 60; ev = run(M, 160, i => i === 0 ? I({ spc: true, y: -1 }) : N()); const hs = ev.filter(e => e.type === 'hit' && e.side === 0).map(e => e.a.hs); R.hits = { n: hs.length, last: hs[hs.length - 1], pct: M.f[1].health.pct };
    M = mk(); clear(M); place(M, -6, 6); M.f[0].ability.meter = 100; M.step(I({ spc: true, y: -1 }), N()); const bigMeter = M.f[0].ability.meter; for (let i = 0; i < 40; i++) M.step(N(), N()); R.bigB = { big: M.f[0].combat.big, meter: bigMeter, h: +(M.f[0].combat.beamBox() || {}).h.toFixed(2) };
    M = mk(); clear(M); place(M, -6, 6); M.f[0].ability.meter = 50; M.step(I({ jump: true }), N()); for (let i = 0; i < 10; i++) M.step(N(), N()); M.step(I({ spc: true, y: -1 }), N()); const ys = []; for (let i = 0; i < 60; i++) { M.step(N(), N()); ys.push(M.f[0].move.y); }
    R.hover = +(Math.max.apply(null, ys.slice(30)) - Math.min.apply(null, ys.slice(30))).toFixed(3);
    M = mk(); place(M, -6, 9); M.f[0].ability.meter = 50; ev = run(M, 120, i => i === 0 ? I({ spc: true, y: -1 }) : N()); R.pillars = { breaks: ev.filter(e => e.type === 'break').length, cliff: ev.filter(e => e.type === 'crater' && e.a.k === 'cliff').map(e => e.a.r) };
    return R; });
  check(bm.noMeter.fizzle && bm.noMeter.state !== 'attack', 'Down + Special without half a gold meter: no beam (it says why)', bm.noMeter);
  check(bm.beam.meter === 10 && bm.beam.firstBox === 26 && bm.beam.grow[1] > bm.beam.grow[0] && !bm.beam.big, 'the Sunrise Beam costs half the meter, charges for 26 frames, then reaches out', bm.beam);
  check(bm.hits.n >= 5 && bm.hits.last === 16 && bm.hits.pct >= 15, 'it hits again and again, and the last hit is the big one (a 16-frame freeze)', bm.hits);
  check(bm.bigB.big && bm.bigB.meter === 0 && bm.bigB.h > 1.4, 'with a full meter it is a bigger beam (and uses all of it)', bm.bigB);
  check(bm.hover < 0.001 && bm.pillars.breaks === 2 && bm.pillars.cliff.length === 1 && bm.pillars.cliff[0] === 1.4, 'a beam holds you in the air, breaks rock pillars outright, and craters the quarry wall it reaches (once)', { hover: bm.hover, pillars: bm.pillars });

  /* ---- beam clashes ---- */
  const cl = await P(() => { const { mk, place, I, N, run, clear } = T92, R = {};
    const clash = (fa, fb) => { const M = mk(); clear(M); place(M, -6, 6); M.f[0].ability.meter = 50; M.f[1].ability.meter = 50; let frozen = null, x0 = null, xs = [];
      const ev = run(M, 480, (i, M) => i === 0 ? I({ spc: true, y: -1 }) : fa(i), (i, M) => i === 0 ? I({ spc: true, y: -1 }) : fb(i), (i, M) => { if (M.clash) { xs.push(M.clash.x); if (frozen == null) frozen = [M.f[0].combat.t, M.f[1].combat.t]; else if (frozen[0] !== M.f[0].combat.t || frozen[1] !== M.f[1].combat.t) frozen = false; } });
      const e = ev.find(q => q.type === 'clashEnd'), hits = ev.filter(q => q.type === 'hit' && e && q.i === e.i).map(q => q.side + ':' + q.a.dmg + ':' + q.a.mv); return { clash: ev.some(q => q.type === 'clash'), end: e && { win: e.a.win, n: e.a.n }, frozen: !!frozen, x0: xs[0], hits, over: M.clash === null }; };
    R.mashA = clash(i => I({ spc: i % 4 === 0 }), i => I({ spc: i % 9 === 0 }));
    R.mashB = clash(i => I({ atk: i % 10 === 0 }), i => I({ spc: i % 3 === 0 }));
    R.hold = clash(() => I({ block: true }), () => N());
    R.even = clash(() => N(), () => N());
    return R; });
  check(cl.mashA.clash && cl.mashA.frozen && cl.mashA.end && cl.mashA.end.win === 0 && cl.mashA.hits.join() === '0:16:Beam clash' && cl.mashA.over, 'two beams meet: a clash locks both; the faster masher pushes it over and the blast throws the other (16%)', cl.mashA);
  check(cl.mashB.end && cl.mashB.end.win === 1 && cl.mashB.hits.join() === '1:16:Beam clash', 'mashing Attack counts too; the other side can win just the same', cl.mashB);
  check(cl.hold.end && cl.hold.end.win === 0 && cl.even.end && cl.even.end.win === -1 && cl.even.hits.sort().join() === '0:6:Beam clash,1:6:Beam clash', 'holding Block pushes (slower, but it beats doing nothing); dead even after 6 s throws both back', { hold: cl.hold.end, even: cl.even });

  /* ---- craters, CPU, determinism, rollback ---- */
  const dt = await P(() => { const MF = MoaFight, { mk, place, run } = T92, R = {};
    let M = mk(); for (let i = 0; i < 30; i++) M.crater(i - 15, 0, 0.5, 'floor'); R.cap = M.craters.length;
    M = mk(); place(M, 0, 8); M.f[0].combat.state = 'hitstun'; M.f[0].combat.stun = 40; M.f[0].move.ground = false; M.f[0].move.y = 3; M.f[0].move.vy = -16; const ev = run(M, 20); R.bounce = ev.some(e => e.type === 'crater' && e.a.k === 'floor');
    const play = (seed, saveAt) => { const M = new MF.Match({ me: 'rooster', foe: 'bigMoku', seed, countdown: 0, arena: 'quarry' }), c1 = new MF.CPU(8, seed + 1), c2 = new MF.CPU(8, seed + 2), ins = [], cnt = {}; let sv = null;
      for (let i = 0; i < 180 * 60 + 100 && !M.over; i++) { const a = c1.input(M.f[0], M.f[1]), b2 = c2.input(M.f[1], M.f[0]); ins.push([a, b2]); M.step(a, b2); M.events.forEach(e => cnt[e.type] = (cnt[e.type] || 0) + 1); M.events.length = 0; if (!sv && saveAt && saveAt(M)) sv = { st: M.save(), i, why: M.clash ? 'clash' : 'shots' }; }
      return { M, ins, cnt, sv }; };
    const A = play(9, M => M.clash || M.shots.length >= 3), B = play(9); R.same = A.M.sum() === B.M.sum(); R.over = A.M.over; R.cnt = A.cnt;
    if (A.sv) { const M = new MF.Match({ me: 'rooster', foe: 'bigMoku', seed: 9, countdown: 0, arena: 'quarry' }); M.load(A.sv.st); for (let i = A.sv.i + 1; i < A.ins.length; i++) { M.step(A.ins[i][0], A.ins[i][1]); M.events.length = 0; } R.rollback = M.sum() === A.M.sum(); R.savedIn = A.sv.why; }
    const C = play(31); R.over2 = C.M.over; ['shot', 'break', 'crater', 'hit', 'ko'].forEach(k => { R.cnt[k + '2'] = C.cnt[k] || 0; });
    // the CPU answers a charging beam with its own (a clash)
    let answered = 0; for (let k = 0; k < 6; k++) { const M = new MF.Match({ me: 'rooster', foe: 'bigMoku', seed: 50 + k, countdown: 0, arena: 'quarry' }), c = new MF.CPU(9, 60 + k); T92.clear(M); T92.place(M, -6, 6); M.f[0].ability.meter = 50; M.f[1].ability.meter = 50;
      for (let i = 0; i < 90; i++) { M.step(i === 0 ? T92.I({ spc: true, y: -1 }) : T92.I({ spc: i % 5 === 0 }), c.input(M.f[1], M.f[0])); if (M.events.some(e => e.type === 'clash')) { answered++; M.events.length = 0; break; } M.events.length = 0; } }
    R.answered = answered; return R; });
  check(dt.cap === 24 && dt.bounce, 'the newest 24 craters are kept; a moa slammed into the floor leaves one', { cap: dt.cap, bounce: dt.bounce });
  check(dt.same && dt.rollback === true, 'the same inputs give the same Quarry fight; loading a save taken mid-volley or mid-clash replays it exactly (online stays in step)', { same: dt.same, rollback: dt.rollback, savedIn: dt.savedIn });
  check(dt.over && dt.over2 && dt.cnt.shot > 20 && dt.cnt.break >= 1 && dt.cnt.crater > 10 && dt.cnt.ko >= 1 && dt.cnt.shot2 > 20, 'CPU fights in the Quarry run to the end: sparks, broken pillars, craters, ring-outs', dt.cnt);
  check(dt.answered >= 3, 'a strong CPU answers a charging beam with its own: a clash', dt.answered);

  /* ---- the gym entry, the menus ---- */
  const gm = await P(async () => { const pz = __puna; pz.save.mf.best = 1; pz.openMenu('moaPick'); await new Promise(r => setTimeout(r, 200));
    const rows = Array.from(document.querySelectorAll('[data-mf]')).map(e => e.getAttribute('data-mf')); const q = document.querySelector('[data-mf="quarry"]'); const btn = q && (q.tagName === 'BUTTON' ? q : q.querySelector('button')); if (btn) btn.click(); await new Promise(r => setTimeout(r, 300));
    const R = { rows, open: MoaFight.isOpen(), arena: MoaFight._debug.arena(), saved: pz.save.mf.arena, title: (document.getElementById('mf-h') || {}).textContent };
    const picks = Array.from(document.querySelectorAll('#mf [data-a="arena"]')); R.picker = picks.map(e => e.getAttribute('data-id') + ':' + e.getAttribute('aria-pressed')); R.text = /Spark Shot/.test(document.querySelector('#mf-panel').textContent);
    const isl = document.querySelector('#mf [data-a="arena"][data-id="island"]'); isl.click(); R.afterIsland = { arena: MoaFight._debug.arena(), saved: pz.save.mf.arena, text: /Spark Shot/.test(document.querySelector('#mf-panel').textContent) };
    document.querySelector('#mf [data-a="arena"][data-id="quarry"]').click(); MoaFight.close();
    MoaFight.open({ mode: 'gym', me: 'rooster', foe: 'bigMoku', cpuLevel: 1, sounds: false }); await new Promise(r => setTimeout(r, 150)); R.gym = { picker: document.querySelectorAll('#mf [data-a="arena"]').length, arena: MoaFight._debug.arena() }; MoaFight.close(); return R; });
  check(gm.rows.indexOf('quarry') >= 0 && gm.open && gm.arena === 'quarry' && gm.saved === 'quarry' && /Quarry/.test(gm.title), 'the Moa Gym menu has the Quarry; it opens Moa Fight there and remembers it', gm);
  check(gm.picker.join() === 'island:false,quarry:true' && gm.text && gm.afterIsland.arena === 'island' && gm.afterIsland.saved === 'island' && !gm.afterIsland.text, 'Moa Fight\'s menu: an arena picker with the Quarry\'s how-to; switching is remembered', { picker: gm.picker, after: gm.afterIsland });
  check(gm.gym.picker === 0 && gm.gym.arena === 'island', 'the Coach Kimo ladder stays on the floating island (no picker)', gm.gym);

  /* ---- the Quarry on screen: scene, HUD, beams, the clash overlay, craters, pillars, the box viewer ---- */
  await P(() => { MoaFight.open({ mode: 'practice', me: 'rooster', foe: 'bigMoku', cpuLevel: 1, sounds: false, arena: 'quarry' }); }); await p.waitForTimeout(150);
  await P(() => document.querySelector('#mf [data-a="fight"]').click()); await p.waitForTimeout(250);
  const sc = await P(async () => { const D = MoaFight._debug, G = D.game(), M = G.match, I = o => Object.assign(D.noInput(), o || {}), raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    G.cpu = { input: () => D.noInput() }; M.start = 0; T92.clear(M); M.props.forEach(P => { P.down = 0; P.hp = P.max; }); M.stage.plats.forEach(Q => { Q.gone = false; });
    M.f[0].move.x = -6; M.f[1].move.x = 6; M.f[0].move.face = 1; M.f[1].move.face = -1; await raf();
    const R = { scene: D.quarry(), energy: document.getElementById('mf').classList.contains('mf-energy'), sparkBars: Array.from(document.querySelectorAll('#mf .mf-spark')).filter(e => !e.hidden).length };
    D.step(I({ spc: true, x: 1 }), D.noInput()); for (let i = 0; i < 9; i++) D.step(D.noInput(), D.noInput()); await raf(); R.shotOnScreen = D.quarry().shots;
    for (let i = 0; i < 40; i++) D.step(D.noInput(), D.noInput()); await raf(); R.pillarCrack = M.props[0].hp < 40;
    M.props.forEach(P => { P.down = 1e9; }); M.stage.plats.forEach(Q => { if (Q.pillar != null) Q.gone = true; });
    M.f[0].ability.meter = 50; M.f[1].ability.meter = 50; D.step(I({ spc: true, y: -1 }), I({ spc: true, y: -1 })); for (let i = 0; i < 10; i++) D.step(D.noInput(), D.noInput()); await raf(); R.charging = D.quarry().orbs;
    let clashSeen = null, marks = []; for (let i = 0; i < 200 && !clashSeen; i++) { D.step(D.noInput(), D.noInput()); if (M.clash) { await raf(); clashSeen = { overlay: !document.getElementById('mf-clash').hidden, push: !!document.getElementById('mf-push'), orb: D.quarry().clash, beams: D.quarry().beams }; } }
    for (let i = 0; i < 40 && M.clash; i++) { D.step(I({ spc: i % 3 === 0 }), D.noInput()); if (i % 10 === 0) { await raf(); marks.push(document.querySelector('#mf .mf-clash-bar b').style.left); } }
    for (let i = 0; i < 500 && M.clash; i++) D.step(I({ spc: i % 3 === 0 }), D.noInput()); await raf();
    R.clash = clashSeen; R.marks = marks; R.after = { overlay: !document.getElementById('mf-clash').hidden, craters: M.craters.length, floorKey: !!D.quarry().floorKey, debris: D.quarry().debris };
    M.props.forEach(P => { P.down = 0; P.hp = P.max; }); M.stage.plats.forEach(Q => { Q.gone = false; }); M.props[0].hp = 1; M.damageProp(0, 5, -2.6, 1); await raf(); R.broken = D.quarry().pillars;
    for (let i = 0; i < 90 && M.f[0].combat.state !== 'idle'; i++) D.step(D.noInput(), D.noInput());   /* wait until free to act */
    M.f[0].ability.spark = 100; D.step(I({ spc: true, x: 1 }), D.noInput()); for (let i = 0; i < 8; i++) D.step(D.noInput(), D.noInput()); D.setBoxes(true); await raf(); R.boxes = D.view().pool; R.readout = D.view().readout.split('\n')[0];
    return R; });
  check(sc.scene && sc.scene.visible && sc.scene.islandVisible === false && sc.energy && sc.sparkBars === 2 && sc.scene.pillars.every(Boolean), 'the Quarry scene replaces the island (pillars up), with a blue Spark gauge under each gold meter', { scene: sc.scene, energy: sc.energy, bars: sc.sparkBars });
  check(sc.shotOnScreen >= 1 && sc.pillarCrack, 'a spark is drawn flying, and the pillar it hits cracks', { shot: sc.shotOnScreen, crack: sc.pillarCrack });
  check(sc.charging === 2 && sc.clash && sc.clash.overlay && sc.clash.push && sc.clash.orb && sc.clash.beams === 2, 'both beams charge (glowing orbs), meet, and the full-screen clash takes over (overlay, Push button, the clash orb)', { charging: sc.charging, clash: sc.clash });
  check(sc.marks.length >= 2 && parseFloat(sc.marks[sc.marks.length - 1]) > parseFloat(sc.marks[0]) && !sc.after.overlay && sc.after.craters > 0 && sc.after.floorKey && sc.after.debris > 0, 'mashing moves the tug bar; the win clears the overlay and leaves a crater and flying rock', { marks: sc.marks, after: sc.after });
  check(sc.broken[0] === false && sc.boxes > 8 && /spark \d+%/.test(sc.readout), 'a broken pillar disappears; the box viewer shows pillars and sparks, the readout the spark gauge', { broken: sc.broken, boxes: sc.boxes, readout: sc.readout });
  await P(() => MoaFight.close());
  } catch (e) { fail('exception', e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')); }
  log.forEach(l => console.log(l[0], JSON.stringify(l[1]))); console.log('ERRORS', errs.length ? errs : 'none');
  console.log(log.filter(l => /^FAILED/.test(l[0])).length + ' FAILED'); await b.close();
})();
