/* ============================== v2.1 KEIKI CREW ============================== */
// For the Keiki Design Crew (kids who playtest and help design the game). Three tabs:
//  Save code: copy this game as a code (back it up, or send it with a bug) or load one. Saves hold game progress only.
//  Crew Lab: sliders for the numbers in crew-lab.js; "Use these settings" saves them on this device and restarts the game.
//  Crew report: nickname only, the five huddle questions, sent by a parent by email (or copied). Text that looks like an
//  email address or phone number is refused, so personal details stay out.
var CREW_TO = 'info@rastarooster.com', crewTab = 'card', labPending = {};
var CREW = (STORY && STORY.crew) || { ranks: [{ name: 'Rookie', xp: 0 }], missionXP: 5, reportXP: 10, colors: [], badges: [], codes: {} };
function localDay() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
// XP, ranks and badges
function crewXP() {
  var x = 0; CREW.badges.forEach(function (b) { if (save.crew.badges[b.id]) x += b.xp; });
  return x + missions().filter(function (m) { return m.done; }).length * (CREW.missionXP || 0) + (save.crew.reports | 0) * (CREW.reportXP || 0);
}
function crewRank(xp) { var r = 0; CREW.ranks.forEach(function (R, i) { if (xp >= R.xp) r = i; }); return r; }
var hqPopT = null;
function hqPop(text) { var el = $('hq-pop'); el.textContent = text; el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); clearTimeout(hqPopT); hqPopT = setTimeout(function () { el.hidden = true; }, 3500); }
function crewRankCheck() {
  var r = crewRank(crewXP()); if (r <= (save.crew.rankSeen | 0)) return;
  save.crew.rankSeen = r; persist(); var n = CREW.ranks[r].name;
  setTimeout(function () { toast('Rank up: ' + n + '!'); hqPop('Rank up: ' + n + '!'); if (openSet.crew) renderCard(); }, 900);
}
function crewBadge(id) {
  if (save.crew.badges[id]) return false;
  var b = CREW.badges.filter(function (q) { return q.id === id; })[0]; if (!b) return false;
  save.crew.badges[id] = localDay(); persist(); toast('Badge unlocked: ' + b.name); hqPop('Badge unlocked: ' + b.name + '  +' + b.xp + ' XP');
  if (openSet.crew) renderCard(id); crewRankCheck(); return true;
}
function crewCheck() {   // badges earned by playing (checked a few times a second; each only once)
  if ((save.stewTier | 0) >= 1) crewBadge('forest');
  if (save.coqui && save.coqui.cleared && save.coqui.cleared.n3) crewBadge('nightowl');
  if (save.wardrobe.wearing === 'kanaka-royal') crewBadge('royal');
  if (save.kins && Object.keys(save.kins.stars).some(function (k) { return save.kins.stars[k] >= 3; })) crewBadge('tumbler');
}
function setCrewColor(hex) { save.crew.color = hex; $('crew').style.setProperty('--crew', hex); if (save.wardrobe.wearing === 'crew-tee') applyOutfit(); persist(); renderCard(); }
function renderCard(newId) {
  var C = save.crew, xp = crewXP(), r = crewRank(xp), cur = CREW.ranks[r], nx = CREW.ranks[r + 1];
  $('crew').style.setProperty('--crew', C.color);
  $('hq-name').textContent = C.nick || 'New crew member'; $('hq-rank').textContent = cur.name;
  var pct = nx ? Math.round((xp - cur.xp) / (nx.xp - cur.xp) * 100) : 100;
  $('hq-xpfill').style.width = pct + '%'; $('hq-xpbar').setAttribute('aria-valuenow', pct);
  $('hq-xpt').textContent = xp + ' XP · ' + (nx ? (nx.xp - xp) + ' more to ' + nx.name : 'Top rank!');
  var sw = $('hq-swatches'); sw.innerHTML = '';
  CREW.colors.forEach(function (c, i) {
    var b = document.createElement('button'), on = c.hex === C.color; b.type = 'button'; b.className = 'hq-swatch'; b.style.background = c.hex;
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', on ? 'true' : 'false'); b.setAttribute('aria-label', c.name); b.tabIndex = on ? 0 : -1;
    b.addEventListener('click', function () { setCrewColor(c.hex); $('hq-swatches').children[i].focus(); });
    b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return; e.preventDefault(); var n = (i + d + CREW.colors.length) % CREW.colors.length; setCrewColor(CREW.colors[n].hex); $('hq-swatches').children[n].focus(); });
    sw.appendChild(b);
  });
  var tee = $('hq-tee'), wearingTee = save.wardrobe.wearing === 'crew-tee';
  tee.disabled = !C.tee || wearingTee; tee.textContent = !C.tee ? 'Crew tee: redeem a crew code to unlock it' : wearingTee ? 'Wearing the crew tee' : 'Wear the crew tee';
  var grid = $('hq-badges'), got = 0; grid.innerHTML = '';
  CREW.badges.forEach(function (b) {
    var has = !!C.badges[b.id], t = document.createElement('div'); if (has) got++;
    t.className = 'hq-badge' + (has ? ' got' : '') + (b.id === newId ? ' new' : ''); t.style.setProperty('--b', b.color);
    t.setAttribute('role', 'img'); t.setAttribute('aria-label', b.name + (has ? ', unlocked' : ', locked') + '. ' + b.how + '. ' + b.xp + ' XP.');
    t.innerHTML = '<span class="gl" aria-hidden="true"></span><span class="xp" aria-hidden="true"></span><b aria-hidden="true"></b><small aria-hidden="true"></small>';
    t.querySelector('.gl').textContent = has ? b.glyph : '?'; t.querySelector('.xp').textContent = '+' + b.xp; t.querySelector('b').textContent = b.name; t.querySelector('small').textContent = has ? 'Unlocked ' + C.badges[b.id] : b.how;
    grid.appendChild(t);
  });
  $('hq-bcount').textContent = got + ' of ' + CREW.badges.length;
  if (document.activeElement !== $('hq-nick')) $('hq-nick').value = C.nick;
}
$('hq-nick-save').addEventListener('click', function () {
  var v = $('hq-nick').value.trim();
  if (!v) { crewMsg('hq-msg', 'Type a nickname first.', true); return; }
  if (looksPersonal(v)) { crewMsg('hq-msg', 'That looks like an email or phone number. Make up a nickname instead.', true); return; }
  save.crew.nick = v; persist(); crewMsg('hq-msg', 'Nickname saved. Welcome to the crew, ' + v + '!'); crewBadge('crew'); renderCard();
});
$('hq-tee').addEventListener('click', function () {
  if (!save.crew.tee) return; if (save.wardrobe.owned.indexOf('crew-tee') < 0) save.wardrobe.owned.push('crew-tee');
  save.wardrobe.wearing = 'crew-tee'; applyOutfit(); persist(); refreshHUD(); crewMsg('hq-msg', 'Looking sharp! Change the color any time.'); renderCard();
});
$('hq-redeem').addEventListener('click', function () {
  var code = $('hq-code').value.toUpperCase().replace(/[\s-]+/g, ''), C = CREW.codes[code];
  if (!code) { crewMsg('hq-msg', 'Type a crew code first.', true); return; }
  if (code.indexOf('@') >= 0) {   // an email address typed in the code box: say where the real code is, and keep no copy of it
    $('hq-code').value = ''; crewMsg('hq-msg', "That's an email address, not a code. Any email works for your order. Your tee code is printed inside your Rasta Rooster order email and looks like RR-XXXX-XXXX.", true); return;
  }
  if (!C) { realTeeRedeem(code); return; }   // not a crew code: maybe a Real Rooster Tee code from a tee order
  if (save.crew.codes[code]) { crewMsg('hq-msg', 'You already redeemed that code.', true); return; }
  save.crew.codes[code] = localDay();
  if (C.tee) { save.crew.tee = true; if (save.wardrobe.owned.indexOf('crew-tee') < 0) save.wardrobe.owned.push('crew-tee'); }
  if (C.kc) { save.coins += C.kc; refreshHUD(); }
  if (C.ch4) { save.ch4.open = true; refreshHUD(); }   // v2.3: crew testers can open Chapter 4
  persist(); $('hq-code').value = ''; crewMsg('hq-msg', C.text + (C.kc ? ' +' + C.kc + ' KC.' : ''));
  if (C.badge) crewBadge(C.badge); renderCard();
});
/* Real Rooster Tee codes (v5.3). The order email for a Rasta Rooster tee shows a code; the game keeps only SHA-256 hashes
 * (story.js crew.realTee), so codes can't be read out of the game. Nothing is sent anywhere: the check runs on the device. */
