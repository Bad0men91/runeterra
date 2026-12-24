import React, { useMemo, useState } from 'react';
import {
  Character,
  SoloAssetRecord,
  SoloNpcDocument,
  SoloRegionId,
  SoloStoryProgress,
} from '../../types';
import { GENERATED_ART } from '../../data/visualAssets';
import { SOLO_NPCS } from '../../data/soloStoryData';
import {
  SOLO_TAVERN_BANTER,
  TavernBanterOption,
  buildDynamicTavernRumors,
  getNpcBondTier,
} from '../../data/soloOpenWorldData';
import { applyEternalDeltas } from '../../data/campaignSystemsData';
import { computeCharacterGearStats } from '../../utils/equipmentStats';
import {
  Flame,
  Heart,
  Sparkles,
  Dices,
  MessageSquare,
  Coins,
  Compass,
  RefreshCw,
  Users,
  Beer,
  CheckCircle2,
} from 'lucide-react';

interface SoloTavernViewProps {
  character: Character;
  progress: SoloStoryProgress;
  mergedNpcs: Record<string, SoloNpcDocument>;
  soloAssets: Record<string, SoloAssetRecord>;
  onSaveCharacter: (char: Character) => Promise<void>;
  onUpdateProgress: (next: SoloStoryProgress) => Promise<void>;
  onAwardBpXp: (amount: number, source: string) => Promise<void>;
  onToast: (msg: string) => void;
  onJumpToRegion: (regionId: SoloRegionId) => void;
}

