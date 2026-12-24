import {
  Character,
  SoloAuthorableChoice,
  SoloAuthorableScene,
  SoloCampaignDocument,
  SoloNpcDocument,
  SoloRegionId,
  SoloStoryProgress,
  StatScores,
} from '../types';
import { GENERATED_ART } from './visualAssets';
import { SOLO_OPEN_WORLD_ENEMIES, SOLO_OPEN_WORLD_SCENES } from './soloOpenWorldData';

export interface SoloNpcDef {
  id: string;
  name: string;
  title: string;
  faction: string;
  regionId: SoloRegionId;
  defaultPortrait?: string;
  sigil: string;
  accentHex: string;
  bio: string;
}

export interface SoloRunestoneDef {
  id: string;
  name: string;
  regionId: SoloRegionId;
  title: string;
  colorHex: string;
  icon: string;
  whisper: string;
}

export interface SoloRegionDef {
  id: SoloRegionId;
  name: string;
  subtitle: string;
  x: number; // % on Runeterra World Map
  y: number;
  defaultBg: string;
  accentHex: string;
  badgeText: string;
  runestoneId?: string;
  entrySceneId: string;
  revisitSceneId?: string;
  chapterRecommended: number;
  ambientDesc: string;
}

export const SOLO_STORY_RESET_EPOCH = 'v4_tactical_rebalance_2026_11_30';

export interface SoloEnemyAbility {
  id: string;
  name: string;
  kind: 'shield_buff' | 'drain_heal' | 'debuff_strike' | 'multi_strike' | 'aoe_burst';
  damageDice?: string;
  damageType?: 'physical' | 'magic' | 'true';
  shieldAmount?: number;
  healAmount?: number;
  manaDrain?: number;
  atkBuff?: number;
  acBuff?: number;
  cooldown: number;
  aoe?: boolean;
  description: string;
}

export interface SoloEnemyTemplate {
  id: string;
  name: string;
  title: string;
  regionId: SoloRegionId;
  tier: 'skirmish' | 'hunt' | 'boss' | 'story_boss' | 'finale';
  hp: number;
  ac: number;
  magicResist: number;
  attackBonus: number;
  damageDice: string;
  initMod?: number;
  specialName: string;
  specialDice: string;
  specialType: 'physical' | 'magic' | 'true';
  specialCooldown?: number; // rounds between telegraphed specials (default 3; bosses often 2)
  specialAoe?: boolean; // whether special cleaves/splashes onto allies too
  abilities?: SoloEnemyAbility[]; // Extra tactical abilities (shields, drains, debuffs, multi-strikes)
  enrageThresholdPct?: number; // e.g. 0.40 => +2 Atk & +2 Dmg below 40% HP
  requiresAlliesTier?: 'late_game' | 'final_boss'; // Late-game & Final Bosses overwhelm solo players without recruited allies!
  difficultyLabel?: 'Tier I · Skirmish' | 'Tier II · Tactical' | 'Tier III · Dangerous' | 'Tier IV · Deadly' | 'Mythic Boss';
  xpReward: number;
  bpXpReward: number;
  goldReward: number;
  silverReward?: number;
  hexReward?: number;
  lootItemName?: string;
  lootBonusItems?: string[];
  lootWeapon?: {
    name: string;
    category: 'Melee' | 'Ranged';
    damageDice: string;
    damageType: string;
    keyAbility: 'str' | 'dex' | 'int' | 'wis' | 'cha';
    properties?: string;
  };
  portraitTint: string;
  sigil: string;
  taunt: string;
  victorySceneId?: string;
  grantsRunestoneId?: string;
  grantsFlag?: string;
}

export const SOLO_STORY_XP_SCALE = 0.6;
export const SOLO_BATTLE_XP_SCALE = 0.85;
export const SOLO_REPEAT_BATTLE_XP_SCALE = 0.4;
export const SOLO_STORY_BP_XP_SCALE = 0.55;
export const SOLO_BATTLE_BP_XP_SCALE = 0.75;
export const SOLO_REPEAT_BATTLE_BP_XP_SCALE = 0.3;

/**
 * Returns an enemy's full tactical ability kit (bespoke boss kit OR smart region/tier abilities)
 * so every foe in Solo Play fights strategically with multiple abilities beyond basic attacks.
 */
export function getEnemyTacticalAbilities(enemy: SoloEnemyTemplate): SoloEnemyAbility[] {
  if (Array.isArray(enemy.abilities) && enemy.abilities.length > 0) {
    return enemy.abilities;
  }
  const tierScale =
    enemy.tier === 'finale'
      ? 3
      : enemy.tier === 'story_boss' || enemy.tier === 'boss'
        ? 2
        : enemy.tier === 'hunt'
          ? 1
          : 0;

  const shieldVal = 18 + tierScale * 14;
  const healVal = 12 + tierScale * 10;

  return [
    {
      id: `${enemy.id}_guard`,
      name:
        enemy.regionId === 'freljord' || enemy.regionId === 'howling_abyss'
          ? 'True-Ice Carapace'
          : enemy.regionId === 'zaun'
            ? 'Chem-Tank Overdrive'
            : enemy.regionId === 'shadow_isles' || enemy.regionId === 'noxus'
              ? 'Iron-Soul Bulwark'
              : 'Tactical Guard Stance',
      kind: 'shield_buff',
      shieldAmount: shieldVal,
      atkBuff: 1,
      acBuff: 1,
      cooldown: 4,
      description: `Raises a +${shieldVal} Shield and bolsters ATK/AC (+1).`,
    },
    {
      id: `${enemy.id}_pressure`,
      name:
        enemy.specialType === 'magic' || enemy.specialType === 'true'
          ? 'Essence Drain Lash'
          : 'Crippling Twin-Strike',
      kind:
        enemy.specialType === 'magic' || enemy.specialType === 'true'
          ? 'drain_heal'
          : 'debuff_strike',
      damageDice: enemy.damageDice,
      damageType: enemy.specialType === 'magic' ? 'magic' : 'physical',
      healAmount: enemy.specialType === 'magic' || enemy.specialType === 'true' ? healVal : undefined,
      manaDrain: enemy.specialType === 'magic' || enemy.specialType === 'true' ? 4 + tierScale * 2 : undefined,
      cooldown: 3,
      description:
        enemy.specialType === 'magic' || enemy.specialType === 'true'
          ? `Drains health (+${healVal} HP heal) & saps Mana.`
          : 'Jagged strike that inflicts Disadvantage for 2 rounds.',
    },
  ];
}

export interface SoloSkillCheck {
  skillKey: string;
  skillLabel: string;
  ability: keyof StatScores;
  dc: number;
}

export const SOLO_SKILL_OPTIONS: Array<{ key: string; label: string; ability: keyof StatScores }> = [
  { key: 'grit', label: 'Grit', ability: 'str' },
  { key: 'ironGrip', label: 'Iron Grip', ability: 'str' },
  { key: 'siegeBreak', label: 'Siege-Break', ability: 'str' },
  { key: 'bruteForce', label: 'Brute Force', ability: 'str' },
  { key: 'fleetfoot', label: 'Fleetfoot', ability: 'dex' },
  { key: 'quickhand', label: 'Quickhand', ability: 'dex' },
  { key: 'shadowstep', label: 'Shadowstep', ability: 'dex' },
  { key: 'locksmith', label: 'Locksmithing', ability: 'dex' },
  { key: 'evasion', label: 'Evasion Reflex', ability: 'dex' },
  { key: 'hardiness', label: 'Hardiness', ability: 'con' },
  { key: 'runeLore', label: 'Rune-Lore', ability: 'int' },
  { key: 'oldRecords', label: 'Old Records', ability: 'int' },
  { key: 'deduction', label: 'Deduction', ability: 'int' },
  { key: 'wildlore', label: 'Wildlore', ability: 'int' },
  { key: 'godlore', label: 'Godlore', ability: 'int' },
  { key: 'alchemyLore', label: 'Alchemy-Lore', ability: 'int' },
  { key: 'tactics', label: 'Tactics', ability: 'int' },
  { key: 'cryptography', label: 'Cryptography', ability: 'int' },
  { key: 'sharpSenses', label: 'Sharp Senses', ability: 'wis' },
  { key: 'truthSense', label: 'Truth-Sense', ability: 'wis' },
  { key: 'wayfinding', label: 'Wayfinding', ability: 'wis' },
  { key: 'healersHand', label: "Healer's Hand", ability: 'wis' },
  { key: 'intuition', label: 'Intuition', ability: 'wis' },
  { key: 'scouting', label: 'Scouting', ability: 'wis' },
  { key: 'charm', label: 'Charm', ability: 'cha' },
  { key: 'dread', label: 'Dread', ability: 'cha' },
  { key: 'guile', label: 'Guile', ability: 'cha' },
  { key: 'diplomacy', label: 'Diplomacy', ability: 'cha' },
  { key: 'streetwise', label: 'Streetwise', ability: 'cha' },
];

export interface SoloRewardGrant {
  xp?: number;
  bpXp?: number;
  goldGears?: number;
  silverSerpents?: number;
  hexCrystals?: number;
  itemName?: string;
  bonusItems?: string[];
  allowDuplicateItem?: boolean;
  removeItemName?: string;
  weapon?: {
    name: string;
    category: 'Melee' | 'Ranged';
    damageDice: string;
    damageType: string;
    keyAbility: 'str' | 'dex' | 'int' | 'wis' | 'cha';
    properties?: string;
  };
  healHp?: number;
  restoreMana?: number;
  damageHp?: number;
  drainMana?: number;
}

export type SoloChoice = SoloAuthorableChoice;

export type SoloStoryScene = SoloAuthorableScene;

export const IRON_RUNESTONES: SoloRunestoneDef[] = [
  {
    id: 'rs_zaun',
    name: 'Chem-Soul Anchor',
    regionId: 'zaun',
    title: 'Anchor I · The Sump Conduit',
    colorHex: '#22c55e',
    icon: '⚗️',
    whisper: 'Bound in pressurized chem-glass to harvest desperate Sump souls.',
  },
  {
    id: 'rs_bilgewater',
    name: 'Drowned Iron Anchor',
    regionId: 'bilgewater',
    title: 'Anchor II · The Abyssal Chain',
    colorHex: '#0ea5e9',
    icon: '⚓',
    whisper: 'Dragged from the Serpent Sea to chain drowned sailors to Mitna Rachnun.',
  },
  {
    id: 'rs_freljord',
    name: 'Frost-Forged Anchor',
    regionId: 'freljord',
    title: 'Anchor III · The Frozen Obelisk',
    colorHex: '#38bdf8',
    icon: '❄️',
    whisper: 'Quenched in True Ice to chill living hearts into obedient iron.',
  },
  {
    id: 'rs_ionia',
    name: 'Spirit-Torn Anchor',
    regionId: 'ionia',
    title: 'Anchor IV · The Severed Veil',
    colorHex: '#c084fc',
    icon: '🌸',
    whisper: 'Driven into a sacred Spirit Blossom root to bleed Ionia’s veil.',
  },
  {
    id: 'rs_shadow_isles',
    name: 'Black Mist Anchor',
    regionId: 'shadow_isles',
    title: 'Anchor V · The Helian Key',
    colorHex: '#14b8a6',
    icon: '💀',
    whisper: 'The final keystone anchoring Mordekaiser’s Death Realm to mortal stone.',
  },
];

export const SOLO_NPCS: Record<string, SoloNpcDef> = {
  archivist_seren: {
    id: 'archivist_seren',
    name: 'High Archivist Seren Valen',
    title: 'Keeper of the Piltover Vaults',
    faction: 'Piltover Academy',
    regionId: 'piltover',
    defaultPortrait: GENERATED_ART.soloNpcWardenPortrait,
    sigil: '📜',
    accentHex: '#c89b3c',
    bio: 'Scholar of forbidden Ochnun script who uncovered the Iron Cult’s five-anchor ritual.',
  },
  courier_nyx: {
    id: 'courier_nyx',
    name: 'Nyx "Sparks" Krell',
    title: 'Zaun Firelight Scout',
    faction: 'Zaun Sump Runners',
    regionId: 'zaun',
    sigil: '⚡',
    accentHex: '#22c55e',
    bio: 'A quick-fingered hover-runner who knows every smuggler vent beneath the Promenade.',
  },
  captain_maren: {
    id: 'captain_maren',
    name: 'Captain Maren Blacktide',
    title: 'Serpent-Hunter of the Slaughter Docks',
    faction: 'Bilgewater Free Captains',
    regionId: 'bilgewater',
    sigil: '🏴‍☠️',
    accentHex: '#0ea5e9',
    bio: 'Commands the harpoon brigantine Iron Wake and despises necromancers poaching her waters.',
  },
  shaman_torvald: {
    id: 'shaman_torvald',
    name: 'Hearth-Seer Torvald',
    title: 'Avarosan Rune-Speaker',
    faction: 'Avarosan Tribe',
    regionId: 'freljord',
    sigil: '🐺',
    accentHex: '#38bdf8',
    bio: 'Reads omens in glacier cracks and guards the ancient cairns of the Northern Wastes.',
  },
  commander_aldric: {
    id: 'commander_aldric',
    name: 'Commander Aldric Crownguard',
    title: 'Petricite Vanguard Captain',
    faction: 'Demacian Vanguard',
    regionId: 'demacia',
    sigil: '🛡️',
    accentHex: '#facc15',
    bio: 'Disciplined Demacian sentinel stationed at the Great Petricite Vaults.',
  },
  elder_shiori: {
    id: 'elder_shiori',
    name: 'Spirit-Weaver Shiori',
    title: 'Elder of the Blossom Veil',
    faction: 'Ionian Kinkou & Spirit Keepers',
    regionId: 'ionia',
    sigil: '🌸',
    accentHex: '#d946ef',
    bio: 'Walks between the physical and spirit realms to mend tears in Ionia’s balance.',
  },
  sentinel_kaelen: {
    id: 'sentinel_kaelen',
    name: 'Sentinel Kaelen',
    title: 'Relic-Stone Marksman',
    faction: 'Sentinels of Light',
    regionId: 'shadow_isles',
    sigil: '🔦',
    accentHex: '#14b8a6',
    bio: 'Survivor of the Ruination who tracks soul-tethers through the choking Black Mist.',
  },
  envoy_velia: {
    id: 'envoy_velia',
    name: 'Pale Envoy Velia',
    title: 'Whisperer of the Black Rose',
    faction: 'The Black Rose',
    regionId: 'noxus',
    sigil: '🥀',
    accentHex: '#f43f5e',
    bio: 'Even LeBlanc’s shadowy cabal fears Mordekaiser’s return—for now, your goals align.',
  },
  herald_mordekaiser: {
    id: 'herald_mordekaiser',
    name: 'Vornak, The Iron Herald',
    title: 'Voice of the Iron Revenant',
    faction: 'Order of Mitna Rachnun',
    regionId: 'noxus',
    sigil: '⚔️',
    accentHex: '#10b981',
    bio: 'A towering suit of spectral Noxian plate animated by Mordekaiser’s death-magic.',
  },
  barkeep_grimm: {
    id: 'barkeep_grimm',
    name: 'One-Eyed Grimm',
    title: 'Keeper of the Brass Anchor',
    faction: 'Neutral Wayfarers',
    regionId: 'bilgewater',
    sigil: '🍺',
    accentHex: '#f59e0b',
    bio: 'Pours strong grog, buys rare rumors, and runs the fairest crooked dice table on the coast.',
  },
  seeker_azira: {
    id: 'seeker_azira',
    name: 'Sun-Seeker Azira',
    title: 'Keeper of the Sunken Sun Disc',
    faction: 'Shuriman Sand-Scholars',
    regionId: 'shurima',
    sigil: '☀️',
    accentHex: '#f59e0b',
    bio: 'Decodes Ascended hieroglyphs beneath the shifting dunes and guards ancient solar lenses against tomb-raiders.',
  },
  stargazer_lyra: {
    id: 'stargazer_lyra',
    name: 'Solari Stargazer Lyra',
    title: 'Watcher of the Silver Spire',
    faction: 'Targonian Pilgrim Circle',
    regionId: 'targon',
    sigil: '✨',
    accentHex: '#a78bfa',
    bio: 'Charts falling constellations along Mount Targon’s cliffs, seeking celestial portents of the Iron Revenant.',
  },
  weaver_kael: {
    id: 'weaver_kael',
    name: 'Axiom-Weaver Kael',
    title: 'Yun Tal Jade Geomancer',
    faction: 'Ixtali Elemental Council',
    regionId: 'ixtal',
    sigil: '🌿',
    accentHex: '#10b981',
    bio: 'Commands elemental stone and canopy mist to shield Ixaocan’s ancient arcology from outside wars.',
  },
  keeper_pip: {
    id: 'keeper_pip',
    name: 'Portal-Keeper Pip',
    title: 'Bandle Scout Quartermaster',
    faction: 'Bandle City Scouts',
    regionId: 'bandle_city',
    sigil: '🍄',
    accentHex: '#e879f9',
    bio: 'Maps whimsical Spirit-Glade portals across Runeterra with a brass pocket-compass and a backpack full of berry tarts.',
  },
  watcher_zarek: {
    id: 'watcher_zarek',
    name: 'Rift-Watcher Zarek',
    title: 'Void-Border Ranger',
    faction: 'Icathian Horizon Watch',
    regionId: 'icathia',
    sigil: '👁️',
    accentHex: '#c084fc',
    bio: 'Patrols the purple salt-cracks of fallen Icathia to make sure Void-spawn never merge with Mordekaiser’s iron.',
  },
  warden_gretta: {
    id: 'warden_gretta',
    name: 'Bridge-Warden Gretta',
    title: 'Sentinel of the Howling Abyss',
    faction: 'Avarosan Abyss-Guard',
    regionId: 'howling_abyss',
    sigil: '🧊',
    accentHex: '#60a5fa',
    bio: 'Stands watch over the bottomless True-Ice bridge where the ancient Watchers sleep beneath miles of frost.',
  },
};

