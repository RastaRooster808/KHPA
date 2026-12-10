/* Explore the ʻĀina · systems/scene-switcher.js (assembled into puna.js inside its closure by tools/assemble.py)
   v3.6 environment manager (mood lerps), quick fades and door markers, far-area culling, film look and glow. */
/* ============================== v3.6 ENVIRONMENT MANAGER ============================== */
// A mission can change the open world's mood without loading anything. The sky runs on a "visual" hour that eases to the
// mission's hour (sun, dome, stars, light and stars all follow, like a short time-lapse), the fog eases to the mission's colour
// and density, and the weather eases to clear, drizzle, rain or a storm with lightning, over about 2.5 s; when the mission ends it
// all eases back. The game keeps THREE.Fog (linear) rather than switching to FogExp2: changing the fog type rebuilds every
// shader, a stutter on the iPad, so a FogExp2-style density is turned into the matching near and far. Indoors (the KHPA Office)
// a warm interior preset takes over the light within 0.3 s.
var ENV = { k: 0, want: 0, dur: 2.5, cfg: null, flash: 0, nextBolt: 3, ik: 0, tbuf: null,
  warm: new THREE.Color(0xfff0d8), floor: new THREE.Color(0x6a5038), inBg: new THREE.Color(0x1c1612), storm: new THREE.Color(0x46505a), bolt: new THREE.Color(0xdfe8ff) };