function realTeeRedeem(code) {
  var R = CREW.realTee, bad = function () { crewMsg('hq-msg', code.indexOf('RR') === 0 ? "That tee code doesn't work. Check it against your order email: RR, then 8 letters and numbers." : "That code doesn't work. Check the spelling.", true); };
  if (!R || !R.hashes || !/^RR[0-9A-Z]{8}$/.test(code)) { bad(); return; }
  if (save.wardrobe.owned.indexOf(R.outfit) >= 0) { crewMsg('hq-msg', 'You already have the Real Rooster Tee.', true); return; }
  if (!(window.crypto && crypto.subtle && window.TextEncoder)) { crewMsg('hq-msg', 'Open the game at khpa.io to use this code.', true); return; }
  crypto.subtle.digest('SHA-256', new TextEncoder().encode(R.salt + code)).then(function (buf) {
    var hex = Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    if (R.hashes.indexOf(hex) < 0) { bad(); return; }
    var o = outfitById(R.outfit); if (!o || o.id !== R.outfit) { bad(); return; }
    save.crew.codes['realtee'] = localDay(); save.wardrobe.owned.push(R.outfit); wearOutfit(o);
    persist(); refreshHUD(); $('hq-code').value = ''; crewMsg('hq-msg', R.text); renderCard();
  }, bad);
}
$('hq-code').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('hq-redeem').click(); });
$('hq-nick').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('hq-nick-save').click(); });
function crewReported() {   // a report went out (sent or copied)
  var d = localDay(); if (save.crew.lastReport !== d) { save.crew.lastReport = d; save.crew.reports = (save.crew.reports | 0) + 1; }
  if (!save.crew.nick && $('cr-nick').value.trim()) save.crew.nick = $('cr-nick').value.trim();
  persist(); crewBadge('reporter'); if ($('cr-bug').value.trim()) crewBadge('bughunter'); if ($('cr-q4').value.trim()) crewBadge('ideas'); crewRankCheck();
}
function b64e(str) { return btoa(unescape(encodeURIComponent(str))); }
function b64d(str) { return decodeURIComponent(escape(atob(str))); }
/* Save codes (v2.1, simpler): only the parts of the game that differ from a new game, squeezed small (deflate) and written as
   KHPA2-…  Kids never type one: Copy puts it on the clipboard, "Paste and load" reads it back. Older KHPASAVE1: codes still load. */
