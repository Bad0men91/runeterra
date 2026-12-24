import { ArenaLocation, Character } from '../types';
import { MAP_LOCATIONS } from './worldMapData';

// ---------------------------------------------------------------------------
// 1. OPEN-WORLD ENVIRONMENTS (NO DISADVANTAGES — PURE TACTICAL SYNERGY)
// ---------------------------------------------------------------------------
const OPEN_WORLD_ARENAS: ArenaLocation[] = [
  {
    id: 'env_open_fields',
    name: 'Open Fields & Sunlit Plains',
    subtitle: 'Wide sightlines, rolling meadows, and clear wind corridors.',
    group: 'open_world',
    regionTag: 'Open World',
    icon: '🌾',
    atmosphere: 'Unobstructed horizon ideal for ranged volleys, cavalry charges, and sweeping maneuvers.',
    accentGradient: 'from-emerald-950/75 via-[#091428] to-amber-950/40',
    synergyKeywords: ['marksman', 'ranger', 'archer', 'sniper', 'warden', 'hunter', 'scout', 'vanguard', 'knight', 'cavalry', 'demacia'],
    synergyPerkName: 'Unbroken Sightlines',
    synergyPerkSummary: '+2 Attack Rolls, +5 ft Speed & Crit on 19–20',
    synergyBonuses: { attackBonus: 2, speedBonus: 5, critMin: 19 },
    hazard: null,
  },
  {
    id: 'env_city_streets',
    name: 'Bustling City Streets & Rooftops',
    subtitle: 'Tight alleyways, market stalls, lamp-posts, and vertical ledges.',
    group: 'open_world',
    regionTag: 'Open World',
    icon: '🏙️',
    atmosphere: 'Crowded urban architecture favoring parkour, ambushes, gadgetry, and street-smart dueling.',
    accentGradient: 'from-slate-900/90 via-[#091428] to-cyan-950/50',
    synergyKeywords: ['assassin', 'shadow', 'rogue', 'enforcer', 'chem', 'zaun', 'piltover', 'warden', 'duelist', 'human', 'cyborg'],
    synergyPerkName: 'Urban Shadowstep',
    synergyPerkSummary: '+2 Attack Rolls & +1 AC from alleyway cover',
    synergyBonuses: { attackBonus: 2, acBonus: 1 },
    hazard: null,
  },
  {
    id: 'env_hextech_skyship',
    name: 'Hextech Skyship Deck',
    subtitle: 'High-altitude Piltover airship cruising above the clouds.',
    group: 'open_world',
    regionTag: 'Open World',
    icon: '🚁',
    atmosphere: 'Humming Hex-turbines and brass railings supercharge artificers, inventors, and sky-pirates.',
    accentGradient: 'from-sky-950/80 via-[#091428] to-amber-950/45',
    synergyKeywords: ['piltover', 'hextech', 'artificer', 'inventor', 'warden', 'corsair', 'bilgewater', 'yordle', 'cyborg', 'mage'],
    synergyPerkName: 'Hex-Turbine Resonance',
    synergyPerkSummary: '+2 Attack Rolls, +8 Ability Power & +6 Opening Shield',
    synergyBonuses: { attackBonus: 2, apBonus: 8, openingShield: 6 },
    hazard: null,
  },
  {
    id: 'env_dungeon_vault',
    name: 'Ancient Subterranean Dungeon',
    subtitle: 'Echoing stone vaults, narrow torch-lit corridors, and runic chambers.',
    group: 'open_world',
    regionTag: 'Open World',
    icon: '🕯️',
    atmosphere: 'Tight subterranean stonework where shield-walls, shadow blades, and arcane wards excel.',
    accentGradient: 'from-zinc-950/90 via-[#091428] to-purple-950/50',
    synergyKeywords: ['shadow', 'assassin', 'rogue', 'vanguard', 'tank', 'juggernaut', 'mage', 'arcane', 'undead', 'minotaur', 'troll'],
    synergyPerkName: 'Close-Quarters Mastery',
    synergyPerkSummary: '+1 AC, +2 Attack Rolls & +5 Magic Resist',
    synergyBonuses: { acBonus: 1, attackBonus: 2, mrBonus: 5 },
    hazard: null,
  },
  {
    id: 'env_enchanted_forest',
    name: 'Enchanted Forest & Spirit Canopy',
    subtitle: 'Towering ancient boughs, luminescent moss, and wild ley-streams.',
    group: 'open_world',
    regionTag: 'Open World',
    icon: '🌲',
    atmosphere: 'Vibrant woodland rich with natural spirits, vertical branches, and stealth undergrowth.',
    accentGradient: 'from-emerald-950/85 via-[#091428] to-teal-950/50',
    synergyKeywords: ['ionia', 'vastaya', 'martial', 'shaman', 'enchanter', 'support', 'ranger', 'druid', 'yordle', 'ixtal', 'spirit'],
    synergyPerkName: 'Canopy Flow',
    synergyPerkSummary: '+1 AC, +5 ft Speed & +8 Ability Power',
    synergyBonuses: { acBonus: 1, speedBonus: 5, apBonus: 8 },
    hazard: null,
  },
  {
    id: 'env_harbor_docks',
    name: 'Harbor Docks & Galleon Deck',
    subtitle: 'Salt-sprayed piers, rigging ropes, cannon batteries, and surging waves.',
    group: 'open_world',
    regionTag: 'Open World',
    icon: '⚓',
    atmosphere: 'Swaying planks and sea-spray reward nimble corsairs, bruisers, and storm-callers.',
    accentGradient: 'from-cyan-950/85 via-[#091428] to-slate-900/70',
    synergyKeywords: ['bilgewater', 'corsair', 'pirate', 'sailor', 'enforcer', 'brawler', 'marksman', 'shaman'],
    synergyPerkName: 'Sea-Dog Footing',
    synergyPerkSummary: '+2 Attack Rolls & +8 Opening Shield from rigging cover',
    synergyBonuses: { attackBonus: 2, openingShield: 8 },
    hazard: null,
  },
  {
    id: 'env_mountain_pass',
    name: 'High Mountain Pass & Cliffside',
    subtitle: 'Jagged granite ridges, thin crisp air, and windswept stone bridges.',
    group: 'open_world',
    regionTag: 'Open World',
    icon: '⛰️',
    atmosphere: 'High-elevation vantage points bolster stalwart climbers, celestial mystics, and frost warriors.',
    accentGradient: 'from-indigo-950/80 via-[#091428] to-slate-900/70',
    synergyKeywords: ['targon', 'celestial', 'freljord', 'iceborn', 'shaman', 'minotaur', 'troll', 'vanguard', 'warmason'],
    synergyPerkName: 'High-Ground Resolve',
    synergyPerkSummary: '+1 AC, +10 Magic Resist & +1 Attack Roll',
    synergyBonuses: { acBonus: 1, mrBonus: 10, attackBonus: 1 },
    hazard: null,
  },
  {
    id: 'env_desert_dunes',
    name: 'Golden Desert Dunes & Oasis Ruins',
    subtitle: 'Sun-bleached sandstone pillars, shifting sands, and shimmering mirages.',
    group: 'open_world',
    regionTag: 'Open World',
    icon: '🏜️',
    atmosphere: 'Blazing sun and ancient Ascended obelisks empower desert nomads and elemental weavers.',
    accentGradient: 'from-amber-950/80 via-[#091428] to-orange-950/45',
    synergyKeywords: ['shurima', 'baccai', 'ascended', 'elemental', 'mage', 'warmason', 'marksman', 'ranger'],
    synergyPerkName: 'Sun-Disc Stride',
    synergyPerkSummary: '+2 Attack Rolls, +5 ft Speed & +6 Ability Power',
    synergyBonuses: { attackBonus: 2, speedBonus: 5, apBonus: 6 },
    hazard: null,
  },
];