var TOD_PRESET = { DAWN: function () { return DN.sunrise + 0.35; }, MORNING: 9, NOON: 12.5, AFTERNOON: 15.5, SUNSET: function () { return DN.sunset - 0.3; }, DUSK: function () { return DN.sunset + 0.45; }, NIGHT: 22.5, MIDNIGHT: 0.5 };
function envHour(v) { if (typeof v === 'number' && isFinite(v)) return ((v % 24) + 24) % 24; var p = TOD_PRESET[String(v || '').toUpperCase()]; return p == null ? null : typeof p === 'function' ? p() : p; }
function envCfg(o) {   // a mission's settingOverride → what the manager eases toward (anything it doesn't know is ignored)
  o = o || {}; var hex = /^#[0-9a-f]{6}$/i, c = { hour: envHour(o.timeOfDay), weather: String(o.weather || 'CLEAR').toUpperCase(), dur: clamp((+o.transitionMs || 2500) / 1000, 0.3, 8) };
  if (['CLEAR', 'DRIZZLE', 'RAIN', 'STORM'].indexOf(c.weather) < 0) c.weather = 'CLEAR';
  if (hex.test(o.fogColor || '')) c.fogColor = new THREE.Color(o.fogColor);
  var d = +o.fogDensity; if (d > 0) { d = clamp(d, 0.0008, 0.05); c.near = 0.3 / d; c.far = 2 / d; }   // FogExp2 density → linear near/far with about the same look
  if (hex.test(o.sunColor || '')) c.sunColor = new THREE.Color(o.sunColor);
  if (o.sunIntensity != null && isFinite(+o.sunIntensity)) c.sunInt = clamp(+o.sunIntensity, 0, 2);
  return c;
}
function envPush(o) { ENV.cfg = envCfg(o); ENV.dur = ENV.cfg.dur; ENV.want = 1; }
function envPop(ms) { ENV.want = 0; if (ms) ENV.dur = clamp(ms / 1000, 0.3, 8); }
function envTick(dt) {
  var st = dt / Math.max(0.05, ENV.dur); ENV.k = ENV.want > ENV.k ? Math.min(ENV.want, ENV.k + st) : Math.max(ENV.want, ENV.k - st); if (!ENV.k && !ENV.want) ENV.cfg = null;
  var iw = OFF.inside ? 1 : 0; ENV.ik = iw > ENV.ik ? Math.min(iw, ENV.ik + dt / 0.3) : Math.max(iw, ENV.ik - dt / 0.3);
}
function visTod() {   // the hour the sky shows: the clock, eased toward a mission's hour the short way round
  var h0 = save.tod; if (!ENV || !ENV.cfg || ENV.cfg.hour == null || ENV.k <= 0) return h0;
  var d = (((ENV.cfg.hour - h0) % 24) + 36) % 24 - 12; return ((h0 + d * smooth(ENV.k)) % 24 + 24) % 24;
}
function envRain() { if (!ENV || !ENV.cfg || OFF.inside) return 0; var w = ENV.cfg.weather; return (w === 'STORM' ? 1 : w === 'RAIN' ? 0.85 : w === 'DRIZZLE' ? 0.4 : 0) * smooth(ENV.k); }
function envKey() { return ENV ? ':' + Math.round(ENV.k * 20) + (ENV.cfg ? ENV.cfg.weather : '') + ':' + Math.round(ENV.flash * 8) + ':' + Math.round(ENV.ik * 8) : ''; }
function envApply(dt) {
  if (!ENV) return; var c = ENV.cfg, k = c ? smooth(ENV.k) : 0;
  if (k > 0.001) {
    if (c.fogColor) scene.fog.color.lerp(c.fogColor, k);
    if (c.near != null) { scene.fog.near += (c.near - scene.fog.near) * k; scene.fog.far += (c.far - scene.fog.far) * k; }
    if (c.sunColor) sun.color.lerp(c.sunColor, k); if (c.sunInt != null) sun.intensity += (c.sunInt - sun.intensity) * k;
    if (c.weather === 'STORM') {
      scene.fog.color.lerp(ENV.storm, 0.5 * k); hemi.intensity *= 1 - 0.35 * k; sun.intensity *= 1 - 0.6 * k;
      ENV.nextBolt -= dt; if (ENV.nextBolt <= 0 && k > 0.6 && !OFF.inside) { ENV.nextBolt = 3.5 + Math.random() * 6; if (!reduceMotion) { ENV.flash = 1; thunder(); } }   // never more than one flash every few seconds
    }
    scene.background.copy(scene.fog.color);
  }
  if (ENV.flash > 0) { var f = ENV.flash; hemi.intensity += 1.3 * f; scene.fog.color.lerp(ENV.bolt, 0.3 * f); scene.background.copy(scene.fog.color); ENV.flash = Math.max(0, f - dt * 3); }
  if (ENV.ik > 0.001) {   // the interior preset: warm, even light, no fog in the room
    var q = smooth(ENV.ik); hemi.color.lerp(ENV.warm, q); hemi.groundColor.lerp(ENV.floor, q); hemi.intensity += (0.95 - hemi.intensity) * q; sun.intensity += (0.32 - sun.intensity) * q;
    scene.fog.near += (500 - scene.fog.near) * q; scene.fog.far += (1300 - scene.fog.far) * q; scene.background.lerp(ENV.inBg, q);
  }
}
function thunder() {   // a low rumble a moment after the flash (when sounds are on)
  var a = gAudio; if (!a || a.state !== 'running' || !save.sounds) return;
  try { var t = a.currentTime + 0.4 + Math.random() * 1.2, src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); src.buffer = ENV.tbuf || (ENV.tbuf = noiseBuf(a, 3));
    fl.type = 'lowpass'; fl.frequency.value = 160; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.8, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    src.connect(fl); fl.connect(g); g.connect(a.destination); src.start(t); src.stop(t + 2.8); } catch (e) { }
}

