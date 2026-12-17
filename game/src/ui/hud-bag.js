/* ============================== HUD ============================== */
var QUESTS = [
  { id: 'q1', pillar: 'Mālama ʻĀina', text: function () { return 'Pull 5 albizia saplings (' + Math.min(5, save.removed.length) + '/5) and plant 3 seedlings (' + Math.min(3, save.planted.length) + '/3)'; }, done: function () { return save.removed.length >= 5 && save.planted.length >= 3; } },
  { id: 'q2', pillar: 'ʻOhana', text: function () { return 'Play at the Kula Mele in the Emporium (60%+ in Pāʻani Mele or 4 rounds of Hoʻopili)'; }, done: function () { return save.meleDone; } },
  { id: 'q3', pillar: 'Kuleana', text: function () { return 'Uncover 3 story stones in Puna, Hilo or Honokaʻa (' + Math.min(3, save.read.length) + '/3)'; }, done: function () { return save.read.length >= 3; } }
];
// v2.7 message log: every note, Rooster line, story line and new objective is kept (newest 80) so it can be read again from
// the Messages button (L). Toasts stay up for a time that fits their length, and stop while the game is paused.
var msgLog = [], msgUnread = 0, sceneMap = {}, sceneKeys = [], sceneSeq = 0, gamePaused = false;
function logMsg(kind, who, text, scene) {
  if (!text) return; text = String(text); var last = msgLog[msgLog.length - 1];
  if (last && last.text === text && last.who === (who || '')) return;
  var ck = document.getElementById('clock'); msgLog.push({ kind: kind, who: who || '', text: text, scene: scene || null, at: ck ? ck.textContent : '' });
  if (msgLog.length > 80) msgLog.shift();
  msgUnread++; msgBadge();
}
function msgBadge() { var b = document.getElementById('log-n'); if (!b) return; b.hidden = !msgUnread; b.textContent = msgUnread > 9 ? '9+' : String(msgUnread); }
function toast(t, noLog) {
  if (!noLog) logMsg('note', '', t);
  var d = document.createElement('div'), box = $('toasts'), life = Math.min(10, Math.max(4.5, 2.6 + String(t).length * 0.06));
  d.className = 'toast'; d.textContent = t; d.style.animationDuration = life.toFixed(1) + 's'; box.appendChild(d);
  while (box.children.length > 4) box.removeChild(box.firstChild);
  d.addEventListener('animationend', function () { d.remove(); });
  var left = life + 1; (function chk() { setTimeout(function () { if (!d.parentNode) return; if (gamePaused || document.hidden) { chk(); return; } left -= 1; if (left <= 0) d.remove(); else chk(); }, 1000); })();   // backup if the animation never ends
}
function indicators() {
  var nat = 0; plots.forEach(function (p) { if (p.planted) nat += p.growth; }); nat = nat / plots.length * 100;
  var all = invasives.concat(youngTrees || []), inv = all.filter(function (o) { return o.alive; }).length / all.length * 100;   // v2.0: young albizia count too
  return { nat: nat, inv: inv, soil: clamp(0.5 * nat + 0.5 * (100 - inv), 0, 100), trust: clamp(save.trust, 0, 100) };
}
function objective() {
  if (!STORY) return null;
  var o = STORY.objectives[Math.min(save.story.step, STORY.objectives.length - 1)];
  if (save.erupt && (save.erupt.run === 'active' || save.erupt.run === 'missed')) {   // v1.9: the eruption run takes over, highlighted
    var A0 = areaAt(px).id, tg = A0 === 'volcano' ? 'volOverlook' : A0 === 'hilo' ? 'hiloBus11' : A0 === 'honokaa' ? 'honBus' : 'hiloRoad';
    return { id: 'eruptRun', ch: 'Eruption run', toast: 'Eruption run', urgent: true, target: tg,
             text: save.erupt.run === 'active' ? (A0 === 'volcano' ? 'Run to the overlook before the fountains stop · ' : 'Get a ride up Highway 11 to the overlook before the fountains stop · ') + runClock()
                                                : 'Missed it. The next episode starts in ' + Math.max(0, Math.ceil(eRun.wait)) + ' s: get close to the Highway 11 pull-off' };
  }
  var c4o = ch4Objective(o); if (c4o) return c4o;   // v2.3 Chapter 4
  if (o && o.id === 'ch3homes') {   // v1.7 Chapter 3
    if (save.kauhale.done) return { id: 'ch3talk', ch: o.ch, toast: o.toast, text: "Talk to Aunty Clarke about the families' plans for the land", target: 'noe' };
    return { id: 'ch3homes', ch: o.ch, toast: o.toast, text: !save.kauhale.met ? 'Meet Aunty Clarke at the kauhale lot on the inland edge of Hilo' : 'Build the kauhale homes in Hilo with Aunty Clarke (' + save.kauhale.built + '/' + KH.homes + ')', target: save.kauhale.met ? 'kauhale' : 'noe' };
  }
  if (o && o.id === 'ch3harvest') return Object.assign({}, o, { text: o.text.replace('{harv}', Math.min(save.village.harvests, VC.harvestsNeeded)) });
  if (o && o.id === 'ch3grow') return Object.assign({}, o, { text: o.text.replace('{proj}', Object.keys(save.village.built).length).replace('{projN}', VC.projects.length) });
  if (o && o.id === 'kaimu' && save.story.kupunaAsk) {   // v1.7: the palms and the pile come before the kupuna's story
    if (save.crb.bagged) return { id: 'kaimuBack', text: 'Tell the kupuna the green waste pile is gone', target: 'kupuna' };
    return crbWon() ? { id: 'kaimuPile', text: 'Bag the green waste pile at Kaimū so the beetles cannot breed', target: 'crbPile' }
                    : { id: 'kaimuPalm', text: 'Defend the Kaimū palms at Palm Guard (any level)', target: 'palmGuard' };
  }
  if (o && o.id === 'overlook' && !save.lei.got) {   // come to Kīlauea with a hoʻokupu: the studio, then the ceremony
    var need = (HULA && HULA.lumber) || 24;
    return save.hula.built ? { id: 'overlookCeremony', ch: o.ch, toast: o.toast, text: o.ceremony || o.text, target: 'mariell' }
                           : save.hula.met && save.lumber < need && !masonReady() ? { id: 'overlookTrust', ch: o.ch, toast: o.toast, text: 'Bring a hoʻokupu: Master Mason will mill lumber for the hula studio once you have full community support (trust ' + Math.round(save.trust) + '/' + trustNeed() + ')', target: 'emporium' }
                           : { id: 'overlookBuild', ch: o.ch, toast: o.toast, text: (o.build || o.text).replace('{lumber}', Math.min(save.lumber, need)), target: save.hula.met ? 'hulaLot' : 'mariell' };
  }
  return o;
}
function targetPos() {
  var o = objective(); var stp = $('story'); if (stp) stp.classList.toggle('urgent', !!(o && o.urgent));   // v1.9 if (!o || !o.target) return null;
  if (o.target === 'albizia') {   // the nearest sapling still standing
    var best = null, bd = 1e9; invasives.forEach(function (q) { if (q.alive && dist(px, pz, q.x, q.z) < bd) { bd = dist(px, pz, q.x, q.z); best = q; } });
    return best ? { x: best.x, z: best.z } : null;
  }
  var c4t = ch4Target(o.target); if (c4t) return c4t;   // v2.3
  if (npcs[o.target]) return { x: npcs[o.target].x, z: npcs[o.target].z };
  var p = PLACES[o.target]; return p ? { x: p.door ? p.door.x : p.x, z: p.door ? p.door.z : p.z } : null;
}
// v1.9: the contextual action button (touch). One big button: its word says what holding it will do right now.
var ACT_VERB = { invasive: 'Pull', plot: 'Plant', nursery: 'Collect', talk: 'Talk', swat: 'Swat', marker: 'Listen', lore: 'Brush', hog: 'Shoo', hogTrap: 'Trap', frog: 'Catch', hulaGroup: 'Dance',
  hulaClass: 'Watch', hulaBuild: 'Build', road: 'Ride', bus: 'Ride', bus19: 'Ride', bus11: 'Ride', busHilo: 'Ride', volBus: 'Ride', zip: 'Zip', zipBack: 'Return', heli: 'Fly',
  shop: 'Shop', store: 'Shop', studio: 'Shop', mill: 'Mill', reading: 'Enter', office: 'Enter', obs: 'Enter', overlook: 'Look', pile: 'Bag it', stones: 'Gather', palmGuard: 'Guard', coop: 'Play',
  coquiPatrol: 'Play', kula: 'Play', surf: 'Surf', bigAlbizia: 'Call', farmPlant: 'Plant', harvest: 'Harvest', ledger: 'Ledger', kauhaleBuild: 'Build', hookupu: 'Offer', honu: 'Watch', young: 'Chop', find: 'Look', busKalae: 'Ride', kalBus: 'Ride', kiPlant: 'Plant', digest: 'Empty', kalPoint: 'Look', niu30: 'Pick', mala30: 'Tend', aq30: 'Tend', khKi: 'Read', archArt: 'Look', gsb: 'Look', konaFun: 'Play', offDesk: 'Counter', offBooth: 'Photo', offPortal: 'Look', offExit: 'Exit', bioDig: 'Empty', bioMulch: 'Bag it', bioTank: 'Fill' };
