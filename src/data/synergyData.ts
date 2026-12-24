import { Character } from '../types';

export type RuneterraRegion =
  | 'Piltover'
  | 'Zaun'
  | 'Demacia'
  | 'Noxus'
  | 'Ionia'
  | 'Freljord'
  | 'Bilgewater'
  | 'Shurima'
  | 'Targon'
  | 'Shadow Isles'
  | 'Bandle City'
  | 'Ixtal'
  | 'The Void';

export type ChampionArchetype =
  | 'Vanguard'
  | 'Bruiser'
  | 'Assassin'
  | 'Marksman'
  | 'Arcane Mage'
  | 'Artificer'
  | 'Enchanter';

export const ALL_RUNETERRA_REGIONS: RuneterraRegion[] = [
  'Piltover',
  'Zaun',
  'Demacia',
  'Noxus',
  'Ionia',
  'Freljord',
  'Bilgewater',
  'Shurima',
  'Targon',
  'Shadow Isles',
  'Bandle City',
  'Ixtal',
  'The Void',
];

export const ALL_ARCHETYPES: ChampionArchetype[] = [
  'Vanguard',
  'Bruiser',
  'Assassin',
  'Marksman',
  'Arcane Mage',
  'Artificer',
  'Enchanter',
];

export interface RegionalTier {
  threshold: number;
  title: string;
  effect: string;
}

export interface RegionalSynergyDef {
  region: RuneterraRegion;
  traitName: string;
  accentText: string;
  summary: string;
  tiers: RegionalTier[];
}

export interface ArchetypeSynergyDef {
  id: string;
  name: string;
  subtitle: string;
  requiredArchetypes: Partial<Record<ChampionArchetype, number>>;
  minDistinctArchetypes?: number;
  effect: string;
  tacticalTip: string;
}

export interface LoreDuoDef {
  id: string;
  name: string;
  pairLabel: string;
  match: (regions: Set<RuneterraRegion>, classes: string[]) => boolean;
  effect: string;
  flavor: string;
}

