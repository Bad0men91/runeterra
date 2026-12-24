import { SpellVfxStyleType, ElementalAuraType } from '../types';

export interface SpellVfxPreset {
  id: SpellVfxStyleType;
  name: string;
  icon: string;
  description: string;
  colors: string[];
  count: number;
  spread: number;
}

export const SPELL_VFX_PRESETS: Record<SpellVfxStyleType, SpellVfxPreset> = {
  flame_burst: {
    id: 'flame_burst',
    name: 'Infernal Drake Flame',
    icon: '🔥',
    description: 'Explosive Noxian crimson & solar orange fiery embers with smoke particles.',
    colors: ['#ef4444', '#f97316', '#fbbf24', '#dc2626', '#ffe4e6'],
    count: 22,
    spread: 95,
  },
  frost_shards: {
    id: 'frost_shards',
    name: 'Freljordian True-Ice Shards',
    icon: '❄️',
    description: 'Piercing cyan and glacial True-Ice crystal shatters.',
    colors: ['#38bdf8', '#7dd3fc', '#0284c7', '#e0f2fe', '#bae6fd'],
    count: 20,
    spread: 85,
  },
  celestial_radiance: {
    id: 'celestial_radiance',
    name: 'Solari & Demacian Radiance',
    icon: '✨',
    description: 'Luminous Targonian gold and Demacian dawn rays.',
    colors: ['#fde047', '#fef08a', '#c89b3c', '#ffffff', '#fef9c3'],
    count: 24,
    spread: 100,
  },
  arcane_runes: {
    id: 'arcane_runes',
    name: 'World Rune Arcane Surge',
    icon: '🔮',
    description: 'Swirling Ryze rune amethyst glyphs and pure arcane energy.',
    colors: ['#c084fc', '#a855f7', '#7e22ce', '#e9d5ff', '#0ac8b9'],
    count: 20,
    spread: 90,
  },
  shadow_tendrils: {
    id: 'shadow_tendrils',
    name: 'Void & Black Mist Tendrils',
    icon: '🌑',
    description: 'Abyssal Void amethyst motes with Shadow Isles mist.',
    colors: ['#581c87', '#3b0764', '#9f1239', '#1e1b4b', '#701a75'],
    count: 22,
    spread: 85,
  },
  storm_lightning: {
    id: 'storm_lightning',
    name: 'Hextech Pulse Lightning',
    icon: '⚡',
    description: 'Crackling Piltover Hextech cyan lightning bolts.',
    colors: ['#0ac8b9', '#22d3ee', '#06b6d4', '#e0f2fe', '#c89b3c'],
    count: 24,
    spread: 110,
  },
};

export const ELEMENTAL_AURA_PRESETS: { id: ElementalAuraType; name: string; icon: string; borderClass: string; desc: string }[] = [
  { id: 'none', name: 'No Aura', icon: '⚪', borderClass: 'border-[var(--line)]', desc: 'Standard subtle border.' },
  { id: 'gold', name: 'Shuriman Sun-Gold', icon: '✨', borderClass: 'aura-gold', desc: 'Ascended solar radiance.' },
  { id: 'flame', name: 'Infernal Drake Fire', icon: '🔥', borderClass: 'aura-flame', desc: 'Pulsing Ornn forge flames.' },
  { id: 'sapphire', name: 'Piltover Hextech Blue', icon: '💎', borderClass: 'aura-sapphire', desc: 'Deep Hextech crystal pulse.' },
  { id: 'void', name: 'Icathian Void Purple', icon: '🔮', borderClass: 'aura-void', desc: 'Shimmering Void amethyst.' },
  { id: 'emerald', name: 'Zaun Chem-Glow', icon: '🧪', borderClass: 'aura-emerald', desc: 'Radiant chemtech vitality.' },
  { id: 'lightning', name: 'Freljord Storm', icon: '⚡', borderClass: 'aura-lightning', desc: 'Crackling Volibear thunder.' },
  { id: 'blood', name: 'Noxian Hemomancy', icon: '🩸', borderClass: 'aura-blood', desc: 'Deep crimson Darkin battle trance.' },
  { id: 'celestial', name: 'Targonian Starlight', icon: '🌟', borderClass: 'aura-celestial', desc: 'Blinding Aspect luminescence.' },
];

export function triggerSpellVfx(
  x: number,
  y: number,
  style: SpellVfxStyleType | undefined,
  triggerBurst: (x: number, y: number, opts?: { count?: number; spread?: number; colors?: string[] }) => void
) {
  const preset = style ? SPELL_VFX_PRESETS[style] : SPELL_VFX_PRESETS.celestial_radiance;
  triggerBurst(x, y, {
    count: preset.count,
    spread: preset.spread,
    colors: preset.colors,
  });
}
