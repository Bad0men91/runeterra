import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Character,
  CoopActiveBattle,
  CoopDestinationVote,
  CoopPartyDocument,
  CoopPartyMember,
  CoopPlayerProfile,
  CoopVoteOption,
  LiveDiceRollEvent,
  SoloCampaignDocument,
  SoloNpcDocument,
  SoloRegionId,
} from '../../types';
import {
  IRON_RUNESTONES,
  SOLO_BATTLE_BP_XP_SCALE,
  SOLO_BATTLE_XP_SCALE,
  SOLO_REGION_LIST,
  SOLO_REGIONS,
  SOLO_STORY_BP_XP_SCALE,
  SOLO_STORY_XP_SCALE,
  applySoloRewardsToCharacter,
  getCharacterSkillModifier,
} from '../../data/soloStoryData';
import {
  COOP_NPC_SIDE_QUESTS,
  CoopNpcSideQuest,
  getCoopEnemyById,
  rollDiceNotation,
  scaleEnemyForCoopParty,
} from '../../data/coopMultiplayerData';
import { SOLO_TEN_CHAPTERS } from '../../data/soloOpenWorldData';
import { buildLeagueAbilityKit, rollDiceExpression } from '../../utils/combatKits';
import { inferStoryChoiceAlignmentDelta } from '../../utils/coopAlignment';
import { LiveVisualDiceStage } from '../LiveVisualDiceStage';
import { CoopAlignmentMeter } from './CoopAlignmentMeter';
import {
  CoopCombatVfxItem,
  CoopCombatVfxLayer,
  deriveCombatVfxFromDiceEvent,
} from './CoopCombatVfxLayer';
import { LeagueAbilitySlot } from '../../types';
import {
  Users,
  Plus,
  Swords,
  Compass,
  Vote,
  CheckCircle2,
  Shield,
  Heart,
  Sparkles,
  LogOut,
  Crown,
  ScrollText,
  Clock,
  Lock,
  Unlock,
  Play,
  Flame,
  Skull,
  Award,
  UserX,
  Dices,
} from 'lucide-react';

interface CoopPartyAdventureProps {
  currentProfile: CoopPlayerProfile;
  linkedCharacter: Character | null;
  openParties: CoopPartyDocument[];
  myParty: CoopPartyDocument | null;
  campaign: SoloCampaignDocument;
  mergedNpcs: Record<string, SoloNpcDocument>;
  isAdmin: boolean;
  onCreateParty: (name: string, visibility: 'public' | 'invite_only', startRegion: SoloRegionId) => Promise<void>;
  onJoinParty: (partyId: string) => Promise<void>;
  onLeaveParty: () => Promise<void>;
  onUpdateParty: (patch: Partial<CoopPartyDocument>) => Promise<void>;
  onSaveCharacter: (char: Character) => Promise<void>;
  onAwardBpXp: (amount: number, source: string, characterId?: string) => Promise<void>;
  onAdjustAlignment?: (delta: number, reason: string) => Promise<void>;
  onOpenRegionHub?: (regionId: SoloRegionId) => void;
  onOpenTavern: () => void;
  onToast: (msg: string) => void;
}

