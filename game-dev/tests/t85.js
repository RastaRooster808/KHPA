// v4.3: the Palm Guard camera. Looking up no longer swings the boom into the sand (it holds and the aim tilts up), the
// ground lifts the boom instead of pulling it in, walls still pull it in, Palm Guard frames the beetles a little higher,
// and a look-drag held through a scene doesn't jump the view when the scene ends.
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]);
  try {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__puna);
  const P = (f, a) => p.evaluate(f, a);
  const skipAll = async (n) => { for (let i = 0; i < (n || 12); i++) { const c = await P(() => { if (__puna.cs()) { __puna.skip(); return 1; } return 0; }); if (!c) break; await p.waitForTimeout(90); } };
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 9; s.khpaId = true; s.coins = 100; s.tod = 13; s.v36.news39 = true; s.v40.news = true; document.getElementById('start').click(); });
  await p.waitForTimeout(700); await skipAll();
  const cam = () => P(() => { const c = __puna.cam35(), q = __puna.pos(); return Object.assign({}, c, { gy: __puna.groundY(c.x, c.z), pgy: __puna.groundY(q.x, q.z) }); });

  // a Palm Guard fight on, looking all the way up, all over the grove
  await P(() => { const q = __puna.PLACES.palmGuard; __puna.tp(q.x, q.z); }); await p.waitForTimeout(250); await skipAll();
  await P(() => __puna.startPalmGuard('normal')); await p.waitForTimeout(150); await skipAll(); await p.waitForTimeout(600);
  const aim = await cam(); (aim.aim > 0.6 && aim.aim < 0.75 ? ok : fail)('Palm Guard: the aim sits higher to frame the beetles', { aim: aim.aim });
  const spots = await P(() => { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const K = __puna.PLACES.kaimu, out = [];
    while (out.length < 40) { const a = r() * 6.283, d = 4 + r() * 30, x = K.x + Math.cos(a) * d, z = K.z + Math.sin(a) * d; if (__puna.walkable(x, z)) out.push({ x, z, yaw: r() * 6.283 }); } return out; });
  let worst = { len: 9, clear: 9, up: 99 };
  for (const q of spots) { await P(([q]) => { __puna.tp(q.x, q.z); __puna.setYaw(q.yaw); __puna.setPitch(-0.55); }, [q]); await p.waitForTimeout(330);
    const c = await cam(); worst.len = Math.min(worst.len, c.len); worst.clear = Math.min(worst.clear, c.y - c.gy); worst.up = Math.min(worst.up, c.ly - c.y); }
  (worst.len > 8.5 && worst.clear >= 1 && worst.up > 4 ? ok : fail)('Palm Guard, looking up: never jammed in, never on the sand, aimed over Iziah', worst);
  // the old low end (-0.2) too
  let w2 = 9; for (const q of spots.slice(0, 20)) { await P(([q]) => { __puna.tp(q.x, q.z); __puna.setYaw(q.yaw); __puna.setPitch(-0.2); }, [q]); await p.waitForTimeout(330); w2 = Math.min(w2, (await cam()).len); }
  (w2 > 8.5 ? ok : fail)('Palm Guard at the old low end: full boom', { minLen: w2 });
  // the normal view is unchanged apart from the aim
  await P(([q]) => { __puna.tp(q.x, q.z); __puna.setYaw(1); __puna.setPitch(0.35); }, [spots[0]]); await p.waitForTimeout(500);
  const nv = await cam(); (Math.abs(nv.len - 9) < 0.05 && nv.tilt === 0 && nv.y - nv.pgy > 5 ? ok : fail)('the usual view: full boom, no tilt', { len: nv.len, tilt: nv.tilt, h: +(nv.y - nv.pgy).toFixed(2) });
  // touch: dragging up looks up past the old limit
  const tl = await P(() => { const cv = document.getElementById('game'); __puna.setPitch(0.35);
    const ev = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
    ev('pointerdown', 600, 600); for (let i = 1; i <= 30; i++) ev('pointermove', 600, 600 - i * 20); ev('pointerup', 600, 0); return __puna.cam35 && __puna.pitch ? __puna.pitch() : null; });
  await p.waitForTimeout(500); const tc = await cam();
  (tc.pitch < -0.5 && tc.tilt > 0.5 ? ok : fail)('touch drag looks up past the old limit', { pitch: +tc.pitch.toFixed(2), tilt: +tc.tilt.toFixed(2) });
  // a look-drag held through a scene: no jump when it ends
  const jm = await P(async () => { const cv = document.getElementById('game'); const ev = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 9, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
    __puna.setYaw(0); ev('pointerdown', 500, 400); __puna.playCutscene('palmGuardStart'); for (let i = 1; i <= 20; i++) ev('pointermove', 500 + i * 15, 400); return __puna.yaw(); });
  await skipAll(); const y0 = await P(() => __puna.yaw());
  await P(() => { const cv = document.getElementById('game'); cv.dispatchEvent(new PointerEvent('pointermove', { pointerId: 9, pointerType: 'touch', clientX: 810, clientY: 400, bubbles: true })); cv.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, pointerType: 'touch', clientX: 810, clientY: 400, bubbles: true })); });
  const y1 = await P(() => __puna.yaw());
  (Math.abs(y1 - y0) < 0.1 && Math.abs(jm) < 0.001 ? ok : fail)('a drag held through a scene does not jump the view', { during: jm, step: +(y1 - y0).toFixed(3) });
  await P(() => __puna.stopPalmGuard()); await p.waitForTimeout(700);
  const off = await cam(); (off.aim < 0.2 ? ok : fail)('after Palm Guard the aim settles back', { aim: +off.aim.toFixed(2) });

  // a hillside behind Iziah lifts the boom instead of pulling it in; nowhere does the camera go under the ground
  const hill = await P(async () => { let best = null; const Ks = Object.keys(__puna.PLACES).map(k => __puna.PLACES[k]).filter(q => q && isFinite(q.x));
    for (const K of Ks) for (let a = 0; a < 6.28; a += 0.8) for (let d = 6; d < 40; d += 8) { const x = K.x + Math.cos(a) * d, z = K.z + Math.sin(a) * d; if (!__puna.walkable(x, z)) continue;
      for (let yw = 0; yw < 6.28; yw += 0.785) { const g0 = __puna.groundY(x, z), g1 = __puna.groundY(x + Math.sin(yw) * 7, z + Math.cos(yw) * 7), rise = g1 - g0; if (!best || rise > best.rise) best = { x, z, yw, rise }; } } return best; });
  await P(([h]) => { __puna.tp(h.x, h.z); __puna.setYaw(h.yw); __puna.setPitch(0.1); }, [hill]); await p.waitForTimeout(700);
  const hc = await cam(); (hill.rise > 1.5 && hc.y - hc.gy >= 0.49 && hc.lift > 0.2 ? ok : fail)('hillside: the boom lifts over the slope', { rise: +hill.rise.toFixed(2), lift: +hc.lift.toFixed(2), len: +hc.len.toFixed(2), clear: +(hc.y - hc.gy).toFixed(2) });
  // walls still pull the camera in (the Hilo office from its door)
  const ho = await P(() => { const q = __puna.PLACES.hiloOffice; return { x: q.x, z: q.z, dx: q.door.x, dz: q.door.z }; });
  await P(([q]) => { __puna.tp(q.dx, q.dz); __puna.setYaw(Math.atan2(q.x - q.dx, q.z - q.dz)); __puna.setPitch(0.25); }, [ho]); await p.waitForTimeout(800);
  const wc = await cam(); (wc.len < 9 ? ok : fail)('a building behind still pulls the camera in', { len: +wc.len.toFixed(2) });
  const gl = await P(() => (__puna.glitches || []).map(g => g.msg));
  (gl.length === 0 ? ok : fail)('no glitches', gl);
  } catch (e) { log.push(['FAILED exception', String(e && e.stack || e)]); }
  log.forEach(l => console.log(l[0], JSON.stringify(l[1])));
  console.log('ERRORS', errs.length ? errs.slice(0, 5) : 'none'); console.log(log.filter(l => /^FAILED/.test(l[0])).length + ' FAILED');
  await b.close();
})();
