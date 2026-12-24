import { WorldClock } from '../types';

export interface CaravanCommodity {
  id: string;
  name: string;
  category: 'ingredient' | 'recipe' | 'spice' | 'relic';
  priceGold: number;
  description: string;
  stockMax: number;
  image: string;
  perkNote?: string;
  ingredientId?: string;
}

export interface CaravanWaypoint {
  settlementId: string;
  name: string;
  x: number;
  y: number;
  startDay: number;
  stayDurationDays: number;
}

export interface TravelingCaravan {
  id: string;
  name: string;
  tagline: string;
  masterName: string;
  masterTitle: string;
  masterPortrait: string;
  icon: string;
  vehicleType: 'Hextech Sky-Airship' | 'Shuriman Sand-Skimmer Fleet' | 'Freljordian Drüvask Sled Train' | 'Bilgewater Serpent-Runner Sloop';
  regionName: string;
  bannerColor: string;
  accentColor: string;
  lore: string;
  greetingDialogues: string[];
  waypoints: CaravanWaypoint[];
  exclusiveWares: CaravanCommodity[];
}

export interface CaravanCurrentStatus {
  caravan: TravelingCaravan;
  status: 'Camped in Settlement' | 'Traveling on Road';
  currentSettlement: CaravanWaypoint;
  nextSettlement: CaravanWaypoint;
  daysRemainingInTown?: number;
  daysUntilNextTown?: number;
  progressPercent: number;
  currentCoords: { x: number; y: number };
}

