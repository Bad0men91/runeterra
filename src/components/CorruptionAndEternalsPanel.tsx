import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Flame,
  Plus,
  RefreshCw,
  Shield,
  Skull,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Character, CorruptionState, EternalMilestoneCallout } from '../types';
import {
  ETERNAL_DEFINITIONS,
  applyEternalDeltas,
  getCorruptionTier,
  getDefaultCorruption,
  getDefaultEternals,
  getEternalProgress,
  rollCorruptionBacklash,
} from '../data/campaignSystemsData';

// ============================================================================
// 1. SHIMMER & VOID CORRUPTION METER PANEL (Character Sheet)
// ============================================================================

interface ShimmerVoidCorruptionPanelProps {
  character: Character;
  onUpdateCharacter: (next: Character) => void;
  onNotify?: (msg: string) => void;
}

export const ShimmerVoidCorruptionPanel: React.FC<ShimmerVoidCorruptionPanelProps> = ({
  character,
  onUpdateCharacter,
  onNotify,
}) => {
  const corr: CorruptionState = character.corruption || getDefaultCorruption();
  const tier = getCorruptionTier(corr.level);
  const [recentRollText, setRecentRollText] = useState<string | null>(corr.lastBacklash || null);

  const applyCorruptionChange = (delta: number, sourceOverride?: CorruptionState['source']) => {
    const prevLevel = corr.level || 0;
    const nextLevel = Math.max(0, Math.min(100, prevLevel + delta));
    const source = sourceOverride || corr.source || 'shimmer';
    const nextTier = getCorruptionTier(nextLevel);

    // Crossing upward over 50%, 75%, or 95% automatically rolls the Corruption Backlash Table
    const crossedThreshold =
      delta > 0 &&
      ((prevLevel < 50 && nextLevel >= 50) ||
        (prevLevel < 75 && nextLevel >= 75) ||
        (prevLevel < 95 && nextLevel >= 95) ||
        nextLevel === 100);

    let lastBacklash = corr.lastBacklash;
    let backlashCount = corr.backlashCount || 0;
    let nextHp = character.hp;
    let nextMana = character.mana;

    if (crossedThreshold) {
      const bl = rollCorruptionBacklash(source);
      lastBacklash = `${bl.title}: ${bl.effect}`;
      backlashCount += 1;
      setRecentRollText(lastBacklash);
      if (bl.selfDamage) nextHp = Math.max(1, character.hp - bl.selfDamage);
      if (bl.manaDrain) nextMana = Math.max(0, character.mana - bl.manaDrain);
      onNotify?.(`Corruption Threshold Crossed! Backlash: ${bl.title}`);
    } else if (delta < 0) {
      onNotify?.(`Corruption purged to ${nextLevel}% (${nextTier.tierName}).`);
    } else {
      onNotify?.(`Corruption surged to ${nextLevel}% (${nextTier.tierName}).`);
    }

    onUpdateCharacter({
      ...character,
      hp: nextHp,
      mana: nextMana,
      corruption: {
        level: nextLevel,
        source,
        freeCastAvailable: nextLevel >= 50 ? true : false,
        lastBacklash,
        backlashCount,
        updatedAt: new Date().toISOString(),
      },
    });
  };

  const handleManualBacklashRoll = () => {
    const bl = rollCorruptionBacklash(corr.source || 'shimmer');
    const summary = `${bl.title}: ${bl.effect}`;
    setRecentRollText(summary);
    onUpdateCharacter({
      ...character,
      hp: bl.selfDamage ? Math.max(1, character.hp - bl.selfDamage) : character.hp,
      mana: bl.manaDrain ? Math.max(0, character.mana - bl.manaDrain) : character.mana,
      corruption: {
        ...corr,
        lastBacklash: summary,
        backlashCount: (corr.backlashCount || 0) + 1,
        updatedAt: new Date().toISOString(),
      },
    });
    onNotify?.(`Backlash Rolled: ${bl.title}`);
  };

  return (
    <div className="p-4 rounded-lg bg-gradient-to-br from-[#160a24] via-[#0c0a1a] to-[#091428] border border-fuchsia-500/45 space-y-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-[11px] font-mono text-fuchsia-300 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5" />
            <span>Forbidden Temptation Meter</span>
          </div>
          <h4 className="font-display font-bold text-base text-[#f0e6d2] mt-0.5">
            Shimmer &amp; Void Corruption
          </h4>
        </div>

        <div className="flex items-center gap-1.5">
          {(['shimmer', 'void', 'darkin'] as const).map((src) => (
            <button
              key={src}
              type="button"
              onClick={() =>
                onUpdateCharacter({
                  ...character,
                  corruption: { ...corr, source: src, updatedAt: new Date().toISOString() },
                })
              }
              className={`px-2.5 py-1 rounded text-[11px] font-semibold capitalize border transition-colors cursor-pointer ${
                corr.source === src
                  ? src === 'darkin'
                    ? 'bg-red-950 border-red-500 text-red-200'
                    : src === 'void'
                      ? 'bg-purple-950 border-purple-400 text-purple-200'
                      : 'bg-fuchsia-950 border-fuchsia-400 text-fuchsia-200'
                  : 'bg-[#091428] border-[#1e3550] text-[#a0b0c8] hover:text-white'
              }`}
            >
              {src}
            </button>
          ))}
        </div>
      </div>

      {/* Meter Bar with 25/50/75/95 Threshold Notches */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
          <span className={`font-bold ${tier.textColor}`}>
            {tier.tierName} ({corr.level}%)
          </span>
          <span className="text-[#a0b0c8]">
            {tier.bonusDamageDice ? `Bonus: +${tier.bonusDamageDice}` : 'No Bonus'}
            {corr.freeCastAvailable && ' · Free Cast Ready'}
          </span>
        </div>

        <div className="relative h-3.5 rounded bg-[#010a13] border border-fuchsia-900/70 overflow-hidden">
          <div
            className={`h-full bg-gradient-to-r ${tier.barGradient} transition-all duration-300`}
            style={{ width: `${corr.level}%` }}
          />
          {[25, 50, 75, 95].map((mark) => (
            <div
              key={mark}
              className="absolute top-0 bottom-0 w-px bg-white/35"
              style={{ left: `${mark}%` }}
              title={`Threshold ${mark}%`}
            />
          ))}
        </div>

        <p className="text-xs text-[#c7d0e2]">{tier.summary}</p>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => applyCorruptionChange(15)}
          className="px-3 py-1.5 rounded bg-fuchsia-950/90 hover:bg-fuchsia-900 border border-fuchsia-500/70 text-fuchsia-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Channel Forbidden Power (+15%)</span>
        </button>
        <button
          type="button"
          onClick={() => applyCorruptionChange(25)}
          className="px-3 py-1.5 rounded bg-rose-950/90 hover:bg-rose-900 border border-rose-500/70 text-rose-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Skull className="w-3.5 h-3.5" />
          <span>Overdrive Surge (+25%)</span>
        </button>
        <button
          type="button"
          onClick={() => applyCorruptionChange(-20)}
          disabled={corr.level <= 0}
          className="px-3 py-1.5 rounded bg-[#091428] hover:bg-[#112544] border border-[#0ac8b9]/60 text-[#7ef9ee] text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Purge (-20%)</span>
        </button>
        <button
          type="button"
          onClick={handleManualBacklashRoll}
          className="px-3 py-1.5 rounded bg-[#010a13] hover:bg-[#1a1224] border border-amber-500/60 text-amber-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Roll Backlash</span>
        </button>
      </div>

      {recentRollText && (
        <div className="p-2.5 rounded bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200">
          <span className="font-semibold text-rose-300">Latest Backlash: </span>
          {recentRollText}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. CHARACTER "ETERNALS" LIFETIME TRACKERS PANEL
// ============================================================================

interface CharacterEternalsPanelProps {
  character: Character;
  onUpdateCharacter: (next: Character) => void;
  onMilestoneCallouts?: (callouts: EternalMilestoneCallout[]) => void;
}

export const CharacterEternalsPanel: React.FC<CharacterEternalsPanelProps> = ({
  character,
  onUpdateCharacter,
  onMilestoneCallouts,
}) => {
  const eternals = { ...getDefaultEternals(), ...(character.eternals || {}) };

  const totalMilestonesPassed = ETERNAL_DEFINITIONS.reduce((acc, def) => {
    const p = getEternalProgress(def, eternals[def.key]);
    return acc + p.passedCount;
  }, 0);

  const handleManualIncrement = (
    key: keyof Omit<typeof eternals, 'milestonesReached'>,
    amount: number
  ) => {
    const deltaObj: any = {};
    if (key === 'biggestOverkill') {
      deltaObj.biggestOverkill = (eternals.biggestOverkill || 0) + amount;
    } else {
      deltaObj[key] = amount;
    }
    const { updatedChar, callouts } = applyEternalDeltas(character, deltaObj);
    onUpdateCharacter(updatedChar);
    if (callouts.length > 0) {
      onMilestoneCallouts?.(callouts);
    }
  };

  return (
    <div className="p-4 sm:p-5 rounded-lg bg-[#091428]/95 border border-[#c89b3c]/55 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1e3550]">
        <div>
          <div className="text-[11px] font-mono text-[#0ac8b9]">
            Eternals Series I · Lifetime Career Statues
          </div>
          <h4 className="font-display font-bold text-base sm:text-lg text-[#f0e6d2] mt-0.5">
            Champion Eternals ({totalMilestonesPassed} Milestones Reached)
          </h4>
        </div>
        <div className="text-xs text-[#a0b0c8]">
          Auto-tracked in Battle Arena &amp; Bilgewater Tavern · Manual +log supported
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {ETERNAL_DEFINITIONS.map((def) => {
          const val = Number(eternals[def.key] || 0);
          const prog = getEternalProgress(def, val);
          const stepAmt = def.key === 'damageAbsorbed' || def.key === 'totalDamageDealt' || def.key === 'tavernGoldSpent' ? 10 : 1;
          return (
            <div
              key={def.key}
              className="p-3 rounded-md bg-[#010a13]/90 border border-[#1e3550] hover:border-[#c89b3c]/60 transition-colors flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1 text-[11px] font-mono text-[#a0b0c8]">
                  <span>{def.series}</span>
                  <span style={{ color: def.accentColor }} className="font-bold tabular-nums">
                    {prog.passedCount}★
                  </span>
                </div>
                <div className="font-semibold text-xs text-[#f0e6d2] leading-snug">
                  {def.label}
                </div>
                <div
                  className="font-mono font-bold text-xl tabular-nums pt-0.5"
                  style={{ color: def.accentColor }}
                >
                  {val.toLocaleString()}{' '}
                  <span className="text-[11px] font-normal text-[#a0b0c8]">{def.unit}</span>
                </div>
                <p className="text-[11px] text-[#8fa2bd] leading-snug">{def.description}</p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono text-[#a0b0c8] tabular-nums">
                  <span>{prog.maxed ? 'Apex Milestone Reached' : `Next: ${prog.nextThreshold.toLocaleString()}`}</span>
                  <span>{prog.pct}%</span>
                </div>
                <div className="h-1.5 rounded bg-[#0b192c] overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${prog.pct}%`, backgroundColor: def.accentColor }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleManualIncrement(def.key, stepAmt)}
                  className="w-full py-1 px-2 rounded bg-[#091428] hover:bg-[#102542] border border-[#1e3550] hover:border-[#c89b3c]/60 text-[11px] font-mono text-[#c9d4e4] hover:text-white flex items-center justify-center gap-1 cursor-pointer"
                  title={`Log +${stepAmt} ${def.unit} from tabletop play`}
                >
                  <Plus className="w-3 h-3" />
                  <span>Log +{stepAmt}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 3. MID-COMBAT ETERNAL MILESTONE CALLOUT POPUP STACK
// ============================================================================

export const EternalMilestoneToastStack: React.FC<{
  callouts: EternalMilestoneCallout[];
  onDismiss: (id: string) => void;
}> = ({ callouts, onDismiss }) => {
  if (!callouts || callouts.length === 0) return null;

  return (
    <div
      className="fixed top-[72px] right-3 sm:right-5 z-[75] flex flex-col gap-2.5 max-w-xs sm:max-w-sm pointer-events-auto"
      aria-live="polite"
    >
      {callouts.slice(0, 3).map((c) => (
        <div
          key={c.id}
          onClick={() => onDismiss(c.id)}
          className="eternal-callout-enter hextech-panel p-3.5 border-[#c89b3c] bg-[#061121]/98 shadow-[0_10px_32px_rgba(1,10,19,0.92)] cursor-pointer flex items-center gap-3"
        >
          <div
            className="w-10 h-10 rounded flex items-center justify-center shrink-0 border"
            style={{
              borderColor: c.accentColor,
              background: `radial-gradient(circle, ${c.accentColor}30 0%, #010a13 85%)`,
            }}
          >
            <Award className="w-5 h-5" style={{ color: c.accentColor }} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#facc15] flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>Eternal Milestone Passed</span>
            </div>
            <div className="font-display font-bold text-sm text-[#f0e6d2] truncate">
              {c.characterName} · {c.eternalLabel}
            </div>
            <div className="text-xs font-mono tabular-nums mt-0.5" style={{ color: c.accentColor }}>
              {c.milestoneValue.toLocaleString()}+ {c.unit} Reached (Now {c.currentValue.toLocaleString()})
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