export const CoopPartyAdventure: React.FC<CoopPartyAdventureProps> = ({
  currentProfile,
  linkedCharacter,
  openParties,
  myParty,
  campaign,
  mergedNpcs,
  isAdmin,
  onCreateParty,
  onJoinParty,
  onLeaveParty,
  onUpdateParty,
  onSaveCharacter,
  onAwardBpXp,
  onAdjustAlignment,
  onOpenRegionHub,
  onOpenTavern,
  onToast,
}) => {
  // Create Lobby State
  const [newPartyName, setNewPartyName] = useState(`${currentProfile.username}'s Squad`);
  const [newVisibility, setNewVisibility] = useState<'public' | 'invite_only'>('public');
  const [newStartRegion, setNewStartRegion] = useState<SoloRegionId>('piltover');
  const [creating, setCreating] = useState(false);

  // Story / Voting UI state
  const [showTravelModal, setShowTravelModal] = useState(false);
  const [showSideQuests, setShowSideQuests] = useState(false);
  const [showChapters, setShowChapters] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());
  const [busyAction, setBusyAction] = useState(false);

  // Real-Time Synchronized Combat VFX state (floating damage, crits, hit flashes, heals)
  const [combatVfx, setCombatVfx] = useState<CoopCombatVfxItem[]>([]);
  const [enemyFlashClass, setEnemyFlashClass] = useState<string>('');
  const [partyFlashClass, setPartyFlashClass] = useState<string>('');
  const lastProcessedRollIdRef = useRef<string | null>(null);

  useEffect(() => {
    const latestRoll = myParty?.diceFeed?.[0];
    if (!latestRoll) return;
    if (lastProcessedRollIdRef.current === null) {
      lastProcessedRollIdRef.current = latestRoll.id;
      return;
    }
    if (latestRoll.id === lastProcessedRollIdRef.current) return;
    lastProcessedRollIdRef.current = latestRoll.id;

    const vfx = deriveCombatVfxFromDiceEvent(latestRoll);
    if (!vfx) return;

    setCombatVfx((prev) => [...prev.slice(-4), vfx]);
    if (vfx.target === 'enemy') {
      const cls =
        vfx.tone === 'crit'
          ? 'coop-vfx-crit-burst'
          : vfx.tone === 'damage' || vfx.tone === 'status'
            ? 'coop-vfx-hit-flash'
            : '';
      if (cls) {
        setEnemyFlashClass(cls);
        window.setTimeout(() => setEnemyFlashClass(''), 640);
      }
    } else {
      const cls =
        vfx.tone === 'heal' || vfx.tone === 'shield'
          ? 'coop-vfx-heal-flash'
          : vfx.tone === 'crit'
            ? 'coop-vfx-crit-burst'
            : vfx.tone === 'damage'
              ? 'coop-vfx-hit-flash'
              : '';
      if (cls) {
        setPartyFlashClass(cls);
        window.setTimeout(() => setPartyFlashClass(''), 640);
      }
    }

    const cleanup = window.setTimeout(() => {
      setCombatVfx((prev) => prev.filter((item) => item.id !== vfx.id));
    }, 1300);
    return () => window.clearTimeout(cleanup);
  }, [myParty?.diceFeed]);

  // Tick timer every second when a Party Destination Vote is open
  useEffect(() => {
    if (!myParty?.activeVote || myParty.activeVote.status !== 'open') return;
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [myParty?.activeVote?.id, myParty?.activeVote?.status]);

  const membersList = useMemo(() => {
    if (!myParty) return [];
    return myParty.memberUids
      .map((uid) => myParty.members?.[uid])
      .filter((m): m is CoopPartyMember => Boolean(m));
  }, [myParty]);

  const isLeader = Boolean(myParty && myParty.leaderUid === currentProfile.uid);
  const myMember = myParty?.members?.[currentProfile.uid] || null;

  const currentScene = useMemo(() => {
    if (!myParty) return null;
    return (
      campaign.scenes[myParty.currentSceneId] ||
      campaign.scenes[campaign.regionEntryScenes[myParty.currentRegionId] || ''] ||
      campaign.scenes[campaign.startSceneId] ||
      Object.values(campaign.scenes)[0] ||
      null
    );
  }, [myParty, campaign]);

  const activeSideQuest: CoopNpcSideQuest | null = useMemo(() => {
    if (!myParty?.activeSideQuestId) return null;
    return COOP_NPC_SIDE_QUESTS.find((sq) => sq.id === myParty.activeSideQuestId) || null;
  }, [myParty?.activeSideQuestId]);

  const myClassKit = useMemo(
    () => buildLeagueAbilityKit(myMember?.characterClass || linkedCharacter?.className, myMember?.characterLevel || linkedCharacter?.level || 1),
    [myMember?.characterClass, myMember?.characterLevel, linkedCharacter?.className, linkedCharacter?.level]
  );

  // -------------------------------------------------------------
  // HELPER: LAUNCH SHARED CO-OP BATTLE (SCALED FOR REAL PLAYERS + LIVE INIT ROLLS)
  // -------------------------------------------------------------
  const buildBattlePayload = (
    enemyId: string,
    sourceSideQuestId?: string
  ): { battle: CoopActiveBattle; initRolls: LiveDiceRollEvent[] } => {
    const baseEnemy = getCoopEnemyById(enemyId);
    const scaled = scaleEnemyForCoopParty(baseEnemy, membersList.length || 1);
    const nowTs = Date.now();
    const initRolls: LiveDiceRollEvent[] = [];

    const playerInits = membersList.map((m, idx) => {
      const d20 = 1 + Math.floor(Math.random() * 20);
      const dexMod = Math.floor(((m.stats?.dex || 10) - 10) / 2);
      const total = d20 + dexMod;
      initRolls.push({
        id: `init-p-${nowTs}-${idx}`,
        rollerSide: 'player',
        rollerUid: m.uid,
        rollerName: `${m.username} (${m.characterName})`,
        rollerAvatar: m.avatarUrl,
        actionLabel: 'Combat Initiative Roll',
        sides: 20,
        dieValue: d20,
        modifier: dexMod,
        total,
        outcome: 'INIT',
        damageOrEffect: `Initiative ${total}`,
        timestamp: nowTs + idx,
      });
      return {
        kind: 'player' as const,
        id: m.uid,
        name: m.characterName,
        initiative: total,
      };
    });

    const eInitDie = 1 + Math.floor(Math.random() * 20);
    const eInitTotal = eInitDie + 2;
    initRolls.unshift({
      id: `init-e-${nowTs}`,
      rollerSide: 'enemy',
      rollerName: scaled.name,
      actionLabel: 'Enemy Initiative Roll',
      sides: 20,
      dieValue: eInitDie,
      modifier: 2,
      total: eInitTotal,
      outcome: 'INIT',
      damageOrEffect: `Enemy Initiative ${eInitTotal}`,
      timestamp: nowTs + 10,
    });

    const turnOrder = [
      ...playerInits,
      {
        kind: 'enemy' as const,
        id: scaled.id,
        name: scaled.name,
        initiative: eInitTotal,
      },
    ].sort((a, b) => b.initiative - a.initiative);

    return {
      initRolls,
      battle: {
        id: `coop-battle-${nowTs}`,
        enemyId: scaled.id,
        enemyName: scaled.name,
        enemyTitle: scaled.title,
        enemyRegion: scaled.regionId,
        enemyPortrait: '',
        enemyHp: scaled.hp,
        enemyMaxHp: scaled.hp,
        enemyShield: 0,
        enemyAc: scaled.ac,
        enemyAttackBonus: scaled.attackBonus,
        enemyDamageDice: scaled.damageDice,
        enemySpecialName: scaled.specialName,
        enemySpecialDesc: `${scaled.specialName} (${scaled.specialType} damage)`,
        enemySpecialDamageDice: scaled.specialDice,
        enemyXpReward: scaled.xpReward,
        enemyBpXpReward: scaled.bpXpReward,
        enemyGoldReward: scaled.goldReward,
        enemyLootItem: scaled.lootItemName || '',
        round: 1,
        turnOrder,
        turnIndex: 0,
        log: [
          {
            id: `b-init-${nowTs}`,
            tone: 'system' as const,
            text: `${scaled.name} (${scaled.hp} HP, AC ${scaled.ac}) engages the ${membersList.length}-player squad! Turn order: ${turnOrder.map((t) => `${t.name} (${t.initiative})`).join(' → ')}.`,
            timestamp: nowTs,
          },
        ],
        status: 'active',
        sourceSideQuestId,
        sourceVictorySceneId: baseEnemy.victorySceneId,
        sourceRunestoneId: baseEnemy.grantsRunestoneId,
        enemyStunned: false,
        rewardClaimedByUids: [],
      },
    };
  };

  // -------------------------------------------------------------
  // FAIR PARTY DESTINATION VOTING (FREE VOTE CHANGE + LOCK/TIMER)
  // -------------------------------------------------------------
  const startDestinationVote = async (
    kind: CoopDestinationVote['kind'],
    prompt: string,
    options: CoopVoteOption[]
  ) => {
    if (!myParty || options.length === 0) return;
    const vote: CoopDestinationVote = {
      id: `vote-${Date.now()}`,
      kind,
      prompt,
      proposedByUid: currentProfile.uid,
      proposedByName: currentProfile.username,
      options,
      votes: { [currentProfile.uid]: options[0].id },
      createdAt: Date.now(),
      expiresAt: Date.now() + 45_000,
      status: 'open',
      resolvedOptionId: null,
    };
    await onUpdateParty({
      activeVote: vote,
      storyLog: [
        {
          id: `log-v-${Date.now()}`,
          speaker: currentProfile.username,
          text: `Opened a Party Vote: ${prompt}`,
          tone: 'vote' as const,
          timestamp: Date.now(),
        },
        ...(myParty.storyLog || []),
      ].slice(0, 40),
    });
    setShowTravelModal(false);
  };

  const castOrChangeVote = async (optionId: string) => {
    if (!myParty?.activeVote || myParty.activeVote.status !== 'open') return;
    const nextVotes = {
      ...(myParty.activeVote.votes || {}),
      [currentProfile.uid]: optionId,
    };
    await onUpdateParty({
      activeVote: {
        ...myParty.activeVote,
        votes: nextVotes,
      },
    });
  };

  const resolveActiveVote = async () => {
    if (!myParty?.activeVote || myParty.activeVote.status !== 'open' || busyAction) return;
    setBusyAction(true);
    try {
      const vote = myParty.activeVote;
      const tally: Record<string, number> = {};
      vote.options.forEach((opt) => {
        tally[opt.id] = 0;
      });
      Object.values(vote.votes || {}).forEach((optId) => {
        if (tally[optId] !== undefined) tally[optId] += 1;
      });

      const sorted = [...vote.options].sort((a, b) => (tally[b.id] || 0) - (tally[a.id] || 0));
      const winner = sorted[0];
      if (!winner) return;

      if (vote.kind === 'travel' && winner.regionId) {
        const destRegion = SOLO_REGIONS[winner.regionId];
        const entryScene =
          campaign.regionEntryScenes[winner.regionId] || campaign.startSceneId;
        const nextVisited = myParty.visitedRegions.includes(winner.regionId)
          ? myParty.visitedRegions
          : [...myParty.visitedRegions, winner.regionId];
        await onUpdateParty({
          currentRegionId: winner.regionId,
          currentSceneId: entryScene,
          visitedRegions: nextVisited,
          activeSideQuestId: null,
          activeVote: null,
          storyLog: [
            {
              id: `log-travel-${Date.now()}`,
              speaker: 'Party Vote Resolved',
              text: `Squad voted to travel to ${destRegion?.name || winner.regionId}!`,
              tone: 'vote' as const,
              timestamp: Date.now(),
            },
            ...(myParty.storyLog || []),
          ].slice(0, 40),
        });
        onToast(`Party traveled to ${destRegion?.name || winner.regionId}!`);
      } else if (vote.kind === 'sidequest' && winner.sideQuestId) {
        const sq = COOP_NPC_SIDE_QUESTS.find((q) => q.id === winner.sideQuestId);
        if (sq) {
          await onUpdateParty({
            currentRegionId: sq.regionId,
            activeSideQuestId: sq.id,
            activeSideQuestStage: 0,
            activeVote: null,
            storyLog: [
              {
                id: `log-sq-${Date.now()}`,
                speaker: 'Party Vote Resolved',
                text: `Squad accepted NPC Side Quest: "${sq.title}"!`,
                tone: 'vote' as const,
                timestamp: Date.now(),
              },
              ...(myParty.storyLog || []),
            ].slice(0, 40),
          });
          setShowSideQuests(false);
        }
      } else if (vote.kind === 'choice' && winner.choiceId && currentScene) {
        const chosen = currentScene.choices.find((c) => c.id === winner.choiceId);
        if (chosen) {
          await executeStoryChoice(chosen.id, true);
        } else {
          await onUpdateParty({ activeVote: null });
        }
      } else {
        await onUpdateParty({ activeVote: null });
      }
    } finally {
      setBusyAction(false);
    }
  };

  // Auto-resolve vote when timer expires (executed by party leader so only 1 write occurs)
  useEffect(() => {
    if (!myParty?.activeVote || myParty.activeVote.status !== 'open') return;
    if (!isLeader) return;
    if (nowMs >= myParty.activeVote.expiresAt) {
      resolveActiveVote();
    }
  }, [nowMs, myParty?.activeVote?.expiresAt, isLeader]);

  // -------------------------------------------------------------
  // STORY CHOICE EXECUTION + SHARED LIVE VISUAL DICE ROLL
  // -------------------------------------------------------------
  const executeStoryChoice = async (choiceId: string, clearVote = false) => {
    if (!myParty || !currentScene) return;
    const choice = currentScene.choices.find((c) => c.id === choiceId);
    if (!choice) return;

    let passed = true;
    const nextDiceFeed: LiveDiceRollEvent[] = [...(myParty.diceFeed || [])];
    let logDetail = `${currentProfile.username} chose "${choice.label}".`;

    if (choice.skillCheck) {
      const charRef: Character =
        linkedCharacter ||
        ({
          id: 'temp',
          name: currentProfile.characterName || currentProfile.username,
          level: currentProfile.characterLevel || 1,
          stats: myMember?.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        } as Character);
      const { totalMod } = getCharacterSkillModifier(
        charRef,
        choice.skillCheck.skillKey,
        choice.skillCheck.ability
      );
      const d20 = 1 + Math.floor(Math.random() * 20);
      const total = d20 + totalMod;
      passed = d20 === 20 || (d20 !== 1 && total >= choice.skillCheck.dc);

      nextDiceFeed.unshift({
        id: `coop-sc-${Date.now()}`,
        rollerSide: 'player',
        rollerUid: currentProfile.uid,
        rollerName: `${currentProfile.username} (${myMember?.characterName || 'Hero'})`,
        rollerAvatar: currentProfile.avatarUrl,
        actionLabel: choice.skillCheck.skillLabel,
        sides: 20,
        dieValue: d20,
        modifier: totalMod,
        total,
        targetDcOrAc: choice.skillCheck.dc,
        targetLabel: 'DC',
        outcome: d20 === 20 ? 'CRIT' : d20 === 1 ? 'FUMBLE' : passed ? 'PASS' : 'FAIL',
        damageOrEffect: passed ? 'Squad Check Succeeded' : 'Squad Check Failed',
        timestamp: Date.now(),
      });
      logDetail = `${currentProfile.username} rolled ${choice.skillCheck.skillLabel}: d20(${d20}) ${
        totalMod >= 0 ? `+${totalMod}` : totalMod
      } = ${total} vs DC ${choice.skillCheck.dc} (${passed ? 'SUCCESS' : 'FAILED'}).`;
    }

    const claimKey = `${currentScene.id}::${choice.id}`;
    const alreadyClaimed = (myParty.claimedChoices || []).includes(claimKey);
    const nextClaimed = alreadyClaimed ? myParty.claimedChoices : [...(myParty.claimedChoices || []), claimKey];
    const nextRunestones = [...(myParty.runestonesFound || [])];
    if (passed && choice.grantRunestoneId && !nextRunestones.includes(choice.grantRunestoneId)) {
      nextRunestones.push(choice.grantRunestoneId);
    }

    // Apply scaled one-time story rewards to the acting player's linked sheet
    if (passed && choice.reward && !alreadyClaimed && linkedCharacter) {
      const scaledXp = choice.reward.xp
        ? Math.max(10, Math.round(choice.reward.xp * SOLO_STORY_XP_SCALE))
        : 0;
      const res = applySoloRewardsToCharacter(
        linkedCharacter,
        {
          xp: scaledXp,
          goldGears: choice.reward.goldGears,
          hexCrystals: choice.reward.hexCrystals,
          itemName: choice.reward.itemName,
          healHp: choice.reward.healHp,
          restoreMana: choice.reward.restoreMana,
        },
        `Co-op Story: ${currentScene.title}`
      );
      await onSaveCharacter(res.updated);
      if (choice.reward.bpXp) {
        await onAwardBpXp(
          Math.max(10, Math.round(choice.reward.bpXp * SOLO_STORY_BP_XP_SCALE)),
          `Co-op Story: ${currentScene.title}`,
          linkedCharacter.id
        );
      }
      if (res.leveledUp && res.levelMilestone) {
        onToast(
          `LEVEL UP! Lv.${res.updated.level} ${res.levelMilestone.title} — ${res.levelMilestone.perkSummary}`
        );
      }
    }

    // Shift Champion / Villain Alignment Meter on heroic or ruthless story choices
    const inferredDelta = inferStoryChoiceAlignmentDelta(choice.label, choice.sublabel);
    if (inferredDelta !== 0 && onAdjustAlignment) {
      await onAdjustAlignment(inferredDelta, `Story Choice: ${choice.label}`);
    }

    const battleBundle = choice.triggerBattleId ? buildBattlePayload(choice.triggerBattleId) : null;
    const nextBattle = battleBundle ? battleBundle.battle : myParty.activeBattle || null;
    if (battleBundle) {
      nextDiceFeed.unshift(...battleBundle.initRolls);
    }
    const nextSceneId = passed
      ? choice.nextSceneId || currentScene.id
      : choice.failSceneId || currentScene.id;
    const nextRegion = choice.travelToRegion || myParty.currentRegionId;

    await onUpdateParty({
      currentSceneId: nextSceneId,
      currentRegionId: nextRegion,
      chapter: choice.advanceChapterTo ? Math.max(myParty.chapter, choice.advanceChapterTo) : myParty.chapter,
      runestonesFound: nextRunestones,
      claimedChoices: nextClaimed,
      flags: { ...(myParty.flags || {}), ...(passed ? choice.setFlags || {} : choice.failSetFlags || {}) },
      activeVote: clearVote ? null : myParty.activeVote,
      activeBattle: nextBattle,
      status: nextBattle ? 'combat' : 'adventuring',
      diceFeed: nextDiceFeed.slice(0, 24),
      storyLog: [
        {
          id: `log-ch-${Date.now()}`,
          speaker: currentProfile.username,
          text: logDetail,
          tone: (nextBattle ? 'combat' : 'story') as 'combat' | 'story',
          timestamp: Date.now(),
        },
        ...(myParty.storyLog || []),
      ].slice(0, 40),
    });
  };

  // -------------------------------------------------------------
  // CO-OP NPC SIDE QUEST STAGE ROLL HANDLER
  // -------------------------------------------------------------
  const handleRollSideQuestStage = async () => {
    if (!myParty || !activeSideQuest || busyAction) return;
    setBusyAction(true);
    try {
      const stageIdx = myParty.activeSideQuestStage || 0;
      const stage = activeSideQuest.stages[stageIdx];
      if (!stage) return;

      const statScore = myMember?.stats?.[stage.ability] ?? 10;
      const mod = Math.floor((statScore - 10) / 2) + 2;
      const d20 = 1 + Math.floor(Math.random() * 20);
      const total = d20 + mod;
      const passed = d20 === 20 || (d20 !== 1 && total >= stage.dc);

      const rollEvent: LiveDiceRollEvent = {
        id: `coop-sq-${Date.now()}`,
        rollerSide: 'player',
        rollerUid: currentProfile.uid,
        rollerName: `${currentProfile.username} (${myMember?.characterName || 'Hero'})`,
        rollerAvatar: currentProfile.avatarUrl,
        actionLabel: `${activeSideQuest.title}: ${stage.skillLabel}`,
        sides: 20,
        dieValue: d20,
        modifier: mod,
        total,
        targetDcOrAc: stage.dc,
        targetLabel: 'DC',
        outcome: d20 === 20 ? 'CRIT' : d20 === 1 ? 'FUMBLE' : passed ? 'PASS' : 'FAIL',
        damageOrEffect: passed ? 'Stage Passed' : `Party Hazard -${stage.failDamage} HP`,
        timestamp: Date.now(),
      };

      const nextMembers = { ...(myParty.members || {}) };
      if (!passed && stage.failDamage > 0) {
        Object.keys(nextMembers).forEach((uid) => {
          const m = nextMembers[uid];
          nextMembers[uid] = { ...m, hp: Math.max(1, m.hp - stage.failDamage) };
        });
      }

      if (stage.triggerEnemyId) {
        const { battle, initRolls } = buildBattlePayload(stage.triggerEnemyId, activeSideQuest.id);
        await onUpdateParty({
          members: nextMembers,
          activeBattle: battle,
          status: 'combat',
          diceFeed: [...initRolls, rollEvent, ...(myParty.diceFeed || [])].slice(0, 24),
          storyLog: [
            {
              id: `log-sqb-${Date.now()}`,
              speaker: activeSideQuest.title,
              text: `${passed ? stage.successText : stage.failText} Combat erupts against ${battle.enemyName}!`,
              tone: 'combat' as const,
              timestamp: Date.now(),
            },
            ...(myParty.storyLog || []),
          ].slice(0, 40),
        });
      } else {
        await onUpdateParty({
          members: nextMembers,
          activeSideQuestStage: stageIdx + 1,
          diceFeed: [rollEvent, ...(myParty.diceFeed || [])].slice(0, 20),
          storyLog: [
            {
              id: `log-sqs-${Date.now()}`,
              speaker: activeSideQuest.title,
              text: passed ? stage.successText : stage.failText,
              tone: 'story' as const,
              timestamp: Date.now(),
            },
            ...(myParty.storyLog || []),
          ].slice(0, 40),
        });
      }
    } finally {
      setBusyAction(false);
    }
  };

  // -------------------------------------------------------------
  // SYNCHRONIZED LIVE CO-OP COMBAT ACTIONS (PLAYER & ENEMY ROLLS)
  // -------------------------------------------------------------
  const advanceTurnIndex = (battle: CoopActiveBattle, members: Record<string, CoopPartyMember>) => {
    const len = battle.turnOrder.length;
    for (let step = 1; step <= len; step++) {
      const idx = (battle.turnIndex + step) % len;
      const entry = battle.turnOrder[idx];
      if (entry.kind === 'enemy') {
        return { nextIdx: idx, nextRound: idx <= battle.turnIndex ? battle.round + 1 : battle.round };
      }
      const m = members[entry.id];
      if (m && !m.down && m.hp > 0) {
        return { nextIdx: idx, nextRound: idx <= battle.turnIndex ? battle.round + 1 : battle.round };
      }
    }
    return { nextIdx: 0, nextRound: battle.round + 1 };
  };

  const handleCoopPlayerCombatAction = async (
    action: 'strike' | 'ability' | 'rally' | 'defend' | 'revive',
    slot?: LeagueAbilitySlot
  ) => {
    if (!myParty?.activeBattle || myParty.activeBattle.status !== 'active' || !myMember || busyAction) return;
    const battle = myParty.activeBattle;
    const currentTurn = battle.turnOrder[battle.turnIndex];
    if (!currentTurn || currentTurn.kind !== 'player' || currentTurn.id !== currentProfile.uid) {
      onToast("Wait for your character's turn in the initiative order!");
      return;
    }

    setBusyAction(true);
    try {
      const nextMembers = { ...(myParty.members || {}) };
      const actor = { ...myMember };
      const nextBattle: CoopActiveBattle = {
        ...battle,
        log: [...(battle.log || [])],
      };
      const nextDiceFeed = [...(myParty.diceFeed || [])];

      const bestAtkStat = Math.max(
        actor.stats?.str || 10,
        actor.stats?.dex || 10,
        actor.stats?.int || 10
      );
      const atkMod = Math.floor((bestAtkStat - 10) / 2) + 2 + Math.floor((actor.characterLevel || 1) / 4);

      if (action === 'strike') {
        const d20 = 1 + Math.floor(Math.random() * 20);
        const total = d20 + atkMod;
        const isCrit = d20 === 20;
        const isFumble = d20 === 1;
        const hit = isCrit || (!isFumble && total >= battle.enemyAc);

        let dmg = 0;
        let dmgFormula: string | undefined;
        let dmgRolls: number[] | undefined;
        if (hit) {
          const baseRoll = rollDiceExpression('1d10+3');
          dmgFormula = isCrit ? '2×(1d10+3)' : '1d10+3';
          dmgRolls = baseRoll.rolls;
          dmg = Math.max(4, Math.round((baseRoll.total + atkMod) * (isCrit ? 1.85 : 1)));
          const shieldAbsorb = Math.min(nextBattle.enemyShield, dmg);
          nextBattle.enemyShield = Math.max(0, nextBattle.enemyShield - shieldAbsorb);
          const hpDmg = Math.max(0, dmg - shieldAbsorb);
          nextBattle.enemyHp = Math.max(0, nextBattle.enemyHp - hpDmg);
        }

        nextDiceFeed.unshift({
          id: `cd-p-${Date.now()}`,
          rollerSide: 'player',
          rollerUid: actor.uid,
          rollerName: `${actor.username} (${actor.characterName})`,
          rollerAvatar: actor.avatarUrl,
          actionLabel: 'Weapon Strike',
          sides: 20,
          dieValue: d20,
          modifier: atkMod,
          total,
          targetDcOrAc: battle.enemyAc,
          targetLabel: 'AC',
          outcome: isCrit ? 'CRIT' : isFumble ? 'FUMBLE' : hit ? 'HIT' : 'MISS',
          damageFormula: dmgFormula,
          damageRolls: dmgRolls,
          damageOrEffect: hit ? `${dmg} Damage dealt to ${battle.enemyName}` : 'Attack deflected',
          timestamp: Date.now(),
        });

        nextBattle.log.unshift({
          id: `bl-p-${Date.now()}`,
          tone: isCrit ? 'crit' : 'player',
          text: hit
            ? `${actor.characterName} rolled ${total} vs AC ${battle.enemyAc} (${isCrit ? 'CRITICAL!' : 'HIT'}) for ${dmg} damage!`
            : `${actor.characterName} rolled ${total} vs AC ${battle.enemyAc} and missed!`,
          timestamp: Date.now(),
        });
      } else if (action === 'ability') {
        const chosenAbility = slot || myClassKit[0];
        const manaCost = chosenAbility ? chosenAbility.manaCost : 6;
        if (actor.mana < manaCost) {
          onToast(`Not enough Mana (requires ${manaCost} MP). Use Weapon Strike or Guard & Focus!`);
          setBusyAction(false);
          return;
        }
        actor.mana = Math.max(0, actor.mana - manaCost);

        if (chosenAbility && chosenAbility.damageType === 'heal') {
          const healRoll = rollDiceExpression(chosenAbility.diceExpr || '2d6+4');
          Object.keys(nextMembers).forEach((uid) => {
            const m = nextMembers[uid];
            if (!m.down) {
              nextMembers[uid] = {
                ...m,
                hp: Math.min(m.maxHp, m.hp + healRoll.total),
                shield: Math.min(45, (m.shield || 0) + 6),
              };
            }
          });
          nextDiceFeed.unshift({
            id: `cd-ab-h-${Date.now()}`,
            rollerSide: 'player',
            rollerUid: actor.uid,
            rollerName: `${actor.username} (${actor.characterName})`,
            rollerAvatar: actor.avatarUrl,
            actionLabel: `[${chosenAbility.key}] ${chosenAbility.name}`,
            sides: 12,
            dieValue: healRoll.rolls[0] || Math.min(12, healRoll.total),
            modifier: healRoll.modifier,
            total: healRoll.total,
            outcome: 'HEAL',
            damageFormula: chosenAbility.diceExpr || '2d6+4',
            damageRolls: healRoll.rolls,
            damageOrEffect: `Party restored +${healRoll.total} HP`,
            timestamp: Date.now(),
          });
          nextBattle.log.unshift({
            id: `bl-abh-${Date.now()}`,
            tone: 'heal',
            text: `${actor.characterName} casts [${chosenAbility.key}] ${chosenAbility.name}, restoring +${healRoll.total} HP to standing allies!`,
            timestamp: Date.now(),
          });
        } else if (chosenAbility && chosenAbility.damageType === 'shield') {
          const shdRoll = rollDiceExpression(chosenAbility.diceExpr || '2d6+4');
          const shdGain = Math.max(10, shdRoll.total);
          actor.shield = Math.min(60, (actor.shield || 0) + shdGain);
          nextDiceFeed.unshift({
            id: `cd-ab-s-${Date.now()}`,
            rollerSide: 'player',
            rollerUid: actor.uid,
            rollerName: `${actor.username} (${actor.characterName})`,
            rollerAvatar: actor.avatarUrl,
            actionLabel: `[${chosenAbility.key}] ${chosenAbility.name}`,
            sides: 12,
            dieValue: shdRoll.rolls[0] || Math.min(12, shdGain),
            modifier: shdRoll.modifier,
            total: shdGain,
            outcome: 'SHIELD',
            damageFormula: chosenAbility.diceExpr || '2d6+4',
            damageRolls: shdRoll.rolls,
            damageOrEffect: `+${shdGain} Barrier Shield`,
            timestamp: Date.now(),
          });
          nextBattle.log.unshift({
            id: `bl-abs-${Date.now()}`,
            tone: 'player',
            text: `${actor.characterName} activates [${chosenAbility.key}] ${chosenAbility.name} for +${shdGain} Shield!`,
            timestamp: Date.now(),
          });
        } else {
          const abilityName = chosenAbility ? `[${chosenAbility.key}] ${chosenAbility.name}` : 'Heroic Ability';
          const abilityDice = chosenAbility?.diceExpr || '2d8+4';
          const isHexSkill = /hex|arcane overload|shock blast/i.test(abilityName);
          const d20 = 1 + Math.floor(Math.random() * 20);
          const bonusMod = atkMod + (chosenAbility?.key === 'R' ? 2 : 1);
          const total = d20 + bonusMod;
          const isCrit = d20 === 20;
          const isFumble = d20 === 1;
          const hit = isCrit || (!isFumble && total >= battle.enemyAc);

          let dmg = 0;
          let dmgFormula: string | undefined;
          let dmgRolls: number[] | undefined;
          let stunnedApplied = false;

          if (hit) {
            const dmgRoll = rollDiceExpression(abilityDice);
            dmgFormula = abilityDice;
            dmgRolls = dmgRoll.rolls;
            const rawDmg = dmgRoll.total + Math.floor(atkMod * 0.85);
            const balancedDmg = isHexSkill ? Math.round(rawDmg * 0.9) : rawDmg;
            dmg = Math.max(5, Math.round(balancedDmg * (isCrit ? 1.75 : 1)));
            const shieldAbsorb = Math.min(nextBattle.enemyShield, dmg);
            nextBattle.enemyShield = Math.max(0, nextBattle.enemyShield - shieldAbsorb);
            const hpDmg = Math.max(0, dmg - shieldAbsorb);
            nextBattle.enemyHp = Math.max(0, nextBattle.enemyHp - hpDmg);

            if (chosenAbility?.statusApplied === 'Stunned' || chosenAbility?.statusApplied === 'Rooted') {
              const saveDc = 11 + Math.floor((actor.characterLevel || 1) / 3) + Math.floor(atkMod / 2);
              const enemySaveDie = 1 + Math.floor(Math.random() * 20);
              const enemySaveMod = Math.max(1, Math.floor(battle.enemyAttackBonus / 2));
              const enemySaveTotal = enemySaveDie + enemySaveMod;
              const enemyPassedSave = enemySaveDie === 20 || (enemySaveDie !== 1 && enemySaveTotal >= saveDc);
              if (!enemyPassedSave) {
                nextBattle.enemyStunned = true;
                stunnedApplied = true;
              }
              nextDiceFeed.unshift({
                id: `cd-esave-${Date.now()}`,
                rollerSide: 'enemy',
                rollerName: battle.enemyName,
                rollerAvatar: battle.enemyPortrait || undefined,
                actionLabel: `${chosenAbility.saveType || 'CON'} Saving Throw vs ${chosenAbility.name}`,
                sides: 20,
                dieValue: enemySaveDie,
                modifier: enemySaveMod,
                total: enemySaveTotal,
                targetDcOrAc: saveDc,
                targetLabel: 'DC',
                outcome: enemyPassedSave ? 'PASS' : 'FAIL',
                damageOrEffect: enemyPassedSave ? 'Resisted crowd control!' : 'STUNNED — loses next turn!',
                timestamp: Date.now() + 1,
              });
            }
          }

          nextDiceFeed.unshift({
            id: `cd-ab-${Date.now()}`,
            rollerSide: 'player',
            rollerUid: actor.uid,
            rollerName: `${actor.username} (${actor.characterName})`,
            rollerAvatar: actor.avatarUrl,
            actionLabel: abilityName,
            sides: 20,
            dieValue: d20,
            modifier: bonusMod,
            total,
            targetDcOrAc: battle.enemyAc,
            targetLabel: 'AC',
            outcome: isCrit ? 'CRIT' : isFumble ? 'FUMBLE' : hit ? 'HIT' : 'MISS',
            damageFormula: dmgFormula,
            damageRolls: dmgRolls,
            damageOrEffect: hit
              ? `${dmg} Damage to ${battle.enemyName}${stunnedApplied ? ' + STUNNED!' : ''}`
              : 'Ability deflected!',
            timestamp: Date.now(),
          });

          nextBattle.log.unshift({
            id: `bl-ab-${Date.now()}`,
            tone: isCrit ? 'crit' : 'player',
            text: hit
              ? `${actor.characterName} unleashes ${abilityName} (${total} vs AC ${battle.enemyAc}${isCrit ? ' CRIT!' : ''}) for ${dmg} damage!${
                  stunnedApplied ? ` ${battle.enemyName} fails Saving Throw and is STUNNED!` : ''
                }`
              : `${actor.characterName} casts ${abilityName} (${total} vs AC ${battle.enemyAc}) — MISSED!`,
            timestamp: Date.now(),
          });
        }
      } else if (action === 'revive') {
        const downedTarget = Object.values(nextMembers).find((m) => m.down && m.uid !== actor.uid);
        if (!downedTarget) {
          onToast('No downed party members need reviving!');
          setBusyAction(false);
          return;
        }
        const manaCost = 4;
        if (actor.mana < manaCost) {
          onToast('Need 4 Mana to perform Field Revive!');
          setBusyAction(false);
          return;
        }
        actor.mana -= manaCost;
        const medMod = Math.floor(((actor.stats?.wis || 10) - 10) / 2) + 2;
        const d20 = 1 + Math.floor(Math.random() * 20);
        const total = d20 + medMod;
        const dc = 10;
        const passed = d20 === 20 || (d20 !== 1 && total >= dc);
        const restoredHp = passed ? Math.max(10, Math.round(downedTarget.maxHp * 0.45)) : Math.max(5, Math.round(downedTarget.maxHp * 0.2));

        nextMembers[downedTarget.uid] = {
          ...downedTarget,
          down: false,
          hp: restoredHp,
          shield: passed ? 8 : 0,
        };

        nextDiceFeed.unshift({
          id: `cd-rev-${Date.now()}`,
          rollerSide: 'player',
          rollerUid: actor.uid,
          rollerName: `${actor.username} (${actor.characterName})`,
          rollerAvatar: actor.avatarUrl,
          actionLabel: `Medicine Check · Revive ${downedTarget.characterName}`,
          sides: 20,
          dieValue: d20,
          modifier: medMod,
          total,
          targetDcOrAc: dc,
          targetLabel: 'DC',
          outcome: 'HEAL',
          damageOrEffect: `${downedTarget.characterName} revived with ${restoredHp} HP!`,
          timestamp: Date.now(),
        });

        nextBattle.log.unshift({
          id: `bl-rev-${Date.now()}`,
          tone: 'heal',
          text: `${actor.characterName} pulls ${downedTarget.characterName} back into the fight (Medicine ${total} vs DC ${dc}) with ${restoredHp} HP!`,
          timestamp: Date.now(),
        });
      } else if (action === 'rally') {
        const manaCost = 5;
        if (actor.mana < manaCost) {
          onToast('Need 5 Mana to cast Rally Heal & Shield!');
          setBusyAction(false);
          return;
        }
        actor.mana -= manaCost;
        const healRoll = rollDiceExpression('2d6+4');
        Object.keys(nextMembers).forEach((uid) => {
          const m = nextMembers[uid];
          if (!m.down) {
            nextMembers[uid] = {
              ...m,
              hp: Math.min(m.maxHp, m.hp + healRoll.total),
              shield: Math.min(40, (m.shield || 0) + 10),
            };
          }
        });
        nextDiceFeed.unshift({
          id: `cd-heal-${Date.now()}`,
          rollerSide: 'player',
          rollerUid: actor.uid,
          rollerName: `${actor.username} (${actor.characterName})`,
          rollerAvatar: actor.avatarUrl,
          actionLabel: 'Squad Rally & Shield',
          sides: 12,
          dieValue: healRoll.rolls[0] || Math.min(12, healRoll.total),
          modifier: healRoll.modifier,
          total: healRoll.total,
          outcome: 'HEAL',
          damageFormula: '2d6+4',
          damageRolls: healRoll.rolls,
          damageOrEffect: `All standing squad mates +${healRoll.total} HP & +10 Shield`,
          timestamp: Date.now(),
        });
        nextBattle.log.unshift({
          id: `bl-h-${Date.now()}`,
          tone: 'heal',
          text: `${actor.characterName} rallies the squad! Everyone restores +${healRoll.total} HP and gains +10 Shield.`,
          timestamp: Date.now(),
        });
      } else {
        actor.shield = Math.min(45, (actor.shield || 0) + 16);
        actor.mana = Math.min(actor.maxMana, actor.mana + 6);
        nextDiceFeed.unshift({
          id: `cd-def-${Date.now()}`,
          rollerSide: 'player',
          rollerUid: actor.uid,
          rollerName: `${actor.username} (${actor.characterName})`,
          rollerAvatar: actor.avatarUrl,
          actionLabel: 'Guard & Focus',
          sides: 20,
          dieValue: 20,
          modifier: 0,
          total: 16,
          outcome: 'SHIELD',
          damageOrEffect: '+16 Shield & +6 Mana restored',
          timestamp: Date.now(),
        });
        nextBattle.log.unshift({
          id: `bl-d-${Date.now()}`,
          tone: 'player',
          text: `${actor.characterName} raises a Guard Stance (+16 Shield, +6 Mana).`,
          timestamp: Date.now(),
        });
      }

      nextMembers[actor.uid] = actor;

      if (nextBattle.enemyHp <= 0) {
        nextBattle.status = 'victory';
        nextBattle.log.unshift({
          id: `bl-vic-${Date.now()}`,
          tone: 'crit',
          text: `VICTORY! Your Co-op squad defeated ${nextBattle.enemyName}! Claim your rewards below.`,
          timestamp: Date.now(),
        });
      } else {
        const { nextIdx, nextRound } = advanceTurnIndex(nextBattle, nextMembers);
        nextBattle.turnIndex = nextIdx;
        nextBattle.round = nextRound;
      }

      const nextCompletedSq =
        nextBattle.status === 'victory' &&
        nextBattle.sourceSideQuestId &&
        !(myParty.completedSideQuests || []).includes(nextBattle.sourceSideQuestId)
          ? [...(myParty.completedSideQuests || []), nextBattle.sourceSideQuestId]
          : myParty.completedSideQuests || [];

      await onUpdateParty({
        members: nextMembers,
        activeBattle: nextBattle,
        completedSideQuests: nextCompletedSq,
        diceFeed: nextDiceFeed.slice(0, 24),
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleResolveEnemyTurn = async () => {
    if (!myParty?.activeBattle || myParty.activeBattle.status !== 'active' || busyAction) return;
    const battle = myParty.activeBattle;
    const currentTurn = battle.turnOrder[battle.turnIndex];
    if (!currentTurn || currentTurn.kind !== 'enemy') return;

    setBusyAction(true);
    try {
      const nextMembers = { ...(myParty.members || {}) };
      if (battle.enemyStunned) {
        const { nextIdx, nextRound } = advanceTurnIndex(battle, nextMembers);
        const stunnedBattle: CoopActiveBattle = {
          ...battle,
          enemyStunned: false,
          turnIndex: nextIdx,
          round: nextRound,
          log: [
            {
              id: `bl-stun-${Date.now()}`,
              tone: 'system' as const,
              text: `${battle.enemyName} is STUNNED and loses its turn!`,
              timestamp: Date.now(),
            },
            ...(battle.log || []),
          ].slice(0, 35),
        };
        await onUpdateParty({ activeBattle: stunnedBattle });
        return;
      }

      const standing = Object.values(myParty.members || {}).filter((m) => !m.down && m.hp > 0);
      if (standing.length === 0) return;

      const target = standing[Math.floor(Math.random() * standing.length)];
      const useSpecial = battle.round % 3 === 0 || Math.random() < 0.3;
      const d20 = 1 + Math.floor(Math.random() * 20);
      const mod = battle.enemyAttackBonus + (useSpecial ? 2 : 0);
      const total = d20 + mod;
      const isCrit = d20 === 20;
      const isFumble = d20 === 1;
      const hit = isCrit || (!isFumble && total >= target.ac);

      const nextTarget = { ...target };
      let dmg = 0;
      let enemyDmgFormula: string | undefined;
      let enemyDmgRolls: number[] | undefined;

      if (hit) {
        const diceStr = useSpecial ? battle.enemySpecialDamageDice : battle.enemyDamageDice;
        const roll = rollDiceExpression(diceStr);
        enemyDmgFormula = diceStr;
        enemyDmgRolls = roll.rolls;
        dmg = Math.max(4, Math.round(roll.total * (isCrit ? 1.65 : 1)));
        const shieldAbsorb = Math.min(nextTarget.shield || 0, dmg);
        nextTarget.shield = Math.max(0, (nextTarget.shield || 0) - shieldAbsorb);
        const hpDmg = Math.max(0, dmg - shieldAbsorb);
        nextTarget.hp = Math.max(0, nextTarget.hp - hpDmg);
        if (nextTarget.hp <= 0) {
          nextTarget.down = true;
        }
      }
      nextMembers[nextTarget.uid] = nextTarget;

      const enemyRoll: LiveDiceRollEvent = {
        id: `cd-e-${Date.now()}`,
        rollerSide: 'enemy',
        rollerName: battle.enemyName,
        rollerAvatar: battle.enemyPortrait || undefined,
        actionLabel: useSpecial ? `${battle.enemySpecialName} → ${target.characterName}` : `Strike → ${target.characterName}`,
        sides: 20,
        dieValue: d20,
        modifier: mod,
        total,
        targetDcOrAc: target.ac,
        targetLabel: 'AC',
        outcome: isCrit ? 'CRIT' : isFumble ? 'FUMBLE' : hit ? 'HIT' : 'MISS',
        damageFormula: enemyDmgFormula,
        damageRolls: enemyDmgRolls,
        damageOrEffect: hit
          ? `${dmg} damage to ${target.characterName}${nextTarget.down ? ' (DOWNED!)' : ''}`
          : `${target.characterName} dodged!`,
        timestamp: Date.now(),
      };

      const nextBattle: CoopActiveBattle = {
        ...battle,
        log: [
          {
            id: `bl-e-${Date.now()}`,
            tone: 'enemy' as const,
            text: hit
              ? `${battle.enemyName} uses ${useSpecial ? battle.enemySpecialName : 'Strike'} on ${target.characterName} (d20+${mod} = ${total} vs AC ${target.ac}) for ${dmg} damage!${
                  nextTarget.down ? ` ${target.characterName} is DOWN!` : ''
                }`
              : `${battle.enemyName} swings at ${target.characterName} (${total} vs AC ${target.ac}) and MISSES!`,
            timestamp: Date.now(),
          },
          ...(battle.log || []),
        ].slice(0, 35),
      };

      const anyAlive = Object.values(nextMembers).some((m) => !m.down && m.hp > 0);
      if (!anyAlive) {
        nextBattle.status = 'defeat';
        nextBattle.log.unshift({
          id: `bl-defeat-${Date.now()}`,
          tone: 'enemy',
          text: `DEFEAT! All party members fell to ${battle.enemyName}. Regroup and recover in the Tavern!`,
          timestamp: Date.now(),
        });
      } else {
        const { nextIdx, nextRound } = advanceTurnIndex(nextBattle, nextMembers);
        nextBattle.turnIndex = nextIdx;
        nextBattle.round = nextRound;
      }

      await onUpdateParty({
        members: nextMembers,
        activeBattle: nextBattle,
        diceFeed: [enemyRoll, ...(myParty.diceFeed || [])].slice(0, 24),
      });
    } finally {
      setBusyAction(false);
    }
  };

  // Auto-resolve enemy turn after a crisp 1.2s pause (driven by party leader so everyone watches live!)
  useEffect(() => {
    if (!myParty?.activeBattle || myParty.activeBattle.status !== 'active' || !isLeader) return;
    const currentTurn = myParty.activeBattle.turnOrder[myParty.activeBattle.turnIndex];
    if (currentTurn?.kind !== 'enemy') return;
    const timer = window.setTimeout(() => {
      handleResolveEnemyTurn();
    }, 1250);
    return () => window.clearTimeout(timer);
  }, [myParty?.activeBattle?.turnIndex, myParty?.activeBattle?.round, myParty?.activeBattle?.status, isLeader]);

  const handleClaimCoopVictoryRewards = async () => {
    if (!myParty?.activeBattle || myParty.activeBattle.status !== 'victory') return;
    const claimed = myParty.activeBattle.rewardClaimedByUids || [];
    if (claimed.includes(currentProfile.uid)) {
      onToast('You already claimed your rewards from this encounter.');
      return;
    }

    const battle = myParty.activeBattle;
    const sqBonus = battle.sourceSideQuestId
      ? COOP_NPC_SIDE_QUESTS.find((q) => q.id === battle.sourceSideQuestId)
      : null;

    const scaledXp = Math.max(
      20,
      Math.round((battle.enemyXpReward + (sqBonus?.rewardXp || 0)) * SOLO_BATTLE_XP_SCALE)
    );
    const scaledBp = Math.max(
      15,
      Math.round((battle.enemyBpXpReward + (sqBonus?.rewardBpXp || 0)) * SOLO_BATTLE_BP_XP_SCALE)
    );
    const goldEarned = battle.enemyGoldReward + (sqBonus?.rewardGold || 0);
    const lootName = sqBonus?.rewardItem || battle.enemyLootItem || undefined;

    if (linkedCharacter) {
      const res = applySoloRewardsToCharacter(
        linkedCharacter,
        {
          xp: scaledXp,
          goldGears: goldEarned,
          itemName: lootName,
        },
        `Co-op Victory: ${battle.enemyName}`
      );
      await onSaveCharacter(res.updated);
      await onAwardBpXp(scaledBp, `Co-op Victory: ${battle.enemyName}`, linkedCharacter.id);
      if (res.leveledUp && res.levelMilestone) {
        onToast(
          `LEVEL UP! Lv.${res.updated.level} ${res.levelMilestone.title} — ${res.levelMilestone.perkSummary}`
        );
      } else {
        onToast(`Claimed Co-op Victory Rewards: ${res.summaryParts.join(' · ')}`);
      }
    }

    const nextClaimed = [...claimed, currentProfile.uid];
    const allClaimed = myParty.memberUids.every((uid) => nextClaimed.includes(uid));

    const victoryScene =
      allClaimed && battle.sourceVictorySceneId ? campaign.scenes[battle.sourceVictorySceneId] : null;
    const nextRunestones =
      allClaimed &&
      battle.sourceRunestoneId &&
      !(myParty.runestonesFound || []).includes(battle.sourceRunestoneId)
        ? [...(myParty.runestonesFound || []), battle.sourceRunestoneId]
        : myParty.runestonesFound || [];

    await onUpdateParty({
      activeBattle: allClaimed
        ? null
        : {
            ...battle,
            rewardClaimedByUids: nextClaimed,
          },
      currentSceneId: victoryScene ? victoryScene.id : myParty.currentSceneId,
      currentRegionId: victoryScene ? victoryScene.regionId : myParty.currentRegionId,
      chapter: victoryScene ? Math.max(myParty.chapter || 1, victoryScene.chapter || 1) : myParty.chapter,
      runestonesFound: nextRunestones,
      activeSideQuestId: allClaimed && battle.sourceSideQuestId ? null : myParty.activeSideQuestId,
      status: allClaimed ? 'adventuring' : 'combat',
    });
  };

  // =============================================================
  // VIEW 1: NO ACTIVE PARTY -> CO-OP LOBBY BROWSER & SQUAD CREATOR
  // =============================================================
  if (!myParty) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-5 items-start">
        {/* Create New Co-op Party */}
        <section className="hextech-panel p-5 border-[#c89b3c]/75 space-y-4">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#0ac8b9]">
              Player-Only Multiplayer Squads
            </div>
            <h2 className="font-display text-xl font-bold text-[#f0e6d2] mt-0.5">Create Co-op Party Lobby</h2>
            <p className="text-xs text-[#94a3b8] mt-1">
              Assemble up to 4 real signed-in players for the 5 Runestones campaign &amp; regional NPC side quests.
              NPC combat companions are disabled in Co-op.
            </p>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newPartyName.trim()) return;
              setCreating(true);
              try {
                await onCreateParty(newPartyName.trim(), newVisibility, newStartRegion);
              } finally {
                setCreating(false);
              }
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-[11px] font-mono uppercase text-[#c89b3c] mb-1">Party Name</label>
              <input
                type="text"
                value={newPartyName}
                onChange={(e) => setNewPartyName(e.target.value)}
                maxLength={40}
                required
                className="w-full px-3 py-2 rounded-lg bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] text-sm text-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setNewVisibility('public')}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  newVisibility === 'public'
                    ? 'bg-[#0c2738] border-[#0ac8b9] text-[#0ac8b9]'
                    : 'bg-[#010a13] border-[#1e3550] text-[#94a3b8]'
                }`}
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Public Lobby</span>
              </button>
              <button
                type="button"
                onClick={() => setNewVisibility('invite_only')}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  newVisibility === 'invite_only'
                    ? 'bg-[#241a08] border-[#c89b3c] text-[#facc15]'
                    : 'bg-[#010a13] border-[#1e3550] text-[#94a3b8]'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Invite Only</span>
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-[#c89b3c] mb-1">Starting Region</label>
              <select
                value={newStartRegion}
                onChange={(e) => setNewStartRegion(e.target.value as SoloRegionId)}
                className="w-full px-3 py-2 rounded-lg bg-[#010a13] border border-[#1e3550] text-xs text-white"
              >
                {SOLO_REGION_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="hextech-btn-gold w-full py-2.5 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{creating ? 'Creating Lobby...' : 'Create Co-op Lobby'}</span>
            </button>
          </form>
        </section>

        {/* Live Open Co-op Lobbies Browser */}
        <section className="hextech-panel p-5 border-[#1e3550] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e3550] pb-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#f0e6d2]">Open Co-op Lobbies</h2>
              <p className="text-xs text-[#94a3b8]">
                Join an active real-player party or head to the Social Tavern to recruit teammates.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenTavern}
              className="px-3.5 py-2 rounded-lg bg-[#092431] hover:bg-[#10384c] border border-[#0ac8b9] text-xs font-bold text-[#0ac8b9] cursor-pointer"
            >
              Open Social Tavern
            </button>
          </div>

          {openParties.length === 0 ? (
            <div className="py-12 text-center space-y-2 text-xs text-[#64748b]">
              <Users className="w-10 h-10 mx-auto text-[#c89b3c]/50" />
              <div className="text-sm font-semibold text-[#cbd5e1]">No Open Co-op Lobbies Yet</div>
              <p>Create a new squad on the left and invite friends from the Social Tavern!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {openParties.map((p) => {
                const isFull = p.memberUids.length >= p.maxMembers;
                return (
                  <div
                    key={p.id}
                    className="p-4 rounded-xl bg-[#060f1e] border border-[#1e3550] hover:border-[#0ac8b9]/75 transition-colors space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-[#f0e6d2] truncate">{p.name}</h3>
                        <div className="text-[11px] font-mono text-[#0ac8b9]">
                          Leader: {p.leaderName} · Ch.{p.chapter} ·{' '}
                          {SOLO_REGIONS[p.currentRegionId]?.name || p.currentRegionId}
                        </div>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-[#facc15] shrink-0">
                        {p.memberUids.length}/{p.maxMembers}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {p.memberUids.map((uid) => {
                        const m = p.members?.[uid];
                        return (
                          <div
                            key={uid}
                            title={`${m?.username || 'Hero'} (Lv.${m?.characterLevel || 1})`}
                            className="w-8 h-8 rounded-full overflow-hidden border border-[#c89b3c] bg-[#010a13] flex items-center justify-center text-[10px] font-bold text-[#c89b3c]"
                          >
                            {m?.avatarUrl ? (
                              <img src={m.avatarUrl} alt={m.username} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                            ) : (
                              (m?.username || 'P').charAt(0)
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={isFull}
                      onClick={() => onJoinParty(p.id)}
                      className="w-full py-2 rounded-lg bg-[#0d273b] hover:bg-[#133955] border border-[#0ac8b9]/80 text-xs font-bold text-[#0ac8b9] disabled:opacity-45 cursor-pointer"
                    >
                      {isFull ? 'Squad Full (4/4)' : 'Join Co-op Party'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    );
  }

  // =============================================================
  // VIEW 2: ACTIVE CO-OP PARTY (PARTY FRAMES + VOTING + STORY / COMBAT)
  // =============================================================
  const activeNpc =
    (activeSideQuest && mergedNpcs[activeSideQuest.npcId]) ||
    (currentScene && mergedNpcs[currentScene.npcId]) ||
    Object.values(mergedNpcs)[0];

  const activeBattle = myParty.activeBattle;
  const activeTurn = activeBattle ? activeBattle.turnOrder[activeBattle.turnIndex] : null;
  const isMyCombatTurn = Boolean(
    activeBattle &&
      activeBattle.status === 'active' &&
      activeTurn?.kind === 'player' &&
      activeTurn.id === currentProfile.uid
  );

  return (
    <div className="space-y-4">
      {/* Live Admin Announcement Banner if injected */}
      {myParty.adminAnnouncement && (
        <div className="p-3.5 rounded-xl bg-violet-950/75 border border-violet-400 text-xs text-violet-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-violet-300 shrink-0" />
            <span>
              <strong>Admin Directive:</strong> {myParty.adminAnnouncement}
            </span>
          </div>
          {(isLeader || isAdmin) && (
            <button
              type="button"
              onClick={() => onUpdateParty({ adminAnnouncement: null })}
              className="text-[11px] font-mono text-violet-300 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Top League-Style Party Command Header */}
      <div className="hextech-panel p-4 border-[#c89b3c]/80 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#0ac8b9] uppercase tracking-wider">
            <span>Co-op 10-Chapter Campaign · The Iron Return</span>
            <span aria-hidden="true">·</span>
            <span>Player-Only Squad</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f0e6d2] flex flex-wrap items-center gap-2">
            <span>{myParty.name}</span>
            <span className="text-xs font-mono text-[#facc15] font-normal">
              Ch.{myParty.chapter || 1}/10 · {SOLO_REGIONS[myParty.currentRegionId]?.name || myParty.currentRegionId} ·{' '}
              {myParty.runestonesFound?.length || 0}/5 Runestones
            </span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenRegionHub && (
            <button
              type="button"
              onClick={() => onOpenRegionHub(myParty.currentRegionId)}
              className="px-3 py-2 rounded-lg bg-[#1d1507] hover:bg-[#2c200b] border border-[#c89b3c] text-xs font-semibold text-[#facc15] cursor-pointer"
            >
              Region Hub · Shop &amp; NPCs
            </button>
          )}
          <button
            type="button"
            onClick={onOpenTavern}
            className="px-3 py-2 rounded-lg bg-[#091b2e] hover:bg-[#112c4a] border border-[#0ac8b9]/75 text-xs font-semibold text-[#0ac8b9] cursor-pointer"
          >
            Recruit in Tavern
          </button>
          {myParty.status === 'lobby' && isLeader && (
            <button
              type="button"
              onClick={() => onUpdateParty({ status: 'adventuring' })}
              className="hextech-btn-gold px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Launch Co-op Campaign</span>
            </button>
          )}
          <button
            type="button"
            onClick={onLeaveParty}
            className="px-3 py-2 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-800/80 text-xs font-semibold text-red-200 flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave Squad</span>
          </button>
        </div>
      </div>

      {/* CHAMPION / VILLAIN ALIGNMENT METER */}
      <CoopAlignmentMeter
        score={currentProfile.alignmentScore ?? 0}
        perkApplied={linkedCharacter?.coopAlignmentPerk || currentProfile.alignmentPerkApplied}
      />

      {/* LEAGUE-STYLE REAL-PLAYER PARTY FRAMES (UP TO 4 PLAYERS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((slotIdx) => {
          const m = membersList[slotIdx];
          if (!m) {
            return (
              <div
                key={`empty-slot-${slotIdx}`}
                className="p-3.5 rounded-xl border border-dashed border-[#1e3550] bg-[#040b16]/70 flex flex-col items-center justify-center text-center min-h-[112px] space-y-1.5"
              >
                <Users className="w-5 h-5 text-[#475569]" />
                <div className="text-xs font-semibold text-[#64748b]">Open Player Slot {slotIdx + 1}</div>
                <button
                  type="button"
                  onClick={onOpenTavern}
                  className="text-[11px] font-mono text-[#0ac8b9] hover:underline cursor-pointer"
                >
                  Recruit Player in Tavern →
                </button>
              </div>
            );
          }

          const hpPct = Math.max(0, Math.min(100, Math.round((m.hp / Math.max(1, m.maxHp)) * 100)));
          const manaPct = Math.max(0, Math.min(100, Math.round((m.mana / Math.max(1, m.maxMana)) * 100)));
          const isTurnOwner = activeTurn?.kind === 'player' && activeTurn.id === m.uid;

          return (
            <div
              key={m.uid}
              className={`relative p-3.5 rounded-xl border transition-all space-y-2 ${
                m.down
                  ? 'bg-[#1a0a10]/90 border-red-700/80 opacity-80'
                  : isTurnOwner
                  ? 'bg-[#092133] border-[#0ac8b9] shadow-[0_0_22px_rgba(10,200,185,0.3)]'
                  : 'bg-[#071224]/95 border-[#c89b3c]/55'
              } ${m.uid === currentProfile.uid ? partyFlashClass : ''}`}
            >
              {m.uid === currentProfile.uid && (
                <CoopCombatVfxLayer events={combatVfx.filter((ev) => ev.target === 'player')} />
              )}
              <div className="flex items-center gap-2.5">
                <div className="relative w-11 h-11 rounded-full overflow-hidden border-2 border-[#c89b3c] bg-[#010a13] shrink-0">
                  {m.avatarUrl || m.characterPortrait ? (
                    <img
                      src={m.avatarUrl || m.characterPortrait}
                      alt={m.username}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-bold text-[#c89b3c]">
                      {m.username.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display font-bold text-xs text-[#f0e6d2] truncate flex items-center gap-1">
                      {m.uid === myParty.leaderUid && <Crown className="w-3 h-3 text-[#facc15] shrink-0" />}
                      {m.username}
                    </span>
                    <span className="text-[10px] font-mono text-[#facc15] tabular-nums shrink-0">
                      Lv.{m.characterLevel}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-[#0ac8b9] truncate">
                    {m.characterName} · AC {m.ac}
                  </div>
                </div>
              </div>

              {/* Segmented HP & Mana Bars */}
              <div className="space-y-1 text-[10px] font-mono tabular-nums">
                <div className="flex justify-between text-emerald-300">
                  <span>HP {m.hp}/{m.maxHp}{m.shield > 0 ? ` (+${m.shield} Shd)` : ''}</span>
                  <span>{m.down ? 'DOWNED' : isTurnOwner ? 'ACTIVE TURN' : m.ready ? 'READY' : 'WAITING'}</span>
                </div>
                <div className="h-2 rounded-full bg-[#020710] overflow-hidden border border-[#1e3550]">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-300"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
                <div className="h-1.5 rounded-full bg-[#020710] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-600 to-sky-400 transition-all duration-300"
                    style={{ width: `${manaPct}%` }}
                  />
                </div>
                {(m.shield > 0 || m.down) && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {m.shield > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-cyan-950/90 border border-cyan-400/70 text-[9px] font-bold text-cyan-200">
                        SHIELD +{m.shield}
                      </span>
                    )}
                    {m.down && (
                      <span className="px-1.5 py-0.5 rounded bg-red-950/90 border border-red-500/80 text-[9px] font-bold text-red-200">
                        DOWNED
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Ready Toggle or Kick Action */}
              <div className="flex items-center justify-between gap-1 pt-0.5">
                {m.uid === currentProfile.uid && myParty.status === 'lobby' && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateParty({
                        members: {
                          ...myParty.members,
                          [m.uid]: { ...m, ready: !m.ready },
                        },
                      })
                    }
                    className={`w-full py-1 rounded text-[11px] font-bold cursor-pointer ${
                      m.ready
                        ? 'bg-emerald-900/80 border border-emerald-400 text-emerald-100'
                        : 'bg-[#091428] border border-[#c89b3c] text-[#facc15]'
                    }`}
                  >
                    {m.ready ? 'Ready Checked ✓' : 'Click to Ready Up'}
                  </button>
                )}
                {(isLeader || isAdmin) && m.uid !== myParty.leaderUid && (
                  <button
                    type="button"
                    onClick={async () => {
                      const nextUids = myParty.memberUids.filter((id) => id !== m.uid);
                      const nextMembers = { ...myParty.members };
                      delete nextMembers[m.uid];
                      await onUpdateParty({ memberUids: nextUids, members: nextMembers });
                    }}
                    className="text-[10px] font-mono text-red-400 hover:text-red-200 flex items-center gap-1 ml-auto cursor-pointer"
                  >
                    <UserX className="w-3 h-3" /> Kick
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* LIVE SHARED VISUAL DICE TABLE (SEEN BY ALL PLAYERS & ADMINS) */}
      <LiveVisualDiceStage
        rolls={myParty.diceFeed || []}
        title="Co-op Shared Visual Dice Table (Players & Enemies Live)"
        onQuickRoll={async (sides) => {
          const dieValue = 1 + Math.floor(Math.random() * sides);
          const ev: LiveDiceRollEvent = {
            id: `coop-quick-${Date.now()}`,
            rollerSide: 'player',
            rollerUid: currentProfile.uid,
            rollerName: `${currentProfile.username} (${myMember?.characterName || 'Hero'})`,
            rollerAvatar: currentProfile.avatarUrl,
            actionLabel: `Party Table d${sides}`,
            sides,
            dieValue,
            modifier: 0,
            total: dieValue,
            outcome: sides === 20 && dieValue === 20 ? 'CRIT' : sides === 20 && dieValue === 1 ? 'FUMBLE' : 'PASS',
            timestamp: Date.now(),
          };
          await onUpdateParty({ diceFeed: [ev, ...(myParty.diceFeed || [])].slice(0, 20) });
        }}
      />

      {/* ACTIVE FAIR PARTY DESTINATION / CHOICE VOTING PANEL */}
      {myParty.activeVote && myParty.activeVote.status === 'open' && (
        <section className="hextech-panel p-4 border-2 border-[#0ac8b9] bg-[#061829]/95 space-y-3 shadow-[0_0_28px_rgba(10,200,185,0.22)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#0ac8b9] flex items-center gap-1.5">
                <Vote className="w-4 h-4" />
                <span>Party Destination Vote · Change Your Vote Freely Until Lock-In</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#f0e6d2] mt-0.5">
                {myParty.activeVote.prompt}
              </h3>
            </div>

            <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
              <span className="text-[#facc15] flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {Math.max(0, Math.ceil((myParty.activeVote.expiresAt - nowMs) / 1000))}s
              </span>
              {(isLeader || isAdmin) && (
                <>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={resolveActiveVote}
                    className="px-3 py-1.5 rounded bg-emerald-900 hover:bg-emerald-800 border border-emerald-400 text-emerald-100 font-bold cursor-pointer"
                  >
                    Lock In &amp; Resolve
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateParty({ activeVote: null })}
                    className="px-2.5 py-1.5 rounded bg-[#091428] border border-[#1e3550] text-[#94a3b8] hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {myParty.activeVote.options.map((opt) => {
              const voters = Object.entries(myParty.activeVote?.votes || {})
                .filter(([, chosenId]) => chosenId === opt.id)
                .map(([uid]) => myParty.members?.[uid])
                .filter(Boolean);
              const myChoice = myParty.activeVote?.votes?.[currentProfile.uid] === opt.id;
              const pct = Math.round((voters.length / Math.max(1, membersList.length)) * 100);

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => castOrChangeVote(opt.id)}
                  className={`relative overflow-hidden text-left p-3.5 rounded-lg border transition-all cursor-pointer ${
                    myChoice
                      ? 'bg-[#0c2d3d] border-[#0ac8b9] shadow-[0_0_16px_rgba(10,200,185,0.2)]'
                      : 'bg-[#040c18] border-[#1e3550] hover:border-[#c89b3c]'
                  }`}
                >
                  <div
                    className="absolute inset-y-0 left-0 bg-[#0ac8b9]/15 transition-all duration-300 pointer-events-none"
                    style={{ width: `${pct}%` }}
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-[#f0e6d2] flex items-center gap-1.5">
                        {myChoice && <CheckCircle2 className="w-4 h-4 text-[#0ac8b9] shrink-0" />}
                        <span className="truncate">{opt.label}</span>
                      </div>
                      {opt.sublabel && <div className="text-[11px] text-[#94a3b8] truncate mt-0.5">{opt.sublabel}</div>}
                    </div>
                    <span className="text-xs font-mono font-bold tabular-nums text-[#facc15] shrink-0">
                      {voters.length}/{membersList.length}
                    </span>
                  </div>
                  {voters.length > 0 && (
                    <div className="relative z-10 flex items-center gap-1.5 mt-2">
                      {voters.map((v) => (
                        <span
                          key={v!.uid}
                          className="text-[10px] font-mono text-[#cbd5e1] bg-[#010a13]/80 px-1.5 py-0.5 rounded border border-[#1e3550]"
                        >
                          {v!.username}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* ======================================================= */}
      {/* ACTIVE SYNCHRONIZED CO-OP COMBAT STAGE                  */}
      {/* ======================================================= */}
      {activeBattle ? (
        <section
          className={`relative hextech-panel p-5 border-2 border-red-500/75 bg-gradient-to-b from-[#170911] via-[#091224] to-[#040a15] space-y-4 ${enemyFlashClass}`}
        >
          <CoopCombatVfxLayer events={combatVfx.filter((ev) => ev.target === 'enemy')} />
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-red-900/50 pb-4">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-red-500 bg-[#010a13] shrink-0 flex items-center justify-center">
                {activeBattle.enemyPortrait ? (
                  <img
                    src={activeBattle.enemyPortrait}
                    alt={activeBattle.enemyName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Skull className="w-10 h-10 text-red-400" />
                )}
              </div>
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-red-400">
                  Co-op Encounter · Round {activeBattle.round} · AC {activeBattle.enemyAc}
                </div>
                <h3 className="font-display text-2xl font-bold text-[#f0e6d2]">{activeBattle.enemyName}</h3>
                <p className="text-xs text-[#cbd5e1]">{activeBattle.enemyTitle}</p>
              </div>
            </div>

            <div className="w-full md:w-72 space-y-1.5 font-mono tabular-nums">
              <div className="flex justify-between text-xs">
                <span className="text-red-300 font-bold">
                  HP {activeBattle.enemyHp}/{activeBattle.enemyMaxHp}
                </span>
                {activeBattle.enemyShield > 0 && (
                  <span className="text-cyan-300">+{activeBattle.enemyShield} Shield</span>
                )}
              </div>
              <div className="h-3.5 rounded-full bg-[#02060e] border border-red-900/80 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-700 via-red-500 to-amber-500 transition-all duration-300"
                  style={{
                    width: `${Math.max(0, Math.round((activeBattle.enemyHp / Math.max(1, activeBattle.enemyMaxHp)) * 100))}%`,
                  }}
                />
              </div>
              <div className="text-[11px] text-[#94a3b8]">
                Active Turn:{' '}
                <strong className={activeTurn?.kind === 'enemy' ? 'text-red-300' : 'text-[#0ac8b9]'}>
                  {activeTurn?.name || 'Resolving...'}
                </strong>
              </div>
            </div>
          </div>

          {/* Live D&D Initiative Order Track */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
            <span className="text-[#94a3b8] uppercase tracking-wider mr-1">Initiative:</span>
            {activeBattle.turnOrder.map((entry, idx) => {
              const isCurrent = idx === activeBattle.turnIndex;
              return (
                <span
                  key={`${entry.kind}-${entry.id}`}
                  className={`px-2 py-0.5 rounded border ${
                    isCurrent
                      ? entry.kind === 'enemy'
                        ? 'bg-red-900/80 border-red-400 text-white font-bold'
                        : 'bg-[#0c2d3d] border-[#0ac8b9] text-[#0ac8b9] font-bold'
                      : 'bg-[#040c18] border-[#1e3550] text-[#94a3b8]'
                  }`}
                >
                  {entry.name} ({entry.initiative})
                </span>
              );
            })}
            {activeBattle.enemyStunned && (
              <span className="ml-auto px-2 py-0.5 rounded bg-amber-900/70 border border-amber-400 text-amber-200 font-bold">
                ENEMY STUNNED
              </span>
            )}
          </div>

          {/* Combat Actions Bar (Full D&D Q/W/E/R + Core Actions) */}
          {activeBattle.status === 'active' ? (
            <div className="space-y-3">
              {activeTurn?.kind === 'enemy' ? (
                <div className="p-4 rounded-xl bg-red-950/50 border border-red-600/70 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-red-100">
                    <strong>{activeBattle.enemyName}&rsquo;s Turn!</strong>{' '}
                    {activeBattle.enemyStunned
                      ? 'Stunned — enemy skips this turn!'
                      : 'Preparing live dice attack & damage roll...'}
                  </div>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={handleResolveEnemyTurn}
                    className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-600 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Dices className="w-4 h-4" />
                    <span>{activeBattle.enemyStunned ? 'Skip Stunned Turn' : 'Roll Enemy Turn Now'}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {/* Q / W / E / R Class Ability Kit */}
                  {myClassKit.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                      {myClassKit.map((slot) => (
                        <button
                          key={slot.key}
                          type="button"
                          disabled={!isMyCombatTurn || busyAction || (myMember?.mana || 0) < slot.manaCost}
                          onClick={() => handleCoopPlayerCombatAction('ability', slot)}
                          className={`p-2.5 rounded-xl border text-left transition-all disabled:opacity-40 cursor-pointer ${
                            slot.key === 'R'
                              ? 'bg-[#21103a] hover:bg-[#2f1654] border-fuchsia-400/80'
                              : 'bg-[#121633] hover:bg-[#1b224f] border-indigo-400/75'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-display font-bold text-[#f0e6d2] truncate">
                              [{slot.key}] {slot.name}
                            </span>
                            <span className="text-[10px] font-mono text-cyan-300 shrink-0">{slot.manaCost} MP</span>
                          </div>
                          <div className="text-[10px] font-mono text-[#a0b0c8] mt-0.5 truncate">
                            {slot.diceExpr} · {slot.statusApplied ? `${slot.damageType.toUpperCase()} + ${slot.statusApplied}` : slot.damageType.toUpperCase()}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Core D&D Tactical Actions */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      disabled={!isMyCombatTurn || busyAction}
                      onClick={() => handleCoopPlayerCombatAction('strike')}
                      className="p-3 rounded-xl bg-[#0d2238] hover:bg-[#143454] border border-[#0ac8b9] text-left disabled:opacity-40 cursor-pointer"
                    >
                      <div className="text-xs font-display font-bold text-white flex items-center gap-1.5">
                        <Swords className="w-4 h-4 text-[#0ac8b9]" /> Weapon Strike
                      </div>
                      <div className="text-[11px] font-mono text-[#94a3b8] mt-0.5">0 MP · d20 Attack · 1d10+3</div>
                    </button>

                    <button
                      type="button"
                      disabled={!isMyCombatTurn || busyAction}
                      onClick={() => handleCoopPlayerCombatAction('rally')}
                      className="p-3 rounded-xl bg-[#092b24] hover:bg-[#0e4237] border border-emerald-400 text-left disabled:opacity-40 cursor-pointer"
                    >
                      <div className="text-xs font-display font-bold text-emerald-100 flex items-center gap-1.5">
                        <Heart className="w-4 h-4 text-emerald-300" /> Squad Rally
                      </div>
                      <div className="text-[11px] font-mono text-emerald-200/80 mt-0.5">5 MP · 2d6+4 Party Heal</div>
                    </button>

                    <button
                      type="button"
                      disabled={!isMyCombatTurn || busyAction}
                      onClick={() => handleCoopPlayerCombatAction('defend')}
                      className="p-3 rounded-xl bg-[#1f1908] hover:bg-[#30260d] border border-[#c89b3c] text-left disabled:opacity-40 cursor-pointer"
                    >
                      <div className="text-xs font-display font-bold text-[#facc15] flex items-center gap-1.5">
                        <Shield className="w-4 h-4 text-[#facc15]" /> Guard &amp; Focus
                      </div>
                      <div className="text-[11px] font-mono text-[#cbd5e1] mt-0.5">+16 Shield · +6 Mana</div>
                    </button>

                    <button
                      type="button"
                      disabled={
                        !isMyCombatTurn ||
                        busyAction ||
                        !membersList.some((m) => m.down && m.uid !== currentProfile.uid)
                      }
                      onClick={() => handleCoopPlayerCombatAction('revive')}
                      className="p-3 rounded-xl bg-[#1c1026] hover:bg-[#2c193b] border border-amber-400/80 text-left disabled:opacity-35 cursor-pointer"
                    >
                      <div className="text-xs font-display font-bold text-amber-200 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-amber-300" /> Field Revive
                      </div>
                      <div className="text-[11px] font-mono text-amber-100/75 mt-0.5">4 MP · Medicine DC 10</div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : activeBattle.status === 'victory' ? (
            <div className="p-5 rounded-xl bg-emerald-950/55 border border-emerald-400 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h4 className="font-display text-xl font-bold text-emerald-200 flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#facc15]" />
                  <span>Co-op Victory Over {activeBattle.enemyName}!</span>
                </h4>
                <p className="text-xs text-emerald-100/85 mt-1">
                  Every party member claims their earned XP, Gold Gears, and Loot directly onto
                  their permanent Character Sheet.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClaimCoopVictoryRewards}
                className="hextech-btn-gold px-5 py-2.5 text-xs font-bold uppercase cursor-pointer"
              >
                {(activeBattle.rewardClaimedByUids || []).includes(currentProfile.uid)
                  ? 'Claimed — Waiting on Squad'
                  : 'Claim Victory Rewards'}
              </button>
            </div>
          ) : (
            <div className="p-5 rounded-xl bg-red-950/60 border border-red-500 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h4 className="font-display text-xl font-bold text-red-200">Squad Defeated</h4>
                <p className="text-xs text-red-100/80 mt-1">
                  Regroup, recover your squad’s HP &amp; Mana, and return stronger!
                </p>
              </div>
              {isLeader && (
                <button
                  type="button"
                  onClick={async () => {
                    const revived: Record<string, CoopPartyMember> = {};
                    Object.entries(myParty.members || {}).forEach(([uid, m]) => {
                      revived[uid] = { ...m, hp: m.maxHp, mana: m.maxMana, down: false, shield: 0 };
                    });
                    await onUpdateParty({
                      members: revived,
                      activeBattle: null,
                      status: 'adventuring',
                    });
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#0d2238] border border-[#0ac8b9] text-xs font-bold text-[#0ac8b9] cursor-pointer"
                >
                  Recover &amp; Return to Story
                </button>
              )}
            </div>
          )}

          {/* Live Combat Log */}
          <div className="p-3 rounded-lg bg-[#020812] border border-[#1e3550] max-h-40 overflow-y-auto space-y-1 text-xs font-mono">
            {(activeBattle.log || []).map((entry) => (
              <div
                key={entry.id}
                className={
                  entry.tone === 'enemy'
                    ? 'text-red-300'
                    : entry.tone === 'crit'
                    ? 'text-[#facc15] font-bold'
                    : entry.tone === 'heal'
                    ? 'text-emerald-300'
                    : 'text-[#cbd5e1]'
                }
              >
                {entry.text}
              </div>
            ))}
          </div>
        </section>
      ) : (
        /* ======================================================= */
        /* ACTIVE CO-OP CAMPAIGN STORY & REGIONAL NPC SIDE QUESTS  */
        /* ======================================================= */
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start">
          <section className="hextech-panel overflow-hidden border-[#c89b3c]/70">
            {/* Toolbar: 10-Chapter Campaign + Travel Vote + NPC Side Quests + Choice Vote */}
            <div className="p-3.5 bg-[#060f1e] border-b border-[#1e3550] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowChapters((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-[#161029] hover:bg-[#231942] border border-indigo-400/80 text-xs font-semibold text-indigo-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <ScrollText className="w-3.5 h-3.5" />
                  <span>10-Chapter Story (Ch.{myParty.chapter || 1}/10)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowTravelModal((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-[#0b2338] hover:bg-[#113554] border border-[#0ac8b9]/80 text-xs font-semibold text-[#0ac8b9] flex items-center gap-1.5 cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Propose Travel Vote</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSideQuests((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-[#201708] hover:bg-[#31230c] border border-[#c89b3c]/80 text-xs font-semibold text-[#facc15] flex items-center gap-1.5 cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>NPC Side Quests ({myParty.completedSideQuests?.length || 0}/{COOP_NPC_SIDE_QUESTS.length})</span>
                </button>
              </div>

              {currentScene && !activeSideQuest && currentScene.choices.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    startDestinationVote(
                      'choice',
                      `Vote on Next Action: ${currentScene.title}`,
                      currentScene.choices.slice(0, 4).map((c) => ({
                        id: c.id,
                        label: c.label,
                        sublabel: c.skillCheck ? `${c.skillCheck.skillLabel} DC ${c.skillCheck.dc}` : c.sublabel,
                        choiceId: c.id,
                      }))
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#16102b] hover:bg-[#231945] border border-violet-400/80 text-xs font-semibold text-violet-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Vote className="w-3.5 h-3.5" />
                  <span>Put Choices to Party Vote</span>
                </button>
              )}
            </div>

            {/* Full 10-Chapter Co-op Campaign Navigator */}
            {showChapters && (
              <div className="p-4 bg-[#050b19] border-b border-indigo-500/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-display font-bold text-indigo-200">
                      The Iron Return · Complete 10-Chapter Co-op Campaign
                    </div>
                    <p className="text-[11px] text-[#94a3b8]">
                      Play all 10 chapters together as a squad — Party Leader can launch any chapter directly.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowChapters(false)}
                    className="text-xs text-[#94a3b8] hover:text-white cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                  {SOLO_TEN_CHAPTERS.map((ch) => {
                    const isCurrent = (myParty.chapter || 1) === ch.chapter;
                    const chapterEntryScene =
                      Object.values(campaign.scenes).find((s) => s.chapter === ch.chapter) ||
                      campaign.scenes[campaign.regionEntryScenes[ch.regionId] || ''];
                    return (
                      <div
                        key={ch.chapter}
                        className={`p-3 rounded-lg border flex items-start justify-between gap-2.5 ${
                          isCurrent
                            ? 'bg-indigo-950/50 border-indigo-400'
                            : 'bg-[#030914] border-[#1e3550]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-display font-bold text-[#f0e6d2]">
                            Ch.{ch.chapter}: {ch.title}
                          </div>
                          <div className="text-[10px] font-mono text-[#0ac8b9] mt-0.5">
                            {SOLO_REGIONS[ch.regionId]?.name || ch.regionId}
                          </div>
                          <p className="text-[11px] text-[#94a3b8] mt-1 leading-relaxed">{ch.summary}</p>
                        </div>
                        {chapterEntryScene && (isLeader || isAdmin) && (
                          <button
                            type="button"
                            onClick={async () => {
                              await onUpdateParty({
                                chapter: ch.chapter,
                                currentRegionId: chapterEntryScene.regionId,
                                currentSceneId: chapterEntryScene.id,
                                activeSideQuestId: null,
                                visitedRegions: Array.from(
                                  new Set([...(myParty.visitedRegions || []), chapterEntryScene.regionId])
                                ),
                                storyLog: [
                                  {
                                    id: `log-ch-${Date.now()}`,
                                    speaker: `Chapter ${ch.chapter}`,
                                    text: `Squad advanced to Chapter ${ch.chapter}: ${ch.title} in ${
                                      SOLO_REGIONS[ch.regionId]?.name || ch.regionId
                                    }.`,
                                    tone: 'story' as const,
                                    timestamp: Date.now(),
                                  },
                                  ...(myParty.storyLog || []),
                                ].slice(0, 40),
                              });
                              setShowChapters(false);
                              onToast(`Launched Chapter ${ch.chapter}: ${ch.title}!`);
                            }}
                            className="px-2.5 py-1.5 rounded bg-[#0c273b] hover:bg-[#133b59] border border-[#0ac8b9] text-[10px] font-bold text-[#0ac8b9] shrink-0 cursor-pointer"
                          >
                            {isCurrent ? 'Active' : 'Play Ch.'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Inline Travel Destination Vote Proposal Picker (All 14 Runeterra Regions) */}
            {showTravelModal && (
              <div className="p-4 bg-[#040d1a] border-b border-[#0ac8b9]/50 space-y-3">
                <div className="text-xs font-display font-bold text-[#0ac8b9]">
                  Launch a Party Travel Vote (All {SOLO_REGION_LIST.length} Runeterra Regions)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2">
                  {SOLO_REGION_LIST.map((reg) => (
                    <button
                      key={reg.id}
                      type="button"
                      onClick={() => {
                        const nearby = SOLO_REGION_LIST.filter((r) => r.id !== myParty.currentRegionId).slice(0, 4);
                        const opts = nearby.some((r) => r.id === reg.id) ? nearby : [reg, ...nearby.slice(0, 3)];
                        startDestinationVote(
                          'travel',
                          'Where should our Co-op party travel next?',
                          opts.map((r) => ({
                            id: r.id,
                            label: r.name,
                            sublabel: r.subtitle,
                            regionId: r.id,
                          }))
                        );
                      }}
                      className="p-2.5 rounded-lg bg-[#091629] hover:bg-[#102948] border border-[#1e3550] hover:border-[#0ac8b9] text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[#f0e6d2] truncate">{reg.name}</div>
                      <div className="text-[10px] text-[#94a3b8] truncate">{reg.subtitle}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Expanded Regional NPC Side Quests Browser */}
            {showSideQuests && (
              <div className="p-4 bg-[#070f1d] border-b border-[#c89b3c]/60 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-[#facc15]">
                    Regional NPC Co-op Side Quests (8 Expanded Adventures)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowSideQuests(false)}
                    className="text-xs text-[#94a3b8] hover:text-white cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                  {COOP_NPC_SIDE_QUESTS.map((sq) => {
                    const giver = mergedNpcs[sq.npcId];
                    const done = (myParty.completedSideQuests || []).includes(sq.id);
                    return (
                      <div
                        key={sq.id}
                        className={`p-3 rounded-xl border space-y-2 ${
                          done ? 'bg-emerald-950/25 border-emerald-700/60' : 'bg-[#040a15] border-[#1e3550]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#c89b3c] bg-[#010a13] shrink-0">
                            {giver?.portraitUrl && (
                              <img
                                src={giver.portraitUrl}
                                alt={giver.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-display font-bold text-[#f0e6d2] truncate">{sq.title}</div>
                            <div className="text-[10px] font-mono text-[#0ac8b9] truncate">
                              {giver?.name || sq.npcId} · {SOLO_REGIONS[sq.regionId]?.name} · {sq.difficulty} (Lv.{sq.recommendedLevel}+)
                            </div>
                          </div>
                        </div>
                        <p className="text-[11px] text-[#a0b0c8] leading-relaxed">{sq.summary}</p>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="text-[10px] font-mono text-[#facc15]">
                            +{sq.rewardGold} GG · {sq.rewardItem}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              startDestinationVote('sidequest', `Start NPC Side Quest: ${sq.title}?`, [
                                {
                                  id: sq.id,
                                  label: `Accept: ${sq.title}`,
                                  sublabel: `${SOLO_REGIONS[sq.regionId]?.name} · ${sq.difficulty}`,
                                  sideQuestId: sq.id,
                                },
                                {
                                  id: 'stay_main',
                                  label: 'Stay on Main 5 Runestones Path',
                                  sublabel: 'Keep current objective',
                                },
                              ])
                            }
                            className="px-2.5 py-1 rounded bg-[#0d273b] hover:bg-[#133955] border border-[#0ac8b9] text-[11px] font-bold text-[#0ac8b9] cursor-pointer"
                          >
                            {done ? 'Replay Vote' : 'Vote to Start'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Main Narrative Stage: Either Active NPC Side Quest OR Main 5 Runestones Scene */}
            <div className="p-5 space-y-4 bg-[#040b16]">
              {/* NPC Portrait + Dialogue Header (Preserves ALL custom uploaded NPC artwork!) */}
              <div className="flex flex-col sm:flex-row items-start gap-4">
                {activeNpc && (
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden border-2 border-[#c89b3c] bg-[#010a13] shrink-0 shadow-[0_6px_22px_rgba(0,0,0,0.75)]">
                    <img
                      src={activeNpc.portraitUrl}
                      alt={activeNpc.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#0ac8b9]">
                    {activeSideQuest
                      ? `Regional NPC Side Quest · Stage ${(myParty.activeSideQuestStage || 0) + 1}/${activeSideQuest.stages.length}`
                      : `${currentScene?.locationLabel || 'Runeterra'} · Chapter ${myParty.chapter}`}
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#f0e6d2]">
                    {activeSideQuest ? activeSideQuest.title : currentScene?.title || 'The Iron Return'}
                  </h3>
                  {activeNpc && (
                    <div className="text-xs font-mono text-[#facc15]">
                      {activeNpc.name} — {activeNpc.title}
                    </div>
                  )}
                  <p className="text-sm text-[#e2e8f0] leading-relaxed pt-1 whitespace-pre-line">
                    {activeSideQuest
                      ? activeSideQuest.stages[myParty.activeSideQuestStage || 0]?.narrative || activeSideQuest.summary
                      : currentScene?.text}
                  </p>
                </div>
              </div>

              {/* Action Choices */}
              {activeSideQuest ? (
                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#1e3550]">
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={handleRollSideQuestStage}
                    className="hextech-btn-gold px-5 py-2.5 text-xs font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <Dices className="w-4 h-4" />
                    <span>
                      Roll {activeSideQuest.stages[myParty.activeSideQuestStage || 0]?.skillLabel} (DC{' '}
                      {activeSideQuest.stages[myParty.activeSideQuestStage || 0]?.dc})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateParty({ activeSideQuestId: null, activeSideQuestStage: 0 })}
                    className="px-4 py-2.5 rounded-lg bg-[#091428] border border-[#1e3550] text-xs text-[#a0b0c8] hover:text-white cursor-pointer"
                  >
                    Return to Main 5 Runestones Story
                  </button>
                </div>
              ) : (
                currentScene && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#1e3550]">
                    {currentScene.choices.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => executeStoryChoice(ch.id)}
                        className="p-3.5 rounded-xl bg-[#081529] hover:bg-[#0f2647] border border-[#1e3550] hover:border-[#0ac8b9] text-left transition-all cursor-pointer space-y-1"
                      >
                        <div className="font-display font-bold text-sm text-[#f0e6d2] flex items-center justify-between gap-2">
                          <span>{ch.label}</span>
                          {ch.triggerBattleId && <Swords className="w-4 h-4 text-red-400 shrink-0" />}
                        </div>
                        {(ch.sublabel || ch.skillCheck) && (
                          <div className="text-[11px] font-mono text-[#0ac8b9]">
                            {ch.skillCheck
                              ? `Roll ${ch.skillCheck.skillLabel} (${ch.skillCheck.ability.toUpperCase()} DC ${ch.skillCheck.dc})`
                              : ch.sublabel}
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                )
              )}
            </div>
          </section>

          {/* RIGHT SIDEBAR: 5 Runestones Tracker + Shared Adventure Log */}
          <aside className="space-y-4">
            <div className="hextech-panel p-4 border-[#c89b3c]/60 space-y-2.5">
              <div className="text-xs font-display font-bold uppercase tracking-wider text-[#facc15] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>The 5 Runestones ({myParty.runestonesFound?.length || 0}/5)</span>
              </div>
              <div className="space-y-1.5">
                {IRON_RUNESTONES.map((rs) => {
                  const found = (myParty.runestonesFound || []).includes(rs.id);
                  return (
                    <div
                      key={rs.id}
                      className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                        found
                          ? 'bg-emerald-950/40 border-emerald-500/70 text-emerald-200'
                          : 'bg-[#040b16] border-[#1e3550] text-[#94a3b8]'
                      }`}
                    >
                      <span className="truncate font-semibold">{rs.name}</span>
                      <span className="text-[10px] font-mono shrink-0">{found ? 'CLAIMED' : rs.regionId}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="hextech-panel p-4 border-[#1e3550] space-y-2.5">
              <div className="text-xs font-display font-bold uppercase tracking-wider text-[#0ac8b9]">
                Live Squad Chronicle
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                {(myParty.storyLog || []).length === 0 ? (
                  <p className="text-[#64748b]">Your party’s decisions, votes, and battles appear here live.</p>
                ) : (
                  (myParty.storyLog || []).map((entry) => (
                    <div key={entry.id} className="p-2 rounded bg-[#040b16] border border-[#1e3550]/80">
                      <div className="text-[10px] font-mono text-[#c89b3c]">{entry.speaker}</div>
                      <p className="text-[#cbd5e1] mt-0.5 leading-snug">{entry.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
