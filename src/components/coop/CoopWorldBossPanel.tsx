import React, { useEffect, useMemo, useState } from 'react';
import { doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { db, sanitizeForFirestore } from '../../lib/firebase';
import {
  CampaignState,
  Character,
  CoopPlayerProfile,
  CoopWorldBossEvent,
  CoopWorldBossParticipant,
  LiveDiceRollEvent,
  Villain,
} from '../../types';
import { CANON_VILLAINS } from '../../data/villainsData';
import { applySoloRewardsToCharacter } from '../../data/soloStoryData';
import { rollDiceNotation } from '../../data/coopMultiplayerData';
import { LiveVisualDiceStage } from '../LiveVisualDiceStage';
import {
  Skull,
  Swords,
  Shield,
  Sparkles,
  Clock,
  Trophy,
  Lock,
  Flame,
  Heart,
  Zap,
  AlertTriangle,
} from 'lucide-react';

export const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;

export function getCurrentBossCycle(now = Date.now()) {
  const cycleId = Math.floor(now / FOUR_HOURS_MS);
  const startedAt = cycleId * FOUR_HOURS_MS;
  const endsAt = startedAt + FOUR_HOURS_MS;
  return { cycleId, startedAt, endsAt };
}

export function formatCountdown(msRemaining: number): string {
  const safe = Math.max(0, Math.floor(msRemaining / 1000));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

interface CoopWorldBossPanelProps {
  currentProfile: CoopPlayerProfile;
  linkedCharacter: Character | null;
  campaign: CampaignState;
  itemImages: Record<string, string>;
  onSaveCharacter: (char: Character) => Promise<void>;
  onAwardBpXp: (amount: number, reason?: string) => Promise<void>;
  onToast: (msg: string) => void;
}

const WORLD_BOSS_SPECIAL_LOOT: string[] = [
  'Hexcore Overdrive Relic',
  'Sovereign Runestone Shard',
  'Mordekaiser Ironbound Signet',
  'Abyssal Void-Touched Blade',
  'Sun Disc Ascendant Medallion',
  'Bilgewater Leviathan Fang',
  'Freljordian True-Ice Charm',
  'Black Rose Whispering Brooch',
];

function buildScheduledVillainEvent(
  cycleId: number,
  startedAt: number,
  endsAt: number,
  allVillains: Villain[],
  itemImages: Record<string, string>,
  villainImages: Record<string, string>
): CoopWorldBossEvent {
  const pool = allVillains.length > 0 ? allVillains : CANON_VILLAINS;
  const villain = pool[cycleId % pool.length];
  const portrait = itemImages[`villain:${villain.id}`] || villain.portraitImage || villainImages[villain.id] || '';
  const primaryAbility = villain.abilities?.[0];
  const specialAbility = villain.abilities?.[3] || villain.abilities?.[2] || primaryAbility;

  const bossMaxHp = Math.max(240, Math.min(680, Math.round((villain.hp || 180) * 1.65)));
  const bossAc = Math.max(13, Math.min(19, villain.ac || 15));
  const atkBonus = Math.max(5, Math.min(11, Math.floor((villain.stats?.str || 16) - 10) / 2 + 5));

  const lootPool = [
    `${villain.name}'s Signature Relic`,
    WORLD_BOSS_SPECIAL_LOOT[cycleId % WORLD_BOSS_SPECIAL_LOOT.length],
    WORLD_BOSS_SPECIAL_LOOT[(cycleId + 3) % WORLD_BOSS_SPECIAL_LOOT.length],
  ];

  return {
    id: `cycle_${cycleId}`,
    cycleId,
    villainId: villain.id,
    villainName: villain.name,
    villainTitle: villain.epithet || 'Runeterra World Menace',
    villainRegion: villain.region || 'Runeterra',
    villainThreatTier: villain.threatTier || 'High Warlord',
    villainPortrait: portrait,
    hp: bossMaxHp,
    maxHp: bossMaxHp,
    ac: bossAc,
    attackBonus: Math.round(atkBonus),
    damageDice: '2d8+5',
    specialName: specialAbility?.name || 'Cataclysmic Surge',
    specialDesc: specialAbility?.description || 'Unleashes a devastating signature assault.',
    specialDice: '3d8+6',
    xpReward: 950,
    bpXpReward: 320,
    goldReward: 450,
    specialLootPool: lootPool,
    status: 'active',
    startedAt,
    endsAt,
    participants: {},
    diceFeed: [],
    log: [
      {
        id: `wb-spawn-${cycleId}`,
        tone: 'system',
        text: `4-Hour World Mini-Boss Event: ${villain.name} (${villain.epithet || villain.region}) has emerged! HARDCORE RULE: 1 attempt per player—if you fall, you are locked out until the next 4-hour cycle.`,
        timestamp: startedAt,
      },
    ],
    updatedAt: Date.now(),
  };
}

export const CoopWorldBossPanel: React.FC<CoopWorldBossPanelProps> = ({
  currentProfile,
  linkedCharacter,
  campaign,
  itemImages,
  onSaveCharacter,
  onAwardBpXp,
  onToast,
}) => {
  const [nowTick, setNowTick] = useState(Date.now());
  const [eventDoc, setEventDoc] = useState<CoopWorldBossEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const { cycleId, startedAt, endsAt } = useMemo(() => getCurrentBossCycle(nowTick), [Math.floor(nowTick / 15000)]);
  const eventId = `cycle_${cycleId}`;

  const allVillains = useMemo<Villain[]>(
    () => [...(campaign.customVillains || []), ...CANON_VILLAINS],
    [campaign.customVillains]
  );

  const villainImages = useMemo(
    () => (campaign.villainImages && typeof campaign.villainImages === 'object' ? campaign.villainImages : {}),
    [campaign.villainImages]
  );

  const previewTemplate = useMemo(
    () => buildScheduledVillainEvent(cycleId, startedAt, endsAt, allVillains, itemImages, villainImages),
    [cycleId, startedAt, endsAt, allVillains, itemImages, villainImages]
  );

  // Subscribe to current 4-hour World Boss Event document
  useEffect(() => {
    setLoading(true);
    const unsub = onSnapshot(
      doc(db, 'coopWorldEvents', eventId),
      (snap) => {
        if (snap.exists()) {
          setEventDoc({ ...(snap.data() as CoopWorldBossEvent), id: snap.id });
        } else {
          setEventDoc(null);
        }
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, [eventId]);

  const activeBoss = eventDoc || previewTemplate;
  const resolvedPortrait =
    itemImages[`villain:${activeBoss.villainId}`] ||
    activeBoss.villainPortrait ||
    villainImages[activeBoss.villainId] ||
    '';

  const myParticipant: CoopWorldBossParticipant | null =
    activeBoss.participants?.[currentProfile.uid] || null;
  const isDeadLocked = myParticipant?.status === 'dead_locked';
  const isJoinedAlive = myParticipant?.status === 'alive';
  const remainingMs = Math.max(0, endsAt - nowTick);
  const bossHpPct = Math.max(0, Math.min(100, Math.round((activeBoss.hp / Math.max(1, activeBoss.maxHp)) * 100)));

  const ensureEventExistsAndJoin = async () => {
    if (!linkedCharacter || busy) return;
    if (isDeadLocked) {
      onToast('You died in this 4-hour World Boss event. Wait for the next 4-hour cycle to try again!');
      return;
    }
    setBusy(true);
    try {
      const participant: CoopWorldBossParticipant = {
        uid: currentProfile.uid,
        username: currentProfile.username,
        avatarUrl: currentProfile.avatarUrl || '',
        characterId: linkedCharacter.id,
        characterName: linkedCharacter.name,
        characterClass: linkedCharacter.className,
        characterLevel: linkedCharacter.level || 1,
        hp: Math.max(15, linkedCharacter.hp || linkedCharacter.maxHp || 30),
        maxHp: Math.max(15, linkedCharacter.maxHp || 30),
        mana: Math.max(10, linkedCharacter.mana ?? linkedCharacter.maxMana ?? 20),
        maxMana: Math.max(10, linkedCharacter.maxMana ?? 20),
        ac: Math.max(11, linkedCharacter.ac || 13),
        shield: 0,
        status: 'alive',
        damageDealt: 0,
        rewardClaimed: false,
        joinedAt: Date.now(),
      };

      if (!eventDoc) {
        const fresh: CoopWorldBossEvent = {
          ...previewTemplate,
          villainPortrait: resolvedPortrait,
          participants: { [currentProfile.uid]: participant },
          log: [
            {
              id: `wb-join-${Date.now()}`,
              tone: 'system' as const,
              text: `${participant.characterName} (${participant.username}) entered the 4-Hour World Boss Raid against ${previewTemplate.villainName}!`,
              timestamp: Date.now(),
            },
            ...previewTemplate.log,
          ].slice(0, 35),
          updatedAt: Date.now(),
        };
        await setDoc(doc(db, 'coopWorldEvents', eventId), sanitizeForFirestore(fresh));
      } else {
        await updateDoc(
          doc(db, 'coopWorldEvents', eventId),
          sanitizeForFirestore({
            [`participants.${currentProfile.uid}`]: participant,
            log: [
              {
                id: `wb-join-${Date.now()}`,
                tone: 'system',
                text: `${participant.characterName} (${participant.username}) joined the fight against ${eventDoc.villainName}!`,
                timestamp: Date.now(),
              },
              ...(eventDoc.log || []),
            ].slice(0, 35),
            updatedAt: Date.now(),
          })
        );
      }
      onToast(`Entered the World Mini-Boss arena! One attempt only—don't fall!`);
    } finally {
      setBusy(false);
    }
  };

  const handleBossCombatTurn = async (action: 'strike' | 'spell' | 'guard') => {
    if (!eventDoc || !myParticipant || !linkedCharacter || busy) return;
    if (eventDoc.status !== 'active' || myParticipant.status !== 'alive') return;
    if (action === 'spell' && myParticipant.mana < 6) {
      onToast('Need 6 Mana to unleash a Signature Spell!');
      return;
    }

    setBusy(true);
    try {
      const nextPart: CoopWorldBossParticipant = { ...myParticipant };
      let nextBossHp = eventDoc.hp;
      const nextDice: LiveDiceRollEvent[] = [...(eventDoc.diceFeed || [])];
      const nextLog = [...(eventDoc.log || [])];

      const stats = linkedCharacter.stats || { str: 12, dex: 12, con: 12, int: 12, wis: 12, cha: 12 };
      const bestMod = Math.floor((Math.max(stats.str, stats.dex, stats.int, stats.wis, stats.cha) - 10) / 2);

      // 1. Player Action Roll
      if (action === 'guard') {
        const d8 = 1 + Math.floor(Math.random() * 8);
        const shieldGain = 7 + d8;
        const healGain = 5 + Math.floor(d8 / 2);
        nextPart.shield += shieldGain;
        nextPart.hp = Math.min(nextPart.maxHp, nextPart.hp + healGain);
        nextPart.mana = Math.min(nextPart.maxMana, nextPart.mana + 4);

        nextDice.unshift({
          id: `wb-grd-${Date.now()}`,
          rollerSide: 'player',
          rollerUid: nextPart.uid,
          rollerName: `${nextPart.username} (${nextPart.characterName})`,
          rollerAvatar: nextPart.avatarUrl,
          actionLabel: 'Bastion Guard',
          sides: 8,
          dieValue: d8,
          modifier: 7,
          total: shieldGain,
          outcome: 'PASS',
          damageOrEffect: `+${shieldGain} Shield · +${healGain} HP`,
          timestamp: Date.now(),
        });
        nextLog.unshift({
          id: `wbl-g-${Date.now()}`,
          tone: 'player',
          text: `${nextPart.characterName} fortifies (+${shieldGain} Shield, +${healGain} HP).`,
          timestamp: Date.now(),
        });
      } else {
        const isSpell = action === 'spell';
        if (isSpell) nextPart.mana = Math.max(0, nextPart.mana - 6);
        const mod = bestMod + 2 + (isSpell ? 2 : 0);
        const d20 = 1 + Math.floor(Math.random() * 20);
        const total = d20 + mod;
        const isCrit = d20 === 20;
        const isFumble = d20 === 1;
        const hit = isCrit || (!isFumble && total >= eventDoc.ac);
        let dmg = 0;
        if (hit) {
          const rolled = rollDiceNotation(isSpell ? '2d10+4' : '1d10+3').total + Math.max(1, bestMod);
          dmg = isCrit ? Math.round(rolled * 1.8) : rolled;
          nextBossHp = Math.max(0, nextBossHp - dmg);
          nextPart.damageDealt += dmg;
        }

        nextDice.unshift({
          id: `wb-p-${Date.now()}`,
          rollerSide: 'player',
          rollerUid: nextPart.uid,
          rollerName: `${nextPart.username} (${nextPart.characterName})`,
          rollerAvatar: nextPart.avatarUrl,
          actionLabel: `${isSpell ? 'Signature Spell' : 'Strike'} → ${eventDoc.villainName}`,
          sides: 20,
          dieValue: d20,
          modifier: mod,
          total,
          targetDcOrAc: eventDoc.ac,
          targetLabel: 'AC',
          outcome: isCrit ? 'CRIT' : isFumble ? 'FUMBLE' : hit ? 'HIT' : 'MISS',
          damageOrEffect: hit ? `${dmg} DMG to Boss` : 'Deflected!',
          timestamp: Date.now(),
        });
        nextLog.unshift({
          id: `wbl-p-${Date.now()}`,
          tone: 'player',
          text: hit
            ? `${nextPart.characterName} strikes ${eventDoc.villainName} (${d20}+${mod}=${total} vs AC ${eventDoc.ac}) for ${dmg} DMG!`
            : `${nextPart.characterName}'s attack misses ${eventDoc.villainName} (${total} vs AC ${eventDoc.ac}).`,
          timestamp: Date.now(),
        });
      }

      // 2. Boss Retaliation if Boss is still alive
      let nextStatus: 'active' | 'defeated' = nextBossHp <= 0 ? 'defeated' : 'active';
      if (nextStatus === 'active') {
        const useSpecial = Math.random() < 0.35;
        const bd20 = 1 + Math.floor(Math.random() * 20);
        const bMod = eventDoc.attackBonus || 6;
        const bTotal = bd20 + bMod;
        const bCrit = bd20 === 20;
        const bFumble = bd20 === 1;
        const bHit = bCrit || (!bFumble && bTotal >= nextPart.ac);
        let bDmg = 0;

        if (bHit) {
          const base = rollDiceNotation(useSpecial ? eventDoc.specialDice : eventDoc.damageDice).total;
          bDmg = bCrit ? Math.round(base * 1.6) : base;
          let rem = bDmg;
          if (nextPart.shield > 0) {
            const absorbed = Math.min(nextPart.shield, rem);
            nextPart.shield -= absorbed;
            rem -= absorbed;
          }
          nextPart.hp = Math.max(0, nextPart.hp - rem);
          if (nextPart.hp <= 0) {
            // HARDCORE ONE-ATTEMPT LOCKOUT!
            nextPart.status = 'dead_locked';
            nextPart.diedAt = Date.now();
          }
        }

        nextDice.unshift({
          id: `wb-b-${Date.now() + 1}`,
          rollerSide: 'enemy',
          rollerName: eventDoc.villainName,
          rollerAvatar: resolvedPortrait || undefined,
          actionLabel: useSpecial ? `${eventDoc.specialName} → ${nextPart.characterName}` : `Strike → ${nextPart.characterName}`,
          sides: 20,
          dieValue: bd20,
          modifier: bMod,
          total: bTotal,
          targetDcOrAc: nextPart.ac,
          targetLabel: 'AC',
          outcome: bCrit ? 'CRIT' : bFumble ? 'FUMBLE' : bHit ? 'HIT' : 'MISS',
          damageOrEffect: bHit
            ? `${bDmg} DMG${nextPart.status === 'dead_locked' ? ' (SLAIN — LOCKED OUT!)' : ''}`
            : 'Evaded!',
          timestamp: Date.now() + 1,
        });

        nextLog.unshift({
          id: `wbl-b-${Date.now() + 1}`,
          tone: nextPart.status === 'dead_locked' ? 'death' : 'boss',
          text: bHit
            ? `${eventDoc.villainName} unleashes ${useSpecial ? eventDoc.specialName : 'a brutal strike'} on ${nextPart.characterName} (${bd20}+${bMod}=${bTotal} vs AC ${nextPart.ac}) for ${bDmg} DMG!${
                nextPart.status === 'dead_locked'
                  ? ` ${nextPart.characterName} FELL IN BATTLE and is locked out until the next 4-hour event!`
                  : ''
              }`
            : `${eventDoc.villainName}'s blow misses ${nextPart.characterName}!`,
          timestamp: Date.now() + 1,
        });
      } else {
        nextLog.unshift({
          id: `wbl-win-${Date.now() + 2}`,
          tone: 'loot',
          text: `WORLD MINI-BOSS SLAIN! ${eventDoc.villainName} falls! Surviving challengers can now claim Special Boss Loot!`,
          timestamp: Date.now() + 2,
        });
      }

      const updatedParticipants: Record<string, CoopWorldBossParticipant> = {
        ...(eventDoc.participants || {}),
        [nextPart.uid]: nextPart,
      };
      if (nextStatus === 'defeated') {
        Object.keys(updatedParticipants).forEach((uid) => {
          if (updatedParticipants[uid].status === 'alive') {
            updatedParticipants[uid] = { ...updatedParticipants[uid], status: 'victorious' };
          }
        });
      }

      await updateDoc(
        doc(db, 'coopWorldEvents', eventId),
        sanitizeForFirestore({
          hp: nextBossHp,
          status: nextStatus,
          participants: updatedParticipants,
          diceFeed: nextDice.slice(0, 20),
          log: nextLog.slice(0, 40),
          updatedAt: Date.now(),
        })
      );

      if (nextPart.status === 'dead_locked') {
        onToast(`You fell to ${eventDoc.villainName}! Hardcore 1-Attempt Lockout active until the next 4-hour cycle.`);
      } else if (nextStatus === 'defeated') {
        onToast(`${eventDoc.villainName} defeated! Claim your Special World Boss Loot now!`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleClaimBossLoot = async () => {
    if (!eventDoc || !myParticipant || !linkedCharacter || busy) return;
    if (eventDoc.status !== 'defeated' || myParticipant.status === 'dead_locked' || myParticipant.rewardClaimed) return;
    setBusy(true);
    try {
      const pool = eventDoc.specialLootPool?.length ? eventDoc.specialLootPool : WORLD_BOSS_SPECIAL_LOOT;
      const lootDrop = pool[Math.floor(Math.random() * pool.length)];

      const res = applySoloRewardsToCharacter(
        linkedCharacter,
        {
          xp: eventDoc.xpReward,
          goldGears: eventDoc.goldReward,
          itemName: lootDrop,
          allowDuplicateItem: true,
        },
        `4-Hour World Boss Slain: ${eventDoc.villainName}`
      );
      await onSaveCharacter(res.updated);
      await onAwardBpXp(eventDoc.bpXpReward, `World Boss: ${eventDoc.villainName}`);

      await updateDoc(
        doc(db, 'coopWorldEvents', eventId),
        sanitizeForFirestore({
          [`participants.${currentProfile.uid}.rewardClaimed`]: true,
          [`participants.${currentProfile.uid}.claimedLootItem`]: lootDrop,
          log: [
            {
              id: `wbl-claim-${Date.now()}`,
              tone: 'loot',
              text: `${currentProfile.username} claimed Special World Boss Loot: "${lootDrop}" (+${eventDoc.xpReward} XP, +${eventDoc.goldReward} GG)!`,
              timestamp: Date.now(),
            },
            ...(eventDoc.log || []),
          ].slice(0, 40),
          updatedAt: Date.now(),
        })
      );

      onToast(`World Boss Loot Claimed: "${lootDrop}" + ${eventDoc.xpReward} XP + ${eventDoc.goldReward} GG!`);
    } finally {
      setBusy(false);
    }
  };

  const participantsList = Object.values(activeBoss.participants || {}).sort((a, b) => b.damageDealt - a.damageDealt);

  return (
    <div className="space-y-4">
      {/* Top 4-Hour Schedule Banner */}
      <div className="hextech-panel p-4 sm:p-5 border-amber-500/75 bg-gradient-to-br from-[#1f0d0a] via-[#120b1e] to-[#050d1a]">
        <div className="flex flex-col md:flex-row items-center gap-5">
          {/* Villain Portrait Frame */}
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden border-2 border-amber-400 bg-[#040914] shrink-0 shadow-[0_0_32px_rgba(245,158,11,0.35)]">
            {resolvedPortrait ? (
              <img
                src={resolvedPortrait}
                alt={activeBoss.villainName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Skull className="w-12 h-12 text-amber-400" />
              </div>
            )}
            <span className="absolute bottom-1 inset-x-1 text-center text-[9px] font-mono font-bold uppercase bg-black/80 text-amber-300 rounded px-1 py-0.5 truncate">
              {activeBoss.villainThreatTier}
            </span>
          </div>

          <div className="flex-1 min-w-0 space-y-2.5 w-full">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-300 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5" />
                  <span>4-Hour World Mini-Boss Event · Hardcore 1-Attempt Rule</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#fff7e1]">
                  {activeBoss.villainName}{' '}
                  <span className="text-sm font-normal text-amber-300">· {activeBoss.villainTitle}</span>
                </h2>
                <div className="text-xs font-mono text-[#94a3b8]">
                  Region: {activeBoss.villainRegion} · AC {activeBoss.ac} · Special: <strong className="text-rose-300">{activeBoss.specialName}</strong>
                </div>
              </div>

              <div className="px-3.5 py-2 rounded-xl bg-[#050b16] border border-amber-500/60 text-right shrink-0">
                <div className="text-[10px] font-mono uppercase text-[#94a3b8] flex items-center justify-end gap-1">
                  <Clock className="w-3 h-3 text-amber-400" /> Next 4h Boss Cycle
                </div>
                <div className="font-mono text-base font-bold text-[#facc15] tabular-nums">
                  {formatCountdown(remainingMs)}
                </div>
              </div>
            </div>

            {/* Boss HP Bar */}
            <div>
              <div className="flex justify-between text-xs font-mono mb-1">
                <span className={activeBoss.status === 'defeated' ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                  {activeBoss.status === 'defeated' ? 'DEFEATED — CLAIM SPECIAL LOOT' : 'WORLD MINI-BOSS HP'}
                </span>
                <span className="text-white tabular-nums">
                  {activeBoss.hp} / {activeBoss.maxHp} ({bossHpPct}%)
                </span>
              </div>
              <div className="h-3.5 rounded-lg bg-[#010a13] border border-rose-900/70 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-700 via-red-500 to-amber-400 transition-all duration-500"
                  style={{ width: `${bossHpPct}%` }}
                />
              </div>
            </div>

            {/* Special Loot Pool Preview */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
              <span className="text-[#c89b3c] uppercase">Special Drops:</span>
              {activeBoss.specialLootPool.map((loot) => (
                <span key={loot} className="px-2 py-0.5 rounded bg-amber-950/50 border border-amber-500/40 text-amber-200">
                  {loot}
                </span>
              ))}
              <span className="px-2 py-0.5 rounded bg-emerald-950/50 border border-emerald-500/40 text-emerald-300">
                +{activeBoss.xpReward} XP · +{activeBoss.goldReward} GG
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Action / Lockout Panel */}
      {loading ? (
        <div className="hextech-panel p-6 text-center text-xs font-mono text-[#0ac8b9]">
          Synchronizing current 4-hour World Mini-Boss...
        </div>
      ) : isDeadLocked ? (
        <div className="hextech-panel p-6 border-2 border-rose-600/80 bg-[#17070c] text-center space-y-3">
          <Lock className="w-10 h-10 text-rose-400 mx-auto" />
          <h3 className="font-display text-xl font-bold text-rose-100">
            Fallen in Battle — Locked Out Until Next 4-Hour Event
          </h3>
          <p className="text-xs text-rose-200/85 max-w-lg mx-auto leading-relaxed">
            You used your single attempt for this 4-hour World Mini-Boss cycle and were defeated by{' '}
            <strong>{activeBoss.villainName}</strong>. You cannot retry this boss until the next 4-hour Villain rotates in{' '}
            <strong className="text-[#facc15] font-mono">{formatCountdown(remainingMs)}</strong>.
          </p>
        </div>
      ) : activeBoss.status === 'defeated' ? (
        <div className="hextech-panel p-6 border-[#c89b3c] bg-[#0a1426] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Trophy className="w-8 h-8 text-[#facc15] shrink-0" />
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                {activeBoss.villainName} Has Been Vanquished!
              </h3>
              <p className="text-xs text-[#cbd5e1]">
                {myParticipant
                  ? myParticipant.rewardClaimed
                    ? `You claimed "${myParticipant.claimedLootItem}"! Next Villain arrives in ${formatCountdown(remainingMs)}.`
                    : 'You survived the World Boss raid! Claim your Special Boss Loot drop now.'
                  : `This cycle's mini-boss was already slain. Next Villain spawns in ${formatCountdown(remainingMs)}.`}
              </p>
            </div>
          </div>
          {myParticipant && !myParticipant.rewardClaimed && (
            <button
              type="button"
              disabled={busy}
              onClick={handleClaimBossLoot}
              className="hextech-btn-gold px-5 py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
            >
              Claim Special Boss Loot
            </button>
          )}
        </div>
      ) : !isJoinedAlive ? (
        <div className="hextech-panel p-6 border-amber-500/60 bg-[#07101f] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              <span>Hardcore One-Attempt Event Warning</span>
            </div>
            <p className="text-xs text-[#cbd5e1]">
              Enter as <strong className="text-white">{linkedCharacter?.name || currentProfile.characterName}</strong>. If your HP reaches 0 during this fight, you are permanently locked out until the next 4-hour cycle!
            </p>
          </div>
          <button
            type="button"
            disabled={busy || !linkedCharacter}
            onClick={ensureEventExistsAndJoin}
            className="px-5 py-3 rounded-lg bg-gradient-to-r from-rose-800 to-amber-700 hover:from-rose-700 hover:to-amber-600 border border-amber-300 text-xs font-display font-bold uppercase tracking-wider text-white flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Swords className="w-4 h-4" />
            <span>Enter 4-Hour Boss Raid (1 Attempt)</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Live Visual Dice Stage for Boss & Players */}
          <LiveVisualDiceStage
            rolls={activeBoss.diceFeed || []}
            title="Live World Mini-Boss Dice Stage"
            compact
          />

          {/* Player Combat Bar */}
          {myParticipant && (
            <div className="hextech-panel p-4 border-[#0ac8b9]/75 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-bold text-[#f0e6d2]">
                  {myParticipant.characterName} · <span className="text-[#facc15] font-mono">{myParticipant.damageDealt} DMG Dealt</span>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono">
                  <span className="text-emerald-300 flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5" /> {myParticipant.hp}/{myParticipant.maxHp} HP
                  </span>
                  <span className="text-cyan-300 flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5" /> {myParticipant.mana}/{myParticipant.maxMana} MP
                  </span>
                  {myParticipant.shield > 0 && (
                    <span className="text-sky-300">+{myParticipant.shield} Shield</span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleBossCombatTurn('strike')}
                  className="px-4 py-2 rounded-lg bg-rose-900 hover:bg-rose-800 border border-rose-400 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>Strike Boss</span>
                </button>
                <button
                  type="button"
                  disabled={busy || myParticipant.mana < 6}
                  onClick={() => handleBossCombatTurn('spell')}
                  className="px-4 py-2 rounded-lg bg-violet-900 hover:bg-violet-800 border border-violet-400 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Signature Spell (6 MP)</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleBossCombatTurn('guard')}
                  className="px-4 py-2 rounded-lg bg-cyan-950 hover:bg-cyan-900 border border-cyan-400 text-xs font-bold text-cyan-100 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Bastion Guard</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Raid Leaderboard + Combat Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="hextech-panel p-4 space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#c89b3c]">
            Challengers This 4-Hour Cycle ({participantsList.length})
          </div>
          {participantsList.length === 0 ? (
            <p className="text-xs text-[#64748b] italic">Be the first adventurer to challenge {activeBoss.villainName}!</p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {participantsList.map((p) => (
                <div
                  key={p.uid}
                  className="p-2 rounded-lg bg-[#040a14] border border-[#1e3550] flex items-center justify-between text-xs"
                >
                  <div className="truncate">
                    <strong className="text-[#f0e6d2]">{p.characterName}</strong>{' '}
                    <span className="text-[10px] font-mono text-[#94a3b8]">({p.username})</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[10px] shrink-0">
                    <span className="text-[#facc15]">{p.damageDealt} DMG</span>
                    <span
                      className={`px-1.5 py-0.5 rounded font-bold uppercase ${
                        p.status === 'dead_locked'
                          ? 'bg-rose-950 text-rose-300 border border-rose-600/60'
                          : p.status === 'victorious'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/60'
                          : 'bg-cyan-950 text-cyan-300 border border-cyan-500/60'
                      }`}
                    >
                      {p.status === 'dead_locked' ? 'FALLEN (LOCKED)' : p.status === 'victorious' ? 'VICTOR' : `${p.hp}/${p.maxHp} HP`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="hextech-panel p-4 space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#0ac8b9]">
            Live World Boss Raid Feed
          </div>
          <div className="space-y-1 max-h-48 overflow-y-auto text-[11px] font-mono bg-[#030812] border border-[#1e3550] rounded-lg p-2.5">
            {(activeBoss.log || []).slice(0, 15).map((entry) => (
              <div
                key={entry.id}
                className={
                  entry.tone === 'death'
                    ? 'text-rose-400 font-bold'
                    : entry.tone === 'loot'
                    ? 'text-[#facc15] font-bold'
                    : entry.tone === 'boss'
                    ? 'text-amber-300'
                    : 'text-[#cbd5e1]'
                }
              >
                • {entry.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