var actShown = '';
function setActButton(t) {
  var b = $('t-act'); if (!b) return;
  var verb = t ? (ACT_VERB[t.type] || 'Act') : 'Act', key = verb + (t ? (t.locked ? ':L' : ':1') : ':0');
  if (key === actShown) return; actShown = key;
  b.textContent = verb; b.classList.toggle('idle', !t); b.classList.toggle('locked', !!(t && t.locked));
  b.setAttribute('aria-label', t ? (t.locked ? verb + ' (not available yet)' : verb + ': hold to ' + verb.toLowerCase()) : 'Act: nothing nearby');
}
function refreshHUD() {
  $('coins').textContent = save.coins + ' KC' + (save.silver ? ' · ' + save.silver + ' silver' : '');   // v2.5: silver coins $('clock').textContent = (isNight() ? '☾ ' : '☀ ') + clockText(save.tod) + (isNight() ? ' · night' : ''); $('carry').textContent = 'Seedlings carried: ' + carry + ' / ' + carryMax(); $('carry').hidden = !carry && areaAt(px) !== AREAS.puna;
  var ix = indicators();
  $('b-nat').style.width = ix.nat + '%'; $('b-inv').style.width = ix.inv + '%'; $('b-soil').style.width = ix.soil + '%'; $('b-trust').style.width = ix.trust + '%';
  $('qlist').innerHTML = QUESTS.map(function (q) { return '<li class="' + (q.done() ? 'done' : '') + '"><b>' + q.pillar + ':</b> ' + q.text() + (q.done() ? ' (done)' : '') + '</li>'; }).join('');
  var ml = $('mlist'); if (ml) {   // v1.9: the HUD shows the next three open missions; the Bag lists them all
    ml.innerHTML = ''; var all = missions(), open = all.filter(function (m) { return !m.done; });
    open.slice(0, 3).forEach(function (m) { var li = document.createElement('li'); li.textContent = m.text; ml.appendChild(li); });
    if (all.length > 3) { var mo = document.createElement('li'); mo.className = 'more'; mo.textContent = (open.length > 3 ? '+' + (open.length - 3) + ' more · ' : '') + 'all ' + all.length + ' in the Bag'; ml.appendChild(mo); }
  }
  var ix2 = indicators(), sm = $('stew-sum'); if (sm) sm.textContent = 'Native ' + Math.round(ix2.nat) + '% · trust ' + Math.round(save.trust) + ((save.stewTier | 0) ? ' · ' + SW.tiers[save.stewTier - 1].name : '');
  renderBuffs(); renderMana(); renderAi();   // v3.0
  if (!save.trustFull && save.trust >= trustNeed()) { save.trustFull = true; persist(); toast('Full community support! Community trust ' + trustNeed()); if (save.mason.met && RT.trustFull) roosterSay(RT.trustFull); }   // v1.7
  var o = objective();
  if (o) {
    $('story').hidden = false; $('st-ch').textContent = o.ch || STORY.chapter;
    $('st-obj').textContent = o.text.replace('{rr}', Math.min(2, save.rr.length)).replace('{alb}', invasives.length - saplingsLeft()).replace('{surf}', STORY.surf ? STORY.surf.sets.filter(function (q) { return save.surf.cleared[q.id]; }).length : 0);
    var t = targetPos(), dd = t && areaAt(t.x) === areaAt(px) ? Math.round(dist(px, pz, t.x, t.z)) : -1;
    $('st-dist').textContent = dd < 0 ? '' : dd < 10 ? "You're here" : dd + ' m · follow the gold beam';
  } else $('story').hidden = true;
}
// Side missions shown under the Kuleana tasks
function missions() {
  if (!STUDIO) return [];
  var pa = bigAlbizia.filter(function (t) { return t.area === 'puna'; }), felled = pa.filter(function (t) { return t.felled; }).length, out = [];
  out.push({ text: save.mason.met ? 'Master Mason: take down the big albizia in Puna (' + felled + '/' + pa.length + ') · lumber ' + save.lumber : 'Meet Master Mason at the mill on Highway 130', done: felled === pa.length && pa.length > 0 });
  if ((save.stewTier | 0) >= 2) out.push({ text: 'Native plant finds in Puna: ' + Object.keys(save.finds).length + '/' + findSpots.length, done: Object.keys(save.finds).length >= findSpots.length });   // v2.0
  var yl = youngTrees.filter(function (o) { return o.alive; }).length; if (youngTrees.length) out.push({ text: yl ? 'Young albizia (koʻi + ʻōʻō): ' + (youngTrees.length - yl) + '/' + youngTrees.length + ' cleared' : 'Young albizia: all ' + youngTrees.length + ' cleared', done: !yl });
  if (save.erupt && save.erupt.on) out.push({ text: save.erupt.run === 'done' ? 'Eruption run: made it to the overlook in time (done)' : 'Eruption run: reach the Kīlauea overlook before the fountains stop', done: save.erupt.run === 'done' });
  if (save.story.step >= 11) out.push({ text: (save.story.ch3Done ? 'Ke Kauhale village: complete' : 'Ke Kauhale village: projects ' + Object.keys(save.village.built).length + '/' + VC.projects.length) + ' · fund ' + kc2(save.village.fund) + ' · South Point harbor ' + kc2(save.village.kingdom), done: !!save.story.ch3Done });
  if (save.story.hilo || save.kauhale.met) {   // v1.7: Hilo kauhale
    var ha = bigAlbizia.filter(function (t) { return t.area === 'hilo'; }), hf = ha.filter(function (t) { return t.felled; }).length;
    out.push({ text: save.kauhale.done ? 'Hilo kauhale: ' + KH.homes + ' homes built for houseless neighbors (done)' : save.kauhale.met ? 'Hilo kauhale: build homes from albizia lumber (' + save.kauhale.built + '/' + KH.homes + ') · Hilo albizia down ' + hf + '/' + ha.length : 'Meet Aunty Clarke at the kauhale lot on the inland edge of Hilo', done: !!save.kauhale.done });
  }
  out.push({ text: save.hula.built ? "Mariell and Mahi's hula studio is open (done)" : save.hula.met ? "Build Mariell and Mahi's hula studio (lumber " + Math.min(save.lumber, HULA.lumber) + '/' + HULA.lumber + ')' : 'Meet Mariell and Mahi at the beach lot on the Puna coast', done: !!save.hula.built });
  if (save.hula.built) out.push({ text: save.lei.offered ? 'Hoʻokupu offered at Kīlauea (done)' : save.lei.got ? 'Offer the hoʻokupu at Kīlauea with Mariell and Mahi' : "Join the hula ceremony at Mariell and Mahi's studio", done: !!save.lei.offered });
  if (STORY.chickenRun) {
    var CD = STORY.chickenRun.days, nc = CD.filter(function (d) { return save.coop.cleared[d.id]; }).length, rb = ' · rainbow eggs ' + save.coop.rainbow;
    out.push({ text: save.coop.cleared.final ? 'Dramalani Chicken Run: Mamacita\'s run is safe (done)' + rb : save.coop.gift ? 'Dramalani Chicken Run, Honokaʻa: help Mamacita (' + nc + '/' + CD.length + ' days)' + rb : 'Meet Mamacita at the Dramalani Chicken Run in Honokaʻa', done: !!save.coop.cleared.final });
  }
  if (save.story.volcano) { var no = OBS.islands.filter(function (q) { return save.obs.islands[q.id]; }).length; out.push({ text: save.obs.allPaid ? 'Pae ʻĀina Observatory: every island explored (done)' : save.obs.visited ? 'Pae ʻĀina Observatory: explore every island on the map (' + no + '/' + OBS.islands.length + ')' : "Visit the Pae ʻĀina Observatory on Kīlauea's west rim", done: !!save.obs.allPaid }); }
  if (save.story.volcano) out.push({ text: save.heli.palaceSeen ? 'Ko Hawaiʻi Pae ʻĀina helicopter: Kīlauea on Hard and the ʻIolani Palace flight (done)' : save.heli.palace ? 'Ko Hawaiʻi Pae ʻĀina helicopter: take the bonus flight over ʻIolani Palace' : 'Ko Hawaiʻi Pae ʻĀina helicopter at Kīlauea: beat the flight on Hard to unlock the ʻIolani Palace flight' + (Object.keys(save.heli.cleared).length ? ' (cleared: ' + Object.keys(save.heli.cleared).map(function (k) { return HELI.difficulty[k] ? HELI.difficulty[k].name : k; }).join(', ') + ')' : ''), done: !!save.heli.palaceSeen });
  out.push({ text: save.zip.best >= 3 ? "Zippin' Up, Honokaʻa: 3-star waterfall selfie (done)" : save.zip.met ? "Zippin' Up, Honokaʻa: take a 3-star waterfall selfie" + (save.zip.rides ? ' (best ' + starText(save.zip.best) + ')' : '') : "Meet Connor at Zippin' Up, west of Māmane St in Honokaʻa", done: save.zip.best >= 3 });
  if (hulaGroups && hulaGroups.length) { var nd = hulaGroups.filter(function (o) { return save.dances[o.id]; }).length; out.push({ text: save.danceAll ? 'Hula around the island: danced with every group (done)' : 'Hula around the island: dance with every hula group (' + nd + '/' + hulaGroups.length + ')', done: !!save.danceAll }); }
  ch4Missions(out);   // v2.3
  v25Missions(out);   // v2.5
  v26Missions(out);   // v2.6
  v28Missions(out);   // v2.8
  v29Missions(out);   // v2.9
  v30Missions(out);   // v3.0
  var sOut = STUDIO.outfits.filter(function (o) { return !o.code; }), sOwn = sOut.filter(function (o) { return save.wardrobe.owned.indexOf(o.id) >= 0; }).length;   // v5.3: code-only outfits don't count
  out.push({ text: 'Savy Studio, Puna St: ' + Math.max(0, sOwn - 1) + ' of ' + Math.max(0, sOut.length - 1) + ' outfits', done: sOwn >= sOut.length });
  return out;
}
var pendingDone = false;
function checkQuests() {
  var all = true;
  QUESTS.forEach(function (q) {
    if (q.done() && !save.q[q.id]) { save.q[q.id] = true; save.coins += 25; toast(q.pillar + ' complete! +25 KC'); }
    if (!q.done()) all = false;
  });
  persist(); refreshHUD();
  if (all && !save.finished) { save.finished = true; persist(); pendingDone = true; }
  storyTick();
}
// Chapter 2 moves forward on its own when its conditions are met
function storyTick() {
  if (!STORY || cs) return;
  ch4StoryTick();   // v2.3
  var st = save.story.step;
  if (st === 6 && !sharksPresent()) setStep(7);
  else if (st === 7 && save.surf.cleared.boss) setStep(8);
  else if (st === 8 && areaAt(px) === AREAS.volcano) setStep(9);
}

