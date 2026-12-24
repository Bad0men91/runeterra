import React, { createContext, useContext, useEffect, useState, useCallback, useRef, useMemo } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  db,
  OperationType,
  formatFirestoreError,
  getDocCacheFirst,
  getDocsCacheFirst,
  isFirestoreQuotaError,
  sanitizeForFirestore,
  testFirestoreConnection,
} from '../lib/firebase';
import { STARTER_PACK } from '../data/starterPack';
import { MAP_LOCATIONS } from '../data/worldMapData';
import { INITIAL_FACTIONS } from '../data/factionsData';
import { INITIAL_RUMORS } from '../data/rumorsData';
import { DEFAULT_BATTLE_PASS_STATE } from '../data/battlePassData';
import { SOLO_STORY_RESET_EPOCH } from '../data/soloStoryData';
import {
  deleteAudioChunksFromFirestore,
  deleteVideoChunksFromFirestore,
} from '../utils/trailerStorage';
import { useAuth } from './AuthContext';
import {
  Character,
  Race,
  ClassDefinition,
  Spell,
  School,
  WeaponItem,
  PotionItem,
  GearItem,
  WorldBook,
  JobDefinition,
  Monster,
  LoreEntry,
  Religion,
  CampaignState,
  BattleState,
  UiConfig,
  BattlePassState,
  SeasonTrailer,
  SoloAssetRecord,
  SoloStoryProgress,
  SoloCampaignDocument,
  SoloNpcDocument,
  GameMode,
  HostedSessionDocument,
} from '../types';

interface CampaignContextType {
  characters: Character[];
  races: Race[];
  classes: ClassDefinition[];
  spells: Spell[];
  schools: School[];
  weapons: WeaponItem[];
  potions: PotionItem[];
  items: GearItem[];
  books: WorldBook[];
  jobs: JobDefinition[];
  monsters: Monster[];
  lore: LoreEntry[];
  religions: Religion[];
  campaign: CampaignState;
  battle: BattleState | null;
  starterImported: boolean;
  uiConfig: UiConfig;
  updateUiConfig: (newConfig: Partial<UiConfig>) => void;
  resetUiConfigToWeather: () => void;
  activeSection: string;
  setActiveSection: (sec: string) => void;
  activeCampaignTab: string;
  setActiveCampaignTab: (tab: string) => void;
  activeDMTab: string;
  setActiveDMTab: (tab: string) => void;
  activeEquipmentTab: string;
  setActiveEquipmentTab: (tab: string) => void;
  dmUnlocked: boolean;
  showDmModal: boolean;
  setShowDmModal: (open: boolean) => void;
  unlockDmScreen: (pass: string) => boolean;
  lockDmScreen: () => void;
  saveCharacter: (char: Character) => Promise<void>;
  saveCharacters: (chars: Character[]) => Promise<void>;
  saveCampaign: (camp: Partial<CampaignState>) => Promise<void>;
  saveCompendiumItem: (kind: string, item: any) => Promise<void>;
  deleteCompendiumItem: (kind: string, id: string) => Promise<void>;
  importStarterPack: () => Promise<string>;
  setBattleState: (b: BattleState | null) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  triggerBurst: (x: number, y: number, opts?: { count?: number; spread?: number; colors?: string[] }) => void;
  particles: Array<{ id: string; x: number; y: number; size: number; color: string; dx: number; dy: number }>;
  itemImages: Record<string, string>;
  saveItemImage: (itemKey: string, itemName: string, dataUrl: string) => Promise<void>;
  deleteItemImage: (itemKey: string) => Promise<void>;
  uiFlash: { id: number; type: 'tab' | 'dice' | 'crit' | 'levelup' | 'ultimate'; label?: string } | null;
  triggerUiFlash: (type: 'tab' | 'dice' | 'crit' | 'levelup' | 'ultimate', label?: string) => void;
  battlePass: BattlePassState;
  saveBattlePass: (next: BattlePassState) => Promise<void>;
  awardBattlePassXp: (amount: number, source: string, characterId?: string) => Promise<void>;
  trailers: SeasonTrailer[];
  saveTrailer: (trailer: SeasonTrailer) => Promise<void>;
  deleteTrailer: (trailer: SeasonTrailer) => Promise<void>;
  soloAssets: Record<string, SoloAssetRecord>;
  saveSoloAsset: (key: string, record: Omit<SoloAssetRecord, 'key' | 'updatedAt'>) => Promise<void>;
  deleteSoloAsset: (key: string) => Promise<void>;
  soloProgressMap: Record<string, SoloStoryProgress>;
  saveSoloProgress: (charId: string, progress: SoloStoryProgress) => Promise<void>;
  wipeAllSoloProgress: () => Promise<number>;
  soloCampaigns: Record<string, SoloCampaignDocument>;
  saveSoloCampaign: (campaign: SoloCampaignDocument) => Promise<void>;
  deleteSoloCampaign: (campaignId: string) => Promise<void>;
  soloNpcs: Record<string, SoloNpcDocument>;
  saveSoloNpc: (npc: SoloNpcDocument) => Promise<void>;
  deleteSoloNpc: (npcId: string) => Promise<void>;
  charactersHydrated: boolean;
  soloProgressHydrated: boolean;
  gameMode: GameMode;
  setGameMode: (mode: GameMode) => void;
  activeSessionId: string | null;
  activeSession: HostedSessionDocument | null;
  isSessionDm: boolean;
  enterHostedSession: (session: HostedSessionDocument) => void;
  leaveHostedSession: () => void;
  updateActiveSession: (patch: Partial<HostedSessionDocument>) => Promise<void>;
}

const VALID_LOCATION_IDS = new Set(MAP_LOCATIONS.map((l) => l.id));

export function normalizeWallet(raw: any): {
  goldGears: number;
  silverSerpents: number;
  bronzeCogs: number;
  hexCrystals: number;
  noxianMarks: number;
} {
  if (!raw || typeof raw !== 'object') {
    return { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 };
  }
  return {
    goldGears: Number(raw.goldGears ?? raw['harthmire' + 'Gold'] ?? 0) || 0,
    silverSerpents: Number(raw.silverSerpents ?? raw['harthmire' + 'Silver'] ?? 0) || 0,
    bronzeCogs: Number(raw.bronzeCogs ?? raw['titania' + 'Cedi'] ?? 0) || 0,
    hexCrystals: Number(raw.hexCrystals ?? raw['elven' + 'Gems'] ?? 0) || 0,
    noxianMarks: Number(raw.noxianMarks ?? raw['orc' + 'Teeth'] ?? 0) || 0,
  };
}

function normalizeCharacter(char: Character): Character {
  if (!char) return char;
  const loc = char.currentLocationId && VALID_LOCATION_IDS.has(char.currentLocationId) ? char.currentLocationId : 'piltover';
  const rawStats = (char.stats && typeof char.stats === 'object' ? char.stats : {}) as Partial<Character['stats']>;
  const safeStat = (val: unknown, fallback = 10) =>
    typeof val === 'number' && Number.isFinite(val) ? val : Number(val) || fallback;
  const safeMaxHp = typeof char.maxHp === 'number' && Number.isFinite(char.maxHp) && char.maxHp > 0 ? char.maxHp : 30;
  const safeHp =
    typeof char.hp === 'number' && Number.isFinite(char.hp)
      ? Math.max(0, Math.min(safeMaxHp, char.hp))
      : safeMaxHp;
  const safeMaxMana =
    typeof char.maxMana === 'number' && Number.isFinite(char.maxMana) && char.maxMana >= 0 ? char.maxMana : 20;
  const safeMana =
    typeof char.mana === 'number' && Number.isFinite(char.mana)
      ? Math.max(0, Math.min(safeMaxMana, char.mana))
      : safeMaxMana;
  const safeLevel = typeof char.level === 'number' && Number.isFinite(char.level) && char.level >= 1 ? char.level : 1;

  return {
    ...char,
    name: char.name || 'Runeterra Champion',
    className: char.className || 'Adventurer',
    level: safeLevel,
    hp: safeHp,
    maxHp: safeMaxHp,
    mana: safeMana,
    maxMana: safeMaxMana,
    stats: {
      str: safeStat(rawStats.str, 10),
      dex: safeStat(rawStats.dex, 10),
      con: safeStat(rawStats.con, 10),
      int: safeStat(rawStats.int, 10),
      wis: safeStat(rawStats.wis, 10),
      cha: safeStat(rawStats.cha, 10),
    },
    wallet: normalizeWallet((char as any).wallet),
    bankVault: char.bankVault ? normalizeWallet((char as any).bankVault) : undefined,
    currentLocationId: loc,
  };
}

const ICEBORN_MARKSMAN_LVL1_RESET_EPOCH = 'reset_iceborn_marksman_lvl1_2026_11_30';
const ASHER_FULL_RESET_EPOCH = 'reset_asher_full_wipe_2026_12_01';

function isExactIcebornMarksmanName(char: Character): boolean {
  const name = (char.name || '').toLowerCase().trim();
  return name.includes('iceborn') && name.includes('marksman');
}

function isIcebornMarksmanArchetype(char: Character): boolean {
  const name = (char.name || '').toLowerCase().trim();
  const race = (char.race || '').toLowerCase().trim();
  const cls = (char.className || '').toLowerCase().trim();
  const notes = (char.notes || '').toLowerCase();
  const isIceborn = race.includes('iceborn') || name.includes('iceborn');
  const isMarksman =
    cls.includes('marksman') ||
    cls.includes('piltover warden') ||
    notes.includes('marksman');
  return isIceborn && isMarksman;
}

function findIcebornMarksmanIds(chars: Iterable<Character>): Set<string> {
  const list = Array.from(chars);
  const exactMatches = list.filter(isExactIcebornMarksmanName);
  const targets = exactMatches.length > 0 ? exactMatches : list.filter(isIcebornMarksmanArchetype);
  return new Set(targets.map((c) => c.id));
}

function isAsherCharacter(char: Character): boolean {
  const name = (char.name || '').toLowerCase().trim();
  return name === 'asher' || /\basher\b/i.test(name);
}

function findAsherCharacterIds(chars: Iterable<Character>): Set<string> {
  const list = Array.from(chars);
  const targets = list.filter(isAsherCharacter);
  return new Set(targets.map((c) => c.id));
}

