export interface SettlementRealEstate {
  economicTier: 'Dirt Cheap & Rustic' | 'Modest Rural Market' | 'Prosperous Trade Guild' | 'Wealthy Metropolis' | 'Exorbitant Imperial Luxury';
  cottagePrice: string;
  manorPrice: string;
  shopLeasePrice: string;
  landAcrePrice: string;
  housingAvailability: string;
  taxRate: string;
  regionalEconomyInfo: string;
  localPoliticsInfo: string;
}

export interface LocationPoint {
  id: string;
  name: string;
  regionId: string;
  type: 'capital' | 'port' | 'city' | 'ruin' | 'pirate' | 'unknown' | 'hazard';
  x: number;
  y: number;
  icon: string;
  summary: string;
  description: string;
  population?: string;
  rulerOrFaction?: string;
  tradeGoods?: string[];
  dangerLevel?: 'Safe' | 'Moderate' | 'Dangerous' | 'Lethal' | 'Unknown';
  crimeRate?: string;
  atmosphere?: string;
  travelerPerks?: string;
  hazardWarnings?: string;
  questHook?: string;
  isPort?: boolean;
  realEstate?: SettlementRealEstate;
}

export interface TerritoryLaw {
  id: number;
  title: string;
  category: 'Major Decree' | 'Trade & Commerce' | 'Civil Order' | 'Arcane & Magic' | 'Strange & Custom';
  description: string;
  penalty: string;
}

export interface MapRegion {
  id: string;
  name: string;
  color: string;
  bgGradient: string;
  accentBorder: string;
  description: string;
  ruler: string;
  biome: string;
}

