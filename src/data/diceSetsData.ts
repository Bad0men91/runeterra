export type DiceRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Limited Edition';
export type DiceVfxEffect = 'dragon_embers' | 'golden_shockwave' | 'lich_lightning' | 'celestial_glitter' | 'infernal_fire' | 'hellfire_void' | 'rainbow_stardust' | 'clean_sparks';
export type DiceSoundProfile = 'heavy_dragon' | 'ancient_stone' | 'spectral_chime' | 'crystal_harp' | 'volcanic_blast' | 'iron_clang' | 'starlight_magic' | 'resin_classic';

export interface DiceCustomizationSettings {
  setId: string;
  customVfx?: DiceVfxEffect;
  customSound?: DiceSoundProfile;
  customEdgeColor?: string;
  trayStyle?: string; // 'silver_royal' | 'dark_oak' | 'midnight_velvet' | 'obsidian_slab' | 'dragonscale'
  soundEnabled: boolean;
  soundVolume: number; // 0 to 1
}

export interface DiceTrayDef {
  id: string;
  name: string;
  floorColor: number;
  rimColor: number;
  roughness: number;
  metalness: number;
  badge: string;
  icon: string;
}

export const DICE_TRAYS: DiceTrayDef[] = [
  { id: 'silver_royal', name: 'Piltover Hextech Brass & Cobalt', floorColor: 0x0b192c, rimColor: 0xc89b3c, roughness: 0.2, metalness: 0.85, badge: 'Hextech', icon: '⚙️' },
  { id: 'dark_oak', name: 'Bilgewater Kraken-Oak Table', floorColor: 0x271911, rimColor: 0xc89b3c, roughness: 0.7, metalness: 0.15, badge: 'Bilgewater', icon: '⚓' },
  { id: 'midnight_velvet', name: 'Targonian Starlight Velvet', floorColor: 0x1e1b4b, rimColor: 0x0ac8b9, roughness: 0.85, metalness: 0.1, badge: 'Targon', icon: '🟣' },
  { id: 'obsidian_slab', name: 'Immortal Bastion Noxian Iron', floorColor: 0x09090b, rimColor: 0xdc2626, roughness: 0.1, metalness: 0.9, badge: 'Noxus', icon: '🩸' },
  { id: 'dragonscale', name: 'Zaun Chem-Vault Emerald', floorColor: 0x052e16, rimColor: 0x22c55e, roughness: 0.45, metalness: 0.35, badge: 'Zaun', icon: '🧪' },
];

export interface DiceSetDef {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  rarity: DiceRarity;
  isFeatured?: boolean;
  isLimitedEdition?: boolean;
  badge?: string;
  bodyTexture?: string; // Image path for textured polyhedron body
  nat20Emblem?: string; // Custom image emblem for the Nat 20 face!
  bodyColor: number;
  edgeColor: number;
  textColor: string;
  glowColor: number;
  roughness: number;
  metalness: number;
  vfxEffect: DiceVfxEffect;
  soundProfile: DiceSoundProfile;
  previewGradient: string;
  priceGold?: number; // Cost or unlocked
}

