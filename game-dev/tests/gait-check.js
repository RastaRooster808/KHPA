// Numeric check of the v3.5 rig gait: planted feet stay put in the world, and the IK lands each ankle on its target.
global.window = global;
require('/home/claude/khpa-game/game/iziah-data.js');
require('/home/claude/khpa-game/game/iziah.js');
function V() { return { x: 0, y: 0, z: 0, set: function (a, b, c) { this.x = a; this.y = b; this.z = c; } }; }
function G() { return { position: V(), rotation: V(), scale: V(), children: [], add: function (c) { this.children.push(c); } }; }
var THREE = { Group: G, Mesh: function () { return G(); }, BufferGeometry: function () { return { setAttribute: function () {}, setIndex: function () {}, computeVertexNormals: function () {} }; },
  Float32BufferAttribute: function () {}, MeshLambertMaterial: function () {}, Color: function () {}, DoubleSide: 2, FrontSide: 0 };
var sc = 0.0155, R = IziahRig.build(THREE, sc), B = R.bones;
function fkAnkle(side) {   // sagittal forward kinematics from the bone rotations (x only)
  var hipY = B.pelvis.position.y - 4, th = B['thigh_' + side].rotation.x, cf = B['calf_' + side].rotation.x;
  var a1 = -th, z1 = 0.5 * Math.cos(a1) + 42 * Math.sin(a1), y1 = -42 * Math.cos(a1) + 0.5 * Math.sin(a1);   // rotate (0,-42,0.5) by th about x
  var r = th + cf; // calf world rotation.x
  var z2 = Math.sin(r) * -41 * -1 + Math.cos(r) * -1.5, y2 = Math.cos(r) * -41 - Math.sin(r) * -1.5;
  // rotation about x by r: y' = y cos r - z sin r, z' = y sin r + z cos r for (0,-41,-1.5)
  y2 = -41 * Math.cos(r) - (-1.5) * Math.sin(r); z2 = -41 * Math.sin(r) + (-1.5) * Math.cos(r);
  y1 = -42 * Math.cos(th) - 0.5 * Math.sin(th); z1 = -42 * Math.sin(th) + 0.5 * Math.cos(th);
  return { y: hipY + y1 + y2, z: z1 + z2 };
}
var out = {};
[3, 11, 20].forEach(function (v) {
  var dt = 1 / 60, body = 0, worst = 0, ikErr = 0, plantedZ = { l: null, r: null };
  for (var i = 0; i < 600; i++) {
    body += v * dt; R.update(dt, { v: v, ground: function () { return 0; } });
    var g = R.gait();
    ['l', 'r'].forEach(function (sd) {
      var f = sd === 'l' ? g.fl : g.fr, stance = f.ph < g.beta, wz = body + f.z * sc;
      if (i > 120 && stance && f.ph > 0.05 && f.ph < g.beta - 0.05) { if (plantedZ[sd] == null) plantedZ[sd] = wz; worst = Math.max(worst, Math.abs(wz - plantedZ[sd])); }
      else plantedZ[sd] = null;
      if (i > 120) { var a = fkAnkle(sd), want = f; var e = Math.hypot(a.y - want.y, a.z - want.z); if (Math.hypot(want.y - (B.pelvis.position.y - 4), want.z) < 82.9) ikErr = Math.max(ikErr, e); }
    });
  }
  var g2 = R.gait();
  out[v] = { cadenceHz: +g2.f.toFixed(2), contactCm: +g2.c.toFixed(1), duty: +g2.beta.toFixed(2), footSlideUnits: +worst.toFixed(4), ikErrCm: +ikErr.toFixed(2), pelvisCm: +g2.pel.toFixed(1) };
});
// slope: ground rising 0.25 per unit forward; feet should differ in height and the pelvis drop to the lower foot
for (var j = 0; j < 120; j++) R.update(1 / 60, { v: 0, ground: function (x, z) { return z * 0.25 + x * 0.3; } });
var g3 = R.gait(); out.idleSlope = { lFootCm: +g3.fl.y.toFixed(1), rFootCm: +g3.fr.y.toFixed(1), pelvisCm: +g3.pel.toFixed(1), footL: +B.foot_l.rotation.x.toFixed(3), ikL: fkAnkle('l'), want: g3.fl.y };
console.log(JSON.stringify(out, null, 1));