export const SOLO_REGIONS: Record<SoloRegionId, SoloRegionDef> = {
  piltover: {
    id: 'piltover',
    name: 'Piltover',
    subtitle: 'City of Progress · Archivist Hub',
    x: 59.5,
    y: 51.0,
    defaultBg: GENERATED_ART.hextechVaultPuzzle,
    accentHex: '#c89b3c',
    badgeText: 'PROLOGUE & HUB',
    entrySceneId: 'piltover_intro',
    revisitSceneId: 'piltover_hub',
    chapterRecommended: 1,
    ambientDesc: 'Golden brass bridges hum with Hextech relays high above the sea cliffs.',
  },
  zaun: {
    id: 'zaun',
    name: 'Zaun',
    subtitle: 'Undercity Sumps · Runestone I',
    x: 59.5,
    y: 57.0,
    defaultBg: GENERATED_ART.zaunSump,
    accentHex: '#22c55e',
    badgeText: 'RUNESTONE I',
    runestoneId: 'rs_zaun',
    entrySceneId: 'zaun_arrival',
    revisitSceneId: 'zaun_aftermath',
    chapterRecommended: 1,
    ambientDesc: 'Emerald chem-lamps hiss through rising gray vapor in the deep fissures.',
  },
  bilgewater: {
    id: 'bilgewater',
    name: 'Bilgewater',
    subtitle: 'Slaughter Docks · Runestone II',
    x: 78.5,
    y: 62.0,
    defaultBg: GENERATED_ART.bilgewaterBlackMarket,
    accentHex: '#0ea5e9',
    badgeText: 'RUNESTONE II',
    runestoneId: 'rs_bilgewater',
    entrySceneId: 'bilgewater_arrival',
    revisitSceneId: 'bilgewater_aftermath',
    chapterRecommended: 2,
    ambientDesc: 'Salt spray, sea-monster bones, and lantern-lit corsair piers creak over black swells.',
  },
  demacia: {
    id: 'demacia',
    name: 'Demacia',
    subtitle: 'Petricite Sanctuary · Ally & Relic',
    x: 28.5,
    y: 44.0,
    defaultBg: GENERATED_ART.sunlitPlains,
    accentHex: '#facc15',
    badgeText: 'SANCTUARY & CLUE',
    entrySceneId: 'demacia_arrival',
    revisitSceneId: 'demacia_aftermath',
    chapterRecommended: 2,
    ambientDesc: 'Gleaming white petricite spires dampen all nearby dark sorcery.',
  },
  freljord: {
    id: 'freljord',
    name: 'Freljord',
    subtitle: 'Frozen Cleft · Runestone III',
    x: 26.0,
    y: 29.0,
    defaultBg: GENERATED_ART.freljordFrostlands,
    accentHex: '#38bdf8',
    badgeText: 'RUNESTONE III',
    runestoneId: 'rs_freljord',
    entrySceneId: 'freljord_arrival',
    revisitSceneId: 'freljord_aftermath',
    chapterRecommended: 3,
    ambientDesc: 'Howling true-ice blizzards carve across mammoth ribs and forgotten watchtowers.',
  },
  ionia: {
    id: 'ionia',
    name: 'Ionia',
    subtitle: 'First Lands · Runestone IV',
    x: 75.0,
    y: 29.0,
    defaultBg: GENERATED_ART.soloIronReturnLobby,
    accentHex: '#c084fc',
    badgeText: 'RUNESTONE IV',
    runestoneId: 'rs_ionia',
    entrySceneId: 'ionia_arrival',
    revisitSceneId: 'ionia_aftermath',
    chapterRecommended: 4,
    ambientDesc: 'Ancient spirit-blossom sanctuaries tremble as iron roots pierce the spirit veil.',
  },
  shadow_isles: {
    id: 'shadow_isles',
    name: 'Shadow Isles',
    subtitle: 'Vaults of Helia · Runestone V',
    x: 85.0,
    y: 80.0,
    defaultBg: GENERATED_ART.shadowIsles,
    accentHex: '#14b8a6',
    badgeText: 'RUNESTONE V',
    runestoneId: 'rs_shadow_isles',
    entrySceneId: 'shadow_arrival',
    revisitSceneId: 'shadow_aftermath',
    chapterRecommended: 5,
    ambientDesc: 'Teal wraith-fire flickers across shattered marble catacombs drowned in the Black Mist.',
  },
  noxus: {
    id: 'noxus',
    name: 'Noxus',
    subtitle: 'The Immortal Bastion · Finale',
    x: 56.5,
    y: 37.5,
    defaultBg: GENERATED_ART.soloMordekaiserBastion,
    accentHex: '#f43f5e',
    badgeText: 'FINALE · BASTION',
    entrySceneId: 'noxus_arrival',
    revisitSceneId: 'noxus_victory_hub',
    chapterRecommended: 6,
    ambientDesc: 'Obsidian fortress walls groan as spectral green iron tries to tear open the sky.',
  },
  shurima: {
    id: 'shurima',
    name: 'Shurima',
    subtitle: 'Sun Disc Ruins · Ascended Archive',
    x: 55.5,
    y: 65.5,
    defaultBg: GENERATED_ART.ornnMasterworkForge,
    accentHex: '#f59e0b',
    badgeText: 'SUN DISC VAULTS',
    entrySceneId: 'shurima_arrival',
    revisitSceneId: 'shurima_arrival',
    chapterRecommended: 3,
    ambientDesc: 'Golden sandstorms swirl past towering sandstone obelisks and the blazing Sun Disc.',
  },
  targon: {
    id: 'targon',
    name: 'Mount Targon',
    subtitle: 'Celestial Peak · Starlight Spire',
    x: 37.5,
    y: 78.5,
    defaultBg: GENERATED_ART.freljordFrostlands,
    accentHex: '#a78bfa',
    badgeText: 'CELESTIAL PEAK',
    entrySceneId: 'targon_arrival',
    revisitSceneId: 'targon_arrival',
    chapterRecommended: 4,
    ambientDesc: 'Starlight cascades over sheer alpine ridges where Solari and Lunari watch the heavens.',
  },
  ixtal: {
    id: 'ixtal',
    name: 'Ixtal',
    subtitle: 'Ixaocan Veil · Elemental Arcology',
    x: 66.5,
    y: 75.5,
    defaultBg: GENERATED_ART.sunlitPlains,
    accentHex: '#10b981',
    badgeText: 'JADE ARCOLOGY',
    entrySceneId: 'ixtal_arrival',
    revisitSceneId: 'ixtal_arrival',
    chapterRecommended: 4,
    ambientDesc: 'Emerald rainforest canopies conceal soaring jade pyramids humming with elemental axioms.',
  },
  bandle_city: {
    id: 'bandle_city',
    name: 'Bandle City',
    subtitle: 'Spirit Glade · Yordle Portal',
    x: 11.0,
    y: 22.0,
    defaultBg: GENERATED_ART.soloIronReturnLobby,
    accentHex: '#e879f9',
    badgeText: 'SPIRIT GLADE',
    entrySceneId: 'bandle_arrival',
    revisitSceneId: 'bandle_arrival',
    chapterRecommended: 2,
    ambientDesc: 'Glowing mushroom lanterns float over winding cobblestone paths in the hidden Yordle realm.',
  },
  icathia: {
    id: 'icathia',
    name: 'Icathia',
    subtitle: 'The Void Rift · Sunken Wastes',
    x: 51.0,
    y: 83.5,
    defaultBg: GENERATED_ART.shadowIsles,
    accentHex: '#c084fc',
    badgeText: 'VOID FRONTIER',
    entrySceneId: 'icathia_arrival',
    revisitSceneId: 'icathia_arrival',
    chapterRecommended: 6,
    ambientDesc: 'Violet fissures hum beneath shattered desert marble where reality thins toward the Void.',
  },
  howling_abyss: {
    id: 'howling_abyss',
    name: 'Howling Abyss',
    subtitle: 'True-Ice Chasm · Watchers’ Bridge',
    x: 22.5,
    y: 21.0,
    defaultBg: GENERATED_ART.freljordFrostlands,
    accentHex: '#60a5fa',
    badgeText: 'TRUE-ICE BRIDGE',
    entrySceneId: 'abyss_arrival',
    revisitSceneId: 'abyss_arrival',
    chapterRecommended: 5,
    ambientDesc: 'Bitter gales roar across the colossal frost-carved bridge suspended over a bottomless glacier trench.',
  },
};

export const SOLO_REGION_LIST: SoloRegionDef[] = [
  SOLO_REGIONS.piltover,
  SOLO_REGIONS.zaun,
  SOLO_REGIONS.bilgewater,
  SOLO_REGIONS.demacia,
  SOLO_REGIONS.freljord,
  SOLO_REGIONS.howling_abyss,
  SOLO_REGIONS.bandle_city,
  SOLO_REGIONS.ionia,
  SOLO_REGIONS.shurima,
  SOLO_REGIONS.targon,
  SOLO_REGIONS.ixtal,
  SOLO_REGIONS.icathia,
  SOLO_REGIONS.shadow_isles,
  SOLO_REGIONS.noxus,
];

