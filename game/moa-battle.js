/* Moa Battles (v2.8 "Moa Smash"): friendly rock-paper-scissors moa battles on a floating stage (Canvas 2D + buttons, no libraries).
 * Each turn both moa pick Attack, Block or Super:  Block beats Attack · Super beats Block · Attack beats Super.
 * The winner of the exchange bumps the other moa back. Every bump adds to that moa's %, and the higher the %, the farther the
 * next bump sends it. A moa bumped off the stage floats back up on a cloud and loses a feather; out of feathers, it sits down
 * for a rest and the other moa wins. Nobody gets hurt.
 * Power-ups: things drop onto the stage every few turns (the winner of the turn grabs them), and at the gym you can buy KC
 * power-ups for your next gym battle. Trainers give away hints: "leans forward" (Attack?), "wings up" (Block?), "spinning up"
 * (Super?). The easier trainers' hints are nearly always true.
 * Modes: 'gym' (the Hilo Moa Gym: practice, four trainers, the KC power-up stand, the Hilo Feather badge) and 'net' (a crew battle
 * with a crew mate in a crew room: both pick a move each turn and both games work out the same turn from the two moves and a
 * shared seed, so only the moves are sent).
 *
 *   MoaBattle.open({ cfg, progress, perks: { band, bandana }, wallet: { kc: fn, spend: fn(n) }, mode: 'gym', onResult, onChange, onClose })
 *   MoaBattle.open({ cfg, progress, perks, mode: 'net', net: { side: 'A'|'B', seed, foeNick, foe: snapshot, send: function (msg) {} }, onResult, onClose })
 *   MoaBattle.netMsg(msg) · MoaBattle.snapshot(progress, perks) · MoaBattle.isOpen() · MoaBattle.isPlaying() · MoaBattle.close()
 *   progress = { pick, owned: {}, lvl: {}, xp: {}, beat: {}, badge, wins, losses, items: {} }
 */
