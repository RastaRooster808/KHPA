/* Hale Paʻakai · Sea Salt (v6.1): make a small batch of sea salt at Kalapana with Tūtū Kehau, from clean seawater to a jar on the
 * market table. Self-contained module (DOM only, no libraries), built for an iPad first: big buttons, nothing to drag.
 *
 *   SeaSalt.open({ progress, onChange, onReward: function (kc, why) {}, onClose, audio: AudioContext|null })
 *   SeaSalt.isOpen(), SeaSalt.close(), SeaSalt.FACTS (the numbers the game teaches)
 *   progress = { batches: 0, jars: 0, oz: 0, best: 0, diff: 'normal', paid: {}, ready: {}, cur: null }
 *     (updated here; onChange lets the game save it; cur holds a batch in progress, so the weeks of drying survive a close)
 *
 * The steps follow Solo's small-scale sea salt plan (Dec 30 2026), with its numbers:
 *   1. Water: collect at a clean, rocky, well-flushed spot at high tide; never at a harbor, a stream mouth, a storm drain, near
 *      cesspools or after heavy rain. Seawater holds about 35 g of salts a litre (0.29 lb a gallon); at a 75% harvest one gallon
 *      makes about one 3.5 oz jar and 1 lb of salt takes about 4.6 gallons.
 *   2. Filter in stages: coarse screen, then 50 micron, then 5 micron (and again once it is brine).
 *   3. Covered shallow trays in a high tunnel, 2 to 4 inches deep, food-grade HDPE or fiberglass; black heats faster. Open ponds
 *      in Hawaiʻi are ruined by one rain, plus birds, dust and runoff.
 *   4. Stage 1: evaporate to 80 to 90% gone, let the calcium carbonate and gypsum settle, decant the clear brine off them.
 *   5. Stage 2: crystallize in clean trays and harvest before the bittern (the last bitter liquid) dries in; drain well.
 *   6. Dry at low heat, 150 to 200°F, until free-flowing, and sieve into flake, fine and coarse.
 *   7. Before selling: ask the Hawaiʻi DOH Food Safety Branch which permit applies, get a lab test (lead, arsenic, cadmium,
 *      mercury and microbes), register the business and get a GET license ($20 once), and put the iodide line on the label.
 *   8. Sell small jars: about $8 to $20 for 3 to 4 oz.
 * Mistakes never end a batch: Tūtū Kehau explains and you try again. Only waiting too long costs salt (and taste).
 * Pay is Kanaka Coin, the game's own money: 1 KC a jar sold (up to 20), 3 KC for a careful batch, 10 KC the first time.
 * Dollar prices are shown only as a real-world lesson.
 */
