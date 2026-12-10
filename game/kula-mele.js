/* Kula Mele: the Emporium's ipu practice games (self-contained module).
 * Used inside the Puna game (Emporium building) and on the standalone page kula-mele.html.
 *
 *   KulaMele.open({ onResult: function (gameId, result) { return 'reward text'; }, onClose: function () {}, standalone: false })
 *   KulaMele.isOpen(), KulaMele.isPlaying(), KulaMele.close()
 *
 * Everything is played on the ipu heke (double gourd drum), with its two strokes:
 *   Low   the ipu is brought straight down onto the pale (pad): a deep, resonant tone
 *   High  the side of the larger gourd is slapped with the open palm or fingers: a crisp, higher sound
 * Games:
 *   learn    Aʻo Ipu: how to hold and play the ipu, step by step, with an ipu to try. Result { done: true }
 *   paani    Pāʻani Mele: play the Low and High strokes on the beat. Three patterns. Result { song, acc (0-1), hits, total }
 *   hoopili  Hoʻopili: listen to a Low/High pattern on the ipu, then echo it. Result { rounds }
 * The practice patterns are original to the Emporium. They are not traditional hula beats, mele, chant or protocol.
 * STROKES holds the stroke labels: a hālau can put its own terms there.
 */
(function () {
  'use strict';
  var STROKES = [
    { id: 'low', name: 'Low', how: 'down on the pad', keys: '← or A' },
    { id: 'high', name: 'High', how: 'slap the side', keys: '→ or D' }
  ];
  // Patterns: [beat, stroke] with stroke 0 = Low, 1 = High. Original practice patterns, not traditional beats.
  var SONGS = [
    { id: 'steady', name: 'Pattern 1 · Steady', bpm: 80, pattern: [[0, 0], [1, 1], [2, 0], [3, 1], [4, 0], [5, 1], [6, 0], [7, 1], [8, 0], [9, 1], [10, 1], [11, 1], [12, 0], [13, 1], [14, 0], [15, 1]] },
    { id: 'doubles', name: 'Pattern 2 · Doubles', bpm: 88, pattern: [[0, 0], [1, 1], [1.5, 1], [2, 0], [3, 1], [4, 0], [5, 1], [5.5, 1], [6, 0], [7, 1], [8, 0], [9, 1], [9.5, 1], [10, 0], [11, 1], [11.5, 1], [12, 0], [13, 1], [13.5, 1], [14, 0], [15, 0]] },
    { id: 'sync', name: 'Pattern 3 · Syncopated', bpm: 96, pattern: [[0, 0], [1, 1], [1.5, 0], [2.5, 1], [3, 1], [4, 0], [5, 1], [5.5, 0], [6.5, 1], [7, 1], [8, 0], [8.5, 0], [9.5, 1], [10, 1], [11, 0], [11.5, 1], [12.5, 1], [13, 0], [14, 1], [14.5, 1], [15, 0]] }
  ];
  // Aʻo Ipu: the lesson. Each line traces to the sources listed at the end.
  var LESSON = [
    { h: 'The ipu heke', p: 'The ipu heke is a drum made from two gourds joined at the neck, the smaller one on top, with a hole in the top to let the sound out. The hoʻopaʻa, the chanter, plays it to keep the rhythm for the chant and the dancers.' },
    { h: 'Hold it by the neck', p: 'Kneel, and hold the ipu by its neck with one hand. Your other hand stays free to slap the side. Rest it so the bottom gourd is just above the pale, the pad in front of you, woven from lauhala or made of kapa.' },
    { h: 'Low: down on the pad', p: 'Bring the ipu straight down onto the pale for a deep, resonant tone. Land on the side of the base, never on the piko, the center of the bottom, and land straight: hitting on the rim can crack the gourd.', try: 0 },
    { h: 'High: slap the side', p: 'Slap the side of the larger gourd with your open palm or your fingers for a crisp, higher sound.', try: 1 },
    { h: 'Put them together', p: 'Try this practice pattern: Low, High, High, Low. Press Hear it to listen first, then play it on the pads.', pattern: [0, 1, 1, 0] },
    { h: 'Keep the rhythm', p: 'I leʻa ka hula i ka hoʻopaʻa: the hula is pleasing because of the drummer. Each beat learned on the ipu goes with different hula steps, and dancers practice until their feet move to the drumming. The beats in these games are practice patterns made in the Emporium. Learn real beats, and the protocol around the ipu, from a kumu hula.' }
  ];
  var SOURCES = [
    { label: 'Grinnell College Musical Instrument Collection: ipu (Roger Vetter)', url: 'https://omeka-s.grinnell.edu/s/MusicalInstruments/item/2675' },
    { label: 'Ke Ola Magazine: Hula Instruments, the Rhythm of the Dance (Denise Laitinen, 2013)', url: 'https://keolamagazine.com/culture/hula-instruments/' },
    { label: 'Ke Ola Magazine: Hula is Pleasing Because of the Drummer (Leilehua Yuen, 2017)', url: 'https://keolamagazine.com/culture/hula-pleasing-drummer/' },
    { label: 'Hawaiʻi Alive: Ipu heke', url: 'https://www.hawaiialive.org/resource/ipu-heke' }
  ];
  var BEST_KEY = 'khpa_kulamele_best';
  var root = null, opts = {}, view = 'menu', actx = null, best = {}, noiseBuf = null;
  try { best = JSON.parse(localStorage.getItem(BEST_KEY) || '{}') || {}; } catch (e) { best = {}; }
  function saveBest() { try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- audio: the two ipu strokes, synthesised ---------- */
  function audio() {
    try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; }
  }
  function clock() { return actx ? actx.currentTime : performance.now() / 1000; }
  function tone(when, freq, dur, vol, type) {
    if (!actx) return;
    var o = actx.createOscillator(), g = actx.createGain(); o.type = type || 'triangle'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.0001, when + dur); o.connect(g); g.connect(actx.destination); o.start(when); o.stop(when + dur + 0.02);
  }
  function noise() {
    if (!noiseBuf) { var n = Math.floor(actx.sampleRate * 0.25); noiseBuf = actx.createBuffer(1, n, actx.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    return noiseBuf;
  }
  function env(g, when, peak, dur) { g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(peak, when + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, when + dur); }
  function sweep(when, f0, f1, dur, peak) {
    var o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f0, when); o.frequency.exponentialRampToValueAtTime(f1, when + dur * 0.5); env(g, when, peak, dur);
    o.connect(g); g.connect(actx.destination); o.start(when); o.stop(when + dur + 0.02);
  }
  function burst(when, type, freq, q, peak, dur) {
    var s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(); s.buffer = noise(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    env(g, when, peak, dur); s.connect(f); f.connect(g); g.connect(actx.destination); s.start(when); s.stop(when + dur + 0.02);
  }
  function ipuSound(when, k, vol) {
    if (!actx) return; vol = vol == null ? 0.9 : vol;
    if (k === 0) { sweep(when, 150, 72, 0.5, vol * 0.85); sweep(when, 230, 160, 0.3, vol * 0.25); burst(when, 'lowpass', 380, 0.7, vol * 0.5, 0.06); }   // down on the pad: deep thump, gourd ring
    else { burst(when, 'bandpass', 1900, 0.9, vol * 0.75, 0.09); sweep(when, 360, 280, 0.14, vol * 0.3); }                                                  // slap on the side: crisp, higher
  }

  /* ---------- the ipu, drawn (shared by all three games) ---------- */
  var fx = { low: 9, high: 9 };   // seconds since the last stroke of each kind, for the animation
  function strike(k, vol) { fx[k ? 'high' : 'low'] = 0; if (actx) ipuSound(actx.currentTime, k, vol); }
  function drawIpu(c, cx, base, s) {
    var lt = fx.low, ht = fx.high, lift = (lt < 0.28 ? (lt / 0.28) : 1) * 12 * s, shake = ht < 0.15 ? Math.sin(ht * 90) * 2 * s : 0;
    // pale: the pad, woven
    c.fillStyle = '#b8955a'; c.beginPath(); c.ellipse(cx, base, 74 * s, 14 * s, 0, 0, 6.283); c.fill();
    c.strokeStyle = 'rgba(90,60,30,.45)'; c.lineWidth = 1;
    for (var i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(cx + i * 10 * s, base - 12 * s); c.lineTo(cx + i * 10 * s + 8 * s, base + 12 * s); c.stroke(); }
    if (lt < 0.35) { var k = lt / 0.35; c.strokeStyle = 'rgba(255,211,77,' + (1 - k) + ')'; c.lineWidth = 3; c.beginPath(); c.ellipse(cx, base, (50 + 50 * k) * s, (10 + 8 * k) * s, 0, 0, 6.283); c.stroke(); }
    var by = base - 50 * s - lift, x = cx + shake;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(cx, base, 40 * s * (1 - lift / (30 * s)), 7 * s, 0, 0, 6.283); c.fill();
    // bottom gourd (larger), top gourd (smaller), the neck where they join, the hole on top
    var gr = c.createRadialGradient(x - 16 * s, by - 18 * s, 6 * s, x, by, 56 * s); gr.addColorStop(0, '#e6c48a'); gr.addColorStop(1, '#a5783f');
    c.fillStyle = gr; c.beginPath(); c.ellipse(x, by, 46 * s, 48 * s, 0, 0, 6.283); c.fill();
    var ty = by - 66 * s, gr2 = c.createRadialGradient(x - 10 * s, ty - 10 * s, 4 * s, x, ty, 36 * s); gr2.addColorStop(0, '#e6c48a'); gr2.addColorStop(1, '#a5783f');
    c.fillStyle = gr2; c.beginPath(); c.ellipse(x, ty, 30 * s, 28 * s, 0, 0, 6.283); c.fill();
    c.fillStyle = '#6b4a24'; c.fillRect(x - 15 * s, by - 46 * s, 30 * s, 8 * s);   // the join, bound with cord
    c.fillStyle = '#2b1d10'; c.beginPath(); c.ellipse(x, ty - 26 * s, 9 * s, 3.5 * s, 0, 0, 6.283); c.fill();
    // the holding hand at the neck
    c.fillStyle = '#8b5a34'; c.beginPath(); c.ellipse(x - 20 * s, by - 42 * s, 10 * s, 7 * s, -0.3, 0, 6.283); c.fill();
    // the slapping hand, at the side of the larger gourd
    var hx = x + 58 * s - (ht < 0.12 ? 10 * s : 0), hy = by + 2 * s;
    c.globalAlpha = ht < 0.4 ? 1 : 0.35; c.fillStyle = '#8b5a34'; c.beginPath(); c.ellipse(hx, hy, 9 * s, 15 * s, 0.15, 0, 6.283); c.fill(); c.globalAlpha = 1;
    if (ht < 0.2) { c.strokeStyle = 'rgba(255,211,77,' + (1 - ht / 0.2) + ')'; c.lineWidth = 3; for (var j = -1; j <= 1; j++) { c.beginPath(); c.moveTo(hx + 14 * s, hy + j * 12 * s); c.lineTo(hx + 26 * s, hy + j * 16 * s); c.stroke(); } }
  }

  /* ---------- markup + styles (scoped to #km) ---------- */
  var CSS = '' +
    '#km{position:fixed;inset:0;z-index:20;display:none;align-items:flex-start;justify-content:center;padding:16px;overflow:auto;background:rgba(10,18,32,.95);color:#f6efdc;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;touch-action:manipulation;-webkit-user-select:none;user-select:none}' +
    '#km .km-box{width:100%;max-width:760px;text-align:center;margin:auto}' +
    '#km h2{font-family:Georgia,serif;color:#d4af37;margin:0 0 4px;font-size:28px}' +
    '#km .km-sub{margin:0 0 10px;opacity:.85}' +
    '#km .km-note{font-size:14px;opacity:.8;margin:6px auto 12px;max-width:600px;line-height:1.45}' +
    '#km .km-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;text-align:left}' +
    '#km .km-card{background:rgba(255,255,255,.05);border:2px solid #d4af37;border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:8px}' +
    '#km .km-card h3{margin:0;font-family:Georgia,serif;font-size:21px;color:#d4af37}' +
    '#km .km-card p{margin:0;font-size:14px;line-height:1.45}' +
    '#km .km-best{font-size:13px;opacity:.8}' +
    '#km .km-btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 16px;font:600 16px system-ui,sans-serif;border-radius:8px;border:2px solid #d4af37;background:#2f6b3a;color:#fff;cursor:pointer}' +
    '#km .km-btn.alt{background:#d4af37;color:#14233a}' +
    '#km .km-btn:disabled{opacity:.5;cursor:default}' +
    '#km .km-btn:focus-visible,#km .km-pad:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '#km .km-row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:12px}' +
    '#km canvas{display:block;margin:0 auto;width:100%;height:auto;background:#0e1a2c;border:2px solid #d4af37;border-radius:8px;touch-action:manipulation}' +
    '#km #km-cv{max-width:680px}#km #km-ho-cv,#km #km-ao-cv{max-width:360px}' +
    '#km .km-res{min-height:28px;font-size:18px;color:#d4af37;margin-top:8px}' +
    '#km .km-pads{display:flex;gap:16px;justify-content:center;margin:12px 0}' +
    '#km .km-pad{width:min(42vw,230px);min-height:min(26vw,120px);border-radius:18px;border:3px solid #d4af37;font:700 24px system-ui,sans-serif;color:#fff;cursor:pointer;touch-action:manipulation;transition:transform .06s,filter .06s;padding:8px}' +
    '#km .km-pad.low{background:#5a3a22}#km .km-pad.high{background:#2f6b3a}' +
    '#km .km-pad.lit{filter:brightness(1.9);transform:scale(1.05)}' +
    '#km .km-pad small{display:block;font-size:14px;font-weight:500;opacity:.85;margin-top:4px}' +
    '#km .km-status{font-size:20px;min-height:30px;font-family:Georgia,serif}' +
    '#km .km-step{font-size:14px;opacity:.8;margin:0}' +
    '#km .km-lesson{text-align:left;max-width:600px;margin:8px auto 0}' +
    '#km .km-lesson h3{font-family:Georgia,serif;color:#d4af37;font-size:22px;margin:4px 0 6px}' +
    '#km .km-lesson p{font-size:17px;line-height:1.55;margin:0}' +
    '#km .km-chips{display:flex;gap:6px;justify-content:center;margin:8px 0 0;flex-wrap:wrap}' +
    '#km .km-chip{min-width:58px;padding:6px 8px;border-radius:999px;border:2px solid #d4af37;font-weight:600;font-size:14px}' +
    '#km .km-chip.ok{background:#d4af37;color:#14233a}' +
    '#km .km-src{font-size:13px;text-align:left;max-width:600px;margin:10px auto 0;opacity:.85;line-height:1.5}' +
    '#km .km-src a{color:#ffd34d}' +
    '@media (max-height:520px){#km h2{font-size:22px}#km .km-pad{min-height:72px;font-size:20px}#km .km-lesson p{font-size:15px}}';

  function padHTML(prefix) {
    return '<div class="km-pads">' + STROKES.map(function (S, i) {
      return '<button type="button" class="km-pad ' + (i ? 'high' : 'low') + '" id="' + prefix + i + '" aria-label="' + esc(S.name + ', ' + S.how) + '">' + esc(S.name) + '<small>' + esc(S.how) + ' · ' + esc(S.keys) + '</small></button>';
    }).join('') + '</div>';
  }
  function build() {
    if (root) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'km'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'km-h');
    root.innerHTML =
      '<div class="km-box">' +
      // menu
      '<section id="km-menu">' +
      '  <h2 id="km-h">Kula Mele</h2><p class="km-sub">Emporium · the ipu heke</p>' +
      '  <p class="km-note">Every game here is played on the ipu heke, the double gourd drum, with two strokes: Low, down on the pad, and High, a slap on the side. The patterns are practice patterns made in the Emporium, not traditional hula beats, mele, chant or protocol. Turn your sound on.</p>' +
      '  <div class="km-cards">' +
      '    <div class="km-card"><h3>Aʻo Ipu</h3><p>Learn the ipu: what it is, how to hold it, and the two strokes, with an ipu to try.</p><div class="km-best" id="km-best-learn"></div>' +
      '      <button class="km-btn alt" id="km-go-learn" type="button">Learn the ipu</button></div>' +
      '    <div class="km-card"><h3>Pāʻani Mele</h3><p>Keep time on the ipu. Play Low or High as each note reaches the gold line.</p><div class="km-best" id="km-best-paani"></div>' +
      SONGS.map(function (S, i) { return '      <button class="km-btn' + (i ? '' : ' alt') + '" type="button" data-song="' + i + '">' + esc(S.name) + '</button>'; }).join('') + '</div>' +
      '    <div class="km-card"><h3>Hoʻopili</h3><p>Listen to a Low and High pattern on the ipu, then echo it back. Each round adds one beat.</p><div class="km-best" id="km-best-hoopili"></div>' +
      '      <button class="km-btn alt" id="km-go-hoopili" type="button">Play Hoʻopili</button></div>' +
      '  </div>' +
      '  <div class="km-row"><button class="km-btn" id="km-close" type="button">Close</button></div>' +
      '</section>' +
      // aʻo ipu
      '<section id="km-learn" hidden>' +
      '  <h2>Aʻo Ipu</h2><p class="km-step" id="km-ao-step"></p>' +
      '  <canvas id="km-ao-cv" width="360" height="230" aria-label="The ipu heke on its pad. It moves when you play a stroke."></canvas>' +
      '  <div class="km-lesson" aria-live="polite"><h3 id="km-ao-h"></h3><p id="km-ao-p"></p></div>' +
      '  <div class="km-chips" id="km-ao-chips"></div><div class="km-res" id="km-ao-res" aria-live="polite"></div>' +
      padHTML('km-ao-pad') +
      '  <div class="km-row"><button class="km-btn" id="km-ao-prev" type="button">Previous</button><button class="km-btn" id="km-ao-hear" type="button">Hear it</button><button class="km-btn alt" id="km-ao-next" type="button">Next</button><button class="km-btn" id="km-back0" type="button">Back to the games</button></div>' +
      '  <div class="km-src" id="km-ao-src"></div>' +
      '</section>' +
      // pāʻani mele
      '<section id="km-paani" hidden>' +
      '  <h2 id="km-paani-h">Pāʻani Mele</h2><p class="km-sub" id="km-song-name"></p>' +
      '  <canvas id="km-cv" width="680" height="220" aria-label="Two lanes of notes travel left toward a gold line by the ipu: High notes on the top lane, Low notes on the bottom lane."></canvas>' +
      '  <div class="km-res" id="km-paani-res" aria-live="polite"></div>' +
      padHTML('km-pa-pad') +
      '  <div class="km-row"><button class="km-btn alt" id="km-begin" type="button">Begin</button><button class="km-btn" id="km-back1" type="button">Back</button></div>' +
      '  <p class="km-note">Low: ← or A (or tap the lower half of the lanes). High: → or D (or the upper half). Space or Enter to begin.</p>' +
      '</section>' +
      // hoʻopili
      '<section id="km-hoopili" hidden>' +
      '  <h2>Hoʻopili</h2><p class="km-sub">Listen, then echo on the ipu</p>' +
      '  <canvas id="km-ho-cv" width="360" height="200" aria-hidden="true"></canvas>' +
      '  <div class="km-status" id="km-ho-status" aria-live="polite">Press Start, then listen.</div>' +
      padHTML('km-pad') +
      '  <div class="km-row"><button class="km-btn alt" id="km-ho-start" type="button">Start</button><button class="km-btn" id="km-back2" type="button">Back</button></div>' +
      '</section>' +
      '</div>';
    document.body.appendChild(root);
    root.querySelectorAll('[data-song]').forEach(function (b) { b.addEventListener('click', function () { showPaani(+b.getAttribute('data-song')); }); });
    $('km-go-learn').addEventListener('click', function () { showLearn(0); });
    $('km-go-hoopili').addEventListener('click', showHoopili);
    $('km-close').addEventListener('click', close);
    ['km-back0', 'km-back1', 'km-back2'].forEach(function (id) { $(id).addEventListener('click', function () { stopAll(); show('menu'); }); });
    $('km-begin').addEventListener('click', beginPaani);
    $('km-cv').addEventListener('pointerdown', function (e) { e.preventDefault(); var r = $('km-cv').getBoundingClientRect(); tapPaani((e.clientY - r.top) / r.height < 0.5 ? 1 : 0); });
    $('km-ho-start').addEventListener('click', startHoopili);
    $('km-ao-prev').addEventListener('click', function () { showLearn(ao.step - 1); });
    $('km-ao-next').addEventListener('click', function () { if (ao.step >= LESSON.length - 1) finishLearn(); else showLearn(ao.step + 1); });
    $('km-ao-hear').addEventListener('click', hearLesson);
    [0, 1].forEach(function (i) {
      $('km-pad' + i).addEventListener('pointerdown', function (e) { e.preventDefault(); padPress(i); });
      $('km-pa-pad' + i).addEventListener('pointerdown', function (e) { e.preventDefault(); tapPaani(i); });
      $('km-ao-pad' + i).addEventListener('pointerdown', function (e) { e.preventDefault(); learnPress(i); });
      // keyboard users: Enter or Space on a focused pad plays it once
      ['km-pad', 'km-pa-pad', 'km-ao-pad'].forEach(function (pre) { $(pre + i).addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); e.stopPropagation(); press(i); } }); });
    });
    window.addEventListener('keydown', onKey, true);
  }

  function show(v) {
    view = v;
    ['menu', 'learn', 'paani', 'hoopili'].forEach(function (k) { $('km-' + k).hidden = v !== k; });
    if (v === 'menu') { renderBest(); }
    startDraw();
  }
  function renderBest() {
    var p = best.paani || {}, parts = SONGS.map(function (s) { return p[s.id] != null ? s.name.split(' · ')[0] + ': ' + p[s.id] + '%' : null; }).filter(Boolean);
    $('km-best-learn').textContent = best.learn ? 'Lesson finished' : 'Start here';
    $('km-best-paani').textContent = parts.length ? 'Best: ' + parts.join(' · ') : 'No score yet';
    $('km-best-hoopili').textContent = best.hoopili != null ? 'Best: ' + best.hoopili + ' rounds' : 'No score yet';
  }
  function press(i) { if (view === 'paani') tapPaani(i); else if (view === 'hoopili') padPress(i); else if (view === 'learn') learnPress(i); }
  function onKey(e) {
    if (!isOpen()) return;
    e.stopPropagation();
    if (e.code === 'Escape') { e.preventDefault(); if (view === 'menu') close(); else { stopAll(); show('menu'); } return; }
    if (e.repeat) return;
    var low = e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyF', high = e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'KeyJ';
    if (view !== 'menu' && (low || high)) { e.preventDefault(); press(low ? 0 : 1); return; }
    if (view === 'paani' && (e.code === 'Space' || e.code === 'Enter') && !pa.running && !(e.target && e.target.classList && e.target.classList.contains('km-pad'))) { e.preventDefault(); beginPaani(); return; }
    if (view === 'hoopili' && (e.code === 'Space' || e.code === 'Enter') && (ho.phase === 'idle' || ho.phase === 'over') && !(e.target && e.target.classList && e.target.classList.contains('km-pad'))) { e.preventDefault(); startHoopili(); }
  }
  function flash(prefix, i, ms) { var el = $(prefix + i); if (!el) return; el.classList.add('lit'); setTimeout(function () { el.classList.remove('lit'); }, ms || 200); }

  /* ---------- drawing loop for the ipu canvases ---------- */
  var draw = { raf: 0, last: 0 };
  function startDraw() { if (!draw.raf) { draw.last = performance.now(); draw.raf = requestAnimationFrame(frame); } }
  function frame(now) {
    draw.raf = 0; if (!isOpen()) return;
    var dt = Math.min(0.1, (now - draw.last) / 1000); draw.last = now; fx.low += dt; fx.high += dt;
    if (view === 'learn') drawSmall($('km-ao-cv'), 230);
    else if (view === 'hoopili') drawSmall($('km-ho-cv'), 200);
    else if (view === 'paani') { if (pa.running) loopPaani(); else drawPaani(clock()); }
    if (view !== 'menu') draw.raf = requestAnimationFrame(frame);
  }
  function drawSmall(cv, h) {
    var c = cv.getContext('2d'); c.fillStyle = '#0e1a2c'; c.fillRect(0, 0, 360, h);
    drawIpu(c, 170, h - 26, h > 210 ? 1.15 : 1);
    c.font = '600 14px system-ui'; c.fillStyle = '#f6efdc'; c.textAlign = 'left'; c.fillText('pale (pad)', 12, h - 10);
  }

  /* ---------- Aʻo Ipu (learn) ---------- */
  var ao = { step: 0, got: [], timers: [] };
  function showLearn(i) {
    audio(); clearAo(); ao.step = Math.max(0, Math.min(LESSON.length - 1, i)); ao.got = [];
    var L = LESSON[ao.step]; show('learn');
    $('km-ao-step').textContent = 'Step ' + (ao.step + 1) + ' of ' + LESSON.length;
    $('km-ao-h').textContent = L.h; $('km-ao-p').textContent = L.p; $('km-ao-res').textContent = L.try != null ? 'Try it: play ' + STROKES[L.try].name + '.' : '';
    $('km-ao-prev').disabled = ao.step === 0; $('km-ao-next').textContent = ao.step === LESSON.length - 1 ? 'Finish' : 'Next';
    $('km-ao-hear').hidden = !L.pattern && L.try == null;
    renderChips();
    $('km-ao-src').innerHTML = ao.step === 0 || ao.step === LESSON.length - 1 ? 'Sources: ' + SOURCES.map(function (s) { return '<a href="' + s.url + '" target="_blank" rel="noopener">' + esc(s.label) + '</a>'; }).join(' · ') : '';
    setTimeout(function () { var f = $('km-ao-next'); if (f && view === 'learn') f.focus(); }, 30);
  }
  function renderChips() {
    var L = LESSON[ao.step], box = $('km-ao-chips'); box.innerHTML = '';
    if (!L.pattern) return;
    L.pattern.forEach(function (k, j) { var c = document.createElement('span'); c.className = 'km-chip' + (j < ao.got.length ? ' ok' : ''); c.textContent = STROKES[k].name; box.appendChild(c); });
  }
  function clearAo() { ao.timers.forEach(clearTimeout); ao.timers = []; }
  function hearLesson() {
    audio(); clearAo(); var L = LESSON[ao.step], seq = L.pattern || (L.try != null ? [L.try, L.try] : []), gap = 650;
    seq.forEach(function (k, j) { ao.timers.push(setTimeout(function () { strike(k); flash('km-ao-pad', k, gap * 0.5); }, 200 + j * gap)); });
    ao.got = []; renderChips();
  }
  function learnPress(k) {
    audio(); strike(k); flash('km-ao-pad', k, 160);
    var L = LESSON[ao.step], res = $('km-ao-res');
    if (L.try != null) res.textContent = k === L.try ? 'Maikaʻi! That is the ' + STROKES[k].name + ' stroke: ' + STROKES[k].how + '.' : 'That was ' + STROKES[k].name + '. Try ' + STROKES[L.try].name + ': ' + STROKES[L.try].how + '.';
    else if (L.pattern) {
      if (L.pattern[ao.got.length] === k) { ao.got.push(k); if (ao.got.length === L.pattern.length) { res.textContent = 'Maikaʻi! Low, High, High, Low.'; ao.done = true; ao.timers.push(setTimeout(function () { ao.got = []; renderChips(); }, 1400)); } else res.textContent = ''; }
      else { ao.got = []; res.textContent = 'Start again from the first stroke: ' + STROKES[L.pattern[0]].name + '.'; }
      renderChips();
    } else res.textContent = STROKES[k].name + ': ' + STROKES[k].how + '.';
  }
  function finishLearn() {
    var first = !best.learn; best.learn = true; saveBest();
    var extra = opts.onResult ? opts.onResult('learn', { done: true, first: first }) : '';
    stopAll(); show('menu');
    if (extra) $('km-best-learn').textContent = 'Lesson finished. ' + extra;
    setTimeout(function () { var b = root.querySelector('[data-song="0"]'); if (b) b.focus(); }, 30);
  }

  /* ---------- Pāʻani Mele: Low and High on the beat ---------- */
  var HIT_X = 150, LANE_Y = [158, 74], PXS = 230;
  var pa = { running: false, song: 0, notes: [], t0: 0, beat: 0, end: 0, perfect: 0, good: 0, miss: 0, wrong: 0, msg: '', msgT: 0 };
  function showPaani(i) { pa.song = i; pa.notes = []; $('km-song-name').textContent = SONGS[i].name + ' · ' + SONGS[i].bpm + ' BPM'; $('km-paani-res').textContent = ''; show('paani'); drawPaani(clock()); setTimeout(function () { $('km-begin').focus(); }, 30); }
  function drawPaani(now) {
    var cv = $('km-cv'), c = cv.getContext('2d'), W = 680, H = 220;
    c.fillStyle = '#0e1a2c'; c.fillRect(0, 0, W, H);
    LANE_Y.forEach(function (y, k) { c.fillStyle = k ? 'rgba(47,107,58,.25)' : 'rgba(90,58,34,.35)'; c.fillRect(HIT_X - 20, y - 26, W, 52); c.fillStyle = '#f6efdc'; c.font = '600 13px system-ui'; c.textAlign = 'right'; c.fillText(STROKES[k].name, W - 8, y - 30 + (k ? 0 : 60)); });
    c.strokeStyle = '#d4af37'; c.lineWidth = 4; c.beginPath(); c.moveTo(HIT_X, 30); c.lineTo(HIT_X, 200); c.stroke();
    pa.notes.forEach(function (n) {
      var x = HIT_X + (n.t - now) * PXS, y = LANE_Y[n.k]; if (x < HIT_X - 40 || x > W + 30) return;
      c.fillStyle = n.res === 'perfect' ? '#ffd34d' : n.res === 'good' ? '#7ee08a' : n.res === 'miss' ? '#6b3434' : n.k ? '#cfe8c4' : '#e8c9a0';
      if (n.k) { c.beginPath(); c.arc(x, y, 17, 0, 6.283); c.fill(); }   // High: round, like a slap
      else { c.beginPath(); c.ellipse(x, y, 24, 13, 0, 0, 6.283); c.fill(); }   // Low: wide, like the pad
      if (!n.res) { c.fillStyle = '#14233a'; c.font = 'bold 13px system-ui'; c.textAlign = 'center'; c.fillText(n.k ? 'H' : 'L', x, y + 5); }
    });
    drawIpu(c, 62, 206, 0.72);
    if (pa.running && now < pa.t0 + 4 * pa.beat) { c.fillStyle = '#f6efdc'; c.font = 'bold 22px Georgia'; c.textAlign = 'center'; c.fillText('Listen… ' + Math.max(1, 4 - Math.floor((now - pa.t0) / pa.beat)), 420, 30); }
    if (pa.msgT > now) { c.fillStyle = '#ffd34d'; c.font = 'bold 18px system-ui'; c.textAlign = 'center'; c.fillText(pa.msg, 420, 212); }
  }
  function beginPaani() {
    if (pa.running) return;
    audio();
    var S = SONGS[pa.song], b = 60 / S.bpm, t0 = clock() + 0.6;
    pa.beat = b; pa.t0 = t0; pa.perfect = pa.good = pa.miss = pa.wrong = 0; $('km-paani-res').textContent = '';
    pa.notes = S.pattern.map(function (q) { return { t: t0 + (4 + q[0]) * b, k: q[1], res: null }; });
    for (var i = 0; i < 4; i++) tone(t0 + i * b, 1000, 0.05, 0.16, 'sine');   // count-in
    pa.notes.forEach(function (n) { ipuSound(n.t, n.k, 0.22); });               // a soft guide, as if a hoʻopaʻa plays along
    pa.end = pa.notes[pa.notes.length - 1].t + 0.8; pa.running = true; $('km-begin').disabled = true;
    startDraw();
  }
  function tapPaani(k) {
    if (k == null) k = 0;
    audio(); strike(k); flash('km-pa-pad', k, 140);
    if (!pa.running) return;
    var now = clock(), bestN = null, bd = 0.2, other = null;
    pa.notes.forEach(function (n) { if (!n.res) { var d = Math.abs(n.t - now); if (d < bd) { if (n.k === k) { bd = d; bestN = n; } else if (!other || d < Math.abs(other.t - now)) other = n; } } });
    if (bestN) { bestN.res = bd <= 0.07 ? 'perfect' : 'good'; pa[bestN.res]++; }
    else if (other) { pa.wrong++; pa.msg = 'That one is ' + STROKES[other.k].name; pa.msgT = now + 0.7; }
  }
  function loopPaani() {
    var now = clock();
    pa.notes.forEach(function (n) { if (!n.res && now > n.t + 0.2) { n.res = 'miss'; pa.miss++; } });
    drawPaani(now);
    if (now > pa.end) finishPaani();
  }
  function finishPaani() {
    pa.running = false; $('km-begin').disabled = false;
    var total = pa.notes.length, acc = (pa.perfect + 0.6 * pa.good) / total, hits = pa.perfect + pa.good, pct = Math.round(acc * 100), S = SONGS[pa.song];
    best.paani = best.paani || {}; if (best.paani[S.id] == null || pct > best.paani[S.id]) best.paani[S.id] = pct; saveBest();
    var msg = pct + '% accuracy (' + hits + ' of ' + total + ' strokes).';
    var extra = opts.onResult ? opts.onResult('paani', { song: S.id, acc: acc, hits: hits, total: total }) : '';
    $('km-paani-res').textContent = msg + (extra ? ' ' + extra : (acc >= 0.6 ? ' Maikaʻi! Well kept.' : ' Try again for 60% or better.'));
    setTimeout(function () { $('km-begin').focus(); }, 30);
  }

  /* ---------- Hoʻopili (echo on the ipu) ---------- */
  var ho = { phase: 'idle', seq: [], idx: 0, round: 0, timers: [] };
  function showHoopili() { audio(); ho.phase = 'idle'; $('km-ho-status').textContent = 'Press Start, then listen.'; show('hoopili'); setTimeout(function () { $('km-ho-start').focus(); }, 30); }
  function later(fn, ms) { ho.timers.push(setTimeout(fn, ms)); }
  function clearTimers() { ho.timers.forEach(clearTimeout); ho.timers = []; }
  function startHoopili() {
    audio(); clearTimers();
    ho.seq = []; ho.round = 0; $('km-ho-start').disabled = true; nextRound();
  }
  function nextRound() {
    ho.round++;
    while (ho.seq.length < ho.round + 2) ho.seq.push(Math.random() < 0.5 ? 0 : 1);
    ho.phase = 'listen'; ho.idx = 0;
    $('km-ho-status').textContent = 'Round ' + ho.round + ': listen…';
    var gap = Math.max(320, 600 - ho.round * 30);
    ho.seq.forEach(function (p, i) { later(function () { strike(p); flash('km-pad', p, gap * 0.6); }, 500 + i * gap); });
    later(function () { ho.phase = 'echo'; $('km-ho-status').textContent = 'Round ' + ho.round + ': your turn (' + ho.seq.length + ' strokes)'; }, 500 + ho.seq.length * gap);
  }
  function padPress(i) {
    audio(); strike(i); flash('km-pad', i, 160);
    if (ho.phase !== 'echo') return;
    if (ho.seq[ho.idx] === i) {
      ho.idx++;
      if (ho.idx === ho.seq.length) { ho.phase = 'listen'; $('km-ho-status').textContent = 'Round ' + ho.round + ' complete!'; later(nextRound, 900); }
    } else {
      ho.phase = 'over'; clearTimers(); $('km-ho-start').disabled = false;
      var rounds = ho.round - 1;
      if (best.hoopili == null || rounds > best.hoopili) { best.hoopili = rounds; saveBest(); }
      var extra = opts.onResult ? opts.onResult('hoopili', { rounds: rounds }) : '';
      $('km-ho-status').textContent = 'Not quite: that one was ' + STROKES[ho.seq[ho.idx]].name + '. You echoed ' + rounds + ' round' + (rounds === 1 ? '' : 's') + '.' + (extra ? ' ' + extra : (rounds >= 4 ? ' Maikaʻi!' : ' Reach 4 rounds to share it.'));
      $('km-ho-start').textContent = 'Play again'; setTimeout(function () { $('km-ho-start').focus(); }, 30);
    }
  }

  function stopAll() {
    pa.running = false; if ($('km-begin')) $('km-begin').disabled = false; clearTimers(); clearAo(); ho.phase = 'idle';
    if ($('km-ho-start')) { $('km-ho-start').disabled = false; $('km-ho-start').textContent = 'Start'; }
  }
  function open(o) { opts = o || {}; build(); stopAll(); show('menu'); root.style.display = 'flex'; setTimeout(function () { var b = best.learn ? root.querySelector('[data-song="0"]') : $('km-go-learn'); if (b) b.focus(); }, 30); }
  function close() { if (!root) return; stopAll(); root.style.display = 'none'; if (draw.raf) cancelAnimationFrame(draw.raf); draw.raf = 0; var cb = opts.onClose; opts = {}; if (cb) cb(); }
  function isOpen() { return !!root && root.style.display === 'flex'; }
  function isPlaying() { return isOpen() && (pa.running || ho.phase === 'listen' || ho.phase === 'echo'); }

  window.KulaMele = {
    open: open, close: close, isOpen: isOpen, isPlaying: isPlaying, songs: SONGS, strokes: STROKES, lesson: LESSON, sources: SOURCES,
    _debug: { pa: pa, ho: ho, ao: ao, fx: fx, tap: tapPaani, pad: padPress, learnPress: learnPress, clock: clock, begin: beginPaani, startHoopili: startHoopili,
              showPaani: showPaani, showHoopili: showHoopili, showLearn: showLearn, finishLearn: finishLearn, view: function () { return view; } }
  };
})();
