/* Explore the ʻĀina · Keiki Crew Lab (v2.1)
 * The crew's tuning sliders. Each setting changes one number the game reads from story.js. Settings live only on this device
 * (localStorage 'khpa_crew_lab'); "Normal" values come from story.js, so the Lab never changes the real game files.
 * Load order: story.js, then this file, then puna.js. This file applies the settings to window.KHPA_STORY before the game reads it.
 * A share code lets the crew pass settings around: short and readable, one letter per slider and its value, like LAB-W1.5-P0
 * (walk 1.5x, no pigs). Kids can read it out or type it. Old KHPACREW1: codes still load.
 */
(function () {
  'use strict';
  var KEY = 'khpa_crew_lab', S = window.KHPA_STORY || {};
  function get(o, p) { for (var i = 0; i < p.length; i++) { if (o == null) return undefined; o = o[p[i]]; } return o; }
  function setp(o, p, v) { for (var i = 0; i < p.length - 1; i++) { if (o[p[i]] == null) return; o = o[p[i]]; } o[p[p.length - 1]] = v; }
  /* Each setting: id, group, label, help (shown under the slider), min, max, step, unit ('x' for a multiplier), and either
   * path (a number in story.js) or apply(story, value) for settings that change several numbers. 'x' settings are 1 when normal. */
  var DEFS = [
    { id: 'walk', key: 'W', group: 'Iziah', label: 'Walk and run speed', help: 'How fast Iziah moves.', min: 0.6, max: 1.8, step: 0.1, unit: 'x' },
    { id: 'jump', key: 'J', group: 'Iziah', label: 'Jump height', help: 'How high Iziah jumps.', min: 0.6, max: 2, step: 0.1, unit: 'x' },
    { id: 'chopSpeed', key: 'S', group: 'Koʻi and ʻōʻō', label: 'Chop marker speed', help: 'How fast the marker swings. Higher is harder.', min: 1.2, max: 4.5, step: 0.1, path: ['young', 'speed'] },
    { id: 'chopZone', key: 'Z', group: 'Koʻi and ʻōʻō', label: 'Gold zone size', help: 'How wide the gold target is. Bigger is easier.', min: 0.5, max: 2, step: 0.1, unit: 'x',
      apply: function (s, v) { if (s.young && s.young.zone) s.young.zone = s.young.zone.map(function (z) { return Math.min(0.45, +(z * v).toFixed(3)); }); } },
    { id: 'chopMiss', key: 'M', group: 'Koʻi and ʻōʻō', label: 'Misses allowed', help: 'Misses before your arms get tired.', min: 2, max: 8, step: 1, path: ['young', 'misses'] },
    { id: 'chopKC', key: 'K', group: 'Koʻi and ʻōʻō', label: 'Kanaka Coin per tree', help: 'The reward for clearing a young albizia.', min: 4, max: 40, step: 1, path: ['young', 'kc'] },
    { id: 'cqTime', key: 'T', group: 'Coquí Patrol', label: 'Time each night', help: 'More time is easier.', min: 0.6, max: 1.6, step: 0.1, unit: 'x',
      apply: function (s, v) { ((s.coqui && s.coqui.nights) || []).forEach(function (n) { n.secs = Math.round(n.secs * v); }); } },
    { id: 'cqCars', key: 'C', group: 'Coquí Patrol', label: 'Traffic and stream speed', help: 'Faster is harder.', min: 0.6, max: 1.6, step: 0.1, unit: 'x',
      apply: function (s, v) { ((s.coqui && s.coqui.nights) || []).forEach(function (n) { n.speed = +(n.speed * v).toFixed(2); }); } },
    { id: 'pigs', key: 'P', group: 'Night', label: 'Feral pigs in Puna', help: 'How many pigs come out at night in Puna.', min: 0, max: 6, step: 1, path: ['hogs', 'count', 'puna'] },
    { id: 'pigSpeed', key: 'R', group: 'Night', label: 'Pig speed', help: 'How fast the pigs trot.', min: 1, max: 4, step: 0.2, path: ['hogs', 'speed'] },
    { id: 'dayLen', key: 'D', group: 'World', label: 'Length of a day', help: 'Bigger means longer days and nights.', min: 0.5, max: 2, step: 0.1, unit: 'x',
      apply: function (s, v) { if (s.daynight) { s.daynight.dayHour = +(s.daynight.dayHour * v).toFixed(1); s.daynight.nightHour = +(s.daynight.nightHour * v).toFixed(1); } } },
    { id: 'eRun', key: 'E', group: 'World', label: 'Eruption run time', help: 'Seconds to reach the overlook.', min: 90, max: 240, step: 10, unit: 's', path: ['eruption', 'runSecs'] },
    { id: 'hulaMana', key: 'H', group: 'World', label: 'Mana from a perfect hula', help: 'Mana you get for a full meter.', min: 1, max: 12, step: 1, path: ['mana', 'hulaMax'] }
  ];
  // Normal values, read from story.js before anything changes them
  DEFS.forEach(function (d) { d.normal = d.unit === 'x' ? 1 : get(S, d.path); });
  function clean(raw) {   // keep only known settings, inside their ranges, on their steps
    var out = {};
    DEFS.forEach(function (d) {
      var v = raw && raw[d.id]; if (typeof v !== 'number' || !isFinite(v)) return;
      v = Math.min(d.max, Math.max(d.min, Math.round((v - d.min) / d.step) * d.step + d.min)); v = +v.toFixed(2);
      if (v !== d.normal) out[d.id] = v;
    });
    return out;
  }
  function load() { try { return clean(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return {}; } }
  var active = load();
  // Apply to the story data now, before the game reads it
  DEFS.forEach(function (d) {
    if (!(d.id in active) || d.unit === 'x' && !d.apply) return;
    if (d.apply) d.apply(S, active[d.id]); else setp(S, d.path, active[d.id]);
  });
  function b64e(str) { return btoa(unescape(encodeURIComponent(str))); }
  function b64d(str) { return decodeURIComponent(escape(atob(str))); }
  window.KeikiCrewLab = {
    defs: DEFS,
    active: active,                       // what this session is running with
    on: function () { return Object.keys(active).length > 0; },
    mult: function (id) { return active[id] || 1; },   // for the 'x' settings the game reads directly (walk, jump)
    save: function (vals) { var c = clean(vals); try { if (Object.keys(c).length) localStorage.setItem(KEY, JSON.stringify(c)); else localStorage.removeItem(KEY); } catch (e) {} return c; },
    reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} },
    // Share code: LAB- then letter+value for each changed slider, in slider order (LAB-W1.5-Z2-P0). '' when all normal.
    code: function (vals) {
      var c = clean(vals || active), parts = DEFS.filter(function (d) { return d.id in c; }).map(function (d) { return d.key + (+c[d.id].toFixed(2)); });
      return parts.length ? 'LAB-' + parts.join('-') : '';
    },
    fromCode: function (code) {
      code = String(code || '').trim();
      if (code.replace(/\s+/g, '').indexOf('KHPACREW1:') === 0) {   // older long codes
        try { var o = JSON.parse(b64d(code.replace(/\s+/g, '').slice(10))); return (o && typeof o === 'object') ? clean(o) : null; } catch (e) { return null; }
      }
      var toks = code.toUpperCase().split(/[\s,;\-]+/).filter(Boolean), out = {}, n = 0;
      if (toks[0] === 'LAB') toks.shift();
      if (!toks.length) return null;
      for (var i = 0; i < toks.length; i++) {
        var m = /^([A-Z])(\d+(?:\.\d+)?)$/.exec(toks[i]), d = m && DEFS.filter(function (q) { return q.key === m[1]; })[0];
        if (!d) return null; out[d.id] = parseFloat(m[2]); n++;
      }
      return n ? clean(out) : null;
    },
    summary: function (vals) {
      var c = clean(vals || active);
      return DEFS.filter(function (d) { return d.id in c; }).map(function (d) { return d.label + ' ' + c[d.id] + (d.unit === 'x' ? 'x' : d.unit === 's' ? ' s' : '') + ' (normal ' + d.normal + (d.unit === 'x' ? 'x' : '') + ')'; });
    }
  };
})();