var saveCodeCache = '';
function saveDiff() {
  var d = { _khpa: 2 };
  Object.keys(save).forEach(function (k) { if (JSON.stringify(save[k]) !== JSON.stringify(SAVE_DEFAULTS[k])) d[k] = save[k]; });
  return d;
}
function b64url(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unb64url(str) { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; var b = atob(str), out = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) out[i] = b.charCodeAt(i); return out; }
function streamBytes(bytes, stream) { return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(function (ab) { return new Uint8Array(ab); }); }
function makeSaveCode() {   // resolves to the short code (or the long one where the browser can't compress)
  persist(); var json = JSON.stringify(saveDiff());
  if (typeof CompressionStream === 'undefined') return Promise.resolve(saveCodeCache = 'KHPASAVE1:' + b64e(JSON.stringify(save)));
  return streamBytes(new TextEncoder().encode(json), new CompressionStream('deflate-raw')).then(function (z) { return (saveCodeCache = 'KHPA2-' + b64url(z)); },
    function () { return (saveCodeCache = 'KHPASAVE1:' + b64e(JSON.stringify(save))); });
}
function saveCode() { return saveCodeCache || ('KHPASAVE1:' + b64e(JSON.stringify(save))); }   // what Copy uses right away (the short one is made when the tab opens)
function validSave(o) { return o && typeof o === 'object' && !Array.isArray(o) ? o : null; }
function readSaveCode(code) {   // resolves to the save to load, or null
  code = String(code || '').replace(/\s+/g, '');
  if (code.indexOf('KHPASAVE1:') === 0) { try { var o = JSON.parse(b64d(code.slice(10))); return Promise.resolve(o && o.story && typeof o.coins === 'number' ? o : null); } catch (e) { return Promise.resolve(null); } }
  if (code.indexOf('KHPA2-') !== 0 || typeof DecompressionStream === 'undefined') return Promise.resolve(null);
  try {
    return streamBytes(unb64url(code.slice(6)), new DecompressionStream('deflate-raw')).then(function (b) {
      var o = JSON.parse(new TextDecoder().decode(b)); if (!o || o._khpa !== 2) return null; delete o._khpa; return validSave(o);
    }, function () { return null; });
  } catch (e) { return Promise.resolve(null); }
}
function crewMsg(id, text, bad) { var m = $(id); m.textContent = text; m.classList.toggle('bad', !!bad); }
function copyText(text, msgId, okText, onFail) {
  function fallback() {
    var ta = document.createElement('textarea'), ok = false; ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
    document.body.appendChild(ta); try { ta.select(); ta.setSelectionRange(0, text.length); ok = document.execCommand('copy'); } catch (e) {} document.body.removeChild(ta);
    if (ok) crewMsg(msgId, okText); else { crewMsg(msgId, "Couldn't copy by itself. Use the box below: select all, then Copy.", true); if (onFail) onFail(); }
  }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { crewMsg(msgId, okText); }, fallback); else fallback();
}
function openCrew(tab) { closeOverlay('bag'); openOverlay('crew'); $('crew').style.setProperty('--crew', save.crew.color); setCrewTab(tab || crewTab); crewCheck(); crewRankCheck(); }
function setCrewTab(t) {
  crewTab = t;
  if (t === 'card') { renderCard(); crewMsg('hq-msg', ''); }
  ['card', 'save', 'lab', 'report', 'room'].forEach(function (k) { var b = $('ct-' + k), on = k === t; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; $('cp-' + k).hidden = !on; });
  if (t === 'save') { cloudStatus(); saveCodeCache = ''; makeSaveCode().then(function (c) { $('sc-code').value = c; $('sc-len').textContent = c.length + ' letters'; }); crewMsg('sc-msg', ''); crewMsg('sc-msg2', ''); disarmLoad(); $('sc-manual').hidden = true; }
  if (t === 'lab') { labPending = Object.assign({}, window.KeikiCrewLab ? window.KeikiCrewLab.active : {}); renderLab(); crewMsg('cl-msg', window.KeikiCrewLab ? '' : 'The Crew Lab did not load. Reload the game to try again.', !window.KeikiCrewLab); }
  if (t === 'room') { renderRoom(); }   // v2.3 crew rooms
  if (t === 'report') { makeSaveCode(); if (!$('cr-nick').value && save.crew.nick) $('cr-nick').value = save.crew.nick; var L = window.KeikiCrewLab; $('cr-lab').disabled = !(L && L.on()); if (!(L && L.on())) $('cr-lab').checked = false; crewMsg('cr-msg', ''); }
}
['card', 'save', 'lab', 'report', 'room'].forEach(function (k, i, all) {
  $('ct-' + k).addEventListener('click', function () { setCrewTab(k); });
  $('ct-' + k).addEventListener('keydown', function (e) {   // arrow keys move between the tabs
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
    e.preventDefault(); var n = all[(i + d + all.length) % all.length]; setCrewTab(n); $('ct-' + n).focus();
  });
});
$('bag-crew').addEventListener('click', function () { openCrew(); });
$('crew-close').addEventListener('click', function () { closeOverlay('crew'); });
// Save code: Copy, then Paste and load (two taps, because it replaces the game here)
var pendingLoad = null;
function disarmLoad() { pendingLoad = null; $('sc-paste-load').textContent = 'Paste and load'; $('sc-load').textContent = 'Load this save'; if ($('sc-open')) $('sc-open').textContent = 'Load from a file'; }
$('sc-copy').addEventListener('click', function () {
  copyText(saveCode(), 'sc-msg', 'Copied! Now open Notes, tap and hold, and choose Paste. That is your backup.', function () { $('sc-show').open = true; });
  crewBadge('backup');
});
function armLoad(o, btn) {
  if (!o) { crewMsg('sc-msg2', "That doesn't look like a save code. Copy the whole code from your notes and try again.", true); disarmLoad(); return; }
  if (pendingLoad !== o) { pendingLoad = o; btn.textContent = 'Tap again to load it'; crewMsg('sc-msg2', 'Found your save! Loading replaces the game on this iPad.', true); return; }
  o._t = Date.now(); crewLoading = true; crewMsg('sc-msg2', 'Loading your game…');   // v2.5: the loaded game becomes the newest save (and goes to the cloud save too)
  var go = function () { handoffAndReload(o); };
  if (cloud.ref && cloud.ready) { var body = { t: o._t, v: '2.5', s: JSON.stringify(o) }; cloud.ref.set(body).then(function () { setTimeout(go, 200); }, function () { setTimeout(go, 200); }); } else setTimeout(go, 500);
}
$('sc-paste-load').addEventListener('click', function () {
  var btn = this;
  if (pendingLoad) { armLoad(pendingLoad, btn); return; }
  function manual() { $('sc-manual').hidden = false; crewMsg('sc-msg2', 'Paste your save code in the box, then tap Load this save.'); $('sc-paste').focus(); }
  if (!(navigator.clipboard && navigator.clipboard.readText)) { manual(); return; }
  navigator.clipboard.readText().then(function (t) { if (!t || !t.trim()) { manual(); return; } readSaveCode(t).then(function (o) { armLoad(o, btn); }); }, manual);
});
$('sc-load').addEventListener('click', function () {
  var btn = this; if (pendingLoad) { armLoad(pendingLoad, btn); return; }
  readSaveCode($('sc-paste').value).then(function (o) { armLoad(o, btn); });
});
$('sc-paste').addEventListener('input', disarmLoad);
// v2.5: save code to a file and back (the Claude app's download, or a normal download on KHPA.io)
function saveFile() {
  makeSaveCode().then(function (c) {
    var name = 'explore-aina-save-' + new Date().toISOString().slice(0, 10) + '.txt', C = window.claude;
    function plain() { try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([c], { type: 'text/plain' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); crewMsg('sc-msg', 'Saved as a file: ' + name + '. Keep it safe.'); } catch (e) { crewMsg('sc-msg', "Couldn't save a file here. Use Copy my save code instead.", true); $('sc-show').open = true; } }
    (C && C.use ? C.use('downloads') : Promise.resolve(null)).then(function (dl) {
      if (!dl) { plain(); return; }
      dl.save({ filename: name, data: c }).then(function (r) { crewMsg('sc-msg', r && r.status === 'delivered' ? 'Sent.' : 'Saved as a file: ' + name + '. Keep it safe.'); },
        function (e) { if (e && e.code === 'declined') crewMsg('sc-msg', 'Not saved. Tap again when you are ready.'); else { crewMsg('sc-msg', "Couldn't save a file here. Use Copy my save code instead.", true); $('sc-show').open = true; } });
    }, plain);
    crewBadge('backup');
  });
}
if ($('sc-file')) $('sc-file').addEventListener('click', saveFile);
if ($('sc-open')) {
  $('sc-open').addEventListener('click', function () { if (pendingLoad) { armLoad(pendingLoad, this); return; } $('sc-input').value = ''; $('sc-input').click(); });
  $('sc-input').addEventListener('change', function () {
    var f = this.files && this.files[0], btn = $('sc-open'); if (!f) return;
    if (f.size > 2000000) { crewMsg('sc-msg2', "That file is too big to be a save code.", true); return; }
    var rd = new FileReader(); rd.onload = function () { disarmLoad(); readSaveCode(String(rd.result || '').replace(/^Save code:\s*/i, '')).then(function (o) { armLoad(o, btn); }); };
    rd.onerror = function () { crewMsg('sc-msg2', "Couldn't open that file.", true); }; rd.readAsText(f);
  });
}
if ($('cloud-load')) { $('cloud-load').addEventListener('click', cloudLoadNewer); $('cloud-keep').addEventListener('click', cloudKeep); }
// Crew Lab
function labFmt(d, v) { return d.unit === 'x' ? v.toFixed(1) + 'x' : d.unit === 's' ? v + ' s' : String(v); }
function renderLab() {
  var L = window.KeikiCrewLab, el = $('cl-list'); el.innerHTML = ''; if (!L) return;
  var group = null;
  L.defs.forEach(function (d) {
    if (d.group !== group) { group = d.group; var h = document.createElement('div'); h.className = 'lab-group'; h.textContent = group; el.appendChild(h); }
    var v = d.id in labPending ? labPending[d.id] : d.normal, row = document.createElement('div'); row.className = 'lab-row';
    var lab = document.createElement('label'), id = 'lab-' + d.id; lab.htmlFor = id;
    var nm = document.createElement('span'); nm.textContent = d.label; var out = document.createElement('output'); out.htmlFor = id; lab.appendChild(nm); lab.appendChild(out);
    var r = document.createElement('input'); r.type = 'range'; r.id = id; r.min = d.min; r.max = d.max; r.step = d.step; r.value = v;
    var hint = document.createElement('small'); hint.className = 'hint'; hint.id = id + '-h'; r.setAttribute('aria-describedby', hint.id);
    function show() { var x = +r.value, ch = Math.abs(x - d.normal) > 1e-9; out.textContent = labFmt(d, x) + (ch ? '' : ' (normal)'); out.classList.toggle('changed', ch); hint.textContent = d.help + ' Normal: ' + labFmt(d, d.normal) + '.'; r.setAttribute('aria-valuetext', labFmt(d, x)); }
    r.addEventListener('input', function () { var x = +r.value; if (Math.abs(x - d.normal) < 1e-9) delete labPending[d.id]; else labPending[d.id] = x; show(); showLabCode(); crewMsg('cl-msg', 'Tap "Use these settings" to play with them.'); });
    var key = document.createElement('span'); key.className = 'lab-key'; key.textContent = d.key; key.title = 'Share code letter'; nm.prepend(key);
    show(); row.appendChild(lab); row.appendChild(r); row.appendChild(hint); el.appendChild(row);
  });
  showLabCode();
}
function showLabCode() { var L = window.KeikiCrewLab, c = L ? L.code(labPending) : ''; $('cl-code').textContent = c || 'All normal (no code yet)'; $('cl-code').classList.toggle('empty', !c); }
$('cl-apply').addEventListener('click', function () {
  var L = window.KeikiCrewLab; if (!L) return; L.save(labPending); if (Object.keys(labPending).length) crewBadge('tinker'); persist();
  crewMsg('cl-msg', Object.keys(labPending).length ? 'Settings saved. Restarting the game with them…' : 'Back to normal. Restarting the game…'); setTimeout(function () { location.reload(); }, 600);
});
$('cl-reset').addEventListener('click', function () { labPending = {}; renderLab(); crewMsg('cl-msg', 'All sliders are back to normal. Tap "Use these settings" to play.'); });
$('cl-copy').addEventListener('click', function () { var L = window.KeikiCrewLab; if (!L) return; var c = L.code(labPending); if (!c) { crewMsg('cl-msg', 'Move a slider first. Then you will have a code to share.', true); return; } copyText(c, 'cl-msg', 'Copied ' + c + '. Send it to your crew, or read it out loud!'); crewBadge('sharer'); });
$('cl-load').addEventListener('click', function () {
  var L = window.KeikiCrewLab, c = L && L.fromCode($('cl-paste').value);
  if (!c) { crewMsg('cl-msg', 'That is not a share code. Share codes look like LAB-W1.5-P0.', true); return; }
  labPending = c; renderLab(); crewMsg('cl-msg', 'Got it! Tap "Use these settings" to play with your friend\'s settings.');
});
// Crew report
var CREW_QS = [['cr-q1', 'Best moment'], ['cr-q2', 'Most confusing'], ['cr-q3', 'Too hard'], ['cr-q4', 'Idea to add'], ['cr-q5', 'Thing to cut'], ['cr-bug', 'Something broke']];
function looksPersonal(t) { return /[^\s@]+@[^\s@]+\.[^\s@]+/.test(t) || /(\d[\s().-]*){7,}/.test(t); }
function crewReport(withCodes) {
  var nick = $('cr-nick').value.trim(), fields = [['cr-nick', nick]].concat(CREW_QS.map(function (q) { return [q[0], $(q[0]).value.trim()]; }));
  if (!nick) { crewMsg('cr-msg', 'Add your crew nickname first.', true); $('cr-nick').focus(); return null; }
  for (var i = 0; i < fields.length; i++) if (looksPersonal(fields[i][1])) { crewMsg('cr-msg', 'That looks like an email or phone number. Please take it out: nicknames only.', true); $(fields[i][0]).focus(); return null; }
  if (!$('cr-parent').checked) { crewMsg('cr-msg', 'A parent or guardian needs to send this. Ask them to tick the box.', true); $('cr-parent').focus(); return null; }
  var L = window.KeikiCrewLab, lines = ['Keiki Crew report', 'Nickname: ' + nick, 'Job today: ' + $('cr-job').value, 'Game: Explore the ʻĀina, Puna prototype v2.4', 'Date: ' + localDay(), ''];
  CREW_QS.forEach(function (q) { var v = $(q[0]).value.trim(); if (v) lines.push(q[1] + ': ' + v); });
  if ($('cr-lab').checked && L && L.on()) { lines.push('', 'Crew Lab settings: ' + L.summary().join('; '), 'Share code: ' + L.code()); }
  if (withCodes && $('cr-save').checked) lines.push('', 'Save code: ' + saveCode());
  return lines.join('\n');
}
$('cr-copy').addEventListener('click', function () { var t = crewReport(true); if (t) { copyText(t, 'cr-msg', 'Report copied. Paste it into an email to ' + CREW_TO + '.'); crewReported(); } });
$('cr-send').addEventListener('click', function () {
  var full = crewReport(true); if (!full) return;
  var subject = 'Keiki Crew report: ' + $('cr-nick').value.trim(), url = 'mailto:' + CREW_TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(full);
  if (url.length > 1900) {   // too long for some email apps: send the answers, and copy the whole report (with the save code) to paste in
    var short = crewReport(false) + '\n\n(The save code is on the clipboard: tap and hold here, then Paste.)';
    url = 'mailto:' + CREW_TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(short);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText('Save code: ' + saveCode()).catch(function () {});
  }
  crewMsg('cr-msg', 'Your email app should open with the report. If it does not, tap "Copy report" and paste it into an email to ' + CREW_TO + '.'); crewReported();
  try { window.location.href = url; } catch (e) {}
});
function labBadge() { var L = window.KeikiCrewLab, b = $('lab-badge'); if (b) { b.hidden = !(L && L.on()); b.title = L && L.on() ? L.summary().join('; ') : ''; } }
labBadge();
$('bag-hint').addEventListener('click', function () { closeOverlay('bag'); askRooster(); });   // v1.9: Rooster's hint lives in the Bag on touch
(function () {   // v1.9: collapsible Stewardship Index and Controls
  var st = $('stew-toggle'), stew = $('stew'), collapsed = true;
  try { collapsed = localStorage.getItem('khpa_stew_open') !== '1'; } catch (e) {}
  function setStew(c) { collapsed = c; stew.classList.toggle('collapsed', c); st.setAttribute('aria-expanded', c ? 'false' : 'true'); try { localStorage.setItem('khpa_stew_open', c ? '0' : '1'); } catch (e) {} }
  setStew(collapsed); st.addEventListener('click', function () { setStew(!collapsed); });
  var ht = $('help-toggle'), help = $('help'); function setHelp(o) { help.classList.toggle('open', o); ht.setAttribute('aria-expanded', o ? 'true' : 'false'); }
  setHelp(false); ht.addEventListener('click', function () { setHelp(!help.classList.contains('open')); });
})();
$('bag-voices').addEventListener('click', function () { save.voices = !save.voices; persist(); if (!save.voices) stopSpeaking(); renderBag(); });   // v2.2
$('bag-sounds').addEventListener('click', function () { save.sounds = !save.sounds; persist(); renderBag(); });   // v1.7: the coquí chorus
$('bag-selfie').addEventListener('click', function () { closeOverlay('bag'); showSelfie({ stars: save.zip.best, img: save.zip.photo, rooster: save.zip.rooster }, [], true); });
$('sf-close').addEventListener('click', function () { closeOverlay('selfie'); });
$('minimap').addEventListener('click', function () { openMap(); });
$('minimap').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openMap(); } });
$('map-cv').addEventListener('click', mapClick);
$('hm-close').addEventListener('click', function () { closeOverlay('heli-menu'); });
$('obs-close').addEventListener('click', function () { closeOverlay('obs'); });
$('obs-cv').addEventListener('click', obsClick);
$('hm-palace').addEventListener('click', startPalaceFlight);
$('hr-again').addEventListener('click', function () { closeOverlay('heli-res'); openHeliMenu(); });
$('hr-palace').addEventListener('click', startPalaceFlight);
$('hr-close').addEventListener('click', function () { closeOverlay('heli-res'); });
$('map-close').addEventListener('click', function () { closeOverlay('map'); });
$('map-clear').addEventListener('click', function () { clearWaypoint(); renderMap(); });
$('map-look').addEventListener('click', function () { closeOverlay('map'); useBinoculars(); });
$('sf-again').addEventListener('click', function () { closeOverlay('selfie'); zipBack(); startZip(); });
$('zip-snap').addEventListener('pointerdown', function (e) { e.preventDefault(); takeSelfie(); });
$('zip-snap').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); } });
$('rsay').addEventListener('pointerdown', function (e) { if (e.target && e.target.id === 'rsay-go') return; rsayT = 0; $('rsay').hidden = true; });   // tap to dismiss (v2.4: not the Talk story button)
$('bag-rooster').addEventListener('click', function () { save.rooster.auto = !save.rooster.auto; persist(); renderBag(); });

