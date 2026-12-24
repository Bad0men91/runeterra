import { CampaignState, Character, ChampionMasteryStats } from '../types';

export type TitleRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';

export type TitleCategory =
  | 'Combat & Crits'
  | 'Boss & Slayer'
  | 'Explorer & Regions'
  | 'Quests & Lore'
  | 'Arcane & Hextech'
  | 'Arena & Bounties'
  | 'Forge & Masterwork'
  | 'Legendary & Mythic';

export interface UnlockableTitleDef {
  id: string;
  name: string;
  category: TitleCategory;
  rarity: TitleRarity;
  requirementText: string;
  description: string;
  checkUnlocked: (stats: ChampionMasteryStats, char: Character, campaign: CampaignState) => boolean;
}

export interface MasteryLevelInfo {
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  rankName: string;
  points: number;
  currentFloor: number;
  nextThreshold: number | null;
  progressPct: number;
  accentHex: string;
  secondaryHex: string;
  ringClass: string;
}

export const MASTERY_THRESHOLDS: Array<{
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  points: number;
  rankName: string;
  accentHex: string;
  secondaryHex: string;
  ringClass: string;
}> = [
  { level: 1, points: 0, rankName: 'Runeterran Initiate', accentHex: '#94a3b8', secondaryHex: '#475569', ringClass: 'border-slate-400/70 text-slate-200' },
  { level: 2, points: 100, rankName: 'Ironclad Vanguard', accentHex: '#cd7f32', secondaryHex: '#78350f', ringClass: 'border-amber-600/80 text-amber-200' },
  { level: 3, points: 260, rankName: 'Silver Tactician', accentHex: '#cbd5e1', secondaryHex: '#64748b', ringClass: 'border-slate-300/80 text-slate-100' },
  { level: 4, points: 500, rankName: 'Gilded Veteran', accentHex: '#f59e0b', secondaryHex: '#92400e', ringClass: 'border-amber-400 text-amber-200' },
  { level: 5, points: 850, rankName: 'Crimson Ascendant', accentHex: '#f43f5e', secondaryHex: '#881337', ringClass: 'border-rose-400 text-rose-200' },
  { level: 6, points: 1350, rankName: 'Violet Grandmaster', accentHex: '#c084fc', secondaryHex: '#581c87', ringClass: 'border-purple-400 text-purple-200' },
  { level: 7, points: 2000, rankName: 'Hextech Legend', accentHex: '#0ac8b9', secondaryHex: '#0f766e', ringClass: 'border-[#0ac8b9] text-[#0ac8b9]' },
];

export function getNormalizedMasteryStats(char: Character, campaign?: CampaignState): ChampionMasteryStats {
  const raw = char.mastery;
  const completedCampaignQuests = (campaign?.quests || []).filter((q) => q.status === 'Completed').length;
  const visitedSet = new Set<string>(raw?.regionsVisited || []);
  if (char.currentLocationId) visitedSet.add(char.currentLocationId);
  if (campaign?.partyLocationId) visitedSet.add(campaign.partyLocationId);

  const totalCrits = Math.max(0, Number(raw?.totalCrits) || 0);
  const bossesSlain = Math.max(0, Number(raw?.bossesSlain) || 0);
  const enemiesSlain = Math.max(0, Number(raw?.enemiesSlain) || 0);
  const regionsVisited = Array.from(visitedSet);
  const questsFinished = Math.max(Number(raw?.questsFinished) || 0, completedCampaignQuests);
  const battlesWon = Math.max(0, Number(raw?.battlesWon) || 0);
  const shutdownsClaimed = Math.max(0, Number(raw?.shutdownsClaimed) || 0);
  const restsTaken = Math.max(0, Number(raw?.restsTaken) || 0);
  const masterworksForged = Math.max(
    Number(raw?.masterworksForged) || 0,
    Object.values(char.itemEvolutions || {}).filter((e) => e.isMasterwork).length
  );

  const milestoneBonus = (char.milestones?.length || 0) * 20;
  const levelBonus = Math.max(0, (char.level || 1) - 1) * 55;
  const computedPoints =
    totalCrits * 28 +
    bossesSlain * 140 +
    enemiesSlain * 24 +
    regionsVisited.length * 45 +
    questsFinished * 90 +
    battlesWon * 70 +
    shutdownsClaimed * 110 +
    restsTaken * 18 +
    masterworksForged * 160 +
    milestoneBonus +
    levelBonus;

  return {
    totalCrits,
    bossesSlain,
    enemiesSlain,
    regionsVisited,
    questsFinished,
    battlesWon,
    shutdownsClaimed,
    restsTaken,
    masterworksForged,
    masteryPoints: Math.max(computedPoints, Number(raw?.masteryPoints) || 0),
  };
}

export function computeMasteryLevel(stats: ChampionMasteryStats): MasteryLevelInfo {
  const pts = stats.masteryPoints;
  let current = MASTERY_THRESHOLDS[0];
  let next: (typeof MASTERY_THRESHOLDS)[number] | null = MASTERY_THRESHOLDS[1];

  for (let i = 0; i < MASTERY_THRESHOLDS.length; i++) {
    if (pts >= MASTERY_THRESHOLDS[i].points) {
      current = MASTERY_THRESHOLDS[i];
      next = MASTERY_THRESHOLDS[i + 1] || null;
    }
  }

  const progressPct = next
    ? Math.min(100, Math.round(((pts - current.points) / Math.max(1, next.points - current.points)) * 100))
    : 100;

  return {
    level: current.level,
    rankName: current.rankName,
    points: pts,
    currentFloor: current.points,
    nextThreshold: next ? next.points : null,
    progressPct,
    accentHex: current.accentHex,
    secondaryHex: current.secondaryHex,
    ringClass: current.ringClass,
  };
}

