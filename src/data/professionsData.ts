import { DowntimeProfession, CraftingRecipe } from '../types';

export interface CraftingMaterial {
  id: string;
  name: string;
  category: 'Metal & Ore' | 'Herb & Flora' | 'Monster Trophy' | 'Arcane Catalyst' | 'Tinkering Part' | 'Gem & Jewel' | 'Textile & Dye';
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Very Rare' | 'Legendary';
  description: string;
  valueGold: number;
}

export interface GatheringExpedition {
  id: string;
  name: string;
  skill: string;
  ability: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
  dc: number;
  timeRequired: string;
  location: string;
  description: string;
  possibleYields: { name: string; min: number; max: number }[];
}

export const CRAFTING_MATERIALS: CraftingMaterial[] = [
  // Metals & Ores
  { id: 'mat_steel', name: 'High-Carbon Steel Ingot', category: 'Metal & Ore', rarity: 'Common', description: 'Triple-refined industrial steel bars favored by town blacksmiths.', valueGold: 4 },
  { id: 'mat_dark_iron', name: 'Dark-Iron Ingot', category: 'Metal & Ore', rarity: 'Uncommon', description: 'Subterranean iron enriched with magnetic lodestone minerals.', valueGold: 10 },
  { id: 'mat_mithril', name: 'Mithril Ingot', category: 'Metal & Ore', rarity: 'Rare', description: 'Feather-light silvery ore that rings with pure musical harmony.', valueGold: 35 },
  { id: 'mat_adamantine', name: 'Refined Adamantine Slabs', category: 'Metal & Ore', rarity: 'Very Rare', description: 'Indestructible greenish-black meteoric metal smelted in dragonfire.', valueGold: 80 },
  { id: 'mat_meteoric_iron', name: 'Sky-Iron Meteorite Shard', category: 'Metal & Ore', rarity: 'Legendary', description: 'Star-fallen ore carrying celestial astral vibrations.', valueGold: 200 },

  // Herbs & Flora
  { id: 'mat_silverleaf', name: 'Silverleaf Petals', category: 'Herb & Flora', rarity: 'Common', description: 'Gleaming pale petals that glow softly under starlight.', valueGold: 3 },
  { id: 'mat_bitterroot', name: 'Bitterroot Stalk', category: 'Herb & Flora', rarity: 'Common', description: 'Medicinal root with antiseptic and wound-cauterizing properties.', valueGold: 2 },
  { id: 'mat_moonflower', name: 'Nocturnal Moonflower', category: 'Herb & Flora', rarity: 'Uncommon', description: 'Fragile twilight blossom containing potent soporific nectar.', valueGold: 8 },
  { id: 'mat_glowmoss', name: 'Sunken Vault Glowmoss', category: 'Herb & Flora', rarity: 'Uncommon', description: 'Bioluminescent subterranean lichen that absorbs arcane heat.', valueGold: 6 },
  { id: 'mat_giant_root', name: 'Giant Heart Root', category: 'Herb & Flora', rarity: 'Rare', description: 'Thick muscular tuber steeped in primal earth vitality.', valueGold: 25 },
  { id: 'mat_flame_blossom', name: 'Volcanic Flame-Blossom', category: 'Herb & Flora', rarity: 'Rare', description: 'Scarlet bloom that thrives in superheated volcanic craters.', valueGold: 30 },

  // Monster Trophies & Essences
  { id: 'mat_drake_scale', name: 'Red Drake Scale Plate', category: 'Monster Trophy', rarity: 'Uncommon', description: 'Tough chitinous reptilian scale impervious to flame.', valueGold: 15 },
  { id: 'mat_troll_blood', name: 'Troll Blood Droplet', category: 'Monster Trophy', rarity: 'Uncommon', description: 'Viscous regenerative ichor that never fully dries.', valueGold: 12 },
  { id: 'mat_wyvern_venom', name: 'Basilisk & Sump-Gromp Venom', category: 'Monster Trophy', rarity: 'Rare', description: 'Corrosive neurotoxic venom harvested from stinger and chem-toxin glands.', valueGold: 28 },
  { id: 'mat_manticore_blood', name: 'Noxian Basilisk Blood', category: 'Monster Trophy', rarity: 'Rare', description: 'Fierce crimson blood humming with predatory instinct.', valueGold: 32 },
  { id: 'mat_shadow_silk', name: 'Shadow-Silk Cocoon', category: 'Monster Trophy', rarity: 'Rare', description: 'Spun by abyssal cave-weavers; bends light around its weave.', valueGold: 25 },
  { id: 'mat_titan_bone', name: 'Titan Bone Dust', category: 'Monster Trophy', rarity: 'Very Rare', description: 'Crushed calcified remains of ancient primordial behemoths.', valueGold: 60 },
  { id: 'mat_phoenix_feather', name: 'Phoenix Down Feather', category: 'Monster Trophy', rarity: 'Legendary', description: 'Perpetually warm golden feather capable of reviving fallen souls.', valueGold: 180 },

  // Arcane Catalysts
  { id: 'mat_arcane_dust', name: 'Arcane Dust', category: 'Arcane Catalyst', rarity: 'Common', description: 'Residue gathered from discharged spell circles and broken enchantments.', valueGold: 5 },
  { id: 'mat_brimstone', name: 'Distilled Brimstone', category: 'Arcane Catalyst', rarity: 'Common', description: 'Purified sulfurous volcanic salt used as an ignition reagent.', valueGold: 4 },
  { id: 'mat_vortex_mote', name: 'Vortex Mote', category: 'Arcane Catalyst', rarity: 'Uncommon', description: 'Swirling condensed elemental wind held in a glass sphere.', valueGold: 18 },
  { id: 'mat_lightning_vapor', name: 'Bottled Lightning Vapor', category: 'Arcane Catalyst', rarity: 'Rare', description: 'Static-charged plasma trapped during peak mountain tempests.', valueGold: 30 },
  { id: 'mat_soul_gem', name: 'Charged Soul Gem', category: 'Arcane Catalyst', rarity: 'Rare', description: 'Resonant quartz holding distilled planar memories.', valueGold: 45 },
  { id: 'mat_eternal_flame', name: 'Eternal Flame Core', category: 'Arcane Catalyst', rarity: 'Very Rare', description: 'A self-sustaining ember born of elemental fire planes.', valueGold: 90 },

  // Tinkering & Mechanics
  { id: 'mat_clockwork_gears', name: 'Precision Clockwork Gears', category: 'Tinkering Part', rarity: 'Common', description: 'Milled brass cogwheels and counter-weighted escapement springs.', valueGold: 6 },
  { id: 'mat_tempered_rivets', name: 'Tempered Rivets & Springs', category: 'Tinkering Part', rarity: 'Common', description: 'Heat-treated fasteners and high-tension alloy wire.', valueGold: 3 },
  { id: 'mat_pneumatic_chamber', name: 'Pneumatic Pressure Cylinder', category: 'Tinkering Part', rarity: 'Uncommon', description: 'Sealed brass compression chamber tested to ten atmospheres.', valueGold: 20 },
  { id: 'mat_optics_lens', name: 'Ground Optical Quartz Lens', category: 'Tinkering Part', rarity: 'Uncommon', description: 'Magnifying prism ground with micro-millimeter precision.', valueGold: 16 },

  // Leather & Hides
  { id: 'mat_leather_wrap', name: 'Supple Leather Hilt Wrap', category: 'Monster Trophy', rarity: 'Common', description: 'Oil-tanned cowhide strips offering slip-free grip.', valueGold: 2 },
  { id: 'mat_reinforced_oak', name: 'Ironwood Plank', category: 'Herb & Flora', rarity: 'Common', description: 'Dense grain timber that rivals cast iron in hardness.', valueGold: 4 },
  { id: 'mat_wyrm_hide', name: 'Elemental Drake-Hide Padding', category: 'Monster Trophy', rarity: 'Very Rare', description: 'Supple yet impenetrable skin from Rift Elemental Drakes.', valueGold: 70 },

  // Textiles, Needles & Dyes (Tailoring)
  { id: 'mat_needle_bone', name: 'Carved Bone Needle & Thread Spool', category: 'Textile & Dye', rarity: 'Common', description: 'Fine needles filed from stag bone with beeswax-treated linen thread.', valueGold: 1 },
  { id: 'mat_needle_steel', name: "Master Tailor's Tempered Steel Needles", category: 'Textile & Dye', rarity: 'Uncommon', description: 'Precision steel needles housed in brass cylinders for tough hide and silk.', valueGold: 5 },
  { id: 'mat_bolt_linen', name: 'Bolt of Unbleached Common Linen', category: 'Textile & Dye', rarity: 'Common', description: 'Ten yards of durable, breathable cream linen woven on rustic town looms.', valueGold: 2 },
  { id: 'mat_bolt_wool', name: 'Bolt of Highland Mountain Wool', category: 'Textile & Dye', rarity: 'Common', description: 'Thick insulating wool sheared from highland flocks, rich in protective lanolin.', valueGold: 4 },
  { id: 'mat_bolt_silk', name: 'Bolt of Sylvan Mulberry Silk', category: 'Textile & Dye', rarity: 'Uncommon', description: 'Smooth, shimmering fabric favored by bards, mages, and high nobles.', valueGold: 12 },
  { id: 'mat_bolt_spidersilk', name: 'Bolt of Abyssal Shadow-Silk', category: 'Textile & Dye', rarity: 'Rare', description: 'Blade-resistant silk that bends light and dampens rustling noise.', valueGold: 45 },
  { id: 'mat_dye_crimson', name: 'Crimson Rose Alchemical Dye Pot', category: 'Textile & Dye', rarity: 'Common', description: 'Clay jar of scarlet mordant dye that never fades in rain or sunlight.', valueGold: 3 },
  { id: 'mat_dye_indigo', name: 'Royal Indigo Oceanic Dye Pot', category: 'Textile & Dye', rarity: 'Common', description: 'Deep midnight navy dye extracted from coastal woad and indigo plants.', valueGold: 4 },
  { id: 'mat_dye_viridian', name: 'Viridian Forest-Moss Dye Pot', category: 'Textile & Dye', rarity: 'Common', description: 'Woodland camouflage dye made from hemlock bark and lichen extract.', valueGold: 3 },
  { id: 'mat_dye_obsidian', name: 'Obsidian Velvet Black Dye Pot', category: 'Textile & Dye', rarity: 'Common', description: 'Ink-black iron-gall pigment favored for stealth cloaks and trousers.', valueGold: 4 },
  { id: 'mat_dye_saffron', name: 'Sun Saffron Gold Dye Pot', category: 'Textile & Dye', rarity: 'Uncommon', description: 'Fragrant golden pigment that gilds fabric in warm amber hues.', valueGold: 6 },
  { id: 'mat_dye_tyrian', name: 'Imperial Tyrian Purple Dye Vial', category: 'Textile & Dye', rarity: 'Rare', description: 'Legendary sovereign violet distilled from tens of thousands of murex shells.', valueGold: 20 },

  // Jewelcrafting & Goldsmithing
  { id: 'mat_gold_wire', name: 'Spool of 24-Karat Fine Gold Wire', category: 'Gem & Jewel', rarity: 'Common', description: 'Malleable ductile gold wire used for ring shanks, bezel settings, and filigree coils.', valueGold: 15 },
  { id: 'mat_silver_wire', name: 'Spool of Sterling Silver Wire', category: 'Gem & Jewel', rarity: 'Common', description: 'Lustrous silver wire with natural moon-aligned mana conductivity.', valueGold: 8 },
  { id: 'mat_mithril_filigree', name: 'Spool of Mithril Filigree Wire', category: 'Gem & Jewel', rarity: 'Rare', description: 'Supernaturally light, silver-white wire that never tarnishes or breaks.', valueGold: 40 },
  { id: 'mat_gem_ruby', name: 'Cut & Polished Fire Ruby (3 Carat)', category: 'Gem & Jewel', rarity: 'Uncommon', description: 'Deep crimson gemstone with brilliant faceting that sparkles like living ember.', valueGold: 30 },
  { id: 'mat_gem_sapphire', name: 'Faceted Royal Star Sapphire (4 Carat)', category: 'Gem & Jewel', rarity: 'Uncommon', description: 'Deep blue corundum with a distinct six-rayed star asterism.', valueGold: 35 },
  { id: 'mat_gem_emerald', name: 'Cut Emerald of the Deep Glade (3 Carat)', category: 'Gem & Jewel', rarity: 'Uncommon', description: 'Verdant green stone carrying primeval nature vibrations and vitality.', valueGold: 35 },
  { id: 'mat_gem_diamond', name: 'Flawless Brilliant-Cut Radiant Diamond (2 Carat)', category: 'Gem & Jewel', rarity: 'Rare', description: 'Hardest mineral known, facet-cut with 58 mathematically perfect angles.', valueGold: 70 },
  { id: 'mat_gem_moonstone', name: 'Iridescent Moonstone Cabochon', category: 'Gem & Jewel', rarity: 'Common', description: 'Smooth domed cabochon with adularescence that glows in the moonlight.', valueGold: 18 },

  // Backpacks, Satchels & Leathercraft Materials
  { id: 'mat_duck_canvas', name: 'Heavy Waxed Duck Canvas Bolt', category: 'Textile & Dye', rarity: 'Common', description: 'Dense, water-repellent duck cloth saturated with pine wax and beeswax.', valueGold: 4 },
  { id: 'mat_pack_buckles', name: 'Tempered Brass Pack Buckles & Eyelets', category: 'Tinkering Part', rarity: 'Common', description: 'Solid cast brass cinch buckles, D-rings, and rivet eyelets for expedition packs.', valueGold: 3 },
  { id: 'mat_frame_wood', name: 'Steam-Bent Hickory Pack Frame Stays', category: 'Herb & Flora', rarity: 'Common', description: 'Curved resilient hickory wood ribs shaped to mirror spinal curvature and distribute weight.', valueGold: 4 },
  { id: 'mat_waterproof_tallow', name: 'Waterproofing Mineral Wax Pot', category: 'Textile & Dye', rarity: 'Common', description: 'Melted paraffin and beeswax compound that seals seams against torrential rain.', valueGold: 2 }
];