export const DICE_SETS: DiceSetDef[] = [
  {
    id: 'starlight_rainbow',
    name: 'Star Guardian Prismatic',
    subtitle: 'Limited Edition Targonian Comet',
    description: 'Forged in the tail of Aurelion Sol’s cosmic comet passing over Mount Targon. Cascading prismatic hues studded with celestial stardust, crowned by the First Star emblem.',
    rarity: 'Limited Edition',
    isLimitedEdition: true,
    isFeatured: true,
    badge: '⭐ LIMITED EDITION ⭐',
    bodyTexture: '/assets/aistudio/4d50bfb0-af66-4c26-a470-fb4af56ba078_e965020c.jpg',
    nat20Emblem: '/assets/aistudio/cc0f442c-0f3d-4d2c-8985-2bce9a339b73_1c20fda0.jpg',
    bodyColor: 0xffffff,
    edgeColor: 0xfef08a,
    textColor: '#ffffff',
    glowColor: 0xec4899,
    roughness: 0.12,
    metalness: 0.2,
    vfxEffect: 'rainbow_stardust',
    soundProfile: 'starlight_magic',
    previewGradient: 'from-pink-500 via-amber-400 via-emerald-400 to-indigo-600',
    priceGold: 0,
  },
  {
    id: 'aurum_drake',
    name: 'Shuriman Sun-Disc & Elder Drake',
    subtitle: 'Featured Ascended Legendary',
    description: 'Minted from gilded Sun-Disc bullion and molted Elder Dragon scales. Emits a radiant golden aura and displays the Sovereign Drake crest upon a Critical 20.',
    rarity: 'Legendary',
    isFeatured: true,
    badge: '👑 ASCENDED LEGENDARY',
    bodyTexture: '/assets/aistudio/982f4bba-f75d-43a1-8ea1-f4008d928b10_8cd6c8cd.jpg',
    nat20Emblem: '/assets/aistudio/nat20_090280a8.jpg',
    bodyColor: 0xc89b3c,
    edgeColor: 0xfffbeb,
    textColor: '#1a1300',
    glowColor: 0xf59e0b,
    roughness: 0.25,
    metalness: 0.65,
    vfxEffect: 'dragon_embers',
    soundProfile: 'heavy_dragon',
    previewGradient: 'from-amber-600 via-yellow-500 to-amber-700',
    priceGold: 0,
  },
  {
    id: 'runic_obsidian',
    name: 'Demacian Petricite & Hextech Gold',
    subtitle: 'Dauntless Vanguard Edition',
    description: 'Obsidian stone inlaid with molten Piltover gold and World Rune filigree. Topped with the Crossed Blades and Aegis crest of the Dauntless Vanguard.',
    rarity: 'Legendary',
    isFeatured: true,
    badge: '⚔️ VANGUARD',
    bodyTexture: '/assets/aistudio/39767024-855d-434c-8fee-fd74138911a8_0ec17fec.jpg',
    nat20Emblem: '/assets/aistudio/obsidiannat20_647e748a.jpg',
    bodyColor: 0x09090b,
    edgeColor: 0xc89b3c,
    textColor: '#fde047',
    glowColor: 0x0ac8b9,
    roughness: 0.15,
    metalness: 0.5,
    vfxEffect: 'golden_shockwave',
    soundProfile: 'ancient_stone',
    previewGradient: 'from-slate-950 via-amber-900/60 to-cyan-950',
    priceGold: 0,
  },
  {
    id: 'lich_soul',
    name: 'Shadow Isles Black Mist & Chemtech',
    subtitle: 'Ruined Lantern Relic',
    description: 'Haunted marble veined with spectral Harrowing energy and Zaunite chem-glow. Rolling a Nat 20 unleashes the spectral Skull of Thresh’s Lantern.',
    rarity: 'Epic',
    badge: '💀 BLACK MIST',
    bodyTexture: '/assets/aistudio/758ac3a7-888b-45aa-b5b4-1cf0dd409cd2_1f078bde.jpg',
    nat20Emblem: '/assets/aistudio/deathskull_988137c8.jpg',
    bodyColor: 0xf1f5f9,
    edgeColor: 0x22c55e,
    textColor: '#052e16',
    glowColor: 0x4ade80,
    roughness: 0.18,
    metalness: 0.35,
    vfxEffect: 'lich_lightning',
    soundProfile: 'spectral_chime',
    previewGradient: 'from-emerald-950 via-slate-900 to-teal-900',
    priceGold: 0,
  },
  {
    id: 'celestial_unicorn',
    name: 'Soraka’s Astral Starchild',
    subtitle: 'Ionian Spirit Blossom Pearl',
    description: 'Shimmering iridescent mother-of-pearl blessed by Soraka atop Mount Targon. The Celestial Unicorn crest heralds divine healing and miraculous fate.',
    rarity: 'Legendary',
    badge: '🦄 CELESTIAL',
    bodyTexture: '/assets/aistudio/cc8b49cd-0be6-4ab6-bf34-12e9049a9ea2_e187904c.jpg',
    nat20Emblem: '/assets/aistudio/unicornnat20_5664d707.jpg',
    bodyColor: 0xf8fafc,
    edgeColor: 0xe2e8f0,
    textColor: '#0f172a',
    glowColor: 0xa855f7,
    roughness: 0.12,
    metalness: 0.3,
    vfxEffect: 'celestial_glitter',
    soundProfile: 'crystal_harp',
    previewGradient: 'from-purple-950 via-fuchsia-900/30 to-indigo-900',
    priceGold: 0,
  },
  {
    id: 'phoenix_magma',
    name: 'Ornn’s Hearth-Home Forge',
    subtitle: 'Infernal Drake Magma',
    description: 'Chiseled from the volcanic anvil of Ornn’s Hearth-Home. Incandescent basalt fractures ignite with Infernal Drake flame upon rolling twenty.',
    rarity: 'Epic',
    badge: '🔥 FORGE-GOD',
    bodyTexture: '/assets/aistudio/d754a7b9-a275-4e9c-bedd-18907c319321_10963449.jpg',
    nat20Emblem: '/assets/aistudio/5fc5f990-60a8-4118-bdff-d29a48c3e29a_4e63938c.jpg',
    bodyColor: 0x18181b,
    edgeColor: 0xf97316,
    textColor: '#ffedd5',
    glowColor: 0xea580c,
    roughness: 0.28,
    metalness: 0.4,
    vfxEffect: 'infernal_fire',
    soundProfile: 'volcanic_blast',
    previewGradient: 'from-red-950 via-orange-900 to-amber-950',
    priceGold: 0,
  },
  {
    id: 'abyssal_fiend',
    name: 'Darkin & Noxian Crimson',
    subtitle: 'Immortal Bastion Blood-Iron',
    description: 'Dark scarred Noxian steel steeped in Darkin hemomancy. Crimson fissures pulse with battlefield fury, culminating in the horned Abyssal Crest.',
    rarity: 'Rare',
    badge: '🩸 DARKIN',
    bodyTexture: '/assets/aistudio/watermarked_img_5864885688505567987_be0807b1.jpg',
    nat20Emblem: '/assets/aistudio/devilnat20_d74439e9.jpg',
    bodyColor: 0x09090b,
    edgeColor: 0xef4444,
    textColor: '#fee2e2',
    glowColor: 0xdc2626,
    roughness: 0.22,
    metalness: 0.6,
    vfxEffect: 'hellfire_void',
    soundProfile: 'iron_clang',
    previewGradient: 'from-rose-950 via-neutral-900 to-red-950',
    priceGold: 0,
  },
  {
    id: 'platinum_classic',
    name: 'Hextech Cobalt & Gold Classic',
    subtitle: 'Piltover Academy Standard',
    description: 'Translucent cobalt Hextech crystal edged in brushed Piltover gold. The crisp, iconic tabletop classic of Runeterra.',
    rarity: 'Common',
    badge: '⚙️ HEXTECH',
    bodyColor: 0x0f2744,
    edgeColor: 0x0ac8b9,
    textColor: '#f8fafc',
    glowColor: 0x0ac8b9,
    roughness: 0.18,
    metalness: 0.5,
    vfxEffect: 'clean_sparks',
    soundProfile: 'resin_classic',
    previewGradient: 'from-cyan-950 via-slate-900 to-amber-950/60',
    priceGold: 0,
  },
];

export const DEFAULT_DICE_SETTINGS: DiceCustomizationSettings = {
  setId: 'starlight_rainbow',
  soundEnabled: true,
  soundVolume: 0.8,
};
