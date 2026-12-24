import { WorldClock } from '../types';

export interface RuneterraMonth {
  number: number; // 1 to 12
  name: string;
  seasonId: 'winter' | 'spring' | 'summer' | 'storm' | 'autumn';
  seasonName: string;
  totalDays: number; // 30 days
  icon: string;
  description: string;
  climateNote: string;
  traditionalActivities: string[];
}

export interface RuneterraHoliday {
  id: string;
  name: string;
  month: number; // 1 to 12
  day: number; // 1 to 30
  region:
    | 'Continent-wide'
    | 'Piltover & Zaun'
    | 'Demacia'
    | 'Noxus'
    | 'The Freljord'
    | 'Ionia'
    | 'Shurima'
    | 'Mount Targon'
    | 'Bilgewater'
    | 'Ixtal'
    | 'The Shadow Isles'
    | 'Bandle City';
  seasonId: 'winter' | 'spring' | 'summer' | 'storm' | 'autumn';
  icon: string;
  shortDesc: string;
  lore: string;
  culturalTradition: string;
  traditionalFood: string;
  festivalPerk: string;
  realWorldAnalogue: string;
  bannerColor: string;
  deityHonored?: string;
  mythologicalOrigin?: string;
  ritualsAndCeremonies?: string[];
  ceremonialAttire?: string;
  traditionalCourses?: string[];
  superstitions?: string[];
  isCustom?: boolean;
}

export const RUNETERRA_WEEKDAYS = [
  { id: 1, name: 'Moonday', domain: 'Lunari Tides & Quiet Paths', icon: '🌙' },
  { id: 2, name: 'Forgeday', domain: 'Hextech, Smithing & Craft', icon: '⚙️' },
  { id: 3, name: 'Emberday', domain: 'Hearth-Home, Cooking & Taverns', icon: '🔥' },
  { id: 4, name: 'Galeday', domain: 'Airships, Trade & Janna’s Winds', icon: '💨' },
  { id: 5, name: 'Tideday', domain: 'Bilgewater Sails & Marai Rivers', icon: '💧' },
  { id: 6, name: 'Runeday', domain: 'Arcana, Academies & Stargazing', icon: '✨' },
  { id: 7, name: 'Sunday', domain: 'Solari Rest, Tourneys & Fellowship', icon: '☀️' },
];

