/* Explore the ʻĀina: story data (Chapter 1).
 * Edit this file to change dialogue, cutscenes, characters and objectives. No game code needs to change.
 *
 * Everything in this file is Iziah's story: the "fictional player narrative" layer. Cutscenes show the tag
 * "Iziah's story · fiction". History is shown only in the Reading Room (KHPA archive) and the history markers
 * (history-markers.js, place history with sources),
 * which draw their text from the KHPA archive with sources.
 *
 * CUTSCENE SHOTS (played in order):
 *   cam:   { at, from, to, look, dur }  Camera moves from `from` to `to` over `dur` seconds, looking at `look`.
 *          Offsets are [right, up, forward] in metres, measured from the anchor `at`:
 *            a place name (see PLACES in puna.js: hub (the Trading Post), readingRoom, emporium, kaimu, karas, punaSt, faithHouse,
 *            hiloRoad, hiloBay, goldenBar, hiloOffice, hiloBus, hiloBus19, honolii, mokuola,
 *            honArrive, honBus, honTheatre, honLookout, honCove, palmGuard, crbPile), 'player', 'npc' (the person you are talking to;
 *            "forward" points from them toward Iziah), or 'convo' (a side view of both speakers).
 *          A shot without `cam` keeps the previous camera.
 *   who + text   A line of dialogue. Waits for a tap, click, Space or Enter. who: '' is narration.
 *   title + sub  A title card in the middle of the screen.
 *   fade         'out' (to black) or 'in' (from black).
 *   wait         Seconds to hold a shot that has no dialogue.
 *   do           An action: 'unlockHilo', 'toHilo', 'toPuna', 'toHonokaa', 'toHiloFrom19', 'chapterComplete'.
 *
 * SHOPS: menus for KaRas Freshly Baked (Puna) and the Golden Shot Bar (Hilo Bayfront). Items cost Kanaka Coin and go in
 * the Bag. Effect types: speed, jump, gather (work faster), golden (speed + jump), trust (instant community trust).
 * The items below are SAMPLES for the game: replace names, prices and descriptions with the real menus.
 *
 * PALM GUARD: the coconut rhinoceros beetle (CRB) fight at Kaimū. Tune each difficulty in palmGuard.levels.
 * FIELD NOTES: short fact cards with sources, shown in the game and kept in the Bag.
 *
 * v1.0 additions (all editable here, no game code needed):
 *   rooster      Rooster, Iziah's companion: hint text per objective, area welcomes and rotating tips.
 *   studio       Savy Studio outfits: colours, headwear and the power-up each one gives while worn.
 *   mill         Master Mason's mill: lumber per big albizia, sale price, the albizia surfboard.
 *   hula         Mariell and Mahi's hula studio by the beach: lumber needed and the reward.
 *   surf         Honoliʻi Surf: the three sets, the final heat against Sushi, and the difficulty levels.
 * v1.2 addition:
 *   chickenRun   Dramalani Chicken Run in Honokaʻa: Mamacita's days, power-ups (bought with rainbow eggs), her lines and Rooster's calls.
 * v1.3 addition:
 *   zip          Zippin' Up, Connor's zipline across the gulch west of Honokaʻa: shots per ride, speed, rewards. Connor is in npcs and
 *                his first meeting is the cutscene zipMeet.
 * Characters marked "real person" in npcs need that person's okay on their look and lines before release.
 */
