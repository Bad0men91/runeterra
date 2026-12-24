import { StatScores } from '../types';

export interface WizardRegion {
  id: string;
  name: string;
  subtitle: string;
  locationId: string;
  lore: string;
  synergyName: string;
  synergyBonus: string;
  statBonuses: Partial<StatScores>;
  accent: string;
}

export interface WizardAncestry {
  id: string;
  name: string;
  tagline: string;
  size: 'Small' | 'Medium' | 'Large';
  speed: string;
  statBonuses: Partial<StatScores>;
  traits: string[];
  lore: string;
}

export interface WizardStarterWeapon {
  name: string;
  damageDice: string;
  damageType: string;
  keyAbility: 'str' | 'dex' | 'int' | 'wis' | 'cha';
  properties: string;
  note: string;
}

export interface WizardStarterArmor {
  name: string;
  acBonus: number;
  mrBonus: number;
  category: 'Light' | 'Medium' | 'Heavy' | 'Arcane';
  note: string;
}

export interface WizardClassRole {
  id: string;
  roleLabel: string;
  className: string;
  difficulty: 'Beginner' | 'Moderate' | 'Advanced';
  playstyle: string;
  hitDie: number;
  baseHp: number;
  baseMana: number;
  baseMr: number;
  primaryStats: [keyof StatScores, keyof StatScores];
  recommendedBaseStats: StatScores;
  recommendedKeystone: string;
  starterWeapons: WizardStarterWeapon[];
  starterArmors: WizardStarterArmor[];
  starterSpells: string[];
  starterItems: string[];
}

export interface WizardRuneKeystone {
  id: string;
  path: 'Precision' | 'Domination' | 'Sorcery' | 'Resolve' | 'Inspiration';
  name: string;
  summary: string;
  perk: string;
  bonusHp?: number;
  bonusAc?: number;
  bonusMr?: number;
  bonusMana?: number;
  bonusInit?: number;
  bonusGold?: number;
  color: string;
}

