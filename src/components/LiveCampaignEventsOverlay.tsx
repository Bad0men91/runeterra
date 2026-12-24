import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Dices,
  Flame,
  Gavel,
  KeyRound,
  Shield,
  Skull,
  Sparkles,
  X,
} from 'lucide-react';
import { useCampaign } from '../context/CampaignContext';
import { ActiveRunePuzzle, Character, SentientWeaponWhisperResolution } from '../types';
import { HextechPuzzleModal } from './HextechPuzzleModal';
import {
  getCorruptionTier,
  getDefaultCorruption,
  rollCorruptionBacklash,
} from '../data/campaignSystemsData';

export const LiveCampaignEventsOverlay: React.FC = () => {
  const {
    campaign,
    saveCampaign,
    characters,
    saveCharacter,
    activeSection,
    setActiveSection,
    awardBattlePassXp,
    showToast,
    triggerBurst,
  } = useCampaign();

  // Track dismissed/minimized event IDs locally so players are never trapped
  const [puzzleMinimizedId, setPuzzleMinimizedId] = useState<string | null>(null);
  const [whisperDismissedId, setWhisperDismissedId] = useState<string | null>(null);
  const [whisperCharId, setWhisperCharId] = useState<string>('');
  const [whisperResultText, setWhisperResultText] = useState<string | null>(null);
  const [auctionClockNow, setAuctionClockNow] = useState<number>(Date.now());

  const activePuzzle = campaign.activePuzzle && campaign.activePuzzle.status === 'active'
    ? campaign.activePuzzle
    : null;

  const activeWhisper = campaign.activeWeaponWhisper && campaign.activeWeaponWhisper.status === 'active'
    ? campaign.activeWeaponWhisper
    : null;

  const liveAuction = campaign.blackMarketAuction && campaign.blackMarketAuction.status === 'live'
    ? campaign.blackMarketAuction
    : null;

  useEffect(() => {
    if (!liveAuction) return;
    const t = setInterval(() => setAuctionClockNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [liveAuction]);

  useEffect(() => {
    if (activeWhisper) {
      setWhisperResultText(null);
      if (activeWhisper.targetCharacterId !== 'all') {
        setWhisperCharId(activeWhisper.targetCharacterId);
      } else if (characters[0]) {
        setWhisperCharId(characters[0].id);
      }
    }
  }, [activeWhisper?.id, activeWhisper?.targetCharacterId, characters]);

  // Compute maximum active party corruption to drive non-blocking screen-edge Shimmer/Void static
  const maxPartyCorruption = useMemo((): {
    level: number;
    source: 'shimmer' | 'void' | 'darkin';
    tier: ReturnType<typeof getCorruptionTier>;
  } => {
    let maxLevel = 0;
    let source: 'shimmer' | 'void' | 'darkin' = 'shimmer';
    (characters || []).forEach((c) => {
      const lvl = c.corruption?.level || 0;
      if (lvl > maxLevel) {
        maxLevel = lvl;
        source = c.corruption?.source || 'shimmer';
      }
    });
    return { level: maxLevel, source, tier: getCorruptionTier(maxLevel) };
  }, [characters]);

  const handlePuzzleSolved = async (solver: Character | null, puzzle: ActiveRunePuzzle) => {
    const solvedPuzzle: ActiveRunePuzzle = {
      ...puzzle,
      status: 'solved',
      solvedByCharId: solver?.id,
      solvedByName: solver?.name || 'The Party',
      solvedAt: new Date().toISOString(),
    };

    if (solver && puzzle.rewardGold && puzzle.rewardGold > 0) {
      const updatedWallet = {
        ...solver.wallet,
        goldGears: (solver.wallet?.goldGears || 0) + puzzle.rewardGold,
      };
      const ledgerEntry = {
        id: `puz-${Date.now()}`,
        currency: 'goldGears',
        amount: puzzle.rewardGold,
        direction: 'earn' as const,
        note: `Cracked ${puzzle.title}`,
        date: new Date().toISOString().slice(0, 10),
      };
      await saveCharacter({
        ...solver,
        wallet: updatedWallet,
        ledger: [ledgerEntry, ...(solver.ledger || [])].slice(0, 80),
      });
    }

    await saveCampaign({
      activePuzzle: null,
      puzzleHistory: [solvedPuzzle, ...(campaign.puzzleHistory || [])].slice(0, 25),
    });

    showToast(`Vault unsealed by ${solver?.name || 'the party'}!`);
  };

  const handleResolveWhisper = async (mode: 'willpower' | 'obey', e?: React.MouseEvent) => {
    if (!activeWhisper) return;
    const targetChar =
      characters.find((c) => c.id === whisperCharId) ||
      characters.find((c) => c.id === activeWhisper.targetCharacterId) ||
      characters[0];

    let outcome: SentientWeaponWhisperResolution['outcome'] = 'obeyed';
    let rollVal: number | undefined;
    let totalVal: number | undefined;

    if (mode === 'willpower') {
      const wisScore = Number(targetChar?.stats?.wis ?? 10);
      const wisMod = Math.floor((wisScore - 10) / 2);
      const d20 = Math.floor(Math.random() * 20) + 1;
      const total = d20 + wisMod;
      rollVal = d20;
      totalVal = total;
      const passed = d20 === 20 || (d20 !== 1 && total >= activeWhisper.willpowerDc);
      outcome = passed ? 'resisted' : 'failed';

      if (passed) {
        setWhisperResultText(
          `Willpower Held! Rolled d20 (${d20}) ${wisMod >= 0 ? `+ ${wisMod}` : `- ${Math.abs(wisMod)}`} = ${total} vs DC ${activeWhisper.willpowerDc}. You silence ${activeWhisper.weaponName}.`
        );
        if (e) triggerBurst(e.clientX, e.clientY, { count: 14, spread: 40, colors: ['#0ac8b9', '#f0e6d2'] });
      } else {
        const gain = activeWhisper.corruptionOnFail || 15;
        let backlashText = '';
        if (targetChar) {
          const prevCorr = targetChar.corruption || getDefaultCorruption();
          const nextLvl = Math.min(100, prevCorr.level + gain);
          const source =
            activeWhisper.entityArchetype === 'darkin'
              ? 'darkin'
              : activeWhisper.entityArchetype === 'void_artifact'
                ? 'void'
                : 'shimmer';
          let lastBacklash = prevCorr.lastBacklash;
          let backlashCount = prevCorr.backlashCount || 0;
          if (nextLvl >= 50) {
            const bl = rollCorruptionBacklash(source);
            lastBacklash = `${bl.title}: ${bl.effect}`;
            backlashCount += 1;
            backlashText = ` Backlash triggered: ${bl.title}!`;
          }
          await saveCharacter({
            ...targetChar,
            corruption: {
              ...prevCorr,
              level: nextLvl,
              source,
              freeCastAvailable: nextLvl >= 50 ? true : prevCorr.freeCastAvailable,
              lastBacklash,
              backlashCount,
              updatedAt: new Date().toISOString(),
            },
          });
        }
        setWhisperResultText(
          `Willpower Shattered! Rolled d20 (${d20}) ${wisMod >= 0 ? `+ ${wisMod}` : `- ${Math.abs(wisMod)}`} = ${total} vs DC ${activeWhisper.willpowerDc}. +${gain}% Corruption.${backlashText}`
        );
      }
    } else {
      // Obey the weapon -> gain +15 Corruption & Free Cast / dark boon
      const gain = Math.max(10, activeWhisper.corruptionOnFail || 15);
      if (targetChar) {
        const prevCorr = targetChar.corruption || getDefaultCorruption();
        const nextLvl = Math.min(100, prevCorr.level + gain);
        const source =
          activeWhisper.entityArchetype === 'darkin'
            ? 'darkin'
            : activeWhisper.entityArchetype === 'void_artifact'
              ? 'void'
              : 'shimmer';
        await saveCharacter({
          ...targetChar,
          corruption: {
            ...prevCorr,
            level: nextLvl,
            source,
            freeCastAvailable: true,
            updatedAt: new Date().toISOString(),
          },
        });
      }
      setWhisperResultText(
        `You yield to ${activeWhisper.weaponName}’s whisper (+${gain}% Corruption, Free Cast primed).`
      );
    }

    const resolution: SentientWeaponWhisperResolution = {
      characterId: targetChar?.id || 'party',
      characterName: targetChar?.name || 'Adventurer',
      outcome,
      roll: rollVal,
      total: totalVal,
      resolvedAt: new Date().toISOString(),
    };

    const updatedWhisper = {
      ...activeWhisper,
      resolutions: [resolution, ...(activeWhisper.resolutions || [])],
      status: activeWhisper.targetCharacterId === 'all' ? ('active' as const) : ('resolved' as const),
    };

    const nextLog = [updatedWhisper, ...(campaign.weaponWhisperLog || []).filter((w) => w.id !== updatedWhisper.id)].slice(0, 30);

    await saveCampaign({
      activeWeaponWhisper: updatedWhisper.status === 'resolved' ? null : updatedWhisper,
      weaponWhisperLog: nextLog,
    });
  };

  const auctionSecsLeft = liveAuction
    ? Math.max(0, Math.ceil((liveAuction.endsAtTimestamp - auctionClockNow) / 1000))
    : 0;

  return (
    <>
      {/* 1. SCREEN-EDGE SHIMMER / VOID / DARKIN STATIC OVERLAY (Non-blocking) */}
      {maxPartyCorruption.tier.screenStaticIntensity !== 'none' && (
        <div
          className="fixed inset-0 pointer-events-none z-[35] overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="absolute inset-0 corruption-static-edge"
            style={{
              boxShadow:
                maxPartyCorruption.source === 'darkin'
                  ? `inset 0 0 ${maxPartyCorruption.level >= 75 ? '95px' : '55px'} rgba(220, 38, 38, ${maxPartyCorruption.level >= 75 ? '0.42' : '0.22'})`
                  : maxPartyCorruption.source === 'void'
                    ? `inset 0 0 ${maxPartyCorruption.level >= 75 ? '95px' : '55px'} rgba(168, 85, 247, ${maxPartyCorruption.level >= 75 ? '0.45' : '0.24'})`
                    : `inset 0 0 ${maxPartyCorruption.level >= 75 ? '95px' : '55px'} rgba(217, 70, 239, ${maxPartyCorruption.level >= 75 ? '0.42' : '0.22'})`,
              backgroundImage:
                maxPartyCorruption.level >= 75
                  ? 'repeating-linear-gradient(0deg, rgba(217,70,239,0.03) 0px, rgba(217,70,239,0.03) 1px, transparent 1px, transparent 4px)'
                  : undefined,
            }}
          />
        </div>
      )}

      {/* 2. DM-TRIGGERED LIVE HEXTECH PUZZLE MODAL */}
      {activePuzzle && puzzleMinimizedId !== activePuzzle.id && (
        <HextechPuzzleModal
          puzzle={activePuzzle}
          characters={characters}
          onClose={() => setPuzzleMinimizedId(activePuzzle.id)}
          onSolved={handlePuzzleSolved}
        />
      )}

      {/* 3. DM-PUSHED SENTIENT WEAPON & DARKIN WHISPER OVERLAY */}
      {activeWhisper && whisperDismissedId !== activeWhisper.id &&
        createPortal(
          <div
            className="fixed inset-0 z-[96] bg-[#040208]/82 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Sentient Weapon Whisper"
          >
            <div
              className={`max-w-lg w-full rounded-lg overflow-hidden border shadow-2xl ${
                activeWhisper.entityArchetype === 'darkin'
                  ? 'bg-gradient-to-b from-[#1e070c] via-[#100408] to-[#070204] border-red-600/80 shadow-[0_0_60px_rgba(220,38,38,0.35)]'
                  : activeWhisper.entityArchetype === 'void_artifact'
                    ? 'bg-gradient-to-b from-[#1a0a2e] via-[#0e0619] to-[#05020a] border-purple-500/80 shadow-[0_0_60px_rgba(168,85,247,0.35)]'
                    : activeWhisper.entityArchetype === 'hextech_relic'
                      ? 'bg-gradient-to-b from-[#071f2c] via-[#061322] to-[#010a13] border-[#0ac8b9]/80 shadow-[0_0_60px_rgba(10,200,185,0.3)]'
                      : 'bg-gradient-to-b from-[#061c1d] via-[#041114] to-[#01090b] border-emerald-500/75 shadow-[0_0_60px_rgba(16,185,129,0.28)]'
              }`}
            >
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-widest text-rose-300/90 flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5" />
                      <span>Sentient Relic Whisper · {activeWhisper.targetCharacterName}</span>
                    </div>
                    <h3 className="font-display font-bold text-xl text-[#f0e6d2] mt-1">
                      {activeWhisper.weaponName}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWhisperDismissedId(activeWhisper.id)}
                    className="p-1.5 rounded bg-black/50 border border-white/15 hover:border-white/40 text-slate-300 hover:text-white cursor-pointer"
                    aria-label="Dismiss whisper"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <blockquote className="p-4 rounded bg-black/45 border border-white/10 font-display italic text-base sm:text-lg text-[#f0e6d2] leading-relaxed">
                  {activeWhisper.quote}
                </blockquote>

                {activeWhisper.demand && (
                  <div className="p-3 rounded bg-black/35 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold">Weapon Demand: </span>
                      {activeWhisper.demand}
                    </div>
                  </div>
                )}

                {characters.length > 0 && (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <label htmlFor="whisper-char-sel" className="text-[#a0b0c8]">
                      Responding Champion:
                    </label>
                    <select
                      id="whisper-char-sel"
                      value={whisperCharId}
                      onChange={(e) => setWhisperCharId(e.target.value)}
                      className="bg-black/60 border border-white/20 rounded px-2.5 py-1.5 text-xs text-[#f0e6d2]"
                    >
                      {characters.map((c) => {
                        const wisMod = Math.floor(((c.stats?.wis ?? 10) - 10) / 2);
                        return (
                          <option key={c.id} value={c.id}>
                            {c.name} (WIS {wisMod >= 0 ? `+${wisMod}` : wisMod})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                {whisperResultText ? (
                  <div className="p-3.5 rounded bg-black/60 border border-[#c89b3c]/70 text-xs text-[#f0e6d2] space-y-2.5">
                    <p className="leading-relaxed">{whisperResultText}</p>
                    <button
                      type="button"
                      onClick={() => setWhisperDismissedId(activeWhisper.id)}
                      className="w-full py-2 rounded bg-[#c89b3c] hover:bg-[#dfb250] text-[#010a13] font-bold text-xs cursor-pointer"
                    >
                      Close Transmission
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    {activeWhisper.requiresWillpowerCheck && (
                      <button
                        type="button"
                        onClick={(e) => handleResolveWhisper('willpower', e)}
                        className="flex-1 py-2.5 px-4 rounded bg-[#0f223d] hover:bg-[#17355e] border border-[#0ac8b9] text-[#7ef9ee] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Dices className="w-4 h-4" />
                        <span>Roll Willpower Save (DC {activeWhisper.willpowerDc})</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleResolveWhisper('obey', e)}
                      className="flex-1 py-2.5 px-4 rounded bg-rose-950 hover:bg-rose-900 border border-rose-500/80 text-rose-100 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Skull className="w-4 h-4" />
                      <span>Yield to Whisper (+{activeWhisper.corruptionOnFail || 15}% Corruption)</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 4. COMPACT FLOATING LIVE-EVENT STACK (Bottom-Left) for minimized Puzzles / Live Auctions */}
      {( (activePuzzle && puzzleMinimizedId === activePuzzle.id) || (liveAuction && activeSection !== 'blackmarket') ) && (
        <div className="fixed bottom-16 md:bottom-5 left-3 sm:left-5 z-40 flex flex-col gap-2 max-w-[320px]">
          {activePuzzle && puzzleMinimizedId === activePuzzle.id && (
            <button
              type="button"
              onClick={() => setPuzzleMinimizedId(null)}
              className="hextech-panel px-3.5 py-2.5 border-[#0ac8b9] text-left flex items-center gap-2.5 hover:bg-[#0f223d] transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-[#0ac8b9] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#f0e6d2] truncate">
                  Active Vault Puzzle: {activePuzzle.title}
                </div>
                <div className="text-[11px] text-[#0ac8b9]">Click to resume lockpicking</div>
              </div>
            </button>
          )}

          {liveAuction && activeSection !== 'blackmarket' && (
            <button
              type="button"
              onClick={() => setActiveSection('blackmarket')}
              className="hextech-panel px-3.5 py-2.5 border-[#c89b3c] text-left flex items-center gap-2.5 hover:bg-[#1b1407] transition-colors cursor-pointer"
            >
              <Gavel className="w-4 h-4 text-[#facc15] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#facc15] truncate">
                  Black Market Live: {liveAuction.itemName}
                </div>
                <div className="text-[11px] font-mono text-[#f0e6d2] tabular-nums">
                  {liveAuction.currentBid} {liveAuction.currency === 'goldGears' ? 'GG' : 'SS'} · {Math.floor(auctionSecsLeft / 60)}:{String(auctionSecsLeft % 60).padStart(2, '0')} left
                </div>
              </div>
            </button>
          )}
        </div>
      )}
    </>
  );
};