export const REGION_LAWS: Record<string, TerritoryLaw[]> = {
  piltover_zaun: [
    { id: 1, title: 'Hexgate Transit Charter', category: 'Major Decree', description: 'All airships and cargo vessels passing through the Sun Gates must register manifests with the Piltover Council.', penalty: 'Impoundment of vessel & 500 Gold Gears fine.' },
    { id: 2, title: 'Unstable Hex-Crystal Ban', category: 'Arcane & Magic', description: 'Unrefined or stolen Hex Crystals may not be carried in residential quarters without an Academy seal.', penalty: 'Confiscation and Stillwater Hold detention.' },
    { id: 3, title: 'Chem-Baron Territory Accord', category: 'Trade & Commerce', description: 'In the Lanes and Sump of Zaun, tribute belongs to the Baron whose seal hangs above the promenade.', penalty: 'Chem-Enforcer shakedown.' },
    { id: 4, title: 'Shimmer Distribution Ban', category: 'Major Decree', description: 'Piltover Wardens strictly prohibit transporting violet Shimmer canisters across the Bridge of Progress.', penalty: 'Immediate arrest and confiscation.' },
    { id: 5, title: 'Progress Day Patent Protection', category: 'Trade & Commerce', description: 'Stealing an inventor’s clockwork blueprint prior to Progress Day forfeits Clan sponsorship permanently.', penalty: 'Exile from Piltover Academy.' },
    { id: 6, title: 'Gray-Vent Maintenance Duty', category: 'Civil Order', description: 'Factory barons in Zaun must keep ventilation chimneys cleared when the Gray settles below Promenade level.', penalty: 'Worker strikes or Firelight sabotage.' },
    { id: 7, title: 'Hoverboard Sky-Lane Limit', category: 'Strange & Custom', description: 'Buzzing Piltover Council balconies on Zaunite hoverboards is classified as aerial reckless endangerment.', penalty: '150 Gold Gears fine & impounded board.' },
    { id: 8, title: 'Warden Jurisdiction Line', category: 'Civil Order', description: 'Piltover Wardens require Council authorization to stage armed raids deep inside the Undercity Sump.', penalty: 'Formal censure by Sheriff’s Office.' }
  ],
  demacia: [
    { id: 1, title: 'Petricite Registration Edict', category: 'Arcane & Magic', description: 'Unregistered arcane spellcasting within the Great City of Demacia is strictly scrutinized by Mageseeker Wardens.', penalty: 'Petricite manacles and tribunal review.' },
    { id: 2, title: 'Dauntless Hospitality Oath', category: 'Civil Order', description: 'Every Demacian garrison must offer food, shelter, and safe road escort to law-abiding pilgrims.', penalty: 'Loss of knightly honor.' },
    { id: 3, title: 'Silverwing Nest Protection', category: 'Strange & Custom', description: 'Disturbing Silverwing raptor eyries near High Silvermere is treated as treason against the aerial guard.', penalty: '200 Gold Gears fine & border service.' },
    { id: 4, title: 'Petricite Forest Quarantine', category: 'Major Decree', description: 'Harvesting living Petricite whitewood without royal charter is forbidden.', penalty: 'Imprisonment in the Crown vaults.' },
    { id: 5, title: 'Honor Duel Code', category: 'Civil Order', description: 'Noble disputes between Demacian Houses (Crownguard, Laurent, Buvelle) must be resolved by formal witness duel.', penalty: 'Revocation of House crest.' },
    { id: 6, title: 'Border Watch Beacon Law', category: 'Major Decree', description: 'Spotting Noxian warbands requires lighting the nearest mountain beacon immediately.', penalty: 'Court-martial.' }
  ],
  noxus: [
    { id: 1, title: 'The Principles of Strength', category: 'Major Decree', description: 'Any citizen regardless of ancestry may rise in Noxus through Might, Vision, or Guile.', penalty: 'Stagnation brings exile or demotion.' },
    { id: 2, title: 'Trifarix Imperial Levy', category: 'Trade & Commerce', description: 'Annexed cities keep local faiths and customs provided they pay iron tithes and supply legion recruits.', penalty: 'Siege by Trifarian Legion.' },
    { id: 3, title: 'Reckoning Arena Sovereignty', category: 'Civil Order', description: 'Debts of honor or blood may be settled legally inside the Noxian Reckoning pits.', penalty: 'Forfeiture of estate if fleeing the pit.' },
    { id: 4, title: 'Black Rose Silence', category: 'Strange & Custom', description: 'Speaking openly of the Pale Woman’s inner cabal inside Noxus Prime taverns is considered fatal indiscretion.', penalty: 'Mysterious disappearance.' },
    { id: 5, title: 'Warmason Road Priority', category: 'Civil Order', description: 'Merchant carts must yield the center cobbles to marching Trifarian cohorts and basilisk riders.', penalty: 'Confiscation of draft beasts.' }
  ],
  freljord: [
    { id: 1, title: 'Law of the Warm Hearth', category: 'Major Decree', description: 'No traveler arriving during a whiteout blizzard may be turned away from the hearth-fire without warm broth.', penalty: 'Blood-oath feud and banishment.' },
    { id: 2, title: 'True Ice Reverence', category: 'Arcane & Magic', description: 'Only Iceborn may carry raw True Ice weapons; handing True Ice to an unprepared outsider is reckless murder.', penalty: 'Tribal exile.' },
    { id: 3, title: 'Poro-Snax Hospitality', category: 'Strange & Custom', description: 'Harming a Poro brings terrible winter luck and immediate fury from every Freljordian warrior.', penalty: 'Thrown into a frozen fjord.' },
    { id: 4, title: 'Warmother’s Challenge', category: 'Civil Order', description: 'Leadership of a tribe is held by strength and wisdom; challenges are fought fairly in the snow circle.', penalty: 'Yielding honor.' },
    { id: 5, title: 'Frostguard Tithe', category: 'Major Decree', description: 'Northern settlements near the Citadel must report any dreams of Watchers beneath the ice.', penalty: 'Visit from Frostguard inquisitors.' }
  ],
  ionia: [
    { id: 1, title: 'Harmony of the First Lands', category: 'Major Decree', description: 'Strip-mining, burning spirit groves, or damming ley-streams provokes both mortal and spirit retaliation.', penalty: 'Exile from all Ionian provinces.' },
    { id: 2, title: 'Kinkou Balance Mandate', category: 'Arcane & Magic', description: 'Forbidden shadow arts and demon-binding are monitored closely by the Kinkou Order.', penalty: 'Intervention by the Eye of Twilight.' },
    { id: 3, title: 'Vastayan Accord', category: 'Civil Order', description: 'Sacred Vastayan wild-magic shrines remain sovereign ground free from human taxation.', penalty: 'Immediate Vastayan guerrilla ambush.' },
    { id: 4, title: 'Placidium Sanctuary', category: 'Major Decree', description: 'Weapons must be peace-bound within the gardens of the Placidium of Navori.', penalty: 'Disarming by Monastery blades.' },
    { id: 5, title: 'Spirit Blossom Reverence', category: 'Strange & Custom', description: 'During the Blossom Festival, lanterns left for departed ancestors must never be extinguished.', penalty: 'Haunting by restless Azakana.' }
  ],
  shurima: [
    { id: 1, title: 'Water Is Sacred', category: 'Major Decree', description: 'Poisoning an oasis well or hoarding spring water during a drought is the gravest crime in Shurima.', penalty: 'Abandoned in the deep dunes.' },
    { id: 2, title: 'Emperor’s Sun-Disc Tithe', category: 'Trade & Commerce', description: 'Ancient Ascended relics excavated near the Capital must be declared before Azir’s Sand Soldiers.', penalty: 'Seizure of relic & exile.' },
    { id: 3, title: 'Icathia Quarantine', category: 'Arcane & Magic', description: 'Entering the sunken Void rift of Icathia without a Void Hunter guide is prohibited by caravan guilds.', penalty: 'Void-corruption quarantine.' },
    { id: 4, title: 'Oasis Caravan Truce', category: 'Civil Order', description: 'Rival mercenary companies observe strict ceasefires within 500 paces of Nashramae and Bel’zhun wells.', penalty: 'Blacklisted by all Shuriman traders.' }
  ],
  targon: [
    { id: 1, title: 'Solari Sun Supremacy', category: 'Major Decree', description: 'Within Solari highland sanctuaries, open Lunari moon-worship is outlawed by the elders.', penalty: 'Confrontation with Solari Sun-Paladins.' },
    { id: 2, title: 'Pilgrim’s Ascent Right', category: 'Civil Order', description: 'No warrior may bar a genuine climber from attempting the sacred ascent up Mount Targon.', penalty: 'Celestial disfavor.' },
    { id: 3, title: 'Starforged Relic Oath', category: 'Arcane & Magic', description: 'Celestial artifacts fallen from the Peak belong to the mountain tribes and must never be sold to Noxus.', penalty: 'Hunted by Rakkor warriors.' }
  ],
  ixtal: [
    { id: 1, title: 'The Great Veil of Secrecy', category: 'Major Decree', description: 'Outsiders discovered inside Ixaocan’s elemental walls are forbidden from revealing Ixtal’s survival to the world.', penalty: 'Permanent detention or memory-veiling.' },
    { id: 2, title: 'Yun Tal Axiom Hierarchy', category: 'Arcane & Magic', description: 'Only certified Axiomata mages may alter riverbeds or jungle monoliths.', penalty: 'Stripping of elemental rank.' },
    { id: 3, title: 'Brackern Earth-Song Peace', category: 'Strange & Custom', description: 'Mining crystalline scorpions or disturbing ancient earth-shrines invites Skarner’s wrath.', penalty: 'Crushed by living granite.' }
  ],
  bilgewater: [
    { id: 1, title: 'Law of the Slaughter Docks', category: 'Major Decree', description: 'What you kill at sea is yours to haul, provided you pay the Dockmaster’s 10% Silver Serpent cut.', penalty: 'Tossed to harbor razorfin sharks.' },
    { id: 2, title: 'Pay the Tithe to the Deep', category: 'Strange & Custom', description: 'Every ship leaving Bilgewater Bay tosses a coin overboard to appease the Bearded Lady and Nautilus.', penalty: 'Ship dragged beneath the waves.' },
    { id: 3, title: 'Parley at the Salty Scourge', category: 'Civil Order', description: 'Captain’s parley inside neutral Bilgewater taverns forbids drawing steel until the ale hits the table.', penalty: 'Banned from port repairs.' },
    { id: 4, title: 'Harrowing Curfew', category: 'Arcane & Magic', description: 'When green Black Mist rolls over the bay, light Buhru incense lanterns and bolt every shutter.', penalty: 'Soul harvested by Mistwraiths.' }
  ],
  shadow_isles: [
    { id: 1, title: 'No Living Law Remains', category: 'Major Decree', description: 'Only the Sentinel Relic Light and Nagakabouros charms hold back the Ruination’s curse.', penalty: 'Eternal servitude in the Black Mist.' },
    { id: 2, title: 'Never Extinguish Relic Light', category: 'Arcane & Magic', description: 'Explorers looting Helia’s vaults must keep blessed lanterns burning at all times.', penalty: 'Ambush by Thresh’s Chain-Wardens.' }
  ],
  bandle_city: [
    { id: 1, title: 'Whimsy Above Worry', category: 'Strange & Custom', description: 'Grumpy bureaucrats who try to tax Yordle tea parties are politely polymorphed into squirrels until they apologize.', penalty: '24 hours as a fluffy woodland critter.' },
    { id: 2, title: 'Portal Gate Etiquette', category: 'Arcane & Magic', description: 'Always knock twice and offer a baked pie before stepping through a Bandlewood spirit gate.', penalty: 'Teleported randomly into a Freljord snowbank.' }
  ]
};