/* ============================== OVERLAYS ============================== */
var openSet = { title: 1 };
function openOverlay(id) { openSet[id] = 1; if (document.exitPointerLock) document.exitPointerLock(); $(id).style.display = 'flex'; keys = {}; jumpHeld = false; }
function closeOverlay(id) { delete openSet[id]; $(id).style.display = 'none'; }
function kulaOpen() { return !!(window.KulaMele && window.KulaMele.isOpen()); }
function surfOpen() { return !!(window.HonoliiSurf && window.HonoliiSurf.isOpen()); }
function coopOpen() { return !!(window.ChickenRun && window.ChickenRun.isOpen()); }
function coquiOpen() { return !!(window.CoquiPatrol && window.CoquiPatrol.isOpen()); }
function blocked() { return Object.keys(openSet).length > 0 || kulaOpen() || surfOpen() || coopOpen() || coquiOpen() || kinsOpen() || v25Open() || !!(typeof RAIL !== 'undefined' && RAIL && RAIL.on); }   // v2.9: nothing pops up mid-ride
function kinsOpen() { return !!(window.KinsLei && window.KinsLei.isOpen()); }
$('m-close').addEventListener('click', function () { closeOverlay('modal'); });
$('d-close').addEventListener('click', function () { closeOverlay('done'); });
$('note-close').addEventListener('click', function () { closeOverlay('note'); });
$('crb-close').addEventListener('click', function () { closeOverlay('crb'); });
$('menu-close').addEventListener('click', function () { closeOverlay('menu'); menuKind = null; });
canvas.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && !blocked() && !cs && canvas.requestPointerLock) canvas.requestPointerLock(); });

