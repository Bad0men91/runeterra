import { CourierCarrierDefinition } from '../types';

export const COURIER_CARRIERS: CourierCarrierDefinition[] = [
  {
    id: 'carrier_falcon',
    name: 'Demacian Silverwing Hawk',
    title: 'Skyward Valor Messenger',
    icon: '🦅',
    speedDesc: 'Ultra-Fast Aerial Post (45s transit / 2h lore)',
    defaultSeconds: 45,
    inGameHours: 2,
    cargoCapacity: 'Dispatches, Wax Seals & Small Gems (Up to 100 Gold Gears)',
    reliability: '98% (Soars above mountain passes & Noxian patrols)',
    description: 'Trained in the gleaming aeries of High Silvermere alongside Quinn’s rangers. Recognizes recipient crests and banners from miles aloft.',
    flavorQuote: '"Neither Freljordian gale nor border blockade stays a Silverwing from its mark."',
    goldFee: 5,
    perks: ['Bypasses all road bandits & barricades', 'Immune to muddy roads', 'Fastest aerial delivery speed'],
    bannerColor: 'from-sky-900 to-indigo-950 border-sky-400 text-sky-200',
  },
  {
    id: 'royal_outrider',
    name: 'Piltover Hex-Pneumatic & Outrider Relay',
    title: 'Progress Highway Express',
    icon: '🐎',
    speedDesc: 'Reliable Trade Relay (90s transit / 6h lore)',
    defaultSeconds: 90,
    inGameHours: 6,
    cargoCapacity: 'Parcels, Weapons & Coin Pouches (Up to 1,000 Gold Gears)',
    reliability: '95% (Escorted by Piltover Wardens & Sun Gate guards)',
    description: 'Dispatched from Piltover’s gleaming relay spires along paved trade roads. Couriers swap mounts and pneumatic pods at every waystation.',
    flavorQuote: '"By Council seal and Hextech clockwork, Progress never arrives late."',
    goldFee: 10,
    perks: ['Can carry heavy weapons & armor', 'Armed Warden escort repels raiders', 'Delivers directly to camp or tavern'],
    bannerColor: 'from-amber-950 to-orange-950 border-amber-500 text-amber-200',
  },
  {
    id: 'arcane_wisp',
    name: 'Ionian Spirit Blossom Wisp',
    title: 'Ethereal Spirit-Realm Courier',
    icon: '🔮',
    speedDesc: 'Spirit-Step Teleportation (20s transit / Instant lore)',
    defaultSeconds: 20,
    inGameHours: 1,
    cargoCapacity: 'Sealed Rune Envelopes & Enchanted Rings',
    reliability: '99% (Phases through walls, ruins, and Shadow Mist)',
    description: 'A luminous mote of Ionian spirit magic bound to a silk tether. It slips through the Spirit Realm to materialize directly in the recipient’s palm.',
    flavorQuote: '"A chime of spirit wind, a drifting petal, and the letter rests upon your hand."',
    goldFee: 25,
    perks: ['Instant ethereal delivery anywhere', 'Can deliver inside sealed vaults', 'Leaves no trail for Black Rose spies'],
    bannerColor: 'from-purple-950 to-fuchsia-950 border-purple-400 text-purple-200',
  },
  {
    id: 'wyvern_express',
    name: 'Piltover Hextech Sky-Skiff',
    title: 'Heavy Airship Freight',
    icon: '🚀',
    speedDesc: 'Heavy Aerial Freight (60s transit / 4h lore)',
    defaultSeconds: 60,
    inGameHours: 4,
    cargoCapacity: 'Heavy Crates, Warmog Armor & Chests (Up to 5,000 Gold Gears)',
    reliability: '96% (Armed with Hextech pulse turrets — raiders steer clear)',
    description: 'Sleek brass-and-cobalt Piltover cargo dirigibles powered by refined Hex-Crystals. Capable of air-dropping locked trunks into remote wilderness camps.',
    flavorQuote: '"When a haul is too heavy for a horse and too prized for Bilgewater waters, charter a Sky-Skiff."',
    goldFee: 35,
    perks: ['Unlimited cargo & coin weight', 'Deters bandits & sea monsters', 'No wilderness landing penalty'],
    bannerColor: 'from-cyan-950 to-teal-950 border-cyan-400 text-cyan-200',
  },
  {
    id: 'vault_tortoise',
    name: 'Noxian War-Basilisk Armored Convoy',
    title: 'Ironclad Trifarix Freight',
    icon: '🦏',
    speedDesc: 'Indestructible Heavy Wagon (180s transit / 24h lore)',
    defaultSeconds: 180,
    inGameHours: 24,
    cargoCapacity: 'Massive Vaults, Party Stashes & Relics (Unlimited Gold Gears)',
    reliability: '100% (Reinforced Noxian steel & ballista escort)',
    description: 'Colossal horned basilisks pulling a blackened steel siege-wagon. Nothing short of an Elemental Drake can crack its riveted hull.',
    flavorQuote: '"Steady as the Immortal Bastion, armored like Darius himself."',
    goldFee: 15,
    perks: ['100% loss-proof guarantee', 'Carries party treasury & oversized goods', 'Indestructible under any hazard'],
    bannerColor: 'from-red-950 to-stone-900 border-red-500 text-red-200',
  },
  {
    id: 'shadow_bat',
    name: 'Zaun Firelight Hover-Runner',
    title: 'Clandestine Undercity Courier',
    icon: '🛹',
    speedDesc: 'Nocturnal Stealth Flight (40s transit / 3h lore)',
    defaultSeconds: 40,
    inGameHours: 3,
    cargoCapacity: 'Coded Scrolls, Shimmer Vials & Concealed Blades',
    reliability: '94% (Darts silently through alleys and vents at night)',
    description: 'Masked Zaunite hoverboard scouts weaving through the Sump’s chem-fog and Piltover’s rooftops unseen by Enforcers or Chem-Barons.',
    flavorQuote: '"A green trail in the fog, a tap on the window—gone before the Wardens blink."',
    goldFee: 12,
    perks: ['DM-blind clandestine option', 'Bypasses city gate Enforcers', 'Includes encrypted Firelight cipher seal'],
    bannerColor: 'from-emerald-950 to-zinc-900 border-emerald-500 text-emerald-300',
  },
];

export const getCarrierById = (id?: string): CourierCarrierDefinition => {
  return COURIER_CARRIERS.find((c) => c.id === id) || COURIER_CARRIERS[0];
};

/**
 * Calculates transit time considering carrier speed, express surcharge, and recipient estate status
 */
export const calculateTransitTime = (
  carrierId: string,
  isExpress: boolean,
  hasEstate: boolean
): { seconds: number; inGameHours: number } => {
  const carrier = getCarrierById(carrierId);
  let seconds = carrier.defaultSeconds;
  let inGameHours = carrier.inGameHours;

  if (isExpress) {
    seconds = Math.max(10, Math.round(seconds * 0.5));
    inGameHours = Math.max(1, Math.round(inGameHours * 0.5));
  }

  // Without a registered estate, couriers must scout wild camps (unless sky-skiff or spirit wisp)
  if (!hasEstate && carrier.id !== 'wyvern_express' && carrier.id !== 'arcane_wisp') {
    seconds = Math.round(seconds * 1.5);
    inGameHours = Math.round(inGameHours * 2);
  }

  return { seconds, inGameHours };
};