/* ============================== SAVY STUDIO, MASTER MASON'S MILL, HULA STUDIO ============================== */
// Outfits, the mill and the hula studio come from story.js (studio, mill, hula). Power-ups are game effects only.
var STUDIO = (STORY && STORY.studio) || { name: 'Savy Studio', outfits: [] }, MILL = (STORY && STORY.mill) || { lumberPerTree: 6, sellPrice: 3, board: { lumber: 10 } };
function trustNeed() { return (MILL && MILL.trustNeeded) || 100; }
function masonReady() { return save.trust >= trustNeed(); }   // v1.7: Master Mason helps only with full community support
var HULA = (STORY && STORY.hula) || { lumber: 24, trust: 30, coins: 40 }, menuKind = null, fellTarget = null, headExtra = null;
function outfitById(id) { for (var i = 0; i < STUDIO.outfits.length; i++) if (STUDIO.outfits[i].id === id) return STUDIO.outfits[i]; return STUDIO.outfits[0] || null; }
function wearing() { return outfitById(save.wardrobe.wearing); }
function perk(type) { var o = wearing(); return o && o.perk && o.perk.type === type ? o.perk.value : null; }
function extraBoards() { return (perk('boards') || 0) + (save.surf.board ? 1 : 0); }
function applyOutfit() {
  var o = wearing(); if (!o || !iziah) return;
  iziah.root.traverse(function (m) {
    if (!m.isMesh) return; var n = m.name || '';
    if (n.indexOf('helmet:') === 0) m.visible = o.head === 'ipu';
    else if (/M_Iziah_Shirt$/.test(n)) m.material.color.set(o.id === 'crew-tee' ? save.crew.color : o.shirt);   // v2.1: the crew tee wears the crew color
    else if (/M_Iziah_Pants$/.test(n)) m.material.color.set(o.pants);
    else if (/M_Iziah_Gold$/.test(n)) { if (m.userData.gold0 == null) m.userData.gold0 = m.material.color.getHex(); m.material.color.set(o.accents && o.accents.gold ? o.accents.gold : m.userData.gold0); }   // v2.5 accents
  });
  if (headExtra) iziah.bones.head.remove(headExtra);
  headExtra = o.head === 'ipu' ? null : headwear(o.head, '#1d1410', false, null, o.id === 'crew-tee' ? save.crew.color : null); if (headExtra) iziah.bones.head.add(headExtra);
  if (typeof applyLei === 'function' && leiKukui !== undefined) applyLei();   // keep the lei sitting right with the new headwear
}
function buyOutfit(o) {
  if (save.coins < o.price) { toast('Not enough Kanaka Coin'); return; }
  save.coins -= o.price; save.wardrobe.owned.push(o.id); toast(o.name + ' is yours'); wearOutfit(o);
}
function wearOutfit(o) { save.wardrobe.wearing = o.id; applyOutfit(); persist(); refreshHUD(); toast('Wearing ' + o.name + (o.perk ? ': ' + o.perk.text : '')); renderMenu(); focusMenu('[data-outfit="' + o.id + '"]'); }
function menuRow(name, desc, ef, label, disabled, onClick, key, val) {
  var row = document.createElement('div'), info = document.createElement('div'), nm = document.createElement('b'), d = document.createElement('small'), e = document.createElement('span');
  row.className = 'shop-item'; nm.textContent = name; d.textContent = desc || ''; e.className = 'ef'; e.textContent = ef || '';
  info.appendChild(nm); info.appendChild(d); if (ef) info.appendChild(e); row.appendChild(info);
  if (label) { var bt = document.createElement('div'), b = document.createElement('button'); bt.className = 'shop-btns'; b.type = 'button'; b.className = 'btn alt'; b.textContent = label; b.disabled = !!disabled; if (key) b.setAttribute(key, val); b.addEventListener('click', onClick); bt.appendChild(b); row.appendChild(bt); }
  return row;
}
function focusMenu(sel) { var b = document.querySelector(sel); if (b && !b.disabled) b.focus(); else { b = document.querySelector('#menu-items button:not([disabled])') || $('menu-close'); b.focus(); } }
function openMenu(kind) { menuKind = kind; openOverlay('menu'); renderMenu(); setTimeout(function () { focusMenu('#menu-items button:not([disabled])'); }, 30); }
function renderMenu() {
  if (!openSet.menu) return;
  var list = $('menu-items'); list.innerHTML = '';
  if (v29RailMenu(list) || v28PopoMenu(list) || v28RenderMenu(list) || v25RenderMenu(list) || v26RenderMenu(list)) return;   // v2.8: KHPA Office services   // v2.5, v2.6: merch, KHPA registration, the Rasta Rooster booth, your stall, the Hale Kula
  if (menuKind === 'studio') {
    $('menu-layer').textContent = 'Wardrobe'; $('menu-h').textContent = STUDIO.name; $('menu-sub').textContent = STUDIO.sub || '';
    $('menu-foot').textContent = 'You have ' + save.coins + ' KC. A power-up works while you wear that outfit. Sample looks for the game.';
    STUDIO.outfits.forEach(function (o) {
      var owned = save.wardrobe.owned.indexOf(o.id) >= 0, on = save.wardrobe.wearing === o.id;
      if ((o.crew || o.code) && !owned) return;   // v5.3: so does the Real Rooster Tee, once its code unlocks it
      if (false) return;   // v2.1: the crew tee shows here once a crew code unlocks it
      // v3.9: Savy Studio now stocks every outfit, the booth tees included (they're still sold at the Rasta Rooster booth too)
      list.appendChild(menuRow(o.name + (owned ? '' : ' · ' + o.price + ' KC'), o.desc, o.perk ? o.perk.text : 'No power-up', on ? 'Wearing' : owned ? 'Wear' : 'Buy', on || (!owned && save.coins < o.price),
        function () { if (owned) wearOutfit(o); else buyOutfit(o); }, 'data-outfit', o.id));
    });
  } else if (menuKind === 'store') { renderStore(list);   // v1.7 Kuleana Feed & Hardware
  } else if (menuKind === 'village') {   // v1.7 Chapter 3: the village ledger
    var V = save.village, nxt = nextProject(), pr = 0, pn = 0, ready = V.harvests >= VC.harvestsNeeded;
    var po = 0; farm3.crops.forEach(function (c, i) { if (cropRipe(i)) { if (c.kind === 'papaya') pr++; else if (c.kind === 'pineapple') pn++; else po++; } });
    $('menu-layer').textContent = 'Village ledger'; $('menu-h').textContent = 'Ke Kauhale'; $('menu-sub').textContent = "Farm sales, the 5% for the South Point harbor, and the village projects, in order";
    list.appendChild(menuRow('South Point harbor (Ka Lae)', "The Kingdom's 5% of every sale builds and grows a harbor at South Point.", harborText(), null));
    $('menu-foot').textContent = 'Village fund ' + kc2(V.fund) + ' · South Point harbor fund (the Kingdom\'s 5% of every sale) ' + kc2(V.kingdom) + ' · Sales ' + V.sales + ' KC · Your lumber ' + save.lumber + ' · Your KC ' + save.coins + '. A game economy: Kanaka Coin is in-game only.';
    list.appendChild(menuRow('The farm', V.planted ? 'Ripe now: ' + pr + ' papaya, ' + pn + ' pineapple' + (po ? ', ' + po + ' more' : '') + '. Harvest at the farm up the hill. New starts: Kuleana Feed & Hardware.' : 'Not planted yet.', 'Harvests sold: ' + V.harvests + (ready ? '' : ' (projects open after ' + VC.harvestsNeeded + ')'), null));
    var bs = Math.ceil(V.boost || 0);
    list.appendChild(menuRow('Golden shots for the whole kauhale · ' + SH.price + ' KC', 'A round from the Golden Shot Bar for every family. For ' + Math.round(SH.boostSecs / 60) + ' minutes the crops ripen ' + SH.boostGrow + 'x faster and sales are worth ' + Math.round((SH.boostSale - 1) * 100) + '% more.' + (V.olenaOn ? '' : ' The first round gets the families growing ʻōlena.'), bs > 0 ? 'Boost on: ' + Math.floor(bs / 60) + ':' + ('0' + bs % 60).slice(-2) + ' left' : '', 'Buy a round', save.coins < SH.price || !V.planted, buyShots, 'data-proj', 'shots'));
    if (V.olenaOn) list.appendChild(menuRow('Trade ʻōlena for golden shots', 'The families dig ʻōlena (turmeric) and trade ' + SH.trade + ' roots to the Golden Shot Bar for another round.', 'ʻŌlena in stock: ' + (V.olena || 0) + ' roots', 'Trade ' + SH.trade, (V.olena || 0) < SH.trade, tradeOlena, 'data-proj', 'trade'));
    list.appendChild(menuRow('Give to the village fund', 'Chip in from your own Kanaka Coin.', V.given ? 'You have given ' + V.given + ' KC' : '', 'Give ' + VC.give + ' KC', save.coins < VC.give, giveToFund, 'data-proj', 'give'));
    VC.projects.forEach(function (P, i) {
      var done = !!V.built[P.id], isNext = !!nxt && nxt.id === P.id, cost = P.fund + ' KC from the fund' + (P.lumber ? ' + ' + P.lumber + ' lumber' : '');
      var can = isNext && ready && V.fund >= P.fund && save.lumber >= (P.lumber || 0);
      list.appendChild(menuRow((i + 1) + '. ' + P.name, P.desc, done ? 'Built' : cost, done ? 'Built' : isNext ? 'Build' : 'Later', done || !can, function () { buildProject(P.id); }, 'data-proj', P.id));
    });
  } else if (menuKind === 'mill') {
    var B = MILL.board || { lumber: 10 };
    $('menu-layer').textContent = 'Lumber'; $('menu-h').textContent = MILL.name || "Mason's Mill"; $('menu-sub').textContent = MILL.sub || '';
    $('menu-foot').textContent = 'Your lumber: ' + save.lumber + ' boards · ' + save.coins + ' KC. ' + (masonReady() ? 'Call Master Mason over at any big albizia by the road to get more.' : 'Master Mason drops trees once you have full community support (trust ' + Math.round(save.trust) + '/' + trustNeed() + ').');
    STORE.tools.filter(function (T) { return T.id === 'koi' || T.id === 'oo'; }).forEach(function (T) { var own = hasTool(T.id); list.appendChild(menuRow(T.name + (own ? '' : ' · ' + T.price + ' KC'), T.desc, own ? 'Yours' : '', own ? 'Yours' : 'Buy', own || save.coins < T.price, function () { buyTool(T); }, 'data-store', T.id)); });   // v2.0
    list.appendChild(menuRow('Sell 1 board', MILL.sellPrice + ' KC a board', '', 'Sell 1', save.lumber < 1, function () { sellLumber(1); }, 'data-mill', 'sell1'));
    list.appendChild(menuRow('Sell 5 boards', (MILL.sellPrice * 5) + ' KC', '', 'Sell 5', save.lumber < 5, function () { sellLumber(5); }, 'data-mill', 'sell5'));
    list.appendChild(menuRow((B.name || 'Albizia surfboard') + ' · ' + B.lumber + ' lumber', B.desc, B.text, save.surf.board ? 'Yours' : 'Shape it', save.surf.board || save.lumber < B.lumber, function () {
      save.lumber -= B.lumber; save.surf.board = true; persist(); refreshHUD(); toast((B.name || 'Surfboard') + ' shaped! ' + (B.text || '')); renderMenu(); focusMenu('[data-mill="sell1"]');
    }, 'data-mill', 'board'));
    if (!save.hula.built) list.appendChild(menuRow("Mariell and Mahi's hula studio", 'Needs ' + HULA.lumber + ' lumber. Take it to the beach lot on the Puna coast.', '', null));
    if (!save.kauhale.done) list.appendChild(menuRow('Hilo kauhale homes', KH.lumber + ' lumber a home, ' + KH.homes + ' homes. Take it to Aunty Clarke\'s lot on the inland edge of Hilo.', '', null));
  }
}
function sellLumber(n) { if (save.lumber < n) return; save.lumber -= n; save.coins += n * MILL.sellPrice; persist(); refreshHUD(); toast('Sold ' + n + ' lumber: +' + n * MILL.sellPrice + ' KC'); renderMenu(); focusMenu('[data-mill="sell' + n + '"]'); }
function callMason(t) {
  var n = npcs.mason; if (!n || !masonReady()) return;
  fellTarget = t;
  PLACES.fellSite = { name: 'fellSite', area: t.area || 'puna', x: t.x, z: t.z, face: Math.atan2(px - t.x, pz - t.z) };   // the camera frames the tree from Iziah's side
  var home = { x: n.x, z: n.z }, q = findGround(t.x + (px - t.x) * 0.25 + 3, t.z + (pz - t.z) * 0.25 + 3, function (x, z) { return walkable(x, z); });
  n.x = q[0]; n.z = q[1]; n.g.position.set(n.x, groundY(n.x, n.z), n.z); n.face = Math.atan2(t.x - n.x, t.z - n.z);
  playCutscene('masonFell', function () { n.x = home.x; n.z = home.z; n.g.position.set(n.x, groundY(n.x, n.z), n.z); n.face = n.home; refreshHUD(); }, 'mason');
}
function fellTree() { var t = fellTarget; if (!t || t.felled || t.fall >= 0) return; t.g.rotation.order = 'YXZ'; t.g.rotation.y = Math.atan2(t.x - px, t.z - pz); t.fall = 0; }
function millTree() {
  var t = fellTarget; if (!t || t.felled) return;
  t.felled = true; t.fall = 1; t.g.visible = false; t.col.hw = t.col.hd = 0; stumpAt(t);
  save.mason.felled.push(t.i); save.lumber += MILL.lumberPerTree;
  var same = bigAlbizia.filter(function (q) { return q.area === t.area; }), all = same.every(function (q) { return q.felled; }), bonus = t.area === 'hilo' ? 15 : 25;
  if (all) { save.coins += bonus; save.trust = clamp(save.trust + (t.area === 'hilo' ? 5 : 10), 0, 100); }
  persist(); refreshHUD(); toast('+' + MILL.lumberPerTree + ' lumber' + (all ? '. Every big albizia ' + (t.area === 'hilo' ? 'around Hilo' : 'in Puna') + ' is down: +' + bonus + ' KC' : ''));
}
function talkMason() {
  if (!save.mason.met) return talkScene('mason', 'masonMeet', function () { save.mason.met = true; persist(); refreshHUD(); });
  if (!masonReady()) {   // v1.7: no trees until the whole community backs you; the mill menu still opens after his line
    var L = (STORY && STORY.lines.mason) || {}; faceOff('mason');
    return playShots([{ cam: { at: 'npc', from: [1.4, 2.6, 6.4], to: [1.2, 2.4, 5.6], look: [0, 2.1, 0], dur: 1.6 }, who: npcs.mason.def.name, text: (L.notReady || '').replace('{t}', Math.round(save.trust)).replace('{need}', trustNeed()) }], function () { openMenu('mill'); }, 'mason', 'line');
  }
  var swl = stewLine('mason');   // v2.0: Mason notices the forest too, then the mill opens
  if (swl) { save.stewHeard.mason = save.stewTier | 0; persist(); faceOff('mason'); return playShots([{ cam: { at: 'npc', from: [1.4, 2.6, 6.4], to: [1.2, 2.4, 5.6], look: [0, 2.1, 0], dur: 1.6 }, who: npcs.mason.def.name, text: swl }], function () { openMenu('mill'); }, 'mason', 'line'); }
  openMenu('mill');
}
function talkHula(id) {
  var L = (STORY && STORY.lines[id]) || {};
  if (!save.hula.met) return talkScene(id, 'hulaMeet', function () { save.hula.met = true; persist(); refreshHUD(); });
  if (save.hula.built && save.hula.opened && !save.lei.got) return talkScene(id, 'hulaCeremony', function () { save.lei.got = true; applyLei(); persist(); refreshHUD(); });
  if (save.hula.built) return say(id, L.built);
  say(id, L.after + ' You have ' + save.lumber + ' of ' + HULA.lumber + '.');
}
function buildHula() { save.hula.built = true; persist(); placeHulaNpcs(); }
function openHula() {
  if (save.hula.opened) return;
  save.hula.opened = true; save.trust = clamp(save.trust + HULA.trust, 0, 100); save.coins += HULA.coins; persist(); refreshHUD();
  toast('Hula studio open! Community trust +' + HULA.trust + ', +' + HULA.coins + ' KC');
}

