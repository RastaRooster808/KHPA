/* Moa Fight (v3.2): a real-time 3D platform fighter for the Hilo Moa Gym, in the browser with three.js (r128, built-in materials).
 * Two moa on a floating stage above Hilo Bay. Run, jump, double jump, attack, special, block. Every hit adds to the other moa's %,
 * and the higher the %, the farther the next hit sends it. A moa knocked past the edge of the screen floats back up on a cloud and
 * loses a feather; out of feathers, it sits down for a rest and the other moa wins. Nobody gets hurt.
 * The turn-based Moa Smash (moa-battle.js) stays as Classic.
 *
 * Architecture (mirrors the BP_FighterBase plan; each fighter is one FighterBase made of components):
 *   FighterBase ── Movement (run, jump, air control, platforms, ledge)
 *               ├─ Combat (moves with startup / active / recovery frames, hitboxes, hitstun, block)
 *               ├─ Health (%, feathers, invulnerability, the cloud ride back)
 *               ├─ Ability (the special: Rooster's Spur Spin, Big Moku's Moku Wave; Wing Boost; the Super meter)
 *               ├─ Animation (a state machine driving procedural poses: no skeletal assets)
 *               └─ Mesh (a moa built from spheres, cones and cylinders in its own colours)
 *   Fighter configs: rooster (red), bigMoku (blue), plus kalakoa and lava for later. Override any number from story.js (`fight`).
 * v4.9 frame data, the arcade way (CPS-1 style): every frame each moa has rectangles, not pixel checks.
 *   · Hurtboxes (vulnerable): body, head and legs, plus the limb a move sticks out. A peck pushes the head box forward with the
 *     animation (out in startup, full while active, back in recovery), so whiffing a move can get you hit.
 *   · Hitboxes (attack): only on a move's active frames; some moves hit harder on their first active frames (clean) than late.
 *   · Pushboxes stop moa walking through each other (you can still jump over); throw boxes decide the Wing Grab (Block + Attack):
 *     a grab beats a block, a quicker attack beats a grab, and two grabs at once bounce apart (a tech).
 *   · Invulnerability windows: Wing Boost's startup has no hurtboxes at all (it goes clean through a jump-in), Wing Flip's has no
 *     upper body (an anti-air), and a Super's startup is invulnerable too.
 *   · Hit-stop: on contact both moa freeze for 8 (light), 11 (medium), 14 (heavy) or 16 (special) frames, shorter when blocked,
 *     with a spark and a thump. Presses during the freeze are kept, so a ground normal that hits or is blocked can be cancelled
 *     straight into a Special.
 * The simulation runs at a fixed 60 steps a second on plain numbers, with a seeded random, so a match can be replayed from the
 * inputs alone (the base for online crew battles later). Rendering reads the simulation; it never feeds back into it.
 *
 *   MoaFight.open({ cfg, mode: 'gym' | 'practice', me: 'rooster', foe: 'bigMoku', cpuLevel: 1..9, foeTrainer, onResult(r), onClose })
 *   r = { won, mode, me, foe, cpuLevel, time, kos, falls, pct }
 *   MoaFight.isOpen() · MoaFight.close() · MoaFight._debug
 * Controls: touch stick + Attack / Special / Jump / Block; keyboard arrows or WASD, J attack, K special, Space jump, L block, P pause;
 * game controllers (standard mapping: stick or d-pad, A jump, X attack, B special, shoulders block, Start pause).
 */