/* ============================== v3.6 FADES AND DOOR MARKERS ============================== */
// fadeSwap: a 300 ms fade to black, the swap (a teleport, a lighting preset), a 300 ms fade back; input waits in between.
// Door markers: a small gold ring at the KHPA Office door on Keawe St and at the street door inside. Walk into one and you go
// through (Hold E still works too). A teleport onto a marker doesn't count; walk out and back in.
var FADE = { on: false };
function fadeSwap(mid, after) {
  var el = $('blackout'); FADE.on = true; if (el) el.classList.add('on');
  setTimeout(function () { try { if (mid) mid(); } catch (e) { console.error(e); } if (el) el.classList.remove('on');
    setTimeout(function () { FADE.on = false; if (after) after(); }, 320); }, 320);
}
var _blocked36 = blocked; blocked = function () { return FADE.on || _blocked36(); };
var DOORS = { list: null, lx: null, lz: null };
function doorsInit() {
  DOORS.list = [
    { id: 'officeIn', area: 'hilo', at: function () { return PLACES.hiloOffice && PLACES.hiloOffice.door; }, go: function () { enterOffice(); }, when: function () { return !OFF.inside; } },
    { id: 'officeOut', area: 'office', at: function () { return PLACES.offExit; }, go: function () { leaveOffice(); }, when: function () { return OFF.inside; } }
  ];
  DOORS.list.forEach(function (d) { d.m = ringMake(0xf2c14e, 1.05); d.was = true; });
}
function doorsTick() {
  if (!DOORS.list) doorsInit(); var A = areaAt(px).id, moved = DOORS.lx == null ? 99 : Math.hypot(px - DOORS.lx, pz - DOORS.lz); DOORS.lx = px; DOORS.lz = pz;
  for (var i = 0; i < DOORS.list.length; i++) {
    var d = DOORS.list[i], q = d.at(); if (!q) continue; d.x = q.x; d.z = q.z;
    var live = A === d.area && d.when(), inside = live && dist(px, pz, q.x, q.z) < d.m.r; d.live = live;
    var storyHere = RINGS.story && RINGS.story.on && dist(q.x, q.z, RINGS.story.x, RINGS.story.z) < 3;   // the story ring there plays its beat first
    if (inside && !d.was && moved < 1.5 && !cs && !storyHere) { d.was = true; d.go(); return; }
    d.was = inside;
  }
}
function glowRing(m, on, x, z, k, t) {
  m.g.visible = on; if (!on) return; var pulse = 0.5 + 0.5 * Math.sin(t * 3);
  m.g.position.set(x, groundY(x, z), z); m.band.material.opacity = 0.7 + 0.3 * pulse; m.wall.material.opacity = (0.35 + 0.3 * pulse) * k; m.wall.scale.set(1, 0.85 + 0.25 * pulse, 1); m.g.rotation.y = t * 0.4;
}
var _ringsDraw36 = ringsDraw; ringsDraw = function (dt) {
  _ringsDraw36(dt); var t = RINGS.t, hide = !!(cs && cs.id !== 'beat' && cs.id !== 'mission');
  if (DOORS.list) DOORS.list.forEach(function (d) { glowRing(d.m, !!d.live && !hide && !FADE.on, d.x, d.z, 1.1, t); });
  MSN.rings.forEach(function (r) { glowRing(r.m, !!r.live && !hide, r.x, r.z, 1.2, t); });
};

