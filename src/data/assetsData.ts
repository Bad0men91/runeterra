import { PurchasableAsset, Character, StoredAnimal, StoredVehicle, LedgerTransaction } from '../types';

export type { PurchasableAsset };

export const VEHICLES_CATALOG: PurchasableAsset[] = [
  {
    id: 'vehicle_piltover_airship',
    name: 'Piltover Hextech Airship',
    type: 'vehicle',
    category: 'air_vehicle',
    costGold: 4800,
    icon: '🎈',
    speed: '120 miles / day (Hex-Turbines)',
    capacity: '12 Passengers · 4 Tons Cargo',
    hp: 340,
    upkeep: '35 Gold Gears / month Hex-crystal tune-up',
    description: 'A gleaming brass-and-canvas Piltover dirigible lifted by cobalt Hextech rings and twin propeller nacelles.',
    lore: 'The crowning jewel of Piltover’s Age of Progress, sailing effortlessly over the Sun Gates and Great Barrier mountains.',
    perk: 'Sky Sovereign: Ignores all ground and sea obstacles; cuts continental travel times by 60%.',
  },
  {
    id: 'vehicle_firelight_hoverboard',
    name: 'Zaun Firelight Hoverboard',
    type: 'vehicle',
    category: 'air_vehicle',
    costGold: 620,
    icon: '🛹',
    speed: '65 miles / day (Hover Jet)',
    capacity: '1 Rider · 80 lbs Gear',
    hp: 75,
    upkeep: '3 Gold Gears / month chem-cells',
    description: 'A sleek winged green-glowing hoverboard engineered by Ekko’s Firelights to weave through Zaun’s vertical chasms.',
    lore: 'Built from salvaged Piltover fan-blades and Zaunite micro-turbines for rapid rooftop escapes.',
    perk: 'Sky-Surfing: +25ft speed in combat/pursuits; ignores difficult terrain, liquids, and floor traps.',
  },
  {
    id: 'vehicle_zaun_chemskiff',
    name: 'Zaun Chem-Skiff',
    type: 'vehicle',
    category: 'water_vehicle',
    costGold: 480,
    icon: '🚤',
    speed: '55 miles / day (Chem-Engine)',
    capacity: '5 Passengers · 900 lbs Cargo',
    hp: 135,
    upkeep: '6 Gold Gears / month chem-fuel',
    description: 'An armored emerald-lit iron skiff driven by a sputtering pressurized chem-turbine built for Zaun’s runoff canals and coastal smuggling.',
    lore: 'Favored by Sump runners slipping past Piltover customs boats beneath the Bridge of Progress.',
    perk: 'Smog-Screen Vent: Can release a 30ft cloud of thick green steam to break pursuit.',
  },
  {
    id: 'vehicle_bilgewater_serpent_ship',
    name: 'Bilgewater Serpent-Hunter Ship (The Syren Class)',
    type: 'vehicle',
    category: 'water_vehicle',
    costGold: 3200,
    icon: '🏴‍☠️',
    speed: '85 miles / day (Full Sails)',
    capacity: '24 Crew · 18 Tons Cargo · 8 Deck Cannons',
    hp: 420,
    upkeep: '28 Gold Gears / month crew & rigging',
    description: 'A fast, wickedly armed Bilgewater monster-hunting galleon equipped with bow harpoon winches, reinforced ironwood ribs, and twin cannon decks.',
    lore: 'Inspired by Miss Fortune’s Syren and Slaughter Fleet ships capable of hauling Abyssal Jaull-Fish.',
    perk: 'Broadside & Harpoon: Advantage on sea combat rolls and +2d10 siege damage vs sea monsters.',
  },
  {
    id: 'vehicle_bilgewater_rowskiff',
    name: 'Bilgewater Smuggler Row-Skiff',
    type: 'vehicle',
    category: 'water_vehicle',
    costGold: 75,
    icon: '🛶',
    speed: '20 miles / day (Oars)',
    capacity: '4 Passengers · 600 lbs Cargo',
    hp: 50,
    upkeep: 'None',
    description: 'Tar-sealed dark-oak rowboat with muffled oarlocks and hidden false floorboards for contraband.',
    lore: 'Every Bilgewater docks crew keeps two moored beneath the tavern pilings for sudden exits.',
    perk: 'Silent Slip: Advantage on Stealth checks when approaching ships or caves at night.',
  },
  {
    id: 'vehicle_shuriman_sandskimmer',
    name: 'Shuriman Sand-Skimmer',
    type: 'vehicle',
    category: 'land_vehicle',
    costGold: 540,
    icon: '⛵',
    speed: '70 miles / day (Desert Sail)',
    capacity: '5 Passengers · 900 lbs Cargo',
    hp: 105,
    upkeep: '4 Gold Gears / month waxed runners',
    description: 'A sleek golden-wood desert catamaran riding on polished bronze runners beneath crimson lateen sails.',
    lore: 'Crafted in Nashramae to skim effortlessly over golden dunes and outpace burrowing Xer’Sai.',
    perk: 'Dune Glider: Ignores desert difficult terrain and outruns standard sandstorms.',
  },
  {
    id: 'vehicle_freljord_icesled',
    name: 'Freljordian True-Ice Sled',
    type: 'vehicle',
    category: 'land_vehicle',
    costGold: 360,
    icon: '🛷',
    speed: '40 miles / day (Boar/Elnuk Team)',
    capacity: '6 Passengers · 2,200 lbs Cargo',
    hp: 165,
    upkeep: '2 Gold Gears / month runner oil',
    description: 'Broad glacier-skimming sleigh framed in mammoth bone and frost-iron blades built for Arctic expeditions.',
    lore: 'Used by Avarosan supply columns crossing the frozen passes between Rakelstake and Hearth-Home.',
    perk: 'Blizzard Runner: Never bogged down in deep snow, tundra ice, or sleet.',
  },
  {
    id: 'vehicle_piltover_stagecoach',
    name: 'Piltover Clockwork Stagecoach',
    type: 'vehicle',
    category: 'land_vehicle',
    costGold: 420,
    icon: '🐎',
    speed: '55 miles / day (Gyro-Springs)',
    capacity: '6 Passengers · 1,000 lbs Luggage',
    hp: 120,
    upkeep: '4 Gold Gears / month brass gears',
    description: 'An opulent glass-windowed carriage fitted with gyroscopic shock-absorbers and cobalt Hextech headlamps.',
    lore: 'Carries Clan emissaries and Academy scholars along the paved coastal avenues in total comfort.',
    perk: 'Noble Arrival: Grants +1 to Charisma checks when arriving at formal Piltover or Demacian courts.',
  },
  {
    id: 'vehicle_noxian_warwagon',
    name: 'Noxian Iron War-Wagon',
    type: 'vehicle',
    category: 'land_vehicle',
    costGold: 850,
    icon: '🛡️',
    speed: '35 miles / day (Basilisk/Horse Team)',
    capacity: '8 Soldiers · 2 Swivel Ballistas',
    hp: 260,
    upkeep: '8 Gold Gears / month iron plating',
    description: 'Black-iron armored Warmason fortress-on-wheels equipped with arrow slits, spiked wheel-hubs, and lockable armory racks.',
    lore: 'Engineered to break Demacian ambushes and carry imperial war-chests across hostile borders.',
    perk: 'Rolling Bastion: Passengers gain Three-Quarters Cover (+5 AC & DEX saves) inside.',
  },
  {
    id: 'vehicle_noxian_leviathan',
    name: 'Noxian Leviathan Dreadnought',
    type: 'vehicle',
    category: 'water_vehicle',
    costGold: 6500,
    icon: '🚢',
    speed: '75 miles / day (Oars & Iron Sails)',
    capacity: '50 Crew · 45 Tons Cargo · Siege Ram',
    hp: 650,
    upkeep: '55 Gold Gears / month fleet maintenance',
    description: 'A colossal black-steel plated imperial warship crowned with crimson sails and an iron ramming prow.',
    lore: 'Feared from the Ionian coast to Bilgewater Bay as the floating anvil of Noxian expansion.',
    perk: 'Ironclad Fortress: Resistant to fire and mundane arrows; carries siege catapults.',
  },
  {
    id: 'vehicle_ionian_spiritbarge',
    name: 'Ionian Spirit-Wood River Barge',
    type: 'vehicle',
    category: 'water_vehicle',
    costGold: 320,
    icon: '🏮',
    speed: '40 miles / day (Wind & Spirit Current)',
    capacity: '8 Passengers · 1,800 lbs Cargo',
    hp: 110,
    upkeep: '2 Gold Gears / month lantern incense',
    description: 'Graceful curved-prow Ionian vessel grown from living willow-wood and hung with warm paper spirit lanterns.',
    lore: 'Glides silently between Weh’le and the sacred river shrines of Navori.',
    perk: 'Tranquil Rest: Long rests aboard restore +4 bonus Mana and clear fear/dread.',
  },
  {
    id: 'vehicle_freight_wagon',
    name: 'Demacian Covered Trade Wagon',
    type: 'vehicle',
    category: 'land_vehicle',
    costGold: 190,
    icon: '🚛',
    speed: '28 miles / day (Draft Team)',
    capacity: '2,800 lbs Cargo · 4 Passengers',
    hp: 130,
    upkeep: '1 Gold Gear / month axle grease',
    description: 'Sturdy blue-canvas covered timber freighter built for transporting party loot, rations, and crafting stations.',
    lore: 'The backbone of trade linking Fossbarrow, High Silvermere, and the Great City.',
    perk: 'Mobile Camp: Keeps supplies bone-dry and shelters the party from rain and cold nights.',
  },
];

