/* Explore the ʻĀina · area music (v2.5)
 * A short original loop for each part of the island, played live in the browser with Web Audio (no audio files):
 *   puna     Puna Roots: a one-drop reggae groove (bass, skank on 2 and 4, organ bubble, rim on the drop)
 *   market   Kaimū Market Band: the Puna groove with a lead line, for the stage at the Kaimū farmers market
 *   drums    Sunday drum circle: hand drums, mixed in by distance at the Kaimū market on Sundays
 *   hilo     Hilo Rain: slack-key style picking with a soft rain shaker
 *   honokaa  Hāmākua Waltz: a paniolo style 3/4 with a walking bass
 *   volcano  Kīlauea: a low drone with deep drums
 *   palace   ʻIolani: slow, stately chords
 *   kalae    Ka Lae Wind: open fifths over a steady pulse
 *   reef     Under the Reef: soft pads and bubbles (the snorkel game)
 *   battle   Moa Battle: an upbeat groove (the Hilo Moa Gym and crew battles)
 * One area track plays at a time and crossfades when you move; layers (the drum circle) mix on top by distance.
 * Notes are scheduled a little ahead on the audio clock from a timer, not the frame loop, so a slow frame never stutters it.
 * API: AreaMusic.start(ctx) · track(id) · layer(id, volume) · volume(v) · duck(k) · current() · names */
