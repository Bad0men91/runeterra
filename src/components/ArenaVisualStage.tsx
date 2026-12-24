import React from 'react';
import { ArenaLocation } from '../types';
import { getArenaVisualProfile } from '../data/visualAssets';
import { AlertTriangle, Compass, ShieldCheck, Sparkles, Trophy } from 'lucide-react';

interface ArenaVisualStageProps {
  location: ArenaLocation;
  vfxDisabled?: boolean;
  compact?: boolean;
  synergyCount?: number;
  battlePassXpEarned?: number;
  onToggleLocationPicker?: () => void;
  locationPickerOpen?: boolean;
}

const PARTICLE_SEEDS = [
  { left: '6%', delay: '0s', duration: '7.5s', size: 5 },
  { left: '14%', delay: '1.2s', duration: '6.2s', size: 4 },
  { left: '23%', delay: '2.4s', duration: '8.4s', size: 6 },
  { left: '34%', delay: '0.6s', duration: '6.8s', size: 4 },
  { left: '46%', delay: '1.9s', duration: '7.9s', size: 5 },
  { left: '58%', delay: '3.1s', duration: '6.4s', size: 4 },
  { left: '69%', delay: '0.9s', duration: '8.1s', size: 6 },
  { left: '79%', delay: '2.1s', duration: '7.0s', size: 4 },
  { left: '88%', delay: '1.4s', duration: '6.5s', size: 5 },
  { left: '94%', delay: '2.8s', duration: '7.6s', size: 4 },
];

/**
 * Wide cinematic 16:9 Runeterra Arena Hero Banner with live animated weather/ambient overlays.
 */
