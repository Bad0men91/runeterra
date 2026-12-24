import React, { useState } from 'react';
import { CombatDiceRollRecord } from '../types';
import { Sparkles } from 'lucide-react';

interface ArenaDiceTrayProps {
  latestCombatRoll?: CombatDiceRollRecord;
  vfxDisabled?: boolean;
  onTrayRoll?: (result: { sides: number; value: number; modifier: number; total: number; isCrit: boolean; isFumble: boolean }) => void;
}

const DIE_OPTIONS: Array<{ sides: number; label: string; accent: string; glow: string }> = [
  { sides: 20, label: 'd20', accent: '#0ac8b9', glow: 'rgba(10,200,185,0.45)' },
  { sides: 12, label: 'd12', accent: '#c89b3c', glow: 'rgba(200,155,60,0.45)' },
  { sides: 10, label: 'd10', accent: '#c084fc', glow: 'rgba(192,132,252,0.45)' },
  { sides: 8, label: 'd8', accent: '#fb923c', glow: 'rgba(251,146,60,0.45)' },
  { sides: 6, label: 'd6', accent: '#38bdf8', glow: 'rgba(56,189,248,0.45)' },
  { sides: 4, label: 'd4', accent: '#34d399', glow: 'rgba(52,211,153,0.45)' },
];

