export type UiThemeColor = 'Silver' | 'Gold' | 'Red' | 'Blue' | 'Green' | 'Purple' | 'Pink' | 'Yellow';
export type ParticleDensity = 'none' | 'minimal' | 'moderate' | 'heavy';
export type ParticleTypeOption = 'weather' | 'petals' | 'dust' | 'snow' | 'leaves' | 'rain' | 'embers' | 'runes' | 'coins';

export interface UiConfig {
  themeColor: UiThemeColor;
  particleDensity: ParticleDensity;
  particleType: ParticleTypeOption;
}

export interface StatScores {
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
}

export interface SkillEntry {
  key: string;
  label: string;
  sub: string;
  ability: keyof StatScores;
}

export interface EquippedWeapon {
  name: string;
  category?: string;
  damageDice: string;
  damageType: string;
  keyAbility?: 'str' | 'dex' | 'wis' | 'int' | 'cha';
  finesse?: boolean | string;
  properties?: string;
  proficient?: boolean;
  isMasterwork?: boolean;
  masterworkPassive?: string;
  masterworkBonusAttack?: number;
  masterworkBonusDamage?: string;
  evolutionTemplateId?: string;
}

export interface ChampionMasteryStats {
  totalCrits: number;
  bossesSlain: number;
  enemiesSlain: number;
  regionsVisited: string[];
  questsFinished: number;
  battlesWon: number;
  shutdownsClaimed: number;
  restsTaken: number;
  masterworksForged: number;
  masteryPoints: number;
}

export interface ActiveRestBuff {
  id: string;
  actionId: 'sharpen' | 'brew' | 'watch' | 'spar' | 'tend';
  name: string;
  restType: 'short' | 'long';
  summary: string;
  attackDamageBonus?: number;
  initiativeAdvantage?: boolean;
  bonusTempHp?: number;
  appliedAt: string;
}

export interface ItemEvolutionProgress {
  itemName: string;
  templateId: string;
  currentStacks: number;
  targetStacks: number;
  isMasterwork: boolean;
  masterworkName?: string;
  evolvedAt?: string;
}

export interface Wallet {
  goldGears: number;
  silverSerpents: number;
  bronzeCogs: number;
  hexCrystals: number;
  noxianMarks: number;
  [key: string]: number;
}

export interface CurrencyConfig {
  key: keyof Wallet;
  label: string;
  short: string;
  land: string;
}

export interface LedgerTransaction {
  id: string;
  currency: string;
  amount: number;
  direction: 'earn' | 'spend';
  note: string;
  date: string;
}

export interface XpLogEntry {
  amount: number;
  note: string;
  date: string;
}

export interface EquippedArmor {
  name: string;
  armorType: 'Light' | 'Medium' | 'Heavy' | 'Shield';
  baseAc: number;
  dexCap?: number | null; // null/undefined = unlimited Dex, 2 = Medium, 0 = Heavy
  minStr?: number;
  stealthDisadvantage?: boolean;
  speedPenalty?: number; // e.g. -5 or -10 ft
  weightLbs?: number;
  description?: string;
  desc?: string;
}

export type ElementalAuraType = 'none' | 'gold' | 'flame' | 'sapphire' | 'void' | 'emerald' | 'lightning' | 'blood' | 'celestial';
export type SpellVfxStyleType = 'arcane_runes' | 'flame_burst' | 'frost_shards' | 'celestial_radiance' | 'shadow_tendrils' | 'storm_lightning';

export interface CharacterProfession {
  id: string; // 'alchemy' | 'blacksmithing' | 'armorsmithing' | 'enchanting' | 'herbalism' | 'leatherworking' | 'tinkering' | 'scribing' | 'cooking'
  name: string;
  type?: string;
  rank: 'Apprentice' | 'Journeyman' | 'Artisan' | 'Master' | 'Grandmaster';
  exp: number;
  specialization?: string;
  unlockedRecipes: string[];
}

export type EstateType =
  | 'Manor & Villa'
  | 'Tavern & Inn'
  | 'Guildhouse & Hall'
  | 'Keep & Stronghold'
  | 'Farmland & Vineyard'
  | 'Mine & Quarry'
  | 'Warship & Galley'
  | 'Mount & Warhorse'
  | 'Shop & Workshop'
  | 'Vault & Safehouse';

export interface EstateProperty {
  id: string;
  name: string;
  type: EstateType;
  location: string;
  purchaseCost: string; // e.g. "4,500 Gold Gears"
  upkeepMonthly: number; // monthly maintenance & taxes in gold
  incomeMonthly: number; // monthly gross yield in gold
  staffOrGuards?: string; // staff or garrison summary
  notes?: string;
  deedStatus: 'Owned (Clear Title)' | 'Mortgaged / Indebted' | 'Contested Claim' | 'Royal Grant' | 'Rented / Leased';
  purchasedDate?: string;
}

export type MilestoneCategory =
  | 'triumph'
  | 'tragedy'
  | 'encounter'
  | 'title'
  | 'discovery'
  | 'oath'
  | 'companionship';

export interface CharacterMilestone {
  id: string;
  title: string;
  dateOrEra: string;
  category: MilestoneCategory;
  description: string;
  location?: string;
  companions?: string;
  mementoOrQuote?: string;
  isMajorMemory?: boolean;
  createdAt?: string;
}

export interface CorruptionState {
  level: number; // 0-100
  source: 'shimmer' | 'void' | 'darkin';
  freeCastAvailable: boolean;
  lastBacklash?: string;
  backlashCount?: number;
  updatedAt?: string;
}

export interface CharacterEternals {
  damageAbsorbed: number;
  nat1sSurvived: number;
  biggestOverkill: number;
  tavernGoldSpent: number;
  spellsChanneled: number;
  totalDamageDealt: number;
  criticalStrikes: number;
  closeCalls: number;
  milestonesReached?: Record<string, number>;
}

export interface Character {
  id: string;
  userId?: string; // Legacy owner user ID (kept synced with ownerUid)
  ownerUid?: string | null; // Bound Google account UID
  ownerEmail?: string | null; // Bound Google account email
  ownerName?: string | null; // Display name of owner
  claimedAt?: string | null; // ISO timestamp when created or claimed
  name: string;
  player: string;
  title?: string; // Character honorific/title
  race: string;
  className: string;
  level: number;
  xp: number;
  xpLog?: XpLogEntry[];
  coopAlignmentPerk?: 'champion' | 'villain' | null;
  motto?: string;
  deity?: string;
  religion?: string;
  backstory?: string;
  backstoryRich?: string;
  personalityTraits?: string;
  ideals?: string;
  bonds?: string;
  flaws?: string;
  mannerisms?: string;
  fears?: string;
  cherishedTrinket?: string;
  cherishedTrinketNotes?: string;
  milestones?: CharacterMilestone[];
  portrait?: string;
  elementalAura?: ElementalAuraType;
  spellVfxStyle?: SpellVfxStyleType;
  profession?: CharacterProfession;
  estates?: EstateProperty[];
  hp: number;
  maxHp: number;
  ac: number;
  mana: number;
  maxMana: number;
  stats: StatScores;
  skills: Record<string, boolean>;
  knownSpells: string[];
  equippedWeapons: EquippedWeapon[];
  equippedArmor?: EquippedArmor[];
  conditions?: string[];
  relationships?: string[];
  inventory: string[];
  bagContents?: Record<string, string[]>; // mapping of containerName -> array of item names inside
  equippedBackpack?: string;
  equippedSatchel?: string;
  paperDollSlots?: Record<string, string>;
  activeLoadoutSet?: 'combat' | 'town';
  townPaperDollSlots?: Record<string, string>;
  pantry?: Record<string, number>; // private pantry ingredient inventory
  preparedMeals?: any[]; // personal cooked dishes & rations packed for adventure
  activeFoodBuffs?: Array<{
    name: string;
    effect: string;
    durationHours: number;
    perkType: 'buff' | 'poison';
    tempHp?: number;
    statBoost?: string;
    advantageOn?: string;
    disadvantageOn?: string;
    appliedAt: string;
    sourceRecipeId?: string;
  }>;
  wallet: Wallet;
  bankVault?: Wallet;
  receivedMail?: MailLetter[];
  ledger: LedgerTransaction[];
  currentLocationId?: string; // Location ID where the character is currently posted/camped
  campStatus?: 'camped' | 'garrisoned' | 'traveling' | string;
  notes: string;
  home?: CharacterHome;
  storedAnimals?: StoredAnimal[];
  storedVehicles?: StoredVehicle[];
  mastery?: ChampionMasteryStats;
  unlockedTitles?: string[];
  equippedTitle?: string;
  activeRestBuff?: ActiveRestBuff | null;
  itemEvolutions?: Record<string, ItemEvolutionProgress>;
  corruption?: CorruptionState;
  eternals?: CharacterEternals;
  isFallen?: boolean;
  levelResetEpoch?: string;
  updatedAt?: string;
}