(function () {
  'use strict';
  var FACTS = { gPerL: 35, lbPerGal: 0.29, harvest: 0.75, galPerLb: 4.6, jarOz: 3.5, jarG: 99, pilotLb: [50, 100], pilotGal: [230, 460],
    decant: [80, 90], dryF: [150, 200], jarPrice: [8, 20], getFee: 20, lbPerGalSeawater: 8.55 };
  var IODIDE = 'This salt does not supply iodide, a necessary nutrient.';
  var KEEPER = 'Tūtū Kehau';
  var DIFF = {
    easy: { label: 'Easy', spots: 4, hard: 0, math: 'pick2', band: true, hints: true },
    normal: { label: 'Normal', spots: 5, hard: 1, math: 'pick3', band: true, hints: false },
    hard: { label: 'Hard', spots: 7, hard: 2, math: 'keys', band: false, hints: false } };
  var SPOTS = [
    { id: 'point', name: 'Rocky point at high tide', cond: 'A dry week. Waves are washing over the rocks.', ok: true,
      why: 'Clean, rocky and well flushed, at high tide, after a dry week. This is the place.' },
    { id: 'harbor', name: 'Boat harbor', cond: 'Calm water beside the boat ramp.',
      why: 'Harbors collect fuel, paint and boat waste, and evaporation would pack all of it into your salt.' },
    { id: 'stream', name: 'Stream mouth', cond: 'Where the stream runs into the sea.',
      why: 'A stream carries runoff and soil from the land straight into that water.' },
    { id: 'drain', name: 'Storm drain outlet', cond: 'A pipe from the road above.',
      why: 'Storm drains carry runoff from roads and yards.' },
    { id: 'cesspool', name: 'Cove below the houses', cond: 'The homes up the hill use cesspools.',
      why: 'Cesspools can leak waste into the water nearby.' },
    { id: 'rain', name: 'Rocky point after heavy rain', cond: 'Brown water after last night\'s storm.', hard: true,
      why: 'Heavy rain washes runoff into the sea. Wait for a dry spell and clear water.' },
    { id: 'low', name: 'Rocky point at low tide', cond: 'Still water sitting in the tide pools.', hard: true,
      why: 'The plan is high tide, when the waves are washing fresh ocean water over the rocks.' } ];
  var FILTERS = [
    { id: 'coarse', name: 'Coarse screen', what: 'catches seaweed, sand and bits of shell' },
    { id: 'f50', name: '50 micron filter', what: 'catches fine grit (50 microns is about as thin as a hair)' },
    { id: 'f5', name: '5 micron filter', what: 'catches the tiniest specks' } ];
  var TRAY_Q = [
    { id: 'where', q: 'Where do the trays go?', opts: [
      { t: 'Covered trays in a high tunnel (a plastic greenhouse)', ok: true, why: 'The clear cover keeps rain out and lets you control the drying.' },
      { t: 'An open pond on the lava', why: 'In Hawaiʻi one rain shower ruins an open pond, and birds, dust and runoff get in too.' },
      { t: 'Buckets on the beach', why: 'Open buckets catch rain, sand and bird droppings, and deep buckets dry very slowly.' } ] },
    { id: 'depth', q: 'How deep is the water in each tray?', opts: [
      { t: '2 to 4 inches', ok: true, why: 'Shallow water dries in weeks, not months.' },
      { t: '2 feet', why: 'Too deep. The plan is shallow trays, 2 to 4 inches, so the water can dry.' },
      { t: 'Just a wet film', why: 'Too little. The plan is 2 to 4 inches, enough to hold a batch.' } ] },
    { id: 'tray', q: 'Which trays?', opts: [
      { t: 'Black food-grade HDPE plastic', ok: true, why: 'Food-grade, and black trays warm up faster in the sun.' },
      { t: 'White fiberglass', ok: true, why: 'Food-grade fiberglass works too. Black trays would warm up a little faster.' },
      { t: 'An old metal roofing pan', why: 'Salt water eats metal, and trays for food must be food-grade: HDPE plastic or fiberglass.' } ] } ];
  var BUYERS = [
    { who: 'A chef from Hilo', want: 'flake', line: 'Flake, please. It goes on top of the fish right before it is served.' },
    { who: 'The gift shop at the Volcano', want: 'coarse', line: 'Coarse crystals look great in a little jar.' },
    { who: 'A family at the Kaimū Farmers Market', want: 'any', line: 'Any kind is fine. It is a gift for Tūtū.' },
    { who: 'An online order from Kona', want: 'fine', line: 'Fine salt, for the table.' },
    { who: 'A poke shop in Pāhoa', want: 'coarse', line: 'Coarse, for mixing into the poke.' },
    { who: 'A baker from Puna', want: 'flake', line: 'Flake, for the tops of the cookies.' } ];
  var GRADES = { flake: 'Flake', fine: 'Fine', coarse: 'Coarse' };
  var STEPS = [['water', 'haul'], ['filter'], ['trays'], ['evap', 'brine'], ['crystal', 'drain'], ['dry', 'sieve'], ['ready', 'label'], ['price', 'sell']];
  var STEP_NAMES = ['Water', 'Filter', 'Trays', 'Dry down', 'Crystals', 'Dry & sieve', 'Before selling', 'Sell'];
  var JAR_CAP = 20, CAREFUL = 3, FIRST = 10;
  var root = null, ui = {}, opts = {}, P = null, B = null, rnd = Math.random;

  function el(tag, attrs, text) { var e = document.createElement(tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text != null) e.textContent = text; return e; }
  function btn(parent, text, fn, cls, data) { var b = el('button', { type: 'button', class: cls || '' }, text); if (data) b.setAttribute('data-salt', data); b.addEventListener('click', fn); parent.appendChild(b); return b; }
  function say(t) { if (ui.live) ui.live.textContent = t; }
  function changed() { if (opts.onChange) try { opts.onChange(); } catch (e) { } }
  function ri(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
  function shuffle(a) { a = a.slice(0); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function blip(kind) {
    var a = opts.audio; if (!a || a.state !== 'running') return; try {
      var t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination);
      var f = { tap: [660, 0.07], ok: [880, 0.3], oops: [220, 0.18], drip: [1180, 0.08], done: [523, 0.5] }[kind] || [440, 0.1];
      o.type = kind === 'oops' ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f[0], t); if (kind === 'ok' || kind === 'done') o.frequency.exponentialRampToValueAtTime(f[0] * 2, t + f[1]);
      g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + f[1] + 0.05); o.start(t); o.stop(t + f[1] + 0.08);
    } catch (e) { }
  }

  /* ---------- the numbers ---------- */
  function galFor(t) { return t.kind === 'lb' ? Math.ceil(t.n * FACTS.galPerLb - 1e-9) : t.n; }   // round up so the batch is not short
  function galOk(t, g) { if (t.kind === 'jars') return g === t.n; var x = t.n * FACTS.galPerLb; return g >= x - 1e-9 && g <= x + 1.5; }
  function ozFrom(gal, f) { return gal * FACTS.lbPerGal * 16 * f; }   // f is the share of the salt you end up with (0.75 when all goes well)
  function targetText(t) { return t.kind === 'lb' ? t.n + ' lb of salt' : t.n + ' jars of salt (3.5 oz each)'; }

  /* ---------- a batch ---------- */
  function newBatch(diff) {
    var d = DIFF[diff] ? diff : 'normal', D = DIFF[d], who = shuffle(['the Kaimū Farmers Market', 'a chef in Hilo', 'the gift shop at the Volcano', 'the KaRas bake stand']), t;
    if (d === 'easy') t = { kind: 'jars', n: ri(6, 10) };
    else if (d === 'normal') t = rnd() < 0.5 ? { kind: 'jars', n: ri(8, 14) } : { kind: 'lb', n: ri(1, 3) };
    else t = rnd() < 0.35 ? { kind: 'jars', n: ri(10, 18) } : { kind: 'lb', n: ri(2, 4) };
    t.who = who[0];
    var bad = shuffle(SPOTS.filter(function (s) { return !s.ok && !s.hard; })), hard = shuffle(SPOTS.filter(function (s) { return s.hard; }));
    var spots = [SPOTS[0]].concat(hard.slice(0, D.hard)).concat(bad.slice(0, D.spots - 1 - D.hard)).map(function (s) { return s.id; });
    B = { diff: d, step: 'water', mistakes: 0, day: 0, target: t, spots: shuffle(spots), tried: {}, gal: 0, typed: '', filters: [], trays: {},
      evap: 0, brine: false, liq: 100, salt: 0, factor: FACTS.harvest, taste: 'clean', dryF: 0, oz: 0, jars: 0, grades: null,
      checks: {}, label: false, price: 0, buyers: [], sold: 0, stock: null, note: '', log: [] };
    P.cur = B; changed();
  }
  function mistake(note) { B.mistakes++; B.note = note; blip('oops'); render(); say(note); changed(); }
  function good(note, next) { B.note = note; if (next) B.step = next; blip('ok'); render(); say(note); changed(); }

  // 1 Water: where and when, then how much
  function pickSpot(id) {
    if (B.step !== 'water') return; var s = SPOTS.filter(function (x) { return x.id === id; })[0]; if (!s) return;
    if (!s.ok) { B.tried[id] = 1; mistake(s.name + ': no. ' + s.why); return; }
    good(s.why + ' Now, how much seawater does this batch need?', 'haul');
  }
  function galChoices() {
    var t = B.target, c = galFor(t), alt = t.kind === 'lb' ? [t.n, t.n * 16, Math.ceil(t.n * FACTS.galPerLb * 3.5)] : [Math.ceil(t.n * FACTS.galPerLb), Math.ceil(t.n / FACTS.jarOz), t.n * 5];
    if (B.galOpts) return B.galOpts;   // worked out once per batch, so the buttons stay put
    var out = [c]; alt.forEach(function (v) { if (out.indexOf(v) < 0 && v > 0) out.push(v); });
    B.galOpts = shuffle(out.slice(0, DIFF[B.diff].math === 'pick2' ? 2 : 3)); return B.galOpts;
  }
  function haul(g) {
    if (B.step !== 'haul') return; var t = B.target;
    if (!galOk(t, g)) {
      var hint = t.kind === 'lb' ? '1 lb of salt takes about 4.6 gallons of seawater. ' + t.n + ' × 4.6 = ' + r1(t.n * FACTS.galPerLb) + ', so round up to ' + galFor(t) + '.'
        : 'One gallon makes about one 3.5 oz jar, so ' + t.n + ' jars take about ' + t.n + ' gallons.';
      B.typed = ''; mistake((isNaN(g) ? 'Type the gallons first. ' : g < (t.kind === 'lb' ? t.n * FACTS.galPerLb - 1e-9 : t.n) ? 'That is too little. ' : 'That is a lot more than you need. ') + hint); return;
    }
    B.gal = g; var jugs = Math.ceil(g / 5);
    good(g + ' gallons it is: ' + jugs + ' five-gallon jug' + (jugs === 1 ? '' : 's') + '. Each full jug of seawater weighs about 43 lb, so carry them with a friend.', 'filter');
  }
  function key(k) { if (B.step !== 'haul') return; if (k === 'C') B.typed = ''; else if (k === '⌫') B.typed = B.typed.slice(0, -1); else if (B.typed.length < 3) B.typed += k; render(); }

  // 2 Filter in order
  function addFilter(id) {
    if (B.step !== 'filter') return; var want = FILTERS[B.filters.length];
    if (id !== want.id) {
      var why = B.filters.length === 0 ? 'Start with the coarse screen. If sand and seaweed reach the fine filters first, they clog right away.' : 'Go from big holes to small holes: coarse, then 50 micron, then 5 micron.';
      mistake(why); return;
    }
    B.filters.push(id); var f = FILTERS[B.filters.length - 1];
    if (B.filters.length < FILTERS.length) { B.note = f.name + ' done: it ' + f.what + '.'; blip('drip'); render(); say(B.note); changed(); return; }
    good('5 micron done. The seawater is clear and ready for the trays.', 'trays');
  }

  // 3 Trays
  function trayPick(qid, i) {
    if (B.step !== 'trays' || B.trays[qid] != null) return; var Q = TRAY_Q.filter(function (q) { return q.id === qid; })[0], o = Q && Q.opts[i]; if (!o) return;
    if (!o.ok) { mistake(o.why); return; }
    B.trays[qid] = i; B.note = o.why; blip('tap');
    if (TRAY_Q.every(function (q) { return B.trays[q.id] != null; })) { good(o.why + ' The trays are filled. Now the sun does the work.', 'evap'); return; }
    render(); say(o.why); changed();
  }

  // 4 Stage 1: dry it down to 80 to 90% gone, then decant off the chalky minerals
  function weather() { var r = rnd(); return r < 0.6 ? 'sun' : r < 0.85 ? 'cloud' : 'rain'; }
  function passDay() {
    if (B.step !== 'evap' && B.step !== 'crystal') return; var w = weather(), msg; B.day++;
    if (B.step === 'evap') {
      if (B.evap >= 96) { B.note = 'Salt is crystallizing in this tray now, mixed in with the chalky minerals. Decant right away.'; render(); say(B.note); return; }
      var slow = B.evap >= 70, add = w === 'sun' ? (slow ? ri(2, 4) : ri(9, 13)) : w === 'cloud' ? (slow ? ri(1, 2) : ri(4, 6)) : (slow ? 1 : ri(1, 2));
      var was = B.evap; B.evap = Math.min(96, B.evap + add);
      msg = 'Day ' + B.day + ': ' + (w === 'sun' ? 'sunny' : w === 'cloud' ? 'cloudy' : 'a rain shower drums on the cover, and the trays stay dry') + '. ' + B.evap + '% of the water is gone.';
      if (was < 40 && B.evap >= 40) msg += ' A thin white crust is settling: calcium carbonate, the same stuff as chalk.';
      else if (was < 70 && B.evap >= 70) msg += ' Gypsum crystals are settling now. The water is salty enough that it dries more slowly.';
      if (B.evap >= FACTS.decant[0] && B.evap <= FACTS.decant[1] && DIFF[B.diff].hints) msg += ' The chalky minerals are out. Time to decant!';
      if (B.evap > FACTS.decant[1]) msg += ' Careful: salt is starting to form with the chalk.';
    } else {
      if (B.liq <= 0) { B.note = 'The tray is dry. The bittern has dried into the salt. Harvest what is there.'; render(); say(B.note); return; }
      var take = w === 'sun' ? ri(7, 11) : w === 'cloud' ? ri(3, 5) : ri(0, 1), wasL = B.liq; B.liq = Math.max(0, B.liq - take); B.salt = Math.min(100, Math.round((100 - B.liq) / 0.8));
      msg = 'Day ' + B.day + ': ' + (w === 'sun' ? 'sunny' : w === 'cloud' ? 'cloudy' : 'rain on the cover') + '. Salt crystals: ' + B.salt + '% · liquid left: ' + B.liq + '%.';
      if (wasL > 25 && B.liq <= 25) msg += ' The liquid left is the bittern, the bitter part. ' + (DIFF[B.diff].hints ? 'Harvest now!' : '');
      if (B.liq < 10) msg += ' The bittern is drying in. The salt will taste bitter and stay damp.';
    }
    B.note = msg; blip('drip'); render(); say(msg); changed();
  }
  function decant() {
    if (B.step !== 'evap') return;
    if (B.evap < FACTS.decant[0]) { mistake('Not yet. Only ' + B.evap + '% is gone, and the chalky minerals are still coming out. Decant at 80 to 90% gone.'); return; }
    var late = Math.max(0, B.evap - FACTS.decant[1]);
    if (late) { B.factor *= 1 - late * 0.03; B.log.push('late decant'); }
    good((late ? 'Decanted, a little late: some salt stayed behind with the chalk. ' : 'Decanted at ' + B.evap + '% gone. The clear brine pours off and the chalky calcium carbonate and gypsum stay behind. ') + 'Filter the brine once more before it goes into clean trays.', 'brine');
  }
  function filterBrine(id) {
    if (B.step !== 'brine') return;
    if (id !== 'f5') { mistake('Use the fine filter for the brine. It is already clear of the big stuff, so the 5 micron filter catches the last specks.'); return; }
    B.brine = true; good('Brine filtered and poured into clean crystallizing trays. Now the salt crystals grow, on top and on the bottom.', 'crystal');
  }

  // 5 Stage 2: harvest before the bittern dries in, then drain
  function harvest() {
    if (B.step !== 'crystal') return;
    if (B.liq > 25) { mistake('Not yet. ' + B.liq + '% of the brine is still liquid, and plenty of salt is still in it. Wait until only a little bitter liquid is left.'); return; }
    if (B.liq < 10) { B.factor *= B.liq <= 0 ? 0.6 : 0.8; B.taste = 'bitter'; B.log.push('late harvest'); }
    good(B.taste === 'bitter' ? 'Harvested, but late: the bittern dried in, so some salt tastes bitter and stays damp. Rake out the best of it and drain it.' : 'Harvested before the bittern dried in. Clean, bright crystals! Drain them well.', 'drain');
  }
  function drain() { if (B.step !== 'drain') return; good('Drained. The last bitter liquid drips away from the crystals. Next, dry them.', 'dry'); }

  // 6 Dry and sieve
  function dry(i) {
    if (B.step !== 'dry') return;
    if (i === 0) { mistake('Too cool to dry it well. The plan is low heat, 150 to 200°F, until the salt pours freely.'); return; }
    if (i === 2) { mistake('Much hotter than the plan. Low heat, 150 to 200°F, is all it needs.'); return; }
    B.dryF = 175; B.oz = r1(ozFrom(B.gal, B.factor)); B.jars = Math.max(1, Math.round(B.oz / FACTS.jarOz));
    good('Dried at low heat until it pours freely: ' + B.oz + ' oz of salt from ' + B.gal + ' gallons. Now sieve it into grades.', 'sieve');
  }
  function sieve() {
    if (B.step !== 'sieve') return; var n = B.jars, fl = Math.round(n * (0.25 + rnd() * 0.15)), co = Math.round(n * (0.2 + rnd() * 0.15)); if (fl + co > n) co = Math.max(0, n - fl); var fi = n - fl - co;
    B.grades = { flake: fl, fine: fi, coarse: co }; B.stock = { flake: fl, fine: fi, coarse: co };
    good('Sieved: ' + fl + ' jar' + (fl === 1 ? '' : 's') + ' of flake, ' + fi + ' of fine and ' + co + ' of coarse. Before anyone buys it, a few grown-up steps.', 'ready');
  }

  // 7 Before selling
  function readyItems() {
    return [
      { id: 'lab', ok: true, t: 'Send a sample to a lab: lead, arsenic, cadmium, mercury and microbes', done: 'Lab report back: clean. (In the game it is always clean if the water was clean. In real life, wait for the real report before selling any.)' },
      { id: 'doh', ok: true, once: true, t: 'Call the Hawaiʻi Department of Health Food Safety Branch first', done: 'Ask them: is sea salt from seawater a homemade food product, or does it need a Food Manufacturer permit? A small food manufacturer permit (1,000 sq ft or less) is listed at $100 to $300.' },
      { id: 'get', ok: true, once: true, t: 'Register the business and get a General Excise Tax license', done: 'Business registered, and the GET license is $20, one time.' },
      { id: 'skiplab', t: 'It looks white and clean, so skip the lab test', why: 'Drying concentrates whatever was in the water. Clear water can still carry metals, so test before you sell.' },
      { id: 'cottage', t: 'Homemade food rules surely cover salt, so no need to ask', why: 'Do not assume. Ask the Department of Health first, before you build or sell.' } ];
  }
  function check(id) {
    if (B.step !== 'ready' || B.checks[id]) return; var it = readyItems().filter(function (x) { return x.id === id; })[0]; if (!it) return;
    if (!it.ok) { B.checks[id] = 'x'; mistake(it.why); return; }
    B.checks[id] = 1; if (it.once) { P.ready = P.ready || {}; P.ready[id] = 1; }
    if (readyItems().every(function (x) { return !x.ok || B.checks[x.id] || (x.once && P.ready && P.ready[x.id]); })) { good(it.done + ' One more thing: the label.', 'label'); return; }
    B.note = it.done; blip('tap'); render(); say(it.done); changed();
  }
  function labelPick(i) {
    if (B.step !== 'label') return;
    if (i === 1) { mistake('Not in tiny print at the bottom. The iodide line goes right after the product name, where people see it.'); return; }
    if (i === 2) { mistake('If no iodide is added, the label generally must say so. Iodide is a nutrient people need.'); return; }
    B.label = true; good('Label done. The iodide line sits right after the product name. Now, a fair price.', 'price');
  }

  // 8 Price and sell
  function priceOpts() { return B.diff === 'hard' ? [3, 8, 12, 20, 40] : [3, 12, 40]; }
  function pickPrice(v) {
    if (B.step !== 'price') return;
    if (v < FACTS.jarPrice[0]) { mistake('$' + v + ' is too low. The price has to pay for hauling the water, filtering it, weeks of drying and harvesting by hand.'); return; }
    if (v > FACTS.jarPrice[1]) { mistake('$' + v + ' is too much for a 3.5 oz jar. Small sea salt jars sell for about $8 to $20.'); return; }
    B.price = v; var bs = shuffle(BUYERS).slice(0, 3); B.buyers = bs.map(function (b) { return { who: b.who, want: b.want, line: b.line, n: ri(1, 3), done: false }; });
    good('$' + v + ' a jar: fair for small-batch salt from a real place. Here come the buyers.', 'sell');
  }
  function sellTo(bi, grade) {
    if (B.step !== 'sell') return; var b = B.buyers[bi]; if (!b || b.done) return;
    if (b.want !== 'any' && grade !== b.want) { mistake(b.who + ' asked for ' + GRADES[b.want].toLowerCase() + ' salt.'); return; }
    var n = Math.min(b.n, B.stock[grade]); if (!n) return;
    B.stock[grade] -= n; B.sold += n; b.done = true; b.got = n; blip('ok');
    B.note = b.who + ' buys ' + n + ' jar' + (n === 1 ? '' : 's') + ' of ' + GRADES[grade].toLowerCase() + '. Mahalo!' + (n < b.n ? ' (That was all the ' + GRADES[grade].toLowerCase() + ' you had.)' : '');
    render(); say(B.note); changed();
  }
  function skipBuyer(bi) { if (!B || B.step !== 'sell') return; var b = B.buyers[bi]; if (!b || b.done) return; b.done = true; b.got = 0; B.note = 'You tell ' + b.who + ' you are out of ' + (b.want === 'any' ? 'salt' : GRADES[b.want].toLowerCase()) + ' this time. Next batch!'; render(); say(B.note); changed(); }
  function finish() {
    if (B.step !== 'sell') return; var left = B.stock.flake + B.stock.fine + B.stock.coarse; B.market = left; B.sold += left;
    var jars = B.sold, first = !P.paid.first, careful = B.mistakes === 0, kc = Math.min(JAR_CAP, jars) + (careful ? CAREFUL : 0) + (first ? FIRST : 0);
    if (first) P.paid.first = 1;
    P.batches = (P.batches | 0) + 1; P.jars = (P.jars | 0) + jars; P.oz = r1((P.oz || 0) + B.oz); if (jars > (P.best | 0)) P.best = jars;
    B.kc = kc; B.first = first; B.careful = careful; B.step = 'done'; P.cur = null; changed();
    if (kc && opts.onReward) try { opts.onReward(kc, 'Sea salt batch: ' + jars + ' jars sold' + (first ? ' (first batch bonus)' : '')); } catch (e) { }
    blip('done'); render(); say('Batch done. ' + jars + ' jars sold. ' + KEEPER + ' says mahalo!');
  }

  /* ---------- the page ---------- */
  function css() {
    if (document.getElementById('salt-css')) return; var st = document.createElement('style'); st.id = 'salt-css';
    st.textContent = '#salt{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 15%,#2c4a5a,#0b1820);font-family:system-ui,sans-serif;color:#f4f1ea;touch-action:manipulation;user-select:none;-webkit-user-select:none}' +
      '#salt .s-box{width:min(920px,96vw);max-height:96vh;overflow:auto;background:rgba(16,32,44,.96);border:2px solid #cfe3ea;border-radius:16px;padding:12px 16px;box-sizing:border-box}' +
      '#salt h2{font-family:Georgia,serif;color:#e9f4f7;margin:0;font-size:25px}#salt .s-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}#salt .s-sub{color:#cfdde2;margin:4px 0 8px;line-height:1.4}' +
      '#salt button{min-height:52px;min-width:52px;padding:6px 14px;font-size:17px;font-weight:700;border-radius:12px;border:2px solid #9fc6d3;background:#14303f;color:#f4f1ea;cursor:pointer;font-family:inherit;text-align:left}#salt button:disabled{opacity:.4;cursor:default}' +
      '#salt button.go{background:#2f6b4a;text-align:center}#salt button.tried{opacity:.5;text-decoration:line-through}#salt button:focus-visible{outline:3px solid #fff;outline-offset:2px}#salt button[aria-pressed=true]{background:#cfe3ea;color:#10202c}' +
      '#salt .s-steps{display:flex;gap:4px;margin:8px 0;font-size:13px;flex-wrap:wrap}#salt .s-steps span{flex:1 1 90px;text-align:center;padding:5px 2px;border-radius:8px;background:rgba(255,255,255,.08)}#salt .s-steps span.on{background:#cfe3ea;color:#10202c;font-weight:700}#salt .s-steps span.ok{background:#2f6b4a}' +
      '#salt .s-row{display:flex;flex-wrap:wrap;gap:8px;align-items:stretch}#salt .s-card{flex:1 1 240px;display:flex;flex-direction:column;align-items:flex-start;gap:2px}#salt .s-card small{font-weight:500;opacity:.85}' +
      '#salt .s-say{font-size:18px;line-height:1.4;background:rgba(0,0,0,.25);border-radius:12px;padding:10px;margin:6px 0}#salt .s-note{min-height:26px;margin:10px 0 0;color:#ffe9a8;font-size:16px;line-height:1.4}' +
      '#salt .s-meter{position:relative;height:26px;background:#203a48;border-radius:8px;overflow:hidden;margin:6px 0}#salt .s-meter i{position:absolute;left:0;top:0;bottom:0;background:#6fc3dd}#salt .s-meter b{position:absolute;top:0;bottom:0;background:rgba(255,233,168,.35);border-left:2px solid #ffe9a8;border-right:2px solid #ffe9a8}#salt .s-meter span{position:absolute;left:8px;top:3px;font-size:14px;font-weight:700;text-shadow:0 1px 2px #000}' +
      '#salt .s-keys{display:grid;grid-template-columns:repeat(3,72px);gap:6px}#salt .s-keys button{text-align:center}#salt .s-label{background:#f6f1e4;color:#2a2a2a;border-radius:10px;padding:10px 14px;max-width:340px;font-family:Georgia,serif;line-height:1.35}#salt .s-label b{font-size:19px;letter-spacing:.04em}' +
      '#salt ul.s-facts{margin:6px 0;padding-left:20px;line-height:1.45}#salt .s-sr{position:absolute;left:-9999px}';
    document.head.appendChild(st);
  }
  function build() {
    css(); root = el('div', { id: 'salt', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Hale Paʻakai, sea salt at Kalapana' }); document.body.appendChild(root);
    ui.box = el('div', { class: 's-box' }); root.appendChild(ui.box); ui.live = el('p', { class: 's-sr', 'aria-live': 'polite' }); root.appendChild(ui.live);
    window.addEventListener('keydown', onKey, true);
  }
  function header(title, sub) {
    var top = el('div', { class: 's-top' }); top.appendChild(el('h2', {}, title)); btn(top, 'Close', close, 'go', 'close'); ui.box.appendChild(top);
    if (sub) ui.box.appendChild(el('p', { class: 's-sub' }, sub));
  }
  function stepBar() {
    var at = -1; STEPS.forEach(function (g, i) { if (g.indexOf(B.step) >= 0) at = i; }); if (B.step === 'done') at = STEPS.length;
    var s = el('div', { class: 's-steps' }); STEP_NAMES.forEach(function (t, i) { s.appendChild(el('span', { class: i === at ? 'on' : i < at ? 'ok' : '' }, (i < at ? '✓ ' : (i + 1) + ' ') + t)); }); ui.box.appendChild(s);
  }
  function meter(label, pct, band, color) {
    var m = el('div', { class: 's-meter', role: 'img', 'aria-label': label + ' ' + pct + '%' });
    if (band) { var bb = el('b'); bb.style.left = band[0] + '%'; bb.style.width = (band[1] - band[0]) + '%'; m.appendChild(bb); }
    var f = el('i'); f.style.width = Math.max(0, Math.min(100, pct)) + '%'; if (color) f.style.background = color; m.appendChild(f); m.appendChild(el('span', {}, label + ': ' + pct + '%')); return m;
  }
  function tutu(text) { ui.box.appendChild(el('div', { class: 's-say' }, KEEPER + ': "' + text + '"')); }
  function factsList() {
    var ul = el('ul', { class: 's-facts' });
    ['Seawater holds about 35 grams of salts in every litre: about 0.29 lb in a gallon.',
      'At a 75% harvest, 1 lb of finished salt takes about 4.6 gallons, and one gallon makes about one 3.5 oz jar.',
      'A small pilot makes 50 to 100 lb a month: 230 to 460 gallons of seawater.',
      'Collect at a clean, rocky, well-flushed spot at high tide. Never near harbors, stream mouths, storm drains or cesspools, and not after heavy rain.',
      'Filter in stages: coarse screen, 50 micron, 5 micron, and again once it is brine.',
      'Use covered shallow trays, 2 to 4 inches deep, in a high tunnel. One rain ruins an open pond.',
      'Dry it down 80 to 90% and decant off the chalky calcium carbonate and gypsum. Then crystallize, and harvest before the bitter bittern dries in.',
      'Dry the salt at low heat, 150 to 200°F, then sieve it into flake, fine and coarse.',
      'Before selling: ask the Hawaiʻi Department of Health which permit applies, get a lab test, register the business and get a GET license ($20 once).',
      'Label: if no iodide is added, "' + IODIDE + '" goes right after the product name.',
      'Small jars, 3 to 4 oz, sell for about $8 to $20. Paʻakai is the Hawaiian word for salt.'].forEach(function (t) { ul.appendChild(el('li', {}, t)); });
    return ul;
  }
  function render() {
    if (!root) return; var b = ui.box; b.innerHTML = '';
    if (!B) {
      header('Hale Paʻakai · sea salt at Kalapana', KEEPER + ': "Come, make salt with me. Small and careful: a few gallons of clean seawater, a covered tunnel, weeks of sun, and a little jar at the end."');
      var fs = el('div', { class: 's-row', role: 'group', 'aria-label': 'How hard' }); fs.appendChild(el('b', {}, 'How hard: '));
      Object.keys(DIFF).forEach(function (k) { var x = btn(fs, DIFF[k].label, function () { P.diff = k; render(); }, '', 'diff:' + k); x.setAttribute('aria-pressed', String((P.diff || 'normal') === k)); }); b.appendChild(fs);
      b.appendChild(el('p', { class: 's-sub' }, 'Easy: hints along the way. Normal: you work out the gallons. Hard: type the numbers, more water spots to judge, no marks on the meters.'));
      b.appendChild(el('p', { class: 's-sub' }, 'Batches made: ' + (P.batches | 0) + (P.jars ? ' · jars sold: ' + P.jars : '') + (P.best ? ' · best batch: ' + P.best + ' jars' : '') + '.'));
      var row = el('div', { class: 's-row' });
      if (P.cur && P.cur.step && P.cur.step !== 'done') { btn(row, 'Carry on with your batch (day ' + (P.cur.day | 0) + ')', function () { B = P.cur; B.note = 'Welcome back. Here is where you left off.'; render(); }, 'go', 'resume'); btn(row, 'Start a new batch', function () { newBatch(P.diff || 'normal'); render(); }, '', 'start'); }
      else btn(row, 'Start a batch', function () { newBatch(P.diff || 'normal'); render(); }, 'go', 'start');
      btn(row, ui.facts ? 'Hide salt notes' : 'Salt notes', function () { ui.facts = !ui.facts; render(); }, '', 'facts'); b.appendChild(row);
      if (ui.facts) b.appendChild(factsList());
      return;
    }
    if (B.step === 'done') { renderDone(); return; }
    header('Hale Paʻakai · ' + targetText(B.target), 'This batch is for ' + B.target.who + (B.day ? ' · day ' + B.day : '') + '.'); stepBar();
    var s = B.step, D = DIFF[B.diff], row, i;
    if (s === 'water') {
      tutu('First, the water. Whatever is in it ends up in the salt, only stronger. Where do we fill the jugs?');
      row = el('div', { class: 's-row' }); B.spots.forEach(function (id, k) { var sp = SPOTS.filter(function (x) { return x.id === id; })[0], x = el('button', { type: 'button', class: 's-card' + (B.tried[id] ? ' tried' : ''), 'data-salt': 'spot:' + id, 'data-k': String(k + 1) });
        x.appendChild(el('span', {}, sp.name)); x.appendChild(el('small', {}, sp.cond)); x.addEventListener('click', function () { pickSpot(id); }); row.appendChild(x); }); b.appendChild(row);
    } else if (s === 'haul') {
      var t = B.target; tutu(t.kind === 'lb' ? 'This order is ' + t.n + ' lb of salt. 1 lb takes about 4.6 gallons of seawater. How many gallons do we haul?' : 'This order is ' + t.n + ' jars. One gallon of seawater makes about one 3.5 oz jar. How many gallons do we haul?');
      if (D.hints) b.appendChild(el('p', { class: 's-sub' }, 'Hint: ' + (t.kind === 'lb' ? t.n + ' × 4.6 = ' + r1(t.n * FACTS.galPerLb) + ', then round up.' : 'one gallon for each jar.')));
      if (D.math === 'keys') {
        b.appendChild(el('div', { class: 's-say', 'aria-live': 'polite' }, 'Gallons: ' + (B.typed || '_')));
        var keys = el('div', { class: 's-keys', role: 'group', 'aria-label': 'Number keys' }); ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'C', '0', '⌫'].forEach(function (k) { btn(keys, k, function () { key(k); }, '', 'key:' + k); }); b.appendChild(keys);
        row = el('div', { class: 's-row' }); row.style.marginTop = '8px'; btn(row, 'Haul it', function () { haul(parseInt(B.typed, 10)); }, 'go', 'haul'); b.appendChild(row);
      } else { row = el('div', { class: 's-row' }); galChoices().forEach(function (g, k) { var x = btn(row, g + ' gallons', function () { haul(g); }, 's-card', 'gal:' + g); x.setAttribute('data-k', String(k + 1)); }); b.appendChild(row); }
    } else if (s === 'filter') {
      tutu('Filter it in stages, big holes first. Tap the filters in order.');
      b.appendChild(el('p', { class: 's-sub' }, 'Done: ' + (B.filters.length ? B.filters.map(function (id) { return FILTERS.filter(function (f) { return f.id === id; })[0].name; }).join(' → ') : 'nothing yet') + '.'));
      row = el('div', { class: 's-row' }); shuffleOnce('fOrder', FILTERS).forEach(function (f, k) { var x = btn(row, f.name, function () { addFilter(f.id); }, 's-card', 'filter:' + f.id); x.setAttribute('data-k', String(k + 1)); if (B.filters.indexOf(f.id) >= 0) x.disabled = true; }); b.appendChild(row);
    } else if (s === 'trays') {
      tutu('Now the drying trays. Rain, birds and dust are the enemies of salt.');
      TRAY_Q.forEach(function (Q) {
        b.appendChild(el('p', { class: 's-sub' }, Q.q + (B.trays[Q.id] != null ? ' ✓ ' + Q.opts[B.trays[Q.id]].t : '')));
        if (B.trays[Q.id] != null) return; row = el('div', { class: 's-row' }); shuffleOnce('t' + Q.id, Q.opts.map(function (o, k) { return k; })).forEach(function (k) { btn(row, Q.opts[k].t, function () { trayPick(Q.id, k); }, 's-card', 'tray:' + Q.id + ':' + k); }); b.appendChild(row);
      });
    } else if (s === 'evap') {
      tutu('Stage one. Let the sun take most of the water. Chalky minerals come out first, and we leave them behind. Decant when 80 to 90% is gone.');
      b.appendChild(meter('Water gone', B.evap, D.band ? FACTS.decant : null));
      b.appendChild(meter('Chalky minerals settled', Math.min(100, Math.round(B.evap >= 30 ? (B.evap - 30) / 50 * 100 : 0)), null, '#e8e2d0'));
      row = el('div', { class: 's-row' }); btn(row, 'Let a day pass', passDay, '', 'day'); btn(row, 'Decant the clear brine', decant, 'go', 'decant'); b.appendChild(row);
    } else if (s === 'brine') {
      tutu('Filter the brine once more on its way to the clean trays. Which filter?');
      row = el('div', { class: 's-row' }); FILTERS.forEach(function (f, k) { var x = btn(row, f.name, function () { filterBrine(f.id); }, 's-card', 'brine:' + f.id); x.setAttribute('data-k', String(k + 1)); }); b.appendChild(row);
    } else if (s === 'crystal') {
      tutu('Stage two. The salt grows into crystals. The very last liquid is the bittern, and it is bitter. Harvest before it dries in.');
      b.appendChild(meter('Salt crystals', B.salt, null, '#f4f1ea'));
      b.appendChild(meter('Liquid left', B.liq, D.band ? [10, 25] : null));
      row = el('div', { class: 's-row' }); btn(row, 'Let a day pass', passDay, '', 'day'); btn(row, 'Harvest the crystals', harvest, 'go', 'harvest'); b.appendChild(row);
    } else if (s === 'drain') {
      tutu('Let them drain well, so the last of the bittern drips away.');
      row = el('div', { class: 's-row' }); btn(row, 'Drain the crystals', drain, 'go', 'drain'); b.appendChild(row);
    } else if (s === 'dry') {
      tutu('Now dry them, gently, until the salt pours freely. What heat?');
      row = el('div', { class: 's-row' }); ['100°F', '150 to 200°F', '450°F'].forEach(function (t2, k) { var x = btn(row, t2, function () { dry(k); }, 's-card', 'dry:' + k); x.setAttribute('data-k', String(k + 1)); }); b.appendChild(row);
    } else if (s === 'sieve') {
      tutu(B.oz + ' ounces from ' + B.gal + ' gallons. That is about ' + B.jars + ' jars. Sieve it: big flakes, fine grains and coarse crystals.');
      row = el('div', { class: 's-row' }); btn(row, 'Sieve the salt', sieve, 'go', 'sieve'); b.appendChild(row);
    } else if (s === 'ready') {
      tutu('Before anyone buys it, the grown-up steps. Tap the right ones. Watch out for the shortcuts!');
      row = el('div', { class: 's-row' }); shuffleOnce('ready', readyItems()).forEach(function (it) {
        var pre = it.once && P.ready && P.ready[it.id], x = btn(row, (B.checks[it.id] === 1 || pre ? '✓ ' : B.checks[it.id] === 'x' ? '✗ ' : '') + it.t + (pre && !B.checks[it.id] ? ' (done on your first batch)' : ''), function () { check(it.id); }, 's-card', 'ready:' + it.id);
        if (B.checks[it.id] || pre) x.disabled = true; });
      b.appendChild(row);
    } else if (s === 'label') {
      tutu('No iodide is added to our salt, so the label has to say so. Where does that line go?');
      var lab = el('div', { class: 's-label' }); lab.appendChild(el('b', {}, 'KALAPANA SEA SALT · ' + GRADES.flake.toUpperCase())); lab.appendChild(el('div', {}, '[ the iodide line ? ]')); lab.appendChild(el('div', {}, 'Net wt 3.5 oz (99 g) · Made at Kalapana, Hawaiʻi')); b.appendChild(lab);
      row = el('div', { class: 's-row' }); row.style.marginTop = '8px'; ['Right after the product name', 'Tiny print on the bottom', 'Leave it off: sea salt is natural'].forEach(function (t2, k) { var x = btn(row, t2, function () { labelPick(k); }, 's-card', 'label:' + k); x.setAttribute('data-k', String(k + 1)); }); b.appendChild(row);
    } else if (s === 'price') {
      var lab2 = el('div', { class: 's-label' }); lab2.appendChild(el('b', {}, 'KALAPANA SEA SALT · ' + GRADES.flake.toUpperCase())); lab2.appendChild(el('div', {}, IODIDE)); lab2.appendChild(el('div', {}, 'Net wt 3.5 oz (99 g) · Made at Kalapana, Hawaiʻi')); b.appendChild(lab2);
      tutu('A real-world question: in a store, what is a fair price for one 3.5 oz jar like this?');
      row = el('div', { class: 's-row' }); row.style.marginTop = '8px'; priceOpts().forEach(function (v, k) { var x = btn(row, '$' + v, function () { pickPrice(v); }, '', 'price:' + v); x.setAttribute('data-k', String(k + 1)); }); b.appendChild(row);
    } else if (s === 'sell') {
      tutu('Here they come. Give each buyer the kind they ask for.');
      b.appendChild(el('p', { class: 's-sub' }, 'Jars left: flake ' + B.stock.flake + ' · fine ' + B.stock.fine + ' · coarse ' + B.stock.coarse + ' · sold ' + B.sold + '. In the game you are paid in Kanaka Coin.'));
      B.buyers.forEach(function (bu, bi) {
        b.appendChild(el('div', { class: 's-say' }, bu.who + (bu.done ? ' · ' + (bu.got ? 'bought ' + bu.got : 'next time') : ': "' + bu.line + ' ' + bu.n + ' jar' + (bu.n === 1 ? '' : 's') + '."')));
        if (bu.done) return; var r2 = el('div', { class: 's-row' });
        Object.keys(GRADES).forEach(function (g) { var x = btn(r2, 'Give ' + GRADES[g].toLowerCase() + ' (' + B.stock[g] + ')', function () { sellTo(bi, g); }, '', 'sell:' + bi + ':' + g); if (!B.stock[g]) x.disabled = true; });
        if ((bu.want !== 'any' && !B.stock[bu.want]) || !(B.stock.flake + B.stock.fine + B.stock.coarse)) btn(r2, 'Say you are out', function () { skipBuyer(bi); }, '', 'out:' + bi);
        b.appendChild(r2);
      });
      if (B.buyers.every(function (x) { return x.done; })) { row = el('div', { class: 's-row' }); row.style.marginTop = '8px'; btn(row, 'Sell the rest at the market table and finish', finish, 'go', 'finish'); b.appendChild(row); }
    }
    b.appendChild(el('p', { class: 's-note' }, B.note || ''));
  }
  function renderDone() {
    var b = ui.box, lb = r1(B.oz / 16), lo = Math.ceil(FACTS.pilotLb[0] / Math.max(0.1, lb)), hi = Math.ceil(FACTS.pilotLb[1] / Math.max(0.1, lb));
    header('Batch done!', KEEPER + ': "' + (B.careful ? 'Not one slip. You have the salt maker\'s patience.' : B.taste === 'bitter' ? 'Next time, harvest a little sooner and it won\'t taste bitter. Still, good work.' : 'Good salt, and you learned every step. Mahalo!') + '"');
    b.appendChild(el('p', { class: 's-say' }, B.gal + ' gallons of seawater became ' + B.oz + ' oz of salt (about ' + lb + ' lb) and ' + B.jars + ' jars. You sold ' + B.sold + ' jar' + (B.sold === 1 ? '' : 's') + (B.market ? ', ' + B.market + ' of them at the market table' : '') + '. Batch time: ' + B.day + ' days of sun.'));
    b.appendChild(el('p', { class: 's-sub' }, 'Pay: ' + Math.min(JAR_CAP, B.sold) + ' KC for the jars' + (B.careful ? ' + ' + CAREFUL + ' KC for a careful batch' : '') + (B.first ? ' + ' + FIRST + ' KC first batch bonus' : '') + ' = ' + B.kc + ' KC. In real life, at $' + B.price + ' a jar, that would be $' + B.sold * B.price + ', before costs.'));
    b.appendChild(el('p', { class: 's-sub' }, 'A small pilot makes 50 to 100 lb a month, from 230 to 460 gallons of seawater. That is about ' + lo + ' to ' + hi + ' batches like this one, every month. That is why sea salt is sold as a small, special jar and not by the bag.'));
    var row = el('div', { class: 's-row' }); btn(row, 'Make another batch', function () { newBatch(P.diff || 'normal'); render(); }, 'go', 'again'); btn(row, 'Done for now', close, '', 'done'); b.appendChild(row);
  }
  function shuffleOnce(k, arr) {   // a fixed shuffle for the batch, so the buttons don't jump around between taps
    B.ord = B.ord || {}; if (!B.ord[k] || B.ord[k].length !== arr.length) B.ord[k] = shuffle(arr.map(function (x, i) { return i; }));
    return B.ord[k].map(function (i) { return arr[i]; });
  }
  function onKey(e) {   // keyboard: 1 to 7 pick the numbered choices, digits type gallons on Hard, Space lets a day pass, Esc closes
    if (!isOpen() || e.type !== 'keydown') return;
    if (e.code === 'Escape') { close(); e.preventDefault(); e.stopPropagation(); return; }
    if (B && B.step === 'haul' && DIFF[B.diff].math === 'keys') {
      if (/^(Digit|Numpad)[0-9]$/.test(e.code)) { key(e.code.slice(-1)); e.preventDefault(); }
      else if (e.code === 'Backspace') { key('⌫'); e.preventDefault(); }
      else if (e.code === 'Enter' || e.code === 'NumpadEnter') { haul(parseInt(B.typed, 10)); e.preventDefault(); }
    } else if (B && /^Digit[1-7]$/.test(e.code)) { var x = root.querySelector('button[data-k="' + e.code.slice(5) + '"]'); if (x && !x.disabled) { x.click(); e.preventDefault(); } }
    else if (B && e.code === 'Space' && (B.step === 'evap' || B.step === 'crystal')) { passDay(); e.preventDefault(); }
    e.stopPropagation();
  }
  function open(o) {
    opts = o || {}; P = opts.progress || {}; P.paid = P.paid || {}; P.ready = P.ready || {}; P.batches = P.batches | 0; P.jars = P.jars | 0; P.best = P.best | 0; if (!DIFF[P.diff]) P.diff = 'normal';
    if (P.cur && (typeof P.cur !== 'object' || !P.cur.target || !P.cur.step)) P.cur = null;
    if (!root) build(); root.style.display = 'flex'; B = null; ui.facts = false; render();
    setTimeout(function () { var f = root.querySelector('button[data-salt="resume"],button[data-salt="start"]'); if (f) f.focus(); }, 30);
  }
  function close() { if (!root) return; root.style.display = 'none'; B = null; changed(); if (opts.onClose) try { opts.onClose(); } catch (e) { } }
  function isOpen() { return !!root && root.style.display === 'flex'; }
  window.SeaSalt = { open: open, close: close, isOpen: isOpen, FACTS: FACTS, IODIDE: IODIDE,
    _debug: { batch: function () { return B; }, start: function (d) { newBatch(d); render(); }, spot: pickSpot, haul: haul, key: key, filter: addFilter, tray: trayPick, day: passDay,
      decant: decant, brine: filterBrine, harvest: harvest, drain: drain, dry: dry, sieve: sieve, check: check, label: labelPick, price: pickPrice, sell: sellTo, out: skipBuyer, finish: finish,
      galFor: galFor, galOk: galOk, ozFrom: ozFrom, choices: galChoices, readyItems: readyItems, seed: function (fn) { rnd = fn || Math.random; }, render: function () { render(); } } };
})();
