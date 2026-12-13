(function () { var b = $('btn-eat'); if (b) b.addEventListener('click', function () { eatBest(); }); })();   // the Eat button by the ʻAi bar
var _onSunrise30 = onSunrise; onSunrise = function () { _onSunrise30(); v30Sunrise(); };
var _kalV25Hour30 = kalV25Hour; kalV25Hour = function (h) { _kalV25Hour30(h); v30Hour(h); aiHour(h); rbHour(h); };
var _v27Keys30 = v27Keys; v27Keys = function (e) { if (_v27Keys30(e)) return true; if (e.code === 'KeyE' && !e.repeat && !cs && !blocked() && aiOn() && !findTarget()) { e.preventDefault(); eatBest(); return true; } return false; };   // v3.6: E acts when there's something to act on, else eats
Object.assign(v25dbg, { V30: V30, HS: HS, aiAdd: aiAdd, eatBest: eatBest, pickNiu: pickNiu, niuReady: niuReady, v30Hour: v30Hour, v30Sunrise: v30Sunrise, v30Open: v30Open, v30Share: v30Share, v30Class: v30Class, v30Meal: v30Meal, v30Cook: v30Cook, bedGrow: bedGrow, pantryTotal: pantryTotal, nurseryStock: nurseryStock, aiOn: aiOn, aiWork: aiWork, aiCanRun: aiCanRun, v30Next: v30Next, BIO: BIO, DUKE: DUKE, PEN: function () { return PEN; }, dukeReady: dukeReady, dukeTake: dukeTake, dukeSunrise: dukeSunrise, hogPrompt: hogPrompt, hogs: hogs, v30Give: v30Give, RB: RB, rbStart: rbStart, rbSun: rbSun, rbSky: rbSky, rbHour: rbHour, buyItem: buyItem, useItem: useItem, findItem: findItem, openShop: openShop, openBag: openBag, renderAi: renderAi, hsOf: hsOf, ARB: ARB, ART31: ART31, openArt: openArt, artStep: artStep, artItems: artItems, GSB31: GSB31, gsbIn: gsbIn, KONA: KONA, KCF: KCF, openKona: openKona, konaResult: konaResult, fishLeft: fishLeft, konaZone: konaZone, khCore: khCore, khStep: khStep, kiLite: kiLite, khDoneN: khDoneN, openReading: openReading, mapAreas: mapAreas, v29Visuals: v29Visuals, openGymMenu: function () { openGym(); }, mfStart: mfStart, mfResult: mfResult, mfRoster: mfRoster, blocked: blocked, mfNet: mfNet, mfAsk: mfAsk, mfVer: mfVer, OFF: OFF, enterOffice: enterOffice, leaveOffice: leaveOffice, licLeft: licLeft, licValid: licValid, licRenew: licRenew, licStatus: licStatus, openIdPhoto: openIdPhoto, drawIdPhoto: drawIdPhoto, stampsNew: stampsNew, stampBook: stampBook, oppsGame: oppsGame, oppsPosts: oppsPosts, OPPS: OPPS, V34: V34, objective: function () { return objective(); }, missions: function () { return missions(); }, popoStop: function () { return popoStop(); }, bizOk: function () { return bizOk(); }, motorMower: function () { return motorMower(); }, certList: function () { return certList(); } });

