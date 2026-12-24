import React, { useMemo, useState } from 'react';
import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { db, sanitizeForFirestore } from '../../lib/firebase';
import {
  Character,
  CoopPartyDocument,
  CoopPlayerProfile,
  CoopPvpCombatant,
  CoopPvpMatch,
  LiveDiceRollEvent,
} from '../../types';
import { applySoloRewardsToCharacter } from '../../data/soloStoryData';
import { LiveVisualDiceStage } from '../LiveVisualDiceStage';
import {
  Swords,
  Shield,
  Sparkles,
  Flag,
  Trophy,
  CheckCircle2,
  XCircle,
  Package,
  Skull,
  Users,
  Heart,
  Zap,
} from 'lucide-react';

interface CoopPvpArenaProps {
  currentProfile: CoopPlayerProfile;
  linkedCharacter: Character | null;
  allCharacters: Character[];
  myParty: CoopPartyDocument | null;
  allParties: CoopPartyDocument[];
  pvpMatches: CoopPvpMatch[];
  onSaveCharacter: (char: Character) => Promise<void>;
  onAwardBpXp: (amount: number, reason?: string) => Promise<void>;
  onOpenAdventure: () => void;
  onToast: (msg: string) => void;
}

const PVP_BONUS_XP = 650;
const PVP_BONUS_BP_XP = 180;

function getBestMod(stats?: { str: number; dex: number; con: number; int: number; wis: number; cha: number }): number {
  const s = stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
  const highest = Math.max(s.str || 10, s.dex || 10, s.int || 10, s.wis || 10, s.cha || 10);
  return Math.floor((highest - 10) / 2);
}

