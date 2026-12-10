/* Explore the ʻĀina: history markers (place history).
 * Each marker tells a decree or event that happened in or near the area where it stands, with its sources.
 * This is the "place history" layer: secondary sources, cited on every marker. Keep each sentence traceable to a
 * listed source, mark tradition and differing accounts as such, and do not add legal claims.
 * The Kingdom's founding documents (1839, 1840, 1854) are in the KHPA Reading Room, from the KHPA archive.
 *
 * FIELDS
 *   id     save id. Puna keeps 'mk0'..'mk2' so earlier saves still count. Never reuse an id for different text.
 *   area   'puna', 'hilo', 'honokaa' or 'volcano'
 *   kind   short label: 'Royal decree', 'Royal order', 'Puʻuhonua', 'Wahi pana', 'Battle', 'Event', 'Place'
 *          Decrees and royal orders get a gold marker; everything else is blue.
 *   at     where the marker stands. The game moves it to the nearest open, walkable ground. One of:
 *            { place: 'name', off: [right, forward] }   metres from a place in puna.js (PLACES)
 *            { local: [x, z] }                           area coordinates
 *            { bay: [x, d] }                             Hilo: d metres inland from the bay shore at x
 *            { lava: [x, z] }                            Puna: nearest point on the lava field
 *   title, date, place, paras   the text. paras are short paragraphs.
 *   quote  optional { label, lines: [...] }
 *   sources [{ label, url }]  the first one is the "Read the main source" button.
 */
