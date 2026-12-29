/* Ras Randy's Capoeira (v5.3; called Ras Randy's African Kung Fu from v4.4 to v5.2): a side-scrolling capoeira fighter in Pāhoa
 * (self-contained module, Canvas 2D, no libraries). The file and the AfricanKungFu name stay, so saves and tests carry over.
 * Our own game in the side-scrolling martial-arts genre: the art, names, stages, enemies and bosses are original to Explore the ʻĀina.
 * Ras Randy (who okayed his name and likeness) is the hero.
 *
 *   AfricanKungFu.open({ progress, onChange, onReward: function (kc, why) {}, onClose, audio: AudioContext|null, touch: bool })
 *   AfricanKungFu.isOpen(), AfricanKungFu.isPlaying(), AfricanKungFu.close()
 *   progress = { stage: 1, best: 0, hi: 0, plays: 0, freed: 0, wins: 0, paid: {}, diff: 'normal' }
 *     (the module updates this object and calls onChange so the game can save it)
 *
 * How it plays: six stages, alternating left and right, each ending with a boss: five through Babylon (the Gate, the Iron Works,
 * the Cane Road, the Jail, the Tower), then home to the new land: a pāhoehoe lava field at sunset (v4.5), where Babylon wants to fence
 * in the new crack gardens. Babylon here is made up: its guards and bosses are bound in chains and drained grey,
 * and every one Ras Randy beats is set free (the chains break, their colour comes back and they dance off). Nobody gets hurt.
 * Moves are capoeira: the ginga (the rocking step) when standing, Martelo (kick), Rasteira (sweep, crouching), Armada (the
 * 360° spin kick: hits both sides), Meia lua de compasso (crouching spin: the strongest), Aú (cartwheel: over low attacks) and
 * Vôo do morcego (kick in the air). Crouch under high throws (the negativa since v5.4). v5.3, from Solo's reference clip: kick strings
 * (Martelo, Ponteira, Bênção), spin strings (Armada, Meia lua de frente, Chapa giratória), Bênção and Queixada on the move, the
 * Rolê (crouch and move: roll low under high throws) and the Macaquinho (crouch + aú: a back flip away). "Iê!" opens the roda. A guard who grabs you drains energy: shake ◀ ▶ to get
 * free. The berimbau sets the rhythm: hits on the beat score double and fill the Axé meter; full Axé opens the roda, which
 * frees every guard on screen. The ending: Zion, a roda where everyone freed plays. Then round 2, harder.
 * Controls: ← → (or A D) move, ↓ (S) crouch: the negativa (with ← → the rolê), ↑ (W) aú (crouching: macaquinho), J or Z kick, K or X spin,
 * Space axé, Esc or P pause. Gamepad: stick or
 * d-pad, A kick, B spin, X or Y aú, a shoulder button axé, Start pause. Tablet (v4.6): the TouchKit thumbstick on the left (down to
 * crouch, flick up for the aú) and round Kick, Spin, Aú and Axé buttons on the right.
 * v5.5 the cinema: 70s kung fu film style scenes (a warm, grainy, letterboxed look, push-ins and crash zooms) with a narrator
 * (subtitles; a voice too when the game's voices are on): each stage's title, each boss's entrance, each stage cleared, and Zion.
 * Full Axé is now the parafuso, capoeira's tornado kick: a slow-motion leap and turn that knocks a Babylon helmet off the boss
 * (or the nearest guard), then the roda frees everyone on screen as before. Any button skips a scene. opts.voices.
 * v5.8 two players: Ras Randy and Eugene (taller and more athletic: a faster step and a higher aú) on one device. Lives, score
 * and the Axé meter are shared; foes go for the nearer player; a player who goes down gets back up beside the other (a life),
 * and the stage starts again only when both are down. Keys: player 1 WASD, J kick, K spin, Space axé; player 2 arrows, . (or
 * Numpad 1) kick, / (or Numpad 2) spin, Enter (or Numpad 0) axé. A second gamepad is player 2. Touch: a stick and buttons each
 * side of the screen. open({ players: 2 }) or the menu.
 * v6.0 online: two devices through a crew room (the asker is Ras Randy, the crew mate Eugene). Lockstep: both games run the match and
 * only presses travel (NETC, NetS, open({ net }), netMsg). One stage, Babylon Gate, for now.
 * v5.4 the words: each capoeira word comes with what it means (a caption the first 3 times, and a list in the menu).
 * v5.4 the roda with Ras Randy (open({ mode: 'roda' }) or the menu): call and respond on the berimbau, like the hula. Aquecimento
 * (the warm-up: ginga, negativa, resistência, aú, bananeira, rasteira, following him), then the jogo: he calls a kick, you answer
 * (negativa, resistência or aú) as it lands; you counter (rasteira or meia lua de compasso) and he gets out of it. Nobody gets
 * hurt: a missed answer is a tap and the right word to use. Keys: ◀ ▶ ginga, ▼ negativa, Q resistência, ▲ aú, E bananeira,
 * J/Z rasteira, K/X meia lua (or 1 to 7); gamepad d-pad, X, Y, A, B; touch and mouse: big word buttons. progress.roda, progress.words.
 */
