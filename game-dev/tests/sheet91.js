// v4.9 a frame-data sheet: key frames drawn straight from Moa Fight's simulation boxes (the 3D view can't render here)
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = fs.readFileSync(__dirname + '/stub.js', 'utf8');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 } });
  await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  const p = await ctx.newPage(); await p.goto('file:///home/claude/khpa-game/game/puna.html?debug'); await p.waitForFunction(() => window.MoaFight);
  await p.evaluate(() => {
    const MF = MoaFight, N = MF._debug.noInput, I = o => Object.assign(N(), o || {});
    const mk = (a, b2) => { const M = new MF.Match({ me: a || 'rooster', foe: b2 || 'bigMoku', seed: 5, countdown: 0 }); return M; };
    const place = (M, xa, xb) => { M.f[0].move.x = xa; M.f[1].move.x = xb; M.f[0].move.face = 1; M.f[1].move.face = -1; };
    // build each scenario and capture boxes at the chosen frame
    const shot = (M, title, sub) => M.f.map(F => ({ name: F.def.name, col: F.def.teamColor, s: F.def.scale, x: F.move.x, y: F.move.y, face: F.move.face, ext: F.combat.ext(), mid: F.combat.mid, st: F.combat.state,
      hurt: F.combat.hurtBoxes(), all: F.combat.hurtBoxes(true), hit: F.combat.boxes() || [], push: F.combat.pushBox(), grab: F.combat.throwBox(), line: MF._debug.frameLine(F) })).concat([{ title, sub }]);
    const S = [];
    let M = mk(); place(M, 0, 1.45); M.step(I({ atk: true }), N()); for (let i = 0; i < 4; i++) M.step(N(), N()); S.push(shot(M, 'Peck · frame 5 (active)', 'The red hitbox is only there on active frames. The head hurtbox has moved out with the peck.'));
    M = mk(); place(M, 0, 2.6); M.step(I({ atk: true }), N()); for (let i = 0; i < 9; i++) M.step(N(), N()); S.push(shot(M, 'A whiffed Peck · frame 10 (recovery)', 'No hitbox any more, but the head is still out: a quick enough attack can hit it.'));
    M = mk(); place(M, 0, 1.45); M.step(I({ atk: true }), N()); let k = 0; while (M.f[0].combat.stop === 0 && k++ < 20) M.step(N(), N()); M.step(N(), N()); M.step(N(), N()); S.push(shot(M, 'Hit-stop: frozen on contact', 'Both moa hold still for 8 frames (a light hit). The red box stays put on the blue one.'));
    M = mk(); place(M, 0, 3); M.step(I({ spc: true, y: 1 }), N()); M.step(N(), N()); M.step(N(), N()); S.push(shot(M, 'Wing Boost · frame 3 (invulnerable)', 'All hurtboxes switched off (white): a jump-in passes straight through.'));
    M = mk(); place(M, 0, 3); M.step(I({ atk: true, y: 1 }), N()); for (let i = 0; i < 4; i++) M.step(N(), N()); S.push(shot(M, 'Wing Flip · frame 5 (upper body invulnerable)', 'No head box (white): it beats attacks coming from above.'));
    M = mk(); place(M, 0, 1.9); for (let i = 0; i < 3; i++) M.step(N(), I({ block: true })); M.step(I({ block: true, atk: true }), I({ block: true })); for (let i = 0; i < 5; i++) M.step(N(), I({ block: true })); S.push(shot(M, 'Wing Grab · frame 6 (active)', 'The purple throw box. Any moa on the ground whose yellow pushbox it touches is grabbed, blocking or not; this one is just out of reach.'));
    window.__S = S;
    // draw
    const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 1000; cv.id = 'sheet'; document.body.innerHTML = ''; document.body.style.margin = '0'; document.body.appendChild(cv);
    const g = cv.getContext('2d'); g.fillStyle = '#0f1a2b'; g.fillRect(0, 0, 1600, 1000);
    g.fillStyle = '#f2ecd9'; g.font = 'bold 30px Georgia, serif'; g.fillText('Moa Fight v4.9 · frame data: the boxes on key frames', 32, 48);
    g.font = '16px system-ui, sans-serif'; g.fillStyle = '#c9c2ad'; g.fillText('Drawn from the game\'s own simulation (what the box viewer shows over the 3D moa). Units: moa lengths; 60 frames a second.', 32, 76);
    const legend = [['#3fa7ff', 'hurtbox'], ['#ff3b30', 'hitbox'], ['#b46bff', 'throw box'], ['#ffd34d', 'pushbox'], ['#ffffff', 'switched off (invulnerable)']]; let lx = 920;
    legend.forEach(([c, t]) => { g.strokeStyle = c; g.lineWidth = 2; g.strokeRect(lx, 34, 18, 18); g.fillStyle = '#e8e2cf'; g.font = '15px system-ui'; g.fillText(t, lx + 24, 48); lx += g.measureText(t).width + 50; });
    const PW = 512, PH = 430;
    S.forEach((sc, i) => {
      const ox = 24 + (i % 3) * (PW + 14), oy = 100 + Math.floor(i / 3) * (PH + 18), cap = sc[2];
      g.fillStyle = '#182640'; g.fillRect(ox, oy, PW, PH); g.strokeStyle = 'rgba(212,175,55,.6)'; g.lineWidth = 2; g.strokeRect(ox, oy, PW, PH);
      g.save(); g.beginPath(); g.rect(ox + 2, oy + 2, PW - 4, 318); g.clip();   // the picture stays inside its panel
      const midX = (sc[0].x + sc[1].x) / 2, sc_ = 92, W = (x, y) => [ox + PW / 2 + (x - midX) * sc_, oy + 300 - y * sc_];
      g.strokeStyle = '#5f9a45'; g.lineWidth = 4; g.beginPath(); const a0 = W(midX - 3, 0), a1 = W(midX + 3, 0); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); g.stroke();
      [0, 1].forEach(j => { const F = sc[j], s = F.s, f = F.face; g.fillStyle = F.col + '88';   // a simple moa: body, head (follows the stuck-out limb a little), legs
        let c = W(F.x + f * 0.05 * s, F.y + 0.72 * s); g.beginPath(); g.ellipse(c[0], c[1], 0.58 * s * sc_, 0.42 * s * sc_, 0, 0, Math.PI * 2); g.fill();
        const hx = 0.44 + (F.mid === 'jab' || F.mid === 'side' ? 0.3 * F.ext : 0), hy = 1.42 - (F.mid === 'jab' || F.mid === 'side' ? 0.2 * F.ext : 0); c = W(F.x + f * hx * s, F.y + hy * s); g.beginPath(); g.arc(c[0], c[1], 0.26 * s * sc_, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#f2c230'; g.beginPath(); g.moveTo(c[0] + f * 0.22 * s * sc_, c[1] - 6); g.lineTo(c[0] + f * 0.48 * s * sc_, c[1]); g.lineTo(c[0] + f * 0.22 * s * sc_, c[1] + 6); g.fill();
        g.strokeStyle = '#e0a42a'; g.lineWidth = 3; [-0.08, 0.12].forEach(dx => { const l0 = W(F.x + dx * s, F.y + 0.36 * s), l1 = W(F.x + dx * s, F.y); g.beginPath(); g.moveTo(l0[0], l0[1]); g.lineTo(l1[0], l1[1]); g.stroke(); });
        const box = (r, col, fill, dash) => { const p0 = W(r.x - r.w / 2, r.y + r.h / 2); g.setLineDash(dash ? [6, 4] : []); if (fill) { g.fillStyle = col + fill; g.fillRect(p0[0], p0[1], r.w * sc_, r.h * sc_); } g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(p0[0], p0[1], r.w * sc_, r.h * sc_); g.setLineDash([]); };
        if (F.hurt.length < F.all.length) F.all.forEach(r => box(r, '#ffffff', '', true));
        F.hurt.forEach(r => box(r, '#3fa7ff', '30')); if (F.push) box(F.push, '#ffd34d', '', true); if (F.grab) box(F.grab, '#b46bff', '50'); F.hit.forEach(r => box(r, '#ff3b30', '60'));
        g.fillStyle = '#e8e2cf'; g.font = 'bold 14px system-ui'; const t = W(F.x, F.y + 2.05 * s); g.textAlign = 'center'; g.fillText(F.name, t[0], t[1]); g.textAlign = 'left';
      });
      g.restore();
      g.fillStyle = '#ffd34d'; g.font = 'bold 20px Georgia, serif'; g.fillText(cap.title, ox + 16, oy + 32);
      g.fillStyle = '#e8e2cf'; g.font = '15px system-ui'; const words = cap.sub.split(' '); let line = '', yy = oy + 340; words.forEach(w => { if (g.measureText(line + w).width > PW - 32) { g.fillText(line, ox + 16, yy); line = ''; yy += 20; } line += w + ' '; }); g.fillText(line, ox + 16, yy);
      g.fillStyle = '#9fb7d6'; g.font = '12px ui-monospace, Menlo, monospace'; const fit = t => { while (g.measureText(t).width > PW - 28) t = t.slice(0, -2); return t; };
      g.fillText(fit(sc[0].line.replace(' · startup', ' · S').replace(' · active', ' A').replace(' · recovery', ' R')), ox + 14, oy + PH - 30); g.fillText(fit(sc[1].line.replace(' · startup', ' · S').replace(' · active', ' A').replace(' · recovery', ' R')), ox + 14, oy + PH - 12);
    });
  });
  await p.locator('#sheet').screenshot({ path: '/tmp/mf-frame-data.png' }); await b.close(); console.log('sheet saved'); })();