window.KHPA_HISTORY = {
  markers: [
    /* ===== PUNA ===== */
    {
      id: 'mk0', area: 'puna', kind: 'Royal decree', at: { place: 'hiloRoad', off: [9, 14] },
      title: 'Kānāwai Māmalahoe: the Law of the Splintered Paddle', date: 'Incident in Puna; law proclaimed 1797', place: 'Puna',
      paras: [
        'On a beach in Puna, during a military expedition, Kamehameha chased two fishermen who had stayed behind to cover a man carrying a child. His leg caught in the reef, and one fisherman, Kaleleiki, struck him on the head with a paddle, which broke into pieces. The fisherman spared him.',
        'Years later the fisherman was brought before Kamehameha. Instead of sentencing him, Kamehameha judged that he had only been defending his land and family, and declared a law to protect the vulnerable on every road.',
        'The law was proclaimed in 1797. The Kamehameha Festival, held by the Royal Order of Kamehameha I, says Kamehameha established it in Hilo. Today it stands in the Constitution of the State of Hawaiʻi, Article IX, Section 10.'
      ],
      quote: { label: 'The law, in ʻōlelo Hawaiʻi and an English translation',
               lines: ['E nā kānaka, e mālama ʻoukou i ke akua,', 'a e mālama hoʻi ke kanaka nui a me kanaka iki;',
                       'e hele ka ʻelemakule, ka luahine, a me ke kama a moe i ke ala,', 'ʻaʻohe mea nāna e hoʻopilikia. Hewa nō, make.', '',
                       'Oh people, honor thy god; respect alike the rights of people both great and humble;',
                       'may everyone, from the old men and women to the children, be free to go forth and lie in the road without fear of harm.',
                       'Break this law, and die.'] },
      sources: [{ label: 'Wikipedia: Kānāwai Māmalahoe', url: 'https://en.wikipedia.org/wiki/K%C4%81n%C4%81wai_M%C4%81malahoe' },
                { label: 'Kamehameha Festival: Hilo & Moku Ola', url: 'https://kamehamehafestival.org/about/33/1.2.1' }]
    },
    {
      id: 'mk1', area: 'puna', kind: 'Event', at: { place: 'kaimu', off: [-16, -4] },
      title: 'Kalapana and Kaimū Bay, 1990', date: 'April 1990 to January 1991', place: 'Kalapana, Puna',
      paras: [
        'Lava from Kīlauea took about ten months to cover the Kalapana area, to an average depth of about 10 m (33 ft), and destroyed more than 100 homes.',
        'From mid-April to early May 1990, lava covered most of the Kalapana Gardens subdivision, destroying 60 homes, and surrounded Kalapana Village. In the fall it filled Kaimū Bay and took homes in Kalapana Shores.',
        'The last home lost in that period burned on January 9, 1991.'
      ],
      note: 'In the game, Kaimū\'s black sand and young coconut palms stand on that newer lava.',
      sources: [{ label: 'USGS Hawaiian Volcano Observatory: Revisiting Kalapana', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-revisiting-kalapana-amidst-current-flow-activity' }]
    },
    {
      id: 'mk2', area: 'puna', kind: 'Event', at: { lava: [-100, 170] },
      title: 'The lower Puna eruption, 2018', date: 'May 3 to September 2018', place: 'Leilani Estates and Kapoho, Puna',
      paras: [
        'On May 3, 2018, an eruption began on Kīlauea\'s lower East Rift Zone, with fissures in Leilani Estates and Lanipuna Gardens.',
        'Lava overran Highway 132, cut off Kapoho, and destroyed the Vacationland Hawaii subdivision on June 4 and 5. It reached Kapoho Bay on June 4 and had filled it by June 5.',
        'By July 9 the official count of homes destroyed had reached 700. About 875 acres of new land were added to the island. Activity stopped in September, and the eruption was declared over on December 5, 2018.'
      ],
      sources: [{ label: 'Wikipedia: 2018 lower Puna eruption', url: 'https://en.wikipedia.org/wiki/2018_lower_Puna_eruption' }]
    },

    /* ===== HILO ===== */
    {
      id: 'hm0', area: 'hilo', kind: 'Puʻuhonua', at: { place: 'mokuola', off: [0, 0] },
      title: 'Moku Ola, the Island of Life', date: 'Kamehameha\'s time to today', place: 'Hilo Bay',
      paras: [
        'Moku Ola was a puʻuhonua, a place of refuge: a sacred place that protected and sheltered all who reached it. A large temple complex stood along its shoreline.',
        'Kamehameha spent much of his life in Hilo and is known to have practised cultural protocols on Moku Ola. After he unified the islands, Hilo became his first seat of government.',
        'The Royal Order of Kamehameha I, Māmalahoa, cares for Moku Ola as its kahu and has held Kamehameha Day celebrations there since 1985.'
      ],
      sources: [{ label: 'Kamehameha Festival: Hilo & Moku Ola', url: 'https://kamehamehafestival.org/about/33/1.2.1' }]
    },
    {
      id: 'hm4', area: 'hilo', kind: 'Place', at: { place: 'kamStatue', off: [4.5, 5] },
      title: 'The Kamehameha I statue at Wailoa', date: 'Unveiled June 10, 1997', place: 'Wailoa River State Recreation Area, Hilo',
      paras: [
        'A 14-foot (4.3 m) statue of Kamehameha I stands in the Wailoa River State Recreation Area, facing Hilo Bay. It is bronze, finished in gold leaf.',
        'It was bought in the mid-1980s for a resort at Princeville on Kauaʻi. Many on Kauaʻi objected, noting that Kamehameha never conquered their island, and the statue went into storage.',
        'Kamehameha Schools alumni arranged to bring it to Hilo. It was unveiled facing the bay on June 10, 1997, the day before Kamehameha Day.'
      ],
      sources: [{ label: 'Honolulu Star-Bulletin: Kamehameha statue degrades prematurely (2003)', url: 'https://archives.starbulletin.com/2003/01/21/news/story3.html' },
                { label: 'Hawaii Tribune-Herald: Protest at statue riles those who installed it (2013)', url: 'https://www.hawaiitribune-herald.com/?p=14585' }]
    },
    {
      id: 'hm1', area: 'hilo', kind: 'Royal order', at: { bay: [-110, 8] },
      title: 'The Peleleu fleet, 1796 to 1801', date: '1796 to 1801', place: 'Hilo Bay',
      paras: [
        'From about 1796, Kamehameha oversaw the building of a great fleet of peleleu war canoes on the shores of Hilo Bay, made from koa felled in the forests above Hilo.',
        'Counts differ. A historical marker at Hilo Bay says over 1,000 canoes, some able to carry more than 100 warriors each; Kamakau gives 800.',
        'Peleleu were built for invasion and for keeping an army supplied. The fleet left Hilo in 1801. The great canoes soon proved too unwieldy for everyday use.'
      ],
      sources: [{ label: 'HMdb: Kamehameha at Hilo Bay', url: 'https://www.hmdb.org/m.asp?m=111235' },
                { label: 'Images of Old Hawaiʻi: Peleleu', url: 'https://imagesofoldhawaii.com/peleleu/' },
                { label: 'Wikipedia: Kamehameha I', url: 'https://en.wikipedia.org/wiki/Kamehameha_I' }]
    },
    {
      id: 'hm2', area: 'hilo', kind: 'Event', at: { bay: [-120, 80] },
      title: '1881: the lava flow that stopped short of Hilo', date: 'November 1880 to August 1881', place: 'Above Hilo',
      paras: [
        'A flow from Mauna Loa\'s rift zone began on November 5, 1880, and crept toward Hilo for months, about 29 miles (47 km) in all. Its farthest lobe stopped about 1.1 miles (1.8 km) from the Hilo bayfront.',
        'In early August 1881, Princess Ruth Keʻelikōlani came to Hilo and, by accounts, made offerings to Pele at one branch of the flow, asking it to go home. That branch stopped, and some Hawaiians believed she had stopped it.',
        'By August 12, 1881, the flows nearing Hilo were considered dead.'
      ],
      sources: [{ label: 'National Park Service: 1880–1881 Eruption of Mauna Loa', url: 'https://home.nps.gov/havo/learn/nature/mauna-loa-1880.htm' }]
    },
    {
      id: 'hm3', area: 'hilo', kind: 'Event', at: { bay: [25, 20] },
      title: 'Tsunami on the Bayfront: 1946 and 1960', date: 'April 1, 1946 · May 23, 1960', place: 'Hilo Bayfront',
      paras: [
        'On April 1, 1946, a tsunami tore through downtown Hilo, and the bayfront district of Shinmachi was washed away except for a Coca-Cola bottling plant. In all, the tsunami killed 159 people. The loss of life led to a territory-wide Tsunami Warning System in 1948.',
        'On May 23, 1960, another tsunami killed 61 people in Hilo. Its first waves were only about 3 feet, and some people went back to low ground before the largest wave arrived.',
        'Shinmachi was never rebuilt. Much of the bayfront is now park land, open space that acts as a buffer against future waves.'
      ],
      sources: [{ label: 'Hawaii Magazine: Three tsunamis that changed Hilo', url: 'https://www.hawaiimagazine.com/three-tsunamis-that-changed-hilo-and-hawaiis-big-island/' }]
    },

    /* ===== HONOKAʻA AND THE HĀMĀKUA COAST ===== */
    {
      id: 'km0', area: 'honokaa', kind: 'Battle', at: { place: 'honLookout', off: [12, 0] },
      title: 'Kepūwahaʻulaʻula: the Battle of the Red-Mouthed Gun, 1791', date: '1791', place: 'Off Waimanu, near Waipiʻo, Hāmākua',
      paras: [
        'In 1791, off Waimanu near Waipiʻo on this Hāmākua coast, Kamehameha\'s fleet met the fleets of Kahekili, ruler of Maui and Oʻahu, and his half-brother Kāʻeokūlani, ruler of Kauaʻi.',
        'Accounts call it the first naval battle in Hawaiian history. Earlier sea fights were canoe against canoe; this one used firearms and cannon, with foreign gunners on both sides: Isaac Davis and John Young with Kamehameha, Mare Amara with Kahekili.',
        'Accounts differ on the result. One says the invaders were defeated and fled to Maui; another calls it indecisive, with Kahekili withdrawing safely to Oʻahu.'
      ],
      sources: [{ label: 'Images of Old Hawaiʻi: Kepuwahaʻulaʻula', url: 'https://imagesofoldhawaii.com/tag/kepuwahaulaula/' }]
    },
    {
      id: 'km1', area: 'honokaa', kind: 'Event', at: { local: [95, 30] },
      title: 'Sugar on the Hāmākua Coast, 1876 to 1994', date: '1876 to 1994', place: 'Honokaʻa',
      paras: [
        'In 1876, in the reign of King Kalākaua, J. Marsden and J. F. H. Siemsen started the Honokaa Sugar Company.',
        'Sugar carried Honokaʻa\'s economy for more than a century, and the Hāmākua Coast became the classic plantation community of the early 20th century.',
        'After mergers the company became Hamakua Sugar Company, which closed for good after a final harvest in 1994.'
      ],
      sources: [{ label: 'Lyman Museum: Honokaa Sugar Company', url: 'https://lymanmuseum.org/exhibits/archive-special-exhibits/honokaa-sugar-company/' },
                { label: 'Wikipedia: Honokaʻa', url: 'https://en.wikipedia.org/wiki/Honoka%CA%BBa,_Hawaii' }]
    },
    {
      id: 'km2', area: 'honokaa', kind: 'Place', at: { place: 'honTheatre', off: [9, 9] },
      title: 'Honokaʻa People\'s Theatre, 1930', date: 'Opened 1930', place: 'Māmane Street, Honokaʻa',
      paras: [
        'The People\'s Theatre opened on Māmane Street in 1930. It is the largest theater on the island outside Hilo.',
        'It has been a centre of community life: American, Japanese and Filipino films, live performances, dances, music festivals, plays, cultural exhibitions, speeches and rallies.'
      ],
      sources: [{ label: 'Historic Hawaiʻi Foundation: Honokaʻa People\'s Theatre', url: 'https://historichawaii.org/historic-property-hi/honokaa-peoples-theatre/' },
                { label: 'Wikipedia: Honokaʻa', url: 'https://en.wikipedia.org/wiki/Honoka%CA%BBa,_Hawaii' }]
    },
    {
      id: 'km3', area: 'honokaa', kind: 'Event', at: { place: 'honLookout', off: [-12, 2] },
      title: 'Laupāhoehoe, April 1, 1946', date: 'April 1, 1946', place: 'Laupāhoehoe, Hāmākua Coast',
      paras: [
        'The tsunami that struck Hilo on April 1, 1946 also hit Laupāhoehoe, down this Hāmākua Coast, killing 25 people there, including students and teachers.',
        'The loss of life led to a territory-wide Tsunami Warning System in 1948.'
      ],
      sources: [{ label: 'Hawaii Magazine: Three tsunamis that changed Hilo', url: 'https://www.hawaiimagazine.com/three-tsunamis-that-changed-hilo-and-hawaiis-big-island/' }]
    },

    /* ===== KĪLAUEA (VOLCANO) ===== */
    {
      id: 'vm0', area: 'volcano', kind: 'Wahi pana', at: { place: 'volOverlook', off: [12, -1] },
      title: 'Halemaʻumaʻu, home of Pele', date: 'Hawaiian tradition', place: 'Kīlauea summit',
      paras: [
        'In Hawaiian tradition, Pele settled at her permanent home in Halemaʻumaʻu crater at the summit of Kīlauea. From there she dwells and governs the boundaries of Puna and Kaʻū.',
        'In Hawaiian tradition it is customary to ask permission from Pele to travel through her land and this sacred landscape. The National Park Service asks everyone to visit Kīlauea respectfully.',
        'Oral accounts of Pele vary, in some cases significantly.'
      ],
      note: 'In the game the crater glows with lava. Real activity at Halemaʻumaʻu comes and goes.',
      sources: [{ label: 'National Park Service: Pele', url: 'https://www.nps.gov/articles/pele.htm' }]
    },
    {
      id: 'vm1', area: 'volcano', kind: 'Event', at: { place: 'volOverlook', off: [-14, 0] },
      title: 'The summit collapse, 2018', date: 'May to August 2018 · December 20, 2020', place: 'Kīlauea caldera',
      paras: [
        'When the lower East Rift Zone eruption began on May 3, 2018, the summit lava lake drained and the summit collapsed in steps. The caldera deepened by more than 500 m (1,600 ft).',
        'More than 60,000 earthquakes accompanied the collapse events.',
        'About a year later a water lake began to form in the crater. It evaporated in about 90 minutes when an eruption started in Halemaʻumaʻu on the night of December 20, 2020, the first of several eruptions that have gradually refilled the caldera.'
      ],
      sources: [{ label: 'USGS Hawaiian Volcano Observatory: Changes from the 2018 summit collapse and refilling', url: 'https://www.usgs.gov/observatories/hvo/news/changes-2018-kilauea-summit-caldera-collapse-and-refilling' }]
    }
  ]
};