export const REGIONAL_SYNERGIES: Record<RuneterraRegion, RegionalSynergyDef> = {
  Piltover: {
    region: 'Piltover',
    traitName: 'Progress & Precision',
    accentText: 'text-sky-300',
    summary: 'Hextech calibration, arcane capacitor charges, and tactical investigation.',
    tiers: [
      { threshold: 2, title: 'Hex-Calibrated', effect: 'Squad gains +1 to Investigation and Arcana checks, plus 1 shared Hextech Reroll per Short Rest.' },
      { threshold: 3, title: 'Overclocked Volley', effect: 'Each member’s first attack or spell in combat deals +1d6 bonus lightning damage.' },
      { threshold: 4, title: 'Academy Capacitor', effect: 'At the start of combat, all squad members restore 5 Mana (or gain 5 Temp HP if martial).' },
    ],
  },
  Zaun: {
    region: 'Zaun',
    traitName: 'Chemtech Overdrive',
    accentText: 'text-emerald-400',
    summary: 'Toxic resilience, volatile Shimmer surges, and relentless grit under pressure.',
    tiers: [
      { threshold: 2, title: 'Sump-Hardened', effect: 'Resistance to poison and smog; gain +5 ft movement speed while below 50% HP.' },
      { threshold: 3, title: 'Shimmer Surge', effect: 'Once per combat, each ally can trigger a free Dash or Disengage as a Bonus Action.' },
      { threshold: 4, title: 'Glorious Defiance', effect: 'Once per Long Rest, an ally reduced to 0 HP drops to 1 HP instead and gains +1d6 poison damage on their next hit.' },
    ],
  },
  Demacia: {
    region: 'Demacia',
    traitName: 'Dauntless Petricite Wall',
    accentText: 'text-amber-300',
    summary: 'Disciplined shieldwalls, anti-magic resilience, and unyielding battlefield morale.',
    tiers: [
      { threshold: 2, title: 'Shield of Valoran', effect: 'Allies within 10 ft of another squad member gain +1 AC and Advantage on saves against Fear.' },
      { threshold: 3, title: 'Petricite Ward', effect: 'Once per encounter per hero, reduce incoming spell damage by 1d8 + Proficiency Bonus.' },
      { threshold: 4, title: 'For Demacia!', effect: 'Once per combat, rally the entire squad for 10 Temp HP and +2 to attack rolls until the end of the round.' },
    ],
  },
  Noxus: {
    region: 'Noxus',
    traitName: 'Trifarian Might',
    accentText: 'text-red-400',
    summary: 'Relentless aggression, momentum on takedowns, and ruthless execution.',
    tiers: [
      { threshold: 2, title: 'Blood & Iron', effect: 'Squad deals +2 bonus damage against enemies below 50% HP.' },
      { threshold: 3, title: 'Takedown Momentum', effect: 'Dropping a foe grants +10 ft movement and +1d6 damage on the hero’s next strike.' },
      { threshold: 4, title: 'Vision of Empire', effect: 'Squad scores critical hits on rolls of 19–20 during the first 2 rounds of combat.' },
    ],
  },
  Ionia: {
    region: 'Ionia',
    traitName: 'First Lands Harmony',
    accentText: 'text-pink-300',
    summary: 'Fluid initiative, spirit redirection, and calm equilibrium in chaos.',
    tiers: [
      { threshold: 2, title: 'Spirit Flow', effect: 'Squad gains +2 to Initiative rolls and +1 to Wisdom saving throws.' },
      { threshold: 3, title: 'Willow Deflection', effect: 'Once per Short Rest, each hero can use a Reaction to halve damage from a ranged attack or spell.' },
      { threshold: 4, title: 'Transcendent Balance', effect: 'Whenever any squad member lands a critical hit, all allies recover 1d6 HP and 4 Mana.' },
    ],
  },
  Freljord: {
    region: 'Freljord',
    traitName: 'True Ice Endurance',
    accentText: 'text-cyan-300',
    summary: 'Arctic survival, chilling battlefield control, and hearth-forged vitality.',
    tiers: [
      { threshold: 2, title: 'Winterborn', effect: 'Immunity to non-magical extreme cold; start each day with +6 Temp HP.' },
      { threshold: 3, title: 'True Ice Chill', effect: 'Once per turn, hitting a target reduces its movement speed by 10 ft until its next turn.' },
      { threshold: 4, title: 'Hearth & Avalanche', effect: 'Once per combat, unleash a 20 ft frost pulse dealing 2d8 cold damage and creating icy difficult terrain.' },
    ],
  },
  Bilgewater: {
    region: 'Bilgewater',
    traitName: 'Serpent Isles Fortune',
    accentText: 'text-orange-300',
    summary: 'Plundered coin, explosive black-powder strikes, and daredevil luck.',
    tiers: [
      { threshold: 2, title: 'Silver Serpent Cut', effect: '+15% Gold Gears from loot/bounties and Advantage on maritime and Sleight of Hand checks.' },
      { threshold: 3, title: 'Broadside Signal', effect: 'Once per encounter, call a phantom cannon barrage dealing 2d6 fire damage in a 10 ft radius.' },
      { threshold: 4, title: 'Loaded Dice', effect: 'Squad shares a pool of 2 Lucky Rerolls per Long Rest usable on any d20 roll.' },
    ],
  },
  Shurima: {
    region: 'Shurima',
    traitName: 'Ascended Sun Disc',
    accentText: 'text-yellow-300',
    summary: 'Desert endurance and escalating celestial power as battles unfold.',
    tiers: [
      { threshold: 2, title: 'Sands of Time', effect: 'Ignore desert heat exhaustion; deal +1d4 radiant damage on opening-round attacks.' },
      { threshold: 3, title: 'Solar Revival', effect: 'At the start of Combat Round 3, all squad members regain 1d8 + 2 HP.' },
      { threshold: 4, title: 'Golden Ascension', effect: 'From Round 3 onward, all allies gain +1 AC and +1d6 radiant damage on weapon and spell hits.' },
    ],
  },
  Targon: {
    region: 'Targon',
    traitName: 'Celestial Aspect',
    accentText: 'text-violet-300',
    summary: 'Starforged shielding, amplified restoration, and cosmic alignment.',
    tiers: [
      { threshold: 2, title: 'Starlight Blessing', effect: 'All healing and temporary HP shields granted within the squad are increased by +2.' },
      { threshold: 3, title: 'Aspect’s Shield', effect: 'Every squad member begins combat wrapped in a lunar-solar barrier worth 1d6 + 2 Temp HP.' },
      { threshold: 4, title: 'Peak Convergence', effect: 'Once per Long Rest, call down a 15 ft celestial beam dealing 4d8 radiant damage and restoring 2d8 HP to allies inside.' },
    ],
  },
  'Shadow Isles': {
    region: 'Shadow Isles',
    traitName: 'Harrowing Pact',
    accentText: 'text-teal-300',
    summary: 'Soul siphoning, spectral phasing, and fearless navigation through darkness.',
    tiers: [
      { threshold: 2, title: 'Mist-Touched', effect: 'Resistance to necrotic damage and +30 ft darkvision across the squad.' },
      { threshold: 3, title: 'Soul Harvest', effect: 'When an enemy falls within 30 ft, the closest squad member recovers 1d6 HP or 3 Mana.' },
      { threshold: 4, title: 'Spectral Passage', effect: 'Once per combat, each ally can phase through creatures and ignore opportunity attacks for 1 turn.' },
    ],
  },
  'Bandle City': {
    region: 'Bandle City',
    traitName: 'Yordle Portal Whimsy',
    accentText: 'text-fuchsia-300',
    summary: 'Trickster mobility, spirit-realm swaps, and uncanny charmed luck.',
    tiers: [
      { threshold: 2, title: 'Bandle Glamour', effect: 'Advantage on saves against Charm and +2 to Stealth and Deception checks.' },
      { threshold: 3, title: 'Spirit Portal Swap', effect: 'Once per Short Rest, two squad members within 30 ft can swap positions as a Bonus Action.' },
      { threshold: 4, title: 'Whimsical Chaos', effect: 'Each member may reroll one natural 1 per combat encounter.' },
    ],
  },
  Ixtal: {
    region: 'Ixtal',
    traitName: 'Axiomata Resonance',
    accentText: 'text-lime-300',
    summary: 'Terrain mastery, elemental geometry, and heightened spell precision.',
    tiers: [
      { threshold: 2, title: 'Jungle Axiom', effect: 'Ignore non-magical difficult terrain and gain +1 to elemental spell save DCs.' },
      { threshold: 3, title: 'Terrain Attunement', effect: 'Gain biome buff: River (+10 ft speed), Stone/Urban (+1 AC), Wilds/Flame (+1d4 damage).' },
      { threshold: 4, title: 'Yun Tal Supremacy', effect: 'Elemental critical hits roll one extra damage die and push targets 10 ft.' },
    ],
  },
  'The Void': {
    region: 'The Void',
    traitName: 'Rift Adaptation',
    accentText: 'text-purple-400',
    summary: 'Armor-piercing plasma, aberration tracking, and rapid evolutionary defense.',
    tiers: [
      { threshold: 2, title: 'Icathian Sense', effect: 'Detect aberrations and Voidborn within 120 ft; deal +1d4 force damage against heavy-armored foes.' },
      { threshold: 3, title: 'Adaptive Carapace', effect: 'After taking elemental or magical damage, gain resistance to that damage type until the start of your next turn.' },
      { threshold: 4, title: 'Void Rupture', effect: 'Once per combat, tear open a 15 ft rift that pulls foes 10 ft inward and deals 3d8 force damage.' },
    ],
  },
};

