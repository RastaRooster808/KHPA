/* Lele Moa · Rooster vs Mongoose: a two-player flapping arena game at Kīlauea (v4.1; self-contained module, Canvas 2D, no
 * libraries). Our own game in the flap-and-bump arena genre: the art, names, enemies and hazards are original to Explore the ʻĀina.
 *
 *   LeleMoa.open({ progress, onChange, onReward: function (kc, why) {}, onClose, audio: AudioContext|null, touch: bool })
 *   LeleMoa.isOpen(), LeleMoa.isPlaying(), LeleMoa.close()
 *   progress = { cps: { coop: 1, rivals: 1 }, best: { coop: 0, rivals: 0 }, hi: { coop: 0, rivals: 0 }, paid: {}, plays: 0 }
 *     (the module updates this object and calls onChange so the game can save it)
 *
 * How it plays: Rooster (player 1) and Mongoose (player 2, with ti-leaf glider wings) flap over the Kīlauea lava lake. Tap Flap
 * to rise; steer left and right; the screen wraps at the sides. Bump into a rival from ABOVE to win the bump. ʻIole raiders (rats
 * on palm-frond kites) fly in from steam vents on the ledges: bump them from above and the trade wind blows them away, leaving a
 * lehua blossom to grab. Don't touch the lava. Together: both players against the raiders. Rivals: the same, but bumping the other
 * player from above costs them a life. 300 levels, generated from the level number (then it keeps going, harder): every 5th is a
 * lehua bonus round, every 10th brings King ʻIole; wind, vog, lava bombs, moving and crumbling ledges, dark nights and rising lava
 * join as you go. A checkpoint every 10 levels.
 * Controls: Player 1 A / D and W (or Space); Player 2 ← / → and ↑ (or Enter); a gamepad each (stick or d-pad, A to flap); on a
 * tablet, two button sets, one in each bottom corner. Esc or P pauses.
 */