export const MAP_REGIONS: MapRegion[] = [
  {
    id: 'piltover_zaun',
    name: 'Piltover & Zaun',
    color: '#0ac8b9',
    bgGradient: 'from-cyan-950/60 via-amber-950/30 to-emerald-950/50',
    accentBorder: 'border-[#0ac8b9]',
    description: 'The gleaming City of Progress towering above the neon-lit, chem-powered Undercity of Zaun—heart of Runeterra’s trade, Hextech airships, and Shimmer alchemy.',
    ruler: 'The Council of Piltover & Zaun Chem-Barons',
    biome: 'Temperate Coastal Cliffs & Industrial Undercity'
  },
  {
    id: 'demacia',
    name: 'Demacia',
    color: '#38bdf8',
    bgGradient: 'from-sky-950/60 to-slate-900/60',
    accentBorder: 'border-sky-400',
    description: 'A proud, sunlit kingdom of gleaming white Petricite citadels, disciplined vanguard knights, and sweeping emerald valleys.',
    ruler: 'King Jarvan IV & House Crownguard',
    biome: 'Temperate Valleys & Petricite Forests'
  },
  {
    id: 'noxus',
    name: 'Noxus',
    color: '#dc2626',
    bgGradient: 'from-red-950/60 to-zinc-950/60',
    accentBorder: 'border-red-500',
    description: 'A vast, meritocratic expansionist empire built around the obsidian Immortal Bastion, where Might, Vision, and Guile decide every destiny.',
    ruler: 'The Trifarix (Swain, Darius & The Faceless)',
    biome: 'Rugged Steppe, Volcanic Highlands & Basalt Plains'
  },
  {
    id: 'freljord',
    name: 'The Freljord',
    color: '#93c5fd',
    bgGradient: 'from-blue-950/70 to-slate-950/70',
    accentBorder: 'border-blue-300',
    description: 'An unforgiving, perpetually frozen tundra of glaciers, Iceborn tribes, ancient demigods, and secrets locked beneath the Howling Abyss.',
    ruler: 'Avarosans (Ashe), Winter’s Claw (Sejuani) & Frostguard (Lissandra)',
    biome: 'Arctic Tundra & Glacial Mountain Spires'
  },
  {
    id: 'ionia',
    name: 'Ionia (The First Lands)',
    color: '#ec4899',
    bgGradient: 'from-pink-950/50 to-indigo-950/60',
    accentBorder: 'border-pink-400',
    description: 'An enchanted eastern archipelago where wild spirit magic flows through sakura groves, ancient monasteries, and Vastayan sanctuaries.',
    ruler: 'Decentralized Provinces, Karma & Kinkou Order',
    biome: 'Temperate Spirit-Blossom Archipelago'
  },
  {
    id: 'shurima',
    name: 'Shurima',
    color: '#eab308',
    bgGradient: 'from-amber-950/60 to-yellow-950/50',
    accentBorder: 'border-amber-400',
    description: 'A scorching golden desert empire rising anew beneath the resurrected Sun Disc, scarred in the south by sunken Void rifts of Icathia.',
    ruler: 'Emperor Azir & Sovereign Oasis Cities',
    biome: 'Arid Golden Desert & Oasis Canyons'
  },
  {
    id: 'targon',
    name: 'Mount Targon',
    color: '#a855f7',
    bgGradient: 'from-purple-950/60 to-indigo-950/60',
    accentBorder: 'border-purple-400',
    description: 'The towering celestial peak piercing the heavens, home to the warring Solari and Lunari orders and the chosen mortal vessels of the Aspects.',
    ruler: 'Solari Elders, Lunari Mystics & Celestial Aspects',
    biome: 'Alpine Starlit Peaks & High Plateaus'
  },
  {
    id: 'ixtal',
    name: 'Ixtal',
    color: '#22c55e',
    bgGradient: 'from-emerald-950/60 to-teal-950/60',
    accentBorder: 'border-emerald-400',
    description: 'A hidden, fiercely guarded rainforest arcology where Yun Tal elemental masters shape jungle stone, river, and flame.',
    ruler: 'The Yun Tal Ruling Caste of Ixaocan',
    biome: 'Dense Tropical Rainforest & Jade Arcologies'
  },
  {
    id: 'bilgewater',
    name: 'Bilgewater (Serpent Isles)',
    color: '#f97316',
    bgGradient: 'from-orange-950/60 to-cyan-950/60',
    accentBorder: 'border-orange-400',
    description: 'A raucous, lawless pirate haven built over monster-hunting Slaughter Docks where fortunes are won in Silver Serpents or lost to the sea.',
    ruler: 'Captain Sarah Fortune & Buhru Priestesses',
    biome: 'Maritime Tropical Archipelago & Sea Coves'
  },
  {
    id: 'shadow_isles',
    name: 'The Shadow Isles',
    color: '#10b981',
    bgGradient: 'from-teal-950/80 to-zinc-950/80',
    accentBorder: 'border-teal-400',
    description: 'Once the utopian Blessed Isles, now shrouded forever in the necrotic Black Mist of the Ruination, teeming with wraiths and ancient relics.',
    ruler: 'The Black Mist, Thresh & Undying Revenants',
    biome: 'Haunted Black-Mist Ruins & Necrotic Shores'
  },
  {
    id: 'bandle_city',
    name: 'Bandle City',
    color: '#c084fc',
    bgGradient: 'from-fuchsia-950/60 to-violet-950/60',
    accentBorder: 'border-fuchsia-400',
    description: 'The whimsical, hidden Spirit Realm homeland of the Yordles, accessible through enchanted Bandlewood portals scattered across Runeterra.',
    ruler: 'Yordle Council & Bandle Scouts',
    biome: 'Enchanted Spirit-Glade & Floating Meadows'
  }
];

