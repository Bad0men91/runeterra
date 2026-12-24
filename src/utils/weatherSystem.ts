import { WorldClock, WeatherRecord, RegionalClimateProfile, WeatherOverride } from '../types';
import { MAP_LOCATIONS } from '../data/worldMapData';

// Month names in the Runeterra Calendar (12 months, 30 days each = 360-day year)
export const RUNETERRA_MONTH_NAMES = [
  'Frostguard', 'True-Ice', 'Springthaw', 'Blossomtide', 'Suncrest', 'Scorchdune',
  'Tempesttide', 'Hextide', 'Harvestmoon', 'Emberleaf', 'Harrowing', 'Solstice End'
];

/**
 * 1. RUNETERRA REGIONAL CLIMATE PROFILES
 * - The Freljord: Arctic/Alaskan perpetual snow & freezing temperatures year-round.
 * - Shurima: Arid Desert, scorching hot, never snows (Winter is cool, never freezing).
 * - Piltover & Zaun, Demacia, Noxus, Ionia, Targon, Bandle City: Distinct four-season climates.
 * - Ixtal: Tropical Rainforest, humid and monsoonal year-round.
 * - Bilgewater: Maritime Tropical Archipelago, sea winds and squalls.
 * - The Shadow Isles: Haunted Black Mist maritime chill, spectral fog and eerie squalls.
 */
