import React, { useMemo, useState } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { useTheme } from '../context/ThemeContext';
import {
  ArenaLocation,
  ArenaLocationGroup,
  BattleFighter,
  BattleLogEntry,
  BattleMonster,
  CombatDiceRollRecord,
  CombatFloatingEvent,
  CombatStatusEffect,
  CombatStatusKind,
  CombatVfxEvent,
  EternalMilestoneCallout,
  LeagueAbilitySlot,
  Monster,
  StatScores,
} from '../types';
import { computeCharacterGearStats } from '../utils/equipmentStats';
import { buildLeagueAbilityKit, rollDiceExpression, STATUS_META } from '../utils/combatKits';
import { CANON_VILLAINS } from '../data/villainsData';
import {
  ALL_ARENA_LOCATIONS,
  DEFAULT_ARENA_LOCATION_ID,
  evaluateCharacterTerrainSynergy,
  getArenaLocationById,
} from '../data/arenaLocationsData';
import { evaluateUnlockedTitles } from '../data/masteryTitlesData';
import { advanceCharacterItemEvolutions } from '../data/itemEvolutionData';
import {
  applyEternalDeltas,
  createBossTrophy,
  getCorruptionTier,
  getDefaultCorruption,
  rollCorruptionBacklash,
  transferCharacterTrophiesToShop,
} from '../data/campaignSystemsData';
import { ArenaVisualStage } from './ArenaVisualStage';
import { ArenaDiceTray } from './ArenaDiceTray';
import { MasteryCrestBadge } from './MasteryCrestBadge';
import { BattleLogVignette, inferLogVignette } from './BattleLogVignette';
import { EternalMilestoneToastStack } from './CorruptionAndEternalsPanel';
import {
  AlertTriangle,
  Compass,
  Crosshair,
  Crown,
  Dices,
  Flame,
  Hammer,
  Heart,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Tent,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';

const getMod = (score: number) => Math.floor(((score || 10) - 10) / 2);

const getStreakInfo = (streak: number): { label: string; gold: number; xp: number; tierClass: string } | null => {
  if (streak >= 7) {
    return {
      label: 'LEGENDARY',
      gold: 600,
      xp: 300,
      tierClass: 'bg-gradient-to-r from-amber-950 via-red-950 to-amber-950 border-yellow-300 text-yellow-200 shadow-[0_0_16px_rgba(250,204,21,0.45)]',
    };
  }
  if (streak === 6) {
    return {
      label: 'GODLIKE',
      gold: 400,
      xp: 200,
      tierClass: 'bg-purple-950/90 border-fuchsia-400 text-fuchsia-200 shadow-[0_0_14px_rgba(232,121,249,0.4)]',
    };
  }
  if (streak === 5) {
    return {
      label: 'UNSTOPPABLE',
      gold: 250,
      xp: 140,
      tierClass: 'bg-rose-950/90 border-rose-400 text-rose-200 shadow-[0_0_12px_rgba(251,113,133,0.35)]',
    };
  }
  if (streak === 4) {
    return {
      label: 'RAMPAGE',
      gold: 150,
      xp: 90,
      tierClass: 'bg-red-950/90 border-red-400 text-red-200',
    };
  }
  if (streak === 3) {
    return {
      label: 'KILLING SPREE',
      gold: 75,
      xp: 50,
      tierClass: 'bg-orange-950/90 border-orange-400 text-orange-200',
    };
  }
  if (streak === 2) {
    return {
      label: 'DOUBLE STRIKE',
      gold: 25,
      xp: 25,
      tierClass: 'bg-amber-950/85 border-amber-400/80 text-amber-200',
    };
  }
  return null;
};

const getEnemyCategoryEmblem = (category: string, isBoss?: boolean) => {
  const c = (category || '').toLowerCase();
  if (isBoss) return { glyph: '👑', ring: 'border-amber-400 bg-gradient-to-br from-red-950 via-[#1f0a12] to-amber-950' };
  if (c.includes('dragon')) return { glyph: '🐉', ring: 'border-orange-500 bg-gradient-to-br from-orange-950 to-red-950' };
  if (c.includes('undead')) return { glyph: '💀', ring: 'border-emerald-400 bg-gradient-to-br from-emerald-950 to-[#061214]' };
  if (c.includes('aberration') || c.includes('void')) return { glyph: '👁️', ring: 'border-purple-400 bg-gradient-to-br from-purple-950 to-[#0d061c]' };
  if (c.includes('construct')) return { glyph: '⚙️', ring: 'border-cyan-400 bg-gradient-to-br from-cyan-950 to-[#081424]' };
  if (c.includes('humanoid')) return { glyph: '⚔️', ring: 'border-rose-400 bg-gradient-to-br from-rose-950 to-[#140812]' };
  return { glyph: '🐺', ring: 'border-red-500/80 bg-gradient-to-br from-red-950/90 to-[#0a0f1c]' };
};

const addOrRefreshStatus = (
  statuses: CombatStatusEffect[],
  kind: CombatStatusKind,
  turns: number,
  potency?: number
): CombatStatusEffect[] => {
  const existing = statuses.find((s) => s.kind === kind);
  if (existing) {
    return statuses.map((s) =>
      s.kind === kind
        ? { ...s, turnsRemaining: Math.max(s.turnsRemaining, turns), potency: potency ?? s.potency }
        : s
    );
  }
  return [...statuses, { kind, turnsRemaining: turns, potency }];
};

const FLOATING_COLOR_MAP: Record<CombatFloatingEvent['kind'], string> = {
  physical: 'text-orange-400',
  magic: 'text-purple-300',
  true: 'text-white',
  heal: 'text-emerald-400',
  shield: 'text-cyan-200',
  crit: 'text-yellow-300 text-lg sm:text-xl font-black tracking-wide',
  miss: 'text-slate-400 text-xs',
  status: 'text-amber-300 text-xs',
};

const ABILITY_TYPE_STYLE: Record<
  LeagueAbilitySlot['damageType'],
  { label: string; color: string; border: string }
> = {
  physical: { label: 'PHY', color: 'text-orange-300', border: 'border-orange-500/50' },
  magic: { label: 'MAG', color: 'text-purple-300', border: 'border-purple-500/50' },
  true: { label: 'TRUE', color: 'text-white', border: 'border-white/60' },
  heal: { label: 'HEAL', color: 'text-emerald-300', border: 'border-emerald-500/50' },
  shield: { label: 'SHIELD', color: 'text-cyan-200', border: 'border-cyan-400/60' },
};

const OUTCOME_BADGE_STYLE: Record<CombatDiceRollRecord['outcome'], string> = {
  HIT: 'bg-orange-950/85 text-orange-300 border-orange-400/70',
  MISS: 'bg-slate-900 text-slate-400 border-slate-600/70',
  CRIT: 'bg-yellow-950/90 text-yellow-200 border-yellow-400 shadow-[0_0_10px_rgba(250,204,21,0.45)]',
  SAVED: 'bg-sky-950/85 text-sky-300 border-sky-400/70',
  FAILED: 'bg-purple-950/85 text-fuchsia-300 border-fuchsia-400/70',
  HEAL: 'bg-emerald-950/85 text-emerald-300 border-emerald-400/70',
  SHIELD: 'bg-cyan-950/85 text-cyan-200 border-cyan-400/70',
  ROLL: 'bg-[#091428] text-[#0ac8b9] border-[#0ac8b9]/60',
};

const CombatCardVfxOverlay: React.FC<{ events: CombatVfxEvent[]; disabled: boolean }> = ({
  events,
  disabled,
}) => {
  if (disabled || events.length === 0) return null;
  const latest = events[events.length - 1];

  if (latest.kind === 'shield') {
    return (
      <div
        key={latest.id}
        className="vfx-shield-shimmer pointer-events-none absolute inset-0 z-20 rounded border-2 border-cyan-300/90 bg-gradient-to-tr from-cyan-400/15 via-white/25 to-sky-400/15"
        aria-hidden="true"
      />
    );
  }

  if (latest.kind === 'heal') {
    return (
      <div
        key={latest.id}
        className="vfx-spell-burst pointer-events-none absolute inset-0 z-20 rounded bg-radial from-emerald-400/35 via-emerald-500/10 to-transparent flex items-center justify-center"
        aria-hidden="true"
      >
        <div className="w-20 h-20 rounded-full border-2 border-emerald-300/80 shadow-[0_0_24px_rgba(52,211,153,0.7)]" />
      </div>
    );
  }

  if (latest.kind === 'magic' || latest.kind === 'true') {
    const isTrue = latest.kind === 'true';
    return (
      <div
        key={latest.id}
        className="vfx-spell-burst pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden rounded"
        aria-hidden="true"
      >
        <svg viewBox="0 0 120 120" className="w-36 h-36 opacity-90">
          <circle
            cx="60"
            cy="60"
            r="26"
            fill="none"
            stroke={isTrue ? '#ffffff' : '#c084fc'}
            strokeWidth="4"
          />
          <circle
            cx="60"
            cy="60"
            r="44"
            fill="none"
            stroke={isTrue ? '#fef08a' : '#22d3ee'}
            strokeWidth="2.5"
            strokeDasharray="10 6"
          />
          <polygon
            points="60,12 72,48 108,60 72,72 60,108 48,72 12,60 48,48"
            fill={isTrue ? 'rgba(255,255,255,0.45)' : 'rgba(192,132,252,0.35)'}
          />
        </svg>
      </div>
    );
  }

  if (latest.kind === 'physical' || latest.kind === 'crit') {
    const isCrit = latest.kind === 'crit';
    return (
      <div
        key={latest.id}
        className="vfx-slash-burst pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden rounded"
        aria-hidden="true"
      >
        <svg viewBox="0 0 140 80" className="w-full h-full">
          <path
            d="M 14 68 Q 70 30 126 10"
            fill="none"
            stroke={isCrit ? '#facc15' : '#fb923c'}
            strokeWidth={isCrit ? '8' : '5'}
            strokeLinecap="round"
          />
          <path
            d="M 24 72 Q 76 38 130 22"
            fill="none"
            stroke="#ffffff"
            strokeWidth={isCrit ? '3.5' : '2'}
            strokeLinecap="round"
          />
          {isCrit && (
            <path
              d="M 18 18 Q 70 42 122 66"
              fill="none"
              stroke="#fb7185"
              strokeWidth="4"
              strokeLinecap="round"
            />
          )}
        </svg>
      </div>
    );
  }

  return null;
};

export const BattleTab: React.FC = () => {
  const {
    characters,
    monsters,
    spells,
    campaign,
    saveCampaign,
    battle,
    setBattleState,
    saveCharacter,
    awardBattlePassXp,
    setActiveSection,
    triggerBurst,
    triggerUiFlash,
    itemImages,
    showToast,
  } = useCampaign();
  const { vfxDisabled } = useTheme();
  const [eternalCallouts, setEternalCallouts] = useState<EternalMilestoneCallout[]>([]);

  const pushEternalCallouts = (callouts: EternalMilestoneCallout[]) => {
    if (!callouts || callouts.length === 0) return;
    setEternalCallouts((prev) => [...callouts, ...prev].slice(0, 4));
    callouts.forEach((c) => {
      setTimeout(() => {
        setEternalCallouts((prev) => prev.filter((item) => item.id !== c.id));
      }, 6500);
    });
  };

  const recordCharacterEternals = (
    charId: string,
    deltas: {
      damageAbsorbed?: number;
      nat1sSurvived?: number;
      biggestOverkill?: number;
      tavernGoldSpent?: number;
      totalDamageDealt?: number;
      spellsChanneled?: number;
      criticalStrikes?: number;
      closeCalls?: number;
    }
  ) => {
    const liveChar = characters.find((c) => c.id === charId);
    if (!liveChar) return;
    const { updatedChar, callouts } = applyEternalDeltas(liveChar, deltas);
    void saveCharacter(updatedChar);
    if (callouts.length > 0) {
      pushEternalCallouts(callouts);
      triggerUiFlash('levelup', `ETERNAL MILESTONE: ${callouts[0].eternalLabel}`);
    }
  };

  const activeTrophyBuffs = useMemo(
    () => (campaign.partyTrophies || []).filter((t) => t.buffActive && t.status === 'claimed'),
    [campaign.partyTrophies]
  );

  // Setup state
  const [setupSubTab, setSetupSubTab] = useState<'encounter' | 'location'>('encounter');
  const [selectedCharIds, setSelectedCharIds] = useState<string[]>(() =>
    characters.slice(0, 4).map((c) => c.id)
  );
  const [setupEnemies, setSetupEnemies] = useState<Monster[]>([]);
  const [monsterPickId, setMonsterPickId] = useState<string>('');
  const [villainPickId, setVillainPickId] = useState<string>('');

  // Arena Location Selector state
  const [selectedLocationId, setSelectedLocationId] = useState<string>(DEFAULT_ARENA_LOCATION_ID);
  const [locationGroupFilter, setLocationGroupFilter] = useState<ArenaLocationGroup>('open_world');
  const [locationSearch, setLocationSearch] = useState<string>('');
  const [showLocationDrawerInCombat, setShowLocationDrawerInCombat] = useState<boolean>(false);

  // Combat UI & VFX state
  const [focusedMonsterId, setFocusedMonsterId] = useState<string>('');
  const [focusedAllyId, setFocusedAllyId] = useState<string>('');
  const [selectedSpellId, setSelectedSpellId] = useState<string>('');
  const [floatingEvents, setFloatingEvents] = useState<CombatFloatingEvent[]>([]);
  const [vfxEvents, setVfxEvents] = useState<CombatVfxEvent[]>([]);
  const [recoilingIds, setRecoilingIds] = useState<Record<string, boolean>>({});
  const [arenaShaking, setArenaShaking] = useState<boolean>(false);

  const allVillains = useMemo(
    () => [...(campaign?.customVillains || []), ...CANON_VILLAINS],
    [campaign?.customVillains]
  );

  const selectedLocation: ArenaLocation = useMemo(
    () => getArenaLocationById(battle?.arenaLocationId || selectedLocationId),
    [battle?.arenaLocationId, selectedLocationId]
  );

  const filteredLocations = useMemo(() => {
    const q = locationSearch.trim().toLowerCase();
    return ALL_ARENA_LOCATIONS.filter((loc) => {
      if (q) {
        return (
          loc.name.toLowerCase().includes(q) ||
          loc.regionTag.toLowerCase().includes(q) ||
          loc.subtitle.toLowerCase().includes(q) ||
          loc.synergyPerkName.toLowerCase().includes(q)
        );
      }
      return loc.group === locationGroupFilter;
    });
  }, [locationGroupFilter, locationSearch]);

  const stagedChampions = useMemo(
    () =>
      selectedCharIds.length > 0
        ? characters.filter((c) => selectedCharIds.includes(c.id))
        : characters.slice(0, 4),
    [characters, selectedCharIds]
  );

  const setupSynergyPreview = useMemo(() => {
    const loc = getArenaLocationById(selectedLocationId);
    return stagedChampions.map((c) => ({
      char: c,
      eval: evaluateCharacterTerrainSynergy(c, loc),
    }));
  }, [stagedChampions, selectedLocationId]);

  const pushFloatingEvent = (
    targetId: string,
    text: string,
    kind: CombatFloatingEvent['kind']
  ) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const ev: CombatFloatingEvent = { id, targetId, text, kind, createdAt: Date.now() };
    setFloatingEvents((prev) => [...prev.slice(-16), ev]);
    setTimeout(() => {
      setFloatingEvents((prev) => prev.filter((e) => e.id !== id));
    }, 1350);
  };

  const triggerTargetVfx = (
    targetId: string,
    kind: CombatVfxEvent['kind'],
    opts?: { shakeArena?: boolean; recoil?: boolean }
  ) => {
    if (vfxDisabled) return;
    const id = `vfx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setVfxEvents((prev) => [...prev.slice(-12), { id, targetId, kind, createdAt: Date.now() }]);
    setTimeout(() => {
      setVfxEvents((prev) => prev.filter((e) => e.id !== id));
    }, 620);

    if (opts?.recoil) {
      setRecoilingIds((prev) => ({ ...prev, [targetId]: true }));
      setTimeout(() => {
        setRecoilingIds((prev) => {
          const copy = { ...prev };
          delete copy[targetId];
          return copy;
        });
      }, 360);
    }

    if (opts?.shakeArena) {
      setArenaShaking(false);
      requestAnimationFrame(() => {
        setArenaShaking(true);
        setTimeout(() => setArenaShaking(false), 480);
      });
    }
  };

  const makeDiceRecord = (
    partial: Omit<CombatDiceRollRecord, 'id' | 'timestamp'>
  ): CombatDiceRollRecord => ({
    ...partial,
    id: `roll-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
  });

  // Persist Mastery milestones, Ornn Masterwork stacks, and Shutdown Bounty Gold Gears directly to Firestore
  const recordCharacterCombatProgress = (
    charId: string,
    opts: {
      crits?: number;
      kills?: number;
      bossKills?: number;
      battlesWon?: number;
      shutdowns?: number;
      bountyGold?: number;
      bountySource?: string;
      evolutionEvent?: 'crit' | 'attack' | 'spell' | 'round' | 'kill';
      arenaName?: string;
    }
  ) => {
    const baseChar = characters.find((c) => c.id === charId);
    if (!baseChar) return null;

    let workingChar = { ...baseChar };
    let forgedItems: Array<{ baseName: string; masterworkName: string; passive: string }> = [];

    if (opts.evolutionEvent) {
      const evo = advanceCharacterItemEvolutions(workingChar, opts.evolutionEvent, 1);
      workingChar = evo.updatedChar;
      forgedItems = evo.newlyMasterworked;
    }

    const evalBefore = evaluateUnlockedTitles(workingChar, campaign);
    const regions = new Set<string>(evalBefore.stats.regionsVisited);
    if (opts.arenaName) regions.add(opts.arenaName);

    const nextMastery = {
      ...evalBefore.stats,
      totalCrits: evalBefore.stats.totalCrits + (opts.crits || 0),
      enemiesSlain: evalBefore.stats.enemiesSlain + (opts.kills || 0),
      bossesSlain: evalBefore.stats.bossesSlain + (opts.bossKills || 0),
      battlesWon: evalBefore.stats.battlesWon + (opts.battlesWon || 0),
      shutdownsClaimed: evalBefore.stats.shutdownsClaimed + (opts.shutdowns || 0),
      regionsVisited: Array.from(regions),
    };

    workingChar = {
      ...workingChar,
      mastery: nextMastery,
    };

    if (opts.bountyGold && opts.bountyGold > 0) {
      const prevGold = workingChar.wallet?.goldGears || 0;
      workingChar = {
        ...workingChar,
        wallet: {
          ...workingChar.wallet,
          goldGears: prevGold + opts.bountyGold,
          silverSerpents: workingChar.wallet?.silverSerpents || 0,
          bronzeCogs: workingChar.wallet?.bronzeCogs || 0,
          hexCrystals: workingChar.wallet?.hexCrystals || 0,
          noxianMarks: workingChar.wallet?.noxianMarks || 0,
        },
        ledger: [
          {
            id: `bounty-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            currency: 'goldGears',
            amount: opts.bountyGold,
            direction: 'earn' as const,
            note: `Shutdown Bounty: ${opts.bountySource || 'Arena'} (+${opts.bountyGold} GG)`,
            date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          },
          ...(workingChar.ledger || []),
        ].slice(0, 60),
      };
    }

    const evalAfter = evaluateUnlockedTitles(workingChar, campaign);
    workingChar = {
      ...workingChar,
      mastery: evalAfter.stats,
      unlockedTitles: Array.from(evalAfter.unlockedIds),
    };

    void saveCharacter(workingChar);

    if (forgedItems.length > 0) {
      showToast(`🔥 ORNN MASTERWORK FORGED: ${forgedItems[0].masterworkName}!`);
      triggerUiFlash('levelup', `ORNN MASTERWORK: ${forgedItems[0].masterworkName}`);
    }

    return { forgedItems, masteryLevel: evalAfter.mastery.level, updatedChar: workingChar };
  };

  // Interactive Dice Tray Roll handler inside the Battle Arena HUD
  const handleManualTrayRoll = (res: {
    sides: number;
    value: number;
    modifier: number;
    total: number;
    isCrit: boolean;
    isFumble: boolean;
  }) => {
    if (!battle) return;
    const actorName = activeFighter?.name || battle.party[0]?.name || 'Champion';
    const rec = makeDiceRecord({
      actorSide: 'player',
      actorName,
      actionName: `Arena Tray d${res.sides}`,
      d20: res.value,
      modifier: res.modifier,
      total: res.total,
      outcome: res.isCrit ? 'CRIT' : 'ROLL',
      damageSummary: `d${res.sides}(${res.value})${res.modifier >= 0 ? `+${res.modifier}` : res.modifier} = ${res.total}`,
    });
    triggerUiFlash(res.isCrit ? 'crit' : 'dice', res.isCrit ? `NATURAL ${res.sides}!` : undefined);
    const trayEntry: BattleLogEntry = {
      type: res.isCrit ? 'crit' : 'system',
      vignette: res.isCrit ? 'crit' : 'system',
      text: `🎲 ${actorName} rolled Runeterran d${res.sides} on the Arena Tray: (${res.value})${res.modifier >= 0 ? `+${res.modifier}` : res.modifier} = ${res.total}${res.isCrit ? ' — CRITICAL!' : res.isFumble ? ' — FUMBLE!' : ''}`,
    };
    setBattleState({
      ...battle,
      diceRolls: [rec, ...(battle.diceRolls || [])].slice(0, 30),
      log: [trayEntry, ...battle.log].slice(0, 90),
    });
  };

  // Toggle champion in setup
  const toggleSetupChar = (id: string) => {
    setSelectedCharIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAddMonsterToSetup = () => {
    const m = monsters.find((x) => x.id === monsterPickId) || monsters[0];
    if (!m) return;
    setSetupEnemies((prev) => [...prev, m]);
  };

  const handleAddVillainToSetup = () => {
    const v = allVillains.find((x) => x.id === villainPickId) || allVillains[0];
    if (!v) return;
    const villainMonster: Monster = {
      id: `vil_${v.id}_${Date.now()}`,
      name: `${v.name}, ${v.epithet}`,
      category: 'Humanoid',
      hp: Math.max(60, v.hp || 120),
      ac: v.ac || 16,
      speed: v.speed || '35 ft',
      attack: v.abilities?.[0]?.mechanics || '+7 to hit, 2d8+4',
      traits: v.powersSummary || v.summary,
      desc: v.summary,
    };
    setSetupEnemies((prev) => [...prev, villainMonster]);
  };

  const loadEncounterPreset = (preset: 'jungle' | 'mist' | 'baron') => {
    const pickByName = (needle: string, fallbackIdx: number) =>
      monsters.find((m) => m.name.toLowerCase().includes(needle)) || monsters[fallbackIdx] || monsters[0];
    if (preset === 'jungle') {
      setSetupEnemies([
        pickByName('raptor', 0),
        pickByName('murk', 1),
        pickByName('gromp', 2),
      ].filter(Boolean));
      setSelectedLocationId('env_enchanted_forest');
    } else if (preset === 'mist') {
      setSetupEnemies([
        pickByName('mistwraith', 3),
        pickByName('mistwraith', 3),
        pickByName('vilemaw', 4),
      ].filter(Boolean));
      setSelectedLocationId('wicked_shadow_isles');
    } else {
      setSetupEnemies([
        pickByName('voidling', 2),
        pickByName('baron', 5),
      ].filter(Boolean));
      setSelectedLocationId('wicked_void_rifts');
    }
    showToast('Runeterra encounter & matching battlefield loaded!');
  };

  const handleStartBattle = (e: React.MouseEvent) => {
    const activeChars = stagedChampions;
    if (activeChars.length === 0) {
      showToast('Create at least one champion in the Characters tab first!');
      return;
    }

    const enemiesToSpawn =
      setupEnemies.length > 0
        ? setupEnemies
        : [monsters[0], monsters[1]].filter(Boolean);

    if (enemiesToSpawn.length === 0) {
      showToast('Add at least one enemy or Runeterra boss to begin combat.');
      return;
    }

    const arenaLoc = getArenaLocationById(selectedLocationId);
    const introLogs: BattleLogEntry[] = [];

    const party: BattleFighter[] = activeChars.map((c) => {
      const gear = computeCharacterGearStats(c);
      const synergy = evaluateCharacterTerrainSynergy(c, arenaLoc);
      const b = synergy.bonuses || {};

      // Wicked Lands Noxian Pit gives +1 ATK / -1 AC to non-immune gladiators
      const noxianPenaltyAc =
        arenaLoc.hazard?.effectCode === 'noxian_pit' && synergy.hazardApplies ? -1 : 0;
      const noxianBonusAtk =
        arenaLoc.hazard?.effectCode === 'noxian_pit' && synergy.hazardApplies ? 1 : 0;

      const dexMod = getMod(c.stats?.dex || 10);
      const restBuff = c.activeRestBuff;
      const hasWatchAdv = Boolean(restBuff?.initiativeAdvantage);
      const rollA = 1 + Math.floor(Math.random() * 20);
      const rollB = 1 + Math.floor(Math.random() * 20);
      const initD20 = hasWatchAdv ? Math.max(rollA, rollB) : rollA;
      const init = initD20 + dexMod;

      const defaultWeapon =
        c.equippedWeapons?.[0] || {
          name: 'Hextech Sideblade',
          damageDice: '1d8',
          damageType: 'slashing',
          keyAbility: 'str' as const,
          finesse: true,
          proficient: true,
        };
      const maxHp = Math.max(10, gear.effectiveMaxHp);
      const curHp = Math.min(maxHp, Math.max(1, (c.hp || c.maxHp || 12) + gear.bonusHp));
      const maxMana = Math.max(12, gear.effectiveMaxMana || 16 + (c.level || 1) * 4);
      const curMana = Math.min(maxMana, c.mana > 0 ? c.mana + gear.bonusMana : maxMana);
      const trophyShieldBonus = activeTrophyBuffs.length * 4;
      const trophyAtkBonus = activeTrophyBuffs.length;
      const openingShield = (b.openingShield || 0) + (restBuff?.bonusTempHp || 0) + trophyShieldBonus;
      const sharpenAtk = restBuff?.attackDamageBonus || 0;
      const masterworkAtk = defaultWeapon.masterworkBonusAttack || 0;
      const { mastery } = evaluateUnlockedTitles(c, campaign);

      if (synergy.hasSynergy) {
        introLogs.push({
          type: 'shield',
          vignette: 'shield',
          text: `🧭 Terrain Synergy Active: ${c.name} gains [${synergy.perkName}] (${synergy.perkSummary}) at ${arenaLoc.name}!`,
        });
      }

      if (restBuff) {
        introLogs.push({
          type: 'heal',
          vignette: restBuff.bonusTempHp ? 'shield' : 'system',
          text: `⛺ Camp Buff Active: ${c.name} enters with [${restBuff.name}] (${restBuff.summary})${hasWatchAdv ? ` — Initiative Advantage rolled (${rollA}/${rollB} → ${initD20})!` : ''}`,
        });
      }

      return {
        id: c.id,
        name: c.name,
        className: c.className || 'Runeterra Champion',
        portrait: c.portrait,
        hp: curHp,
        maxHp,
        shield: openingShield,
        ac: Math.max(8, gear.effectiveAc + (b.acBonus || 0) + noxianPenaltyAc),
        magicResist: gear.magicResist + (b.mrBonus || 0),
        abilityPower: gear.abilityPower + (b.apBonus || 0),
        attackBonus: gear.attackBonus + (b.attackBonus || 0) + noxianBonusAtk + sharpenAtk + masterworkAtk + trophyAtkBonus,
        speed: gear.effectiveSpeed + (b.speedBonus || 0),
        critRange: Math.min(gear.critRange, b.critMin || 20, defaultWeapon.isMasterwork ? 19 : 20),
        stats: c.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        level: c.level || 1,
        weapon: defaultWeapon,
        mana: curMana,
        maxMana,
        initiative: init,
        down: false,
        deathSaves: { successes: 0, failures: 0 },
        statuses: openingShield > 0 ? [{ kind: 'Shielded', turnsRemaining: 2 }] : [],
        abilities: buildLeagueAbilityKit(c.className, c.level || 1),
        mantraReady: true,
        mantraActive: false,
        activeEffects: gear.itemEffects.slice(0, 4).map((ef) =>
          ef.tags.length > 0 ? `${ef.itemName} (${ef.tags[0]})` : ef.itemName
        ),
        terrainPerkName: synergy.perkName,
        terrainPerkSummary: synergy.perkSummary,
        terrainMatchedReason: synergy.matchedReason,
        terrainHazardImmune: synergy.hazardImmune,
        terrainHazardApplies: synergy.hazardApplies,
        masteryLevel: mastery.level,
        equippedTitle: c.equippedTitle || '',
        raceTag: c.race || 'Runeterra',
        killStreak: 0,
        bountyGold: 0,
        bountyBpXp: 0,
        restDamageBonus: sharpenAtk,
        restBuffLabel: restBuff?.name,
      };
    });

    const battleMonsters: BattleMonster[] = enemiesToSpawn.map((m, idx) => {
      const init = 1 + Math.floor(Math.random() * 20) + 1;
      const maxHp = Math.max(12, m.hp || 25);
      const isBoss = maxHp >= 90 || m.name.includes(',');
      const matchedVillain = allVillains.find(
        (v) =>
          m.id.includes(`vil_${v.id}_`) ||
          m.name.toLowerCase().startsWith(v.name.toLowerCase())
      );
      const villainImg = matchedVillain
        ? (itemImages?.[`villain:${matchedVillain.id}`] ||
            campaign?.villainImages?.[matchedVillain.id] ||
            matchedVillain.portraitImage)
        : undefined;
      // Bosses begin with a live Notoriety Bounty (Streak 2) so players can claim Shutdowns on Raid Bosses
      const initStreak = isBoss ? 2 : 0;
      const initBounty = getStreakInfo(initStreak);

      return {
        id: `mon-${idx}-${Date.now()}`,
        name:
          enemiesToSpawn.filter((x) => x.name === m.name).length > 1
            ? `${m.name} #${idx + 1}`
            : m.name,
        hp: maxHp,
        maxHp,
        shield: 0,
        ac: m.ac || 13,
        magicResist: m.category === 'Dragon' || m.category === 'Aberration' ? 40 : 25,
        mana: 100,
        maxMana: 100,
        attackStr: m.attack || '+4 to hit, 1d8+2',
        category: m.category || 'Beast',
        initiative: init,
        down: false,
        statuses: [],
        ultCooldown: 2,
        portrait: villainImg,
        isBoss,
        killStreak: initStreak,
        bountyGold: initBounty?.gold || 0,
        bountyBpXp: initBounty?.xp || 0,
        bountyTier: initBounty?.label,
      };
    });

    const turnOrder = [
      ...party.map((p, idx) => ({ type: 'party' as const, idx, initiative: p.initiative })),
      ...battleMonsters.map((m, idx) => ({ type: 'monster' as const, idx, initiative: m.initiative })),
    ].sort((a, b) => b.initiative - a.initiative);

    if (activeTrophyBuffs.length > 0) {
      introLogs.unshift({
        type: 'shield',
        vignette: 'shield',
        text: `🏆 Party Trophy Buffs Active (${activeTrophyBuffs.map((t) => t.buffName).join(', ')}): +${activeTrophyBuffs.length * 4} Opening Shield & +${activeTrophyBuffs.length} Attack Bonus for all champions!`,
      });
    }

    if (arenaLoc.hazard) {
      introLogs.unshift({
        type: 'death',
        text: `⚠️ HIGH-RANK WICKED LAND HAZARD: ${arenaLoc.hazard.name} — ${arenaLoc.hazard.summary}`,
      });
    }

    introLogs.unshift({
      type: 'system',
      text: `⚔️ Runeterra Combat Initiated at ${arenaLoc.icon} ${arenaLoc.name}! Initiative rolled for ${party.length} champion(s) vs ${battleMonsters.length} foe(s).`,
    });

    setFocusedMonsterId(battleMonsters[0]?.id || '');
    setFocusedAllyId(party[0]?.id || '');

    setBattleState({
      phase: 'active',
      round: 1,
      turnIndex: 0,
      turnOrder,
      party,
      monsters: battleMonsters,
      log: introLogs,
      arenaLocationId: arenaLoc.id,
      diceRolls: [],
      battlePassXpEarned: 0,
    });

    triggerBurst(e.clientX, e.clientY, { count: 16, colors: ['#0ac8b9', '#c89b3c', '#facc15'] });
    triggerUiFlash('dice');
  };

  // Helper: Apply damage respecting White Shield first, then HP
  const applyDamageToEntity = <
    T extends { hp: number; maxHp: number; shield: number; down: boolean; statuses: CombatStatusEffect[] }
  >(
    entity: T,
    rawDmg: number,
    damageType: 'physical' | 'magic' | 'true',
    magicResist = 25
  ): { updated: T; dealtToHp: number; absorbedByShield: number; finalDamage: number } => {
    let finalDamage = rawDmg;
    if (damageType === 'magic' && magicResist > 25) {
      const mitigationPct = Math.min(0.35, (magicResist - 25) / 140);
      finalDamage = Math.max(1, Math.round(rawDmg * (1 - mitigationPct)));
    }

    let remaining = finalDamage;
    let absorbedByShield = 0;
    let nextShield = entity.shield || 0;

    if (nextShield > 0) {
      absorbedByShield = Math.min(nextShield, remaining);
      nextShield -= absorbedByShield;
      remaining -= absorbedByShield;
    }

    const nextHp = Math.max(0, entity.hp - remaining);
    const nextStatuses =
      nextShield <= 0
        ? entity.statuses.filter((s) => s.kind !== 'Shielded')
        : entity.statuses;

    return {
      updated: {
        ...entity,
        hp: nextHp,
        shield: nextShield,
        down: nextHp <= 0,
        statuses: nextStatuses,
      },
      dealtToHp: remaining,
      absorbedByShield,
      finalDamage,
    };
  };

  // Advance Turn (handles Kill Streaks, Shutdown Bounties, Mastery Milestones, Ornn Masterwork Evolution & Battle Pass XP)
  const advanceTurn = (
    nextParty: BattleFighter[],
    nextMonsters: BattleMonster[],
    newLogs: BattleLogEntry[],
    newRolls: CombatDiceRollRecord[] = [],
    actionMeta?: {
      actorSide: 'player' | 'enemy';
      actorId: string;
      actorName: string;
      isCrit?: boolean;
      evolutionEvent?: 'crit' | 'attack' | 'spell' | 'round' | 'kill';
    }
  ) => {
    if (!battle) return;

    const arenaLoc = getArenaLocationById(battle.arenaLocationId);
    const mergedRolls = [...newRolls, ...(battle.diceRolls || [])].slice(0, 30);

    // Check newly defeated monsters -> Kill Streaks, Shutdown Bounties, Boss Trophies, Mastery & Battle Pass XP!
    let newlyEarnedXp = 0;
    const slainNames: string[] = [];
    let killsThisTurn = 0;
    let bossKillsThisTurn = 0;
    let shutdownsClaimedThisTurn = 0;
    let shutdownGoldTotal = 0;
    let updatedPartyTrophies = [...(campaign.partyTrophies || [])];
    let trophiesMutated = false;

    nextMonsters.forEach((m, idx) => {
      const prevMon = battle.monsters[idx];
      if (prevMon && !prevMon.down && m.down) {
        const isBoss = Boolean(m.isBoss) || m.maxHp >= 90 || m.name.includes(',');
        const xpGain = isBoss ? 120 : 45;
        newlyEarnedXp += xpGain;
        killsThisTurn += 1;
        if (isBoss) {
          bossKillsThisTurn += 1;
          // Auto-create a Boss Trophy attributed to the slayer & display on their Character Sheet!
          const slayerId =
            actionMeta?.actorSide === 'player'
              ? actionMeta.actorId
              : nextParty.find((p) => !p.down)?.id || nextParty[0]?.id || 'party';
          const slayerName =
            actionMeta?.actorSide === 'player'
              ? actionMeta.actorName
              : nextParty.find((p) => !p.down)?.name || nextParty[0]?.name || 'The Party';
          const bossTrophy = createBossTrophy(m.name, { id: slayerId, name: slayerName });
          updatedPartyTrophies = [bossTrophy, ...updatedPartyTrophies];
          trophiesMutated = true;
          pushFloatingEvent(m.id, `🏆 TROPHY EARNED!`, 'crit');
          newLogs.unshift({
            type: 'crit',
            vignette: 'shutdown',
            text: `🏆 BOSS TROPHY CLAIMED! ${slayerName} slew ${m.name} and claimed [${bossTrophy.name}] — now displayed on their Character Sheet & logged in the Party Trophy Room!`,
          });
        }
        slainNames.push(`${m.name.split(',')[0]} (+${xpGain} Pass XP)`);

        // Pay out Shutdown Bounty if enemy had an active Kill Streak / Notoriety Bounty!
        if ((prevMon.bountyGold || 0) > 0 || (prevMon.bountyBpXp || 0) > 0) {
          const bGold = prevMon.bountyGold || 50;
          const bXp = prevMon.bountyBpXp || 40;
          shutdownsClaimedThisTurn += 1;
          shutdownGoldTotal += bGold;
          newlyEarnedXp += bXp;
          const killerName = actionMeta?.actorName || 'The Party';
          pushFloatingEvent(m.id, `SHUTDOWN! +${bGold} GG`, 'crit');
          triggerUiFlash('crit', `SHUTDOWN BOUNTY! +${bGold} GG · +${bXp} XP`);
          newLogs.unshift({
            type: 'crit',
            vignette: 'shutdown',
            text: `💰 SHUTDOWN BOUNTY! ${killerName} dropped ${m.name.split(',')[0]} and claimed +${bGold} Gold Gears & +${bXp} Season 1 Pass XP!`,
          });
        }
        nextMonsters[idx] = {
          ...m,
          killStreak: 0,
          bountyGold: 0,
          bountyBpXp: 0,
          bountyTier: undefined,
        };
      }
    });

    // Advance acting champion's Kill Streak if they scored kills!
    if (actionMeta?.actorSide === 'player' && killsThisTurn > 0) {
      const pIdx = nextParty.findIndex((p) => p.id === actionMeta.actorId);
      if (pIdx >= 0) {
        const nextStreak = (nextParty[pIdx].killStreak || 0) + killsThisTurn;
        const streakInfo = getStreakInfo(nextStreak);
        nextParty[pIdx] = {
          ...nextParty[pIdx],
          killStreak: nextStreak,
          bountyGold: streakInfo?.gold || 0,
          bountyBpXp: streakInfo?.xp || 0,
          bountyTier: streakInfo?.label,
        };
        if (streakInfo) {
          pushFloatingEvent(nextParty[pIdx].id, `${streakInfo.label}! 🔥`, 'crit');
          newLogs.unshift({
            type: 'crit',
            vignette: 'streak',
            text: `🔥 ${nextParty[pIdx].name} is on a ${streakInfo.label} (${nextStreak} kills)! Shutdown Bounty set: ${streakInfo.gold} GG / +${streakInfo.xp} XP.`,
          });
        }
      }
    }

    // Check newly downed champions -> advance Enemy Kill Streak & Transfer Fallen Hero Trophies to Shop!
    let partyDownsThisTurn = 0;
    nextParty.forEach((p, idx) => {
      const prevP = battle.party[idx];
      if (prevP && !prevP.down && p.down) {
        partyDownsThisTurn += 1;
        if ((prevP.bountyGold || 0) > 0) {
          newLogs.unshift({
            type: 'death',
            vignette: 'shutdown',
            text: `☠️ SHUTDOWN! ${actionMeta?.actorName || 'The enemy'} ended ${p.name}'s ${prevP.killStreak || 2}-kill streak!`,
          });
        }

        // If the fallen champion owned any Boss Trophies, move them to the Shop with original slayer intact!
        const fallenChar = characters.find((c) => c.id === p.id);
        if (fallenChar) {
          const transfer = transferCharacterTrophiesToShop(updatedPartyTrophies, fallenChar);
          if (transfer.movedCount > 0) {
            updatedPartyTrophies = transfer.nextTrophies;
            trophiesMutated = true;
            void saveCharacter({ ...fallenChar, hp: 0, isFallen: true });
            newLogs.unshift({
              type: 'death',
              vignette: 'death',
              text: `🕯️ FALLEN HERO RELICS: ${p.name} has fallen! Their ${transfer.movedCount} boss ${transfer.movedCount === 1 ? 'trophy has' : 'trophies have'} been sent to the Fallen Relics Shop for anyone to buy — permanently engraved with who slayed each beast.`,
            });
          }
        }

        nextParty[idx] = {
          ...p,
          killStreak: 0,
          bountyGold: 0,
          bountyBpXp: 0,
          bountyTier: undefined,
        };
      }
    });

    if (trophiesMutated) {
      void saveCampaign({ ...campaign, partyTrophies: updatedPartyTrophies });
    }

    if (actionMeta?.actorSide === 'enemy' && (partyDownsThisTurn > 0 || actionMeta.isCrit)) {
      const mIdx = nextMonsters.findIndex((m) => m.id === actionMeta.actorId);
      if (mIdx >= 0 && !nextMonsters[mIdx].down) {
        const nextStreak = (nextMonsters[mIdx].killStreak || 0) + Math.max(1, partyDownsThisTurn);
        const streakInfo = getStreakInfo(nextStreak);
        nextMonsters[mIdx] = {
          ...nextMonsters[mIdx],
          killStreak: nextStreak,
          bountyGold: streakInfo?.gold || 0,
          bountyBpXp: streakInfo?.xp || 0,
          bountyTier: streakInfo?.label,
        };
        if (streakInfo) {
          pushFloatingEvent(nextMonsters[mIdx].id, `${streakInfo.label}! ☠️`, 'crit');
          newLogs.unshift({
            type: 'death',
            vignette: 'streak',
            text: `☠️ ${nextMonsters[mIdx].name.split(',')[0]} reached ${streakInfo.label}! Live Shutdown Bounty: ${streakInfo.gold} GG · +${streakInfo.xp} Pass XP!`,
          });
        }
      }
    }

    // Persist Champion Mastery milestones, Ornn Masterwork stacks & Shutdown Gold Gears
    if (
      actionMeta?.actorSide === 'player' &&
      (actionMeta.isCrit || killsThisTurn > 0 || shutdownsClaimedThisTurn > 0 || actionMeta.evolutionEvent)
    ) {
      const progressRes = recordCharacterCombatProgress(actionMeta.actorId, {
        crits: actionMeta.isCrit ? 1 : 0,
        kills: killsThisTurn,
        bossKills: bossKillsThisTurn,
        shutdowns: shutdownsClaimedThisTurn,
        bountyGold: shutdownGoldTotal,
        bountySource: slainNames[0] || arenaLoc.name,
        evolutionEvent: actionMeta.isCrit ? 'crit' : actionMeta.evolutionEvent,
        arenaName: arenaLoc.name,
      });
      if (progressRes?.forgedItems?.length) {
        progressRes.forgedItems.forEach((f) => {
          newLogs.unshift({
            type: 'crit',
            vignette: 'masterwork',
            text: `⚒️ ORNN MASTERWORK FORGED! ${actionMeta.actorName}'s ${f.baseName} evolved into ${f.masterworkName} — ${f.passive}`,
          });
        });
        // Update live fighter weapon stats right away if forged!
        const pIdx = nextParty.findIndex((p) => p.id === actionMeta.actorId);
        if (pIdx >= 0 && progressRes.updatedChar.equippedWeapons?.[0]) {
          nextParty[pIdx] = {
            ...nextParty[pIdx],
            weapon: progressRes.updatedChar.equippedWeapons[0],
            attackBonus: nextParty[pIdx].attackBonus + (progressRes.updatedChar.equippedWeapons[0].masterworkBonusAttack || 2),
            masteryLevel: progressRes.masteryLevel,
          };
        }
      }
    }

    const allMonstersDown = nextMonsters.every((m) => m.down);
    const allPartyDown = nextParty.every((p) => p.down);

    if (allMonstersDown || allPartyDown) {
      const winner = allMonstersDown ? 'party' : 'mon';
      const victoryBonusXp = winner === 'party' ? 75 : 0;
      const totalThisTurnXp = newlyEarnedXp + victoryBonusXp;
      const cumulativeXp = (battle.battlePassXpEarned || 0) + totalThisTurnXp;

      if (totalThisTurnXp > 0) {
        awardBattlePassXp(
          totalThisTurnXp,
          winner === 'party'
            ? `Arena Victory at ${arenaLoc.name}${slainNames.length ? ` · ${slainNames.join(', ')}` : ''}`
            : `Defeated ${slainNames.join(', ')}`
        );
      }

      if (winner === 'party') {
        triggerUiFlash('levelup', `VICTORY! +${cumulativeXp} PASS XP`);
        // Record Arena Victory toward every participating Champion's Mastery Crest!
        nextParty.forEach((f) => {
          recordCharacterCombatProgress(f.id, {
            battlesWon: 1,
            arenaName: arenaLoc.name,
          });
        });
      }

      const endLogs: BattleLogEntry[] = [
        ...newLogs,
        ...(totalThisTurnXp > 0
          ? [
              {
                type: 'crit' as const,
                vignette: 'shutdown' as const,
                text: `🏆 Season 1 Battle Pass: Earned +${totalThisTurnXp} Pass XP (Total this battle: +${cumulativeXp} XP)!`,
              },
            ]
          : []),
        {
          type: (winner === 'party' ? 'crit' : 'death') as BattleLogEntry['type'],
          vignette: winner === 'party' ? 'crit' : 'death',
          text:
            winner === 'party'
              ? '🏆 VICTORY! All Runeterra enemies defeated! Mastery milestones recorded.'
              : '💀 DEFEAT! All champions have fallen on the field.',
        },
      ];

      setBattleState({
        ...battle,
        phase: 'over',
        party: nextParty,
        monsters: nextMonsters,
        winner,
        diceRolls: mergedRolls,
        battlePassXpEarned: cumulativeXp,
        log: [...endLogs, ...battle.log].slice(0, 90),
      });
      return;
    }

    if (newlyEarnedXp > 0) {
      awardBattlePassXp(newlyEarnedXp, `Arena Kill: ${slainNames.join(', ')}`);
      newLogs.push({
        type: 'crit',
        vignette: 'crit',
        text: `✦ Season 1 Battle Pass: +${newlyEarnedXp} XP earned for slaying ${slainNames.join(', ')}!`,
      });
    }

    let nextIdx = battle.turnIndex;
    let nextRound = battle.round || 1;
    const totalTurns = battle.turnOrder.length;
    const tickLogs: BattleLogEntry[] = [...newLogs];

    for (let step = 0; step < totalTurns * 2; step++) {
      nextIdx = (nextIdx + 1) % totalTurns;
      if (nextIdx === 0) {
        nextRound += 1;
        // Decrement ability cooldowns & passive mana regen
        nextParty = nextParty.map((f) => ({
          ...f,
          mana: f.down ? f.mana : Math.min(f.maxMana, f.mana + 2),
          mantraReady: f.mantraReady || nextRound % 3 === 1,
          abilities: f.abilities.map((ab) => ({
            ...ab,
            cooldownRemaining: Math.max(0, ab.cooldownRemaining - 1),
          })),
        }));
        nextMonsters = nextMonsters.map((m) => ({
          ...m,
          ultCooldown: Math.max(0, m.ultCooldown - 1),
        }));
        tickLogs.unshift({
          type: 'system',
          text: `━━━ Round ${nextRound} Begins (+2 Mana Regen · Cooldowns Reduced) ━━━`,
        });

        // High-Rank Wicked Lands Environmental Hazard Tick (ONLY on Wicked Lands!)
        if (arenaLoc.hazard && arenaLoc.hazard.effectCode !== 'noxian_pit') {
          const hazardDmg =
            arenaLoc.hazard.effectCode === 'void_rift'
              ? 1 + Math.floor(Math.random() * 4)
              : arenaLoc.hazard.effectCode === 'howling_abyss'
                ? 2
                : 3;
          const hazardType =
            arenaLoc.hazard.effectCode === 'void_rift' || arenaLoc.hazard.effectCode === 'howling_abyss'
              ? 'true'
              : 'magic';

          nextParty = nextParty.map((f) => {
            if (f.down || !f.terrainHazardApplies) return f;
            const res = applyDamageToEntity(f, hazardDmg, hazardType, f.magicResist);
            pushFloatingEvent(f.id, `-${res.finalDamage} HAZARD`, 'true');
            tickLogs.unshift({
              type: 'death',
              text: `⚠️ ${arenaLoc.hazard!.name} afflicts ${f.name} for ${res.finalDamage} environmental damage!`,
            });
            return res.updated;
          });
        }
      }

      const slot = battle.turnOrder[nextIdx];
      if (slot.type === 'party') {
        let fighter = nextParty[slot.idx];
        if (!fighter || fighter.down) continue;

        const ignite = fighter.statuses.find((s) => s.kind === 'Ignited');
        if (ignite) {
          const burn = ignite.potency || 4;
          const res = applyDamageToEntity(fighter, burn, 'true', 0);
          fighter = res.updated;
          pushFloatingEvent(fighter.id, `-${burn} TRUE 🔥`, 'true');
          tickLogs.unshift({
            type: 'true',
            text: `🔥 ${fighter.name} burns from Ignite for ${burn} True Damage!`,
          });
        }

        const isStunned = fighter.statuses.some((s) => s.kind === 'Stunned');
        fighter = {
          ...fighter,
          statuses: fighter.statuses
            .map((s) => ({ ...s, turnsRemaining: s.turnsRemaining - 1 }))
            .filter((s) => s.turnsRemaining > 0),
        };
        nextParty[slot.idx] = fighter;

        if (fighter.down) {
          tickLogs.unshift({ type: 'death', text: `💀 ${fighter.name} succumbs to burn damage!` });
          continue;
        }
        if (isStunned) {
          pushFloatingEvent(fighter.id, 'STUNNED 💫', 'status');
          tickLogs.unshift({
            type: 'miss',
            text: `💫 ${fighter.name} is Stunned and loses their turn!`,
          });
          continue;
        }
        break;
      } else {
        let mon = nextMonsters[slot.idx];
        if (!mon || mon.down) continue;

        const ignite = mon.statuses.find((s) => s.kind === 'Ignited');
        if (ignite) {
          const burn = ignite.potency || 5;
          const res = applyDamageToEntity(mon, burn, 'true', 0);
          mon = res.updated;
          pushFloatingEvent(mon.id, `-${burn} TRUE 🔥`, 'true');
          tickLogs.unshift({
            type: 'true',
            text: `🔥 ${mon.name} suffers ${burn} True Damage from Ignite!`,
          });
        }

        const isStunned = mon.statuses.some((s) => s.kind === 'Stunned');
        mon = {
          ...mon,
          statuses: mon.statuses
            .map((s) => ({ ...s, turnsRemaining: s.turnsRemaining - 1 }))
            .filter((s) => s.turnsRemaining > 0),
        };
        nextMonsters[slot.idx] = mon;

        if (mon.down) {
          const isBoss = mon.maxHp >= 90 || mon.name.includes(',');
          const xpGain = isBoss ? 120 : 45;
          newlyEarnedXp += xpGain;
          awardBattlePassXp(xpGain, `Ignite Kill: ${mon.name.split(',')[0]}`);
          tickLogs.unshift({
            type: 'crit',
            text: `🔥 ${mon.name} is slain by Ignite! (+${xpGain} Season 1 Pass XP)`,
          });
          continue;
        }
        if (isStunned) {
          pushFloatingEvent(mon.id, 'STUNNED 💫', 'status');
          tickLogs.unshift({
            type: 'miss',
            text: `💫 ${mon.name} is Stunned and skips its turn!`,
          });
          continue;
        }
        break;
      }
    }

    const postAllMonDown = nextMonsters.every((m) => m.down);
    const postAllPartyDown = nextParty.every((p) => p.down);

    setBattleState({
      ...battle,
      phase: postAllMonDown || postAllPartyDown ? 'over' : 'active',
      winner: postAllMonDown ? 'party' : postAllPartyDown ? 'mon' : undefined,
      round: nextRound,
      turnIndex: nextIdx,
      party: nextParty,
      monsters: nextMonsters,
      diceRolls: mergedRolls,
      battlePassXpEarned: (battle.battlePassXpEarned || 0) + newlyEarnedXp,
      log: [...tickLogs, ...battle.log].slice(0, 90),
    });
  };

  // Active Turn Helper
  const activeTurn = battle?.phase === 'active' ? battle.turnOrder[battle.turnIndex] : null;
  const activeFighter =
    activeTurn?.type === 'party' && battle ? battle.party[activeTurn.idx] : null;
  const activeMonster =
    activeTurn?.type === 'monster' && battle ? battle.monsters[activeTurn.idx] : null;

  const getTargetMonsterIdx = (): number => {
    if (!battle) return -1;
    const focused = battle.monsters.findIndex((m) => m.id === focusedMonsterId && !m.down);
    if (focused >= 0) return focused;
    return battle.monsters.findIndex((m) => !m.down);
  };

  const getTargetAllyIdx = (): number => {
    if (!battle) return -1;
    const focused = battle.party.findIndex((p) => p.id === focusedAllyId && !p.down);
    if (focused >= 0) return focused;
    if (activeTurn?.type === 'party') return activeTurn.idx;
    return battle.party.findIndex((p) => !p.down);
  };

  // Toggle Mantra Empowerment on active champion
  const handleToggleMantra = () => {
    if (!battle || !activeFighter || activeTurn?.type !== 'party') return;
    if (!activeFighter.mantraReady && !activeFighter.mantraActive) {
      showToast('Mantra is recharging (refreshes every 3 rounds).');
      return;
    }
    const nextParty = battle.party.map((f, idx) =>
      idx === activeTurn.idx ? { ...f, mantraActive: !f.mantraActive } : f
    );
    if (!activeFighter.mantraActive) {
      pushFloatingEvent(activeFighter.id, 'MANTRA READY ✨', 'status');
      triggerTargetVfx(activeFighter.id, 'magic');
      triggerUiFlash('ultimate', 'MANTRA EMPOWERED!');
    }
    setBattleState({ ...battle, party: nextParty });
  };

  // D&D Weapon Attack Action
  const handleWeaponAttack = (e: React.MouseEvent) => {
    if (!battle || !activeFighter || activeTurn?.type !== 'party') return;
    const targetIdx = getTargetMonsterIdx();
    if (targetIdx < 0) return;

    const target = battle.monsters[targetIdx];
    const isRooted = target.statuses.some((s) => s.kind === 'Rooted');
    const isSlowed = target.statuses.some((s) => s.kind === 'Slowed');
    const d20 = 1 + Math.floor(Math.random() * 20);
    const effectiveBonus = activeFighter.attackBonus + (isRooted ? 2 : 0) + (isSlowed ? 1 : 0);
    const totalToHit = d20 + effectiveBonus;
    const isCrit = d20 >= (activeFighter.critRange || 20);
    const isMiss = d20 === 1 || (!isCrit && totalToHit < target.ac);

    const nextParty = [...battle.party];
    const nextMonsters = [...battle.monsters];
    const logs: BattleLogEntry[] = [];
    const rolls: CombatDiceRollRecord[] = [];

    if (isMiss) {
      if (d20 === 1) {
        recordCharacterEternals(activeFighter.id, { nat1sSurvived: 1 });
      }
      pushFloatingEvent(target.id, `MISS (${totalToHit})`, 'miss');
      triggerUiFlash('dice');
      rolls.push(
        makeDiceRecord({
          actorSide: 'player',
          actorName: activeFighter.name,
          targetName: target.name.split(',')[0],
          actionName: activeFighter.weapon.name,
          d20,
          modifier: effectiveBonus,
          total: totalToHit,
          targetThreshold: target.ac,
          thresholdLabel: 'AC',
          outcome: 'MISS',
        })
      );
      logs.push({
        type: 'miss',
        text: `⚔️ ${activeFighter.name} swings ${activeFighter.weapon.name} at ${target.name} — d20(${d20})+${effectiveBonus}=${totalToHit} vs AC ${target.ac} (Miss!)`,
      });
    } else {
      const statBonus = Math.max(getMod(activeFighter.stats.str), getMod(activeFighter.stats.dex));
      const mantraBonus = activeFighter.mantraActive ? 1 + Math.floor(Math.random() * 8) : 0;
      const liveChar = characters.find((c) => c.id === activeFighter.id);
      const corrLevel = liveChar?.corruption?.level || 0;
      const corrTier = getCorruptionTier(corrLevel);
      const corrBonusRoll = corrTier.bonusDamageDice
        ? rollDiceExpression(corrTier.bonusDamageDice, 0, isCrit)
        : null;
      const dmgRoll = rollDiceExpression(
        activeFighter.weapon.damageDice || '1d8',
        statBonus + mantraBonus + (corrBonusRoll?.total || 0),
        isCrit
      );
      const res = applyDamageToEntity(target, dmgRoll.total, 'physical', target.magicResist);
      nextMonsters[targetIdx] = res.updated;

      const overkillAmt = res.updated.down ? Math.max(0, dmgRoll.total - target.hp) : 0;
      recordCharacterEternals(activeFighter.id, {
        totalDamageDealt: res.finalDamage,
        criticalStrikes: isCrit ? 1 : 0,
        biggestOverkill: overkillAmt > 0 ? overkillAmt : undefined,
      });

      if (activeFighter.mantraActive) {
        nextParty[activeTurn.idx] = { ...activeFighter, mantraActive: false, mantraReady: false };
      }

      if (isCrit) {
        pushFloatingEvent(target.id, `CRIT -${res.finalDamage}!`, 'crit');
        triggerTargetVfx(target.id, 'crit', { shakeArena: true, recoil: true });
        triggerUiFlash('crit', `CRITICAL HIT! -${res.finalDamage}`);
        triggerBurst(e.clientX, e.clientY, { count: 24, colors: ['#facc15', '#fb923c', '#ffffff'] });
      } else {
        pushFloatingEvent(target.id, `-${res.finalDamage} PHY`, 'physical');
        triggerTargetVfx(target.id, 'physical', { recoil: true });
        triggerUiFlash('dice');
        triggerBurst(e.clientX, e.clientY, { count: 10, colors: ['#fb923c', '#c89b3c'] });
      }

      rolls.push(
        makeDiceRecord({
          actorSide: 'player',
          actorName: activeFighter.name,
          targetName: target.name.split(',')[0],
          actionName: activeFighter.weapon.name,
          d20,
          modifier: effectiveBonus,
          total: totalToHit,
          targetThreshold: target.ac,
          thresholdLabel: 'AC',
          outcome: isCrit ? 'CRIT' : 'HIT',
          damageSummary: `${res.finalDamage} PHY (${dmgRoll.formula})`,
          damageType: 'physical',
        })
      );

      logs.push({
        type: isCrit ? 'crit' : 'hit',
        text: `${isCrit ? '💥 CRIT! ' : '⚔️ '}${activeFighter.name} strikes ${target.name} with ${activeFighter.weapon.name} (d20(${d20})+${effectiveBonus}=${totalToHit} vs AC ${target.ac}) → ${dmgRoll.formula} = ${res.finalDamage} Physical${corrBonusRoll ? ` (incl. +${corrBonusRoll.total} Corruption)` : ''}${res.absorbedByShield > 0 ? ` (${res.absorbedByShield} shielded)` : ''}${res.updated.down ? ' — SLAIN!' : ''}`,
      });
    }

    advanceTurn(nextParty, nextMonsters, logs, rolls, {
      actorSide: 'player',
      actorId: activeFighter.id,
      actorName: activeFighter.name,
      isCrit: !isMiss && isCrit,
      evolutionEvent: isMiss ? undefined : isCrit ? 'crit' : 'attack',
    });
  };

  // League of Legends Q / W / E / R Ability Execution (supports Shimmer/Void Free Cast & Eternals)
  const handleCastAbility = (ability: LeagueAbilitySlot, e: React.MouseEvent) => {
    if (!battle || !activeFighter || activeTurn?.type !== 'party') return;
    if (ability.cooldownRemaining > 0) {
      showToast(`${ability.name} is on cooldown (${ability.cooldownRemaining} rounds left).`);
      return;
    }
    const liveChar = characters.find((c) => c.id === activeFighter.id);
    const usingFreeCast = Boolean(liveChar?.corruption?.freeCastAvailable);
    const effectiveManaCost = usingFreeCast ? 0 : ability.manaCost;
    if (activeFighter.mana < effectiveManaCost) {
      showToast(`Not enough Mana! Need ${ability.manaCost} MP (have ${activeFighter.mana}).`);
      return;
    }

    if (usingFreeCast && liveChar) {
      void saveCharacter({
        ...liveChar,
        corruption: {
          ...(liveChar.corruption || getDefaultCorruption()),
          freeCastAvailable: false,
        },
      });
    }

    const nextParty = [...battle.party];
    const nextMonsters = [...battle.monsters];
    const logs: BattleLogEntry[] = [];
    const rolls: CombatDiceRollRecord[] = [];
    const empowered = activeFighter.mantraActive;
    const isUlt = ability.key === 'R';
    const apBonus =
      ability.damageType === 'magic' || ability.damageType === 'heal' || ability.damageType === 'shield'
        ? Math.floor((activeFighter.abilityPower || 0) / 8)
        : Math.max(0, getMod(activeFighter.stats.str));
    const mantraBonus = empowered ? Math.max(4, Math.floor((activeFighter.level || 1) * 1.5) + 4) : 0;

    const updatedCaster: BattleFighter = {
      ...activeFighter,
      mana: Math.max(0, activeFighter.mana - effectiveManaCost),
      mantraActive: false,
      mantraReady: empowered ? false : activeFighter.mantraReady,
      abilities: activeFighter.abilities.map((ab) =>
        ab.key === ability.key ? { ...ab, cooldownRemaining: ab.cooldownMax } : ab
      ),
    };
    nextParty[activeTurn.idx] = updatedCaster;

    if (usingFreeCast) {
      logs.push({
        type: 'magic',
        text: `☣️ FORBIDDEN FREE CAST! ${activeFighter.name} channels [${ability.key}] ${ability.name} for 0 MP using Shimmer/Void Corruption!`,
      });
    }

    if (isUlt) {
      triggerUiFlash('ultimate', `${ability.icon} ${ability.name.toUpperCase()}!`);
      triggerBurst(e.clientX, e.clientY, { count: 28, colors: ['#c084fc', '#0ac8b9', '#facc15'] });
    } else {
      triggerBurst(e.clientX, e.clientY, { count: 14, colors: ['#0ac8b9', '#c89b3c'] });
    }

    // HEAL / SHIELD ABILITIES
    if (ability.damageType === 'heal' || ability.damageType === 'shield') {
      const roll = rollDiceExpression(ability.diceExpr, apBonus + mantraBonus, false);
      const targets =
        ability.targetMode === 'all-allies'
          ? nextParty.map((f, i) => ({ f, i })).filter((x) => !x.f.down)
          : ability.targetMode === 'self'
            ? [{ f: nextParty[activeTurn.idx], i: activeTurn.idx }]
            : (() => {
                const ai = getTargetAllyIdx();
                return ai >= 0 ? [{ f: nextParty[ai], i: ai }] : [];
              })();

      targets.forEach(({ f, i }) => {
        if (ability.damageType === 'heal') {
          const nextHp = Math.min(f.maxHp, f.hp + roll.total);
          const healed = nextHp - f.hp;
          const extraShield = ability.statusApplied === 'Shielded' ? Math.round(roll.total * 0.4) : 0;
          nextParty[i] = {
            ...f,
            hp: nextHp,
            shield: (f.shield || 0) + extraShield,
            statuses:
              extraShield > 0
                ? addOrRefreshStatus(f.statuses, 'Shielded', ability.statusDuration || 2)
                : f.statuses,
          };
          pushFloatingEvent(f.id, `+${Math.max(healed, roll.total)} HEAL`, 'heal');
          triggerTargetVfx(f.id, 'heal', { shakeArena: isUlt });
          logs.push({
            type: 'heal',
            text: `💚 ${activeFighter.name} casts [${ability.key}] ${ability.name}${empowered ? ' (Mantra!)' : ''} on ${f.name} → ${roll.formula} = +${roll.total} HP${extraShield ? ` & +${extraShield} Shield` : ''}!`,
          });
        } else {
          nextParty[i] = {
            ...f,
            shield: (f.shield || 0) + roll.total,
            statuses: addOrRefreshStatus(f.statuses, 'Shielded', ability.statusDuration || 2),
          };
          pushFloatingEvent(f.id, `+${roll.total} SHIELD`, 'shield');
          triggerTargetVfx(f.id, 'shield', { shakeArena: isUlt });
          logs.push({
            type: 'shield',
            text: `🛡️ ${activeFighter.name} casts [${ability.key}] ${ability.name}${empowered ? ' (Mantra!)' : ''} on ${f.name} → +${roll.total} White Shield!`,
          });
        }
      });

      rolls.push(
        makeDiceRecord({
          actorSide: 'player',
          actorName: activeFighter.name,
          targetName: targets.length > 1 ? 'All Allies' : targets[0]?.f.name || activeFighter.name,
          actionName: `[${ability.key}] ${ability.name}`,
          d20: 20,
          modifier: apBonus + mantraBonus,
          total: roll.total,
          outcome: ability.damageType === 'heal' ? 'HEAL' : 'SHIELD',
          damageSummary: `${ability.damageType === 'heal' ? '+' : '+'}${roll.total} ${ability.damageType.toUpperCase()} (${roll.formula})`,
          damageType: ability.damageType,
        })
      );

      advanceTurn(nextParty, nextMonsters, logs, rolls, {
        actorSide: 'player',
        actorId: activeFighter.id,
        actorName: activeFighter.name,
        evolutionEvent: 'spell',
      });
      return;
    }

    // OFFENSIVE ABILITIES
    const targetIdx = getTargetMonsterIdx();
    if (targetIdx < 0) return;
    let target = nextMonsters[targetIdx];

    let isCrit = false;
    let savedHalf = false;
    let rollSummary = '';
    let recordD20 = 10;
    let recordMod = 0;
    let recordTotal = 10;
    let recordThreshold = target.ac;
    let recordLabel: 'AC' | 'DC' = 'AC';
    let recordSide: 'player' | 'enemy' = 'player';
    let recordOutcome: CombatDiceRollRecord['outcome'] = 'HIT';

    if (ability.saveType) {
      const saveDC =
        10 +
        Math.ceil(activeFighter.level / 2) +
        Math.max(
          getMod(activeFighter.stats.int),
          getMod(activeFighter.stats.wis),
          getMod(activeFighter.stats.str),
          1
        );
      const monSaveD20 = 1 + Math.floor(Math.random() * 20);
      const monSaveTotal = monSaveD20 + 2;
      savedHalf = monSaveTotal >= saveDC;
      rollSummary = `${ability.saveType} Save d20(${monSaveD20})+2=${monSaveTotal} vs DC ${saveDC}${savedHalf ? ' (Half)' : ' (Failed!)'}`;
      recordD20 = monSaveD20;
      recordMod = 2;
      recordTotal = monSaveTotal;
      recordThreshold = saveDC;
      recordLabel = 'DC';
      recordSide = 'enemy';
      recordOutcome = savedHalf ? 'SAVED' : 'FAILED';
    } else {
      const d20 = 1 + Math.floor(Math.random() * 20);
      const mod = activeFighter.attackBonus + (isUlt ? 3 : 1);
      const atkTotal = d20 + mod;
      isCrit = d20 >= (activeFighter.critRange || 20);
      rollSummary = `d20(${d20})+${mod}=${atkTotal} vs AC ${target.ac}`;
      recordD20 = d20;
      recordMod = mod;
      recordTotal = atkTotal;
      recordThreshold = target.ac;
      recordLabel = 'AC';
      recordSide = 'player';
      recordOutcome = isCrit ? 'CRIT' : 'HIT';
    }

    const prevTargetHp = target.hp;
    const corrTier = getCorruptionTier(liveChar?.corruption?.level || 0);
    const corrDiceBonus = corrTier.bonusDamageDice
      ? rollDiceExpression(corrTier.bonusDamageDice, 0, isCrit).total
      : 0;
    const dmgRoll = rollDiceExpression(ability.diceExpr, apBonus + mantraBonus + corrDiceBonus, isCrit);
    const rawDamage = savedHalf ? Math.max(1, Math.floor(dmgRoll.total / 2)) : dmgRoll.total;
    const res = applyDamageToEntity(target, rawDamage, ability.damageType, target.magicResist);
    target = res.updated;

    const overkillAmt = target.down ? Math.max(0, rawDamage - prevTargetHp) : 0;
    recordCharacterEternals(activeFighter.id, {
      spellsChanneled: 1,
      totalDamageDealt: res.finalDamage,
      criticalStrikes: isCrit ? 1 : 0,
      biggestOverkill: overkillAmt > 0 ? overkillAmt : undefined,
    });

    if (ability.statusApplied && !target.down && (!savedHalf || empowered || isUlt)) {
      target = {
        ...target,
        statuses: addOrRefreshStatus(
          target.statuses,
          ability.statusApplied,
          (ability.statusDuration || 1) + (empowered ? 1 : 0),
          ability.statusApplied === 'Ignited' ? 4 + Math.floor(activeFighter.level / 2) : undefined
        ),
      };
    }
    nextMonsters[targetIdx] = target;

    const floatKind: CombatFloatingEvent['kind'] =
      isCrit || isUlt
        ? 'crit'
        : ability.damageType === 'true'
          ? 'true'
          : ability.damageType === 'magic'
            ? 'magic'
            : 'physical';
    const typeTag = ability.damageType === 'true' ? 'TRUE' : ability.damageType === 'magic' ? 'MAG' : 'PHY';
    pushFloatingEvent(
      target.id,
      `${isCrit ? 'CRIT ' : isUlt ? 'ULT ' : ''}-${res.finalDamage} ${typeTag}`,
      floatKind
    );
    triggerTargetVfx(target.id, isCrit ? 'crit' : ability.damageType, {
      shakeArena: isCrit || isUlt,
      recoil: true,
    });

    if (isCrit && !isUlt) {
      triggerUiFlash('crit', `CRITICAL ${ability.name.toUpperCase()}!`);
    }

    rolls.push(
      makeDiceRecord({
        actorSide: recordSide,
        actorName: recordSide === 'enemy' ? target.name.split(',')[0] : activeFighter.name,
        targetName: recordSide === 'enemy' ? `${activeFighter.name}'s [${ability.key}]` : target.name.split(',')[0],
        actionName: ability.saveType ? `${ability.saveType} Save vs ${ability.name}` : `[${ability.key}] ${ability.name}`,
        d20: recordD20,
        modifier: recordMod,
        total: recordTotal,
        targetThreshold: recordThreshold,
        thresholdLabel: recordLabel,
        outcome: recordOutcome,
        damageSummary: `${res.finalDamage} ${typeTag} (${dmgRoll.formula})`,
        damageType: ability.damageType,
      })
    );

    logs.push({
      type:
        isCrit || isUlt
          ? 'crit'
          : ability.damageType === 'true'
            ? 'true'
            : ability.damageType === 'magic'
              ? 'magic'
              : 'hit',
      text: `${ability.icon} ${activeFighter.name} unleashes [${ability.key}] ${ability.name}${empowered ? ' (Mantra!)' : ''} on ${target.name} (${rollSummary}) → ${dmgRoll.formula} = ${res.finalDamage} ${ability.damageType.toUpperCase()} Dmg${ability.statusApplied && (!savedHalf || empowered || isUlt) ? ` + ${ability.statusApplied}` : ''}${target.down ? ' — SLAIN!' : ''}`,
    });

    advanceTurn(nextParty, nextMonsters, logs, rolls, {
      actorSide: 'player',
      actorId: activeFighter.id,
      actorName: activeFighter.name,
      isCrit,
      evolutionEvent: isCrit ? 'crit' : 'spell',
    });
  };

  // Cast Compendium Spell Action
  const handleCastCompendiumSpell = (e: React.MouseEvent) => {
    if (!battle || !activeFighter || activeTurn?.type !== 'party') return;
    const sp = spells.find((s) => s.id === selectedSpellId) || spells[0];
    if (!sp) return;
    const manaCost = Math.max(2, sp.manaCost || sp.level * 2 + 2);
    if (activeFighter.mana < manaCost) {
      showToast(`Need ${manaCost} Mana to cast ${sp.name}.`);
      return;
    }

    const targetIdx = getTargetMonsterIdx();
    if (targetIdx < 0) return;
    const target = battle.monsters[targetIdx];

    const d20 = 1 + Math.floor(Math.random() * 20);
    const spellMod = Math.max(getMod(activeFighter.stats.int), getMod(activeFighter.stats.wis), 2) + Math.ceil(activeFighter.level / 2);
    const totalSpellAtk = d20 + spellMod;
    const isCrit = d20 >= (activeFighter.critRange || 20);

    const isHexSpell =
      sp.school?.toLowerCase().includes('hex') || sp.name?.toLowerCase().includes('hex');
    const spellHit = isCrit || (d20 !== 1 && totalSpellAtk >= Math.max(10, target.ac - 1));
    const rawDiceCount = Math.max(1, Math.min(isHexSpell ? 5 : 6, (sp.level || 1) + 1));
    const apBonus = Math.floor((activeFighter.abilityPower || 0) / (isHexSpell ? 10 : 8));
    const dmgRoll = rollDiceExpression(`${rawDiceCount}d6`, apBonus, isCrit);
    const scaledTotal = spellHit
      ? isHexSpell
        ? Math.max(4, Math.round(dmgRoll.total * 0.86))
        : dmgRoll.total
      : d20 === 1
        ? 0
        : Math.max(2, Math.floor(dmgRoll.total * 0.35));
    const res =
      scaledTotal > 0
        ? applyDamageToEntity(target, scaledTotal, 'magic', target.magicResist)
        : { updated: target, finalDamage: 0, absorbedByShield: 0 };

    const spellOverkill = res.updated.down ? Math.max(0, scaledTotal - target.hp) : 0;
    recordCharacterEternals(activeFighter.id, {
      spellsChanneled: 1,
      totalDamageDealt: res.finalDamage,
      criticalStrikes: isCrit ? 1 : 0,
      biggestOverkill: spellOverkill > 0 ? spellOverkill : undefined,
    });

    const nextParty = battle.party.map((f, i) =>
      i === activeTurn.idx ? { ...f, mana: Math.max(0, f.mana - manaCost) } : f
    );
    const nextMonsters = battle.monsters.map((m, i) => (i === targetIdx ? res.updated : m));

    pushFloatingEvent(
      target.id,
      res.finalDamage > 0
        ? `${isCrit ? 'CRIT ' : !spellHit ? 'GRAZE ' : ''}-${res.finalDamage} MAG`
        : 'MISS',
      res.finalDamage > 0 ? (isCrit ? 'crit' : 'magic') : 'miss'
    );
    if (res.finalDamage > 0) {
      triggerTargetVfx(target.id, 'magic', { shakeArena: isCrit, recoil: true });
    }
    triggerBurst(e.clientX, e.clientY, { count: 16, colors: ['#c084fc', '#22d3ee'] });
    triggerUiFlash(isCrit ? 'crit' : 'dice');

    advanceTurn(
      nextParty,
      nextMonsters,
      [
        {
          type: isCrit ? 'crit' : res.finalDamage > 0 ? 'magic' : 'miss',
          text:
            res.finalDamage > 0
              ? `✨ ${activeFighter.name} channels ${sp.name} (${manaCost} MP · d20(${d20})+${spellMod}=${totalSpellAtk}) at ${target.name} → ${dmgRoll.formula} = ${res.finalDamage} Magic Damage${!spellHit ? ' (Graze)' : ''}${res.updated.down ? ' — SLAIN!' : ''}!`
              : `✨ ${activeFighter.name} channels ${sp.name} (d20(${d20})+${spellMod}=${totalSpellAtk}) and FUMBLES — spell fizzles!`,
        },
      ],
      [
        makeDiceRecord({
          actorSide: 'player',
          actorName: activeFighter.name,
          targetName: target.name.split(',')[0],
          actionName: sp.name,
          d20,
          modifier: spellMod,
          total: totalSpellAtk,
          targetThreshold: target.ac,
          thresholdLabel: 'AC',
          outcome: isCrit ? 'CRIT' : d20 === 1 ? 'FAILED' : spellHit ? 'HIT' : 'MISS',
          damageSummary: res.finalDamage > 0 ? `${res.finalDamage} MAG (${dmgRoll.formula})` : '0 MAG',
          damageType: 'magic',
        }),
      ],
      {
        actorSide: 'player',
        actorId: activeFighter.id,
        actorName: activeFighter.name,
        isCrit,
        evolutionEvent: isCrit ? 'crit' : 'spell',
      }
    );
  };

  // Quick D&D Saving Throw Roll
  const handleRollSavingThrow = (ability: keyof StatScores) => {
    if (!battle || !activeFighter) return;
    const d20 = 1 + Math.floor(Math.random() * 20);
    const mod = getMod(activeFighter.stats[ability]);
    const total = d20 + mod;
    const isNat20 = d20 === 20;
    pushFloatingEvent(
      activeFighter.id,
      `${ability.toUpperCase()} SAVE: ${total}`,
      isNat20 ? 'crit' : 'status'
    );
    triggerUiFlash(isNat20 ? 'crit' : 'dice', isNat20 ? 'NATURAL 20 SAVE!' : undefined);
    const rec = makeDiceRecord({
      actorSide: 'player',
      actorName: activeFighter.name,
      actionName: `${ability.toUpperCase()} Saving Throw`,
      d20,
      modifier: mod,
      total,
      outcome: isNat20 ? 'CRIT' : 'ROLL',
    });
    setBattleState({
      ...battle,
      diceRolls: [rec, ...(battle.diceRolls || [])].slice(0, 30),
      log: [
        {
          type: (isNat20 ? 'crit' : 'system') as BattleLogEntry['type'],
          text: `🎲 ${activeFighter.name} rolls ${ability.toUpperCase()} Saving Throw: d20(${d20}) ${mod >= 0 ? `+${mod}` : mod} = ${total}${isNat20 ? ' (Natural 20!)' : ''}`,
        },
        ...battle.log,
      ].slice(0, 90),
    });
  };

  // Monster Turn Resolution (Now explicitly broadcasts Enemy Dice Rolls & Fight VFX!)
  const handleResolveMonsterTurn = (e: React.MouseEvent) => {
    if (!battle || !activeMonster || activeTurn?.type !== 'monster') return;
    const livingParty = battle.party
      .map((p, idx) => ({ p, idx }))
      .filter((x) => !x.p.down);
    if (livingParty.length === 0) return;

    const chosen = livingParty[Math.floor(Math.random() * livingParty.length)];
    const target = chosen.p;
    const nextParty = [...battle.party];
    const nextMonsters = [...battle.monsters];
    const logs: BattleLogEntry[] = [];
    const rolls: CombatDiceRollRecord[] = [];

    const useSpecial = activeMonster.ultCooldown <= 0;
    const d20 = 1 + Math.floor(Math.random() * 20);
    const atkMatch = (activeMonster.attackStr || '').match(/\+(\d+)/);
    const monBonus = atkMatch ? Number(atkMatch[1]) : 5;
    const diceMatch = (activeMonster.attackStr || '').match(/(\d+d\d+(?:\s*[+-]\s*\d+)?)/i);
    const diceExpr = diceMatch ? diceMatch[1] : '1d10+3';

    const totalHit = d20 + monBonus;
    const isCrit = d20 === 20;
    const isHit = isCrit || (d20 !== 1 && totalHit >= target.ac);

    if (useSpecial) {
      const surgeBonus = monBonus + 2;
      const surgeTotal = d20 + surgeBonus;
      const dmgRoll = rollDiceExpression(diceExpr, 4, isCrit);
      const dmgType =
        activeMonster.category === 'Aberration' || activeMonster.category === 'Dragon'
          ? 'magic'
          : 'physical';
      const res = applyDamageToEntity(target, dmgRoll.total, dmgType, target.magicResist);
      const statusToInflict: CombatStatusKind =
        activeMonster.category === 'Undead'
          ? 'Slowed'
          : activeMonster.category === 'Dragon'
            ? 'Ignited'
            : 'Slowed';
      nextParty[chosen.idx] = {
        ...res.updated,
        statuses: addOrRefreshStatus(res.updated.statuses, statusToInflict, 2, 4),
      };
      nextMonsters[activeTurn.idx] = { ...activeMonster, ultCooldown: 3 };

      pushFloatingEvent(
        target.id,
        `${isCrit ? 'CRIT ' : 'SURGE '}-${res.finalDamage} ${dmgType === 'magic' ? 'MAG' : 'PHY'}`,
        isCrit ? 'crit' : dmgType === 'magic' ? 'magic' : 'physical'
      );
      triggerTargetVfx(target.id, dmgType === 'magic' ? 'magic' : isCrit ? 'crit' : 'physical', {
        shakeArena: true,
        recoil: true,
      });
      triggerBurst(e.clientX, e.clientY, { count: 18, colors: ['#ef4444', '#a855f7', '#facc15'] });
      triggerUiFlash('ultimate', `${activeMonster.name.split(',')[0].toUpperCase()} SURGE!`);

      rolls.push(
        makeDiceRecord({
          actorSide: 'enemy',
          actorName: activeMonster.name.split(',')[0],
          targetName: target.name,
          actionName: 'Signature Boss Surge',
          d20,
          modifier: surgeBonus,
          total: surgeTotal,
          targetThreshold: target.ac,
          thresholdLabel: 'AC',
          outcome: isCrit ? 'CRIT' : 'HIT',
          damageSummary: `${res.finalDamage} ${dmgType === 'magic' ? 'MAG' : 'PHY'} + ${statusToInflict}`,
          damageType: dmgType,
        })
      );

      logs.push({
        type: isCrit ? 'crit' : dmgType === 'magic' ? 'magic' : 'hit',
        text: `🐉 ${activeMonster.name} rolls d20(${d20})+${surgeBonus}=${surgeTotal} and unleashes a Signature Surge on ${target.name} → ${res.finalDamage} ${dmgType.toUpperCase()} Dmg${res.absorbedByShield > 0 ? ` (${res.absorbedByShield} blocked by shield)` : ''} + ${statusToInflict}!`,
      });
      recordCharacterEternals(target.id, {
        damageAbsorbed: res.finalDamage + res.absorbedByShield,
        closeCalls:
          !res.updated.down && res.updated.hp > 0 && res.updated.hp <= Math.max(3, Math.ceil(res.updated.maxHp * 0.15))
            ? 1
            : 0,
      });
    } else if (!isHit) {
      pushFloatingEvent(target.id, `BLOCKED (${totalHit})`, 'miss');
      triggerTargetVfx(target.id, 'shield');
      rolls.push(
        makeDiceRecord({
          actorSide: 'enemy',
          actorName: activeMonster.name.split(',')[0],
          targetName: target.name,
          actionName: 'Enemy Strike',
          d20,
          modifier: monBonus,
          total: totalHit,
          targetThreshold: target.ac,
          thresholdLabel: 'AC',
          outcome: 'MISS',
        })
      );
      logs.push({
        type: 'miss',
        text: `🛡️ ${activeMonster.name} lunges at ${target.name} (d20(${d20})+${monBonus}=${totalHit} vs AC ${target.ac}) — Blocked!`,
      });
    } else {
      const dmgRoll = rollDiceExpression(diceExpr, 0, isCrit);
      const res = applyDamageToEntity(target, dmgRoll.total, 'physical', target.magicResist);
      nextParty[chosen.idx] = res.updated;

      recordCharacterEternals(target.id, {
        damageAbsorbed: res.finalDamage + res.absorbedByShield,
        closeCalls:
          !res.updated.down && res.updated.hp > 0 && res.updated.hp <= Math.max(3, Math.ceil(res.updated.maxHp * 0.15))
            ? 1
            : 0,
      });

      pushFloatingEvent(
        target.id,
        `${isCrit ? 'CRIT ' : ''}-${res.finalDamage} PHY`,
        isCrit ? 'crit' : 'physical'
      );
      triggerTargetVfx(target.id, isCrit ? 'crit' : 'physical', {
        shakeArena: isCrit,
        recoil: true,
      });
      if (isCrit) {
        triggerUiFlash('crit', `${activeMonster.name.split(',')[0]} CRITS!`);
      }

      rolls.push(
        makeDiceRecord({
          actorSide: 'enemy',
          actorName: activeMonster.name.split(',')[0],
          targetName: target.name,
          actionName: 'Enemy Strike',
          d20,
          modifier: monBonus,
          total: totalHit,
          targetThreshold: target.ac,
          thresholdLabel: 'AC',
          outcome: isCrit ? 'CRIT' : 'HIT',
          damageSummary: `${res.finalDamage} PHY (${dmgRoll.formula})`,
          damageType: 'physical',
        })
      );

      logs.push({
        type: isCrit ? 'crit' : 'hit',
        text: `👹 ${activeMonster.name} strikes ${target.name} (d20(${d20})+${monBonus}=${totalHit} vs AC ${target.ac}) → ${dmgRoll.formula} = ${res.finalDamage} Physical${res.absorbedByShield > 0 ? ` (${res.absorbedByShield} shielded)` : ''}${res.updated.down ? ' — DOWNED!' : ''}`,
      });
    }

    advanceTurn(nextParty, nextMonsters, logs, rolls, {
      actorSide: 'enemy',
      actorId: activeMonster.id,
      actorName: activeMonster.name.split(',')[0],
      isCrit: (useSpecial || isHit) && isCrit,
    });
  };

  // Switch Arena Location live during combat (re-evaluates Terrain Perks cleanly!)
  const handleSwitchActiveArenaLocation = (newLocId: string) => {
    setSelectedLocationId(newLocId);
    if (!battle) return;
    const newLoc = getArenaLocationById(newLocId);
    const updatedParty = battle.party.map((fighter) => {
      const baseChar = characters.find((c) => c.id === fighter.id);
      if (!baseChar) return fighter;
      const gear = computeCharacterGearStats(baseChar);
      const syn = evaluateCharacterTerrainSynergy(baseChar, newLoc);
      const b = syn.bonuses || {};
      const noxianPenaltyAc =
        newLoc.hazard?.effectCode === 'noxian_pit' && syn.hazardApplies ? -1 : 0;
      const noxianBonusAtk =
        newLoc.hazard?.effectCode === 'noxian_pit' && syn.hazardApplies ? 1 : 0;
      return {
        ...fighter,
        ac: Math.max(8, gear.effectiveAc + (b.acBonus || 0) + noxianPenaltyAc),
        magicResist: gear.magicResist + (b.mrBonus || 0),
        abilityPower: gear.abilityPower + (b.apBonus || 0),
        attackBonus: gear.attackBonus + (b.attackBonus || 0) + noxianBonusAtk,
        speed: gear.effectiveSpeed + (b.speedBonus || 0),
        critRange: Math.min(gear.critRange, b.critMin || 20),
        terrainPerkName: syn.perkName,
        terrainPerkSummary: syn.perkSummary,
        terrainMatchedReason: syn.matchedReason,
        terrainHazardImmune: syn.hazardImmune,
        terrainHazardApplies: syn.hazardApplies,
      };
    });

    setBattleState({
      ...battle,
      arenaLocationId: newLoc.id,
      party: updatedParty,
      log: [
        {
          type: 'system' as const,
          text: `🗺️ Battlefield shifted to ${newLoc.icon} ${newLoc.name}! Terrain Synergy Perks updated.`,
        },
        ...battle.log,
      ].slice(0, 90),
    });
    setShowLocationDrawerInCombat(false);
    showToast(`Arena shifted to ${newLoc.name}!`);
  };

  // Sync battle HP/Mana back to persistent Characters
  const handleSyncToParty = async () => {
    if (!battle) return;
    for (const fighter of battle.party) {
      const char = characters.find((c) => c.id === fighter.id);
      if (char) {
        await saveCharacter({
          ...char,
          hp: Math.min(char.maxHp, Math.max(0, fighter.hp)),
          mana: Math.min(char.maxMana, Math.max(0, fighter.mana)),
        });
      }
    }
    showToast('Party HP & Mana synced back to Character Sheets!');
  };

  // Reusable Compact Arena Location Picker Panel
  const renderLocationSelector = (inCombatMode = false) => {
    const activeLoc = inCombatMode ? selectedLocation : getArenaLocationById(selectedLocationId);
    const groupCounts = {
      open_world: ALL_ARENA_LOCATIONS.filter((l) => l.group === 'open_world').length,
      runeterra: ALL_ARENA_LOCATIONS.filter((l) => l.group === 'runeterra').length,
      wicked_lands: ALL_ARENA_LOCATIONS.filter((l) => l.group === 'wicked_lands').length,
    };

    return (
      <div className="space-y-4">
        {/* Selected Battlefield Preview + Live Party Synergy Summary */}
        <div
          className={`rounded-md p-4 border bg-gradient-to-r ${activeLoc.accentGradient} ${
            activeLoc.hazard ? 'border-red-500/80' : 'border-[#c89b3c]/75'
          } space-y-3`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xl">{activeLoc.icon}</span>
                <h3 className="font-display font-bold text-base sm:text-lg text-[#f0e6d2]">
                  {activeLoc.name}
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#010a13]/85 border border-[#785a28]/70 text-[#c89b3c]">
                  {activeLoc.regionTag}
                </span>
                {activeLoc.hazard ? (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-950/90 border border-red-400 text-red-200 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> HIGH-RANK WICKED LAND HAZARD
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950/70 border border-emerald-500/50 text-emerald-300">
                    ✓ Standard Terrain · No Disadvantages
                  </span>
                )}
              </div>
              <p className="text-xs text-[#dce5f2]">{activeLoc.atmosphere}</p>
            </div>

            <div className="px-3 py-2 rounded bg-[#010a13]/85 border border-[#0ac8b9]/50 text-right shrink-0">
              <div className="text-[10px] font-mono uppercase text-[#0ac8b9]">
                Matched Build Terrain Perk
              </div>
              <div className="font-display font-bold text-xs text-[#f0e6d2]">
                ✦ {activeLoc.synergyPerkName}
              </div>
              <div className="text-[10px] font-mono text-[#c89b3c]">
                {activeLoc.synergyPerkSummary}
              </div>
            </div>
          </div>

          {activeLoc.hazard && (
            <div className="p-2.5 rounded bg-red-950/55 border border-red-500/60 text-xs text-red-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-red-100">{activeLoc.hazard.name}:</span>{' '}
                {activeLoc.hazard.summary}
              </div>
            </div>
          )}

          {/* Live Character Synergy Check */}
          {!inCombatMode && setupSynergyPreview.length > 0 && (
            <div className="pt-2 border-t border-white/10">
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#a0b0c8] mb-1.5">
                Party Build Evaluation (Non-matching heroes fight neutrally with zero penalty)
              </div>
              <div className="flex flex-wrap gap-2">
                {setupSynergyPreview.map(({ char, eval: ev }) => (
                  <div
                    key={char.id}
                    className={`px-2.5 py-1.5 rounded text-[11px] border flex items-center gap-2 ${
                      ev.hasSynergy
                        ? 'bg-[#0ac8b9]/15 border-[#0ac8b9] text-[#f0e6d2]'
                        : ev.hazardApplies
                          ? 'bg-red-950/50 border-red-500/60 text-red-200'
                          : 'bg-[#010a13]/80 border-[#1e3550] text-[#a0b0c8]'
                    }`}
                  >
                    <span className="font-semibold">{char.name}</span>
                    {ev.hasSynergy ? (
                      <span className="text-[10px] font-mono text-[#0ac8b9] font-bold">
                        ✦ {ev.perkName} ({ev.matchedReason})
                      </span>
                    ) : ev.hazardApplies ? (
                      <span className="text-[10px] font-mono text-red-300">
                        ⚠️ Vulnerable to Hazard
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-slate-400">Neutral (No Bonus)</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Category Filter Tabs + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setLocationSearch('');
                setLocationGroupFilter('open_world');
              }}
              className={`px-3 py-1.5 rounded text-xs font-semibold border cursor-pointer ${
                !locationSearch && locationGroupFilter === 'open_world'
                  ? 'bg-[#0f223d] border-[#0ac8b9] text-[#0ac8b9]'
                  : 'bg-[#091428] border-[#1e3550] text-[#a0b0c8] hover:text-white'
              }`}
            >
              🌲 Open World ({groupCounts.open_world})
            </button>
            <button
              type="button"
              onClick={() => {
                setLocationSearch('');
                setLocationGroupFilter('runeterra');
              }}
              className={`px-3 py-1.5 rounded text-xs font-semibold border cursor-pointer ${
                !locationSearch && locationGroupFilter === 'runeterra'
                  ? 'bg-[#0f223d] border-[#c89b3c] text-[#facc15]'
                  : 'bg-[#091428] border-[#1e3550] text-[#a0b0c8] hover:text-white'
              }`}
            >
              🗺️ Runeterra Map ({groupCounts.runeterra})
            </button>
            <button
              type="button"
              onClick={() => {
                setLocationSearch('');
                setLocationGroupFilter('wicked_lands');
              }}
              className={`px-3 py-1.5 rounded text-xs font-semibold border cursor-pointer ${
                !locationSearch && locationGroupFilter === 'wicked_lands'
                  ? 'bg-red-950/80 border-red-400 text-red-200'
                  : 'bg-[#091428] border-red-900/50 text-red-300/80 hover:text-red-200'
              }`}
            >
              ☠️ Wicked Lands · High-Rank ({groupCounts.wicked_lands})
            </button>
          </div>

          <div className="relative min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#0ac8b9] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={locationSearch}
              onChange={(e) => setLocationSearch(e.target.value)}
              placeholder="Search any Runeterra location..."
              className="w-full bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] rounded pl-8 pr-3 py-1.5 text-xs text-[#f0e6d2] focus:outline-none"
            />
          </div>
        </div>

        {/* Location Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
          {filteredLocations.map((loc) => {
            const isSelected = activeLoc.id === loc.id;
            const matchedCount = stagedChampions.filter(
              (c) => evaluateCharacterTerrainSynergy(c, loc).hasSynergy
            ).length;

            return (
              <button
                key={loc.id}
                type="button"
                onClick={() =>
                  inCombatMode
                    ? handleSwitchActiveArenaLocation(loc.id)
                    : setSelectedLocationId(loc.id)
                }
                className={`p-3 rounded text-left border transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? loc.hazard
                      ? 'bg-red-950/60 border-red-400 shadow-[0_0_16px_rgba(248,113,113,0.3)]'
                      : 'bg-[#0f223d] border-[#0ac8b9] shadow-[0_0_14px_rgba(10,200,185,0.28)]'
                    : loc.hazard
                      ? 'bg-[#17090e]/90 border-red-900/60 hover:border-red-400/80'
                      : 'bg-[#010a13]/85 border-[#1e3550] hover:border-[#c89b3c]/70'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-display font-bold text-xs sm:text-sm text-[#f0e6d2] flex items-center gap-1.5">
                      <span>{loc.icon}</span>
                      <span>{loc.name}</span>
                    </div>
                    {loc.hazard && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-red-900/80 text-red-200 border border-red-400/70 shrink-0">
                        HIGH-RANK
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#a0b0c8] line-clamp-2">{loc.subtitle}</p>
                </div>

                <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-white/10 text-[10px] font-mono">
                  <span className="text-[#0ac8b9] truncate">✦ {loc.synergyPerkName}</span>
                  {matchedCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded bg-[#0ac8b9]/20 text-[#0ac8b9] border border-[#0ac8b9]/50 shrink-0">
                      {matchedCount} Match
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // RENDER SETUP SCREEN
  if (!battle || battle.phase === 'setup') {
    const previewLoc = getArenaLocationById(selectedLocationId);
    const matchedSynergyCount = setupSynergyPreview.filter((x) => x.eval.hasSynergy).length;

    return (
      <div className="space-y-5 animate-fade-in" id="section-battle">
        {/* CINEMATIC ARENA LOCATION HERO STAGE (Replaces blank setup header) */}
        <ArenaVisualStage
          location={previewLoc}
          vfxDisabled={vfxDisabled}
          synergyCount={matchedSynergyCount}
          onToggleLocationPicker={() =>
            setSetupSubTab(setupSubTab === 'location' ? 'encounter' : 'location')
          }
          locationPickerOpen={setupSubTab === 'location'}
        />

        {/* Quick Encounter Presets Row */}
        <div className="hextech-panel px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Swords className="w-5 h-5 text-[#0ac8b9] shrink-0" />
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg text-[#f0e6d2] tracking-wide leading-tight">
                Runeterra Battle Arena · Warzone Staging
              </h2>
              <p className="text-[11px] text-[#a0b0c8]">
                Live Runeterran Dice Tray · Kill Streaks &amp; Shutdown Bounties · Ornn Masterwork Progression · Season 1 Pass XP
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => loadEncounterPreset('jungle')}
              className="btn small text-xs"
            >
              🐺 Rift Jungle Pack
            </button>
            <button
              type="button"
              onClick={() => loadEncounterPreset('mist')}
              className="btn small text-xs"
            >
              👻 Shadow Isles Haunt
            </button>
            <button
              type="button"
              onClick={() => loadEncounterPreset('baron')}
              className="btn small text-xs border-purple-500/60 text-purple-200"
            >
              🐉 Baron Nashor Raid
            </button>
          </div>
        </div>

        {/* PENDING BOUNTY HUNTER AMBUSH ALERT (Triggered by Regional Heat) */}
        {campaign.pendingAmbush && (
          <div className="hextech-panel p-3.5 border-rose-500/80 bg-rose-950/35 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-rose-300 font-bold">
                ⚠️ Bounty Hunter Ambush — {campaign.pendingAmbush.regionName} ({campaign.pendingAmbush.authority})
              </div>
              <p className="text-xs text-[#f0e6d2]">
                {campaign.pendingAmbush.title}: {campaign.pendingAmbush.flavor}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const ambushMonsters: Monster[] = (campaign.pendingAmbush?.enemies || []).map((h, idx) => ({
                  id: `ambush_${Date.now()}_${idx}`,
                  name: h.name,
                  hp: h.hp,
                  ac: h.ac,
                  attack: h.attackStr,
                  category: (h.category as Monster['category']) || 'Humanoid',
                  cr: h.isBoss ? 'CR 7' : 'CR 4',
                  speed: '30 ft',
                  traits: `Bounty Hunter, ${campaign.pendingAmbush?.authority || 'Enforcer'}`,
                  desc: `Bounty Hunter dispatched from ${campaign.pendingAmbush?.regionName || 'Runeterra'}`,
                }));
                setSetupEnemies(ambushMonsters);
                setSetupSubTab('encounter');
                void saveCampaign({ ...campaign, pendingAmbush: null });
                showToast(`Staged ${ambushMonsters.length} Bounty Hunter(s) into the Arena!`);
              }}
              className="px-3.5 py-2 rounded bg-rose-700 hover:bg-rose-600 border border-rose-300 text-xs font-bold text-white cursor-pointer shrink-0"
            >
              Stage Ambush Hunters ({campaign.pendingAmbush.enemies.length})
            </button>
          </div>
        )}

        {/* ACTIVE PARTY TROPHY BUFFS BANNER */}
        {activeTrophyBuffs.length > 0 && (
          <div className="hextech-panel p-3 border-[#c89b3c]/60 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-amber-300 font-bold">
                🏆 Active Trophy Buffs ({activeTrophyBuffs.length}):
              </span>
              {activeTrophyBuffs.map((t) => (
                <span key={t.id} className="text-[#f0e6d2]">
                  {t.icon} <strong>{t.buffName}</strong>
                </span>
              ))}
            </div>
            <span className="text-[11px] font-mono text-[#0ac8b9] tabular-nums">
              +{activeTrophyBuffs.length * 4} Opening Shield · +{activeTrophyBuffs.length} Attack
            </span>
          </div>
        )}

        {/* COMPACT SETUP SUB-TABS: ENCOUNTER STAGING vs ARENA / LOCATION */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-[#091428] p-1 rounded border border-[#785a28]/70">
            <button
              type="button"
              onClick={() => setSetupSubTab('encounter')}
              className={`px-3.5 py-1.5 rounded text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                setupSubTab === 'encounter'
                  ? 'bg-[#0f223d] text-[#0ac8b9] border border-[#0ac8b9]/70'
                  : 'text-[#a0b0c8] hover:text-white'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>Champions &amp; Enemies</span>
            </button>
            <button
              type="button"
              id="battle-location-subtab-btn"
              onClick={() => setSetupSubTab('location')}
              className={`px-3.5 py-1.5 rounded text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                setupSubTab === 'location'
                  ? 'bg-[#0f223d] text-[#facc15] border border-[#c89b3c]'
                  : 'text-[#a0b0c8] hover:text-white'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 text-[#0ac8b9]" />
              <span>Arena / Location</span>
              {previewLoc.hazard && (
                <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-red-900 text-red-200">
                  HAZARD
                </span>
              )}
            </button>
          </div>

          {/* Always-visible Active Arena Pill */}
          <button
            type="button"
            onClick={() => setSetupSubTab(setupSubTab === 'location' ? 'encounter' : 'location')}
            className={`px-3 py-1.5 rounded border text-xs flex items-center gap-2 cursor-pointer transition-colors ${
              previewLoc.hazard
                ? 'bg-red-950/60 border-red-400/80 text-red-100'
                : 'bg-[#091428] border-[#c89b3c]/70 text-[#f0e6d2] hover:border-[#0ac8b9]'
            }`}
          >
            <span>{previewLoc.icon}</span>
            <span className="font-semibold">{previewLoc.name}</span>
            {matchedSynergyCount > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-[#0ac8b9]/20 border border-[#0ac8b9]/60 text-[10px] font-mono text-[#0ac8b9]">
                {matchedSynergyCount} Synergy Perk{matchedSynergyCount > 1 ? 's' : ''}
              </span>
            )}
          </button>
        </div>

        {setupSubTab === 'location' ? (
          <div className="hextech-panel p-4">{renderLocationSelector(false)}</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Party Roster Selection */}
            <div className="hextech-panel p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#1e3550] pb-2">
                <h3 className="font-display font-bold text-sm text-[#c89b3c] uppercase tracking-wider flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#0ac8b9]" />
                  <span>1. Select Party Champions ({selectedCharIds.length})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedCharIds(characters.map((c) => c.id))}
                  className="text-[11px] font-mono text-[#0ac8b9] hover:underline cursor-pointer"
                >
                  Select All
                </button>
              </div>

              {characters.length === 0 ? (
                <p className="text-xs text-[#a0b0c8] py-6 text-center">
                  No champions found yet. Create a hero in the Characters tab to enter combat!
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[360px] overflow-y-auto pr-1">
                  {characters.map((c) => {
                    const selected = selectedCharIds.includes(c.id);
                    const gear = computeCharacterGearStats(c);
                    const syn = evaluateCharacterTerrainSynergy(c, previewLoc);
                    const { mastery } = evaluateUnlockedTitles(c, campaign);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleSetupChar(c.id)}
                        className={`p-3 rounded text-left border transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#0f223d] border-[#0ac8b9] shadow-[0_0_12px_rgba(10,200,185,0.22)]'
                            : 'bg-[#010a13]/80 border-[#1e3550] hover:border-[#c89b3c]/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="relative shrink-0">
                              {c.portrait ? (
                                <img
                                  src={c.portrait}
                                  alt={c.name}
                                  referrerPolicy="no-referrer"
                                  className="w-11 h-11 rounded-md object-cover border border-[#c89b3c]"
                                />
                              ) : (
                                <div className="w-11 h-11 rounded-md bg-[#091428] border border-[#c89b3c] flex items-center justify-center font-display font-bold text-[#c89b3c]">
                                  {c.name.slice(0, 1)}
                                </div>
                              )}
                              <div className="absolute -bottom-1.5 -right-1.5">
                                <MasteryCrestBadge level={mastery.level} size="xs" />
                              </div>
                            </div>
                            <div className="min-w-0">
                              <div className="font-display font-bold text-sm text-[#f0e6d2] truncate">
                                {c.name}
                              </div>
                              <div className="text-[10px] font-mono text-[#a0b0c8] truncate">
                                Lv.{c.level} {c.className}
                                {c.equippedTitle ? ` · ${c.equippedTitle}` : ''}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-mono font-bold shrink-0 ${
                              selected ? 'text-[#0ac8b9]' : 'text-[#64748b]'
                            }`}
                          >
                            {selected ? 'READY' : 'BENCH'}
                          </span>
                        </div>
                        <div className="mt-2.5 text-[10px] font-mono text-[#cbd5e1] tabular-nums">
                          HP {gear.effectiveMaxHp} · AC {gear.effectiveAc} · AP {gear.abilityPower} · +{gear.attackBonus} ATK
                        </div>
                        {c.activeRestBuff && (
                          <div className="mt-1 text-[10px] font-mono text-amber-300 truncate flex items-center gap-1">
                            <Tent className="w-3 h-3 shrink-0" />
                            <span>{c.activeRestBuff.name}</span>
                          </div>
                        )}
                        {syn.hasSynergy && (
                          <div className="mt-1 text-[10px] font-mono text-[#0ac8b9] truncate">
                            🧭 {syn.perkName}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Enemies & Villains Selection */}
            <div className="hextech-panel p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#1e3550] pb-2">
                <h3 className="font-display font-bold text-sm text-red-400 uppercase tracking-wider flex items-center gap-2">
                  <Flame className="w-4 h-4 text-red-400" />
                  <span>2. Stage Enemies &amp; Bosses ({setupEnemies.length})</span>
                </h3>
                {setupEnemies.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSetupEnemies([])}
                    className="text-[11px] font-mono text-red-300 hover:underline cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex gap-2">
                  <select
                    value={monsterPickId}
                    onChange={(e) => setMonsterPickId(e.target.value)}
                    className="flex-1 bg-[#010a13] border border-[#1e3550] rounded px-2.5 py-2 text-xs text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  >
                    <option value="">-- Pick Runeterra Creature / Boss --</option>
                    {monsters.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (HP {m.hp} · AC {m.ac} · {m.category})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddMonsterToSetup}
                    className="btn solid small px-3 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>

                <div className="flex gap-2">
                  <select
                    value={villainPickId}
                    onChange={(e) => setVillainPickId(e.target.value)}
                    className="flex-1 bg-[#010a13] border border-red-900/60 rounded px-2.5 py-2 text-xs text-[#f0e6d2] focus:border-red-500 focus:outline-none"
                  >
                    <option value="">-- Spawn Wicked Runeterra Villain Boss --</option>
                    {allVillains.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} — {v.epithet} (HP {v.hp} · AC {v.ac} · {v.cr})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddVillainToSetup}
                    className="btn ember small px-3 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Boss
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                {setupEnemies.length === 0 ? (
                  <div className="p-4 text-center text-xs text-[#a0b0c8] bg-[#010a13]/70 border border-dashed border-[#1e3550] rounded">
                    Add creatures or wicked villains above — or click a preset button to auto-stage an encounter.
                  </div>
                ) : (
                  setupEnemies.map((m, i) => {
                    const isBoss = m.hp >= 90 || m.name.includes(',');
                    return (
                      <div
                        key={`${m.id}-${i}`}
                        className="flex items-center justify-between p-2 rounded bg-[#010a13]/90 border border-red-900/40 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-[#f0e6d2] truncate">{m.name}</span>
                          <span className="font-mono text-[10px] text-red-300 shrink-0">
                            HP {m.hp} · AC {m.ac}
                          </span>
                          <span className="font-mono text-[9px] px-1.5 py-0.2 rounded bg-amber-950/70 border border-[#c89b3c]/50 text-[#facc15] shrink-0">
                            +{isBoss ? 120 : 45} Pass XP
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSetupEnemies((prev) => prev.filter((_, idx) => idx !== i))}
                          className="text-red-400 hover:text-red-200 p-1 cursor-pointer shrink-0"
                          aria-label="Remove enemy"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={handleStartBattle}
            className="hextech-btn-play px-8 py-3 font-display font-bold text-sm sm:text-base tracking-wider uppercase flex items-center gap-2.5 cursor-pointer"
          >
            <Swords className="w-5 h-5 text-[#0ac8b9]" />
            <span>Launch Combat at {previewLoc.name}</span>
          </button>
        </div>
      </div>
    );
  }

  // RENDER ACTIVE OR OVER COMBAT ARENA
  const latestRoll = battle.diceRolls?.[0];

  return (
    <div
      className={`space-y-4 animate-fade-in ${arenaShaking ? 'arena-screen-shake' : ''}`}
      id="section-battle-active"
    >
      {/* ACTIVE LIVING WARZONE ARENA HERO BANNER */}
      <ArenaVisualStage
        location={selectedLocation}
        compact
        vfxDisabled={vfxDisabled}
        battlePassXpEarned={battle.battlePassXpEarned || 0}
        onToggleLocationPicker={() => setShowLocationDrawerInCombat((v) => !v)}
        locationPickerOpen={showLocationDrawerInCombat}
      />

      {showLocationDrawerInCombat && (
        <div className="hextech-panel p-4 animate-fade-in">
          {renderLocationSelector(true)}
        </div>
      )}

      {/* Top Tactical Initiative Bar */}
      <div className="hextech-panel p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded bg-[#010a13] border border-[#c89b3c] text-center">
            <div className="text-[9px] font-mono uppercase text-[#c89b3c]">Round</div>
            <div className="font-display font-bold text-lg text-[#f0e6d2] leading-none">
              {battle.round || 1}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#0ac8b9]">
              {battle.phase === 'over'
                ? battle.winner === 'party'
                  ? 'Encounter Cleared'
                  : 'Party Defeated'
                : activeTurn?.type === 'party'
                  ? `Champion Turn · ${activeFighter?.name}`
                  : `Enemy Turn · ${activeMonster?.name}`}
            </div>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {battle.turnOrder.map((t, i) => {
                const entity =
                  t.type === 'party' ? battle.party[t.idx] : battle.monsters[t.idx];
                if (!entity) return null;
                const isCurrent = battle.phase === 'active' && i === battle.turnIndex;
                return (
                  <span
                    key={`${t.type}-${t.idx}`}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-all ${
                      entity.down
                        ? 'opacity-40 line-through bg-[#010a13] border-[#1e3550] text-slate-500'
                        : isCurrent
                          ? t.type === 'party'
                            ? 'bg-[#0ac8b9]/20 border-[#0ac8b9] text-white font-bold shadow-[0_0_10px_rgba(10,200,185,0.4)]'
                            : 'bg-red-950 border-red-400 text-red-100 font-bold shadow-[0_0_10px_rgba(248,113,113,0.4)]'
                          : t.type === 'party'
                            ? 'bg-[#091428] border-[#1e3550] text-[#f0e6d2]'
                            : 'bg-[#1a0a10] border-red-900/50 text-red-200'
                    }`}
                  >
                    {entity.name.split(',')[0]} ({t.initiative})
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSyncToParty}
            className="btn small text-xs border-[#0ac8b9]/60 text-[#0ac8b9]"
            title="Save current HP and Mana back to Character Sheets"
          >
            Sync HP/MP
          </button>
          <button
            type="button"
            onClick={() => setBattleState(null)}
            className="btn small text-xs flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> New Arena
          </button>
        </div>
      </div>

      {/* INTERACTIVE RUNETERRAN DICE TRAY & LIVE COMBAT BROADCAST HUD */}
      <ArenaDiceTray
        latestCombatRoll={latestRoll}
        vfxDisabled={vfxDisabled}
        onTrayRoll={handleManualTrayRoll}
      />

      {/* Battlefield Split: Allies vs Enemies */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* ALLY CHAMPIONS COLUMN */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#0ac8b9] flex items-center justify-between px-1">
            <span>Party Champions (Click to select heal/shield target)</span>
            <span>{battle.party.filter((p) => !p.down).length} Standing</span>
          </div>
          {battle.party.map((fighter, idx) => {
            const isTurn = battle.phase === 'active' && activeTurn?.type === 'party' && activeTurn.idx === idx;
            const isFocusedAlly = focusedAllyId === fighter.id;
            const totalPool = Math.max(fighter.maxHp, fighter.hp + (fighter.shield || 0));
            const hpPct = Math.max(0, Math.min(100, (fighter.hp / totalPool) * 100));
            const shieldPct = Math.max(0, Math.min(100 - hpPct, ((fighter.shield || 0) / totalPool) * 100));
            const manaPct = fighter.maxMana > 0 ? Math.max(0, Math.min(100, (fighter.mana / fighter.maxMana) * 100)) : 0;
            const myFloats = floatingEvents.filter((ev) => ev.targetId === fighter.id);
            const myVfx = vfxEvents.filter((ev) => ev.targetId === fighter.id);

            return (
              <div
                key={fighter.id}
                onClick={() => setFocusedAllyId(fighter.id)}
                className={`relative hextech-panel p-3.5 transition-all cursor-pointer ${
                  recoilingIds[fighter.id] ? 'vfx-card-recoil' : ''
                } ${
                  fighter.down
                    ? 'opacity-45 grayscale border-red-900/50'
                    : isTurn
                      ? 'border-[#0ac8b9] shadow-[0_0_20px_rgba(10,200,185,0.28)]'
                      : isFocusedAlly
                        ? 'border-[#c89b3c]'
                        : 'hover:border-[#c89b3c]/70'
                }`}
              >
                <CombatCardVfxOverlay events={myVfx} disabled={vfxDisabled} />

                {/* Floating Combat Feedback Numbers */}
                {myFloats.map((ev, fIdx) => (
                  <div
                    key={ev.id}
                    style={{ top: `${12 - fIdx * 10}px`, left: `${52 + (fIdx % 3 - 1) * 16}%` }}
                    className={`combat-float-number pointer-events-none absolute z-30 font-display font-extrabold text-sm sm:text-base whitespace-nowrap ${FLOATING_COLOR_MAP[ev.kind]}`}
                  >
                    {ev.text}
                  </div>
                ))}

                <div className="flex items-start justify-between gap-3 mb-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Framed Champion Portrait + Mastery Crest */}
                    <div className="relative shrink-0">
                      {fighter.portrait ? (
                        <img
                          src={fighter.portrait}
                          alt={fighter.name}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 rounded-lg object-cover border-2 border-[#c89b3c] shadow-[0_0_14px_rgba(200,155,60,0.28)]"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-[#0f2442] to-[#010a13] border-2 border-[#c89b3c] flex items-center justify-center font-display font-bold text-lg text-[#c89b3c]">
                          {fighter.name.slice(0, 1)}
                        </div>
                      )}
                      <div className="absolute -bottom-1.5 -right-1.5">
                        <MasteryCrestBadge level={fighter.masteryLevel || 1} size="xs" />
                      </div>
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display font-bold text-sm sm:text-base text-[#f0e6d2] truncate">
                          {fighter.name}
                        </span>
                        {isTurn && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-[#0ac8b9]/25 text-[#0ac8b9] border border-[#0ac8b9]">
                            ACTIVE TURN
                          </span>
                        )}
                        {fighter.mantraActive && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-yellow-500/20 text-yellow-300 border border-yellow-400">
                            ✨ MANTRA
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-[#a0b0c8] truncate">
                        Lv.{fighter.level} {fighter.className}
                        {fighter.raceTag ? ` · ${fighter.raceTag}` : ''}
                        {fighter.equippedTitle ? ` · ${fighter.equippedTitle}` : ''}
                      </div>
                      <div className="text-[10px] font-mono text-[#cbd5e1] truncate flex items-center gap-1.5 mt-0.5">
                        {fighter.weapon.isMasterwork && <Hammer className="w-3 h-3 text-orange-400 shrink-0" />}
                        <span className={fighter.weapon.isMasterwork ? 'text-amber-300 font-semibold' : ''}>
                          {fighter.weapon.name}
                        </span>
                        {fighter.restBuffLabel && (
                          <span className="text-emerald-300">· ⛺ {fighter.restBuffLabel}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Compact Tabular Combat Stats */}
                  <div className="text-right font-mono text-[10px] text-[#a0b0c8] shrink-0 tabular-nums leading-relaxed">
                    <div>
                      <span className="text-sky-300 font-bold">AC {fighter.ac}</span> ·{' '}
                      <span className="text-cyan-300">MR {fighter.magicResist}</span>
                    </div>
                    <div>
                      <span className="text-purple-300">AP {fighter.abilityPower}</span> ·{' '}
                      <span className="text-amber-300">{fighter.speed}ft</span>
                    </div>
                  </div>
                </div>

                {/* Live Kill Streak & Shutdown Bounty Banner */}
                {(() => {
                  const streak = getStreakInfo(fighter.killStreak || 0);
                  if (!streak) return null;
                  return (
                    <div
                      className={`mb-2 px-2.5 py-1 rounded border text-[10px] font-mono font-bold flex items-center justify-between gap-2 ${streak.tierClass}`}
                    >
                      <span className="flex items-center gap-1">
                        <Flame className="w-3 h-3 shrink-0" />
                        {streak.label} ({fighter.killStreak} KILLS)
                      </span>
                      <span className="tabular-nums">
                        BOUNTY: {streak.gold} GG · +{streak.xp} XP
                      </span>
                    </div>
                  );
                })()}

                {/* League Segmented Health Bar + White Shield Overlay */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-mono tabular-nums">
                    <span className="text-emerald-300 font-bold">
                      HP {fighter.hp} / {fighter.maxHp}
                      {fighter.shield > 0 && (
                        <span className="ml-1.5 text-white font-bold">(+{fighter.shield} Shield)</span>
                      )}
                    </span>
                    <span className="text-cyan-300">
                      MP {fighter.mana} / {fighter.maxMana}
                    </span>
                  </div>

                  <div className="h-3.5 w-full rounded-sm bg-[#010a13] border border-[#1e3550] overflow-hidden flex relative">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 league-hp-segments transition-all duration-300"
                      style={{ width: `${hpPct}%` }}
                    />
                    {shieldPct > 0 && (
                      <div
                        className="h-full bg-gradient-to-r from-slate-200 via-white to-cyan-100 shadow-[0_0_8px_rgba(255,255,255,0.75)] transition-all duration-300"
                        style={{ width: `${shieldPct}%` }}
                      />
                    )}
                  </div>

                  {/* Resource / Mana Bar */}
                  <div className="h-1.5 w-full rounded-sm bg-[#010a13] border border-[#1e3550]/80 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-sky-600 via-cyan-400 to-[#0ac8b9] transition-all duration-300"
                      style={{ width: `${manaPct}%` }}
                    />
                  </div>
                </div>

                {/* Status Effect Badge Slots + Terrain Synergy */}
                <div className="mt-2.5 pt-2 border-t border-[#1e3550]/70 flex flex-wrap items-center gap-1.5">
                  {fighter.statuses.length > 0 ? (
                    fighter.statuses.map((st) => {
                      const meta = STATUS_META[st.kind];
                      return (
                        <span
                          key={st.kind}
                          title={meta.desc}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${meta.badgeClass}`}
                        >
                          {meta.icon} {st.kind} ({st.turnsRemaining}t)
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-[10px] font-mono text-[#64748b] flex items-center gap-1">
                      <span className="w-4 h-4 rounded-sm border border-dashed border-[#1e3550] inline-block" />
                      <span className="w-4 h-4 rounded-sm border border-dashed border-[#1e3550] inline-block" />
                      <span className="ml-0.5">Clear Status</span>
                    </span>
                  )}

                  {fighter.terrainPerkName && (
                    <span
                      title={`${fighter.terrainPerkSummary || ''} (${fighter.terrainMatchedReason || ''})`}
                      className="text-[10px] font-mono text-[#0ac8b9] ml-auto truncate max-w-[60%]"
                    >
                      🧭 {fighter.terrainPerkName}
                    </span>
                  )}
                  {selectedLocation.hazard && fighter.terrainHazardApplies && (
                    <span className="text-[10px] font-mono text-red-300 font-bold">
                      ⚠️ {selectedLocation.hazard.name}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* ENEMY MONSTERS / BOSSES COLUMN */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-red-400 flex items-center justify-between px-1">
            <span>Hostile Forces (Click enemy to focus target)</span>
            <span>{battle.monsters.filter((m) => !m.down).length} Remaining</span>
          </div>
          {battle.monsters.map((mon, idx) => {
            const isTurn = battle.phase === 'active' && activeTurn?.type === 'monster' && activeTurn.idx === idx;
            const isFocused = !mon.down && (focusedMonsterId === mon.id || getTargetMonsterIdx() === idx);
            const totalPool = Math.max(mon.maxHp, mon.hp + (mon.shield || 0));
            const hpPct = Math.max(0, Math.min(100, (mon.hp / totalPool) * 100));
            const shieldPct = Math.max(0, Math.min(100 - hpPct, ((mon.shield || 0) / totalPool) * 100));
            const myFloats = floatingEvents.filter((ev) => ev.targetId === mon.id);
            const myVfx = vfxEvents.filter((ev) => ev.targetId === mon.id);

            return (
              <div
                key={mon.id}
                onClick={() => !mon.down && setFocusedMonsterId(mon.id)}
                className={`relative hextech-panel p-3.5 transition-all cursor-pointer ${
                  recoilingIds[mon.id] ? 'vfx-card-recoil' : ''
                } ${
                  mon.down
                    ? 'opacity-40 grayscale border-slate-800'
                    : isTurn
                      ? 'border-red-400 shadow-[0_0_20px_rgba(248,113,113,0.3)]'
                      : isFocused
                        ? 'border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.2)]'
                        : 'hover:border-red-500/70'
                }`}
              >
                <CombatCardVfxOverlay events={myVfx} disabled={vfxDisabled} />

                {/* Floating Combat Feedback Numbers */}
                {myFloats.map((ev, fIdx) => (
                  <div
                    key={ev.id}
                    style={{ top: `${12 - fIdx * 10}px`, left: `${52 + (fIdx % 3 - 1) * 16}%` }}
                    className={`combat-float-number pointer-events-none absolute z-30 font-display font-extrabold text-sm sm:text-base whitespace-nowrap ${FLOATING_COLOR_MAP[ev.kind]}`}
                  >
                    {ev.text}
                  </div>
                ))}

                <div className="flex items-start justify-between gap-3 mb-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Rich Enemy / Boss Portrait Card Frame */}
                    {(() => {
                      const emblem = getEnemyCategoryEmblem(mon.category, mon.isBoss);
                      return (
                        <div className="relative shrink-0">
                          {mon.portrait ? (
                            <img
                              src={mon.portrait}
                              alt={mon.name}
                              referrerPolicy="no-referrer"
                              className="w-14 h-14 rounded-lg object-cover border-2 border-red-500/80 shadow-[0_0_14px_rgba(239,68,68,0.28)]"
                            />
                          ) : (
                            <div
                              className={`w-14 h-14 rounded-lg border-2 flex items-center justify-center text-2xl shadow-inner ${emblem.ring}`}
                            >
                              {emblem.glyph}
                            </div>
                          )}
                          {mon.isBoss && (
                            <span
                              title="Runeterra Boss"
                              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-amber-950 border border-amber-400 flex items-center justify-center text-amber-300"
                            >
                              <Crown className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                      );
                    })()}

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display font-bold text-sm sm:text-base text-red-200 truncate">
                          {mon.name}
                        </span>
                        {isFocused && !mon.down && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-400/70 flex items-center gap-1">
                            <Crosshair className="w-2.5 h-2.5" /> TARGET
                          </span>
                        )}
                        {isTurn && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-red-600/30 text-red-200 border border-red-400">
                            ATTACKING
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-[#a0b0c8] truncate">
                        {mon.isBoss ? 'Boss · ' : ''}
                        {mon.category} · {mon.attackStr}
                      </div>
                    </div>
                  </div>

                  <div className="text-right font-mono text-[10px] shrink-0 tabular-nums leading-relaxed">
                    <div className="text-red-300 font-bold">AC {mon.ac}</div>
                    <div className="text-purple-300">MR {mon.magicResist}</div>
                  </div>
                </div>

                {/* Live Enemy Kill Streak & Shutdown Bounty Badge */}
                {(() => {
                  const streak = getStreakInfo(mon.killStreak || 0);
                  if (!streak || mon.down) return null;
                  return (
                    <div
                      className={`mb-2 px-2.5 py-1 rounded border text-[10px] font-mono font-bold flex items-center justify-between gap-2 ${streak.tierClass}`}
                    >
                      <span className="flex items-center gap-1">
                        <Skull className="w-3 h-3 shrink-0" />
                        {mon.isBoss && (mon.killStreak || 0) <= 2 ? 'BOSS BOUNTY' : streak.label}
                      </span>
                      <span className="tabular-nums">
                        SHUTDOWN: +{streak.gold} GG · +{streak.xp} XP
                      </span>
                    </div>
                  );
                })()}

                {/* Enemy Segmented Crimson HP Bar + White Shield */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-mono tabular-nums">
                    <span className="text-red-300 font-bold">
                      HP {mon.hp} / {mon.maxHp}
                      {mon.shield > 0 && <span className="ml-1.5 text-white">(+{mon.shield})</span>}
                    </span>
                    <span className="text-purple-300">
                      {mon.ultCooldown <= 0 ? '⚡ Surge Ready!' : `Surge CD: ${mon.ultCooldown}r`}
                    </span>
                  </div>
                  <div className="h-3.5 w-full rounded-sm bg-[#010a13] border border-red-950 overflow-hidden flex">
                    <div
                      className="h-full bg-gradient-to-r from-red-700 to-rose-500 league-hp-segments transition-all duration-300"
                      style={{ width: `${hpPct}%` }}
                    />
                    {shieldPct > 0 && (
                      <div
                        className="h-full bg-white transition-all duration-300"
                        style={{ width: `${shieldPct}%` }}
                      />
                    )}
                  </div>
                  <div className="h-1.5 w-full rounded-sm bg-[#010a13] border border-[#1e3550]/70 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-700 to-fuchsia-400 transition-all duration-300"
                      style={{ width: `${mon.ultCooldown <= 0 ? 100 : Math.max(15, 100 - mon.ultCooldown * 30)}%` }}
                    />
                  </div>
                </div>

                {/* Dedicated Status Effect Badge Slots */}
                <div className="mt-2.5 pt-2 border-t border-red-950/60 flex flex-wrap items-center gap-1.5">
                  {mon.statuses.length > 0 ? (
                    mon.statuses.map((st) => {
                      const meta = STATUS_META[st.kind];
                      return (
                        <span
                          key={st.kind}
                          title={meta.desc}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${meta.badgeClass}`}
                        >
                          {meta.icon} {st.kind} ({st.turnsRemaining}t)
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-[10px] font-mono text-[#64748b] flex items-center gap-1">
                      <span className="w-4 h-4 rounded-sm border border-dashed border-red-950/90 inline-block" />
                      <span className="w-4 h-4 rounded-sm border border-dashed border-red-950/90 inline-block" />
                      <span className="ml-0.5">No Afflictions</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CHAMPION LEAGUE Q/W/E/R + D&D ACTION BAR */}
      {battle.phase === 'active' && activeTurn?.type === 'party' && activeFighter && (
        <div className="hextech-panel p-4 space-y-3 border-[#c89b3c]/80">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e3550] pb-2.5">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#0ac8b9]" />
              <span className="font-display font-bold text-sm text-[#f0e6d2]">
                {activeFighter.name}&apos;s Command Deck
              </span>
              <span className="text-[11px] font-mono text-[#0ac8b9]">
                MP {activeFighter.mana}/{activeFighter.maxMana}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleMantra}
                className={`px-3 py-1.5 rounded text-xs font-mono font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeFighter.mantraActive
                    ? 'bg-yellow-500/25 border-yellow-300 text-yellow-200 shadow-[0_0_14px_rgba(250,204,21,0.45)]'
                    : activeFighter.mantraReady
                      ? 'bg-[#091428] border-[#c89b3c] text-[#f0e6d2] hover:border-yellow-300'
                      : 'bg-[#010a13] border-[#1e3550] text-slate-500 cursor-not-allowed'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                <span>
                  {activeFighter.mantraActive
                    ? 'MANTRA ARMED (+Bonus!)'
                    : activeFighter.mantraReady
                      ? 'Trigger Mantra'
                      : 'Mantra Recharging'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleWeaponAttack}
                className="hextech-btn-gold px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Swords className="w-3.5 h-3.5" />
                <span>
                  Weapon Strike (+{activeFighter.attackBonus} · {activeFighter.weapon.damageDice})
                </span>
              </button>
            </div>
          </div>

          {/* LIVE SHIMMER & VOID CORRUPTION TEMPTATION BAR IN COMBAT */}
          {(() => {
            const liveChar = characters.find((c) => c.id === activeFighter.id);
            const corr = liveChar?.corruption || getDefaultCorruption();
            const tier = getCorruptionTier(corr.level);

            const handlePushCorruption = () => {
              if (!liveChar || !battle) return;
              const prevLevel = corr.level || 0;
              const nextLevel = Math.min(100, prevLevel + 20);
              const nextTier = getCorruptionTier(nextLevel);
              const crossed =
                (prevLevel < 50 && nextLevel >= 50) ||
                (prevLevel < 75 && nextLevel >= 75) ||
                (prevLevel < 95 && nextLevel >= 95) ||
                nextLevel === 100;

              let backlashLog = '';
              let updatedFighter = { ...activeFighter };
              let lastBacklash = corr.lastBacklash;
              let backlashCount = corr.backlashCount || 0;

              if (crossed) {
                const entry = rollCorruptionBacklash();
                lastBacklash = `${entry.title}: ${entry.effect}`;
                backlashCount += 1;
                if (entry.selfDamage && entry.selfDamage > 0) {
                  updatedFighter = {
                    ...updatedFighter,
                    hp: Math.max(1, updatedFighter.hp - entry.selfDamage),
                  };
                }
                if (entry.manaDrain && entry.manaDrain > 0) {
                  updatedFighter = {
                    ...updatedFighter,
                    mana: Math.max(0, updatedFighter.mana - entry.manaDrain),
                  };
                }
                if (entry.statusApplied) {
                  updatedFighter = {
                    ...updatedFighter,
                    statuses: addOrRefreshStatus(updatedFighter.statuses, entry.statusApplied, 1, 4),
                  };
                }
                backlashLog = ` ⚠️ CORRUPTION BACKLASH [${entry.title}]: ${entry.effect}`;
                pushFloatingEvent(
                  activeFighter.id,
                  entry.selfDamage ? `BACKLASH -${entry.selfDamage} HP!` : `BACKLASH!`,
                  'true'
                );
                triggerUiFlash('crit', `CORRUPTION BACKLASH: ${entry.title}`);
              } else {
                pushFloatingEvent(activeFighter.id, `CORRUPTION ${nextLevel}% ☣️`, 'magic');
              }

              void saveCharacter({
                ...liveChar,
                corruption: {
                  ...corr,
                  level: nextLevel,
                  freeCastAvailable: corr.freeCastAvailable || nextTier.grantsFreeCast,
                  lastBacklash,
                  backlashCount,
                },
              });

              const nextParty = battle.party.map((f, idx) =>
                idx === activeTurn.idx ? updatedFighter : f
              );
              const corrLogEntry: BattleLogEntry = {
                type: crossed ? 'death' : 'magic',
                text: `☣️ ${activeFighter.name} pushes Shimmer/Void Corruption to ${nextLevel}% (${nextTier.tierName}${nextTier.bonusDamageDice ? ` · +${nextTier.bonusDamageDice} Bonus Dmg` : ''}${nextTier.grantsFreeCast ? ' · FREE CAST READY' : ''}).${backlashLog}`,
              };
              setBattleState({
                ...battle,
                party: nextParty,
                log: [corrLogEntry, ...battle.log].slice(0, 90),
              });
            };

            return (
              <div className="px-3 py-2 rounded bg-[#010a13]/90 border border-fuchsia-500/45 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono font-bold text-fuchsia-300 tabular-nums">
                    ☣️ Corruption: {corr.level}% ({tier.tierName})
                  </span>
                  {tier.bonusDamageDice && (
                    <span className="text-[11px] font-mono text-amber-300">
                      +{tier.bonusDamageDice} Bonus Dmg
                    </span>
                  )}
                  {corr.freeCastAvailable && (
                    <span className="text-[11px] font-mono font-bold text-[#0ac8b9]">
                      ✦ Next Q/W/E/R Cast: 0 MP!
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handlePushCorruption}
                  disabled={corr.level >= 100}
                  className="px-2.5 py-1 rounded bg-fuchsia-950/70 hover:bg-fuchsia-900 border border-fuchsia-400/60 text-[11px] font-mono font-bold text-fuchsia-100 cursor-pointer disabled:opacity-40"
                >
                  Push Temptation (+20%)
                </button>
              </div>
            );
          })()}

          {/* Q / W / E / R League Ability Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {activeFighter.abilities.map((ab) => {
              const onCd = ab.cooldownRemaining > 0;
              const liveCharForCast = characters.find((c) => c.id === activeFighter.id);
              const hasFreeCast = Boolean(liveCharForCast?.corruption?.freeCastAvailable);
              const lowMana = !hasFreeCast && activeFighter.mana < ab.manaCost;
              const disabled = onCd || lowMana;
              const style = ABILITY_TYPE_STYLE[ab.damageType];
              const isUlt = ab.key === 'R';

              return (
                <button
                  key={ab.key}
                  type="button"
                  disabled={disabled}
                  onClick={(e) => handleCastAbility(ab, e)}
                  className={`relative p-3 rounded text-left border transition-all flex flex-col justify-between gap-2 ${
                    disabled
                      ? 'bg-[#010a13]/70 border-[#1e3550] opacity-55 cursor-not-allowed'
                      : isUlt
                        ? 'bg-gradient-to-br from-[#1d1138] to-[#091428] border-purple-400/80 hover:border-yellow-300 hover:shadow-[0_0_16px_rgba(192,132,252,0.35)] cursor-pointer hextech-sheen'
                        : 'bg-[#091428] border-[#1e3550] hover:border-[#0ac8b9] hover:shadow-[0_0_14px_rgba(10,200,185,0.22)] cursor-pointer hextech-sheen'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-6 h-6 rounded flex items-center justify-center font-mono font-black text-xs shrink-0 ${
                          isUlt
                            ? 'bg-purple-500/30 border border-purple-300 text-yellow-300'
                            : 'bg-[#010a13] border border-[#c89b3c] text-[#f0e6d2]'
                        }`}
                      >
                        {ab.key}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display font-bold text-xs text-[#f0e6d2] truncate">
                          {ab.icon} {ab.name}
                        </div>
                        <div className="text-[10px] font-mono text-[#a0b0c8]">
                          {ab.diceExpr} {ab.saveType ? `· ${ab.saveType} Save` : '· Atk Roll'}
                        </div>
                      </div>
                    </div>

                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono border shrink-0 ${style.color} ${style.border} bg-[#010a13]`}>
                      {style.label}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#a0b0c8] line-clamp-2 leading-snug">
                    {ab.description}
                  </p>

                  <div className="flex items-center justify-between text-[10px] font-mono pt-1 border-t border-[#1e3550]/80">
                    <span className="text-cyan-300">{ab.manaCost} MP</span>
                    {onCd ? (
                      <span className="text-amber-300 font-bold">CD: {ab.cooldownRemaining}r</span>
                    ) : (
                      <span className="text-emerald-300">
                        {ab.statusApplied ? `+ ${ab.statusApplied}` : `CD ${ab.cooldownMax}r`}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Compendium Spell Channel & Saving Throws Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1e3550]">
            <div className="flex items-center gap-2 flex-1 min-w-[240px]">
              <select
                value={selectedSpellId}
                onChange={(e) => setSelectedSpellId(e.target.value)}
                className="flex-1 bg-[#010a13] border border-[#1e3550] rounded px-2.5 py-1.5 text-xs text-[#f0e6d2] focus:border-[#0ac8b9] focus:outline-none"
              >
                <option value="">-- Cast Spell from Runeterra Grimoire --</option>
                {spells.slice(0, 60).map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name} (Tier {sp.level} · {Math.max(2, sp.manaCost || sp.level * 2 + 2)} MP)
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleCastCompendiumSpell}
                className="btn solid small px-3 text-xs shrink-0"
              >
                ✨ Cast Spell
              </button>
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-[10px] font-mono uppercase text-[#a0b0c8] mr-1 flex items-center gap-1">
                <Dices className="w-3 h-3 text-[#c89b3c]" /> Save:
              </span>
              {(['str', 'dex', 'con', 'int', 'wis', 'cha'] as Array<keyof StatScores>).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleRollSavingThrow(st)}
                  className="px-2 py-1 rounded bg-[#010a13] hover:bg-[#102642] border border-[#1e3550] hover:border-[#c89b3c] text-[10px] font-mono uppercase text-[#f0e6d2] cursor-pointer"
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MONSTER TURN ACTION BAR */}
      {battle.phase === 'active' && activeTurn?.type === 'monster' && activeMonster && (
        <div className="hextech-panel p-4 border-red-500/70 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-display font-bold text-base text-red-300">
              👹 {activeMonster.name}&apos;s Turn
            </div>
            <p className="text-xs text-[#a0b0c8]">
              {activeMonster.ultCooldown <= 0
                ? 'Signature Boss Surge is charged! Click to roll the enemy dice & resolve VFX.'
                : `Ready to strike (${activeMonster.attackStr}).`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleResolveMonsterTurn}
            className="btn ember px-5 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
          >
            <Dices className="w-4 h-4" />
            <span>Roll Enemy Attack</span>
          </button>
        </div>
      )}

      {/* VICTORY / DEFEAT BANNER + BATTLE PASS XP EARNED */}
      {battle.phase === 'over' && (
        <div className="hextech-panel p-5 border-[#c89b3c] text-center space-y-3 bg-gradient-to-b from-[#151e34] to-[#010a13]">
          <div className="flex justify-center">
            <Crown className={`w-9 h-9 ${battle.winner === 'party' ? 'text-yellow-400' : 'text-red-400'}`} />
          </div>
          <h3 className="font-display font-bold text-xl text-[#f0e6d2]">
            {battle.winner === 'party' ? 'Runeterra Victory!' : 'Party Defeated'}
          </h3>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <button type="button" onClick={handleSyncToParty} className="btn solid text-xs px-4 py-2">
              <Heart className="w-3.5 h-3.5 inline mr-1.5 text-emerald-400" />
              Sync Remaining HP &amp; Mana
            </button>
            <button type="button" onClick={() => setBattleState(null)} className="btn text-xs px-4 py-2">
              Return to Arena Setup
            </button>
          </div>
        </div>
      )}

      {/* SPLIT FEED: LIVE PLAYER & ENEMY DICE ROLLS + COLOR-CODED COMBAT CHRONICLE */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* PLAYER & ENEMY DICE ROLL FEED (2 cols) */}
        <div className="lg:col-span-2 hextech-panel p-3.5 space-y-2">
          <div className="flex items-center justify-between border-b border-[#1e3550] pb-1.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#0ac8b9] flex items-center gap-1.5">
              <Dices className="w-3.5 h-3.5" />
              <span>Player &amp; Enemy Dice Rolls</span>
            </span>
            <span className="text-[10px] font-mono text-[#a0b0c8]">
              {(battle.diceRolls || []).length} Rolls
            </span>
          </div>
          <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
            {(!battle.diceRolls || battle.diceRolls.length === 0) ? (
              <div className="py-8 text-center text-xs text-[#7e91ab]">
                Attack, cast an ability, or resolve an enemy turn to see live Player &amp; Enemy dice rolls here.
              </div>
            ) : (
              battle.diceRolls.map((r) => (
                <div
                  key={r.id}
                  className={`p-2 rounded border text-[11px] font-mono flex items-center justify-between gap-2 ${
                    r.actorSide === 'player'
                      ? 'bg-[#071828]/80 border-[#0ac8b9]/35'
                      : 'bg-[#1f0a12]/80 border-red-500/35'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[9px] font-bold uppercase ${
                          r.actorSide === 'player' ? 'text-[#0ac8b9]' : 'text-red-400'
                        }`}
                      >
                        {r.actorSide === 'player' ? 'HERO' : 'FOE'}
                      </span>
                      <span className="text-[#f0e6d2] font-semibold truncate">{r.actorName}</span>
                      <span className="text-[#7e91ab] truncate">· {r.actionName}</span>
                    </div>
                    <div className="text-[10px] text-[#c6d4e6] mt-0.5">
                      d20({r.d20}){r.modifier >= 0 ? `+${r.modifier}` : r.modifier}=
                      <strong className="text-[#facc15]">{r.total}</strong>
                      {r.targetThreshold !== undefined && ` vs ${r.thresholdLabel || 'AC'} ${r.targetThreshold}`}
                      {r.damageSummary && <span className="text-orange-300"> · {r.damageSummary}</span>}
                    </div>
                  </div>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-black border shrink-0 ${
                      OUTCOME_BADGE_STYLE[r.outcome]
                    }`}
                  >
                    {r.outcome}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* COLOR-CODED COMBAT CHRONICLE LOG (3 cols) */}
        <div className="lg:col-span-3 hextech-panel p-3.5 space-y-2">
          <div className="flex items-center justify-between border-b border-[#1e3550] pb-1.5 flex-wrap gap-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#c89b3c]">
              Tactical Combat Chronicle
            </span>
            <div className="flex items-center gap-2 text-[10px] font-mono">
              <span className="text-orange-400">● Physical</span>
              <span className="text-purple-300">● Magic</span>
              <span className="text-white">● True</span>
              <span className="text-emerald-400">● Heal</span>
              <span className="text-yellow-300">● Crit/Ult</span>
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto space-y-1.5 font-mono text-[11px] pr-1">
            {battle.log.map((entry, idx) => {
              const vignetteKind = inferLogVignette(entry);
              const cls =
                entry.type === 'crit'
                  ? 'text-yellow-300 bg-yellow-950/25 border-l-2 border-yellow-400'
                  : entry.type === 'magic'
                    ? 'text-purple-300 bg-purple-950/20 border-l-2 border-purple-400'
                    : entry.type === 'true'
                      ? 'text-white bg-slate-800/40 border-l-2 border-white'
                      : entry.type === 'heal'
                        ? 'text-emerald-300 bg-emerald-950/25 border-l-2 border-emerald-400'
                        : entry.type === 'shield'
                          ? 'text-cyan-200 bg-cyan-950/25 border-l-2 border-cyan-300'
                          : entry.type === 'hit'
                            ? 'text-orange-300 bg-orange-950/20 border-l-2 border-orange-400'
                            : entry.type === 'death'
                              ? 'text-red-300 bg-red-950/30 border-l-2 border-red-500'
                              : entry.type === 'miss'
                                ? 'text-slate-400 border-l-2 border-slate-600'
                                : 'text-[#0ac8b9] border-l-2 border-[#0ac8b9]/60';
              return (
                <div
                  key={idx}
                  className={`px-2 py-1.5 rounded-r flex items-start gap-2.5 leading-snug ${cls}`}
                >
                  <BattleLogVignette kind={vignetteKind} />
                  <span className="flex-1 pt-0.5">{entry.text}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mid-Combat Character Eternal Milestone Callout Popup Stack */}
      <EternalMilestoneToastStack
        callouts={eternalCallouts}
        onDismiss={(id) => setEternalCallouts((prev) => prev.filter((c) => c.id !== id))}
      />
    </div>
  );
};
