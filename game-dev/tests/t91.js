// v4.9 Moa Fight frame data: hurtboxes / hitboxes / pushboxes / throw boxes per frame, limbs that extend the hurtbox, startup /
// active / recovery, hit-stop by strength (8 / 11 / 14 / 16), the freeze, the input buffer through hit-stop, special cancels,
// the Wing Grab (beats a block, loses to a faster attack, tech, back toss, no air grabs, whiff recovery), invulnerability windows
// (Wing Boost full, Wing Flip upper, Super startup), determinism and rollback, CPU fights, and the box viewer.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]); const check = (c, k, v) => (c ? ok : fail)(k, v);
  try {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__puna && window.MoaFight);
  const P = (f, a) => p.evaluate(f, a);
  // in-page helpers
  await P(() => { const MF = MoaFight, N = MF._debug.noInput;
    window.T91 = { I: o => Object.assign(N(), o || {}), N,
      mk: (a, b2) => new MF.Match({ me: a || 'rooster', foe: b2 || 'rooster', seed: 5, countdown: 0 }),
      place: (M, xa, xb) => { M.f[0].move.x = xa; M.f[1].move.x = xb; M.f[0].move.face = 1; M.f[1].move.face = -1; },
      run: (M, n, fa, fb, on) => { const ev = []; for (let i = 0; i < n; i++) { M.step(fa ? fa(i, M) : N(), fb ? fb(i, M) : N()); M.events.forEach(e => ev.push(Object.assign({ i }, e))); M.events.length = 0; if (on) on(i, M); } return ev; } }; });

  /* ---- frame data: hitboxes only on active frames; every phase lasts what the data says ---- */
  const fd = await P(() => { const { mk, place, I, N } = T91, out = {};
    const all = Object.assign({}, MoaFight.MOVES, MoaFight.SPECIALS);
    for (const id of ['jab', 'side', 'up', 'down', 'boost', 'grab']) {
      const M = mk(); place(M, 0, 9); const A = M.f[0], C = A.combat; C.start(id, all[id]); const f = all[id].f, rows = [];
      for (let n = 0; n < f[0] + f[1] + f[2] + 2 && C.state === 'attack'; n++) { rows.push([C.frameNo(), C.phase(), !!C.boxes() || !!C.throwBox()]); M.step(N(), N()); }
      const bad = rows.filter(r => r[2] !== (r[1] === 'active'));
      out[id] = { len: rows.length, want: f[0] + f[1] + f[2], firstActive: (rows.find(r => r[1] === 'active') || [])[0], bad: bad.length };
    } return out; });
  check(Object.values(fd).every(v => v.len === v.want && v.bad === 0) && fd.jab.firstActive === 5 && fd.side.firstActive === 9, 'every move: startup, active, recovery as in its data; hit (and throw) boxes only on active frames', fd);

  /* ---- hurtboxes: the limb a move sticks out moves the hurtbox out with the animation ---- */
  const lb = await P(() => { const { mk, place, N } = T91, M = mk(); place(M, 0, 9); const C = M.f[0].combat, reach = () => Math.max.apply(null, C.hurtBoxes().map(q => q.x + q.w / 2)), R = { idle: +reach().toFixed(2) };
    C.start('jab', MoaFight.MOVES.jab); const seq = []; for (let i = 0; i < 17; i++) { M.step(N(), N()); seq.push(+reach().toFixed(2)); } R.seq = seq; return R; });
  check(lb.seq[5] > lb.idle + 0.3 && lb.seq[1] < lb.seq[3] && lb.seq[16] <= lb.idle + 0.01, 'a Peck pushes the head hurtbox out (startup), holds it out (active), pulls it back (recovery)', lb);
  const wp = await P(() => { const { mk, place, I, N, run } = T91, R = {};
    let M = mk(); place(M, 0, 2.2); const ev = run(M, 30, i => i === 0 ? I({ atk: true }) : N(), i => i === 5 ? I({ atk: true }) : N()); R.whiff = { aHit: ev.filter(e => e.type === 'hit' && e.side === 0).length, bHit: ev.filter(e => e.type === 'hit' && e.side === 1).length, aPct: M.f[0].health.pct };
    M = mk(); place(M, 0, 2.2); run(M, 30, null, i => i === 5 ? I({ atk: true }) : N()); R.idlePct = M.f[0].health.pct;
    M = mk(); place(M, 0, 2.2); const ev3 = run(M, 30, i => i === 0 ? I({ atk: true }) : N(), i => i === 2 ? I({ atk: true }) : N()); R.early = { aHit: ev3.filter(e => e.type === 'hit' && e.side === 0).length, bHit: ev3.filter(e => e.type === 'hit' && e.side === 1).length };   // B swings too early: its own head runs into A's active Peck
    return R; });
  check(wp.whiff.aHit === 0 && wp.whiff.bHit === 1 && wp.whiff.aPct > 0 && wp.idlePct === 0, 'a whiffed Peck gets punished on its stuck-out head during recovery (the same Peck misses a moa standing still)', wp);
  check(wp.early.aHit === 1 && wp.early.bHit === 0, 'swing too early and your own stuck-out head runs into their active Peck', wp.early);

  /* ---- hit-stop by strength, the freeze ---- */
  const hs = await P(() => { const { mk, place, I, N, run } = T91, R = {};
    const firstHit = (a, b2, xb, inA) => { const M = mk(a, b2); place(M, 0, xb); const ev = run(M, 40, i => i === 0 ? I(inA) : N()); const h = ev.find(e => e.type === 'hit' && e.side === 0); return h ? { hs: h.a.hs, lvl: h.a.lvl, mv: h.a.mv } : null; };
    R.jab = firstHit('rooster', 'rooster', 1.3, { atk: true });
    R.up = firstHit('rooster', 'rooster', 0.9, { atk: true, y: 1 });
    R.pound = firstHit('bigMoku', 'rooster', 1.2, { spc: true });
    const sides = []; for (let d = 1.6; d <= 3.4; d += 0.1) { const h = firstHit('rooster', 'rooster', d, { atk: true, x: 1 }); if (h) sides.push(h.mv + ':' + h.hs); } R.side = Array.from(new Set(sides));
    let M = mk(); place(M, 0, 1.0); const ev = run(M, 60, i => i === 0 ? I({ spc: true }) : N()); R.spin = ev.filter(e => e.type === 'hit').map(e => e.a.hs);
    M = mk(); place(M, 0, 1.3); const evb = run(M, 30, i => i === 0 ? I({ atk: true }) : N(), () => I({ block: true })); const bl = evb.find(e => e.type === 'blocked'); R.blocked = bl && bl.a.hs;
    return R; });
  check(hs.jab && hs.jab.hs === 8 && hs.up && hs.up.hs === 11 && hs.pound && hs.pound.hs === 16, 'hit-stop: light 8, medium 11, special 16 frames', hs);
  check(hs.side.indexOf('Peck Rush:14') >= 0 && hs.side.indexOf('Peck Rush (late):11') >= 0, 'Peck Rush: a clean hit on its first active frames (heavy, 14), a weaker late hit (11)', hs.side);
  check(hs.spin.length >= 3 && hs.spin.slice(0, -1).every(h => h === 4) && hs.spin[hs.spin.length - 1] === 16 && hs.blocked === 5, 'the Spur Spin: short freezes on each hit, 16 on the last; a blocked Peck freezes 5', { spin: hs.spin, blocked: hs.blocked });
  const fz = await P(() => { const { mk, place, I, N } = T91, M = mk(); place(M, 0, 1.3); M.step(I({ atk: true }), N()); let snap = null, same = true, stops = [];
    for (let i = 0; i < 20; i++) { M.step(N(), N()); const A = M.f[0], B = M.f[1]; if (A.combat.stop > 0) { const s = [A.move.x, B.move.x, B.move.y, A.combat.t, B.combat.stun]; stops.push([A.combat.stop, B.combat.stop]); if (!snap) snap = s; else if (s.join() !== snap.join()) same = false; } }
    return { same, stops: stops.length, equal: stops.every(s => s[0] === s[1]) }; });
  check(fz.same && fz.stops === 8 && fz.equal, 'during hit-stop both moa freeze: positions, the move clock and hitstun all hold still', fz);

  /* ---- the input buffer through hit-stop, and cancels ---- */
  const cn = await P(() => { const { mk, place, I, N, run } = T91, R = {};
    let M = mk(); place(M, 0, 0.9); let pressedAt = -1, stopEnd = -1;
    const ev = run(M, 60, (i, M) => { if (i === 0) return I({ atk: true }); if (pressedAt < 0 && M.f[0].combat.stop === 8) { pressedAt = i; return I({ spc: true }); } return N(); }, null, (i, M) => { if (pressedAt >= 0 && stopEnd < 0 && M.f[0].combat.stop === 0) stopEnd = i; });
    const c = ev.find(e => e.type === 'cancel'); R.buf = { pressedAt, stopEnd, cancelAt: c ? c.i : -1, spinHit: ev.some(e => e.type === 'hit' && e.a.mv === 'Spur Spin'), pct: M.f[1].health.pct };
    M = mk(); place(M, 0, 9); const ev2 = run(M, 40, i => i === 0 ? I({ atk: true }) : i === 13 ? I({ spc: true }) : N(), null); /* pressed 4 frames before the Peck's recovery ends */ const st = []; R.whiff = { cancel: ev2.some(e => e.type === 'cancel'), spinSwingAt: (ev2.find(e => e.type === 'swing' && e.a === 'spin') || {}).i };
    return R; });
  check(cn.buf.pressedAt >= 0 && cn.buf.cancelAt >= 0 && cn.buf.cancelAt <= cn.buf.stopEnd + 1 && cn.buf.spinHit, 'Special pressed on the first frame of an 8-frame freeze is kept, cancels the Peck as the freeze ends, and the Spur Spin connects', cn.buf);
  check(!cn.whiff.cancel && cn.whiff.spinSwingAt === 17, 'a Peck that whiffs cannot be cancelled: the Special waits for the recovery to end', cn.whiff);

  /* ---- pushboxes ---- */
  const pu = await P(() => { const { mk, place, I, N, run } = T91, R = {};
    let M = mk(); place(M, 0, 2); run(M, 90, () => I({ x: 1 })); R.walk = +(M.f[1].move.x - M.f[0].move.x).toFixed(3);
    M = mk('rooster', 'bigMoku'); place(M, 0, 2); run(M, 90, () => I({ x: 1 }), () => I({ x: -1 })); R.heavy = +(M.f[1].move.x - M.f[0].move.x).toFixed(3);
    M = mk(); place(M, 5, 6.98); run(M, 90, () => I({ x: 1 })); R.edge = { b: +M.f[1].move.x.toFixed(3), bGround: M.f[1].move.ground };
    M = mk(); place(M, 0, 1.0); run(M, 70, i => I({ x: 1, jump: i === 0 || i === 12 })); R.over = { a: +M.f[0].move.x.toFixed(2), b: +M.f[1].move.x.toFixed(2) };
    return R; });
  check(pu.walk >= 0.799 && pu.heavy >= 0.879 && pu.edge.b <= 7 && pu.edge.bGround, 'pushboxes: moa can\'t walk through each other (0.8 apart; 0.88 with Big Moku), and nobody is pushed off the edge', pu);
  check(pu.over.a > pu.over.b, 'you can still jump over the other moa (and land on its far side)', pu.over);

  /* ---- the Wing Grab ---- */
  const gr = await P(() => { const { mk, place, I, N, run } = T91, R = {};
    let M = mk(); place(M, 0, 1.1); run(M, 5, null, () => I({ block: true })); let held = 0;
    const ev = run(M, 50, i => i === 0 ? I({ block: true, atk: true }) : N(), () => I({ block: true }), (i, M) => { if (M.f[1].combat.state === 'held') held++; });
    const toss = ev.find(e => e.type === 'hit'); R.shield = { grab: ev.some(e => e.type === 'grab'), held, pct: M.f[1].health.pct, mv: toss && toss.a.mv, vx: +M.f[1].move.vx.toFixed(2) };
    M = mk(); place(M, 0, 1.1); const evb = run(M, 50, i => i === 0 ? I({ block: true, atk: true }) : I({ x: -1 }), null); R.back = { vx: +M.f[1].move.vx.toFixed(2), x: +M.f[1].move.x.toFixed(2), grab: evb.some(e => e.type === 'grab') };
    M = mk(); place(M, 0, 1.1); const evf = run(M, 30, i => i === 0 ? I({ block: true, atk: true }) : N(), i => i === 0 ? I({ atk: true }) : N()); R.faster = { grab: evf.some(e => e.type === 'grab'), bHit: evf.some(e => e.type === 'hit' && e.side === 1) };
    M = mk(); place(M, 0, 2.2); let atk = 0; run(M, 40, i => i === 0 ? I({ block: true, atk: true }) : N(), null, (i, M) => { if (M.f[0].combat.state === 'attack') atk++; }); R.whiff = atk;
    M = mk(); place(M, 0, 1.1); const eva = run(M, 30, i => i === 3 ? I({ block: true, atk: true }) : N(), i => I({ jump: i === 0 })); R.air = eva.some(e => e.type === 'grab');
    M = mk(); place(M, 0, 1.1); const evt = run(M, 30, i => i === 0 ? I({ block: true, atk: true }) : N(), i => i === 0 ? I({ block: true, atk: true }) : N()); R.tech = { tech: evt.some(e => e.type === 'tech'), pct: M.f[0].health.pct + M.f[1].health.pct };
    return R; });
  check(gr.shield.grab && gr.shield.held >= 17 && gr.shield.pct === 8 && gr.shield.mv === 'Wing Toss' && gr.shield.vx > 0, 'Block + Attack: the Wing Grab catches a blocking moa, holds it, then the Wing Toss (8%)', gr.shield);
  check(gr.back.grab && gr.back.vx < 0, 'holding away tosses it behind you', gr.back);
  check(!gr.faster.grab && gr.faster.bHit, 'a quicker attack beats a grab (the Peck lands first)', gr.faster);
  check(gr.whiff === 31 && !gr.air && gr.tech.tech && gr.tech.pct === 0, 'a missed grab leaves you open for 31 frames; no grabbing a moa in the air; two grabs at once bounce apart (a tech)', { whiff: gr.whiff, air: gr.air, tech: gr.tech });

  /* ---- invulnerability windows ---- */
  const iv = await P(() => { const { mk, place, I, N } = T91, MV = MoaFight.MOVES, R = {};
    const trial = (setupA, aFrames) => { const M = mk(); place(M, 0, 9); const A = M.f[0], B = M.f[1]; setupA(M, A); for (let i = 0; i < aFrames; i++) M.step(N(), N());
      B.combat.start('dair', MV.dair); B.combat.t = 9; B.move.x = A.move.x + 0.2; B.move.y = 1.6; B.move.ground = false; B.move.face = -1; M.hits(B, A); return { pct: A.health.pct, frame: A.combat.frameNo(), inv: A.combat.invNow() }; };
    R.idle = trial(() => {}, 0); R.boost = trial((M, A) => { A.combat.start('boost', MV.boost); }, 2);
    R.boostLate = trial((M, A) => { A.combat.start('boost', MV.boost); }, 7);
    const head = (setupA, aFrames) => { const M = mk(); place(M, 0, 9); const A = M.f[0], B = M.f[1]; setupA(A); for (let i = 0; i < aFrames; i++) M.step(N(), N()); A.move.vx = 0;
      B.combat.start('jab', MV.jab); B.combat.t = 4; B.move.x = A.move.x + 1.0; B.move.y = 0.9; B.move.face = -1; M.hits(B, A); return { pct: A.health.pct, frame: A.combat.frameNo(), inv: A.combat.invNow() }; };
    R.headIdle = head(() => {}, 0); R.flip = head(A => A.combat.start('up', MV.up), 3);
    const M = mk(); place(M, 0, 9); M.f[0].ability.meter = 100; M.step(I({ spc: true }), N()); const sup = []; for (let i = 0; i < 8; i++) { sup.push(M.f[0].combat.hurtBoxes().length); M.step(N(), N()); } R.super = sup;
    const M2 = mk(); place(M2, 0, 9); M2.f[0].health.inv = 30; R.respawn = M2.f[0].combat.hurtBoxes().length;
    return R; });
  check(iv.idle.pct > 0 && iv.boost.pct === 0 && iv.boost.inv === 'full' && iv.boostLate.pct > 0, 'Wing Boost: its first 5 frames have no hurtboxes, so a Drop Peck from above goes straight through (later frames get hit)', iv);
  check(iv.headIdle.pct > 0 && iv.flip.pct === 0 && iv.flip.inv === 'upper', 'Wing Flip: no upper-body hurtbox on frames 3 to 8 (a hit at head height passes over; the same hit lands on a moa standing still)', { idle: iv.headIdle, flip: iv.flip });
  check(iv.super.slice(0, 5).every(n => n === 0) && iv.super[7] > 0 && iv.respawn === 0, 'a Super\'s startup is invulnerable; so is a moa just back from the cloud', { super: iv.super, respawn: iv.respawn });

  /* ---- determinism, rollback, the CPU ---- */
  const dt = await P(() => { const MF = MoaFight, R = {};
    const play = (n, saveAt) => { const M = new MF.Match({ me: 'rooster', foe: 'bigMoku', seed: 9, countdown: 0 }), c1 = new MF.CPU(8, 3), c2 = new MF.CPU(8, 4), ins = [], saves = {};
      for (let i = 0; i < n && !M.over; i++) { const a = c1.input(M.f[0], M.f[1]), b2 = c2.input(M.f[1], M.f[0]); ins.push([a, b2]); M.step(a, b2); M.events.length = 0; if (saveAt && saveAt(M) && !saves.s) saves.s = { st: M.save(), i }; }
      return { M, ins, saves }; };
    const A = play(2400), B = play(2400); R.same = A.M.sum() === B.M.sum();
    const C = play(2400, M => M.f[0].combat.state === 'held' || M.f[1].combat.state === 'held' || M.f[0].combat.stop > 3);
    if (C.saves.s) { const M = new MF.Match({ me: 'rooster', foe: 'bigMoku', seed: 9, countdown: 0 }); M.load(C.saves.s.st); for (let i = C.saves.s.i + 1; i < C.ins.length; i++) { M.step(C.ins[i][0], C.ins[i][1]); M.events.length = 0; } R.rollback = M.sum() === C.M.sum(); R.savedIn = C.saves.s.st.f.map(f => f.c.state + '/' + f.c.stop); }
    const cnt = {}; [[3, 8], [8, 8], [6, 9]].forEach(([l1, l2], k) => { const M = new MF.Match({ me: k ? 'kalakoa' : 'rooster', foe: 'bigMoku', seed: 21 + k, countdown: 0 }), c1 = new MF.CPU(l1, 5 + k), c2 = new MF.CPU(l2, 6 + k); for (let i = 0; i < 180 * 60 + 200 && !M.over; i++) { M.step(c1.input(M.f[0], M.f[1]), c2.input(M.f[1], M.f[0])); M.events.forEach(e => cnt[e.type] = (cnt[e.type] || 0) + 1); M.events.length = 0; } cnt['over' + k] = M.over; });
    R.cpu = cnt; R.ver = MF.VERSION;
    let grabs = 0, dz = 0; for (let k = 0; k < 5; k++) { const M = new MF.Match({ me: 'rooster', foe: 'bigMoku', seed: 40 + k, countdown: 0 }), c = new MF.CPU(8, 9 + k); M.f[0].move.x = 0; M.f[1].move.x = 1.1; M.f[1].move.face = -1;   // a player who just keeps blocking, close by
      for (let i = 0; i < 600; i++) { M.step(Object.assign(MF._debug.noInput(), { block: true }), c.input(M.f[1], M.f[0])); grabs += M.events.filter(e => e.type === 'grab').length; dz += M.events.filter(e => e.type === 'dizzy').length; M.events.length = 0; } }
    R.turtle = { grabs, dizzy: dz }; return R; });
  check(dt.same && dt.rollback === true, 'the same inputs give the same fight; loading a save taken mid-freeze or mid-throw replays it exactly (rollback stays in step)', { same: dt.same, rollback: dt.rollback, savedIn: dt.savedIn });
  check(dt.cpu.over0 && dt.cpu.over1 && dt.cpu.over2 && dt.cpu.hit > 40 && dt.cpu.cancel > 0 && dt.cpu.ko > 0 && dt.ver === 'mf2', 'CPU fights run to the end and use cancels; the online version is mf2 (old and new games won\'t be paired)', dt.cpu);
  check(dt.turtle.grabs >= 2 && dt.turtle.grabs + dt.turtle.dizzy >= 5, 'a strong CPU beats a player who just keeps blocking: it walks in and grabs, or breaks the shield', dt.turtle);

  /* ---- the box viewer ---- */
  await P(() => { localStorage.removeItem('mf_boxes'); MoaFight.open({ mode: 'practice', me: 'rooster', foe: 'bigMoku', cpuLevel: 1, sounds: false }); });
  await p.waitForTimeout(200); await P(() => document.querySelector('#mf [data-a="fight"]').click()); await p.waitForTimeout(300);
  await p.keyboard.press('KeyV'); await p.waitForTimeout(150);
  const v0 = await P(() => ({ v: MoaFight._debug.view(), ls: localStorage.getItem('mf_boxes'), hidden: document.getElementById('mf-frames').hidden }));
  check(v0.v.boxes && v0.ls === '1' && !v0.hidden && v0.v.pool >= 6, 'V shows the boxes: hurt, push (and more when moves come out), with the frame readout', v0);
  const v1 = await P(async () => { const D = MoaFight._debug, G = D.game(), M = G.match; M.start = 0; M.f[0].move.x = 0; M.f[1].move.x = 1.2; M.f[0].move.face = 1; M.f[1].move.face = -1;
    const I = o => Object.assign(D.noInput(), o || {}), rd = []; D.step(I({ atk: true }), D.noInput());
    for (let i = 0; i < 8; i++) { D.step(D.noInput(), D.noInput()); await new Promise(r => requestAnimationFrame(r)); await new Promise(r => requestAnimationFrame(r)); rd.push(D.view().readout.split('\n')[0]); if (/hit-stop/.test(D.view().readout)) break; }
    return { rd, pool: D.view().pool, font: getComputedStyle(document.getElementById('mf-frames')).fontSize }; });
  check(v1.rd.some(t => /Peck · startup 4 · active 3 · recovery 10 · frame \d+ \((startup|active)\)/.test(t)) && v1.rd.some(t => /hit-stop/.test(t)) && v1.font === '14px', 'the readout shows the move, its frame data, the frame and phase, and the hit-stop', v1);
  await P(() => { MoaFight._debug.game().match.start = 0; document.getElementById('mf-pause').click(); }); await p.waitForTimeout(150);
  const v2 = await P(() => { const q = s => document.querySelector('#mf [data-a="' + s + '"]'); const R = { boxesBtn: q('boxes') && q('boxes').textContent, speedBtn: q('speed') && q('speed').textContent };
    q('speed').click(); R.s1 = q('speed').textContent; q('speed').click(); R.s2 = q('speed').textContent; R.speed = MoaFight._debug.view().speed; q('boxes').click(); R.off = MoaFight._debug.view(); R.hidden = document.getElementById('mf-frames').hidden; return R; });
  check(v2.boxesBtn === 'Show boxes: On' && v2.speedBtn === 'Speed: 1×' && v2.s1 === 'Speed: ½×' && v2.s2 === 'Speed: ¼×' && v2.speed === 0.25 && !v2.off.boxes && v2.off.pool === 0 && v2.hidden, 'pause menu: Show boxes on/off, and practice slow-mo 1× → ½× → ¼×', v2);
  await P(() => { MoaFight.close(); MoaFight.open({ mode: 'gym', me: 'rooster', foe: 'bigMoku', cpuLevel: 1, sounds: false }); }); await p.waitForTimeout(150);
  await P(() => document.querySelector('#mf [data-a="fight"]').click()); await p.waitForTimeout(150); await P(() => { MoaFight._debug.game().match.start = 0; document.getElementById('mf-pause').click(); }); await p.waitForTimeout(120);
  const v3 = await P(() => ({ speed: !!document.querySelector('#mf [data-a="speed"]'), boxes: !!document.querySelector('#mf [data-a="boxes"]'), sp: MoaFight._debug.view().speed, keys: (document.querySelector('#mf .mf-keys') || {}).textContent || '' }));
  check(!v3.speed && v3.boxes && v3.sp === 1 && /Wing Grab/.test(v3.keys), 'a gym match: the box viewer is there, slow-mo is not (practice only); the key help lists the Wing Grab', v3);
  await P(() => MoaFight.close());
  } catch (e) { fail('exception', e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')); }
  log.forEach(l => console.log(l[0], JSON.stringify(l[1]))); console.log('ERRORS', errs.length ? errs : 'none');
  console.log(log.filter(l => /^FAILED/.test(l[0])).length + ' FAILED'); await b.close();
})();