export const ANIMALS_CATALOG: PurchasableAsset[] = [
  // --- LIVESTOCK & RUNETERRA COMPANIONS ---
  {
    id: 'animal_poro',
    name: 'Freljordian Poro',
    type: 'animal',
    category: 'pet',
    costGold: 45,
    icon: '🐑',
    speed: '30ft (Bouncy)',
    capacity: 'Heart-Shaped Morale Booster',
    hp: 14,
    upkeep: 'Poro-Snax & Belly Rubs',
    description: 'An irresistibly fluffy snow-white Freljordian companion with curved tiny horns and an endlessly wagging pink tongue.',
    lore: 'Rumored to be completely indestructible by frost and fueled entirely by friendship and Poro-Snax.',
    perk: 'Fluffy Inspiration: Once per long rest, petting your Poro grants +1d4 morale bonus to any saving throw.',
  },
  {
    id: 'animal_poro_fluft',
    name: 'Royal Poro Fluft (Herd of 5)',
    type: 'animal',
    category: 'livestock',
    costGold: 190,
    icon: '👑',
    speed: '25ft (Rolling Snowball)',
    capacity: 'Produces 2 lbs Silky Poro-Down / week',
    hp: 45,
    upkeep: '1 Bag Poro-Snax / week',
    description: 'A joyful tumbling cluster of five well-fed Poros that pile into a living fortress around your hearth.',
    lore: 'Avarosan weavers prize naturally shed Poro-down as the warmest winter lining in Runeterra.',
    perk: 'Hearth Warmth: Keeps your camp or home cozy even during sub-zero Freljordian blizzards.',
  },
  {
    id: 'animal_elnuk',
    name: 'Freljordian Elnuk Bull',
    type: 'animal',
    category: 'livestock',
    costGold: 85,
    icon: '🐃',
    speed: '40ft',
    capacity: '800 lbs Pack · Rich Cream & Wool',
    hp: 52,
    upkeep: 'Tundra grass & hay',
    description: 'A massive, shaggy-coated northern grazing beast with dramatic curved horns and calm temperament.',
    lore: 'The cornerstone of Freljordian pastoral survival—supplying milk, cheese, heavy hides, and draft power.',
    perk: 'Daily Provisions: Yields fresh milk and hearty butter rations for up to 6 party members.',
  },
  {
    id: 'animal_chip_construct',
    name: 'Chip (Ixtali Baby Earth Elemental)',
    type: 'animal',
    category: 'pet',
    costGold: 160,
    icon: '🪨',
    speed: '25ft (Clacky Steps)',
    capacity: 'Finds Rare Gems & Ore',
    hp: 34,
    upkeep: 'Polished pebbles & kind words',
    description: 'A cheerful, knee-high pebble elemental chipped off Malphite’s ancient Ixtali mountain monolith.',
    lore: 'Loves singing rocky songs and sniffing out buried Hex-veins or precious gemstones.',
    perk: 'Stone-Sense: Advantage on checks to detect secret stone doors, cave-ins, or buried ore.',
  },
  {
    id: 'animal_clockwork_owl',
    name: 'Piltover Clockwork Owl',
    type: 'animal',
    category: 'pet',
    costGold: 220,
    icon: '🦉',
    speed: '10ft, Fly 60ft',
    capacity: 'Scout & Message Courier',
    hp: 20,
    upkeep: 'Drop of brass oil / week',
    description: 'A gleaming filigree Hextech mechanical owl with glowing cyan optical lenses and silent feathered brass wings.',
    lore: 'Crafted by Piltover Academy tinkers for aerial scouting and secure rooftop message drops.',
    perk: 'Aerial Recon: Grants advantage on scouting Perception checks within 300ft.',
  },
  {
    id: 'animal_spirit_fox',
    name: 'Ionian Spirit Fox',
    type: 'animal',
    category: 'pet',
    costGold: 180,
    icon: '🦊',
    speed: '45ft',
    capacity: 'Spirit-Realm Companion',
    hp: 28,
    upkeep: 'Sweet berries & spirit tea',
    description: 'A luminous emerald-and-sakura tailed woodland fox drawn to kindhearted travelers.',
    lore: 'Ionian folklore says a Spirit Fox never lets its bonded companion lose their way in mist or darkness.',
    perk: 'Azakana Warning: Growls softly whenever undead, demons, or invisible foes enter 60ft.',
  },
  {
    id: 'animal_wharf_hound',
    name: 'Bilgewater Wharf Hound',
    type: 'animal',
    category: 'pet',
    costGold: 60,
    icon: '🐕',
    speed: '45ft, Swim 30ft',
    capacity: 'Guard & Smuggler Spotter',
    hp: 32,
    upkeep: 'Fish scraps & dried jerky',
    description: 'A broad-shouldered, salt-crusted dock mastiff bred to guard captain’s chests and sniff out stowaways.',
    lore: 'Loyal to the bone—will happily bite a cutpurse or dive overboard to retrieve dropped treasure.',
    perk: 'Night Watch: Prevents the party from being surprised during camp or tavern ambushes.',
  },
  {
    id: 'animal_bandle_hens',
    name: 'Bandle Golden-Feather Flock (6 Hens)',
    type: 'animal',
    category: 'livestock',
    costGold: 28,
    icon: '🐔',
    speed: '20ft',
    capacity: 'Produces 6 Fresh Eggs / day',
    hp: 10,
    upkeep: 'Grain & kitchen scraps',
    description: 'Plump, brightly plumed Yordle farmstead hens that cluck merrily and lay oversized golden-yolk eggs.',
    lore: 'Prized by Runeterran tavern cooks from Demacia to Piltover for rich pastries and camp omelets.',
    perk: 'Endless Breakfast: Supplies 6 fresh cooking eggs every single morning.',
  },

  // --- RUNETERRA MOUNTS ---
  {
    id: 'animal_druvask_boar',
    name: 'Freljordian Drüvask War-Boar',
    type: 'animal',
    category: 'mount',
    costGold: 420,
    icon: '🐗',
    speed: '50ft (Cold Immune)',
    capacity: '1 Armored Rider · 400 lbs Gear',
    hp: 78,
    upkeep: 'Roots, meat & frost-berries',
    description: 'A towering, tusked glacial war-boar clad in braided iron bands—kin to Sejuani’s legendary mount Bristle.',
    lore: 'Charges straight through blizzards and shield-walls without ever breaking stride.',
    perk: 'Glacial Trample: Charging 20ft straight deals +2d6 bonus gore damage and knocks foes prone.',
  },
  {
    id: 'animal_noxian_basilisk',
    name: 'Noxian War-Basilisk',
    type: 'animal',
    category: 'mount',
    costGold: 550,
    icon: '🦎',
    speed: '45ft (Climb 25ft)',
    capacity: '1 Heavy Rider · 550 lbs Gear',
    hp: 95,
    upkeep: 'Raw beef & desert lizards',
    description: 'A terrifying six-legged armored battle reptile bred in the stockades of Basilich for Noxian cavalry.',
    lore: 'Its iron-hard scales deflect arrows while its six clawed feet scale rocky fortress walls.',
    perk: 'Armored Juggernaut: AC 16 natural scales; intimidating presence grants +2 Intimidation while mounted.',
  },
  {
    id: 'animal_skaarl_lizard',
    name: 'Skaarl-Type Steppe Lizard',
    type: 'animal',
    category: 'mount',
    costGold: 260,
    icon: '🦖',
    speed: '55ft (Sprint Burst)',
    capacity: '1 Yordle/Medium Rider · 250 lbs',
    hp: 58,
    upkeep: 'Mushroom juice & Noxian tacos',
    description: 'A loud-squawking, brightly feathered two-legged steppe reptile famous for extreme speed and comical cowardice.',
    lore: 'Kled swears his drakalops is immortal—though it occasionally bolts behind a bush when cannons roar.',
    perk: 'Unstoppable Sprint: Once per combat, dash 80ft carrying the rider without provoking attacks.',
  },
  {
    id: 'animal_demacian_silverwing',
    name: 'Demacian Silverwing Raptor',
    type: 'animal',
    category: 'mount',
    costGold: 950,
    icon: '🦅',
    speed: '30ft, Fly 70ft',
    capacity: '1 Rider · 220 lbs Gear',
    hp: 74,
    upkeep: 'Fresh venison & mountain perch',
    description: 'A breathtaking snow-white and gold-plumed aerial mount raised in the cliffside eyries of High Silvermere.',
    lore: 'Bonded for life to honorable knights and rangers patrolling Demacia’s mountainous borders.',
    perk: 'Aerial Cavalry: True 70ft flight speed and devastating diving talon ambush.',
  },
  {
    id: 'animal_noxian_warhorse',
    name: 'Noxian Iron-Barded Warhorse',
    type: 'animal',
    category: 'mount',
    costGold: 240,
    icon: '🐴',
    speed: '60ft',
    capacity: '1 Heavy Rider · 480 lbs Gear',
    hp: 50,
    upkeep: 'Oats, hay & stabling',
    description: 'A coal-black, fearless steppe destrier trained to charge straight into spear formations without flinching.',
    lore: 'Bred across Noxus’s central plains for Trifarian outriders and wandering mercenaries.',
    perk: 'Cavalry Charge: Ignores frightened conditions in battle; doubles overland road pace.',
  },
  {
    id: 'animal_shuriman_sandstrider',
    name: 'Shuriman Sand-Strider',
    type: 'animal',
    category: 'mount',
    costGold: 210,
    icon: '🐪',
    speed: '50ft (Desert Native)',
    capacity: '1 Rider · 500 lbs Cargo',
    hp: 48,
    upkeep: 'Minimal water (survives 10 days dry)',
    description: 'A long-legged golden-plumed desert mount bred by Nashramae nomads to glide across burning dunes.',
    lore: 'Smells hidden desert oases from miles away and warns riders before Xer’Sai strike from beneath.',
    perk: 'Oasis Finder: Immunity to desert heat exhaustion; detects subterranean tremors within 60ft.',
  },
];