const hasKw = (char: Character, kw: string) =>
  `${char.race || ''} ${char.className || ''} ${char.currentLocationId || ''} ${char.backstory || ''} ${char.notes || ''} ${(char.knownSpells || []).join(' ')} ${(char.inventory || []).join(' ')}`
    .toLowerCase()
    .includes(kw.toLowerCase());

/**
 * 100 Authentic Unlockable Runeterra Titles across 8 milestone disciplines.
 */
export const UNLOCKABLE_TITLES: UnlockableTitleDef[] = [
  // ======================== 1. COMBAT & CRITS (15) ========================
  {
    id: 'title_first_blood',
    name: 'First Blood',
    category: 'Combat & Crits',
    rarity: 'Common',
    requirementText: 'Slay 1 enemy in the Battle Arena',
    description: 'First to draw steel and claim a takedown on the battlefield.',
    checkUnlocked: (s) => s.enemiesSlain >= 1,
  },
  {
    id: 'title_sharp_edge',
    name: 'Keen-Edged Striker',
    category: 'Combat & Crits',
    rarity: 'Common',
    requirementText: 'Land 1 Critical Hit',
    description: 'Your strikes find every seam in enemy plate.',
    checkUnlocked: (s) => s.totalCrits >= 1,
  },
  {
    id: 'title_nat20_savant',
    name: 'Precision Duelist',
    category: 'Combat & Crits',
    rarity: 'Rare',
    requirementText: 'Land 3 Critical Hits',
    description: 'Famed across Runeterran arenas for surgical, lethal precision.',
    checkUnlocked: (s) => s.totalCrits >= 3,
  },
  {
    id: 'title_executioner',
    name: 'Noxian Executioner',
    category: 'Combat & Crits',
    rarity: 'Rare',
    requirementText: 'Land 5 Critical Hits',
    description: 'Merciless finishers worthy of the Trifarian Reckoning Pits.',
    checkUnlocked: (s) => s.totalCrits >= 5,
  },
  {
    id: 'title_heartseeker',
    name: 'Heartseeker',
    category: 'Combat & Crits',
    rarity: 'Epic',
    requirementText: 'Land 10 Critical Hits',
    description: 'Ten perfect strikes etched into arena legend.',
    checkUnlocked: (s) => s.totalCrits >= 10,
  },
  {
    id: 'title_infinity_blade',
    name: 'Edge of Infinity',
    category: 'Combat & Crits',
    rarity: 'Epic',
    requirementText: 'Land 15 Critical Hits',
    description: 'Every swing carries the devastating weight of an Infinity Edge.',
    checkUnlocked: (s) => s.totalCrits >= 15,
  },
  {
    id: 'title_crit_lord',
    name: 'Sovereign of Twenties',
    category: 'Combat & Crits',
    rarity: 'Legendary',
    requirementText: 'Land 25 Critical Hits',
    description: 'Fate itself bends toward your weapon on every roll.',
    checkUnlocked: (s) => s.totalCrits >= 25,
  },
  {
    id: 'title_vanguard_shield',
    name: 'Demacian Bulwark',
    category: 'Combat & Crits',
    rarity: 'Rare',
    requirementText: 'Reach 16+ AC or win 2 battles',
    description: 'An unbreakable wall of white petricite steel.',
    checkUnlocked: (s, c) => c.ac >= 16 || s.battlesWon >= 2,
  },
  {
    id: 'title_skirmisher',
    name: 'Rift Skirmisher',
    category: 'Combat & Crits',
    rarity: 'Common',
    requirementText: 'Slay 3 enemies',
    description: 'Battle-tested in fast skirmishes across the Rift.',
    checkUnlocked: (s) => s.enemiesSlain >= 3,
  },
  {
    id: 'title_warmonger',
    name: 'Trifarian Warmonger',
    category: 'Combat & Crits',
    rarity: 'Rare',
    requirementText: 'Slay 10 enemies',
    description: 'Ten foes broken beneath your relentless advance.',
    checkUnlocked: (s) => s.enemiesSlain >= 10,
  },
  {
    id: 'title_blood_reaver',
    name: 'Crimson Reaver',
    category: 'Combat & Crits',
    rarity: 'Epic',
    requirementText: 'Slay 20 enemies',
    description: 'A hurricane of crimson steel dreaded by raiders and warbands.',
    checkUnlocked: (s) => s.enemiesSlain >= 20,
  },
  {
    id: 'title_centurion',
    name: 'Immortal Centurion',
    category: 'Combat & Crits',
    rarity: 'Legendary',
    requirementText: 'Slay 40 enemies',
    description: 'Countless foes have fallen before your banner.',
    checkUnlocked: (s) => s.enemiesSlain >= 40,
  },
  {
    id: 'title_arena_victor',
    name: 'Arena Victor',
    category: 'Combat & Crits',
    rarity: 'Common',
    requirementText: 'Win 1 Battle Arena encounter',
    description: 'Stood triumphant when the dust cleared.',
    checkUnlocked: (s) => s.battlesWon >= 1,
  },
  {
    id: 'title_undefeated',
    name: 'Unbroken Champion',
    category: 'Combat & Crits',
    rarity: 'Epic',
    requirementText: 'Win 5 Battle Arena encounters',
    description: 'Five consecutive campaigns of arena dominance.',
    checkUnlocked: (s) => s.battlesWon >= 5,
  },
  {
    id: 'title_war_incarnate',
    name: 'Aspect of War',
    category: 'Combat & Crits',
    rarity: 'Mythic',
    requirementText: 'Win 12 battles & land 20 crits',
    description: 'A mortal vessel blazing with the fury of Mount Targon.',
    checkUnlocked: (s) => s.battlesWon >= 12 && s.totalCrits >= 20,
  },

  // ======================== 2. BOSS & SLAYER (14) ========================
  {
    id: 'title_baron_slayer',
    name: 'Baron Slayer',
    category: 'Boss & Slayer',
    rarity: 'Legendary',
    requirementText: 'Slay 1 Raid Boss or Villain',
    description: 'Crowned in purple Void fire after felling a titanic apex monster.',
    checkUnlocked: (s) => s.bossesSlain >= 1,
  },
  {
    id: 'title_drake_hunter',
    name: 'Elemental Drake Hunter',
    category: 'Boss & Slayer',
    rarity: 'Rare',
    requirementText: 'Slay 2 Bosses or 6 enemies',
    description: 'Tracked and felled the elemental drakes of the Rift.',
    checkUnlocked: (s) => s.bossesSlain >= 2 || s.enemiesSlain >= 6,
  },
  {
    id: 'title_herald_breaker',
    name: 'Rift Herald Breaker',
    category: 'Boss & Slayer',
    rarity: 'Rare',
    requirementText: 'Slay 2 Bosses',
    description: 'Shattered the Eye of the Herald before it breached the walls.',
    checkUnlocked: (s) => s.bossesSlain >= 2,
  },
  {
    id: 'title_titan_bane',
    name: 'Colossus Bane',
    category: 'Boss & Slayer',
    rarity: 'Epic',
    requirementText: 'Slay 3 Bosses',
    description: 'No monstrous warlord stands tall when you draw steel.',
    checkUnlocked: (s) => s.bossesSlain >= 3,
  },
  {
    id: 'title_ruination_breaker',
    name: 'Breaker of the Ruination',
    category: 'Boss & Slayer',
    rarity: 'Epic',
    requirementText: 'Slay 4 Bosses',
    description: 'Turned back the Black Mist and defied the Ruined King.',
    checkUnlocked: (s) => s.bossesSlain >= 4,
  },
  {
    id: 'title_darkin_silencer',
    name: 'Darkin Silencer',
    category: 'Boss & Slayer',
    rarity: 'Legendary',
    requirementText: 'Slay 5 Bosses',
    description: 'Subdued ancient blood-forged weapons that sought to end the world.',
    checkUnlocked: (s) => s.bossesSlain >= 5,
  },
  {
    id: 'title_iron_revenant_bane',
    name: 'Revenant Vanquisher',
    category: 'Boss & Slayer',
    rarity: 'Legendary',
    requirementText: 'Slay 7 Bosses',
    description: 'Even the Iron Revenant remembers the sting of your blade.',
    checkUnlocked: (s) => s.bossesSlain >= 7,
  },
  {
    id: 'title_elder_slayer',
    name: 'Elder Dragon Executioner',
    category: 'Boss & Slayer',
    rarity: 'Legendary',
    requirementText: 'Slay 10 Bosses',
    description: 'Bathed in Elder flame and survived to wear its mantle.',
    checkUnlocked: (s) => s.bossesSlain >= 10,
  },
  {
    id: 'title_void_purger',
    name: 'Scourge of the Void',
    category: 'Boss & Slayer',
    rarity: 'Epic',
    requirementText: 'Slay 3 Bosses & land 8 Crits',
    description: 'Sealed screaming Icathian rifts with steel and starlight.',
    checkUnlocked: (s) => s.bossesSlain >= 3 && s.totalCrits >= 8,
  },
  {
    id: 'title_monster_hunter',
    name: 'Runeterran Beast-Hunter',
    category: 'Boss & Slayer',
    rarity: 'Common',
    requirementText: 'Slay 5 enemies',
    description: 'Knows every weak point from Razorbeaks to Voidborn.',
    checkUnlocked: (s) => s.enemiesSlain >= 5,
  },
  {
    id: 'title_kraken_breaker',
    name: 'Sea-Monster Harpooner',
    category: 'Boss & Slayer',
    rarity: 'Rare',
    requirementText: 'Slay 1 Boss or reach Level 4',
    description: 'Feared from the Slaughter Docks to the Guardian’s Sea.',
    checkUnlocked: (s, c) => s.bossesSlain >= 1 || c.level >= 4,
  },
  {
    id: 'title_watcher_ward',
    name: 'Warden Against the Watchers',
    category: 'Boss & Slayer',
    rarity: 'Mythic',
    requirementText: 'Slay 12 Bosses',
    description: 'Stood atop the Howling Abyss and kept the frozen terrors entombed.',
    checkUnlocked: (s) => s.bossesSlain >= 12,
  },
  {
    id: 'title_sentinel_of_light',
    name: 'Sentinel of Light',
    category: 'Boss & Slayer',
    rarity: 'Epic',
    requirementText: 'Slay 2 Bosses & finish 2 Quests',
    description: 'Wielder of relic-stone light against encroaching darkness.',
    checkUnlocked: (s) => s.bossesSlain >= 2 && s.questsFinished >= 2,
  },
  {
    id: 'title_god_killer',
    name: 'Deicide',
    category: 'Boss & Slayer',
    rarity: 'Mythic',
    requirementText: 'Slay 15 Bosses',
    description: 'Even celestial Aspects speak your name in hushed awe.',
    checkUnlocked: (s) => s.bossesSlain >= 15,
  },

  // ======================== 3. EXPLORER & REGIONS (14) ========================
  {
    id: 'title_wayfarer',
    name: 'Runeterra Wayfarer',
    category: 'Explorer & Regions',
    rarity: 'Common',
    requirementText: 'Visit 1 region on the map',
    description: 'First footsteps beyond the familiar walls of home.',
    checkUnlocked: (s) => s.regionsVisited.length >= 1,
  },
  {
    id: 'title_piltover_envoy',
    name: 'Envoy of Progress',
    category: 'Explorer & Regions',
    rarity: 'Common',
    requirementText: 'Visit Piltover or start in Piltover',
    description: 'Walked the sun-lit brass bridges of the City of Progress.',
    checkUnlocked: (s, c) => s.regionsVisited.some((r) => r.includes('piltover')) || hasKw(c, 'piltover'),
  },
  {
    id: 'title_zaun_runner',
    name: 'Sump Runner',
    category: 'Explorer & Regions',
    rarity: 'Common',
    requirementText: 'Visit Zaun or hail from the Undercity',
    description: 'Navigates the neon chem-haze and iron catwalks with ease.',
    checkUnlocked: (s, c) => s.regionsVisited.some((r) => r.includes('zaun')) || hasKw(c, 'zaun'),
  },
  {
    id: 'title_shadow_touched',
    name: 'Shadow-Touched',
    category: 'Explorer & Regions',
    rarity: 'Epic',
    requirementText: 'Brave the Shadow Isles or wield Shadow/Mist arts',
    description: 'Marked by the emerald chill of the Black Mist yet unbroken.',
    checkUnlocked: (s, c) =>
      s.regionsVisited.some((r) => r.includes('shadow') || r.includes('helia')) || hasKw(c, 'shadow'),
  },
  {
    id: 'title_iceborn_wanderer',
    name: 'Frost-Strider',
    category: 'Explorer & Regions',
    rarity: 'Rare',
    requirementText: 'Journey to the Freljord or hail as Iceborn',
    description: 'Endured sub-zero blizzards where steel shatters like glass.',
    checkUnlocked: (s, c) => s.regionsVisited.some((r) => r.includes('freljord')) || hasKw(c, 'freljord') || hasKw(c, 'iceborn'),
  },
  {
    id: 'title_first_lands_pilgrim',
    name: 'Pilgrim of the First Lands',
    category: 'Explorer & Regions',
    rarity: 'Rare',
    requirementText: 'Journey to Ionia or walk the Spirit Path',
    description: 'Heard the whispering ley-streams of the Ionian groves.',
    checkUnlocked: (s, c) => s.regionsVisited.some((r) => r.includes('ionia')) || hasKw(c, 'ionia') || hasKw(c, 'vastaya'),
  },
  {
    id: 'title_sun_disc_seeker',
    name: 'Sun-Disc Seeker',
    category: 'Explorer & Regions',
    rarity: 'Rare',
    requirementText: 'Explore Shurima or walk the Golden Sands',
    description: 'Uncovered buried Ascended obelisks beneath the desert dunes.',
    checkUnlocked: (s, c) => s.regionsVisited.some((r) => r.includes('shurima')) || hasKw(c, 'shurima'),
  },
  {
    id: 'title_bilgewater_corsair',
    name: 'Bilgewater Freebooter',
    category: 'Explorer & Regions',
    rarity: 'Rare',
    requirementText: 'Dock at Bilgewater or sail the Serpent Isles',
    description: 'Drinks with cutthroats and pays debts in Silver Serpents.',
    checkUnlocked: (s, c) => s.regionsVisited.some((r) => r.includes('bilgewater')) || hasKw(c, 'bilgewater'),
  },
  {
    id: 'title_targon_climber',
    name: 'Peak Climber of Targon',
    category: 'Explorer & Regions',
    rarity: 'Epic',
    requirementText: 'Ascend Mount Targon or visit 4 regions',
    description: 'Scaled the star-piercing slopes where mortals meet Aspects.',
    checkUnlocked: (s, c) => s.regionsVisited.some((r) => r.includes('targon')) || s.regionsVisited.length >= 4 || hasKw(c, 'targon'),
  },
  {
    id: 'title_ixtal_pathfinder',
    name: 'Axiomata Pathfinder',
    category: 'Explorer & Regions',
    rarity: 'Rare',
    requirementText: 'Enter Ixtal or visit 3 regions',
    description: 'Navigated the ancient emerald arcologies hidden in the jungle.',
    checkUnlocked: (s, c) => s.regionsVisited.some((r) => r.includes('ixtal')) || s.regionsVisited.length >= 3 || hasKw(c, 'ixtal'),
  },
  {
    id: 'title_bandle_guest',
    name: 'Friend of Bandlewood',
    category: 'Explorer & Regions',
    rarity: 'Rare',
    requirementText: 'Visit Bandle City or be a Yordle',
    description: 'Trusted with the secret shifting portals of the Bandlewood.',
    checkUnlocked: (s, c) => s.regionsVisited.some((r) => r.includes('bandle')) || hasKw(c, 'yordle'),
  },
  {
    id: 'title_realm_cartographer',
    name: 'Grand Cartographer',
    category: 'Explorer & Regions',
    rarity: 'Epic',
    requirementText: 'Visit 5 distinct Runeterra locations',
    description: 'Mapped trade roads, harbors, and wild frontiers across the continent.',
    checkUnlocked: (s) => s.regionsVisited.length >= 5,
  },
  {
    id: 'title_horizon_walker',
    name: 'Horizon Walker',
    category: 'Explorer & Regions',
    rarity: 'Legendary',
    requirementText: 'Visit 8 distinct Runeterra locations',
    description: 'No sea, desert, or blizzard has ever barred your road.',
    checkUnlocked: (s) => s.regionsVisited.length >= 8,
  },
  {
    id: 'title_world_strider',
    name: 'Master of Every Horizon',
    category: 'Explorer & Regions',
    rarity: 'Mythic',
    requirementText: 'Visit 12 distinct Runeterra locations',
    description: 'Your boots carry dust from every realm of Runeterra.',
    checkUnlocked: (s) => s.regionsVisited.length >= 12,
  },

  // ======================== 4. QUESTS & LORE (12) ========================
  {
    id: 'title_oathbound',
    name: 'Oathbound',
    category: 'Quests & Lore',
    rarity: 'Common',
    requirementText: 'Record 1 Character Milestone',
    description: 'Bound by word and deed to the adventuring vanguard.',
    checkUnlocked: (_, c) => (c.milestones?.length || 0) >= 1,
  },
  {
    id: 'title_quest_seeker',
    name: 'Contract Closer',
    category: 'Quests & Lore',
    rarity: 'Common',
    requirementText: 'Finish 1 Campaign Quest',
    description: 'When a bounty or charter is posted, you see it finished.',
    checkUnlocked: (s) => s.questsFinished >= 1,
  },
  {
    id: 'title_oathkeeper',
    name: 'Vanguard Oathkeeper',
    category: 'Quests & Lore',
    rarity: 'Rare',
    requirementText: 'Finish 3 Campaign Quests',
    description: 'Your promises carry the weight of Demacian gold.',
    checkUnlocked: (s) => s.questsFinished >= 3,
  },
  {
    id: 'title_chronicler',
    name: 'Runeterra Chronicler',
    category: 'Quests & Lore',
    rarity: 'Rare',
    requirementText: 'Log 4 Character Milestones',
    description: 'Keeper of triumphs, tragedies, and forgotten histories.',
    checkUnlocked: (_, c) => (c.milestones?.length || 0) >= 4,
  },
  {
    id: 'title_hero_of_the_realm',
    name: 'Hero of the Realm',
    category: 'Quests & Lore',
    rarity: 'Epic',
    requirementText: 'Finish 5 Campaign Quests',
    description: 'Bards from Demacia to Bilgewater sing of your deeds.',
    checkUnlocked: (s) => s.questsFinished >= 5,
  },
  {
    id: 'title_paragon_of_destiny',
    name: 'Paragon of Destiny',
    category: 'Quests & Lore',
    rarity: 'Legendary',
    requirementText: 'Finish 10 Campaign Quests',
    description: 'History turns upon the choices you make.',
    checkUnlocked: (s) => s.questsFinished >= 10,
  },
  {
    id: 'title_campfire_keeper',
    name: 'Hearth & Camp Keeper',
    category: 'Quests & Lore',
    rarity: 'Common',
    requirementText: 'Complete 1 Camp Rest in the Rest Hub',
    description: 'Steadies the squad’s morale around the glowing embers.',
    checkUnlocked: (s) => s.restsTaken >= 1,
  },
  {
    id: 'title_night_watchman',
    name: 'Vigilant Night-Watch',
    category: 'Quests & Lore',
    rarity: 'Rare',
    requirementText: 'Complete 4 Camp Rests',
    description: 'Nothing creeps through the wilderness unseen on your watch.',
    checkUnlocked: (s) => s.restsTaken >= 4,
  },
  {
    id: 'title_camp_quartermaster',
    name: 'Grand Quartermaster',
    category: 'Quests & Lore',
    rarity: 'Epic',
    requirementText: 'Complete 8 Camp Rests',
    description: 'Every blade honed, every flask brewed, every ally ready.',
    checkUnlocked: (s) => s.restsTaken >= 8,
  },
  {
    id: 'title_faction_diplomat',
    name: 'Council Emissary',
    category: 'Quests & Lore',
    rarity: 'Rare',
    requirementText: 'Reach Allied standing with any Faction',
    description: 'Trusted envoy among the ruling houses of Runeterra.',
    checkUnlocked: (_, __, camp) =>
      (camp?.factions || []).some((f) => f.reputation === 'Allied' || f.reputation === 'Exalted'),
  },
  {
    id: 'title_estate_lord',
    name: 'Landed Patron',
    category: 'Quests & Lore',
    rarity: 'Rare',
    requirementText: 'Own a Home or Estate in Runeterra',
    description: 'Holds keys to a sanctuary worthy of a true champion.',
    checkUnlocked: (_, c) => Boolean(c.home) || (c.estates?.length || 0) >= 1,
  },
  {
    id: 'title_golden_tycoon',
    name: 'Gilded Merchant-Prince',
    category: 'Quests & Lore',
    rarity: 'Epic',
    requirementText: 'Amass 500+ Gold Gears',
    description: 'Commands coffers deep enough to rival Piltover’s merchant clans.',
    checkUnlocked: (_, c) => (c.wallet?.goldGears || 0) + (c.bankVault?.goldGears || 0) >= 500,
  },

  // ======================== 5. ARCANE & HEXTECH (12) ========================
  {
    id: 'title_hextech_savant',
    name: 'Hextech Savant',
    category: 'Arcane & Hextech',
    rarity: 'Epic',
    requirementText: 'Know 3+ Spells or reach 15+ Intelligence',
    description: 'Bridges crystalline arcane science with deadly precision.',
    checkUnlocked: (_, c) => (c.knownSpells?.length || 0) >= 3 || (c.stats?.int || 10) >= 15,
  },
  {
    id: 'title_arcane_spark',
    name: 'Arcane Spark',
    category: 'Arcane & Hextech',
    rarity: 'Common',
    requirementText: 'Know at least 1 Spell',
    description: 'First attunement to the wild currents of Runeterra’s ley-lines.',
    checkUnlocked: (_, c) => (c.knownSpells?.length || 0) >= 1,
  },
  {
    id: 'title_rune_weaver',
    name: 'World Rune Weaver',
    category: 'Arcane & Hextech',
    rarity: 'Legendary',
    requirementText: 'Know 8+ Spells',
    description: 'Channels primordial glyphs that shaped the continents.',
    checkUnlocked: (_, c) => (c.knownSpells?.length || 0) >= 8,
  },
  {
    id: 'title_chemtech_alchemist',
    name: 'Chemtech Alchemist',
    category: 'Arcane & Hextech',
    rarity: 'Rare',
    requirementText: 'Carry 2+ Potions or brew consumables at camp',
    description: 'Concocts volatile tonics glowing with Zaunite brilliance.',
    checkUnlocked: (s, c) =>
      s.restsTaken >= 2 || (c.inventory || []).filter((i) => i.toLowerCase().includes('potion') || i.toLowerCase().includes('tonic')).length >= 2,
  },
  {
    id: 'title_hex_artificer',
    name: 'Piltover Prodigy',
    category: 'Arcane & Hextech',
    rarity: 'Rare',
    requirementText: 'Reach Level 3 with 14+ INT or WIS',
    description: 'Celebrated in the Academy halls for breakthroughs in Hextech.',
    checkUnlocked: (_, c) => c.level >= 3 && Math.max(c.stats?.int || 10, c.stats?.wis || 10) >= 14,
  },
  {
    id: 'title_starforged_mystic',
    name: 'Starforged Mystic',
    category: 'Arcane & Hextech',
    rarity: 'Epic',
    requirementText: 'Reach 25+ Max Mana',
    description: 'Draws boundless starlight directly from the Celestial Realm.',
    checkUnlocked: (_, c) => (c.maxMana || 0) >= 25,
  },
  {
    id: 'title_petricite_nullifier',
    name: 'Petricite Nullifier',
    category: 'Arcane & Hextech',
    rarity: 'Rare',
    requirementText: 'Reach Level 4 & own armor',
    description: 'Absorbs rogue sorcery and answers with disciplined steel.',
    checkUnlocked: (_, c) => c.level >= 4 && (c.equippedArmor?.length || 0) >= 1,
  },
  {
    id: 'title_spirit_blossom',
    name: 'Spirit Blossom Keeper',
    category: 'Arcane & Hextech',
    rarity: 'Rare',
    requirementText: 'Reach 14+ Wisdom or carry Spirit lore',
    description: 'Walks gently between the mortal world and the Spirit Realm.',
    checkUnlocked: (_, c) => (c.stats?.wis || 10) >= 14 || hasKw(c, 'spirit'),
  },
  {
    id: 'title_crimson_hemomancer',
    name: 'Crimson Hemomancer',
    category: 'Arcane & Hextech',
    rarity: 'Epic',
    requirementText: 'Know 4+ Spells & slay 8 enemies',
    description: 'Master of forbidden Noxian blood-arts.',
    checkUnlocked: (s, c) => (c.knownSpells?.length || 0) >= 4 && s.enemiesSlain >= 8,
  },
  {
    id: 'title_void_scholar',
    name: 'Icathian Scholar',
    category: 'Arcane & Hextech',
    rarity: 'Epic',
    requirementText: 'Reach 16+ Intelligence & slay 1 Boss',
    description: 'Gazed into the Abyss and returned with forbidden knowledge.',
    checkUnlocked: (s, c) => (c.stats?.int || 10) >= 16 && s.bossesSlain >= 1,
  },
  {
    id: 'title_mantra_awakened',
    name: 'Mantra Awakened',
    category: 'Arcane & Hextech',
    rarity: 'Rare',
    requirementText: 'Win 3 Battles',
    description: 'Harmonizes body, rune, and willpower into radiant empowerment.',
    checkUnlocked: (s) => s.battlesWon >= 3,
  },
  {
    id: 'title_glorious_evolution',
    name: 'Herald of Evolution',
    category: 'Arcane & Hextech',
    rarity: 'Legendary',
    requirementText: 'Forge 1 Masterwork & know 5+ Spells',
    description: 'Perfected flesh and arcane machinery into seamless synergy.',
    checkUnlocked: (s, c) => s.masterworksForged >= 1 && (c.knownSpells?.length || 0) >= 5,
  },

  // ======================== 6. ARENA & BOUNTIES (12) ========================
  {
    id: 'title_bounty_hunter',
    name: 'Bounty Hunter',
    category: 'Arena & Bounties',
    rarity: 'Rare',
    requirementText: 'Claim 1 Shutdown Bounty in the Arena',
    description: 'Collected a live gold bounty by ending an enemy rampage.',
    checkUnlocked: (s) => s.shutdownsClaimed >= 1,
  },
  {
    id: 'title_shutdown_specialist',
    name: 'Shutdown Specialist',
    category: 'Arena & Bounties',
    rarity: 'Epic',
    requirementText: 'Claim 3 Shutdown Bounties',
    description: 'When foes grow Godlike, you are the one who drops them.',
    checkUnlocked: (s) => s.shutdownsClaimed >= 3,
  },
  {
    id: 'title_king_slayer',
    name: 'Crown Breaker',
    category: 'Arena & Bounties',
    rarity: 'Legendary',
    requirementText: 'Claim 5 Shutdown Bounties',
    description: 'Five unstoppable streaks silenced in bursts of gold.',
    checkUnlocked: (s) => s.shutdownsClaimed >= 5,
  },
  {
    id: 'title_killing_spree',
    name: 'On a Killing Spree',
    category: 'Arena & Bounties',
    rarity: 'Rare',
    requirementText: 'Slay 4 enemies in the Arena',
    description: 'The crowd erupts as your kill counter climbs.',
    checkUnlocked: (s) => s.enemiesSlain >= 4,
  },
  {
    id: 'title_rampager',
    name: 'Unstoppable Rampage',
    category: 'Arena & Bounties',
    rarity: 'Epic',
    requirementText: 'Slay 12 enemies & win 3 battles',
    description: 'A high-bounty juggernaut tearing through enemy lines.',
    checkUnlocked: (s) => s.enemiesSlain >= 12 && s.battlesWon >= 3,
  },
  {
    id: 'title_godlike_gladiator',
    name: 'Godlike Gladiator',
    category: 'Arena & Bounties',
    rarity: 'Legendary',
    requirementText: 'Slay 25 enemies & win 6 battles',
    description: 'Carried the highest bounty in the Reckoning Pits and never fell.',
    checkUnlocked: (s) => s.enemiesSlain >= 25 && s.battlesWon >= 6,
  },
  {
    id: 'title_pentakill_legend',
    name: 'Pentakill Legend',
    category: 'Arena & Bounties',
    rarity: 'Mythic',
    requirementText: 'Slay 30 enemies & claim 3 Shutdowns',
    description: 'Five fallen foes in a single breath of chaos.',
    checkUnlocked: (s) => s.enemiesSlain >= 30 && s.shutdownsClaimed >= 3,
  },
  {
    id: 'title_high_roller',
    name: 'Bilgewater High Roller',
    category: 'Arena & Bounties',
    rarity: 'Rare',
    requirementText: 'Claim 1 Shutdown or hold 200+ GG',
    description: 'Always bets on themselves—and always collects.',
    checkUnlocked: (s, c) => s.shutdownsClaimed >= 1 || (c.wallet?.goldGears || 0) >= 200,
  },
  {
    id: 'title_ace_finisher',
    name: 'Ace Finisher',
    category: 'Arena & Bounties',
    rarity: 'Rare',
    requirementText: 'Win 2 Arena Battles',
    description: 'Delivered the final blow that secured an Ace.',
    checkUnlocked: (s) => s.battlesWon >= 2,
  },
  {
    id: 'title_carry_diff',
    name: 'Hyper-Carry',
    category: 'Arena & Bounties',
    rarity: 'Epic',
    requirementText: 'Land 12 Crits & win 4 battles',
    description: 'Single-handedly turns losing skirmishes into clean sweeps.',
    checkUnlocked: (s) => s.totalCrits >= 12 && s.battlesWon >= 4,
  },
  {
    id: 'title_wicked_survivor',
    name: 'Wicked Lands Survivor',
    category: 'Arena & Bounties',
    rarity: 'Epic',
    requirementText: 'Win 4 battles across Runeterra',
    description: 'Fought through toxic smog, frostbite, and Black Mist unbowed.',
    checkUnlocked: (s) => s.battlesWon >= 4,
  },
  {
    id: 'title_challenger_tier',
    name: 'Challenger Tier',
    category: 'Arena & Bounties',
    rarity: 'Mythic',
    requirementText: 'Reach Mastery Level 7',
    description: 'Stands at the absolute summit of Runeterra’s competitive legends.',
    checkUnlocked: (s) => computeMasteryLevel(s).level >= 7,
  },

  // ======================== 7. FORGE & MASTERWORK (11) ========================
  {
    id: 'title_forge_apprentice',
    name: 'Hearthblood Apprentice',
    category: 'Forge & Masterwork',
    rarity: 'Common',
    requirementText: 'Equip a Weapon & take 1 Rest',
    description: 'Tends to steel and sparks beneath the watchful eye of the Forge God.',
    checkUnlocked: (s, c) => (c.equippedWeapons?.length || 0) >= 1 && s.restsTaken >= 1,
  },
  {
    id: 'title_ornn_chosen',
    name: 'Chosen of Ornn',
    category: 'Forge & Masterwork',
    rarity: 'Epic',
    requirementText: 'Evolve 1 Item into an Ornn Masterwork',
    description: 'Your weapon was tempered in the volcanic fires of Hearth-Home.',
    checkUnlocked: (s) => s.masterworksForged >= 1,
  },
  {
    id: 'title_master_blacksmith',
    name: 'Living Forge Artisan',
    category: 'Forge & Masterwork',
    rarity: 'Legendary',
    requirementText: 'Evolve 2 Items into Ornn Masterworks',
    description: 'Wields dual relics forged to divine Freljordian perfection.',
    checkUnlocked: (s) => s.masterworksForged >= 2,
  },
  {
    id: 'title_mythic_armorer',
    name: 'Mythic Armorer',
    category: 'Forge & Masterwork',
    rarity: 'Mythic',
    requirementText: 'Evolve 3 Items into Ornn Masterworks',
    description: 'Every piece of steel you bear radiates molten Masterwork fire.',
    checkUnlocked: (s) => s.masterworksForged >= 3,
  },
  {
    id: 'title_tear_stacker',
    name: 'Seraph’s Vessel',
    category: 'Forge & Masterwork',
    rarity: 'Epic',
    requirementText: 'Evolve Tear of the Goddess or reach 30+ Max Mana',
    description: 'Filled a Tear of the Goddess until it overflowed with celestial radiance.',
    checkUnlocked: (_, c) =>
      (c.maxMana || 0) >= 30 ||
      Object.values(c.itemEvolutions || {}).some((e) => e.templateId === 'tear_of_the_goddess' && e.isMasterwork),
  },
  {
    id: 'title_blade_tuner',
    name: 'Whetstone Tactician',
    category: 'Forge & Masterwork',
    rarity: 'Common',
    requirementText: 'Use Sharpen/Tune Gear or complete 2 Rests',
    description: 'Never enters a skirmish with a dull edge.',
    checkUnlocked: (s, c) => s.restsTaken >= 2 || c.activeRestBuff?.actionId === 'sharpen',
  },
  {
    id: 'title_arsenal_collector',
    name: 'Grand Arsenal Keeper',
    category: 'Forge & Masterwork',
    rarity: 'Rare',
    requirementText: 'Carry 8+ items in Inventory',
    description: 'Prepared with a tool, ward, or relic for every ambush.',
    checkUnlocked: (_, c) => (c.inventory?.length || 0) >= 8,
  },
  {
    id: 'title_trinity_wielder',
    name: 'Wielder of the Triforce',
    category: 'Forge & Masterwork',
    rarity: 'Epic',
    requirementText: 'Reach Level 5 & forge 1 Masterwork',
    description: 'Balances might, agility, and arcane power in one weapon.',
    checkUnlocked: (s, c) => c.level >= 5 && s.masterworksForged >= 1,
  },
  {
    id: 'title_sunfire_paladin',
    name: 'Forgefire Bulwark',
    category: 'Forge & Masterwork',
    rarity: 'Rare',
    requirementText: 'Equip Armor & win 3 battles',
    description: 'Radiates blistering hearthfire to everyone who dares close in.',
    checkUnlocked: (s, c) => (c.equippedArmor?.length || 0) >= 1 && s.battlesWon >= 3,
  },
  {
    id: 'title_relic_awakener',
    name: 'Relic Awakener',
    category: 'Forge & Masterwork',
    rarity: 'Rare',
    requirementText: 'Begin evolving any weapon or relic',
    description: 'Stirs dormant Runeterran artifacts back to glorious life.',
    checkUnlocked: (_, c) => Object.keys(c.itemEvolutions || {}).length >= 1,
  },
  {
    id: 'title_ember_sovereign',
    name: 'Sovereign of Molten Gold',
    category: 'Forge & Masterwork',
    rarity: 'Legendary',
    requirementText: 'Forge 2 Masterworks & land 10 Crits',
    description: 'Sparks fly like comet showers wherever your masterwork strikes.',
    checkUnlocked: (s) => s.masterworksForged >= 2 && s.totalCrits >= 10,
  },

  // ======================== 8. LEGENDARY & MYTHIC (10) ========================
  {
    id: 'title_mastery_2',
    name: 'Iron Vanguard',
    category: 'Legendary & Mythic',
    rarity: 'Common',
    requirementText: 'Reach Mastery Level 2',
    description: 'Proven beyond the trials of a novice adventurer.',
    checkUnlocked: (s) => computeMasteryLevel(s).level >= 2,
  },
  {
    id: 'title_mastery_3',
    name: 'Silver Strategist',
    category: 'Legendary & Mythic',
    rarity: 'Rare',
    requirementText: 'Reach Mastery Level 3',
    description: 'Commands battlefield tempo with seasoned precision.',
    checkUnlocked: (s) => computeMasteryLevel(s).level >= 3,
  },
  {
    id: 'title_mastery_4',
    name: 'Gilded Champion',
    category: 'Legendary & Mythic',
    rarity: 'Rare',
    requirementText: 'Reach Mastery Level 4',
    description: 'Your Mastery Crest gleams with forged Piltover gold.',
    checkUnlocked: (s) => computeMasteryLevel(s).level >= 4,
  },
  {
    id: 'title_mastery_5',
    name: 'Crimson Paragon',
    category: 'Legendary & Mythic',
    rarity: 'Epic',
    requirementText: 'Reach Mastery Level 5',
    description: 'Feared across enemy war-tables throughout Runeterra.',
    checkUnlocked: (s) => computeMasteryLevel(s).level >= 5,
  },
  {
    id: 'title_mastery_6',
    name: 'Violet Grandmaster',
    category: 'Legendary & Mythic',
    rarity: 'Legendary',
    requirementText: 'Reach Mastery Level 6',
    description: 'Mastery forged through countless victories and heroic deeds.',
    checkUnlocked: (s) => computeMasteryLevel(s).level >= 6,
  },
  {
    id: 'title_mastery_7',
    name: 'Runeterran Legend',
    category: 'Legendary & Mythic',
    rarity: 'Mythic',
    requirementText: 'Reach Mastery Level 7 (2,000+ Mastery Points)',
    description: 'Your radiant cyan Mastery 7 Crest shines across every tavern and arena.',
    checkUnlocked: (s) => computeMasteryLevel(s).level >= 7,
  },
  {
    id: 'title_veteran_5',
    name: 'Seasoned Hero',
    category: 'Legendary & Mythic',
    rarity: 'Rare',
    requirementText: 'Reach Character Level 5',
    description: 'Ascended to the second tier of Runeterran heroism.',
    checkUnlocked: (_, c) => (c.level || 1) >= 5,
  },
  {
    id: 'title_ascended_10',
    name: 'Ascended Sovereign',
    category: 'Legendary & Mythic',
    rarity: 'Legendary',
    requirementText: 'Reach Character Level 10',
    description: 'Walks with the radiance of Shurima’s Sun-Born champions.',
    checkUnlocked: (_, c) => (c.level || 1) >= 10,
  },
  {
    id: 'title_mythic_15',
    name: 'Celestial Aspect',
    category: 'Legendary & Mythic',
    rarity: 'Mythic',
    requirementText: 'Reach Character Level 15',
    description: 'Transcended mortal limits to stand beside the stars.',
    checkUnlocked: (_, c) => (c.level || 1) >= 15,
  },
  {
    id: 'title_living_myth',
    name: 'Immortal of Runeterra',
    category: 'Legendary & Mythic',
    rarity: 'Mythic',
    requirementText: 'Mastery 7 + 5 Bosses Slain + 1 Masterwork',
    description: 'The ultimate honorific of Adventures in Runeterra.',
    checkUnlocked: (s) =>
      computeMasteryLevel(s).level >= 7 && s.bossesSlain >= 5 && s.masterworksForged >= 1,
  },
];

export const TITLE_CATEGORIES: TitleCategory[] = [
  'Combat & Crits',
  'Boss & Slayer',
  'Explorer & Regions',
  'Quests & Lore',
  'Arcane & Hextech',
  'Arena & Bounties',
  'Forge & Masterwork',
  'Legendary & Mythic',
];

export function evaluateUnlockedTitles(char: Character, campaign?: CampaignState): {
  stats: ChampionMasteryStats;
  mastery: MasteryLevelInfo;
  unlockedIds: Set<string>;
} {
  const stats = getNormalizedMasteryStats(char, campaign);
  const mastery = computeMasteryLevel(stats);
  const unlockedIds = new Set<string>(char.unlockedTitles || []);

  UNLOCKABLE_TITLES.forEach((def) => {
    if (def.checkUnlocked(stats, char, campaign as CampaignState)) {
      unlockedIds.add(def.id);
    }
  });

  return { stats, mastery, unlockedIds };
}
