// v4.4: Ras Randy's African Kung Fu (the fighter, the Pāhoa hall, rewards, saves), plus the watch and the calendar.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]); const check = (c, k, v) => (c ? ok : fail)(k, v);
  try {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__puna && window.AfricanKungFu);
  const P = (f, a) => p.evaluate(f, a);
  const skipAll = async (n) => { for (let i = 0; i < (n || 12); i++) { const c = await P(() => { if (__puna.cs()) { __puna.skip(); return 1; } return 0; }); if (!c) break; await p.waitForTimeout(90); } };
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 9; s.khpaId = true; s.coins = 100; s.tod = 10; s.v36.news39 = true; s.v40.news = true; s.v41.lmHint = true; document.getElementById('start').click(); });
  await p.waitForTimeout(800); await skipAll();

  /* ---- the hall in Pāhoa ---- */
  const hall = await P(() => { const H = __puna.PLACES.akfHall, Q = __puna.PLACES.akfPlay; return { area: H.area, x: H.x, z: H.z, qx: Q.x, qz: Q.z, zone: __puna.zoneName ? __puna.zoneName(H.x, H.z) : null, walk: __puna.walkable(Q.x, Q.z) }; });
  check(hall.area === 'puna' && hall.walk, 'the hall stands on Puna St in Puna, the cabinet spot is walkable', hall);
  await P(() => { const Q = __puna.PLACES.akfHall; __puna.tp(Q.x + 40, Q.z); }); await p.waitForTimeout(900);
  const hint = await P(() => __puna.save.v44.akfHint); check(hint, 'the Rooster spots the hall once', hint);
  await skipAll();
  await P(() => { const Q = __puna.PLACES.akfPlay; __puna.tp(Q.x, Q.z); }); await p.waitForTimeout(500);
  const tgt = await P(() => { const t = __puna.target(); return t ? t.type : null; });
  check(tgt === 'akfPlay', 'at the cabinet: Hold F to play', tgt);
  await p.waitForFunction(() => /Pāhoa/.test(document.getElementById('loc').textContent), null, { timeout: 4000 }).catch(() => {}); const zone = await P(() => document.getElementById('loc').textContent); check(/Pāhoa · African Kung Fu/.test(zone), 'the zone reads Pāhoa · African Kung Fu', zone);
  // Ras Randy: the first talk opens the capoeira field note
  await p.waitForFunction(() => __puna.AKF && __puna.AKF.randy, null, { timeout: 8000 }).catch(() => {});
  const talk = await P(() => { const was = !!__puna.save.notes.capoeira; __puna.akfTalk(); return { was, now: !!__puna.save.notes.capoeira, open: document.getElementById('note').style.display, h: document.getElementById('note-h').textContent, src: document.querySelectorAll('#note-src a').length }; });
  check(!talk.was && talk.now && talk.open === 'flex' && /Capoeira/.test(talk.h) && talk.src >= 8, 'meeting Ras Randy opens the sourced capoeira note', talk);
  await P(() => document.getElementById('note-close').click());
  await P(() => { if (__puna.openSet) delete __puna.openSet.note; });
  // open the game from the world
  const op = await P(() => { if (!window.AfricanKungFu.isOpen()) __puna.akfOpen(); return { open: window.AfricanKungFu.isOpen(), seen: __puna.save.v44.akfSeen, panel: window.AfricanKungFu._debug.panel() }; });
  check(op.open && op.seen && op.panel === 'menu', 'the cabinet opens the game at its menu', op);
  const mn = await P(() => Array.from(document.querySelectorAll('#akf [data-akf]')).map(b => b.getAttribute('data-akf')));
  check(mn.includes('diff:easy') && mn.includes('stage:1') && mn.includes('start') && !mn.includes('stage:2'), 'menu: difficulty, stage 1 only at first, Start', mn.filter(x => /diff|stage|start/.test(x)));

  /* ---- the fighter ---- */
  const fx = await P(() => { const A = window.AfricanKungFu, d = A._debug, R = {};
    const reset = () => { const S = d.state(), h = S.hero; S.foes = []; S.shots = []; S.boss = []; h.act = null; h.air = false; h.y = 0; h.crouch = false; h.hurtT = 0; h.grabbed = []; h.hp = h.max; h.face = 1; S.phase = 'play'; S.spawnT = 99; S.hazT = 99; ['l','r','u','d','k','s','x'].forEach(k => d.press(k, 0)); d.step(1/60, 2); };
    const tap = (k, hold) => { d.press(k, 1); d.step(1/60, 1); if (!hold) d.press(k, 0); };
    d.beatOff(true); d.start({ diff: 'normal', stage: 1 }); d.step(1/60, 130); const S = d.state(); R.phase = S.phase; R.stage = S.stage; R.dir = S.dir;
    // martelo frees a guard in front
    reset(); let g1 = d.spawn('guard', 1); g1.x = S.hero.x + 60; g1.stun = 1; tap('k'); d.step(1/60, 20); R.martelo = { freed: !!g1.freed, score: S.score, freedN: S.freed };
    // a thrower takes two
    reset(); let t1 = d.spawn('thrower', 1); t1.x = S.hero.x + 60; t1.stun = 2; tap('k'); d.step(1/60, 20); R.thr1 = !!t1.freed; t1.stun = 2; t1.x = S.hero.x + 60; tap('k'); d.step(1/60, 20); R.thr2 = !!t1.freed;
    // armada hits both sides
    reset(); let a1 = d.spawn('guard', 1), a2 = d.spawn('guard', -1); a1.x = S.hero.x + 70; a2.x = S.hero.x - 70; a1.stun = a2.stun = 2; tap('s'); d.step(1/60, 30); R.armada = [!!a1.freed, !!a2.freed];
    // a lookout on the ground: martelo misses, rasteira frees it
    reset(); let l1 = d.spawn('lookout', 1); l1.x = S.hero.x + 60; l1.stun = 3; tap('k'); d.step(1/60, 20); R.lookMiss = !l1.freed; l1.stun = 3; l1.x = S.hero.x + 60; d.press('d', 1); d.step(1/60, 2); tap('k'); d.step(1/60, 25); d.press('d', 0); R.lookRast = !!l1.freed;
    // meia lua de compasso: crouch + spin, the strongest (3)
    reset(); let t2 = d.spawn('thrower', 1); t2.x = S.hero.x + 80; t2.stun = 2; t2.hp = 3; d.press('d', 1); d.step(1/60, 2); tap('s'); d.step(1/60, 34); d.press('d', 0); R.compasso = !!t2.freed;
    // grabbed: shake free
    reset(); let gr = d.spawn('guard', 1); gr.x = S.hero.x + 20; d.step(1/60, 3); R.grabbed = S.hero.grabbed.length; const hp0 = S.hero.hp; d.step(1/60, 30); R.drain = +(hp0 - S.hero.hp).toFixed(1);
    for (let i = 0; i < 6; i++) { tap(i % 2 ? 'l' : 'r'); d.step(1/60, 2); } R.shookFree = S.hero.grabbed.length === 0 && !gr.freed;
    // a high bola: crouching ducks it; standing takes it
    reset(); S.shots.push({ kind: 'bola', x: S.hero.x + 200, y: 108, vx: -340, h: 'high', r: 13 }); d.press('d', 1); d.step(1/60, 50); d.press('d', 0); R.duck = S.hero.hp === S.hero.max;
    reset(); S.shots.push({ kind: 'bola', x: S.hero.x + 200, y: 108, vx: -340, h: 'high', r: 13 }); d.step(1/60, 50); R.standHit = S.hero.hp < S.hero.max;
    // a low iron wheel: aú over it; rasteira breaks it
    reset(); S.shots.push({ kind: 'wheel', x: S.hero.x + 130, y: 16, vx: -300, h: 'low', r: 16 }); d.step(1/60, 8); tap('u'); d.step(1/60, 60); R.auOver = S.hero.hp === S.hero.max;
    reset(); S.shots.push({ kind: 'wheel', x: S.hero.x + 150, y: 16, vx: -300, h: 'low', r: 16 }); d.step(1/60, 14); d.press('d', 1); d.step(1/60, 1); tap('k'); d.step(1/60, 20); d.press('d', 0); R.wheelBroken = S.shots.length === 0 && S.hero.hp === S.hero.max;
    // the roda: full axé frees everyone around
    reset(); [1, 1, -1].forEach(s => { const o = d.spawn('guard', s); o.x = S.hero.x + s * 200; o.stun = 2; }); S.axe = 100; tap('x'); d.step(1/60, 5); R.roda = { freed: S.foes.filter(o => o.freed).length, axe: S.axe };
    return R; });
  check(fx.phase === 'play' && fx.stage === 1 && fx.dir === 1, 'stage 1 starts after the banner, heading right', fx);
  check(fx.martelo.freed && fx.martelo.score >= 100, 'Martelo frees a guard (chains break, +100)', fx.martelo);
  check(!fx.thr1 && fx.thr2, 'a chain thrower takes two kicks', [fx.thr1, fx.thr2]);
  check(fx.armada[0] && fx.armada[1], 'Armada hits both sides', fx.armada);
  check(fx.lookMiss && fx.lookRast, 'a lookout on the ground: a standing kick misses, Rasteira frees him', [fx.lookMiss, fx.lookRast]);
  check(fx.compasso, 'Meia lua de compasso is the strongest (3)', fx.compasso);
  check(fx.grabbed === 1 && fx.drain > 3 && fx.shookFree, 'a grab drains energy; shaking ◀ ▶ breaks free', { grabbed: fx.grabbed, drain: fx.drain, free: fx.shookFree });
  check(fx.duck && fx.standHit, 'crouch under a high bola; standing, it hits', [fx.duck, fx.standHit]);
  check(fx.auOver && fx.wheelBroken, 'aú over an iron wheel; Rasteira breaks one', [fx.auOver, fx.wheelBroken]);
  check(fx.roda.freed === 3 && fx.roda.axe === 0, 'full Axé: the roda frees everyone around', fx.roda);

  /* ---- bosses, stage clears, rewards, the ending ---- */
  const coins0 = await P(() => __puna.save.coins);
  const bs = await P(() => { const A = window.AfricanKungFu, d = A._debug, R = { stages: [] };
    const beat = (b) => { b.hp = 0; b.freed = 1; b.state = 'freed'; };
    for (let n = 1; n <= 6; n++) { d.stage(n); d.step(1/60, 130); const S = d.state(); S.hero.hp = S.hero.max; d.boss(); d.step(1/60, 10);
      const B = S.boss.slice(); const info = { n, name: S.bossName, count: B.length, hp: B.map(b => b.hp) };
      // land real hits on the first boss: three armadas
      const h = S.hero; h.hurtT = 9; const b0 = B[0]; let hits = 0;
      for (let i = 0; i < 3; i++) { b0.x = h.x + h.face * 70; b0.state = 'walk'; b0.stun = 0; b0.cd = 9; d.press('s', 1); d.step(1/60, 1); d.press('s', 0); d.step(1/60, 30); }
      info.afterHits = b0.hp;
      B.forEach(beat); d.step(1/60, 3); info.phase = S.phase; d.step(1/60, 200); info.next = S.phase === 'zion' ? 'zion' : S.stage; R.stages.push(info); }
    d.step(1/60, 200); R.panel = d.panel(); R.prog = JSON.parse(JSON.stringify(__puna.save.v44.akf)); return R; });
  bs.stages.forEach(s => check(s.count >= 1 && s.afterHits < s.hp[0] && s.phase === 'clear' && (s.n < 6 ? s.next === s.n + 1 : s.next === 'zion'), 'stage ' + s.n + ': ' + s.name + ' takes hits, is freed, the stage clears', s));
  check(bs.stages[2].count === 2, 'stage 3 brings the Twin Wardens (two bosses)', bs.stages[2].count);
  check(bs.stages[5].name === 'The Chain Fencer', 'stage 6, the New Land, ends with the Chain Fencer', bs.stages[5].name);
  const coins1 = await P(() => __puna.save.coins);
  check(bs.panel === 'win' && bs.prog.wins === 1 && bs.prog.stage === 6 && bs.prog.paid.s1 && bs.prog.paid.s6 && bs.prog.paid.win1, 'Babylon falls: the win panel, progress saved', { panel: bs.panel, prog: bs.prog });
  check(coins1 - coins0 === 6 * 10 + 40, 'rewards: 10 KC a stage the first time, 40 for the win', coins1 - coins0);
  // again: no double pay
  const again = await P(() => { const d = window.AfricanKungFu._debug; const c0 = __puna.save.coins; d.start({ diff: 'normal', stage: 1 }); d.step(1/60, 130); d.boss(); d.state().boss.forEach(b => { b.hp = 0; b.freed = 1; b.state = 'freed'; }); d.step(1/60, 3); return __puna.save.coins - c0; });
  check(again === 0, 'a stage cleared again pays nothing more', again);
  // lives: down, restart the stage, game over, continue
  const lv = await P(() => { const d = window.AfricanKungFu._debug; d.start({ diff: 'normal', stage: 2 }); d.step(1/60, 130); const S = d.state(), R = {};
    S.hero.hp = 1; S.hero.hurtT = 0; S.shots.push({ kind: 'bola', x: S.hero.x + 30, y: 108, vx: -300, h: 'high', r: 13 }); d.step(1/60, 10); R.lives1 = S.lives; d.step(1/60, 150); R.stage = S.stage; R.hp = S.hero.hp === S.hero.max;
    d.step(1/60, 120); S.lives = 1; S.hero.hp = 0.5; S.hero.hurtT = 0; S.time = 0.01; d.step(1/60, 5); R.downByTime = S.hero.down > 0 && S.lives === 0; d.step(1/60, 150); R.over = d.panel(); return R; });
  check(lv.lives1 === 2 && lv.stage === 2 && lv.hp && lv.downByTime && lv.over === 'over', 'a lost life restarts the stage; time running out costs one; game over offers Continue', lv);
  const cont = await P(() => { const b = document.querySelector('#akf [data-akf="again"]'); b.click(); const S = window.AfricanKungFu._debug.state(); return { stage: S.stage, lives: S.lives, panel: window.AfricanKungFu._debug.panel() }; });
  check(cont.stage === 2 && cont.lives === 3 && cont.panel === null, 'Continue picks up at the same stage', cont);
  // a bot plays stage 1 on Normal for real (balance and no soft-locks)
  const bot = await P(() => { const d = window.AfricanKungFu._debug; d.beatOff(false); d.start({ diff: 'normal', stage: 1 }); const S = d.state(); let f = 0, held = {};
    const want = (k, on) => { d.press(k, on ? 1 : 0); };
    let t = 0, lost = 0, lives = S.lives;
    for (f = 0; f < 60 * 240 && S.stage === 1 && S.phase !== 'over'; f++) {
      const h = S.hero; ['l','r','u','d','k','s'].forEach(k => d.press(k, 0));
      if (f % 2 === 0 && S.phase === 'play' && !h.down) {
        if (h.grabbed.length) { d.press(f % 4 ? 'l' : 'r', 1); }
        else {
          const shot = S.shots.filter(s => (s.vx || 0) * (h.x - s.x) > 0 && Math.abs(s.x - h.x) < 150 && s.kind !== 'shackle')[0];
          const fall = S.shots.filter(s => s.kind === 'shackle' && Math.abs(s.x - h.x) < 40)[0];
          const live = S.foes.concat(S.boss).filter(o => !o.freed);
          const near = live.sort((a, b2) => Math.abs(a.x - h.x) - Math.abs(b2.x - h.x))[0];
          const boss = S.boss.find(b2 => !b2.freed);
          if (fall) { d.press(fall.x > h.x ? 'l' : 'r', 1); }
          else if (shot && shot.h === 'high') d.press('d', 1);
          else if (shot && (shot.h === 'low') && !h.air) d.press('u', 1);
          else if (boss && boss.state === 'tele' && Math.abs(boss.x - h.x) < 220) { if (boss.atk === 'sweepLow' || boss.atk === 'stomp' || boss.atk === 'charge') { if (!h.air) d.press('u', 1); } else if (/High|keyring|baton/.test(boss.atk)) d.press('d', 1); }
          else if (near && Math.abs(near.x - h.x) < 100 && !h.act) { const both = live.filter(o => Math.abs(o.x - h.x) < 100 && (o.x - h.x) * (near.x - h.x) < 0).length; if (near.x > h.x ? h.face < 0 : h.face > 0) d.press(near.x > h.x ? 'r' : 'l', 1); else if (near.kind === 'lookout' && !near.y) { d.press('d', 1); d.press('k', 1); } else if (both || near.boss) d.press('s', 1); else d.press('k', 1); }
          else if (near && (S.arena || Math.abs(near.x - h.x) < 160)) d.press(near.x > h.x ? 'r' : 'l', 1); else d.press(S.dir > 0 ? 'r' : 'l', 1);
        }
      }
      d.step(1/60, 1); if (S.lives < lives) { lost++; lives = S.lives; }
    }
    return { seconds: +(f / 60).toFixed(0), stage: S.stage, phase: S.phase, lost, score: S.score, freed: S.freed }; });
  check(bot.stage === 2 || (bot.stage === 1 && bot.phase === 'clear'), 'a simple bot clears stage 1 on Normal', bot);
  await P(() => window.AfricanKungFu.close()); await p.waitForTimeout(200);
  const closed = await P(() => ({ open: window.AfricanKungFu.isOpen(), blocked: __puna.blocked ? __puna.blocked() : null }));
  check(!closed.open && !closed.blocked, 'closing returns to the island', closed);
  const ms = await P(() => (__puna.missions ? __puna.missions() : []).map(m => m.text).filter(t => /African Kung Fu/.test(t)));
  check(ms.length === 1 && /Babylon fell/.test(ms[0]), 'the missions list shows African Kung Fu', ms);

  /* ---- the watch and the calendar ---- */
  const w = await P(() => { const s = __puna.save; s.day = 13; s.tod = 9.7; __puna.refreshHUD ? __puna.refreshHUD() : null; const c = document.getElementById('clock'); return { txt: c.textContent, tag: c.tagName, aria: c.getAttribute('aria-label'), drum: __puna.drumDay ? __puna.drumDay() : null, wd: __puna.weekdayName(13) }; });
  check(/^⌚ Sun · ☀ 9:40 AM/.test(w.txt) && w.tag === 'BUTTON' && w.wd === 'Sunday' && w.drum === true && /Sunday/.test(w.aria), 'the watch shows the game weekday and time; Sunday matches the drum circle', w);
  const cal = await P(() => { document.getElementById('clock').click(); const L = Array.from(document.querySelectorAll('#cal-week li')); return { open: document.getElementById('calendar').style.display, n: L.length, today: L.findIndex(li => li.classList.contains('today')), sun: L.findIndex(li => li.classList.contains('sun')), now: document.getElementById('cal-now').textContent, focus: document.activeElement && document.activeElement.id }; });
  await p.waitForTimeout(80); const foc = await P(() => document.activeElement && document.activeElement.id);
  check(cal.open === 'flex' && cal.n === 7 && cal.today === 6 && cal.sun === 6 && /It's Sunday/.test(cal.now) && foc === 'cal-close', 'tapping the watch opens the calendar: the week, today marked, Sunday marked', cal);
  await p.keyboard.press('Escape'); const esc = await P(() => document.getElementById('calendar').style.display);
  check(esc === 'none', 'Escape closes the calendar', esc);
  const wed = await P(() => { const s = __puna.save; s.day = 9; document.getElementById('clock').click(); const r = { now: document.getElementById('cal-now').textContent, today: Array.from(document.querySelectorAll('#cal-week li')).findIndex(li => li.classList.contains('today')), clock: document.getElementById('clock').textContent }; document.getElementById('cal-close').click(); return r; });
  check(/Wednesday/.test(wed.now) && /Sunday is in 4 days/.test(wed.now) && wed.today === 2, 'a Wednesday: Sunday is in 4 days', wed);
  // save round-trip
  await P(() => __puna.persist && __puna.persist()); await p.reload(); await p.waitForFunction(() => window.__puna);
  const sv = await P(() => { const v = JSON.parse(localStorage.getItem('khpa_puna_save') || '{}').v44 || {}; return { wins: v.akf && v.akf.wins, met: v.met, freed: v.akf && v.akf.freed }; });
  check(sv.wins === 1 && sv.met === true && sv.freed > 5, 'African Kung Fu progress is saved', sv);
  const gl = await P(() => (__puna.glitches || []).map(g => g.msg)); check(gl.length === 0, 'no glitches', gl);
  } catch (e) { log.push(['FAILED exception', String(e && e.stack || e)]); }
  log.forEach(l => console.log(l[0], JSON.stringify(l[1])));
  console.log('ERRORS', errs.length ? errs.slice(0, 5) : 'none'); console.log(log.filter(l => /^FAILED/.test(l[0])).length + ' FAILED');
  await b.close();
})();