(function () {
  'use strict';
  var W = 960, H = 540, FLOOR = 456, GRAV = 1650, BPM = 100, BEAT = 60 / BPM;
  var root = null, cv = null, g = null, ui = {}, opts = {}, P = null, S = null, raf = 0, last = 0, keys = {}, tdown = {}, tdown2 = {}, padWas = {}, scale = 1, ann = null, panel = null;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var DIFF = { easy: { hp: 150, foe: 0.75, cap: 3, time: 260, shake: 3, grab: 7, label: 'Easy' }, normal: { hp: 110, foe: 1, cap: 4, time: 210, shake: 5, grab: 10, label: 'Normal' }, hard: { hp: 95, foe: 1.3, cap: 5, time: 170, shake: 7, grab: 13, label: 'Hard' } };
  var STAGES = [
    { name: 'Babylon Gate', len: 3200, rate: 1.8, mix: { guard: 1, thrower: 0.35 }, boss: 'chainmaster', sky: ['#2a1d3a', '#c8643a'], floor: '#5d5a63' },
    { name: 'The Iron Works', len: 3400, rate: 1.6, mix: { guard: 1, thrower: 0.4, wheel: 0.35, shackle: 0.35 }, boss: 'overseer', sky: ['#1c0e0e', '#7a2a1a'], floor: '#4a4644' },
    { name: 'The Cane Road', len: 3600, rate: 1.5, mix: { guard: 1, thrower: 0.4, lookout: 0.6, wheel: 0.2 }, boss: 'twins', sky: ['#3a2a4a', '#e0a050'], floor: '#8a4a2a' },
    { name: 'Babylon Jail', len: 3600, rate: 1.4, mix: { guard: 1.2, thrower: 0.5, lookout: 0.5, shackle: 0.4 }, boss: 'jailer', sky: ['#0a1022', '#24345a'], floor: '#6a6a6a' },
    { name: 'Tower of Babylon', len: 3800, rate: 1.25, mix: { guard: 1.2, thrower: 0.6, lookout: 0.6, wheel: 0.3, shackle: 0.3 }, boss: 'baron', sky: ['#120a1e', '#4a2a5a'], floor: '#2a2430' },
    { name: 'The New Land', len: 3600, rate: 1.3, mix: { guard: 1.2, thrower: 0.55, lookout: 0.6, wheel: 0.25 }, boss: 'fencer', sky: ['#3e3462', '#f2b062'], floor: '#2e3036' }];   // v4.5: home, on the lava at sunset
  var BOSS = {
    chainmaster: { name: 'The Chainmaster', hp: 10, sc: 1.25, sp: 80, atk: ['swingHigh', 'sweepLow'], gap: 1.6, coat: '#55606e' },
    overseer: { name: 'The Iron Overseer', hp: 14, sc: 1.5, sp: 62, atk: ['charge', 'stomp', 'weight'], gap: 1.7, coat: '#4a4f58' },
    twins: { name: 'The Twin Wardens', hp: 7, sc: 1.18, sp: 95, atk: ['baton', 'sweepLow'], gap: 1.5, coat: '#5a6672' },
    jailer: { name: 'The Jailer', hp: 16, sc: 1.4, sp: 70, atk: ['keyring', 'keys', 'sweepLow'], gap: 1.45, coat: '#4e5560' },
    baron: { name: 'The Babylon Baron', hp: 22, sc: 1.45, sp: 75, atk: ['coinsHigh', 'coinsLow', 'swingHigh', 'sweepLow', 'summon'], gap: 1.25, coat: '#3a3440' },
    fencer: { name: 'The Chain Fencer', hp: 18, sc: 1.4, sp: 72, atk: ['posts', 'fence', 'swingHigh', 'fence'], gap: 1.35, coat: '#4c4c54', tip: 'Fence: aú over it.  Posts: keep moving.  Chain: crouch.' } };
  // v5.9 more sinister, more devious, more Babylon (Solo): each boss has his own look, his own scheme, a signature trick from the
  // start and a second, nastier phase at half strength. Taunts are kid-safe. sig: the trick; rage: what he adds in phase two.
  var SCHEME = {
    chainmaster: { sig: 'hook', rage: 'whirl', taunt: ['Every link is mine!', 'Chains never sleep.', 'You will never break the chain!'], mad: 'Now feel the whole chain!',
      tip: 'Chain hook: crouch or it yanks you in.  Swing: crouch.  Sweep: aú.', look: { coat: '#3a2850', trim: '#7a5a9a', pants: '#231c2c', eye: '#ff3a3a' } },
    overseer: { sig: 'vent', rage: 'vent2', taunt: ['Back to work!', 'The furnace never stops.', 'Quotas! Quotas!'], mad: 'Stoke the furnace!',
      tip: 'Steam vents: step off the glowing spot.  Charge: aú over him.', look: { coat: '#5a2e1c', trim: '#c8642a', pants: '#2c1c14', eye: '#ffb02a' } },
    twins: { sig: 'pincer', rage: 'pincer', taunt: ['Two against one!', 'Left or right? Guess!', 'We see everything twice.'], mad: 'You freed my brother? Now I am mad!',
      tip: 'Pincer: they rush from both sides. Aú over one of them.', look: { coat: '#18181e', trim: '#c8322a', pants: '#101014', eye: '#ff3a3a', coat2: '#d8d8de', pants2: '#a8a8b0' } },
    jailer: { sig: 'cage', rage: 'cage2', taunt: ['Lights out!', 'Every cell has your name.', 'Nobody leaves my jail.'], mad: 'Lock it ALL down!',
      tip: 'Falling cage: move off the shadow. Caught? Shake ◀ ▶.  Keys: crouch.', look: { coat: '#1e2c44', trim: '#c8a84a', pants: '#141c2c', eye: '#ffd24a' } },
    baron: { sig: 'bribe', rage: 'shield', taunt: ['Everyone has a price.', 'Gold talks. Chains listen.', 'I will buy your Axé!'], mad: 'Guards! Protect my gold!',
      tip: 'Gold sack: crouch, or it steals your Axé.  Shield: free his guards first.', look: { coat: '#2a1830', trim: '#d4af37', pants: '#1c1020', eye: '#ff3a8a' } },
    fencer: { sig: 'wall', rage: 'wall2', taunt: ['This land? Sold!', 'Fences make money.', 'Private property! Keep out!'], mad: 'Fence it ALL in!',
      tip: 'Chain-link wall: break it with a kick or spin.  Fence: aú.  Posts: keep moving.', look: { coat: '#3a3a26', trim: '#e07a2a', pants: '#26261a', eye: '#ff5a2a' } } };
  // v5.9 the Bronze Emperor (Solo's reference: a colossal bronze emperor's head): the power behind Babylon. When the Baron falls
  // at the Tower, the giant head rises: it stares, it decrees, it slams. It can only be kicked when it bows low after a slam.
  BOSS.emperor = { name: 'The Bronze Emperor', hp: 20, sc: 1, sp: 0, atk: [], gap: 1.5, coat: '#6a5638', tip: 'Stare: crouch under a high beam, aú over a low one.  Decrees: move.  When he bows after a slam: kick!' };
  SCHEME.emperor = { sig: 'slam', rage: 'stare2', taunt: ['Kneel before Babylon.', 'I see everything.', 'All roads lead to me.', 'Babylon is forever.'], mad: 'Babylon is ETERNAL!', tip: BOSS.emperor.tip, look: { coat: '#6a5638', trim: '#b89a5a', pants: '#3a2e20', eye: '#ff3a2a' } };
  // v5.9 the Marble General (Solo's second reference: a marble emperor-general, arm raised, commanding): when the Fencer falls in the
  // new land, the statue steps down from its plinth. He points and his soldiers march; he throws marble laurels; in phase two he
  // calls his legion and his cloak shields him until they're freed.
  BOSS.general = { name: 'The Marble General', hp: 20, sc: 1.55, sp: 70, atk: ['laurelHigh', 'laurelLow', 'sweepLow', 'swingHigh'], gap: 1.4, coat: '#e4d8c0', tip: 'He points: soldiers march.  Laurels: crouch or aú.  Legion: free them to break his shield.' };
  SCHEME.general = { sig: 'command', rage: 'legion', taunt: ['Soldiers, advance!', 'This land belongs to Babylon.', 'I command. You obey.', 'Stand in line!'], mad: 'Legion! To me!', tip: BOSS.general.tip, look: { coat: '#e4d8c0', trim: '#b8a888', pants: '#d8ccb2', eye: '#7ad0ff' } };
  // v5.9 Senator Goldsmile (Solo's third idea: a modern politician): a made-up Babylon politician, not anyone real. Dark suit, red
  // striped tie, a big practised smile, Babylon's own flag behind him. He's the one the Jailer works for: red tape that ties you
  // up, promises that pop into nothing, and the flip-flop (he vanishes and pops up behind you).
  BOSS.senator = { name: 'Senator Goldsmile', hp: 18, sc: 1.3, sp: 85, atk: ['swingHigh', 'sweepLow', 'promise'], gap: 1.35, coat: '#1e2230', tip: 'Red tape: crouch, or shake free.  Promises: kick them.  Flip-flop: he pops up behind you, turn around!' };
  SCHEME.senator = { sig: 'redtape', rage: 'promise2', taunt: ['Trust me!', 'Vote for chains!', 'I promise... nothing.', 'Smile for the cameras!'], mad: 'No more Mister Nice Smile!', tip: BOSS.senator.tip, look: { coat: '#1e2230', trim: '#c8322a', pants: '#181b26', eye: '#ffd24a' } };
  // v5.9 the plans (Solo: "make their ruthless intentions clear"): what each boss wants, said plainly in his entrance, on the
  // banner and by him, so keiki know why he has to be stopped. Ruthless schemes, nobody hurt.
  var PLANS = {
    chainmaster: ['Chain up every drum in Pāhoa so the roda never plays again.', 'No more drums!'],
    overseer: ['Melt down the people\'s tools and make everyone work his furnaces for nothing.', 'Work for free!'],
    twins: ['Fence off the cane road and charge a toll to walk on your own land.', 'Pay the toll!'],
    jailer: ['Lock up anyone who dances or sings, and throw away the keys.', 'No dancing!'],
    senator: ['Sell the beaches, tax the water, and tie up anyone who complains in red tape.', 'Sold! Taxed! Signed!'],
    baron: ['Buy every farm and spring on the island, then sell the water back by the cup.', 'All mine!'],
    emperor: ['Rule the whole island forever: every road, every river, every heart.', 'Kneel!'],
    fencer: ['Fence off the new lava land and sell it to the highest bidder.', 'Keep out!'],
    general: ['March his legion onto the new land and claim it all for Babylon.', 'Claim it all!'] };
  Object.keys(PLANS).forEach(function (k) { SCHEME[k].plan = PLANS[k][0]; SCHEME[k].shout = PLANS[k][1]; });
  Object.keys(SCHEME).forEach(function (k) { BOSS[k].tip = SCHEME[k].tip; });
  var MOVES = {
    martelo: { name: 'Martelo', dur: 0.26, on: [0.06, 0.17], reach: 78, hi: ['high', 'mid'], dmg: 1, knock: 50 },
    rasteira: { name: 'Rasteira', dur: 0.34, on: [0.08, 0.24], reach: 90, hi: ['low'], dmg: 1, knock: 30 },
    armada: { name: 'Armada', dur: 0.46, on: [0.12, 0.34], reach: 98, hi: ['high', 'mid'], dmg: 2, knock: 90, both: true },
    compasso: { name: 'Meia lua de compasso', dur: 0.52, on: [0.18, 0.4], reach: 108, hi: ['mid', 'low'], dmg: 3, knock: 120 },
    morcego: { name: 'Vôo do morcego', dur: 0.32, on: [0.04, 0.26], reach: 76, hi: ['high', 'mid', 'low'], dmg: 2, knock: 80 },
    // v5.3: the moves from Solo's reference clip (Armada and Meia lua were already here as spins)
    ponteira: { name: 'Ponteira', dur: 0.22, on: [0.05, 0.14], reach: 82, hi: ['high', 'mid'], dmg: 1, knock: 40 },   // the quick front snap kick
    bencao: { name: 'Bênção', dur: 0.38, on: [0.12, 0.26], reach: 92, hi: ['mid'], dmg: 2, knock: 190, step: 90 },   // the push kick with the sole: sends a foe far
    meialua: { name: 'Meia lua de frente', dur: 0.36, on: [0.1, 0.26], reach: 96, hi: ['high', 'mid'], dmg: 1, knock: 70 },   // the inside crescent, straight leg
    chapa: { name: 'Chapa giratória', dur: 0.5, on: [0.22, 0.38], reach: 106, hi: ['mid'], dmg: 3, knock: 160, spin: true },   // turn the back, kick out with the sole
    queixada: { name: 'Queixada', dur: 0.42, on: [0.14, 0.3], reach: 100, hi: ['high', 'mid'], dmg: 2, knock: 90, step: 150 } };   // stepping outside crescent
  // strings: press again while a move is landing and the next one follows
  var CHAIN = { martelo: { k: 'ponteira' }, ponteira: { k: 'bencao' }, armada: { s: 'meialua' }, meialua: { s: 'chapa' } };
  var FOE = { guard: { pts: 100, hp: 1, sp: 105, w: 34 }, thrower: { pts: 300, hp: 2, sp: 95, w: 34 }, lookout: { pts: 200, hp: 1, sp: 150, w: 26 } };
  var SKIN_FREE = ['#8d5a3b', '#c48e64', '#5a3a26', '#e0b48a', '#7a4a2a', '#a86c44'];
  var SHIRT_FREE = ['#d4af37', '#2f8a4a', '#c8322a', '#2a6ab0', '#e07a2a', '#7a3a9a'];

  /* ---------- sound: the berimbau and caxixi on the game's audio context, plus short effects ---------- */
  var noiseBuf = null;
  function AC() { var a = opts.audio; return a && a.state === 'running' ? a : null; }
  function noise(a) { if (noiseBuf) return noiseBuf; var b = a.createBuffer(1, Math.floor(a.sampleRate * 0.3), a.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return (noiseBuf = b); }
  function berimbau(t, kind) {   // dong (open string), ding (pressed with the stone), tch (buzz)
    var a = AC(); if (!a) return; try {
      if (kind === 'tch' || kind === 'cax') { var s = a.createBufferSource(), bp = a.createBiquadFilter(), gn = a.createGain(); s.buffer = noise(a); bp.type = 'bandpass'; bp.frequency.value = kind === 'cax' ? 6500 : 2600; bp.Q.value = kind === 'cax' ? 1.2 : 4; s.connect(bp); bp.connect(gn); gn.connect(a.destination);
        gn.gain.setValueAtTime(kind === 'cax' ? 0.05 : 0.11, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'cax' ? 0.05 : 0.07)); s.start(t); s.stop(t + 0.1); return; }
      var f = kind === 'dong' ? 196 : 220, o = a.createOscillator(), lp = a.createBiquadFilter(), g2 = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.03, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
      lp.type = 'lowpass'; lp.Q.value = 6; lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(2200, t + 0.18); lp.frequency.exponentialRampToValueAtTime(700, t + 0.45);   // the gourd opening off the belly: the "wah"
      o.connect(lp); lp.connect(g2); g2.connect(a.destination); g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.09, t + 0.01); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); o.start(t); o.stop(t + 0.6);
    } catch (e) { }
  }
  var PATTERN = ['tch', 'tch', 'dong', null, 'ding', null, 'tch', 'tch'];   // eighth notes, one bar of four beats (our own pattern)
  function sfx(kind) {
    var a = AC(); if (!a) return; try {
      var t = a.currentTime, o = a.createOscillator(), gn = a.createGain(); o.connect(gn); gn.connect(a.destination);
      var set = { hit: ['sine', 190, 70, 0.12, 0.2], free: ['sine', 880, 1320, 0.28, 0.1], hurt: ['sawtooth', 230, 90, 0.25, 0.07], brk: ['square', 1500, 900, 0.06, 0.05], boss: ['sawtooth', 110, 150, 0.5, 0.07], clear: ['triangle', 523, 1046, 0.5, 0.1], axe: ['sine', 300, 1200, 0.6, 0.12], grab: ['square', 120, 100, 0.2, 0.05], au: ['triangle', 400, 700, 0.18, 0.05] }[kind] || ['sine', 440, 440, 0.1, 0.05];
      o.type = set[0]; o.frequency.setValueAtTime(set[1], t); o.frequency.exponentialRampToValueAtTime(set[2], t + set[3]);
      gn.gain.setValueAtTime(set[4], t); gn.gain.exponentialRampToValueAtTime(0.0001, t + set[3] + 0.05); o.start(t); o.stop(t + set[3] + 0.08);
      if (kind === 'free' || kind === 'brk') berimbau(t + 0.01, 'tch');
    } catch (e) { }
  }
  function clock() { if (S && S.net) return S.simT; var a = AC(); return S && S.audioClock && a ? a.currentTime : performance.now() / 1000; }   // v6.0 online: the beat runs on the match's own clock
  function musicTick() {
    if (!S || !S.mus) return; var a = AC(), m = S.mus;
    if (S.net) { var nt = S.simT; if (m.next < nt - 0.5) m.next = nt; while (m.next < nt + 0.12) { if (a) { var at = a.currentTime + (m.next - nt), k0 = PATTERN[m.step % 8]; if (at >= a.currentTime) { if (k0) berimbau(at, k0); berimbau(at, 'cax'); } } m.step++; m.next += BEAT / 2; } return; }   // online: the music follows the match clock
    if (!!a !== S.audioClock) { S.audioClock = !!a; m.t0 = clock(); m.next = m.t0; m.step = 0; }   // the clock changed (audio started): start the bar again
    var now = clock(); if (m.next < now - 0.5) { m.next = now; }
    while (m.next < now + 0.12) { var k = PATTERN[m.step % 8]; if (a) { if (k) berimbau(m.next, k); berimbau(m.next, 'cax'); } m.step++; m.next += BEAT / 2; }
  }
  var beatOff = false;   // tests only
  function onBeat() { if (!S || !S.mus || beatOff) return false; var ph = ((clock() - S.mus.t0) % BEAT + BEAT) % BEAT; return ph < 0.11 || ph > BEAT - 0.11; }

  /* ---------- the run ---------- */
  function newHero(who) { return { who: who || 'randy', x: 0, y: 0, vy: 0, vx: 0, face: 1, air: false, crouch: false, act: null, hp: 100, max: 100, hurtT: 0, flash: 0, grabbed: [], shakes: 0, lastDir: 0, walkPh: 0, auT: 0, down: 0 }; }
  function startRun(cfg) {
    var d = DIFF[cfg.diff] || DIFF.normal; P.diff = cfg.diff in DIFF ? cfg.diff : 'normal';
    S = { diff: d, round: cfg.round || 1, stage: cfg.stage || 1, score: cfg.score || 0, lives: 3, freed: 0, hero: null, heroes: [], two: cfg.players === 2, foes: [], shots: [], fx: [], people: [], phase: 'intro', t: 0, axe: 0, paused: false, shake: 0, audioClock: !!AC(), mus: null };
    S.heroes = S.two ? [newHero('randy'), newHero('eugene')] : [newHero('randy')]; S.hero = S.heroes[0];   // v5.8 Eugene is player 2
    S.mus = { t0: clock(), next: clock(), step: 0 }; P.plays = (P.plays | 0) + 1; if (S.two) P.duo = (P.duo | 0) + 1; changed(); loadStage(S.stage);
  }
  function stageDef(n) { return STAGES[(n - 1) % STAGES.length]; }
  function loadStage(n) {
    var st = stageDef(n), d = S.diff; S.hero = S.heroes[0]; S.stage = n; S.st = st; S.dir = n % 2 ? 1 : -1; S.len = st.len + (S.round - 1) * 200;
    S.foes = []; S.shots = []; S.fx = []; S.arena = false; S.boss = []; S.bossIn = 0; S.cleared = false; S.phase = 'intro'; S.t = 0; S.time = d.time; S.spawnT = 1.6; S.hazT = 4; S.uid = 1;
    S.heroes.forEach(function (h, i) { h.max = d.hp; h.hp = h.max; h.act = null; h.grabbed = []; h.air = false; h.y = 0; h.vy = 0; h.vx = 0; h.crouch = false; h.hurtT = 1; h.down = 0; h.paraf = 0;
      h.x = (S.dir > 0 ? 80 : S.len - 80) + (i ? S.dir * 70 : 0); h.face = S.dir; });
    S.cam = camFor(heroMid()); S.cells = [];
    for (var i = 0; i < 6; i++) S.cells.push({ x: S.dir > 0 ? S.len - 120 - i * 130 : 120 + i * 130, open: 0 });
    bgCache = null; say('Stage ' + n + ': ' + st.name + '. ' + (S.dir > 0 ? 'Head right.' : 'Head left.'));
    S.cine = null; S.seen = S.seen || {}; var sk = n + 'r' + S.round; if (!S.seen[sk]) { S.seen[sk] = 1; cine('title', { line: NARR.stage[(n - 1) % NARR.stage.length] }); }   // v5.5: the title scene, once per stage
  }
  function heroMid() { var live = S.heroes.filter(function (h) { return !h.down; }); if (!live.length) live = S.heroes; return live.reduce(function (a, h) { return a + h.x; }, 0) / live.length; }   // v5.8 the camera follows the middle of the players
  function nearHero(x) { var best = null, bd = 1e9; S.heroes.forEach(function (h) { if (h.down) return; var d = Math.abs(h.x - x); if (d < bd) { bd = d; best = h; } }); return best || S.heroes[0]; }
  function heroName(h) { return h && h.who === 'eugene' ? 'Eugene' : 'Ras Randy'; }
  function camFor(x) { var c = x - W / 2; if (S.arena) c = S.dir > 0 ? S.len - W : 0; return Math.max(0, Math.min(S.len - W, c)); }
  function rnd(a, b) { return a + R() * (b - a); }
  // v6.0 online: both games must play the very same match. The game's luck comes from one shared starting number (S.rs) instead of
  // Math.random, and the few curves the game uses are worked out with plain arithmetic (dsin), which every browser does the same way.
  function R() { if (!S || !S.net) return Math.random(); var a = S.rs = (S.rs + 0x6D2B79F5) | 0, t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  var TAU = 6.283185307179586;
  function dsin(x) { var y = x - Math.floor(x / TAU + 0.5) * TAU; if (y > 1.5707963267948966) y = 3.141592653589793 - y; else if (y < -1.5707963267948966) y = -3.141592653589793 - y; var y2 = y * y; return y * (1 - y2 / 6 * (1 - y2 / 20 * (1 - y2 / 42 * (1 - y2 / 72 * (1 - y2 / 110 * (1 - y2 / 156)))))); }
  function dcos(x) { return dsin(x + 1.5707963267948966); }

  /* input: keys, touch buttons and gamepads, merged */
  var KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', ArrowUp: 'u', KeyW: 'u', KeyJ: 'k', KeyZ: 'k', KeyK: 's', KeyX: 's', Space: 'x' };
  var KEYS1 = { KeyA: 'l', KeyD: 'r', KeyS: 'd', KeyW: 'u', KeyJ: 'k', KeyZ: 'k', KeyK: 's', KeyX: 's', Space: 'x' };   // v5.8 two players: player 1
  var KEYS2 = { ArrowLeft: 'l', ArrowRight: 'r', ArrowDown: 'd', ArrowUp: 'u', Period: 'k', Numpad1: 'k', Slash: 's', Numpad2: 's', Enter: 'x', NumpadEnter: 'x', Numpad0: 'x' };   // and player 2 (Eugene)
  var held = {}, edge = {}, helds = [{}, {}], edges = [{}, {}];
  function readInput(n) {
    n = n | 0; var two = !!(S && S.two && !S.net), map = !two ? KEYS : n ? KEYS2 : KEYS1, td = n ? tdown2 : tdown;   // online each device plays one hero with the full controls
    var st = { l: 0, r: 0, d: 0, u: 0, k: 0, s: 0, x: 0 };
    Object.keys(map).forEach(function (c) { if (keys[c]) st[map[c]] = 1; });
    Object.keys(st).forEach(function (a) { if (td[a]) st[a] = 1; });
    var pads = navigator.getGamepads ? navigator.getGamepads() : [], pd = null, seen = 0; for (var i = 0; pads && i < pads.length; i++) if (pads[i]) { if (seen === n) { pd = pads[i]; break; } seen++; }
    if (pd) { var b = function (n) { return pd.buttons[n] && pd.buttons[n].pressed; }, ax = pd.axes[0] || 0, ay = pd.axes[1] || 0;
      if (ax < -0.4 || b(14)) st.l = 1; if (ax > 0.4 || b(15)) st.r = 1; if (ay > 0.5 || b(13)) st.d = 1; if (ay < -0.6 || b(12) || b(2) || b(3)) st.u = 1; if (b(0)) st.k = 1; if (b(1)) st.s = 1; if (b(4) || b(5)) st.x = 1;
      var sk = 'start' + n; if (b(9) && !padWas[sk]) togglePause(); padWas[sk] = !!b(9); }
    if (S && S.net) return st;   // online: the match works out presses from both players' inputs (applyEdges)
    var E = edges[n], Hd = helds[n]; Object.keys(st).forEach(function (a) { E[a] = st[a] && !Hd[a]; Hd[a] = st[a]; });
    return st;
  }
  function applyEdges(st, n) { var E = edges[n], Hd = helds[n]; Object.keys(st).forEach(function (a) { E[a] = st[a] && !Hd[a]; Hd[a] = st[a]; }); return st; }

  function spawnFoe(kind, side) {
    var f = FOE[kind], d = S.diff, x = side > 0 ? S.cam + W + 40 : S.cam - 40;
    var o = { id: S.uid++, kind: kind, x: x, y: 0, vy: 0, face: side > 0 ? -1 : 1, hp: f.hp + (S.round > 1 && kind !== 'lookout' ? 1 : 0), sp: f.sp * (0.9 + R() * 0.25) * (d.foe > 1 ? 1.12 : d.foe < 1 ? 0.88 : 1), w: f.w, state: 'walk', t: 0, cd: rnd(0.8, 1.6), stun: 0, flash: 0,
      skin: SKIN_FREE[(R() * SKIN_FREE.length) | 0], shirt: SHIRT_FREE[(R() * SHIRT_FREE.length) | 0], ph: R() * 6 };
    S.foes.push(o); return o;
  }
  function spawnHazard(kind) {
    var h = S.heroes[(R() * S.heroes.length) | 0], ahead = S.dir;
    if (kind === 'wheel') { var sx = ahead > 0 ? S.cam + W + 30 : S.cam - 30; S.shots.push({ kind: 'wheel', x: sx, y: 16, vx: -ahead * (250 + 40 * S.diff.foe), vy: 0, h: 'low', r: 16, spin: 0 }); }
    else { var tx = h.x + ahead * rnd(30, 150); S.shots.push({ kind: 'shackle', x: tx, y: 560, vx: 0, vy: 0, h: 'high', r: 14, warn: 0.75 }); }
  }
  function pickKind(mix) { var tot = 0, k; for (k in mix) tot += mix[k]; var r = R() * tot; for (k in mix) { r -= mix[k]; if (r <= 0) return k; } return 'guard'; }

  function zonesOf(o) { if (o.boss) return ['high', 'mid', 'low']; if (o.kind === 'lookout') return o.y > 30 ? ['mid', 'high'] : ['low']; return ['high', 'mid', 'low']; }
  function heroBand(h) { if (h.air) return [h.y + 10, h.y + 80]; return h.crouch || (h.act && (h.act.mv === 'rasteira' || h.act.mv === 'compasso')) ? [0, 70] : [0, 120]; }
  var BAND = { low: [0, 42], mid: [42, 88], high: [88, 128] };
  function bandHit(band, h2) { if (h2 === 'all') return true; var b = BAND[h2]; return band[1] > b[0] && band[0] < b[1]; }

  function hurtHero(dmg, fromX, why) {
    var h = S.hero; if (h.hurtT > 0 || h.down || S.phase !== 'play') return false;
    h.hp -= dmg; h.hurtT = 0.9; h.flash = 0.3; h.act = null; var dir = h.x < fromX ? -1 : 1; h.x += dir * 36; if (!reduce) S.shake = 0.25; sfx('hurt');
    if (h.grabbed.length) { h.grabbed.forEach(function (f) { f.state = 'walk'; f.stun = 0.6; f.x += (f.x < h.x ? -60 : 60); }); h.grabbed = []; }
    if (h.hp <= 0) { h.hp = 0; heroDown(); } else if (why) say(why);
    return true;
  }
  function heroDown() {
    var h = S.hero; h.down = 2.2; S.lives--; h.grabbed = []; h.act = null;
    if (S.two) { say(heroName(h) + ' is down. ' + (S.lives > 0 ? S.lives + (S.lives === 1 ? ' life' : ' lives') + ' left.' : 'No lives left.')); return; }
    say(S.lives > 0 ? 'Ras Randy is down. ' + S.lives + (S.lives === 1 ? ' life' : ' lives') + ' left: the stage starts again.' : 'Game over.');
  }
  function freeFoe(o, why) {
    if (o.freed) return; o.freed = 1.6; o.state = 'freed'; o.t = 0; S.freed++; P.freed = (P.freed | 0) + 1;
    var pts = (o.boss ? 2000 * S.stage : FOE[o.kind].pts) * (why === 'beat' ? 2 : 1) * S.round; S.score += pts; S.axe = Math.min(100, S.axe + (o.boss ? 30 : 9));
    pop(o.x, o.boss ? 170 : 130, o.boss ? 'Free! +' + pts : (why === 'beat' ? 'On the beat! ×2  ' : 'Free! ') + '+' + pts, why === 'beat' ? '#ffd34d' : '#9fe870');
    for (var i = 0; i < (o.boss ? 16 : 7); i++) S.fx.push({ k: 'link', x: o.x, y: 70 + R() * 40, vx: rnd(-220, 220), vy: rnd(200, 520), t: 1.2, r: R() * 6 });
    sfx('free'); changed();
  }
  function pop(x, y, txt, col) { S.fx.push({ k: 'txt', x: x, y: y, t: 1.2, txt: txt, col: col || '#fff' }); }

  /* hero attacks against foes, bosses and shots */
  function moveHits(h) {
    var a = h.act, m = MOVES[a.mv]; if (a.t < m.on[0] || a.t > m.on[1]) return;
    var targets = S.foes.concat(S.boss);
    targets.forEach(function (o) {
      if (o.freed || a.hits[o.id]) return; var dx = o.x - h.x, side = dx * h.face;
      if (!m.both && side < -12) return; if (Math.abs(dx) > m.reach + (o.w || 30) / 2 * (o.sc || 1)) return;
      var zs = zonesOf(o); if (!m.hi.some(function (z) { return zs.indexOf(z) >= 0; })) return;
      if (o.boss && o.type === 'emperor' && o.state !== 'bow') { a.hits[o.id] = 1; if (Math.abs(o.x - h.x) < 140) pop(o.x, 230, 'Too high! Wait for him to bow.', '#d9cfb8'); return; }   // v5.9 the Emperor only comes in reach when he bows
      if (o.boss && o.shield) { a.hits[o.id] = 1; pop(o.x, 170, 'Shielded!', '#d4af37'); sfx('brk'); return; }   // v5.9 free his guards first
      if (o.boss && o.state === 'charge' && a.mv !== 'armada' && a.mv !== 'compasso' && a.mv !== 'chapa') return;   // only a spin stops a charge (v5.3: the chapa giratória too)
      a.hits[o.id] = 1; var beat = onBeat(), dmg = m.dmg + (beat ? 1 : 0);
      if (beat) S.axe = Math.min(100, S.axe + 6);
      o.hp -= dmg; o.flash = 0.18; o.x += (dx >= 0 ? 1 : -1) * m.knock * (o.boss ? 0.3 : 1); sfx('hit');
      if (o.hp <= 0) freeFoe(o, beat ? 'beat' : ''); else { o.stun = o.boss ? 0.25 : 0.45; if (o.boss && o.state !== 'atk') { o.state = 'walk'; o.cd = Math.max(o.cd, 0.6); } if (beat) pop(o.x, 140, 'On the beat!', '#ffd34d'); }
      if (h.grabbed.indexOf(o) >= 0) h.grabbed.splice(h.grabbed.indexOf(o), 1);
    });
    S.shots.forEach(function (s) {
      if (s.dead || !s.breakable && s.kind !== 'wheel' && s.kind !== 'bola' && s.kind !== 'key' && s.kind !== 'coin' && s.kind !== 'laurel' && s.kind !== 'shackle' && s.kind !== 'fence') return;
      var dx = s.x - h.x; if (!m.both && dx * h.face < -10) return; if (Math.abs(dx) > m.reach + s.r) return;
      if (m.hi.indexOf(s.h) < 0) return; s.dead = true; S.score += 50 * S.round; S.axe = Math.min(100, S.axe + 4); pop(s.x, 110, '+50', '#cfe'); sfx('brk');
      for (var i = 0; i < 4; i++) S.fx.push({ k: 'link', x: s.x, y: (s.y || 20), vx: rnd(-160, 160), vy: rnd(150, 400), t: 0.9, r: R() * 6 });
    });
  }
  function startMove(h, mv) { h.act = { mv: mv, t: 0, hits: {} }; pop(h.x, h.air ? h.y + 150 : 150, MOVES[mv].name, '#f2c14e'); teach(mv); }
  function roda() {   // full Axé: the roda frees every guard on screen and stuns the boss
    sfx('axe'); S.fx.push({ k: 'ring', x: S.hero.x, t: 0.9 }); pop(S.hero.x, 190, 'Iê!', '#ffd34d'); teach('ie'); say('Iê! Axé! The roda frees everyone around ' + heroName(S.hero) + '.');
    S.foes.forEach(function (o) { if (!o.freed && Math.abs(o.x - S.hero.x) < W) freeFoe(o, ''); });
    S.shots.forEach(function (s) { s.dead = true; });
    S.boss.forEach(function (b) { if (!b.freed) { b.hp -= 3; b.stun = 1.6; b.state = 'walk'; b.flash = 0.3; if (b.hp <= 0) freeFoe(b, ''); } });
    S.heroes.forEach(function (q) { q.grabbed = []; }); S.axe = 0;
  }

  function updateHero(dt, inp) {
    var h = S.hero; h.hurtT = Math.max(0, h.hurtT - dt); h.flash = Math.max(0, h.flash - dt);
    if (h.down) { h.down -= dt; if (h.down <= 0) {
        if (S.two) { var mate = S.heroes.filter(function (q) { return q !== h && !q.down; })[0];
          if (mate && S.lives > 0) { h.down = 0; h.hp = Math.round(h.max * 0.6); h.hurtT = 1.2; h.x = mate.x - S.dir * 50; h.y = 0; h.air = false; h.face = S.dir; pop(h.x, 160, heroName(h) + ' is back!', '#9fe870'); say(heroName(h) + ' is back up.'); return; }   // back up beside the other player
          if (mate) { h.down = 0.01; return; }   // no lives: stay down while the other plays on
          h.down = 0; if (S.lives > 0) loadStage(S.stage); else gameOver(); return; }
        h.down = 0; if (S.lives > 0) loadStage(S.stage); else gameOver(); } return; }
    if (h.lock > 0) {   // v5.9 caged by the Jailer: shake free
      h.lock -= dt; h.act = null; h.crouch = false; if (edge.l || edge.r || edge.k || edge.s || edge.u) { h.lock -= 0.18; if (!reduce) S.shake = 0.06; }
      if (h.lock <= 0) { h.lock = 0; pop(h.x, 150, 'Broke out!', '#fff'); h.hurtT = 0.5; } return; }
    if (h.grabbed.length) {   // shake free
      h.hp -= S.diff.grab * h.grabbed.length * dt; h.crouch = false; h.act = null;
      var pressed = (edge.l && h.lastDir !== -1) || (edge.r && h.lastDir !== 1) || edge.k || edge.s || edge.u || edge.d;
      if (edge.l) h.lastDir = -1; if (edge.r) h.lastDir = 1;
      if (pressed) { h.shakes++; if (!reduce) S.shake = 0.08; }
      if (h.shakes >= S.diff.shake) { h.grabbed.forEach(function (f) { f.state = 'walk'; f.stun = 0.9; f.x += (f.x < h.x ? -70 : 70); }); h.grabbed = []; h.shakes = 0; pop(h.x, 150, 'Shook free!', '#fff'); h.hurtT = 0.5; }
      if (h.hp <= 0) { h.hp = 0; heroDown(); }
      return;
    }
    if (edge.x && S.axe >= 100) { cineAxe(); return; }   // v5.5: the Axé is the parafuso, the tornado kick
    if (h.act) { var am = MOVES[h.act.mv], ch = CHAIN[h.act.mv];
      h.act.t += dt; if (am.step && h.act.t < am.on[1]) h.x += h.face * am.step * dt;
      if (ch && h.act.t >= am.on[0] && ((ch.k && edge.k) || (ch.s && edge.s))) h.act.next = ch.k && edge.k ? ch.k : ch.s;
      moveHits(h);
      if (h.act && h.act.t >= am.dur) { var nx = h.act.next; h.act = null; if (nx) startMove(h, nx); } }
    h.role = false;
    if (h.air) {
      h.x += h.vx * dt; h.y -= h.vy * dt; h.vy += GRAV * dt; h.auT += dt;
      if (!h.act && !h.maca && edge.k) startMove(h, 'morcego');
      if (h.y <= 0) { h.y = 0; h.air = false; h.maca = false; h.vx = 0; h.vy = 0; if (h.act && h.act.mv === 'morcego') h.act = null; }
    } else if (!h.act) {
      h.crouch = !!inp.d;
      var mvDir = inp.l && !inp.r ? -1 : inp.r && !inp.l ? 1 : 0;
      if (edge.u && h.crouch) { h.air = true; h.maca = true; h.crouch = false; h.vy = -500; h.y = 0.1; h.auT = 0; h.vx = -h.face * 220; pop(h.x, 160, 'Macaquinho', '#f2c14e'); sfx('au'); teach('macaquinho'); }   // v5.3: the back flip away
      else if (edge.u) { h.air = true; h.maca = false; h.crouch = false; h.vy = h.who === 'eugene' ? -640 : -590; h.y = 0.1; h.auT = 0; h.vx = (inp.l ? -1 : inp.r ? 1 : h.face) * (h.who === 'eugene' ? 255 : 230); if (inp.l || inp.r) h.face = inp.l ? -1 : 1; pop(h.x, 160, 'Aú', '#f2c14e'); sfx('au'); teach('au'); }
      else if (edge.k) { if (!h.crouch && mvDir) h.face = mvDir; startMove(h, h.crouch ? 'rasteira' : mvDir ? 'bencao' : 'martelo'); }   // v5.3: kick on the move is the bênção
      else if (edge.s) { if (!h.crouch && mvDir) h.face = mvDir; startMove(h, h.crouch ? 'compasso' : mvDir ? 'queixada' : 'armada'); }   // spin on the move is the queixada
      else if (!h.crouch) { if (mvDir) { h.face = mvDir; h.x += mvDir * (h.who === 'eugene' ? 210 : 185) * dt; h.walkPh += dt * 9; } }
      else if (mvDir) { if (!h.rolled) { h.rolled = true; pop(h.x, 120, 'Rolê', '#f2c14e'); teach('role'); } h.face = mvDir; h.role = true; h.x += mvDir * 150 * dt; h.walkPh += dt * 7; }   // v5.3: the rolê, low under high throws
      if (!h.role) h.rolled = false;
      if (h.crouch && !h.role && !h.negSaid) { h.negSaid = true; pop(h.x, 110, 'Negativa', '#f2c14e'); teach('negativa'); }   // v5.4: the crouch is the negativa
      if (!h.crouch) h.negSaid = false;
    }
    h.walkOn = !!(inp.l || inp.r);
    var lo = S.arena ? (S.dir > 0 ? S.len - W + 20 : 20) : 20, hi = S.arena ? (S.dir > 0 ? S.len - 20 : W - 20) : S.len - 20;
    if (S.two) { lo = Math.max(lo, S.cam + 20); hi = Math.min(hi, S.cam + W - 20); }   // v5.8 both players stay on screen
    h.x = Math.max(lo, Math.min(hi, h.x));
  }

  function updateFoes(dt) {
    var d = S.diff;
    S.foes.forEach(function (o) {
      var h = o.grabH && o.state === 'grab' ? o.grabH : nearHero(o.x); S.hero = h;   // v5.8 each foe goes for the nearer player
      o.t += dt; o.flash = Math.max(0, o.flash - dt); o.ph += dt * 6;
      if (o.freed) { o.state = 'freed'; o.freed -= dt; o.x += (o.x > h.x ? 1 : -1) * 150 * dt; o.face = o.x > h.x ? 1 : -1; return; }
      if (o.stun > 0) { o.stun -= dt; return; }
      var dx = h.x - o.x, ad = Math.abs(dx); o.face = dx >= 0 ? 1 : -1;
      if (o.kind === 'guard') {
        if (o.state === 'grab') { o.x = h.x - o.face * 26; return; }
        if (ad > 26) o.x += o.face * o.sp * dt;
        else if (!h.down && !h.air && h.hurtT <= 0 && S.phase === 'play' && h.grabbed.length < 2) { o.state = 'grab'; o.grabH = h; h.grabbed.push(o); h.act = null; h.shakes = 0; sfx('grab'); say('Grabbed! Shake left and right to get free.'); }
      } else if (o.kind === 'thrower') {
        var want = 250 + (o.id % 3) * 30;
        if (o.state === 'tele') { if (o.t >= 0.5) { o.state = 'walk'; o.cd = rnd(1.5, 2.4) / d.foe; S.shots.push({ kind: 'bola', x: o.x + o.face * 24, y: o.hiT === 'high' ? 108 : 22, vx: o.face * (300 + 40 * d.foe), vy: 0, h: o.hiT, r: 13, spin: 0 }); } return; }
        if (ad > want + 30) o.x += o.face * o.sp * dt; else if (ad < want - 60) o.x -= o.face * o.sp * 0.6 * dt;
        o.cd -= dt; if (o.cd <= 0 && ad < 520) { o.state = 'tele'; o.t = 0; o.hiT = R() < 0.5 ? 'high' : 'low'; }
      } else if (o.kind === 'lookout') {
        if (o.y > 0 || o.vy) { o.x += o.vx * dt; o.y -= o.vy * dt; o.vy += GRAV * dt; if (o.y <= 0) { o.y = 0; o.vy = 0; o.vx = 0; o.cd = rnd(0.5, 1.1); }
          if (Math.abs(o.x - h.x) < 24 && bandHit(heroBand(h), o.y > 60 ? 'high' : o.y > 25 ? 'mid' : 'low') && hurtHero(7, o.x, 'A lookout jumped on Ras Randy.')) { o.vx = -o.face * 160; o.vy = -300; o.y = Math.max(o.y, 1); }
          return; }
        o.cd -= dt; if (ad > 120) o.x += o.face * o.sp * dt * (0.6 + 0.4 * Math.abs(dsin(o.ph))); else if (o.cd <= 0) { o.vy = -560; o.y = 0.5; o.vx = o.face * Math.min(260, ad * 2.4); }
        if (ad < 22 && o.y === 0) hurtHero(5, o.x, 'A lookout bumped Ras Randy.');
      }
    });
    S.hero = S.heroes[0];
    S.foes = S.foes.filter(function (o) { return !(o.freed && o.freed <= 0) && o.x > S.cam - 300 && o.x < S.cam + W + 300; });
    S.heroes.forEach(function (h) { h.grabbed = h.grabbed.filter(function (o) { return S.foes.indexOf(o) >= 0 && !o.freed && o.state === 'grab'; }); });
  }

  function updateShots(dt) {
    S.shots.forEach(function (s) { S.heroes.forEach(function (h) { S.hero = h; shotHero(s, h, heroBand(h), dt); }); s.moved = false; });   // v5.8 shots can hit either player
    S.hero = S.heroes[0];
    S.shots = S.shots.filter(function (s) { return !s.dead; });
  }
  function shotHero(s, h, band, dt) {
    if (s.moved) dt = 0; s.moved = true;   // a shot moves once a frame, then checks each player
    {
      if (s.dead) return;
      if (s.kind === 'vent') {   // v5.9 a glowing spot, then a column of steam
        if (s.warn > 0) { s.warn -= dt; return; } s.t += dt; if (s.t > 0.55) { s.dead = true; return; }
        if (Math.abs(s.x - h.x) < s.r && hurtHero(9, s.x, 'Steam from a vent hit ' + heroName(h) + '. Step off the glowing spot.')) s.hitOnce = true; return; }
      if (s.kind === 'balloon') { s.bob = (s.bob || 0) + dt * 4; s.y += dsin(s.bob) * 12 * dt; }
      if (s.kind === 'tablet') { if (s.warn > 0) { s.warn -= dt; return; } s.vy += GRAV * 0.8 * dt; s.y -= s.vy * dt; if (s.y <= 0) { s.dead = true; sfx('brk'); for (var ti = 0; ti < 3; ti++) S.fx.push({ k: 'link', x: s.x, y: 8, vx: rnd(-120, 120), vy: rnd(100, 260), t: 0.7, r: R() * 6 }); return; }
        if (Math.abs(s.x - h.x) < s.r + 6 && s.y < heroBand(h)[1] && hurtHero(9, s.x, 'A bronze decree fell on ' + heroName(h) + '.')) s.dead = true; return; }
      if (s.kind === 'cage') {   // a cage drops on the shadow; caught, you shake free
        if (s.warn > 0) { s.warn -= dt; return; } s.vy += GRAV * dt; s.y -= s.vy * dt;
        if (s.y <= 0) { s.y = 0; s.dead = true; sfx('brk'); if (Math.abs(s.x - h.x) < s.r && !h.down && !(h.air && h.y > 60)) { h.lock = 1.6; h.lockKind = 'cage'; h.shakes = 0; hurtHero(6, s.x, heroName(h) + ' is caged! Shake ◀ ▶ to get out.'); h.hurtT = 0; h.lock = 1.6; } } return; }
      if (s.kind === 'wall') {   // slides out, then stands in the way until it is kicked down
        s.t += dt; if (s.t > 0.45) s.vx = 0; s.life -= dt; if (s.life <= 0) { s.dead = true; return; } s.x += s.vx * dt;
        if (s.vx && Math.abs(s.x - h.x) < s.r + 10 && !(h.air && h.y > 50)) { if (hurtHero(8, s.x, 'A chain-link wall slid into ' + heroName(h) + '.')) s.vx = 0; }
        if (!s.vx && !h.air && Math.abs(s.x - h.x) < s.r + 4) h.x = h.x < s.x ? s.x - s.r - 4 : s.x + s.r + 4;
        return; }
      if (s.kind === 'shackle') { if (s.warn > 0) { s.warn -= dt; return; } s.vy += GRAV * 0.7 * dt; s.y -= s.vy * dt; s.h = s.y > 88 ? 'high' : s.y > 42 ? 'mid' : 'low'; if (s.y <= 0) { s.dead = true; for (var i = 0; i < 3; i++) S.fx.push({ k: 'link', x: s.x, y: 8, vx: rnd(-120, 120), vy: rnd(100, 260), t: 0.7, r: R() * 6 }); sfx('brk'); return; }
        if (Math.abs(s.x - h.x) < 24 && s.y < band[1] && s.y > band[0] && hurtHero(8, s.x, 'A falling shackle hit Ras Randy.')) s.dead = true; return; }
      if (s.kind === 'weight' || s.kind === 'post') { s.t += dt; var p = Math.min(1, s.t / s.dur); s.x = s.x0 + (s.x1 - s.x0) * p; s.y = 4 * 190 * p * (1 - p) + 10; s.h = s.y > 88 ? 'high' : 'low'; if (p >= 1) { s.dead = true; if (!reduce) S.shake = 0.15; if (Math.abs(s.x - h.x) < 40 && !h.air) hurtHero(10, s.x, s.kind === 'post' ? 'A fence post landed on Ras Randy.' : 'The iron weight landed on Ras Randy.'); } return; }
      if (s.kind === 'key') { s.t += dt; if (s.t > s.back && !s.ret) { s.ret = true; s.vx = -s.vx; s.y = 22; s.h = 'low'; } }
      if (s.kind === 'wave') { s.t += dt; if (s.t > 1.6) s.dead = true; }
      s.x += s.vx * dt; s.spin = (s.spin || 0) + dt * 12;
      if (s.x < S.cam - 200 || s.x > S.cam + W + 200) { s.dead = true; return; }
      if (s.kind === 'hook' && Math.abs(s.x - s.x0) > 520) { s.dead = true; return; }
      if (s.kind === 'tape' && Math.abs(s.x - s.x0) > 560) { s.dead = true; return; }
      if (s.kind === 'tape' && Math.abs(s.x - h.x) < s.r + 12 && bandHit(band, 'high')) { if (hurtHero(5, s.x, 'Red tape tied up ' + heroName(h) + '! Shake ◀ ▶ to get free.')) { s.dead = true; h.hurtT = 0; h.lock = 1.4; h.lockKind = 'tape'; } return; }
      if (Math.abs(s.x - h.x) < s.r + 12 && bandHit(band, s.h) && s.kind === 'hook') { var hb = S.boss.filter(function (q) { return q.id === s.from; })[0]; if (hurtHero(6, s.x, 'The chain hook yanked ' + heroName(h) + ' in. Crouch under it.')) { s.dead = true; if (hb) { h.x = hb.x + hb.face * 70; pop(h.x, 150, 'Yanked!', '#ff5a3a'); } } return; }
      if (Math.abs(s.x - h.x) < s.r + 12 && bandHit(band, s.h) && s.kind === 'bag') { if (hurtHero(5, s.x, 'The Baron threw gold at ' + heroName(h) + '.')) { s.dead = true; var lost = Math.min(S.axe, 40); S.axe -= lost; pop(h.x, 160, lost ? 'Bribed! Axé −' + Math.round(lost) : 'Bribed!', '#d4af37'); } return; }
      if (Math.abs(s.x - h.x) < s.r + 12 && bandHit(band, s.h)) { var dmg = { bola: 8, wheel: 10, key: 9, coin: 9, wave: 10, fence: 10, laurel: 9, balloon: 5 }[s.kind] || 8; if (hurtHero(dmg, s.x - s.vx, { bola: 'A chain bola hit ' + heroName(h) + '.', wheel: 'An iron wheel hit ' + heroName(h) + '.' }[s.kind])) s.dead = true; }
    }
  }

  /* bosses: walk in, telegraph, attack; every hit breaks a chain; at zero they're free too */
  function spawnBoss() {
    var bt = S.st.boss, B = BOSS[bt], x = S.dir > 0 ? S.len - 120 : 120, n = B.name;
    var mk = function (dx, sub) { var b = { id: S.uid++, boss: true, type: bt, sub: sub || 0, x: x + dx, y: 0, face: -S.dir, hp: B.hp + (S.round - 1) * 4, max: B.hp + (S.round - 1) * 4, sc: B.sc, w: 40, state: 'walk', t: 0, cd: 1.4, stun: 0, flash: 0, sp: B.sp * (S.diff.foe > 1 ? 1.1 : S.diff.foe < 1 ? 0.9 : 1), skin: SKIN_FREE[(R() * 6) | 0], shirt: SHIRT_FREE[(R() * 6) | 0], ph: 0, summoned: false }; S.boss.push(b); return b; };
    if (B.atk && bt === 'twins') { mk(0, 0); mk(-S.dir * -0, 1).x = S.dir > 0 ? S.len - W + 60 : W - 60; } else mk(0);
    S.bossName = n; S.bossIn = 2.2; sfx('boss'); say(n + '!'); cine('boss', { line: (NARR.boss[bt] || n + '!') + (SCHEME[bt] ? ' His plan: ' + SCHEME[bt].plan : '') }); if (SCHEME[bt]) S.boss.forEach(function (q) { bossSay(q, SCHEME[bt].shout); });   // v5.5
  }
  function bossAttack(b) {
    var B = BOSS[b.type], list = B.atk.slice(), h = S.hero;
    if (b.type === 'twins') list = b.sub ? ['sweepLow', 'sweepLow', 'baton'] : ['baton', 'baton', 'sweepLow'];
    if (b.type === 'baron') { if (b.hp > b.max / 2 || b.summoned) list = list.filter(function (k) { return k !== 'summon'; }); }
    var SC = SCHEME[b.type]; if (SC) { list.push(SC.sig, SC.sig); if (b.rage) list.push(SC.rage, SC.rage, SC.sig); }   // v5.9 the signature trick, more in phase two
    if (b.type === 'baron' && (b.shield || !b.rage || b.shielded)) list = list.filter(function (k) { return k !== 'shield'; });
    if (b.type === 'general') { var live = S.foes.filter(function (o) { return !o.freed; }).length; if (live >= 3) list = list.filter(function (k) { return k !== 'command' && k !== 'legion'; }); if (b.shield) list = list.filter(function (k) { return k !== 'legion'; }); }
    if (b.type === 'twins' && S.boss.filter(function (q) { return !q.freed; }).length < 2) list = list.filter(function (k) { return k !== 'pincer'; });
    var k = list[(R() * list.length) | 0], ad = Math.abs(h.x - b.x);
    if (SC && R() < 0.3) bossSay(b, R() < 0.3 && SC.shout ? SC.shout : SC.taunt[(R() * SC.taunt.length) | 0]);
    if ((k === 'swingHigh' || k === 'sweepLow' || k === 'baton' || k === 'keyring') && ad > 200) k = b.type === 'overseer' ? 'weight' : b.type === 'jailer' ? 'keys' : b.type === 'baron' ? (R() < 0.5 ? 'coinsHigh' : 'coinsLow') : b.type === 'general' ? (R() < 0.5 ? 'laurelHigh' : 'laurelLow') : k;
    if (k === 'pincer') { bossAttackForce(b, 'pincer'); return; }   // both twins rush from their sides
    if (k === 'command' || k === 'legion' || k === 'promise2') { b.atk = k; b.state = 'tele'; b.t = 0; b.hitDone = false; return; }
    if (b.type === 'senator' && R() < (b.rage ? 0.35 : 0.2)) { b.atk = 'flipflop'; b.state = 'tele'; b.t = 0; b.hitDone = false; return; }   // the flip-flop
    if (k === 'whirl' || k === 'vent2' || k === 'cage2' || k === 'wall2') { b.atk = k; b.state = 'tele'; b.t = 0; b.hitDone = false; return; }
    b.atk = k; b.state = 'tele'; b.t = 0; b.hitDone = false;
  }
  function bossAttackForce(b, k) { var h = S.hero; if (k === 'pincer') { S.boss.forEach(function (q) { if (q.freed) return; q.atk = 'charge'; q.state = 'tele'; q.t = 0; q.hitDone = false; q.face = h.x >= q.x ? 1 : -1; q.tgt = h; }); bossSay(b, 'Pincer!'); } }   // the Twin Wardens' pincer
  function spawnEmperor() {
    S.emperor = true; S.boss.forEach(function (b) { b.freed = 1.6; b.state = 'freed'; S.foes.push(b); b.boss = false; b.kind = 'guard'; });   // the freed Baron dances off with the others
    var x = S.dir > 0 ? S.len - 220 : 220, B = BOSS.emperor, hp = B.hp + (S.round - 1) * 5;
    S.boss = [{ id: S.uid++, boss: true, type: 'emperor', x: x, y: 150, face: -S.dir, hp: hp, max: hp, sc: 1, w: 120, state: 'float', t: 0, cd: 2.2, stun: 0, flash: 0, sp: 0, ph: 0, low: 0, skin: '#8d5a3b', shirt: '#2f8a4a' }];
    S.bossName = B.name; S.bossIn = 2.2; sfx('boss'); say('The Bronze Emperor rises behind the Tower!'); if (!reduce) S.shake = 0.5;
    cine('boss', { line: NARR.boss.emperor + ' His plan: ' + SCHEME.emperor.plan }); bossSay(S.boss[0], SCHEME.emperor.shout);
  }
  function spawnSenator() {
    S.senator = true; S.boss.forEach(function (b) { b.freed = 1.6; b.state = 'freed'; S.foes.push(b); b.boss = false; b.kind = 'guard'; });
    var B = BOSS.senator, hp = B.hp + (S.round - 1) * 5, x = S.dir > 0 ? S.len - 150 : 150;
    S.boss = [{ id: S.uid++, boss: true, type: 'senator', x: x, y: 0, face: -S.dir, hp: hp, max: hp, sc: B.sc, w: 40, state: 'walk', t: 0, cd: 1.4, stun: 0, flash: 0, sp: B.sp * (S.diff.foe > 1 ? 1.1 : 1), ph: 0, skin: '#c48e64', shirt: '#2a6ab0' }];
    S.flagX = x + S.dir * 70; S.bossName = B.name; S.bossIn = 2.2; sfx('boss'); say('Senator Goldsmile steps out from behind the Jail!'); if (!reduce) S.shake = 0.3;
    cine('boss', { line: NARR.boss.senator + ' His plan: ' + SCHEME.senator.plan }); bossSay(S.boss[0], SCHEME.senator.shout);
  }
  function spawnGeneral() {
    S.general = true; S.boss.forEach(function (b) { b.freed = 1.6; b.state = 'freed'; S.foes.push(b); b.boss = false; b.kind = 'guard'; });
    var B = BOSS.general, hp = B.hp + (S.round - 1) * 5, x = S.dir > 0 ? S.len - 140 : 140;
    S.boss = [{ id: S.uid++, boss: true, type: 'general', x: x, y: 0, face: -S.dir, hp: hp, max: hp, sc: B.sc, w: 44, state: 'walk', t: 0, cd: 1.6, stun: 0, flash: 0, sp: B.sp * (S.diff.foe > 1 ? 1.1 : 1), ph: 0, skin: '#8d5a3b', shirt: '#2f8a4a' }];
    S.bossName = B.name; S.bossIn = 2.2; sfx('boss'); say('The Marble General steps down from his plinth!'); if (!reduce) S.shake = 0.4;
    cine('boss', { line: NARR.boss.general + ' His plan: ' + SCHEME.general.plan }); bossSay(S.boss[0], SCHEME.general.shout);
  }
  function updEmperor(b, dt, h) {   // floats high; stares, decrees and slams; bows low (and can be kicked) after a slam
    var SC = SCHEME.emperor, gap = (b.rage ? 0.65 : 1) / S.diff.foe, home = S.dir > 0 ? S.len - 220 : 220;
    if (b.state === 'float') { b.y += (150 + dsin(b.ph) * 12 - b.y) * Math.min(1, dt * 3); b.x += (home + dsin(b.ph * 0.6) * 60 - b.x) * Math.min(1, dt * 1.5); b.face = h.x >= b.x ? 1 : -1;
      b.cd -= dt; if (b.cd <= 0 && S.bossIn <= 0) { var list = ['stare', 'decree', 'slam', 'slam']; if (b.rage) list.push('stare2', 'decree2'); b.atk = list[(R() * list.length) | 0]; b.state = 'tele'; b.t = 0; b.hiT = R() < 0.5 ? 'high' : 'low'; b.tx = h.x; if (R() < 0.35) bossSay(b, SC.taunt[(R() * SC.taunt.length) | 0]); } return; }
    if (b.state === 'tele') { if (b.atk === 'slam') b.x += (b.tx - b.x) * Math.min(1, dt * 2.5);
      if (b.t >= (b.atk === 'slam' ? 0.9 : 0.8)) { b.state = 'atk'; b.t = 0; b.hitDone = false;
        if (b.atk === 'decree' || b.atk === 'decree2') { var xs = b.atk === 'decree2' ? [h.x - 140, h.x, h.x + 140] : [h.x - 90, h.x + 90]; xs.forEach(function (x2) { S.shots.push({ kind: 'tablet', x: x2, y: 560, vx: 0, vy: 0, h: 'high', r: 22, warn: 0.7 }); }); bossSay(b, 'By my decree!'); } }
      return; }
    if (b.state === 'atk') {
      if ((b.atk === 'stare' || b.atk === 'stare2') && !b.hitDone && b.t > 0.05) { b.hitDone = true; var band2 = b.hiT;   // the stare: a beam across the floor, high or low
        S.heroes.forEach(function (q) { if (q.down) return; S.hero = q; if (bandHit(heroBand(q), band2)) hurtHero(10, b.x, 'The Bronze Emperor\'s stare hit ' + heroName(q) + '. ' + (band2 === 'high' ? 'Crouch under it.' : 'Aú over it.')); }); S.hero = h; sfx('hit'); }
      if (b.atk === 'stare2' && b.t > 0.5 && !b.hit2) { b.hit2 = true; b.hiT = b.hiT === 'high' ? 'low' : 'high'; var band3 = b.hiT; S.heroes.forEach(function (q) { if (q.down) return; S.hero = q; if (bandHit(heroBand(q), band3)) hurtHero(10, b.x, 'A second stare!'); }); S.hero = h; }
      if (b.atk === 'slam') { b.y = Math.max(0, b.y - dt * 900); if (b.y <= 0 && !b.hitDone) { b.hitDone = true; if (!reduce) S.shake = 0.45; sfx('hit'); [-1, 1].forEach(function (sd) { S.shots.push({ kind: 'wave', x: b.x + sd * 70, y: 10, vx: sd * 380, h: 'low', r: 18, t: 0 }); });
          S.heroes.forEach(function (q) { if (!q.down && Math.abs(q.x - b.x) < 75 && !(q.air && q.y > 90)) { S.hero = q; hurtHero(14, b.x, 'The Bronze Emperor slammed down on ' + heroName(q) + '.'); } }); S.hero = h;
          b.low = 1.8; pop(b.x, 200, 'He bows! Kick him!', '#9fe870'); } }
      var dur = b.atk === 'slam' ? 0.5 : b.atk === 'stare2' ? 0.9 : 0.55;
      if (b.t > dur) { b.state = b.atk === 'slam' ? 'bow' : 'float'; b.hit2 = false; b.t = 0; b.cd = (1.3 + R() * 0.6) * gap; } return; }
    if (b.state === 'bow') { b.y = 0; b.low -= dt; if (b.low <= 0) { b.state = 'float'; b.cd = (1.0 + R() * 0.5) * gap; } }
  }
  function drawEmperor(o) {   // a colossal bronze emperor's head, our own drawing: stiff curled fringe, heavy brow, staring eyes
    var free = o.freed, x = o.x - S.cam, base = FLOOR - (o.y || 0), sc = 1.15, t = S ? S.t : 0;
    g.save(); g.translate(x, base); g.scale(sc, sc);
    var gr = g.createLinearGradient(-70, -230, 70, 0); gr.addColorStop(0, free ? '#7a8a5a' : '#8a7350'); gr.addColorStop(1, free ? '#4a5a34' : '#4a3a26'); g.fillStyle = o.flash > 0 ? '#e8d8b0' : gr;
    g.beginPath(); g.moveTo(-30, 0); g.lineTo(-36, -60); g.quadraticCurveTo(-72, -100, -66, -170); g.quadraticCurveTo(-60, -232, 0, -236); g.quadraticCurveTo(60, -232, 66, -170); g.quadraticCurveTo(72, -100, 36, -60); g.lineTo(30, 0); g.closePath(); g.fill();   // the head and the broken neck
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-30, -8, 60, 8);
    g.fillStyle = free ? '#5a6a3e' : '#5e4c32'; for (var r = 0; r < 11; r++) { g.beginPath(); g.arc(-56 + r * 11.2, -186 + Math.abs(r - 5) * 1.6, 8, 0, 7); g.fill(); }   // the stiff curled fringe
    for (var r2 = 0; r2 < 8; r2++) { g.beginPath(); g.arc(-40 + r2 * 11.4, -214, 9, 0, 7); g.fill(); }
    for (var sd = -1; sd <= 1; sd += 2) for (var c = 0; c < 6; c++) { g.beginPath(); g.arc(sd * (62 - c * 0.5), -170 + c * 13, 6, 0, 7); g.fill(); }   // curls down the sides
    g.strokeStyle = 'rgba(30,20,10,.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-44, -158); g.quadraticCurveTo(-24, -168, -6, -156); g.moveTo(6, -156); g.quadraticCurveTo(24, -168, 44, -158); g.stroke();   // the heavy brow
    var angry = !free && (o.rage || o.state === 'tele'), stare = o.state === 'atk' && (o.atk === 'stare' || o.atk === 'stare2');
    [-24, 24].forEach(function (ex) {
      if (free) { g.strokeStyle = 'rgba(30,20,10,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(ex, -140, 10, 0.2, Math.PI - 0.2); g.stroke(); return; }   // eyes closed, at peace
      g.fillStyle = '#c8b890'; g.beginPath(); g.ellipse(ex, -140, 15, 10, 0, 0, 7); g.fill();
      g.save(); if (angry || stare) { g.shadowColor = '#ff3a2a'; g.shadowBlur = stare ? 24 : 12; } g.fillStyle = angry || stare ? '#ff3a2a' : '#4a3a26'; g.beginPath(); g.arc(ex + (o.face || -1) * 2, -140, 6, 0, 7); g.fill(); g.restore(); });
    g.strokeStyle = 'rgba(30,20,10,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -136); g.lineTo(-6, -104); g.lineTo(6, -100); g.stroke();   // the nose
    g.beginPath(); if (free) { g.arc(0, -84, 12, 0.2, Math.PI - 0.2); } else { g.moveTo(-13, -80); g.lineTo(13, -80); } g.stroke();   // the mouth: a flat line, a smile once free
    if (free) { [[-40, -200], [-10, -222], [26, -210], [48, -186]].forEach(function (f, i) { g.fillStyle = ['#ff8fb1', '#ffd34d', '#ffffff', '#ff8fb1'][i]; for (var pt = 0; pt < 5; pt++) { var a = pt / 5 * 6.28; g.beginPath(); g.arc(f[0] + Math.cos(a) * 5, f[1] + Math.sin(a) * 5, 3.4, 0, 7); g.fill(); } g.fillStyle = '#d4af37'; g.beginPath(); g.arc(f[0], f[1], 2.6, 0, 7); g.fill(); }); }   // flowers grow on him
    g.restore();
    if (stare && !free) { var hy = o.hiT === 'high' ? FLOOR - 104 : FLOOR - 22; g.save(); g.strokeStyle = 'rgba(255,60,40,' + (0.5 + 0.3 * Math.sin(t * 40)) + ')'; g.lineWidth = 10; g.shadowColor = '#ff3a2a'; g.shadowBlur = 16; g.beginPath(); g.moveTo(0, hy); g.lineTo(960, hy); g.stroke(); g.restore(); }   // the stare
    if (o.state === 'tele' && !free) { g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText(o.atk === 'slam' ? '▼ SLAM ▼' : o.atk.indexOf('stare') === 0 ? (o.hiT === 'high' ? 'STARE: high' : 'STARE: low') : 'DECREE', x, base - 280); if (o.atk === 'slam') { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(o.tx - S.cam, FLOOR + 6, 70, 10, 0, 0, 7); g.fill(); } }
  }
  function bossSay(b, txt) { S.fx = S.fx.filter(function (f) { return !(f.k === 'say' && f.id === b.id); }); S.fx.push({ k: 'say', id: b.id, txt: txt, t: 2.2 }); }
  function gapOf(b) { return (b.rage ? 0.7 : 1) / S.diff.foe; }
  function updateBoss(dt) {
    if (S.bossIn > 0) S.bossIn -= dt;
    S.boss.forEach(function (b) {
      var h = b.state === 'walk' || !b.tgt ? (b.tgt = nearHero(b.x)) : b.tgt; S.hero = h;   // v5.8 a boss picks the nearer player for each attack
      b.t += dt; b.flash = Math.max(0, b.flash - dt); b.ph += dt * 5;
      if (b.freed) { b.freed = Math.max(0.01, b.freed - dt * 0.4); return; }
      if (b.type === 'emperor') { if (!b.rage && b.hp <= b.max / 2) { b.rage = true; b.flash = 0.4; bossSay(b, SCHEME.emperor.mad); if (!reduce) S.shake = 0.4; sfx('boss'); pop(b.x, 260, 'Babylon rage!', '#ff5a3a'); } updEmperor(b, dt, h); return; }
      var SCb = SCHEME[b.type];
      if (SCb && !b.rage && (b.hp <= b.max / 2 || (b.type === 'twins' && S.boss.some(function (q) { return q !== b && q.freed; })))) {   // v5.9 phase two: angrier, faster, nastier
        b.rage = true; b.sp *= 1.25; b.flash = 0.4; bossSay(b, SCb.mad); if (!reduce) S.shake = 0.3; sfx('boss'); pop(b.x, 220, 'Babylon rage!', '#ff5a3a'); say(BOSS[b.type].name + ' gets angry: ' + SCb.mad); }
      if (b.shield && !S.foes.some(function (o) { return o.baronGuard && !o.freed; })) { b.shield = false; pop(b.x, 200, 'Shield down!', '#9fe870'); bossSay(b, b.type === 'general' ? 'My legion... free?' : 'My guards! My gold!'); }
      if (b.stun > 0) { b.stun -= dt; return; }
      var dx = h.x - b.x, ad = Math.abs(dx), B = BOSS[b.type];
      if (b.state === 'walk') { b.face = dx >= 0 ? 1 : -1; var pref = b.type === 'baron' ? 125 : 95; if (ad > pref) b.x += b.face * b.sp * dt; else if (ad < 70) b.x -= b.face * b.sp * 0.5 * dt;
        b.cd -= dt; if (b.cd <= 0 && S.bossIn <= 0) bossAttack(b); return; }
      if (b.state === 'tele') { if (b.t >= (b.atk === 'charge' ? 0.7 : 0.55)) { b.state = b.atk === 'charge' ? 'charge' : 'atk'; b.t = 0; fireBoss(b); } return; }
      if (b.state === 'charge') { b.x += b.face * 430 * dt; var lim = S.dir > 0 ? [S.len - W + 40, S.len - 40] : [40, W - 40];
        if (!b.hitDone && ad < 40 && !(h.air && h.y > 45)) { b.hitDone = true; hurtHero(14, b.x, B.name + (b.type === 'twins' ? ' rushed ' : ' charged into ') + heroName(h) + '.'); }
        if (b.t > 0.85 || b.x < lim[0] || b.x > lim[1]) { b.x = Math.max(lim[0], Math.min(lim[1], b.x)); b.state = 'walk'; b.cd = B.gap * gapOf(b); b.stun = 0.5; } return; }
      if (b.state === 'atk') {
        if (!b.hitDone && b.t > 0.08) { b.hitDone = true; var band = heroBand(h), reach = b.atk === 'baton' ? 120 : 175;
          if ((b.atk === 'swingHigh' || b.atk === 'keyring' || b.atk === 'baton' || b.atk === 'whirl') && ad < reach && dx * b.face > -20 && bandHit(band, 'high') && (b.atk !== 'baton' || bandHit(band, 'mid'))) hurtHero(b.atk === 'baton' ? 10 : 12, b.x, B.name + ' swung high. Crouch under it.');
          if (b.atk === 'sweepLow' && ad < 175 && dx * b.face > -20 && bandHit(band, 'low')) hurtHero(12, b.x, B.name + ' swept low. Cartwheel over it.'); }
        if (b.atk === 'whirl' && !b.hit2 && b.t > 0.3) { b.hit2 = true; var bd2 = heroBand(h); if (ad < 175 && bandHit(bd2, 'low')) hurtHero(10, b.x, B.name + ' whirled the chain low. Aú over it.'); }   // v5.9 the whirl: high, then low
        if (b.t > (b.atk === 'whirl' ? 0.6 : 0.45)) { b.state = 'walk'; b.hit2 = false; b.cd = (B.gap + R() * 0.6) * gapOf(b); } }
    });
    S.hero = S.heroes[0];
    if (S.st.boss === 'jailer' && !S.senator && S.boss.length && S.boss.every(function (b) { return b.freed; })) spawnSenator();   // v5.9 the man the Jailer works for
    if (S.st.boss === 'fencer' && !S.general && S.boss.length && S.boss.every(function (b) { return b.freed; })) spawnGeneral();   // v5.9 the statue steps down
    if (S.st.boss === 'baron' && !S.emperor && S.boss.length && S.boss.every(function (b) { return b.freed; })) spawnEmperor();   // v5.9 the head rises behind the Baron
    if (S.boss.length && S.boss.every(function (b) { return b.freed; }) && !S.cleared) { S.cleared = true; S.phase = 'clear'; S.t = 0; stageClear(); }
  }
  function fireBoss(b) {
    var h = S.hero, k = b.atk, sp = 330 * (S.diff.foe > 1 ? 1.12 : 1);
    if (k === 'stomp') { [-1, 1].forEach(function (s) { S.shots.push({ kind: 'wave', x: b.x + s * 30, y: 10, vx: s * 360, h: 'low', r: 18, t: 0 }); }); if (!reduce) S.shake = 0.3; sfx('hit'); }
    if (b.tgt) h = b.tgt;
    if (k === 'weight' || k === 'posts') S.shots.push({ kind: k === 'posts' ? 'post' : 'weight', x0: b.x, x1: h.x, x: b.x, y: 80, t: 0, dur: 1.0, h: 'high', r: 18 });
    if (k === 'fence') { S.shots.push({ kind: 'fence', x: b.x + b.face * 34, y: 20, vx: b.face * sp * 0.95, h: 'low', r: 22 }); sfx('brk'); }
    if (k === 'keys') S.shots.push({ kind: 'key', x: b.x + b.face * 30, y: 108, vx: b.face * 380, h: 'high', r: 15, t: 0, back: 1.0 });
    if (k === 'coinsHigh' || k === 'coinsLow') S.shots.push({ kind: 'coin', x: b.x + b.face * 30, y: k === 'coinsHigh' ? 108 : 22, vx: b.face * sp, h: k === 'coinsHigh' ? 'high' : 'low', r: 15 });
    if (k === 'summon') { b.summoned = true; spawnFoe('guard', 1); spawnFoe('guard', -1); say('The Baron called his guards.'); }
    // v5.9 the signature tricks
    if (k === 'hook') { S.shots.push({ kind: 'hook', x: b.x + b.face * 30, y: 104, vx: b.face * 430, h: 'high', r: 14, from: b.id, x0: b.x + b.face * 30 }); bossSay(b, 'Come here!'); }
    if (k === 'vent' || k === 'vent2') { var xs = k === 'vent2' ? [h.x, h.x - 130, h.x + 130] : [h.x]; xs.forEach(function (vx2) { S.shots.push({ kind: 'vent', x: vx2, y: 0, vx: 0, h: 'all', r: 30, warn: 0.85, t: 0 }); }); if (!reduce) S.shake = 0.15; }
    if (k === 'cage' || k === 'cage2') { var cx = k === 'cage2' ? [h.x, h.x + (R() < 0.5 ? -110 : 110)] : [h.x]; cx.forEach(function (x2) { S.shots.push({ kind: 'cage', x: x2, y: 300, vy: 0, vx: 0, h: 'high', r: 30, warn: 0.75 }); }); bossSay(b, 'Lock him up!'); }
    if (k === 'redtape') { S.shots.push({ kind: 'tape', x: b.x + b.face * 30, y: 104, vx: b.face * 360, h: 'high', r: 16, x0: b.x }); bossSay(b, 'Paperwork!'); }
    if (k === 'promise' || k === 'promise2') { (k === 'promise2' ? [104, 60, 22] : [104, 22]).forEach(function (yy, i) { S.shots.push({ kind: 'balloon', x: b.x + b.face * 40, y: yy, vx: b.face * (150 + i * 30), h: yy > 88 ? 'high' : yy > 42 ? 'mid' : 'low', r: 18, breakable: true, word: ['Promise!', 'Trust me!', 'Free stuff!'][i % 3] }); }); bossSay(b, 'I promise!'); }
    if (k === 'flipflop') { var tx2 = h.x - h.face * 90; for (var cf = 0; cf < 10; cf++) S.fx.push({ k: 'link', x: b.x, y: 60 + R() * 80, vx: rnd(-200, 200), vy: rnd(200, 420), t: 0.8, r: R() * 6 }); b.x = Math.max(40, Math.min(S.len - 40, tx2)); b.face = h.x >= b.x ? 1 : -1; b.atk = 'swingHigh'; b.state = 'tele'; b.t = 0.3; b.hitDone = false; bossSay(b, 'Flip-flop!'); pop(b.x, 200, 'Behind you!', '#ffd24a'); return; }
    if (k === 'command') { [0, 1].forEach(function (i) { var o = spawnFoe('guard', -b.face); o.x = b.x - b.face * (60 + i * 50); o.marble = true; }); bossSay(b, 'Soldiers, advance!'); say('The Marble General points: his soldiers march.'); }
    if (k === 'legion') { b.shield = true; [0, 1, 2].forEach(function (i) { var o = spawnFoe('guard', i % 2 ? 1 : -1); o.baronGuard = true; o.marble = true; }); say('The Marble General calls his legion. His cloak shields him until they are free.'); }
    if (k === 'laurelHigh' || k === 'laurelLow') S.shots.push({ kind: 'laurel', x: b.x + b.face * 30, y: k === 'laurelHigh' ? 108 : 22, vx: b.face * sp * 1.05, h: k === 'laurelHigh' ? 'high' : 'low', r: 15, spin: 0 });
    if (k === 'bribe') { S.shots.push({ kind: 'bag', x: b.x + b.face * 30, y: 104, vx: b.face * sp * 0.9, h: 'high', r: 15, spin: 0 }); }
    if (k === 'shield') { b.shield = true; b.shielded = true; [1, -1].forEach(function (sd) { var o = spawnFoe('guard', sd); o.baronGuard = true; }); say('The Baron hides behind his guards. Free them to break his shield.'); }
    if (k === 'wall' || k === 'wall2') { (k === 'wall2' ? [1, 0.55] : [1]).forEach(function (m2) { S.shots.push({ kind: 'wall', x: b.x + b.face * 40, y: 0, vx: b.face * 520 * m2, h: 'mid', r: 22, breakable: true, t: 0, life: 5.5 }); }); bossSay(b, 'Private property!'); }
  }

  function stageClear() {
    var bonus = Math.round(S.time) * 10 + Math.round(S.heroes.reduce(function (a, q) { return a + q.hp; }, 0) / S.heroes.length) * 5; S.score += bonus; sfx('clear');
    S.clearBonus = bonus; var key = 's' + S.stage + (S.round > 1 ? 'r' + S.round : '');
    var reached = (S.round - 1) * STAGES.length + S.stage; if (reached > (P.best | 0)) P.best = reached;
    if (S.stage < STAGES.length && S.stage + 1 > (P.stage | 0)) P.stage = Math.min(STAGES.length, S.stage + 1);
    if (S.score > (P.hi | 0)) P.hi = S.score;
    if (!P.paid[key] && S.round === 1) { P.paid[key] = 1; if (opts.onReward) try { opts.onReward(10, 'Ras Randy\'s Capoeira: ' + S.st.name + ' cleared'); } catch (e) { } }
    say(S.st.name + ' cleared. Bonus ' + bonus + '.'); changed(); cine('clear', { line: NARR.clear[(S.stage - 1) % NARR.clear.length] });   // v5.5
  }
  function nextStage() {
    if (S.net) { netEnd('won'); return; }   // v6.0 online: one stage for now
    if (S.stage >= STAGES.length) { S.phase = 'zion'; S.t = 0; P.wins = (P.wins | 0) + 1; P.won = P.won || {}; P.won[P.diff] = 1; if (S.two) P.won.duo = 1; if (S.score > (P.hi | 0)) P.hi = S.score;
      var key = 'win' + S.round; if (!P.paid[key]) { P.paid[key] = 1; if (opts.onReward) try { opts.onReward(S.round === 1 ? 40 : 20, 'Ras Randy\'s Capoeira: Babylon fall! Round ' + S.round + ' won'); } catch (e) { } }
      say('Babylon fall! Everyone is free. Zion: the roda plays.'); changed(); narrate(NARR.win); return; }
    loadStage(S.stage + 1);
  }
  function gameOver() { if (S.net) { S.phase = 'over'; if (S.score > (P.hi | 0)) P.hi = S.score; changed(); netEnd('over'); return; } S.phase = 'over'; if (S.score > (P.hi | 0)) P.hi = S.score; changed(); showPanel('over'); }

  function update(dt) {
    if (!S || S.paused) return;
    if (S.mode === 'roda') { rodaUpdate(dt); return; }   // v5.4
    var inps = NETIN ? NETIN.map(applyEdges) : S.heroes.map(function (q, i) { return readInput(i); }); edge = {}; held = {}; if (S.net) S.simT += dt;   // v5.8 one input per player; scenes skip on anyone's button
    edges.slice(0, S.heroes.length).forEach(function (E) { Object.keys(E).forEach(function (a) { if (E[a]) edge[a] = true; }); }); musicTick(); S.t += dt; S.shake = Math.max(0, S.shake - dt); if (S.cap) S.cap.t -= dt;
    S.fx.forEach(function (f) { f.t -= dt; if (f.k === 'link') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy -= 900 * dt; if (f.y < 0) { f.y = 0; f.vy *= -0.3; f.vx *= 0.6; } f.r += dt * 8; } if (f.k === 'txt') f.y += 40 * dt; if (f.k === 'helmet') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy -= 900 * dt; f.r += dt * 10; } });
    S.fx = S.fx.filter(function (f) { return f.t > 0; });
    if (cineUpdate(dt)) { if (S.cine && S.cine.k === 'axe') S.cam += (camFor((S.cine.h || S.hero).x) - S.cam) * Math.min(1, dt * 5); return; }   // v5.5: a scene holds the game
    if (S.phase === 'intro') { if (S.t > 1.8) { S.phase = 'play'; S.t = 0; } S.cam += (camFor(heroMid()) - S.cam) * Math.min(1, dt * 6); return; }
    if (S.phase === 'clear') { S.boss.forEach(function (b) { b.ph += dt * 5; }); if (S.t > 3.2) nextStage(); return; }
    if (S.phase === 'zion') { S.people.forEach(function (q) { q.ph += dt; }); if (S.t > 2.5 && !panel) showPanel('win'); return; }
    if (S.phase !== 'play') return;
    S.time -= dt; if (S.time <= 0 && S.heroes.some(function (q) { return !q.down; })) { S.time = 0; S.heroes.forEach(function (q) { if (!q.down) { S.hero = q; q.hp = 0; heroDown(); q.down = Math.max(q.down, 2.2); } }); S.lives = Math.max(0, S.lives); say('Time ran out.'); }
    for (var hi = 0; hi < S.heroes.length; hi++) { S.hero = S.heroes[hi]; edge = edges[hi]; held = helds[hi]; updateHero(dt, inps[hi]); if (S.phase !== 'play' || S.cine) break; }
    S.hero = S.heroes[0]; edge = {}; held = helds[0];
    if (S.phase !== 'play' || S.cine) return;
    var h = S.heroes.reduce(function (a, q) { return q.down ? a : !a || (q.x - a.x) * S.dir > 0 ? q : a; }, null) || S.heroes[0];   // the leading player opens the arena
    // the arena: the last screen of the stage
    if (!S.arena && (S.dir > 0 ? h.x > S.len - W + 260 : h.x < W - 260)) { S.arena = true; S.foes.forEach(function (o) { if (!o.freed && Math.abs(o.x - h.x) > W * 0.7) o.gone = true; }); S.foes = S.foes.filter(function (o) { return !o.gone; }); setTimeout(function () { }, 0); S.bossWait = 0.9; }
    if (S.arena && !S.boss.length) { S.bossWait -= dt; if (S.bossWait <= 0) spawnBoss(); }
    if (!S.arena) {   // foes and hazards keep coming
      S.spawnT -= dt; var live = S.foes.filter(function (o) { return !o.freed; }).length;
      if (S.spawnT <= 0 && live < S.diff.cap) { var k = pickKind(S.st.mix); if (k === 'wheel' || k === 'shackle') spawnHazard(k); else { var behind = R() < 0.28 && (S.dir > 0 ? h.x > 500 : h.x < S.len - 500); spawnFoe(k, behind ? -S.dir : S.dir); }
        S.spawnT = S.st.rate * rnd(0.7, 1.25) / S.diff.foe / (S.round > 1 ? 1.15 : 1); }
    }
    updateFoes(dt); updateShots(dt); updateBoss(dt);
    var tc = camFor(heroMid()); S.cam += (tc - S.cam) * Math.min(1, dt * 7);
    if (S.st.boss === 'jailer') S.cells.forEach(function (c, i) { if (S.boss.length) { var b = S.boss[0], gone = 1 - Math.max(0, b.hp) / b.max; if (gone * S.cells.length > i + 0.2) c.open = Math.min(1, c.open + dt * 1.5); } });
  }

  /* ---------- v6.0 online with a crew mate (lockstep over the crew room) ---------- */
  // Both games run the whole match and only button presses travel: two letters a step, sent in small bundles (about 15 a second each,
  // and right away when a button changes). Each game uses its own presses NETC.delay steps late (about 0.13 s), so the crew mate's
  // presses for a step have usually arrived by the time it's played; when they haven't, the game waits ("Waiting for ..."). Every
  // bundle repeats what the other game hasn't confirmed yet, so a lost message is simply covered by the next one. Every 2 seconds both
  // games compare a checksum of the match; if they ever differ, Ras Randy's game (the host) sends the stage's start and both games play
  // the stage again from there, together. Ras Randy is whoever asked, Eugene is whoever said yes. The first version plays one stage.
  var NETC = { delay: 8, every: 4, gap: 2, hist: 120, sumEvery: 120, lost: 15000, step: 1 / 60, stage: 1 };
  var NETIN = null, NS = null, NBITS = ['l', 'r', 'd', 'u', 'k', 's', 'x'], N0 = '00';
  function encK(st) { var c = 0; NBITS.forEach(function (a, i) { if (st[a]) c |= 1 << i; }); return ('0' + c.toString(36)).slice(-2); }
  function decK(code) { var c = parseInt(code, 36) || 0, st = {}; NBITS.forEach(function (a, i) { st[a] = c & (1 << i) ? 1 : 0; }); return st; }
  function fnv(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  function netSum() {   // what both games must agree on (the look of things, like the screen shake, is left out)
    return fnv(JSON.stringify([S.rs, S.stage, S.round, S.phase, S.score, S.lives, S.axe, S.time, S.cam, S.cine ? S.cine.k + S.cine.t : 0,
      S.heroes.map(function (h) { return [h.x, h.y, h.hp, h.down, h.act ? h.act.mv + h.act.t : 0]; }),
      S.foes.map(function (o) { return [o.id, o.kind, o.x, o.y, o.hp, o.state]; }), S.boss.map(function (b) { return [b.id, b.x, b.y, b.hp, b.state]; }),
      S.shots.map(function (q) { return [q.kind, q.x, q.y]; })]));
  }
  function NetS(cfg) {
    this.side = cfg.side === 1 ? 1 : 0; this.send = typeof cfg.send === 'function' ? cfg.send : function () {}; this.nicks = (cfg.nicks || []).slice(0, 2);
    this.f = 0; this.loc = {}; this.rem = {}; this.mine = {}; this.theirs = {};
    for (var i = 0; i < NETC.delay; i++) { this.loc[i] = N0; this.rem[i] = N0; }
    this.remLast = NETC.delay - 1; this.ack = NETC.delay - 1; this.acc = 0; this.waitT = 0; this.lastMsg = Date.now(); this.lastSent = -99; this.lastCode = N0;
    this.stalls = 0; this.desyncs = 0; this.fixes = 0; this.sent = 0; this.fixAt = -1; this.fixHdr = null; this.over = ''; this.done = '';
  }
  NetS.prototype.mate = function () { return this.nicks[1 - this.side] || (this.side ? 'Ras Randy' : 'Eugene'); };
  NetS.prototype.out = function (m) { this.sent++; try { this.send(m); } catch (e) { } };
  NetS.prototype.flush = function () {
    var top = this.f - 1 + NETC.delay, from = Math.max(this.ack + 1, top - NETC.hist), s = ''; for (var i = from; i <= top; i++) s += this.loc[i] || N0;
    this.lastSent = this.f; this.out({ k: 'in', f: from, s: s, a: this.remLast });
  };
  NetS.prototype.onMsg = function (m) {
    if (!m || typeof m !== 'object') return; this.lastMsg = Date.now();
    if (m.k === 'in') {
      if (typeof m.a === 'number' && m.a > this.ack) this.ack = m.a;
      var str = String(m.s || ''), f0 = m.f | 0; if (str.length > 2 * (NETC.hist + 4) || f0 < 0) return;
      for (var i = 0; i * 2 < str.length; i++) { var c = str.substr(i * 2, 2); if (!/^[0-9a-z]{2}$/.test(c)) break; if (this.rem[f0 + i] == null) this.rem[f0 + i] = c; }
      while (this.rem[this.remLast + 1] != null) this.remLast++;
    } else if (m.k === 'sum' && typeof m.f === 'number') this.theirs[m.f] = String(m.c || '');
    else if (m.k === 'fix' && this.side === 1 && typeof m.at === 'number' && m.h && typeof m.h === 'object') { if (m.at > this.f) { this.fixAt = m.at; this.fixHdr = m.h; } }
    else if (m.k === 'bye') this.over = 'left';
  };
  NetS.prototype.compare = function () {
    for (var k in this.theirs) { var F = +k;
      if (this.mine[F] == null) { if (F < this.f - 3 * NETC.sumEvery) delete this.theirs[k]; continue; }
      if (this.mine[F] !== this.theirs[F]) { this.desyncs++; if (this.side === 0 && this.fixAt < this.f) this.startFix(); }
      delete this.theirs[k]; }
    for (var j in this.mine) if (+j < this.f - 4 * NETC.sumEvery) delete this.mine[j];
  };
  NetS.prototype.startFix = function () {   // the host: both games play this stage again from its start, 45 steps from now
    var h = { stage: S.stage, round: S.round, score: S.score, lives: Math.max(1, S.lives), axe: S.axe, rs: S.rs }; this.fixAt = this.f + 45; this.fixHdr = h; this.out({ k: 'fix', at: this.fixAt, h: h });
  };
  NetS.prototype.trim = function () {
    var old = Math.min(this.f, this.remLast) - 600; if (old <= 0 || old % 60) return;
    [this.loc, this.rem].forEach(function (o) { for (var k in o) if (+k < old) delete o[k]; });
  };
  function netApplyFix(h) {
    S.rs = h.rs | 0; S.round = Math.max(1, h.round | 0); S.score = h.score | 0; S.lives = Math.max(1, h.lives | 0); S.axe = Math.max(0, Math.min(100, +h.axe || 0));
    var n = Math.max(1, Math.min(STAGES.length, h.stage | 0)); S.seen = S.seen || {}; S.seen[n + 'r' + S.round] = 1;
    loadStage(n); [0, 1].forEach(function (i) { edges[i] = {}; helds[i] = {}; }); NS.fixes++; pop(heroMid(), 200, 'Back in step!', '#9fe870'); say('The two games got out of step, so the stage starts again for both of you.');
  }
  function netStart(cfg) {
    NS = new NetS(cfg); [0, 1].forEach(function (i) { edges[i] = {}; helds[i] = {}; }); keys = {}; tdown = {}; tdown2 = {};
    startRun({ diff: cfg.diff in DIFF ? cfg.diff : 'normal', stage: NETC.stage, players: 2 });
    S.net = NS; S.rs = cfg.seed | 0; S.simT = 0; S.mus = { t0: 0, next: 0, step: 0 }; showPanel(null); NS.flush();
  }
  function netTick(dt) {
    var n = NS; if (!n || !S || n.done) return;
    if (n.over) { netEnd(n.over); return; }
    if (Date.now() - n.lastMsg > NETC.lost) { netEnd('lost'); return; }
    n.acc = Math.min(n.acc + dt, 0.25); if (n.remLast - n.f > NETC.delay + 3) n.acc += NETC.step * 0.2;   // a little behind the crew mate: catch up
    var steps = 0, waited = false;
    while (n.acc >= NETC.step && steps < 4 && !n.done) {
      if (n.rem[n.f] == null) { waited = true; n.stalls++; break; }
      if (n.f === n.fixAt && n.fixHdr) { netApplyFix(n.fixHdr); n.fixHdr = null; }
      if (n.f % NETC.sumEvery === 0 && n.f > 0) { var c = netSum(); n.mine[n.f] = c; n.out({ k: 'sum', f: n.f, c: c }); }
      var code = encK(readInput(0)); n.loc[n.f + NETC.delay] = code;
      var a = decK(n.loc[n.f]), b = decK(n.rem[n.f]); NETIN = n.side === 0 ? [a, b] : [b, a];
      try { update(NETC.step); } finally { NETIN = null; }
      n.f++; n.acc -= NETC.step; steps++;
      if (n.f - n.lastSent >= NETC.every || (code !== n.lastCode && n.f - n.lastSent >= NETC.gap)) n.flush(); n.lastCode = code;
      n.compare(); n.trim(); if (!S) return;
    }
    n.idle = steps ? 0 : (n.idle || 0) + dt; if (n.idle > 0.12) { n.idle = 0; n.flush(); }   // while waiting, keep saying where we are (a lost message is sent again)
    if (waited) { n.waitT += dt; n.acc = Math.min(n.acc, NETC.step * 4); } else n.waitT = 0;
  }
  function netEnd(why) {
    var n = NS; if (!n || n.done) return; n.done = why; if (why === 'won' || why === 'over') n.flush();
    if (opts.net && typeof opts.net.onEnd === 'function') try { opts.net.onEnd(why, S ? { score: S.score, freed: S.freed } : null); } catch (e) { }
    showPanel('netend');
  }
  function netOverlay() {   // who you are, and the wait for the crew mate
    if (!NS || !S) return; var me = NS.side ? 'Eugene' : 'Ras Randy';
    g.font = 'bold 15px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(10,14,26,.6)'; g.fillRect(W / 2 - 170, H - 30, 340, 24);
    g.fillStyle = '#fff'; g.fillText('Online with ' + NS.mate() + ' · you are ' + me, W / 2, H - 13);
    if (NS.waitT > 0.4 && !NS.done) { g.fillStyle = 'rgba(10,14,26,.75)'; g.fillRect(W / 2 - 190, H / 2 - 34, 380, 60); g.fillStyle = '#ffd34d'; g.font = 'bold 22px system-ui, sans-serif'; g.fillText('Waiting for ' + NS.mate() + '…', W / 2, H / 2 + 4); }
    g.textAlign = 'left';
  }

  /* ---------- drawing ---------- */
  var bgCache = null;
  function lerpC(a, b, p) { var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), r = (A >> 16) + ((B >> 16) - (A >> 16)) * p, gg = ((A >> 8) & 255) + (((B >> 8) & 255) - ((A >> 8) & 255)) * p, bb = (A & 255) + ((B & 255) - (A & 255)) * p; return 'rgb(' + (r | 0) + ',' + (gg | 0) + ',' + (bb | 0) + ')'; }
  function grey(c) { var A = parseInt(c.slice(1), 16), v = ((A >> 16) * 0.3 + ((A >> 8) & 255) * 0.5 + (A & 255) * 0.2) | 0; v = (v * 0.55 + 70) | 0; return 'rgb(' + v + ',' + (v + 4) + ',' + (v + 14) + ')'; }
  /* the new land (v4.5): pāhoehoe lobes with a glassy blue-grey sheen, cracks with young ferns, crack-garden beds, the sunset */
  function hash(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
  function lavaLobe(c, x, y, w, h, sd) {
    var gr = c.createLinearGradient(x - w / 2, y - h, x + w / 3, y); gr.addColorStop(0, '#6e7686'); gr.addColorStop(0.35, '#3a3e48'); gr.addColorStop(1, '#22242a');
    c.fillStyle = gr; c.beginPath(); c.ellipse(x, y, w / 2, h, 0, Math.PI, 0); c.fill();
    c.strokeStyle = 'rgba(150,160,180,.28)'; c.lineWidth = 2; for (var i = 0; i < 3; i++) { c.beginPath(); c.ellipse(x - w * 0.08 + i * w * 0.07, y - h * 0.15, w * (0.38 - i * 0.07), h * (0.75 - i * 0.16), 0, Math.PI * 1.08, Math.PI * 1.75); c.stroke(); }   // ropy folds
    c.strokeStyle = 'rgba(255,240,210,.35)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y, w / 2 - 3, h - 3, 0, Math.PI * 1.15, Math.PI * 1.45); c.stroke();   // the glassy sheen
  }
  function fern(c, x, y, sc, red) {
    c.strokeStyle = red ? '#b4442c' : (sc > 1 ? '#8cc040' : '#a8d84c'); c.lineWidth = 2.2 * sc; c.lineCap = 'round';
    for (var i = 0; i < 6; i++) { var a = -Math.PI / 2 + (i - 2.5) * 0.32, L = (14 + (i % 3) * 4) * sc; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * L * 0.4, y + Math.sin(a) * L * 0.8, x + Math.cos(a) * L, y + Math.sin(a) * L * 0.75); c.stroke(); }
  }
  function cropBed(c, x, y) {
    c.fillStyle = '#3a2414'; c.beginPath(); c.ellipse(x, y, 30, 7, 0, 0, 7); c.fill(); c.fillStyle = '#6b4a2a'; c.beginPath(); c.ellipse(x - 4, y - 2, 24, 4, 0, 0, 7); c.fill();
    for (var i = 0; i < 6; i++) { var lx = x - 22 + i * 9, ly = y - 6 - (i % 2) * 4; c.fillStyle = i % 2 ? '#3e8a34' : '#5aa83e'; c.beginPath(); c.ellipse(lx, ly, 6, 4, -0.4 + i * 0.2, 0, 7); c.fill(); }
  }
  function sunsetSky(c, w, hz, sunX) {
    var gr = c.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, '#3e3462'); gr.addColorStop(0.6, '#c87a6a'); gr.addColorStop(1, '#f6c27a'); c.fillStyle = gr; c.fillRect(0, 0, w, hz + 2);
    var rg = c.createRadialGradient(sunX, hz - 8, 4, sunX, hz - 8, 240); rg.addColorStop(0, 'rgba(255,246,210,1)'); rg.addColorStop(0.12, 'rgba(255,220,140,.85)'); rg.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = rg; c.fillRect(sunX - 240, hz - 250, 480, 260);
    var r = 11, R = function () { r = (r * 16807) % 2147483647; return r / 2147483647; };
    for (var i = 0; i < Math.ceil(w / 90); i++) { var cx = R() * w, cy = 30 + R() * (hz * 0.55); c.fillStyle = 'rgba(255,214,160,.55)'; c.beginPath(); c.ellipse(cx, cy, 50 + R() * 70, 8 + R() * 8, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(110,90,130,.3)'; c.beginPath(); c.ellipse(cx + 10, cy + 8, 40 + R() * 50, 5, 0, 0, 7); c.fill(); }
    var rbx = w * 0.18, cols = ['#e04030', '#f09030', '#f0e050', '#50b050', '#4080d0', '#7050b0']; c.lineWidth = 5;   // a rainbow under the clouds
    cols.forEach(function (cl, j) { c.strokeStyle = cl; c.globalAlpha = 0.28; c.beginPath(); c.arc(rbx, hz + 40, 230 - j * 5, Math.PI * 1.18, Math.PI * 1.42); c.stroke(); }); c.globalAlpha = 1;
    c.fillStyle = '#6c6a82'; c.beginPath(); c.moveTo(w * 0.55, hz); c.lineTo(w, hz - 70); c.lineTo(w, hz); c.fill();   // the long slope of the mountain
    c.fillStyle = '#4e6a2c'; c.beginPath(); c.moveTo(0, hz + 4); for (var tx = 0; tx <= w; tx += 10) c.lineTo(tx, hz - 4 - ((tx * 7919) % 13) * (((tx / 230) | 0) % 3 ? 0.9 : 0.2)); c.lineTo(w, hz + 4); c.fill();   // the green line of trees
    c.fillStyle = '#34363e'; c.fillRect(0, hz + 2, w, FLOOR - hz);
  }

  function farLayer() {   // the far skyline, drawn once per stage into an offscreen canvas
    var st = S.st, wFar = Math.ceil(W + S.len * 0.25 + 40), c = document.createElement('canvas'); c.width = wFar; c.height = FLOOR; var x = c.getContext('2d');
    var gr = x.createLinearGradient(0, 0, 0, FLOOR); gr.addColorStop(0, st.sky[0]); gr.addColorStop(1, st.sky[1]); x.fillStyle = gr; x.fillRect(0, 0, wFar, FLOOR);
    var r = 7, R = function () { r = (r * 16807) % 2147483647; return r / 2147483647; }, i, bx;
    if (st.boss === 'baron' || st.boss === 'jailer') { x.fillStyle = 'rgba(255,255,255,.8)'; for (i = 0; i < 90; i++) x.fillRect(R() * wFar, R() * FLOOR * 0.6, 2, 2); }
    if (st.boss === 'fencer') { sunsetSky(x, wFar, FLOOR - 112, wFar * 0.56); for (var fl = 0; fl < wFar; fl += 70) lavaLobe(x, fl + hash(fl) * 40, FLOOR - 70 - hash(fl + 3) * 20, 90 + hash(fl + 1) * 80, 14 + hash(fl + 2) * 12); return c; }   // v4.5: the new land at sunset
    if (st.boss === 'twins') { x.fillStyle = '#ffd88a'; x.beginPath(); x.arc(wFar * 0.6, 150, 46, 0, 7); x.fill(); x.fillStyle = '#3e5a2e'; x.beginPath(); x.moveTo(0, FLOOR); for (bx = 0; bx <= wFar; bx += 40) x.lineTo(bx, 300 + Math.sin(bx * 0.006) * 40 + Math.sin(bx * 0.017) * 14); x.lineTo(wFar, FLOOR); x.fill();
      x.fillStyle = '#2a2a2a'; x.fillRect(wFar * 0.3, 210, 26, 120); x.fillRect(wFar * 0.3 - 30, 300, 90, 40); return c; }   // hills, and an old mill chimney
    var col = { chainmaster: '#2a2030', overseer: '#1e1414', jailer: '#121a2c', baron: '#1e1428' }[st.boss] || '#222';
    for (bx = -20; bx < wFar; bx += 60 + R() * 90) {
      var bw = 50 + R() * 80, bh = 120 + R() * 200; x.fillStyle = col; x.fillRect(bx, FLOOR - bh - 40, bw, bh + 40);
      if (st.boss === 'chainmaster') { for (var k = 0; k < bw; k += 14) x.fillRect(bx + k, FLOOR - bh - 52, 8, 14); }   // crenellations
      if (st.boss === 'overseer') { x.fillRect(bx + bw * 0.3, FLOOR - bh - 140, 14, 110); x.fillStyle = 'rgba(120,110,110,.35)'; x.beginPath(); x.arc(bx + bw * 0.3 + 7, FLOOR - bh - 160, 22, 0, 7); x.arc(bx + bw * 0.3 + 30, FLOOR - bh - 190, 28, 0, 7); x.fill(); }
      if (st.boss !== 'overseer') { x.fillStyle = 'rgba(255,214,120,.5)'; for (var wy = FLOOR - bh; wy < FLOOR - 60; wy += 34) for (var wx = bx + 8; wx < bx + bw - 12; wx += 22) if (R() < 0.35) x.fillRect(wx, wy, 8, 12); }
    }
    if (st.boss === 'baron') { x.fillStyle = '#0c0812'; x.beginPath(); x.moveTo(wFar * 0.45, FLOOR); x.lineTo(wFar * 0.5 - 40, 60); x.lineTo(wFar * 0.5 + 40, 60); x.lineTo(wFar * 0.55, FLOOR); x.fill(); x.strokeStyle = '#6a5a2a'; x.lineWidth = 3; for (i = 0; i < 8; i++) { x.beginPath(); x.moveTo(wFar * 0.45 + i * 6, FLOOR - i * 48); x.lineTo(wFar * 0.55 - i * 6, FLOOR - i * 48 - 30); x.stroke(); } }
    if (st.boss === 'jailer') { x.fillStyle = 'rgba(255,255,200,.07)'; for (i = 0; i < 4; i++) { var lx = wFar * (0.15 + i * 0.25); x.beginPath(); x.moveTo(lx, 120); x.lineTo(lx - 140, 0); x.lineTo(lx + 40, 0); x.fill(); } }
    return c;
  }
  function drawBG() {
    var st = S.st; if (!bgCache) bgCache = farLayer();
    g.drawImage(bgCache, -Math.round(S.cam * 0.25), 0);
    var c0 = S.cam, x, i;
    // the mid layer: props every few hundred pixels
    for (x = Math.floor((c0 - 200) / 320) * 320; x < c0 + W + 200; x += 320) {
      var sx = x - c0 + 0.5 * 0, k = ((x / 320) | 0) % 4;
      if (st.boss === 'chainmaster') { g.fillStyle = '#3a3442'; g.fillRect(sx + 40, FLOOR - 230, 20, 230); g.fillStyle = '#ffcf6a'; g.fillRect(sx + 34, FLOOR - 250, 32, 22); if (k === 1) { g.fillStyle = '#5a1e22'; g.fillRect(sx + 140, FLOOR - 300, 70, 120); g.strokeStyle = '#999'; g.lineWidth = 3; chain(sx + 175, FLOOR - 285, sx + 175, FLOOR - 200); } }
      if (st.boss === 'overseer') { if (k % 2 === 0) { g.fillStyle = '#2a2220'; g.fillRect(sx + 60, FLOOR - 160, 120, 160); var fl = 0.6 + 0.4 * Math.sin(S.t * 7 + x); g.fillStyle = 'rgba(255,' + (120 + 60 * fl | 0) + ',40,.9)'; g.fillRect(sx + 90, FLOOR - 110, 60, 50); }
        g.strokeStyle = '#777'; g.lineWidth = 3; chain(sx + 230, 0, sx + 230, FLOOR - 160 - 40 * Math.sin(S.t + x)); }
      if (st.boss === 'twins') { for (i = 0; i < 9; i++) { var cx = sx + i * 36; g.strokeStyle = i % 2 ? '#6a8a2a' : '#8aa83a'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, FLOOR - 30); g.quadraticCurveTo(cx + 6 + Math.sin(S.t * 1.5 + i) * 6, FLOOR - 140, cx + 12 + Math.sin(S.t * 1.5 + i) * 10, FLOOR - 230); g.stroke(); }
        g.fillStyle = '#5a3a22'; g.fillRect(sx, FLOOR - 50, 320, 6); g.fillRect(sx + 20, FLOOR - 60, 6, 60); g.fillRect(sx + 180, FLOOR - 60, 6, 60); }
      if (st.boss === 'jailer') { g.fillStyle = '#33384a'; g.fillRect(sx, FLOOR - 260, 320, 30); }
      if (st.boss === 'fencer') { var cell = Math.round(x / 320);
        for (var lb = 0; lb < 3; lb++) { var lx = sx + 40 + lb * 110 + hash(cell * 3 + lb) * 40; lavaLobe(g, lx, FLOOR + 2, 120 + hash(cell * 7 + lb) * 110, 26 + hash(cell * 5 + lb) * 34); fern(g, lx + 70, FLOOR, 0.9 + hash(cell + lb) * 0.7, hash(cell * 11 + lb) < 0.2); }
        if (cell % 3 === 1) cropBed(g, sx + 160, FLOOR - 2); }
      if (st.boss === 'baron') { g.fillStyle = '#4a3e52'; g.fillRect(sx + 50, FLOOR - 300, 30, 300); g.fillStyle = '#b08a2a'; g.fillRect(sx + 44, FLOOR - 310, 42, 12); g.fillRect(sx + 44, FLOOR - 12, 42, 12); g.strokeStyle = '#8a7a4a'; g.lineWidth = 3; chain(sx + 120, 0, sx + 240, 120 + 20 * Math.sin(S.t + x)); }
    }
    if (st.boss === 'jailer') S.cells.forEach(function (c) { var sx2 = c.x - c0 - 50; if (sx2 < -120 || sx2 > W + 20) return; g.fillStyle = '#1a1e2a'; g.fillRect(sx2, FLOOR - 200, 100, 200); g.strokeStyle = '#8a8f9a'; g.lineWidth = 5;
      for (var b = 0; b < 6; b++) { var bxx = sx2 + 8 + b * 17 + c.open * 80 * (b / 5); g.beginPath(); g.moveTo(bxx, FLOOR - 196); g.lineTo(bxx, FLOOR); g.stroke(); }
      if (c.open > 0.6) { g.fillStyle = '#ffd34d'; g.font = 'bold 16px sans-serif'; g.textAlign = 'center'; g.fillText('Free!', sx2 + 50, FLOOR - 210); } });
    // the floor
    g.fillStyle = st.floor; g.fillRect(0, FLOOR, W, H - FLOOR); g.fillStyle = 'rgba(0,0,0,.18)';
    if (st.boss === 'fencer') { for (x = Math.floor(c0 / 48) * 48; x < c0 + W; x += 48) { var q = Math.round(x / 48); g.strokeStyle = 'rgba(160,170,190,.2)'; g.lineWidth = 2; g.beginPath(); g.arc(x - c0, FLOOR + 30 + hash(q) * 30, 18 + hash(q + 9) * 16, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); if (hash(q + 4) < 0.18) { seg(x - c0 - 20, FLOOR + 50, x - c0 + 26, FLOOR + 60, '#121216', 4); fern(g, x - c0 + 4, FLOOR + 54, 0.7, hash(q + 5) < 0.3); } } }   // ropy festoons and cracks
    else for (x = Math.floor(c0 / 64) * 64; x < c0 + W; x += 64) g.fillRect(x - c0, FLOOR, 2, H - FLOOR);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, FLOOR, W, 3);
    // the far gate at the boss end
    var gx = (S.dir > 0 ? S.len - 30 : 30) - c0; if (gx > -80 && gx < W + 80) { if (st.boss === 'fencer') { var cut = S.cleared; g.strokeStyle = '#9aa0a8'; g.lineWidth = 2; for (var fy = FLOOR - 120; fy < FLOOR; fy += 12) { g.beginPath(); g.moveTo(gx - 40, fy); g.lineTo(gx + 40, fy + (cut ? 30 : 0)); g.stroke(); } seg(gx - 40, FLOOR - 126, gx - 40, FLOOR, '#6b4a2b', 6); seg(gx + 40, FLOOR - 126, gx + 40, FLOOR, '#6b4a2b', 6); }   // Babylon's fence across the new land
      else { g.fillStyle = '#2a2a30'; g.fillRect(gx - 26, FLOOR - 300, 52, 300); g.fillStyle = '#b08a2a'; g.fillRect(gx - 30, FLOOR - 310, 60, 14); } }
  }
  function chain(x0, y0, x1, y1) { var n = Math.max(2, Math.hypot(x1 - x0, y1 - y0) / 12 | 0); for (var i = 0; i < n; i++) { var p = i / n; g.beginPath(); g.ellipse(x0 + (x1 - x0) * p, y0 + (y1 - y0) * p, i % 2 ? 3 : 5, 6, Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, 0, 7); g.stroke(); } }

  /* figures: a jointed rig. Angles: 0 = straight down, positive = forward (the way it faces), π = straight up. */
  var TH = 30, SH = 31, TO = 40, UA = 22, FA = 21;
  function pose(hip, lean, hl, kl, hr, kr, al, el, ar, er, rot) { return { hip: hip, lean: lean, hl: hl, kl: kl, hr: hr, kr: kr, al: al, el: el, ar: ar, er: er, rot: rot || 0 }; }
  function seg(ax, ay, bx, by, col, w) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
  function drawRig(x, gy, face, p, sk) {
    var s = sk.sc || 1; g.save(); g.translate(x, gy); g.scale(face * s, s); g.lineCap = 'round'; g.lineJoin = 'round';
    if (p.rot) { g.translate(0, -60); g.rotate(p.rot); g.translate(0, 60); }
    var hipY = -p.hip, tx = Math.sin(p.lean) * TO, ty = hipY - Math.cos(p.lean) * TO, hx = tx + Math.sin(p.lean) * 15, hy = ty - Math.cos(p.lean) * 15;
    function leg(h, k, back) { var kx = Math.sin(h) * TH, ky = hipY + Math.cos(h) * TH, fa = h - k, fx = kx + Math.sin(fa) * SH, fy = ky + Math.cos(fa) * SH, c = back ? sk.pantsB : sk.pants;
      seg(0, hipY, kx, ky, c, 13); seg(kx, ky, fx, fy, c, 11); seg(fx, fy, fx + Math.cos(fa) * 9, fy - Math.sin(fa) * 9, sk.feet, 7); }
    function arm(a, e, back) { var ex = tx + Math.sin(a) * UA, ey = ty + Math.cos(a) * UA, fa = a + e, wx = ex + Math.sin(fa) * FA, wy = ey + Math.cos(fa) * FA, c = back ? sk.skinB : sk.skin;
      seg(tx, ty, ex, ey, sk.sleeve ? (back ? sk.shirtB : sk.shirt) : c, 9); seg(ex, ey, wx, wy, c, 8); g.fillStyle = c; g.beginPath(); g.arc(wx, wy, 5, 0, 7); g.fill(); return [wx, wy]; }
    if (sk.backHair) sk.backHair(hx, hy, p);
    arm(p.ar, p.er, true); leg(p.hr, p.kr, true);
    seg(0, hipY, tx, ty, sk.shirt, 22); if (sk.torso) sk.torso(0, hipY, tx, ty, p);
    leg(p.hl, p.kl, false);
    g.fillStyle = sk.skin; g.beginPath(); g.arc(hx, hy, 12, 0, 7); g.fill(); if (sk.head) sk.head(hx, hy, p);
    var hand = arm(p.al, p.el, false); if (sk.hand) sk.hand(hand[0], hand[1], p);
    g.restore();
  }
  // Ras Randy: dreadlocks under a red, gold and green tam, white capoeira trousers with a cord belt
  var RANDY = { skin: '#6b4428', skinB: '#5a3820', shirt: '#d4af37', shirtB: '#b8952e', pants: '#f4f1e8', pantsB: '#d8d3c4', feet: '#5a3820',
    torso: function (hx, hy, tx, ty) { seg(hx, hy - 4, tx, ty + 6, '#2f8a4a', 6); seg(hx - 9, hy + 2, hx + 9, hy + 2, '#c8322a', 5); g.fillStyle = '#9fd04a'; g.beginPath(); g.arc(hx + 9, hy + 6, 3, 0, 7); g.fill(); },
    backHair: function (hx, hy, p) { for (var i = 0; i < 7; i++) { var sw = Math.sin(S ? S.t * 3 + i : i) * 3; seg(hx - 6 + i * 1.5, hy - 2, hx - 14 - i * 2.4 + sw - Math.sin(p.lean) * 8, hy + 30 + (i % 3) * 7, '#2b1d12', 5); if (i % 2) { g.fillStyle = '#d4af37'; g.beginPath(); g.arc(hx - 13 - i * 2.4 + sw, hy + 22 + (i % 3) * 7, 2.2, 0, 7); g.fill(); } } },
    head: function (hx, hy) { g.fillStyle = '#c8322a'; g.beginPath(); g.ellipse(hx - 3, hy - 9, 16, 9, -0.15, Math.PI, 0); g.fill(); g.fillStyle = '#d4af37'; g.fillRect(hx - 18, hy - 10, 30, 3); g.fillStyle = '#2f8a4a'; g.fillRect(hx - 18, hy - 7, 30, 3); g.fillStyle = '#1a0f08'; g.beginPath(); g.arc(hx + 6, hy - 1, 1.8, 0, 7); g.fill(); g.strokeStyle = '#2b1d12'; g.lineWidth = 2; g.beginPath(); g.arc(hx + 6, hy + 5, 4, 0.2, 1.4); g.stroke(); } };
  // v5.8 Eugene, player 2: a little taller and more athletic; short twists under a gold headband, a green shirt, white capoeira trousers
  var EUGENE = { sc: 1.08, skin: '#5a3a26', skinB: '#4a2e1c', shirt: '#2f8a4a', shirtB: '#256e3b', pants: '#f4f1e8', pantsB: '#d8d3c4', feet: '#3a2618',
    torso: function (hx, hy, tx, ty) { seg(hx - 9, hy + 2, hx + 9, hy + 2, '#d4af37', 5); },
    head: function (hx, hy) { g.fillStyle = '#1a0f08'; for (var i = 0; i < 6; i++) { g.beginPath(); g.arc(hx - 10 + i * 4, hy - 10 - (i % 2) * 2, 4, 0, 7); g.fill(); }
      g.fillStyle = '#d4af37'; g.fillRect(hx - 13, hy - 8, 26, 3); g.fillStyle = '#1a0f08'; g.beginPath(); g.arc(hx + 6, hy - 1, 1.8, 0, 7); g.fill(); } };
  function heroSkin(h) { return h && h.who === 'eugene' ? EUGENE : RANDY; }
  // v5.9 each Babylon boss has his own look while he's still Babylon: his own colours, glowing eyes, his own gear
  function bossSkin(o) {
    var L = SCHEME[o.type].look, two = o.type === 'twins' && o.sub, coat = two ? L.coat2 : L.coat, pants = two ? L.pants2 : L.pants, eye = L.eye, glow = o.rage ? 1 : 0.6 + 0.3 * Math.sin((S ? S.t : 0) * 4);
    var marble = o.type === 'general', sen = o.type === 'senator', d = { skin: marble ? '#ece2cc' : sen ? '#d0a07a' : '#6a625c', skinB: marble ? '#d4c8ae' : sen ? '#b88a66' : '#544c46', shirt: o.flash > 0 ? '#fff' : coat, shirtB: lerpC(coat, '#000000', 0.25), pants: pants, pantsB: lerpC(pants, '#000000', 0.2), feet: '#141414', sleeve: true, sc: o.sc };
    function eyes(hx, hy) { g.save(); g.shadowColor = eye; g.shadowBlur = o.rage ? 14 : 8; g.fillStyle = eye; g.globalAlpha = glow; g.fillRect(hx + 3, hy - 3, 6, 2.6); g.fillRect(hx - 4, hy - 3, 4, 2.6); g.restore(); }
    d.torso = function (hx, hy, tx, ty) {
      g.strokeStyle = L.trim; g.lineWidth = 2.5;
      if (o.type === 'chainmaster') { chain(hx - 9, hy - 2, tx + 9, ty + 6); chain(hx + 9, hy - 2, tx - 9, ty + 6); g.fillStyle = '#5a5e66'; for (var i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(tx + i * 6 - 3, ty + 2); g.lineTo(tx + i * 6, ty - 6); g.lineTo(tx + i * 6 + 3, ty + 2); g.fill(); } }   // crossed chains, a spiked collar
      else if (o.type === 'overseer') { g.fillStyle = '#3a2418'; g.fillRect(hx - 12, ty + 4, 24, hy - ty + 10); g.fillStyle = L.trim; for (var r = 0; r < 4; r++) { g.beginPath(); g.arc(hx - 8 + r * 5.3, ty + 8, 1.6, 0, 7); g.fill(); } }   // the leather apron, rivets
      else if (o.type === 'twins') { seg(hx - 10, hy - 2, tx + 10, ty + 4, L.trim, 5); }   // a red sash
      else if (o.type === 'jailer') { g.fillStyle = L.trim; for (var bb = 0; bb < 4; bb++) { g.beginPath(); g.arc(tx + 2, ty + 6 + bb * 8, 2, 0, 7); g.fill(); } seg(hx - 12, hy - 4, hx + 12, hy - 4, '#2a2a2a', 4); }   // brass buttons, the belt
      else if (o.type === 'baron') { seg(tx - 2, ty + 2, hx - 2, hy - 4, L.trim, 3); chain(tx - 6, ty + 14, tx + 8, ty + 18); }   // gold trim and a pocket-watch chain
      else if (o.type === 'senator') { g.fillStyle = '#f2f2f2'; g.beginPath(); g.moveTo(tx - 6, ty - 2); g.lineTo(tx + 6, ty - 2); g.lineTo(tx, ty + 14); g.fill(); seg(tx, ty + 2, tx, ty + 30, '#c8322a', 5); for (var st2 = 0; st2 < 4; st2++) seg(tx - 2.5, ty + 6 + st2 * 6, tx + 2.5, ty + 9 + st2 * 6, '#f2f2f2', 1.5); g.fillStyle = '#d4af37'; g.beginPath(); g.arc(tx + 8, ty + 6, 2.2, 0, 7); g.fill(); }   // the white collar, a red striped tie, a gold lapel pin
      else if (o.type === 'general') { g.strokeStyle = L.trim; g.lineWidth = 1.5; g.beginPath(); g.moveTo(tx - 8, ty + 10); g.quadraticCurveTo(tx, ty + 18, tx + 8, ty + 10); g.moveTo(tx - 6, ty + 22); g.lineTo(tx + 6, ty + 22); g.moveTo(tx, ty + 8); g.lineTo(tx, ty + 30); g.stroke(); g.fillStyle = L.trim; g.fillRect(tx - 12, ty - 2, 8, 6); g.fillRect(tx + 4, ty - 2, 8, 6); seg(hx - 12, hy + 4, hx + 12, hy, '#d8ccb2', 7); }   // the carved breastplate, shoulder guards, a drape at the waist
      else if (o.type === 'fencer') { seg(hx - 11, hy - 6, tx - 11, ty + 6, L.trim, 4); seg(hx + 11, hy - 6, tx + 11, ty + 6, L.trim, 4); g.fillStyle = '#5a5e66'; g.fillRect(tx - 30, ty - 4, 16, 44); g.strokeStyle = '#8a9098'; g.lineWidth = 1.5; for (var q = 0; q < 44; q += 7) { g.beginPath(); g.moveTo(tx - 30, ty - 4 + q); g.lineTo(tx - 14, ty + 3 + q); g.moveTo(tx - 14, ty - 4 + q); g.lineTo(tx - 30, ty + 3 + q); g.stroke(); } }   // stripes, the roll of chain-link
    };
    d.backHair = function (hx, hy, p) {
      if (o.type === 'baron') { g.fillStyle = '#1a0e1e'; g.beginPath(); g.moveTo(hx - 6, hy + 10); g.quadraticCurveTo(hx - 40, hy + 60, hx - 30, hy + 118); g.lineTo(hx + 4, hy + 100); g.closePath(); g.fill(); g.strokeStyle = L.trim; g.lineWidth = 2; g.stroke(); }   // the cape
      if (o.type === 'chainmaster') { g.fillStyle = '#2a1c3a'; g.beginPath(); g.moveTo(hx - 4, hy + 6); g.lineTo(hx - 26, hy + 70); g.lineTo(hx + 2, hy + 60); g.closePath(); g.fill(); }   // the hood's tail
      if (o.type === 'general') { g.fillStyle = '#d8ccb2'; g.beginPath(); g.moveTo(hx + 2, hy + 14); g.quadraticCurveTo(hx - 34, hy + 50, hx - 24, hy + 124); g.lineTo(hx - 6, hy + 118); g.quadraticCurveTo(hx - 12, hy + 60, hx + 8, hy + 30); g.closePath(); g.fill(); g.strokeStyle = '#b8a888'; g.lineWidth = 1.5; g.stroke(); }   // the draped cloak
    };
    d.head = function (hx, hy) {
      if (o.type === 'chainmaster') { g.fillStyle = '#2a1c3a'; g.beginPath(); g.arc(hx, hy - 2, 16, Math.PI * 0.95, Math.PI * 2.05); g.lineTo(hx + 14, hy + 10); g.lineTo(hx - 14, hy + 12); g.fill(); g.fillStyle = '#0c0810'; g.beginPath(); g.ellipse(hx + 4, hy, 9, 8, 0, 0, 7); g.fill(); eyes(hx, hy + 1); return; }   // a deep hood, only the eyes show
      if (o.type === 'overseer') { g.fillStyle = '#2c2a2a'; g.fillRect(hx - 15, hy - 17, 30, 30); g.fillStyle = '#4a4646'; g.fillRect(hx - 17, hy - 19, 34, 5); g.save(); g.shadowColor = eye; g.shadowBlur = 12; g.fillStyle = eye; g.globalAlpha = glow; g.fillRect(hx - 9, hy - 4, 22, 4); g.restore(); return; }   // the furnace helm, a glowing slit
      if (o.type === 'twins') { g.fillStyle = two ? '#141418' : '#ececf0'; g.beginPath(); g.ellipse(hx + 1, hy, 13, 14, 0, 0, 7); g.fill(); g.fillStyle = two ? '#ececf0' : '#141418'; g.fillRect(hx - 13, hy - 16, 26, 5); eyes(hx, hy); return; }   // mirror masks, black and white
      if (o.type === 'jailer') { g.fillStyle = '#141c2c'; g.beginPath(); g.moveTo(hx - 15, hy - 8); g.lineTo(hx + 18, hy - 8); g.lineTo(hx + 10, hy - 24); g.lineTo(hx - 12, hy - 22); g.fill(); g.fillStyle = '#0a0e16'; g.fillRect(hx - 4, hy - 9, 24, 3); g.fillStyle = L.trim; g.beginPath(); g.arc(hx + 2, hy - 16, 3, 0, 7); g.fill(); eyes(hx, hy); return; }   // the peaked cap and badge
      if (o.type === 'baron') { g.fillStyle = '#120a14'; g.fillRect(hx - 11, hy - 42, 22, 30); g.fillRect(hx - 17, hy - 13, 34, 4); g.fillStyle = L.trim; g.fillRect(hx - 11, hy - 18, 22, 4); eyes(hx, hy); g.strokeStyle = L.trim; g.lineWidth = 1.5; g.beginPath(); g.arc(hx + 6, hy - 2, 5, 0, 7); g.stroke(); seg(hx + 11, hy - 1, hx + 13, hy + 12, L.trim, 1); return; }   // the tall top hat, a monocle
      if (o.type === 'senator') { g.fillStyle = '#8a6a4a'; g.beginPath(); g.ellipse(hx - 1, hy - 9, 13, 6, -0.25, 0, 7); g.fill(); g.beginPath(); g.ellipse(hx + 7, hy - 11, 8, 4, 0.3, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(hx + 5, hy + 5, 7, 3, 0, 0, Math.PI); g.fill(); g.strokeStyle = '#3a2a1a'; g.lineWidth = 1; g.beginPath(); g.ellipse(hx + 5, hy + 5, 7, 3, 0, 0, Math.PI); g.stroke(); g.fillStyle = '#1a1a1a'; g.fillRect(hx + 3, hy - 3, 3, 2.4); g.fillRect(hx + 9, hy - 3, 3, 2.4); if (o.rage) eyes(hx, hy); return; }   // the swept hair and the big practised grin
      if (o.type === 'general') { g.fillStyle = '#d4c8ae'; for (var cu = 0; cu < 6; cu++) { g.beginPath(); g.arc(hx - 10 + cu * 4.2, hy - 10 - (cu % 2) * 1.5, 4.2, 0, 7); g.fill(); } g.strokeStyle = 'rgba(90,80,60,.6)'; g.lineWidth = 2; seg(hx + 1, hy - 5, hx + 11, hy - 6, 'rgba(90,80,60,.7)', 2); eyes(hx, hy + 1); return; }   // short marble curls, a stern brow, cold eyes
      if (o.type === 'fencer') { g.fillStyle = '#c8b030'; g.beginPath(); g.arc(hx, hy - 5, 14, Math.PI, 0); g.fill(); g.fillRect(hx - 17, hy - 6, 34, 4); eyes(hx, hy + 1); return; }   // the hard hat
    };
    d.hand = function (wx, wy) {
      g.strokeStyle = '#9aa0a8'; g.lineWidth = 2.5;
      if (o.type === 'chainmaster') { if (o.state !== 'walk') chain(wx, wy, wx + 90, wy + (o.atk === 'sweepLow' ? 60 : o.atk === 'whirl' ? -40 : -10)); else { g.beginPath(); g.arc(wx + 6, wy + 4, 9, 0, 7); g.stroke(); } }
      if (o.type === 'overseer') { seg(wx, wy, wx + 8, wy - 40, '#5a3a22', 5); g.fillStyle = '#3a3a40'; g.fillRect(wx - 4, wy - 54, 26, 16); }   // the forge hammer
      if (o.type === 'twins') seg(wx, wy, wx + 34, wy - 22, two ? '#ececf0' : '#2a2a2a', 6);
      if (o.type === 'jailer') { g.save(); g.shadowColor = '#ffd24a'; g.shadowBlur = 10; g.fillStyle = 'rgba(255,210,74,.85)'; g.fillRect(wx + 2, wy + 2, 10, 13); g.restore(); g.strokeStyle = L.trim; g.lineWidth = 3; g.beginPath(); g.arc(wx - 6, wy + 10, 9, 0, 7); g.stroke(); }   // the lantern and the key ring
      if (o.type === 'baron') { seg(wx, wy, wx + 4, wy + 46, '#120a14', 4); g.fillStyle = L.trim; g.beginPath(); g.arc(wx, wy, 5, 0, 7); g.fill(); if (o.state === 'tele') { g.beginPath(); g.arc(wx + 14, wy - 8, 9, 0, 7); g.fill(); } }   // the gold-topped cane
      if (o.type === 'senator' && o.state !== 'walk') { g.fillStyle = '#c8322a'; g.fillRect(wx, wy - 3, 16, 6); }
      if (o.type === 'general' && o.state === 'tele' && (o.atk === 'laurelHigh' || o.atk === 'laurelLow')) { g.strokeStyle = '#e4d8c0'; g.lineWidth = 3; g.beginPath(); g.arc(wx + 6, wy, 10, 0, 7); g.stroke(); }
      if (o.type === 'fencer' && (o.state === 'walk' || o.atk === 'posts')) seg(wx, wy - 26, wx, wy + 22, '#6b4a2b', 6);
    };
    return d;
  }
  function foeSkin(o) {
    if (o.boss && !o.freed && SCHEME[o.type]) return bossSkin(o);
    if (o.marble && !o.freed) { var dm = { skin: '#e4dac4', skinB: '#cfc4ac', shirt: '#d8ccb2', shirtB: '#c4b89c', pants: '#cabea2', pantsB: '#b8ac90', feet: '#a89c80', sleeve: true, sc: 1 };   // the General's marble soldiers
      dm.head = function (hx, hy) { g.fillStyle = '#c8bca0'; g.beginPath(); g.arc(hx, hy - 4, 13, Math.PI, 0); g.fill(); g.fillRect(hx - 2, hy - 22, 4, 8); g.fillStyle = '#7ad0ff'; g.fillRect(hx + 4, hy - 2, 5, 2); }; return dm; }
    var free = o.freed || (o.boss && o.freed), sk = free ? o.skin : grey(o.skin), sh = free ? o.shirt : (o.boss ? grey(BOSS[o.type].coat) : '#56606e');
    var d = { skin: sk, skinB: free ? lerpC(o.skin, '#000000', 0.15) : grey('#504840'), shirt: sh, shirtB: free ? sh : '#4a5260', pants: free ? '#efe9d8' : '#454b58', pantsB: free ? '#d8d0bc' : '#3c414c', feet: '#2a2a2a', sleeve: true, sc: o.boss ? o.sc : o.kind === 'lookout' ? 0.66 : 1 };
    if (!free) d.torso = function (hx, hy, tx, ty) { g.strokeStyle = '#9aa0a8'; g.lineWidth = 2.5; chain(hx - 8, hy - 2, tx + 8, ty + 4);
      if (o.boss && o.type === 'fencer') { g.fillStyle = '#5a5e66'; g.fillRect(tx - 30, ty - 4, 16, 44); g.strokeStyle = '#8a9098'; g.lineWidth = 1.5; for (var q = 0; q < 44; q += 7) { g.beginPath(); g.moveTo(tx - 30, ty - 4 + q); g.lineTo(tx - 14, ty + 3 + q); g.moveTo(tx - 14, ty - 4 + q); g.lineTo(tx - 30, ty + 3 + q); g.stroke(); } } };   // the roll of chain-link on his back
    d.head = function (hx, hy) {
      if (free) { g.fillStyle = '#1a0f08'; g.beginPath(); g.arc(hx + 6, hy - 1, 1.8, 0, 7); g.fill(); g.strokeStyle = '#1a0f08'; g.lineWidth = 2; g.beginPath(); g.arc(hx + 5, hy + 4, 4, 0.2, 1.5); g.stroke(); return; }
      g.fillStyle = '#20242e'; if (o.boss && o.type === 'baron') { g.fillRect(hx - 12, hy - 34, 24, 24); g.fillRect(hx - 17, hy - 12, 34, 4); g.strokeStyle = '#b08a2a'; g.lineWidth = 2; chain(hx - 12, hy - 18, hx + 12, hy - 18); }
      else if (o.boss && o.type === 'overseer') { g.beginPath(); g.arc(hx, hy - 4, 14, Math.PI, 0); g.fill(); g.fillRect(hx - 16, hy - 5, 32, 4); }
      else { g.fillRect(hx - 13, hy - 14, 24, 6); g.fillRect(hx - 4, hy - 9, 20, 3); }
      g.fillStyle = '#e8e8e8'; g.fillRect(hx + 4, hy - 2, 5, 2); };
    d.hand = function (wx, wy) {
      if (free) return; g.strokeStyle = '#9aa0a8'; g.lineWidth = 2.5;
      if (o.kind === 'thrower' && o.state === 'tele') { g.beginPath(); g.arc(wx, wy, 7, 0, 7); g.stroke(); }
      if (o.boss && (o.type === 'chainmaster' || o.type === 'baron' || (o.type === 'fencer' && o.atk === 'swingHigh')) && o.state !== 'walk') chain(wx, wy, wx + 90, wy + (o.atk === 'sweepLow' ? 60 : -10));
      if (o.boss && o.type === 'jailer') { g.strokeStyle = '#c8a84a'; g.lineWidth = 3; g.beginPath(); g.arc(wx + 8, wy + 6, 12, 0, 7); g.stroke(); seg(wx + 14, wy + 14, wx + 26, wy + 26, '#c8a84a', 4); }
      if (o.boss && o.type === 'twins') seg(wx, wy, wx + 34, wy - 22, '#2a2a2a', 6);
      if (o.boss && o.type === 'fencer' && (o.state === 'walk' || o.atk === 'posts')) seg(wx, wy - 26, wx, wy + 22, '#6b4a2b', 6);   // a fence post
    };
    return d;
  }
  function heroPose(h, t) {
    var ph = t * Math.PI * 2 / (BEAT * 2), s = Math.sin(ph);
    if (h.down) return pose(10, 1.3, 1.4, 0.4, 1.2, 0.8, 1.6, 0.2, 1.3, 0.2);
    if (h.paraf) return paraPose(h.paraf);   // v5.5
    if (h.grabbed.length) return pose(56, -0.05, 0.3 * Math.sin(t * 20), 0.3, -0.3, 0.3, 0.15, 0.1, -0.15, 0.1);
    if (h.hurtT > 0.6) return pose(54, -0.45, 0.4, 0.4, -0.3, 0.5, 1.8, 0.4, 2.2, 0.3);
    if (h.act) { var a = h.act, m = MOVES[a.mv], p = Math.min(1, a.t / m.dur), k = Math.sin(p * Math.PI);
      if (a.mv === 'martelo') return pose(58, -0.25 * k, 0.3 + 1.35 * k, 0.9 * (1 - k), -0.2, 0.15, 1.2, 1.4, -0.6, 0.5);
      if (a.mv === 'rasteira') return pose(24, 0.8, 0.5 + 1.15 * p, 0.1, -0.8, 2.5, 0.3, 0.1, 2.6, 1.0);
      if (a.mv === 'armada') return pose(58, -0.35 * k, 0.4 + 1.3 * k, 0.1, -0.3, 0.2, 2.1, 1.0, -1.6 * k, 0.3, 0);
      if (a.mv === 'compasso') return pose(40, 1.25, -0.4 - 2.2 * k, 0.2, 0.1, 0.4, 0.2, 0.05, -0.2, 0.05);
      if (a.mv === 'morcego') return pose(48, -0.55, 1.5, 0.15, 1.2, 0.5, -0.8, 0.3, -1.1, 0.3);
      // v5.3, after Solo's reference clip
      if (a.mv === 'ponteira') return pose(58, -0.2 * k, 0.3 + 1.65 * k, 1.3 * (1 - k), -0.15, 0.15, 0.9, 1.6, -0.5, 0.6);   // snap the foot up high, toes first
      if (a.mv === 'bencao') return pose(56, -0.45 * k, 0.45 + 1.1 * k, 1.5 * (1 - k) + 0.05, -0.25, 0.25, 2.6, 1.1, -0.5, 0.4);   // knee up, then push out with the sole
      if (a.mv === 'meialua') return pose(58, -0.2 * k, 0.25 + 1.7 * k, 0.05, -0.3, 0.2, 2.4 - 0.8 * p, 0.8, -1.0 + 0.6 * p, 0.4);   // the straight leg sweeps across
      if (a.mv === 'chapa') return p < 0.35 ? pose(54, 0.6 * p / 0.35, 0.2, 0.6, -0.5, 0.4, 1.0, 0.4, 1.8, 0.3, -h.face * 0.5 * p / 0.35)   // turn the back
        : pose(52, -0.85 * k, 0.3 + 1.4 * k, 0.15, -0.45, 0.4, 2.6, 0.6, 1.2, 0.4);   // and drive the sole out
      if (a.mv === 'queixada') return pose(56, 0.25 - 0.6 * k, 0.2 + 1.55 * k, 0.1, -0.35, 0.3, 2.0 + 0.6 * k, 0.6, -1.2, 0.5); }
    if (h.air && h.maca) return pose(44, 0.25, 1.1, 1.2, 0.5, 1.5, 2.7, 0.3, 1.6, 0.2, -h.face * Math.min(1, h.auT / 0.52) * Math.PI * 2);   // the macaquinho, one hand down, flipping back
    if (h.role) { var rs = Math.sin(h.walkPh); return pose(28, 1.05, 1.3 + 0.25 * rs, 2.2, -0.5 - 0.25 * rs, 0.9, 0.25 + 0.15 * rs, 0.05, 0.1 - 0.15 * rs, 0.05); }   // the rolê: low, hands on the floor
    if (h.air) return pose(50, 0, 0.9, 0.05, -0.9, 0.05, 3.0, 0.1, -3.0, -0.1, h.face * Math.min(1, h.auT / 0.62) * Math.PI * 2);
    if (h.crouch) return pose(22, -0.7, 1.2, 0.1, 0.8, 2.35, 2.7, 1.5, -0.1, 0.05);   // v5.4: the negativa, low over the bent leg, one leg out, a hand on the floor, the other guarding the head
    var walk = h.walkOn && !h.act ? Math.sin(h.walkPh) : 0;
    return pose(52 + 2 * Math.abs(s), 0.14, 0.45 + 0.28 * s + walk * 0.3, 0.55, -0.45 + 0.28 * s - walk * 0.3, 0.6, 2.2 + 0.35 * s, 1.25, -0.6 - 0.3 * s, 0.4);   // the ginga
  }
  function foePose(o, t) {
    var s = Math.sin(o.ph);
    if (o.freed) return pose(54, 0.05, 0.5 * s, 0.6, -0.5 * s, 0.6, 2.8 + 0.2 * s, 0.3, -2.8 - 0.2 * s, -0.3);   // dancing off, arms up
    if (o.stun > 0) return pose(54, -0.4, 0.3, 0.4, -0.3, 0.4, 2.0, 0.6, 2.3, 0.4);
    if (o.kind === 'guard') return o.state === 'grab' ? pose(56, 0.25, 0.3, 0.4, -0.3, 0.4, 1.55, 0.2, 1.45, 0.3) : pose(58, 0.12, 0.4 * s, 0.3 + 0.3 * Math.max(0, s), -0.4 * s, 0.3 + 0.3 * Math.max(0, -s), 1.3, 0.3, 1.1, 0.4);
    if (o.kind === 'thrower') { if (o.state === 'tele') return o.hiT === 'high' ? pose(58, -0.2, 0.3, 0.2, -0.4, 0.3, -2.6, 0.3, 0.8, 0.3) : pose(46, 0.4, 0.6, 0.8, -0.5, 0.9, -1.0, 0.2, 0.8, 0.3); return pose(58, 0.05, 0.35 * s, 0.3, -0.35 * s, 0.3, 0.4, 0.4, -0.4, 0.3); }
    if (o.kind === 'lookout') return o.y > 0 ? pose(40, 0.3, 1.2, 1.6, 0.8, 1.4, 2.4, 0.5, 2.0, 0.5) : pose(40, 0.3, 0.6 + 0.3 * s, 1.0, -0.2, 1.2, 1.4, 0.8, 1.0, 0.6);
    if (o.boss) { var B = o.state, at = o.atk;
      if (o.type === 'general' && (B === 'tele' || B === 'atk') && (at === 'command' || at === 'legion')) return pose(60, -0.12, 0.35, 0.2, -0.4, 0.3, 2.55, 0.08, -0.4, 0.7);   // v5.9 arm raised, pointing
      if (B === 'tele') return at === 'sweepLow' ? pose(44, 0.5, 0.7, 0.9, -0.5, 1.0, -0.8, 0.2, 0.6, 0.3) : at === 'charge' ? pose(48, 0.7, 0.8, 1.0, -0.6, 0.8, 0.6, 0.6, 0.4, 0.6) : at === 'stomp' ? pose(60, -0.1, 1.4, 1.6, -0.2, 0.2, 2.6, 0.4, -2.6, -0.4) : pose(60, -0.25, 0.3, 0.2, -0.4, 0.3, -2.7, 0.2, 0.6, 0.3);
      if (B === 'atk') return at === 'sweepLow' ? pose(40, 0.6, 1.4, 0.2, -0.6, 1.2, 1.3, 0.1, 0.4, 0.3) : pose(58, 0.25, 0.6, 0.3, -0.4, 0.3, 1.6, 0.1, 0.5, 0.3);
      if (B === 'charge') return pose(50, 0.8, 1.0 * s, 0.8, -1.0 * s, 0.8, 0.9, 0.4, 0.7, 0.4);
      return pose(60, 0.08, 0.35 * s, 0.3, -0.35 * s, 0.3, 1.0, 0.5, -0.4, 0.4); }
    return pose(58, 0, 0, 0.2, 0, 0.2, 0.3, 0.3, -0.3, 0.3);
  }
  function drawShot(s) {
    var x = s.x - S.cam, y = FLOOR - (s.y || 0); g.save();
    if (s.kind === 'shackle' && s.warn > 0) { g.fillStyle = 'rgba(0,0,0,' + (0.25 + 0.2 * Math.sin(S.t * 30)) + ')'; g.beginPath(); g.ellipse(x, FLOOR + 6, 22, 6, 0, 0, 7); g.fill(); g.restore(); return; }
    g.strokeStyle = '#a8aeb8'; g.lineWidth = 4;
    if (s.kind === 'bola') { g.translate(x, y); g.rotate(s.spin); g.fillStyle = '#7a808a'; g.beginPath(); g.arc(-10, 0, 7, 0, 7); g.arc(10, 0, 7, 0, 7); g.fill(); g.lineWidth = 2; chain(-10, 0, 10, 0); }
    else if (s.kind === 'wheel') { g.translate(x, y); g.rotate(-s.spin * Math.sign(s.vx)); g.beginPath(); g.arc(0, 0, 16, 0, 7); g.stroke(); for (var i = 0; i < 4; i++) { g.rotate(Math.PI / 4); seg(-14, 0, 14, 0, '#8a9098', 3); } }
    else if (s.kind === 'shackle') { g.translate(x, y); g.beginPath(); g.arc(-7, 0, 8, 0, 7); g.stroke(); g.beginPath(); g.arc(7, 0, 8, 0, 7); g.stroke(); }
    else if (s.kind === 'weight') { g.translate(x, y); g.fillStyle = '#3a3e46'; g.beginPath(); g.moveTo(-16, 14); g.lineTo(16, 14); g.lineTo(11, -8); g.lineTo(-11, -8); g.fill(); g.beginPath(); g.arc(0, -12, 7, Math.PI, 0); g.stroke(); }
    else if (s.kind === 'key') { g.translate(x, y); g.rotate(s.spin); g.strokeStyle = '#c8a84a'; g.lineWidth = 4; g.beginPath(); g.arc(-8, 0, 7, 0, 7); g.stroke(); seg(-1, 0, 16, 0, '#c8a84a', 4); seg(12, 0, 12, 6, '#c8a84a', 3); }
    else if (s.kind === 'coin') { g.translate(x, y); g.fillStyle = '#b08a2a'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.fillStyle = '#e8c860'; g.beginPath(); g.arc(-3, -3, 5, 0, 7); g.fill(); }
    else if (s.kind === 'post') { g.translate(x, y); g.rotate(s.t * 9); g.fillStyle = '#6b4a2b'; g.fillRect(-4, -20, 8, 40); }
    else if (s.kind === 'fence') { g.strokeStyle = '#a0a6ae'; g.lineWidth = 2; g.fillStyle = 'rgba(70,74,82,.5)'; g.fillRect(x - 22, FLOOR - 44, 44, 44); for (var f2 = -22; f2 < 22; f2 += 8) { g.beginPath(); g.moveTo(x + f2, FLOOR - 44); g.lineTo(x + f2 + 8, FLOOR); g.moveTo(x + f2 + 8, FLOOR - 44); g.lineTo(x + f2, FLOOR); g.stroke(); } seg(x - 22, FLOOR - 46, x - 22, FLOOR, '#6b4a2b', 4); seg(x + 22, FLOOR - 46, x + 22, FLOOR, '#6b4a2b', 4); }
    else if (s.kind === 'tape') { g.translate(x, y); g.fillStyle = '#c8322a'; g.fillRect(-18, -6, 36, 12); g.fillStyle = '#fff'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('RED TAPE', 0, 3); }   // v5.9 red tape
    else if (s.kind === 'balloon') { g.translate(x, y); g.fillStyle = '#f6efdc'; g.strokeStyle = '#1e2230'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 30, 15, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-6, 14); g.lineTo(-12, 24); g.lineTo(2, 14); g.fill(); g.fillStyle = '#1e2230'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText(s.word || 'Promise!', 0, 4); }   // a promise in a speech balloon
    else if (s.kind === 'laurel') { g.translate(x, y); g.rotate(s.spin); g.strokeStyle = '#e4d8c0'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 13, 0.4, Math.PI * 2 - 0.4); g.stroke(); g.fillStyle = '#d0c4a8'; for (var lf = 0; lf < 8; lf++) { var la = 0.6 + lf * 0.65; g.beginPath(); g.ellipse(Math.cos(la) * 13, Math.sin(la) * 13, 5, 2.4, la + 1.2, 0, 7); g.fill(); } }   // a spinning marble laurel
    else if (s.kind === 'tablet') { if (s.warn > 0) { g.fillStyle = 'rgba(0,0,0,' + (0.25 + 0.2 * Math.sin(S.t * 30)) + ')'; g.beginPath(); g.ellipse(x, FLOOR + 6, 28, 7, 0, 0, 7); g.fill(); } else { g.translate(x, y); g.fillStyle = '#8a7350'; g.fillRect(-20, -30, 40, 52); g.fillStyle = '#5e4c32'; for (var ln = 0; ln < 4; ln++) g.fillRect(-14, -22 + ln * 11, 28, 3); } }   // a bronze decree tablet
    else if (s.kind === 'hook') { g.restore(); g.save(); g.strokeStyle = '#9aa0a8'; g.lineWidth = 2.5; chain(s.x0 - S.cam, FLOOR - 104, x, y); g.translate(x, y); g.strokeStyle = '#c8ccd4'; g.lineWidth = 4; g.beginPath(); g.arc(0, 6, 9, Math.PI * 1.1, Math.PI * 2.4); g.stroke(); }   // v5.9 the chain hook
    else if (s.kind === 'vent') { if (s.warn > 0) { g.fillStyle = 'rgba(255,120,40,' + (0.3 + 0.25 * Math.sin(S.t * 24)) + ')'; g.beginPath(); g.ellipse(x, FLOOR + 4, 30, 8, 0, 0, 7); g.fill(); } else { var gr2 = g.createLinearGradient(0, FLOOR, 0, FLOOR - 170); gr2.addColorStop(0, 'rgba(255,255,255,.9)'); gr2.addColorStop(1, 'rgba(220,220,230,0)'); g.fillStyle = gr2; g.fillRect(x - 26, FLOOR - 170, 52, 170); } }   // the glowing spot, then steam
    else if (s.kind === 'cage') { if (s.warn > 0) { g.fillStyle = 'rgba(0,0,0,' + (0.3 + 0.2 * Math.sin(S.t * 30)) + ')'; g.beginPath(); g.ellipse(x, FLOOR + 6, 34, 8, 0, 0, 7); g.fill(); } else { g.strokeStyle = '#7a7e86'; g.lineWidth = 4; for (var cb2 = -30; cb2 <= 30; cb2 += 12) seg(x + cb2, y - 130, x + cb2, y, '#7a7e86', 4); seg(x - 32, y - 130, x + 32, y - 130, '#5a5e66', 6); } }
    else if (s.kind === 'bag') { g.translate(x, y); g.rotate(s.spin * 0.3); g.fillStyle = '#b08a2a'; g.beginPath(); g.arc(0, 4, 13, 0, 7); g.fill(); g.fillRect(-5, -12, 10, 8); g.fillStyle = '#5a3a10'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('B', 0, 9); }   // a sack of Babylon gold
    else if (s.kind === 'wall') { g.fillStyle = 'rgba(70,74,82,.55)'; g.fillRect(x - 22, FLOOR - 120, 44, 120); g.strokeStyle = '#a0a6ae'; g.lineWidth = 2; for (var wq = 0; wq < 120; wq += 10) { g.beginPath(); g.moveTo(x - 22, FLOOR - 120 + wq); g.lineTo(x + 22, FLOOR - 110 + wq); g.moveTo(x + 22, FLOOR - 120 + wq); g.lineTo(x - 22, FLOOR - 110 + wq); g.stroke(); } seg(x - 22, FLOOR, x - 22, FLOOR - 124, '#6b4a2b', 5); seg(x + 22, FLOOR, x + 22, FLOOR - 124, '#6b4a2b', 5); }   // a chain-link wall
    else if (s.kind === 'wave') { g.fillStyle = 'rgba(200,160,90,.7)'; g.beginPath(); g.ellipse(x, FLOOR - 8, 22, 10, 0, Math.PI, 0); g.fill(); }
    g.restore();
  }
  function bar(x, y, w, h, p, col, label) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = '#333'; g.fillRect(x, y, w, h); g.fillStyle = col; g.fillRect(x, y, w * Math.max(0, Math.min(1, p)), h); if (label) { g.fillStyle = '#fff'; g.font = 'bold 13px sans-serif'; g.textAlign = 'left'; g.fillText(label, x, y - 5); } }
  function draw() {
    if (S.mode === 'roda') { rodaDraw(); return; }   // v5.4
    var sh = S.shake > 0 ? (Math.random() - 0.5) * 8 : 0; g.save(); g.translate(sh, 0);
    if (S.phase === 'zion') { drawZion(); g.restore(); return; }
    var cc = cineCam(); if (cc) { var ck = Math.min(1, Math.max(0, (cc.z - 1) / 0.5)), ccx = cc.x + (W / 2 - cc.x) * ck, ccy = cc.y + (H * 0.55 - cc.y) * ck; g.translate(ccx, ccy); g.scale(cc.z, cc.z); g.translate(-cc.x, -cc.y); }   // v5.5 the scene's camera
    drawBG();
    S.shots.forEach(drawShot);
    var t = S.t, h = S.heroes[0], figs = S.foes.concat(S.boss);
    if (S.senator && S.flagX != null) { var fx2 = S.flagX - S.cam; seg(fx2, FLOOR, fx2, FLOOR - 210, '#8a8a90', 4); var wv = Math.sin(S.t * 3) * 4; g.fillStyle = '#4a2a6a'; g.beginPath(); g.moveTo(fx2, FLOOR - 208); g.lineTo(fx2 + 92, FLOOR - 204 + wv); g.lineTo(fx2 + 92, FLOOR - 150 + wv); g.lineTo(fx2, FLOOR - 154); g.fill(); g.fillStyle = '#d4af37'; g.font = 'bold 30px Georgia, serif'; g.textAlign = 'center'; g.fillText('B', fx2 + 46, FLOOR - 168 + wv / 2); g.strokeStyle = '#d4af37'; g.lineWidth = 2; chain(fx2 + 12, FLOOR - 160 + wv / 2, fx2 + 80, FLOOR - 160 + wv / 2); }   // Babylon's own flag (made up), behind the Senator
    figs.forEach(function (o) { if (o.type === 'emperor') { drawEmperor(o); return; } var sk = foeSkin(o); if (o.flash > 0 && !o.freed) { sk.shirt = '#fff'; } drawRig(o.x - S.cam, FLOOR - (o.y || 0), o.face, foePose(o, t), sk); });
    S.heroes.slice().reverse().forEach(function (q) { if (!(q.hurtT > 0 && Math.floor(t * 20) % 2 && !q.down && !S.cine)) drawRig(q.x - S.cam, FLOOR - q.y, q.face, heroPose(q, t), heroSkin(q));
      if (S.two && !S.cine && !q.down) { g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillStyle = q.who === 'eugene' ? '#9fe870' : '#f2c14e'; g.fillText(q.who === 'eugene' ? 'P2 Eugene' : 'P1 Ras Randy', q.x - S.cam, FLOOR - q.y - 150 * (q.who === 'eugene' ? 1.08 : 1)); } });
    S.heroes.forEach(function (q) { if (q.lock > 0 && q.lockKind === 'tape') { var tx3 = q.x - S.cam; for (var tp = 0; tp < 4; tp++) seg(tx3 - 22, FLOOR - 30 - tp * 22, tx3 + 22, FLOOR - 40 - tp * 22, '#c8322a', 6); } else if (q.lock > 0) { var qx = q.x - S.cam; for (var cb3 = -30; cb3 <= 30; cb3 += 12) seg(qx + cb3, FLOOR - 140, qx + cb3, FLOOR, '#7a7e86', 4); seg(qx - 32, FLOOR - 140, qx + 32, FLOOR - 140, '#5a5e66', 6); } });   // v5.9 caged
    S.boss.forEach(function (b) { if (b.freed) return; var bx = b.x - S.cam, top = FLOOR - 150 * (b.sc || 1.3);
      if (b.shield) { g.strokeStyle = 'rgba(212,175,55,' + (0.5 + 0.3 * Math.sin(S.t * 6)) + ')'; g.lineWidth = 5; g.beginPath(); g.ellipse(bx, FLOOR - 80 * (b.sc || 1.3), 52, 92 * (b.sc || 1.3) / 1.3, 0, 0, 7); g.stroke(); }
      if (b.rage && !reduce) { g.fillStyle = 'rgba(200,40,30,' + (0.08 + 0.06 * Math.sin(S.t * 8)) + ')'; g.beginPath(); g.ellipse(bx, FLOOR - 70 * (b.sc || 1.3), 60, 100, 0, 0, 7); g.fill(); }
      S.fx.forEach(function (f) { if (f.k !== 'say' || f.id !== b.id) return; g.save(); g.globalAlpha = Math.min(1, f.t * 3); g.font = 'bold 16px Georgia, serif'; var tw = g.measureText(f.txt).width + 20, by = top - 34; g.fillStyle = 'rgba(14,10,20,.88)'; g.strokeStyle = '#c8322a'; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(bx - tw / 2, by - 20, tw, 30, 8); else g.rect(bx - tw / 2, by - 20, tw, 30); g.fill(); g.stroke(); g.fillStyle = '#ffdcd0'; g.textAlign = 'center'; g.fillText(f.txt, bx, by); g.restore(); }); });   // what the boss says
    S.heroes.forEach(function (h) {
    if (h.act && (h.act.mv === 'armada' || h.act.mv === 'compasso')) { var p = h.act.t / MOVES[h.act.mv].dur; g.strokeStyle = 'rgba(255,230,140,' + (0.6 * Math.sin(p * Math.PI)) + ')'; g.lineWidth = 6; g.beginPath(); g.arc(h.x - S.cam, FLOOR - (h.act.mv === 'armada' ? 100 : 40), MOVES[h.act.mv].reach * 0.8, Math.PI + p * 3, Math.PI + p * 3 + 2.2); g.stroke(); } });
    S.fx.forEach(function (f) {
      if (f.k === 'link') { g.strokeStyle = '#b8bec8'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(f.x - S.cam, FLOOR - f.y, 3, 6, f.r, 0, 7); g.stroke(); }
      if (f.k === 'txt') { g.globalAlpha = Math.min(1, f.t * 2); g.fillStyle = f.col; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 4; g.strokeText(f.txt, f.x - S.cam, FLOOR - f.y); g.fillText(f.txt, f.x - S.cam, FLOOR - f.y); g.globalAlpha = 1; }
      if (f.k === 'helmet') { g.save(); g.translate(f.x - S.cam, FLOOR - f.y); g.rotate(f.r); g.fillStyle = '#8a9098'; g.beginPath(); g.arc(0, 0, 16, Math.PI, 0); g.fill(); g.fillStyle = '#5a6068'; g.fillRect(-19, -2, 38, 5); g.restore(); }   // v5.5 the Babylon helmet flies off
      if (f.k === 'ring') { var r = (0.9 - f.t) * 900; g.strokeStyle = 'rgba(212,175,55,' + f.t + ')'; g.lineWidth = 10; g.beginPath(); g.arc(f.x - S.cam, FLOOR - 60, r, 0, 7); g.stroke(); g.strokeStyle = 'rgba(47,138,74,' + f.t + ')'; g.beginPath(); g.arc(f.x - S.cam, FLOOR - 60, r * 0.8, 0, 7); g.stroke(); }
    });
    g.restore();
    if (S.cine) { cineOverlay(); return; }   // v5.5: no HUD in a scene
    // HUD
    bar(16, 26, 240, 14, h.hp / h.max, h.hp / h.max > 0.3 ? '#4ac06a' : '#e04a3a', S.two ? 'P1 RAS RANDY' : 'RAS RANDY');
    if (S.two) { var e2 = S.heroes[1]; bar(16, 46, 240, 10, e2.hp / e2.max, e2.hp / e2.max > 0.3 ? '#4ac06a' : '#e04a3a', 'P2 EUGENE'); }
    bar(16, 62, 160, 10, S.axe / 100, S.axe >= 100 ? (Math.floor(S.t * 6) % 2 ? '#d4af37' : '#2f8a4a') : '#c8322a', S.axe >= 100 ? (S.two ? 'AXÉ! (Space or Enter / Axé)' : 'AXÉ! (Space / Axé)') : 'AXÉ');
    g.fillStyle = '#fff'; g.font = 'bold 16px sans-serif'; g.textAlign = 'center'; g.fillText('Stage ' + S.stage + (S.round > 1 ? ' · round ' + S.round : '') + ' · ' + S.st.name, W / 2, 24); g.fillText('Score ' + S.score + '   Time ' + Math.ceil(S.time) + '   Lives ' + S.lives + '   Freed ' + S.freed, W / 2, 46);
    var beatOn = onBeat(); g.fillStyle = beatOn ? '#ffd34d' : 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(W - 160, 30, beatOn ? 11 : 8, 0, 7); g.fill(); g.font = '12px sans-serif'; g.fillStyle = '#ddd'; g.textAlign = 'right'; g.fillText('berimbau', W - 176, 34);
    if (S.boss.length) { var b = S.boss.reduce(function (a, q) { return a + Math.max(0, q.hp); }, 0), m = S.boss.reduce(function (a, q) { return a + q.max; }, 0); bar(W - 276, 80, 240, 12, b / m, '#9aa0a8', S.bossName); }
    var gh = S.heroes.filter(function (q) { return q.grabbed.length; })[0]; if (gh) banner((S.two ? heroName(gh) + ' grabbed! ' : 'Grabbed! ') + 'Shake ◀ ▶ to get free', 0.5, '#fff');
    if (S.phase === 'intro' && !S.cine) banner('Stage ' + S.stage + ' · ' + S.st.name, 1, '#f2c14e', (S.dir > 0 ? 'Go right →' : '← Go left') + (S.st.boss === 'fencer' ? '   Home to the new land: keep Babylon from fencing in the gardens' : '   Free everyone Babylon has chained'));
    if (S.bossIn > 0 && S.boss.length) { var bt2 = S.boss[0].type, SC2 = SCHEME[bt2]; banner(S.bossName, 1, '#e8e8e8', SC2 ? 'His plan: ' + SC2.plan : BOSS[bt2].tip);   // v5.9 what he wants, then how to beat him
      if (SC2) { g.fillStyle = 'rgba(10,14,26,.72)'; g.fillRect(0, H * 0.3 + 96, W, 30); g.font = '15px sans-serif'; g.fillStyle = '#f2c14e'; g.textAlign = 'center'; g.fillText(BOSS[bt2].tip, W / 2, H * 0.3 + 116); } }
    if (S.phase === 'clear') banner(S.st.name + ' is free!', 1, '#9fe870', 'Bonus ' + S.clearBonus);
    var dh = S.heroes.filter(function (q) { return q.down; }); if (dh.length) banner(S.lives > 0 || dh.length < S.heroes.length ? 'Get up, ' + (dh.length > 1 ? 'crew' : heroName(dh[0])) + '!' : 'Game over', 1, '#fff');
    drawCaption(112);   // v5.4: what the word means
  }
  function banner(t, a, col, sub) { g.fillStyle = 'rgba(10,14,26,.72)'; g.fillRect(0, H * 0.3, W, sub ? 96 : 64); g.fillStyle = col; g.font = 'bold 34px Georgia, serif'; g.textAlign = 'center'; g.fillText(t, W / 2, H * 0.3 + 44); if (sub) { g.font = '18px sans-serif'; g.fillStyle = '#e8e2d0'; g.fillText(sub, W / 2, H * 0.3 + 78); } }
  function drawZion() {   // the ending: Zion is home, a roda on the new lava at sunset, with the crack gardens and everyone freed playing
    sunsetSky(g, W, 330, W * 0.62); for (var lb = 0; lb < 9; lb++) lavaLobe(g, 40 + lb * 115, 372 + (lb % 2) * 8, 150 + hash(lb) * 60, 30 + hash(lb + 4) * 22);
    g.fillStyle = '#2e3036'; g.fillRect(0, 372, W, H - 372); for (var cb = 0; cb < 4; cb++) cropBed(g, 120 + cb * 240, 392 + (cb % 2) * 6);
    for (var fn = 0; fn < 14; fn++) fern(g, 30 + fn * 70 + hash(fn) * 30, 380 + hash(fn + 2) * 120, 0.9 + hash(fn + 3) * 0.6, hash(fn + 5) < 0.2);
    [[90, 372], [880, 368]].forEach(function (pp) { seg(pp[0], pp[1], pp[0] + 4, pp[1] - 70, '#6a4a2a', 6); for (var f = 0; f < 6; f++) { var a = f / 6 * Math.PI * 2; seg(pp[0] + 4, pp[1] - 70, pp[0] + 4 + Math.cos(a) * 30, pp[1] - 70 + Math.sin(a) * 12 + 8, '#2f7a3a', 5); } });   // young niu, planted on the new land
    if (!S.people.length) for (var k = 0; k < 12; k++) S.people.push({ a: k / 12 * Math.PI * 2, ph: Math.random() * 6, skin: SKIN_FREE[k % 6], shirt: SHIRT_FREE[(k + 2) % 6] });
    S.people.forEach(function (q) { var x = W / 2 + Math.cos(q.a) * 300, y = 440 + Math.sin(q.a) * 50, s2 = Math.sin(q.ph * 4); drawRig(x, y, Math.cos(q.a) > 0 ? -1 : 1, pose(54, 0.05, 0.3 * s2, 0.5, -0.3 * s2, 0.5, 2.6, 0.6, -2.6, -0.6), { skin: q.skin, skinB: q.skin, shirt: q.shirt, shirtB: q.shirt, pants: '#efe9d8', pantsB: '#d8d0bc', feet: '#2a2a2a', sc: 0.8 }); });
    drawRig(W / 2, 450, 1, heroPose(S.hero, S.t), RANDY); if (S.two) drawRig(W / 2 - 90, 450, 1, heroPose(S.heroes[1], S.t + 0.3), EUGENE);
    seg(W / 2 + 40, 300, W / 2 + 46, 430, '#7a5a2a', 4); g.fillStyle = '#c89a4a'; g.beginPath(); g.arc(W / 2 + 44, 410, 12, 0, 7); g.fill();   // the berimbau
    g.fillStyle = '#fff6e0'; g.strokeStyle = 'rgba(20,20,40,.55)'; g.lineWidth = 5; g.font = 'bold 40px Georgia, serif'; g.textAlign = 'center'; g.strokeText('Babylon fall! Everyone is free.', W / 2, 70); g.fillText('Babylon fall! Everyone is free.', W / 2, 70);
    g.save(); g.font = 'italic 19px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, H - 46, W, 46); g.fillStyle = '#f6efdc'; g.fillText(typed(NARR.win, S.t), W / 2, H - 17); g.restore();   // v5.5 the narrator
    g.font = '20px sans-serif'; g.strokeText('Zion: home on the new land. The roda plays on. Score ' + S.score + ' · freed ' + S.freed, W / 2, 104); g.fillText('Zion: home on the new land. The roda plays on. Score ' + S.score + ' · freed ' + S.freed, W / 2, 104);
  }

  /* ---------- v5.4 the words: what each capoeira word means, shown in the game the first times it comes up ---------- */
  var WORDS = {
    ginga: ['Ginga', 'the rocking step. Every move grows out of it'],
    negativa: ['Negativa', 'drop low to one side, under a high kick'],
    resistencia: ['Resistência', '"resistance": sit back low and lean out of a kick'],
    au: ['Aú', 'the cartwheel: hands down, feet over'],
    bananeira: ['Bananeira', '"banana tree": the handstand'],
    rasteira: ['Rasteira', 'the sweep, low at the feet'],
    compasso: ['Meia lua de compasso', '"half moon of the compass": a low spinning kick, hands down'],
    armada: ['Armada', 'a high spinning kick'],
    martelo: ['Martelo', '"hammer": a kick from the side'],
    ponteira: ['Ponteira', '"tip": a quick front kick, toes first'],
    bencao: ['Bênção', '"blessing": a straight push kick with the sole'],
    meialua: ['Meia lua de frente', '"half moon, in front": the straight leg sweeps across'],
    chapa: ['Chapa giratória', '"turning plate": turn your back, push out with the sole'],
    queixada: ['Queixada', '"jaw": a crescent kick, stepping outside'],
    morcego: ['Vôo do morcego', '"flight of the bat": a kick in the air'],
    role: ['Rolê', 'a low roll along the floor'],
    macaquinho: ['Macaquinho', '"little monkey": a back flip away, one hand down'],
    aquecimento: ['Aquecimento', 'the warm-up'],
    jogo: ['Jogo', '"game": two people playing in the roda'],
    roda: ['Roda', 'the circle where capoeira is played'],
    axe: ['Axé', 'good energy, the spirit of the roda'],
    ie: ['Iê!', 'the call that opens and closes the roda'],
    berimbau: ['Berimbau', 'the one-string bow that sets the rhythm'] };
  var WORD_ORDER = ['ginga', 'negativa', 'resistencia', 'au', 'bananeira', 'rasteira', 'compasso', 'armada', 'martelo', 'ponteira', 'bencao', 'meialua', 'chapa', 'queixada', 'morcego', 'role', 'macaquinho', 'aquecimento', 'jogo', 'roda', 'axe', 'ie', 'berimbau'];
  function meaning(w) { var o = WORDS[w]; return o ? o[0] + ': ' + o[1] : ''; }
  function teach(w, force) {   // the caption under the HUD: each word's meaning, the first 3 times it comes up (always in the roda)
    if (!S || !WORDS[w]) return; P.words = P.words || {}; var n = P.words[w] | 0;
    if (!force && n >= 3) return; if (n < 3) { P.words[w] = n + 1; changed(); }
    S.cap = { w: w, t: force ? 2.4 : 2.8 }; say(meaning(w));
  }
  function drawCaption(y) {
    var c = S.cap; if (!c || c.t <= 0 || !WORDS[c.w]) return; var o = WORDS[c.w]; g.save(); g.globalAlpha = Math.min(1, c.t * 2.5);
    g.font = 'bold 22px Georgia, serif'; var w1 = g.measureText(o[0]).width || o[0].length * 12; g.font = '17px sans-serif'; var w2 = g.measureText(' · ' + o[1]).width || o[1].length * 8;
    var tw = w1 + w2, x0 = W / 2 - tw / 2; g.fillStyle = 'rgba(10,14,26,.78)'; g.fillRect(x0 - 14, y - 26, tw + 28, 38);
    g.textAlign = 'left'; g.font = 'bold 22px Georgia, serif'; g.fillStyle = '#f2c14e'; g.fillText(o[0], x0, y); g.font = '17px sans-serif'; g.fillStyle = '#f6efdc'; g.fillText(' · ' + o[1], x0 + w1, y); g.restore();
  }

  /* ---------- v5.4 the roda with Ras Randy: he calls, you answer, you counter, he answers back, on the berimbau (like the hula) ---------- */
  var RODA_EX = [['armada', 'negativa'], ['bencao', 'resistencia'], ['rasteira', 'au'], ['compasso', 'negativa'], ['queixada', 'resistencia'], ['martelo', 'negativa'], ['rasteira', 'au'], ['bencao', 'resistencia']];   // his attack, your answer
  var RODA_CT = [['rasteira', 'au'], ['compasso', 'negativa']];   // your counter, how he gets out of it
  var RODA_BTN = [['ginga', 'Ginga', '◀ ▶'], ['negativa', 'Negativa', '▼'], ['resistencia', 'Resistência', 'Q'], ['au', 'Aú', '▲'], ['bananeira', 'Bananeira', 'E'], ['rasteira', 'Rasteira', 'Kick'], ['compasso', 'Meia lua', 'Spin']];
  var RODA_KEY = { ArrowLeft: 'ginga', ArrowRight: 'ginga', KeyA: 'ginga', KeyD: 'ginga', Digit1: 'ginga', ArrowDown: 'negativa', KeyS: 'negativa', Digit2: 'negativa', KeyQ: 'resistencia', Digit3: 'resistencia',
    ArrowUp: 'au', KeyW: 'au', Digit4: 'au', KeyE: 'bananeira', Digit5: 'bananeira', KeyJ: 'rasteira', KeyZ: 'rasteira', Digit6: 'rasteira', KeyK: 'compasso', KeyX: 'compasso', Digit7: 'compasso' };
  var RODA_PAD = [[14, 'ginga'], [15, 'ginga'], [13, 'negativa'], [12, 'au'], [2, 'resistencia'], [3, 'bananeira'], [0, 'rasteira'], [1, 'compasso']];
  var LANE_T = 3, HITX = 150, LANE_Y = 104, RF = 404;
  var YOU = { skin: '#a86c44', skinB: '#8d5a3b', shirt: '#2f8a4a', shirtB: '#256e3b', pants: '#f4f1e8', pantsB: '#d8d3c4', feet: '#3a2a1a',
    head: function (hx, hy) { g.fillStyle = '#2b1d12'; g.beginPath(); g.arc(hx - 1, hy - 3, 12, Math.PI, 0); g.fill(); } };
  function rodaStart() {
    var d = P.diff in DIFF ? P.diff : 'normal', sp = d === 'easy' ? 3 : 2, n = d === 'easy' ? 6 : d === 'hard' ? 10 : 8, b = 8, items = [];
    var add = function (k, w, x) { var it = { k: k, w: w, at: b * BEAT, res: null }; if (k === 'call') it.a = x; if (k === 'counter') it.esc = x; items.push(it); return it; };
    items.push({ k: 'banner', w: 'aquecimento', at: 2 * BEAT, txt: 'Aquecimento · the warm-up', sub: 'Do what Ras Randy does, on the beat' });
    ['ginga', 'ginga', 'ginga', 'ginga', 'negativa', 'resistencia', 'au', 'bananeira', 'rasteira'].forEach(function (w) { add('warm', w); b += w === 'ginga' ? 2 : sp + 1; });
    b += 2; items.push({ k: 'banner', w: 'jogo', at: b * BEAT, txt: 'Jogo · the game', sub: 'Ras Randy kicks, you answer. Then you kick, he answers.' }); b += 6;
    for (var i = 0; i < n; i++) { var ex = RODA_EX[i % RODA_EX.length], ct = RODA_CT[i % RODA_CT.length]; add('call', ex[1], ex[0]); b += sp; add('counter', ct[0], ct[1]); b += sp + 2; }
    add('warm', 'bananeira'); b += 4; items.push({ k: 'banner', w: 'ie', at: b * BEAT, txt: 'Iê!', sub: 'The roda closes', end: true });
    S = { mode: 'roda', phase: 'roda', diff: DIFF[d], dname: d, t: 0, fx: [], hero: newHero(), cap: null, paused: false,
      R: { now: 0, items: items, pts: 0, max: 0, mnext: 0, mstep: 0, randy: { x: W / 2 + 120, face: -1, act: null, hurt: 0 }, you: { x: W / 2 - 120, face: 1, act: null, hurt: 0 }, bubble: null, banner: null, streak: 0, last: '', seen: {}, done: false, pad: {} } };
    S.R.max = items.filter(function (it) { return it.k === 'warm' || it.k === 'call' || it.k === 'counter'; }).length * 3;
    P.roda = P.roda || {}; P.roda.plays = (P.roda.plays | 0) + 1; changed(); say('The roda with Ras Randy. Aquecimento, the warm-up: do what he does, on the beat.');
  }
  function rodaDur(w) { return w === 'au' ? 0.62 : w === 'bananeira' ? 1.3 : w === 'negativa' || w === 'resistencia' ? 0.95 : w === 'ginga' ? BEAT * 2 : MOVES[w] ? MOVES[w].dur : 0.5; }
  function rodaAct(f, w, t0) { f.act = { w: w, t0: t0 == null ? S.R.now : t0, dur: rodaDur(w) }; }
  function rodaNext() { var R = S.R; for (var i = 0; i < R.items.length; i++) { var it = R.items[i]; if (it.res == null && it.w && (it.k === 'warm' || it.k === 'call' || it.k === 'counter') && it.at > R.now - 0.45) return it; } return null; }
  function rodaInput(w) {
    if (!S || S.mode !== 'roda' || S.paused || panel || S.R.done) return; var R = S.R; rodaAct(R.you, w); sfx('au');
    var best = null, bd = 9; R.items.forEach(function (it) { if (it.res != null || !(it.k === 'warm' || it.k === 'call' || it.k === 'counter')) return; var dd = Math.abs(it.at - R.now); if (dd < bd) { bd = dd; best = it; } });
    if (!best || bd > 0.45) { teach(w, true); return; }   // between prompts: you can still play any move, and learn its name
    var right = best.w === w || (best.w === 'ginga' && w === 'ginga');
    if (!right) { best.res = 'wrong'; best.got = w; R.streak = 0; rodaMiss(best); return; }
    var q = bd <= 0.13 ? 'perfect' : bd <= 0.3 ? 'good' : 'late'; if (q === 'late') q = 'good';
    best.res = q; R.pts += q === 'perfect' ? 3 : 2; R.streak++; R.seen[w] = 1; teach(w, true);
    rodaPop(R.you.x, 168, q === 'perfect' ? 'Perfect! ' + WORDS[w][0] : 'Good · ' + WORDS[w][0], q === 'perfect' ? '#ffd34d' : '#9fe870'); sfx(q === 'perfect' ? 'free' : 'hit');
    if (best.k === 'counter') { rodaAct(R.randy, best.esc, R.now + 0.05); rodaPop(R.randy.x, 168, 'Ras Randy: ' + WORDS[best.esc][0] + '!', '#f6efdc'); }
  }
  function rodaMiss(it) {
    var R = S.R; if (it.k === 'call') { R.you.hurt = 0.55; rodaPop(R.you.x, 168, 'Next time: ' + WORDS[it.w][0] + ' (' + rodaKeyOf(it.w) + ')', '#ffb3a0'); }
    else rodaPop(R.you.x, 168, 'That one is ' + WORDS[it.w][0] + ' (' + rodaKeyOf(it.w) + ')', '#ffb3a0');
    if (it.k === 'counter') rodaAct(R.randy, 'ginga');
    teach(it.w, true);
  }
  function rodaKeyOf(w) { for (var i = 0; i < RODA_BTN.length; i++) if (RODA_BTN[i][0] === w) return RODA_BTN[i][2]; return ''; }
  function rodaPop(x, y, txt, col) { S.fx.push({ k: 'rtxt', x: x, y: y, t: 1.3, txt: txt, col: col }); }
  function rodaUpdate(dt) {
    var R = S.R; R.now += dt; S.t += dt; if (S.cap) S.cap.t -= dt;
    S.fx.forEach(function (f) { f.t -= dt; f.y += dt * 18; }); S.fx = S.fx.filter(function (f) { return f.t > 0; });
    R.you.hurt = Math.max(0, R.you.hurt - dt);
    // the berimbau, scheduled on the audio clock from the roda's own clock (so a pause stops it and the beat stays on the prompts)
    var a = AC(); while (R.mnext < R.now + 0.12) { var k = PATTERN[R.mstep % 8]; if (a && R.mnext >= R.now - 0.05) { var at = a.currentTime + Math.max(0, R.mnext - R.now); if (k) berimbau(at, k); berimbau(at, 'cax'); } R.mstep++; R.mnext += BEAT / 2; }
    // a gamepad: its own buttons in the roda
    var pads = navigator.getGamepads ? navigator.getGamepads() : [], pd = null; for (var i = 0; pads && i < pads.length; i++) if (pads[i]) { pd = pads[i]; break; }
    if (pd) { RODA_PAD.forEach(function (m) { var on = !!(pd.buttons[m[0]] && pd.buttons[m[0]].pressed); if (on && !R.pad[m[0]]) rodaInput(m[1]); R.pad[m[0]] = on; }); if (pd.buttons[9] && pd.buttons[9].pressed && !padWas.start) togglePause(); padWas.start = !!(pd.buttons[9] && pd.buttons[9].pressed); }
    R.items.forEach(function (it) {
      if (it.k === 'banner') { if (!it.shown && R.now >= it.at) { it.shown = true; R.banner = { txt: it.txt, sub: it.sub, t: 2.2 }; teach(it.w, true); if (it.end) rodaEnd(); } return; }
      // Ras Randy leads: the warm-up move on its beat, the attack landing on its beat (shown a beat before), and his call above him
      if (it.k === 'warm' && !it.led && R.now >= it.at - 0.12) { it.led = true; rodaAct(R.randy, it.w, it.at - 0.12); if (it.w !== 'ginga' || !R.ging) { teach(it.w, true); R.ging = true; } }
      if (it.k === 'call' && !it.called && R.now >= it.at - BEAT * 1.5) { it.called = true; R.bubble = { txt: WORDS[it.a][0] + '!', t: BEAT * 1.6 }; teach(it.a, true); }
      if (it.k === 'call' && !it.led && R.now >= it.at - 0.22) { it.led = true; rodaAct(R.randy, it.a, it.at - 0.22); }
      if (it.k === 'counter' && !it.called && R.now >= it.at - BEAT * 1.5) { it.called = true; R.bubble = { txt: 'Your turn! ' + WORDS[it.w][0], t: BEAT * 1.6 }; }
      if (it.res == null && it.w && R.now > it.at + 0.45) { it.res = 'miss'; R.streak = 0; rodaMiss(it); }
    });
    if (R.bubble) { R.bubble.t -= dt; if (R.bubble.t <= 0) R.bubble = null; }
    if (R.banner) { R.banner.t -= dt; if (R.banner.t <= 0) R.banner = null; }
    if (R.done && !panel && R.now > R.doneAt + 1.8) showPanel('rodaEnd');
  }
  function rodaEnd() {
    var R = S.R; if (R.done) return; R.done = true; R.doneAt = R.now; var pct = R.max ? Math.round(R.pts / R.max * 100) : 0, stars = pct >= 85 ? 3 : pct >= 60 ? 2 : 1;
    R.pct = pct; R.stars = stars; var Q = P.roda; if (pct > (Q.best | 0)) Q.best = pct; if (stars > (Q.stars | 0)) Q.stars = stars; Q.done = (Q.done | 0) + 1; sfx('clear');
    if (!P.paid.roda1) { P.paid.roda1 = 1; if (opts.onReward) try { opts.onReward(10, 'The roda with Ras Randy: first jogo'); } catch (e) { } }
    if (stars === 3 && !P.paid.roda3) { P.paid.roda3 = 1; if (opts.onReward) try { opts.onReward(10, 'The roda with Ras Randy: full axé'); } catch (e) { } }
    changed(); say('Iê! The roda closes. Axé ' + pct + ' percent.');
  }
  function rodaPose(f, t) {
    if (f.hurt > 0) return pose(54, -0.45, 0.4, 0.4, -0.3, 0.5, 1.8, 0.4, 2.2, 0.3);
    var a = f.act, R = S.R, p = a ? (R.now - a.t0) / a.dur : 1, ph = R.now * Math.PI * 2 / (BEAT * 2), s = Math.sin(ph);
    var ginga = pose(52 + 2 * Math.abs(s), 0.14, 0.45 + 0.28 * s, 0.55, -0.45 + 0.28 * s, 0.6, 2.2 + 0.35 * s, 1.25, -0.6 - 0.3 * s, 0.4);
    if (!a || p < 0 || p >= 1 || a.w === 'ginga') return ginga;
    if (a.w === 'negativa') return pose(22, -0.7, 1.2, 0.1, 0.8, 2.35, 2.7, 1.5, -0.1, 0.05);
    if (a.w === 'resistencia') return pose(26, -0.15, 1.5, 2.6, 0.6, 2.1, 2.7, 1.7, -0.4, -0.1);   // sit back low on both feet, a hand on the floor behind, the other guarding the face
    if (a.w === 'bananeira') return pose(37, 0.05 * Math.sin(R.now * 3), 0.2, 0.15, -0.3, 0.6, 2.95, 0, 3.33, 0, Math.PI * Math.max(0, Math.min(1, p / 0.18, (1 - p) / 0.18)));   // up on the hands, feet to the sky
    if (a.w === 'au') return pose(50, 0, 0.9, 0.05, -0.9, 0.05, 3.0, 0.1, -3.0, -0.1, f.face * p * Math.PI * 2);
    if (MOVES[a.w]) return heroPose({ act: { mv: a.w, t: p * MOVES[a.w].dur }, grabbed: [], hurtT: 0, down: 0 }, t);
    return ginga;
  }
  function rodaX(f) { var a = f.act, p = a ? (S.R.now - a.t0) / a.dur : 1; if (a && a.w === 'au' && p >= 0 && p < 1) return f.x - f.face * 70 * Math.sin(Math.PI * p); if (a && a.w === 'resistencia' && p >= 0 && p < 1) return f.x - f.face * 18; return f.x; }
  function rodaY(f) { var a = f.act, p = a ? (S.R.now - a.t0) / a.dur : 1; return a && a.w === 'au' && p >= 0 && p < 1 ? 20 * Math.sin(Math.PI * p) : 0; }   // the aú lifts off the floor
  function rodaDraw() {
    var R = S.R, t = S.t, i;
    var gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3e2a1c'); gr.addColorStop(1, '#1c140e'); g.fillStyle = gr; g.fillRect(0, 0, W, H);   // the roda hall, lamplight on wood
    g.fillStyle = '#6a4a2e'; g.fillRect(0, RF - 100, W, H - RF + 100); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * 90, RF - 100); g.lineTo(i * 90 - 80, H); g.stroke(); }
    g.strokeStyle = 'rgba(242,193,78,.5)'; g.lineWidth = 4; g.beginPath(); g.ellipse(W / 2, RF + 10, 330, 52, 0, 0, 7); g.stroke();   // the circle
    for (i = 0; i < 9; i++) { var ax = W / 2 - 300 + i * 75, cl = Math.sin(R.now * Math.PI * 2 / BEAT + i) > 0.6; g.globalAlpha = 0.85; drawRig(ax, RF - 86, i < 4 ? 1 : -1, pose(54, 0.05, 0.15, 0.4, -0.15, 0.4, cl ? 2.4 : 2.0, cl ? 1.9 : 1.2, cl ? -2.4 : -2.0, cl ? -1.9 : -1.2), { skin: SKIN_FREE[i % 6], skinB: SKIN_FREE[i % 6], shirt: SHIRT_FREE[(i + 1) % 6], shirtB: SHIRT_FREE[(i + 1) % 6], pants: '#efe9d8', pantsB: '#d8d0bc', feet: '#2a2a2a', sc: 0.55 }); g.globalAlpha = 1; }
    seg(W / 2 + 4, RF - 190, W / 2 + 10, RF - 96, '#7a5a2a', 4); g.fillStyle = '#c89a4a'; g.beginPath(); g.arc(W / 2 + 8, RF - 110, 9, 0, 7); g.fill();   // the berimbau, behind the players
    [R.you, R.randy].forEach(function (f) { drawRig(rodaX(f), RF - rodaY(f), f.face, rodaPose(f, t), f === R.randy ? RANDY : YOU); });
    g.font = 'bold 14px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#d9cfb8'; g.fillText('You', R.you.x, RF + 26); g.fillText('Ras Randy', R.randy.x, RF + 26);
    if (R.bubble) { var bx = R.randy.x + 40, by = RF - 190; g.font = 'bold 22px Georgia, serif'; var bw = (g.measureText(R.bubble.txt).width || R.bubble.txt.length * 12) + 28; g.fillStyle = '#fff6e0'; g.fillRect(bx - bw / 2, by - 28, bw, 40); g.fillStyle = '#2a1d12'; g.fillText(R.bubble.txt, bx, by); }
    S.fx.forEach(function (f) { if (f.k !== 'rtxt') return; g.globalAlpha = Math.min(1, f.t * 2); g.fillStyle = f.col; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 4; g.strokeText(f.txt, f.x, RF - f.y); g.fillText(f.txt, f.x, RF - f.y); g.globalAlpha = 1; });
    // the lane: each move slides to the ring; play it as it reaches the ring
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(20, LANE_Y - 26, W - 40, 52); var on = ((R.now % BEAT) + BEAT) % BEAT < 0.11 || ((R.now % BEAT) + BEAT) % BEAT > BEAT - 0.11;
    g.strokeStyle = on ? '#ffd34d' : '#d4af37'; g.lineWidth = on ? 5 : 3; g.beginPath(); g.arc(HITX, LANE_Y, 24, 0, 7); g.stroke();
    var nx = rodaNext();
    R.items.forEach(function (it) {
      if (!it.w || it.k === 'banner') return; var dd = it.at - R.now; if (dd > LANE_T || dd < -0.6) return; if (it.res && it.res !== 'miss' && it.res !== 'wrong' && dd < -0.15) return;
      var x = HITX + dd / LANE_T * (W - HITX - 60), lab = WORDS[it.w][0], key = rodaKeyOf(it.w); g.font = 'bold 17px sans-serif'; var lw = (g.measureText(lab).width || lab.length * 9) + 44;
      g.fillStyle = it.res === 'miss' || it.res === 'wrong' ? 'rgba(160,80,70,.8)' : it.k === 'counter' ? '#c8642a' : it.k === 'call' ? '#2f8a4a' : '#b8952e'; g.fillRect(x - lw / 2, LANE_Y - 18, lw, 36);
      if (it === nx && S.dname !== 'hard') { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x - lw / 2, LANE_Y - 18, lw, 36); }
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(lab + '  ' + key, x, LANE_Y + 6);
    });
    g.textAlign = 'left'; g.font = 'bold 16px sans-serif'; g.fillStyle = '#f2c14e'; g.fillText('The roda with Ras Randy', 24, 34);
    bar(W - 260, 22, 220, 12, R.max ? R.pts / R.max : 0, '#d4af37', 'AXÉ');
    if (R.streak >= 3) { g.textAlign = 'right'; g.fillStyle = '#9fe870'; g.font = 'bold 14px sans-serif'; g.fillText(R.streak + ' in a row', W - 40, 60); }
    drawCaption(166);
    if (R.banner) banner(R.banner.txt, 1, '#f2c14e', R.banner.sub);
    if (ui.rb) ui.rb.querySelectorAll('button').forEach(function (b) { var due = nx && S.dname !== 'hard' && nx.at - R.now < 1.2 && b.getAttribute('data-word') === nx.w; if (b._due !== due) { b._due = due; b.classList[due ? 'add' : 'remove']('due'); } });
  }
  function rodaButtons() {   // big word buttons for touch and mouse; the keys are shown on each
    ui.rb = el('div', { class: 'akf-rbar', role: 'group', 'aria-label': 'Capoeira moves' });
    RODA_BTN.forEach(function (o) { var b = el('button', { type: 'button', 'data-word': o[0], 'aria-label': WORDS[o[0]][0] + ', ' + WORDS[o[0]][1] }); b.appendChild(el('span', { class: 'w' }, o[1])); b.appendChild(el('span', { class: 'k' }, o[2]));
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); rodaInput(o[0]); }); b.addEventListener('click', function (e) { if (e.detail === 0) rodaInput(o[0]); }); ui.rb.appendChild(b); });
    root.appendChild(ui.rb); ui.rb.style.display = 'none';
  }

  /* ---------- v5.5 the cinema: 70s kung fu film style scenes with a narrator, and the Axé is the parafuso (the tornado kick) ---------- */
  var NARR = {
    stage: ['Pāhoa. Puna Street. One man, one berimbau... and a gate full of chains. His name: Ras Randy.',
      'The Iron Works. Babylon forges chains here day and night. Tonight... the fire goes out.',
      'The Cane Road. Long fields, hot sun, a lookout on every hill. Keep the ginga moving.',
      'Babylon Jail. Every cell holds a story. Every lock... is about to open.',
      'The Tower of Babylon. Built high to look down on everyone. Ras Randy looks up... and climbs.',
      'Home. New lava, new gardens, and one last fence. The new land belongs to everyone.'],
    boss: { chainmaster: 'The Chainmaster. He hoards every chain in Babylon... and he wants one more. His hook never misses... or so he says.',   // v5.9 more sinister
      overseer: 'The Iron Overseer. Behind that helm, the furnace never cools. Every vent in the floor answers to him.',
      twins: 'The Twin Wardens. One in white, one in black. They never fight fair... they come from both sides.',
      jailer: 'The Jailer. Every key in Babylon on one ring, and a cage for anyone who dances. Keep moving.',
      senator: 'The Jailer was just following orders. Here comes the man who gives them. Senator Goldsmile. Big smile... bigger promises... and miles of red tape.',
      general: 'The Fencer falls... but on the hill, a marble statue steps down from its plinth. The Marble General. One raised hand... and his soldiers march.',
      baron: 'The Babylon Baron. He buys guards, he buys fences... and he thinks he can buy your Axé.',
      fencer: 'The Chain Fencer. He wants to wall in the new land and sell it back to everyone. The new land says no.',
      emperor: 'The Baron was only a servant. Behind the Tower... the real power of Babylon rises. The Bronze Emperor. He never blinks... he never bends.' },
    clear: ['The chains fall. The drum plays again.', 'Free! And the roda grows by one more.', 'Babylon loses another link.'],
    axe: ['Axé! The berimbau calls... and Ras Randy answers with the parafuso: the tornado kick!', 'The roda opens. One leap, one turn... the parafuso!', 'Full axé! Ras Randy spins into the air: the parafuso!'],
    win: 'And so Babylon fell... not to anger, but to rhythm. In Zion, the roda plays on.' };
  WORDS.parafuso = ['Parafuso', '"screw": the tornado kick, a jump with a full turn in the air'];
  if (WORD_ORDER.indexOf('parafuso') < 0) WORD_ORDER.splice(WORD_ORDER.indexOf('morcego') + 1, 0, 'parafuso');
  var cineOn = true;   // tests switch it off
  function narrate(line) {   // the narrator: a subtitle always; a deep, slow voice too when the game's voices are on
    if (!opts.voices || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(line.replace(/\.\.\./g, ',')); u.rate = 0.9; u.pitch = 0.55; u.volume = 1; speechSynthesis.speak(u); } catch (e) { }
  }
  function hush() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { } }
  function cine(kind, o) {
    if (!cineOn || !S) { if (kind === 'axe') roda(); return; }
    var c = { k: kind, t: 0, dur: { title: 4.6, boss: 3.6, clear: 3.4, axe: 2.6 }[kind] || 3, line: '', hit: false };
    Object.keys(o || {}).forEach(function (k) { c[k] = o[k]; });
    if (reduce && !S.net) c.dur *= 0.85;   // online both games keep the same scene length
    S.cine = c; narrate(c.line); say(c.line);
  }
  function cineAxe() {   // full Axé: Ras Randy leaps into the parafuso and lands it on a Babylon helmet
    var h = S.hero, tgt = null, best = 1e9;
    S.boss.concat(S.foes).forEach(function (o) { if (o.freed || o.gone) return; var d = Math.abs(o.x - h.x) + (o.boss ? -200 : 0); if (Math.abs(o.x - h.x) < W && d < best) { best = d; tgt = o; } });
    S.axe = 0; h.act = null; h.crouch = false; h.air = false; h.y = 0;
    var face = tgt ? (tgt.x >= h.x ? 1 : -1) : h.face; h.face = face;
    var land = tgt ? tgt.x - face * (tgt.boss ? 70 : 50) : h.x + face * 120;
    cine('axe', { line: NARR.axe[(R() * NARR.axe.length) | 0], tgt: tgt, x0: h.x, x1: land, face: face, h: h });
    teach('parafuso', true); sfx('axe');
  }
  function cineUpdate(dt) {   // returns true while a scene holds the game
    var c = S.cine; if (!c) return false; c.t += dt;
    var skip = c.t > 0.5 && (edge.k || edge.s || edge.u || edge.x || edge.d || edge.l || edge.r);
    if (c.k === 'axe') {
      var h = c.h || S.hero, p = Math.min(1, c.t / c.dur), hitAt = 0.55; S.hero = h;
      if (skip && !c.hit) p = hitAt;
      h.paraf = p; h.x = c.x0 + (c.x1 - c.x0) * Math.max(0, Math.min(1, (p - 0.2) / 0.45));
      h.y = p > 0.25 && p < 0.78 ? dsin(Math.PI * (p - 0.25) / 0.53) * 150 : 0;
      var spin = Math.max(0, (p - 0.25) / 0.4) * Math.PI * 3; h.face = dcos(spin) >= 0 ? c.face : -c.face; if (p >= hitAt) h.face = c.face;
      if (!c.hit && p >= hitAt) {
        c.hit = true; S.hero = h; roda(); if (!reduce) S.shake = 0.35; sfx('hit');
        var t = c.tgt, hx = t ? t.x : h.x + c.face * 60, hy = t ? 120 * (t.boss ? (t.sc || 1.3) : 1) + 10 : 130;
        S.fx.push({ k: 'helmet', x: hx, y: hy, vx: c.face * 160, vy: 420, r: 0, t: 1.6 }); S.fx.push({ k: 'stamp', txt: 'PARAFUSO!', t: 1.1 });
        pop(hx, hy + 40, 'Clang!', '#ffd34d');
      }
      if (skip) c.t = Math.max(c.t, c.dur);
    } else if (skip) c.t = c.dur;
    if (c.t >= c.dur) {
      S.cine = null; hush(); var hh = c.h || S.hero; if (c.k === 'axe') { hh.paraf = 0; hh.y = 0; hh.air = false; hh.face = c.face; hh.hurtT = Math.max(hh.hurtT, 0.6); }
      if (c.k === 'title' && S.phase === 'intro') { S.phase = 'play'; S.t = 0; }
      if (c.k === 'boss') S.bossIn = 0;
      if (c.k === 'clear' && S.phase === 'clear') { S.t = 99; }
    }
    if (S.heroes) S.hero = S.heroes[0];
    return true;
  }
  function paraPose(p) {
    if (p < 0.25) { var k = p / 0.25; return pose(52 - 14 * k, 0.15 + 0.2 * k, 0.6 + 0.4 * k, 0.8 + 0.6 * k, -0.3, 0.6 + 0.6 * k, 2.2, 0.9, -0.7, 0.5); }   // load the ginga low
    if (p < 0.78) { var q = (p - 0.25) / 0.53, ext = Math.sin(Math.PI * Math.min(1, q * 1.4)); return pose(56, -0.55 * ext, 0.6 + 1.5 * ext, 0.9 - 0.85 * ext, -0.5 + 0.3 * ext, 1.1, 2.7, 0.4, -1.4, 0.3); }   // up and turning, the kicking leg whips out
    var l = (p - 0.78) / 0.22; return pose(40 + 12 * l, 0.25 - 0.1 * l, 0.8 - 0.3 * l, 1.2 - 0.6 * l, -0.5, 1.0 - 0.4 * l, 2.3, 1.0, -0.6, 0.4);   // land in the ginga
  }
  function cineCam() {   // the camera: slow push-ins, crash zooms and the slow-motion leap
    var c = S.cine; if (!c || reduce) return null; var p = Math.min(1, c.t / c.dur), h = c.h || S.hero;
    if (c.k === 'title') return { z: 1.28 - 0.28 * Math.min(1, p * 1.2), x: W / 2, y: FLOOR - 120 };
    if (c.k === 'boss') { var b = S.boss[0]; if (!b) return null; var z = c.t < 0.25 ? 1 + 0.9 * (c.t / 0.25) : 1.9 - 0.15 * p; return { z: z, x: b.x - S.cam, y: FLOOR - 120 * (b.sc || 1.3) }; }
    if (c.k === 'clear') return { z: 1.35 - 0.35 * p, x: h.x - S.cam, y: FLOOR - 80 };
    if (c.k === 'axe') { var zz = p < 0.5 ? 1 + 0.6 * (p / 0.5) : p < 0.62 ? 1.6 + 0.25 * Math.sin((p - 0.5) / 0.12 * Math.PI) : 1.6 - 0.6 * ((p - 0.62) / 0.38); return { z: zz, x: h.x - S.cam, y: FLOOR - h.y - 70 }; }
    return null;
  }
  function typed(line, t) { var n = Math.max(0, Math.floor((t - 0.3) * 34)); return line.slice(0, n); }
  function cineOverlay() {   // the 70s film look: warm tint, grain, a scratch now and then, letterbox bars, the title and the narrator's subtitle
    var c = S.cine; if (!c) return; var p = Math.min(1, c.t / c.dur), i;
    g.save(); g.fillStyle = 'rgba(150,90,30,0.16)'; g.fillRect(0, 0, W, H);
    var vg = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    if (!reduce) { g.fillStyle = 'rgba(255,240,210,0.07)'; for (i = 0; i < 140; i++) g.fillRect(Math.random() * W, Math.random() * H, 2, 2); if (Math.random() < 0.18) { g.fillStyle = 'rgba(255,240,210,0.12)'; g.fillRect(Math.random() * W, 0, 1, H); } }
    var bar = 60 * Math.min(1, c.t / 0.35, (c.dur - c.t) / 0.35 + 0.0001); g.fillStyle = '#000'; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);
    if (c.k === 'title') {
      var zin = reduce ? 1 : Math.max(1, 2.2 - c.t * 4); g.save(); g.translate(W / 2, H * 0.36); g.scale(zin, zin); g.textAlign = 'center';
      g.font = 'bold 20px Georgia, serif'; g.fillStyle = '#f6e7c8'; g.fillText('STAGE ' + S.stage + (S.round > 1 ? ' · ROUND ' + S.round : ''), 0, -52);
      g.font = 'italic bold 62px Georgia, serif'; var tg = g.createLinearGradient(0, -40, 0, 10); tg.addColorStop(0, '#ffe27a'); tg.addColorStop(1, '#e0601e'); g.lineWidth = 8; g.strokeStyle = '#4a1206'; g.strokeText(S.st.name.toUpperCase(), 0, 0); g.fillStyle = tg; g.fillText(S.st.name.toUpperCase(), 0, 0); g.restore();
    }
    if (c.k === 'boss' && S.boss[0]) { g.save(); g.translate(W * 0.5, H * 0.3); g.rotate(-0.06); g.font = 'italic bold 46px Georgia, serif'; g.textAlign = 'center'; var nm = S.bossName.toUpperCase(), tw = (g.measureText(nm).width || nm.length * 26) + 40;
      g.fillStyle = 'rgba(150,20,10,.88)'; g.fillRect(-tw / 2, -44, tw, 62); g.fillStyle = '#fff1d0'; g.fillText(nm, 0, 4); g.restore(); }
    if (c.k === 'clear') { g.textAlign = 'center'; g.font = 'italic bold 54px Georgia, serif'; g.lineWidth = 7; g.strokeStyle = '#123a12'; g.strokeText(S.st.name + ' is free!', W / 2, H * 0.36); g.fillStyle = '#c8f59a'; g.fillText(S.st.name + ' is free!', W / 2, H * 0.36); }
    S.fx.forEach(function (f) { if (f.k !== 'stamp') return; var s2 = reduce ? 1 : 1 + Math.max(0, f.t - 0.8) * 3; g.save(); g.translate(W / 2, H * 0.3); g.scale(s2, s2); g.rotate(-0.08); g.textAlign = 'center'; g.font = 'italic bold 72px Georgia, serif'; g.lineWidth = 9; g.strokeStyle = '#3a0a04'; g.strokeText(f.txt, 0, 0); g.fillStyle = '#ffd34d'; g.fillText(f.txt, 0, 0); g.restore(); });
    if (c.line) { var tx = typed(c.line, c.t); g.textAlign = 'center'; g.font = 'italic 22px Georgia, serif'; g.fillStyle = '#f6efdc'; g.fillText(tx, W / 2, H - bar / 2 + 7); }
    if (c.t > 0.5) { g.textAlign = 'right'; g.font = '12px sans-serif'; g.fillStyle = 'rgba(246,239,220,.6)'; g.fillText('any button: skip', W - 14, bar - 8 > 10 ? bar - 8 : 18); }
    g.restore();
  }

  /* ---------- the page: overlay, touch buttons, menus ---------- */
  function css() {
    if (document.getElementById('akf-css')) return; var st = document.createElement('style'); st.id = 'akf-css';
    st.textContent = '#akf{position:fixed;inset:0;z-index:60;background:#0b0f1a;display:none;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;font-family:system-ui,sans-serif}' +
      '#akf canvas{display:block;box-shadow:0 0 0 2px #d4af37}' +
      '#akf .akf-panel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(700px,94vw);max-height:92vh;overflow:auto;background:rgba(20,35,58,.96);border:2px solid #d4af37;border-radius:14px;padding:14px 18px;color:#f6efdc;touch-action:pan-y}' +
      '#akf h2{font-family:Georgia,serif;color:#f2c14e;margin:0 0 4px;font-size:28px}#akf .akf-sub{margin:0 0 8px;color:#d9cfb8}#akf fieldset{border:1px solid rgba(212,175,55,.5);border-radius:10px;margin:6px 0;padding:6px 10px}#akf legend{color:#f2c14e;font-weight:700}' +
      '#akf .akf-row{display:flex;flex-wrap:wrap;gap:8px}#akf button{min-height:48px;min-width:48px;padding:0 14px;font-size:16px;font-weight:700;border-radius:10px;border:2px solid #d4af37;background:#14233a;color:#f6efdc;cursor:pointer;font-family:inherit}' +
      '#akf button[aria-pressed=true]{background:#d4af37;color:#14233a}#akf button.go{background:#2f6b3a}#akf button:focus-visible{outline:3px solid #fff;outline-offset:2px}#akf .akf-how{font-size:14px;color:#d9cfb8;line-height:1.45}#akf details{margin:6px 0;font-size:14px;line-height:1.45;color:#e6dcc4}#akf summary{cursor:pointer;color:#f2c14e;font-weight:700;min-height:32px}' +
      '#akf .akf-pause{position:absolute;top:8px;right:10px;opacity:.85}' +
      '#akf .akf-sr{position:absolute;left:-9999px}' +
      '#akf .akf-rbar{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;gap:8px;width:min(980px,98vw)}' +
      '#akf .akf-rbar button{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:104px;min-height:62px;padding:4px 10px;background:rgba(20,35,58,.92)}#akf .akf-rbar .w{font-size:17px}#akf .akf-rbar .k{font-size:12px;opacity:.75;font-weight:600}' +
      '#akf .akf-rbar button.due{background:#2f6b3a;box-shadow:0 0 0 3px #ffd34d}#akf .akf-rbar button:active{background:#d4af37;color:#14233a}#akf dl.akf-words{margin:4px 0;columns:2 260px}#akf dl.akf-words dt{color:#f2c14e;font-weight:700}#akf dl.akf-words dd{margin:0 0 6px}';
    document.head.appendChild(st);
  }
  function el(tag, attrs, text) { var e = document.createElement(tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text != null) e.textContent = text; return e; }
  function build() {
    css(); root = el('div', { id: 'akf', role: 'dialog', 'aria-modal': 'true', 'aria-label': "Ras Randy's Capoeira" }); document.body.appendChild(root);
    cv = el('canvas', { width: W, height: H, 'aria-hidden': 'true' }); root.appendChild(cv); g = cv.getContext('2d');
    ann = el('p', { class: 'akf-sr', 'aria-live': 'polite' }); root.appendChild(ann);
    var pb = el('button', { class: 'akf-pause', type: 'button', 'aria-label': 'Pause' }, 'Ⅱ Pause'); pb.addEventListener('click', togglePause); root.appendChild(pb); ui.pause = pb;
    // v4.6 touch: the TouchKit thumbstick on the left (push down to crouch, flick up for the aú) and round buttons on the right
    var TK = window.TouchKit; ui.tk = [];
    if (TK) {
      ui.stick = TK.stick(root, { area: { x0: 0, x1: 0.46, y0: 0.32, y1: 1 }, size: 150, label: 'Move', hint: 'Move · ▼ negativa · ▼◀▶ rolê · ▲ aú',
        onMove: function (x, y) { tdown.l = x < -0.35 ? 1 : 0; tdown.r = x > 0.35 ? 1 : 0; tdown.d = y < -0.5 ? 1 : 0; tdown.u = y > 0.62 ? 1 : 0; } });
      var bt = function (k, label, aria, size, right, bottom) { var b = TK.button(root, { label: label, aria: aria, size: size, right: right, bottom: bottom, onDown: function () { tdown[k] = 1; }, onUp: function () { tdown[k] = 0; } }); ui.tk.push(b); return b; };
      bt('k', 'Kick', 'Kick (martelo, ponteira, bênção; on the move: bênção; crouching: rasteira; in the air: vôo do morcego)', 100, 18, 24); bt('s', 'Spin', 'Spin kick (armada, meia lua de frente, chapa giratória; on the move: queixada; crouching: meia lua de compasso)', 88, 132, 14);
      bt('u', 'Aú', 'Cartwheel (aú; crouching: macaquinho)', 78, 40, 136); ui.axe = bt('x', 'Axé', 'Axé: the parafuso, a tornado kick that opens the roda', 74, 150, 118).el; ui.axe.classList.add('hot');
    }
    if (TK) {   // v5.8 two players on one iPad: a stick and buttons for each, Ras Randy on the left, Eugene on the right
      ui.tk2 = []; var b2 = function (td, k, label, aria, size, side, x, bottom) { var o = { label: label, aria: aria, size: size, bottom: bottom, onDown: function () { td[k] = 1; }, onUp: function () { td[k] = 0; } }; o[side] = x; var b = TK.button(root, o); ui.tk2.push(b); return b; };
      ui.stick1 = TK.stick(root, { area: { x0: 0, x1: 0.24, y0: 0.4, y1: 1 }, size: 120, label: 'Ras Randy moves', hint: 'P1 Ras Randy', onMove: function (x, y) { tdown.l = x < -0.35 ? 1 : 0; tdown.r = x > 0.35 ? 1 : 0; tdown.d = y < -0.5 ? 1 : 0; tdown.u = y > 0.62 ? 1 : 0; } });
      ui.stick2 = TK.stick(root, { area: { x0: 0.76, x1: 1, y0: 0.4, y1: 1 }, size: 120, label: 'Eugene moves', hint: 'P2 Eugene', restX: 0.68, onMove: function (x, y) { tdown2.l = x < -0.35 ? 1 : 0; tdown2.r = x > 0.35 ? 1 : 0; tdown2.d = y < -0.5 ? 1 : 0; tdown2.u = y > 0.62 ? 1 : 0; } });
      b2(tdown, 'k', 'Kick', 'Ras Randy: kick', 74, 'left', '25%', 20); b2(tdown, 's', 'Spin', 'Ras Randy: spin kick', 66, 'left', '33%', 30); b2(tdown, 'u', 'Aú', 'Ras Randy: cartwheel', 60, 'left', '27%', 108); b2(tdown, 'x', 'Axé', 'Ras Randy: Axé', 58, 'left', '35%', 106);
      b2(tdown2, 'k', 'Kick', 'Eugene: kick', 74, 'right', '25%', 20); b2(tdown2, 's', 'Spin', 'Eugene: spin kick', 66, 'right', '33%', 30); b2(tdown2, 'u', 'Aú', 'Eugene: cartwheel', 60, 'right', '27%', 108); b2(tdown2, 'x', 'Axé', 'Eugene: Axé', 58, 'right', '35%', 106);
    }
    rodaButtons();   // v5.4: the roda's word buttons
    ui.panel = el('div', { class: 'akf-panel' }); root.appendChild(ui.panel);
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true); window.addEventListener('resize', fit);
  }
  function fit() { if (!root) return; var vw = window.innerWidth, vh = window.innerHeight; scale = Math.min(vw / W, vh / H); cv.style.width = Math.floor(W * scale) + 'px'; cv.style.height = Math.floor(H * scale) + 'px'; var dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.floor(W * dpr)) { cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr); } g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); }
  var menu = { diff: 'normal', stage: 1, players: 1 };
  function duoOpen() { return !!(opts.players === 2 || (P.won && (P.won.normal || P.won.hard)) || ((P.wins | 0) > 0 && !P.won)); }   // v5.8 two players unlock once the game is beaten on Normal (wins from before v5.8 count)
  function choice(legend, list, key) {
    var fs = el('fieldset'); fs.appendChild(el('legend', {}, legend)); var row = el('div', { class: 'akf-row' }); fs.appendChild(row);
    list.forEach(function (o) { var b = el('button', { type: 'button', 'aria-pressed': String(menu[key] === o[0]), 'data-akf': key + ':' + o[0] }, o[1]); b.addEventListener('click', function () { menu[key] = o[0]; showPanel('menu', '[data-akf="' + key + ':' + o[0] + '"]'); }); row.appendChild(b); });
    return fs;
  }
  function showPanel(kind, focusSel) {
    panel = kind; var p = ui.panel; p.innerHTML = ''; p.style.display = kind ? 'block' : 'none'; ui.pause.style.display = kind ? 'none' : ''; showPads(!kind);
    if (!kind) return;
    var row = el('div', { class: 'akf-row' }), btn = function (t, fn, id, cls) { var b = el('button', { type: 'button', 'data-akf': id, class: cls || '' }, t); b.addEventListener('click', fn); row.appendChild(b); };
    if (kind === 'menu') {
      p.appendChild(el('h2', {}, "Ras Randy's Capoeira")); p.appendChild(el('p', { class: 'akf-sub' }, 'Capoeira against Babylon. Six stages, a boss at the end of each: through Babylon and home to the new land. Everyone Babylon has chained, Ras Randy sets free.'));
      if (duoOpen()) { p.appendChild(choice('Players', [[1, '1 · Ras Randy'], [2, '2 · Ras Randy and Eugene (Hard)']], 'players')); if (menu.players !== menu.lastP) { if (menu.players === 2 && opts.players !== 2) menu.diff = 'hard'; menu.lastP = menu.players; } }   // picking two players picks Hard once; any difficulty can still be tapped
      else { menu.players = 1; p.appendChild(el('p', { class: 'akf-how' }, 'Beat the game on Normal to unlock two players: Ras Randy and Eugene, on Hard.')); }
      p.appendChild(choice('How hard', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']], 'diff'));
      p.appendChild(el('p', { class: 'akf-how' }, 'Play online with a crew mate, each on your own device: open Crew HQ, join a crew room and tap Capoeira beside their name. You play Ras Randy, they play Eugene.'));   // v6.0
      if (menu.players === 2) p.appendChild(el('p', { class: 'akf-how' }, 'Two players on one device. Ras Randy: W A S D, J kick, K spin, Space axé. Eugene: the arrow keys, . kick, / spin, Enter axé. Two gamepads work too, and on an iPad each player gets a stick and buttons on their side. Lives, score and the Axé meter are shared.'));
      var reach = Math.max(1, Math.min(STAGES.length, P.stage | 0)), list = []; for (var i = 1; i <= reach; i++) list.push([i, i + ' · ' + STAGES[i - 1].name]); if (menu.stage > reach) menu.stage = 1;
      p.appendChild(choice('Start at', list, 'stage'));
      p.appendChild(el('p', { class: 'akf-how' }, 'Kick: Martelo; again: Ponteira, then Bênção (the push kick). Kick on the move: Bênção. Spin: Armada (hits both sides); again: Meia lua de frente, then Chapa giratória. Spin on the move: Queixada. Crouch + Kick: Rasteira (low). Crouch + Spin: Meia lua de compasso (strongest). Crouch: Negativa, low under high throws. Crouch + move: Rolê. Up: Aú, a cartwheel over low attacks; Kick in the air: Vôo do morcego. Crouch + Up: Macaquinho, a back flip away. If a guard grabs you, shake ◀ ▶. Hit on the berimbau beat for double points; a full Axé (Space or the Axé button) is the Parafuso: a tornado kick that knocks a Babylon helmet off, then the roda frees everyone around you. Any button skips a story scene. Keys: arrows or WASD, J / K (or Z / X), Space. Gamepad: A kick, B spin.'));
      p.appendChild(el('p', { class: 'akf-how' }, 'Best: ' + (P.best | 0) + ' stage' + ((P.best | 0) === 1 ? '' : 's') + ' cleared · high score ' + (P.hi | 0) + ' · freed, all time: ' + (P.freed | 0) + (P.wins ? ' · Babylon fell ' + P.wins + '×' : '')));
      var det = el('details'); det.appendChild(el('summary', {}, 'About capoeira and Babylon'));
      det.appendChild(el('p', {}, 'Capoeira is an Afro-Brazilian art that mixes fighting, dance, acrobatics and music. It was created by enslaved Africans in Brazil as a form of cultural and physical resistance. It is played in a circle, the roda, to the rhythm of the berimbau, a single-string bow. Every move grows out of the ginga, the rocking step. In 2014 UNESCO gave capoeira protected status as intangible cultural heritage.'));
      det.appendChild(el('p', {}, 'In Rastafari, Babylon is the name for a system of oppression. The Babylon in this game is made up: its guards and bosses wear chains too, and every one Ras Randy beats is set free.'));
      p.appendChild(det);
      var wd = el('details'); wd.appendChild(el('summary', {}, 'Capoeira words and what they mean')); var dl = el('dl', { class: 'akf-words' });   // v5.4
      WORD_ORDER.forEach(function (w) { dl.appendChild(el('dt', {}, WORDS[w][0])); dl.appendChild(el('dd', {}, WORDS[w][1])); }); wd.appendChild(dl); p.appendChild(wd);
      if (P.roda && P.roda.done) p.appendChild(el('p', { class: 'akf-how' }, 'Roda with Ras Randy: best axé ' + (P.roda.best | 0) + '% ' + '★★★'.slice(0, P.roda.stars | 0)));
      btn(menu.players === 2 ? 'Start with Eugene' : 'Start', function () { startRun({ diff: menu.diff, stage: menu.stage, players: menu.players }); showPanel(null); }, 'start', 'go'); btn('Play in the roda with Ras Randy', function () { P.diff = menu.diff; rodaStart(); showPanel(null); }, 'roda'); btn('Close', close, 'close'); p.appendChild(row);
    } else if (kind === 'pause' && S.mode === 'roda') {   // v5.4
      p.appendChild(el('h2', {}, 'Paused')); p.appendChild(el('p', { class: 'akf-sub' }, 'The roda with Ras Randy · axé ' + S.R.pts + ' of ' + S.R.max));
      btn('Resume', togglePause, 'resume', 'go'); btn('Start the roda again', function () { rodaStart(); showPanel(null); }, 'restart'); btn('Menu', function () { S = null; showPanel('menu'); }, 'menu'); btn('Close', close, 'close'); p.appendChild(row);
    } else if (kind === 'rodaEnd') {
      var R = S.R, played = WORD_ORDER.filter(function (w) { return R.seen[w]; }).map(function (w) { return WORDS[w][0]; });
      p.appendChild(el('h2', {}, 'Iê! ' + '★★★'.slice(0, R.stars))); p.appendChild(el('p', { class: 'akf-sub' }, 'Axé ' + R.pct + '%. ' + (R.stars === 3 ? 'Ras Randy: "Beautiful jogo! Real axé."' : R.stars === 2 ? 'Ras Randy: "Nice! Keep the ginga going and come play again."' : 'Ras Randy: "Good start. Every capoeirista starts right there."')));
      if (played.length) p.appendChild(el('p', { class: 'akf-how' }, 'Words you played: ' + played.join(', ') + '.'));
      btn('Play again', function () { rodaStart(); showPanel(null); }, 'again', 'go'); btn('Menu', function () { S = null; showPanel('menu'); }, 'menu'); btn('Close', close, 'close'); p.appendChild(row);
    } else if (kind === 'pause') {
      p.appendChild(el('h2', {}, 'Paused')); p.appendChild(el('p', { class: 'akf-sub' }, 'Stage ' + S.stage + ' · ' + S.st.name + ' · score ' + S.score));
      btn('Resume', togglePause, 'resume', 'go'); btn('Restart stage', function () { S.paused = false; loadStage(S.stage); showPanel(null); }, 'restart'); btn('Menu', function () { S = null; showPanel('menu'); }, 'menu'); btn('Close', close, 'close'); p.appendChild(row);
    } else if (kind === 'over') {
      p.appendChild(el('h2', {}, 'Game over · stage ' + S.stage)); p.appendChild(el('p', { class: 'akf-sub' }, 'Score ' + S.score + ' · freed ' + S.freed + '. Continue from this stage: the score starts again.'));
      btn('Continue from stage ' + S.stage, function () { var c = { diff: P.diff, stage: S.stage, round: S.round, players: S.two ? 2 : 1 }; startRun(c); showPanel(null); }, 'again', 'go'); btn('Menu', function () { S = null; showPanel('menu'); }, 'menu'); btn('Close', close, 'close'); p.appendChild(row);
    } else if (kind === 'netpause') {   // v6.0 online games don't stop
      p.appendChild(el('h2', {}, 'Playing online')); p.appendChild(el('p', { class: 'akf-sub' }, 'The game keeps going for you and ' + NS.mate() + ' while this is open.'));
      btn('Keep playing', function () { showPanel(null); }, 'resume', 'go'); btn('Leave the game', close, 'close'); p.appendChild(row);
    } else if (kind === 'netend') {
      var why = NS ? NS.done : 'lost', mate = NS ? NS.mate() : 'your crew mate';
      p.appendChild(el('h2', {}, why === 'won' ? S.st.name + ' cleared together!' : why === 'over' ? 'Game over · ' + S.st.name : why === 'left' ? mate + ' left the game' : 'Lost the connection'));
      p.appendChild(el('p', { class: 'akf-sub' }, (why === 'lost' ? 'Nothing came from ' + mate + '\'s game for a while. ' : '') + 'Score ' + S.score + ' · freed ' + S.freed + '.' + (why === 'won' ? ' More stages online are coming.' : '')));
      btn('Back to the crew room', close, 'close', 'go'); p.appendChild(row);
    } else if (kind === 'win') {
      p.appendChild(el('h2', {}, 'Babylon fall!')); p.appendChild(el('p', { class: 'akf-sub' }, 'Round ' + S.round + ' won. Score ' + S.score + ' · freed ' + S.freed + '. Round ' + (S.round + 1) + ' is faster, with tougher bosses.'));
      btn('Play round ' + (S.round + 1), function () { var c = { diff: P.diff, stage: 1, round: S.round + 1, score: S.score, players: S.two ? 2 : 1 }; startRun(c); showPanel(null); }, 'round', 'go'); btn('Menu', function () { S = null; showPanel('menu'); }, 'menu'); btn('Close', close, 'close'); p.appendChild(row);
    }
    setTimeout(function () { var f = p.querySelector(focusSel || 'button.go') || p.querySelector('button'); if (f) f.focus(); }, 20);
  }
  function showPads(on) { var touch = opts.touch || (window.TouchKit ? window.TouchKit.isTouch() : false), rd = !!(S && S.mode === 'roda'), two = !!(S && S.two && !S.net), v2 = !!(on && touch && S && !rd && two), v = !!(on && touch && S && !rd) && !two; if (ui.rb) ui.rb.style.display = on && rd ? 'flex' : 'none'; if (ui.stick) ui.stick.show(v);
    if (ui.stick1) { ui.stick1.show(v2); ui.stick2.show(v2); ui.tk2.forEach(function (b) { b.show(v2); }); } (ui.tk || []).forEach(function (b) { if (b.el !== ui.axe) b.show(v); }); if (!v && ui.axe) ui.axe.style.display = 'none'; }
  function togglePause() { if (S && S.net) { if (panel === 'netpause') showPanel(null); else if (!panel) showPanel('netpause'); return; } if (!S || S.phase === 'over' || S.phase === 'zion' || (S.mode === 'roda' && S.R.done)) return; S.paused = !S.paused; keys = {}; tdown = {}; tdown2 = {}; showPanel(S.paused ? 'pause' : null); last = performance.now(); }
  function say(t) { if (ann) ann.textContent = t; }
  function changed() { if (opts.onChange) try { opts.onChange(); } catch (e) { } }
  function onKey(e) {
    if (!isOpen()) return;
    if (e.type === 'keydown') {
      if (e.code === 'Escape' || e.code === 'KeyP') { if (S && S.phase !== 'over' && S.phase !== 'zion' && panel !== 'menu') togglePause(); else if (panel === 'menu' && e.code === 'Escape') close(); e.preventDefault(); e.stopPropagation(); return; }
      if (S && S.mode === 'roda' && playing()) { if (RODA_KEY[e.code]) { if (!e.repeat) rodaInput(RODA_KEY[e.code]); e.preventDefault(); } e.stopPropagation(); return; }   // v5.4
      if ((KEYS[e.code] || (S && S.two && KEYS2[e.code])) && playing()) { keys[e.code] = true; e.preventDefault(); }
    } else keys[e.code] = false;
    e.stopPropagation();
  }

  function loop(now) {
    raf = requestAnimationFrame(loop); var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (S && S.net) { if (!panel || panel === 'netpause') netTick(dt); }   // v6.0 online: steps of the shared match
    else if (S && !panel) { var n = dt > 0.034 ? 2 : 1; for (var i = 0; i < n; i++) update(dt / n); } else if (S && S.phase === 'zion') update(dt);
    if (ui.axe) { var tch = opts.touch || (window.TouchKit && window.TouchKit.isTouch()); ui.axe.style.display = tch && S && S.axe >= 100 && !panel ? '' : 'none'; }
    if (S) { draw(); if (S.net) netOverlay(); } else drawIdle(now / 1000);
  }
  function drawIdle(t) {   // behind the menu: the Gate at dusk, Ras Randy in the ginga
    var gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2a1d3a'); gr.addColorStop(1, '#c8643a'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#5d5a63'; g.fillRect(0, FLOOR, W, H - FLOOR);
    var ph = t * Math.PI * 2 / (BEAT * 2), s = Math.sin(ph);
    drawRig(220, FLOOR, 1, pose(52 + 2 * Math.abs(s), 0.14, 0.45 + 0.28 * s, 0.55, -0.45 + 0.28 * s, 0.6, 2.2 + 0.35 * s, 1.25, -0.6 - 0.3 * s, 0.4), RANDY);
    var fake = { kind: 'guard', skin: '#8d5a3b', shirt: '#2f8a4a', ph: t * 6, state: 'walk' }; drawRig(760, FLOOR, -1, foePose(fake, t), foeSkin(fake));
  }

  function open(o) {
    opts = o || {}; P = opts.progress || {}; P.paid = P.paid || {}; P.stage = Math.max(1, P.stage | 0); P.best = P.best | 0; P.hi = P.hi | 0; P.freed = P.freed | 0; P.wins = P.wins | 0; P.plays = P.plays | 0; if (!(P.diff in DIFF)) P.diff = 'normal';
    if (!root) build(); root.style.display = 'flex'; keys = {}; tdown = {}; tdown2 = {}; S = null; NS = null; fit(); menu.diff = P.diff in DIFF ? P.diff : 'normal'; /* v5.7.1: start on the last difficulty played; a tap on another one now sticks */ menu.players = opts.players === 2 ? 2 : 1; menu.lastP = menu.players; if (opts.net) netStart(opts.net); else if (opts.mode === 'roda') { rodaStart(); showPanel(null); } else showPanel('menu'); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function close() { if (!root) return; if (NS && !NS.done) NS.out({ k: 'bye' }); NS = null; hush(); cancelAnimationFrame(raf); raf = 0; root.style.display = 'none'; S = null; panel = null; keys = {}; tdown = {}; tdown2 = {}; if (opts.onClose) try { opts.onClose(); } catch (e) { } }
  function isOpen() { return !!root && root.style.display === 'flex'; }
  function playing() { return isOpen() && !!S && !panel; }
  window.AfricanKungFu = { open: open, close: close, isOpen: isOpen, isPlaying: playing, STAGES: STAGES, BOSS: BOSS, MOVES: MOVES,
    netMsg: function (m) { if (NS) NS.onMsg(m); }, NETV: 'cap1.' + fnv(JSON.stringify([STAGES, BOSS, DIFF, NETC, MOVES, PLANS])),
    _debug: { net: function () { return NS; }, netSum: function () { return S ? netSum() : ''; }, netTick: function (dt) { netTick(dt); }, NETC: NETC, dsin: dsin, state: function () { return S; }, step: function (dt, n) { for (var i = 0; i < (n || 1); i++) update(dt); }, press: function (a, on, n) { (n ? tdown2 : tdown)[a] = on ? 1 : 0; }, duoOpen: function () { return duoOpen(); }, menu: menu, SCHEME: SCHEME, pincer: function (b) { S.hero = S.heroes[0]; bossAttackForce(b, 'pincer'); }, showMenu: function () { showPanel('menu'); }, start: function (c) { startRun(c || {}); showPanel(null); }, panel: function () { return panel; },
      spawn: function (k, side) { return S && spawnFoe(k, side || S.dir); }, boss: function () { if (!S) return; S.arena = true; S.heroes.forEach(function (q, i) { q.x = (S.dir > 0 ? S.len - W / 2 : W / 2) - i * S.dir * 60; }); S.cam = camFor(heroMid()); S.foes = []; spawnBoss(); S.bossIn = 0; }, onBeat: onBeat, beatOff: function (v) { beatOff = !!v; }, rodaStart: function () { rodaStart(); showPanel(null); }, rodaIn: function (w) { rodaInput(w); }, WORDS: WORDS, cine: function (v) { cineOn = !!v; if (S && !v) S.cine = null; }, NARR: NARR, roda: function () { if (S) roda(); }, stage: function (n) { if (S) loadStage(n); } } };
})();