export const TRAVELING_CARAVANS: TravelingCaravan[] = [
  {
    id: 'caravan_hextech_express',
    name: 'The Piltover Sky-Galleon Express',
    tagline: 'Hextech Curios, Progress Spices & Academy Delicacies across Valoran',
    masterName: 'Captain Tobias Vane',
    masterTitle: 'Master Airship Broker of Clan Medarda',
    masterPortrait: '⚙️',
    icon: '🎈',
    vehicleType: 'Hextech Sky-Airship',
    regionName: 'Piltover, Demacia & Noxus Sky-Lanes',
    bannerColor: 'from-cyan-950/90 via-slate-900/90 to-amber-950/80 border-[#0ac8b9]',
    accentColor: '#0ac8b9',
    lore: 'Cruising high above mountain ambushes on cobalt Hextech rings, this luxury brass merchant zeppelin delivers rare Academy spices, clockwork gadgets, and gourmet wines between Piltover, Demacia, and Noxus Prime.',
    greetingDialogues: [
      'Welcome aboard the Progress Express! Gold Gears talk and Hex Crystals fly!',
      'Fresh off the Sun Gates docks—finest Piltover espresso, Control Wards, and gourmet spices.',
      'Why march through mud when the finest wares in Runeterra drop straight from the clouds?'
    ],
    waypoints: [
      { settlementId: 'piltover', name: 'Piltover', x: 59.5, y: 51.0, startDay: 1, stayDurationDays: 5 },
      { settlementId: 'noxus_prime', name: 'Noxus Prime', x: 49.0, y: 31.0, startDay: 9, stayDurationDays: 5 },
      { settlementId: 'great_city_demacia', name: 'Great City of Demacia', x: 28.5, y: 44.0, startDay: 17, stayDurationDays: 5 },
      { settlementId: 'sun_gates', name: 'The Sun Gates', x: 64.5, y: 50.0, startDay: 24, stayDurationDays: 4 },
    ],
    exclusiveWares: [
      { id: 'cw_hex_spice', name: 'Piltover Blue-Spark Saffron', category: 'spice', priceGold: 45, description: 'Crystalline spice that makes stews shimmer with invigorating energy.', stockMax: 6, image: '✨', perkNote: '+1d6 Bonus Mana on cooked meals' },
      { id: 'cw_control_ward', name: 'Academy Control Ward Bundle (x2)', category: 'relic', priceGold: 130, description: 'Twin glowing magenta detection crystals calibrated by Piltover Wardens.', stockMax: 4, image: '🔮', perkNote: 'Reveals invisible foes in 60ft' },
      { id: 'cw_zaun_fizz', name: 'Progress Day Espresso Beans', category: 'ingredient', priceGold: 28, description: 'Triple-roasted coastal beans prized by sleepless inventors.', stockMax: 8, image: '☕', perkNote: '+4 Initiative for 4 hours' },
    ],
  },
  {
    id: 'caravan_sun_skimmer',
    name: 'The Sun-Disc Oasis Convoy',
    tagline: 'Shuriman Spices, Sun-Gold Relics & Ixtali Jungle Botanicals',
    masterName: 'Nadia of Nashramae',
    masterTitle: 'Grand Navigator of the Golden Dunes',
    masterPortrait: '☀️',
    icon: '⛵',
    vehicleType: 'Shuriman Sand-Skimmer Fleet',
    regionName: 'Shurima, Mount Targon & Ixtal Borders',
    bannerColor: 'from-amber-950/90 via-yellow-950/80 to-stone-900 border-amber-400',
    accentColor: '#eab308',
    lore: 'Sailing six crimson-winged sand-skimmers in tight formation, Nadia’s desert guild outruns burrowing Xer’Sai to deliver sweet oasis dates, rare Ixtali herbs, and unearthed Ascended trinkets.',
    greetingDialogues: [
      'May the Oasis cool your brow, traveler! Step into the shade and inspect Shurima’s finest.',
      'We outran two sandstorms and a Xer’Sai pack to bring these Nashramae saffron jars intact!',
      'Looking for Void-Bane tonic or golden Sun-Disc spice? You found the right convoy.'
    ],
    waypoints: [
      { settlementId: 'capital_shurima', name: 'Capital of Shurima', x: 55.5, y: 63.0, startDay: 1, stayDurationDays: 5 },
      { settlementId: 'nashramae', name: 'Nashramae', x: 61.5, y: 73.5, startDay: 9, stayDurationDays: 5 },
      { settlementId: 'belzhun', name: 'Bel’zhun', x: 57.0, y: 81.5, startDay: 17, stayDurationDays: 4 },
      { settlementId: 'mount_targon', name: 'Mount Targon Foothills', x: 38.0, y: 82.0, startDay: 24, stayDurationDays: 5 },
    ],
    exclusiveWares: [
      { id: 'cw_oasis_honey', name: 'Golden Sun-Disc Honey', category: 'ingredient', priceGold: 35, description: 'Radiant amber nectar from Azir’s restored oasis gardens.', stockMax: 6, image: '🍯', perkNote: 'Restores +2d6 HP in meals' },
      { id: 'cw_void_tonic', name: 'Bel’zhun Void-Bane Spice', category: 'spice', priceGold: 65, description: 'Pungent sun-cactus powder guarding minds against Void whispers.', stockMax: 5, image: '🌶️', perkNote: 'Advantage vs Psychic/Poison' },
      { id: 'cw_targon_salt', name: 'Starlight Mountain Sea-Salt', category: 'spice', priceGold: 50, description: 'Iridescent salt crystals scraped from Mount Targon’s silver springs.', stockMax: 4, image: '⭐', perkNote: '+10 Temp HP on feasts' },
    ],
  },
  {
    id: 'caravan_poro_sled',
    name: 'Ornn’s Hearth & Poro Sled-Train',
    tagline: 'Freljordian Warmblood Mead, Poro-Snax & Hearth-Iron Curios',
    masterName: 'Bram Iron-Beard',
    masterTitle: 'Avarosan Hearth-Master & Sled Captain',
    masterPortrait: '❄️',
    icon: '🛷',
    vehicleType: 'Freljordian Drüvask Sled Train',
    regionName: 'The Freljord & Northern Demacia',
    bannerColor: 'from-blue-950/90 via-slate-900/90 to-cyan-950/80 border-sky-400',
    accentColor: '#38bdf8',
    lore: 'Pulled by armored Drüvask boars with a joyful herd of Poros riding atop the fur-lined crates, Bram’s winter caravan brings roaring warmth, smoked tundra cuts, and Hearth-Home steel through the worst blizzards.',
    greetingDialogues: [
      'Come near the brazier, friend! Nothing cures frostbite like hot Elnuk stew and Hearth-Mead.',
      'Careful—the Poros in crate three will steal your boots if you smell like Poro-Snax!',
      'Cold winds howl, yet our sled runners never freeze.'
    ],
    waypoints: [
      { settlementId: 'rakelstake', name: 'Rakelstake', x: 20.0, y: 29.0, startDay: 2, stayDurationDays: 5 },
      { settlementId: 'hearth_home', name: 'Hearth-Home', x: 32.0, y: 25.5, startDay: 10, stayDurationDays: 5 },
      { settlementId: 'high_silvermere', name: 'High Silvermere', x: 35.5, y: 40.5, startDay: 18, stayDurationDays: 5 },
      { settlementId: 'fossbarrow', name: 'Fossbarrow', x: 24.5, y: 38.5, startDay: 25, stayDurationDays: 4 },
    ],
    exclusiveWares: [
      { id: 'cw_poro_snax', name: 'Masterwork Poro-Snax Crate (x6)', category: 'ingredient', priceGold: 30, description: 'Savory hearth-baked heart biscuits beloved by Poros and travelers alike.', stockMax: 10, image: '🍪', perkNote: 'Instant Poro friendship + 2d6 heal' },
      { id: 'cw_frost_berry', name: 'True-Ice Frostberries', category: 'ingredient', priceGold: 42, description: 'Crystalline azure northern berries that never melt in warm pans.', stockMax: 6, image: '🫐', perkNote: 'Grants Cold Resistance' },
      { id: 'cw_hearth_mead', name: 'Gragas-Approved Hearth Cask', category: 'relic', priceGold: 75, description: 'Spiced golden winter brew radiating bonfire heat inside the chest.', stockMax: 4, image: '🍺', perkNote: 'Immunity to freezing cold for 8 hrs' },
    ],
  },
  {
    id: 'caravan_serpent_runner',
    name: 'The Crimson Serpent Smuggler-Sloop',
    tagline: 'Bilgewater Rum, Ionian Spirit Teas & Black-Market Treasures',
    masterName: 'Quartermaster Vexra “Two-Dice”',
    masterTitle: 'Free Captain of the Eastern Seas',
    masterPortrait: '🏴‍☠️',
    icon: '🏴‍☠️',
    vehicleType: 'Bilgewater Serpent-Runner Sloop',
    regionName: 'Bilgewater, Ionia & Sun Gates Ports',
    bannerColor: 'from-orange-950/90 via-red-950/80 to-slate-900 border-orange-400',
    accentColor: '#f97316',
    lore: 'Dodging Noxian galleys and Shadow Isles fog alike, Vexra’s nimble pirate sloop trades Ionian Spirit Blossom teas, Bilgewater blood-oranges, and discreet contraband across every eastern port.',
    greetingDialogues: [
      'Keep your hand on your Silver Serpents and your eyes on the finest loot east of the Sun Gates!',
      'Fresh Ionian sakura tea AND Gangplank-grade blood oranges—where else do you find both?',
      'No Council taxes aboard my deck, mate. Just fair coin and fast deals.'
    ],
    waypoints: [
      { settlementId: 'bilgewater_bay', name: 'Bilgewater Bay', x: 78.5, y: 62.0, startDay: 1, stayDurationDays: 5 },
      { settlementId: 'wehle', name: 'Weh’le (Ionia)', x: 75.0, y: 34.5, startDay: 9, stayDurationDays: 5 },
      { settlementId: 'rasiliama', name: 'Rasiliama', x: 53.0, y: 25.5, startDay: 17, stayDurationDays: 4 },
      { settlementId: 'zaun', name: 'Zaun Canal Docks', x: 59.5, y: 57.0, startDay: 24, stayDurationDays: 5 },
    ],
    exclusiveWares: [
      { id: 'cw_blood_orange', name: 'Bilgewater Cured Blood-Oranges', category: 'ingredient', priceGold: 32, description: 'Zesty salt-cured citrus notorious for snapping pirates out of curses and stuns.', stockMax: 8, image: '🍊', perkNote: 'Cleanse 1 negative status' },
      { id: 'cw_sakura_tea', name: 'Weh’le Spirit Blossom Leaves', category: 'spice', priceGold: 55, description: 'Luminous pink Ionian tea leaves that soothe weary spirits.', stockMax: 5, image: '🌸', perkNote: '+10 Mana recovery' },
      { id: 'cw_serpent_rum', name: 'Black-Spiced Kraken Reserve', category: 'relic', priceGold: 60, description: 'Aged Bilgewater rum bottled with a glowing Buhru ward cork.', stockMax: 5, image: '🍾', perkNote: 'Immunity to Fear & Mist Dread' },
    ],
  },
];