applyOutfit();

/* ============================== LEI AND HOʻOKUPU ============================== */
// After the hula studio opens, Mariell and Mahi give Iziah a lei poʻo of lāʻī (ti leaves) and a kukui nut lei.
// The lāʻī lei, with their hula, is the hoʻokupu at Kīlauea; Iziah keeps the kukui lei. See the field note (story.js).
var leiPoo = null, leiKukui = null, offeringG = null;
function applyLei() {
  if (iziah) {
    var o = wearing(), big = !o || o.head === 'ipu' || o.head === 'mahiole', neck = iziah.bones.neck_01 || iziah.bones.spine_03 || iziah.bones.head;
    if (leiPoo) { iziah.bones.head.remove(leiPoo); leiPoo = null; }
    if (leiKukui) { neck.remove(leiKukui); leiKukui = null; }
    if (save.lei.got && !save.lei.offered) {   // lei poʻo: a crown of lāʻī
      leiPoo = new THREE.Group(); var leafM = mat(0x3f8a3a), R = big ? 12.5 : 10;
      for (var i = 0; i < 14; i++) { var a = i / 14 * Math.PI * 2, lf = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), leafM); lf.scale.set(1.6, 0.7, 3.4); lf.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); lf.rotation.y = -a; leiPoo.add(lf); }
      leiPoo.position.set(0, big ? 19 : 15.5, 0.5); iziah.bones.head.add(leiPoo);
    }
    if (save.lei.got) {   // kukui nut lei, worn around the neck
      leiKukui = new THREE.Group(); var nutM = mat(0x2a1c12);
      for (var j = 0; j < 18; j++) { var b = j / 18 * Math.PI * 2, nut = new THREE.Mesh(new THREE.SphereGeometry(1.6, 6, 5), nutM); nut.position.set(Math.cos(b) * 10, -Math.max(0, Math.sin(b)) * 6, Math.sin(b) * 9); leiKukui.add(nut); }
      leiKukui.position.set(0, -2, 1); neck.add(leiKukui);
    }
  }
  if (save.lei.offered && !offeringG) {   // the lāʻī lei laid at the rail
    var ov = PLACES.volOverlook, q = at(ov, 0, 3.2); offeringG = new THREE.Group(); offeringG.position.set(q.x, groundY(q.x, q.z) + 0.08, q.z);
    for (var k = 0; k < 10; k++) { var c = k / 10 * Math.PI * 2, l2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), mat(0x3f8a3a)); l2.scale.set(1.2, 0.4, 2.2); l2.position.set(Math.cos(c) * 0.4, 0, Math.sin(c) * 0.4); l2.rotation.y = -c; offeringG.add(l2); }
    scene.add(offeringG);
  }
}
applyLei();
function hookupu() {
  var ov = PLACES.volOverlook;
  ['mariell', 'mahi'].forEach(function (id, i) {   // Mariell and Mahi come up for the hoʻokupu
    var n = npcs[id]; if (!n) return; var q = at(ov, i ? 3 : -3, 1.5);
    n.x = q.x; n.z = q.z; n.g.position.set(q.x, groundY(q.x, q.z), q.z); n.home = n.face = ov.face; n.area = 'volcano'; n.dance = true;
  });
  var me = at(ov, 0, 1); px = me.x; pz = me.z; heading = ov.face; placePlayer();
  playCutscene('hookupu', function () {
    ['mariell', 'mahi'].forEach(function (id) { if (npcs[id]) npcs[id].area = 'puna'; }); placeHulaNpcs();
    save.trust = clamp(save.trust + 10, 0, 100); persist(); refreshHUD(); toast('Hoʻokupu offered with Mariell and Mahi. Community trust +10');
    if (save.story.step === 9) playCutscene('volcanoOverlook', function () { if (!save.notes.hookupu) pendingNote = 'hookupu'; });
    else if (!save.notes.hookupu) pendingNote = 'hookupu';
  });
}