export const SOLO_ENEMIES: Record<string, SoloEnemyTemplate> = {
  // --- STORY BOSSES (GRADUAL DIFFICULTY ESCALATION ACROSS CHAPTERS 2 -> 10) ---
  boss_zaun_inquisitor: {
    id: 'boss_zaun_inquisitor',
    name: 'Chem-Inquisitor Vexel',
    title: 'Chapter II Boss · Keeper of the Chem-Soul Anchor',
    regionId: 'zaun',
    tier: 'story_boss',
    difficultyLabel: 'Tier II · Tactical',
    hp: 185,
    ac: 15,
    magicResist: 15,
    attackBonus: 7,
    initMod: 2,
    damageDice: '1d12+4',
    specialName: 'Soul-Siphon Chem-Barrage',
    specialDice: '2d8+5',
    specialType: 'magic',
    specialCooldown: 3,
    specialAoe: true,
    abilities: [
      {
        id: 'vexel_chem_shield',
        name: 'Pressurized Chem-Aegis',
        kind: 'shield_buff',
        shieldAmount: 36,
        atkBuff: 1,
        acBuff: 1,
        cooldown: 4,
        description: 'Vents hardened chem-vapor for +36 Shield and +1 AC/ATK.',
      },
      {
        id: 'vexel_siphon',
        name: 'Corrosive Injector Drain',
        kind: 'drain_heal',
        damageDice: '1d12+3',
        damageType: 'magic',
        healAmount: 24,
        manaDrain: 4,
        cooldown: 3,
        description: 'Siphons vitality (+24 HP heal) and drains 4 Mana.',
      },
    ],
    enrageThresholdPct: 0.4,
    xpReward: 155,
    bpXpReward: 120,
    goldReward: 65,
    hexReward: 1,
    lootItemName: 'Zaun Chem-Filter Mask',
    lootBonusItems: ['Refillable Health Potion'],
    lootWeapon: {
      name: 'Vexel’s Chem-Arc Pike',
      category: 'Melee',
      damageDice: '1d10+1',
      damageType: 'Acid & Lightning',
      keyAbility: 'str',
      properties: 'Reach, Runestone-Tempered',
    },
    portraitTint: '#22c55e',
    sigil: '⚗️',
    taunt: '“The Sump bleeds freely—and every drop feeds the Iron Lord’s return!”',
    victorySceneId: 'zaun_runestone_claimed',
    grantsRunestoneId: 'rs_zaun',
  },
  boss_bilgewater_reaver: {
    id: 'boss_bilgewater_reaver',
    name: 'Captain Dread-Hull',
    title: 'Chapter III Boss · Drowned Warden of the Iron Chain',
    regionId: 'bilgewater',
    tier: 'story_boss',
    difficultyLabel: 'Tier II · Tactical',
    hp: 240,
    ac: 16,
    magicResist: 15,
    attackBonus: 8,
    initMod: 3,
    damageDice: '2d6+4',
    specialName: 'Abyssal Anchor Cleave',
    specialDice: '2d10+6',
    specialType: 'physical',
    specialCooldown: 3,
    specialAoe: true,
    abilities: [
      {
        id: 'dreadhull_barnacle',
        name: 'Barnacle Ironplate',
        kind: 'shield_buff',
        shieldAmount: 45,
        acBuff: 1,
        cooldown: 4,
        description: 'Encases hull armor in sea-iron (+45 Shield, +1 AC).',
      },
      {
        id: 'dreadhull_flurry',
        name: 'Cutlass & Hook Twin-Flurry',
        kind: 'multi_strike',
        damageDice: '1d10+3',
        damageType: 'physical',
        cooldown: 3,
        description: 'Strikes twice in one turn with separate d20 attack rolls.',
      },
    ],
    enrageThresholdPct: 0.45,
    xpReward: 185,
    bpXpReward: 145,
    goldReward: 85,
    silverReward: 35,
    lootItemName: 'Serpent-Blessed Spyglass',
    lootBonusItems: ['Bilgewater Powder Flask'],
    lootWeapon: {
      name: 'Tidebreaker Cutlass',
      category: 'Melee',
      damageDice: '1d10+2',
      damageType: 'Slashing',
      keyAbility: 'dex',
      properties: 'Finesse, Salt-Warded',
    },
    portraitTint: '#0ea5e9',
    sigil: '⚓',
    taunt: '“Pay the iron tithe, land-rat! Your soul belongs to the deep!”',
    victorySceneId: 'bilgewater_runestone_claimed',
    grantsRunestoneId: 'rs_bilgewater',
  },
  boss_freljord_shaman: {
    id: 'boss_freljord_shaman',
    name: 'Kragor the Iron-Bound',
    title: 'Chapter V Boss · Frost-Touched Revenant Berserker',
    regionId: 'freljord',
    tier: 'story_boss',
    difficultyLabel: 'Tier III · Dangerous',
    hp: 310,
    ac: 17,
    magicResist: 15,
    attackBonus: 9,
    initMod: 3,
    damageDice: '2d8+5',
    specialName: 'Glacial Shatter-Slam',
    specialDice: '3d8+6',
    specialType: 'physical',
    specialCooldown: 2,
    specialAoe: true,
    abilities: [
      {
        id: 'kragor_ice_plate',
        name: 'True-Ice Berserker Carapace',
        kind: 'shield_buff',
        shieldAmount: 55,
        atkBuff: 2,
        cooldown: 4,
        description: 'Channels glacial iron for +55 Shield and +2 ATK.',
      },
      {
        id: 'kragor_frost_rend',
        name: 'Rime-Cleaver Debilitate',
        kind: 'debuff_strike',
        damageDice: '2d8+4',
        damageType: 'physical',
        cooldown: 3,
        description: 'Chilling axe blow that inflicts Disadvantage for 2 rounds.',
      },
    ],
    enrageThresholdPct: 0.45,
    xpReward: 220,
    bpXpReward: 170,
    goldReward: 105,
    hexReward: 1,
    lootItemName: 'True-Ice Hearth Cloak',
    lootBonusItems: ['Refillable Health Potion'],
    portraitTint: '#38bdf8',
    sigil: '❄️',
    taunt: '“Cold iron outlasts warm flesh! Kneel before the winter of Mitna Rachnun!”',
    victorySceneId: 'freljord_runestone_claimed',
    grantsRunestoneId: 'rs_freljord',
  },
  boss_ionia_wraith: {
    id: 'boss_ionia_wraith',
    name: 'Ochnun Veil-Ripper',
    title: 'Chapter VI Boss · Spirit-Devouring Iron Specter',
    regionId: 'ionia',
    tier: 'story_boss',
    difficultyLabel: 'Tier IV · Deadly',
    requiresAlliesTier: 'late_game',
    hp: 385,
    ac: 17,
    magicResist: 18,
    attackBonus: 10,
    initMod: 4,
    damageDice: '2d10+5',
    specialName: 'Soul-Rend Blossom Tempest',
    specialDice: '3d10+6',
    specialType: 'magic',
    specialCooldown: 2,
    specialAoe: true,
    abilities: [
      {
        id: 'veil_phase',
        name: 'Spirit-Veil Phasing',
        kind: 'shield_buff',
        shieldAmount: 65,
        acBuff: 2,
        cooldown: 4,
        description: 'Phases half into the spirit realm (+65 Shield, +2 AC).',
      },
      {
        id: 'veil_siphon',
        name: 'Petal-Soul Devour',
        kind: 'drain_heal',
        damageDice: '2d10+4',
        damageType: 'magic',
        healAmount: 38,
        manaDrain: 6,
        cooldown: 3,
        description: 'Rips spirit energy (+38 HP heal, -6 Mana).',
      },
      {
        id: 'veil_shred',
        name: 'Phantom Twin-Scythes',
        kind: 'multi_strike',
        damageDice: '2d6+4',
        damageType: 'magic',
        cooldown: 3,
        description: 'Unleashes two spectral slashes across the party.',
      },
    ],
    enrageThresholdPct: 0.45,
    xpReward: 255,
    bpXpReward: 195,
    goldReward: 120,
    hexReward: 2,
    lootItemName: 'Spirit-Blossom Charm',
    lootBonusItems: ['Mana Tonic Vial'],
    lootWeapon: {
      name: 'Kinkou Moon-Steel Blade',
      category: 'Melee',
      damageDice: '2d6+2',
      damageType: 'Radiant Slashing',
      keyAbility: 'dex',
      properties: 'Finesse, Spirit-Attuned',
    },
    portraitTint: '#c084fc',
    sigil: '🌸',
    taunt: '“The spirits scream as we hammer them into bricks for the Lord’s citadel!”',
    victorySceneId: 'ionia_runestone_claimed',
    grantsRunestoneId: 'rs_ionia',
  },
  boss_shadow_knight: {
    id: 'boss_shadow_knight',
    name: 'Dread-Knight Malvorn',
    title: 'Chapter VII Boss · Oathbreaker of the Black Mist Anchor',
    regionId: 'shadow_isles',
    tier: 'story_boss',
    difficultyLabel: 'Tier IV · Deadly',
    requiresAlliesTier: 'late_game',
    hp: 455,
    ac: 18,
    magicResist: 17,
    attackBonus: 11,
    initMod: 4,
    damageDice: '2d12+6',
    specialName: 'Death’s Grasp Eruption',
    specialDice: '3d10+7',
    specialType: 'true',
    specialCooldown: 2,
    specialAoe: true,
    abilities: [
      {
        id: 'malvorn_mist_aegis',
        name: 'Black Mist Bulwark',
        kind: 'shield_buff',
        shieldAmount: 75,
        acBuff: 2,
        atkBuff: 1,
        cooldown: 4,
        description: 'Hardens Black Mist armor (+75 Shield, +2 AC, +1 ATK).',
      },
      {
        id: 'malvorn_harvest',
        name: 'Oathbreaker Soul Harvest',
        kind: 'drain_heal',
        damageDice: '2d10+5',
        damageType: 'true',
        healAmount: 42,
        manaDrain: 6,
        cooldown: 3,
        description: 'True Damage drain that restores +42 HP and saps 6 Mana.',
      },
      {
        id: 'malvorn_cleave',
        name: 'Ruined Greatsword Twin-Swing',
        kind: 'multi_strike',
        damageDice: '2d8+5',
        damageType: 'physical',
        cooldown: 3,
        description: 'Two heavy greatsword strikes in a single turn.',
      },
    ],
    enrageThresholdPct: 0.5,
    xpReward: 300,
    bpXpReward: 230,
    goldReward: 150,
    hexReward: 2,
    lootItemName: 'Helian Lantern Shard',
    lootBonusItems: ['Refillable Health Potion', 'Bottled Mist Essence'],
    portraitTint: '#14b8a6',
    sigil: '💀',
    taunt: '“Five anchors forged in blood. Even one standing is enough to crack the sky!”',
    victorySceneId: 'shadow_runestone_claimed',
    grantsRunestoneId: 'rs_shadow_isles',
  },
  boss_mordekaiser_herald: {
    id: 'boss_mordekaiser_herald',
    name: 'Vornak, Aspect of the Iron Revenant',
    title: 'Chapter X · Vessel of Mordekaiser · Final Boss',
    regionId: 'noxus',
    tier: 'finale',
    difficultyLabel: 'Mythic Boss',
    requiresAlliesTier: 'final_boss',
    hp: 720,
    ac: 19,
    magicResist: 18,
    attackBonus: 12,
    initMod: 5,
    damageDice: '3d8+7',
    specialName: 'Obliterate — Nightfall Echo',
    specialDice: '4d10+9',
    specialType: 'true',
    specialCooldown: 2,
    specialAoe: true,
    abilities: [
      {
        id: 'vornak_indestructible',
        name: 'Indestructible — Iron Citadel Shield',
        kind: 'shield_buff',
        shieldAmount: 95,
        acBuff: 2,
        atkBuff: 2,
        cooldown: 4,
        description: 'Forges an indestructible spectral shield (+95 Shield, +2 AC/ATK).',
      },
      {
        id: 'vornak_realm_siphon',
        name: 'Realm of Death Siphon',
        kind: 'drain_heal',
        damageDice: '3d8+6',
        damageType: 'true',
        healAmount: 55,
        manaDrain: 8,
        cooldown: 3,
        description: 'True Damage soul-pull (+55 HP heal, -8 Mana, inflicts Disadvantage).',
      },
      {
        id: 'vornak_mace_flurry',
        name: 'Nightfall Twin-Shatter',
        kind: 'multi_strike',
        damageDice: '2d10+6',
        damageType: 'physical',
        cooldown: 3,
        description: 'Crushes two targets in one turn with separate d20 rolls.',
      },
    ],
    enrageThresholdPct: 0.55,
    xpReward: 480,
    bpXpReward: 380,
    goldReward: 320,
    hexReward: 4,
    lootItemName: 'Crown-Shard of Mitna Rachnun',
    lootBonusItems: ['Refined Hextech Crystal Core', 'Refillable Health Potion'],
    lootWeapon: {
      name: 'Nightfall Echo Greathammer',
      category: 'Melee',
      damageDice: '2d8+3',
      damageType: 'Spectral Necrotic',
      keyAbility: 'str',
      properties: 'Heavy, Relic, Banishes Wraiths',
    },
    portraitTint: '#10b981',
    sigil: '👑',
    taunt: '“DESTINY. DOMINATION. DECEIT. All realms return to iron!”',
    victorySceneId: 'noxus_finale_victory',
    grantsFlag: 'defeated_iron_herald',
  },

  // --- STANDALONE SOLO BATTLE ARENA ENCOUNTERS (SCALED TIER I -> TIER IV) ---
  arena_sump_scavenger: {
    id: 'arena_sump_scavenger',
    name: 'Zaun Chem-Hound Pack',
    title: 'Tier I · Skirmish Contract',
    regionId: 'zaun',
    tier: 'skirmish',
    difficultyLabel: 'Tier I · Skirmish',
    hp: 95,
    ac: 14,
    magicResist: 12,
    attackBonus: 5,
    initMod: 3,
    damageDice: '1d8+3',
    specialName: 'Corrosive Fang Rush',
    specialDice: '2d6+3',
    specialType: 'physical',
    specialCooldown: 3,
    xpReward: 65,
    bpXpReward: 55,
    goldReward: 35,
    silverReward: 15,
    lootItemName: 'Chem-Treated Leather Scrap',
    lootBonusItems: ['Refillable Health Potion'],
    portraitTint: '#22c55e',
    sigil: '🐺',
    taunt: 'Snarling chem-augmented hounds circle the rusted catwalk!',
  },
  arena_dock_corsair: {
    id: 'arena_dock_corsair',
    name: 'Red-Fin Cutthroat Duelist',
    title: 'Tier I · Bilgewater Bounty',
    regionId: 'bilgewater',
    tier: 'skirmish',
    difficultyLabel: 'Tier I · Skirmish',
    hp: 125,
    ac: 14,
    magicResist: 13,
    attackBonus: 6,
    initMod: 3,
    damageDice: '1d10+3',
    specialName: 'Powder-Keg Flintlock',
    specialDice: '2d8+3',
    specialType: 'physical',
    specialCooldown: 3,
    specialAoe: true,
    xpReward: 85,
    bpXpReward: 70,
    goldReward: 48,
    silverReward: 25,
    lootItemName: 'Bilgewater Powder Flask',
    portraitTint: '#f59e0b',
    sigil: '🗡️',
    taunt: '“Hand over your Gold Gears or feed the jaull-fish!”',
  },
  arena_iron_acolyte: {
    id: 'arena_iron_acolyte',
    name: 'Iron Revenant Soul-Mender',
    title: 'Tier II · Cult Ambush Hunt',
    regionId: 'noxus',
    tier: 'hunt',
    difficultyLabel: 'Tier II · Tactical',
    hp: 175,
    ac: 15,
    magicResist: 15,
    attackBonus: 7,
    initMod: 2,
    damageDice: '1d10+4',
    specialName: 'Ochnun Soul-Bolt Volley',
    specialDice: '2d8+5',
    specialType: 'magic',
    specialCooldown: 2,
    specialAoe: true,
    enrageThresholdPct: 0.35,
    xpReward: 120,
    bpXpReward: 95,
    goldReward: 72,
    hexReward: 1,
    lootItemName: 'Ochnun Iron Talisman',
    lootBonusItems: ['Mana Tonic Vial'],
    portraitTint: '#10b981',
    sigil: '🔮',
    taunt: '“Your spirit will make fine mortar for the Bastion!”',
  },
  arena_frost_stalker: {
    id: 'arena_frost_stalker',
    name: 'Howling Abyss Drüvask Alpha',
    title: 'Tier III · Freljord Great Hunt',
    regionId: 'freljord',
    tier: 'hunt',
    difficultyLabel: 'Tier III · Dangerous',
    hp: 235,
    ac: 16,
    magicResist: 14,
    attackBonus: 8,
    initMod: 2,
    damageDice: '2d8+4',
    specialName: 'Avalanche Gore Trample',
    specialDice: '3d8+4',
    specialType: 'physical',
    specialCooldown: 2,
    specialAoe: true,
    enrageThresholdPct: 0.4,
    xpReward: 155,
    bpXpReward: 125,
    goldReward: 95,
    lootItemName: 'Frost-Hide Pelts',
    lootBonusItems: ['Refillable Health Potion'],
    portraitTint: '#38bdf8',
    sigil: '🐗',
    taunt: 'The massive tusked alpha charges through sheets of sleet!',
  },
  arena_mist_warden: {
    id: 'arena_mist_warden',
    name: 'Warden of the Shattered Vault',
    title: 'Tier IV · Champion Trial Boss',
    regionId: 'shadow_isles',
    tier: 'boss',
    difficultyLabel: 'Tier IV · Deadly',
    requiresAlliesTier: 'late_game',
    hp: 415,
    ac: 18,
    magicResist: 17,
    attackBonus: 10,
    initMod: 4,
    damageDice: '2d10+6',
    specialName: 'Soul-Lantern Flay Storm',
    specialDice: '3d10+6',
    specialType: 'true',
    specialCooldown: 2,
    specialAoe: true,
    abilities: [
      {
        id: 'warden_lantern_shield',
        name: 'Soul-Cage Lantern Barrier',
        kind: 'shield_buff',
        shieldAmount: 65,
        acBuff: 2,
        cooldown: 4,
        description: 'Draws captive souls into a +65 Shield (+2 AC).',
      },
      {
        id: 'warden_chain_drain',
        name: 'Spectral Chain Siphon',
        kind: 'drain_heal',
        damageDice: '2d8+5',
        damageType: 'true',
        healAmount: 36,
        manaDrain: 6,
        cooldown: 3,
        description: 'Whips spectral chains (+36 HP heal, -6 Mana).',
      },
    ],
    enrageThresholdPct: 0.45,
    xpReward: 240,
    bpXpReward: 190,
    goldReward: 145,
    hexReward: 2,
    lootItemName: 'Refined Hextech Crystal Core',
    lootBonusItems: ['Refillable Health Potion'],
    lootWeapon: {
      name: 'Sentinel Relic Revolver',
      category: 'Ranged',
      damageDice: '2d6+2',
      damageType: 'Radiant Piercing',
      keyAbility: 'dex',
      properties: 'Light, Relic-Stone, Anti-Undead',
    },
    portraitTint: '#14b8a6',
    sigil: '⛓️',
    taunt: '“Step into the lantern’s glow and prove your mettle, champion!”',
  },

  // --- ROAD AMBUSH ENEMIES (REGION-APPROPRIATE OVERWORLD INTERCEPTIONS) ---
  road_ambush_piltover: {
    id: 'road_ambush_piltover',
    name: 'Rogue Hextech Rail-Raider',
    title: 'Road Ambush · Piltover Sky-Bridge',
    regionId: 'piltover',
    tier: 'skirmish',
    difficultyLabel: 'Tier I · Skirmish',
    hp: 120,
    ac: 14,
    magicResist: 13,
    attackBonus: 6,
    initMod: 3,
    damageDice: '1d10+2',
    specialName: 'Overcharged Arc-Shot',
    specialDice: '2d8+3',
    specialType: 'magic',
    specialCooldown: 3,
    xpReward: 70,
    bpXpReward: 55,
    goldReward: 42,
    hexReward: 1,
    lootItemName: 'Salvaged Hextech Capacitor',
    portraitTint: '#38bdf8',
    sigil: '⚡',
    taunt: '“Drop the cargo crate, traveler—these hex-cells belong to the syndicate!”',
  },
  road_ambush_zaun: {
    id: 'road_ambush_zaun',
    name: 'Shimmer-Crazed Sump Ambushers',
    title: 'Road Ambush · Zaun Undercity Pipes',
    regionId: 'zaun',
    tier: 'skirmish',
    difficultyLabel: 'Tier II · Tactical',
    hp: 145,
    ac: 15,
    magicResist: 13,
    attackBonus: 7,
    initMod: 3,
    damageDice: '1d10+3',
    specialName: 'Volatile Chem-Spill',
    specialDice: '2d8+4',
    specialType: 'magic',
    specialCooldown: 3,
    specialAoe: true,
    xpReward: 82,
    bpXpReward: 65,
    goldReward: 46,
    lootItemName: 'Unrefined Shimmer Vial',
    portraitTint: '#22c55e',
    sigil: '☣️',
    taunt: 'Glowing green eyes flash in the smog as chem-blades scrape the iron grating!',
  },
  road_ambush_bilgewater: {
    id: 'road_ambush_bilgewater',
    name: 'Black-Tide Boarding Cutthroats',
    title: 'Road Ambush · Serpent Sea Strait',
    regionId: 'bilgewater',
    tier: 'skirmish',
    difficultyLabel: 'Tier II · Tactical',
    hp: 140,
    ac: 15,
    magicResist: 12,
    attackBonus: 6,
    initMod: 3,
    damageDice: '1d10+3',
    specialName: 'Broadside Grapeshot',
    specialDice: '2d8+3',
    specialType: 'physical',
    specialCooldown: 3,
    specialAoe: true,
    xpReward: 95,
    bpXpReward: 75,
    goldReward: 55,
    silverReward: 20,
    lootItemName: 'Serpent-Coin Pouch',
    portraitTint: '#0ea5e9',
    sigil: '🏴‍☠️',
    taunt: 'Grappling hooks slam into the gunwale as corsairs swing across the mist!',
  },
  road_ambush_freljord: {
    id: 'road_ambush_freljord',
    name: 'Winter’s Claw Ice-Stalker',
    title: 'Road Ambush · Howling Glacier Pass',
    regionId: 'freljord',
    tier: 'hunt',
    difficultyLabel: 'Tier II · Tactical',
    hp: 175,
    ac: 15,
    magicResist: 13,
    attackBonus: 7,
    initMod: 3,
    damageDice: '1d12+3',
    specialName: 'Glacial Shatter Leap',
    specialDice: '2d8+4',
    specialType: 'physical',
    specialCooldown: 2,
    specialAoe: true,
    xpReward: 115,
    bpXpReward: 90,
    goldReward: 62,
    lootItemName: 'True-Ice Splinter',
    portraitTint: '#60a5fa',
    sigil: '❄️',
    taunt: 'A snowdrift erupts into howling fur and frost-bitten steel!',
  },
  road_ambush_demacia: {
    id: 'road_ambush_demacia',
    name: 'Rogue Mageseeker Interceptor',
    title: 'Road Ambush · Silvermere King’s Road',
    regionId: 'demacia',
    tier: 'hunt',
    difficultyLabel: 'Tier II · Tactical',
    hp: 160,
    ac: 16,
    magicResist: 16,
    attackBonus: 7,
    initMod: 2,
    damageDice: '1d10+3',
    specialName: 'Petricite Chain-Bind',
    specialDice: '2d8+3',
    specialType: 'physical',
    specialCooldown: 3,
    xpReward: 108,
    bpXpReward: 85,
    goldReward: 65,
    lootItemName: 'Petricite Ward-Shackle',
    portraitTint: '#f59e0b',
    sigil: '🛡️',
    taunt: '“Halt! By decree of the outer patrol, surrender all arcane relics at once!”',
  },
  road_ambush_ionia: {
    id: 'road_ambush_ionia',
    name: 'Shadow-Order Dusk Assassin',
    title: 'Road Ambush · Mist-Blossom Trail',
    regionId: 'ionia',
    tier: 'hunt',
    difficultyLabel: 'Tier III · Dangerous',
    hp: 185,
    ac: 16,
    magicResist: 14,
    attackBonus: 8,
    initMod: 5,
    damageDice: '2d6+4',
    specialName: 'Living Shadow Slash',
    specialDice: '3d6+4',
    specialType: 'physical',
    specialCooldown: 2,
    specialAoe: true,
    xpReward: 125,
    bpXpReward: 95,
    goldReward: 70,
    lootItemName: 'Shadow-Silk Throwing Knife',
    portraitTint: '#c084fc',
    sigil: '🌑',
    taunt: 'Your own shadow detaches from the bamboo path and lunges with twin shurikens!',
  },
  road_ambush_shadow_isles: {
    id: 'road_ambush_shadow_isles',
    name: 'Harrowing Wraith Reaver',
    title: 'Road Ambush · Black Mist Crossing',
    regionId: 'shadow_isles',
    tier: 'hunt',
    difficultyLabel: 'Tier III · Dangerous',
    hp: 245,
    ac: 16,
    magicResist: 17,
    attackBonus: 9,
    initMod: 4,
    damageDice: '2d8+5',
    specialName: 'Spectral Soul-Scythe',
    specialDice: '3d8+5',
    specialType: 'true',
    specialCooldown: 2,
    specialAoe: true,
    enrageThresholdPct: 0.4,
    xpReward: 145,
    bpXpReward: 115,
    goldReward: 85,
    hexReward: 1,
    lootItemName: 'Bottled Mist Essence',
    portraitTint: '#14b8a6',
    sigil: '👻',
    taunt: 'Emerald fog coils around your boots as spectral hooves thunder out of the dark!',
  },
  road_ambush_noxus: {
    id: 'road_ambush_noxus',
    name: 'Trifarian Crimson Outrider',
    title: 'Road Ambush · Noxian War-Road',
    regionId: 'noxus',
    tier: 'hunt',
    difficultyLabel: 'Tier IV · Deadly',
    requiresAlliesTier: 'late_game',
    hp: 295,
    ac: 17,
    magicResist: 15,
    attackBonus: 10,
    initMod: 4,
    damageDice: '2d10+5',
    specialName: 'Crimson Guillotine Charge',
    specialDice: '3d10+5',
    specialType: 'physical',
    specialCooldown: 2,
    specialAoe: true,
    enrageThresholdPct: 0.45,
    xpReward: 155,
    bpXpReward: 120,
    goldReward: 90,
    lootItemName: 'Noxian War-Band Insignia',
    portraitTint: '#ef4444',
    sigil: '⚔️',
    taunt: '“Only the strong walk the road to the Bastion—prove your strength in blood!”',
  },
  road_ambush_shurima: {
    id: 'road_ambush_shurima',
    name: 'Xer’Sai Dune-Burrower',
    title: 'Road Ambush · Shuriman Great Sai',
    regionId: 'shurima',
    tier: 'hunt',
    difficultyLabel: 'Tier II · Tactical',
    hp: 165,
    ac: 15,
    magicResist: 13,
    attackBonus: 7,
    initMod: 3,
    damageDice: '1d12+3',
    specialName: 'Sand-Rupture Lunge',
    specialDice: '2d8+4',
    specialType: 'physical',
    specialCooldown: 2,
    specialAoe: true,
    xpReward: 115,
    bpXpReward: 90,
    goldReward: 68,
    lootItemName: 'Sun-Glass Chitin Shard',
    portraitTint: '#f59e0b',
    sigil: '🦂',
    taunt: 'The desert crust shatters beneath your boots as a chitinous sand-predator erupts skyward!',
  },
  road_ambush_targon: {
    id: 'road_ambush_targon',
    name: 'Star-Forged Sentinel',
    title: 'Road Ambush · Targonian Switchbacks',
    regionId: 'targon',
    tier: 'hunt',
    difficultyLabel: 'Tier III · Dangerous',
    hp: 195,
    ac: 16,
    magicResist: 16,
    attackBonus: 8,
    initMod: 3,
    damageDice: '2d6+4',
    specialName: 'Solar Flare Cleave',
    specialDice: '3d6+4',
    specialType: 'magic',
    specialCooldown: 2,
    specialAoe: true,
    xpReward: 135,
    bpXpReward: 105,
    goldReward: 76,
    hexReward: 1,
    lootItemName: 'Targonian Star-Dust Vial',
    portraitTint: '#a78bfa',
    sigil: '✨',
    taunt: '“None ascend Mount Targon untested! Show the heavens your resolve!”',
  },
  road_ambush_ixtal: {
    id: 'road_ambush_ixtal',
    name: 'Jade Canopy Stalker',
    title: 'Road Ambush · Ixtali Rainforest',
    regionId: 'ixtal',
    tier: 'hunt',
    difficultyLabel: 'Tier III · Dangerous',
    hp: 185,
    ac: 15,
    magicResist: 14,
    attackBonus: 8,
    initMod: 4,
    damageDice: '2d6+4',
    specialName: 'Axiom Vine-Snare',
    specialDice: '2d8+4',
    specialType: 'magic',
    specialCooldown: 2,
    specialAoe: true,
    xpReward: 130,
    bpXpReward: 100,
    goldReward: 74,
    lootItemName: 'Polished Ixtali Jade Core',
    portraitTint: '#10b981',
    sigil: '🌿',
    taunt: '“Outsiders are forbidden beyond the green wall—yield to the jungle!”',
  },
  road_ambush_bandle_city: {
    id: 'road_ambush_bandle_city',
    name: 'Bramble-Back Boggart',
    title: 'Road Ambush · Bandlewood Glade',
    regionId: 'bandle_city',
    tier: 'skirmish',
    difficultyLabel: 'Tier I · Skirmish',
    hp: 112,
    ac: 14,
    magicResist: 15,
    attackBonus: 5,
    initMod: 3,
    damageDice: '1d8+3',
    specialName: 'Spore-Cap Tantrum',
    specialDice: '2d6+3',
    specialType: 'magic',
    specialCooldown: 3,
    specialAoe: true,
    xpReward: 88,
    bpXpReward: 70,
    goldReward: 55,
    lootItemName: 'Glowing Bandle Truffle',
    portraitTint: '#e879f9',
    sigil: '🍄',
    taunt: '“Hey! Nobody crosses the mushroom bridge without paying the shiny-button toll!”',
  },
  road_ambush_icathia: {
    id: 'road_ambush_icathia',
    name: 'Void-Touched Rift-Hound',
    title: 'Road Ambush · Sunken Icathia',
    regionId: 'icathia',
    tier: 'hunt',
    difficultyLabel: 'Tier IV · Deadly',
    hp: 235,
    ac: 16,
    magicResist: 17,
    attackBonus: 9,
    initMod: 4,
    damageDice: '2d8+5',
    specialName: 'Null-Spire Spit',
    specialDice: '3d8+5',
    specialType: 'true',
    specialCooldown: 2,
    specialAoe: true,
    enrageThresholdPct: 0.4,
    xpReward: 160,
    bpXpReward: 125,
    goldReward: 95,
    hexReward: 2,
    lootItemName: 'Stabilized Void Carapace',
    portraitTint: '#c084fc',
    sigil: '👁️',
    taunt: 'A chorus of jagged purple mandibles clicks out of a hovering tear in empty air!',
  },
  road_ambush_howling_abyss: {
    id: 'road_ambush_howling_abyss',
    name: 'Frostguard Bridge-Reaver',
    title: 'Road Ambush · Watchers’ Span',
    regionId: 'howling_abyss',
    tier: 'hunt',
    difficultyLabel: 'Tier III · Dangerous',
    hp: 210,
    ac: 16,
    magicResist: 15,
    attackBonus: 8,
    initMod: 3,
    damageDice: '2d8+4',
    specialName: 'Black-Ice Shatter',
    specialDice: '3d8+3',
    specialType: 'magic',
    specialCooldown: 2,
    specialAoe: true,
    xpReward: 145,
    bpXpReward: 115,
    goldReward: 84,
    lootItemName: 'True-Ice Splinter',
    portraitTint: '#60a5fa',
    sigil: '🧊',
    taunt: '“The Ice Witch permits no trespassers over the Watchers’ sleep!”',
  },
  ...SOLO_OPEN_WORLD_ENEMIES,
};

