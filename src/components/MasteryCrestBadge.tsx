import React from 'react';
import { MASTERY_THRESHOLDS } from '../data/masteryTitlesData';

interface MasteryCrestBadgeProps {
  level: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  rankName?: string;
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 'w-6 h-6', text: 'text-[9px]' },
  sm: { box: 'w-8 h-8', text: 'text-[10px]' },
  md: { box: 'w-11 h-11', text: 'text-xs' },
  lg: { box: 'w-16 h-16', text: 'text-base' },
};

/**
 * Ornate League-style Winged Champion Mastery Crest (Levels 1–7).
 */
export const MasteryCrestBadge: React.FC<MasteryCrestBadgeProps> = ({
  level,
  size = 'sm',
  showLabel = false,
  rankName,
  className = '',
}) => {
  const clamped = Math.max(1, Math.min(7, Math.round(level || 1))) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
  const tier = MASTERY_THRESHOLDS.find((t) => t.level === clamped) || MASTERY_THRESHOLDS[0];
  const dims = SIZE_MAP[size];
  const gradId = `mcrest-${clamped}-${size}`;

  const gemColor =
    clamped >= 7
      ? '#0ac8b9'
      : clamped === 6
        ? '#c084fc'
        : clamped === 5
          ? '#f43f5e'
          : clamped === 4
            ? '#facc15'
            : clamped === 3
              ? '#e2e8f0'
              : clamped === 2
                ? '#d97706'
                : '#64748b';

  const wingGold = clamped >= 4 ? '#e7c268' : clamped >= 2 ? '#b89448' : '#7a8799';

  return (
    <div
      className={`inline-flex items-center gap-2 shrink-0 ${className}`}
      title={`Champion Mastery Level ${clamped} · ${rankName || tier.rankName}`}
    >
      <div className={`relative ${dims.box} flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={gemColor} />
              <stop offset="100%" stopColor={tier.secondaryHex} />
            </linearGradient>
          </defs>

          {/* Outer wings for Lv 3+ */}
          {clamped >= 3 && (
            <path
              d="M6 22 L18 14 L22 30 L10 38 Z M58 22 L46 14 L42 30 L54 38 Z"
              fill={wingGold}
              opacity={clamped >= 5 ? 0.95 : 0.72}
              stroke="#091428"
              strokeWidth="1.5"
            />
          )}

          {/* Crown spikes for Lv 5+ */}
          {clamped >= 5 && (
            <path
              d="M22 14 L32 3 L42 14 L36 16 L32 10 L28 16 Z"
              fill={clamped === 7 ? '#0ac8b9' : '#facc15'}
              stroke="#010a13"
              strokeWidth="1.4"
            />
          )}

          {/* Central Hexagonal Crest Shield */}
          <polygon
            points="32,8 50,18 46,44 32,58 18,44 14,18"
            fill="#071324"
            stroke={wingGold}
            strokeWidth="2.8"
          />
          <polygon
            points="32,14 44,21 41,41 32,51 23,41 20,21"
            fill={`url(#${gradId})`}
            stroke="#f0e6d2"
            strokeOpacity="0.35"
            strokeWidth="1"
          />

          {/* Radiant Mastery 7 outer diamond aura */}
          {clamped === 7 && (
            <polygon
              points="32,2 56,18 52,48 32,62 12,48 8,18"
              fill="none"
              stroke="#0ac8b9"
              strokeWidth="1.2"
              strokeOpacity="0.7"
            />
          )}
        </svg>

        <span
          className={`absolute inset-0 flex items-center justify-center font-display font-black text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] ${dims.text} pt-0.5 tabular-nums`}
        >
          {clamped}
        </span>
      </div>

      {showLabel && (
        <div className="min-w-0 leading-tight">
          <div className="text-[11px] font-mono font-bold text-[#f0e6d2] whitespace-nowrap">
            Mastery Lv.{clamped}
          </div>
          <div className="text-[10px] text-[#a0b0c8] truncate">
            {rankName || tier.rankName}
          </div>
        </div>
      )}
    </div>
  );
};
