/* ============================== v5.4 ROOSTER COACH: cheers you through each step, notices when you're lost ============================== */
// Solo's ask: Rooster should be more insightful and excited to get you through each mission, especially when it looks like
// you're lost. He watches the gold goal (targetPos) and how you move, and says one short line at the right moment:
//  - a step done: he cheers, says what's next and which way it is (once per step)
//  - wrong way: you walked 40 m and the goal got 25 m farther (within 20 s)
//  - wandering: 2.5 minutes on one step, moving, and no closer than your best
//  - right there but nothing happens: within 7 m of the goal for 40 s (walk up and hold F / A / the action button)
//  - the goal is in another town: after 2 minutes, where it is and how to get there (a ride, or your truck)
// Each nudge on the same step helps more: first which way, then the step's own hint, then he lights the goal and the camera
// glides to it. Never in scenes, menus, minigames, drives or rides; at most one line every 40 s; only with Rooster tips on.
// Kept kid-friendly. Words: STORY.v54 in story.js (island style and plain). Saved in save.v54.
var V54 = (STORY && STORY.v54) || { cheer: [], wrongWay: [], wander: [], hint: [], showMe: [], close: [], otherArea: [], dir: {}, far: {}, how: {}, key: {} };
function v54Norm() {
  var v = save.v54; if (!v || typeof v !== 'object') v = save.v54 = {};
  if (!v.cheered || typeof v.cheered !== 'object' || Array.isArray(v.cheered)) v.cheered = {};
  v.n = v.n | 0; v.nudges = v.nudges | 0; v.lit = v.lit | 0;
}
v54Norm();
var RC = { id: null, since: 0, best: 1e9, trail: [], tt: 0, moved: 0, lx: null, lz: null, nudge: 0, last: -1e9, close: 0, pending: null, gap: 40000 };
function rcPick(list) { if (!list || !list.length) return null; var l = list[save.v54.n % list.length]; save.v54.n++; return l; }
function rcFill(line, vars) { var t = rv(line) || ''; Object.keys(vars || {}).forEach(function (k) { t = t.split('{' + k + '}').join(vars[k]); }); return t.replace(/\s+/g, ' ').trim(); }
function rcDir(t) {   // which way the goal is, from the way Iziah faces (left is negative: see the Rooster's follow spot)
  var a = Math.atan2(t.x - px, t.z - pz) - heading; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
  var D = V54.dir, k = Math.abs(a) < 0.35 ? 'ahead' : Math.abs(a) > 2.3 ? 'behind' : a < 0 ? (a > -1.1 ? 'slightLeft' : 'left') : (a < 1.1 ? 'slightRight' : 'right');
  return rv(D[k]) || k;
}
function rcFar(d) { var F = V54.far; if (d < 25) return rv(F.here); if (d < 160) return rv(F.steps).replace('{n}', String(Math.max(10, Math.round(d * 1.3 / 10) * 10))); return rv(F.long); }
function rcKey() { var K = V54.key; return rv(inputMode === 'pad' ? K.pad : inputMode === 'touch' ? K.touch : K.kbd); }
function rcGoal(o) { return (o && RT.objectives && RT.objectives[o.id]) || (o && o.text ? o.text + '.' : ''); }
function rcWay(o, t) {   // "It's to your left, about 80 steps." or "That one is in Hilo: ..."
  if (!t) return '';
  if (areaAt(t.x) !== areaAt(px)) return rcFill(V54.otherWay, { area: areaAt(t.x).name, how: rv(save.v52 && save.v52.truck ? V54.how.truck : V54.how.ride) });
  return rcFill(V54.way, { dir: rcDir(t), far: rcFar(dist(px, pz, t.x, t.z)) });
}
function rcGamesOpen() { return ['AfricanKungFu', 'LeleMoa', 'MoaFight', 'KonaFun'].some(function (n) { var G = window[n]; return !!(G && G.isOpen && G.isOpen()); }); }
function rcCan() { return started && !cs && !blocked() && !minigameOpen() && !rcGamesOpen() && !(typeof DRV !== 'undefined' && DRV.on) && !!save.rooster.auto && !offerOpen(); }
function rcSay(text, kind) {
  if (!text) return false; roosterSay(text, false, true, true); rooster.crow = Math.max(rooster.crow || 0, 0.7); RC.last = performance.now(); RC.lastKind = kind;
  if (kind !== 'cheer') save.v54.nudges++; persist(); return true;
}
function rcReset(id) { RC.id = id; RC.since = 0; RC.best = 1e9; RC.trail = []; RC.tt = 0; RC.moved = 0; RC.nudge = 0; RC.close = 0; }
function rcLost(o, t, kind) {   // a nudge that helps a little more each time on the same step
  var vars = { goal: rcGoal(o), way: rcWay(o, t), dir: t ? rcDir(t) : '', far: t ? rcFar(dist(px, pz, t.x, t.z)) : '' }, line;
  if (RC.nudge >= 2 && t && areaAt(t.x) === areaAt(px)) {   // third time: light the goal and glide the camera to it
    try { cdFlare(t.x, t.z, 4.5); cdCrumbStart(t); } catch (e) { }
    save.v54.lit++; line = rcPick(V54.showMe);
  } else if (RC.nudge === 1) line = rcPick(V54.hint);
  else line = rcPick(kind === 'wrong' ? V54.wrongWay : V54.wander);
  RC.nudge++; RC.since = 0; RC.trail = []; RC.tt = 0; return rcSay(rcFill(line, vars), kind);
}
function rcTick(dt) {
  if (!started || !save.v54) return;
  var o = objective(), id = o ? (o.id || 'step') : null;
  if (id !== RC.id) { var prev = RC.id; rcReset(id); if (prev && id && !save.v54.cheered[id]) RC.pending = id; }
  if (!o || !rcCan()) { RC.lx = null; return; }   // time doesn't count in scenes, menus, games and drives
  dt = Math.min(dt, 0.1); var now = performance.now(), t = targetPos(), same = !!t && areaAt(t.x) === areaAt(px), d = same ? dist(px, pz, t.x, t.z) : -1;
  var step = RC.lx == null ? 0 : Math.hypot(px - RC.lx, pz - RC.lz); if (step > 12) step = 0;   // a teleport is not walking
  RC.lx = px; RC.lz = pz; RC.moved += step; RC.since += dt; RC.tt += dt;
  if (same && d < RC.best - 8) { RC.best = d; RC.since = 0; }
  if (same && d < 7) RC.close += dt; else RC.close = Math.max(0, RC.close - dt * 2);
  if (RC.tt >= 1) { RC.tt = 0; RC.trail.push({ d: d, m: RC.moved }); if (RC.trail.length > 21) RC.trail.shift(); }
  var quiet = now - RC.last > RC.gap && now - lastHintAt > 20000;
  // a step done: cheer and point the way (waits a few seconds after a scene or toast)
  if (RC.pending === id && now - lastHintAt > 4000 && now - RC.last > 4000) {
    RC.pending = null; save.v54.cheered[id] = 1;
    if (rcSay(rcFill(rcPick(V54.cheer), { goal: rcGoal(o), way: rcWay(o, t) }), 'cheer')) return;
  }
  if (!quiet || !t) return;
  if (same && RC.close > 40) { RC.close = 0; rcSay(rcFill(rcPick(V54.close), { key: rcKey() }), 'close'); return; }
  if (same && RC.trail.length >= 21) {
    var a = RC.trail[0], b = RC.trail[RC.trail.length - 1];
    if (a.d >= 0 && b.d - a.d > 25 && b.m - a.m > 40) { rcLost(o, t, 'wrong'); return; }
  }
  if (same && RC.since > 150 && RC.moved > 60) { rcLost(o, t, 'wander'); RC.moved = 0; return; }
  if (!same && RC.since > 120) { RC.since = 0; rcSay(rcFill(rcPick(V54.otherArea), { way: rcWay(o, t), goal: rcGoal(o) }), 'area'); return; }
}
FRAME_HOOKS.push(function (dt) { rcTick(dt); });
DEBUG_EXTRA.push({ RC: RC, rcTick: rcTick, rcDir: rcDir, rcFar: rcFar, rcWay: rcWay, rcCan: rcCan });