// ---------------------------------------------------------------------------
// 2. HIGH-RANK WICKED LANDS (ENVIRONMENTAL HAZARDS CLEARLY MARKED)
// ---------------------------------------------------------------------------
const WICKED_LANDS_ARENAS: ArenaLocation[] = [
  {
    id: 'wicked_void_rifts',
    name: 'The Void Rifts (Ruined Icathia)',
    subtitle: 'Reality-fractured chasm pulsing with amethyst anti-matter.',
    group: 'wicked_lands',
    regionTag: 'Wicked Lands · Icathia',
    icon: '👁️',
    atmosphere: 'Unstable purple tendrils warp arcane weaves and gnaw at unshielded minds.',
    accentGradient: 'from-purple-950/90 via-[#120724] to-fuchsia-950/60',
    synergyKeywords: ['void', 'baccai', 'shurima', 'arcane', 'mage', 'shadow', 'assassin'],
    synergyPerkName: 'Void-Rift Adaptation',
    synergyPerkSummary: 'Immune to Void Rift Hazard · +12 AP & +2 Attack Rolls',
    synergyBonuses: { apBonus: 12, attackBonus: 2 },
    hazard: {
      name: 'Void Entropy Pulse',
      severity: 'High-Rank',
      summary: 'High-Rank Hazard: Starting Round 2, non-attuned champions suffer 3 Void True Damage each round.',
      effectCode: 'void_rift',
      immuneKeywords: ['void', 'baccai', 'shurima', 'arcane', 'mage'],
    },
  },
  {
    id: 'wicked_shadow_isles',
    name: 'Shadow Isles Black Mist (Helia)',
    subtitle: 'Suffocating emerald fog haunted by wailing Mistwraiths.',
    group: 'wicked_lands',
    regionTag: 'Wicked Lands · Shadow Isles',
    icon: '💀',
    atmosphere: 'The Ruination drains warmth and weakens restorative magic across the ruined vaults.',
    accentGradient: 'from-emerald-950/90 via-[#041614] to-teal-950/70',
    synergyKeywords: ['shadow', 'undead', 'shadow isles', 'assassin', 'celestial', 'enchanter', 'support', 'sentinel'],
    synergyPerkName: 'Mist-Walker / Sentinel Light',
    synergyPerkSummary: 'Immune to Black Mist Hazard · +2 Attack Rolls & +10 MR',
    synergyBonuses: { attackBonus: 2, mrBonus: 10 },
    hazard: {
      name: 'Harrowing Black Mist',
      severity: 'High-Rank',
      summary: 'High-Rank Hazard: Unwarded champions deal with -1 Attack Roll & 25% reduced healing in the Mist.',
      effectCode: 'black_mist',
      immuneKeywords: ['shadow', 'undead', 'shadow isles', 'celestial', 'enchanter', 'sentinel'],
    },
  },
  {
    id: 'wicked_noxian_pit',
    name: 'Noxian Reckoning Pit Arena',
    subtitle: 'Blood-soaked obsidian coliseum ringed with roaring legions and spike traps.',
    group: 'wicked_lands',
    regionTag: 'Wicked Lands · Noxus',
    icon: '🩸',
    atmosphere: 'No quarter is granted—the crowd roars for carnage and wounded combatants fight with lethal fury.',
    accentGradient: 'from-red-950/90 via-[#1a0709] to-zinc-950/80',
    synergyKeywords: ['noxus', 'noxian', 'warmason', 'hemomancy', 'fighter', 'bruiser', 'juggernaut', 'minotaur', 'vanguard', 'assassin'],
    synergyPerkName: 'Trifarian Arena Glory',
    synergyPerkSummary: 'Immune to Pit Intimidation · +2 Attack Rolls & Crit 19–20',
    synergyBonuses: { attackBonus: 2, critMin: 19 },
    hazard: {
      name: 'Pit Bloodlust',
      severity: 'High-Rank',
      summary: 'High-Rank Hazard: Hostile creatures gain +2 Attack Bonus & +3 Damage when below 50% HP.',
      effectCode: 'noxian_pit',
      immuneKeywords: ['noxus', 'noxian', 'warmason', 'minotaur', 'juggernaut'],
    },
  },
  {
    id: 'wicked_howling_abyss',
    name: 'The Howling Abyss (True-Ice Bridge)',
    subtitle: 'Bottomless glacial bridge whipped by razor blizzards above ancient Watchers.',
    group: 'wicked_lands',
    regionTag: 'Wicked Lands · Deep Freljord',
    icon: '🥶',
    atmosphere: 'Biting sub-zero gales stiffen limbs and freeze exposed steel.',
    accentGradient: 'from-sky-950/90 via-[#07162a] to-blue-950/80',
    synergyKeywords: ['freljord', 'iceborn', 'shaman', 'troll', 'vanguard', 'tank'],
    synergyPerkName: 'True-Ice Blood',
    synergyPerkSummary: 'Immune to Frostbite Hazard · +1 AC, +2 Attack Rolls & +5 ft Speed',
    synergyBonuses: { acBonus: 1, attackBonus: 2, speedBonus: 5 },
    hazard: {
      name: 'Watchers Blizzard',
      severity: 'High-Rank',
      summary: 'High-Rank Hazard: Non-Iceborn champions lose -5 ft Speed & take 2 Cold Damage on odd rounds.',
      effectCode: 'howling_abyss',
      immuneKeywords: ['freljord', 'iceborn', 'shaman', 'troll'],
    },
  },
  {
    id: 'wicked_zaun_sump',
    name: 'Zaun Toxic Sump Fissure',
    subtitle: 'Glowing chem-green vents, unstable Shimmer vats, and choking industrial Gray.',
    group: 'wicked_lands',
    regionTag: 'Wicked Lands · Deep Zaun',
    icon: '☣️',
    atmosphere: 'Corrosive fumes punish unprotected lungs while chem-augmented fighters thrive in the smog.',
    accentGradient: 'from-lime-950/85 via-[#071810] to-emerald-950/75',
    synergyKeywords: ['zaun', 'zaunite', 'chem', 'cyborg', 'enforcer', 'artificer', 'undead'],
    synergyPerkName: 'Chem-Filter Overdrive',
    synergyPerkSummary: 'Immune to Toxic Gray Hazard · +2 Attack Rolls & +10 Opening Shield',
    synergyBonuses: { attackBonus: 2, openingShield: 10 },
    hazard: {
      name: 'Corrosive Chem-Gray',
      severity: 'High-Rank',
      summary: 'High-Rank Hazard: Non-Zaunite/unaugmented champions suffer 3 Chem-Poison Damage each round starting Round 2.',
      effectCode: 'zaun_sump',
      immuneKeywords: ['zaun', 'zaunite', 'chem', 'cyborg', 'undead'],
    },
  },
];