export interface Race {
  id: string;
  name: string;
  size: string;
  speed: number;
  abilityBonuses: string;
  traits: string;
  desc: string;
  legend: string;
}

export interface ClassDefinition {
  id: string;
  name: string;
  castingType: string;
  hitDie: string;
  primaryAbility: string;
  savingThrows: string;
  features: string;
  desc: string;
  legend: string;
}

export interface Spell {
  id: string;
  name: string;
  level: number; // Tier
  manaCost: number;
  channelTime: string;
  vulnerability: string;
  school: string;
  range: string;
  duration: string;
  classes: string;
  desc: string;
}

export interface School {
  id: string;
  name: string;
  location: string;
  entryRequirements: string;
  tuitionCost: string;
  pros: string;
  cons: string;
  legendaryPath: string;
  sport: string;
  graduateJob: string;
  lockedSpell?: string;
  desc: string;
}

export interface WeaponItem {
  id: string;
  name: string;
  category: 'Melee' | 'Ranged';
  damageDice: string;
  damageType: string;
  keyAbility: 'str' | 'dex' | 'int' | 'wis' | 'cha';
  finesse: string | boolean;
  properties: string;
  desc: string;
}

export interface PotionItem {
  id: string;
  name: string;
  effect: string;
  duration: string;
  rarity: string;
  desc: string;
}

export interface GearItem {
  id: string;
  name: string;
  category: 'Tool' | 'Gear' | 'Armor' | 'Shield' | 'Wondrous' | 'Container' | 'Trinket' | 'Document' | 'Clothing' | 'Jewelry' | 'Book';
  subCategory?: 'Pants' | 'Shirt' | 'Boots' | 'Gloves' | 'Amulet' | 'Bracelet' | 'Cloak' | 'Hat' | 'Ring' | 'Belt' | 'Accessory' | 'Material' | 'Backpack' | 'Satchel' | 'Pouch' | 'Bandolier' | 'Chest' | 'Bag' | 'Haversack' | 'Tome' | 'Grimoire' | 'Codex';
  slot?: 'head' | 'cloak' | 'amulet' | 'chest' | 'gloves' | 'legs' | 'boots' | 'wrists' | 'ring1' | 'ring2' | 'belt' | 'backpack' | 'satchel';
  dyeColor?: string;
  material?: string;
  styleBonus?: string;
  costGold?: number;
  rarity?: 'Common' | 'Uncommon' | 'Rare' | 'Very Rare' | 'Legendary';
  armorType?: 'Light' | 'Medium' | 'Heavy' | 'Shield';
  baseAc?: number;
  dexCap?: number | null;
  minStr?: number;
  stealthDisadvantage?: boolean;
  speedPenalty?: number;
  effect?: string;
  weightLbs?: number;
  capacityLbs?: number; // Maximum payload weight in lbs
  weightReductionPercent?: number; // Percent reduction of contents' felt weight (e.g. 50 for ergonomic frame, 100 for Bag of Holding)
  maxVolumeSlots?: number; // Maximum individual item count allowed inside
  bonusCarryCapacityLbs?: number; // Additional carrying threshold added to character capacity
  isContainer?: boolean; // Flag identifying container functionality
  containerType?: 'Backpack' | 'Satchel' | 'Pouch' | 'Bandolier' | 'Chest' | 'Haversack' | 'Magical Bag';
  isBook?: boolean;
  bookId?: string;
  coverImage?: string;
  coverStyle?: string;
  coverDisplayMode?: 'wrap' | 'frame';
  description?: string;
  desc: string;
}

export interface WorldBook {
  id: string;
  name: string;
  author: string;
  content: string; // Plain text or summary
  subtitle?: string;
  chapterTitle?: string;
  coverStyle?: 'leather' | 'dragonhide' | 'arcane' | 'ironbound' | 'velvet' | 'bone' | 'ancient' | 'parchment' | 'custom';
  coverColor?: string;
  coverEmblem?: string;
  coverImage?: string;
  coverDisplayMode?: 'wrap' | 'frame';
  coverTitle?: string;
  pages?: string[]; // Up to 150 pages max!
  costGold?: number; // Price when purchased in shops or sold
  rarity?: 'Common' | 'Uncommon' | 'Rare' | 'Very Rare' | 'Legendary';
  category?: 'History' | 'Arcane & Spells' | 'Legend & Tale' | 'Bestiary' | 'Philosophy' | 'Poetry' | 'Diary & Letters' | 'Forbidden Lore';
  locationFound?: string;
  unlockedInShop?: boolean;
  description?: string;
}

export interface JobDefinition {
  id: string;
  name: string;
  land: string;
  pay: string;
  requirements: string;
  category?: 'Bounty' | 'Guild Contract' | 'Downtime Profession' | 'Academic' | 'Labor' | 'Military';
  desc: string;
}

export interface CraftingIngredient {
  name: string;
  count: number;
}

export interface CraftingRecipe {
  id: string;
  name: string;
  professionId: string;
  requiredRank: 'Apprentice' | 'Journeyman' | 'Artisan' | 'Master' | 'Grandmaster';
  rarity?: 'Common' | 'Uncommon' | 'Rare' | 'Very Rare' | 'Legendary';
  ingredients: CraftingIngredient[];
  dcCheck: number;
  ability: 'int' | 'str' | 'wis' | 'dex' | 'con' | 'cha';
  costGold: number;
  craftTime: string;
  outputItem: {
    name: string;
    type: 'potion' | 'weapon' | 'armor' | 'wondrous' | 'scroll' | 'gear' | 'provision' | 'tool';
    description: string;
    stats?: Record<string, any>;
  };
  desc: string;
}

export interface DowntimeProfession {
  id: string;
  name: string;
  category: string;
  icon: string;
  ability: keyof StatScores;
  tools: string;
  desc: string;
  lore: string;
  recipes: CraftingRecipe[];
}

export interface Monster {
  id: string;
  name: string;
  category: 'Animal' | 'Beast' | 'Humanoid' | 'Undead' | 'Aberration' | 'Monstrosity' | 'Dragon' | 'Construct' | 'Elemental' | 'Plant' | 'Fiend';
  hp: number;
  ac: number;
  speed: string;
  attack: string;
  traits: string;
  desc: string;
}

export interface LoreEntry {
  id: string;
  title: string;
  category: 'Location' | 'Faction' | 'History' | 'NPC' | 'Other' | 'Creature' | 'Cult';
  content: string;
}

export interface Religion {
  id: string;
  name: string;
  god: string; // Aspects of Targon, Freljordian Spirit Gods, Nagakabouros, Kindred, Janna, Glorious Evolution, Ionia Spirit, Ascended Sun
  sectType: 'Orthodox Church' | 'Radical Sect' | 'Monastic Order' | 'Doomsday Cult' | 'Reformist Guild' | 'Folk Cult';
  holySymbol: string;
  dogma: string; // Core religious claim to truth
  rivalryClaim: string; // Claim why rival sects of the same god are false or misguided
  blessing: string; // Mechanical or lore blessing
  sacredCenter: string; // Location of head temple/sanctuary
  holyTextTitle?: string; // Title of the sacred ancient text
  sacredScripture?: string; // Chapter-long ancient scripture passage
  icon: string;
  desc: string;
}

export interface SessionLog {
  id: string;
  date: string;
  title: string;
  summary: string;
}

export interface Quest {
  id: string;
  title: string;
  status: 'Active' | 'Completed' | 'Failed';
  description: string;
}

export interface NPC {
  id: string;
  name: string;
  role: string;
  notes: string;
}

