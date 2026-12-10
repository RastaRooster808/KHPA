// the decal from wardrobe.js itself: gap to the shirt along z at every vertex
global.window = global; require('/home/claude/khpa-game/game/iziah-data.js');
const src = require('fs').readFileSync('/home/claude/khpa-game/game/src/systems/wardrobe.js', 'utf8');
const fn = src.slice(src.indexOf('function shirtZ'), src.indexOf('function decalGeo'));
eval(fn); const sh = window.IZIAH_DATA.meshes.filter(m => m.bone === 'spine_04' && m.group === 'body' && /Shirt$/.test(m.mat))[0];
for (const side of [1, -1]) { let miss = 0; for (let gy = 0; gy <= 8; gy++) for (let gx = 0; gx <= 8; gx++) { const x = (-10 + gx * 2.5) * side, y = 10 - gy * 2.5 + (side > 0 ? 1.5 : 2.5); if (shirtZ(sh, x, y, side) === null) miss++; } console.log(side > 0 ? 'front' : 'back', 'misses', miss, '/ 81 (each hit sits 0.4 cm off the cloth)'); }