export const WIZARD_REGIONS: WizardRegion[] = [
  {
    id: 'piltover',
    name: 'Piltover',
    subtitle: 'City of Progress',
    locationId: 'piltover',
    lore: 'Gleaming ivory spires, clockwork sky-bridges, and Hextech academies where inventors and merchant clans shape the future of Valoran.',
    synergyName: 'Hextech Ingenuity',
    synergyBonus: '+1 INT, +1 CHA · Advantage on Hextech & Arcana tool checks',
    statBonuses: { int: 1, cha: 1 },
    accent: 'text-[#0ac8b9]',
  },
  {
    id: 'zaun',
    name: 'Zaun',
    subtitle: 'The Undercity',
    locationId: 'zaun',
    lore: 'A vibrant, dangerous labyrinth beneath Piltover lit by green chem-lamps, where scrappy innovators and street crews survive on grit.',
    synergyName: 'Sump Survivor',
    synergyBonus: '+1 CON, +1 DEX · Resistance to poison gas & street ambushes',
    statBonuses: { con: 1, dex: 1 },
    accent: 'text-emerald-400',
  },
  {
    id: 'demacia',
    name: 'Demacia',
    subtitle: 'Kingdom of Petricite',
    locationId: 'demacia',
    lore: 'A proud martial realm built from magic-absorbing petricite stone, bound by oaths of justice, valor, and steadfast defense of the realm.',
    synergyName: 'Petricite Ward',
    synergyBonus: '+1 STR, +1 CON · +2 Magic Resist against hostile spells',
    statBonuses: { str: 1, con: 1 },
    accent: 'text-[#c89b3c]',
  },
  {
    id: 'noxus',
    name: 'Noxus',
    subtitle: 'The Trifarian Empire',
    locationId: 'noxus',
    lore: 'An expansionist empire ruled by Vision, Might, and Guile, where anyone—regardless of birth—can rise through sheer strength and ambition.',
    synergyName: 'Trifarian Might',
    synergyBonus: '+1 STR, +1 CHA · +1 melee damage on critical threats',
    statBonuses: { str: 1, cha: 1 },
    accent: 'text-red-400',
  },
  {
    id: 'ionia',
    name: 'Ionia',
    subtitle: 'The First Lands',
    locationId: 'ionia',
    lore: 'An archipelago of ancient spirit groves, monastic orders, and floating shrines where mortals strive for harmony with raw magic.',
    synergyName: 'Spirit Harmony',
    synergyBonus: '+1 WIS, +1 DEX · +1 Initiative & keen spirit awareness',
    statBonuses: { wis: 1, dex: 1 },
    accent: 'text-pink-300',
  },
  {
    id: 'freljord',
    name: 'The Freljord',
    subtitle: 'Land of True Ice',
    locationId: 'freljord',
    lore: 'A merciless glacial tundra of warring tribes, ancient Hearth-Gods, and warriors hardened by perpetual winter and True Ice.',
    synergyName: 'Frostborn Grit',
    synergyBonus: '+1 CON, +1 STR · Unfazed by freezing weather & blizzards',
    statBonuses: { con: 1, str: 1 },
    accent: 'text-sky-300',
  },
  {
    id: 'bilgewater',
    name: 'Bilgewater',
    subtitle: 'Port of the Serpent Isles',
    locationId: 'bilgewater',
    lore: 'A lawless pirate haven built over sea-monster slaughter docks, where fortune favors bold captains, bounty hunters, and silver tongues.',
    synergyName: "Serpent's Luck",
    synergyBonus: '+1 DEX, +1 CHA · +20 extra starting Gold Gears',
    statBonuses: { dex: 1, cha: 1 },
    accent: 'text-amber-400',
  },
  {
    id: 'shurima',
    name: 'Shurima',
    subtitle: 'Empire of the Sun Disc',
    locationId: 'shurima',
    lore: 'Vast golden deserts dotted with sunken tombs, oasis trade hubs, and the resurrected Sun Disc echoing with Ascended majesty.',
    synergyName: 'Sun-Touched Endurance',
    synergyBonus: '+1 WIS, +1 CON · Thrives in scorching desert climates',
    statBonuses: { wis: 1, con: 1 },
    accent: 'text-yellow-300',
  },
  {
    id: 'targon',
    name: 'Mount Targon',
    subtitle: 'The Celestial Peak',
    locationId: 'targon',
    lore: 'The mightiest mountain in Runeterra, home to the Solari, Lunari, and pilgrims who climb toward the stars to meet the Aspects.',
    synergyName: 'Starlight Resolve',
    synergyBonus: '+1 WIS, +1 CHA · +2 Magic Resist & inspiring presence',
    statBonuses: { wis: 1, cha: 1 },
    accent: 'text-indigo-300',
  },
  {
    id: 'shadow_isles',
    name: 'The Shadow Isles',
    subtitle: 'Ruins of the Black Mist',
    locationId: 'shadow_isles',
    lore: 'Once the Blessed Isles, now shrouded in the Harrowing Mist—a cursed land of spectral relics, lost lore, and grim sentinel hunts.',
    synergyName: 'Mist-Hardened Soul',
    synergyBonus: '+1 INT, +1 CON · Advantage on saves against Fear',
    statBonuses: { int: 1, con: 1 },
    accent: 'text-teal-300',
  },
  {
    id: 'ixtal',
    name: 'Ixtal',
    subtitle: 'The Elemental Arcologies',
    locationId: 'ixtal',
    lore: 'Secluded jungle cities hidden behind primordial magic, where master elementalists shape stone, flame, water, and wind with precision.',
    synergyName: 'Axiomata Attunement',
    synergyBonus: '+1 INT, +1 WIS · +2 Max Mana for elemental spellcraft',
    statBonuses: { int: 1, wis: 1 },
    accent: 'text-lime-300',
  },
  {
    id: 'bandle_city',
    name: 'Bandle City',
    subtitle: 'Spirit Realm of Yordles',
    locationId: 'bandle_city',
    lore: 'A whimsical, ever-shifting sanctuary woven into the Spirit Realm, connected to mortal Runeterra by secret Bandlewood portals.',
    synergyName: 'Bandle Glamour',
    synergyBonus: '+1 DEX, +1 INT · +1 Stealth & portal navigation instinct',
    statBonuses: { dex: 1, int: 1 },
    accent: 'text-fuchsia-300',
  },
];