/* ============================== DOCUMENTS (markers + reading room) ============================== */
function renderDoc(el, L, hid) {
  el.innerHTML = '';
  function add(tag, cls, text, id) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (id) e.id = id; el.appendChild(e); return e; }
  var verify = L.status && L.status.indexOf('imported-needs-verification') >= 0;
  add('p', 'layer', L.layer + (verify ? ' · source being verified' : ''));
  add('h2', null, L.heading, hid);
  add('p', 'meta', L.DateOrDateRange + ' · ' + L.AuthorOrIssuingBody);
  L.excerpt.forEach(function (e) {
    var q = document.createElement('blockquote'); q.lang = e.lang;
    var sm = document.createElement('small'); sm.textContent = e.label; q.appendChild(sm); q.appendChild(document.createTextNode(e.text)); el.appendChild(q);
  });
  add('p', 'meta', 'Quoted from ' + L.excerpt_source + '.');
  if (L.context) add('p', 'ctx', L.context);
  add('p', 'meta small', L.DocumentID + ' · ' + L.Title + ' · ' + L.DocumentType + ' · Confidence: ' + L.SourceConfidence);
  // On KHPA.io open the file from the same site; elsewhere use the canonical khpa.io address.
  return /(^|\.)khpa\.io$/i.test(location.hostname) ? '/' + encodeURI(L.path) : L.OriginalSourceURL;
}
function showMarker(m) {   // a history marker: place, kind, text, optional quote, sources
  var D = m.def, el = $('m-body'); el.innerHTML = '';
  function add(tag, cls, text, id) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (id) e.id = id; el.appendChild(e); return e; }
  add('p', 'layer', 'Place history · ' + AREAS[D.area].name + ' · ' + D.kind);
  add('h2', null, D.title, 'm-h');
  add('p', 'meta', D.date + ' · ' + D.place);
  D.paras.forEach(function (t) { add('p', null, t); });
  if (D.quote) {
    var q = document.createElement('blockquote'), sm = document.createElement('small'); sm.textContent = D.quote.label; q.appendChild(sm);
    D.quote.lines.forEach(function (l, i) { if (i) q.appendChild(document.createElement('br')); q.appendChild(document.createTextNode(l)); });
    el.appendChild(q);
  }
  if (D.note) add('p', 'ctx', D.note);
  var src = add('p', 'meta small', 'Sources: ');
  (D.sources || []).forEach(function (sr, i) { if (i) src.appendChild(document.createTextNode(' · ')); var a = document.createElement('a'); a.href = sr.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = sr.label; src.appendChild(a); });
  add('p', 'meta small', 'Place history from the sources listed. The Kingdom\'s founding documents are in the KHPA Reading Room in Puna.');
  var mo = $('m-open'); if (D.sources && D.sources[0]) { mo.href = D.sources[0].url; mo.textContent = 'Read the main source'; mo.hidden = false; } else mo.hidden = true;
}
function renderReadingList() {
  var box0 = $('rr-items'); box0.innerHTML = '';
  READING_ROOM.forEach(function (L, i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'rr-item';
    var left = document.createElement('span'), t = document.createElement('b'), sm = document.createElement('small');
    t.textContent = L.heading; sm.textContent = L.layer + ' · ' + String(L.DateOrDateRange).split(' (')[0]; left.appendChild(t); left.appendChild(sm);
    var chk = document.createElement('span'); chk.className = 'chk'; chk.textContent = save.rr.indexOf(L.DocumentID) >= 0 ? 'Read ✓' : 'Read';
    b.appendChild(left); b.appendChild(chk); b.addEventListener('click', function () { openDocStory(i); });   // v2.2: as story cards
    box0.appendChild(b);
  });
  $('rr-count').textContent = 'Read ' + Math.min(save.rr.length, READING_ROOM.length) + ' of ' + READING_ROOM.length + (save.story.step === 0 ? '. Read any two to continue the story.' : '.');
}
function openReading() { renderReadingList(); $('rr-list').hidden = false; $('rr-detail').hidden = true; openOverlay('reading'); setTimeout(function () { var f = document.querySelector('.rr-item'); if (f) f.focus(); }, 30); }
function openReadingDoc(i) {
  var L = READING_ROOM[i];
  $('rr-open').href = renderDoc($('rr-body'), L, 'rr-doc-h');
  $('rr-list').hidden = true; $('rr-detail').hidden = false; $('reading').scrollTop = 0;
  if (save.rr.indexOf(L.DocumentID) < 0) { save.rr.push(L.DocumentID); save.coins += 3; toast('+3 KC'); persist(); refreshHUD(); }
}
function closeReading() {
  closeOverlay('reading');
  if (STORY && save.story.step === 0 && save.rr.length >= 2 && npcs.archivist) talkScene('archivist', 'afterReading', function () { setStep(1); });
}
$('rr-back').addEventListener('click', function () { renderReadingList(); $('rr-detail').hidden = true; $('rr-list').hidden = false; });
$('rr-close').addEventListener('click', closeReading);

