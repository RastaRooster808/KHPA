// v4.6: TouchKit, the minigames' thumbstick and round buttons, on a touch screen (and hidden with a mouse).
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]); const check = (c, k, v) => (c ? ok : fail)(k, v);
  try {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__puna && window.TouchKit && window.AfricanKungFu);
  const P = (f, a) => p.evaluate(f, a);
  await P(() => {   // helpers: drag a stick area and hold, release; press a round button
    window.__drag = function (area, dx, dy, id) { const r = area.getBoundingClientRect(), x = r.left + r.width * 0.5, y = r.top + r.height * 0.6, ev = (t, X, Y) => area.dispatchEvent(new PointerEvent(t, { pointerId: id || 31, pointerType: 'touch', clientX: X, clientY: Y, bubbles: true, cancelable: true }));
      ev('pointerdown', x, y); ev('pointermove', x + dx, y + dy); window.__rel = () => ev('pointerup', x + dx, y + dy); };
    window.__press = function (btn, on, id) { btn.dispatchEvent(new PointerEvent(on ? 'pointerdown' : 'pointerup', { pointerId: id || 41, pointerType: 'touch', bubbles: true, cancelable: true })); };
    window.__vis = el => !!el && el.offsetParent !== null && getComputedStyle(el).display !== 'none';
  });
  const tk = await P(() => window.TouchKit.isTouch()); check(tk, 'a touch screen is detected', tk);

  /* African Kung Fu */
  const akf = await P(() => { const A = window.AfricanKungFu, d = A._debug, R = {}; A.open({ progress: {}, touch: true }); d.beatOff(true); d.start({ diff: 'easy', stage: 1 }); d.step(1/60, 130); const S = d.state(), root = document.getElementById('akf');
    const area = root.querySelector('.tk-area'), btns = Array.from(root.querySelectorAll('.tk-btn')); R.area = __vis(area); R.btns = btns.filter(__vis).map(b => b.textContent); R.axeHidden = !__vis(btns.find(b => b.textContent === 'Axé'));
    S.foes = []; S.spawnT = 99; const x0 = S.hero.x; __drag(area, -60, 0); d.step(1/60, 30); R.left = S.hero.x < x0 - 30; __rel(); const x1 = S.hero.x; d.step(1/60, 20); R.stops = Math.abs(S.hero.x - x1) < 1;
    __drag(area, 0, 60); d.step(1/60, 3); R.crouch = S.hero.crouch; __rel(); d.step(1/60, 3);
    __drag(area, 0, -66); d.step(1/60, 2); R.au = S.hero.air; __rel(); d.step(1/60, 60);
    const kick = btns.find(b => b.textContent === 'Kick'); __press(kick, true); d.step(1/60, 2); R.kick = S.hero.act && S.hero.act.mv; __press(kick, false); d.step(1/60, 30);
    S.axe = 100; d.step(1/60, 1); return R; });
  await p.waitForTimeout(120); const axeShown = await P(() => __vis(Array.from(document.querySelectorAll('#akf .tk-btn')).find(b => b.textContent === 'Axé')));
  check(akf.area && ['Kick', 'Spin', 'Aú'].every(t => akf.btns.includes(t)) && akf.axeHidden && axeShown, 'African Kung Fu: a thumbstick and round Kick, Spin, Aú buttons; Axé appears when full', { btns: akf.btns, axeShown });
  check(akf.left && akf.stops && akf.crouch && akf.au && akf.kick === 'martelo', 'African Kung Fu: the stick walks, stops, crouches (down) and cartwheels (flick up); Kick kicks', akf);
  await P(() => window.AfricanKungFu.close());

  /* Lele Moa */
  const lm = await P(() => { const A = window.LeleMoa, d = A._debug, R = {}; A.open({ progress: {}, touch: true }); d.start({ mode: 'coop', players: 2, level: 1 }); const S = d.state(), root = document.getElementById('lelemoa');
    const areas = Array.from(root.querySelectorAll('.tk-area')).filter(__vis), flaps = Array.from(root.querySelectorAll('.tk-btn')).filter(__vis); R.areas = areas.length; R.flaps = flaps.length;
    S.phase = 'play'; const p0 = S.players[0], p1 = S.players[1]; p0.inv = p1.inv = 9; __drag(areas[0], 60, 0, 51); d.step(1/60, 20); R.p1right = p0.vx > 30; __rel();
    const vy0 = p1.vy; __press(flaps[1], true, 61); d.step(1/60, 3); R.p2flap = p1.vy < vy0; __press(flaps[1], false, 61);
    d.start({ mode: 'coop', players: 1, level: 1 }); d.step(1/60, 1); R.solo = { areas: Array.from(root.querySelectorAll('.tk-area')).filter(__vis).length, w: root.querySelector('.tk-area').style.width, flapRight: Array.from(root.querySelectorAll('.tk-btn')).filter(__vis)[0].style.right };
    A.close(); return R; });
  check(lm.areas === 2 && lm.flaps === 2 && lm.p1right && lm.p2flap, 'Lele Moa: a stick and a Flap button for each player; they steer and flap', lm);
  check(lm.solo.areas === 1 && lm.solo.w === '46%' && lm.solo.flapRight === '24px', 'Lele Moa, one player: steer on the left, Flap on the right', lm.solo);

  /* Moa Fight */
  const mf = await P(() => { window.MoaFight.open({}); const r = document.getElementById('mf-touch'); return { area: !!r.querySelector('.tk-area'), btns: Array.from(r.querySelectorAll('.tk-btn')).map(b => b.textContent), old: !!document.getElementById('mf-stick') }; });
  check(mf.area && mf.btns.join(',') === 'Attack,Special,Jump,Block' && !mf.old, 'Moa Fight: the same thumbstick and round Attack, Special, Jump, Block', mf);
  await P(() => window.MoaFight.close());

  /* Coquí Patrol: hold the stick to hop */
  await P(() => { window.CoquiPatrol.open({}); window.CoquiPatrol._debug.start(); });
  const cq0 = await P(() => { const r = document.getElementById('cq'), a = r.querySelector('.cq-tk .tk-area'); return { area: __vis(a), pad: __vis(r.querySelector('.cq-pad')), row: window.CoquiPatrol._debug.state().row }; });
  await P(() => __drag(document.querySelector('#cq .cq-tk .tk-area'), 0, -60)); await p.waitForTimeout(350); const cq1 = await P(() => { const st = window.CoquiPatrol._debug.state(); __rel(); return st.row; });
  check(cq0.area && !cq0.pad && cq1 > cq0.row, 'Coquí Patrol: the arrow pad is replaced by the stick; holding it up hops', { area: cq0.area, pad: cq0.pad, row: [cq0.row, cq1] });
  await P(() => window.CoquiPatrol.close && window.CoquiPatrol.close());

  /* Honoliʻi Surf */
  await P(() => { window.HonoliiSurf.open({}); window.HonoliiSurf._debug.start(); });
  const hs = await P(() => { const r = document.getElementById('hs'), a = r.querySelector('.hs-tk .tk-area'), H = window.HonoliiSurf._debug.held, R = { area: __vis(a), trick: !!Array.from(r.querySelectorAll('.hs-tk .tk-btn')).find(b => b.textContent === 'Trick'), barHidden: !__vis(document.getElementById('hs-up')) };
    __drag(a, 0, -60); R.up = H.up; __rel(); R.upOff = !H.up; __drag(a, 0, 60); R.down = H.down; __rel(); return R; });
  check(hs.area && hs.trick && hs.barHidden && hs.up && hs.upOff && hs.down, 'Honoliʻi Surf: the stick moves up and down the wave; a round Trick button', hs);
  await P(() => window.HonoliiSurf.close && window.HonoliiSurf.close());

  /* Kins Lei */
  await P(() => { window.KinsLei.open({}); window.KinsLei._debug.start('beam'); });
  const kl = await P(() => { const r = document.getElementById('kl'), a = r.querySelector('.kl-tk .tk-area'), H = window.KinsLei._debug.held, R = { area: __vis(a), go: !!Array.from(r.querySelectorAll('.kl-tk .tk-btn')).find(b => b.textContent === 'Go!'), barHidden: !__vis(document.getElementById('kl-l')) };
    __drag(a, -60, 0); R.l = H.l; __rel(); R.off = !H.l; return R; });
  check(kl.area && kl.go && kl.barHidden && kl.l && kl.off, 'Kins Lei: the stick leans; a round Go! button', kl);
  await P(() => window.KinsLei.close && window.KinsLei.close());

  /* Kona Fun */
  await P(() => { window.KonaFun.open({ game: 'kart' }); window.KonaFun._debug.start(); });
  const kf = await P(() => { const r = document.getElementById('kf'), a = r.querySelector('.kf-tk .tk-area'), H = window.KonaFun._debug.held, btns = Array.from(r.querySelectorAll('.kf-tk .tk-btn')), R = { area: __vis(a), btns: btns.map(b => b.textContent), barHidden: !__vis(document.getElementById('kf-left')) };
    __drag(a, 60, 0); R.right = H.right; __rel(); R.off = !H.right; const go = btns.find(b => b.textContent === 'Go'); __press(go, true); R.go = H.go; __press(go, false); R.goOff = !H.go; return R; });
  check(kf.area && kf.btns.join(',') === 'Go,Brake' && kf.barHidden && kf.right && kf.off && kf.go && kf.goOff, 'Kona Fun: the stick steers; round Go and Brake (held)', kf);
  await P(() => window.KonaFun.close && window.KonaFun.close());

  /* with a mouse: no touch controls */
  const ctx2 = await b.newContext({ viewport: { width: 1280, height: 800 } }); await ctx2.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p2 = await ctx2.newPage(); p2.on('pageerror', e => errs.push(e.message)); await p2.goto(URL); await p2.waitForFunction(() => window.TouchKit && window.AfricanKungFu);
  const desk = await p2.evaluate(() => { const vis = el => !!el && el.offsetParent !== null && getComputedStyle(el).display !== 'none'; const R = { touch: window.TouchKit.isTouch() };
    window.AfricanKungFu.open({ progress: {} }); window.AfricanKungFu._debug.start({ diff: 'easy', stage: 1 }); R.akf = Array.from(document.querySelectorAll('#akf .tk-area,#akf .tk-btn')).some(vis); window.AfricanKungFu.close();
    window.CoquiPatrol.open({}); window.CoquiPatrol._debug.start(); R.cq = !!document.querySelector('#cq .tk-area'); R.cqPad = vis(document.querySelector('#cq .cq-pad')); return R; });
  check(!desk.touch && !desk.akf && !desk.cq && desk.cqPad, 'with a mouse and keyboard: no thumbsticks, the old buttons stay', desk);
  } catch (e) { log.push(['FAILED exception', String(e && e.stack || e)]); }
  log.forEach(l => console.log(l[0], JSON.stringify(l[1])));
  console.log('ERRORS', errs.length ? errs.slice(0, 5) : 'none'); console.log(log.filter(l => /^FAILED/.test(l[0])).length + ' FAILED');
  await b.close();
})();
