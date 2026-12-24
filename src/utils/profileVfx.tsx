import React from 'react';
import { ProfileVfxId } from '../types';

export interface ProfileVfxPreset {
  id: ProfileVfxId;
  name: string;
  tagline: string;
  accentHex: string;
  badgeText: string;
  avatarRingClass: string;
  cardAuraClass: string;
  tokenAuraClass: string;
  nameGlowClass: string;
}

export const PROFILE_VFX_PRESETS: ProfileVfxPreset[] = [
  {
    id: 'none',
    name: 'Classic Hextech',
    tagline: 'Clean Runeterra brass border with no aura',
    accentHex: '#c89b3c',
    badgeText: 'Classic',
    avatarRingClass: 'border-2 border-[#c89b3c]',
    cardAuraClass: 'border-[#1e3550]',
    tokenAuraClass: 'border-2 border-[#c89b3c] shadow-[0_0_12px_rgba(200,155,60,0.45)]',
    nameGlowClass: 'text-[#f0e6d2]',
  },
  {
    id: 'hextech_pulse',
    name: 'Hextech Surge',
    tagline: 'Pulsing cyan Piltover arcane ring & shimmer',
    accentHex: '#0ac8b9',
    badgeText: 'Hextech',
    avatarRingClass: 'border-2 border-[#0ac8b9] vfx-avatar-hextech',
    cardAuraClass: 'border-[#0ac8b9]/75 shadow-[0_0_22px_rgba(10,200,185,0.22)]',
    tokenAuraClass: 'border-2 border-[#0ac8b9] vfx-avatar-hextech',
    nameGlowClass: 'text-[#7ef9ee] drop-shadow-[0_0_8px_rgba(10,200,185,0.65)]',
  },
  {
    id: 'golden_ascendant',
    name: 'Sun Disc Ascendant',
    tagline: 'Radiant Shuriman gold halo & royal luminance',
    accentHex: '#facc15',
    badgeText: 'Ascendant',
    avatarRingClass: 'border-2 border-[#facc15] vfx-avatar-gold',
    cardAuraClass: 'border-[#facc15]/80 shadow-[0_0_24px_rgba(250,204,21,0.24)]',
    tokenAuraClass: 'border-2 border-[#facc15] vfx-avatar-gold',
    nameGlowClass: 'text-[#fde047] drop-shadow-[0_0_8px_rgba(250,204,21,0.7)]',
  },
  {
    id: 'void_rift',
    name: 'Void Rift',
    tagline: 'Crackling violet Icathian rift aura',
    accentHex: '#a855f7',
    badgeText: 'Void',
    avatarRingClass: 'border-2 border-purple-400 vfx-avatar-void',
    cardAuraClass: 'border-purple-500/80 shadow-[0_0_24px_rgba(168,85,247,0.28)]',
    tokenAuraClass: 'border-2 border-purple-400 vfx-avatar-void',
    nameGlowClass: 'text-purple-200 drop-shadow-[0_0_9px_rgba(168,85,247,0.85)]',
  },
  {
    id: 'freljord_frost',
    name: 'True Ice Aura',
    tagline: 'Crystalline glacial frost ring from the Freljord',
    accentHex: '#38bdf8',
    badgeText: 'True Ice',
    avatarRingClass: 'border-2 border-sky-300 vfx-avatar-frost',
    cardAuraClass: 'border-sky-400/75 shadow-[0_0_22px_rgba(56,189,248,0.26)]',
    tokenAuraClass: 'border-2 border-sky-300 vfx-avatar-frost',
    nameGlowClass: 'text-sky-200 drop-shadow-[0_0_8px_rgba(56,189,248,0.8)]',
  },
  {
    id: 'infernal_ember',
    name: 'Infernal Cinder',
    tagline: 'Blazing crimson Noxian battle-flame halo',
    accentHex: '#f97316',
    badgeText: 'Infernal',
    avatarRingClass: 'border-2 border-orange-400 vfx-avatar-ember',
    cardAuraClass: 'border-orange-500/80 shadow-[0_0_24px_rgba(249,115,22,0.26)]',
    tokenAuraClass: 'border-2 border-orange-400 vfx-avatar-ember',
    nameGlowClass: 'text-orange-200 drop-shadow-[0_0_9px_rgba(249,115,22,0.8)]',
  },
  {
    id: 'spirit_blossom',
    name: 'Spirit Blossom',
    tagline: 'Ethereal Ionian rose-teal spirit luminescence',
    accentHex: '#f472b6',
    badgeText: 'Spirit',
    avatarRingClass: 'border-2 border-pink-400 vfx-avatar-blossom',
    cardAuraClass: 'border-pink-400/75 shadow-[0_0_24px_rgba(244,114,182,0.26)]',
    tokenAuraClass: 'border-2 border-pink-400 vfx-avatar-blossom',
    nameGlowClass: 'text-pink-200 drop-shadow-[0_0_8px_rgba(244,114,182,0.8)]',
  },
  {
    id: 'celestial_starlight',
    name: 'Targon Starlight',
    tagline: 'Orbiting cosmic indigo-gold astral halo',
    accentHex: '#818cf8',
    badgeText: 'Celestial',
    avatarRingClass: 'border-2 border-indigo-300 vfx-avatar-celestial',
    cardAuraClass: 'border-indigo-400/80 shadow-[0_0_26px_rgba(129,140,248,0.3)]',
    tokenAuraClass: 'border-2 border-indigo-300 vfx-avatar-celestial',
    nameGlowClass: 'text-indigo-200 drop-shadow-[0_0_9px_rgba(129,140,248,0.85)]',
  },
];

export function getProfileVfxPreset(vfxId?: ProfileVfxId | string | null): ProfileVfxPreset {
  return PROFILE_VFX_PRESETS.find((p) => p.id === vfxId) || PROFILE_VFX_PRESETS[0];
}

interface ProfileAvatarVfxProps {
  src?: string;
  name: string;
  vfxId?: ProfileVfxId | string | null;
  sizeClass?: string;
  showOnlineDot?: boolean;
  isOnline?: boolean;
}

export const ProfileAvatarVfx: React.FC<ProfileAvatarVfxProps> = ({
  src,
  name,
  vfxId,
  sizeClass = 'w-10 h-10',
  showOnlineDot = false,
  isOnline = false,
}) => {
  const preset = getProfileVfxPreset(vfxId);
  const hasOrbit = vfxId === 'celestial_starlight' || vfxId === 'golden_ascendant' || vfxId === 'void_rift';

  return (
    <div className={`relative shrink-0 ${sizeClass}`}>
      {hasOrbit && (
        <span
          aria-hidden="true"
          className="absolute -inset-1 rounded-full pointer-events-none vfx-orbit-ring"
          style={{
            borderColor: `${preset.accentHex}88`,
          }}
        />
      )}
      <div
        className={`relative w-full h-full rounded-full overflow-hidden bg-[#010a13] flex items-center justify-center font-display font-bold text-[#c89b3c] ${preset.avatarRingClass}`}
      >
        {src ? (
          <img
            src={src}
            alt={name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{(name || 'A').charAt(0).toUpperCase()}</span>
        )}
      </div>
      {showOnlineDot && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#020812] ${
            isOnline ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]' : 'bg-slate-600'
          }`}
        />
      )}
    </div>
  );
};