export const SoloTavernView: React.FC<SoloTavernViewProps> = ({
  character,
  progress,
  mergedNpcs,
  soloAssets,
  onSaveCharacter,
  onUpdateProgress,
  onAwardBpXp,
  onToast,
  onJumpToRegion,
}) => {
  const gear = computeCharacterGearStats(character);
  const [rumorIdx, setRumorIdx] = useState(0);
  const [wagerAmount, setWagerAmount] = useState(10);
  const [wagerCall, setWagerCall] = useState<'high' | 'low' | 'seven'>('high');
  const [diceResult, setDiceResult] = useState<{
    d1: number;
    d2: number;
    sum: number;
    won: boolean;
    payout: number;
    note: string;
  } | null>(null);
  const [isRolling, setIsRolling] = useState(false);

  // Companion Hearth Banter state
  const banterNpcIds = useMemo(() => Object.keys(SOLO_TAVERN_BANTER), []);
  const [selectedBanterNpcId, setSelectedBanterNpcId] = useState<string>(banterNpcIds[0] || 'courier_nyx');
  const [banterReply, setBanterReply] = useState<{ npcId: string; text: string; delta: number } | null>(null);

  const dynamicRumors = useMemo(() => buildDynamicTavernRumors(progress), [progress]);
  const tavernBg = soloAssets['bg:tavern']?.dataUrl || GENERATED_ART.soloTavernHearth;
  const activeRumor = dynamicRumors[rumorIdx % dynamicRumors.length] || dynamicRumors[0];
  const rumorNpcDoc = mergedNpcs[activeRumor.npcId] || mergedNpcs.barkeep_grimm;
  const fallbackRumorNpc = SOLO_NPCS[activeRumor.npcId] || SOLO_NPCS.barkeep_grimm;
  const npcPortrait = rumorNpcDoc?.portraitUrl || fallbackRumorNpc.defaultPortrait;
  const npcName = rumorNpcDoc?.name || fallbackRumorNpc.name;
  const npcTitle = rumorNpcDoc?.title || fallbackRumorNpc.title;
  const npcAccent = rumorNpcDoc?.accentHex || fallbackRumorNpc.accentHex;
  const npcSigil = rumorNpcDoc?.sigil || fallbackRumorNpc.sigil;

  const gold = character.wallet?.goldGears || 0;

  const handleQuickRest = async () => {
    const healHp = Math.min(
      gear.effectiveMaxHp,
      (character.hp || 0) + Math.max(8, Math.round(gear.effectiveMaxHp * 0.45))
    );
    const healMana = Math.min(
      gear.effectiveMaxMana,
      (character.mana || 0) + Math.max(6, Math.round(gear.effectiveMaxMana * 0.5))
    );
    await onSaveCharacter({
      ...character,
      hp: healHp,
      mana: healMana,
      updatedAt: new Date().toISOString(),
    });
    onToast(
      `${character.name} caught their breath by the hearth — HP ${healHp}/${gear.effectiveMaxHp}, Mana ${healMana}/${gear.effectiveMaxMana}.`
    );
  };

  const handleFeastAndLongRest = async () => {
    const cost = 10;
    if (gold < cost) {
      onToast('You need 10 Gold Gears for Grimm’s Hearth Feast & Room.');
      return;
    }
    const nextWallet = { ...character.wallet, goldGears: gold - cost };
    const nextLedger = [
      {
        id: `solo-tavern-rest-${Date.now()}`,
        currency: 'goldGears',
        amount: cost,
        direction: 'spend' as const,
        note: '[Solo Tavern] Hearth Feast & Full Rest',
        date: new Date().toISOString().slice(0, 10),
      },
      ...(character.ledger || []),
    ].slice(0, 80);

    const { updatedChar } = applyEternalDeltas(character, { tavernGoldSpent: cost });
    await onSaveCharacter({
      ...character,
      hp: gear.effectiveMaxHp,
      mana: gear.effectiveMaxMana,
      wallet: nextWallet,
      ledger: nextLedger,
      eternals: updatedChar.eternals,
      updatedAt: new Date().toISOString(),
    });
    await onAwardBpXp(15, `Solo Tavern Rest (${character.name})`);
    onToast(`Full Rest complete! HP & Mana fully restored (-10 GG, +15 Battle Pass XP).`);
  };

  const handleRollWager = async () => {
    if (isRolling) return;
    if (wagerAmount <= 0 || gold < wagerAmount) {
      onToast(`Not enough Gold Gears! You currently have ${gold} GG.`);
      return;
    }
    setIsRolling(true);
    setTimeout(async () => {
      const d1 = 1 + Math.floor(Math.random() * 6);
      const d2 = 1 + Math.floor(Math.random() * 6);
      const sum = d1 + d2;
      let won = false;
      let netDelta = -wagerAmount;
      let note = '';

      if (wagerCall === 'seven') {
        won = sum === 7;
        netDelta = won ? wagerAmount * 3 : -wagerAmount;
        note = won
          ? `Lucky Seven! Grimm curses and slides +${wagerAmount * 3} GG across the bar!`
          : `Rolled ${sum}. House takes ${wagerAmount} GG.`;
      } else if (wagerCall === 'high') {
        won = sum >= 8;
        netDelta = won ? wagerAmount : -wagerAmount;
        note = won
          ? `High Roll (${sum})! You win +${wagerAmount} GG!`
          : `Rolled ${sum} (needed 8+). Grimm pockets ${wagerAmount} GG.`;
      } else {
        won = sum <= 6;
        netDelta = won ? wagerAmount : -wagerAmount;
        note = won
          ? `Low Roll (${sum})! You win +${wagerAmount} GG!`
          : `Rolled ${sum} (needed 6 or less). Grimm pockets ${wagerAmount} GG.`;
      }

      const nextGold = Math.max(0, gold + netDelta);
      const nextWallet = { ...character.wallet, goldGears: nextGold };
      const nextLedger = [
        {
          id: `solo-wager-${Date.now()}`,
          currency: 'goldGears',
          amount: Math.abs(netDelta),
          direction: (netDelta >= 0 ? 'earn' : 'spend') as 'earn' | 'spend',
          note: `[Solo Tavern Dice] ${wagerCall.toUpperCase()} call (rolled ${sum})`,
          date: new Date().toISOString().slice(0, 10),
        },
        ...(character.ledger || []),
      ].slice(0, 80);

      const { updatedChar } = applyEternalDeltas(character, {
        tavernGoldSpent: wagerAmount,
      });

      await onSaveCharacter({
        ...character,
        wallet: nextWallet,
        ledger: nextLedger,
        eternals: updatedChar.eternals,
        updatedAt: new Date().toISOString(),
      });

      setDiceResult({ d1, d2, sum, won, payout: netDelta, note });
      setIsRolling(false);
    }, 360);
  };

  const handleCompanionBanter = async (npcId: string, option: TavernBanterOption) => {
    const alreadyChattedKey = `${npcId}:${option.id}`;
    const alreadyDone = (progress.tavernChattedNpcs || []).includes(alreadyChattedKey);

    if (option.costGold && option.costGold > 0 && !alreadyDone) {
      if (gold < option.costGold) {
        onToast(`You need ${option.costGold} GG to buy this round (have ${gold} GG).`);
        return;
      }
      const nextWallet = { ...character.wallet, goldGears: gold - option.costGold };
      const nextLedger = [
        {
          id: `solo-round-${Date.now()}`,
          currency: 'goldGears',
          amount: option.costGold,
          direction: 'spend' as const,
          note: `[Solo Tavern Banter] Bought round for ${mergedNpcs[npcId]?.name || npcId}`,
          date: new Date().toISOString().slice(0, 10),
        },
        ...(character.ledger || []),
      ].slice(0, 80);
      const { updatedChar } = applyEternalDeltas(character, { tavernGoldSpent: option.costGold });
      await onSaveCharacter({
        ...character,
        wallet: nextWallet,
        ledger: nextLedger,
        eternals: updatedChar.eternals,
        updatedAt: new Date().toISOString(),
      });
    }

    const currentTrust = progress.npcTrust?.[npcId] ?? 0;
    const trustGain = alreadyDone ? 0 : option.trustDelta;
    const nextTrustVal = Math.max(-2, Math.min(6, currentTrust + trustGain));

    if (!alreadyDone) {
      const nextTrustMap = { ...(progress.npcTrust || {}), [npcId]: nextTrustVal };
      const nextChatted = Array.from(new Set([...(progress.tavernChattedNpcs || []), alreadyChattedKey]));
      await onUpdateProgress({
        ...progress,
        npcTrust: nextTrustMap,
        tavernChattedNpcs: nextChatted,
        storyLog: [
          {
            id: `log-banter-${Date.now()}`,
            timestamp: new Date().toISOString(),
            regionId: progress.currentRegionId,
            category: 'dialogue' as const,
            text: `${character.name} shared tavern banter with ${mergedNpcs[npcId]?.name || npcId} (+${trustGain} Bond).`,
          },
          ...(progress.storyLog || []),
        ].slice(0, 80),
        updatedAt: new Date().toISOString(),
      });
      await onAwardBpXp(15, `Tavern Bond: ${mergedNpcs[npcId]?.name || npcId}`);
      const newTier = getNpcBondTier(nextTrustVal);
      onToast(
        `Bond with ${mergedNpcs[npcId]?.name || npcId} increased (+${trustGain}) · ${newTier.label}! (+15 BP XP)`
      );
    }

    setBanterReply({ npcId, text: option.reply, delta: trustGain });
  };

  const activeBanter = SOLO_TAVERN_BANTER[selectedBanterNpcId] || SOLO_TAVERN_BANTER.courier_nyx;
  const activeBanterNpc = mergedNpcs[activeBanter.npcId];
  const activeBanterFallback = SOLO_NPCS[activeBanter.npcId];
  const activeBanterTrust = progress.npcTrust?.[activeBanter.npcId] ?? 0;
  const activeBanterTier = getNpcBondTier(activeBanterTrust);

  return (
    <div className="space-y-4">
      {/* Atmospheric Tavern Hero Banner */}
      <div className="relative rounded-xl overflow-hidden border border-[#c89b3c]/55 min-h-[210px] flex items-end shadow-[0_14px_40px_rgba(0,0,0,0.7)]">
        <img
          src={tavernBg}
          alt="The Brass Anchor Tavern"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#030811] via-[#050d1a]/75 to-transparent" />
        <div className="relative z-10 w-full p-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-300 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              Solo Wayfarer’s Hearth
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f0e6d2] mt-1">
              The Brass Anchor Tavern
            </h2>
            <p className="text-xs sm:text-sm text-[#c7d3e3] max-w-xl mt-1">
              Tend your wounds, share drinks with companions to forge Sworn Bonds for the Final Fight, catch live war rumors, or test your luck at Grimm’s dice cup.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleQuickRest}
              className="px-3.5 py-2.5 rounded-lg bg-[#09182b]/95 hover:bg-[#102845] border border-emerald-400/60 text-emerald-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Heart className="w-4 h-4 text-emerald-400" />
              <span>Short Rest (Free)</span>
            </button>
            <button
              type="button"
              onClick={handleFeastAndLongRest}
              className="px-3.5 py-2.5 rounded-lg bg-gradient-to-r from-[#2b1f09] to-[#1a1306] hover:from-[#3d2c0e] hover:to-[#271d0a] border border-[#c89b3c] text-[#facc15] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>Hearth Feast · Full Rest (10 GG)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Live Dynamic Rumors + Dice Wager Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Dynamic War Rumors reacting to Runestones & Side Quests */}
        <div className="lg:col-span-7 bg-[#07111e]/95 border border-[#c89b3c]/50 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#1e3550] pb-2.5">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#c89b3c] flex items-center gap-2">
              <MessageSquare className="w-4 h-4" />
              Live War Rumors &amp; Regional Leads
            </h3>
            <button
              type="button"
              onClick={() => setRumorIdx((i) => (i + 1) % dynamicRumors.length)}
              className="px-2.5 py-1.5 rounded bg-[#0c1c30] hover:bg-[#132c4a] border border-[#1e3550] hover:border-[#0ac8b9]/60 text-xs text-[#0ac8b9] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Next Rumor</span>
            </button>
          </div>

          {/* Framed NPC Portrait Dialogue Box */}
          <div className="flex flex-col sm:flex-row items-start gap-4 bg-[#030912] border border-[#785a28]/60 rounded-xl p-4">
            <div
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border-2 shrink-0 flex items-center justify-center bg-[#091428]"
              style={{ borderColor: npcAccent }}
            >
              {npcPortrait ? (
                <img src={npcPortrait} alt={npcName} className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl">{npcSigil}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-base font-bold text-[#f0e6d2]">{npcName}</span>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#0c1c30] border border-[#1e3550] text-[#0ac8b9]">
                  {npcTitle}
                </span>
                {activeRumor.conditionNote && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/50 text-emerald-200">
                    {activeRumor.conditionNote}
                  </span>
                )}
              </div>
              <div className="text-xs font-semibold text-amber-300 mt-1.5">{activeRumor.headline}</div>
              <p className="text-sm text-[#d6e0ee] leading-relaxed mt-1.5 italic">{activeRumor.quote}</p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-[#7e91ab] tabular-nums">
                  Rumor {(rumorIdx % dynamicRumors.length) + 1} of {dynamicRumors.length}
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToRegion(activeRumor.regionHint)}
                  className="px-3 py-1.5 rounded bg-[#0f223d] hover:bg-[#17355c] border border-[#0ac8b9]/65 text-xs font-semibold text-[#0ac8b9] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Track Lead in Story Map</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Quick Bilgewater Dice Wager Mini-Game */}
        <div className="lg:col-span-5 bg-[#07111e]/95 border border-[#0ac8b9]/45 rounded-xl p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-[#1e3550] pb-2.5">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#0ac8b9] flex items-center gap-2">
              <Dices className="w-4 h-4" />
              Bilgewater Crown-Dice Wager
            </h3>
            <span className="text-xs font-mono font-bold text-[#facc15] flex items-center gap-1 tabular-nums">
              <Coins className="w-3.5 h-3.5" />
              {gold} GG
            </span>
          </div>

          <p className="text-xs text-[#a0b0c8]">
            Roll 2d6 against the house. Pick <strong className="text-white">Low (2–6)</strong> or{' '}
            <strong className="text-white">High (8–12)</strong> for 2x payout, or call{' '}
            <strong className="text-amber-300">Lucky 7</strong> for 4x!
          </p>

          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'low' as const, label: 'LOW (2–6)', mult: 'Win +1x' },
              { id: 'seven' as const, label: 'LUCKY 7', mult: 'Win +3x' },
              { id: 'high' as const, label: 'HIGH (8–12)', mult: 'Win +1x' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setWagerCall(opt.id)}
                className={`p-2.5 rounded-lg border text-center cursor-pointer transition-colors ${
                  wagerCall === opt.id
                    ? 'bg-[#102845] border-[#0ac8b9] text-white'
                    : 'bg-[#040b14] border-[#1e3550] text-[#a0b0c8] hover:border-[#c89b3c]/60'
                }`}
              >
                <div className="text-xs font-bold">{opt.label}</div>
                <div className="text-[10px] font-mono text-amber-300 mt-0.5">{opt.mult}</div>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {[5, 10, 25, 50].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setWagerAmount(amt)}
                className={`flex-1 py-1.5 rounded border text-xs font-mono font-bold cursor-pointer tabular-nums ${
                  wagerAmount === amt
                    ? 'bg-[#c89b3c] text-[#010a13] border-[#facc15]'
                    : 'bg-[#040b14] text-[#f0e6d2] border-[#1e3550] hover:border-[#c89b3c]'
                }`}
              >
                {amt} GG
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRollWager}
            disabled={isRolling || gold < wagerAmount}
            className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#0e3a4a] to-[#0a2636] hover:from-[#124d61] hover:to-[#0d3347] disabled:opacity-45 border border-[#0ac8b9] text-white font-display text-xs font-bold uppercase tracking-wider cursor-pointer flex items-center justify-center gap-2"
          >
            <Dices className={`w-4 h-4 ${isRolling ? 'animate-spin' : ''}`} />
            <span>{isRolling ? 'Rolling Bones...' : `Wager ${wagerAmount} Gold Gears`}</span>
          </button>

          {diceResult && (
            <div
              className={`p-3 rounded-lg border text-xs ${
                diceResult.won
                  ? 'bg-emerald-950/55 border-emerald-400/70 text-emerald-100'
                  : 'bg-rose-950/50 border-rose-500/60 text-rose-100'
              }`}
            >
              <div className="flex items-center justify-between font-mono font-bold mb-1">
                <span>
                  Dice: [{diceResult.d1}] + [{diceResult.d2}] = {diceResult.sum}
                </span>
                <span className="tabular-nums">
                  {diceResult.payout >= 0 ? `+${diceResult.payout} GG` : `${diceResult.payout} GG`}
                </span>
              </div>
              <p>{diceResult.note}</p>
            </div>
          )}
        </div>
      </div>

      {/* COMPANION HEARTH BANTER CORNER (BUILD NPC BONDS IN TAVERN!) */}
      <div className="bg-[#07111e]/95 border border-[#c89b3c]/55 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e3550] pb-2.5">
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-[#facc15] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0ac8b9]" />
              Companion Hearth Banter · Build Bonds &amp; Unlock Sworn Allies
            </h3>
            <p className="text-xs text-[#a0b0c8] mt-0.5">
              Pull up a stool with your companions between chapters. Raising an NPC to <strong className="text-[#facc15]">Sworn Companion (+5 Bond)</strong> guarantees they fight beside you in Chapter 10!
            </p>
          </div>
          <span className="text-xs font-mono text-amber-300 flex items-center gap-1.5">
            <Beer className="w-3.5 h-3.5" />
            {banterNpcIds.length} Companions at the Hearth
          </span>
        </div>

        {/* Companion Selector Strip */}
        <div className="flex flex-wrap gap-2">
          {banterNpcIds.map((npcId) => {
            const npc = mergedNpcs[npcId] || SOLO_NPCS[npcId];
            const trust = progress.npcTrust?.[npcId] ?? 0;
            const tier = getNpcBondTier(trust);
            const active = selectedBanterNpcId === npcId;
            return (
              <button
                key={npcId}
                type="button"
                onClick={() => {
                  setSelectedBanterNpcId(npcId);
                  setBanterReply(null);
                }}
                className={`px-3 py-2 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                  active
                    ? 'bg-[#102845] border-[#facc15] shadow-[0_0_16px_rgba(250,204,21,0.2)]'
                    : 'bg-[#040b14] border-[#1e3550] hover:border-[#c89b3c]/70'
                }`}
              >
                <div
                  className="w-9 h-9 rounded-lg overflow-hidden border bg-[#07111e] shrink-0 flex items-center justify-center"
                  style={{ borderColor: npc?.accentHex || '#c89b3c' }}
                >
                  {mergedNpcs[npcId]?.portraitUrl ? (
                    <img
                      src={mergedNpcs[npcId].portraitUrl}
                      alt={npc?.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-lg">{npc?.sigil || '⭐'}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#f0e6d2] truncate max-w-[130px]">{npc?.name}</div>
                  <div className={`text-[10px] font-mono ${tier.colorClass}`}>
                    {tier.label} ({trust >= 0 ? `+${trust}` : trust})
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Companion Conversation Stage */}
        <div className="bg-[#030912] border border-[#785a28]/65 rounded-xl p-4 space-y-4">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            <div className="flex sm:flex-col items-center gap-3 sm:gap-2 shrink-0">
              <div
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border-2 bg-[#071324] flex items-center justify-center"
                style={{ borderColor: activeBanterNpc?.accentHex || activeBanterFallback?.accentHex || '#c89b3c' }}
              >
                {activeBanterNpc?.portraitUrl || activeBanterFallback?.defaultPortrait ? (
                  <img
                    src={activeBanterNpc?.portraitUrl || activeBanterFallback?.defaultPortrait}
                    alt={activeBanterNpc?.name || activeBanterFallback?.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-4xl">{activeBanterNpc?.sigil || activeBanterFallback?.sigil}</span>
                )}
              </div>
              <div className="w-28 space-y-1">
                <div className={`text-[10px] font-mono font-bold text-center ${activeBanterTier.colorClass}`}>
                  {activeBanterTier.label}
                </div>
                <div className="h-1.5 rounded-full bg-[#07111e] overflow-hidden border border-[#1e3550]">
                  <div
                    className="h-full bg-gradient-to-r from-[#0ac8b9] to-[#facc15] transition-all duration-300"
                    style={{ width: `${activeBanterTier.barPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-display text-base font-bold text-[#facc15]">
                    {activeBanterNpc?.name || activeBanterFallback?.name}
                  </h4>
                  <div className="text-[11px] font-mono text-[#7e91ab]">{activeBanter.secretNote}</div>
                </div>
              </div>

              <p className="text-sm text-[#e2eaf5] leading-relaxed">
                {banterReply && banterReply.npcId === activeBanter.npcId ? banterReply.text : activeBanter.greeting}
              </p>

              {banterReply && banterReply.npcId === activeBanter.npcId && banterReply.delta > 0 && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-950/80 border border-emerald-400/60 text-xs font-mono text-emerald-200">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Bond Increased +{banterReply.delta} · Saved to Firestore!</span>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2 border-t border-[#1e3550]">
            {activeBanter.options.map((opt) => {
              const doneKey = `${activeBanter.npcId}:${opt.id}`;
              const isDone = (progress.tavernChattedNpcs || []).includes(doneKey);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleCompanionBanter(activeBanter.npcId, opt)}
                  className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                    isDone
                      ? 'bg-[#071522] border-emerald-500/45 text-[#c7d3e3]'
                      : opt.tone === 'drink'
                        ? 'bg-gradient-to-r from-[#2b1f09] to-[#191206] hover:from-[#3d2d0d] hover:to-[#261b09] border-[#c89b3c] text-[#f0e6d2]'
                        : opt.tone === 'joke'
                          ? 'bg-gradient-to-r from-[#102642] to-[#08172b] hover:from-[#163459] hover:to-[#0d223f] border-[#0ac8b9]/70 text-white'
                          : 'bg-gradient-to-r from-[#1f1333] to-[#100a1c] hover:from-[#2d1b4a] hover:to-[#190f2b] border-purple-400/70 text-purple-50'
                  }`}
                >
                  <div className="text-xs font-semibold leading-snug">{opt.label}</div>
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-[#facc15]">
                      {isDone ? (
                        <span className="text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Shared (Replay)
                        </span>
                      ) : (
                        `+${opt.trustDelta} Bond`
                      )}
                    </span>
                    {opt.costGold && !isDone ? (
                      <span className="text-amber-300">{opt.costGold} GG</span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