export const REGIONAL_CLIMATES: Record<string, RegionalClimateProfile> = {
  freljord: {
    regionId: 'freljord',
    regionName: 'The Freljord',
    biomeName: 'Glacial Tundra & True-Ice Peaks',
    climateCategory: 'Arctic/Alaskan',
    description: 'A frozen northern frontier of permafrost, glacial mountains, and howling sub-zero gales. Perpetual snow and freezing temperatures persist all year round; summer brings only pale sun over packed ice.',
    temperatureRules: {
      winter: { minF: -28, maxF: 8, summary: 'Extreme True-Ice frost (-33°C to -13°C). Blinding blizzards, black ice, and bitter polar gales.' },
      spring: { minF: 6, maxF: 24, summary: 'Glacial thaw wind (-14°C to -4°C). Freezing sleet, blowing ice dust, and frost fogs.' },
      summer: { minF: 20, maxF: 35, summary: 'Cool Arctic summer (-6°C to 2°C). Pale sun over glaciers, crisp winds. Never hot.' },
      storm: { minF: 12, maxF: 26, summary: 'Freljordian blizzard squalls (-11°C to -3°C). Violent coastal ice tempest and howling snow.' },
      autumn: { minF: -10, maxF: 16, summary: 'Early polar freeze (-23°C to -9°C). Rapid hard freeze, tundra blizzards, auroral skies.' },
    },
    survivalAdvice: 'Winter furs, Hearth-Mead, or Iceborn heritage mandatory. DC 10-15 CON save per hour exposed without cold gear.',
    extremePhenomena: [
      'Howling Abyss Whiteout (-28°F, 65 mph winds)',
      'Volibear Thunder-Blizzard',
      'True-Ice Diamond Dust Squall',
      'Auroral Frost Surge'
    ],
  },
  shurima: {
    regionId: 'shurima',
    regionName: 'Shurima',
    biomeName: 'Arid Golden Desert & Sun-Disc Oasis',
    climateCategory: 'Arid Desert',
    description: 'A blistering desert expanse of towering sand dunes, sunlit oasis cities, and ancient canyons. Extremely hot most of the year with cool, crisp winters. It NEVER snows in Shurima.',
    temperatureRules: {
      winter: { minF: 52, maxF: 68, summary: 'Cool desert winter (11°C to 20°C). Crisp clear breezes, starry nights. Never freezes, never snows.' },
      spring: { minF: 78, maxF: 94, summary: 'Warm oasis spring (25°C to 34°C). Radiant Sun Disc glare, warm thermal winds, dry air.' },
      summer: { minF: 104, maxF: 122, summary: 'Blistering Scorchdune heat (40°C to 50°C). Shimmering heat mirages and severe dehydration risk.' },
      storm: { minF: 90, maxF: 106, summary: 'Shuriman Sandstorms & Dry Lightning (32°C to 41°C). Towering walls of golden dust. Never snows.' },
      autumn: { minF: 80, maxF: 96, summary: 'Mellowing desert warmth (27°C to 36°C). Amber dusk skies and warm canyon winds.' },
    },
    survivalAdvice: 'Carry 2x water rations or Oasis Nectar. Midday travel without desert robes triggers DC 12 CON save vs Heat Stroke.',
    extremePhenomena: [
      'Sun-Disc Solar Surge (122°F, blinding glare)',
      'Colossal Golden Sandstorm (55 mph wall of sand)',
      'Icathian Static Dust Squall',
      'Desert Glass-Wind Sirocco'
    ],
  },
  piltover_zaun: {
    regionId: 'piltover_zaun',
    regionName: 'Piltover & Zaun',
    biomeName: 'Temperate Coastal Cliffs & Undercity Smog',
    climateCategory: 'Temperate Four-Season',
    description: 'Sunlit sea breezes sweep across Piltover’s gilded cliffside towers while pressurized steam and emerald Gray drift through Zaun below. Experiences all four temperate seasons.',
    temperatureRules: {
      winter: { minF: 28, maxF: 44, summary: 'Crisp coastal winter (-2°C to 7°C). Light snow flurries atop Piltover bridges, chilly mist in the Lanes.' },
      spring: { minF: 52, maxF: 68, summary: 'Mild Progress-Day spring (11°C to 20°C). Bright sea sun, gentle rain showers washing away the Gray.' },
      summer: { minF: 74, maxF: 88, summary: 'Warm golden summer (23°C to 31°C). Ideal airship weather above; humid steam pipes in the Sump.' },
      storm: { minF: 64, maxF: 78, summary: 'Sun Gate electrical squalls (18°C to 26°C). Dramatic lightning cracking off Hextech spires.' },
      autumn: { minF: 46, maxF: 62, summary: 'Brisk brass-tinted autumn (8°C to 17°C). Harbor fogs and steady trade winds.' },
    },
    survivalAdvice: 'Comfortable in Piltover year-round; pack a Zaun Respirator Mask when descending into lower Sump levels during still air.',
    extremePhenomena: [
      'Thick Zaun Gray Inversion (zero visibility in Lanes)',
      'Hexgate Lightning Squall',
      'Sun Gates Gale Surge',
      'Winter Bridge Ice-Fog'
    ],
  },
  demacia: {
    regionId: 'demacia',
    regionName: 'Demacia',
    biomeName: 'Temperate Valleys & Petricite Highlands',
    climateCategory: 'Temperate Four-Season',
    description: 'Verdant farmland, cool Petricite forests, and clear blue skies experiencing four classic, distinct seasons—from snowy alpine winters to crisp golden harvests.',
    temperatureRules: {
      winter: { minF: 22, maxF: 38, summary: 'Frosty Demacian winter (-6°C to 3°C). Crisp snowfall on white stone towers and frosty valleys.' },
      spring: { minF: 50, maxF: 66, summary: 'Blossoming valley spring (10°C to 19°C). Mild rains, blooming clover, clear skies.' },
      summer: { minF: 74, maxF: 87, summary: 'Radiant golden summer (23°C to 31°C). Warm pleasant days ideal for patrols and tourneys.' },
      storm: { minF: 64, maxF: 78, summary: 'Highland summer thunderheads (18°C to 26°C). Heavy valley rainstorms and rolling thunder.' },
      autumn: { minF: 44, maxF: 60, summary: 'Crisp harvest autumn (7°C to 16°C). Amber foliage and misty mornings in Fossbarrow.' },
    },
    survivalAdvice: 'Pack warm cloaks for winter mountain passes near High Silvermere and waterproof gear in spring.',
    extremePhenomena: [
      'Fossbarrow Ghost-Fog',
      'High Silvermere Winter Gale',
      'Summer Valley Cloudburst',
      'Deep Midwinter Frost Lock'
    ],
  },
  noxus: {
    regionId: 'noxus',
    regionName: 'Noxus',
    biomeName: 'Rugged Steppe & Basalt Highlands',
    climateCategory: 'Temperate Four-Season',
    description: 'Harsh, dramatic continental weather across sweeping war-steppes and obsidian highlands—bitter dry winters, scorching summers, and violent autumn windstorms.',
    temperatureRules: {
      winter: { minF: 18, maxF: 35, summary: 'Bitter iron winter (-8°C to 2°C). Cutting steppe winds, hard frost, and ash-tinted snow.' },
      spring: { minF: 48, maxF: 66, summary: 'Windy steppe spring (9°C to 19°C). Rapid snowmelt, muddy march roads, fierce squalls.' },
      summer: { minF: 80, maxF: 96, summary: 'Dry blazing summer (27°C to 36°C). Baking basalt plains and thunderous heatwaves.' },
      storm: { minF: 66, maxF: 82, summary: 'Crimson thunder-squalls (19°C to 28°C). Violent lightning storms and hail over Noxus Prime.' },
      autumn: { minF: 42, maxF: 60, summary: 'Sharp crimson autumn (6°C to 16°C). Dry gales sweeping across the Immortal Bastion.' },
    },
    survivalAdvice: 'Steppe weather turns swiftly; carry heavy cloaks for sudden cold snaps and dry rations.',
    extremePhenomena: [
      'Bastion Ash-Gale',
      'Steppe Hailstorm',
      'Scorching Basalt Heatwave (97°F)',
      'Iron-Frost Cold Snap'
    ],
  },
  ionia: {
    regionId: 'ionia',
    regionName: 'Ionia (The First Lands)',
    biomeName: 'Temperate Spirit-Blossom Archipelago',
    climateCategory: 'Temperate Mediterranean',
    description: 'Harmonious island climate guided by living spirit magic: blossom-filled springs, warm misty summers, lantern-lit autumns, and mild snowy highland winters.',
    temperatureRules: {
      winter: { minF: 36, maxF: 52, summary: 'Quiet misty winter (2°C to 11°C). Soft mountain snow in Kinkou peaks, mild rains along Weh’le.' },
      spring: { minF: 58, maxF: 72, summary: 'Spirit Blossom spring (14°C to 22°C). Pink petals drifting on warm breezes and luminous mist.' },
      summer: { minF: 76, maxF: 88, summary: 'Lush emerald summer (24°C to 31°C). Sun-dappled forests and refreshing afternoon showers.' },
      storm: { minF: 68, maxF: 80, summary: 'Island monsoon squalls (20°C to 27°C). Singing windstorms and spirit-lit lightning.' },
      autumn: { minF: 52, maxF: 68, summary: 'Golden maple autumn (11°C to 20°C). Crisp pagoda dawns and tranquil skies.' },
    },
    survivalAdvice: 'Gentle climate overall, though sudden spirit-mists can disorient travelers who disrespect sacred groves.',
    extremePhenomena: [
      'Spirit-Realm Mist Convergence',
      'Ionian Sea Typhoon Squall',
      'Blossom-Storm Petal Gale',
      'Kinkou Mountain Snowdrift'
    ],
  },
  targon: {
    regionId: 'targon',
    regionName: 'Mount Targon',
    biomeName: 'Celestial Alpine Peaks & Starlit Cliffs',
    climateCategory: 'Temperate Four-Season',
    description: 'Thin crisp mountain air and brilliant sunlit skies at the foothills giving way to sub-zero cosmic winds near the starlit Peak.',
    temperatureRules: {
      winter: { minF: 12, maxF: 32, summary: 'Frigid alpine winter (-11°C to 0°C). Deep cliff snow and glittering star-frost.' },
      spring: { minF: 40, maxF: 58, summary: 'Clear highland spring (4°C to 14°C). Brisk winds and melting glacier streams.' },
      summer: { minF: 60, maxF: 78, summary: 'Radiant Solari summer (16°C to 26°C). Intense mountain sunlight and crisp starry nights.' },
      storm: { minF: 44, maxF: 62, summary: 'Celestial thunderheads (7°C to 17°C). Blinding lightning dancing around mountain spires.' },
      autumn: { minF: 34, maxF: 52, summary: 'Crisp twilight autumn (1°C to 11°C). Silver moon-mists and early ridge snow.' },
    },
    survivalAdvice: 'Altitude and night chill drop rapidly; crampons, cloaks, and warm rations essential.',
    extremePhenomena: [
      'Celestial Aurora Gale',
      'Mount Targon Rockslide Squall',
      'Solar Flare Heat-Ray',
      'Summit Whiteout'
    ],
  },
  ixtal: {
    regionId: 'ixtal',
    regionName: 'Ixtal',
    biomeName: 'Dense Tropical Rainforest & Jade Canopy',
    climateCategory: 'Tropical Rainforest',
    description: 'Steamy, lush equatorial rainforest shrouded in emerald mist, humming with elemental magic and heavy tropical rainfall year-round.',
    temperatureRules: {
      winter: { minF: 74, maxF: 88, summary: 'Warm jungle winter (23°C to 31°C). Steamy morning mists and afternoon showers.' },
      spring: { minF: 78, maxF: 90, summary: 'Humid jungle spring (26°C to 32°C). Heavy rainfall and explosive wild flora.' },
      summer: { minF: 86, maxF: 98, summary: 'Sweltering canopy summer (30°C to 37°C). Oppressive humidity and sudden storms.' },
      storm: { minF: 76, maxF: 86, summary: 'Elemental Monsoon Deluge (24°C to 30°C). Torrential rain, river surges, and green lightning.' },
      autumn: { minF: 76, maxF: 88, summary: 'Balmy wet autumn (24°C to 31°C). Glowing canopy dew and humid twilight.' },
    },
    survivalAdvice: 'Anti-venom, moisture-sealed packs, and water purification vital beneath Ixtal’s triple canopy.',
    extremePhenomena: [
      'Axiomata Monsoon Deluge',
      'Canopy Spore Fog',
      'Flash River Torrent',
      'Sweltering Jungle Heatwave (98°F)'
    ],
  },
  bilgewater: {
    regionId: 'bilgewater',
    regionName: 'Bilgewater (Serpent Isles)',
    biomeName: 'Maritime Archipelago & Pirate Coves',
    climateCategory: 'Maritime Archipelago',
    description: 'Salt-heavy sea breezes, tropical harbor sunshine, rolling ocean swells, and sudden howling gales across the Serpent Isles.',
    temperatureRules: {
      winter: { minF: 54, maxF: 68, summary: 'Brisk harbor winter (12°C to 20°C). Choppy gray tides, chilly sea spray, fog banks.' },
      spring: { minF: 66, maxF: 78, summary: 'Fair sailing spring (19°C to 26°C). Warm trade winds and sunlit coves.' },
      summer: { minF: 78, maxF: 90, summary: 'Tropical sea summer (26°C to 32°C). Humid harbor heat and bright azure waters.' },
      storm: { minF: 68, maxF: 82, summary: 'Serpent Isles Hurricane Squall (20°C to 28°C). 60 mph gales, towering swells, pouring rain.' },
      autumn: { minF: 64, maxF: 78, summary: 'Harrowing-season autumn (18°C to 26°C). Shifting fog banks and eerie ocean chills.' },
    },
    survivalAdvice: 'Keep ships reefed during Tempesttide and light Buhru incense whenever unnatural emerald fog rolls in.',
    extremePhenomena: [
      'Kraken-Wake Hurricane Gale (65 mph)',
      'Harrowing Mist Drift',
      'Harbor Waterspout',
      'Dead-Calm Swelter'
    ],
  },
  shadow_isles: {
    regionId: 'shadow_isles',
    regionName: 'The Shadow Isles',
    biomeName: 'Haunted Black-Mist Ruins & Necrotic Shores',
    climateCategory: 'Haunted Mist',
    description: 'Perpetually shrouded in cold, unnatural emerald-black fog regardless of season. Sunlight never pierces the spectral canopy; damp chill and eerie squalls reign eternal.',
    temperatureRules: {
      winter: { minF: 28, maxF: 40, summary: 'Bone-chilling necrotic winter (-2°C to 4°C). Freezing Black Mist and howling phantom gales.' },
      spring: { minF: 38, maxF: 50, summary: 'Damp spectral gloom (3°C to 10°C). Thick clinging fog, cold drizzle, whispers in the dark.' },
      summer: { minF: 46, maxF: 58, summary: 'Unnatural clammy summer (8°C to 14°C). Pale shrouded sky, stagnant cold mist.' },
      storm: { minF: 36, maxF: 48, summary: 'Full Harrowing Tempest (2°C to 9°C). Surging emerald lightning and screeching wraith-winds.' },
      autumn: { minF: 32, maxF: 44, summary: 'Peak Harrowing chill (0°C to 7°C). Rolling soul-fog pouring outward across the sea.' },
    },
    survivalAdvice: 'Sentinel Relic Lanterns or Buhru charms mandatory! Exposure to thick Black Mist requires DC 13 WIS save vs Dread.',
    extremePhenomena: [
      'Full-Scale Black Mist Harrowing',
      'Emerald Soul-Lightning Squall',
      'Choking Ruination Fog',
      'Freezing Wraith Gale'
    ],
  },
  bandle_city: {
    regionId: 'bandle_city',
    regionName: 'Bandle City',
    biomeName: 'Enchanted Spirit-Glade & Floating Meadows',
    climateCategory: 'Temperate Four-Season',
    description: 'Whimsical spirit-realm weather that shifts delightfully with Yordle moods—sun-showers with double rainbows, sparkling snow-fluff, and warm pie-scented breezes.',
    temperatureRules: {
      winter: { minF: 32, maxF: 46, summary: 'Sparkling cozy winter (0°C to 8°C). Soft non-chilling snowdrifts and glowing frost-lanterns.' },
      spring: { minF: 58, maxF: 72, summary: 'Magical bloom spring (14°C to 22°C). Glittering pollen breezes and rainbow sun-showers.' },
      summer: { minF: 72, maxF: 84, summary: 'Dreamy golden summer (22°C to 29°C). Warm meadows, fireflies, and whimsical breezes.' },
      storm: { minF: 62, maxF: 74, summary: 'Fizz-Pop Thunder-Showers (17°C to 23°C). Purple confetti lightning and bouncing rain.' },
      autumn: { minF: 50, maxF: 66, summary: 'Cinnamon-leaf autumn (10°C to 19°C). Swirling crimson leaves and cozy twilight.' },
    },
    survivalAdvice: 'Hardly ever hazardous—just watch out for Teemo’s mushroom patches and mischievous fae breezes!',
    extremePhenomena: [
      'Double-Rainbow Glitter Shower',
      'Whimsical Confetti Squall',
      'Bandlewood Portal Aurora',
      'Giant Mushroom Spore Drift'
    ],
  }
};