export const GATHERING_EXPEDITIONS: GatheringExpedition[] = [
  {
    id: 'exp_mining',
    name: 'Deep Delve Ore Prospecting',
    skill: 'Athletics / Mining',
    ability: 'str',
    dc: 12,
    timeRequired: '1 Downtime Day (8 Hours)',
    location: 'Mount Targon Foothills & Hearth-Home Mines',
    description: 'Venture into abandoned mine shafts and volcanic fissures with picks and sledges to unearth raw vein ores.',
    possibleYields: [
      { name: 'High-Carbon Steel Ingot', min: 2, max: 5 },
      { name: 'Dark-Iron Ingot', min: 1, max: 3 },
      { name: 'Mithril Ingot', min: 0, max: 2 },
      { name: 'Refined Adamantine Slabs', min: 0, max: 1 }
    ]
  },
  {
    id: 'exp_forage',
    name: 'Primeval Canopy Herbal Forage',
    skill: 'Survival / Herbalism',
    ability: 'wis',
    dc: 11,
    timeRequired: '1 Downtime Day (6 Hours)',
    location: 'Emerald Sylvan Weald & Deep Glades',
    description: 'Track blooming flora, harvest subterranean glowmoss, and collect night-blooming blossoms under the canopy.',
    possibleYields: [
      { name: 'Silverleaf Petals', min: 2, max: 6 },
      { name: 'Bitterroot Stalk', min: 2, max: 5 },
      { name: 'Nocturnal Moonflower', min: 1, max: 3 },
      { name: 'Sunken Vault Glowmoss', min: 1, max: 4 }
    ]
  },
  {
    id: 'exp_hunting',
    name: 'Apex Beast Trophy Stalking',
    skill: 'Stealth / Nature',
    ability: 'dex',
    dc: 14,
    timeRequired: '1 Downtime Day (10 Hours)',
    location: 'Drake Crags & Murkwood Hollows',
    description: 'Stalk predatory Crimson Raptors, Noxian Basilisks, and Sump Gromps to harvest scales, venom glands, and trophies.',
    possibleYields: [
      { name: 'Red Drake Scale Plate', min: 1, max: 3 },
      { name: 'Troll Blood Droplet', min: 1, max: 2 },
      { name: 'Basilisk & Sump-Gromp Venom', min: 0, max: 2 },
      { name: 'Shadow-Silk Cocoon', min: 0, max: 2 }
    ]
  },
  {
    id: 'exp_arcane',
    name: 'Ley-Line Condensation & Scavenging',
    skill: 'Arcana / Investigation',
    ability: 'int',
    dc: 13,
    timeRequired: '1 Downtime Day (6 Hours)',
    location: 'Piltover Hex-Vault Faultlines & Shuriman Obelisks',
    description: 'Trap volatile ambient mana leaking from shattered obelisks and condense residual spell fallout into catalysts.',
    possibleYields: [
      { name: 'Arcane Dust', min: 2, max: 6 },
      { name: 'Distilled Brimstone', min: 2, max: 4 },
      { name: 'Vortex Mote', min: 1, max: 2 },
      { name: 'Bottled Lightning Vapor', min: 0, max: 1 }
    ]
  },
  {
    id: 'exp_salvage',
    name: 'Old Battlefield & Ruin Scavenge',
    skill: 'Investigation / Sleight',
    ability: 'int',
    dc: 10,
    timeRequired: '1 Downtime Day (4 Hours)',
    location: 'Sunken Vault Trenches & War Graves',
    description: 'Sift through wreckage, ruined war engines, and ancient armories for clockwork gears, rivets, and salvaged alloy.',
    possibleYields: [
      { name: 'High-Carbon Steel Ingot', min: 1, max: 3 },
      { name: 'Precision Clockwork Gears', min: 1, max: 4 },
      { name: 'Tempered Rivets & Springs', min: 2, max: 5 },
      { name: 'Pneumatic Pressure Cylinder', min: 0, max: 1 }
    ]
  },
  {
    id: 'exp_textiles',
    name: 'Wild Mulberry & Flax Harvest',
    skill: 'Nature / Survival',
    ability: 'wis',
    dc: 11,
    timeRequired: '1 Downtime Day (6 Hours)',
    location: 'Emerald Sylvan Weald & River Flats',
    description: 'Harvest raw flax stalks from fertile floodplains and delicate mulberry cocoons from ancient wild Ionian spirit-silkworm groves.',
    possibleYields: [
      { name: 'Bolt of Unbleached Common Linen', min: 2, max: 5 },
      { name: 'Bolt of Sylvan Mulberry Silk', min: 1, max: 3 },
      { name: 'Viridian Forest-Moss Dye Pot', min: 1, max: 2 },
      { name: 'Crimson Rose Alchemical Dye Pot', min: 0, max: 2 }
    ]
  },
  {
    id: 'exp_gem_panning',
    name: 'Subterranean River & Gem Panning',
    skill: 'Investigation / Mining',
    ability: 'dex',
    dc: 12,
    timeRequired: '1 Downtime Day (8 Hours)',
    location: 'Targonian Mountain Brooks & Ixtali Grottos',
    description: 'Sift cold alluvial river gravel with wooden sluice pans to uncover natural gold nuggets, silver veins, and raw corundum crystals.',
    possibleYields: [
      { name: 'Spool of Sterling Silver Wire', min: 1, max: 3 },
      { name: 'Spool of 24-Karat Fine Gold Wire', min: 1, max: 2 },
      { name: 'Iridescent Moonstone Cabochon', min: 1, max: 2 },
      { name: 'Cut & Polished Fire Ruby (3 Carat)', min: 0, max: 1 }
    ]
  }
];

