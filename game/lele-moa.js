/* Lele Moa · Rooster vs Mongoose: a two-player flapping arena game at Kīlauea (v4.2; self-contained module, Canvas 2D, no
 * libraries). Our own game in the flap-and-bump arena genre: the art, names, enemies and hazards are original to Explore the ʻĀina.
 *
 *   LeleMoa.open({ progress, onChange, onReward: function (kc, why) {}, onClose, audio: AudioContext|null, touch: bool })
 *   LeleMoa.isOpen(), LeleMoa.isPlaying(), LeleMoa.close()
 *   progress = { cps: { coop: 1, rivals: 1 }, best: { coop: 0, rivals: 0 }, hi: { coop: 0, rivals: 0 }, paid: {}, plays: 0, eggs: 0 }
 *     (the module updates this object and calls onChange so the game can save it)
 *
 * How it plays: you fly over the Kīlauea lava lake. Tap Flap to rise; steer left and right; the screen wraps at the sides.
 * Mongoose raiders glide in on palm-frond kites from steam vents on the ledges, each with a stolen egg. Bump one from ABOVE and
 * the trade wind blows it away and it drops the egg: catch the egg before it reaches the lava. Empty-handed raiders go after
 * eggs left lying on the ledges. Together: Rooster and Hen (or any skins) against the raiders. Rivals: the same, but player 2
 * can be the Mongoose, and bumping the other player from above costs them a life.
 * The lava moves: surges rise and fall (a rumble warns you), on "lava rising" levels it climbs and swallows the low ledges, and
 * a rain cloud drifts over the crater: fly into it and the rain cools the lava back down. Lava fountains erupt in the background
 * on lava-bomb levels. 300 levels, generated from the level number (then it keeps going, harder): every 5th is an egg hunt, every
 * 10th brings the Big Manakuke. A checkpoint every 10 levels.
 * Skins: Rooster, Dreadlock Rooster, Hen, Iziah riding a dragon (and Mongoose for player 2 in Rivals).
 * Controls: Player 1 A / D and W (or Space); Player 2 ← / → and ↑ (or Enter); a gamepad each (stick or d-pad, A to flap); on a
 * tablet, two button sets, one in each bottom corner. Esc or P pauses.
 */