/* ============================== KULA MELE BRIDGE ============================== */
function kulaResult(game, r) {
  var msg = '';
  if (game === 'learn') {   // Aʻo Ipu: the ipu lesson, rewarded once
    if (save.ipuLearned) return 'Mahalo for practicing.';
    save.ipuLearned = true; save.coins += 10; save.trust = clamp(save.trust + 3, 0, 100); persist(); refreshHUD(); return '+10 KC, community trust +3.';
  } else if (game === 'paani') {
    var gain = Math.round(r.acc * 20); save.trust = clamp(save.trust + gain, 0, 100); save.coins += r.hits * 2;
    if (r.acc >= 0.6) save.meleDone = true;
    msg = '+' + r.hits * 2 + ' KC, community trust +' + gain + (r.acc >= 0.6 ? '. Mahalo for sharing.' : '. 60% or better completes the ʻOhana task.');
  } else if (game === 'hoopili') {
    var kc = r.rounds * 4, g = Math.min(20, r.rounds * 3); save.coins += kc; save.trust = clamp(save.trust + g, 0, 100);
    if (r.rounds >= 4) save.meleDone = true;
    msg = '+' + kc + ' KC, community trust +' + g + (r.rounds >= 4 ? '. Mahalo for sharing.' : '. 4 rounds completes the ʻOhana task.');
  }
  persist(); refreshHUD(); checkQuests();
  return msg;
}
function openKula() {
  if (!window.KulaMele) { toast('The Kula Mele is closed (games not loaded)'); return; }
  if (document.exitPointerLock) document.exitPointerLock();
  keys = {}; window.KulaMele.open({ onResult: kulaResult, onClose: function () { refreshHUD(); } });
}
function enterKula() {
  if (STORY && !save.kumuMet && npcs.kumu) talkScene('kumu', 'kumu', function () { save.kumuMet = true; persist(); openKula(); });
  else openKula();
}