export const ARCHETYPE_SYNERGIES: ArchetypeSynergyDef[] = [
  {
    id: 'arch_bastion',
    name: 'Unbreakable Bastion',
    subtitle: 'Vanguard + Enchanter',
    requiredArchetypes: { Vanguard: 1, Enchanter: 1 },
    effect: 'Vanguards receive +3 bonus HP from Enchanter heals/shields and can use a Reaction to take half the damage aimed at an adjacent Enchanter.',
    tacticalTip: 'Keep your Enchanter within 10 ft behind the Vanguard during boss cleaves.',
  },
  {
    id: 'arch_protect_carry',
    name: 'Protect the Carry',
    subtitle: 'Vanguard + Marksman',
    requiredArchetypes: { Vanguard: 1, Marksman: 1 },
    effect: 'When a Vanguard engages an enemy in melee, allied Marksmen gain +1 to ranged attack rolls and ignore half cover against that target.',
    tacticalTip: 'Focus fire on the target pinned by your Vanguard to trigger reliable ranged hits.',
  },
  {
    id: 'arch_wombo_burst',
    name: 'Arcane Ambush',
    subtitle: 'Arcane Mage + Assassin',
    requiredArchetypes: { 'Arcane Mage': 1, Assassin: 1 },
    effect: 'Enemies slowed, stunned, or damaged by an Arcane Mage take +1d6 bonus precision damage from an Assassin’s next attack this round.',
    tacticalTip: 'Hold the Assassin’s strike until right after the Mage opens with crowd control.',
  },
  {
    id: 'arch_juggernaut_dive',
    name: 'Unstoppable Dive',
    subtitle: 'Bruiser + Enchanter',
    requiredArchetypes: { Bruiser: 1, Enchanter: 1 },
    effect: 'Whenever an Enchanter buffs or heals a Bruiser, the Bruiser gains +10 ft movement speed and Advantage on saves against being restrained until their next turn.',
    tacticalTip: 'Speed-boost your Bruiser straight past enemy skirmishers into the backline.',
  },
  {
    id: 'arch_hextech_arsenal',
    name: 'Overclocked Arsenal',
    subtitle: 'Artificer + Marksman',
    requiredArchetypes: { Artificer: 1, Marksman: 1 },
    effect: 'Artificers calibrate Marksman weapons during Short Rests, granting +1d4 bonus lightning or fire damage once per round.',
    tacticalTip: 'Pair Hextech gadgets and traps with long-range carbine lanes to lock down chokepoints.',
  },
  {
    id: 'arch_phalanx',
    name: 'Iron Frontline',
    subtitle: '2+ Vanguards or Bruisers',
    requiredArchetypes: {},
    effect: 'Frontliners standing within 5 ft of each other both gain +1 AC and Advantage on Strength checks against being shoved or knocked prone.',
    tacticalTip: 'Anchor narrow dungeon corridors side-by-side to deny flanking routes.',
  },
  {
    id: 'arch_conclave',
    name: 'Spellweaver Conclave',
    subtitle: '2+ Arcane Mages or Enchanters',
    requiredArchetypes: {},
    effect: 'Whenever one caster expends 6+ Mana on a spell, another caster within 30 ft siphons ambient resonance to restore 2 Mana.',
    tacticalTip: 'Alternate mid-tier spells to sustain your shared Mana economy across long fights.',
  },
  {
    id: 'arch_balanced_legends',
    name: 'Runeterran Legends',
    subtitle: '3+ Distinct Champion Archetypes',
    requiredArchetypes: {},
    minDistinctArchetypes: 3,
    effect: 'A well-balanced squad gains +1 to all Initiative rolls and 1 shared Party Inspiration Die (1d6) refreshed on every Short Rest.',
    tacticalTip: 'Cover frontline, ranged/burst damage, and support to adapt to any Runeterran encounter.',
  },
];

