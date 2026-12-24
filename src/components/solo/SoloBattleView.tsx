import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Character,
  LeagueAbilitySlot,
  SoloAmbushAdvantage,
  SoloBattleLogRecord,
  SoloNpcDocument,
  SoloStoryProgress,
} from '../../types';
import {
  ARENA_STANDALONE_ENEMIES,
  SOLO_BATTLE_BP_XP_SCALE,
  SOLO_BATTLE_XP_SCALE,
  SOLO_REGIONS,
  SOLO_REPEAT_BATTLE_BP_XP_SCALE,
  SOLO_REPEAT_BATTLE_XP_SCALE,
  SoloEnemyAbility,
  SoloEnemyTemplate,
  applySoloRewardsToCharacter,
  getEnemyTacticalAbilities,
} from '../../data/soloStoryData';
import {
  SOLO_ALLY_ROSTER,
  SoloAllyDef,
  computeWarReadiness,
} from '../../data/soloOpenWorldData';
import {
  SoloBattleAllyState,
  SoloDiceRollTelemetry,
  SoloEligibleAlly,
  buildBattleAllyState,
  executeAllyAiTurn,
  executeAllyDeathSaveTurn,
  getBattleEligibleAllies,
} from '../../data/soloAllyCombatAI';
import { computeCharacterGearStats } from '../../utils/equipmentStats';
import { buildLeagueAbilityKit, rollDiceExpression } from '../../utils/combatKits';
import {
  Swords,
  Shield,
  Heart,
  Sparkles,
  Trophy,
  Skull,
  FlaskConical,
  ArrowRight,
  RotateCcw,
  Flame,
  Snowflake,
  Zap,
  AlertTriangle,
  Users,
  Dices,
  Check,
  Backpack,
  ShieldAlert,
  HeartPulse,
  Crown,
} from 'lucide-react';

interface SoloBattleViewProps {
  character: Character;
  progress: SoloStoryProgress;
  mergedNpcs: Record<string, SoloNpcDocument>;
  soloAssets: Record<string, { dataUrl?: string }>;
  activeStoryEnemy?: SoloEnemyTemplate | null;
  ambushAdvantage?: SoloAmbushAdvantage;
  isRoadAmbush?: boolean;
  resumeDestinationName?: string;
  onClearStoryEnemy: () => void;
  onStoryBattleVictory: (enemy: SoloEnemyTemplate) => Promise<void>;
  onSaveCharacter: (updated: Character) => Promise<void>;
  onAwardBpXp: (amount: number, note: string) => Promise<void>;
  onRecordSoloWin: (enemyId?: string) => Promise<void>;
  onRecordBattleLog?: (record: SoloBattleLogRecord) => Promise<void>;
  onToast: (msg: string) => void;
}

interface CombatLogLine {
  id: string;
  tone: 'player' | 'enemy' | 'system' | 'crit' | 'heal';
  text: string;
}

interface FloatingDmgNumber {
  id: string;
  target: 'player' | 'enemy';
  text: string;
  kind: 'physical' | 'magic' | 'hextech' | 'crit' | 'heal' | 'shield' | 'miss';
  xOffset: number;
}

interface VfxBurst {
  id: string;
  target: 'player' | 'enemy';
  style: 'slash' | 'hextech' | 'chem' | 'lightning' | 'spectral' | 'heal';
  particles: Array<{ tx: number; ty: number; color: string; size: number }>;
}

interface ArcadeBanner {
  id: string;
  title: string;
  subtitle?: string;
  tone: 'gold' | 'crimson' | 'cyan' | 'emerald';
}

type VisualStatus = 'none' | 'frozen' | 'burning' | 'stunned' | 'poisoned';

interface TurnParticipant {
  id: string; // 'player' | 'enemy' | ally.npcId
  side: 'player' | 'ally' | 'enemy';
  name: string;
  roleLabel: string;
  portraitUrl?: string;
  sigil?: string;
  accentColor: string;
  initRoll: number;
  initMod: number;
  initTotal: number;
}

interface BattleRuntimeRef {
  phase: 'select' | 'fighting' | 'victory' | 'defeat';
  enemy: SoloEnemyTemplate | null;
  enemyHp: number;
  enemyMaxHp: number;
  enemyShield: number;
  enemyStunned: boolean;
  enemyEnraged: boolean;
  enemySpecialCooldown: number;
  enemyAbilityCooldowns: Record<string, number>;
  enemyBonusAtk: number;
  enemyBonusDmg: number;
  enemyBonusAc: number;
  enemyDominationWarning: string | null;
  playerHp: number;
  playerMana: number;
  playerShield: number;
  playerDefending: boolean;
  playerAdvRounds: number;
  playerDisadvRounds: number;
  partyAllies: SoloBattleAllyState[];
  turnOrder: TurnParticipant[];
  turnIndex: number;
  round: number;
}

function applyDamageToEnemyWithShield(
  rt: BattleRuntimeRef,
  rawDmg: number
): { hpDamage: number; absorbed: number } {
  let remaining = Math.max(0, Math.round(rawDmg));
  let absorbed = 0;
  if (rt.enemyShield > 0 && remaining > 0) {
    absorbed = Math.min(rt.enemyShield, remaining);
    rt.enemyShield -= absorbed;
    remaining -= absorbed;
  }
  rt.enemyHp = Math.max(0, rt.enemyHp - remaining);
  return { hpDamage: remaining, absorbed };
}

function buildParticles(style: VfxBurst['style']): VfxBurst['particles'] {
  const palette: Record<VfxBurst['style'], string[]> = {
    slash: ['#ef4444', '#f97316', '#facc15', '#ffffff'],
    hextech: ['#0ac8b9', '#38bdf8', '#facc15', '#e0f2fe'],
    chem: ['#22c55e', '#84cc16', '#a3e635', '#ecfccb'],
    lightning: ['#facc15', '#38bdf8', '#ffffff', '#fde047'],
    spectral: ['#10b981', '#14b8a6', '#c084fc', '#6ee7b7'],
    heal: ['#34d399', '#6ee7b7', '#facc15', '#ffffff'],
  };
  const colors = palette[style];
  return Array.from({ length: 12 }, (_, idx) => {
    const angle = (idx / 12) * Math.PI * 2 + (Math.random() * 0.35 - 0.17);
    const dist = 34 + Math.random() * 52;
    return {
      tx: Math.round(Math.cos(angle) * dist),
      ty: Math.round(Math.sin(angle) * dist),
      color: colors[idx % colors.length],
      size: 5 + Math.round(Math.random() * 5),
    };
  });
}

function pickEnemyVfxStyle(enemy: SoloEnemyTemplate): VfxBurst['style'] {
  if (enemy.regionId === 'zaun') return 'chem';
  if (enemy.regionId === 'shadow_isles' || enemy.id === 'boss_mordekaiser_herald') return 'spectral';
  if (enemy.regionId === 'piltover') return 'lightning';
  if (enemy.specialType === 'magic') return 'hextech';
  return 'slash';
}

function getEnemyInitMod(enemy: SoloEnemyTemplate): number {
  if (typeof enemy.initMod === 'number') return enemy.initMod;
  if (enemy.tier === 'finale') return 4;
  if (enemy.tier === 'story_boss' || enemy.tier === 'boss') return 3;
  return 2;
}

function getEnemySpecialCooldownMax(enemy: SoloEnemyTemplate): number {
  if (typeof enemy.specialCooldown === 'number' && enemy.specialCooldown >= 2) {
    return enemy.specialCooldown;
  }
  return enemy.tier === 'story_boss' || enemy.tier === 'boss' || enemy.tier === 'finale' ? 2 : 3;
}