/* ============================== ROOSTER: Iziah's companion ============================== */
// Follows Iziah, gives hints (H or the Hint button) and pecks low beetles in Palm Guard. His lines live in story.js (rooster).
var RT = (STORY && STORY.rooster) || { objectives: {}, areas: {}, tips: [] };
var rooster = (function () {
  var g = new THREE.Group(), bodyM = mat(0x8a2b1a), goldM = mat(0xd4af37), redM = mat(0xd2232a);
  var torso = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), bodyM); torso.scale.set(0.85, 0.8, 1.15); torso.position.y = 0.62; g.add(torso);
  var hackle = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), goldM); hackle.scale.set(1, 1.2, 1); hackle.position.set(0, 0.86, 0.22); g.add(hackle);
  var head = new THREE.Group(); head.position.set(0, 1.08, 0.3); g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), bodyM));
  [[-0.05, 0.14], [0.03, 0.17], [0.1, 0.13]].forEach(function (q) { var c = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), redM); c.position.set(0, q[1], q[0]); head.add(c); });   // comb
  var wattle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), redM); wattle.scale.set(1, 1.6, 1); wattle.position.set(0, -0.12, 0.1); head.add(wattle);
  var beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 6), mat(0xf2c14e)); beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.01, 0.17); head.add(beak);
  [-1, 1].forEach(function (sd) { var eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 4), mat(0x111111)); eye.position.set(sd * 0.1, 0.03, 0.08); head.add(eye); });
  [[0x2f6b3a, -0.35], [0xd4af37, 0], [0xb3262b, 0.35]].forEach(function (q) { var f = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), mat(q[0])); f.scale.set(0.06, 0.38, 0.14); f.position.set(q[1] * 0.25, 1.0, -0.38); f.rotation.set(-0.5, 0, q[1]); g.add(f); });   // tail
  var wings = [-1, 1].map(function (sd) { var w = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), goldM); w.scale.set(0.06, 0.2, 0.3); w.position.set(sd * 0.3, 0.66, -0.02); g.add(w); return w; });
  var legM = mat(0xe08a2a); [-0.1, 0.1].forEach(function (x) { var l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 5), legM); l.position.set(x, 0.18, 0); g.add(l); });
  g.scale.set(1.25, 1.25, 1.25); scene.add(g);
  return { g: g, head: head, wings: wings, x: px - 2, z: pz - 2, y: 0, face: 0, mode: 'follow', cd: 2, tgt: null, t: 0, peck: 0, hop: 0, pecks: 0 };
})();
// Reward for the final at the Dramalani Chicken Run: two more tail feathers, blue and violet, for a rainbow tail
function applyRainbowTail() {
  if (!save.coop.cleared.final || rooster.rainbow) return;
  rooster.rainbow = [[0x1f6fd1, -0.6], [0x7a3fb3, 0.6]].map(function (q) { var f = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), mat(q[0])); f.scale.set(0.06, 0.36, 0.13); f.position.set(q[1] * 0.28, 0.97, -0.36); f.rotation.set(-0.45, 0, q[1]); rooster.g.add(f); return f; });
}
applyRainbowTail();
function roosterPeck(b) {
  b.hp--; b.flash = 0.15; rooster.peck = 0.35; rooster.pecks++;
  if (b.st === 'windup' || b.st === 'dive') crb.dive = Math.max(0, crb.dive - 1);
  leavePalm(b);
  if (b.hp <= 0) { b.st = 'dead'; b.vy = 2; b.t = 0; return; }
  if (!b.alpha) { b.st = 'stun'; b.t = 0; }
}
function roosterUpdate(dt) {
  var R = rooster;
  if (zip.on) return;   // on the zipline, zipUpdate flies him alongside
  if (areaAt(R.x) !== areaAt(px) || dist(R.x, R.z, px, pz) > 40) { R.x = px - Math.sin(heading) * 2; R.z = pz - Math.cos(heading) * 2; R.y = 0; R.mode = 'follow'; R.tgt = null; }
  R.cd = Math.max(0, R.cd - dt); R.peck = Math.max(0, R.peck - dt);
  if (crb.on && R.mode === 'follow' && R.cd <= 0) {   // battle help: fly up and peck a beetle he can reach
    var best = null, bd = 14;
    crb.beetles.forEach(function (b) { if (!crbLive(b) || b.delay > 0) return; var d = dist(R.x, R.z, b.x, b.z), alt = b.y - Math.max(0, groundY(b.x, b.z)); if (alt <= 4.6 && d < bd) { bd = d; best = b; } });
    if (best) { R.mode = 'attack'; R.tgt = best; R.t = 0; } else R.cd = 0.6;
  }
  if (R.mode === 'attack') {
    var b = R.tgt; R.t += dt;
    if (!crb.on || !b || !crbLive(b) || R.t > 4) { R.mode = 'return'; R.cd = 1; return; }
    var gy = Math.max(0, groundY(R.x, R.z)), cy = gy + R.y, dx = b.x - R.x, dy = b.y - 0.4 - cy, dz = b.z - R.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), st = Math.min(15 * dt, d);
    if (d < 0.9) { roosterPeck(b); R.mode = 'return'; R.cd = (crb.L && crb.L.rooster) || 3.5; return; }
    R.x += dx / d * st; R.z += dz / d * st; R.y = Math.max(0, cy + dy / d * st - Math.max(0, groundY(R.x, R.z))); R.face = Math.atan2(dx, dz);
    return;
  }
  // follow a couple of metres behind Iziah's left shoulder
  var tx = px - Math.sin(heading) * 1.8 - Math.cos(heading) * 1.4, tz = pz - Math.cos(heading) * 1.8 + Math.sin(heading) * 1.4;
  var dx2 = tx - R.x, dz2 = tz - R.z, d2 = Math.hypot(dx2, dz2), sp = Math.min(d2 * 3, 18) * dt;
  if (d2 > 0.3) { R.x += dx2 / d2 * Math.min(sp, d2); R.z += dz2 / d2 * Math.min(sp, d2); R.face = angLerp(R.face, Math.atan2(dx2, dz2), Math.min(1, dt * 10)); R.hop += dt * 14; }
  else R.face = angLerp(R.face, heading, Math.min(1, dt * 3));
  R.y = Math.max(0, R.y - 6 * dt);
  if (R.mode === 'return' && R.y <= 0) R.mode = 'follow';
}
function roosterDraw(tt) {
  var R = rooster, gy = Math.max(groundY(R.x, R.z), 0), hop = R.mode === 'follow' && R.y <= 0 ? Math.abs(Math.sin(R.hop)) * 0.18 : 0;
  if (R.crow > 0) R.crow = Math.max(0, R.crow - 1 / 60);   // v1.7: crowing at sunrise
  R.g.position.set(R.x, gy + R.y + hop, R.z); R.g.rotation.y = R.face;
  var flying = R.mode !== 'follow' || R.y > 0.05, crow = R.crow > 0, flap = flying || crow ? Math.sin(tt * 30) * 0.9 : Math.sin(tt * 2) * 0.05;
  R.wings[0].rotation.z = 0.2 + flap; R.wings[1].rotation.z = -0.2 - flap;
  R.head.rotation.x = crow ? -0.7 : R.peck > 0 ? 0.8 : (Math.sin(tt * 1.3) > 0.97 ? 0.5 : 0);
}
// Hints: H or the Hint button asks; Rooster also speaks up on his own (new area, manō, a fight, or when you seem stuck)
var rsayT = 0, lastHintAt = -1e9, lastAskAt = -1e9, tipIdx = 0, idleT = 0, idleCoins = -1, said = {};
function roosterSay(text, asked, raw, quip) {
  if (text && typeof text === 'object') { text = rv(text); raw = true; }   // v2.4: a line with island and plain versions
  if (!text) return;
  if (!asked && !save.rooster.auto) return;
  if (rq && rq.offer && offerOpen()) { if (quip) return; rq.near[rq.offer.id] = false; rq.offer = null; }   // v2.4: a quip never covers a story offer; anything else does, and the offer comes back after
  if (!raw && asked) text = rOpener(text);   // openers only on hints you ask for
  $('rsay-go').hidden = true;
  $('rsay-t').textContent = text; $('rsay').hidden = false; rsayT = Math.max(8, text.length / 10); lastHintAt = performance.now(); idleT = 0; logMsg('rooster', 'Rooster', text);   // v2.7: longer, and kept in Messages
}
function fmt(t) { return String(t || '').replace('{left}', saplingsLeft()); }
function roosterHint() {
  var o = objective(), A = areaAt(px), now = performance.now(), again = now - lastAskAt < 12000; lastAskAt = now;
  if (crb.on) {
    if (crb.beetles.some(function (b) { return b.st === 'windup'; })) return RT.dive;
    if (RT.mana && save.mana >= MANA.pulse && crb.beetles.filter(function (b) { return crbLive(b) && dist(px, pz, b.x, b.z) < MANA.radius; }).length >= 2) return RT.mana;   // v1.6
    var sw = swatTarget(); return sw && sw.high ? RT.high : RT.fight;
  }
  if (save.wp) return wpHint();   // a waypoint you set comes first
  if (A.id === 'hilo' && sharksPresent() && dist(px, pz, PLACES.honolii.x, PLACES.honolii.z) < 70) return fmt(RT.sharks);
  if (!save.mason.met && bigAlbizia.some(function (t) { return !t.felled && t.area === A.id && dist(px, pz, t.x, t.z) < 14; })) return RT.bigTree;
  if (save.mason.met && !masonReady() && RT.masonTrust && (bigAlbizia.some(function (t) { return !t.felled && t.area === A.id && dist(px, pz, t.x, t.z) < 14; }) || (save.hula.met && !save.hula.built))) return RT.masonTrust.replace('{t}', Math.round(save.trust)).replace('{need}', trustNeed());
  if (save.hula.met && !save.hula.built && save.lumber >= HULA.lumber) return RT.lumberReady;
  if (!again && o && RT.objectives[o.id]) return RT.objectives[o.id];
  return RT.tips && RT.tips.length ? RT.tips[tipIdx++ % RT.tips.length] : 'Bok!';
}
function roosterWatch(dt) {   // auto hints, checked a few times a second
  var A = areaAt(px);
  if (!save.rooster.areas[A.id] && rArea(A.id)) { save.rooster.areas[A.id] = true; persist(); roosterSay(rArea(A.id)); return; }
  if (A.id === 'hilo' && sharksPresent() && !said.sharks && dist(px, pz, PLACES.honolii.x, PLACES.honolii.z) < 60) { said.sharks = true; roosterSay(fmt(RT.sharks)); return; }
  if (crb.on && !said.dive && crb.beetles.some(function (b) { return b.st === 'windup'; })) { said.dive = true; roosterSay(RT.dive); return; }
  if (A.id === 'volcano' && !save.lei.got && !said.empty && RT.emptyHanded) { said.empty = true; roosterSay(RT.emptyHanded); return; }
  if (A.id === 'volcano' && eruptOn() && !said.erupt && RT.erupt) { said.erupt = true; roosterSay(RT.erupt); return; }   // v1.7
  if (A.id === 'puna' && !said.youngTree && RT.youngTree && !hasChopTools() && youngTrees.some(function (o) { return o.alive && dist(px, pz, o.x, o.z) < 9; })) { said.youngTree = true; roosterSay(RT.youngTree); return; }   // v2.0
  roosterContext(dt);   // v2.4: quips and talk-story offers
  if (save.coins !== idleCoins) { idleCoins = save.coins; idleT = 0; rq.idleSaid = false; } else idleT += dt;
  if (idleT > 45 && !rq.idleSaid) rq.idleSaid = roosterQuip('idle');
  if (idleT > 75 && performance.now() - lastHintAt > 60000) roosterSay(roosterHint());
}

