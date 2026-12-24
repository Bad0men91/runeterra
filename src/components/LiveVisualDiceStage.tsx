import React, { useEffect, useRef, useState } from 'react';
import { LiveDiceRollEvent } from '../types';
import { Dices, Shield, Skull, Sparkles, Swords } from 'lucide-react';

interface LiveVisualDiceStageProps {
  rolls: LiveDiceRollEvent[];
  title?: string;
  compact?: boolean;
  onQuickRoll?: (sides: number) => void;
}

const PolyhedronDie: React.FC<{
  sides: number;
  displayValue: number;
  rolling: boolean;
  accent: string;
  isCrit: boolean;
  isFumble: boolean;
}> = ({ sides, displayValue, rolling, accent, isCrit, isFumble }) => {
  const stroke = isCrit ? '#facc15' : isFumble ? '#f87171' : accent;
  const gradId = `live-die-grad-${sides}-${isCrit ? 'c' : isFumble ? 'f' : 'n'}`;

  return (
    <div
      className={`relative flex items-center justify-center shrink-0 transition-transform duration-300 ${
        rolling ? 'scale-110 rotate-12' : 'scale-100 rotate-0'
      }`}
    >
      {isCrit && !rolling && (
        <div
          className="absolute inset-0 rounded-full blur-md bg-[#facc15]/35 pointer-events-none"
          aria-hidden="true"
        />
      )}
      {isFumble && !rolling && (
        <div
          className="absolute inset-0 rounded-full blur-md bg-red-500/35 pointer-events-none"
          aria-hidden="true"
        />
      )}
      <svg viewBox="0 0 72 72" className="w-16 h-16 sm:w-20 sm:h-20 relative z-10 drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)]">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={isCrit ? '#4a350c' : isFumble ? '#450a0a' : '#162b4d'} />
            <stop offset="55%" stopColor="#091428" />
            <stop offset="100%" stopColor="#020812" />
          </linearGradient>
        </defs>
        {sides === 20 ? (
          <>
            <polygon
              points="36,4 64,20 64,52 36,68 8,52 8,20"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="2.8"
            />
            <polygon
              points="36,14 55,49 17,49"
              fill="none"
              stroke={stroke}
              strokeOpacity="0.45"
              strokeWidth="1.4"
            />
            <line x1="36" y1="4" x2="36" y2="14" stroke={stroke} strokeOpacity="0.45" strokeWidth="1.2" />
            <line x1="64" y1="20" x2="55" y2="49" stroke={stroke} strokeOpacity="0.4" strokeWidth="1.2" />
            <line x1="8" y1="20" x2="17" y2="49" stroke={stroke} strokeOpacity="0.4" strokeWidth="1.2" />
          </>
        ) : sides === 6 ? (
          <rect
            x="10"
            y="10"
            width="52"
            height="52"
            rx="10"
            fill={`url(#${gradId})`}
            stroke={stroke}
            strokeWidth="2.8"
          />
        ) : (
          <polygon
            points="36,5 66,36 36,67 6,36"
            fill={`url(#${gradId})`}
            stroke={stroke}
            strokeWidth="2.8"
          />
        )}
        <text
          x="36"
          y="42"
          textAnchor="middle"
          fill={isCrit ? '#fef08a' : isFumble ? '#fca5a5' : '#f8fafc'}
          fontSize="21"
          fontWeight="900"
          fontFamily="monospace"
        >
          {displayValue}
        </text>
      </svg>
    </div>
  );
};

/**
 * Shared Live Visual Dice Stage for both Story Mode and Online Co-op Multiplayer.
 * Whenever a new roll event arrives (from any player, ally, enemy, or DM), the die
 * tumbles visually into the exact landed result so everyone watching sees it live.
 */