/* ============================== INPUT ============================== */
window.addEventListener('keydown', function (e) {
  if (kulaOpen() || surfOpen() || coopOpen() || coquiOpen() || kinsOpen() || v25Open()) return;
  if (v27Keys(e)) return;   // v2.7 pause and messages   // (and v2.3 Kins Lei) the Kula Mele, Honoliʻi Surf, the chicken run and Coquí Patrol handle their own keys
  if (zip.on) { if ((e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter') && !e.repeat) takeSelfie(); if (e.code !== 'Tab') e.preventDefault(); return; }   // on the zipline: Selfie only
  if (heli.on) { keys[e.code] = true; if (e.code !== 'Tab') e.preventDefault(); return; }   // flying: steering keys only
  if (DRV.on) { keys[e.code] = true; if (!drvKey(e) && e.code !== 'Tab') e.preventDefault(); return; }   // v5.1 driving: steering keys, signals, park, answers
  if (chop.on) {   // v2.0 koʻi and ʻōʻō: Space / F / Enter to chop or hold the lever; Esc steps back
    if (e.code === 'Escape') endChop(false, 'You stepped back from the tree.');
    else if (!e.repeat && (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter')) chopPress();
    e.preventDefault(); return;
  }
  if (hd.on) {   // v1.7 hula: step left or right with the ipu
    if (!e.repeat && (e.code === 'ArrowLeft' || e.code === 'KeyA')) hulaHit('L');
    else if (!e.repeat && (e.code === 'ArrowRight' || e.code === 'KeyD')) hulaHit('R');
    else if (e.code === 'Escape') endHulaDance(true);
    if (e.code !== 'Tab') e.preventDefault(); return;
  }
  if (cs) {
    if (e.code === 'Escape') { e.preventDefault(); skipCutscene(); }
    else if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF') && !e.repeat) { e.preventDefault(); advanceCutscene(); }
    else if ((e.code === 'ArrowLeft' || e.code === 'Backspace') && !e.repeat) { e.preventDefault(); backCutscene(); }
    return;
  }
  if (openSet.lore) {   // v2.2 story viewer: arrows or Space/Enter to turn cards, Esc to close
    var onBtn = document.activeElement && document.activeElement.tagName === 'BUTTON';
    if (e.code === 'Escape') { e.preventDefault(); closeLore(); }
    else if ((e.code === 'ArrowRight' || ((e.code === 'Space' || e.code === 'Enter') && !onBtn)) && !e.repeat) { e.preventDefault(); loreNext(); }
    else if (e.code === 'ArrowLeft' && !e.repeat) { e.preventDefault(); loreBack(); }
    return;
  }
  if (openSet.artv && !e.repeat && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); artStep(e.code === 'ArrowLeft' ? -1 : 1); return; }   // v3.1
  if (e.code === 'KeyB' && openSet.bag && !e.repeat) { closeOverlay('bag'); return; }
  if (e.code === 'Escape') {
    if (shakaFx.offer) { hideShaka(); return; }
    if (openSet.artv) { closeArt(); return; }   // v3.1 the art viewer sits over the Reading Room
    if (openSet.idphoto) { closeOverlay('idphoto'); return; }   // v3.4 the ID photo booth
    if (openSet.reading) { if (!$('rr-detail').hidden) $('rr-back').click(); else closeReading(); return; }
    if (openSet.shop) { closeShop(); return; }
    if (openSet.qfb) { $('qfb-later').click(); return; }   // Esc on the feedback card = Later
    ['modal', 'done', 'shop', 'bag', 'note', 'crb', 'menu', 'selfie', 'map', 'heli-menu', 'heli-res', 'obs', 'crew', 'cert', 'calendar'].forEach(function (id) { if (openSet[id]) closeOverlay(id); });
    return;
  }
  if (blocked()) return;
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) >= 0) e.preventDefault();
  if (e.code === 'KeyM' && nearEmporium()) enterKula();
  if (e.code === 'Space') { if (!e.repeat) jumpReq = true; jumpHeld = true; }
  if (e.code === 'KeyN' && !e.repeat) openMap();
  if (e.code === 'KeyK' && !e.repeat) openCrew();   // v2.1 Crew HQ
  if (e.code === 'KeyV' && !e.repeat) useBinoculars();
  if (e.code === 'KeyF' && !e.repeat && crb.on) swatReq = true;
  if (e.code === 'KeyB' && !e.repeat) openBag();
  if (e.code === 'KeyH' && !e.repeat) askRooster();
  if (e.code === 'KeyG' && !e.repeat && shakaFx.offer) giveShaka();   // v1.6
  if (e.code === 'KeyQ' && !e.repeat && crb.on) manaPulse();
});
window.addEventListener('keyup', function (e) {
  if (chop.on && (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter')) chopRelease(); keys[e.code] = false; if (e.code === 'Space') jumpHeld = false; });
window.addEventListener('blur', function () { jumpHeld = false; });
window.addEventListener('blur', function () { keys = {}; });
document.addEventListener('mousemove', function (e) { if (document.pointerLockElement === canvas && !cs) { yaw -= e.movementX * 0.003; pitch = clamp(pitch + e.movementY * 0.003, PITCH_MIN, PITCH_MAX); if (e.movementX || e.movementY) camIdle = 0; } });
function nearEmporium() { var p = PLACES.emporium; return dist(px, pz, p.x, p.z) < 32; }

/* ============================== INTERACTION ============================== */
var holdObj = null, prog = 0;
function findTarget() {
  var best = null, bd = 1e9, A = areaAt(px), key = actKey();
  var sw = swatTarget();
  if (sw && sw.b) return { type: 'swat', obj: sw.b, time: 0, msg: (touch.on ? 'Tap Act' : 'Press F') + ' to swat the ' + (sw.b.alpha ? 'alpha beetle ' : 'beetle ') + pips(sw.b), locked: false };
  if (sw && sw.high) return { type: 'high', obj: sw.high, time: 1, msg: 'Too high! ' + (touch.on ? 'Tap Jump' : 'Press Space') + ' to reach the beetle', locked: true };
  function consider(type, obj, x, z, r, time, msg, locked) {   // v3.5: one interact sphere; what you face wins a near tie, and the pick knows where it is
    var d = dist(px, pz, x, z); if (d >= r) return;
    var sc = d - 0.9 * Math.max(0, (Math.sin(heading) * (x - px) + Math.cos(heading) * (z - pz)) / Math.max(d, 0.01));
    if (sc < bd) { bd = sc; best = { type: type, obj: obj, time: time, msg: msg.replace('Hold F', key), locked: !!locked, x: x, z: z }; }
  }
  if (A.id === 'puna') {
    invasives.forEach(function (o) { if (o.alive) consider('invasive', o, o.x, o.z, 4.5, 1.5, 'Hold F to pull the albizia sapling'); });
    var sd = PLACES.savyStudio.door; consider('studio', PLACES.savyStudio, sd.x, sd.z, 5, 0.3, 'Hold F to enter Savy Studio');
    var md = PLACES.masonMill.door; consider('mill', PLACES.masonMill, md.x, md.z, 6, 0.3, save.mason.met ? "Hold F to use Mason's Mill" : 'Hold F to talk with Master Mason');
    var hl0 = PLACES.hulaLot;
    if (save.hula.built) consider('hulaClass', hl0, hl0.x, hl0.z, 8, 0.4, save.hula.opened && !save.lei.got ? 'Hold F to join the hula ceremony' : 'Hold F to watch the hula class');
    else if (save.hula.met) consider('hulaBuild', hl0, hl0.x, hl0.z, 8, 1.0, save.lumber >= HULA.lumber ? 'Hold F to build the hula studio with ' + HULA.lumber + ' lumber' : 'Studio lot. Bring ' + HULA.lumber + ' albizia lumber from Master Mason (' + save.lumber + '/' + HULA.lumber + ')', save.lumber < HULA.lumber);
    if (!crb.on) { var pg = PLACES.palmGuard; consider('palmGuard', pg, pg.x, pg.z, 6, 0.4, 'Hold F for Palm Guard: defend the Kaimū palms from coconut rhinoceros beetles'); }
    if (!crb.on && !save.crb.pileBagged) { var pl = PLACES.crbPile; consider('pile', pl, pl.x, pl.z, 5, 1.2, crbWon() ? 'Hold F to bag the green waste for the county green waste facility' : 'Green waste pile. Beetles breed in piles like this. Start Palm Guard at the post first.', !crbWon()); }
    plots.forEach(function (p) { if (!p.planted) consider('plot', p, p.x, p.z, 6, 1.2, carry > 0 ? 'Hold F to plant a native seedling' : 'Bare restoration plot: collect a seedling at the nursery first', carry <= 0); });
    if (carry < carryMax()) consider('nursery', NURSERY, NURSERY.x, NURSERY.z, 7, 0.8, 'Hold F to collect native seedlings');
    var rr = PLACES.readingRoom.door; consider('reading', PLACES.readingRoom, rr.x, rr.z, 6, 0.4, 'Hold F to enter the KHPA Reading Room');
    var em = PLACES.emporium.door; consider('kula', PLACES.emporium, em.x, em.z, 6, 0.4, 'Hold F to enter the Kula Mele');
    var kd = PLACES.karas.door; consider('shop', 'karas', kd.x, kd.z, 5, 0.3, 'Hold F to order at KaRas Freshly Baked');
    var g = PLACES.hiloRoad; consider('road', g, g.x, g.z, 10, 0.6, !save.story.hilo ? 'Highway 130 to Hilo. The road opens later in the story.' : save.khpaId ? 'Hold F to take the Ko Hawaiʻi Pae ʻĀina bus to Hilo' : 'Hold F to ride to Hilo with Faith (the bus needs a KHPA bus pass)', !save.story.hilo);
  } else if (A.id === 'hilo') {
    var b = PLACES.hiloBus; consider('bus', b, b.x, b.z, 6, 0.6, save.khpaId ? 'Hold F to take the bus back to Puna' : 'Hold F to ride back to Puna with Faith (the bus needs a KHPA bus pass)');
    var noId = 'The Ko Hawaiʻi Pae ʻĀina bus needs a KHPA bus pass. Get yours at the KHPA Office on Keawe St.';
    var od = PLACES.hiloOffice.door; consider('office', PLACES.hiloOffice, od.x, od.z, 6, 0.5, officeDoorText());   // v2.8: the door opens Registration & Licensing
    var gd = PLACES.goldenBar.door; consider('shop', 'golden', gd.x, gd.z, 4, 0.3, 'Hold F to order at the Golden Shot Bar');
    var b19 = PLACES.hiloBus19; consider('bus19', b19, b19.x, b19.z, 6, 0.6, save.khpaId ? 'Hold F to take the bus up Highway 19 to Honokaʻa' : noId, !save.khpaId);
    var hl = PLACES.honolii, shk = sharksPresent();
    var dark = isNight() && surfVisible() && !shk;   // v1.7: no surfing after dark
    consider('surf', hl, hl.x, hl.z, 9, 0.4, !surfVisible() ? 'Honoliʻi Beach Park. Surfers paddle out here once Chapter 2 begins.' : shk ? 'Manō in the lineup, so the water is closed. They move on once every albizia sapling in Puna is pulled (' + saplingsLeft() + ' to go).' : dark ? (NL.surf || 'Too dark to surf. Come back after sunrise.') : 'Hold F to surf Honoliʻi', !surfVisible() || shk || dark);
    var b11 = PLACES.hiloBus11; consider('bus11', b11, b11.x, b11.z, 6, 0.6, !save.khpaId ? noId : save.story.volcano ? 'Hold F to take the bus up Highway 11 to the volcano' : 'Bus to the volcano · Hwy 11. Beat Sushi in the final at Honoliʻi to open the road.', !save.story.volcano || !save.khpaId);
  } else if (A.id === 'honokaa') {
    var hb = PLACES.honBus; consider('busHilo', hb, hb.x, hb.z, 6, 0.6, 'Hold F to take the bus back to Hilo');
    var zs = PLACES.honZip, ze = PLACES.honZipEnd;
    consider('zip', zs, zs.x, zs.z, 6, 0.5, isNight() ? (NL.zip || "Zippin' Up runs from sunrise to sunset.") : save.zip.met ? "Hold F to ride Zippin' Up across the gulch" : "Hold F to meet Connor at Zippin' Up", isNight());
    consider('zipBack', ze, ze.x, ze.z, 5, 0.4, "Hold F to ride Connor's truck back to the start tower");
    var fg = PLACES.honFarm; consider('coop', fg, fg.x, fg.z, 6, 0.4, save.coop.gift ? 'Hold F to play Dramalani Chicken Run with Mamacita' : 'Hold F to meet Mamacita at the Dramalani Chicken Run');
    if (farm.mama && dist(px, pz, farm.mama.x, farm.mama.z) < 4) consider('coop', fg, farm.mama.x, farm.mama.z, 4, 0.4, 'Hold F to play Dramalani Chicken Run with Mamacita');
    var lk = PLACES.honLookout, left = Math.max(0, HONU_GOAL - save.removed.length);
    consider('honu', lk, lk.x, lk.z, 9, 0.4, honuVisible() ? 'Hold F to watch the honu in the cove' : 'Cove lookout. Honu will show up here once you pull ' + left + ' more albizia sapling' + (left === 1 ? '' : 's') + ' in Puna.', !honuVisible());
    if (honuVisible()) honu.forEach(function (t) { if (!t.swim && dist(px, pz, t.x, t.z) < 3) { bd = -1; best = { type: 'space', obj: t, time: 1, msg: 'Give honu space: stay at least 10 feet (3 m) away.', locked: true }; } });
  } else if (A.id === 'volcano') {
    var vb = PLACES.volBus; consider('volBus', vb, vb.x, vb.z, 6, 0.6, 'Hold F to take the bus back to Hilo');
    var hp2 = PLACES.volHeli; consider('heli', hp2, hp2.x, hp2.z, 10, 0.4, isNight() ? (NL.heli || 'Flights run in daylight.') : 'Hold F for a Ko Hawaiʻi Pae ʻĀina helicopter flight', isNight());
    var ob = PLACES.volObs; consider('obs', ob, ob.door.x, ob.door.z, 6, 0.4, 'Hold F to visit the Pae ʻĀina Observatory: the islands and how they formed');
    var ov = PLACES.volOverlook;
    if (save.lei.got && !save.lei.offered) consider('hookupu', ov, ov.x, ov.z, 8, 0.6, 'Hold F to offer the hoʻokupu with Mariell and Mahi');
    else consider('overlook', ov, ov.x, ov.z, 8, 0.5, eruptOn() ? (fountaining() ? 'Hold F to watch the lava fountains from behind the rail' : 'Hold F to look out: the vents are quiet between eruption episodes') : 'Hold F to look out over Halemaʻumaʻu');
  }
  ch4Consider(A, consider);   // v2.3 Chapter 4
  v25Consider(A, consider);   // v2.5 Mālama
  v26Consider(A, consider);   // v2.6 Nā Kauhale
  v27Consider(A, consider);   // v2.7 the island-chain map at each Hale Kula
  v29Consider(A, consider);   // v2.9 native seedlings and the monorail
  v30Consider(A, consider);   // v3.0 niu, māla beds, aquaponics
  bigAlbizia.forEach(function (o) {   // Puna and (v1.7) the outskirts of Hilo
    if (o.area === A.id && !o.felled && o.fall < 0) consider('bigAlbizia', o, o.x, o.z, 6, 0.6, !save.mason.met ? 'Full-grown albizia: too big to pull. Master Mason at the mill on Highway 130 in Puna can take it down safely.'
      : !masonReady() ? 'Master Mason takes down big albizia once you have full community support (trust ' + Math.round(save.trust) + '/' + trustNeed() + ')'
      : 'Hold F to call Master Mason to take down this albizia' + (o.area === 'hilo' && !save.kauhale.done ? ' (lumber for the kauhale homes)' : ''), !save.mason.met || !masonReady());
  });
  if (A.id === 'hilo' && save.kauhale.met && save.kauhale.built < KH.homes) {   // v1.7: build the next kauhale home
    var kb = kauhaleBuildPoint(save.kauhale.built);
    consider('kauhaleBuild', PLACES.kauhale, kb.x, kb.z, 6, 1.0, save.lumber >= KH.lumber ? 'Hold F to build home ' + (save.kauhale.built + 1) + ' of ' + KH.homes + ' with ' + KH.lumber + ' lumber' : 'Kauhale lot: the next home needs ' + KH.lumber + ' albizia lumber (you have ' + save.lumber + '). Call Master Mason to a big albizia.', save.lumber < KH.lumber);
  }
  if (A.id === 'puna' && (save.stewTier | 0) >= 2) findSpots.forEach(function (f) { if (!save.finds[f.id]) consider('find', f, f.x, f.z, 4, 0.4, 'Hold F to look closely at this native plant'); });   // v2.0
  if (A.id === 'puna') youngTrees.forEach(function (o) {   // v2.0: young albizia: koʻi and ʻōʻō
    if (o.alive) consider('young', o, o.x, o.z, 5, 0.25, hasChopTools() ? 'Hold F to clear this young albizia with your koʻi and ʻōʻō' : 'Young albizia: too big to pull by hand. Get a koʻi (adze) and an ʻōʻō (digging stick) at Mason\'s Mill or Kuleana Feed & Hardware.', !hasChopTools());
  });
  if (A.id === 'puna' && PLACES.coquiPost) { var cqp = PLACES.coquiPost; consider('coquiPatrol', cqp, cqp.x, cqp.z, 6, 0.4, isNight() ? 'Hold F for Coquí Patrol: catch the calling coquí before the night runs out' : 'Coquí Patrol starts after dark, when the coquí call. Rest in your Bag to skip ahead.', !isNight()); }
  frogs.forEach(function (f) { if (f.on && f.area === A.id) consider('frog', f, f.x, f.z, 3.2, 0.35, 'Hold F to catch the coquí'); });   // v1.7
  hogs.forEach(function (h) { if (h.area === A.id && (h.st === 'roam' || h.st === 'toPlot' || h.st === 'root')) { var hp = hogPrompt(h); consider(hp.type, h, h.x, h.z, 5.5, 0.2, hp.msg); } });   // v1.7; v3.0.3 Bruddah Duke
  if (A.id === 'hilo' && PLACES.feedStore && PLACES.feedStore.door) { var fd = PLACES.feedStore.door; consider('store', PLACES.feedStore, fd.x, fd.z, 6, 0.3, 'Hold F to shop at Kuleana Feed & Hardware'); }
  if (A.id === 'hilo' && save.story.step >= 11 && PLACES.kauhaleFarm) {   // v1.7 Chapter 3: the village farm and stand
    var Fm = PLACES.kauhaleFarm;
    if (!save.village.planted) consider('farmPlant', Fm, Fm.x, Fm.z, 15, 1.2, 'Hold F to plant papaya and pineapple with the kauhale families');
    else { var rc = ripeCount(); consider('harvest', Fm, Fm.x, Fm.z, 15, 1.0, rc ? 'Hold F to harvest with the kauhale families (' + rc + ' ripe)' : 'Kauhale farm: the fruit is still ripening (next in ' + nextRipe() + ' s)', !rc); }
    var Sd = PLACES.kauhaleStand; if (save.village.planted) consider('ledger', Sd, Sd.x, Sd.z, 6, 0.3, 'Hold F to open the village ledger');
  }
  hulaGroups.forEach(function (g) {   // v1.6: dance with a hula group for mana (daytime only, v1.7)
    if (g.area !== A.id || crb.on || isNight()) return; var r = hulaRest(g);
    consider('hulaGroup', g, g.x, g.z, 7.5, 0.4, r > 0 ? HL.rest + ' (' + Math.ceil(r) + ' s)' : 'Hold F to dance hula with the group: step with the ipu to fill your mana meter', r > 0);
  });
  markers.forEach(function (m) {   // v2.2: story stones
    if (m.area !== A.id) return;
    if (!loreOpen(m)) consider('lore', m, m.x, m.z, 5, 1.1, 'Hold F to brush the story stone clean');
    else consider('marker', m, m.x, m.z, 5, 0.3, 'Hold F to hear the story again: ' + m.def.title);
  });
  Object.keys(npcs).forEach(function (k) { var n = npcs[k]; if (n.area === A.id) consider('talk', n, n.x, n.z, 4.5, 0.25, 'Hold F to talk with ' + n.def.name); });
  return best;
}
function act(t) {
  if (v26Act(t)) return;   // v2.6 Nā Kauhale
  if (v27Act(t)) return;   // v2.7
  if (v28Act(t)) return;   // v2.8 KHPA Office services
  if (v29Act(t)) return;   // v2.9 Chapter 6
  if (v30Act(t)) return;   // v3.0
  if (v25Act(t)) return;   // v2.5 Mālama
  if (ch4Act(t)) return;   // v2.3 Chapter 4
  if (t.type === 'hulaGroup') { joinHula(t.obj); return; }
  if (t.type === 'kauhaleBuild') { buildKauhaleHome(); return; }
  if (t.type === 'hog' || t.type === 'hogTrap') { shooHog(t.obj); return; }   // v3.0.3: in trap mode the same hold calls Bruddah Duke
  if (t.type === 'farmPlant') { plantFarm(); return; }
  if (t.type === 'harvest') { harvestFarm(); return; }
  if (t.type === 'ledger') { openMenu('village'); return; }
  if (t.type === 'store') { openMenu('store'); return; }
  if (t.type === 'young') { startChop(t.obj); return; }
  if (t.type === 'find') { lookFind(t.obj); return; }
  if (t.type === 'coquiPatrol') { openCoqui(); return; }
  if (t.type === 'frog') { catchFrog(t.obj); return; }
  if (t.type === 'invasive') { pullSapling(t.obj); }   // v2.2: shared with Player 2
  else if (t.type === 'bigAlbizia') { callMason(t.obj); return; }
  else if (t.type === 'studio') { talk('savy'); return; }
  else if (t.type === 'mill') { talkMason(); return; }
  else if (t.type === 'hulaBuild') { if (save.lumber < HULA.lumber) return; save.lumber -= HULA.lumber; persist(); playCutscene('hulaBuild', function () { refreshHUD(); }); return; }
  else if (t.type === 'hulaClass') { if (save.hula.opened && !save.lei.got) talkHula('mariell'); else playCutscene('hulaClass'); return; }
  else if (t.type === 'hookupu') { hookupu(); return; }
  else if (t.type === 'coop') { openCoop(); return; }
  else if (t.type === 'zip') { if (!save.zip.met && npcs.connor) talkScene('connor', 'zipMeet', function () { save.zip.met = true; persist(); startZip(); }); else startZip(); return; }
  else if (t.type === 'zipBack') { zipBack(); return; }
  else if (t.type === 'heli') { openHeliMenu(); return; }
  else if (t.type === 'obs') { openObservatory(); return; }
  else if (t.type === 'bus11') { playCutscene('toVolcano', storyTick); return; }
  else if (t.type === 'volBus') { playCutscene('toHiloFrom11'); return; }
  else if (t.type === 'overlook') {
    if (save.story.step === 9 && save.lei.offered) playCutscene('volcanoOverlook');
    else playShots([{ cam: { at: 'volOverlook', from: [0, 6, -6], to: [0, 9, 3], look: [-24, eruptOn() ? -20 : -40, 150], dur: 4 }, title: eruptOn() && fountaining() ? 'Lava fountains' : 'At the overlook', sub: 'Looking into the crater, with respect', wait: 3.6 }], save.story.step === 9 && !save.lei.got ? function () { roosterSay(RT.emptyHanded, true); } : null, null, 'view');
    return;
  }
  else if (t.type === 'plot') { if (carry <= 0) return; t.obj.planted = true; t.obj.sap.visible = true; t.obj.growth = 0; carry--; save.planted.push(t.obj.id); save.coins += 10; toast('Planted! +10 KC'); }
  else if (t.type === 'nursery') { carry = carryMax(); carryKind = null; toast('Seedlings collected'); }
  else if (t.type === 'marker') { openMarkerStory(t.obj); return; }   // v2.2: the story viewer
  else if (t.type === 'lore') { uncoverStone(t.obj); return; }
  else if (t.type === 'talk') { talk(t.obj.id); return; }
  else if (t.type === 'palmGuard') { openPalmGuardMenu(); return; }
  else if (t.type === 'pile') {
    var firstBag = !save.crb.bagged; save.crb.pileBagged = true; save.crb.bagged = true;
    if (firstBag) { save.coins += 5; toast('Green waste bagged! +5 KC'); } else toast('Green waste bagged');
    if (save.story.step === 1 && save.story.kupunaAsk) setTimeout(function () { toast('Go tell the kupuna'); }, 2300);
    if (!save.notes.crb) pendingNote = 'crb';
  }
  else if (t.type === 'reading') { openReading(); return; }
  else if (t.type === 'kula') { enterKula(); return; }
  else if (t.type === 'shop') { openShop(t.obj); return; }
  else if (t.type === 'road') { playCutscene(save.khpaId ? 'toHilo' : 'toHiloFaith', function () { if (save.story.step === 3) setStep(4); }); return; }   // v1.7: no ID, ride with Faith
  else if (t.type === 'bus') { playCutscene(save.khpaId ? 'toPuna' : 'toPunaFaith'); return; }
  else if (t.type === 'bus19') { playCutscene('toHonokaa'); return; }
  else if (t.type === 'busHilo') { playCutscene('toHiloFrom19'); return; }
  else if (t.type === 'honu' || t.type === 'surf') {
    var first = !save.sights[t.type]; save.sights[t.type] = true;
    if (t.type === 'surf' && !first) { openSurf(); return; }
    playCutscene(t.type === 'honu' ? 'honu' : 'honolii', function () {
      if (first) { save.coins += 15; save.trust = clamp(save.trust + 5, 0, 100); persist(); refreshHUD(); toast((t.type === 'honu' ? 'First honu sighting' : 'First look at the surf') + '! +15 KC'); }
      if (t.type === 'surf') setTimeout(openSurf, first ? 900 : 0);
    });
    return;
  }
  else if (t.type === 'office') {
    enterOffice(); return;   // v3.4: walk into the KHPA Office (the counter inside does what the door used to)
    if (save.story.step === 5) playCutscene('hiloOffice', function () { setStep(6); setTimeout(function () { toast('Surfers are out at Honoliʻi'); }, 2400); });
    else if (ch2Past()) openMenu('khpa');   // v2.8: Registration & Licensing, certificates, the Treasury window
    else if (save.ch4.mower || (save.silver | 0) > 0) openMenu('biz');
    else toast(save.story.step > 5 ? 'More KHPA services open after Chapter 2. Chapter 2 is out on the water: the manō at Honoliʻi.' : save.story.step === 4 ? 'JAH Run is waving you over at the Golden Shot Bar first.' : 'The KHPA Office on Keawe St.');
    return;
  }
  persist(); refreshHUD(); checkQuests();
}
function zoneName(x, z) {
  var z5 = v29Zone(x, z) || v26Zone(x, z) || v25Zone(x, z); if (z5) return z5;   // v2.5, v2.6, v2.9
  var A = areaAt(x);
  if (A.id === 'kalae') return kalZone(x, z);   // v2.3
  if (A.id === 'volcano') {
    var vr = dist(x - VOL_OX, z, VOL_C.x, VOL_C.z);
    if (dist(x, z, PLACES.volOverlook.x, PLACES.volOverlook.z) < 20) return 'Kīlauea · Overlook';
    if (dist(x, z, PLACES.volBus.x, PLACES.volBus.z) < 20) return 'Kīlauea · Bus stop';
    if (dist(x, z, PLACES.volHeli.x, PLACES.volHeli.z) < 18) return 'Kīlauea · Helipad';
    if (dist(x, z, PLACES.volObs.x, PLACES.volObs.z) < 26) return 'Kīlauea · Pae ʻĀina Observatory';
    if (dist(x, z, PLACES.volSteam.x, PLACES.volSteam.z) < 22) return 'Kīlauea · Steam vents';
    return vr < VOL_R + 30 ? 'Kīlauea · Crater rim' : 'Kīlauea · ʻŌhiʻa forest';
  }
  if (A.id === 'honokaa') {
    var hx = x - HON_OX, hd = z - cliffZ(hx);
    if (hd < 0) return 'Hāmākua Coast · ocean';
    if (Math.abs(hx - COVE_X) < 40 && hd < 30) return 'Honokaʻa · Cove';
    if (dist(x, z, PLACES.honLookout.x, PLACES.honLookout.z) < 22) return 'Honokaʻa · Lookout';
    if (Math.abs(hx - FARM_L.x) < FARM_W / 2 + 8 && Math.abs(z - FARM_L.z) < FARM_D / 2 + 8) return 'Honokaʻa · Dramalani Chicken Run';
    if (dist(x, z, PLACES.honZip.x, PLACES.honZip.z) < 16 || dist(x, z, PLACES.honZipEnd.x, PLACES.honZipEnd.z) < 16) return "Honokaʻa · Zippin' Up";
    if (Math.abs(hx - GUL.x) < 30 && z < GUL.wf + 6 && z > GUL.wf - 40) return 'Honokaʻa · The falls';
    if (Math.abs(hx - GUL.x) < 30 && z < GUL.wf) return 'Honokaʻa · The gulch';
    if (Math.abs(z - 40) < 26 && hx > -160 && hx < 170) return 'Honokaʻa · Māmane St';
    return 'Honokaʻa · Hāmākua Coast';
  }
  if (A.id === 'hilo') {
    var lx = x - HILO_OX, d = z - bayZ(lx);
    if (dist(x, z, PLACES.honolii.x, PLACES.honolii.z) < 40) return 'Hilo · Honoliʻi';
    if (dist(x, z, PLACES.hiloBus11.x, PLACES.hiloBus11.z) < 10) return 'Hilo · Highway 11 bus';
    if (dist(lx, z, MOKUOLA_L.x, MOKUOLA_L.z) < 20) return 'Hilo · Mokuola';
    if (dist(x, z, PLACES.kamStatue.x, PLACES.kamStatue.z) < 26) return 'Hilo · Wailoa · Kamehameha I statue';
    if (Math.abs(lx - riverX(z)) < 22 && d > -5) return 'Hilo · Wailuku River';
    if (Math.abs(lx + 10) < 9 && d > 0 && d < 32) return 'Hilo · Bayfront · Golden Shot Bar';
    if (lx > -150 && lx < 70 && d > 0 && d < 32) return 'Hilo · Bayfront';
    if (dist(x, z, PLACES.kinsLei.x, PLACES.kinsLei.z) < 22) return 'Hilo · Keawe St · Kins Lei Gymnastics';
    if (lx > -150 && lx < 30 && d >= 32 && d < 64) return 'Hilo · Keawe St';
    if (lx > 100 && d < 50) return 'Hilo · Banyan Drive';
    return groundY(x, z) < 0.8 ? 'Hilo Bay' : 'Hilo';
  }
  if (dist(x, z, PLACES.kaimu.x, PLACES.kaimu.z) < 45) return 'Kalapana · Kaimū';
  if (dist(x, z, PLACES.karas.x, PLACES.karas.z) < 20) return 'Black Sands · KaRas Freshly Baked';
  if (dist(x, z, PLACES.savyStudio.x, PLACES.savyStudio.z) < 16) return 'Puna St · Savy Studio';
  if (dist(x, z, PLACES.masonMill.x, PLACES.masonMill.z) < 22) return "Highway 130 · Mason's Mill";
  if (dist(x, z, PLACES.hulaLot.x, PLACES.hulaLot.z) < 22) return 'Puna coast · ' + (save.hula.built ? 'Hula studio' : 'Hula studio lot');
  if (Math.abs(x + 108) < 22 && z > -60 && z < 90) return 'Puna · Puna St';
  if (dist(x, z, HUB.x, HUB.z) < 75) return 'Puna · Trading Post';
  var h = rawH(x, z); if (h < 0.8) return 'Ocean'; if (isLava(x, z)) return 'Puna · Lava field'; if (h < 3) return 'Puna · Coast'; return 'Puna · Forest';
}

/* ============================== LOOP ============================== */
function animateWorld(dt) {
  var tt = performance.now() * 0.001;
  plots.forEach(function (p) {
    if (!p.planted) return; p.growth = Math.min(1, p.growth + dt / 40);
    var k = 0.3 + 1.4 * p.growth; p.sap.scale.set(k, k, k); p.disk.material.color.setRGB(0.42 - 0.22 * p.growth, 0.35 + 0.15 * p.growth, 0.28 - 0.08 * p.growth);
  });
  markers.forEach(function (m) { m.cap.rotation.y = tt * 1.5; }); loreDraw(tt);
  Object.keys(npcs).forEach(function (k) {
    var n = npcs[k], near = dist(px, pz, n.x, n.z) < 12;
    if (!cs && near) n.face = angLerp(n.face, Math.atan2(px - n.x, pz - n.z), Math.min(1, dt * 4));
    else if (!cs) n.face = angLerp(n.face, n.home, Math.min(1, dt * 2));
    n.g.rotation.y = n.face;
    if (n.shakaT > 0) { n.shakaT -= dt; if (n.shakaT <= 0) n.shakaT = 0; }
    if (n.rig && (Math.abs(n.x - px) < 260 && Math.abs(n.z - pz) < 260 || (cs && cs.npc === n))) n.rig.update(dt, { speed: 0, hula: !!n.dance, clock: tt, shaka: n.shakaT > 0 && n.shakaT < 1.8 });   // v3.6: far ones rest
    n.bang.visible = needsTalk(k) && !cs; n.bang.position.y = 5.7 + Math.sin(tt * 3) * 0.2;
  });
  var outdoors = !indoors();   // v3.6: indoors the island's scenery animation rests (the clock, crops and story keep going)
  applySky(); animateEruption(tt, dt, 1 - dn.k); if (outdoors) { farEruptTick(tt, 1 - dn.k); shaftTick(tt); } WIND.value = tt;   // v1.7 / v1.9
  if (outdoors) { animateWildlife(tt); animateFalls(tt); animatePlume(tt); } animateFarm(tt); animateHula(tt, dt); animateManaSpread(tt, dt);
  crbDraw(tt, dt); manaFxTick(dt); shakaDraw(tt); kauhaleTick(dt); drawFarm(tt); headlampTick();
  bigAlbizia.forEach(function (t) { if (t.fall >= 0 && t.fall < 1 && !t.felled) { t.fall = Math.min(1, t.fall + dt / 1.8); t.g.rotation.x = t.fall * t.fall * 1.5; } });
  if (volcanoInView() || (cs && cs.id && /olcano/.test(cs.id))) {
    steam.forEach(function (q) { var k = (tt * 0.22 + q.ph) % 1, sz = (q.big ? 10 : 3) * (0.5 + k); q.s.position.set(q.x, q.y0 + k * (q.big ? 30 : 9), q.z); q.s.scale.set(sz, sz, 1); q.s.material.opacity = 0.55 * (1 - k); });
    if (lavaLake) { var gl = 0.75 + Math.sin(tt * 1.7) * 0.15; lavaLake.material.color.setRGB(1, 0.35 * gl, 0.12 * gl); }
  }
  if (save.hula.built) hula.students.forEach(function (f, i) { f.rotation.z = Math.sin(tt * 2.2 + i * 0.8) * 0.12; f.position.y = 0.3 + Math.abs(Math.sin(tt * 2.2 + i * 0.8)) * 0.08; });
  roosterDraw(tt);
  var t = targetPos();
  beacon.visible = !!t && (!cs || cs.id === 'beat') && areaAt(t.x) === areaAt(px);   // v3.5: the beat looks toward it
  if (beacon.visible) beacon.position.set(t.x, groundY(t.x, t.z) + 35, t.z);
}
var hudTimer = 0;
var stuckT = 0;
function update(dt, realDt) {
  if (blocked()) return;
  if (hOff <= 0.01 && !walkable(px, pz)) { stuckT += dt; if (stuckT > 0.25) { var fs = freeSpot(px, pz); px = fs.x; pz = fs.z; stuckT = 0; placePlayer(); } } else stuckT = 0;   // inside a bus, a statue or a wall: step out
  var arrowsCam = !(p2.on && p2.src === 'kbd');   // v2.2: Player 2 on the keyboard uses the arrows
  if (arrowsCam && keys.ArrowLeft) yaw += 1.8 * dt; if (arrowsCam && keys.ArrowRight) yaw -= 1.8 * dt;
  if (arrowsCam && (keys.ArrowLeft || keys.ArrowRight || keys.ArrowUp || keys.ArrowDown)) camIdle = 0;
  if (arrowsCam && keys.ArrowUp) pitch = clamp(pitch - 1.2 * dt, PITCH_MIN, PITCH_MAX); if (arrowsCam && keys.ArrowDown) pitch = clamp(pitch + 1.2 * dt, PITCH_MIN, PITCH_MAX);
  var f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + touch.mz + pad.mz, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + touch.mx + pad.mx;   // v2.2 + gamepad
  var mag = Math.min(1, Math.hypot(f, s));
  if (mag > 0.15) {
    var fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx, mx = fx * f + rx * s, mz = fz * f + rz * s, len = Math.hypot(mx, mz); mx /= len; mz /= len;
    var sp = ((keys.ShiftLeft || keys.ShiftRight || touch.run || pad.run) && aiCanRun() ? 20 : 11) * mag * speedMult() * aiWalk(), nx = px + mx * sp * dt, nz = pz + mz * sp * dt;
    if (walkable(nx, pz)) px = nx; if (walkable(px, nz)) pz = nz; heading = Math.atan2(mx, mz);
  }
  // Jump: Space or the Jump button. Power-ups raise the jump.
  if ((jumpReq || jumpHeld) && hOff <= 0.001 && vy <= 0) vy = JUMP_V * jumpMult();
  jumpReq = false;
  if (hOff > 0 || vy > 0) { hOff += vy * dt; vy -= GRAV * dt; if (hOff <= 0) { hOff = 0; vy = 0; } }
  Object.keys(buffs).forEach(function (k) { if (buffs[k] > 0) buffs[k] = Math.max(0, buffs[k] - realDt); });
  placePlayer();
  crbUpdate(dt);
  roosterUpdate(dt);
  hogUpdate(dt, performance.now() * 0.001); frogTick(dt); birdTick(dt, performance.now() * 0.001);
  anim.swing = crb.swing > 0;
  anim.speed = mag > 0.15 ? mag : 0; anim.run = !!(keys.ShiftLeft || keys.ShiftRight || touch.run || pad.run) && aiCanRun(); anim.air = hOff > 0.05;
  // v3.5 auto-follow: sprinting or riding the mower with the camera left alone for a second, the boom drifts in behind you
  camIdle += dt;
  if (mag > 0.15 && (anim.run || (mow && mow.on)) && camIdle > 1 && !p2.on) {
    var kf = (mow && mow.on ? 1 : 0.7) * Math.min(1, (camIdle - 1) * 2);
    yaw = angLerp(yaw, heading + Math.PI, 1 - Math.exp(-dt * kf)); pitch += (0.32 - pitch) * (1 - Math.exp(-dt * 0.8));
  }

  // Interaction
  var t = findTarget(), prompt = t ? t.msg : '';
  if (t && t.type === 'swat') { prog = 0; holdObj = null; if ((keys.KeyF || keys.KeyE || touch.act || pad.act || swatReq) && crb.cd <= 0) swat(t.obj); }
  else if (t && !t.locked && (keys.KeyF || keys.KeyE || touch.act || pad.act)) {
    if (holdObj !== t.obj) { holdObj = t.obj; prog = 0; }
    var quick = t.type === 'invasive' || t.type === 'plot' || t.type === 'nursery';
    prog += realDt / t.time * (quick ? gatherMult() : 1) * aiWork();   // v3.0: slower hands when pōloli   // real time, so slow devices are not penalised
    if (t.x != null && !pulling35(t)) approachTick(t, dt, Math.min(1, prog));   // v3.5
    if (prog >= 1) { prog = 0; holdObj = null; keys.KeyF = false; keys.KeyE = false; touch.act = false; act(t); }
  } else { prog = 0; holdObj = null; }
  swatReq = false;
  var pulling = prog > 0 && t && t.type === 'invasive';   // v1.9: the pull
  anim.act = prog > 0 && t && (t.type === 'plot' || t.type === 'nursery'); anim.pull = pulling; anim.strain = pulling ? Math.min(1, prog * 1.3) : 0;
  if (pulling) { heading = angLerp(heading, Math.atan2(t.obj.x - px, t.obj.z - pz), Math.min(1, dt * 10)); sapStrain(t.obj, prog, performance.now() * 0.001); if (Math.random() < prog * 0.25) burst(t.obj.x, groundY(t.obj.x, t.obj.z), t.obj.z, 1); }
  if (juice.lastSap && (!pulling || juice.lastSap !== t.obj)) sapRelax(juice.lastSap); juice.lastSap = pulling ? t.obj : null;
  if (STORY && save.story.step === 4 && npcs.jahrun && areaAt(px) === AREAS.hilo && dist(px, pz, npcs.jahrun.x, npcs.jahrun.z) < 14) { talkScene('jahrun', 'jahrun', function () { setStep(5); }); return; }
  var em = nearEmporium();
  if (!prompt && em) prompt = touch.on ? 'Tap Mele for the Kula Mele games' : 'Press M for the Kula Mele games';
  $('t-mele').style.display = em ? 'block' : 'none';
  setActButton(t);   // v1.9: one action button whose word changes with what you're next to
  $('prompt').style.display = prompt && !cs ? 'block' : 'none'; $('prompt').textContent = prompt;
  var flt = floatPrompt(t, prog); $('prompt').classList.toggle('ghost', !!(flt && t && prompt === t.msg));   // v3.5: the floating prompt carries it
  $('prog').style.display = prog > 0 ? 'block' : 'none'; $('prog').firstChild.style.width = (prog * 100) + '%';

  hudTimer += dt; if (hudTimer > 0.25) { roosterWatch(hudTimer); hudTimer = 0; refreshHUD(); $('loc').textContent = zoneName(px, pz); storyTick(); stewTick(); crewCheck(); loreTick(); }

  ringsTick(dt); if (cs || blocked()) return;   // v3.5 mission rings (may start a beat)
  missionTick(dt); doorsTick(); if (cs || blocked()) return;   // v3.6 missions and door markers
  p2Tick(dt);   // v2.2 Player 2
  // Camera follows Iziah (with Player 2: the point between them, pulled back to keep both in view)
  var tx = px, tz = pz, dstc = 9;
  if (p2.on) { tx = (px + p2.x) / 2; tz = (pz + p2.z) / 2; dstc = clamp(9 + dist(px, pz, p2.x, p2.z) * 0.6, 9, 32); }
  springCam(dt, tx, tz, dstc);   // v3.5 spring arm (was: a 2D wall check and a look-down view indoors)
}

var last = performance.now();
/* v2.3.1: the frame loop asks for the next frame first and runs each part on its own, so one bad frame or one broken part
   can never freeze the whole game. Anything that goes wrong is kept for the "Something glitched" chip (see GLITCHES). */
function loop(now) {
  requestAnimationFrame(loop);
  var realDt = Math.min(0.5, (now - last) / 1000), dt = Math.min(0.05, realDt), sdt = Math.min(0.1, realDt); last = now;
  if (window.MoaFight && window.MoaFight.isOpen()) { guard('crew room', function () { roomTick(sdt); }); return; }   // v3.2: the world waits while you fight (Moa Fight draws its own scene)
  if (gamePaused) { guard('input', function () { padPoll(realDt); }); guard('crew room', function () { roomTick(sdt); }); guard('render', function () { glowRender(0); }); return; }   // v2.7: paused
  guard('input', function () { padPoll(realDt); renderBinds(); fbTick(realDt); });   // v2.2 gamepad, the key prompt strip, play time for the feedback card
  guard('crew room', function () { roomTick(sdt); });
  guard('v2.3 world', function () { kinsTick(sdt); manaPeakCheck(); manaGlowTick(sdt); mowTick(sdt); ch4WorldTick(sdt); });
  guard('v2.5 world', function () { v25Tick(sdt); v28Tick(); v29Tick(sdt); v30Tick(sdt); });
  guard('world', function () { envTick(realDt); animateWorld(dt); missionAssetsTick(realDt); });   // v3.6
  guard('play', function () { if (cs) stepCutscene(realDt); else if (RAIL.on) railTick(realDt); else if (zip.on) zipUpdate(dt, realDt); else if (DRV.on) drvUpdate(dt, realDt); else if (heli.on) heliUpdate(dt, realDt); else if (hd.on) hulaUpdate(dt, realDt); else if (chop.on) { chopTick(realDt); } else update(dt, realDt); });
  guard('clock', function () { if (!cs && !blocked() && !hd.on && !chop.on) { tickClock(realDt); farmTick(realDt); eruptRunTick(realDt); } });   // v1.7: the clock runs while you play, not in scenes or menus
  guard('player', function () {
    chopSwing = Math.max(0, chopSwing - realDt);
    var ist = chop.on ? { speed: 0, swing: chopSwing > 0, pull: chop.phase === 'lever', strain: chop.held ? chop.press : 0 } : cs || hd.on ? { speed: 0, hula: hd.on || !!cs.dance, clock: now * 0.001 } : zip.on ? { speed: 0, hang: true } : blocked() ? { speed: 0, dance: !!((window.KulaMele && window.KulaMele.isPlaying()) || (window.HonoliiSurf && window.HonoliiSurf.isPlaying())) } : anim;
    ist.shaka = !cs && !zip.on && shakaFx.me > 0; shakaTick(realDt);
    camFrame++; var mv = Math.hypot(px - pvLast.x, pz - pvLast.z); pvLast.x = px; pvLast.z = pz;   // v3.5 velocity-matched gait + foot IK
    pvel += ((dt > 0 && mv < 3 ? mv / dt : 0) - pvel) * Math.min(1, dt * 15);
    ist.v = zip.on || heli.on || (typeof RAIL !== 'undefined' && RAIL && RAIL.on) ? 0 : pvel; ist.ground = rigGround(px, pz, heading);
    if (iziah) iziah.update(dt, ist);
  });
  guard('hud', function () {
    wpTick(realDt); lookTick(realDt); labelTick(); ringsDraw(realDt);
    if (IPR.shown && (cs || blocked() || zip.on || heli.on || hd.on || chop.on)) floatPrompt(null, 0);   // v3.5
    if (rsayT > 0) { rsayT -= realDt; if (rsayT <= 0 || cs) { rsayT = 0; $('rsay').hidden = true; } }
    if (pendingDone && !cs && !blocked()) { pendingDone = false; openOverlay('done'); }
    else if (pendingNote && !cs && !blocked()) { var nid = pendingNote; pendingNote = null; openNote(nid); }
    else if (pendingScene && !cs && !blocked()) { var psc = pendingScene; pendingScene = null; playCutscene(psc, storyTick); }
  });
  guard('effects', function () { fxTick(realDt); ambTick(realDt); });
  guard('render', function () {
    var kick = juice.shake > 0 ? juice.shake * 0.5 : 0; if (kick) { camera.position.x += (Math.random() - 0.5) * kick; camera.position.y += (Math.random() - 0.5) * kick; }   // v1.9 camera kick
  });   // (the camera is placed afresh every frame, so the kick never accumulates)
  guard('minimap', drawMinimap); guard('cull', cullTick);   // v3.6: each in its own guard, so nothing can stop the frame being drawn
  guard('hooks', function () { for (var hi = 0; hi < FRAME_HOOKS.length; hi++) FRAME_HOOKS[hi](realDt); });   // v3.7: per-frame hooks from system modules (e.g. the wardrobe preview camera)
  guard('draw', function () { glowRender(realDt); });   // the frame (with bloom when Glow is on)
  if (glLost && performance.now() - glLost > 4000 && $('glfail').hidden) $('glfail').hidden = false;
}
// Initial camera so the title screen has a view behind it
setCam(px + 8, groundY(px, pz) + 6, pz + 12, px, groundY(px, pz) + 2, pz);
refreshHUD();
requestAnimationFrame(loop);
setTimeout(function () { guard('compile', function () { renderer.compile(scene, camera); }); }, 400);   // v2.3.1: build the shaders behind the title screen

/* ============================== DEBUG HOOK (?debug only) ============================== */
// Used by automated tests and developers; not exposed in normal play.
if (/[?&]debug\b/.test(location.search)) {
  window.__puna = {
    save: save, invasives: invasives, plots: plots, markers: markers, NURSERY: NURSERY, HUB: HUB, PLACES: PLACES, npcs: npcs, touch: touch,
    tp: function (x, z) { px = x; pz = z; placePlayer(); }, pos: function () { return { x: px, z: pz, yaw: yaw, heading: heading, area: areaAt(px).id }; },
    carry: function () { return carry; }, paused: function () { return !!cs || blocked(); }, indicators: indicators,
    cs: function () { if (!cs) return null; var s = cs.shots[cs.i] || {}; return { id: cs.id, i: cs.i, n: cs.shots.length, who: s.who, text: s.text || '', title: s.title || '' }; },
    advance: advanceCutscene, skip: skipCutscene, cam: function () { return { pos: camPos, look: camLook }; },
    R9: R9, V9: V9, RAIL: function () { return RAIL; }, v29Meet: v29Meet, v29Plant: v29Plant, v29Built: v29Built, railRide: railRide, ch6Objective: ch6Objective, carryInfo: function () { return [carry, carryKind]; }, topAt: topAt,
    msgLog: msgLog, toast: toast, camD: function () { return camD; }, KINS: KINS, kinsInside: kinsInside, motorMower: motorMower, svcBuy: svcBuy, openCert: openCert, certList: certList, popoStop: popoStop, popo: popo, popoAloha: popoAloha, bizAfterWork: bizAfterWork, silverExchange: silverExchange, walletLine: walletLine, openGym: openGym, V28: V28, SKY27: SKY27, artPlaced: artPlaced, mapBoards: mapBoards, rainNow: rainNow, OCEAN: OCEAN, RIPPLE: function () { return RIPPLE; }, BLOB: BLOB, setPaused: setPaused, isPaused: function () { return gamePaused; }, openLog: openLog, replayScene: replayScene, backCutscene: backCutscene, sceneKeys: sceneKeys,
    roadDist: function (x, z) { var m = 1e9; roadLines.forEach(function (l) { if (Math.abs(l[0][0] - x) < 1200) m = Math.min(m, distToLine(x, z, l) - (l.w || 6) / 2); }); return m; }, hulaGroups: hulaGroups,
    walkable: walkable, groundY: groundY, target: function () { var t = findTarget(); return t ? { type: t.type, msg: t.msg, locked: t.locked } : null; },
    objective: objective, zone: function () { return zoneName(px, pz); }, colliders: colliders,
    honu: honu, surf: surf, honuVisible: honuVisible, surfVisible: surfVisible,
    crb: crb, palms: kaimuPalms, bigAlbizia: bigAlbizia, startPalmGuard: startPalmGuard, openPalmGuardMenu: openPalmGuardMenu, swatTarget: swatTarget, chest: crbChest, openNote: openNote,
    rooster: rooster, roosterHint: roosterHint, roosterSay: roosterSay, sharksPresent: sharksPresent, saplingsLeft: saplingsLeft, mano: mano, openSurf: openSurf, surfResult: surfResult,
    storyTick: storyTick, setStep: setStep, openMenu: openMenu, wearing: wearing, perk: perk, applyOutfit: applyOutfit, extraBoards: extraBoards, missions: missions, hula: hula,
    say: say, stopPalmGuard: stopPalmGuard, openFeedback: openFeedback, fbText: fbText, yaw: function () { return yaw; }, setYaw: function (v) { yaw = v; }, p2: p2, p2Join: p2Join, p2Leave: p2Leave, p2Start: p2Start, invasives2: function () { return invasives; }, inputMode: function () { return inputMode; }, setInputMode: setInputMode, pad: pad, CTL: CTL, bindCtx: bindCtx, openMarkerStory: openMarkerStory, openDocStory: openDocStory, uncoverStone: uncoverStone, loreHint: loreHint, voiceText: voiceText, hawSay: hawSay, spoken: spoken, lore: lore, loreNext: loreNext, closeLore: closeLore, crewXP: crewXP, crewRank: crewRank, crewBadge: crewBadge, saveCode: saveCode, makeSaveCode: makeSaveCode, readSaveCode: readSaveCode, openCrew: openCrew, crewReport: crewReport, looksPersonal: looksPersonal, speedMult: speedMult, jumpMult: jumpMult, playCutscene: playCutscene, manoExit: manoExit, birds: birds, ambience: ambience, findSpots: findSpots, stewTierNow: stewTierNow, stewTick: stewTick, stewLine: stewLine, lookFind: lookFind, albiziaClearScene: albiziaClearScene, indicators: indicators, youngTrees: youngTrees, chop: chop, startChop: startChop, chopPress: chopPress, chopRelease: chopRelease, chopMarker: chopMarker, chopZone: chopZone, endChop: endChop, punaForest: punaForest, shafts: shafts, FOREST_POS: FOREST_POS, WIND: WIND, windCompile: windCompile, wetCompile: wetCompile, fx: juice, burst: burst, popSapling: popSapling, anim: anim, eRun: eRun, startEruptRun: startEruptRun, farErupt: farErupt, eruptionScene: eruptionScene, buyShots: buyShots, tradeOlena: tradeOlena, villageBoost: villageBoost, frogs: frogs, frogTick: frogTick, catchFrog: catchFrog, openCoqui: openCoqui, coquiResult: coquiResult, hd: hd, farm3: farm3, buyTool: buyTool, buyStart: buyStart, buyFeed: buyFeed, STORE: STORE, carryMax: carryMax, headLight: headLight, plantFarm: plantFarm, harvestFarm: harvestFarm, buildProject: buildProject, nextProject: nextProject, ripeCount: ripeCount, VC: VC, openMenu: openMenu, giveToFund: giveToFund, hulaHit: hulaHit, endHulaDance: endHulaDance, startHulaDance: startHulaDance, talk: talk, act: act, hogs: hogs, hogUpdate: hogUpdate, shooHog: shooHog, isNight: isNight, dn: dn, restUntil: restUntil, tickClock: tickClock, applySky: applySky, clockText: clockText,
    erupt: erupt, eruptOn: eruptOn, fountaining: fountaining, kauhaleG: kauhaleG, buildKauhaleHome: buildKauhaleHome, KH: KH, masonReady: masonReady, palmGuardWin: palmGuardWin, crbWon: crbWon, pending: function () { return { note: pendingNote, scene: pendingScene }; }, hulaGroups: hulaGroups, joinHula: joinHula, hulaRest: hulaRest, MANA: MANA, manaPulse: manaPulse, offerShaka: offerShaka, giveShaka: giveShaka, shakaFx: shakaFx, renderMana: renderMana,
    callMason: callMason, hookupu: hookupu, applyLei: applyLei, csDance: function () { return !!(cs && cs.dance); }, VOL: { ox: VOL_OX, c: VOL_C, r: VOL_R }, steam: steam,
    openMap: openMap, renderMap: renderMap, setWaypoint: setWaypoint, clearWaypoint: clearWaypoint, wpHint: wpHint, useBinoculars: useBinoculars, look: look, lookThings: lookThings, relDir: relDir,
    jumpHeld: function (v) { if (v !== undefined) jumpHeld = v; return jumpHeld; }, vy: function () { return vy; },
    openObservatory: openObservatory, obsShow: obsShow, OBS: OBS,
    heli: heli, HELI: HELI, heliG: heliG, player: player, freeSpot: freeSpot, runAction: runAction, startHeli: startHeli, heliUpdate: heliUpdate, endHeli: endHeli, openHeliMenu: openHeliMenu, startPalaceFlight: startPalaceFlight, PLUME: PLUME, heliRoute: heliRoute,
    colliders: colliders, AREAS: AREAS, areaAt: areaAt, playCutscene: playCutscene,
    zip: zip, ZIPL: ZIPL, GUL: GUL, meshY: meshY, LABELS: LABELS, labelTick: labelTick, startZip: startZip, zipUpdate: zipUpdate, takeSelfie: takeSelfie, selfieScore: selfieScore, zipAt: zipAt, endZip: endZip, zipBack: zipBack, showSelfie: showSelfie,
    farm: farm, openCoop: openCoop, coopResult: coopResult, applyRainbowTail: applyRainbowTail, coopOpen: coopOpen,
    buffs: buffs, hOff: function () { return hOff; }, speedMult: speedMult, jumpMult: jumpMult, gatherMult: gatherMult, jump: function () { jumpReq = true; },
    lawns: lawns, mow: mow, KAL: KAL, ch4Sites: ch4Sites, feedDigester: feedDigester, ch4Stage: ch4Stage, ch4Objective: ch4Objective, kalSplit: kalSplit, lawnCut: lawnCut, mowTick: mowTick, talkKalani: talkKalani, kalH: kalH, KAL_OX: KAL_OX, kalZone: kalZone,
    manaTier: manaTier, manaGlow: manaGlow, manaGlowTick: manaGlowTick, animateManaSpread: animateManaSpread, manaPeakCheck: manaPeakCheck,
    quietRooster: function () { lastHintAt = -1e9; rq.last = -1e9; rq.keyT = {}; }, rq: rq, rv: rv, rStyle: rStyle, roosterQuip: roosterQuip, roosterEvent: roosterEvent, openRoosterStory: openRoosterStory, askRooster: askRooster, storyById: storyById, roosterContext: roosterContext, roosterPalace: roosterPalace, rooster: rooster, offerOpen: offerOpen,
    glitches: glitches, reportError: reportError, guard: guard, glLostAt: function (t) { glLost = t; },
    openKins: openKins, kinsResult: kinsResult, talkKins: talkKins, kinsKeiki: kinsKeiki, kinsTick: kinsTick,
    room: room, roomJoin: roomJoin, roomLeave: roomLeave, roomEmote: roomEmote, roomPresence: roomPresence, roomMessage: roomMessage, renderRoom: renderRoom, roomKick: roomKick
  };
  Object.keys(v25dbg).forEach(function (k) { window.__puna[k] = v25dbg[k]; });   // v2.5
  DEBUG_EXTRA.forEach(function (o) { Object.assign(window.__puna, o); });   // v3.7: hooks from the system modules
  Object.assign(window.__puna, {   // v3.5 feel: camera, gait, prompt, rings, beats
    cam35: function () { return { x: camPos.x, y: camPos.y, z: camPos.z, lx: camLook.x, ly: camLook.y, lz: camLook.z, len: camD, want: camWant, yaw: camYaw, pitch: camPitch, idle: camIdle, ceil: camCeil(), blend: !!camBlend, lift: camLift, aim: camAim, tilt: camTilt }; },
    camBlocked: function (x, y, z) { return camBlocked(x, y, z, camCeil()); }, setPitch: function (v) { pitch = v; }, setHeading: function (v) { heading = v; }, camIdle: function (v) { if (v != null) camIdle = v; return camIdle; },
    gait: function () { return iziah && iziah.gait ? iziah.gait() : null; }, pvel: function () { return pvel; },
    iprompt: function () { var el = $('iprompt'); return { shown: IPR.shown, text: el ? el.querySelector('.it').textContent : '', key: el ? el.querySelector('.ik b').textContent : '', cls: el ? el.className : '', ghost: $('prompt').classList.contains('ghost') }; },
    rings: function () { ringsInit(); return { list: RINGS.list.map(function (r) { return { id: r.def.id, x: r.x, z: r.z, area: r.area, live: !!r.live, cool: r.cool }; }), story: { on: RINGS.story.on, x: RINGS.story.x, z: RINGS.story.z, key: RINGS.story.key, npcOn: !!RINGS.story.npcOn }, done: save.v35.rings }; },
    objKey: function () { return objKey.apply(null, arguments); }, objectiveBeat: function () { return objectiveBeat.apply(null, arguments); }, beats: function (v) { if (v != null) save.v35.beats = !!v; return save.v35.beats; }, ringBeat: function () { return ringBeat.apply(null, arguments); }, ringsTick: function () { return ringsTick.apply(null, arguments); },
    setPos: function (x, z) { px = x; pz = z; placePlayer(); }, colliders: function () { return colliders; }
  });
  Object.assign(window.__puna, { cloud: cloud, cloudFlush: cloudFlush, takeHandoff: takeHandoff, saveFile: saveFile, needsTalk: needsTalk, persist: persist, talk: talk, kalHogTarget: kalHogTarget, kiRooted: kiRooted, ch4ObjectiveV25: ch4ObjectiveV25, kupById: kupById, v25Open: v25Open, roosterQuip: roosterQuip, hogs: hogs, renderMenu: renderMenu, openMenu: openMenu, menuKind: function () { return menuKind; }, objective: objective, missions: missions, zoneName: zoneName });
}
})();
