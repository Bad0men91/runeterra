export type IngredientCategory = 
  | 'meat' 
  | 'poultry' 
  | 'seafood' 
  | 'produce' 
  | 'fungus' 
  | 'herb_spice' 
  | 'grain_dough' 
  | 'dairy_egg' 
  | 'liquid_brew' 
  | 'monster_part' 
  | 'toxic';

export type CookingStation = 'skillet' | 'pot' | 'spit' | 'oven' | 'cask';

export interface FoodBuff {
  name: string;
  effect: string;
  durationHours: number;
  perkType: 'buff' | 'poison';
  tempHp?: number;
  statBoost?: string;
  advantageOn?: string;
  disadvantageOn?: string;
}

export interface IngredientItem {
  id: string;
  name: string;
  category: IngredientCategory;
  rawImage: string;
  cookedImage?: string;
  description: string;
  tasteProfile: string[]; // e.g. ['savory', 'rich', 'sweet', 'earthy', 'peppery', 'toxic']
  toxicity: number; // 0 to 100
  costCopper: number; // 100 copper = 1 gold
  weightLbs: number;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Wild Epic' | 'Treacherous';
  source: 'market' | 'forage' | 'hunting' | 'fishing' | 'beast_loot';
  nativeRegion?: string;
}

export interface RecipeDefinition {
  id: string;
  name: string;
  dishImage: string;
  category: 'Roast' | 'Stew & Soup' | 'Pastry & Loaf' | 'Seafood Banquet' | 'Brew & Ale' | 'Wilderness Ration';
  station: CookingStation;
  description: string;
  requiredIngredientIds: string[];
  optionalIngredientIds?: string[];
  minIngredientsCount: number;
  cookTimeSec: number;
  buff: FoodBuff;
  storyNote: string;
}

export interface CookedMeal {
  id: string;
  name: string;
  dishImage: string;
  description: string;
  station: CookingStation;
  ingredientsUsed: string[];
  cookedAt: string;
  cookedBy: string;
  quality: 'Legendary Masterpiece' | 'Delicious Country Meal' | 'Homestyle Fare' | 'Crude Mash' | 'Poisonous Disaster';
  buff: FoodBuff;
  toxicityTotal: number;
  isPoisonous: boolean;
  packedForAdventure: boolean;
  packedWeightLbs: number;
}

export const COOKING_STATIONS: { id: CookingStation; name: string; icon: string; desc: string; bestFor: string }[] = [
  {
    id: 'skillet',
    name: 'Cast-Iron Skillet',
    icon: '🍳',
    desc: 'Heavy blackened iron forged to sear prime meats, pan-fry silver river trout, and sauté wild forest mushrooms over embers.',
    bestFor: 'Seared bone-in steaks, pan-fried river trout, wild garlic venison, sautéed chanterelles',
  },
  {
    id: 'pot',
    name: 'Braising Cauldron',
    icon: '🍲',
    desc: 'Deep hammered copper pot hung on an iron tripod for slow-simmered rich stews, chowders, and boiled seafood feasts.',
    bestFor: 'Harvest vegetable stews, giant reef crab boils, bone broths, wild mushroom chowder',
  },
  {
    id: 'spit',
    name: 'Campfire Spit Roaster',
    icon: '🍖',
    desc: 'Hardwood spit rotated slowly over glowing coals to roast glazed woodland gamebirds, cactus pads, and skewers.',
    bestFor: 'Glazed pheasant, wild boar haunch, ember-roasted roots and fruits',
  },
  {
    id: 'oven',
    name: 'Stone Hearth Oven',
    icon: '🍞',
    desc: 'Domed fieldstone hearth preheated with fragrant oak logs, ideal for rustic honey loaves, berry pastries, and savory pies.',
    bestFor: 'Honey hearth loaves, roasted pumpkins, berry tarts, shepherd game pies',
  },
  {
    id: 'cask',
    name: 'Fermenting Brew Cask',
    icon: '🍺',
    desc: 'Oak cask fitted with copper spigots for mulling spiced country ales, honey mead, and fortifying herbal tonics.',
    bestFor: 'Foaming spiced country ale, mulled cider, dragonfire tonic',
  },
];

