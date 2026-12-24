import { Character } from '../types';

export type AlignmentTierId =
  | 'true_villain'
  | 'ruthless'
  | 'shadow_touched'
  | 'balanced'
  | 'noble'
  | 'valiant'
  | 'true_champion';

export interface AlignmentTierMeta {
  id: AlignmentTierId;
  label: string;
  shortLabel: string;
  description: string;
  accentHex: string;
  textClass: string;
  borderClass: string;
  barGradient: string;
  vfxGlowClass: string;
  perkUnlocked: 'champion' | 'villain' | null;
  perkSummary: string;
}

export const ALIGNMENT_MIN = -100;
export const ALIGNMENT_MAX = 100;

export function clampAlignmentScore(score: number | undefined | null): number {
  const n = typeof score === 'number' && Number.isFinite(score) ? Math.round(score) : 0;
  return Math.max(ALIGNMENT_MIN, Math.min(ALIGNMENT_MAX, n));
}

export function getAlignmentTier(rawScore: number | undefined | null): AlignmentTierMeta {
  const score = clampAlignmentScore(rawScore);

  if (score >= 100) {
    return {
      id: 'true_champion',
      label: 'True Champion',
      shortLabel: 'True Champion',
      description: 'Radiant paragon of Runeterra. Your selfless deeds inspire legions.',
      accentHex: '#0ac8b9',
      textClass: 'text-[#7ef9ee]',
      borderClass: 'border-[#0ac8b9]',
      barGradient: 'from-[#0ac8b9] via-[#38bdf8] to-[#facc15]',
      vfxGlowClass: 'vfx-align-champion',
      perkUnlocked: 'champion',
      perkSummary: 'Permanent +1 Strength unlocked on your Champion sheet!',
    };
  }
  if (score >= 55) {
    return {
      id: 'valiant',
      label: 'Valiant Protector',
      shortLabel: 'Valiant',
      description: 'Stalwart defender of the innocent. Approaching True Champion (+100).',
      accentHex: '#38bdf8',
      textClass: 'text-sky-300',
      borderClass: 'border-sky-400/80',
      barGradient: 'from-sky-500 to-cyan-300',
      vfxGlowClass: 'vfx-align-valiant',
      perkUnlocked: null,
      perkSummary: 'Reach +100 for permanent +1 Strength (True Champion).',
    };
  }
  if (score >= 18) {
    return {
      id: 'noble',
      label: 'Noble Wanderer',
      shortLabel: 'Noble',
      description: 'Leaning toward mercy, honor, and protecting allies across the realm.',
      accentHex: '#2dd4bf',
      textClass: 'text-teal-300',
      borderClass: 'border-teal-500/70',
      barGradient: 'from-teal-500 to-cyan-400',
      vfxGlowClass: '',
      perkUnlocked: null,
      perkSummary: 'Heroic deeds move you toward True Champion (+1 STR at +100).',
    };
  }
  if (score <= -100) {
    return {
      id: 'true_villain',
      label: 'True Villain',
      shortLabel: 'True Villain',
      description: 'Ruler of ruthless ambition. Runeterra trembles at your cunning.',
      accentHex: '#f43f5e',
      textClass: 'text-rose-300',
      borderClass: 'border-rose-500',
      barGradient: 'from-purple-700 via-rose-600 to-red-500',
      vfxGlowClass: 'vfx-align-villain',
      perkUnlocked: 'villain',
      perkSummary: 'Permanent +1 Intelligence unlocked on your Champion sheet!',
    };
  }
  if (score <= -55) {
    return {
      id: 'ruthless',
      label: 'Ruthless Schemer',
      shortLabel: 'Ruthless',
      description: 'Merciless and calculating. Approaching True Villain (-100).',
      accentHex: '#e11d48',
      textClass: 'text-red-300',
      borderClass: 'border-red-500/80',
      barGradient: 'from-red-700 to-rose-500',
      vfxGlowClass: 'vfx-align-ruthless',
      perkUnlocked: null,
      perkSummary: 'Reach -100 for permanent +1 Intelligence (True Villain).',
    };
  }
  if (score <= -18) {
    return {
      id: 'shadow_touched',
      label: 'Shadow-Touched',
      shortLabel: 'Shadow',
      description: 'Willing to bend oaths and exploit weakness when power calls.',
      accentHex: '#a855f7',
      textClass: 'text-purple-300',
      borderClass: 'border-purple-500/70',
      barGradient: 'from-purple-600 to-rose-500',
      vfxGlowClass: '',
      perkUnlocked: null,
      perkSummary: 'Wicked deeds move you toward True Villain (+1 INT at -100).',
    };
  }

  return {
    id: 'balanced',
    label: 'Balanced Soul',
    shortLabel: 'Balanced',
    description: 'Walking the razor line between Champion light and Villain shadow.',
    accentHex: '#c89b3c',
    textClass: 'text-[#f0e6d2]',
    borderClass: 'border-[#c89b3c]/70',
    barGradient: 'from-[#c89b3c] to-[#facc15]',
    vfxGlowClass: '',
    perkUnlocked: null,
    perkSummary: 'Max Champion (+100): +1 STR · Max Villain (-100): +1 INT.',
  };
}