(function () {
  'use strict';
  var A = null, master = null, lp = null, noise = null, timer = null, vol = 0.5, duckK = 1;
  var cur = null, old = [], layers = {};
  function mf(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* ---------- instruments ---------- */
  function env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function osc(dest, type, f, t, dur, peak, a, filt, det) {
    var o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det;
    env(g, t, a || 0.004, dur, peak); o.connect(g);
    if (filt) { var fl = A.createBiquadFilter(); fl.type = filt[0]; fl.frequency.value = filt[1]; fl.Q.value = filt[2] || 0.7; g.connect(fl); fl.connect(dest); } else g.connect(dest);
    o.start(t); o.stop(t + (a || 0.004) + dur + 0.05);
  }
  function nz(dest, t, len, peak, filt) {
    var s = A.createBufferSource(), g = A.createGain(), fl = A.createBiquadFilter(); s.buffer = noise;
    fl.type = filt[0]; fl.frequency.value = filt[1]; fl.Q.value = filt[2] || 0.7; env(g, t, 0.002, len, peak);
    s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * 1.2, len + 0.05);
  }
  var I = {
    bass: function (d, m, t, len, v) { osc(d, 'sine', mf(m), t, len, 0.42 * v, 0.01); osc(d, 'triangle', mf(m), t, len * 0.7, 0.2 * v, 0.01, ['lowpass', 380]); },
    skank: function (d, ch, t, v) { ch.forEach(function (m) { osc(d, 'square', mf(m), t, 0.08, 0.035 * v, 0.003, ['bandpass', 1500, 0.9]); }); },
    organ: function (d, ch, t, v) { ch.forEach(function (m) { osc(d, 'triangle', mf(m), t, 0.06, 0.03 * v, 0.003); }); },
    pluck: function (d, m, t, v, len) {
      var o = A.createOscillator(), g = A.createGain(), fl = A.createBiquadFilter(), L = len || 0.6; o.type = 'sawtooth'; o.frequency.value = mf(m);
      fl.type = 'lowpass'; fl.frequency.setValueAtTime(3000, t); fl.frequency.exponentialRampToValueAtTime(380, t + Math.min(L, 0.35));
      env(g, t, 0.003, L, 0.09 * v); o.connect(fl); fl.connect(g); g.connect(d); o.start(t); o.stop(t + L + 0.05);
    },
    lead: function (d, m, t, len, v) { osc(d, 'triangle', mf(m), t, len, 0.07 * v, 0.02); osc(d, 'sine', mf(m + 12), t, len * 0.8, 0.02 * v, 0.02); },
    pad: function (d, ch, t, len, v, cut) {
      ch.forEach(function (m) {
        [-7, 7].forEach(function (det) {
          var o = A.createOscillator(), g = A.createGain(), fl = A.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = mf(m); o.detune.value = det;
          fl.type = 'lowpass'; fl.frequency.value = cut || 850; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.016 * v, t + len * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + len);
          o.connect(fl); fl.connect(g); g.connect(d); o.start(t); o.stop(t + len + 0.05);
        });
      });
    },
    bell: function (d, m, t, v) { osc(d, 'sine', mf(m), t, 1.4, 0.05 * v, 0.004); osc(d, 'sine', mf(m) * 2.76, t, 0.6, 0.012 * v, 0.004); },
    kick: function (d, t, v) { var o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16); env(g, t, 0.002, 0.24, 0.5 * v); o.connect(g); g.connect(d); o.start(t); o.stop(t + 0.3); },
    rim: function (d, t, v) { nz(d, t, 0.04, 0.22 * v, ['bandpass', 1900, 5]); },
    snare: function (d, t, v) { nz(d, t, 0.13, 0.2 * v, ['bandpass', 1600, 0.8]); osc(d, 'triangle', 190, t, 0.06, 0.08 * v); },
    hat: function (d, t, v) { nz(d, t, 0.025, 0.07 * v, ['highpass', 7500]); },
    shaker: function (d, t, v) { nz(d, t, 0.05, 0.045 * v, ['highpass', 5200]); },
    hand: function (d, t, v, tone) {   // a hand drum: bass, tone or slap
      if (tone === 'bass') { var o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.2); env(g, t, 0.002, 0.3, 0.45 * v); o.connect(g); g.connect(d); o.start(t); o.stop(t + 0.35); }
      else if (tone === 'tone') { osc(d, 'sine', 240, t, 0.16, 0.18 * v); nz(d, t, 0.03, 0.06 * v, ['bandpass', 900, 1]); }
      else { nz(d, t, 0.07, 0.22 * v, ['bandpass', 2600, 1.4]); osc(d, 'triangle', 420, t, 0.04, 0.06 * v); }
    },
    low: function (d, t, v) { var o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(72, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.35); env(g, t, 0.003, 0.5, 0.42 * v); o.connect(g); g.connect(d); o.start(t); o.stop(t + 0.55); nz(d, t, 0.05, 0.05 * v, ['lowpass', 500]); },
    bubble: function (d, t, v) { var o = A.createOscillator(), g = A.createGain(), f = 300 + Math.random() * 500; o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.4, t + 0.08); env(g, t, 0.004, 0.08, 0.03 * v); o.connect(g); g.connect(d); o.start(t); o.stop(t + 0.12); }
  };

  /* ---------- the tracks (all original) ---------- */
  // Each track: bpm, steps per bar (16ths), a chord progression [bass root, chord], and play(d, step, t, bar, s16, v)
  var G = [43, [55, 59, 62]], C = [48, [55, 60, 64]], D = [50, [54, 57, 62]], Em = [40, [55, 59, 64]];
  var TR = {
    puna: { name: 'Puna Roots (one-drop reggae)', bpm: 74, steps: 16, prog: [G, C, G, D],
      play: function (d, s, t, bar, q, v, P) {
        var ch = P[1], r = P[0];
        if (s === 8) { I.kick(d, t, v); I.rim(d, t, v); }
        if (s % 2 === 0) I.hat(d, t, v * (s % 4 === 2 ? 1 : 0.55));
        if (s === 4 || s === 12) I.skank(d, ch, t, v);
        if (s === 6 || s === 14) I.organ(d, ch, t, v * 0.8);
        var B = { 2: [0, 2], 5: [7, 1], 7: [12, 0.6], 10: [0, 3], 14: [5, 1.5] }[s]; if (B) I.bass(d, r + B[0], t, q * B[1], v);
      } },
    market: { name: 'Kaimū Market Band (live reggae)', bpm: 76, steps: 16, prog: [G, C, G, D],
      play: function (d, s, t, bar, q, v, P) {
        TR.puna.play(d, s, t, bar, q, v * 1.1, P);
        if (s === 0 && bar % 2 === 0) I.snare(d, t, v * 0.5);
        var mel = [[71, 69, 67, 64], [72, 71, 69, 67], [71, 74, 76, 74], [69, 66, 67, 62]][bar % 4], at = { 0: 0, 4: 1, 6: 2, 12: 3 }[s];
        if (at !== undefined) I.lead(d, mel[at], t, q * (at === 2 ? 5 : 3), v * 1.2);
      } },
    drums: { name: 'Sunday drum circle', bpm: 76, steps: 16, prog: [G],
      play: function (d, s, t, bar, q, v) {
        if (s === 0 || s === 6 || s === 10) I.hand(d, t, v, 'bass');
        if (s === 3 || s === 4 || s === 11 || s === 12 || (s === 14 && bar % 2)) I.hand(d, t, v * 0.9, 'slap');
        if (s === 2 || s === 7 || s === 8 || s === 15) I.hand(d, t + 0.012, v * 0.8, 'tone');
        if (s % 2 === 1) I.shaker(d, t, v * 0.7);
      } },
    hilo: { name: 'Hilo Rain (slack-key style)', bpm: 88, steps: 16, prog: [[50, [62, 66, 69, 74]], [55, [62, 67, 71, 74]], [57, [61, 64, 69, 73]], [50, [62, 66, 69, 74]]],
      play: function (d, s, t, bar, q, v, P) {
        var r = P[0], ch = P[1];
        if (s % 4 === 0) I.pluck(d, (s % 8 === 0 ? r : r + 7) - 12, t, v * 1.2, 0.5);
        if (s % 2 === 1) I.pluck(d, ch[((s - 1) / 2) % ch.length] + (s > 8 ? 12 : 0), t, v * 0.8, 0.45);
        I.shaker(d, t, v * (s % 4 === 2 ? 0.8 : 0.4));
      } },
    honokaa: { name: 'Hāmākua Waltz (paniolo style)', bpm: 96, steps: 12, prog: [[48, [60, 64, 67]], [53, [60, 65, 69]], [55, [59, 62, 67]], [48, [60, 64, 67]]],
      play: function (d, s, t, bar, q, v, P) {
        var r = P[0], ch = P[1];
        if (s === 0) I.bass(d, r, t, q * 3, v); if (s === 6 && bar % 2) I.bass(d, r + 7, t, q * 2, v * 0.8);
        if (s === 4 || s === 8) ch.forEach(function (m, i) { I.pluck(d, m, t + i * 0.012, v * 0.7, 0.35); });
        if (s % 2 === 0) I.shaker(d, t, v * (s === 0 ? 0.8 : 0.45));
        if (s === 0 && bar % 4 === 3) I.lead(d, ch[2] + 12, t, q * 9, v);
      } },
    volcano: { name: 'Kīlauea (drone and low drums)', bpm: 58, steps: 16, prog: [[45, [57, 64, 69]], [45, [57, 64, 69]], [43, [55, 62, 67]], [45, [57, 64, 69]]],
      play: function (d, s, t, bar, q, v, P) {
        if (s === 0) I.pad(d, P[1], t, q * 16, v * 1.2, 600);
        if (s === 0) I.bass(d, P[0] - 12, t, q * 12, v * 0.9);
        if (s === 0 || s === 8) I.low(d, t, v); if (s === 6 || s === 14) I.low(d, t, v * 0.5);
        if (s === 0 && bar % 2 === 1) I.bell(d, [69, 72, 74, 76, 79][Math.floor(Math.random() * 5)], t + q * 4, v * 0.8);
      } },
    palace: { name: 'ʻIolani (stately chords)', bpm: 66, steps: 16, prog: [[41, [53, 57, 60, 65]], [46, [53, 58, 62, 65]], [48, [52, 55, 60, 64]], [41, [53, 57, 60, 65]]],
      play: function (d, s, t, bar, q, v, P) {
        if (s === 0) { I.pad(d, P[1], t, q * 16, v * 1.4, 1200); I.bass(d, P[0], t, q * 14, v * 0.8); }
        if (s === 0 || s === 8) I.kick(d, t, v * 0.5);
        if (s === 0 || s === 8) I.bell(d, P[1][(bar + s / 8) % P[1].length] + 12, t, v * 0.9);
      } },
    kalae: { name: 'Ka Lae Wind (open fifths)', bpm: 80, steps: 16, prog: [[40, [52, 59, 64]], [40, [52, 59, 64]], [38, [50, 57, 62]], [38, [50, 57, 62]]],
      play: function (d, s, t, bar, q, v, P) {
        if (s === 0 && bar % 2 === 0) I.pad(d, P[1], t, q * 32, v * 1.1, 700);
        if (s === 0) I.bass(d, P[0], t, q * 6, v * 0.8);
        if (s % 2 === 0) I.pluck(d, (s % 4 === 0 ? P[1][2] : P[1][1]) + 12, t, v * (s % 8 === 0 ? 0.7 : 0.4), 0.3);
        if (s === 0 || s === 10) I.hand(d, t, v * 0.6, 'bass');
      } },
    reef: { name: 'Under the Reef', bpm: 60, steps: 16, prog: [[48, [55, 59, 64, 67]], [53, [57, 60, 64, 69]]],
      play: function (d, s, t, bar, q, v, P) {
        if (s === 0) I.pad(d, P[1], t, q * 16, v * 1.2, 650);
        if (s % 4 === 2 && Math.random() < 0.4) I.bubble(d, t, v);
        if (s === 0 || s === 10) I.bell(d, P[1][Math.floor(Math.random() * P[1].length)] + 12, t, v * 0.7);
      } },
    battle: { name: 'Moa Battle', bpm: 120, steps: 16, prog: [Em, C, D, Em],
      play: function (d, s, t, bar, q, v, P) {
        if (s === 0 || s === 8 || (s === 10 && bar % 2)) I.kick(d, t, v);
        if (s === 4 || s === 12) I.snare(d, t, v);
        I.hat(d, t, v * (s % 2 ? 0.4 : 0.8));
        if (s % 2 === 0) I.bass(d, P[0] + (s === 6 || s === 14 ? 7 : 0), t, q * 1.5, v);
        var riff = [64, 67, 69, 67, 71, 69, 67, 64]; if (s % 2 === 0) I.pluck(d, riff[s / 2] + (bar === 3 ? 2 : 0), t, v * 0.8, 0.22);
        if (s === 4 || s === 12) I.skank(d, P[1], t, v * 0.8);
      } }
  };

  /* ---------- transport ---------- */
  function player(id) { var g = A.createGain(); g.gain.value = 0.0001; g.connect(master); return { id: id, def: TR[id], g: g, step: 0, bar: 0, next: A.currentTime + 0.12, v: 1 }; }
  function run(p, until) {
    var def = p.def, q = 60 / def.bpm / 4;
    while (p.next < until) {
      var P = def.prog[p.bar % def.prog.length];
      try { def.play(p.g, p.step, p.next, p.bar, q, p.v, P); } catch (e) {}
      p.next += q; p.step++; if (p.step >= def.steps) { p.step = 0; p.bar++; }
    }
  }
  function tick() {
    if (!A || A.state !== 'running') return;
    var until = A.currentTime + 0.3;
    if (cur) run(cur, until);
    for (var i = old.length - 1; i >= 0; i--) { if (A.currentTime > old[i].end) { try { old[i].g.disconnect(); } catch (e) {} old.splice(i, 1); } else run(old[i], Math.min(until, old[i].end)); }
    Object.keys(layers).forEach(function (k) { var L = layers[k]; if (L.want > 0.001 || L.cur > 0.001) run(L.p, until); });
  }
  function level() { return vol * duckK; }
  function fade(g, to, secs) { var t = A.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t); g.gain.linearRampToValueAtTime(Math.max(0.0001, to), t + secs); }
  var M = {
    names: (function () { var o = {}; Object.keys(TR).forEach(function (k) { o[k] = TR[k].name; }); return o; })(),
    start: function (ctx) {
      if (A || !ctx) return !!A; A = ctx;
      try {
        var comp = A.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 4; comp.connect(A.destination);
        lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; lp.connect(comp);   // v4.8: muffled near danger (see muffle)
        master = A.createGain(); master.gain.value = level(); master.connect(lp);
        var n = A.sampleRate * 2; noise = A.createBuffer(1, n, A.sampleRate); var dd = noise.getChannelData(0); for (var i = 0; i < n; i++) dd[i] = Math.random() * 2 - 1;
        timer = setInterval(tick, 60);
      } catch (e) { A = null; return false; }
      return true;
    },
    track: function (id) {
      if (!A) return; id = TR[id] ? id : null; if ((cur && cur.id) === id) return;
      if (cur) { fade(cur.g, 0, 1.6); cur.end = A.currentTime + 1.7; old.push(cur); cur = null; }
      if (id) { cur = player(id); fade(cur.g, 1, 1.6); }
    },
    layer: function (id, v) {
      if (!A || !TR[id]) return; var L = layers[id];
      if (!L) { if (!(v > 0.001)) return; L = layers[id] = { p: player(id), want: 0, cur: 0 }; if (cur) { L.p.next = cur.next; L.p.step = cur.step; } }
      v = Math.max(0, Math.min(1, v || 0)); if (Math.abs(v - L.want) < 0.02) return; L.want = v; fade(L.p.g, v, 0.6); L.cur = v;
    },
    volume: function (v) { vol = Math.max(0, Math.min(1, v)); if (master) fade(master, level(), 0.3); },
    muffle: function (k) { if (!lp) return; k = Math.max(0, Math.min(1, k || 0)); try { lp.frequency.setTargetAtTime(18000 * Math.pow(900 / 18000, k), A.currentTime, 0.2); } catch (e) {} },   // v4.8: 0 open, 1 as if through a wall
    duck: function (k) { k = Math.max(0, Math.min(1, k)); if (Math.abs(k - duckK) < 0.01) return; duckK = k; if (master) fade(master, level(), 0.4); },
    current: function () { return cur ? cur.id : null; },
    layers: function () { var o = {}; Object.keys(layers).forEach(function (k) { o[k] = layers[k].want; }); return o; },
    ready: function () { return !!A; },
    stop: function () { if (cur) M.track(null); Object.keys(layers).forEach(function (k) { M.layer(k, 0); }); }
  };
  window.AreaMusic = M;
})();