// INGREDIENTS CATALOG WITH VISUALLY ACCURATE NAMES MATCHING EVERY IMAGE
export const INGREDIENTS_CATALOG: IngredientItem[] = [
  // 1. Prime Meats, Poultry & Seafood
  {
    id: 'ing_prime_ribeye',
    name: 'Prime Bone-In Ribeye Steak',
    category: 'meat',
    rawImage: '/assets/aistudio/1794170943088_d5d323ae.jpg',
    cookedImage: '/assets/aistudio/1794170970957_d1d786b3.jpg',
    description: 'Thick, beautifully marbled bone-in ribeye of pasture ox, placed on butcher parchment with sea salt flakes, juniper berries, and dried rosemary.',
    tasteProfile: ['savory', 'rich', 'juicy'],
    toxicity: 0,
    costCopper: 160,
    weightLbs: 2.5,
    rarity: 'Uncommon',
    source: 'market',
    nativeRegion: 'Demacia',
  },
  {
    id: 'ing_game_pheasant',
    name: 'Wild Woodland Gamebird (Pheasant)',
    category: 'poultry',
    rawImage: '/assets/aistudio/1794171382851_873829da.jpg',
    cookedImage: '/assets/aistudio/1794171463923_782e69c4.jpg',
    description: 'Whole wild gamebird trussed neatly with hemp twine on butcher paper, seasoned with salt flakes and dried red winter berries.',
    tasteProfile: ['gamey', 'savory', 'tender'],
    toxicity: 0,
    costCopper: 85,
    weightLbs: 2.2,
    rarity: 'Common',
    source: 'hunting',
    nativeRegion: 'The Freljord',
  },
  {
    id: 'ing_silver_trout',
    name: 'Fresh Silver River Trout',
    category: 'seafood',
    rawImage: '/assets/aistudio/1794171275958_4928d1ed.jpg',
    cookedImage: '/assets/aistudio/1794171350672_a2d8b620.jpg',
    description: 'Whole glistening silver trout with crystalline iridescent scales, freshly caught from cold alpine mountain streams.',
    tasteProfile: ['delicate', 'fresh', 'sweet'],
    toxicity: 0,
    costCopper: 65,
    weightLbs: 1.8,
    rarity: 'Common',
    source: 'fishing',
    nativeRegion: 'Demacia',
  },
  {
    id: 'ing_blue_tidal_crab',
    name: 'Giant Blue Tidal Reef Crab',
    category: 'seafood',
    rawImage: '/assets/aistudio/1794171851695_a8319c0b.jpg',
    cookedImage: '/assets/aistudio/1794171915943_5f2aff10.jpg',
    description: 'Colossal cerulean-and-amber armored reef crab harvested from Bilgewater Slaughter-Dock tidepools, garnished with fresh sea kelp.',
    tasteProfile: ['sweet', 'briny', 'rich'],
    toxicity: 0,
    costCopper: 220,
    weightLbs: 4.5,
    rarity: 'Rare',
    source: 'fishing',
    nativeRegion: 'Bilgewater',
  },
  {
    id: 'ing_giant_beast_egg',
    name: 'Giant Speckled Ostrich / Beast Egg',
    category: 'dairy_egg',
    rawImage: '/assets/aistudio/1794171864064_6968ceaf.jpg',
    cookedImage: '/assets/aistudio/1794171915943_5f2aff10.jpg',
    description: 'Massive speckled egg with a thick earthen shell, gathered from high Shuriman canyon bluffs. Boils into a giant velvety curd.',
    tasteProfile: ['rich', 'creamy', 'savory'],
    toxicity: 0,
    costCopper: 50,
    weightLbs: 2.8,
    rarity: 'Uncommon',
    source: 'forage',
    nativeRegion: 'Shurima',
  },
  {
    id: 'ing_wild_venison',
    name: 'Wild Highland Venison Haunch',
    category: 'meat',
    rawImage: '/assets/aistudio/wild_venison_haunch.jpg',
    cookedImage: '/assets/aistudio/iron_skillet_stew.jpg',
    description: 'Prime, lean red venison roast haunch from highland red deer, seasoned with coarse salt, dried juniper berries, and wild thyme.',
    tasteProfile: ['rich', 'gamey', 'herbaceous'],
    toxicity: 0,
    costCopper: 140,
    weightLbs: 3.2,
    rarity: 'Uncommon',
    source: 'hunting',
    nativeRegion: 'The Freljord',
  },

  // 2. Wild Fungi & Mushrooms
  {
    id: 'ing_bolete_mushrooms',
    name: 'Wild Forest Bolete Mushrooms',
    category: 'fungus',
    rawImage: '/assets/aistudio/1794171299400_8bf2131a.jpg',
    cookedImage: '/assets/aistudio/1794171350672_a2d8b620.jpg',
    description: 'Plump woodland king bolete mushrooms with thick brown caps and mossy roots, harvested beneath ancient oak canopies.',
    tasteProfile: ['umami', 'earthy', 'woody'],
    toxicity: 0,
    costCopper: 45,
    weightLbs: 1.0,
    rarity: 'Common',
    source: 'forage',
    nativeRegion: 'The Freljord',
  },
  {
    id: 'ing_chanterelle_mushrooms',
    name: 'Golden Woodland Chanterelles',
    category: 'fungus',
    rawImage: '/assets/aistudio/chanterelle_mushrooms.jpg',
    cookedImage: '/assets/aistudio/iron_skillet_stew.jpg',
    description: 'Brilliant golden-yellow wild chanterelles with ruffled edges and an apricot aroma, foraged from mossy forest loam.',
    tasteProfile: ['peppery', 'fruity', 'buttery'],
    toxicity: 0,
    costCopper: 55,
    weightLbs: 0.8,
    rarity: 'Uncommon',
    source: 'forage',
    nativeRegion: 'The Freljord',
  },

  // 3. Fresh Wild Roots, Greens & Produce
  {
    id: 'ing_purple_parsnip_ginger',
    name: 'Wild Purple Parsnip & Ginger Root',
    category: 'produce',
    rawImage: '/assets/aistudio/1794171016592_496b13c9.jpg',
    cookedImage: '/assets/aistudio/1794171167890_72d6ead2.jpg',
    description: 'Deep purple heirloom parsnip and knobby aromatic ginger root freshly unearthed with green leafy foliage.',
    tasteProfile: ['earthy', 'sweet', 'peppery'],
    toxicity: 0,
    costCopper: 30,
    weightLbs: 1.2,
    rarity: 'Common',
    source: 'forage',
    nativeRegion: 'Demacia',
  },
  {
    id: 'ing_silverleaf_greens',
    name: 'Wild Silverleaf Dandelion Greens',
    category: 'herb_spice',
    rawImage: '/assets/aistudio/1794171321310_220869b5.jpg',
    cookedImage: '/assets/aistudio/1794171350672_a2d8b620.jpg',
    description: 'Tender serrated wild meadow greens with delicate white blossoms and earthy roots, prized for cooling hot pans.',
    tasteProfile: ['peppery', 'fresh', 'grassy'],
    toxicity: 0,
    costCopper: 15,
    weightLbs: 0.4,
    rarity: 'Common',
    source: 'forage',
    nativeRegion: 'Demacia',
  },
  {
    id: 'ing_wild_mountain_garlic',
    name: 'Wild Mountain Garlic & Leek Bundles',
    category: 'produce',
    rawImage: '/assets/aistudio/wild_mountain_garlic.jpg',
    cookedImage: '/assets/aistudio/iron_skillet_stew.jpg',
    description: 'Pungent mountain garlic bulbs and wild scallions tied with natural twine, bursting with sharp allium aromatics.',
    tasteProfile: ['garlicky', 'pungent', 'savory'],
    toxicity: 0,
    costCopper: 22,
    weightLbs: 0.6,
    rarity: 'Common',
    source: 'forage',
    nativeRegion: 'The Freljord',
  },
  {
    id: 'ing_desert_cactus_pads',
    name: 'Prickly Pear Cactus Pads & Desert Roots',
    category: 'produce',
    rawImage: '/assets/aistudio/1794171412759_41aefd06.jpg',
    cookedImage: '/assets/aistudio/1794171463923_782e69c4.jpg',
    description: 'Spined nopal cactus pads and hardy desert parsnip roots gathered from the arid sands of Shurima.',
    tasteProfile: ['tangy', 'tart', 'crisp'],
    toxicity: 0,
    costCopper: 35,
    weightLbs: 1.4,
    rarity: 'Uncommon',
    source: 'forage',
    nativeRegion: 'Shurima',
  },
  {
    id: 'ing_purple_alliums',
    name: 'Wild Purple Heirloom Onions',
    category: 'produce',
    rawImage: '/assets/aistudio/1794171596264_b20b182e.jpg',
    cookedImage: '/assets/aistudio/1794171803149_a05076f0.jpg',
    description: 'Crisp purple onions with papery violet skins and sprouted green tops, caramelizing deeply under stone heat.',
    tasteProfile: ['sweet', 'pungent', 'savory'],
    toxicity: 0,
    costCopper: 20,
    weightLbs: 0.9,
    rarity: 'Common',
    source: 'market',
    nativeRegion: 'Demacia',
  },
  {
    id: 'ing_mountain_artichoke',
    name: 'Thorny Mountain Globe Artichoke',
    category: 'produce',
    rawImage: '/assets/aistudio/1794171632887_63b06ce9.jpg',
    cookedImage: '/assets/aistudio/1794171803149_a05076f0.jpg',
    description: 'Large spiky green-and-purple thistle bud with a succulent heart that roasts into a tender delicacy.',
    tasteProfile: ['nutty', 'herbal', 'buttery'],
    toxicity: 0,
    costCopper: 32,
    weightLbs: 1.3,
    rarity: 'Common',
    source: 'forage',
    nativeRegion: 'Piltover & Ionia',
  },
  {
    id: 'ing_rustic_pumpkin',
    name: 'Mottled Rustic Winter Pumpkin',
    category: 'produce',
    rawImage: '/assets/aistudio/1794171654545_378b312b.jpg',
    cookedImage: '/assets/aistudio/1794171803149_a05076f0.jpg',
    description: 'Heavy mottled orange-and-black heirloom pumpkin with a twisted woody stem and sweet dense flesh.',
    tasteProfile: ['sweet', 'dense', 'earthy'],
    toxicity: 0,
    costCopper: 30,
    weightLbs: 3.5,
    rarity: 'Common',
    source: 'market',
    nativeRegion: 'Demacia',
  },
  {
    id: 'ing_twisted_ember_carrots',
    name: 'Wild Twisted Ember-Carrots',
    category: 'produce',
    rawImage: '/assets/aistudio/1794171674406_69d50e01.jpg',
    cookedImage: '/assets/aistudio/1794171803149_a05076f0.jpg',
    description: 'Gnarly, twisted taproots grown in mineral volcanic soil, sweet with an earthy pepper kick.',
    tasteProfile: ['smoky', 'sweet', 'peppery'],
    toxicity: 0,
    costCopper: 25,
    weightLbs: 0.8,
    rarity: 'Common',
    source: 'forage',
    nativeRegion: 'Shurima',
  },
  {
    id: 'ing_heartfruit_figs',
    name: 'Crimson Wild Heartfruit Figs',
    category: 'produce',
    rawImage: '/assets/aistudio/1794171698835_3184f653.jpg',
    cookedImage: '/assets/aistudio/1794171803149_a05076f0.jpg',
    description: 'Knobby crimson-purple wild figs packed with sweet golden seeds and syrupy wild nectar.',
    tasteProfile: ['honeyed', 'sweet', 'floral'],
    toxicity: 0,
    costCopper: 40,
    weightLbs: 0.7,
    rarity: 'Uncommon',
    source: 'forage',
    nativeRegion: 'Piltover & Ionia',
  },
  {
    id: 'ing_blue_frost_apple',
    name: 'Frost-Kissed Blue Ice Apple',
    category: 'produce',
    rawImage: '/assets/aistudio/1794171715298_944afd3e.jpg',
    cookedImage: '/assets/aistudio/1794171803149_a05076f0.jpg',
    description: 'A frozen sapphire orchard fruit rimmed with crystalline hoarfrost that remains ice-cold even over campfires.',
    tasteProfile: ['crisp', 'tart', 'cooling'],
    toxicity: 0,
    costCopper: 50,
    weightLbs: 0.6,
    rarity: 'Uncommon',
    source: 'forage',
    nativeRegion: 'The Freljord',
  },
  {
    id: 'ing_dragon_firefruit',
    name: 'Glowing Dragon Firefruit',
    category: 'produce',
    rawImage: '/assets/aistudio/1794171734617_694b25e8.jpg',
    cookedImage: '/assets/aistudio/1794171803149_a05076f0.jpg',
    description: 'Crack-skinned fiery fruit glowing with internal solar embers. Infuses roasts with radiant heat.',
    tasteProfile: ['spicy', 'warming', 'citrus'],
    toxicity: 0,
    costCopper: 120,
    weightLbs: 1.1,
    rarity: 'Rare',
    source: 'forage',
    nativeRegion: 'Shurima',
  },
  {
    id: 'ing_shadow_cacao_pods',
    name: 'Spiky Shadow Cacao Jungle Pods',
    category: 'produce',
    rawImage: '/assets/aistudio/1794171753861_ba9d2f8a.jpg',
    cookedImage: '/assets/aistudio/1794171826836_63539a5f.jpg',
    description: 'A tied cluster of spiky mottled pods from the dense jungle canopy of Ixtal. Houses rich dark beans.',
    tasteProfile: ['bitter', 'roasted', 'earthy'],
    toxicity: 0,
    costCopper: 60,
    weightLbs: 1.0,
    rarity: 'Uncommon',
    source: 'forage',
    nativeRegion: 'Ixtal',
  },
  {
    id: 'ing_wild_berries_plum',
    name: 'Wild Mountain Raspberries & Plum',
    category: 'produce',
    rawImage: '/assets/aistudio/1794171066013_bf795f26.jpg',
    cookedImage: '/assets/aistudio/1794171167890_72d6ead2.jpg',
    description: 'Ripe crimson raspberries and a speckled mountain plum gathered along sunlit pine ridges.',
    tasteProfile: ['sweet', 'tart', 'juicy'],
    toxicity: 0,
    costCopper: 25,
    weightLbs: 0.5,
    rarity: 'Common',
    source: 'forage',
    nativeRegion: 'The Freljord',
  },

  // 4. Pantry Bakery, Spices & Brews
  {
    id: 'ing_hearth_spices',
    name: 'Whole Star Anise, Cardamom, Paprika & Salt',
    category: 'herb_spice',
    rawImage: '/assets/aistudio/1794171095022_f545a240.jpg',
    cookedImage: '/assets/aistudio/1794171167890_72d6ead2.jpg',
    description: 'Aromatic star anise pods, black cardamom, turmeric, paprika, and hand-raked coarse sea salt in a wooden spoon.',
    tasteProfile: ['aromatic', 'savory', 'pungent'],
    toxicity: 0,
    costCopper: 45,
    weightLbs: 0.4,
    rarity: 'Common',
    source: 'market',
    nativeRegion: 'Piltover & Ionia',
  },
  {
    id: 'ing_country_hearth_bread',
    name: 'Honey Hearth Loaf',
    category: 'grain_dough',
    rawImage: '/assets/aistudio/1794171132105_4ed527e3.jpg',
    cookedImage: '/assets/aistudio/1794171167890_72d6ead2.jpg',
    description: 'Freshly baked golden round sourdough loaf scored with spiral crust patterns, served with wild honey pot and knife.',
    tasteProfile: ['bready', 'sweet', 'yeasty'],
    toxicity: 0,
    costCopper: 35,
    weightLbs: 2.2,
    rarity: 'Common',
    source: 'market',
    nativeRegion: 'Demacia',
  },
  {
    id: 'ing_foaming_ale_tankard',
    name: 'Pewter Tankard of Spiced Country Ale',
    category: 'liquid_brew',
    rawImage: '/assets/aistudio/1794171826836_63539a5f.jpg',
    cookedImage: '/assets/aistudio/1794171915943_5f2aff10.jpg',
    description: 'Carved antique pewter mug brimming with golden malt country ale and a frothing head dusted with cracked winter spices.',
    tasteProfile: ['malty', 'hoppy', 'warming'],
    toxicity: 0,
    costCopper: 18,
    weightLbs: 1.5,
    rarity: 'Common',
    source: 'market',
    nativeRegion: 'Demacia',
  },

  // 5. Treacherous & Poisonous Foods (Dangerous!)
  {
    id: 'ing_deathcap_amanita',
    name: 'Ghost Spore Deathcap Mushroom',
    category: 'toxic',
    rawImage: '/assets/aistudio/1794171299400_8bf2131a.jpg',
    cookedImage: '/assets/aistudio/1794171803149_a05076f0.jpg',
    description: 'Pale, sickly toadstool that smells deceptively of sweet almonds. Houses lethal neurotoxins that trigger violent gut cramps.',
    tasteProfile: ['sweet', 'sickly', 'toxic'],
    toxicity: 85,
    costCopper: 10,
    weightLbs: 0.3,
    rarity: 'Treacherous',
    source: 'forage',
    nativeRegion: 'Ixtal',
  },
  {
    id: 'ing_hydra_bile_root',
    name: 'Hydra Bile Bitter-Root',
    category: 'toxic',
    rawImage: '/assets/aistudio/1794171674406_69d50e01.jpg',
    cookedImage: '/assets/aistudio/1794171803149_a05076f0.jpg',
    description: 'Dark, gnarly taproot that oozes acrid green bile. Even a pinch causes burning fever and muscle spasms.',
    tasteProfile: ['acidic', 'bitter', 'toxic'],
    toxicity: 75,
    costCopper: 12,
    weightLbs: 0.5,
    rarity: 'Treacherous',
    source: 'forage',
    nativeRegion: 'Ixtal',
  },
];