export const LORE_DUO_SYNERGIES: LoreDuoDef[] = [
  {
    id: 'lore_twin_cities',
    name: 'Twin Cities Accord',
    pairLabel: 'Piltover + Zaun',
    match: (regions) => regions.has('Piltover') && regions.has('Zaun'),
    effect: 'Bridge the Divide: Advantage on streetwise & persuasion in both cities; once per combat combine Hextech & Chemtech for +1d6 hybrid lightning-poison damage.',
    flavor: 'From the gilded bridges of Progress to the neon lanes of the Sump, two halves of one city fight stronger together.',
  },
  {
    id: 'lore_demacia_freljord',
    name: 'Frost-Tempered Shield',
    pairLabel: 'Demacia + Freljord',
    match: (regions) => regions.has('Demacia') && regions.has('Freljord'),
    effect: 'Northern Oath: Allies gain +1 to Constitution saving throws and +5 Temp HP whenever camping in wilderness or cold biomes.',
    flavor: 'Petricite honor meets True Ice grit—an unyielding frontier alliance.',
  },
  {
    id: 'lore_noxus_ionia',
    name: 'Steel & Spirit Rivalry',
    pairLabel: 'Noxus + Ionia',
    match: (regions) => regions.has('Noxus') && regions.has('Ionia'),
    effect: 'Reluctant Comrades: Once per encounter, when a Noxian or Ionian misses an attack, the paired ally gains Advantage on their next strike against that same foe.',
    flavor: 'Bitter history sharpens competition—neither side refuses to be outdone.',
  },
  {
    id: 'lore_harrowing_watch',
    name: 'Harrowing Watch',
    pairLabel: 'Bilgewater + Shadow Isles',
    match: (regions) => regions.has('Bilgewater') && regions.has('Shadow Isles'),
    effect: 'Mist-Breakers: Squad deals +1d8 bonus damage against Undead, Sea Monsters, and Black Mist apparitions.',
    flavor: 'Those who survive the Slaughter Docks and the Ruined Shores fear nothing that crawls from the fog.',
  },
  {
    id: 'lore_ancient_empires',
    name: 'Sun & Axiom Pact',
    pairLabel: 'Shurima + Ixtal',
    match: (regions) => regions.has('Shurima') && regions.has('Ixtal'),
    effect: 'Pre-Rune Lore: +2 to History and Arcana checks; gain +5 ft movement across desert, jungle, and ancient ruin terrain.',
    flavor: 'Two ancient civilizations united by elemental mastery and forgotten empires.',
  },
  {
    id: 'lore_celestial_dawn',
    name: 'Twin Skies of Targon',
    pairLabel: 'Targon + Shurima or Shadow Isles',
    match: (regions) => regions.has('Targon') && (regions.has('Shurima') || regions.has('Shadow Isles')),
    effect: 'Celestial Reckoning: Once per combat, mark one boss enemy—the entire squad gains +1 to hit and +1d4 radiant damage against it for 2 rounds.',
    flavor: 'The Peak of Targon casts its starlight over Ascended sands and haunted seas alike.',
  },
  {
    id: 'lore_sentinels',
    name: 'Sentinels of the Rift',
    pairLabel: 'Sentinel of Light + Void Hunter / Spirit Medium',
    match: (_regions, classes) => {
      const lower = classes.map((c) => c.toLowerCase());
      const hasSentinel = lower.some((c) => c.includes('sentinel') || c.includes('demacian') || c.includes('aspect'));
      const hasHunter = lower.some((c) => c.includes('void') || c.includes('spirit') || c.includes('wraith') || c.includes('kinkou'));
      return hasSentinel && hasHunter;
    },
    effect: 'Relic Ward: Deal +1d6 radiant damage against Voidborn, Undead, and Demons, and gain Advantage on saves against corruption.',
    flavor: 'Relic stone and rift-forged discipline stand together against world-ending threats.',
  },
];