export const SoloBattleView: React.FC<SoloBattleViewProps> = ({
  character,
  progress,
  mergedNpcs,
  soloAssets,
  activeStoryEnemy,
  ambushAdvantage = 'normal',
  isRoadAmbush = false,
  resumeDestinationName,
  onClearStoryEnemy,
  onStoryBattleVictory,
  onSaveCharacter,
  onAwardBpXp,
  onRecordSoloWin,
  onRecordBattleLog,
  onToast,
}) => {
  const gear = useMemo(() => computeCharacterGearStats(character), [character]);
  const characterRef = useRef<Character>(character);
  useEffect(() => {
    characterRef.current = character;
  }, [character]);

  const primaryWeapon = character.equippedWeapons?.[0] || {
    name: 'Runeterran Longblade',
    category: 'Melee' as const,
    damageDice: '1d8',
    damageType: 'Slashing',
    keyAbility: 'str' as const,
    proficient: true,
  };

  const playerDexMod = Math.floor((Number(character.stats?.dex ?? 10) - 10) / 2);
  const playerSpellMod = Math.max(
    gear.attackBonus,
    Math.floor((Math.max(Number(character.stats?.int ?? 10), Number(character.stats?.wis ?? 10), Number(character.stats?.cha ?? 10)) - 10) / 2) +
      2 +
      Math.floor((Math.max(1, character.level || 1) - 1) / 4)
  );

  const [selectedEnemy, setSelectedEnemy] = useState<SoloEnemyTemplate | null>(activeStoryEnemy || null);
  const [phase, setPhase] = useState<'select' | 'fighting' | 'victory' | 'defeat'>(
    activeStoryEnemy ? 'fighting' : 'select'
  );
  const [enemyHp, setEnemyHp] = useState(activeStoryEnemy?.hp || 95);
  const [enemyMaxHp, setEnemyMaxHp] = useState(activeStoryEnemy?.hp || 95);
  const [enemyShield, setEnemyShield] = useState(0);
  const [enemyStunned, setEnemyStunned] = useState(false);
  const [enemyEnraged, setEnemyEnraged] = useState(false);
  const [enemySpecialCd, setEnemySpecialCd] = useState(2);
  const [enemyStatus, setEnemyStatus] = useState<VisualStatus>('none');
  const [playerStatus, setPlayerStatus] = useState<VisualStatus>('none');
  const [playerAdvRounds, setPlayerAdvRounds] = useState(0);
  const [playerDisadvRounds, setPlayerDisadvRounds] = useState(0);
  const [playerDefending, setPlayerDefending] = useState(false);
  const [playerHp, setPlayerHp] = useState(Math.max(1, character.hp || gear.effectiveMaxHp));
  const [playerMana, setPlayerMana] = useState(Math.max(0, character.mana ?? gear.effectiveMaxMana));
  const [playerShield, setPlayerShield] = useState(0);
  const [abilities, setAbilities] = useState<LeagueAbilitySlot[]>(() =>
    buildLeagueAbilityKit(character.className, character.level || 1)
  );
  const [round, setRound] = useState(1);
  const [potionsUsed, setPotionsUsed] = useState(0);
  const [log, setLog] = useState<CombatLogLine[]>([]);
  const [rewardBanner, setRewardBanner] = useState<string[]>([]);
  const [lootSummaryItems, setLootSummaryItems] = useState<string[]>([]);
  const [savingRewards, setSavingRewards] = useState(false);
  const [busy, setBusy] = useState(false);

  // Initiative & Turn-Order State
  const [turnOrder, setTurnOrder] = useState<TurnParticipant[]>([]);
  const [turnIndex, setTurnIndex] = useState(0);
  const [activeTurnActorId, setActiveTurnActorId] = useState<string | null>(null);

  // Prominent On-Screen Dice Roll Stage
  const [recentDiceRolls, setRecentDiceRolls] = useState<SoloDiceRollTelemetry[]>([]);

  // Recruited AI Battle Party state
  const eligibleBattleAllies: SoloEligibleAlly[] = useMemo(
    () => getBattleEligibleAllies(progress, mergedNpcs),
    [progress, mergedNpcs]
  );
  const [selectedAllyIds, setSelectedAllyIds] = useState<string[]>(() =>
    eligibleBattleAllies.slice(0, 3).map((a) => a.npcId)
  );
  const [partyAllies, setPartyAllies] = useState<SoloBattleAllyState[]>([]);
  const [allyActionNotice, setAllyActionNotice] = useState<string | null>(null);
  const [allyFloatingMap, setAllyFloatingMap] = useState<
    Record<string, { id: string; text: string; kind: FloatingDmgNumber['kind'] }>
  >({});

  // Combat session token so Retreat / Restart cleanly cancels queued AI/Enemy timeouts
  const combatSessionRef = useRef(0);
  const victoryTriggeredRef = useRef(false);
  const firstBloodDoneRef = useRef(false);

  const [enemyDominationWarning, setEnemyDominationWarning] = useState<string | null>(null);
  const [enemyBonusAcDisplay, setEnemyBonusAcDisplay] = useState(0);

  // Mutable authoritative combat ref so turn loops NEVER suffer from stale React closures!
  const rtRef = useRef<BattleRuntimeRef>({
    phase: 'select',
    enemy: null,
    enemyHp: 95,
    enemyMaxHp: 95,
    enemyShield: 0,
    enemyStunned: false,
    enemyEnraged: false,
    enemySpecialCooldown: 2,
    enemyAbilityCooldowns: {},
    enemyBonusAtk: 0,
    enemyBonusDmg: 0,
    enemyBonusAc: 0,
    enemyDominationWarning: null,
    playerHp: Math.max(1, character.hp || gear.effectiveMaxHp),
    playerMana: Math.max(0, character.mana ?? gear.effectiveMaxMana),
    playerShield: 0,
    playerDefending: false,
    playerAdvRounds: 0,
    playerDisadvRounds: 0,
    partyAllies: [],
    turnOrder: [],
    turnIndex: 0,
    round: 1,
  });

  // Auto-keep selected ally roster synced when new allies are recruited
  useEffect(() => {
    const validIds = new Set(eligibleBattleAllies.map((a) => a.npcId));
    setSelectedAllyIds((prev) => {
      const kept = prev.filter((id) => validIds.has(id));
      if (kept.length > 0) return kept.slice(0, 3);
      return eligibleBattleAllies.slice(0, 3).map((a) => a.npcId);
    });
  }, [eligibleBattleAllies]);

  // War Coalition tactical assists (Chapter 9 & 10)
  const [usedAllyIds, setUsedAllyIds] = useState<string[]>([]);
  const recruitedAllies: SoloAllyDef[] = useMemo(() => {
    const setIds = new Set(progress.recruitedAllies || []);
    return SOLO_ALLY_ROSTER.filter((a) => setIds.has(a.npcId) || Boolean(progress.flags?.[a.recruitFlag]));
  }, [progress.recruitedAllies, progress.flags]);
  const warReadinessPct = useMemo(() => computeWarReadiness(progress), [progress]);
  const isCoalitionBossFight =
    selectedEnemy?.id === 'boss_mordekaiser_herald' || selectedEnemy?.id === 'boss_noxus_lieutenant';

  // VFX & Arcade states
  const [shakeMode, setShakeMode] = useState<'none' | 'light' | 'heavy'>('none');
  const [floatingNumbers, setFloatingNumbers] = useState<FloatingDmgNumber[]>([]);
  const [vfxBursts, setVfxBursts] = useState<VfxBurst[]>([]);
  const [arcadeBanner, setArcadeBanner] = useState<ArcadeBanner | null>(null);

  const pushDiceRoll = useCallback((roll: SoloDiceRollTelemetry) => {
    setRecentDiceRolls((prev) => [roll, ...prev].slice(0, 8));
  }, []);

  const triggerShake = useCallback((intensity: 'light' | 'heavy') => {
    setShakeMode('none');
    setTimeout(() => setShakeMode(intensity), 15);
    setTimeout(() => setShakeMode('none'), intensity === 'heavy' ? 560 : 380);
  }, []);

  const showArcadeBanner = useCallback(
    (title: string, subtitle: string | undefined, tone: ArcadeBanner['tone']) => {
      const id = `ab-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      setArcadeBanner({ id, title, subtitle, tone });
      setTimeout(() => {
        setArcadeBanner((prev) => (prev?.id === id ? null : prev));
      }, 1750);
    },
    []
  );

  const spawnFloatingNumber = useCallback(
    (target: 'player' | 'enemy', text: string, kind: FloatingDmgNumber['kind']) => {
      const id = `fn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const xOffset = Math.round(Math.random() * 54 - 27);
      setFloatingNumbers((prev) => [...prev, { id, target, text, kind, xOffset }]);
      setTimeout(() => {
        setFloatingNumbers((prev) => prev.filter((item) => item.id !== id));
      }, 1050);
    },
    []
  );

  const spawnVfxBurst = useCallback((target: 'player' | 'enemy', style: VfxBurst['style']) => {
    const id = `vb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const particles = buildParticles(style);
    setVfxBursts((prev) => [...prev, { id, target, style, particles }]);
    setTimeout(() => {
      setVfxBursts((prev) => prev.filter((b) => b.id !== id));
    }, 680);
  }, []);

  const spawnAllyFloating = useCallback(
    (allyId: string, text: string, kind: FloatingDmgNumber['kind']) => {
      const id = `af-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      setAllyFloatingMap((prev) => ({ ...prev, [allyId]: { id, text, kind } }));
      setTimeout(() => {
        setAllyFloatingMap((prev) => {
          if (prev[allyId]?.id !== id) return prev;
          const copy = { ...prev };
          delete copy[allyId];
          return copy;
        });
      }, 1050);
    },
    []
  );

  const appendLog = useCallback((entries: Array<{ tone: CombatLogLine['tone']; text: string }>) => {
    setLog((prev) => [
      ...entries.map((e, i) => ({
        id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        ...e,
      })),
      ...prev,
    ].slice(0, 60));
  }, []);

  const toggleAllySelection = (npcId: string) => {
    setSelectedAllyIds((prev) => {
      if (prev.includes(npcId)) return prev.filter((id) => id !== npcId);
      if (prev.length >= 3) {
        onToast('Max 3 AI allies can deploy into battle at once. Deselect one first.');
        return prev;
      }
      return [...prev, npcId];
    });
  };

  // Sync React UI mirrors from authoritative rtRef
  const syncStateFromRuntime = useCallback(() => {
    const rt = rtRef.current;
    setEnemyHp(rt.enemyHp);
    setEnemyMaxHp(rt.enemyMaxHp);
    setEnemyShield(rt.enemyShield);
    setEnemyStunned(rt.enemyStunned);
    setEnemyEnraged(rt.enemyEnraged);
    setEnemySpecialCd(rt.enemySpecialCooldown);
    setEnemyBonusAcDisplay(rt.enemyBonusAc);
    setPlayerHp(rt.playerHp);
    setPlayerMana(rt.playerMana);
    setPlayerShield(rt.playerShield);
    setPlayerDefending(rt.playerDefending);
    setPlayerAdvRounds(rt.playerAdvRounds);
    setPlayerDisadvRounds(rt.playerDisadvRounds);
    setPartyAllies([...rt.partyAllies]);
    setTurnOrder([...rt.turnOrder]);
    setTurnIndex(rt.turnIndex);
    setRound(rt.round);
  }, []);

  const finishVictory = useCallback(
    async (enemy: SoloEnemyTemplate, finalHp: number, finalMana: number) => {
      if (victoryTriggeredRef.current) return;
      victoryTriggeredRef.current = true;
      combatSessionRef.current += 1;

      rtRef.current.phase = 'victory';
      setPhase('victory');
      setBusy(false);
      setActiveTurnActorId(null);
      setAllyActionNotice(null);
      setSavingRewards(true);

      // Always read the LATEST live character ref to prevent stale closure overwrites!
      const liveChar = characterRef.current;
      const isRepeatClear = (progress.defeatedEnemyIds || []).includes(enemy.id);
      const earnedXp = Math.max(
        8,
        Math.round(
          enemy.xpReward * (isRepeatClear ? SOLO_REPEAT_BATTLE_XP_SCALE : SOLO_BATTLE_XP_SCALE)
        )
      );
      const earnedBpXp = Math.max(
        5,
        Math.round(
          enemy.bpXpReward * (isRepeatClear ? SOLO_REPEAT_BATTLE_BP_XP_SCALE : SOLO_BATTLE_BP_XP_SCALE)
        )
      );

      const { updated, leveledUp, summaryParts } = applySoloRewardsToCharacter(
        { ...liveChar, hp: Math.max(1, finalHp), mana: Math.max(0, finalMana) },
        {
          xp: earnedXp,
          goldGears: isRepeatClear ? Math.max(8, Math.round(enemy.goldReward * 0.4)) : enemy.goldReward,
          silverSerpents: isRepeatClear ? undefined : enemy.silverReward,
          hexCrystals: isRepeatClear ? undefined : enemy.hexReward,
          itemName: isRepeatClear ? undefined : enemy.lootItemName,
          bonusItems: isRepeatClear ? undefined : enemy.lootBonusItems,
          allowDuplicateItem: true,
          weapon: isRepeatClear ? undefined : enemy.lootWeapon,
        },
        `Defeated ${enemy.name}${isRepeatClear ? ' (Repeat)' : ''}`
      );

      // Collect guaranteed inventory loot names for Victory Loot Display
      const lootedList: string[] = [];
      if (!isRepeatClear) {
        if (enemy.lootItemName) lootedList.push(enemy.lootItemName);
        if (enemy.lootBonusItems?.length) lootedList.push(...enemy.lootBonusItems);
        if (enemy.lootWeapon) lootedList.push(`${enemy.lootWeapon.name} (Weapon · ${enemy.lootWeapon.damageDice})`);
      }
      setLootSummaryItems(lootedList);

      showArcadeBanner(
        leveledUp ? 'LEVEL UP & VICTORY!' : 'VICTORY!',
        leveledUp ? `${liveChar.name} reached Level ${updated.level}!` : `${enemy.name} vanquished!`,
        leveledUp ? 'gold' : 'emerald'
      );
      spawnVfxBurst('enemy', 'hextech');

      const fallenCount = rtRef.current.partyAllies.filter((a) => a.status === 'killed').length;

      try {
        await onSaveCharacter(updated);
        await onAwardBpXp(earnedBpXp, `Solo Arena Victory: ${enemy.name}${isRepeatClear ? ' (Repeat)' : ''}`);
        await onRecordSoloWin(enemy.id);
        if (onRecordBattleLog) {
          await onRecordBattleLog({
            id: `bl-${Date.now()}`,
            timestamp: new Date().toISOString(),
            enemyName: enemy.name,
            regionId: enemy.regionId,
            outcome: 'victory',
            summary: `Won in ${rtRef.current.round} rounds (+${earnedXp} XP, +${
              isRepeatClear ? Math.max(8, Math.round(enemy.goldReward * 0.4)) : enemy.goldReward
            } GG${isRepeatClear ? ', Repeat Clear' : ''}${
              fallenCount > 0 ? `, ${fallenCount} ally fallen` : ''
            }${isRoadAmbush ? ', Road Ambush cleared' : ''})`,
          });
        }
      } finally {
        setSavingRewards(false);
      }

      const banner = [
        ...summaryParts,
        `+${earnedBpXp} Battle Pass XP${isRepeatClear ? ' (Repeat Clear)' : ''}`,
        ...(leveledUp ? [`LEVEL UP! Now Level ${updated.level}!`] : []),
      ];
      setRewardBanner(banner);
      onToast(
        `Victory over ${enemy.name}! ${
          lootedList.length > 0
            ? `${lootedList.length} item(s) added to Inventory!`
            : isRepeatClear
              ? 'Repeat clear rewards saved (reduced XP).'
              : 'Rewards saved!'
        }`
      );
    },
    [
      isRoadAmbush,
      onAwardBpXp,
      onRecordBattleLog,
      onRecordSoloWin,
      onSaveCharacter,
      onToast,
      progress.defeatedEnemyIds,
      showArcadeBanner,
      spawnVfxBurst,
    ]
  );

  const finishDefeat = useCallback(
    (enemy: SoloEnemyTemplate, killerNote?: string) => {
      combatSessionRef.current += 1;
      rtRef.current.phase = 'defeat';
      setPhase('defeat');
      setBusy(false);
      setActiveTurnActorId(null);
      setAllyActionNotice(null);
      showArcadeBanner('DEFEATED', `${enemy.name} overwhelmed your party`, 'crimson');
      if (onRecordBattleLog) {
        onRecordBattleLog({
          id: `bl-def-${Date.now()}`,
          timestamp: new Date().toISOString(),
          enemyName: enemy.name,
          regionId: enemy.regionId,
          outcome: 'defeat',
          summary: killerNote || `Fell in Round ${rtRef.current.round} against ${enemy.name}`,
        }).catch(() => {});
      }
    },
    [onRecordBattleLog, showArcadeBanner]
  );

  // Forward ref to break circular dependency between turn runner and handlers
  const runNextTurnRef = useRef<(sessionToken: number) => void>(() => {});

  const advanceToNextTurn = useCallback((sessionToken: number, delayMs = 760) => {
    setTimeout(() => {
      if (combatSessionRef.current !== sessionToken) return;
      const rt = rtRef.current;
      if (rt.phase !== 'fighting' || !rt.enemy) return;

      let nextIdx = rt.turnIndex + 1;
      if (nextIdx >= rt.turnOrder.length) {
        nextIdx = 0;
        rt.round += 1;
      }
      rt.turnIndex = nextIdx;
      syncStateFromRuntime();
      runNextTurnRef.current(sessionToken);
    }, delayMs);
  }, [syncStateFromRuntime]);

  // Execute Enemy's Turn (with Enrage, Telegraphing, Smart Targeting, Cleave AoE, & Real Ally Mortality!)
  const executeEnemyTurn = useCallback(
    (sessionToken: number) => {
      const rt = rtRef.current;
      const enemy = rt.enemy;
      if (!enemy || rt.phase !== 'fighting') return;

      setActiveTurnActorId('enemy');
      setAllyActionNotice(`${enemy.name} is rolling its attack...`);
      setBusy(true);

      // Check Stun first
      if (rt.enemyStunned) {
        rt.enemyStunned = false;
        setEnemyStatus('none');
        appendLog([
          { tone: 'system', text: `${enemy.name} is STUNNED and loses its turn! (Recovers next round)` },
        ]);
        pushDiceRoll({
          id: `dr-stun-${Date.now()}`,
          actorSide: 'enemy',
          actorName: enemy.name,
          actionName: 'Stunned — Turn Skipped',
          rollKind: 'save',
          outcome: 'STUNNED',
          summary: `${enemy.name} is incapacitated this turn!`,
          timestamp: Date.now(),
        });
        syncStateFromRuntime();
        setTimeout(() => {
          if (combatSessionRef.current !== sessionToken) return;
          setAllyActionNotice(null);
          advanceToNextTurn(sessionToken, 520);
        }, 680);
        return;
      }

      // Check Enrage threshold (Final Boss triggers Mythic Iron Citadel Surge!)
      const enragePct = enemy.enrageThresholdPct ?? 0.4;
      if (!rt.enemyEnraged && rt.enemyHp / Math.max(1, rt.enemyMaxHp) <= enragePct) {
        rt.enemyEnraged = true;
        if (enemy.requiresAlliesTier === 'final_boss') {
          const surgeHeal = 45;
          rt.enemyHp = Math.min(rt.enemyMaxHp, rt.enemyHp + surgeHeal);
          showArcadeBanner('IRON CITADEL SURGE!', `${enemy.name} surges (+${surgeHeal} HP, +3 ATK & +4 DMG)!`, 'crimson');
          appendLog([
            {
              tone: 'enemy',
              text: `🔥 MYTHIC PHASE SHIFT! ${enemy.name} invokes Mitna Rachnun below ${Math.round(enragePct * 100)}% HP — restores +${surgeHeal} HP and gains +3 Attack & +4 Damage!`,
            },
          ]);
        } else {
          showArcadeBanner('ENEMY ENRAGED!', `${enemy.name} gains +2 ATK & +3 DMG!`, 'crimson');
          appendLog([
            { tone: 'enemy', text: `🔥 ${enemy.name} ENRAGES below ${Math.round(enragePct * 100)}% HP! (+2 Attack & +3 Damage!)` },
          ]);
        }
      }

      const enrageAtkBonus = rt.enemyEnraged ? (enemy.requiresAlliesTier === 'final_boss' ? 3 : 2) : 0;
      const enrageDmgBonus = rt.enemyEnraged ? (enemy.requiresAlliesTier === 'final_boss' ? 4 : 3) : 0;
      const totalEnemyAtkBonus = enrageAtkBonus + rt.enemyBonusAtk;
      const totalEnemyDmgBonus = enrageDmgBonus + rt.enemyBonusDmg;
      const useSpecial = rt.enemySpecialCooldown <= 0;
      if (useSpecial) {
        rt.enemySpecialCooldown = getEnemySpecialCooldownMax(enemy);
      } else {
        rt.enemySpecialCooldown = Math.max(0, rt.enemySpecialCooldown - 1);
      }

      // Tick down enemy tactical ability cooldowns
      const enemyKit = getEnemyTacticalAbilities(enemy);
      const nextAbilityCds: Record<string, number> = { ...rt.enemyAbilityCooldowns };
      enemyKit.forEach((ab) => {
        if ((nextAbilityCds[ab.id] ?? 0) > 0) {
          nextAbilityCds[ab.id] = Math.max(0, nextAbilityCds[ab.id] - 1);
        }
      });
      rt.enemyAbilityCooldowns = nextAbilityCds;

      // Pick a ready tactical ability when signature special isn't firing
      let chosenTacticalAbility: SoloEnemyAbility | null = null;
      if (!useSpecial) {
        const readyAbilities = enemyKit.filter((ab) => (rt.enemyAbilityCooldowns[ab.id] ?? 0) <= 0);
        const enemyHpRatio = rt.enemyHp / Math.max(1, rt.enemyMaxHp);
        const shieldAb = readyAbilities.find((a) => a.kind === 'shield_buff');
        const drainAb = readyAbilities.find((a) => a.kind === 'drain_heal');
        const multiAb = readyAbilities.find((a) => a.kind === 'multi_strike');
        const debuffAb = readyAbilities.find((a) => a.kind === 'debuff_strike');

        if (shieldAb && rt.enemyShield <= 0 && (enemyHpRatio < 0.82 || Math.random() < 0.42)) {
          chosenTacticalAbility = shieldAb;
        } else if (drainAb && (enemyHpRatio < 0.78 || Math.random() < 0.45)) {
          chosenTacticalAbility = drainAb;
        } else if (multiAb && Math.random() < 0.58) {
          chosenTacticalAbility = multiAb;
        } else if (debuffAb && Math.random() < 0.55) {
          chosenTacticalAbility = debuffAb;
        }
        if (chosenTacticalAbility) {
          rt.enemyAbilityCooldowns = {
            ...rt.enemyAbilityCooldowns,
            [chosenTacticalAbility.id]: chosenTacticalAbility.cooldown,
          };
        }
      }

      const aliveAllies = rt.partyAllies.filter((a) => a.status === 'alive' && a.hp > 0);
      const downedAllies = rt.partyAllies.filter((a) => a.status === 'downed');
      const tauntingAlly = aliveAllies.find((a) => a.tauntRounds > 0);

      // Helper to apply damage onto an AI ally (handles Shield, Downed, Overkill Instant Kill, & Downed Death Save Fail!)
      const applyDamageToAlly = (
        targetAlly: SoloBattleAllyState,
        rawDmg: number,
        isCrit: boolean,
        attackLabel: string
      ) => {
        const idx = rt.partyAllies.findIndex((a) => a.npcId === targetAlly.npcId);
        if (idx < 0) return;
        const cur = { ...rt.partyAllies[idx] };

        if (cur.status === 'downed') {
          const failsToAdd = isCrit ? 2 : 1;
          cur.deathSavesFail = Math.min(3, cur.deathSavesFail + failsToAdd);
          if (cur.deathSavesFail >= 3) {
            cur.status = 'killed';
            spawnAllyFloating(cur.npcId, 'KILLED!', 'physical');
            appendLog([
              {
                tone: 'enemy',
                text: `💀 ${enemy.name}'s ${attackLabel} strikes downed ${cur.name} — 3/3 Death Save Fails! ${cur.name} IS KILLED!`,
              },
            ]);
          } else {
            spawnAllyFloating(cur.npcId, `FAIL ${cur.deathSavesFail}/3`, 'physical');
            appendLog([
              {
                tone: 'enemy',
                text: `⚠️ ${enemy.name}'s ${attackLabel} clips downed ${cur.name} (+${failsToAdd} Death Save Fail · ${cur.deathSavesFail}/3)!`,
              },
            ]);
          }
          rt.partyAllies[idx] = cur;
          return;
        }

        let dmg = rawDmg;
        let absorbed = 0;
        if (cur.shield > 0) {
          absorbed = Math.min(cur.shield, dmg);
          cur.shield -= absorbed;
          dmg -= absorbed;
        }

        const hpBefore = cur.hp;
        cur.hp = Math.max(0, cur.hp - dmg);
        spawnAllyFloating(cur.npcId, dmg > 0 ? `-${dmg}` : 'BLOCKED', isCrit ? 'crit' : 'physical');

        if (cur.hp <= 0) {
          const overkill = dmg - hpBefore;
          if (overkill >= cur.maxHp) {
            cur.status = 'killed';
            cur.deathSavesFail = 3;
            cur.tauntRounds = 0;
            spawnAllyFloating(cur.npcId, 'SLAIN!', 'physical');
            appendLog([
              {
                tone: 'enemy',
                text: `💀 MASSIVE OVERKILL! ${enemy.name} obliterates ${cur.name} for ${dmg} dmg — ${cur.name} IS KILLED!`,
              },
            ]);
          } else {
            cur.status = 'downed';
            cur.deathSavesFail = 0;
            cur.deathSavesSuccess = 0;
            cur.tauntRounds = 0;
            spawnAllyFloating(cur.npcId, 'DOWNED!', 'physical');
            appendLog([
              {
                tone: 'enemy',
                text: `🩸 ${cur.name} takes ${dmg} dmg${absorbed > 0 ? ` (${absorbed} shielded)` : ''} and collapses — DOWNED! Heal/Revive them before they fail 3 Death Saves!`,
              },
            ]);
          }
        } else {
          appendLog([
            {
              tone: 'enemy',
              text: `${enemy.name}'s ${attackLabel} hits ${cur.name} for ${dmg} dmg${absorbed > 0 ? ` (${absorbed} shielded)` : ''} (${cur.hp}/${cur.maxHp} HP).`,
            },
          ]);
        }

        rt.partyAllies[idx] = cur;
      };

      // Helper to apply damage onto Player
      const applyDamageToPlayer = (rawDmg: number, isCrit: boolean, attackLabel: string, specialKind?: 'physical' | 'magic' | 'true') => {
        let dmg = rawDmg;
        let absorbed = 0;
        if (rt.playerShield > 0) {
          absorbed = Math.min(rt.playerShield, dmg);
          rt.playerShield -= absorbed;
          dmg -= absorbed;
        }
        rt.playerHp = Math.max(0, rt.playerHp - dmg);
        triggerShake(useSpecial || isCrit ? 'heavy' : 'light');
        spawnVfxBurst('player', pickEnemyVfxStyle(enemy));
        spawnFloatingNumber(
          'player',
          dmg > 0 ? (isCrit ? `CRIT -${dmg}!` : `-${dmg}`) : 'BLOCKED',
          isCrit ? 'crit' : specialKind === 'magic' ? 'magic' : specialKind === 'true' ? 'hextech' : 'physical'
        );
        if (enemy.regionId === 'freljord') setPlayerStatus('frozen');
        else if (enemy.regionId === 'zaun') setPlayerStatus('poisoned');
        else if (enemy.regionId === 'noxus') setPlayerStatus('burning');

        appendLog([
          {
            tone: 'enemy',
            text: `${enemy.name}'s ${attackLabel} hits ${characterRef.current.name} for ${dmg} dmg${
              absorbed > 0 ? ` (${absorbed} shielded)` : ''
            }${isCrit ? ' — CRITICAL!' : '!'}`,
          },
        ]);
      };

      const effectivePlayerAc = Math.max(
        8,
        gear.effectiveAc - (rt.playerDisadvRounds > 0 ? 2 : 0) + (rt.playerDefending ? 4 : 0)
      );

      // SPECIAL ATTACK (Single or Party Cleave AoE!)
      if (useSpecial) {
        const isAoe = Boolean(enemy.specialAoe) && (aliveAllies.length > 0 || downedAllies.length > 0);
        showArcadeBanner(enemy.specialName.toUpperCase(), isAoe ? 'PARTY CLEAVE SPECIAL!' : 'ENEMY SPECIAL ATTACK!', 'crimson');

        const d20 = 1 + Math.floor(Math.random() * 20);
        const atkBonus = enemy.attackBonus + totalEnemyAtkBonus + 1;
        const totalHit = d20 + atkBonus;
        const isCrit = d20 === 20;
        const targetDef = enemy.specialType === 'magic' ? Math.max(10, gear.magicResist + (rt.playerDefending ? 3 : 0)) : effectivePlayerAc;
        const thresholdLabel: 'AC' | 'MR' = enemy.specialType === 'magic' ? 'MR' : 'AC';
        const playerHit = enemy.specialType === 'true' ? d20 > 1 : d20 > 1 && (isCrit || totalHit >= targetDef);

        const baseRoll = rollDiceExpression(enemy.specialDice, totalEnemyDmgBonus, isCrit);
        const finalPlayerDmg = playerHit
          ? baseRoll.total
          : enemy.specialType === 'magic' || isAoe
            ? Math.max(2, Math.floor(baseRoll.total * 0.45)) // Grazing AoE splash on dodge unless Guarding
            : 0;

        pushDiceRoll({
          id: `dr-es-${Date.now()}`,
          actorSide: 'enemy',
          actorName: enemy.name,
          actorRole: enemy.difficultyLabel || 'Enemy',
          targetName: isAoe ? `${characterRef.current.name} + Party` : characterRef.current.name,
          actionName: enemy.specialName,
          rollKind: 'spell',
          d20,
          modifier: atkBonus,
          total: totalHit,
          targetThreshold: targetDef,
          thresholdLabel,
          outcome: isCrit ? 'CRIT' : playerHit ? 'HIT' : finalPlayerDmg > 0 ? 'GRAZE' : 'MISS',
          effectDiceExpr: enemy.specialDice,
          effectTotal: finalPlayerDmg,
          effectLabel: isAoe ? 'Cleave Dmg' : `${enemy.specialType.toUpperCase()} Dmg`,
          summary: `d20 [${d20}]+${atkBonus}=${totalHit} vs ${thresholdLabel} ${targetDef} · ${
            playerHit ? `-${finalPlayerDmg}` : finalPlayerDmg > 0 ? `Graze -${finalPlayerDmg}` : 'Dodged!'
          }`,
          timestamp: Date.now(),
        });

        if (finalPlayerDmg > 0) {
          applyDamageToPlayer(finalPlayerDmg, isCrit && playerHit, enemy.specialName, enemy.specialType);
        } else {
          spawnFloatingNumber('player', 'DODGED!', 'miss');
          appendLog([
            { tone: 'system', text: `${characterRef.current.name} evades ${enemy.name}'s ${enemy.specialName}! (d20 [${d20}]+${atkBonus}=${totalHit} vs ${thresholdLabel} ${targetDef})` },
          ]);
        }

        // If Party Cleave AoE, ALSO strike up to 2 active (or downed!) allies with individual save/AC rolls!
        if (isAoe) {
          const cleaveCandidates = [...aliveAllies, ...downedAllies.slice(0, 1)].slice(0, 2);
          cleaveCandidates.forEach((allyTarget) => {
            const aD20 = 1 + Math.floor(Math.random() * 20);
            const aAc = allyTarget.ac + (allyTarget.defending ? 3 : 0);
            const aHit = allyTarget.status === 'downed' || enemy.specialType === 'true' || aD20 === 20 || (aD20 > 1 && aD20 + atkBonus >= aAc);
            const cleaveDmg = aHit
              ? Math.max(3, Math.round(baseRoll.total * 0.72))
              : Math.max(2, Math.round(baseRoll.total * 0.3));
            applyDamageToAlly(allyTarget, cleaveDmg, aD20 === 20, `${enemy.specialName} (Cleave)`);
          });
        }
      } else if (chosenTacticalAbility) {
        // ENEMY TACTICAL ABILITY (Shield/Buff, Life-Drain + Mana Sap, Twin Multi-Strike, or Debuff Rend)
        const ab = chosenTacticalAbility;
        showArcadeBanner(ab.name.toUpperCase(), `${enemy.name} activates ability!`, 'crimson');

        if (ab.kind === 'shield_buff') {
          const shieldGain = ab.shieldAmount || 35;
          rt.enemyShield += shieldGain;
          if (ab.atkBuff) rt.enemyBonusAtk = Math.min(6, rt.enemyBonusAtk + ab.atkBuff);
          if (ab.acBuff) rt.enemyBonusAc = Math.min(4, rt.enemyBonusAc + ab.acBuff);
          spawnVfxBurst('enemy', 'spectral');
          spawnFloatingNumber('enemy', `+${shieldGain} SHIELD`, 'shield');
          pushDiceRoll({
            id: `dr-eab-${Date.now()}`,
            actorSide: 'enemy',
            actorName: enemy.name,
            actorRole: enemy.difficultyLabel || 'Enemy',
            targetName: enemy.name,
            actionName: ab.name,
            rollKind: 'shield',
            d20: 20,
            modifier: 0,
            total: shieldGain,
            outcome: 'SHIELD',
            effectTotal: shieldGain,
            effectLabel: 'Shield',
            summary: `+${shieldGain} Shield${ab.acBuff ? `, +${ab.acBuff} AC` : ''}${ab.atkBuff ? `, +${ab.atkBuff} ATK` : ''}`,
            timestamp: Date.now(),
          });
          appendLog([
            {
              tone: 'enemy',
              text: `🛡️ ${enemy.name} activates ${ab.name}! Gains +${shieldGain} Shield${
                ab.acBuff ? ` & +${ab.acBuff} AC` : ''
              }${ab.atkBuff ? ` & +${ab.atkBuff} ATK` : ''}!`,
            },
          ]);
        } else if (ab.kind === 'drain_heal') {
          const d20 = 1 + Math.floor(Math.random() * 20);
          const atkBonus = enemy.attackBonus + totalEnemyAtkBonus;
          const totalHit = d20 + atkBonus;
          const isCrit = d20 === 20;
          const targetDef =
            ab.damageType === 'magic'
              ? Math.max(10, gear.magicResist + (rt.playerDefending ? 3 : 0))
              : effectivePlayerAc;
          const thresholdLabel: 'AC' | 'MR' = ab.damageType === 'magic' ? 'MR' : 'AC';
          const hits = ab.damageType === 'true' ? d20 > 1 : d20 > 1 && (isCrit || totalHit >= targetDef);
          const dmgRoll = rollDiceExpression(ab.damageDice || enemy.damageDice, totalEnemyDmgBonus, isCrit);
          const dealt = hits ? dmgRoll.total : Math.max(3, Math.floor(dmgRoll.total * 0.4));
          const healGain = ab.healAmount || Math.max(12, Math.round(dealt * 0.8));
          const manaSap = ab.manaDrain || 4;
          rt.enemyHp = Math.min(rt.enemyMaxHp, rt.enemyHp + healGain);
          rt.playerMana = Math.max(0, rt.playerMana - manaSap);
          if (enemy.requiresAlliesTier === 'final_boss') {
            rt.playerDisadvRounds = Math.max(rt.playerDisadvRounds, 2);
          }

          pushDiceRoll({
            id: `dr-edr-${Date.now()}`,
            actorSide: 'enemy',
            actorName: enemy.name,
            actorRole: enemy.difficultyLabel || 'Enemy',
            targetName: characterRef.current.name,
            actionName: ab.name,
            rollKind: 'spell',
            d20,
            modifier: atkBonus,
            total: totalHit,
            targetThreshold: targetDef,
            thresholdLabel,
            outcome: isCrit ? 'CRIT' : hits ? 'HIT' : 'GRAZE',
            effectDiceExpr: ab.damageDice || enemy.damageDice,
            effectTotal: dealt,
            effectLabel: 'Drain Dmg',
            summary: `d20 [${d20}]+${atkBonus}=${totalHit} vs ${thresholdLabel} ${targetDef} · -${dealt} HP, -${manaSap} Mana, Boss +${healGain} HP`,
            timestamp: Date.now(),
          });
          applyDamageToPlayer(dealt, isCrit && hits, ab.name, ab.damageType || 'magic');
          spawnFloatingNumber('enemy', `+${healGain} HP`, 'heal');
          appendLog([
            {
              tone: 'enemy',
              text: `🩸 ${enemy.name}'s ${ab.name} drains ${manaSap} Mana and heals ${enemy.name} for +${healGain} HP (${rt.enemyHp}/${rt.enemyMaxHp})!`,
            },
          ]);
        } else if (ab.kind === 'multi_strike') {
          // Two separate d20 strikes (spread across player & an ally if available, or 2x on player!)
          const strikeTargets: Array<{ kind: 'player' } | { kind: 'ally'; ally: SoloBattleAllyState }> = [];
          if (tauntingAlly) {
            strikeTargets.push({ kind: 'ally', ally: tauntingAlly });
            strikeTargets.push({ kind: 'player' });
          } else if (aliveAllies.length > 0) {
            strikeTargets.push({ kind: 'player' });
            strikeTargets.push({ kind: 'ally', ally: aliveAllies[Math.floor(Math.random() * aliveAllies.length)] });
          } else {
            strikeTargets.push({ kind: 'player' }, { kind: 'player' });
          }

          strikeTargets.forEach((tgt, sIdx) => {
            const d20 = 1 + Math.floor(Math.random() * 20);
            const atkBonus = enemy.attackBonus + totalEnemyAtkBonus;
            const totalHit = d20 + atkBonus;
            const isCrit = d20 === 20;
            if (tgt.kind === 'ally') {
              const aAc = tgt.ally.ac + (tgt.ally.defending ? 3 : 0);
              const hits = d20 > 1 && (isCrit || totalHit >= aAc);
              const dmgRoll = rollDiceExpression(ab.damageDice || enemy.damageDice, totalEnemyDmgBonus, isCrit);
              pushDiceRoll({
                id: `dr-ems-${Date.now()}-${sIdx}`,
                actorSide: 'enemy',
                actorName: enemy.name,
                actorRole: enemy.difficultyLabel || 'Enemy',
                targetName: tgt.ally.name,
                actionName: `${ab.name} (#${sIdx + 1})`,
                rollKind: 'attack',
                d20,
                modifier: atkBonus,
                total: totalHit,
                targetThreshold: aAc,
                thresholdLabel: 'AC',
                outcome: isCrit ? 'CRIT' : hits ? 'HIT' : 'MISS',
                effectDiceExpr: ab.damageDice || enemy.damageDice,
                effectTotal: hits ? dmgRoll.total : 0,
                effectLabel: 'Dmg',
                summary: `d20 [${d20}]+${atkBonus}=${totalHit} vs ${tgt.ally.name} AC ${aAc} · ${hits ? `-${dmgRoll.total}` : 'Missed'}`,
                timestamp: Date.now() + sIdx,
              });
              if (hits) applyDamageToAlly(tgt.ally, dmgRoll.total, isCrit, ab.name);
            } else {
              const hits = d20 > 1 && (isCrit || totalHit >= effectivePlayerAc);
              const dmgRoll = rollDiceExpression(ab.damageDice || enemy.damageDice, totalEnemyDmgBonus, isCrit);
              pushDiceRoll({
                id: `dr-ems-${Date.now()}-${sIdx}`,
                actorSide: 'enemy',
                actorName: enemy.name,
                actorRole: enemy.difficultyLabel || 'Enemy',
                targetName: characterRef.current.name,
                actionName: `${ab.name} (#${sIdx + 1})`,
                rollKind: 'attack',
                d20,
                modifier: atkBonus,
                total: totalHit,
                targetThreshold: effectivePlayerAc,
                thresholdLabel: 'AC',
                outcome: isCrit ? 'CRIT' : hits ? 'HIT' : 'MISS',
                effectDiceExpr: ab.damageDice || enemy.damageDice,
                effectTotal: hits ? dmgRoll.total : 0,
                effectLabel: 'Dmg',
                summary: `d20 [${d20}]+${atkBonus}=${totalHit} vs AC ${effectivePlayerAc} · ${hits ? `-${dmgRoll.total}` : 'Dodged'}`,
                timestamp: Date.now() + sIdx,
              });
              if (hits) applyDamageToPlayer(dmgRoll.total, isCrit, ab.name, ab.damageType || 'physical');
            }
          });
        } else {
          // debuff_strike: jagged hit that inflicts 2 rounds of Disadvantage
          const d20 = 1 + Math.floor(Math.random() * 20);
          const atkBonus = enemy.attackBonus + totalEnemyAtkBonus + 1;
          const totalHit = d20 + atkBonus;
          const isCrit = d20 === 20;
          const hits = d20 > 1 && (isCrit || totalHit >= effectivePlayerAc);
          const dmgRoll = rollDiceExpression(ab.damageDice || enemy.damageDice, totalEnemyDmgBonus, isCrit);
          pushDiceRoll({
            id: `dr-edb-${Date.now()}`,
            actorSide: 'enemy',
            actorName: enemy.name,
            actorRole: enemy.difficultyLabel || 'Enemy',
            targetName: characterRef.current.name,
            actionName: ab.name,
            rollKind: 'attack',
            d20,
            modifier: atkBonus,
            total: totalHit,
            targetThreshold: effectivePlayerAc,
            thresholdLabel: 'AC',
            outcome: isCrit ? 'CRIT' : hits ? 'HIT' : 'MISS',
            effectDiceExpr: ab.damageDice || enemy.damageDice,
            effectTotal: hits ? dmgRoll.total : 0,
            effectLabel: 'Debuff Dmg',
            summary: `d20 [${d20}]+${atkBonus}=${totalHit} vs AC ${effectivePlayerAc} · ${hits ? `-${dmgRoll.total} + DISADVANTAGE` : 'Dodged!'}`,
            timestamp: Date.now(),
          });
          if (hits) {
            rt.playerDisadvRounds = Math.max(rt.playerDisadvRounds, 2);
            applyDamageToPlayer(dmgRoll.total, isCrit, ab.name, ab.damageType || 'physical');
            appendLog([
              {
                tone: 'enemy',
                text: `⚠️ ${ab.name} staggers ${characterRef.current.name} — DISADVANTAGE (-2 AC) for 2 rounds!`,
              },
            ]);
          } else {
            spawnFloatingNumber('player', 'DODGED!', 'miss');
            appendLog([{ tone: 'system', text: `${characterRef.current.name} evades ${enemy.name}'s ${ab.name}!` }]);
          }
        }
      } else {
        // STANDARD ENEMY STRIKE — smart target selection (Taunt > Healer/Exposed Ally ~48% > Player ~52%)
        let chosenAlly: SoloBattleAllyState | null = null;
        if (tauntingAlly) {
          chosenAlly = tauntingAlly;
        } else if (aliveAllies.length > 0 && Math.random() < 0.48) {
          // Prefer healers or lower-HP allies like a clever tabletop DM!
          const sorted = [...aliveAllies].sort((a, b) => {
            const aHealer = a.role === 'Spirit Healer' ? -0.15 : 0;
            const bHealer = b.role === 'Spirit Healer' ? -0.15 : 0;
            return a.hp / a.maxHp + aHealer - (b.hp / b.maxHp + bHealer);
          });
          chosenAlly = sorted[0];
        } else if (downedAllies.length > 0 && aliveAllies.length === 0 && Math.random() < 0.25) {
          chosenAlly = downedAllies[0];
        }

        const d20 = 1 + Math.floor(Math.random() * 20);
        const atkBonus = enemy.attackBonus + totalEnemyAtkBonus;
        const totalHit = d20 + atkBonus;
        const isCrit = d20 === 20;

        if (chosenAlly) {
          const allyEffAc = chosenAlly.status === 'downed' ? 10 : chosenAlly.ac + (chosenAlly.defending ? 3 : 0);
          const hits = d20 > 1 && (isCrit || totalHit >= allyEffAc);

          if (hits) {
            const dmgRoll = rollDiceExpression(enemy.damageDice, totalEnemyDmgBonus, isCrit);
            pushDiceRoll({
              id: `dr-ea-${Date.now()}`,
              actorSide: 'enemy',
              actorName: enemy.name,
              actorRole: enemy.difficultyLabel || 'Enemy',
              targetName: chosenAlly.name,
              actionName: tauntingAlly ? 'Strike (Taunted)' : 'Focused Strike',
              rollKind: 'attack',
              d20,
              modifier: atkBonus,
              total: totalHit,
              targetThreshold: allyEffAc,
              thresholdLabel: 'AC',
              outcome: isCrit ? 'CRIT' : 'HIT',
              effectDiceExpr: enemy.damageDice,
              effectTotal: dmgRoll.total,
              effectLabel: 'Dmg',
              summary: `d20 [${d20}]+${atkBonus}=${totalHit} vs ${chosenAlly.name} AC ${allyEffAc} · -${dmgRoll.total}`,
              timestamp: Date.now(),
            });
            triggerShake(isCrit ? 'heavy' : 'light');
            applyDamageToAlly(chosenAlly, dmgRoll.total, isCrit, 'Focused Strike');
          } else {
            pushDiceRoll({
              id: `dr-ea-${Date.now()}`,
              actorSide: 'enemy',
              actorName: enemy.name,
              actorRole: enemy.difficultyLabel || 'Enemy',
              targetName: chosenAlly.name,
              actionName: 'Focused Strike',
              rollKind: 'attack',
              d20,
              modifier: atkBonus,
              total: totalHit,
              targetThreshold: allyEffAc,
              thresholdLabel: 'AC',
              outcome: 'MISS',
              summary: `d20 [${d20}]+${atkBonus}=${totalHit} vs ${chosenAlly.name} AC ${allyEffAc} — Blocked!`,
              timestamp: Date.now(),
            });
            spawnAllyFloating(chosenAlly.npcId, 'DODGED!', 'miss');
            appendLog([
              {
                tone: 'system',
                text: `${enemy.name} swings at ${chosenAlly.name} (d20 [${d20}]+${atkBonus}=${totalHit} vs AC ${allyEffAc}) — deflected!`,
              },
            ]);
          }
        } else {
          const hits = d20 > 1 && (isCrit || totalHit >= effectivePlayerAc);
          if (hits) {
            const dmgRoll = rollDiceExpression(enemy.damageDice, totalEnemyDmgBonus, isCrit);
            pushDiceRoll({
              id: `dr-ep-${Date.now()}`,
              actorSide: 'enemy',
              actorName: enemy.name,
              actorRole: enemy.difficultyLabel || 'Enemy',
              targetName: characterRef.current.name,
              actionName: 'Strike',
              rollKind: 'attack',
              d20,
              modifier: atkBonus,
              total: totalHit,
              targetThreshold: effectivePlayerAc,
              thresholdLabel: 'AC',
              outcome: isCrit ? 'CRIT' : 'HIT',
              effectDiceExpr: enemy.damageDice,
              effectTotal: dmgRoll.total,
              effectLabel: 'Dmg',
              summary: `d20 [${d20}]+${atkBonus}=${totalHit} vs AC ${effectivePlayerAc} · -${dmgRoll.total}`,
              timestamp: Date.now(),
            });
            applyDamageToPlayer(dmgRoll.total, isCrit, 'Strike', 'physical');
          } else {
            pushDiceRoll({
              id: `dr-ep-${Date.now()}`,
              actorSide: 'enemy',
              actorName: enemy.name,
              actorRole: enemy.difficultyLabel || 'Enemy',
              targetName: characterRef.current.name,
              actionName: 'Strike',
              rollKind: 'attack',
              d20,
              modifier: atkBonus,
              total: totalHit,
              targetThreshold: effectivePlayerAc,
              thresholdLabel: 'AC',
              outcome: 'MISS',
              summary: `d20 [${d20}]+${atkBonus}=${totalHit} vs AC ${effectivePlayerAc} — Dodged!`,
              timestamp: Date.now(),
            });
            spawnFloatingNumber('player', 'MISS!', 'miss');
            appendLog([
              {
                tone: 'system',
                text: `${enemy.name} attacks ${characterRef.current.name} (d20 [${d20}]+${atkBonus}=${totalHit} vs AC ${effectivePlayerAc}) — ${
                  rt.playerDefending ? 'blocked by your Guard!' : 'dodged!'
                }`,
              },
            ]);
          }
        }
      }

      // Telegraph if special will be ready on the enemy's NEXT turn!
      if (rt.enemySpecialCooldown === 0 && rt.playerHp > 0) {
        appendLog([
          {
            tone: 'enemy',
            text: `⚠️ WARNING: ${enemy.name} is gathering power for ${enemy.specialName} on its NEXT turn! Guard, Shield, or Stun!`,
          },
        ]);
      }

      syncStateFromRuntime();

      if (rt.playerHp <= 0) {
        setTimeout(() => {
          if (combatSessionRef.current !== sessionToken) return;
          finishDefeat(enemy);
        }, 560);
        return;
      }

      setTimeout(() => {
        if (combatSessionRef.current !== sessionToken) return;
        setAllyActionNotice(null);
        advanceToNextTurn(sessionToken, 580);
      }, 680);
    },
    [
      advanceToNextTurn,
      appendLog,
      finishDefeat,
      gear.effectiveAc,
      gear.magicResist,
      pushDiceRoll,
      showArcadeBanner,
      spawnAllyFloating,
      spawnFloatingNumber,
      spawnVfxBurst,
      syncStateFromRuntime,
      triggerShake,
    ]
  );

  // Execute a single AI Ally's turn (Alive action OR Downed Death Save Roll!)
  const executeSingleAllyTurn = useCallback(
    (allyId: string, sessionToken: number) => {
      const rt = rtRef.current;
      const enemy = rt.enemy;
      if (!enemy || rt.phase !== 'fighting') return;

      const idx = rt.partyAllies.findIndex((a) => a.npcId === allyId);
      if (idx < 0) {
        advanceToNextTurn(sessionToken, 120);
        return;
      }

      const ally = rt.partyAllies[idx];

      // Skip permanently KILLED allies
      if (ally.status === 'killed') {
        advanceToNextTurn(sessionToken, 100);
        return;
      }

      setActiveTurnActorId(ally.npcId);
      setBusy(true);

      // If DOWNED: roll a visible Death Saving Throw on screen!
      if (ally.status === 'downed') {
        setAllyActionNotice(`${ally.name} rolls a Death Saving Throw...`);
        setTimeout(() => {
          if (combatSessionRef.current !== sessionToken) return;
          const ds = executeAllyDeathSaveTurn(rt.partyAllies[idx]);
          rt.partyAllies[idx] = {
            ...rt.partyAllies[idx],
            status: ds.nextStatus,
            deathSavesSuccess: ds.nextSuccess,
            deathSavesFail: ds.nextFail,
            hp: ds.recoveredHp > 0 ? ds.recoveredHp : 0,
          };
          pushDiceRoll(ds.diceRoll);
          spawnAllyFloating(ally.npcId, ds.floatText, ds.floatKind);
          appendLog([{ tone: ds.nextStatus === 'killed' ? 'enemy' : ds.recoveredHp > 0 ? 'heal' : 'system', text: ds.logLine }]);
          if (ds.nextStatus === 'killed') {
            showArcadeBanner('ALLY FALLEN!', `${ally.name} succumbed to their wounds`, 'crimson');
          }
          syncStateFromRuntime();
          setTimeout(() => {
            if (combatSessionRef.current !== sessionToken) return;
            setAllyActionNotice(null);
            advanceToNextTurn(sessionToken, 520);
          }, 680);
        }, 420);
        return;
      }

      // ALIVE ALLY: tick own cooldowns & clear previous defend stance
      const refreshedAlly: SoloBattleAllyState = {
        ...ally,
        defending: false,
        tauntRounds: Math.max(0, ally.tauntRounds - 1),
        mana: Math.min(ally.maxMana, ally.mana + 1),
        abilities: ally.abilities.map((ab) => ({
          ...ab,
          cooldownRemaining: Math.max(0, ab.cooldownRemaining - 1),
        })),
      };
      rt.partyAllies[idx] = refreshedAlly;
      setAllyActionNotice(`${refreshedAlly.name} (${refreshedAlly.role}) is rolling...`);

      setTimeout(async () => {
        if (combatSessionRef.current !== sessionToken) return;
        const result = executeAllyAiTurn({
          ally: refreshedAlly,
          allAllies: rt.partyAllies,
          playerName: characterRef.current.name,
          playerHp: rt.playerHp,
          playerMaxHp: gear.effectiveMaxHp,
          playerShield: rt.playerShield,
          enemyName: enemy.name,
          enemyHp: rt.enemyHp,
          enemyMaxHp: rt.enemyMaxHp,
          enemyAc: enemy.ac + rt.enemyBonusAc,
          enemyMagicResist: enemy.magicResist + rt.enemyBonusAc,
          enemyStunned: rt.enemyStunned,
          enemyChargingSpecial: rt.enemySpecialCooldown === 0,
        });

        // Push visible Dice Roll telemetry onto the live on-screen roll tray!
        pushDiceRoll(result.diceRoll);

        // Deduct mana, apply cooldown, taunt, or defend stance
        rt.partyAllies[idx] = {
          ...refreshedAlly,
          mana: Math.min(refreshedAlly.maxMana, Math.max(0, refreshedAlly.mana - result.manaSpent + (result.manaRestored || 0))),
          tauntRounds: result.appliedTaunt ? 2 : refreshedAlly.tauntRounds,
          defending: Boolean(result.appliedDefend),
          abilities: refreshedAlly.abilities.map((ab) =>
            ab.id === result.abilityId ? { ...ab, cooldownRemaining: result.cooldownApplied } : ab
          ),
        };

        // Apply Damage to Enemy (absorbs Enemy Shield first!)
        if (result.damageToEnemy > 0) {
          const { absorbed } = applyDamageToEnemyWithShield(rt, result.damageToEnemy);
          spawnVfxBurst('enemy', result.vfxStyle);
          spawnFloatingNumber(
            'enemy',
            absorbed > 0 ? `${result.floatText} (SHIELD)` : result.floatText,
            result.floatKind
          );
          triggerShake(result.isCrit ? 'heavy' : 'light');
          if (!firstBloodDoneRef.current) {
            firstBloodDoneRef.current = true;
            showArcadeBanner('FIRST BLOOD!', `${refreshedAlly.name} draws first blood!`, 'cyan');
          }
          if (result.isCrit) {
            showArcadeBanner('ALLY CRITICAL!', `${refreshedAlly.name} rolled a NAT 20!`, 'gold');
          }
        } else if (result.isMiss) {
          spawnFloatingNumber('enemy', result.floatText, 'miss');
        }

        if (result.appliedStun) {
          rt.enemyStunned = true;
          setEnemyStatus('stunned');
        }

        // Apply Healing / Reviving
        if (result.healAmount > 0) {
          if (result.healTarget === 'player') {
            rt.playerHp = Math.min(gear.effectiveMaxHp, rt.playerHp + result.healAmount);
            spawnVfxBurst('player', 'heal');
            spawnFloatingNumber('player', result.floatText, 'heal');
          } else if (result.healTarget !== 'none') {
            const targetIdx = rt.partyAllies.findIndex((a) => a.npcId === result.healTarget);
            if (targetIdx >= 0 && rt.partyAllies[targetIdx].status !== 'killed') {
              const target = rt.partyAllies[targetIdx];
              rt.partyAllies[targetIdx] = {
                ...target,
                hp: Math.min(target.maxHp, (target.status === 'downed' ? 0 : target.hp) + result.healAmount),
                status: 'alive',
                deathSavesFail: 0,
                deathSavesSuccess: 0,
              };
              spawnAllyFloating(target.npcId, result.floatText, 'heal');
            }
          }
        }

        // Apply Shielding
        if (result.shieldAmount > 0) {
          if (result.shieldTarget === 'player') {
            rt.playerShield += result.shieldAmount;
            spawnVfxBurst('player', 'hextech');
            spawnFloatingNumber('player', result.floatText, 'shield');
          } else if (result.shieldTarget !== 'none') {
            const targetIdx = rt.partyAllies.findIndex((a) => a.npcId === result.shieldTarget);
            if (targetIdx >= 0) {
              rt.partyAllies[targetIdx] = {
                ...rt.partyAllies[targetIdx],
                shield: rt.partyAllies[targetIdx].shield + result.shieldAmount,
              };
              spawnAllyFloating(rt.partyAllies[targetIdx].npcId, result.floatText, 'shield');
            }
          }
        }

        const logBatch: Array<{ tone: CombatLogLine['tone']; text: string }> = [
          {
            tone: result.isCrit ? 'crit' : result.healAmount > 0 || result.shieldAmount > 0 ? 'heal' : 'player',
            text: result.logLine,
          },
        ];
        if (result.quote) {
          logBatch.push({ tone: 'system', text: `${refreshedAlly.name}: ${result.quote}` });
        }
        appendLog(logBatch);
        syncStateFromRuntime();

        if (rt.enemyHp <= 0) {
          setAllyActionNotice(null);
          await finishVictory(enemy, rt.playerHp, rt.playerMana);
          return;
        }

        setTimeout(() => {
          if (combatSessionRef.current !== sessionToken) return;
          setAllyActionNotice(null);
          advanceToNextTurn(sessionToken, 520);
        }, 720);
      }, 460);
    },
    [
      advanceToNextTurn,
      appendLog,
      finishVictory,
      gear.effectiveMaxHp,
      pushDiceRoll,
      showArcadeBanner,
      spawnAllyFloating,
      spawnFloatingNumber,
      spawnVfxBurst,
      syncStateFromRuntime,
      triggerShake,
    ]
  );

  // Main Turn Dispatcher (strictly follows Initiative Turn Order!)
  const runCurrentTurn = useCallback(
    (sessionToken: number) => {
      if (combatSessionRef.current !== sessionToken) return;
      const rt = rtRef.current;
      if (rt.phase !== 'fighting' || !rt.enemy || rt.turnOrder.length === 0) return;

      const currentActor = rt.turnOrder[rt.turnIndex];
      if (!currentActor) return;

      if (currentActor.side === 'player') {
        // Player's turn! Decrement cooldowns, clear previous Guard stance, unlock controls!
        rt.playerDefending = false;
        rt.playerMana = Math.min(gear.effectiveMaxMana, rt.playerMana + 2);
        rt.playerAdvRounds = Math.max(0, rt.playerAdvRounds - 1);
        rt.playerDisadvRounds = Math.max(0, rt.playerDisadvRounds - 1);
        setAbilities((prev) =>
          prev.map((a) => ({ ...a, cooldownRemaining: Math.max(0, a.cooldownRemaining - 1) }))
        );
        setActiveTurnActorId('player');
        setAllyActionNotice(null);
        setBusy(false);
        syncStateFromRuntime();
        return;
      }

      if (currentActor.side === 'enemy') {
        executeEnemyTurn(sessionToken);
        return;
      }

      executeSingleAllyTurn(currentActor.id, sessionToken);
    },
    [executeEnemyTurn, executeSingleAllyTurn, gear.effectiveMaxMana, syncStateFromRuntime]
  );

  useEffect(() => {
    runNextTurnRef.current = runCurrentTurn;
  }, [runCurrentTurn]);

  const initEncounter = useCallback(
    (enemy: SoloEnemyTemplate, ambushMode: SoloAmbushAdvantage = 'normal') => {
      const sessionToken = combatSessionRef.current + 1;
      combatSessionRef.current = sessionToken;
      victoryTriggeredRef.current = false;
      firstBloodDoneRef.current = false;

      const liveChar = characterRef.current;
      const deployedAllies = eligibleBattleAllies
        .filter((a) => selectedAllyIds.includes(a.npcId))
        .slice(0, 3)
        .map((a) => buildBattleAllyState(a, liveChar.level || 1));

      // --- ALLY-ESSENTIAL LATE-GAME & FINAL BOSS SCALING ---
      let scaledMaxHp = enemy.hp;
      let enemyBonusAtk = 0;
      let enemyBonusDmg = 0;
      let enemyBonusAc = 0;
      let dominationWarning: string | null = null;
      const bonusNotes: string[] = [];

      if (enemy.requiresAlliesTier === 'final_boss') {
        if (deployedAllies.length === 0) {
          scaledMaxHp = Math.round(enemy.hp * 1.65);
          enemyBonusAtk = 4;
          enemyBonusDmg = 7;
          enemyBonusAc = 3;
          dominationWarning =
            'DEATH REALM DOMINATION (0 ALLIES!): Fighting Vornak alone is near-impossible (+65% HP, +3 AC/MR, +4 ATK, +7 DMG). Earn allies’ trust (Bond 5+) and deploy a full party!';
          bonusNotes.push(`⚠️ ${dominationWarning}`);
        } else if (deployedAllies.length === 1) {
          scaledMaxHp = Math.round(enemy.hp * 1.32);
          enemyBonusAtk = 2;
          enemyBonusDmg = 4;
          enemyBonusAc = 2;
          dominationWarning =
            'OVERWHELMING IRON LORD (1 ALLY): Fighting Vornak short-handed is brutal (+32% HP, +2 AC/MR, +2 ATK, +4 DMG). Recruit 2–3 Allies!';
          bonusNotes.push(`⚠️ ${dominationWarning}`);
        } else if (deployedAllies.length === 2) {
          scaledMaxHp = Math.round(enemy.hp * 1.12);
          enemyBonusAtk = 1;
          enemyBonusDmg = 2;
          enemyBonusAc = 1;
          dominationWarning =
            'MYTHIC FINAL BOSS (2 ALLIES): Vornak still holds an iron edge (+12% HP, +1 AC/ATK, +2 DMG). Coordinate heals & stuns!';
          bonusNotes.push(`⚠️ ${dominationWarning}`);
        } else {
          // Full 3-ally party: Vornak still fights at full Mythic HP with +1 bonus damage!
          scaledMaxHp = enemy.hp;
          enemyBonusDmg = 1;
          bonusNotes.push(
            `Full Coalition Party Deployed (3 Allies): Vornak’s lone-wolf aura is broken—brace for an epic Mythic Boss battle (${scaledMaxHp} HP)!`
          );
        }

        // Fair Chapter 10 War Effort tactical bonus (capped at -10% max & never below 640 HP so the Main Boss stays brutally challenging!)
        const readiness = computeWarReadiness(progress);
        const runestoneFrac = Math.min(5, progress.runestonesCollected.length) * 0.015; // up to -7.5%
        const sabotageFrac = (progress.flags?.sabotaged_cult_supply ? 0.015 : 0) + (progress.flags?.stole_cult_dispatches ? 0.01 : 0);
        const totalReductionPct = Math.min(0.1, runestoneFrac + sabotageFrac);
        const hpDrop = Math.round(scaledMaxHp * totalReductionPct);
        if (hpDrop > 0 && deployedAllies.length >= 2) {
          scaledMaxHp = Math.max(640, scaledMaxHp - hpDrop);
          bonusNotes.push(`Runestones & War Effort chipped Vornak’s Iron Citadel Ward (-${hpDrop} HP · ${readiness}% Readiness)!`);
        }
      } else if (enemy.requiresAlliesTier === 'late_game') {
        if (deployedAllies.length === 0) {
          scaledMaxHp = Math.round(enemy.hp * 1.45);
          enemyBonusAtk = 3;
          enemyBonusDmg = 5;
          enemyBonusAc = 2;
          dominationWarning =
            'LATE-STORY OVERWHELM (0 ALLIES!): Late-chapter foes crush lone travelers (+45% HP, +2 AC/MR, +3 ATK, +5 DMG). Earn NPC Bond 5+ to recruit allies!';
          bonusNotes.push(`⚠️ ${dominationWarning}`);
        } else if (deployedAllies.length === 1) {
          scaledMaxHp = Math.round(enemy.hp * 1.18);
          enemyBonusAtk = 1;
          enemyBonusDmg = 2;
          enemyBonusAc = 1;
          dominationWarning =
            'OUTNUMBERED (1 ALLY): Bringing at least 2 bonded allies is strongly recommended for late-story bosses (+18% HP, +1 AC/ATK, +2 DMG).';
          bonusNotes.push(`⚠️ ${dominationWarning}`);
        } else {
          scaledMaxHp = enemy.hp;
          bonusNotes.push(
            `Coalition Party Deployed (${deployedAllies.length} Allies): Lone-wolf overwhelm negated — tactical late-game battle (${scaledMaxHp} HP)!`
          );
        }
      } else {
        // Early-to-mid enemies: modest +15% HP per ally so hard-earned allies feel genuinely helpful & rewarding!
        scaledMaxHp = Math.round(enemy.hp * (1 + deployedAllies.length * 0.15));
        if (deployedAllies.length > 0) {
          bonusNotes.push(
            `Party Deployed (${deployedAllies.length} AI Ally${deployedAllies.length > 1 ? 's' : ''}): Enemy reinforced to ${scaledMaxHp} HP & Party Cleave tactics active!`
          );
        }
      }

      const openingShield =
        (progress.flags?.petricite_blessing ? 8 : 0) +
        (progress.flags?.kinkou_ward ? 6 : 0);
      if (openingShield > 0) {
        bonusNotes.push(`Regional Blessings grant +${openingShield} opening Shield!`);
      }

      const startPlayerHp = Math.max(Math.ceil(gear.effectiveMaxHp * 0.55), liveChar.hp || gear.effectiveMaxHp);
      const startPlayerMana = Math.max(Math.ceil(gear.effectiveMaxMana * 0.6), liveChar.mana ?? gear.effectiveMaxMana);

      // --- ROLL INITIATIVE FOR EVERY COMBATANT (HIGHEST GOES FIRST!) ---
      const ambushInitMod = ambushMode === 'advantage' ? 4 : ambushMode === 'disadvantage' ? -4 : 0;
      const pInitMod = playerDexMod + ambushInitMod;
      const pD20 = 1 + Math.floor(Math.random() * 20);
      const playerParticipant: TurnParticipant = {
        id: 'player',
        side: 'player',
        name: liveChar.name,
        roleLabel: `Lv ${liveChar.level} ${liveChar.className}`,
        portraitUrl: liveChar.portrait,
        accentColor: '#0ac8b9',
        initRoll: pD20,
        initMod: pInitMod,
        initTotal: pD20 + pInitMod,
      };

      const enemyInitMod = getEnemyInitMod(enemy) + (ambushMode === 'disadvantage' ? 4 : ambushMode === 'advantage' ? -2 : 0);
      const eD20 = 1 + Math.floor(Math.random() * 20);
      const enemyParticipant: TurnParticipant = {
        id: 'enemy',
        side: 'enemy',
        name: enemy.name,
        roleLabel: enemy.difficultyLabel || 'Boss',
        sigil: enemy.sigil,
        accentColor: '#f43f5e',
        initRoll: eD20,
        initMod: enemyInitMod,
        initTotal: eD20 + enemyInitMod,
      };

      const allyParticipants: TurnParticipant[] = deployedAllies.map((a) => {
        const aD20 = 1 + Math.floor(Math.random() * 20);
        return {
          id: a.npcId,
          side: 'ally',
          name: a.name,
          roleLabel: a.role,
          portraitUrl: a.portraitUrl,
          accentColor: a.accentColor,
          initRoll: aD20,
          initMod: a.initMod,
          initTotal: aD20 + a.initMod,
        };
      });

      const sortedOrder = [playerParticipant, ...allyParticipants, enemyParticipant].sort((a, b) => {
        if (b.initTotal !== a.initTotal) return b.initTotal - a.initTotal;
        if (b.initMod !== a.initMod) return b.initMod - a.initMod;
        return a.side === 'player' ? -1 : 1;
      });

      const initRollsTelemetry: SoloDiceRollTelemetry[] = sortedOrder.map((p, idx) => ({
        id: `dr-init-${Date.now()}-${idx}`,
        actorSide: p.side,
        actorName: p.name,
        actorRole: p.roleLabel,
        actionName: 'Initiative Roll',
        rollKind: 'initiative',
        d20: p.initRoll,
        modifier: p.initMod,
        total: p.initTotal,
        outcome: 'INIT',
        summary: `Init #${idx + 1}: d20 [${p.initRoll}] ${p.initMod >= 0 ? `+ ${p.initMod}` : `- ${Math.abs(p.initMod)}`} = ${p.initTotal}`,
        timestamp: Date.now() - idx,
      }));

      rtRef.current = {
        phase: 'fighting',
        enemy,
        enemyHp: scaledMaxHp,
        enemyMaxHp: scaledMaxHp,
        enemyShield: 0,
        enemyStunned: false,
        enemyEnraged: false,
        enemySpecialCooldown: getEnemySpecialCooldownMax(enemy) - 1, // First special arrives cleanly on Round 2 or 3
        enemyAbilityCooldowns: Object.fromEntries(
          getEnemyTacticalAbilities(enemy).map((ab, idx) => [ab.id, idx === 0 ? 1 : 2])
        ),
        enemyBonusAtk,
        enemyBonusDmg,
        enemyBonusAc,
        enemyDominationWarning: dominationWarning,
        playerHp: startPlayerHp,
        playerMana: startPlayerMana,
        playerShield: openingShield,
        playerDefending: false,
        playerAdvRounds: ambushMode === 'advantage' ? 2 : 0,
        playerDisadvRounds: ambushMode === 'disadvantage' ? 2 : 0,
        partyAllies: deployedAllies,
        turnOrder: sortedOrder,
        turnIndex: 0,
        round: 1,
      };

      setSelectedEnemy(enemy);
      setEnemyDominationWarning(dominationWarning);
      setEnemyBonusAcDisplay(enemyBonusAc);
      setPhase('fighting');
      setEnemyStatus('none');
      setPlayerStatus(ambushMode === 'disadvantage' ? 'poisoned' : 'none');
      setAbilities(buildLeagueAbilityKit(liveChar.className, liveChar.level || 1));
      setPotionsUsed(0);
      setUsedAllyIds([]);
      setRewardBanner([]);
      setLootSummaryItems([]);
      setSavingRewards(false);
      setFloatingNumbers([]);
      setVfxBursts([]);
      setAllyFloatingMap({});
      setRecentDiceRolls(initRollsTelemetry);
      setBusy(true);
      syncStateFromRuntime();

      const firstActor = sortedOrder[0];
      const initSummaryText = sortedOrder.map((p, i) => `#${i + 1} ${p.name} (${p.initTotal})`).join(' → ');

      const initLines: CombatLogLine[] = [
        { id: 'init-0', tone: 'crit', text: `🎲 INITIATIVE ROLLED! Turn Order: ${initSummaryText}` },
        { id: 'init-1', tone: 'system', text: `Combat initiated against ${enemy.name} (${enemy.title})!` },
        { id: 'init-2', tone: 'enemy', text: enemy.taunt },
        ...bonusNotes.map((n, idx) => ({ id: `bonus-${idx}`, tone: 'heal' as const, text: n })),
      ];
      setLog(initLines);

      showArcadeBanner(
        ambushMode === 'advantage'
          ? 'AMBUSH ADVANTAGE!'
          : ambushMode === 'disadvantage'
            ? 'AMBUSHED!'
            : 'ROLL INITIATIVE!',
        `${firstActor.name} wins Initiative (${firstActor.initTotal}) & goes FIRST!`,
        firstActor.side === 'enemy' ? 'crimson' : 'gold'
      );

      // Start the turn order after a short beat so the player sees who won initiative!
      setTimeout(() => {
        if (combatSessionRef.current !== sessionToken) return;
        runNextTurnRef.current(sessionToken);
      }, 950);
    },
    [eligibleBattleAllies, gear.effectiveMaxHp, gear.effectiveMaxMana, playerDexMod, progress, selectedAllyIds, showArcadeBanner, syncStateFromRuntime]
  );

  useEffect(() => {
    if (activeStoryEnemy) {
      initEncounter(activeStoryEnemy, ambushAdvantage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStoryEnemy?.id, ambushAdvantage]);

  const isPlayerTurn = phase === 'fighting' && activeTurnActorId === 'player' && !busy;

  // --- PLAYER ACTION 1: WEAPON STRIKE (d20 vs Enemy AC) ---
  const handleWeaponAttack = async () => {
    const rt = rtRef.current;
    if (!isPlayerTurn || !rt.enemy) return;
    const sessionToken = combatSessionRef.current;
    const enemy = rt.enemy;
    setBusy(true);

    const d20 = 1 + Math.floor(Math.random() * 20);
    const atkBonus = gear.attackBonus + (rt.playerAdvRounds > 0 ? 2 : 0);
    const totalToHit = d20 + atkBonus;
    const isCrit = d20 === 20;
    const targetAc = enemy.ac + rt.enemyBonusAc;
    const hits = d20 > 1 && (isCrit || totalToHit >= targetAc);

    if (hits) {
      const dmgRoll = rollDiceExpression(primaryWeapon.damageDice || '1d8', Math.floor(gear.attackBonus / 2), isCrit);
      applyDamageToEnemyWithShield(rt, dmgRoll.total);

      pushDiceRoll({
        id: `dr-pw-${Date.now()}`,
        actorSide: 'player',
        actorName: character.name,
        actorRole: character.className,
        targetName: enemy.name,
        actionName: primaryWeapon.name,
        rollKind: 'attack',
        d20,
        modifier: atkBonus,
        total: totalToHit,
        targetThreshold: targetAc,
        thresholdLabel: 'AC',
        outcome: isCrit ? 'CRIT' : 'HIT',
        effectDiceExpr: primaryWeapon.damageDice || '1d8',
        effectTotal: dmgRoll.total,
        effectLabel: `${primaryWeapon.damageType || 'Physical'} Dmg`,
        summary: `d20 [${d20}]+${atkBonus}=${totalToHit} vs AC ${targetAc} · -${dmgRoll.total}`,
        timestamp: Date.now(),
      });

      triggerShake(isCrit ? 'heavy' : 'light');
      spawnVfxBurst('enemy', 'slash');
      spawnFloatingNumber('enemy', isCrit ? `CRIT -${dmgRoll.total}!` : `-${dmgRoll.total}`, isCrit ? 'crit' : 'physical');

      if (!firstBloodDoneRef.current) {
        firstBloodDoneRef.current = true;
        showArcadeBanner('FIRST BLOOD!', `${character.name} draws first blood!`, 'cyan');
      }
      if (isCrit) {
        showArcadeBanner('CRITICAL STRIKE!', `NAT 20 · ${dmgRoll.total} damage!`, 'gold');
      }

      appendLog([
        {
          tone: isCrit ? 'crit' : 'player',
          text: `${character.name} strikes with ${primaryWeapon.name} (d20 [${d20}]+${atkBonus}=${totalToHit} vs AC ${targetAc}) for ${dmgRoll.total} dmg${isCrit ? ' — NAT 20 CRIT!' : '!'}`,
        },
      ]);
    } else {
      pushDiceRoll({
        id: `dr-pw-${Date.now()}`,
        actorSide: 'player',
        actorName: character.name,
        actorRole: character.className,
        targetName: enemy.name,
        actionName: primaryWeapon.name,
        rollKind: 'attack',
        d20,
        modifier: atkBonus,
        total: totalToHit,
        targetThreshold: targetAc,
        thresholdLabel: 'AC',
        outcome: 'MISS',
        summary: `d20 [${d20}]+${atkBonus}=${totalToHit} vs AC ${targetAc} — Miss`,
        timestamp: Date.now(),
      });
      spawnFloatingNumber('enemy', 'MISS!', 'miss');
      appendLog([
        {
          tone: 'player',
          text: `${character.name} swings ${primaryWeapon.name} (d20 [${d20}]+${atkBonus}=${totalToHit} vs AC ${targetAc}) — ${d20 === 1 ? 'NAT 1 fumble!' : 'blocked!'}`,
        },
      ]);
    }

    syncStateFromRuntime();
    if (rt.enemyHp <= 0) {
      await finishVictory(enemy, rt.playerHp, rt.playerMana);
      return;
    }
    advanceToNextTurn(sessionToken, 680);
  };

  // --- PLAYER ACTION 2: LEAGUE Q/W/E/R ABILITIES (WITH GENUINE D20 HIT/SAVE ROLLS!) ---
  const handleUseAbility = async (ab: LeagueAbilitySlot) => {
    const rt = rtRef.current;
    if (!isPlayerTurn || !rt.enemy) return;
    if (ab.cooldownRemaining > 0 || rt.playerMana < ab.manaCost) return;

    const sessionToken = combatSessionRef.current;
    const enemy = rt.enemy;
    setBusy(true);

    rt.playerMana = Math.max(0, rt.playerMana - ab.manaCost);
    setAbilities((prev) =>
      prev.map((slot) => (slot.key === ab.key ? { ...slot, cooldownRemaining: slot.cooldownMax } : slot))
    );

    if (ab.damageType === 'heal') {
      const healRoll = rollDiceExpression(ab.diceExpr, Math.floor(gear.abilityPower / 5));
      rt.playerHp = Math.min(gear.effectiveMaxHp, rt.playerHp + healRoll.total);
      pushDiceRoll({
        id: `dr-pa-${Date.now()}`,
        actorSide: 'player',
        actorName: character.name,
        actorRole: character.className,
        actionName: `[${ab.key}] ${ab.name}`,
        rollKind: 'heal',
        outcome: 'HEAL',
        effectDiceExpr: ab.diceExpr,
        effectTotal: healRoll.total,
        effectLabel: 'HP Healed',
        summary: `Healed +${healRoll.total} HP`,
        timestamp: Date.now(),
      });
      spawnVfxBurst('player', 'heal');
      spawnFloatingNumber('player', `+${healRoll.total} HP`, 'heal');
      appendLog([{ tone: 'heal', text: `${character.name} casts [${ab.key}] ${ab.name} — restores +${healRoll.total} HP!` }]);
      syncStateFromRuntime();
      advanceToNextTurn(sessionToken, 680);
      return;
    }

    if (ab.damageType === 'shield') {
      const shieldRoll = rollDiceExpression(ab.diceExpr, Math.floor(gear.abilityPower / 5));
      rt.playerShield += shieldRoll.total;
      pushDiceRoll({
        id: `dr-pa-${Date.now()}`,
        actorSide: 'player',
        actorName: character.name,
        actorRole: character.className,
        actionName: `[${ab.key}] ${ab.name}`,
        rollKind: 'shield',
        outcome: 'SHIELD',
        effectDiceExpr: ab.diceExpr,
        effectTotal: shieldRoll.total,
        effectLabel: 'Shield',
        summary: `Gained +${shieldRoll.total} Shield`,
        timestamp: Date.now(),
      });
      spawnVfxBurst('player', 'hextech');
      spawnFloatingNumber('player', `+${shieldRoll.total} SHIELD`, 'shield');
      appendLog([{ tone: 'heal', text: `${character.name} casts [${ab.key}] ${ab.name} — raises +${shieldRoll.total} Shield!` }]);
      syncStateFromRuntime();
      advanceToNextTurn(sessionToken, 680);
      return;
    }

    // Offensive ability: Roll d20 + Spell/Attack Mod vs Enemy AC or MR!
    const d20 = 1 + Math.floor(Math.random() * 20);
    const isMagic = ab.damageType === 'magic';
    const mod = (isMagic ? playerSpellMod : gear.attackBonus) + (rt.playerAdvRounds > 0 ? 2 : 0) + (ab.key === 'R' ? 1 : 0);
    const total = d20 + mod;
    const isCrit = d20 === 20;
    const targetDef = (isMagic ? enemy.magicResist : enemy.ac) + rt.enemyBonusAc;
    const thresholdLabel: 'AC' | 'MR' = isMagic ? 'MR' : 'AC';
    const fullHit = d20 > 1 && (isCrit || total >= targetDef);

    const rawRoll = rollDiceExpression(ab.diceExpr, Math.floor(gear.abilityPower / 5), isCrit);
    const finalDmg = fullHit
      ? rawRoll.total
      : ab.key === 'R' || isMagic
        ? d20 === 1
          ? 0
          : Math.max(2, Math.floor(rawRoll.total * 0.4)) // Grazing spell damage on non-fumble miss
        : 0;

    let appliedStun = false;
    if (fullHit && ab.statusApplied === 'Stunned') {
      const saveDc = 12 + Math.min(5, Math.floor(mod / 2));
      const eSave = 1 + Math.floor(Math.random() * 20) + Math.max(1, Math.floor((enemy.magicResist - 10) / 2) + 2);
      if (isCrit || eSave < saveDc) {
        appliedStun = true;
        rt.enemyStunned = true;
        setEnemyStatus('stunned');
      }
    }

    pushDiceRoll({
      id: `dr-pa-${Date.now()}`,
      actorSide: 'player',
      actorName: character.name,
      actorRole: character.className,
      targetName: enemy.name,
      actionName: `[${ab.key}] ${ab.name}`,
      rollKind: 'spell',
      d20,
      modifier: mod,
      total,
      targetThreshold: targetDef,
      thresholdLabel,
      outcome: isCrit ? 'CRIT' : appliedStun ? 'STUNNED' : fullHit ? 'HIT' : finalDmg > 0 ? 'GRAZE' : 'MISS',
      effectDiceExpr: ab.diceExpr,
      effectTotal: finalDmg,
      effectLabel: `${ab.damageType.toUpperCase()} Dmg`,
      summary: `d20 [${d20}]+${mod}=${total} vs ${thresholdLabel} ${targetDef} · ${
        fullHit ? `-${finalDmg}${appliedStun ? ' + STUN' : ''}` : finalDmg > 0 ? `Graze -${finalDmg}` : 'Missed!'
      }`,
      timestamp: Date.now(),
    });

    if (finalDmg > 0) {
      applyDamageToEnemyWithShield(rt, finalDmg);
      const burstStyle: VfxBurst['style'] =
        ab.key === 'R' ? 'lightning' : isMagic ? 'hextech' : ab.damageType === 'true' ? 'spectral' : 'slash';
      spawnVfxBurst('enemy', burstStyle);
      spawnFloatingNumber(
        'enemy',
        isCrit ? `CRIT -${finalDmg}!` : fullHit ? `-${finalDmg}` : `GRAZE -${finalDmg}`,
        isCrit ? 'crit' : isMagic ? 'magic' : ab.damageType === 'true' ? 'hextech' : 'physical'
      );
      triggerShake(ab.key === 'R' || isCrit ? 'heavy' : 'light');

      if (ab.key === 'R' && fullHit) {
        showArcadeBanner(`ULTIMATE: ${ab.name.toUpperCase()}`, `${finalDmg} ${ab.damageType} damage!`, 'gold');
      } else if (!firstBloodDoneRef.current) {
        firstBloodDoneRef.current = true;
        showArcadeBanner('FIRST BLOOD!', `${character.name} unleashes ${ab.name}!`, 'cyan');
      }

      if (ab.statusApplied === 'Ignited' && fullHit) setEnemyStatus('burning');
      else if (ab.statusApplied === 'Slowed' && fullHit) setEnemyStatus('frozen');

      appendLog([
        {
          tone: isCrit || ab.key === 'R' ? 'crit' : 'player',
          text: `${character.name} casts [${ab.key}] ${ab.name} (d20 [${d20}]+${mod}=${total} vs ${thresholdLabel} ${targetDef}) — ${
            fullHit ? `hits for ${finalDmg} ${ab.damageType} dmg` : `grazes for ${finalDmg} dmg`
          }${appliedStun ? ' & STUNS enemy!' : '!'}`,
        },
      ]);
    } else {
      spawnFloatingNumber('enemy', 'MISS!', 'miss');
      appendLog([
        {
          tone: 'player',
          text: `${character.name} casts [${ab.key}] ${ab.name} (d20 [${d20}]+${mod}=${total} vs ${thresholdLabel} ${targetDef}) — ${enemy.name} avoids it completely!`,
        },
      ]);
    }

    syncStateFromRuntime();
    if (rt.enemyHp <= 0) {
      await finishVictory(enemy, rt.playerHp, rt.playerMana);
      return;
    }
    advanceToNextTurn(sessionToken, 680);
  };

  // --- PLAYER ACTION 3: TACTICAL GUARD STANCE (+4 AC, +Shield, +4 Mana) ---
  const handleGuardStance = () => {
    const rt = rtRef.current;
    if (!isPlayerTurn || !rt.enemy) return;
    const sessionToken = combatSessionRef.current;
    setBusy(true);

    const shieldRoll = rollDiceExpression('1d8+4', Math.floor((character.level || 1) / 2));
    rt.playerDefending = true;
    rt.playerShield += shieldRoll.total;
    rt.playerMana = Math.min(gear.effectiveMaxMana, rt.playerMana + 4);

    pushDiceRoll({
      id: `dr-pg-${Date.now()}`,
      actorSide: 'player',
      actorName: character.name,
      actorRole: character.className,
      actionName: 'Tactical Guard Stance',
      rollKind: 'defend',
      outcome: 'DEFEND',
      effectDiceExpr: '1d8+4',
      effectTotal: shieldRoll.total,
      effectLabel: 'Shield · +4 AC · +4 MP',
      summary: `Braced! +4 AC until next turn, +${shieldRoll.total} Shield, +4 Mana`,
      timestamp: Date.now(),
    });

    spawnVfxBurst('player', 'hextech');
    spawnFloatingNumber('player', `GUARD +${shieldRoll.total}`, 'shield');
    appendLog([
      {
        tone: 'heal',
        text: `${character.name} takes a Tactical Guard Stance (+4 AC until next turn, +${shieldRoll.total} Shield, +4 Mana)!`,
      },
    ]);

    syncStateFromRuntime();
    advanceToNextTurn(sessionToken, 650);
  };

  // --- PLAYER ACTION 4: FIELD HEALTH POTION (Self Heal OR Revive Downed Ally!) ---
  const handleDrinkFieldPotion = () => {
    const rt = rtRef.current;
    if (!isPlayerTurn || !rt.enemy || potionsUsed >= 2) return;
    const sessionToken = combatSessionRef.current;
    setBusy(true);

    const healRoll = rollDiceExpression('2d8+6', Math.floor((character.level || 1) / 2));
    rt.playerHp = Math.min(gear.effectiveMaxHp, rt.playerHp + healRoll.total);
    setPotionsUsed((p) => p + 1);

    pushDiceRoll({
      id: `dr-pot-${Date.now()}`,
      actorSide: 'player',
      actorName: character.name,
      actorRole: character.className,
      actionName: 'Field Health Potion',
      rollKind: 'heal',
      outcome: 'HEAL',
      effectDiceExpr: '2d8+6',
      effectTotal: healRoll.total,
      effectLabel: 'HP Restored',
      summary: `Drank Field Potion (+${healRoll.total} HP)`,
      timestamp: Date.now(),
    });

    spawnVfxBurst('player', 'heal');
    spawnFloatingNumber('player', `+${healRoll.total} HP`, 'heal');
    appendLog([{ tone: 'heal', text: `${character.name} drinks a Field Health Potion (+${healRoll.total} HP)!` }]);
    syncStateFromRuntime();
    advanceToNextTurn(sessionToken, 650);
  };

  const handleReviveDownedAlly = (allyId: string) => {
    const rt = rtRef.current;
    if (!isPlayerTurn || !rt.enemy || potionsUsed >= 2) return;
    const idx = rt.partyAllies.findIndex((a) => a.npcId === allyId);
    if (idx < 0 || rt.partyAllies[idx].status !== 'downed') return;

    const sessionToken = combatSessionRef.current;
    setBusy(true);

    const target = rt.partyAllies[idx];
    const healRoll = rollDiceExpression('2d6+6', 0);
    const restored = Math.min(target.maxHp, healRoll.total);
    rt.partyAllies[idx] = {
      ...target,
      hp: restored,
      status: 'alive',
      deathSavesFail: 0,
      deathSavesSuccess: 0,
    };
    setPotionsUsed((p) => p + 1);

    pushDiceRoll({
      id: `dr-rev-${Date.now()}`,
      actorSide: 'player',
      actorName: character.name,
      actorRole: character.className,
      targetName: target.name,
      actionName: 'Field Potion Revive',
      rollKind: 'heal',
      outcome: 'REVIVED',
      effectDiceExpr: '2d6+6',
      effectTotal: restored,
      effectLabel: 'HP Revive',
      summary: `Revived downed ${target.name} (+${restored} HP)!`,
      timestamp: Date.now(),
    });

    spawnAllyFloating(target.npcId, `REVIVED +${restored}`, 'heal');
    appendLog([
      {
        tone: 'heal',
        text: `${character.name} rushes over with a Field Potion and REVIVES ${target.name} (+${restored} HP)!`,
      },
    ]);
    syncStateFromRuntime();
    advanceToNextTurn(sessionToken, 680);
  };

  // --- CHAPTER 9 & 10 WAR COALITION COMMAND (Fair Tactical Turn with Visible d20 Roll!) ---
  const handleCallAllyAssist = async (ally: SoloAllyDef) => {
    const rt = rtRef.current;
    if (!isPlayerTurn || !rt.enemy || usedAllyIds.includes(ally.npcId)) return;
    const sessionToken = combatSessionRef.current;
    const enemy = rt.enemy;
    setBusy(true);
    setUsedAllyIds((prev) => [...prev, ally.npcId]);

    showArcadeBanner(`COALITION: ${ally.name.toUpperCase()}`, ally.finaleAssistName, 'gold');

    if (ally.finaleAssistKind === 'heal') {
      const roll = rollDiceExpression('2d8+8', 0);
      rt.playerHp = Math.min(gear.effectiveMaxHp, rt.playerHp + roll.total);
      rt.playerMana = Math.min(gear.effectiveMaxMana, rt.playerMana + 6);
      pushDiceRoll({
        id: `dr-co-${Date.now()}`,
        actorSide: 'ally',
        actorName: ally.name,
        actorRole: 'War Coalition',
        actionName: ally.finaleAssistName,
        rollKind: 'heal',
        outcome: 'HEAL',
        effectDiceExpr: '2d8+8',
        effectTotal: roll.total,
        effectLabel: 'HP + 6 MP',
        summary: `Coalition Heal: +${roll.total} HP & +6 Mana`,
        timestamp: Date.now(),
      });
      spawnVfxBurst('player', 'heal');
      spawnFloatingNumber('player', `+${roll.total} HP`, 'heal');
      appendLog([{ tone: 'heal', text: `[COALITION] ${ally.name}: ${ally.finaleQuote} (+${roll.total} HP & +6 MP)` }]);
    } else if (ally.finaleAssistKind === 'shield') {
      const roll = rollDiceExpression('2d6+10', 0);
      rt.playerShield += roll.total;
      pushDiceRoll({
        id: `dr-co-${Date.now()}`,
        actorSide: 'ally',
        actorName: ally.name,
        actorRole: 'War Coalition',
        actionName: ally.finaleAssistName,
        rollKind: 'shield',
        outcome: 'SHIELD',
        effectDiceExpr: '2d6+10',
        effectTotal: roll.total,
        effectLabel: 'Shield',
        summary: `Coalition Ward: +${roll.total} Shield`,
        timestamp: Date.now(),
      });
      spawnVfxBurst('player', 'hextech');
      spawnFloatingNumber('player', `+${roll.total} SHIELD`, 'shield');
      appendLog([{ tone: 'heal', text: `[COALITION] ${ally.name}: ${ally.finaleQuote} (+${roll.total} Shield)` }]);
    } else {
      const d20 = 1 + Math.floor(Math.random() * 20);
      const total = d20 + 6;
      const isCrit = d20 === 20;
      const hit = d20 > 1 && (isCrit || total >= enemy.ac);
      const dmgRoll = rollDiceExpression('2d8+4', 0, isCrit);
      const dmg = hit ? dmgRoll.total : Math.max(4, Math.floor(dmgRoll.total * 0.45));
      applyDamageToEnemyWithShield(rt, dmg);
      if (hit && ally.finaleAssistKind === 'stun_burst') {
        rt.enemyStunned = true;
        setEnemyStatus('stunned');
      }
      pushDiceRoll({
        id: `dr-co-${Date.now()}`,
        actorSide: 'ally',
        actorName: ally.name,
        actorRole: 'War Coalition',
        targetName: enemy.name,
        actionName: ally.finaleAssistName,
        rollKind: 'spell',
        d20,
        modifier: 6,
        total,
        targetThreshold: enemy.ac,
        thresholdLabel: 'AC',
        outcome: isCrit ? 'CRIT' : hit ? 'HIT' : 'GRAZE',
        effectDiceExpr: '2d8+4',
        effectTotal: dmg,
        effectLabel: 'Coalition Dmg',
        summary: `d20 [${d20}]+6=${total} vs AC ${enemy.ac} · -${dmg}`,
        timestamp: Date.now(),
      });
      spawnVfxBurst('enemy', 'lightning');
      spawnFloatingNumber('enemy', `-${dmg}`, isCrit ? 'crit' : 'hextech');
      triggerShake('heavy');
      appendLog([{ tone: 'crit', text: `[COALITION] ${ally.name} unleashes ${ally.finaleAssistName} (d20 [${d20}]+6=${total}) for ${dmg} dmg!` }]);
    }

    syncStateFromRuntime();
    if (rt.enemyHp <= 0) {
      await finishVictory(enemy, rt.playerHp, rt.playerMana);
      return;
    }
    advanceToNextTurn(sessionToken, 720);
  };

  const regionBg = selectedEnemy
    ? soloAssets[`bg:${selectedEnemy.regionId}`]?.dataUrl || SOLO_REGIONS[selectedEnemy.regionId]?.defaultBg
    : soloAssets['bg:lobby']?.dataUrl || SOLO_REGIONS.piltover.defaultBg;

  // ==================== ARENA SELECTOR SCREEN ====================
  if (phase === 'select' || !selectedEnemy) {
    return (
      <div className="space-y-4">
        <div className="bg-[#07111e]/95 border border-[#c89b3c]/55 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f0e6d2] flex items-center gap-2">
              <Swords className="w-5 h-5 text-[#c89b3c]" />
              Solo Battle Arena · Tactical Contracts &amp; Boss Trials
            </h2>
            <p className="text-xs text-[#a0b0c8] mt-0.5">
              Turn-based tabletop combat with Initiative rolls, live on-screen dice, telegraphed boss specials, and real ally Death Saves. Loot saves directly to your Inventory!
            </p>
          </div>
          <div className="text-xs font-mono text-emerald-300 bg-emerald-950/50 border border-emerald-500/45 px-3 py-1.5 rounded-lg whitespace-nowrap">
            Solo Wins: {progress.battlesWonSolo || 0}
          </div>
        </div>

        {/* RECRUITED AI BATTLE COMPANION PARTY SELECTOR */}
        <div className="bg-[#061324]/95 border border-[#0ac8b9]/45 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#facc15] uppercase tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0ac8b9]" />
                <span>Recruited AI Battle Party ({selectedAllyIds.length}/3 Active)</span>
              </h3>
              <p className="text-[11px] text-[#a0b0c8] mt-0.5">
                Allies roll Initiative &amp; d20 attacks on screen like real players—and can be Downed or Killed if overwhelmed! Enemies scale +25% HP per ally deployed.
              </p>
            </div>
            <span className="text-[10px] font-mono px-2.5 py-1 rounded-md bg-[#040c18] border border-[#1e3550] text-[#0ac8b9]">
              {eligibleBattleAllies.length} Companion{eligibleBattleAllies.length === 1 ? '' : 's'} Unlocked
            </span>
          </div>

          {eligibleBattleAllies.length === 0 ? (
            <div className="bg-[#040b14]/85 border border-[#1e3550] rounded-lg p-3 text-xs text-[#a0b0c8]">
              No allies recruited yet. Progress through Story Mode, complete Loyalty Side Quests, or raise an NPC&rsquo;s Trust to 3+ to recruit battle companions!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {eligibleBattleAllies.map((ally) => {
                const isSelected = selectedAllyIds.includes(ally.npcId);
                return (
                  <button
                    key={ally.npcId}
                    type="button"
                    onClick={() => toggleAllySelection(ally.npcId)}
                    className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#0e263d] to-[#081a2c] border-[#0ac8b9] shadow-[0_0_14px_rgba(10,200,185,0.22)]'
                        : 'bg-[#040c18]/80 border-[#1e3550] hover:border-[#c89b3c]/70 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div
                      className="w-10 h-10 rounded-lg overflow-hidden border-2 bg-[#010a13] shrink-0"
                      style={{ borderColor: isSelected ? ally.accentColor : '#334155' }}
                    >
                      {ally.portraitUrl ? (
                        <img src={ally.portraitUrl} alt={ally.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-display text-sm font-bold text-[#facc15]">
                          {ally.name.slice(0, 1)}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-white truncate">{ally.name}</span>
                        {isSelected && (
                          <span className="w-4 h-4 rounded-full bg-[#0ac8b9] text-[#010a13] flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono truncate" style={{ color: ally.accentColor }}>
                        {ally.role}
                      </div>
                      <div className="text-[9px] font-mono text-[#7c92ae] truncate">{ally.sourceLabel}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {ARENA_STANDALONE_ENEMIES.map((enemy) => (
            <div
              key={enemy.id}
              className="bg-[#07111e]/95 border border-[#1e3550] hover:border-[#c89b3c]/75 rounded-xl overflow-hidden flex flex-col justify-between transition-colors"
            >
              <div className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-11 h-11 rounded-lg border flex items-center justify-center text-xl shrink-0 bg-[#040b14]"
                      style={{ borderColor: enemy.portraitTint }}
                    >
                      {enemy.sigil}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-[#f0e6d2] truncate">{enemy.name}</h3>
                      <div className="text-[11px] font-mono text-[#0ac8b9] truncate">{enemy.title}</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#040b14] border border-[#1e3550] text-[10px] font-mono text-amber-300 shrink-0 tabular-nums">
                    HP {enemy.hp} · AC {enemy.ac}
                  </span>
                </div>

                <p className="text-xs text-[#a0b0c8] italic">{enemy.taunt}</p>

                <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-500/40 text-amber-200 tabular-nums">
                    +{enemy.xpReward} XP
                  </span>
                  <span className="px-2 py-0.5 rounded bg-yellow-950/60 border border-yellow-500/40 text-yellow-200 tabular-nums">
                    +{enemy.goldReward} GG
                  </span>
                  {enemy.lootItemName && (
                    <span className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 truncate max-w-[175px]">
                      Loot: {enemy.lootItemName}
                    </span>
                  )}
                  {enemy.lootWeapon && (
                    <span className="px-2 py-0.5 rounded bg-purple-950/60 border border-purple-500/45 text-purple-200">
                      Weapon Drop
                    </span>
                  )}
                </div>
              </div>

              <div className="px-4 py-3 bg-[#040b14]/80 border-t border-[#1e3550]">
                <button
                  type="button"
                  onClick={() => initEncounter(enemy, 'normal')}
                  className="w-full py-2 rounded-lg bg-gradient-to-r from-[#2c1518] to-[#1a0b0e] hover:from-[#401d22] hover:to-[#291015] border border-rose-500/70 text-rose-100 font-display text-xs font-bold uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>Roll Initiative &amp; Fight</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ==================== ACTIVE COMBAT STAGE ====================
  const playerHpPct = Math.max(0, Math.min(100, Math.round((playerHp / Math.max(1, gear.effectiveMaxHp)) * 100)));
  const playerManaPct = Math.max(0, Math.min(100, Math.round((playerMana / Math.max(1, gear.effectiveMaxMana)) * 100)));
  const enemyHpPct = Math.max(0, Math.min(100, Math.round((enemyHp / Math.max(1, enemyMaxHp)) * 100)));
  const latestRoll = recentDiceRolls[0] || null;
  const enemyChargingNext = enemySpecialCd === 0 && !enemyStunned;

  const renderCardOverlays = (target: 'player' | 'enemy') => {
    const nums = floatingNumbers.filter((f) => f.target === target);
    const bursts = vfxBursts.filter((b) => b.target === target);

    return (
      <div className="pointer-events-none absolute inset-0 z-30 overflow-visible flex items-center justify-center">
        {bursts.map((burst) => (
          <div key={burst.id} className="absolute inset-0 flex items-center justify-center">
            {burst.style === 'slash' && (
              <svg viewBox="0 0 120 120" className="w-32 h-32 solo-vfx-slash">
                <path d="M 12 104 Q 60 44 108 12" stroke="#ef4444" strokeWidth="8" strokeLinecap="round" fill="none" />
                <path d="M 18 100 Q 60 48 104 18" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" fill="none" />
              </svg>
            )}
            {(burst.style === 'hextech' || burst.style === 'spectral') && (
              <div
                className="w-28 h-28 rounded-full border-4 border-dashed solo-vfx-rune-ring"
                style={{
                  borderColor: burst.style === 'spectral' ? '#10b981' : '#0ac8b9',
                  boxShadow:
                    burst.style === 'spectral'
                      ? '0 0 28px rgba(16,185,129,0.85)'
                      : '0 0 28px rgba(10,200,185,0.85)',
                }}
              />
            )}
            {burst.style === 'lightning' && (
              <svg viewBox="0 0 100 100" className="w-28 h-28 solo-vfx-slash">
                <polyline
                  points="58,6 32,46 56,48 36,94"
                  fill="none"
                  stroke="#facc15"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            {burst.particles.map((pt, idx) => (
              <span
                key={idx}
                className="absolute rounded-full solo-vfx-particle"
                style={
                  {
                    width: `${pt.size}px`,
                    height: `${pt.size}px`,
                    backgroundColor: pt.color,
                    boxShadow: `0 0 10px ${pt.color}`,
                    '--tx': `${pt.tx}px`,
                    '--ty': `${pt.ty}px`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        ))}

        {nums.map((item) => {
          const colorClass =
            item.kind === 'crit'
              ? 'text-[#facc15] text-3xl sm:text-4xl drop-shadow-[0_0_16px_rgba(250,204,21,0.95)]'
              : item.kind === 'physical'
                ? 'text-rose-400 text-2xl sm:text-3xl drop-shadow-[0_0_12px_rgba(244,63,94,0.9)]'
                : item.kind === 'magic'
                  ? 'text-fuchsia-300 text-2xl sm:text-3xl drop-shadow-[0_0_12px_rgba(192,132,252,0.9)]'
                  : item.kind === 'hextech'
                    ? 'text-[#0ac8b9] text-2xl sm:text-3xl drop-shadow-[0_0_12px_rgba(10,200,185,0.95)]'
                    : item.kind === 'heal'
                      ? 'text-emerald-300 text-2xl drop-shadow-[0_0_12px_rgba(52,211,153,0.9)]'
                      : item.kind === 'shield'
                        ? 'text-white text-xl drop-shadow-[0_0_10px_rgba(255,255,255,0.85)]'
                        : 'text-slate-300 text-lg';

          return (
            <div
              key={item.id}
              style={{ marginLeft: `${item.xOffset}px` }}
              className={`absolute font-display font-black tracking-wider solo-dmg-float whitespace-nowrap ${colorClass}`}
            >
              {item.text}
            </div>
          );
        })}
      </div>
    );
  };

  const statusBorderClass = (st: VisualStatus) => {
    if (st === 'frozen') return 'ring-2 ring-sky-300 shadow-[0_0_26px_rgba(56,189,248,0.45)]';
    if (st === 'burning') return 'ring-2 ring-orange-400 shadow-[0_0_26px_rgba(251,146,60,0.5)]';
    if (st === 'stunned') return 'ring-2 ring-amber-300 shadow-[0_0_26px_rgba(250,204,21,0.55)]';
    if (st === 'poisoned') return 'ring-2 ring-lime-400 shadow-[0_0_26px_rgba(132,204,22,0.45)]';
    return '';
  };

  const outcomePillColor = (outcome: SoloDiceRollTelemetry['outcome']) => {
    switch (outcome) {
      case 'CRIT':
      case 'REVIVED':
        return 'bg-[#facc15] text-[#010a13] border-[#fde047]';
      case 'HIT':
      case 'STUNNED':
        return 'bg-emerald-500/25 text-emerald-200 border-emerald-400';
      case 'HEAL':
      case 'DEATH_PASS':
        return 'bg-emerald-600/30 text-emerald-200 border-emerald-400';
      case 'SHIELD':
      case 'DEFEND':
        return 'bg-cyan-600/30 text-cyan-200 border-cyan-400';
      case 'GRAZE':
      case 'INIT':
        return 'bg-amber-600/30 text-amber-200 border-amber-400';
      case 'KILLED':
      case 'DEATH_FAIL':
        return 'bg-rose-600/40 text-rose-100 border-rose-400';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-500';
    }
  };

  return (
    <div className="space-y-4">
      <div
        className={`relative rounded-xl overflow-hidden border border-[#c89b3c]/60 shadow-[0_18px_48px_rgba(0,0,0,0.8)] ${
          shakeMode === 'heavy'
            ? 'solo-battle-shake-heavy'
            : shakeMode === 'light'
              ? 'solo-battle-shake'
              : ''
        }`}
      >
        <img src={regionBg} alt="Arena Stage" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#030812]/82 via-[#040c18]/86 to-[#02060d]/96" />

        {/* ARCADE COMBAT BANNER */}
        {arcadeBanner && (
          <div className="pointer-events-none absolute inset-x-0 top-14 sm:top-20 z-40 flex justify-center px-4">
            <div
              key={arcadeBanner.id}
              className={`solo-banner-slam px-6 py-3 rounded-2xl border-2 backdrop-blur-md text-center shadow-[0_0_40px_rgba(0,0,0,0.9)] ${
                arcadeBanner.tone === 'gold'
                  ? 'bg-[#2a1d06]/95 border-[#facc15] text-[#facc15] shadow-[0_0_32px_rgba(250,204,21,0.55)]'
                  : arcadeBanner.tone === 'crimson'
                    ? 'bg-[#2c0910]/95 border-rose-400 text-rose-100 shadow-[0_0_32px_rgba(244,63,94,0.6)]'
                    : arcadeBanner.tone === 'emerald'
                      ? 'bg-[#06271c]/95 border-emerald-400 text-emerald-100 shadow-[0_0_32px_rgba(16,185,129,0.55)]'
                      : 'bg-[#072133]/95 border-[#0ac8b9] text-cyan-100 shadow-[0_0_32px_rgba(10,200,185,0.55)]'
              }`}
            >
              <div className="font-display text-xl sm:text-3xl font-black uppercase tracking-[0.14em]">
                {arcadeBanner.title}
              </div>
              {arcadeBanner.subtitle && (
                <div className="text-xs font-mono text-white/90 mt-0.5">{arcadeBanner.subtitle}</div>
              )}
            </div>
          </div>
        )}

        <div className="relative z-10 p-4 sm:p-5 space-y-4">
          {/* Top Combat Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#0ac8b9] flex items-center gap-2 flex-wrap">
                <span>
                  {isRoadAmbush
                    ? 'Overworld Road Ambush'
                    : selectedEnemy.tier === 'story_boss' || selectedEnemy.tier === 'finale'
                      ? 'Story Boss Encounter'
                      : 'Solo Arena Contract'}{' '}
                  · Round {round}
                </span>
                {selectedEnemy.difficultyLabel && (
                  <span className="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-500/45 text-[#facc15] text-[9px]">
                    {selectedEnemy.difficultyLabel}
                  </span>
                )}
              </div>
              <h2 className="font-display text-lg sm:text-2xl font-bold text-[#f0e6d2]">
                {character.name} <span className="text-rose-400">VS</span> {selectedEnemy.name}
              </h2>
            </div>

            {phase === 'fighting' && (
              <div className="flex items-center gap-2">
                {isPlayerTurn ? (
                  <span className="px-3 py-1 rounded-lg bg-emerald-950/90 border border-emerald-400 text-xs font-display font-bold text-emerald-200 uppercase tracking-wider shadow-[0_0_16px_rgba(52,211,153,0.3)]">
                    Your Turn — Choose Action
                  </span>
                ) : allyActionNotice ? (
                  <span className="px-2.5 py-1 rounded-lg bg-[#081b2e]/95 border border-[#facc15]/75 text-[11px] font-mono text-[#facc15] flex items-center gap-1.5 animate-pulse">
                    <Dices className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate max-w-[260px]">{allyActionNotice}</span>
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    combatSessionRef.current += 1;
                    rtRef.current.phase = 'select';
                    setActiveTurnActorId(null);
                    setAllyActionNotice(null);
                    setBusy(false);
                    onClearStoryEnemy();
                    setSelectedEnemy(null);
                    setPhase('select');
                  }}
                  className="px-3 py-1.5 rounded bg-[#07111e]/90 hover:bg-[#10223b] border border-[#1e3550] text-xs text-[#a0b0c8] hover:text-white cursor-pointer"
                >
                  Retreat
                </button>
              </div>
            )}
          </div>

          {/* LONE-WOLF / ALLY-REQUIRED DOMINATION WARNING BANNER */}
          {enemyDominationWarning && phase === 'fighting' && (
            <div className="bg-rose-950/90 border-2 border-rose-400/80 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-rose-100 shadow-[0_0_24px_rgba(244,63,94,0.3)]">
              <AlertTriangle className="w-5 h-5 text-rose-300 shrink-0 animate-pulse" />
              <div className="leading-snug">
                <span className="font-display font-bold uppercase tracking-wider text-rose-200">
                  Ally Support Critical{enemyBonusAcDisplay > 0 ? ` (+${enemyBonusAcDisplay} Boss AC/MR)` : ''}:{' '}
                </span>
                <span>{enemyDominationWarning}</span>
              </div>
            </div>
          )}

          {/* TURN-BASED INITIATIVE ORDER BAR (HIGHEST INITIATIVE GOES FIRST!) */}
          {turnOrder.length > 0 && (
            <div className="bg-[#040d1a]/92 border border-[#c89b3c]/45 rounded-xl px-3 py-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider">
                <span className="text-[#facc15] font-bold flex items-center gap-1.5">
                  <Dices className="w-3.5 h-3.5 text-[#0ac8b9]" />
                  <span>Initiative Turn Order (Highest Goes First)</span>
                </span>
                <span className="text-[#a0b0c8]">Round {round}</span>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {turnOrder.map((p, idx) => {
                  const isCurrent = phase === 'fighting' && idx === turnIndex;
                  const allyState = p.side === 'ally' ? partyAllies.find((a) => a.npcId === p.id) : null;
                  const isDowned = allyState?.status === 'downed';
                  const isKilled = allyState?.status === 'killed';
                  return (
                    <div
                      key={p.id}
                      className={`shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-lg border transition-all ${
                        isKilled
                          ? 'bg-[#12070b]/80 border-rose-950 opacity-45 line-through'
                          : isCurrent
                            ? 'bg-gradient-to-r from-[#1c2b44] to-[#112238] border-[#facc15] ring-2 ring-[#facc15]/50 shadow-[0_0_16px_rgba(250,204,21,0.3)]'
                            : isDowned
                              ? 'bg-rose-950/60 border-rose-500/60'
                              : 'bg-[#071424]/85 border-[#1e3550]'
                      }`}
                    >
                      <span className="px-1.5 py-0.5 rounded bg-black/50 border border-white/15 font-mono text-[11px] font-black text-[#facc15] tabular-nums">
                        {p.initTotal}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-white truncate max-w-[125px] flex items-center gap-1">
                          {p.side === 'enemy' && <Skull className="w-3 h-3 text-rose-400 shrink-0" />}
                          <span>{p.name}</span>
                        </div>
                        <div className="text-[9px] font-mono text-[#94a3b8] tabular-nums">
                          {isKilled
                            ? 'KILLED'
                            : isDowned
                              ? `DOWNED (${allyState?.deathSavesFail}/3☠)`
                              : isCurrent
                                ? 'ACTING NOW'
                                : `d20[${p.initRoll}]${p.initMod >= 0 ? `+${p.initMod}` : p.initMod}`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* LIVE ON-SCREEN TABLETOP DICE ROLL STAGE (SHOWS PLAYER, ALLY AI, & ENEMY ROLLS!) */}
          {latestRoll && (
            <div className="bg-gradient-to-r from-[#071426]/96 via-[#0c1d36]/96 to-[#071426]/96 border-2 border-[#c89b3c]/70 rounded-xl p-3 shadow-[0_8px_28px_rgba(0,0,0,0.65)] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-xl border-2 flex flex-col items-center justify-center shrink-0 font-mono ${
                      latestRoll.actorSide === 'enemy'
                        ? 'bg-rose-950/90 border-rose-400 text-rose-100'
                        : latestRoll.actorSide === 'ally'
                          ? 'bg-amber-950/90 border-[#facc15] text-[#facc15]'
                          : 'bg-cyan-950/90 border-[#0ac8b9] text-[#0ac8b9]'
                    }`}
                  >
                    <span className="text-[8px] uppercase tracking-wider opacity-85">
                      {typeof latestRoll.d20 === 'number' ? 'd20' : 'ROLL'}
                    </span>
                    <span className="text-lg font-black leading-none tabular-nums">
                      {typeof latestRoll.d20 === 'number' ? latestRoll.d20 : latestRoll.effectTotal ?? '★'}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                          latestRoll.actorSide === 'enemy'
                            ? 'bg-rose-500/25 text-rose-200 border border-rose-400/50'
                            : latestRoll.actorSide === 'ally'
                              ? 'bg-amber-500/25 text-[#facc15] border border-amber-400/50'
                              : 'bg-cyan-500/25 text-[#0ac8b9] border border-cyan-400/50'
                        }`}
                      >
                        {latestRoll.actorSide === 'enemy' ? 'ENEMY' : latestRoll.actorSide === 'ally' ? 'ALLY AI' : 'YOU'}
                      </span>
                      <span className="font-display text-sm font-bold text-white truncate">
                        {latestRoll.actorName}
                      </span>
                      <span className="text-xs text-[#a0b0c8]">· {latestRoll.actionName}</span>
                    </div>
                    <div className="text-xs font-mono text-[#e2e8f0] mt-0.5 flex flex-wrap items-center gap-2 tabular-nums">
                      {typeof latestRoll.d20 === 'number' && typeof latestRoll.total === 'number' && (
                        <span>
                          d20 [<strong className="text-[#facc15]">{latestRoll.d20}</strong>]{' '}
                          {(latestRoll.modifier || 0) >= 0
                            ? `+ ${latestRoll.modifier || 0}`
                            : `- ${Math.abs(latestRoll.modifier || 0)}`}{' '}
                          = <strong className="text-white">{latestRoll.total}</strong>
                          {latestRoll.targetThreshold
                            ? ` vs ${latestRoll.thresholdLabel || 'AC'} ${latestRoll.targetThreshold}`
                            : ''}
                        </span>
                      )}
                      {latestRoll.effectTotal !== undefined && latestRoll.effectTotal > 0 && (
                        <span className="px-2 py-0.5 rounded bg-black/50 border border-white/15 text-[#facc15] font-bold">
                          {latestRoll.effectDiceExpr ? `${latestRoll.effectDiceExpr} → ` : ''}
                          {latestRoll.effectTotal} {latestRoll.effectLabel || ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <span
                  className={`px-3 py-1 rounded-lg border font-display text-xs font-black uppercase tracking-wider shrink-0 ${outcomePillColor(
                    latestRoll.outcome
                  )}`}
                >
                  {latestRoll.outcome.replace('_', ' ')}
                </span>
              </div>

              {recentDiceRolls.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pt-1.5 border-t border-white/10">
                  <span className="text-[9px] font-mono uppercase text-[#7c92ae] shrink-0">Recent:</span>
                  {recentDiceRolls.slice(1, 5).map((r) => (
                    <span
                      key={r.id}
                      className="shrink-0 px-2 py-0.5 rounded bg-[#030a14]/90 border border-[#1e3550] text-[10px] font-mono text-[#cbd5e1] whitespace-nowrap tabular-nums"
                    >
                      <strong
                        className={
                          r.actorSide === 'enemy'
                            ? 'text-rose-300'
                            : r.actorSide === 'ally'
                              ? 'text-[#facc15]'
                              : 'text-[#0ac8b9]'
                        }
                      >
                        {r.actorName.split(' ')[0]}
                      </strong>{' '}
                      {r.summary}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Combatant Portrait Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Player Card */}
            <div
              className={`relative bg-[#061120]/90 border rounded-xl p-4 space-y-3 transition-all ${
                activeTurnActorId === 'player'
                  ? 'border-[#0ac8b9] ring-2 ring-[#0ac8b9]/50 shadow-[0_0_24px_rgba(10,200,185,0.28)]'
                  : 'border-[#0ac8b9]/45'
              } ${statusBorderClass(playerStatus)}`}
            >
              {renderCardOverlays('player')}

              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-[#0ac8b9] bg-[#010a13] shrink-0">
                  {character.portrait ? (
                    <img src={character.portrait} alt={character.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xl font-display text-[#0ac8b9]">
                      {character.name.slice(0, 1)}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-base font-bold text-white truncate">{character.name}</div>
                  <div className="text-[11px] font-mono text-[#a0b0c8] tabular-nums">
                    Lv {character.level} {character.className} · AC{' '}
                    {Math.max(8, gear.effectiveAc - (playerDisadvRounds > 0 ? 2 : 0) + (playerDefending ? 4 : 0))} · Atk +
                    {gear.attackBonus + (playerAdvRounds > 0 ? 2 : 0)}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {playerDefending && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-950 border border-[#0ac8b9] text-[10px] font-mono text-cyan-200">
                        <Shield className="w-3 h-3" /> Guarding (+4 AC)
                      </span>
                    )}
                    {playerShield > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 border border-white/50 text-[10px] font-mono text-white tabular-nums">
                        <Shield className="w-3 h-3" /> Shield +{playerShield}
                      </span>
                    )}
                    {playerAdvRounds > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950 border border-amber-400 text-[10px] font-mono text-amber-200">
                        <Zap className="w-3 h-3" /> Ambush Adv (+2 Atk)
                      </span>
                    )}
                    {playerDisadvRounds > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-950 border border-rose-400 text-[10px] font-mono text-rose-200">
                        <AlertTriangle className="w-3 h-3" /> Off-Guard (-2 AC)
                      </span>
                    )}
                    {playerStatus === 'frozen' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-950 border border-sky-400 text-[10px] font-mono text-sky-200">
                        <Snowflake className="w-3 h-3" /> Chilled
                      </span>
                    )}
                    {playerStatus === 'burning' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-orange-950 border border-orange-400 text-[10px] font-mono text-orange-200">
                        <Flame className="w-3 h-3" /> Scorched
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-emerald-300 flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5" /> HP
                  </span>
                  <span className="tabular-nums text-white">
                    {playerHp} / {gear.effectiveMaxHp}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#010a13] overflow-hidden border border-emerald-500/30">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-300"
                    style={{ width: `${playerHpPct}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-cyan-300 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Mana
                  </span>
                  <span className="tabular-nums text-white">
                    {playerMana} / {gear.effectiveMaxMana}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#010a13] overflow-hidden border border-cyan-500/30">
                  <div
                    className="h-full bg-gradient-to-r from-sky-600 to-[#0ac8b9] transition-all duration-300"
                    style={{ width: `${playerManaPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Enemy Card */}
            <div
              className={`relative bg-[#160810]/90 border rounded-xl p-4 space-y-3 transition-all ${
                activeTurnActorId === 'enemy'
                  ? 'border-rose-400 ring-2 ring-rose-500/60 shadow-[0_0_24px_rgba(244,63,94,0.35)]'
                  : 'border-rose-500/55'
              } ${statusBorderClass(enemyStatus)}`}
            >
              {renderCardOverlays('enemy')}

              <div className="flex items-center gap-3">
                <div
                  className="w-16 h-16 rounded-xl border-2 flex items-center justify-center text-3xl bg-[#090307] shrink-0"
                  style={{ borderColor: selectedEnemy.portraitTint }}
                >
                  {selectedEnemy.sigil}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-base font-bold text-rose-100 truncate">{selectedEnemy.name}</div>
                  <div className="text-[11px] font-mono text-rose-300/90 truncate tabular-nums">
                    {selectedEnemy.title} · AC {selectedEnemy.ac + enemyBonusAcDisplay} · MR{' '}
                    {selectedEnemy.magicResist + enemyBonusAcDisplay} · Atk +
                    {selectedEnemy.attackBonus + (enemyEnraged ? 2 : 0)}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {enemyShield > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-950 border border-cyan-400 text-[10px] font-mono font-bold text-cyan-200">
                        <Shield className="w-3 h-3" /> +{enemyShield} SHIELD
                      </span>
                    )}
                    {enemyEnraged && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-950 border border-rose-400 text-[10px] font-mono font-bold text-rose-200 animate-pulse">
                        <Flame className="w-3 h-3" /> ENRAGED (+2 ATK/DMG)
                      </span>
                    )}
                    {enemyStunned && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950 border border-amber-400 text-[10px] font-mono text-amber-200">
                        <Zap className="w-3 h-3" /> STUNNED
                      </span>
                    )}
                    {enemyChargingNext && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950/90 border border-[#facc15] text-[10px] font-mono font-bold text-[#facc15] animate-pulse">
                        <ShieldAlert className="w-3 h-3" /> CHARGING: {selectedEnemy.specialName}!
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-rose-300 flex items-center gap-1">
                    <Skull className="w-3.5 h-3.5" /> Enemy Vitality
                  </span>
                  <span className="tabular-nums text-white">
                    {enemyHp} / {enemyMaxHp}
                    {enemyShield > 0 && <span className="text-cyan-300 ml-1">(+{enemyShield} Shd)</span>}
                  </span>
                </div>
                <div className="h-3 rounded-full bg-[#010a13] overflow-hidden border border-rose-500/40">
                  <div
                    className="h-full bg-gradient-to-r from-rose-700 via-rose-500 to-orange-400 transition-all duration-300"
                    style={{ width: `${enemyHpPct}%` }}
                  />
                </div>
                <div className="text-[11px] font-mono text-[#a0b0c8] flex items-center justify-between pt-1">
                  <span>
                    Special: {selectedEnemy.specialName}
                    {selectedEnemy.specialAoe ? ' (Party Cleave)' : ''}
                  </span>
                  <span className={enemyChargingNext ? 'text-[#facc15] font-bold' : ''}>
                    {enemyChargingNext ? 'READY NEXT TURN!' : `In ${enemySpecialCd + 1} turn(s)`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {getEnemyTacticalAbilities(selectedEnemy).map((ab) => (
                    <span
                      key={ab.id}
                      title={ab.description}
                      className="px-1.5 py-0.5 rounded bg-rose-950/55 border border-rose-500/35 text-[9px] font-mono text-rose-200/90"
                    >
                      ✦ {ab.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* LIVE AI ALLY PARTY STRIP (WITH DEATH SAVES, DOWNED REVIVE, & KILLED STATE!) */}
          {partyAllies.length > 0 && (
            <div className="bg-[#040e1c]/92 border border-[#0ac8b9]/45 rounded-xl p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-display font-bold uppercase tracking-wider text-[#0ac8b9] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>
                    Allied AI Party ({partyAllies.filter((a) => a.status === 'alive').length} Fighting ·{' '}
                    {partyAllies.filter((a) => a.status === 'downed').length} Downed ·{' '}
                    {partyAllies.filter((a) => a.status === 'killed').length} Fallen)
                  </span>
                </div>
                <span className="text-[10px] font-mono text-[#a0b0c8]">
                  Player-Level AI · Rolls d20s &amp; Death Saves in Initiative Order
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {partyAllies.map((ally) => {
                  const isActing = activeTurnActorId === ally.npcId;
                  const isDowned = ally.status === 'downed';
                  const isKilled = ally.status === 'killed';
                  const allyHpPct = Math.max(0, Math.min(100, Math.round((ally.hp / Math.max(1, ally.maxHp)) * 100)));
                  const allyManaPct = Math.max(0, Math.min(100, Math.round((ally.mana / Math.max(1, ally.maxMana)) * 100)));
                  const allyFloat = allyFloatingMap[ally.npcId];

                  return (
                    <div
                      key={ally.npcId}
                      className={`relative rounded-xl border p-2.5 transition-all ${
                        isKilled
                          ? 'bg-[#0c0508]/90 border-rose-950 opacity-55'
                          : isDowned
                            ? 'bg-[#220911]/92 border-rose-500 ring-1 ring-rose-500/50'
                            : isActing
                              ? 'bg-[#0b223a]/95 border-[#facc15] ring-2 ring-[#facc15]/60 shadow-[0_0_22px_rgba(250,204,21,0.35)]'
                              : 'bg-[#071426]/90 border-[#1e3550]'
                      }`}
                    >
                      {allyFloat && (
                        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                          <span
                            key={allyFloat.id}
                            className={`font-display font-black text-xl solo-dmg-float whitespace-nowrap ${
                              allyFloat.kind === 'heal'
                                ? 'text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.9)]'
                                : allyFloat.kind === 'shield'
                                  ? 'text-cyan-200 drop-shadow-[0_0_10px_rgba(34,211,238,0.9)]'
                                  : allyFloat.kind === 'crit'
                                    ? 'text-[#facc15] drop-shadow-[0_0_12px_rgba(250,204,21,0.95)]'
                                    : allyFloat.kind === 'miss'
                                      ? 'text-slate-300'
                                      : 'text-rose-400 drop-shadow-[0_0_10px_rgba(244,63,94,0.9)]'
                            }`}
                          >
                            {allyFloat.text}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-11 h-11 rounded-lg overflow-hidden border-2 bg-[#010a13] shrink-0"
                          style={{ borderColor: isKilled || isDowned ? '#be123c' : ally.accentColor }}
                        >
                          {ally.portraitUrl ? (
                            <img
                              src={ally.portraitUrl}
                              alt={ally.name}
                              className={`w-full h-full object-cover ${isKilled || isDowned ? 'grayscale' : ''}`}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-display text-sm font-bold text-[#facc15]">
                              {ally.name.slice(0, 1)}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-display text-xs font-bold text-white truncate">{ally.name}</span>
                            {isActing ? (
                              <span className="px-1.5 py-0.5 rounded bg-[#facc15] text-[#010a13] text-[9px] font-mono font-bold uppercase shrink-0">
                                Rolling
                              </span>
                            ) : isKilled ? (
                              <span className="px-1.5 py-0.5 rounded bg-rose-950 border border-rose-600 text-rose-300 text-[9px] font-mono font-bold uppercase shrink-0">
                                KILLED
                              </span>
                            ) : isDowned ? (
                              <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-mono font-bold uppercase shrink-0 animate-pulse">
                                DOWNED
                              </span>
                            ) : ally.tauntRounds > 0 ? (
                              <span className="px-1.5 py-0.5 rounded bg-amber-950 border border-amber-400 text-amber-200 text-[9px] font-mono uppercase shrink-0">
                                Taunt {ally.tauntRounds}r
                              </span>
                            ) : ally.defending ? (
                              <span className="px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-400 text-cyan-200 text-[9px] font-mono uppercase shrink-0">
                                Guard
                              </span>
                            ) : null}
                          </div>
                          <div className="text-[10px] font-mono flex items-center gap-1.5 truncate" style={{ color: ally.accentColor }}>
                            <span>{ally.role}</span>
                            <span className="text-[#7c92ae]">
                              · AC {ally.ac + (ally.defending ? 3 : 0)} · +{ally.attackBonus}
                            </span>
                          </div>
                          {ally.shield > 0 && ally.status === 'alive' && (
                            <div className="text-[9px] font-mono text-cyan-200 flex items-center gap-1 mt-0.5">
                              <Shield className="w-2.5 h-2.5" /> Shield +{ally.shield}
                            </div>
                          )}
                        </div>
                      </div>

                      {isDowned ? (
                        <div className="mt-2 pt-2 border-t border-rose-500/35 space-y-1.5">
                          <div className="flex items-center justify-between text-[10px] font-mono">
                            <span className="text-emerald-300">Saves: {ally.deathSavesSuccess}/3</span>
                            <span className="text-rose-300 font-bold">Fails: {ally.deathSavesFail}/3</span>
                          </div>
                          {isPlayerTurn && potionsUsed < 2 && (
                            <button
                              type="button"
                              onClick={() => handleReviveDownedAlly(ally.npcId)}
                              className="w-full py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-mono text-[10px] font-bold uppercase flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <HeartPulse className="w-3 h-3" />
                              <span>Revive (Uses 1 Potion)</span>
                            </button>
                          )}
                        </div>
                      ) : isKilled ? (
                        <div className="mt-2 pt-1.5 border-t border-rose-900/40 text-[10px] font-mono text-rose-300/80 text-center">
                          Fallen in Battle · Recovers at Tavern
                        </div>
                      ) : (
                        <div className="mt-2 space-y-1">
                          <div className="flex justify-between text-[10px] font-mono">
                            <span className="text-emerald-300">HP</span>
                            <span className="tabular-nums text-white">
                              {ally.hp}/{ally.maxHp}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#010a13] overflow-hidden border border-emerald-500/30">
                            <div
                              className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-300"
                              style={{ width: `${allyHpPct}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-[10px] font-mono">
                            <span className="text-cyan-300">MP</span>
                            <span className="tabular-nums text-cyan-100">
                              {ally.mana}/{ally.maxMana}
                            </span>
                          </div>
                          <div className="h-1 rounded-full bg-[#010a13] overflow-hidden border border-cyan-500/30">
                            <div
                              className="h-full bg-gradient-to-r from-sky-600 to-[#0ac8b9] transition-all duration-300"
                              style={{ width: `${allyManaPct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ACTION BAR (UNLOCKED ONLY ON PLAYER'S INITIATIVE TURN!) */}
          {phase === 'fighting' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
                <button
                  type="button"
                  disabled={!isPlayerTurn}
                  onClick={handleWeaponAttack}
                  className="sm:col-span-2 p-2.5 rounded-xl bg-gradient-to-r from-[#2c1f09] to-[#1a1306] hover:from-[#3d2b0d] hover:to-[#281d0a] disabled:opacity-40 border border-[#c89b3c] text-left cursor-pointer disabled:cursor-not-allowed"
                >
                  <div className="text-xs font-display font-bold text-[#facc15] flex items-center gap-1.5">
                    <Swords className="w-4 h-4" />
                    <span>Weapon Strike</span>
                  </div>
                  <div className="text-[11px] font-mono text-[#f0e6d2] truncate mt-0.5">
                    {primaryWeapon.name} ({primaryWeapon.damageDice})
                  </div>
                </button>

                {abilities.map((ab) => {
                  const locked = !isPlayerTurn || ab.cooldownRemaining > 0 || playerMana < ab.manaCost;
                  return (
                    <button
                      key={ab.key}
                      type="button"
                      disabled={locked}
                      onClick={() => handleUseAbility(ab)}
                      className={`p-2.5 rounded-xl border text-left transition-colors ${
                        locked
                          ? 'bg-[#040b14]/70 border-[#1e3550] text-[#5e718a] opacity-50 cursor-not-allowed'
                          : ab.key === 'R'
                            ? 'bg-gradient-to-br from-[#2b103f] to-[#120821] hover:border-fuchsia-300 border-fuchsia-500/75 text-white cursor-pointer'
                            : 'bg-[#08192e] hover:bg-[#0e2a4a] border-[#0ac8b9]/65 text-white cursor-pointer'
                      }`}
                      title={ab.description}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-[#0ac8b9]">
                          [{ab.key}] {ab.icon}
                        </span>
                        <span className="text-[10px] font-mono text-cyan-300 tabular-nums">
                          {ab.cooldownRemaining > 0 ? `CD ${ab.cooldownRemaining}` : `${ab.manaCost} MP`}
                        </span>
                      </div>
                      <div className="text-xs font-semibold truncate mt-0.5">{ab.name}</div>
                      <div className="text-[10px] font-mono text-[#a0b0c8] tabular-nums">{ab.diceExpr}</div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={!isPlayerTurn}
                  onClick={handleGuardStance}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    enemyChargingNext && isPlayerTurn
                      ? 'bg-gradient-to-br from-cyan-900/90 to-[#082035] border-[#0ac8b9] ring-2 ring-[#0ac8b9]/50 text-white'
                      : 'bg-[#07182b] hover:bg-[#0d2742] border-cyan-500/50 text-cyan-100'
                  }`}
                  title="Brace for heavy impact: +4 AC until next turn, +1d8+4 Shield, +4 Mana"
                >
                  <div className="text-xs font-display font-bold text-[#0ac8b9] flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5" />
                    <span>Guard</span>
                  </div>
                  <div className="text-[10px] font-mono text-cyan-200 mt-0.5">+4 AC · Shield</div>
                  <div className="text-[9px] font-mono text-[#94a3b8]">+4 Mana</div>
                </button>
              </div>

              {/* CHAPTER 9 & 10 WAR COALITION COMMANDS */}
              {isCoalitionBossFight && recruitedAllies.length > 0 && (
                <div className="bg-[#061526]/95 border border-[#c89b3c]/70 rounded-xl p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] font-display font-bold uppercase tracking-wider text-[#facc15] flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-[#0ac8b9]" />
                      <span>
                        War Coalition Orders ({recruitedAllies.length - usedAllyIds.length}/{recruitedAllies.length} Ready · {warReadinessPct}% Readiness)
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-amber-300">Uses Your Turn · Rolls d20</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {recruitedAllies.map((ally) => {
                      const alreadyUsed = usedAllyIds.includes(ally.npcId);
                      return (
                        <button
                          key={ally.npcId}
                          type="button"
                          disabled={!isPlayerTurn || alreadyUsed}
                          onClick={() => handleCallAllyAssist(ally)}
                          title={ally.finaleAssistDesc}
                          className={`p-2 rounded-lg border text-left transition-all ${
                            alreadyUsed || !isPlayerTurn
                              ? 'bg-[#030812]/70 border-[#1e3550] text-[#5e718a] opacity-50 cursor-not-allowed'
                              : 'bg-gradient-to-r from-[#1a2234] to-[#0c1a2e] hover:from-[#263047] hover:to-[#122742] border-[#c89b3c]/75 hover:border-[#facc15] text-white cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-bold text-[#facc15] truncate">{ally.name}</span>
                            <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-black/50 text-[#0ac8b9] shrink-0">
                              {alreadyUsed ? 'Used' : ally.finaleAssistKind.replace('_', ' ')}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#d6e0ee] truncate mt-0.5">{ally.finaleAssistName}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!isPlayerTurn || potionsUsed >= 2}
                  onClick={handleDrinkFieldPotion}
                  className="px-3 py-1.5 rounded-lg bg-emerald-950/75 hover:bg-emerald-900 disabled:opacity-40 border border-emerald-400/60 text-xs font-semibold text-emerald-100 flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>Drink Field Health Potion ({2 - potionsUsed} left)</span>
                </button>
              </div>
            </div>
          )}

          {/* VICTORY PANEL WITH EXPLICIT INVENTORY LOOT CONFIRMATION */}
          {phase === 'victory' && (
            <div className="bg-emerald-950/70 border-2 border-emerald-400/80 rounded-xl p-5 space-y-3.5">
              <div className="flex items-center gap-2.5 text-emerald-200">
                <Trophy className="w-6 h-6 text-[#facc15]" />
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    VICTORY! {selectedEnemy.name} Vanquished!
                  </h3>
                  <p className="text-xs text-emerald-200/90">
                    {savingRewards
                      ? 'Saving XP, Gold Gears, and looted items to your Character Sheet...'
                      : 'All XP, currency, and looted items have been saved permanently to your Character Sheet Inventory & Battle Pass.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {rewardBanner.map((b, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded bg-[#04130f] border border-emerald-400/50 text-xs font-mono font-bold text-[#facc15]"
                  >
                    {b}
                  </span>
                ))}
              </div>

              {lootSummaryItems.length > 0 && (
                <div className="bg-[#03100d]/90 border border-[#c89b3c]/60 rounded-lg p-3 space-y-1.5">
                  <div className="text-[11px] font-display font-bold uppercase tracking-wider text-[#facc15] flex items-center gap-1.5">
                    <Backpack className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Loot Added to {character.name}&rsquo;s Inventory Pack</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {lootSummaryItems.map((item, idx) => (
                      <span
                        key={`${item}-${idx}`}
                        className="px-2.5 py-1 rounded bg-emerald-950/85 border border-emerald-400/55 text-xs font-semibold text-emerald-100"
                      >
                        + {item}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {selectedEnemy.victorySceneId || isRoadAmbush || activeStoryEnemy ? (
                  <button
                    type="button"
                    disabled={savingRewards}
                    onClick={async () => {
                      const doneEnemy = selectedEnemy;
                      setSelectedEnemy(null);
                      setPhase('select');
                      await onStoryBattleVictory(doneEnemy);
                    }}
                    className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-[#c89b3c] to-[#a87e28] disabled:opacity-50 text-[#010a13] font-display text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                  >
                    <span>
                      {savingRewards
                        ? 'Saving Loot...'
                        : isRoadAmbush && resumeDestinationName
                          ? `Resume Journey to ${resumeDestinationName}`
                          : selectedEnemy.grantsRunestoneId
                            ? 'Claim Runestone & Continue Story'
                            : 'Return to Story'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={savingRewards}
                    onClick={() => {
                      setSelectedEnemy(null);
                      setPhase('select');
                    }}
                    className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-[#c89b3c] to-[#a87e28] disabled:opacity-50 text-[#010a13] font-display text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                  >
                    <span>{savingRewards ? 'Saving Loot...' : 'Fight Another Opponent'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* DEFEAT PANEL */}
          {phase === 'defeat' && (
            <div className="bg-rose-950/75 border-2 border-rose-500/80 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2.5 text-rose-100">
                <Skull className="w-6 h-6 text-rose-400" />
                <div>
                  <h3 className="font-display text-lg font-bold text-white">DEFEATED BY {selectedEnemy.name}</h3>
                  <p className="text-xs text-rose-200/90">
                    Your party was forced to fall back! Use Guard against telegraphed Specials, revive Downed allies, or visit the Tavern &amp; Shop to prepare.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => initEncounter(selectedEnemy, ambushAdvantage)}
                  className="px-4 py-2 rounded-lg bg-[#2c1518] hover:bg-[#401d22] border border-rose-400 text-rose-100 font-display text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry Encounter</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearStoryEnemy();
                    setSelectedEnemy(null);
                    setPhase('select');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#07111e] hover:bg-[#10223b] border border-[#1e3550] text-xs font-semibold text-[#d6e0ee] cursor-pointer"
                >
                  Return to Arena Select
                </button>
              </div>
            </div>
          )}

          {/* Live Combat Log */}
          <div className="bg-[#020812]/90 border border-[#1e3550] rounded-xl p-3">
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#7e91ab] mb-1.5">
              Tabletop Combat &amp; Dice Log
            </div>
            <div className="space-y-1 max-h-40 overflow-y-auto pr-1 text-xs font-mono">
              {log.map((entry) => (
                <div
                  key={entry.id}
                  className={
                    entry.tone === 'crit'
                      ? 'text-[#facc15] font-bold'
                      : entry.tone === 'enemy'
                        ? 'text-rose-300'
                        : entry.tone === 'heal'
                          ? 'text-emerald-300'
                          : entry.tone === 'player'
                            ? 'text-cyan-200'
                            : 'text-[#94a3b8]'
                  }
                >
                  {entry.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
