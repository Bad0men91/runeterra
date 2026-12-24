import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { useAuth } from '../context/AuthContext';
import { GENERATED_ART } from '../data/visualAssets';
import {
  isCharacterOwnedByUser,
  isCharacterUnclaimed,
  stampCharacterOwnership,
} from '../utils/characterOwnership';
import {
  SOLO_REGIONS,
  SoloEnemyTemplate,
  createDefaultIronReturnCampaign,
  createInitialSoloProgress,
  getDefaultSoloNpcs,
} from '../data/soloStoryData';
import {
  Character,
  SoloAmbushAdvantage,
  SoloBattleLogRecord,
  SoloCampaignDocument,
  SoloNpcDocument,
  SoloRegionId,
  SoloStoryProgress,
} from '../types';
import { SoloCharacterView } from './solo/SoloCharacterView';
import { SoloTavernView } from './solo/SoloTavernView';
import { SoloBattleView } from './solo/SoloBattleView';
import { SoloShopView } from './solo/SoloShopView';
import { SoloStoryView } from './solo/SoloStoryView';
import { AdminStoryStudio, AdminStudioTab } from './solo/AdminStoryStudio';
import { BattlePassTab } from './BattlePassTab';
import { CharacterSheetModal } from './CharacterSheetModal';
import {
  User,
  Beer,
  Swords,
  ShoppingBag,
  Trophy,
  BookOpen,
  LogOut,
  Heart,
  Sparkles,
  Coins,
  Crown,
  Sliders,
  Loader2,
  ShieldCheck,
  CheckCircle2,
  RotateCcw,
  Lock,
  UserCheck,
} from 'lucide-react';

type SoloHudTab = 'story' | 'character' | 'tavern' | 'arena' | 'shop' | 'seasonpass';
type SoloBootstrapPhase = 'bootstrapping' | 'ready' | 'no_character';

const REQUIRED_STAT_KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function verifyCharacterStatsFromFirestore(char: Character | null | undefined): {
  isComplete: boolean;
  missingFields: string[];
  verifiedChar: Character | null;
} {
  if (!char || !char.id) {
    return { isComplete: false, missingFields: ['character'], verifiedChar: null };
  }

  const missingFields: string[] = [];
  const rawStats = (char.stats && typeof char.stats === 'object' ? char.stats : {}) as Partial<Character['stats']>;

  REQUIRED_STAT_KEYS.forEach((key) => {
    if (!isFiniteNumber(rawStats[key])) {
      missingFields.push(`stats.${key}`);
    }
  });

  if (!isFiniteNumber(char.maxHp) || char.maxHp <= 0) missingFields.push('maxHp');
  if (!isFiniteNumber(char.hp)) missingFields.push('hp');
  if (!isFiniteNumber(char.maxMana) || char.maxMana < 0) missingFields.push('maxMana');
  if (!isFiniteNumber(char.mana)) missingFields.push('mana');
  if (!isFiniteNumber(char.level) || char.level < 1) missingFields.push('level');
  if (!char.wallet || typeof char.wallet !== 'object') missingFields.push('wallet');

  const safeMaxHp = isFiniteNumber(char.maxHp) && char.maxHp > 0 ? char.maxHp : 30;
  const safeHp = isFiniteNumber(char.hp) ? Math.max(0, Math.min(safeMaxHp, char.hp)) : safeMaxHp;
  const safeMaxMana = isFiniteNumber(char.maxMana) && char.maxMana >= 0 ? char.maxMana : 20;
  const safeMana = isFiniteNumber(char.mana) ? Math.max(0, Math.min(safeMaxMana, char.mana)) : safeMaxMana;
  const safeLevel = isFiniteNumber(char.level) && char.level >= 1 ? char.level : 1;

  const verifiedChar: Character = {
    ...char,
    name: char.name || 'Runeterra Champion',
    className: char.className || 'Adventurer',
    level: safeLevel,
    hp: safeHp,
    maxHp: safeMaxHp,
    mana: safeMana,
    maxMana: safeMaxMana,
    stats: {
      str: isFiniteNumber(rawStats.str) ? rawStats.str : 10,
      dex: isFiniteNumber(rawStats.dex) ? rawStats.dex : 10,
      con: isFiniteNumber(rawStats.con) ? rawStats.con : 10,
      int: isFiniteNumber(rawStats.int) ? rawStats.int : 10,
      wis: isFiniteNumber(rawStats.wis) ? rawStats.wis : 10,
      cha: isFiniteNumber(rawStats.cha) ? rawStats.cha : 10,
    },
    wallet: {
      goldGears: Number(char.wallet?.goldGears || 0),
      silverSerpents: Number(char.wallet?.silverSerpents || 0),
      bronzeCogs: Number(char.wallet?.bronzeCogs || 0),
      hexCrystals: Number(char.wallet?.hexCrystals || 0),
      noxianMarks: Number(char.wallet?.noxianMarks || 0),
    },
    inventory: Array.isArray(char.inventory) ? char.inventory : [],
    equippedWeapons: Array.isArray(char.equippedWeapons) ? char.equippedWeapons : [],
  };

  return {
    isComplete: missingFields.length === 0,
    missingFields,
    verifiedChar,
  };
}

interface SoloPlayModeProps {
  onExit: () => void;
}