/* ============================== v2.4 ROOSTER'S VOICE: island style, quips and talk story ============================== */
// Rooster talks "island style" (Hawaiʻi Pidgin with a little Caribbean Rasta spice) or plain English (Bag › Rooster talks).
// He says a few things on his own at the right moments (sunrise, KaRas, a sapling pulled, mowing, Kins Lei and so on), never
// more than one every 45 seconds and never in scenes or menus, and only when Rooster tips are on. At certain places he offers
// a "Talk story" about Hawaiʻi's history; it plays as cards (with the same style switch) and stays in the Bag to hear again.
var RTK = (STORY && STORY.roosterTalk) || { quips: {}, stories: [], areas: {}, openers: [] };
var rq = { last: -1e9, keyT: {}, opener: 0, offer: null, wear: null, dawnDay: -1, nightDay: -1, near: {}, toldAt: 0 };
function rStyle() { return save.rooster.style === 'plain' ? 'plain' : 'island'; }
function rv(line) { if (!line) return ''; if (typeof line === 'string') return line; return rStyle() === 'plain' ? (line.p || line.i) : (line.i || line.p); }
function rArea(id) { var a = RTK.areas && RTK.areas[id]; return a ? { i: a.i, p: a.p || RT.areas[id] } : RT.areas[id]; }
function rOpener(text) {   // island style: now and then a greeting in front of a plain hint
  if (!RTK || !rq || rStyle() !== 'island' || !RTK.openers || !RTK.openers.length || /^(Eh|Ho|Shoots|Wah|Irie|Bredren|Bok|Cock)/.test(text)) return text;
  rq.opener++; return rq.opener % 2 ? RTK.openers[(rq.opener >> 1) % RTK.openers.length] + text : text;
}
function roosterQuip(key, vars, force) {   // one of his lines for this moment, if he hasn't spoken lately
  var L = RTK.quips && RTK.quips[key], now = performance.now(); if (!L || !L.length || !save.rooster.auto || cs || blocked() || offerOpen()) return false;
  if (!force && (now - rq.last < 45000 || now - lastHintAt < 20000 || now - (rq.keyT[key] || -1e9) < 240000)) return false;
  var n = (save.rooster.q[key] | 0), line = L[n % L.length], t = rv(line);
  if (vars) Object.keys(vars).forEach(function (k) { t = t.split('{' + k + '}').join(vars[k]); });
  save.rooster.q[key] = n + 1; rq.last = now; rq.keyT[key] = now; roosterSay(t, false, true, true); rooster.crow = Math.max(rooster.crow || 0, 0.5); return true;
}
function roosterEvent(key) { if (Math.random() < 0.6) roosterQuip(key); }   // from the game: albizia, coquí, mowing, a beetle
// Talk story: offers, the card viewer, the journal list
function storyById(id) { return (RTK.stories || []).filter(function (s) { return s.id === id; })[0]; }
function storyReady(S, ev) { return !save.rooster.told[S.id] && (!!ev || !S.after || (save.rooster.told[S.after] && performance.now() - rq.toldAt > 60000)); }
function storyHere(S, ev) {
  return (S.at || []).some(function (a) {
    if (ev) return a.event === ev;
    if (a.place) { var p = PLACES[a.place]; return p && p.area === areaAt(px).id && dist(px, pz, p.x, p.z) < (a.r || 16); }
    if (a.marker) { var m = markers.filter(function (q) { return q.id === a.marker; })[0]; return m && m.area === areaAt(px).id && dist(px, pz, m.x, m.z) < (a.r || 20); }
    return false;
  });
}
function offerStory(S) {
  rq.offer = null; rq.near[S.id] = true;
  var key = inputMode === 'pad' ? ' (RB)' : inputMode === 'kbd' ? ' (H)' : '';
  roosterSay(rv(RTK.offer) + ' · ' + S.title + (S.title.indexOf(S.years) < 0 ? ' (' + S.years + ')' : ''), true, true); rsayT = 15;
  rq.offer = { id: S.id, until: performance.now() + 15000 }; rq.last = performance.now();
  var b = $('rsay-go'); b.hidden = false; b.textContent = 'Talk story' + key; rooster.crow = 0.6;
}
function offerOpen() { return !!(rq.offer && performance.now() < rq.offer.until && !$('rsay').hidden); }
function askRooster() { if (offerOpen()) { openRoosterStory(rq.offer.id); return; } roosterSay(roosterHint(), true); }   // H, the Hint button, gamepad RB
function storyCards(S) {
  var cards = [{ kind: 'title', layer: 'Talk story with Rooster · ' + S.years, title: S.title, meta: rStyle() === 'plain' ? 'Plain English' : 'Island style', say: S.title + '.' }];
  S.cards.forEach(function (c) { cards.push({ kind: 'rpara', line: c }); });
  cards.push({ kind: 'end', first: !save.rooster.told[S.id], sources: S.sources || [], kc: 3, rooster: true, say: '' });
  return cards;
}
function openRoosterStory(id) {
  var S = storyById(id); if (!S) return; rq.offer = null; $('rsay-go').hidden = true; $('rsay').hidden = true; rsayT = 0;
  var cards = storyCards(S);
  if (!save.rooster.told[S.id]) { save.rooster.told[S.id] = 1; rq.toldAt = performance.now(); save.coins += 3; persist(); refreshHUD(); }
  lore.rooster = true; openLoreCards(cards, function () { lore.rooster = false; $('lo-style').hidden = true; if (openSet.bag) renderBag(); });
}
function renderRoosterStories() {
  var el = $('bag-rstories'); if (!el) return; el.innerHTML = '';
  var all = RTK.stories || [], told = all.filter(function (s) { return save.rooster.told[s.id]; });
  var h = document.createElement('p'); h.className = 'meta'; var hb = document.createElement('b'); hb.textContent = 'Talk story with Rooster'; h.appendChild(hb);
  h.appendChild(document.createTextNode(' · ' + told.length + ' of ' + all.length + ' stories')); el.appendChild(h);
  var g = document.createElement('div'); g.className = 'lo-journal';
  all.forEach(function (S) {
    if (save.rooster.told[S.id]) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn alt'; b.textContent = S.years + ': ' + S.title; b.addEventListener('click', function () { closeOverlay('bag'); openRoosterStory(S.id); }); g.appendChild(b); }
    else { var p = document.createElement('p'); p.className = 'meta'; p.textContent = S.years + ': Rooster tells this one ' + S.where + '.'; g.appendChild(p); }
  });
  el.appendChild(g);
  var st = $('bag-rstyle'); st.textContent = 'Rooster talks: ' + (rStyle() === 'plain' ? 'Plain English' : 'Island style'); st.setAttribute('aria-pressed', rStyle() === 'island' ? 'true' : 'false');
}
function toggleRStyle() { save.rooster.style = rStyle() === 'plain' ? 'island' : 'plain'; persist(); }
$('bag-rstyle').addEventListener('click', function () { toggleRStyle(); renderRoosterStories(); roosterSay(rStyle() === 'plain' ? 'Okay, plain English from now on.' : 'Shoots! Island style, brah.', true, true); });
$('lo-style').addEventListener('click', function () { toggleRStyle(); renderLoreCard(); });
$('rsay-go').addEventListener('click', function () { if (rq.offer) openRoosterStory(rq.offer.id); });
// What Rooster notices (checked a few times a second from roosterWatch)
function roosterContext(dt) {
  if (cs || blocked()) return;
  var A = areaAt(px).id, now = performance.now(), day = Math.floor(performance.now() / 600000);
  // a story at this place, once you've stepped away and come back if you passed it up
  var S = !crb.on && (RTK.stories || []).filter(function (s) { return storyReady(s) && storyHere(s); })[0];
  (RTK.stories || []).forEach(function (s) { if (rq.near[s.id] && !storyHere(s)) rq.near[s.id] = false; });
  if (S && !rq.near[S.id] && !offerOpen() && now - lastHintAt > 4000) { offerStory(S); return; }
  if (crb.on) return;
  // the time of day
  if (save.tod >= 7 && save.tod < 9 && rq.dawnDay !== day) { if (roosterQuip('dawn')) rq.dawnDay = day; return; }   // (sunrise itself has its own line)
  if (save.tod >= 21 && save.tod < 23 && rq.nightDay !== day) { if (roosterQuip('night')) rq.nightDay = day; return; }
  // what you're wearing
  var w = save.wardrobe.wearing; if (w !== rq.wear) { var was = rq.wear; rq.wear = w; if (was !== null) { if (w === 'kanaka-royal') roosterQuip('mahiole', null, true); else if (w === 'rooster-tee') roosterQuip('tee', null, true); } return; }
  // Kanaka Coin milestones
  var M = [100, 250, 500, 1000, 2000], m = M.filter(function (v) { return save.coins >= v; }).pop() || 0;
  if (m > (save.rooster.kcm | 0)) { if (roosterQuip('coins', { kc: m })) save.rooster.kcm = m; return; }
  // places
  function near(id, r) { var p = PLACES[id]; return p && p.area === A && dist(px, pz, p.x, p.z) < r; }
  if (near('karas', 14)) { roosterQuip('karas'); return; }
  if (near('savyStudio', 14)) { roosterQuip('savy'); return; }
  if (near('kinsLei', 26) && !isNight()) { roosterQuip('kinsLei'); return; }
  if (near('honolii', 40)) { roosterQuip('surf'); return; }
  if (near('kalDigester', 10)) { roosterQuip('digester'); return; }
  if (A === 'kalae' && pz > 170) { roosterQuip('turbines'); return; }
  if (near('honFarm', 30)) { roosterQuip('mongoose'); return; }
  if (save.mana >= 5 && hulaGroups.some(function (g) { return g.area === A && dist(px, pz, g.x, g.z) < 18; })) { roosterQuip('hula'); return; }
}
function roosterPalace() { var S = storyById('queen'); if (S && storyReady(S, 'palace')) setTimeout(function () { if (!cs && !blocked()) offerStory(S); }, 900); }