export const SOLO_ROAD_AMBUSH_ENEMIES: Record<SoloRegionId, SoloEnemyTemplate> = {
  piltover: SOLO_ENEMIES.road_ambush_piltover,
  zaun: SOLO_ENEMIES.road_ambush_zaun,
  bilgewater: SOLO_ENEMIES.road_ambush_bilgewater,
  freljord: SOLO_ENEMIES.road_ambush_freljord,
  demacia: SOLO_ENEMIES.road_ambush_demacia,
  ionia: SOLO_ENEMIES.road_ambush_ionia,
  shadow_isles: SOLO_ENEMIES.road_ambush_shadow_isles,
  noxus: SOLO_ENEMIES.road_ambush_noxus,
  shurima: SOLO_ENEMIES.road_ambush_shurima,
  targon: SOLO_ENEMIES.road_ambush_targon,
  ixtal: SOLO_ENEMIES.road_ambush_ixtal,
  bandle_city: SOLO_ENEMIES.road_ambush_bandle_city,
  icathia: SOLO_ENEMIES.road_ambush_icathia,
  howling_abyss: SOLO_ENEMIES.road_ambush_howling_abyss,
};

export const ARENA_STANDALONE_ENEMIES: SoloEnemyTemplate[] = [
  SOLO_ENEMIES.arena_sump_scavenger,
  SOLO_ENEMIES.arena_dock_corsair,
  SOLO_ENEMIES.arena_iron_acolyte,
  SOLO_ENEMIES.arena_frost_stalker,
  SOLO_ENEMIES.arena_mist_warden,
];

// =============================================================================
// CAMPAIGN 1: "THE IRON RETURN (THE 5 RUNESTONES)" — FULL MULTI-CHAPTER SCRIPT
// =============================================================================