// Class -> Primary Archetype mapping for all 31 Runeterra classes + fuzzy fallback
export function inferChampionArchetype(char: Pick<Character, 'className' | 'stats'>): ChampionArchetype {
  const cls = (char.className || '').toLowerCase();

  if (
    cls.includes('vanguard') ||
    cls.includes('warmason') ||
    cls.includes('mageseeker') ||
    cls.includes('aspect') ||
    cls.includes('tidecaller') ||
    cls.includes('paladin') ||
    cls.includes('knight') && !cls.includes('silverwing')
  ) {
    return 'Vanguard';
  }
  if (
    cls.includes('enforcer') ||
    cls.includes('reckoner') ||
    cls.includes('berserker') ||
    cls.includes('darkin') ||
    cls.includes('slayer') ||
    cls.includes('barbarian') ||
    cls.includes('juggernaut')
  ) {
    return 'Bruiser';
  }
  if (
    cls.includes('assassin') ||
    cls.includes('martial artist') ||
    cls.includes('kinkou') ||
    cls.includes('ninja') ||
    cls.includes('card-shark') ||
    cls.includes('duelist') ||
    cls.includes('rogue')
  ) {
    return 'Assassin';
  }
  if (
    cls.includes('warden') ||
    cls.includes('corsair') ||
    cls.includes('sentinel') ||
    cls.includes('void hunter') ||
    cls.includes('silverwing') ||
    cls.includes('ranger') ||
    cls.includes('marksman')
  ) {
    return 'Marksman';
  }
  if (
    cls.includes('artificer') ||
    cls.includes('demolitionist') ||
    cls.includes('alchemist') ||
    cls.includes('engineer') ||
    cls.includes('inventor')
  ) {
    return 'Artificer';
  }
  if (
    cls.includes('enchanter') ||
    cls.includes('shaman') ||
    cls.includes('medium') ||
    cls.includes('bard') ||
    cls.includes('caretaker') ||
    cls.includes('support') ||
    cls.includes('cleric')
  ) {
    return 'Enchanter';
  }
  if (
    cls.includes('mage') ||
    cls.includes('hemomancer') ||
    cls.includes('elementalist') ||
    cls.includes('sandweaver') ||
    cls.includes('chronomancer') ||
    cls.includes('wraithbinder') ||
    cls.includes('wizard') ||
    cls.includes('sorcerer')
  ) {
    return 'Arcane Mage';
  }

  // Fallback by highest stat
  const s = char.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
  if (s.int >= 14) return 'Arcane Mage';
  if (s.wis >= 14 || s.cha >= 14) return 'Enchanter';
  if (s.dex >= 14) return 'Marksman';
  if (s.con >= 14) return 'Vanguard';
  return 'Bruiser';
}