export const MAP_LOCATIONS: LocationPoint[] = [
  // --- PILTOVER & ZAUN ---
  {
    id: 'piltover',
    name: 'Piltover (City of Progress)',
    regionId: 'piltover_zaun',
    type: 'capital',
    x: 59.5,
    y: 51.0,
    icon: '⚙️',
    summary: 'Gleaming Hextech metropolis, Academy laboratories, and Hexgate airship docks.',
    description: 'Straddling the Sun Gates between Valoran and Shurima, Piltover gleams with golden domes, brass sky-bridges, Hextech workshops, and bustling merchant guilds.',
    population: '140,000',
    rulerOrFaction: 'Council of Piltover & Clan Ferros',
    tradeGoods: ['Hex Crystals', 'Clockwork Gear', 'Hextech Airships', 'Precision Rifles'],
    dangerLevel: 'Safe',
    crimeRate: 'Low (Warden Patrolled)',
    atmosphere: 'Whirring brass pistons, blue Hextech streetlamps, and airships drifting through sunlit clouds.',
    travelerPerks: 'Full access to Hextech shops, Academy libraries, and airship charters across Runeterra.',
    questHook: 'A rogue shipment of unstable Hex Crystals went missing between the Academy vault and the Bridge of Progress.',
    isPort: true,
    realEstate: {
      economicTier: 'Wealthy Metropolis',
      cottagePrice: '2,200 Gold Gears',
      manorPrice: '12,000 Gold Gears',
      shopLeasePrice: '180 Gold Gears / mo',
      landAcrePrice: '4,500 Gold Gears',
      housingAvailability: 'Competitive — Guild sponsorship preferred',
      taxRate: '10% Council Progress Levy',
      regionalEconomyInfo: 'Global banking hub; Gold Gears and Hex Crystals flow from every continent.',
      localPoliticsInfo: 'Merchant Houses vie for Council seats while debating Zaun’s independence.'
    }
  },
  {
    id: 'zaun',
    name: 'Zaun (The Undercity)',
    regionId: 'piltover_zaun',
    type: 'city',
    x: 59.5,
    y: 57.0,
    icon: '🧪',
    summary: 'Neon-green Chemtech labyrinth of Sump markets, Shimmer labs, and Firelight hideouts.',
    description: 'Carved into the towering ravines directly beneath Piltover, Zaun hums with pressurized emerald pipes, black-market augment clinics, and fierce survivor pride.',
    population: '185,000',
    rulerOrFaction: 'Chem-Barons & The Firelights',
    tradeGoods: ['Shimmer Vials', 'Chemtech Augments', 'Hoverboards', 'Corrosive Acids'],
    dangerLevel: 'Dangerous',
    crimeRate: 'High (Chem-Baron Turf Wars)',
    atmosphere: 'Emerald steam vents, clattering iron lifts, neon tavern signs, and buzzing hoverboards.',
    travelerPerks: 'Unmatched black-market gear, affordable Sump lofts, and experimental cybernetic upgrades.',
    hazardWarnings: 'Thick Zaun Gray smog in lower Sump tiers—carry a respirator mask.',
    questHook: 'The Firelights need daring runners to intercept a Chem-Baron Shimmer convoy heading toward the docks.',
    isPort: true,
    realEstate: {
      economicTier: 'Modest Rural Market',
      cottagePrice: '750 Gold Gears (Sump Loft)',
      manorPrice: '4,500 Gold Gears (Promenade Penthouse)',
      shopLeasePrice: '65 Gold Gears / mo',
      landAcrePrice: '900 Gold Gears',
      housingAvailability: 'Abundant in the Lanes & Sump',
      taxRate: '15% Baron Protection Tribute',
      regionalEconomyInfo: 'Driven by Chemtech refineries, salvage craft, and clandestine smuggling.',
      localPoliticsInfo: 'A fragile truce between Chem-Barons, Viktor’s acolytes, and Ekko’s Firelights.'
    }
  },
  {
    id: 'sun_gates',
    name: 'The Sun Gates',
    regionId: 'piltover_zaun',
    type: 'port',
    x: 64.5,
    y: 50.0,
    icon: '⚓',
    summary: 'Colossal sea-canal locks connecting eastern and western oceans.',
    description: 'Engineered through the narrow isthmus linking Valoran and Shurima, these titanic brass canal gates regulate every galleon passing between continents.',
    population: '22,000',
    rulerOrFaction: 'Piltover Maritime Guild',
    tradeGoods: ['Global Imports', 'Ship Timber', 'Hextech Compasses'],
    dangerLevel: 'Safe',
    crimeRate: 'Low-Moderate (Smuggler Coves)',
    atmosphere: 'Rushing seawater locks, foghorns, and merchant flags from ten nations.',
    isPort: true
  },

  // --- THE FRELJORD ---
  {
    id: 'rakelstake',
    name: 'Rakelstake',
    regionId: 'freljord',
    type: 'port',
    x: 20.0,
    y: 29.0,
    icon: '❄️',
    summary: 'Windswept coastal fort of the Avarosan alliance and western ice-harbor.',
    description: 'Perched atop snow-blanketed bluffs, Rakelstake welcomes Avarosan clans, trading ships braving floating pack-ice, and hardy northern trappers.',
    population: '9,500',
    rulerOrFaction: 'Queen Ashe & The Avarosans',
    tradeGoods: ['Elnuk Wool', 'Whale Oil', 'Poro-Snax', 'Frost-Iron'],
    dangerLevel: 'Moderate',
    crimeRate: 'Low (Tribal Honor)',
    atmosphere: 'Crackling bonfires, barking sled-hounds, and shimmering green auroras overhead.',
    isPort: true
  },
  {
    id: 'frostguard_citadel',
    name: 'Frostguard Citadel & Howling Abyss',
    regionId: 'freljord',
    type: 'hazard',
    x: 26.0,
    y: 31.0,
    icon: '🧊',
    summary: 'Lissandra’s dark-ice fortress spanning the bottomless chasm of the Watchers.',
    description: 'Jagged spires of black-blue True Ice loom over a howling abyss where ancient Watchers sleep frozen beneath layers of eldritch frost.',
    population: '4,200 (Frostguard Monks & Thralls)',
    rulerOrFaction: 'Lissandra, The Ice Witch',
    tradeGoods: ['True Ice Shards', 'Ancient Prophecies'],
    dangerLevel: 'Lethal',
    crimeRate: 'Strict Fanatical Surveillance',
    atmosphere: 'Eerie whispering winds, unmelting obsidian ice, and bone-chilling dread.',
    hazardWarnings: 'Extreme sub-zero blizzards (-28°F); Watchers’ psychic whispers haunt the chasm.'
  },
  {
    id: 'hearth_home',
    name: 'Hearth-Home',
    regionId: 'freljord',
    type: 'ruin',
    x: 32.0,
    y: 25.5,
    icon: '🔥',
    summary: 'Volcanic mountain forge of the primordial ram-god Ornn.',
    description: 'Steam rises from black-basalt caverns warmed by deep magma veins where the Hearthblood once hammered Runeterra’s finest weapons.',
    population: '1,200 (Pilgrim Smiths)',
    rulerOrFaction: 'Ornn’s Hearthblood Disciples',
    tradeGoods: ['Masterwork Forgings', 'Volcanic Iron', 'Hearth-Mead'],
    dangerLevel: 'Dangerous',
    atmosphere: 'Rhythmic hammer-clangs echoing through warm volcanic mist amidst endless snow.'
  },
  {
    id: 'avarosan_glacier',
    name: 'Avarosan Glacier Camp',
    regionId: 'freljord',
    type: 'city',
    x: 35.0,
    y: 15.5,
    icon: '🐺',
    summary: 'Northern war-camp bordering Winter’s Claw and Frost Troll territories.',
    description: 'Fur-lined longhouses dug into glacial ridges where Iceborn scouts watch the white horizon for raiding Drüvask riders and Balestriders.',
    population: '3,800',
    rulerOrFaction: 'Avarosan & Winter’s Claw Borderlands',
    tradeGoods: ['Mammoth Ivory', 'True Ice Relics', 'Winter Furs'],
    dangerLevel: 'Dangerous'
  },

  // --- DEMACIA ---
  {
    id: 'great_city_demacia',
    name: 'Great City of Demacia',
    regionId: 'demacia',
    type: 'capital',
    x: 28.5,
    y: 44.0,
    icon: '🛡️',
    summary: 'Gleaming white Petricite capital of valor, knights, and the royal Lightshield palace.',
    description: 'Towering alabaster walls infused with anti-magic Petricite crown a sunlit valley. Banners of royal blue and gold flutter above clean stone boulevards.',
    population: '125,000',
    rulerOrFaction: 'King Jarvan IV & Dauntless Vanguard',
    tradeGoods: ['Petricite Steel', 'Demacian Plate', 'Silverwing Mounts', 'Fine Tapestries'],
    dangerLevel: 'Safe',
    crimeRate: 'Very Low',
    atmosphere: 'Trumpets at dawn, marching silver-clad knights, and monumental white-stone statues.',
    travelerPerks: 'Unmatched armor smiths, fair healing halls, and high bounties on monsters.',
    realEstate: {
      economicTier: 'Wealthy Metropolis',
      cottagePrice: '1,900 Gold Gears',
      manorPrice: '10,500 Gold Gears',
      shopLeasePrice: '140 Gold Gears / mo',
      landAcrePrice: '3,200 Gold Gears',
      housingAvailability: 'Selective — Citizen voucher required',
      taxRate: '8% Crown Defense Tithe',
      regionalEconomyInfo: 'Prosperous agrarian and heavy-steel economy backed by gold reserves.',
      localPoliticsInfo: 'Tensions simmer between traditional Mageseekers and King Jarvan’s reforms.'
    }
  },
  {
    id: 'high_silvermere',
    name: 'High Silvermere',
    regionId: 'demacia',
    type: 'city',
    x: 35.5,
    y: 40.5,
    icon: '🦅',
    summary: 'Alpine fortress-city famed for its Silverwing raptor riders and mountain smithies.',
    description: 'Built into gleaming silver-veined cliffs guarding Demacia’s eastern passes, High Silvermere is the ancestral seat of House Crownguard.',
    population: '32,000',
    rulerOrFaction: 'House Crownguard & Silverwing Knights',
    tradeGoods: ['Silver Ore', 'Raptor Saddles', 'Vanguard Halberds'],
    dangerLevel: 'Safe'
  },
  {
    id: 'fossbarrow',
    name: 'Fossbarrow',
    regionId: 'demacia',
    type: 'city',
    x: 24.5,
    y: 38.5,
    icon: '🌾',
    summary: 'Misty borderland town whispered to be stalked by an ancient scarecrow demon.',
    description: 'Golden wheat fields surround quiet stone cottages—yet locals bolt their doors before dusk whenever crows gather silently in the fog.',
    population: '6,800',
    rulerOrFaction: 'Demacian Border Garrison',
    tradeGoods: ['Golden Grain', 'Petricite Timber', 'Cider'],
    dangerLevel: 'Moderate',
    questHook: 'Three patrols vanished in the northern cornfields after hearing voices mimicking their fallen comrades.'
  },

  // --- NOXUS ---
  {
    id: 'noxus_prime',
    name: 'Noxus Prime',
    regionId: 'noxus',
    type: 'capital',
    x: 49.0,
    y: 31.0,
    icon: '⚔️',
    summary: 'Iron-walled imperial heart of Noxus, home to the Trifarix and Reckoning arenas.',
    description: 'Black-basalt spires, roaring blacksmith furnaces, and crimson war-banners define this fiercely cosmopolitan capital where strength earns glory.',
    population: '210,000',
    rulerOrFaction: 'The Trifarix Council',
    tradeGoods: ['Black-Iron Weapons', 'War-Basilisks', 'Crimson Wine', 'Siege Engines'],
    dangerLevel: 'Moderate',
    crimeRate: 'Moderate (Guild-Regulated)',
    atmosphere: 'Cheering arena crowds, crimson ravens perched on spikes, and legion drums.',
    realEstate: {
      economicTier: 'Prosperous Trade Guild',
      cottagePrice: '1,400 Gold Gears',
      manorPrice: '8,500 Gold Gears',
      shopLeasePrice: '110 Gold Gears / mo',
      landAcrePrice: '2,100 Gold Gears',
      housingAvailability: 'Open to anyone who can pay or earn citizenship',
      taxRate: '12% Imperial War Levy',
      regionalEconomyInfo: 'Driven by conquest spoils, weapons manufacturing, and continental trade.',
      localPoliticsInfo: 'Swain’s Trifarix balances open military might against the secretive Black Rose.'
    }
  },
  {
    id: 'immortal_bastion',
    name: 'The Immortal Bastion',
    regionId: 'noxus',
    type: 'ruin',
    x: 56.5,
    y: 37.5,
    icon: '🏰',
    summary: 'Ancient black-iron citadel raised by Mordekaiser long before Noxus existed.',
    description: 'A titanic, labyrinthine fortress of seamless dark iron hiding subterranean vaults, Crimson Circle salons, and whispers of the Death Realm.',
    population: '45,000 (Garrison & Aristocrats)',
    rulerOrFaction: 'Trifarix & Secret Black Rose Vaults',
    tradeGoods: ['Forbidden Tomes', 'Hemomantic Relics', 'Dark-Iron Ingots'],
    dangerLevel: 'Dangerous'
  },
  {
    id: 'rasiliama',
    name: 'Rasiliama (Northern War-Port)',
    regionId: 'noxus',
    type: 'port',
    x: 53.0,
    y: 25.5,
    icon: '⛵',
    summary: 'Noxian naval staging harbor launching Leviathan warships across the Ionian Sea.',
    description: 'Ironclad shipyards clatter day and night refitting crimson-sailed war galleys and loading supply crates for eastern expeditions.',
    population: '28,000',
    rulerOrFaction: 'Noxian Admiralty',
    tradeGoods: ['Warship Hulls', 'Naval Cannons', 'Salted Rations'],
    dangerLevel: 'Moderate',
    isPort: true
  },
  {
    id: 'basilich',
    name: 'Basilich',
    regionId: 'noxus',
    type: 'city',
    x: 52.5,
    y: 46.5,
    icon: '🦎',
    summary: 'Southern Noxian trade crossroads and famed war-basilisk breeding grounds.',
    description: 'Caravans from Piltover and Shurima converge beneath basalt arches while beast-tamers break six-legged basilisks in dusty stockades.',
    population: '39,000',
    rulerOrFaction: 'Noxian Warmasons Guild',
    tradeGoods: ['War-Basilisks', 'Steppe Horses', 'Spices'],
    dangerLevel: 'Moderate'
  },

  // --- IONIA ---
  {
    id: 'placidium_navori',
    name: 'Placidium of Navori',
    regionId: 'ionia',
    type: 'capital',
    x: 72.0,
    y: 26.5,
    icon: '🌸',
    summary: 'Sacred sunlit sanctuary of Ionian spirit harmony and site of Irelia’s stand.',
    description: 'Floating spirit-stone terraces surrounded by blooming cherry trees where Ionian elders, monks, and Vastaya gather to commune with the First Lands.',
    population: '26,000',
    rulerOrFaction: 'Karma & Navori Elders',
    tradeGoods: ['Spirit Blossom Tea', 'Ionian Silk', 'Wuju Steel', 'Meditation Beads'],
    dangerLevel: 'Safe',
    crimeRate: 'Very Low',
    atmosphere: 'Drifting pink sakura petals, wind chimes, and gentle golden spirit-lights.',
    realEstate: {
      economicTier: 'Modest Rural Market',
      cottagePrice: '1,300 Gold Gears (Bamboo Sanctuary)',
      manorPrice: '6,800 Gold Gears',
      shopLeasePrice: '85 Gold Gears / mo',
      landAcrePrice: '1,800 Gold Gears',
      housingAvailability: 'Requires harmony pledge with local village',
      taxRate: '5% Voluntary Grove Offering',
      regionalEconomyInfo: 'Artisan silk, calligraphy, tea, and spirit-forged weaponry.',
      localPoliticsInfo: 'Debate rages between traditional pacifists and the militant Navori Brotherhood.'
    }
  },
  {
    id: 'wehle',
    name: 'Weh’le',
    regionId: 'ionia',
    type: 'port',
    x: 75.0,
    y: 34.5,
    icon: '🏮',
    summary: 'Vibrant Ionian coastal bazaar welcoming ships from Piltover and Bilgewater.',
    description: 'Lantern-lit timber piers cascade down verdant cliffs into turquoise waters, alive with musicians, merchants, and tavern storytellers.',
    population: '42,000',
    rulerOrFaction: 'Merchant Council of Weh’le',
    tradeGoods: ['Spiced Teas', 'Porcelain', 'Painted Fans', 'Spirit Silk'],
    dangerLevel: 'Safe',
    isPort: true
  },
  {
    id: 'kinkou_monastery',
    name: 'Kinkou Mountain Monastery',
    regionId: 'ionia',
    type: 'city',
    x: 76.5,
    y: 18.0,
    icon: '☯️',
    summary: 'Mist-shrouded highland temple of the Kinkou ninjas and twilight balance.',
    description: 'Carved into twin emerald mountain peaks above cascading waterfalls, where students train to bridge the Spirit and Physical Realms.',
    population: '4,500',
    rulerOrFaction: 'Shen (Eye of Twilight) & Kennen',
    tradeGoods: ['Kinkou Smoke Vials', 'Spirit Blades', 'Scrolls of Balance'],
    dangerLevel: 'Moderate'
  },
  {
    id: 'shon_xan',
    name: 'Shon-Xan Highlands',
    regionId: 'ionia',
    type: 'hazard',
    x: 80.5,
    y: 41.5,
    icon: '🗡️',
    summary: 'Contested southern Ionian forests hiding Order of Shadow temples and Azakana.',
    description: 'Ancient scarred groves where remnants of Noxian war-camps clash with Zed’s shadow acolytes and restless spirit demons.',
    population: '14,000',
    rulerOrFaction: 'Order of Shadow & Vastayan Tribes',
    tradeGoods: ['Shadow-Forged Steel', 'Rare Herbs'],
    dangerLevel: 'Dangerous'
  },

  // --- SHURIMA ---
  {
    id: 'capital_shurima',
    name: 'Capital of Shurima (The Sun Disc)',
    regionId: 'shurima',
    type: 'capital',
    x: 55.5,
    y: 63.0,
    icon: '☀️',
    summary: 'Resurrected golden oasis city crowned by the floating celestial Sun Disc.',
    description: 'Cascading crystal waters pour from the Oasis of the Dawn across gleaming sandstone avenues patrolled by shimmering Sand Soldiers.',
    population: '95,000',
    rulerOrFaction: 'Emperor Azir & Archivist Nasus',
    tradeGoods: ['Sun-Gold Relics', 'Sand-Skimmers', 'Oasis Spices', 'Ascended Scrolls'],
    dangerLevel: 'Moderate',
    crimeRate: 'Low (Sand Soldier Patrols)',
    atmosphere: 'Blinding golden sunlight, fluttering desert silks, and distant solar chimes.',
    realEstate: {
      economicTier: 'Prosperous Trade Guild',
      cottagePrice: '1,200 Gold Gears (Oasis Outpost)',
      manorPrice: '7,400 Gold Gears',
      shopLeasePrice: '90 Gold Gears / mo',
      landAcrePrice: '1,600 Gold Gears',
      housingAvailability: 'Rapidly expanding as citizens return',
      taxRate: '8% Imperial Reconstruction Tithe',
      regionalEconomyInfo: 'Relic excavation, water commerce, and trans-desert skimmers.',
      localPoliticsInfo: 'Azir rebuilds the empire while independent towns guard their autonomy.'
    }
  },
  {
    id: 'nashramae',
    name: 'Nashramae',
    regionId: 'shurima',
    type: 'port',
    x: 61.5,
    y: 73.5,
    icon: '🏺',
    summary: 'Bustling river-and-coast trade hub famous for grand bazaars and mercenary guilds.',
    description: 'Colorful awnings shade spice markets, camel pens, and treasure brokers selling genuine—and forged—Shuriman antiquities.',
    population: '58,000',
    rulerOrFaction: 'Merchant Princes of Nashramae',
    tradeGoods: ['Sun-Compasses', 'Desert Silks', 'Exotic Elixirs'],
    dangerLevel: 'Moderate',
    isPort: true
  },
  {
    id: 'belzhun',
    name: 'Bel’zhun',
    regionId: 'shurima',
    type: 'city',
    x: 57.0,
    y: 81.5,
    icon: '🏜️',
    summary: 'Fortified southern desert crossroads watching the scorched wastes of Icathia.',
    description: 'Thick sandstone ramparts shelter Noxian garrisons, Shuriman nomads, and scarred Void Hunters trading intelligence.',
    population: '24,000',
    rulerOrFaction: 'Noxian-Shuriman Protectorate',
    tradeGoods: ['Void-Bane Antivenom', 'Water Skins', 'Bronze Arms'],
    dangerLevel: 'Dangerous'
  },
  {
    id: 'icathia_ruined',
    name: 'Icathia (Ruined Void Chasm)',
    regionId: 'shurima',
    type: 'hazard',
    x: 52.5,
    y: 83.5,
    icon: '🟣',
    summary: 'Shattered purple abyss leaking Voidborn horrors into southern Shurima.',
    description: 'Jagged spires of vitrified glass lean over pulsing amethyst fissures where reality itself unravels into hungry Void coral.',
    population: 'Unknown (Void Cultists & Hunters)',
    rulerOrFaction: 'The Void & Kassadin’s Hunters',
    tradeGoods: ['Void Coral', 'Icathian Relics', 'Forbidden Plasma Shards'],
    dangerLevel: 'Lethal',
    hazardWarnings: 'Xer’Sai burrowers and Voidlings ambush any unguarded camp.'
  },

  // --- MOUNT TARGON ---
  {
    id: 'mount_targon',
    name: 'Mount Targon Foothills & Rakkor',
    regionId: 'targon',
    type: 'city',
    x: 38.0,
    y: 82.0,
    icon: '🏔️',
    summary: 'Highland Solari temples, Rakkor warrior villages, and pilgrim trailheads.',
    description: 'Terraced marble shrines cling to purple-lit mountain slopes where pilgrims prepare for the perilous climb toward the stars.',
    population: '19,000',
    rulerOrFaction: 'Solari Elders & Rakkor Tribes',
    tradeGoods: ['Star-Iron Weapons', 'Climbing Gear', 'Starlight Dew'],
    dangerLevel: 'Moderate'
  },
  {
    id: 'targon_peak',
    name: 'The Peak of Mount Targon',
    regionId: 'targon',
    type: 'hazard',
    x: 37.0,
    y: 76.5,
    icon: '✨',
    summary: 'Starlit summit piercing the celestial realm of the Aspects.',
    description: 'Above the clouds where constellations swirl close enough to touch, only the most unyielding souls survive the climb to claim celestial destiny.',
    population: 'Rare Ascended Pilgrims',
    rulerOrFaction: 'The Celestial Aspects',
    tradeGoods: ['Celestial Shards', 'Starforged Blessings'],
    dangerLevel: 'Lethal'
  },

  // --- IXTAL ---
  {
    id: 'ixaocan',
    name: 'Ixaocan (Hidden Arcology)',
    regionId: 'ixtal',
    type: 'capital',
    x: 65.5,
    y: 74.0,
    icon: '🌿',
    summary: 'Ancient jade-and-stone pyramid metropolis hidden inside emerald rainforests.',
    description: 'Soaring terraced aqueducts and floating elemental obelisks rise above mist-shrouded canopies where Yun Tal mages command nature itself.',
    population: '82,000',
    rulerOrFaction: 'The Yun Tal Ruling Caste',
    tradeGoods: ['Elemental Gems', 'Axiomata Scrolls', 'Rare Jungle Venoms'],
    dangerLevel: 'Moderate',
    realEstate: {
      economicTier: 'Exorbitant Imperial Luxury',
      cottagePrice: '2,800 Gold Gears (Canopy Villa)',
      manorPrice: '14,000 Gold Gears',
      shopLeasePrice: '200 Gold Gears / mo',
      landAcrePrice: '5,000 Gold Gears',
      housingAvailability: 'Restricted to citizens & honored Yun Tal guests',
      taxRate: '10% Elemental Tithe',
      regionalEconomyInfo: 'Self-sustaining arcology rich in gems, rare flora, and elemental craft.',
      localPoliticsInfo: 'Traditional isolationists clash with Princess Qiyana’s expansionist ambitions.'
    }
  },
  {
    id: 'ixtali_canopy',
    name: 'Ixtali Outer Jungle & Brackern Caves',
    regionId: 'ixtal',
    type: 'hazard',
    x: 68.5,
    y: 79.0,
    icon: '🌴',
    summary: 'Untamed rainforest prowled by Nidalee’s pack, Kiilash hunters, and earth elementals.',
    description: 'Towering emerald trees conceal glowing crystal caverns, carnivorous blossoms, and ancient Monolith fragments.',
    population: 'Nomadic Jungle Tribes',
    rulerOrFaction: 'Vastayan Hunters & Brackern Guardians',
    tradeGoods: ['Brackern Crystals', 'Exotic Herbs', 'Monster Hides'],
    dangerLevel: 'Dangerous'
  },

  // --- BILGEWATER ---
  {
    id: 'bilgewater_bay',
    name: 'Bilgewater (Slaughter Docks)',
    regionId: 'bilgewater',
    type: 'pirate',
    x: 78.5,
    y: 62.0,
    icon: '🏴‍☠️',
    summary: 'Raucous pirate port built from salvaged shipwrecks, rum taverns, and monster docks.',
    description: 'Hanging galleons, creaking rope bridges, and booming cannons overlook a bay crimson with freshly hauled sea-serpents and bustling Silver Serpent markets.',
    population: '74,000',
    rulerOrFaction: 'Captain Sarah Fortune & Pirate Captains',
    tradeGoods: ['Kraken Rum', 'Flintlock Pistols', 'Serpent-Hunter Ships', 'Black Powder'],
    dangerLevel: 'Dangerous',
    crimeRate: 'Very High (Pirate Code)',
    atmosphere: 'Salt spray, rowdy shanties, clinking Silver Serpents, and gunpowder smoke.',
    travelerPerks: 'Hire ships, gamble at Twisted Fate’s tables, and claim giant sea-monster bounties.',
    isPort: true,
    realEstate: {
      economicTier: 'Modest Rural Market',
      cottagePrice: '900 Gold Gears (Dockside Tavern)',
      manorPrice: '5,500 Gold Gears (Cliffside Captain’s Roost)',
      shopLeasePrice: '75 Gold Gears / mo',
      landAcrePrice: '1,100 Gold Gears',
      housingAvailability: 'Easy if you can defend your front door',
      taxRate: '10% Harbor Master Cut',
      regionalEconomyInfo: 'Monster hunting, smuggling, shipbuilding, and high-stakes gambling.',
      localPoliticsInfo: 'Miss Fortune keeps chaotic crews in line while Gangplank plots in the shadows.'
    }
  },
  {
    id: 'serpent_isles',
    name: 'Buhru Temples (Serpent Isles)',
    regionId: 'bilgewater',
    type: 'city',
    x: 77.0,
    y: 66.5,
    icon: '🐙',
    summary: 'Sacred volcanic sanctuaries of Nagakabouros overlooking Bilgewater Bay.',
    description: 'Ancient stone carvings of golden ocean serpents stand tall against sea squalls, glowing with emerald spirit-wards that repel the Harrowing.',
    population: '16,000',
    rulerOrFaction: 'Truth Bearer Illaoi & Buhru Priesthood',
    tradeGoods: ['Blessed Sea-Salt', 'Golden Totems', 'Harrowing Charms'],
    dangerLevel: 'Moderate',
    isPort: true
  },

  // --- THE SHADOW ISLES ---
  {
    id: 'helia_ruined',
    name: 'Helia (Ruined Capital)',
    regionId: 'shadow_isles',
    type: 'ruin',
    x: 85.0,
    y: 80.0,
    icon: '💀',
    summary: 'Shattered white marble capital of the Blessed Isles drowned in Black Mist.',
    description: 'Collapsed libraries and broken aqueducts glow with eerie turquoise fog as wraiths, Ledros-knights, and Yorick’s Mist Walkers stalk the plazas.',
    population: 'Undead Legions & Wandering Sentinels',
    rulerOrFaction: 'The Black Mist & Thresh',
    tradeGoods: ['Relic Stones', 'Waters of Life', 'Cursed Grimoires'],
    dangerLevel: 'Lethal',
    hazardWarnings: 'Perpetual necrotic Black Mist drains the unprepared; carry Sentinel Relic Lanterns.'
  },
  {
    id: 'shadow_vaults',
    name: 'Vaults of the Twisted Treeline',
    regionId: 'shadow_isles',
    type: 'hazard',
    x: 88.5,
    y: 77.5,
    icon: '🕷️',
    summary: 'Web-choked necrotic forest housing Vilemaw’s shrine and forbidden Blessed Isles vaults.',
    description: 'Gnarled deadwood trees twine around iron vault doors guarded by Elise’s cultists, spectral spiders, and ancient corrupted treants.',
    population: 'Unknown',
    rulerOrFaction: 'Vilemaw & Black Rose Relic Seekers',
    tradeGoods: ['Ancient Artifacts', 'Shadow Silk', 'Soul Shards'],
    dangerLevel: 'Lethal'
  },

  // --- BANDLE CITY ---
  {
    id: 'bandle_portal',
    name: 'Bandle City (Spirit Portal Glade)',
    regionId: 'bandle_city',
    type: 'unknown',
    x: 7.5,
    y: 21.0,
    icon: '🍄',
    summary: 'Whimsical, ever-shifting Yordle spirit metropolis beyond hidden woodland gates.',
    description: 'Giant glowing mushrooms, floating tea gardens, clockwork observatories, and vibrant Bandle markets appear only when the spirit-moon aligns.',
    population: 'Countless Yordles & Fae',
    rulerOrFaction: 'Bandle Scouts & Yordle Elders',
    tradeGoods: ['Bandle Fizz', 'Puffcap Herbs', 'Whimsical Gadgets', 'Portal Keys'],
    dangerLevel: 'Safe',
    crimeRate: 'Prank-Level Mischief Only',
    atmosphere: 'Sparkling fireflies, warm pie aroma, and impossible colorful architecture.'
  }
];