/* ============================== SHOPS, BAG AND POWER-UPS ============================== */
// Menus come from story.js (KaRas Freshly Baked, Golden Shot Bar). Effects are game power-ups only.
var SHOPS = (STORY && STORY.shops) || {}, buffs = {}, shopId = null;
var EFFECT_TEXT = { speed: 'Run 50% faster', jump: 'Jump higher', gather: 'Pull albizia, collect and plant twice as fast', golden: 'Run faster and jump higher', trust: 'Community trust', food: 'ʻAi' };
var BUFF_NAME = { speed: 'Speed', jump: 'Jump', gather: 'Quick hands', golden: 'Golden' };
function effectText(e) { return e.type === 'trust' || e.type === 'food' ? EFFECT_TEXT[e.type] + ' +' + e.amount : EFFECT_TEXT[e.type] + ' for ' + e.secs + ' s'; }
function foodText(it) { return it && it.food && it.effect && it.effect.type !== 'food' ? ' · ʻAi +' + it.food : ''; }   // v3.0
function findItem(id) { for (var k in SHOPS) for (var i = 0; i < SHOPS[k].items.length; i++) if (SHOPS[k].items[i].id === id) return SHOPS[k].items[i]; return typeof V30 !== 'undefined' && V30 ? foodItem(id) : null; }   // v3.0: the niu
function speedMult() { return (mow && mow.on ? (motorMower() ? 1 : 0.6) : 1) * (buffs.speed > 0 ? 1.5 : 1) * (buffs.golden > 0 ? 1.3 : 1) * (perk('speed') || 1) * labMult('walk'); }
function jumpMult() { return (buffs.jump > 0 ? 1.55 : 1) * (buffs.golden > 0 ? 1.35 : 1) * (perk('jump') || 1) * labMult('jump'); }
function labMult(id) { return window.KeikiCrewLab ? window.KeikiCrewLab.mult(id) : 1; }   // v2.1 Crew Lab
function gatherMult() { return (buffs.gather > 0 ? 2 : 1) * (perk('gather') || 1) * (hasTool('gloves') ? 1.25 : 1); }
function useItem(id) {
  var it = findItem(id); if (!it || !(save.bag[id] > 0)) return;
  save.bag[id]--; if (!save.bag[id]) delete save.bag[id];
  var e = it.effect, fd = foodOf(it);
  if (e.type === 'trust') { save.trust = clamp(save.trust + e.amount, 0, 100); }
  else if (e.type !== 'food') buffs[e.type] = Math.max(buffs[e.type] || 0, e.secs);
  if (fd) { aiAdd(fd); save.ai.eaten++; }   // v3.0: food fills ʻAi
  toast(it.name + ': ' + effectText(e) + foodText(it)); persist(); refreshHUD(); renderShop(); renderBag();
}
function buyItem(id) {
  var it = findItem(id); if (!it) return;
  if (save.coins < it.price) { toast('Not enough Kanaka Coin'); return; }
  save.coins -= it.price; save.bag[id] = (save.bag[id] || 0) + 1;
  toast(it.name + ' added to your Bag'); persist(); refreshHUD(); renderShop();
  var again = document.querySelector('[data-buy="' + id + '"]'); if (again && !again.disabled) again.focus();   // keep keyboard focus on the same item
}
function itemRow(it, inShop) {
  var row = document.createElement('div'); row.className = 'shop-item';
  var info = document.createElement('div'), nm = document.createElement('b'), d = document.createElement('small'), ef = document.createElement('span');
  nm.textContent = it.name + (inShop ? ' · ' + it.price + ' KC' : ' × ' + save.bag[it.id]); d.textContent = it.desc; ef.className = 'ef'; ef.textContent = effectText(it.effect) + foodText(it);
  info.appendChild(nm); info.appendChild(d); info.appendChild(ef); row.appendChild(info);
  var btns = document.createElement('div'); btns.className = 'shop-btns';
  if (inShop) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn alt'; b.textContent = 'Buy'; b.setAttribute('data-buy', it.id); b.disabled = save.coins < it.price; b.addEventListener('click', function () { buyItem(it.id); }); btns.appendChild(b); }
  if (save.bag[it.id] > 0) { var u = document.createElement('button'); u.type = 'button'; u.className = 'btn'; u.textContent = inShop ? 'Use (' + save.bag[it.id] + ')' : 'Use'; u.addEventListener('click', function () { useItem(it.id); }); btns.appendChild(u); }
  row.appendChild(btns); return row;
}
function renderShop() {
  if (!shopId || !openSet.shop) return;
  var S = SHOPS[shopId], list = $('shop-items'); $('shop-h').textContent = S.name; $('shop-sub').textContent = S.sub || '';
  $('shop-kc').textContent = 'You have ' + save.coins + ' KC'; list.innerHTML = '';
  S.items.forEach(function (it) { list.appendChild(itemRow(it, true)); });
}
function openShop(id) { if (!SHOPS[id]) return; shopId = id; openOverlay('shop'); renderShop(); setTimeout(function () { var b = document.querySelector('#shop-items button:not([disabled])'); if (b) b.focus(); }, 30); }
function renderBag() {
  v25BagRender();   // v2.5 music switch, silver and merch
  if (!openSet.bag) return;
  renderJournal(); renderRoosterStories(); renderCtl(); renderCoop(); $('bag-voices').textContent = 'Voices: ' + (save.voices ? 'On' : 'Off'); $('bag-voices').setAttribute('aria-pressed', save.voices ? 'true' : 'false');   // v2.2
  var list = $('bag-items'); list.innerHTML = ''; var n = 0;
  if (GEAR.binoculars) {   // gear you always carry: the Binoculars
    var B = GEAR.binoculars, row = document.createElement('div'); row.className = 'shop-item';
    var info = document.createElement('div'), nm = document.createElement('b'), d = document.createElement('small'), ef = document.createElement('span');
    nm.textContent = B.name; d.textContent = B.desc; ef.className = 'ef'; ef.textContent = 'Always with you · V'; info.appendChild(nm); info.appendChild(d); info.appendChild(ef); row.appendChild(info);
    var bb = document.createElement('div'); bb.className = 'shop-btns'; var u = document.createElement('button'); u.type = 'button'; u.className = 'btn alt'; u.textContent = 'Use'; u.setAttribute('data-gear', 'binoculars');
    u.addEventListener('click', function () { closeOverlay('bag'); useBinoculars(); }); bb.appendChild(u); row.appendChild(bb); list.appendChild(row);
  }
  (function restRow() {   // v1.7: rest until sunrise or sunset
    var night = isNight(), to = night ? DN.sunrise + 0.25 : DN.sunset + 0.6, row = document.createElement('div'); row.className = 'shop-item';
    var info = document.createElement('div'), nm = document.createElement('b'), d = document.createElement('small'), ef = document.createElement('span');
    nm.textContent = 'Rest'; d.textContent = 'It is ' + clockText(save.tod) + '. ' + (night ? 'Rest until morning: the surf, the zipline, the helicopter and the hula groups are back after sunrise.' : 'Rest until evening: night brings the stars, glowing lava, busier beetles and feral pigs.'); ef.className = 'ef'; ef.textContent = night ? 'Wakes you at ' + clockText(to) : 'Wakes you at ' + clockText(to);
    info.appendChild(nm); info.appendChild(d); info.appendChild(ef); row.appendChild(info);
    var bb = document.createElement('div'); bb.className = 'shop-btns'; var u = document.createElement('button'); u.type = 'button'; u.className = 'btn alt'; u.textContent = night ? 'Rest until morning' : 'Rest until evening'; u.setAttribute('data-rest', night ? 'morning' : 'evening');
    u.addEventListener('click', function () { restUntil(to); }); bb.appendChild(u); row.appendChild(bb); list.appendChild(row);
  })();
  Object.keys(save.bag).forEach(function (id) { var it = findItem(id); if (it && save.bag[id] > 0) { list.appendChild(itemRow(it, false)); n++; } });
  if (!n) { var e = document.createElement('p'); e.className = 'meta'; e.textContent = 'No treats yet. Buy them at KaRas Freshly Baked (Puna) or shots at the Golden Shot Bar (Hilo Bayfront).'; list.appendChild(e); }
  var nl = $('bag-notes'); nl.innerHTML = '';
  Object.keys(NOTES).forEach(function (id) {
    if (!save.notes[id]) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = 'Field note: ' + NOTES[id].title;
    b.addEventListener('click', function () { closeOverlay('bag'); openNote(id); }); nl.appendChild(b);
  });
  nl.hidden = !nl.childNodes.length;
  var w = wearing();
  $('bag-gear').textContent = (save.khpaId ? 'KHPA ID · ' : '') + (save.v52 && save.v52.truck ? 'Lifted truck (from Faith) · ' : '') + (save.silver ? 'Silver coins: ' + save.silver + ' · ' : '') + 'Wearing: ' + (w ? w.name + (w.perk ? ' (' + w.perk.text + ')' : '') : 'Iziah Classic') + ' · Lumber: ' + save.lumber + (save.surf.board ? ' · Albizia surfboard' : '') + (save.coop.gift ? ' · Rainbow eggs: ' + save.coop.rainbow : '') + (save.kins.ribbon ? ' · Kins Lei ribbon lei' : '') + (save.zip.best ? ' · Waterfall selfie ' + starText(save.zip.best) : '') + (save.lei.got ? ' · Kukui nut lei' + (save.lei.offered ? '' : ' · Lāʻī lei for the hoʻokupu') : '');
  var bm = $('bag-missions'); bm.innerHTML = ''; missions().forEach(function (m) { var li = document.createElement('li'); li.textContent = m.text + (m.done ? ' (done)' : ''); bm.appendChild(li); });
  $('bag-selfie').hidden = !save.zip.photo;
  $('bag-sounds').textContent = 'Sounds: ' + (save.sounds ? 'On' : 'Off'); $('bag-sounds').setAttribute('aria-pressed', save.sounds ? 'true' : 'false');
  $('bag-rooster').textContent = 'Rooster tips: ' + (save.rooster.auto ? 'On' : 'Off'); $('bag-rooster').setAttribute('aria-pressed', save.rooster.auto ? 'true' : 'false');
  var act = Object.keys(buffs).filter(function (k) { return buffs[k] > 0; }).map(function (k) { return BUFF_NAME[k] + ' ' + Math.ceil(buffs[k]) + ' s'; });
  $('bag-active').textContent = act.length ? 'Active: ' + act.join(' · ') : 'No power-ups active.';
}
function openBag() { openOverlay('bag'); renderBag(); }
function renderBuffs() {
  var el = $('buffs'), parts = Object.keys(buffs).filter(function (k) { return buffs[k] > 0; }).map(function (k) { return '<span class="buff">' + BUFF_NAME[k] + ' ' + Math.ceil(buffs[k]) + 's</span>'; });
  if (save.village && save.village.boost > 0) parts.push('<span class="buff">Village golden shots ' + Math.ceil(save.village.boost) + 's</span>');   // v1.8
  el.innerHTML = parts.join(''); el.hidden = !parts.length;
}
$('shop-close').addEventListener('click', closeShop);
function closeShop() {   // leaving the Golden Shot Bar counter: JAH Run signs off
  var was = shopId; closeOverlay('shop'); shopId = null;
  var L = (STORY && STORY.lines.jahrun) || {}, n = npcs.jahrun;
  if (was === 'golden' && L.bye && n && dist(px, pz, n.x, n.z) < 14) say('jahrun', L.bye);
}
$('bag-close').addEventListener('click', function () { closeOverlay('bag'); });

