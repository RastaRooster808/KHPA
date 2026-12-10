/* ============================== v2.7 PAUSE & MESSAGES ============================== */
// Pause (P or the HUD button) stops the world, the clock, the music, the voices and the toasts; Messages (L) lists everything said
// lately, newest first, and any story scene in it can be watched again (its actions never run twice). The game pauses itself when
// the page is hidden (switching apps on the iPad), so nothing happens while you are away.
function setPaused(on) {
  on = !!on; if (on === gamePaused) return; gamePaused = on;
  document.body.classList.toggle('paused', on);
  if (on) { keys = {}; touch.act = false; prog = 0; holdObj = null; jumpHeld = false; openOverlay('pause'); try { if (gAudio && gAudio.state === 'running') gAudio.suspend(); } catch (e) {} try { if (window.speechSynthesis) speechSynthesis.pause(); } catch (e) {} setTimeout(function () { var b = $('pause-go'); if (b) b.focus(); }, 30); }
  else { closeOverlay('pause'); try { if (gAudio && gAudio.state === 'suspended') gAudio.resume(); } catch (e) {} try { if (window.speechSynthesis) speechSynthesis.resume(); } catch (e) {} last = performance.now(); }
  var pb = $('btn-pause'); if (pb) { pb.setAttribute('aria-pressed', on ? 'true' : 'false'); pb.textContent = on ? 'Paused' : 'Pause'; }
}
function canPause() { return !openSet.title && !cs && !zip.on && !heli.on && !hd.on && !chop.on && !kulaOpen() && !surfOpen() && !coopOpen() && !coquiOpen() && !kinsOpen() && !v25Open(); }
function togglePause() { if (gamePaused) setPaused(false); else if (canPause()) setPaused(true); }
function renderLog() {
  var ol = $('ml-list'); ol.innerHTML = ''; $('ml-empty').hidden = msgLog.length > 0;
  var shown = {};
  for (var i = msgLog.length - 1; i >= 0; i--) {
    var m = msgLog[i], li = document.createElement('li'); li.className = m.kind;
    if (m.at) { var a = document.createElement('span'); a.className = 'ml-at'; a.textContent = m.at; li.appendChild(a); }
    if (m.who) { var w = document.createElement('span'); w.className = 'ml-who'; w.textContent = m.who + (m.kind === 'goal' ? ':' : ''); li.appendChild(w); }
    li.appendChild(document.createTextNode(m.text));
    if (m.scene && sceneMap[m.scene] && !shown[m.scene] && (i === 0 || msgLog[i - 1].scene !== m.scene)) {   // one Replay button, on the first line of each scene
      shown[m.scene] = 1; var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = 'Watch this scene again';
      b.setAttribute('data-scene', m.scene); b.addEventListener('click', function () { replayScene(this.getAttribute('data-scene')); }); li.appendChild(document.createElement('br')); li.appendChild(b);
    }
    ol.appendChild(li);
  }
}
function openLog() { if (openSet.title || cs) return; msgUnread = 0; msgBadge(); renderLog(); openOverlay('msglog'); setTimeout(function () { var c = $('ml-close'); if (c) c.focus(); }, 30); }
function closeLog() { closeOverlay('msglog'); }
function replayScene(key) {
  var S = sceneMap[key || sceneKeys[sceneKeys.length - 1]]; if (!S || cs) return false;
  if (openSet.msglog) closeLog(); if (gamePaused) setPaused(false);
  if (blocked()) return false;
  var shots = S.shots.filter(function (q) { return q.text || q.title || q.cam || q.fade; }).map(function (q) { var o = {}; for (var k in q) if (k !== 'do') o[k] = q[k]; return o; });   // action-only shots are left out
  playShots(shots, null, S.npcId && npcs[S.npcId] ? S.npcId : null, 'replay'); return true;
}
$('btn-pause').addEventListener('click', togglePause);
$('btn-log').addEventListener('click', openLog);
$('pause-go').addEventListener('click', function () { setPaused(false); });
$('pause-log').addEventListener('click', function () { closeOverlay('pause'); openLog(); });
$('pause-replay').addEventListener('click', function () { replayScene(); });
$('ml-close').addEventListener('click', function () { closeLog(); if (gamePaused) openOverlay('pause'); });
document.addEventListener('visibilitychange', function () { if (document.hidden && !gamePaused && canPause() && !blocked()) setPaused(true); });
function v27Keys(e) {   // returns true when the key was used here
  if (e.repeat) return false;
  if (openSet.msglog) { if (e.code === 'Escape' || e.code === 'KeyL') { e.preventDefault(); $('ml-close').click(); } return true; }
  if (gamePaused) { if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); setPaused(false); } else if (e.code === 'KeyL') { e.preventDefault(); $('pause-log').click(); } return true; }
  if (e.code === 'KeyP' && canPause() && !blocked()) { e.preventDefault(); setPaused(true); return true; }
  if (e.code === 'KeyL' && !cs && canPause() && !blocked()) { e.preventDefault(); openLog(); return true; }
  return false;
}