export const WIZARD_ANCESTRIES: WizardAncestry[] = [
  {
    id: 'human',
    name: 'Human',
    tagline: 'Ambitious, adaptable pioneers found across every corner of Runeterra.',
    size: 'Medium',
    speed: '30 ft',
    statBonuses: { str: 1, cha: 1 },
    traits: ['Versatile Training (+1 bonus skill proficiency)', 'Determined Spirit (reroll one failed save per long rest)'],
    lore: 'From Piltover inventors to Demacian knights and Noxian legionaries, humanity thrives on ingenuity and willpower.',
  },
  {
    id: 'yordle',
    name: 'Yordle',
    tagline: 'Clever, spirited fae-like beings native to Bandle City.',
    size: 'Small',
    speed: '25 ft',
    statBonuses: { dex: 2, cha: 1 },
    traits: ['Glamour Veil (blend effortlessly among mortals)', 'Nimble Escape (disengage cleanly in tight spaces)'],
    lore: 'Curious, inventive, and surprisingly fearless, Yordles bring spirit-realm flair and unpredictable brilliance to any squad.',
  },
  {
    id: 'vastaya',
    name: 'Vastaya',
    tagline: 'Chimeric spiritual kin carrying the magic of the ancient Vastayashai’rei.',
    size: 'Medium',
    speed: '35 ft',
    statBonuses: { wis: 2, dex: 1 },
    traits: ['Spirit Sight (sense magical auras within 30 ft)', 'Graceful Stride (35 ft base movement speed)'],
    lore: 'Fox-tailed, feathered, or scaled, Vastaya bridge the mortal and spirit worlds with fierce grace and heightened senses.',
  },
  {
    id: 'iceborn',
    name: 'Iceborn',
    tagline: 'Rare Freljordians capable of wielding lethal True Ice.',
    size: 'Medium',
    speed: '30 ft',
    statBonuses: { con: 2, str: 1 },
    traits: ['True Ice Affinity (immune to mundane frostbite, Cold Resistance)', 'Glacial Heart (+2 bonus Max HP)'],
    lore: 'Marked by ancient cold magic, Iceborn endure blizzards that slay ordinary mortals and command weapons forged of eternal frost.',
  },
  {
    id: 'chem_augmented',
    name: 'Chem-Augmented',
    tagline: 'Zaunites enhanced with custom chemtech implants and hex-valves.',
    size: 'Medium',
    speed: '30 ft',
    statBonuses: { con: 2, int: 1 },
    traits: ['Chem-Core Surge (gain temporary +2 AC or speed once per rest)', 'Filter Lungs (resistant to poison and sump fumes)'],
    lore: 'Forged in Zaun’s workshops, Chem-Augmented champions trade fragile flesh for mechanical resilience and pressurized power.',
  },
  {
    id: 'ascended_touched',
    name: 'Ascended-Touched',
    tagline: 'Shuriman bloodlines echoing the Sun Disc’s celestial transformation.',
    size: 'Medium',
    speed: '30 ft',
    statBonuses: { str: 2, wis: 1 },
    traits: ['Solar Flare (shed bright sunlight and deal +1d4 radiant damage once/rest)', 'Desert Sovereign (half water upkeep)'],
    lore: 'Whether distant kin of the God-Warriors or blessed by Baccai relics, sunlight burns faintly beneath their skin.',
  },
  {
    id: 'minotaur',
    name: 'Minotaur',
    tagline: 'Towering warriors of mountain clans and Noxian reckoning arenas.',
    size: 'Medium',
    speed: '30 ft',
    statBonuses: { str: 2, con: 1 },
    traits: ['Pulverize Charge (bonus shove/knockback after moving 15 ft)', 'Iron Hide (+1 natural Armor Class)'],
    lore: 'Renowned for immense physical power and fierce loyalty to their herd, Minotaurs anchor any frontline.',
  },
  {
    id: 'troll',
    name: 'Troll',
    tagline: 'Hardy frost-clan brutes of the Freljordian wastes.',
    size: 'Large',
    speed: '30 ft',
    statBonuses: { con: 2, str: 1 },
    traits: ['Frozen Regeneration (recover 1d6 HP on a short rest)', 'Heavy Frame (advantage on checks to resist knockback)'],
    lore: 'Cunning tribal survivors with frost-hardened hides and massive clubs, Trolls laugh off blows that fell lesser foes.',
  },
  {
    id: 'shadow_touched',
    name: 'Shadow-Touched',
    tagline: 'Souls marked by the Black Mist who refused to surrender their will.',
    size: 'Medium',
    speed: '30 ft',
    statBonuses: { int: 2, con: 1 },
    traits: ['Spectral Vision (see clearly in darkness and fog up to 60 ft)', 'Deathless Resolve (advantage on death saving throws)'],
    lore: 'Bound between life and the Shadow Isles, these grim wanderers wield eerie focus without succumbing to the Ruination.',
  },
];