export const RUNETERRA_MONTHS: RuneterraMonth[] = [
  {
    number: 1,
    name: 'Frostguard',
    seasonId: 'winter',
    seasonName: 'Snowdown & Deep Winter',
    totalDays: 30,
    icon: '❄️',
    description: 'The Runeterran year opens beneath glittering frost—Poros tumble across Avarosan roofs while Demacian hearths blaze.',
    climateNote: 'Sub-zero True-Ice gales in the Freljord; snow flurries in Demacia and Piltover; cool crisp sunshine in Shurima.',
    traditionalActivities: ['Snowdown Poro-Feasts', 'Hearth-Mead brewing', 'Ice-sled courier runs'],
  },
  {
    number: 2,
    name: 'True-Ice',
    seasonId: 'winter',
    seasonName: 'Snowdown & Deep Winter',
    totalDays: 30,
    icon: '🧊',
    description: 'The deepest cold of winter; aurora lights shimmer over Rakelstake and Mount Targon’s silver cliffs.',
    climateNote: 'Peak winter chill across Valoran; pleasant mild sailing weather in Bilgewater Bay.',
    traditionalActivities: ['Targonian stargazing vigils', 'Noxian iron-forging', 'Tavern Serpent’s Dice tournaments'],
  },
  {
    number: 3,
    name: 'Springthaw',
    seasonId: 'spring',
    seasonName: 'Blossom & Progress Spring',
    totalDays: 30,
    icon: '🌱',
    description: 'Ice breaks along the Sun Gates and rivers swell as trade ships and caravans resume continental routes.',
    climateNote: 'Refreshing spring showers in Piltover, Demacia, and Noxus; warm desert breezes in Shurima.',
    traditionalActivities: ['Piltover airship launches', 'Demacian planting blessings', 'Caravan guild auctions'],
  },
  {
    number: 4,
    name: 'Blossomtide',
    seasonId: 'spring',
    seasonName: 'Blossom & Progress Spring',
    totalDays: 30,
    icon: '🌸',
    description: 'Ionia bursts into luminescent pink Spirit Blossoms while Piltover prepares grand Progress Day inventions.',
    climateNote: 'Mild flower-scented breezes across Valoran and Ionia; humid tropical rains in Ixtal.',
    traditionalActivities: ['Spirit Blossom lantern ceremonies', 'Progress Day invention expos', 'Bandle tea picnics'],
  },
  {
    number: 5,
    name: 'Suncrest',
    seasonId: 'summer',
    seasonName: 'Solari High Summer',
    totalDays: 30,
    icon: '☀️',
    description: 'Golden sunlight crowns the Sun Disc of Shurima and Demacia’s alabaster towers; tourneys and sea voyages peak.',
    climateNote: 'Warm sunny days across Valoran; intense radiant heat building across Shurima.',
    traditionalActivities: ['Demacian Silver Shield jousts', 'Solari Dawn-Fire festivals', 'Slaughter-Docks monster hunts'],
  },
  {
    number: 6,
    name: 'Scorchdune',
    seasonId: 'summer',
    seasonName: 'Solari High Summer',
    totalDays: 30,
    icon: '🔥',
    description: 'The height of summer heat—Shuriman sand-skimmers race by twilight while Freljord enjoys its brief cool pale sun.',
    climateNote: 'Scorching desert heat in Shurima; balmy beach breezes in Bilgewater and Weh’le.',
    traditionalActivities: ['Nighttime Shuriman bazaars', 'Ionian waterfall meditations', 'Bilgewater rum regattas'],
  },
  {
    number: 7,
    name: 'Tempesttide',
    seasonId: 'storm',
    seasonName: 'Storm-Tide & Monsoon',
    totalDays: 30,
    icon: '⛈️',
    description: 'Thunderheads gather over the Serpent Isles, Ixtal, and Piltover’s spires—season of sea squalls and surging ley-storms.',
    climateNote: 'Hurricane squalls in Bilgewater, monsoons in Ixtal, dramatic lightning storms over Piltover.',
    traditionalActivities: ['Buhru Storm Trials', 'Hextech lightning harvesting', 'Safe-harbor tavern storytelling'],
  },
  {
    number: 8,
    name: 'Hextide',
    seasonId: 'autumn',
    seasonName: 'Golden Harvest & Reckoning',
    totalDays: 30,
    icon: '⚙️',
    description: 'Skies clear into crisp golden air as Piltover engineers unveil autumn prototypes and Noxian arenas host grand bouts.',
    climateNote: 'Crisp mild weather continent-wide; ideal overland campaigning season.',
    traditionalActivities: ['Noxian Grand Reckoning bouts', 'Academy symposiums', 'Wine & cider pressing'],
  },
  {
    number: 9,
    name: 'Harvestmoon',
    seasonId: 'autumn',
    seasonName: 'Golden Harvest & Reckoning',
    totalDays: 30,
    icon: '🌾',
    description: 'Bountiful harvests fill Fossbarrow barns and Ionia’s tea terraces beneath the bright Lunari Harvest Moon.',
    climateNote: 'Cool golden days and brisk evenings; early frost returning to the Freljord.',
    traditionalActivities: ['Fossbarrow Harvest Feasts', 'Lunari Crescent Vigils', 'Shuriman oasis markets'],
  },
  {
    number: 10,
    name: 'Emberleaf',
    seasonId: 'autumn',
    seasonName: 'Golden Harvest & Reckoning',
    totalDays: 30,
    icon: '🍁',
    description: 'Crimson leaves blanket Ionian shrines and Demacian woods as ships race home before Harrowing mists gather.',
    climateNote: 'Brisk autumn gales; thickening coastal fog around Bilgewater and the Shadow Isles.',
    traditionalActivities: ['Harrowing lantern crafting', 'Smoke-curing winter meat', 'Final airship cargo runs'],
  },
  {
    number: 11,
    name: 'Harrowing',
    seasonId: 'winter',
    seasonName: 'Harrowing & Long Chill',
    totalDays: 30,
    icon: '💀',
    description: 'The veil thins and emerald Black Mist drifts from the Shadow Isles—ports light Buhru braziers and Sentinels stand watch.',
    climateNote: 'Chilly fog banks, early snow in Valoran, peak haunted squalls in the Shadow Isles.',
    traditionalActivities: ['Lighting Harrowing ward-lanterns', 'Kindred mask plays', 'Ghost-story vigils'],
  },
  {
    number: 12,
    name: 'Solstice End',
    seasonId: 'winter',
    seasonName: 'Snowdown & Deep Winter',
    totalDays: 30,
    icon: '🎄',
    description: 'Festive Snowdown bells ring across Piltover, Demacia, and Bandle City as friends share gifts, warm spice, and hopes for a bright new year.',
    climateNote: 'Festive snowdrifts in Valoran & Freljord; mild winter twilight in Shurima & Bilgewater.',
    traditionalActivities: ['Snowdown Showdown gift-giving', 'Poro-Snax baking', 'Midnight Runic fireworks'],
  },
];