// MASTERPIECE RECIPES MAPPED EXACTLY TO THE AUTHENTIC PLATTER DISH IMAGES
export const MASTERPIECE_RECIPES: RecipeDefinition[] = [
  {
    id: 'rec_country_ribeye_steak',
    name: 'Searing Rosemary-Salted Prime Ribeye',
    dishImage: '/assets/aistudio/1794170970957_d1d786b3.jpg',
    category: 'Roast',
    station: 'skillet',
    description: 'Thick pasture bone-in steak seared at screaming heat in cast iron with coarse sea salt, dried rosemary sprigs, and juniper butter.',
    requiredIngredientIds: ['ing_prime_ribeye'],
    optionalIngredientIds: ['ing_hearth_spices', 'ing_wild_mountain_garlic'],
    minIngredientsCount: 1,
    cookTimeSec: 4,
    buff: {
      name: 'Vigor of the Bull',
      effect: '+12 Temporary HP, Advantage on Strength checks, and +2 melee weapon damage rolls for 8 hours.',
      durationHours: 8,
      perkType: 'buff',
      tempHp: 12,
      statBoost: '+2 Melee Damage',
      advantageOn: 'Strength',
    },
    storyNote: 'A tavern legend across Demacia and Noxus. The iron sear locks in rich juices that keep vanguards fighting through grueling midnight watches.',
  },
  {
    id: 'rec_grand_country_feast',
    name: 'Grand Country Steak Feast Platter',
    dishImage: '/assets/aistudio/1794171167890_72d6ead2.jpg',
    category: 'Roast',
    station: 'spit',
    description: 'A grand feast on a rustic clay platter: carved medium-rare ribeye steak, roasted purple parsnip, ginger root, wild mountain raspberries, plum, and honey bread.',
    requiredIngredientIds: ['ing_prime_ribeye', 'ing_purple_parsnip_ginger', 'ing_wild_berries_plum', 'ing_country_hearth_bread'],
    optionalIngredientIds: ['ing_hearth_spices', 'ing_foaming_ale_tankard'],
    minIngredientsCount: 4,
    cookTimeSec: 6,
    buff: {
      name: 'Sovereign Banquet Fortitude',
      effect: '+25 Temporary HP, Advantage on ALL Constitution saving throws, and immune to the Frightened condition for 24 hours.',
      durationHours: 24,
      perkType: 'buff',
      tempHp: 25,
      statBoost: 'Immune to Fear',
      advantageOn: 'Constitution Saves',
    },
    storyNote: 'Reserved for grand triumphs, knightly inaugurations, and the eve of monumental dungeon expeditions.',
  },
  {
    id: 'rec_herb_roasted_trout',
    name: 'Herb-Roasted Trout & Woodland Chanterelle Platter',
    dishImage: '/assets/aistudio/1794171350672_a2d8b620.jpg',
    category: 'Seafood Banquet',
    station: 'skillet',
    description: 'Crispy skin whole river trout basted in browned herb butter, garnished with fresh silverleaf greens, delicate white florets, and sautéed wild boletes.',
    requiredIngredientIds: ['ing_silver_trout', 'ing_silverleaf_greens'],
    optionalIngredientIds: ['ing_bolete_mushrooms', 'ing_chanterelle_mushrooms', 'ing_hearth_spices'],
    minIngredientsCount: 2,
    cookTimeSec: 4,
    buff: {
      name: 'Currents of River Clarity',
      effect: '+10 Temporary HP, Advantage on Wisdom (Perception) checks, and 60 ft Darkvision in murky subterranean waters for 12 hours.',
      durationHours: 12,
      perkType: 'buff',
      tempHp: 10,
      statBoost: '60ft Cavern Vision',
      advantageOn: 'Wisdom (Perception)',
    },
    storyNote: 'A tranquil riverbank preparation perfected by Vastayan wayfarers along the spirit brooks of Ionia.',
  },
  {
    id: 'rec_glazed_gamebird',
    name: 'Hearth-Glazed Roast Gamebird with Sliced Cactus & Parsnip',
    dishImage: '/assets/aistudio/1794171463923_782e69c4.jpg',
    category: 'Roast',
    station: 'spit',
    description: 'Tender whole gamebird roasted golden over embers, served on clay with roasted prickly pear cactus pads, sweet parsnip root, star anise, and winter berries.',
    requiredIngredientIds: ['ing_game_pheasant', 'ing_desert_cactus_pads'],
    optionalIngredientIds: ['ing_hearth_spices', 'ing_purple_parsnip_ginger'],
    minIngredientsCount: 2,
    cookTimeSec: 5,
    buff: {
      name: 'Falcon’s Keen Step',
      effect: '+10 ft Movement Speed, Advantage on Dexterity (Stealth & Acrobatics) checks for 12 hours.',
      durationHours: 12,
      perkType: 'buff',
      tempHp: 8,
      statBoost: '+10 ft Speed',
      advantageOn: 'Dexterity',
    },
    storyNote: 'Favored by Demacian Rangers and Freljordian scouts patrolling the wind-swept border bluffs.',
  },
  {
    id: 'rec_grand_harvest_feast',
    name: 'Grand Country Braised Harvest & Roast Vegetables Feast',
    dishImage: '/assets/aistudio/1794171803149_a05076f0.jpg',
    category: 'Stew & Soup',
    station: 'pot',
    description: 'An earthenware banquet platter brimming with roasted winter pumpkin, browned mountain artichokes, glazed twisted carrots, roasted purple onions, heartfruit figs, and honey bread.',
    requiredIngredientIds: ['ing_rustic_pumpkin', 'ing_mountain_artichoke', 'ing_twisted_ember_carrots', 'ing_purple_alliums'],
    optionalIngredientIds: ['ing_heartfruit_figs', 'ing_country_hearth_bread', 'ing_dragon_firefruit'],
    minIngredientsCount: 4,
    cookTimeSec: 6,
    buff: {
      name: 'Bounty of the Soil',
      effect: 'Heals 25 HP immediately upon eating, grants +18 Temporary HP, and gives Cold Resistance for 16 hours.',
      durationHours: 16,
      perkType: 'buff',
      tempHp: 18,
      statBoost: 'Cold Resistance',
      advantageOn: 'Survival checks in harsh weather',
    },
    storyNote: 'The crowning feast of harvest festivals across Demacian valleys and Piltover Progress Day banquets.',
  },
  {
    id: 'rec_emperor_crab_banquet',
    name: 'Emperor Reef Crab Banquet & Steamed Egg Platter',
    dishImage: '/assets/aistudio/1794171915943_5f2aff10.jpg',
    category: 'Seafood Banquet',
    station: 'pot',
    description: 'Colossal cerulean reef crab steamed over kelp broth, served alongside a cracked soft-baked ostrich egg with golden yolk, a foaming spiced ale tankard, and crusty bread.',
    requiredIngredientIds: ['ing_blue_tidal_crab', 'ing_giant_beast_egg', 'ing_foaming_ale_tankard'],
    optionalIngredientIds: ['ing_country_hearth_bread', 'ing_hearth_spices'],
    minIngredientsCount: 3,
    cookTimeSec: 6,
    buff: {
      name: 'Carapace of the Leviathan',
      effect: '+2 Armor Class (natural shield bonus), +20 Temporary HP, and Water Breathing for 16 hours.',
      durationHours: 16,
      perkType: 'buff',
      tempHp: 20,
      statBoost: '+2 Armor Class',
      advantageOn: 'Swimming & Breath Saves',
    },
    storyNote: 'Prepared in the salty dockside taverns of Bilgewater Bay before setting sail into the Serpent Isles.',
  },
  {
    id: 'rec_iron_skillet_venison',
    name: 'Sizzling Iron Skillet Highland Venison & Chanterelles',
    dishImage: '/assets/aistudio/iron_skillet_stew.jpg',
    category: 'Roast',
    station: 'skillet',
    description: 'Tender sliced highland venison browned in a cast-iron skillet with golden woodland chanterelles, caramelized wild garlic bulbs, rosemary sprigs, and rich pan juices.',
    requiredIngredientIds: ['ing_wild_venison', 'ing_chanterelle_mushrooms', 'ing_wild_mountain_garlic'],
    optionalIngredientIds: ['ing_hearth_spices', 'ing_foaming_ale_tankard'],
    minIngredientsCount: 3,
    cookTimeSec: 5,
    buff: {
      name: 'Stag’s Untamed Tenacity',
      effect: '+15 Temporary HP, Advantage on Athletics & Constitution checks, and +1 to all Saving Throws for 12 hours.',
      durationHours: 12,
      perkType: 'buff',
      tempHp: 15,
      statBoost: '+1 to All Saves',
      advantageOn: 'Athletics & Con',
    },
    storyNote: 'A campfire specialty crafted by Avarosan hunting parties beneath the frozen pines of Hearth-Home.',
  },
  {
    id: 'rec_honey_hearth_bread',
    name: 'Fresh Country Honey Hearth Loaf',
    dishImage: '/assets/aistudio/1794171132105_4ed527e3.jpg',
    category: 'Pastry & Loaf',
    station: 'oven',
    description: 'Crusty spiral-scored spelt loaf warm from the stone oven, served with a clay jar of thick amber mountain honey.',
    requiredIngredientIds: ['ing_country_hearth_bread'],
    optionalIngredientIds: ['ing_wild_berries_plum', 'ing_hearth_spices'],
    minIngredientsCount: 1,
    cookTimeSec: 3,
    buff: {
      name: 'Baker’s Restorative Comfort',
      effect: 'Removes 1 level of Exhaustion immediately upon eating, +8 Temporary HP, and counts as 4 days of rations.',
      durationHours: 24,
      perkType: 'buff',
      tempHp: 8,
      statBoost: 'Cures 1 Exhaustion',
      advantageOn: 'Fatigue Saves',
    },
    storyNote: 'Breaking warm honey bread with traveling companions forms an unbroken oath of hospitality and peace.',
  },
  {
    id: 'rec_foaming_spiced_ale',
    name: 'Pewter Mug of Frothing Spiced Country Ale',
    dishImage: '/assets/aistudio/1794171826836_63539a5f.jpg',
    category: 'Brew & Ale',
    station: 'cask',
    description: 'Carved pewter tankard brimming with dark amber ale and a thick spiced foam that warms the chest instantly.',
    requiredIngredientIds: ['ing_foaming_ale_tankard'],
    optionalIngredientIds: ['ing_hearth_spices', 'ing_dragon_firefruit'],
    minIngredientsCount: 1,
    cookTimeSec: 2,
    buff: {
      name: 'Brave Tavern Cheer',
      effect: 'Advantage on Charisma checks, +10 Temporary HP, and Immunity to Fear for 8 hours.',
      durationHours: 8,
      perkType: 'buff',
      tempHp: 10,
      statBoost: 'Immune to Fear',
      advantageOn: 'Charisma Checks',
    },
    storyNote: 'Gragas’s personal favorite tavern brew—enjoyed by Freljordian brawlers and Bilgewater crews across Runeterra.',
  },
];