// Class + Race + Location/Lore -> Primary Runeterra Region
export function inferChampionRegion(
  char: Pick<Character, 'className' | 'race' | 'backstory' | 'notes' | 'religion' | 'currentLocationId'>
): RuneterraRegion {
  const cls = (char.className || '').toLowerCase();
  const race = (char.race || '').toLowerCase();
  const text = `${cls} ${race} ${(char.religion || '').toLowerCase()} ${(char.backstory || '').toLowerCase()}`;

  // 1. High-specificity class keywords
  if (cls.includes('piltover') || cls.includes('hextech')) return 'Piltover';
  if (cls.includes('zaun') || cls.includes('chem-')) return 'Zaun';
  if (cls.includes('demacian') || cls.includes('petricite')) return 'Demacia';
  if (cls.includes('noxian') || cls.includes('hemomancer')) return 'Noxus';
  if (cls.includes('ionian') || cls.includes('kinkou') || cls.includes('spirit blossom') || cls.includes('shadow assassin')) return 'Ionia';
  if (cls.includes('freljordian')) return 'Freljord';
  if (cls.includes('bilgewater') || cls.includes('buhru') || cls.includes('card-shark')) return 'Bilgewater';
  if (cls.includes('shuriman') || cls.includes('sandweaver') || cls.includes('darkin')) return 'Shurima';
  if (cls.includes('targonian') || cls.includes('aspect') || cls.includes('starlight')) return 'Targon';
  if (cls.includes('black mist') || cls.includes('wraithbinder') || cls.includes('sentinel')) return 'Shadow Isles';
  if (cls.includes('yordle')) return 'Bandle City';
  if (cls.includes('ixtali')) return 'Ixtal';
  if (cls.includes('void')) return 'The Void';
  if (cls.includes('chronomancer')) return 'Zaun';

  // 2. Race keywords
  if (race.includes('zaun') || race.includes('chem-')) return 'Zaun';
  if (race.includes('yordle')) return 'Bandle City';
  if (race.includes('vastaya') && !race.includes('marai')) return 'Ionia';
  if (race.includes('iceborn') || race.includes('troll') || race.includes('freljord')) return 'Freljord';
  if (race.includes('baccai') || race.includes('ascended') || race.includes('shurima')) return 'Shurima';
  if (race.includes('minotaur')) return 'Noxus';
  if (race.includes('shadow isles') || race.includes('revenant')) return 'Shadow Isles';
  if (race.includes('targonian') || race.includes('marai')) return 'Targon';
  if (race.includes('buhru') || race.includes('serpent')) return 'Bilgewater';
  if (race.includes('ixtali')) return 'Ixtal';
  if (race.includes('void')) return 'The Void';

  // 3. Backstory / religion / location fallback
  const loc = (char.currentLocationId || '').toLowerCase();
  if (text.includes('piltover') || loc.includes('piltover')) return 'Piltover';
  if (text.includes('zaun') || loc.includes('zaun')) return 'Zaun';
  if (text.includes('demacia') || loc.includes('demacia')) return 'Demacia';
  if (text.includes('noxus') || loc.includes('noxus')) return 'Noxus';
  if (text.includes('ionia') || loc.includes('ionia') || loc.includes('placidium')) return 'Ionia';
  if (text.includes('freljord') || loc.includes('freljord') || loc.includes('hearth')) return 'Freljord';
  if (text.includes('bilgewater') || text.includes('nagakabouros') || loc.includes('bilgewater')) return 'Bilgewater';
  if (text.includes('shurima') || text.includes('sun disc') || loc.includes('shurima')) return 'Shurima';
  if (text.includes('targon') || text.includes('solari') || text.includes('lunari') || loc.includes('targon')) return 'Targon';
  if (text.includes('shadow isles') || text.includes('helia') || loc.includes('shadow')) return 'Shadow Isles';
  if (text.includes('bandle') || loc.includes('bandle')) return 'Bandle City';
  if (text.includes('ixtal') || text.includes('ixaocan') || loc.includes('ixtal')) return 'Ixtal';
  if (text.includes('icathia') || text.includes('void') || loc.includes('icathia')) return 'The Void';

  return 'Piltover';
}

export interface SquadMemberProfile {
  character: Character;
  region: RuneterraRegion;
  archetype: ChampionArchetype;
}

export interface ActiveRegionalSynergy {
  def: RegionalSynergyDef;
  count: number;
  activeTier: RegionalTier | null;
  nextTier: RegionalTier | null;
  members: string[];
}

export interface SynergyEvaluation {
  profiles: SquadMemberProfile[];
  regionalSynergies: ActiveRegionalSynergy[];
  activeRegionalCount: number;
  activeArchetypeSynergies: ArchetypeSynergyDef[];
  nearlyActiveArchetypeSynergies: Array<{ def: ArchetypeSynergyDef; missingLabel: string }>;
  activeLoreDuos: LoreDuoDef[];
  archetypeCounts: Record<ChampionArchetype, number>;
  roleCoverage: {
    frontline: number;
    damage: number;
    arcane: number;
    support: number;
  };
}