/**
 * Maps a settlement/location ID to its regional climate profile ID.
 */
export function getRegionForLocation(locationId: string = 'piltover'): string {
  const loc = MAP_LOCATIONS.find(l => l.id === locationId);
  if (loc && loc.regionId && REGIONAL_CLIMATES[loc.regionId]) {
    return loc.regionId;
  }
  return 'piltover_zaun';
}

export function getLocationName(locationId: string = 'piltover'): string {
  const loc = MAP_LOCATIONS.find(l => l.id === locationId);
  return loc?.name || 'Runeterra Wilderness Camp';
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stringToSeed(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function getSeasonIdForMonth(month: number): 'winter' | 'spring' | 'summer' | 'storm' | 'autumn' {
  const m = Number(month) || 1;
  if (m === 1 || m === 2 || m === 11 || m === 12) return 'winter';
  if (m === 3 || m === 4) return 'spring';
  if (m === 5 || m === 6) return 'summer';
  if (m === 7) return 'storm';
  return 'autumn';
}

/**
 * 2. DETERMINISTIC CALENDAR-BASED DAILY WEATHER GENERATOR
 * Strictly honors regional climate rules (Freljord = always freezing/snow, Shurima = never snows, Shadow Isles = always haunted mist, etc.)
 */
export function getDeterministicDailyWeather(
  day: number,
  month: number,
  year: number,
  regionId: string = 'piltover_zaun',
  timeOfDay: string = 'Morning'
): WeatherRecord {
  const safeRegionId = REGIONAL_CLIMATES[regionId] ? regionId : 'piltover_zaun';
  const profile = REGIONAL_CLIMATES[safeRegionId];
  const season = getSeasonIdForMonth(month);
  const absDay = (year * 360) + ((month - 1) * 30) + day;

  const seed = stringToSeed(`${year}-${month}-${day}-${safeRegionId}`);
  const rng = seededRandom(seed);

  const rule = profile.temperatureRules[season];
  const baseTemp = rule.minF + rng() * (rule.maxF - rule.minF);

  let diurnalOffset = 0;
  if (timeOfDay === 'Dawn' || timeOfDay === 'Midnight' || timeOfDay === 'Night') diurnalOffset = -7;
  else if (timeOfDay === 'Afternoon' || timeOfDay === 'Midday') diurnalOffset = 6;
  else if (timeOfDay === 'Dusk' || timeOfDay === 'Evening') diurnalOffset = -2;

  let tempF = Math.round(baseTemp + diurnalOffset);
  if (safeRegionId === 'shurima' && tempF < 44) tempF = 44; // Shurima never freezes or snows
  if (safeRegionId === 'freljord' && tempF > 38) tempF = 38; // Freljord stays arctic

  const tempC = Math.round(((tempF - 32) * 5) / 9);

  const windDirections = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const windDirection = windDirections[Math.floor(rng() * windDirections.length)];
  const roll = rng();

  let condition = 'Clear Skies';
  let icon = '☀️';
  let humidity = 45 + Math.floor(rng() * 25);
  let windMph = 6 + Math.floor(rng() * 14);
  let precipitation: WeatherRecord['precipitation'] = 'None';
  let survivalHazard: string | undefined;
  let isExtreme = false;
  let extremeNote: string | undefined;

  if (safeRegionId === 'freljord') {
    humidity = 60 + Math.floor(rng() * 25);
    if (roll < 0.14) {
      condition = 'Howling Abyss Blizzard';
      icon = '❄️';
      windMph = 45 + Math.floor(rng() * 25);
      precipitation = 'Blizzard';
      isExtreme = true;
      extremeNote = 'Whiteout visibility (15ft). DC 14 CON save hourly vs Extreme Cold.';
      survivalHazard = extremeNote;
    } else if (roll < 0.55) {
      condition = 'Heavy Freljordian Snowfall';
      icon = '🌨️';
      windMph = 18 + Math.floor(rng() * 16);
      precipitation = 'Heavy';
      survivalHazard = 'Deep snowdrifts halve overland travel speed without snowshoes or Ice-Sleds.';
    } else if (roll < 0.82) {
      condition = 'Freezing Snow Flurries';
      icon = '❄️';
      windMph = 12 + Math.floor(rng() * 12);
      precipitation = 'Light';
    } else {
      condition = 'Crisp Glacial Auroras';
      icon = '🌌';
      windMph = 8 + Math.floor(rng() * 10);
      precipitation = 'None';
    }
  } else if (safeRegionId === 'shurima') {
    humidity = 8 + Math.floor(rng() * 16);
    if (roll < 0.12 && (season === 'storm' || season === 'summer')) {
      condition = 'Colossal Shuriman Sandstorm';
      icon = '🌪️';
      windMph = 42 + Math.floor(rng() * 22);
      precipitation = 'Heavy';
      isExtreme = true;
      extremeNote = 'Blinding wall of dune sand (10ft visibility). Shelter required immediately.';
      survivalHazard = extremeNote;
    } else if (roll < 0.28 && season === 'summer') {
      condition = 'Blistering Sun-Disc Heatwave';
      icon = '🔥';
      tempF = Math.max(tempF, 114);
      isExtreme = true;
      extremeNote = 'Extreme desert scorch! Requires double water rations to avoid Heat Exhaustion.';
      survivalHazard = extremeNote;
    } else if (roll < 0.75) {
      condition = season === 'winter' ? 'Crisp Clear Desert Sun' : 'Blazing Golden Sun';
      icon = '☀️';
      windMph = 8 + Math.floor(rng() * 12);
    } else {
      condition = 'Dry Canyon Thermal Winds';
      icon = '💨';
      windMph = 20 + Math.floor(rng() * 15);
    }
  } else if (safeRegionId === 'shadow_isles') {
    humidity = 82 + Math.floor(rng() * 16);
    if (roll < 0.18) {
      condition = 'Black Mist Harrowing Tempest';
      icon = '💀';
      windMph = 38 + Math.floor(rng() * 24);
      precipitation = 'Torrential';
      isExtreme = true;
      extremeNote = 'Surging necrotic Mist! Light Sentinel Relic Lanterns immediately.';
      survivalHazard = extremeNote;
    } else if (roll < 0.65) {
      condition = 'Dense Emerald Black Mist';
      icon = '🌫️';
      windMph = 10 + Math.floor(rng() * 12);
      precipitation = 'Light';
      survivalHazard = 'Heavily obscured beyond 30ft; undead gain stealth advantage.';
    } else {
      condition = 'Cold Spectral Drizzle';
      icon = '🌧️';
      windMph = 14 + Math.floor(rng() * 14);
      precipitation = 'Moderate';
    }
  } else if (safeRegionId === 'ixtal') {
    humidity = 80 + Math.floor(rng() * 18);
    if (roll < 0.20) {
      condition = 'Elemental Monsoon Deluge';
      icon = '⛈️';
      windMph = 32 + Math.floor(rng() * 20);
      precipitation = 'Torrential';
      isExtreme = true;
      extremeNote = 'Flooding jungle trails and lightning strikes.';
      survivalHazard = extremeNote;
    } else if (roll < 0.65) {
      condition = 'Steamy Rainforest Downpour';
      icon = '🌧️';
      windMph = 10 + Math.floor(rng() * 12);
      precipitation = 'Heavy';
    } else {
      condition = 'Emerald Canopy Sun-Mist';
      icon = '🌿';
      windMph = 6 + Math.floor(rng() * 8);
      precipitation = 'Light';
    }
  } else if (safeRegionId === 'bilgewater') {
    humidity = 70 + Math.floor(rng() * 22);
    if (roll < 0.15 && (season === 'storm' || season === 'autumn')) {
      condition = 'Serpent Isles Hurricane Squall';
      icon = '🌊';
      windMph = 48 + Math.floor(rng() * 22);
      precipitation = 'Torrential';
      isExtreme = true;
      extremeNote = '25ft harbor swells! Small vessels risk capsizing.';
      survivalHazard = extremeNote;
    } else if (roll < 0.45) {
      condition = 'Salty Harbor Rain & Spray';
      icon = '🌧️';
      windMph = 18 + Math.floor(rng() * 14);
      precipitation = 'Moderate';
    } else if (roll < 0.78) {
      condition = 'Brisk Trade Winds & Sun';
      icon = '⛵';
      windMph = 14 + Math.floor(rng() * 10);
    } else {
      condition = 'Eerie Cove Fog Bank';
      icon = '🌫️';
      windMph = 6 + Math.floor(rng() * 8);
    }
  } else {
    // Four-Season Temperate (Piltover & Zaun, Demacia, Noxus, Ionia, Targon, Bandle City)
    if (season === 'winter') {
      if (roll < 0.14) {
        condition = 'Winter Frost Squall';
        icon = '❄️';
        windMph = 34 + Math.floor(rng() * 18);
        precipitation = 'Heavy';
        isExtreme = true;
        extremeNote = 'Icy roads and biting gusts—carry winter cloaks.';
        survivalHazard = extremeNote;
      } else if (roll < 0.48 && tempF <= 36) {
        condition = 'Gentle Winter Snowfall';
        icon = '🌨️';
        windMph = 10 + Math.floor(rng() * 10);
        precipitation = 'Light';
      } else if (roll < 0.72) {
        condition = 'Overcast Frosty Skies';
        icon = '☁️';
        windMph = 10 + Math.floor(rng() * 12);
      } else {
        condition = 'Crisp Sunlit Frost';
        icon = '🌤️';
        windMph = 8 + Math.floor(rng() * 8);
      }
    } else if (season === 'storm') {
      if (roll < 0.35) {
        condition = safeRegionId === 'piltover_zaun' ? 'Hextech Spire Thunderstorm' : 'Rolling Lightning Tempest';
        icon = '⛈️';
        windMph = 32 + Math.floor(rng() * 22);
        precipitation = 'Torrential';
        isExtreme = true;
        extremeNote = 'Heavy electrical storm; seek solid cover.';
        survivalHazard = extremeNote;
      } else if (roll < 0.75) {
        condition = 'Steady Storm-Tide Rain';
        icon = '🌧️';
        windMph = 16 + Math.floor(rng() * 14);
        precipitation = 'Moderate';
      } else {
        condition = 'Humid Storm Clouds';
        icon = '⛅';
        windMph = 14 + Math.floor(rng() * 10);
      }
    } else {
      if (roll < 0.18) {
        condition = safeRegionId === 'piltover_zaun' ? 'Light Harbor Rain & Gray Haze' : 'Refreshing Rain Showers';
        icon = '🌦️';
        windMph = 12 + Math.floor(rng() * 10);
        precipitation = 'Light';
      } else if (roll < 0.42) {
        condition = safeRegionId === 'ionia' ? 'Spirit-Blossom Breeze' : 'Partly Cloudy & Mild';
        icon = safeRegionId === 'ionia' ? '🌸' : '⛅';
        windMph = 8 + Math.floor(rng() * 10);
      } else {
        condition = season === 'summer' ? 'Radiant Clear Sun' : 'Clear Golden Skies';
        icon = '☀️';
        windMph = 6 + Math.floor(rng() * 10);
      }
    }
  }

  const monthName = RUNETERRA_MONTH_NAMES[(month - 1) % 12] || `Month ${month}`;
  const dateString = `Day ${day}, ${monthName}, ${year} AN`;

  return {
    id: `${year}-M${String(month).padStart(2, '0')}-D${String(day).padStart(2, '0')}-${safeRegionId}`,
    year,
    month,
    day,
    absDay,
    dateString,
    regionId: safeRegionId,
    regionName: profile.regionName,
    condition,
    icon,
    tempF,
    tempC: Math.round(((tempF - 32) * 5) / 9),
    humidity,
    windMph,
    windDirection,
    precipitation,
    survivalHazard,
    isExtreme,
    extremeNote,
  };
}

/**
 * 3. RESOLVE EFFECTIVE CURRENT WEATHER (Preserves Admin Override!)
 */
export function getEffectiveCurrentWeather(
  worldClock: WorldClock,
  locationId?: string,
  weatherOverride?: WeatherOverride
): WeatherRecord {
  const clock = worldClock || { day: 1, month: 4, year: 997, weather: 'Auto', timeOfDay: 'Morning' };
  const regionId = getRegionForLocation(locationId || 'piltover');
  const natural = getDeterministicDailyWeather(
    clock.day || 1,
    clock.month || 4,
    clock.year || 997,
    regionId,
    clock.timeOfDay || 'Morning'
  );

  const override = weatherOverride || clock.weatherOverride;
  if (override && override.active && override.weather) {
    const isGlobalOrMatching = !override.regionId || override.regionId === 'all' || override.regionId === regionId;
    if (isGlobalOrMatching) {
      const oTempF = override.tempF !== undefined ? override.tempF : natural.tempF;
      const oTempC = Math.round(((oTempF - 32) * 5) / 9);
      return {
        ...natural,
        condition: override.weather,
        tempF: oTempF,
        tempC: oTempC,
        isManualOverride: true,
        survivalHazard: override.note || `Admin weather override active: ${override.weather}`,
        extremeNote: override.note,
      };
    }
  }

  if (clock.weather && clock.weather !== 'Auto' && clock.weather !== 'Clear' && clock.weather !== natural.condition) {
    return {
      ...natural,
      condition: clock.weather,
      isManualOverride: true,
      survivalHazard: `Manual setting: ${clock.weather}`,
    };
  }

  return natural;
}

/**
 * 4. ROLLING 1-YEAR WEATHER HISTORY (360-Day FIFO)
 */
export function syncRollingWeatherHistory(
  currentClock: WorldClock,
  existingRecords: WeatherRecord[] = [],
  partyLocationId: string = 'piltover'
): WeatherRecord[] {
  const c = currentClock || { day: 1, month: 4, year: 997, weather: 'Auto', timeOfDay: 'Morning' };
  const currentAbsDay = (c.year * 360) + ((c.month - 1) * 30) + c.day;
  const minAllowedAbsDay = currentAbsDay - 359;

  const validRecords = existingRecords.filter(r => r.absDay >= minAllowedAbsDay && r.absDay <= currentAbsDay);
  const todayRecord = getEffectiveCurrentWeather(c, partyLocationId);

  const recordMap = new Map<string, WeatherRecord>();
  validRecords.forEach(r => recordMap.set(r.id, r));
  recordMap.set(todayRecord.id, todayRecord);

  return Array.from(recordMap.values()).sort((a, b) => b.absDay - a.absDay);
}

export function getRollingYearHistoricalRecords(
  currentClock: WorldClock,
  filterRegion?: string,
  limit: number = 60,
  offsetDays: number = 0
): WeatherRecord[] {
  const c = currentClock || { day: 1, month: 4, year: 997, weather: 'Auto', timeOfDay: 'Morning' };
  const currentAbsDay = (c.year * 360) + ((c.month - 1) * 30) + c.day;
  const targetRegion = filterRegion && filterRegion !== 'all' && REGIONAL_CLIMATES[filterRegion]
    ? filterRegion
    : 'piltover_zaun';

  const records: WeatherRecord[] = [];
  const maxDays = Math.min(360, limit + offsetDays);

  for (let i = offsetDays; i < maxDays; i++) {
    const targetAbsDay = currentAbsDay - i;
    if (targetAbsDay < 1) break;

    const y = Math.floor((targetAbsDay - 1) / 360);
    const remainder = (targetAbsDay - 1) % 360;
    const m = Math.floor(remainder / 30) + 1;
    const d = (remainder % 30) + 1;

    records.push(getDeterministicDailyWeather(d, m, y, targetRegion, 'Morning'));
  }

  return records;
}

export interface RollingYearExtremes {
  allTimeHigh: { tempF: number; tempC: number; regionName: string; dateString: string; condition: string };
  allTimeLow: { tempF: number; tempC: number; regionName: string; dateString: string; condition: string };
  mostViolentStorm: { condition: string; windMph: number; regionName: string; dateString: string };
  regionalExtremes: Record<string, { maxF: number; minF: number; extremeCount: number }>;
}

export function getRollingYearExtremes(currentClock: WorldClock): RollingYearExtremes {
  const c = currentClock || { day: 1, month: 4, year: 997, weather: 'Auto', timeOfDay: 'Morning' };
  const currentAbsDay = (c.year * 360) + ((c.month - 1) * 30) + c.day;

  let maxTemp = -999;
  let maxRecord: WeatherRecord | null = null;
  let minTemp = 999;
  let minRecord: WeatherRecord | null = null;
  let maxWind = 0;
  let maxWindRecord: WeatherRecord | null = null;

  const regionalExtremes: Record<string, { maxF: number; minF: number; extremeCount: number }> = {};
  const sampleRegions = Object.keys(REGIONAL_CLIMATES);

  sampleRegions.forEach(r => {
    regionalExtremes[r] = { maxF: -999, minF: 999, extremeCount: 0 };
  });

  for (let step = 0; step < 36; step++) {
    const targetAbsDay = currentAbsDay - (step * 10);
    if (targetAbsDay < 1) continue;

    const y = Math.floor((targetAbsDay - 1) / 360);
    const remainder = (targetAbsDay - 1) % 360;
    const m = Math.floor(remainder / 30) + 1;
    const d = (remainder % 30) + 1;

    for (const rId of sampleRegions) {
      const rec = getDeterministicDailyWeather(d, m, y, rId, 'Afternoon');
      const reg = regionalExtremes[rId];
      if (rec.tempF > reg.maxF) reg.maxF = rec.tempF;
      if (rec.tempF < reg.minF) reg.minF = rec.tempF;
      if (rec.isExtreme) reg.extremeCount += 1;

      if (rec.tempF > maxTemp) {
        maxTemp = rec.tempF;
        maxRecord = rec;
      }
      if (rec.tempF < minTemp) {
        minTemp = rec.tempF;
        minRecord = rec;
      }
      if (rec.windMph > maxWind) {
        maxWind = rec.windMph;
        maxWindRecord = rec;
      }
    }
  }

  return {
    allTimeHigh: maxRecord ? {
      tempF: maxRecord.tempF,
      tempC: maxRecord.tempC,
      regionName: maxRecord.regionName,
      dateString: maxRecord.dateString,
      condition: maxRecord.condition,
    } : { tempF: 121, tempC: 49, regionName: 'Shurima', dateString: 'Day 18, Scorchdune, 997 AN', condition: 'Blistering Sun-Disc Heatwave' },
    allTimeLow: minRecord ? {
      tempF: minRecord.tempF,
      tempC: minRecord.tempC,
      regionName: minRecord.regionName,
      dateString: minRecord.dateString,
      condition: minRecord.condition,
    } : { tempF: -27, tempC: -33, regionName: 'The Freljord', dateString: 'Day 6, Frostguard, 997 AN', condition: 'Howling Abyss Blizzard' },
    mostViolentStorm: maxWindRecord ? {
      condition: maxWindRecord.condition,
      windMph: maxWindRecord.windMph,
      regionName: maxWindRecord.regionName,
      dateString: maxWindRecord.dateString,
    } : { condition: 'Serpent Isles Hurricane Squall', windMph: 66, regionName: 'Bilgewater (Serpent Isles)', dateString: 'Day 12, Tempesttide, 997 AN' },
    regionalExtremes,
  };
}
