import React from 'react';
import { BattleLogEntry } from '../types';

export type LogVignetteKind = NonNullable<BattleLogEntry['vignette']>;

export function inferLogVignette(entry: BattleLogEntry): LogVignetteKind {
  if (entry.vignette) return entry.vignette;
  const txt = (entry.text || '').toLowerCase();
  if (txt.includes('shutdown') || txt.includes('bounty')) return 'shutdown';
  if (txt.includes('masterwork') || txt.includes('ornn')) return 'masterwork';
  if (
    txt.includes('killing spree') ||
    txt.includes('rampage') ||
    txt.includes('godlike') ||
    txt.includes('unstoppable') ||
    txt.includes('legendary') ||
    txt.includes('double strike')
  ) {
    return 'streak';
  }
  if (entry.type === 'crit' || txt.includes('crit') || txt.includes('natural 20') || txt.includes('nat 20')) return 'crit';
  if (entry.type === 'death' || txt.includes('slain') || txt.includes('defeated') || txt.includes('falls') || txt.includes('downed')) return 'death';
  if (entry.type === 'shield' || txt.includes('shield') || txt.includes('barrier') || txt.includes('aegis')) return 'shield';
  if (entry.type === 'heal' || txt.includes('heal') || txt.includes('restored') || txt.includes('tonic')) return 'heal';
  if (entry.type === 'miss' || txt.includes('miss') || txt.includes('blocked') || txt.includes('dodged')) return 'miss';
  if (entry.type === 'true' || txt.includes('true damage')) return 'true';
  if (
    entry.type === 'magic' ||
    txt.includes('casts') ||
    txt.includes('spell') ||
    txt.includes('arcane') ||
    txt.includes('mantra') ||
    txt.includes('ultimate') ||
    txt.includes('magic')
  ) {
    return 'magic';
  }
  if (entry.type === 'hit') return 'physical';
  return 'system';
}

interface BattleLogVignetteProps {
  kind: LogVignetteKind;
}

const VIGNETTE_META: Record<
  LogVignetteKind,
  { bg: string; border: string; label: string; svg: React.ReactNode }
> = {
  physical: {
    bg: 'bg-orange-950/80',
    border: 'border-orange-500/70',
    label: 'Physical Strike',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="#fb923c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14.5 17.5 3 6V3h3l11.5 11.5" />
        <path d="M13 19l6-6" />
        <path d="M16 16l4 4" />
        <path d="M9.5 17.5 21 6V3h-3L6.5 14.5" />
      </svg>
    ),
  },
  magic: {
    bg: 'bg-cyan-950/80',
    border: 'border-[#0ac8b9]/75',
    label: 'Arcane Burst',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="#22d3ee" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2z" fill="#0ac8b9" fillOpacity="0.28" />
        <circle cx="12" cy="11" r="2.2" fill="#e0f2fe" stroke="none" />
      </svg>
    ),
  },
  true: {
    bg: 'bg-slate-900/90',
    border: 'border-white/75',
    label: 'True Damage',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9 12 2" fill="#ffffff" fillOpacity="0.25" />
      </svg>
    ),
  },
  crit: {
    bg: 'bg-amber-950/90',
    border: 'border-amber-400',
    label: 'Critical Strike',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="#facc15" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 14.8 8.6 22 9.3 16.5 14 18.2 21 12 17.3 5.8 21 7.5 14 2 9.3 9.2 8.6 12 2" fill="#facc15" fillOpacity="0.38" />
      </svg>
    ),
  },
  shield: {
    bg: 'bg-sky-950/85',
    border: 'border-sky-400/80',
    label: 'Shield Shimmer',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3l8 3.5v5.5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6.5L12 3z" fill="#38bdf8" fillOpacity="0.24" />
        <path d="M12 7v10" />
      </svg>
    ),
  },
  heal: {
    bg: 'bg-emerald-950/85',
    border: 'border-emerald-400/75',
    label: 'Restoration',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="#4ade80" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
    ),
  },
  death: {
    bg: 'bg-rose-950/90',
    border: 'border-rose-500/80',
    label: 'Elimination',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="#fb7185" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="10" r="6" fill="#be123c" fillOpacity="0.3" />
        <circle cx="9.8" cy="9.5" r="1" fill="#fecdd3" stroke="none" />
        <circle cx="14.2" cy="9.5" r="1" fill="#fecdd3" stroke="none" />
        <path d="M9 16v3h6v-3" />
      </svg>
    ),
  },
  miss: {
    bg: 'bg-slate-900/80',
    border: 'border-slate-500/65',
    label: 'Deflected',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 6 6 18" />
        <path d="M6 6l12 12" />
      </svg>
    ),
  },
  streak: {
    bg: 'bg-red-950/90',
    border: 'border-red-400',
    label: 'Kill Streak',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="#f87171" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2c2.8 3.6 6 6.2 6 11a6 6 0 1 1-12 0c0-2.5 1.1-4.8 2.8-6.6.2 1.8 1.2 2.9 2.4 3.2C10.5 7 11.2 4.2 12 2z" fill="#ef4444" fillOpacity="0.35" />
      </svg>
    ),
  },
  shutdown: {
    bg: 'bg-amber-950/95',
    border: 'border-[#c89b3c]',
    label: 'Shutdown Bounty',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="#facc15" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="8" fill="#c89b3c" fillOpacity="0.32" />
        <path d="M12 7v10M9.5 9.5c0-1 1.1-1.7 2.5-1.7s2.5.7 2.5 1.7-1.1 1.7-2.5 2-2.5.9-2.5 2 1.1 1.7 2.5 1.7 2.5-.7 2.5-1.7" />
      </svg>
    ),
  },
  masterwork: {
    bg: 'bg-orange-950/95',
    border: 'border-orange-400',
    label: 'Ornn Masterwork',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="#fdba74" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 10h16l-2 4H6l-2-4z" fill="#ea580c" fillOpacity="0.35" />
        <path d="M8 14v5h8v-5" />
        <path d="M12 3v4M9 5l3 2 3-2" />
      </svg>
    ),
  },
  system: {
    bg: 'bg-[#091428]',
    border: 'border-[#1e3550]',
    label: 'Arena Chronicle',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="#c89b3c" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="8" />
        <polygon points="12 6 14 12 12 18 10 12 12 6" fill="#c89b3c" fillOpacity="0.35" />
      </svg>
    ),
  },
};

export const BattleLogVignette: React.FC<BattleLogVignetteProps> = ({ kind }) => {
  const meta = VIGNETTE_META[kind] || VIGNETTE_META.system;
  return (
    <span
      title={meta.label}
      aria-label={meta.label}
      className={`w-7 h-7 rounded flex items-center justify-center shrink-0 border shadow-inner ${meta.bg} ${meta.border}`}
    >
      {meta.svg}
    </span>
  );
};