(function () {
  'use strict';
  var W = 960, H = 540, LAVA_Y = 492, GRAV = 900, FLAP = -285, VUP = -340, VDN = 420, ACC = 760, VXMAX = 235, LEVELS = 300;
  var root = null, cv = null, g = null, ui = {}, opts = {}, P = null, S = null, raf = 0, last = 0, keys = {}, padWas = [{}, {}], tdown = {}, scale = 1, ann = null;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var NAMES = { rooster: 'Rooster', mongoose: 'Mongoose' };

  /* ---------- levels: generated from the number ---------- */
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function levelDef(n) {
    var loop = Math.floor((n - 1) / LEVELS), k = ((n - 1) % LEVELS) + 1, d = Math.min(1, (k - 1) / (LEVELS - 1)) + loop * 0.25, r = rng(n * 7919 + 17);
    var L = { n: n, k: k, d: d, boss: k % 10 === 0, bonus: k % 10 !== 0 && k % 5 === 0, mods: [] };
    L.wind = k >= 12 && k % 7 === 3 ? (r() < 0.5 ? -1 : 1) * (55 + 40 * d) : 0; if (L.wind) L.mods.push('Wind from the ' + (L.wind > 0 ? 'west' : 'east'));
    L.vog = k >= 20 && k % 11 === 5; if (L.vog) L.mods.push('Vog: flaps are weaker');
    L.bombs = !L.bonus && k >= 15 ? Math.max(1.6, 6 - 3.5 * d) : 0; if (L.bombs && k < 20) L.mods.push('Lava bombs');
    L.dark = k >= 60 && k % 4 === 0; if (L.dark) L.mods.push('Night on the crater');
    L.rise = k >= 22 && k % 13 === 9; if (L.rise) L.mods.push('The lava is up: no shore ledges');
    var moving = k >= 25, crumble = k >= 40;
    // ledges: the two shores (unless the lava is up), then floating basalt ledges in four rows
    var led = [];
    if (!L.rise) { led.push({ x: -20, y: 452, w: 230, shore: true }, { x: W - 210, y: 452, w: 230, shore: true }); }
    [130, 222, 312, 392].forEach(function (y, row) {
      var n2 = row === 3 ? 1 + (r() < 0.5 ? 1 : 0) : 1 + (r() < 0.6 ? 1 : 0), used = [];
      for (var i = 0; i < n2; i++) {
        for (var t = 0; t < 12; t++) {
          var w = 110 + Math.floor(r() * 90), x = 40 + Math.floor(r() * (W - 80 - w));
          if (used.some(function (u) { return x < u[1] + 90 && x + w > u[0] - 90; })) continue;
          used.push([x, x + w]); var Lg = { x: x, y: y + Math.floor(r() * 18) - 9, w: w, tuft: r() < 0.5 };
          if (moving && row < 3 && r() < 0.25 + 0.3 * d) { Lg.amp = 30 + r() * 70; Lg.sp = 0.4 + r() * 0.7; Lg.ph = r() * 6; }
          if (crumble && !Lg.amp && r() < 0.2 + 0.3 * d) Lg.crumble = true;
          led.push(Lg); break;
        }
      }
    });
    L.ledges = led;
    var fl = led.filter(function (q) { return !q.shore && !q.crumble; }); L.vents = [];
    for (var v = 0; v < Math.min(3, fl.length); v++) { var q = fl[Math.floor(r() * fl.length)]; if (L.vents.indexOf(q) < 0) L.vents.push(q); }
    if (!L.vents.length) L.vents.push(led[0]);
    // who flies in
    var ens = [];
    if (!L.bonus) {
      var base = Math.min(13, 3 + Math.floor(Math.min(k, 140) / 12)) + (loop ? 2 : 0), black = k >= 8 ? Math.min(0.7, 0.12 + d * 0.7) : 0, swift = k >= 30 ? Math.min(0.45, 0.05 + d * 0.45) : 0;
      if (L.boss) base = Math.max(2, Math.floor(base / 2));
      for (var e = 0; e < base; e++) { var x2 = r(); ens.push(x2 < swift ? 'swift' : x2 < swift + black ? 'black' : 'gray'); }
      if (L.boss) ens.push('king');
    }
    L.enemies = ens; L.speed = 1 + 0.6 * Math.min(1.4, d); L.aggr = Math.min(0.85, 0.15 + d * 0.8);
    L.blossoms = L.bonus ? 12 + Math.min(8, Math.floor(k / 30)) : 0; L.bonusTime = 26;
    L.title = L.bonus ? 'Lehua bonus' : L.boss ? 'King ʻIole' : L.mods[0] || (k < 4 ? 'Flap and bump from above' : 'ʻIole raiders');
    return L;
  }

  /* ---------- sound (short synth blips on the game's audio context) ---------- */
  function sfx(kind) {
    var A = opts.audio; if (!A || A.state !== 'running') return; try {
      var t = A.currentTime, o = A.createOscillator(), gn = A.createGain(); o.connect(gn); gn.connect(A.destination);
      var set = { flap: ['triangle', 520, 380, 0.05, 0.06], bonk: ['square', 660, 330, 0.12, 0.08], pick: ['sine', 880, 1320, 0.14, 0.09], lose: ['sawtooth', 240, 70, 0.4, 0.08], clear: ['sine', 523, 1046, 0.35, 0.1], bomb: ['sawtooth', 120, 60, 0.25, 0.05], king: ['square', 220, 440, 0.25, 0.08] }[kind] || ['sine', 440, 440, 0.1, 0.05];
      o.type = set[0]; o.frequency.setValueAtTime(set[1], t); o.frequency.exponentialRampToValueAtTime(set[2], t + set[3]);
      gn.gain.setValueAtTime(set[4], t); gn.gain.exponentialRampToValueAtTime(0.0001, t + set[3] + 0.05); o.start(t); o.stop(t + set[3] + 0.08);
    } catch (e) { }
  }

  /* ---------- the run ---------- */
  function newPlayer(i, kind) { return { i: i, kind: kind, x: i ? W - 160 : 160, y: 300, vx: 0, vy: 0, face: i ? -1 : 1, ground: null, lives: 5, score: 0, out: false, inv: 2.5, flapT: 0, holdT: 0, dead: 0, next: 20000, lost: 0 }; }
  function startRun(cfg) {
    S = { mode: cfg.mode, n: cfg.level, players: [], phase: 'intro', t: 0, enemies: [], queue: [], picks: [], bombs: [], fx: [], steam: [], L: null, shake: 0, bombT: 3, paused: false, clearT: 0 };
    var kinds = cfg.players === 2 ? ['rooster', 'mongoose'] : [cfg.solo || 'rooster'];
    kinds.forEach(function (k, i) { S.players.push(newPlayer(i, k)); });
    if (cfg.players === 1) { S.players[0].i = 0; S.players[0].x = 200; }
    P.plays = (P.plays | 0) + 1; changed(); loadLevel(S.n);
  }
  function loadLevel(n) {
    var L = S.L = levelDef(n); S.n = n; S.phase = 'intro'; S.t = 0; S.enemies = []; S.picks = []; S.bombs = []; S.fx = []; S.bombT = 3; S.lost = 0;
    S.queue = L.enemies.slice(); L.ledges.forEach(function (q) { q.x0 = q.x; q.gone = 0; q.stand = 0; });
    S.players.forEach(function (p, i) { if (p.out) return; var sp = spawnFor(i); p.x = sp.x; p.y = sp.y; p.vx = p.vy = 0; p.inv = 2.5; p.dead = 0; });
    if (L.bonus) { var r = rng(n * 31 + 7); for (var b = 0; b < L.blossoms; b++) { var q2 = L.ledges[Math.floor(r() * L.ledges.length)]; var air = r() < 0.45; S.picks.push({ x: air ? 60 + r() * (W - 120) : q2.x + 20 + r() * Math.max(10, q2.w - 40), y: air ? 90 + r() * 300 : q2.y - 10, vy: 0, t: 0, life: 999, air: air, ledge: air ? null : q2 }); } }
    bgCache = null; say('Level ' + n + ' · ' + L.title);
  }
  function spawnFor(i) { var L = S.L, q = L.ledges.filter(function (z) { return z.shore; })[i] || L.ledges[(i * 3 + 1) % L.ledges.length]; return { x: q.x + q.w / 2, y: q.y }; }
  function ledgeX(q, t) { return q.amp ? q.x0 + Math.sin(t * q.sp + q.ph) * q.amp : q.x0; }

  function body(o) { var big = o.type === 'king' ? 1.6 : 1; return { l: o.x - 13 * big, r: o.x + 13 * big, t: o.y - 30 * big, b: o.y }; }
  function overlap(a, b) { var A = body(a), B = body(b); return A.l < B.r && A.r > B.l && A.t < B.b && A.b > B.t; }
  function physics(o, dt, flap, dir, isPlayer) {
    var L = S.L, wasY = o.y, wasHead = o.y - 30;
    if (dir) { o.vx += dir * ACC * dt * (o.ground ? 1.1 : 0.8); o.face = dir; } else if (o.ground) o.vx *= Math.pow(0.82, dt * 60); else o.vx *= Math.pow(0.995, dt * 60);
    var vmax = isPlayer ? VXMAX : (o.sp || 150);
    o.vx = Math.max(-vmax, Math.min(vmax, o.vx));
    if (flap) { o.vy = Math.max(VUP, Math.min(o.vy, 60) * 0.3 + FLAP * (L.vog ? 0.82 : 1) * (isPlayer ? 1 : 0.85)); o.ground = null; o.flapT = 0.18; }
    o.vy = Math.min(VDN, o.vy + GRAV * dt); if (!o.ground && L.wind) o.vx += L.wind * dt;
    o.x += o.vx * dt; o.y += o.vy * dt;
    if (o.x < -20) o.x += W + 40; else if (o.x > W + 20) o.x -= W + 40;
    if (o.y - 30 < 24 && o.vy < 0) { o.y = 54; o.vy = -o.vy * 0.25; }
    o.ground = null;
    for (var i = 0; i < L.ledges.length; i++) {
      var q = L.ledges[i]; if (q.gone > 0) continue; var lx = ledgeX(q, S.t);
      if (o.x < lx - 6 || o.x > lx + q.w + 6) continue;
      if (o.vy >= 0 && wasY <= q.y + 2 && o.y >= q.y) { o.y = q.y; o.vy = 0; o.ground = q; if (q.amp) o.x += (ledgeX(q, S.t + dt) - lx); break; }
      if (o.vy < 0 && wasHead >= q.y + 14 && o.y - 30 <= q.y + 14) { o.y = q.y + 44; o.vy = 60; }
    }
    if (o.flapT > 0) o.flapT -= dt;
  }

  function hurtPlayer(p, why) {
    if (p.dead > 0 || p.inv > 0 || p.out) return; p.dead = 1.6; p.lives--; p.lost++; S.lost++; sfx('lose'); if (!reduce) S.shake = 0.3;
    for (var i = 0; i < 14; i++) S.fx.push({ x: p.x, y: Math.min(p.y, LAVA_Y), vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 260, t: 0.8, c: why === 'lava' ? '#ff7a1a' : p.kind === 'rooster' ? '#d23a2a' : '#8a6a44' });
    if (p.lives <= 0) { p.out = true; say(NAMES[p.kind] + ' is out'); }
  }
  function bonkEnemy(e, p) {
    var pts = { gray: 500, black: 750, swift: 1000, king: 1500 }[e.type] || 500; p.score += pts; sfx(e.type === 'king' ? 'king' : 'bonk');
    S.fx.push({ txt: '+' + pts, x: e.x, y: e.y - 40, vx: 0, vy: -40, t: 0.9, c: '#ffe08a' });
    S.picks.push({ x: e.x, y: e.y - 10, vy: -60, t: 0, life: 8, air: false });
    p.vy = -180;
    if (e.type === 'king' && --e.hp > 0) { e.vy = -260; e.inv = 1.0; e.sp *= 1.08; say('King ʻIole: ' + e.hp + ' to go'); return; }
    e.state = 'blown'; e.vy = -220; e.vx = (e.x < p.x ? -1 : 1) * 160;
    for (var i = 0; i < 8; i++) S.fx.push({ x: e.x, y: e.y - 36, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 120, t: 0.7, c: i % 2 ? '#6a8a2a' : '#c9a24a' });
  }
  function checkExtra(p) { if (p.score >= p.next) { p.next += 20000; p.lives = Math.min(9, p.lives + 1); say(NAMES[p.kind] + ': extra life'); sfx('pick'); } }

  function update(dt) {
    if (!S || S.paused) return; S.t += dt; var L = S.L;
    if (S.shake > 0) S.shake -= dt;
    if (S.phase === 'intro') { if (S.t > 1.6) { S.phase = 'play'; S.t = 1.6; } }
    // players
    S.players.forEach(function (p) {
      if (p.out) return; var inp = input(p.i);
      if (p.inv > 0) p.inv -= dt;
      if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0 && !p.out) { var sp = spawnFor(p.i); p.x = sp.x; p.y = sp.y - 2; p.vx = p.vy = 0; p.inv = 2.5; } return; }
      var flap = inp.flapEdge; if (inp.flap) { p.holdT += dt; if (p.holdT > 0.26) { flap = true; p.holdT = 0; } } else p.holdT = 0;
      if (flap) sfx('flap');
      physics(p, dt, flap, inp.dir, true);
      if (p.y > LAVA_Y + 6) { if (S.phase === 'clear' || S.phase === 'intro') { p.y = LAVA_Y; p.vy = -330; } else hurtPlayer(p, 'lava'); }   // between levels the lava just bounces you
      if (p.ground && p.ground.crumble) { p.ground.stand += dt; if (p.ground.stand > 1.2) { p.ground.gone = 6; p.ground.stand = 0; } }
    });
    L.ledges.forEach(function (q) { if (q.gone > 0) { q.gone -= dt; if (q.gone <= 0) q.gone = 0; } else if (q.crumble && !S.players.some(function (p) { return p.ground === q; })) q.stand = Math.max(0, q.stand - dt); });
    // player vs player
    if (S.players.length === 2) { var a = S.players[0], b = S.players[1];
      if (!a.out && !b.out && a.dead <= 0 && b.dead <= 0 && overlap(a, b)) {
        var hi = a.y < b.y - 8 ? a : b.y < a.y - 8 ? b : null;
        if (S.mode === 'rivals' && hi) { var lo = hi === a ? b : a; if (lo.inv <= 0) { hi.score += 500; hi.vy = -200; hurtPlayer(lo, 'bump'); checkExtra(hi); S.fx.push({ txt: '+500', x: lo.x, y: lo.y - 40, vx: 0, vy: -40, t: 0.9, c: '#ffe08a' }); } }
        else { var dx = a.x < b.x ? -1 : 1; a.vx = dx * 200; b.vx = -dx * 200; if (hi) { hi.vy = -160; } }
      } }
    // enemies
    if (S.phase === 'play' && S.queue.length && S.enemies.filter(function (e) { return e.state !== 'blown'; }).length < 4 + Math.floor(L.d * 3)) {
      S.spawnT = (S.spawnT || 0) - dt; if (S.spawnT <= 0) { S.spawnT = Math.max(0.6, 1.6 - L.d); spawnEnemy(S.queue.shift()); }
    }
    S.enemies.forEach(function (e) {
      if (e.inv > 0) e.inv -= dt;
      if (e.state === 'spawn') { e.t += dt; if (e.t > 1) e.state = 'fly'; return; }
      if (e.state === 'blown') { e.x += e.vx * dt; e.y += e.vy * dt; e.vy -= 60 * dt; e.rot = (e.rot || 0) + dt * 6; if (e.y < -80) e.gone = true; return; }
      e.think -= dt; if (e.think <= 0) { e.think = 0.5 + Math.random() * 0.9;
        var tgt = null, bd = 1e9; S.players.forEach(function (p) { if (p.out || p.dead > 0) return; var dd = Math.abs(p.x - e.x) + Math.abs(p.y - e.y); if (dd < bd) { bd = dd; tgt = p; } });
        if (tgt && Math.random() < L.aggr) { e.tgtY = tgt.y - 40 - Math.random() * 30; e.dir = tgt.x > e.x ? 1 : -1; } else { e.tgtY = 90 + Math.random() * 300; if (Math.random() < (e.type === 'swift' ? 0.6 : 0.25)) e.dir = -e.dir; } }
      var fl = e.y > e.tgtY + 6 && e.fcd <= 0; if (e.y > LAVA_Y - 70) fl = e.fcd <= 0; e.fcd -= dt; if (fl) e.fcd = e.type === 'swift' ? 0.18 : 0.28;
      physics(e, dt, fl, e.dir, false); if (e.y > LAVA_Y) { e.y = LAVA_Y; e.vy = -300; }
      S.players.forEach(function (p) {
        if (p.out || p.dead > 0 || e.state !== 'fly' || !overlap(p, e)) return;
        var big = e.type === 'king' ? 1.6 : 1;
        if (p.y < e.y - 10 * big && e.inv <= 0) { bonkEnemy(e, p); checkExtra(p); }
        else if (e.y < p.y - 10 && p.inv <= 0) { hurtPlayer(p, 'bump'); e.vy = -180; }
        else { var dx = p.x < e.x ? -1 : 1; p.vx = dx * 220; e.vx = -dx * 200; e.dir = -dx; sfx('flap'); }
      });
    });
    S.enemies = S.enemies.filter(function (e) { return !e.gone; });
    // lehua blossoms
    S.picks.forEach(function (k) {
      k.t += dt; if (k.life < 900) k.life -= dt;
      if (!k.air) { k.vy = Math.min(70, k.vy + 220 * dt); var ny = k.y + k.vy * dt, landed = false;
        L.ledges.forEach(function (q) { if (q.gone > 0) return; var lx = ledgeX(q, S.t); if (k.x > lx && k.x < lx + q.w && k.y <= q.y && ny >= q.y - 4) { ny = q.y - 4; k.vy = 0; landed = true; if (q.amp) k.x += ledgeX(q, S.t + dt) - lx; } });
        k.y = ny; if (k.y > LAVA_Y) k.life = 0; }
      S.players.forEach(function (p) { if (k.life <= 0 || p.out || p.dead > 0 || (!k.air && k.t < 0.45)) return; if (Math.abs(p.x - k.x) < 22 && Math.abs((p.y - 15) - k.y) < 26) { k.life = 0; p.score += 250; sfx('pick'); checkExtra(p); S.fx.push({ txt: '+250', x: k.x, y: k.y - 20, vx: 0, vy: -40, t: 0.8, c: '#ff9db0' }); } });
    });
    S.picks = S.picks.filter(function (k) { return k.life > 0; });
    // lava bombs
    if (L.bombs && S.phase === 'play') { S.bombT -= dt; if (S.bombT <= 0) { S.bombT = L.bombs * (0.6 + Math.random() * 0.8); S.bombs.push({ x: 60 + Math.random() * (W - 120), y: LAVA_Y + 10, vx: (Math.random() - 0.5) * 80, vy: -(380 + Math.random() * 160), t: 0 }); sfx('bomb'); } }
    S.bombs.forEach(function (bm) { bm.t += dt; bm.vy += 520 * dt; bm.x += bm.vx * dt; bm.y += bm.vy * dt; if (bm.t > 0.2 && bm.y > LAVA_Y + 20) bm.gone = true;
      S.players.forEach(function (p) { if (!p.out && p.dead <= 0 && Math.abs(p.x - bm.x) < 18 && Math.abs(p.y - 15 - bm.y) < 22) hurtPlayer(p, 'lava'); }); });
    S.bombs = S.bombs.filter(function (bm) { return !bm.gone; });
    // effects and steam
    S.fx.forEach(function (f) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; if (!f.txt) f.vy += 400 * dt; }); S.fx = S.fx.filter(function (f) { return f.t > 0; });
    if (Math.random() < dt * 3) S.steam.push({ x: 300 + Math.random() * 360, y: LAVA_Y, r: 14 + Math.random() * 16, t: 0 }); S.steam.forEach(function (s) { s.t += dt; s.y -= 26 * dt; s.r += 8 * dt; }); S.steam = S.steam.filter(function (s) { return s.t < 6; });
    // the level's end
    var alive = S.players.filter(function (p) { return !p.out; });
    if (!alive.length && S.phase !== 'over') { S.phase = 'over'; S.t = 0; gameOver(); return; }
    if (S.phase === 'play') {
      var done = L.bonus ? (!S.picks.length || S.t - 1.6 > L.bonusTime) : (!S.queue.length && !S.enemies.some(function (e) { return e.state !== 'blown'; }));
      if (done) levelClear();
    } else if (S.phase === 'clear' && S.t - S.clearT > 2.6) loadLevel(S.n + 1);
  }
  function spawnEnemy(type) {
    var L = S.L, v = L.vents[Math.floor(Math.random() * L.vents.length)], sp = { gray: 120, black: 150, swift: 190, king: 140 }[type] * L.speed;
    S.enemies.push({ type: type, x: ledgeX(v, S.t) + v.w / 2, y: v.y, vx: 0, vy: 0, face: 1, dir: Math.random() < 0.5 ? -1 : 1, state: 'spawn', t: 0, sp: sp, tgtY: 200, think: 0, fcd: 0, hp: type === 'king' ? 3 + Math.floor(L.d * 3) : 1, inv: 0 });
    for (var i = 0; i < 10; i++) S.steam.push({ x: ledgeX(v, S.t) + v.w / 2 + (Math.random() - 0.5) * 30, y: v.y, r: 8 + Math.random() * 8, t: 2.5 });
    if (type === 'king') say('King ʻIole flies in!');
  }
  function levelClear() {
    var L = S.L; S.phase = 'clear'; S.clearT = S.t; sfx('clear');
    var bonus = 1000 + L.k * 50 + (S.lost ? 0 : 2000) + (S.mode === 'coop' && S.players.length === 2 && S.players.every(function (p) { return !p.out; }) ? 500 : 0);
    S.players.forEach(function (p) { if (!p.out) { p.score += bonus; checkExtra(p); } }); S.clearBonus = bonus;
    var m = S.mode, n = S.n; P.best[m] = Math.max(P.best[m] | 0, n);
    if (n % 10 === 0) { var cp = n + 1; if (cp > (P.cps[m] | 0)) P.cps[m] = cp; var key = m + ':' + n; if (!P.paid[key] && opts.onReward) { P.paid[key] = 1; opts.onReward(10, 'Lele Moa: levels ' + (n - 9) + '–' + n + ' cleared'); } }
    var hi = Math.max.apply(null, S.players.map(function (p) { return p.score; })); P.hi[m] = Math.max(P.hi[m] | 0, hi);
    changed(); say('Level ' + n + ' clear! +' + bonus);
  }
  function gameOver() { var m = S.mode, hi = Math.max.apply(null, S.players.map(function (p) { return p.score; })); P.hi[m] = Math.max(P.hi[m] | 0, hi); changed(); sfx('lose'); showPanel('over'); }

  /* ---------- input ---------- */
  var KEYS1 = { KeyA: 'l', KeyD: 'r', KeyW: 'f', Space: 'f' }, KEYS2 = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'f', Enter: 'f', NumpadEnter: 'f' };
  var edge = [false, false];
  function input(i) {
    var solo = S && S.players.length === 1, K = i ? KEYS2 : KEYS1, st = { l: false, r: false, f: false };
    function scan(map) { Object.keys(map).forEach(function (c) { if (keys[c]) st[map[c]] = true; }); }
    scan(K); if (solo) scan(KEYS2);
    ['l', 'r', 'f'].forEach(function (a) { if (tdown[i + a]) st[a] = true; });
    var pads = navigator.getGamepads ? navigator.getGamepads() : [], pd = pads && pads[i], pf = false;
    if (pd) { var ax = pd.axes[0] || 0; if (ax < -0.4 || (pd.buttons[14] && pd.buttons[14].pressed)) st.l = true; if (ax > 0.4 || (pd.buttons[15] && pd.buttons[15].pressed)) st.r = true;
      pf = !!((pd.buttons[0] && pd.buttons[0].pressed) || (pd.buttons[1] && pd.buttons[1].pressed) || (pd.buttons[12] && pd.buttons[12].pressed)); if (pf) st.f = true;
      if (pd.buttons[9] && pd.buttons[9].pressed && !padWas[i].start) togglePause(); padWas[i].start = !!(pd.buttons[9] && pd.buttons[9].pressed); }
    var fe = st.f && !edge[i]; edge[i] = st.f;
    return { dir: st.l && !st.r ? -1 : st.r && !st.l ? 1 : 0, flap: st.f, flapEdge: fe };
  }
  function onKey(e) {
    if (!isOpen()) return; var gameKey = KEYS1[e.code] || KEYS2[e.code];
    if (e.type === 'keydown') {
      if (e.code === 'Escape' || e.code === 'KeyP') { if (S && S.phase !== 'over' && panel !== 'menu') togglePause(); else if (panel === 'menu' && e.code === 'Escape') close(); e.preventDefault(); e.stopPropagation(); return; }
      if (gameKey && playing()) { keys[e.code] = true; e.preventDefault(); }
    } else { keys[e.code] = false; }
    e.stopPropagation();
  }

  /* ---------- drawing ---------- */
  var bgCache = null;
  function bg() {
    if (bgCache) return bgCache; var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), L = S.L;
    var gr = x.createLinearGradient(0, 0, 0, H); if (L.dark) { gr.addColorStop(0, '#05060e'); gr.addColorStop(0.7, '#14101c'); gr.addColorStop(1, '#3a1208'); } else { gr.addColorStop(0, '#1b1b44'); gr.addColorStop(0.55, '#5a2f5a'); gr.addColorStop(1, '#b0482a'); }
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    var r = rng(99); x.fillStyle = '#ffffff'; for (var i = 0; i < 90; i++) { x.globalAlpha = 0.3 + r() * 0.6; x.fillRect(r() * W, r() * 260, r() < 0.15 ? 2 : 1, r() < 0.15 ? 2 : 1); } x.globalAlpha = 1;
    x.fillStyle = L.dark ? '#0c0a10' : '#241a26'; x.beginPath(); x.moveTo(0, 300); for (var px = 0; px <= W; px += 40) x.lineTo(px, 300 + Math.sin(px * 0.013) * 30 + Math.cos(px * 0.031) * 18 + (px < 200 || px > 760 ? -60 : 40)); x.lineTo(W, H); x.lineTo(0, H); x.fill();   // the caldera walls
    x.fillStyle = L.dark ? '#08070b' : '#1a1320'; x.beginPath(); x.moveTo(0, 380); for (var p2 = 0; p2 <= W; p2 += 30) x.lineTo(p2, 380 + Math.sin(p2 * 0.02 + 1) * 20 + (p2 < 160 || p2 > 800 ? -40 : 30)); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    bgCache = c; return c;
  }
  function drawLedge(q, lx) {
    var L = S.L, a = q.gone > 0 ? 0.2 : 1, sh = q.crumble && q.stand > 0 ? (Math.random() - 0.5) * 2 : 0; g.globalAlpha = a;
    g.fillStyle = '#2c2420'; g.beginPath(); g.moveTo(lx + sh, q.y); g.lineTo(lx + q.w + sh, q.y); g.lineTo(lx + q.w - 18 + sh, q.y + 16); g.lineTo(lx + q.w * 0.6, q.y + 26); g.lineTo(lx + q.w * 0.3, q.y + 22); g.lineTo(lx + 14 + sh, q.y + 14); g.closePath(); g.fill();
    g.fillStyle = q.crumble ? '#7a5a3a' : '#5b4a3e'; g.fillRect(lx + sh, q.y - 4, q.w, 6);
    g.strokeStyle = L.dark ? 'rgba(255,120,40,.85)' : 'rgba(255,110,30,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(lx + q.w * 0.25, q.y + 4); g.lineTo(lx + q.w * 0.32, q.y + 14); g.lineTo(lx + q.w * 0.45, q.y + 10); g.stroke();
    if (q.tuft && !q.shore) { g.fillStyle = '#2f6b2a'; g.beginPath(); g.arc(lx + q.w - 22, q.y - 9, 9, 0, 7); g.fill(); g.fillStyle = '#e0303a'; [[-5, -14], [3, -16], [8, -10]].forEach(function (o) { g.beginPath(); g.arc(lx + q.w - 22 + o[0], q.y + o[1], 3, 0, 7); g.fill(); }); }
    if (S.L.vents.indexOf(q) >= 0) { g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(lx + q.w / 2, q.y - 2, 12, 3, 0, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  function drawRooster(p, t) {
    var x = p.x, y = p.y, f = p.face, up = p.flapT > 0 || (!p.ground && Math.sin(t * 22) > 0);
    g.save(); g.translate(x, y); g.scale(f, 1);
    g.strokeStyle = '#e8a020'; g.lineWidth = 3; g.beginPath(); g.moveTo(-3, -8); g.lineTo(-4, 0); g.moveTo(4, -8); g.lineTo(5, 0); g.stroke();   // legs
    [['#2f8a3a', -0.9], ['#e8c02a', -0.5], ['#c8262a', -0.1]].forEach(function (c) { g.strokeStyle = c[0]; g.lineWidth = 4; g.beginPath(); g.arc(-12, -20, 11, Math.PI * 0.9 + c[1], Math.PI * 1.55 + c[1]); g.stroke(); });   // tail
    g.fillStyle = '#c8462a'; g.beginPath(); g.ellipse(0, -16, 12, 10, 0, 0, 7); g.fill();   // body
    g.fillStyle = '#e8c02a'; g.beginPath(); g.ellipse(-1, up ? -24 : -14, 9, up ? 5 : 6, up ? -0.6 : 0.3, 0, 7); g.fill();   // wing
    g.fillStyle = '#d8562a'; g.beginPath(); g.arc(9, -28, 6.5, 0, 7); g.fill();   // head
    g.fillStyle = '#e0202a'; [[6, -35], [9, -36], [12, -35]].forEach(function (o) { g.beginPath(); g.arc(o[0], o[1], 2.6, 0, 7); g.fill(); });   // comb
    g.fillStyle = '#e8c02a'; g.beginPath(); g.moveTo(15, -29); g.lineTo(21, -27); g.lineTo(15, -25); g.fill();   // beak
    g.fillStyle = '#e0202a'; g.beginPath(); g.ellipse(14, -22, 2, 3, 0, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(10, -30, 2, 2);
    g.restore();
  }
  function drawMongoose(p, t) {
    var x = p.x, y = p.y, f = p.face, up = p.flapT > 0 || (!p.ground && Math.sin(t * 20) > 0);
    g.save(); g.translate(x, y); g.scale(f, 1);
    g.fillStyle = '#3f8a3a'; g.beginPath(); g.ellipse(-2, up ? -34 : -26, 16, 5, up ? -0.5 : 0.25, 0, 7); g.fill(); g.strokeStyle = '#a8d870'; g.lineWidth = 1; g.beginPath(); g.moveTo(-16, up ? -27 : -29); g.lineTo(12, up ? -41 : -23); g.stroke();   // ti-leaf wings
    g.strokeStyle = '#7a5a38'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-10, -10); g.quadraticCurveTo(-24, -8, -26, -22); g.stroke(); g.lineCap = 'butt';   // tail
    g.fillStyle = '#8a6a44'; g.beginPath(); g.ellipse(0, -12, 13, 8, 0, 0, 7); g.fill(); g.fillStyle = '#b08a5a'; g.beginPath(); g.ellipse(1, -9, 9, 4, 0, 0, 7); g.fill();   // body
    g.fillStyle = '#6b5034'; g.fillRect(-8, -6, 3, 6); g.fillRect(6, -6, 3, 6);   // feet
    g.fillStyle = '#8a6a44'; g.beginPath(); g.ellipse(12, -19, 7, 6, 0.2, 0, 7); g.fill(); g.beginPath(); g.moveTo(16, -22); g.lineTo(24, -18); g.lineTo(16, -15); g.fill();   // head and snout
    g.fillStyle = '#6b5034'; g.beginPath(); g.arc(9, -25, 2.5, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(14, -21, 2, 2); g.fillRect(23, -19, 2, 2);
    g.restore();
  }
  function drawRat(e, t) {
    var big = e.type === 'king' ? 1.6 : 1, body = { gray: '#8a8a90', black: '#3a3a40', swift: '#6a6a8a', king: '#5a4a5a' }[e.type], kite = { gray: '#c9a24a', black: '#8a4a2a', swift: '#4a8ac9', king: '#d4af37' }[e.type];
    g.save(); g.translate(e.x, e.y); if (e.rot) g.rotate(Math.sin(e.rot) * 0.6); g.scale((e.dir || 1) * big, big);
    if (e.state === 'spawn') g.globalAlpha = Math.min(1, e.t);
    if (e.inv > 0 && Math.floor(e.inv * 12) % 2) g.globalAlpha = 0.4;
    if (e.state !== 'blown') { g.strokeStyle = 'rgba(240,230,200,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -18); g.lineTo(-4, -40); g.stroke();
      g.fillStyle = kite; g.beginPath(); g.moveTo(-4, -62); g.lineTo(10, -48); g.lineTo(-4, -36); g.lineTo(-18, -48); g.closePath(); g.fill(); g.strokeStyle = '#3a5a2a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-4, -62); g.lineTo(-4, -36); g.moveTo(-18, -48); g.lineTo(10, -48); g.stroke(); }
    else { g.fillStyle = kite; g.globalAlpha = 0.6; g.fillRect(-16, -46, 10, 6); g.fillRect(2, -52, 8, 5); g.globalAlpha = 1; }
    g.strokeStyle = '#c8a0a0'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, -8); g.quadraticCurveTo(-22, -2, -24, -14); g.stroke();   // tail
    g.fillStyle = body; g.beginPath(); g.ellipse(0, -11, 11, 8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(9, -16, 6, 5, 0.3, 0, 7); g.fill();
    g.fillStyle = '#d8a0a8'; g.beginPath(); g.arc(7, -21, 3, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(11, -18, 2, 2); g.fillStyle = '#e8a0a8'; g.fillRect(14, -15, 2, 2);
    if (e.type === 'king') { g.fillStyle = '#d4af37'; g.beginPath(); g.moveTo(3, -24); g.lineTo(5, -30); g.lineTo(8, -26); g.lineTo(11, -31); g.lineTo(12, -24); g.fill(); }
    g.restore(); g.globalAlpha = 1;
  }
  function draw() {
    if (!S) return; var L = S.L, t = S.t;
    g.save(); if (S.shake > 0) g.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6);
    g.drawImage(bg(), 0, 0);
    S.steam.forEach(function (s) { g.fillStyle = 'rgba(230,225,235,' + (0.12 * (1 - s.t / 6)).toFixed(3) + ')'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); });
    var gl = g.createLinearGradient(0, LAVA_Y - 120, 0, LAVA_Y); gl.addColorStop(0, 'rgba(255,90,20,0)'); gl.addColorStop(1, 'rgba(255,110,30,' + (L.dark ? 0.45 : 0.3) + ')'); g.fillStyle = gl; g.fillRect(0, LAVA_Y - 120, W, 120);
    L.ledges.forEach(function (q) { drawLedge(q, ledgeX(q, t)); });
    S.picks.forEach(function (k) { if (k.life < 2 && Math.floor(k.life * 8) % 2) return; var bob = k.air ? Math.sin(t * 3 + k.x) * 4 : 0; g.fillStyle = '#2f6b2a'; g.beginPath(); g.ellipse(k.x + 5, k.y + 3 + bob, 5, 2.5, 0.4, 0, 7); g.fill(); g.fillStyle = '#e8303a'; for (var j = 0; j < 7; j++) { g.beginPath(); g.arc(k.x + Math.cos(j) * 5, k.y - 4 + Math.sin(j) * 5 + bob, 2.6, 0, 7); g.fill(); } });
    S.enemies.forEach(function (e) { drawRat(e, t); if (e.state === 'spawn') { g.strokeStyle = 'rgba(255,255,255,' + (1 - e.t) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(e.x, e.y - 15, 24 * e.t + 6, 0, 7); g.stroke(); } });
    S.players.forEach(function (p) { if (p.out || p.dead > 0) return; if (p.inv > 0 && Math.floor(p.inv * 10) % 2) g.globalAlpha = 0.45; (p.kind === 'rooster' ? drawRooster : drawMongoose)(p, t); g.globalAlpha = 1;
      if (S.players.length === 2) { g.fillStyle = p.i ? '#7fd8ff' : '#ffd34d'; g.font = 'bold 12px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('P' + (p.i + 1), p.x, p.y - 44); } });
    S.bombs.forEach(function (bm) { g.fillStyle = '#ff6a10'; g.beginPath(); g.arc(bm.x, bm.y, 8, 0, 7); g.fill(); g.fillStyle = 'rgba(255,200,80,.6)'; g.beginPath(); g.arc(bm.x - bm.vx * 0.03, bm.y - bm.vy * 0.03, 5, 0, 7); g.fill(); });
    // the lava lake
    g.fillStyle = '#c8320a'; g.beginPath(); g.moveTo(0, H); for (var x = 0; x <= W; x += 16) g.lineTo(x, LAVA_Y + 6 + Math.sin(x * 0.03 + t * 2) * 4 + Math.sin(x * 0.011 - t) * 3); g.lineTo(W, H); g.fill();
    g.fillStyle = '#ff8a1a'; for (var x2 = 0; x2 < W; x2 += 48) { var y2 = LAVA_Y + 14 + Math.sin(x2 * 0.05 + t * 1.6) * 3; g.fillRect(x2 + Math.sin(t + x2) * 6, y2, 18, 3); }
    S.fx.forEach(function (f) { g.globalAlpha = Math.min(1, f.t * 2); if (f.txt) { g.fillStyle = f.c; g.font = 'bold 16px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(f.txt, f.x, f.y); } else { g.fillStyle = f.c; g.fillRect(f.x - 2, f.y - 2, 4, 4); } g.globalAlpha = 1; });
    if (L.vog) { g.fillStyle = 'rgba(200,190,170,.18)'; g.fillRect(0, 0, W, H); }
    if (L.dark) { var lights = S.players.filter(function (p) { return !p.out && p.dead <= 0; }); g.save(); g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.rect(0, 0, W, H); lights.forEach(function (p) { g.moveTo(p.x + 110, p.y - 15); g.arc(p.x, p.y - 15, 110, 0, 7, true); }); g.fill('evenodd'); g.restore(); }
    g.restore();
    // the HUD
    g.font = 'bold 18px system-ui,sans-serif'; g.textBaseline = 'top';
    S.players.forEach(function (p, i) { var right = S.players.length === 2 && i === 1, x = right ? W - 16 : 16; g.textAlign = right ? 'right' : 'left'; g.fillStyle = p.kind === 'rooster' ? '#ffd34d' : '#7fd8ff';
      g.fillText((S.players.length === 2 ? 'P' + (i + 1) + ' ' : '') + NAMES[p.kind] + '  ' + p.score, x, 12); g.font = '15px system-ui,sans-serif'; g.fillText(p.out ? 'out' : '♥'.repeat(Math.max(0, p.lives)), x, 34); g.font = 'bold 18px system-ui,sans-serif'; });
    g.textAlign = 'center'; g.fillStyle = '#f6efdc'; g.font = 'bold 16px system-ui,sans-serif'; g.fillText('Level ' + S.n + (S.L.bonus ? ' · Lehua bonus ' + Math.max(0, Math.ceil(S.L.bonusTime - (S.t - 1.6))) + ' s' : '') + ' · ' + (S.mode === 'coop' ? 'Together' : 'Rivals'), W / 2, 12);
    if (S.phase === 'intro' || S.phase === 'clear') { var tx = S.phase === 'intro' ? 'Level ' + S.n : 'Level ' + S.n + ' clear!', sub = S.phase === 'intro' ? S.L.title + (S.L.mods.length > 1 ? ' · ' + S.L.mods.slice(1).join(' · ') : '') : '+' + S.clearBonus + (S.lost ? '' : ' · no lives lost!');
      g.fillStyle = 'rgba(10,16,30,.6)'; g.fillRect(W / 2 - 260, 200, 520, 96); g.fillStyle = '#ffd34d'; g.font = 'bold 40px Georgia,serif'; g.textBaseline = 'middle'; g.fillText(tx, W / 2, 236); g.fillStyle = '#f6efdc'; g.font = '18px system-ui,sans-serif'; g.fillText(sub, W / 2, 274); }
    g.textBaseline = 'alphabetic';
  }

  /* ---------- the DOM: overlay, menu, pause, touch buttons ---------- */
  var panel = null;
  function css() {
    if (document.getElementById('lm-css')) return; var st = document.createElement('style'); st.id = 'lm-css';
    st.textContent = '#lelemoa{position:fixed;inset:0;z-index:60;background:#0b0f1a;display:none;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;font-family:system-ui,sans-serif}' +
      '#lelemoa canvas{display:block;image-rendering:auto;box-shadow:0 0 0 2px #d4af37}' +
      '#lelemoa .lm-panel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(640px,92vw);max-height:90vh;overflow:auto;background:rgba(20,35,58,.96);border:2px solid #d4af37;border-radius:14px;padding:16px 20px;color:#f6efdc}' +
      '#lelemoa h2{font-family:Georgia,serif;color:#f2c14e;margin:0 0 4px;font-size:28px}#lelemoa .lm-sub{margin:0 0 10px;color:#d9cfb8}#lelemoa fieldset{border:1px solid rgba(212,175,55,.5);border-radius:10px;margin:8px 0;padding:6px 10px}#lelemoa legend{color:#f2c14e;font-weight:700}' +
      '#lelemoa .lm-row{display:flex;flex-wrap:wrap;gap:8px}#lelemoa button{min-height:48px;min-width:48px;padding:0 16px;font-size:17px;font-weight:700;border-radius:10px;border:2px solid #d4af37;background:#14233a;color:#f6efdc;cursor:pointer;font-family:inherit}' +
      '#lelemoa button[aria-pressed=true]{background:#d4af37;color:#14233a}#lelemoa button.go{background:#2f6b3a}#lelemoa button:focus-visible{outline:3px solid #fff;outline-offset:2px}#lelemoa .lm-how{font-size:14px;color:#d9cfb8;line-height:1.45}' +
      '#lelemoa .lm-pause{position:absolute;top:8px;left:50%;transform:translateX(-50%) translateY(28px);opacity:.85}' +
      '#lelemoa .lm-pad{position:absolute;bottom:10px;display:flex;gap:10px;align-items:flex-end}#lelemoa .lm-pad.p1{left:10px}#lelemoa .lm-pad.p2{right:10px}' +
      '#lelemoa .lm-pad button{width:78px;height:78px;border-radius:50%;font-size:26px;background:rgba(20,35,58,.55);touch-action:none}#lelemoa .lm-pad button.flap{width:96px;height:96px;font-size:17px;background:rgba(47,107,58,.7)}#lelemoa .lm-pad.p2 button{border-color:#7fd8ff}#lelemoa .lm-pad button.on{background:#d4af37;color:#14233a}' +
      '#lelemoa .lm-sr{position:absolute;left:-9999px}';
    document.head.appendChild(st);
  }
  function el(tag, attrs, text) { var e = document.createElement(tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text != null) e.textContent = text; return e; }
  function build() {
    css(); root = el('div', { id: 'lelemoa', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Lele Moa: Rooster vs Mongoose' }); document.body.appendChild(root);
    cv = el('canvas', { width: W, height: H, 'aria-hidden': 'true' }); root.appendChild(cv); g = cv.getContext('2d');
    ann = el('p', { class: 'lm-sr', 'aria-live': 'polite' }); root.appendChild(ann);
    var pb = el('button', { class: 'lm-pause', type: 'button', 'aria-label': 'Pause' }, 'Ⅱ Pause'); pb.addEventListener('click', togglePause); root.appendChild(pb); ui.pause = pb;
    [0, 1].forEach(function (i) {
      var pad = el('div', { class: 'lm-pad p' + (i + 1), role: 'group', 'aria-label': 'Player ' + (i + 1) + ' controls' });
      (i ? [['f', 'Flap', 'flap'], ['l', '◀', 'left'], ['r', '▶', 'right']] : [['l', '◀', 'left'], ['r', '▶', 'right'], ['f', 'Flap', 'flap']]).forEach(function (b) {   // player 2: Flap inside, then ◀ ▶
        var bt = el('button', { type: 'button', class: b[0] === 'f' ? 'flap' : '', 'aria-label': 'Player ' + (i + 1) + ' ' + b[2] }, b[1]); pad.appendChild(bt);
        var dn = function (e) { e.preventDefault(); tdown[i + b[0]] = (tdown[i + b[0]] || 0) + 1; bt.classList.add('on'); try { bt.setPointerCapture(e.pointerId); } catch (x) { } }, up = function (e) { tdown[i + b[0]] = 0; bt.classList.remove('on'); };
        bt.addEventListener('pointerdown', dn); bt.addEventListener('pointerup', up); bt.addEventListener('pointercancel', up); bt.addEventListener('lostpointercapture', up);
      });
      root.appendChild(pad); ui['pad' + i] = pad;
    });
    ui.panel = el('div', { class: 'lm-panel' }); root.appendChild(ui.panel);
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true); window.addEventListener('resize', fit);
  }
  function fit() { if (!root) return; var vw = window.innerWidth, vh = window.innerHeight; scale = Math.min(vw / W, vh / H); cv.style.width = Math.floor(W * scale) + 'px'; cv.style.height = Math.floor(H * scale) + 'px'; var dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.floor(W * dpr)) { cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr); } g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); }
  var menu = { players: 2, mode: 'coop', solo: 'rooster', level: 1 };
  function choice(legend, opts2, key) {
    var fs = el('fieldset'); fs.appendChild(el('legend', {}, legend)); var row = el('div', { class: 'lm-row' }); fs.appendChild(row);
    opts2.forEach(function (o) { var b = el('button', { type: 'button', 'aria-pressed': String(menu[key] === o[0]), 'data-lm': key + ':' + o[0] }, o[1]); b.addEventListener('click', function () { menu[key] = o[0]; if (key === 'mode') menu.level = 1; showPanel('menu', '[data-lm="' + key + ':' + o[0] + '"]'); }); row.appendChild(b); });
    return fs;
  }
  function showPanel(kind, focusSel) {
    panel = kind; var p = ui.panel; p.innerHTML = ''; p.style.display = kind ? 'block' : 'none'; ui.pause.style.display = kind ? 'none' : ''; showPads(!kind);
    if (!kind) return;
    if (kind === 'menu') {
      p.appendChild(el('h2', {}, 'Lele Moa · Rooster vs Mongoose')); p.appendChild(el('p', { class: 'lm-sub' }, 'Flap over the Kīlauea lava lake. Bump from above to win. ' + LEVELS + ' levels, and it keeps going.'));
      p.appendChild(choice('Players', [[1, '1 player'], [2, '2 players']], 'players'));
      if (menu.players === 1) p.appendChild(choice('Play as', [['rooster', 'Rooster'], ['mongoose', 'Mongoose']], 'solo'));
      else p.appendChild(choice('Mode', [['coop', 'Together (team up)'], ['rivals', 'Rivals (bump each other)']], 'mode'));
      var m = menu.players === 1 ? 'coop' : menu.mode, cp = Math.max(1, P.cps[m] | 0), fs = el('fieldset'); fs.appendChild(el('legend', {}, 'Start at level (a checkpoint every 10)')); var row = el('div', { class: 'lm-row' }); fs.appendChild(row);
      var starts = []; for (var s = 1; s <= cp; s += 10) starts.push(s); if (starts.length > 8) starts = starts.slice(0, 2).concat(starts.slice(-6));
      starts.forEach(function (s2) { var b = el('button', { type: 'button', 'aria-pressed': String(menu.level === s2), 'data-lm': 'level:' + s2 }, String(s2)); b.addEventListener('click', function () { menu.level = s2; showPanel('menu', '[data-lm="level:' + s2 + '"]'); }); row.appendChild(b); });
      p.appendChild(fs);
      p.appendChild(el('p', { class: 'lm-how' }, 'Best: level ' + (P.best[m] | 0) + ' · high score ' + (P.hi[m] | 0) + '. Player 1 (Rooster): A / D and W or Space, or the left buttons. Player 2 (Mongoose): ← / → and ↑ or Enter, or the right buttons. A gamepad each works too. Hold Flap to keep flapping. Bump ʻiole raiders from above; grab the lehua they drop; stay out of the lava. Every 10 levels: a checkpoint and +10 KC the first time.'));
      var row2 = el('div', { class: 'lm-row' }); var go = el('button', { type: 'button', class: 'go', 'data-lm': 'start' }, 'Start'); go.addEventListener('click', function () { if (menu.players === 1) menu.mode = 'coop'; startRun({ mode: menu.players === 1 ? 'coop' : menu.mode, players: menu.players, solo: menu.solo, level: menu.level }); showPanel(null); last = performance.now(); });
      var cl = el('button', { type: 'button', 'data-lm': 'close' }, 'Close'); cl.addEventListener('click', close); row2.appendChild(go); row2.appendChild(cl); p.appendChild(row2);
    } else if (kind === 'pause') {
      p.appendChild(el('h2', {}, 'Paused')); p.appendChild(el('p', { class: 'lm-sub' }, 'Level ' + S.n + ' · ' + S.players.map(function (q) { return NAMES[q.kind] + ' ' + q.score; }).join(' · ')));
      var r3 = el('div', { class: 'lm-row' }); [['Resume', function () { togglePause(); }, 'resume'], ['Restart level', function () { S.paused = false; S.players.forEach(function (q) { if (q.out) { q.out = false; q.lives = 3; } }); loadLevel(S.n); showPanel(null); }, 'restart'], ['Menu', function () { S = null; showPanel('menu'); }, 'menu'], ['Close', close, 'close']].forEach(function (b) { var bt = el('button', { type: 'button', 'data-lm': b[2], class: b[2] === 'resume' ? 'go' : '' }, b[0]); bt.addEventListener('click', b[1]); r3.appendChild(bt); }); p.appendChild(r3);
    } else if (kind === 'over') {
      p.appendChild(el('h2', {}, 'Game over · level ' + S.n)); p.appendChild(el('p', { class: 'lm-sub' }, S.players.map(function (q) { return NAMES[q.kind] + ': ' + q.score; }).join(' · ') + ' · checkpoint: level ' + Math.max(1, P.cps[S.mode] | 0)));
      var r4 = el('div', { class: 'lm-row' }); [['Play from level ' + Math.max(1, P.cps[S.mode] | 0), function () { var c = { mode: S.mode, players: S.players.length, solo: S.players[0].kind, level: Math.max(1, P.cps[S.mode] | 0) }; startRun(c); showPanel(null); }, 'again'], ['Menu', function () { S = null; showPanel('menu'); }, 'menu'], ['Close', close, 'close']].forEach(function (b) { var bt = el('button', { type: 'button', 'data-lm': b[2], class: b[2] === 'again' ? 'go' : '' }, b[0]); bt.addEventListener('click', b[1]); r4.appendChild(bt); }); p.appendChild(r4);
    }
    setTimeout(function () { var f = p.querySelector(focusSel || 'button.go') || p.querySelector('button'); if (f) f.focus(); }, 20);
  }
  function showPads(on) { var touch = opts.touch || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches); [0, 1].forEach(function (i) { ui['pad' + i].style.display = on && touch && S && S.players[i] ? 'flex' : 'none'; }); }
  function togglePause() { if (!S || S.phase === 'over') return; S.paused = !S.paused; keys = {}; tdown = {}; showPanel(S.paused ? 'pause' : null); last = performance.now(); }
  function say(t) { if (ann) ann.textContent = t; }
  function changed() { if (opts.onChange) try { opts.onChange(); } catch (e) { } }

  function loop(now) { raf = requestAnimationFrame(loop); var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (S && !panel) { var n = dt > 0.034 ? 2 : 1; for (var i = 0; i < n; i++) update(dt / n); } if (S) draw(); else drawIdle(now / 1000); }
  function drawIdle(t) { g.fillStyle = '#14101c'; g.fillRect(0, 0, W, H); g.fillStyle = '#c8320a'; g.fillRect(0, LAVA_Y, W, H - LAVA_Y); drawRooster({ x: 360, y: 300 + Math.sin(t * 3) * 20, face: 1, flapT: Math.sin(t * 9) > 0 ? 0.1 : 0 }, t); drawMongoose({ x: 600, y: 300 + Math.cos(t * 3) * 20, face: -1, flapT: Math.cos(t * 9) > 0 ? 0.1 : 0 }, t); }

  function open(o) {
    opts = o || {}; P = opts.progress || {}; P.cps = P.cps || { coop: 1, rivals: 1 }; P.best = P.best || { coop: 0, rivals: 0 }; P.hi = P.hi || { coop: 0, rivals: 0 }; P.paid = P.paid || {};
    if (!root) build(); root.style.display = 'flex'; keys = {}; tdown = {}; S = null; fit(); showPanel('menu'); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function close() { if (!root) return; cancelAnimationFrame(raf); raf = 0; root.style.display = 'none'; S = null; panel = null; keys = {}; tdown = {}; if (opts.onClose) try { opts.onClose(); } catch (e) { } }
  function isOpen() { return !!root && root.style.display === 'flex'; }
  function playing() { return isOpen() && !!S && !panel; }
  window.LeleMoa = { open: open, close: close, isOpen: isOpen, isPlaying: playing, levelDef: levelDef, LEVELS: LEVELS,
    _debug: { state: function () { return S; }, step: function (dt, n) { for (var i = 0; i < (n || 1); i++) update(dt); }, press: function (i, a, on) { tdown[i + a] = on ? 1 : 0; }, start: function (c) { startRun(c); showPanel(null); }, panel: function () { return panel; }, clearNow: function () { if (S) { S.queue = []; S.enemies.forEach(function (e) { e.state = 'blown'; }); S.picks = []; } } } };
})();
