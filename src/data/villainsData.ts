import { Villain, VillainAbilitySlot, VillainThreatTier } from '../types';
import { VILLAINS_PART_1 } from './villainsDataPart1';
import { VILLAINS_PART_2 } from './villainsDataPart2';
import { VILLAINS_PART_3 } from './villainsDataPart3';

export const CANON_VILLAINS: Villain[] = [
  ...VILLAINS_PART_1,
  ...VILLAINS_PART_2,
  ...VILLAINS_PART_3,
];

export const VILLAIN_REGIONS = [
  'Noxus',
  'Shadow Isles',
  'The Void',
  'Zaun',
  'Shurima',
  'Ionia',
  'Demacia',
  'Freljord',
  'Bilgewater',
  'Piltover',
  'Mount Targon',
  'Ixtal',
  'Bandle City',
  'Runeterra',
] as const;

export const VILLAIN_THREAT_TIERS: VillainThreatTier[] = [
  'World-Ender',
  'Cataclysmic',
  'High Warlord',
  'Regional Menace',
];

export const VILLAIN_ALIGNMENTS = [
  'Lawful Evil',
  'Neutral Evil',
  'Chaotic Evil',
  'Chaotic Neutral (Dark)',
] as const;

export const VILLAIN_ABILITY_SLOTS: VillainAbilitySlot[] = [
  'Passive',
  'Q',
  'W',
  'E',
  'R (Ultimate)',
  'Lair Action',
  'Legendary Action',
];

export const THREAT_RANK: Record<VillainThreatTier, number> = {
  'World-Ender': 4,
  'Cataclysmic': 3,
  'High Warlord': 2,
  'Regional Menace': 1,
};

export function parseCrNumber(cr: string): number {
  const match = String(cr || '').match(/(\d+(\.\d+)?)/);
  return match ? parseFloat(match[1]) : 0;
}

export function getDefaultVillainThreatLevel(villain: Villain): number {
  if (typeof villain.threatLevel === 'number' && !Number.isNaN(villain.threatLevel)) {
    return Math.max(0, Math.min(100, Math.round(villain.threatLevel)));
  }
  const cr = parseCrNumber(villain.cr);
  switch (villain.threatTier) {
    case 'World-Ender':
      return Math.min(100, Math.max(88, Math.round(82 + cr * 0.7)));
    case 'Cataclysmic':
      return Math.min(88, Math.max(68, Math.round(58 + cr * 1.1)));
    case 'High Warlord':
      return Math.min(70, Math.max(46, Math.round(36 + cr * 1.6)));
    case 'Regional Menace':
    default:
      return Math.min(48, Math.max(24, Math.round(18 + cr * 2.1)));
  }
}

export interface ThreatLevelMeta {
  label: 'Dormant' | 'Rising' | 'Severe' | 'Critical' | 'Apocalyptic';
  barClass: string;
  textClass: string;
  glowClass: string;
}

export function getThreatLevelMeta(level: number): ThreatLevelMeta {
  const clamped = Math.max(0, Math.min(100, Math.round(level)));
  if (clamped >= 90) {
    return {
      label: 'Apocalyptic',
      barClass: 'bg-gradient-to-r from-red-600 via-rose-500 to-fuchsia-500',
      textClass: 'text-rose-300',
      glowClass: 'shadow-[0_0_8px_rgba(244,63,94,0.65)]',
    };
  }
  if (clamped >= 75) {
    return {
      label: 'Critical',
      barClass: 'bg-gradient-to-r from-red-700 via-red-500 to-orange-400',
      textClass: 'text-red-300',
      glowClass: 'shadow-[0_0_6px_rgba(239,68,68,0.55)]',
    };
  }
  if (clamped >= 50) {
    return {
      label: 'Severe',
      barClass: 'bg-gradient-to-r from-amber-600 via-orange-500 to-amber-400',
      textClass: 'text-amber-300',
      glowClass: 'shadow-[0_0_6px_rgba(245,158,11,0.45)]',
    };
  }
  if (clamped >= 25) {
    return {
      label: 'Rising',
      barClass: 'bg-gradient-to-r from-yellow-600 to-amber-400',
      textClass: 'text-yellow-300',
      glowClass: '',
    };
  }
  return {
    label: 'Dormant',
    barClass: 'bg-gradient-to-r from-cyan-700 to-[#0ac8b9]',
    textClass: 'text-[#0ac8b9]',
    glowClass: '',
  };
}