export const PROFESSIONS_DATA: DowntimeProfession[] = [
  // 1. ALCHEMY & POTIONS
  {
    id: 'alchemy',
    name: 'Alchemical Brewing & Transmutation',
    category: 'alchemy',
    icon: '⚗️',
    ability: 'int',
    tools: 'Alchemist’s Alembic, Glass Vials, Mortar & Pestle, Crucible',
    desc: 'Brew potent combat draughts, curative cordials, volatile bombs, and transmutational elixirs.',
    lore: 'Rooted in the chem-laboratories of Zaun and Piltover’s Academy, Runeterra alchemy blends harvested monster extracts with distilled Hextech and Shimmer vapor.',
    recipes: [
      {
        id: 'rec_alc_1',
        name: 'Draught of Dragon Breath',
        professionId: 'alchemy',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Fire-Drake Ash', count: 2 },
          { name: 'Distilled Brimstone', count: 1 }
        ],
        dcCheck: 11,
        ability: 'int',
        costGold: 15,
        craftTime: '4 hours',
        outputItem: {
          name: 'Draught of Dragon Breath',
          type: 'potion',
          description: 'Drinking this potion allows the imbiber to exhale a 15-foot cone of fire dealing 3d6 fire damage as an action.'
        },
        desc: 'A bubbling crimson elixir that burns the throat and fills lungs with draconic heat.'
      },
      {
        id: 'rec_alc_2',
        name: 'Supreme Curative Elixir',
        professionId: 'alchemy',
        requiredRank: 'Journeyman',
        rarity: 'Rare',
        ingredients: [
          { name: 'Silverleaf Petals', count: 3 },
          { name: 'Troll Blood Droplet', count: 1 }
        ],
        dcCheck: 14,
        ability: 'int',
        costGold: 35,
        craftTime: '8 hours',
        outputItem: {
          name: 'Supreme Curative Elixir',
          type: 'potion',
          description: 'Instantly restores 4d8 + 8 Hit Points and neutralizes any poisons or blinded conditions.'
        },
        desc: 'A shimmering opalescent tonic that knits ruptured flesh and restores severed vitality.'
      },
      {
        id: 'rec_alc_3',
        name: 'Quick-Silver Mana Flask',
        professionId: 'alchemy',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Sunken Vault Glowmoss', count: 2 },
          { name: 'Arcane Dust', count: 2 }
        ],
        dcCheck: 11,
        ability: 'int',
        costGold: 20,
        craftTime: '3 hours',
        outputItem: {
          name: 'Quick-Silver Mana Flask',
          type: 'potion',
          description: 'Instantly replenishes 15 dynamic Mana points for immediate spellcasting.'
        },
        desc: 'An electric-blue bubbling draught that restores depleted arcane reserves.'
      },
      {
        id: 'rec_alc_4',
        name: 'Phial of Ghost-Step (Invisibility)',
        professionId: 'alchemy',
        requiredRank: 'Artisan',
        rarity: 'Very Rare',
        ingredients: [
          { name: 'Shadow-Silk Cocoon', count: 2 },
          { name: 'Silverleaf Petals', count: 2 }
        ],
        dcCheck: 16,
        ability: 'int',
        costGold: 65,
        craftTime: '12 hours',
        outputItem: {
          name: 'Phial of Ghost-Step',
          type: 'potion',
          description: 'Grants complete invisibility and silent footsteps for 10 minutes or until an attack is made.'
        },
        desc: 'Clear as mountain glass; when swallowed, ambient light bends smoothly around your form.'
      },
      {
        id: 'rec_alc_5',
        name: 'Elixir of the Colossus',
        professionId: 'alchemy',
        requiredRank: 'Master',
        rarity: 'Very Rare',
        ingredients: [
          { name: 'Giant Heart Root', count: 2 },
          { name: 'Noxian Basilisk Blood', count: 1 },
          { name: 'Titan Bone Dust', count: 1 }
        ],
        dcCheck: 18,
        ability: 'int',
        costGold: 120,
        craftTime: '24 hours',
        outputItem: {
          name: 'Elixir of the Colossus',
          type: 'potion',
          description: 'Increases size category by one, grants +4 to Strength score, and adds +2d6 damage to melee hits for 1 hour.'
        },
        desc: 'A heavy, throbbing draught that surges through veins with unstoppable primal strength.'
      },
      {
        id: 'rec_alc_6',
        name: 'Volatile Hellfire Flask',
        professionId: 'alchemy',
        requiredRank: 'Journeyman',
        rarity: 'Uncommon',
        ingredients: [
          { name: 'Distilled Brimstone', count: 3 },
          { name: 'Arcane Dust', count: 2 }
        ],
        dcCheck: 13,
        ability: 'int',
        costGold: 25,
        craftTime: '4 hours',
        outputItem: {
          name: 'Volatile Hellfire Flask',
          type: 'potion',
          description: 'Thrown weapon (20/60 ft). Explodes on impact for 4d6 fire damage in a 10-ft radius, igniting flammable ground for 2 turns.'
        },
        desc: 'A pressurized ceramic sphere filled with unstable combustion oil.'
      },
      {
        id: 'rec_alc_7',
        name: 'True Dragonheart Cordial',
        professionId: 'alchemy',
        requiredRank: 'Grandmaster',
        rarity: 'Legendary',
        ingredients: [
          { name: 'Phoenix Down Feather', count: 1 },
          { name: 'Titan Bone Dust', count: 2 },
          { name: 'Red Drake Scale Plate', count: 2 }
        ],
        dcCheck: 20,
        ability: 'int',
        costGold: 250,
        craftTime: '48 hours',
        outputItem: {
          name: 'True Dragonheart Cordial',
          type: 'potion',
          description: 'Permanently increases Max HP by +15 and grants complete immunity to Frightened condition and Fire damage for 24 hours.'
        },
        desc: 'The pinnacle of transmutational alchemy; liquid draconic majesty in a gold-filigree decanter.'
      }
    ]
  },

  // 2. BLACKSMITHING & WEAPONS
  {
    id: 'blacksmithing',
    name: 'Master Weaponsmithing & Bladecraft',
    category: 'blacksmithing',
    icon: '⚒️',
    ability: 'str',
    tools: 'Blacksmith’s Anvil, Heavy Sledgehammer, Quenching Trough, Forging Tongs',
    desc: 'Smelt refined ingots, silvered edges, and rare meteoric metals into balanced blades, polearms, and warhammers.',
    lore: 'From the volcanic anvil of Ornn’s Hearth-Home to Noxian foundries and Demacian petricite forges, weapon smithing is the martial backbone of Runeterra.',
    recipes: [
      {
        id: 'rec_bs_1',
        name: 'Folded Steel Broadsword',
        professionId: 'blacksmithing',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'High-Carbon Steel Ingot', count: 3 },
          { name: 'Supple Leather Hilt Wrap', count: 1 }
        ],
        dcCheck: 11,
        ability: 'str',
        costGold: 20,
        craftTime: '8 hours',
        outputItem: {
          name: 'Masterwork Steel Broadsword',
          type: 'weapon',
          description: '1d8 + 1 slashing damage (Versatile 1d10 + 1). Grants +1 to Attack and Damage rolls.'
        },
        desc: 'A perfectly weighted broadsword tempered across fifty folds of Demacian Vanguard steel.'
      },
      {
        id: 'rec_bs_2',
        name: 'Silvered Shadow-Stiletto',
        professionId: 'blacksmithing',
        requiredRank: 'Journeyman',
        rarity: 'Uncommon',
        ingredients: [
          { name: 'High-Carbon Steel Ingot', count: 2 },
          { name: 'Silverleaf Petals', count: 2 }
        ],
        dcCheck: 13,
        ability: 'dex',
        costGold: 35,
        craftTime: '6 hours',
        outputItem: {
          name: 'Silvered Shadow-Stiletto',
          type: 'weapon',
          description: '1d4 + 2 piercing damage (Finesse, Light, Thrown 20/60). Bypasses non-magical damage immunity on lycanthropes and fiends.'
        },
        desc: 'Needle-thin assassination blade electroplated with pure consecrated silver.'
      },
      {
        id: 'rec_bs_3',
        name: 'Runed Mithril Glaive',
        professionId: 'blacksmithing',
        requiredRank: 'Artisan',
        rarity: 'Rare',
        ingredients: [
          { name: 'Mithril Ingot', count: 3 },
          { name: 'Ironwood Plank', count: 1 },
          { name: 'Arcane Dust', count: 2 }
        ],
        dcCheck: 16,
        ability: 'str',
        costGold: 95,
        craftTime: '18 hours',
        outputItem: {
          name: 'Runed Mithril Glaive',
          type: 'weapon',
          description: '1d10 + 2 slashing damage (Reach, Two-Handed). Striking targets builds 1 Arcane Charge that discharges for +1d8 radiant damage.'
        },
        desc: 'Feather-light mithril polearm with a razor cutting edge that sings as it cleaves the air.'
      },
      {
        id: 'rec_bs_4',
        name: 'Dark-Iron Earthshaker Maul',
        professionId: 'blacksmithing',
        requiredRank: 'Journeyman',
        rarity: 'Uncommon',
        ingredients: [
          { name: 'Dark-Iron Ingot', count: 4 },
          { name: 'Supple Leather Hilt Wrap', count: 2 }
        ],
        dcCheck: 14,
        ability: 'str',
        costGold: 50,
        craftTime: '12 hours',
        outputItem: {
          name: 'Dark-Iron Earthshaker Maul',
          type: 'weapon',
          description: '2d6 + 2 bludgeoning damage (Heavy, Two-Handed). On critical hit, knocks target Large or smaller Prone.'
        },
        desc: 'A heavy block of dark iron etched with Ornn’s Hearth-Home runes of kinetic impact.'
      },
      {
        id: 'rec_bs_5',
        name: 'Adamantine Cleaver of the Behemoth',
        professionId: 'blacksmithing',
        requiredRank: 'Master',
        rarity: 'Very Rare',
        ingredients: [
          { name: 'Refined Adamantine Slabs', count: 5 },
          { name: 'Titan Bone Dust', count: 1 },
          { name: 'Supple Leather Hilt Wrap', count: 2 }
        ],
        dcCheck: 18,
        ability: 'str',
        costGold: 220,
        craftTime: '36 hours',
        outputItem: {
          name: 'Adamantine Cleaver of the Behemoth',
          type: 'weapon',
          description: '1d12 + 3 slashing damage (Heavy, Two-Handed). Automatically crits against inanimate objects and structures. Deals +2d6 vs Giants & Dragons.'
        },
        desc: 'A monolithic blade of black-green adamantine that shatters shields and severes siege timbers.'
      },
      {
        id: 'rec_bs_6',
        name: 'Sky-Iron Astral Greatsword',
        professionId: 'blacksmithing',
        requiredRank: 'Grandmaster',
        rarity: 'Legendary',
        ingredients: [
          { name: 'Sky-Iron Meteorite Shard', count: 1 },
          { name: 'Refined Adamantine Slabs', count: 3 },
          { name: 'Phoenix Down Feather', count: 1 }
        ],
        dcCheck: 21,
        ability: 'str',
        costGold: 450,
        craftTime: '60 hours',
        outputItem: {
          name: 'Sky-Iron Astral Greatsword',
          type: 'weapon',
          description: '2d6 + 4 slashing damage + 1d10 Force damage. Ignores physical armor and cuts through dimensional barriers (can sever planar tethers).'
        },
        desc: 'Forged from a fallen star; hums with astral resonance and leaves a trail of stardust.'
      }
    ]
  },

  // 3. ARMORCRAFTING & SHIELDS
  {
    id: 'armorsmithing',
    name: 'Armorcrafting & Shieldsmithing',
    category: 'armorsmithing',
    icon: '🛡️',
    ability: 'str',
    tools: 'Flanging Stakes, Plate Shears, Swage Blocks, Riveting Punches',
    desc: 'Craft heavy plate cuirasses, reinforced shields, dragonscale hauberks, and resilient tactical mail.',
    lore: 'Master armorers of Demacia, Noxus, and Hearth-Home shape steel, petricite, and monstrous hides to deflect Elder Drake claws and siege bolts.',
    recipes: [
      {
        id: 'rec_arm_1',
        name: 'Reinforced Steel Heater Shield',
        professionId: 'armorsmithing',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'High-Carbon Steel Ingot', count: 3 },
          { name: 'Ironwood Plank', count: 1 }
        ],
        dcCheck: 11,
        ability: 'str',
        costGold: 20,
        craftTime: '6 hours',
        outputItem: {
          name: 'Reinforced Steel Heater Shield',
          type: 'armor',
          description: '+2 AC Bonus. Can use reaction on a melee miss against you to shove attacker 5 feet back.'
        },
        desc: 'Curved triangular knight’s shield with embossed crest and tempered perimeter rim.'
      },
      {
        id: 'rec_arm_2',
        name: 'Dread-Iron Tower Pavise',
        professionId: 'armorsmithing',
        requiredRank: 'Journeyman',
        rarity: 'Uncommon',
        ingredients: [
          { name: 'Dark-Iron Ingot', count: 4 },
          { name: 'Ironwood Plank', count: 2 }
        ],
        dcCheck: 14,
        ability: 'str',
        costGold: 45,
        craftTime: '10 hours',
        outputItem: {
          name: 'Dread-Iron Tower Pavise',
          type: 'armor',
          description: '+3 AC Bonus. Can be deployed on ground as bonus action to grant half cover (+2 AC, +2 Dex saves) to you and adjacent ally.'
        },
        desc: 'A massive black iron pavise etched with warding sigils of ironbound discipline.'
      },
      {
        id: 'rec_arm_3',
        name: 'Emberforged Dragonscale Cuirass',
        professionId: 'armorsmithing',
        requiredRank: 'Journeyman',
        rarity: 'Rare',
        ingredients: [
          { name: 'High-Carbon Steel Ingot', count: 4 },
          { name: 'Red Drake Scale Plate', count: 2 }
        ],
        dcCheck: 15,
        ability: 'str',
        costGold: 85,
        craftTime: '16 hours',
        outputItem: {
          name: 'Emberforged Dragonscale Cuirass',
          type: 'armor',
          description: 'Base AC 15 + Dex (max 2). Grants complete resistance to Fire damage and +2 to saves vs Dragon Breath.'
        },
        desc: 'Interlocking crimson steel scales that deflect glancing blade strikes and absorb ambient heat.'
      },
      {
        id: 'rec_arm_4',
        name: 'Ionian Spirit-Silver Chainmail Shirt',
        professionId: 'armorsmithing',
        requiredRank: 'Artisan',
        rarity: 'Rare',
        ingredients: [
          { name: 'Mithril Ingot', count: 4 },
          { name: 'Supple Leather Hilt Wrap', count: 2 }
        ],
        dcCheck: 16,
        ability: 'dex',
        costGold: 130,
        craftTime: '20 hours',
        outputItem: {
          name: 'Ionian Spirit-Silver Chainmail Shirt',
          type: 'armor',
          description: 'Base AC 14 + Dex (max 2). Extremely light: no Strength requirement, and DOES NOT impose disadvantage on Stealth checks.'
        },
        desc: 'Rings of woven spirit-silver wire soft as silk yet resilient against puncture.'
      },
      {
        id: 'rec_arm_5',
        name: 'Adamantine Juggernaut Full-Plate',
        professionId: 'armorsmithing',
        requiredRank: 'Master',
        rarity: 'Very Rare',
        ingredients: [
          { name: 'Refined Adamantine Slabs', count: 8 },
          { name: 'Elemental Drake-Hide Padding', count: 2 }
        ],
        dcCheck: 19,
        ability: 'str',
        costGold: 320,
        craftTime: '40 hours',
        outputItem: {
          name: 'Adamantine Juggernaut Full-Plate',
          type: 'armor',
          description: 'Base AC 19. All critical hits against the wearer become normal hits. Grants damage reduction of 3 against non-magical kinetic damage.'
        },
        desc: 'The pinnacle of martial defense; black-green adamantine plates virtually impervious to kinetic destruction.'
      },
      {
        id: 'rec_arm_6',
        name: 'Aegis of the Sunken King',
        professionId: 'armorsmithing',
        requiredRank: 'Grandmaster',
        rarity: 'Legendary',
        ingredients: [
          { name: 'Refined Adamantine Slabs', count: 4 },
          { name: 'Phoenix Down Feather', count: 1 },
          { name: 'Sunken Vault Glowmoss', count: 3 }
        ],
        dcCheck: 21,
        ability: 'str',
        costGold: 480,
        craftTime: '55 hours',
        outputItem: {
          name: 'Aegis of the Sunken King',
          type: 'armor',
          description: '+4 AC Bonus. Grants advantage on all Saving Throws against spells and traps, and once per combat blinds all attacking foes within 15 ft.'
        },
        desc: 'A divine silver-adamantine shield that blinds aggressors with solar brilliance.'
      }
    ]
  },

  // 4. ARCANE ENCHANTING & RUNECRAFT
  {
    id: 'enchanting',
    name: 'Arcane Enchanting & Relic Infusion',
    category: 'enchanting',
    icon: '🔮',
    ability: 'int',
    tools: 'Enchanter’s Focusing Lens, Scribing Quills, Arcane Brazier, Soul Gems',
    desc: 'Imbue weapons, wands, rings, and cloaks with permanent magic properties, elemental damage, and spell storing.',
    lore: 'Enchanting channels raw ley-lines into material objects through intricate glyph matrices perfected by Targonian and Piltover arcane scholars.',
    recipes: [
      {
        id: 'rec_enc_1',
        name: 'Ring of Minor Warding',
        professionId: 'enchanting',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Arcane Dust', count: 2 },
          { name: 'High-Carbon Steel Ingot', count: 1 }
        ],
        dcCheck: 11,
        ability: 'int',
        costGold: 25,
        craftTime: '6 hours',
        outputItem: {
          name: 'Ring of Minor Warding',
          type: 'wondrous',
          description: 'Grants +1 bonus to all Saving Throws and +5 maximum HP.'
        },
        desc: 'A polished band glowing with a faint silver-blue protective barrier.'
      },
      {
        id: 'rec_enc_2',
        name: 'Wand of Arcane Ignition',
        professionId: 'enchanting',
        requiredRank: 'Journeyman',
        rarity: 'Uncommon',
        ingredients: [
          { name: 'Ironwood Plank', count: 1 },
          { name: 'Distilled Brimstone', count: 2 },
          { name: 'Arcane Dust', count: 2 }
        ],
        dcCheck: 14,
        ability: 'int',
        costGold: 45,
        craftTime: '8 hours',
        outputItem: {
          name: 'Wand of Arcane Ignition',
          type: 'weapon',
          description: 'Contains 7 charges. Can expend 1 charge to cast Firebolt (2d10 fire) or 3 charges for Scorching Ray. Recharges 1d6 at dawn.'
        },
        desc: 'A slender red-veined wand that warms in the hand when aiming at enemies.'
      },
      {
        id: 'rec_enc_3',
        name: 'Cloak of the Zephyr Wind',
        professionId: 'enchanting',
        requiredRank: 'Journeyman',
        rarity: 'Rare',
        ingredients: [
          { name: 'Vortex Mote', count: 1 },
          { name: 'Shadow-Silk Cocoon', count: 1 }
        ],
        dcCheck: 15,
        ability: 'int',
        costGold: 70,
        craftTime: '12 hours',
        outputItem: {
          name: 'Cloak of the Zephyr Wind',
          type: 'wondrous',
          description: 'Increases walking speed by +10 feet and allows the wearer to Feather Fall at will.'
        },
        desc: 'An ethereal pale-green cloak that ripples gently even in windless dungeon vaults.'
      },
      {
        id: 'rec_enc_4',
        name: 'Runestone of Thundering Might',
        professionId: 'enchanting',
        requiredRank: 'Artisan',
        rarity: 'Rare',
        ingredients: [
          { name: 'Bottled Lightning Vapor', count: 1 },
          { name: 'Charged Soul Gem', count: 1 }
        ],
        dcCheck: 17,
        ability: 'int',
        costGold: 120,
        craftTime: '20 hours',
        outputItem: {
          name: 'Runestone of Thundering Might',
          type: 'wondrous',
          description: 'Socket into any weapon: weapon deals an additional +1d8 Thunder damage and pushes enemies 10 ft on critical strikes.'
        },
        desc: 'A crackling stone humming with contained lightning storms.'
      },
      {
        id: 'rec_enc_5',
        name: 'Boots of Striding & Springing',
        professionId: 'enchanting',
        requiredRank: 'Artisan',
        rarity: 'Rare',
        ingredients: [
          { name: 'Supple Leather Hilt Wrap', count: 2 },
          { name: 'Vortex Mote', count: 1 },
          { name: 'Arcane Dust', count: 2 }
        ],
        dcCheck: 16,
        ability: 'int',
        costGold: 85,
        craftTime: '14 hours',
        outputItem: {
          name: 'Boots of Striding & Springing',
          type: 'wondrous',
          description: 'Walking speed cannot be reduced by heavy armor or encumbrance, and jump distance is tripled.'
        },
        desc: 'Supple calf-leather boots stitched with levitation sigils.'
      },
      {
        id: 'rec_enc_6',
        name: 'Amulet of the Phoenix Rebirth',
        professionId: 'enchanting',
        requiredRank: 'Master',
        rarity: 'Legendary',
        ingredients: [
          { name: 'Phoenix Down Feather', count: 1 },
          { name: 'Eternal Flame Core', count: 1 },
          { name: 'Charged Soul Gem', count: 1 }
        ],
        dcCheck: 20,
        ability: 'int',
        costGold: 350,
        craftTime: '36 hours',
        outputItem: {
          name: 'Amulet of the Phoenix Rebirth',
          type: 'wondrous',
          description: 'Once per long rest, if the wearer would drop to 0 Hit Points, they instead drop to 1 HP and unleash a 20-ft burst dealing 4d10 holy fire while healing 25 HP.'
        },
        desc: 'The sacred magnum opus of high enchanters; radiates with undying sunfire.'
      }
    ]
  },

  // 5. WILD HERBALISM & APOTHECARY
  {
    id: 'herbalism',
    name: 'Herbalism & Wild Apothecary',
    category: 'herbalism',
    icon: '🌿',
    ability: 'wis',
    tools: 'Herbalist’s Sickle, Soil Sieve, Drying Racks, Botanical Press',
    desc: 'Forage rare wild flora, extract antidotes, concoct restorative poultices, and distill paralytic poisons.',
    lore: 'Maintained by druidic circles and wandering hedge-witches who understand the medicinal secrets of the primeval canopy.',
    recipes: [
      {
        id: 'rec_hrb_1',
        name: 'Bitterroot Cleansing Poultice',
        professionId: 'herbalism',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Bitterroot Stalk', count: 2 },
          { name: 'Silverleaf Petals', count: 1 }
        ],
        dcCheck: 10,
        ability: 'wis',
        costGold: 8,
        craftTime: '2 hours',
        outputItem: {
          name: 'Bitterroot Cleansing Poultice',
          type: 'potion',
          description: 'Applied to wounds during short rest; heals an extra 2d6 HP and cures mundane disease.'
        },
        desc: 'An earthy paste smelling of moss and pine that soothes infection and deep cuts.'
      },
      {
        id: 'rec_hrb_2',
        name: 'Moonflower Sleep Serum',
        professionId: 'herbalism',
        requiredRank: 'Journeyman',
        rarity: 'Uncommon',
        ingredients: [
          { name: 'Nocturnal Moonflower', count: 2 },
          { name: 'Bitterroot Stalk', count: 1 }
        ],
        dcCheck: 13,
        ability: 'wis',
        costGold: 22,
        craftTime: '5 hours',
        outputItem: {
          name: 'Moonflower Sleep Serum',
          type: 'potion',
          description: 'Inhaled or ingested poison. Target must make DC 14 Con save or fall unconscious for 1 hour.'
        },
        desc: 'A sweet-scented twilight lavender oil distilled from flowers that only bloom under full moonlight.'
      },
      {
        id: 'rec_hrb_3',
        name: 'Antidote of Gromp & Basilisk Venom',
        professionId: 'herbalism',
        requiredRank: 'Journeyman',
        rarity: 'Rare',
        ingredients: [
          { name: 'Silverleaf Petals', count: 2 },
          { name: 'Sunken Vault Glowmoss', count: 2 }
        ],
        dcCheck: 14,
        ability: 'wis',
        costGold: 30,
        craftTime: '4 hours',
        outputItem: {
          name: 'Antidote of Gromp & Basilisk Venom',
          type: 'potion',
          description: 'Neutralizes any monstrous venom (Basilisk, Sump Gromp, Shadow-Silk) and grants poison immunity for 1 hour.'
        },
        desc: 'A pungent golden brew that draws toxic bile out of bloodstreams.'
      },
      {
        id: 'rec_hrb_4',
        name: 'Glowmoss Night-Eye Ointment',
        professionId: 'herbalism',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Sunken Vault Glowmoss', count: 2 }
        ],
        dcCheck: 11,
        ability: 'wis',
        costGold: 12,
        craftTime: '3 hours',
        outputItem: {
          name: 'Glowmoss Night-Eye Ointment',
          type: 'potion',
          description: 'Rubbed on eyelids: grants 60 feet of Darkvision and +2 to Perception in dim light for 4 hours.'
        },
        desc: 'A cool, tingling emerald cream harvested from cave-dwelling moss.'
      },
      {
        id: 'rec_hrb_5',
        name: 'Sylvan Spirit Infusion',
        professionId: 'herbalism',
        requiredRank: 'Artisan',
        rarity: 'Very Rare',
        ingredients: [
          { name: 'Silverleaf Petals', count: 3 },
          { name: 'Nocturnal Moonflower', count: 2 },
          { name: 'Giant Heart Root', count: 1 }
        ],
        dcCheck: 17,
        ability: 'wis',
        costGold: 75,
        craftTime: '12 hours',
        outputItem: {
          name: 'Sylvan Spirit Infusion',
          type: 'potion',
          description: 'Drinking grants Lesser Restoration, removes 2 levels of Exhaustion, and gives advantage on Wisdom saves for 8 hours.'
        },
        desc: 'A tranquil forest tea that calms psychic stress and restores weary souls.'
      }
    ]
  },

  // 6. LEATHERWORKING & BEAST HARVESTING
  {
    id: 'leatherworking',
    name: 'Leatherworking & Beastcraft',
    category: 'leatherworking',
    icon: '🏹',
    ability: 'dex',
    tools: 'Stitching Awls, Leather Knives, Tannin Baths, Fletching Jigs',
    desc: 'Cure tough beast hides into studded armor, reinforced quivers, stealth boots, and wilderness harnesses.',
    lore: 'Master trappers of the borderlands use every scrap of beast hide to craft supple, silent armor that turns fangs aside.',
    recipes: [
      {
        id: 'rec_lth_1',
        name: 'Hardened Studded Leather Vest',
        professionId: 'leatherworking',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Supple Leather Hilt Wrap', count: 4 },
          { name: 'Tempered Rivets & Springs', count: 2 }
        ],
        dcCheck: 11,
        ability: 'dex',
        costGold: 22,
        craftTime: '8 hours',
        outputItem: {
          name: 'Masterwork Studded Leather',
          type: 'armor',
          description: 'Base AC 12 + Dex modifier. Weighs only 10 lbs with zero stealth penalty.'
        },
        desc: 'Oil-tanned supple cowhide reinforced with blackened steel rivets.'
      },
      {
        id: 'rec_lth_2',
        name: 'Quiver of Endless Fletching',
        professionId: 'leatherworking',
        requiredRank: 'Journeyman',
        rarity: 'Uncommon',
        ingredients: [
          { name: 'Supple Leather Hilt Wrap', count: 2 },
          { name: 'Arcane Dust', count: 2 }
        ],
        dcCheck: 13,
        ability: 'dex',
        costGold: 40,
        craftTime: '6 hours',
        outputItem: {
          name: 'Quiver of Endless Fletching',
          type: 'gear',
          description: 'Holds up to 60 arrows. Whenever you draw an arrow, it automatically counts as magical for overcoming damage resistance.'
        },
        desc: 'Embossed leather back-quiver etched with archer guild sigils.'
      },
      {
        id: 'rec_lth_3',
        name: 'Shadow-Stalker Muffled Boots',
        professionId: 'leatherworking',
        requiredRank: 'Journeyman',
        rarity: 'Rare',
        ingredients: [
          { name: 'Shadow-Silk Cocoon', count: 1 },
          { name: 'Supple Leather Hilt Wrap', count: 2 }
        ],
        dcCheck: 15,
        ability: 'dex',
        costGold: 60,
        craftTime: '10 hours',
        outputItem: {
          name: 'Shadow-Stalker Muffled Boots',
          type: 'wondrous',
          description: 'Grants advantage on all Stealth checks made to move quietly and leaves no discernible scent for tracking beasts.'
        },
        desc: 'Feather-padded boots lined with dark shadow-silk that deadens floor creaks.'
      },
      {
        id: 'rec_lth_4',
        name: 'Noxian Basilisk-Hide Vambraces',
        professionId: 'leatherworking',
        requiredRank: 'Artisan',
        rarity: 'Rare',
        ingredients: [
          { name: 'Noxian Basilisk Blood', count: 1 },
          { name: 'Supple Leather Hilt Wrap', count: 3 }
        ],
        dcCheck: 16,
        ability: 'dex',
        costGold: 90,
        craftTime: '14 hours',
        outputItem: {
          name: 'Noxian Basilisk-Hide Vambraces',
          type: 'wondrous',
          description: 'Grants +1 AC to light armor users and adds +2 damage to all ranged bow and crossbow attacks.'
        },
        desc: 'Interlocking spiked leather bracers that stabilize the wrist during high-tension draw.'
      },
      {
        id: 'rec_lth_5',
        name: 'Elemental Drake-Scale Hauberk',
        professionId: 'leatherworking',
        requiredRank: 'Master',
        rarity: 'Very Rare',
        ingredients: [
          { name: 'Elemental Drake-Hide Padding', count: 2 },
          { name: 'Red Drake Scale Plate', count: 3 }
        ],
        dcCheck: 18,
        ability: 'dex',
        costGold: 210,
        craftTime: '30 hours',
        outputItem: {
          name: 'Elemental Drake-Scale Hauberk',
          type: 'armor',
          description: 'Base AC 14 + Dex modifier (no cap). Grants resistance to Fire damage and advantage on saving throws against fear.'
        },
        desc: 'A peerless masterwork coat woven from Elemental Drake scales and supple hide.'
      }
    ]
  },

  // 7. CLOCKWORK TINKERING & GADGETEERING
  {
    id: 'tinkering',
    name: 'Clockwork Tinkering & Gadgeteering',
    category: 'tinkering',
    icon: '⚙️',
    ability: 'int',
    tools: 'Tinker’s Calipers, Micro-Screwdrivers, Escapement Wheel, Soldering Iron',
    desc: 'Assemble mechanical grappling hooks, flash traps, clockwork scouts, and repeating dart mechanisms.',
    lore: 'Pioneered by Piltover Hextech artificers, Yordle inventors, and Zaunite engineers, tinkering turns gears and hex-crystals into battlefield supremacy.',
    recipes: [
      {
        id: 'rec_tnk_1',
        name: 'Pneumatic Grappling Harpoon',
        professionId: 'tinkering',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Precision Clockwork Gears', count: 2 },
          { name: 'Tempered Rivets & Springs', count: 3 }
        ],
        dcCheck: 12,
        ability: 'int',
        costGold: 25,
        craftTime: '5 hours',
        outputItem: {
          name: 'Pneumatic Grappling Harpoon',
          type: 'tool',
          description: 'Fires a clawed anchor up to 60 feet. Winch rapidly pulls user up walls or drags small objects within 1 action.'
        },
        desc: 'A wrist-mounted canister loaded with high-tension wire and triple-spring claws.'
      },
      {
        id: 'rec_tnk_2',
        name: 'Smoke-Bomb Flash Pellets (x3)',
        professionId: 'tinkering',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Distilled Brimstone', count: 2 },
          { name: 'Tempered Rivets & Springs', count: 1 }
        ],
        dcCheck: 11,
        ability: 'int',
        costGold: 18,
        craftTime: '3 hours',
        outputItem: {
          name: 'Smoke-Bomb Flash Pellets',
          type: 'gear',
          description: 'Throw on ground as bonus action: creates a 20-ft sphere of heavily obscuring smoke and blinds adjacent foes until end of turn.'
        },
        desc: 'Thin ceramic spheres filled with crushed magnesium and sulfur powder.'
      },
      {
        id: 'rec_tnk_3',
        name: 'Clockwork Recon Hummingbird',
        professionId: 'tinkering',
        requiredRank: 'Journeyman',
        rarity: 'Rare',
        ingredients: [
          { name: 'Precision Clockwork Gears', count: 3 },
          { name: 'Ground Optical Quartz Lens', count: 1 },
          { name: 'Arcane Dust', count: 1 }
        ],
        dcCheck: 15,
        ability: 'int',
        costGold: 70,
        craftTime: '12 hours',
        outputItem: {
          name: 'Clockwork Recon Hummingbird',
          type: 'tool',
          description: 'Wind-up mechanical bird (HP 5, AC 15, Fly 60 ft). Can scout rooms up to 300 feet away, transmitting silent mental impressions to winder for 10 minutes.'
        },
        desc: 'A jewel-eyed brass songbird that beats counter-weighted wings in near-silence.'
      },
      {
        id: 'rec_tnk_4',
        name: 'Spring-Loaded Bear Trap (x2)',
        professionId: 'tinkering',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'High-Carbon Steel Ingot', count: 2 },
          { name: 'Tempered Rivets & Springs', count: 2 }
        ],
        dcCheck: 11,
        ability: 'int',
        costGold: 15,
        craftTime: '4 hours',
        outputItem: {
          name: 'Spring-Loaded Bear Trap',
          type: 'gear',
          description: 'Deploys in 1 minute. Stepping on trap deals 2d8 piercing and reduces creature speed to 0 until DC 14 Str check breaks free.'
        },
        desc: 'Heavy saw-toothed iron jaws held open by sensitive tripwire triggers.'
      },
      {
        id: 'rec_tnk_5',
        name: 'Optic Goggles of Truesight',
        professionId: 'tinkering',
        requiredRank: 'Artisan',
        rarity: 'Very Rare',
        ingredients: [
          { name: 'Ground Optical Quartz Lens', count: 2 },
          { name: 'Precision Clockwork Gears', count: 2 },
          { name: 'Charged Soul Gem', count: 1 }
        ],
        dcCheck: 17,
        ability: 'int',
        costGold: 140,
        craftTime: '18 hours',
        outputItem: {
          name: 'Optic Goggles of Truesight',
          type: 'wondrous',
          description: 'Wearing these goggles allows the user to see invisible creatures, spot secret doors (Advantage on Investigation), and pierce magical darkness up to 60 ft.'
        },
        desc: 'Brass multi-lens eyewear with rotating tinted magnification dials.'
      }
    ]
  },

  // 8. ARCANE SCRIBING & SPELL SCROLLS
  {
    id: 'scribing',
    name: 'Arcane Calligraphy & Scroll Scribing',
    category: 'scribing',
    icon: '📜',
    ability: 'int',
    tools: 'Scribe’s Quills, Metallic Inkpot, Vellum Blotter, Runic Stencils',
    desc: 'Bind divine prayers and arcane incantations into one-use spell scrolls, warding papers, and secret contracts.',
    lore: 'The Scribes of the High Vault preserve lost forgotten magic by capturing spell words in enchanted crushed-gem ink.',
    recipes: [
      {
        id: 'rec_scr_1',
        name: 'Scroll of Shield Warding',
        professionId: 'scribing',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Arcane Dust', count: 2 }
        ],
        dcCheck: 11,
        ability: 'int',
        costGold: 15,
        craftTime: '3 hours',
        outputItem: {
          name: 'Scroll of Shield Warding',
          type: 'scroll',
          description: 'Single-use. Cast Shield as a reaction (+5 AC until start of your next turn and immunity to Magic Missile).'
        },
        desc: 'A parchment glowing with faint geometric force circles.'
      },
      {
        id: 'rec_scr_2',
        name: 'Scroll of Scorching Fireball',
        professionId: 'scribing',
        requiredRank: 'Journeyman',
        rarity: 'Rare',
        ingredients: [
          { name: 'Distilled Brimstone', count: 2 },
          { name: 'Arcane Dust', count: 2 }
        ],
        dcCheck: 14,
        ability: 'int',
        costGold: 60,
        craftTime: '8 hours',
        outputItem: {
          name: 'Scroll of Scorching Fireball',
          type: 'scroll',
          description: 'Single-use. Unfurls a 20-ft radius explosion dealing 8d6 fire damage (Dex save DC 15 for half) up to 150 feet away.'
        },
        desc: 'Warm red vellum that crackles with heat when held in hands.'
      },
      {
        id: 'rec_scr_3',
        name: 'Scroll of Counterspell',
        professionId: 'scribing',
        requiredRank: 'Journeyman',
        rarity: 'Rare',
        ingredients: [
          { name: 'Vortex Mote', count: 1 },
          { name: 'Arcane Dust', count: 2 }
        ],
        dcCheck: 15,
        ability: 'int',
        costGold: 75,
        craftTime: '10 hours',
        outputItem: {
          name: 'Scroll of Counterspell',
          type: 'scroll',
          description: 'Single-use reaction. Interrupts a creature within 60 ft in the process of casting a spell of 3rd level or lower.'
        },
        desc: 'Inscribed with anti-matter nullification glyphs that dissolve mana streams.'
      },
      {
        id: 'rec_scr_4',
        name: 'Scroll of Revivify',
        professionId: 'scribing',
        requiredRank: 'Artisan',
        rarity: 'Very Rare',
        ingredients: [
          { name: 'Charged Soul Gem', count: 1 },
          { name: 'Silverleaf Petals', count: 2 }
        ],
        dcCheck: 17,
        ability: 'int',
        costGold: 160,
        craftTime: '16 hours',
        outputItem: {
          name: 'Scroll of Revivify',
          type: 'scroll',
          description: 'Single-use. Touch a creature that has died within the last minute: restores creature to life with 1 Hit Point.'
        },
        desc: 'Golden leaf script on pristine sheepskin that calls departed spirits back to flesh.'
      },
      {
        id: 'rec_scr_5',
        name: 'Scroll of Teleportation Circle',
        professionId: 'scribing',
        requiredRank: 'Master',
        rarity: 'Legendary',
        ingredients: [
          { name: 'Charged Soul Gem', count: 1 },
          { name: 'Vortex Mote', count: 2 },
          { name: 'Arcane Dust', count: 4 }
        ],
        dcCheck: 19,
        ability: 'int',
        costGold: 280,
        craftTime: '24 hours',
        outputItem: {
          name: 'Scroll of Teleportation Circle',
          type: 'scroll',
          description: 'Single-use. Inscribes a 10-ft Hexgate rune on the floor linking directly to any permanent portal across Runeterra for 1 round.'
        },
        desc: 'Complex astral geometry drawn with powdered diamond and platinum ink.'
      }
    ]
  },

  // 9. HEARTHSIDE COOKING & PROVISIONS
  {
    id: 'provisions',
    name: 'Hearthside Cooking & Provisions',
    category: 'provisions',
    icon: '🍲',
    ability: 'con',
    tools: 'Cast-Iron Cauldron, Cleaver, Spice Rack, Smoker Oven',
    desc: 'Prepare enduring trail rations, party feasts, stamina stews, and warming spiced mead for long dungeon expeditions.',
    lore: 'A well-fed party can march through icy blizzards and subterranean depths without exhaustion.',
    recipes: [
      {
        id: 'rec_prv_1',
        name: 'Wayfarer’s Ironwood Hardtack (x5)',
        professionId: 'provisions',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Bitterroot Stalk', count: 1 }
        ],
        dcCheck: 10,
        ability: 'con',
        costGold: 5,
        craftTime: '2 hours',
        outputItem: {
          name: 'Wayfarer’s Ironwood Hardtack (x5)',
          type: 'provision',
          description: 'Nutritious baked trail rations that never spoil. Consuming 1 wafer counts as full sustenance for 1 day and grants +5 temp HP.'
        },
        desc: 'Dense, honey-cured whole-grain biscuits packed with wild nuts.'
      },
      {
        id: 'rec_prv_2',
        name: 'Dragon-Chili Ember Stew (Party Feasting)',
        professionId: 'provisions',
        requiredRank: 'Journeyman',
        rarity: 'Uncommon',
        ingredients: [
          { name: 'Distilled Brimstone', count: 1 },
          { name: 'Bitterroot Stalk', count: 2 }
        ],
        dcCheck: 13,
        ability: 'con',
        costGold: 20,
        craftTime: '4 hours',
        outputItem: {
          name: 'Dragon-Chili Ember Stew',
          type: 'provision',
          description: 'Feeds up to 6 adventurers during long rest. Grants cold damage resistance and +10 temporary Hit Points for 8 hours.'
        },
        desc: 'A rich smoking pepper stew that warms bones in the deepest frost.'
      },
      {
        id: 'rec_prv_3',
        name: 'Gragas’s Freljord Spiced Honey-Mead (Keg)',
        professionId: 'provisions',
        requiredRank: 'Journeyman',
        rarity: 'Rare',
        ingredients: [
          { name: 'Silverleaf Petals', count: 2 },
          { name: 'Nocturnal Moonflower', count: 1 }
        ],
        dcCheck: 14,
        ability: 'con',
        costGold: 35,
        craftTime: '8 hours',
        outputItem: {
          name: 'Gragas’s Freljord Spiced Honey-Mead (Keg)',
          type: 'provision',
          description: 'Provides 12 tankards. Each tankard removes 1 level of Exhaustion and grants advantage on Charisma checks for 2 hours.'
        },
        desc: 'Golden fermented honey infused with twilight flower nectar.'
      },
      {
        id: 'rec_prv_4',
        name: 'Feast of the Primordial Titan',
        professionId: 'provisions',
        requiredRank: 'Master',
        rarity: 'Very Rare',
        ingredients: [
          { name: 'Giant Heart Root', count: 1 },
          { name: 'Red Drake Scale Plate', count: 1 },
          { name: 'Silverleaf Petals', count: 3 }
        ],
        dcCheck: 18,
        ability: 'con',
        costGold: 110,
        craftTime: '12 hours',
        outputItem: {
          name: 'Feast of the Primordial Titan',
          type: 'provision',
          description: 'Grand feast for the whole party. For 24 hours, all adventurers gain +20 Max HP, advantage on Strength checks, and 1 extra Hit Die for short rests.'
        },
        desc: 'A legendary banquet featuring spit-roasted meats glazed in rare herb sauces.'
      }
    ]
  },

  // 10. TAILORING, WEAVING & DYEING (CLOTHING)
  {
    id: 'tailoring',
    name: 'Tailoring, Weaving & Dyeing',
    category: 'tailoring',
    icon: '🧵',
    ability: 'dex',
    tools: "Tailor's Shears, Bone & Steel Needles, Spindle, Dye Vats",
    desc: 'Cut, stitch, embroider, and dye stylish adventuring attire: shirts, trousers, boots, gloves, cloaks, and hats.',
    lore: 'From the durable linen travel-shirts of rangers to the sovereign Tyrian purple coronation cloaks of emperors, the Tailor weaves comfort, warmth, stealth, and courtly majesty into every seam.',
    recipes: [
      {
        id: 'rec_tailor_1',
        name: "Linen Traveler's Lace-Front Shirt",
        professionId: 'tailoring',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Bolt of Unbleached Common Linen', count: 1 },
          { name: 'Carved Bone Needle & Thread Spool', count: 1 }
        ],
        dcCheck: 9,
        ability: 'dex',
        costGold: 4,
        craftTime: '3 hours',
        outputItem: {
          name: "Linen Traveler's Lace-Front Shirt",
          type: 'gear',
          description: 'Breathable, relaxed-fit shirt with loose billowy sleeves. Prevents sweat chafing under heavy armor.'
        },
        desc: 'The timeless standard shirt of adventurers, sailors, and freebooters.'
      },
      {
        id: 'rec_tailor_2',
        name: 'Durable Canvas Trail Trousers',
        professionId: 'tailoring',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Bolt of Unbleached Common Linen', count: 1 },
          { name: 'Carved Bone Needle & Thread Spool', count: 1 }
        ],
        dcCheck: 9,
        ability: 'dex',
        costGold: 4,
        craftTime: '4 hours',
        outputItem: {
          name: 'Durable Canvas Trail Trousers',
          type: 'gear',
          description: 'Standard straight-leg traveler trousers with reinforced double knees and deep pockets.'
        },
        desc: 'Tough as nails, built to withstand hundreds of miles of thorns, brush, and mud.'
      },
      {
        id: 'rec_tailor_3',
        name: "Cavalier's Plumed Felt Hat",
        professionId: 'tailoring',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Bolt of Highland Mountain Wool', count: 1 },
          { name: 'Crimson Rose Alchemical Dye Pot', count: 1 },
          { name: 'Carved Bone Needle & Thread Spool', count: 1 }
        ],
        dcCheck: 10,
        ability: 'dex',
        costGold: 10,
        craftTime: '4 hours',
        outputItem: {
          name: "Cavalier's Plumed Felt Hat",
          type: 'gear',
          description: 'Stylish wide-brim hat pinned up with a gilded clasp. Grants +1 to Persuasion and Dueling checks.'
        },
        desc: 'Favored by swashbucklers, rapiers-for-hire, and romantic traveling bards.'
      },
      {
        id: 'rec_tailor_4',
        name: 'Cuffed High-Riding Cavalier Boots',
        professionId: 'tailoring',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Supple Leather Hilt Wrap', count: 2 },
          { name: 'Carved Bone Needle & Thread Spool', count: 1 }
        ],
        dcCheck: 10,
        ability: 'dex',
        costGold: 12,
        craftTime: '5 hours',
        outputItem: {
          name: 'Cuffed High-Riding Cavalier Boots',
          type: 'gear',
          description: 'Sturdy leather boots with wooden stacked heels and thigh-high fold cuffs.'
        },
        desc: 'The iconic footwear of dashing messengers and highway swashbucklers.'
      },
      {
        id: 'rec_tailor_5',
        name: 'Crimson Silk Pirate Blouse',
        professionId: 'tailoring',
        requiredRank: 'Journeyman',
        rarity: 'Uncommon',
        ingredients: [
          { name: 'Bolt of Sylvan Mulberry Silk', count: 1 },
          { name: 'Crimson Rose Alchemical Dye Pot', count: 1 },
          { name: 'Carved Bone Needle & Thread Spool', count: 1 }
        ],
        dcCheck: 12,
        ability: 'dex',
        costGold: 15,
        craftTime: '5 hours',
        outputItem: {
          name: 'Crimson Silk Pirate Blouse',
          type: 'gear',
          description: 'Ruffled collar and pleated cuffs dyed a vibrant scarlet. +1 to Performance and Acrobatics.'
        },
        desc: 'Flows dramatically in sea breezes; worn by captains who value swagger and style.'
      },
      {
        id: 'rec_tailor_6',
        name: 'Shadow-Weave Ranger Cowl',
        professionId: 'tailoring',
        requiredRank: 'Journeyman',
        rarity: 'Common',
        ingredients: [
          { name: 'Bolt of Unbleached Common Linen', count: 1 },
          { name: 'Obsidian Velvet Black Dye Pot', count: 1 },
          { name: 'Carved Bone Needle & Thread Spool', count: 1 }
        ],
        dcCheck: 12,
        ability: 'dex',
        costGold: 8,
        craftTime: '4 hours',
        outputItem: {
          name: 'Shadow-Weave Ranger Cowl',
          type: 'gear',
          description: 'Deep cowl that conceals facial features in shadows. +1 to Stealth in dim light.'
        },
        desc: 'Cut generously to cast a deep shadow across the face, muffling breath during wilderness stalking.'
      },
      {
        id: 'rec_tailor_7',
        name: 'Viridian Ranger Leaf-Mantlet',
        professionId: 'tailoring',
        requiredRank: 'Artisan',
        rarity: 'Uncommon',
        ingredients: [
          { name: 'Bolt of Highland Mountain Wool', count: 1 },
          { name: 'Viridian Forest-Moss Dye Pot', count: 1 },
          { name: "Master Tailor's Tempered Steel Needles", count: 1 }
        ],
        dcCheck: 14,
        ability: 'dex',
        costGold: 16,
        craftTime: '6 hours',
        outputItem: {
          name: 'Viridian Ranger Leaf-Mantlet',
          type: 'gear',
          description: 'Cut with scalloped hems resembling falling forest foliage. +1 to Stealth in woodlands.'
        },
        desc: 'Breaks up the humanoid silhouette among tree branches, baffling predators and scout patrols.'
      },
      {
        id: 'rec_tailor_8',
        name: 'Embroidered Nobleman\'s Velvet Doublet',
        professionId: 'tailoring',
        requiredRank: 'Artisan',
        rarity: 'Uncommon',
        ingredients: [
          { name: 'Bolt of Sylvan Mulberry Silk', count: 1 },
          { name: 'Royal Indigo Oceanic Dye Pot', count: 1 },
          { name: 'Spool of Sterling Silver Wire', count: 1 }
        ],
        dcCheck: 15,
        ability: 'dex',
        costGold: 28,
        craftTime: '8 hours',
        outputItem: {
          name: 'Embroidered Nobleman\'s Velvet Doublet',
          type: 'gear',
          description: 'Fitted padded jacket with silver filigree piping. +2 to Charisma with aristocrats.'
        },
        desc: 'Tailored for royal receptions and banquets, radiating undisputed wealth and taste.'
      },
      {
        id: 'rec_tailor_9',
        name: 'Imperial Tyrian Purple Grand Greatcloak',
        professionId: 'tailoring',
        requiredRank: 'Master',
        rarity: 'Rare',
        ingredients: [
          { name: 'Bolt of Sylvan Mulberry Silk', count: 2 },
          { name: 'Imperial Tyrian Purple Dye Vial', count: 1 },
          { name: 'Spool of 24-Karat Fine Gold Wire', count: 1 }
        ],
        dcCheck: 17,
        ability: 'dex',
        costGold: 60,
        craftTime: '12 hours',
        outputItem: {
          name: 'Imperial Tyrian Purple Grand Greatcloak',
          type: 'gear',
          description: 'Floor-sweeping coronation cloak edged in snowy fur. +2 to Charisma against all courtly subjects.'
        },
        desc: 'Fit for a crowned ruler ascending the throne, leaving courtiers in breathless reverence.'
      },
      {
        id: 'rec_tailor_10',
        name: 'Abyssal Shadow-Silk Infiltration Cloak',
        professionId: 'tailoring',
        requiredRank: 'Grandmaster',
        rarity: 'Rare',
        ingredients: [
          { name: 'Bolt of Abyssal Shadow-Silk', count: 1 },
          { name: 'Obsidian Velvet Black Dye Pot', count: 1 },
          { name: 'Vortex Mote', count: 1 }
        ],
        dcCheck: 19,
        ability: 'dex',
        costGold: 75,
        craftTime: '16 hours',
        outputItem: {
          name: 'Abyssal Shadow-Silk Infiltration Cloak',
          type: 'gear',
          description: 'Bends light around wearer. +2 to Stealth checks; advantage on hiding in darkness.'
        },
        desc: 'The prized mantle of master thieves, allowing them to vanish between two torch flickers.'
      },

      // --- BACKPACKS, SATCHELS & CONTAINERS ---
      {
        id: 'rec_tailor_pack_1',
        name: 'Waxed Canvas Trail Backpack',
        professionId: 'tailoring',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Heavy Waxed Duck Canvas Bolt', count: 1 },
          { name: 'Tempered Brass Pack Buckles & Eyelets', count: 1 },
          { name: 'Waterproofing Mineral Wax Pot', count: 1 }
        ],
        dcCheck: 10,
        ability: 'dex',
        costGold: 6,
        craftTime: '3 hours',
        outputItem: {
          name: 'Waxed Canvas Trail Backpack',
          type: 'gear',
          description: 'Holds 45 lbs. Reduces felt weight of contents by 25%. +20 lbs carry threshold.'
        },
        desc: 'Stitched with double waxed seams to keep mountain sleet from soaking provisions.'
      },
      {
        id: 'rec_tailor_pack_2',
        name: "Courier's Waxed Leather Messenger Satchel",
        professionId: 'tailoring',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Supple Leather Hilt Wrap', count: 2 },
          { name: 'Tempered Brass Pack Buckles & Eyelets', count: 1 }
        ],
        dcCheck: 11,
        ability: 'dex',
        costGold: 8,
        craftTime: '4 hours',
        outputItem: {
          name: "Courier's Waxed Leather Messenger Satchel",
          type: 'gear',
          description: 'Holds 30 lbs. Reduces felt weight by 25%. Quick-release buckle for mounted couriers.'
        },
        desc: 'Crossbody courier pouch that sits comfortably over the saddle horn.'
      },
      {
        id: 'rec_tailor_pack_3',
        name: 'External-Frame Mountain Rucksack',
        professionId: 'tailoring',
        requiredRank: 'Journeyman',
        rarity: 'Common',
        ingredients: [
          { name: 'Heavy Waxed Duck Canvas Bolt', count: 2 },
          { name: 'Steam-Bent Hickory Pack Frame Stays', count: 1 },
          { name: 'Tempered Brass Pack Buckles & Eyelets', count: 1 }
        ],
        dcCheck: 13,
        ability: 'dex',
        costGold: 16,
        craftTime: '6 hours',
        outputItem: {
          name: 'External-Frame Mountain Rucksack',
          type: 'gear',
          description: 'Holds 75 lbs. Reduces contents\' felt weight by 40%. Grants +40 lbs carry threshold.'
        },
        desc: 'Rigid hickory frame distributes cargo to hips, making heavy gear feel buoyant.'
      },
      {
        id: 'rec_tailor_pack_4',
        name: "Alchemist's Padded Glassware Satchel",
        professionId: 'tailoring',
        requiredRank: 'Journeyman',
        rarity: 'Uncommon',
        ingredients: [
          { name: 'Bolt of Highland Mountain Wool', count: 1 },
          { name: 'Supple Leather Hilt Wrap', count: 2 },
          { name: 'Tempered Brass Pack Buckles & Eyelets', count: 1 }
        ],
        dcCheck: 14,
        ability: 'dex',
        costGold: 22,
        craftTime: '7 hours',
        outputItem: {
          name: "Alchemist's Padded Glassware Satchel",
          type: 'gear',
          description: 'Holds 35 lbs. Velvet-cushioned slots protect delicate potion vials from shattering.'
        },
        desc: 'Individually padded slots keep explosive concoctions from detonating on rough roads.'
      },
      {
        id: 'rec_tailor_pack_5',
        name: "Rogue's Smuggler Pocket Satchel",
        professionId: 'tailoring',
        requiredRank: 'Artisan',
        rarity: 'Rare',
        ingredients: [
          { name: 'Supple Leather Hilt Wrap', count: 2 },
          { name: 'Obsidian Velvet Black Dye Pot', count: 1 },
          { name: 'Precision Clockwork Gears', count: 1 }
        ],
        dcCheck: 16,
        ability: 'dex',
        costGold: 38,
        craftTime: '8 hours',
        outputItem: {
          name: "Rogue's Smuggler Pocket Satchel",
          type: 'gear',
          description: 'Holds 25 lbs. Triple false bottom grants advantage on concealing contraband from city guards.'
        },
        desc: 'Conceals contraband under spring-loaded false bottoms impervious to casual searches.'
      },
      {
        id: 'rec_tailor_pack_6',
        name: 'Sylvan Strider Leaf-Weave Pack',
        professionId: 'tailoring',
        requiredRank: 'Artisan',
        rarity: 'Rare',
        ingredients: [
          { name: 'Bolt of Sylvan Mulberry Silk', count: 1 },
          { name: 'Sunken Vault Glowmoss', count: 1 },
          { name: 'Vortex Mote', count: 1 }
        ],
        dcCheck: 16,
        ability: 'dex',
        costGold: 50,
        craftTime: '9 hours',
        outputItem: {
          name: 'Sylvan Strider Leaf-Weave Pack',
          type: 'gear',
          description: 'Ultra-light (1.5 lbs). Holds 60 lbs. Reduces felt weight by 45%. Silent movement.'
        },
        desc: 'Enchanted Ionian weaver pack that bends with the wearer\'s spine without rustling a leaf.'
      },
      {
        id: 'rec_tailor_pack_7',
        name: 'Red Drake-Leather Heavy Haversack',
        professionId: 'tailoring',
        requiredRank: 'Master',
        rarity: 'Rare',
        ingredients: [
          { name: 'Red Drake Scale Plate', count: 2 },
          { name: 'Supple Leather Hilt Wrap', count: 2 },
          { name: 'Tempered Brass Pack Buckles & Eyelets', count: 2 }
        ],
        dcCheck: 18,
        ability: 'dex',
        costGold: 85,
        craftTime: '12 hours',
        outputItem: {
          name: 'Red Drake-Leather Heavy Haversack',
          type: 'gear',
          description: 'Holds 100 lbs. Reduces felt weight by 50%. Immune to acid and fire damage.'
        },
        desc: 'Stitched from belly hide of fire drakes; completely impervious to campfire ash and flame.'
      },
      {
        id: 'rec_tailor_pack_8',
        name: 'Enchanted Bag of Holding (Class I)',
        professionId: 'tailoring',
        requiredRank: 'Grandmaster',
        rarity: 'Rare',
        ingredients: [
          { name: 'Bolt of Abyssal Shadow-Silk', count: 1 },
          { name: 'Charged Soul Gem', count: 1 },
          { name: 'Vortex Mote', count: 1 },
          { name: 'Spool of Mithril Filigree Wire', count: 1 }
        ],
        dcCheck: 20,
        ability: 'int',
        costGold: 220,
        craftTime: '20 hours',
        outputItem: {
          name: 'Enchanted Bag of Holding (Class I)',
          type: 'gear',
          description: 'Extradimensional pocket space holds 500 lbs. Always weighs exactly 15 lbs regardless of contents.'
        },
        desc: 'Woven with planar seams to anchor an extradimensional pocket dimension inside a velvet sack.'
      }
    ]
  },

  // 11. JEWELCRAFTING & GOLDSMITHING (JEWELRY)
  {
    id: 'jewelcrafting',
    name: 'Jewelcrafting & Goldsmithing',
    category: 'jewelcrafting',
    icon: '💍',
    ability: 'int',
    tools: "Master Jeweler's Loupe, Goldsmith Tongs, Gem Faceter, Precision Chisel",
    desc: 'Cut raw crystals, spin precious gold and silver filigree, and forge enchanting amulets, rings, and bracelets.',
    lore: 'Jewelcrafters marry the eternal hardness of earth-born gems with the radiant warmth of noble metals, binding wards, memories, and authority into enduring wearable art.',
    recipes: [
      {
        id: 'rec_jwl_1',
        name: 'Braided Silver Moon-Cuff',
        professionId: 'jewelcrafting',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Spool of Sterling Silver Wire', count: 1 },
          { name: 'Iridescent Moonstone Cabochon', count: 1 }
        ],
        dcCheck: 10,
        ability: 'int',
        costGold: 12,
        craftTime: '3 hours',
        outputItem: {
          name: 'Braided Silver Moon-Cuff',
          type: 'gear',
          description: 'Adjustable open cuff that glimmers with a soothing pearlescent sheen. +1 to Medicine checks.'
        },
        desc: 'Worn by Soraka’s temple healers and Ionian apothecaries, cool to the skin even when fever rages.'
      },
      {
        id: 'rec_jwl_2',
        name: 'Bilgewater Gambler\'s Lucky Brass Ring',
        professionId: 'jewelcrafting',
        requiredRank: 'Apprentice',
        rarity: 'Common',
        ingredients: [
          { name: 'Tempered Rivets & Springs', count: 1 },
          { name: 'High-Carbon Steel Ingot', count: 1 }
        ],
        dcCheck: 10,
        ability: 'dex',
        costGold: 8,
        craftTime: '2 hours',
        outputItem: {
          name: 'Bilgewater Gambler\'s Lucky Brass Ring',
          type: 'gear',
          description: 'Advantage on dice rolls in tavern gambling and Bilgewater games of chance. Inlaid with malachite.'
        },
        desc: 'Blessed by Twisted Fate’s legendary luck; feels warm when odds shift in your favor.'
      },
      {
        id: 'rec_jwl_3',
        name: 'Pendant of Warding & Iron Will',
        professionId: 'jewelcrafting',
        requiredRank: 'Journeyman',
        rarity: 'Common',
        ingredients: [
          { name: 'Spool of Sterling Silver Wire', count: 1 },
          { name: 'Dark-Iron Ingot', count: 1 }
        ],
        dcCheck: 12,
        ability: 'int',
        costGold: 18,
        craftTime: '4 hours',
        outputItem: {
          name: 'Pendant of Warding & Iron Will',
          type: 'gear',
          description: 'Knightly talisman providing +1 on Wisdom saving throws against Charm and Fear.'
        },
        desc: 'Inscribed with runic oaths of defiance against tyranny and mind control.'
      },
      {
        id: 'rec_jwl_4',
        name: 'Signet Ring of the Highborn Regent',
        professionId: 'jewelcrafting',
        requiredRank: 'Journeyman',
        rarity: 'Uncommon',
        ingredients: [
          { name: 'Spool of 24-Karat Fine Gold Wire', count: 1 },
          { name: 'High-Carbon Steel Ingot', count: 1 }
        ],
        dcCheck: 13,
        ability: 'dex',
        costGold: 25,
        craftTime: '5 hours',
        outputItem: {
          name: 'Signet Ring of the Highborn Regent',
          type: 'gear',
          description: 'Carved with a raised heraldic crest for sealing wax. +1 to Persuasion with officials.'
        },
        desc: 'Recognized by royal postmasters, garrison guards, and bank tellers across every province.'
      },
      {
        id: 'rec_jwl_5',
        name: 'Coiled Gold Serpent Bangle',
        professionId: 'jewelcrafting',
        requiredRank: 'Artisan',
        rarity: 'Uncommon',
        ingredients: [
          { name: 'Spool of 24-Karat Fine Gold Wire', count: 2 },
          { name: 'Cut Emerald of the Deep Glade (3 Carat)', count: 1 }
        ],
        dcCheck: 14,
        ability: 'int',
        costGold: 38,
        craftTime: '6 hours',
        outputItem: {
          name: 'Coiled Gold Serpent Bangle',
          type: 'gear',
          description: 'A realistic gold serpent coiling three times around the forearm. +1 to Deception and Sleight of Hand.'
        },
        desc: 'A mark of eastern luxury and cunning, whispered to protect against venomous betrayals.'
      },
      {
        id: 'rec_jwl_6',
        name: 'Ruby Band of Unbroken Valor',
        professionId: 'jewelcrafting',
        requiredRank: 'Artisan',
        rarity: 'Rare',
        ingredients: [
          { name: 'Spool of Sterling Silver Wire', count: 1 },
          { name: 'Cut & Polished Fire Ruby (3 Carat)', count: 1 },
          { name: 'High-Carbon Steel Ingot', count: 1 }
        ],
        dcCheck: 15,
        ability: 'int',
        costGold: 45,
        craftTime: '6 hours',
        outputItem: {
          name: 'Ruby Band of Unbroken Valor',
          type: 'gear',
          description: 'Glows crimson when the wearer is below 50% HP. +1 to Attack rolls made in dire peril.'
        },
        desc: 'Awarded to champions who held the mountain breach against impossible odds.'
      },
      {
        id: 'rec_jwl_7',
        name: 'Star Sapphire Teardrop Choker',
        professionId: 'jewelcrafting',
        requiredRank: 'Artisan',
        rarity: 'Rare',
        ingredients: [
          { name: 'Spool of Sterling Silver Wire', count: 2 },
          { name: 'Faceted Royal Star Sapphire (4 Carat)', count: 1 }
        ],
        dcCheck: 15,
        ability: 'int',
        costGold: 50,
        craftTime: '7 hours',
        outputItem: {
          name: 'Star Sapphire Teardrop Choker',
          type: 'gear',
          description: 'Resting close to the throat, this gem glitters with six-pointed stars. +1 to Enchantment DC.'
        },
        desc: 'Enhances hypnotic charm and mental eloquence when speaking under starry skies.'
      },
      {
        id: 'rec_jwl_8',
        name: 'Highborn Pearl & Ruby Opera Lavaliere',
        professionId: 'jewelcrafting',
        requiredRank: 'Master',
        rarity: 'Rare',
        ingredients: [
          { name: 'Spool of 24-Karat Fine Gold Wire', count: 2 },
          { name: 'Cut & Polished Fire Ruby (3 Carat)', count: 1 },
          { name: 'Mithril Ingot', count: 1 }
        ],
        dcCheck: 17,
        ability: 'int',
        costGold: 70,
        craftTime: '10 hours',
        outputItem: {
          name: 'Highborn Pearl & Ruby Opera Lavaliere',
          type: 'gear',
          description: 'Opulent multi-tier necklace that radiates undisputed wealth. +2 to Charisma at courts.'
        },
        desc: 'Commissioned for the Piltover Progress Gala, dropping a glowing ruby between Bilgewater pearls.'
      },
      {
        id: 'rec_jwl_9',
        name: 'Starlight Filigree Wish-Ring',
        professionId: 'jewelcrafting',
        requiredRank: 'Master',
        rarity: 'Rare',
        ingredients: [
          { name: 'Spool of Mithril Filigree Wire', count: 1 },
          { name: 'Flawless Brilliant-Cut Radiant Diamond (2 Carat)', count: 1 }
        ],
        dcCheck: 18,
        ability: 'int',
        costGold: 85,
        craftTime: '12 hours',
        outputItem: {
          name: 'Starlight Filigree Wish-Ring',
          type: 'gear',
          description: 'Microscopic diamond points scintillate like shooting stars. +1 to Spell Casting Focus.'
        },
        desc: 'A masterpiece of precision Ionian jewelcrafting capturing the beauty of shooting stars.'
      },
      {
        id: 'rec_jwl_10',
        name: 'Sovereign Ascended Sun-Disc Locket',
        professionId: 'jewelcrafting',
        requiredRank: 'Grandmaster',
        rarity: 'Legendary',
        ingredients: [
          { name: 'Spool of Mithril Filigree Wire', count: 1 },
          { name: 'Flawless Brilliant-Cut Radiant Diamond (2 Carat)', count: 1 },
          { name: 'Sky-Iron Meteorite Shard', count: 1 },
          { name: 'Charged Soul Gem', count: 1 }
        ],
        dcCheck: 20,
        ability: 'int',
        costGold: 150,
        craftTime: '24 hours',
        outputItem: {
          name: 'Sovereign Ascended Sun-Disc Locket',
          type: 'gear',
          description: 'Holds a rotating Targonian constellation. Grants +1 bonus to AC and all Saving Throws.'
        },
        desc: 'An ancient relic of the golden Shuriman Empire, handed down across Ascended bloodlines.'
      }
    ]
  }
];