export const WORLD_LAWS: TerritoryLaw[] = [
  { id: 1, title: 'Accord of the Sun Gates', category: 'Trade & Commerce', description: 'Gold Gears, Silver Serpents, and Noxian Marks are exchanged freely at regulated Piltover maritime banks.', penalty: 'Trade embargo.' },
  { id: 2, title: 'World Rune Prohibition', category: 'Arcane & Magic', description: 'Every sane scholar and sovereign forbids unsealing or weaponizing the primordial World Runes.', penalty: 'Intervention by Ryze and continental alliances.' },
  { id: 3, title: 'Harrowing Safe-Harbor Pact', category: 'Major Decree', description: 'During a Black Mist Harrowing, rival ships at sea declare immediate truce to shelter survivors.', penalty: 'Eternal maritime pariah status.' },
  { id: 4, title: 'Sentinel of Light Charter', category: 'Arcane & Magic', description: 'Bearers of Relic Stone weapons are granted safe passage across ports when hunting Shadow Isles horrors.', penalty: 'Varies by port lord.' },
  { id: 5, title: 'Bounty Guild Honor Code', category: 'Civil Order', description: 'Posted monster bounties for Elemental Drakes, Voidborn, or Baron threats pay full reward upon verified trophy delivery.', penalty: 'Blacklisting across guildhalls.' }
];