export const WIZARD_CLASSES: WizardClassRole[] = [
  {
    id: 'tank_vanguard',
    roleLabel: 'Tank / Vanguard',
    className: 'Demacian Vanguard',
    difficulty: 'Beginner',
    playstyle: 'Frontline protector with high HP, heavy armor, and crowd-control shields that keep teammates alive.',
    hitDie: 12,
    baseHp: 14,
    baseMana: 6,
    baseMr: 12,
    primaryStats: ['con', 'str'],
    recommendedBaseStats: { str: 14, dex: 10, con: 15, int: 8, wis: 13, cha: 12 },
    recommendedKeystone: 'resolve',
    starterWeapons: [
      {
        name: "Doran's Shield & Sunblade",
        damageDice: '1d8',
        damageType: 'Slashing',
        keyAbility: 'str',
        properties: 'Versatile, Defensive (+1 AC)',
        note: 'Classic League frontline starter — steady protection and reliable strikes.',
      },
      {
        name: 'Petricite Warhammer',
        damageDice: '1d10',
        damageType: 'Bludgeoning',
        keyAbility: 'str',
        properties: 'Anti-Magic, Two-Handed',
        note: 'Absorbs stray arcane bolts while crushing armored foes.',
      },
    ],
    starterArmors: [
      { name: 'Demacian Steel Plate', acBonus: 5, mrBonus: 2, category: 'Heavy', note: 'Solid frontline plate forged with petricite trim.' },
      { name: 'Bami’s Cinder Mail', acBonus: 4, mrBonus: 1, category: 'Medium', note: 'Radiates subtle warmth and intimidates nearby enemies.' },
    ],
    starterSpells: ['Aegis of Petricite', 'Bulwark Taunt'],
    starterItems: ["Doran's Shield", 'Refillable Health Potion', 'Control Ward', 'Rations (5 days)'],
  },
  {
    id: 'fighter_bruiser',
    roleLabel: 'Fighter / Bruiser',
    className: 'Noxian Warmason',
    difficulty: 'Beginner',
    playstyle: 'Balanced melee powerhouse combining heavy weapon damage with high durability in sustained skirmishes.',
    hitDie: 10,
    baseHp: 12,
    baseMana: 6,
    baseMr: 10,
    primaryStats: ['str', 'con'],
    recommendedBaseStats: { str: 15, dex: 12, con: 14, int: 8, wis: 10, cha: 13 },
    recommendedKeystone: 'precision',
    starterWeapons: [
      {
        name: "Doran's Blade",
        damageDice: '1d8',
        damageType: 'Slashing',
        keyAbility: 'str',
        properties: 'Balanced, Lifesteal (+1 HP on crit)',
        note: 'Iconic all-purpose bruiser blade built for early skirmishes.',
      },
      {
        name: 'Noxian Executioner Greataxe',
        damageDice: '1d12',
        damageType: 'Slashing',
        keyAbility: 'str',
        properties: 'Heavy, Cleave',
        note: 'Massive black-iron axe built to shatter enemy formations.',
      },
    ],
    starterArmors: [
      { name: 'Trifarian Brigandine', acBonus: 4, mrBonus: 1, category: 'Medium', note: 'Flexible Noxian war-mail built for aggressive dashes.' },
      { name: 'Ironclad Scale Vest', acBonus: 3, mrBonus: 2, category: 'Medium', note: 'Reinforced scales for balanced mobility and toughness.' },
    ],
    starterSpells: ['Decimate Sweep', 'Second Wind Rally'],
    starterItems: ["Doran's Blade", 'Health Potion x2', 'Whetstone', 'Camp Roll'],
  },
  {
    id: 'assassin',
    roleLabel: 'Assassin',
    className: 'Shadow Assassin',
    difficulty: 'Moderate',
    playstyle: 'High-mobility flanker who slips past defenses to burst down priority targets with lethal precision.',
    hitDie: 8,
    baseHp: 10,
    baseMana: 8,
    baseMr: 10,
    primaryStats: ['dex', 'cha'],
    recommendedBaseStats: { str: 10, dex: 15, con: 12, int: 13, wis: 8, cha: 14 },
    recommendedKeystone: 'domination',
    starterWeapons: [
      {
        name: 'Serrated Shadow Dirk',
        damageDice: '1d8',
        damageType: 'Piercing',
        keyAbility: 'dex',
        properties: 'Finesse, Lethality (+2 vs flat-footed)',
        note: 'Razor-edged Ionian dirk that slices cleanly through armor gaps.',
      },
      {
        name: 'Twin Kinkou Wristblades',
        damageDice: '2d4',
        damageType: 'Slashing',
        keyAbility: 'dex',
        properties: 'Light, Finesse, Dual-Strike',
        note: 'Rapid paired blades ideal for shadow-stepping duelists.',
      },
    ],
    starterArmors: [
      { name: 'Shadowsilk Cloak & Leathers', acBonus: 3, mrBonus: 1, category: 'Light', note: 'Silent dark weave granting clean agility.' },
      { name: 'Nightstalker Harness', acBonus: 2, mrBonus: 2, category: 'Light', note: 'Warded stealth gear with concealed pouches.' },
    ],
    starterSpells: ['Living Shadow Dash', 'Razor Shuriken'],
    starterItems: ['Serrated Dirk', 'Smoke Bomb', 'Control Ward', 'Health Potion x2'],
  },
  {
    id: 'mage',
    roleLabel: 'Mage',
    className: 'Arcane Mage',
    difficulty: 'Moderate',
    playstyle: 'Ranged spellcaster wielding devastating runic bursts, elemental zones, and battlefield control.',
    hitDie: 6,
    baseHp: 8,
    baseMana: 16,
    baseMr: 13,
    primaryStats: ['int', 'wis'],
    recommendedBaseStats: { str: 8, dex: 12, con: 13, int: 15, wis: 14, cha: 10 },
    recommendedKeystone: 'sorcery',
    starterWeapons: [
      {
        name: "Doran's Ring & Runic Staff",
        damageDice: '1d8',
        damageType: 'Arcane',
        keyAbility: 'int',
        properties: 'Spell Focus, +2 Max Mana',
        note: 'Focuses Runeterran ley-energy into crisp arcane projectiles.',
      },
      {
        name: 'Amplifying Tome & Hex-Wand',
        damageDice: '1d6',
        damageType: 'Force',
        keyAbility: 'int',
        properties: 'Light, Spell Focus (+1 Spell Attack)',
        note: 'Compact grimoire favored by Piltover and Ixtali scholars.',
      },
    ],
    starterArmors: [
      { name: 'Archmage Woven Robes', acBonus: 2, mrBonus: 3, category: 'Arcane', note: 'Runic silk threaded to disperse hostile spellfire.' },
      { name: 'Seeker’s Armguard Mantle', acBonus: 3, mrBonus: 2, category: 'Light', note: 'Reinforced crystalline bracers for close encounters.' },
    ],
    starterSpells: ['Arcane Bolt', 'Rune Prison', 'Hextech Flash'],
    starterItems: ["Doran's Ring", 'Mana Tonic x2', 'Spellbook Journal', 'Control Ward'],
  },
  {
    id: 'marksman',
    roleLabel: 'Marksman',
    className: 'Piltover Warden',
    difficulty: 'Beginner',
    playstyle: 'Consistent ranged damage dealer using precision rifles, hex-crossbows, traps, and sharp positioning.',
    hitDie: 8,
    baseHp: 10,
    baseMana: 8,
    baseMr: 10,
    primaryStats: ['dex', 'int'],
    recommendedBaseStats: { str: 8, dex: 15, con: 13, int: 14, wis: 12, cha: 10 },
    recommendedKeystone: 'precision',
    starterWeapons: [
      {
        name: 'Piltover Hextech Carbine',
        damageDice: '1d10',
        damageType: 'Piercing',
        keyAbility: 'dex',
        properties: 'Ranged (80/240 ft), Precision',
        note: 'Long-barrel Hextech rifle engineered for pinpoint headshots.',
      },
      {
        name: 'Bilgewater Twin Flintlocks',
        damageDice: '1d8',
        damageType: 'Piercing',
        keyAbility: 'dex',
        properties: 'Ranged (40/120 ft), Quick-Draw',
        note: 'Fast-firing sea-steel pistols for agile skirmishing.',
      },
    ],
    starterArmors: [
      { name: 'Warden Trenchcoat & Leather', acBonus: 3, mrBonus: 1, category: 'Light', note: 'Tailored Piltover patrol coat with brass fittings.' },
      { name: 'Scout’s Reinforced Jerkin', acBonus: 2, mrBonus: 2, category: 'Light', note: 'Lightweight armor built for constant kiting.' },
    ],
    starterSpells: ['Yordle Snap Trap', '90-Caliber Net'],
    starterItems: ["Doran's Blade", 'Hex-Ammo Case (20)', 'Health Potion x2', 'Spyglass'],
  },
  {
    id: 'enchanter_support',
    roleLabel: 'Enchanter Support',
    className: 'Enchanter Support',
    difficulty: 'Beginner',
    playstyle: 'Team-enabling guardian who heals wounds, grants protective shields, and turns tight fights with utility.',
    hitDie: 8,
    baseHp: 10,
    baseMana: 15,
    baseMr: 14,
    primaryStats: ['wis', 'cha'],
    recommendedBaseStats: { str: 8, dex: 12, con: 13, int: 10, wis: 15, cha: 14 },
    recommendedKeystone: 'sorcery',
    starterWeapons: [
      {
        name: 'Celestial Starlight Staff',
        damageDice: '1d6',
        damageType: 'Radiant',
        keyAbility: 'wis',
        properties: 'Spell Focus, Healing Conduit',
        note: 'Channels Targonian starlight to mend allies and banish shadows.',
      },
      {
        name: 'Spirit Blossom Chime',
        damageDice: '1d6',
        damageType: 'Psychic',
        keyAbility: 'cha',
        properties: 'Finesse, Resonant Aura',
        note: 'Ionian spirit bells that soothe allies and disrupt hostile focus.',
      },
    ],
    starterArmors: [
      { name: 'Censer-Woven Vestments', acBonus: 2, mrBonus: 4, category: 'Arcane', note: 'Blessed silk infused with protective spirit wards.' },
      { name: 'Locket-Crested Mantle', acBonus: 3, mrBonus: 3, category: 'Light', note: 'Solari-inspired cloak offering strong magical defense.' },
    ],
    starterSpells: ['Astral Blessing', 'Eye of the Storm Shield', 'Starcall'],
    starterItems: ['Control Ward x2', 'Refillable Health Potion', 'Healer’s Satchel', 'Rations'],
  },
  {
    id: 'hextech_artificer',
    roleLabel: 'Hextech Artificer',
    className: 'Hextech Artificer',
    difficulty: 'Advanced',
    playstyle: 'Tactical inventor combining Hextech gadgets, turrets, shields, and adaptable arcane engineering.',
    hitDie: 8,
    baseHp: 11,
    baseMana: 13,
    baseMr: 12,
    primaryStats: ['int', 'con'],
    recommendedBaseStats: { str: 10, dex: 13, con: 14, int: 15, wis: 12, cha: 8 },
    recommendedKeystone: 'inspiration',
    starterWeapons: [
      {
        name: 'Hextech Mercury Hammer',
        damageDice: '1d8',
        damageType: 'Force',
        keyAbility: 'int',
        properties: 'Transforming (Melee / 40ft Cannon)',
        note: 'Signature Piltover invention switching between hammer and shock cannon.',
      },
      {
        name: 'Chem-Spark Gauntlet',
        damageDice: '1d8',
        damageType: 'Lightning',
        keyAbility: 'int',
        properties: 'Hextech Core, Shield Pulse',
        note: 'Pressurized gauntlets discharging controlled arcane arcs.',
      },
    ],
    starterArmors: [
      { name: 'Artificer Brass-Weave Coat', acBonus: 3, mrBonus: 2, category: 'Medium', note: 'Insulated workshop coat lined with micro-hex capacitors.' },
      { name: 'Clockwork Guard Plate', acBonus: 4, mrBonus: 1, category: 'Medium', note: 'Articulated brass-and-steel plating built for field testing.' },
    ],
    starterSpells: ['Hextech Micro-Rockets', 'Apex Turret', 'Chronobreak Pulse'],
    starterItems: ['Hextech Tinker Kit', 'Refined Hex-Crystal', 'Refillable Health Potion', 'Control Ward'],
  },
];