export interface Faction {
  id: string;
  name: string;
  reputation: 'Hostile' | 'Unfriendly' | 'Neutral' | 'Friendly' | 'Allied' | 'Exalted';
  standingScore?: number; // -100 to +100
  leader?: string;
  headquarters?: string;
  description: string;
  perks?: string[];
  bannerColor?: string;
}

export type CourierCarrierId =
  | 'carrier_falcon'
  | 'royal_outrider'
  | 'arcane_wisp'
  | 'wyvern_express'
  | 'vault_tortoise'
  | 'shadow_bat'
  | 'foot_courier'
  | 'mounted_beast';

export interface CourierCarrierDefinition {
  id: CourierCarrierId;
  name: string;
  title: string;
  icon: string;
  speedDesc: string;
  defaultSeconds: number;
  inGameHours: number;
  cargoCapacity: string;
  reliability: string;
  description: string;
  flavorQuote: string;
  goldFee: number;
  perks: string[];
  bannerColor: string;
}

export interface MailLetter {
  id: string;
  senderName: string;
  senderRole: 'DM / Crown' | 'Player' | 'Courier Guild' | 'Faction Dispatch' | 'Merchant';
  senderCharacterId?: string;
  recipientCharacterId: string;
  recipientName: string;
  subject: string;
  body: string;
  sealType: 'Crown Seal' | 'Wax Seal' | 'Guild Stamp' | 'Arcane Mark' | 'Simple Ribbon';
  attachedGold?: number;
  attachedItemName?: string;
  attachedItemClaimed?: boolean;
  attachedGoldClaimed?: boolean;
  sentAt: string;
  dispatchedAtTimestamp?: number;
  transitDurationSeconds?: number;
  deliveredTimestamp?: number;
  estimatedDeliveryHours: number;
  remainingHours: number;
  status: 'in_transit' | 'delivered' | 'read' | 'delayed_weather' | 'delayed_road' | 'arrived_early';
  isExpress: boolean;
  hasEstate: boolean;
  delayReason?: string;
  courierType: string;
  carrierId?: CourierCarrierId;
  deliveredDate?: string;
  waxSealEmblem?: string; // 'wyrm' | 'crown' | 'skull' | 'moon' | 'rose' | 'aegis' | 'coin'
  waxSealColor?: string; // 'crimson' | 'obsidian' | 'gold' | 'emerald' | 'amethyst' | 'silver'
  stationeryParchment?: string; // 'vintage' | 'royal_vellum' | 'shadow_silk' | 'highwatch_scroll'
  roadIncidentLog?: string[];
}

export interface Rumor {
  id: string;
  type: 'Rumor' | 'Wanted' | 'Warning' | 'Opportunity' | 'Gossip';
  source: string;
  text: string;
  posted: string;
}

export interface WeatherOverride {
  active: boolean;
  weather: string;
  tempF?: number;
  note?: string;
  regionId?: string; // 'all' or specific region ID
  setAtDate?: string;
}

export interface WeatherRecord {
  id: string; // e.g. "997-M02-D14-freljord"
  year: number;
  month: number;
  day: number;
  absDay: number; // continuous day index: (year * 360) + ((month - 1) * 30) + day
  dateString: string;
  regionId: string;
  regionName: string;
  condition: string;
  icon: string;
  tempF: number;
  tempC: number;
  humidity: number; // percentage
  windMph: number;
  windDirection: string;
  precipitation: 'None' | 'Light' | 'Moderate' | 'Heavy' | 'Torrential' | 'Blizzard';
  survivalHazard?: string;
  isExtreme?: boolean;
  extremeNote?: string;
  isManualOverride?: boolean;
}

export interface RegionalClimateProfile {
  regionId: string;
  regionName: string;
  biomeName: string;
  climateCategory: 'Arctic/Alaskan' | 'Arid Desert' | 'Temperate Four-Season' | 'Temperate Mediterranean' | 'Tropical Rainforest' | 'Maritime Archipelago' | 'Haunted Mist';
  description: string;
  temperatureRules: {
    winter: { minF: number; maxF: number; summary: string };
    spring: { minF: number; maxF: number; summary: string };
    summer: { minF: number; maxF: number; summary: string };
    storm: { minF: number; maxF: number; summary: string };
    autumn: { minF: number; maxF: number; summary: string };
  };
  survivalAdvice: string;
  extremePhenomena: string[];
}

export interface WorldClock {
  day: number;
  month: number;
  year: number;
  weather: string;
  timeOfDay: string;
  tempF?: number;
  weatherOverride?: WeatherOverride;
}

export interface InitiativeCombatant {
  id: string;
  name: string;
  init: number;
  hp: number;
  maxHp: number;
}

export interface SettlementOverride {
  dangerLevel?: 'Safe' | 'Moderate' | 'Dangerous' | 'Lethal' | 'Unknown';
  crimeRate?: string;
}

export interface StashItem {
  id: string;
  name: string;
  quantity: number;
  category: 'Gear' | 'Magic Item' | 'Trophy & Part' | 'Consumable' | 'Relic' | 'Trade Good' | 'Container';
  weightLbs?: number;
  value?: string;
  notes?: string;
  container?: 'Bag of Holding' | 'Pack Mule / Wagon' | 'Camp Vault' | 'Party Stash';
  addedBy?: string;
  dateAdded?: string;
}

export interface SecretWhisper {
  id: string;
  senderCharacterId: string;
  senderName: string;
  recipientId: string; // 'party_conclave' or character id
  recipientName: string; // 'Entire Party (DM Blind)' or character name
  subject?: string;
  content: string;
  timestamp: string;
  isDmHidden: boolean; // Always true for player conspirator messages
}

export interface ActiveRunePuzzle {
  id: string;
  type: 'hextech_rings' | 'noxian_cipher';
  title: string;
  flavor: string;
  difficulty: 'Apprentice' | 'Artisan' | 'Master';
  ringTargets?: number[]; // 0-7 sector index per ring (3 or 4 rings)
  ringStarts?: number[]; // initial sector index per ring
  ringCoupled?: boolean; // Artisan/Master rings couple adjacent ring rotation
  cipherPlaintext?: string;
  cipherShift?: number;
  cipherClue?: string;
  rewardGold?: number;
  rewardNote?: string;
  status: 'active' | 'solved' | 'cancelled';
  solvedByCharId?: string;
  solvedByName?: string;
  createdAt: string;
  solvedAt?: string;
}

export interface WantedPoster {
  id: string;
  targetType: 'character' | 'npc';
  characterId?: string;
  name: string;
  alias?: string;
  region: string;
  issuingAuthority: string;
  bountyGold: number;
  wantedStars: number; // 0 to 5
  crimes: string[];
  status: 'active' | 'captured' | 'cleared';
  portrait?: string;
  associates?: string;
  notes?: string;
  updatedAt: string;
}

export interface AdventuringPartySlot {
  id: string;
  kind: 'character' | 'npc';
  refId: string;
  name: string;
  role: string;
  level?: number;
  region?: string;
  portrait?: string;
  sigil?: string;
  joinedAt: string;
}