/* ============================== v3.6 FAR AREAS SLEEP (visibility culling) ============================== */
// Each part of the island sits 4 km from the next, so from anywhere only one is in camera range (the far plane is 1.4 km). After
// the shaders are built, scenery that lies wholly inside one area is gathered into that area's group, and a group is hidden
// whenever the camera is farther than the far plane from all of it: nothing you could see is ever hidden, and three.js skips the
// whole hidden subtree each frame. Anything that moves (people, the companion, rings, vehicles) stays out: a watchdog hands
// back anything that does move, within a few frames.
var CULL = { groups: {}, list: [], ready: false, i: 0, hidden: 0 };
function cullInit() {
  if (CULL.ready) return; CULL.ready = true;
  var skip = []; try { skip.push(player, beacon); } catch (e) { } Object.keys(npcs).forEach(function (k) { if (npcs[k].g) skip.push(npcs[k].g); }); if (p2 && p2.g) skip.push(p2.g);
  var box = new THREE.Box3();
  scene.children.slice().forEach(function (o) {
    if (skip.indexOf(o) >= 0 || o.isLight || o.isCamera || o.isSprite || o.frustumCulled === false || (o.userData && o.userData.noCull) || !(o.isMesh || o.isGroup || o.isPoints || o.isLine)) return;
    var odd = false; o.traverse(function (q) { if (q.isInstancedMesh || q.isSkinnedMesh || q.frustumCulled === false || (q.userData && q.userData.noCull)) odd = true; }); if (odd) return;   // instanced and skinned meshes have no honest bounds
    box.setFromObject(o); if (box.isEmpty() || !isFinite(box.min.x) || !isFinite(box.max.x) || box.max.x - box.min.x > 3600) return;
    var a0 = areaAt(box.min.x).id; if (a0 !== areaAt(box.max.x).id) return;
    var G = CULL.groups[a0]; if (!G) { G = CULL.groups[a0] = { g: new THREE.Group(), x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, n: 0 }; G.g.name = 'cull:' + a0; G.g.userData.noCull = true; }
    G.x0 = Math.min(G.x0, box.min.x); G.x1 = Math.max(G.x1, box.max.x); G.z0 = Math.min(G.z0, box.min.z); G.z1 = Math.max(G.z1, box.max.z); G.n++;
    G.g.add(o); CULL.list.push({ o: o, x: o.position.x, y: o.position.y, z: o.position.z, G: G });
  });
  Object.keys(CULL.groups).forEach(function (a) { scene.add(CULL.groups[a].g); });
}
var _sceneRemove36 = scene.remove; scene.remove = function () {   // things gathered into an area group are still removed by scene.remove
  for (var i = 0; i < arguments.length; i++) { var q = arguments[i]; if (q && q.parent && q.parent !== scene && q.parent.name && String(q.parent.name).indexOf('cull:') === 0) q.parent.remove(q); else _sceneRemove36.call(scene, q); }
  return scene;
};
function cullTick() {
  if (!CULL.ready) return; var cp = camera.position, far = camera.far + 50, hid = 0;
  for (var a in CULL.groups) { var G = CULL.groups[a], ddx = cp.x < G.x0 ? G.x0 - cp.x : cp.x > G.x1 ? cp.x - G.x1 : 0, ddz = cp.z < G.z0 ? G.z0 - cp.z : cp.z > G.z1 ? cp.z - G.z1 : 0; G.g.visible = Math.hypot(ddx, ddz) < far; if (!G.g.visible) hid += G.n; }
  CULL.hidden = hid;
  for (var k = 0; k < 120 && CULL.list.length; k++) {   // the watchdog: anything that moved (or was taken out) goes back to the scene
    CULL.i = (CULL.i + 1) % CULL.list.length; var e = CULL.list[CULL.i], o = e.o;
    if (o.parent !== e.G.g) { CULL.list.splice(CULL.i, 1); continue; }
    if (Math.abs(o.position.x - e.x) > 20 || Math.abs(o.position.z - e.z) > 20 || Math.abs(o.position.y - e.y) > 20) { scene.add(o); e.G.n--; CULL.list.splice(CULL.i, 1); }
  }
}
setTimeout(function () { guard('cull', cullInit); }, 1500);   // after renderer.compile (0.4 s) has built every shader