export function getCaravanStatus(caravan: TravelingCaravan, worldClock: WorldClock): CaravanCurrentStatus {
  const currentDay = Math.max(1, Math.min(30, worldClock.day || 1));
  const waypoints = caravan.waypoints;

  let activeWpIndex = 0;
  for (let i = 0; i < waypoints.length; i++) {
    const wp = waypoints[i];
    const nextWp = waypoints[(i + 1) % waypoints.length];

    let segmentEnd = nextWp.startDay;
    if (segmentEnd <= wp.startDay) {
      segmentEnd += 30;
    }

    let checkDay = currentDay;
    if (checkDay < wp.startDay) {
      checkDay += 30;
    }

    if (checkDay >= wp.startDay && checkDay < segmentEnd) {
      activeWpIndex = i;
      break;
    }
  }

  const currentWp = waypoints[activeWpIndex];
  const nextWp = waypoints[(activeWpIndex + 1) % waypoints.length];

  let effectiveDay = currentDay;
  if (effectiveDay < currentWp.startDay) {
    effectiveDay += 30;
  }
  const daysSinceArrival = effectiveDay - currentWp.startDay;

  if (daysSinceArrival < currentWp.stayDurationDays) {
    const daysRemaining = currentWp.stayDurationDays - daysSinceArrival;
    return {
      caravan,
      status: 'Camped in Settlement',
      currentSettlement: currentWp,
      nextSettlement: nextWp,
      daysRemainingInTown: daysRemaining,
      progressPercent: 0,
      currentCoords: { x: currentWp.x, y: currentWp.y },
    };
  }

  let totalTravelWindow = nextWp.startDay - (currentWp.startDay + currentWp.stayDurationDays);
  if (totalTravelWindow <= 0) {
    totalTravelWindow += 30;
  }
  const daysOnRoad = daysSinceArrival - currentWp.stayDurationDays;
  const progressPercent = Math.min(0.95, Math.max(0.05, daysOnRoad / Math.max(1, totalTravelWindow)));

  const curX = currentWp.x + (nextWp.x - currentWp.x) * progressPercent;
  const curY = currentWp.y + (nextWp.y - currentWp.y) * progressPercent;

  let daysUntil = nextWp.startDay - currentDay;
  if (daysUntil <= 0) daysUntil += 30;

  return {
    caravan,
    status: 'Traveling on Road',
    currentSettlement: currentWp,
    nextSettlement: nextWp,
    daysUntilNextTown: daysUntil,
    progressPercent: Math.round(progressPercent * 100),
    currentCoords: { x: Math.round(curX * 10) / 10, y: Math.round(curY * 10) / 10 },
  };
}

export function getAllCaravanStatuses(worldClock: WorldClock): CaravanCurrentStatus[] {
  return TRAVELING_CARAVANS.map(c => getCaravanStatus(c, worldClock));
}