export const CoopPvpArena: React.FC<CoopPvpArenaProps> = ({
  currentProfile,
  linkedCharacter,
  allCharacters,
  myParty,
  allParties,
  pvpMatches,
  onSaveCharacter,
  onAwardBpXp,
  onOpenAdventure,
  onToast,
}) => {
  const [selectedTargetUid, setSelectedTargetUid] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const rivalParties = useMemo(() => {
    if (!myParty) return allParties;
    return allParties.filter((p) => p.id !== myParty.id && p.memberUids.length > 0);
  }, [allParties, myParty]);

  const myActiveMatch = useMemo(() => {
    return (
      pvpMatches.find(
        (m) =>
          (m.participantUids?.includes(currentProfile.uid) ||
            (myParty && (m.challengerPartyId === myParty.id || m.defenderPartyId === myParty.id))) &&
          (m.status === 'active' || m.status === 'loot_selection' || m.status === 'pending_consent')
      ) || null
    );
  }, [pvpMatches, myParty, currentProfile.uid]);

  const recentMatches = useMemo(
    () => pvpMatches.filter((m) => m.status === 'completed' || m.status === 'declined').slice(0, 6),
    [pvpMatches]
  );

  const buildCombatantsMap = (
    challengerParty: CoopPartyDocument,
    defenderParty: CoopPartyDocument
  ): Record<string, CoopPvpCombatant> => {
    const map: Record<string, CoopPvpCombatant> = {};

    const addParty = (party: CoopPartyDocument, side: 'challenger' | 'defender') => {
      Object.values(party.members || {}).forEach((m) => {
        const liveChar = allCharacters.find((c) => c.id === m.characterId);
        const inv = Array.isArray(liveChar?.inventory) ? liveChar!.inventory.filter(Boolean) : [];
        map[m.uid] = {
          uid: m.uid,
          side,
          partyId: party.id,
          username: m.username,
          avatarUrl: m.avatarUrl || '',
          characterId: m.characterId,
          characterName: liveChar?.name || m.characterName,
          characterClass: liveChar?.className || m.characterClass,
          characterLevel: liveChar?.level || m.characterLevel,
          hp: Math.max(15, liveChar?.maxHp || m.maxHp || 30),
          maxHp: Math.max(15, liveChar?.maxHp || m.maxHp || 30),
          mana: Math.max(10, liveChar?.maxMana || m.maxMana || 20),
          maxMana: Math.max(10, liveChar?.maxMana || m.maxMana || 20),
          ac: Math.max(11, liveChar?.ac || m.ac || 13),
          shield: 0,
          down: false,
          fled: false,
          stats: liveChar?.stats || m.stats || { str: 12, dex: 12, con: 12, int: 12, wis: 12, cha: 12 },
          inventorySnapshot: inv,
        };
      });
    };

    addParty(challengerParty, 'challenger');
    addParty(defenderParty, 'defender');
    return map;
  };

  // Any player in a party can issue a PvP challenge to another party
  const handleIssueChallenge = async (targetParty: CoopPartyDocument) => {
    if (!myParty || busy) return;
    if (myActiveMatch) {
      showHint('Finish or resolve your current PvP challenge before issuing another.');
      return;
    }
    setBusy(true);
    try {
      const matchId = `pvp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const isChallengerLeader = myParty.leaderUid === currentProfile.uid;
      const combatants = buildCombatantsMap(myParty, targetParty);
      const participantUids = Array.from(new Set([...myParty.memberUids, ...targetParty.memberUids]));

      const matchDoc: CoopPvpMatch = {
        id: matchId,
        initiatorUid: currentProfile.uid,
        initiatorUsername: currentProfile.username,
        challengerPartyId: myParty.id,
        challengerPartyName: myParty.name,
        challengerLeaderUid: myParty.leaderUid,
        challengerLeaderName: myParty.leaderName,
        defenderPartyId: targetParty.id,
        defenderPartyName: targetParty.name,
        defenderLeaderUid: targetParty.leaderUid,
        defenderLeaderName: targetParty.leaderName,
        challengerLeaderApproved: isChallengerLeader,
        defenderLeaderApproved: false,
        participantUids,
        status: 'pending_consent',
        round: 1,
        turnOrder: [],
        turnIndex: 0,
        combatants,
        diceFeed: [],
        log: [
          {
            id: `pvp-init-${Date.now()}`,
            tone: 'system',
            text: `${currentProfile.username} (${myParty.name}) challenged ${targetParty.name} to Party vs. Party PvP! Both Party Leaders must approve to begin.`,
            timestamp: Date.now(),
          },
        ],
        bonusXpReward: PVP_BONUS_XP,
        xpClaimedByUids: [],
        lootClaimed: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      await setDoc(doc(db, 'coopPvpMatches', matchId), sanitizeForFirestore(matchDoc));
      onToast(`PvP challenge issued against "${targetParty.name}"! Awaiting both Party Leaders' approval.`);
    } catch (err: any) {
      onToast(`Could not issue challenge: ${err?.message || 'Permission denied'}`);
    } finally {
      setBusy(false);
    }
  };

  const showHint = (msg: string) => onToast(msg);

  // Leader Approval / Decline
  const handleLeaderConsent = async (match: CoopPvpMatch, approve: boolean) => {
    if (busy) return;
    const isChalLeader = match.challengerLeaderUid === currentProfile.uid;
    const isDefLeader = match.defenderLeaderUid === currentProfile.uid;
    if (!isChalLeader && !isDefLeader) {
      onToast('Only Party Leaders can approve or decline a Party vs. Party battle.');
      return;
    }

    setBusy(true);
    try {
      if (!approve) {
        await updateDoc(
          doc(db, 'coopPvpMatches', match.id),
          sanitizeForFirestore({
            status: 'declined',
            log: [
              {
                id: `pvp-dec-${Date.now()}`,
                tone: 'system',
                text: `${currentProfile.username} declined the Party PvP challenge.`,
                timestamp: Date.now(),
              },
              ...(match.log || []),
            ].slice(0, 30),
            updatedAt: Date.now(),
          })
        );
        onToast('PvP challenge declined.');
        return;
      }

      const nextChalApproved = isChalLeader ? true : match.challengerLeaderApproved;
      const nextDefApproved = isDefLeader ? true : match.defenderLeaderApproved;
      const bothApproved = nextChalApproved && nextDefApproved;

      if (bothApproved) {
        // Refresh combatants snapshot from live parties if available
        const chalParty = allParties.find((p) => p.id === match.challengerPartyId);
        const defParty = allParties.find((p) => p.id === match.defenderPartyId);
        const freshCombatants =
          chalParty && defParty ? buildCombatantsMap(chalParty, defParty) : match.combatants;

        const turnOrder = Object.values(freshCombatants)
          .map((c) => ({
            uid: c.uid,
            side: c.side,
            name: c.characterName,
            initiative: 1 + Math.floor(Math.random() * 20) + Math.floor(((c.stats?.dex || 10) - 10) / 2),
          }))
          .sort((a, b) => b.initiative - a.initiative);

        await updateDoc(
          doc(db, 'coopPvpMatches', match.id),
          sanitizeForFirestore({
            challengerLeaderApproved: true,
            defenderLeaderApproved: true,
            status: 'active',
            combatants: freshCombatants,
            turnOrder,
            turnIndex: 0,
            round: 1,
            log: [
              {
                id: `pvp-start-${Date.now()}`,
                tone: 'system',
                text: `BOTH LEADERS AGREED! ${match.challengerPartyName} vs. ${match.defenderPartyName} begins! Winner earns +${PVP_BONUS_XP} XP + 1 Free Loot Pick!`,
                timestamp: Date.now(),
              },
              ...(match.log || []),
            ].slice(0, 35),
            updatedAt: Date.now(),
          })
        );
        onToast('Both Party Leaders agreed! Party vs. Party PvP has begun!');
      } else {
        await updateDoc(
          doc(db, 'coopPvpMatches', match.id),
          sanitizeForFirestore({
            challengerLeaderApproved: nextChalApproved,
            defenderLeaderApproved: nextDefApproved,
            log: [
              {
                id: `pvp-ok-${Date.now()}`,
                tone: 'system',
                text: `${currentProfile.username} approved the PvP battle. Waiting on the opposing Party Leader...`,
                timestamp: Date.now(),
              },
              ...(match.log || []),
            ].slice(0, 35),
            updatedAt: Date.now(),
          })
        );
        onToast('Approval locked in! Waiting for the other Party Leader.');
      }
    } finally {
      setBusy(false);
    }
  };

  // Advance turn skipping downed/fled combatants
  const computeNextTurn = (
    order: CoopPvpMatch['turnOrder'],
    currentIdx: number,
    combatants: Record<string, CoopPvpCombatant>,
    currentRound: number
  ) => {
    let idx = currentIdx;
    let round = currentRound;
    for (let step = 0; step < order.length; step++) {
      idx = (idx + 1) % order.length;
      if (idx === 0) round += 1;
      const entry = order[idx];
      const c = combatants[entry.uid];
      if (c && !c.down && !c.fled && c.hp > 0) {
        return { turnIndex: idx, round };
      }
    }
    return { turnIndex: 0, round: currentRound + 1 };
  };

  // Turn Action: Attack | Power Strike | Guard | Flee
  const handlePvpAction = async (
    match: CoopPvpMatch,
    action: 'attack' | 'power' | 'guard' | 'flee'
  ) => {
    if (busy || match.status !== 'active') return;
    const actor = match.combatants[currentProfile.uid];
    const activeTurn = match.turnOrder[match.turnIndex];
    if (!actor || !activeTurn || activeTurn.uid !== currentProfile.uid) {
      onToast('Wait for your initiative turn!');
      return;
    }

    const enemies = Object.values(match.combatants).filter(
      (c) => c.side !== actor.side && !c.down && !c.fled && c.hp > 0
    );
    const chosenTarget =
      enemies.find((e) => e.uid === selectedTargetUid) || enemies[0] || null;

    setBusy(true);
    try {
      const nextCombatants: Record<string, CoopPvpCombatant> = { ...match.combatants };
      const nextDice: LiveDiceRollEvent[] = [...(match.diceFeed || [])];
      const nextLog = [...(match.log || [])];

      if (action === 'flee') {
        const d20 = 1 + Math.floor(Math.random() * 20);
        const dexMod = Math.floor(((actor.stats?.dex || 10) - 10) / 2);
        const total = d20 + dexMod;
        nextCombatants[actor.uid] = { ...actor, fled: true };
        nextDice.unshift({
          id: `pvp-flee-${Date.now()}`,
          rollerSide: 'player',
          rollerUid: actor.uid,
          rollerName: `${actor.username} (${actor.characterName})`,
          rollerAvatar: actor.avatarUrl,
          actionLabel: 'Tactical Flee (Disengage)',
          sides: 20,
          dieValue: d20,
          modifier: dexMod,
          total,
          outcome: 'PASS',
          damageOrEffect: 'Fled the battlefield',
          timestamp: Date.now(),
        });
        nextLog.unshift({
          id: `plog-flee-${Date.now()}`,
          tone: 'flee',
          text: `${actor.characterName} (${actor.username}) chose to FLEE from combat!`,
          timestamp: Date.now(),
        });
      } else if (action === 'guard') {
        const d8 = 1 + Math.floor(Math.random() * 8);
        const shieldGain = 5 + d8;
        const healGain = 4 + Math.floor(d8 / 2);
        nextCombatants[actor.uid] = {
          ...actor,
          shield: actor.shield + shieldGain,
          hp: Math.min(actor.maxHp, actor.hp + healGain),
          mana: Math.min(actor.maxMana, actor.mana + 3),
        };
        nextDice.unshift({
          id: `pvp-grd-${Date.now()}`,
          rollerSide: 'player',
          rollerUid: actor.uid,
          rollerName: `${actor.username} (${actor.characterName})`,
          rollerAvatar: actor.avatarUrl,
          actionLabel: 'Hextech Aegis Guard',
          sides: 8,
          dieValue: d8,
          modifier: 5,
          total: shieldGain,
          outcome: 'PASS',
          damageOrEffect: `+${shieldGain} Shield · +${healGain} HP`,
          timestamp: Date.now(),
        });
        nextLog.unshift({
          id: `plog-grd-${Date.now()}`,
          tone: actor.side,
          text: `${actor.characterName} raises Hextech Guard (+${shieldGain} Shield, +${healGain} HP).`,
          timestamp: Date.now(),
        });
      } else if (chosenTarget) {
        const isPower = action === 'power';
        if (isPower && actor.mana < 6) {
          onToast('Need 6 Mana for Power Strike! Use Strike or Guard instead.');
          setBusy(false);
          return;
        }
        const mod = getBestMod(actor.stats) + 2 + (isPower ? 1 : 0);
        const d20 = 1 + Math.floor(Math.random() * 20);
        const total = d20 + mod;
        const isCrit = d20 === 20;
        const isFumble = d20 === 1;
        const hit = isCrit || (!isFumble && total >= chosenTarget.ac);

        let dmg = 0;
        if (hit) {
          const base = (isPower ? 10 : 6) + Math.floor(Math.random() * (isPower ? 10 : 8)) + Math.max(1, mod);
          dmg = isCrit ? Math.round(base * 1.75) : base;
        }

        if (isPower) {
          nextCombatants[actor.uid] = { ...actor, mana: Math.max(0, actor.mana - 6) };
        }

        const updatedTarget = { ...chosenTarget };
        if (hit && dmg > 0) {
          let rem = dmg;
          if (updatedTarget.shield > 0) {
            const absorbed = Math.min(updatedTarget.shield, rem);
            updatedTarget.shield -= absorbed;
            rem -= absorbed;
          }
          updatedTarget.hp = Math.max(0, updatedTarget.hp - rem);
          if (updatedTarget.hp <= 0) updatedTarget.down = true;
          nextCombatants[updatedTarget.uid] = updatedTarget;
        }

        nextDice.unshift({
          id: `pvp-atk-${Date.now()}`,
          rollerSide: 'player',
          rollerUid: actor.uid,
          rollerName: `${actor.username} (${actor.characterName})`,
          rollerAvatar: actor.avatarUrl,
          actionLabel: `${isPower ? 'Power Strike' : 'Strike'} → ${chosenTarget.characterName}`,
          sides: 20,
          dieValue: d20,
          modifier: mod,
          total,
          targetDcOrAc: chosenTarget.ac,
          targetLabel: 'AC',
          outcome: isCrit ? 'CRIT' : isFumble ? 'FUMBLE' : hit ? 'HIT' : 'MISS',
          damageOrEffect: hit
            ? `${dmg} damage${updatedTarget.down ? ' (KO!)' : ''}`
            : 'Blocked / Dodged',
          timestamp: Date.now(),
        });

        nextLog.unshift({
          id: `plog-atk-${Date.now()}`,
          tone: isCrit ? 'crit' : actor.side,
          text: hit
            ? `${actor.characterName} lands ${isPower ? 'Power Strike' : 'Strike'} on ${chosenTarget.characterName} (${d20}+${mod}=${total} vs AC ${chosenTarget.ac}) for ${dmg} DMG!${updatedTarget.down ? ` ${chosenTarget.characterName} is DOWN!` : ''}`
            : `${actor.characterName} misses ${chosenTarget.characterName} (${d20}+${mod}=${total} vs AC ${chosenTarget.ac}).`,
          timestamp: Date.now(),
        });
      }

      // Check victory condition
      const chalAlive = Object.values(nextCombatants).some(
        (c) => c.side === 'challenger' && !c.down && !c.fled && c.hp > 0
      );
      const defAlive = Object.values(nextCombatants).some(
        (c) => c.side === 'defender' && !c.down && !c.fled && c.hp > 0
      );

      if (!chalAlive || !defAlive) {
        const winnerSide: 'challenger' | 'defender' = chalAlive ? 'challenger' : 'defender';
        const winnerPartyId = winnerSide === 'challenger' ? match.challengerPartyId : match.defenderPartyId;
        const winnerPartyName = winnerSide === 'challenger' ? match.challengerPartyName : match.defenderPartyName;
        const loserPartyId = winnerSide === 'challenger' ? match.defenderPartyId : match.challengerPartyId;
        const loserPartyName = winnerSide === 'challenger' ? match.defenderPartyName : match.challengerPartyName;

        const loserHasAnyLoot = Object.values(nextCombatants)
          .filter((c) => c.side !== winnerSide)
          .some((c) => (c.inventorySnapshot || []).length > 0);

        nextLog.unshift({
          id: `plog-win-${Date.now()}`,
          tone: 'loot',
          text: `VICTORY! ${winnerPartyName} defeats ${loserPartyName}! Winners earn +${PVP_BONUS_XP} Bonus XP${loserHasAnyLoot ? ' + 1 Free Loot Pick from the defeated party!' : '!'}`,
          timestamp: Date.now(),
        });

        await updateDoc(
          doc(db, 'coopPvpMatches', match.id),
          sanitizeForFirestore({
            combatants: nextCombatants,
            diceFeed: nextDice.slice(0, 20),
            log: nextLog.slice(0, 40),
            status: loserHasAnyLoot ? 'loot_selection' : 'completed',
            winnerSide,
            winnerPartyId,
            winnerPartyName,
            loserPartyId,
            loserPartyName,
            lootClaimed: !loserHasAnyLoot,
            updatedAt: Date.now(),
          })
        );
      } else {
        const { turnIndex, round } = computeNextTurn(
          match.turnOrder,
          match.turnIndex,
          nextCombatants,
          match.round
        );
        await updateDoc(
          doc(db, 'coopPvpMatches', match.id),
          sanitizeForFirestore({
            combatants: nextCombatants,
            turnIndex,
            round,
            diceFeed: nextDice.slice(0, 20),
            log: nextLog.slice(0, 40),
            updatedAt: Date.now(),
          })
        );
      }
    } finally {
      setBusy(false);
    }
  };

  // Winner: Claim Bonus PvP XP
  const handleClaimPvpXp = async (match: CoopPvpMatch) => {
    if (!linkedCharacter || busy) return;
    if (match.xpClaimedByUids.includes(currentProfile.uid)) return;
    setBusy(true);
    try {
      const res = applySoloRewardsToCharacter(
        linkedCharacter,
        { xp: match.bonusXpReward || PVP_BONUS_XP },
        `Co-op Party PvP Victory vs. ${match.loserPartyName || 'Rivals'}`
      );
      await onSaveCharacter(res.updated);
      await onAwardBpXp(PVP_BONUS_BP_XP, `Co-op PvP Victory`);
      await updateDoc(
        doc(db, 'coopPvpMatches', match.id),
        sanitizeForFirestore({
          xpClaimedByUids: Array.from(new Set([...(match.xpClaimedByUids || []), currentProfile.uid])),
          updatedAt: Date.now(),
        })
      );
      onToast(`Claimed +${match.bonusXpReward} PvP Bonus XP${res.leveledUp ? ` & LEVELED UP to Lv.${res.updated.level}!` : '!'}`);
    } finally {
      setBusy(false);
    }
  };

  // Winner: Pick 1 Free Item from ANY member of the losing party's inventory
  const handlePickSpoilsItem = async (
    match: CoopPvpMatch,
    loserCombatant: CoopPvpCombatant,
    itemIndex: number,
    itemName: string
  ) => {
    if (!linkedCharacter || busy || match.lootClaimed) return;
    setBusy(true);
    try {
      // 1. Remove the chosen item from the losing member's character sheet in Firestore
      const loserChar = allCharacters.find((c) => c.id === loserCombatant.characterId);
      if (loserChar && Array.isArray(loserChar.inventory)) {
        const nextLoserInv = [...loserChar.inventory];
        const removeIdx = nextLoserInv.indexOf(itemName);
        if (removeIdx >= 0) {
          nextLoserInv.splice(removeIdx, 1);
          await onSaveCharacter({ ...loserChar, inventory: nextLoserInv });
        }
      }

      // 2. Grant the chosen item directly into the winning player's character inventory
      const nextWinnerInv = [...(linkedCharacter.inventory || []), itemName];
      await onSaveCharacter({ ...linkedCharacter, inventory: nextWinnerInv });

      // 3. Mark loot claimed & complete match
      const nextCombatants = { ...match.combatants };
      const updatedLoser = { ...loserCombatant };
      updatedLoser.inventorySnapshot = updatedLoser.inventorySnapshot.filter((_, i) => i !== itemIndex);
      nextCombatants[loserCombatant.uid] = updatedLoser;

      await updateDoc(
        doc(db, 'coopPvpMatches', match.id),
        sanitizeForFirestore({
          combatants: nextCombatants,
          lootClaimed: true,
          lootClaimedByUid: currentProfile.uid,
          lootClaimedByName: currentProfile.username,
          lootFromUid: loserCombatant.uid,
          lootFromCharacterId: loserCombatant.characterId,
          lootFromCharacterName: loserCombatant.characterName,
          lootItemName: itemName,
          status: 'completed',
          log: [
            {
              id: `plog-loot-${Date.now()}`,
              tone: 'loot',
              text: `${currentProfile.username} claimed PvP Spoils: "${itemName}" from ${loserCombatant.characterName}'s satchel!`,
              timestamp: Date.now(),
            },
            ...(match.log || []),
          ].slice(0, 40),
          updatedAt: Date.now(),
        })
      );
      onToast(`PvP Spoils Claimed! "${itemName}" added to ${linkedCharacter.name}'s inventory!`);
    } finally {
      setBusy(false);
    }
  };

  if (!myParty) {
    return (
      <div className="hextech-panel p-8 text-center space-y-4 border-rose-500/50">
        <Swords className="w-10 h-10 text-rose-400 mx-auto" />
        <h2 className="font-display text-2xl font-bold text-[#f0e6d2]">Party vs. Party PvP Arena</h2>
        <p className="text-sm text-[#a0b0c8] max-w-lg mx-auto">
          Form or join a Co-op Party first to challenge rival squads in consented Party vs. Party battles for Bonus XP and 1 free loot pick from the defeated party!
        </p>
        <button
          type="button"
          onClick={onOpenAdventure}
          className="hextech-btn-gold px-5 py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer"
        >
          Go to Co-op Lobbies &amp; Form Party
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="hextech-panel p-4 border-rose-500/60 bg-gradient-to-r from-[#220a14] via-[#130d24] to-[#081326] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-rose-300 flex items-center gap-1.5">
            <Swords className="w-3.5 h-3.5" />
            <span>Co-op MMORPG PvP · Consented Squad Warfare</span>
          </div>
          <h2 className="font-display text-xl font-bold text-[#f0e6d2] mt-0.5">
            Party vs. Party Arena
          </h2>
          <p className="text-xs text-[#cbd5e1] mt-0.5">
            Any squad member can challenge a rival party. When <strong>both Party Leaders agree</strong>, both squads clash with Fight or Flee tactics. Winners claim <strong>+{PVP_BONUS_XP} XP</strong> &amp; <strong>1 free item pick</strong> from the defeated party&apos;s inventories!
          </p>
        </div>
        <div className="text-xs font-mono bg-[#050b16] border border-[#1e3550] px-3 py-2 rounded-lg">
          <div className="text-[#94a3b8]">Your Squad</div>
          <div className="font-bold text-[#facc15]">{myParty.name} ({myParty.memberUids.length}/4)</div>
        </div>
      </div>

      {/* ACTIVE OR PENDING PVP MATCH */}
      {myActiveMatch && (
        <div className="hextech-panel p-4 sm:p-5 border-rose-500/80 space-y-4 bg-[#060c18]">
          {/* Pending Dual-Leader Consent */}
          {myActiveMatch.status === 'pending_consent' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e3550] pb-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                    Pending Party Leader Approval
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#f0e6d2]">
                    {myActiveMatch.challengerPartyName} <span className="text-rose-400">VS</span> {myActiveMatch.defenderPartyName}
                  </h3>
                  <p className="text-xs text-[#94a3b8]">
                    Challenge issued by <strong className="text-white">{myActiveMatch.initiatorUsername}</strong>. Both leaders must agree before combat begins.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#091428] border border-[#1e3550] flex items-center justify-between">
                  <div>
                    <div className="font-bold text-[#0ac8b9]">{myActiveMatch.challengerPartyName}</div>
                    <div className="text-[11px] font-mono text-[#94a3b8]">Leader: {myActiveMatch.challengerLeaderName}</div>
                  </div>
                  <span className={`px-2 py-1 rounded font-mono text-[10px] font-bold ${myActiveMatch.challengerLeaderApproved ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/60' : 'bg-amber-950 text-amber-300 border border-amber-500/60'}`}>
                    {myActiveMatch.challengerLeaderApproved ? 'APPROVED' : 'WAITING'}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#091428] border border-[#1e3550] flex items-center justify-between">
                  <div>
                    <div className="font-bold text-rose-300">{myActiveMatch.defenderPartyName}</div>
                    <div className="text-[11px] font-mono text-[#94a3b8]">Leader: {myActiveMatch.defenderLeaderName}</div>
                  </div>
                  <span className={`px-2 py-1 rounded font-mono text-[10px] font-bold ${myActiveMatch.defenderLeaderApproved ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/60' : 'bg-amber-950 text-amber-300 border border-amber-500/60'}`}>
                    {myActiveMatch.defenderLeaderApproved ? 'APPROVED' : 'WAITING'}
                  </span>
                </div>
              </div>

              {(myActiveMatch.challengerLeaderUid === currentProfile.uid ||
                myActiveMatch.defenderLeaderUid === currentProfile.uid) && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleLeaderConsent(myActiveMatch, true)}
                    className="px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 border border-emerald-400 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Agree &amp; Enter PvP Battle</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleLeaderConsent(myActiveMatch, false)}
                    className="px-4 py-2 rounded-lg bg-rose-950 hover:bg-rose-900 border border-rose-500/70 text-xs font-bold text-rose-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Decline Challenge</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Active Turn-Based Party vs. Party Combat */}
          {myActiveMatch.status === 'active' && (() => {
            const activeTurn = myActiveMatch.turnOrder[myActiveMatch.turnIndex];
            const isMyTurn = activeTurn?.uid === currentProfile.uid;
            const myCombatant = myActiveMatch.combatants[currentProfile.uid];
            const chalMembers = Object.values(myActiveMatch.combatants).filter((c) => c.side === 'challenger');
            const defMembers = Object.values(myActiveMatch.combatants).filter((c) => c.side === 'defender');
            const opposingTargets = (myCombatant?.side === 'challenger' ? defMembers : chalMembers).filter(
              (c) => !c.down && !c.fled && c.hp > 0
            );

            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e3550] pb-3">
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-rose-400">
                      Round {myActiveMatch.round} · Live Synchronized PvP
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#f0e6d2]">
                      {myActiveMatch.challengerPartyName} <span className="text-rose-400">VS</span> {myActiveMatch.defenderPartyName}
                    </h3>
                  </div>
                  <div className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border ${isMyTurn ? 'bg-emerald-950 text-emerald-200 border-emerald-400' : 'bg-[#091428] text-[#facc15] border-[#c89b3c]/60'}`}>
                    {isMyTurn ? 'YOUR TURN — FIGHT OR FLEE!' : `Active Turn: ${activeTurn?.name || 'Resolving...'}`}
                  </div>
                </div>

                {/* Live Animated Visual Dice Feed */}
                <LiveVisualDiceStage
                  rolls={myActiveMatch.diceFeed || []}
                  title="Live Party PvP Dice Stage"
                  compact
                />

                {/* Two Party Squad Columns */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {[
                    { label: myActiveMatch.challengerPartyName, list: chalMembers, accent: 'border-[#0ac8b9]/60', tag: 'Challengers' },
                    { label: myActiveMatch.defenderPartyName, list: defMembers, accent: 'border-rose-500/60', tag: 'Defenders' },
                  ].map((team) => (
                    <div key={team.label} className={`p-3 rounded-xl bg-[#040a15] border ${team.accent} space-y-2`}>
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="font-bold text-[#f0e6d2]">{team.label}</span>
                        <span className="text-[#94a3b8] uppercase">{team.tag}</span>
                      </div>
                      {team.list.map((c) => {
                        const hpPct = Math.max(0, Math.min(100, Math.round((c.hp / Math.max(1, c.maxHp)) * 100)));
                        const isTargetable = myCombatant && c.side !== myCombatant.side && !c.down && !c.fled;
                        const isSelected = selectedTargetUid === c.uid || (!selectedTargetUid && opposingTargets[0]?.uid === c.uid);
                        return (
                          <div
                            key={c.uid}
                            onClick={() => isTargetable && setSelectedTargetUid(c.uid)}
                            className={`p-2.5 rounded-lg border transition-colors ${
                              c.down || c.fled
                                ? 'bg-[#0b0d14] border-[#1e293b] opacity-55'
                                : isTargetable && isSelected
                                ? 'bg-rose-950/35 border-rose-400 cursor-pointer'
                                : isTargetable
                                ? 'bg-[#091428] border-[#1e3550] hover:border-rose-400 cursor-pointer'
                                : 'bg-[#091428] border-[#1e3550]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-[#f0e6d2] truncate">
                                {c.characterName}{' '}
                                <span className="font-mono text-[10px] text-[#94a3b8]">({c.username} · Lv.{c.characterLevel})</span>
                              </span>
                              <span className="font-mono text-[10px] text-[#cbd5e1] shrink-0">
                                {c.fled ? 'FLED' : c.down ? 'DOWN' : `AC ${c.ac}${c.shield > 0 ? ` · +${c.shield} SHD` : ''}`}
                              </span>
                            </div>
                            <div className="mt-1.5 h-2 rounded bg-[#010a13] overflow-hidden border border-[#1e3550]">
                              <div className="h-full bg-gradient-to-r from-rose-500 to-emerald-400 transition-all" style={{ width: `${hpPct}%` }} />
                            </div>
                            <div className="flex items-center justify-between text-[10px] font-mono text-[#94a3b8] mt-1">
                              <span className="flex items-center gap-1 text-emerald-300"><Heart className="w-3 h-3" /> {c.hp}/{c.maxHp}</span>
                              <span className="flex items-center gap-1 text-cyan-300"><Zap className="w-3 h-3" /> {c.mana}/{c.maxMana} MP</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Tactical Fight or Flee Controls */}
                {isMyTurn && myCombatant && !myCombatant.down && !myCombatant.fled && (
                  <div className="p-3.5 rounded-xl bg-[#091629] border border-[#0ac8b9]/70 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-[#cbd5e1]">
                      Target: <strong className="text-rose-300">{opposingTargets.find((t) => t.uid === selectedTargetUid)?.characterName || opposingTargets[0]?.characterName || 'None'}</strong>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handlePvpAction(myActiveMatch, 'attack')}
                        className="px-3.5 py-2 rounded-lg bg-rose-900 hover:bg-rose-800 border border-rose-400 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span>Strike (d20)</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy || myCombatant.mana < 6}
                        onClick={() => handlePvpAction(myActiveMatch, 'power')}
                        className="px-3.5 py-2 rounded-lg bg-violet-900 hover:bg-violet-800 border border-violet-400 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Power Strike (6 MP)</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handlePvpAction(myActiveMatch, 'guard')}
                        className="px-3.5 py-2 rounded-lg bg-cyan-950 hover:bg-cyan-900 border border-cyan-400 text-xs font-bold text-cyan-100 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>Guard &amp; Recover</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handlePvpAction(myActiveMatch, 'flee')}
                        className="px-3.5 py-2 rounded-lg bg-amber-950 hover:bg-amber-900 border border-amber-400 text-xs font-bold text-amber-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>Flee Battle</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Live Combat Log */}
                <div className="max-h-36 overflow-y-auto space-y-1 bg-[#030812] border border-[#1e3550] rounded-lg p-2.5 text-[11px] font-mono">
                  {(myActiveMatch.log || []).slice(0, 12).map((entry) => (
                    <div key={entry.id} className="text-[#cbd5e1]">
                      • {entry.text}
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Victory & 1 Free Loot Spoils Selection */}
          {myActiveMatch.status === 'loot_selection' && (() => {
            const amWinner = myActiveMatch.winnerPartyId === myParty.id;
            const xpClaimed = myActiveMatch.xpClaimedByUids?.includes(currentProfile.uid);
            const losingMembers = Object.values(myActiveMatch.combatants).filter(
              (c) => c.side !== myActiveMatch.winnerSide
            );

            return (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-gradient-to-r from-[#241b08] to-[#0a192c] border border-[#c89b3c] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Trophy className="w-8 h-8 text-[#facc15] shrink-0" />
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-widest text-[#facc15]">
                        Party PvP Victory · Claim Spoils
                      </div>
                      <h3 className="font-display text-xl font-bold text-white">
                        {myActiveMatch.winnerPartyName} Defeated {myActiveMatch.loserPartyName}!
                      </h3>
                    </div>
                  </div>
                  {amWinner && (
                    <button
                      type="button"
                      disabled={busy || xpClaimed}
                      onClick={() => handleClaimPvpXp(myActiveMatch)}
                      className="hextech-btn-gold px-4 py-2 text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
                    >
                      {xpClaimed ? 'Bonus XP Claimed ✓' : `Claim +${myActiveMatch.bonusXpReward} Bonus XP`}
                    </button>
                  )}
                </div>

                {amWinner && !myActiveMatch.lootClaimed ? (
                  <div className="space-y-3">
                    <div className="text-xs font-mono uppercase text-[#0ac8b9] flex items-center gap-1.5">
                      <Package className="w-4 h-4" />
                      <span>Winner Spoils: Pick 1 Free Item from Any Defeated Party Member&apos;s Inventory</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {losingMembers.map((loser) => (
                        <div key={loser.uid} className="p-3 rounded-xl bg-[#040b16] border border-[#1e3550] space-y-2">
                          <div className="text-xs font-bold text-rose-300">
                            {loser.characterName} <span className="text-[#94a3b8] font-mono font-normal">({loser.username})</span>
                          </div>
                          {(loser.inventorySnapshot || []).length === 0 ? (
                            <p className="text-[11px] text-[#64748b] italic">Empty satchel.</p>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {loser.inventorySnapshot.map((item, idx) => (
                                <button
                                  key={`${loser.uid}-${idx}-${item}`}
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handlePickSpoilsItem(myActiveMatch, loser, idx, item)}
                                  className="px-2.5 py-1 rounded bg-[#0c1d36] hover:bg-emerald-900 border border-[#c89b3c]/70 hover:border-emerald-400 text-[11px] font-semibold text-[#f0e6d2] cursor-pointer disabled:opacity-50"
                                >
                                  Take: {item}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#a0b0c8]">
                    {amWinner
                      ? `Spoils claimed: "${myActiveMatch.lootItemName}"!`
                      : `Awaiting ${myActiveMatch.winnerPartyName} to claim 1 spoils item from your squad.`}
                  </p>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* Challenge Rival Co-op Parties */}
      <div className="hextech-panel p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-[#f0e6d2] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#0ac8b9]" />
            <span>Rival Co-op Parties Available to Challenge ({rivalParties.length})</span>
          </h3>
        </div>

        {rivalParties.length === 0 ? (
          <div className="p-6 text-center rounded-lg bg-[#040a14] border border-dashed border-[#1e3550] text-xs text-[#94a3b8]">
            No other active Co-op Parties are in the realm right now. Invite rivals in the Social Tavern to form a second squad!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {rivalParties.map((rp) => (
              <div
                key={rp.id}
                className="p-3.5 rounded-xl bg-[#050d1b] border border-[#1e3550] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm text-[#f0e6d2] truncate">{rp.name}</div>
                  <div className="text-[11px] font-mono text-[#94a3b8] truncate">
                    Leader: {rp.leaderName} · {rp.memberUids.length}/{rp.maxMembers} Players
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy || Boolean(myActiveMatch)}
                  onClick={() => handleIssueChallenge(rp)}
                  className="px-3.5 py-2 rounded-lg bg-rose-950 hover:bg-rose-800 border border-rose-500 text-xs font-bold text-rose-100 flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>Challenge PvP</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent PvP Ledger */}
      {recentMatches.length > 0 && (
        <div className="hextech-panel p-4 space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#c89b3c]">
            Recent Party PvP History
          </div>
          <div className="space-y-1.5">
            {recentMatches.map((rm) => (
              <div
                key={rm.id}
                className="p-2.5 rounded-lg bg-[#040a14] border border-[#1e3550] text-xs flex flex-wrap items-center justify-between gap-2"
              >
                <span className="text-[#f0e6d2]">
                  <strong>{rm.challengerPartyName}</strong> vs <strong>{rm.defenderPartyName}</strong>
                </span>
                <span className="font-mono text-[11px] text-[#0ac8b9]">
                  {rm.status === 'declined'
                    ? 'Declined'
                    : `Winner: ${rm.winnerPartyName}${rm.lootItemName ? ` · Spoils: ${rm.lootItemName}` : ''}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