export const WIZARD_KEYSTONES: WizardRuneKeystone[] = [
  {
    id: 'precision',
    path: 'Precision',
    name: 'Conqueror',
    summary: 'Sustained combat mastery and sharper weapon strikes.',
    perk: '+1 Weapon Attack & +2 bonus damage after consecutive hits',
    bonusHp: 1,
    color: 'text-[#c89b3c]',
  },
  {
    id: 'domination',
    path: 'Domination',
    name: 'Electrocute',
    summary: 'Explosive burst damage against isolated targets.',
    perk: '+1d6 bonus burst damage once per encounter on opening combo',
    bonusInit: 1,
    color: 'text-red-400',
  },
  {
    id: 'sorcery',
    path: 'Sorcery',
    name: 'Arcane Comet',
    summary: 'Empowered spellcraft and deeper arcane reserves.',
    perk: '+4 Max Mana & +1 Spell Save DC',
    bonusMana: 4,
    bonusMr: 1,
    color: 'text-[#0ac8b9]',
  },
  {
    id: 'resolve',
    path: 'Resolve',
    name: 'Grasp of the Undying',
    summary: 'Unbreakable durability and frontline staying power.',
    perk: '+4 Max HP & +1 Armor Class',
    bonusHp: 4,
    bonusAc: 1,
    color: 'text-emerald-400',
  },
  {
    id: 'inspiration',
    path: 'Inspiration',
    name: 'First Strike',
    summary: 'Clever tempo, faster reflexes, and extra coin.',
    perk: '+2 Initiative & +25 bonus starting Gold Gears',
    bonusInit: 2,
    bonusGold: 25,
    color: 'text-sky-300',
  },
];

export const POINT_BUY_BUDGET = 27;

export function getPointBuyCost(score: number): number {
  if (score <= 8) return 0;
  if (score === 9) return 1;
  if (score === 10) return 2;
  if (score === 11) return 3;
  if (score === 12) return 4;
  if (score === 13) return 5;
  if (score === 14) return 7;
  return 9; // 15
}

export function formatAbilityMod(score: number): string {
  const m = Math.floor((score - 10) / 2);
  return m >= 0 ? `+${m}` : `${m}`;
}
