import React, { useMemo, useState } from 'react';
import {
  Character,
  CoopPartyDocument,
  CoopPlayerProfile,
  LeagueAbilitySlot,
  LiveDiceRollEvent,
  SoloNpcDocument,
  SoloRegionId,
} from '../../types';
import {
  COOP_FULL_TRUST_THRESHOLD,
  COOP_LIVING_REGIONS,
  CoopDynamicEncounter,
  CoopNpcDialogueOption,
  CoopRegionShopItem,
  getCoopNpcTrustTier,
} from '../../data/coopRegionsData';
import {
  SOLO_BATTLE_BP_XP_SCALE,
  SOLO_BATTLE_XP_SCALE,
  SOLO_REGION_LIST,
  SOLO_REGIONS,
  applySoloRewardsToCharacter,
} from '../../data/soloStoryData';
import { getCoopEnemyById, rollDiceNotation, scaleEnemyForCoopParty } from '../../data/coopMultiplayerData';
import { buildLeagueAbilityKit, rollDiceExpression } from '../../utils/combatKits';
import { LiveVisualDiceStage } from '../LiveVisualDiceStage';
import { CoopAlignmentMeter } from './CoopAlignmentMeter';
import {
  CoopCombatVfxItem,
  CoopCombatVfxLayer,
  deriveCombatVfxFromDiceEvent,
} from './CoopCombatVfxLayer';
import {
  Award,
  CheckCircle2,
  Coins,
  Compass,
  Dices,
  Flame,
  Heart,
  Lock,
  MessageSquare,
  Shield,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';

interface CoopRegionHubPanelProps {
  regionId: SoloRegionId;
  currentProfile: CoopPlayerProfile;
  linkedCharacter: Character;
  mergedNpcs: Record<string, SoloNpcDocument>;
  myParty: CoopPartyDocument | null;
  onSelectRegion: (regionId: SoloRegionId) => void;
  onAdjustAlignment: (delta: number, reason: string) => Promise<void>;
  onAdjustNpcTrust: (npcId: string, delta: number, npcName: string) => Promise<void>;
  onMarkTrustQuestDone: (questId: string) => Promise<void>;
  onLaunchPartyBattle?: (enemyId: string, meta?: { encounterId?: string; trustQuestId?: string }) => Promise<void>;
  onSaveCharacter: (char: Character) => Promise<void>;
  onAwardBpXp: (amount: number, source: string, characterId?: string) => Promise<void>;
  onToast: (msg: string) => void;
  isAdmin?: boolean;
}

interface QuickSkirmishState {
  title: string;
  enemyName: string;
  enemyTitle: string;
  enemyHp: number;
  enemyMaxHp: number;
  enemyAc: number;
  enemyAtkBonus: number;
  enemyDmgDice: string;
  enemySpecialName: string;
  enemySpecialDice: string;
  enemyStunned: boolean;
  playerHp: number;
  playerMaxHp: number;
  playerMana: number;
  playerMaxMana: number;
  playerShield: number;
  playerAc: number;
  round: number;
  turn: 'player' | 'enemy';
  abilities: LeagueAbilitySlot[];
  xpReward: number;
  bpXpReward: number;
  goldReward: number;
  lootItem: string;
  trustQuestId?: string;
  alignmentOnWin?: number;
  status: 'active' | 'victory' | 'defeat';
  log: string[];
}

export const CoopRegionHubPanel: React.FC<CoopRegionHubPanelProps> = ({
  regionId,
  currentProfile,
  linkedCharacter,
  mergedNpcs,
  myParty,
  onSelectRegion,
  onAdjustAlignment,
  onAdjustNpcTrust,
  onMarkTrustQuestDone,
  onLaunchPartyBattle,
  onSaveCharacter,
  onAwardBpXp,
  onToast,
  isAdmin = false,
}) => {
  const [subTab, setSubTab] = useState<'npc' | 'shop' | 'encounters'>('npc');
  const [lastDialogueReply, setLastDialogueReply] = useState<{
    npcName: string;
    text: string;
    trustDelta: number;
    alignmentDelta: number;
  } | null>(null);
  const [resolvedRescueIds, setResolvedRescueIds] = useState<string[]>([]);
  const [diceRolls, setDiceRolls] = useState<LiveDiceRollEvent[]>([]);
  const [skirmish, setSkirmish] = useState<QuickSkirmishState | null>(null);
  const [skirmishVfx, setSkirmishVfx] = useState<CoopCombatVfxItem[]>([]);
  const [skirmishFlashClass, setSkirmishFlashClass] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const regionMeta = SOLO_REGIONS[regionId] || SOLO_REGIONS.piltover;
  const living = COOP_LIVING_REGIONS[regionId] || COOP_LIVING_REGIONS.piltover;
  const npcProfile = mergedNpcs[living.npc.npcId];
  const npcName = npcProfile?.name || living.npc.npcId;
  const npcTrustScore = currentProfile.npcTrust?.[living.npc.npcId] ?? 0;
  const trustTier = getCoopNpcTrustTier(npcTrustScore);
  const trustQuestDone = (currentProfile.completedTrustQuests || []).includes(living.npc.trustQuest.id);
  const gold = Number(linkedCharacter.wallet?.goldGears || 0);

  const pushRoll = (ev: LiveDiceRollEvent) => {
    setDiceRolls((prev) => [ev, ...prev].slice(0, 14));
    const vfx = deriveCombatVfxFromDiceEvent(ev);
    if (vfx) {
      setSkirmishVfx((prev) => [...prev.slice(-4), vfx]);
      const cls =
        vfx.tone === 'crit'
          ? 'coop-vfx-crit-burst'
          : vfx.tone === 'heal' || vfx.tone === 'shield'
            ? 'coop-vfx-heal-flash'
            : vfx.tone === 'damage' || vfx.tone === 'status'
              ? 'coop-vfx-hit-flash'
              : '';
      if (cls) {
        setSkirmishFlashClass(cls);
        window.setTimeout(() => setSkirmishFlashClass(''), 620);
      }
      window.setTimeout(() => {
        setSkirmishVfx((prev) => prev.filter((item) => item.id !== vfx.id));
      }, 1300);
    }
  };

  // Start a D&D turn-based encounter (launches shared party combat if in party, or live skirmish here!)
  const startEncounterCombat = async (
    enemyId: string,
    title: string,
    opts?: {
      encounterId?: string;
      trustQuestId?: string;
      rewardXp?: number;
      rewardBpXp?: number;
      rewardGold?: number;
      rewardItem?: string;
      alignmentOnWin?: number;
    }
  ) => {
    if (myParty && !myParty.activeBattle && onLaunchPartyBattle) {
      await onLaunchPartyBattle(enemyId, {
        encounterId: opts?.encounterId,
        trustQuestId: opts?.trustQuestId,
      });
      return;
    }

    const base = getCoopEnemyById(enemyId);
    const scaled = scaleEnemyForCoopParty(base, 1);
    const playerDexMod = Math.floor(((linkedCharacter.stats?.dex || 10) - 10) / 2);
    const pInitDie = 1 + Math.floor(Math.random() * 20);
    const eInitDie = 1 + Math.floor(Math.random() * 20);
    const pInit = pInitDie + playerDexMod;
    const eInit = eInitDie + 2;

    pushRoll({
      id: `init-e-${Date.now() + 1}`,
      rollerSide: 'enemy',
      rollerName: scaled.name,
      actionLabel: 'Initiative Roll',
      sides: 20,
      dieValue: eInitDie,
      modifier: 2,
      total: eInit,
      outcome: 'INIT',
      damageOrEffect: eInit > pInit ? `${scaled.name} strikes first!` : 'Acting second',
      timestamp: Date.now() + 1,
    });
    pushRoll({
      id: `init-p-${Date.now()}`,
      rollerSide: 'player',
      rollerUid: currentProfile.uid,
      rollerName: `${currentProfile.username} (${linkedCharacter.name})`,
      rollerAvatar: currentProfile.avatarUrl,
      actionLabel: 'Initiative Roll',
      sides: 20,
      dieValue: pInitDie,
      modifier: playerDexMod,
      total: pInit,
      outcome: 'INIT',
      damageOrEffect: pInit >= eInit ? 'You act first!' : `${scaled.name} acts first`,
      timestamp: Date.now(),
    });

    setSkirmish({
      title,
      enemyName: scaled.name,
      enemyTitle: scaled.title,
      enemyHp: scaled.hp,
      enemyMaxHp: scaled.hp,
      enemyAc: scaled.ac,
      enemyAtkBonus: scaled.attackBonus,
      enemyDmgDice: scaled.damageDice,
      enemySpecialName: scaled.specialName,
      enemySpecialDice: scaled.specialDice,
      enemyStunned: false,
      playerHp: Math.max(10, linkedCharacter.hp || linkedCharacter.maxHp || 32),
      playerMaxHp: Math.max(20, linkedCharacter.maxHp || 32),
      playerMana: Math.max(6, linkedCharacter.mana || linkedCharacter.maxMana || 18),
      playerMaxMana: Math.max(12, linkedCharacter.maxMana || 18),
      playerShield: 0,
      playerAc: Math.max(11, linkedCharacter.ac || 13),
      round: 1,
      turn: pInit >= eInit ? 'player' : 'enemy',
      abilities: buildLeagueAbilityKit(linkedCharacter.className, linkedCharacter.level || 1),
      xpReward: opts?.rewardXp ?? scaled.xpReward,
      bpXpReward: opts?.rewardBpXp ?? scaled.bpXpReward,
      goldReward: opts?.rewardGold ?? scaled.goldReward,
      lootItem: opts?.rewardItem || scaled.lootItemName || `${regionMeta.name} Trophy Shard`,
      trustQuestId: opts?.trustQuestId,
      alignmentOnWin: opts?.alignmentOnWin,
      status: 'active',
      log: [
        `Initiative: ${linkedCharacter.name} (${pInit}) vs ${scaled.name} (${eInit}). ${
          pInit >= eInit ? 'Your turn first!' : `${scaled.name} seizes the opening turn!`
        }`,
      ],
    });
  };

  // Resolve Branching NPC Dialogue Option
  const handleDialogueOption = async (opt: CoopNpcDialogueOption) => {
    if (busy) return;
    setBusy(true);
    try {
      await onAdjustNpcTrust(living.npc.npcId, opt.trustDelta, npcName);
      if (opt.alignmentDelta !== 0) {
        await onAdjustAlignment(opt.alignmentDelta, `${npcName}: ${opt.label}`);
      }
      if (opt.goldReward || opt.xpReward || opt.itemReward) {
        const res = applySoloRewardsToCharacter(
          linkedCharacter,
          {
            xp: opt.xpReward || 0,
            goldGears: opt.goldReward || 0,
            itemName: opt.itemReward,
          },
          `Co-op Dialogue: ${npcName}`
        );
        await onSaveCharacter(res.updated);
      }
      setLastDialogueReply({
        npcName,
        text: opt.responseText,
        trustDelta: opt.trustDelta,
        alignmentDelta: opt.alignmentDelta,
      });
      if (opt.triggerEnemyId) {
        onToast(`${npcName} is furious! Combat erupts!`);
        await startEncounterCombat(opt.triggerEnemyId, `${regionMeta.name} Retaliation`);
      }
    } finally {
      setBusy(false);
    }
  };

  // Launch Full-Trust Master Quest (live visual skill check + boss battle)
  const handleStartTrustQuest = async () => {
    if (!trustTier.isFullTrust || busy) return;
    setBusy(true);
    try {
      const tq = living.npc.trustQuest;
      const statVal = linkedCharacter.stats?.[tq.ability] ?? 10;
      const mod = Math.floor((statVal - 10) / 2) + 2;
      const d20 = 1 + Math.floor(Math.random() * 20);
      const total = d20 + mod;
      const passed = d20 === 20 || (d20 !== 1 && total >= tq.dc);

      pushRoll({
        id: `tq-roll-${Date.now()}`,
        rollerSide: 'player',
        rollerUid: currentProfile.uid,
        rollerName: `${currentProfile.username} (${linkedCharacter.name})`,
        rollerAvatar: currentProfile.avatarUrl,
        actionLabel: `${tq.title}: ${tq.skillLabel}`,
        sides: 20,
        dieValue: d20,
        modifier: mod,
        total,
        targetDcOrAc: tq.dc,
        targetLabel: 'DC',
        outcome: d20 === 20 ? 'CRIT' : d20 === 1 ? 'FUMBLE' : passed ? 'PASS' : 'FAIL',
        damageOrEffect: passed
          ? 'Tactical Advantage secured before the Boss Clash!'
          : 'Ambush triggered — boss enters on high alert!',
        timestamp: Date.now(),
      });

      onToast(
        passed
          ? `Master Quest check passed (${total} vs DC ${tq.dc})! Engaging ${tq.title}!`
          : `Check missed (${total} vs DC ${tq.dc}) — battle erupts!`
      );
      await startEncounterCombat(tq.enemyId, tq.title, {
        trustQuestId: tq.id,
        rewardXp: tq.rewardXp,
        rewardBpXp: tq.rewardBpXp,
        rewardGold: tq.rewardGold,
        rewardItem: tq.rewardItem,
        alignmentOnWin: tq.alignmentDeltaOnComplete,
      });
    } finally {
      setBusy(false);
    }
  };

  // Buy unique region shop item (free in Admin Testing Mode)
  const handleBuyShopItem = async (item: CoopRegionShopItem) => {
    if (busy) return;
    const effectiveCost = isAdmin ? 0 : item.priceGold;
    if (!isAdmin && gold < item.priceGold) {
      onToast(`Need ${item.priceGold} Gold Gears to purchase ${item.name}.`);
      return;
    }
    setBusy(true);
    try {
      let nextChar: Character = {
        ...linkedCharacter,
        wallet: { ...linkedCharacter.wallet, goldGears: Math.max(0, gold - effectiveCost) },
        ledger: [
          {
            id: `coop-shop-${Date.now()}`,
            currency: 'goldGears',
            amount: effectiveCost,
            direction: 'spend' as const,
            note: isAdmin
              ? `[Admin Sandbox · ${regionMeta.name} Shop] Claimed ${item.name} (0 GG)`
              : `[${regionMeta.name} Shop] Bought ${item.name}`,
            date: new Date().toISOString().slice(0, 10),
          },
          ...(linkedCharacter.ledger || []),
        ].slice(0, 80),
        updatedAt: new Date().toISOString(),
      };

      if (item.kind === 'weapon') {
        const weaponKeyAbility: 'str' | 'dex' | 'int' | 'wis' | 'cha' =
          item.keyAbility && item.keyAbility !== 'con' ? item.keyAbility : 'str';
        nextChar.equippedWeapons = [
          ...(linkedCharacter.equippedWeapons || []),
          {
            name: item.name,
            category: 'Regional',
            damageDice: item.damageDice || '1d10',
            damageType: item.damageType || 'slashing',
            keyAbility: weaponKeyAbility,
            proficient: true,
            properties: `${regionMeta.name} Exclusive · ${item.statSummary}`,
          },
        ];
      } else if (item.kind === 'armor') {
        nextChar.ac = Math.max(linkedCharacter.ac || 12, 11 + (item.acBonus || 2));
        nextChar.inventory = [...(linkedCharacter.inventory || []), `${item.name} (${item.statSummary})`];
      } else if (item.kind === 'elixir') {
        nextChar.hp = Math.min(linkedCharacter.maxHp, (linkedCharacter.hp || 0) + (item.healHp || 20));
        nextChar.mana = Math.min(linkedCharacter.maxMana, (linkedCharacter.mana || 0) + (item.restoreMana || 10));
        nextChar.inventory = [...(linkedCharacter.inventory || []), item.name];
      } else {
        nextChar.inventory = [...(linkedCharacter.inventory || []), `${item.name} [${regionMeta.name} Relic]`];
      }

      await onSaveCharacter(nextChar);
      onToast(
        isAdmin
          ? `[Admin Testing Mode] Claimed ${item.name} in ${regionMeta.name} for 0 GG!`
          : `Purchased ${item.name} in ${regionMeta.name} (-${item.priceGold} GG)! Saved to Character Sheet.`
      );
    } finally {
      setBusy(false);
    }
  };

  // Resolve Moral Rescue Encounter
  const handleMoralEncounterChoice = async (
    enc: CoopDynamicEncounter,
    side: 'heroic' | 'villain'
  ) => {
    const choice = side === 'heroic' ? enc.heroicChoice : enc.villainChoice;
    if (!choice || busy) return;
    setBusy(true);
    try {
      await onAdjustAlignment(choice.alignmentDelta, `${enc.title}: ${choice.label}`);
      if (choice.trustDelta) {
        await onAdjustNpcTrust(living.npc.npcId, choice.trustDelta, npcName);
      }
      const res = applySoloRewardsToCharacter(
        linkedCharacter,
        {
          xp: Math.round(choice.rewardXp * SOLO_BATTLE_XP_SCALE),
          goldGears: choice.rewardGold,
          itemName: choice.rewardItem,
        },
        `Co-op Encounter: ${enc.title}`
      );
      await onSaveCharacter(res.updated);
      setResolvedRescueIds((prev) => [...prev, enc.id]);
      onToast(choice.outcomeText);
    } finally {
      setBusy(false);
    }
  };

  // D&D Skirmish Player Turn
  const handleSkirmishPlayerAction = (kind: 'weapon' | 'guard' | 'ability', ability?: LeagueAbilitySlot) => {
    if (!skirmish || skirmish.status !== 'active' || skirmish.turn !== 'player') return;
    const next = {
      ...skirmish,
      abilities: skirmish.abilities.map((a) => ({
        ...a,
        cooldownRemaining: Math.max(0, a.cooldownRemaining - 1),
      })),
      log: [...skirmish.log],
    };

    const bestStat = Math.max(
      linkedCharacter.stats?.str || 10,
      linkedCharacter.stats?.dex || 10,
      linkedCharacter.stats?.int || 10
    );
    const atkMod = Math.floor((bestStat - 10) / 2) + 2 + Math.floor((linkedCharacter.level || 1) / 4);

    if (kind === 'guard') {
      const shRoll = rollDiceExpression('1d8+6');
      next.playerShield += shRoll.total;
      next.playerMana = Math.min(next.playerMaxMana, next.playerMana + 5);
      pushRoll({
        id: `sk-g-${Date.now()}`,
        rollerSide: 'player',
        rollerUid: currentProfile.uid,
        rollerName: linkedCharacter.name,
        rollerAvatar: currentProfile.avatarUrl,
        actionLabel: 'Guard & Focus',
        sides: 8,
        dieValue: shRoll.rolls[0] || 6,
        modifier: 6,
        total: shRoll.total,
        outcome: 'SHIELD',
        damageOrEffect: `+${shRoll.total} Shield & +5 Mana`,
        damageFormula: shRoll.formula,
        damageRolls: shRoll.rolls,
        timestamp: Date.now(),
      });
      next.log.unshift(`${linkedCharacter.name} braces (+${shRoll.total} Shield, +5 Mana).`);
    } else if (kind === 'ability' && ability) {
      if (ability.cooldownRemaining > 0) {
        onToast(`${ability.name} is on cooldown (${ability.cooldownRemaining} turns).`);
        return;
      }
      if (next.playerMana < ability.manaCost) {
        onToast(`Need ${ability.manaCost} Mana for ${ability.name}.`);
        return;
      }
      next.playerMana -= ability.manaCost;
      next.abilities = next.abilities.map((a) =>
        a.key === ability.key ? { ...a, cooldownRemaining: a.cooldownMax } : a
      );

      if (ability.damageType === 'heal' || ability.damageType === 'shield') {
        const eff = rollDiceExpression(ability.diceExpr);
        if (ability.damageType === 'heal') {
          next.playerHp = Math.min(next.playerMaxHp, next.playerHp + eff.total);
        } else {
          next.playerShield += eff.total;
        }
        pushRoll({
          id: `sk-ab-${Date.now()}`,
          rollerSide: 'player',
          rollerUid: currentProfile.uid,
          rollerName: linkedCharacter.name,
          rollerAvatar: currentProfile.avatarUrl,
          actionLabel: `[${ability.key}] ${ability.name}`,
          sides: 8,
          dieValue: eff.rolls[0] || eff.total,
          modifier: eff.modifier,
          total: eff.total,
          outcome: ability.damageType === 'heal' ? 'HEAL' : 'SHIELD',
          damageOrEffect: ability.damageType === 'heal' ? `+${eff.total} HP` : `+${eff.total} Shield`,
          damageFormula: eff.formula,
          damageRolls: eff.rolls,
          timestamp: Date.now(),
        });
        next.log.unshift(`${linkedCharacter.name} casts [${ability.key}] ${ability.name} (${eff.formula} = ${eff.total}).`);
      } else {
        const d20 = 1 + Math.floor(Math.random() * 20);
        const total = d20 + atkMod + 1;
        const isCrit = d20 === 20;
        const isFumble = d20 === 1;
        const hit = isCrit || (!isFumble && total >= next.enemyAc);
        const dmgRoll = rollDiceExpression(ability.diceExpr, Math.max(0, Math.floor(atkMod / 2)), isCrit);
        const finalDmg = hit ? dmgRoll.total : isFumble ? 0 : Math.max(2, Math.floor(dmgRoll.total * 0.35));
        next.enemyHp = Math.max(0, next.enemyHp - finalDmg);
        if (hit && ability.statusApplied === 'Stunned') {
          next.enemyStunned = true;
        }
        pushRoll({
          id: `sk-ab-${Date.now()}`,
          rollerSide: 'player',
          rollerUid: currentProfile.uid,
          rollerName: linkedCharacter.name,
          rollerAvatar: currentProfile.avatarUrl,
          actionLabel: `[${ability.key}] ${ability.name}`,
          sides: 20,
          dieValue: d20,
          modifier: atkMod + 1,
          total,
          targetDcOrAc: next.enemyAc,
          targetLabel: 'AC',
          outcome: isCrit ? 'CRIT' : isFumble ? 'FUMBLE' : hit ? 'HIT' : 'MISS',
          damageOrEffect: finalDmg > 0 ? `${finalDmg} ${ability.damageType.toUpperCase()} Dmg` : 'Missed!',
          damageFormula: finalDmg > 0 ? dmgRoll.formula : undefined,
          damageRolls: finalDmg > 0 ? dmgRoll.rolls : undefined,
          timestamp: Date.now(),
        });
        next.log.unshift(
          `${linkedCharacter.name} uses [${ability.key}] ${ability.name}: d20(${d20})+${atkMod + 1}=${total} vs AC ${next.enemyAc} → ${finalDmg} dmg!`
        );
      }
    } else {
      const wep = linkedCharacter.equippedWeapons?.[0];
      const expr = wep?.damageDice || '1d8+2';
      const d20 = 1 + Math.floor(Math.random() * 20);
      const total = d20 + atkMod;
      const isCrit = d20 === 20;
      const isFumble = d20 === 1;
      const hit = isCrit || (!isFumble && total >= next.enemyAc);
      const dmgRoll = rollDiceExpression(expr, Math.max(1, Math.floor(atkMod / 2)), isCrit);
      const finalDmg = hit ? dmgRoll.total : 0;
      next.enemyHp = Math.max(0, next.enemyHp - finalDmg);
      pushRoll({
        id: `sk-w-${Date.now()}`,
        rollerSide: 'player',
        rollerUid: currentProfile.uid,
        rollerName: linkedCharacter.name,
        rollerAvatar: currentProfile.avatarUrl,
        actionLabel: wep?.name || 'Weapon Strike',
        sides: 20,
        dieValue: d20,
        modifier: atkMod,
        total,
        targetDcOrAc: next.enemyAc,
        targetLabel: 'AC',
        outcome: isCrit ? 'CRIT' : isFumble ? 'FUMBLE' : hit ? 'HIT' : 'MISS',
        damageOrEffect: hit ? `${finalDmg} Damage` : 'Attack deflected',
        damageFormula: hit ? dmgRoll.formula : undefined,
        damageRolls: hit ? dmgRoll.rolls : undefined,
        timestamp: Date.now(),
      });
      next.log.unshift(
        hit
          ? `${linkedCharacter.name} strikes (${total} vs AC ${next.enemyAc}) → ${dmgRoll.formula} = ${finalDmg} dmg!`
          : `${linkedCharacter.name} rolls ${total} vs AC ${next.enemyAc} and misses!`
      );
    }

    if (next.enemyHp <= 0) {
      next.status = 'victory';
      next.log.unshift(`VICTORY! ${next.enemyName} defeated!`);
    } else {
      next.turn = 'enemy';
    }
    setSkirmish(next);
  };

  // D&D Skirmish Enemy NPC Turn (Visible live dice roll!)
  const handleSkirmishEnemyTurn = () => {
    if (!skirmish || skirmish.status !== 'active' || skirmish.turn !== 'enemy') return;
    const next = { ...skirmish, log: [...skirmish.log] };

    if (next.enemyStunned) {
      next.enemyStunned = false;
      next.turn = 'player';
      next.round += 1;
      next.log.unshift(`${next.enemyName} is STUNNED and loses its turn!`);
      setSkirmish(next);
      return;
    }

    const useSpecial = next.round % 3 === 0 || Math.random() < 0.3;
    const d20 = 1 + Math.floor(Math.random() * 20);
    const mod = next.enemyAtkBonus + (useSpecial ? 2 : 0);
    const total = d20 + mod;
    const isCrit = d20 === 20;
    const isFumble = d20 === 1;
    const hit = isCrit || (!isFumble && total >= next.playerAc);
    const dmgRoll = rollDiceExpression(useSpecial ? next.enemySpecialDice : next.enemyDmgDice);
    const dmg = hit ? Math.max(4, Math.round(dmgRoll.total * (isCrit ? 1.55 : 1))) : 0;

    if (hit) {
      const absorbed = Math.min(next.playerShield, dmg);
      next.playerShield -= absorbed;
      next.playerHp = Math.max(0, next.playerHp - (dmg - absorbed));
    }

    pushRoll({
      id: `sk-e-${Date.now()}`,
      rollerSide: 'enemy',
      rollerName: next.enemyName,
      actionLabel: useSpecial ? next.enemySpecialName : 'Enemy Attack',
      sides: 20,
      dieValue: d20,
      modifier: mod,
      total,
      targetDcOrAc: next.playerAc,
      targetLabel: 'AC',
      outcome: isCrit ? 'CRIT' : isFumble ? 'FUMBLE' : hit ? 'HIT' : 'MISS',
      damageOrEffect: hit ? `${dmg} Damage to ${linkedCharacter.name}` : 'You dodged!',
      damageFormula: hit ? (useSpecial ? next.enemySpecialDice : next.enemyDmgDice) : undefined,
      damageRolls: hit ? dmgRoll.rolls : undefined,
      timestamp: Date.now(),
    });

    next.log.unshift(
      hit
        ? `${next.enemyName} uses ${useSpecial ? next.enemySpecialName : 'Strike'} (${total} vs AC ${next.playerAc}) for ${dmg} dmg!`
        : `${next.enemyName} swings (${total} vs AC ${next.playerAc}) and misses!`
    );

    if (next.playerHp <= 0) {
      next.status = 'defeat';
      next.log.unshift(`You fell to ${next.enemyName}. Regroup and recover!`);
    } else {
      next.turn = 'player';
      next.round += 1;
    }
    setSkirmish(next);
  };

  const handleClaimSkirmishVictory = async () => {
    if (!skirmish || skirmish.status !== 'victory' || busy) return;
    setBusy(true);
    try {
      const scaledXp = Math.max(20, Math.round(skirmish.xpReward * SOLO_BATTLE_XP_SCALE));
      const res = applySoloRewardsToCharacter(
        linkedCharacter,
        {
          xp: scaledXp,
          goldGears: skirmish.goldReward,
          itemName: skirmish.lootItem,
        },
        `Co-op ${regionMeta.name}: ${skirmish.title}`
      );
      await onSaveCharacter(res.updated);
      await onAwardBpXp(
        Math.max(15, Math.round(skirmish.bpXpReward * SOLO_BATTLE_BP_XP_SCALE)),
        `Co-op ${regionMeta.name}: ${skirmish.title}`,
        linkedCharacter.id
      );
      if (skirmish.trustQuestId) {
        await onMarkTrustQuestDone(skirmish.trustQuestId);
      }
      if (skirmish.alignmentOnWin) {
        await onAdjustAlignment(skirmish.alignmentOnWin, `Completed ${skirmish.title}`);
      }
      onToast(
        `Victory! Claimed +${scaledXp} XP, +${skirmish.goldReward} GG & ${skirmish.lootItem}!`
      );
      setSkirmish(null);
    } finally {
      setBusy(false);
    }
  };

  const regionBg = useMemo(() => regionMeta.defaultBg, [regionMeta.defaultBg]);

  return (
    <div className="space-y-4">
      {/* Champion / Villain Alignment Meter */}
      <CoopAlignmentMeter
        score={currentProfile.alignmentScore}
        perkApplied={currentProfile.alignmentPerkApplied || linkedCharacter.coopAlignmentPerk}
      />

      {/* Region Selector Strip + Living Banner */}
      <section className="hextech-panel border-[#c89b3c]/70 overflow-hidden">
        <div className="relative p-4 sm:p-5 border-b border-[#1e3550] overflow-hidden">
          {regionBg && (
            <img
              src={regionBg}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#030b16]/95 via-[#061326]/88 to-[#030a14]/92 pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#0ac8b9] flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                <span>Living Region · {regionMeta.badgeText}</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f0e6d2]">
                {regionMeta.name} — {regionMeta.subtitle}
              </h2>
              <p className="text-xs text-[#cbd5e1] max-w-2xl">{regionMeta.ambientDesc}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={regionId}
                onChange={(e) => {
                  onSelectRegion(e.target.value as SoloRegionId);
                  setLastDialogueReply(null);
                }}
                aria-label="Travel to Runeterra Region"
                className="px-3 py-2 rounded-lg bg-[#010a13]/95 border border-[#c89b3c]/70 text-xs font-semibold text-[#f0e6d2] cursor-pointer"
              >
                {SOLO_REGION_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <div className="px-3 py-2 rounded-lg bg-[#040d1a] border border-[#1e3550] text-xs font-mono text-[#facc15] flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5" />
                <span>{gold} GG</span>
              </div>
            </div>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="px-4 py-2.5 bg-[#040c18] border-b border-[#1e3550] flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('npc')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'npc'
                ? 'bg-[#0b273a] text-[#0ac8b9] border border-[#0ac8b9]'
                : 'bg-[#071120] text-[#cbd5e1] border border-[#1e3550] hover:border-[#0ac8b9]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>NPC &amp; Trust ({npcTrustScore}/{COOP_FULL_TRUST_THRESHOLD})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('shop')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'shop'
                ? 'bg-[#261a08] text-[#facc15] border border-[#c89b3c]'
                : 'bg-[#071120] text-[#cbd5e1] border border-[#1e3550] hover:border-[#c89b3c]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{living.shopName}</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('encounters')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'encounters'
                ? 'bg-red-950/80 text-red-200 border border-red-400'
                : 'bg-[#071120] text-[#cbd5e1] border border-[#1e3550] hover:border-red-400'
            }`}
          >
            <Swords className="w-3.5 h-3.5 text-red-400" />
            <span>Dynamic World Encounters ({living.encounters.length})</span>
          </button>
        </div>

        {/* Live Visual Dice Stage whenever rolls exist or skirmish is active */}
        {(diceRolls.length > 0 || skirmish) && (
          <div className="p-4 bg-[#030914] border-b border-[#1e3550]">
            <LiveVisualDiceStage
              rolls={diceRolls}
              title={`${regionMeta.name} · Live D&D Dice Table`}
              compact
            />
          </div>
        )}

        {/* ACTIVE D&D TURN-BASED REGIONAL SKIRMISH STAGE */}
        {skirmish && (
          <div
            className={`relative p-4 sm:p-5 bg-gradient-to-b from-[#160812] via-[#091224] to-[#040a15] border-b-2 border-red-500/75 space-y-4 ${skirmishFlashClass}`}
          >
            <CoopCombatVfxLayer events={skirmishVfx} />
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-red-900/50 pb-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-red-400 flex items-center gap-2">
                  <span>D&amp;D Turn-Based Encounter · Round {skirmish.round} · Enemy AC {skirmish.enemyAc}</span>
                  {skirmish.enemyStunned && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-900/80 border border-amber-400 text-amber-200 font-bold">
                      STUNNED
                    </span>
                  )}
                </div>
                <h3 className="font-display text-lg font-bold text-[#f0e6d2]">
                  {skirmish.title}: {skirmish.enemyName}
                </h3>
                <p className="text-xs text-[#94a3b8]">{skirmish.enemyTitle}</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-mono">
                <div className="text-right">
                  <div className="text-emerald-300 font-bold">
                    YOU: {skirmish.playerHp}/{skirmish.playerMaxHp} HP
                    {skirmish.playerShield > 0 ? ` (+${skirmish.playerShield} Shd)` : ''}
                  </div>
                  <div className="text-sky-300">Mana: {skirmish.playerMana}/{skirmish.playerMaxMana}</div>
                </div>
                <div className="text-right">
                  <div className="text-red-300 font-bold">
                    FOE: {skirmish.enemyHp}/{skirmish.enemyMaxHp} HP
                  </div>
                  <div className="text-[#facc15]">
                    Turn: {skirmish.turn === 'player' ? 'YOUR TURN' : skirmish.enemyName}
                  </div>
                </div>
                {skirmish.status === 'active' && (
                  <button
                    type="button"
                    onClick={() => setSkirmish(null)}
                    className="px-2.5 py-1.5 rounded bg-[#091428] border border-[#1e3550] text-[11px] text-[#94a3b8] hover:text-white cursor-pointer"
                  >
                    Flee
                  </button>
                )}
              </div>
            </div>

            {skirmish.status === 'active' ? (
              skirmish.turn === 'enemy' ? (
                <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/70 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-red-100">
                    <strong>{skirmish.enemyName}</strong> prepares its turn — roll live enemy dice!
                  </span>
                  <button
                    type="button"
                    onClick={handleSkirmishEnemyTurn}
                    className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-600 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Dices className="w-4 h-4" />
                    <span>Roll Enemy Turn</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    <button
                      type="button"
                      onClick={() => handleSkirmishPlayerAction('weapon')}
                      className="p-2.5 rounded-lg bg-[#0d243b] hover:bg-[#133556] border border-[#0ac8b9] text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-white">Weapon Strike</div>
                      <div className="text-[10px] font-mono text-[#7ef9ee]">0 MP · d20 Atk</div>
                    </button>
                    {skirmish.abilities.map((ab) => (
                      <button
                        key={ab.key}
                        type="button"
                        disabled={ab.cooldownRemaining > 0 || skirmish.playerMana < ab.manaCost}
                        onClick={() => handleSkirmishPlayerAction('ability', ab)}
                        className="p-2.5 rounded-lg bg-[#16102d] hover:bg-[#23184a] border border-violet-400/80 text-left disabled:opacity-40 cursor-pointer"
                        title={ab.description}
                      >
                        <div className="text-xs font-bold text-violet-100 truncate">
                          [{ab.key}] {ab.name}
                        </div>
                        <div className="text-[10px] font-mono text-violet-300">
                          {ab.cooldownRemaining > 0
                            ? `CD ${ab.cooldownRemaining}`
                            : `${ab.manaCost} MP · ${ab.diceExpr}`}
                        </div>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleSkirmishPlayerAction('guard')}
                      className="p-2.5 rounded-lg bg-[#221a08] hover:bg-[#33270c] border border-[#c89b3c] text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[#facc15]">Guard &amp; Focus</div>
                      <div className="text-[10px] font-mono text-[#cbd5e1]">+Shield · +5 MP</div>
                    </button>
                  </div>
                </div>
              )
            ) : skirmish.status === 'victory' ? (
              <div className="p-4 rounded-xl bg-emerald-950/55 border border-emerald-400 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-emerald-100">
                  <strong className="text-sm font-display text-emerald-200 block">
                    Victory over {skirmish.enemyName}!
                  </strong>
                  Rewards: +{Math.max(20, Math.round(skirmish.xpReward * SOLO_BATTLE_XP_SCALE))} XP · +{skirmish.goldReward} GG · {skirmish.lootItem}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleClaimSkirmishVictory}
                  className="hextech-btn-gold px-4 py-2 text-xs font-bold uppercase cursor-pointer"
                >
                  Claim Rewards
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-red-950/60 border border-red-500 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-red-100">You were overwhelmed. Recover and challenge again!</span>
                <button
                  type="button"
                  onClick={() => setSkirmish(null)}
                  className="px-4 py-2 rounded-lg bg-[#0a1d33] border border-[#0ac8b9] text-xs font-bold text-[#0ac8b9] cursor-pointer"
                >
                  Retreat &amp; Recover
                </button>
              </div>
            )}

            <div className="p-2.5 rounded-lg bg-[#020812] border border-[#1e3550] max-h-28 overflow-y-auto space-y-1 text-[11px] font-mono text-[#cbd5e1]">
              {skirmish.log.slice(0, 8).map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 1: BRANCHING NPC DIALOGUE & TRUST PROGRESSION */}
        {subTab === 'npc' && (
          <div className="p-4 sm:p-5 bg-[#040b16] space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-5">
              {/* NPC Portrait + Branching Conversation */}
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-24 h-24 rounded-xl overflow-hidden border-2 border-[#c89b3c] bg-[#010a13] shrink-0 shadow-xl">
                    {npcProfile?.portraitUrl ? (
                      <img
                        src={npcProfile.portraitUrl}
                        alt={npcName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl font-display text-[#c89b3c]">
                        {npcName.slice(0, 2)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#0ac8b9]">
                      {living.npc.role} · {regionMeta.name}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#f0e6d2]">{npcName}</h3>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className={trustTier.colorClass}>{trustTier.label}</span>
                        <span className="text-[#cbd5e1] tabular-nums">
                          Trust {npcTrustScore} / {COOP_FULL_TRUST_THRESHOLD}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#020710] border border-[#1e3550] overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${
                            trustTier.isFullTrust
                              ? 'bg-gradient-to-r from-[#0ac8b9] via-[#facc15] to-amber-300'
                              : npcTrustScore < 0
                                ? 'bg-rose-600'
                                : 'bg-gradient-to-r from-[#0ac8b9] to-emerald-400'
                          }`}
                          style={{ width: `${trustTier.pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#071224] border border-[#1e3550] text-sm text-[#e2e8f0] leading-relaxed">
                  {lastDialogueReply ? (
                    <div className="space-y-2">
                      <p>{lastDialogueReply.text}</p>
                      <div className="text-[11px] font-mono text-[#0ac8b9] flex flex-wrap gap-3 pt-1 border-t border-[#1e3550]/70">
                        <span>
                          Trust {lastDialogueReply.trustDelta >= 0 ? `+${lastDialogueReply.trustDelta}` : lastDialogueReply.trustDelta}
                        </span>
                        {lastDialogueReply.alignmentDelta !== 0 && (
                          <span className={lastDialogueReply.alignmentDelta > 0 ? 'text-[#7ef9ee]' : 'text-rose-300'}>
                            {lastDialogueReply.alignmentDelta > 0
                              ? `Champion +${lastDialogueReply.alignmentDelta}`
                              : `Villain ${lastDialogueReply.alignmentDelta}`}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="italic">
                      {trustTier.isFullTrust ? living.npc.fullTrustGreeting : living.npc.greeting}
                    </p>
                  )}
                </div>

                {/* Branching Dialogue Choices */}
                <div className="space-y-2">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#94a3b8]">
                    Branching Dialogue Choices (Consequences Persist)
                  </div>
                  {living.npc.dialogueOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={busy}
                      onClick={() => handleDialogueOption(opt)}
                      className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-50 ${
                        opt.tone === 'heroic'
                          ? 'bg-[#071f2c] hover:bg-[#0c2f42] border-[#0ac8b9]/65'
                          : opt.tone === 'ruthless'
                            ? 'bg-[#1f0a14] hover:bg-[#310f1f] border-rose-500/65'
                            : 'bg-[#081529] hover:bg-[#102444] border-[#1e3550] hover:border-[#c89b3c]'
                      }`}
                    >
                      <div className="text-xs sm:text-sm font-semibold text-[#f0e6d2]">{opt.label}</div>
                      <div className="text-[10px] font-mono text-[#94a3b8] mt-1 flex flex-wrap items-center gap-2">
                        <span className={opt.trustDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                          Trust {opt.trustDelta >= 0 ? `+${opt.trustDelta}` : opt.trustDelta}
                        </span>
                        {opt.alignmentDelta !== 0 && (
                          <span className={opt.alignmentDelta > 0 ? 'text-[#0ac8b9]' : 'text-rose-400'}>
                            · {opt.alignmentDelta > 0 ? `Champion +${opt.alignmentDelta}` : `Villain ${opt.alignmentDelta}`}
                          </span>
                        )}
                        {opt.goldReward ? <span className="text-[#facc15]">· +{opt.goldReward} GG</span> : null}
                        {opt.triggerEnemyId ? <span className="text-red-400">· Provokes Ambush</span> : null}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Full-Trust Master Quest Card */}
              <div
                className={`p-4 rounded-xl border-2 space-y-3 flex flex-col justify-between ${
                  trustTier.isFullTrust
                    ? 'bg-gradient-to-b from-[#171207] via-[#091526] to-[#040a14] border-[#c89b3c]'
                    : 'bg-[#050c18] border-[#1e3550]'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider">
                    <span className={trustTier.isFullTrust ? 'text-[#facc15]' : 'text-[#94a3b8]'}>
                      Full-Trust Master Quest (10/10 Trust)
                    </span>
                    {trustQuestDone && (
                      <span className="text-emerald-300 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                      </span>
                    )}
                  </div>
                  <h4 className="font-display text-lg font-bold text-[#f0e6d2]">
                    {living.npc.trustQuest.title}
                  </h4>
                  <p className="text-xs text-[#cbd5e1] leading-relaxed">
                    {living.npc.trustQuest.summary}
                  </p>

                  <div className="p-3 rounded-lg bg-[#030812] border border-[#1e3550] space-y-1 text-xs font-mono">
                    <div className="text-[#0ac8b9]">
                      Check: {living.npc.trustQuest.skillLabel} ({living.npc.trustQuest.ability.toUpperCase()} DC {living.npc.trustQuest.dc})
                    </div>
                    <div className="text-[#facc15]">
                      High-Tier Rewards: +{living.npc.trustQuest.rewardGold} GG · +{living.npc.trustQuest.rewardBpXp} BP XP
                    </div>
                    <div className="text-emerald-300">
                      Master Loot: {living.npc.trustQuest.rewardItem}
                    </div>
                  </div>
                </div>

                {trustTier.isFullTrust ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleStartTrustQuest}
                    className="hextech-btn-gold w-full py-2.5 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Award className="w-4 h-4" />
                    <span>{trustQuestDone ? 'Replay Master Trust Quest' : 'Embark on Full-Trust Quest'}</span>
                  </button>
                ) : (
                  <div className="p-3 rounded-lg bg-[#020812] border border-[#1e3550] text-xs text-[#94a3b8] flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[#c89b3c] shrink-0" />
                    <span>
                      Reach Full Trust ({npcTrustScore}/{COOP_FULL_TRUST_THRESHOLD}) with {npcName} through dialogue or regional rescues to unlock this high-tier quest.
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: REGION-SPECIFIC UNIQUE SHOP */}
        {subTab === 'shop' && (
          <div className="p-4 sm:p-5 bg-[#040b16] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1e3550]">
              <div>
                <h3 className="font-display text-lg font-bold text-[#facc15]">{living.shopName}</h3>
                <p className="text-xs text-[#cbd5e1] italic">
                  {living.shopkeeperName}: {living.shopkeeperQuote}
                </p>
              </div>
              <span className="text-xs font-mono text-[#0ac8b9]">
                Region-Exclusive Wares · {regionMeta.name}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {living.shopItems.map((item) => {
                const canAfford = isAdmin || gold >= item.priceGold;
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-[#071224] border border-[#1e3550] hover:border-[#c89b3c]/75 flex flex-col justify-between gap-3 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-sm text-[#f0e6d2]">{item.name}</span>
                        <span className="text-[10px] font-mono text-[#0ac8b9] uppercase">
                          {item.rarity} · {item.kind}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-[#facc15]">{item.statSummary}</div>
                      <p className="text-xs text-[#a0b0c8] leading-relaxed">{item.description}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1e3550]/70">
                      <span className="text-xs font-mono font-bold text-[#facc15] flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5" />{' '}
                        {isAdmin ? (
                          <span className="text-violet-300">0 GG (Admin Sandbox)</span>
                        ) : (
                          `${item.priceGold} GG`
                        )}
                      </span>
                      <button
                        type="button"
                        disabled={!canAfford || busy}
                        onClick={() => handleBuyShopItem(item)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#1d2d16] hover:bg-[#29401f] border border-emerald-500/75 text-xs font-bold text-emerald-200 disabled:opacity-40 cursor-pointer"
                      >
                        {isAdmin ? 'Claim Free (Admin)' : canAfford ? 'Purchase' : 'Need More Gold'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: DYNAMIC WORLD ENCOUNTERS (AMBUSH, RESCUE MORAL DILEMMA, REGIONAL BOSS) */}
        {subTab === 'encounters' && (
          <div className="p-4 sm:p-5 bg-[#040b16] space-y-3">
            <div className="text-xs text-[#a0b0c8]">
              Discover live enemy ambushes, regional bosses, and moral rescue missions across {regionMeta.name}.
              {myParty ? ' Combat launches directly into your shared Co-op Party Battle!' : ' Combat runs live D&D turn-based rounds with real-time visual dice rolls!'}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
              {living.encounters.map((enc) => {
                const rescueDone = resolvedRescueIds.includes(enc.id);
                return (
                  <div
                    key={enc.id}
                    className={`p-4 rounded-xl border space-y-3 flex flex-col justify-between ${
                      enc.type === 'boss'
                        ? 'bg-gradient-to-b from-[#1a0912] to-[#060d1b] border-red-500/75'
                        : enc.type === 'rescue'
                          ? 'bg-gradient-to-b from-[#071c26] to-[#060d1b] border-[#0ac8b9]/70'
                          : 'bg-[#071224] border-[#c89b3c]/60'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-mono uppercase tracking-wider flex items-center gap-1.5">
                        {enc.type === 'boss' ? (
                          <Skull className="w-3.5 h-3.5 text-red-400" />
                        ) : enc.type === 'rescue' ? (
                          <Heart className="w-3.5 h-3.5 text-[#0ac8b9]" />
                        ) : (
                          <Flame className="w-3.5 h-3.5 text-[#facc15]" />
                        )}
                        <span className={enc.type === 'boss' ? 'text-red-300' : enc.type === 'rescue' ? 'text-[#0ac8b9]' : 'text-[#facc15]'}>
                          {enc.type === 'boss' ? 'Regional Boss Fight' : enc.type === 'rescue' ? 'Moral Rescue Event' : 'Enemy Ambush'}
                        </span>
                      </div>
                      <h4 className="font-display text-base font-bold text-[#f0e6d2]">{enc.title}</h4>
                      <p className="text-xs text-[#cbd5e1] leading-relaxed">{enc.summary}</p>
                    </div>

                    {enc.type === 'rescue' && enc.heroicChoice && enc.villainChoice ? (
                      rescueDone ? (
                        <div className="text-xs font-mono text-emerald-300 flex items-center gap-1.5 pt-2 border-t border-[#1e3550]">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Moral choice recorded on your Champion/Villain Meter</span>
                        </div>
                      ) : (
                        <div className="space-y-2 pt-2 border-t border-[#1e3550]">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleMoralEncounterChoice(enc, 'heroic')}
                            className="w-full p-2.5 rounded-lg bg-[#082433] hover:bg-[#0e3950] border border-[#0ac8b9] text-left text-xs cursor-pointer"
                          >
                            <div className="font-bold text-[#7ef9ee]">{enc.heroicChoice.label}</div>
                            <div className="text-[10px] font-mono text-[#cbd5e1] mt-0.5">
                              Champion +{enc.heroicChoice.alignmentDelta} · +{enc.heroicChoice.rewardGold} GG
                            </div>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleMoralEncounterChoice(enc, 'villain')}
                            className="w-full p-2.5 rounded-lg bg-[#240a14] hover:bg-[#380e1f] border border-rose-500 text-left text-xs cursor-pointer"
                          >
                            <div className="font-bold text-rose-200">{enc.villainChoice.label}</div>
                            <div className="text-[10px] font-mono text-[#cbd5e1] mt-0.5">
                              Villain {enc.villainChoice.alignmentDelta} · +{enc.villainChoice.rewardGold} GG
                            </div>
                          </button>
                        </div>
                      )
                    ) : (
                      <button
                        type="button"
                        disabled={busy || !enc.enemyId}
                        onClick={() =>
                          enc.enemyId &&
                          startEncounterCombat(enc.enemyId, enc.title, { encounterId: enc.id })
                        }
                        className={`w-full py-2.5 px-3 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer ${
                          enc.type === 'boss'
                            ? 'bg-red-900/85 hover:bg-red-800 border border-red-400 text-white'
                            : 'hextech-btn-gold'
                        }`}
                      >
                        <Swords className="w-4 h-4" />
                        <span>{enc.type === 'boss' ? 'Challenge Regional Boss' : 'Engage Ambush'}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