// ---------------------------------------------------------------------------
// 3. ALL RUNETERRA MAP LOCATIONS (AUTO-DERIVED FROM worldMapData.ts — NO DISADVANTAGES!)
// ---------------------------------------------------------------------------
const REGION_SYNERGY_PRESETS: Record<
  string,
  {
    keywords: string[];
    perkName: string;
    perkSummary: string;
    bonuses: ArenaLocation['synergyBonuses'];
    gradient: string;
  }
> = {
  piltover_zaun: {
    keywords: ['piltover', 'zaun', 'hextech', 'chem', 'artificer', 'warden', 'enforcer', 'cyborg', 'yordle'],
    perkName: 'Twin-City Ingenuity',
    perkSummary: '+2 Attack Rolls & +8 Ability Power',
    bonuses: { attackBonus: 2, apBonus: 8 },
    gradient: 'from-cyan-950/75 via-[#091428] to-amber-950/40',
  },
  demacia: {
    keywords: ['demacia', 'vanguard', 'knight', 'paladin', 'petricite', 'human', 'warden'],
    perkName: 'Petricite Bulwark',
    perkSummary: '+1 AC, +10 Magic Resist & +1 Attack Roll',
    bonuses: { acBonus: 1, mrBonus: 10, attackBonus: 1 },
    gradient: 'from-sky-950/75 via-[#091428] to-slate-900/60',
  },
  noxus: {
    keywords: ['noxus', 'noxian', 'warmason', 'hemomancy', 'minotaur', 'assassin', 'juggernaut', 'fighter'],
    perkName: 'Principles of Strength',
    perkSummary: '+2 Attack Rolls & Crit on 19–20',
    bonuses: { attackBonus: 2, critMin: 19 },
    gradient: 'from-red-950/75 via-[#091428] to-zinc-950/70',
  },
  freljord: {
    keywords: ['freljord', 'iceborn', 'shaman', 'troll', 'ranger', 'vanguard'],
    perkName: 'Winter-Born Resilience',
    perkSummary: '+1 AC, +10 Opening Shield & +1 Attack Roll',
    bonuses: { acBonus: 1, openingShield: 10, attackBonus: 1 },
    gradient: 'from-blue-950/80 via-[#091428] to-sky-950/50',
  },
  ionia: {
    keywords: ['ionia', 'ionian', 'vastaya', 'martial', 'shadow', 'assassin', 'spirit', 'enchanter', 'support'],
    perkName: 'Harmony of the First Lands',
    perkSummary: '+1 AC, +5 ft Speed & +8 Ability Power',
    bonuses: { acBonus: 1, speedBonus: 5, apBonus: 8 },
    gradient: 'from-pink-950/65 via-[#091428] to-indigo-950/60',
  },
  shurima: {
    keywords: ['shurima', 'baccai', 'ascended', 'mage', 'arcane', 'marksman', 'ranger'],
    perkName: 'Emperor’s Sun-Favor',
    perkSummary: '+2 Attack Rolls & +8 Ability Power',
    bonuses: { attackBonus: 2, apBonus: 8 },
    gradient: 'from-amber-950/75 via-[#091428] to-yellow-950/40',
  },
  targon: {
    keywords: ['targon', 'celestial', 'enchanter', 'support', 'mage', 'vanguard', 'paladin'],
    perkName: 'Starforged Aspect Grace',
    perkSummary: '+12 Ability Power & +10 Magic Resist',
    bonuses: { apBonus: 12, mrBonus: 10 },
    gradient: 'from-indigo-950/80 via-[#091428] to-amber-950/45',
  },
  ixtal: {
    keywords: ['ixtal', 'elemental', 'mage', 'vastaya', 'shaman', 'ranger', 'assassin'],
    perkName: 'Axiomata Ley-Surge',
    perkSummary: '+10 Ability Power & +5 ft Speed',
    bonuses: { apBonus: 10, speedBonus: 5 },
    gradient: 'from-emerald-950/80 via-[#091428] to-lime-950/40',
  },
  bilgewater: {
    keywords: ['bilgewater', 'corsair', 'pirate', 'marksman', 'enforcer', 'rogue', 'brawler'],
    perkName: 'Slaughter Docks Grit',
    perkSummary: '+2 Attack Rolls & +8 Opening Shield',
    bonuses: { attackBonus: 2, openingShield: 8 },
    gradient: 'from-teal-950/80 via-[#091428] to-amber-950/45',
  },
  shadow_isles: {
    keywords: ['shadow', 'undead', 'assassin', 'mage', 'celestial', 'sentinel'],
    perkName: 'Relic-Lantern Focus',
    perkSummary: '+2 Attack Rolls & +8 Magic Resist',
    bonuses: { attackBonus: 2, mrBonus: 8 },
    gradient: 'from-emerald-950/80 via-[#041414] to-slate-950/75',
  },
  bandle_city: {
    keywords: ['yordle', 'bandle', 'enchanter', 'support', 'mage', 'artificer', 'vastaya'],
    perkName: 'Bandlewood Whimsy',
    perkSummary: '+2 AC & +10 Ability Power',
    bonuses: { acBonus: 2, apBonus: 10 },
    gradient: 'from-violet-950/75 via-[#091428] to-emerald-950/50',
  },
};