export const SOLO_STORY_SCENES: Record<string, SoloStoryScene> = {
  // ---------------- PILTOVER (PROLOGUE & CAMPAIGN HUB) ----------------
  piltover_intro: {
    id: 'piltover_intro',
    regionId: 'piltover',
    chapter: 1,
    title: 'Chapter I · The Iron Pulse Beneath the Vault',
    locationLabel: 'Piltover Academy · Restricted Archive',
    npcId: 'archivist_seren',
    mood: 'mystery',
    text:
      'High Archivist Seren Valen slams an obsidian astrolabe onto the brass lectern. Five jagged teal lines bleed across the holo-map of Runeterra, all converging on the Immortal Bastion in Noxus. "Three nights ago, every Ochnun ward in our vault shattered at once," she whispers. "A secret cult—the Order of the Iron Revenant—has planted five corrupted Runestones called Soul Anchors across Zaun, Bilgewater, Freljord, Ionia, and the Shadow Isles. If they complete the resonance, Mordekaiser will drag his iron realm straight back into the living world."',
    choices: [
      {
        id: 'piltover_study_astrolabe',
        label: 'Inspect the Ochnun astrolabe runes yourself',
        sublabel: 'Uncover a hidden weakness in the anchors',
        tone: 'teal',
        skillCheck: { skillKey: 'runeLore', skillLabel: 'Rune-Lore', ability: 'int', dc: 12 },
        nextSceneId: 'piltover_astrolabe_success',
        failSceneId: 'piltover_astrolabe_fail',
        setFlags: { learned_anchor_frequency: true, started_iron_return: true },
        failSetFlags: { started_iron_return: true },
        trustDelta: { archivist_seren: 2 },
        addClue: 'Ochnun Frequency: Striking a Soul Anchor with calibrated resonance weakens its guardian.',
        reward: { xp: 45, bpXp: 40, goldGears: 20 },
      },
      {
        id: 'piltover_demand_supplies',
        label: '"If I am hunting five cursed anchors alone, fund my kit."',
        sublabel: 'Negotiate Piltover Academy expedition pay',
        tone: 'gold',
        skillCheck: { skillKey: 'charm', skillLabel: 'Charm', ability: 'cha', dc: 11 },
        nextSceneId: 'piltover_funded_success',
        failSceneId: 'piltover_funded_fail',
        setFlags: { academy_stipend: true, started_iron_return: true },
        failSetFlags: { started_iron_return: true },
        trustDelta: { archivist_seren: 1 },
        reward: { xp: 35, bpXp: 35, goldGears: 45, itemName: 'Refillable Health Potion' },
      },
      {
        id: 'piltover_accept_oath',
        label: 'Swear to shatter all five Runestones before the sky breaks',
        sublabel: 'Earn Seren’s immediate trust & Resonance Compass',
        tone: 'emerald',
        nextSceneId: 'piltover_compass_granted',
        setFlags: { swore_piltover_oath: true, started_iron_return: true },
        trustDelta: { archivist_seren: 2 },
        addClue: 'First Signal: The closest Soul Anchor pulses directly below in the Zaun Sumps.',
        reward: { xp: 40, bpXp: 40, itemName: 'Hextech Resonance Compass' },
      },
    ],
  },
  piltover_astrolabe_success: {
    id: 'piltover_astrolabe_success',
    regionId: 'piltover',
    chapter: 1,
    title: 'Resonance Decoded',
    locationLabel: 'Piltover Academy · Restricted Archive',
    npcId: 'archivist_seren',
    mood: 'triumph',
    text:
      'Your fingers trace the brass rings—and click into a counter-harmonic frequency! Seren gasps as the teal veins recoil. "Brilliant! You found the fault-line in the Ochnun script. Take my Hextech Resonance Compass—start directly beneath us in Zaun, or sail to Bilgewater, Demacia, the Freljord, Ionia, and the Shadow Isles in any order you choose. Every anchor you shatter strips power from the Bastion in Noxus!"',
    choices: [
      {
        id: 'piltover_descend_zaun',
        label: 'Ride the Hex-Hydraulic Lift straight down into Zaun',
        sublabel: 'Travel to Zaun (Runestone I)',
        tone: 'emerald',
        travelToRegion: 'zaun',
      },
      {
        id: 'piltover_open_hub',
        label: 'Stay in Piltover to review leads & choose your own route',
        tone: 'teal',
        nextSceneId: 'piltover_hub',
      },
    ],
  },
  piltover_astrolabe_fail: {
    id: 'piltover_astrolabe_fail',
    regionId: 'piltover',
    chapter: 1,
    title: 'Arcane Feedback',
    locationLabel: 'Piltover Academy · Restricted Archive',
    npcId: 'archivist_seren',
    mood: 'danger',
    text:
      'A jagged green spark arcs from the obsidian ring, stinging your knuckles before Seren slams the brass shutter closed. "Careful—Mordekaiser’s old tongue bites back! Still, the compass is locked on. Descend to Zaun first for the nearest anchor, or chart your own course across the World Map above."',
    choices: [
      {
        id: 'piltover_fail_zaun',
        label: 'Descend into the Zaun Sumps',
        tone: 'emerald',
        travelToRegion: 'zaun',
      },
      {
        id: 'piltover_fail_hub',
        label: 'Consult the Archive Hub',
        tone: 'teal',
        nextSceneId: 'piltover_hub',
      },
    ],
  },
  piltover_funded_success: {
    id: 'piltover_funded_success',
    regionId: 'piltover',
    chapter: 1,
    title: 'Academy War-Chest',
    locationLabel: 'Piltover Academy · Restricted Archive',
    npcId: 'archivist_seren',
    mood: 'triumph',
    text:
      'Seren arches a brow, then unlocks a velvet-lined strongbox. "Fair enough. Gold Gears, a fresh health vial, and the Resonance Compass. Do not make the Council regret backing you. The nearest Soul Anchor is humming right beneath the Promenade in Zaun."',
    choices: [
      {
        id: 'piltover_fund_zaun',
        label: 'Take the lift down into Zaun (Runestone I)',
        tone: 'emerald',
        travelToRegion: 'zaun',
      },
      {
        id: 'piltover_fund_hub',
        label: 'Review the campaign dossier in Piltover',
        tone: 'teal',
        nextSceneId: 'piltover_hub',
      },
    ],
  },
  piltover_funded_fail: {
    id: 'piltover_funded_fail',
    regionId: 'piltover',
    chapter: 1,
    title: 'Tightened Purse Strings',
    locationLabel: 'Piltover Academy · Restricted Archive',
    npcId: 'archivist_seren',
    mood: 'mystery',
    text:
      '"The Council auditors already watch my every gear," Seren sighs, sliding only the Resonance Compass across the table. "Bring me proof of shattered Runestones and I will personally clear bounty payouts from the vault. Start in Zaun or check the World Map."',
    choices: [
      {
        id: 'piltover_ff_zaun',
        label: 'Head down into Zaun',
        tone: 'emerald',
        travelToRegion: 'zaun',
      },
      {
        id: 'piltover_ff_hub',
        label: 'Stay at the Archive Hub',
        tone: 'teal',
        nextSceneId: 'piltover_hub',
      },
    ],
  },
  piltover_compass_granted: {
    id: 'piltover_compass_granted',
    regionId: 'piltover',
    chapter: 1,
    title: 'The Warden’s Compass',
    locationLabel: 'Piltover Academy · Restricted Archive',
    npcId: 'archivist_seren',
    mood: 'alliance',
    text:
      'Seren clasps your forearm in quiet gratitude and hands you a gleaming Hextech Resonance Compass. "Five Soul Anchors—Zaun, Bilgewater, Freljord, Ionia, and the Shadow Isles. You may also seek allies in Demacia before assaulting the Immortal Bastion in Noxus. Click any region on the World Map above to travel!"',
    choices: [
      {
        id: 'piltover_oath_zaun',
        label: 'Begin the hunt in Zaun (Runestone I)',
        tone: 'emerald',
        travelToRegion: 'zaun',
      },
      {
        id: 'piltover_oath_demacia',
        label: 'Ride west to Demacia for Petricite wards first',
        tone: 'gold',
        travelToRegion: 'demacia',
      },
    ],
  },
  piltover_hub: {
    id: 'piltover_hub',
    regionId: 'piltover',
    chapter: 2,
    title: 'Piltover War Room · Archive Briefing',
    locationLabel: 'Piltover Academy · Astrolabe Chamber',
    npcId: 'archivist_seren',
    mood: 'alliance',
    text:
      'The holo-astrolabe rotates softly, pulsing wherever corrupted Runestones remain intact. Seren adjusts her brass spectacles. "Every anchor you destroy dims Mordekaiser’s hold over the Immortal Bastion. If you have gathered clues or shattered multiple anchors, I can decode your findings or pay out research stipends."',
    choices: [
      {
        id: 'piltover_decode_bonus',
        label: 'Claim Academy Research Stipend (Requires 2+ Runestones)',
        sublabel: '+75 GG, +100 XP, +80 Battle Pass XP',
        tone: 'gold',
        requireMinRunestones: 2,
        forbidFlag: 'claimed_seren_stipend_2',
        setFlags: { claimed_seren_stipend_2: true },
        trustDelta: { archivist_seren: 1 },
        reward: { goldGears: 75, xp: 100, bpXp: 80, hexCrystals: 1 },
        nextSceneId: 'piltover_hub',
      },
      {
        id: 'piltover_master_briefing',
        label: 'Request Seren’s Forbidden True-Name Cipher (Requires 4+ Runestones)',
        sublabel: 'Unlocks secret True-Name strike against the Final Boss in Noxus!',
        tone: 'violet',
        requireMinRunestones: 4,
        forbidFlag: 'learned_true_name',
        setFlags: { learned_true_name: true },
        trustDelta: { archivist_seren: 2 },
        addClue: 'True Name of Iron: "Sahn-Uzal"—speaking it in the Bastion strips Vornak’s necrotic ward.',
        reward: { xp: 120, bpXp: 100 },
        nextSceneId: 'piltover_hub',
      },
      {
        id: 'piltover_jump_zaun',
        label: 'Travel to Zaun (Runestone I)',
        tone: 'emerald',
        travelToRegion: 'zaun',
      },
      {
        id: 'piltover_jump_noxus',
        label: 'March to Noxus · The Immortal Bastion (Finale)',
        sublabel: 'Recommended after shattering 3–5 Runestones',
        tone: 'crimson',
        travelToRegion: 'noxus',
      },
    ],
  },

  // ---------------- ZAUN (RUNESTONE I: CHEM-SOUL ANCHOR) ----------------
  zaun_arrival: {
    id: 'zaun_arrival',
    regionId: 'zaun',
    chapter: 1,
    title: 'Chapter I · Lanterns in the Gray',
    locationLabel: 'Zaun · Promenade Sump Vents',
    npcId: 'courier_nyx',
    mood: 'mystery',
    text:
      'Thick emerald fog coils around iron catwalks as your compass needle spins wildly toward Sump Sector 9. A hooded youth drops from a hover-rail with twin spark-knuckles raised—then lowers them at the sight of your compass. "Name’s Nyx," they grin nervously. "You chasing that humming green obelisk down in the Old Vatworks? Half our Sump-runners vanished near it. Chem-Inquisitor Vexel’s thugs guard every bridge—and one of my runners is still trapped inside."',
    choices: [
      {
        id: 'zaun_scout_vents',
        label: 'Slip through the high steam-vents with Nyx to ambush the cult',
        sublabel: 'Shadowstep check — bypass guards & rescue the trapped runner',
        tone: 'teal',
        skillCheck: { skillKey: 'shadowstep', skillLabel: 'Shadowstep', ability: 'dex', dc: 12 },
        nextSceneId: 'zaun_stealth_entry',
        failSceneId: 'zaun_loud_entry',
        setFlags: { rescued_zaun_runner: true },
        trustDelta: { courier_nyx: 2 },
        reward: { xp: 55, bpXp: 45, goldGears: 25 },
      },
      {
        id: 'zaun_streetwise_bribe',
        label: 'Tap local Sump informants for Vexel’s patrol passwords',
        sublabel: 'Streetwise check — learn Chem-Inquisitor’s weak point',
        tone: 'gold',
        skillCheck: { skillKey: 'streetwise', skillLabel: 'Streetwise', ability: 'cha', dc: 12 },
        nextSceneId: 'zaun_intel_entry',
        failSceneId: 'zaun_loud_entry',
        setFlags: { zaun_password_known: true },
        trustDelta: { courier_nyx: 1 },
        addClue: 'Zaun Cult Ledger: Shipments of black iron chains were loaded onto a Bilgewater brigantine.',
        reward: { xp: 50, bpXp: 40, silverSerpents: 20 },
      },
      {
        id: 'zaun_charge_front',
        label: 'Kick down the Vatworks blast door and challenge Vexel head-on',
        sublabel: 'Immediate confrontation — no sneaking',
        tone: 'crimson',
        nextSceneId: 'zaun_boss_confrontation',
        trustDelta: { courier_nyx: 1 },
      },
    ],
  },
  zaun_stealth_entry: {
    id: 'zaun_stealth_entry',
    regionId: 'zaun',
    chapter: 1,
    title: 'Silent Extraction',
    locationLabel: 'Zaun · Vatworks Upper Catwalk',
    npcId: 'courier_nyx',
    mood: 'triumph',
    text:
      'You glide along the steam pipes without rattling a single bolt, cut the trapped Firelight scout free, and sabotage the cult’s chem-pressure valves! Nyx flashes a triumphant salute. "You saved Mira’s life—the Sumps won’t forget that! Below us, Chem-Inquisitor Vexel is feeding souls into the first Runestone. Strike now while his pipes are ruptured!"',
    choices: [
      {
        id: 'zaun_stealth_fight',
        label: 'Drop onto Chem-Inquisitor Vexel & shatter the Chem-Soul Anchor!',
        sublabel: 'Story Boss Combat · Rewards Runestone I + Loot',
        tone: 'crimson',
        triggerBattleId: 'boss_zaun_inquisitor',
      },
    ],
  },
  zaun_intel_entry: {
    id: 'zaun_intel_entry',
    regionId: 'zaun',
    chapter: 1,
    title: 'The Black-Iron Manifest',
    locationLabel: 'Zaun · Smuggler’s Sump Market',
    npcId: 'courier_nyx',
    mood: 'alliance',
    text:
      'A crooked Sump broker trades you the cult’s shipping cipher in exchange for silence: not only is Vexel hiding the Chem-Soul Anchor in Vat Chamber 4, his cult sent a second crate of iron chains east to Bilgewater! Armed with the password, you walk straight into the inner sanctum before Vexel can raise his barrier.',
    choices: [
      {
        id: 'zaun_intel_fight',
        label: 'Confront Chem-Inquisitor Vexel for Runestone I!',
        sublabel: 'Story Boss Combat · Rewards Runestone I + Loot',
        tone: 'crimson',
        triggerBattleId: 'boss_zaun_inquisitor',
      },
    ],
  },
  zaun_loud_entry: {
    id: 'zaun_loud_entry',
    regionId: 'zaun',
    chapter: 1,
    title: 'Alarms in the Vatworks',
    locationLabel: 'Zaun · Vat Chamber 4',
    npcId: 'courier_nyx',
    mood: 'danger',
    text:
      'A rusted grate gives way with a metallic shriek! Green spotlights snap across the chamber as toxic fumes hiss from the vents. Nyx dives behind a copper tank. "Watch out—Vexel knows we’re here!"',
    choices: [
      {
        id: 'zaun_loud_fight',
        label: 'Draw steel and fight Chem-Inquisitor Vexel!',
        sublabel: 'Story Boss Combat · Rewards Runestone I',
        tone: 'crimson',
        triggerBattleId: 'boss_zaun_inquisitor',
      },
    ],
  },
  zaun_boss_confrontation: {
    id: 'zaun_boss_confrontation',
    regionId: 'zaun',
    chapter: 1,
    title: 'Chamber of the Chem-Soul Anchor',
    locationLabel: 'Zaun · Vat Chamber 4',
    npcId: 'courier_nyx',
    mood: 'iron',
    text:
      'In the center of the subterranean vat stands a nine-foot jagged spire of black iron wrapped in glowing chem-tubes. Hundreds of pale soul-wisps whirl around it. Chem-Inquisitor Vexel turns, raising his crackling arc-pike. "Another Piltover dog! Let your spirit fuel the Iron Return!"',
    choices: [
      {
        id: 'zaun_direct_fight',
        label: 'Engage Chem-Inquisitor Vexel!',
        sublabel: 'Story Boss Combat · Rewards Runestone I',
        tone: 'crimson',
        triggerBattleId: 'boss_zaun_inquisitor',
      },
    ],
  },
  zaun_runestone_claimed: {
    id: 'zaun_runestone_claimed',
    regionId: 'zaun',
    chapter: 2,
    title: 'Runestone I Shattered · The Chem-Soul Anchor',
    locationLabel: 'Zaun · Liberated Vatworks',
    npcId: 'courier_nyx',
    mood: 'triumph',
    text:
      'With Vexel defeated, you drive your weapon through the Chem-Soul Anchor. A shockwave of emerald mist dissolves harmlessly into the vents as dozens of captive Sump spirits drift free. Nyx whistles low, scooping a charred shipping manifest from Vexel’s coat. "One anchor down, four to go. This seal is stamped with a Bilgewater harpoon mark—and the Firelights owe you a debt when the final fight comes."',
    choices: [
      {
        id: 'zaun_to_bilgewater',
        label: 'Sail east to Bilgewater (Runestone II)',
        tone: 'teal',
        advanceChapterTo: 2,
        travelToRegion: 'bilgewater',
      },
      {
        id: 'zaun_to_demacia',
        label: 'Travel west to Demacia for Petricite allies',
        tone: 'gold',
        advanceChapterTo: 2,
        travelToRegion: 'demacia',
      },
    ],
  },
  zaun_aftermath: {
    id: 'zaun_aftermath',
    regionId: 'zaun',
    chapter: 2,
    title: 'Zaun · Firelight Safehouse',
    locationLabel: 'Zaun · Promenade Overlook',
    npcId: 'courier_nyx',
    mood: 'alliance',
    text:
      'The Vatworks hum cleanly again, free of Ochnun corruption. Nyx tosses you a fresh chem-flare and grins. "Sump air’s still awful, boss, but at least it ain’t haunted. Whenever you march on Noxus, my hover-runners will be ready to cut their supply lines!"',
    choices: [
      {
        id: 'zaun_after_heal',
        label: 'Catch your breath at the Firelight Hideout (+15 HP, +10 Mana)',
        tone: 'emerald',
        reward: { healHp: 15, restoreMana: 10 },
        nextSceneId: 'zaun_aftermath',
      },
      {
        id: 'zaun_after_bilge',
        label: 'Chart course to Bilgewater',
        tone: 'teal',
        travelToRegion: 'bilgewater',
      },
      {
        id: 'zaun_after_piltover',
        label: 'Return up the lift to Piltover',
        tone: 'gold',
        travelToRegion: 'piltover',
      },
    ],
  },

  // ---------------- BILGEWATER (RUNESTONE II: DROWNED IRON ANCHOR) ----------------
  bilgewater_arrival: {
    id: 'bilgewater_arrival',
    regionId: 'bilgewater',
    chapter: 2,
    title: 'Chapter II · The Iron Tide at Slaughter Docks',
    locationLabel: 'Bilgewater · Pier of Broken Keels',
    npcId: 'captain_maren',
    mood: 'mystery',
    text:
      'Lanterns sway over slick timber wharves reeking of sea-monster oil and black powder. Captain Maren Blacktide leans against a brass harpoon swivel, squinting at the fog-choked cove. "A ghost-hulk drifted into Dead Man’s Reef at midnight—dragging an iron monolith that drags drowned sailors straight up out of the bilge. My crew won’t row out unless someone proves they can survive the Boarding Deck."',
    choices: [
      {
        id: 'bilge_use_zaun_clue',
        label: 'Show Maren Vexel’s smuggling manifest from Zaun',
        sublabel: 'Unlocked by Zaun Intel — instant alliance & cannon support',
        tone: 'violet',
        requireFlag: 'zaun_password_known',
        nextSceneId: 'bilgewater_allied_raid',
        setFlags: { allied_serpent_captain: true },
        trustDelta: { captain_maren: 3 },
        reward: { xp: 65, bpXp: 55, silverSerpents: 30 },
      },
      {
        id: 'bilge_dread_check',
        label: 'Stare down Maren’s superstitious deckhands with steel resolve',
        sublabel: 'Dread check — rally the crew to row you to the wreck',
        tone: 'crimson',
        skillCheck: { skillKey: 'dread', skillLabel: 'Dread', ability: 'cha', dc: 13 },
        nextSceneId: 'bilgewater_allied_raid',
        failSceneId: 'bilgewater_solo_row',
        setFlags: { allied_serpent_captain: true },
        trustDelta: { captain_maren: 2 },
        reward: { xp: 55, bpXp: 45, goldGears: 25 },
      },
      {
        id: 'bilge_wayfinding_reef',
        label: 'Chart a low-tide sandbar path to board the wreck unseen',
        sublabel: 'Wayfinding check — flank the Drowned Warden',
        tone: 'teal',
        skillCheck: { skillKey: 'wayfinding', skillLabel: 'Wayfinding', ability: 'wis', dc: 12 },
        nextSceneId: 'bilgewater_flank_reef',
        failSceneId: 'bilgewater_solo_row',
        trustDelta: { captain_maren: 1 },
        addClue: 'Bilgewater Logbook: The Iron Cult traded sea-iron to a Frost-Shaman north of the Howling Abyss.',
        reward: { xp: 50, bpXp: 45 },
      },
    ],
  },
  bilgewater_allied_raid: {
    id: 'bilgewater_allied_raid',
    regionId: 'bilgewater',
    chapter: 2,
    title: 'Broadside at Dead Man’s Reef',
    locationLabel: 'Bilgewater · Deck of the Iron Wake',
    npcId: 'captain_maren',
    mood: 'triumph',
    text:
      'Maren slams her cutlass into the rail and roars, "All hands, heave!" Her brigantine slices through the harbor mist and unleashes a thunderous grape-shot broadside that scatters the undead deckhands! Grappling hooks bite into the black-iron hull. "The big bastard on the quarterdeck is yours—shatter that anchor!"',
    choices: [
      {
        id: 'bilge_raid_fight',
        label: 'Leap aboard and duel Captain Dread-Hull!',
        sublabel: 'Story Boss Combat · Rewards Runestone II + Cutlass',
        tone: 'crimson',
        triggerBattleId: 'boss_bilgewater_reaver',
      },
    ],
  },
  bilgewater_flank_reef: {
    id: 'bilgewater_flank_reef',
    regionId: 'bilgewater',
    chapter: 2,
    title: 'Reef-Runner’s Boarding',
    locationLabel: 'Bilgewater · Sunken Stern Cabin',
    npcId: 'captain_maren',
    mood: 'mystery',
    text:
      'You scale the barnacle-crusted stern undetected, snagging a waterproof brass logbook detailing a northern shipment to the Freljord before stepping out behind the Drowned Iron Anchor. Captain Dread-Hull turns his rusted helm toward you, dragging a colossal spectral anchor across the planks.',
    choices: [
      {
        id: 'bilge_flank_fight',
        label: 'Strike Captain Dread-Hull before he completes the chant!',
        sublabel: 'Story Boss Combat · Rewards Runestone II + Loot',
        tone: 'crimson',
        triggerBattleId: 'boss_bilgewater_reaver',
      },
    ],
  },
  bilgewater_solo_row: {
    id: 'bilgewater_solo_row',
    regionId: 'bilgewater',
    chapter: 2,
    title: 'Alone in the Cold Swell',
    locationLabel: 'Bilgewater · Dead Man’s Reef',
    npcId: 'captain_maren',
    mood: 'danger',
    text:
      'Maren’s deckhands spit over the rail and refuse to leave port. "Suit yourself, hero—take the skiff," she mutters. You row alone through freezing black fog until the jagged silhouette of the ghost-hulk looms overhead. Spectral chains rattle as Captain Dread-Hull drops onto the deck before you!',
    choices: [
      {
        id: 'bilge_solo_fight',
        label: 'Stand your ground against Captain Dread-Hull!',
        sublabel: 'Story Boss Combat · Rewards Runestone II',
        tone: 'crimson',
        triggerBattleId: 'boss_bilgewater_reaver',
      },
    ],
  },
  bilgewater_runestone_claimed: {
    id: 'bilgewater_runestone_claimed',
    regionId: 'bilgewater',
    chapter: 3,
    title: 'Runestone II Shattered · The Drowned Iron Anchor',
    locationLabel: 'Bilgewater · Slaughter Docks',
    npcId: 'captain_maren',
    mood: 'triumph',
    text:
      'The Drowned Iron Anchor splits down the middle with a resonant clang that echoes across the bay, releasing dozens of glowing sea-spirits back to Nagakabouros’s currents. Captain Maren raises a mug of dark rum on the pier. "Well fought! Next trail points north to the Freljord—or west to Demacia if you want petricite steel before the frostlands."',
    choices: [
      {
        id: 'bilge_to_freljord',
        label: 'Sail north to the Freljord (Runestone III)',
        tone: 'teal',
        advanceChapterTo: 3,
        travelToRegion: 'freljord',
      },
      {
        id: 'bilge_to_demacia',
        label: 'Visit Demacia’s Petricite Sanctuary first',
        tone: 'gold',
        advanceChapterTo: 3,
        travelToRegion: 'demacia',
      },
    ],
  },
  bilgewater_aftermath: {
    id: 'bilgewater_aftermath',
    regionId: 'bilgewater',
    chapter: 3,
    title: 'Bilgewater · The Iron Wake Berth',
    locationLabel: 'Bilgewater · Free Harbor',
    npcId: 'captain_maren',
    mood: 'alliance',
    text:
      'The harbor fog has lifted and the Slaughter Docks are back to their usual brawling chaos. Captain Maren tips her tricorn. "Say the word when you sail on Noxus—the Iron Wake’s cannons owe Mordekaiser’s cult another volley!"',
    choices: [
      {
        id: 'bilge_after_freljord',
        label: 'Voyage north to the Freljord (Runestone III)',
        tone: 'teal',
        travelToRegion: 'freljord',
      },
      {
        id: 'bilge_after_shadow',
        label: 'Dare the Mist to the Shadow Isles (Runestone V)',
        tone: 'violet',
        travelToRegion: 'shadow_isles',
      },
    ],
  },

  // ---------------- DEMACIA (PETRICITE SANCTUARY & RELIC ALLY) ----------------
  demacia_arrival: {
    id: 'demacia_arrival',
    regionId: 'demacia',
    chapter: 2,
    title: 'Sanctuary of White Stone',
    locationLabel: 'Demacia · High Silvermere Gate',
    npcId: 'commander_aldric',
    mood: 'alliance',
    text:
      'Towering pale petricite walls gleam beneath sunlit banners. Vanguard Commander Aldric halts your mount at the gate, eyes narrowing at the faint Ochnun residue clinging to your Resonance Compass. "Dark sorcery is forbidden within Demacia’s borders, traveler—yet even our petricite trees have shivered these past weeks. Explain why you carry a beacon tuned to Noxian necromancy."',
    choices: [
      {
        id: 'demacia_diplomacy',
        label: 'Present Archivist Seren’s findings with honor and candor',
        sublabel: 'Diplomacy check — earn the Petricite Anti-Magic Blessing',
        tone: 'gold',
        skillCheck: { skillKey: 'diplomacy', skillLabel: 'Diplomacy', ability: 'cha', dc: 12 },
        nextSceneId: 'demacia_blessing_granted',
        failSceneId: 'demacia_suspicion',
        setFlags: { petricite_blessing: true },
        trustDelta: { commander_aldric: 3 },
        addClue: 'Petricite Ward: Your weapons now carry white-stone dust that disrupts necrotic shields.',
        reward: { xp: 75, bpXp: 65, itemName: 'Petricite Ward Oil', healHp: 20, restoreMana: 15 },
      },
      {
        id: 'demacia_godlore_oath',
        label: 'Cite the ancient Demacian compact against the Iron Revenant',
        sublabel: 'Old Records check — unlock a forgotten Vault Relic',
        tone: 'teal',
        skillCheck: { skillKey: 'oldRecords', skillLabel: 'Old Records', ability: 'int', dc: 13 },
        nextSceneId: 'demacia_blessing_granted',
        failSceneId: 'demacia_suspicion',
        setFlags: { petricite_blessing: true, demacian_vanguard_ally: true },
        trustDelta: { commander_aldric: 3 },
        reward: { xp: 90, bpXp: 75, goldGears: 55, itemName: 'Silverwing Banner Pin' },
      },
      {
        id: 'demacia_quiet_depart',
        label: 'Rest briefly at the border outpost and move on toward the Freljord',
        tone: 'emerald',
        reward: { healHp: 15, restoreMana: 10 },
        travelToRegion: 'freljord',
      },
    ],
  },
  demacia_blessing_granted: {
    id: 'demacia_blessing_granted',
    regionId: 'demacia',
    chapter: 2,
    title: 'Anointed in Petricite',
    locationLabel: 'Demacia · Hall of Valor',
    npcId: 'commander_aldric',
    mood: 'triumph',
    text:
      'Commander Aldric lowers his visor in respect and orders a smith to coat your blade and cloak clasp in finely milled petricite dust. "If the Iron Tyrant rises again, Demacia will not stand idle. Carry our ward into the Freljord and across the seas—it will blunt his death-magic when you face him at the Bastion."',
    choices: [
      {
        id: 'demacia_to_freljord',
        label: 'March north into the Freljord (Runestone III)',
        tone: 'teal',
        travelToRegion: 'freljord',
      },
      {
        id: 'demacia_to_piltover',
        label: 'Return to Piltover War Room',
        tone: 'gold',
        travelToRegion: 'piltover',
      },
    ],
  },
  demacia_suspicion: {
    id: 'demacia_suspicion',
    regionId: 'demacia',
    chapter: 2,
    title: 'Cold Hospitality',
    locationLabel: 'Demacia · Outer Garrison',
    npcId: 'commander_aldric',
    mood: 'mystery',
    text:
      'Aldric keeps his hand on his pommel. "I do not trust Piltover contraptions, stranger. Still—if you truly hunt Noxian necromancers, our healer will tend your wounds before you leave Demacian soil. Return once you have shattered more anchors and we will speak again."',
    choices: [
      {
        id: 'demacia_sus_heal',
        label: 'Accept field rations (+15 HP) and head north to the Freljord',
        tone: 'teal',
        reward: { healHp: 15 },
        travelToRegion: 'freljord',
      },
      {
        id: 'demacia_sus_retry',
        label: 'Show proof of 2+ shattered Runestones to win Aldric’s trust',
        sublabel: 'Requires 2+ Runestones',
        tone: 'gold',
        requireMinRunestones: 2,
        setFlags: { petricite_blessing: true },
        trustDelta: { commander_aldric: 2 },
        reward: { xp: 70, bpXp: 60, itemName: 'Petricite Ward Oil' },
        nextSceneId: 'demacia_blessing_granted',
      },
    ],
  },
  demacia_aftermath: {
    id: 'demacia_aftermath',
    regionId: 'demacia',
    chapter: 3,
    title: 'Demacia · Petricite Garrison',
    locationLabel: 'Demacia · High Silvermere',
    npcId: 'commander_aldric',
    mood: 'alliance',
    text:
      'The Vanguard banners snap cleanly in the highland breeze. Commander Aldric salutes you from the parapet. "Your petricite ward holds strong. Rest here whenever the road grows dark."',
    choices: [
      {
        id: 'demacia_after_rest',
        label: 'Rest in the Silvermere Barracks (Full HP & Mana)',
        tone: 'emerald',
        reward: { healHp: 999, restoreMana: 999 },
        nextSceneId: 'demacia_aftermath',
      },
      {
        id: 'demacia_after_frel',
        label: 'Journey to the Freljord',
        tone: 'teal',
        travelToRegion: 'freljord',
      },
      {
        id: 'demacia_after_nox',
        label: 'Ride east toward Noxus',
        tone: 'crimson',
        travelToRegion: 'noxus',
      },
    ],
  },

  // ---------------- FRELJORD (RUNESTONE III: FROST-FORGED ANCHOR) ----------------
  freljord_arrival: {
    id: 'freljord_arrival',
    regionId: 'freljord',
    chapter: 3,
    title: 'Chapter III · Where True Ice Bleeds Green',
    locationLabel: 'Freljord · Hearth-Cairn Ridge',
    npcId: 'shaman_torvald',
    mood: 'mystery',
    text:
      'Wind howls like wolves across serrated blue glaciers. Around a roaring mammoth-bone fire, Hearth-Seer Torvald studies glowing teal veins creeping through a block of True Ice. "The spirits of the hearth are screaming," he rumbles. "A war-troll berserker named Kragor struck a pact with southern iron-priests. They planted a Frost-Forged Runestone inside Watchers’ Cleft, freezing our scouts’ souls in mid-step."',
    choices: [
      {
        id: 'freljord_endure_blizzard',
        label: 'Brave the sheer ice-wall to shatter Kragor’s ritual braziers first',
        sublabel: 'Grit check — weaken Kragor’s frost armor before battle',
        tone: 'teal',
        skillCheck: { skillKey: 'grit', skillLabel: 'Grit', ability: 'str', dc: 13 },
        nextSceneId: 'freljord_brazier_broken',
        failSceneId: 'freljord_blizzard_bite',
        setFlags: { freljord_braziers_broken: true },
        trustDelta: { shaman_torvald: 2 },
        reward: { xp: 65, bpXp: 55, goldGears: 35 },
      },
      {
        id: 'freljord_intuition_spirits',
        label: 'Commune with the Hearth-Ram spirits alongside Torvald',
        sublabel: 'Intuition check — receive Ornn’s Ember Blessing (+Mana & Lore)',
        tone: 'gold',
        skillCheck: { skillKey: 'intuition', skillLabel: 'Intuition', ability: 'wis', dc: 12 },
        nextSceneId: 'freljord_ember_blessed',
        failSceneId: 'freljord_blizzard_bite',
        setFlags: { ornn_hearth_blessing: true },
        trustDelta: { shaman_torvald: 3 },
        addClue: 'Hearth-Vision: An Iron Cult emissary is already corrupting a sacred blossom tree in Ionia.',
        reward: { xp: 70, bpXp: 60, restoreMana: 25, itemName: 'Ornn’s Hearthstone Ember' },
      },
      {
        id: 'freljord_direct_cleft',
        label: 'March directly into Watchers’ Cleft with weapons drawn',
        tone: 'crimson',
        nextSceneId: 'freljord_cleft_battle',
      },
    ],
  },
  freljord_brazier_broken: {
    id: 'freljord_brazier_broken',
    regionId: 'freljord',
    chapter: 3,
    title: 'Shattered Ice-Braziers',
    locationLabel: 'Freljord · Watchers’ Cleft Rim',
    npcId: 'shaman_torvald',
    mood: 'triumph',
    text:
      'You haul yourself over the frost-slick ridge and topple the cult’s iron braziers into the chasm! The green aurora sputters as Kragor the Iron-Bound bellows in rage below, slamming his True-Ice maul against the Frost-Forged Anchor.',
    choices: [
      {
        id: 'freljord_brazier_fight',
        label: 'Confront Kragor the Iron-Bound for Runestone III!',
        sublabel: 'Story Boss Combat · Rewards Runestone III + True-Ice Cloak',
        tone: 'crimson',
        triggerBattleId: 'boss_freljord_shaman',
      },
    ],
  },
  freljord_ember_blessed: {
    id: 'freljord_ember_blessed',
    regionId: 'freljord',
    chapter: 3,
    title: 'Blessing of the Hearth-Ram',
    locationLabel: 'Freljord · Hearth-Cairn Ridge',
    npcId: 'shaman_torvald',
    mood: 'alliance',
    text:
      'Warm golden sparks swirl around your gauntlets as Torvald chants an old song of Ornn. "The Forge-God despises stolen iron! Carry his ember down into Watchers’ Cleft—melt Kragor’s chains and free our fallen scouts!"',
    choices: [
      {
        id: 'freljord_ember_fight',
        label: 'Descend into Watchers’ Cleft and challenge Kragor!',
        sublabel: 'Story Boss Combat · Rewards Runestone III',
        tone: 'crimson',
        triggerBattleId: 'boss_freljord_shaman',
      },
    ],
  },
  freljord_blizzard_bite: {
    id: 'freljord_blizzard_bite',
    regionId: 'freljord',
    chapter: 3,
    title: 'Biting Gale',
    locationLabel: 'Freljord · Watchers’ Cleft Approach',
    npcId: 'shaman_torvald',
    mood: 'danger',
    text:
      'A sudden whiteout whips jagged sleet across your visor (-6 HP) before Torvald pulls you behind an ice spire. "The storm obeys the Anchor now! Push through—Kragor awaits beside the obelisk!"',
    choices: [
      {
        id: 'freljord_bite_fight',
        label: 'Charge Kragor the Iron-Bound!',
        sublabel: 'Story Boss Combat · Rewards Runestone III',
        tone: 'crimson',
        failDamageHp: 6,
        triggerBattleId: 'boss_freljord_shaman',
      },
    ],
  },
  freljord_cleft_battle: {
    id: 'freljord_cleft_battle',
    regionId: 'freljord',
    chapter: 3,
    title: 'The Frost-Forged Obelisk',
    locationLabel: 'Freljord · Watchers’ Cleft',
    npcId: 'shaman_torvald',
    mood: 'iron',
    text:
      'Inside the glacial amphitheater, spectral iron chains lock a towering frost monolith into the permafrost. Kragor the Iron-Bound rises from a throne of frozen armor, roaring into the wind!',
    choices: [
      {
        id: 'freljord_cleft_fight',
        label: 'Duel Kragor the Iron-Bound!',
        sublabel: 'Story Boss Combat · Rewards Runestone III',
        tone: 'crimson',
        triggerBattleId: 'boss_freljord_shaman',
      },
    ],
  },
  freljord_runestone_claimed: {
    id: 'freljord_runestone_claimed',
    regionId: 'freljord',
    chapter: 4,
    title: 'Runestone III Shattered · The Frost-Forged Anchor',
    locationLabel: 'Freljord · Cleansed Glacier',
    npcId: 'shaman_torvald',
    mood: 'triumph',
    text:
      'The Frost-Forged Anchor cracks into harmless blue powder, and the unnatural green storm parts to reveal clear northern stars. Torvald clasps your shoulder. "The Avarosan tribes sing your name tonight. The fourth anchor bleeds across the sea in Ionia’s First Lands—go swiftly before the Spirit Veil tears open!"',
    choices: [
      {
        id: 'freljord_to_ionia',
        label: 'Cross the eastern sea to Ionia (Runestone IV)',
        tone: 'violet',
        advanceChapterTo: 4,
        travelToRegion: 'ionia',
      },
      {
        id: 'freljord_to_piltover',
        label: 'Return to Piltover to debrief Archivist Seren',
        tone: 'gold',
        advanceChapterTo: 4,
        travelToRegion: 'piltover',
      },
    ],
  },
  freljord_aftermath: {
    id: 'freljord_aftermath',
    regionId: 'freljord',
    chapter: 4,
    title: 'Freljord · Avarosan Hearth',
    locationLabel: 'Freljord · Hearth-Cairn Ridge',
    npcId: 'shaman_torvald',
    mood: 'alliance',
    text:
      'Warm hearth-fires burn steadily against the snow. Torvald offers you steaming stew. "Whenever the Immortal Bastion calls, the North remembers."',
    choices: [
      {
        id: 'freljord_after_rest',
        label: 'Warm by the Hearth-Fire (+25 HP, +15 Mana)',
        tone: 'emerald',
        reward: { healHp: 25, restoreMana: 15 },
        nextSceneId: 'freljord_aftermath',
      },
      {
        id: 'freljord_after_ionia',
        label: 'Sail to Ionia (Runestone IV)',
        tone: 'violet',
        travelToRegion: 'ionia',
      },
    ],
  },

  // ---------------- IONIA (RUNESTONE IV: SPIRIT-TORN ANCHOR) ----------------
  ionia_arrival: {
    id: 'ionia_arrival',
    regionId: 'ionia',
    chapter: 4,
    title: 'Chapter IV · Petals Turning to Ash',
    locationLabel: 'Ionia · Placidium Spirit Grove',
    npcId: 'elder_shiori',
    mood: 'mystery',
    text:
      'Pink Spirit Blossom petals drift across mossy temple steps—only to turn brittle iron-gray mid-air. Elder Shiori meditates beside a weeping willow whose roots glow with sickly teal sigils. "Welcome, traveler," she says calmly, though tears gleam in her eyes. "An Ochnun Veil-Ripper drove a Soul Anchor straight into the grove’s heart-root. If you shatter it blindly with brute force, the ancient tree will die with it. Help me unbind the spirit-knots first."',
    choices: [
      {
        id: 'ionia_heal_roots',
        label: 'Channel calming focus to unbind the spirit-knots without harming the tree',
        sublabel: 'Healer’s Hand check — save the grove & earn the Kinkou Ward',
        tone: 'emerald',
        skillCheck: { skillKey: 'healersHand', skillLabel: "Healer's Hand", ability: 'wis', dc: 13 },
        nextSceneId: 'ionia_grove_saved_prep',
        failSceneId: 'ionia_wraith_ambush',
        setFlags: { kinkou_ward: true },
        trustDelta: { elder_shiori: 3 },
        addClue: 'Spirit-Veil Memory: The final Runestone lies inside the ruined Vaults of Helia on the Shadow Isles.',
        reward: { xp: 85, bpXp: 70, restoreMana: 25 },
      },
      {
        id: 'ionia_sense_illusion',
        label: 'Peer through the spirit-mist to spot the Veil-Ripper’s true phylactery',
        sublabel: 'Sharp Senses check — expose the specter’s ambush',
        tone: 'teal',
        skillCheck: { skillKey: 'sharpSenses', skillLabel: 'Sharp Senses', ability: 'wis', dc: 13 },
        nextSceneId: 'ionia_grove_saved_prep',
        failSceneId: 'ionia_wraith_ambush',
        setFlags: { kinkou_ward: true },
        trustDelta: { elder_shiori: 2 },
        reward: { xp: 80, bpXp: 65, goldGears: 45 },
      },
      {
        id: 'ionia_strike_immediately',
        label: 'Cut straight into the iron obelisk to draw the Veil-Ripper out',
        tone: 'crimson',
        nextSceneId: 'ionia_wraith_ambush',
        trustDelta: { elder_shiori: -1 },
      },
    ],
  },
  ionia_grove_saved_prep: {
    id: 'ionia_grove_saved_prep',
    regionId: 'ionia',
    chapter: 4,
    title: 'Harmony Restored · The Specter Unmasked',
    locationLabel: 'Ionia · Heart of the Spirit Grove',
    npcId: 'elder_shiori',
    mood: 'triumph',
    text:
      'Luminescent pink blossoms surge back across the canopy, forcing the iron roots to recoil! Shrieking in Ochnun, the Ochnun Veil-Ripper materializes from the tree’s shadow. Shiori weaves a silver Kinkou barrier around your shoulders. "The grove is safe—now banish this parasite!"',
    choices: [
      {
        id: 'ionia_prep_fight',
        label: 'Banish the Ochnun Veil-Ripper for Runestone IV!',
        sublabel: 'Story Boss Combat · Rewards Runestone IV + Moon-Steel Blade',
        tone: 'crimson',
        triggerBattleId: 'boss_ionia_wraith',
      },
    ],
  },
  ionia_wraith_ambush: {
    id: 'ionia_wraith_ambush',
    regionId: 'ionia',
    chapter: 4,
    title: 'Veil-Ripper’s Wrath',
    locationLabel: 'Ionia · Ash-Stained Shrine',
    npcId: 'elder_shiori',
    mood: 'danger',
    text:
      'Iron tendrils burst from the willow roots as a towering horned wraith glides through the shrine torii, wielding blades of condensed death-mist! Shiori leaps back, tossing you a spirit talisman. "Hold fast—do not let it claim the grove!"',
    choices: [
      {
        id: 'ionia_ambush_fight',
        label: 'Battle the Ochnun Veil-Ripper!',
        sublabel: 'Story Boss Combat · Rewards Runestone IV',
        tone: 'crimson',
        triggerBattleId: 'boss_ionia_wraith',
      },
    ],
  },
  ionia_runestone_claimed: {
    id: 'ionia_runestone_claimed',
    regionId: 'ionia',
    chapter: 5,
    title: 'Runestone IV Shattered · The Spirit-Torn Anchor',
    locationLabel: 'Ionia · Blossoming Sanctuary',
    npcId: 'elder_shiori',
    mood: 'triumph',
    text:
      'The Spirit-Torn Anchor shatters into harmless motes of starlight. Instantly, golden warmth returns to the Placidium grove. Elder Shiori bows deeply. "Four anchors broken, champion. Only the darkest keystone remains—buried inside the Shadow Isles’ Vaults of Helia. Seek Sentinel Kaelen’s lantern light on those cursed shores."',
    choices: [
      {
        id: 'ionia_to_shadow',
        label: 'Sail south into the Black Mist · Shadow Isles (Runestone V)',
        tone: 'teal',
        advanceChapterTo: 5,
        travelToRegion: 'shadow_isles',
      },
      {
        id: 'ionia_to_piltover',
        label: 'Return to Piltover for Seren’s True-Name Cipher',
        tone: 'gold',
        advanceChapterTo: 5,
        travelToRegion: 'piltover',
      },
    ],
  },
  ionia_aftermath: {
    id: 'ionia_aftermath',
    regionId: 'ionia',
    chapter: 5,
    title: 'Ionia · Restored Blossom Shrine',
    locationLabel: 'Ionia · Placidium Grove',
    npcId: 'elder_shiori',
    mood: 'alliance',
    text:
      'Peaceful spirit-chimes ring softly through the pink boughs. Shiori smiles warmly. "Rest beneath the blossoms, friend. The First Lands stand with you."',
    choices: [
      {
        id: 'ionia_after_heal',
        label: 'Meditate beneath the Spirit Willow (Full HP & Mana)',
        tone: 'emerald',
        reward: { healHp: 999, restoreMana: 999 },
        nextSceneId: 'ionia_aftermath',
      },
      {
        id: 'ionia_after_shadow',
        label: 'Sail to the Shadow Isles (Runestone V)',
        tone: 'teal',
        travelToRegion: 'shadow_isles',
      },
    ],
  },

  // ---------------- SHADOW ISLES (RUNESTONE V: BLACK MIST ANCHOR) ----------------
  shadow_arrival: {
    id: 'shadow_arrival',
    regionId: 'shadow_isles',
    chapter: 5,
    title: 'Chapter V · Lanterns Against the Ruination',
    locationLabel: 'Shadow Isles · Ruined Pier of Helia',
    npcId: 'sentinel_kaelen',
    mood: 'iron',
    text:
      'Your boots crunch on blackened marble as swirling teal mist coils around broken statues. A flash of white Relic-Stone light cuts through the fog—Sentinel Kaelen lowers his twin relic pistols and motions you behind a crumbling pillar. "Alive? Rare sight on Helia. Mordekaiser’s Dread-Knight Malvorn unlocked the lower catacomb where the fifth and strongest Runestone pulses. The Black Mist feeds it every second. Have you got the nerve to breach the vault with me?"',
    choices: [
      {
        id: 'shadow_decode_vault',
        label: 'Decipher the Helian Ward-Lock to seal out the wandering Mist wraiths',
        sublabel: 'Cryptography check — isolate Malvorn inside the vault',
        tone: 'teal',
        skillCheck: { skillKey: 'cryptography', skillLabel: 'Cryptography', ability: 'int', dc: 14 },
        nextSceneId: 'shadow_vault_sealed',
        failSceneId: 'shadow_mist_gauntlet',
        setFlags: { sentinel_kaelen_ally: true },
        trustDelta: { sentinel_kaelen: 3 },
        addClue: 'Helian Vault Scroll: Mordekaiser’s Bastion ritual reaches climax at the central Iron Throne.',
        reward: { xp: 95, bpXp: 85, hexCrystals: 1 },
      },
      {
        id: 'shadow_petricite_shield',
        label: 'Invoke Demacia’s Petricite Ward to part the Black Mist',
        sublabel: 'Unlocked by Demacia Blessing — automatic triumph!',
        tone: 'gold',
        requireFlag: 'petricite_blessing',
        nextSceneId: 'shadow_vault_sealed',
        setFlags: { sentinel_kaelen_ally: true },
        trustDelta: { sentinel_kaelen: 3 },
        reward: { xp: 100, bpXp: 90, goldGears: 60 },
      },
      {
        id: 'shadow_charge_vault',
        label: 'Fight straight through the catacomb fog toward Malvorn',
        tone: 'crimson',
        nextSceneId: 'shadow_mist_gauntlet',
        trustDelta: { sentinel_kaelen: 1 },
      },
    ],
  },
  shadow_vault_sealed: {
    id: 'shadow_vault_sealed',
    regionId: 'shadow_isles',
    chapter: 5,
    title: 'Sanctum of the Helian Key',
    locationLabel: 'Shadow Isles · Vaults of Helia',
    npcId: 'sentinel_kaelen',
    mood: 'triumph',
    text:
      'White Relic-light flares across the ancient doorway, slamming the Black Mist behind you! Kaelen grins tightly, ejecting a glowing cartridge. "Clean work—no reinforcements for Malvorn. Take down the Dread-Knight and break that fifth Runestone!"',
    choices: [
      {
        id: 'shadow_sealed_fight',
        label: 'Challenge Dread-Knight Malvorn for Runestone V!',
        sublabel: 'Story Boss Combat · Rewards Final Runestone V + Helian Relic',
        tone: 'crimson',
        triggerBattleId: 'boss_shadow_knight',
      },
    ],
  },
  shadow_mist_gauntlet: {
    id: 'shadow_mist_gauntlet',
    regionId: 'shadow_isles',
    chapter: 5,
    title: 'Through the Choking Mist',
    locationLabel: 'Shadow Isles · Lower Catacomb',
    npcId: 'sentinel_kaelen',
    mood: 'danger',
    text:
      'Shrieking ghouls claw from the shadows as you and Kaelen sprint down the slick obsidian stairwell. Kaelen fires twin white bolts to cover your flank. "Keep moving! Malvorn’s waiting by the Black Mist Anchor!"',
    choices: [
      {
        id: 'shadow_gauntlet_fight',
        label: 'Confront Dread-Knight Malvorn!',
        sublabel: 'Story Boss Combat · Rewards Runestone V',
        tone: 'crimson',
        triggerBattleId: 'boss_shadow_knight',
      },
    ],
  },
  shadow_runestone_claimed: {
    id: 'shadow_runestone_claimed',
    regionId: 'shadow_isles',
    chapter: 6,
    title: 'Runestone V Shattered · All Five Anchors Broken!',
    locationLabel: 'Shadow Isles · Cleared Catacomb',
    npcId: 'sentinel_kaelen',
    mood: 'triumph',
    text:
      'As Dread-Knight Malvorn collapses into hollow armor, you shatter the Black Mist Anchor! A blinding beam of white light pierces the storm clouds above Helia. Kaelen reloads his relic pistol with grim pride. "That’s the final Soul Anchor. Across the sea in Noxus, the Immortal Bastion is shaking—the Iron Herald is attempting a desperate emergency summoning. Finish this in Noxus!"',
    choices: [
      {
        id: 'shadow_to_noxus',
        label: 'Assault the Immortal Bastion in Noxus (Chapter VI Finale)',
        tone: 'crimson',
        advanceChapterTo: 6,
        travelToRegion: 'noxus',
      },
      {
        id: 'shadow_to_piltover',
        label: 'Stop by Piltover for Seren’s final True-Name Cipher first',
        tone: 'gold',
        advanceChapterTo: 6,
        travelToRegion: 'piltover',
      },
    ],
  },
  shadow_aftermath: {
    id: 'shadow_aftermath',
    regionId: 'shadow_isles',
    chapter: 6,
    title: 'Shadow Isles · Sentinel Beacon',
    locationLabel: 'Shadow Isles · Helian Overlook',
    npcId: 'sentinel_kaelen',
    mood: 'alliance',
    text:
      'A ring of white Relic-Stone braziers keeps the Black Mist at bay around the ruined pier. Kaelen nods toward the northern horizon. "The sky over Noxus is turning green. Go end the Iron Return."',
    choices: [
      {
        id: 'shadow_after_noxus',
        label: 'Sail to Noxus · The Immortal Bastion (Finale)',
        tone: 'crimson',
        travelToRegion: 'noxus',
      },
    ],
  },

  // ---------------- NOXUS (CHAPTER VI: THE IMMORTAL BASTION FINALE) ----------------
  noxus_arrival: {
    id: 'noxus_arrival',
    regionId: 'noxus',
    chapter: 6,
    title: 'Chapter VI · Beneath the Immortal Bastion',
    locationLabel: 'Noxus Prime · Secret Rose Catacombs',
    npcId: 'envoy_velia',
    mood: 'iron',
    text:
      'Emerald lightning forks across the obsidian towers of Noxus Prime. Before you reach the Bastion’s subterranean iron gate, a woman in crimson velvet steps effortlessly from a shadow-mirror. "I am Velia of the Black Rose," she purrs. "Do not reach for your blade—my Mistress loathes Mordekaiser far more than you do. Vornak, the Iron Herald, stands inside the Iron Sanctum preparing to pull Mitna Rachnun through the veil. The more Runestones you shattered across Runeterra, the weaker his armor will be."',
    choices: [
      {
        id: 'noxus_accept_rose_key',
        label: 'Accept the Black Rose skeleton-key to flank Vornak’s sanctum',
        sublabel: 'Guile check or alliance — gain Black Rose arcane support',
        tone: 'violet',
        skillCheck: { skillKey: 'guile', skillLabel: 'Guile', ability: 'cha', dc: 13 },
        nextSceneId: 'noxus_sanctum_threshold',
        failSceneId: 'noxus_sanctum_threshold',
        setFlags: { black_rose_pact: true },
        trustDelta: { envoy_velia: 2 },
        reward: { xp: 80, bpXp: 70, healHp: 30, restoreMana: 25 },
      },
      {
        id: 'noxus_reject_rose',
        label: '"I make no pacts with the Black Rose. Stand aside!"',
        sublabel: 'Keep your honor intact — earn Demacian & Ionian respect',
        tone: 'gold',
        nextSceneId: 'noxus_sanctum_threshold',
        setFlags: { rejected_black_rose: true },
        trustDelta: { envoy_velia: -1, commander_aldric: 2, archivist_seren: 1 },
        reward: { xp: 75, bpXp: 65, healHp: 20, restoreMana: 20 },
      },
      {
        id: 'noxus_retreat_hunt_more',
        label: 'Hold back — hunt remaining Runestones across Runeterra first',
        tone: 'teal',
        travelToRegion: 'piltover',
      },
    ],
  },
  noxus_sanctum_threshold: {
    id: 'noxus_sanctum_threshold',
    regionId: 'noxus',
    chapter: 6,
    title: 'The Throne of Spectral Iron',
    locationLabel: 'Immortal Bastion · Mitna Rachnun Rift',
    npcId: 'herald_mordekaiser',
    mood: 'iron',
    text:
      'Massive bronze doors swing wide onto a cavernous obsidian hall. Floating above a chasm of emerald fire stands Vornak, Aspect of the Iron Revenant—eight feet of jagged spectral plate clutching a glowing mace that echoes Nightfall itself. His hollow voice shakes dust from the ceiling: "Mortal speck... you dare step before the Iron Throne? Whether one anchor remains or none, MY REIGN IS ETERNAL!"',
    choices: [
      {
        id: 'noxus_speak_true_name',
        label: 'Speak Mordekaiser’s Forbidden Mortal Name: "SAHN-UZAL!"',
        sublabel: 'Unlocked by Piltover True-Name Cipher — shatters Vornak’s barrier (+150 XP)!',
        tone: 'violet',
        requireFlag: 'learned_true_name',
        setFlags: { spoke_true_name_finale: true },
        reward: { xp: 150, bpXp: 120, healHp: 25, restoreMana: 25 },
        triggerBattleId: 'boss_mordekaiser_herald',
      },
      {
        id: 'noxus_rally_allies',
        label: 'Sound the Runeterra Horn — unleash all regional blessings in final combat!',
        sublabel: 'Final Boss Combat · Defeat Vornak to end The Iron Return',
        tone: 'crimson',
        triggerBattleId: 'boss_mordekaiser_herald',
      },
    ],
  },
  noxus_finale_victory: {
    id: 'noxus_finale_victory',
    regionId: 'noxus',
    chapter: 6,
    title: 'Epilogue · The Iron Realm Banished!',
    locationLabel: 'Immortal Bastion · Sealed Rift',
    npcId: 'archivist_seren',
    mood: 'triumph',
    text:
      'With a deafening metallic shriek, Vornak’s spectral plate collapses and the emerald rift snaps shut! High above Noxus Prime, storm clouds break into golden dawn. Archivist Seren arrives with envoys from every region you aided—Nyx from Zaun, Captain Maren’s crew, Hearth-Seer Torvald, Commander Aldric, Elder Shiori, and Sentinel Kaelen. "You did the impossible," Seren beams. "Mordekaiser’s Iron Return has been shattered for an age. Choose how your legend is recorded across Runeterra!"',
    choices: [
      {
        id: 'ending_warden_of_runeterra',
        label: 'Ending I · Claim the Mantle: "Warden of the Five Runestones"',
        sublabel: 'Permanent Campaign Completion + 250 GG + 300 Battle Pass XP',
        tone: 'gold',
        forbidFlag: 'ending_claimed',
        setFlags: { ending_claimed: true },
        markCampaignEnding: 'Warden of the Five Runestones (Heroic Victory)',
        reward: { xp: 350, bpXp: 300, goldGears: 250, hexCrystals: 3, itemName: 'Signet of the Five Runestones' },
        nextSceneId: 'noxus_victory_hub',
      },
      {
        id: 'ending_shadow_pact',
        label: 'Ending II · Seal the Rift with the Black Rose’s Forbidden Vaults',
        sublabel: 'Requires Black Rose Pact · +350 GG + Arcane Relic',
        tone: 'violet',
        requireFlag: 'black_rose_pact',
        forbidFlag: 'ending_claimed',
        setFlags: { ending_claimed: true },
        markCampaignEnding: 'Sovereign of the Crimson Seal (Black Rose Ending)',
        reward: { xp: 350, bpXp: 300, goldGears: 350, hexCrystals: 4, itemName: 'Black Rose Obsidian Signet' },
        nextSceneId: 'noxus_victory_hub',
      },
      {
        id: 'ending_true_name_legend',
        label: 'Ending III · Banish Sahn-Uzal’s Echo Forever (Secret True Ending)',
        sublabel: 'Requires Spoken True Name · +400 GG + Mythic Relic & 400 BP XP',
        tone: 'teal',
        requireFlag: 'spoke_true_name_finale',
        forbidFlag: 'ending_claimed',
        setFlags: { ending_claimed: true },
        markCampaignEnding: 'Bane of Sahn-Uzal (Secret True Ending)',
        reward: { xp: 500, bpXp: 400, goldGears: 400, hexCrystals: 5, itemName: 'Shattered Crown of Sahn-Uzal' },
        nextSceneId: 'noxus_victory_hub',
      },
    ],
  },
  noxus_victory_hub: {
    id: 'noxus_victory_hub',
    regionId: 'noxus',
    chapter: 6,
    title: 'Campaign I Complete · The Iron Return',
    locationLabel: 'Immortal Bastion · Hall of Legends',
    npcId: 'archivist_seren',
    mood: 'triumph',
    text:
      'Your triumph over the Order of the Iron Revenant echoes in taverns from Bilgewater to Demacia. All XP, Battle Pass progress, currency, weapons, and relics you earned are permanently bound to your main Character Sheet. You may freely continue exploring Runeterra, fighting Arena contracts, or revisiting allies!',
    choices: [
      {
        id: 'victory_to_piltover',
        label: 'Return to Piltover Academy',
        tone: 'gold',
        travelToRegion: 'piltover',
      },
      {
        id: 'victory_rematch_herald',
        label: 'Challenge an Echo of the Iron Herald again (Repeatable Trial)',
        sublabel: 'Re-fight the Boss for XP, Gold & Battle Pass XP',
        tone: 'crimson',
        triggerBattleId: 'boss_mordekaiser_herald',
      },
    ],
  },
};