window.KHPA_STORY = {
  chapter: 'Chapter 1 · Ka Huakaʻi',

  /* Objectives, in order. {rr} = Reading Room documents read, {alb} = albizia saplings pulled, {surf} = Honoliʻi sets cleared.
   * ch overrides the chapter title; toast is the pop-up shown when the objective starts. */
  objectives: [
    { id: 'reading', text: 'Read 2 documents at the KHPA Reading Room ({rr}/2)', target: 'readingRoom' },
    { id: 'kaimu',   text: 'Go to Kaimū in Kalapana and talk to the kupuna', target: 'kupuna' },
    { id: 'faith',   text: 'Find Faith on Puna St', target: 'faith' },
    { id: 'hilo',    text: 'Meet Faith at the Highway 130 gate for a ride to Hilo (north end of Puna)', target: 'hiloRoad' },
    { id: 'jahrun',  text: 'Meet JAH Run at the Golden Shot Bar on the Bayfront', target: 'jahrun' },
    { id: 'office',  text: 'Take the two silver coins to the KHPA Office on Keawe St', target: 'hiloOffice' },
    { id: 'mano',    ch: 'Chapter 2 · Ka Nalu', toast: 'Chapter 2 · Ka Nalu', text: 'Pull every albizia sapling in Puna so the manō move on from Honoliʻi ({alb}/14)', target: 'albizia' },
    { id: 'surf',    ch: 'Chapter 2 · Ka Nalu', toast: 'Honoliʻi is open', text: 'Surf Honoliʻi: clear 3 sets, then beat Sushi in the final ({surf}/4)', target: 'honolii' },
    { id: 'volcano', ch: 'Chapter 2 · Ka Nalu', toast: 'The road to the volcano is open', text: 'Get a ride up Highway 11 to the volcano (the pull-off in Hilo)', target: 'hiloBus11' },
    /* The overlook step needs a hoʻokupu: the game shows "build the studio" or "join the ceremony" first if you don't have the lāʻī lei yet. */
    { id: 'overlook', ch: 'Chapter 2 · Ka Nalu', toast: 'New objective', text: 'Offer the hoʻokupu with Mariell and Mahi at the Kīlauea overlook', target: 'volOverlook',
      build: "Bring a hoʻokupu: help Mariell and Mahi build their hula studio (lumber {lumber}/24)", ceremony: "Bring a hoʻokupu: join the hula ceremony at Mariell and Mahi's studio" },
    /* v1.7: Chapter 3 · Ke Kauhale. The kauhale families farm papaya and pineapple; 5% of every sale goes to the Kingdom (a game
     * mechanic) and the rest grows the village, project by project. {harv} = harvests sold, {proj}/{projN} = village projects. */
    { id: 'ch3homes',   ch: 'Chapter 3 · Ke Kauhale', toast: 'Chapter 3 · Ke Kauhale', text: 'Build the kauhale homes in Hilo with Aunty Clarke', target: 'noe' },
    { id: 'ch3plant',   ch: 'Chapter 3 · Ke Kauhale', toast: 'New objective', text: 'Plant papaya and pineapple with the kauhale families', target: 'kauhaleFarm' },
    { id: 'ch3harvest', ch: 'Chapter 3 · Ke Kauhale', toast: 'New objective', text: 'Harvest with the kauhale families and sell at the farm stand ({harv}/3)', target: 'kauhaleFarm' },
    { id: 'ch3grow',    ch: 'Chapter 3 · Ke Kauhale', toast: 'Grow the village', text: 'Grow the village from the harvest: village projects {proj}/{projN}', target: 'kauhaleStand' },
    { id: 'done',       ch: 'Chapter 3 · Ke Kauhale', toast: 'Chapter 3 complete', text: 'Chapter 3 complete. The village keeps growing. More in the next update.', target: null }
  ],

  /* Characters. `at` is a place; `offset` is [right, forward] in metres from it. Colours are CSS colours. */
  npcs: {
    archivist: { name: 'Attorney General', role: 'KHPA Attorney General · keeper of the archive', at: 'readingRoom', offset: [5, 8], shirt: '#1f3557', pants: '#2b2b30', hair: '#2a1d14' },
    kupuna:    { name: 'Kupuna', role: 'wise man at Kaimū', at: 'kaimu', offset: [0, 5], shirt: '#ece4cc', pants: '#5a4632', hair: '#ecebe6' },
    /* v2.2: kūpuna storytellers (fictional elders, not real people). They point the way to hidden story stones; see lore below. */
    storyHilo: { name: 'Kupuna', role: 'storyteller at Wailoa', at: 'kamStatue', offset: [-8, 9], shirt: '#2f6b5f', pants: '#3a3a40', hair: '#d9d6cf' },
    storyHon:  { name: 'Kupuna', role: 'storyteller on Māmane Street', at: 'honTheatre', offset: [-9, 5], shirt: '#8a3b2e', pants: '#3a3a40', hair: '#d9d6cf', longHair: true },
    faith:     { name: 'Faith', role: 'Puna St', at: 'faithHouse', offset: [0, 9], shirt: '#7b2d4b', pants: '#7b2d4b', hair: '#1d1410', longHair: true },
    kumu:      { name: 'Kumu', role: 'Kula Mele, Emporium', at: 'emporium', offset: [-9, 8], shirt: '#2f6b3a', pants: '#3b3227', hair: '#3a2a20' },
    jahrun:    { name: 'JAH Run', role: 'Golden Shot Bar, Hilo Bayfront', at: 'goldenBar', offset: [3, 5.4], shirt: '#b3262b', pants: '#2b2b30', hair: '#1d1410', longHair: true, tam: true },
    /* v1.0. Real people: Savy, Mariell and Mahi need their okay on look and lines. Master Mason is written as a character. */
    /* v2.0: Savy, Mariell and Mahi have a tall, slender figure. Savy wears only grey, black and white: a white top, black trousers, grey
       and silver accents, glossy black heeled boots, a sleek high ponytail and small silver hoops. */
    savy:      { name: 'Savy', role: 'Savy Studio, Puna St', at: 'savyStudio', offset: [3.5, 7], shirt: '#f2f1ec', pants: '#1b1b1f', hair: '#120d0b', hairStyle: 'pony', figure: 'tall', shoes: 'heels', accents: { fiber: '#8e8e93', gold: '#c7c7cc', shoes: '#0e0e10' } },
    mason:     { name: 'Master Mason', role: "Mason's Mill, Highway 130", at: 'masonMill', offset: [-4, 9], shirt: '#7a5a2e', pants: '#3b3227', hair: '#3a2a20' },
    mariell:   { name: 'Mariell', role: 'Hula classes', at: 'hulaLot', offset: [-3, 9], shirt: '#b5446e', pants: '#f2e6d0', hair: '#1d1410', longHair: true, figure: 'tall' },
    mahi:      { name: 'Mahi', role: 'Hula classes', at: 'hulaLot', offset: [3, 9], shirt: '#1f6f5f', pants: '#f2e6d0', hair: '#2a1d14', longHair: true, figure: 'tall' },
    /* v1.3. Connor runs Zippin' Up (a fictional zipline). If Connor is a real person, he needs to okay his look and lines. */
    connor:    { name: 'Connor', role: "Zippin' Up, Honokaʻa", at: 'honZip', offset: [-3.5, 2], shirt: '#f08a24', pants: '#2b2b30', hair: '#3a2a20', head: 'helmet' },
    /* v1.7/v1.8. Aunty Clarke runs the Hilo kauhale (internal id 'noe'). If Aunty Clarke is a real person, she needs to okay her look and lines. */
    noe:       { name: 'Aunty Clarke', role: 'Kauhale organizer, Hilo', at: 'kauhale', offset: [-3, 10], shirt: '#3f7a3a', pants: '#2b2b30', hair: '#4a3a30', longHair: true },
    /* v2.3. Kinsley hosts Kins Lei, a keiki gymnastics studio on Keawe St in Hilo. If Kinsley is a real person, Kinsley needs to
       okay this look and these lines (the teal coach shirt and ponytail are placeholders). */
    kinsley:   { name: 'Kinsley', role: 'Kins Lei Gymnastics, Keawe St', at: 'kinsLei', offset: [-2.5, 4], shirt: '#1fb5a8', pants: '#1b1b1f', hair: '#2a1d14', hairStyle: 'pony' },
    /* v2.3 Chapter 4. Uncle Kalani keeps the longhouse and the harbor at Ka Lae. A fictional character, not a real person. */
    kalani:    { name: 'Uncle Kalani', role: 'Longhouse and harbor keeper, Ka Lae', at: 'kalLonghouse', offset: [7, 8], shirt: '#2f5d7a', pants: '#3b3227', hair: '#cfcac0' },
    duke:      { name: 'Bruddah Duke', role: 'Pig trapper, Ka Lae', at: 'kalArrive', offset: [40, -30], shirt: '#8a2f2a', pants: '#2b2b30', hair: '#1f1a16' },   // v3.0.3 (a big man: drawn a size up)
    /* v2.5 Mālama: three kupuna with yards to mow (they pay in silver coins), Kumu Hōkū at the Hale Kula, and Coach Kimo at the
       Hilo Moa Gym. All fictional. The kupuna stand in their yards (placed when the game starts). */
    tutuMalia: { name: 'Tūtū Malia', role: 'Kupuna, Puna', at: 'hub', offset: [-70, 50], shirt: '#b5446e', pants: '#3b3227', hair: '#e9e6df', longHair: true },
    uncleSonny: { name: 'Uncle Sonny', role: 'Kupuna, Hilo', at: 'kauhale', offset: [45, 25], shirt: '#e9dcc0', pants: '#4a3a24', hair: '#d9d6cf' },
    auntyLehua: { name: 'Aunty Lehua', role: 'Kupuna, Honokaʻa', at: 'honArrive', offset: [70, -20], shirt: '#2f6b3a', pants: '#2b2b30', hair: '#cfcac0', longHair: true },
    kumuHoku:  { name: 'Kumu Hōkū', role: 'Teacher, Hale Kula at Ka Lae', at: 'kalSchool', offset: [-4, 6], shirt: '#1f6f8b', pants: '#2b2b30', hair: '#1d1410', longHair: true },
    /* v2.6 Nā Kauhale: Aunty Clarke helps every community build its own longhouse and Hale Kula. Same Aunty Clarke as Hilo
       (internal id 'noe'); these are the spots she stands in Puna, Honokaʻa and Volcano (placed when the game starts). */
    clarkePuna: { name: 'Aunty Clarke', role: 'Kauhale organizer, Puna', at: 'hub', offset: [80, 40], shirt: '#3f7a3a', pants: '#2b2b30', hair: '#4a3a30', longHair: true },
    clarkeHon:  { name: 'Aunty Clarke', role: 'Kauhale organizer, Honokaʻa', at: 'honArrive', offset: [-60, 30], shirt: '#3f7a3a', pants: '#2b2b30', hair: '#4a3a30', longHair: true },
    clarkeVol:  { name: 'Aunty Clarke', role: 'Kauhale organizer, Volcano', at: 'volArrive', offset: [-50, -15], shirt: '#3f7a3a', pants: '#2b2b30', hair: '#4a3a30', longHair: true },
    minister:   { name: 'Minister of Foreign Affairs', role: 'KHPA Office · Foreign Affairs', at: 'offMinister', offset: [0, 0], shirt: '#2f6b8a', pants: '#2b2b30', hair: '#1d1410' },   // v3.4 (a big man: drawn a size up)
    offClerk:   { name: 'KHPA Clerk', role: 'KHPA Office · Registration & Licensing', at: 'offClerk', offset: [0, 0], shirt: '#1f3557', pants: '#2b2b30', hair: '#3a2a20', longHair: true },   // v3.4
    clarkeKona: { name: 'Aunty Clarke', role: 'Kauhale organizer, Kona', at: 'konaTown', offset: [-40, 40], shirt: '#3f7a3a', pants: '#2b2b30', hair: '#4a3a30', longHair: true },   // v3.1
    zwManager: { name: 'Plant Manager', role: 'Zero-Waste Center, Hilo', at: 'zwManager', offset: [0, 0], shirt: '#2f6b3a', pants: '#2b2b30', hair: '#2a1d14', head: 'cap' },   // v4.0 Chapter 7 (a role, not a real person)
    zwCrew:    { name: 'Line Lead', role: 'Zero-Waste Center · sorting line', at: 'zwCrew', offset: [0, 0], shirt: '#e8c02a', pants: '#2b2b30', hair: '#1d1410', longHair: true },   // v4.0
    coachKimo: { name: 'Coach Kimo', role: 'Gym leader, Hilo Moa Gym', at: 'moaGym', offset: [-6, 7], shirt: '#2f4a6b', pants: '#1b1b1f', hair: '#1d1410', head: 'cap' },
  },

  /* What each character says when there is no story scene for them right now. */
  lines: {
    archivist: { before: 'Aloha. I am the Attorney General, and I keep the archive. The documents are inside. Read any two, then come talk to me.', after: 'Come back any time. The archive keeps growing, and my office at the KHPA Office in Hilo is always open.' },
    kupuna:    { steward: ['I heard an ʻamakihi this morning, first time in years. You did that.', 'Lehua blooming at Kaimū again. My tūtū would cry to see it.', 'The forest is singing. Mālama ʻāina, and it takes care of us.'],
                 before: 'Aloha. Go read at the KHPA Reading Room first, then come talk story.', after: 'Faith is waiting on Puna St.',
                 beetles: 'The niu first. Guard them at the Palm Guard post, then bag that green waste pile. Then we talk story.',
                 pile: 'You saved the niu. Now bag that green waste pile, or the beetles will breed there again.' },
    jahrun:    { steward: ['Word is Puna is getting green again. Golden shot on the house for that news!', 'People coming up from Puna say the birds wake them now. JAH bless.', 'Puna flourishing, Hilo flourishing. One love, one land.'],
                 after: 'Need a boost? Step up to the bar.', bye: 'JAH Rastafari!' },   // bye: JAH Run ends every conversation with it
    faith:     { steward: ['Did you hear the birds on Puna St? Little yellow-green ones.', 'The neighbors are planting natives in their yards now. You started something.', 'Puna looks like the old pictures again. Mahalo, Iziah.'],
                 before: 'Aloha. I think the kupuna at Kaimū is looking for you.', after: "I will meet you at the Highway 130 gate and drive you to Hilo. The kupuna's silver coins will pay for your KHPA ID and your driving certificate at the office there." },
    savy:      { after: 'Try something on. Some of these fits come with a boost.' },
    mason:     { steward: ['Less albizia, less limbs on the road after a storm. My saw thanks you.', 'Young ones too big to pull? Take a koʻi and an ʻōʻō to them. I sell both.', 'Native wood coming back. Someday we carve ʻōhiʻa again, the right way.'],
                 after: 'Big albizia by the road? Call me over and I will take it down safe, then mill it into lumber.',
                 notReady: 'Not yet. When the whole community stands behind you, I will drop those trees. Community trust {t} of {need}.' },
    kalani:    { ki: 'Kī first, along both sides of the longhouse. The cuttings are by the door.', mow: 'Mow, then empty your bag into the digester. Watch the gas dome fill up.',
                 grow: 'Next we build the Mīkini Wai Wela by the digester: hot water and lights for every hale, all on biogas.', machine: 'Keep the digester fed and the machine runs. Kumu Hōkū has the Hale Kula open for the keiki now.', done: 'Hoʻoulu. You made it grow. Come sit in the hale ʻāina any time.' },
    kumuHoku:  { before: 'Aloha! The Hale Kula opens when the village has hot water and lights. Then the keiki come to learn.', open: 'Four trades keep a village going: mahiʻai, kamanā, ikehu and aquaponics. Help me teach them.',
                 done: 'The keiki run Ka Lae now: the gardens, the wall, the digester and the tanks. That is sustainable.' },
    coachKimo: { meet: 'Aloha, welcome to the Hilo Moa Gym! Friendly battles only: no moa gets hurt. Block beats Attack, Super beats Block, Attack beats Super. Bumped off the stage, a moa floats back on a cloud.' },
    kinsley:   { after: 'Back for class? Floor, beam and trampoline are all set up. Stars in every event!',
                 ribbon: 'You wear that Kins Lei proud. Come show the keiki a cartwheel any time.',
                 night: 'Class is over for tonight. The keiki come back in the morning!' },
    noe:       { after: 'Homes built: {n} of {homes}. Each one takes {need} albizia boards, and you have {lumber}. Master Mason can take down the big albizia around town.',
                 done: 'Look at them on their porches. A roof, a door that locks, neighbors who look out for each other. Mahalo, Iziah.',
                 next: 'Come talk to me once Chapter 2 is done. The families have big plans for this land.' },
    mariell:   { steward: ['The keiki asked what bird that was. An ʻamakihi! We are writing a mele about it.', 'We picked ʻilima for lei from up the road. It is coming back.', 'Dance for the forest today. It is dancing back.'],
                 before: 'Aloha! This lot is going to be our hula studio, right by the beach.', after: 'Every board of lumber gets us closer.', built: 'Class is in session. Mahalo for building this with us.' },
    connor:    { after: "Back for another run? Hold F at the tower. Shoot right after you pass the falls.", done: "That selfie is up on the Zippin' Up wall. Come zip any time!" },
    mahi:      { before: 'Aloha! We teach hula, and we need a home for our classes.', after: 'Master Mason mills the lumber. We need 24 boards.', built: 'The keiki have a place to dance now. Mahalo nui.' }
  },

  /* Menus. SAMPLE items for the game: replace with the real KaRas and Golden Shot menus. Prices are Kanaka Coin (in-game only). */
  shops: {
    karas: {
      name: 'KaRas Freshly Baked', sub: 'Bake stand · Black Sands, Puna',
      items: [
        { id: 'banana-bread', name: 'Banana Bread', price: 12, desc: 'A thick slice, still warm.', food: 35, effect: { type: 'speed', secs: 60 } },
        { id: 'sweet-bread', name: 'Coconut Sweet Bread', price: 15, desc: 'Soft and sweet.', food: 35, effect: { type: 'jump', secs: 60 } },
        { id: 'macnut-cookie', name: 'Mac Nut Cookie', price: 8, desc: 'Crunchy and buttery.', food: 15, effect: { type: 'gather', secs: 90 } },
        { id: 'laulau', name: 'Laulau Plate', price: 18, desc: 'Laulau wrapped in lūʻau (kalo leaves) and kī, fresh out of the steamer.', food: 60, effect: { type: 'food', amount: 60 } },   // v3.0
        { id: 'share-box', name: 'Share Box', price: 20, desc: 'A box of treats to pass around the neighbourhood.', effect: { type: 'trust', amount: 10 } }
      ]
    },
    golden: {
      name: 'Golden Shot Bar', sub: 'Hilo Bayfront · with JAH Run',
      items: [
        { id: 'golden-shot', name: 'Golden Shot', price: 18, desc: 'The house shot.', food: 5, effect: { type: 'golden', secs: 75 } },
        { id: 'ginger-shot', name: 'Ginger Shot', price: 10, desc: 'Sharp and bright.', food: 5, effect: { type: 'gather', secs: 90 } },
        { id: 'coconut-water', name: 'Coconut Water', price: 6, desc: 'Cold, straight from the niu.', food: 10, effect: { type: 'speed', secs: 40 } }
      ]
    }
  },

  /* Title cards (title / sub) say what is happening (Meet Connor, Asking for a ride), not the name of the place. */
  cutscenes: {
    intro: [
      { fade: 'in', title: 'Chapter 1', sub: 'Ka Huakaʻi · The Journey', cam: { at: 'hub', from: [0, 70, 150], to: [0, 50, 105], look: [0, 0, -20], dur: 5 }, wait: 3.4 },
      { cam: { at: 'player', from: [2.4, 2.6, 6.2], to: [1.6, 2.4, 4.6], look: [0, 2.2, 0], dur: 3 }, who: 'Iziah', text: 'Puna. Before I go anywhere, I need to know where I stand.' },
      { cam: { at: 'readingRoom', from: [12, 9, 30], to: [7, 6, 20], look: [0, 3, 0], dur: 3.5 }, who: '', text: "Read up on the Kingdom's documents at the KHPA Reading Room, next to the Trading Post." }
    ],

    afterReading: [
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Attorney General', text: 'Two documents already. Most people only read the titles.' },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Attorney General', text: 'Paper keeps the words. People keep the meaning.' },
      { who: 'Attorney General', text: 'There is a kupuna at Kaimū in Kalapana who asked to meet whoever came in here to read. Follow the road down to the black sand.' },
      { cam: { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 }, who: 'Iziah', text: "Kaimū. I'm on my way." }
    ],

    kupuna: [
      { cam: { at: 'kaimu', from: [16, 8, 24], to: [10, 5, 16], look: [0, 2, 0], dur: 3.5 }, title: 'Meet the kupuna', sub: 'A story the land keeps', wait: 2.6 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Kupuna', text: "Aloha. You're the one who has been reading at the KHPA room." },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Kupuna', text: 'Words on paper are a beginning. The land keeps its own record. Lava filled Kaimū Bay in 1990. New black sand came, and people planted coconuts on it.' },
      { who: 'Kupuna', text: 'And you saved the niu and bagged that pile. Now the beetles have nowhere to breed. That tells me who you are.' },
      { cam: { at: 'npc', from: [1.2, 2.5, 5.6], to: [1.0, 2.4, 5.0], look: [0, 2.1, 0], dur: 2 }, who: 'Kupuna', text: 'Here, two silver coins. Keep them safe and take them to the KHPA Office in Hilo: one for your KHPA ID, one for your Motor Vehicle Operator\'s Certificate.' },
      { title: 'Two silver coins', sub: "The kupuna's gift: your KHPA ID and your driving certificate, at the office in Hilo", wait: 2.6, do: 'giveSilver' },   // v2.0
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Kupuna', text: 'Go see Faith on Puna St. She will know where you need to go next.' },
      { cam: { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 }, who: 'Iziah', text: 'Faith, on Puna St. Mahalo, Uncle.' }
    ],

    /* v1.7: at first the kupuna asks for help with the palms; he talks about Faith only after the green waste pile is bagged. */
    kupunaBeetles: [
      { cam: { at: 'kaimu', from: [16, 8, 24], to: [10, 5, 16], look: [0, 2, 0], dur: 3.5 }, title: 'Meet the kupuna', sub: 'A story the land keeps', wait: 2.6 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Kupuna', text: "Aloha. You're the one who has been reading at the KHPA room." },
      { cam: { at: 'palmGuard', from: [4, 5, -7], to: [2, 5.5, -3], look: [0, 7, 18], dur: 3.5 }, who: 'Kupuna', text: 'Before we talk story, look at the niu. Coconut rhinoceros beetles are boring into the crowns.' },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Kupuna', text: 'They breed in that green waste pile by the palms. Guard the niu at the Palm Guard post, then bag up the pile. Then come see me.' },
      { cam: { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 }, who: 'Iziah', text: "The palms first, then the pile. I'm on it, Uncle." }
    ],

    /* v1.7: the Hilo kauhale with Aunty Clarke */
    kauhaleMeet: [
      { cam: { at: 'kauhale', from: [18, 9, 26], to: [12, 7, 19], look: [0, 1.5, 0], dur: 3.4 }, title: 'A village of small homes', sub: 'Neighbors helping neighbors', wait: 2.6 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Aunty Clarke', text: "Aloha! I'm Clarke, but everybody calls me Aunty. Some of our neighbors here in Hilo have no home right now: kūpuna, working families, keiki." },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Aunty Clarke', text: 'This lot will be a kauhale: small homes around a shared hale, so people can get back on their feet together.' },
      { cam: { at: 'kauhale', from: [-10, 5, 12], to: [-6, 4.5, 9], look: [0, 1, 0], dur: 3 }, who: 'Aunty Clarke', text: 'We need lumber. The big albizia around the edges of town are invasive and drop limbs in storms. Master Mason can take them down and mill them. Six boards build a home.' },
      { cam: { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 }, who: 'Iziah', text: "Albizia into homes. I'll get Master Mason on it, Aunty." }
    ],
    kauhaleDone: [
      { cam: { at: 'kauhale', from: [22, 10, 28], to: [14, 7, 20], look: [0, 1.5, 0], dur: 3.6 }, title: 'Home', sub: 'The kauhale is complete', wait: 2.8 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Aunty Clarke', text: 'Four homes, built from trees that were crowding out the forest.' },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Aunty Clarke', text: 'Tonight four families sleep under their own roofs. That is what this is all about.' },
      { cam: { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 }, who: 'Iziah', text: 'Built by the whole community. Mahalo, Aunty.' }
    ],

    /* v1.7 Chapter 3 */
    villageStart: [
      { cam: { at: 'kauhale', from: [-20, 9, 24], to: [-12, 7, 18], look: [0, 1.5, -10], dur: 3.4 }, title: 'Chapter 3 · Ke Kauhale', sub: 'A village grows from the ground up', wait: 2.8 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Aunty Clarke', text: 'The families have roofs now. Next they want to feed themselves, and earn a living from this land.' },
      { cam: { at: 'kauhaleFarm', from: [10, 7, 16], to: [6, 6, 11], look: [0, 1, 0], dur: 3 }, who: 'Aunty Clarke', text: 'Papaya and pineapple, right up the hill. We harvest together and sell at our own farm stand.' },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Aunty Clarke', text: 'Five percent of every sale goes to the Kingdom, to build and grow a harbor at South Point. The rest stays here and grows the village: a kitchen, water, more homes, a school, all of it.' },
      { cam: { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 }, who: 'Iziah', text: 'From the first seedling to the gathering hale. Let us plant, Aunty.' }
    ],
    villageDone: [
      { cam: { at: 'kauhale', from: [34, 18, 40], to: [20, 12, 28], look: [0, 1.5, -10], dur: 4 }, title: 'Ke Kauhale', sub: 'The village is whole', wait: 3.2 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Aunty Clarke', text: 'Look at it, Iziah. Homes, a kitchen, water, a school and a place to gather, paid for with our own harvest.' },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Aunty Clarke', text: 'And every sale sent its share to the harbor at South Point. A village that gives back is a village that lasts.' },
      { cam: { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 }, who: 'Iziah', text: 'Built by all of us. Mahalo, Aunty.' },
      { title: 'End of Chapter 3', sub: 'Ke Kauhale', wait: 3, do: 'chapter3Complete' }
    ],

    faith: [
      { cam: { at: 'punaSt', from: [-14, 7, 20], to: [-9, 4.5, 13], look: [0, 2, 0], dur: 3 }, title: 'Meet Faith', sub: 'She has your next step', wait: 2.2 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Faith', text: 'Aloha, Iziah. The kupuna sent word you were coming.' },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Faith', text: "You've read the papers and stood on the new land. Now go see where the work happens today." },
      { who: 'Faith', text: 'Go to Hilo. Find the KHPA Office on Keawe Street.' },
      { who: 'Faith', text: "No wheels, no ID yet? Then you ride with me, the way neighbors do. I'm driving to Hilo: meet me at the Highway 130 gate.", do: 'unlockHilo' },
      { cam: { at: 'hiloRoad', from: [0, 16, 30], to: [0, 10, 20], look: [0, 2, 0], dur: 3 }, title: 'A ride to the next town', sub: 'Faith will wait at the gate', wait: 2.6 }
    ],

    toHilo: [
      { fade: 'out', wait: 0.9 },
      { title: 'On the road', sub: 'On the way to the next town', wait: 2.2, do: 'toHilo' },
      { fade: 'in', cam: { at: 'hiloBay', from: [0, 45, 130], to: [0, 30, 85], look: [0, 0, -40], dur: 5 }, title: 'You have arrived', sub: 'Someone is waving you over', wait: 3.6 },
      { cam: { at: 'player', from: [2.2, 2.6, 6], to: [1.5, 2.4, 4.6], look: [0, 2.2, 0], dur: 2.5 }, who: 'Iziah', text: "Hilo Bay. Someone's waving from the Bayfront." }
    ],

    /* v1.7: no wheels and no ID yet, so Iziah hitches a ride with Faith */
    toHiloFaith: [
      { fade: 'out', wait: 0.9 },
      { title: 'Riding with Faith', sub: 'No wheels yet, so you hitch a ride', wait: 2.4, do: 'toHilo' },
      { fade: 'in', cam: { at: 'hiloBay', from: [0, 45, 130], to: [0, 30, 85], look: [0, 0, -40], dur: 5 }, title: 'You have arrived', sub: 'Someone is waving you over', wait: 3.6 },
      { cam: { at: 'player', from: [2.2, 2.6, 6], to: [1.5, 2.4, 4.6], look: [0, 2.2, 0], dur: 2.5 }, who: 'Faith', text: "Here we are. Take the kupuna's two silver coins to the office on Keawe Street: one for your KHPA ID, one for your driving certificate. Mālama pono, Iziah." },
      { who: 'Iziah', text: "Mahalo for the ride, Faith. Someone's waving from the Bayfront." }
    ],
    toPunaFaith: [
      { fade: 'out', wait: 0.9 },
      { title: 'Riding with Faith', sub: 'Heading back home', wait: 1.8, do: 'toPuna' },
      { fade: 'in', cam: { at: 'player', from: [2.4, 3, 7], to: [1.6, 2.6, 5], look: [0, 2.2, 0], dur: 2 }, wait: 1.6 }
    ],

    toPuna: [
      { fade: 'out', wait: 0.9 },
      { title: 'On the road', sub: 'Heading back home', wait: 1.8, do: 'toPuna' },
      { fade: 'in', cam: { at: 'player', from: [2.4, 3, 7], to: [1.6, 2.6, 5], look: [0, 2.2, 0], dur: 2 }, wait: 1.6 }
    ],

    jahrun: [
      { cam: { at: 'goldenBar', from: [10, 6, 22], to: [6, 4, 15], look: [0, 3, 0], dur: 3 }, title: 'JAH Run welcomes you', sub: 'A golden shot for the road', wait: 2.4 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'JAH Run', text: 'Iziah! Welcome to the Kingdom!' },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'JAH Run', text: 'Faith said you were coming. Hilo moves at its own pace. Take a golden shot for the road.' },
      { who: 'JAH Run', text: 'The KHPA Office is one block up, on Keawe Street. Go on, they are expecting you.' },
      { cam: { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 }, who: 'Iziah', text: 'Mahalo, JAH Run.' },
      { cam: { at: 'npc', from: [1.2, 2.5, 5.6], to: [1.0, 2.4, 5.0], look: [0, 2.1, 0], dur: 1.8 }, who: 'JAH Run', text: 'JAH Rastafari!' }
    ],

    officeWelcome: [   // v3.4: the first time you walk into the KHPA Office
      { cam: { at: 'npc', from: [2.6, 3.4, 7.4], to: [1.8, 3.0, 5.6], look: [0, 2.6, 0], dur: 3 }, who: 'Minister of Foreign Affairs', text: 'Aloha, e komo mai! Welcome to my country, Ko Hawaiʻi Pae ʻĀina.' },
      { who: 'Minister of Foreign Affairs', text: 'I am the Minister of Foreign Affairs. Everyone who comes through that door is welcomed like family.' },
      { who: 'Minister of Foreign Affairs', text: 'Next door is the Attorney General. He keeps the archive, and he will tell you how to keep your licenses in order.' },
      { cam: { at: 'player', from: [-1.8, 2.2, 4.4], to: [-1.4, 2.0, 3.8], look: [0.4, 1.4, 0], dur: 2.2 }, who: 'Rooster', text: 'Ho, dass one big welcome! Mahalo, Minister.' }
    ],
    officeId: [   // v3.4: Chapter 1 ends at the counter: the photo is on the ID now
      { cam: { at: 'npc', from: [1.8, 2.8, 5.6], to: [1.3, 2.5, 4.4], look: [0, 2.2, 0], dur: 2.4 }, who: 'KHPA Clerk', text: 'Aloha! Your photo came out nice. One silver coin for your KHPA ID, yes? Keep the other for your Motor Vehicle Operator\'s Certificate.' },
      { cam: { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 }, who: 'Iziah', text: "Here is one of the kupuna's silver coins." },
      { title: 'KHPA ID issued', sub: "Your photo is on it. Paid with one of the kupuna's silver coins; the other pays for your driving certificate", wait: 2.8, do: 'giveId' },
      { cam: { at: 'npc', from: [1.8, 2.8, 5.6], to: [1.3, 2.5, 4.4], look: [0, 2.2, 0], dur: 2.4 }, who: 'KHPA Clerk', text: "One more thing: the Road Inspector is out front with the test truck. You can take the road test for your Motor Vehicle Operator's Certificate today too." },
      { title: 'End of Chapter 1', sub: 'Chapter 2 · Ka Nalu begins', wait: 3, do: 'chapterComplete' },
      { cam: { at: 'player', from: [-1.8, 1.8, 4.2], to: [-1.4, 1.6, 3.6], look: [0.6, 1, 0], dur: 2.4 }, who: 'Rooster', text: 'Bok! Word on the Bayfront: manō in the lineup at Honoliʻi, so the water is closed. Folks say they move on once every albizia sapling is out of Hilo. Let\'s go see!' }
    ],
    hiloOffice: [
      { cam: { at: 'hiloOffice', from: [8, 6, 20], to: [4, 4, 12], look: [0, 3, 0], dur: 3.2 }, title: 'You found the office', sub: 'The place Faith told you about', wait: 2.8 },
      { cam: { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 }, who: 'Iziah', text: "This is the place Faith meant. Here is one of the kupuna's silver coins for my ID." },
      { title: 'KHPA ID issued', sub: "Paid with one of the kupuna's silver coins; the other pays for your driving certificate", wait: 2.8, do: 'giveId' },
      { who: 'KHPA Clerk', text: "The Road Inspector is out front with the test truck. You can take the road test for your Motor Vehicle Operator's Certificate today too." },
      { title: 'End of Chapter 1', sub: 'Chapter 2 · Ka Nalu begins', wait: 3, do: 'chapterComplete' },
      { cam: { at: 'player', from: [-1.8, 1.8, 4.2], to: [-1.4, 1.6, 3.6], look: [0.6, 1, 0], dur: 2.4 }, who: 'Rooster', text: 'Bok! Word on the Bayfront: manō in the lineup at Honoliʻi, so the water is closed. Folks say they move on once every albizia sapling in Puna is pulled.' }
    ],

    toHonokaa: [
      { fade: 'out', wait: 0.9 },
      { title: 'On the road', sub: 'Up the coast to the next town', wait: 2.2, do: 'toHonokaa' },
      { fade: 'in', cam: { at: 'honLookout', from: [30, 38, 70], to: [18, 30, 52], look: [0, 0, -40], dur: 5 }, title: 'You have arrived', sub: 'A small town above the sea cliffs', wait: 3.4 },
      { cam: { at: 'player', from: [2.2, 2.6, 6], to: [1.5, 2.4, 4.6], look: [0, 2.2, 0], dur: 2.5 }, who: 'Iziah', text: 'Honokaʻa. Sea cliffs all the way down the coast.' }
    ],

    toHiloFrom19: [
      { fade: 'out', wait: 0.9 },
      { title: 'On the road', sub: 'Back down the coast', wait: 1.8, do: 'toHiloFrom19' },
      { fade: 'in', cam: { at: 'player', from: [2.4, 3, 7], to: [1.6, 2.6, 5], look: [0, 2.2, 0], dur: 2 }, wait: 1.6 }
    ],

    /* v1.0: Rooster joins */
    roosterJoin: [
      { cam: { at: 'player', from: [2.8, 1.6, 4.8], to: [2.2, 1.4, 3.6], look: [-1.2, 0.8, -1], dur: 2.4 }, who: 'Rooster', text: 'Bok bok! Rooster here. I am riding with you from now on.' },
      { cam: { at: 'player', from: [2.2, 1.6, 4.2], to: [1.8, 1.5, 3.6], look: [-1.2, 0.9, -1], dur: 2 }, who: 'Rooster', text: 'Need a tip? Press H, or tap Hint. And in a fight, I peck the low ones.' }
    ],
    /* Master Mason */
    masonMeet: [
      { cam: { at: 'masonMill', from: [10, 7, 22], to: [6, 5, 15], look: [0, 3, 0], dur: 2.6 }, title: 'Meet Master Mason', sub: 'He takes down the big albizia', wait: 2.2 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Master Mason', text: 'Those big albizia along the road? Too big to pull, and they drop limbs in a storm.' },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Master Mason', text: 'Show me a tree and call me over. I will take it down safe and mill the logs into lumber.' },
      { cam: { at: 'convo', from: [0, 2.4, 7.5], to: [0, 2.2, 6.5], look: [0, 1.9, 0], dur: 2.5 }, who: 'Master Mason', text: 'Lumber sells here, I shape boards from it, and folks always need it for building.' },
      { cam: { at: 'npc', from: [1.2, 2.5, 5.6], to: [1, 2.4, 4.8], look: [0, 2.1, 0], dur: 2.5 }, who: 'Master Mason', text: 'One thing. I only drop trees for someone the whole community stands behind. Earn full community support, then call me over.' }
    ],
    masonFell: [
      { cam: { at: 'fellSite', from: [-8, 6, -16], to: [-6, 5, -12], look: [0, 6, 6], dur: 2.4 }, who: 'Master Mason', text: 'Stand back, behind me. I drop it away from the road.' },
      { cam: { at: 'fellSite', from: [-16, 9, -10], to: [-18, 8, -6], look: [0, 4, 6], dur: 2.4 }, title: 'Timber', sub: 'Big albizia down', wait: 2.4, do: 'fellTree' },
      { cam: { at: 'fellSite', from: [-6, 3, -8], to: [-5, 2.8, -6], look: [0, 1, 6], dur: 2 }, who: 'Master Mason', text: 'Good, clean drop. I will mill these logs at the yard. That is lumber for you.', do: 'millTree' }
    ],
    /* Mariell and Mahi's hula studio */
    hulaMeet: [
      { cam: { at: 'hulaLot', from: [12, 7, 20], to: [8, 5, 14], look: [0, 2, 0], dur: 2.6 }, title: 'Meet Mariell and Mahi', sub: 'They need a studio for their hula classes', wait: 2.2 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Mariell', text: 'Aloha! We teach hula, and this lot by the beach is where our studio is going to stand.' },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Mahi', text: 'We need 24 boards of lumber for the floor and the frame. Master Mason mills it from those big albizia.' },
      { cam: { at: 'convo', from: [0, 2.4, 7.5], to: [0, 2.2, 6.5], look: [0, 1.9, 0], dur: 2.5 }, who: 'Mariell', text: 'Bring the lumber here and we will build it together. The whole community will come.' }
    ],
    hulaBuild: [
      { fade: 'out', wait: 0.9 },
      { title: 'Building the studio', sub: 'Floor, posts and roof', wait: 2.4, do: 'buildHula' },
      { fade: 'in', cam: { at: 'hulaLot', from: [16, 8, 22], to: [10, 5, 15], look: [0, 2.5, 0], dur: 3 }, wait: 2.6 },
      { cam: { at: 'hulaLot', from: [6, 3, 12], to: [4, 2.8, 9], look: [0, 1.8, 0], dur: 2.5 }, who: 'Mahi', text: 'Look at it. A real floor to dance on, right by the ocean.' },
      { cam: { at: 'hulaLot', from: [-6, 3, 12], to: [-4, 2.8, 9], look: [0, 1.8, 0], dur: 2.5 }, who: 'Mariell', text: 'Mahalo, Iziah. Our first class starts now, and everyone is welcome.', do: 'openHula' },
      { title: 'Hula studio open', sub: 'Mariell and Mahi · by the beach', wait: 2.6 }
    ],
    hulaClass: [
      { cam: { at: 'hulaLot', from: [8, 3.4, 14], to: [5, 3, 10], look: [0, 2, 0], dur: 4 }, who: '', text: 'Class is in session. The studio is full.' }
    ],
    /* After the studio opens: Iziah dances with the class and receives a lei poʻo of lāʻī (ti leaves) and a kukui nut lei.
     * dance: true makes Iziah dance during that shot. */
    hulaCeremony: [
      { cam: { at: 'hulaLot', from: [14, 6, 18], to: [9, 4.5, 12], look: [0, 2, 0], dur: 3 }, title: 'Hula ceremony', sub: 'Dance with the class', wait: 2.4 },
      { cam: { at: 'player', from: [2.4, 2.4, 5.6], to: [1.8, 2.2, 4.6], look: [0, 1.8, 0], dur: 2.5 }, who: 'Mariell', text: 'Come dance with the class, Iziah. Follow our hands and feel the steps.', dance: true },
      { cam: { at: 'hulaLot', from: [-10, 4, 12], to: [10, 4, 12], look: [0, 1.8, 0], dur: 5 }, who: '', text: 'The whole class dances together, Iziah in the back row.', dance: true },
      { cam: { at: 'player', from: [1.6, 2.4, 4.4], to: [1.3, 2.3, 3.8], look: [0, 2.1, 0], dur: 2.5 }, who: 'Mahi', text: 'For you: a lei poʻo the class made from lāʻī, and a kukui nut lei to wear. You helped build this place.', do: 'giveLei', dance: false },
      { cam: { at: 'player', from: [-1.6, 2.4, 4.4], to: [-1.3, 2.3, 3.8], look: [0, 2.1, 0], dur: 2.5 }, who: 'Mariell', text: 'When you go up to Kīlauea, we go with you. Our hula and this lāʻī lei will be the hoʻokupu, and we leave nothing else behind.' },
      { title: 'Lei received', sub: 'Lei poʻo of lāʻī · kukui nut lei', wait: 2.4 }
    ],
    /* At the Kīlauea overlook, led by Mariell and Mahi. Mariell and Mahi walk up with Iziah for this scene. */
    hookupu: [
      { cam: { at: 'volOverlook', from: [14, 6, 12], to: [8, 5, 8], look: [0, 1.5, -10], dur: 3 }, title: 'Making an offering', sub: 'Mariell and Mahi lead the hoʻokupu', wait: 2.4 },
      { cam: { at: 'player', from: [2.4, 2.4, 5.6], to: [1.8, 2.2, 4.6], look: [0, 1.8, -2], dur: 2.5 }, who: 'Mariell', text: 'We ask permission to be here, and we come with aloha.' },
      { cam: { at: 'volOverlook', from: [0, 7, 12], to: [0, 5, 7], look: [0, 0, -40], dur: 5 }, who: '', text: 'Mariell, Mahi and Iziah dance their hula at the rail, facing Halemaʻumaʻu.', dance: true },
      { cam: { at: 'player', from: [1.6, 2.2, 4.2], to: [1.3, 2.0, 3.6], look: [0, 1.2, -1], dur: 2.5 }, who: 'Mahi', text: 'Now the lāʻī lei. Lay it down gently, and take nothing from here.', do: 'offerLei', dance: false },
      { cam: { at: 'volOverlook', from: [0, 8, -6], to: [0, 10, 3], look: [-24, -40, 150], dur: 4 }, who: '', text: 'A moment of quiet. Steam drifts across the crater.' },
      { title: 'Hoʻokupu offered', sub: 'Led by Mariell and Mahi', wait: 2.4 }
    ],
    /* Honoliʻi and the volcano */
    /* v2.0: the last albizia sapling in Puna comes out: a cinematic down the coast to Hilo (manō lines added in code if relevant) */
    albiziaClear: [
      { cam: { at: 'hub', from: [70, 75, 60], to: [20, 58, -20], look: [0, 0, -80], dur: 4.4 }, title: 'Every sapling pulled', sub: 'The native forest breathes again', wait: 3.8 },
      { cam: { at: 'kaimu', from: [-40, 28, 50], to: [-14, 18, 26], look: [0, 4, 0], dur: 4 }, who: '', text: 'With the albizia gone, ʻōhiʻa, hāpuʻu and the plants under them get their light back.', wait: 4 },
      { fade: 'out', wait: 0.8 },
      { fade: 'in', cam: { at: 'hiloBay', from: [60, 50, 140], to: [-30, 32, 90], look: [0, 0, -40], dur: 4.6 }, title: 'Down the coast', sub: 'The news travels fast', wait: 3.8 }
    ],
    /* v2.0: the manō move on, as a cinematic down the coast to Hilo. Honoliʻi frame: forward = out to sea, right = down the coast
       toward downtown Hilo. 'manoExit' starts them swimming out; 'manoGone' ends it so the surfers paddle back out. */
    manoLeave: [
      { fade: 'in', cam: { at: 'honolii', from: [-70, 46, -20], to: [-40, 30, 20], look: [10, 0, 90], dur: 4.4 }, title: 'Honoliʻi', sub: 'Word travels down the coast from Puna', wait: 3.4, do: 'manoExit' },
      { cam: { at: 'honolii', from: [34, 3.5, 58], to: [18, 2.6, 72], look: [4, 0.5, 92], dur: 4.2 }, who: '', text: 'With every albizia sapling in Puna pulled, the manō turn from the lineup toward deep water.', wait: 4.2 },
      { cam: { at: 'honolii', from: [-6, 7, 78], to: [-2, 12, 126], look: [6, -1, 180], dur: 4.6 }, title: 'The manō move on', sub: 'Back out to the deep blue', wait: 4.2 },
      { cam: { at: 'honolii', from: [20, 70, 120], to: [150, 95, 70], look: [255, 0, 10], dur: 5.2 }, title: 'Hilo Bay', sub: 'From Honoliʻi down to the Bayfront, the water is open again', wait: 4.6 },
      { fade: 'out', wait: 0.7, do: 'manoGone' },
      { fade: 'in', cam: { at: 'honolii', from: [-16, 4, 26], to: [-8, 3, 40], look: [2, 0, 75], dur: 3.2 }, who: 'Rooster', text: 'The manō headed back out to deep water. Honoliʻi is open. Go surf!' }
    ],
    toVolcano: [
      { fade: 'out', wait: 0.9 },
      { title: 'On the road', sub: 'Up the mountain to the volcano', wait: 2.2, do: 'toVolcano' },
      { fade: 'in', cam: { at: 'volOverlook', from: [40, 50, 60], to: [20, 40, 20], look: [0, -20, -110], dur: 4 }, title: 'You have reached the volcano', sub: 'Home of Pele, in Hawaiian tradition: walk softly', wait: 3.2 },
      { cam: { at: 'player', from: [2.4, 2.6, 6.2], to: [1.6, 2.4, 4.6], look: [0, 2.2, 0], dur: 2.4 }, who: 'Rooster', text: 'We walk soft here. Stay on the trail, keep behind the rail.' }
    ],
    /* v1.7: plays after Iziah beats Sushi on Hard at Honoliʻi. The camera is over the caldera (forward = toward the crater). */
    eruption: [
      { fade: 'in', cam: { at: 'volOverlook', from: [70, 70, -40], to: [40, 55, 10], look: [-20, -40, 150], dur: 4.5 }, title: 'The ground shakes', sub: 'Far up the mountain, the crater wakes', wait: 3.4 },
      { cam: { at: 'volOverlook', from: [-90, 10, 110], to: [-70, 6, 125], look: [-18, -20, 155], dur: 5 }, who: '', text: 'Lava fountains burst from a vent on the crater floor, and the plume climbs into the sky.', wait: 5 },
      { cam: { at: 'volOverlook', from: [3, 4, -4], to: [2, 4.5, 2], look: [-18, -15, 155], dur: 5 }, who: '', text: 'Watch from the overlook, behind the rail. The gas and falling tephra make it dangerous any closer.', wait: 5 },
      { title: 'An eruption has begun', sub: 'Get a ride up Highway 11 from Hilo to see it from the overlook', do: 'eruptNote', wait: 3 }
    ],
    toHiloFrom11: [
      { fade: 'out', wait: 0.9 },
      { title: 'On the road', sub: 'Back down to town', wait: 1.8, do: 'toHiloFrom11' },
      { fade: 'in', cam: { at: 'player', from: [2.4, 3, 7], to: [1.6, 2.6, 5], look: [0, 2.2, 0], dur: 2 }, wait: 1.6 }
    ],
    volcanoOverlook: [
      { cam: { at: 'volOverlook', from: [0, 6, -6], to: [0, 9, 3], look: [-24, -40, 150], dur: 4 }, title: 'At the overlook', sub: 'Looking into the crater, with respect', wait: 3.2 },
      { cam: { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 }, who: 'Iziah', text: 'We came to look, with respect.' },
      { cam: { at: 'player', from: [-1.8, 1.8, 4.2], to: [-1.4, 1.6, 3.6], look: [0.6, 1, 0], dur: 2 }, who: 'Rooster', text: 'And we will be back. Chapter 3 starts up here.' },
      { title: 'End of Chapter 2', sub: 'Chapter 3 · Ke Kauhale begins in Hilo', wait: 3, do: 'chapter2Complete' }
    ],

    /* Reward scenes. The honu appear once the albizia goal is met; the surfers once Chapter 2 is reached.
       They are game rewards, not a model of real ecology. */
    honu: [
      { cam: { at: 'honCove', from: [-16, 10, 22], to: [-9, 6, 14], look: [0, 0, 10], dur: 4.5 }, title: 'Honu resting', sub: 'Hawaiian green sea turtles: watch from a distance', wait: 3 },
      { who: '', text: 'Honu rest on the rocks and come up to breathe. Watch from at least 10 feet (3 m) away, and never touch or feed them.' },
      { cam: { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 }, who: 'Iziah', text: 'Worth the drive up the coast.' }
    ],

    honolii: [
      { cam: { at: 'honolii', from: [18, 8, 20], to: [10, 6, 30], look: [0, 1, 60], dur: 5 }, title: 'Surfers in the lineup', sub: 'Watch how they catch the waves', wait: 3.4 },
      { who: '', text: 'Surfers wait in the lineup for the next set, then ride it in.' }
    ],

    /* Palm Guard (coconut rhinoceros beetles at Kaimū). Played when a fight starts and after a win. */
    palmGuardStart: [
      { cam: { at: 'crbPile', from: [6, 4, 12], to: [3, 3, 8], look: [0, 0.8, 0], dur: 2.6 }, title: 'Beetles on the move', sub: 'Protect the palms', wait: 2.2 },
      { cam: { at: 'palmGuard', from: [-10, 9, -14], to: [-7, 8, -10], look: [0, 4, -16], dur: 3 }, who: 'Iziah', text: 'They are coming out of that green waste pile and heading for the palms. Swat them before they chew through the crowns.' }
    ],
    palmGuardWin: [
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Kupuna', text: 'Mahalo, Iziah. The niu can breathe again.' },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Kupuna', text: 'Now bag up that green waste pile. Leave it, and the beetles will breed there again.' }
    ],

    palaceFlight: [
      { fade: 'in', cam: { at: 'iolaniPalace', from: [-150, 70, -170], to: [-90, 55, -110], look: [0, 10, 0], dur: 5 }, title: 'A bonus flight', sub: "Over the palace of Hawaiʻi's monarchs", wait: 3.2 },
      { cam: { at: 'iolaniPalace', from: [-90, 55, -110], to: [20, 48, -120], look: [0, 10, 0], dur: 6 }, who: 'Pilot', text: 'Below us is ʻIolani Palace, in Honolulu on Oʻahu.' },
      { cam: { at: 'iolaniPalace', from: [20, 48, -120], to: [110, 42, -60], look: [0, 10, 0], dur: 6 }, who: 'Pilot', text: 'King Kalākaua laid its cornerstone on December 31, 1879. It was finished in November 1882.' },
      { cam: { at: 'iolaniPalace', from: [110, 42, -60], to: [115, 40, 50], look: [0, 10, 0], dur: 6 }, who: 'Pilot', text: 'It was home to the Hawaiian monarchs, Kalākaua and then Queen Liliʻuokalani, from 1882 until the overthrow of the monarchy in 1893.' },
      { cam: { at: 'iolaniPalace', from: [115, 40, 50], to: [30, 38, 115], look: [0, 10, 0], dur: 6 }, who: 'Pilot', text: 'Electric lights were installed here in 1886, before the White House had them.' },
      { cam: { at: 'iolaniPalace', from: [30, 38, 115], to: [-70, 30, 70], look: [-34, 3, 40], dur: 6 }, who: 'Pilot', text: 'That round pavilion is where Kalākaua held his coronation in 1883. Today the palace is a living museum.' },
      { cam: { at: 'iolaniPalace', from: [-70, 30, 70], to: [-120, 60, -40], look: [0, 10, 0], dur: 4 }, who: 'Rooster', text: 'Mahalo for the ride! Back to Kīlauea.' },
      { fade: 'out', wait: 1 }
    ],
    /* v2.3 CHAPTER 4 · HOʻOULU (Ka Lae, South Point). Camera points are [right, up, forward] from the place; at Ka Lae forward is
       toward the point and the sea. */
    toKalae: [
      { fade: 'out', wait: 0.9 },
      { title: 'On the road', sub: 'Highway 11 through Volcano and Kaʻū, then South Point Road', wait: 2.4, do: 'toKalae' },
      { fade: 'in', cam: { at: 'kalPoint', from: [30, 26, -60], to: [12, 14, -30], look: [0, 0, 60], dur: 4.5 }, title: 'Ka Lae · South Point', sub: 'The southernmost point of the 50 states', wait: 3.6 },
      { cam: { at: 'player', from: [2.4, 2.6, 6.2], to: [1.6, 2.4, 4.6], look: [0, 2.2, 0], dur: 2.4 }, who: 'Rooster', text: 'Hold on to your feathers. The wind down here never stops!' }
    ],
    fromKalae: [
      { fade: 'out', wait: 0.9 },
      { title: 'On the road', sub: 'Back up Highway 11 to Hilo', wait: 2.2, do: 'fromKalae' },
      { fade: 'in', wait: 0.6 }
    ],
    kalMeet: [
      { cam: { at: 'kalLonghouse', from: [-26, 9, 30], to: [-14, 7, 22], look: [0, 3, 0], dur: 4 }, title: 'The community longhouse', sub: "Built with the harbor fund: the Kingdom's 5% of every village sale", wait: 3.2 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Uncle Kalani', text: "Aloha! I'm Uncle Kalani. I look after the harbor and this longhouse. Everybody is welcome under this roof." },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Uncle Kalani', text: 'Five percent of every sale from the kauhale farms came down here. This longhouse is what it built.' },
      { who: 'Uncle Kalani', text: 'First, kī. We plant kī along both sides. People plant it around their homes for good luck, and the leaves wrap laulau and thatch roofs.' },
      { who: 'Uncle Kalani', text: 'Then the grass. Take this push mower. Every clipping goes in the digester, and the digester makes biogas for the village.' },
      { who: 'Rooster', text: 'A mower? I will stay clear of the blades, mahalo.' },
      { who: 'Uncle Kalani', text: 'Mow, feed the digester, and watch. When this village is strong, the longhouse grows into a whole kauhale.' },
      { who: 'Rooster', text: 'An\' if you need help wit\' da grass, I eat grass too. Free mower, no gas!' }
    ],
    kalStove: [
      { cam: { at: 'kalLonghouse', from: [22, 4, 10], to: [16, 3.4, 8], look: [12, 1.5, 0], dur: 3.5 }, title: 'Blue flame', sub: 'The biogas stove is lit', wait: 2.6 },
      { who: '', text: 'Inside the digester, microbes break the clippings down without air. They make biogas, mostly methane, and what is left is digestate, a fertilizer for the gardens.', wait: 6 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Uncle Kalani', text: 'The longhouse kitchen cooks for everybody tonight. On grass clippings!' }
    ],
    kalLights: [
      { cam: { at: 'kalLonghouse', from: [-30, 10, 34], to: [-18, 8, 26], look: [0, 2, 0], dur: 4 }, title: 'Lights on', sub: 'Biogas runs the generator for the lamps', wait: 3 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Uncle Kalani', text: 'Lamps along the path and on the eaves. Keep mowing. The village is almost ready to grow.' }
    ],
    kalHooulu: [
      { cam: { at: 'kalLonghouse', from: [-34, 22, 46], to: [-24, 18, 36], look: [0, 0, 6], dur: 4 }, title: 'Hoʻoulu', sub: 'To grow, to cause to increase', wait: 3 },
      { cam: { at: 'kalLonghouse', from: [0, 30, 50], to: [0, 26, 44], look: [0, 0, 8], dur: 4 }, do: 'kalSplit', who: '', text: 'The longhouse comes apart, room by room, and each part becomes its own hale.', wait: 4 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Uncle Kalani', text: 'Hale noa to sleep in. Hale ʻāina for meals. A hale waʻa toward the shore for the canoes, a house for the fishing gear, and the cookhouse keeps its blue flame.' },
      { who: 'Uncle Kalani', text: 'Many hale, one ʻohana: a kauhale. Next, a machine by the digester: hot water and lights for every hale, all on biogas. No need another village. We make this one strong.' }
    ],
    ch4Done: [
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Uncle Kalani', text: 'Villages in Puna, Hilo and Honokaʻa, all running on grass clippings and good neighbors.' },
      { who: 'Uncle Kalani', text: 'Hoʻoulu. You made it grow.' },
      { title: 'Chapter 4 complete', sub: 'Hoʻoulu', wait: 3, do: 'chapter4Complete' }
    ],
    /* v2.5 Mālama: Ka Lae's machine, the Hale Kula and the trades, the reef, the KHPA certificate, the Kaimū market, the gym. */
    kalMachine: [
      { cam: { at: 'kalMachine', from: [-12, 7, 14], to: [-8, 5, 10], look: [0, 1.5, 0], dur: 3.5 }, title: 'Mīkini Wai Wela', sub: 'The hot water and lights machine', wait: 3 },
      { who: '', text: 'Biogas from the digester heats the water tank and runs a small generator. Pipes carry hot water to every hale, and a line carries the power for the lights.', wait: 6 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Uncle Kalani', text: 'Hot showers and lights in every hale, all from grass clippings. Keep the digester fed and the machine keeps running.' },
      { who: 'Uncle Kalani', text: 'Now the keiki can study at night. Kumu Hōkū is opening the Hale Kula. Go see her.' }
    ],
    schoolOpen: [
      { cam: { at: 'kalSchool', from: [14, 7, 16], to: [10, 5, 12], look: [0, 2, 0], dur: 3.5 }, title: 'Hale Kula', sub: 'The village school', wait: 3 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Kumu Hōkū', text: "Aloha! I'm Kumu Hōkū. With hot water and lights, the keiki of Ka Lae can come to school, day and night." },
      { who: 'Kumu Hōkū', text: 'We will learn four trades, so the village can take care of itself: mahiʻai, farming; kamanā, building; ikehu, energy; and aquaponics, fish and plants together.' },
      { who: 'Kumu Hōkū', text: 'Each trade starts with real work. Bring mulch for the garden, build the stone wall, bring methane tanks, and start the aquaponics. Then we have class.' },
      { who: 'Rooster', text: 'School? Me too? I already know how fo\' crow. Dass one trade, yeah?' }
    ],
    tradeMahiai: [
      { cam: { at: 'kalSchool', from: [-10, 4, 10], to: [-7, 3.4, 8], look: [-4, 1, 0], dur: 3 }, title: 'Mahiʻai', sub: 'Farming class', wait: 2.4 },
      { who: 'Kumu Hōkū', text: 'Mulch from the clippings keeps the soil damp and feeds it as it breaks down. Less water, fewer weeds.' },
      { who: 'Kumu Hōkū', text: 'And the digestate from the digester is fertilizer too. Nothing from the grass goes to waste.' },
      { title: 'Mahiʻai learned', sub: 'The keiki look after the garden now', wait: 2.4 }
    ],
    tradeKamana: [
      { cam: { at: 'kalLonghouse', from: [-40, 9, 30], to: [-32, 7, 24], look: [0, 1, 0], dur: 3 }, title: 'Kamanā', sub: 'Building class', wait: 2.4 },
      { who: 'Kumu Hōkū', text: 'A pā pōhaku is a dry-stacked stone wall: no cement, just the right stone in the right place. Walls like this stand for hundreds of years.' },
      { who: 'Kumu Hōkū', text: 'The gate posts are kiawe, a hard, thorny wood that lasts in the ground. The keiki will walk the wall and fix any stone that slips.' },
      { title: 'Kamanā learned', sub: 'The keiki look after the wall now', wait: 2.4 }
    ],
    tradeIkehu: [
      { cam: { at: 'kalMachine', from: [10, 5, 10], to: [7, 4, 8], look: [0, 1.5, 0], dur: 3 }, title: 'Ikehu', sub: 'Energy class', wait: 2.4 },
      { who: 'Kumu Hōkū', text: 'Clippings in, biogas out. The gas heats water and makes power. The keiki will mow the commons, feed the digester and check the machine every day.' },
      { who: 'Kumu Hōkū', text: 'Biogas is mostly methane. It burns clean and blue, so we keep the tanks closed and away from sparks.' },
      { title: 'Ikehu learned', sub: 'The keiki keep the digester and the machine running', wait: 2.4 }
    ],
    tradeAqua: [
      { cam: { at: 'kalAqua', from: [-10, 5, 10], to: [-7, 4, 8], look: [0, 1, 0], dur: 3 }, title: 'Aquaponics', sub: 'Fish and plants class', wait: 2.4 },
      { who: 'Kumu Hōkū', text: 'The fish make waste. Microbes turn it into food for the plants. The plants clean the water, and it goes back to the fish. Around and around.' },
      { who: 'Kumu Hōkū', text: 'We raise our food fish in tanks, so the reef fish can stay wild on the reef.' },
      { title: 'Aquaponics learned', sub: 'The keiki run the tanks and the grow beds', wait: 2.4 }
    ],
    ch4Sustain: [
      { cam: { at: 'kalLonghouse', from: [-30, 20, 46], to: [-20, 16, 36], look: [0, 1, 6], dur: 4 }, title: 'Ka Lae keeps itself going', sub: 'Hoʻoulu', wait: 3 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Uncle Kalani', text: 'Look at them. The keiki mow, feed the digester, mend the wall, tend the garden and the tanks. No more need us old folks for everything.' },
      { who: 'Uncle Kalani', text: 'Grass clippings, good teachers and good neighbors. Hoʻoulu. You made it grow, and now it grows on its own.' },
      { title: 'Chapter 4 complete', sub: 'Hoʻoulu', wait: 3, do: 'chapter4Complete' }
    ],
    reefIntro: [
      { cam: { at: 'kalReef', from: [-14, 9, 16], to: [-10, 7, 12], look: [0, -2, -10], dur: 3.5 }, title: 'The reef below the point', sub: 'Look, no touch', wait: 3 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Uncle Kalani', text: 'Before the aquaponics, we look at the reef. Mask, snorkel, fins. Float above the coral: it is alive, so look, no touch.' },
      { who: 'Uncle Kalani', text: 'If you see a honu, give it space: 3 meters, 10 feet. And in real life, Ka Lae has strong currents. Only go in where it is safe, with a grown-up.' }
    ],
    aquaStart: [
      { cam: { at: 'kalAqua', from: [-12, 6, 12], to: [-8, 5, 9], look: [0, 1, 0], dur: 3.5 }, title: 'The aquaponics journey', sub: 'Fish on land, so the reef can rest', wait: 3 },
      { who: 'Uncle Kalani', text: 'You counted the uhu. They make sand and keep the limu down. The reef needs them more than we do.' },
      { who: 'Uncle Kalani', text: 'So we raise our food fish here, in tanks. Build the tank and the grow beds, run the pump on the machine, get fingerlings from Kuleana Feed & Hardware in Hilo, and plant greens.' }
    ],
    bizCert: [
      { cam: { at: 'hiloOffice', from: [8, 6, 20], to: [4, 4, 12], look: [0, 3, 0], dur: 3 }, title: 'KHPA Office', sub: 'Registration & Licensing', wait: 2.4 },
      { cam: { at: 'player', from: [1.6, 2.4, 4.8], to: [1.3, 2.3, 4.0], look: [0, 2.2, 0], dur: 2 }, who: 'Iziah', text: 'I want to register my Hale business: lawn care, mulch and methane for the kupuna.' },
      { title: 'Certificate issued', sub: 'KHPA Business Registration · in the game', wait: 2.6 }
    ],
    marketOpen: [
      { cam: { at: 'kaimuMarket', from: [-26, 10, 30], to: [-16, 7, 22], look: [0, 2, 0], dur: 4 }, title: 'Kaimū Farmers Market', sub: 'Bands, farmers and the Rasta Rooster booth', wait: 3.2 },
      { who: 'Rooster', text: 'Ho, da market stay open! Get music, get fruit, an\' da Rasta Rooster booth get da Ko Hawaiʻi Pae ʻĀina tees. Irie!' }
    ],
    gymMeet: [
      { cam: { at: 'moaGym', from: [16, 8, 20], to: [11, 6, 15], look: [0, 2, 0], dur: 3.5 }, title: 'Hilo Moa Gym', sub: 'Friendly moa battles', wait: 3 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Coach Kimo', text: 'Aloha! Welcome to the Hilo Moa Gym. Friendly battles only: no moa gets hurt. Bump the other moa off the stage and it floats back on a cloud. Out of feathers, it sits down for a rest.' },
      { who: 'Coach Kimo', text: 'Every turn: Attack, Block or Super. Block beats Attack, Super beats Block, Attack beats Super. Watch the other moa for a hint. Practice anytime, beat my three trainers, then come battle me for the Hilo Feather.' },
      { who: 'Rooster', text: 'Me? Battle? Fo\' real? ...Okay. I going crow so loud, da Bayfront going hear.' }
    ],
    /* v2.3: meeting Kinsley at Kins Lei, the keiki gymnastics studio on Keawe St. */
    kinsMeet: [
      { cam: { at: 'kinsLei', from: [0, 20, 30], to: [0, 16, 22], look: [0, 1, -2], dur: 4 }, title: 'Kins Lei Gymnastics', sub: 'Keiki gymnastics on Keawe St, Hilo', wait: 3 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Kinsley', text: "Aloha! I'm Kinsley. Welcome to Kins Lei, gymnastics for keiki." },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Kinsley', text: 'Here we mālama keiki. We stretch, we try, and we cheer each other on. Nobody gets left out.' },
      { who: 'Kinsley', text: 'Want to try the keiki course? Floor, beam and trampoline. Earn up to three stars in each event.' },
      { who: 'Rooster', text: 'I will be the judge. Ten out of ten for that cartwheel already!' },
      { who: 'Kinsley', text: 'Get two stars or more in all three events and I will give you a ribbon lei. That is the Kins Lei!' }
    ],
    zipMeet: [
      { cam: { at: 'honFalls', from: [-6, 7, -36], to: [-3, 5, -20], look: [0, 10, 17], dur: 5 }, wait: 3.6 },   // the falls and its rainbow
      { cam: { at: 'honZip', from: [10, 9, -14], to: [6, 7, -10], look: [0, 6, 20], dur: 3 }, title: 'Meet Connor', sub: 'He runs the zipline across the gulch', wait: 2.2 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Connor', text: "Aloha! I'm Connor. Welcome to Zippin' Up. This line runs right across the gulch, past the falls." },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Connor', text: 'Harness on, helmet on, and your phone stays clipped to your harness on its lanyard. I check every buckle before you step off.' },
      { who: 'Connor', text: 'Want the best selfie? Wait until you pass the falls, then shoot with the falls right behind you. You get three shots a ride.' },
      { who: 'Rooster', text: 'I will fly alongside. Get me in the picture too!' },
      { who: 'Connor', text: 'You are all set. Up the stairs, clip in, and step off when you are ready!' }
    ],
    kumu: [
      { cam: { at: 'emporium', from: [12, 8, 26], to: [7, 5, 17], look: [0, 3, 0], dur: 3 }, title: 'Meet the Kumu', sub: 'Learn the ipu, then play', wait: 2.2 },
      { cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Kumu', text: 'Welcome to the Kula Mele. The games in this hall were made right here in the Emporium.' },
      { cam: { at: 'convo', from: [0, 2.6, 8.5], to: [0, 2.3, 7], look: [0, 1.9, 0], dur: 3 }, who: 'Kumu', text: 'Everything here is played on the ipu heke. Start with Aʻo Ipu: how to hold it, the Low stroke down on the pad, and the High slap on the side.' },
      { who: 'Kumu', text: 'Then Pāʻani Mele: play Low and High on the beat. And Hoʻopili: listen, then echo the pattern back.' },
      { who: 'Kumu', text: 'These are practice patterns, not mele or traditional beats. Real mele, and the beats that go with them, are learned from a kumu, in person.' }
    ]
  },

  /* PALM GUARD: tune each difficulty here. No game code needs to change.
   *   beetles  how many beetles             hp      swats to defeat one beetle
   *   speed    flying speed (m/s)           alt     [low, high] cruising height above the ground (m)
   *   charge   chance per second that a nearby beetle dives at Iziah (0 = never)
   *   maxDive  how many beetles may dive at once
   *   hurt     ola lost when a dive hits     ola     Iziah's ola (health) for the fight
   *   bore     palm health lost per second while a beetle bores into a crown (palms start at 100)
   *   alpha    add one large alpha beetle that takes alphaHp swats
   *   reward   Kanaka Coin for the first win at this level (+2 KC for each palm saved). Replays pay 5 KC.
   *   rooster  seconds between Rooster's pecks (he only reaches beetles up to about 4.5 m off the ground) */
  palmGuard: {
    levels: {
      easy:   { name: 'Easy',   desc: 'Three slow beetles that never dive at you.',
                beetles: 3, hp: 2, speed: 2.6, alt: [2.2, 3.8], charge: 0,    maxDive: 0, hurt: 0, ola: 5, bore: 2,   alpha: false, reward: 20, rooster: 2.5 },
      normal: { name: 'Normal', desc: 'Five beetles. Now and then one dives at you: dodge it, or swat it as it comes.',
                beetles: 5, hp: 3, speed: 3.6, alt: [2.5, 4.6], charge: 0.08, maxDive: 1, hurt: 1, ola: 5, bore: 3.5, alpha: false, reward: 35, rooster: 3.5 },
      hard:   { name: 'Hard',   desc: 'Six fast beetles plus an alpha beetle. They dive often, fly higher and you have 3 ola.',
                beetles: 6, hp: 3, speed: 4.8, alt: [3, 5.6],   charge: 0.16, maxDive: 2, hurt: 1, ola: 3, bore: 5,   alpha: true, alphaHp: 10, reward: 60, rooster: 4.5 }
    }
  },

  /* ROOSTER: Iziah's companion. Hints are matched to the current objective; tips rotate when nothing is urgent. */
  rooster: {
    objectives: {
      reading: 'The KHPA Reading Room is right next to the Trading Post. Read any two documents.',
      kaimu: 'Head down the Kalapana road to Kaimū. The kupuna sits under the hale.',
      kaimuPalm: 'The Palm Guard post is right by the palms at Kaimū. Easy is fine: we just need the beetles gone.',
      kaimuPile: 'Now the green waste pile by the palms. Bag it so the beetles have nowhere to breed.',
      kaimuBack: 'The pile is gone. Go tell the kupuna.',
      faith: 'Puna St is west of the Trading Post. Faith lives in the green house.',
      hilo: 'Faith is waiting at the Highway 130 gate at the north end of Puna. No wheels yet, so we ride with her.',
      jahrun: 'JAH Run is at the Golden Shot Bar on the Bayfront. Just walk up.',
      office: "The KHPA Office is on Keawe St, one street back from the Bayfront. One of the kupuna's silver coins pays for your KHPA ID; the other pays for your driving certificate once you pass the road test.",
      mano: 'Pull every pale albizia sapling in Puna and the manō will move on. Look for the flat-topped trees.',
      surf: 'Honoliʻi is up the coast from downtown Hilo. Clear the 3 sets, then outscore Sushi in the final.',
      volcano: 'The Highway 11 pull-off is near the other pull-offs in Hilo. Wave from the shoulder and somebody will stop.',
      overlook: 'The overlook is straight ahead from the pull-off. Mariell and Mahi will meet us at the rail for the hoʻokupu.',
      overlookBuild: 'We should not come up to Kīlauea empty-handed. Help Mariell and Mahi build their studio first: they will teach us how to give a hoʻokupu.',
      overlookCeremony: 'Mariell and Mahi are holding a hula ceremony at their studio. Go see them: they will give us a lāʻī lei for Kīlauea.',
      ch3talk: 'The kauhale homes are done. Aunty Clarke wants to talk about what comes next.',
      ch3homes: 'Aunty Clarke needs the kauhale homes built first. Master Mason mills the big albizia around Hilo into lumber.',
      ch3plant: 'The kauhale farm is up the hill behind the homes. Let us plant with the families.',
      ch3harvest: 'Papaya and pineapple ripen while we explore. Come back and harvest when the fruit turns gold.',
      ch3grow: 'Open the village ledger at the farm stand. The fund pays for the next project, and we can chip in too.',
      done: 'Chapter 2 is done! Explore, build the hula studio, or try Palm Guard on Hard.'
    },
    areas: {
      puna: 'Puna! The Reading Room, the Emporium and the Trading Post are all close by.',
      hilo: 'Hilo! JAH Run and the Golden Shot Bar are on the Bayfront. Rides leave from the pull-offs inland.',
      honokaa: 'Honokaʻa! Mamacita\'s Dramalani Chicken Run is up the road from Māmane St, and Connor\'s zipline is past the west end of town.',
      volcano: 'Kīlauea. This is a wahi pana. Keep to the trail and behind the rail.'
    },
    tips: [
      'Savy Studio on Puna St has clothes with power-ups. The Rasta Rooster Tee makes you faster.',
      'Master Mason at the mill on Highway 130 takes down the big albizia and turns them into lumber.',
      'Mariell and Mahi need 24 lumber to build their hula studio by the beach. That means a lot of community trust.',
      'KaRas Freshly Baked has treats that power you up. Check your Bag with B.',
      'Palm Guard at Kaimū: I peck the low beetles. You swat the high ones.',
      'Mamacita runs the Dramalani Chicken Run in Honokaʻa. Help her keep the eggs, and the rainbow eggs buy power-ups.',
      'Connor runs Zippin\' Up on the west side of Honokaʻa. Try for a 3-star selfie with the falls behind you.',
      'History markers glow gold or blue. Read three for the Kuleana task.',
      'After dark, the Coquí Patrol post on Puna St runs a night crossing challenge. You can also catch the coquí you hear around Puna and Hilo.',
      'Kuleana Feed & Hardware in Hilo has a pig fence for the Puna plots, a wheelbarrow, work gloves, a headlamp, feed for Mamacita and new starts for the kauhale farm.',
      'In Chapter 3 the kauhale families farm papaya and pineapple. Five percent of each sale goes to the Kingdom to build a harbor at South Point; the rest grows the village.',
      'Aunty Clarke is building a kauhale on the inland edge of Hilo: small homes for neighbors who have none. Albizia lumber from Master Mason builds them.',
      'Hula groups practice all over the island. Dance with one to fill your mana, then use it at Palm Guard.',
      'After you talk with someone, give them a shaka. The first one with each person earns Kanaka Coin, and every shaka adds a little mana.'
    ],
    youngTree: 'That albizia is too big to pull. A koʻi to chop it and an ʻōʻō to lever the roots: Mason sells both, and so does the feed store in Hilo.',
    birdsBack: 'Listen! An ʻamakihi. They are coming back to Puna because the forest is.',
    erupt: 'Kīlauea is erupting! We watch from behind the rail. The gas and tephra drift with the wind.',
    eruptRun: 'Eruption run! Get to the Highway 11 pull-off and up to the overlook before the fountains stop.',
    mana: 'You have mana from the hula. Press Q or tap Mana to send out a pulse that knocks the nearby beetles down.',
    zipStart: 'Wait until we pass the falls, then shoot with the falls behind you. Watch the meter!',
    zipNow: 'Now! The falls is right behind you!',
    emptyHanded: 'We should not come up here empty-handed. Mariell and Mahi\'s hula and a lāʻī lei can be our hoʻokupu, and they will show us how.',
    sharks: 'Manō in the lineup, so the water is closed. Manō are ʻaumakua for many families; we give them space. They move on once every albizia sapling in Puna is pulled ({left} to go).',
    bigTree: 'That albizia is too big to pull. Master Mason at the mill on Highway 130 can take it down.',
    masonTrust: 'Master Mason helps once the whole community backs you: community trust {t} of {need}. Play at the Kula Mele, pass around a Share Box from KaRas, give shakas and dance with the hula groups.',
    trustFull: 'Full community support! Master Mason will take down the big albizia for us now.',
    lumberReady: 'You have enough lumber for Mariell and Mahi\'s studio. Take it to the beach lot.',
    dive: 'Flashing red means a dive is coming! Move, or swat it as it comes.',
    high: 'Too high? Jump, or wait. They come down to the palm tops.',
    fight: 'Swat the ones on the palm tops. I will peck the low ones!'
  },

  /* SAVY STUDIO: outfits. perk types: speed (×), jump (×), gather (×), reach (+ metres for swatting), boards (+ surfboards in Honoliʻi Surf).
   * head: 'ipu' (Iziah's ipu helmet), 'tam', 'cap', 'mahiole' (v2.0 Kanaka royal helmet) or 'none'. Prices are Kanaka Coin (in-game only). SAMPLE looks: replace with real Savy Studio pieces. */
  studio: {
    name: 'Savy Studio', sub: 'Wardrobe and power-up clothing · Puna St',
    outfits: [
      { id: 'classic', name: 'Iziah Classic', price: 0, desc: 'The everyday look with the ipu helmet.', shirt: '#294d2e', pants: '#5c3d26', head: 'ipu' },
      { id: 'rooster-tee', name: 'Rasta Rooster Tee', price: 40, desc: 'Red, gold and green, with a knitted tam, and the Rasta Rooster himself on the chest.', shirt: '#b3262b', pants: '#2b2b30', head: 'tam', perk: { type: 'speed', value: 1.15, text: 'Run 15% faster' }, print: { front: 'rooster' }, tags: ['rasta-rooster'] },   // v3.9: the rooster art is printed on
      { id: 'work-kit', name: 'Mālama Work Kit', price: 35, desc: 'Work shirt, gloves and a cap for long days on the land.', shirt: '#6b7a3a', pants: '#4a3a24', head: 'cap', perk: { type: 'gather', value: 1.5, text: 'Pull, collect and plant 50% faster' } },
      { id: 'palm-guard', name: 'Palm Guard Kit', price: 40, desc: 'Gold and green, with long sleeves for the palms.', shirt: '#d4af37', pants: '#2f6b3a', head: 'ipu', perk: { type: 'reach', value: 0.8, text: 'Swat beetles from 0.8 m farther' } },
      { id: 'rash-guard', name: 'Honoliʻi Rash Guard', price: 45, desc: 'Rash guard and board shorts.', shirt: '#1f6f8b', pants: '#14233a', head: 'none', perk: { type: 'boards', value: 1, text: '+1 surfboard in Honoliʻi Surf' } },
      { id: 'lava-runner', name: 'Lava Runner', price: 35, desc: 'Black and lava red, light on the feet.', shirt: '#2b2b30', pants: '#7a2b1a', head: 'none', perk: { type: 'jump', value: 1.25, text: 'Jump 25% higher' } },
      /* v2.1: the Keiki Crew tee and cap, in the crew color the player picks on their crew card. crew: true keeps it out of
         Savy Studio until a crew code unlocks it. */
      /* Real Rooster Tee: unlocked only by the code in a Rasta Rooster tee order email (code: true keeps it out of Savy
       * Studio until it's unlocked, and out of the outfit count, so nobody has to buy anything to finish the game). Looks only. */
      { id: 'real-rooster-tee', name: 'Real Rooster Tee', price: 0, code: true, desc: 'The real-life Rasta Rooster tee, gold trim and all. Unlocked with the code from a Rasta Rooster tee order.', shirt: '#b3262b', pants: '#2b2b30', head: 'tam', accents: { gold: '#d4af37' }, print: { front: 'rooster' }, tags: ['rasta-rooster'] },
      { id: 'crew-tee', name: 'Keiki Crew Tee', price: 0, crew: true, desc: 'The crew tee and cap, in your crew color. Unlocked with a crew code.', shirt: '#1ec8e8', pants: '#1b1b1f', head: 'cap' },
      /* v2.5: sold at the Rasta Rooster booth at the Kaimū farmers market (booth: true keeps it out of Savy Studio). */
      { id: 'khpa-tee', name: 'Ko Hawaiʻi Pae ʻĀina Tee', price: 45, booth: true, desc: 'A navy tee with Ko Hawaiʻi Pae ʻĀina in gold, from the Rasta Rooster booth at the Kaimū market.', shirt: '#1b2a4a', pants: '#2b2b30', head: 'cap', accents: { gold: '#d4af37' }, perk: { type: 'gather', value: 1.2, text: 'Kuleana: pull, collect and plant 20% faster' },
        print: { front: 'khpa' }, tags: ['kingdom', 'khpa'] },   // v3.7: the lettering is printed on now
      // v3.7 Kingdom print tees, at the Rasta Rooster booth (Kaimū market). Prints are drawn on the shirt (systems/wardrobe.js):
      // the KHPA seal (the Hawaiian Kingdom coat of arms with its motto), the royal crown, and the diamond lattice from KHPA's kapa watermark.
      { id: 'kingdom-crest-tee', name: 'Kingdom Crest Tee', price: 40, booth: true, desc: 'A navy tee with the Hawaiian Kingdom coat of arms on the chest and the motto, Ua Mau ke Ea o ka ʻĀina i ka Pono, across the back. Worn with pride: no power-up.', shirt: '#14233c', pants: '#2b2b30', head: 'none', print: { front: 'crest', back: 'motto' }, tags: ['kingdom'] },
      { id: 'royal-crown-tee', name: 'Royal Crown Tee', price: 35, booth: true, desc: 'A black tee with the royal crown in red and gold. Worn with pride: no power-up.', shirt: '#17171b', pants: '#2b2b30', head: 'none', print: { front: 'crown' }, tags: ['kingdom'] },
      // v3.8 Rasta Rooster tees (designs supplied by Rasta Rooster), also at the booth
      { id: 'irie-tribe-tee', name: 'Irie Tribe Tee', price: 35, booth: true, desc: 'A white tee with Irie Tribe · Jah Kingdom Come in red, gold and green on the chest, and the Irie Tribe drum circle on the black sand across the back. From Rasta Rooster. Worn with pride: no power-up.', shirt: '#f2efe8', pants: '#2b2b30', head: 'tam', print: { front: 'irie', back: 'drum' }, tags: ['rasta-rooster', 'irie-tribe'] },
      { id: 'jah-kingdom-tee', name: 'Jah Kingdom Come Tee', price: 35, booth: true, desc: 'A black tee with JAH KINGDOM COME in varsity letters, red, gold and green. From Rasta Rooster. Worn with pride: no power-up.', shirt: '#17171b', pants: '#2b2b30', head: 'none', print: { front: 'jah' }, tags: ['rasta-rooster'] },
      { id: 'rooster-art-tee', name: 'Rasta Rooster Kendama Tee', price: 40, booth: true, desc: 'A white tee with the Rasta Rooster in the Puna jungle, kendama in hand. From Rasta Rooster. Worn with pride: no power-up.', shirt: '#f4f1ea', pants: '#b3262b', head: 'cap', print: { front: 'rooster' }, tags: ['rasta-rooster'] },
      { id: 'kapa-lattice-tee', name: 'Kapa Lattice Tee', price: 30, booth: true, desc: 'A cream tee with the diamond lattice from the KHPA kapa watermark, front and back. Worn with pride: no power-up.', shirt: '#efe6cf', pants: '#3a3226', head: 'none', print: { front: 'lattice', back: 'lattice' }, tags: ['khpa'] },
      /* v2.0: the Kanaka royal helmet. Red and gold, shaped like the mahiole worn by aliʻi; in the game it is cloth, no feathers. Worn with
         respect, so it carries no power-up. */
      { id: 'kanaka-royal', name: 'Kanaka Royal Helmet', price: 60, desc: 'A red and gold helmet in the shape of the mahiole of the aliʻi, with a royal red shirt. Made of cloth in the game, no feathers. Worn with respect: no power-up.', shirt: '#9e1b20', pants: '#1b1b1f', head: 'mahiole' }
    ]
  },

  /* MASTER MASON'S MILL. Each big albizia gives lumberPerTree boards. */
  mill: {
    name: "Mason's Mill", sub: 'Master Mason · Highway 130, Puna',
    lumberPerTree: 6, sellPrice: 3,
    /* v1.7: Master Mason takes down trees only for someone with full community support (community trust at this level). */
    trustNeeded: 100,
    board: { lumber: 10, name: 'Albizia surfboard', desc: 'Master Mason shapes you a board from your lumber.', text: '+1 surfboard in Honoliʻi Surf' }
  },

  /* MARIELL AND MAHI'S HULA STUDIO by the beach. */
  hula: { lumber: 24, trust: 30, coins: 40 },

  /* HONOLIʻI SURF. secs: length of the set; foam: speed of the whitewater behind you (m/s); base: your cruising speed (m/s);
   * density: how often hazards come; kinds: what can show up (coin, rock, log, dropin, lip); reward: Kanaka Coin for the first clear.
   * The final is a heat against a rival: rival.score is the score to beat at each difficulty (it varies a little each heat).
   * In the final, a wipeout costs 60 points instead of a board, so the heat always runs to the buzzer. Keep id 'boss' (saves use it). */
  surf: {
    title: 'Honoliʻi Surf', sub: 'Up the coast from downtown Hilo', trickSecs: 3,   // v3.0.1: a landed air takes 3 s off the clock (regular sets)
    sets: [
      { id: 's1', name: 'Set 1 · Small and clean', secs: 40, foam: 6.6, base: 8.5, density: 0.5, kinds: ['coin', 'rock', 'log'], reward: 15 },
      { id: 's2', name: 'Set 2 · Building', secs: 45, foam: 7.6, base: 9.4, density: 0.75, kinds: ['coin', 'rock', 'log', 'dropin'], reward: 20 },
      { id: 's3', name: 'Set 3 · Overhead', secs: 50, foam: 8.4, base: 10.2, density: 0.95, kinds: ['coin', 'rock', 'log', 'dropin', 'lip'], reward: 25 },
      { id: 'boss', name: 'Final · Heat vs Sushi', secs: 60, rival: { name: 'Sushi', score: { easy: 550, normal: 750, hard: 1100 } }, foam: 8.6, base: 10.2, density: 0.9, kinds: ['coin', 'rock', 'log', 'dropin', 'lip'], reward: 60 }
    ],
    difficulty: {
      easy:   { name: 'Easy',   speed: 0.85, density: 0.6,  lipTime: 1.1,  boards: 3 },
      normal: { name: 'Normal', speed: 1,    density: 1,    lipTime: 0.7,  boards: 3 },
      hard:   { name: 'Hard',   speed: 1.15, density: 1.35, lipTime: 0.45, boards: 2 }
    },
    bossWin: 'You won the final! The Highway 11 road to the volcano is open.'
  },

  /* DRAMALANI CHICKEN RUN (Honokaʻa). Mamacita is the mama hen of the run; mongoose sneak in under the fence for the eggs.
   * Each day: secs (length), target (eggs to collect, scaled by difficulty), rainbowTarget (rainbow eggs needed, optional),
   * lost (how many eggs the mongoose may take before the day is lost), hens (laying hens besides Mamacita),
   * holes (holes under the fence, 1 to 8), mongoose.every / .max (seconds between mongoose, and how many at once),
   * lay / rainbow ([min, max] seconds between eggs for each hen / Mamacita's rainbow eggs), reward (Kanaka Coin for the first clear).
   * boss: the Big Mongoose; Rooster has to chase it out bossHp times (difficulty). Keep the day ids (saves use them).
   * difficulty: speed (mongoose speed), rate (how often they come), rooster (seconds Rooster rests between chases),
   * target (× eggs to collect), lost (+ eggs you may lose).
   * powerups: bought with rainbow eggs in Mamacita's menu; you bring one into each day. Keep the ids: crow, feed, basket, guard. */
  chickenRun: {
    title: 'Dramalani Chicken Run', sub: 'With Mamacita · Honokaʻa',
    days: [
      { id: 'd1', name: 'Day 1 · Morning feed', secs: 60, target: 14, lost: 6, hens: 5, holes: 2, mongoose: { every: 7, max: 1 }, lay: [10, 14], rainbow: [9, 12], reward: 15 },
      { id: 'd2', name: 'Day 2 · Busy run', secs: 60, target: 20, lost: 5, hens: 6, holes: 4, mongoose: { every: 5.5, max: 2 }, lay: [11, 15], rainbow: [9, 12], reward: 20 },
      { id: 'd3', name: 'Day 3 · Rainbow day', secs: 65, target: 18, rainbowTarget: 5, lost: 5, hens: 6, holes: 6, mongoose: { every: 5, max: 3 }, lay: [12, 16], rainbow: [6, 8], reward: 25 },
      { id: 'final', name: 'Final · Drama at Dramalani', secs: 85, target: 20, lost: 6, hens: 6, holes: 8, mongoose: { every: 6, max: 2 }, lay: [11, 15], rainbow: [8, 11],
        boss: { name: 'Big Mongoose', at: 6, back: 4.5 }, reward: 60 }
    ],
    difficulty: {
      easy:   { name: 'Easy',   speed: 0.8, rate: 0.75, rooster: 2.5, target: 0.8,  lost: 2,  bossHp: 3 },
      normal: { name: 'Normal', speed: 1,   rate: 1,    rooster: 3.5, target: 1,    lost: 0,  bossHp: 4 },
      hard:   { name: 'Hard',   speed: 1.2, rate: 1.35, rooster: 4.5, target: 1.15, lost: -1, bossHp: 4 }
    },
    powerups: [
      { id: 'crow',   name: 'Big Crow',      price: 2, desc: 'Rooster crows and every mongoose in the run bolts, dropping its egg. It counts as a chase on the Big Mongoose.' },
      { id: 'feed',   name: 'Scratch Feed',  price: 2, desc: 'Scatter feed: the hens lay twice as fast for 12 seconds, and Mamacita lays a rainbow egg right away.' },
      { id: 'basket', name: 'Egg Basket',    price: 3, desc: 'For 15 seconds you pick up eggs from twice as far, and eggs nearby roll to you.' },
      { id: 'guard',  name: 'Guard Rooster', price: 4, desc: 'For 15 seconds Rooster chases every mongoose on his own, with almost no rest.' }
    ],
    gift: 'crow',   // Mamacita gives you one of these on your first visit
    mamacita: {
      gift: 'Aloha, Iziah! And you brought Rooster. The mongoose dig under my fence and run off with the eggs. Help me keep them, and every rainbow egg you save is yours. Here, a Big Crow to start, on the house.',
      tips: [
        'The mongoose go for my rainbow eggs first. Keep Rooster close to them.',
        'Bump a mongoose and it drops the egg, but only Rooster can chase it out of the run.',
        'Buy a power-up with your rainbow eggs and choose it under Bring into the next day.',
        'My girls get dramatic when a mongoose comes near. Watch where they run!',
        'Wear something fast from Savy Studio and you will get around my run quicker.'
      ],
      win: 'Mamacita: Mahalo nui! The nests are full tonight.',
      bossWin: 'Mamacita: The Big Mongoose is gone! Rooster, you have earned a rainbow tail feather.',
      champion: 'Rooster! That rainbow feather suits you. You two are welcome in my run any time.',
      lateTip: 'Mamacita: Grab the eggs closest to you first, and try the Egg Basket or Scratch Feed.',
      lostTip: 'Mamacita: Send Rooster the moment a mongoose grabs an egg, and bump the ones he cannot reach.'
    },
    rooster: {
      start: 'Grab the eggs. When a mongoose sneaks in, send me after it!',
      enter: 'Mongoose at the {side} fence!',
      grab: 'It has an egg! Send me after it, or bump it!',
      rainbow: 'Mamacita laid a rainbow egg! Get it before the mongoose do.',
      lost: 'Lost one. Send me sooner!',
      ready: 'Ready when you are!',
      none: 'No mongoose in the run right now.',
      resting: 'Catching my breath. Bump that mongoose yourself!',
      boss: 'The Big Mongoose! Send me at it {hp} times.',
      bossBack: 'The Big Mongoose is back! {hp} more.',
      bossHit: 'The Big Mongoose ran off! It will be back: {hp} more.',
      bossGone: 'The Big Mongoose is gone for good!',
      crow: 'COCK-A-DOODLE-DOO!'
    },
    finalTitle: 'Dramalani is safe!',
    finalWin: 'Rooster now wears a rainbow tail feather. Community trust +10.'
  },

  /* MAP AND BINOCULARS (v1.3). places: the names shown on the full map, in its place list and by the Binoculars, by place id.
   * A place left out (or null) is not shown. gear: items you always carry; the Binoculars are used from the Bag or with V. */
  places: {
    hub: 'Trading Post', readingRoom: 'KHPA Reading Room', emporium: 'Emporium · Kula Mele', kaimu: 'Kaimū beach', karas: 'KaRas Freshly Baked',
    hiloRoad: 'Road to Hilo', punaSt: 'Puna St', faithHouse: "Faith's house", savyStudio: 'Savy Studio', masonMill: "Mason's Mill",
    hulaLot: "Mariell and Mahi's hula studio", palmGuard: 'Palm Guard',
    hiloBus: 'Pull-off · rides to Puna', hiloBay: 'Hilo Bayfront', goldenBar: 'Golden Shot Bar', hiloOffice: 'KHPA Office · 159 Keawe St', mokuola: 'Mokuola',
    offLobby: 'KHPA Office · lobby', offClerk: 'KHPA Office · the counter', offBooth: 'KHPA Office · photo booth', offPortal: 'KHPA Office · Community Opportunities', offMinister: 'Office of the Minister of Foreign Affairs', offAG: 'Office of the Attorney General',
    hiloBus19: 'Pull-off · rides to Honokaʻa', hiloBus11: 'Pull-off · rides to the volcano', honolii: 'Honoliʻi surf break', kinsLei: 'Kins Lei Gymnastics', hiloBusKalae: 'Pull-off · rides to Ka Lae', kalLonghouse: 'Community longhouse', kalDigester: 'Biogas digester', kalBus: 'Pull-off · rides to Hilo', kalPoint: 'Ka Lae lookout', kalSchool: 'Hale Kula', kalMachine: 'Mīkini Wai Wela (hot water and lights)', kalAqua: 'Aquaponics', kalReef: 'Reef steps (snorkel)', moaGym: 'Hilo Moa Gym', kaimuMarket: 'Kaimū Farmers Market', kh_puna: 'Puna kauhale (Aunty Clarke)', kh_hilo: 'Hilo longhouse and Hale Kula', kh_honokaa: 'Honokaʻa kauhale (Aunty Clarke)', kh_volcano: 'Volcano kauhale (Aunty Clarke)',
    honBus: 'Pull-off · rides to Hilo', honTheatre: "Honokaʻa People's Theatre", honLookout: 'Lookout and cove trail', honCove: 'Honu cove',
    honFarm: 'Dramalani Chicken Run', honZip: "Zippin' Up · start tower", honZipEnd: "Zippin' Up · end tower", honFalls: 'The falls',
    kamStatue: 'Kamehameha I statue · Wailoa', volObs: 'Pae ʻĀina Observatory', volHeli: 'Ko Hawaiʻi Pae ʻĀina helipad',
    volBus: 'Pull-off · rides to Hilo', volOverlook: 'Kīlauea Overlook', volSteam: 'Steam vents',
    feedStore: 'Kuleana Feed & Hardware', coquiPost: 'Coquí Patrol (after dark)', kauhale: 'Kauhale lot (Aunty Clarke)', kauhaleFarm: 'Kauhale farm', kauhaleStand: 'Kauhale farm stand', hulaHub: 'Hula on the lawn', hulaKaimu: 'Hula by the palms', hulaHilo: 'Hula at Wailoa', hulaHon: 'Hula by the theatre', hulaVol: 'Hula near the bus stop'
  },
  gear: {
    binoculars: { name: 'Binoculars', desc: 'Look around: names the people, places and things near you, how far away they are and which way.', secs: 12, range: 170 }
  },

  /* KĪLAUEA ERUPTION (v1.7). Beat Sushi in the Honoliʻi final on Hard and the summit erupts in episodes, like the real eruption
   * that began in December 2024. on / off: seconds of lava fountaining, then quiet, per episode. height: fountain height in metres
   * (stylised; real fountains have topped 150 m). heliPlume: how much bigger the helicopter's plume zone is while erupting. */
  /* DAY AND NIGHT (v1.7). dayHour / nightHour: real seconds per game hour in daylight and at night (about a 16-minute day).
   * start: the hour a new game begins. sunrise / sunset: hours (18.75 = 6:45 PM). lines: what Rooster and the prompts say. */
  daynight: { dayHour: 50, nightHour: 25, start: 7.5, sunrise: 6, sunset: 18.75,
    lines: {
      dawn: 'Cock-a-doodle-doo! The sun is up. The pigs are heading back into the forest.',
      dusk: 'The sun is going down. At night the beetles fly, the coquí start singing and the feral pigs come out to root. Watch your seedlings.',
      hogRoot: 'A pig is rooting up your seedlings! Get over there and shoo it.',
      hogShoo: 'Good, it ran off. Pigs tear up the ground and the native plants. Shoo them before they dig.',
      surf: 'Too dark to surf Honoliʻi. Come back after sunrise, or rest from your Bag.',
      zip: "Zippin' Up runs from sunrise to sunset. Come back in the morning, or rest from your Bag.",
      heli: 'Helicopter flights run in daylight. Come back after sunrise, or rest from your Bag.',
      palm: 'Night watch: coconut rhinoceros beetle adults are nocturnal, so after dark they fly faster. Rewards +50%.'
    } },
  /* Feral pigs at night (v1.7). count: pigs per area. speed (m/s). rootSecs: how long a pig roots before the seedling loses
   * setback growth (0-1). shooKC: Kanaka Coin per pig shooed, up to maxPaid a night. */
  hogs: { count: { puna: 3, honokaa: 2, hilo: 2, kalae: 2 }, speed: 2.4, rootSecs: 8, setback: 0.5, shooKC: 2, maxPaid: 10 },

  /* HILO KAUHALE (v1.7). homes: how many, lumber: boards per home; KC and community trust per home and for finishing.
   * lot: [local x, z] in Hilo where the game starts looking for clear ground; trees: where the big Hilo albizia go. */
  kauhale: { homes: 4, lumber: 6, homeKC: 10, homeTrust: 4, doneKC: 30, doneTrust: 10, lot: [40, 150],
             trees: [[-215, 185], [-130, 245], [55, 240], [165, 205], [235, 120], [-245, 110], [-60, 270], [120, 268]] },

  /* ROOSTER'S VOICE (v2.4). Rooster is Iziah's companion and the island's hype man: proud of his feathers, crazy for KaRas
   * treats, scared of mongoose, kind to keiki and kūpuna. Every line comes two ways: i = island style (Hawaiʻi Pidgin with a
   * little Caribbean Rasta spice) and p = plain English (Bag › "Rooster talks"). Rules for new lines: he jokes about himself,
   * never about people or how anyone talks; at wahi pana and in the history talks he drops the jokes and speaks straight;
   * facts in the talks come only from the sources listed with each one, and claims are said as who said them.
   *   openers  added in front of some hints in island style
   *   areas    his welcome the first time you reach each area
   *   quips    things he says on his own, by moment (once in a while; never during scenes or menus)
   *   stories  "Talk story with Rooster": offered at a place (or after an event), then kept in the Bag to hear again */
  roosterTalk: {
    style: 'island',
    openers: ['Eh! ', 'Shoots! ', 'Wah gwaan! ', 'Ho! ', 'Irie! ', 'Bredren! '],
    offer: { i: 'Eh, get one story about dis place. Like hear um?', p: 'There is a story about this place. Want to hear it?' },
    sun: { dawn: { i: 'Cock-a-doodle-doooo! Sun stay up! Da pigs stay heading back into da forest.' },
           dusk: { i: 'Sun going down, brah. At night da beetles fly, da coquí start singing an\' da wild pigs come out fo\' dig. Watch your seedlings!' } },
    areas: {
      puna: { i: "Puna, home sweet home! Da Reading Room, da Emporium an' da Trading Post all stay right hea." },
      hilo: { i: "Hilo town, brah! JAH Run an' da Golden Shot Bar stay on da Bayfront. Da rides leave from da pull-offs inland." },
      honokaa: { i: "Honokaʻa! Mamacita's Dramalani Chicken Run stay up da road from Māmane St, an' Connor's zipline past da west end of town. Mongoose, stay away from me!" },
      volcano: { i: "Kīlauea. Dis one wahi pana, so I going be quiet an' respectful. We stay on da trail an' behind da rail." },
      kalae: { i: "Ka Lae! Hold on to your hat, da wind hea no joke. Southernmost point of all fifty states, an' I stay holding on to my feathers.", p: 'Ka Lae! Hold on to your hat: the wind here is no joke. The southernmost point of all fifty states.' }
    },
    quips: {
      dawn: [
        { i: 'Cock-a-doodle-doooo! Wake up, sleepyhead! Da sun stay rising, an\' so are we.', p: 'Cock-a-doodle-doo! Wake up, sleepyhead! The sun is rising, and so are we.' },
        { i: 'Mornin\', bredren! Dis rooster no need one alarm clock. I AM da alarm clock.', p: 'Good morning! This rooster doesn\'t need an alarm clock. I am the alarm clock.' },
        { i: 'Ho, look da sky! Pink an\' gold. Almost as pretty as my tail feathers. Almost.', p: 'Look at the sky! Pink and gold. Almost as pretty as my tail feathers. Almost.' }
      ],
      night: [
        { i: 'Nighttime, brah. Da coquí stay singing an\' I stay yawning. Watch out fo\' da pigs, dey come out after dark.', p: 'Night time. The coquí are singing and I am yawning. Watch out for the pigs: they come out after dark.' },
        { i: 'Look up! Choke stars tonight. Da navigators wen read um like one map.', p: 'Look up! So many stars tonight. Hawaiian navigators read them like a map.' },
        { i: 'Irie night. Me, I going roost early. Wake me up if get one mongoose.', p: 'A nice night. I am going to roost early. Wake me if there is a mongoose.' }
      ],
      karas: [
        { i: 'Smell dat? KaRas stay baking. Broke da mouth, brah! Save me one crumb, ya?', p: 'Smell that? KaRas is baking. Delicious! Save me a crumb?' },
        { i: 'One love, one loaf. An\' KaRas treats give you power-ups. Win-win.', p: 'One love, one loaf. And KaRas treats give you power-ups.' }
      ],
      savy: [
        { i: 'Savy Studio! Make me look fresh, sistah. Dese feathers no come stylish by accident.', p: 'Savy Studio! These feathers don\'t get stylish by accident.' },
        { i: 'You trying on clothes? I going wait hea. Take your time... but not too much time.', p: 'Trying on clothes? I will wait here. Take your time... but not too much.' }
      ],
      mahiole: [{ i: 'Ho, da mahiole! Aliʻi used to wear feather helmets li\'dat. Walk tall, but stay humble, seen?', p: 'The mahiole! Aliʻi wore feathered helmets like that. Walk tall, but stay humble.' }],
      tee: [{ i: 'Eh, nice shirt! Who dat handsome bird on top? ...Oh. Dass me. Irie.', p: 'Nice shirt! Who is that handsome bird on it? Oh. That is me.' }],
      albizia: [
        { i: 'Pull um out, roots an\' all! Da native forest going say mahalo.', p: 'Pull it out, roots and all! The native forest says mahalo.' },
        { i: 'Albizia grow fast, but you mo\' fast, brah!', p: 'Albizia grows fast, but you are faster!' },
        { i: 'Every sapling you pull, one ʻōhiʻa get room fo\' breathe.', p: 'Every sapling you pull gives an ʻōhiʻa room to breathe.' }
      ],
      coqui: [
        { i: 'Coquí: small frog, BIG voice. Kinda like me.', p: 'The coquí: small frog, big voice. A bit like me.' },
        { i: 'Got um! Now da neighbors can sleep tonight.', p: 'Got it! Now the neighbors can sleep tonight.' }
      ],
      mow: [
        { i: 'Look at dem stripes! Mo\' bettah than one golf course, brah.', p: 'Look at those stripes! Better than a golf course.' },
        { i: 'Every clipping make gas fo\' da village. No, not DAT kine gas. Biogas!', p: 'Every clipping makes gas for the village. Not that kind of gas. Biogas!' },
        { i: 'Smooth like butter. Keep da lines straight an\' da digester going be happy.', p: 'Smooth! Keep the lines straight and the digester will be happy.' }
      ],
      kinsLei: [
        { i: 'Kins Lei! Kinsley teach da keiki fo\' tumble. Me? I only know da chicken dance.', p: 'Kins Lei! Kinsley teaches the keiki to tumble. Me? I only know the chicken dance.' },
        { i: 'Cartwheels, handstands... I wen try one handstand once. Feathers everywhere.', p: 'Cartwheels, handstands... I tried a handstand once. Feathers everywhere.' }
      ],
      hula: [
        { i: 'Feel dat? Da mana stay spreading, from da hula to da people. One love, one ʻohana.', p: 'Feel that? The mana is spreading, from the hula to the people.' },
        { i: 'Watch da hands. In hula, da hands tell da story.', p: 'Watch the hands. In hula, the hands tell the story.' }
      ],
      digester: [{ i: 'Inside dere get likkle microbes eating da grass. No worry, da smell stay inside. Mostly.', p: 'Inside, tiny microbes are eating the grass. Don\'t worry, the smell stays inside. Mostly.' }],
      turbines: [{ i: 'Dem windmills spin all day. Ka Lae wind stay working harder than me!', p: 'Those wind turbines spin all day. The wind at Ka Lae works harder than I do!' }],
      surf: [{ i: 'Surf stay pumping! Me, I stay on da beach. Chickens an\' salt water no mix.', p: 'The surf is pumping! I will stay on the beach. Chickens and salt water don\'t mix.' }],
      mongoose: [
        { i: 'Mongoose? Where?! ...Oh. Just one rock. I knew dat.', p: 'Mongoose? Where?! ...Oh. Just a rock. I knew that.' },
        { i: 'Mamacita\'s chickens get one brave guardian: you. Not me. I stay right behind you.', p: 'Mamacita\'s chickens have a brave guardian: you. Not me. I am right behind you.' }
      ],
      beetle: [
        { i: 'Bok bok! Dat beetle no match fo\' us!', p: 'Bok bok! That beetle is no match for us!' },
        { i: 'Irie swat! Da palms say mahalo.', p: 'Great swat! The palms say mahalo.' },
        { i: 'Teamwork, bredren! You swat high, I peck low.', p: 'Teamwork! You swat high, I peck low.' }
      ],
      idle: [
        { i: 'Wah gwaan? We go! Da island no going explore itself.', p: 'What\'s up? Let\'s go! The island won\'t explore itself.' },
        { i: 'Eh, you stay sleeping standing up? Even one rooster move mo\' fast.', p: 'Are you asleep standing up? Even a rooster moves faster.' },
        { i: 'Stuck? Ask me fo\' one hint. I know choke stuff.', p: 'Stuck? Ask me for a hint. I know lots of stuff.' }
      ],
      graze: [
        { i: 'Mmm, grass salad! Leave some fo\' me, ya? ...Actually, I going help. Peck peck peck.', p: 'Grass salad! I will help. Peck, peck, peck.' },
        { i: 'Two mowers on dis job: you an\' me. Mine no need gas.', p: 'Two mowers on this job: you and me. Mine doesn\'t need gas.' }
      ],
      pigs: [{ i: 'Pigs! Dey like dig up da kī an\' da garden. One good stone wall, dey no can come inside.', p: 'Pigs! They dig up the kī and the garden. A good stone wall keeps them out.' }],
      machine: [{ i: 'Hot shower from grass clippings! Ho, dis village stay rich, brah. Rich in da good kine way.', p: 'A hot shower from grass clippings! This village is rich, in the good way.' }],
      school: [{ i: 'Da keiki stay going school! Teach um one trade, dey feed demselves fo\' life. Big up, Kumu!', p: 'The keiki are going to school! Teach them a trade and they feed themselves for life.' }],
      reef: [{ i: 'Look, no touch! Coral stay alive, brah. An\' da honu? Give um space. Me, I stay on da rocks. Chickens no snorkel.', p: 'Look, no touch! Coral is alive. Give the honu space. I will stay on the rocks: chickens don\'t snorkel.' }],
      market: [
        { i: 'Hear dat bassline? Da market band stay jamming! One love, one market.', p: 'Hear that bassline? The market band is playing!' },
        { i: 'Rasta Rooster booth get da Ko Hawaiʻi Pae ʻĀina tees. Represent, bredren!', p: 'The Rasta Rooster booth has the Ko Hawaiʻi Pae ʻĀina tees.' }
      ],
      drums: [{ i: 'Sunday Funday! Da Irie Tribe drum circle stay going. Feel um in your feet, ya?', p: 'Sunday Funday! The drum circle is playing. Feel it in your feet!' }],
      khpaTee: [{ i: 'Ho, da Ko Hawaiʻi Pae ʻĀina tee! Navy an\' gold. You looking official, brah.', p: 'The Ko Hawaiʻi Pae ʻĀina tee! Navy and gold. You look official.' }],
      popo: [{ i: 'Eh, da popo stay checking. Get your KHPA certificate fo\' da Hale business, den no worry.', p: 'The popo are checking. Get your KHPA certificate for the Hale business.' }],
      file: [{ i: 'Silver! Now go file your Hale business paperwork at da KHPA Office on Keawe St. Simple: one silver coin an\' you done.', p: 'Silver! Now file your Hale business paperwork at the KHPA Office on Keawe St. It is simple: one silver coin.' }],
      kauhale: [{ i: 'Aunty Clarke stay here too! Longhouse, digester, hot water, school. Every town, same aloha.', p: 'Aunty Clarke is here too! A longhouse, a digester, hot water and a school for every town.' }],
      learning: [{ i: 'More classrooms, more keiki learning. Dass da best kine investment, brah.', p: 'More classrooms, more keiki learning. The best investment there is.' }],
      silver: [{ i: 'Silver coins from da kupuna! Da old Kingdom coins was silver too, from 1883. Treat um good.', p: 'Silver coins from the kupuna! The Kingdom\'s 1883 coins were silver too.' }],
      gym: [{ i: 'Da Moa Gym! Block beats Attack, Super beats Block, Attack beats Super. Easy. ...I tink.', p: 'The Moa Gym! Block beats Attack, Super beats Block, Attack beats Super.' }],
      moaWin: [{ i: 'We won! Nobody hurt, everybody shake hands. Dass how we do um.', p: 'We won! Nobody got hurt, and everybody shook hands.' }],
      coins: [
        { i: 'Ho, {kc} Kanaka Coin! You stay rich, brah. Can buy me one bag scratch?', p: '{kc} Kanaka Coin! You are rich. Can you buy me a bag of scratch feed?' },
        { i: '{kc} Kanaka Coin! Big up! Spend um wise, an\' share um wit\' da village.', p: '{kc} Kanaka Coin! Spend it wisely, and share with the village.' },
        { i: '{kc} KC! Even Mamacita no mo\' dat many eggs.', p: '{kc} KC! That is more than Mamacita has eggs.' }
      ]
    },
    /* Talk story with Rooster. at: where he offers it ({ place, r } or { marker, r } or { event: 'palace' }), any one of them.
     * after: told only once that story has been told (and a minute has passed). */
    stories: [
      { id: 'one', title: 'One Kingdom', years: '1795 to 1810', where: 'at the Kamehameha I statue in Hilo', at: [{ place: 'kamStatue', r: 24 }],
        cards: [
          { i: 'Eh, look up! Dass Kamehameha. By most accounts he was born in Kohala, right hea on dis island.', p: 'Look up! That is Kamehameha. By most accounts he was born in Kohala, right here on this island.' },
          { i: '1795, he wen take Oʻahu at Nuʻuanu. Den in April 1810, Kaumualiʻi of Kauaʻi wen join peaceful, no fight. One island chain, one Kingdom.', p: 'In 1795 he took Oʻahu at Nuʻuanu. Then in April 1810, Kaumualiʻi of Kauaʻi joined peacefully, without a battle. One island chain, one Kingdom.' },
          { i: 'Kamehameha wen rule from 1795 until he pass in 1819. Da Kingdom he wen start wen last most of one century. Big up, Kamehameha!', p: 'Kamehameha ruled from 1795 until he died in 1819. The Kingdom he founded lasted most of a century. Big respect, Kamehameha!' }
        ],
        sources: [{ label: 'Wikipedia: Kamehameha I', url: 'https://en.wikipedia.org/wiki/Kamehameha_I' }] },
      { id: 'papers', title: 'The Kingdom on paper', years: '1839 to 1864', where: 'at the KHPA Reading Room in Puna', at: [{ place: 'readingRoom', r: 16 }],
        cards: [
          { i: 'Wah gwaan, scholar! Dis Reading Room get da Kingdom\'s first big papers. June 7, 1839: Kamehameha III wen give one Declaration of Rights.', p: 'This Reading Room holds the Kingdom\'s first big papers. On June 7, 1839, Kamehameha III issued a Declaration of Rights.' },
          { i: 'October 8, 1840: da first Constitution, from Kamehameha III an\' Kekāuluohi, da Kuhina Nui. Get one House of Representatives, an\' one governor fo\' each island.', p: 'On October 8, 1840 came the first Constitution, from Kamehameha III and Kekāuluohi, the Kuhina Nui. It set up a House of Representatives and a governor for each island.' },
          { i: '1852: one new constitution, from 47 sections to 106, wit\' da powers of da legislature, da courts an\' da executive all spelled out. 1864: Kamehameha V wen put in one new one himself.', p: 'In 1852 a new constitution grew from 47 sections to 106 and spelled out the powers of the legislature, the courts and the executive. In 1864, Kamehameha V put a new one in place himself.' },
          { i: 'So yeah, brah: one real government, wit\' laws, courts an\' one legislature, long before statehood. Da 1839 an\' 1840 papers stay on da shelf hea. Go read um!', p: 'So: a real government, with laws, courts and a legislature, long before statehood. The 1839 and 1840 papers are on the shelves here. Go read them!' }
        ],
        sources: [{ label: 'Wikipedia: 1840 Constitution of the Kingdom of Hawaii', url: 'https://en.wikipedia.org/wiki/1840_Constitution_of_the_Kingdom_of_Hawaii' }, { label: 'Wikipedia: 1852 Constitution of the Kingdom of Hawaii', url: 'https://en.wikipedia.org/wiki/1852_Constitution_of_the_Kingdom_of_Hawaii' }] },
      { id: 'ea', title: 'Sovereignty restored', years: '1843', where: 'at Kaimū, by the kupuna', at: [{ place: 'kaimu', r: 24 }],
        cards: [
          { i: 'Sit down, talk story. 1843: one British captain, Lord George Paulet, wen take over da Kingdom, an\' his own bosses never even say okay.', p: 'Let\'s talk story. In 1843 a British captain, Lord George Paulet, took over the Kingdom without his own superiors\' permission.' },
          { i: 'About five months later, Rear Admiral Thomas wen give um back. July 31, 1843, da Hawaiian flag go up again. Dass Lā Hoʻihoʻi Ea, Sovereignty Restoration Day.', p: 'About five months later, Rear Admiral Thomas gave it back. On July 31, 1843, the Hawaiian flag went up again. That is Lā Hoʻihoʻi Ea, Sovereignty Restoration Day.' },
          { i: 'Kamehameha III wen say: "Ua mau ke ea o ka ʻāina i ka pono." One way fo\' say um in English: da sovereignty of da land stay restored by righteousness. Still yet, dass Hawaiʻi\'s motto today.', p: 'Kamehameha III said: "Ua mau ke ea o ka ʻāina i ka pono." One translation: the sovereignty of the land is restored by righteousness. It is still Hawaiʻi\'s motto today.' },
          { i: 'Den November 28, 1843, Britain an\' France wen formally recognize dat Hawaiʻi stay independent. Lā Kūʻokoʻa, Independence Day! One love!', p: 'Then on November 28, 1843, Britain and France formally recognized Hawaiʻi\'s independence. That is Lā Kūʻokoʻa, Independence Day.' }
        ],
        sources: [{ label: 'Wikipedia: Independence Day (Hawaii)', url: 'https://en.wikipedia.org/wiki/Independence_Day_(Hawaii)' }, { label: 'Ka Wai Ola: Lā Hoʻihoʻi Ea, our first national holiday', url: 'https://kawaiola.news/ea/la-hoihoi-ea-our-first-national-holiday/' }] },
      { id: 'bayonet', title: 'The Bayonet Constitution', years: '1887', where: 'by the sugar story stone in Honokaʻa', at: [{ marker: 'km1', r: 24 }],
        cards: [
          { i: 'Dis coast wen grow on sugar, an\' sugar money stay part of dis story. Listen up.', p: 'This coast grew on sugar, and sugar money is part of this story.' },
          { i: '1887: one armed militia, da Honolulu Rifles of da Hawaiian League, wen force King Kalākaua fo\' sign one new constitution. Sign um or lose da throne. Dass why dey call um da Bayonet Constitution.', p: 'In 1887 an armed militia, the Honolulu Rifles of the Hawaiian League, forced King Kalākaua to sign a new constitution or be deposed. That is why it is called the Bayonet Constitution.' },
          { i: 'Da King wen lose plenty power. Fo\' vote fo\' da House of Nobles, you need $600 a year or $3,000 in property, an\' dat wen shut out about two-thirds of da people. Asian residents wen lose da vote completely.', p: 'The King lost much of his power. To vote for the House of Nobles you needed $600 a year or $3,000 in property, which shut out about two-thirds of the people. Asian residents lost the vote entirely.' },
          { i: 'Plenty of da men who kept da vote were rich from sugar. Queen Liliʻuokalani wen say her braddah signed um "under absolute compulsion." Remember dis one: get mo\' to da story.', p: 'Many of the men who kept the vote were wealthy from sugar. Queen Liliʻuokalani said her brother signed it "under absolute compulsion." Remember this: there is more to the story.' }
        ],
        sources: [{ label: 'Wikipedia: 1887 Constitution of the Hawaiian Kingdom', url: 'https://en.wikipedia.org/wiki/1887_Constitution_of_the_Hawaiian_Kingdom' }] },
      { id: 'overthrow', title: 'January 17, 1893', years: '1893', where: 'at the KHPA Office on Keawe St in Hilo', at: [{ place: 'hiloOffice', r: 16 }],
        cards: [
          { i: 'Dis one no joke, so I going talk straight. January 1893: Queen Liliʻuokalani wen propose one new constitution. Thousands of Native Hawaiian voters had signed petitions asking fo\' one.', p: 'This one is serious, so I will speak plainly. In January 1893, Queen Liliʻuokalani proposed a new constitution. Thousands of Native Hawaiian voters had signed petitions asking for one.' },
          { i: 'January 16, U.S. Minister John L. Stevens wen bring 162 sailors an\' Marines off da USS Boston into Honolulu. Next day, da Committee of Safety read one proclamation in front ʻIolani Palace an\' set up one "Provisional Government."', p: 'On January 16, U.S. Minister John L. Stevens brought 162 sailors and Marines from the USS Boston ashore in Honolulu. The next day, the Committee of Safety read a proclamation in front of ʻIolani Palace and set up a "Provisional Government."' },
          { i: 'Da Queen no like blood spill. She wen yield "to da superior force of da United States of America," under protest, an\' ask da U.S. fo\' undo what its own representatives wen do.', p: 'The Queen wanted no bloodshed. She yielded "to the superior force of the United States of America," under protest, and asked the United States to undo the action of its representatives.' },
          { i: 'President Grover Cleveland sent James Blount fo\' investigate. Den Cleveland himself wen call um "an act of war, committed with the participation of a diplomatic representative of the United States and without authority of Congress."', p: 'President Grover Cleveland sent James Blount to investigate. Then Cleveland himself called it "an act of war, committed with the participation of a diplomatic representative of the United States and without authority of Congress."' },
          { i: 'So why plenty people say da overthrow was illegal? Da U.S. Minister an\' troops wen help, an\' Congress never say yes. Da Queen never give up da nation, she only yield under protest. An\' 100 years later, in 1993, Congress itself wen apologize.', p: 'So why do many people say the overthrow was illegal? The U.S. Minister and troops helped, without the approval of Congress. The Queen never gave up the nation: she yielded under protest. And in 1993, a hundred years later, Congress itself apologized.' },
          { i: 'Da 1993 apology quote Cleveland on "the illegal acts of the conspirators," an\' say da Native Hawaiian people "never directly relinquished their claims to their inherent sovereignty as a people." Dass Congress talking, not me.', p: 'The 1993 apology quotes Cleveland on "the illegal acts of the conspirators," and says the Native Hawaiian people "never directly relinquished their claims to their inherent sovereignty as a people." Those are Congress\'s words.' },
          { i: 'Not everybody tell um da same way. One 1894 Senate report, da Morgan Report, wen clear Stevens an\' da troops. An\' in 2009 da U.S. Supreme Court said da apology\'s "whereas" parts no stay legally binding. Read da papers, talk story wit\' da kūpuna, an\' think fo\' yourself.', p: 'Not everyone tells it the same way. An 1894 Senate report, the Morgan Report, cleared Stevens and the troops. And in 2009 the U.S. Supreme Court said the apology\'s "whereas" statements are not legally binding. Read the documents, talk with the kūpuna, and think for yourself.' }
        ],
        sources: [{ label: 'Public Law 103-150, the Apology Resolution (1993)', url: 'https://www.govinfo.gov/content/pkg/STATUTE-107/pdf/STATUTE-107-Pg1510.pdf' }, { label: 'Wikipedia: Overthrow of the Hawaiian Kingdom', url: 'https://en.wikipedia.org/wiki/Overthrow_of_the_Hawaiian_Kingdom' }, { label: 'Wikipedia: Blount Report', url: 'https://en.wikipedia.org/wiki/Blount_Report' }, { label: 'Wikipedia: Apology Resolution', url: 'https://en.wikipedia.org/wiki/Apology_Resolution' }] },
      { id: 'queen', title: 'The Queen in her palace', years: '1895 to 1898', where: 'after the ʻIolani Palace flight, or on your next visit to the KHPA Office', at: [{ event: 'palace' }, { place: 'hiloOffice', r: 16 }], after: 'overthrow',
        cards: [
          { i: 'Remember ʻIolani Palace, in Honolulu? January 1895, get one uprising fo\' bring back da Queen. It wen pau after four days.', p: 'Remember ʻIolani Palace in Honolulu? In January 1895 an uprising tried to restore the Queen. It ended after four days.' },
          { i: 'After guns wen turn up, da Queen wen get arrested an\' held in one upstairs bedroom of her own palace. January 24, 1895, she signed one abdication.', p: 'After guns were found, the Queen was arrested and held in an upstairs bedroom of her own palace. On January 24, 1895, she signed an abdication.' },
          { i: 'Locked up, she an\' her companions wen sew one quilt full of Hawaiʻi\'s story, an\' she wrote "The Queen\'s Prayer," Ke Aloha o Ka Haku. Even den, she wen choose aloha.', p: 'While confined, she and her companions sewed a quilt full of Hawaiʻi\'s story, and she wrote "The Queen\'s Prayer," Ke Aloha o Ka Haku. Even then, she chose aloha.' },
          { i: 'She got one full pardon in October 1896, an\' in 1898 her book came out: Hawaiʻi\'s Story by Hawaiʻi\'s Queen. Her own words, brah. Go read um.', p: 'She received a full pardon in October 1896, and in 1898 her book came out: Hawaiʻi\'s Story by Hawaiʻi\'s Queen. Her own words. Go read it.' }
        ],
        sources: [{ label: 'Wikipedia: Liliʻuokalani', url: 'https://en.wikipedia.org/wiki/Lili%CA%BBuokalani' }, { label: 'Wikipedia: Overthrow of the Hawaiian Kingdom', url: 'https://en.wikipedia.org/wiki/Overthrow_of_the_Hawaiian_Kingdom' }] },
      { id: 'kue', title: 'Kūʻē: 21,269 names', years: '1897 to 1898', where: 'at the KHPA Office, after the Queen\'s story', at: [{ place: 'hiloOffice', r: 16 }], after: 'queen',
        cards: [
          { i: 'Get mo\' story, bredren! 1897: Hui Aloha ʻĀina wen gather names against annexation. In one week, 21,269 people wen sign.', p: 'There is more! In 1897, Hui Aloha ʻĀina gathered names against annexation. In a single week, 21,269 people signed.' },
          { i: 'Kūʻē mean "to oppose." Four delegates wen carry da petitions to da U.S. Senate in Washington, D.C. Da annexation treaty no get da two-thirds vote it needed.', p: 'Kūʻē means "to oppose." Four delegates carried the petitions to the U.S. Senate in Washington, D.C. The annexation treaty did not get the two-thirds vote it needed.' },
          { i: 'But in 1898 Congress wen pass da Newlands Resolution instead, an\' on August 12, 1898 dey held one annexation ceremony at ʻIolani Palace. One resolution, not one treaty: dass da part people still argue about.', p: 'But in 1898 Congress passed the Newlands Resolution instead, and on August 12, 1898 an annexation ceremony was held at ʻIolani Palace. A resolution, not a treaty: that is the part people still argue about.' }
        ],
        sources: [{ label: 'Wikipedia: Kūʻē Petitions', url: 'https://en.wikipedia.org/wiki/K%C5%AB%CA%BB%C4%93_Petitions' }, { label: 'Wikipedia: Overthrow of the Hawaiian Kingdom', url: 'https://en.wikipedia.org/wiki/Overthrow_of_the_Hawaiian_Kingdom' }] },
      { id: 'today', title: 'From 1959 to today', years: '1900 to today', where: 'at the Ka Lae lookout, or at the KHPA Office after the Kūʻē story', at: [{ place: 'kalPoint', r: 30 }, { place: 'hiloOffice', r: 16 }], after: 'kue',
        cards: [
          { i: '1900, Hawaiʻi wen become one U.S. territory. June 27, 1959: voters wen choose statehood, wit\' at least 93 percent fo\' um on every major island. August 21, 1959: da fiftieth state.', p: 'In 1900 Hawaiʻi became a U.S. territory. On June 27, 1959, voters chose statehood, with at least 93 percent in favor on every major island. On August 21, 1959, it became the fiftieth state.' },
          { i: '1993, Congress wen apologize fo\' da overthrow. 2009, da Supreme Court said dat apology no create new legal rights.', p: 'In 1993 Congress apologized for the overthrow. In 2009 the Supreme Court said that apology did not create new legal rights.' },
          { i: 'Today, plenty Hawaiians an\' groups, like da folks at KHPA, still stand fo\' da Kingdom, fo\' ea an\' fo\' aloha ʻāina. Others see um different. Learn da history, talk story wit\' da kūpuna, an\' make up your own mind.', p: 'Today many Hawaiians and groups, like the people at KHPA, still stand for the Kingdom, for ea and for aloha ʻāina. Others see it differently. Learn the history, talk story with the kūpuna, and make up your own mind.' },
          { i: 'An\' me? I stay one rooster from Puna. I crow every morning fo\' remind everybody: Ua mau ke ea o ka ʻāina i ka pono.', p: 'And me? I am a rooster from Puna. I crow every morning to remind everyone: Ua mau ke ea o ka ʻāina i ka pono.' }
        ],
        sources: [{ label: 'Wikipedia: Hawaii Admission Act', url: 'https://en.wikipedia.org/wiki/Hawaii_Admission_Act' }, { label: 'Public Law 103-150, the Apology Resolution (1993)', url: 'https://www.govinfo.gov/content/pkg/STATUTE-107/pdf/STATUTE-107-Pg1510.pdf' }, { label: 'Cornell LII: Hawaii v. Office of Hawaiian Affairs (2009)', url: 'https://www.law.cornell.edu/supct/cert/07-1372' }] }
    ]
  },

  /* CHAPTER 4 · HOʻOULU (v2.3): Ka Lae (South Point). Plant kī along the community longhouse, mow the grass with a push mower,
   * empty the clippings into the biogas digester. Biogas made (gas per clipping) lights the stove, then the lamps, then the
   * longhouse grows into separate hale (a kauhale). v2.5: then the hot water and lights machine, the Hale Kula and its four trades
   * (see v25). The three `sites` are now kupuna yards (lawn care jobs, paid in silver), not new villages. Grass grows back after `regrow` seconds. Stylised game fiction; the real
   * Ka Lae is a National Historic Landmark, and the game builds nothing on its historic sites. */
  ch4: {
    title: 'Chapter 4 · Hoʻoulu', ki: 8, bag: 300, gasPer: 0.25, stages: [40, 110, 180], grow: 0.85, regrow: 240,
    kc: { ki: 10, stove: 20, lights: 25, hooulu: 40, village: 30, done: 100 }, trust: { village: 4, done: 10 },
    sites: [
      { id: 'vPuna', area: 'puna', at: 'hub', off: [-70, 50], name: 'Puna village' },
      { id: 'vHilo', area: 'hilo', at: 'kauhale', off: [45, 25], name: 'Hilo village' },
      { id: 'vHon', area: 'honokaa', at: 'honArrive', off: [70, -20], name: 'Honokaʻa village' }
    ],
    hale: ['Hale noa', 'Hale ʻāina', 'Fishing gear house', 'Hale waʻa', 'Cookhouse'],
    point: 'Ka Lae: the southernmost point of the 50 states, and one of the earliest places people settled in Hawaiʻi. The real Ka Lae is a National Historic Landmark, with canoe mooring holes cut into the rock, a heiau and a fishing shrine. Look, and leave it as you found it.',
    fullBag: 'Your clipping bag is full. Empty it into the digester by the longhouse.'
  },

  /* KINS LEI KEIKI GYMNASTICS (v2.3, kins-lei.js): Kinsley's studio on Keawe St in Hilo. Three short events; each pays its reward
   * the first time you earn stars, and 3 KC for a two-star-or-better repeat. Two stars or more in all three events earns the
   * Kins Lei, a ribbon lei. difficulty: Keiki (fewer moves, slower rings, a calmer beam) or Pro. Lines are Kinsley's; edit freely. */
  kinsLei: {
    title: 'Kins Lei Keiki Gymnastics', sub: 'Coach Kinsley · Keawe St, Hilo', coach: 'Kinsley', repeat: 3, ribbonKC: 25,
    events: [
      { id: 'floor', name: 'Floor · Tumbling run', how: 'Tap Go when the ring meets the circle. Then stick the landing!', reward: 10 },
      { id: 'beam', name: 'Beam · Balance walk', how: 'Keep the dot in the green with ◀ ▶. Tap Go for the pose, then stick the landing!', reward: 15 },
      { id: 'tramp', name: 'Trampoline · Bounce and trick', how: 'Tap Go as you land to bounce higher. Tap Go at the top for a trick!', reward: 20 }
    ],
    floorMoves: ['Forward roll', 'Cartwheel', 'Round-off', 'Handstand', 'Jump half turn', 'Cartwheel'],
    tricks: ['Tuck jump', 'Star jump', 'Pike jump'],
    difficulty: { keiki: { name: 'Keiki', moves: 4, ring: 1.35, beam: 0.75, win: 0.2, zone: 0.45, push: 2.6, damp: 2.2 }, pro: { name: 'Pro', moves: 6, ring: 0.95, beam: 1.15, win: 0.13, zone: 0.35, push: 3.2, damp: 1.4 } },
    lines: { perfect: 'Perfect!', good: 'Nice!', wobble: 'Little wobble. Keep going!', miss: 'Keep going, you got this!', stuck: 'Stuck it!', hop: 'Little hop. Good landing!', step: 'Step it out. Next time!',
             fall: 'Oops! Hop back up.', higher: 'Higher!', lower: 'Tap as you land!', start: { floor: 'Point your toes and have fun!', beam: 'Eyes on the end of the beam. Arms out!', tramp: 'Land in the middle and tap as you touch!' },
             end: ['Mahalo for coming to class!', 'You did your best. That is all I ask.', 'Proud of you! Come back any time.'] }
  },

  /* COQUÍ PATROL (v1.7): a timed night crossing game at the post on Puna St (open from dusk to dawn). Nights open in order.
   * secs: the night timer; speed: traffic and stream speed; logs: log length in squares; cars: cars per lane; pigs: pigs cross
   * the middle strip; reward: KC for the first clear. Coins grabbed pay 1 KC each; a replay clear pays repeat KC. */
  coqui: {
    title: 'Coquí Patrol', sub: 'After dark in Puna: catch the calling coquí before the night runs out',
    nights: [
      { id: 'n1', name: 'Night 1 · Puna St', secs: 75, speed: 1, logs: 3.2, cars: 2, reward: 20 },
      { id: 'n2', name: 'Night 2 · The highway', secs: 70, speed: 1.3, logs: 2.6, cars: 3, reward: 30 },
      { id: 'n3', name: 'Night 3 · After the rain', secs: 65, speed: 1.55, logs: 2.2, cars: 3, pigs: true, reward: 45 }
    ],
    difficulty: { easy: { name: 'Easy', speed: 0.8, time: 1.25, lives: 4 }, normal: { name: 'Normal', speed: 1, time: 1, lives: 3 }, hard: { name: 'Hard', speed: 1.25, time: 0.85, lives: 3 } },
    repeat: 5, worldMax: 10,
    lines: { start: 'Catch all five coquí before the night runs out!', caught: 'Got one! {left} to go.', splash: 'Splash! Ride the logs across the stream.', hit: 'Watch the road!', pig: 'Pig! Stay off the trail.', time: 'The night is over.', win: 'Every coquí caught!' }
  },

  /* LORE (v2.2): story stones and voices. Every history marker starts as a hidden, mossy story stone. Walk near one to find it
   * (findRadius m), hold Act to brush it clean, and its story plays as short cards, read aloud if Voices are on. The stories are
   * the sourced text in history-markers.js, unchanged; nothing here adds history.
   *   storytellers: NPC id -> the area whose hidden stones they hint at. hint lines use {place} (where the stone is).
   *   voices: speech settings per speaker name (the device's own text-to-speech; pitch and rate). 'story' reads the stones.
   *     These are placeholders: real recorded voices of kūpuna, with their permission, should replace them.
   *   hawaiian: words the voice should say the Hawaiian way (words with an ʻokina or kahakō are handled without a list). */
  lore: {
    findRadius: 22, kc: 3,
    storytellers: { storyHilo: 'hilo', storyHon: 'honokaa', kupuna: 'puna' },
    lines: {
      hint: ['There is a story stone near {place}. Find it, brush it clean, and listen.', 'Moʻopuna, the land remembers. Look near {place} for a stone with a story.'],
      done: 'You found every story stone around here. Mahalo for listening to the land.',
      found: 'You found a story stone! Hold Act to brush it clean.',
      rooster: 'A story stone! Brush it off. The kūpuna say every place has a story.',
      journal: 'Story stones you uncover are kept here. Tap one to hear it again.'
    },
    voices: {
      story: { pitch: 0.82, rate: 0.88 }, Kupuna: { pitch: 0.78, rate: 0.86 }, Archivist: { pitch: 0.95, rate: 0.93 }, 'Attorney General': { pitch: 0.95, rate: 0.93 }, 'Minister of Foreign Affairs': { pitch: 0.72, rate: 0.86 }, 'KHPA Clerk': { pitch: 1.05, rate: 0.98 }, Rooster: { pitch: 1.45, rate: 1.08 },
      Faith: { pitch: 1.15, rate: 0.98 }, Iziah: { pitch: 1.05, rate: 1 }, 'Master Mason': { pitch: 0.7, rate: 0.9 }, 'JAH Run': { pitch: 0.85, rate: 0.95 },
      Savy: { pitch: 1.2, rate: 1 }, Mariell: { pitch: 1.2, rate: 0.98 }, Mahi: { pitch: 1.15, rate: 0.98 }, Sushi: { pitch: 1.1, rate: 1.02 }, '': { pitch: 0.9, rate: 0.92 }
    },
    hawaiian: ['puna', 'hilo', 'pele', 'kalapana', 'wailoa', 'aloha', 'mahalo', 'kupuna', 'moku', 'ola', 'kamehameha', 'keawe', 'peleleu', 'wahi', 'pana',
      'keiki', 'kuleana', 'mauna', 'loa', 'kea', 'lehua', 'hula', 'ipu', 'lei', 'kumu', 'pono', 'hale', 'makai', 'mauka', 'leilani', 'kapoho', 'waimanu',
      'kaleleiki', 'manu', 'koa', 'mamane', 'kalei', 'honolii', 'ohana', 'aina', 'mana', 'kahiko']
  },

  /* KEIKI CREW HQ (v2.1): the crew's home screen (Bag → Crew HQ, or K). Everything stays on the device; nothing is sent
   * unless a parent sends a crew report.
   *   ranks: XP needed for each rank. XP = badge XP + missionXP per finished mission + reportXP per crew report (one a day).
   *   colors: crew colors for the card, the avatar and the crew tee (name is read out to screen readers).
   *   badges: id, name, how to earn it, xp, glyph (text symbols; \uFE0E keeps them from turning into emoji), color.
   *   codes: crew codes to redeem (case and spaces don't matter). badge: badge it unlocks; tee: unlocks the crew tee;
   *   kc: Kanaka Coin; text: what the player sees. Add a new code here when a crew idea ships, and send it to the crew. */
  crew: {
    ranks: [{ name: 'Rookie', xp: 0 }, { name: 'Scout', xp: 40 }, { name: 'Builder', xp: 100 }, { name: 'Designer', xp: 180 }, { name: 'Lead Designer', xp: 280 }, { name: 'Crew Legend', xp: 400 }],
    missionXP: 5, reportXP: 10,
    colors: [{ hex: '#1ec8e8', name: 'Ocean' }, { hex: '#ff7a2f', name: 'Lava' }, { hex: '#ff4d5e', name: 'Lehua' }, { hex: '#ffd23f', name: 'ʻŌlena' }, { hex: '#5fd068', name: 'Fern' }, { hex: '#a879ff', name: 'Twilight' }],
    badges: [
      { id: 'crew', name: 'Crew Member', how: 'Pick your crew nickname', xp: 10, glyph: '\u2726', color: '#1ec8e8' },
      { id: 'codes', name: 'Code Cracker', how: 'Redeem your first crew code', xp: 20, glyph: '\u2318', color: '#a879ff' },
      { id: 'backup', name: 'Backup Boss', how: 'Copy your save code', xp: 15, glyph: '\u2B22', color: '#5fd068' },
      { id: 'tinker', name: 'Lab Tinkerer', how: 'Play with Crew Lab settings', xp: 20, glyph: '\u2699\uFE0E', color: '#ff7a2f' },
      { id: 'sharer', name: 'Code Sharer', how: 'Copy a Crew Lab share code', xp: 15, glyph: '\u21C4', color: '#1ec8e8' },
      { id: 'reporter', name: 'Reporter', how: 'Send or copy a crew report', xp: 25, glyph: '\u2709\uFE0E', color: '#ffd23f' },
      { id: 'bughunter', name: 'Bug Hunter', how: 'Report something that broke', xp: 25, glyph: '\u2731', color: '#ff4d5e' },
      { id: 'ideas', name: 'Idea Machine', how: 'Send an idea to add', xp: 20, glyph: '\u270E\uFE0E', color: '#ffd23f' },
      { id: 'forest', name: 'Forest Friend', how: 'Bring the ʻamakihi back to Puna', xp: 30, glyph: '\u2766', color: '#5fd068' },
      { id: 'nightowl', name: 'Night Owl', how: 'Clear Night 3 of Coquí Patrol', xp: 30, glyph: '\u263E\uFE0E', color: '#a879ff' },
      { id: 'royal', name: 'Royal Look', how: 'Wear the Kanaka Royal Helmet', xp: 15, glyph: '\u265B\uFE0E', color: '#ff4d5e' },
      { id: 'shipped', name: 'Shipped!', how: 'Redeem a code for a crew idea that made it into the game', xp: 50, glyph: '\u2605', color: '#ffd23f' },
      { id: 'roomie', name: 'Crew Up', how: 'Join a crew room online (with a parent okay)', xp: 20, glyph: '\u25C9', color: '#a879ff' },
      { id: 'crewteam', name: 'Crew Team', how: 'Finish a crew mission with your crew room (v5.6)', xp: 30, glyph: '\u2726', color: '#a879ff' },
      { id: 'tumbler', name: 'Stuck It!', how: 'Earn three stars in a Kins Lei gymnastics event', xp: 20, glyph: '\u2740', color: '#ff8fb1' },
      { id: 'kupuna', name: 'Kupuna Helper', how: 'Finish 5 jobs for the kupuna (v2.5)', xp: 25, glyph: '\u2618\uFE0E', color: '#5fd068' },
      { id: 'reef', name: 'Reef Friend', how: 'Earn three stars on a Ka Lae reef dive (v2.5)', xp: 25, glyph: '\u2248', color: '#1ec8e8' },
      { id: 'feather', name: 'Hilo Feather', how: 'Beat Coach Kimo at the Hilo Moa Gym (v2.5)', xp: 30, glyph: '\u2767', color: '#ffd23f' },
      { id: 'kauhale', name: 'Kauhale Builder', how: 'Open a Hale Kula in every community (v2.6)', xp: 35, glyph: '\u2302', color: '#d4af37' },
      { id: 'planter', name: 'Native Planter', how: 'Plant native seedlings in all five regions (v2.9)', xp: 30, glyph: '\u273F', color: '#5fd068' },
      { id: 'kaaahi', name: 'Kaʻaahi Kau Lewa', how: 'Open the monorail with all four homesteads (v2.9)', xp: 35, glyph: '\u21C6', color: '#1fb5a8' }
    ],
    codes: {
      KEIKICREW: { badge: 'codes', tee: true, text: 'Welcome to the crew! The crew tee is unlocked: pick its color on your crew card.' },
      HOOULU: { ch4: true, text: 'Chapter 4 is open for crew testing! Get a ride down Highway 11 from Hilo to Ka Lae (South Point).' }
    },
    /* Real tee codes: each Rasta Rooster tee order email shows one code (RR-XXXX-XXXX) that unlocks the Real Rooster Tee.
     * Only SHA-256 hashes are kept here, so the codes can't be read from the game. salt + 'RR' + the 8 letters, no dashes.
     * A code works once per device. To retire this set, make a new one with a new salt and swap both lists. */
    realTee: { outfit: 'real-rooster-tee', salt: 'khpa-real-tee-v1:', text: 'Mahalo for wearing the real one! The Real Rooster Tee is in Savy Studio and your Bag.',
      hashes: ['41c27c9a2efc5efe0d2931a99f487b5b8fa64f9ada19a4122bf268259c2cb5b9','c9893c82aa5e7e67c7c0c5d976449a61e6c7689a75eafef978847500b80e53f6','c49a7bc3c7e7beb8e87f97f6bf43338d14a8e77cdd7d321d2ccc7d3b1cc27668','7208fdcf6796792a910e6da5655ccec00b179a4dc95d985d45c675069a6ac4e9','b3fa1be966af12b3f867964b353f87423a4492f03e89c07b6e58c9f0ed3845ff','25ea3b71df330a901f31b764c28d30c7906633f11062de25c35924a6069d82a5','785e451c989f5854db6f6b7145a787af936974025e1d5c2b5ac12bbcdda750e7','f6b2c358632ad4709ca9c9b38b599772af9d37546c771deb222b3259497eeea9','f302eb9cdefacc8cc305421fb2c8c3b2ec36233e26c8951595524b7deb42574a','4a55f79abc16a1fc69339838e5e7981d215de2334d61a786691f26378132a363','6c94add4de33f4c66582c7fb8a946089a1a54c767a549a1b061debf353b3be46','54e3767d54e515136f0b7345fed5ea25d636af7a068e93c3d6053e408135775c','5491429521a6fb58f351067ea7b01f4eddc94b82c6bbf5bd667b141389a21387','eaad2edeca61ad073dd7bff5e08603712e6b2a7b4cf25f6d81bf318b65a872f5','1476a9bddd48890f2383f45c77940243a42c52f9b8802335734e7c6f0d5376e5','b76dfee69db9acffa7dfb5c9a4c7f4a5210869c501cd68b92b64ea33555f51ea','678af6514053ba9db6562ee47c75f984b0daa6421fcba34515bdc17e16e4d54e','9dd7ce7921877660733433149a6eb3b9bf5b607e3d8b4a51e55c9f4903890ef6','a371219867ca24660d5ba4051b80cfb4d459af165991a0465bbe7f0b22434d1a','2201a587f0f476e8d2e9f5c26c0e30fbf616ca226a729cfc3b3a754b97c7cce1','189516a4f610cff01bba40a3813d42e327778ec5c8436a22d4b44e83ef6bac8d','fd867c1574067f2452da0558d91f237b7a89062c47e20e9c602b9f2331adfb0b','1092a7f35a2439aea8f0f23d7f08b3ee63137d2d0c308933332614db282e5faa','e11b40b26da5bee4c821e59f5897040c4d0002db5bf03cbd8a7932e01edfda6e','35d6bc1e981dd46b2997f7edc8abcc473a1249764ed7fb6634f99e793466c2a6','597d78117e481e2fe41aa61b3b5bd2a8371ed1b6481703c2d0bdc6c1ce0b9bf1','e501d7a0522d0e9eeb7bdadea87da07e92744ad669117d9099ba7c33fc1ba9a0','c4335e58c5b4ff5ef4ac671f81e9affbaeb54ceb8912467ea7644e2de83010c0','7b341e461d5641a08815e35ee8fd30c24e2c0b4518164cfe12a352c84435f60d','a6b61adfe345f9e872fff5324692b247f723ecb2ef183deb8eebfc0236a23481','22fbb2fb3fba0f1453fb54a4643e407414fae51e37ae5f83ac7fc42dc599ecef','fd0c7c87272d97c5cd25ac2676c141c397d73cc42156a88a05e95f80ee6fd64b','122e93248ca011dfb231aa592ada1ea80484406d28a4c703f5d73e95bff5234a','d2092cba24b351bb323bc01c6bf821f9ff67db505e8f1c9beb76aba84a174816','b9956600ad08a983580cd9f3030b40dd0fc571f2f63756a53f2074d4eee1e75f','a00828a1fbff9f5afe7b4ac747f1f37dc6fb5a45d18577545ef26837be496ad3','3ee350bfac07bab1da1b6474852d6fbd1ab26dd865d6136154f72a8a24cfc7dd','8f32bec01797df5ca9c2627e7670277a43d94255d10b60ba273c931a1a7465b4','5dda4691e5516df0c6017094097d0fba04b3d45ff73d859283e9f8641b6b41e6','6540c21ad05ea0c94bc00b86c9e8c8d1dbf66f5211095f85b575113f4a8c20eb','7e83bdaf0a868f6ed0b862117b6aacc6bea29cf91dd46cfb91e7b05a93b96328','165bb460f60ca898165af826d07b5e79a05e8878a22636fc1e223b1b01355712','c60ea1c5ef0073356d5661e4926881a1a38039f5110810d8dae6089efc53eba8','8fe6280aaba14500d53dffd8f03ff06a87a61560de8384c863f32896ba38a82a','5ffadea5e52a25192cfd476a1f2a2cc761e658d2eaac9b10a7fc37ddf864a887','d6774b40fb5e38fb095a4c61fb9b4c35db3519db8cee4f56e123e11fdb8484b8','c11a879affff17c46b657fb58758d3a27318d95febcc91729ee5dcb6ec075096','fd458bdb29076f51128150583357fda4007bea733365746a72e0f5aca3631707','00ec63bf0fbb6b52a8ff14000b630c67aa200f8646396209167a7f637ba916dd','9d5925a9076641b1adbe284f169ebef515f33da6e8b693c24aaf2dc074a5a5b9','b45111fdcbe0ae7f5905ebc51c1401ee031959f790ae9fceb12e1e4f31677f2a','03bab2277ba645f9c4eb020c43679e29a3e149da21eaa206c313cb4dde59f543','537e9533d3781cf1e72a54beea338fdc9ae0de28f469085b2fd34794cd088f08','738dcda61e2aac5e7182472e722c2546a32514690d442478ab3df35a687430b2','8775db077501fe49a27395129f6af84d6b0225a3bff3bacd60a545a4b4cba70d','0ef0d0bed2677bad8834391c1ed3f8648841b9ec250933e6d2778c17a47d895f','42d0d57fa61285cd409d12bd8344dfcd9f3ee645881924bc9bde242d03d9c220','40baedbacae4fd65b0c4909ddde73bfcf0fca41025747bb5e05a6df6f9df9866','e49369bdc7d916e9cab9f0ac5a83f422638c163304b25a14af40333fedb737e3','7eabb08a3a3839d56b2b989eea56bd60714405efd0857e768c7fbde6bd7931c3','30dcfc797ceed429a07ca382e3d66ca14c7ef1d21cb1259490cfa29199f136ed','cb24869ec4cae4bea7023b9e509e7f3e9112e99fee17c0559306cd096ae6dfab','a7db1a1f8115c10b0fec5c80ae2f75fc9eb9a7c2f7b28d67827ed00acece917b','f2d3c28d87c4f3a4d4cee5cba0629bf836681649674b7cb6757be0d3f857fc47','c3d9f3018dca987693bc064550556cfd15fc4cb5d1967a8425375dba6cd5c697','88649e8ed99a9de5b6c2872727849d7ac26761f76d58a008d4b361d079c3972b','275f8a1cb501b059f33284d0d02c7c3b075743437ad4b33eff06a7995540c974','81603e838a3f57d5e203cde6765681fd55b22c7e7697ca972d54917f6580f7c4','01cce7209bd2b2b950d6faaa35d5b16c146fe16e79cd43be2afe276518d963f8','2fb74cb4245535e36d8b2353e1984cd56cbecdfcfed5a5f078d12d992aaaf0e1','8804623612efec21c49899cbcf7ec483d8e62f693eb0955d302e483954a8f30d','5e6b7eb7a2953066966beed0f39310bd835bc574676fd4090f70ab89cc1b2e7c','c3211e7bd52ce42f1e8bab8963961b66d9a91f2627967bb125fa431f6194b3ac','40ea28ec11b5a2c3689826093e7a5ca1ee91f9adf9ab23a7a79196be5c567d59','71a494691607c866d4e4631bab02421aac04ea10d251898f01ebecef5cc498d8','aa0c78b2d30f2596995c752ff4686c7392c42226b0e7f23fef9a1679ccda6ff8','058ae72199c926b36a0caa6884c3bc93eceb0fb1c5ef78264acf99079ca5d5e4','873d50ff8cc8858e59c3161be1986a8287cd1054123ae91ea2ee911abcf65509','d9d9d7460c4c4ec6d67048abf00e86217cba36cd60a5e74ee50cd0f571f18aaa','7af1530f21ca4d4ce40ae2004af440fc87a8b0f2933d0d8af591d12ae5bbafe2','8deaf74c031ffb461ad7673d1b4211fe6b4ade4965932d287a087c608d174546','bd617c37f644850219cc51f55c7409f42e6f728f2153396a3ee706d32ae0e25d','87c32f3fe1817fd256f15877ea41a6edabca2446a0cf4e372342135e4a469318','55d0a7cee5059dfba0d17f79ff54a2ce85cca24d20cd5ac0da4f0e37fec0cb4c','72a2a357cd982cf9bc86d51d1f745e1fa63683c67e72f21ac926b44b9e2a1df1','277c3ec8fd9d92af4dae4b9f7f915f5382a1f310cd63be567dc76d5f2e209425','18fe88f3b0ec57d5d6aaf2c71550a8f0df45011982ad685b24023d88f36dc485','13f0785cba36b2c30474f842c2f44b7d9422adb28ca9fe8ed904606e1e101977','f7f744f643a1852986c79395b068ba792bf093c091465fdc1d2910fe15f98b6d','c2aef32abcb15807875ad486d66d2a77cb5cee2a0aa73745b478667a388105d0','265c4c5b9f4b53ab73e05beac86fac4b1cb58d86ba570f8f45626d510bdebc7b','f3a2d95ceffeb31437a000a1660b263c20b6a142282a29ed2f5ffc8cf2055e03','9b3b6e5ef37ceeb5a58bbb164f7db10931e55d8dfa21ca35bd04d6ae48b0192e','b4cf991ebeb1830d0e32b15c7d09b0beb2064abb259e98b7894320d5c452aa75','9fd9660fd26c2f7ae8ae62ae54075f7a675e3fbb44d4d3c003bd702791a7c655','03778a306ddef7c1f69b15218f924ec429f84e7e7b8d5359e591941563e775ac','bd91ab64146092b0c490f00a92c8d059cdcdaec52ba89ed92a112a15a56c69db','c13e67a17bbc199e1a38508deee197b17ad406d5493df60d62d23bb20069f52a','2f9b7bd4dc00c9f33331130a7fff46c216f2accaa4a43a93cb7e9ef56f06fc9b','be2a5cb3a5e1a73e157c331eec61799576aa214363f6dba5a6e85177bc61657d'] }
  },

  /* YOUNG ALBIZIA (v2.0): trees too big to pull by hand, too small for Master Mason. Clear one with a koʻi (adze) and an ʻōʻō
   * (digging stick): chop on the beat (hits; the gold zone shrinks each hit), then lever the roots out (release in the green).
   * zone: gold zone half-widths per hit; speed: how fast the marker swings; misses: allowed before your arms give out;
   * lever: [low, high] green zone; leverSecs: seconds to full pressure. Rewards per tree. */
  young: { n: 8, zone: [0.17, 0.13, 0.1], speed: 2.6, misses: 4, lever: [0.68, 0.9], leverSecs: 1.6, slips: 3, kc: 12, lumber: 2, trust: 1 },

  /* STEWARDSHIP CONSEQUENCES (v2.0). As Puna's albizia spread falls and native vegetation rises, the world answers in tiers:
   * Hawaiʻi ʻamakihi come back (birds you can see and hear), ʻōhiʻa lehua bloom in the forest, native plants turn up to find,
   * and people notice (new lines). tiers: thresholds on the Stewardship Index (albizia spread at most inv, native at least nat). */
  steward: {
    tiers: [ { name: 'Recovering', inv: 60, nat: 20 }, { name: 'Thriving', inv: 30, nat: 45 }, { name: 'Flourishing', inv: 0, nat: 70 } ],
    birds: [0, 3, 6, 10],
    toasts: ['The ʻamakihi are back in Puna!', 'Lehua are blooming in the Puna forest, and native plants are coming back.', 'Puna is flourishing: the forest is loud with ʻamakihi.'],
    finds: [
      { id: 'ilima', name: 'ʻIlima', text: 'An ʻilima in bloom, small orange-gold flowers. Its blossoms are strung into lei.' },
      { id: 'naupaka', name: 'Naupaka kahakai', text: 'Naupaka kahakai by the shore: white half-flowers on thick, shiny leaves.' },
      { id: 'hapuu', name: 'Hāpuʻu', text: 'A young hāpuʻu tree fern, its new frond still curled tight.' },
      { id: 'maile', name: 'Maile', text: 'Maile vine climbing a tree. Leave it to grow: just breathe in the scent.' },
      { id: 'ohia', name: 'ʻŌhiʻa lehua seedling', text: 'An ʻōhiʻa seedling, red new leaves at its tip. Some day it will bloom.' },
      { id: 'palapalai', name: 'Palapalai', text: 'Palapalai, a lacy native fern, coming back in the shade.' }
    ],
    findKC: 3
  },

  /* FEED & HARDWARE (v1.7). A fictional store in Hilo. tools: one-time buys with lasting effects (fence: pigs can't root the
   * Puna plots; barrow: carry 10 seedlings; gloves: gather 25% faster; headlamp: a light at night). feed: scratch gives Mamacita's
   * flock a sack of feed (+1 rainbow egg). starts: new crops for the kauhale farm (Chapter 3), 3 plants each, with where they grow
   * best on the island. kc: KC per fruit sold; regrow: real seconds. */
  store: {
    name: 'Kuleana Feed & Hardware', sub: 'Honor the kūpuna · mālama keiki · mālama ke Akua',
    tools: [
      { id: 'fence',    name: 'Pig fence',     price: 60, desc: 'Fence panels around the Puna restoration plots. Feral pigs can no longer root up those seedlings.' },
      { id: 'barrow',   name: 'Wheelbarrow',   price: 40, desc: 'Carry 10 seedlings at a time instead of 5.' },
      { id: 'gloves',   name: 'Work gloves',   price: 25, desc: 'Pull, collect and plant 25% faster.' },
      { id: 'headlamp', name: 'Headlamp',      price: 20, desc: 'A light that goes where you go after dark.' },
      { id: 'koi',      name: 'Koʻi (adze)',   price: 30, desc: 'A steel-bladed adze for chopping young albizia trees that are too big to pull.' },
      { id: 'oo',       name: 'ʻŌʻō (digging stick)', price: 20, desc: 'A long digging stick for leverage: pry the roots out once the trunk is cut.' }
    ],
    feed: { id: 'scratch', name: 'Chicken scratch for Mamacita', price: 15, desc: "A sack of feed for the Dramalani flock. Mamacita adds a rainbow egg to your stash." },
    starts: [
      { id: 'maia',    name: 'Maiʻa (banana)',          price: 30, kc: 5, regrow: 90,  zone: 'Warm, wet lowlands like Hilo and Puna.' },
      { id: 'ulu',     name: 'ʻUlu (breadfruit)',        price: 40, kc: 7, regrow: 140, zone: 'Warm lowlands near the coast.' },
      { id: 'kalo',    name: 'Kalo (taro)',              price: 30, kc: 5, regrow: 110, zone: 'Wet patches (loʻi) fed by streams, and moist upland fields.' },
      { id: 'uala',    name: 'ʻUala (sweet potato)',     price: 20, kc: 3, regrow: 70,  zone: 'Sunny, drier ground: it needs little water.' },
      { id: 'lilikoi', name: 'Lilikoʻi (passion fruit)', price: 25, kc: 4, regrow: 80,  zone: 'A vine for lowlands and cooler uplands; it needs a trellis.' },
      { id: 'kope',    name: 'Kope (coffee)',            price: 45, kc: 8, regrow: 160, zone: 'Kona coffee grows on the western slopes of Hualālai and Mauna Loa, at about 800 to 2,500 ft. This sample row is a stretch in Hilo.' }
    ],
    guide: 'Hawaiʻi Island rises from the sea to the summits of Mauna Kea and Mauna Loa, so it has warm wet lowlands, cool uplands and dry slopes. Each start says where it grows best.'
  },

  /* GOLDEN SHOTS FOR THE VILLAGE (v1.8). Buy a round of golden shots from the Golden Shot Bar for everyone in the kauhale:
   * for boostSecs (real seconds while you play) the whole village works faster (crops ripen boostGrow x faster) and every sale is
   * worth boostSale x more. The first round gets the families farming ʻōlena (turmeric) themselves: olena plants, rootsPer roots
   * per plant each harvest, and trade roots buy another round from the bar. A game economy, not health advice. */
  shots: { price: 30, boostSecs: 300, boostGrow: 1.5, boostSale: 1.2, trade: 8, olena: { n: 4, rootsPer: 2, first: 45, regrow: 100 },
           first: 'A round of golden shots for the whole kauhale! Aunty Clarke wants to grow ʻōlena so the village can trade for more.',
           tradeLine: 'JAH Run takes the ʻōlena from the kauhale and sends back golden shots for everyone.' },

  /* VILLAGE (Chapter 3, v1.7). share: the Kingdom's share of every sale (5%). crops: how many plants, KC per fruit sold, and real
   * seconds to ripen the first time and to regrow. harvestsNeeded: harvests before the village projects open. Projects go in
   * order, A to Z: fund (from the village fund) and lumber. Builds give you KC and community trust. All in-game fiction. */
  village: {
    /* v1.9: the Kingdom's 5% builds and grows a harbor at South Point (Ka Lae), in stages (KC in the harbor fund). Game fiction. */
    harbor: { name: 'South Point harbor', stages: [
      { at: 3, name: 'The site is surveyed and blessed' }, { at: 8, name: 'Stone gathered for the breakwater' }, { at: 15, name: 'The breakwater rises' },
      { at: 25, name: 'A pier for canoes and boats' }, { at: 40, name: 'A canoe hale and a fish market' }, { at: 60, name: 'The harbor opens' } ] },
    share: 0.05, harvestTrust: 2, harvestsNeeded: 3, give: 10, projectKC: 10, projectTrust: 3, doneKC: 100, doneTrust: 10,
    crops: { papaya: { n: 6, kc: 3, first: 35, regrow: 75 }, pineapple: { n: 8, kc: 6, first: 55, regrow: 120 } },
    projects: [
      { id: 'kitchen', name: 'Community kitchen', desc: 'Cook together and feed everyone in the kauhale.', fund: 40, lumber: 6 },
      { id: 'water',   name: 'Water catchment',   desc: 'Rain tanks for the farm and the homes.', fund: 50, lumber: 0 },
      { id: 'homes',   name: 'Four more homes',   desc: 'Room for four more families.', fund: 80, lumber: 12 },
      { id: 'lights',  name: 'Path lights',       desc: 'Lights along the farm paths, for walking home after dark.', fund: 40, lumber: 0 },
      { id: 'school',  name: 'Hale Aʻo',          desc: 'A learning hale for the keiki.', fund: 70, lumber: 0 },
      { id: 'hall',    name: 'Gathering hale',    desc: 'A place for the whole village to meet, celebrate and plan.', fund: 100, lumber: 0 }
    ]
  },

  /* v1.9: the eruption shows on the Hilo and Puna horizons (far: [local x, z] per area), and after the eruption scene a timed
   * "eruption run" starts: reach the Kīlauea overlook within runSecs of play (scenes and menus pause it). Miss it and the next
   * episode starts after waitSecs, with retrySecs to get there. Rewards: runKC, runTrust. */
  eruption: { on: 150, off: 75, height: 95, heliPlume: 1.3, far: { hilo: [-150, 950], puna: [-900, -900] },
              runSecs: 150, retrySecs: 100, waitSecs: 25, runKC: 40, runTrust: 5,
              surfLine: 'You beat Sushi on Hard! Up the mountain, Kīlauea begins to erupt.' },

  /* MANA + HULA GROUPS + SHAKA (v1.6). Mana here is a simple game meter, not a claim about what mana is: in Hawaiʻi mana is a
   * deep idea of spiritual power and authority, and hula is taught by kumu hula. Dance with a hula group to fill the meter;
   * (v1.7: dancing is a rhythm game that fills a mana meter) at Palm Guard, spend it on a mana pulse that knocks nearby beetles out of the air for a moment.
   *   max: meter size. pulse: cost of one pulse. radius (m) and dmg / alphaDmg: what a pulse does. stun (s): extra time stunned.
   *   hula: mana per dance, hulaCd: seconds before the same group dances with you again.
   *   shaka: mana per shaka, shakaCd: seconds before the same person's shaka gives mana again, shakaKC: Kanaka Coin for the first
   *   shaka with each person. */
  mana: {
    max: 20, pulse: 5, radius: 12, dmg: 1, alphaDmg: 2, stun: 0.6, hula: 3, hulaCd: 90, shaka: 1, shakaCd: 45, shakaKC: 2,
    hulaTrust: 2, shakaTrust: 1,   /* v1.7: community trust for the first dance with each group and the first shaka with each person */
    /* v1.7 hula dance: hulaBeats steps, one a second. Timing windows in seconds (hulaPerfectWin, hulaGoodWin); meter change per
     * step (hulaPerfect, hulaGood, -hulaMiss). The meter becomes mana at the end: 100% = hulaMax. It counts as a dance with that
     * group (for the mission and trust) at hulaCount% or better. */
    hulaBeats: 16, hulaPerfectWin: 0.13, hulaGoodWin: 0.27, hulaPerfect: 8, hulaGood: 5, hulaMiss: 4, hulaMax: 5, hulaCount: 30,
    pulseName: 'Mana pulse', none: 'Not enough mana yet. Dance with a hula group to fill the meter.',
    full: 'Your mana is full. Spend it at Palm Guard.'
  },
  /* Hula groups practicing around the island: three dancers and a hoʻopaʻa (chanter) keeping time on an ipu heke.
   * at: a place from PLACES, off: [right, forward] metres from it. The game nudges each group onto clear, level ground. */
  hulaGroups: [
    { id: 'hulaHub',   area: 'puna',    at: 'hub',        off: [-20, 16] },
    { id: 'hulaKaimu', area: 'puna',    at: 'kaimu',      off: [-26, -2] },
    { id: 'hulaHilo',  area: 'hilo',    at: 'kamStatue',  off: [16, -14] },
    { id: 'hulaHon',   area: 'honokaa', at: 'honTheatre', off: [0, 16] },
    { id: 'hulaVol',   area: 'volcano', at: 'volArrive',  off: [-24, -16] }
  ],
  /* v2.3 MANA SPREADS. tiers: the highest mana you have reached adds one dancer to every hula group at each tier (5, 10, 15);
   * circles: community hula (three dancers) that starts at a place once you reach that tier (2 = 10 mana, 3 = 15 mana);
   * softAt: from this much mana (right now), people near you glow softly. lines: what you see when a new tier is reached. */
  manaSpread: {
    tiers: [5, 10, 15], softAt: 10,
    circles: [
      { at: 'kauhale', off: [16, -8], tier: 2, name: 'Kauhale hula' },
      { at: 'karas', off: [12, 8], tier: 2, name: 'KaRas hula' },
      { at: 'hiloBay', off: [0, -4], tier: 3, name: 'Bayfront hula' },
      { at: 'honArrive', off: [-16, 10], tier: 3, name: 'Māmane St hula' }
    ],
    lines: ['Mana 5: your mana is spreading. One more dancer has joined every hula group.',
            'Mana 10: neighbors are dancing hula at the kauhale and at KaRas, and people glow when you are near.',
            'Mana 15: hula on the Bayfront and in Honokaʻa too. The whole island is dancing.']
  },
  hulaLines: {
    join: 'The hoʻopaʻa nods you into the back row. Step with the ipu: one step on every strike.',
    done: 'Mahalo for dancing with us!',
    rest: 'The group is resting between songs. Come back in a little while.'
  },
  shaka: {
    ask: 'Give {name} a shaka',
    first: '{name} throws a shaka right back.',
    again: '{name} shakas back.'
  },

  /* KO HAWAIʻI PAE ʻĀINA HELICOPTER (Kīlauea, v1.4). Fly through the gold rings around the caldera, out of the gas plume over
   * Halemaʻumaʻu and above the safe height. difficulty: speed (m/s), ring (ring radius, m), assist (0-1, gentle steering toward
   * the next ring), plume (plume radius, m), need (rings out of 10 to pass), reward (KC, first clear). Beat Hard to unlock the
   * bonus flight over ʻIolani Palace. strikes: plume or too-low warnings before the pilot turns back. */
  heli: {
    name: 'Ko Hawaiʻi Pae ʻĀina Helicopter', sub: 'A flight over Kīlauea',
    intro: 'Fly the route through the gold rings around the caldera. Keep out of the gas plume over Halemaʻumaʻu and stay above the safe height. Three warnings and your pilot turns back.',
    rings: 10, strikes: 3,
    // the route: [x, z, height above the ground] around Kīlauea's caldera (area coordinates). 'plume' puts a ring just outside
    // the gas plume over Halemaʻumaʻu (18 m from its edge, whatever the difficulty). Rings 6 and 7 are down in the caldera.
    route: [[-40, 120, 40], [-115, 40, 50], [-150, -60, 35], [-95, -160, 70], ['plume', 50], [40, -125, 45], [70, -40, 40], [135, 15, 45], [75, 110, 45], [0, 150, 40]],
    difficulty: {
      easy:   { name: 'Easy',   speed: 20, ring: 17, assist: 0.45, plume: 26, need: 5, reward: 15 },
      normal: { name: 'Normal', speed: 24, ring: 12, assist: 0.12, plume: 34, need: 7, reward: 25 },
      hard:   { name: 'Hard',   speed: 27, ring: 10.5, assist: 0, plume: 42, need: 8, reward: 50 }
    },
    lines: {
      start: 'Buckle up! Steer through the gold rings. I will call out the plume.',
      plume: 'Out of the plume! Volcanic gas!', low: 'Too low! Pull up!', ring: 'Through the ring!', miss: 'Missed that one. Next ring!',
      win: 'Great flying!', lose: 'Your pilot turns us back. Try again!', unlocked: 'You beat it on Hard! The ʻIolani Palace flight is unlocked.'
    },
    palaceReward: 20
  },

  /* PAE ʻĀINA OBSERVATORY (Kīlauea, west rim, v1.5). An in-game lookout with exhibits about ka pae ʻāina, the Hawaiian archipelago.
   * islands: lon/lat for the map (rx, ry: drawn size in degrees). ages: oldest K-Ar ages of each island's volcanoes from SOEST.
   * Every sentence here traces to the sources listed. Rewards: firstVisit and allIslands (KC). */
  observatory: {
    name: 'Pae ʻĀina Observatory', sub: 'West rim of Kīlauea caldera',
    intro: 'Pae ʻāina means a group of islands: an archipelago. Ko Hawaiʻi Pae ʻĀina is the Hawaiian archipelago. Tap an island on the map, or choose one from the list.',
    islands: [
      { id: 'niihau', name: 'Niʻihau', lon: -160.15, lat: 21.9, rx: 0.1, ry: 0.13, ages: 'Niʻihau volcano: about 4.9 million years old.' },
      { id: 'kauai', name: 'Kauaʻi', lon: -159.53, lat: 22.06, rx: 0.26, ry: 0.23, ages: 'Kauaʻi volcano: about 5.1 million years old, the oldest of the main islands.' },
      { id: 'oahu', name: 'Oʻahu', lon: -157.98, lat: 21.47, rx: 0.3, ry: 0.25, ages: 'Two volcanoes: Waiʻanae, about 3.7 million years old, and Koʻolau, about 2.6 million years old. Neither has erupted for well over a million years.' },
      { id: 'molokai', name: 'Molokaʻi', lon: -157.0, lat: 21.13, rx: 0.34, ry: 0.09, ages: 'Two volcanoes: West Molokaʻi, about 1.9 million years old, and East Molokaʻi, about 1.8 million years old.' },
      { id: 'lanai', name: 'Lānaʻi', lon: -156.93, lat: 20.83, rx: 0.12, ry: 0.1, ages: 'Between Molokaʻi and Kahoʻolawe in the chain. Its age is not listed in our source.' },
      { id: 'kahoolawe', name: 'Kahoʻolawe', lon: -156.6, lat: 20.55, rx: 0.09, ry: 0.06, ages: 'Just southwest of Maui in the chain. Its age is not listed in our source.' },
      { id: 'maui', name: 'Maui', lon: -156.33, lat: 20.8, rx: 0.36, ry: 0.2, ages: 'Two volcanoes: West Maui, about 1.3 million years old, and Haleakalā, about 0.75 million years old.' },
      { id: 'hawaii', name: 'Hawaiʻi', lon: -155.52, lat: 19.6, rx: 0.62, ry: 0.55, here: true, ages: 'The youngest main island, still growing: Kohala is about 0.43 million years old and Maunakea about 0.38 million; Kīlauea is under 0.4 million years old and still erupting. You are here, on Kīlauea.' },
      { id: 'kamaehu', name: 'Kamaʻehuakanaloa', lon: -155.27, lat: 18.92, rx: 0.08, ry: 0.08, under: true, ages: 'An undersea volcano about 19 miles (30 km) south of the Kīlauea coastline, the youngest of the chain. A 1954 survey put its summit about 3,189 ft (975 m) below sea level. It will be millennia before it reaches the surface.' }
    ],
    sections: [
      { h: 'Pae ʻāina: an archipelago', p: 'In the Hawaiian dictionary (Pukui and Elbert), pae ʻāina is a group of islands, an archipelago. Ka pae ʻāina o Hawaiʻi is the Hawaiian Islands.' },
      { h: 'How the islands formed', p: 'The islands formed over a hot spot, a place where magma rises from deep in the Earth. The Pacific Plate carries each volcano away to the northwest, about 5 to 10 centimeters a year, and a new volcano grows over the hot spot. That is why the islands get older toward the northwest. The hot spot is now beneath Hawaiʻi Island.' },
      { h: 'A chain across the Pacific', p: 'The main islands are the young end of a chain of more than 125 volcanoes stretching over 3,720 miles across the north Pacific. Past the main islands it runs west-northwest past Midway, then bends north as the Emperor Seamounts. The bend marks a change in the plate\'s direction about 43 million years ago.' },
      { h: 'The newest volcano', p: 'Kamaʻehuakanaloa, an undersea volcano south of Hawaiʻi Island, was called Lōʻihi Seamount until July 2021, when the Hawaii Board on Geographic Names adopted its new name. Kuʻulei Kanahele of the Edith Kanakaʻole Foundation said the name invokes Pelehonuamea and her birth out of Kanaloa, the ocean.' },
      { h: 'Watching Kīlauea', p: 'The real Hawaiian Volcano Observatory began in 1912 with geologist Thomas A. Jaggar, Jr., on the northeast rim of the caldera, and worked from Uēkahuna on the west rim from 1948 to 2018. In May 2018 its building was shaken by as many as 400 earthquakes a day; it could not be reoccupied and was removed in 2024. Its scientists work from Hilo and Keaʻau. The observatory in this game is a lookout with exhibits, not that building.' }
    ],
    sources: [
      { label: 'Wehewehe Wikiwiki: pae ʻāina (Pukui-Elbert)', url: 'https://wehe.hilo.hawaii.edu/?q=pae+aina' },
      { label: 'SOEST, University of Hawaiʻi: Formation of the Hawaiian Islands', url: 'https://www.soest.hawaii.edu/earthsciences_archive/HCV/haw_formation.html' },
      { label: 'USGS Volcano Watch: Hawaiʻi sits at the end of a long, old chain of 125 volcanoes', url: 'https://www.usgs.gov/news/volcano-watch-island-hawaii-sits-end-a-long-old-chain-125-volcanoes' },
      { label: 'USGS Volcano Watch: Kamaʻehuakanaloa, the volcano formerly known as Lōʻihi Seamount', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-kamaehuakanaloa-volcano-formerly-known-loihi-seamount' },
      { label: 'USGS Volcano Watch: HVO bids farewell to its Uēkahuna location', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-hvo-bids-farewell-its-uekahuna-location' }
    ],
    firstVisit: 10, allIslands: 15
  },

  /* ZIPPIN' UP (Honokaʻa). shots: selfies per ride; speed: top speed on the line (m/s); firstRide / threeStar: Kanaka Coin rewards
   * (the first 3-star selfie also gives community trust +5). Selfie stars: 3 when the falls fills the frame beside your head. */
  zip: { shots: 3, speed: 14, firstRide: 10, threeStar: 25, threeStarLine: "Connor: That one's going on the Zippin' Up wall!" },

  /* v2.5 MĀLAMA (all game fiction; edit freely).
   * music: area track names are in area-music.js; volume is the starting music volume (Bag › Music).
   * jobs: each kupuna asks for one job a day and pays in silver coins (the Kingdom's 1883 coins were silver: see the field note).
   *   lawn: mow this share of their yard. need / pay: how much to bring and how many silver coins it pays.
   * mulchPer clippings make one bag of mulch (at the mulch bin by the digester); tankGas biogas fills one methane tank.
   * biz: the Hale business certificate from the KHPA Office (fee in KC, business names to choose from). After Chapter 3, a job done
   *   without a certificate can bring a popo stop (popoChance): a warning the first time, then a ticket in silver, and `tax` of the
   *   silver pay goes to taxes. With the certificate the popo just waves. Game rules only: see `note`.
   * merch: the Emporium merch counter (Puna). Silver coins only. Each item helps in one mini-game.
   * market: the Kaimū farmers market, open after Chapter 3 from `open` to `close` o'clock. The drum circle plays every 7th day.
   * machine: the hot water and lights machine at Ka Lae. parts cost stored biogas; `burn` biogas an hour keeps it running.
   * school / trades: the Hale Kula and its four trades; each needs the work in `need` first.
   * wall: the pā pōhaku (dry-stacked stone wall) around the kauhale: `segments`, each needing stones and kiawe posts.
   * reef: Ka Lae Reef Snorkel (reef-snorkel.js). aqua: the aquaponics station. moa: Moa Battles (moa-battle.js). */
  v25: {
    music: { volume: 0.5 },
    jobs: {
      lawn: 0.7, pay: { lawn: 2, mulch: 2, methane: 2, greens: 2 }, need: { mulch: 2, methane: 1, greens: 1 },
      kupuna: [
        { id: 'tutuMalia', site: 'vPuna', yard: "Tūtū Malia's yard" },
        { id: 'uncleSonny', site: 'vHilo', yard: "Uncle Sonny's yard" },
        { id: 'auntyLehua', site: 'vHon', yard: "Aunty Lehua's yard" }
      ],
      ask: { lawn: "Shoots, it's about time I cut my grass! Can you mow it for me? I pay in silver.", mulch: 'My garden needs mulch: {n} bags, please. I pay in silver.', methane: 'I am out of cooking gas. One methane tank, please. I pay in silver.', greens: 'A basket of your aquaponics greens, please. I pay in silver.' },
      thanks: ['Mahalo nui, keiki. Here, silver for you.', 'You did good work. Here is your silver.', 'Mahalo! Come see me tomorrow.'],
      done: 'Mahalo for today. Come back tomorrow, I will have something for you.',
      /* v3.0.2: each kupuna leads with aloha and a fruit from the yard (once a game day, into your Bag as food), then says what they
       * need. Before you have a mower, `need` is all they ask: no errands, no one else to go and see. */
      greet: {
        tutuMalia: { fruit: 'papaya', hi: 'Aloha, keiki! Come, come. Here, one papaya from my tree, still warm from the sun.', need: "Shoots, it's about time I cut my grass. Look how tall already! When you get one mower, come help Tūtū, ah?" },
        uncleSonny: { fruit: 'mango', hi: 'Aloha, nephew! Howzit? Here, take one mango. Da tree stay loaded.', need: "Shoots, it's about time I cut my grass. My back no like da push mower anymore. When you get one mower, come see Uncle." },
        auntyLehua: { fruit: 'apple-banana', hi: 'Aloha, sweetheart! Here, some apple bananas from my yard. Eat, eat.', need: "Shoots, it's about time I cut my grass. Rain, sun, rain, sun: it grows so fast up here! When you get one mower, come help Aunty, yeah?" }
      },
      hello: 'Aloha again, keiki!',
      locked: "Aloha, keiki! Shoots, it's about time I cut my grass. When you get one mower, come help me, ah?"
    },
    mulchPer: 30, mulchMax: 6, tankGas: 20, tankMax: 3,
    biz: {
      fee: 10, feeSilver: 1, names: ["Iziah's Lawn & Mulch", 'Ka Lae Biogas Delivery', 'Puna Keiki Yard Care', 'Aloha ʻĀina Services'],
      cert: 'KHPA Business Registration · Hale business',
      note: 'This certificate is part of the game. Real-life business rules are different: grown-ups can ask the KHPA office.',
      popoChance: 0.5, ticket: 1, tax: 0.25,
      popo: { ask: 'Howzit. You get one business certificate fo\' dis Hale business?', warn: 'No more, ah? Dis time only one warning. Go register at da KHPA Office on Keawe St.', ticket: 'Still no certificate, brah. Dass one ticket: {n} silver.', ok: 'Ah, you stay registered. All good. Have one good day.', wave: 'The popo drives by and waves. Your KHPA certificate is in order.' }
    },
    merch: [
      { id: 'crScoop', game: 'Dramalani Chicken Run', name: 'Golden Egg Scoop', price: 3, desc: 'Pick up eggs 25% faster in the chicken run.' },
      { id: 'klGrips', game: 'Kins Lei', name: 'Kins Lei Grip Tape', price: 3, desc: 'A steadier beam: the balance zone is 10% wider.' },
      { id: 'surfWax', game: 'Honoliʻi Surf', name: 'Honoliʻi Board Wax', price: 3, desc: '+1 surfboard in every Honoliʻi Surf set.' },
      { id: 'cpLamp', game: 'Coquí Patrol', name: 'Red-light Headlamp', price: 2, desc: '+1 life in Coquí Patrol.' },
      { id: 'reefFins', game: 'Reef Snorkel', name: 'Long Fins', price: 4, desc: 'Swim 20% faster on the reef.' },
      { id: 'reefMask', game: 'Reef Snorkel', name: 'Low-volume Mask', price: 3, desc: 'Your air lasts 25% longer.' },
      { id: 'moaBand', game: 'Moa Battles', name: 'Moa Training Band', price: 4, desc: 'At the Hilo Moa Gym your moa gets bumped 20% less (not in crew battles).' },
      { id: 'moaBandana', game: 'Moa Battles', name: 'Red, gold and green moa bandana', price: 2, desc: 'Your moa wears it in battle. Your crew sees it in crew battles too.' },
      { id: 'meleIpu', game: 'Kula Mele', name: 'Ipu charm', price: 2, desc: 'A little ipu charm for your Bag. For the love of mele.' }
    ],
    market: {
      open: 8, close: 16, drumEvery: 7,
      stalls: [
        { id: 'fruit', name: 'Kaimū Fruit Stand', sign: 'Papaya · Apple banana · Avocado', off: [-14, 6], col: 0xf2c14e },
        { id: 'flowers', name: 'Ohana Bloom', sign: 'Protea · Lei flowers', off: [-14, -6], col: 0xb5446e },
        { id: 'rr', name: 'Rasta Rooster', sign: 'Ko Hawaiʻi Pae ʻĀina tees', off: [14, -6], col: 0xb3262b, booth: true },
        { id: 'hale', name: 'Your Hale business', sign: 'Greens · Mulch', off: [14, 6], col: 0x2f6b3a, mine: true }
      ],
      sell: { greens: 6, mulch: 4 },
      band: 'The Kaimū Market Band', drums: 'Irie Tribe Sunday Funday drum circle',
      fruit: 'Fresh from the farm, keiki! The apple bananas are sweet today.', flowers: 'Protea last a long time in a vase. Take a look!'
    },
    machine: { parts: [
      { id: 'tank', name: 'Gas tank', gas: 20 }, { id: 'heater', name: 'Water heater', gas: 20 }, { id: 'pipes', name: 'Hot water pipes to every hale', gas: 10 }, { id: 'lights', name: 'Light line', gas: 10 }
    ], burn: 1, kc: 30 },
    trades: [
      { id: 'mahiai', name: 'Mahiʻai · farming', need: 'Bring 3 bags of mulch to the Hale Kula garden', scene: 'tradeMahiai', kc: 15 },
      { id: 'kamana', name: 'Kamanā · building', need: 'Finish the pā pōhaku stone wall around the kauhale', scene: 'tradeKamana', kc: 15 },
      { id: 'ikehu', name: 'Ikehu · energy', need: 'Bring 2 methane tanks to the Hale Kula', scene: 'tradeIkehu', kc: 15 },
      { id: 'aqua', name: 'Aquaponics · fish and plants', need: 'Harvest the first greens from the aquaponics', scene: 'tradeAqua', kc: 15 }
    ],
    keikiGas: 3,
    wall: { segments: 5, stones: 4, posts: 1, stoneCarry: 8, postCarry: 3, pileStones: 4, kiawePosts: 2 },
    aqua: { parts: [{ id: 'tank', name: 'Fish tank' }, { id: 'beds', name: 'Grow beds' }, { id: 'pump', name: 'Pump (runs on the machine)' }], fingerlings: 20, growHours: 6, max: 4 },
    reef: {
      title: 'Ka Lae Reef Snorkel', sub: 'Uncle Kalani · the reef below the point',
      dives: [
        { id: 'spot', name: 'Dive 1 · Reef ID', how: 'Swim close to a fish and stay with it to spot it. Spot 5 kinds of fish.', goal: { spot: 5 }, secs: 120, reward: 15 },
        { id: 'clean', name: 'Dive 2 · Clean the reef', how: 'Pick up 8 pieces of ʻōpala (rubbish): swim over them. Float above the coral.', goal: { trash: 8 }, secs: 120, reward: 20 },
        { id: 'survey', name: 'Dive 3 · Uhu survey', how: 'Spot 3 uhu (parrotfish), then spot the honu from at least 3 m away.', goal: { uhu: 3, honu: 1 }, secs: 130, reward: 25 }
      ]
    },
    moa: {
      title: 'Hilo Moa Gym', sub: 'Friendly moa battles · Banyan Drive, Hilo',
      firstKC: 10, crewKC: 5, daySilver: 1, leaderSilver: 2   // v2.8: Attack / Block / Super battles (moa-battle.js); silver for the first gym win each day
    }
  },

  /* v2.9 CHAPTER 6 · KAʻAAHI KAU LEWA: native seedlings in every region, and the four homesteads pool their funds for an electric
   * monorail up and down the island. Kaʻaahi kau lewa: "elevated train, as the Japan monorail" (Māmaka Kaiao); uila: electricity,
   * electric (Pukui-Elbert). Each region has a nursery table and `spots` bare spots. When a homestead region's spots are planted,
   * that homestead pays its `share` into the monorail fund; with all four shares in, the monorail opens and runs between the five
   * stations, free (the homesteads paid for it). Ka Lae has seedlings too but no homestead share.
   * Plants (sources in the field note `ulu`): ʻōhiʻa lehua (USGS), māmaki and ʻaʻaliʻi (UH Native Plants Hawaiʻi), koa (DLNR),
   * hāpuʻu (USGS). */
  v29: {
    chapter: 'Chapter 6 · Kaʻaahi Kau Lewa', share: 100, spots: 3, plantKC: 10, regionKC: 25, finalKC: 150, speed: 30,
    rail: { name: 'Kaʻaahi Kau Lewa', sub: 'The homesteads\' electric monorail · up and down the island' },
    regions: [
      { id: 'puna', name: 'Puna', homestead: 'puna', anchor: 'hub', plant: 'ʻōhiʻa lehua', kind: 'ohia', why: 'The first native tree to grow on young lava.' },
      { id: 'hilo', name: 'Hilo', homestead: 'hilo', anchor: 'hiloArrive', plant: 'māmaki', kind: 'mamaki', why: 'An endemic shrub: the Pulelehua, the Kamehameha butterfly, comes to it.' },
      { id: 'honokaa', name: 'Honokaʻa', homestead: 'honokaa', anchor: 'honArrive', plant: 'koa', kind: 'koa', why: 'The largest native tree. Hawaiians built ocean-going canoes from it.' },
      { id: 'volcano', name: 'Volcano', homestead: 'volcano', anchor: 'volArrive', plant: 'hāpuʻu', kind: 'hapuu', why: 'The tree fern of the rain forest at Kīlauea, under the ʻōhiʻa.' },
      { id: 'kalae', name: 'Ka Lae', homestead: null, anchor: 'kalArrive', plant: 'ʻaʻaliʻi', kind: 'aalii', why: 'It stands in the wind. "He ʻaʻaliʻi au; ʻaʻohe makani e hina ai."' },
      { id: 'kona', name: 'Kona', anchor: 'konaTown', stationOnly: true, plant: 'Kona' },   // v3.1: a station only, once the monorail is built
    ],
    lines: {
      open: [
        { who: 'Aunty Clarke', text: 'Iziah! Every community is online now: lights, hot water and biogas in every longhouse. And all four homesteads have been saving: Puna, Hilo, Honokaʻa and Volcano. The keiki asked what we should build with it.' },
        { who: 'Aunty Clarke', text: 'A train. An electric one, up on a rail, from Puna to Hilo to Honokaʻa to Volcano and down to Ka Lae. Kaʻaahi kau lewa: the train up in the air.' },
        { who: 'Aunty Clarke', text: 'The train comes last, only when every place is online and sustainable. So the land comes first. Every homestead plants native seedlings in its region, grown in its own nursery. Seedlings take time, and the nursery runs on biogas.' },
        { who: 'Aunty Clarke', text: 'And the money comes from the land too: the homesteads grow food, feed the keiki first, and sell the rest at the market. Seedlings in the ground and 100 KC in its fund, then a homestead pays its share.' },
        { who: 'Rooster', text: 'One train dat zips up an\' down da island? Shoots! Grab da seedlings from da nursery table by each longhouse.' }
      ],
      share: '{name} homestead pays its share from the market: {kc} KC into the Kaʻaahi Kau Lewa fund ({fund}/{goal}).',
      shareWait: 'The {name} seedlings are in! The homestead pays its share once its market fund reaches {kc} KC (now {have}).',
      built: [
        { who: 'Aunty Clarke', text: 'All four shares are in. Listen... you hear dat hum? Uila: electric.' },
        { who: 'Rooster', text: 'Da Kaʻaahi Kau Lewa! Up an\' down da island, free fo\' everybody. Da homesteads paid fo\' um!' }
      ],
      region: 'All {plant} seedlings planted in {name}! +{kc} KC.',
      nursery: 'Hold F to take {plant} seedlings from the nursery table',
      spot: 'Hold F to plant a {plant} seedling',
      empty: 'Bare spot for a {plant} seedling: take seedlings from the nursery table first'
    }
  },

  /* v3.0 ENERGY AND TIME. Everything here runs on game hours and biogas.
   * ʻAi (your food): `start` for a new game, minus `perHour` every game hour (`sleep` while resting), `run` a second while running and
   * `work` a second while holding an action. Under `low` you can't run and work is a little slower; at 0 you walk a little slower.
   * Nothing worse, ever. Eat from the Bag (or E): niu from the Kaimū palms (one a palm a game day, `bagNiu` in the Bag), the KaRas
   * and Golden Shot menus (`food` on each item) and laulau plates from a homestead kitchen.
   * Homesteads (each one after its Chapter 5 class): three māla beds (`crops`: game hours to grow, food a harvest; beds grow
   * `digestate` times faster while the digester has biogas), an aquaponics tank (`aqua`: fingerlings in KC; the pump burns `gas`
   * biogas an hour while the fish grow; no biogas, everything waits) and, in Chapter 6, the native nursery (`nursery`: a seedling
   * every `hours[level]` game hours while there is biogas, up to `max`; Ka Lae every `kalaeHours`). At sunrise the keiki eat `need` +
   * seats × `perSeat` from the pantry; `reserve` days stay in the pantry and the rest sells at the market: `sellFund` KC a food to the
   * homestead fund, `sellYou` to you. Short pantry (once the beds are open): the keiki are pōloli and make half the biogas that day.
   * Classes at the Hale Kula (`classHours` game hour, `classGas[level]` biogas, `classSeats[level]` seats) raise a homestead's skills. */
  v30: {
    ai: { start: 70, max: 100, perHour: 2, sleep: 1, run: 0.04, work: 0.25, low: 25, full: 75, hint: 60, bagNiu: 5 },
    foods: [
      { id: 'niu', name: 'Niu (coconut)', price: 0, desc: 'Picked from a Kaimū palm: the cool water and the soft meat.', food: 25, effect: { type: 'food', amount: 25 } },
      { id: 'papaya', name: 'Papaya', price: 0, desc: "From Tūtū Malia's tree in Puna.", food: 20, effect: { type: 'food', amount: 20 } },
      { id: 'mango', name: 'Mango', price: 0, desc: "From Uncle Sonny's tree in Hilo.", food: 20, effect: { type: 'food', amount: 20 } },
      { id: 'kona-fish', name: 'Fresh Fish', price: 0, desc: 'Caught off the Kailua Pier and cooked on the grill.', food: 30, effect: { type: 'food', amount: 30 } },
      { id: 'apple-banana', name: 'Apple Bananas', price: 0, desc: "From Aunty Lehua's yard in Honokaʻa.", food: 20, effect: { type: 'food', amount: 20 } },
      { id: 'uala', name: 'ʻUala (sweet potato)', price: 0, desc: 'Grown in your crack garden on the new lava by Kaimū, and roasted.', food: 22, effect: { type: 'food', amount: 22 } }
    ],
    crops: [
      { id: 'kalo', name: 'Kalo', hours: 18, yield: 4, why: 'Taro, the staple. Its leaves, lūʻau, wrap the laulau.' },
      { id: 'uala', name: 'ʻUala', hours: 10, yield: 3, why: 'Sweet potato: it grows in poor, dry soil.' },
      { id: 'maia', name: 'Maiʻa', hours: 24, yield: 5, why: 'Banana: it came on the voyaging canoes.' }
    ],
    digestate: 1.25, need: 2, perSeat: 0.25, reserve: 2, sellFund: 3, sellYou: 1, startFood: { kalo: 2, uala: 2, maia: 2 }, startFund: 40,
    aqua: { kc: 15, gas: 0.5, hours: 24, fish: 4, greensHours: 8, greensMax: 3, fast: 1.5 },
    nursery: { start: 2, max: 6, hours: [12, 8, 6, 4], gas: 0.25, sellKC: 5, kalaeHours: 8 },
    meal: { food: 2, ai: 50 }, kitchen: { kalo: 1, fish: 1, plates: 2 },
    classHours: 1, classGas: [2, 3, 4], classSeats: [0, 8, 12],
    skills: [
      { id: 'mahiai', name: 'Mahiʻai', sub: 'farming the māla', note: 'ai', levels: ['Plant the māla beds', 'The keiki harvest and replant', 'Bigger harvests (+1 a bed)'],
        lines: ['Three beds: kalo, ʻuala and maiʻa. Kalo is the staple, and its leaves, lūʻau, wrap the laulau.', 'ʻUala grows in poor, dry soil, so it does well on young land. Maiʻa came here on the voyaging canoes.', 'The digestate from the digester feeds the soil: while the digester has biogas, the beds grow faster.'] },
      { id: 'aqua', name: 'Aquaponics', sub: 'fish and plants in one loop', note: 'aqua', levels: ['Stock the tank', 'The keiki harvest and restock (from the fund)', 'Faster growth'],
        lines: ['Fish in the tank, greens in the bed on top. The fish waste feeds the plants, and the plants clean the water that goes back to the fish.', 'The pump runs on biogas. No biogas, no pump: the fish wait and nothing grows.', 'The fingerlings come from a hatchery. The reef fish stay wild.'] },
      { id: 'nursery', name: 'Native nursery', sub: 'growing seedlings', note: 'ulu', levels: ['A seedling every 8 game hours', 'Every 6 game hours', 'Every 4 hours, and the keiki sell the extras'],
        lines: ['Seedlings take time and care. Warm water from the machine keeps the nursery misted.', 'No biogas, no mist: the seedlings wait. The better the keiki know it, the faster the seedlings come.', 'When the keiki know it well, they sell the extra seedlings to neighbours who want to plant too.'] }
    ],
    lines: {
      hint: { i: 'Ho, my ʻōpū stay talking! Pōloli. Get niu on da Kaimū palms, or one fresh loaf at KaRas. Eat from da Bag.', p: 'We are hungry (pōloli)! Pick a niu from the Kaimū palms or get something fresh at KaRas, then eat from the Bag.' },
      low: { i: 'We pōloli, braddah. No running till we eat. Niu, KaRas, or one laulau plate.', p: 'We are very hungry: no running until we eat. A niu, KaRas, or a laulau plate.' },
      open: 'The {name} homestead can feed itself now: māla beds and aquaponics by the longhouse. Classes at the Hale Kula teach the keiki.',
      market: 'Sunrise market: {list} · +{you} KC for you',
      short: 'Pantry short in {names}: the keiki are pōloli today and make half the biogas. Plant and harvest the māla beds!',
      pump: '{name}: the aquaponics pump stopped (no biogas). Feed the digester.'
    },
    /* v3.0.2 ĀNUENUE (rainbows). A rainbow sits about 42° around the point straight opposite the sun, so it only shows when the sun
     * is low (`maxSun` degrees or less: mornings and late afternoons) with the sun behind you. Each game hour in that light an area
     * rolls `chance[area]` for one; a shower that just ended leaves one `afterRain` of the time. It lasts `hours` game hours, and
     * `double` of them are double rainbows (the second bow fainter, colours reversed). It moves with you, like a real one. */
    rainbow: {
      maxSun: 40, chance: { hilo: 0.45, honokaa: 0.4, puna: 0.3, oahu: 0.3, volcano: 0.2, kalae: 0.15, kona: 0.12, office: 0 }, afterRain: 0.85, hours: [0.8, 1.7], double: 0.3, opacity: 0.55,
      first: { i: 'Ānuenue! Look, one rainbow. Sun behind us, rain in front.', p: 'Ānuenue! A rainbow. The sun is behind us and the rain is in front.' },
      dbl: { i: 'Two rainbows! Da top one get da colors backwards.', p: 'A double rainbow! The top one has its colours the other way round.' }
    }
  },

  /* v3.0.3 BRUDDAH DUKE: a big Hawaiian pig trapper with a pen at Ka Lae. Like Master Mason he works for someone the whole community
   * stands behind (full community trust). A pig shooed more than `after` times gets picked up on its next shoo; or, if you choose it
   * when you meet him (`mode`), he traps every pig the first time you see it. Trapping pays the same as shooing. A trapped pig's spot
   * fills with a new pig after `regrowDays` game days. At sunrise the pigs in the pen go to the community: `food` kālua pig for a
   * homestead pantry, `fundKC` from the market for that homestead's fund and `gas` manure biogas for its digester (`kalaeGas` for
   * the Ka Lae digester). The homesteads that need it most (share unpaid, smallest fund) come first. Game fiction. */
  duke: {
    after: 3, regrowDays: 3, food: 6, fundKC: 15, gas: 8, kalaeGas: 4, give: 10,
    meet: [
      { cam: { at: 'npc', from: [2, 3, 9], to: [1.4, 2.6, 6.6], look: [0, 2.2, 0], dur: 2.6 }, title: 'Meet Bruddah Duke', sub: 'He traps the pigs that dig up the island', wait: 2.2 },
      { who: 'Bruddah Duke', text: "Aloha, braddah! Name's Duke. Dem pigs stay digging up da kī an' da seedlings all over da island." },
      { who: 'Bruddah Duke', text: "You shoo one pig, he come right back. Shoo da same one more than three times, I come pick him up an' bring him here to my pen." },
      { who: 'Bruddah Duke', text: "Nothing goes to waste. Kālua pig for da homesteads, an' da manure goes in da digesters for biogas." },
      { who: 'Bruddah Duke', text: "Or if you like, I trap 'em da first time you see 'em. Your call, braddah." }
    ],
    lines: {
      trust: "Same as Master Mason: I only work for someone da whole community stands behind. Community trust {t} of {need}, den I come.",
      wait: "Shoots. Shoo 'em. Da ones dat keep coming back, I pick up.",
      now: "Shoots. First time you see one, call me. I trap 'em.",
      hello: "Aloha, braddah! Pen get {n} right now.",
      pickup: 'Bruddah Duke came and picked up the pig (shooed {n} times) · off to his pen at Ka Lae',
      trap: 'Bruddah Duke trapped the pig · off to his pen at Ka Lae',
      hint: 'This pig keeps coming back. Bruddah Duke at Ka Lae picks up pigs like this one.',
      sunrise: 'Bruddah Duke at Ka Lae: {n} pig{s} for the community · {list} · manure for the digesters'
    },
    rooster: { i: "Bruddah Duke get 'em! Da kī can breathe now.", p: 'Bruddah Duke has it. The kī can breathe now.' }
  },

  /* v3.1 THE KHPA ARCHIVE: art and maps (images in art.js). Shown in the Reading Room gallery, on the archive board beside the Reading
   * Room, and on boards at the learning centers (`where`). Titles of historical items are kept as printed. `kc` the first look. */
  archiveArt: [
    { id: 'surveyMap', title: 'Map of the Island of Hawaii, Hawaiian Islands', where: ['reading', 'kula'], kc: 2,
      meta: 'Hawaiian Government Survey · W. D. Alexander, Surveyor-General · Preliminary edition: Hilo and Puna surveys not completed',
      text: "A survey map of the whole island, made by the Kingdom's Government Survey. Find the five mountains, the long lava flows and the districts: Kohala, Hāmākua, Hilo, Puna, Kaʻū and Kona.",
      sources: [{ label: 'Library of Congress: Hawaiian Government Survey map of Hawaii, Hawaiian Islands (related record)', url: 'https://www.loc.gov/resource/g4382h.ha000009/' }] },
    { id: 'waa', title: 'Waʻa kaulua: a voyaging canoe', where: ['reading', 'kula', 'kona'], kc: 2,
      meta: 'Photo from a printed page · KHPA archive',
      text: 'Two hulls joined by a deck, and crab-claw sails. Canoes like this carried people, plants and animals across the Pacific to Hawaiʻi. In 1976 a voyaging canoe sailed from Hawaiʻi to Tahiti without instruments; the navigator read the stars, the sun and moon, the ocean swells and the birds.',
      sources: [{ label: 'Polynesian Voyaging Society: the 1976 voyage', url: 'https://archive.hokulea.com/1976.html' }, { label: 'PBS Wayfinders: traditional navigation', url: 'https://www.pbs.org/wayfinders/polynesian8.html' }] },
    { id: 'buggy', title: 'A horse-drawn buggy', where: ['reading'], kc: 2,
      meta: 'An old engraving · KHPA archive',
      text: 'Before motor cars, people got around town in buggies and carriages like this one, pulled by a horse. Look for the folding top, the spoked wheels and the seat up front.',
      sources: [] },
    /* v6.2 Kingdom photos. Only the Kaimiloa inspection is confirmed from a source; the other two say plainly what is not yet known. */
    { id: 'kaimiloaDeck', title: 'Royal inspection of the Kaimiloa, 1887', where: ['reading'], kc: 2,
      meta: 'Photograph · courtesy of the Hawaiʻi State Archives (PP 102-4) · cleaned copy',
      text: "King Kalākaua and the ship's officers stand on the upper deck. On the main deck below are the crew: seamen, Hawaiian Marines and juvenile inmates. The Kaimiloa was the Hawaiian Kingdom's naval ship. It was commissioned on March 28, 1887, and sailed for Samoa on May 18, 1887.",
      sources: [{ label: 'Kaiwakīloumoku, Kamehameha Schools: the Kaimiloa and the crewmen of the Hawaiian Navy', url: 'https://kaiwakiloumoku.ksbe.edu/article/historical-snapshots-kaimiloa-and-the-crewmen-of-the-hawaiian-navy' },
                { label: 'Wikipedia: Kaimiloa', url: 'https://en.wikipedia.org/wiki/Kaimiloa' }] },
    { id: 'kingdomOfficers', title: "Officers in uniform on a ship's deck", where: ['reading'], kc: 2,
      meta: 'Photograph · source not yet confirmed · cleaned copy',
      text: "Officers in dress uniform, with swords, sashes and medals, stand together on a ship's deck. The copy this picture was made from carries King Kalākaua's name. The ship, the date and the people shown are not yet confirmed.",
      sources: [] },
    { id: 'kingdomSalute', title: 'A ship dressed in flags fires a salute', where: ['reading'], kc: 2,
      meta: 'Photograph · source not yet confirmed · cleaned copy',
      text: 'A three-masted ship, dressed in flags, fires a salute while two steamers lie at anchor behind it. The ship, the place and the date are not yet confirmed.',
      sources: [] }
  ],

  /* v3.1 KONA. The Kaʻaahi Kau Lewa runs on to Kona once it is built: Kailua Bay, the pier and Aliʻi Drive on the sunny west side
   * (stylised, not to scale). Four short games, each with something to learn. `first` KC for the first clear, `again` after;
   * `fee` KC to rent the gear. Fishing: `casts` a trip, `keep` fish a game day go to your Bag as food. Game fiction except where a
   * field note gives sources. */
  kona: {
    name: 'Kona', sub: 'Kailua-Kona · the sunny west side',
    open: 'The Kaʻaahi Kau Lewa runs to Kona now: kayaking in Kailua Bay, sailing a waʻa kaulua, go-karts and fishing off the pier.',
    papakolea: { kc: 5, i: 'Green sand! Dat da olivine from da old cone. Look all you like, but leave um fo\' da next keiki.', p: 'Green sand! That is olivine from the old volcanic cone. Look all you like, but leave it for the next visitor.' },   // v3.1 Ka Lae
    ai: 4,   // ʻAi each Kona game costs
    arrive: { i: 'Kona side! Sun stay out, braddah. Kayak, sail, karts or fishing: what you like do first?', p: 'Kona! The sunny side. Kayaking, sailing, go-karts or fishing: where first?' },
    kayak: { name: 'Kayaking · Kailua Bay', fee: 5, secs: 120, first: 20, again: 4, respect: 5, honuM: 3, naiaM: 46,
      how: 'Hold Paddle to move and Left or Right to turn. Paddle past the buoys in order. Honu and naiʻa (spinner dolphins) live in the bay: give honu 10 feet (3 m) and the dolphins 50 yards (46 m).',
      honu: 'Too close! Give honu at least 10 feet (3 m).', naia: 'Spinner dolphins rest in the bay: stay 50 yards (46 m) away.' },
    sail: { name: 'Sailing · waʻa kaulua', fee: 0, secs: 150, first: 25, again: 5,
      how: 'Steer with Left and Right; the wind does the rest. A sail can\'t push you straight into the wind: to reach the upwind mark, zigzag (tack). Then reach across and run home downwind.',
      irons: 'Too close to the wind: the sails go slack. Turn off the wind!' },
    kart: { name: 'Kona Kart Track', fee: 8, laps: 3, medals: { gold: 60, silver: 72, bronze: 90 }, first: 20, again: 3, kc: { gold: 15, silver: 8, bronze: 4 },
      how: 'Hold Gas to go and Brake to slow down; Left and Right steer. Stay on the track (the grass is slow) and hit the gold boost strips. Three laps.' },
    fish: { name: 'Fishing · Kailua Pier', casts: 6, keep: 3, first: 10,
      how: 'Hold Cast and let go to throw your line. When the bobber dips, tap Reel fast, then hold Reel to bring the fish in. Let go when the line turns red, or it snaps.',
      species: [
        { id: 'weke', name: 'Weke (goatfish)', min: 18, max: 34, keep: 22, w: 3 },
        { id: 'papio', name: 'Pāpio (young ulua)', min: 16, max: 40, keep: 26, w: 3 },
        { id: 'uu', name: 'ʻŪʻū (menpachi)', min: 14, max: 28, keep: 18, w: 2 },
        { id: 'oio', name: 'ʻŌʻio (bonefish)', min: 20, max: 52, keep: 30, w: 2 },
        { id: 'slipper', name: 'An old slipper', trash: true, w: 1 }
      ] }
  },

  /* v3.2 MOA FIGHT (moa-fight.js): the real-time fighter at the Hilo Moa Gym. Classic Moa Smash (above, `v25.moa`) stays.
   * Coach Kimo's Big Moku starts at `startLvl` and goes up a level each time you beat it at the current level (to 9).
   * `firstKC[L]`: KC for the first win at level L. A win at `featherLvl` or higher earns the Hilo Feather (if Classic hasn't).
   * `ai`: ʻAi each fight costs. `fighters`: override any number in moa-fight.js FIGHTERS (scale, weight, power, speed, jump, air,
   * colours). `match`: feathers, secs. Game fiction: nobody gets hurt. */
  /* v3.4 KHPA OFFICE INSIDE: walk in through the door on Keawe St. The lobby has the counter (Registration & Licensing), the photo
   * booth (your ID photo: the game draws it; no camera is used) and the Community Opportunities board; behind it are the offices of
   * the Minister of Foreign Affairs and the Attorney General. All game fiction: the people are roles, not real officials.
   * License upkeep (game certificates): the operator's certificate, the two registrations and the Merchandise License last `term` game
   * days, then lapse until renewed at the counter (`renew`, KC). Renewing early adds the days on. A lapsed operator's certificate or
   * mower registration stops the mower's motor, a lapsed vessel registration stops the reef bonus, and a lapsed Merchandise License
   * counts as none (taxes, and the popo may ticket). The ID, the moa registry and the Wallet don't lapse. `warn`: reminder days.
   * stamps: the Aloha Stamp Book (a game keepsake) pays `stampKC` for each place you have been. community: posts from KHPA for the
   * Community Opportunities board, also read from community-opportunities.json next to the game when it is on a web server
   * (items: { title, when, where, desc, url }; links must start with https:// and ask the player to check with a grown-up first). */
  v34: {
    term: 30, warn: 5, renew: { op: 8, veh: 5, ves: 5, biz: 10 }, stampKC: 3,
    stamps: [{ id: 'puna', name: 'Puna' }, { id: 'hilo', name: 'Hilo' }, { id: 'honokaa', name: 'Honokaʻa' }, { id: 'volcano', name: 'Kīlauea' }, { id: 'kalae', name: 'Ka Lae' }, { id: 'papakolea', name: 'Papakōlea' }, { id: 'kona', name: 'Kona' }],
    minister: {
      hello: ['Aloha! Welcome back to my country.', 'E komo mai! The door is always open.', 'Aloha! How is the ʻāina treating you?'],
      visitors: 'When visitors come, even the popo on the road, welcome them to our country with a shaka and a smile. Aloha goes a long way.'
    },
    ag: {
      hello: ['Aloha. Sit down: let us look at your paperwork.', 'Aloha. Advice is free here. Kuleana is what you do with it.', 'Aloha. The archive keeps the words. I help you keep your licenses.'],
      popo: ['In the game: stay calm and be kind.', 'Show your KHPA Wallet so they can see your certificates.', 'Welcome them to our country with aloha.', 'Keep your Merchandise License current and there is nothing to ticket.'],
      real: 'In real life: always be respectful, follow the law where you live, and ask a grown-up you trust for help.',
      tips: ['Renew early: renewing before a license lapses adds the days on, so you lose none.', 'Keep every certificate in your KHPA Wallet so you can find them fast.',
             'A registered canoe pays more on every reef trip with Uncle Kalani.', 'The mower needs both: your operator\'s certificate and its registration.',
             'Paperwork is kuleana: take care of it, and it takes care of you.', 'Read the documents in the Reading Room. Paper keeps the words; people keep the meaning.']
    },
    seeAg: 'Psst, Iziah! After dis, go see da AG at da KHPA Office. He tell you how fo\' keep your licenses in order.',
    photo: { bgs: [{ id: 'blue', name: 'KHPA blue', c: ['#1f3557', '#2c4a74'] }, { id: 'bay', name: 'Hilo Bay', c: ['#8fc8e8', '#2f7fae'] }, { id: 'mauna', name: 'Mauna Kea', c: ['#cfe6f2', '#6f7f8a'] }],
             poses: [{ id: 'smile', name: 'Smile' }, { id: 'serious', name: 'Serious' }, { id: 'shaka', name: 'Shaka' }] },
    community: []
  },

  // v3.6 missions, data-driven. The Mission Manager reads each entry and does the switching: an orange ring at `trigger` starts it;
  // `settingOverride` eases the open world's mood (timeOfDay DAWN|MORNING|NOON|AFTERNOON|SUNSET|DUSK|NIGHT|MIDNIGHT or an hour,
  // weather CLEAR|DRIZZLE|RAIN|STORM, fogColor "#rrggbb", fogDensity like FogExp2, sunColor, sunIntensity, transitionMs);
  // `cutscene` is a camera rail (cameraPos → a little toward cameraTarget) with a letterbox, the title and one line of dialogue;
  // `spawnPoint` moves you there first (with a fade if it's far); `activeAssets` are shown for the mission (built while the
  // intro plays, cleaned up after); `goal` is watch (stay near a point for N seconds) or reach (get to a point).
  // Positions are [x, y, z] metres from the `relativeTo` place (x east, z south, y above the ground there), or world
  // coordinates if there's no `relativeTo`. More missions can go in game/missions.json on the web server (same format).
  v36: {
    missions: [
      {
        missionId: 'mission_01_harbor_watch',
        title: 'Dawn at the Black Sand Cove',
        area: 'puna', relativeTo: 'kaimu',
        trigger: { type: 'ring', at: [14, 0, -14] },
        settingOverride: { mode: 'OPEN_WORLD', timeOfDay: 'DAWN', fogColor: '#e89b6c', fogDensity: 0.008, weather: 'CLEAR', transitionMs: 2500 },
        cutscene: { durationMs: 4500, cameraPos: [12, 4.5, -18], cameraTarget: [80, 2, -6], speaker: 'kupuna',
                    dialogue: 'Keep your eyes on the horizon. The canoes arrive at first light.' },
        spawnPoint: [16, 0, -10],
        activeAssets: ['canoe_fleet_group', 'npc_elder_01'],
        assetParams: { canoe_fleet_group: { count: 3, from: [175, -10], to: [34, -4] } },
        goal: { type: 'watch', at: [18, 0, -6], radius: 40, seconds: 35, text: 'Keep your eyes on the horizon', away: 'Head back to the shore to keep watch' },
        outro: { title: 'Mission complete', line: 'The canoes are in.' },
        reward: { kc: 3 }
      },
      /* v4.0: more missions at Kaimū (same format; goal types collect and route, and watch from a distance) */
      {
        missionId: 'mission_02_ghost_nets',
        title: 'Ghost Nets at Kaimū',
        area: 'puna', relativeTo: 'kaimu',
        trigger: { type: 'ring', at: [6, 0, -24] },
        settingOverride: { mode: 'OPEN_WORLD', timeOfDay: 'MORNING', weather: 'CLEAR', transitionMs: 2000 },
        cutscene: { durationMs: 5000, cameraPos: [2, 5, -18], cameraTarget: [28, 1, -42], speaker: 'kupuna',
                    dialogue: 'The current brought nets in again last night. Bag them before the tide takes them back out to the reef.' },
        spawnPoint: [8, 0, -28],
        activeAssets: ['ghost_nets', 'npc_elder_01'],
        assetParams: { ghost_nets: { count: 5, near: [24, -40], spread: 30, seed: 1 } },
        goal: { type: 'collect', count: 5, text: 'Bag the ghost nets on the beach', toCenter: true },
        outro: { title: 'Mission complete', line: 'The Kingdom truck takes the nets to the Zero-Waste Center in Hilo. There, nets make power.' },
        note: 'zwNets', reward: { kc: 6 }
      },
      {
        missionId: 'mission_03_beach_sweep',
        title: 'Kaimū Beach Sweep',
        area: 'puna', relativeTo: 'kaimu',
        trigger: { type: 'ring', at: [4, 0, 20] },
        settingOverride: { mode: 'OPEN_WORLD', timeOfDay: 'AFTERNOON', weather: 'CLEAR', transitionMs: 2000 },
        cutscene: { durationMs: 5000, cameraPos: [0, 4.5, 14], cameraTarget: [20, 1, 30], speaker: 'kupuna',
                    dialogue: 'The weekend left its rubbish on the sand. Pick up every piece before the tide comes in. Nothing goes to the landfill.' },
        spawnPoint: [6, 0, 24],
        activeAssets: ['beach_rubbish', 'npc_elder_01'],
        assetParams: { beach_rubbish: { count: 8, near: [14, 22], spread: 34, seed: 2 } },
        goal: { type: 'collect', count: 8, seconds: 150, text: 'Pick up the rubbish before the tide', fail: 'The tide came in first. Try again from the orange ring.', toCenter: true },
        outro: { title: 'Mission complete', line: 'Eight pieces off the sand. The truck takes them to the Zero-Waste Center to be sorted.' },
        note: 'zwIntro', reward: { kc: 5 }
      },
      {
        missionId: 'mission_04_honu_rest',
        title: 'Honu on the Black Sand',
        area: 'puna', relativeTo: 'kaimu',
        trigger: { type: 'ring', at: [2, 0, 52] },
        settingOverride: { mode: 'OPEN_WORLD', timeOfDay: 'SUNSET', weather: 'CLEAR', transitionMs: 2500 },
        cutscene: { durationMs: 5000, cameraPos: [0, 3.5, 44], cameraTarget: [16, 0.5, 52], speaker: 'kupuna',
                    dialogue: 'A honu came up on the sand to rest. We watch from three meters or more, quiet, and we never touch.' },
        spawnPoint: [2, 0, 50],
        activeAssets: ['honu_basking', 'npc_elder_01'],
        assetParams: { honu_basking: { near: [14, 52], spread: 18, face: 1.6 } },
        goal: { type: 'watch', atAsset: 'honu_basking', radius: 12, minDist: 3, seconds: 25, text: 'Watch the honu rest, from 3 m (10 ft) or more',
                away: 'Come back where you can see the honu', close: 'Too close! Give the honu at least 3 m (10 ft)' },
        outro: { title: 'Mission complete', line: 'The honu rested and nobody bothered it. That is how we share the beach.' },
        note: 'reef', reward: { kc: 4 }
      },
      {
        missionId: 'mission_05_new_land',
        title: 'Walk the New Land',
        area: 'puna', relativeTo: 'kaimu',
        trigger: { type: 'ring', at: [-44, 0, 24] },
        settingOverride: { mode: 'OPEN_WORLD', timeOfDay: 'AFTERNOON', weather: 'CLEAR', transitionMs: 2000 },
        cutscene: { durationMs: 5000, cameraPos: [-50, 5, 30], cameraTarget: [0, 1, -10], speaker: 'kupuna',
                    dialogue: 'Walk with me across the 1990 lava, out to the new beach. Under your feet is a whole bay.' },
        spawnPoint: [-42, 0, 20],
        activeAssets: ['npc_elder_01'],
        goal: { type: 'route', radius: 4, speaker: 'kupuna', text: 'Walk the new land to the gold rings',
                points: [
                  { at: [-36, 0, 8], line: 'In 1990, lava from Kīlauea covered Kalapana and filled in Kaimū Bay, between April and June.' },
                  { at: [-14, 0, -6], line: 'The flows covered the palm-lined bay with a plain of lava that reaches about 300 meters past the old shoreline.' },
                  { at: [4, 0, -22], line: 'Before the lava, Kaimū was famous for its black sand beach and its shady coconut palms.' },
                  { at: [22, 0, -44], line: 'Now the waves grind the new lava into new black sand, and people plant sprouted coconuts to bring the palms back. Leave the sand and the lava rocks where they are.' }
                ] },
        outro: { title: 'Mission complete', line: 'New land, new sand, new niu. Mahalo for walking it with me.' },
        note: 'kaimuNewLand', reward: { kc: 5 }
      }
    ]
  },

  /* v5.1 ON THE ROAD: riding with Faith, the road test, and the Kōkua Lift. All game fiction; the real road rules are in the
   * field notes 'hitchhike' and 'roadTest' (sourced). Every gain goes to the community trust the game already has (save.trust).
   * The people on the road are fictional. People met on the ride with Faith wait for the Kōkua Lift in Chapter 3. */
  v51: {
    /* Faith's ride (Chapter 1, Highway 130 gate → the Hilo Bayfront). at: metres along the Hilo road from the top of the highway.
     * speed in m/s (11 is about 25 mph). talk: Faith's talk-story, with two answers each (trust: community trust for that answer).
     * wave: people on the shoulder; give a shaka as you pass (+shaka trust, once each). stop: the one stop to help someone. */
    ride: {
      speed: 11, slowNear: 6, shaka: 1, help: 2, choiceSecs: 14,
      punaTalk: { who: 'Faith', text: "Hop in, Iziah. No wheels yet, so we go the way we always have: neighbors giving neighbors a ride. Buckle up.", choices: [
        { t: 'Mahalo for picking me up, Faith.', reply: 'Somebody did it for me when I was your age. Now it is my turn.', trust: 1 },
        { t: 'Why do people here give rides?', reply: 'Long roads, and not everybody has wheels. If somebody is waiting, you help. That is aloha on the road.', trust: 1 } ] },
      talk: [
        { at: 40, who: 'Faith', text: 'See how Uncle Keoni waits back on the shoulder, off the road? That is how you ask for a ride.', choices: [
          { t: 'So nobody stands in the road to wave?', reply: 'Never. Wait at a pull-off or on the shoulder where a driver can stop safely. Hawaiʻi law says so too.', trust: 1 },
          { t: 'Can I ride in the back next time?', reply: 'Only sitting down, with the side racks on and the tailgate shut, and only when the cab is full. Keiki twelve and under always ride up front.', trust: 1 } ] },
        { at: 268, who: 'Faith', text: 'And for the keiki in your crew: never hitch alone. Ask your grown-ups first, and ride with people your ʻohana knows.' },
        { at: 315, who: 'Faith', text: 'One day you will have your own wheels. What will you do with them?', choices: [
          { t: 'Stop for the next person who is waiting.', reply: 'That is how it keeps going. Hilo will remember you said that.', trust: 2, pledge: true },
          { t: 'Drive to the beach every day!', reply: 'Ha! Take your friends. And stop for somebody on the way.', trust: 0 } ] }
      ],
      wave: [
        { id: 'keoni', name: 'Uncle Keoni', at: 70, side: -1, what: 'a cooler from the fish market', shirt: '#3f6f8f', pants: '#2b2b30', hair: '#2a2220', head: 'cap',
          hi: 'Shoots, Faith! Aloha, young man!' },
        { id: 'pua', name: 'Aunty Pua and Makana', at: 232, side: 1, what: 'at the pull-off with her keiki', shirt: '#c25a7a', pants: '#3a3340', hair: '#1d1410', longHair: true,
          keiki: true, hi: 'Aloha! Makana, wave to Faith!' },
        { id: 'kawika', name: 'Bruddah Kawika', at: 296, side: -1, what: 'a surfboard under his arm', shirt: '#e0b040', pants: '#2f4a6b', hair: '#1d1410',
          hi: 'Chee! Waves stay good, brah!' },
        { id: 'leilani', name: 'Leilani', at: 350, side: 1, what: 'a school backpack', shirt: '#4f8f5a', pants: '#2b2b30', hair: '#2a1a12', longHair: true,
          hi: 'Hi Faith! Hi!' }
      ],
      stop: { id: 'healani', name: 'Aunty Healani', at: 168, side: 1, boxes: 3, shirt: '#d9822b', pants: '#3a3340', hair: '#cfcac0', longHair: true, waitSecs: 16,
        ask: 'Aunty Healani is waving from the pull-off, three boxes of papaya at her feet. Faith pulls over.',
        faith: 'Somebody stopped for me once. Now I stop. Help Aunty load her papaya, Iziah.',
        help: 'Tap Help for each box', thanks: 'Mahalo, keiki! These go to the Bayfront market. I ride up front with you two.',
        alone: 'Faith loads the boxes herself. Next time, give Aunty a hand.' },
      arrive: 'The Bayfront. Aunty Healani carries her papaya to the market with a wave.',
      met: 'People you met on the road: {names}. You may see them again.'
    },

    /* The road test (any time after the KHPA ID, the same day too): Keawe St → a left onto the highway → a right onto Kamehameha
     * Ave → the crosswalk → parallel parking. limit: the business district limit, 25 mph (in m/s). faults: most faults you can have
     * and still pass. A critical fault (not yielding in the crosswalk) ends the test. Retakes are free; the certificate fee (the
     * KHPA Office price) is paid when you pass. */
    test: {
      limit: 11.2, faults: 3, inspector: 'Road Inspector',
      items: [
        { id: 'check', name: 'Pre-drive check: signals and brakes' },
        { id: 'speed', name: 'Business district speed (25 mph)' },
        { id: 'stop', name: 'Full stop at each stop sign' },
        { id: 'signal', name: 'Signal each turn' },
        { id: 'yield', name: 'Yield to people in the crosswalk' },
        { id: 'reverse', name: 'Back into the space' },
        { id: 'park', name: 'Parallel park in the space' },
        { id: 'smooth', name: 'Smooth control: no bumps, stay on the road' }
      ],
      lines: {
        hello: "Aloha. I'm the Road Inspector. This is the test for your Motor Vehicle Operator's Certificate. First, show me your signals and brakes.",
        check: 'Show me: left signal, right signal, then the brake.',
        go: 'Good. Pull out and head east on Keawe Street. Stop at the stop sign, signal left, and turn onto the highway toward the bay.',
        turn2: 'Full stop at Kamehameha Avenue. Signal right and turn toward the Bayfront.',
        walk: 'Watch the crosswalk ahead.',
        park: 'Pull up past the cones, then back into the space between them and put it in park.',
        noStop: 'That was a rolling stop. Stop completely behind the line.',
        noSignal: 'Signal before you turn.',
        fast: 'Watch your speed: 25 in the business district.',
        bump: 'Easy. Watch your corners.',
        offRoad: 'Keep it on the road.',
        offRoute: "That's not our route. Let's go back and try that part again.",
        noYield: 'Stop! Always yield to people in the crosswalk. We end the test here. You can try again any time.',
        noReverse: 'Next time, back into the space.',
        parkOff: 'Not quite in the space. Try again.',
        pass: "You passed. Bring this to the counter: your Motor Vehicle Operator's Certificate is ready.",
        fail: 'Not this time. Practice those and come back: you can retake it any time.'
      }
    },

    /* The Kōkua Lift (Chapter 3, Hilo): drive the kauhale truck, pick up people who want to help the kauhale and bring them to the
     * build, the farm or the stand. secs: the run's clock; pick/drop add time. cab: seats beside you (keiki ride only here);
     * bed: seats in the bed (seated, side racks on, tailgate shut, only once the cab is full). quick: a drop within this many
     * seconds of the pickup is a quick drop (+bonus). Rewards per group delivered: trust (capped each run), KC, and the help it
     * brings: build: lumber, farm: seconds of village boost, stand: KC to the village fund. */
    lift: {
      secs: 150, pickSecs: 6, dropSecs: 9, quick: 35, cab: 2, bed: 4, waiting: 4, top: 17, offRoad: 0.65,
      trustPer: 1, trustMax: 8, kcPer: 2, quickKC: 2, fullKC: 4, smoothKC: 2,
      help: { build: { lumber: 1, max: 6 }, farm: { boost: 40, max: 300 }, stand: { fund: 4, max: 30 } },
      drops: { build: 'Kauhale build', farm: 'Kauhale farm', stand: 'Farm stand' },
      spots: [
        { id: 'hwyTop', name: 'Highway pull-off, upper', at: [-17.5, 250] },
        { id: 'hwyMid', name: 'Highway shoulder', at: [-32.5, 120] },
        { id: 'hwyLow', name: 'Highway pull-off, lower', at: [-17.5, 28] },
        { id: 'keawe', name: 'Keawe St, by the KHPA Office', at: [-84, -68] },
        { id: 'bay', name: 'The Bayfront', at: [22, -94] },
        { id: 'bayEast', name: 'Kamehameha Ave, east', at: [55, -96] },
        { id: 'bayWest', name: 'Kamehameha Ave, west', at: [-112, -84] }
      ],
      /* met: only after you met them on the ride with Faith (or on any save past Chapter 1). n: people; keiki: one of them is 12 or
       * under, so needs a cab seat. */
      groups: [
        { id: 'keoni', name: 'Uncle Keoni', met: true, n: 1, to: 'stand', hi: 'Faith said you would come! I can sell at the stand.' },
        { id: 'pua', name: 'Aunty Pua and Makana', met: true, n: 2, keiki: true, to: 'farm', hi: 'Makana rides up front. We pick papaya today!' },
        { id: 'kawika', name: 'Bruddah Kawika', met: true, n: 1, to: 'build', hi: 'I can swing one hammer, brah.' },
        { id: 'leilani', name: 'Leilani', met: true, n: 1, to: 'farm', hi: 'Our class is helping at the farm!' },
        { id: 'healani', name: 'Aunty Healani', met: true, n: 1, to: 'stand', hi: 'Papaya from the farm to the stand, keiki!' },
        { id: 'crew1', name: 'Kauhale volunteers', n: 3, to: 'build', hi: 'We heard the kauhale needs hands.' },
        { id: 'crew2', name: 'Uncles from the boat harbor', n: 2, to: 'build', hi: 'Boards and nails, we bring.' },
        { id: 'crew3', name: 'A kupuna and her moʻopuna', n: 2, keiki: true, to: 'farm', hi: 'My moʻopuna like weeding.' },
        { id: 'crew4', name: 'Two students from the college', n: 2, to: 'stand', hi: 'We can run the stand for a while.' },
        { id: 'crew5', name: 'Hale Kula helpers', n: 3, to: 'farm', hi: 'Mulch and water for the papaya!' }
      ],
      lines: {
        start: 'The Kōkua Lift is rolling! Pick up the people waving at the pull-offs and bring them to the kauhale.',
        cabFull: 'Keiki ride up front: the cab is full. Drop someone off first.',
        full: 'The truck is full. Drop someone off first.',
        bedRule: 'In the back: everybody sits, side racks on, tailgate shut.',
        quick: 'Quick drop!', fullDrop: 'Full truck!', smooth: 'Smooth ride!', bump: 'Easy, the riders!',
        end: 'Time! Mahalo for the lift.', pledge: 'You told Faith you would stop for the next person waiting. You did.'
      }
    }
  },

  /* v5.4 ROOSTER COACH (rooster-coach.js). Rooster cheers each step and notices when you seem lost. Every line has an island-style
   * version (i: Hawaiʻi Pidgin with a little Rasta) and a plain one (p), like his other lines. Keep them short, warm and kid-friendly.
   * {goal}: the step's own Rooster hint (rooster.objectives) · {way}: which way it is (way / otherWay) · {dir} {far}: the pieces.
   * {key}: how to act on this device (key). Lines in a list take turns. */
  v54: {
    cheer: [
      { i: 'Chee, we did um! Next up: {goal} {way}', p: 'Yes, we did it! Next up: {goal} {way}' },
      { i: 'Ho, nice one! Now dis: {goal} {way}', p: 'Nice one! Now this: {goal} {way}' },
      { i: 'Irie! Dat step pau. {goal} {way} Lessgo!', p: 'Great work, that step is done. {goal} {way} Let\'s go!' },
      { i: 'Bok bok! You stay on fire! {goal} {way}', p: 'Bok bok! You\'re on a roll! {goal} {way}' }
    ],
    wrongWay: [
      { i: 'Eh, hold up! We going da wrong way. Da goal stay {dir}, {far}. Follow da gold beam!', p: 'Hold up! We\'re heading the wrong way. The goal is {dir}, {far}. Follow the gold beam!' },
      { i: 'Wait, wait! I tink we went past um. Stay {dir}, {far}. See da gold ring on da map?', p: 'Wait, wait! I think we went past it. It\'s {dir}, {far}. See the gold ring on the map?' }
    ],
    wander: [
      { i: 'We been cruising around one while, yeah? No worries, happens to everybody. {goal} {way}', p: 'We\'ve been wandering a bit. No worries, it happens to everybody! {goal} {way}' },
      { i: 'Check da little map in da corner: da gold ring is where we going. {way}', p: 'Check the little map in the corner: the gold ring is where we\'re going. {way}' }
    ],
    hint: [
      { i: 'Okay, I going help for real: {goal} {way} You got dis!', p: 'Okay, here\'s a real tip: {goal} {way} You\'ve got this!' },
      { i: 'Try open da big map an\' tap around, bredren. {goal} {way}', p: 'Try opening the big map and looking around. {goal} {way}' }
    ],
    showMe: [
      { i: 'Watch dis! I going light um up for you. Follow da glow!', p: 'Watch this! I\'ll light it up for you. Follow the glow!' },
      { i: 'Look, look! See dat gold shine? Das where we going. Almost dere!', p: 'Look, look! See that gold glow? That\'s where we\'re going. Almost there!' }
    ],
    close: [
      { i: 'We stay right here! Walk up close an\' {key} when da prompt pop up.', p: 'We\'re right here! Walk up close and {key} when the prompt pops up.' },
      { i: 'Dis da spot! Look fo\' da prompt, den {key}.', p: 'This is the spot! Look for the prompt, then {key}.' }
    ],
    otherArea: [
      { i: 'Ho, we in da wrong town! {way}', p: 'Oops, we\'re in the wrong town! {way}' },
      { i: 'Dis next step not hea. {way} Den {goal}', p: 'The next step isn\'t here. {way} Then: {goal}' }
    ],
    way: { i: 'Stay {dir}, {far}.', p: 'It\'s {dir}, {far}.' },
    otherWay: { i: 'Dat one stay in {area}: {how}', p: 'That one is in {area}: {how}' },
    how: {
      ride: { i: 'go one pull-off an\' wave from da shoulder fo\' one ride.', p: 'go to a pull-off and wave from the shoulder for a ride.' },
      truck: { i: 'go one pull-off an\' drive da truck.', p: 'go to a pull-off and drive your truck.' }
    },
    dir: {
      ahead: { i: 'straight ahead', p: 'straight ahead' }, behind: { i: 'behind us', p: 'behind us' },
      left: { i: 'to your left', p: 'to your left' }, right: { i: 'to your right', p: 'to your right' },
      slightLeft: { i: 'little bit to da left', p: 'a little to the left' }, slightRight: { i: 'little bit to da right', p: 'a little to the right' }
    },
    far: { here: { i: 'right close', p: 'really close' }, steps: { i: 'about {n} steps', p: 'about {n} steps' }, long: { i: 'one good walk', p: 'a good walk away' } },
    key: { kbd: { i: 'hold F', p: 'hold F' }, pad: { i: 'hold A', p: 'hold A' }, touch: { i: 'hold da big action button', p: 'hold the big action button' } }
  },

  /* v5.2 NO BUSES. Getting around is rides from neighbors (hitching) until Faith passes Iziah her lifted truck in Chapter 3; then
   * he drives every trip himself and can stop for people waiting on the shoulder. The monorail (Chapter 6) still comes last, once
   * every community is online and sustainable. Every gain goes to the community trust (save.trust). All game fiction.
   * passes: how many cars go by before one stops, by community trust (the first row whose `trust` you have). Drivers are people
   * Iziah knows (met on the ride with Faith; on saves from before that ride, all of them). talk: one talk-story moment a ride
   * (trust the first time with each driver). */
  v52: {
    passes: [{ trust: 60, n: 0 }, { trust: 30, n: 1 }, { trust: 0, n: 2 }],
    passers: [0xe8e6df, 0x8a1f24, 0x3f7a46, 0xb8b8b0, 0x2b2b30, 0x1f4a8a],
    drivers: [
      { id: 'keoni', name: 'Uncle Keoni', color: 0xe8e6df, lifted: true, shirt: '#3f6f8f', pants: '#2b2b30', hair: '#2a2220', head: 'cap',
        hi: 'Eh, Iziah! Hop in. Going to {to}?', talk: { text: 'You been helping out around here?', choices: [
          { t: 'At the kauhale, mostly.', reply: 'Good. Hands are what build a place.', trust: 1 },
          { t: 'Trying to. Still learning.', reply: 'Everybody is. Keep showing up.', trust: 1 } ] } },
      { id: 'healani', name: 'Aunty Healani', color: 0x8a1f24, lifted: false, shirt: '#d9822b', pants: '#3a3340', hair: '#cfcac0', longHair: true,
        hi: 'Keiki! Need a ride to {to}? Come, come.', talk: { text: 'You eating enough? I have papaya in the back.', choices: [
          { t: 'Mahalo, Aunty!', reply: 'Take two. One for your Rooster.', trust: 1 },
          { t: 'I am okay, mahalo.', reply: 'Take one anyway. That is how we do.', trust: 1 } ] } },
      { id: 'kawika', name: 'Bruddah Kawika', color: 0x3f7a46, lifted: true, shirt: '#e0b040', pants: '#2f4a6b', hair: '#1d1410',
        hi: 'Chee, Iziah! Going to {to}? Jump in, brah.', talk: { text: 'You surf yet? Honoliʻi was firing this morning.', choices: [
          { t: 'Not yet. Teach me?', reply: 'Anytime. Respect the lineup and the ocean teaches the rest.', trust: 1 },
          { t: 'I stick to land for now.', reply: 'Land needs you too. Plenty to plant.', trust: 1 } ] } },
      { id: 'pua', name: 'Aunty Pua', color: 0xb8b8b0, lifted: true, shirt: '#c25a7a', pants: '#3a3340', hair: '#1d1410', longHair: true,
        hi: 'Aloha, Iziah! Makana, scoot over for him. Going to {to}?', talk: { text: 'Makana wants to know: what is the best thing you saw this week?', choices: [
          { t: 'The ʻamakihi coming back to Puna.', reply: 'Makana says that is the best answer. I agree.', trust: 1 },
          { t: 'Rooster dancing at the Kula Mele.', reply: 'Makana is laughing so hard. Mahalo for that.', trust: 1 } ] } }
    ],
    faithDrives: { hi: 'There you are. I was coming up for you anyway. Get in.', talk: { text: 'Chapter by chapter, you keep showing up for people. You know that?', choices: [
      { t: 'You showed me how, Faith.', reply: 'Then this next part will make sense.', trust: 1 },
      { t: 'Somebody has to.', reply: 'Somebody does. Then this next part will make sense.', trust: 1 } ] } },
    /* Chapter 3: Faith gives Iziah her truck. noCert: when he has not passed the road test yet. */
    handover: [
      { who: 'Faith', text: 'Iziah. This truck carried you to Hilo when you had no wheels and no ID.' },
      { who: 'Faith', text: 'The kauhale needs a truck more than I do. She is yours now. Keep stopping for people who are waiting.' },
      { title: "Faith's truck is yours", sub: 'Lifted, with side racks so riders sit safely in the back: the Kōkua Lift' },
      { who: 'Iziah', text: 'Mahalo, Faith. I will stop for everybody.' },
      { who: 'Faith', text: 'Good. Now I need a ride home myself.' },
      { title: 'Faith hitches home', sub: 'Uncle Keoni stops for her: the ride comes back around' }
    ],
    noCert: 'Pass your road test with the Road Inspector on Keawe St first. Then she is yours to drive.',
    /* your own trips: someone may be waiting on the shoulder on the way in (chance), +trust the first few a game day (perDay) */
    pickups: { chance: 0.65, trust: 1, perDay: 3, riders: [
      { id: 'kupuna', name: 'A kupuna with groceries', thanks: 'Mahalo, dear. My knees thank you too.' },
      { id: 'hikers', name: 'Two hikers', n: 2, thanks: 'Mahalo! We were out there an hour.' },
      { id: 'keoni', name: 'Uncle Keoni', met: true, thanks: 'Ho, now you giving me rides! Shoots.' },
      { id: 'healani', name: 'Aunty Healani', met: true, thanks: 'Look at you driving! Mahalo, Iziah.' },
      { id: 'student', name: 'A college student', thanks: 'Mahalo! I would have missed class.' },
      { id: 'auntyKeiki', name: 'An aunty and her keiki', n: 2, keiki: true, thanks: 'Mahalo! The keiki loved the big tires.' } ] },
    /* the kauhale homes go up in a cutscene; helpers are the people you dropped at the build with the Kōkua Lift */
    homes: { title: 'Raising home {n} of {homes}', sub: 'Built together', helpers: '{names} came with you in the Kōkua Lift and raised the walls today.',
      none: 'The kauhale families raised it together. Bring helpers in the Kōkua Lift and the next one goes up with even more hands.', iziah: 'Every board, every nail. Mahalo, everybody.' }
  },

  fight: {
    startLvl: 2, practiceLvl: 3, featherLvl: 6, ai: 6, crewKC: 5,   // crewKC: a crew-room fight win, once a game day (v3.3)
    firstKC: [0, 8, 10, 12, 15, 18, 22, 26, 32, 40],
    match: { feathers: 3, secs: 180 },
    fighters: {}
  },

  /* v2.8 KHPA OFFICE SERVICES (after Chapter 2; game services with game coins, not real certificates: see `note`).
   * Each service: price in KC and what it does in the game. exchange: the Treasury window trades `kc` Kanaka Coin for one silver
   * coin, up to `perDay` a game day. bizKC: the Hale business filing can also be paid in KC. */
  v28: {
    services: {
      op: { name: "Motor Vehicle Operator's Certificate", price: 15, silver: 1, desc: 'Pass the road test with the Road Inspector first; the fee is one silver coin, the kupuna\'s second, paid when you pass. Lets you drive the kauhale\'s Kōkua Lift truck in Chapter 3, and with the mower registered, Uncle Kalani fits a motor: it moves at walking speed and cuts a wider strip.' },
      veh: { name: 'Vehicle Registration · your mower', price: 10, desc: 'Registers your mower as a motor vehicle (needed with the operator\'s certificate).' },
      ves: { name: 'Vessel Registration · Uncle Kalani\'s canoe', price: 10, desc: 'Registers the canoe that takes you out to the reef: every finished reef dive pays +5 KC.' },
      moaReg: { name: 'Vital Records · moa registry', price: 10, desc: 'Records your moa (Rooster, Kalakoa and Lava) in the registry: +25% XP at the Hilo Moa Gym.' },
      wallet: { name: 'KHPA Wallet', price: 0, desc: 'Keeps every certificate in your Bag, in one place.' }
    },
    exchange: { kc: 40, perDay: 3 }, bizKC: 25, vesselKC: 5,
    /* the popo stop: after they speak you can welcome them to Ko Hawaiʻi Pae ʻĀina and share aloha. Sometimes (chance, plus community
     * trust / 250) they hand back the silver they took (the ticket at this stop and today's taxes, up to `max`); with nothing to give
     * back, now and then (`giftChance`, plus trust / 250) they leave a silver coin for the keiki. */
    aloha: { chance: 0.4, max: 3, giftChance: 0.25,
      ask: 'The popo are still here. Welcome them to Ko Hawaiʻi Pae ʻĀina and share aloha?',
      welcome: 'Aloha! Welcome to our country, Ko Hawaiʻi Pae ʻĀina. Here we take care of each other.',
      rooster: 'Aloha, officers! Shaka from me an\' Iziah.',
      back: 'Ho, dass real aloha, keiki. You know what? Keep um. Here, take your silver back.',
      gift: 'Mahalo fo\' da aloha. Here, one silver fo\' da keiki at da Hale Kula.',
      thanks: 'Mahalo fo\' da aloha, keiki. Take care, ah?',
      bye: 'A hui hou! The popo drive off.' },
    /* certificates (shown in the game with the KHPA gold seal; each one says it is a game certificate, not a real license) */
    certs: {
      head: 'Kingdom of the Hawaiian Islands', dept: 'Department of Interior', issuer: 'KHPA Office · Keawe St, Hilo',
      note: 'A game certificate from Explore the ʻĀina. Not a real license.',
      biz: { title: 'Merchandise License', what: 'Lawn care, mulch, methane and greens for the kupuna' },
      op: { title: "Motor Vehicle Operator's Certificate", what: 'Driving the Kōkua Lift truck and running a motor mower (road test passed)' },
      veh: { title: 'Vehicle Registration', what: 'A self-propelled lawn mower' },
      ves: { title: 'Vessel Registration', what: "Uncle Kalani's canoe, Ka Lae" },
      moaReg: { title: 'Vital Record · Moa Registry', what: 'Rooster, Kalakoa and Lava' }
    },
    note: 'These are game services paid with game coins. They are not real certificates. For real KHPA services, grown-ups can contact the KHPA office.'
  },

  /* v2.6 NĀ KAUHALE (Chapter 5, after Ka Lae keeps itself going; game fiction, edit freely).
   * Aunty Clarke brings the Ka Lae way to every community: raise a longhouse (`section` KC a section, 3 sections), mow the
   * commons and feed the digester, build the hot water and lights machine (`parts`, paid in biogas), then the Hale Kula opens
   * with `seats` seats of learning capacity. Each classroom adds 4 seats for `classroom` silver coins, up to `maxSeats`. With
   * `needSeats` seats and the machine running, Aunty Clarke holds the community's own lesson. Keiki at the school keep the
   * digester going (`keikiGas` biogas a game hour per 4 seats); the machine burns 1 an hour. Hilo's is beside Aunty Clarke's
   * kauhale; Volcano's is in the village, outside the national park. */
  v26: {
    chapter: 'Chapter 5 · Nā Kauhale',
    section: 15, seats: 4, classroom: 2, maxSeats: 12, needSeats: 8, keikiGas: 1, kc: 40, finalKC: 100,
    parts: [{ id: 'heater', name: 'Water heater', gas: 20 }, { id: 'lights', name: 'Light line', gas: 15 }],
    communities: [
      { id: 'puna', area: 'puna', host: 'clarkePuna', at: 'hub', off: [80, 40], name: 'Puna',
        lesson: { title: 'Mahiʻai on young land', lines: ["Puna's land is young: lava rock with very little soil. We build soil with mulch, compost and the digestate from the digester.", 'Plants that like it here, and plenty of mulch, grow food without washing the soil away. The keiki will keep the gardens.'] } },
      { id: 'hilo', area: 'hilo', host: 'noe', at: 'kauhale', off: [-55, 30], name: 'Hilo',
        lesson: { title: 'Loko iʻa', lines: ['Our kūpuna built loko iʻa, fishponds, along the shore. Gates called mākāhā let little fish in with the tide, and once they grow big they stay.', 'A fishpond needs the whole community: mending the walls, clearing the limu and watching the water. The keiki will learn to care for one.'] } },
      { id: 'honokaa', area: 'honokaa', host: 'clarkeHon', at: 'honArrive', off: [-60, 30], name: 'Honokaʻa',
        lesson: { title: 'Paniolo', lines: ['Hawaiʻi has had paniolo, cowboys, since the 1800s, on the ranches of Hāmākua and Waimea.', 'Ranch work teaches care: for the animals, the fences, the water and the land. The keiki will learn it from the paniolo here.'] } },
      { id: 'volcano', area: 'volcano', host: 'clarkeVol', at: 'volArrive', off: [-50, -15], name: 'Volcano',
        lesson: { title: 'Mālama i ka nahele', lines: ['ʻŌhiʻa is the heart of the native forest, and Rapid ʻŌhiʻa Death is a fungus that is killing ʻōhiʻa trees.', 'So we clean our shoes, clothes and tools before and after the forest, never move ʻōhiʻa wood, and never injure the trees. The keiki will grow native seedlings in our village nursery, outside the park.'] } },
      /* v3.1: Kona gets its own kauhale once the monorail reaches it (extra: not counted in Chapter 5). Lesson sources in the field note `kuaiwi`. */
      { id: 'kona', area: 'kona', host: 'clarkeKona', at: 'konaTown', off: [-90, 60], name: 'Kona', extra: true,
        lesson: { title: 'Kuaiwi: gardens on dry slopes', lines: ['Long ago, farmers turned the dry slopes above Kona into one huge field system, stretching across Hualālai and Mauna Loa, all fed by the rain.', 'Long, low stone walls called kuaiwi ran up and down the slope. Kō and kī grew on the walls, ʻuala and kalo in the fields between. The keiki will farm the same way here.'] } },
    ],
    lines: {
      wait: 'Aloha! When Ka Lae is going strong, come find me. Every community needs a longhouse and a Hale Kula.',
      meet1: ['Iziah! Ka Lae showed us the way: a longhouse, a digester, hot water and lights, and a Hale Kula for the keiki. Every community should have one, and I will help in each place.', 'Here in {name}: raise the longhouse, mow the commons and feed the digester, build the machine, then we open the Hale Kula. More classrooms, more keiki learning.'],
      meet: ['Aloha again! Same plan here in {name}: the longhouse, the digester, the machine, then the Hale Kula.'],
      school: 'The Hale Kula in {name} is open, with room for {seats} keiki. Silver from the kupuna adds classrooms: each one is four more keiki learning.',
      final: ['Every community has a longhouse, hot water, lights and a Hale Kula full of keiki. That is how a whole island takes care of itself.', 'Mahalo, Iziah. Mahalo, Rooster. Now the keiki teach the next keiki.']
    }
  },

  /* FIELD NOTES: real-world facts with their sources. Keep each line traceable to a listed source. */
  /* v4.1 the Sea View drum circle: call-and-answer patterns, easier tiers first (B bass, T tone, S slap; 8 eighth notes a bar) */
  v41: {
    drums: { bpm: 100, rounds: 8, mana: 6, kc: { day: 5, sunday: 10 },
      patterns: [
        [['B', null, 'B', null, 'B', null, 'B', null], ['B', null, null, null, 'B', null, 'B', null], ['B', null, 'T', null, 'B', null, 'T', null]],
        [['B', null, 'T', 'T', 'B', null, 'T', null], ['T', null, 'T', null, 'B', null, 'B', null], ['B', null, 'T', null, 'S', null, 'T', null]],
        [['S', null, 'S', null, 'T', 'T', 'B', null], ['B', 'T', 'T', null, 'S', null, 'T', 'T'], ['B', null, 'S', 'T', null, 'T', 'S', null]],
        [['S', 'S', 'T', null, 'B', null, 'T', 'S'], ['B', 'T', 'S', null, 'B', 'T', 'S', null], ['S', null, 'T', 'T', 'S', 'T', 'B', null]]
      ] }
  },
  /* v4.0 Chapter 7 · ʻŌpala ʻOle (Zero Waste). The Zero-Waste Center in Hilo is game fiction. The real-world facts are in the
     field notes zw* below, with sources. Numbers the game makes up (kilograms, liters, KC) are game numbers. */
  v40: {
    chapter: 'Chapter 7 · ʻŌpala ʻOle',
    bagMax: 6, pileKg: 20, itemKg: 2, sortGoal: 30, roundN: 12, itemSec: 7, respawnDays: 2,
    kc: { pile: 2, load: 1, item: 1, round: 5, run: 5, firstRun: 10, use: 20, done: 100 },
    need: { crusher: 3, reactor: 3, baler: 3, digester: 3, furnace: 3 },
    labels: { crusher: 'Glass crusher → glass sand', reactor: 'Plastic → fuel oil', baler: 'Baler · metal & paper', digester: 'Food digester · biogas', furnace: 'Energy furnace · power', tip: 'Tipping bay', sort: 'Sorting line', power: 'Power to the grid', exit: 'Way out · Hilo' },
    bins: {
      glass: { name: 'Glass', icon: '🍾', hint: 'Bottles and jars' },
      plastic: { name: 'Plastic', icon: '🧴', hint: 'Not #3 PVC' },
      metal: { name: 'Metal', icon: '🥫', hint: 'Cans, caps, pans' },
      paper: { name: 'Paper', icon: '📦', hint: 'Cardboard, paper' },
      food: { name: 'Food', icon: '🍌', hint: 'Scraps, peels' },
      nets: { name: 'Nets & rope', icon: '🪢', hint: 'From the sea' },
      other: { name: 'Other → energy', icon: '🔥', hint: 'Mixed, dirty, PVC' }
    },
    // the sorting line: what comes down the belt, the right bin, and why (one short line)
    items: [
      { e: '🍾', n: 'Glass bottle', k: 'glass', why: 'Bottles are container glass: crushed to cullet, they melt into new glass again and again.' },
      { e: '🫙', n: 'Glass jar', k: 'glass', why: 'Jars are container glass too. Rinse them and they go in Glass.' },
      { e: '🍾', n: 'Green beer bottle', k: 'glass', why: 'Any color of bottle glass goes in Glass.' },
      { e: '🧴', n: 'Shampoo bottle (#2)', k: 'plastic', why: 'HDPE (#2) is one of the plastics that makes the most oil in the reactor.' },
      { e: '🛍️', n: 'Plastic bag (#4)', k: 'plastic', why: 'Bags are polyethylene: good feed for the fuel reactor.' },
      { e: '🥤', n: 'Cup lid and straw (#5)', k: 'plastic', why: 'Polypropylene (#5) makes a lot of oil in the reactor.' },
      { e: '🪣', n: 'Cracked bucket (#2)', k: 'plastic', why: 'A bucket is HDPE (#2): Plastic.' },
      { e: '🥫', n: 'Food can (steel)', k: 'metal', why: 'Steel cans: a magnet pulls them off the line, and they are baled for the mill.' },
      { e: '🥫', n: 'Soda can (aluminum)', k: 'metal', why: 'Aluminum cans can be recycled again and again, and save about 95% of the energy.' },
      { e: '🍳', n: 'Old frying pan', k: 'metal', why: 'Metal is metal: it goes to the baler.' },
      { e: '📦', n: 'Cardboard box', k: 'paper', why: 'Cardboard is baled and sent to a paper mill to become new boxes.' },
      { e: '📰', n: 'Newspaper', k: 'paper', why: 'Paper is pressed into bales for the paper mill.' },
      { e: '📄', n: 'Office paper', k: 'paper', why: 'Clean, dry paper goes in Paper.' },
      { e: '🍌', n: 'Banana peel', k: 'food', why: 'Food scraps feed the digester: biogas and compost.' },
      { e: '🍚', n: 'Leftover rice', k: 'food', why: 'Leftover food goes to the digester, not the landfill.' },
      { e: '🐟', n: 'Fish scraps', k: 'food', why: 'Fish scraps make biogas in the digester.' },
      { e: '🍍', n: 'Pineapple top', k: 'food', why: 'Plant scraps go in Food.' },
      { e: '🪢', n: 'Fishing rope', k: 'nets', why: 'Rope and nets from the sea go to the energy furnace, like Hawaiʻi\'s Nets-to-Energy program.', sea: true },
      { e: '🕸️', n: 'Ghost net bundle', k: 'nets', why: 'Derelict nets are chopped up and burned for power, the way Hawaiʻi does it at H-POWER.', sea: true },
      { e: '🎣', n: 'Tangled fishing line', k: 'nets', why: 'Fishing line goes with the nets and rope.', sea: true },
      { e: '🍷', n: 'Broken drinking glass', k: 'other', why: 'Drinking glasses melt differently from bottles, so they stay out of the glass bin.' },
      { e: '☕', n: 'Broken coffee mug', k: 'other', why: 'Ceramic is not glass: it melts at a higher temperature and spoils new glass.' },
      { e: '🔧', n: 'PVC pipe (#3)', k: 'other', why: 'PVC stays out of the fuel reactor: its chlorine turns into corrosive hydrogen chloride.' },
      { e: '🩴', n: 'Worn-out slipper', k: 'other', why: 'Mixed rubber and foam: it goes to the energy furnace.' },
      { e: '🍟', n: 'Chip bag', k: 'other', why: 'Thin layers of plastic and foil stuck together: Other, for the energy furnace.' },
      { e: '👶', n: 'Used diaper', k: 'other', why: 'Dirty and mixed: it goes to the energy furnace.' }
    ],
    machines: {
      crusher: { name: 'Glass crusher', uses: ['glass'], note: 'zwGlass', verb: 'Crush the glass', out: 'glass sand',
        shots: ['The drum spins and the bottles go to sand.', 'Crushed bottle glass is called cullet. Screened, it works like sand or gravel: road base, fill, drainage. Or it melts into new bottles.'] },
      reactor: { name: 'Plastic-to-fuel reactor', uses: ['plastic'], note: 'zwPlastic', verb: 'Run the reactor', out: 'fuel oil',
        shots: ['Shredded plastic goes in. No oxygen, so it can\'t burn: it breaks apart into oil vapor and gas.', 'The vapor cools in the condenser and drips out as oil. In the game the gas heats the reactor.'] },
      baler: { name: 'Baler', uses: ['metal', 'paper'], note: 'zwMetal', verb: 'Bale the metal and paper', out: 'bales',
        shots: ['The ram presses cans and cardboard into tight bales.', 'Metal bales go to the mill to be melted into new metal; paper bales go to a paper mill.'] },
      digester: { name: 'Food digester', uses: ['food'], note: 'zwFood', verb: 'Feed the digester', out: 'biogas and compost',
        shots: ['Food scraps go into a sealed tank with no air.', 'Microbes break the food down into biogas, a fuel, and digestate, which feeds the soil. Same idea as the Ka Lae digester.'] },
      furnace: { name: 'Energy furnace', uses: ['nets', 'other'], note: 'zwAsh', verb: 'Fire the furnace', out: 'power',
        shots: ['Nets, rope and the leftovers burn hot. The heat boils water; the steam spins the turbine.', 'What doesn\'t burn falls out as bottom ash: the metal is pulled out, and the rest becomes bricks and road base.'] }
    },
    uses: {
      bus: { name: 'Fuel the Kōkua Lift', need: { fuel: 5 }, text: 'Plastic fuel into Iziah\'s truck at the Hilo pull-off (in the game the center cleans the oil up first).' },
      yard: { name: 'Lay the yard', need: { sand: 10, bricks: 3 }, text: 'A glass-sand path to the door and an ash-brick planter bench out front.' },
      power: { name: 'Power to the grid', need: { kwh: 10 }, text: 'The furnace and the solar roof light the hall, and the rest goes out to the grid and the monorail.' }
    },
    lines: {
      meet: [
        { who: 'Plant Manager', text: 'Aloha! Welcome to the Zero-Waste Center. Everything people bring in here gets a second life. Nothing goes to the landfill.' },
        { who: 'Plant Manager', text: 'Glass becomes sand. Plastic becomes fuel. Metal and paper go to the mills. Food feeds the digester. Nets and leftovers make power.' },
        { who: 'Plant Manager', text: 'China runs whole zero-waste cities now, and Shenzhen built one of the biggest waste-to-energy plants. Here we do it island style.' },
        { who: 'Plant Manager', text: 'First thing: the ocean keeps bringing rubbish to Kaimū and the Hilo bayfront. Bag it up and bring it here, or drop it in the bin at the Puna hub.' },
        { who: 'Plant Manager', text: 'Then help the Line Lead sort, run the machines, and we put it all to use. And remember: the best ʻōpala is the ʻōpala you never make.' }
      ],
      done: [
        { who: 'Plant Manager', text: 'Look at the board: zero to the landfill. Fuel in the Kōkua Lift, glass sand in the path, power on the grid.' },
        { who: 'Plant Manager', text: 'Mahalo nui. Bring us rubbish any time: the tide keeps bringing more, and the center keeps turning it into something.' }
      ],
      crewHi: ['Ready to sort? Seven bins: watch for PVC and broken dishes.', 'Glass, plastic, metal, paper, food, nets, other. You got this!', 'Every item gets a bin. Nothing goes to the landfill.'],
      managerHi: ['How\'s the line?', 'Reduce first, then reuse, then recycle. Whatever\'s left still makes power.', 'The board on the back wall keeps count.']
    },
    rooster: {
      news: { i: 'Eh, new place in Hilo: da Zero-Waste Center, up from da pull-offs! Dey turn ʻōpala into fuel an\' power.', p: 'New in Hilo: the Zero-Waste Center, up from the pull-offs! They turn rubbish into fuel and power.' },
      first: { i: 'Ho, dis place huge! Whatevah come in, nothing go landfill.', p: 'This place is huge! Whatever comes in, nothing goes to the landfill.' },
      full: { i: 'Bag stay full! Go empty \'um at da center, or da bin by da Puna hub.', p: 'The bag is full! Empty it at the center, or at the bin by the Puna hub.' },
      done: { i: 'Chapter 7 pau! Zero to da landfill, brah!', p: 'Chapter 7 done! Zero to the landfill!' }
    }
  },
  fieldNotes: {
    /* v4.0 the Kaimū missions */
    kaimuNewLand: {
      title: 'Kaimū: new land, new sand', sub: 'Mission · Walk the New Land',
      paras: [
        'Lava from Kīlauea briefly entered Kalapana in late 1986, then covered the Kalapana Gardens subdivision completely and filled in Kaimū Bay between April and June 1990.',
        'As the flows reached the sea, they covered the palm-lined bay with a plain of lava that extends about 300 m beyond the original shoreline.',
        'Kaimū Bay was world-famous for its black sand beach, shaded by palm trees. Today there is a new black sand beach on the 1990 lava, and locals and visitors plant sprouted coconuts there to bring the trees back.',
        'Visitors are asked to leave the black sand, lava rocks and plants in place.'
      ],
      sources: [
        { label: 'USGS: lava flows covering Kalapana Gardens subdivision', url: 'https://www.usgs.gov/media/images/lava-flows-covering-kalapana-gardens-subdivision-kilauea' },
        { label: 'USGS Digital Data Series 80', url: 'https://pubs.usgs.gov/dds/dds-80/DDS-80.pdf' },
        { label: 'Wikipedia: Kaimū, Hawaii', url: 'https://en.wikipedia.org/wiki/Kaim%C5%AB,_Hawaii' },
        { label: 'To-Hawaii.com: New Kaimū Black Sand Beach', url: 'https://www.to-hawaii.com/big-island/beaches/newkaimublacksandbeach.php' }
      ]
    },
    /* v4.5 the new lava and the crack gardens (Kaimū) */
    crackGardens: {
      title: 'Gardens in the cracks of new lava', sub: 'Kaimū · the Crack Gardens',
      paras: [
        'Pāhoehoe lava flows have smooth, billowy or ropy surfaces, and their fronts usually advance as small lobes or toes that break out of the cooled crust. The name probably relates to hoe, to paddle: the ropy swirls look like the eddies a paddle makes in water.',
        'Some of the pāhoehoe that reached Kalapana in 1990 looks bluish, with a dense, glassy crust: blue-glass pāhoehoe, first recognized there.',
        'Ferns are among the first plants on new lava. ʻAe often sprouts from cracks and cavities in recent flows, and ʻamaʻu, a fern found only in Hawaiʻi, is a pioneer of new lava flows. Young ʻamaʻu fronds are red before they turn a glossy green, and ʻamaʻu fronds were used as ground cover or mulch.',
        'People gardening on young pāhoehoe often clear it by hand and plant in the larger cracks and holes. What you build on a young flow is not soil but a growing medium, from compost and organic matter; mulch of rotted leaves and clippings helps hold moisture and keeps weeds down.',
        'In the game the crack gardens are on community land. In real life, ask the landowner before you break or plant on any lava, and leave the lava, sand and plants in parks and on beaches as they are.'
      ],
      sources: [
        { label: 'NPS: Lava Flow Forms', url: 'https://www.nps.gov/articles/000/lava-flow-forms.htm' },
        { label: 'USGS: Blue-glass pāhoehoe', url: 'https://www.usgs.gov/media/images/blue-glass-pahoehoe' },
        { label: 'NPS Hawaiʻi Volcanoes: Ferns', url: 'https://home.nps.gov/havo/learn/nature/ferns.htm' },
        { label: 'UH Native Plants: ʻAmaʻu (Sadleria cyatheoides)', url: 'https://nativeplants.hawaii.edu/plants/sadleria-cyatheoides/' },
        { label: 'UH CTAHR: ʻAmaʻu, Common Forest Trees of Hawaii', url: 'https://www.ctahr.hawaii.edu/gsp/doc/Forestry/Little_Skolmen_CFT/CFT_Sadleria_cyatheoides.pdf' },
        { label: 'Hawaii Tribune-Herald: Composting and mulching to build healthy soils from scratch', url: 'https://hawaiitribune-herald.com/2018/07/01/features/tropical-gardening-composting-and-mulching-to-build-healthy-soils-from-scratch/' },
        { label: 'Punaweb Forum: Narrow long cracks in pahoehoe', url: 'https://punaweb.org/forum/printthread.php?tid=15367' }
      ]
    },
    /* v5.1 on the road */
    hitchhike: {
      title: 'Giving and getting a ride', sub: 'On the road with Faith · the Kōkua Lift',
      paras: [
        'In the game, Puna and Hilo neighbors give each other rides, and you return the favor in Chapter 3 with the Kōkua Lift. Two Hawaiʻi laws shape how the game does it.',
        'Asking for a ride: HRS §291C-77 says that, except as a county ordinance provides otherwise, no person shall stand in, walk along, or otherwise occupy a portion of a highway to solicit a ride. That is why the people in the game wait back on the shoulder and at pull-offs, never in the road.',
        'Riding in a pickup bed: HRS §291-14 says no one may stand in the bed of a pickup truck while it is moving. A passenger may ride in the bed only if there is no seating left in the cab, the side racks are securely attached and the tailgate is closed, and every passenger in the bed sits on the floor and does not try to hold unlashed cargo.',
        'Keiki: the same law says a driver may not carry any passenger twelve or under in the bed, except in an emergency that threatens the passenger\'s life, or in a parade, caravan or exhibition that is officially allowed. In the game, keiki always ride in the cab, so a group with keiki needs a free cab seat.',
        'Lawmakers have proposed tightening the pickup-bed rules several times, for example raising the age to under eighteen (2016) or banning bed passengers of any age (2020), so check the current law before you ride.',
        'For keiki playing: never hitch alone. Ask your grown-ups first, and ride with people your ʻohana knows.'
      ],
      sources: [
        { label: 'HRS §291C-77: Pedestrians soliciting rides, business, or attention of motorist', url: 'https://data.capitol.hawaii.gov/hrscurrent/Vol05_Ch0261-0319/HRS0291C/HRS_0291C-0077.htm' },
        { label: 'HRS §291-14: Pickup trucks; passenger restrictions', url: 'https://data.capitol.hawaii.gov/hrscurrent/Vol05_Ch0261-0319/HRS0291/HRS_0291-0014.htm' },
        { label: 'Hawaiʻi Legislature, SB2143 (2016): raise the age to under eighteen', url: 'https://data.capitol.hawaii.gov/sessions/session2016/Bills/SB2143_.PDF' },
        { label: 'Hawaiʻi Legislature, HB129 (2020): no bed passengers of any age', url: 'https://data.capitol.hawaii.gov/sessions/session2020/Bills/HB129_.pdf' }
      ]
    },
    roadTest: {
      title: 'The road test', sub: "KHPA Office · Motor Vehicle Operator's Certificate (game certificate)",
      paras: [
        'In the game, the Road Inspector tests you on Keawe Street and Kamehameha Avenue in Hilo, and the certificate is a game certificate.',
        'The game test follows the real one in Hawaiʻi. For a category 3 license (cars and light trucks), the state rules say the examiner of drivers may ask you to drive through a business district, park parallel to a curb in a space provided, make proper right and left turns, operate the vehicle in reverse, observe traffic signs and signals without hesitation, use proper braking, and signal your intentions when turning or stopping.',
        'In real life you also pass a vision test and a written knowledge test to get a license. On Hawaiʻi Island, new drivers eighteen and older have a two-week waiting period before a road test. Drivers under eighteen finish driver education and behind-the-wheel training first: Kauaʻi County, for example, asks to see both completion certificates at the road test. Getting your ID and your road test on the same day only happens in the game.'
      ],
      sources: [
        { label: 'Haw. Code R. §19-122-14: On-street skill test for category 3 light motor vehicles', url: 'https://www.law.cornell.edu/regulations/hawaii/Haw-Code-R-SS-19-122-14' },
        { label: 'Hawaiʻi DOT, HAR 19-122: issuing a Hawaiʻi driver\'s license (vision and knowledge tests)', url: 'https://hidot.hawaii.gov/highways/files/2020/10/19-122-Ramseyer-8-3-20-FB.pdf' },
        { label: 'Hawaiʻi County road test scheduling: help and waiting periods', url: 'https://hawaiicounty.ehawaii.gov/roadtest/wf/page/help.html' },
        { label: 'County of Kauaʻi: Road Testing (under-18 certificates)', url: 'https://www.kauai.gov/Government/Departments-Agencies/Finance/Drivers-Licensing-and-Motor-Vehicles/Road-Testing' }
      ]
    },
    /* v4.4 Ras Randy's Capoeira (Pāhoa) */
    capoeira: {
      title: 'Capoeira: the game in the roda', sub: "Pāhoa · Ras Randy's Capoeira",
      paras: [
        'Capoeira is an Afro-Brazilian martial art that combines elements of dance, acrobatics and music. It was created by enslaved Africans in Brazil as a form of cultural and physical resistance.',
        'It is played in a circle, the roda. The players, traditionally dressed in white, take turns playing the instruments, singing and playing the game. The main instrument is the berimbau, a single-stringed, bow-shaped instrument, and the music sets the rhythm of the game. A game begins and ends with a handshake.',
        'Every move grows out of the ginga, the dance-like rocking step. The moves in the game are real capoeira moves: martelo (a kick), rasteira (a sweep), armada (a quick 360° spin kick), meia lua de compasso (a spinning kick done with the heel, counted among the art\'s most efficient), aú (a cartwheel), vôo do morcego (a flying attack) and esquiva (a dodge).',
        'More real moves came in v5.3: bênção (pull the back leg in and push it against the opponent\'s chest), queixada (a half-circle kick at head height), meia lua de frente (a half moon with a straight leg), chapa giratória (turn the whole body on the front leg, back to the opponent, and kick out), ponteira (a quick front kick), the rolê (a low turn along the floor) and the macaquinho (a little back flip on one hand). In v5.4 the crouch became the negativa: from the ginga, drop straight down into a low crouch over one bent leg, the other leg out in front and a hand on the floor. Ponteira and macaquinho are described in the game\'s own words.',
        'On 26 November 2014, UNESCO gave capoeira protected status as intangible cultural heritage.',
        'In Rastafari, Babylon is the name for a system of oppression, and Rastas speak of deliverance from Babylon through a return to Zion. The Babylon in Ras Randy\'s Capoeira is made up: its guards and bosses wear chains too, and every one Ras Randy beats goes free.'
      ],
      sources: [
        { label: 'Duke University: About Capoeira', url: 'https://sites.duke.edu/capoeiraworkshop/capoeira-history-and-culture/' },
        { label: 'PBS Wide Angle: Handbook: Capoeira', url: 'https://www.pbs.org/wnet/wideangle/uncategorized/brazil-in-black-and-white-handbook-capoeira/2108/' },
        { label: 'Smithsonian Folklife: Capoeira', url: 'https://festival.si.edu/blog/capoeira-from-occult-martial-art-to-international-dance' },
        { label: 'Wikipedia: Capoeira', url: 'https://en.wikipedia.org/wiki/Capoeira' },
        { label: 'Wikipedia: Armada (capoeira)', url: 'https://en.wikipedia.org/wiki/Armada_(capoeira)' },
        { label: 'Wikipedia: Meia lua de compasso', url: 'https://en.wikipedia.org/wiki/Meia_lua_de_compasso' },
        { label: 'University of Bristol Capoeira Society: moves', url: 'https://bristol.ac.uk/depts/union/capoeira/moves.html' },
        { label: 'Portal São Francisco: Movimentos da capoeira', url: 'https://www.portalsaofrancisco.com.br/movimentos-da-capoeira/' },
        { label: 'RE:ONLINE: Rastafari', url: 'https://www.reonline.org.uk/worldviews-religions/rastafari/' }
      ]
    },
    /* v4.0 Chapter 7 · the Zero-Waste Center's boards */
    zwIntro: {
      title: 'Zero waste: what it means', sub: 'Zero-Waste Center · the board by the door',
      paras: [
        'Zero waste means making as little waste as you can, recycling and reusing what you do make, and making sure anything left over is safe. China\'s zero-waste city work counts three things: reduction, recycling, and harmless treatment.',
        'China\'s environment ministry launched a "zero-waste city" (also called "no-waste city") pilot program in 2019. The launch was in Shenzhen in May 2019, with 16 cities and areas.',
        'Shenzhen East Waste-to-Energy Plant was designed to burn about 5,000 tonnes of rubbish a day, about a third of the 15,000 tonnes Shenzhen makes each day, with solar panels over most of its roof. Its designers put its output at about 550 million kWh a year.',
        'Not everyone liked it: local residents and environmental groups worried it would give off dioxins and other toxins.',
        'In the game, the Zero-Waste Center in Hilo is fiction. The facts on its boards are real, with sources.'
      ],
      sources: [
        { label: 'China Daily, May 14, 2019: pilot gets underway in 16 cities', url: 'https://www.chinadaily.com.cn/a/201905/14/WS5cd9fe7ca3104842260bb625.html' },
        { label: 'Shenzhen Government Online: waste-free city pilot', url: 'https://www.sz.gov.cn/en_szgov/news/latest/content/post_8125859.html' },
        { label: 'UNCRD, 2023: Exploration of Zero-waste City Construction in China', url: 'https://uncrd.un.org/sites/uncrd.un.org/files/11th3r_ps-5-ppt-2.pdf' },
        { label: 'World Economic Forum, 2019: Shenzhen\'s waste-to-energy plant', url: 'https://www.weforum.org/stories/geographies-in-depth/one-of-china-s-biggest-megacities-is-building-a-giant-waste-to-energy-plant/' },
        { label: 'world-architects: Energy Ring, Shenzhen', url: 'https://world-architects.com/is/projects/view/energy-ring' },
        { label: 'Eco-Business: solar panels on up to 44,000 m² of the roof', url: 'https://www.eco-business.com/videos/china-to-build-worlds-largest-waste-burner/' }
      ]
    },
    zwGlass: {
      title: 'Glass to glass sand', sub: 'Zero-Waste Center · the glass crusher',
      paras: [
        'Glass that is crushed and ready to melt again is called cullet. Glass bottles and jars can be recycled again and again.',
        'Glass makers mix sand, soda ash, limestone and cullet, heat it to 2,600 to 2,800 °F, and mold it into new glass.',
        'Crushed and screened, cullet behaves like sand or gravel, so it can be road base, fill, pipe bedding or drainage stone.',
        'Drinking glasses, window glass and ceramics are made differently and melt at higher temperatures, so they are kept out of bottle glass. In the game they go to the energy furnace line.'
      ],
      sources: [
        { label: 'Wikipedia: Glass recycling', url: 'https://en.wikipedia.org/wiki/Glass_recycling' },
        { label: 'U.S. EPA (archived): Glass', url: 'https://webarchive.library.unt.edu/web/20090807170028/http://www.epa.gov/epawaste/conserve/materials/glass.htm' },
        { label: 'Recycled Materials Resource Center: waste glass', url: 'https://rmrc.wisc.edu/?p=240' },
        { label: 'City of Milwaukee: what happens to recycled glass', url: 'https://city.milwaukee.gov/recycle/where/What-happens-to-my-recyclables/Glass' }
      ]
    },
    zwPlastic: {
      title: 'Plastic to fuel oil', sub: 'Zero-Waste Center · the reactor',
      paras: [
        'Pyrolysis heats plastic with no oxygen, typically at about 300 to 500 °C. Instead of burning, the plastic breaks apart into oil, gas and a little char.',
        'In one study, high-density polyethylene (#2) at 400 °C gave about 81% liquid, 17% gas and 2% ash. Run hotter, more of it comes out as gas.',
        'Polyethylene, polypropylene and polystyrene give the most oil. PET (#1) and PVC (#3) give the least, and the best temperature for oil was about 500 °C.',
        'Plastic oil has about the heating value of diesel, about 45 MJ/kg. It is usually cleaned up (upgraded) before it is used as fuel.',
        'PVC is kept out: its chlorine turns into hydrogen chloride, which is highly corrosive, and chlorine compounds spoil the oil.'
      ],
      sources: [
        { label: 'RSC Advances, 2024: plastic pyrolysis oil in diesel engines', url: 'https://pubs.rsc.org/en/content/articlepdf/2024/ra/d3ra08150h' },
        { label: 'University of Granada, 2023: pyrolysis of plastics from a waste plant', url: 'https://digibug.ugr.es/bitstream/handle/10481/81790/1-s2.0-S0009250923001252-main.pdf' },
        { label: 'Review on plastic pyrolysis oil (PMC8157045)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8157045/' },
        { label: 'The Chemical Engineer: chemical recycling of PVC', url: 'https://www.thechemicalengineer.com/features/chemical-recycling-of-pvc-from-laboratory-promise-to-industrial-reality/' }
      ]
    },
    zwMetal: {
      title: 'Metal and paper bales', sub: 'Zero-Waste Center · the baler',
      paras: [
        'Aluminum can be recycled again and again. Recycled aluminum takes about 95% less energy than making new aluminum.',
        'A used aluminum can moves from the recycling bin to a newly made can in less than 60 days on average in the United States.',
        'At a recycling facility, paper is sorted by type, baled and sent to paper mills. Mills turn old cardboard into new shipping boxes and paperboard.',
        'Paper has to be clean, dry and free of contaminants: broken glass in a paper bale is a serious hazard at the mill.'
      ],
      sources: [
        { label: 'The Aluminum Association: recycling', url: 'https://www.aluminum.org/Recycling' },
        { label: 'The Aluminum Association: bin to new can in less than 60 days', url: 'https://www.aluminum.org/news/aluminum-beverage-can-moves-recycling-bin-newly-formed-can-less-60-days' },
        { label: 'U.S. EPA (archived): paper grades', url: 'https://archive.epa.gov/wastes/conserve/materials/paper/web/html/grade.html' },
        { label: 'U.S. EPA (archived): recovered paper quality', url: 'https://archive.epa.gov/wastes/conserve/materials/paper/web/html/quality.html' }
      ]
    },
    zwFood: {
      title: 'Food to biogas', sub: 'Zero-Waste Center · the digester',
      paras: [
        'Anaerobic digestion is a form of organics recycling: bacteria break down food waste, manure and other organic matter in a sealed tank with no oxygen.',
        'It makes two things: biogas, which can be used as fuel and to make electricity, and digestate, the solid and liquid left over, which can go back on the soil.',
        'The biogas digester at Ka Lae in the game works the same way.'
      ],
      sources: [
        { label: 'U.S. EPA: basic information about anaerobic digestion', url: 'https://www.epa.gov/anaerobic-digestion/basic-information-about-anaerobic-digestion' },
        { label: 'U.S. EPA AgSTAR: how does anaerobic digestion work?', url: 'https://www.epa.gov/agstar/how-does-anaerobic-digestion-work' }
      ]
    },
    zwNets: {
      title: 'Nets to energy', sub: 'Zero-Waste Center · nets from the sea',
      paras: [
        'Ocean currents bring derelict fishing nets and gear to Hawaiʻi, which sits in the North Pacific Subtropical Gyre.',
        'Since 2002, Hawaiʻi\'s Nets-to-Energy program has chopped derelict nets into small pieces and burned them at Honolulu\'s H-POWER plant, where the steam drives a turbine that makes electricity.',
        'On Hawaiʻi Island, Hawaiʻi Wildlife Fund collects the nets, and Matson ships them to Oʻahu for free. The program began on Hawaiʻi Island in 2005.',
        'By NOAA\'s count, 832 tons of nets have gone through the program, enough to power over 300 homes for a year.'
      ],
      sources: [
        { label: 'NOAA Marine Debris Program: Hawaiʻi Nets to Energy', url: 'https://marinedebris.noaa.gov/prevention/hawaii-nets-energy-program' },
        { label: 'NOAA Ocean Today: Nets to Energy', url: 'https://oceantoday.noaa.gov/netstoenergy/' },
        { label: 'NOAA: Trash to Energy, Hawaii\'s marine debris recycling', url: 'https://celebrating200years.noaa.gov/magazine/debris/recycling.html' },
        { label: 'Hawaii Tribune-Herald: Hawaiʻi Island nets to energy', url: 'https://www.hawaiitribune-herald.com/?p=81177' }
      ]
    },
    zwAsh: {
      title: 'Power, and what is left: bottom ash', sub: 'Zero-Waste Center · the energy furnace',
      paras: [
        'Burning waste leaves two residues: bottom ash, about 20% of the waste, which is classed as non-hazardous, and fly ash, which is hazardous and needs treatment before any reuse.',
        'With the metals pulled out, bottom ash has been used for road base and in bricks and other building materials.',
        'One industry report says that recovering building aggregate and metals from bottom ash can keep more than 90% of the waste out of landfills. In the United States, though, almost all waste-to-energy ash is still landfilled.',
        'In the game the furnace\'s bottom ash becomes bricks, and the fly ash is treated and sealed. The furnace itself is game fiction.'
      ],
      sources: [
        { label: 'Waste Disposal & Sustainable Energy, 2023: uses of WTE residues', url: 'https://link.springer.com/article/10.1007/s42768-023-00140-8' },
        { label: 'Waste360: five takeaways from a WTE ash report', url: 'https://www.waste360.com/waste-management-business/five-key-takeaways-from-a-wte-ash-management-report' },
        { label: 'Environment+Energy Leader: beneficial uses for WTE ash', url: 'https://www.environmentenergyleader.com/articles/18014-beneficial-uses-for-recycled-waste-to-energy-ash' }
      ]
    },
    /* v2.6 */
    rod: {
      title: 'Rapid ʻŌhiʻa Death', sub: 'Caring for the forest at Volcano',
      paras: [
        'Rapid ʻŌhiʻa Death (ROD) is a fungal disease that kills ʻōhiʻa, the most common native tree in Hawaiʻi\'s forests.',
        'Five ways to help: don\'t move ʻōhiʻa wood or parts; don\'t carry ʻōhiʻa between islands; avoid injuring ʻōhiʻa; clean your gear, tools, shoes and clothes before and after the forest; and wash the mud off your car.',
        'In the game, the Volcano kauhale and its nursery are in the village, outside Hawaiʻi Volcanoes National Park.'
      ],
      sources: [{ label: 'UH CTAHR: Rapid ʻŌhiʻa Death, how to help', url: 'https://cms.ctahr.hawaii.edu/rod/HOW-TO-HELP' }, { label: 'DLNR Hawaiʻi Invasive Species Council: ROD', url: 'https://dlnr.hawaii.gov/hisc/rapid-ohia-death-rod/' }]
    },
    /* v2.5 Mālama field notes */
    reef: {
      title: 'Look, no touch: the reef', sub: 'Coral, uhu and honu',
      paras: [
        'Coral is alive: each coral head is a colony of tiny animals. Float above it and never stand on it.',
        'Uhu (parrotfish) scrape algae off dead coral with their beak-like teeth and grind it up. Much of the white sand on Hawaiʻi\'s beaches passed through uhu.',
        'Give honu (green sea turtles) space: NOAA asks people to stay at least 10 feet (3 meters) away, in the water and on land.',
        'Since January 1, 2021, Hawaiʻi has not allowed sunscreen with oxybenzone or octinoxate to be sold without a prescription (Act 104, 2018), because those chemicals can harm coral reefs.',
        'In the game, the reef below Ka Lae is made up for play. The real Ka Lae has strong currents: only swim where it is safe, with a grown-up.'
      ],
      sources: [
        { label: 'NOAA Fisheries: marine life viewing guidelines', url: 'https://www.fisheries.noaa.gov/topic/marine-life-viewing-guidelines/guidelines-and-distances' },
        { label: 'University of Hawaiʻi, Exploring Our Fluid Earth: parrotfish and sand', url: 'https://manoa.hawaii.edu/exploringourfluidearth/physical/coastal-interactions/beaches-and-sand/weird-science-parrotfish-and-sand' },
        { label: 'Hawaiʻi Session Laws 2018, Act 104 (SB2571)', url: 'https://data.capitol.hawaii.gov/sessions/sessionlaws/Years/SLH2018/SLH2018_Act104.pdf' }
      ]
    },
    wall: {
      title: 'Pā pōhaku and kiawe posts', sub: 'A fence that lasts',
      paras: [
        'Uhauhumu pōhaku is the Hawaiian craft of dry-stack stone masonry: walls fitted stone by stone with no mortar. Some old walls in Hawaiʻi have stood for hundreds of years.',
        'Kiawe is the most common tree in Hawaiʻi\'s lowland dry zone, and its hard wood is used for fence posts, firewood and charcoal.',
        'Feral pigs dig up gardens and native plants. Fences keep them out of places people want to protect.',
        'In the game, the wall at Ka Lae is game fiction, built away from the real historic sites.'
      ],
      sources: [
        { label: 'Kumukahi: Uhauhumu Pōhaku (dry-stack masonry)', url: 'https://kumukahi.org/units/na-kanaka/oihana/uhauhumu-pohaku' },
        { label: 'Common Forest Trees of Hawaii (CTAHR): kiawe, Prosopis pallida', url: 'https://www3.ctahr.hawaii.edu/gsp/doc/Forestry/Little_Skolmen_CFT/CFT_Prosopis_pallida.pdf' }
      ]
    },
    aqua: {
      title: 'Aquaponics', sub: 'Fish and plants in one loop',
      paras: [
        'Aquaponics joins fish farming and growing plants in water. The fish waste feeds the plants, and the plants clean the water that goes back to the fish.',
        'In the game, the fish come from a hatchery as fingerlings, and the reef fish stay wild.'
      ],
      sources: [{ label: 'University of Hawaiʻi Sea Grant: Farming on a loop', url: 'https://seagrant.soest.hawaii.edu/farming-on-a-loop-2/' }]
    },
    ki: {
      title: 'Kī: the ti plant', sub: 'v3.1 · beside every longhouse',
      paras: [
        'Kī (ti, Cordyline fruticosa) came to Hawaiʻi with the Polynesian voyagers.',
        'Its long, smooth leaves wrap food cooked in the imu, and make thatch, rain capes and sandals.',
        'Farmers in the old Kona field system grew kī and kō (sugar cane) along the kuaiwi, the long stone walls between their fields.',
        'In the game, kī grows beside every longhouse, and the keiki use the leaves to wrap the laulau.'
      ],
      sources: [{ label: 'Hawaiʻi DLNR Division of Forestry and Wildlife: Kī', url: 'https://dlnr.hawaii.gov/forestry/plants/ki/' },
                { label: 'Bishop Museum Ethnobotany Database: kī', url: 'https://data.bishopmuseum.org/ethnobotanydb/ethnobotany.php?b=d&ID=ki' },
                { label: 'Images of Old Hawaiʻi: Kuaiwi (the Kona field system)', url: 'https://imagesofoldhawaii.com/kuaiwi/' }]
    },
    kuaiwi: {
      title: 'Kuaiwi: the Kona field system', sub: 'v3.1 · gardens on dry slopes',
      paras: [
        'Hawaiian farmers grew food on the dry slopes of Kona without bringing in water: the fields were fed by rain. This is called dryland farming.',
        'The Kona field system stretched for miles across the slopes of Hualālai and Mauna Loa. Long, low stone walls called kuaiwi ran up and down the slope, with fields between them.',
        'Tall plants like kō (sugar cane) and kī grew on the kuaiwi, and staple crops like ʻuala (sweet potato) and kalo grew in the cleared fields.',
        'In the game, the Kona kauhale and its gardens are made up for play.'
      ],
      sources: [{ label: 'Images of Old Hawaiʻi: Kuaiwi (the Kona field system)', url: 'https://imagesofoldhawaii.com/kuaiwi/' },
                { label: 'National Park Service: A Fertile Landscape (kuaiwi and dryland field systems)', url: 'https://www.nps.gov/articles/000/a-fertile-landscape-havo.htm' },
                { label: 'tDAR: Returning to the Gardens of Lono, new investigations in the Kona Field System', url: 'https://core.tdar.org/document/403151/returning-to-the-gardens-of-lono-new-investigations-in-the-kona-field-system-hawaii-island' }]
    },
    papakolea: {
      title: 'Papakōlea: the green sand beach', sub: 'v3.1 · Ka Lae',
      paras: [
        'Just east of Ka Lae, the waves have cut into Puʻu Mahana, an old volcanic cone that formed more than 49,000 years ago.',
        'The cone is full of olivine, a shiny green mineral. Olivine is heavy, so as the cone wears away the waves wash the lighter bits out to sea and the green crystals collect on the beach.',
        'Leave every grain where it is, so the next visitor gets to see it too.'
      ],
      sources: [{ label: 'USGS Volcano Watch: the origins of Puʻu Mahana are not crystal clear', url: 'https://www.usgs.gov/news/volcano-watch-origins-puu-mahana-are-not-crystal-clear' },
                { label: 'USGS: Volcanoes of Hawaiʻi (green sand beach, olivine)', url: 'https://pubs.usgs.gov/gip/hawaii/page36.html' }]
    },
    kona: {
      title: 'Kona: sharing the bay', sub: 'v3.1 · honu, naiʻa, fish and the wind',
      paras: [
        'Honu (green sea turtles) rest and feed close to shore. Watch them from at least 10 feet (3 m) away, on land and in the water.',
        'Naiʻa (Hawaiian spinner dolphins) rest in sheltered bays during the day. A federal rule says people, boats and anything else must stay at least 50 yards (46 m) away from them.',
        'Hawaiʻi has minimum sizes for many fish. Letting the small ones go gives them time to grow up and have young. Check the state rules before you fish.',
        'A sail can\'t push you straight into the wind. To go upwind, sailors zigzag back and forth across it.'
      ],
      sources: [{ label: 'NOAA Fisheries: viewing marine wildlife in Hawaiʻi (honu 10 ft, dolphins 50 yd)', url: 'https://www.fisheries.noaa.gov/pacific-islands/marine-life-viewing-guidelines/viewing-marine-wildlife-hawaii' },
                { label: 'NOAA Fisheries: rule to prohibit swimming with and approaching Hawaiian spinner dolphins', url: 'https://www.fisheries.noaa.gov/action/final-rule-prohibit-swimming-and-approaching-hawaiian-spinner-dolphins' },
                { label: 'Hawaiʻi DLNR Division of Aquatic Resources: fishing regulations (2024)', url: 'https://dlnr.hawaii.gov/dar/files/2024/05/fishing_regs_May_2024.pdf' }]
    },
    anuenue: {
      title: 'Ānuenue: rainbows', sub: 'v3.0.2 · why Hawaiʻi has so many',
      paras: [
        'Ānuenue means rainbow. A rainbow needs drops of water in the air in front of you and the sun behind you. Sunlight bends and bounces inside each drop and comes back out split into colours, about 42 degrees from the point straight opposite the sun.',
        'That is why rainbows show up in the morning and late afternoon, when the sun is low. Look away from the sun, toward the rain.',
        'A double rainbow happens when the light bounces twice inside the drops. The second bow is fainter, sits above the first, and its colours are in the opposite order.',
        'Hawaiʻi has so many because the trade winds bring quick showers with clear sky in between, the mountains lift the wet air into rain while the sun shines nearby, and the air is very clean. Hawaiian has names for different kinds, like ānuenue kau pō, a rainbow by moonlight.'
      ],
      sources: [{ label: 'NOAA SciJinks: How does a rainbow form?', url: 'https://scijinks.gov/rainbow' },
                { label: 'University of Hawaiʻi News: Hawaiʻi is the best place on Earth for rainbows (2021)', url: 'https://www.hawaii.edu/news/2021/03/12/best-rainbows-on-earth-hawaii/' },
                { label: 'Businger, The Best Rainbows on Earth (Bulletin of the AMS, 2021)', url: 'https://www.soest.hawaii.edu/met/Faculty/businger/PDF/The Best Rainbows on Earth.pdf' },
                { label: 'Wehewehe Wikiwiki: ānuenue, rainbow', url: 'https://wehe.hilo.hawaii.edu/?q=rainbow&l' }]
    },
    ai: {
      title: 'ʻAi: food from the land', sub: 'v3.0 · niu, the māla and laulau',
      paras: [
        'Pōloli means hungry. In the game, ʻAi is how full you are: it drops with time and work, and food fills it up again. Nothing bad happens; you just slow down.',
        'Niu, the coconut palm, came to Hawaiʻi on the voyaging canoes. A young green niu holds up to a quart of drinking water, and the soft meat is eaten too.',
        'Kalo (taro) was the main food of the Hawaiian people, and its leaves are cooked as greens. ʻUala (sweet potato) grows in poor soil with little rain. Maiʻa (banana) came on the canoes as well.',
        'Laulau is meat or fish wrapped in taro leaves and then kī (ti) leaves. It was traditionally cooked in an imu, an underground oven.'
      ],
      sources: [{ label: 'Wehewehe Wikiwiki (Pukui-Elbert): pōloli, hungry', url: 'https://wehe.hilo.hawaii.edu/?q=hungry&l' },
                { label: 'Canoe Plants of Ancient Hawaiʻi: Niu', url: 'http://www.canoeplants.com/niu.html' },
                { label: 'Canoe Plants of Ancient Hawaiʻi: Kalo', url: 'http://www.canoeplants.com/kalo.html' },
                { label: 'Canoe Plants of Ancient Hawaiʻi: ʻUala', url: 'http://www.canoeplants.com/uala.html' },
                { label: 'Canoe Plants of Ancient Hawaiʻi: Maiʻa', url: 'http://www.canoeplants.com/maia.html' },
                { label: 'Canoe Plants of Ancient Hawaiʻi: Kī (ti leaves wrap laulau)', url: 'http://www.canoeplants.com/ki.html' },
                { label: 'Wikipedia: Native Hawaiian cuisine (laulau, imu)', url: 'https://en.wikipedia.org/wiki/Native_Hawaiian_cuisine' }]
    },
    ulu: {
      title: 'Native seedlings, region by region', sub: 'Chapter 6 · what we plant and why',
      paras: [
        'Puna · ʻōhiʻa lehua: endemic to Hawaiʻi, one of its most common trees, and the first native tree to grow on young lava.',
        'Hilo · māmaki: an endemic shrub, and one of the best native plants for the Pulelehua, the Kamehameha butterfly.',
        'Honokaʻa · koa: endemic and the largest native tree in the islands. Hawaiians built ocean-going canoes from koa.',
        'Volcano · hāpuʻu: the Hawaiian tree fern. The rain forest at Kīlauea is mostly hāpuʻu and ʻōhiʻa.',
        'Ka Lae · ʻaʻaliʻi: a shrub for dry, windy, sunny places where few other plants survive. The people of Kaʻū said: "He ʻaʻaliʻi au; ʻaʻohe makani e hina ai." I am an ʻaʻaliʻi; no wind can push me over.'
      ],
      sources: [{ label: 'USGS Volcano Watch: Lava-loving ʻōhiʻa lehua', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-lava-loving-ohia-lehua-pioneer-plant-peril' },
                { label: 'UH Native Plants Hawaiʻi: māmaki (Pipturus albidus)', url: 'https://nativeplants.hawaii.edu/plants/pipturus-albidus/' },
                { label: 'DLNR Division of Forestry and Wildlife: Big Tree, koa', url: 'https://dlnr.hawaii.gov/forestry/info/big-tree/koa/' },
                { label: 'USGS: the rain forest at Kīlauea (hāpuʻu and ʻōhiʻa)', url: 'https://www.usgs.gov/media/images/hawaii-volcanoes-rainforest-kilauea' },
                { label: 'UH Native Plants Hawaiʻi: ʻaʻaliʻi (Dodonaea viscosa)', url: 'https://nativeplants.hawaii.edu/plants/dodonaea-viscosa/' }]
    },
    paeaina: {
      title: 'Ko Hawaiʻi Pae ʻĀina', sub: 'The island chain · geography and science',
      img: 'map', credit: 'Map: Ko Hawaiʻi Pae ʻĀina, the Hawaiian Archipelago (KHPA collection).',
      paras: [
        'The Hawaiian Archipelago runs northwest from Hawaiʻi Island to Hōlanikū (Kure Atoll), more than 2,400 km (1,500 miles).',
        'Every island in it began as a volcano over the same hot spot. The Pacific Plate carries each volcano away to the west-northwest like a conveyor belt, so the islands get older the farther they are from Hawaiʻi Island. With the Emperor Seamounts, the chain is more than 125 volcanoes long.',
        'The northwestern islands and the ocean around them are Papahānaumokuākea. The name honors Papahānaumoku (Earth mother) and Wākea (sky father). In January 2025 NOAA announced it as a national marine sanctuary of 582,570 square miles, about two times the size of Texas.',
        'Find them on the map: Nihoa, Mokumanamana, Lalo, ʻŌnūnui and ʻŌnūiki, Kamokuokamohoaliʻi, Kamole, Kapou, Manawai, Kuaihelani and Hōlanikū.'
      ],
      sources: [{ label: 'NOAA Sanctuaries: Papahānaumokuākea National Marine Sanctuary (2025)', url: 'https://sanctuaries.noaa.gov/news/2025/noaa-announces-papahanaumokuakea-national-marine-sanctuary.html' },
                { label: 'USGS Volcano Watch: Island of Hawaiʻi sits at the end of a long, old chain of 125 volcanoes', url: 'https://www.usgs.gov/news/volcano-watch-island-hawaii-sits-end-long-old-chain-125-volcanoes' }]
    },
    silver: {
      title: 'Silver coins of the Kingdom', sub: 'Kalākaua coinage, 1883',
      paras: [
        'In 1883 the Kingdom of Hawaiʻi issued silver coins with King Kalākaua on the front: the ʻumi keneta (dime), hapahā (quarter), hapalua (half dollar) and akahi dala (one dollar).',
        'They carry the motto "Ua Mau ke Ea o ka ʻĀina i ka Pono." They were struck at the San Francisco Mint in 1883 and 1884, and all are dated 1883.',
        'In the game, the kupuna pay in silver coins, and silver buys merch at the Emporium. Game coins have no real value.'
      ],
      sources: [{ label: 'Wikipedia: Kalākaua coinage', url: 'https://en.wikipedia.org/wiki/Kal%C4%81kaua_coinage' }]
    },
    birds: {
      title: 'Native forest birds', sub: 'Manu of the Hawaiʻi Island forest',
      paras: [
        'The Hawaiʻi ʻamakihi, a yellow-green honeycreeper, is one of the most common native forest birds and is sometimes found below 3,500 ft, where most native birds cannot survive the mosquitoes that carry avian malaria and avian pox.',
        'ʻApapane, bright red with black wings, are the most abundant Hawaiian honeycreeper. ʻIʻiwi live only in forests above about 4,500 ft, and ʻōmaʻo, the Hawaiian thrush, only on Hawaiʻi Island in rain forests above 3,000 ft.',
        'Some are gone. The Hawaiʻi ʻōʻō was last recorded on the slopes of Mauna Loa in 1934, and the last Kauaʻi ʻōʻō was recorded in 1987. Their songs live on in recordings and in mele.',
        'In the game, ʻamakihi return to Puna as you clear albizia and plant natives (the lowlands), and ʻapapane sing up at the volcano. The songs are made in the browser, not recordings.'
      ],
      sources: [
        { label: 'NPS Pacific Island Network: native Hawaiian forest birds of Hawaiʻi Volcanoes National Park', url: 'https://home.nps.gov/im/pacn/havo-native-birds.htm' },
        { label: 'Hawaiʻi Public Radio, Manu Minute: the last Kauaʻi ʻōʻō (Dec 16, 2020)', url: 'https://www.hawaiipublicradio.org/podcast/manu-minute/2020-12-16/manu-minute-the-last-kauaˊi-ˊoˊo' }
      ]
    },
    coqui: {
      title: 'Coquí frogs', sub: 'Eleutherodactylus coqui, from Puerto Rico',
      paras: [
        'Coquí are native to Puerto Rico. They were accidentally brought to Hawaiʻi hidden in plants, around or before 1988.',
        'The males call "ko-KEE" from dusk until dawn, up to 95 decibels, about as loud as a motorcycle engine. In Hawaiʻi they can reach up to 91,000 frogs per hectare.',
        'They eat huge numbers of insects, from the forest floor to the treetops, including insects that pollinate plants, and they upset the balance of native ecosystems.',
        'Control: citric acid is the only product labeled for coquí in Hawaiʻi; people also catch them by hand at night, and PVC pipe traps use their nesting habits. On Hawaiʻi Island the state asks people to control them on their own property; on other islands, report them at 643pest.org.',
        'In the game you catch coquí by hand, the way volunteer crews do. Coquí Patrol is a game, not instructions.'
      ],
      sources: [ { label: 'Hawaiʻi Invasive Species Council (DLNR): coquí frog', url: 'https://dlnr.hawaii.gov/hisc/coqui-frog/' } ]
    },
    pig: {
      title: 'Feral pigs', sub: 'Pigs in Hawaiʻi\'s forests, parks and yards',
      paras: [
        'Pigs were one of the first animals people brought to Hawaiʻi. Captain Cook brought European pigs in 1778, and today feral pigs live across the islands, mostly in wet forests.',
        'They eat native and invasive plants, root up the ground, and push over native tree ferns to eat the inside. The pools of standing water left behind breed invasive mosquitoes, which carry avian malaria, a disease devastating native birds.',
        'Fencing them out of forests costs upwards of $35,000 a mile. On Hawaiʻi Island most of the county\'s 270 park facilities have had feral pig damage (Hawaiʻi Public Radio, 2022).',
        'Pigs also have a deep place in Hawaiian culture, and hunting them is a long tradition in the islands. In the game the pigs come out at night, and you only shoo them away from your seedlings.'
      ],
      sources: [
        { label: 'Hawaiʻi Volcanoes National Park: invasive animals', url: 'https://www.nps.gov/havo/learn/nature/invasive-animals.htm' },
        { label: 'Hawaiʻi Public Radio, March 29, 2022: feral pig damage to Hawaiʻi Island parks and backyards', url: 'https://www.hawaiipublicradio.org/local-news/2022-03-29/frequent-feral-pig-damage-to-hawaii-island-parks-and-backyards-is-a-costly-nuisance' }
      ]
    },
    eruption: {
      title: 'Kīlauea erupts in episodes', sub: 'The summit eruption that began in 2024',
      paras: [
        'Kīlauea\'s current summit eruption began on December 23, 2024, inside Kaluapele, the summit caldera, in Halemaʻumaʻu crater. It comes in episodes: bursts of lava fountaining with pauses between them.',
        'On June 1, 2026, episode 48 set a record: more fountaining episodes than any one Kīlauea eruption before it, passing the 47 episodes of Puʻuʻōʻō from 1983 to 1986. Its fountains reached about 200 m (650 ft) and lasted about nine hours.',
        'In episode 54, on August 25, 2026, fountains reached about 150 m (500 ft) and the plume rose to about 5,200 m (17,000 ft) above sea level. Tephra, the lava fragments thrown out, has built a hill on the west rim, downwind of the fountains.',
        'Visitors watch from places such as Uēkahuna bluff in Hawaiʻi Volcanoes National Park. Gas and falling tephra are hazards: follow the park and USGS Hawaiian Volcano Observatory updates.',
        'In the game, the eruption is set off by your win at Honoliʻi. That is a story trigger only. The fountains are scaled down and the timing is shortened.'
      ],
      sources: [
        { label: 'USGS HVO: photo and video chronology, Kīlauea summit episode 54', url: 'https://www.usgs.gov/observatories/hvo/news/photo-video-chronology-kilauea-summit-episode-54' },
        { label: 'USGS HVO: photo and video chronology, episode 48, a new record', url: 'https://www.usgs.gov/observatories/hvo/news/photo-video-chronology-episode-48-kilauea-summit-a-new-record' }
      ]
    },
    hookupu: {
      title: 'Hoʻokupu', sub: 'Offerings at Kīlauea',
      paras: [
        'Hoʻokupu is a Native Hawaiian practice. Kumu hula Huihui Kanahele-Mossman describes it as more than an offering of thanks: an intimate practice of creating growth and recognition between a person and a place.',
        'She suggests that people who do not know the cultural protocols of hoʻokupu should not do it.',
        'Fitting offerings come from the place and take effort to make, such as a hula from experienced dancers or an original mele. They can be as simple as a lei or a plant.',
        'At Kīlauea, rangers have removed offerings such as food, plastic-wrapped flowers and burning incense. They harm the land and can attract or bring in invasive species like fire ants and rats. The park asks visitors to respect Native Hawaiian culture and the land, and to leave nothing behind.',
        'In the game, Mariell and Mahi lead the hoʻokupu: a hula and a lei of lāʻī (ti leaves). It is a story scene, not instructions; in real life, follow the park and cultural practitioners.'
      ],
      sources: [
        { label: 'Hawaiʻi Volcanoes National Park news release: Hoʻokupu (April 5, 2023)', url: 'https://www.nps.gov/havo/learn/news/20230405-nr-hookupu.htm' },
        { label: 'Kauaʻi Now, March 22, 2024: rangers raise concerns over non-traditional offerings', url: 'https://kauainownews.com/2024/03/22/park-rangers-raise-concerns-over-non-traditional-offerings-left-at-kilauea-summit-on-big-island/' }
      ]
    },
    iolani: {
      title: 'ʻIolani Palace', sub: 'Honolulu, Oʻahu',
      paras: [
        'King David Kalākaua commissioned ʻIolani Palace. Its cornerstone was laid on December 31, 1879, and it was completed in November 1882, in a style described as American Florentine.',
        'It was the home of the Hawaiian monarchs, Kalākaua and Queen Liliʻuokalani, from 1882 until the overthrow of the monarchy in 1893.',
        'Electric lighting was installed in 1886, before the White House had it, along with indoor plumbing and a telephone system.',
        'On the grounds, the Coronation Pavilion is where Kalākaua held his coronation in 1883, and the ʻIolani Barracks housed the Royal Guard. Today the palace is a living museum.',
        'In the game the flight is a bonus scene and the palace is a simplified model.'
      ],
      sources: [{ label: "America's State Parks: ʻIolani Palace State Monument", url: 'https://www.americasstateparks.org/state-park/%CA%BBiolani-palace-state-monument/' }]
    },
    mongoose: {
      title: 'Mongoose', sub: 'An invasive predator in Hawaiʻi',
      paras: [
        'Sugar growers brought mongoose to Hawaiʻi in 1883 to control rats in the cane fields. It was not a scientific biological control effort, and the mongoose did not stay in the cane fields.',
        'Today they live on Hawaiʻi Island, Oʻahu, Maui and Molokaʻi. There are no known populations on Lānaʻi or Kauaʻi, and sightings there should be reported to 643pest.org.',
        'Mongoose are active during the day and sleep in dens at night. They eat birds, eggs, small mammals, reptiles, insects and fruit.',
        'They prey on the eggs and hatchlings of native ground-nesting birds, including the nēnē, and of endangered sea turtles. On farms they can break into chicken coops.',
        'In the game Rooster only chases them off, and Mamacita and her rainbow eggs are fiction.'
      ],
      sources: [
        { label: 'Hawaiʻi Invasive Species Council: Mongoose', url: 'https://dlnr.hawaii.gov/hisc/?p=10894' },
        { label: 'Maui Invasive Species Committee: Mongoose', url: 'https://mauiinvasive.org/pests/mongoose/' },
        { label: 'Bishop Museum, Hawaii Biological Survey: Small Indian mongoose', url: 'https://hbs.bishopmuseum.org/good-bad/mongoose.html' }
      ]
    },
    albizia: {
      title: 'Albizia', sub: 'Falcataria moluccana',
      paras: [
        'Albizia was brought to Hawaiʻi from the Moluccan Islands of Indonesia more than 100 years ago to hold eroding slopes. It grows fast, and its dense canopy shades out native seedlings.',
        'Its brittle limbs can break in heavy rain and wind, sometimes in gusts as low as 35 mph. When Tropical Storm Iselle hit in 2014, falling albizia crushed homes and trapped people.',
        'Pull seedlings and saplings by hand before their roots take hold. Big trees near homes, roads or power lines are a job for a certified arborist.',
        'In the game, each sapling you pull earns Kanaka Coin and counts toward the honu at Honokaʻa. Those are game rewards, not ecology.'
      ],
      sources: [{ label: 'Big Island Invasive Species Committee: Albizia', url: 'https://www.biisc.org/plant/albizia' }]
    },
    crb: {
      title: 'Coconut rhinoceros beetle', sub: 'CRB · Oryctes rhinoceros',
      paras: [
        'Adult coconut rhinoceros beetles are black, about 2 inches long, with one horn. They bore into the center of a palm\'s crown to feed on sap, cutting the young fronds, which later open with V-shaped cuts. They threaten Hawaiʻi Island\'s historic coconut groves.',
        'They breed in mulch, compost, soil products and plant waste. Moving infested material spreads them.',
        'The adult beetles are nocturnal, so you rarely see one flying in the daytime. In the game, Palm Guard at night is harder.',
        'On Hawaiʻi Island, CRB has been found in Waikōloa, in Kona and in Hilo, including at Hilo International Airport in July 2026.',
        'What you can do: check compost and mulch, skip soil products with torn bags, take green waste to a county green waste facility, and report beetles, grubs or palm damage at 643pest.org or crbhawaii.org.',
        'In the game the beetles are giant, they fight back, and they are placed at Kaimū for play. That is fiction: it does not mean CRB has been found at Kaimū.'
      ],
      sources: [
        { label: 'Honolulu Star-Advertiser, July 11, 2026: CRB found at Hilo airport', url: 'https://www.staradvertiser.com/2026/07/11/hawaii-news/invasive-coconut-rhinoceros-beetle-found-at-hilo-airport/' },
        { label: 'Hawaiʻi Department of Agriculture, January 9, 2014: how CRB damages palms', url: 'https://dab.hawaii.gov/?p=2348' },
        { label: 'CRB Hawaiʻi', url: 'https://crbhawaii.org' },
        { label: 'Big Island Invasive Species Committee: coconut rhinoceros beetle', url: 'https://www.biisc.org/pest/crb/' },
        { label: 'Report a pest: 643pest.org', url: 'https://643pest.org' }
      ]
    }
  }
};