const RUNETERRA_MAP_ARENAS: ArenaLocation[] = MAP_LOCATIONS.map((loc) => {
  const preset = REGION_SYNERGY_PRESETS[loc.regionId] || REGION_SYNERGY_PRESETS.piltover_zaun;
  return {
    id: `map_${loc.id}`,
    name: loc.name,
    subtitle: loc.summary,
    group: 'runeterra',
    regionTag: loc.regionId.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
    icon: loc.icon || '🗺️',
    atmosphere: loc.atmosphere || loc.description,
    accentGradient: preset.gradient,
    synergyKeywords: Array.from(new Set([...preset.keywords, loc.id.replace(/_/g, ' '), loc.name.toLowerCase()])),
    synergyPerkName: preset.perkName,
    synergyPerkSummary: preset.perkSummary,
    synergyBonuses: preset.bonuses,
    hazard: null, // Standard Runeterra locations have NO disadvantages!
  };
});

export const ALL_ARENA_LOCATIONS: ArenaLocation[] = [
  ...OPEN_WORLD_ARENAS,
  ...RUNETERRA_MAP_ARENAS,
  ...WICKED_LANDS_ARENAS,
];

export const DEFAULT_ARENA_LOCATION_ID = 'env_open_fields';

export function getArenaLocationById(id?: string): ArenaLocation {
  return ALL_ARENA_LOCATIONS.find((l) => l.id === id) || ALL_ARENA_LOCATIONS[0];
}