export const ArenaVisualStage: React.FC<ArenaVisualStageProps> = ({
  location,
  vfxDisabled = false,
  compact = false,
  synergyCount = 0,
  battlePassXpEarned = 0,
  onToggleLocationPicker,
  locationPickerOpen = false,
}) => {
  const visual = getArenaVisualProfile(location);

  return (
    <div
      className={`relative overflow-hidden rounded-lg border ${
        location.hazard ? 'border-red-500/75' : 'border-[#c89b3c]/70'
      } bg-[#050d1a] shadow-[0_14px_36px_rgba(1,10,19,0.75)]`}
    >
      {/* 16:9 Cinematic Terrain Illustration */}
      <div className={`relative w-full ${compact ? 'h-44 sm:h-52' : 'h-52 sm:h-64'} overflow-hidden`}>
        <img
          src={visual.bannerUrl}
          alt={`${location.name} Runeterra battlefield`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center scale-[1.02] transition-transform duration-700"
        />

        {/* Animated Weather / Ambient Particle Overlays (Compositor-only transform/opacity) */}
        {!vfxDisabled && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {visual.overlayKind === 'snow' &&
              PARTICLE_SEEDS.map((p, i) => (
                <span
                  key={i}
                  className="arena-ambient-snow absolute top-0 rounded-full bg-sky-100/85 shadow-[0_0_6px_rgba(186,230,253,0.9)]"
                  style={{
                    left: p.left,
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    animationDelay: p.delay,
                    animationDuration: p.duration,
                  }}
                />
              ))}

            {visual.overlayKind === 'embers' &&
              PARTICLE_SEEDS.map((p, i) => (
                <span
                  key={i}
                  className="arena-ambient-ember absolute bottom-0 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(251,146,60,0.95)]"
                  style={{
                    left: p.left,
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    animationDelay: p.delay,
                    animationDuration: p.duration,
                  }}
                />
              ))}

            {(visual.overlayKind === 'spores' || visual.overlayKind === 'arcane') &&
              PARTICLE_SEEDS.map((p, i) => (
                <span
                  key={i}
                  className="arena-ambient-spore absolute bottom-2 rounded-full"
                  style={{
                    left: p.left,
                    width: `${p.size + 1}px`,
                    height: `${p.size + 1}px`,
                    backgroundColor: visual.accentHex,
                    boxShadow: `0 0 10px ${visual.accentHex}`,
                    animationDelay: p.delay,
                    animationDuration: p.duration,
                  }}
                />
              ))}

            {visual.overlayKind === 'mist' && (
              <>
                <div
                  className="arena-ambient-mist absolute inset-x-[-20%] bottom-0 h-28 opacity-45"
                  style={{
                    background: `radial-gradient(ellipse at 30% 80%, ${visual.accentHex}55, transparent 65%), radial-gradient(ellipse at 75% 70%, ${visual.accentHex}44, transparent 60%)`,
                  }}
                />
                {PARTICLE_SEEDS.slice(0, 6).map((p, i) => (
                  <span
                    key={i}
                    className="arena-ambient-spore absolute bottom-4 rounded-full opacity-70"
                    style={{
                      left: p.left,
                      width: `${p.size}px`,
                      height: `${p.size}px`,
                      backgroundColor: visual.accentHex,
                      boxShadow: `0 0 12px ${visual.accentHex}`,
                      animationDelay: p.delay,
                      animationDuration: p.duration,
                    }}
                  />
                ))}
              </>
            )}

            {visual.overlayKind === 'sunbeams' && (
              <div
                className="arena-ambient-sunbeam absolute inset-0 opacity-35"
                style={{
                  background:
                    'linear-gradient(115deg, transparent 15%, rgba(250,204,21,0.22) 32%, transparent 48%, rgba(254,240,138,0.16) 66%, transparent 82%)',
                }}
              />
            )}
          </div>
        )}

        {/* Measured Contrast Scrim for Crisp WCAG AA Readability */}
        <div className={`absolute inset-0 bg-gradient-to-t ${visual.vignetteTint}`} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#010a13]/85 via-[#010a13]/35 to-transparent" />

        {/* Top Row: Clean Unboxed Location Telemetry + Switcher Button */}
        <div className="absolute top-3 left-4 right-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[11px] font-mono text-[#e2ecf8] drop-shadow">
            <span className="font-semibold text-[#facc15]">{location.regionTag}</span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className="text-slate-200 hidden sm:inline">{visual.overlayLabel}</span>
            {battlePassXpEarned > 0 && (
              <>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span className="text-[#0ac8b9] font-bold inline-flex items-center gap-1 tabular-nums">
                  <Trophy className="w-3 h-3 text-[#facc15]" />+{battlePassXpEarned} Pass XP
                </span>
              </>
            )}
          </div>

          {onToggleLocationPicker && (
            <button
              type="button"
              onClick={onToggleLocationPicker}
              className="min-h-[34px] px-3 py-1.5 rounded bg-[#010a13]/85 hover:bg-[#0f223d] border border-[#0ac8b9]/70 text-[#0ac8b9] text-xs font-semibold flex items-center gap-1.5 backdrop-blur-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>{locationPickerOpen ? 'Hide Locations' : 'Change Battlefield'}</span>
            </button>
          )}
        </div>

        {/* Bottom Content Overlay */}
        <div className="absolute bottom-3.5 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
          <div className="min-w-0 max-w-2xl">
            <h3 className="font-display font-bold text-xl sm:text-2xl text-[#f0e6d2] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] leading-tight truncate">
              {location.name}
            </h3>
            <p className="text-xs sm:text-sm text-[#dce5f2] drop-shadow mt-0.5 line-clamp-1">
              {location.atmosphere}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono shrink-0">
            <span className="text-[#0ac8b9] flex items-center gap-1 drop-shadow">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>
                {location.synergyPerkName}
                {synergyCount > 0 ? ` (${synergyCount} active)` : ''}
              </span>
            </span>

            {location.hazard ? (
              <span className="text-red-300 font-bold flex items-center gap-1 drop-shadow">
                <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                <span>{location.hazard.name}</span>
              </span>
            ) : (
              <span className="text-emerald-300 flex items-center gap-1 drop-shadow">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Standard Terrain</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