export function evaluatePartySynergies(
  squad: Character[],
  regionOverrides: Record<string, RuneterraRegion> = {},
  archetypeOverrides: Record<string, ChampionArchetype> = {}
): SynergyEvaluation {
  const profiles: SquadMemberProfile[] = squad.map((character) => ({
    character,
    region: regionOverrides[character.id] || inferChampionRegion(character),
    archetype: archetypeOverrides[character.id] || inferChampionArchetype(character),
  }));

  // Count regions
  const regionMap = new Map<RuneterraRegion, string[]>();
  const regionSet = new Set<RuneterraRegion>();
  profiles.forEach((p) => {
    regionSet.add(p.region);
    regionMap.set(p.region, [...(regionMap.get(p.region) || []), p.character.name]);
  });

  const regionalSynergies: ActiveRegionalSynergy[] = Array.from(regionMap.entries())
    .map(([region, members]) => {
      const def = REGIONAL_SYNERGIES[region];
      const count = members.length;
      const unlockedTiers = def.tiers.filter((t) => count >= t.threshold);
      const activeTier = unlockedTiers.length > 0 ? unlockedTiers[unlockedTiers.length - 1] : null;
      const nextTier = def.tiers.find((t) => count < t.threshold) || null;
      return { def, count, activeTier, nextTier, members };
    })
    .sort((a, b) => {
      if (Boolean(b.activeTier) !== Boolean(a.activeTier)) return b.activeTier ? 1 : -1;
      return b.count - a.count;
    });

  // Count archetypes
  const archetypeCounts: Record<ChampionArchetype, number> = {
    Vanguard: 0,
    Bruiser: 0,
    Assassin: 0,
    Marksman: 0,
    'Arcane Mage': 0,
    Artificer: 0,
    Enchanter: 0,
  };
  profiles.forEach((p) => {
    archetypeCounts[p.archetype] += 1;
  });

  const distinctArchetypes = Object.values(archetypeCounts).filter((n) => n > 0).length;
  const frontlineCount = archetypeCounts.Vanguard + archetypeCounts.Bruiser;
  const casterCount = archetypeCounts['Arcane Mage'] + archetypeCounts.Enchanter;

  const activeArchetypeSynergies: ArchetypeSynergyDef[] = [];
  const nearlyActiveArchetypeSynergies: Array<{ def: ArchetypeSynergyDef; missingLabel: string }> = [];

  ARCHETYPE_SYNERGIES.forEach((def) => {
    if (def.id === 'arch_phalanx') {
      if (frontlineCount >= 2) activeArchetypeSynergies.push(def);
      else if (frontlineCount === 1) nearlyActiveArchetypeSynergies.push({ def, missingLabel: 'Add 1 Vanguard or Bruiser' });
      return;
    }
    if (def.id === 'arch_conclave') {
      if (casterCount >= 2) activeArchetypeSynergies.push(def);
      else if (casterCount === 1) nearlyActiveArchetypeSynergies.push({ def, missingLabel: 'Add 1 Arcane Mage or Enchanter' });
      return;
    }
    if (def.minDistinctArchetypes) {
      if (distinctArchetypes >= def.minDistinctArchetypes) {
        activeArchetypeSynergies.push(def);
      } else if (distinctArchetypes === def.minDistinctArchetypes - 1 && squad.length >= 2) {
        nearlyActiveArchetypeSynergies.push({ def, missingLabel: 'Add 1 new archetype role' });
      }
      return;
    }

    const reqEntries = Object.entries(def.requiredArchetypes) as Array<[ChampionArchetype, number]>;
    const missing: string[] = [];
    reqEntries.forEach(([arch, reqCount]) => {
      if (archetypeCounts[arch] < reqCount) {
        missing.push(arch);
      }
    });

    if (missing.length === 0) {
      activeArchetypeSynergies.push(def);
    } else if (missing.length === 1 && reqEntries.length > 1) {
      nearlyActiveArchetypeSynergies.push({ def, missingLabel: `Add 1 ${missing[0]}` });
    }
  });

  // Lore duos
  const classNames = profiles.map((p) => p.character.className || '');
  const activeLoreDuos = LORE_DUO_SYNERGIES.filter((duo) => duo.match(regionSet, classNames));

  return {
    profiles,
    regionalSynergies,
    activeRegionalCount: regionalSynergies.filter((r) => r.activeTier !== null).length,
    activeArchetypeSynergies,
    nearlyActiveArchetypeSynergies: nearlyActiveArchetypeSynergies.slice(0, 4),
    activeLoreDuos,
    archetypeCounts,
    roleCoverage: {
      frontline: frontlineCount,
      damage: archetypeCounts.Assassin + archetypeCounts.Marksman + archetypeCounts['Arcane Mage'],
      arcane: archetypeCounts['Arcane Mage'] + archetypeCounts.Artificer,
      support: archetypeCounts.Enchanter + archetypeCounts.Artificer,
    },
  };
}

export interface RosterRecommendation {
  character: Character;
  region: RuneterraRegion;
  archetype: ChampionArchetype;
  unlockedLabels: string[];
}