export interface CharacterTerrainEvaluation {
  hasSynergy: boolean;
  perkName?: string;
  perkSummary?: string;
  matchedReason?: string;
  bonuses: ArenaLocation['synergyBonuses'];
  hazardImmune: boolean;
  hazardApplies: boolean;
}

/**
 * Evaluates a character's Region/Origin, Ancestry/Race, and Class/Role against the selected Arena Location.
 * - If build matches terrain -> grants active Terrain Synergy Perk & stat bonuses.
 * - If build does NOT match -> fights neutrally (zero bonus, zero penalty unless High-Rank Wicked Lands hazard).
 */
export function evaluateCharacterTerrainSynergy(
  character: Pick<Character, 'race' | 'className' | 'currentLocationId' | 'backstory' | 'notes' | 'title'>,
  location: ArenaLocation
): CharacterTerrainEvaluation {
  const haystack = [
    character.race || '',
    character.className || '',
    character.currentLocationId || '',
    character.title || '',
    character.backstory || '',
    character.notes || '',
  ]
    .join(' ')
    .toLowerCase();

  const matchedKeyword = location.synergyKeywords.find((kw) => kw && haystack.includes(kw.toLowerCase()));
  const hasSynergy = Boolean(matchedKeyword);

  let hazardImmune = false;
  let hazardApplies = false;
  if (location.hazard) {
    hazardImmune =
      hasSynergy ||
      location.hazard.immuneKeywords.some((kw) => kw && haystack.includes(kw.toLowerCase()));
    hazardApplies = !hazardImmune;
  }

  return {
    hasSynergy,
    perkName: hasSynergy ? location.synergyPerkName : undefined,
    perkSummary: hasSynergy ? location.synergyPerkSummary : undefined,
    matchedReason: matchedKeyword
      ? `Matches "${matchedKeyword.replace(/\b\w/g, (c) => c.toUpperCase())}" build`
      : undefined,
    bonuses: hasSynergy ? location.synergyBonuses : {},
    hazardImmune,
    hazardApplies,
  };
}