(function () {
  'use strict';
  var W = 960, H = 540, EDGE_L = 170, EDGE_R = 790, HOME = { A: 340, B: 620 }, FLOOR = 396, MOVES = ['atk', 'blk', 'sup'];
  var DEFAULT = {
    title: 'Hilo Moa Gym', sub: 'Friendly moa battles · Banyan Drive, Hilo',
    moves: {
      atk: { name: 'Attack', icon: '⚔', beats: 'sup', col: '#e0483d', tell: 'leans forward, ready to rush', desc: 'A quick peck-and-rush. Beats Super: it lands before the Super is ready.' },
      blk: { name: 'Block', icon: '🛡', beats: 'atk', col: '#3f9a52', tell: 'puts its wings up', desc: 'Wings up. Beats Attack: the rush bounces off and your next hit is stronger.' },
      sup: { name: 'Super', icon: '★', beats: 'blk', col: '#e6b52e', tell: 'starts spinning up', desc: 'A big spinning spur kick. Beats Block and sends the other moa flying.' }
    },
    hit: { atk: { pct: 11, kb: 72 }, sup: { pct: 18, kb: 120 }, blk: { pct: 6, kb: 39 }, clashAtk: { pct: 5, kb: 27 }, clashSup: { pct: 9, kb: 51 } },   // pct added; kb = how far (px) at 0%
    moa: {
      rooster: { name: 'Rooster', style: 'All-rounder', weight: 1, power: 1, body: '#8a2b1a', wing: '#d4af37', tail: ['#2f6b3a', '#d4af37', '#b3262b'], how: 'Your buddy. Always with you.' },
      kalakoa: { name: 'Kalakoa', style: 'Heavy: hard to bump off', weight: 1.22, power: 0.95, body: '#c98a55', wing: '#8a4a24', tail: ['#2b2b30', '#8a4a24', '#2b2b30'], speckle: true, hen: true, how: 'Joins you after Day 3 at the Dramalani Chicken Run.' },
      lava: { name: 'Lava', style: 'Power: bigger bumps', weight: 0.92, power: 1.15, body: '#2b2b30', wing: '#b3262b', tail: ['#1b1b1f', '#b3262b', '#1b1b1f'], how: 'Joins you after you beat Trainer Pōhaku.' }
    },
    trainers: [
      { id: 'practice', name: 'Practice Moa', moa: { name: 'Practice Moa', body: '#e9dcc0', wing: '#c9b99a', tail: ['#c9b99a', '#e9dcc0', '#c9b99a'], hen: true, weight: 0.9, power: 0.8 }, lvl: 0, feathers: 2, honest: 1, smart: 0, practice: true, line: 'Practice anytime. Its hints are always true. A little XP, no badge.' },
      { id: 't1', name: 'Keiki Trainer Nalu', moa: { name: 'Pīpī', body: '#f3ead8', wing: '#d9c99a', tail: ['#d4af37', '#f3ead8', '#d4af37'], hen: true, weight: 0.95, power: 0.9 }, lvl: 2, feathers: 2, honest: 0.9, smart: 0.1, line: 'My first battle in the big gym! Shoots, let\'s go!' },
      { id: 't2', name: 'Trainer Pōhaku', moa: { name: 'Kukui', body: '#6b3a1e', wing: '#d4af37', tail: ['#2b2b30', '#6b3a1e', '#2b2b30'], weight: 1.1, power: 1 }, lvl: 4, feathers: 3, honest: 0.75, smart: 0.3, favor: 'atk', line: 'Kukui loves to rush. Watch for it.' },
      { id: 't3', name: 'Trainer Leilani', moa: { name: 'Lehua', body: '#b5446e', wing: '#f2c14e', tail: ['#d2232a', '#f2c14e', '#d2232a'], hen: true, weight: 1, power: 1.05 }, lvl: 6, feathers: 3, honest: 0.6, smart: 0.45, favor: 'sup', line: 'Lehua spins like a pinwheel.' },
      { id: 'leader', name: 'Coach Kimo, Gym Leader', moa: { name: 'Big Moku', body: '#2f4a6b', wing: '#d4af37', tail: ['#d4af37', '#2f4a6b', '#d4af37'], weight: 1.15, power: 1.05 }, lvl: 8, feathers: 3, honest: 0.5, smart: 0.6, badge: true, line: 'Beat Big Moku and da Hilo Feather is yours. Mālama your moa!' }
    ],
    shop: [
      { id: 'cocoWater', name: 'Coconut Water', price: 8, desc: '+1 feather in your next gym battle.' },
      { id: 'poi', name: 'Poi Power', price: 6, desc: 'Your first two winning Attacks bump twice as far.' },
      { id: 'kukui', name: 'Kukui Shell', price: 6, desc: 'Start with a shield: the first exchange you lose does nothing.' },
      { id: 'kaloLeaf', name: 'Kalo Leaf Hints', price: 5, desc: 'For the first 4 turns, the other moa\'s hint is always true.' },
      { id: 'spurs', name: 'Spur Boots', price: 10, desc: 'Your Supers bump 30% farther for the whole battle.' }
    ],
    drops: [
      { id: 'coco', name: 'Coconut', icon: '🥥', say: 'next winning hit bumps 50% farther' },
      { id: 'pine', name: 'Pineapple', icon: '🍍', say: '−15%' },
      { id: 'lei', name: 'Lei', icon: '🌺', say: 'a shield: the next lost exchange does nothing' },
      { id: 'star', name: 'Mana Star', icon: '⭐', say: 'next Super bumps twice as far' }
    ],
    lines: { win: 'sits down for a rest. You win!', lose: 'sits down for a rest. Good battle!', ko: 'floats off the stage on a cloud! −1 feather.', wait: 'Waiting for {nick} to pick a move…', left: '{nick} left the battle.', pick: 'Pick Attack, Block or Super!' }
  };
  var root = null, cv = null, g = null, opts = {}, cfg = DEFAULT, view = 'menu', bt = null, raf = 0, last = 0, actx = null;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function Lr(k, v) { var s = (cfg.lines && cfg.lines[k]) || DEFAULT.lines[k] || ''; Object.keys(v || {}).forEach(function (q) { s = s.split('{' + q + '}').join(v[q]); }); return s; }
  function MV(id) { return (cfg.moves || DEFAULT.moves)[id] || DEFAULT.moves[id]; }
  function HIT(k) { return (cfg.hit || DEFAULT.hit)[k] || DEFAULT.hit[k]; }
  function beats(a, b) { return !!MV(a) && MV(a).beats === b; }
  function counterOf(m) { for (var i = 0; i < 3; i++) if (beats(MOVES[i], m)) return MOVES[i]; return 'blk'; }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ---------- sound ---------- */
  function audio() { try { if (!actx) actx = window.__gameAudio ? window.__gameAudio() : new (window.AudioContext || window.webkitAudioContext)(); if (actx && actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } return actx; }
  function tone(f0, f1, dur, vol, type, at) {
    var a = actx; if (!a || a.state !== 'running') return; var t0 = a.currentTime + (at || 0), o = a.createOscillator(), gn = a.createGain(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(gn); gn.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function crowSnd() { tone(500, 900, 0.18, 0.05, 'sawtooth'); tone(900, 1100, 0.3, 0.05, 'sawtooth', 0.17); tone(1100, 600, 0.35, 0.05, 'sawtooth', 0.46); }
  var SND = { atk: function () { tone(260, 520, 0.1, 0.06, 'square'); }, blk: function () { tone(180, 140, 0.18, 0.06, 'triangle'); }, sup: function () { tone(300, 1200, 0.35, 0.05, 'sawtooth'); },
              hit: function () { tone(660, 220, 0.16, 0.07, 'triangle'); }, ko: function () { tone(400, 1600, 0.6, 0.05, 'sine'); }, item: function () { tone(880, 1320, 0.12, 0.05, 'sine'); tone(1320, 1760, 0.12, 0.05, 'sine', 0.1); } };

  /* ---------- markup ---------- */
  var CSS = '' +
    '#mb{position:fixed;inset:0;z-index:20;display:none;align-items:flex-start;justify-content:center;padding:12px;overflow:auto;background:rgba(18,26,40,.97);color:#fff6e6;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-user-select:none;user-select:none}' +
    '#mb .mb-box{width:100%;max-width:980px;text-align:center;margin:auto}' +
    '#mb h2{font-family:Georgia,serif;color:#ffd34d;margin:0 0 4px;font-size:28px}' +
    '#mb h3{font-family:Georgia,serif;color:#ffd34d;margin:14px 0 6px;font-size:20px}' +
    '#mb .mb-sub{margin:0 0 10px;opacity:.9}' +
    '#mb .mb-note{font-size:14px;opacity:.92;margin:8px auto 10px;max-width:720px;line-height:1.45}' +
    '#mb .mb-rps{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:6px auto 10px}' +
    '#mb .mb-rps span{background:#22324a;border:1px solid rgba(255,211,77,.5);border-radius:999px;padding:6px 12px;font-weight:700;font-size:15px}' +
    '#mb .mb-btn{min-height:48px;min-width:48px;padding:0 16px;border-radius:12px;border:2px solid #ffd34d;background:#22324a;color:#fff6e6;font:700 16px system-ui,sans-serif;cursor:pointer}' +
    '#mb .mb-btn.alt{background:#ffd34d;color:#1b2333}' +
    '#mb .mb-btn:disabled{opacity:.45;cursor:default}' +
    '#mb .mb-btn:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '#mb .mb-btn[aria-pressed="true"]{background:#ffd34d;color:#1b2333}' +
    '#mb .mb-picks{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:0 0 10px}' +
    '#mb .mb-list{display:grid;gap:8px;max-width:700px;margin:0 auto}' +
    '#mb .mb-row{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#22324a;border:1px solid rgba(255,211,77,.5);border-radius:12px;padding:8px 12px;text-align:left}' +
    '#mb .mb-row small{display:block;opacity:.88;line-height:1.35}' +
    '#mb .mb-actions{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px}' +
    '#mb canvas#mb-cv{display:block;width:min(960px,calc(100vw - 24px),calc((100vh - 200px) * 1.7778));height:auto;aspect-ratio:16/9;border-radius:12px;background:#7cc0e8;touch-action:manipulation;margin:0 auto}' +
    '#mb .mb-moves{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:10px auto 0;width:min(960px,calc(100vw - 24px),calc((100vh - 200px) * 1.7778))}' +
    '#mb .mb-mv{min-height:76px;border-radius:14px;border:4px solid #ffd34d;background:#22324a;color:#fff6e6;font:800 22px system-ui,sans-serif;cursor:pointer;padding:4px 6px;line-height:1.15}' +
    '#mb .mb-mv small{display:block;font-weight:600;font-size:13px;opacity:.92;margin-top:2px}' +
    '#mb .mb-mv:disabled{opacity:.45;cursor:default}' +
    '#mb .mb-mv:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '#mb .mb-mv.on{background:#ffd34d;color:#1b2333}' +
    '#mb .mb-bar{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:8px auto 0;width:min(960px,calc(100vw - 24px),calc((100vh - 200px) * 1.7778))}' +
    '#mb .mb-live{position:absolute;left:-9999px}' +
    '#mb [hidden]{display:none !important}' +
    '@media (max-height:500px){#mb h2{font-size:22px}#mb .mb-mv{min-height:56px;font-size:18px}}';
  function build() {
    if (root) return;
    var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    root = el('div'); root.id = 'mb'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'mb-h');
    root.innerHTML = '<div class="mb-box">' +
      '<div id="mb-menu"><h2 id="mb-h"></h2><p class="mb-sub" id="mb-sub"></p>' +
      '<div class="mb-rps" id="mb-types" aria-label="What beats what"></div>' +
      '<div class="mb-picks" id="mb-picks" role="group" aria-label="Your moa"></div><div class="mb-list" id="mb-list"></div>' +
      '<h3>Power-up stand · KC</h3><p class="mb-note" id="mb-kc"></p><div class="mb-list" id="mb-shop"></div>' +
      '<p class="mb-note">Each turn pick Attack, Block or Super (buttons, keys 1 2 3, or arrows and Space). The winner bumps the other moa back; the higher its %, the farther it goes. Bumped off the stage, a moa floats back on a cloud and loses a feather. Friendly battles: no moa gets hurt.</p>' +
      '<div class="mb-actions"><button class="mb-btn" id="mb-close" type="button">Leave the gym</button></div></div>' +
      '<div id="mb-play" hidden><canvas id="mb-cv" width="' + W + '" height="' + H + '" role="img" aria-label="Moa battle: two chickens on a floating stage over Hilo Bay"></canvas>' +
      '<div class="mb-moves" id="mb-moves" role="group" aria-label="Moves"></div>' +
      '<div class="mb-bar"><button class="mb-btn" id="mb-leave" type="button">Leave battle</button><span id="mb-turn" aria-hidden="true"></span></div>' +
      '<p class="mb-live" id="mb-live" aria-live="polite"></p></div>' +
      '<div id="mb-result" hidden><h2 id="mb-rh"></h2><div id="mb-rbody"></div><div class="mb-actions" id="mb-ract"></div></div></div>';
    document.body.appendChild(root);
    cv = $('mb-cv'); g = cv.getContext('2d');
    $('mb-close').addEventListener('click', close);
    $('mb-leave').addEventListener('click', function () { if (bt && bt.net && !bt.over) { try { bt.net.send({ k: 'quit' }); } catch (e) {} } stopLoop(); bt = null; if (opts.mode === 'net') close(); else showMenu(); });
    window.addEventListener('keydown', onKey, true);
  }
  function onKey(e) {
    if (!isOpen()) return; var c = e.code;
    if (view === 'play') {
      var n = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[c];
      if (n != null) { e.preventDefault(); pick(n); }
      else if (c === 'ArrowLeft' || c === 'ArrowRight' || c === 'ArrowUp' || c === 'ArrowDown') {
        e.preventDefault(); var bs = [].slice.call(root.querySelectorAll('.mb-mv')), i = bs.indexOf(document.activeElement), d = c === 'ArrowLeft' || c === 'ArrowUp' ? -1 : 1;
        if (bs.length) bs[((i < 0 ? 0 : i + d) + bs.length) % bs.length].focus();
      } else if (c === 'Space' || c === 'Enter') { var f = document.activeElement; if (f && f.classList && f.classList.contains('mb-mv')) { e.preventDefault(); f.click(); } }
      else if (c === 'Escape') { e.preventDefault(); $('mb-leave').focus(); }
      e.stopPropagation();
    } else if (c === 'Escape') { e.preventDefault(); e.stopPropagation(); if (view === 'result' && opts.mode !== 'net') showMenu(); else close(); }
    else e.stopPropagation();
  }

  /* ---------- moa, levels ---------- */
  function prog() { var P = opts.progress = opts.progress || {}; P.owned = P.owned || { rooster: true }; P.owned.rooster = true; P.lvl = P.lvl || {}; P.xp = P.xp || {}; P.beat = P.beat || {}; P.items = P.items || {}; P.wins = P.wins | 0; P.losses = P.losses | 0; if (!P.pick || !P.owned[P.pick]) P.pick = 'rooster'; return P; }
  function lvlOf(id) { return Math.max(1, prog().lvl[id] | 0 || 1); }
  function moaDef(id) { return (cfg.moa || DEFAULT.moa)[id] || DEFAULT.moa[id] || DEFAULT.moa.rooster; }
  function snapshot(P0, perks) {   // what a crew battle sends about your moa (the other game rebuilds it from its own data)
    var save0 = opts.progress; if (P0) opts.progress = P0; var P = prog(), id = P.pick, d = moaDef(id), lv = lvlOf(id); opts.progress = save0 || P;
    return { id: id, name: d.name, lvl: lv, weight: d.weight || 1, power: d.power || 1, body: d.body, wing: d.wing, tail: d.tail, hen: !!d.hen, speckle: !!d.speckle, bandana: !!(perks && perks.bandana) };
  }
  function side(snap, nick, key, feathers) { return { s: snap, nick: nick, key: key, pct: 0, show: 0, feathers: feathers, max: feathers, x: HOME[key], vx: 0, y: FLOOR, vy: 0, pose: 'idle', poseT: 0, disp: HOME[key], shield: 0, coco: 0, star: 0, poi: 0, spurs: 0, charge: 0, kbMul: 1, cloud: 0, spin: 0 }; }

  /* ---------- menu (gym) ---------- */
  function setView(v) { view = v; $('mb-menu').hidden = v !== 'menu'; $('mb-play').hidden = v !== 'play'; $('mb-result').hidden = v !== 'result'; }
  function focus(sel) { var f = root.querySelector(sel); if (f) f.focus(); return !!f; }
  function unlockedT(i) { var T = cfg.trainers; return T[i].practice || i <= 1 || !!prog().beat[T[i - 1].id]; }
  function kcNow() { return opts.wallet && opts.wallet.kc ? opts.wallet.kc() | 0 : 0; }
  function shopItem(id) { return (cfg.shop || DEFAULT.shop).filter(function (q) { return q.id === id; })[0]; }
  function buy(id) {
    var q = shopItem(id), P = prog(); if (!q || !opts.wallet || (P.items[id] | 0) >= 3) return false;
    if (!opts.wallet.spend(q.price)) return false; P.items[id] = (P.items[id] | 0) + 1; changed(); return true;
  }
  function showMenu() {
    setView('menu'); var P = prog();
    $('mb-h').textContent = cfg.title || DEFAULT.title; $('mb-sub').textContent = (cfg.sub || DEFAULT.sub) + (P.badge ? ' · Hilo Feather badge ✓' : '') + ' · Wins ' + P.wins;
    var ty = $('mb-types'); ty.innerHTML = ''; MOVES.forEach(function (m) { ty.appendChild(el('span', null, MV(m).icon + ' ' + MV(m).name + ' beats ' + MV(MV(m).beats).name)); });
    var pk = $('mb-picks'); pk.innerHTML = '';
    Object.keys(cfg.moa).forEach(function (id) {
      var d = cfg.moa[id], own = !!P.owned[id], b = el('button', 'mb-btn', own ? d.name + ' · Lv ' + lvlOf(id) + ' · ' + d.style : d.name + ' (locked)'); b.type = 'button'; b.disabled = !own;
      b.setAttribute('aria-pressed', P.pick === id ? 'true' : 'false'); b.setAttribute('data-moa', id); if (!own) b.title = d.how;
      b.addEventListener('click', function () { P.pick = id; changed(); showMenu(); focus('[data-moa="' + id + '"]'); }); pk.appendChild(b);
    });
    var list = $('mb-list'); list.innerHTML = '';
    cfg.trainers.forEach(function (T, i) {
      var row = el('div', 'mb-row'), info = el('div'), ok = unlockedT(i), beat = !!P.beat[T.id];
      info.appendChild(el('b', null, T.name + ' · ' + T.moa.name + ' (Lv ' + (T.practice ? lvlOf(P.pick) : T.lvl + (beat && T.badge ? 2 : 0)) + ', ' + T.feathers + ' feathers)'));
      info.appendChild(el('small', null, !ok ? 'Beat ' + cfg.trainers[i - 1].name + ' first.' : T.line + (beat ? ' · Beaten ✓' : '')));
      row.appendChild(info);
      var b = el('button', 'mb-btn' + (ok && !beat && !T.practice ? ' alt' : ''), ok ? (T.practice ? 'Practice' : beat ? 'Rematch' : 'Battle') : 'Locked'); b.type = 'button'; b.disabled = !ok; b.setAttribute('data-trainer', T.id);
      b.addEventListener('click', function () { startGym(T); }); row.appendChild(b); list.appendChild(row);
    });
    $('mb-kc').textContent = opts.wallet ? 'You have ' + kcNow() + ' KC. Power-ups are used up in your next gym battle (not in crew battles). Up to 3 of each.' : 'Power-ups are sold at the Hilo Moa Gym.';
    var sh = $('mb-shop'); sh.innerHTML = '';
    (cfg.shop || DEFAULT.shop).forEach(function (q) {
      var row = el('div', 'mb-row'), info = el('div'), have = P.items[q.id] | 0;
      info.appendChild(el('b', null, q.name + ' · ' + q.price + ' KC' + (have ? ' · ready: ' + have : ''))); info.appendChild(el('small', null, q.desc)); row.appendChild(info);
      var b = el('button', 'mb-btn', have >= 3 ? 'Full' : 'Buy'); b.type = 'button'; b.setAttribute('data-buy', q.id); b.disabled = !opts.wallet || have >= 3 || kcNow() < q.price;
      b.addEventListener('click', function () { if (buy(q.id)) { showMenu(); focus('[data-buy="' + q.id + '"]'); } }); row.appendChild(b); sh.appendChild(row);
    });
    setTimeout(function () { focus('#mb-list .mb-btn.alt') || focus('#mb-list .mb-btn:not([disabled])'); }, 30);
  }
  function changed() { if (opts.onChange) opts.onChange(); }

  /* ---------- battle ---------- */
  function startGym(T) {
    var P = prog(), me = snapshot(null, opts.perks), lv = T.practice ? lvlOf(P.pick) : T.lvl + (P.beat[T.id] && T.badge ? 2 : 0), m = T.moa;
    var foe = { id: T.id, name: m.name, lvl: lv, weight: m.weight || 1, power: m.power || 1, body: m.body, wing: m.wing, tail: m.tail, hen: !!m.hen };
    var A = side(me, 'You', 'A', 3), B = side(foe, T.name, 'B', T.feathers || 3), used = [];
    if (opts.perks && opts.perks.band) A.kbMul = 0.8;   // Moa Training Band (silver merch): 20% less bump at the gym
    if (!T.practice) {   // KC power-ups bought at the stand are used up here
      var it = P.items;
      if (it.cocoWater > 0) { it.cocoWater--; A.feathers++; A.max++; used.push('Coconut Water (+1 feather)'); }
      if (it.poi > 0) { it.poi--; A.poi = 2; used.push('Poi Power'); }
      if (it.kukui > 0) { it.kukui--; A.shield++; used.push('Kukui Shell (shield)'); }
      if (it.kaloLeaf > 0) { it.kaloLeaf--; A.leaf = 4; used.push('Kalo Leaf Hints'); }
      if (it.spurs > 0) { it.spurs--; A.spurs = 1; used.push('Spur Boots'); }
      if (used.length) changed();
    }
    begin({ me: A, foe: B, T: T, seed: (Math.random() * 1e9) | 0, net: null, iAmA: true, used: used });
  }
  function startNet(N) {
    var me = snapshot(null, opts.perks), mine = N.side === 'A' ? 'A' : 'B', theirs = mine === 'A' ? 'B' : 'A';
    begin({ me: side(me, 'You', mine, 3), foe: side(N.foe, N.foeNick || 'Crew mate', theirs, 3), T: null, seed: N.seed >>> 0, net: N, iAmA: N.side === 'A', used: [] });
  }
  function begin(o) {
    bt = { me: o.me, foe: o.foe, T: o.T, seed: o.seed, net: o.net, iAmA: o.iAmA, turn: 1, myMove: null, foeMove: null, tell: null, busy: 0, over: false, msg: '', msgT: 0, waitT: 0, fx: [], item: null, hist: [], pending: {}, anim: null, shake: 0 };
    setView('play'); audio();
    say(o.net ? 'Crew battle with ' + bt.foe.nick + '! ' + bt.me.s.name + ' vs ' + bt.foe.s.name + '.' : (o.T.line || '') + ' ' + bt.foe.s.name + ' is ready!' + (o.used.length ? ' Power-ups: ' + o.used.join(', ') + '.' : ''), 3.2);
    newTurn(); startLoop();
  }
  function say(t, secs) { if (!bt) return; bt.msg = t; bt.msgT = secs || 2; var l = $('mb-live'); if (l) l.textContent = t; }
  function newTurn() {
    if (!bt.net) {   // the trainer decides first and gives away a hint (true most of the time on the easier trainers)
      bt.foeMove = aiPick(); var T = bt.T, honest = bt.me.leaf > 0 ? 1 : T.honest == null ? 0.7 : T.honest, shown = bt.foeMove;
      if (Math.random() > honest) { var o = MOVES.filter(function (m) { return m !== bt.foeMove; }); shown = o[Math.floor(Math.random() * o.length)]; }
      bt.tell = shown; if (bt.me.leaf > 0) bt.me.leaf--;
    } else bt.tell = null;
    renderMoves();
  }
  function renderMoves() {
    var box = $('mb-moves'); box.innerHTML = ''; if (!bt) return;
    MOVES.forEach(function (id, i) {
      var m = MV(id), b = el('button', 'mb-mv' + (bt.myMove === id ? ' on' : '')); b.type = 'button'; b.setAttribute('data-move', id); b.style.borderColor = m.col;
      b.appendChild(document.createTextNode((i + 1) + '. ' + m.icon + ' ' + m.name)); b.appendChild(el('small', null, 'beats ' + MV(m.beats).name));
      b.setAttribute('aria-label', m.name + '. ' + m.desc); b.disabled = !canPick();
      b.addEventListener('click', function () { pick(i); }); box.appendChild(b);
    });
    $('mb-turn').textContent = bt.over ? '' : 'Turn ' + bt.turn + (bt.tell ? ' · Hint: ' + bt.foe.s.name + ' ' + MV(bt.tell).tell + ' (' + MV(bt.tell).name + '?)' : '');
  }
  function canPick() { return bt && !bt.over && !bt.busy && !bt.myMove; }
  function pick(i) {
    if (!canPick()) return; var id = MOVES[i]; if (!id) return;
    bt.myMove = id; bt.hist.push(id); renderMoves();
    if (bt.net) { try { bt.net.send({ k: 'move', turn: bt.turn, m: id }); } catch (e) {} var q = bt.pending[bt.turn]; if (q && !bt.foeMove) { bt.foeMove = q; delete bt.pending[bt.turn]; } if (!bt.foeMove) { say(Lr('wait', { nick: bt.foe.nick }), 60); bt.waitT = 0; } }
    if (bt.foeMove) resolve();
  }
  function aiPick() {
    var T = bt.T || {}, r = Math.random();
    if (T.practice) return MOVES[Math.floor(Math.random() * 3)];
    if (bt.hist.length && r < (T.smart || 0)) { var cnt = { atk: 0, blk: 0, sup: 0 }; bt.hist.slice(-3).forEach(function (m) { cnt[m]++; }); var fav = MOVES.reduce(function (a, b) { return cnt[b] > cnt[a] ? b : a; }, bt.hist[bt.hist.length - 1]); return counterOf(fav); }
    if (T.favor && Math.random() < 0.4) return T.favor;
    return MOVES[Math.floor(Math.random() * 3)];
  }
  // One turn, worked out the same way in both games: sides go in a fixed order (A then B), and the stage item comes from seed + turn.
  function bump(u, v, base, kind, out) {   // u wins the exchange and bumps v
    if (v.shield > 0) { v.shield--; out.push({ t: 'shield', who: v }); return; }
    var mult = 1, notes = [];
    if (kind === 'atk' && u.poi > 0) { u.poi--; mult *= 2; notes.push('Poi Power!'); }
    if (kind === 'sup' && u.star) { u.star = 0; mult *= 2; notes.push('Mana Star!'); }
    if (kind === 'sup' && u.spurs) mult *= 1.3;
    if (u.coco) { u.coco = 0; mult *= 1.5; notes.push('Coconut power!'); }
    if (u.charge && kind !== 'blk') { u.charge = 0; mult *= 1.25; }
    v.pct = Math.min(999, v.pct + base.pct);
    var lv = (u.s.lvl - 1) * 0.03 - (v.s.lvl - 1) * 0.02, kb = base.kb * (1 + v.pct / 50) * (u.s.power || 1) * (1 + lv) * mult * (v.kbMul || 1) / (v.s.weight || 1);
    kb = Math.round(kb * 10) / 10; var dir = v.key === 'A' ? -1 : 1, nx = v.x + dir * kb, ko = v.key === 'A' ? nx < EDGE_L - 12 : nx > EDGE_R + 12;
    out.push({ t: 'hit', who: u, to: v, kind: kind, pct: base.pct, kb: kb, from: v.x, x: nx, ko: ko, notes: notes });
    v.x = nx; if (ko) { v.feathers--; v.pct = 0; v.x = HOME[v.key]; }
  }
  function resolve() {
    var r = rng(hash(bt.seed + ':' + bt.turn)), A = bt.me.key === 'A' ? bt.me : bt.foe, B = A === bt.me ? bt.foe : bt.me;
    var mA = A === bt.me ? bt.myMove : bt.foeMove, mB = B === bt.me ? bt.myMove : bt.foeMove, ev = [], win = null;
    [A, B].forEach(function (s) { s.x = Math.round((s.x + (HOME[s.key] - s.x) * 0.25) * 10) / 10; });   // both walk back toward the middle a little
    ev.push({ t: 'moves', a: mA, b: mB });
    if (mA === mB) {
      if (mA === 'atk') { bump(A, B, HIT('clashAtk'), 'clash', ev); bump(B, A, HIT('clashAtk'), 'clash', ev); ev.push({ t: 'say', text: 'Clash! Both moa rush and bounce apart.' }); }
      else if (mA === 'sup') { bump(A, B, HIT('clashSup'), 'clash', ev); bump(B, A, HIT('clashSup'), 'clash', ev); ev.push({ t: 'say', text: 'Super clash! Sparks everywhere.' }); }
      else { A.charge = B.charge = 0; ev.push({ t: 'say', text: 'Both moa block. Nothing happens!' }); }
    } else {
      win = beats(mA, mB) ? A : B; var lose = win === A ? B : A, wm = win === A ? mA : mB;
      bump(win, lose, HIT(wm), wm, ev); if (wm === 'blk') win.charge = 1;
      ev.push({ t: 'say', text: win.s.name + '\'s ' + MV(wm).name + ' beats ' + MV(wm === mA ? mB : mA).name + '!' + (wm === 'blk' ? ' The rush bounces back. Next hit +25%.' : '') });
    }
    // the stage item: the winner of the turn grabs it; a new one drops every 3 turns
    if (bt.item && win) { var d = bt.item; bt.item = null; ev.push({ t: 'grab', who: win, item: d });
      if (d.id === 'coco') win.coco = 1; else if (d.id === 'star') win.star = 1; else if (d.id === 'lei') win.shield++; else if (d.id === 'pine') win.pct = Math.max(0, win.pct - 15); }
    var roll = r(); if (!bt.item && bt.turn % 3 === 2) { var ds = cfg.drops || DEFAULT.drops; bt.item = { id: ds[Math.floor(roll * ds.length) % ds.length].id, x: 480, t: 0 }; ev.push({ t: 'drop', item: bt.item }); }
    bt.queue = ev; bt.busy = 1; bt.step = 0; bt.stepT = 0; bt.myMove = null; bt.foeMove = null; renderMoves();
  }
  function itemDef(id) { return (cfg.drops || DEFAULT.drops).filter(function (q) { return q.id === id; })[0] || DEFAULT.drops[0]; }
  function playEvent(e) {
    if (e.t === 'moves') {
      [['a', 'A'], ['b', 'B']].forEach(function (k) { var s = bt.me.key === k[1] ? bt.me : bt.foe, m = e[k[0]]; s.pose = m; s.poseT = 0.9; if (m === 'sup') s.spin = 0.9; SND[m] && SND[m](); });
      return 0.55;
    }
    if (e.t === 'hit') {
      var v = e.to; v.flyT = 0.7; v.fromX = v.disp; v.toX = e.ko ? (v.key === 'A' ? -80 : W + 80) : e.x; v.ko = e.ko; v.pose = 'hurt'; v.poseT = 0.7;
      bt.shake = Math.min(14, 4 + e.kb / 10); SND.hit(); for (var i = 0; i < 10; i++) bt.fx.push({ k: 'spark', x: (e.from + e.who.x) / 2, y: FLOOR - 50, vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 260, life: 0.5, col: MV(e.kind === 'clash' ? 'atk' : e.kind).col });
      var txt = (e.kind === 'clash' ? '' : e.who.s.name + ' bumps ' + v.s.name + ' +' + e.pct + '%.') + (e.notes.length ? ' ' + e.notes.join(' ') : '');
      if (e.ko) { SND.ko(); txt += ' ' + v.s.name + ' ' + Lr('ko'); bt.fx.push({ k: 'star', x: v.key === 'A' ? 40 : W - 40, y: 120, life: 1.2 }); }
      if (txt.trim()) say(txt.trim(), 1.8); return e.ko ? 1.3 : 0.8;
    }
    if (e.t === 'shield') { say(e.who.s.name + '\'s shield takes the hit!', 1.6); bt.fx.push({ k: 'ring', x: e.who.x, y: FLOOR - 40, life: 0.8 }); SND.blk(); return 0.7; }
    if (e.t === 'grab') { var d = itemDef(e.item.id); say(e.who.s.name + ' grabs the ' + d.name + ': ' + d.say + '!', 1.8); SND.item(); return 0.7; }
    if (e.t === 'drop') { var d2 = itemDef(e.item.id); say('A ' + d2.name + ' drops onto the stage! Win the next turn to grab it.', 1.8); return 0.6; }
    if (e.t === 'say') { say(e.text, 1.6); return 0.9; }
    return 0.3;
  }
  function step(dt) {
    if (!bt) return;
    if (bt.endT != null) { bt.endT -= dt; if (bt.endT <= 0) { var w = bt.endWon; bt.endT = null; end(w); return; } }
    bt.msgT = Math.max(0, bt.msgT - dt); bt.shake = Math.max(0, bt.shake - dt * 30);
    [bt.me, bt.foe].forEach(function (s) {
      s.poseT = Math.max(0, s.poseT - dt); s.spin = Math.max(0, s.spin - dt); if (s.poseT <= 0 && s.pose !== 'tired' && s.pose !== 'win') s.pose = 'idle';
      s.show += (s.pct - s.show) * Math.min(1, dt * 6);
      if (s.flyT > 0) { s.flyT -= dt; var k = 1 - Math.max(0, s.flyT) / 0.7; s.dx = s.fromX + (s.toX - s.fromX) * k; s.dy = -Math.sin(k * Math.PI) * (s.ko ? 160 : 40) - (s.ko ? k * 120 : 0); if (s.flyT <= 0) { s.dx = null; s.dy = 0; s.disp = s.ko ? HOME[s.key] : s.toX; if (s.ko) { s.ko = false; s.cloud = 1.2; } } }
      else s.disp += (s.x - s.disp) * Math.min(1, dt * 5);   // walk back toward its spot
      if (s.cloud > 0) s.cloud = Math.max(0, s.cloud - dt);
    });
    bt.fx.forEach(function (q) { q.life -= dt; if (q.k === 'spark') { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 600 * dt; } }); bt.fx = bt.fx.filter(function (q) { return q.life > 0; });
    if (bt.item) bt.item.t += dt;
    if (bt.net && !bt.busy && bt.myMove && !bt.foeMove && !bt.over) { bt.waitT += dt; if (bt.waitT > 75) { say(Lr('left', { nick: bt.foe.nick }), 6); end(null); return; } }
    if (bt.busy) {
      bt.stepT -= dt;
      if (bt.stepT <= 0) {
        if (bt.step < bt.queue.length) { bt.stepT = playEvent(bt.queue[bt.step]); bt.step++; }
        else {
          bt.busy = 0; var lost = bt.me.feathers <= 0, won = bt.foe.feathers <= 0;
          if (won || lost) { var loser = won ? bt.foe : bt.me, winner = won ? bt.me : bt.foe; loser.pose = 'tired'; winner.pose = 'win'; crowSnd(); say(loser.s.name + ' ' + (won ? Lr('win') : Lr('lose')), 4); bt.over = true; bt.endT = 2.2; bt.endWon = won; renderMoves(); }
          else { bt.turn++; newTurn(); say(Lr('pick'), 1.5); }
          setTimeout(function () { var f = root.querySelector('.mb-mv:not([disabled])'); if (f && view === 'play') f.focus(); }, 30);
        }
      }
    }
  }
  function end(won) {
    if (!bt) return; var b = bt; b.over = true; stopLoop(); var P = prog(), lines = [], T = b.T;
    if (won !== null) {
      var res = { won: won, net: !!b.net, trainer: T && T.id, foeNick: b.foe.nick, foeLvl: b.foe.s.lvl, moa: P.pick, feathersLeft: b.me.feathers };
      if (won) P.wins++; else P.losses++;
      var id = P.pick, xp = won ? 10 + 3 * b.foe.s.lvl : 4; if (T && T.practice) xp = Math.round(xp * 0.5); if (!b.net && opts.perks && opts.perks.xpMul) xp = Math.round(xp * opts.perks.xpMul);   // the moa registry (KHPA vital records)
      P.xp[id] = (P.xp[id] | 0) + xp; var lv = lvlOf(id), up = false; while (lv < 10 && P.xp[id] >= 20 * lv) { P.xp[id] -= 20 * lv; lv++; up = true; } P.lvl[id] = lv;
      lines.push(moaDef(id).name + ' +' + xp + ' XP' + (up ? ' · Level up! Now Lv ' + lv : '') + '.');
      if (won && T && !T.practice && !P.beat[T.id]) { P.beat[T.id] = true; res.first = true; if (T.badge) P.badge = true; }
      changed(); lines = lines.concat(opts.onResult ? (opts.onResult(b.net ? 'net' : 'gym', res) || []) : []);
    }
    setView('result'); $('mb-rh').textContent = won === null ? 'Battle over' : won ? 'You win!' : 'Good battle!';
    var body = $('mb-rbody'); body.innerHTML = '';
    [won === null ? Lr('left', { nick: b.foe.nick }) : (won ? b.foe.s.name : b.me.s.name) + ' sat down for a rest. Everyone shakes hands (and wings).'].concat(lines).forEach(function (t) { body.appendChild(el('p', null, t)); });
    var act = $('mb-ract'); act.innerHTML = '';
    function btn(t, alt, f) { var x = el('button', 'mb-btn' + (alt ? ' alt' : ''), t); x.type = 'button'; x.addEventListener('click', f); act.appendChild(x); return x; }
    if (!b.net) { btn('Battle again', true, function () { startGym(T); }); btn('Back to the gym', false, showMenu); }
    btn(b.net ? 'Back to the island' : 'Leave the gym', !!b.net, close);
    setTimeout(function () { var f = act.querySelector('.mb-btn'); if (f) f.focus(); }, 40);
    bt = null;
  }

  /* ---------- drawing ---------- */
  function sideX(s) { return s.dx != null ? s.dx : s.disp; }
  function drawMoa(s, t, flip) {
    var d = s.s, x = sideX(s), y = FLOOR + (s.dy || 0), k = s.poseT, pose = s.pose, bob = Math.sin(t * 3 + (flip ? 1 : 0)) * 2, sc = 1.25;
    var dx = 0, head = 0, wing = 0, sit = pose === 'tired' ? 1 : 0, rot = 0;
    if (pose === 'atk') { dx = Math.sin((0.9 - k) / 0.9 * Math.PI) * 60; head = 0.35; }
    if (pose === 'blk') { wing = 1.3; head = -0.1; }
    if (pose === 'sup') { rot = s.spin > 0 ? (0.9 - s.spin) * 14 : 0; dx = Math.sin((0.9 - k) / 0.9 * Math.PI) * 40; }
    if (pose === 'win') head = -0.7;
    if (pose === 'hurt') rot = (flip ? 1 : -1) * 0.5;
    if (s.cloud > 0) { g.fillStyle = 'rgba(255,255,255,' + Math.min(1, s.cloud) + ')'; [[-30, 8, 26], [0, 0, 32], [30, 8, 26]].forEach(function (c) { g.beginPath(); g.arc(x + c[0], FLOOR + 14 + c[1], c[2], 0, 6.283); g.fill(); }); }
    g.save(); g.translate(x + (flip ? -dx : dx), y + (sit ? 10 : bob)); if (rot) g.rotate(rot); g.scale(flip ? -sc : sc, sc);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(0, 4 - (s.dy ? s.dy / sc : 0), 36, 7, 0, 0, 6.283); g.fill();
    if (!sit) { g.strokeStyle = '#e08a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-6, -14); g.lineTo(-8, 2); g.moveTo(8, -14); g.lineTo(8, 2); g.stroke(); }
    (d.tail || ['#2f6b3a', '#d4af37', '#b3262b']).forEach(function (c, i) { g.fillStyle = c; g.save(); g.translate(-26, -44); g.rotate(-0.9 + i * 0.35); g.beginPath(); g.ellipse(-4, -18, d.hen ? 7 : 8, d.hen ? 16 : 26, 0, 0, 6.283); g.fill(); g.restore(); });
    g.fillStyle = d.body; g.beginPath(); g.ellipse(0, -32 + sit * 8, 30, 22, 0, 0, 6.283); g.fill();
    if (d.speckle) { g.fillStyle = 'rgba(255,255,255,.55)'; for (var i = 0; i < 9; i++) { g.beginPath(); g.arc(-18 + (i * 7) % 36, -40 + (i * 11) % 18, 2, 0, 6.283); g.fill(); } }
    g.fillStyle = d.wing; g.save(); g.translate(pose === 'blk' ? 14 : -2, -34 + sit * 8); g.rotate(-wing); g.beginPath(); g.ellipse(-4, 0, 16, 10, -0.3, 0, 6.283); g.fill(); g.restore();
    g.save(); g.translate(22, -56 + sit * 8); g.rotate(head);
    g.fillStyle = d.body; g.beginPath(); g.arc(0, 0, 12, 0, 6.283); g.fill();
    g.fillStyle = '#d2232a'; [[-4, -12], [2, -14], [8, -11]].forEach(function (q) { g.beginPath(); g.arc(q[0], q[1], d.hen ? 3.5 : 5, 0, 6.283); g.fill(); }); g.beginPath(); g.ellipse(8, 10, 3, d.hen ? 4 : 6, 0, 0, 6.283); g.fill();
    g.fillStyle = '#f2c14e'; g.beginPath(); g.moveTo(10, -2); g.lineTo(22, pose === 'win' ? -6 : 1); g.lineTo(10, 4); g.closePath(); g.fill();
    g.fillStyle = '#111'; if (sit || pose === 'hurt') { g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(1, -3); g.lineTo(7, -3); g.stroke(); } else { g.beginPath(); g.arc(4, -3, 2.2, 0, 6.283); g.fill(); }
    if (d.bandana) { g.fillStyle = '#b3262b'; g.fillRect(-11, -8, 22, 4); g.fillStyle = '#d4af37'; g.fillRect(-11, -4, 22, 3); g.fillStyle = '#2f6b3a'; g.fillRect(-11, -1, 22, 3); }
    g.restore(); g.restore();
    if (pose === 'blk' || s.shield > 0) { g.strokeStyle = pose === 'blk' ? 'rgba(127,211,107,.85)' : 'rgba(255,170,200,.7)'; g.lineWidth = pose === 'blk' ? 5 : 3; g.beginPath(); g.arc(x, y - 40, 62, 0, 6.283); g.stroke(); }
    if (s.spin > 0) { g.fillStyle = '#ffd34d'; for (var j = 0; j < 5; j++) { var a = t * 12 + j * 1.256; g.beginPath(); g.arc(x + Math.cos(a) * 58, y - 40 + Math.sin(a) * 24, 5, 0, 6.283); g.fill(); } }
    if (sit) { g.fillStyle = '#fff6e6'; g.font = '700 20px system-ui,sans-serif'; g.textAlign = 'center'; g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3); g.fillText('z z', x + (flip ? -30 : 30), y - 110); g.globalAlpha = 1; }
  }
  function hud(s, x, align) {   // Smash-style: the big % and the feathers left
    var k = clamp(s.show / 150, 0, 1), col = 'rgb(255,' + Math.round(246 - 140 * k) + ',' + Math.round(230 - 200 * k) + ')';
    g.fillStyle = 'rgba(18,26,40,.82)'; g.fillRect(x - 110, H - 96, 220, 86);
    g.textAlign = 'center'; g.fillStyle = '#fff6e6'; g.font = '700 16px system-ui,sans-serif'; g.fillText(s.s.name + ' · Lv ' + s.s.lvl + (s.nick && s.nick !== 'You' ? ' · ' + s.nick : ''), x, H - 76);
    g.font = '900 38px system-ui,sans-serif'; g.fillStyle = col; g.fillText(Math.round(s.show) + '%', x, H - 38);
    g.font = '20px system-ui,sans-serif'; var fe = ''; for (var i = 0; i < s.max; i++) fe += i < s.feathers ? '🪶' : '·'; g.fillStyle = '#fff6e6'; g.fillText(fe, x, H - 16);
    var tags = []; if (s.shield) tags.push('🛡' + (s.shield > 1 ? '×' + s.shield : '')); if (s.coco) tags.push('🥥'); if (s.star) tags.push('⭐'); if (s.charge) tags.push('+25%'); if (s.poi) tags.push('Poi×' + s.poi);
    if (tags.length) { g.font = '700 15px system-ui,sans-serif'; g.fillText(tags.join(' '), x, H - 104); }
  }
  function draw() {
    var t = performance.now() / 1000; if (!bt) return;
    g.save(); if (bt.shake > 0) g.translate((Math.random() - 0.5) * bt.shake, (Math.random() - 0.5) * bt.shake);
    var sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#5fa9dc'); sky.addColorStop(0.62, '#bfe2f5'); sky.addColorStop(0.63, '#2c78a8'); sky.addColorStop(1, '#1f5f8b'); g.fillStyle = sky; g.fillRect(-20, -20, W + 40, H + 40);
    g.fillStyle = '#6f7fa0'; g.beginPath(); g.moveTo(80, 336); g.quadraticCurveTo(360, 150, 640, 336); g.fill();   // Mauna Kea across the bay
    g.fillStyle = '#f4f7fb'; g.beginPath(); g.moveTo(292, 252); g.quadraticCurveTo(360, 232, 428, 252); g.lineTo(408, 259); g.lineTo(388, 253); g.lineTo(366, 261); g.lineTo(344, 253); g.lineTo(322, 259); g.closePath(); g.fill();   // snow on the summit
    g.fillStyle = '#2f6b3a'; for (var i = 0; i < 7; i++) { g.beginPath(); g.arc(30 + i * 150, 336, 40, Math.PI, 0); g.fill(); }   // banyan line on the shore
    g.fillStyle = 'rgba(255,255,255,.85)'; [[140, 70], [520, 50], [820, 95]].forEach(function (c, j) { var cx = (c[0] + t * 8 * (j + 1)) % (W + 160) - 80; g.beginPath(); g.arc(cx, c[1], 22, 0, 6.283); g.arc(cx + 24, c[1] - 8, 26, 0, 6.283); g.arc(cx + 50, c[1], 20, 0, 6.283); g.fill(); });
    // the floating stage
    g.fillStyle = '#6b4a2b'; g.beginPath(); g.moveTo(EDGE_L, FLOOR + 6); g.lineTo(EDGE_R, FLOOR + 6); g.lineTo(EDGE_R - 70, FLOOR + 90); g.lineTo(EDGE_L + 70, FLOOR + 90); g.closePath(); g.fill();
    g.fillStyle = '#3f9a52'; g.fillRect(EDGE_L, FLOOR, EDGE_R - EDGE_L, 12); g.fillStyle = '#d4af37'; g.fillRect(EDGE_L, FLOOR - 2, 8, 14); g.fillRect(EDGE_R - 8, FLOOR - 2, 8, 14);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '700 18px Georgia,serif'; g.textAlign = 'center'; g.fillText(bt.net ? 'Crew battle' : (cfg.title || 'Hilo Moa Gym'), W / 2, FLOOR + 60);
    if (bt.item) { var it = itemDef(bt.item.id); g.font = '34px system-ui,sans-serif'; g.fillText(it.icon, bt.item.x, Math.min(FLOOR - 10, -40 + bt.item.t * 600) + Math.sin(t * 4) * 3); }
    var A = bt.me.key === 'A' ? bt.me : bt.foe, B = A === bt.me ? bt.foe : bt.me;
    drawMoa(A, t, false); drawMoa(B, t, true);
    bt.fx.forEach(function (q) {
      if (q.k === 'spark') { g.fillStyle = q.col; g.globalAlpha = Math.max(0, q.life * 2); g.beginPath(); g.arc(q.x, q.y, 5, 0, 6.283); g.fill(); g.globalAlpha = 1; }
      if (q.k === 'ring') { g.strokeStyle = 'rgba(255,170,200,' + q.life + ')'; g.lineWidth = 4; g.beginPath(); g.arc(q.x, q.y, 80 - q.life * 30, 0, 6.283); g.stroke(); }
      if (q.k === 'star') { g.fillStyle = 'rgba(255,211,77,' + Math.min(1, q.life) + ')'; g.font = '700 46px system-ui,sans-serif'; g.fillText('✦', q.x, q.y + Math.sin(t * 9) * 4); }
    });
    hud(A, 240, 'left'); hud(B, W - 240, 'right');
    if (bt.tell && !bt.busy && !bt.over) { var tx = sideX(bt.foe), mv = MV(bt.tell); g.fillStyle = 'rgba(18,26,40,.88)'; g.fillRect(tx - 120, FLOOR - 190, 240, 44); g.fillStyle = mv.col; g.font = '700 17px system-ui,sans-serif'; g.fillText(mv.icon + ' ' + mv.name + '?', tx, FLOOR - 172); g.fillStyle = '#fff6e6'; g.font = '600 13px system-ui,sans-serif'; g.fillText(MV(bt.tell).tell, tx, FLOOR - 154); }
    if (bt.msgT > 0 && bt.msg) { g.fillStyle = 'rgba(18,26,40,.9)'; g.fillRect(40, 16, W - 80, 64); g.fillStyle = '#fff6e6'; g.font = '700 20px system-ui,sans-serif'; g.textAlign = 'center'; wrap(bt.msg, W / 2, 44, W - 120, 24); }
    g.restore();
  }
  function wrap(text, x, y, maxW, lh) { var words = text.split(' '), line = '', yy = y; for (var i = 0; i < words.length; i++) { var test = line + words[i] + ' '; if (g.measureText(test).width > maxW && line) { g.fillText(line.trim(), x, yy); line = words[i] + ' '; yy += lh; } else line = test; } g.fillText(line.trim(), x, yy); }

  /* ---------- loop ---------- */
  function frame(now) { raf = requestAnimationFrame(frame); var dt = Math.min(0.05, (now - last) / 1000); last = now; try { step(dt); draw(); } catch (e) { if (window.console) console.error(e); } }
  function startLoop() { stopLoop(); last = performance.now(); raf = requestAnimationFrame(frame); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function isOpen() { return !!root && root.style.display === 'flex'; }
  function close() {
    if (bt && bt.net && !bt.over) { try { bt.net.send({ k: 'quit' }); } catch (e) {} }
    stopLoop(); bt = null; if (root) root.style.display = 'none'; view = 'menu'; var o = opts; opts = {}; if (o.onClose) o.onClose();
  }
  function useCfg(c) { cfg = c && c.moves && c.moves.atk ? c : DEFAULT; ['moves', 'hit', 'moa', 'trainers', 'shop', 'drops', 'lines'].forEach(function (k) { if (!cfg[k]) cfg[k] = DEFAULT[k]; }); }
  window.MoaBattle = {
    open: function (o) {
      opts = o || {}; useCfg(opts.cfg);
      build(); prog(); root.style.display = 'flex';
      if (opts.mode === 'net' && opts.net) startNet(opts.net); else showMenu();
    },
    netMsg: function (msg) {
      if (!bt || !bt.net || !msg) return;
      if (msg.k === 'quit') { if (!bt.over) { say(Lr('left', { nick: bt.foe.nick }), 5); end(null); } return; }
      if (msg.k === 'move' && MOVES.indexOf(msg.m) >= 0) {
        if (msg.turn !== bt.turn || bt.busy) { if (msg.turn >= bt.turn) bt.pending[msg.turn] = msg.m; return; }
        if (bt.foeMove) return; bt.foeMove = msg.m; if (bt.myMove) resolve();
      }
    },
    snapshot: function (P, perks, c) { if (c && c.moves) useCfg(c); else if (!cfg.moa) cfg = DEFAULT; return snapshot(P, perks); },
    close: close, isOpen: isOpen, isPlaying: function () { return isOpen() && view === 'play' && !!bt; },
    _debug: { battle: function () { return bt; }, view: function () { return view; }, pick: pick, step: step, startGym: function (id) { var T = cfg.trainers.filter(function (q) { return q.id === id; })[0]; if (T) startGym(T); },
              resolve: resolve, beats: beats, buy: buy, menu: showMenu, setFoe: function (m) { if (bt) { bt.foeMove = m; bt.tell = m; } }, MOVES: MOVES }
  };
})();