export const RUNETERRA_HOLIDAYS: RuneterraHoliday[] = [
  {
    id: 'hol_progress_day',
    name: 'Progress Day',
    month: 4,
    day: 15,
    region: 'Piltover & Zaun',
    seasonId: 'spring',
    icon: '⚙️',
    shortDesc: 'Piltover’s grand celebration of Hextech breakthroughs, airship parades, and Academy invention expos.',
    lore: 'Commemorates the opening of the Sun Gates and Piltover’s rise as the City of Progress. Inventors unveil dazzling Hextech wonders beneath golden confetti.',
    culturalTradition: 'Inventors demonstrate prototypes on the Academy plaza while fireworks paint the Sun Gates cobalt and gold.',
    traditionalFood: 'Gilded Hextech Tarts, Espresso Fizz & Spiced Piltover Meat-Pies',
    festivalPerk: 'Spark of Progress: Advantage on Intelligence, Tinkering, and Arcana checks for 24 hours.',
    realWorldAnalogue: 'World’s Fair / Founders Day',
    bannerColor: 'from-cyan-950/90 to-amber-950/80 border-[#0ac8b9]',
    deityHonored: 'Secular / Piltover Academy',
    ritualsAndCeremonies: ['Council Dawn Address', 'Hexgate Airship Flyover', 'Midnight Blue-Spark Fireworks'],
    ceremonialAttire: 'Brass-trimmed navy coats, gilded monocles, and glowing cyan lapel pins.',
  },
  {
    id: 'hol_spirit_blossom',
    name: 'Spirit Blossom Festival',
    month: 4,
    day: 24,
    region: 'Ionia',
    seasonId: 'spring',
    icon: '🌸',
    shortDesc: 'When luminescent pink sakura bloom across Ionia and mortals commune tenderly with departed loved ones.',
    lore: 'Once a year the veil between Physical and Spirit Realms opens in gentle harmony. Families wear porcelain spirit masks and float glowing paper boats down Ionian streams.',
    culturalTradition: 'Placing glowing blossom lanterns on river currents while performing traditional Kindred and Collector plays.',
    traditionalFood: 'Sakura Mochi, Luminous Spirit Tea & Honey-Glazed River Koi',
    festivalPerk: 'Blossom Peace: Restore full Mana on short rest and gain Advantage vs Fear & Azakana for 24 hours.',
    realWorldAnalogue: 'Hanami / Obon Lantern Festival',
    bannerColor: 'from-pink-950/90 to-indigo-950/80 border-pink-400',
    deityHonored: 'Spirit of Ionia & Kindred',
    ritualsAndCeremonies: ['Mask Dance of the Gatekeeper', 'Floating River Lanterns', 'Sakura Tea Offering'],
  },
  {
    id: 'hol_lunar_revel',
    name: 'Lunar Revel (Feast of the Dragon)',
    month: 1,
    day: 15,
    region: 'Continent-wide',
    seasonId: 'winter',
    icon: '🏮',
    shortDesc: 'Crimson-and-gold lanterns, dragon dances, and crackling Yordle fireworks welcoming fortune in the new year.',
    lore: 'Celebrated from Ionian harbors to Piltover plazas and Bilgewater piers, Lunar Revel drives away winter gloom with thunderous fireworks and red envelopes of Gold Gears.',
    culturalTradition: 'Exchanging crimson coin pouches and parading glowing silk Spirit Dragons down snowy boulevards.',
    traditionalFood: 'Steamed Dumplings, Spiced Dragon-Noodles & Golden Tangerine Cakes',
    festivalPerk: 'Lunar Fortune: Reroll one failed d20 attack or skill check once today.',
    realWorldAnalogue: 'Lunar New Year',
    bannerColor: 'from-red-950/90 to-amber-950/80 border-amber-400',
    deityHonored: 'Celestial Dragons & Good Fortune',
  },
  {
    id: 'hol_snowdown',
    name: 'Snowdown Showdown',
    month: 12,
    day: 25,
    region: 'Continent-wide',
    seasonId: 'winter',
    icon: '❄️',
    shortDesc: 'Joyful midwinter celebration of snowball duels, Poro parades, warm spiced mead, and gift exchanges.',
    lore: 'Even fierce rivals call truce during Snowdown—Poros wear tiny knitted scarves, Bandle Yordles deliver surprise parcels, and giant snowmen rise in every town square.',
    culturalTradition: 'Friendly snowball battles, hanging evergreen wreaths, and baking oversized Poro-Snax.',
    traditionalFood: 'Roast Elnuk Haunch, Hot Hearth-Mead & Frosted Poro-Snax Cookies',
    festivalPerk: 'Snowdown Cheer: +15 Temp HP and immunity to Cold weather penalties for 24 hours.',
    realWorldAnalogue: 'Winter Solstice / Christmas',
    bannerColor: 'from-sky-950/90 to-blue-950/80 border-sky-300',
    deityHonored: 'Ornn & Anivia (Hearth & Rebirth)',
  },
  {
    id: 'hol_harrowing',
    name: 'Night of the Harrowing',
    month: 11,
    day: 13,
    region: 'Bilgewater',
    seasonId: 'winter',
    icon: '💀',
    shortDesc: 'Eerie night when emerald Black Mist creeps toward Runeterra’s coasts and ward-lanterns blaze bright.',
    lore: 'Bilgewater folk carve grinning pumpkin-gourds infused with Buhru sea-salt, tell chilling tales of Thresh and Viego, and honor the Sentinels of Light.',
    culturalTradition: 'Lighting emerald-repelling golden lanterns, wearing spooky masks, and leaving salt rings at thresholds.',
    traditionalFood: 'Spiced Kraken Rum Cider, Candied Blood-Oranges & Smoked Harbor Eel',
    festivalPerk: 'Sentinel’s Resolve: +1d6 Radiant damage on weapon/spell attacks vs Undead for 24 hours.',
    realWorldAnalogue: 'Halloween / Samhain',
    bannerColor: 'from-emerald-950/90 to-zinc-950/90 border-emerald-400',
    deityHonored: 'Nagakabouros & Sentinels of Light',
  },
  {
    id: 'hol_sun_festival',
    name: 'Festival of the Rising Sun Disc',
    month: 5,
    day: 21,
    region: 'Shurima',
    seasonId: 'summer',
    icon: '☀️',
    shortDesc: 'Dazzling Shuriman solstice honoring the reborn Sun Disc and the Oasis of the Dawn.',
    lore: 'Golden mirrors bounce beams across the Capital of Shurima while sand-skimmer races thunder around the great oasis.',
    culturalTradition: 'Sand-skimmer races, water-sharing blessings, and Ascended shadow-puppet plays.',
    traditionalFood: 'Honey-Roasted Dates, Spiced Lamb Skewers & Chilled Oasis Nectar',
    festivalPerk: 'Solar Radiance: Immunity to Heat Exhaustion and +2 to Charisma checks today.',
    realWorldAnalogue: 'Summer Solstice',
    bannerColor: 'from-amber-950/90 to-yellow-950/80 border-yellow-400',
    deityHonored: 'The Sun Disc & Solari Aspect',
  },
  {
    id: 'hol_grand_reckoning',
    name: 'Day of the Grand Reckoning',
    month: 8,
    day: 10,
    region: 'Noxus',
    seasonId: 'autumn',
    icon: '⚔️',
    shortDesc: 'Noxus’s thunderous annual tournament celebrating Might, Vision, and Guile across the arenas.',
    lore: 'Warriors from every province compete in non-lethal and championship arena trials to earn Trifarian patronage and roaring fame.',
    culturalTradition: 'Crimson banners hung across the Immortal Bastion, gladiator exhibitions, and victory feasts.',
    traditionalFood: 'Charred Basilisk Ribs, Dark Noxian Vintage & Iron-Crusted Bread',
    festivalPerk: 'Trifarian Might: +2 to Melee/Ranged Attack & Damage rolls for 24 hours.',
    realWorldAnalogue: 'Imperial Games',
    bannerColor: 'from-red-950/90 to-zinc-950/90 border-red-500',
    deityHonored: 'The Trifarix',
  },
  {
    id: 'hol_silver_shield',
    name: 'Tourney of the Silver Shield',
    month: 5,
    day: 8,
    region: 'Demacia',
    seasonId: 'summer',
    icon: '🛡️',
    shortDesc: 'Demacia’s chivalric festival of jousting, Silverwing aerial displays, and knightly vows.',
    lore: 'Nobles and commonfolk alike gather in the sunlit plazas of the Great City of Demacia to cheer vanguard champions and honor fallen heroes.',
    culturalTradition: 'Armored jousting, Petricite polishing parades, and Silverwing raptor formation flights.',
    traditionalFood: 'Herb-Crusted Venison, Honeyed Cider & Golden Wheat Loaves',
    festivalPerk: 'Dauntless Courage: +1 AC and Advantage on saves vs Frightened for 24 hours.',
    realWorldAnalogue: 'Renaissance Chivalric Tourney',
    bannerColor: 'from-blue-950/90 to-slate-900/90 border-sky-400',
    deityHonored: 'Demacian Crown & Valor',
  },
  {
    id: 'hol_eclipse_vigil',
    name: 'Vigil of the Twin Eclipse',
    month: 9,
    day: 15,
    region: 'Mount Targon',
    seasonId: 'autumn',
    icon: '🌘',
    shortDesc: 'Rare celestial alignment when Solari sun-bells and Lunari silver horns sound in quiet truce.',
    lore: 'For a single night atop Mount Targon, sun and moon align in shimmering twilight—reminding pilgrims that both celestial forces share one heaven.',
    culturalTradition: 'Silent cliffside lantern climbs and weaving star-silver charms.',
    traditionalFood: 'Star-Herb Flatbread, Mountain Goat Cheese & Spiced Fig Wine',
    festivalPerk: 'Celestial Balance: +2 to all Saving Throws for 24 hours.',
    realWorldAnalogue: 'Autumn Equinox',
    bannerColor: 'from-purple-950/90 to-amber-950/80 border-purple-400',
    deityHonored: 'Aspects of Sun & Moon',
  },
  {
    id: 'hol_bandle_jamboree',
    name: 'Bandle Berry Jamboree',
    month: 3,
    day: 20,
    region: 'Bandle City',
    seasonId: 'spring',
    icon: '🍄',
    shortDesc: 'Whimsical Yordle spring carnival of giant pies, fizz-pop fireworks, and harmless pranks.',
    lore: 'Hidden mushroom portals pop open in glades across Runeterra, inviting friendly travelers to sample fizzy Bandle sodas and race giant snails.',
    culturalTradition: 'Baking 10-foot berry pies, juggling glowing fireflies, and awarding silly scouting badges.',
    traditionalFood: 'Sparkling Bandle Berry Fizz, Puffcap-Free Mushroom Pie & Honey Scones',
    festivalPerk: 'Yordle Whimsy: +10ft Movement Speed and Advantage on Acrobatics/Performance today.',
    realWorldAnalogue: 'Spring Fae Carnival',
    bannerColor: 'from-fuchsia-950/90 to-violet-950/80 border-fuchsia-400',
    deityHonored: 'Yordle Spirit of Whimsy',
  },
];

