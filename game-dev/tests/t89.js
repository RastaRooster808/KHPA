// v4.7: the iPad zoom guard on the game page (pinch and double-tap blocked on the picture, buttons still work, zoom snaps back).
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8'); const URL = process.argv[2] || 'file:///home/claude/khpa-game/game/puna.html?debug';
(async () => { const b = await chromium.launch(); const log = []; const errs = []; const fail = (k, v) => log.push(['FAILED ' + k, v]); const ok = (k, v) => log.push([k, v]); const check = (c, k, v) => (c ? ok : fail)(k, v);
  try {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__puna);
  const P = (f, a) => p.evaluate(f, a);
  const m = await P(() => document.querySelector('meta[name=viewport]').getAttribute('content')); check(/maximum-scale=1/.test(m) && /width=device-width/.test(m), 'the viewport is held at 1x', m);
  const g = await P(() => { const e = new Event('gesturestart', { cancelable: true, bubbles: true }); document.body.dispatchEvent(e); const e2 = new Event('gesturechange', { cancelable: true, bubbles: true }); document.getElementById('game').dispatchEvent(e2); return [e.defaultPrevented, e2.defaultPrevented]; });
  check(g[0] && g[1], "Safari's pinch gesture is blocked", g);
  const tm = await P(() => { const cv = document.getElementById('game'), mk = (id, x, y) => new Touch({ identifier: id, target: cv, clientX: x, clientY: y });
    const one = new TouchEvent('touchmove', { cancelable: true, bubbles: true, touches: [mk(1, 100, 100)], changedTouches: [mk(1, 100, 100)] }); cv.dispatchEvent(one);
    const two = new TouchEvent('touchmove', { cancelable: true, bubbles: true, touches: [mk(1, 100, 100), mk(2, 400, 300)], changedTouches: [mk(2, 400, 300)] }); cv.dispatchEvent(two);
    return { one: one.defaultPrevented, two: two.defaultPrevented }; });
  check(!tm.one && tm.two, 'two moving fingers cannot zoom; one finger is left alone', tm);
  const dt = await P(() => { const cv = document.getElementById('game'), btn = document.getElementById('start'), tap = (el) => { const t = new Touch({ identifier: 9, target: el, clientX: 300, clientY: 300 }); const e = new TouchEvent('touchend', { cancelable: true, bubbles: true, touches: [], changedTouches: [t] }); el.dispatchEvent(e); return e.defaultPrevented; };
    const a1 = tap(cv), a2 = tap(cv); const b1 = tap(btn), b2 = tap(btn); return { first: a1, second: a2, btn: [b1, b2] }; });
  check(!dt.first && dt.second && !dt.btn[0] && !dt.btn[1], 'a quick double tap on the picture is not a zoom; buttons still take quick taps', dt);
  // zoomed anyway: snap back
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 }); await p.waitForTimeout(500);
  const z = await P(() => ({ resets: window.__zoomResets, scale: window.visualViewport ? window.visualViewport.scale : null, meta: document.querySelector('meta[name=viewport]').getAttribute('content') }));
  check(z.resets > 0, 'if the page ends up zoomed, the guard snaps it back to 1x', z);
  await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 }); await p.waitForTimeout(600);
  const back = await P(() => document.querySelector('meta[name=viewport]').getAttribute('content')); check(!/user-scalable=no/.test(back), 'the viewport setting goes back to normal afterwards', back);
  // the game still starts and plays
  await P(() => { const s = __puna.save; s.story.seen.intro = true; s.story.seen.roosterJoin = true; s.story.step = 9; document.getElementById('start').click(); }); await p.waitForTimeout(800);
  const st = await P(() => ({ started: !!__puna.pos(), gl: (__puna.glitches || []).length })); check(st.started && st.gl === 0, 'the game starts as before', st);
  } catch (e) { log.push(['FAILED exception', String(e && e.stack || e)]); }
  log.forEach(l => console.log(l[0], JSON.stringify(l[1])));
  console.log('ERRORS', errs.length ? errs.slice(0, 5) : 'none'); console.log(log.filter(l => /^FAILED/.test(l[0])).length + ' FAILED');
  await b.close();
})();
