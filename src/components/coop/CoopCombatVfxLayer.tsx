import React from 'react';
import { LiveDiceRollEvent } from '../../types';

export type CoopVfxTone = 'damage' | 'crit' | 'heal' | 'shield' | 'miss' | 'status';

export interface CoopCombatVfxItem {
  id: string;
  target: 'enemy' | 'player';
  label: string;
  sublabel?: string;
  tone: CoopVfxTone;
  xOffsetPct: number;
}

/**
 * Derives a live visual combat popup + flash target from any synchronized Co-op dice roll event
 * so all party members see floating damage, crits, heals, shields, misses, and statuses in real time.
 */
export function deriveCombatVfxFromDiceEvent(roll: LiveDiceRollEvent): CoopCombatVfxItem | null {
  if (!roll || roll.outcome === 'INIT') return null;

  const effect = roll.damageOrEffect || '';
  const numMatch = effect.match(/(\d+)/);
  const amount = numMatch ? Number(numMatch[1]) : 0;
  const xOffsetPct = 36 + (Math.abs(roll.timestamp % 28));

  if (roll.outcome === 'HEAL') {
    return {
      id: `vfx-${roll.id}`,
      target: 'player',
      label: amount > 0 ? `+${amount} HP` : 'HEALED',
      sublabel: roll.actionLabel.includes('Revive') ? 'REVIVED!' : undefined,
      tone: 'heal',
      xOffsetPct,
    };
  }

  if (roll.outcome === 'SHIELD') {
    return {
      id: `vfx-${roll.id}`,
      target: 'player',
      label: amount > 0 ? `+${amount} SHIELD` : 'GUARD',
      tone: 'shield',
      xOffsetPct,
    };
  }

  const target: 'enemy' | 'player' =
    roll.rollerSide === 'enemy' && !roll.actionLabel.toLowerCase().includes('saving throw')
      ? 'player'
      : 'enemy';

  if (roll.actionLabel.toLowerCase().includes('saving throw')) {
    return {
      id: `vfx-${roll.id}`,
      target: 'enemy',
      label: roll.outcome === 'FAIL' ? 'STUNNED!' : 'RESISTED',
      tone: roll.outcome === 'FAIL' ? 'status' : 'miss',
      xOffsetPct,
    };
  }

  if (roll.outcome === 'MISS' || roll.outcome === 'FUMBLE') {
    return {
      id: `vfx-${roll.id}`,
      target,
      label: roll.outcome === 'FUMBLE' ? 'FUMBLE!' : 'MISS',
      tone: 'miss',
      xOffsetPct,
    };
  }

  if (roll.outcome === 'CRIT') {
    return {
      id: `vfx-${roll.id}`,
      target,
      label: amount > 0 ? `CRIT -${amount}!` : 'CRITICAL!',
      sublabel: effect.includes('STUNNED') ? 'STUNNED!' : undefined,
      tone: 'crit',
      xOffsetPct,
    };
  }

  if (roll.outcome === 'HIT') {
    return {
      id: `vfx-${roll.id}`,
      target,
      label: amount > 0 ? `-${amount}` : 'HIT!',
      sublabel: effect.includes('STUNNED') ? 'STUNNED!' : effect.includes('DOWNED') ? 'DOWNED!' : undefined,
      tone: 'damage',
      xOffsetPct,
    };
  }

  return null;
}

interface CoopCombatVfxLayerProps {
  events: CoopCombatVfxItem[];
}

export const CoopCombatVfxLayer: React.FC<CoopCombatVfxLayerProps> = ({ events }) => {
  if (!events.length) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-30">
      {events.map((ev) => {
        const toneClass =
          ev.tone === 'crit'
            ? 'text-[#facc15] text-xl sm:text-2xl drop-shadow-[0_0_14px_rgba(250,204,21,0.95)]'
            : ev.tone === 'damage'
              ? 'text-rose-400 text-lg sm:text-xl drop-shadow-[0_0_10px_rgba(244,63,94,0.85)]'
              : ev.tone === 'heal'
                ? 'text-emerald-300 text-lg sm:text-xl drop-shadow-[0_0_10px_rgba(16,185,129,0.85)]'
                : ev.tone === 'shield'
                  ? 'text-cyan-300 text-base sm:text-lg drop-shadow-[0_0_10px_rgba(34,211,238,0.85)]'
                  : ev.tone === 'status'
                    ? 'text-amber-300 text-base sm:text-lg drop-shadow-[0_0_12px_rgba(245,158,11,0.9)]'
                    : 'text-slate-300 text-sm sm:text-base drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]';

        return (
          <div
            key={ev.id}
            style={{ left: `${ev.xOffsetPct}%` }}
            className="coop-vfx-float-pop absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center select-none"
          >
            <span className={`font-display font-black tracking-wide whitespace-nowrap ${toneClass}`}>
              {ev.label}
            </span>
            {ev.sublabel && (
              <span className="mt-0.5 px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-400 text-[10px] font-mono font-bold text-amber-200">
                {ev.sublabel}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};