export function getCalendarDay(wc: WorldClock): { day: number; month: number; year: number } {
  return {
    day: wc.day || 1,
    month: wc.month || 4,
    year: wc.year || 997,
  };
}

export function getDayOfWeek(wc: WorldClock): { id: number; name: string; domain: string; icon: string } {
  const day = wc.day || 1;
  const month = wc.month || 1;
  const totalDays = (month - 1) * 30 + (day - 1);
  const weekIdx = Math.abs(totalDays) % 7;
  return RUNETERRA_WEEKDAYS[weekIdx];
}

export function getMoonPhase(day: number = 1): { name: string; icon: string; desc: string } {
  const d = ((day - 1) % 30) + 1;
  if (d === 1) return { name: 'New Lunari Moon', icon: '🌑', desc: 'Pitch-black heavens; Shadow Order assassins and Zaun smugglers move unseen.' };
  if (d <= 7) return { name: 'Waxing Crescent', icon: '🌒', desc: 'Diana’s silver sliver carves the twilight above Mount Targon.' };
  if (d === 8) return { name: 'First Quarter', icon: '🌓', desc: 'Half-lit equilibrium between Solari light and Lunari mystery.' };
  if (d <= 14) return { name: 'Waxing Gibbous', icon: '🌔', desc: 'Growing bright; tides rise around the Serpent Isles and Bilgewater.' };
  if (d === 15) return { name: 'Full Targon Moon', icon: '🌕', desc: 'Radiant silver full moon; Vastayan wild magic and Lunari blessings peak.' };
  if (d <= 22) return { name: 'Waning Gibbous', icon: '🌖', desc: 'Gentle silver glow lingers over Ionian blossom groves.' };
  if (d <= 23) return { name: 'Last Quarter', icon: '🌗', desc: 'Calm half-moon prized by Piltover alchemists and Runesmiths.' };
  return { name: 'Waning Crescent', icon: '🌘', desc: 'Fading silver horn signaling approaching Harrowing mists.' };
}