export interface SoloTavernRumor {
  id: string;
  npcId: string;
  headline: string;
  quote: string;
  regionHint: SoloRegionId;
}

export const SOLO_TAVERN_RUMORS: SoloTavernRumor[] = [
  {
    id: 'rum_1',
    npcId: 'barkeep_grimm',
    headline: 'Green Smoke Rising from Zaun Sump 9',
    quote:
      '“Heard two Piltover lift-guards swearing the sump vents were whispering in dead Noxian last night. Whatever’s humming down there, Nyx’s Firelights are knee-deep in it.”',
    regionHint: 'zaun',
  },
  {
    id: 'rum_2',
    npcId: 'captain_maren',
    headline: 'Ghost-Hulk Spotted off Dead Man’s Reef',
    quote:
      '“No sails, no oars, and barnacles glowing bright teal. My harpooners won’t touch it without a proper champion leading the boarding party.”',
    regionHint: 'bilgewater',
  },
  {
    id: 'rum_3',
    npcId: 'shaman_torvald',
    headline: 'True Ice Turning Black in the Freljord',
    quote:
      '“Old Kragor always had more muscle than sense, but trading with iron-robed priests? The Hearth-Ram’s fire will be needed to break his chill.”',
    regionHint: 'freljord',
  },
  {
    id: 'rum_4',
    npcId: 'archivist_seren',
    headline: 'Secret of the Mortal Name',
    quote:
      '“If you shatter four or more Soul Anchors, return to my Piltover archive before assaulting Noxus. I have nearly translated the Revenant’s true mortal name.”',
    regionHint: 'piltover',
  },
  {
    id: 'rum_5',
    npcId: 'envoy_velia',
    headline: 'A Velvet Invitation in Noxus',
    quote:
      '“Do not mistake the Black Rose’s help for charity, darling. We simply prefer living empires over Mordekaiser’s graveyard of iron.”',
    regionHint: 'noxus',
  },
];