const RuneterraDieSvg: React.FC<{
  sides: number;
  value: number | string;
  accent: string;
  rolling: boolean;
  isCrit?: boolean;
  isFumble?: boolean;
}> = ({ sides, value, accent, rolling, isCrit, isFumble }) => {
  const stroke = isCrit ? '#facc15' : isFumble ? '#f87171' : accent;
  const gradId = `die-grad-${sides}`;

  return (
    <svg
      viewBox="0 0 64 64"
      className={`w-12 h-12 sm:w-14 sm:h-14 transition-transform duration-200 ${
        rolling ? 'arena-die-tumble' : 'group-hover:scale-105'
      }`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#162a48" />
          <stop offset="55%" stopColor="#091428" />
          <stop offset="100%" stopColor="#020812" />
        </linearGradient>
      </defs>

      {/* Outer polyhedron shape tailored per die */}
      {sides === 20 ? (
        <>
          <polygon
            points="32,3 57,17 57,47 32,61 7,47 7,17"
            fill={`url(#${gradId})`}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <polygon
            points="32,12 49,44 15,44"
            fill="none"
            stroke={stroke}
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <line x1="32" y1="3" x2="32" y2="12" stroke={stroke} strokeOpacity="0.4" strokeWidth="1" />
          <line x1="57" y1="17" x2="49" y2="44" stroke={stroke} strokeOpacity="0.35" strokeWidth="1" />
          <line x1="7" y1="17" x2="15" y2="44" stroke={stroke} strokeOpacity="0.35" strokeWidth="1" />
        </>
      ) : sides === 6 ? (
        <>
          <rect
            x="9"
            y="9"
            width="46"
            height="46"
            rx="8"
            fill={`url(#${gradId})`}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <rect
            x="15"
            y="15"
            width="34"
            height="34"
            rx="4"
            fill="none"
            stroke={stroke}
            strokeOpacity="0.35"
            strokeWidth="1"
          />
        </>
      ) : sides === 4 ? (
        <>
          <polygon
            points="32,6 58,54 6,54"
            fill={`url(#${gradId})`}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <polygon
            points="32,16 49,49 15,49"
            fill="none"
            stroke={stroke}
            strokeOpacity="0.35"
            strokeWidth="1"
          />
        </>
      ) : (
        <>
          <polygon
            points="32,4 58,32 32,60 6,32"
            fill={`url(#${gradId})`}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <polygon
            points="32,12 48,32 32,52 16,32"
            fill="none"
            stroke={stroke}
            strokeOpacity="0.38"
            strokeWidth="1.1"
          />
        </>
      )}

      {/* Ornate engraved corner rune dots */}
      <circle cx="32" cy="8" r="1.4" fill={stroke} opacity="0.85" />
      <circle cx="32" cy="56" r="1.4" fill={stroke} opacity="0.85" />

      <text
        x="32"
        y={sides === 4 ? '44' : '37'}
        textAnchor="middle"
        fill={isCrit ? '#fef08a' : isFumble ? '#fca5a5' : '#f0e6d2'}
        fontSize="16"
        fontWeight="800"
        fontFamily="monospace"
      >
        {value}
      </text>
    </svg>
  );
};

/**
 * Interactive Runeterran Dice Tray embedded directly inside the Battle Arena HUD.
 * Mirrors live combat rolls and supports instant manual table rolls with impact flashes & pop-ups.
 */
export const ArenaDiceTray: React.FC<ArenaDiceTrayProps> = ({
  latestCombatRoll,
  vfxDisabled = false,
  onTrayRoll,
}) => {
  const [modifier, setModifier] = useState<number>(0);
  const [rollingSides, setRollingSides] = useState<number | null>(null);
  const [lastTrayRoll, setLastTrayRoll] = useState<{
    id: number;
    sides: number;
    value: number;
    modifier: number;
    total: number;
    isCrit: boolean;
    isFumble: boolean;
  } | null>(null);

  const handleRollDie = (sides: number) => {
    setRollingSides(sides);
    const value = 1 + Math.floor(Math.random() * sides);
    const total = value + modifier;
    const isCrit = sides === 20 && value === 20;
    const isFumble = sides === 20 && value === 1;

    setTimeout(() => {
      setRollingSides(null);
      const result = {
        id: Date.now(),
        sides,
        value,
        modifier,
        total,
        isCrit,
        isFumble,
      };
      setLastTrayRoll(result);
      onTrayRoll?.(result);
    }, vfxDisabled ? 30 : 220);
  };

  // Decide whether to spotlight the latest manual tray roll or latest combat roll
  const activeHeadline =
    lastTrayRoll && (!latestCombatRoll || lastTrayRoll.id > latestCombatRoll.timestamp)
      ? {
          kind: 'manual' as const,
          label: `Table Roll · d${lastTrayRoll.sides}${
            lastTrayRoll.modifier !== 0
              ? lastTrayRoll.modifier > 0
                ? `+${lastTrayRoll.modifier}`
                : `${lastTrayRoll.modifier}`
              : ''
          }`,
          primaryVal: lastTrayRoll.total,
          detail: `Rolled ${lastTrayRoll.value}${
            lastTrayRoll.modifier !== 0 ? ` (${lastTrayRoll.modifier >= 0 ? '+' : ''}${lastTrayRoll.modifier})` : ''
          }`,
          isCrit: lastTrayRoll.isCrit,
          isFumble: lastTrayRoll.isFumble,
          badge: lastTrayRoll.isCrit ? 'NAT 20 CRIT' : lastTrayRoll.isFumble ? 'NAT 1 FUMBLE' : `TOTAL ${lastTrayRoll.total}`,
          key: lastTrayRoll.id,
        }
      : latestCombatRoll
        ? {
            kind: 'combat' as const,
            label: `${latestCombatRoll.actorName} · ${latestCombatRoll.actionName}`,
            primaryVal: latestCombatRoll.total,
            detail: `d20(${latestCombatRoll.d20}) ${
              latestCombatRoll.modifier >= 0 ? `+ ${latestCombatRoll.modifier}` : `- ${Math.abs(latestCombatRoll.modifier)}`
            }${
              latestCombatRoll.targetThreshold !== undefined
                ? ` vs ${latestCombatRoll.thresholdLabel || 'AC'} ${latestCombatRoll.targetThreshold}`
                : ''
            }${latestCombatRoll.damageSummary ? ` · ${latestCombatRoll.damageSummary}` : ''}`,
            isCrit: latestCombatRoll.outcome === 'CRIT' || latestCombatRoll.d20 === 20,
            isFumble: latestCombatRoll.d20 === 1,
            badge: latestCombatRoll.outcome,
            key: latestCombatRoll.id,
          }
        : null;

  return (
    <div className="hextech-panel p-3.5 sm:p-4 border-[#c89b3c]/70 bg-gradient-to-br from-[#071526] via-[#091428] to-[#040b16] relative overflow-hidden">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Left: Tray Header & Engraved Runeterran Dice */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#c89b3c]" />
              <span className="font-display font-bold text-xs sm:text-sm uppercase tracking-wider text-[#f0e6d2]">
                Runeterran Arena Dice Tray
              </span>
              <span className="text-[11px] font-mono text-[#a0b0c8] hidden sm:inline">
                Click any engraved die for instant rolls
              </span>
            </div>

            {/* Modifier Stepper */}
            <div className="flex items-center gap-1.5 text-xs font-mono">
              <span className="text-[#a0b0c8]">Mod</span>
              <button
                type="button"
                onClick={() => setModifier((m) => Math.max(-10, m - 1))}
                className="w-7 h-7 rounded bg-[#010a13] border border-[#1e3550] hover:border-[#c89b3c] text-[#f0e6d2] cursor-pointer"
                aria-label="Decrease roll modifier"
              >
                -
              </button>
              <span className="w-8 text-center font-bold text-[#0ac8b9] tabular-nums">
                {modifier >= 0 ? `+${modifier}` : modifier}
              </span>
              <button
                type="button"
                onClick={() => setModifier((m) => Math.min(20, m + 1))}
                className="w-7 h-7 rounded bg-[#010a13] border border-[#1e3550] hover:border-[#c89b3c] text-[#f0e6d2] cursor-pointer"
                aria-label="Increase roll modifier"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {DIE_OPTIONS.map((die) => {
              const isRolling = rollingSides === die.sides;
              const shownValue =
                lastTrayRoll && lastTrayRoll.sides === die.sides
                  ? lastTrayRoll.value
                  : die.sides === 20 && latestCombatRoll
                    ? latestCombatRoll.d20
                    : die.sides;
              return (
                <button
                  key={die.sides}
                  type="button"
                  onClick={() => handleRollDie(die.sides)}
                  className="group relative flex flex-col items-center justify-center px-2 py-1.5 rounded-lg bg-[#010a13]/85 border border-[#1e3550] hover:border-[#c89b3c] transition-all cursor-pointer"
                  style={{
                    boxShadow: isRolling ? `0 0 18px ${die.glow}` : undefined,
                  }}
                >
                  <RuneterraDieSvg
                    sides={die.sides}
                    value={shownValue}
                    accent={die.accent}
                    rolling={isRolling}
                    isCrit={die.sides === 20 && shownValue === 20}
                    isFumble={die.sides === 20 && shownValue === 1}
                  />
                  <span className="text-[10px] font-mono font-bold text-[#c6d4e6] group-hover:text-[#facc15] mt-0.5">
                    {die.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Impact Pop-Up & Live Combat Roll Readout */}
        <div className="lg:w-[360px] shrink-0 rounded-lg bg-[#010a13]/90 border border-[#1e3550] p-3 flex items-center justify-between gap-3 relative overflow-hidden">
          {activeHeadline ? (
            <>
              <div
                key={activeHeadline.key}
                className={`min-w-0 flex-1 ${!vfxDisabled ? 'animate-fade-in' : ''}`}
              >
                <div className="text-[11px] font-mono text-[#a0b0c8] truncate">
                  {activeHeadline.label}
                </div>
                <div className="text-xs font-mono text-[#dce5f2] mt-0.5 truncate tabular-nums">
                  {activeHeadline.detail}
                </div>
                <div
                  className={`text-[11px] font-mono font-bold mt-1 ${
                    activeHeadline.isCrit
                      ? 'text-[#facc15]'
                      : activeHeadline.isFumble
                        ? 'text-red-400'
                        : 'text-[#0ac8b9]'
                  }`}
                >
                  {activeHeadline.badge}
                </div>
              </div>

              <div
                key={`num-${activeHeadline.key}`}
                className={`w-14 h-14 rounded-lg border-2 flex flex-col items-center justify-center shrink-0 font-display font-black text-2xl tabular-nums ${
                  activeHeadline.isCrit
                    ? 'bg-amber-500/20 border-yellow-300 text-yellow-200 shadow-[0_0_20px_rgba(250,204,21,0.55)]'
                    : activeHeadline.isFumble
                      ? 'bg-red-950/80 border-red-400 text-red-200'
                      : 'bg-[#091428] border-[#0ac8b9] text-[#f0e6d2] shadow-[0_0_14px_rgba(10,200,185,0.28)]'
                } ${!vfxDisabled ? 'arena-impact-pop' : ''}`}
              >
                {activeHeadline.primaryVal}
              </div>
            </>
          ) : (
            <div className="text-xs text-[#a0b0c8] py-2 w-full text-center">
              Roll any engraved die on the left or launch a combat strike to light up the tray.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