export function advanceCalendarDay(wc: WorldClock, daysToAdd: number = 1): WorldClock {
  let nextDay = (wc.day || 1) + daysToAdd;
  let nextMonth = wc.month || 1;
  let nextYear = wc.year || 997;

  while (nextDay > 30) {
    nextDay -= 30;
    nextMonth += 1;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
  }

  while (nextDay < 1) {
    nextDay += 30;
    nextMonth -= 1;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear = Math.max(1, nextYear - 1);
    }
  }

  return {
    ...wc,
    day: nextDay,
    month: nextMonth,
    year: nextYear,
  };
}

export function getAllHolidays(customHolidays: RuneterraHoliday[] = []): RuneterraHoliday[] {
  if (!customHolidays || customHolidays.length === 0) return RUNETERRA_HOLIDAYS;
  return [...RUNETERRA_HOLIDAYS, ...customHolidays];
}

export function getDaysUntilHoliday(wc: WorldClock, holiday: RuneterraHoliday): number {
  const currentTotal = ((wc.month || 1) - 1) * 30 + (wc.day || 1);
  const holidayTotal = (holiday.month - 1) * 30 + holiday.day;

  if (holidayTotal >= currentTotal) {
    return holidayTotal - currentTotal;
  }
  return (360 - currentTotal) + holidayTotal;
}

export function isHolidayActive(wc: WorldClock, holiday: RuneterraHoliday): boolean {
  return (wc.month || 1) === holiday.month && (wc.day || 1) === holiday.day;
}

export function getActiveHolidaysToday(wc: WorldClock, customHolidays: RuneterraHoliday[] = []): RuneterraHoliday[] {
  const all = getAllHolidays(customHolidays);
  return all.filter(h => isHolidayActive(wc, h));
}

export function getUpcomingHolidays(wc: WorldClock, customHolidays: RuneterraHoliday[] = []): Array<RuneterraHoliday & { daysUntil: number }> {
  const all = getAllHolidays(customHolidays);
  return all.map(h => ({
    ...h,
    daysUntil: getDaysUntilHoliday(wc, h),
  })).sort((a, b) => a.daysUntil - b.daysUntil);
}
