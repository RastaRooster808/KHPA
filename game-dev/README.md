# Explore the ʻĀina: Puna, Hilo, Honokaʻa, Kīlauea and Ka Lae Prototype (v3.0, Chapters 1 to 6)

A browser-playable Puna stewardship prototype for KHPA.io 2.0, with a Pāʻani Mele rhythm mini-game.

## Files and where they go on KHPA.io

| File | Put it at | Purpose |
|---|---|---|
| `explore.html` | site root (next to `index.html`, `registration.html`) | "Explore the ʻĀina" entry page. Loads no game assets. |
| `game/puna.html` | `/game/puna.html` | The game page |
| `game/puna.js` | `/game/puna.js` | Game logic |
| `game/iziah-data.js`, `game/iziah.js` | `/game/` | Iziah, the playable character. Generated from the Iziah blockout spec, with idle, walk, run and kneel-to-gather animations. |
| `game/archive-links.js` | `/game/` | KHPA archive records for the Reading Room. Generated from `khpa-archive/archive/manifest.json` by `tools/build_game_links.py`. |
| `game/history-markers.js` | `/game/` | History markers: decrees and events in Puna, Hilo, Honokaʻa and Kīlauea, each with its sources. Edit text, sources and positions here. |
| `game/story.js` | `/game/` | **Chapter 1 story**: dialogue, cutscenes, characters, objectives. Edit this file to change the story. |
| `game/kula-mele.js` | `/game/` | Kula Mele: the ipu heke lesson (Aʻo Ipu) and the ipu games (Pāʻani Mele, Hoʻopili). Used by the game and by `kula-mele.html`. Stroke labels are in `STROKES` at the top. |
| `game/chicken-run.js` | `/game/` | **Dramalani Chicken Run** (Honokaʻa): Mamacita's chicken run game. Settings live in `story.js` → `chickenRun`. |
| `game/honolii-surf.js` | `/game/` | **Honoliʻi Surf**: the surf game with three sets and a final heat against Sushi. Settings live in `story.js` → `surf`. |
| `game/crew-lab.js`, `game/crew-net.js` | `/game/` | Crew Lab settings (v2.1) and **crew rooms** online (v2.3, Supabase Realtime). |
| `game/coqui-patrol.js`, `game/kins-lei.js` | `/game/` | Coquí Patrol (v1.8) and **Kins Lei Keiki Gymnastics** (v2.3). |
| `game/area-music.js` | `/game/` | **Area music** (v2.5): an original loop for each area, the Kaimū market band and the drum circle, made in the browser (no audio files). |
| `game/reef-snorkel.js`, `game/moa-battle.js` | `/game/` | **Ka Lae Reef Snorkel** and **Moa Battles** (v2.5). Settings live in `story.js` → `v25`. |
| `game/art.js` | `/game/` | **KHPA artwork** (v2.7): the Kingdom coat of arms, the KHPA seal, the Ko Hawaiʻi Pae ʻĀina island-chain map and the two Golden Shot labels, compressed to WebP (about 140 KB). Alt text for each image is in the file. |
| `kula-mele.html` | site root | Kula Mele games on their own page, for the site's Emporium. Add a link to it from `emporium.html`. |
| `game/vendor/three.min.js` | `/game/vendor/` (**add this file**) | 3D engine, self-hosted. See below. |
| `assets/khpa-logo.png` | `/assets/` | Seal in the page header (copied from the project files) |
| `survey.html` | site root | Playtest survey. Answers go to info@rastarooster.com. Linked from `explore.html` and the game's Feedback and completion buttons. |

**Add a homepage link:** put `<a href="explore.html">Explore the ʻĀina</a>` in the main nav and in a homepage button.

**Three.js:** download `three.min.js` r128 from https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js (MIT licence) and save it as `game/vendor/three.min.js`. Until that file is added, the game falls back to the public CDN automatically, so it still works online.

The website stays independent: if `/game/` is removed or broken, every other page still works.

## Chapter 1 · Ka Huakaʻi (story)

1. **Intro scene.** Iziah arrives in Puna.
2. **KHPA Reading Room (Puna).** Read any 2 of 5 documents from the KHPA archive. Leaving the room plays a scene with the Archivist.
3. **Kaimū, Kalapana.** On the 1990 lava coast, with a new black sand beach, coconut palms and a thatched hale. The kupuna (wise man) sends Iziah to Faith on Puna St.
4. **Puna St.** Faith sends Iziah to Hilo to find the KHPA Office on Keawe St. The Highway 130 gate opens.
5. **Hilo (new area).** A travel scene, then an arrival scene over Hilo Bay. Hilo has the Bayfront, Keawe St, the Wailuku River bridge, Mokuola with its footbridge, Banyan Drive, Mauna Kea and Mauna Loa on the horizon, and a bus stop back to Puna.
6. **Golden Shot Bar, Hilo Bayfront.** Walking up, JAH Run welcomes Iziah to the Kingdom and points to the office one block up.
7. **KHPA Office, 159 Keawe St.** End of Chapter 1 (+50 KC). Chapter 2 starts here.

The gold objective panel, the gold beam in the world and the gold ring on the minimap always point to the next step.

**Cutscenes** play at every story step. They use a letterbox frame, title cards, dialogue, camera moves and fades. Tap, click or press Space to continue; press Esc or the Skip button to skip. Every scene is tagged "Iziah's story · fiction". Documents in the Reading Room and on the markers carry their archive sources.

### Adding or changing cutscenes

Everything is in `game/story.js`, and the format is described at the top of that file. A scene is a list of shots:

```js
{ cam: { at: 'kaimu', from: [16, 8, 24], to: [10, 5, 16], look: [0, 2, 0], dur: 3.5 }, title: 'Kaimū', sub: 'Kalapana', wait: 2.6 },
{ cam: { at: 'npc', from: [1.4, 2.6, 6.8], to: [1.1, 2.4, 5.4], look: [0, 2.1, 0], dur: 2.5 }, who: 'Kupuna', text: 'Aloha…' },
```

- **Camera anchors:** places (`hub` = the Trading Post, `readingRoom`, `emporium`, `kaimu`, `karas`, `punaSt`, `faithHouse`, `hiloRoad`, `hiloBay`, `goldenBar`, `hiloOffice`, `hiloBus`, `mokuola`), `player`, `npc` (the person being spoken to) and `convo` (a side view of both).
- **Actions:** `unlockHilo`, `toHilo`, `toPuna`, `chapterComplete`.
- **New characters:** add them under `npcs`, with their clothing and hair colours.
- **New story steps:** a new chapter needs a few lines in `talk()` in `puna.js`. That is the only code change.

## v1.0: what is new

### Chapter 2 · Ka Nalu

At the end of Chapter 1 (the KHPA Office), Rooster passes on word: manō are in the lineup at Honoliʻi and the water is closed. The chapter has four steps:

1. **Pull every albizia sapling in Puna (14).** The manō move on, and a short scene shows Honoliʻi opening. The gold beam points to the nearest sapling.
2. **Surf Honoliʻi.** Clear Set 1, Set 2 and Set 3, then outscore Sushi in the final heat.
3. **Take the Highway 11 bus to the volcano.** The stop is in Hilo and opens once you win the final.
4. **Bring a hoʻokupu to the Kīlauea overlook.** If you arrive without one, Rooster explains, and the objective takes you back to build the hula studio and join its ceremony first. Offering the hoʻokupu completes Chapter 2: +75 KC and trust +10.

Saves at the end of Chapter 1 carry straight into Chapter 2. The manō are a game rule linking care for the land to the ocean opening up. They are never fought: Rooster says manō are ʻaumakua for many families, and they swim back out to deep water.

### Rooster (companion)

- Rooster follows Iziah everywhere.
- **H** (or the **Hint** button) asks for a hint. The first hint is about the current objective; ask again within a few seconds for a tip.
- He speaks up on his own when you:
  - reach a new area
  - first see the manō
  - start a Palm Guard fight
  - first see a beetle about to dive
  - seem stuck for over a minute
- In Palm Guard he flies up and pecks beetles within about 4.5 m of the ground. Pecks come every 2.5 s on Easy, 3.5 s on Normal and 4.5 s on Hard.
- In Honoliʻi Surf he rides on the board and calls out hazards before they arrive.
- Tips can be turned off in the Bag. All his lines are in `story.js` → `rooster`.

### Savy Studio (Puna St): wardrobe and power-up clothing

Six outfits, each with its own colours and headwear (ʻipu helmet, tam, cap or none). The power-up works while you wear the outfit.

| Outfit | KC | Power-up |
|---|---|---|
| Iziah Classic | free | none |
| Rasta Rooster Tee | 40 | run 15% faster |
| Mālama Work Kit | 35 | pull, collect and plant 50% faster |
| Palm Guard Kit | 40 | swat beetles from 0.8 m farther |
| Honoliʻi Rash Guard | 45 | +1 surfboard in Honoliʻi Surf |
| Lava Runner | 35 | jump 25% higher |

These are sample looks; swap in real Savy Studio pieces in `story.js` → `studio`.

### Master Mason's mill (Highway 130)

- Talk to Master Mason once. After that, any big albizia by the road shows "call Master Mason". A scene follows: he drops the tree away from the road and mills it, and you get **6 lumber**. The tree leaves a stump and no longer blocks the way.
- Taking down every big albizia (6 in the current map) pays +25 KC and trust +10.
- At the mill:
  - sell lumber for 3 KC a board
  - have him shape an **albizia surfboard** (10 lumber, +1 surfboard in Honoliʻi Surf)

### Mariell and Mahi's hula studio (by the beach)

1. Meet Mariell and Mahi at the staked-out lot on the Puna coast, north of KaRas.
2. Bring **24 lumber** and hold F at the lot. A scene shows the studio going up: a wooden floor, posts and a roof, open to the ocean.
3. **The studio opens: community trust +30 and +40 KC.** The class then dances there, and you can stop by to watch.

### Hula ceremony and the hoʻokupu at Kīlauea

**The ceremony.** Once the studio is open, Mariell and Mahi have a gold "!". Talk to them, or hold F at the studio, to join the hula ceremony:
- Iziah dances with the class.
- Iziah receives a **lei poʻo of lāʻī** (a crown of ti leaves) and a **kukui nut lei**. Both show on Iziah.

**The offering.** At the Kīlauea overlook, hold F to offer the hoʻokupu. Mariell and Mahi come up for it:
- Mariell asks permission and they come with aloha.
- All three dance a hula at the rail, facing Halemaʻumaʻu, and Iziah lays down the lāʻī lei.
- The scene ends with a moment of quiet.

This gives community trust +10, then the end of Chapter 2. A **Hoʻokupu field note** opens with its sources and stays in the Bag. The offering pays no Kanaka Coin, on purpose.

**Why it's built this way** (please review with cultural practitioners):
- Hawaiʻi Volcanoes National Park asks visitors to respect Native Hawaiian culture and leave nothing behind. Rangers have removed food, plastic-wrapped flowers and incense, which harm the land and attract invasive pests.
- A kumu hula quoted by the park says people who don't know hoʻokupu protocol shouldn't do it, and that fitting offerings come from the place and take effort, such as a hula or a lei.
- So in the game:
  - Mariell and Mahi lead the offering.
  - The hoʻokupu is their hula and the lāʻī lei.
  - The kukui nut lei (the jewelry) stays with Iziah instead of being left at the crater.

### Honoliʻi Surf (`honolii-surf.js`)

A 2D surf game in its own window. It runs on iPad and needs no extra libraries.

**Controls:**
- Up and Down move you on the wave face: W/S, the arrow keys, the on-screen buttons, or touching the top or bottom half of the wave.
- Trick (Space) launches an air near the lip, with a 3 s cooldown.

**Staying up:**
- The pocket (the middle of the face) is the fast line, and pumping up and down adds speed.
- Sit on the flats and the whitewater catches you; hang on the lip too long and it pitches you.
- Hazards come one at a time, so there is always a line through: rocks low, albizia driftwood, drop-in surfers, and lip sections throwing overhead.

**Sets and the boss:**
- Sets last 40, 45 and 50 s.
- **The final is a 60 s heat against Sushi**, a rival surfer, replacing the Nalu Nui boss. Sushi's score climbs live as Sushi catches waves further out, and you win if your score is higher at the buzzer.
- In the final a wipeout costs 60 points instead of a board, so the heat always runs to the end. Rooster calls the score with 40, 25 and 10 s left.
- Sushi's score to beat is about 550 on Easy, 750 on Normal and 1,100 on Hard (it varies a few percent each heat); change it in `story.js` → `surf` → `rival.score`.
- Easy, Normal and Hard change the speed, how often hazards come, how long the lip lets you hang, and your boards (Hard has 2).

**Rewards:** first clears pay 15, 20 and 25 KC, and 60 KC for winning the final, plus any coins you grab. Winning the final opens Highway 11.

Balance was checked with a scripted rider:
- Sets 1 to 3 on Normal: cleared.
- Final vs Sushi, over 8 heats each with simulated riders:

  | Rider | Easy | Normal | Hard |
  |---|---|---|---|
  | Sloppy (slow to react) | wins every time | wins every time, about 1,060 to Sushi's 760 | about 7 in 8 |
  | Careful | wins every time | wins every time | about 6 in 8 |
  | Goes for airs | wins every time | wins every time | wins every time |
  | Does nothing | usually loses | loses | loses |
- Hard: often lost.

### Kīlauea (new area)

The area is stylised and not to scale. It includes:
- a caldera with Halemaʻumaʻu glowing inside
- a railing all the way round the rim; you cannot walk into the caldera
- the rim trail, steam vents, and ʻōhiʻa forest with red lehua blossoms
- the overlook and a bus back to Hilo

It has two history markers, each with its sources:
- **Halemaʻumaʻu, home of Pele**, from the NPS. It explains Pele's home in Hawaiian tradition and the custom of asking permission, and notes that oral accounts vary.
- **The 2018 summit collapse**, from USGS. The caldera deepened by more than 500 m, and a water lake formed and was boiled off by the eruption of December 20, 2020.

The crater glow is a game effect; the marker notes that real activity comes and goes.

## Power-ups: KaRas Freshly Baked and the Golden Shot Bar

- **KaRas Freshly Baked** is a bake stand at Black Sands, on the road from the Trading Post down to Kaimū.
- **The Golden Shot Bar** is on the Hilo Bayfront, run by JAH Run. Talk to him after his welcome to order.

Buying an item with Kanaka Coin puts it in the **Bag** (B key or the Bag button). You can use it right away or later. Effects:

| Effect | What it does |
|---|---|
| Speed | Run 50% faster |
| Jump | Jump about 55% higher |
| Quick hands | Pull weeds, collect and plant twice as fast |
| Golden | Faster running and higher jumps together |
| Share Box | Community trust +10 right away |

Active power-ups show as gold chips under your coins. **The menus in `game/story.js` (`shops`) are samples.** Replace the names, prices and descriptions with the real KaRas and Golden Shots menus; the effects stay game-only.

## Albizia (replaces the placeholder invasive plants)

- **Saplings.** The 14 plants to pull in Puna are now young albizia (*Falcataria moluccana*), with pale trunks and flat umbrella crowns. Pulling 5 still counts toward Mālama ʻĀina and the honu. Old saves carry over.
- **Full-grown trees.** About seven big albizia stand beside the Puna roads. They can't be pulled: the prompt says trees that size near homes, roads and power lines are a job for a certified arborist.
- **Field note.** The first sapling you pull opens a short field note with the facts and its source (BIISC). Notes stay in the Bag.
- The HUD bar "Invasive pressure" is now "Albizia spread".

## Palm Guard: coconut rhinoceros beetles at Kaimū

**Starting a fight.** At the Palm Guard post by the Kaimū palms (orange dot on the map), hold F or Act and choose a level. Beetles come out of a green waste pile and fly to the coconut palms, then bore into the crowns, which turn brown as the palms lose health.