export interface AdventuringParty {
  id: string;
  name: string;
  motto: string;
  emblem: string;
  leaderId?: string;
  members: AdventuringPartySlot[]; // Up to 4 slots
  activeBuffNote?: string;
  travelObjective?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RegionalHeatState {
  regionId: string;
  regionName: string;
  heat: number; // 0 to 100
  authority: string;
  incidents: string[];
  lastAmbushAt?: string;
}

export interface PendingAmbushEncounter {
  id: string;
  regionId: string;
  regionName: string;
  title: string;
  authority: string;
  flavor: string;
  triggeredAt: string;
  enemies: Array<{
    name: string;
    hp: number;
    ac: number;
    attackStr: string;
    category: string;
    isBoss?: boolean;
  }>;
}

export interface PartyTrophy {
  id: string;
  name: string;
  bossName: string;
  icon: string;
  rarity: 'Rare' | 'Epic' | 'Legendary' | 'Mythic';
  dateDefeated: string;
  slainByCharacterId?: string;
  slainByCharacterName: string; // Permanent provenance preserved even if sold in shop
  ownerCharacterId?: string | null;
  displayedOnSheet: boolean;
  buffName: string;
  buffDescription: string;
  buffStatSummary: string;
  buffActive: boolean;
  status: 'claimed' | 'for_sale_in_shop';
  fallenOwnerName?: string;
  shopPriceGold: number;
  milestoneType: 'boss_kill' | 'campaign_milestone';
  loreNote?: string;
}

export interface SentientWeaponWhisperResolution {
  characterId: string;
  characterName: string;
  outcome: 'resisted' | 'obeyed' | 'failed';
  roll?: number;
  total?: number;
  resolvedAt: string;
}

export interface SentientWeaponWhisper {
  id: string;
  weaponName: string;
  entityArchetype: 'darkin' | 'cursed' | 'hextech_relic' | 'void_artifact';
  targetCharacterId: string; // characterId or 'all'
  targetCharacterName: string;
  quote: string;
  demand: string;
  requiresWillpowerCheck: boolean;
  willpowerDc: number;
  corruptionOnFail: number;
  createdAt: string;
  status: 'active' | 'resolved';
  resolutions?: SentientWeaponWhisperResolution[];
}

export interface AuctionBidEntry {
  id: string;
  bidderName: string;
  bidderType: 'player' | 'npc';
  characterId?: string;
  amount: number;
  currency: 'goldGears' | 'silverSerpents';
  timestamp: string;
  taunt?: string;
}

export interface BlackMarketAuctionState {
  id: string;
  status: 'live' | 'sold' | 'cancelled';
  itemName: string;
  itemDescription: string;
  itemCategory: string;
  rarity: 'Rare' | 'Epic' | 'Legendary' | 'Mythic';
  icon: string;
  currency: 'goldGears' | 'silverSerpents';
  startingBid: number;
  minIncrement: number;
  currentBid: number;
  highestBidderName: string;
  highestBidderType: 'player' | 'npc' | 'none';
  highestBidderCharId?: string;
  endsAtTimestamp: number;
  npcRivalsEnabled: boolean;
  npcMaxCeiling: number;
  bidHistory: AuctionBidEntry[];
  settled?: boolean;
  createdAt: string;
}

export interface EternalMilestoneCallout {
  id: string;
  characterId: string;
  characterName: string;
  eternalKey: string;
  eternalLabel: string;
  milestoneValue: number;
  currentValue: number;
  unit: string;
  accentColor: string;
  createdAt: number;
}

export interface CampaignState {
  id: string;
  sessions: SessionLog[];
  quests: Quest[];
  npcs: NPC[];
  factions: Faction[];
  rumors: Rumor[];
  treasury: Wallet;
  treasuryLog: LedgerTransaction[];
  partyStash?: StashItem[];
  campaignEstates?: EstateProperty[];
  secretWhispers?: SecretWhisper[];
  mailLetters?: MailLetter[];
  worldClock: WorldClock;
  notes: string;
  dmNotes: string;
  initiative: InitiativeCombatant[];
  settlementOverrides?: Record<string, SettlementOverride>;
  partyLocationId?: string; // Current settlement/location ID where the adventuring party is stationed
  partyCamp?: {
    locationId: string;
    campName?: string;
    guardedBy?: string;
    establishedDate?: string;
    notes?: string;
    suppliesDays?: number;
  };
  customHolidays?: any[];
  activeFestivalBlessing?: {
    holidayId: string;
    name: string;
    icon: string;
    perk: string;
    claimedAtDate: string;
    deityHonored?: string;
  };
  weatherOverride?: WeatherOverride;
  historicalWeatherRecords?: WeatherRecord[];
  weatherTempScale?: 'F' | 'C';
  customVillains?: Villain[];
  villainImages?: Record<string, string>;
  villainThreatLevels?: Record<string, number>;
  activePuzzle?: ActiveRunePuzzle | null;
  puzzleHistory?: ActiveRunePuzzle[];
  wantedPosters?: WantedPoster[];
  regionalHeat?: Record<string, RegionalHeatState>;
  pendingAmbush?: PendingAmbushEncounter | null;
  partyTrophies?: PartyTrophy[];
  activeWeaponWhisper?: SentientWeaponWhisper | null;
  weaponWhisperLog?: SentientWeaponWhisper[];
  blackMarketAuction?: BlackMarketAuctionState | null;
  auctionHistory?: BlackMarketAuctionState[];
  adventuringParty?: AdventuringParty | null;
}

export type CombatStatusKind = 'Stunned' | 'Rooted' | 'Shielded' | 'Ignited' | 'Slowed';

export interface CombatStatusEffect {
  kind: CombatStatusKind;
  turnsRemaining: number;
  potency?: number; // e.g. ignite true damage per turn
}

export interface LeagueAbilitySlot {
  key: 'Q' | 'W' | 'E' | 'R';
  name: string;
  icon: string;
  cooldownMax: number;
  cooldownRemaining: number;
  manaCost: number;
  damageType: 'physical' | 'magic' | 'true' | 'heal' | 'shield';
  diceExpr: string;
  targetMode: 'enemy' | 'ally' | 'self' | 'all-allies';
  saveType?: 'STR' | 'DEX' | 'CON' | 'WIS';
  statusApplied?: CombatStatusKind;
  statusDuration?: number;
  description: string;
}

export interface CombatFloatingEvent {
  id: string;
  targetId: string;
  text: string;
  kind: 'physical' | 'magic' | 'true' | 'heal' | 'shield' | 'crit' | 'miss' | 'status';
  createdAt: number;
}

export interface BattleFighter {
  id: string;
  name: string;
  className?: string;
  portrait?: string;
  hp: number;
  maxHp: number;
  shield: number;
  ac: number;
  magicResist: number;
  abilityPower: number;
  attackBonus: number;
  speed: number;
  critRange: number;
  stats: StatScores;
  level: number;
  weapon: EquippedWeapon;
  mana: number;
  maxMana: number;
  initiative: number;
  down: boolean;
  deathSaves: { successes: number; failures: number };
  statuses: CombatStatusEffect[];
  abilities: LeagueAbilitySlot[];
  mantraReady: boolean;
  mantraActive: boolean;
  activeEffects: string[];
  terrainPerkName?: string;
  terrainPerkSummary?: string;
  terrainMatchedReason?: string;
  terrainHazardImmune?: boolean;
  terrainHazardApplies?: boolean;
  killStreak?: number;
  bountyGold?: number;
  bountyBpXp?: number;
  bountyTier?: string;
  masteryLevel?: number;
  equippedTitle?: string;
  raceTag?: string;
  restDamageBonus?: number;
  restBuffLabel?: string;
  masterworkWeaponName?: string;
}

export interface BattleMonster {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  shield: number;
  ac: number;
  magicResist: number;
  mana: number;
  maxMana: number;
  attackStr: string;
  category: string;
  initiative: number;
  down: boolean;
  statuses: CombatStatusEffect[];
  ultCooldown: number;
  portrait?: string;
  regionTag?: string;
  isBoss?: boolean;
  killStreak?: number;
  bountyGold?: number;
  bountyBpXp?: number;
  bountyTier?: string;
}

export interface CombatTurn {
  type: 'party' | 'monster';
  idx: number;
  initiative: number;
}

export interface BattleLogEntry {
  type: 'hit' | 'miss' | 'crit' | 'system' | 'death' | 'magic' | 'true' | 'heal' | 'shield' | '';
  text: string;
  vignette?: 'physical' | 'magic' | 'true' | 'crit' | 'shield' | 'heal' | 'death' | 'miss' | 'streak' | 'shutdown' | 'masterwork' | 'system';
}

export interface BattleState {
  phase: 'setup' | 'active' | 'over';
  round: number;
  turnIndex: number;
  turnOrder: CombatTurn[];
  party: BattleFighter[];
  monsters: BattleMonster[];
  log: BattleLogEntry[];
  winner?: 'party' | 'mon';
  arenaLocationId?: string;
  diceRolls?: CombatDiceRollRecord[];
  battlePassXpEarned?: number;
}

export interface AnalyticsEvent {
  id: string;
  timestamp: number;
  eventType: 'dice_roll' | 'coin_flip' | 'battle_start' | 'battle_win' | 'spell_cast' | 'level_up' | 'session_start' | 'state_sync';
  metadata?: Record<string, any>;
}

export interface SystemPerformanceMetrics {
  fps: number;
  memoryUsageMb: number;
  firestoreLatencyMs: number;
  lastSyncTime: number;
  totalEventsCount: number;
  diceRollsCount: number;
  battlesFoughtCount: number;
  spellsCastCount: number;
  coinsFlippedCount: number;
  activeUsersCount: number;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  isAnonymous: boolean;
  createdAt: string;
}

// -------------------------------------------------------------
// PURCHASABLE ASSETS & HOME UNIVERSAL STORAGE
// -------------------------------------------------------------

export interface StoredAnimal {
  id: string;
  name: string;
  species: string; // 'Poro' | 'Elnuk' | 'Silverwing' | 'Drüvask Boar' | 'Noxian Basilisk' | 'Skaarl Lizard' | 'Warhorse' | 'Elemental Construct'
  category: 'livestock' | 'mount' | 'pet';
  nickname?: string;
  icon: string;
  status: 'pastured' | 'stabled' | 'traveling_with_party' | 'in_use';
  feedDaysRemaining?: number;
  yieldInfo?: string;
  notes?: string;
  acquiredDate?: string;
}

export interface StoredVehicle {
  id: string;
  name: string;
  type: 'land' | 'water' | 'air';
  category: 'carriage' | 'wagon' | 'boat' | 'ship' | 'sled' | 'skiff' | 'galleon' | 'airship' | 'hoverboard' | 'skimmer';
  icon: string;
  capacity: string;
  speed: string;
  condition: 'Pristine' | 'Weathered' | 'Damaged' | 'Drydocked';
  status: 'garaged_at_home' | 'docked_at_home' | 'in_use';
  cargo?: string[];
  notes?: string;
  acquiredDate?: string;
}

export interface HomeVaultItem {
  id: string;
  name: string;
  category: 'weapon' | 'armor' | 'potion' | 'ingredient' | 'meal' | 'trophy' | 'curio' | 'misc';
  quantity: number;
  notes?: string;
  depositedAt?: string;
}

export interface CharacterHome {
  homeName: string;
  homeType:
    | 'Zaun Sump Loft'
    | 'Piltover Hextech Workshop'
    | 'Bilgewater Dockside Tavern'
    | 'Ionian Bamboo Sanctuary'
    | 'Demacian Stone Manor'
    | 'Noxian War-Keep'
    | 'Freljordian Hearth-Lodge'
    | 'Shuriman Oasis Outpost'
    | 'Targonian Mountain Hermitage'
    | 'Ixtali Canopy Villa'
    | 'Cottage'
    | 'Farmstead'
    | 'Townhouse'
    | 'Manor'
    | 'Villa'
    | 'Keep'
    | 'Hideout'
    | 'Longhouse'
    | 'Tower'
    | 'Guildhall';
  location: string;
  description: string;
  vaultItems: HomeVaultItem[];
  storedAnimals: StoredAnimal[];
  storedVehicles: StoredVehicle[];
  cofferGold?: number;
}

export interface PurchasableAsset {
  id: string;
  name: string;
  type: 'vehicle' | 'animal';
  category: 'livestock' | 'mount' | 'pet' | 'land_vehicle' | 'water_vehicle' | 'air_vehicle';
  costGold: number;
  icon: string;
  speed?: string;
  capacity?: string;
  hp?: number;
  upkeep?: string;
  description: string;
  lore: string;
  perk?: string;
}

// -------------------------------------------------------------
// VILLAINS OF RUNETERRA & HOMEBREW VILLAIN CREATOR
// -------------------------------------------------------------

export type VillainThreatTier = 'Regional Menace' | 'High Warlord' | 'Cataclysmic' | 'World-Ender';

export type VillainAbilitySlot =
  | 'Passive'
  | 'Q'
  | 'W'
  | 'E'
  | 'R (Ultimate)'
  | 'Lair Action'
  | 'Legendary Action';

export interface VillainAbility {
  id: string;
  slot: VillainAbilitySlot;
  name: string;
  type: string;
  mechanics: string;
  description: string;
}

export interface Villain {
  id: string;
  name: string;
  epithet: string;
  region: string;
  faction: string;
  archetype: string;
  threatTier: VillainThreatTier;
  alignment: string;
  cr: string;
  hp: number;
  ac: number;
  speed: string;
  stats: StatScores;
  resistances: string;
  weaknesses: string;
  lair: string;
  quote: string;
  summary: string;
  backstory: string;
  motivesAndSchemes: string;
  alliesAndRivals: string;
  powersSummary: string;
  abilities: VillainAbility[];
  signatureItems: string[];
  lootDrops: string[];
  portraitImage?: string;
  threatLevel?: number; // 0-100 campaign impact meter
  accentColor?: 'crimson' | 'emerald' | 'violet' | 'cyan' | 'amber' | 'rose';
  isHomebrew?: boolean;
  createdBy?: string;
  createdAt?: string;
}

export interface UpdateEntry {
  id: string;
  version: string;
  date: string;
  title: string;
  category: 'Major Expansion' | 'World Feature' | 'Gameplay' | 'Visuals & Polish' | 'DM Tool' | string;
  icon: string;
  summary: string;
  highlights: string[];
  author?: string;
  isCustom?: boolean;
}

// -------------------------------------------------------------
// SEASON 1 BATTLE PASS (SHOP-LOCKED EXCLUSIVE REWARDS)
// -------------------------------------------------------------

export type BattlePassRewardCategory =
  | 'weapon'
  | 'armor'
  | 'item'
  | 'spell'
  | 'consumable'
  | 'currency'
  | 'mount'
  | 'pet';

export type BattlePassRarity = 'Rare' | 'Epic' | 'Legendary' | 'Mythic';

export interface BattlePassTier {
  id: string;
  tierNumber: number;
  title: string;
  xpRequired: number;
  rewardCategory: BattlePassRewardCategory;
  rewardName: string;
  rarity: BattlePassRarity;
  icon: string;
  description: string;
  mechanics?: string;
  /** Optional custom image key stored in campaigns/main-campaign/itemImages */
  customImageKey?: string;
  /** Optional structured payload for claiming directly into character sheet */
  rewardStats?: {
    damageDice?: string;
    damageType?: string;
    armorType?: 'Light' | 'Medium' | 'Heavy' | 'Shield';
    baseAc?: number;
    spellLevel?: number;
    spellSchool?: string;
    manaCost?: number;
    goldGears?: number;
    silverSerpents?: number;
    hexCrystals?: number;
    species?: string;
    vehicleType?: 'land' | 'water' | 'air';
    speed?: string;
  };
  /** Map of characterId -> ISO timestamp when claimed */
  claimedBy?: Record<string, string>;
}

export interface BattlePassState {
  seasonId: string;
  seasonNumber: number;
  seasonName: string;
  subtitle: string;
  totalXp: number;
  /** Optional per-character Season Pass XP override (used when resetting an individual character to 0 progress) */
  characterXp?: Record<string, number>;
  /** Tracks one-time per-character Battle Pass reset epochs */
  resetEpochs?: Record<string, string>;
  tiers: BattlePassTier[];
  xpLog: Array<{
    id: string;
    amount: number;
    source: string;
    timestamp: string;
  }>;
  updatedAt?: string;
}

// -------------------------------------------------------------
// SEASON TRAILERS (ADMIN-UPLOADED VIDEO CINEMATICS)
// -------------------------------------------------------------

export interface SeasonTrailer {
  id: string;
  title: string;
  season: string; // e.g. 'Season 1', 'Season 2'
  description: string;
  sourceType: 'bundled' | 'chunks' | 'url';
  videoUrl?: string; // for 'url'
  mimeType?: string;
  chunkCount?: number;
  sizeBytes?: number;
  durationSec?: number;
  thumbnailDataUrl?: string;
  uploadedBy?: string;
  uploadedAt: string;
  isFeatured?: boolean;
  /** Admin audio studio controls */
  muteOriginalVideo?: boolean;
  audioSourceType?: 'none' | 'chunks' | 'url';
  audioUrl?: string;
  audioFileName?: string;
  audioMimeType?: string;
  audioChunkCount?: number;
  audioSizeBytes?: number;
  audioVolume?: number; // 0 to 1
  audioOffsetSec?: number; // start offset in seconds
  audioLoop?: boolean;
}

// -------------------------------------------------------------
// BATTLE ARENA LOCATIONS, HAZARDS & DICE / VFX RECORDS
// -------------------------------------------------------------

export type ArenaLocationGroup = 'runeterra' | 'open_world' | 'wicked_lands';

export interface ArenaHazardRule {
  name: string;
  severity: 'High-Rank';
  summary: string;
  effectCode: 'void_rift' | 'black_mist' | 'noxian_pit' | 'howling_abyss' | 'zaun_sump';
  immuneKeywords: string[];
}

export interface ArenaLocation {
  id: string;
  name: string;
  subtitle: string;
  group: ArenaLocationGroup;
  regionTag: string;
  icon: string;
  atmosphere: string;
  accentGradient: string;
  synergyKeywords: string[];
  synergyPerkName: string;
  synergyPerkSummary: string;
  synergyBonuses: {
    attackBonus?: number;
    acBonus?: number;
    apBonus?: number;
    mrBonus?: number;
    speedBonus?: number;
    critMin?: number;
    openingShield?: number;
  };
  hazard?: ArenaHazardRule | null;
}

export interface CombatDiceRollRecord {
  id: string;
  actorSide: 'player' | 'enemy';
  actorName: string;
  targetName?: string;
  actionName: string;
  d20: number;
  modifier: number;
  total: number;
  targetThreshold?: number;
  thresholdLabel?: 'AC' | 'DC';
  outcome: 'HIT' | 'MISS' | 'CRIT' | 'SAVED' | 'FAILED' | 'HEAL' | 'SHIELD' | 'ROLL';
  damageSummary?: string;
  damageType?: 'physical' | 'magic' | 'true' | 'heal' | 'shield';
  timestamp: number;
}

export interface CombatVfxEvent {
  id: string;
  targetId: string;
  kind: 'physical' | 'magic' | 'true' | 'heal' | 'shield' | 'crit' | 'miss';
  createdAt: number;
}

// -------------------------------------------------------------
// SOLO PLAY RPG MODE (CAMPAIGN 1: THE IRON RETURN)
// -------------------------------------------------------------

export type SoloRegionId =
  | 'piltover'
  | 'zaun'
  | 'bilgewater'
  | 'freljord'
  | 'noxus'
  | 'demacia'
  | 'ionia'
  | 'shadow_isles'
  | 'shurima'
  | 'targon'
  | 'ixtal'
  | 'bandle_city'
  | 'icathia'
  | 'howling_abyss';

export interface SoloStoryChoiceLog {
  id: string;
  timestamp: string;
  regionId: SoloRegionId;
  sceneId: string;
  npcName: string;
  choiceLabel: string;
  outcomeSummary?: string;
}

export interface SoloStoryLogEntry {
  id: string;
  timestamp: string;
  regionId: SoloRegionId;
  category: 'travel' | 'dialogue' | 'skill' | 'combat' | 'runestone' | 'reward' | 'finale';
  text: string;
}

export interface SoloBattleLogRecord {
  id: string;
  timestamp: string;
  enemyName: string;
  regionId: SoloRegionId;
  outcome: 'victory' | 'defeat' | 'escaped';
  summary: string;
}

export interface SoloCampaignRunSnapshot {
  currentRegionId: SoloRegionId;
  currentSceneId: string;
  chapter: number;
  runestonesCollected: string[];
  visitedRegions: SoloRegionId[];
  completedScenes: string[];
  flags: Record<string, boolean>;
  npcTrust: Record<string, number>;
  clues: string[];
  campaignCompleted?: boolean;
  endingAchieved?: string;
}

export interface SoloStoryProgress {
  characterId: string;
  characterName: string;
  playerName?: string;
  portrait?: string;
  campaignId: string;
  campaignTitle?: string;
  currentRegionId: SoloRegionId;
  currentSceneId: string;
  chapter: number;
  runestonesCollected: string[]; // IDs of shattered/recovered Runestones (0 to 5)
  visitedRegions: SoloRegionId[];
  completedScenes: string[];
  flags: Record<string, boolean>;
  npcTrust: Record<string, number>; // npcId -> trust score (-3 to +6)
  clues: string[];
  choicesMade: SoloStoryChoiceLog[];
  storyLog: SoloStoryLogEntry[];
  recentBattleLogs?: SoloBattleLogRecord[];
  campaignSnapshots?: Record<string, SoloCampaignRunSnapshot>;
  liveMapPos?: { x: number; y: number };
  travelDestinationId?: SoloRegionId | null;
  isTraveling?: boolean;
  ambushPending?: boolean;
  warReadiness?: number; // 0 to 100 War Effort for Chapter 10 Finale
  recruitedAllies?: string[]; // npcIds recruited for the Chapter 10 Finale
  completedSideQuests?: string[]; // side quest IDs completed across Runeterra
  tavernChattedNpcs?: string[]; // npcIds bonded with in the Tavern
  answeredBondQuestions?: string[]; // Bond memory question IDs answered correctly
  seenBanterIds?: string[]; // Recently triggered travel banter IDs to avoid immediate repeats
  claimedChoiceRewards?: string[]; // `${sceneId}::${choiceId}` keys already claimed (prevents repeat XP/Gold farming)
  defeatedEnemyIds?: string[]; // Enemy template IDs already defeated (applies diminishing repeat XP)
  campaignCompleted?: boolean;
  endingAchieved?: string;
  battlesWonSolo: number;
  storyResetEpoch?: string;
  characterResetEpoch?: string;
  updatedAt: string;
}

export interface SoloAssetRecord {
  key: string; // e.g. 'bg:lobby', 'bg:piltover', 'bg:tavern', 'npc:archivist_seren'
  kind: 'background' | 'npc_portrait';
  dataUrl?: string;
  customName?: string;
  customTitle?: string;
  updatedAt: string;
}

export interface SoloNpcDocument {
  id: string;
  name: string;
  title: string;
  role: string;
  faction: string;
  regionId: SoloRegionId;
  portraitUrl?: string;
  sigil: string;
  accentHex: string;
  bio: string;
  isCustom?: boolean;
  updatedAt?: string;
}

export interface SoloAuthorableChoice {
  id: string;
  label: string;
  sublabel?: string;
  tone?: 'gold' | 'teal' | 'crimson' | 'violet' | 'emerald';
  // --- Requirements ---
  requireFlag?: string;
  forbidFlag?: string;
  requireMinRunestones?: number;
  requireNpcTrust?: { npcId: string; min: number };
  requireMinAttribute?: { ability: keyof StatScores; min: number };
  requireGold?: number;
  requireItem?: string;
  skillCheck?: {
    skillKey: string;
    skillLabel: string;
    ability: keyof StatScores;
    dc: number;
  };
  // --- Outcomes / Consequence Matrix ---
  nextSceneId?: string;
  failSceneId?: string;
  triggerBattleId?: string;
  setFlags?: Record<string, boolean>;
  failSetFlags?: Record<string, boolean>;
  trustDelta?: Record<string, number>;
  failTrustDelta?: Record<string, number>;
  addClue?: string;
  grantRunestoneId?: string;
  reward?: {
    xp?: number;
    bpXp?: number;
    goldGears?: number;
    silverSerpents?: number;
    hexCrystals?: number;
    itemName?: string;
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
  };
  failDamageHp?: number;
  advanceChapterTo?: number;
  travelToRegion?: SoloRegionId;
  recruitAllyId?: string;
  warReadinessDelta?: number;
  completeSideQuestId?: string;
  markCampaignEnding?: string;
}

export interface SoloAuthorableScene {
  id: string;
  regionId: SoloRegionId;
  chapter: number;
  title: string;
  locationLabel: string;
  npcId: string;
  mood?: 'mystery' | 'danger' | 'triumph' | 'alliance' | 'iron';
  text: string;
  choices: SoloAuthorableChoice[];
}

export interface SoloCampaignDocument {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  published: boolean;
  isDefault?: boolean;
  startRegionId: SoloRegionId;
  startSceneId: string;
  regionEntryScenes: Partial<Record<SoloRegionId, string>>;
  regionRevisitScenes?: Partial<Record<SoloRegionId, string>>;
  scenes: Record<string, SoloAuthorableScene>;
  createdAt: string;
  updatedAt: string;
}

export type SoloAmbushAdvantage = 'normal' | 'advantage' | 'disadvantage';

// -------------------------------------------------------------
// ONLINE CO-OP / MULTIPLAYER STORY MODE & ADMIN MODERATION
// -------------------------------------------------------------

export interface CoopPlayerProfile {
  uid: string;
  username: string;
  avatarUrl: string;
  email?: string;
  profileComplete: boolean;
  bio?: string;
  characterId?: string;
  characterName?: string;
  characterClass?: string;
  characterRegion?: string;
  characterLevel: number;
  characterHp: number;
  characterMaxHp: number;
  characterMana: number;
  characterMaxMana: number;
  characterAc: number;
  characterPortrait?: string;
  characterStats?: StatScores;
  characterTitle?: string;
  profileVfx?: ProfileVfxId;
  mapRegionId?: SoloRegionId;
  mapX?: number;
  mapY?: number;
  alignmentScore?: number; // -100 (True Villain) to +100 (True Champion)
  alignmentPerkApplied?: 'champion' | 'villain' | null;
  npcTrust?: Record<string, number>; // npcId -> trust score (-4 to 10; 10 = Full Trust)
  completedTrustQuests?: string[];
  completedWorldEncounters?: string[];
  activePartyId?: string | null;
  online: boolean;
  lastSeenAt: number;
  createdAt: string;
  updatedAt: string;
}

export type ProfileVfxId =
  | 'none'
  | 'hextech_pulse'
  | 'golden_ascendant'
  | 'void_rift'
  | 'freljord_frost'
  | 'infernal_ember'
  | 'spirit_blossom'
  | 'celestial_starlight';

export interface CoopUserBan {
  uid: string;
  username?: string;
  email?: string;
  reason: string;
  type: 'temporary' | 'permanent';
  expiresAt?: number | null; // Epoch ms if temporary
  bannedBy: string;
  bannedAt: number;
  active: boolean;
}

export interface CoopTavernMessage {
  id: string;
  uid: string;
  username: string;
  avatarUrl?: string;
  profileVfx?: ProfileVfxId;
  characterName?: string;
  characterLevel?: number;
  type: 'chat' | 'story' | 'recruit' | 'system' | 'admin';
  title?: string;
  text: string;
  partyId?: string;
  partyName?: string;
  createdAt: number;
}

export interface CoopPartyMember {
  uid: string;
  username: string;
  avatarUrl?: string;
  characterId: string;
  characterName: string;
  characterClass: string;
  characterLevel: number;
  characterPortrait?: string;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  ac: number;
  shield: number;
  down: boolean;
  ready: boolean;
  stats: StatScores;
  joinedAt: number;
}

export interface CoopVoteOption {
  id: string;
  label: string;
  sublabel?: string;
  regionId?: SoloRegionId;
  sceneId?: string;
  choiceId?: string;
  sideQuestId?: string;
}

export interface CoopDestinationVote {
  id: string;
  kind: 'travel' | 'choice' | 'sidequest';
  prompt: string;
  proposedByUid: string;
  proposedByName: string;
  options: CoopVoteOption[];
  votes: Record<string, string>; // uid -> optionId
  createdAt: number;
  expiresAt: number;
  resolvedOptionId?: string | null;
  status: 'open' | 'resolved' | 'cancelled';
}

export interface LiveDiceRollEvent {
  id: string;
  rollerSide: 'player' | 'ally' | 'enemy' | 'dm';
  rollerUid?: string;
  rollerName: string;
  rollerAvatar?: string;
  actionLabel: string;
  sides: number;
  dieValue: number;
  modifier: number;
  total: number;
  targetDcOrAc?: number;
  targetLabel?: string; // e.g. 'AC' | 'DC' | 'MR'
  outcome: 'CRIT' | 'FUMBLE' | 'HIT' | 'MISS' | 'PASS' | 'FAIL' | 'HEAL' | 'SHIELD' | 'INIT';
  damageOrEffect?: string;
  damageFormula?: string;
  damageRolls?: number[];
  timestamp: number;
}

export interface CoopActiveBattle {
  id: string;
  enemyId: string;
  enemyName: string;
  enemyTitle: string;
  enemyRegion: string;
  enemyPortrait?: string;
  enemyHp: number;
  enemyMaxHp: number;
  enemyShield: number;
  enemyAc: number;
  enemyAttackBonus: number;
  enemyDamageDice: string;
  enemySpecialName: string;
  enemySpecialDesc: string;
  enemySpecialDamageDice: string;
  enemyXpReward: number;
  enemyBpXpReward: number;
  enemyGoldReward: number;
  enemyLootItem?: string;
  round: number;
  turnOrder: Array<{ kind: 'player' | 'enemy'; id: string; name: string; initiative: number }>;
  turnIndex: number;
  log: Array<{ id: string; tone: 'player' | 'enemy' | 'system' | 'crit' | 'heal'; text: string; timestamp: number }>;
  status: 'active' | 'victory' | 'defeat';
  sourceSideQuestId?: string;
  sourceEncounterId?: string;
  sourceTrustQuestId?: string;
  sourceVictorySceneId?: string;
  sourceRunestoneId?: string;
  enemyStunned?: boolean;
  rewardClaimedByUids?: string[];
}

export interface CoopPartyDocument {
  id: string;
  name: string;
  leaderUid: string;
  leaderName: string;
  visibility: 'public' | 'invite_only';
  status: 'lobby' | 'adventuring' | 'combat' | 'completed';
  maxMembers: number; // Strictly real players (up to 4), NPC combat allies disabled
  memberUids: string[];
  members: Record<string, CoopPartyMember>;
  campaignId: string;
  currentRegionId: SoloRegionId;
  currentSceneId: string;
  chapter: number;
  runestonesFound: string[];
  visitedRegions: SoloRegionId[];
  completedSideQuests: string[];
  activeSideQuestId?: string | null;
  activeSideQuestStage?: number;
  claimedChoices: string[];
  flags: Record<string, boolean>;
  activeVote?: CoopDestinationVote | null;
  activeBattle?: CoopActiveBattle | null;
  diceFeed: LiveDiceRollEvent[];
  storyLog: Array<{ id: string; speaker: string; text: string; tone: 'story' | 'vote' | 'combat' | 'admin' | 'reward'; timestamp: number }>;
  adminAnnouncement?: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface CoopPartyInvite {
  id: string;
  partyId: string;
  partyName: string;
  fromUid: string;
  fromUsername: string;
  toUid: string;
  toUsername: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
}

// =============================================================
// CO-OP PARTY VS. PARTY PVP & 4-HOUR VILLAIN WORLD MINI-BOSSES
// =============================================================

export interface CoopPvpCombatant {
  uid: string;
  side: 'challenger' | 'defender';
  partyId: string;
  username: string;
  avatarUrl?: string;
  characterId: string;
  characterName: string;
  characterClass: string;
  characterLevel: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  ac: number;
  shield: number;
  down: boolean;
  fled: boolean;
  stats: { str: number; dex: number; con: number; int: number; wis: number; cha: number };
  inventorySnapshot: string[];
}

export interface CoopPvpMatch {
  id: string;
  initiatorUid: string;
  initiatorUsername: string;
  challengerPartyId: string;
  challengerPartyName: string;
  challengerLeaderUid: string;
  challengerLeaderName: string;
  defenderPartyId: string;
  defenderPartyName: string;
  defenderLeaderUid: string;
  defenderLeaderName: string;
  challengerLeaderApproved: boolean;
  defenderLeaderApproved: boolean;
  participantUids: string[];
  status: 'pending_consent' | 'active' | 'loot_selection' | 'completed' | 'declined';
  round: number;
  turnOrder: Array<{ uid: string; side: 'challenger' | 'defender'; name: string; initiative: number }>;
  turnIndex: number;
  combatants: Record<string, CoopPvpCombatant>;
  diceFeed: LiveDiceRollEvent[];
  log: Array<{ id: string; tone: 'challenger' | 'defender' | 'crit' | 'flee' | 'system' | 'loot'; text: string; timestamp: number }>;
  winnerSide?: 'challenger' | 'defender' | null;
  winnerPartyId?: string | null;
  winnerPartyName?: string | null;
  loserPartyId?: string | null;
  loserPartyName?: string | null;
  bonusXpReward: number;
  xpClaimedByUids: string[];
  lootClaimed: boolean;
  lootClaimedByUid?: string | null;
  lootClaimedByName?: string | null;
  lootFromUid?: string | null;
  lootFromCharacterId?: string | null;
  lootFromCharacterName?: string | null;
  lootItemName?: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface CoopWorldBossParticipant {
  uid: string;
  username: string;
  avatarUrl?: string;
  characterId: string;
  characterName: string;
  characterClass: string;
  characterLevel: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  ac: number;
  shield: number;
  status: 'alive' | 'dead_locked' | 'victorious';
  damageDealt: number;
  rewardClaimed: boolean;
  claimedLootItem?: string | null;
  diedAt?: number | null;
  joinedAt: number;
}

export interface CoopWorldBossEvent {
  id: string;
  cycleId: number;
  villainId: string;
  villainName: string;
  villainTitle: string;
  villainRegion: string;
  villainThreatTier: string;
  villainPortrait: string;
  hp: number;
  maxHp: number;
  ac: number;
  attackBonus: number;
  damageDice: string;
  specialName: string;
  specialDesc: string;
  specialDice: string;
  xpReward: number;
  bpXpReward: number;
  goldReward: number;
  specialLootPool: string[];
  status: 'active' | 'defeated';
  startedAt: number;
  endsAt: number;
  participants: Record<string, CoopWorldBossParticipant>;
  diceFeed: LiveDiceRollEvent[];
  log: Array<{ id: string; tone: 'player' | 'boss' | 'death' | 'loot' | 'system'; text: string; timestamp: number }>;
  updatedAt: number;
}

// =============================================================
// CO-OP LIVE MAP DIRECT CHAT & PLAYER-TO-PLAYER TRADING
// =============================================================

export interface CoopDirectMessage {
  id: string;
  pairId: string; // sorted `${uidA}_${uidB}`
  participantUids: string[];
  fromUid: string;
  fromUsername: string;
  fromAvatarUrl?: string;
  fromProfileVfx?: ProfileVfxId;
  toUid: string;
  toUsername: string;
  text: string;
  createdAt: number;
}

export interface CoopTradeSideOffer {
  uid: string;
  username: string;
  characterId: string;
  characterName: string;
  items: string[];
  goldGears: number;
  accepted: boolean;
  applied: boolean;
}

export interface CoopTradeOffer {
  id: string;
  participantUids: string[];
  initiatorUid: string;
  status: 'open' | 'completed' | 'cancelled';
  regionId: SoloRegionId;
  offers: Record<string, CoopTradeSideOffer>;
  createdAt: number;
  updatedAt: number;
}

// =============================================================
// CO-OP WORLD EVENTS, CUSTOMIZABLE GUILDS & HELP SUPPORT (v3.6)
// =============================================================

export type CoopEventCategory = 'holiday' | 'festival' | 'boss_encounter' | 'flash_sale' | 'roadmap';
export type CoopEventStatus = 'live' | 'scheduled' | 'ended';

export interface CoopWorldEvent {
  id: string;
  title: string;
  category: CoopEventCategory;
  status: CoopEventStatus;
  summary: string;
  details: string;
  regionId?: SoloRegionId;
  rewardHighlight?: string;
  discountNote?: string;
  startsAt: string; // ISO date or readable schedule label
  endsAt?: string;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export type CoopGuildRole = 'owner' | 'officer' | 'member';

export interface CoopGuildMember {
  uid: string;
  username: string;
  avatarUrl?: string;
  profileVfx?: ProfileVfxId;
  characterName: string;
  characterLevel: number;
  role: CoopGuildRole;
  joinedAt: number;
}

export interface CoopGuildBankItem {
  id: string;
  name: string;
  category?: string;
  notes?: string;
  depositedByUid: string;
  depositedByName: string;
  depositedAt: number;
}

export interface CoopGuildNewsPost {
  id: string;
  title: string;
  body: string;
  pinned?: boolean;
  authorUid: string;
  authorName: string;
  createdAt: number;
}

export interface CoopGuildBarMessage {
  id: string;
  uid: string;
  username: string;
  avatarUrl?: string;
  role: CoopGuildRole;
  text: string;
  createdAt: number;
}

export interface CoopGuildDocument {
  id: string;
  name: string;
  tag: string;
  emblemUrl?: string;
  description: string;
  rules: string;
  lore: string;
  recruitmentNote: string;
  recruiting: boolean;
  ownerUid: string;
  ownerName: string;
  maxMembers: number;
  memberUids: string[];
  members: Record<string, CoopGuildMember>;
  bannedUids: string[];
  hqRegionId: SoloRegionId;
  hqX: number;
  hqY: number;
  hqPlaced: boolean;
  bankGold: number;
  bankItems: CoopGuildBankItem[];
  newsPosts: CoopGuildNewsPost[];
  barMessages: CoopGuildBarMessage[];
  createdAt: number;
  updatedAt: number;
}

export type HelpTicketCategory = 'bug' | 'account' | 'gameplay' | 'guild_event' | 'other';
export type HelpTicketStatus = 'open' | 'replied' | 'resolved';

export interface HelpSupportTicket {
  id: string;
  uid: string;
  email?: string;
  username: string;
  category: HelpTicketCategory;
  subject: string;
  message: string;
  status: HelpTicketStatus;
  adminReply?: string;
  repliedBy?: string;
  createdAt: number;
  updatedAt: number;
}

// -------------------------------------------------------------
// SESSION HUB & SESSION-SCOPED DM / ADMIN PERMISSIONS
// -------------------------------------------------------------

export type GameMode = 'menu' | 'solo' | 'hosted' | 'coop';

export type HostedSessionWeatherIcon =
  | 'sun'
  | 'cloud'
  | 'rain'
  | 'storm'
  | 'snow'
  | 'fog'
  | 'eclipse'
  | 'hextech';

export interface HostedSessionScene {
  id: string;
  chapterNumber: number;
  title: string;
  storyText: string;
  dialogue: string;
  backdropPreset: string;
  backdropUrl?: string;
  weatherIcon: HostedSessionWeatherIcon;
  weatherLabel: string;
  updatedAt: number;
}

export interface HostedSessionNpc {
  id: string;
  name: string;
  role: 'npc' | 'enemy' | 'boss';
  title: string;
  hp: number;
  maxHp: number;
  ac: number;
  attackBonus: number;
  damageDice: string;
  notes: string;
  alive: boolean;
}

export interface HostedSessionPlayer {
  uid: string;
  displayName: string;
  avatarUrl?: string;
  role: 'dm' | 'player';
  characterId?: string;
  characterName: string;
  hp: number;
  maxHp: number;
  ac: number;
  alignmentScore: number;
  stats: StatScores;
  inventory: string[];
  joinedAt: number;
  lastSeenAt: number;
}

export interface HostedSessionTurnEntry {
  id: string;
  name: string;
  kind: 'player' | 'enemy';
  initiative: number;
  uidOrNpcId: string;
}

export interface HostedSessionEncounter {
  id: string;
  title: string;
  active: boolean;
  round: number;
  turnIndex: number;
  turnOrder: HostedSessionTurnEntry[];
  enemyIds: string[];
  log: Array<{
    id: string;
    text: string;
    tone: 'dm' | 'player' | 'enemy' | 'dice';
    timestamp: number;
  }>;
}

export interface HostedSessionDiceOverride {
  id: string;
  rollerName: string;
  targetLabel: string;
  formula: string;
  naturalRoll: number;
  modifier: number;
  total: number;
  note: string;
  isDmOverride: boolean;
  timestamp: number;
}

export interface HostedSessionDocument {
  id: string;
  name: string;
  hostId: string;
  hostName: string;
  inviteCode: string;
  inviteRevoked: boolean;
  hasPassword: boolean;
  passcodeHash?: string;
  memberUids: string[];
  kickedUids: string[];
  players: Record<string, HostedSessionPlayer>;
  scenes: HostedSessionScene[];
  activeSceneId: string;
  npcs: HostedSessionNpc[];
  activeEncounter: HostedSessionEncounter | null;
  diceOverrides: HostedSessionDiceOverride[];
  createdAt: number;
  updatedAt: number;
}

export interface SessionInviteRecord {
  code: string;
  sessionId: string;
  sessionName: string;
  hostId: string;
  hostName: string;
  hasPassword: boolean;
  passcodeHash?: string;
  revoked: boolean;
  updatedAt: number;
}