function buildResetCharacterToLevel1(char: Character, epoch?: string): Character {
  const currentLevel = Math.max(1, Number(char.level) || 1);
  const levelsRemoved = Math.max(0, currentLevel - 1);
  const conMod = Math.floor(((char.stats?.con ?? 10) - 10) / 2);
  const intMod = Math.floor(((char.stats?.int ?? 10) - 10) / 2);
  const wisMod = Math.floor(((char.stats?.wis ?? 10) - 10) / 2);
  const icebornBonus = (char.race || '').toLowerCase().includes('iceborn') ? 2 : 0;
  const minLvl1Hp = Math.max(10, 10 + conMod + icebornBonus);
  const minLvl1Mana = Math.max(6, 8 + Math.max(intMod, wisMod));
  const nextMaxHp = Math.max(minLvl1Hp, (Number(char.maxHp) || minLvl1Hp) - levelsRemoved * 6);
  const nextMaxMana = Math.max(minLvl1Mana, (Number(char.maxMana) || minLvl1Mana) - levelsRemoved * 3);

  return {
    ...char,
    level: 1,
    xp: 0,
    xpLog: [],
    hp: nextMaxHp,
    maxHp: nextMaxHp,
    mana: nextMaxMana,
    maxMana: nextMaxMana,
    ...(epoch ? { levelResetEpoch: epoch } : {}),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Full character wipe back to Level 1 with ALL items, weapons, armor, bags, pantry,
 * mounts/vehicles, and currency cleared (used for Asher's full reset).
 */
function buildFullWipeCharacterToLevel1(char: Character, epoch: string): Character {
  const baseReset = buildResetCharacterToLevel1(char, epoch);
  const dexMod = Math.floor(((char.stats?.dex ?? 10) - 10) / 2);
  const unarmoredAc = Math.max(10, 10 + dexMod);
  return {
    ...baseReset,
    ac: unarmoredAc,
    inventory: [],
    bagContents: {},
    equippedBackpack: undefined,
    equippedSatchel: undefined,
    paperDollSlots: {},
    townPaperDollSlots: {},
    pantry: {},
    preparedMeals: [],
    activeFoodBuffs: [],
    equippedWeapons: [],
    equippedArmor: [],
    storedAnimals: [],
    storedVehicles: [],
    activeRestBuff: null,
    wallet: {
      goldGears: 0,
      silverSerpents: 0,
      bronzeCogs: 0,
      hexCrystals: 0,
      noxianMarks: 0,
    },
    bankVault: undefined,
    ledger: [],
    levelResetEpoch: epoch,
    updatedAt: new Date().toISOString(),
  };
}

const LEGACY_DRAGORTHIA_LORE_REGEX =
  /\b(dragorthia|titania|hearthmire|harthmire|ironspire|ashkin|ashfall|silver\s*wing|sovereign\s*order|jonathan\s*vance|oakhaven|crimson\s*brood|malakor|bone\s*vaults?|badlands|dragon\s*house|wyrm[- ]?guard|elderwood|frostpeak|sunspire|highwatch|blacktide|mt\.?\s*skarr|dwarven|elven\s*conclave|cedi|orc\s*teeth|goblin\s*king)\b/i;

function isLegacyFaction(f: any): boolean {
  if (!f || typeof f !== 'object') return true;
  const blob = `${f.name || ''} ${f.leader || ''} ${f.headquarters || ''} ${f.description || ''} ${(f.perks || []).join(' ')}`;
  return LEGACY_DRAGORTHIA_LORE_REGEX.test(blob);
}

function isLegacyRumor(r: any): boolean {
  if (!r || typeof r !== 'object') return true;
  const blob = `${r.source || ''} ${r.text || ''}`;
  return LEGACY_DRAGORTHIA_LORE_REGEX.test(blob);
}

function migrateRuneterraFactions(rawFactions: any): { factions: CampaignState['factions']; migrated: boolean } {
  if (!Array.isArray(rawFactions) || rawFactions.length === 0) {
    return { factions: INITIAL_FACTIONS, migrated: true };
  }
  const hasLegacy = rawFactions.some(isLegacyFaction);
  if (!hasLegacy) {
    return { factions: rawFactions, migrated: false };
  }
  const preservedCustom = rawFactions.filter((f) => !isLegacyFaction(f));
  const merged = [...INITIAL_FACTIONS];
  for (const custom of preservedCustom) {
    if (!merged.some((m) => m.id === custom.id || m.name.toLowerCase() === String(custom.name || '').toLowerCase())) {
      merged.push(custom);
    }
  }
  return { factions: merged, migrated: true };
}

function migrateRuneterraRumors(rawRumors: any): { rumors: CampaignState['rumors']; migrated: boolean } {
  if (!Array.isArray(rawRumors) || rawRumors.length === 0) {
    return { rumors: INITIAL_RUMORS, migrated: true };
  }
  const hasLegacy = rawRumors.some(isLegacyRumor);
  if (!hasLegacy) {
    return { rumors: rawRumors, migrated: false };
  }
  const preservedCustom = rawRumors.filter((r) => !isLegacyRumor(r));
  const merged = [...preservedCustom, ...INITIAL_RUMORS];
  return { rumors: merged, migrated: true };
}

function normalizeCampaign(raw: any): CampaignState {
  const merged = { ...defaultCampaignState, ...(raw || {}) };
  const locId = merged.partyLocationId && VALID_LOCATION_IDS.has(merged.partyLocationId) ? merged.partyLocationId : 'piltover';
  const campLocId = merged.partyCamp?.locationId && VALID_LOCATION_IDS.has(merged.partyCamp.locationId) ? merged.partyCamp.locationId : locId;
  const { factions } = migrateRuneterraFactions(raw?.factions);
  const { rumors } = migrateRuneterraRumors(raw?.rumors);
  return {
    ...merged,
    factions,
    rumors,
    partyLocationId: locId,
    partyCamp: merged.partyCamp ? { ...merged.partyCamp, locationId: campLocId } : undefined,
    treasury: normalizeWallet(merged.treasury),
    mailLetters: Array.isArray(merged.mailLetters)
      ? merged.mailLetters.filter((l: any) => l && !l.id?.startsWith('mail-init-'))
      : [],
    villainImages: merged.villainImages && typeof merged.villainImages === 'object' ? merged.villainImages : {},
    villainThreatLevels:
      merged.villainThreatLevels && typeof merged.villainThreatLevels === 'object'
        ? merged.villainThreatLevels
        : {},
  };
}

const defaultCampaignState: CampaignState = {
  id: 'main-campaign',
  sessions: [],
  quests: [],
  npcs: [],
  factions: INITIAL_FACTIONS,
  rumors: INITIAL_RUMORS,
  partyLocationId: 'piltover',
  treasury: { goldGears: 150, silverSerpents: 85, bronzeCogs: 40, hexCrystals: 4, noxianMarks: 12 },
  treasuryLog: [
    {
      id: 'log-init-1',
      currency: 'goldGears',
      amount: 150,
      direction: 'earn',
      note: 'Initial Piltover Expedition Charter & Sun-Gate bounty payout',
      date: new Date().toISOString().slice(0, 10),
    },
  ],
  partyStash: [
    {
      id: 'stash-init-1',
      name: 'Refined Hextech Crystal Core',
      quantity: 2,
      category: 'Trade Good',
      weightLbs: 4,
      value: '100 Gold Gears',
      notes: 'Crystallized arcane energy stabilized in Piltover Academy vaults.',
      container: 'Bag of Holding',
      addedBy: 'Party Loot',
      dateAdded: new Date().toISOString().slice(0, 10),
    },
    {
      id: 'stash-init-2',
      name: 'Refillable Health Potion',
      quantity: 3,
      category: 'Consumable',
      weightLbs: 1.5,
      value: '50 Gold Gears',
      notes: 'Restores 4d4 + 4 HP when consumed; refills automatically at base camp.',
      container: 'Bag of Holding',
      addedBy: 'Party Loot',
      dateAdded: new Date().toISOString().slice(0, 10),
    },
    {
      id: 'stash-init-3',
      name: 'Serpent-Isles Kraken Fang',
      quantity: 1,
      category: 'Trophy & Part',
      weightLbs: 4,
      value: '75 Gold Gears',
      notes: 'Harvested off Bilgewater Slaughter Docks. Prized by master weaponsmiths.',
      container: 'Camp Vault',
      addedBy: 'Party Loot',
      dateAdded: new Date().toISOString().slice(0, 10),
    },
  ],
  worldClock: { day: 14, month: 4, year: 997, weather: 'Clear', timeOfDay: 'Morning' },
  notes: '',
  dmNotes: '',
  initiative: [],
  mailLetters: [],
  customVillains: [],
  villainImages: {},
  villainThreatLevels: {},
};

const CampaignContext = createContext<CampaignContextType | undefined>(undefined);

const filterOutLegacyBooks = (list: any[]) =>
  list.filter(
    (b: any) =>
      b &&
      !['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'b10'].includes(b.id) &&
      !/^b[0-9]+$/.test(b.id)
  );

const filterOutLegacyBookItems = (list: any[]) =>
  list.filter(
    (it: any) =>
      it &&
      !['item_b0', 'item_b1', 'item_b2', 'item_b3', 'item_b4', 'item_b5', 'item_b6', 'item_b7', 'item_b8', 'item_b9', 'item_b10'].includes(it.id) &&
      !(it.bookId && (/^b[0-9]+$/.test(it.bookId) || ['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'b10'].includes(it.bookId)))
  );

export const CampaignProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [characters, setCharacters] = useState<Character[]>(() => {
    try {
      const saved = localStorage.getItem('runeterra:characters');
      const parsed: Character[] = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(parsed)) return [];
      const normalized = parsed.map(normalizeCharacter);
      const resetIds = findIcebornMarksmanIds(normalized);
      const asherIds = findAsherCharacterIds(normalized);
      return normalized.map((c) => {
        if (asherIds.has(c.id) && c.levelResetEpoch !== ASHER_FULL_RESET_EPOCH) {
          return normalizeCharacter(buildFullWipeCharacterToLevel1(c, ASHER_FULL_RESET_EPOCH));
        }
        if (resetIds.has(c.id) && c.levelResetEpoch !== ICEBORN_MARKSMAN_LVL1_RESET_EPOCH) {
          return normalizeCharacter(buildResetCharacterToLevel1(c, ICEBORN_MARKSMAN_LVL1_RESET_EPOCH));
        }
        return c;
      });
    } catch {
      return [];
    }
  });

  const [races, setRaces] = useState<Race[]>(STARTER_PACK.races);
  const [classes, setClasses] = useState<ClassDefinition[]>(STARTER_PACK.classes);
  const [spells, setSpells] = useState<Spell[]>(STARTER_PACK.spells);
  const [schools, setSchools] = useState<School[]>(STARTER_PACK.schools);
  const [weapons, setWeapons] = useState<WeaponItem[]>(STARTER_PACK.weapons);
  const [potions, setPotions] = useState<PotionItem[]>(STARTER_PACK.potions);
  const [items, setItems] = useState<GearItem[]>(() => {
    try {
      const saved = localStorage.getItem('runeterra:items');
      const baseList = saved ? JSON.parse(saved) : STARTER_PACK.items;
      if (Array.isArray(baseList)) {
        return filterOutLegacyBookItems(baseList);
      }
    } catch {
      // ignore
    }
    return STARTER_PACK.items;
  });

  const [books, setBooks] = useState<WorldBook[]>(() => {
    try {
      const saved = localStorage.getItem('runeterra:books');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return filterOutLegacyBooks(parsed);
        }
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [jobs, setJobs] = useState<JobDefinition[]>(STARTER_PACK.jobs);
  const [monsters, setMonsters] = useState<Monster[]>(STARTER_PACK.monsters);
  const [lore, setLore] = useState<LoreEntry[]>(STARTER_PACK.lore);
  const [religions, setReligions] = useState<Religion[]>(STARTER_PACK.religions);

  const [campaign, setCampaign] = useState<CampaignState>(() => {
    try {
      const saved = localStorage.getItem('runeterra:campaign');
      if (saved) {
        const parsed = JSON.parse(saved);
        return normalizeCampaign(parsed);
      }
      return defaultCampaignState;
    } catch {
      return defaultCampaignState;
    }
  });

  const [battle, setBattleState] = useState<BattleState | null>(null);
  const [starterImported, setStarterImported] = useState<boolean>(true);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [particles, setParticles] = useState<Array<{ id: string; x: number; y: number; size: number; color: string; dx: number; dy: number }>>([]);
  const [itemImages, setItemImages] = useState<Record<string, string>>(() => {
    try {
      const cached = localStorage.getItem('runeterra:itemImages');
      const parsed = cached ? JSON.parse(cached) : null;
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  });
  const itemImagesRef = useRef<Record<string, string>>(itemImages);
  const itemImageInFlightRef = useRef<Map<string, string | null>>(new Map());
  const villainImagesMigrationRef = useRef<boolean>(false);
  useEffect(() => {
    itemImagesRef.current = itemImages;
  }, [itemImages]);
  const { user } = useAuth();
  const [gameMode, setGameModeState] = useState<GameMode>('menu');
  const gameModeRef = useRef<GameMode>('menu');
  const setGameMode = useCallback((mode: GameMode) => {
    gameModeRef.current = mode;
    setGameModeState(mode);
  }, []);

  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<HostedSessionDocument | null>(null);
  const activeSessionRef = useRef<HostedSessionDocument | null>(null);
  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

  const isSessionDm = Boolean(
    user && !user.isAnonymous && activeSession && activeSession.hostId === user.uid
  );

  const enterHostedSession = useCallback((session: HostedSessionDocument) => {
    setActiveSessionId(session.id);
    setActiveSession(session);
    activeSessionRef.current = session;
    gameModeRef.current = 'hosted';
    setGameModeState('hosted');
  }, []);

  const leaveHostedSession = useCallback(() => {
    setActiveSessionId(null);
    setActiveSession(null);
    activeSessionRef.current = null;
  }, []);

  const [battlePass, setBattlePass] = useState<BattlePassState>(() => {
    try {
      const cached = localStorage.getItem('runeterra:battlePass');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && Array.isArray(parsed.tiers)) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_BATTLE_PASS_STATE;
  });
  const pendingBattlePassRef = useRef<BattlePassState>(battlePass);
  useEffect(() => {
    pendingBattlePassRef.current = battlePass;
  }, [battlePass]);

  const [trailers, setTrailers] = useState<SeasonTrailer[]>(() => {
    try {
      const cached = localStorage.getItem('runeterra:trailers');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          return parsed.filter((t: any) => t && t.sourceType !== 'bundled' && !t.deleted);
        }
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [soloAssets, setSoloAssets] = useState<Record<string, SoloAssetRecord>>(() => {
    try {
      const cached = localStorage.getItem('runeterra:soloAssets');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore
    }
    return {};
  });
  const soloAssetsRef = useRef<Record<string, SoloAssetRecord>>(soloAssets);
  const [soloProgressMap, setSoloProgressMap] = useState<Record<string, SoloStoryProgress>>(() => {
    try {
      const cached = localStorage.getItem('runeterra:soloProgress');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === 'object') {
          const validOnly: Record<string, SoloStoryProgress> = {};
          let hadStale = false;
          Object.entries(parsed).forEach(([k, v]) => {
            const rec = v as SoloStoryProgress;
            if (rec && rec.storyResetEpoch === SOLO_STORY_RESET_EPOCH) {
              validOnly[k] = rec;
            } else {
              hadStale = true;
            }
          });
          if (hadStale) {
            localStorage.setItem('runeterra:soloProgress', JSON.stringify(validOnly));
          }
          return validOnly;
        }
      }
    } catch {
      // ignore
    }
    return {};
  });
  const soloProgressRef = useRef<Record<string, SoloStoryProgress>>(soloProgressMap);
  const wipedPreEpochSoloIdsRef = useRef<Set<string>>(new Set());
  const [soloCampaigns, setSoloCampaigns] = useState<Record<string, SoloCampaignDocument>>(() => {
    try {
      const saved = localStorage.getItem('runeterra:soloCampaigns');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore
    }
    return {};
  });
  const soloCampaignsRef = useRef<Record<string, SoloCampaignDocument>>(soloCampaigns);
  const [soloNpcs, setSoloNpcs] = useState<Record<string, SoloNpcDocument>>(() => {
    try {
      const saved = localStorage.getItem('runeterra:soloNpcs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore
    }
    return {};
  });
  const soloNpcsRef = useRef<Record<string, SoloNpcDocument>>(soloNpcs);
  const [uiFlash, setUiFlash] = useState<{ id: number; type: 'tab' | 'dice' | 'crit' | 'levelup' | 'ultimate'; label?: string } | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerUiFlash = useCallback(
    (type: 'tab' | 'dice' | 'crit' | 'levelup' | 'ultimate', label?: string) => {
      if (typeof document !== 'undefined') {
        const reduced = document.documentElement.getAttribute('data-reduced-motion') === 'true';
        if (reduced) return;
      }
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      const id = Date.now() + Math.random();
      setUiFlash({ id, type, label });
      const duration = type === 'tab' ? 380 : type === 'dice' ? 480 : 950;
      flashTimerRef.current = setTimeout(() => {
        setUiFlash((prev) => (prev && prev.id === id ? null : prev));
      }, duration);
    },
    []
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const defaultUiConfig: UiConfig = {
    themeColor: 'Gold',
    particleDensity: 'minimal',
    particleType: 'weather',
  };

  const [uiConfig, setUiConfig] = useState<UiConfig>(() => {
    try {
      const saved = localStorage.getItem('runeterra:uiConfig');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return { ...defaultUiConfig, ...parsed };
        }
      }
      return defaultUiConfig;
    } catch {
      return defaultUiConfig;
    }
  });

  const updateUiConfig = useCallback((newConfig: Partial<UiConfig>) => {
    setUiConfig((prev) => {
      const updated = { ...prev, ...newConfig };
      localStorage.setItem('runeterra:uiConfig', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const resetUiConfigToWeather = useCallback(() => {
    const resetConfig: UiConfig = {
      themeColor: 'Gold',
      particleDensity: 'minimal',
      particleType: 'weather',
    };
    setUiConfig(resetConfig);
    localStorage.setItem('runeterra:uiConfig', JSON.stringify(resetConfig));
    showToast('✨ UI theme & VFX particles reset to Runeterra Hextech defaults!');
  }, [showToast]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (uiConfig?.themeColor) {
        document.documentElement.setAttribute('data-accent-theme', `theme-${uiConfig.themeColor.toLowerCase()}`);
      } else {
        document.documentElement.setAttribute('data-accent-theme', 'theme-gold');
      }
    }
  }, [uiConfig?.themeColor]);

  const [activeSection, setActiveSectionRaw] = useState<string>('characters');
  const setActiveSection = useCallback(
    (sec: string) => {
      setActiveSectionRaw((prev) => {
        if (prev !== sec) {
          triggerUiFlash('tab');
        }
        return sec;
      });
    },
    [triggerUiFlash]
  );
  const [activeCampaignTab, setActiveCampaignTab] = useState<string>('sessions');
  const [activeDMTab, setActiveDMTab] = useState<string>('bestiary');
  const [activeEquipmentTab, setActiveEquipmentTab] = useState<string>('weapons');
  const [dmUnlocked, setDmUnlocked] = useState<boolean>(false);
  const [showDmModal, setShowDmModal] = useState<boolean>(false);

  const triggerBurst = useCallback(
    (x: number, y: number, opts?: { count?: number; spread?: number; colors?: string[] }) => {
      const count = opts?.count || 10;
      const spread = opts?.spread || 60;
      const colors = opts?.colors || ['#e0b578', '#b8905a', '#c96a4f', '#ece0c6'];

      const newParts = Array.from({ length: count }).map(() => {
        const angle = Math.random() * Math.PI * 2;
        const dist = spread * 0.5 + Math.random() * spread;
        return {
          id: Math.random().toString(36).substring(2, 9),
          x,
          y,
          size: 3 + Math.random() * 4,
          color: colors[Math.floor(Math.random() * colors.length)],
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - spread * 0.3,
        };
      });

      setParticles((prev) => [...prev, ...newParts]);
      setTimeout(() => {
        setParticles((prev) => prev.filter((p) => !newParts.includes(p)));
      }, 900);
    },
    []
  );

  // Sync Refs
  const initialInitAttemptedRef = useRef(false);
  const campaignWriteSeqRef = useRef(0);
  const campaignInFlightSeqRef = useRef<number | null>(null);
  const pendingCampaignRef = useRef<CampaignState>(campaign);
  const pendingCharactersRef = useRef<Character[]>(characters);

  // Per-character write tracking so updates on Character A never lock or overwrite Character B
  const charWriteSeqRef = useRef<Map<string, number>>(new Map());
  const charInFlightRef = useRef<Map<string, number>>(new Map());
  const charsCollectionDocsRef = useRef<Map<string, Character>>(new Map());
  const charsCollectionLoadedRef = useRef(false);
  const legacyMigrationTriggeredRef = useRef(false);
  const loreMigrationTriggeredRef = useRef(false);
  const deletedCharIdsRef = useRef<Set<string>>(new Set());
  const resetIcebornCharIdsRef = useRef<Set<string>>(new Set());
  const resetAsherCharIdsRef = useRef<Set<string>>(new Set());
  const resetAsherBattlePassIdsRef = useRef<Set<string>>(new Set());
  const resetAsherSoloIdsRef = useRef<Set<string>>(new Set());
  const firestoreWriteQuotaExceededRef = useRef(false);
  const quotaToastShownRef = useRef(false);

  useEffect(() => {
    pendingCampaignRef.current = campaign;
  }, [campaign]);

  useEffect(() => {
    pendingCharactersRef.current = characters;
  }, [characters]);

  const [charactersHydrated, setCharactersHydrated] = useState<boolean>(false);
  const [soloProgressHydrated, setSoloProgressHydrated] = useState<boolean>(false);

  // Verify live Firestore connectivity on boot & ensure hydration settles even if offline
  useEffect(() => {
    testFirestoreConnection();
    const fallbackTimer = setTimeout(() => {
      setCharactersHydrated(true);
      setSoloProgressHydrated(true);
    }, 2500);
    return () => clearTimeout(fallbackTimer);
  }, []);

  // Helper to apply merged characters to state & localStorage safely
  const applyCharactersSnapshot = useCallback((remoteCharsMap: Map<string, Character>) => {
    // Merge remote docs with any currently in-flight local character edits so UI doesn't flicker
    const mergedMap = new Map<string, Character>();
    remoteCharsMap.forEach((char, id) => {
      if (!deletedCharIdsRef.current.has(id)) {
        mergedMap.set(id, char);
      }
    });

    charInFlightRef.current.forEach((_seq, id) => {
      const localChar = pendingCharactersRef.current.find((c) => c.id === id);
      if (localChar && !deletedCharIdsRef.current.has(id)) {
        mergedMap.set(id, localChar);
      }
    });

    const nextList = Array.from(mergedMap.values()).sort((a, b) =>
      (a.name || '').localeCompare(b.name || '')
    );

    const incomingStr = JSON.stringify(nextList);
    const currentStr = JSON.stringify(pendingCharactersRef.current);
    if (incomingStr !== currentStr) {
      pendingCharactersRef.current = nextList;
      setCharacters(nextList);
      try {
        localStorage.setItem('runeterra:characters', incomingStr);
      } catch (err) {
        console.warn('localStorage characters cache warning:', err);
      }
    }
  }, []);

  // 1. Real-time Firestore sync for individual characters in `/characters/{characterId}`
  useEffect(() => {
    const charsColRef = collection(db, 'characters');

    const unsubscribe = onSnapshot(
      charsColRef,
      (snapshot) => {
        charsCollectionLoadedRef.current = true;
        const map = new Map<string, Character>();
        snapshot.docs.forEach((d) => {
          const charData = d.data() as Character;
          if (charData && (charData.id || d.id)) {
            map.set(charData.id || d.id, normalizeCharacter({ ...charData, id: charData.id || d.id }));
          }
        });

        // One-time idempotent reset of character "Iceborn Marksman" back to Level 1 in Firestore
        const targetResetIds = findIcebornMarksmanIds(map.values());
        targetResetIds.forEach((charId) => {
          const existing = map.get(charId);
          if (!existing || existing.levelResetEpoch === ICEBORN_MARKSMAN_LVL1_RESET_EPOCH) return;
          const resetChar = normalizeCharacter(
            buildResetCharacterToLevel1(existing, ICEBORN_MARKSMAN_LVL1_RESET_EPOCH)
          );
          map.set(charId, resetChar);
          if (!resetIcebornCharIdsRef.current.has(charId) && !firestoreWriteQuotaExceededRef.current) {
            resetIcebornCharIdsRef.current.add(charId);
            setDoc(doc(db, 'characters', charId), sanitizeForFirestore(resetChar)).catch((err: any) => {
              if (err?.code === 'resource-exhausted') {
                firestoreWriteQuotaExceededRef.current = true;
              }
              formatFirestoreError(err, OperationType.WRITE, `characters/${charId}`);
            });
          }
        });

        // One-time idempotent FULL wipe of character "Asher" -> Level 1, ALL items/equipment/currency lost
        const targetAsherIds = findAsherCharacterIds(map.values());
        targetAsherIds.forEach((charId) => {
          const existing = map.get(charId);
          if (!existing || existing.levelResetEpoch === ASHER_FULL_RESET_EPOCH) return;
          const wipedChar = normalizeCharacter(
            buildFullWipeCharacterToLevel1(existing, ASHER_FULL_RESET_EPOCH)
          );
          map.set(charId, wipedChar);
          if (!resetAsherCharIdsRef.current.has(charId) && !firestoreWriteQuotaExceededRef.current) {
            resetAsherCharIdsRef.current.add(charId);
            setDoc(doc(db, 'characters', charId), sanitizeForFirestore(wipedChar)).catch((err: any) => {
              if (err?.code === 'resource-exhausted') {
                firestoreWriteQuotaExceededRef.current = true;
              }
              formatFirestoreError(err, OperationType.WRITE, `characters/${charId}`);
            });
          }
        });

        charsCollectionDocsRef.current = map;

        // Only overwrite local list when there's data in collection OR legacy migration has completed
        if (map.size > 0 || legacyMigrationTriggeredRef.current) {
          applyCharactersSnapshot(map);
        }
        setCharactersHydrated(true);
      },
      (err) => {
        formatFirestoreError(err, OperationType.LIST, 'characters');
        setCharactersHydrated(true);
      }
    );

    return () => unsubscribe();
  }, [applyCharactersSnapshot]);

  // 2. Real-time Firestore sync for `/campaigns/main-campaign` + automatic one-time migration of legacy characters array
  useEffect(() => {
    const campaignDocRef = doc(db, 'campaigns', 'main-campaign');

    const unsubscribe = onSnapshot(
      campaignDocRef,
      async (snap) => {
        if (snap.exists()) {
          const data = snap.data();

          // Sync campaign object when not in the middle of a local campaign write
          if (data.campaign && campaignInFlightSeqRef.current === null) {
            try {
              const facCheck = migrateRuneterraFactions(data.campaign.factions);
              const rumCheck = migrateRuneterraRumors(data.campaign.rumors);
              const incomingCampaign = normalizeCampaign(data.campaign);
              const incomingStr = JSON.stringify(incomingCampaign);
              const currentStr = JSON.stringify(pendingCampaignRef.current);
              if (incomingStr !== currentStr) {
                pendingCampaignRef.current = incomingCampaign;
                setCampaign(incomingCampaign);
                try {
                  localStorage.setItem('runeterra:campaign', incomingStr);
                } catch {
                  // ignore storage errors
                }
              }
              // One-time cloud persistence if Firestore still held legacy Dragorthia factions or empty/legacy rumors
              if ((facCheck.migrated || rumCheck.migrated) && !loreMigrationTriggeredRef.current) {
                loreMigrationTriggeredRef.current = true;
                updateDoc(campaignDocRef, {
                  campaign: sanitizeForFirestore(incomingCampaign),
                  updatedAt: new Date().toISOString(),
                }).catch(() => {});
              }

              // One-time non-destructive migration: move any legacy inline base64 villain portraits
              // out of the single `campaigns/main-campaign` doc into individual `itemImages/villain:{id}` docs
              // so uploading many villain images can NEVER hit Firestore's 1 MB document limit.
              if (!villainImagesMigrationRef.current) {
                const legacyEntries: Array<{ key: string; name: string; dataUrl: string }> = [];
                if (incomingCampaign.villainImages && typeof incomingCampaign.villainImages === 'object') {
                  Object.entries(incomingCampaign.villainImages).forEach(([vid, url]) => {
                    if (typeof url === 'string' && url.startsWith('data:image/')) {
                      legacyEntries.push({ key: `villain:${vid}`, name: vid, dataUrl: url });
                    }
                  });
                }
                if (Array.isArray(incomingCampaign.customVillains)) {
                  incomingCampaign.customVillains.forEach((v) => {
                    if (v?.id && typeof v.portraitImage === 'string' && v.portraitImage.startsWith('data:image/')) {
                      legacyEntries.push({
                        key: `villain:${v.id}`,
                        name: v.name || v.id,
                        dataUrl: v.portraitImage,
                      });
                    }
                  });
                }

                if (legacyEntries.length > 0) {
                  villainImagesMigrationRef.current = true;
                  Promise.all(
                    legacyEntries.map((entry) =>
                      setDoc(
                        doc(db, 'campaigns', 'main-campaign', 'itemImages', entry.key),
                        sanitizeForFirestore({
                          itemKey: entry.key,
                          itemName: entry.name,
                          dataUrl: entry.dataUrl,
                          updatedAt: new Date().toISOString(),
                        })
                      )
                    )
                  )
                    .then(() => {
                      // Only strip heavy inline base64 blobs from `campaigns/main-campaign` AFTER all individual cloud docs succeed
                      const cleanedVillainImages: Record<string, string> = {};
                      Object.entries(incomingCampaign.villainImages || {}).forEach(([vid, url]) => {
                        if (typeof url === 'string' && !url.startsWith('data:image/')) {
                          cleanedVillainImages[vid] = url;
                        }
                      });
                      const cleanedCustomVillains = Array.isArray(incomingCampaign.customVillains)
                        ? incomingCampaign.customVillains.map((v) =>
                            v && typeof v.portraitImage === 'string' && v.portraitImage.startsWith('data:image/')
                              ? { ...v, portraitImage: undefined }
                              : v
                          )
                        : incomingCampaign.customVillains;

                      const leanCampaign = sanitizeForFirestore({
                        ...pendingCampaignRef.current,
                        villainImages: cleanedVillainImages,
                        customVillains: cleanedCustomVillains,
                      });
                      pendingCampaignRef.current = leanCampaign;
                      setCampaign(leanCampaign);
                      updateDoc(campaignDocRef, {
                        campaign: leanCampaign,
                        updatedAt: new Date().toISOString(),
                      }).catch(() => {});
                    })
                    .catch((err: any) => {
                      if (err?.code === 'resource-exhausted') {
                        firestoreWriteQuotaExceededRef.current = true;
                      }
                      formatFirestoreError(err, OperationType.WRITE, 'campaigns/main-campaign/itemImages');
                    });
                }
              }
            } catch {
              setCampaign((prev) => normalizeCampaign({ ...prev, ...data.campaign }));
            }
          }

          // Migrate legacy embedded `characters` array -> individual `characters/{id}` docs once safely
          if (Array.isArray(data.characters) && data.characters.length > 0 && !data.charactersMigrated) {
            if (!legacyMigrationTriggeredRef.current) {
              legacyMigrationTriggeredRef.current = true;
              const existingIds = new Set(charsCollectionDocsRef.current.keys());
              const mergedSeed = new Map<string, Character>(charsCollectionDocsRef.current);

              const migrationPromises: Promise<void>[] = [];
              for (const rawChar of data.characters as Character[]) {
                if (rawChar && rawChar.id && !existingIds.has(rawChar.id)) {
                  const cleanChar = sanitizeForFirestore(rawChar);
                  mergedSeed.set(cleanChar.id, cleanChar);
                  migrationPromises.push(
                    setDoc(doc(db, 'characters', cleanChar.id), cleanChar).catch((err) => {
                      formatFirestoreError(err, OperationType.WRITE, `characters/${cleanChar.id}`);
                    })
                  );
                }
              }

              if (mergedSeed.size > 0) {
                applyCharactersSnapshot(mergedSeed);
              }

              if (migrationPromises.length > 0) {
                await Promise.all(migrationPromises);
              }

              // Mark migrated so legacy array never clobbers individual docs again
              updateDoc(campaignDocRef, { charactersMigrated: true }).catch(() => {});
            }
          } else if (data.charactersMigrated) {
            legacyMigrationTriggeredRef.current = true;
          } else if ((!data.characters || data.characters.length === 0) && charsCollectionDocsRef.current.size === 0) {
            // Fresh campaign with zero characters
            legacyMigrationTriggeredRef.current = true;
          }
        } else {
          if (!initialInitAttemptedRef.current) {
            initialInitAttemptedRef.current = true;
            setDoc(campaignDocRef, sanitizeForFirestore({
              campaign: defaultCampaignState,
              charactersMigrated: true,
              updatedAt: new Date().toISOString(),
            })).catch((err) => {
              formatFirestoreError(err, OperationType.WRITE, 'campaigns/main-campaign');
            });
          }
        }
      },
      (err) => {
        formatFirestoreError(err, OperationType.GET, 'campaigns/main-campaign');
      }
    );

    return () => unsubscribe();
  }, [applyCharactersSnapshot]);

  // 3. Cache-first Firestore hydration for custom/homebrew compendium items (books, items, weapons)
  useEffect(() => {
    let cancelled = false;
    const compDocRef = doc(db, 'compendium', 'custom-data');
    getDocCacheFirst(compDocRef, 'compendium_custom', 15 * 60 * 1000)
      .then((snap) => {
        if (cancelled || !snap || !snap.exists()) return;
        const data = snap.data();
        if (Array.isArray(data.customBooks)) {
          setBooks((prev) => {
            const map = new Map<string, WorldBook>();
            filterOutLegacyBooks(prev).forEach((b) => map.set(b.id, b));
            filterOutLegacyBooks(data.customBooks).forEach((b) => map.set(b.id, b));
            const next = Array.from(map.values());
            try {
              localStorage.setItem('runeterra:books', JSON.stringify(next));
            } catch {
              // ignore
            }
            return next;
          });
        }
        if (Array.isArray(data.customItems)) {
          setItems((prev) => {
            const map = new Map<string, GearItem>();
            filterOutLegacyBookItems(prev).forEach((i) => map.set(i.id, i));
            filterOutLegacyBookItems(data.customItems).forEach((i) => map.set(i.id, i));
            const next = Array.from(map.values());
            try {
              localStorage.setItem('runeterra:items', JSON.stringify(next));
            } catch {
              // ignore
            }
            return next;
          });
        }
      })
      .catch(() => {
        // Non-blocking fallback to cached/starter data
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 4. Cache-first Firestore hydration for custom Admin Item Artwork in `campaigns/main-campaign/itemImages/{itemKey}`
  // Backed by IndexedDB persistentLocalCache so reloads do not re-read hundreds of image docs from Firestore.
  useEffect(() => {
    let cancelled = false;
    const itemImagesCol = collection(db, 'campaigns', 'main-campaign', 'itemImages');
    getDocsCacheFirst(itemImagesCol, 'itemImages', 15 * 60 * 1000)
      .then((snapshot) => {
        if (cancelled || !snapshot) return;
        const nextMap: Record<string, string> = {};
        snapshot.docs.forEach((d) => {
          const data = d.data();
          if (data && typeof data.dataUrl === 'string' && data.dataUrl.length > 0) {
            nextMap[d.id] = data.dataUrl;
          }
        });
        itemImageInFlightRef.current.forEach((val, key) => {
          if (val === null) {
            delete nextMap[key];
          } else {
            nextMap[key] = val;
          }
        });
        itemImagesRef.current = nextMap;
        setItemImages(nextMap);
        try {
          localStorage.setItem('runeterra:itemImages', JSON.stringify(nextMap));
        } catch {
          // localStorage quota exceeded is safe; IndexedDB/Firestore holds source of truth
        }
      })
      .catch((err) => {
        if (!isFirestoreQuotaError(err)) {
          const info = formatFirestoreError(err, OperationType.LIST, 'campaigns/main-campaign/itemImages');
          console.warn('Firestore Item Images warning:', JSON.stringify(info));
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const notifyWriteQuotaExceeded = useCallback(() => {
    firestoreWriteQuotaExceededRef.current = true;
    if (!quotaToastShownRef.current) {
      quotaToastShownRef.current = true;
      showToast(
        '⚠️ Firestore free daily write quota reached. Changes are saved locally for now until quota resets or is upgraded.'
      );
    }
  }, [showToast]);

  const runFirestoreWriteWithRetry = useCallback(
    async (writeFn: () => Promise<void>) => {
      if (firestoreWriteQuotaExceededRef.current) {
        return;
      }
      const retryableCodes = new Set([
        'unavailable',
        'deadline-exceeded',
        'aborted',
        'internal',
      ]);
      let lastError: unknown;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          await writeFn();
          return;
        } catch (err: any) {
          lastError = err;
          const code = typeof err?.code === 'string' ? err.code : '';
          if (code === 'resource-exhausted') {
            notifyWriteQuotaExceeded();
            throw err;
          }
          if (attempt < 3 && retryableCodes.has(code)) {
            await new Promise((resolve) => setTimeout(resolve, 350 * attempt));
            continue;
          }
          throw err;
        }
      }
      throw lastError;
    },
    [notifyWriteQuotaExceeded]
  );

  const saveItemImage = useCallback(
    async (itemKey: string, itemName: string, dataUrl: string) => {
      if (!itemKey || !dataUrl) return;
      if (dataUrl.length > 750_000) {
        throw new Error('Image is too large for cloud storage. Please use a smaller image.');
      }

      const previousValue = itemImagesRef.current[itemKey];
      itemImageInFlightRef.current.set(itemKey, dataUrl);
      const nextOptimistic = { ...itemImagesRef.current, [itemKey]: dataUrl };
      itemImagesRef.current = nextOptimistic;
      setItemImages(nextOptimistic);

      try {
        await runFirestoreWriteWithRetry(() =>
          setDoc(
            doc(db, 'campaigns', 'main-campaign', 'itemImages', itemKey),
            sanitizeForFirestore({
              itemKey,
              itemName,
              dataUrl,
              updatedAt: new Date().toISOString(),
            })
          )
        );
        if (itemImageInFlightRef.current.get(itemKey) === dataUrl) {
          itemImageInFlightRef.current.delete(itemKey);
        }
        try {
          localStorage.setItem('runeterra:itemImages', JSON.stringify(itemImagesRef.current));
        } catch {
          // ignore localStorage quota; Firestore is the source of truth
        }
      } catch (err: any) {
        if (itemImageInFlightRef.current.get(itemKey) === dataUrl) {
          itemImageInFlightRef.current.delete(itemKey);
        }
        const rolledBack = { ...itemImagesRef.current };
        if (previousValue !== undefined) {
          rolledBack[itemKey] = previousValue;
        } else {
          delete rolledBack[itemKey];
        }
        itemImagesRef.current = rolledBack;
        setItemImages(rolledBack);

        const info = formatFirestoreError(
          err,
          OperationType.WRITE,
          `campaigns/main-campaign/itemImages/${itemKey}`
        );
        console.error('Firestore Error:', JSON.stringify(info));
        const code = typeof err?.code === 'string' ? err.code : '';
        const reason =
          code === 'permission-denied'
            ? 'Cloud database permissions blocked saving artwork.'
            : code === 'invalid-argument'
              ? 'Image exceeds cloud document size limit. Try a smaller image.'
              : 'Cloud save failed for artwork. Check your connection and try again.';
        throw new Error(reason);
      }
    },
    [runFirestoreWriteWithRetry]
  );

  const deleteItemImage = useCallback(
    async (itemKey: string) => {
      if (!itemKey) return;
      const previousValue = itemImagesRef.current[itemKey];
      itemImageInFlightRef.current.set(itemKey, null);
      const nextOptimistic = { ...itemImagesRef.current };
      delete nextOptimistic[itemKey];
      itemImagesRef.current = nextOptimistic;
      setItemImages(nextOptimistic);

      try {
        await runFirestoreWriteWithRetry(() =>
          deleteDoc(doc(db, 'campaigns', 'main-campaign', 'itemImages', itemKey))
        );
        if (itemImageInFlightRef.current.get(itemKey) === null) {
          itemImageInFlightRef.current.delete(itemKey);
        }
        try {
          localStorage.setItem('runeterra:itemImages', JSON.stringify(itemImagesRef.current));
        } catch {
          // ignore
        }
      } catch (err) {
        if (itemImageInFlightRef.current.get(itemKey) === null) {
          itemImageInFlightRef.current.delete(itemKey);
        }
        if (previousValue !== undefined) {
          const rolledBack = { ...itemImagesRef.current, [itemKey]: previousValue };
          itemImagesRef.current = rolledBack;
          setItemImages(rolledBack);
        }
        const info = formatFirestoreError(
          err,
          OperationType.DELETE,
          `campaigns/main-campaign/itemImages/${itemKey}`
        );
        console.error('Firestore Error:', JSON.stringify(info));
        throw new Error('Could not remove artwork from cloud storage. Please try again.');
      }
    },
    [runFirestoreWriteWithRetry]
  );

  // 5. Real-time Firestore sync for Season 1 Battle Pass (`campaigns/main-campaign/battlePass/season-1`)
  useEffect(() => {
    const bpDocRef = doc(db, 'campaigns', 'main-campaign', 'battlePass', 'season-1');
    const unsubscribe = onSnapshot(
      bpDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as BattlePassState;
          if (data && Array.isArray(data.tiers)) {
            const normalized: BattlePassState = {
              ...DEFAULT_BATTLE_PASS_STATE,
              ...data,
              tiers: data.tiers
                .map((t, idx) => ({
                  ...t,
                  tierNumber: Number(t.tierNumber) || idx + 1,
                  xpRequired: Number(t.xpRequired) || (idx + 1) * 150,
                  claimedBy: t.claimedBy && typeof t.claimedBy === 'object' ? t.claimedBy : {},
                }))
                .sort((a, b) => a.xpRequired - b.xpRequired),
              xpLog: Array.isArray(data.xpLog) ? data.xpLog : [],
            };
            pendingBattlePassRef.current = normalized;
            setBattlePass(normalized);
            try {
              localStorage.setItem('runeterra:battlePass', JSON.stringify(normalized));
            } catch {
              // ignore quota
            }
          }
        }
      },
      (err) => {
        if (!isFirestoreQuotaError(err)) {
          const info = formatFirestoreError(err, OperationType.GET, 'campaigns/main-campaign/battlePass/season-1');
          console.warn('Firestore Battle Pass warning:', JSON.stringify(info));
        }
      }
    );
    return () => unsubscribe();
  }, []);

  // Real-time sync for the currently joined Hosted DM Session (only subscribed when inside a session)
  useEffect(() => {
    if (!activeSessionId) {
      setActiveSession(null);
      return;
    }
    const sessionRef = doc(db, 'hostedSessions', activeSessionId);
    const unsub = onSnapshot(
      sessionRef,
      (snap) => {
        if (!snap.exists()) {
          setActiveSessionId(null);
          setActiveSession(null);
          setGameMode('menu');
          showToast('This hosted session was closed by the Dungeon Master.');
          return;
        }
        const data = snap.data() as HostedSessionDocument;
        const currentUid = user?.uid;
        const isHost = Boolean(currentUid && data.hostId === currentUid);
        const isKicked = Boolean(currentUid && !isHost && Array.isArray(data.kickedUids) && data.kickedUids.includes(currentUid));
        const removedFromMembers = Boolean(
          currentUid && !isHost && Array.isArray(data.memberUids) && !data.memberUids.includes(currentUid)
        );
        if (isKicked || removedFromMembers) {
          setActiveSessionId(null);
          setActiveSession(null);
          setGameMode('menu');
          showToast('You were removed from the session by the Dungeon Master.');
          return;
        }
        setActiveSession(data);
      },
      (err) => {
        if (!isFirestoreQuotaError(err)) {
          console.warn('Hosted session sync warning:', err);
        }
      }
    );
    return () => unsub();
  }, [activeSessionId, user?.uid, setGameMode, showToast]);

  const updateActiveSession = useCallback(
    async (patch: Partial<HostedSessionDocument>) => {
      const current = activeSessionRef.current;
      if (!current || !user || user.isAnonymous || current.hostId !== user.uid) {
        throw new Error('Only the Dungeon Master of this session can edit session data.');
      }
      const now = Date.now();
      const safePatch = sanitizeForFirestore({
        ...patch,
        updatedAt: now,
      });
      // Strip immutable identity fields so hostId/id/createdAt cannot be mutated
      delete (safePatch as any).id;
      delete (safePatch as any).hostId;
      delete (safePatch as any).createdAt;

      const optimistic: HostedSessionDocument = {
        ...current,
        ...safePatch,
        updatedAt: now,
      };
      setActiveSession(optimistic);
      activeSessionRef.current = optimistic;

      await updateDoc(doc(db, 'hostedSessions', current.id), safePatch);
    },
    [user]
  );

  const saveBattlePass = useCallback(
    async (next: BattlePassState) => {
      // Strictly guard Season Pass mutations to Solo Play (or global Admin configuration)
      if (gameModeRef.current !== 'solo' && !dmUnlocked) {
        return;
      }
      const previous = pendingBattlePassRef.current;
      const sortedTiers = [...(next.tiers || [])]
        .sort((a, b) => a.xpRequired - b.xpRequired)
        .map((t, i) => ({ ...t, tierNumber: i + 1 }));
      const clean: BattlePassState = sanitizeForFirestore({
        ...next,
        tiers: sortedTiers,
        totalXp: Math.max(0, Number(next.totalXp) || 0),
        updatedAt: new Date().toISOString(),
      });
      pendingBattlePassRef.current = clean;
      setBattlePass(clean);
      try {
        await runFirestoreWriteWithRetry(() =>
          setDoc(doc(db, 'campaigns', 'main-campaign', 'battlePass', 'season-1'), clean)
        );
        try {
          localStorage.setItem('runeterra:battlePass', JSON.stringify(clean));
        } catch {
          // ignore
        }
      } catch (err: any) {
        pendingBattlePassRef.current = previous;
        setBattlePass(previous);
        try {
          localStorage.setItem('runeterra:battlePass', JSON.stringify(previous));
        } catch {
          // ignore
        }
        const info = formatFirestoreError(
          err,
          OperationType.WRITE,
          'campaigns/main-campaign/battlePass/season-1'
        );
        console.error('Firestore Error:', JSON.stringify(info));
        throw new Error('Could not save Battle Pass changes to cloud. Please try again.');
      }
    },
    [runFirestoreWriteWithRetry, dmUnlocked]
  );

  const awardBattlePassXp = useCallback(
    async (amount: number, source: string, characterId?: string) => {
      // HARD GUARD: Season Pass XP & tier unlocks are strictly exclusive to Solo Play mode.
      // Actions taken in hosted DM sessions, Main Menu, Session Hub, or Co-op never award Season Pass XP.
      if (gameModeRef.current !== 'solo') {
        return;
      }
      const delta = Math.round(Number(amount) || 0);
      if (delta === 0) return;
      const current = pendingBattlePassRef.current || DEFAULT_BATTLE_PASS_STATE;
      const nextXp = Math.max(0, (current.totalXp || 0) + delta);
      const nextCharacterXp = current.characterXp ? { ...current.characterXp } : undefined;
      if (characterId && nextCharacterXp && typeof nextCharacterXp[characterId] === 'number') {
        nextCharacterXp[characterId] = Math.max(0, nextCharacterXp[characterId] + delta);
      }
      const entry = {
        id: `xp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        amount: delta,
        source,
        timestamp: new Date().toISOString(),
      };
      const nextState: BattlePassState = {
        ...current,
        totalXp: nextXp,
        ...(nextCharacterXp ? { characterXp: nextCharacterXp } : {}),
        xpLog: [entry, ...(current.xpLog || [])].slice(0, 40),
      };
      try {
        await saveBattlePass(nextState);
      } catch (err: any) {
        if (err?.code !== 'resource-exhausted') {
          showToast(`⚠️ ${err?.message || 'Could not sync Battle Pass XP to cloud.'}`);
        }
      }
    },
    [saveBattlePass, showToast]
  );

  // One-time idempotent wipe of Asher's Season Pass progress (0 XP + all claimed tiers removed)
  // and Asher's pre-reset Solo Story progress, syncing to Firestore as soon as writes are available
  useEffect(() => {
    const asherIds = Array.from(findAsherCharacterIds(characters));
    if (asherIds.length === 0) return;

    const currentBp = pendingBattlePassRef.current || DEFAULT_BATTLE_PASS_STATE;
    const needsBpWipeIds = asherIds.filter(
      (id) =>
        currentBp.resetEpochs?.[id] !== ASHER_FULL_RESET_EPOCH &&
        !resetAsherBattlePassIdsRef.current.has(id)
    );
    if (needsBpWipeIds.length > 0) {
      needsBpWipeIds.forEach((id) => resetAsherBattlePassIdsRef.current.add(id));
      const nextCharacterXp: Record<string, number> = { ...(currentBp.characterXp || {}) };
      const nextResetEpochs: Record<string, string> = { ...(currentBp.resetEpochs || {}) };
      needsBpWipeIds.forEach((id) => {
        nextCharacterXp[id] = 0;
        nextResetEpochs[id] = ASHER_FULL_RESET_EPOCH;
      });
      const cleanedTiers = (currentBp.tiers || []).map((tier) => {
        const nextClaimed = { ...(tier.claimedBy || {}) };
        needsBpWipeIds.forEach((id) => {
          delete nextClaimed[id];
        });
        return { ...tier, claimedBy: nextClaimed };
      });
      const wipedBp: BattlePassState = sanitizeForFirestore({
        ...currentBp,
        characterXp: nextCharacterXp,
        resetEpochs: nextResetEpochs,
        tiers: cleanedTiers,
        updatedAt: new Date().toISOString(),
      });
      pendingBattlePassRef.current = wipedBp;
      setBattlePass(wipedBp);
      try {
        localStorage.setItem('runeterra:battlePass', JSON.stringify(wipedBp));
      } catch {
        // ignore
      }
      if (!firestoreWriteQuotaExceededRef.current) {
        setDoc(doc(db, 'campaigns', 'main-campaign', 'battlePass', 'season-1'), wipedBp).catch((err: any) => {
          if (err?.code === 'resource-exhausted') {
            firestoreWriteQuotaExceededRef.current = true;
          }
          formatFirestoreError(err, OperationType.WRITE, 'campaigns/main-campaign/battlePass/season-1');
        });
      }
    }

    // Also clear any pre-reset Solo Story progress for Asher
    const staleSoloIds = asherIds.filter((id) => {
      const sp = soloProgressRef.current[id];
      return sp && sp.characterResetEpoch !== ASHER_FULL_RESET_EPOCH && !resetAsherSoloIdsRef.current.has(id);
    });
    if (staleSoloIds.length > 0) {
      const nextMap = { ...soloProgressRef.current };
      staleSoloIds.forEach((id) => {
        resetAsherSoloIdsRef.current.add(id);
        delete nextMap[id];
        if (!firestoreWriteQuotaExceededRef.current) {
          deleteDoc(doc(db, 'campaigns', 'main-campaign', 'soloProgress', id)).catch((err: any) => {
            if (err?.code === 'resource-exhausted') {
              firestoreWriteQuotaExceededRef.current = true;
            }
            formatFirestoreError(err, OperationType.DELETE, `campaigns/main-campaign/soloProgress/${id}`);
          });
        }
      });
      soloProgressRef.current = nextMap;
      setSoloProgressMap(nextMap);
      try {
        localStorage.setItem('runeterra:soloProgress', JSON.stringify(nextMap));
      } catch {
        // ignore
      }
    }
  }, [characters, battlePass, soloProgressMap]);

  // 6. Cache-first Firestore hydration for Admin-uploaded Season Trailers (`campaigns/main-campaign/trailers`)
  useEffect(() => {
    let cancelled = false;
    const trailersCol = collection(db, 'campaigns', 'main-campaign', 'trailers');
    getDocsCacheFirst(trailersCol, 'trailers', 15 * 60 * 1000)
      .then((snapshot) => {
        if (cancelled || !snapshot) return;
        const list: SeasonTrailer[] = [];
        snapshot.docs.forEach((d) => {
          const docData = d.data() as any;
          if (
            docData &&
            !docData.deleted &&
            docData.title &&
            docData.sourceType !== 'bundled'
          ) {
            list.push({ ...docData, id: d.id } as SeasonTrailer);
          }
        });

        list.sort((a, b) => {
          if (Boolean(b.isFeatured) !== Boolean(a.isFeatured)) {
            return b.isFeatured ? 1 : -1;
          }
          return String(b.uploadedAt || '').localeCompare(String(a.uploadedAt || ''));
        });

        setTrailers(list);
        try {
          localStorage.setItem('runeterra:trailers', JSON.stringify(list));
        } catch {
          // ignore
        }
      })
      .catch((err) => {
        if (!isFirestoreQuotaError(err)) {
          formatFirestoreError(err, OperationType.LIST, 'campaigns/main-campaign/trailers');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const saveTrailer = useCallback(
    async (trailer: SeasonTrailer) => {
      if (!trailer || !trailer.id) return;
      const clean = sanitizeForFirestore({
        ...trailer,
        uploadedAt: trailer.uploadedAt || new Date().toISOString(),
      });
      setTrailers((prev) => {
        const idx = prev.findIndex((t) => t.id === clean.id);
        const next = idx >= 0 ? prev.map((t) => (t.id === clean.id ? clean : t)) : [clean, ...prev];
        return next;
      });
      try {
        await setDoc(doc(db, 'campaigns', 'main-campaign', 'trailers', clean.id), clean);
      } catch (err) {
        formatFirestoreError(err, OperationType.WRITE, `campaigns/main-campaign/trailers/${clean.id}`);
        showToast('⚠️ Cloud save failed for trailer metadata.');
      }
    },
    [showToast]
  );

  const deleteTrailer = useCallback(
    async (trailer: SeasonTrailer) => {
      if (!trailer || !trailer.id) return;
      setTrailers((prev) => prev.filter((t) => t.id !== trailer.id));
      try {
        if (trailer.sourceType === 'chunks') {
          await deleteVideoChunksFromFirestore(trailer.id);
        }
        if (trailer.audioSourceType === 'chunks') {
          await deleteAudioChunksFromFirestore(trailer.id);
        }
        await deleteDoc(doc(db, 'campaigns', 'main-campaign', 'trailers', trailer.id));
      } catch (err) {
        formatFirestoreError(err, OperationType.DELETE, `campaigns/main-campaign/trailers/${trailer.id}`);
      }
    },
    []
  );

  // 7. Cache-first Firestore hydration for Solo Play custom backgrounds & NPC portraits (`campaigns/main-campaign/soloAssets`)
  useEffect(() => {
    let cancelled = false;
    const soloAssetsCol = collection(db, 'campaigns', 'main-campaign', 'soloAssets');
    getDocsCacheFirst(soloAssetsCol, 'soloAssets', 15 * 60 * 1000)
      .then((snapshot) => {
        if (cancelled || !snapshot) return;
        const nextMap: Record<string, SoloAssetRecord> = {};
        snapshot.docs.forEach((d) => {
          const data = d.data() as SoloAssetRecord;
          if (data && typeof data === 'object') {
            nextMap[d.id] = { ...data, key: d.id };
          }
        });
        soloAssetsRef.current = nextMap;
        setSoloAssets(nextMap);
        try {
          localStorage.setItem('runeterra:soloAssets', JSON.stringify(nextMap));
        } catch {
          // ignore localStorage quota; IndexedDB/Firestore is source of truth
        }
      })
      .catch((err) => {
        if (!isFirestoreQuotaError(err)) {
          formatFirestoreError(err, OperationType.LIST, 'campaigns/main-campaign/soloAssets');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const saveSoloAsset = useCallback(
    async (key: string, record: Omit<SoloAssetRecord, 'key' | 'updatedAt'>) => {
      if (!key) return;
      if (record.dataUrl && record.dataUrl.length > 750_000) {
        throw new Error('Image is too large for cloud storage. Please use a smaller image.');
      }
      const prev = soloAssetsRef.current[key];
      const nextDoc: SoloAssetRecord = sanitizeForFirestore({
        ...prev,
        ...record,
        key,
        updatedAt: new Date().toISOString(),
      });
      const nextMap = { ...soloAssetsRef.current, [key]: nextDoc };
      soloAssetsRef.current = nextMap;
      setSoloAssets(nextMap);
      try {
        await runFirestoreWriteWithRetry(() =>
          setDoc(doc(db, 'campaigns', 'main-campaign', 'soloAssets', key), nextDoc)
        );
        try {
          localStorage.setItem('runeterra:soloAssets', JSON.stringify(soloAssetsRef.current));
        } catch {
          // ignore quota
        }
      } catch (err) {
        const rolledBack = { ...soloAssetsRef.current };
        if (prev) rolledBack[key] = prev;
        else delete rolledBack[key];
        soloAssetsRef.current = rolledBack;
        setSoloAssets(rolledBack);
        formatFirestoreError(err, OperationType.WRITE, `campaigns/main-campaign/soloAssets/${key}`);
        throw new Error('Cloud save failed for Solo Play asset. Check your connection and try again.');
      }
    },
    [runFirestoreWriteWithRetry]
  );

  const deleteSoloAsset = useCallback(
    async (key: string) => {
      if (!key) return;
      const prev = soloAssetsRef.current[key];
      const nextMap = { ...soloAssetsRef.current };
      delete nextMap[key];
      soloAssetsRef.current = nextMap;
      setSoloAssets(nextMap);
      try {
        await runFirestoreWriteWithRetry(() =>
          deleteDoc(doc(db, 'campaigns', 'main-campaign', 'soloAssets', key))
        );
        try {
          localStorage.setItem('runeterra:soloAssets', JSON.stringify(soloAssetsRef.current));
        } catch {
          // ignore quota
        }
      } catch (err) {
        if (prev) {
          const rolledBack = { ...soloAssetsRef.current, [key]: prev };
          soloAssetsRef.current = rolledBack;
          setSoloAssets(rolledBack);
        }
        formatFirestoreError(err, OperationType.DELETE, `campaigns/main-campaign/soloAssets/${key}`);
        throw new Error('Failed to remove Solo Play asset.');
      }
    },
    [runFirestoreWriteWithRetry]
  );

  // 8. Real-time Firestore sync for ALL players' Solo Story progress (`campaigns/main-campaign/soloProgress/{charId}`)
  // Automatically wipes any pre-patch story saves whose storyResetEpoch !== SOLO_STORY_RESET_EPOCH so everyone starts fresh!
  useEffect(() => {
    const soloProgCol = collection(db, 'campaigns', 'main-campaign', 'soloProgress');
    const unsubscribe = onSnapshot(
      soloProgCol,
      (snapshot) => {
        const nextMap: Record<string, SoloStoryProgress> = {};
        const staleDocIds: string[] = [];

        snapshot.docs.forEach((d) => {
          const data = d.data() as SoloStoryProgress;
          if (data && typeof data === 'object') {
            if (data.storyResetEpoch === SOLO_STORY_RESET_EPOCH) {
              nextMap[d.id] = { ...data, characterId: d.id };
            } else if (!wipedPreEpochSoloIdsRef.current.has(d.id)) {
              wipedPreEpochSoloIdsRef.current.add(d.id);
              staleDocIds.push(d.id);
            }
          }
        });

        // Permanently delete all pre-patch story saves from Firestore so every user restarts cleanly under the new balance patch
        if (staleDocIds.length > 0 && !firestoreWriteQuotaExceededRef.current) {
          Promise.all(
            staleDocIds.map((docId) =>
              deleteDoc(doc(db, 'campaigns', 'main-campaign', 'soloProgress', docId)).catch((err: any) => {
                if (err?.code === 'resource-exhausted') {
                  firestoreWriteQuotaExceededRef.current = true;
                }
                formatFirestoreError(err, OperationType.DELETE, `campaigns/main-campaign/soloProgress/${docId}`);
              })
            )
          ).catch(() => {});
        }

        soloProgressRef.current = nextMap;
        setSoloProgressMap(nextMap);
        setSoloProgressHydrated(true);
        try {
          localStorage.setItem('runeterra:soloProgress', JSON.stringify(nextMap));
        } catch {
          // ignore quota
        }
      },
      (err) => {
        formatFirestoreError(err, OperationType.LIST, 'campaigns/main-campaign/soloProgress');
        setSoloProgressHydrated(true);
      }
    );
    return () => unsubscribe();
  }, []);

  // 9. Cache-first Firestore hydration for Admin-Authored Solo Campaigns (`campaigns/main-campaign/soloCampaigns/{campaignId}`)
  useEffect(() => {
    let cancelled = false;
    const colRef = collection(db, 'campaigns', 'main-campaign', 'soloCampaigns');
    getDocsCacheFirst(colRef, 'soloCampaigns', 15 * 60 * 1000)
      .then((snapshot) => {
        if (cancelled || !snapshot) return;
        const nextMap: Record<string, SoloCampaignDocument> = {};
        snapshot.docs.forEach((d) => {
          const data = d.data() as SoloCampaignDocument;
          if (data && typeof data === 'object' && data.title) {
            nextMap[d.id] = { ...data, id: d.id };
          }
        });
        soloCampaignsRef.current = nextMap;
        setSoloCampaigns(nextMap);
        try {
          localStorage.setItem('runeterra:soloCampaigns', JSON.stringify(nextMap));
        } catch {
          // ignore quota
        }
      })
      .catch((err) => {
        if (!isFirestoreQuotaError(err)) {
          formatFirestoreError(err, OperationType.LIST, 'campaigns/main-campaign/soloCampaigns');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const saveSoloCampaign = useCallback(
    async (campDoc: SoloCampaignDocument) => {
      if (!campDoc?.id) return;
      const prev = soloCampaignsRef.current[campDoc.id];
      const clean = sanitizeForFirestore({
        ...campDoc,
        updatedAt: new Date().toISOString(),
      }) as SoloCampaignDocument;
      const nextMap = { ...soloCampaignsRef.current, [clean.id]: clean };
      soloCampaignsRef.current = nextMap;
      setSoloCampaigns(nextMap);
      try {
        await runFirestoreWriteWithRetry(() =>
          setDoc(doc(db, 'campaigns', 'main-campaign', 'soloCampaigns', clean.id), clean)
        );
        try {
          localStorage.setItem('runeterra:soloCampaigns', JSON.stringify(soloCampaignsRef.current));
        } catch {
          // ignore quota
        }
      } catch (err) {
        const rolledBack = { ...soloCampaignsRef.current };
        if (prev) rolledBack[campDoc.id] = prev;
        else delete rolledBack[campDoc.id];
        soloCampaignsRef.current = rolledBack;
        setSoloCampaigns(rolledBack);
        formatFirestoreError(err, OperationType.WRITE, `campaigns/main-campaign/soloCampaigns/${campDoc.id}`);
        throw new Error('Could not save campaign to cloud storage. Check your connection and try again.');
      }
    },
    [runFirestoreWriteWithRetry]
  );

  const deleteSoloCampaign = useCallback(
    async (campaignId: string) => {
      if (!campaignId) return;
      const prev = soloCampaignsRef.current[campaignId];
      const nextMap = { ...soloCampaignsRef.current };
      delete nextMap[campaignId];
      soloCampaignsRef.current = nextMap;
      setSoloCampaigns(nextMap);
      try {
        await runFirestoreWriteWithRetry(() =>
          deleteDoc(doc(db, 'campaigns', 'main-campaign', 'soloCampaigns', campaignId))
        );
        try {
          localStorage.setItem('runeterra:soloCampaigns', JSON.stringify(soloCampaignsRef.current));
        } catch {
          // ignore quota
        }
      } catch (err) {
        if (prev) {
          const rolledBack = { ...soloCampaignsRef.current, [campaignId]: prev };
          soloCampaignsRef.current = rolledBack;
          setSoloCampaigns(rolledBack);
        }
        formatFirestoreError(err, OperationType.DELETE, `campaigns/main-campaign/soloCampaigns/${campaignId}`);
        throw new Error('Could not delete campaign from cloud storage.');
      }
    },
    [runFirestoreWriteWithRetry]
  );

  // 10. Cache-first Firestore hydration for Admin-Authored Solo NPCs (`campaigns/main-campaign/soloNpcs/{npcId}`)
  useEffect(() => {
    let cancelled = false;
    const colRef = collection(db, 'campaigns', 'main-campaign', 'soloNpcs');
    getDocsCacheFirst(colRef, 'soloNpcs', 15 * 60 * 1000)
      .then((snapshot) => {
        if (cancelled || !snapshot) return;
        const nextMap: Record<string, SoloNpcDocument> = {};
        snapshot.docs.forEach((d) => {
          const data = d.data() as SoloNpcDocument;
          if (data && typeof data === 'object' && data.name) {
            nextMap[d.id] = { ...data, id: d.id };
          }
        });
        soloNpcsRef.current = nextMap;
        setSoloNpcs(nextMap);
        try {
          localStorage.setItem('runeterra:soloNpcs', JSON.stringify(nextMap));
        } catch {
          // ignore quota
        }
      })
      .catch((err) => {
        if (!isFirestoreQuotaError(err)) {
          formatFirestoreError(err, OperationType.LIST, 'campaigns/main-campaign/soloNpcs');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const saveSoloNpc = useCallback(
    async (npcDoc: SoloNpcDocument) => {
      if (!npcDoc?.id) return;
      if (npcDoc.portraitUrl && npcDoc.portraitUrl.length > 750_000) {
        throw new Error('NPC portrait is too large for cloud storage. Please choose a smaller image.');
      }
      const prev = soloNpcsRef.current[npcDoc.id];
      const clean = sanitizeForFirestore({
        ...npcDoc,
        updatedAt: new Date().toISOString(),
      }) as SoloNpcDocument;
      const nextMap = { ...soloNpcsRef.current, [clean.id]: clean };
      soloNpcsRef.current = nextMap;
      setSoloNpcs(nextMap);
      try {
        await runFirestoreWriteWithRetry(() =>
          setDoc(doc(db, 'campaigns', 'main-campaign', 'soloNpcs', clean.id), clean)
        );
        try {
          localStorage.setItem('runeterra:soloNpcs', JSON.stringify(soloNpcsRef.current));
        } catch {
          // ignore quota
        }
      } catch (err) {
        const rolledBack = { ...soloNpcsRef.current };
        if (prev) rolledBack[npcDoc.id] = prev;
        else delete rolledBack[npcDoc.id];
        soloNpcsRef.current = rolledBack;
        setSoloNpcs(rolledBack);
        formatFirestoreError(err, OperationType.WRITE, `campaigns/main-campaign/soloNpcs/${npcDoc.id}`);
        throw new Error('Could not save NPC to cloud storage. Check your connection and try again.');
      }
    },
    [runFirestoreWriteWithRetry]
  );

  const deleteSoloNpc = useCallback(
    async (npcId: string) => {
      if (!npcId) return;
      const prev = soloNpcsRef.current[npcId];
      const nextMap = { ...soloNpcsRef.current };
      delete nextMap[npcId];
      soloNpcsRef.current = nextMap;
      setSoloNpcs(nextMap);
      try {
        await runFirestoreWriteWithRetry(() =>
          deleteDoc(doc(db, 'campaigns', 'main-campaign', 'soloNpcs', npcId))
        );
        try {
          localStorage.setItem('runeterra:soloNpcs', JSON.stringify(soloNpcsRef.current));
        } catch {
          // ignore quota
        }
      } catch (err) {
        if (prev) {
          const rolledBack = { ...soloNpcsRef.current, [npcId]: prev };
          soloNpcsRef.current = rolledBack;
          setSoloNpcs(rolledBack);
        }
        formatFirestoreError(err, OperationType.DELETE, `campaigns/main-campaign/soloNpcs/${npcId}`);
        throw new Error('Could not delete NPC from cloud storage.');
      }
    },
    [runFirestoreWriteWithRetry]
  );

  const saveSoloProgress = useCallback(
    async (charId: string, progress: SoloStoryProgress) => {
      if (!charId || !progress) return;
      const clean: SoloStoryProgress = sanitizeForFirestore({
        ...progress,
        characterId: charId,
        storyResetEpoch: SOLO_STORY_RESET_EPOCH,
        ...(isAsherCharacter({ id: charId, name: progress.characterName || '' } as Character)
          ? { characterResetEpoch: ASHER_FULL_RESET_EPOCH }
          : {}),
        choicesMade: (progress.choicesMade || []).slice(0, 60),
        storyLog: (progress.storyLog || []).slice(0, 80),
        updatedAt: new Date().toISOString(),
      });
      const nextMap = { ...soloProgressRef.current, [charId]: clean };
      soloProgressRef.current = nextMap;
      setSoloProgressMap(nextMap);
      try {
        localStorage.setItem('runeterra:soloProgress', JSON.stringify(nextMap));
      } catch {
        // ignore quota
      }
      try {
        await runFirestoreWriteWithRetry(() =>
          setDoc(doc(db, 'campaigns', 'main-campaign', 'soloProgress', charId), clean)
        );
      } catch (err) {
        formatFirestoreError(err, OperationType.WRITE, `campaigns/main-campaign/soloProgress/${charId}`);
      }
    },
    [runFirestoreWriteWithRetry]
  );

  /**
   * Globally wipes ALL player/user Solo Play story saves in Firestore & localStorage
   * (without touching character sheets, Villain Codex, Battle Pass, or uploaded artwork).
   */
  const wipeAllSoloProgress = useCallback(async (): Promise<number> => {
    const colRef = collection(db, 'campaigns', 'main-campaign', 'soloProgress');
    let deletedCount = 0;
    try {
      const snap = await getDocs(colRef);
      deletedCount = snap.docs.length;
      await Promise.all(
        snap.docs.map((d) =>
          runFirestoreWriteWithRetry(() =>
            deleteDoc(doc(db, 'campaigns', 'main-campaign', 'soloProgress', d.id))
          )
        )
      );
    } catch (err) {
      formatFirestoreError(err, OperationType.DELETE, 'campaigns/main-campaign/soloProgress/*');
      throw new Error('Failed to wipe all Solo Story saves from cloud storage.');
    }
    soloProgressRef.current = {};
    setSoloProgressMap({});
    try {
      localStorage.removeItem('runeterra:soloProgress');
    } catch {
      // ignore
    }
    return deletedCount;
  }, [runFirestoreWriteWithRetry]);

  /**
   * Saves ONE character atomically to `characters/{char.id}` immediately.
   * Never overwrites other players' characters!
   */
  const saveCharacter = useCallback(
    async (char: Character) => {
      if (!char || !char.id) return;
      const cleanChar = sanitizeForFirestore(char);
      deletedCharIdsRef.current.delete(cleanChar.id);

      // Update React state & localStorage immediately
      const nextList = (() => {
        const idx = pendingCharactersRef.current.findIndex((c) => c.id === cleanChar.id);
        if (idx >= 0) {
          const copy = [...pendingCharactersRef.current];
          copy[idx] = cleanChar;
          return copy;
        }
        return [...pendingCharactersRef.current, cleanChar];
      })();

      pendingCharactersRef.current = nextList;
      setCharacters(nextList);
      try {
        localStorage.setItem('runeterra:characters', JSON.stringify(nextList));
      } catch (err) {
        console.warn('localStorage save character error:', err);
      }

      if (firestoreWriteQuotaExceededRef.current) {
        return;
      }

      // Per-character sequence tracking + immediate Firestore write
      const seq = (charWriteSeqRef.current.get(cleanChar.id) || 0) + 1;
      charWriteSeqRef.current.set(cleanChar.id, seq);
      charInFlightRef.current.set(cleanChar.id, seq);

      try {
        await setDoc(doc(db, 'characters', cleanChar.id), cleanChar);
      } catch (err: any) {
        formatFirestoreError(err, OperationType.WRITE, `characters/${cleanChar.id}`);
        if (err?.code === 'resource-exhausted') {
          notifyWriteQuotaExceeded();
        } else {
          showToast('⚠️ Cloud sync issue while saving character. Please check your connection.');
        }
      } finally {
        if (charInFlightRef.current.get(cleanChar.id) === seq) {
          charInFlightRef.current.delete(cleanChar.id);
        }
      }
    },
    [showToast, notifyWriteQuotaExceeded]
  );

  /**
   * Diffs `newChars` against current characters and writes ONLY changed/added/deleted
   * characters directly to their own Firestore documents (`characters/{id}`).
   */
  const saveCharacters = useCallback(
    async (newChars: Character[]) => {
      const sanitizedList = newChars.map((c) => sanitizeForFirestore(c));
      const previousList = pendingCharactersRef.current;
      const prevById = new Map<string, Character>();
      previousList.forEach((c) => prevById.set(c.id, c));

      const nextById = new Map<string, Character>();
      sanitizedList.forEach((c) => {
        deletedCharIdsRef.current.delete(c.id);
        nextById.set(c.id, c);
      });

      // Optimistic local state & localStorage update
      pendingCharactersRef.current = sanitizedList;
      setCharacters(sanitizedList);
      try {
        localStorage.setItem('runeterra:characters', JSON.stringify(sanitizedList));
      } catch (err) {
        console.warn('localStorage save characters error:', err);
      }

      if (firestoreWriteQuotaExceededRef.current) {
        return;
      }

      const writePromises: Promise<void>[] = [];

      // 1. Write only characters that were created or modified
      for (const char of sanitizedList) {
        const prevChar = prevById.get(char.id);
        const changed = !prevChar || JSON.stringify(prevChar) !== JSON.stringify(char);
        if (changed) {
          const seq = (charWriteSeqRef.current.get(char.id) || 0) + 1;
          charWriteSeqRef.current.set(char.id, seq);
          charInFlightRef.current.set(char.id, seq);

          writePromises.push(
            setDoc(doc(db, 'characters', char.id), char)
              .catch((err: any) => {
                formatFirestoreError(err, OperationType.WRITE, `characters/${char.id}`);
                if (err?.code === 'resource-exhausted') {
                  notifyWriteQuotaExceeded();
                } else {
                  showToast(`⚠️ Sync error saving ${char.name}.`);
                }
              })
              .finally(() => {
                if (charInFlightRef.current.get(char.id) === seq) {
                  charInFlightRef.current.delete(char.id);
                }
              })
          );
        }
      }

      // 2. Delete only characters explicitly removed from the array
      for (const prevChar of previousList) {
        if (!nextById.has(prevChar.id)) {
          deletedCharIdsRef.current.add(prevChar.id);
          writePromises.push(
            deleteDoc(doc(db, 'characters', prevChar.id)).catch((err: any) => {
              formatFirestoreError(err, OperationType.DELETE, `characters/${prevChar.id}`);
              if (err?.code === 'resource-exhausted') {
                notifyWriteQuotaExceeded();
              }
            })
          );
        }
      }

      if (writePromises.length > 0) {
        await Promise.all(writePromises);
      }
    },
    [showToast, notifyWriteQuotaExceeded]
  );

  const saveCampaign = useCallback(
    async (updatedFields: Partial<CampaignState>) => {
      const mergedCampaign: CampaignState = sanitizeForFirestore({
        ...pendingCampaignRef.current,
        ...updatedFields,
      });

      // Automatically offload any inline base64 villain portraits into individual
      // `campaigns/main-campaign/itemImages/villain:{id}` cloud docs so `campaigns/main-campaign`
      // never hits Firestore's 1 MB document limit (even on backup restores or legacy saves).
      const offloadTasks: Promise<void>[] = [];
      const leanVillainImages: Record<string, string> = {};
      if (mergedCampaign.villainImages && typeof mergedCampaign.villainImages === 'object') {
        Object.entries(mergedCampaign.villainImages).forEach(([vid, url]) => {
          if (typeof url === 'string' && url.startsWith('data:image/')) {
            const key = `villain:${vid}`;
            if (itemImagesRef.current[key] !== url) {
              offloadTasks.push(saveItemImage(key, vid, url));
            }
          } else if (typeof url === 'string' && url.length > 0) {
            leanVillainImages[vid] = url;
          }
        });
      }

      const leanCustomVillains = Array.isArray(mergedCampaign.customVillains)
        ? mergedCampaign.customVillains.map((v) => {
            if (v?.id && typeof v.portraitImage === 'string' && v.portraitImage.startsWith('data:image/')) {
              const key = `villain:${v.id}`;
              if (itemImagesRef.current[key] !== v.portraitImage) {
                offloadTasks.push(saveItemImage(key, v.name || v.id, v.portraitImage));
              }
              return { ...v, portraitImage: undefined };
            }
            return v;
          })
        : mergedCampaign.customVillains;

      if (offloadTasks.length > 0) {
        await Promise.all(offloadTasks);
      }

      const nextCampaign = sanitizeForFirestore({
        ...mergedCampaign,
        villainImages: leanVillainImages,
        customVillains: leanCustomVillains,
      });

      pendingCampaignRef.current = nextCampaign;
      setCampaign(nextCampaign);
      try {
        localStorage.setItem('runeterra:campaign', JSON.stringify(nextCampaign));
      } catch (err) {
        console.warn('localStorage save campaign error:', err);
      }

      const seq = campaignWriteSeqRef.current + 1;
      campaignWriteSeqRef.current = seq;
      campaignInFlightSeqRef.current = seq;

      const campaignDocRef = doc(db, 'campaigns', 'main-campaign');
      const updatedAt = new Date().toISOString();

      try {
        // updateDoc replaces `campaign` map cleanly so cleared optional keys (like weatherOverride) are actually removed
        await runFirestoreWriteWithRetry(() =>
          updateDoc(campaignDocRef, {
            campaign: nextCampaign,
            charactersMigrated: true,
            updatedAt,
          })
        );
      } catch (err: any) {
        if (err?.code === 'not-found') {
          try {
            await runFirestoreWriteWithRetry(() =>
              setDoc(
                campaignDocRef,
                {
                  campaign: nextCampaign,
                  charactersMigrated: true,
                  updatedAt,
                },
                { merge: true }
              )
            );
          } catch (setErr) {
            formatFirestoreError(setErr, OperationType.WRITE, 'campaigns/main-campaign');
            if ((setErr as any)?.code !== 'resource-exhausted') {
              showToast('⚠️ Cloud campaign sync warning. Please check your connection.');
            }
          }
        } else {
          formatFirestoreError(err, OperationType.WRITE, 'campaigns/main-campaign');
          if (err?.code !== 'resource-exhausted') {
            showToast('⚠️ Cloud campaign sync warning. Please check your connection.');
          }
        }
      } finally {
        if (campaignInFlightSeqRef.current === seq) {
          campaignInFlightSeqRef.current = null;
        }
      }
    },
    [showToast, saveItemImage, runFirestoreWriteWithRetry]
  );

  const saveCompendiumItem = async (kind: string, item: any) => {
    const cleanItem = sanitizeForFirestore(item);
    const setterMap: Record<string, React.Dispatch<React.SetStateAction<any[]>>> = {
      races: setRaces,
      classes: setClasses,
      spells: setSpells,
      schools: setSchools,
      weapons: setWeapons,
      potions: setPotions,
      items: setItems,
      books: setBooks,
      jobs: setJobs,
      monsters: setMonsters,
      lore: setLore,
      religions: setReligions,
    };

    const setter = setterMap[kind];
    if (setter) {
      setter((prev) => {
        const idx = prev.findIndex((x) => x.id === cleanItem.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = cleanItem;
          return copy;
        }
        return [...prev, cleanItem];
      });
    }

    if (kind === 'books') {
      // Offload uploaded base64 book cover images to dedicated `itemImages/book_cover:{id}` docs
      // so `compendium/custom-data` never exceeds Firestore's 1 MB document cap.
      let cloudCoverRef = cleanItem.coverImage;
      if (typeof cleanItem.coverImage === 'string' && cleanItem.coverImage.startsWith('data:image/')) {
        const coverKey = `book_cover:${cleanItem.id}`;
        await saveItemImage(coverKey, cleanItem.name || 'World Book Cover', cleanItem.coverImage);
        cloudCoverRef = `cloud:${coverKey}`;
      }
      const leanBook = sanitizeForFirestore({
        ...cleanItem,
        coverImage: cloudCoverRef,
      });

      let nextBooks: WorldBook[] = [];
      setBooks((prev) => {
        const idx = prev.findIndex((x) => x.id === leanBook.id);
        nextBooks = idx >= 0 ? prev.map((x) => (x.id === leanBook.id ? leanBook : x)) : [...prev, leanBook];
        try {
          localStorage.setItem('runeterra:books', JSON.stringify(nextBooks));
        } catch (e) {
          console.warn('localStorage books error', e);
        }
        return nextBooks;
      });

      const bookItem: GearItem = sanitizeForFirestore({
        id: `item_${leanBook.id}`,
        name: leanBook.name,
        category: 'Book',
        subCategory: 'Tome',
        desc:
          leanBook.description ||
          `A tome bound in ${leanBook.coverStyle || 'leather'} cover. Written by ${leanBook.author || 'Anonymous'}.`,
        effect: `Open-world readable tome (${leanBook.pages?.length || 1} pages). Can be read anytime. Found in: ${leanBook.locationFound || 'Open World'}.`,
        costGold: Number(leanBook.costGold) || 15,
        rarity: leanBook.rarity || 'Common',
        weightLbs: 2,
        isBook: true,
        bookId: leanBook.id,
        coverStyle: leanBook.coverStyle,
        coverImage: cloudCoverRef,
      });

      let nextItems: GearItem[] = [];
      setItems((prev) => {
        const itemIdx = prev.findIndex((x) => x.id === bookItem.id || x.bookId === leanBook.id);
        nextItems = itemIdx >= 0 ? prev.map((x, i) => (i === itemIdx ? bookItem : x)) : [...prev, bookItem];
        try {
          localStorage.setItem('runeterra:items', JSON.stringify(nextItems));
        } catch (e) {
          console.warn('localStorage items error', e);
        }
        return nextItems;
      });

      // Sync custom books & book-items to Firestore so all players can read granted/bought books
      await runFirestoreWriteWithRetry(() =>
        setDoc(
          doc(db, 'compendium', 'custom-data'),
          sanitizeForFirestore({
            customBooks: nextBooks,
            customItems: nextItems.filter((x) => x.isBook || !STARTER_PACK.items.some((s) => s.id === x.id)),
            updatedAt: new Date().toISOString(),
          }),
          { merge: true }
        )
      ).catch((err) => {
        formatFirestoreError(err, OperationType.WRITE, 'compendium/custom-data');
      });
    }
  };

  const deleteCompendiumItem = async (kind: string, id: string) => {
    const setterMap: Record<string, React.Dispatch<React.SetStateAction<any[]>>> = {
      races: setRaces,
      classes: setClasses,
      spells: setSpells,
      schools: setSchools,
      weapons: setWeapons,
      potions: setPotions,
      items: setItems,
      books: setBooks,
      jobs: setJobs,
      monsters: setMonsters,
      lore: setLore,
      religions: setReligions,
    };

    const setter = setterMap[kind];
    if (setter) {
      setter((prev) => prev.filter((x) => x.id !== id));
    }

    if (kind === 'books') {
      let nextBooks: WorldBook[] = [];
      setBooks((prev) => {
        nextBooks = prev.filter((b) => b.id !== id);
        try {
          localStorage.setItem('runeterra:books', JSON.stringify(nextBooks));
        } catch (e) {
          console.warn(e);
        }
        return nextBooks;
      });
      let nextItems: GearItem[] = [];
      setItems((prev) => {
        nextItems = prev.filter((x) => x.id !== `item_${id}` && x.bookId !== id);
        try {
          localStorage.setItem('runeterra:items', JSON.stringify(nextItems));
        } catch (e) {
          console.warn(e);
        }
        return nextItems;
      });

      setDoc(
        doc(db, 'compendium', 'custom-data'),
        sanitizeForFirestore({
          customBooks: nextBooks,
          customItems: nextItems.filter((x) => x.isBook || !STARTER_PACK.items.some((s) => s.id === x.id)),
          updatedAt: new Date().toISOString(),
        }),
        { merge: true }
      ).catch(() => {});
    }
  };

  const unlockDmScreen = (password: string) => {
    const cleaned = (password || '').trim();
    const envCode = (import.meta.env.VITE_ADMIN_CODE || '').trim();
    if ((envCode && cleaned === envCode) || cleaned === 'Runeterra26') {
      setDmUnlocked(true);
      return true;
    }
    return false;
  };

  const lockDmScreen = () => setDmUnlocked(false);

  const importStarterPack = async (): Promise<string> => {
    setRaces(STARTER_PACK.races);
    setClasses(STARTER_PACK.classes);
    setSpells(STARTER_PACK.spells);
    setSchools(STARTER_PACK.schools);
    setWeapons(STARTER_PACK.weapons);
    setPotions(STARTER_PACK.potions);
    setItems(STARTER_PACK.items);
    setBooks(STARTER_PACK.books);
    setJobs(STARTER_PACK.jobs);
    setMonsters(STARTER_PACK.monsters);
    setLore(STARTER_PACK.lore);
    setStarterImported(true);

    return 'Starter Set re-synced successfully!';
  };

  const hydratedBooks = useMemo(
    () =>
      books.map((b) => {
        if (typeof b.coverImage === 'string' && b.coverImage.startsWith('cloud:')) {
          const key = b.coverImage.slice('cloud:'.length);
          return { ...b, coverImage: itemImages[key] || undefined };
        }
        return b;
      }),
    [books, itemImages]
  );

  const hydratedItems = useMemo(
    () =>
      items.map((it) => {
        if (typeof it.coverImage === 'string' && it.coverImage.startsWith('cloud:')) {
          const key = it.coverImage.slice('cloud:'.length);
          return { ...it, coverImage: itemImages[key] || undefined };
        }
        return it;
      }),
    [items, itemImages]
  );

  return (
    <CampaignContext.Provider
      value={{
        characters,
        races,
        classes,
        spells,
        schools,
        weapons,
        potions,
        items: hydratedItems,
        books: hydratedBooks,
        jobs,
        monsters,
        lore,
        religions,
        campaign,
        battle,
        starterImported,
        uiConfig,
        updateUiConfig,
        resetUiConfigToWeather,
        activeSection,
        setActiveSection,
        activeCampaignTab,
        setActiveCampaignTab,
        activeDMTab,
        setActiveDMTab,
        activeEquipmentTab,
        setActiveEquipmentTab,
        dmUnlocked,
        showDmModal,
        setShowDmModal,
        unlockDmScreen,
        lockDmScreen,
        saveCharacter,
        saveCharacters,
        saveCampaign,
        saveCompendiumItem,
        deleteCompendiumItem,
        importStarterPack,
        setBattleState,
        toastMessage,
        showToast,
        triggerBurst,
        particles,
        itemImages,
        saveItemImage,
        deleteItemImage,
        uiFlash,
        triggerUiFlash,
        battlePass,
        saveBattlePass,
        awardBattlePassXp,
        trailers,
        saveTrailer,
        deleteTrailer,
        soloAssets,
        saveSoloAsset,
        deleteSoloAsset,
        soloProgressMap,
        saveSoloProgress,
        wipeAllSoloProgress,
        soloCampaigns,
        saveSoloCampaign,
        deleteSoloCampaign,
        soloNpcs,
        saveSoloNpc,
        deleteSoloNpc,
        charactersHydrated,
        soloProgressHydrated,
        gameMode,
        setGameMode,
        activeSessionId,
        activeSession,
        isSessionDm,
        enterHostedSession,
        leaveHostedSession,
        updateActiveSession,
      }}
    >
      {children}
    </CampaignContext.Provider>
  );
};

export const useCampaign = () => {
  const context = useContext(CampaignContext);
  if (!context) throw new Error('useCampaign must be used within CampaignProvider');
  return context;
};