export const SoloPlayMode: React.FC<SoloPlayModeProps> = ({ onExit }) => {
  const {
    characters,
    weapons,
    potions,
    items,
    dmUnlocked,
    saveCharacter,
    awardBattlePassXp,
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
    showToast,
  } = useCampaign();

  const { user, loading: authLoading, isGoogleSignedIn, loginWithGoogle } = useAuth();
  const [bootPhase, setBootPhase] = useState<SoloBootstrapPhase>('bootstrapping');
  const [activeTab, setActiveTab] = useState<SoloHudTab>('story');
  const [signingInSolo, setSigningInSolo] = useState(false);
  const [claimingCharId, setClaimingCharId] = useState<string | null>(null);

  // Story Mode Ownership Lock: only characters owned by the signed-in Google account can be played
  const ownedCharacters = useMemo(() => {
    if (!user || user.isAnonymous) return [];
    return characters.filter((c) => isCharacterOwnedByUser(c, user.uid));
  }, [characters, user]);

  const unclaimedCharacters = useMemo(
    () => characters.filter((c) => isCharacterUnclaimed(c)),
    [characters]
  );

  const [selectedCharId, setSelectedCharId] = useState<string>(() => ownedCharacters[0]?.id || '');
  const [activeBattleContext, setActiveBattleContext] = useState<{
    enemy: SoloEnemyTemplate;
    ambushAdvantage: SoloAmbushAdvantage;
    resumeDestinationRegionId?: SoloRegionId;
  } | null>(null);
  const [isFullSheetOpen, setIsFullSheetOpen] = useState(false);
  const [confirmWipeSaves, setConfirmWipeSaves] = useState(false);
  const [wipingSaves, setWipingSaves] = useState(false);
  const [studioState, setStudioState] = useState<{
    open: boolean;
    tab: AdminStudioTab;
  }>({ open: false, tab: 'campaigns' });

  useEffect(() => {
    if (ownedCharacters.length === 0) {
      if (selectedCharId) setSelectedCharId('');
      return;
    }
    if (!selectedCharId || !ownedCharacters.some((c) => c.id === selectedCharId)) {
      setSelectedCharId(ownedCharacters[0].id);
    }
  }, [ownedCharacters, selectedCharId]);

  const handleSoloClaimCharacter = async (target: Character) => {
    if (!user || user.isAnonymous) return;
    setClaimingCharId(target.id);
    try {
      const claimed = stampCharacterOwnership(target, user);
      await saveCharacter(claimed);
      setSelectedCharId(claimed.id);
      showToast(`${claimed.name} claimed to your Google account! Launching Solo Play...`);
    } finally {
      setClaimingCharId(null);
    }
  };

  // Merge Default "The Iron Return" 10-Chapter campaign + Firestore Admin-Authored campaigns
  // Always keep newly added default 10-chapter scenes available beneath any Admin scene edits
  const allCampaigns: SoloCampaignDocument[] = useMemo(() => {
    const defaultIron = createDefaultIronReturnCampaign();
    const savedIron = soloCampaigns.iron_return;
    const mergedIron: SoloCampaignDocument = savedIron
      ? {
          ...defaultIron,
          ...savedIron,
          scenes: {
            ...defaultIron.scenes,
            ...(savedIron.scenes || {}),
          },
          regionEntryScenes: {
            ...defaultIron.regionEntryScenes,
            ...(savedIron.regionEntryScenes || {}),
          },
          regionRevisitScenes: {
            ...defaultIron.regionRevisitScenes,
            ...(savedIron.regionRevisitScenes || {}),
          },
        }
      : defaultIron;

    const map: Record<string, SoloCampaignDocument> = {
      ...soloCampaigns,
      [defaultIron.id]: mergedIron,
    };
    return Object.values(map).sort((a, b) => {
      if (a.id === 'iron_return') return -1;
      if (b.id === 'iron_return') return 1;
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });
  }, [soloCampaigns]);

  // Merge Default Cast + Legacy soloAssets['npc:*'] overrides + Custom Firestore soloNpcs
  const mergedNpcs: Record<string, SoloNpcDocument> = useMemo(() => {
    const defaults = getDefaultSoloNpcs();
    const result: Record<string, SoloNpcDocument> = {};
    Object.values(defaults).forEach((npc) => {
      const legacy = soloAssets[`npc:${npc.id}`];
      result[npc.id] = {
        ...npc,
        name: legacy?.customName || npc.name,
        title: legacy?.customTitle || npc.title,
        portraitUrl: legacy?.dataUrl || npc.portraitUrl,
      };
    });
    Object.values(soloNpcs).forEach((customNpc) => {
      result[customNpc.id] = {
        ...(result[customNpc.id] || {}),
        ...customNpc,
      };
    });
    return result;
  }, [soloAssets, soloNpcs]);

  const rawActiveChar = useMemo(
    () => ownedCharacters.find((c) => c.id === selectedCharId) || ownedCharacters[0] || null,
    [ownedCharacters, selectedCharId]
  );

  const statVerification = useMemo(
    () => verifyCharacterStatsFromFirestore(rawActiveChar),
    [rawActiveChar]
  );

  const activeChar = statVerification.verifiedChar;

  const activeProgress: SoloStoryProgress | null = useMemo(() => {
    if (!activeChar) return null;
    return soloProgressMap[activeChar.id] || createInitialSoloProgress(activeChar, allCampaigns[0]);
  }, [activeChar, soloProgressMap, allCampaigns]);

  const activeCampaign: SoloCampaignDocument = useMemo(() => {
    const targetId = activeProgress?.campaignId || 'iron_return';
    return allCampaigns.find((c) => c.id === targetId) || allCampaigns[0];
  }, [allCampaigns, activeProgress?.campaignId]);

  const sanitizedCharIdsRef = useRef<Set<string>>(new Set());
  const healedStatCharIdsRef = useRef<Set<string>>(new Set());

  // Initialize fresh UI state on mount (enters explicit 'bootstrapping' check & clears stale flags)
  useEffect(() => {
    sanitizedCharIdsRef.current.clear();
    healedStatCharIdsRef.current.clear();
    setBootPhase('bootstrapping');
    setActiveTab('story');
    setActiveBattleContext(null);
    setIsFullSheetOpen(false);
    setStudioState({ open: false, tab: 'campaigns' });
  }, []);

  // Bootstrapping lifecycle gate: verify Auth, Firestore hydration & owned character stats before rendering HUD
  useEffect(() => {
    if (authLoading) {
      setBootPhase('bootstrapping');
      return;
    }

    const firestoreReady = charactersHydrated && soloProgressHydrated;
    if (!firestoreReady) {
      setBootPhase('bootstrapping');
      return;
    }

    if (!isGoogleSignedIn || ownedCharacters.length === 0) {
      setBootPhase('no_character');
      return;
    }

    if (!activeChar || !activeProgress) {
      setBootPhase('bootstrapping');
      return;
    }

    // If a legacy Firestore character doc was missing any stat/vital fields, persist repaired baseline once
    if (!statVerification.isComplete && !healedStatCharIdsRef.current.has(activeChar.id)) {
      healedStatCharIdsRef.current.add(activeChar.id);
      saveCharacter({
        ...activeChar,
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
    }

    setBootPhase('ready');
  }, [
    authLoading,
    isGoogleSignedIn,
    charactersHydrated,
    soloProgressHydrated,
    ownedCharacters.length,
    activeChar,
    activeProgress,
    statVerification.isComplete,
    saveCharacter,
  ]);

  // Seed initial solo progress doc to Firestore AND sanitize stale travel/ambush/invalid-route flags once per session per character
  useEffect(() => {
    if (bootPhase !== 'ready' || !activeChar) return;
    if (sanitizedCharIdsRef.current.has(activeChar.id)) return;
    sanitizedCharIdsRef.current.add(activeChar.id);

    const existing = soloProgressMap[activeChar.id];
    if (!existing) {
      saveSoloProgress(activeChar.id, createInitialSoloProgress(activeChar, allCampaigns[0]));
      return;
    }

    const hasValidRegion = Boolean(SOLO_REGIONS[existing.currentRegionId]);
    const safeRegionId: SoloRegionId = hasValidRegion ? existing.currentRegionId : activeCampaign.startRegionId || 'piltover';
    const safeReg = SOLO_REGIONS[safeRegionId] || SOLO_REGIONS.piltover;
    const hasValidScene = Boolean(existing.currentSceneId && activeCampaign.scenes[existing.currentSceneId]);
    const hasStaleTravelFlags =
      Boolean(existing.isTraveling) ||
      Boolean(existing.ambushPending) ||
      Boolean(existing.travelDestinationId);

    if (!hasValidRegion || !hasValidScene || hasStaleTravelFlags) {
      const safeSceneId = hasValidScene
        ? existing.currentSceneId
        : activeCampaign.regionEntryScenes?.[safeRegionId] || activeCampaign.startSceneId;
      saveSoloProgress(activeChar.id, {
        ...existing,
        currentRegionId: safeRegionId,
        currentSceneId: safeSceneId,
        liveMapPos: { x: safeReg.x, y: safeReg.y },
        isTraveling: false,
        ambushPending: false,
        travelDestinationId: null,
        updatedAt: new Date().toISOString(),
      });
    }
  }, [bootPhase, activeChar, soloProgressMap, saveSoloProgress, allCampaigns, activeCampaign]);

  const lobbyBg = soloAssets['bg:lobby']?.dataUrl || GENERATED_ART.soloIronReturnLobby;

  const handleUpdateProgress = async (next: SoloStoryProgress) => {
    if (!activeChar) return;
    await saveSoloProgress(activeChar.id, next);
  };

  // Switch active campaign while preserving per-campaign progress snapshots
  const handleSelectCampaign = async (nextCampaignId: string) => {
    if (!activeChar || !activeProgress) return;
    if (nextCampaignId === activeProgress.campaignId) return;
    const nextCamp = allCampaigns.find((c) => c.id === nextCampaignId);
    if (!nextCamp) return;

    const currentSnapshot = {
      currentRegionId: activeProgress.currentRegionId,
      currentSceneId: activeProgress.currentSceneId,
      chapter: activeProgress.chapter,
      runestonesCollected: activeProgress.runestonesCollected || [],
      visitedRegions: activeProgress.visitedRegions || [activeProgress.currentRegionId],
      completedScenes: activeProgress.completedScenes || [],
      flags: activeProgress.flags || {},
      npcTrust: activeProgress.npcTrust || {},
      clues: activeProgress.clues || [],
      campaignCompleted: activeProgress.campaignCompleted,
      endingAchieved: activeProgress.endingAchieved,
    };

    const nextSnapshots = {
      ...(activeProgress.campaignSnapshots || {}),
      [activeProgress.campaignId || 'iron_return']: currentSnapshot,
    };

    const restored = nextSnapshots[nextCamp.id];
    const startReg = SOLO_REGIONS[restored?.currentRegionId || nextCamp.startRegionId] || SOLO_REGIONS.piltover;

    const switched: SoloStoryProgress = {
      ...activeProgress,
      campaignId: nextCamp.id,
      campaignTitle: nextCamp.title,
      currentRegionId: restored?.currentRegionId || nextCamp.startRegionId,
      currentSceneId:
        restored?.currentSceneId && nextCamp.scenes[restored.currentSceneId]
          ? restored.currentSceneId
          : nextCamp.startSceneId,
      chapter: restored?.chapter || nextCamp.scenes[nextCamp.startSceneId]?.chapter || 1,
      runestonesCollected: restored?.runestonesCollected || [],
      visitedRegions: restored?.visitedRegions || [nextCamp.startRegionId],
      completedScenes: restored?.completedScenes || [],
      flags: restored?.flags || {},
      npcTrust: restored?.npcTrust || {},
      clues: restored?.clues || [`Embarked on ${nextCamp.title} in ${startReg.name}.`],
      campaignCompleted: restored?.campaignCompleted || false,
      endingAchieved: restored?.endingAchieved,
      campaignSnapshots: nextSnapshots,
      liveMapPos: { x: startReg.x, y: startReg.y },
      travelDestinationId: null,
      isTraveling: false,
      ambushPending: false,
      updatedAt: new Date().toISOString(),
    };

    await saveSoloProgress(activeChar.id, switched);
    showToast(`Switched active story to "${nextCamp.title}"!`);
  };

  const handleLaunchStoryBattle = (
    enemy: SoloEnemyTemplate,
    ambushAdvantage: SoloAmbushAdvantage = 'normal',
    resumeDestinationRegionId?: SoloRegionId
  ) => {
    setActiveBattleContext({
      enemy,
      ambushAdvantage,
      resumeDestinationRegionId,
    });
    setActiveTab('arena');
  };

  const handleRecordBattleLog = async (entry: SoloBattleLogRecord) => {
    if (!activeChar || !activeProgress) return;
    await saveSoloProgress(activeChar.id, {
      ...activeProgress,
      recentBattleLogs: [entry, ...(activeProgress.recentBattleLogs || [])].slice(0, 25),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleStoryBattleVictory = async (enemy: SoloEnemyTemplate) => {
    if (!activeChar || !activeProgress) return;
    const resumeDest = activeBattleContext?.resumeDestinationRegionId;

    const nextRunestones = [...(activeProgress.runestonesCollected || [])];
    if (enemy.grantsRunestoneId && !nextRunestones.includes(enemy.grantsRunestoneId)) {
      nextRunestones.push(enemy.grantsRunestoneId);
    }
    const nextFlags = {
      ...(activeProgress.flags || {}),
      ...(enemy.grantsFlag ? { [enemy.grantsFlag]: true } : {}),
    };
    const nextSideQuests = [...(activeProgress.completedSideQuests || [])];
    const nextAllies = [...(activeProgress.recruitedAllies || [])];

    if (enemy.id === 'sq_zaun_smuggler_boss') {
      if (!nextSideQuests.includes('sq_zaun_smugglers')) nextSideQuests.push('sq_zaun_smugglers');
      if (!nextAllies.includes('courier_nyx')) nextAllies.push('courier_nyx');
      nextFlags.ally_zaun_recruited = true;
    } else if (enemy.id === 'sq_bilgewater_mutineer') {
      if (!nextSideQuests.includes('sq_bilgewater_mutiny')) nextSideQuests.push('sq_bilgewater_mutiny');
      if (!nextAllies.includes('captain_maren')) nextAllies.push('captain_maren');
      nextFlags.ally_bilgewater_recruited = true;
    } else if (enemy.id === 'boss_noxus_lieutenant') {
      if (!nextSideQuests.includes('sq_noxus_sabotage')) nextSideQuests.push('sq_noxus_sabotage');
      if (!nextAllies.includes('envoy_velia')) nextAllies.push('envoy_velia');
      nextFlags.ally_noxus_recruited = true;
    }

    let nextRegionId = activeProgress.currentRegionId;
    let nextSceneId = enemy.victorySceneId || activeProgress.currentSceneId;
    if (resumeDest) {
      nextRegionId = resumeDest;
      const entryForDest = activeCampaign.regionEntryScenes?.[resumeDest];
      if (entryForDest && activeCampaign.scenes[entryForDest]) {
        nextSceneId = entryForDest;
      } else {
        const regMatch = Object.values(activeCampaign.scenes).find((s) => s.regionId === resumeDest);
        if (regMatch) nextSceneId = regMatch.id;
      }
    }

    const destCoords = SOLO_REGIONS[nextRegionId] || SOLO_REGIONS.piltover;
    const victorySceneChapter = activeCampaign.scenes[nextSceneId]?.chapter || 1;
    const nextChapter =
      activeCampaign.id === 'iron_return'
        ? Math.min(
            10,
            Math.max(
              activeProgress.chapter || 1,
              victorySceneChapter,
              nextRunestones.length + 2,
              enemy.id === 'boss_noxus_lieutenant' ? 10 : 1,
              enemy.id === 'boss_mordekaiser_herald' ? 10 : 1
            )
          )
        : Math.max(activeProgress.chapter || 1, victorySceneChapter);

    const nextLog = [
      {
        id: `sl-win-${Date.now()}`,
        timestamp: new Date().toISOString(),
        regionId: nextRegionId,
        category: (enemy.grantsRunestoneId ? 'runestone' : 'combat') as SoloStoryProgress['storyLog'][number]['category'],
        text: resumeDest
          ? `${activeChar.name} defeated road ambusher ${enemy.name} and arrived safely in ${destCoords.name}!`
          : `${activeChar.name} vanquished ${enemy.name}${
              enemy.grantsRunestoneId ? ` and shattered a Runestone (${nextRunestones.length}/5)!` : '!'
            }`,
      },
      ...(activeProgress.storyLog || []),
    ].slice(0, 80);

    const nextDefeatedEnemies = Array.from(
      new Set([...(activeProgress.defeatedEnemyIds || []), enemy.id])
    );

    await saveSoloProgress(activeChar.id, {
      ...activeProgress,
      characterName: activeChar.name,
      playerName: activeChar.player || '',
      portrait: activeChar.portrait || '',
      currentRegionId: nextRegionId,
      currentSceneId: nextSceneId,
      visitedRegions: Array.from(new Set([...(activeProgress.visitedRegions || []), nextRegionId])),
      chapter: nextChapter,
      runestonesCollected: nextRunestones,
      recruitedAllies: nextAllies,
      completedSideQuests: nextSideQuests,
      defeatedEnemyIds: nextDefeatedEnemies,
      flags: nextFlags,
      storyLog: nextLog,
      liveMapPos: { x: destCoords.x, y: destCoords.y },
      travelDestinationId: null,
      isTraveling: false,
      ambushPending: false,
      updatedAt: new Date().toISOString(),
    });
    setActiveBattleContext(null);
    setActiveTab('story');
  };

  const handleRecordSoloWin = async (enemyId?: string) => {
    if (!activeChar || !activeProgress) return;
    const nextDefeated = enemyId
      ? Array.from(new Set([...(activeProgress.defeatedEnemyIds || []), enemyId]))
      : activeProgress.defeatedEnemyIds || [];
    await saveSoloProgress(activeChar.id, {
      ...activeProgress,
      characterName: activeChar.name,
      playerName: activeChar.player || '',
      portrait: activeChar.portrait || '',
      battlesWonSolo: (activeProgress.battlesWonSolo || 0) + 1,
      defeatedEnemyIds: nextDefeated,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleJumpToRegionFromTavern = async (regionId: SoloRegionId) => {
    if (!activeChar || !activeProgress) return;
    const reg = SOLO_REGIONS[regionId];
    const entry = activeCampaign.regionEntryScenes?.[regionId] || reg.entrySceneId;
    const nextSceneId =
      activeCampaign.id === 'iron_return' &&
      reg.runestoneId &&
      activeProgress.runestonesCollected.includes(reg.runestoneId)
        ? activeCampaign.regionRevisitScenes?.[regionId] || reg.revisitSceneId || entry
        : entry;

    await saveSoloProgress(activeChar.id, {
      ...activeProgress,
      currentRegionId: regionId,
      currentSceneId: activeCampaign.scenes[nextSceneId] ? nextSceneId : activeCampaign.startSceneId,
      visitedRegions: Array.from(new Set([...(activeProgress.visitedRegions || []), regionId])),
      liveMapPos: { x: reg.x, y: reg.y },
      updatedAt: new Date().toISOString(),
    });
    setActiveTab('story');
  };

  const HUD_TABS: Array<{ id: SoloHudTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'character', label: 'Character', icon: User },
    { id: 'tavern', label: 'Tavern', icon: Beer },
    { id: 'arena', label: 'Battle Arena', icon: Swords },
    { id: 'shop', label: 'Shop', icon: ShoppingBag },
    { id: 'seasonpass', label: 'Season Pass', icon: Trophy },
    { id: 'story', label: 'Story', icon: BookOpen },
  ];

  if (bootPhase === 'bootstrapping') {
    const statsOk = Boolean(activeChar && statVerification.verifiedChar);
    return (
      <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#020812] text-[#f0e6d2] overflow-hidden p-4">
        <div className="absolute inset-0 pointer-events-none z-0">
          <img
            src={lobbyBg}
            alt="Solo Play Runeterra Backdrop"
            className="w-full h-full object-cover object-center opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#010711]/92 via-[#030b17]/90 to-[#01060d]/98" />
        </div>

        <div className="relative z-10 w-full max-w-md bg-[#061120]/95 border border-[#c89b3c]/70 rounded-2xl p-6 sm:p-7 shadow-[0_20px_60px_rgba(0,0,0,0.9)] space-y-5 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#0b1d33] border border-[#0ac8b9]/70 flex items-center justify-center shadow-[0_0_24px_rgba(10,200,185,0.28)]">
            <Loader2 className="w-7 h-7 text-[#0ac8b9] animate-spin" />
          </div>

          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.26em] text-[#0ac8b9]">
              Bootstrapping Solo Play
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#facc15] mt-1">
              Verifying Champion Sheet
            </h2>
            <p className="text-xs text-[#a0b0c8] mt-1">
              Synchronizing Firestore character attributes, vitals, and campaign state before launching the HUD.
            </p>
          </div>

          <div className="space-y-2 text-left bg-[#030a14]/90 border border-[#1e3550] rounded-xl p-3.5 text-xs font-mono">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#c8d4e6] flex items-center gap-2">
                {charactersHydrated ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Loader2 className="w-4 h-4 text-amber-300 animate-spin shrink-0" />
                )}
                Firestore Roster Sync
              </span>
              <span className={charactersHydrated ? 'text-emerald-300' : 'text-amber-300'}>
                {charactersHydrated ? 'READY' : 'SYNCING'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[#c8d4e6] flex items-center gap-2">
                {statsOk ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Loader2 className="w-4 h-4 text-amber-300 animate-spin shrink-0" />
                )}
                Core Stats (STR/DEX/CON/INT/WIS/CHA)
              </span>
              <span className={statsOk ? 'text-emerald-300' : 'text-amber-300'}>
                {statsOk ? 'VERIFIED' : 'CHECKING'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[#c8d4e6] flex items-center gap-2">
                {soloProgressHydrated ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Loader2 className="w-4 h-4 text-amber-300 animate-spin shrink-0" />
                )}
                Solo Story &amp; Map State
              </span>
              <span className={soloProgressHydrated ? 'text-emerald-300' : 'text-amber-300'}>
                {soloProgressHydrated ? 'READY' : 'SYNCING'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2 rounded-lg bg-[#1a0c12] hover:bg-[#2c121d] border border-rose-500/70 text-rose-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-300" />
            <span>Return to Main Client</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#020812] text-[#f0e6d2] overflow-hidden">
      {/* Full-Screen Custom Lobby Backdrop */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <img
          src={lobbyBg}
          alt="Solo Play Runeterra Backdrop"
          className="w-full h-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#010711]/92 via-[#030b17]/88 to-[#01060d]/96" />
      </div>

      {/* TOP VIDEO-GAME LAUNCHER HUD BAR */}
      <header className="relative z-20 bg-[#020a16]/95 border-b border-[#c89b3c]/65 shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Mode Title + Champion Selector */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="hidden sm:flex flex-col">
              <span className="text-[9px] font-mono uppercase tracking-[0.25em] text-[#0ac8b9]">
                Runeterra RPG Engine
              </span>
              <span className="font-display text-sm font-bold text-[#facc15] tracking-wider uppercase">
                Solo Play
              </span>
            </div>

            {ownedCharacters.length > 0 && activeChar && (
              <div className="flex items-center gap-2 bg-[#071426] border border-[#785a28]/80 rounded-lg px-2 py-1">
                <div className="w-7 h-7 rounded-md overflow-hidden border border-[#c89b3c] bg-[#010a13] shrink-0">
                  {activeChar.portrait ? (
                    <img src={activeChar.portrait} alt={activeChar.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-display text-[#c89b3c]">
                      {activeChar.name.slice(0, 1)}
                    </div>
                  )}
                </div>
                <select
                  aria-label="Select Active Solo Champion"
                  value={activeChar.id}
                  onChange={(e) => {
                    setActiveBattleContext(null);
                    setSelectedCharId(e.target.value);
                  }}
                  className="bg-transparent text-xs font-bold text-[#f0e6d2] focus:outline-none cursor-pointer pr-1 max-w-[150px] sm:max-w-[200px]"
                >
                  {ownedCharacters.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#071426] text-[#f0e6d2]">
                      {c.name} (Lv {c.level})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Compact Live Vitals Strip */}
            {activeChar && (
              <div className="hidden xl:flex items-center gap-3 text-xs font-mono bg-[#040c18] border border-[#1e3550] rounded-lg px-3 py-1.5 tabular-nums">
                <span className="text-emerald-300 flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5" /> {activeChar.hp}/{activeChar.maxHp}
                </span>
                <span className="text-cyan-300 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> {activeChar.mana}/{activeChar.maxMana}
                </span>
                <span className="text-[#facc15] flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" /> {activeChar.wallet?.goldGears || 0} GG
                </span>
              </div>
            )}
          </div>

          {/* Right: Admin Story Studio + Wipe All Story Saves + Return to Main Client */}
          <div className="flex items-center gap-2 shrink-0">
            {dmUnlocked && (
              <>
                {confirmWipeSaves ? (
                  <div className="flex items-center gap-1.5 bg-rose-950/90 border border-rose-400 rounded-lg px-2 py-1">
                    <button
                      type="button"
                      disabled={wipingSaves}
                      onClick={async () => {
                        setWipingSaves(true);
                        try {
                          const count = await wipeAllSoloProgress();
                          sanitizedCharIdsRef.current.clear();
                          setActiveBattleContext(null);
                          setActiveTab('story');
                          showToast(
                            `Wiped ${count} player Solo Story save${count === 1 ? '' : 's'}! Everyone starts fresh at Chapter 1.`
                          );
                        } catch {
                          showToast('Could not wipe story saves right now. Please retry.');
                        } finally {
                          setWipingSaves(false);
                          setConfirmWipeSaves(false);
                        }
                      }}
                      className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      {wipingSaves ? 'Wiping...' : 'Confirm Wipe All'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmWipeSaves(false)}
                      className="px-1.5 py-1 rounded text-[11px] text-rose-200 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmWipeSaves(true)}
                    title="Wipe all players' Solo Story saves so everyone restarts at Chapter 1"
                    className="px-2.5 py-2 rounded-lg bg-[#230c14] hover:bg-[#381320] border border-rose-500/70 text-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-rose-300" />
                    <span className="hidden lg:inline">Wipe Story Saves</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setStudioState({ open: true, tab: 'campaigns' })}
                  className="px-2.5 sm:px-3.5 py-2 rounded-lg bg-[#1c1508] hover:bg-[#2d210b] border border-[#c89b3c] text-[#facc15] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-[0_0_12px_rgba(200,155,60,0.2)]"
                >
                  <Crown className="w-3.5 h-3.5" />
                  <Sliders className="w-3.5 h-3.5 sm:hidden" />
                  <span className="hidden sm:inline">Admin Story Studio</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onExit}
              className="px-3 sm:px-4 py-2 rounded-lg bg-[#1a0c12] hover:bg-[#2c121d] border border-rose-500/75 text-rose-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-300" />
              <span>Return to Main Client</span>
            </button>
          </div>
        </div>

        {/* 6-TAB SOLO GAME HUD NAVIGATION BAR */}
        <div className="border-t border-[#1e3550]/80 bg-[#040c18]/90">
          <div className="max-w-[1440px] mx-auto px-2 sm:px-5 py-1.5 grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {HUD_TABS.map((t) => {
              const Icon = t.icon;
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`py-2 px-2.5 rounded-lg border text-xs font-display font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-gradient-to-r from-[#102a47] to-[#0b1f36] border-[#0ac8b9] text-white shadow-[0_0_16px_rgba(10,200,185,0.28)]'
                      : 'bg-[#07111e]/85 border-[#1e3550] text-[#a0b0c8] hover:text-white hover:border-[#c89b3c]/70'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#0ac8b9]' : 'text-[#c89b3c]'}`} />
                  <span className="truncate">{t.label}</span>
                  {t.id === 'arena' && activeBattleContext && (
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* SCROLLABLE GAMEPLAY CONTENT AREA */}
      <main className="relative z-10 flex-1 overflow-y-auto overscroll-contain">
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-16">
          {!isGoogleSignedIn ? (
            <div className="max-w-xl mx-auto mt-10 bg-[#07111e]/95 border border-[#0ac8b9]/70 rounded-2xl p-7 text-center space-y-4 shadow-2xl">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0b1f38] border border-[#0ac8b9]/70 flex items-center justify-center">
                <Lock className="w-7 h-7 text-[#0ac8b9]" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#facc15]">Sign In to Access Your Solo Heroes</h2>
              <p className="text-sm text-[#cbd5e1] leading-relaxed">
                Story Mode is locked to characters bound to your Google account so nobody can hijack or overwrite another player&apos;s hero.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={signingInSolo}
                  onClick={async () => {
                    setSigningInSolo(true);
                    try {
                      await loginWithGoogle();
                    } catch (err: any) {
                      showToast(err?.message || 'Google Sign-In failed.');
                    } finally {
                      setSigningInSolo(false);
                    }
                  }}
                  className="px-6 py-3 rounded-lg bg-white hover:bg-slate-100 text-slate-900 font-semibold text-sm cursor-pointer disabled:opacity-60"
                >
                  {signingInSolo ? 'Signing in with Google...' : 'Sign in with Google'}
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="px-4 py-3 rounded-lg bg-[#091428] border border-[#1e3550] text-xs font-semibold text-[#a0b0c8] hover:text-white cursor-pointer"
                >
                  Return to Characters
                </button>
              </div>
            </div>
          ) : !activeChar || !activeProgress ? (
            <div className="max-w-2xl mx-auto mt-8 bg-[#07111e]/95 border border-[#c89b3c]/70 rounded-2xl p-7 text-center space-y-5 shadow-2xl">
              <div className="w-12 h-12 mx-auto rounded-xl bg-amber-950/60 border border-[#c89b3c] flex items-center justify-center">
                <UserCheck className="w-6 h-6 text-[#facc15]" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-[#facc15]">No Owned Champion Yet</h2>
                <p className="text-sm text-[#a0b0c8] mt-1">
                  Signed in as <strong className="text-white">{user?.email}</strong>. Claim an unclaimed hero below or create a brand-new Champion in the Roster to begin Solo Play.
                </p>
              </div>

              {unclaimedCharacters.length > 0 && (
                <div className="text-left space-y-2 bg-[#040a14] border border-[#1e3550] rounded-xl p-4">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#0ac8b9]">
                    Unclaimed Heroes Available to Claim ({unclaimedCharacters.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                    {unclaimedCharacters.map((c) => (
                      <div
                        key={c.id}
                        className="p-2.5 rounded-lg bg-[#091428] border border-[#1e3550] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-display font-bold text-xs text-[#f0e6d2] truncate">{c.name}</div>
                          <div className="text-[10px] font-mono text-[#94a3b8] truncate">
                            Lv.{c.level || 1} {c.race} {c.className}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={claimingCharId === c.id}
                          onClick={() => handleSoloClaimCharacter(c)}
                          className="px-2.5 py-1.5 rounded bg-emerald-800 hover:bg-emerald-700 border border-emerald-400 text-[10px] font-bold text-white shrink-0 cursor-pointer disabled:opacity-60"
                        >
                          {claimingCharId === c.id ? 'Claiming...' : 'Claim & Play'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={onExit}
                className="px-5 py-2.5 rounded-lg bg-[#c89b3c] hover:bg-[#dfb355] text-[#010a13] font-display text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Go to Characters Roster to Create New Champion
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'character' && (
                <SoloCharacterView
                  character={activeChar}
                  progress={activeProgress}
                  onOpenFullSheet={() => setIsFullSheetOpen(true)}
                />
              )}

              {activeTab === 'tavern' && (
                <SoloTavernView
                  character={activeChar}
                  progress={activeProgress}
                  mergedNpcs={mergedNpcs}
                  soloAssets={soloAssets}
                  onSaveCharacter={saveCharacter}
                  onUpdateProgress={handleUpdateProgress}
                  onAwardBpXp={awardBattlePassXp}
                  onToast={showToast}
                  onJumpToRegion={handleJumpToRegionFromTavern}
                />
              )}

              {activeTab === 'arena' && (
                <SoloBattleView
                  character={activeChar}
                  progress={activeProgress}
                  mergedNpcs={mergedNpcs}
                  soloAssets={soloAssets}
                  activeStoryEnemy={activeBattleContext?.enemy || null}
                  ambushAdvantage={activeBattleContext?.ambushAdvantage || 'normal'}
                  isRoadAmbush={Boolean(activeBattleContext?.resumeDestinationRegionId)}
                  resumeDestinationName={
                    activeBattleContext?.resumeDestinationRegionId
                      ? SOLO_REGIONS[activeBattleContext.resumeDestinationRegionId]?.name
                      : undefined
                  }
                  onClearStoryEnemy={() => setActiveBattleContext(null)}
                  onStoryBattleVictory={handleStoryBattleVictory}
                  onSaveCharacter={saveCharacter}
                  onAwardBpXp={(amount, source) => awardBattlePassXp(amount, source, activeChar.id)}
                  onRecordSoloWin={handleRecordSoloWin}
                  onRecordBattleLog={handleRecordBattleLog}
                  onToast={showToast}
                />
              )}

              {activeTab === 'shop' && (
                <SoloShopView
                  character={activeChar}
                  weapons={weapons}
                  potions={potions}
                  items={items}
                  onSaveCharacter={saveCharacter}
                  onToast={showToast}
                />
              )}

              {activeTab === 'seasonpass' && (
                <div className="bg-[#050d18]/85 border border-[#c89b3c]/45 rounded-2xl p-2 sm:p-4">
                  {/* Live-synced real Season 1 Battle Pass — preserves 100% of tiers & uploaded artwork */}
                  <BattlePassTab />
                </div>
              )}

              {activeTab === 'story' && (
                <SoloStoryView
                  character={activeChar}
                  progress={activeProgress}
                  allProgressMap={soloProgressMap}
                  allCharacters={characters}
                  soloAssets={soloAssets}
                  campaigns={allCampaigns}
                  activeCampaign={activeCampaign}
                  mergedNpcs={mergedNpcs}
                  dmUnlocked={dmUnlocked}
                  onSelectCampaign={handleSelectCampaign}
                  onUpdateProgress={handleUpdateProgress}
                  onRecordBattleLog={handleRecordBattleLog}
                  onSaveCharacter={saveCharacter}
                  onAwardBpXp={(amount, source) => awardBattlePassXp(amount, source, activeChar.id)}
                  onLaunchStoryBattle={handleLaunchStoryBattle}
                  onOpenStoryStudio={(tab) => setStudioState({ open: true, tab })}
                  onOpenTavern={() => setActiveTab('tavern')}
                  onOpenShop={() => setActiveTab('shop')}
                  onToast={showToast}
                />
              )}
            </>
          )}
        </div>
      </main>

      {/* Optional Full Character Sheet Modal from Solo Character Tab */}
      {isFullSheetOpen && activeChar && (
        <CharacterSheetModal
          isOpen={isFullSheetOpen}
          character={activeChar}
          onClose={() => setIsFullSheetOpen(false)}
          onSave={async (updated) => {
            await saveCharacter(updated);
            showToast(`${updated.name}'s Character Sheet saved!`);
          }}
        />
      )}

      {/* Full Admin Story Creator & Campaign Studio (Campaigns, Nodes/6-Choice Editor, NPCs, Art) */}
      {dmUnlocked && (
        <AdminStoryStudio
          isOpen={studioState.open}
          initialTab={studioState.tab}
          campaigns={allCampaigns}
          activeCampaignId={activeCampaign.id}
          mergedNpcs={mergedNpcs}
          soloAssets={soloAssets}
          onSaveCampaign={saveSoloCampaign}
          onDeleteCampaign={deleteSoloCampaign}
          onSaveNpc={saveSoloNpc}
          onDeleteNpc={deleteSoloNpc}
          onSaveAsset={saveSoloAsset}
          onDeleteAsset={deleteSoloAsset}
          onSelectActiveCampaign={(id) => {
            handleSelectCampaign(id);
          }}
          onClose={() => setStudioState((s) => ({ ...s, open: false }))}
          onToast={showToast}
        />
      )}
    </div>
  );
};