/* ============================== v2.2 LORE: story stones, the story viewer, voices ============================== */
// Each history marker starts as a hidden, mossy story stone. Walk near it to find it; hold Act to brush it clean; the story plays
// as short cards (the sourced marker text, one paragraph at a time), read aloud if Voices are on. Reading Room documents use the
// same viewer. Kūpuna storytellers hint where the hidden stones are. The moʻolelo journal in the Bag keeps every story.
var LORE = (STORY && STORY.lore) || { findRadius: 22, kc: 3, storytellers: {}, lines: {}, voices: {}, hawaiian: [] };
function loreFound(m) { return !!(save.lore.found[m.id] || save.lore.uncovered[m.id]); }
function loreOpen(m) { return !!save.lore.uncovered[m.id]; }
function loreVisual(m) {   // hidden: just the mossy stone. Uncovered: the marker post, its cap and beam rise from it.
  var up = loreOpen(m); m.post.visible = m.cap.visible = m.beam.visible = up; m.moss.visible = !up;
}
function loreTick() {   // find hidden stones you walk near (a few times a second)
  if (cs) return; var A = areaAt(px);
  markers.forEach(function (m) {
    if (m.area !== A.id || loreFound(m) || dist(px, pz, m.x, m.z) > (LORE.findRadius || 22)) return;
    save.lore.found[m.id] = 1; persist(); toast(LORE.lines.found || 'You found a story stone!'); burst(m.x, groundY(m.x, m.z) + 1, m.z, 14);
    if (!said.loreFound && LORE.lines.rooster) { said.loreFound = true; roosterSay(LORE.lines.rooster); }
  });
}
function loreDraw(tt) {
  markers.forEach(function (m) { var show = !loreOpen(m) && dist(px, pz, m.x, m.z) < 45; m.glint.visible = show; if (show) m.glint.material.opacity = (loreFound(m) ? 0.75 : 0.4) + Math.sin(tt * 3 + m.idx) * 0.2; });
}
function uncoverStone(m) { buzz(30);
  save.lore.found[m.id] = 1; save.lore.uncovered[m.id] = 1; roomDid('stone'); burst(m.x, groundY(m.x, m.z) + 0.8, m.z, 26); juice.shake = Math.max(juice.shake || 0, 0.25);
  loreVisual(m); persist(); setTimeout(function () { openMarkerStory(m); }, 350);
}
function loreHint(area, from) {   // a storyteller's hint: the nearest stone still hidden in their area
  var best = null, bd = 1e9;
  markers.forEach(function (m) { if (m.area !== area || loreOpen(m)) return; var d = dist(from.x, from.z, m.x, m.z); if (d < bd) { bd = d; best = m; } });
  if (!best) return LORE.lines.done || '';
  var at0 = best.def.at || {}, place = (at0.place && STORY.places[at0.place]) || best.def.place || 'here';
  var H = LORE.lines.hint || ['Look near {place}.']; save.lore.hints = (save.lore.hints | 0) + 1;
  return H[save.lore.hints % H.length].replace('{place}', place);
}
// The story viewer: a deck of cards
var lore = { cards: [], i: 0, onClose: null };
function openLoreCards(cards, onClose) { lore.cards = cards; lore.i = 0; lore.onClose = onClose || null; openOverlay('lore'); renderLoreCard(); setTimeout(function () { $('lo-next').focus(); }, 30); }
function openMarkerStory(m) {
  var D = m.def, cards = [{ kind: 'title', layer: 'Story stone · ' + AREAS[D.area].name + ' · ' + D.kind, title: D.title, meta: D.date + ' · ' + D.place, say: D.title + '. ' + D.date + '.' }];
  D.paras.forEach(function (t) { cards.push({ kind: 'para', text: t, say: t }); });
  if (D.quote) {   // read the English lines aloud; ʻōlelo Hawaiʻi is shown, not voiced, until a fluent speaker can record it
    var eng = [], seenBlank = false; D.quote.lines.forEach(function (l) { if (!l) { seenBlank = true; return; } if (seenBlank) eng.push(l); });
    cards.push({ kind: 'quote', label: D.quote.label, lines: D.quote.lines, say: eng.join(' ') });
  }
  if (D.note) cards.push({ kind: 'para', text: D.note, say: D.note });
  var first = save.read.indexOf(m.id) < 0;
  if (first) { save.read.push(m.id); save.coins += LORE.kc || 3; persist(); refreshHUD(); }
  cards.push({ kind: 'end', first: first, sources: D.sources || [], kc: LORE.kc || 3, say: first ? 'Story added to your journal.' : '' });
  openLoreCards(cards);
}
function openDocStory(i) {   // a Reading Room document, as cards
  var L = READING_ROOM[i], url = renderDoc(document.createElement('div'), L, null);
  var cards = [{ kind: 'title', layer: L.layer, title: L.heading, meta: L.DateOrDateRange + ' · ' + L.AuthorOrIssuingBody, say: L.heading + '.' }];
  L.excerpt.forEach(function (e) { cards.push({ kind: 'excerpt', label: e.label, text: e.text, lang: e.lang, say: /^en/i.test(e.lang || 'en') ? e.text : '' }); });
  if (L.context) cards.push({ kind: 'para', text: L.context, say: L.context });
  var first = save.rr.indexOf(L.DocumentID) < 0;
  if (first) { save.rr.push(L.DocumentID); save.coins += 3; persist(); refreshHUD(); }
  cards.push({ kind: 'end', first: first, doc: true, url: url, meta: L.DocumentID + ' · ' + L.DocumentType + ' · Confidence: ' + L.SourceConfidence, kc: 3, say: '' });
  closeOverlay('reading'); openLoreCards(cards, function () { openReading(); });
}
function renderLoreCard() {
  var c = lore.cards[lore.i], el = $('lo-card'), n = lore.cards.length; el.innerHTML = '';
  function add(tag, cls, text, id) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (id) e.id = id; el.appendChild(e); return e; }
  if (c.kind === 'title') { add('p', 'lo-layer', c.layer); add('h2', 'lo-title', c.title, 'lo-h'); add('p', 'lo-meta', lore.rooster ? (rStyle() === 'plain' ? 'Plain English' : 'Island style') : c.meta); }
  else if (c.kind === 'para') add('p', 'lo-text', c.text);
  else if (c.kind === 'rpara') { var rp = add('p', 'lo-text lo-rooster', rv(c.line)); c.say = rv(c.line); if (rStyle() === 'island') rp.lang = 'hwc'; }   // v2.4 (hwc: Hawaiʻi Creole English)
  else if (c.kind === 'excerpt') { add('p', 'lo-meta', c.label); var q = add('blockquote', 'lo-quote', c.text); if (c.lang) q.lang = c.lang; }
  else if (c.kind === 'quote') { add('p', 'lo-meta', c.label); var b = add('blockquote', 'lo-quote'); c.lines.forEach(function (l, j) { if (j) b.appendChild(document.createElement('br')); b.appendChild(document.createTextNode(l)); }); }
  else if (c.kind === 'end') {
    add('h2', 'lo-title', c.first ? (c.doc ? 'Document read' : 'Story added to your journal') : (c.doc ? 'Document' : 'From your journal'), 'lo-h');
    if (c.first) add('p', 'lo-kc', '+' + c.kc + ' KC');
    if (c.doc) { add('p', 'lo-meta', c.meta); var a0 = add('a', 'btn alt', 'Open the full document'); a0.href = c.url; a0.target = '_blank'; a0.rel = 'noopener'; }
    else {
      add('p', 'lo-meta', 'Sources');
      var ul = add('ul', 'lo-src'); c.sources.forEach(function (sr) { var li = document.createElement('li'), a = document.createElement('a'); a.href = sr.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = sr.label; li.appendChild(a); ul.appendChild(li); });
      add('p', 'lo-meta', c.rooster ? 'Rooster\'s talk story, from the sources listed. Hear it again any time from your Bag.' : 'Place history from the sources listed. The Kingdom\'s founding documents are in the KHPA Reading Room in Puna.');
    }
  }
  if (!el.querySelector('#lo-h')) { var h = document.createElement('h2'); h.id = 'lo-h'; h.textContent = (lore.cards[0] && lore.cards[0].title) || 'Story'; h.style.cssText = 'position:absolute;left:-9999px'; el.insertBefore(h, el.firstChild); }
  $('lo-count').textContent = (lore.i + 1) + ' of ' + n;
  var dots = $('lo-dots'); dots.innerHTML = ''; for (var k = 0; k < n; k++) { var d = document.createElement('i'); if (k === lore.i) d.className = 'on'; dots.appendChild(d); }
  $('lo-back').disabled = lore.i === 0; $('lo-next').textContent = lore.i === n - 1 ? 'Done' : 'Next';
  $('lo-style').hidden = !lore.rooster; if (lore.rooster) { $('lo-style').textContent = rStyle() === 'plain' ? 'Plain English' : 'Island style'; $('lo-style').setAttribute('aria-label', 'Rooster talks: ' + $('lo-style').textContent + '. Tap to switch.'); }
  $('lo-voice').textContent = 'Voice: ' + (save.voices ? 'On' : 'Off'); $('lo-voice').setAttribute('aria-pressed', save.voices ? 'true' : 'false');
  if (c.say) speakLine(c.say, 'story'); else stopSpeaking();
}
function loreNext() { if (lore.i < lore.cards.length - 1) { lore.i++; renderLoreCard(); } else closeLore(); }
function loreBack() { if (lore.i > 0) { lore.i--; renderLoreCard(); } }
function closeLore() { stopSpeaking(); closeOverlay('lore'); var f = lore.onClose; lore.onClose = null; refreshHUD(); if (f) f(); }
$('lo-next').addEventListener('click', loreNext);
$('lo-back').addEventListener('click', loreBack);
$('lo-close').addEventListener('click', closeLore);
$('lo-voice').addEventListener('click', function () { save.voices = !save.voices; persist(); if (!save.voices) stopSpeaking(); renderLoreCard(); });
// Voices: the device's own text-to-speech, with a helper so Hawaiian words are said the Hawaiian way.
// Placeholders until real recorded voices of kūpuna (with their permission) can replace them.
var HAW = {}; (LORE.hawaiian || []).forEach(function (w) { HAW[w] = 1; });
var spoken = [];   // the last lines handed to the voice (kept for testing)
function hawSay(word) {   // a respelling for the voice only; the screen always shows the real spelling
  var w = word.toLowerCase().replace(/ā/g, 'a').replace(/ē/g, 'e').replace(/ī/g, 'i').replace(/ō/g, 'o').replace(/ū/g, 'u'), out = [], i = 0;
  var V = { a: 'ah', e: 'eh', i: 'ee', o: 'oh', u: 'oo' }, D2 = { ai: 'eye', ae: 'eye', ao: 'ow', au: 'ow', ei: 'ay', eu: 'eh-oo', oi: 'oy', ou: 'oh', iu: 'ew' };
  var C = { eye: { w: 'why', h: 'high', k: 'kye', l: 'lie', m: 'my', n: 'nye', p: 'pie' }, ow: { h: 'how', k: 'cow', l: 'low', m: 'mow', n: 'now', p: 'pow', w: 'wow' } };
  while (i < w.length) {
    var ch = w[i]; if (ch === 'ʻ' || ch === "'") { i++; continue; }
    var con = ''; if (!V[ch]) { con = ch; i++; if (i >= w.length) { out.push(con); break; } }
    var v1 = w[i], v2 = w[i + 1], pair = v2 && D2[v1 + v2] ? v1 + v2 : null, snd;
    if (pair) { snd = D2[pair]; i += 2; } else { snd = V[v1] || v1; i++; }
    out.push(C[snd] && C[snd][con] ? C[snd][con] : con + snd);
  }
  return out.join('-');
}
function voiceText(t) {
  return String(t).replace(/[A-Za-zʻāēīōūĀĒĪŌŪ']+/g, function (w) {
    var plain = w.toLowerCase().replace(/[ʻ']/g, '').replace(/[āēīōū]/g, function (c) { return 'aeiou'['āēīōū'.indexOf(c)]; });
    return (/[ʻāēīōūĀĒĪŌŪ]/.test(w) || HAW[plain]) && /^[aeiouhklmnpwāēīōūʻ']+$/i.test(w) ? hawSay(w) : w;
  }).replace(/·/g, ',');
}
var voicePick = null;
function pickVoice() {
  if (voicePick || !window.speechSynthesis) return voicePick; var vs = speechSynthesis.getVoices().filter(function (v) { return /^en/i.test(v.lang); });
  voicePick = vs.filter(function (v) { return /enhanced|premium|natural|neural/i.test(v.name); })[0] || vs.filter(function (v) { return /en-US/i.test(v.lang); })[0] || vs[0] || null; return voicePick;
}
function speakLine(text, who) {
  if (!save.voices || !text) return; var t = voiceText(text); spoken.push({ who: who || '', text: t }); if (spoken.length > 20) spoken.shift();
  if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
  try {
    speechSynthesis.cancel(); var VO = LORE.voices || {}, P = VO[who] || VO[String(who || '').split(' ')[0]] || VO[''] || {};
    var u = new SpeechSynthesisUtterance(t); u.pitch = P.pitch || 1; u.rate = P.rate || 0.95; u.lang = 'en-US'; var v = pickVoice(); if (v) u.voice = v; speechSynthesis.speak(u);
  } catch (e) {}
}
function stopSpeaking() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} }
function renderJournal() {
  var el = $('bag-lore'); if (!el) return; el.innerHTML = '';
  var open = markers.filter(loreOpen), h = document.createElement('p'); h.className = 'meta';
  var hb = document.createElement('b'); hb.textContent = 'Moʻolelo journal'; h.appendChild(hb); h.appendChild(document.createTextNode(' · ' + open.length + ' of ' + markers.length + ' story stones')); el.appendChild(h);
  if (!open.length) { var e = document.createElement('p'); e.className = 'meta'; e.textContent = LORE.lines.journal || ''; el.appendChild(e); return; }
  var g = document.createElement('div'); g.className = 'lo-journal';
  open.forEach(function (m) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn alt'; b.textContent = m.def.title.split(':')[0]; b.title = m.def.title; b.addEventListener('click', function () { closeOverlay('bag'); openMarkerStory(m); }); g.appendChild(b); });
  el.appendChild(g);
}

