/* Iziah v0.1 in-game rig for the Puna prototype (Three.js r128).
 * Geometry comes from iziah-data.js, generated from the same spec as the UE5 blockout files (Iziah/Export/*.glb),
 * so the browser character and the Unreal character share proportions, palette and Manny bone names.
 * Animations are procedural: idle, walk, run, kneel-to-gather while interacting, jump, a quick swing for swatting,
 * hanging from a zipline trolley (both hands up on the handles, knees bent), (v1.6) a hula sway and a shaka, and (v1.9) pulling a sapling.
 * v3.5: when the caller passes st.v (world speed, units/s) the legs run on a velocity-matched gait instead of a clock: the gait
 * phase advances with distance travelled, a planted foot moves back exactly as fast as the body moves forward (no foot sliding),
 * idle, walk, jog and sprint blend by speed (duty factor, cadence, stride, knee lift, lean, arm swing), and with st.ground
 * (a sampler of ground height around the character) a two-bone IK solve puts each ankle on the ground under it, lowers the
 * pelvis to the lower foot and tilts each foot to the slope. Callers that pass no st.v (the NPCs) keep the v0.1 clock gait.
 */
(function () {
  'use strict';
  var GEO = null;
  function build(THREE, scale) {
    var D = window.IZIAH_DATA, root = new THREE.Group(), bones = {}, wp = {}, mats = {};
    root.scale.set(scale, scale, scale);
    D.bones.forEach(function (b) {
      var name = b[0], parent = b[1], p = b[2], g = new THREE.Group(); g.name = name; wp[name] = p;
      if (parent) { var q = wp[parent]; g.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); bones[parent].add(g); }
      else { g.position.set(p[0], p[1], p[2]); root.add(g); }
      bones[name] = g;
    });
    Object.keys(D.materials).forEach(function (k) {
      var c = D.materials[k]; mats[k] = new THREE.MeshLambertMaterial({ color: new THREE.Color(c[0], c[1], c[2]), side: k.indexOf('M_Ipu') === 0 ? THREE.DoubleSide : THREE.FrontSide });
    });
    // Geometry is built once and shared by every rig (Iziah, the NPCs and the hula dancers); materials stay per rig so each can be dressed.
    if (!GEO) GEO = D.meshes.map(function (m) {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(m.p, 3));
      g.setIndex(m.i); g.computeVertexNormals(); return g;
    });
    D.meshes.forEach(function (m, i) {
      var mesh = new THREE.Mesh(GEO[i], mats[m.mat]); mesh.name = m.group + ':' + m.mat; bones[m.bone].add(mesh);
    });

    // Rest pose for play: lower the A-pose arms closer to the body.
    var REST = { upperarm_l: [0, 0, -0.62], upperarm_r: [0, 0, 0.62], lowerarm_l: [-0.12, 0, 0], lowerarm_r: [-0.12, 0, 0] };
    var pelvisY = bones.pelvis.position.y, pelvisX = bones.pelvis.position.x, phase = 0, k = 0, t = 0, air = 0, swg = 0, hng = 0, hul = 0, shk = 0, pul = 0;
    // v3.5 leg chain (cm, from iziah-data): hip 4 below the pelvis, thigh 42, shin 41, ankle 9 above the sole
    var L1 = Math.hypot(42, 0.5), L2 = Math.hypot(41, 1.5), A1 = Math.atan2(0.5, 42), A2 = Math.atan2(-1.5, 41), ANK = 9, HIPX = 9.5;
    var gp = 0, vS = 0, pelS = 0, gait = { a: 0, g: 0, q: 0, s: 0, pel: 0, legs: null };
    function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
    function sstep(e0, e1, x) { var u = clamp((x - e0) / (e1 - e0), 0, 1); return u * u * (3 - 2 * u); }
    function legIK(hy, hz, ay, az, P) {   // hip (y, z) and ankle target (y, z) in rig cm; P = foot pitch wanted (+ toe down). Returns rotation.x for thigh, calf, foot.
      var dz = az - hz, dy = ay - hy, D = clamp(Math.hypot(dz, dy), 12, (L1 + L2) * 0.999), al = Math.atan2(dz, -dy);
      var ga = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
      var bend = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1));
      var th = al + ga - A1, ph2 = al + ga - bend, kn = th + A2 - ph2;   // knee in front of the hip-ankle line
      return [-th, kn, P + th - kn];
    }
    // the gait: where each foot is this frame, the pelvis offset, and the leg angles from the IK
    function locomote(dt, st) {
      var sc = scale, v = Math.max(0, Math.min(40, st.v || 0)) / sc;   // cm/s
      vS += (v - vS) * Math.min(1, dt * 10);
      var vu = vS * sc, a = sstep(0.25, 2.2, vu), g = clamp((vu - 4) / 9, 0, 1), q = clamp((vu - 13) / 7, 0, 1);
      var beta = 0.6 - 0.28 * g - 0.08 * q, cMax = 64 + 30 * g + 10 * q, f = Math.max(1 + 0.6 * g, vS * beta / cMax), c = vS * beta / f;
      gp = (gp + f * dt * a) % 1;
      var lift = (7 + 20 * g + 22 * q) * a;
      var G = st.ground, gnd = function (x, z) { return G ? clamp(G(x * sc, z * sc) / sc, -40, 45) : 0; };
      function foot(off, x) {
        var ph = (gp + off) % 1, z, y = 0, P = 0, gz;
        if (ph < beta) { var u = ph / beta; z = c * (0.5 - u); if (u > 0.7) { var tl = (u - 0.7) / 0.3; y = tl * (5 + 7 * g); P = tl * (0.45 + 0.25 * g); } else if (u < 0.15) P = -(0.15 - u) / 0.15 * 0.15; }
        else { var sw = (ph - beta) / (1 - beta), e = sw * sw * (3 - 2 * sw); z = c * (e - 0.5); y = lift * Math.sin(Math.PI * sw) + (5 + 7 * g) * Math.max(0, 1 - sw * 4); P = 0.55 * (1 - e) - 0.15 * e; }
        z *= a; y *= a; P *= a;
        gz = gnd(x, z);
        var slope = Math.atan2(gnd(x, z + 12) - gnd(x, z - 12), 24);
        return { z: z, y: gz + ANK + y, P: P - slope * (1 - 0.5 * a), g: gz, ph: ph };
      }
      var fl = foot(0, HIPX), fr = foot(0.5, -HIPX);
      var reach = 81 - Math.sqrt(Math.max(0, 81 * 81 - c * c / 4)), drop = Math.max(1.5 + 6 * g + 4 * q, reach - 3) * a + 1.5 * (1 - a);
      var mid = Math.cos(4 * Math.PI * (gp - beta / 2)), bob = (1.6 * (1 - g) - 3 * g) * mid * a;
      var pelT = Math.max(-30, Math.min(0, fl.g, fr.g)); pelS += (pelT - pelS) * Math.min(1, dt * 12);
      var pel = -drop + bob + pelS, hy = pelvisY + pel - 4;
      gait.a = a; gait.g = g; gait.q = q; gait.pel = pel;
      gait.s = a * clamp(-fl.z / (c / 2 + 1), -1, 1);   // +1: left leg back (drives the counter-swing of the arms)
      gait.legs = { l: legIK(hy, 0, fl.y, fl.z, fl.P), r: legIK(hy, 0, fr.y, fr.z, fr.P) };
      gait.fl = fl; gait.fr = fr; gait.f = f; gait.c = c; gait.beta = beta; gait.v = vu;
      return gait;
    }
    function set(name, x, y, z) { var r = REST[name] || [0, 0, 0], b = bones[name]; b.rotation.set(r[0] + (x || 0), r[1] + (y || 0), r[2] + (z || 0)); }
    function mix(name, x, y, z, w) {   // blend a bone from its current pose toward (REST + x, y, z) by w
      var r = REST[name] || [0, 0, 0], o = bones[name].rotation;
      o.x += (r[0] + x - o.x) * w; o.y += (r[1] + y - o.y) * w; o.z += (r[2] + z - o.z) * w;
    }

    // st: { speed: 0..1, run: bool, act: bool, dance: bool, air: bool, swing: bool, hang: bool, hula: bool, shaka: bool, clock: seconds }
    function update(dt, st) {
      t += dt;
      var ik = st.v != null, Gt = ik ? locomote(dt, st) : null;
      var a = ik ? Gt.a : Math.min(1, st.speed || 0), run = ik ? Gt.g : st.run ? 1 : 0;
      if (!ik) phase += dt * (6.5 + 4 * run) * (a > 0.01 ? 1 : 0);
      k += ((st.act ? 1 : 0) - k) * Math.min(1, dt * 8);          // blend into the gather pose
      air += ((st.air ? 1 : 0) - air) * Math.min(1, dt * 14);    // blend into the jump pose
      swg += ((st.swing ? 1 : 0) - swg) * Math.min(1, dt * 24);  // quick right-arm swing (swatting beetles)
      hng += ((st.hang ? 1 : 0) - hng) * Math.min(1, dt * 10);   // hanging from the zipline trolley
      hul += ((st.hula ? 1 : 0) - hul) * Math.min(1, dt * 4);    // hula (v1.6): dancers in a group share one clock so they move together
      shk += ((st.shaka ? 1 : 0) - shk) * Math.min(1, dt * 10);  // shaka (v1.6): right hand up with a little shake
      pul += ((st.pull ? 1 : 0) - pul) * Math.min(1, dt * 9);    // v1.9 pulling a sapling: squat, lean back, both hands on the stem, straining
      var s = ik ? Gt.s : Math.sin(phase), c = Math.cos(phase), sw = (0.55 + 0.25 * run) * a * (1 - 0.7 * air), kn = 1 - k;
      var sq = ik ? Gt.q : 0, wIK = kn * (1 - air) * (1 - hng);   // v3.5: how much of the leg pose the IK gait owns
      var breathe = Math.sin(t * 1.6) * 0.02, dance = st.dance ? Math.sin(t * 5.5) : 0;

      // --- locomotion pose (scaled by 1-k), then gather pose (scaled by k)
      if (ik) bones.pelvis.position.y = pelvisY + Gt.pel * wIK + dance * 1.5 * kn - 36 * k;
      else bones.pelvis.position.y = pelvisY + (Math.abs(s) * (1.6 + 2 * run) * a + dance * 1.5) * kn - 36 * k;
      bones.pelvis.rotation.set(0, (s * 0.08 * a + dance * 0.12) * kn, 0);
      set('spine_01', (0.05 * a + 0.08 * run * a + 0.14 * sq * a) * kn + 0.50 * k, 0, 0);
      set('spine_03', breathe + 0.22 * k, -s * 0.10 * a * kn + 0.35 * swg, dance * 0.05);
      set('neck_01', 0, s * 0.05 * a * kn, 0);
      set('head', 0.12 * k - 0.04 * a * kn, 0, dance * 0.06);
      if (ik) {   // v3.5: IK legs, with the gather, jump and hang poses layered on top as before
        var gl = Gt.legs.l, gr = Gt.legs.r;
        set('thigh_l', gl[0] * wIK - 1.35 * k - 0.95 * air - 0.55 * hng, 0, 0);
        set('thigh_r', gr[0] * wIK - 0.25 * k - 0.55 * air - 0.4 * hng + Math.sin(t * 2) * 0.08 * hng, 0, 0);
        set('calf_l', gl[1] * wIK + 1.55 * k + 1.3 * air + 0.7 * hng, 0, 0);
        set('calf_r', gr[1] * wIK + 1.75 * k + 0.9 * air + 0.6 * hng, 0, 0);
        set('foot_l', gl[2] * wIK - 0.2 * k, 0, 0);
        set('foot_r', gr[2] * wIK + 0.3 * k, 0, 0);
      } else {
      set('thigh_l', (s * sw) * kn - 1.35 * k - 0.95 * air - 0.55 * hng, 0, 0);
      set('thigh_r', (-s * sw) * kn - 0.25 * k - 0.55 * air - 0.4 * hng + Math.sin(t * 2) * 0.08 * hng, 0, 0);
      set('calf_l', (0.12 + 0.75 * Math.max(0, -c)) * sw * kn + 1.55 * k + 1.3 * air + 0.7 * hng, 0, 0);
      set('calf_r', (0.12 + 0.75 * Math.max(0, c)) * sw * kn + 1.75 * k + 0.9 * air + 0.6 * hng, 0, 0);
      set('foot_l', -0.2 * sw * Math.max(0, c) * kn - 0.2 * k, 0, 0);
      set('foot_r', -0.2 * sw * Math.max(0, -c) * kn + 0.3 * k, 0, 0);
      }
      var armA = ik ? 0.6 + 0.25 * sq : 0.6, elb = ik ? 0.25 + 0.55 * run + 0.5 * sq : 0.25;   // sprint: bigger arm drive, elbows bent
      var tool = Math.sin(t * 9) * 0.18 * k;
      set('upperarm_l', ((-s * armA * a + dance * 0.4) * kn - 0.55 * k - 0.9 * air) * (1 - hng) - 2.95 * hng, 0, (dance * -0.3 + 0.35 * air) * (1 - hng) + 0.5 * hng);
      set('upperarm_r', ((s * armA * a - dance * 0.4) * kn * (1 - swg) - 0.55 * k + tool - 0.9 * air - 2.1 * swg) * (1 - hng) - 2.95 * hng, 0, (dance * 0.3 - 0.35 * air) * (1 - hng) - 0.5 * hng);
      set('lowerarm_l', (-elb * a * kn - 0.5 * k) * (1 - hng) - 0.25 * hng, 0, 0);
      set('lowerarm_r', (-elb * a * kn - 0.15 * k - 0.5 * swg) * (1 - hng) - 0.25 * hng, 0, 0);
      set('hand_r', 0, 0, 0); bones.pelvis.position.x = pelvisX;

      // --- hula: a kāholo-style sway. Knees soft, hips shift toward the step, one arm reaches out to that side,
      // the other comes forward across the body, and the head follows the reaching hand. A two-second cycle.
      if (hul > 0.001) {
        var ck = st.clock != null ? st.clock : t, u = Math.sin(ck * Math.PI), wr = (1 + u) / 2, wl = 1 - wr, wave = Math.sin(ck * Math.PI * 2);
        bones.pelvis.position.y -= 5 * hul; bones.pelvis.position.x = pelvisX - u * 4 * hul; bones.pelvis.rotation.z += u * 0.1 * hul;
        mix('spine_01', 0.04, 0, 0, hul); mix('spine_03', breathe, 0, -u * 0.08, hul); mix('head', 0.05, -u * 0.3, 0, hul);
        mix('thigh_l', -0.38, 0, -u * 0.05, hul); mix('thigh_r', -0.38, 0, -u * 0.05, hul);   // z keeps the feet planted under the hip sway
        mix('calf_l', 0.7, 0, 0, hul); mix('calf_r', 0.7, 0, 0, hul);
        mix('foot_l', -0.32, 0, 0, hul); mix('foot_r', -0.32, 0, 0, hul);
        mix('upperarm_l', (1 - wl) * -1.4, 0, wl * 1.4 + (1 - wl) * -0.165, hul); mix('lowerarm_l', -0.2 + wave * 0.12, 0, 0, hul);
        mix('upperarm_r', (1 - wr) * -1.4, 0, wr * -1.4 + (1 - wr) * 0.165, hul); mix('lowerarm_r', -0.2 - wave * 0.12, 0, 0, hul);
      }
      // --- pull: sit back into a squat, lean back, both arms reaching down to the stem; st.strain (0-1) adds a tremble
      if (pul > 0.001) {
        var tr = (st.strain || 0) * Math.sin(t * 38) * 0.05;
        bones.pelvis.position.y -= 16 * pul; bones.pelvis.position.z = -6 * pul;
        mix('spine_01', -0.32 + tr, 0, 0, pul); mix('spine_03', -0.1, 0, tr, pul); mix('head', 0.25, 0, 0, pul);
        mix('thigh_l', -0.95, 0, -0.08, pul); mix('thigh_r', -0.95, 0, 0.08, pul); mix('calf_l', 1.25, 0, 0, pul); mix('calf_r', 1.25, 0, 0, pul); mix('foot_l', -0.3, 0, 0, pul); mix('foot_r', -0.3, 0, 0, pul);
        mix('upperarm_l', -0.6 + tr, 0, -0.45, pul); mix('upperarm_r', -0.6 - tr, 0, 0.45, pul); mix('lowerarm_l', -0.15, 0, 0, pul); mix('lowerarm_r', -0.15, 0, 0, pul);
      } else bones.pelvis.position.z = 0;
      // --- shaka: right forearm up beside the face, hand rocking side to side
      if (shk > 0.001) {
        mix('upperarm_r', -0.25, 0.4, -1.4, shk); mix('lowerarm_r', 0.4, 0.8, -1.5, shk); mix('hand_r', 0, Math.sin(t * 16) * 0.5, 0, shk);
      }
    }
    update(0, { speed: 0 });
    return { root: root, bones: bones, update: update, gait: function () { return gait; } };
  }
  window.IziahRig = { build: build };
})();