/* ============================== HONOLIʻI SURF BRIDGE ============================== */
// Dramalani Chicken Run (chicken-run.js): opened at Mamacita's gate in Honokaʻa
function openCoop() {
  if (!window.ChickenRun || !STORY || !STORY.chickenRun) { toast('Dramalani Chicken Run did not load'); return; }
  window.ChickenRun.open({ cfg: STORY.chickenRun, progress: save.coop, perks: { speed: perk('speed') || 1, gather: perk('gather') || 1 }, shirt: (wearing() || {}).shirt,
                           rainbowTail: !!save.coop.cleared.final, onResult: coopResult, onChange: persist,
                           onClose: function () { persist(); refreshHUD(); if (!save.notes.mongoose) pendingNote = 'mongoose'; } });
}
function coopResult(id, r) {
  var C = STORY.chickenRun, D = C.days.filter(function (q) { return q.id === id; })[0] || {}, lines = [];
  if (r.won && !save.coop.paid[id]) {
    save.coop.paid[id] = true; save.coins += D.reward || 0; save.trust = clamp(save.trust + (id === 'final' ? 10 : 3), 0, 100);
    lines.push('First clear: +' + (D.reward || 0) + ' KC' + (id === 'final' ? '.' : ', community trust +3.'));
    if (id === 'final') { applyRainbowTail(); if (C.finalWin) lines.push(C.finalWin); }
  }
  persist(); refreshHUD(); return lines;
}
function openSurf() {
  if (!window.HonoliiSurf || !STORY || !STORY.surf) { toast('Honoliʻi Surf did not load'); return; }
  if (document.exitPointerLock) document.exitPointerLock();
  keys = {}; touch.act = false;
  window.HonoliiSurf.open({ cfg: STORY.surf, progress: save.surf, extraBoards: extraBoards(), rooster: true, shirt: (wearing() || {}).shirt,
                            onResult: surfResult, onClose: function () { persist(); refreshHUD(); storyTick(); } });
}
function surfResult(id, r) {
  var S = STORY.surf.sets.filter(function (q) { return q.id === id; })[0] || {}, lines = [];
  if (r.coins) { save.coins += r.coins; lines.push('+' + r.coins + ' KC from the coins you grabbed.'); }
  if (r.won && !save.surf.paid[id]) { save.surf.paid[id] = true; save.coins += S.reward || 0; save.trust = clamp(save.trust + 3, 0, 100); lines.push('First clear: +' + (S.reward || 0) + ' KC.'); }
  if (r.won && id === 'boss' && !save.story.volcano) { save.story.volcano = true; lines.push('Get a ride up Highway 11 from the Hilo pull-off to the volcano.'); }
  if (r.won && id === 'boss' && r.diff === 'hard' && !save.erupt.on) {   // v1.7: beat Sushi on Hard and Kīlauea erupts
    save.erupt.on = true; erupt.t = 0; erupt.k = 0.6; pendingScene = eruptionScene(); lines.push(ERUPT.surfLine || 'You beat Sushi on Hard! Up the mountain, Kīlauea begins to erupt.');
  }
  persist(); refreshHUD(); return lines;
}