export function createDefaultIronReturnCampaign(): SoloCampaignDocument {
  const regionEntryScenes: Partial<Record<SoloRegionId, string>> = {};
  const regionRevisitScenes: Partial<Record<SoloRegionId, string>> = {};
  SOLO_REGION_LIST.forEach((r) => {
    regionEntryScenes[r.id] = r.entrySceneId;
    if (r.revisitSceneId) regionRevisitScenes[r.id] = r.revisitSceneId;
  });
  return {
    id: 'iron_return',
    title: 'The Iron Return: The 5 Runestones',
    subtitle: 'Campaign 1 · 10-Chapter Open-World Saga',
    description:
      'Roam all 14 story regions of Runeterra, build bonds with iconic companions, complete regional side quests, and shatter five corrupted Soul Anchors before leading your War Coalition into the Immortal Bastion.',
    published: true,
    isDefault: true,
    startRegionId: 'piltover',
    startSceneId: 'piltover_intro',
    regionEntryScenes,
    regionRevisitScenes,
    scenes: {
      ...SOLO_STORY_SCENES,
      ...SOLO_OPEN_WORLD_SCENES,
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

export function getDefaultSoloNpcs(): Record<string, SoloNpcDocument> {
  const map: Record<string, SoloNpcDocument> = {};
  Object.values(SOLO_NPCS).forEach((npc) => {
    map[npc.id] = {
      id: npc.id,
      name: npc.name,
      title: npc.title,
      role: npc.title,
      faction: npc.faction,
      regionId: npc.regionId,
      portraitUrl: npc.defaultPortrait,
      sigil: npc.sigil,
      accentHex: npc.accentHex,
      bio: npc.bio,
      isCustom: false,
    };
  });
  return map;
}

export function createInitialSoloProgress(char: Character, campaign?: SoloCampaignDocument): SoloStoryProgress {
  const activeCamp = campaign || createDefaultIronReturnCampaign();
  const startReg = SOLO_REGIONS[activeCamp.startRegionId] || SOLO_REGION_LIST[0];
  return {
    characterId: char.id,
    characterName: char.name,
    playerName: char.player || '',
    portrait: char.portrait || '',
    campaignId: activeCamp.id,
    campaignTitle: activeCamp.title,
    currentRegionId: activeCamp.startRegionId,
    currentSceneId: activeCamp.startSceneId,
    chapter: activeCamp.scenes[activeCamp.startSceneId]?.chapter || 1,
    runestonesCollected: [],
    visitedRegions: [activeCamp.startRegionId],
    completedScenes: [],
    flags: {},
    npcTrust:
      activeCamp.id === 'iron_return'
        ? { archivist_seren: 1, barkeep_grimm: 1 }
        : {},
    clues:
      activeCamp.id === 'iron_return'
        ? ['Archivist Seren summoned you to Piltover Academy regarding five glowing Runestones.']
        : [`Embarked on ${activeCamp.title} in ${startReg.name}.`],
    choicesMade: [],
    storyLog: [
      {
        id: `log-start-${Date.now()}`,
        timestamp: new Date().toISOString(),
        regionId: activeCamp.startRegionId,
        category: 'dialogue',
        text: `${char.name} began ${activeCamp.title} in ${startReg.name}.`,
      },
    ],
    recentBattleLogs: [],
    campaignSnapshots: {},
    liveMapPos: { x: startReg.x, y: startReg.y },
    travelDestinationId: null,
    isTraveling: false,
    ambushPending: false,
    campaignCompleted: false,
    battlesWonSolo: 0,
    warReadiness: 0,
    recruitedAllies: [],
    completedSideQuests: [],
    tavernChattedNpcs: [],
    storyResetEpoch: SOLO_STORY_RESET_EPOCH,
    updatedAt: new Date().toISOString(),
  };
}

export function getCharacterSkillModifier(char: Character, skillKey: string, ability: keyof StatScores): {
  abilityMod: number;
  profBonus: number;
  proficient: boolean;
  totalMod: number;
} {
  const score = Number(char.stats?.[ability] ?? 10);
  const abilityMod = Math.floor((score - 10) / 2);
  const profBonus = 2 + Math.floor((Math.max(1, char.level || 1) - 1) / 4);
  const proficient = Boolean(char.skills?.[skillKey]);
  return {
    abilityMod,
    profBonus,
    proficient,
    totalMod: abilityMod + (proficient ? profBonus : 0),
  };
}

const SOLO_LEVEL_XP_THRESHOLDS = [
  0,      // Lv 1 start
  650,    // Lv 1 -> 2 (+650)
  1750,   // Lv 2 -> 3 (+1,100)
  3400,   // Lv 3 -> 4 (+1,650)
  5700,   // Lv 4 -> 5 (+2,300)
  8800,   // Lv 5 -> 6 (+3,100)
  12800,  // Lv 6 -> 7 (+4,000)
  17800,  // Lv 7 -> 8 (+5,000)
  24000,  // Lv 8 -> 9 (+6,200)
  31500,  // Lv 9 -> 10 (+7,500)
];

export interface LevelUpMilestone {
  level: number;
  title: string;
  perkSummary: string;
  bonusHp: number;
  bonusMana: number;
  bonusAc: number;
  primaryStatBonus: number;
  secondaryStatBonus: number;
  bonusGold: number;
}

export function getLevelUpMilestone(level: number): LevelUpMilestone {
  const presets: Record<number, Omit<LevelUpMilestone, 'level'>> = {
    2: {
      title: 'Runeterran Initiate',
      perkSummary: '+1 Primary Attribute · +8 Max HP · +4 Max Mana · +100 GG Purse',
      bonusHp: 8,
      bonusMana: 4,
      bonusAc: 0,
      primaryStatBonus: 1,
      secondaryStatBonus: 0,
      bonusGold: 100,
    },
    3: {
      title: 'Battle-Hardened',
      perkSummary: '+1 Armor Class (AC) · +14 Max HP · +4 Max Mana · Combat Reflexes Unlocked',
      bonusHp: 14,
      bonusMana: 4,
      bonusAc: 1,
      primaryStatBonus: 0,
      secondaryStatBonus: 0,
      bonusGold: 150,
    },
    4: {
      title: 'Ability Score Awakening',
      perkSummary: '+1 Primary & +1 Secondary Attribute · +10 Max HP · +5 Max Mana',
      bonusHp: 10,
      bonusMana: 5,
      bonusAc: 0,
      primaryStatBonus: 1,
      secondaryStatBonus: 1,
      bonusGold: 200,
    },
    5: {
      title: 'Champion Ascension',
      perkSummary: '+1 Proficiency Tier · +20 Max HP · +10 Max Mana · +1 Primary Stat',
      bonusHp: 20,
      bonusMana: 10,
      bonusAc: 0,
      primaryStatBonus: 1,
      secondaryStatBonus: 0,
      bonusGold: 300,
    },
    6: {
      title: 'Tactical Mastery',
      perkSummary: '+1 Armor Class (AC) · +1 Primary Attribute · +12 Max HP · +5 Max Mana',
      bonusHp: 12,
      bonusMana: 5,
      bonusAc: 1,
      primaryStatBonus: 1,
      secondaryStatBonus: 0,
      bonusGold: 350,
    },
    7: {
      title: 'Runic Resonance',
      perkSummary: '+12 Max Mana · +10 Max HP · +1 Secondary Attribute',
      bonusHp: 10,
      bonusMana: 12,
      bonusAc: 0,
      primaryStatBonus: 0,
      secondaryStatBonus: 1,
      bonusGold: 400,
    },
    8: {
      title: 'Veteran Warlord',
      perkSummary: '+1 Primary & +1 Secondary Attribute · +18 Max HP · +6 Max Mana',
      bonusHp: 18,
      bonusMana: 6,
      bonusAc: 0,
      primaryStatBonus: 1,
      secondaryStatBonus: 1,
      bonusGold: 500,
    },
    9: {
      title: 'Mythic Resolve',
      perkSummary: '+1 Armor Class (AC) · +20 Max HP · +8 Max Mana',
      bonusHp: 20,
      bonusMana: 8,
      bonusAc: 1,
      primaryStatBonus: 0,
      secondaryStatBonus: 0,
      bonusGold: 600,
    },
    10: {
      title: 'Legend of Runeterra',
      perkSummary: '+2 Primary Attribute · +26 Max HP · +14 Max Mana · +1,000 GG Crown Grant',
      bonusHp: 26,
      bonusMana: 14,
      bonusAc: 0,
      primaryStatBonus: 2,
      secondaryStatBonus: 0,
      bonusGold: 1000,
    },
  };

  if (presets[level]) {
    return { level, ...presets[level] };
  }

  const isEven = level % 2 === 0;
  return {
    level,
    title: level >= 15 ? `Ascended Paragon (Lv.${level})` : `Grandmaster Tier (Lv.${level})`,
    perkSummary: isEven
      ? `+1 Primary Attribute · +16 Max HP · +8 Max Mana · +500 GG`
      : `+1 Armor Class (AC) · +18 Max HP · +8 Max Mana · +500 GG`,
    bonusHp: isEven ? 16 : 18,
    bonusMana: 8,
    bonusAc: isEven ? 0 : 1,
    primaryStatBonus: isEven ? 1 : 0,
    secondaryStatBonus: 0,
    bonusGold: 500,
  };
}

export function getXpThresholdForCurrentLevel(level: number): number {
  const lv = Math.max(1, level || 1);
  if (lv <= SOLO_LEVEL_XP_THRESHOLDS.length) {
    return SOLO_LEVEL_XP_THRESHOLDS[lv - 1];
  }
  return 31500 + (lv - 10) * 9500;
}

export function getXpThresholdForNextLevel(level: number): number {
  const lv = Math.max(1, level || 1);
  if (lv < SOLO_LEVEL_XP_THRESHOLDS.length) {
    return SOLO_LEVEL_XP_THRESHOLDS[lv];
  }
  return 31500 + (lv - 9) * 9500;
}

/**
 * Helper to apply Solo & Co-op Story rewards permanently onto a Character object
 * (XP with challenging curve & rewarding milestone stat/AC unlocks, currency, ledger, loot, HP/Mana).
 */
export function applySoloRewardsToCharacter(
  char: Character,
  grant: SoloRewardGrant,
  sourceNote: string
): { updated: Character; leveledUp: boolean; levelMilestone?: LevelUpMilestone; summaryParts: string[] } {
  const summaryParts: string[] = [];
  const nextWallet = { ...(char.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 }) };
  const nextLedger = [...(char.ledger || [])];
  const today = new Date().toISOString().slice(0, 10);

  if (grant.goldGears && grant.goldGears !== 0) {
    nextWallet.goldGears = Math.max(0, (nextWallet.goldGears || 0) + grant.goldGears);
    nextLedger.unshift({
      id: `solo-gg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      currency: 'goldGears',
      amount: Math.abs(grant.goldGears),
      direction: grant.goldGears >= 0 ? 'earn' : 'spend',
      note: `[Story] ${sourceNote}`,
      date: today,
    });
    summaryParts.push(`${grant.goldGears > 0 ? '+' : ''}${grant.goldGears} GG`);
  }
  if (grant.silverSerpents && grant.silverSerpents !== 0) {
    nextWallet.silverSerpents = Math.max(0, (nextWallet.silverSerpents || 0) + grant.silverSerpents);
    summaryParts.push(`+${grant.silverSerpents} SS`);
  }
  if (grant.hexCrystals && grant.hexCrystals !== 0) {
    nextWallet.hexCrystals = Math.max(0, (nextWallet.hexCrystals || 0) + grant.hexCrystals);
    summaryParts.push(`+${grant.hexCrystals} Hex`);
  }

  let nextXp = Number(char.xp || 0);
  let nextLevel = Math.max(1, Number(char.level || 1));
  let nextMaxHp = Math.max(10, Number(char.maxHp || 20));
  let nextHp = Number(char.hp ?? nextMaxHp);
  let nextMaxMana = Math.max(10, Number(char.maxMana || 15));
  let nextMana = Number(char.mana ?? nextMaxMana);
  let nextAc = Math.max(10, Number(char.ac || 12));
  const nextStats = {
    str: Number(char.stats?.str || 10),
    dex: Number(char.stats?.dex || 10),
    con: Number(char.stats?.con || 10),
    int: Number(char.stats?.int || 10),
    wis: Number(char.stats?.wis || 10),
    cha: Number(char.stats?.cha || 10),
  };
  const nextMilestones = Array.isArray(char.milestones) ? [...char.milestones] : [];
  const nextXpLog = [...(char.xpLog || [])];
  let leveledUp = false;
  let levelMilestone: LevelUpMilestone | undefined;

  if (grant.xp && grant.xp > 0) {
    const safeXp = Math.max(1, Math.min(350, Math.round(grant.xp)));
    nextXp += safeXp;
    nextXpLog.unshift({
      amount: safeXp,
      note: `[Story] ${sourceNote}`,
      date: today,
    });
    summaryParts.push(`+${safeXp} XP`);
    // Cap at most +1 level-up per single action so progression stays earned and deliberate
    if (nextXp >= getXpThresholdForNextLevel(nextLevel) && nextLevel < 20) {
      nextLevel += 1;
      const milestone = getLevelUpMilestone(nextLevel);
      levelMilestone = milestone;
      nextMaxHp += milestone.bonusHp;
      nextMaxMana += milestone.bonusMana;
      nextAc += milestone.bonusAc;
      nextHp = nextMaxHp;
      nextMana = nextMaxMana;

      // Apply meaningful primary & secondary attribute gains (capped at 22)
      const rankedStatKeys = [...(['str', 'dex', 'con', 'int', 'wis', 'cha'] as const)].sort(
        (a, b) => nextStats[b] - nextStats[a]
      );
      if (milestone.primaryStatBonus > 0) {
        const primaryKey = rankedStatKeys[0];
        nextStats[primaryKey] = Math.min(22, nextStats[primaryKey] + milestone.primaryStatBonus);
      }
      if (milestone.secondaryStatBonus > 0) {
        const secondaryKey = rankedStatKeys[1];
        nextStats[secondaryKey] = Math.min(22, nextStats[secondaryKey] + milestone.secondaryStatBonus);
      }
      if (milestone.bonusGold > 0) {
        nextWallet.goldGears = (nextWallet.goldGears || 0) + milestone.bonusGold;
      }

      nextMilestones.unshift({
        id: `lv-milestone-${nextLevel}-${Date.now()}`,
        title: `Level ${nextLevel}: ${milestone.title}`,
        description: milestone.perkSummary,
        dateOrEra: today,
        category: 'triumph',
      });
      summaryParts.push(`LEVEL UP! Lv.${nextLevel} (${milestone.title})`);
      leveledUp = true;
    }
  }

  if (grant.healHp && grant.healHp > 0) {
    nextHp = Math.min(nextMaxHp, nextHp + grant.healHp);
    summaryParts.push(`+${grant.healHp} HP`);
  }
  if (grant.damageHp && grant.damageHp > 0) {
    nextHp = Math.max(1, nextHp - grant.damageHp);
    summaryParts.push(`-${grant.damageHp} HP`);
  }
  if (grant.restoreMana && grant.restoreMana > 0) {
    nextMana = Math.min(nextMaxMana, nextMana + grant.restoreMana);
    summaryParts.push(`+${grant.restoreMana} Mana`);
  }
  if (grant.drainMana && grant.drainMana > 0) {
    nextMana = Math.max(0, nextMana - grant.drainMana);
    summaryParts.push(`-${grant.drainMana} Mana`);
  }

  let nextInventory = Array.isArray(char.inventory) ? [...char.inventory] : [];
  if (grant.itemName && grant.itemName.trim()) {
    const cleanName = grant.itemName.trim();
    const shouldAdd = grant.allowDuplicateItem ? true : !nextInventory.includes(cleanName);
    if (shouldAdd) {
      nextInventory.push(cleanName);
      summaryParts.push(`Loot: ${cleanName}`);
    }
  }
  if (Array.isArray(grant.bonusItems) && grant.bonusItems.length > 0) {
    grant.bonusItems.forEach((raw) => {
      const cleanBonus = String(raw || '').trim();
      if (!cleanBonus) return;
      nextInventory.push(cleanBonus);
      summaryParts.push(`Supply: ${cleanBonus}`);
    });
  }
  if (grant.removeItemName) {
    const idx = nextInventory.findIndex((i) => i.toLowerCase() === grant.removeItemName!.toLowerCase());
    if (idx >= 0) {
      nextInventory = nextInventory.filter((_, i) => i !== idx);
      summaryParts.push(`Removed: ${grant.removeItemName}`);
    }
  }

  const nextWeapons = Array.isArray(char.equippedWeapons) ? [...char.equippedWeapons] : [];
  if (grant.weapon) {
    const exists = nextWeapons.some((w) => w.name.toLowerCase() === grant.weapon!.name.toLowerCase());
    if (!exists) {
      nextWeapons.push({
        name: grant.weapon.name,
        category: grant.weapon.category,
        damageDice: grant.weapon.damageDice,
        damageType: grant.weapon.damageType,
        keyAbility: grant.weapon.keyAbility,
        properties: grant.weapon.properties,
        proficient: true,
      });
      summaryParts.push(`Weapon: ${grant.weapon.name}`);
    }
    const inInv = nextInventory.some((i) => i.toLowerCase() === grant.weapon!.name.toLowerCase());
    if (!inInv) {
      nextInventory.push(grant.weapon.name);
    }
  }

  const updated: Character = {
    ...char,
    level: nextLevel,
    xp: nextXp,
    xpLog: nextXpLog.slice(0, 60),
    hp: nextHp,
    maxHp: nextMaxHp,
    mana: nextMana,
    maxMana: nextMaxMana,
    ac: nextAc,
    stats: nextStats,
    milestones: nextMilestones.slice(0, 40),
    wallet: nextWallet,
    ledger: nextLedger.slice(0, 80),
    inventory: nextInventory,
    equippedWeapons: nextWeapons,
    updatedAt: new Date().toISOString(),
  };

  return { updated, leveledUp, levelMilestone, summaryParts };
}