/**
 * Applies or swaps the permanent Max-Alignment stat perk on a Character sheet
 * cleanly and idempotently (never double-stacks +1 STR or +1 INT).
 */
export function syncAlignmentPerkToCharacter(
  character: Character,
  newScore: number
): { updated: Character; changed: boolean; notice: string | null } {
  const clamped = clampAlignmentScore(newScore);
  const desiredPerk: 'champion' | 'villain' | null =
    clamped >= 100 ? 'champion' : clamped <= -100 ? 'villain' : null;
  const currentPerk = character.coopAlignmentPerk || null;

  if (desiredPerk === currentPerk) {
    return { updated: character, changed: false, notice: null };
  }

  const nextStats = { ...(character.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }) };

  // Revert previous max-alignment perk only if switching away from it
  if (currentPerk === 'champion') {
    nextStats.str = Math.max(1, (nextStats.str || 10) - 1);
  } else if (currentPerk === 'villain') {
    nextStats.int = Math.max(1, (nextStats.int || 10) - 1);
  }

  let notice: string | null = null;
  if (desiredPerk === 'champion') {
    nextStats.str = (nextStats.str || 10) + 1;
    notice = 'TRUE CHAMPION UNLOCKED! Permanent +1 Strength granted to your character sheet!';
  } else if (desiredPerk === 'villain') {
    nextStats.int = (nextStats.int || 10) + 1;
    notice = 'TRUE VILLAIN UNLOCKED! Permanent +1 Intelligence granted to your character sheet!';
  }

  return {
    updated: {
      ...character,
      stats: nextStats,
      coopAlignmentPerk: desiredPerk,
      updatedAt: new Date().toISOString(),
    },
    changed: true,
    notice,
  };
}

/**
 * Classifies a Solo/Co-op story choice's moral alignment delta when no explicit
 * alignmentDelta is authored, based on heroic vs ruthless intent keywords.
 */
export function inferStoryChoiceAlignmentDelta(label: string, sublabel?: string): number {
  const text = `${label || ''} ${sublabel || ''}`.toLowerCase();
  if (
    /(protect|save|rescue|heal|shield|mercy|spare|defend|help|free|rally|comfort|honor|sacrifice yourself|warn|donate|share)/.test(
      text
    )
  ) {
    return 14;
  }
  if (
    /(execute|kill|leave them|let .* die|betray|extort|steal|burn|crush|threaten|blackmail|bribe|loot the|abandon|ruthless|dark pact|sacrifice them|seize)/.test(
      text
    )
  ) {
    return -16;
  }
  return 0;
}