(function () {
  'use strict';
  var W = 960, H = 540, LAVA_BASE = 492, GRAV = 900, FLAP = -285, VUP = -340, VDN = 420, ACC = 760, VXMAX = 235, LEVELS = 300;
  var root = null, cv = null, g = null, ui = {}, opts = {}, P = null, S = null, raf = 0, last = 0, keys = {}, padWas = [{}, {}], tdown = {}, scale = 1, ann = null;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var SKINS = { rooster: 'Rooster', dread: 'Dreadlock Rooster', hen: 'Hen', iziah: 'Iziah & the dragon', mongoose: 'Mongoose' };
  var ENEMY = { brown: { pts: 500, sp: 120, col: '#8a6a44', kite: '#c9a24a' }, dark: { pts: 750, sp: 150, col: '#4a3a28', kite: '#8a4a2a' }, swift: { pts: 1000, sp: 190, col: '#b08a3a', kite: '#4a8ac9' }, big: { pts: 1500, sp: 140, col: '#6b4a2a', kite: '#d4af37' } };

  /* ---------- levels: generated from the number ---------- */
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function levelDef(n) {
    var loop = Math.floor((n - 1) / LEVELS), k = ((n - 1) % LEVELS) + 1, d = Math.min(1, (k - 1) / (LEVELS - 1)) + loop * 0.25, r = rng(n * 7919 + 17);
    var L = { n: n, k: k, d: d, boss: k % 10 === 0, bonus: k % 10 !== 0 && k % 5 === 0, mods: [] };
    L.wind = k >= 12 && k % 7 === 3 ? (r() < 0.5 ? -1 : 1) * (55 + 40 * d) : 0; if (L.wind) L.mods.push('Wind from the ' + (L.wind > 0 ? 'west' : 'east'));
    L.vog = k >= 20 && k % 11 === 5; if (L.vog) L.mods.push('Vog: flaps are weaker');
    L.bombs = !L.bonus && k >= 15 ? Math.max(1.6, 6 - 3.5 * d) : 0; if (L.bombs && k < 20) L.mods.push('Lava bombs from the fountain');
    L.dark = k >= 60 && k % 4 === 0; if (L.dark) L.mods.push('Night on the crater');
    L.rise = !L.bonus && k >= 18 && k % 9 === 0 && !L.boss; if (L.rise) L.mods.unshift('Lava rising! Fly into the rain cloud to cool it');
    L.surge = !L.bonus && !L.rise && k >= 7 && k % 6 === 1; if (L.surge) L.mods.unshift('Lava surges: watch for the rumble');
    L.cloud = L.rise || L.surge || (k >= 30 && k % 8 === 4);
    var moving = k >= 25, crumble = k >= 40;
    // ledges: the two shores (not when the lava rises), then floating basalt ledges in four rows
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
    var fl = led.filter(function (q) { return !q.shore && !q.crumble && q.y < 360; }); L.vents = [];
    for (var v = 0; v < Math.min(3, fl.length); v++) { var q = fl[Math.floor(r() * fl.length)]; if (L.vents.indexOf(q) < 0) L.vents.push(q); }
    if (!L.vents.length) L.vents.push(led.filter(function (z) { return !z.shore; })[0] || led[0]);
    // who flies in: mongoose raiders (most carry a stolen egg; later, some come empty-handed for the eggs on the ledges)
    var ens = [];
    if (!L.bonus) {
      var base = Math.min(13, 3 + Math.floor(Math.min(k, 140) / 12)) + (loop ? 2 : 0), dark = k >= 8 ? Math.min(0.7, 0.12 + d * 0.7) : 0, swift = k >= 30 ? Math.min(0.45, 0.05 + d * 0.45) : 0;
      if (L.boss) base = Math.max(2, Math.floor(base / 2));
      for (var e = 0; e < base; e++) { var x2 = r(); ens.push({ type: x2 < swift ? 'swift' : x2 < swift + dark ? 'dark' : 'brown', egg: !(k >= 6 && r() < 0.3) }); }
      if (L.boss) ens.push({ type: 'big', egg: true });
    }
    L.enemies = ens; L.speed = 1 + 0.6 * Math.min(1.4, d); L.aggr = Math.min(0.85, 0.15 + d * 0.8);
    L.eggs = L.bonus ? 12 + Math.min(8, Math.floor(k / 30)) : 0; L.bonusTime = 26;
    L.riseRate = L.rise ? 3.2 + 2.4 * Math.min(1.2, d) : 0;   // px a second the lava climbs
    L.fountain = L.bombs ? 120 + Math.floor(r() * (W - 240)) : 0;
    L.title = L.bonus ? 'Egg hunt' : L.boss ? 'The Big Manakuke' : L.mods[0] || (k < 4 ? 'Bump the mongooses from above' : 'Mongoose raiders');
    return L;
  }

  /* ---------- sound (short synth blips on the game's audio context) ---------- */
  function sfx(kind) {
    var A = opts.audio; if (!A || A.state !== 'running') return; try {
      var t = A.currentTime, o = A.createOscillator(), gn = A.createGain(); o.connect(gn); gn.connect(A.destination);
      var set = { flap: ['triangle', 520, 380, 0.05, 0.06], bonk: ['square', 660, 330, 0.12, 0.08], pick: ['sine', 880, 1320, 0.14, 0.09], lose: ['sawtooth', 240, 70, 0.4, 0.08], clear: ['sine', 523, 1046, 0.35, 0.1], bomb: ['sawtooth', 120, 60, 0.25, 0.05], king: ['square', 220, 440, 0.25, 0.08], rumble: ['sawtooth', 55, 40, 0.9, 0.09], rain: ['triangle', 1200, 600, 0.5, 0.04], egglost: ['sine', 300, 150, 0.3, 0.06] }[kind] || ['sine', 440, 440, 0.1, 0.05];
      o.type = set[0]; o.frequency.setValueAtTime(set[1], t); o.frequency.exponentialRampToValueAtTime(set[2], t + set[3]);
      gn.gain.setValueAtTime(set[4], t); gn.gain.exponentialRampToValueAtTime(0.0001, t + set[3] + 0.05); o.start(t); o.stop(t + set[3] + 0.08);
    } catch (e) { }
  }

  /* ---------- the run ---------- */
  function newPlayer(i, kind) { return { i: i, kind: kind, x: i ? W - 160 : 160, y: 300, vx: 0, vy: 0, face: i ? -1 : 1, ground: null, lives: 5, score: 0, out: false, inv: 2.5, flapT: 0, holdT: 0, dead: 0, next: 20000, lost: 0, eggs: 0 }; }
  function startRun(cfg) {
    S = { mode: cfg.mode, n: cfg.level, players: [], phase: 'intro', t: 0, enemies: [], queue: [], picks: [], bombs: [], fx: [], steam: [], rain: [], L: null, shake: 0, bombT: 3, paused: false, clearT: 0, lava: LAVA_BASE };
    var skins = cfg.skins || (cfg.players === 2 ? (cfg.mode === 'rivals' ? ['rooster', 'mongoose'] : ['rooster', 'hen']) : [cfg.solo || 'rooster']);
    skins.slice(0, cfg.players === 2 ? 2 : 1).forEach(function (k, i) { S.players.push(newPlayer(i, SKINS[k] ? k : 'rooster')); });
    if (S.players.length === 1) S.players[0].x = 200;
    P.plays = (P.plays | 0) + 1; changed(); loadLevel(S.n);
  }
  function loadLevel(n) {
    var L = S.L = levelDef(n); S.n = n; S.phase = 'intro'; S.t = 0; S.enemies = []; S.picks = []; S.bombs = []; S.fx = []; S.rain = []; S.bombT = 3; S.lost = 0;
    S.lava = LAVA_BASE; S.lavaTo = LAVA_BASE; S.surgeT = 9 + Math.random() * 4; S.surge = null; S.crustT = 0; S.fountainT = 0; S.cloud = L.cloud ? { x: -80, y: 80, vx: 38 + Math.random() * 18, t: 0, rainT: 0, wait: 3 } : null;
    S.eggs = { saved: 0, lost: 0, all: 0, grabT: 0 };
    S.queue = L.enemies.map(function (q) { return { type: q.type, egg: q.egg }; }); L.ledges.forEach(function (q) { q.x0 = q.x; q.gone = 0; q.stand = 0; q.sunk = false; });
    S.players.forEach(function (p, i) { if (p.out) return; var sp = spawnFor(i); p.x = sp.x; p.y = sp.y; p.vx = p.vy = 0; p.inv = 2.5; p.dead = 0; });
    if (L.bonus) { var r = rng(n * 31 + 7); for (var b = 0; b < L.eggs; b++) { var q2 = L.ledges[Math.floor(r() * L.ledges.length)]; var air = r() < 0.4; S.picks.push(egg(air ? 60 + r() * (W - 120) : q2.x + 20 + r() * Math.max(10, q2.w - 40), air ? 90 + r() * 280 : q2.y - 8, air)); } S.eggs.all = S.picks.length; }
    bgCache = null; say('Level ' + n + ' · ' + L.title);
  }
  function egg(x, y, air) { return { x: x, y: y, vy: air ? 0 : -60, t: 0, air: !!air, rest: false, gone: false }; }
  function spawnFor(i) { var L = S.L, q = L.ledges.filter(function (z) { return z.shore; })[i] || L.ledges.filter(function (z) { return !z.shore; }).sort(function (a, b) { return a.y - b.y; })[i + 1] || L.ledges[0]; return { x: ledgeX(q, S.t) + q.w / 2, y: q.y }; }
  function ledgeX(q, t) { return q.amp ? q.x0 + Math.sin(t * q.sp + q.ph) * q.amp : q.x0; }
  function ledgeOn(q) { return q.gone <= 0 && !q.sunk; }

  function body(o) { var big = o.type === 'big' ? 1.6 : 1; return { l: o.x - 13 * big, r: o.x + 13 * big, t: o.y - 30 * big, b: o.y }; }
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
      var q = L.ledges[i]; if (!ledgeOn(q)) continue; var lx = ledgeX(q, S.t);
      if (o.x < lx - 6 || o.x > lx + q.w + 6) continue;
      if (o.vy >= 0 && wasY <= q.y + 2 && o.y >= q.y) { o.y = q.y; o.vy = 0; o.ground = q; if (q.amp) o.x += (ledgeX(q, S.t + dt) - lx); break; }
      if (o.vy < 0 && wasHead >= q.y + 14 && o.y - 30 <= q.y + 14) { o.y = q.y + 44; o.vy = 60; }
    }
    if (o.flapT > 0) o.flapT -= dt;
  }

  function hurtPlayer(p, why) {
    if (p.dead > 0 || p.inv > 0 || p.out) return; p.dead = 1.6; p.lives--; p.lost++; S.lost++; sfx('lose'); if (!reduce) S.shake = 0.3;
    for (var i = 0; i < 14; i++) S.fx.push({ x: p.x, y: Math.min(p.y, S.lava), vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 260, t: 0.8, c: why === 'lava' ? '#ff7a1a' : p.kind === 'mongoose' ? '#8a6a44' : p.kind === 'iziah' ? '#2f8a3a' : '#d23a2a' });
    if (p.lives <= 0) { p.out = true; say(SKINS[p.kind] + ' is out'); }
  }
  function dropEgg(e) { var k = egg(e.x, e.y - 8, false); S.picks.push(k); S.eggs.all++; }
  function bonkEnemy(e, p) {
    var pts = ENEMY[e.type].pts; p.score += pts; sfx(e.type === 'big' ? 'king' : 'bonk');
    S.fx.push({ txt: '+' + pts, x: e.x, y: e.y - 40, vx: 0, vy: -40, t: 0.9, c: '#ffe08a' });
    p.vy = -180;
    if (e.type === 'big') { dropEgg(e); if (--e.hp > 0) { e.vy = -260; e.inv = 1.0; e.sp *= 1.08; say('The Big Manakuke: ' + e.hp + ' to go'); return; } e.egg = false; }
    else if (e.egg) { e.egg = false; dropEgg(e); }
    e.state = 'blown'; e.vy = -220; e.vx = (e.x < p.x ? -1 : 1) * 160;
    for (var i = 0; i < 8; i++) S.fx.push({ x: e.x, y: e.y - 36, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 120, t: 0.7, c: i % 2 ? '#6a8a2a' : '#c9a24a' });
  }
  function checkExtra(p) { if (p.score >= p.next) { p.next += 20000; p.lives = Math.min(9, p.lives + 1); say(SKINS[p.kind] + ': extra life'); sfx('pick'); } }

  /* ---------- the lava: surges, rising, rain ---------- */
  function lavaTick(dt) {
    var L = S.L, play = S.phase === 'play';
    if (L.surge && play) {
      if (!S.surge) { S.surgeT -= dt; if (S.surgeT <= 0) { S.surge = { t: 0, h: 70 + Math.random() * 50 + 40 * Math.min(1, L.d) }; sfx('rumble'); say('The lava surges!'); } }
      else { var s = S.surge; s.t += dt; var k = s.t < 1.5 ? 0 : s.t < 3.5 ? (s.t - 1.5) / 2 : s.t < 6.5 ? 1 : s.t < 9.5 ? 1 - (s.t - 6.5) / 3 : 0;
        S.lavaTo = LAVA_BASE - s.h * k * (s.cool ? 0.4 : 1); if (s.t < 1.5 && !reduce) S.shake = 0.1; if (s.t >= 9.5) { S.surge = null; S.surgeT = 9 + Math.random() * 6 - 4 * Math.min(1, L.d); } }
    }
    if (L.rise && play) S.lavaTo = Math.max(230, S.lavaTo - L.riseRate * dt);
    if (S.phase === 'clear') S.lavaTo = LAVA_BASE;
    S.lava += (S.lavaTo - S.lava) * Math.min(1, dt * 2.5);
    if (S.crustT > 0) S.crustT -= dt;
    // the low ledges go under, and come back when the lava drops
    L.ledges.forEach(function (q) { var under = q.y > S.lava - 6; if (under && !q.sunk) { q.sunk = true; for (var i = 0; i < 6; i++) S.steam.push({ x: ledgeX(q, S.t) + Math.random() * q.w, y: S.lava, r: 10 + Math.random() * 10, t: 3 }); } else if (!under && q.sunk && q.y < S.lava - 14) q.sunk = false; });
    // the rain cloud: fly into it and the rain cools the lava (a crust forms and the lava drops back)
    var c = S.cloud; if (c) {
      if (c.wait > 0) c.wait -= dt; else { c.x += c.vx * dt; c.t += dt; if (c.x > W + 120) { c.x = -120; c.wait = 6 + Math.random() * 6; c.y = 70 + Math.random() * 50; c.vx = 38 + Math.random() * 18; } }
      if (c.rainT > 0) { c.rainT -= dt; for (var r = 0; r < 4; r++) S.rain.push({ x: c.x - 50 + Math.random() * 100, y: c.y + 20, vy: 420 + Math.random() * 120 }); }
      if (!(c.wait > 0) && c.rainT <= 0 && play) S.players.forEach(function (p) { if (p.out || p.dead > 0 || c.rainT > 0) return; if (Math.abs(p.x - c.x) < 62 && Math.abs(p.y - 15 - c.y) < 34) rainNow(p); });
    }
    S.rain.forEach(function (d) { d.y += d.vy * dt; if (d.y >= S.lava) { d.gone = true; if (Math.random() < 0.2) S.steam.push({ x: d.x, y: S.lava, r: 6 + Math.random() * 6, t: 4.5 }); } }); S.rain = S.rain.filter(function (d) { return !d.gone; });
  }
  function rainNow(p) {
    var c = S.cloud; if (!c) return; c.rainT = 4; c.vx *= 0.5; sfx('rain'); S.crustT = 7; if (p) { p.score += 100; } S.fx.push({ txt: 'Rain! +100', x: c.x, y: c.y - 30, vx: 0, vy: -30, t: 1.2, c: '#9fd8ff' });
    if (S.L.rise) S.lavaTo = Math.min(LAVA_BASE, S.lavaTo + 90); if (S.surge) S.surge.cool = 1; say('Rain cools the lava');
  }

  function update(dt) {
    if (!S || S.paused) return; S.t += dt; var L = S.L;
    if (S.shake > 0) S.shake -= dt;
    if (S.phase === 'intro') { if (S.t > 1.6) { S.phase = 'play'; S.t = 1.6; } }
    lavaTick(dt);
    // players
    S.players.forEach(function (p) {
      if (p.out) return; var inp = input(p.i);
      if (p.inv > 0) p.inv -= dt;
      if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0 && !p.out) { var sp = spawnFor(p.i); p.x = sp.x; p.y = Math.min(sp.y, S.lava - 60); p.vx = p.vy = 0; p.inv = 2.5; } return; }
      var flap = inp.flapEdge; if (inp.flap) { p.holdT += dt; if (p.holdT > 0.26) { flap = true; p.holdT = 0; } } else p.holdT = 0;
      if (flap) sfx('flap');
      physics(p, dt, flap, inp.dir, true);
      if (p.y > S.lava + 6) { if (S.phase === 'clear' || S.phase === 'intro') { p.y = S.lava; p.vy = -330; } else hurtPlayer(p, 'lava'); }   // between levels the lava just bounces you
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
    // the raiders
    if (S.phase === 'play' && S.queue.length && S.enemies.filter(function (e) { return e.state !== 'blown'; }).length < 4 + Math.floor(L.d * 3)) {
      S.spawnT = (S.spawnT || 0) - dt; if (S.spawnT <= 0) { S.spawnT = Math.max(0.6, 1.6 - L.d); spawnEnemy(S.queue.shift()); }
    }
    var resting = S.picks.filter(function (k) { return k.rest && !k.gone; });
    S.enemies.forEach(function (e) {
      if (e.inv > 0) e.inv -= dt;
      if (e.state === 'spawn') { e.t += dt; if (e.t > 1) e.state = 'fly'; return; }
      if (e.state === 'blown') { e.x += e.vx * dt; e.y += e.vy * dt; e.vy -= 60 * dt; e.rot = (e.rot || 0) + dt * 6; if (e.y < -80) e.gone = true; return; }
      e.think -= dt; if (e.think <= 0) { e.think = 0.5 + Math.random() * 0.9;
        var tgt = null, bd = 1e9; S.players.forEach(function (p) { if (p.out || p.dead > 0) return; var dd = Math.abs(p.x - e.x) + Math.abs(p.y - e.y); if (dd < bd) { bd = dd; tgt = p; } });
        var eggT = !e.egg && resting.length ? resting.reduce(function (m, k) { return Math.abs(k.x - e.x) + Math.abs(k.y - e.y) < Math.abs(m.x - e.x) + Math.abs(m.y - e.y) ? k : m; }) : null;
        if (eggT) { e.tgtY = eggT.y - 6; e.dir = eggT.x > e.x ? 1 : -1; }
        else if (tgt && Math.random() < L.aggr) { e.tgtY = tgt.y - 40 - Math.random() * 30; e.dir = tgt.x > e.x ? 1 : -1; } else { e.tgtY = 90 + Math.random() * 300; if (Math.random() < (e.type === 'swift' ? 0.6 : 0.25)) e.dir = -e.dir; } }
      e.tgtY = Math.min(e.tgtY, S.lava - 80);
      var fl = e.y > e.tgtY + 6 && e.fcd <= 0; if (e.y > S.lava - 70) fl = e.fcd <= 0; e.fcd -= dt; if (fl) e.fcd = e.type === 'swift' ? 0.18 : 0.28;
      physics(e, dt, fl, e.dir, false); if (e.y > S.lava) { e.y = S.lava; e.vy = -300; }
      if (!e.egg && e.type !== 'big') resting.forEach(function (k) { if (!k.gone && !e.egg && Math.abs(k.x - e.x) < 18 && Math.abs(k.y - (e.y - 8)) < 22) { k.gone = true; e.egg = true; S.eggs.all--; S.fx.push({ txt: 'Egg stolen!', x: e.x, y: e.y - 40, vx: 0, vy: -30, t: 1, c: '#ff9a7a' }); } });
      S.players.forEach(function (p) {
        if (p.out || p.dead > 0 || e.state !== 'fly' || !overlap(p, e)) return;
        var big = e.type === 'big' ? 1.6 : 1;
        if (p.y < e.y - 10 * big && e.inv <= 0) { bonkEnemy(e, p); checkExtra(p); }
        else if (e.y < p.y - 10 && p.inv <= 0) { hurtPlayer(p, 'bump'); e.vy = -180; }
        else { var dx = p.x < e.x ? -1 : 1; p.vx = dx * 220; e.vx = -dx * 200; e.dir = -dx; sfx('flap'); }
      });
    });
    S.enemies = S.enemies.filter(function (e) { return !e.gone; });
    // the eggs: they fall gently, rest on ledges, and are lost in the lava
    S.picks.forEach(function (k) {
      if (k.gone) return; k.t += dt;
      if (!k.air) { k.vy = Math.min(80, k.vy + 220 * dt); var ny = k.y + k.vy * dt; k.rest = false;
        L.ledges.forEach(function (q) { if (!ledgeOn(q)) return; var lx = ledgeX(q, S.t); if (k.x > lx && k.x < lx + q.w && k.y <= q.y - 4 && ny >= q.y - 6) { ny = q.y - 6; k.vy = 0; k.rest = true; if (q.amp) k.x += ledgeX(q, S.t + dt) - lx; } });
        k.y = ny; if (k.y > S.lava - 2) { k.gone = true; S.eggs.lost++; sfx('egglost'); for (var i = 0; i < 6; i++) S.steam.push({ x: k.x, y: S.lava, r: 5 + Math.random() * 5, t: 4.5 }); } }
      S.players.forEach(function (p) { if (k.gone || p.out || p.dead > 0 || (!k.air && k.t < 0.45)) return; if (Math.abs(p.x - k.x) < 22 && Math.abs((p.y - 15) - k.y) < 26) { k.gone = true; p.score += 250; p.eggs++; S.eggs.saved++; P.eggs = (P.eggs | 0) + 1; sfx('pick'); checkExtra(p); S.fx.push({ txt: 'Egg saved +250', x: k.x, y: k.y - 20, vx: 0, vy: -40, t: 0.9, c: '#fff2c0' }); } });
    });
    S.picks = S.picks.filter(function (k) { return !k.gone; });
    // lava bombs, from the fountain
    if (L.bombs && S.phase === 'play') { S.bombT -= dt; if (S.bombT <= 0) { S.bombT = L.bombs * (0.6 + Math.random() * 0.8); var fx0 = L.fountain + (Math.random() - 0.5) * 60; S.bombs.push({ x: fx0, y: S.lava + 10, vx: (Math.random() - 0.5) * 160, vy: -(380 + Math.random() * 160), t: 0 }); S.fountainT = 1.2; sfx('bomb'); } }
    if (S.fountainT > 0) S.fountainT -= dt;
    S.bombs.forEach(function (bm) { bm.t += dt; bm.vy += 520 * dt; bm.x += bm.vx * dt; bm.y += bm.vy * dt; if (bm.t > 0.2 && bm.y > S.lava + 20) bm.gone = true;
      S.players.forEach(function (p) { if (!p.out && p.dead <= 0 && Math.abs(p.x - bm.x) < 18 && Math.abs(p.y - 15 - bm.y) < 22) hurtPlayer(p, 'lava'); }); });
    S.bombs = S.bombs.filter(function (bm) { return !bm.gone; });
    // effects and steam
    S.fx.forEach(function (f) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; if (!f.txt) f.vy += 400 * dt; }); S.fx = S.fx.filter(function (f) { return f.t > 0; });
    if (Math.random() < dt * 3) S.steam.push({ x: 300 + Math.random() * 360, y: S.lava, r: 14 + Math.random() * 16, t: 0 }); S.steam.forEach(function (s) { s.t += dt; s.y -= 26 * dt; s.r += 8 * dt; }); S.steam = S.steam.filter(function (s) { return s.t < 6; });
    // the level's end
    var alive = S.players.filter(function (p) { return !p.out; });
    if (!alive.length && S.phase !== 'over') { S.phase = 'over'; S.t = 0; gameOver(); return; }
    if (S.phase === 'play') {
      var foes = S.queue.length || S.enemies.some(function (e) { return e.state !== 'blown'; });
      if (L.bonus) { if (!S.picks.length || S.t - 1.6 > L.bonusTime) levelClear(); }
      else if (!foes) { if (!S.picks.length) levelClear(); else { S.eggs.grabT += dt; if (S.eggs.grabT > 6) levelClear(); } }   // the last eggs: 6 seconds to grab them
    } else if (S.phase === 'clear' && S.t - S.clearT > 2.6) loadLevel(S.n + 1);
  }
  function spawnEnemy(q) {
    var L = S.L, v = L.vents[Math.floor(Math.random() * L.vents.length)], sp = ENEMY[q.type].sp * L.speed;
    if (!ledgeOn(v)) v = L.ledges.filter(ledgeOn).sort(function (a, b) { return a.y - b.y; })[0] || v;
    S.enemies.push({ type: q.type, egg: q.egg, x: ledgeX(v, S.t) + v.w / 2, y: Math.min(v.y, S.lava - 40), vx: 0, vy: 0, face: 1, dir: Math.random() < 0.5 ? -1 : 1, state: 'spawn', t: 0, sp: sp, tgtY: 200, think: 0, fcd: 0, hp: q.type === 'big' ? 3 + Math.floor(L.d * 3) : 1, inv: 0 });
    for (var i = 0; i < 10; i++) S.steam.push({ x: ledgeX(v, S.t) + v.w / 2 + (Math.random() - 0.5) * 30, y: v.y, r: 8 + Math.random() * 8, t: 2.5 });
    if (q.type === 'big') say('The Big Manakuke flies in with a basket of eggs!');
  }
  function levelClear() {
    var L = S.L; S.phase = 'clear'; S.clearT = S.t; sfx('clear');
    var left = S.picks.length; S.picks = []; var allSaved = S.eggs.lost === 0 && S.eggs.saved > 0 && !left;
    var bonus = 1000 + L.k * 50 + (S.lost ? 0 : 2000) + S.eggs.saved * 100 + (allSaved ? 1000 : 0) + (S.mode === 'coop' && S.players.length === 2 && S.players.every(function (p) { return !p.out; }) ? 500 : 0);
    S.players.forEach(function (p) { if (!p.out) { p.score += bonus; checkExtra(p); } }); S.clearBonus = bonus; S.clearEggs = { saved: S.eggs.saved, lost: S.eggs.lost, home: left, all: allSaved };
    var m = S.mode, n = S.n; P.best[m] = Math.max(P.best[m] | 0, n);
    if (n % 10 === 0) { var cp = n + 1; if (cp > (P.cps[m] | 0)) P.cps[m] = cp; var key = m + ':' + n; if (!P.paid[key] && opts.onReward) { P.paid[key] = 1; opts.onReward(10, 'Lele Moa: levels ' + (n - 9) + '–' + n + ' cleared'); } }
    var hi = Math.max.apply(null, S.players.map(function (p) { return p.score; })); P.hi[m] = Math.max(P.hi[m] | 0, hi);
    changed(); say('Level ' + n + ' clear! Eggs saved ' + S.eggs.saved + (S.eggs.lost ? ', lost ' + S.eggs.lost : '') + '. +' + bonus);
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
    var L = S.L, a = q.gone > 0 ? 0.2 : 1, sh = q.crumble && q.stand > 0 ? (Math.random() - 0.5) * 2 : 0; if (q.sunk) return; g.globalAlpha = a;
    g.fillStyle = '#2c2420'; g.beginPath(); g.moveTo(lx + sh, q.y); g.lineTo(lx + q.w + sh, q.y); g.lineTo(lx + q.w - 18 + sh, q.y + 16); g.lineTo(lx + q.w * 0.6, q.y + 26); g.lineTo(lx + q.w * 0.3, q.y + 22); g.lineTo(lx + 14 + sh, q.y + 14); g.closePath(); g.fill();
    var hot = q.y > S.lava - 60; g.fillStyle = hot ? '#8a4a2a' : q.crumble ? '#7a5a3a' : '#5b4a3e'; g.fillRect(lx + sh, q.y - 4, q.w, 6);
    g.strokeStyle = L.dark || hot ? 'rgba(255,120,40,.9)' : 'rgba(255,110,30,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(lx + q.w * 0.25, q.y + 4); g.lineTo(lx + q.w * 0.32, q.y + 14); g.lineTo(lx + q.w * 0.45, q.y + 10); g.stroke();
    if (q.tuft && !q.shore) { g.fillStyle = '#2f6b2a'; g.beginPath(); g.arc(lx + q.w - 22, q.y - 9, 9, 0, 7); g.fill(); g.fillStyle = '#e0303a'; [[-5, -14], [3, -16], [8, -10]].forEach(function (o) { g.beginPath(); g.arc(lx + q.w - 22 + o[0], q.y + o[1], 3, 0, 7); g.fill(); }); }
    if (S.L.vents.indexOf(q) >= 0) { g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(lx + q.w / 2, q.y - 2, 12, 3, 0, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  function wingUp(p, t, k) { return p.flapT > 0 || (!p.ground && Math.sin(t * k) > 0); }
  function drawChicken(p, t, hen, dread) {
    var up = wingUp(p, t, 22);
    g.save(); g.translate(p.x, p.y); g.scale(p.face, 1);
    g.strokeStyle = '#e8a020'; g.lineWidth = 3; g.beginPath(); g.moveTo(-3, -8); g.lineTo(-4, 0); g.moveTo(4, -8); g.lineTo(5, 0); g.stroke();   // legs
    if (hen) { g.fillStyle = '#9a6a2a'; g.beginPath(); g.moveTo(-10, -18); g.lineTo(-19, -27); g.lineTo(-15, -14); g.fill(); }   // a short hen's tail
    else [['#2f8a3a', -0.9], ['#e8c02a', -0.5], ['#c8262a', -0.1]].forEach(function (c) { g.strokeStyle = c[0]; g.lineWidth = 4; g.beginPath(); g.arc(-12, -20, 11, Math.PI * 0.9 + c[1], Math.PI * 1.55 + c[1]); g.stroke(); });   // tail
    g.fillStyle = hen ? '#c8944a' : '#c8462a'; g.beginPath(); g.ellipse(0, -16, 12, 10, 0, 0, 7); g.fill();   // body
    g.fillStyle = hen ? '#e8c27a' : '#e8c02a'; g.beginPath(); g.ellipse(-1, up ? -24 : -14, 9, up ? 5 : 6, up ? -0.6 : 0.3, 0, 7); g.fill();   // wing
    g.fillStyle = hen ? '#d8a45a' : '#d8562a'; g.beginPath(); g.arc(9, -28, 6.5, 0, 7); g.fill();   // head
    if (dread) {   // dreadlocks with red, gold and green beads, and a tam
      [[-1, -26, 12], [2, -24, 15], [5, -23, 13], [-3, -29, 10]].forEach(function (l, i) { g.strokeStyle = '#3a2414'; g.lineWidth = 3; g.beginPath(); g.moveTo(l[0] + 6, l[1] - 4); g.quadraticCurveTo(l[0], l[1] + l[2] * 0.5, l[0] - 2 + Math.sin(t * 6 + i) * 1.5, l[1] + l[2]); g.stroke(); g.fillStyle = ['#c8262a', '#e8c02a', '#2f8a3a', '#e8c02a'][i]; g.fillRect(l[0] - 3, l[1] + l[2] - 3, 3, 3); });
      [['#2f8a3a', 0], ['#e8c02a', 3], ['#c8262a', 6]].forEach(function (b) { g.fillStyle = b[0]; g.beginPath(); g.ellipse(7, -36 + b[1] * 0.6, 10 - b[1] * 0.6, 3.4, -0.1, 0, 7); g.fill(); });
    } else { g.fillStyle = '#e0202a'; (hen ? [[8, -35], [11, -35]] : [[6, -35], [9, -36], [12, -35]]).forEach(function (o) { g.beginPath(); g.arc(o[0], o[1], hen ? 2 : 2.6, 0, 7); g.fill(); }); }   // comb
    if (hen) { g.fillStyle = '#f27aa8'; g.beginPath(); g.arc(3, -33, 3, 0, 7); g.fill(); g.fillStyle = '#ffe08a'; g.fillRect(2.5, -33.5, 1, 1); }   // a flower behind the comb
    g.fillStyle = '#e8c02a'; g.beginPath(); g.moveTo(15, -29); g.lineTo(21, -27); g.lineTo(15, -25); g.fill();   // beak
    if (!hen) { g.fillStyle = '#e0202a'; g.beginPath(); g.ellipse(14, -22, 2, 3, 0, 0, 7); g.fill(); } g.fillStyle = '#111'; g.fillRect(10, -30, 2, 2);
    g.restore();
  }
  function shade(hex, amt) { var n = parseInt(hex.slice(1), 16), r = Math.max(0, Math.min(255, (n >> 16) + amt)), gg = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt)), b = Math.max(0, Math.min(255, (n & 255) + amt)); return 'rgb(' + r + ',' + gg + ',' + b + ')'; }
  function drawMongooseBody(x, y, f, t, up, col, wings) {
    g.save(); g.translate(x, y); g.scale(f, 1);
    if (wings) { g.fillStyle = '#3f8a3a'; g.beginPath(); g.ellipse(-2, up ? -34 : -26, 16, 5, up ? -0.5 : 0.25, 0, 7); g.fill(); g.strokeStyle = '#a8d870'; g.lineWidth = 1; g.beginPath(); g.moveTo(-16, up ? -27 : -29); g.lineTo(12, up ? -41 : -23); g.stroke(); }   // ti-leaf wings
    g.strokeStyle = shade(col, -20); g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-10, -10); g.quadraticCurveTo(-24, -8, -26, -22); g.stroke(); g.lineCap = 'butt';   // tail
    g.fillStyle = col; g.beginPath(); g.ellipse(0, -12, 13, 8, 0, 0, 7); g.fill(); g.fillStyle = shade(col, 30); g.beginPath(); g.ellipse(1, -9, 9, 4, 0, 0, 7); g.fill();   // body
    g.fillStyle = shade(col, -30); g.fillRect(-8, -6, 3, 6); g.fillRect(6, -6, 3, 6);   // feet
    g.fillStyle = col; g.beginPath(); g.ellipse(12, -19, 7, 6, 0.2, 0, 7); g.fill(); g.beginPath(); g.moveTo(16, -22); g.lineTo(24, -18); g.lineTo(16, -15); g.fill();   // head and snout
    g.fillStyle = shade(col, -30); g.beginPath(); g.arc(9, -25, 2.5, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(14, -21, 2, 2); g.fillRect(23, -19, 2, 2);
    g.restore();
  }
  function drawIziah(p, t) {   // Iziah riding a dragon (the dragon is ours: green and gold, with red wings)
    var up = wingUp(p, t, 16);
    g.save(); g.translate(p.x, p.y); g.scale(p.face, 1);
    g.strokeStyle = '#2f7a3a'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-12, -12); g.quadraticCurveTo(-26, -6 + Math.sin(t * 5) * 3, -32, -16); g.stroke(); g.lineCap = 'butt';   // tail
    g.fillStyle = '#c8262a'; g.beginPath(); g.moveTo(-34, -16); g.lineTo(-40, -20); g.lineTo(-38, -12); g.fill();   // tail tip
    g.fillStyle = '#c8262a'; g.beginPath(); g.moveTo(-4, -20); g.lineTo(up ? -22 : -20, up ? -46 : -8); g.lineTo(up ? -8 : -6, up ? -38 : -12); g.lineTo(up ? 4 : 2, up ? -44 : -10); g.closePath(); g.fill();   // wing
    g.fillStyle = '#2f8a3a'; g.beginPath(); g.ellipse(0, -14, 16, 9, 0, 0, 7); g.fill(); g.fillStyle = '#e8c02a'; g.beginPath(); g.ellipse(2, -10, 11, 4, 0, 0, 7); g.fill();   // body, gold belly
    g.fillStyle = '#2f7a3a'; g.fillRect(-9, -7, 4, 7); g.fillRect(7, -7, 4, 7);   // legs
    g.strokeStyle = '#2f8a3a'; g.lineWidth = 6; g.beginPath(); g.moveTo(12, -18); g.lineTo(20, -28); g.stroke();   // neck
    g.fillStyle = '#2f8a3a'; g.beginPath(); g.ellipse(24, -30, 7, 5, 0.2, 0, 7); g.fill(); g.fillStyle = '#e8c02a'; g.beginPath(); g.moveTo(20, -34); g.lineTo(18, -40); g.lineTo(23, -35); g.fill(); g.fillStyle = '#111'; g.fillRect(25, -32, 2, 2);   // head, a horn
    if (up || Math.sin(t * 3) > 0.7) { g.fillStyle = 'rgba(255,170,60,.7)'; g.beginPath(); g.arc(33, -29, 2.5, 0, 7); g.fill(); }   // a little spark
    // Iziah: black shirt with gold trim
    g.fillStyle = '#1d1d22'; g.fillRect(-4, -36, 10, 14); g.fillStyle = '#d4af37'; g.fillRect(-4, -24, 10, 2);
    g.fillStyle = '#3a2a1e'; g.beginPath(); g.arc(1, -41, 5, 0, 7); g.fill(); g.fillStyle = '#1a120c'; g.fillRect(-4, -46, 10, 3);
    g.strokeStyle = '#3a2a1e'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(5, -32); g.lineTo(14, -24); g.stroke(); g.strokeStyle = '#d4af37'; g.lineWidth = 1; g.beginPath(); g.moveTo(14, -24); g.lineTo(22, -30); g.stroke();   // arm, reins
    g.restore();
  }
  function drawPlayer(p, t) { var k = p.kind; if (k === 'mongoose') drawMongooseBody(p.x, p.y, p.face, t, wingUp(p, t, 20), '#8a6a44', true); else if (k === 'iziah') drawIziah(p, t); else drawChicken(p, t, k === 'hen', k === 'dread'); }
  function drawEgg(x, y, a) { g.fillStyle = '#fff6e0'; g.beginPath(); g.ellipse(x, y, 5, 6.5, a || 0, 0, 7); g.fill(); g.fillStyle = 'rgba(160,120,80,.5)'; g.fillRect(x - 2, y - 2, 1.5, 1.5); g.fillRect(x + 1, y + 1, 1.5, 1.5); }
  function drawRaider(e, t) {
    var E = ENEMY[e.type], big = e.type === 'big' ? 1.6 : 1, f = e.dir || 1;
    g.save(); g.translate(e.x, e.y); if (e.rot) g.rotate(Math.sin(e.rot) * 0.6); g.scale(big, big);
    if (e.state === 'spawn') g.globalAlpha = Math.min(1, e.t);
    if (e.inv > 0 && Math.floor(e.inv * 12) % 2) g.globalAlpha = 0.4;
    if (e.state !== 'blown') { g.strokeStyle = 'rgba(240,230,200,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -18); g.lineTo(-4 * f, -40); g.stroke();
      g.fillStyle = E.kite; g.beginPath(); g.moveTo(-4 * f, -62); g.lineTo(10 * f, -48); g.lineTo(-4 * f, -36); g.lineTo(-18 * f, -48); g.closePath(); g.fill(); g.strokeStyle = '#3a5a2a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-4 * f, -62); g.lineTo(-4 * f, -36); g.moveTo(-18 * f, -48); g.lineTo(10 * f, -48); g.stroke(); }
    else { g.fillStyle = E.kite; g.globalAlpha = 0.6; g.fillRect(-16, -46, 10, 6); g.fillRect(2, -52, 8, 5); g.globalAlpha = 1; }
    g.restore();
    g.save(); g.translate(e.x, e.y); if (e.rot) g.rotate(Math.sin(e.rot) * 0.6); g.scale(big, big); if (e.state === 'spawn') g.globalAlpha = Math.min(1, e.t); if (e.inv > 0 && Math.floor(e.inv * 12) % 2) g.globalAlpha = 0.4;
    drawMongooseBody(0, 0, f, t, false, E.col, false);
    if (e.egg) { if (e.type === 'big') { g.fillStyle = '#a8804a'; g.fillRect(4 * f - 8, -8, 16, 8); drawEgg(4 * f - 4, -10); drawEgg(4 * f + 3, -10); } else drawEgg(10 * f, -6); }   // the stolen egg (a basket for the big one)
    if (e.type === 'big') { g.fillStyle = '#d4af37'; g.beginPath(); g.moveTo(9 * f, -24); g.lineTo(11 * f, -30); g.lineTo(13 * f, -26); g.lineTo(15 * f, -31); g.lineTo(17 * f, -24); g.fill(); }
    g.restore(); g.globalAlpha = 1;
  }
  function draw() {
    if (!S) return; var L = S.L, t = S.t, lava = S.lava;
    g.save(); if (S.shake > 0) g.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6);
    g.drawImage(bg(), 0, 0);
    // the fountain behind the lake
    if (L.fountain) { var fh = 40 + (S.fountainT > 0 ? 90 * S.fountainT : 0) + Math.sin(t * 7) * 10; var fg = g.createLinearGradient(0, lava - fh, 0, lava); fg.addColorStop(0, 'rgba(255,210,90,0)'); fg.addColorStop(0.4, 'rgba(255,150,40,.7)'); fg.addColorStop(1, 'rgba(255,90,20,.9)'); g.fillStyle = fg; g.beginPath(); g.moveTo(L.fountain - 14, lava); g.quadraticCurveTo(L.fountain, lava - fh * 1.2, L.fountain + 14, lava); g.fill();
      for (var sp = 0; sp < 6; sp++) { var a = t * 3 + sp; g.fillStyle = 'rgba(255,190,80,.8)'; g.fillRect(L.fountain + Math.sin(a * 1.7) * 22, lava - fh * (0.5 + 0.5 * Math.abs(Math.sin(a))), 3, 3); } }
    S.steam.forEach(function (s) { g.fillStyle = 'rgba(230,225,235,' + (0.12 * (1 - Math.min(1, s.t / 6))).toFixed(3) + ')'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); });
    var gl = g.createLinearGradient(0, lava - 120, 0, lava); gl.addColorStop(0, 'rgba(255,90,20,0)'); gl.addColorStop(1, 'rgba(255,110,30,' + (L.dark ? 0.45 : 0.3) + ')'); g.fillStyle = gl; g.fillRect(0, lava - 120, W, 120);
    L.ledges.forEach(function (q) { drawLedge(q, ledgeX(q, t)); });
    S.picks.forEach(function (k) { var bob = k.air ? Math.sin(t * 3 + k.x) * 4 : 0; if (k.air) { g.strokeStyle = 'rgba(255,240,200,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(k.x, k.y + bob, 10, 0, 7); g.stroke(); } drawEgg(k.x, k.y + bob, k.rest ? 0 : Math.sin(k.t * 8) * 0.3); });
    S.enemies.forEach(function (e) { drawRaider(e, t); if (e.state === 'spawn') { g.strokeStyle = 'rgba(255,255,255,' + (1 - e.t) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(e.x, e.y - 15, 24 * e.t + 6, 0, 7); g.stroke(); } });
    S.players.forEach(function (p) { if (p.out || p.dead > 0) return; if (p.inv > 0 && Math.floor(p.inv * 10) % 2) g.globalAlpha = 0.45; drawPlayer(p, t); g.globalAlpha = 1;
      if (S.players.length === 2) { g.fillStyle = p.i ? '#7fd8ff' : '#ffd34d'; g.font = 'bold 12px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('P' + (p.i + 1), p.x, p.y - (p.kind === 'iziah' ? 54 : 44)); } });
    S.bombs.forEach(function (bm) { g.fillStyle = '#ff6a10'; g.beginPath(); g.arc(bm.x, bm.y, 8, 0, 7); g.fill(); g.fillStyle = 'rgba(255,200,80,.6)'; g.beginPath(); g.arc(bm.x - bm.vx * 0.03, bm.y - bm.vy * 0.03, 5, 0, 7); g.fill(); });
    // the rain cloud and its rain
    var c = S.cloud; if (c && !(c.wait > 0)) { g.fillStyle = c.rainT > 0 ? '#8a94a8' : '#c8ccd8'; [[-34, 4, 22], [-10, -6, 28], [18, 0, 24], [38, 6, 18]].forEach(function (b) { g.beginPath(); g.arc(c.x + b[0], c.y + b[1], b[2], 0, 7); g.fill(); });
      if (c.rainT <= 0) { g.fillStyle = '#14233a'; g.font = 'bold 11px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('fly in to rain', c.x, c.y + 4); } }
    g.strokeStyle = 'rgba(170,210,255,.7)'; g.lineWidth = 1.5; S.rain.forEach(function (d) { g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - 2, d.y + 9); g.stroke(); });
    // the lava lake (at its level now), and a crust where the rain cooled it
    g.fillStyle = '#c8320a'; g.beginPath(); g.moveTo(0, H); for (var x = 0; x <= W; x += 16) g.lineTo(x, lava + 6 + Math.sin(x * 0.03 + t * 2) * 4 + Math.sin(x * 0.011 - t) * 3); g.lineTo(W, H); g.fill();
    g.fillStyle = '#ff8a1a'; for (var x2 = 0; x2 < W; x2 += 48) { var y2 = lava + 14 + Math.sin(x2 * 0.05 + t * 1.6) * 3; g.fillRect(x2 + Math.sin(t + x2) * 6, y2, 18, 3); }
    if (S.crustT > 0) { g.globalAlpha = Math.min(1, S.crustT / 2) * 0.8; g.fillStyle = '#2c2420'; for (var cx = 0; cx < W; cx += 38) g.fillRect(cx + 4, lava + 6 + Math.sin(cx) * 2, 28, 5); g.globalAlpha = 1; }
    if (S.surge && S.surge.t < 1.5) { g.fillStyle = 'rgba(255,80,20,' + (0.15 + 0.15 * Math.sin(t * 20)) + ')'; g.fillRect(0, lava - 30, W, 30); }
    S.fx.forEach(function (f) { g.globalAlpha = Math.min(1, f.t * 2); if (f.txt) { g.fillStyle = f.c; g.font = 'bold 16px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(f.txt, f.x, f.y); } else { g.fillStyle = f.c; g.fillRect(f.x - 2, f.y - 2, 4, 4); } g.globalAlpha = 1; });
    if (L.vog) { g.fillStyle = 'rgba(200,190,170,.18)'; g.fillRect(0, 0, W, H); }
    if (L.dark) { var lights = S.players.filter(function (p) { return !p.out && p.dead <= 0; }); g.save(); g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.rect(0, 0, W, H); lights.forEach(function (p) { g.moveTo(p.x + 110, p.y - 15); g.arc(p.x, p.y - 15, 110, 0, 7, true); }); g.fill('evenodd'); g.restore(); }
    g.restore();
    // the HUD
    g.font = 'bold 18px system-ui,sans-serif'; g.textBaseline = 'top';
    S.players.forEach(function (p, i) { var right = S.players.length === 2 && i === 1, x = right ? W - 16 : 16; g.textAlign = right ? 'right' : 'left'; g.fillStyle = i ? '#7fd8ff' : '#ffd34d';
      g.fillText((S.players.length === 2 ? 'P' + (i + 1) + ' ' : '') + SKINS[p.kind] + '  ' + p.score, x, 12); g.font = '15px system-ui,sans-serif'; g.fillText(p.out ? 'out' : '♥'.repeat(Math.max(0, p.lives)) + '  eggs ' + p.eggs, x, 34); g.font = 'bold 18px system-ui,sans-serif'; });
    g.textAlign = 'center'; g.fillStyle = '#f6efdc'; g.font = 'bold 16px system-ui,sans-serif';
    g.fillText('Level ' + S.n + (L.bonus ? ' · Egg hunt ' + Math.max(0, Math.ceil(L.bonusTime - (S.t - 1.6))) + ' s' : '') + ' · ' + (S.mode === 'coop' ? 'Together' : 'Rivals') + ' · eggs saved ' + S.eggs.saved + (S.eggs.lost ? ' (lost ' + S.eggs.lost + ')' : ''), W / 2, 12);
    if (L.rise && S.phase === 'play') { g.fillStyle = '#ff8a4a'; g.font = 'bold 14px system-ui,sans-serif'; g.fillText('Lava rising: fly into the rain cloud!', W / 2, 34); }
    else if (S.surge && S.surge.t < 1.5) { g.fillStyle = '#ff8a4a'; g.font = 'bold 14px system-ui,sans-serif'; g.fillText('Rumble! The lava is about to surge', W / 2, 34); }
    else if (S.phase === 'play' && !S.queue.length && !S.enemies.some(function (e) { return e.state !== 'blown'; }) && S.picks.length && !L.bonus) { g.fillStyle = '#fff2c0'; g.font = 'bold 14px system-ui,sans-serif'; g.fillText('Grab the last eggs! ' + Math.max(0, Math.ceil(6 - S.eggs.grabT)) + ' s', W / 2, 34); }
    if (S.phase === 'intro' || S.phase === 'clear') { var E2 = S.clearEggs || {}, tx = S.phase === 'intro' ? 'Level ' + S.n : 'Level ' + S.n + ' clear!', sub = S.phase === 'intro' ? L.title + (L.mods.length > 1 ? ' · ' + L.mods.slice(1).join(' · ') : '') : '+' + S.clearBonus + ' · eggs saved ' + (E2.saved | 0) + (E2.all ? ', every one!' : E2.lost ? ', lost ' + E2.lost : '') + (S.lost ? '' : ' · no lives lost!');
      g.fillStyle = 'rgba(10,16,30,.6)'; g.fillRect(W / 2 - 300, 200, 600, 96); g.fillStyle = '#ffd34d'; g.font = 'bold 40px Georgia,serif'; g.textBaseline = 'middle'; g.fillText(tx, W / 2, 236); g.fillStyle = '#f6efdc'; g.font = '17px system-ui,sans-serif'; g.fillText(sub, W / 2, 274); }
    g.textBaseline = 'alphabetic';
  }

  /* ---------- the DOM: overlay, menu, pause, touch buttons ---------- */
  var panel = null;
  function css() {
    if (document.getElementById('lm-css')) return; var st = document.createElement('style'); st.id = 'lm-css';
    st.textContent = '#lelemoa{position:fixed;inset:0;z-index:60;background:#0b0f1a;display:none;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;font-family:system-ui,sans-serif}' +
      '#lelemoa canvas{display:block;image-rendering:auto;box-shadow:0 0 0 2px #d4af37}' +
      '#lelemoa .lm-panel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(680px,94vw);max-height:92vh;overflow:auto;background:rgba(20,35,58,.96);border:2px solid #d4af37;border-radius:14px;padding:14px 18px;color:#f6efdc}' +
      '#lelemoa h2{font-family:Georgia,serif;color:#f2c14e;margin:0 0 4px;font-size:28px}#lelemoa .lm-sub{margin:0 0 8px;color:#d9cfb8}#lelemoa fieldset{border:1px solid rgba(212,175,55,.5);border-radius:10px;margin:6px 0;padding:6px 10px}#lelemoa legend{color:#f2c14e;font-weight:700}' +
      '#lelemoa .lm-row{display:flex;flex-wrap:wrap;gap:8px}#lelemoa button{min-height:48px;min-width:48px;padding:0 14px;font-size:16px;font-weight:700;border-radius:10px;border:2px solid #d4af37;background:#14233a;color:#f6efdc;cursor:pointer;font-family:inherit}' +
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
        var dn = function (e) { e.preventDefault(); tdown[i + b[0]] = (tdown[i + b[0]] || 0) + 1; bt.classList.add('on'); try { bt.setPointerCapture(e.pointerId); } catch (x) { } }, up = function () { tdown[i + b[0]] = 0; bt.classList.remove('on'); };
        bt.addEventListener('pointerdown', dn); bt.addEventListener('pointerup', up); bt.addEventListener('pointercancel', up); bt.addEventListener('lostpointercapture', up);
      });
      root.appendChild(pad); ui['pad' + i] = pad;
    });
    ui.panel = el('div', { class: 'lm-panel' }); root.appendChild(ui.panel);
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true); window.addEventListener('resize', fit);
  }
  function fit() { if (!root) return; var vw = window.innerWidth, vh = window.innerHeight; scale = Math.min(vw / W, vh / H); cv.style.width = Math.floor(W * scale) + 'px'; cv.style.height = Math.floor(H * scale) + 'px'; var dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.floor(W * dpr)) { cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr); } g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); }
  var menu = { players: 2, mode: 'coop', level: 1, skin1: 'rooster', skin2: 'hen' };
  function choice(legend, opts2, key) {
    var fs = el('fieldset'); fs.appendChild(el('legend', {}, legend)); var row = el('div', { class: 'lm-row' }); fs.appendChild(row);
    opts2.forEach(function (o) { var b = el('button', { type: 'button', 'aria-pressed': String(menu[key] === o[0]), 'data-lm': key + ':' + o[0] }, o[1]); b.addEventListener('click', function () { menu[key] = o[0]; if (key === 'mode') { menu.level = 1; if (o[0] === 'rivals' && menu.skin2 === 'hen') menu.skin2 = 'mongoose'; if (o[0] === 'coop' && menu.skin2 === 'mongoose') menu.skin2 = 'hen'; } showPanel('menu', '[data-lm="' + key + ':' + o[0] + '"]'); }); row.appendChild(b); });
    return fs;
  }
  var SKIN_LIST = [['rooster', 'Rooster'], ['dread', 'Dreadlock Rooster'], ['hen', 'Hen'], ['iziah', 'Iziah & the dragon']];
  function showPanel(kind, focusSel) {
    panel = kind; var p = ui.panel; p.innerHTML = ''; p.style.display = kind ? 'block' : 'none'; ui.pause.style.display = kind ? 'none' : ''; showPads(!kind);
    if (!kind) return;
    if (kind === 'menu') {
      p.appendChild(el('h2', {}, 'Lele Moa · Rooster vs Mongoose')); p.appendChild(el('p', { class: 'lm-sub' }, 'Mongoose raiders stole the eggs! Bump them from above and catch the eggs before the lava does. ' + LEVELS + ' levels, and it keeps going.'));
      p.appendChild(choice('Players', [[1, '1 player'], [2, '2 players']], 'players'));
      if (menu.players === 2) p.appendChild(choice('Mode', [['coop', 'Together (team up)'], ['rivals', 'Rivals (bump each other)']], 'mode'));
      p.appendChild(choice(menu.players === 2 ? 'Player 1 plays as' : 'Play as', SKIN_LIST, 'skin1'));
      if (menu.players === 2) p.appendChild(choice('Player 2 plays as', menu.mode === 'rivals' ? SKIN_LIST.concat([['mongoose', 'Mongoose']]) : SKIN_LIST, 'skin2'));
      var m = menu.players === 1 ? 'coop' : menu.mode, cp = Math.max(1, P.cps[m] | 0), fs = el('fieldset'); fs.appendChild(el('legend', {}, 'Start at level (a checkpoint every 10)')); var row = el('div', { class: 'lm-row' }); fs.appendChild(row);
      var starts = []; for (var s = 1; s <= cp; s += 10) starts.push(s); if (starts.length > 8) starts = starts.slice(0, 2).concat(starts.slice(-6));
      if (starts.indexOf(menu.level) < 0) menu.level = 1;
      starts.forEach(function (s2) { var b = el('button', { type: 'button', 'aria-pressed': String(menu.level === s2), 'data-lm': 'level:' + s2 }, String(s2)); b.addEventListener('click', function () { menu.level = s2; showPanel('menu', '[data-lm="level:' + s2 + '"]'); }); row.appendChild(b); });
      p.appendChild(fs);
      p.appendChild(el('p', { class: 'lm-how' }, 'Best: level ' + (P.best[m] | 0) + ' · high score ' + (P.hi[m] | 0) + ' · eggs saved, all time: ' + (P.eggs | 0) + '. Player 1: A / D and W or Space, or the left buttons. Player 2: ← / → and ↑ or Enter, or the right buttons. A gamepad each works too. Hold Flap to keep flapping. Watch the lava: it surges and rises; fly into the rain cloud to cool it. Every 10 levels: a checkpoint and +10 KC the first time.'));
      var row2 = el('div', { class: 'lm-row' }); var go = el('button', { type: 'button', class: 'go', 'data-lm': 'start' }, 'Start'); go.addEventListener('click', function () { var md = menu.players === 1 ? 'coop' : menu.mode, s2 = menu.players === 2 ? [menu.skin1, menu.skin2] : [menu.skin1]; if (md === 'coop' && s2[1] === 'mongoose') s2[1] = 'hen'; startRun({ mode: md, players: menu.players, skins: s2, level: menu.level }); showPanel(null); last = performance.now(); });
      var cl = el('button', { type: 'button', 'data-lm': 'close' }, 'Close'); cl.addEventListener('click', close); row2.appendChild(go); row2.appendChild(cl); p.appendChild(row2);
    } else if (kind === 'pause') {
      p.appendChild(el('h2', {}, 'Paused')); p.appendChild(el('p', { class: 'lm-sub' }, 'Level ' + S.n + ' · ' + S.players.map(function (q) { return SKINS[q.kind] + ' ' + q.score; }).join(' · ')));
      var r3 = el('div', { class: 'lm-row' }); [['Resume', function () { togglePause(); }, 'resume'], ['Restart level', function () { S.paused = false; S.players.forEach(function (q) { if (q.out) { q.out = false; q.lives = 3; } }); loadLevel(S.n); showPanel(null); }, 'restart'], ['Menu', function () { S = null; showPanel('menu'); }, 'menu'], ['Close', close, 'close']].forEach(function (b) { var bt = el('button', { type: 'button', 'data-lm': b[2], class: b[2] === 'resume' ? 'go' : '' }, b[0]); bt.addEventListener('click', b[1]); r3.appendChild(bt); }); p.appendChild(r3);
    } else if (kind === 'over') {
      p.appendChild(el('h2', {}, 'Game over · level ' + S.n)); p.appendChild(el('p', { class: 'lm-sub' }, S.players.map(function (q) { return SKINS[q.kind] + ': ' + q.score + ' (' + q.eggs + ' eggs)'; }).join(' · ') + ' · checkpoint: level ' + Math.max(1, P.cps[S.mode] | 0)));
      var r4 = el('div', { class: 'lm-row' }); [['Play from level ' + Math.max(1, P.cps[S.mode] | 0), function () { var c = { mode: S.mode, players: S.players.length, skins: S.players.map(function (q) { return q.kind; }), level: Math.max(1, P.cps[S.mode] | 0) }; startRun(c); showPanel(null); }, 'again'], ['Menu', function () { S = null; showPanel('menu'); }, 'menu'], ['Close', close, 'close']].forEach(function (b) { var bt = el('button', { type: 'button', 'data-lm': b[2], class: b[2] === 'again' ? 'go' : '' }, b[0]); bt.addEventListener('click', b[1]); r4.appendChild(bt); }); p.appendChild(r4);
    }
    setTimeout(function () { var f = p.querySelector(focusSel || 'button.go') || p.querySelector('button'); if (f) f.focus(); }, 20);
  }
  function showPads(on) { var touch = opts.touch || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches); [0, 1].forEach(function (i) { ui['pad' + i].style.display = on && touch && S && S.players[i] ? 'flex' : 'none'; }); }
  function togglePause() { if (!S || S.phase === 'over') return; S.paused = !S.paused; keys = {}; tdown = {}; showPanel(S.paused ? 'pause' : null); last = performance.now(); }
  function say(t) { if (ann) ann.textContent = t; }
  function changed() { if (opts.onChange) try { opts.onChange(); } catch (e) { } }

  function loop(now) { raf = requestAnimationFrame(loop); var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (S && !panel) { var n = dt > 0.034 ? 2 : 1; for (var i = 0; i < n; i++) update(dt / n); } if (S) draw(); else drawIdle(now / 1000); }
  function drawIdle(t) { g.fillStyle = '#14101c'; g.fillRect(0, 0, W, H); g.fillStyle = '#c8320a'; g.fillRect(0, LAVA_BASE, W, H - LAVA_BASE);
    drawChicken({ x: 230, y: 300 + Math.sin(t * 3) * 20, face: 1, flapT: Math.sin(t * 9) > 0 ? 0.1 : 0 }, t, false, true); drawIziah({ x: 400, y: 280 + Math.cos(t * 2.6) * 18, face: 1, flapT: Math.sin(t * 7) > 0 ? 0.1 : 0 }, t);
    drawChicken({ x: 560, y: 310 + Math.cos(t * 3) * 20, face: -1, flapT: Math.cos(t * 9) > 0 ? 0.1 : 0 }, t, true, false); drawMongooseBody(760, 260 + Math.sin(t * 2) * 16, -1, t, false, '#8a6a44', false); drawEgg(750, 254 + Math.sin(t * 2) * 16); }

  function open(o) {
    opts = o || {}; P = opts.progress || {}; P.cps = P.cps || { coop: 1, rivals: 1 }; P.best = P.best || { coop: 0, rivals: 0 }; P.hi = P.hi || { coop: 0, rivals: 0 }; P.paid = P.paid || {}; P.eggs = P.eggs | 0;
    if (!root) build(); root.style.display = 'flex'; keys = {}; tdown = {}; S = null; fit(); showPanel('menu'); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function close() { if (!root) return; cancelAnimationFrame(raf); raf = 0; root.style.display = 'none'; S = null; panel = null; keys = {}; tdown = {}; if (opts.onClose) try { opts.onClose(); } catch (e) { } }
  function isOpen() { return !!root && root.style.display === 'flex'; }
  function playing() { return isOpen() && !!S && !panel; }
  window.LeleMoa = { open: open, close: close, isOpen: isOpen, isPlaying: playing, levelDef: levelDef, LEVELS: LEVELS, SKINS: SKINS,
    _debug: { state: function () { return S; }, step: function (dt, n) { for (var i = 0; i < (n || 1); i++) update(dt); }, press: function (i, a, on) { tdown[i + a] = on ? 1 : 0; }, start: function (c) { startRun(c); showPanel(null); }, panel: function () { return panel; }, rain: function (i) { if (S && S.cloud) rainNow(S.players[i || 0]); }, clearNow: function () { if (S) { S.queue = []; S.enemies.forEach(function (e) { e.state = 'blown'; e.egg = false; }); S.picks = []; } } } };
})();