export const LiveVisualDiceStage: React.FC<LiveVisualDiceStageProps> = ({
  rolls,
  title = 'Live Visual Dice Table',
  compact = false,
  onQuickRoll,
}) => {
  const latest = rolls[0] || null;
  const [animating, setAnimating] = useState(false);
  const [displayNum, setDisplayNum] = useState<number>(latest?.dieValue ?? 20);
  const lastRollIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!latest) return;
    if (lastRollIdRef.current === latest.id) {
      setDisplayNum(latest.dieValue);
      return;
    }
    lastRollIdRef.current = latest.id;
    setAnimating(true);

    let tick = 0;
    const sides = Math.max(4, latest.sides || 20);
    const interval = window.setInterval(() => {
      tick += 1;
      if (tick >= 7) {
        window.clearInterval(interval);
        setDisplayNum(latest.dieValue);
        setAnimating(false);
      } else {
        setDisplayNum(1 + Math.floor(Math.random() * sides));
      }
    }, 55);

    return () => window.clearInterval(interval);
  }, [latest?.id, latest?.dieValue, latest?.sides]);

  const sideAccent =
    latest?.rollerSide === 'enemy'
      ? '#f87171'
      : latest?.rollerSide === 'dm'
      ? '#c084fc'
      : latest?.rollerSide === 'ally'
      ? '#34d399'
      : '#0ac8b9';

  const isCrit = Boolean(latest && (latest.outcome === 'CRIT' || (latest.sides === 20 && latest.dieValue === 20)));
  const isFumble = Boolean(latest && (latest.outcome === 'FUMBLE' || (latest.sides === 20 && latest.dieValue === 1)));

  const outcomeClass = (outcome: LiveDiceRollEvent['outcome']) => {
    switch (outcome) {
      case 'CRIT':
        return 'text-[#fde047] font-bold';
      case 'HIT':
      case 'PASS':
      case 'HEAL':
        return 'text-emerald-300 font-bold';
      case 'SHIELD':
      case 'INIT':
        return 'text-cyan-300 font-bold';
      case 'FUMBLE':
      case 'MISS':
      case 'FAIL':
      default:
        return 'text-rose-300 font-bold';
    }
  };

  return (
    <section
      className={`rounded-xl border bg-[#060f1e]/95 shadow-[0_8px_28px_rgba(0,0,0,0.55)] overflow-hidden ${
        latest?.rollerSide === 'enemy'
          ? 'border-red-500/60'
          : isCrit
          ? 'border-[#facc15]/80'
          : 'border-[#c89b3c]/55'
      }`}
    >
      {/* Header Row */}
      <div className="px-4 py-2.5 bg-[#040a15] border-b border-[#1e3550] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-display font-bold tracking-wider uppercase text-[#f0e6d2]">
          <Dices className="w-4 h-4 text-[#0ac8b9]" />
          <span>{title}</span>
        </div>

        {onQuickRoll && (
          <div className="flex items-center gap-1.5">
            {[20, 12, 8, 6].map((sides) => (
              <button
                key={sides}
                type="button"
                onClick={() => onQuickRoll(sides)}
                className="px-2.5 py-1 rounded bg-[#091428] hover:bg-[#102642] border border-[#1e3550] hover:border-[#0ac8b9] text-[11px] font-mono font-bold text-[#0ac8b9] transition-colors cursor-pointer"
              >
                Roll d{sides}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Active Roll Stage */}
      <div className={`${compact ? 'p-3.5' : 'p-4'} flex flex-col md:flex-row items-stretch gap-4`}>
        {latest ? (
          <div className="flex-1 flex items-center gap-4 min-w-0">
            <PolyhedronDie
              sides={latest.sides || 20}
              displayValue={displayNum}
              rolling={animating}
              accent={sideAccent}
              isCrit={isCrit}
              isFumble={isFumble}
            />

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {latest.rollerAvatar ? (
                  <img
                    src={latest.rollerAvatar}
                    alt={latest.rollerName}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover border border-[#c89b3c]/70 shrink-0"
                  />
                ) : latest.rollerSide === 'enemy' ? (
                  <Skull className="w-4 h-4 text-red-400 shrink-0" />
                ) : latest.rollerSide === 'dm' ? (
                  <Sparkles className="w-4 h-4 text-violet-300 shrink-0" />
                ) : (
                  <Swords className="w-4 h-4 text-[#0ac8b9] shrink-0" />
                )}
                <span
                  className={`font-display font-bold truncate ${
                    latest.rollerSide === 'enemy' ? 'text-red-300' : 'text-[#f0e6d2]'
                  }`}
                >
                  {latest.rollerName}
                </span>
                <span className="text-[#64748b]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#a0b0c8] font-mono uppercase text-[10px]">
                  {latest.rollerSide === 'enemy' ? 'Enemy Roll' : latest.rollerSide === 'dm' ? 'Admin Roll' : 'Player Roll'}
                </span>
              </div>

              <div className="text-sm font-semibold text-white truncate">{latest.actionLabel}</div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums">
                <span className="text-[#cbd5e1]">
                  d{latest.sides} (<strong className="text-white">{animating ? '…' : latest.dieValue}</strong>)
                  {latest.modifier !== 0 && (
                    <span> {latest.modifier > 0 ? `+ ${latest.modifier}` : `- ${Math.abs(latest.modifier)}`}</span>
                  )}{' '}
                  = <strong className="text-[#0ac8b9] text-sm">{animating ? '…' : latest.total}</strong>
                </span>
                {typeof latest.targetDcOrAc === 'number' && (
                  <>
                    <span className="text-[#64748b]" aria-hidden="true">
                      /
                    </span>
                    <span className="text-[#a0b0c8]">
                      {latest.targetLabel || 'DC'} {latest.targetDcOrAc}
                    </span>
                  </>
                )}
                <span className="text-[#64748b]" aria-hidden="true">
                  ·
                </span>
                <span className={outcomeClass(latest.outcome)}>
                  {animating ? 'ROLLING…' : latest.outcome}
                </span>
              </div>

              {latest.damageOrEffect && !animating && (
                <div className="text-xs text-[#facc15] font-medium flex flex-wrap items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 shrink-0 text-[#c89b3c]" />
                  <span className="truncate">{latest.damageOrEffect}</span>
                  {latest.damageFormula && (
                    <span className="font-mono text-[11px] text-[#7ef9ee]">
                      · {latest.damageFormula}
                      {Array.isArray(latest.damageRolls) && latest.damageRolls.length > 0
                        ? ` [${latest.damageRolls.join(' + ')}]`
                        : ''}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center gap-3 py-2 text-xs text-[#a0b0c8]">
            <Dices className="w-8 h-8 text-[#c89b3c]/70 shrink-0" />
            <div>
              <div className="font-semibold text-[#f0e6d2]">Awaiting First Roll</div>
              <p className="text-[11px] text-[#94a3b8]">
                Every player skill check, attack roll, and enemy attack renders live here for everyone to watch.
              </p>
            </div>
          </div>
        )}

        {/* Recent Shared Roll History Feed */}
        {rolls.length > 1 && (
          <div className="md:w-72 border-t md:border-t-0 md:border-l border-[#1e3550] pt-3 md:pt-0 md:pl-3.5 space-y-1.5 max-h-28 overflow-y-auto">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748b]">
              Recent Live Rolls
            </div>
            {rolls.slice(1, 6).map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#cbd5e1]"
              >
                <span className="truncate">
                  <span className={r.rollerSide === 'enemy' ? 'text-red-300 font-semibold' : 'text-[#f0e6d2] font-semibold'}>
                    {r.rollerName}
                  </span>{' '}
                  <span className="text-[#94a3b8]">({r.actionLabel})</span>
                </span>
                <span className="shrink-0 flex items-center gap-1.5">
                  <strong className="text-white">{r.total}</strong>
                  <span className={outcomeClass(r.outcome)}>{r.outcome}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
