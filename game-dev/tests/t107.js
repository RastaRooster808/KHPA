// v6.2 Kingdom photos in the Reading Room. Runs with plain Node (no browser): story.js and art.js are loaded in a sandbox.
//   node game-dev/tests/t107.js
// Checks: every archiveArt entry has a picture in art.js (the viewer skips any that don't), the three v6.2 photos are listed for
// the Reading Room with a title, caption and first-look KC, each picture is a WebP with its size and alt text, and the
// unconfirmed photos say so. Not covered here: how the viewer looks (needs a real browser).
const fs = require('fs'), vm = require('vm'), path = require('path');
const G = path.join(__dirname, '..', '..', 'game'); const box = { window: {} }; box.window.window = box.window; vm.createContext(box);
['story.js', 'art.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(G, f), 'utf8'), box));
const W = box.window, STORY = W.KHPA_STORY || W.STORY || Object.values(W).find(v => v && v.archiveArt), ART = W.KHPA_ART;
let bad = 0; const check = (c, k) => { console.log((c ? 'ok     ' : 'FAILED ') + k); if (!c) bad++; };
check(STORY && Array.isArray(STORY.archiveArt), 'story has archiveArt');
check(ART && typeof ART === 'object', 'art.js sets KHPA_ART');
STORY.archiveArt.forEach(a => check(!!ART[a.id], 'picture for ' + a.id));
['kaimiloaDeck', 'kingdomOfficers', 'kingdomSalute'].forEach(id => {
  const a = STORY.archiveArt.find(x => x.id === id), im = ART[id];
  check(a && a.title && a.text && a.meta && a.kc > 0, id + ' has title, caption, meta and KC');
  check(a && (a.where || []).indexOf('reading') >= 0, id + ' is listed in the Reading Room');
  check(im && /^data:image\/webp;base64,/.test(im.uri) && im.w > 0 && im.h > 0 && im.alt, id + ' is a WebP with size and alt text');
});
['kingdomOfficers', 'kingdomSalute'].forEach(id => check(/not yet confirmed/.test(STORY.archiveArt.find(x => x.id === id).text), id + ' says what is not confirmed'));
const k = STORY.archiveArt.find(x => x.id === 'kaimiloaDeck');
check(k.sources.length >= 1 && k.sources.every(s => /^https:\/\//.test(s.url)), 'kaimiloaDeck has https sources');
if (bad) { console.log(bad + ' FAILED'); process.exit(1); } console.log('t107 all passed');
