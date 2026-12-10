// every decal size in use: does each vertex land on the shirt (front and back)?
global.window = global; require('/home/claude/khpa-game/game/iziah-data.js');
const src = require('fs').readFileSync('/home/claude/khpa-game/game/src/systems/wardrobe.js', 'utf8'); eval(src.slice(src.indexOf('function shirtZ'), src.indexOf('function decalGeo')));
const sh = window.IZIAH_DATA.meshes.filter(m => m.bone === 'spine_04' && m.group === 'body' && /Shirt$/.test(m.mat))[0];
[['default front', 1, 20, 20, 1.5], ['default back', -1, 20, 20, 2.5], ['rooster panel front', 1, 23, 23, 0], ['drum panel back', -1, 25, 14, 0], ['drum panel front', 1, 25, 14, 0]].forEach(([n, side, W, H, cy]) => {
  let miss = 0; for (let gy = 0; gy <= 8; gy++) for (let gx = 0; gx <= 8; gx++) { const x = (-W / 2 + gx * W / 8) * side, y = H / 2 - gy * H / 8 + cy; if (shirtZ(sh, x, y, side) === null) miss++; }
  console.log(n, W + 'x' + H, 'misses', miss, '/ 81');
});