**Fighting.**
- Press F or tap Act near a beetle to swat it. Holding the key keeps swatting.
- Jump to reach high beetles.
- A beetle that hovers and flashes red is about to dive at you. Dodge it, or swat it as it comes.
- During the fight, a panel replaces the Stewardship Index. It shows beetles left, palms standing, palm health and ola (Iziah's health).

**Ending a fight.**
- **Win:** defeat every beetle. The first win at each level pays its reward plus 2 KC per palm saved, and +5 trust. Replays pay 5 KC. The kupuna then asks you to bag the green waste pile.
- **Bag the pile:** hold F at the pile. This pays +5 KC the first time and opens the CRB field note, with sources and how to report the real beetle.
- **Lose:** run out of ola, or lose every palm. You are sent back to the post to try again.
- **Leave:** walk away from Kaimū and the fight stops.

**Difficulty.** All numbers live in `story.js` → `palmGuard.levels`, so you can rebalance without touching game code.

| Level | Beetles | Swats each | Dives at you | Ola | First win |
|---|---|---|---|---|---|
| Easy | 3, slow | 2 | Never | Not used | +20 KC |
| Normal | 5 | 3 | Sometimes, one at a time | 5 | +35 KC |
| Hard | 6, fast and higher, plus an alpha beetle (10 swats, not stunned) | 3 | Often, two at a time | 3 | +60 KC |

The beetles are giant and fight back for play, and they are placed at Kaimū for the game. The field note says plainly that this does not mean CRB has been found at Kaimū.

## History markers: decrees and events in each area

Each area has history markers that tell what happened there, with sources on every marker. Gold markers are royal decrees and orders; blue are events and places. Hold F (or Act) at a marker to read it. Its "Read the main source" button opens the first source.

| Area | Marker | Kind | Sources |
|---|---|---|---|
| Puna (Hwy 130, north) | Kānāwai Māmalahoe, the Law of the Splintered Paddle (incident in Puna; proclaimed 1797), with the law's text | Royal decree | Wikipedia; Kamehameha Festival |
| Puna (Kaimū) | Kalapana and Kaimū Bay, 1990 | Event | USGS Hawaiian Volcano Observatory |
| Puna (lava field) | The lower Puna eruption, 2018 | Event | Wikipedia |
| Hilo (Moku Ola) | Moku Ola, puʻuhonua; Hilo as Kamehameha's first seat of government | Puʻuhonua | Kamehameha Festival |
| Hilo (Bayfront, west) | The Peleleu fleet, 1796 to 1801 | Royal order | HMdb marker; Images of Old Hawaiʻi; Wikipedia |
| Hilo (above Keawe St) | 1881 Mauna Loa flow and Princess Ruth Keʻelikōlani | Event | National Park Service |
| Hilo (Bayfront, east) | Tsunami, 1946 and 1960 | Event | Hawaii Magazine |
| Honokaʻa (lookout) | Kepūwahaʻulaʻula, the Battle of the Red-Mouthed Gun, 1791 | Battle | Images of Old Hawaiʻi |
| Honokaʻa (Māmane St) | Sugar on the Hāmākua Coast, 1876 to 1994 | Event | Lyman Museum; Wikipedia |
| Honokaʻa (theatre) | Honokaʻa People's Theatre, 1930 | Place | Historic Hawaiʻi Foundation; Wikipedia |
| Honokaʻa (lookout) | Laupāhoehoe, April 1, 1946 | Event | Hawaii Magazine |

Notes:
- Where accounts differ, the marker says so: peleleu canoe counts, the outcome of the 1791 battle, and Princess Ruth's offering ("some Hawaiians believed").
- Checked and left out: Kalaniʻōpuʻu named his heirs at Waioahukini in Kaʻū, not at Waipiʻo.
- Puna keeps the save ids `mk0` to `mk2`, so markers already read still count.
- To add a marker, copy an entry in `history-markers.js` and give it a new id.

## Unlocks: honu at Honokaʻa, surfers at Honoliʻi

- **Honokaʻa (new area).** Take the Highway 19 bus from Hilo, from the stop next to the Puna bus. The area has:
  - Māmane St with plantation-era storefronts and the People's Theatre
  - the Hāmākua sea cliffs
  - a trail from the lookout down to a black-boulder cove
  - a bus back to Hilo
- **Honu.** Once the albizia goal is met (5 saplings pulled in Puna), honu (Hawaiian green sea turtles) appear in the cove:
  - four swim and come up to breathe, and two rest on the shore rocks
  - at the lookout, hold F/Act to watch them; the first sighting gives +15 KC and +5 trust
  - getting within 3 m of a resting honu shows "Give honu space: stay at least 10 feet (3 m) away"
- **Surfers at Honoliʻi.** Once Chapter 2 is reached (Chapter 1 finished at the KHPA Office), surfers paddle out at Honoliʻi Beach Park, up the coast from downtown Hilo. There are waves, two riders and four surfers in the lineup. The first watch gives +15 KC and +5 trust.

These are game rewards, not a model of real ecology or surf. The Honokaʻa map is stylised and not to scale. Change the honu goal with `HONU_GOAL` in `puna.js`.

## Jumping

Press Space, or tap **Jump** on iPad. A normal jump is about 1.6 m, and power-ups take it to about 4 m. Iziah tucks his legs and raises his arms in the air.

## Kula Mele (Emporium)

The Emporium in Puna holds the Kula Mele. The Kumu introduces it the first time. Press M or tap Mele nearby, or hold F/Act at the door.

Since v1.2 everything in the Kula Mele is played on the **ipu heke** (double gourd drum), with its two strokes:

- **Low:** the ipu is brought straight down onto the pale (pad) for a deep, resonant tone.
- **High:** the side of the larger gourd is slapped with the open palm or fingers for a crisp, higher sound.

Games:

- **Aʻo Ipu (start here):** a six-step lesson with an animated ipu: what the ipu heke is, holding it by the neck, the Low stroke (never on the piko, land straight), the High slap, a first pattern to play (Low, High, High, Low) and the hoʻopaʻa's role. Sources are linked on the first and last steps. Finishing it once gives +10 KC and community trust +3.
- **Pāʻani Mele:** two lanes, High on top and Low below. Play the right stroke as each note reaches the gold line (← or A for Low, → or D for High, the pads, or tap the lane). Three practice patterns: Steady (80 BPM), Doubles (88) and Syncopated (96). The wrong stroke does not count, and the game says which one it was.
- **Hoʻopili:** listen to a Low/High pattern on the ipu, then echo it back. Each round adds one stroke.

Scoring 60% or better in Pāʻani Mele, or reaching 4 rounds of Hoʻopili, completes the ʻOhana task. Best scores are kept on the device. The patterns are original practice patterns, labelled as not being traditional hula beats, mele, chant or protocol.

**Stroke names:** no published source we found names the two strokes, so the game calls them Low and High. If your hālau uses its own terms, change `STROKES` at the top of `kula-mele.js`.

Sources for the lesson: [Grinnell College Musical Instrument Collection: ipu (Roger Vetter)](https://omeka-s.grinnell.edu/s/MusicalInstruments/item/2675), [Ke Ola Magazine: Hula Instruments (Denise Laitinen, 2013)](https://keolamagazine.com/culture/hula-instruments/), [Ke Ola Magazine: Hula is Pleasing Because of the Drummer (Leilehua Yuen, 2017)](https://keolamagazine.com/culture/hula-pleasing-drummer/), [Hawaiʻi Alive: Ipu heke](https://www.hawaiialive.org/resource/ipu-heke).

## v3.0: Energy and time (ʻAi, and the homesteads feed themselves)

The game now runs on energy (biogas) and time (game hours), for Iziah and for the homesteads.

- **ʻAi (food), from the start of the game.** A new bar under the coins: it drops 2 a game hour (half while resting), a little while running and while holding an action. Rooster gives the first hint at 60. Under 25 you are *pōloli* (hungry): no running and slower hands. At 0 you walk a little slower. Nothing worse ever happens (kid-friendly by design). **Eat** with the Eat button next to the bar, **E**, or **Use** in the Bag; it picks the food that fits best.
- **Food.** Niu (coconuts) hang on the Kaimū palms: hold F at a palm to pick one (one per palm per game day, up to 5 in the Bag, ʻAi +25). Every KaRas and Golden Shot item now has a food value (banana bread +35, cookie +15, coconut water +10…). New at KaRas: the **Laulau Plate** (18 KC, ʻAi +60).
- **Homestead operations** open at each homestead once its Chapter 5 class is done (old saves too, with 6 food and 40 KC to start): three **māla beds** (kalo 18 h, ʻuala 10 h, maiʻa 24 h; 25% faster while the digester has biogas), an **aquaponics tank** (fingerlings 15 KC; the pump burns 0.5 biogas an hour; no biogas, the fish wait) and, in Chapter 6, the **native nursery**.
- **Sunrise market.** The keiki eat 2 + seats ÷ 4 food from the pantry. Two days' worth stays, and the rest sells: 3 KC to the homestead fund and 1 KC to you, per food. If the pantry runs short after the farming class, the keiki are pōloli that day and make half the biogas.
- **Hale Kula classes** (kauhale menu): Mahiʻai, Aquaponics and Native nursery, levels 1–3. Each class costs one game hour and 2/3/4 biogas; level 3 needs 12 seats. The first time, Aunty Clarke teaches it. Level 2 lets the keiki harvest and replant/restock on their own. Level 3 gives bigger harvests, faster fish, or extra seedlings sold at the market.
- **Kitchen and meals.** Share a meal with the keiki (2 pantry food, ʻAi +50, once a game day) or cook laulau (1 kalo + 1 fish → 2 Laulau Plates in your Bag).
- **Chapter 6, harder on purpose.** Seedlings now come from each nursery's stock, which starts at 2. It grows one every 12/8/6/4 game hours (by nursery level) while the homestead has biogas; Ka Lae grows every 8 hours on time alone. A homestead pays its 100 KC monorail share once its seedlings are in **and** its market fund reaches 100 KC. Seedlings in your hands survive a reload.
- Field note **ʻAi: food from the land** (7 sources: Wehewehe, Canoe Plants of Ancient Hawaiʻi on niu, kalo, ʻuala, maiʻa and kī, and Wikipedia on Native Hawaiian cuisine).
- Code: `puna.js` section "v3.0 ENERGY AND TIME"; tuning in `story.js` → `v30`. Save keys `ai` and `v30`.

### v3.0.1 fix

- The kupuna's green waste pile at Kaimū bags again. Since v2.5 the Ka Lae stone piles shared its action name (`pile`), so holding F there gave wall stones ("carry up to 8") instead of bagging the pile, and the kupuna step could not finish. The Ka Lae piles are now `stones`. New test `t67`.
- Tūtū Malia's yard house no longer sits on Mariell and Mahi's hula studio. The open-sided studio has no collider, so the kupuna-house placement now also keeps clear of every building footprint (`PLACES[...].size`). An island-wide overlap scan found nothing else. Checked in `t67`.
- Honoliʻi Surf: landing an air takes 3 seconds off the clock in the regular sets (`story.js` → `surf.trickSecs`). The final heat against Sushi is unchanged, since a shorter clock would only cut both surfers short. New test `t68`.

### v3.0.2

- **Kupuna greetings.** Before Ka Lae, Tūtū Malia, Uncle Sonny and Aunty Lehua no longer send you to meet anyone. They lead with aloha and a fruit from the yard (papaya, mango, apple bananas: once each a game day, into the Bag as food, ʻAi +20), then say what they need: "Shoots, it's about time I cut my grass… When you get one mower, come help me." With the mower, the same greeting opens the day's job. Lines in `story.js` → `v25.jobs.greet`. Test `t69`.
- **Ānuenue (rainbows) on every map.** A rainbow sits about 42° opposite the sun, so it only shows with the sun low (sunrise to about 9 am, about 4 pm to sunset). Each game hour in that light the area rolls (Hilo 45%, Honokaʻa 40%, Puna and Oʻahu 30%, Kīlauea 20%, Ka Lae 15%). A shower that just ended leaves one 85% of the time, and 30% are doubles (second bow fainter, colours reversed). It fades in and out, stays opposite the sun wherever you walk, and ends at midday, at night or when you change maps. The first rainbow and the first double get a Rooster line; the first opens the field note **Ānuenue: rainbows** (4 sources). Tuning in `story.js` → `v30.rainbow`. Test `t70`.

### v3.0.3: Bruddah Duke, and the homestead funds

- **Bruddah Duke** (Ka Lae, beside his pig pen near the bus stop; a big man, drawn a size up). Like Master Mason, he works for someone the whole community stands behind (full community trust). Meeting him: a short scene, then a choice: **pick up the pigs that keep coming back** (default: a pig shooed more than 3 times is picked up on its next shoo) or **trap them the first time you see them** (hold F at any pig: "Trap"). You can change it any time in his menu. A pickup pays the same as a shoo. A trapped pig's spot fills with a new pig after 3 game days.
- **His pen** shows up to 4 pigs. At sunrise they go to the community: each pig gives +6 kālua pig to a homestead pantry, +15 KC to its fund (sold at the market) and +8 biogas to its digester, plus +4 biogas to the Ka Lae digester. **The homesteads that need it most come first**: share unpaid, then the smallest fund. That's how Honokaʻa and Volcano catch up. Laulau can now be cooked with pork or fish.
- **Give to the homestead fund**: a new row in each kauhale menu (10 KC a tap), like the Chapter 3 village fund.
- Before you meet Duke, a pig shooed more than 3 times brings a one-time hint about him (only once you've been to Ka Lae).
- Tuning in `story.js` → `duke`. Save key `duke`. Test `t71`.

### v3.0.4: biogas and mulch in Puna and Honokaʻa

- A small **community biogas digester with a mulch bin and a methane tank rack** near Tūtū Malia's yard (Puna) and Aunty Lehua's yard (Honokaʻa), so the kupuna mulch and methane jobs don't need the bus to Ka Lae. Clippings go into your stored biogas (the same store as Ka Lae's); 30 clippings make a bag of mulch; a methane tank takes 20 biogas (after the Ka Lae stove is lit, like at Ka Lae). Ka Lae's own digester still drives the Chapter 4 story. Before you have the mower the digesters just say what goes in them. Test `t72`.

### v5.0: the Quarry, Moa Fight's energy arena (sparks, beams, beam clashes, rock that breaks)

Solo's brief: a big destructible battle arena where energy attacks have the most visual and physical scale: deflect rapid-fire
volleys, carve craters, full-screen beam clashes. He chose a new arena mode inside the side-view fighter, so the v4.9 frame data,
the CPU and online play all carry over. Set in an old rock quarry near the gym (fictional, so nobody blasts a real mountain).
Everything new is in `game/moa-fight.js`'s fixed-step simulation, saved and loaded for rollback; `MoaFight.VERSION` is `mf3`.
- **Arenas**: `STAGES.island` (unchanged) and `STAGES.quarry` (wider floor, rock ledges, two rock pillars, quarry walls, a pit).
  Each match keeps its own copy (`Match.stage`).
- **Spark Shot** (side + Special, only in the Quarry): a glowing shot, 3%; tap again for a volley of up to 5. A blue Spark gauge
  pays for each (20 of 100) and refills on its own. From the air it angles down. A spark that hits freezes only its target.
- **Sending sparks back**: block in the first 10 frames as one arrives (a held block just blocks), or hit it with an attack (a swat).
  Two sparks cancel; a beam swallows them; a rock pillar soaks them up.
- **Sunrise Beam** (down + Special): half the gold meter (a full meter: a bigger beam, all of it). Charges 26 frames, then reaches
  out 1.5 m a frame; small hits that hold the target in it, then a big launching hit. It holds you in the air, breaks pillars
  outright, and craters the quarry wall it reaches.
- **Beam clash**: two beams meeting at the same height lock (both moa freeze, the camera closes in, a full-screen overlay with a
  tug bar). Each Special or Attack press pushes; holding Block pushes slower; a full-meter beam leans a little. The clash point
  reaching a moa overwhelms them (16%); after 6 s whoever is ahead wins; dead even throws both back (6% each). Touch screens get a
  big Push! button.
- **Rock pillars**: solid (you stand on top), cracked by attacks, sparks and moa knocked into them (who bounce off); broken, they
  crumble (whoever stood there drops) and rise again 15 s later once nobody stands in the way.
- **Craters**: sparks, beams, hard landings, broken pillars and clashes leave them in the floor (the floor's top dents and darkens:
  looks only, you still stand on it flat) and in the quarry walls; the newest 24 stay.
- **CPU**: zones with sparks and volleys, sends sparks back with timed blocks, answers a charging beam with its own (a clash), mashes
  in clashes (faster at higher levels), hops over pillars.
- **Menus**: a Quarry row in the Moa Gym menu; an arena picker in Moa Fight's practice menu (remembered as `save.mf.arena`); the
  Coach Kimo ladder stays on the island. Asking a crew mate for an online fight uses your last arena, and the invite says so.
- The box viewer shows pillars and sparks; the readout adds the spark gauge.
- Test `t92`.

### v5.1: on the road (riding with Faith, the road test, the Kōkua Lift)

Solo's brief: hitchhiking is still a big part of getting around in Hawaiʻi and needs more emphasis. The ride with Faith becomes
an interactive clip that builds community trust, and in Chapter 3 you return the favor, picking up people in a lift truck. His
calls: no new meter (everything feeds the community trust the game already has, `save.trust`); Faith drives the ride; the KHPA ID
and the Motor Vehicle Operator's Certificate can be done the same day; and the certificate needs a driving test with a Road
Inspector. The code is `game/src/story/on-the-road.js` (one truck model and one driving loop for all three); the words and numbers
are `STORY.v51` in `story.js`; saved in `save.v51`. All game fiction; the real road rules are in two sourced field notes.
- **Riding with Faith** (Chapter 1, step "Meet Faith at the Highway 130 gate"): Faith waits in her truck at the gate and drives
  you (no steering). Talk story with two answers each (+1 or +2 trust), a shaka to each of four people waiting on the shoulder
  as you pass (+1 each, once), and one stop: Aunty Healani's papaya, three boxes you help load (+2). The long road to Hilo is the
  cloud sky hop; then the highway down into town and a left onto Keawe St to the Bayfront. A card shows the trust from the ride
  and the people you met; the second button opens the field note. Skip ride jumps to the Bayfront (no more trust). It happens
  once; later trips before the ID use the old scene.
- **The road test** (any time after the KHPA ID, the same day too; the clerk says so at the counter): the Road Inspector waits
  by the test truck on Keawe St. A pre-drive check (left signal, right signal, brake), then: east on Keawe St, a full stop and
  a signalled left onto the highway, a full stop and a signalled right onto Kamehameha Ave, yield to the neighbor in the
  crosswalk, pull past the cones and back into the space, Park. It follows the real category 3 on-street test (Haw. Code R.
  §19-122-14). Up to 3 faults pass (speed over 25 mph, a rolling stop, a missed signal, bumps, leaving the road, parking off,
  not reversing in); not yielding in the crosswalk ends the test. Off the route, the Inspector takes you back to try that part
  again. Retakes are free; the certificate's fee (15 KC, unchanged) is paid when you pass, or later if you are short. The
  counter's row now says Take the road test. The certificate keeps its 30-day term and renewal.
- **The Kōkua Lift** (Chapter 3, Hilo; needs a valid operator's certificate): the kauhale truck by the farm stand. 2:30 on the
  clock; four groups wave at seven pull-offs (the people from Faith's ride, plus volunteer crews). Slow down beside them to pick
  up (+6 s); stop in a ring to drop off (+9 s): the build (+1 lumber), the farm (+40 s of village boost) or the stand (+4 KC to
  the village fund), each capped per run. +1 trust per group (up to 8 a run), 2 KC each, and bonuses for a quick drop, a smooth
  ride (no bumps) and a full truck. The rules from HRS §291-14 are the game rules: cab seats fill first; riders sit in the bed
  (side racks on, tailgate shut) only once the cab is full; keiki 12 and under ride only in the cab, so a family with keiki
  waits if no cab seat is left. A gold arrow points to the next stop. No jumps or stunts, because riders sit in the bed.
- **Nobody gets hit**: the truck brakes for people by itself (it stops 1.8 m short and never creeps closer).
- **Controls**: keyboard W/S or arrows (brake to a stop, hold to reverse), A/D steer, Q/E signals, F park or shaka, 1/2 answer,
  Esc pause (Skip in the ride). Touch: the TouchKit stick steers (push up to go), round Go, Brake, ◀ ▶ and Park/Shaka buttons;
  the world stick hides while you drive. Gamepad: the left stick and the right trigger.
- **Fixes found while building**: five street lamps stood in the pavement (one in Faith's lane on the highway, one in the
  Kamehameha Ave crosswalk): lamps that land on a road now move to the roadside, none removed. JAH Run moved 1.1 m onto the
  sidewalk in front of the Golden Shot Bar (he stood half in the lane).
- **Field notes**: `hitchhike` (HRS §291C-77 on asking for rides from the shoulder; HRS §291-14 on pickup beds and keiki; the bills
  that tried to tighten it; keiki never hitch alone) and `roadTest` (the real test items, the vision and knowledge tests, waiting
  periods; same-day is game-only).
- Tests: `t93.js` (the ride, the road test with an autopilot that passes and one that fails, the crosswalk, off route, bumps,
  retakes, paying later, the counter row, the lift seats and keiki rule, drops and rewards, the clock, the automatic brake,
  keyboard, touch, pause and accessibility).

### v6.2: Kingdom photos in the Reading Room

- Solo (Jan 1 2027): add his Kingdom-era photos to the game as history pictures. Three photos, cleaned up from photos of a
  screen (perspective fixed, screen lines and glare taken out, no colour added, faces untouched), are in `game/art.js`
  (`kaimiloaDeck`, `kingdomOfficers`, `kingdomSalute`, WebP, 880 px) with captions in `story.js` → `archiveArt`. They show in
  the Reading Room under *Art and maps* and pay 2 KC on the first look, like the other archive pictures.
- Only the Kaimiloa inspection (1887) is confirmed from a source (Hawaiʻi State Archives PP 102-4, via Kamehameha Schools'
  Kaiwakīloumoku). The other two captions say the ship, date and people are not yet confirmed; update them when a source is found.
- Web copies for the sites: `img/history/*.jpg` (1200 px).

### v6.1: Hale Paʻakai, sea salt at Kalapana (opens after Ka Lae)

- Solo (Dec 30 2026): add sea salt to the game, built to his small-scale sea salt plan. Every number and step in the game comes
  from that plan; `SeaSalt.FACTS` in `game/sea-salt.js` holds the numbers (35 g a litre, 0.29 lb a gallon, 75% harvest, 4.6
  gallons a lb, one gallon about one 3.5 oz jar, 50 to 100 lb a month = 230 to 460 gallons, decant at 80 to 90% gone, dry at
  150 to 200°F, $8 to $20 a jar, GET license $20).
- World (`game/src/story/sea-salt-stand.js`): a small high tunnel (clear cover on hoops, a closed sea end, two tables of black
  trays, seawater jugs and a filter stand by the door) on the lava coast by Kaimū, `PLACES.kalapanaSalt`, found with
  `findGround` from Kaimū + (-12, +34) by `saltSpotOk` (near the shore, level, clear of roads, places, colliders, clearings,
  NPCs, albizia, plots and markers; lands at about (194, 146) today), open end facing inland (west); the door spot
  `kalapanaSaltDoor` (Hold F, "Make salt"); zone "Kalapana · Hale Paʻakai (sea salt)"; a sign beside it. Solo (Dec 30): "Sea salt
  by kalapana after unlocked in Ka Lae", so it opens once `save.ch4.arrived` (you have reached Ka Lae); before that the door
  shows a locked prompt ("opens after you reach Ka Lae"). The Rooster's one-time line comes after Ka Lae; a missions line once a batch is made or drying. Tūtū Kehau is made up for the game (not a real person).
- The game (`game/sea-salt.js`, DOM only, iPad first): eight steps. Water (pick the spot: only the rocky point at high tide
  after a dry week; harbor, stream mouth, storm drain, cesspool cove, after heavy rain and low tide each say why not; then the
  gallons for the order: jars = gallons, lb x 4.6 rounded up), Filter (coarse, 50 micron, 5 micron in order), Trays (covered
  high tunnel, 2 to 4 inches, black HDPE or white fiberglass, not metal), Dry down (days of sun, cloud or rain on the cover;
  calcium carbonate then gypsum; drying slows past 70%; decant at 80 to 90%, too soon is caught, late costs salt; filter the
  brine again), Crystals (harvest when only the bittern is left, 10 to 25% liquid; too soon is caught; late costs salt and
  makes it bitter; drain), Dry & sieve (150 to 200°F; flake, fine, coarse), Before selling (lab test each batch; DOH call and
  GET license once; the two shortcuts are turned down; the iodide line right after the product name), Sell ($8 to $20 a jar;
  three buyers who each want a grade; the rest sells at the market table).
- Easy shows hints and marks the windows on the meters; Normal picks the gallons from three; Hard types them, judges all seven
  water spots and has no marks. Mistakes explain and let you try again. Pay (KC): 1 a jar sold up to 20, +3 for no mistakes,
  +10 the first batch. Dollar prices appear only as a real-world lesson. `save.v61.salt` keeps a batch in progress (`cur`), so
  closing mid-batch loses nothing.
- Tests: `t105.js` (the numbers, a careful Easy batch, a Normal and a Hard batch with every mistake, later batches, a late
  harvest, closing mid-batch, the spot reasons, the gallon math), `t106.js` (the world side, the Ka Lae unlock). Not covered: how it looks in a
  real browser and on an iPad.

### v6.0: Capoeira online (Ras Randy and Eugene on two devices)

- Solo: "Build online Capoeira". In a crew room each crew mate's line has a Capoeira button (`game/src/story/capoeira-online.js`):
  the asker plays Ras Randy (side 0, the host), the one who says Play! plays Eugene (side 1). The ask and answer use CrewNet
  event `cap` (added to `crew-net.js`); the match gets its own channel `K` + match id, like Moa Fight's `F` channel. The shared
  question box (`moa-invite`) is reused with `invKind = 'cap'`. The crew mission card gets "Play Capoeira with your crew".
- `african-kung-fu.js` lockstep (`NETC`, `NetS`): both games run the whole match at a fixed 60 steps a second and only button
  presses travel (7 buttons in 2 base-36 letters a step). Each game plays its own presses 8 steps late (about 0.13 s); a bundle
  goes every 4 steps and right away when a button changes (about 15 to 18 messages a second each), and repeats everything the
  other game hasn't confirmed, so lost messages are covered; while waiting it keeps sending every 0.12 s. No rollback: if the
  crew mate's presses haven't arrived, the game waits ("Waiting for ...").
- Same match on both: the game's luck comes from `R()` (a seeded generator whose state is `S.rs`) instead of `Math.random`, the
  curves in the simulation use `dsin`/`dcos` (plain arithmetic, the same in every browser), the beat runs on the match clock
  (`S.simT`), scene lengths ignore reduced motion. Drawing still uses `Math.random` and `Math.sin` (looks only).
- Every 120 steps both games send a checksum (`netSum`); if they differ, the host sends the stage's start (`fix`) and both
  play the stage again from step +45 ("Back in step!").
- One stage for now (Babylon Gate); the end panel ("cleared together", game over, left, lost) goes back to the crew room.
  Online doesn't pause (the pause button asks whether to leave). Online play needs no unlock.
- `open({ net: { side, seed, diff, nicks, send, onEnd } })`, `AfricanKungFu.netMsg(m)`, `AfricanKungFu.NETV` (games must match).
- Tests: `t103.js` (two copies of the game over a fake network: clean, rough with lost and late messages and a 2% fast clock,
  out of step on purpose, leaving), `t104.js` (the crew room side). Not covered: two real devices and browsers.

### v5.9: The Babylon bosses, and voices off by default
- Solo: the bosses weren't changing; make them "more sinister, more devious, more BABYLON". `SCHEME` in `african-kung-fu.js` gives
  each boss his own look (`bossSkin`: colours, glowing eyes, gear), taunts in a speech bubble, a signature trick from the start
  and a phase two at half strength (`b.rage`: faster, shorter gaps, more tricks). Tricks: Chainmaster `hook` (yanks you in;
  crouch) and `whirl` (high then low); Overseer `vent`/`vent2` (steam on the glowing spot); Twin Wardens `pincer` (both charge
  from their sides; a twin rages when his brother is freed); Jailer `cage`/`cage2` (`h.lock`: shake free); Baron `bribe` (steals
  up to 40 Axé) and `shield` (invulnerable until his two guards are freed); Fencer `wall`/`wall2` (blocks the way until kicked
  down). Kid-safe: nobody is hurt, the taunts are mild. The narrator's boss lines are darker.
- Second bosses (from Solo's references, drawn in our own style): Senator Goldsmile after the Jailer (a made-up politician, not
  anyone real: `redtape` ties you up, `promise`/`promise2` speech balloons, the `flipflop` pops up behind you; Babylon's own
  made-up flag), the Bronze Emperor after the Baron (`drawEmperor`, a colossal bronze head: `stare` high or low, `decree`
  tablets, `slam`, then `bow`, the only time he can be kicked), the Marble General after the Fencer (`command` two marble
  soldiers, laurels, `legion` shield). `PLANS`: every boss's plan is said in his entrance ("His plan: ..."), on the banner with
  the tip under it, and as a shout ("Solo: make their ruthless intentions clear").
- Voices: the device's text-to-speech sounded robotic, so `save.voices` now starts off, and old saves are switched off once
  (`voicesV59`). Bag > Voices turns them back on; subtitles always show.
- Tests: `t102.js` (39). Includes v5.8.

### v5.8: Two players in Ras Randy's Capoeira (Eugene) and the Capoeira crew mission
- `game/african-kung-fu.js`: `open({ players: 2 })` or the menu's Players choice. Eugene (`who: 'eugene'`, rig scale 1.08, walk 210,
  aú vy 640 and vx 255) is player 2. `S.heroes` holds both; `S.hero` is the player being updated (foes, shots and bosses set it to
  the nearer player while they act). Keys: P1 WASD, J kick, K spin, Space axé; P2 arrows, . or Numpad 1 kick, / or Numpad 2
  spin, Enter or Numpad 0 axé. The second gamepad is P2. Touch: a stick and four buttons per side. Shared lives, score and Axé;
  a downed player gets back up beside the other for a life; the stage restarts only when both are down; both kept on screen.
- Unlock: two players show in the menu once the game is beaten on Normal or Hard (`progress.won`, a win from before v5.8
  counts), and pick Hard. Crew missions open it with `players: 2` whatever the unlock.
- `crew-missions.js`: a sixth mission, Capoeira crew (free 12 between you, counted from `save.v44.akf.freed`), with a Play
  Capoeira with Eugene button on the mission card. `akfOpen(mode, players)`.
- Tests: `t101.js` (two players), `t100.js` (the mission). Includes v5.7.1.

### v5.7.1: Crew missions share between devices
- Fix: `crew-net.js` now listens for the `cm` event, so one player's crew mission progress reaches the others online (v5.6 sent it,
  but the Supabase adapter only passed on the events in its list). `t100.js` now checks that every event the game sends is in that list.
- Fix: in Ras Randy's Capoeira the menu snapped back to the last difficulty played, so Hard (or Easy) could not be picked.
  The menu now starts on the last difficulty only when it opens. `t97.js` checks a tap on Hard stays on Hard.

### v5.7: Invite links for crew rooms
- Asked for as "a copyable link to send". In `crew-missions.js`: **Copy invite link** (the grown-up's made code, and a new button
  for anyone already in a room) copies a message with `https://khpa.io/game/puna.html?room=K7M-2QX`. Always khpa.io, so a link
  copied in a preview still works. Opening `?room=` fills in the code and opens the Crew Room once the game has started and the
  opening scene is over; it never joins by itself, and the parent okay and nickname still apply. A bad code is ignored.
- Tests: `t100.js` (invite link checks added).

### v5.6: Crew missions and Play with friends (Crew HQ)
- Asked for because friends were not playing together. `game/src/story/crew-missions.js` (joined after the Rooster coach).
- **Play with friends**: a button on the start screen (opens the Crew Room once the opening scene is over) and in the Bag, and a
  3-step checklist at the top of the Crew Room (a parent's okay, a crew nickname, a room code) with a button for each missing
  step. On a preview page (`roomFramed`) it says rooms only go online on KHPA.io.
- **Crew missions**: in a crew room the room shares one goal: Crew meet-up (everyone in one town), Shaka circle (8 shakas),
  Work together (60 KC earned), Albizia sweep (6), Coquí Patrol (6). The room code picks the order, so every game agrees.
  Each game sends only its mission number and its own count (event `cm`, every change and every 10 s); counts are clamped and
  only players in the room count. A finished mission pays 5 KC (the first 3 a day, `save.v55.cm`) and the `crewteam` badge,
  then the room moves on in 4 s. Anyone can skip. A mission line in the room strip opens the Crew Room.
- Tests: `t100.js` (two fake games joined by a fake room).

### v5.5: Ras Randy at the movies (the parafuso and 70s kung fu film scenes)

Solo's ask: the Axé should be a tornado kick on his head, with cinematic 70s-style cut scenes and narration. Our own scenes and
lines, in the genre's style (no film's or game's footage, logo, music or wording). All in `african-kung-fu.js`.
- **The look**: warm tint, film grain, a scratch now and then, a vignette, letterbox bars, push-ins and crash zooms (`cineCam`),
  the HUD hidden. Big italic serif titles; the narrator's line types out as a subtitle in the bottom bar (`cineOverlay`).
- **The scenes** (`cine`): each stage's title once per stage and round (not on a retry), each boss's entrance (name in a red
  stamp), each stage cleared, and a subtitle on the Zion ending. Lines in `NARR`: kid-friendly trailer voice, our own words.
  Any button skips after half a second. Reduced motion: no zooms or grain, a little shorter.
- **The narrator's voice**: when the game's voices are on (`save.voices`, passed as `opts.voices`), the browser's speech voice
  reads each line, deep and slow; otherwise subtitles only.
- **The parafuso**: full Axé is now capoeira's tornado kick: Ras Randy loads the ginga, leaps 150 px, turns 1.5 times in the air
  and lands the kick on the boss's iron helmet (or the nearest guard's), which flies off ("Clang!", "PARAFUSO!"); then the roda
  frees everyone on screen and the boss takes 3 and is stunned, as before. With nobody around it still plays. The word
  "Parafuso" joins the word list (`"screw": the tornado kick`).
- Test `t99.js`; `t95` and `t97` switch scenes off (`_debug.cine(false)`). Release `REL` 5.5.

### v5.4: the Rooster coach (cheers each step, notices when you're lost)

Solo's ask: in the game, Rooster should be more insightful and excited to get you through each mission, especially when it looks
like you're lost. Code: `game/src/story/rooster-coach.js` (after travel.js in the manifest); words: `STORY.v54` in story.js, every
line in island style and plain English like his other lines; saved in `save.v54` (`cheered`, `nudges`, `lit`).
- **A step done**: Rooster cheers, says the next step (the step's own hint from `rooster.objectives`, else its objective text) and
  which way it is: straight ahead, a little left or right, to your left or right, or behind us, and how far (really close, about
  N steps, a good walk). Once per step. A step in another town says where and how: a ride from a pull-off, or Faith's truck.
- **Wrong way**: in the last 20 s you walked 40 m and the goal got 25 m farther: "Hold up! We're heading the wrong way..."
- **Wandering**: 2.5 minutes on a step, moving, and never more than 8 m closer than your best.
- **Right at the spot**: within 7 m of the goal for 40 s with nothing happening: walk up and hold F (A on a gamepad, the big
  action button on an iPad).
- **In the wrong town**: 2 minutes on a step whose goal is in another area.
- **More help each time** on the same step: first which way, then the step's real hint, then he lights the goal (`cdFlare`) and
  the camera glides to it (`cdCrumbStart`).
- Quiet in scenes, menus, minigames (Ras Randy's Capoeira, Lele Moa, Moa Fight, Kona included), drives and rides, and while a
  talk-story offer is up; at most one line every 40 s and never within 20 s of his other lines; only with Rooster tips on.
  Teleports don't count as walking. The old idle hint (75 s with no coins) stays.
- Test `t96.js` (plain Node: the module with the real words and stand-ins for the game): every rule above, both styles, the gap,
  silence in every case, the counters. Release `REL` 5.4.
- **Ras Randy's Capoeira: the crouch is the Negativa** (Solo's ask): the crouch pose is now the negativa (low over the bent back
  leg, the front leg out along the floor, the back hand on the floor, the front arm guarding the head), "Negativa" pops once per
  crouch, and the help text, stick hint and field note say so. It still ducks every high throw. `t95` checks it.
- **The roda with Ras Randy** (Solo's ask: interact with Ras Randy the way you can with the hula, kick and respond): after the
  first meeting, talking to Ras Randy at the hall door opens `AfricanKungFu.open({ mode: 'roda' })`, and the cabinet's menu has a
  button for it too. A call-and-respond on the berimbau beat, like the hula lane: moves slide to a ring; play each as it lands.
  *Aquecimento* (the warm-up): follow him through ginga ×4, negativa, resistência, aú, bananeira and rasteira. *Jogo*: he calls a
  kick ("Armada!") a beat and a half ahead; answer as it lands (Armada, Meia lua de compasso, Martelo: negativa; Bênção,
  Queixada: resistência; Rasteira: aú); then your counter (rasteira or meia lua de compasso) and he gets out of it (aú or
  negativa). A bananeira together and "Iê!" close the roda. Perfect (±0.13 s) 3, good (±0.3 s) 2; the Axé meter is the share of
  points; 85% is 3 stars. Nobody gets hurt: a missed answer is a tap and the right word with its key. Easy is slower (3 beats a
  prompt, 6 exchanges), Hard has 10 and no hints (the next move's button glows on Easy and Normal). Pay: 10 KC the first roda,
  10 KC the first 3 stars. Saved in `save.v44.akf.roda` (`plays`, `done`, `best`, `stars`). Keys: ◀ ▶ ginga, ▼ negativa,
  Q resistência, ▲ aú, E bananeira, J/Z rasteira, K/X meia lua, or 1 to 7; gamepad d-pad, X, Y, A, B; touch and mouse: seven big
  word buttons. The roda keeps its own clock (a pause stops it) and schedules the berimbau from it.
- **The words** (Solo's ask: Aú, handstands, warm-ups, resistência and rasteira, so players understand the words): `WORDS` in
  african-kung-fu.js gives each capoeira word its meaning ("Bananeira: 'banana tree': the handstand"). In the roda every word
  shows as a caption when it's played; in the fighter each move's meaning shows the first 3 times (`save.v44.akf.words`); the menu
  lists every word. New roda poses: resistência (sit back low, a hand down, the other guarding the face) and bananeira (the
  handstand); the aú lifts off the floor in the roda. Test `t97.js`.
- **The Golden Shot Bar register** (Solo's ask: a register fulfillment minigame at the Golden Shot Bar): `game/golden-register.js`
  (`window.GoldenRegister`, DOM only, loaded after african-kung-fu.js) and `game/src/story/golden-register-stand.js` (after
  pahoa-kung-fu.js): hold F at the register spot beside the bar's door. JAH Run asks you to cover the register. A shift is 8
  customers (Aunty Healani, Uncle Keoni, Bruddah Kawika and others); each orders from the bar's own menu and prices
  (`STORY.shops.golden`). 1 Make it: tap drinks onto the tray (too many is caught). 2 Ring it up: Easy totals it; Normal and Hard
  type the total on the keypad (the line totals show on Normal, and after a wrong try on Hard). 3 Give change: they pay with
  bills; tap 1, 5, 10, 20 coins (Easy shows the change due; the others after a wrong try); exact money skips it. A patience bar:
  if it runs out they just leave ("no worries, I come back"). Pay at the end of the shift: 1 KC a customer, a 1 KC tip for quick
  service and 1 for no mistakes, capped at 24, plus 5 KC the first shift. Saved in `save.v54.gsr`. Rooster points it out once;
  the missions list shows shifts worked. Test `t98.js`.

### v5.3: Ras Randy's Capoeira (the moves from Solo's reference clip)

Solo's ask: make Ras Randy's game Capoeira and use his reference clip (a 3D figure running through Armada, Meia lua, Bênção,
Chapa giratória, Ponteira, Queixada, Macaquinho and a ground move, plus a roda still with "Iê!") for the moves. Built from stills
of the clip (the moves are named on screen). The file, `window.AfricanKungFu`, the save key `save.v44.akf` and the place ids
stay, so saves and tests carry over; every name the player sees says Ras Randy's Capoeira.
- **Strings**: Kick, Kick, Kick is Martelo, Ponteira (quick front kick), Bênção (push kick: big knockback). Spin, Spin, Spin is
  Armada (both sides), Meia lua de frente (straight-leg crescent), Chapa giratória (turn the back, kick out: 3 damage, and like
  the other spins it stops a boss's charge). Press again while a move is landing and the next one follows (`CHAIN`).
- **On the move**: Kick while walking is the Bênção; Spin while walking is the Queixada (a stepping crescent that carries you in).
- **Rolê**: crouch and move. Ras Randy rolls low along the floor (150 px/s), still under high throws.
- **Macaquinho**: crouch + Aú. A back flip away from the fight; in the air like the aú, so low attacks pass under. No air kick.
- **"Iê!"** pops when the roda opens (full Axé).
- Each new move has its own pose on the 2D rig. Field note `capoeira`: one paragraph on the new moves (Portal São Francisco and
  the Bristol list already cited; ponteira and macaquinho in our own words). Help text, touch labels and the stick hint updated.
- Also: `explore.html` said Prototype v1.0 · Chapters 1 and 2; it now says v5.3 · Chapters 1 to 7. Release `REL` is 5.3, so
  cached scripts refresh.
- Checked with `game-dev/tests/t95.js` in a fake page (no browser here): every string, both on-the-move moves, the rolê, the
  macaquinho, the chapa stopping a charge, a guard freed by each new move, and no script errors. The 3D hall and the real iPad
  still need a look.

### v5.2: no buses (rides, Faith's lifted truck, driving between towns, raising the kauhale homes)

Solo's calls: buses are pointless; Iziah pays silver for his ID and his Motor Vehicle Operator's Certificate; he needs a lifted
truck to give back, and Faith passes hers on; more emphasis and camera scenes on hitching, driving and building (the kauhale
homes); the monorail comes only once every area is online and sustainable. Code: `game/src/story/travel.js` (rides, trips,
Faith's truck, the home cutscenes) on top of the drive engine in `on-the-road.js`; words in `STORY.v52`; saved in `save.v52`.
- **Pull-offs, not bus stops**: the eight old stops are pull-offs (a shelter, a bench, a "RIDES TO …" board, "Wave from the
  shoulder, never the road"). Every bus word in the story, prompts, map and objectives now says pull-off or ride.
- **Asking for a ride** (before Iziah has wheels): wave from the shoulder while the camera holds on the road. With community
  trust under 30, two cars go by first; 30–59, one; 60 or more, the first one stops. The driver is someone you met on Faith's
  ride (Uncle Keoni, Aunty Healani, Bruddah Kawika, Aunty Pua), says hello, and talks story (two answers, +1 trust the first time
  with each driver). Then the drive out, the cloud hop with the route card, the drive into the next town, a goodbye, and the
  town's own arrival beats (the volcano, Honokaʻa, Ka Lae). Skip ride works at any point.
- **Faith's truck** (Chapter 3): waving at the volcano pull-off, Faith is the one who stops. In Hilo she hands over the keys in a
  cutscene ("The kauhale needs a truck more than I do. Keep stopping for people who are waiting"), then hitches home herself:
  Uncle Keoni stops for her. A save already in Chapter 3 finds Faith waiting by her truck at the Hilo pull-off. Without the
  road test, she tells Iziah to pass it first.
- **The lifted truck**: a tall lift (0.72 m), big mud tires with tread, the frame, axles, links and orange shocks showing, fender
  flares, step bars and a light bar; side racks for riders and KŌKUA LIFT on the doors once it is Iziah's. Original design, no
  badges. Faith's ride uses it too. The KHPA road-test truck stays a normal pickup.
- **Driving your truck** (with a valid certificate): every pull-off says "drive your truck". Climbing in, the camera goes low,
  then alongside, then behind (glides, never cuts); a crane shot coming into town; alongside again as you park. On the way in,
  someone may be waiting on the shoulder: F (or Pick up) pulls over and they ride along (+1 trust, up to 3 a game day; keiki ride
  in the cab), and thank you when you arrive. The truck parks at the pull-off of the town you are in.
- **Silver**: the kupuna's two coins: one for the KHPA ID, one for the Motor Vehicle Operator's Certificate when you pass the road
  test (no KC). A save that paid both coins for the old bus pass has its certificate paid for.
- **The Kōkua Lift** is Iziah's truck now (it needs the truck from Faith and the certificate). Helpers dropped at the build are
  remembered for the next home.
- **Raising the kauhale homes**: building a home plays a cutscene: the home rises from its pad while the helpers you brought in the
  Kōkua Lift hammer (named by Aunty Clarke), then Iziah thanks everyone; with no helpers, the families raise it together.
- **Monorail**: unchanged (Chapter 6 after Chapter 5), and Aunty Clarke now says it plainly: every community is online (lights, hot
  water, biogas in every longhouse), and the train comes last, only when every place is online and sustainable.
- **Chapter 7**: the plastic fuel now goes into the Kōkua Lift at the Hilo pull-off (the save key is unchanged).
- **Coquí Patrol on touch**: the thumbstick sat on top of the board (over Iziah and the lanes) and hopped every frame it was held.
  Now it lives in a band under the board (a column beside it on short screens); one push is one hop, holding repeats only after a
  beat (0.38 s, then every 0.2 s), a wobbly thumb keeps its direction, and a tap during a hop waits for the landing.
- Tests: `t94.js`; `t93.js` updated (silver fee, Iziah's truck).

### v4.9: Moa Fight frame data (hitboxes, hurtboxes, hit-stop, the Wing Grab, a box viewer)

Solo's brief for the Hilo Moa Gym: the arcade (CPS-1) way of fighting games. Boxes per frame instead of pixel checks; startup,
active and recovery; invulnerability windows; pushboxes and throw boxes; hit-stop that freezes both fighters on contact with a
spark and a sound, while still reading inputs. All of it lives in `game/moa-fight.js`'s fixed-step simulation (plain numbers, a
seeded random), so online crew fights stay in step and rollback still replays exactly. `MoaFight.VERSION` is now `mf2`, so an
old and a new game won't be paired online.
- **Hurtboxes** (body, head, legs; one box when tumbling) plus the **limb a move sticks out**, which moves with the animation:
  out through startup, full while active, back in recovery. Whiff a Peck and the other moa can hit your stuck-out head; swing
  too early yourself and your own head runs into their active Peck.
- **Hitboxes** only on active frames (the old hit circles, now rectangles). Peck Rush and Spur Kick hit harder on their first
  active frames than late.
- **Pushboxes**: moa can't walk through each other (you can still jump over); a moa at the edge isn't pushed off.
- **The Wing Grab** (Block + Attack; L + J; a shoulder + X): a throw box on frames 6–7. It beats a block, a quicker attack beats
  it, two at once bounce apart (a tech), no grabbing a moa in the air, a miss leaves you open for 31 frames. Held for 18 frames,
  then the Wing Toss (8%); hold away to toss behind you.
- **Invulnerability windows**: Wing Boost's first 5 frames have no hurtboxes (it goes clean through a jump-in), Wing Flip has no
  upper body on frames 3–8 (an anti-air), and a Super's first 6 frames are invulnerable.
- **Hit-stop** by strength: light 8, medium 11, heavy 14, special 16 frames (multi-hit spins 4 each); blocked hits 4 less (at
  least 5). The moa that was hit shakes; the spark, an impact ring and a thump scale with the hit.
- **Input buffer**: presses during hit-stop are kept until it ends (6 frames otherwise), with the stick direction held at the press.
  A ground normal that hits or is blocked can be **cancelled into a Special** up to 6 frames after its active frames, with a short
  step in so it reaches: Peck → Spur Spin combos up close.
- A move's recovery now ends on its last frame (it used to waste one more), so the frame data shown is exact.
- **Box viewer**: V (or Show boxes in the pause menu). Hurtboxes blue, hitboxes red (they hold still through hit-stop), throw
  boxes purple, pushboxes yellow, switched-off (invulnerable) hurtboxes white. A readout shows each moa's move, its startup /
  active / recovery, the current frame and phase, hit-stop and invulnerability. Practice adds slow-mo: 1×, ½×, ¼×.
- The CPU cancels connected normals into its Special, walks in on a moa that keeps blocking and grabs it, and meets a jump-in
  with Wing Boost.
- Test `t91`.

### v4.8: the camera director (spline glides, cloud travel, the arrival flight)

Solo's brief: no hard cuts or black screens that remind you it's software; a dropship-style arrival that shows you the map;
wide shots for wonder and tight ones for danger; story scenes that blend in and out of play; and camera pans that show the next
goal without a pop-up. "Increase camera spline lerping." New module `game/src/systems/camera-director.js`; the spring arm in
`engine.js` takes its adjustments (`CAMMOD`) and glides back along a curve. Every move is a Catmull-Rom spline with chord-length
knots (`crPath`; even speed through each point) walked with a smootherstep (`ease5`).
- **Story scenes:** the camera glides from where it is onto each shot (up to 110 m; up to 280 m for a crane to or from an aerial
  view), swinging round the subject instead of through it, and each shot's own move bends up a little. If the curve would pass
  through a building or the ground, it cuts as before. A line with no camera of its own now holds the move (it used to jump back
  to the start of the last one). When a scene ends, the camera glides back in behind Iziah's shoulders (1.15 s, was 0.55 s straight).
- **Rides:** a bus or ride's fade to black is now a crane up into the clouds; a stylised map of Hawaiʻi Island draws the route
  ("Hilo → Puna"); the camera drops out of the clouds onto the arrival shot. Chapter 1's opening drops in from the sky too.
- **Begin on a saved game:** a 6 to 9 second flight over the area (its length follows the route, so it never rushes) with the nearest landmarks named, down onto Iziah. Tap, any key, the
  stick or **Skip flight** ends it with a quick drop (about 1 to 2 s). The place it lands counts as seen.
- **First time in a place** (each zone name, once, at most every 40 s): the boom eases out and up with a slightly wider lens for
  about 4 s, and the place name shows. You keep control.
- **Danger** (the eruption run, close to fountaining lava, a mission storm): closer, over the right shoulder, a slightly narrower
  lens, a faint sway, and the music and nature sounds muffled (a low-pass; `AreaMusic.muffle`). **Palm Guard is not touched.**
- **Doors and game cabinets:** the camera pushes in before the KHPA Office fade or a minigame opens (anything whose action word
  is Play or Surf), and glides back out after.
- **A new goal:** a 2-second pan toward it with a tall gold flare there, then back. Moving or looking around cancels it at once.
- **Bag → Camera moves: Full · Gentle · Off.** Gentle (the default when the device asks for reduced motion) keeps short glides and
  the flare, with no flight, pans, lens changes or sway. Off is v4.7 exactly. Saved as `save.v48.cam`; seen places in `save.v48.zones`.
- No battle royale mode exists, so the "drop" is the arrival flight and the cloud ride. Nothing is streamed: the island is already
  in memory, so these hide nothing but the cut itself.
- Automated test runs (`navigator.webdriver`) keep only the glides unless a test picks a mode (`?cam=full|gentle|off` or
  `__puna.camMode()`), so older tests keep their timing. Test `t90`.

### v4.7: the iPad zoom bug ("the view sticks and freezes")

Solo's screen recording of Palm Guard on khpa.io showed what was really happening: Safari had zoomed the page in (about 1.7×) and
slid it right. The joystick and the left panel were off the screen, the right-hand buttons covered the task list, and the game
looked stuck. On an iPad, Safari can still pinch-zoom (two thumbs moving at once, the stick and Act) or double-tap-zoom a page,
whatever the page's touch settings say. A small script at the top of `puna.html` now:
- holds the viewport at 1× (`maximum-scale=1`) and blocks Safari's pinch gesture and two-finger zoom moves;
- treats a quick second tap on the picture (not on a button or a field) as a tap, not a zoom; buttons still take fast taps;
- if the page ends up zoomed anyway (for example by Safari's accessibility zoom), snaps it back to 1×.
Only the game page; the KHPA.io site pages still zoom normally. Pointer events (the stick, look-drag, buttons) are untouched.
Test `t89` (including a forced 2× zoom that snaps back).

### v4.6: TouchKit: one thumbstick and round buttons for every minigame on a tablet

The minigames' touch controls were a real problem on the iPad (small arrow buttons, thumbs sliding off them). Following Solo's
reference (a thin light ring with a dark see-through knob, and the iPad's own round on-screen button), `touch-kit.js` gives every
minigame the same controls:
- **A floating thumbstick:** put your thumb down anywhere in the left part of the picture and the stick centres there; drag to
  move; let go and it waits, faint, low on the left. A dead zone keeps small wobbles from moving you.
- **Round action buttons** on the right: a dark disc with a ring and a light centre that turns gold while held. A thumb that
  slides off still holds the button until it lifts.
- Where it's used:
  - **African Kung Fu:** stick to walk, down to crouch, flick up for the aú; Kick, Spin, Aú, and Axé (when full).
  - **Lele Moa:** a stick and a Flap button for each player (one player: steer on the left, Flap on the right).
  - **Moa Fight:** stick (up to jump); Attack, Special, Jump, Block.
  - **Coquí Patrol:** hold the stick toward where you want to hop.
  - **Honoliʻi Surf:** stick up and down the wave; Trick.
  - **Kins Lei:** stick to lean; Go!
  - **Kona Fun:** stick to steer; Go and Brake (held).
- Only on touch screens: with a mouse and keyboard the minigames look as before, and on a tablet the old arrow and action
  buttons in the bars are hidden (Pause stays). Keys and gamepads work as before. Test `t88`.

### v4.5: the new lava in Puna, crack gardens, and African Kung Fu's sixth stage on the new land

From Solo's videos of the Kalapana flow (pāhoehoe with a glassy blue-grey sheen, cracks with young ferns, a rainbow, the sun low
over the lava) and his note: "new lava has cracks; bust down the cracks, add mulch and dirt, and you have an easy garden bed."
- **Puna's lava fields** (`story/lava-crack-gardens.js`, colour in `core/engine.js`): the lava is blue-grey with a sheen that
  shifts across lobes; about 380 pāhoehoe lobes and toes (low glassy domes), 170 cracks (one merged mesh) and about 700 young
  ferns in and around them, some with the red young fronds of ʻamaʻu. All instanced or merged (5 draw calls), and only drawn while
  you're in Puna.
- **The Crack Gardens** on the new lava inland from Kaimū: eight cracks in a ring round a garden table. At each crack: hold F to
  bust it open (the rubble comes out), add mulch, add soil (now it's a bed), plant ʻuala slips. The ʻuala is ready in a game day
  (about 15 minutes of play); each harvest puts two ʻuala in your Bag (food: Eat fills ʻAi) and pays 2 KC, and the bed stays for
  the next planting. The table fills you up with mulch, soil and slips (3 each); your own mulch bags work too. The first crack
  you bust brings up the field note `crackGardens` (NPS lava flow forms and ferns, USGS blue-glass pāhoehoe, UH Native Plants and
  CTAHR on ʻamaʻu, the Hawaii Tribune-Herald on growing media and mulch, the Punaweb forum), which also says to ask the landowner
  first in real life. Missions list, zone name ("Kaimū · Crack Gardens"), a Rooster hint, save key `v45`.
- **African Kung Fu, stage 6: The New Land.** After the Tower, Ras Randy heads home across the lava at sunset (lobes with a glassy
  sheen, ropy folds, cracks with ferns, crack-garden beds, a rainbow, the long slope of the mountain), where Babylon wants to fence
  in the new land. The boss: the Chain Fencer, who throws fence posts, slides chain-link fences along the ground (aú over them, or
  break them low) and swings his chain. Freed, he drops the fence. Zion, the ending, is now home on the new land at sunset: the
  roda on the lava with the gardens and young niu. 10 KC for the first clear of stage 6, as for the others.
- Test `t87` (the lava decor built and shown only in Puna, every garden step, mulch bags, growing and harvest, eating ʻuala, the
  note, the save, stage 6 and its boss); `t86` now covers six stages.

### v4.4: Ras Randy's African Kung Fu in Pāhoa, and a watch with a calendar

**Ras Randy's African Kung Fu** (`african-kung-fu.js`, its own Canvas 2D module like Lele Moa). A roda hall on the west side of
Puna St, the Pāhoa end of town: an open front, a roda ring on the floor, a berimbau rack, a mural of chains breaking and an arcade
cabinet (hold F to play). Ras Randy stands at the door; he okayed his name and likeness, and he is the hero. Meeting him the first
time opens a field note on capoeira (sourced). Our own game in the side-scrolling martial-arts genre: the art, names, stages,
enemies and bosses are original.
- **Five stages through Babylon**, alternating right and left: Babylon Gate (the Chainmaster), the Iron Works (the Iron
  Overseer), the Cane Road (the Twin Wardens), Babylon Jail (the Jailer: every hit opens a cell) and the Tower of Babylon (the
  Babylon Baron). Then the ending, Zion: a roda on green land where everyone freed plays, and round 2, faster with tougher bosses.
- **Babylon is made up, and nobody gets hurt.** Its guards and bosses are bound in chains and drained grey; every one Ras Randy
  beats is set free: the chains break, their colour comes back and they dance off. Foes: guards (they grab: shake ◀ ▶ to get
  free), chain throwers (bolas high or low), lookouts (low and quick), falling shackles and rolling iron wheels.
- **Capoeira moves:** the ginga when standing, Martelo (kick), Rasteira (crouch + kick, low), Armada (spin: the 360° kick, hits
  both sides), Meia lua de compasso (crouch + spin, the strongest), Aú (a cartwheel over low attacks), Vôo do morcego (kick in the
  air), and the esquiva crouch under high throws. The berimbau and caxixi play the rhythm: hits on the beat score double and fill
  the Axé meter; full Axé opens the roda, which frees everyone around Ras Randy and stuns the boss.
- Easy, Normal and Hard; three lives and a timer per stage; continue from the stage you reached. Touch: a d-pad (with Aú) on the
  left, Kick and Spin on the right; keys: arrows or WASD, J/K or Z/X, Space; a gamepad works too.
- Rewards: 10 KC the first time each stage is cleared, 40 KC the first time Babylon falls (20 for each later round). Save key
  `v44`. Field note `capoeira` (Duke University, PBS, Smithsonian Folklife, Wikipedia, the University of Bristol capoeira society,
  Portal São Francisco, RE:ONLINE).

**The watch and the calendar.** The HUD clock is now a watch: it shows the game's weekday and time (⌚ Sun · ☀ 9:40 AM). Tap it
for the calendar: the game's week, today marked, Sunday marked with the drum circle, and how many days to Sunday. The game keeps
its own week, not the real calendar: a new day starts at each sunrise, a game day lasts about 15 minutes of play, and every 7th day
is Sunday (the whole Sea View drum circle and the Kaimū market's drums).

Test `t86` (the fighter's moves, grabs, throws, the roda, every boss, rewards paid once, lives and continue, a bot clearing stage 1,
the hall, the note, the watch and calendar, the save).

### v4.3: Palm Guard camera: look up at the beetles without the camera jamming in

- **Looking up no longer drives the camera into the sand.** Before, dragging the view up (to find beetles overhead) swung the
  boom down behind Iziah until it hit the ground, so the camera snapped in close, sat on the sand and stayed there. Now the
  boom stops just under level and the rest of the drag tilts the aim up over Iziah, up to about 35°, so beetles above are in view.
  The look range goes further up than before (touch, mouse, arrow keys, gamepad).
- **The ground lifts the camera instead of pulling it in** (outdoors, everywhere). On a slope or a dune behind Iziah, the far
  end of the boom rises (up to 5 m) so the camera stays clear of the ground: at least 1.2 m above it, 0.6 m near Iziah. Only a
  cliff right behind Iziah still pulls it in. Buildings, walls and ceilings still pull it in at once, as before; indoors is unchanged.
- **In Palm Guard the view frames the beetles a little higher**, and eases back when the fight ends.
- A look-drag held through a scene (like the Palm Guard start) no longer jumps the view when the scene ends.
- Test `t85` (the grove at every pitch with a fight on, the look-up tilt, slopes, walls, the drag through a scene).

### v4.2: Lele Moa: mongooses steal eggs, the lava moves, new skins

- **The mongoose is the adversary.** Mongoose raiders glide in on palm-frond kites, each carrying a stolen egg (the Big
  Manakuke, every 10th level, carries a basket and drops an egg with every bump). Bump a raider from above: it blows away and
  drops its egg, which falls gently, rests on ledges, and is lost if it reaches the lava. From level 6, some raiders fly in
  empty-handed and go after eggs left lying on the ledges. When the last raider is gone you get 6 seconds to grab the last
  eggs. Every egg saved scores, and saving them all pays a bonus. The 5th-level bonus rounds are egg hunts. Eggs saved are
  counted per player and all time.
- **The lava moves (the background reacts):** lava **surges** (a rumble and a red glow warn you, then the lake rises 70–160 px
  and falls back), **lava rising** levels (the lake climbs steadily and swallows the low ledges, which come back when it drops),
  and a **rain cloud** that drifts over the crater: fly into it and it rains, a crust forms on the lava and the lake drops
  back. On lava-bomb levels a **lava fountain** erupts behind the lake and throws the bombs.
- **Skins:** Rooster, Dreadlock Rooster (locks with red, gold and green beads, and a tam), Hen, and Iziah riding a dragon (our own
  dragon, green and gold with red wings). Each player picks one; in Rivals, player 2 can be the Mongoose.
- t83 now also covers eggs (dropped, lost in the lava, stolen back), rising lava with the rain, surges and the skins.

### v4.1: Lele Moa (Rooster vs Mongoose) at Kīlauea, and the Sea View drum circle

**Lele Moa · Rooster vs Mongoose** (`lele-moa.js`, its own Canvas 2D module like Chicken Run). An arcade pavilion on the flat
west of the volcano arrival (a sign at the bus stop points the way); hold E/F at the cabinet. Our own game in the flap-and-bump
arena genre (art, names, enemies and hazards are original): Rooster (player 1) and Mongoose (player 2, ti-leaf glider wings)
flap over the Kīlauea lava lake; bump from above to win. ʻIole raiders (rats on palm-frond kites) fly in from steam vents; a
bumped raider is blown away by the trade wind and leaves a lehua blossom to grab.
- **Together** (team up against the raiders) or **Rivals** (bumping the other player from above costs them a life); 1 or 2
  players (play as Rooster or Mongoose alone).
- **300 levels, generated from the level number** (the same layout every time), then it keeps going harder. Every 5th level
  is a lehua bonus round, every 10th brings King ʻIole (several bumps). Wind, vog (weaker flaps), lava bombs, moving and
  crumbling ledges, dark nights lit only by the lava, and rising-lava levels join as you go.
- **Checkpoint every 10 levels**, and +10 KC the first time you clear each block of 10 (per mode). Progress, best level and
  high scores are saved (`save.v41.lm`).
- Controls: Player 1 A / D and W or Space; Player 2 ← / → and ↑ or Enter; a gamepad each (stick or d-pad, A to flap); on a
  tablet, a set of big buttons in each bottom corner. Hold Flap to keep flapping. Esc or P pauses.

**The Sea View drum circle** (Puna, down the coast from Kaimū), after Solo's video of the Sunday Funday circle: a palm-ringed
lawn by the sea, 18 folding chairs in a big circle with djembes, conga pairs, tall drums played with mallets and snares on
stands, blue pop-up canopies and parked cars. A practice group drums every day; on Sundays (the game's drum day) the whole
circle comes out with dancers in the middle, and the drums carry across the lawn. Sit in at the open chair (toward the sea)
for **call and answer**: the leader plays a bar, you answer it on your drum (tap the middle for Bass, toward the edge for
Tone, the rim for Slap, or J / K / L). Timing is judged on the audio clock. It fills your mana; the first circle each game day
pays KC (more on Sundays). The drummers and dancers are generic figures, not real people.

Also: forest trees are cleared from open lawns and yards (`CLEARINGS`), and player 2's touch buttons read Flap, ◀, ▶.
Test `t83`. All earlier tests still pass.

### v4.0: Chapter 7 · ʻŌpala ʻOle (Zero Waste), the office koi pond, Kaimū missions

**Chapter 7 · ʻŌpala ʻOle.** A Zero-Waste Center up from the Hilo bus stops (game fiction), with a solar roof and a stack, and its
own inside area (`zerowaste`, x ≈ 32000, through the door ring). It opens to everyone who reaches Hilo; once Chapter 6 is
complete it becomes the story objective. The steps:
1. **Meet the Plant Manager** (a role, not a real person) by the door. The zero-waste board opens after.
2. **Clean up the beaches:** rubbish piles and ghost nets wash up at Kaimū (6) and on the Hilo bayfront (4); the tide brings them
   back every 2 game days. Your rubbish bag holds 6 loads: tip it in the center's tipping bay, or in the drop-off bin by the Puna
   hub (the truck runs it to Hilo).
3. **Sort on the line** (Line Lead): one thing at a time comes down the belt; tap one of seven bins (Glass, Plastic, Metal, Paper,
   Food, Nets & rope, Other → energy; keys 1–7). A wrong answer says why (drinking glasses and mugs aren't bottle glass, PVC stays
   out of the fuel reactor); a missed item goes around again. 30 sorted right.
4. **Run the five machines:** glass crusher → glass sand; plastic-to-fuel reactor (a hold-to-heat game: keep 400–500 °C; too cool
   makes wax, too hot makes gas) → fuel oil; baler → metal and paper bales; food digester → biogas and compost; energy furnace
   (nets and the leftovers) → power and ash bricks. Each opens a menu with its sourced board and a short cutscene.
5. **Put it to use:** fuel the Hilo bus (5 L), lay the glass-sand path and ash-brick bench in front of the center, and send the
   power to the grid. The back-wall board keeps count: kilograms kept out, and **0 kg to the landfill**.

Sources (the field notes `zwIntro`, `zwGlass`, `zwPlastic`, `zwMetal`, `zwFood`, `zwNets`, `zwAsh`, readable in the Bag):
China Daily (May 14, 2019) and Shenzhen Government Online on China's zero-waste city pilot; UNCRD (2023); World Economic Forum,
world-architects and Eco-Business on Shenzhen East Waste-to-Energy Plant; Wikipedia, U.S. EPA (archived), the Recycled Materials
Resource Center and the City of Milwaukee on glass; RSC Advances (2024), University of Granada (2023), PMC8157045 and The Chemical
Engineer on plastic pyrolysis and PVC; The Aluminum Association and U.S. EPA (archived) on metal and paper; U.S. EPA and AgSTAR
on anaerobic digestion; NOAA Marine Debris Program, NOAA Ocean Today and the Hawaii Tribune-Herald on Hawaiʻi's Nets-to-Energy
program; Waste Disposal & Sustainable Energy (2023), Waste360 and Environment+Energy Leader on waste-to-energy ash. Kilograms,
liters and KC in the game are game numbers.

**KHPA Office.** A koi pond in the lobby (lava-rock walls, lily pads, five koi; hold E/F at its west side to feed them), and the
Kanaka Maoli flag, framed in gold, on the back wall of the Minister of Foreign Affairs' office (from the picture Solo sent).

**Names no longer clash.** Inside the office and the center, room and machine names are signs mounted on walls (`wallSign()`),
not floating labels. Outdoors, floating names never fill the view, and where two overlap on screen the nearer one wins (the other
fades). Fix: `freezeG()` had frozen label sprites, so they stayed full size inside rooms; sprites now stay live.

**More missions like the Kaimū one.** The Mission Manager learns `collect` (pick up what an asset scatters, optional time limit,
`toCenter` sends it to the Zero-Waste Center), `route` (gold rings in turn, each with a line) and `watch` with `minDist`/`atAsset`,
plus a `note` that opens after the first finish. Four new missions at Kaimū: **Ghost Nets at Kaimū** (bag 5 nets), **Kaimū Beach
Sweep** (8 pieces before the tide, 150 s), **Honu on the Black Sand** (watch a resting honu from 3 m or more) and **Walk the New
Land** (four rings across the 1990 lava; field note `kaimuNewLand`, sources: USGS, USGS DDS-80, Wikipedia, To-Hawaii.com).

**No trees through buildings.** The banyan in front of the Hilo Moa Gym is gone (banyans now have trunks you can't walk through),
and once every building is up, any forest tree standing inside one is taken out.

Test `t82`. All earlier tests still pass.

### v3.9: the Wardrobe where you look for it

- **Savy Studio now stocks every outfit**, the Kingdom and Rasta Rooster print tees included. They're still at the Rasta Rooster booth too.
- **Shop rows show the shirt**, with its print, in a swatch, at Savy Studio and at the booth.
- **The first row of both shops opens the Wardrobe** (mix and match).
- **The Rasta Rooster Tee wears the Rasta Rooster art** on the chest, as the Rooster's "nice shirt" line always said.
- **A one-time note from the Rooster**, about 4 s into play, says where the Wardrobe and the new tees are (`save.v36.news39`).
- Test `t81`. All earlier tests still pass.

### v3.8: Rasta Rooster tees

- **Four Rasta Rooster designs are now shirt prints** (artwork supplied by Rasta Rooster, compressed to WebP in `src/systems/prints.js`):
  - **irie:** Irie Tribe · Jah Kingdom Come, the distressed red, gold and green lettering.
  - **jah:** JAH KINGDOM COME in varsity letters.
  - **rooster:** the Rasta Rooster with a kendama in the Puna jungle, printed as a 23 cm art panel like the real tee.
  - **drum:** the Irie Tribe drum circle on the black sand, as a wide 25 × 14 cm panel for the back.
- Lettering fits inside its print; art panels fill theirs. Each print can set its own canvas and decal size (`printSpec`). Panels are ray-cast onto the shirt like the others.
- **New tees at the Rasta Rooster booth (Kaimū market):**
  - **Irie Tribe Tee** (35 KC): white, lettering on the chest, the drum circle across the back, with the tam.
  - **Jah Kingdom Come Tee** (35 KC): black.
  - **Rasta Rooster Kendama Tee** (40 KC): white, the art panel, with a cap and red shorts.
  - Worn with pride: no power-up. They carry the `rasta-rooster` look tag, so a mission can ask for a Rasta Rooster look.
- The booth menu now reads "Kingdom tees and Rasta Rooster tees", and its rack shows white and black tees too.
- Test `t80` (the booth tees, buying and wearing each, front and back prints, the look tags). All earlier tests still pass.

### v3.7: Wardrobe with Kingdom prints, source modules, GitHub Pages

- **Wardrobe (Bag → Wardrobe).** A side sheet (a bottom sheet on phones), with the camera in front of Iziah, slowly turning, so you can see the look.
  - Mix and match by slot from the outfits you own: **Shirt** (it sets the power-up), **Head** (ipu helmet, tam, cap, no hat…) and **Shorts**.
  - Buying or wearing a whole outfit at Savy Studio or the booth puts the full set back on. The mix is saved.
  - Missions can ask for a look: `"outfit": { "tags": ["kingdom"], "hint": "…" }` in `missions.json`. Without it, the ring tells you what to wear instead of starting.
- **Prints on the shirt.** An outfit can carry `print: { front, back }`. Each print is drawn on a 256 px canvas and laid on Iziah's chest or back as a decal ray-cast onto the shirt mesh, 4 mm off the cloth at every point, so it moves with every animation.
  - **crest:** the KHPA seal, the Hawaiian Kingdom coat of arms with its motto (from `art.js`).
  - **crown:** the royal crown illustration from the KHPA project files.
  - **khpa:** "Ko Hawaiʻi Pae ʻĀina" in gold.
  - **motto:** *Ua Mau ke Ea o ka ʻĀina i ka Pono*, across the back.
  - **lattice:** the diamond lattice from the KHPA kapa watermark.
  - The **Ko Hawaiʻi Pae ʻĀina Tee** now shows its gold lettering.
- **New tees at the Rasta Rooster booth (Kaimū market):** Kingdom Crest Tee (40 KC, crest front, motto back), Royal Crown Tee (35 KC), Kapa Lattice Tee (30 KC). Worn with pride: no power-up.
- **Source modules.** `game/puna.js` is now built: `python3 tools/assemble.py` joins `game/src/` in the order of `src/manifest.txt`.
  - `core/` (engine, day/night + save, sky, input + loop), `world/`, `player/`, `story/`, `ui/` and `systems/` (interaction, scene-switcher, missions, prints, wardrobe).
  - The files are plain ES5 pieces of one closure: no transpiler, no bundler, nothing to install. The site still loads one `puna.js`.
  - `--check` fails if `puna.js` is out of date (CI uses it).
  - Systems add per-frame hooks (`FRAME_HOOKS`) and debug hooks (`DEBUG_EXTRA`).
  - How this maps to a TypeScript/Vite layout: `core/engine.js` ≈ Engine, `core/input-loop.js` ≈ InputManager + the frame loop, `systems/scene-switcher.js` ≈ SceneSwitcher, `systems/missions.js` ≈ MissionManager, `systems/wardrobe.js` ≈ WardrobeSystem.
- **Script URLs carry the release** (`?v=3.7`), so a site service worker that caches scripts can't mix old and new game files.
- **GitHub Pages.** The KHPA.io repo deploys from its `main` branch, and every merge to `main` goes live. The game sits at `/explore.html` and `/game/`. A workflow (`.github/workflows/game-check.yml`) checks `puna.js` against `src/`, checks every game script parses, and builds the single-file version as a download on each push and pull request.
- Test `t79` (the booth tees, buying and wearing with front and back prints, the sheet and its preview camera, mix and match, a shirt swap keeping the head, Escape, a mission that asks for a look, the mix surviving a reload). `smoke`, `smoke2`, `t76`, `t77` and `t78` still pass. The decals were ray-cast checked against the shirt mesh: all 162 vertices sit 4 mm off it. How the prints look on Iziah in 3D still needs an iPad check.

### v3.6: mood switches, interiors, data-driven missions, the look

- **Environment manager.** A mission can change the open world's mood with nothing reloaded:
  - The sky runs on a *visual* hour that eases the short way round to the mission's hour (DAWN, MORNING, NOON, AFTERNOON, SUNSET, DUSK, NIGHT, MIDNIGHT or a number). The sun, the dome, the stars and the light all follow, like a short time-lapse. The game clock itself doesn't change, so crops, coquí and the story keep real time.
  - Fog eases to the mission's colour and density, and the weather eases to clear, drizzle, rain or a storm (darker light, full cloud, lightning flashes and a low rumble, at most one flash every few seconds, none with Reduce Motion).
  - About 2.5 s each way (`transitionMs`).
  - The game keeps THREE.Fog (linear) rather than switching to FogExp2: changing the fog type rebuilds every shader, a stutter on the iPad, so a FogExp2-style `fogDensity` d becomes near 0.3/d and far 2/d.
- **Interiors.**
  - The KHPA Office door now fades in 300 ms each way (was 700).
  - Inside, a warm interior light preset takes over within 0.3 s.
  - The island's scenery animation (wildlife, falls, the plume, distant eruption glow, light shafts) rests while you're in; the clock, crops and story keep going.
  - **Door markers:** small gold rings at the office door on Keawe St and at the street door inside. Walk into one and you go through (Hold E still works). A teleport onto a marker doesn't count.
- **Missions are data** (`story.js` → `v36.missions`, plus `game/missions.json` on the web server, same format, read at start; bad entries are skipped). A Mission Manager reads each one and does the switching:
  - An **orange ring** marks where it starts. Walk in and the mood eases over.
  - If the spawn point is far, there's a 300 ms fade and you're moved there.
  - The mission's assets are built while the intro plays: a **letterboxed camera rail** (`cameraPos`, sliding a little toward `cameraTarget`) with the title and a line of dialogue.
  - Then the goal runs, with a small **mission bar** above the controls: **watch** (stay near a point for N seconds; walk far away and it stops) or **reach** (get to a point; it gets the gold beam).
  - At the end: a closing shot, the reward (first time only, up to 25 KC), the mood eases back. The mission's own meshes are released (geometry, materials and textures disposed) once you've moved on, so WebGL memory doesn't grow.
  - Positions are metres from the `relativeTo` place: x east, z south, y above the ground there. Without `relativeTo` they're world coordinates.
  - Every text field is shown as text, numbers are clamped, and unknown fields and assets are ignored.
  - **The first mission is the one in your brief: "Dawn at the Black Sand Cove".**
    - At Kaimū at dawn, in an orange haze (`#e89b6c`, density 0.008).
    - The Kupuna (`npc_elder_01`) says *"Keep your eyes on the horizon. The canoes arrive at first light."*
    - Three double-hulled sailing canoes (`canoe_fleet_group`) come in from the haze while you keep watch, about 35 s, for 3 KC the first time.
    - The canoes are generic waʻa kaulua (twin hulls, cross beams, a deck, two masts with crab-claw sails), the form described by the Polynesian Voyaging Society for Hōkūleʻa. They aren't any named canoe.
  - Assets a mission can switch on live in `MISSION_ASSETS` (puna.js). Add a builder there for a new prop.
- **E is the context key.** Hold E to talk, enter, ride or play; the floating prompt shows [E]. F still works. E still eats when there's nothing to act on. The gamepad stays Ⓐ. Mouse look uses pointer lock: click the game.
- **Far areas sleep.** Each part of the island is 4 km from the next and the camera sees 1.4 km. After the shaders are built, scenery that lies wholly inside one area is gathered into that area's group. A group is hidden whenever the camera is farther than the far plane from all of it, so nothing you could see is ever hidden, and three.js skips that whole subtree. People, the companion, rings, instanced and skinned meshes stay out; anything that moves later is handed back within a few frames. NPCs farther than 260 m skip their animation rig.
- **The look.**
  - **Film look:** ACES filmic tone mapping (exposure 1.1) on the lit world. The sky dome, sun, moon, clouds, labels, rings and the gold beam keep their own colours.
  - **Glow:** a gentle bloom (UnrealBloomPass, threshold 0.82) so markers, lava, lamps and the sun on the water pop. Its three.js r128 add-on files load when Glow is on, from `game/vendor/three-examples/` if they're there, else from cdn.jsdelivr.net. If the frame rate stays under 40 for 3 s, Glow turns itself off.
  - The Bag has **Film look**, **Glow** and **Mission scenes** switches.
  - The hemisphere light was already in (sky and ground bounce, following the time of day).
- **`missions.json` format:** `{"missions": [ { "missionId": "a_b_c", "title": "…", "area": "puna", "relativeTo": "kaimu", "trigger": {"type": "ring", "at": [x, y, z]}, "settingOverride": {"timeOfDay": "DUSK", "weather": "RAIN", "fogColor": "#rrggbb", "fogDensity": 0.006, "sunColor": "#rrggbb", "sunIntensity": 0.8, "transitionMs": 2500}, "cutscene": {"durationMs": 4500, "cameraPos": [x, y, z], "cameraTarget": [x, y, z], "speaker": "kupuna", "dialogue": "…"}, "spawnPoint": [x, y, z], "activeAssets": ["canoe_fleet_group"], "assetParams": {"canoe_fleet_group": {"count": 3, "from": [x, z], "to": [x, z]}}, "goal": {"type": "watch", "at": [x, y, z], "radius": 40, "seconds": 35, "text": "…", "away": "…"}, "outro": {"title": "…", "line": "…"}, "reward": {"kc": 3}} ] }`. The live site needs to serve it next to `puna.html`; the single-file build uses the missions in `story.js`.
- Sources for the canoe form: Polynesian Voyaging Society, [Our Voyaging Canoes](https://hokulea.com/voyaging-canoes/); [Hōkūleʻa](https://en.wikipedia.org/wiki/Hokulea) (twin masts, crab-claw rig).
- Test `t78` (the environment easing and back, storm and flash, bad overrides ignored; the door markers, quick fade and interior light; Hold E; the mission from ring to reward to clean-up, the replay with no second reward, walking away; JSON cleaning and a reach mission; the Bag switches). `smoke`, `smoke2`, `t76` and `t77` still pass. The look (tone mapping, bloom, fog, canoes) needs an iPad check: the test browser draws no 3D.

### v3.5: camera, footwork, interaction and mission rings

- **Spring-arm camera.** The camera hangs on a boom from Iziah's shoulders.
  - The boom is swept out in 24 steps against the terrain, every building (each collider now knows how tall it is), the interior walls and furniture, and indoors the ceiling. Anything in the way pulls the camera in at once; when the way clears it eases back out. It never ends up inside a wall, under the ground or above a ceiling.
  - The KHPA Office has a ceiling now (with four gold-rimmed light panels), and the camera stays inside the rooms instead of looking down over the walls. The street doorway and the lintels over the inner doors are camera-only blockers, so the boom never pokes through them. Kins Lei keeps the camera under its wall tops.
  - Indoors the boom flattens so there is room under the ceiling. Pulled in close, it rises a little to look over the shoulder.
  - Yaw and pitch ease toward your input, so orbiting stays smooth while you move. After a cutscene, a ride or a menu, the camera eases back onto the boom (0.55 s) instead of cutting.
  - **Auto-follow:** sprinting, or riding the mower, with the camera left alone for a second, the boom drifts in behind you. Any camera input (drag, mouse, right stick, arrow keys) hands it straight back to you.
  - The near clip plane is 0.25 (was 0.5), so a close camera doesn't clip Iziah.
- **Footwork (Iziah and Player 2).**
  - **Velocity-matched gait.** The gait runs on distance travelled, measured from where Iziah actually went (sliding along a wall counts, walking into one doesn't). A planted foot moves back exactly as fast as the body moves forward, so feet don't slide. Idle, walk, jog and sprint blend by speed: duty factor 0.6 → 0.24, a longer foot contact as speed rises, cadence about 1.8 / 3.1 / 3.0 strides a second at 3 / 11 / 20 units a second, higher knee lift, more lean, bigger arm drive and bent elbows at a sprint.
  - **Foot IK.** Each ankle is placed on the ground under it with a two-bone IK solve; the pelvis lowers to the lower foot, and each foot tilts to the slope. Standing on a slope, a ramp, a deck edge or a step, one foot sits higher than the other. Kneeling, jumping, hanging from the zipline, hula and the sapling pull layer on top as before. NPCs keep the old clock gait.
- **Interaction.**
  - **One interact sphere.** Everything you can act on still has its reach; of the ones you're inside, the nearest wins, and what you face wins a near tie.
  - **Floating prompt.** A clean prompt floats over the thing you can act on: **[F]** on a keyboard (v3.6: **[E]**, with F still working), **Ⓐ** on a gamepad, **Tap** on touch. A gold ring fills as you hold. Tap and hold the prompt itself on an iPad. The bottom prompt steps back while it shows; locked prompts (night, no coins) are greyed.
  - **Walk-in.** While you hold, Iziah turns to face the person, door, bus or mini-game and walks in to a comfortable distance (2.3 m for a talk), timed to arrive as the hold completes.
- **World triggers.**
  - **Mission rings.** Glowing rings (a band, a soft disc and a rising glow) stand where missions start: teal at Palm Guard, the Dramalani Chicken Run and Coquí Patrol (at night), and gold at the place the current story objective points to. Walk into one and a short letterboxed beat plays (the title, the mission line and a camera sweep, plus a look at the place for the story ring), then the mission launches: the Palm Guard levels, the chicken run, the office door, the bus. A teleport into a ring doesn't trigger it; stepping straight back in doesn't replay it (8 s). The gold story ring plays once per objective (`save.v35.rings`).
  - A gold ring also circles an NPC the story needs you to talk to.
  - **After a conversation moves the story on,** a 2.3 s letterboxed beat looks from behind Iziah toward the new objective (the gold beam stays up) with "New objective" and the line, then hands control back. Beats are skippable like any scene and go into Messages. `save.v35.beats = false` turns the conversation beats off.
- Test `t77` (camera against the office walls, doorway, lintel and ceiling, a building, terrain from 16 low views; the gait at walk, sprint and idle; auto-follow; the floating prompt and the walk-in; the story ring, a teal ring, the cooldown, the beat after the kupuna). `smoke`, `smoke2` and `t76` still pass. 3D looks need a check on the iPad: the test browser draws no 3D.

### v3.4: inside the KHPA Office

- **Walk in.** The door on Keawe St now takes you inside the KHPA Office: a lobby with the counter, the photo booth and the Community Opportunities board, and two offices at the back. It is its own little indoor area (v3.5: with a ceiling, and the camera stays inside the rooms). Walk out the same way.
- **The Minister of Foreign Affairs** (one big Hawaiian, drawn a size up) comes out to the lobby the first time you walk in and welcomes you to his country, Ko Hawaiʻi Pae ʻĀina. After that he's in his office, with the **Aloha Stamp Book**, a game keepsake that pays 3 KC for each part of the island you've been to.
- **The Attorney General** is the Reading Room's keeper (the Archivist), now with his proper title. He's at his desk in the KHPA Office whenever you are inside it, and at the Reading Room otherwise. He always gives advice:
  - a **license check-up** of every game certificate you hold;
  - what to do if the popo stop you in the game, plus a real-life note: be respectful, follow the law where you live, ask a grown-up you trust;
  - a rotating Kingdom tip.
- **Keeping your licenses in order.** The game certificates can now lapse and be renewed:
  - The Motor Vehicle Operator's Certificate, the two registrations and the Merchandise License last 30 game days. Renew them at the counter: 8, 5, 5 and 10 KC.
  - Renewing early adds the days on.
  - What lapses: the mower motor stops (operator's certificate or mower registration), the reef bonus stops (vessel registration), and a lapsed Merchandise License counts as none (taxes, and the popo may ticket).
  - You get reminders 5 days ahead and when one lapses.
  - The ID, the moa registry and the Wallet don't lapse.
  - Saves from before v3.4 get a full 30 days from now.
- **The popo.** When they pull you over, Rooster leans in: *go see da AG at da KHPA Office*. It goes on your missions until you talk to him.
- **Your ID photo.** Chapter 1 now ends inside the office:
  - The Minister welcomes you, the clerk sends you to the photo booth, and you pick a background and a look (smile, serious or shaka).
  - A 3-2-1 countdown, then you keep the photo or try again.
  - The clerk issues your ID and bus pass with the photo on it. It shows as the Identification Certificate in your KHPA certificates.
  - The game draws the photo; no camera on the device is used.
  - Players who already have an ID get a mission to add a photo; it can be retaken any time.
- **Community Opportunities** (the board in the lobby):
  - **In the game:** helping the kupuna, homestead work, Bruddah Duke, the native nursery, Kona, the Moa Gym and the Reading Room, each with a waypoint, plus "more to do" from your missions.
  - **From KHPA:** posts KHPA maintains. Add them in `story.js` → `v34.community`, or in **`game/community-opportunities.json`** on the web server, so the game picks them up without a rebuild. Format: `{ "items": [ { "title": "...", "when": "...", "where": "...", "desc": "...", "url": "https://..." } ] }`, up to 30 items.
  - Only `https://` links are shown. A link asks the player to check with a grown-up before it opens.
- People are roles only (Minister of Foreign Affairs, Attorney General, KHPA Clerk), not real officials. Everything here is game fiction, and the certificates are game certificates.
- Tests: `t76` (the office from the door to the ID, the AG, license upkeep, the popo line, the stamp book, the board, reload inside, old saves) and `smoke2` (Chapter 1 with the Attorney General, the gym, Kona, filing a business, a quiet minute inside).

### v3.3: online Moa Fight in crew rooms

- **Fight a crew mate in real time.** In a crew room, each crew mate's row has a **Moa Fight** button next to Moa battle (Classic).
  - They answer with two buttons, Battle! or No thanks, with no typing and nicknames only.
  - The one who asked is red, the other blue. Each fights with their own picked moa.
  - A win pays 5 KC once a game day (`story.js` → `fight.crewKC`).
- **How it stays fair and smooth (rollback netcode).** Both games run the whole fight, and only inputs travel.
  - Your own input is used 4 steps (1/15 s) late, so the other game usually has it in time.
  - When it doesn't, the game guesses (your crew mate keeps holding what they held). If the guess was wrong, it rewinds and replays those steps with the real input.
  - A game that gets ahead skips a beat now and then so the two stay level. One that's too far ahead waits and shows "Waiting for …".
  - Every 60 steps the games compare a checksum. If they ever differ, the red side's game sends its state and the other takes it.
  - The simulation avoids `Math.exp`, `sin`, `cos` and `hypot`, which can differ in the last digit between browsers (iPad Safari vs Chrome). It uses series built from + and × instead, so both games compute the same numbers.
- **Light on the network.** The ask and the answer go through the crew room. The fight itself gets its own two-player channel (`khpa-crew-F<id>`), so the rest of the room isn't flooded.
  - Inputs go out every 8 steps with recent history, which stays under 8 messages a second per player. That fits the Supabase free plan (100 messages a second per project, so several fights at once).
  - CrewNet has a new event, `mf`.
- **Leaving.** Leave mid-fight and the other side sees "… left the fight", with no winner. A dropped connection (9 seconds of silence) ends the fight the same way. Online the fight can't pause, so Pause only offers to leave.
- **Version check.** Both games must have the same fight rules (version plus a checksum of `story.js` → `fight`). If they don't, the invite is refused with "different version: both reload".
- Tests:
  - `t75`: two players in one crew room (local adapter). It covers no thanks, the version refusal, a real fight to the end with the same final state on both sides and opposite results, crew KC once a day, and leaving mid-fight.
  - A headless netcode check runs with latency up to 250 ms ± 150 ms, a late start and a forced drift. Every case ended identical, and the forced drift was fixed.

### v3.2: Moa Fight, a real-time 3D fighter at the Hilo Moa Gym

- **Moa Fight** (`moa-fight.js`) is a real-time platform fighter in three.js r128 (built-in materials only).
  - Rooster (red) and Big Moku (blue) fight on a floating island above Hilo Bay, with Mauna Kea behind.
  - Run, jump and double jump; attack in a direction (peck, Peck Rush, Wing Flip, Tail Sweep, and four air moves); block.
  - Special moves: Rooster's Spur Spin and Big Moku's Moku Wave. Up + Special is the Wing Boost back to the stage.
  - Hits fill a gold Super meter. Hits add %, and a higher % sends a moa farther.
  - A moa knocked off the island floats back on a cloud and loses a feather. Three feathers each and three minutes. Nobody gets hurt.
- **Built like the BP_FighterBase plan.** Each moa is a `FighterBase` made of components: Movement, Combat, Health, Ability, Animation (procedural poses, no skeletal assets) and Mesh (built from shapes in its own colours).
  - Fighter configs: `rooster`, `bigMoku`, plus `kalakoa` and `lava` for practice.
  - The simulation runs at a fixed 60 steps a second on plain numbers, with a seeded random, so a match replays from its inputs. That is the base for online crew battles next.
- **Controls.**
  - iPad: a stick and Attack, Special, Jump and Block buttons, all at least 68 px. Flicking the stick up jumps.
  - Keyboard: arrows or WASD, J attack, K special, Space jump, L block, P pause.
  - Game controllers: standard mapping.
  - Pause also on tab switch. Screen-reader announcements. Reduced motion turns off screen shake and the blink.
- **The gym.** The gym door and Coach Kimo now offer four choices:
  - **Moa Fight** against Coach Kimo's Big Moku. It starts at level 2 of 9 and goes up a level each time you win at the current level, or you can make it easier.
  - **Practice** with any moa you own. Big Moku joins after your first win.
  - **Classic Moa Smash**, the turn-based battles, unchanged.
  - Rewards: KC for the first win at each level. The Hilo Feather for a win at level 6 or higher. Coach Kimo's daily silver is shared with Classic. Each fight costs a little ʻAi.
- The world pauses while you fight. Tuning is in `story.js` → `fight`. Save key `mf`. Test `t74`, which includes an iPad touch check. `t58` updated for the gym menu.
- Next: online Moa Fight in crew rooms (nicknames only, no chat), more stages, Kalakoa and Lava specials, and a graphics pass on the open world.

### v3.1: Kona, Papakōlea, the archive's art and maps, a Kona homestead, kī at every longhouse

- **Kona by monorail.** Once the Kaʻaahi Kau Lewa is built it runs on to a new station at Kona (Kailua Bay, the pier, Aliʻi Drive; stylised, not to scale). Four short games in `kona-fun.js` (Canvas 2D, big touch buttons, keyboard, pause, screen-reader announcements):
  - **Kayaking** (5 KC): paddle the buoys in order. Honu want 10 ft (3 m) and spinner dolphins 50 yd (46 m); getting closer costs time, and giving them room pays a bonus.
  - **Sailing** a waʻa kaulua (free): you can't sail straight into the wind, so you zigzag (tack) to the upwind flag.
  - **Go-karts** (8 KC): three laps, with gold, silver and bronze times.
  - **Fishing** off the Kailua Pier: undersize fish go back, up to 3 keepers a game day go to your Bag as Fresh Fish (food), and trash comes out of the ocean.
  - Each game costs a little ʻAi. The first clear pays a bonus. Sources are in the `kona` field note (NOAA viewing rules, the spinner dolphin rule, DLNR fishing rules).
- **The Kona kauhale and homestead.** Aunty Clarke helps Kona build the same setup as the others:
  - a longhouse, the digester and the hot water and lights machine, and a Hale Kula;
  - once its lesson (*Kuaiwi: gardens on dry slopes*, field note `kuaiwi`) is held, māla beds, aquaponics, the pantry, the market and classes;
  - a community biogas digester with a mulch bin and methane tank rack beside it.
  - It comes after the monorail, so it is not part of Chapter 5's count and pays no monorail share.
- **Kī at every longhouse.** Each section of every kauhale longhouse (Puna, Hilo, Honokaʻa, Volcano, Kona) gets kī on both sides as it goes up; the kī board opens the field note `ki` (DLNR, Bishop Museum). Ka Lae's longhouse already had kī.
- **Papakōlea, the green sand beach** east of Ka Lae: a bowl cut into an old tuff cone, olivine sand, and a trail down from the rim. Your first visit pays 5 KC and opens the `papakolea` field note (USGS). Leave the sand on the beach.
- **Archive art and maps.** The Reading Room now lists *Art and maps* under the documents and opens each picture in a viewer with zoom, previous/next, alt text, caption and sources. There are picture boards outside the Reading Room, at every Hale Kula (the Hawaiian Government Survey map of the island), and at the Ka Lae Hale Kula and the Kona hale waʻa (the voyaging canoe). The first look at each picture pays 2 KC. Images are in `art.js`; captions and sources are in `story.js` → `archiveArt`. Historical titles are kept as printed. The survey map's date is hard to read, so it has no date.
- Save keys `v31` and `kona`. Tests `t73` (new); `t65` and `t72` updated for the Kona station and the Kona biogas station.

## Tested (v3.0)

- New `t66`: hunger HUD and hints, pōloli rules, niu picking and eating with E, food values and the laulau plate, homesteads opening, classes, beds, aquaponics (pump stops without biogas), kitchen, meal, sunrise market and the hungry-keiki penalty, nursery stock (biogas and hours; Ka Lae on time), the share from the market fund, the field note, and a reload. `t65` was updated for stock-based nurseries and fund-based shares. Full regression t18–t66 runs one test at a time.

## v2.9: Chapter 6 · Kaʻaahi Kau Lewa (native seedlings everywhere, and the homesteads' electric monorail)

**Chapter 6 starts after Chapter 5.** Talk to Aunty Clarke at the Puna kauhale: the four homesteads (Puna, Hilo, Honokaʻa, Volcano) have been saving, and the keiki want a train: an electric one up on a rail, up and down the island. *Kaʻaahi kau lewa* is "elevated train, as the Japan monorail" ([Māmaka Kaiao on Wehewehe](https://wehe.hilo.hawaii.edu/?q=train&l)); *uila* is electricity, electric ([Pukui-Elbert on Wehewehe](https://wehe.hilo.hawaii.edu/?q=uila&l)). But the land comes first.

**Native seedlings in every region.** Each region now has a nursery table and three bare spots (gold rings) on open ground: off the roads, at least 18 m apart and away from busy places. Take that region's seedlings from its table (they only go in that region's spots) and hold F on a spot. +10 KC a seedling, +25 KC when a region is done; the plants grow over a day and a half of game time.

| Region | Plant | Why |
|---|---|---|
| Puna | ʻōhiʻa lehua | The first native tree to grow on young lava ([USGS](https://www.usgs.gov/observatories/hvo/news/volcano-watch-lava-loving-ohia-lehua-pioneer-plant-peril)) |
| Hilo | māmaki | Endemic; one of the best plants for the Pulelehua, the Kamehameha butterfly ([UH Native Plants Hawaiʻi](https://nativeplants.hawaii.edu/plants/pipturus-albidus/)) |
| Honokaʻa | koa | The largest native tree; ocean-going canoes ([DLNR](https://dlnr.hawaii.gov/forestry/info/big-tree/koa/)) |
| Volcano | hāpuʻu | The tree fern of the rain forest at Kīlauea ([USGS](https://www.usgs.gov/media/images/hawaii-volcanoes-rainforest-kilauea)) |
| Ka Lae | ʻaʻaliʻi | Dry, windy places; "He ʻaʻaliʻi au; ʻaʻohe makani e hina ai" ([UH Native Plants Hawaiʻi](https://nativeplants.hawaii.edu/plants/dodonaea-viscosa/)) |

A new field note, *Native seedlings, region by region*, has all five with sources.

**The homesteads pay for the monorail.** When a homestead's three spots are planted, that homestead pays its 100 KC share into the Kaʻaahi Kau Lewa fund. With all four shares in (400 KC), the monorail opens with a scene, +150 KC and the **Kaʻaahi Kau Lewa** badge. Ka Lae's ʻaʻaliʻi finishes the **Native Planter** badge.

**The Kaʻaahi Kau Lewa.** A station in each of the five regions (Puna, Hilo, Honokaʻa, Volcano, Ka Lae) on clear ground, with a straight elevated beam on pylons running 160 m each way and a platform with a teal canopy. Before it opens you see the pylons and platform and the fund. Once open, a white three-car train with a teal and gold stripe shuttles along the beam, and holding F at the station stairs lets you pick a stop: the train zips out to the end of the line, a quick fade, and it glides into the other station. Rides are free (the homesteads paid for it). Settings are in `story.js` → `v29`.

## Tested (v2.9)

- Every region has a nursery and three spots (hidden until Chapter 6), at least 18 m apart and off the roads; every station exists with a walkable exit.
- Chapter 6 opens with Aunty Clarke's scene, then the planting objective. In Puna the nursery prompt, five seedlings, three plantings, the region bonus and the homestead's 100 KC share. Puna seedlings won't go in a Hilo spot. All four shares open the monorail (scene, badge, beam and train shown, Chapter 6 complete). A ride from Hilo to Volcano: the menu lists the other four stops, Iziah is hidden on the train, and arrives at the Volcano station. Ka Lae gives the Native Planter badge. The field note has five sources. After a reload everything planted, the fund and the monorail are still there.
- Every earlier test still passes.

## v2.8: Moa Smash, an indoor Kins Lei, and KHPA Office services

**Moa battles are easier: Attack, Block or Super** (`moa-battle.js`, rewritten). Each turn both moa pick one: **Block beats Attack** (the rush bounces back and your next hit is 25% stronger), **Super beats Block**, **Attack beats Super**. Like Super Smash Bros, the winner bumps the other moa back; every bump adds to its %, and the higher the %, the farther the next bump sends it. Bumped off the floating stage over Hilo Bay, a moa floats back up on a cloud and loses a feather; out of feathers, it sits down for a rest. Nobody gets hurt.
- **Hints:** each trainer's moa gives itself away ("leans forward": Attack?, "puts its wings up": Block?, "starts spinning up": Super?). The Practice Moa's hint is always true; Keiki Trainer Nalu's 9 times in 10; Coach Kimo's half the time.
- **Stage drops** every few turns, grabbed by whoever wins the next exchange: Coconut (next winning hit bumps 50% farther), Pineapple (−15%), Lei (a shield), Mana Star (next Super bumps twice as far).
- **KC power-up stand** at the gym, used up in your next gym battle (up to 3 of each): Coconut Water 8 KC (+1 feather), Poi Power 6 KC (first two winning Attacks bump twice as far), Kukui Shell 6 KC (shield), Kalo Leaf Hints 5 KC (hints always true for 4 turns), Spur Boots 10 KC (Supers bump 30% farther).
- Your moa: Rooster (all-rounder), Kalakoa (heavy, hard to bump off), Lava (bigger bumps). Trainers have 2 or 3 feathers; you have 3. The Moa Training Band (silver merch) now means 20% less bump at the gym.
- **Crew battles** use the same rules; both games still work out each turn the same way from the two moves and a shared seed.
- **Silver:** Coach Kimo pays 1 silver coin for your first gym win each game day, and 2 more with the Hilo Feather.

**Kins Lei is indoors.** A 22 × 16 m gym with a wide door and a ramp, a level floor, the sprung floor, the beam and the trampoline inside, and lei garlands. Kinsley and the keiki are inside (cartwheels on the sprung floor, handstands, jumps on the trampoline). The roof lifts away while you are inside and the camera looks down over the walls. Nine big coconut palms and 28 kī are planted around it.

**KHPA Office services after Chapter 2** (the counter by the door on Keawe St, *Registration & Licensing*). Game services with game coins; the menu says they are not real certificates.

| Service | Cost | What it does in the game |
|---|---|---|
| Identification Certificate | (Chapter 1) | Your KHPA ID and bus pass |
| Motor Vehicle Operator's Certificate | 15 KC | With the vehicle registration: a motor on your mower (walking speed, wider cut) |
| Vehicle Registration · your mower | 10 KC | Needed with the operator's certificate |
| Vessel Registration · Uncle Kalani's canoe | 10 KC | Every finished reef dive pays +5 KC |
| Vital Records · moa registry | 10 KC | +25% XP at the Hilo Moa Gym |
| Business Registration | 1 silver or 25 KC | Your Hale business certificate (KC option is new) |
| KHPA Wallet | free | Lists every certificate in your Bag |
| Treasury window | 40 KC a coin | Trades Kanaka Coin for silver, up to 3 a game day |

**The office door opens the services.** After Chapter 2, holding F at the KHPA Office door opens Registration & Licensing (it used to show the old "Chapter 2 is out on the water" note). Before Chapter 2 the door says the services open after it. Saves from before the Chapter 2 flag existed count as past Chapter 2 once you are in Chapter 3 or later.

**Silver is easier to get:** the Treasury window, Coach Kimo's daily silver, and the kupuna now pay 2 silver for greens too. A mission points you to the office the first time after Chapter 2. Prices and limits are in `story.js` → `v28`.

**KHPA certificates with the gold seal.** Every certificate you hold opens as a card laid out like the KHPA license paper: *Kingdom of the Hawaiian Islands*, *Department of Interior*, License No. (KHPA-G-####), Non-Transferable, the title (Merchandise License for the Hale business; Motor Vehicle Operator's Certificate, Vehicle Registration, Vessel Registration and Vital Record · Moa Registry for the services), Issue Date (the game day), Valid To, Company or Holder, Business Activity, GRANTED, the Registration & Licensing signature line and a gold starburst seal with the KHPA seal in the middle. The top line says *A game certificate from Explore the ʻĀina. Not a real license.* The legal sentence on the real paper is replaced with "Issued at the KHPA Office on Keawe St, Hilo, in the game", and there is no print or download. The card opens right after you file, from **My KHPA certificates** in the Bag, and from **View certificate** at the office. Lettering uses UnifrakturMaguntia and Pinyon Script from Google Fonts (Georgia when offline).

**Share aloha with the popo.** When the popo stop by, Rooster reminds you to welcome them, and you choose **Share aloha** or **A hui hou**. Sharing aloha: Iziah welcomes them to Ko Hawaiʻi Pae ʻĀina ("Here we take care of each other") and Rooster gives a shaka. Sometimes (40% plus community trust / 250) the popo hand back the silver they took: the ticket at this stop and today's taxes, up to 3. With nothing to give back, now and then (25% plus trust / 250) they leave a silver coin for the keiki at the Hale Kula. Certificate holders now get a friendly stop now and then too. Sharing aloha adds 1 community trust. Settings are in `story.js` → `v28.aloha`.

**For review:** the service names follow the KHPA.io Registration & Licensing sections; in the game they only unlock game things. The Treasury is 40 KC a coin, 3 a day.

## Tested (v2.8)

- Kins Lei: the palms and kī are planted; Kinsley is inside on the level floor; walking up the ramp and through the door puts you inside with the roof lifted; Kinsley's prompt works; the side wall holds when you run into it.
- Moa: the power-up stand (prices, KC taken, items saved and used up in the next battle: 4 feathers and a shield); the practice hint is always true; the shield takes a lost exchange; a win with counters; silver once a day; Block beats Attack, Super beats Block, Attack beats Super. Crew battle: both games agree on every turn and finish.
- Certificates: filing opens the Merchandise License card (heading, KHPA-G number, company, activity, the gold seal with the KHPA seal and its ring text, the not-a-real-license line, no print or download); three certificates page with Next. Popo: the choice after a stop; a lucky aloha gives back the ticket and today's tax; A hui hou gives nothing back and the car leaves; an unlucky aloha gets a mahalo; a certificate holder's friendly stop can leave a coin for the keiki. The Treasury shows 40 KC.
- Office: the old business counter before Chapter 2, the mission and the new counter after; all eight rows; the operator's certificate alone does nothing, with the registration the mower has a motor (speed and cut); the canoe pays +5 KC on a reef dive; the Treasury trades three times, closes, and opens again the next day; business filing with KC; the Wallet in the Bag; +25% moa XP with the registry; the mission goes away after the visit.
- Every earlier test still passes.

## v2.7: messages you can read again, Pause, a real sky, Hilo rain and KHPA artwork

**Messages stay up and can be read again.** Toasts now stay on screen for a time that fits their length (4.5 to 10 seconds) and sit on a dark band so they are easy to read. Rooster's lines stay up longer too. Everything said lately (toasts, Rooster, story lines, new objectives) goes into **Messages** (the HUD button or **L**), newest first, with the game time. Any story scene in Messages has a **Watch this scene again** button; a replay never repeats the scene's actions (no teleports, no rewards twice) and does not offer a shaka. In a scene, **◀ Back a line** (or the left arrow / Backspace) shows the line before again.

**Pause.** The HUD **Pause** button or **P** stops the world, the clock, the music, the voices and the toasts. The pause card has Resume, Messages and Replay the last scene. The game pauses itself when the page is hidden (switching apps on the iPad).

**Grass and communities.** Lawn grass never grows on a road or in the water. The Chapter 5 kauhale moved to roomy spots away from the crowd: each site is scored by how far it sits from places, people, hula groups, buildings, lawns and the other kauhale, then checked on the ground (a 72 m square, walkable, fairly level, no road through it). The longhouse, digester, machine, Hale Kula and board are spread further apart so their signs don't overlap. Right now every kauhale is 76 to 130 m from the nearest place or person.

**Camera.** The camera no longer goes inside buildings (like the KHPA Office wall). It pulls in toward Iziah and rises a little to look over the shoulder.

**Sky and weather.**
- A sky dome: deeper blue overhead, the fog colour at the horizon, a warm glow round the sun at dawn and dusk. Stars, the sun and the moon as before.
- Drifting clouds: thick over Hilo, scattered over Puna, few and fast over windy Ka Lae; white by day, pink at dusk, dark at night.
- **Hilo rain:** an afternoon shower (2:30 to 4:30 PM, two days out of three) and an early-morning shower every other day; a light afternoon shower in Honokaʻa some days. The sky greys and the fog closes in. With reduced motion turned on, the sky still greys but no rain streaks fall.
- **Vog** (volcanic haze) over Volcano: a warm grey haze and nearer fog.
- Ripples on the sea, and soft round shadows under Iziah, Rooster and the people.

**KHPA artwork** (from the images you shared):
- The Hawaiian Kingdom coat of arms with the royal mantle over the **KHPA Office** door.
- The two **Golden Shot** labels beside the Golden Shot Bar door.
- The **KHPA seal** over every **Hale Kula** door, on the Rasta Rooster booth at the Kaimū market, and on the title screen.
- The **Ko Hawaiʻi Pae ʻĀina** island-chain map on a board by every Hale Kula. Hold F to read it: a new field note, **Ko Hawaiʻi Pae ʻĀina** (geography and science), shows the map with the archipelago's length, the hot spot and the Pacific Plate, and Papahānaumokuākea. Sources: [NOAA Sanctuaries 2025](https://sanctuaries.noaa.gov/news/2025/noaa-announces-papahanaumokuakea-national-marine-sanctuary.html), [USGS Volcano Watch](https://www.usgs.gov/news/volcano-watch-island-hawaii-sits-end-long-old-chain-125-volcanoes).

**For review:** the Golden Shot label says "TUMERIC" (the usual spelling is turmeric). The game shows your label as it is; the alt text says turmeric. "The Movement" brochure photo is not used, because it shows real people, including a child. Its wording could become an attributed poster if you want. The island-chain map looks like it is based on NOAA's Papahānaumokuākea monument map; please confirm where it came from so the credit line can name it.

## Tested (v2.7)

- A toast is still readable after 3.5 seconds and lands in Messages with a count on the button. Pause: the clock and Iziah stop, the pause card has focus, a toast made while paused stays, L opens Messages from the pause card and Esc goes back, P resumes and Iziah moves again. L and Esc from play.
- Back a line: the line before shows again, and its action (a teleport-type action in the test) does not run a second time. Watch this scene again: the replay starts at the first line, runs no actions, offers no shaka and adds nothing to Messages. Rooster lines are kept. A hidden page pauses itself.
- No grass tuft on any road. All four kauhale are on clear ground at least 55 m from any place, person or hula group, and their buildings are at least 6 m off the road. The camera at the KHPA Office, aimed at the wall, stays outside it.
- Artwork placed (coat of arms, both Golden Shot labels, four seals and four maps); 18 clouds and the sky dome; the rain schedule; rain in Hilo at 3:30 PM; the map board's prompt opens the island-chain field note with the map and its sources.
- Every earlier test (v1.0 to v2.6) still passes.

## v2.6: Nā Kauhale · a longhouse and a Hale Kula in every community

**Chapter 5 · Nā Kauhale** (after Ka Lae keeps itself going). Aunty Clarke brings the Ka Lae way to **Puna, Hilo, Honokaʻa and Volcano**. She stands by each new longhouse (in Hilo she stays at her kauhale lot, and the new longhouse is just up the road). In each community:
1. Meet Aunty Clarke.
2. Raise the longhouse: three sections, 15 KC each.
3. Mow the commons (a lawn beside it) and feed the community's own digester. Your clipping bag works anywhere.
4. Build the hot water and lights machine: a water heater (20 biogas) and a light line (15 biogas).
5. The **Hale Kula** opens with a **learning capacity** of 4 seats. Each classroom adds 4 seats for 2 silver coins (up to 12). Keiki fill the seats, and they keep the digester going (1 biogas a game hour for every 4 seats; the machine burns 1).
6. With 8 seats and the machine running, Aunty Clarke holds the community's lesson: **Mahiʻai on young land** (Puna), **Loko iʻa** (Hilo fishponds and their mākāhā gates), **Paniolo** (Honokaʻa), **Mālama i ka nahele** (Volcano: caring for ʻōhiʻa and stopping Rapid ʻŌhiʻa Death, with a new field note). +40 KC each.
All four: Chapter 5 complete, +100 KC and the **Kauhale Builder** badge (18 badges now). The kauhale board at each site shows its progress. Volcano's kauhale is in the village by the bus stop, well away from the crater; the lesson says the nursery is outside the park.

**Filing the Hale business paperwork is simple now.** After your first silver coins, Rooster and a toast send you to the KHPA Office on Keawe St. Filing is one tap: **File it, 1 silver coin**, with a business name already picked (tap another name to change it). Before you have silver, the office says to do a kupuna job first.

Source for the Volcano lesson: [UH CTAHR, Rapid ʻŌhiʻa Death: how to help](https://cms.ctahr.hawaii.edu/rod/HOW-TO-HELP), [DLNR HISC: ROD](https://dlnr.hawaii.gov/hisc/rapid-ohia-death-rod/).

**For review:** Aunty Clarke appearing in every community (if she is a real person, she needs to okay that), the chapter name Nā Kauhale, and the four lessons' wording.

## Tested (v2.6)

- Aunty Clarke before Chapter 5 (asks you to come back) and Hilo's Aunty Clarke unchanged until then; the Chapter 5 objective and mission; meeting her; three longhouse sections; the commons and the digester; both machine parts; the Hale Kula opening at 4 seats; the menu; a classroom for 2 silver (8 seats); the Puna lesson; keiki biogas over 4 game hours; keiki at the school; Hilo, Honokaʻa and Volcano (the ROD field note); Chapter 5 complete with the badge; reload keeps it all.
- Filing: the office before silver; the first silver (the toast and the mission); the one-tap filing menu; choosing another name; the certificate for 1 silver coin.
- All four sites are on clear, walkable ground (no buildings, people, places, lawns or roads in the way).

## v2.5: Mālama · silver coins, the kupuna, Ka Lae grows up, the reef, the market and the Moa Gym

**Fix: Send Rooster** in the Dramalani Chicken Run did nothing when tapped. The crew report's "Send by email" button (Crew HQ) had the same element id, so the tap went nowhere (Space and R still worked, so keyboard tests passed). The chicken run button has its own id now, and a test checks that no id repeats anywhere in the game.

**Saves that last** (Crew HQ › Save Code). On claude.ai the browser can wipe the game's storage, so progress could vanish on reload. Now: (1) when you are signed in to claude.ai, your game is kept in a private cloud save for your account (a few seconds after progress and when you leave; only you can read it), and a newer cloud save loads on start, or a card asks first if you already have progress here; (2) loading a save code works even with storage blocked; (3) **Save to a file** and **Load from a file** sit next to Copy and Paste. On KHPA.io the game keeps using normal browser storage. Signed out, there is no cloud save, so keep a file or a save code.

**Music for every area** (`area-music.js`, all original, played live in the browser): Puna Roots (one-drop reggae), Hilo Rain (slack-key style), Hāmākua Waltz (paniolo style), Kīlauea (drone and low drums), ʻIolani (stately chords, on the palace flight), Ka Lae Wind, Under the Reef (snorkel), Moa Battle (gym), and the Kaimū Market Band with the Sunday drum circle mixed in by distance. Crossfades between areas; quieter in scenes; off during Kula Mele. Bag › Music turns it off and on.

**Chapter 4, the new way.** No more villages popping up around the island. After Hoʻoulu:
1. **Mīkini Wai Wela** (hot water and lights machine) by the digester: four parts paid in stored biogas. It burns 1 biogas a game hour; hot water steams over every hale and lamps light at night.
2. **Hale Kula**: Kumu Hōkū opens the school once there is hot water and light. The keiki learn four trades, each started by real work: **Mahiʻai** (3 bags of mulch), **Kamanā** (the stone wall), **Ikehu** (2 methane tanks; then the keiki feed the digester themselves, +3 biogas an hour), **Aquaponics** (the first greens). After each class, keiki work at that spot. All four: "Ka Lae keeps itself going" and Chapter 4 is complete. (Saves that grew villages in v2.3/v2.4 keep their chapter reward and pick up the new steps.)
3. **Rooster eats grass**: on any lawn he pecks the tufts around him and his clippings go in your bag.
4. **Pigs and the pā pōhaku**: at night, feral pigs at Ka Lae dig up kī (replant with Hold F). Build the dry-stacked stone wall around the kauhale: stones from rock piles, kiawe posts from kiawe trees (they grow back the next day), five stretches. Once it is done, the pigs stay out.
5. **Mulch and methane**: 30 clippings make a bag of mulch at the mulch bin; 20 biogas fill a methane tank at the machine.
6. **Ka Lae Reef Snorkel** (`reef-snorkel.js`) from the reef steps: Reef ID (spot 5 kinds of fish), Clean the reef (8 pieces of ʻōpala), Uhu survey (3 uhu, then the honu from 3 m+). Air, the Ka Lae current, look-no-touch coral, honu space. The survey starts the **aquaponics**: tank, grow beds, a pump that runs on the machine, fingerlings from Kuleana Feed & Hardware (Hilo), greens every 6 game hours.

**Silver coins and the kupuna.** The three old village sites are kupuna yards now: Tūtū Malia (Puna), Uncle Sonny (Hilo), Aunty Lehua (Honokaʻa). Each asks for one job a day (lawn care, mulch, a methane tank, or greens) and pays in **silver coins** (shown next to KC). Silver buys merch at the **Emporium merch counter** in Puna (silver only), and each item helps in a mini-game: Golden Egg Scoop (chicken run), Grip Tape (Kins Lei), Board Wax (Honoliʻi Surf), Red-light Headlamp (Coquí Patrol), Long Fins and Low-volume Mask (reef), Training Band and a red, gold and green bandana (moa battles), an ipu charm.

**Your Hale business and the KHPA certificate.** Register it at the KHPA Office on Keawe St (Registration & Licensing; from v2.6 it is one tap and 1 silver coin). After Chapter 3, without the certificate, a job can bring a popo stop (a warning the first time, then a 1-silver ticket) and a quarter of the pay goes to taxes. With it, the popo wave. **Game rule only**: the certificate card says real-life business rules are different and grown-ups can ask the KHPA office. Nothing in the game claims a real exemption.

**Kaimū Farmers Market** (after Chapter 3, 8 a.m. to 4 p.m. game time): the Kaimū Market Band on stage, a fruit stand, Ohana Bloom protea, the **Rasta Rooster booth with the Ko Hawaiʻi Pae ʻĀina tee** (navy and gold, 45 KC, +20% gather) and the Rasta Rooster tee, and your own Hale business stall (sell greens and mulch for KC). Every 7th day (Sunday) the Irie Tribe Sunday Funday drum circle plays.

**Hilo Moa Gym** (`moa-battle.js`, Banyan Drive): friendly turn-based moa battles. Nobody gets hurt: moves are crows, struts, flaps and hops, and a moa whose Spirit runs out sits down for a rest. Crow beats Strut, Strut beats Flap, Flap beats Crow. Coach Kimo, practice, three trainers, then Coach Kimo for the Hilo Feather badge. Your moa level up; Kalakoa joins after Day 3 of the chicken run, Lava after Trainer Pōhaku. **Crew battles**: in a crew room, tap "Moa battle" next to a crew mate; they get two buttons, Battle! or No thanks. Only the moves travel over the network, and both games work out each turn the same way from a shared seed. No typing, no chat.

**New crew badges** (17 now): Kupuna Helper (5 kupuna jobs), Reef Friend (3 stars on a dive), Hilo Feather (beat Coach Kimo).

Sources (field notes in the game): [NOAA marine life viewing distances](https://www.fisheries.noaa.gov/topic/marine-life-viewing-guidelines/guidelines-and-distances), [UH Exploring Our Fluid Earth: parrotfish and sand](https://manoa.hawaii.edu/exploringourfluidearth/physical/coastal-interactions/beaches-and-sand/weird-science-parrotfish-and-sand), [Hawaiʻi Act 104 (2018), sunscreen](https://data.capitol.hawaii.gov/sessions/sessionlaws/Years/SLH2018/SLH2018_Act104.pdf), [Kumukahi: Uhauhumu Pōhaku](https://kumukahi.org/units/na-kanaka/oihana/uhauhumu-pohaku), [CTAHR Common Forest Trees: kiawe](https://www3.ctahr.hawaii.edu/gsp/doc/Forestry/Little_Skolmen_CFT/CFT_Prosopis_pallida.pdf), [UH Sea Grant: Farming on a loop](https://seagrant.soest.hawaii.edu/farming-on-a-loop-2/), [Kalākaua coinage](https://en.wikipedia.org/wiki/Kal%C4%81kaua_coinage).

**For review:** Hawaiian names (Mīkini Wai Wela, Hale Kula, Kumu Hōkū, the trade names mahiʻai, kamanā, ikehu), the fictional kupuna and gym trainers, the Ohana Bloom stall and the Irie Tribe drum circle (your brands), the popo lines and the certificate note.

## Tested (v2.5)

- **Send Rooster:** tapped on a touch screen, Rooster dashes; the crew report button keeps its own text; no element id repeats after every mini-game builds its screens.
- **Ka Lae:** biogas stored; the four machine parts; the machine scene and +30 KC; the burn per game hour; Kumu Hōkū and the Hale Kula; mulch and the Mahiʻai class; tanks and Ikehu (keiki gas +3/h); a pig digs up kī, replant; stones, kiawe posts and all five stretches of wall (pigs stop, the wall blocks); Rooster grazing; the reef intro and all three dives (stars, KC, the badge, field note); aquaponics parts, fingerlings, planting, growing, harvest; the last class and Chapter 4 complete; reload.
- **Silver:** the kupuna before and after the mower; a lawn job mowed (with Rooster's help), paid in silver; a methane job after Chapter 3 without a certificate (taxes, popo warning, then a ticket); registering at the KHPA Office; the popo with a certificate; no taxes after; the merch counter (silver only) and the perks in the chicken run and Honoliʻi; the Bag line and the music switch.
- **Market:** closed before 8; the opening scene; the band, vendors and market music; every stall; the Rasta Rooster booth and the KHPA tee (bought, worn, +20% gather); Savy Studio hides it until owned; selling greens; the drum circle on the 7th day.
- **Moa:** Coach Kimo's scene; the gym menu; type chart; a turn by hand; the whole ladder, unlocks and the badge; a crew battle between two players in one room (every turn the same on both screens), leaving mid-battle, "No thanks", a forged message ignored.
- **Saves:** storage blocked; the cloud save written and restored on reload; a newer cloud save on the title screen and the card after Begin; keep this one; a save code loaded with storage blocked; save to a file and load it back; no runtime at all (KHPA.io).
- **Regression:** all earlier tests (the v2.3 village test now checks that mowing a site grows nothing), and the v2.5 tests on the single-file build too.

## v2.4: Rooster's voice and talk story (and v2.3.1: no more frozen game)

**v2.3.1, the Palm Guard freeze.** We could not make it freeze on the test machine (no iPad graphics there), so this release goes after the likely causes and makes sure a problem can't stop the game:
- The frame loop now asks for the next frame first and runs each part of the frame on its own. If one part breaks, the rest keeps going, and a small "Something glitched · tap to copy the details" chip appears. Tapping it copies the error for a crew report or an email.
- If the iPad drops the 3D view (it runs low on graphics memory), the game waits for it to come back. If it isn't back in 4 seconds, a card offers "Restart the game", and progress is saved first.
- Lighter on tablets: no multisampling on touch screens (it uses a lot of graphics memory); the shaders are built behind the title screen instead of mid-game; extra hula dancers are built one per frame instead of all at once; the Palm Guard bar no longer rewrites the page every frame.

**v2.4, Rooster's voice.** Rooster now talks **island style** (Hawaiʻi Pidgin with a little Caribbean Rasta spice) or **plain English**: switch in the Bag ("Rooster talks") or on any talk-story card. Directions and hints stay plain; in island style he sometimes starts a hint you ask for with "Eh!", "Shoots!" or "Wah gwaan!". Sunrise, sunset and the area welcomes come in his voice.
- **He notices things** (at most one line every 45 seconds, never in scenes or menus, only with Rooster tips on): KaRas, Savy Studio, Kins Lei, Honoliʻi, the digester and turbines at Ka Lae, Mamacita's farm, your mahiole or Rasta Rooster Tee, a sapling pulled, a coquí caught, mowing, a beetle down at Palm Guard, Kanaka Coin milestones, hula with 5+ mana, standing still too long.
- **Talk story with Rooster:** eight sourced history talks, offered at the right place with a "Talk story" button (or H, or RB on a gamepad): One Kingdom (Kamehameha I statue), The Kingdom on paper (Reading Room), Sovereignty restored 1843 (Kaimū), The Bayonet Constitution 1887 (the sugar story stone in Honokaʻa), January 17, 1893 (the KHPA Office), The Queen in her palace (after the ʻIolani Palace flight or at the KHPA Office), Kūʻē: 21,269 names (KHPA Office) and From 1959 to today (Ka Lae lookout or KHPA Office). Each pays 3 KC the first time and stays in the Bag. Claims are said as who said them (President Cleveland, the 1993 Apology Resolution, the Queen), and the overthrow talk ends with the other side (the 1894 Morgan Report and the 2009 Supreme Court ruling) and asks players to think for themselves.
- All lines are in `story.js` → `roosterTalk` (`areas`, `quips`, `stories`), each with an island-style and a plain version. The character guide (personality, voice rules, the word list, when he speaks, the eight talks with sources, a checklist for new lines) is a shared doc.

Sources for the talks: [Public Law 103-150 (Apology Resolution)](https://www.govinfo.gov/content/pkg/STATUTE-107/pdf/STATUTE-107-Pg1510.pdf), [Overthrow of the Hawaiian Kingdom](https://en.wikipedia.org/wiki/Overthrow_of_the_Hawaiian_Kingdom), [Blount Report](https://en.wikipedia.org/wiki/Blount_Report), [Apology Resolution](https://en.wikipedia.org/wiki/Apology_Resolution), [1887 Constitution](https://en.wikipedia.org/wiki/1887_Constitution_of_the_Hawaiian_Kingdom), [1840 Constitution](https://en.wikipedia.org/wiki/1840_Constitution_of_the_Kingdom_of_Hawaii), [1852 Constitution](https://en.wikipedia.org/wiki/1852_Constitution_of_the_Kingdom_of_Hawaii), [Independence Day (Hawaii)](https://en.wikipedia.org/wiki/Independence_Day_(Hawaii)), [Ka Wai Ola: Lā Hoʻihoʻi Ea](https://kawaiola.news/ea/la-hoihoi-ea-our-first-national-holiday/), [Kūʻē Petitions](https://en.wikipedia.org/wiki/K%C5%AB%CA%BB%C4%93_Petitions), [Liliʻuokalani](https://en.wikipedia.org/wiki/Lili%CA%BBuokalani), [Kamehameha I](https://en.wikipedia.org/wiki/Kamehameha_I), [Hawaii Admission Act](https://en.wikipedia.org/wiki/Hawaii_Admission_Act), [Hawaii v. Office of Hawaiian Affairs](https://www.law.cornell.edu/supct/cert/07-1372).

## Tested (v2.4)

- **Freeze guard:** a broken part on purpose (the grass mesh removed): frames keep running, you can still walk, the chip appears and copies the details; the 3D-view card appears after 4 seconds without graphics. A 40-second Palm Guard Hard run on an iPad-sized touch screen (stick held, Jump and Act tapped together, mana pulses): no errors, no slow frames.
- **Rooster:** island style by default; openers on every other hint; area welcomes in his voice; quips and their cooldowns; the KHPA Office offer, the button and H; the overthrow talk (9 cards, style switch on a card, sources, +3 KC); the Queen's talk waits a minute, then comes at the office; the palace flight offers it on its own; journal list (told and where the rest are told); plain English (no openers); sunrise line; the 250 KC milestone; reload; an old save gets the new settings.
- **Regression:** all earlier tests.

## v2.3: crew rooms online, Kins Lei keiki gymnastics, mana that spreads, and Chapter 4 · Hoʻoulu at Ka Lae

**Crew rooms (online, parent-approved).** A new **Crew Room** tab in Crew HQ (K). It stays off until a parent ticks "I'm a parent or guardian, and crew rooms are okay on this device" (a device setting, kept out of save codes). A grown-up taps **Make a room code** (six letters and numbers that are hard to mix up, like K7M-2QX), copies the invite text and sends it to the crew's parents; everyone types the code and taps **Join room**. In a room:
- you see each other as figures in your crew color with a nickname tag, in the same area (Puna, Hilo and so on). The crew list says where each crewmate is.
- the only thing you can send is four signals: shaka, wave, "over here" (a light beam over you) and help (a red beam). Use keys 1 to 4, the gamepad's d-pad, or the buttons under your coins. There is no chat, so nobody can type anything to anyone.
- small moments show up for the crew ("Lava Kid pulled an albizia!", a coquí caught, a story stone uncovered).
- up to 8 players. The grown-up who made the room can take someone out (that device can't rejoin that code until the page is reloaded; for a real problem, make a new code and share it only with the crew).
- nicknames come from the Crew Card; one that looks like an email or a phone number is refused. Nothing is saved anywhere: no accounts, no database tables, no messages kept. A throwaway id is made for each visit.

How it works: `game/crew-net.js` uses Supabase Realtime (Presence for who is in the room, Broadcast for positions and signals) on the project **khpa-crew-rooms** (free plan, us-west-1). It loads `@supabase/supabase-js` 2.45.4 from jsDelivr the first time someone joins a room. The key in the file is the project's public "anon" key, made to sit in web pages; it has no access to any data because the project has no tables. Positions go out about twice a second while you move (less in a full room), well under the free plan's 100 messages a second and 200 connections. Supabase pauses free projects after about a week of low activity: if rooms stop connecting, open the project in the Supabase dashboard and choose Resume project (or ask Claude). Crew rooms work when the game is played from KHPA.io; the claude.ai preview may block the connection.

**Kins Lei Keiki Gymnastics (Hilo, Keawe St).** Kinsley's keiki gymnastics studio, with a lei of flowers across the front and three keiki tumbling on the mat outside in the daytime (a cartwheel, a handstand, star jumps). Talk to Kinsley for the keiki course (`game/kins-lei.js`): **Floor** (tap Go as each ring meets the circle: forward roll, cartwheel, round-off, handstand, jump half turn), **Beam** (keep the dot in the green with ◀ ▶, tap Go for the arabesque) and **Trampoline** (tap Go as you land to bounce higher, then at the top for a tuck, star and pike jump); every event ends with "stick the landing". Up to three stars each, no failing: a wobble just costs points. Two levels: Keiki (fewer moves, slower rings, a calmer beam) and Pro. First stars pay 10/15/20 KC; two stars or more in all three earns the **Kins Lei**, a ribbon lei (+25 KC). A three-star event earns the crew badge "Stuck It!". Kinsley's lines and the event settings are in `story.js` → `kinsLei`. At night the keiki go home and Kinsley says class is over.

**Mana spreads.** As your mana meter fills, the hula spreads: every hula group gains a dancer at 5, 10 and 15 mana, and from 10 mana neighbors start their own community hula at the Hilo kauhale and at KaRas, then (15 mana) on the Bayfront and on Māmane St. This follows the highest mana you have reached, so spending mana at Palm Guard never sends dancers home. **People glow with your mana:** whenever you talk with someone, you both glow and rings of light radiate out along the ground; the glow and the rings grow with the mana you have right now (none at 0). From 10 mana, people near you glow softly, and the hula groups shimmer. Settings: `story.js` → `manaSpread`.

**Chapter 4 · Hoʻoulu ("to grow, to cause to increase"; title for your review).** Opens when Chapter 3 is complete (crew testers can redeem the crew code **HOOULU**). 
1. Take the new Highway 11 bus from Hilo (next to the volcano bus, needs the KHPA bus pass) down to **Ka Lae (South Point)**: a new area, a windswept grass plain sloping down to low sea cliffs at the point, with wind turbines on the rise (stylised, not to scale), and a lookout sign at the point.
2. Meet **Uncle Kalani** (fictional) at the **community longhouse**, built with the harbor fund (the Kingdom's 5% from Chapter 3). He gives you kī cuttings and a push mower.
3. **Plant kī along both sides of the longhouse** (8).
4. **Mow the grass.** Walk onto long grass and the mower comes out by itself; you push it a little slower than walking. Each tuft drops smoothly as the reel passes, clippings fly out behind, the cut grass turns light or dark by the way you push (lawn stripes), with a soft reel whirr, little snips and a light buzz on phones. Grass grows back after about four minutes. Your clipping bag holds 300 (shown under your coins).
5. **Feed the biogas digester** by the longhouse. Biogas made lights the **stove** (a blue flame) at 40, the **lamps** at 110 (lit at night), and at 180 **Hoʻoulu**: in a scene the longhouse comes apart, section by section, and each part becomes its own hale (hale noa, hale ʻāina, a fishing gear house, a hale waʻa toward the shore, the cookhouse with the stove), with kī around each.
6. **Grow villages:** take the mower to the wild grass at three sites (Puna near the hula lot, Hilo past the kauhale, Honokaʻa above Māmane St). Mow most of a field and a village rises there: three thatched hale, a garden and a small digester. All three complete the chapter (+100 KC, trust +10).
Rewards: kī 10, stove 20, lamps 25, Hoʻoulu 40, each village 30 KC and trust +4. Settings: `story.js` → `ch4`; scenes in `cutscenes` (`toKalae`, `kalMeet`, `kalStove`, `kalLights`, `kalHooulu`, `ch4Done`).

Sources: Ka Lae facts (southernmost point of the 50 states, National Historic Landmark since 1962, canoe mooring holes, a heiau and fishing shrine, one of the earliest settlements): [Wikipedia: Ka Lae](https://en.wikipedia.org/wiki/Ka_Lae), [NPS: South Point Complex](https://www.nps.gov/places/south-point-complex.htm). Kī planted around homes for good luck; leaves for laulau, thatch, rain capes and lei: [Canoe Plants of Ancient Hawaiʻi: Kī](https://canoeplants.com/ki.html). Kauhale and its separate hale (hale noa as the family sleeping house, the largest): [Images of Old Hawaiʻi: Kauhale](https://imagesofoldhawaii.com/kauhale/). Hoʻoulu ("to grow, sprout, propagate; to cause to increase"): [Wehewehe, Pukui-Elbert: ulu](https://wehe.hilo.hawaii.edu/?q=ulu). Mowed grass as an anaerobic digestion feedstock for biogas and a digestate fertilizer: [Chiumenti et al. 2019, Energies 12(17):3244](https://ideas.repec.org/a/gam/jeners/v12y2019i17p3244-d260175.html).

## Tested (v2.3)

- **Crew rooms** (two and three pages in one browser over a local stand-in for the network, `?crewnet=local`): off by default; the parent box turns it on and is remembered; a bad code is refused; make a code, join as host (HUD strip, "Crew Up" badge); a nickname that looks like an email is refused; the code is formatted as you type; both see the same list; a crewmate's figure appears in the same area and hides when they go to Hilo; the list shows where each one is; "over here" shows a toast and a beam; keys 1 and 2 send (with the one-a-second limit); a sapling pull is announced; the host takes someone out, who can't rejoin that code; a forged take-out from a non-host is ignored; a ninth player is turned away; leave; turn off. The real Supabase connection could not be reached from the test machine: it needs a try on KHPA.io.
- **Kins Lei:** the studio, Kinsley and the three keiki (moving by day, gone at night); the meet scene; all three events played with real key timing (floor 100/100, beam 100/100, trampoline 113/119); a player who does nothing still finishes with one star; rewards, the ribbon lei and the badge; pause; the night line; reload. Beam balance checked with simulated slow and quick reactions on both levels.
- **Mana:** dancers added at 5, 10 and 15; community hula at 10 (day only); tier toasts; spending mana keeps the dancers; the glow (0 at no mana, stronger with more), rings while talking, soft glow near people at 10+; reload.
- **Chapter 4:** locked before Chapter 3 is done; opens after; the bus to Ka Lae; the terrain (sea at the point, cliff top about 10 m, grass inland); Uncle Kalani and the mower; eight kī; mowing with real key input (mower out on the grass, 0.6 speed, tufts cut and counted, the bag fills, mower away off the grass); three digester feeds (stove, lamps, Hoʻoulu scenes); the split; the three villages grow; chapter complete with the right KC; reload keeps it all; the HOOULU crew code.
- **Regression:** all earlier tests pass.
- **Still needs real devices and a real browser with 3D:** how the new area, grass, glow and keiki look on screen (the test machine draws no 3D), mower feel, and crew rooms over the internet.

## v2.2: Chapter 1 lore, controls for every device, and playing together

**Story stones (Chapter 1, Ka Huakaʻi).** The 14 history markers are now story stones to discover instead of text panels. Each starts hidden as a mossy stone with a soft glint. Walk within about 20 m to find it ("You found a story stone!", and Rooster's first tip), then hold Act to brush it clean: the marker rises and the story plays as short cards, one paragraph at a time, on a parchment card with big type (title, each paragraph, the quote, then sources and +3 KC). Back/Next, arrow keys or the d-pad turn cards. The full map shows a "?" for stones not yet found. The Kuleana task now reads "Uncover 3 story stones". Every word on the cards is the sourced text from `history-markers.js`, unchanged. Reading Room documents open in the same card viewer (title, each excerpt, the context, then the link to the full document). Saves that had read markers keep them uncovered.

**Kūpuna storytellers and voices.** Two new storytellers (fictional elders, not real people) stand at Wailoa in Hilo and on Māmane Street in Honokaʻa; with the kupuna at Kaimū, they tell you where the nearest hidden story stone in their area is ("There is a story stone near Kamehameha I statue · Wailoa"), and thank you when you have found them all. **Voices:** dialogue and story cards are read aloud with the device's own text-to-speech (each speaker has their own pitch and pace; the stories are read by an elder's voice). A small helper says Hawaiian words the Hawaiian way (Kamehameha → kah-meh-hah-meh-hah, Hawaiʻi → hah-why-ee); ʻōlelo Hawaiʻi passages are shown but not voiced. Voices: On/Off in the Bag and on every story card. These voices are placeholders: real recordings of kūpuna, with their permission, should replace them (`story.js` → `lore.voices`).

**Moʻolelo journal.** The Bag lists every story stone you have uncovered (n of 14); tap one to hear it again.

**Controls for every device.** The game follows what you last used:
- **Touch** (iPad, phones): the stick and buttons, plus new options in the Bag: Large buttons, Left-handed (stick on the right, buttons on the left) and Vibrate (Android; iPads have no vibration).
- **Keyboard** (PC, Mac, an iPad keyboard): the on-screen buttons hide and a key strip shows what you can press right now (F act, Space jump, Shift run, B Bag, K Crew HQ, N map, H hint; in scenes Space next / Esc skip; at a young albizia Space chop; in menus Tab / Enter / Esc). Prompts say "Hold F".
- **Gamepad** (Xbox, PlayStation, Switch Pro; Bluetooth or USB): left stick move, right stick look, Ⓐ act (hold), Ⓧ jump, RT run, Ⓨ Bag, View Crew HQ, Menu map, RB hint, LB binoculars, LT mana pulse at Palm Guard. In menus the d-pad moves, Ⓐ selects, Ⓑ goes back; in scenes Ⓐ next, Ⓑ skip; the koʻi, hula, zipline, helicopter and the Kula Mele, surf, chicken run and Coquí Patrol games take the d-pad, Ⓐ and Ⓑ. Prompts say "Hold Ⓐ".

**Play together (local co-op).** Bag › Play together › Add Player 2, then Player 2 presses Ⓐ on a second gamepad, or Enter on the keyboard (arrow keys move, Enter acts, Right Shift runs; Player 1 keeps WASD and F). Player 2 (orange crew tee, "P2" tag) pulls albizia saplings and catches coquí with you; everything goes into the same game. The camera frames both players and pulls back as they spread out; a Player 2 who wanders too far, or into another area, pops back beside Player 1. Same device only: nothing online.

**Bigger surf buttons.** In the Honoliʻi Surf game the Up and Down buttons (left thumb) and Trick (right thumb) are now 96 px tall on an iPad (they were 56) and 72 px on a phone; Pause stays small in the middle so it isn't hit by accident. The wave view shrinks a little to make room.

**Quick feedback after 30 minutes.** Play time counts while the game is on screen. At 30 minutes, at a calm moment (never during a scene, menu or mini-game), a card asks two quick things: a 1 to 5 star rating and the best parts (tap any of nine), plus one optional line ("One thing to change"). Send opens the device's email app to info@rastarooster.com with the answers, play time and how you play (touch, keyboard, gamepad, two players); Later asks again after 30 more minutes; No thanks never asks again. Text that looks like an email address or phone number is refused, and the card says "Under 13? Ask a grown-up to send it." The full survey is a link at the bottom.

**Online multiplayer: options (not built; needs your decision).** Playing on separate devices needs an online service, and the players are kids, so it waits for approval:
1. **Crew rooms on a realtime service** (for example Supabase Realtime): a parent makes a private room code; crewmates see each other's avatars and positions and send preset emotes (shaka, wave) but no free-text chat; nicknames only; nothing stored after the session. Recommended. Needs a new third-party service (an account, possibly a cost) and a privacy note for parents.
2. **Peer-to-peer on the same Wi-Fi** (WebRTC with a small connection service): good for a crew session in one room; still needs a connection service and does not work across some networks.
3. **Your own game server** (for example Cloudflare Durable Objects): the most control, the most work.

## Tested (v2.2)

- **New tests:** story stones (hidden at the start; found at about 20 m with a toast and Rooster; hold Act to brush; six story cards for the Splintered Paddle with the right text; the quote card voices only the English lines; +3 KC once, not on a second listen; back, arrow keys and Esc; the journal lists it; Voices off speaks nothing; the kupuna and the Hilo storyteller give hints and say when all are found; Reading Room documents as four cards and back to the list with Read ✓; reload; an older save's read markers stay uncovered); controls (touch → keyboard on a key press → gamepad on a button; the strip and prompts change; gamepad pull, move, look, jump, Bag, d-pad focus, Ⓑ close, story cards, cutscene skip, chop; back to touch on a tap; Large buttons and Left-handed move the stick and save); co-op (Add Player 2, a second gamepad joins, Player 2 moves while Player 1 stays, the camera aims between them, Player 2 pulls a sapling, catches up from 200 m; keyboard Player 2 joins with Enter, moves with the arrows, and Player 1's camera no longer turns with them).
- **Regression:** all earlier tests pass.
- **Surf and feedback:** the surf buttons measured at iPad and phone sizes (all fit, no sideways scroll); the feedback card waits for 30 minutes of play (not on the title screen, not during a scene), needs a rating, refuses a phone number, writes the email text, asks again after Later, never after Send, and the play time survives a reload.
- **Still needs real devices:** how the voices sound (they differ by device), gamepad feel on real controllers, and two players on one screen.

## v2.1: Crew HQ for the Keiki Design Crew

A home screen for the kids who playtest and help design the game. Bag → **Crew HQ** (or K). Bright, chunky game-menu style in the player's crew color: an original look, with no other game's branding. Everything stays on the device; nothing is sent unless a parent sends a crew report. Parent guide: the "Keiki Design Crew: Parent Handbook" doc.

- **Crew Card.** A made-up nickname (text that looks like an email or phone number is refused), a blocky crew avatar, a rank and XP bar (Rookie, Scout, Builder, Designer, Lead Designer, Crew Legend), six crew colors, and 12 badges: Crew Member, Code Cracker, Backup Boss, Lab Tinkerer, Code Sharer, Reporter, Bug Hunter, Idea Machine, Forest Friend (ʻamakihi back in Puna), Night Owl (Coquí Patrol Night 3), Royal Look (Kanaka Royal Helmet) and Shipped!. XP = badge XP + 5 per finished mission + 10 per crew report (one a day). Badge and rank-up pop-ups; reduced motion respected.
- **Crew codes.** Redeem a code on the card. The starter code **KEIKICREW** unlocks the Keiki Crew Tee and cap in the crew color (it then shows in Savy Studio too). When a crew idea ships, add a code to `story.js` → `crew.codes` (for example `HONUNIGHT: { badge: 'shipped', kc: 30, text: '...' }`) and send it to the crew.
- **Save Code (simplified).** Two buttons with three-step guides: **Copy my save code** (paste it in Notes: that's the backup) and **Paste and load** (reads the clipboard; tap once more because it replaces the game on that device; a paste box appears if the browser won't read the clipboard). The code only carries what differs from a new game and is compressed: `KHPA2-…`, about 300 to 500 characters (it was 2,250). Kids never type it; "Show my save code" is there if Copy fails. Older `KHPASAVE1:` codes still load.
- **Crew Lab.** 13 sliders over numbers in `story.js` (walk speed, jump, chop marker speed, gold zone, misses, KC per young albizia, Coquí Patrol time and traffic, pigs in Puna, pig speed, day length, eruption run time, hula mana). "Use these settings" restarts with them; "Back to normal" undoes everything; a **share code** passes them around: short and readable, one letter per slider plus its value, like `LAB-W1.5-P0` (walk 1.5x, no pigs). Each slider shows its letter (W walk, J jump, S chop speed, Z gold zone, M misses, K coin, T Coquí time, C traffic, P pigs, R pig speed, D day length, E eruption run, H hula mana). Kids can read a code out or type it (`lab w1.5 p0` works); older `KHPACREW1:` codes still load. A "Crew Lab on" tag shows in the story panel while any setting is changed. New file `crew-lab.js` (loads after `story.js`, before `puna.js`); it never changes the game files.
- **Three kinds of codes**, explained on the Crew Card and in the parent handbook: save code (the whole game; copy and paste, never type), share code (Crew Lab settings; short), crew code (a reward, like KEIKICREW).
- **Crew Report.** Nickname, job today, the five huddle questions and a bug box; optional save code and Lab settings; a parent ticks "A parent or guardian is sending this", then Send by email (to info@rastarooster.com) or Copy report. Long reports put the save code on the clipboard to paste in.

## Tested (v2.1)

- **New tests:** save codes (the short code carries the game exactly: zero differences between the backup and what loads; Paste and load rejects junk on the clipboard, then loads the backup in two taps; the paste box appears when the clipboard is empty; an old long code still loads); share codes (`LAB-W1.5-Z2-K20-T1.3-P0`, copy, typing `lab w1.5 p0`, a bad code refused); the Crew Lab (13 sliders in 5 groups; applying walk 1.5x, pigs 0, gold zone 2x, Coquí time 1.3x and KC 20 changes the game after the restart, including the chop reward; settings code round trip; bad code refused; back to normal); the report (needs a nickname, refuses an email and a phone number, needs the parent box, attaches the save and settings codes); Crew HQ (K opens it; nickname; bad and repeat codes; KEIKICREW unlocks the tee; color radio group with arrow keys; wearing the tee; badges from crew actions and from play; rank-ups Scout → Builder → Designer; one report counted per day; Savy Studio shows the tee only once unlocked; everything survives a reload; at phone width the tabs wrap to two columns, no sideways scroll, every button at least 44 px).
- **Regression:** all earlier tests pass.

## v2.0: koʻi and ʻōʻō, the clearing cinematic, sounds of the forest, and a world that answers the Stewardship Index

**Savy, Mariell and Mahi: new figures.** All three now have a tall, slender, runway-model figure: longer through the body, neck and legs, a slimmer waist and chest, and the head kept in proportion (shared rig, so every animation still works). **Savy** wears only grey, black and white: a white top, black trousers, grey and silver accents, glossy black heeled boots (the foot tips toe-down onto a slim heel; she stands about 11 cm taller), a sleek high bun with a long ponytail, and small silver hoops. Set in `story.js` → `npcs` (`figure`, `hairStyle`, `shoes`, `accents`).

**Kanaka Royal Helmet (Savy Studio).** A red and gold helmet shaped like the mahiole of the aliʻi: a red dome, a gold crest arching from brow to nape with a red line along its top, gold side stripes and a gold band, worn with a royal red shirt. 60 KC. In the game it is cloth, not feathers, and it carries no power-up (worn with respect). The lāʻī lei poʻo sits over it. `story.js` → `studio.outfits` (`kanaka-royal`).

**The manō move on: a cinematic to Hilo.** The scene is now six shots and the manō are on screen as they go: high over Honoliʻi ("Word travels down the coast from Puna"), low over the water as they turn from the lineup, a tracking shot as they swim straight out and dive ("The manō move on"), a sweep down the coast to the Bayfront ("Hilo Bay"), then Rooster at the lineup with the surfers paddling back out. It plays as part of the albizia-clear cinematic, or on its own. During cutscenes the scenery now follows the camera, so the scene shows Hilo even while Iziah is still in Puna. (The old shot had the camera looking inland, away from the water.)

**The kupuna's two silver coins.** When you tell the kupuna at Kaimū the green waste pile is gone, he gives you two silver coins ("they pay for your bus pass"). They show in the Bag. Faith and Rooster remind you, the objective reads "Take the two silver coins to the KHPA Office on Keawe St", and at the office Iziah pays with them: "KHPA bus pass issued, paid with the kupuna's two silver coins". Saves from before v2.0 that are already past the kupuna without a pass get the two coins on load. In-game coins only.

**Save fix.** A v1.9 edit had folded two save-loading lines into a comment, so a reload could lose the bus pass (before the office scene had been reached by step) and the time of day. Both load again.

**Koʻi and ʻōʻō: young albizia.** Eight young albizia stand in Puna: too big to pull by hand, too small for Master Mason. Buy a **koʻi** (adze, 30 KC) and an **ʻōʻō** (digging stick, 20 KC) at Mason's Mill or Kuleana Feed & Hardware; until you have both, the tree is locked and Rooster tells you where to get them. Clearing one is a two-part skill check instead of a button hold. **Chop:** a marker sweeps across a bar; tap Chop (or Space/F) when it is in the gold. Three clean hits cut the trunk, and the gold zone shrinks and the marker speeds up each time; four misses and your arms are tired. **Lever:** hold to build pressure on the ʻōʻō and let go in the green; too little does nothing, too much and it slips (three slips and the roots hold). Each tree pays 12 KC, 2 lumber and community trust +1. Young albizia now count in the Stewardship Index. Tuning: `story.js` → `young`.

**The clearing cinematic.** When the last albizia sapling in Puna is pulled, a cinematic plays: up over the Puna forest ("Every sapling pulled"), down to Kaimū, then a fade and down the coast to Hilo Bay ("Down the coast"). If the manō are still waiting at Honoliʻi (Chapter 1 done), their leaving scene follows in the same cinematic; otherwise Rooster has a line at Honoliʻi. It plays once. Shots: `story.js` → `cutscenes.albiziaClear`.

**Sounds of the forest.** A gentle soundscape made in the browser (no recordings, nothing downloaded): surf that swells when you are near the coast, wind through the canopy with a low, distant howl in Puna and up at the volcano, hāpuʻu fern rustle under the trees, and bird song from the birds you can see (a quick ʻamakihi trill; ʻapapane whistles and buzzy chirps at the volcano). It follows the gusts and goes quiet in menus and mini-games. The Bag toggle is now "Sounds" and turns all of it (and the coquí) on or off. The ʻōʻō bird is extinct, so it is not in the game; the field note tells its story with sources.

**A world that answers the Stewardship Index.** Puna has three stewardship tiers, reached by lowering albizia and raising native cover, and they never go back down:

| Tier | Needs (albizia ≤ / native ≥) | What changes |
|---|---|---|
| Recovering | 60% / 20% | ʻAmakihi return to Puna (3 birds); Rooster hears the first; field note "Native forest birds" |
| Thriving | 30% / 45% | Lehua bloom across the forest (half the trees); 6 birds; six native plants to find |
| Flourishing | 0% / 70% | All the lehua bloom; 10 birds |

Birds are small yellow-green ʻamakihi that flit between perches near Iziah in the daytime and scatter when you get close; up at Kīlauea there are always ʻapapane and ʻamakihi; Hilo and Honokaʻa have a couple. **Native plant finds** (Thriving and up): ʻilima, naupaka kahakai, hāpuʻu, maile, an ʻōhiʻa lehua seedling and palapalai turn up near the roads with a soft sparkle; hold Act ("Look") to look closely (+3 KC each, mission "Native plant finds n/6"; you leave them growing). **People notice:** at each new tier the kupuna, Faith, Master Mason, JAH Run and Mariell each have a new line the next time you talk (story beats come first). The Stewardship summary shows the tier name. Tuning: `story.js` → `steward` and each character's `steward` lines.

## Tested (v2.0)

- **New test (figures, helmet, manō):** Savy, Mariell and Mahi get the tall figure (Faith keeps hers); Savy's colours are all neutral greys, with the ponytail and heels; the helmet row in Savy Studio (60 KC, no power-up), buying and wearing it, and the lei over it; the manō scene's six shots with Iziah still in Puna, the manō visible and swimming from about 82 to 213 m out and diving, gone after, and every camera above the ground or water. A software lookbook (the game's own rig and dressing code, flat-shaded) was used to check the figures, heels, ponytail and helmet from the front, side and back.
- **New test (silver coins):** the kupuna's scene gives two silver coins once (Bag shows them), Faith's and Rooster's lines and the objective point to the office, the office scene spends them and issues the bus pass, a reload keeps the pass, the coins and the time of day, and older saves get the coins only when they are past the kupuna without a pass.
- **New test:** young albizia (8; locked without tools, Rooster's tip; koʻi and ʻōʻō rows at the mill; Act says Chop); the chop (a miss, three hits as the zone shrinks 0.17 → 0.13 → 0.10, then the lever); the lever (too little, too much slips, a real hold released at 0.75 clears it: +12 KC, +2 lumber, trust +1, albizia index drops); the fail path (four misses); Space and Escape; sounds (wind, howl and fern inland, surf rising at the coast, all silent when toggled off); tiers 0 → Recovering → Thriving (toasts, Rooster, field note, 3 then 6 birds, lehua bloom 675 of 1,350 trees, six plant finds, the summary shows the tier); the kupuna's new line once per tier; a plant find (+3 KC, hidden after); birds flit, gone at night, ʻapapane at the volcano; the last sapling plays the cinematic down to Hilo Bay; everything survives a reload.
- **Regression:** all earlier tests pass.
- **Still needs the iPad:** how the sounds feel (levels are low on purpose), how the birds read on screen, the lever timing on touch, and the frame rate.

## v1.9: Phase 1 polish (juice, HUD, light), the eruption run, bus pass and the South Point harbor

**Bus pass.** The KHPA ID is now a **KHPA bus pass** everywhere in the game: Faith drives you until the KHPA Office issues your pass. (Save key unchanged.)

**South Point harbor.** The Kingdom's 5% of every kauhale sale builds and grows a harbor at South Point (Ka Lae). The village ledger shows the harbor fund and its stage, from "The site is surveyed and blessed" (3 KC) through the breakwater, a pier, a canoe hale and fish market, to "The harbor opens" (60 KC), with a toast at each new stage. Tuning: `story.js` → `village.harbor`. Game fiction.

**The eruption from Honoliʻi, and the eruption run.** While Kīlauea erupts you can see it from Hilo and Puna: a glow on the horizon (bright at night) and a rising plume. The eruption scene now opens at Honoliʻi looking inland at that glow. Then a **timed eruption run** starts, highlighted in an orange-bordered objective with the gold beam on the Highway 11 bus: reach the Kīlauea overlook within 2:30 of play (scenes and menus pause the clock). Make it and you watch the fountains from the rail (+40 KC, trust +5). Miss it and the next episode starts 25 s later with 1:40 to get there. Tuning: `story.js` → `eruption.run*`.

**Juice: pulling albizia.** Holding Act on a sapling, Iziah squats, leans back and grips the stem with both hands, trembling harder as you pull (pose checked with the forward-kinematics script: hands together at the stem in front of the belly). The sapling shakes, stretches and kicks up bits of dirt. When it gives, the roots snap: it yanks up with roots showing and topples over, a burst of dirt and leaves flies out (leaves flutter down), the camera kicks, and you hear the crack.

**HUD.** On touch screens there are now three buttons instead of seven: one big **contextual action button** whose word changes with what you're next to (Pull, Plant, Talk, Swat, Read, Shoo, Catch, Dance, Ride, Shop, Harvest, Build…; dimmed when nothing is near, grey when not available yet), Jump and Bag. Push the joystick all the way to run (the knob turns gold), and Rooster's hint moved into the Bag ("Ask Rooster for a hint"; H still works). The Stewardship Index collapses to a one-line summary (tap to open; it remembers), the HUD lists only the next three open missions (all of them are in the Bag), the seedling count shows only in Puna or when carrying, and on desktop the controls list hides behind a "Controls ?" button.

**Light.** Sun shafts slant down through the canopy near you in the daytime, leaning with the sun and warmer at golden hour (14 cheap additive beams, no post-processing). Black sand and lava rock get a wet specular sheen (dark ground only; grass stays matte), the sea catches sun glints, and tree crowns, lehua, palm fronds and albizia sway in the trade wind (a vertex-shader patch on three.js's own shaders). The new GLSL lines were compiled in real WebGL in headless Chrome.

## Tested (v1.9)

- **New test:** the contextual button (idle "Act", then "Pull" by a sapling), Run and Hint hidden on touch, collapsed Stewardship Index and toggle; the pull (pose on, strain rising), the pop (roots, 40 particles, then settled); auto-run at full stick; 14 sun shafts by day, none at night, wind time running; Rooster's hint from the Bag; bus pass wording; harbor stages and toast; the eruption scene from Honoliʻi; the run (starts at 2:30, urgent objective pointing at the Hwy 11 bus, horizon glow and plume at night, missed, next episode, made it at the overlook, mission done, survives a reload).
- **Regression:** all earlier tests pass.
- **Still needs the iPad:** everything visual in this release (the pull, particles, shafts, wet sheen, sway, the horizon glow) and the frame rate. If the sheen or shafts look wrong, each is one setting to turn down.

## v1.8: coquí at night, Coquí Patrol, and golden shots for the village

**Coquí at night.** After dark in Puna and Hilo you hear the coquí chorus (a two-note "ko-KEE", made in the browser; turn it off with "Night sounds" in the Bag). A few coquí sit near Iziah, puffing their throats as they call: hold F to catch one by hand (+1 KC, up to 10 a night; the first opens a sourced field note).

**Coquí Patrol (`coqui-patrol.js`).** A timed night crossing game at the post on Puna St, open from dusk to dawn. Hop across a night road (cars with headlights), a median, a stream (ride the floating logs) and reach the hāpuʻu ferns where five coquí are calling, before the night timer runs out. Grab Kanaka Coins on the way. Three nights (Puna St, the highway, and after the rain, with pigs on the middle strip), three difficulty levels, arrow keys, WASD, swipe or big touch arrows. First clears: 20, 30 and 45 KC plus community trust. An original lane-crossing game: no characters, names or art from other games. Tuning: `story.js` → `coqui`.

**Aunty Clarke and golden shots for the village.** The kauhale organizer is now Aunty Clarke (internal id unchanged, so saves carry over). In the village ledger you can buy a round of golden shots for the whole kauhale (30 KC): for 5 minutes of play every crop ripens 1.5x faster and every sale is worth 20% more. The first round gets the families growing ʻōlena (turmeric); its roots don't sell, they trade: 8 roots buy another round from JAH Run's Golden Shot Bar. Tuning: `story.js` → `shots`.

## Tested (v1.8)

- **Coquí Patrol:** locked by day, open at night; three nights, the second and third locked until the one before is cleared; a car knocks you back; falling in the stream; riding a log; brush blocks a hop; catching a coquí in a bay; clearing a night (first-clear reward, next night); the timer running out; Escape and closing; the field note. Coquí in the world: they appear at night near Iziah, catching one pays 1 KC, and they are gone by day. Everything survives a reload.
- **Golden shots:** buying a round starts the boost and the ʻōlena row; growth runs 1.5x; a boosted harvest pays 20% more and banks ʻōlena roots; trading 8 roots starts another round; a reload keeps it all.
- **Regression:** every earlier test passes.

## v1.7: day and night, Chapter 3 · Ke Kauhale, the Kīlauea eruption, KHPA ID and more

**Day and night.** A game clock runs while you play (about 16 minutes a day; night passes faster) and shows under your KC. Sky, fog, sun, moon and stars change; windows and street lamps glow after dark; the lava glows brighter. Night changes the world: coconut rhinoceros beetles are busier at Palm Guard (the adults are nocturnal: faster beetles, +50% KC), **feral pigs** come out and root up planted Puna seedlings (hold F to shoo one: +2 KC; first time opens a sourced field note), the hula groups go home, and the surf break, Zippin' Up and the helicopter close until sunrise. The waterfall rainbow needs sunshine. Rooster crows at sunrise. Rest until morning or evening from the Bag. Tuning: `story.js` → `daynight`, `hogs`.

**Hula with a mana meter.** Joining a hula group is now a rhythm game: the hoʻopaʻa strikes the ipu once a second and a beat track shows each step coming. Press ◀ or ▶ (A / D, arrow keys or the big touch buttons) on the deep beat, the right way. The meter becomes mana at the end (100% = 5). 30% or better counts as a dance with that group. Tuning: `story.js` → `mana.hula*`.

**The kupuna and the beetles.** At Kaimū the kupuna asks you to guard the palms first. He only tells you about Faith once the beetles' green waste pile is bagged (new objectives and Rooster hints for each step).

**KHPA ID and Faith's ride.** The Ko Hawaiʻi Pae ʻĀina buses need a KHPA ID. Without one, Faith drives you to Hilo (and back); the KHPA Office issues the ID during its scene. Saves already past the office get the ID automatically.

**Master Mason needs full community support.** He drops trees only at community trust 100 (`story.js` → `mill.trustNeeded`). Trust now also comes from the first shaka with each person (+1) and the first dance with each hula group (+2), on top of the Kula Mele, KaRas' Share Box, Palm Guard and the rest. You get a "Full community support!" moment when you reach it.

**Hilo kauhale.** Eight big albizia now stand on the outskirts of Hilo. Master Mason mills them, and Aunty Clarke (a fictional organizer) builds a kauhale on the inland edge of Hilo: four small homes for houseless neighbors, 6 lumber each (+10 KC and trust +4 per home; +30 KC and trust +10 when done). Residents appear on the porches.

**Chapter 3 · Ke Kauhale.** After Chapter 2, talk with Aunty Clarke. The families plant papaya and pineapple up the hill, harvest together and sell at their own farm stand. 5% of every sale goes to the Kingdom; the rest goes to the village fund (a game economy). After 3 harvests the village projects open, in order: community kitchen, water catchment, four more homes, path lights, Hale Aʻo for the keiki, and the gathering hale. Finishing them ends Chapter 3 (+100 KC, trust +10). The village ledger at the stand shows the fund, the Kingdom share and the projects; you can give KC to the fund.

**Kuleana Feed & Hardware (Hilo, fictional).** Motto: "Honor the kūpuna · mālama keiki · mālama ke Akua." Tools: pig fence (pigs can't root the Puna plots), wheelbarrow (carry 10 seedlings), work gloves (25% faster), headlamp (a light at night). Feed for Mamacita's flock (+1 rainbow egg). Six starts for the kauhale farm: maiʻa, ʻulu, kalo, ʻuala, lilikoʻi and kope, each with where it grows best on the island, from the wet lowlands to the Kona coffee belt (about 800 to 2,500 ft, Kona Coffee Farmers Association).

**The Kīlauea eruption.** Beat Sushi in the Honoliʻi final on **Hard** and Kīlauea erupts. A scene shows lava fountains from a vent in Halemaʻumaʻu. After that, the summit erupts in episodes (fountaining, then a quiet pause) with a glow that lights the caldera, a taller, darker plume, and a bigger plume zone on helicopter flights. A field note covers the real episodic eruption since December 23, 2024 (USGS HVO).

**Fixes.** Two overlook shots that looked away from the crater now look into it.

## Tested (v1.7)

- **New tests:** kupuna gating (scene, the three objectives, the Faith scene after the pile, step 2); Mason trust gate (locked tree, his line, then the mill, the full-support moment); Hilo albizia (8 in Hilo, milled for 6 lumber); kauhale (meet, four homes, done scene, residents, mission); the eruption (Hard win, scene, field note, fountaining, overlook prompt and glow, helicopter plume 34 → 44 m); night (clock, hula groups gone, pigs spawn, a pig roots a seedling, shooing pays, Palm Guard night watch, zipline and helicopter closed, rest until morning, Rooster crows); the hula rhythm game (16 steps, perfect, wrong-way and missed steps, Stop, keyboard: 100% for a perfect run); KHPA ID (Faith's ride both ways, buses locked, ID at the office); Chapter 3 (scene, planting, 3 harvests with the 5% split, ledger, all 6 projects, done scene, Chapter 3 complete); Feed & Hardware (all items, effects, new crops in the harvest, fenced plots ignored by pigs, headlamp at night). Everything survives a reload.
- **Regression:** all earlier tests pass, updated where the rules changed on purpose (Mason needs trust 100; buses need the ID; the hula join is now a rhythm game).
- **Still needs the iPad:** how night looks and how readable it is, the eruption, the pigs, the farm and village models, and the frame rate with the extra lights.

## v1.6: hula groups around the island, mana, and a shaka after every conversation

**Hula groups (one in each area, two in Puna).** Three dancers in pāʻū, lei and haku lei sway through a two-second kāholo-style step while a hoʻopaʻa kneels beside them keeping time on an ipu heke. You'll find them on the Trading Post lawn, by the Kaimū palms, at Wailoa near the Kamehameha statue, beside the Honokaʻa People's Theatre and near the Kīlauea bus stop. They appear on the map and through the Binoculars. Hold F (or Act) near a group to join the back row for a short scene (+3 mana); the group then rests for 90 seconds. Dance with every group for +20 KC and community trust +3 (a new side mission). Mariell and Mahi, and Iziah in the hula ceremony, now use the same hula motion instead of a generic dance.

**Mana (a game meter).** Shown under your Kanaka Coin once you have some, up to 20. At Palm Guard, Q, the Mana button (touch) or the button in the fight panel spends 5 on a **mana pulse**. It hits every beetle within 12 m: regular beetles lose 1 hp and drop stunned for about 1.6 s (easy swats), and the alpha loses 2 and backs off. Rooster points it out when you have enough mana and two or more beetles are close. Tuning lives in `story.js` → `mana`; group spots and lines in `hulaGroups` and `hulaLines`.

**Shaka.** After every conversation a panel offers "Give [name] a shaka" (G, or tap). Iziah raises a shaka and the person shakas back. The first shaka with each person is +2 KC; every shaka adds +1 mana, once per person every 45 seconds. "Not now", Esc, walking away or 8 seconds closes it.

**Under the hood.** The character rig (`iziah.js`) gains hula and shaka poses, checked with a forward-kinematics script: the reaching hand is at shoulder height, the feet stay planted under the hip sway, and the shaka hand sits beside the face. Rig geometry is now built once and shared by every character, so the 16 new figures add little memory. Groups more than 120 m away are hidden and not animated.

**A note on the words.** In Hawaiʻi, mana is a deep idea of spiritual power and authority, and hula is taught by kumu hula. Here mana is only a game meter, and the dancers are generic sample looks, not any hālau. Both belong on the cultural review list below.

## Tested (v1.6)

- **New flow test:** five groups placed on clear, walkable ground in the right areas (16 to 29 m from their anchors); joining in Hilo (the scene, +3 mana, the HUD meter, the 90-second rest message); all five groups (+20 KC, mission done); the shaka offer after JAH Run's line (+2 KC +1 mana the first time; no mana on cooldown the second time; G key; Not now); the Palm Guard mana pulse on Hard (7 beetles hit, regular beetles stunned at 2 hp, the alpha at 8 and fleeing; the button disables below 5 mana; the touch button greys out); and a reload keeps mana, dances and shaka flags. Also passes in the single-file build.
- **Regression:** all earlier test scripts (Palm Guard, story steps, chicken run, surf, map, bus unstick, zipline, helicopter, observatory) and the single-file smoke test pass. Two timing-sensitive checks (Rooster's pecks, one bus unstick) failed once in headless Chrome and passed on the rerun.
- **Still needs the iPad:** how the dancers, pāʻū, lei, ipu and the shaka look in 3D, and the frame rate with a group on screen.

## v1.5: Ko Hawaiʻi Pae ʻĀina on the buses and helicopter, and the Pae ʻĀina Observatory

**Ko Hawaiʻi Pae ʻĀina.** The buses and the helicopter now carry KO HAWAIʻI PAE ʻĀINA (was Kingdom Tours); the helicopter menu, prompt, helipad and missions use the same name. Painted lettering now shrinks to fit its panel, so the longer name fits.

**Pae ʻĀina Observatory (Kīlauea, west rim).** A domed lookout with a deck toward the caldera. Hold F at its door for the archipelago: a map you can tap (or a list of islands), each island's age from K-Ar dating, the plate's northwest drift and the hot spot, and sections on what pae ʻāina means, how the islands formed, the chain across the Pacific, Kamaʻehuakanaloa (formerly Lōʻihi), and the real Hawaiian Volcano Observatory (at Uēkahuna on the west rim from 1948 to 2018, its building damaged in 2018 and removed in 2024; the game's observatory is a lookout with exhibits, not that building). First visit +10 KC and community trust +3; every island explored +15 KC. Sources: Wehewehe (Pukui-Elbert), SOEST (University of Hawaiʻi), and three USGS Volcano Watch articles. Content lives in `story.js` → `observatory`.

## v1.4: Ko Hawaiʻi Pae ʻĀina helicopter, ʻIolani Palace flight, buses, the Kamehameha statue, cleaner cutscenes

**Ko Hawaiʻi Pae ʻĀina helicopter (Kīlauea).** A helipad next to the volcano bus stop. Hold F to choose Easy, Normal or Hard, then fly 10 gold rings: around the caldera, past the gas plume over Halemaʻumaʻu (one ring sits 18 m from its edge), down into the caldera and back up over the rim. Steer with the joystick or arrow keys / WASD (left and right turn, up climbs, down descends). Being in the plume or under 30 m for a moment is a warning; three and your pilot turns back. The next ring glows bright gold and the panel says how far and which way. You need 5, 7 or 8 rings; first clears pay 15, 25 and 50 KC plus community trust. Scripted pilots: Easy always wins; Normal always for a careful pilot, 10 of 12 for a sloppy one; Hard 7 of 12 careful, 3 of 12 sloppy. Tuning: `story.js` → `heli`.

**ʻIolani Palace bonus flight.** Beat the helicopter on Hard to unlock it (menu or result screen). A narrated flight around a simplified ʻIolani Palace (two storeys over a raised basement, verandas, corner and centre towers, the Hawaiian flag), the Coronation Pavilion and the ʻIolani Barracks, with Honolulu around it. +20 KC the first time and a field note with its source. Every narrated fact comes from America's State Parks: ʻIolani Palace State Monument.

**Ko Hawaiʻi Pae ʻĀina buses.** Every bus stop now has a parked bus (cream, navy and gold, KO HAWAIʻI PAE ʻĀINA on both sides, destination on the front and back) instead of a sign. It blocks walking like a building.

**Kamehameha I statue (Hilo).** At Wailoa, east of downtown, on a stone pedestal facing Hilo Bay: bronze and gold leaf, cloak, sash, crested helmet, right arm out, spear in the left hand (a simplified figure). History marker hm4 with sources (Honolulu Star-Bulletin 2003, Hawaii Tribune-Herald 2013).

**Cutscenes and name boards.** Floating name boards (places, people, signs, the "!" marks) are hidden during cutscenes and on the zipline and helicopter, never cover more than a set share of the screen up close, fade when the camera is very close or far, and are hidden behind buildings. Title cards say what is happening.

**The falls (fixed).** The waterfall was hidden: Honokaʻa's ground is drawn with points 6 m apart, which smoothed the headwall into a slope that covered it. The falls now arcs out over the lip and drops in front of the drawn ground; the streams follow the drawn ground too. A rainbow arcs in the spray, facing the zipline, and Connor's scene opens on the falls.

**JAH Run** ends his conversations with "JAH Rastafari!", in his welcome scene and whenever you leave the Golden Shot Bar counter.

**Fixes from iPad playtesting (v1.4.1).**
- *Stuck in the bus:* coming back to Hilo from Honokaʻa or the volcano put you where the new bus is parked. Those arrivals now land in front of the stop, every teleport lands on the nearest open ground, and if you are ever inside something solid (a bus, the statue, the helicopter, a wall) you step out within a quarter second.
- *Waterfall selfie:* the photo showed Iziah's shirt up close. The camera now finds his head from the character model, holds the phone at arm's length, aims between his face and the falls, and renders the photo at 4:3 on its own (not cropped from the screen). Stars only count when the falls is really in the shot: in frame, not hidden by the cliff (line-of-sight check against the drawn ground) and not behind his head. 3 stars is a window of about a second just after you pass the falls.

## v1.3: Zippin' Up, the full map, Binoculars, hold to jump, clearer cutscenes

**Zippin' Up (Honokaʻa).** A stream gulch now cuts the plateau west of Māmane St: the stream drops about 20 m over a waterfall into a flat-floored gulch that runs to the sea cliff. Connor's zipline crosses it, about 100 m from the start tower on the east rim to the end tower on the west rim, passing the falls. Signs and a dirt road lead from the west end of Māmane St.
- Meet Connor at the start tower: he gives the safety brief (harness, helmet, phone clipped to your harness on a lanyard), then you ride. Rooster flies alongside.
- **Selfie:** three shots a ride (Selfie button, Space or F). A camera at arm's length shoots back at Iziah; the *Falls in frame* meter and Rooster's "Now!" tell you when the falls sits right behind you. 3 stars is a window of about a second just after you pass the falls. The photo is a real render from that camera, framed as a postcard, and your best one is saved: view it from the Bag.
- Rewards: first ride +10 KC; first 3-star selfie +25 KC and community trust +5. At the end tower, hold F to ride Connor's truck back to the start.
- Connor is fictional unless he is a real person; if he is, he should okay his look and lines. Zippin' Up is not a real business.

**Full map (tap or click the minimap, or N).** The whole area with named places, people (gold if they want to talk), history markers, your goal and you. Tabs switch between the areas you have unlocked. Tap a place, a person or open ground (or choose from the list, which works with a keyboard or screen reader) to set a **waypoint**: a gold beam marks it in the world, the minimap shows a gold diamond, the HUD gives distance and direction ("85 m ahead to your left"), and Rooster's hint points the way, or says which bus to take if it is in another area. Reaching it clears it. Place names live in `story.js` → `places`.

**Binoculars (always in the Bag, or V).** For 12 seconds, labels float over the people, places and things within about 170 m (places, people, history markers, your goal and waypoint, the nearest albizia sapling, big albizia, honu), and a list shows the six nearest with distance and direction. Rooster names the closest one.

**Hold to jump.** Holding Space or the Jump button keeps Iziah jumping until you let go.

**Cutscene title cards** now say what is happening (Meet Connor, Riding the bus, You have arrived, Making an offering) instead of showing a place name.

## Dramalani Chicken Run (Honokaʻa, v1.2)

Mamacita, mama hen of the Dramalani run, keeps her flock up the dirt road mauka of Māmane St in Honokaʻa (sign at the street; gate on the town side of the fence). Hold F at the gate, or next to Mamacita, to play. The first visit, she gives you a Big Crow.

- **How it plays (top-down):** tap or hold where you want to go (or WASD/arrows) and walk over eggs to collect them. Hens lay eggs; Mamacita lays **rainbow eggs**. Mongoose dig in under the fence and carry eggs off, rainbow eggs first. Bump one and it drops the egg; **Send Rooster** (Space or R, or the button) and he chases it out of the run, then rests a few seconds. Rooster calls out where mongoose come in and when one grabs an egg.
- **Days:** Day 1 · Morning feed, Day 2 · Busy run, Day 3 · Rainbow day (needs 5 rainbow eggs) and the Final · Drama at Dramalani, where Rooster has to chase the **Big Mongoose** out 3 times on Easy, 4 on Normal and Hard. Win by collecting the target before time runs out without losing too many eggs. Easy, Normal and Hard.
- **Rainbow eggs and power-ups:** rainbow eggs you collect are yours, win or lose. Spend them in Mamacita's menu: **Big Crow** (2: every mongoose bolts), **Scratch Feed** (2: hens lay twice as fast for 12 s), **Egg Basket** (3: pick up from twice as far, eggs roll to you for 15 s), **Guard Rooster** (4: Rooster chases on his own for 15 s). Choose one under *Bring into the next day* and use it with the Power-up button (E).
- **Clothes carry over:** the Rasta Rooster Tee makes you faster in the run, the Mālama Work Kit picks up eggs from farther.
- **Rewards:** first clears pay 15 / 20 / 25 / 60 KC and community trust; the final also gives Rooster a **rainbow tail feather** (blue and violet), in the run and in the 3D world.
- **Field note:** Mongoose, with sources (HISC, Maui Invasive Species Committee, Bishop Museum), shown the first time you leave the run.
- **Balance (scripted players, 12 runs each):** on Normal, a human-paced player who sends Rooster wins every day with about a third of the clock left; one who never sends Rooster loses about half of Days 2 and 3 and every final. Easy is always winnable; Hard is about 50 to 90%.
- **Tuning:** `story.js` → `chickenRun` (days, difficulty, power-up prices, Mamacita's lines, Rooster's calls).

## What is in the Puna slice

- **Iziah** is the playable character. The browser version is built from the same spec as the UE5 blockout files in the separate Iziah package.

- Bounded, seeded Puna region: forest, coast, lava field, and the Trading Post (Puna's community center) with a native seedling nursery. The same seed always builds the same world.
- **Mālama ʻĀina:** pull 5 albizia saplings, then collect seedlings and plant 3 restoration plots. The saplings grow, and the plot turns from bare to green.
- **ʻOhana:** play at the Kula Mele in the Emporium (see above).
- **Kuleana:** read 3 history markers in any area (see History markers below). The Kingdom's founding documents (1839 Declaration of Rights, 1840 Constitution, 1854 Proclamation of Neutrality) are read in the KHPA Reading Room, from the KHPA archive with provenance.
- **Stewardship Index:** four indicators (native vegetation, albizia spread, soil stability, community trust). These are labelled as simulated.
- **Kanaka Coin (KC):** earned for care actions. It is in-game only and has no monetary value.
- Progress is saved on the device (localStorage), with no account required.
- A completion screen links back to KHPA documents.

## Playtest survey: how answers reach info@rastarooster.com

The survey works in two modes. Set the mode at the top of the script in `survey.html`.

- **Now (`FORMSPREE_ID = ''`):** pressing Send opens the tester's email app with the answers filled in, addressed to info@rastarooster.com. The tester presses Send in their email app. If no email app opens, the page shows the answers with a Copy button and the address.
- **Recommended (direct sending):** create a free Formspree form whose notification email is info@rastarooster.com. KHPA.io already uses Formspree for registration forms. Paste its ID (the part after `/f/`) into `FORMSPREE_ID`. Answers then arrive by email with no email app needed. Testers can also reply to a tester's email if they gave one.

Each response includes the game version and the browser's device description, to help reproduce bugs. Name and email are optional, and the form includes spam-bot protection.

## Tested (v1.3)

- **Zippin' Up:** cable clearance over the gulch (lowest 3 m at the end platform, about 27 m mid-ride), the falls (about 20 m), the meet-Connor scene, the ride (about 10 s), the framing meter along the whole ride, three selfies (none, 2-star, 3-star), rewards, the selfie card, ride again, the truck back, the Bag view, missions and a reload. The 3D look of the gulch, falls, towers and the photo itself still need a real-device check.
- **Map and waypoints:** opening from the minimap, tabs, clicking a place on the map, the list, a waypoint in another area, the HUD line, Rooster's hint, arrival clearing it, label placement on iPad.
- **Binoculars:** from the Bag and V, the list and labels, ending after 12 s.
- **Jump:** 4 jumps in 2.5 s holding Space, 3 in 2 s holding the touch button, none after letting go.
- **Cutscenes:** no title card is a place name.

## Tested (v1.2)

- **Dramalani Chicken Run:** scripted players across every day and difficulty (see Balance above). In the game: the gate prompt, Mamacita's gift, Day 1 rewards (+15 KC, trust +3, rainbow eggs banked), buying and bringing a power-up, all four power-up effects, the final and Rooster's rainbow tail, the mongoose field note, missions, the Bag and a reload. Layout checked at iPad landscape and portrait and phone landscape. The 3D farm (fence, coop, hens, Mamacita) was checked for walkability; its look still needs a real-device check.
- **Kula Mele (ipu):** all six lesson steps (wrong and right strokes, the pattern with a reset on a mistake, sources), Pāʻani Mele at 100% with a perfect player on all three patterns and 43% for a player who only plays Low, Hoʻopili rounds and the miss message, best scores saved.

## Tested (v1.0)

Scripted end-to-end runs, all with no script errors:

- **New game:** the intro plays, then Rooster joins and follows Iziah. H gives the objective hint, and asking again gives a tip.
- **Savy Studio:** the menu lists 6 outfits. Buying the Rasta Rooster Tee takes 40 KC and sets speed ×1.15. The Rash Guard gives +1 board and the Palm Guard Kit +0.8 m reach.
- **Master Mason:** big trees are locked until you meet him, then the meeting scene plays. Felling a tree gives +6 lumber, leaves the trunk spot walkable and sends Mason home. All 6 felled pays the bonus. At the mill, selling works and shaping the board gives +1 board.
- **Hula studio:**
  - The meeting scene plays and the lot shows the lumber count.
  - Building takes 24 lumber, shows the studio, starts the dancing and gives trust +30 and +40 KC.
  - "Watch the class" works afterwards.
- **Chapter 2:**
  - The manō are visible with 3 fins, and the surf prompt is locked with a count of saplings to go.
  - Pulling the 14th sapling plays the manō scene once nothing else is open, and moves the objective to the surf step.
  - The surf game opens, and all four sets clear with the right rewards. Replays pay coins only.
  - Highway 11 opens, the bus reaches the volcano and the overlook ends Chapter 2 with +75 KC.
  - The caldera can't be walked into, and the bus back works.
- **Palm Guard:** Rooster pecks 4 times in 12 s on Easy, including one kill.
- **Saves:** after a reload, lumber, outfit, felled trees, the hula studio, surf progress, story step, the Rooster setting and the area are all kept.
- **Layout:** no overlaps on iPad landscape or portrait. On phones, Rooster's tip shows briefly over the top of the screen (tap to dismiss). Missions are listed in the Bag on touch screens.
- **Final vs Sushi:**
  - The menu shows "Final · Heat vs Sushi", and Sushi's score climbs during the heat.
  - Winning shows "You beat Sushi!", opens Highway 11 and pays 60 KC; losing shows both scores.
  - A wipeout in the final costs 60 points and the heat goes on.
- **Ceremony and hoʻokupu:**
  - Arriving at Kīlauea without a hoʻokupu: Rooster explains and the chapter doesn't end.
  - The objective moves from "build the studio (lumber 7/24)" to "join the ceremony" to "offer the hoʻokupu".
  - The ceremony plays and gives the lei.
  - At the overlook, Mariell and Mahi come up and the offering scene plays, followed by the end of Chapter 2. Rewards: trust +10, then +75 KC.
  - The field note opens with 2 source links, Mariell and Mahi return to their studio, and everything is kept after a reload.
- **Renamed:** the Puna community center is now the Trading Post (sign, location name and every line that mentions it).
- **Fixed:** the surf game's Pause panel had been drawn over the wave the whole time. It dimmed the view and blocked touching the wave to steer.
- **Regression:** the v0.7 story, v0.8 honu, v0.9 Palm Guard and history marker tests all pass.

## Tested (v0.9)

Scripted runs checked the following:

- **Albizia:**
  - 14 saplings and 7 big trees; the big trees block movement.
  - The prompts work, and the first pull opens the field note with its source.
- **Palm Guard, Easy and Hard:** won, with the right reward, the kupuna scene, a bagged pile, the CRB note with 4 source links, and saved progress.
- **Palm Guard, Normal:**
  - A dive hit costs 1 ola, and running out of ola sends you back to the post.
  - Swatting a beetle mid-dive stuns it with no damage to you.
  - Losing every palm ends the round.
- **Leaving the grove:** stops the fight on every device.
- **Layout:**
  - iPad landscape and portrait and iPhone portrait have no overlaps; iPhone landscape now has a compact layout with no overlaps.
  - A quick tap of Act swats.
  - Level buttons are 44 px tall.
- **History markers:**
  - All 11 sit on walkable ground in the right zone, and each opens its panel with its sources; the Law of the Splintered Paddle also shows the law's text.
  - Reading 3 markers across areas completes the Kuleana task, and the reads are saved.
- **Regression:** the v0.7 story and v0.8 honu and surf tests still pass.
- **Errors:** no script errors in any run.

## Tested (v0.8)

- **Honu:** a scripted run checked that they stay hidden at 4 of 5 plants (the lookout says how many are left) and appear at 5, with a hint.
- **Travel:** the Highway 19 bus works both ways. The town, trail, lookout and cove can be walked; the sea and buildings cannot.
- **Watching and rewards:** the honu scene and its reward work, and the give-space prompt appears near resting honu.
- **Surfers:** they stay hidden until Chapter 1 is finished, then the waves, riders and lineup appear and the Honoliʻi scene plays.
- **Saves:** sightings are kept after a reload.
- **Errors:** no script errors in any run.

## Tested (v0.7)

- **New route:** an automated player took the Kaimū route, bought and used items at KaRas Freshly Baked, and was welcomed by JAH Run on the Bayfront automatically. It then ordered a Golden Shot and finished Chapter 1 at the Keawe St office.
- **Power-ups:** speed ×1.5, jump ×1.55, quick hands ×2 and the Golden combination applied correctly, and the Share Box added +10 trust.
- **Jumping:** a normal jump reached about 1.6 m and a boosted one about 4 m.
- **Saves:** the Bag is kept after a reload. A v0.6 save at the office step updates to the new step order.
- **Touch layout:** no controls overlap on iPad (landscape and portrait) or on a phone. The Jump and Bag buttons work.
- **Errors:** no script errors in any run.

## Tested (v0.6)

Tests ran in headless Chromium with a stand-in 3D engine, because this build machine cannot download Three.js.

- **Desktop:** an automated player completed Chapter 1 end to end: intro, Reading Room (2 documents), Archivist, Kupuna, Faith, the Highway 130 gate opening, travel to Hilo, the Keawe St office and Chapter 1 complete. It then took the bus back to Puna, met the Kumu, scored 100% in Pāʻani Mele and reached 4 rounds in Hoʻopili.
- **Early and locked states:** talking to a character too early gives the right line, and the gate stays locked until Faith opens it.
- **Saves:** progress survives a reload, and the intro does not replay.
- **Hilo layout:** walkable areas are correct. The bridge and footbridge can be walked; the river and bay cannot.
- **All three Kuleana tasks** complete and show the completion screen.
- **iPad (emulated):** tap to advance scenes, the Skip button, Act for the Reading Room, the Mele button and Hoʻopili pads all work. No sideways scrolling in portrait.
- **Phone:** `kula-mele.html` works with no sideways scrolling.
- **Errors:** no script errors in any run.

**Not yet tested:** the 3D look of the new buildings, characters, Hilo and the camera shots in each scene. That needs a real browser with Three.js; play it on the iPad link.

## Provenance register (placeholders to replace)

| Item | Current status | Needed |
|---|---|---|
| Terrain | Synthetic, procedurally generated | USGS 3DEP elevation data for chosen Puna bounds |
| Plant species | Albizia (real invasive, facts from BIISC); "native" seedlings are still generic | Expert-reviewed native species list |
| Palm Guard (CRB) | Real pest, game-sized and placed at Kaimū for play; field note facts from HDOA, Star-Advertiser and CRB Hawaiʻi | Review by BIISC or HDOA outreach staff |
| Reading Room documents | Real archive excerpts with provenance (v0.5); two sources are marked 'being verified' | Verify the 1840 scan's source edition and the 1854 transcription |
| History markers | Place history from secondary sources, cited on each marker | Review by a historian and cultural practitioners; add primary sources (e.g. Hawaiian-language newspapers) where they exist |
| Mele content | Original rhythm patterns only, no chant or lyrics | Cultural review before adding any mele |
| Ipu lesson (Aʻo Ipu) | Holding, the two strokes and the hoʻopaʻa's role, from cited sources; strokes named Low and High | Review by a kumu hula; the hālau's own stroke terms if they want them in the game |
| Mamacita, Dramalani | Mamacita is written as a hen; Dramalani is a fictional run | If Mamacita is a real person or animal, their (or the owner's) okay |
| Trading Post (community center) | Placeholder buildings, named the Trading Post | Reviewed design of the real building |
| Hilo and Puna maps | Stylised layouts (Bayfront, Keawe St, Wailuku River, Mokuola, Banyan Drive) | Real terrain and street layout |
| Kaimū | Stylised black sand beach, palms and hale on the lava coast; the kupuna is fictional | Cultural review of the scene and dialogue |
| KaRas Freshly Baked, Golden Shot Bar | Real businesses; menus are game samples | Real menu names and prices |
| JAH Run | Appears as himself at the Golden Shot Bar | His okay on the look and lines |
| Honokaʻa, Honoliʻi | Stylised layouts; honu and surfers are game rewards | Local review of how the places look |
| Savy, Mariell, Mahi | Appear as characters (looks and lines are placeholders) | Each person's okay on their look and lines |
| Sushi | Rival surfer in the final heat (name and score only) | If Sushi is a real person, their okay |
| Master Mason | Written as a character | Confirm the name and lines |
| Savy Studio outfits | Sample looks and prices | Real pieces from Savy Studio |
| Manō at Honoliʻi | A game rule (they move on when the albizia saplings are pulled); never fought | Cultural review of the framing |
| Kīlauea area | Stylised caldera, crater glow and railing; two sourced markers | Review by cultural practitioners; check against current park access |
| Hula ceremony and hoʻokupu | Led by Mariell and Mahi; hula and a lāʻī lei, nothing manufactured left behind; field note with sources | Review by Mariell and Mahi and cultural practitioners before release |
| Story characters | Archivist, Kupuna, Faith, Kumu: fictional | Cultural review of dialogue |
| Aunty Clarke (v1.8) | Organizer of the Hilo kauhale | If she is a real person, her okay on her look and lines |
| Golden shots and ʻōlena (v1.8) | A game boost; no health claims | JAH Run's okay on the Golden Shot Bar trade |
| Coquí (v1.8) | Caught by hand, as volunteer crews do; field note cites DLNR's Invasive Species Council | Review by BIISC outreach staff |
| Kauhale and Chapter 3 village (v1.7) | Aunty Clarke and the residents are fictional; the farm economy and the Kingdom's 5% share are game mechanics | Your wording for the Kingdom share; review of how houseless neighbors are shown, ideally with people who have lived it |
| Story stones (v2.2) | The cards show the marker text from history-markers.js unchanged, with its sources | Nothing new to review; the existing marker review applies |
| Kūpuna storytellers and voices (v2.2) | Two fictional elders who only point to story stones; device text-to-speech with a Hawaiian pronunciation helper | Cultural review of the voices and the respellings; real kūpuna recordings with permission to replace the placeholder voices |
| Savy, Mariell and Mahi's new looks (v2.0) | Tall, slender figures; Savy in grey, black and white with heeled boots and a high ponytail; still the shared low-poly rig, not their likenesses | Each person's okay on the new look |
| Kanaka Royal Helmet (v2.0) | A wardrobe item shaped like the mahiole of the aliʻi, red and gold; cloth in the game, no feathers, no power-up | Cultural review: whether a mahiole-style helmet should be sold in a shop at all, or earned (for example through service to the land), and its name |
| Kupuna's silver coins (v2.0) | Two in-game silver coins that pay for the in-game bus pass; no claim about real coinage or real KHPA fees | Your okay on the wording |
| KHPA bus pass (v1.7, renamed v1.9) | An in-game bus pass from the KHPA Office; no claim about real KHPA documents | Done: named as you asked |
| South Point harbor (v1.9) | Where the Kingdom's 5% goes in the game; stages are fiction | Your okay on the stage names; any real plans you want reflected |
| Kuleana Feed & Hardware (v1.7) | Fictional store; elevation notes are general, except the Kona coffee belt (cited) | Real store names if you want local businesses in the game |
| Kīlauea eruption (v1.7) | Triggered by a game win; scaled down; field note cites USGS HVO | Cultural review of the scene (Pele, wahi pana) |
| Feral pigs (v1.7) | Shooed, never hunted; field note cites NPS and Hawaiʻi Public Radio | Review by hunters and conservation staff |
| Native birds and plants (v2.0) | ʻAmakihi and ʻapapane shown as simple sprites; songs synthesized, not recordings; bird facts from NPS PACN and Hawaiʻi Public Radio; the six plants are real natives with short descriptions | Review by BIISC or a native-plant nursery; real recordings with permission if you want them |
| Koʻi and ʻōʻō (v2.0) | Tool names for a steel adze and a digging stick used as game tools on albizia | Cultural review of using these names for the tools |
| Rooster's voice and talks (v2.4) | Island style is Hawaiʻi Pidgin with a little Jamaican Patois/Rasta; every line also in plain English; history claims quoted and attributed, with the opposing view in the overthrow talk | A fluent Pidgin speaker's read; your okay on the Rasta mix; KHPA review of the eight talks; cultural review of the ʻōlelo Hawaiʻi |
| Crew rooms (v2.3) | Supabase Realtime, public channels, nicknames only, preset signals, nothing stored; parent opt-in per device | Your okay as a new third-party service (done: you asked for it); a short privacy note on KHPA.io for parents; a try on real devices |
| Kins Lei and Kinsley (v2.3) | Kinsley appears as a gymnastics coach (teal coach shirt and ponytail are placeholders); the studio name and the ribbon lei reward | If Kinsley is a real person, their okay on the look, the lines and the studio name; the spelling of "Kins Lei" |
| Mana spreads and the glow (v2.3) | More hula and community hula as mana rises; people glow while you talk | Review by a kumu hula and cultural practitioners, with the v1.6 mana row |
| Chapter 4 · Hoʻoulu (v2.3) | Ka Lae is stylised; nothing is built on its historic sites (the point has a sign and a respectful note); Uncle Kalani is fictional; kī, kauhale and hale names from cited sources; hale waʻa (canoe house) is a common term not in the cited page; biogas facts kept general | Cultural review of the chapter name, the hale names and the Ka Lae scenes; your okay on Ka Lae as the harbor site in the story |
| Hula groups and mana (v1.6) | Generic dancers and a hoʻopaʻa with an ipu heke; mana is a game meter that powers the Palm Guard pulse | Review by a kumu hula and cultural practitioners: the framing of mana, the costumes, and whether groups should appear at these places |

## Next steps

1. Playtest Chapters 1 and 2 on desktop and iPad; tune the camera shots in `story.js` and the surf balance in `story.js` → `surf`.
2. Write Chapter 3 at the volcano.
3. Pick real Puna bounds and swap in 3DEP terrain. The UE5 pipeline from the brief can reuse the same quest and stewardship data.
4. Add more Pāʻani Mele songs and difficulty levels after review.
5. Add the Kanaka Coin mining mode as a later district, such as the lava field.
