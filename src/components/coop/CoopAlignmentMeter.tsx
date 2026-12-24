import React from 'react';
import { clampAlignmentScore, getAlignmentTier } from '../../utils/coopAlignment';
import { Flame, Shield, Sparkles, Skull } from 'lucide-react';

interface CoopAlignmentMeterProps {
  score: number | undefined | null;
  compact?: boolean;
  perkApplied?: 'champion' | 'villain' | null;
}

export const CoopAlignmentMeter: React.FC<CoopAlignmentMeterProps> = ({
  score,
  compact = false,
  perkApplied,
}) => {
  const clamped = clampAlignmentScore(score);
  const tier = getAlignmentTier(clamped);
  // Position on 0..100% slider where 50% = neutral 0, 0% = -100 Villain, 100% = +100 Champion
  const markerPct = Math.round(((clamped + 100) / 200) * 100);
  const activePerk = perkApplied || tier.perkUnlocked;

  if (compact) {
    return (
      <div
        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#040c18]/95 border ${tier.borderClass} ${tier.vfxGlowClass} transition-all`}
        title={`${tier.label} (${clamped > 0 ? `+${clamped}` : clamped}) — ${tier.perkSummary}`}
      >
        {clamped >= 18 ? (
          <Shield className="w-3.5 h-3.5 text-[#0ac8b9] shrink-0" />
        ) : clamped <= -18 ? (
          <Skull className="w-3.5 h-3.5 text-rose-400 shrink-0" />
        ) : (
          <Sparkles className="w-3.5 h-3.5 text-[#c89b3c] shrink-0" />
        )}
        <div className="min-w-0 leading-tight">
          <div className={`text-[10px] font-display font-bold uppercase tracking-wider truncate ${tier.textClass}`}>
            {tier.shortLabel}
            <span className="font-mono font-normal text-[#94a3b8] ml-1">
              {clamped > 0 ? `+${clamped}` : clamped}
            </span>
          </div>
          <div className="w-20 h-1.5 rounded-full bg-[#01060e] border border-[#1e3550] overflow-hidden relative mt-0.5">
            <div className="absolute inset-0 bg-gradient-to-r from-rose-600/60 via-[#1e293b] to-[#0ac8b9]/65" />
            <div
              className="absolute top-0 bottom-0 w-1.5 rounded-full bg-white shadow-[0_0_8px_#fff] transition-all duration-500"
              style={{ left: `calc(${markerPct}% - 3px)` }}
            />
          </div>
        </div>
        {activePerk && (
          <span className="text-[10px] font-mono font-bold text-[#facc15] shrink-0">
            {activePerk === 'champion' ? '+1 STR' : '+1 INT'}
          </span>
        )}
      </div>
    );
  }

  return (
    <section
      className={`hextech-panel p-4 border-2 bg-gradient-to-r from-[#160711]/95 via-[#061121]/95 to-[#051a24]/95 ${tier.borderClass} ${tier.vfxGlowClass} space-y-2.5 transition-all`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-9 h-9 rounded-lg border flex items-center justify-center shrink-0"
            style={{
              borderColor: `${tier.accentHex}99`,
              background: `radial-gradient(circle, ${tier.accentHex}33, #020812 78%)`,
            }}
          >
            {clamped >= 18 ? (
              <Shield className="w-5 h-5 text-[#0ac8b9]" />
            ) : clamped <= -18 ? (
              <Flame className="w-5 h-5 text-rose-400" />
            ) : (
              <Sparkles className="w-5 h-5 text-[#c89b3c]" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#94a3b8]">
              Moral Alignment · Champion / Villain Meter
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className={`font-display text-base font-bold ${tier.textClass}`}>{tier.label}</h3>
              <span className="text-xs font-mono text-[#cbd5e1] tabular-nums">
                Score: {clamped > 0 ? `+${clamped}` : clamped} / 100
              </span>
            </div>
          </div>
        </div>

        <div className="text-right text-[11px] font-mono">
          {activePerk === 'champion' ? (
            <span className="text-[#7ef9ee] font-bold">
              ACTIVE PERK · +1 Permanent Strength
            </span>
          ) : activePerk === 'villain' ? (
            <span className="text-rose-300 font-bold">
              ACTIVE PERK · +1 Permanent Intelligence
            </span>
          ) : (
            <span className="text-[#a0b0c8]">{tier.perkSummary}</span>
          )}
        </div>
      </div>

      {/* Reactive Dual-Polarity Alignment Bar */}
      <div className="space-y-1">
        <div className="relative h-3.5 rounded-full bg-[#020710] border border-[#1e3550] overflow-hidden shadow-inner">
          {/* Ambient polarity backdrop */}
          <div className="absolute inset-0 bg-gradient-to-r from-rose-950/90 via-[#091428] to-cyan-950/90" />

          {/* Active energy fill from center (50%) toward current side */}
          {clamped > 0 && (
            <div
              className="absolute top-0 bottom-0 left-1/2 bg-gradient-to-r from-[#0ac8b9] via-sky-400 to-[#facc15] transition-all duration-500 shadow-[0_0_16px_rgba(10,200,185,0.65)]"
              style={{ width: `${(clamped / 100) * 50}%` }}
            />
          )}
          {clamped < 0 && (
            <div
              className="absolute top-0 bottom-0 right-1/2 bg-gradient-to-l from-purple-600 via-rose-600 to-red-500 transition-all duration-500 shadow-[0_0_16px_rgba(244,63,94,0.65)]"
              style={{ width: `${(Math.abs(clamped) / 100) * 50}%` }}
            />
          )}

          {/* Center neutral notch */}
          <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-[#c89b3c]/70 -translate-x-1/2" />

          {/* Glowing energy indicator orb */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 transition-all duration-500"
            style={{
              left: `calc(${markerPct}% - 7px)`,
              borderColor: tier.accentHex,
              boxShadow: `0 0 12px ${tier.accentHex}, 0 0 4px #ffffff`,
            }}
          />
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono">
          <span className="text-rose-300 font-semibold">
            -100 True Villain (+1 INT)
          </span>
          <span className="text-[#94a3b8] hidden sm:inline">{tier.description}</span>
          <span className="text-[#0ac8b9] font-semibold">
            +100 True Champion (+1 STR)
          </span>
        </div>
      </div>
    </section>
  );
};