// PROCEDURAL EVALUATOR FOR CUSTOM COOKING CREATIONS
export function evaluateCustomCooking(
  selectedIngredientIds: string[], 
  station: CookingStation
): {
  name: string;
  dishImage: string;
  description: string;
  quality: CookedMeal['quality'];
  buff: FoodBuff;
  toxicityTotal: number;
  isPoisonous: boolean;
  matchingRecipe?: RecipeDefinition;
} {
  const ingredients = selectedIngredientIds
    .map(id => INGREDIENTS_CATALOG.find(i => i.id === id))
    .filter(Boolean) as IngredientItem[];

  if (ingredients.length === 0) {
    return {
      name: 'Empty Plate',
      dishImage: '/assets/aistudio/1794171095022_f545a240.jpg',
      description: 'Nothing was cooked.',
      quality: 'Crude Mash',
      buff: {
        name: 'Empty Belly',
        effect: 'No sustenance provided.',
        durationHours: 0,
        perkType: 'buff',
      },
      toxicityTotal: 0,
      isPoisonous: false,
    };
  }

  // 1. Check exact or fuzzy match with Masterpiece recipes
  for (const recipe of MASTERPIECE_RECIPES) {
    const hasAllRequired = recipe.requiredIngredientIds.every(reqId => 
      selectedIngredientIds.includes(reqId)
    );
    if (hasAllRequired && (station === recipe.station || selectedIngredientIds.length >= recipe.minIngredientsCount)) {
      // Check if user accidentally threw in toxic ingredients!
      const toxicItems = ingredients.filter(i => i.toxicity > 30);
      if (toxicItems.length > 0) {
        return {
          name: `Ruined ${recipe.name} (Tainted)`,
          dishImage: '/assets/aistudio/1794171803149_a05076f0.jpg',
          description: `The beautiful recipe was ruined by the addition of ${toxicItems.map(t => t.name).join(', ')}! Noxious fumes billow from the dish.`,
          quality: 'Poisonous Disaster',
          buff: {
            name: 'Severe Food Poisoning',
            effect: 'Disadvantage on ALL Ability Checks, Saves, and Attack rolls. -15 ft movement speed and 2d6 poison damage every hour for 8 hours!',
            durationHours: 8,
            perkType: 'poison',
            disadvantageOn: 'All Checks & Attacks',
          },
          toxicityTotal: 85,
          isPoisonous: true,
          matchingRecipe: recipe,
        };
      }

      return {
        name: recipe.name,
        dishImage: recipe.dishImage,
        description: recipe.description,
        quality: 'Legendary Masterpiece',
        buff: recipe.buff,
        toxicityTotal: 0,
        isPoisonous: false,
        matchingRecipe: recipe,
      };
    }
  }

  // 2. Evaluate freeform mixture for toxicity
  const totalToxicity = ingredients.reduce((sum, item) => sum + item.toxicity, 0);
  const avgToxicity = totalToxicity / ingredients.length;
  const isPoisonous = avgToxicity >= 25 || ingredients.some(i => i.toxicity >= 60);

  if (isPoisonous) {
    const toxicSources = ingredients.filter(i => i.toxicity >= 25).map(i => i.name).join(', ') || 'toxic flora';
    return {
      name: 'Noxious Cauldron Sludge',
      dishImage: '/assets/aistudio/1794171803149_a05076f0.jpg',
      description: `A bubbling, pungent concoction tainted by toxic substances (${toxicSources}). Consuming this causes intense stomach spasms.`,
      quality: 'Poisonous Disaster',
      buff: {
        name: 'Violent Food Poisoning',
        effect: 'Disadvantage on Strength, Dexterity, and Constitution checks. Vomiting and cramps reduce speed to 10 ft for 12 hours.',
        durationHours: 12,
        perkType: 'poison',
        disadvantageOn: 'Physical Checks',
      },
      toxicityTotal: Math.min(100, totalToxicity),
      isPoisonous: true,
    };
  }

  // 3. Wholesome procedural dish creation
  const primaryMeat = ingredients.find(i => ['meat', 'poultry', 'seafood'].includes(i.category));
  const primaryVeg = ingredients.find(i => ['produce', 'fungus'].includes(i.category));
  const primarySpice = ingredients.find(i => i.category === 'herb_spice');
  const primaryGrain = ingredients.find(i => ['grain_dough', 'dairy_egg', 'liquid_brew'].includes(i.category));

  let dishName = '';
  let dishImage = '/assets/aistudio/iron_skillet_stew.jpg';
  let quality: CookedMeal['quality'] = 'Homestyle Fare';

  if (primaryMeat && primaryVeg) {
    dishName = `${primaryVeg.name.replace(/Wild |Fresh |Thorny |Mottled /gi, '')} Braised ${primaryMeat.name.replace(/Wild |Fresh |Prime /gi, '')}`;
    dishImage = primaryMeat.cookedImage || primaryMeat.rawImage;
    quality = ingredients.length >= 3 ? 'Delicious Country Meal' : 'Homestyle Fare';
  } else if (primaryMeat) {
    dishName = `Country Roasted ${primaryMeat.name}`;
    dishImage = primaryMeat.cookedImage || primaryMeat.rawImage;
    quality = 'Homestyle Fare';
  } else if (primaryVeg && primaryGrain) {
    dishName = `Rustic Hearth ${primaryVeg.name.replace(/Wild /gi, '')} Bake`;
    dishImage = primaryGrain.cookedImage || primaryVeg.cookedImage || primaryVeg.rawImage;
    quality = 'Delicious Country Meal';
  } else if (primaryVeg) {
    dishName = `Campfire Stewed ${primaryVeg.name}`;
    dishImage = primaryVeg.cookedImage || primaryVeg.rawImage;
    quality = 'Homestyle Fare';
  } else if (primaryGrain) {
    dishName = `Warm Country ${primaryGrain.name}`;
    dishImage = primaryGrain.cookedImage || primaryGrain.rawImage;
    quality = 'Homestyle Fare';
  } else {
    dishName = `Wilderness Herbal Medley`;
    dishImage = '/assets/aistudio/1794171095022_f545a240.jpg';
    quality = 'Homestyle Fare';
  }

  let tempHp = 6 + ingredients.length * 3;
  let buffEffect = `Restores hunger. +${tempHp} Temporary HP and advantage on Constitution saving throws against disease for 8 hours.`;
  let statBoost = `+${tempHp} Temp HP`;

  if (primarySpice) {
    buffEffect += ` Seasoned with ${primarySpice.name}, granting +1 to Initiative rolls.`;
    statBoost += `, +1 Init`;
  }

  return {
    name: dishName,
    dishImage,
    description: `A fragrant custom meal created on the ${COOKING_STATIONS.find(s => s.id === station)?.name || 'cooking station'} using ${ingredients.map(i => i.name).join(', ')}.`,
    quality,
    buff: {
      name: `Sustenance: ${dishName}`,
      effect: buffEffect,
      durationHours: 8,
      perkType: 'buff',
      tempHp,
      statBoost,
    },
    toxicityTotal: 0,
    isPoisonous: false,
  };
}