export const ALL_PURCHASABLE_ASSETS: PurchasableAsset[] = [
  ...ANIMALS_CATALOG,
  ...VEHICLES_CATALOG,
];

export const getAssetById = (id: string): PurchasableAsset | undefined => {
  return ALL_PURCHASABLE_ASSETS.find(a => a.id === id);
};

export const purchaseAssetForCharacter = (
  character: Character,
  asset: PurchasableAsset,
  nickname?: string
): { updatedChar: Character; success: boolean; message: string } => {
  const currentGold = character.wallet?.goldGears || 0;
  if (currentGold < asset.costGold) {
    return {
      updatedChar: character,
      success: false,
      message: `Not enough Gold Gears! ${character.name} needs ${asset.costGold} Gold Gears, but only has ${currentGold} GG.`,
    };
  }

  const nextGold = currentGold - asset.costGold;
  const nextWallet = {
    ...(character.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 }),
    goldGears: nextGold,
  };

  const ledgerEntry: LedgerTransaction = {
    id: `tx-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    date: new Date().toISOString().slice(0, 10),
    amount: asset.costGold,
    direction: 'spend',
    currency: 'Gold Gears',
    note: `Purchased ${asset.name} (${nickname || asset.category})`,
  };
  const nextLedger: LedgerTransaction[] = [ledgerEntry, ...(character.ledger || [])];

  if (asset.type === 'animal') {
    const hasHome = !!character.home;
    const newAnimal: StoredAnimal = {
      id: `animal-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      name: asset.name,
      species: asset.name.split(' ')[0],
      category: asset.category as any,
      nickname: nickname || undefined,
      icon: asset.icon,
      status: hasHome ? 'pastured' : 'in_use',
      yieldInfo: asset.perk,
      notes: `${asset.description} (${hasHome ? 'Stabled at Home' : 'Traveling with Party - No Home Owned'}; Acquired for ${asset.costGold} GG)`,
      acquiredDate: new Date().toISOString().slice(0, 10),
    };

    const nextAnimals = [...(character.storedAnimals || []), newAnimal];
    const updatedHome = character.home
      ? { ...character.home, storedAnimals: [...(character.home.storedAnimals || []), newAnimal] }
      : undefined;

    const updatedChar: Character = {
      ...character,
      wallet: nextWallet,
      ledger: nextLedger,
      ...(updatedHome ? { home: updatedHome } : {}),
      storedAnimals: nextAnimals,
    };

    return {
      updatedChar,
      success: true,
      message: hasHome
        ? `Successfully purchased ${asset.name}! Safely stabled at ${character.home?.homeName}.`
        : `Successfully purchased ${asset.name}! Traveling with ${character.name}'s party baggage (no deeded home owned yet).`,
    };
  } else {
    const hasHome = !!character.home;
    const vehType: StoredVehicle['type'] =
      asset.category === 'water_vehicle' ? 'water' : asset.category === 'air_vehicle' ? 'air' : 'land';
    const vehCat: StoredVehicle['category'] =
      asset.id.includes('airship') ? 'airship'
        : asset.id.includes('hoverboard') ? 'hoverboard'
        : asset.id.includes('sandskimmer') ? 'skimmer'
        : asset.id.includes('sled') ? 'sled'
        : asset.category === 'water_vehicle' ? 'ship'
        : 'wagon';

    const newVehicle: StoredVehicle = {
      id: `veh-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      name: nickname || asset.name,
      type: vehType,
      category: vehCat,
      icon: asset.icon,
      capacity: asset.capacity || 'Passengers & Cargo',
      speed: asset.speed || 'Standard Speed',
      condition: 'Pristine',
      status: hasHome ? (vehType === 'water' ? 'docked_at_home' : 'garaged_at_home') : 'in_use',
      cargo: [],
      notes: `${asset.description} (${hasHome ? 'Stored at Home' : 'Active Party Vehicle'}; Acquired for ${asset.costGold} GG)`,
      acquiredDate: new Date().toISOString().slice(0, 10),
    };

    const nextVehicles = [...(character.storedVehicles || []), newVehicle];
    const updatedHome = character.home
      ? { ...character.home, storedVehicles: [...(character.home.storedVehicles || []), newVehicle] }
      : undefined;

    const updatedChar: Character = {
      ...character,
      wallet: nextWallet,
      ledger: nextLedger,
      ...(updatedHome ? { home: updatedHome } : {}),
      storedVehicles: nextVehicles,
    };

    return {
      updatedChar,
      success: true,
      message: hasHome
        ? `Successfully purchased ${asset.name}! Safely housed at ${character.home?.homeName}.`
        : `Successfully purchased ${asset.name}! Ready for active travel with ${character.name}.`,
    };
  }
};