export function suggestRosterAdditions(
  allCharacters: Character[],
  selectedIds: string[],
  regionOverrides: Record<string, RuneterraRegion> = {},
  archetypeOverrides: Record<string, ChampionArchetype> = {}
): RosterRecommendation[] {
  const selectedSet = new Set(selectedIds);
  const currentSquad = allCharacters.filter((c) => selectedSet.has(c.id));
  const currentEval = evaluatePartySynergies(currentSquad, regionOverrides, archetypeOverrides);

  const currentRegionalTierKeys = new Set(
    currentEval.regionalSynergies
      .filter((r) => r.activeTier)
      .map((r) => `${r.def.region}:${r.activeTier!.threshold}`)
  );
  const currentArchIds = new Set(currentEval.activeArchetypeSynergies.map((a) => a.id));
  const currentLoreIds = new Set(currentEval.activeLoreDuos.map((l) => l.id));

  const candidates = allCharacters.filter((c) => !selectedSet.has(c.id));

  return candidates
    .map((candidate) => {
      const nextEval = evaluatePartySynergies(
        [...currentSquad, candidate],
        regionOverrides,
        archetypeOverrides
      );
      const unlockedLabels: string[] = [];

      nextEval.regionalSynergies.forEach((r) => {
        if (r.activeTier && !currentRegionalTierKeys.has(`${r.def.region}:${r.activeTier.threshold}`)) {
          unlockedLabels.push(`${r.def.region} (${r.activeTier.threshold}): ${r.activeTier.title}`);
        }
      });
      nextEval.activeArchetypeSynergies.forEach((a) => {
        if (!currentArchIds.has(a.id)) {
          unlockedLabels.push(`Doctrine: ${a.name}`);
        }
      });
      nextEval.activeLoreDuos.forEach((l) => {
        if (!currentLoreIds.has(l.id)) {
          unlockedLabels.push(`Lore Bond: ${l.name}`);
        }
      });

      return {
        character: candidate,
        region: regionOverrides[candidate.id] || inferChampionRegion(candidate),
        archetype: archetypeOverrides[candidate.id] || inferChampionArchetype(candidate),
        unlockedLabels,
      };
    })
    .filter((rec) => rec.unlockedLabels.length > 0)
    .sort((a, b) => b.unlockedLabels.length - a.unlockedLabels.length);
}

// Sample preview champions for empty/small roster experimentation
export const SAMPLE_SYNERGY_CHARACTERS: Character[] = [
  {
    id: 'sample_vi_enforcer',
    name: 'Kira Vance',
    player: 'Sample',
    race: 'Human (Valoran & Shurima)',
    className: 'Piltover Warden',
    level: 5,
    xp: 6500,
    hp: 46,
    maxHp: 46,
    ac: 16,
    mana: 0,
    maxMana: 0,
    stats: { str: 14, dex: 17, con: 14, int: 13, wis: 12, cha: 11 },
    skills: {},
    knownSpells: [],
    equippedWeapons: [],
    inventory: [],
    wallet: { goldGears: 50, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 },
    ledger: [],
    notes: 'Piltover enforcer sharpshooter',
  },
  {
    id: 'sample_hex_artificer',
    name: 'Toren Bell',
    player: 'Sample',
    race: 'Yordle',
    className: 'Hextech Artificer',
    level: 5,
    xp: 6500,
    hp: 36,
    maxHp: 36,
    ac: 15,
    mana: 30,
    maxMana: 30,
    stats: { str: 8, dex: 14, con: 13, int: 18, wis: 12, cha: 13 },
    skills: {},
    knownSpells: [],
    equippedWeapons: [],
    inventory: [],
    wallet: { goldGears: 50, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 },
    ledger: [],
    notes: 'Academy Hextech turret inventor',
  },
  {
    id: 'sample_zaun_bruiser',
    name: 'Mako Vex',
    player: 'Sample',
    race: 'Chem-Augmented Zaunite (Cyborg)',
    className: 'Chem-Baron Enforcer',
    level: 5,
    xp: 6500,
    hp: 54,
    maxHp: 54,
    ac: 17,
    mana: 0,
    maxMana: 0,
    stats: { str: 17, dex: 11, con: 16, int: 11, wis: 10, cha: 10 },
    skills: {},
    knownSpells: [],
    equippedWeapons: [],
    inventory: [],
    wallet: { goldGears: 50, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 },
    ledger: [],
    notes: 'Augmented Sump brawler',
  },
  {
    id: 'sample_demacia_vanguard',
    name: 'Seren Crownguard',
    player: 'Sample',
    race: 'Human (Valoran & Shurima)',
    className: 'Demacian Vanguard',
    level: 5,
    xp: 6500,
    hp: 52,
    maxHp: 52,
    ac: 18,
    mana: 0,
    maxMana: 0,
    stats: { str: 17, dex: 10, con: 16, int: 10, wis: 12, cha: 14 },
    skills: {},
    knownSpells: [],
    equippedWeapons: [],
    inventory: [],
    wallet: { goldGears: 50, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 },
    ledger: [],
    notes: 'Petricite frontline knight',
  },
  {
    id: 'sample_ionia_enchanter',
    name: 'Lira Blossom',
    player: 'Sample',
    race: 'Vastaya',
    className: 'Enchanter Support',
    level: 5,
    xp: 6500,
    hp: 34,
    maxHp: 34,
    ac: 13,
    mana: 38,
    maxMana: 38,
    stats: { str: 8, dex: 14, con: 12, int: 12, wis: 15, cha: 17 },
    skills: {},
    knownSpells: [],
    equippedWeapons: [],
    inventory: [],
    wallet: { goldGears: 50, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 },
    ledger: [],
    notes: 'Ionian spirit healer',
  },
];