(function () {
  'use strict';
  var FPS = 60, DT = 1 / FPS;
  /* ---------------- data: the stage, the moves, the fighters ---------------- */
  var STAGE = { half: 7, depth: 2.2, plats: [{ x0: -5.6, x1: -2.4, y: 2.8 }, { x0: 2.4, x1: 5.6, y: 2.8 }], blast: { x: 17, top: 13, bottom: -8 }, spawn: [{ x: -3.5, y: 0 }, { x: 3.5, y: 0 }] };
  // frames: [startup, active, recovery] at 60 a second. box: hit circle (x forward, y up, r) in moa units. ang: launch angle in
  // degrees from forward (90 = straight up, negative = down). base / grow: knockback at 0% and how it grows with %.
  // v4.9: box (the hit circle above) becomes a hitbox rectangle 2r wide and 1.7r tall. limb: the hurtbox the move sticks out at full
  // extension (x, y, w, h). late: from that active frame on (0 = the first), the weaker late hit. inv: [from, to, 'full' | 'upper'] in
  // the move's frames. cancel: a ground normal that hits or is blocked can be cancelled into a Special. lvl: hit-stop strength.
  var MOVES = {
    jab: { name: 'Peck', f: [4, 3, 10], dmg: 4, base: 2.6, grow: 0.05, ang: 35, box: [0.85, 0.75, 0.55], limb: [0.8, 1.15, 0.5, 0.45], cancel: true },
    side: { name: 'Peck Rush', f: [8, 4, 16], dmg: 9, base: 4.4, grow: 0.11, ang: 38, box: [1.05, 0.7, 0.65], lunge: 6, limb: [1.0, 1.05, 0.6, 0.45], cancel: true,
      late: { from: 2, dmg: 6, base: 3.4, grow: 0.08 } },
    up: { name: 'Wing Flip', f: [6, 5, 14], dmg: 7, base: 4.0, grow: 0.1, ang: 84, box: [0.25, 1.55, 0.75], limb: [0.1, 1.8, 0.95, 0.45], inv: [3, 8, 'upper'], cancel: true },
    down: { name: 'Tail Sweep', f: [7, 4, 15], dmg: 7, base: 3.6, grow: 0.09, ang: 28, box: [0.95, 0.2, 0.6], both: true, limb: [-0.85, 0.3, 0.7, 0.35], cancel: true },
    nair: { name: 'Feather Twirl', f: [4, 8, 10], dmg: 6, base: 3.0, grow: 0.07, ang: 45, box: [0, 0.65, 0.95], both: true, limb: [0, 0.75, 1.7, 0.4] },
    fair: { name: 'Spur Kick', f: [6, 4, 14], dmg: 8, base: 3.8, grow: 0.1, ang: 40, box: [0.95, 0.6, 0.62], limb: [0.8, 0.5, 0.55, 0.35], late: { from: 2, dmg: 6, base: 3.2, grow: 0.08 } },
    uair: { name: 'Sky Peck', f: [5, 5, 12], dmg: 7, base: 3.6, grow: 0.09, ang: 80, box: [0.2, 1.6, 0.7], limb: [0.15, 1.8, 0.8, 0.45] },
    dair: { name: 'Drop Peck', f: [8, 5, 16], dmg: 9, base: 3.2, grow: 0.08, ang: -65, box: [0.1, -0.15, 0.65], limb: [0.35, 0.05, 0.55, 0.4] },
    boost: { name: 'Wing Boost', f: [3, 10, 18], dmg: 5, base: 3.4, grow: 0.06, ang: 80, box: [0.2, 1.3, 0.75], rise: 13, limb: [0.1, 1.65, 0.85, 0.55], inv: [1, 5, 'full'] },
    grab: { name: 'Wing Grab', f: [5, 2, 24], throwBox: [0.75, 0.75, 0.6, 0.75], limb: [0.65, 0.8, 0.5, 0.45], hold: 18,
      toss: { name: 'Wing Toss', dmg: 8, base: 4.2, grow: 0.11, ang: 40, lvl: 'medium' } }
  };
  var SPECIALS = {
    spin: { name: 'Spur Spin', f: [6, 18, 14], dmg: 2, multi: 6, base: 1.8, grow: 0, ang: 60, box: [0, 0.65, 1.05], both: true, limb: [0, 0.75, 1.8, 0.4], lvl: 'special',
      last: { dmg: 5, base: 4.8, grow: 0.12, ang: 48 }, airLift: 4, drift: 3.5 },
    pound: { name: 'Moku Wave', f: [14, 6, 22], dmg: 12, base: 5.2, grow: 0.12, ang: 62, box: [0, 0.25, 1.5], both: true, wave: 2.6, airDrop: 18, lvl: 'special' }
  };
  // the moa's own boxes (x, y, w, h; x forward, y up from the feet; times the moa's scale), from the mesh in MoaMesh
  var BODY = { body: [0.05, 0.72, 1.15, 0.85], head: [0.4, 1.35, 0.55, 0.6], legs: [0.05, 0.2, 0.45, 0.4], tuck: [0.05, 0.42, 0.55, 0.42], tumble: [0, 0.8, 1.1, 1.25], push: [0, 0.65, 0.8, 1.3] };
  var HITSTOP = { light: 8, medium: 11, heavy: 14, special: 16, multi: 4 }, BUF = 6, CANCEL = 6;   // frames: the freeze by strength; how long a press waits; the cancel window after active
  function strength(mv, use, multiHit) { if (multiHit) return 'multi'; if (use.lvl || mv.lvl) return use.lvl || mv.lvl; var d = use.dmg; return d <= 5 ? 'light' : d <= 8 ? 'medium' : 'heavy'; }
  function rect(M, s, b, flip) { var f = flip ? -M.face : M.face; return { x: M.x + f * b[0] * s, y: M.y + b[1] * s, w: b[2] * s, h: b[3] * s }; }
  function circRect(M, s, b, flip) { var f = flip ? -M.face : M.face; return { x: M.x + f * b[0] * s, y: M.y + b[1] * s, w: 2 * b[2] * s, h: 1.7 * b[2] * s }; }
  function overlap(a, b) { return Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h; }
  var FIGHTERS = {
    rooster: { name: 'Rooster', team: 'red', teamColor: '#d2402f', style: 'All-rounder: quick pecks and the Spur Spin', body: '#8a2b1a', wing: '#d4af37', tail: ['#2f6b3a', '#d4af37', '#b3262b'], comb: '#d2232a',
      scale: 1, weight: 1, power: 1, speed: 1, jump: 1, air: 1, special: 'spin', superName: 'Golden Spur Spin' },
    bigMoku: { name: 'Big Moku', team: 'blue', teamColor: '#2f7fd2', style: 'Heavy hitter: slow, strong, hard to send flying', body: '#2f4a6b', wing: '#d4af37', tail: ['#d4af37', '#2f4a6b', '#d4af37'], comb: '#c8352c',
      scale: 1.2, weight: 1.15, power: 1.08, speed: 0.88, jump: 0.92, air: 0.9, special: 'pound', superName: 'Moku Tsunami' },
    kalakoa: { name: 'Kalakoa', team: 'green', teamColor: '#3f9a52', style: 'Quick and light', body: '#c98a2b', wing: '#2f6b3a', tail: ['#1b1b1b', '#2f6b3a', '#d4af37'], comb: '#d2232a',
      scale: 0.92, weight: 0.88, power: 0.95, speed: 1.12, jump: 1.08, air: 1.1, special: 'spin', superName: 'Rainbow Spin' },
    lava: { name: 'Lava', team: 'orange', teamColor: '#e07a2b', style: 'Strong specials', body: '#3a2a26', wing: '#e0483d', tail: ['#e07a2b', '#e0483d', '#f2c230'], comb: '#f2c230',
      scale: 1.05, weight: 1.05, power: 1.05, speed: 0.96, jump: 1, air: 0.95, special: 'pound', superName: 'Lava Wave' }
  };
  var PHYS = { run: 6.6, accel: 60, fric: 40, air: 4.8, airAccel: 26, grav: 30, fall: 13, fastFall: 19, jumpV: 11.2, djumpV: 10.2, decay: 2.2, hitstunK: 3.1, hitstunMax: 60, kbK: 3.0 };
  var MATCH = { feathers: 3, secs: 180, inv: 120, cloud: 150 };
  var LINES = { ko: '{name} floats back up on a cloud: {n} feather{s} left.', out: '{name} is out of feathers and sits down for a rest.', go: 'Go!', ready: 'Ready...',
    win: 'You win!', lose: 'Big Moku wins this one', time: 'Time!', nobody: 'Nobody gets hurt: a moa knocked off the stage floats back up on a cloud.' };

  /* ---------------- helpers ---------------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sign(v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
  function rng(seed) { var a = seed | 0; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; if (b) for (k in b) o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') ? merge(a[k], b[k]) : b[k]; return o; }
  function fill(t, v) { t = String(t || ''); for (var k in v) t = t.split('{' + k + '}').join(v[k]); return t; }
  function $(id) { return document.getElementById(id); }
  /* Deterministic math for the simulation. Online, both games run the same fight from the same inputs, so every step must give
     the same numbers on every browser. + - * / and sqrt do; Math.exp, sin, cos and hypot can differ in the last digit between
     browsers, so the simulation uses these series (built from + and * only) instead. */
  function dexp(x) { var t = 1, s = 1; for (var i = 1; i < 30; i++) { t = t * x / i; s += t; } return s; }
  var TRIG = (function () { var S = [], Cc = []; for (var d = 0; d < 360; d++) { var x = d * 0.017453292519943295; if (x > 3.141592653589793) x -= 6.283185307179586;
    var t = x, sn = x, tc = 1, cs = 1; for (var i = 1; i < 14; i++) { t = -t * x * x / ((2 * i) * (2 * i + 1)); sn += t; tc = -tc * x * x / ((2 * i - 1) * (2 * i)); cs += tc; } S.push(sn); Cc.push(cs); } return { s: S, c: Cc }; })();
  function dsin(deg) { var d = Math.round(deg) % 360; if (d < 0) d += 360; return TRIG.s[d]; }
  function dcos(deg) { var d = Math.round(deg) % 360; if (d < 0) d += 360; return TRIG.c[d]; }
  var reduce = false; try { reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

  /* =============================== THE SIMULATION =============================== */
  // An input for one step: x and y in -1..1, jump / atk / spc pressed this step, block held.
  function noInput() { return { x: 0, y: 0, jump: false, atk: false, spc: false, block: false }; }

  /* ---- Movement component: running, jumping, air control, platforms, the ledge ---- */
  function Movement(F) { this.F = F; this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.face = 1; this.ground = true; this.plat = -1; this.jumps = 1; this.drop = 0; this.ledge = 0; this.noLedge = 0; this.boostUsed = false; this.landT = 0; this.spinLift = false; }
  Movement.prototype.spawn = function (x, y, face) { this.x = x; this.y = y; this.vx = this.vy = 0; this.face = face; this.ground = true; this.plat = -1; this.jumps = 1; this.boostUsed = false; this.ledge = 0; };
  Movement.prototype.standing = function () { return this.ground; };
  Movement.prototype.step = function (inp, canAct, stun) {
    var F = this.F, D = F.def, P = PHYS, wasGround = this.ground;
    if (this.ledge > 0) {   // hanging on the edge: climb up after a moment, or with jump / toward the stage; down lets go
      this.ledge++; this.vx = this.vy = 0; var side = sign(this.x);
      if (inp.y < -0.6) { this.ledge = 0; this.vy = -2; this.noLedge = 30; }
      else if (this.ledge > 45 || inp.jump || sign(inp.x) === -side) { this.ledge = 0; this.x = side * (STAGE.half - 0.7); this.y = 0; this.ground = true; this.vy = 0; this.jumps = 1; this.boostUsed = false; if (inp.jump) { this.ground = false; this.vy = P.jumpV * D.jump * 0.9; } }
      return;
    }
    if (stun) { var k = F.match ? F.match.kDecay : dexp(-P.decay * DT); this.vx *= k; this.vy = this.vy * k - P.grav * DT; }
    else {
      var want = inp.x * (this.ground ? P.run * D.speed : P.air * D.air), acc = this.ground ? P.accel : P.airAccel * D.air;
      if (canAct && Math.abs(inp.x) > 0.15) { this.vx += clamp(want - this.vx, -acc * DT, acc * DT); if (this.ground) this.face = sign(inp.x); }
      else if (this.ground) this.vx -= clamp(this.vx, -P.fric * DT, P.fric * DT);
      if (canAct && inp.jump) {
        if (this.ground) { this.vy = P.jumpV * D.jump; this.ground = false; this.plat = -1; }
        else if (this.jumps > 0) { this.jumps--; this.vy = P.djumpV * D.jump; if (Math.abs(inp.x) > 0.3) this.vx = inp.x * P.air * D.air; F.anim.flap = 14; }
      }
      if (!this.ground) {
        var fast = canAct && inp.y < -0.6 && this.vy < 2;
        this.vy -= P.grav * (fast ? 1.6 : 1) * DT; this.vy = Math.max(this.vy, -(fast ? P.fastFall : P.fall));
      }
    }
    if (this.ground && canAct && inp.y < -0.7 && this.plat >= 0) { this.ground = false; this.drop = 12; this.plat = -1; this.vy = -1; }   // drop through a cloud platform
    var px = this.x, py = this.y; this.x += this.vx * DT; this.y += this.vy * DT; if (this.drop > 0) this.drop--; if (this.noLedge > 0) this.noLedge--;
    // the main stage: a solid block from y = -depth up to 0
    var H = STAGE.half, r = 0.35 * D.scale;
    if (this.y < 0 && this.y > -STAGE.depth && Math.abs(this.x) < H + r) {
      if (py >= 0 && this.vy <= 0) { this.y = 0; this.land(-1, stun); }
      else if (Math.abs(px) >= H + r - 0.01) { this.x = sign(px) * (H + r); this.vx = stun ? -this.vx * 0.4 : 0; }   // the side of the island
      else if (py <= -STAGE.depth) { this.y = -STAGE.depth; this.vy = Math.min(0, -this.vy * 0.3); }
      else { this.y = 0; this.land(-1, stun); }
    }
    // cloud platforms: land on them from above only
    if (!this.ground && this.vy <= 0 && this.drop <= 0) STAGE.plats.forEach(function (Q, i) { if (this.x > Q.x0 && this.x < Q.x1 && py >= Q.y - 0.001 && this.y < Q.y) { this.y = Q.y; this.land(i, stun); } }, this);
    // walking off an edge
    if (this.ground) {
      if (this.plat < 0 && Math.abs(this.x) > H) { this.ground = false; }
      else if (this.plat >= 0) { var Q = STAGE.plats[this.plat]; if (this.x < Q.x0 || this.x > Q.x1) { this.ground = false; this.plat = -1; } }
    }
    // the ledge: falling just past the edge, below the top, not tumbling
    if (!this.ground && !stun && this.noLedge <= 0 && this.vy <= 0 && Math.abs(this.x) > H && Math.abs(this.x) < H + 1.3 && this.y < 0.2 && this.y > -1.6 && F.combat.state !== 'attack') {
      this.ledge = 1; this.x = sign(this.x) * (H + r + 0.05); this.y = -0.9; this.face = -sign(this.x); this.jumps = 1; this.boostUsed = false; F.health.inv = Math.max(F.health.inv, 30); F.ev('ledge');
    }
    if (!wasGround && this.ground) { this.landT = 6; F.ev('land'); }
    if (this.landT > 0) this.landT--;
  };
  Movement.prototype.land = function (plat, stun) {
    if (stun && this.vy < -9) { this.vy = -this.vy * 0.45; this.ground = false; this.F.ev('bounce'); return; }   // tumbling hard: a bounce
    this.ground = true; this.plat = plat; this.vy = 0; this.jumps = 1; this.boostUsed = false;
  };

  /* ---- Health component: %, feathers, invulnerability, the cloud ride back ---- */
  function Health(F) { this.F = F; this.pct = 0; this.feathers = MATCH.feathers; this.inv = 0; this.ko = 0; this.cloud = 0; this.cloudX = 0; this.falls = 0; this.kos = 0; }
  Health.prototype.hurt = function (dmg) { this.pct = Math.min(999, this.pct + dmg); };
  Health.prototype.step = function (inp) {
    var M = this.F.move; if (this.inv > 0) this.inv--;
    if (this.ko > 0) { this.ko--; if (this.ko === 0) this.respawn(); return; }
    if (this.cloud > 0) { this.cloud--; M.x = this.cloudX; M.y = 6; M.vx = M.vy = 0; M.ground = false;
      if (this.cloud === 0 || (this.cloud < MATCH.cloud - 20 && (Math.abs(inp.x) > 0.4 || inp.jump || inp.y < -0.5 || inp.atk || inp.spc))) { this.cloud = 0; M.vy = inp.jump ? PHYS.jumpV * 0.6 : 0; M.jumps = 1; } }
  };
  Health.prototype.blasted = function () {
    var M = this.F.move, B = STAGE.blast; return M.x < -B.x || M.x > B.x || M.y > B.top || M.y < B.bottom;
  };
  Health.prototype.knockOut = function () { this.feathers--; this.falls++; this.ko = 60; this.F.combat.reset(); this.F.ev('ko'); };
  Health.prototype.respawn = function () {
    if (this.feathers <= 0) { this.ko = -1; return; }
    this.pct = 0; this.inv = MATCH.inv; this.cloud = MATCH.cloud; this.cloudX = this.F.side === 0 ? -2 : 2; var M = this.F.move; M.spawn(this.cloudX, 6, this.F.side === 0 ? 1 : -1); M.ground = false; this.F.ev('cloud');
  };
  Health.prototype.out = function () { return this.feathers <= 0 && this.ko !== 0; };

  /* ---- Ability component: the special, Wing Boost and the Super meter ---- */
  function Ability(F) { this.F = F; this.meter = 0; this.special = F.def.special; }
  Ability.prototype.gain = function (n) { this.meter = Math.min(100, this.meter + n); };
  Ability.prototype.ready = function () { return this.meter >= 100; };
  Ability.prototype.pick = function (inp) {   // which special for this press
    var M = this.F.move;
    if (inp.y > 0.6 && !M.boostUsed) return 'boost';
    return this.special;
  };

  /* ---- Combat component: moves, hitboxes, hitstun, block ---- */
  function Combat(F) { this.F = F; this.state = 'idle'; this.t = 0; this.move = null; this.mid = ''; this.hit = {}; this.stun = 0; this.stop = 0; this.shield = 60; this.dizzy = 0; this.sup = false;
    this.buf = { atk: 0, spc: 0, jump: 0 }; this.bd = { atk: [0, 0], spc: [0, 0] }; this.lastHit = 0; this.contact = false; this.hitStop = false; this.held = -1; this.heldBy = -1; this.tossDir = 0; }
  Combat.prototype.reset = function () { this.state = 'idle'; this.t = 0; this.move = null; this.stun = 0; this.dizzy = 0; this.sup = false; this.contact = false; this.held = -1; this.heldBy = -1; this.tossDir = 0; };
  Combat.prototype.free = function () { return this.state === 'idle' || this.state === 'run' || this.state === 'air'; };
  Combat.prototype.start = function (id, mv) { this.state = 'attack'; this.t = 0; this.move = mv; this.mid = id; this.hit = {}; this.lastHit = 0; this.contact = false; this.F.ev('swing', id); };
  Combat.prototype.dirOf = function (k, inp) {   // the stick direction for a press: now, or (stick back at rest) the one held when it was pressed
    return Math.abs(inp.x) < 0.4 && Math.abs(inp.y) < 0.4 && this.bd[k] ? this.bd[k] : [inp.x, inp.y];
  };
  Combat.prototype.choose = function (inp) {   // the move for an attack press, from direction and ground / air
    var M = this.F.move, d = this.dirOf('atk', inp), up = d[1] > 0.6, dn = d[1] < -0.6, fw = Math.abs(d[0]) > 0.5;
    if (M.ground) return up ? 'up' : dn ? 'down' : fw ? 'side' : 'jab';
    if (up) return 'uair'; if (dn) return 'dair'; if (fw && sign(d[0]) === M.face) return 'fair'; return 'nair';
  };
  Combat.prototype.special = function (inp) {   // start a Special (or Wing Boost) for a press
    var F = this.F, M = F.move, d = this.dirOf('spc', inp), sid = F.ability.pick({ x: d[0], y: d[1] });
    if (sid === 'boost') { this.sup = false; this.start('boost', MOVES.boost); return; }
    var S = SPECIALS[sid]; this.sup = false; if (F.ability.ready()) { this.sup = true; F.ability.meter = 0; F.ev('super'); } M.spinLift = M.ground ? false : M.spinLift;
    if (Math.abs(d[0]) > 0.4) M.face = sign(d[0]); this.start(sid, S);
  };
  Combat.prototype.frames = function () { var f = this.move.f; return f[0] + f[1] + f[2]; };
  Combat.prototype.active = function () { var f = this.move.f; return this.t >= f[0] && this.t < f[0] + f[1]; };
  // v4.9 frame numbers: the frame a move starts is frame 1 (t = 0). Startup is frames 1..f0, active f0+1..f0+f1, then recovery.
  Combat.prototype.frameNo = function () { return this.t + 1; };
  Combat.prototype.phase = function () { if (this.state !== 'attack' || !this.move) return ''; var f = this.move.f, n = this.t + 1; return n <= f[0] ? 'startup' : n <= f[0] + f[1] ? 'active' : 'recovery'; };
  Combat.prototype.ext = function () {   // how far the move is stuck out (0..1): rises through startup, full while active, back in recovery (the pose uses it too)
    if (this.state !== 'attack' || !this.move) return 0; var f = this.move.f, t = this.t;
    return t < f[0] ? t / f[0] : t < f[0] + f[1] ? 1 : Math.max(0, 1 - (t - f[0] - f[1]) / f[2]);
  };
  Combat.prototype.invNow = function () {   // 'full' (no hurtboxes), 'upper' (no head or raised limb) or ''
    if (this.state !== 'attack' || !this.move) return ''; var w = this.move.inv, n = this.t + 1;
    if (w && n >= w[0] && n <= w[1]) return w[2];
    if (this.sup && n <= 6) return 'full';   // a Super's startup
    return '';
  };
  Combat.prototype.step = function (inp) {
    var F = this.F, M = F.move, D = F.def;
    // presses are read even during hit-stop: one made during the freeze waits until it ends (the input buffer)
    ['atk', 'spc', 'jump'].forEach(function (k) {
      if (inp[k]) { this.buf[k] = BUF + Math.max(0, this.stop); if (this.bd[k]) this.bd[k] = [inp.x, inp.y]; }
      else if (this.buf[k] > 0 && this.stop <= 0) this.buf[k]--;
    }, this);
    if (this.stop > 0) { this.stop--; if (this.stop === 0) this.hitStop = false; return 'stop'; }
    if (F.health.ko !== 0 || F.health.cloud > 0) return 'out';
    if (this.state === 'held') return 'held';   // the other moa moves you (Match.throwTick)
    if (this.state === 'throw') return 'throw';
    if (this.stun > 0) { this.stun--; this.state = 'hitstun'; if (this.stun === 0) this.state = M.ground ? 'idle' : 'air'; return 'stun'; }
    if (this.dizzy > 0) { this.dizzy--; this.state = 'dizzy'; if (this.dizzy === 0) { this.state = 'idle'; this.shield = 30; } return 'stun'; }
    if (M.ledge > 0) { this.state = 'ledge'; return 'ledge'; }
    if (this.state === 'attack') {
      this.t++; var mv = this.move;
      if (mv.lunge && this.t === mv.f[0]) M.vx = M.face * mv.lunge * D.speed;
      if (this.mid === 'boost' && this.t === mv.f[0]) { M.vy = mv.rise * D.jump; M.ground = false; M.plat = -1; M.boostUsed = true; M.jumps = 0; }
      if (this.mid === 'spin' && this.t === mv.f[0] && !M.ground && !M.spinLift) { M.vy = Math.max(M.vy, mv.airLift); M.spinLift = true; }
      if (this.mid === 'spin') M.vx += clamp(inp.x * mv.drift - M.vx, -20 * DT, 20 * DT);
      if (this.mid === 'pound' && this.t === 1 && !M.ground) M.vy = -mv.airDrop;
      if (mv.cancel && this.contact && this.buf.spc > 0 && this.t <= mv.f[0] + mv.f[1] + CANCEL) { this.buf.spc = 0; F.ev('cancel', this.mid); this.special(inp); if (M.ground && this.mid !== 'boost') M.vx = M.face * 5.5 * D.speed; return 'attack'; }   // it connected: a Special cuts the recovery short (with a step in, so it can reach)
      if (M.ground && (this.mid === 'nair' || this.mid === 'fair' || this.mid === 'uair' || this.mid === 'dair')) { this.state = 'land'; this.t = 0; this.move = null; return 'land'; }   // landing cancels an air move (short landing lag)
      if (this.t < this.frames()) return 'attack';
      this.state = M.ground ? 'idle' : 'air'; this.move = null; this.sup = false;   // v4.9: recovery over, free to act on this very frame (it used to waste one)
    }
    if (this.state === 'land' || this.state === 'tossEnd') { this.t++; if (this.t >= (this.state === 'land' ? 5 : 10)) this.state = 'idle'; return 'land'; }
    // the Wing Grab: Block + Attack on the ground (straight out of a block, too)
    if (this.buf.atk > 0 && inp.block && M.ground) { this.buf.atk = 0; var dg = this.dirOf('atk', inp); if (Math.abs(dg[0]) > 0.4) M.face = sign(dg[0]); this.start('grab', MOVES.grab); return 'attack'; }   // (faces the way the stick points, like any attack)
    // blocking (on the ground)
    if (inp.block && M.ground) { this.state = 'shield'; this.shield = Math.max(0, this.shield - 0.12); M.vx *= 0.8; if (this.shield <= 0) { this.dizzy = 80; F.ev('dizzy'); } return 'shield'; }
    if (this.state === 'shield') this.state = 'idle';
    this.shield = Math.min(60, this.shield + 0.25);
    // start a move
    if (this.buf.spc > 0) { this.buf.spc = 0; this.special(inp); return 'attack'; }
    if (this.buf.atk > 0) { this.buf.atk = 0; var id = this.choose(inp), d = this.dirOf('atk', inp); if (M.ground && Math.abs(d[0]) > 0.4) M.face = sign(d[0]); this.start(id, MOVES[id]); return 'attack'; }
    this.state = M.ground ? (Math.abs(M.vx) > 0.6 ? 'run' : 'idle') : 'air';
    return 'free';
  };
  // v4.9 the boxes for this frame, in world space: {x, y, w, h} centred on (x, y)
  Combat.prototype.boxes = function () {   // hitboxes: only on active frames
    if (this.state !== 'attack' || !this.move || !this.move.box || !this.active()) return null; var mv = this.move, M = this.F.move, s = this.F.def.scale * (this.sup ? 1.25 : 1), b = mv.box, out = [circRect(M, s, b)];
    if (mv.both && b[0] > 0.05) out.push(circRect(M, s, b, true));
    if (mv.wave && M.ground) { out.push({ x: M.x + mv.wave * s, y: M.y + 0.3, w: 1.6 * s, h: 1.36 * s }); out.push({ x: M.x - mv.wave * s, y: M.y + 0.3, w: 1.6 * s, h: 1.36 * s }); }
    return out;
  };
  Combat.prototype.hurtBoxes = function (all) {   // hurtboxes (all: also the ones an invulnerability window has switched off, for the viewer)
    var F = this.F, M = F.move, H = F.health, s = F.def.scale, st = this.state;
    if (H.ko !== 0 || H.cloud > 0) return [];
    var inv = all ? '' : H.inv > 0 ? 'full' : this.invNow(); if (inv === 'full') return [];
    if (st === 'hitstun' || st === 'held') return [rect(M, s, BODY.tumble)];
    var out = [rect(M, s, BODY.body), rect(M, s, M.ground ? BODY.legs : BODY.tuck)];
    if (inv !== 'upper') out.push(rect(M, s, BODY.head));
    var mv = this.move, k = this.ext();
    if (st === 'attack' && mv && mv.limb && k > 0.25) {   // the limb the move sticks out, moving with the animation
      var L = mv.limb, b = [0.25 + (L[0] - 0.25) * k, 0.9 + (L[1] - 0.9) * k, L[2], L[3]];
      if (!(inv === 'upper' && b[1] > 1.0)) { out.push(rect(M, s, b)); if (mv.both && Math.abs(b[0]) > 0.05) out.push(rect(M, s, b, true)); }
    }
    return out;
  };
  Combat.prototype.hurt = function () { return this.hurtBoxes(); };
  Combat.prototype.throwBox = function () { return this.state === 'attack' && this.mid === 'grab' && this.move && this.active() ? rect(this.F.move, this.F.def.scale, this.move.throwBox) : null; };
  Combat.prototype.pushBox = function () { var H = this.F.health; return H.ko !== 0 || H.cloud > 0 || this.state === 'held' || this.state === 'throw' ? null : rect(this.F.move, this.F.def.scale, BODY.push); };
  Combat.prototype.throwable = function () {   // grabs need you on the ground and not already hit, held, invulnerable or hanging on the ledge
    var F = this.F, H = F.health, st = this.state; return F.move.ground && H.ko === 0 && H.cloud === 0 && H.inv <= 0 && F.move.ledge <= 0 && st !== 'hitstun' && st !== 'held' && st !== 'throw' && this.invNow() !== 'full';
  };

  /* ---- Animation component: the state machine that poses the mesh (read-only on the simulation) ---- */
  function Animation(F) { this.F = F; this.flap = 0; this.squash = 0; this.spin = 0; this.walk = 0; this.blink = 0; }
  Animation.prototype.pose = function (t) {   // returns pose numbers for the mesh
    var F = this.F, M = F.move, C = F.combat, st = C.state, p = { lean: 0, head: 0, wingL: 0.15, wingR: 0.15, wingUp: 0, legA: 0, legB: 0, tuck: 0, spin: 0, tumble: 0, sy: 1, bob: 0, open: 0 };
    if (this.flap > 0) this.flap--; if (M.landT > 0) this.squash = M.landT;
    if (st === 'run') { this.walk += Math.abs(M.vx) * DT * 2.4; p.legA = Math.sin(this.walk * 3.2) * 0.7; p.legB = -p.legA; p.lean = 0.18; p.bob = Math.abs(Math.sin(this.walk * 3.2)) * 0.06; p.head = Math.sin(this.walk * 6.4) * 0.05; }
    else if (st === 'idle' || st === 'land') { p.bob = Math.sin(t * 3.4) * 0.025; p.wingL = p.wingR = 0.12 + Math.sin(t * 1.7) * 0.03; }
    else if (st === 'air' || st === 'ledge') { p.tuck = 0.6; p.wingUp = this.flap > 0 ? Math.sin(this.flap * 0.9) * 0.9 : M.vy > 0 ? 0.35 : 0.6; p.wingL = p.wingR = 0.5; }
    if (st === 'attack') {
      var mv = C.move, f = mv.f, k = C.ext(), id = C.mid;   // (the same reach the limb hurtbox uses)
      if (id === 'jab' || id === 'side' || id === 'fair') { p.lean = 0.45 * k; p.head = 0.35 * k; p.open = k; if (id === 'fair') { p.legA = 1.2 * k; p.tuck = 0.3; } }
      else if (id === 'up' || id === 'uair' || id === 'boost') { p.wingUp = 1.3 * k; p.wingL = p.wingR = 0.9 * k; p.lean = -0.25 * k; p.head = -0.2 * k; }
      else if (id === 'down') { p.lean = 0.3 * k; p.spin = Math.PI * 2 * clamp(C.t / (f[0] + f[1]), 0, 1); }
      else if (id === 'nair' || id === 'spin') { p.spin = (C.t / (id === 'spin' ? 4 : 6)) * Math.PI * (k > 0.05 ? 1 : 0); p.wingL = p.wingR = 0.9 * k; }
      else if (id === 'dair') { p.lean = 1.1 * k; p.head = 0.4 * k; p.tuck = 0.8; }
      else if (id === 'pound') { p.sy = 1 - 0.25 * k; p.wingUp = 1.2 * (1 - k); p.wingL = p.wingR = 1.1 * k; }
      else if (id === 'grab') { p.lean = 0.35 * k; p.wingL = p.wingR = 1.2 * k; p.wingUp = 0.3 * k; p.head = 0.15 * k; }
    }
    if (st === 'throw') { p.lean = 0.2; p.wingL = p.wingR = 1.2; p.wingUp = 0.5 + Math.sin(C.t * 0.7) * 0.2; }   // holding on, then the toss
    if (st === 'held') { p.tumble = 0.25; p.wingUp = Math.sin(t * 18) * 0.8; p.wingL = p.wingR = 0.8; }
    if (st === 'tossEnd') { p.lean = -0.15; p.wingL = p.wingR = 0.9 * (1 - C.t / 10); }
    if (st === 'hitstun') p.tumble = C.stun > 18 ? (t * 12) % (Math.PI * 2) : 0.35;
    if (st === 'shield') { p.wingL = p.wingR = 1.1; p.lean = -0.1; }
    if (st === 'dizzy') { p.head = Math.sin(t * 8) * 0.3; p.bob = Math.sin(t * 4) * 0.05; }
    if (this.squash > 0) { p.sy *= 1 - this.squash * 0.035; this.squash--; }
    return p;
  };

  /* ---- FighterBase: one moa made of the components ---- */
  function FighterBase(id, side, over) {
    this.id = id; this.side = side; this.def = merge(FIGHTERS[id] || FIGHTERS.rooster, over || {}); this.events = [];
    this.move = new Movement(this); this.health = new Health(this); this.ability = new Ability(this); this.combat = new Combat(this); this.anim = new Animation(this);
    var S = STAGE.spawn[side]; this.move.spawn(S.x, S.y, side === 0 ? 1 : -1);
  }
  FighterBase.prototype.ev = function (type, a) { this.events.push({ type: type, a: a }); };
  FighterBase.prototype.step = function (inp) {
    this.health.step(inp); var r = this.combat.step(inp); if (r === 'stop' || r === 'out' || r === 'held' || r === 'throw') return;   // frozen in hit-stop; held or holding
    var canAct = this.combat.free() || this.combat.state === 'land';
    var jumpIn = { x: inp.x, y: inp.y, jump: this.combat.buf.jump > 0 && canAct, atk: false, spc: false, block: false };
    if (jumpIn.jump) this.combat.buf.jump = 0;
    var moveIn = this.combat.state === 'attack' && !this.move.ground ? { x: inp.x * 0.6, y: inp.y, jump: false } : this.combat.state === 'attack' || this.combat.state === 'shield' || this.combat.state === 'dizzy' || this.combat.state === 'tossEnd' ? { x: 0, y: 0, jump: false } : jumpIn;
    this.move.step(moveIn, this.combat.state !== 'attack' || !this.move.ground, this.combat.state === 'hitstun');
  };

  /* ---- the match: two fighters, hits between them, ring-outs, the clock ---- */
  function Match(opts) {
    this.seed = opts.seed || 7; this.rand = rng(this.seed); this.frame = 0; this.secs = opts.secs || MATCH.secs; this.over = false; this.winner = -1; this.why = '';
    this.f = [new FighterBase(opts.me || 'rooster', 0, opts.meOver), new FighterBase(opts.foe || 'bigMoku', 1, opts.foeOver)]; this.events = []; this.start = opts.countdown == null ? 90 : opts.countdown;
    this.kDecay = dexp(-PHYS.decay * DT); var self = this; this.f.forEach(function (F) { F.match = self; });
  }
  // the whole simulation state as plain data (exact numbers), and back: for rollback and for fixing a game that drifted
  function cpo(o, skip) { var r = {}; for (var k in o) { if (skip && skip[k]) continue; var v = o[k]; if (typeof v === 'function' || k === 'F') continue; r[k] = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; } return r; }
  var C_SKIP = { move: 1 };
  Match.prototype.save = function () {
    return { fr: this.frame, st: this.start, ov: this.over, w: this.winner, why: this.why, f: this.f.map(function (F) { var c = cpo(F.combat, C_SKIP); c.mv = F.combat.move ? F.combat.mid : null; return { m: cpo(F.move), h: cpo(F.health), a: F.ability.meter, c: c }; }) };
  };
  Match.prototype.load = function (S) {
    this.frame = S.fr; this.start = S.st; this.over = S.ov; this.winner = S.w; this.why = S.why; this.events.length = 0;
    this.f.forEach(function (F, i) { var D = S.f[i], k; for (k in D.m) F.move[k] = D.m[k]; for (k in D.h) F.health[k] = D.h[k]; F.ability.meter = D.a;
      for (k in D.c) if (k !== 'mv') F.combat[k] = D.c[k] && typeof D.c[k] === 'object' ? JSON.parse(JSON.stringify(D.c[k])) : D.c[k];
      F.combat.move = D.c.mv ? (MOVES[D.c.mv] || SPECIALS[D.c.mv] || null) : null; F.events.length = 0; });
  };
  Match.prototype.sum = function () { var s = JSON.stringify(this.save()), h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  Match.prototype.step = function (inA, inB) {
    if (this.over) return; this.frame++;
    if (this.start > 0) { this.start--; if (this.start === 0) this.events.push({ type: 'go' }); return; }
    var A = this.f[0], B = this.f[1], iA = inA || noInput(), iB = inB || noInput(); A.step(iA); B.step(iB);
    this.throwTick(A, iA); this.throwTick(B, iB);   // v4.9: a grab in progress
    this.grabs(A, B);   // throw boxes first: a grab that lands this frame beats an attack landing on the same frame
    this.hits(A, B); this.hits(B, A);
    this.push(A, B);   // pushboxes: moa don't walk through each other
    [A, B].forEach(function (F) { if (F.health.ko === 0 && F.health.cloud === 0 && F.health.blasted()) { F.health.knockOut(); var O = F === A ? B : A; O.health.kos++; } });
    [A, B].forEach(function (F) { F.events.forEach(function (e) { e.side = F.side; this.events.push(e); }, this); F.events.length = 0; }, this);
    var outA = A.health.out(), outB = B.health.out();
    if (outA || outB) { this.over = true; this.winner = outA && outB ? -1 : outA ? 1 : 0; this.why = 'feathers'; }
    else if (this.frame - 90 >= this.secs * FPS) { this.over = true; this.why = 'time'; var a = A.health.feathers, b = B.health.feathers; this.winner = a !== b ? (a > b ? 0 : 1) : A.health.pct !== B.health.pct ? (A.health.pct < B.health.pct ? 0 : 1) : -1; }
  };
  Match.prototype.timeLeft = function () { return Math.max(0, this.secs - Math.max(0, this.frame - 90) / FPS); };
  Match.prototype.hits = function (F, O) {   // a hitbox on an active frame against the other moa's hurtboxes this frame
    var bx = F.combat.boxes(); if (!bx) return;
    if (O.health.ko !== 0 || O.health.cloud > 0 || O.combat.state === 'held') return;
    var mv = F.combat.move, multi = mv.multi, C = F.combat;
    if (multi) { if (C.t - C.lastHit < multi && C.lastHit) return; } else if (C.hit[O.side]) return;
    var hb = O.combat.hurtBoxes(), at = null;
    for (var i = 0; i < bx.length && !at; i++) for (var j = 0; j < hb.length; j++) if (overlap(bx[i], hb[j])) { var a = bx[i], b = hb[j];
      at = { x: (Math.max(a.x - a.w / 2, b.x - b.w / 2) + Math.min(a.x + a.w / 2, b.x + b.w / 2)) / 2, y: (Math.max(a.y - a.h / 2, b.y - b.h / 2) + Math.min(a.y + a.h / 2, b.y + b.h / 2)) / 2 }; break; }   // the middle of the overlap: where the spark goes
    if (!at) return;
    C.hit[O.side] = true; C.lastHit = C.t || 1; C.contact = true;
    var f = mv.f, lastHit = multi && C.t >= f[0] + f[1] - multi, use = lastHit && mv.last ? mv.last : mv, multiHit = !!multi && !lastHit;
    if (!multi && mv.late && C.t - f[0] >= mv.late.from) use = merge(mv, merge(mv.late, { name: mv.name + ' (late)' }));   // the weaker late part of the active frames
    var dir = sign(O.move.x - F.move.x) || F.move.face;
    if (!(mv.both || mv.wave)) dir = F.move.face;
    // blocked: a shorter freeze, both pushed apart
    if (O.combat.state === 'shield' && sign(F.move.x - O.move.x) !== 0) {
      var dmgB = Math.round(use.dmg * F.def.power * (C.sup ? 1.5 : 1)), hsB = Math.max(5, HITSTOP[strength(mv, use, multiHit)] - 4);
      O.combat.shield -= dmgB * 1.6; O.combat.stop = F.combat.stop = hsB; O.combat.hitStop = true; O.move.vx = dir * 2.5; F.move.vx = -dir * 1.5; F.ev('block', O.side); O.ev('blocked', { hs: hsB, x: at.x, y: at.y });
      if (O.combat.shield <= 0) { O.combat.dizzy = 80; O.combat.state = 'dizzy'; O.ev('dizzy'); }
      return;
    }
    this.applyHit(F, O, mv, use, dir, multiHit, at);
  };
  Match.prototype.applyHit = function (F, O, mv, use, dir, multiHit, at) {   // damage, knockback, hitstun and hit-stop (both moa freeze; the one hit shakes)
    var C = F.combat, sup = C.sup ? 1.5 : 1, dmg = Math.round(use.dmg * F.def.power * sup), lvl = strength(mv, use, multiHit), hs = HITSTOP[lvl];
    O.health.hurt(dmg); F.ability.gain(dmg * 2.2); O.ability.gain(dmg * 1.2);
    var kb = (use.base + (use.grow || 0) * O.health.pct * F.def.power) * sup / O.def.weight + (C.sup ? 2 : 0), sp = kb * PHYS.kbK, ang = use.ang == null ? 45 : use.ang;
    O.move.vx = dcos(ang) * sp * dir; O.move.vy = dsin(ang) * sp; O.move.ground = O.move.vy <= 0 && O.move.ground; if (O.move.vy > 0) { O.move.ground = false; O.move.plat = -1; } O.move.ledge = 0;
    O.combat.state = 'hitstun'; O.combat.stun = Math.min(PHYS.hitstunMax, Math.round(kb * PHYS.hitstunK)); O.combat.move = null; O.combat.heldBy = -1;
    O.combat.stop = hs; F.combat.stop = hs; O.combat.hitStop = true; F.combat.hitStop = false;
    O.move.face = -dir; F.ev('hit', { dmg: dmg, kb: kb, x: at ? at.x : (F.move.x + O.move.x) / 2, y: at ? at.y : O.move.y + 0.8, big: kb > 9 || C.sup, hs: hs, lvl: lvl, mv: use.name || mv.name });
  };
  Match.prototype.grabs = function (A, B) {   // a throw box on an active grab frame against a throwable moa's pushbox
    var ta = A.combat.throwBox(), tb = B.combat.throwBox(); if (!ta && !tb) return;
    var pa = A.combat.pushBox(), pb = B.combat.pushBox(), ca = !!(ta && pb && overlap(ta, pb) && B.combat.throwable()), cb = !!(tb && pa && overlap(tb, pa) && A.combat.throwable());
    if (ca && cb) {   // both grabbed at once: a tech, they bounce apart
      [A, B].forEach(function (F) { var O = F === A ? B : A; F.combat.state = 'land'; F.combat.t = -6; F.combat.move = null; F.move.vx = (sign(F.move.x - O.move.x) || (F.side ? 1 : -1)) * 4; F.combat.stop = 6; });
      A.ev('tech', { x: (A.move.x + B.move.x) / 2, y: A.move.y + 0.8 }); return;
    }
    var F = ca ? A : cb ? B : null; if (!F) return; var O = F === A ? B : A;
    F.combat.state = 'throw'; F.combat.t = 0; F.combat.held = O.side; F.combat.tossDir = 0; F.combat.move = null;
    O.combat.state = 'held'; O.combat.heldBy = F.side; O.combat.move = null; O.combat.stun = 0; O.combat.dizzy = 0; O.combat.t = 0; O.move.vx = O.move.vy = 0; O.move.face = -F.move.face;
    F.ev('grab', { x: (F.move.x + O.move.x) / 2, y: O.move.y + 0.8 });
  };
  Match.prototype.throwTick = function (F, inp) {   // holding on for MOVES.grab.hold frames, then the toss (hold away from them for a back toss)
    var C = F.combat; if (C.state !== 'throw') return; var O = this.f[C.held];
    if (!O || O.combat.state !== 'held') { C.state = 'idle'; C.held = -1; return; }
    if (C.stop > 0) return;
    C.t++; O.move.x = F.move.x + F.move.face * 0.95 * F.def.scale; O.move.y = F.move.y; O.move.vx = O.move.vy = 0;
    if (Math.abs(inp.x) > 0.5) C.tossDir = sign(inp.x);
    if (C.t >= MOVES.grab.hold) {
      var dir = C.tossDir || F.move.face; C.state = 'tossEnd'; C.t = 0; C.held = -1; C.tossDir = 0; O.combat.heldBy = -1;
      if (dir !== F.move.face) { F.move.face = dir; O.move.x = F.move.x + dir * 0.95 * F.def.scale; }   // a back toss: swing them round first
      this.applyHit(F, O, MOVES.grab, MOVES.grab.toss, dir, false, { x: O.move.x, y: O.move.y + 0.8 });
    }
  };
  Match.prototype.push = function (A, B) {   // overlapping pushboxes slide apart (a moa at the edge of the stage stays put, the other moves)
    var pa = A.combat.pushBox(), pb = B.combat.pushBox(); if (!pa || !pb || !overlap(pa, pb)) return;
    var dx = B.move.x - A.move.x, d = dx > 0 ? 1 : dx < 0 ? -1 : 1, ox = (pa.w + pb.w) / 2 - Math.abs(dx), H = STAGE.half - 0.05, ka = 0.5, kb = 0.5;
    if (A.move.ground && Math.abs(A.move.x) >= H && sign(A.move.x) === -d) { ka = 0; kb = 1; }
    else if (B.move.ground && Math.abs(B.move.x) >= H && sign(B.move.x) === d) { ka = 1; kb = 0; }
    A.move.x -= d * ox * ka; B.move.x += d * ox * kb;
  };
  // a snapshot of everything the simulation needs (for online play later, and for tests)
  Match.prototype.snap = function () { return JSON.parse(JSON.stringify({ frame: this.frame, start: this.start, over: this.over, winner: this.winner, f: this.f.map(function (F) { return { m: strip(F.move), h: strip(F.health), c: strip(F.combat), a: { meter: F.ability.meter } }; }) })); };
  function strip(o) { var r = {}; for (var k in o) if (k !== 'F' && typeof o[k] !== 'function') r[k] = o[k]; return r; }

  /* ---------------- the CPU: watches with a delay, closes in, attacks, blocks, comes back to the stage ---------------- */
  function CPU(level, seed) { this.L = clamp(level | 0 || 3, 1, 9); this.r = rng(seed || 11); this.hist = []; this.hold = 0; this.plan = null; this.cool = 0; }
  CPU.prototype.input = function (me, foe) {
    var L = this.L, R = this.r, inp = noInput(), M = me.move, react = Math.max(5, 26 - L * 2.4);
    this.hist.push({ x: foe.move.x, y: foe.move.y, st: foe.combat.state, act: foe.combat.state === 'attack' }); if (this.hist.length > 40) this.hist.shift();
    var seen = this.hist[Math.max(0, this.hist.length - 1 - Math.round(react))], dx = seen.x - M.x, dy = seen.y - M.y, dist = Math.abs(dx), H = STAGE.half;
    if (me.health.cloud > 0) { if (R() < 0.02 + L * 0.004) inp.x = -sign(M.x) || 1; return inp; }
    // off the stage: come back
    if (Math.abs(M.x) > H - 0.2 && !M.ground) {
      inp.x = -sign(M.x);
      if (M.vy < 0 && M.y < 0.8) { if (M.jumps > 0) inp.jump = true; else if (!M.boostUsed && M.y < -0.3) { inp.y = 1; inp.spc = true; } }
      return inp;
    }
    if (this.cool > 0) this.cool--;
    if (this.hold > 0 && this.plan) { this.hold--; var p = this.plan; inp.x = p.x || 0; inp.y = p.y || 0; inp.block = !!p.block; return inp; }
    this.plan = null;
    // v4.9: cancel a normal that connected into the Special; grab a moa that keeps blocking; meet a jump-in with Wing Boost (its startup is invulnerable)
    var mc = me.combat;
    if (mc.state === 'attack' && mc.contact && mc.move && mc.move.cancel && R() < 0.03 * L) { inp.spc = true; inp.x = sign(dx) * 0.3; return inp; }
    if (seen.st === 'shield' && dist < 2.4 && dist >= 1.25 * me.def.scale && Math.abs(dy) < 0.5 && M.ground && R() < 0.2 + L * 0.06) { inp.x = sign(dx); return inp; }   // a moa that keeps blocking: walk in to grab it
    if (dist < 1.25 * me.def.scale && Math.abs(dy) < 0.5 && M.ground && foe.move.ground && this.cool === 0 && R() < (seen.st === 'shield' ? 0.05 + L * 0.04 : 0.004 * L)) { inp.block = true; inp.atk = true; inp.x = sign(dx) * 0.6; this.cool = 30; return inp; }   // mostly against a block; now and then as a mix-up
    if (seen.act && dy > 0.7 && dy < 2.4 && dist < 1.4 && M.ground && !M.boostUsed && this.cool === 0 && R() < 0.01 + L * 0.02) { inp.y = 1; inp.spc = true; this.cool = 40; return inp; }
    // block an attack that's coming
    if (seen.act && dist < 2.4 && Math.abs(dy) < 1.6 && M.ground && R() < 0.08 + L * 0.055) { this.plan = { block: true }; this.hold = 10 + Math.round(R() * 10); inp.block = true; return inp; }
    var edge = Math.abs(M.x) > H - 1.2 && sign(M.x) === sign(-dx) * -1;
    if (dist > 1.5 * me.def.scale || Math.abs(dy) > 2) {
      inp.x = sign(dx); if (edge && Math.abs(seen.x) > H) inp.x = 0;   // don't run off after them
      if (dy > 1.6 && M.ground && R() < 0.05 + L * 0.01) inp.jump = true;
      if (!M.ground && dy > 0.8 && M.jumps > 0 && M.vy < 0 && R() < 0.1) inp.jump = true;
      if (this.cool === 0 && dist < 3.2 && Math.abs(dy) < 1 && R() < 0.02 * L) { inp.spc = true; this.cool = 40; }
      return inp;
    }
    // in range: face them and pick a move (sometimes wait: easier CPUs hesitate more)
    if (this.cool > 0 || R() > 0.18 + L * 0.06) { inp.x = R() < 0.3 ? -sign(dx) * 0.3 : 0; return inp; }
    this.cool = Math.max(6, 30 - L * 2.5);
    var fpct = foe.health.pct, nearEdge = Math.abs(seen.x) > H - 2.5;
    if (dy > 1) { inp.y = 1; inp.atk = true; }
    else if (!M.ground) { inp.x = sign(dx); inp.atk = true; }
    else { var q = R(); if ((fpct > 70 && nearEdge && q < 0.6) || q < 0.3) { inp.x = sign(dx); inp.atk = true; } else if (q < 0.55) { inp.x = 0.2 * sign(dx); inp.atk = true; } else if (q < 0.75) { inp.y = -1; inp.atk = true; } else { inp.x = sign(dx) * 0.5; inp.spc = true; } }
    if (Math.abs(inp.x) < 0.4 && M.face !== sign(dx)) inp.x = sign(dx) * 0.45;   // turn to face them first
    return inp;
  };


  /* ---------------- online: rollback netcode for crew-room fights ---------------- */
  // Both games run the whole fight; only inputs travel (a few letters every 8 steps: under 8 messages a second each). Your own input is used NET.delay steps late,
  // so the other game usually has it in time. When it doesn't, the game guesses (the crew mate keeps holding what they held, with no
  // new presses), and when the real input turns out different, it rewinds to that step and plays forward again (rollback). A game
  // that gets too far ahead waits, and one a little ahead skips a beat now and then so they stay level. Every 60 steps both games
  // compare a checksum; if they ever differ, the host's game (side 0) sends its state and the other game takes it.
  var NET = { delay: 4, maxAhead: 30, every: 8, keep: 300, hist: 120, sumEvery: 60, lost: 9000 };
  function qz(v) { return v > 0.75 ? 4 : v > 0.25 ? 3 : v < -0.75 ? 0 : v < -0.25 ? 1 : 2; }
  var QV = [-1, -0.5, 0, 0.5, 1];
  function encIn(i) { var c = qz(i.x) * 5 + qz(i.y) + 25 * ((i.jump ? 1 : 0) | (i.atk ? 2 : 0) | (i.spc ? 4 : 0) | (i.block ? 8 : 0)); return ('0' + c.toString(36)).slice(-2); }
  function decIn(code) { var c = parseInt(code, 36) || 0, b = Math.floor(c / 25), r = c % 25; return { x: QV[Math.floor(r / 5)], y: QV[r % 5], jump: !!(b & 1), atk: !!(b & 2), spc: !!(b & 4), block: !!(b & 8) }; }
  function hold(code) { var i = decIn(code); i.jump = i.atk = i.spc = false; return encIn(i); }   // a guess: keep holding, no new presses
  var NEUTRAL = encIn(noInput());
  function hashState(S) { var s = JSON.stringify(S), h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  function NetSession(M, side, send) {
    this.M = M; this.side = side; this.send = send; this.f = 0; this.loc = {}; this.rem = {}; this.pred = {}; this.states = {}; this.mine = {}; this.theirs = {};
    for (var i = 0; i < NET.delay; i++) { this.loc[i] = NEUTRAL; this.rem[i] = NEUTRAL; }
    this.remLast = NET.delay - 1; this.ack = NET.delay - 1; this.shown = -1; this.rolls = 0; this.maxRoll = 0; this.stalls = 0; this.skips = 0; this.fixes = 0; this.desyncs = 0; this.lastMsg = Date.now(); this.skipped = false; this.remF = 0; this.remAdv = 0;
  }
  NetSession.prototype.inputs = function (f) {
    var l = this.loc[f] || NEUTRAL, r = this.rem[f];
    if (r == null) { r = hold(this.rem[this.remLast] || NEUTRAL); this.pred[f] = r; }
    var a = decIn(l), b = decIn(r); return this.side === 0 ? [a, b] : [b, a];
  };
  NetSession.prototype.done = function () { return this.M.over && this.M.frame - 1 <= this.remLast; };   // the step that ended it is confirmed (M.frame stops counting once it's over)
  NetSession.prototype.adv = function () { return this.f - this.remF; };   // how far ahead we look (their last reported step is a little old)
  NetSession.prototype.ready = function () {   // 'step', 'stall' (too far ahead: wait), 'skip' (a little ahead: skip a beat) or 'over'
    if (this.done()) { if (!this.endSent) { this.endSent = true; this.flush(); } return 'over'; }
    if (this.f - (this.remLast + 1) >= NET.maxAhead) { this.stalls++; return 'stall'; }
    // both games see the other a little behind (the network delay); half the difference is how far ahead we really are
    if ((this.adv() - this.remAdv) / 2 > NET.every / 2 + 1 && this.f % 5 === 0 && !this.skipped) { this.skipped = true; this.skips++; return 'skip'; }
    this.skipped = false; return 'step';
  };
  NetSession.prototype.step = function (inp) {
    this.loc[this.f + NET.delay] = encIn(inp); this.states[this.f] = this.M.save();
    var io = this.inputs(this.f); this.M.step(io[0], io[1]); this.f++;
    if (this.f % NET.every === 0) this.flush();
    this.check(); this.trim();
  };
  NetSession.prototype.flush = function () {
    var top = this.f - 1 + NET.delay, from = Math.max(this.ack + 1, top - NET.hist), s = '';
    for (var i = from; i <= top; i++) s += this.loc[i] || NEUTRAL;
    if (s) this.send({ k: 'in', f: from, s: s, a: this.remLast, n: this.f, v: this.adv() });
  };
  NetSession.prototype.onMsg = function (m) {
    if (!m || typeof m !== 'object') return; this.lastMsg = Date.now();
    if (m.k === 'in') {
      if (typeof m.a === 'number' && m.a > this.ack) this.ack = m.a; if (typeof m.n === 'number' && m.n > this.remF) this.remF = m.n; if (typeof m.v === 'number') this.remAdv = m.v;
      var s = String(m.s || ''), f0 = m.f | 0, wrong = -1; if (s.length > 2 * (NET.hist + 4) || f0 < 0) return;
      for (var i = 0; i * 2 < s.length; i++) { var fr = f0 + i, c = s.substr(i * 2, 2); if (!/^[0-9a-z]{2}$/.test(c)) break;
        if (this.rem[fr] != null) continue; this.rem[fr] = c;
        if (this.pred[fr] != null) { if (this.pred[fr] !== c && (wrong < 0 || fr < wrong)) wrong = fr; delete this.pred[fr]; } }
      while (this.rem[this.remLast + 1] != null) this.remLast++;
      if (wrong >= 0 && wrong < this.f) this.rewind(wrong);
      this.check();
    } else if (m.k === 'sum' && typeof m.f === 'number') { this.theirs[m.f] = String(m.c || ''); this.check(); }
    else if (m.k === 'fix' && this.side === 1 && m.st && typeof m.f === 'number') this.fix(m.f, m.st);
  };
  NetSession.prototype.rewind = function (from) {   // play again from a step whose guess was wrong
    var S = this.states[from]; if (!S) return; this.M.load(S); var n = this.f - from; this.rolls++; if (n > this.maxRoll) this.maxRoll = n;
    for (var fr = from; fr < this.f; fr++) { this.states[fr] = this.M.save(); var io = this.inputs(fr); this.M.step(io[0], io[1]); if (fr <= this.shown) this.M.events.length = 0; }
  };
  NetSession.prototype.fix = function (F, S) {   // the host says our game drifted: take its state at step F and play forward
    if (F >= this.f || !S || !S.f || S.f.length !== 2) return; this.fixes++;
    try { this.M.load(S); } catch (e) { return; }
    for (var fr = F; fr < this.f; fr++) { this.states[fr] = this.M.save(); var io = this.inputs(fr); this.M.step(io[0], io[1]); this.M.events.length = 0; }
    var self = this; Object.keys(this.mine).forEach(function (k) { if (+k >= F) delete self.mine[k]; });
  };
  NetSession.prototype.check = function () {   // checksums of steps both games know for sure
    var top = Math.min(this.f - 1, this.remLast + 1);
    for (var F = Math.floor(top / NET.sumEvery) * NET.sumEvery; F > 0 && F > top - NET.sumEvery * 3; F -= NET.sumEvery) {
      if (this.mine[F] == null && this.states[F]) { this.mine[F] = hashState(this.states[F]); this.send({ k: 'sum', f: F, c: this.mine[F] }); }
    }
    for (var k in this.theirs) { var f = +k; if (this.mine[f] == null) continue;
      if (this.mine[f] !== this.theirs[f]) { this.desyncs++; if (this.side === 0 && this.states[f]) this.send({ k: 'fix', f: f, st: this.states[f] }); }
      delete this.theirs[k]; }
  };
  NetSession.prototype.trim = function () {
    var old = Math.min(this.f, this.remLast) - NET.keep; if (old <= 0 || old % 30) return;
    [this.loc, this.rem, this.pred, this.states, this.mine].forEach(function (o) { for (var k in o) if (+k < old) delete o[k]; });
  };
  NetSession.prototype.stats = function () { return { f: this.f, remLast: this.remLast, ack: this.ack, rolls: this.rolls, maxRoll: this.maxRoll, stalls: this.stalls, skips: this.skips, fixes: this.fixes, desyncs: this.desyncs, sum: this.M.sum() }; };

  /* =============================== THE VIEW (three.js) =============================== */
  var T = null, R3 = null, scene = null, cam = null, view = { fighters: [], sparks: [], clouds: [], cloudRide: [], t: 0, shake: 0, cx: 0, cy: 1.5, cd: 14, boxes: false, speed: 1, pool: [], rings: [], readout: '' };   // v4.9: the box viewer, practice slow-mo
  function hex(c) { return new T.Color(c); }
  function stdMat(c, rough) { return new T.MeshStandardMaterial({ color: hex(c), roughness: rough == null ? 0.75 : rough, metalness: 0 }); }
  function buildScene() {
    T = window.THREE; if (!T) return false; var cv = $('mf-cv');
    try { R3 = new T.WebGLRenderer({ canvas: cv, antialias: (window.devicePixelRatio || 1) < 2, powerPreference: 'high-performance' }); } catch (e) { R3 = null; return false; }
    R3.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75)); R3.outputEncoding = T.sRGBEncoding; R3.toneMapping = T.ACESFilmicToneMapping; R3.toneMappingExposure = 1.05;
    R3.shadowMap.enabled = true; R3.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene(); scene.background = hex('#9fd3ee'); scene.fog = new T.Fog(hex('#b9dff0'), 40, 140);
    cam = new T.PerspectiveCamera(38, 16 / 9, 0.1, 400); cam.position.set(0, 4, 15);
    scene.add(new T.HemisphereLight(hex('#dff2ff'), hex('#5a7a4a'), 0.75));
    var sun = new T.DirectionalLight(hex('#fff2d8'), 1.15); sun.position.set(-8, 16, 10); sun.castShadow = true; sun.shadow.mapSize.width = sun.shadow.mapSize.height = 1024;
    var sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 10; sc.bottom = -6; sc.near = 1; sc.far = 50; sc.updateProjectionMatrix(); scene.add(sun); scene.add(sun.target);
    // Hilo Bay below, Mauna Kea and Mokuola behind
    var sea = new T.Mesh(new T.PlaneGeometry(400, 260), stdMat('#2f7fae', 0.35)); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -9, -60); scene.add(sea);
    var mk = new T.Mesh(new T.ConeGeometry(60, 26, 7), stdMat('#6f7f8a', 0.95)); mk.position.set(-20, 2, -150); scene.add(mk);
    var snow = new T.Mesh(new T.ConeGeometry(12, 5.5, 7), stdMat('#eef3f6', 0.9)); snow.position.set(-20, 13.3, -150); scene.add(snow);
    var islet = new T.Mesh(new T.SphereGeometry(6, 12, 8), stdMat('#3f7a3a', 0.9)); islet.scale.set(1.6, 0.4, 1); islet.position.set(26, -9, -55); scene.add(islet);
    // the floating island stage: a grass top, a rock underside, palms at the back
    var top = new T.Mesh(new T.BoxGeometry(STAGE.half * 2, 0.5, 5), stdMat('#5f9a45', 0.9)); top.position.set(0, -0.25, 0); top.receiveShadow = true; scene.add(top);
    var edge = new T.Mesh(new T.BoxGeometry(STAGE.half * 2 + 0.2, 0.18, 5.2), stdMat('#e2d2a0', 0.9)); edge.position.set(0, -0.55, 0); scene.add(edge);
    var rock = new T.Mesh(new T.CylinderGeometry(STAGE.half, 2.2, STAGE.depth + 3.5, 9), stdMat('#5a4a40', 0.95)); rock.scale.set(1, 1, 0.36); rock.position.set(0, -0.6 - (STAGE.depth + 3.5) / 2, 0); scene.add(rock);
    [-5.6, 5.2].forEach(function (x, i) { var tr = new T.Mesh(new T.CylinderGeometry(0.12, 0.2, 4.2, 6), stdMat('#7a6448')); tr.position.set(x, 2.1, -1.9); tr.rotation.z = i ? -0.12 : 0.1; scene.add(tr);
      for (var k = 0; k < 7; k++) { var fr = new T.Mesh(new T.BoxGeometry(0.28, 0.05, 2.2), stdMat('#3f8a3a')); fr.position.set(x + (i ? -0.5 : 0.4), 4.2, -1.9); fr.rotation.set(-0.5, k * 0.9, 0); fr.translateZ(0.9); scene.add(fr); } });
    // cloud platforms
    STAGE.plats.forEach(function (Q) { var g = new T.Group(), w = Q.x1 - Q.x0; for (var k = 0; k < 6; k++) { var b = new T.Mesh(new T.SphereGeometry(0.55 + (k % 2) * 0.15, 10, 8), stdMat('#ffffff', 1)); b.position.set(-w / 2 + 0.3 + k * (w - 0.6) / 5, -0.25, (k % 2) * 0.3 - 0.15); b.scale.set(1.1, 0.6, 1.4); b.receiveShadow = true; g.add(b); } g.position.set((Q.x0 + Q.x1) / 2, Q.y, 0); scene.add(g); view.clouds.push(g); });
    // drifting background clouds
    for (var c = 0; c < 6; c++) { var g2 = new T.Group(); for (var k2 = 0; k2 < 4; k2++) { var b2 = new T.Mesh(new T.SphereGeometry(2 + k2 % 2, 8, 6), new T.MeshLambertMaterial({ color: hex('#ffffff') })); b2.position.set(k2 * 2.4, (k2 % 2) * 0.8, 0); g2.add(b2); } g2.position.set(-60 + c * 24, 14 + (c % 3) * 4, -70 - (c % 2) * 20); g2.userData.v = 0.6 + (c % 3) * 0.25; scene.add(g2); view.clouds.push(g2); }
    // hit sparks (a small pool)
    for (var s = 0; s < 40; s++) { var sp = new T.Mesh(new T.SphereGeometry(0.09, 6, 4), new T.MeshBasicMaterial({ color: hex('#fff2a8'), transparent: true })); sp.visible = false; scene.add(sp); view.sparks.push({ m: sp, x: 0, y: 0, vx: 0, vy: 0, life: 0 }); }
    // v4.9 impact rings (heavy and special hits) and the box viewer's rectangles (an outline and a see-through fill each, drawn over everything)
    for (var q = 0; q < 4; q++) { var rg = new T.Mesh(new T.RingGeometry(0.5, 0.62, 32), new T.MeshBasicMaterial({ color: hex('#fff2a8'), transparent: true, depthTest: false, side: T.DoubleSide })); rg.visible = false; rg.renderOrder = 18; scene.add(rg); view.rings.push({ m: rg, life: 0, x: 0, y: 0, k: 1 }); }
    var unit = new T.PlaneGeometry(1, 1), edges = new T.EdgesGeometry(unit);
    for (var u = 0; u < 44; u++) { var ln = new T.LineSegments(edges, new T.LineBasicMaterial({ color: hex('#ffffff'), transparent: true, depthTest: false })), fl = new T.Mesh(unit, new T.MeshBasicMaterial({ color: hex('#ffffff'), transparent: true, opacity: 0.2, depthTest: false, depthWrite: false, side: T.DoubleSide }));
      ln.renderOrder = 21; fl.renderOrder = 20; ln.visible = fl.visible = false; scene.add(ln); scene.add(fl); view.pool.push({ ln: ln, fl: fl }); }
    return true;
  }
  /* ---- Mesh component: a moa from built-in shapes, posed every frame by the Animation component ---- */
  function MoaMesh(def, tagText) {
    var g = new T.Group(), root = new T.Group(), body = new T.Group(); g.add(root); root.add(body); var S = def.scale;
    var bodyM = stdMat(def.body, 0.7), wingM = stdMat(def.wing, 0.6), beakM = stdMat('#f2c230', 0.5), combM = stdMat(def.comb, 0.6), legM = stdMat('#e0a42a', 0.6);
    function sh(m) { m.castShadow = true; return m; }
    var torso = sh(new T.Mesh(new T.SphereGeometry(0.5, 16, 12), bodyM)); torso.scale.set(1.15, 0.9, 0.82); body.add(torso);
    var breast = sh(new T.Mesh(new T.SphereGeometry(0.36, 12, 10), bodyM)); breast.position.set(0.3, 0.12, 0); body.add(breast);
    var neck = new T.Group(); neck.position.set(0.32, 0.38, 0); body.add(neck);
    var head = sh(new T.Mesh(new T.SphereGeometry(0.27, 14, 10), bodyM)); head.position.set(0.12, 0.32, 0); neck.add(head);
    var beak = sh(new T.Mesh(new T.ConeGeometry(0.09, 0.26, 8), beakM)); beak.rotation.z = -Math.PI / 2; beak.position.set(0.42, 0.3, 0); neck.add(beak);
    var beakLo = new T.Mesh(new T.ConeGeometry(0.06, 0.18, 8), beakM); beakLo.rotation.z = -Math.PI / 2; beakLo.position.set(0.38, 0.24, 0); neck.add(beakLo);
    [-0.06, 0.06, 0.18].forEach(function (x, i) { var c = sh(new T.Mesh(new T.SphereGeometry(0.09 - i * 0.012, 8, 6), combM)); c.position.set(x + 0.05, 0.6 - i * 0.02, 0); c.scale.set(0.8, 1.2, 0.5); neck.add(c); });
    var wat = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), combM); wat.position.set(0.36, 0.13, 0); wat.scale.set(0.7, 1.2, 0.6); neck.add(wat);
    [-1, 1].forEach(function (zs) { var eW = new T.Mesh(new T.SphereGeometry(0.065, 8, 6), stdMat('#ffffff', 0.3)); eW.position.set(0.26, 0.4, zs * 0.17); neck.add(eW); var eB = new T.Mesh(new T.SphereGeometry(0.035, 6, 5), stdMat('#111111', 0.2)); eB.position.set(0.3, 0.4, zs * 0.2); neck.add(eB); });
    var wings = [-1, 1].map(function (zs) { var piv = new T.Group(); piv.position.set(0.05, 0.12, zs * 0.4); body.add(piv); var w = sh(new T.Mesh(new T.SphereGeometry(0.4, 12, 8), wingM)); w.scale.set(1.15, 0.42, 0.22); w.position.set(-0.18, -0.02, zs * 0.04); piv.add(w); piv.userData.zs = zs; return piv; });
    var tail = new T.Group(); tail.position.set(-0.5, 0.2, 0); body.add(tail);
    def.tail.forEach(function (c, i) { var f = sh(new T.Mesh(new T.ConeGeometry(0.11, 0.95, 8), stdMat(c, 0.5))); f.position.set(-0.18 - i * 0.04, 0.38 + i * 0.05, (i - 1) * 0.1); f.rotation.z = 0.75 + i * 0.25; tail.add(f); });
    var legs = [-1, 1].map(function (zs) { var piv = new T.Group(); piv.position.set(0.05, -0.32, zs * 0.17); body.add(piv); var l = sh(new T.Mesh(new T.CylinderGeometry(0.045, 0.05, 0.4, 6), legM)); l.position.y = -0.2; piv.add(l); var ft = sh(new T.Mesh(new T.BoxGeometry(0.26, 0.04, 0.16), legM)); ft.position.set(0.06, -0.4, 0); piv.add(ft); return piv; });
    body.position.y = 0.72; root.scale.set(S, S, S);
    // the team ring under the feet and the shield bubble
    var ring = new T.Mesh(new T.RingGeometry(0.42 * S, 0.56 * S, 24), new T.MeshBasicMaterial({ color: hex(def.teamColor), transparent: true, opacity: 0.85, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; g.add(ring);
    var shield = new T.Mesh(new T.SphereGeometry(0.85 * S, 16, 12), new T.MeshBasicMaterial({ color: hex(def.teamColor), transparent: true, opacity: 0.32 })); shield.position.y = 0.7 * S; shield.visible = false; g.add(shield);
    // a name tag over the head (a small canvas texture)
    var tag = null; try { var c2 = document.createElement('canvas'); c2.width = 256; c2.height = 64; var x = c2.getContext('2d'); x.fillStyle = 'rgba(10,18,32,.78)'; x.fillRect(0, 8, 256, 48); x.fillStyle = def.teamColor; x.fillRect(0, 8, 10, 48); x.fillStyle = '#f6efdc'; x.font = 'bold 30px system-ui,sans-serif'; x.textAlign = 'center'; x.fillText(String(tagText || def.name).slice(0, 18), 133, 43);
      tag = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c2), depthTest: false })); tag.scale.set(1.9, 0.48, 1); tag.position.y = 2.15 * S; g.add(tag); } catch (e) {}
    // the rest cloud (for the ride back)
    var cl = new T.Group(); for (var k = 0; k < 5; k++) { var b = new T.Mesh(new T.SphereGeometry(0.42, 10, 8), stdMat('#ffffff', 1)); b.position.set(-0.8 + k * 0.4, -0.1, (k % 2) * 0.2 - 0.1); b.scale.set(1, 0.6, 1.2); cl.add(b); } cl.visible = false; g.add(cl);
    scene.add(g);
    return { g: g, root: root, body: body, neck: neck, wings: wings, legs: legs, tail: tail, ring: ring, shield: shield, cloud: cl, tag: tag };
  }
  function poseMesh(V, F, t) {
    var M = F.move, H = F.health, C = F.combat, p = F.anim.pose(t), m = V.mesh, S = F.def.scale;
    var out = H.ko !== 0; m.g.visible = !out; if (out) return;
    m.g.position.set(M.x, M.y, 0);
    if (C.stop > 0 && C.hitStop && !reduce) m.g.position.x += (C.stop % 2 ? 1 : -1) * 0.07 * Math.min(1, C.stop / 6);   // v4.9: the moa that was hit shakes through the freeze
    var blink = H.inv > 0 && H.cloud === 0 && !reduce && Math.floor(H.inv / 4) % 2 === 0;
    m.root.visible = !blink;
    m.root.rotation.y = M.face > 0 ? -0.35 : Math.PI + 0.35;
    m.root.rotation.z = p.tumble ? p.tumble * -M.face : 0;
    m.body.rotation.z = -p.lean; m.body.rotation.y = p.spin; m.body.position.y = 0.72 + p.bob; m.body.scale.set(1 / Math.sqrt(p.sy), p.sy, 1);
    m.neck.rotation.z = -p.head; m.neck.position.x = 0.32 + p.open * 0.18;
    m.wings.forEach(function (w) { var zs = w.userData.zs; w.rotation.x = zs * (p.wingL + p.wingUp * 0.8); w.rotation.z = p.wingUp * 0.4; });
    m.legs[0].rotation.z = p.legA - p.tuck; m.legs[1].rotation.z = p.legB - p.tuck;
    m.tail.rotation.z = Math.sin(t * 2.2) * 0.05 + p.lean * 0.5;
    m.shield.visible = C.state === 'shield'; if (m.shield.visible) { var k = 0.55 + 0.45 * C.shield / 60; m.shield.scale.set(k, k, k); }
    m.ring.visible = M.ground; m.cloud.visible = H.cloud > 0;
  }
  function spark(x, y, n, col, big) {
    for (var i = 0; i < n; i++) { var s = null; for (var k = 0; k < view.sparks.length; k++) if (view.sparks[k].life <= 0) { s = view.sparks[k]; break; } if (!s) return;
      var a = Math.random() * 6.283, v = (big ? 7 : 4) * (0.5 + Math.random()); s.x = x; s.y = y; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.life = 0.35 + Math.random() * 0.2; s.m.visible = true; s.m.material.color = hex(col || '#fff2a8'); }
  }
  function renderView(dt) {
    if (!R3) return; view.t += dt; var t = view.t, FF = G ? G.match.f : [];
    if (G) view.fighters.forEach(function (V) { poseMesh(V, V.F, t); });
    view.sparks.forEach(function (s) { if (s.life <= 0) return; s.life -= dt; s.vy -= 9 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.m.position.set(s.x, s.y, 0.4); s.m.material.opacity = clamp(s.life * 3, 0, 1); if (s.life <= 0) s.m.visible = false; });
    view.rings.forEach(function (r) { if (r.life <= 0) return; r.life -= dt; var k = 1 - r.life / 0.28; r.m.position.set(r.x, r.y, 0.6); r.m.scale.setScalar(r.k * (0.4 + k * 1.6)); r.m.material.opacity = clamp(r.life / 0.28, 0, 1); if (r.life <= 0) r.m.visible = false; });
    drawBoxes(FF); readout(FF);
    view.clouds.forEach(function (c) { if (c.userData && c.userData.v) { c.position.x += c.userData.v * dt; if (c.position.x > 80) c.position.x = -80; } });
    // the camera keeps both moa in view
    var pts = FF.filter(function (F) { return F.health.ko === 0; }).map(function (F) { return F.move; }); if (!pts.length) pts = [{ x: -3, y: 0 }, { x: 3, y: 0 }];
    var x0 = Math.min.apply(null, pts.map(function (q) { return q.x; })), x1 = Math.max.apply(null, pts.map(function (q) { return q.x; })), y0 = Math.min.apply(null, pts.map(function (q) { return q.y; })), y1 = Math.max.apply(null, pts.map(function (q) { return q.y; }));
    var cx = clamp((x0 + x1) / 2, -9, 9), cy = clamp((y0 + y1) / 2 + 1.2, 0.5, 8), span = Math.max(x1 - x0, (y1 - y0) * 1.7), cd = clamp(8.5 + span * 0.95, 11, 26), k = 1 - Math.exp(-4 * dt);
    view.cx += (cx - view.cx) * k; view.cy += (cy - view.cy) * k; view.cd += (cd - view.cd) * k;
    var sh = view.shake > 0 && !reduce ? (Math.random() - 0.5) * view.shake : 0; view.shake = Math.max(0, view.shake - dt * 2);
    cam.position.set(view.cx + sh, view.cy + view.cd * 0.22 + sh, view.cd); cam.lookAt(view.cx, view.cy, 0);
    R3.render(scene, cam);
  }
  // v4.9 the box viewer (V, or Show boxes in the pause menu): hurtboxes blue, hitboxes red (only on active frames; they hold still
  // through hit-stop), throw boxes purple, pushboxes yellow outlines; white outlines are hurtboxes an invulnerability window has switched off
  var BOXC = { hurt: ['#3fa7ff', 0.16], off: ['#ffffff', 0], hit: ['#ff3b30', 0.38], grab: ['#b46bff', 0.3], push: ['#ffd34d', 0] };
  function drawBoxes(FF) {
    var n = 0;
    function put(b, kind) { var P = view.pool[n++]; if (!P) return; var c = BOXC[kind]; P.ln.material.color.set(c[0]); P.ln.position.set(b.x, b.y, 1); P.ln.scale.set(b.w, b.h, 1); P.ln.visible = true;
      P.fl.visible = c[1] > 0; if (P.fl.visible) { P.fl.material.color.set(c[0]); P.fl.material.opacity = c[1]; P.fl.position.set(b.x, b.y, 0.99); P.fl.scale.set(b.w, b.h, 1); } }
    if (view.boxes && G) FF.forEach(function (F) {
      var C = F.combat; if (F.health.ko !== 0) return;
      var all = C.hurtBoxes(true), live = C.hurtBoxes(); if (live.length < all.length) all.forEach(function (b) { put(b, 'off'); }); live.forEach(function (b) { put(b, 'hurt'); });
      var pb = C.pushBox(); if (pb) put(pb, 'push'); var tb = C.throwBox(); if (tb) put(tb, 'grab'); (C.boxes() || []).forEach(function (b) { put(b, 'hit'); });
    });
    for (var i = n; i < view.pool.length; i++) { view.pool[i].ln.visible = false; view.pool[i].fl.visible = false; }
  }
  function frameLine(F) {   // what a moa is doing, in frame data
    var C = F.combat, H = F.health, nm = F.def.name, t;
    if (H.ko !== 0 || H.cloud > 0) t = 'on the cloud';
    else if (C.state === 'attack' && C.move) { var f = C.move.f; t = C.move.name + ' · startup ' + f[0] + ' · active ' + f[1] + ' · recovery ' + f[2] + ' · frame ' + C.frameNo() + ' (' + C.phase() + ')'; var iv = C.invNow(); if (iv) t += ' · invulnerable' + (iv === 'upper' ? ' (upper body)' : ''); }
    else if (C.state === 'throw') t = 'Wing Grab · holding on, frame ' + C.t + ' of ' + MOVES.grab.hold; else if (C.state === 'held') t = 'held';
    else if (C.state === 'hitstun') t = 'hitstun · ' + C.stun + ' frames left'; else if (C.state === 'shield') t = 'blocking · shield ' + Math.round(C.shield / 0.6) + '%'; else t = C.state;
    if (C.stop > 0) t += ' · hit-stop ' + C.stop + (C.hitStop ? ' (hit)' : '');
    return nm + ': ' + t;
  }
  function readout(FF) {
    var el = $('mf-frames'); if (!el) return; el.hidden = !view.boxes || !G; if (el.hidden) return;
    var txt = FF.map(frameLine).join('\n') + (view.speed < 1 ? '\nSpeed ' + (view.speed === 0.5 ? '½' : '¼') + '×' : ''); if (txt !== view.readout) { view.readout = txt; el.textContent = txt; }
  }
  function setBoxes(on) { view.boxes = !!on; try { localStorage.setItem('mf_boxes', on ? '1' : ''); } catch (e) {} if (!on) drawBoxes([]); readout(G ? G.match.f : []); }
  function ring(x, y, col, k) { for (var i = 0; i < view.rings.length; i++) { var r = view.rings[i]; if (r.life <= 0) { r.life = 0.28; r.x = x; r.y = y; r.k = k; r.m.material.color.set(col); r.m.visible = true; return; } } }
  // v4.9 impact sounds (the game's one audio context; off with the game's Sounds switch)
  var SND = { buf: null };
  function thump(kind) {
    if (opts.sounds === false) return; var a = null; try { a = window.__gameAudio ? window.__gameAudio() : null; } catch (e) {} if (!a || a.state !== 'running') return;
    try { var t = a.currentTime, v = { light: 0.16, medium: 0.24, heavy: 0.32, special: 0.38, multi: 0.1, block: 0.14, grab: 0.12, tech: 0.16 }[kind] || 0.15;
      if (!SND.buf) { var n = a.sampleRate * 0.3, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); SND.buf = b; }
      var src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); src.buffer = SND.buf; fl.type = kind === 'block' || kind === 'tech' ? 'highpass' : 'lowpass'; fl.frequency.value = kind === 'block' || kind === 'tech' ? 1800 : kind === 'grab' ? 900 : 1400;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'heavy' || kind === 'special' ? 0.22 : 0.12)); src.connect(fl); fl.connect(g); g.connect(a.destination); src.start(t); src.stop(t + 0.3);
      if (kind === 'medium' || kind === 'heavy' || kind === 'special') { var o = a.createOscillator(), g2 = a.createGain(); o.frequency.setValueAtTime(kind === 'medium' ? 150 : 110, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.18); g2.gain.setValueAtTime(v * 1.4, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g2); g2.connect(a.destination); o.start(t); o.stop(t + 0.22); }
    } catch (e) {}
  }
  function resize() {
    if (!R3) return; var cv = $('mf-cv'), w = cv.clientWidth || 960, h = cv.clientHeight || 540; R3.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }

  /* =============================== THE OVERLAY, INPUT AND LOOP =============================== */
  var root = null, G = null, opts = {}, raf = 0, last = 0, acc = 0, paused = false, phase = 'menu';
  var touch = { x: 0, y: 0, jump: false, atk: false, spc: false, block: false, sid: null, ox: 0, oy: 0, tapJump: false };
  var keys = {}, kp = { jump: false, atk: false, spc: false }, pads = { jump: false, atk: false, spc: false, start: false };
  var CSS = '' +
    '#mf{position:fixed;inset:0;z-index:21;display:none;flex-direction:column;background:#0a1220;color:#f6efdc;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;touch-action:none;-webkit-user-select:none;user-select:none}' +
    '#mf canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '#mf .mf-hud{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:center;gap:14px;padding:8px;pointer-events:none}' +
    '#mf .mf-card{min-width:150px;background:rgba(10,18,32,.78);border-radius:12px;padding:6px 12px;border-left:6px solid var(--c)}' +
    '#mf .mf-card b{display:block;font-size:15px}#mf .mf-pct{font:800 34px/1 system-ui,sans-serif}#mf .mf-feath{font-size:15px;letter-spacing:2px}' +
    '#mf .mf-meter{height:6px;background:rgba(255,255,255,.2);border-radius:3px;margin-top:4px}#mf .mf-meter i{display:block;height:100%;width:0;background:#d4af37;border-radius:3px}' +
    '#mf .mf-top{position:absolute;top:8px;left:0;right:0;display:flex;justify-content:center;pointer-events:none}' +
    '#mf .mf-clock{background:rgba(10,18,32,.72);border-radius:10px;padding:4px 14px;font:700 22px system-ui,sans-serif}' +
    '#mf .mf-msg{position:absolute;top:22%;left:0;right:0;text-align:center;font:800 44px Georgia,serif;color:#d4af37;text-shadow:0 3px 0 #0a1220;pointer-events:none}' +
    '#mf .mf-btn{min-height:48px;min-width:48px;padding:0 18px;border-radius:10px;border:2px solid #d4af37;background:#14233a;color:#f6efdc;font:600 16px system-ui,sans-serif;cursor:pointer}' +
    '#mf .mf-btn.alt{background:#d4af37;color:#14233a}#mf .mf-btn:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '#mf #mf-pause{position:absolute;top:8px;right:10px;min-height:52px}' +
    '#mf .mf-frames{position:absolute;left:50%;top:64px;transform:translateX(-50%);margin:0;max-width:min(92vw,760px);background:rgba(10,18,32,.86);color:#f2ecd9;border:1px solid rgba(212,175,55,.6);border-radius:8px;padding:6px 10px;font:600 14px/1.45 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;pointer-events:none;z-index:2}' +
    '#mf .mf-panel{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(10,18,32,.86);padding:16px;overflow:auto}' +
    '#mf .mf-box{max-width:640px;text-align:center}#mf h2{font-family:Georgia,serif;color:#d4af37;margin:0 0 6px;font-size:30px}' +
    '#mf .mf-box p{line-height:1.5;margin:6px 0}#mf .mf-actions{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px}' +
    '#mf .mf-pick{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:10px 0}#mf .mf-pick .mf-btn{min-height:64px;text-align:left}#mf .mf-pick .mf-btn[aria-pressed=true]{background:#d4af37;color:#14233a}' +
    '#mf .mf-live{position:absolute;left:-9999px}#mf [hidden]{display:none!important}' +
    '#mf .mf-keys{font-size:13px;opacity:.8}' +
    '@media (max-width:700px){#mf .mf-card{min-width:118px}#mf .mf-pct{font-size:26px}}' +
    '#mf .mf-touch{position:absolute;inset:0;z-index:0;pointer-events:none}#mf .mf-touch .tk-area,#mf .mf-touch .tk-btn{pointer-events:auto}' +
    '@media (hover:hover) and (pointer:fine){#mf .mf-touch{display:none}}';
  function build() {
    if (root) return; var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'mf'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'mf-h');
    root.innerHTML = '<canvas id="mf-cv" role="img" aria-label="Moa Fight: two moa on a floating island above Hilo Bay"></canvas>' +
      '<div class="mf-top"><div class="mf-clock" id="mf-clock">3:00</div></div><div class="mf-msg" id="mf-msg"></div>' +
      '<button class="mf-btn" id="mf-pause" type="button">Pause</button>' +
      '<div class="mf-hud"><div class="mf-card" id="mf-c0"><b></b><span class="mf-pct">0%</span> <span class="mf-feath"></span><div class="mf-meter"><i></i></div></div>' +
      '<div class="mf-card" id="mf-c1"><b></b><span class="mf-pct">0%</span> <span class="mf-feath"></span><div class="mf-meter"><i></i></div></div></div>' +
      '<div class="mf-touch" id="mf-touch"></div>' +
      '<pre class="mf-frames" id="mf-frames" hidden aria-hidden="true"></pre>' +
      '<div class="mf-panel" id="mf-panel"><div class="mf-box" id="mf-box"></div></div>' +
      '<p class="mf-live" id="mf-live" aria-live="polite"></p>';
    document.body.appendChild(root);
    $('mf-pause').addEventListener('click', function () { setPause(!paused); });
    // v4.6 touch: the TouchKit thumbstick (push up to jump) and round Attack, Special, Jump and Block buttons
    var TK = window.TouchKit, host = $('mf-touch');
    if (TK) {
      TK.stick(host, { area: { x0: 0, x1: 0.45, y0: 0.3, y1: 1 }, size: 150, label: 'Move', hint: 'Move · ▲ jump', onMove: function (x, y) { if (y > 0.75 && touch.y <= 0.75) touch.tapJump = true; touch.x = x; touch.y = y; } });
      [['atk', 'Attack', 100, 16, 56], ['spc', 'Special', 84, 128, 14], ['jump', 'Jump', 80, 34, 168], ['block', 'Block', 74, 142, 112]].forEach(function (q) {
        var k = q[0]; TK.button(host, { label: q[1], aria: q[1], size: q[2], right: q[3], bottom: q[4], onDown: function () { if (k === 'block') touch.block = true; else touch[k] = true; }, onUp: function () { if (k === 'block') touch.block = false; } });
      });
    }
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKeyUp, true); window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', function () { if (document.hidden && phase === 'fight') setPause(true); });
    window.addEventListener('blur', function () { keys = {}; });
  }
  var KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'jump', KeyJ: 'atk', KeyZ: 'atk', KeyK: 'spc', KeyX: 'spc', KeyL: 'block', KeyC: 'block', ShiftLeft: 'block', ShiftRight: 'block' };
  function onKey(e) {
    if (!isOpen()) return; var k = KEY[e.code];
    if (phase === 'fight') {
      if (e.code === 'KeyV' && !e.repeat) { e.preventDefault(); setBoxes(!view.boxes); e.stopPropagation(); return; }   // v4.9 the box viewer
      if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); if (G && G.net) { if (!$('mf-panel').hidden) $('mf-panel').hidden = true; else setPause(true); } else setPause(!paused); }
      else if (k) { e.preventDefault(); if (!e.repeat && (k === 'jump' || k === 'atk' || k === 'spc')) kp[k] = true; if (!e.repeat && k === 'u') kp.jump = true; keys[k] = true; }
      e.stopPropagation(); return;
    }
    if (e.code === 'Escape') { e.preventDefault(); close(); } e.stopPropagation();
  }
  function onKeyUp(e) { if (!isOpen()) return; var k = KEY[e.code]; if (k) keys[k] = false; e.stopPropagation(); }
  function padInput() {
    var gp = null; try { var L = navigator.getGamepads ? navigator.getGamepads() : []; for (var i = 0; i < L.length; i++) if (L[i] && L[i].connected) { gp = L[i]; break; } } catch (e) {}
    if (!gp) return null; var b = function (i) { return !!(gp.buttons[i] && gp.buttons[i].pressed); }, ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    var x = Math.abs(ax) > 0.25 ? ax : (b(15) ? 1 : 0) - (b(14) ? 1 : 0), y = Math.abs(ay) > 0.25 ? -ay : (b(12) ? 1 : 0) - (b(13) ? 1 : 0);
    var o = { x: x, y: y, jump: b(0) && !pads.jump, atk: b(2) && !pads.atk, spc: b(1) && !pads.spc, block: b(4) || b(5) || b(6) || b(7) };
    if (b(9) && !pads.start) setPause(!paused); pads.jump = b(0); pads.atk = b(2); pads.spc = b(1); pads.start = b(9); return o;
  }
  function playerInput() {
    var x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), y = (keys.u ? 1 : 0) - (keys.d ? 1 : 0);
    var o = { x: x || touch.x, y: y || touch.y, jump: kp.jump || touch.jump || touch.tapJump, atk: kp.atk || touch.atk, spc: kp.spc || touch.spc, block: !!keys.block || touch.block };
    var gp = padInput(); if (gp) { if (Math.abs(gp.x) > Math.abs(o.x)) o.x = gp.x; if (Math.abs(gp.y) > Math.abs(o.y)) o.y = gp.y; o.jump = o.jump || gp.jump; o.atk = o.atk || gp.atk; o.spc = o.spc || gp.spc; o.block = o.block || gp.block; }
    kp.jump = kp.atk = kp.spc = false; touch.jump = touch.atk = touch.spc = touch.tapJump = false; return o;
  }
  function announce(t) { var l = $('mf-live'); if (l) { l.textContent = ''; setTimeout(function () { l.textContent = t; }, 30); } }
  function flash(t, secs) { var m = $('mf-msg'); m.textContent = t; clearTimeout(flash.h); flash.h = setTimeout(function () { m.textContent = ''; }, (secs || 1.2) * 1000); }
  function setPause(on) {
    if (phase !== 'fight') return;
    if (G && G.net) { if (on) panel('<h2>Leave the fight?</h2><p>The fight keeps going while this is open.</p><div class="mf-actions"><button class="mf-btn alt" type="button" data-a="resume">Keep fighting</button><button class="mf-btn" type="button" data-a="close">Leave the fight</button></div>'); else $('mf-panel').hidden = true; paused = false; return; }
    paused = on; $('mf-pause').textContent = on ? 'Resume' : 'Pause';
    if (on) panel('<h2>Paused</h2><p>' + esc(LINES.nobody) + '</p><div class="mf-actions"><button class="mf-btn alt" type="button" data-a="resume">Keep going</button><button class="mf-btn" type="button" data-a="quit">Leave the fight</button></div>' + toolRow() + keyHelp());
    else { $('mf-panel').hidden = true; last = performance.now(); }
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function keyHelp() { return '<p class="mf-keys">Keys: arrows or WASD to move (Up or Space to jump) · J attack · K special · L block · L + J: Wing Grab (beats a block) · V show boxes · P pause. Up + Special: Wing Boost back to the stage (its start goes through attacks). Game controllers work too.</p>'; }
  function toolRow() {   // v4.9: the box viewer, and slow-mo in practice
    return '<div class="mf-actions"><button class="mf-btn" type="button" data-a="boxes" aria-pressed="' + view.boxes + '">Show boxes: ' + (view.boxes ? 'On' : 'Off') + '</button>' +
      (opts.mode === 'practice' && !(G && G.net) ? '<button class="mf-btn" type="button" data-a="speed">Speed: ' + (view.speed === 1 ? '1' : view.speed === 0.5 ? '½' : '¼') + '×</button>' : '') + '</div>';
  }
  function panel(html) {
    var p = $('mf-panel'); $('mf-box').innerHTML = html; p.hidden = false;
    [].forEach.call(p.querySelectorAll('[data-a]'), function (b) { b.addEventListener('click', function () { act(b.getAttribute('data-a'), b); }); });
    setTimeout(function () { var f = p.querySelector('.alt') || p.querySelector('button'); if (f) f.focus(); }, 30);
  }
  function act(a, b) {
    if (a === 'resume') { if (G && G.net) { $('mf-panel').hidden = true; return; } setPause(false); }
    else if (a === 'quit') { stopLoop(); phase = 'menu'; menu(); }
    else if (a === 'fight') fight();
    else if (a === 'close') close();
    else if (a === 'boxes') { setBoxes(!view.boxes); b.textContent = 'Show boxes: ' + (view.boxes ? 'On' : 'Off'); b.setAttribute('aria-pressed', String(view.boxes)); }
    else if (a === 'speed') { view.speed = view.speed === 1 ? 0.5 : view.speed === 0.5 ? 0.25 : 1; b.textContent = 'Speed: ' + (view.speed === 1 ? '1' : view.speed === 0.5 ? '½' : '¼') + '×'; readout(G ? G.match.f : []); }
    else if (a === 'pick') { opts.me = b.getAttribute('data-id'); if (opts.me === opts.foe) opts.foe = opts.me === 'bigMoku' ? 'rooster' : 'bigMoku'; menu(); }
  }
  function menu() {
    phase = 'menu'; var me = FIGHTERS[opts.me] || FIGHTERS.rooster, foe = FIGHTERS[opts.foe] || FIGHTERS.bigMoku, gym = opts.mode === 'gym';
    var pick = gym ? '' : '<div class="mf-pick" role="group" aria-label="Choose your moa">' + Object.keys(FIGHTERS).filter(function (id) { return !opts.roster || opts.roster.indexOf(id) >= 0; }).map(function (id) { var F = FIGHTERS[id]; return '<button class="mf-btn" type="button" data-a="pick" data-id="' + id + '" aria-pressed="' + (id === opts.me) + '"><b>' + esc(F.name) + '</b><br><small>' + esc(F.style) + '</small></button>'; }).join('') + '</div>';
    panel('<h2 id="mf-h">' + esc(opts.title || 'Moa Fight') + '</h2><p>' + esc(me.name) + ' vs ' + esc(foe.name) + (opts.foeTrainer ? ' (' + esc(opts.foeTrainer) + ')' : '') + ' · ' + MATCH.feathers + ' feathers each · ' + Math.round(MATCH.secs / 60) + ' minutes</p>' + pick +
      '<p>Run, jump and double jump. Attack with a direction for different moves; Special is ' + esc(me.name) + '\'s ' + esc(SPECIALS[me.special].name) + '. Up + Special: Wing Boost back to the stage. Block + Attack: the Wing Grab, which beats a block. Hits fill the gold Super meter: the next Special is the ' + esc(me.superName) + '.</p>' +
      '<p>' + esc(LINES.nobody) + '</p><div class="mf-actions"><button class="mf-btn alt" type="button" data-a="fight">Fight!</button><button class="mf-btn" type="button" data-a="close">' + esc(opts.backLabel || 'Back to the gym') + '</button></div>' + keyHelp());
  }
  function cards() {
    G.match.f.forEach(function (F, i) { var c = $('mf-c' + i); c.style.setProperty('--c', F.def.teamColor);
      c.querySelector('b').textContent = G.net ? (G.nicks[i] || F.def.name) + ' · ' + F.def.name + (i === G.net.side ? ' (you)' : '') : F.def.name + (i === 1 && opts.cpuLevel ? ' · CPU ' + opts.cpuLevel : ''); });
  }
  function hud() {
    if (!G) return; var M = G.match;
    M.f.forEach(function (F, i) { var c = $('mf-c' + i); c.querySelector('.mf-pct').textContent = Math.round(F.health.pct) + '%'; c.querySelector('.mf-feath').textContent = Array(Math.max(0, F.health.feathers) + 1).join('🪶'); c.querySelector('.mf-meter i').style.width = F.ability.meter + '%'; c.setAttribute('aria-label', F.def.name + ': ' + Math.round(F.health.pct) + ' percent, ' + F.health.feathers + ' feathers'); });
    var s = Math.ceil(M.timeLeft()); $('mf-clock').textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
  }
  function fight() {
    var seed = (opts.seed || Date.now()) & 0x7fffffff, over = (opts.cfg && opts.cfg.fighters) || {};
    if (opts.net) {   // online: side 0 is red, side 1 blue, whoever they pick
      var N = opts.net, f0 = FIGHTERS[N.fighters[0]] ? N.fighters[0] : 'rooster', f1 = FIGHTERS[N.fighters[1]] ? N.fighters[1] : 'rooster';
      var M0 = new Match({ me: f0, foe: f1, seed: 1, meOver: merge(over[f0] || {}, { teamColor: '#d2402f' }), foeOver: merge(over[f1] || {}, { teamColor: '#2f7fd2' }) });
      G = { match: M0, net: new NetSession(M0, N.side, N.send), nicks: N.nicks || [], waitT: 0 };
    } else
    G = { match: new Match({ me: opts.me, foe: opts.foe, seed: seed, meOver: over[opts.me], foeOver: over[opts.foe], secs: opts.secs }), cpu: new CPU(opts.cpuLevel || 3, seed + 1) };
    if (R3) { view.fighters.forEach(function (V) { scene.remove(V.mesh.g); }); view.fighters = G.match.f.map(function (F, i) { return { F: F, mesh: MoaMesh(F.def, G.nicks ? G.nicks[i] : '') }; }); }
    if (opts.mode !== 'practice' || G.net) view.speed = 1;   // slow-mo is a practice tool
    phase = 'fight'; paused = false; $('mf-panel').hidden = true; cards(); hud(); flash(LINES.ready, 1.4); announce(G.match.f[0].def.name + ' vs ' + G.match.f[1].def.name + '. ' + LINES.ready);
    keys = {}; touch.x = touch.y = 0; acc = 0; startLoop(); resize();
  }
  function handleEvents() {
    var M = G.match; M.events.forEach(function (e) {
      var F = M.f[e.side] || M.f[0];
      if (e.type === 'go') { flash(LINES.go, 0.8); announce(LINES.go); }
      else if (e.type === 'hit') {   // v4.9: the spark, the ring and the thump follow the hit's strength
        var lv = e.a.lvl || 'light', heavy = lv === 'heavy' || lv === 'special' || e.a.big;
        spark(e.a.x, e.a.y, { light: 6, medium: 9, heavy: 13, special: 16, multi: 4 }[lv] || 6, heavy ? '#ffd34d' : '#fff2a8', heavy); if (heavy) { ring(e.a.x, e.a.y, lv === 'special' ? '#ffd34d' : '#fff2a8', lv === 'special' ? 1.4 : 1); view.shake = lv === 'special' ? 0.4 : 0.28; }
        thump(lv);
      }
      else if (e.type === 'block') { spark(M.f[e.a].move.x, M.f[e.a].move.y + 0.8, 5, '#bfe3ff'); thump('block'); }
      else if (e.type === 'grab') { spark(e.a.x, e.a.y, 5, '#e7d4ff'); thump('grab'); }
      else if (e.type === 'tech') { spark(e.a.x, e.a.y, 8, '#ffffff'); ring(e.a.x, e.a.y, '#ffffff', 0.8); thump('tech'); flash('Tech!', 0.7); announce('Both moa grabbed at once and bounced apart'); }
      else if (e.type === 'ko') { var n = F.health.feathers, t = n > 0 ? fill(LINES.ko, { name: F.def.name, n: n, s: n === 1 ? '' : 's' }) : fill(LINES.out, { name: F.def.name }); announce(t); flash(n > 0 ? 'Poof!' : 'Out of feathers!', 1.2); view.shake = 0.5; }
      else if (e.type === 'super') flash(F.def.superName + '!', 1);
      else if (e.type === 'dizzy') announce(F.def.name + ' blocked too long and is dizzy');
    }); M.events.length = 0;
  }
  function finish() {
    var M = G.match, side = G.net ? G.net.side : 0, me = M.f[side], foe = M.f[1 - side], won = M.winner === side, tie = M.winner < 0;
    var r = { won: won, tie: tie, mode: opts.mode, me: me.id, foe: foe.id, cpuLevel: opts.cpuLevel, net: G.net ? G.net.stats() : null, time: Math.round((M.frame - 90) / FPS), kos: me.health.kos, falls: me.health.falls, pct: Math.round(me.health.pct), why: M.why };
    stopLoop(); phase = 'result';
    var extra = opts.onResult ? opts.onResult(r) || [] : [];
    var foeName = G.net ? (G.nicks[1 - side] || foe.def.name) : foe.def.name, title = tie ? 'A tie!' : won ? LINES.win : G.net ? foeName + ' wins this one' : fill(LINES.lose, {}).replace('Big Moku', foe.def.name);
    var tm = function (n) { return n + ' time' + (n === 1 ? '' : 's'); };
    var lines = [(M.why === 'time' ? 'Time! ' : '') + me.def.name + ' knocked ' + foe.def.name + ' off the island ' + tm(me.health.kos) + (me.health.falls ? ' and floated back on a cloud ' + tm(me.health.falls) : ' and never fell off') + '.'].concat(extra);
    panel('<h2 id="mf-h">' + esc(title) + '</h2>' + lines.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '<div class="mf-actions">' + (G.net ? '' : '<button class="mf-btn alt" type="button" data-a="fight">Again</button>') + '<button class="mf-btn' + (G.net ? ' alt' : '') + '" type="button" data-a="close">' + esc(opts.backLabel || 'Back to the gym') + '</button></div>');
    announce(title + '. ' + lines.join(' '));
  }
  function frame(now) {
    raf = requestAnimationFrame(frame); var dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!G || paused) { renderView(0); return; }
    if (G.net) { netFrame(dt); return; }
    acc += dt * (view.speed || 1); var n = 0;   // v4.9: practice slow-mo
    while (acc >= DT && n < 6) { acc -= DT; n++; stepOnce(); if (G.match.over) break; }
    if (n === 6) acc = 0;
    hud(); renderView(dt);
    if (G.match.over && phase === 'fight') finish();
  }
  function netFrame(dt) {
    var N = G.net; acc += dt; var n = 0, waiting = false;
    while (acc >= DT && n < 12) {
      var r = N.ready(); if (r === 'over') break;
      if (r === 'stall') { waiting = true; acc = 0; break; }
      acc -= DT; n++; if (r === 'skip') continue;
      N.step(playerInput()); handleEvents(); N.shown = N.f - 1;
    }
    if (n === 12) acc = 0;
    G.waitT = waiting ? G.waitT + dt : 0; if (G.waitT > 0.6) $('mf-msg').textContent = 'Waiting for ' + (G.nicks[1 - N.side] || 'your crew mate') + '…'; else if (/^Waiting/.test($('mf-msg').textContent)) $('mf-msg').textContent = '';
    hud(); renderView(dt);
    if (N.ready() === 'over' && phase === 'fight') { finish(); return; }
    if (Date.now() - N.lastMsg > NET.lost && phase === 'fight') netGone('lost');
  }
  function netGone(why) {   // the crew mate left, or the connection dropped: no result
    if (!G || !G.net || phase !== 'fight') return; stopLoop(); phase = 'result'; var who = G.nicks[1 - G.net.side] || 'Your crew mate';
    var t = why === 'quit' ? who + ' left the fight.' : 'Lost touch with ' + who + '. The fight stops here.';
    panel('<h2 id="mf-h">Fight over</h2><p>' + esc(t) + '</p><p>No winner this time.</p><div class="mf-actions"><button class="mf-btn alt" type="button" data-a="close">' + esc(opts.backLabel || 'Back to the crew room') + '</button></div>'); announce(t);
  }
  function netMsg(m) { if (!G || !G.net || !m) return; if (m.k === 'quit') netGone('quit'); else G.net.onMsg(m); }
  function stepOnce() { var M = G.match, a = playerInput(), b = G.cpu.input(M.f[1], M.f[0]); M.step(a, b); handleEvents(); }
  function startLoop() { stopLoop(); last = performance.now(); raf = requestAnimationFrame(frame); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function isOpen() { return !!root && root.style.display === 'flex'; }
  function open(o) {
    build(); opts = merge({ mode: 'practice', me: 'rooster', foe: 'bigMoku', cpuLevel: 3 }, o || {}); if (!FIGHTERS[opts.me]) opts.me = 'rooster'; if (opts.me === opts.foe) opts.foe = opts.me === 'bigMoku' ? 'rooster' : 'bigMoku';
    var C = opts.cfg || {}; if (C.match) MATCH = merge(MATCH, C.match); if (C.lines) LINES = merge(LINES, C.lines); if (C.phys) PHYS = merge(PHYS, C.phys);
    try { view.boxes = localStorage.getItem('mf_boxes') === '1'; } catch (e) {} view.speed = 1;   // v4.9: the box viewer remembers; slow-mo starts at 1x
    root.style.display = 'flex'; if (!R3) buildScene(); resize(); renderView(0);
    if (opts.net) fight(); else menu();
  }
  function close() { if (G && G.net && phase === 'fight') { try { G.net.send({ k: 'quit' }); } catch (e) {} } stopLoop(); G = null; phase = 'menu'; paused = false; if (root) root.style.display = 'none'; keys = {}; touch.x = touch.y = 0; if (opts.onClose) opts.onClose(); }
  window.MoaFight = { open: open, close: close, isOpen: isOpen, netMsg: netMsg, VERSION: 'mf2', FIGHTERS: FIGHTERS, MOVES: MOVES, SPECIALS: SPECIALS, FighterBase: FighterBase, Match: Match, CPU: CPU, NetSession: NetSession, NET: NET, encIn: encIn, decIn: decIn,
    _debug: { view: function () { return { boxes: view.boxes, speed: view.speed, pool: view.pool.filter(function (P) { return P.ln.visible; }).length, readout: view.readout, rings: view.rings.filter(function (r) { return r.life > 0; }).length }; }, setBoxes: setBoxes, frameLine: frameLine, BODY: BODY, HITSTOP: HITSTOP, overlap: overlap, game: function () { return G; }, phase: function () { return phase; }, step: function (inA, inB) { if (G) { G.match.step(inA, inB || G.cpu.input(G.match.f[1], G.match.f[0])); handleEvents(); hud(); if (G.match.over && phase === 'fight') finish(); } }, fight: fight, finish: finish, noInput: noInput, STAGE: STAGE, PHYS: PHYS, keys: function () { return keys; }, press: function (k) { kp[k] = true; } } };
})();