/* ============================== v3.6 THE LOOK: FILM TONE MAPPING AND GLOW ============================== */
// Film look: ACES filmic tone mapping (exposure 1.1) on the lit world; the sky dome, sun, moon, clouds, labels and markers keep
// their own colours. Glow: a gentle bloom (UnrealBloomPass, threshold 0.82) so markers, lava, lamps and sun on the water pop.
// Its three.js r128 add-on files load when Glow is on: from game/vendor/three-examples/ if present, else cdn.jsdelivr.net. If
// the frame rate falls under 40 for 3 seconds, Glow turns itself off (Bag → Glow turns it back on). Both are toggles in the Bag.
var GLOW = window.GLOW = { composer: null, bloom: null, loading: false, failed: false, warm: 0, acc: 0, n: 0, film: null };
var GLOW_FILES = ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/UnrealBloomPass.js'];
function filmApply() {
  var on = save.v36.film !== false; if (GLOW.film === on) return; GLOW.film = on;
  renderer.toneMapping = on ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping; renderer.toneMappingExposure = on ? 1.1 : 1;
  scene.traverse(function (o) { var mm = o.material; (Array.isArray(mm) ? mm : mm ? [mm] : []).forEach(function (q) { if (o.isSprite || q === (SKY27.dome && SKY27.dome.material) || (o.isPoints && o === dn.stars)) q.toneMapped = false; q.needsUpdate = true; }); });
}
function glowLoad(done) {
  if (THREE.EffectComposer && THREE.UnrealBloomPass && THREE.RenderPass) return done(true);
  if (GLOW.loading) return; GLOW.loading = true;
  var bases = ['vendor/three-examples/', 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/'], bi = 0, i = 0;
  (function next() {
    if (i >= GLOW_FILES.length) { GLOW.loading = false; return done(!!(THREE.EffectComposer && THREE.UnrealBloomPass && THREE.RenderPass)); }
    var sc = document.createElement('script'), f = GLOW_FILES[i]; sc.src = bases[bi] + (bi === 0 ? f.split('/').pop() : f); sc.async = false;
    sc.onload = function () { i++; next(); };
    sc.onerror = function () { if (bi < bases.length - 1) { bi++; i = 0; next(); } else { GLOW.loading = false; done(false); } };
    document.head.appendChild(sc);
  })();
}
function glowSetup() {
  if (save.v36.glow === false || GLOW.failed || GLOW.composer || GLOW.loading || glLost) return;
  if (/[?&]debug\b/.test(location.search) && !/[?&]glow\b/.test(location.search)) return;   // the test browser has no network
  glowLoad(function (ok) {
    if (!ok) { GLOW.failed = true; return; }
    try {
      var w = window.innerWidth, h = window.innerHeight, pr = renderer.getPixelRatio(), rt;
      if (renderer.capabilities.isWebGL2 && !IS_TOUCH && THREE.WebGLMultisampleRenderTarget) rt = new THREE.WebGLMultisampleRenderTarget(w * pr, h * pr, { format: THREE.RGBAFormat });   // keep desktop anti-aliasing
      var C = new THREE.EffectComposer(renderer, rt); C.setPixelRatio(pr); C.setSize(w, h);
      C.addPass(new THREE.RenderPass(scene, camera)); var bp = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), 0.55, 0.4, 0.82); C.addPass(bp);
      GLOW.composer = C; GLOW.bloom = bp; GLOW.warm = 0; GLOW.acc = 0; GLOW.n = 0;
    } catch (e) { GLOW.failed = true; GLOW.composer = null; console.warn('[glow] off', e); }
  });
}
function glowOff(auto) {
  var C = GLOW.composer; GLOW.composer = null;
  try { if (C) { if (C.renderTarget1) C.renderTarget1.dispose(); if (C.renderTarget2) C.renderTarget2.dispose(); } if (GLOW.bloom && GLOW.bloom.dispose) GLOW.bloom.dispose(); } catch (e) { }
  GLOW.bloom = null; if (auto) { save.v36.glow = false; persist(); toast('Glow turned itself off to keep the game smooth. Bag → Glow turns it back on.'); }
}
function glowRender(dt) {
  try { filmApply(); } catch (e) { }
  if (GLOW.composer && save.v36.glow !== false && !glLost) {
    try { GLOW.composer.render(dt); } catch (e) { console.warn('[glow] off', e); GLOW.failed = true; glowOff(false); renderer.render(scene, camera); return; }
    GLOW.warm += dt; if (GLOW.warm > 5 && !cs && !blocked()) { GLOW.acc += dt; GLOW.n++; if (GLOW.acc >= 3) { var fps = GLOW.n / GLOW.acc; GLOW.acc = 0; GLOW.n = 0; if (fps < 40) glowOff(true); } }
  } else { if (GLOW.composer && save.v36.glow === false) glowOff(false); renderer.render(scene, camera); if (save.v36.glow !== false && !GLOW.composer) glowSetup(); }
}
// The Bag: Film look, Glow and Mission scenes switches
function lookButtons() {
  var set = function (id, on, label) { var b = $(id); if (!b) return; b.textContent = label + ': ' + (on ? 'On' : 'Off'); b.setAttribute('aria-pressed', on ? 'true' : 'false'); };
  set('bag-film', save.v36.film !== false, 'Film look'); set('bag-glow', save.v36.glow !== false && !GLOW.failed, 'Glow'); set('bag-beats', save.v35.beats !== false, 'Mission scenes');
  var gb = $('bag-glow'); if (gb && GLOW.failed) gb.title = 'Glow could not load its files on this connection';
}
var _renderBag36 = renderBag; renderBag = function () { _renderBag36(); lookButtons(); };
(function () {
  var b1 = $('bag-film'), b2 = $('bag-glow'), b3 = $('bag-beats');
  if (b1) b1.addEventListener('click', function () { save.v36.film = save.v36.film === false; persist(); lookButtons(); });
  if (b2) b2.addEventListener('click', function () { save.v36.glow = save.v36.glow === false; GLOW.failed = false; if (save.v36.glow === false) glowOff(false); persist(); lookButtons(); });
  if (b3) b3.addEventListener('click', function () { save.v35.beats = save.v35.beats === false; persist(); lookButtons(); });
})();
if (beacon && beacon.material) beacon.material.toneMapped = false;