// Helper function to resolve salvageable components from an item name/category
export function resolveItemSalvage(itemName: string, category?: string): { name: string; count: number }[] {
  const lower = itemName.toLowerCase();

  // Textile & Clothing salvaging
  if (lower.includes('silk') || lower.includes('blouse') || lower.includes('doublet') || lower.includes('pantaloons')) {
    return [
      { name: 'Bolt of Sylvan Mulberry Silk', count: 1 },
      { name: 'Carved Bone Needle & Thread Spool', count: 1 }
    ];
  }
  if (lower.includes('hat') || lower.includes('cowl') || lower.includes('trousers') || lower.includes('shirt') || lower.includes('cloak') || lower.includes('glove')) {
    return [
      { name: 'Bolt of Unbleached Common Linen', count: 1 },
      { name: 'Carved Bone Needle & Thread Spool', count: 1 }
    ];
  }

  // Jewelry salvaging
  if (lower.includes('diamond')) {
    return [
      { name: 'Flawless Brilliant-Cut Radiant Diamond (2 Carat)', count: 1 },
      { name: 'Spool of 24-Karat Fine Gold Wire', count: 1 }
    ];
  }
  if (lower.includes('ruby')) {
    return [
      { name: 'Cut & Polished Fire Ruby (3 Carat)', count: 1 },
      { name: 'Spool of 24-Karat Fine Gold Wire', count: 1 }
    ];
  }
  if (lower.includes('sapphire')) {
    return [
      { name: 'Faceted Royal Star Sapphire (4 Carat)', count: 1 },
      { name: 'Spool of Sterling Silver Wire', count: 1 }
    ];
  }
  if (lower.includes('ring') || lower.includes('amulet') || lower.includes('bracelet') || lower.includes('choker') || lower.includes('cuff') || lower.includes('bangle')) {
    return [
      { name: 'Spool of Sterling Silver Wire', count: 1 },
      { name: 'Iridescent Moonstone Cabochon', count: 1 }
    ];
  }

  if (lower.includes('adamantine')) {
    return [
      { name: 'Refined Adamantine Slabs', count: 2 },
      { name: 'High-Carbon Steel Ingot', count: 2 }
    ];
  }
  if (lower.includes('mithril')) {
    return [
      { name: 'Mithril Ingot', count: 2 },
      { name: 'Supple Leather Hilt Wrap', count: 1 }
    ];
  }
  if (lower.includes('dragon') || lower.includes('drake')) {
    return [
      { name: 'Red Drake Scale Plate', count: 2 },
      { name: 'Distilled Brimstone', count: 1 }
    ];
  }
  if (lower.includes('sword') || lower.includes('blade') || lower.includes('axe') || lower.includes('halberd') || lower.includes('dagger')) {
    return [
      { name: 'High-Carbon Steel Ingot', count: 2 },
      { name: 'Supple Leather Hilt Wrap', count: 1 }
    ];
  }
  if (lower.includes('plate') || lower.includes('mail') || lower.includes('shield') || lower.includes('cuirass')) {
    return [
      { name: 'High-Carbon Steel Ingot', count: 3 },
      { name: 'Tempered Rivets & Springs', count: 2 }
    ];
  }
  if (lower.includes('wand') || lower.includes('ring') || lower.includes('amulet') || lower.includes('potion') || lower.includes('scroll')) {
    return [
      { name: 'Arcane Dust', count: 3 },
      { name: 'Silverleaf Petals', count: 1 }
    ];
  }
  if (lower.includes('backpack') || lower.includes('rucksack') || lower.includes('satchel') || lower.includes('haversack') || lower.includes('pouch') || lower.includes('bag')) {
    return [
      { name: 'Heavy Waxed Duck Canvas Bolt', count: 1 },
      { name: 'Tempered Brass Pack Buckles & Eyelets', count: 1 }
    ];
  }
  if (lower.includes('leather') || lower.includes('boot') || lower.includes('cloak') || lower.includes('quiver')) {
    return [
      { name: 'Supple Leather Hilt Wrap', count: 2 },
      { name: 'Tempered Rivets & Springs', count: 1 }
    ];
  }

  // Generic fallback
  return [
    { name: 'High-Carbon Steel Ingot', count: 1 },
    { name: 'Arcane Dust', count: 1 }
  ];
}
