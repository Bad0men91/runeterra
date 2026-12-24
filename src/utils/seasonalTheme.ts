export type SeasonType = 'winter' | 'spring' | 'summer' | 'storm' | 'autumn';

export interface SeasonInfo {
  id: SeasonType;
  name: string;
  icon: string;
  weatherLabel: string;
  description: string;
  accentColor: string;
  vfxType: 'snow' | 'petals' | 'dust' | 'rain' | 'leaves';
  bgGradient: string;
}

export const SEASONS_DATA: Record<SeasonType, SeasonInfo> = {
  winter: {
    id: 'winter',
    name: 'Snowdown & Freljord Frost',
    icon: '❄️',
    weatherLabel: 'True-Ice Snow & Frost',
    description: 'Glacial Freljordian atmosphere with falling snow and crystalline cyan accents',
    accentColor: '#38bdf8',
    vfxType: 'snow',
    bgGradient: 'from-[#07111f] via-[#0c1a2e] to-[#07111f]',
  },
  spring: {
    id: 'spring',
    name: 'Spirit Blossom & Progress',
    icon: '🌸',
    weatherLabel: 'Blossom Breeze & Rain',
    description: 'Ionian spirit petals, emerald glades, and Hextech gold luminance',
    accentColor: '#f472b6',
    vfxType: 'petals',
    bgGradient: 'from-[#110a1a] via-[#1c122a] to-[#0d1522]',
  },
  summer: {
    id: 'summer',
    name: 'Shuriman High Sun',
    icon: '☀️',
    weatherLabel: 'Sun-Disc Radiance & Dust',
    description: 'Radiant Shuriman gold, desert heat shimmer, and drifting sunlit motes',
    accentColor: '#facc15',
    vfxType: 'dust',
    bgGradient: 'from-[#140e06] via-[#24190c] to-[#140e06]',
  },
  storm: {
    id: 'storm',
    name: 'Bilgewater Tempest & Harrowing',
    icon: '⚡',
    weatherLabel: 'Tempest Rain & Lightning',
    description: 'Serpent Isles squalls, crackling Hextech cyan lightning, and slanting rain VFX',
    accentColor: '#0ac8b9',
    vfxType: 'rain',
    bgGradient: 'from-[#070f1d] via-[#0d1c30] to-[#070f1d]',
  },
  autumn: {
    id: 'autumn',
    name: 'Reckoning & Harvest Ember',
    icon: '🍂',
    weatherLabel: 'Autumn Winds & Mist',
    description: 'Noxian amber, falling Ionian maple leaves, and drifting harvest embers',
    accentColor: '#f97316',
    vfxType: 'leaves',
    bgGradient: 'from-[#160a08] via-[#26110d] to-[#160a08]',
  },
};

export function getSeasonFromClock(month: number = 1, weather: string = 'Clear'): SeasonInfo {
  const w = (weather || '').toLowerCase();

  if (w.includes('snow') || w.includes('blizzard') || w.includes('freezing') || w.includes('frost') || w.includes('ice') || w.includes('cold')) {
    return SEASONS_DATA.winter;
  }
  if (w.includes('rain') || w.includes('storm') || w.includes('thunder') || w.includes('downpour') || w.includes('mist') || w.includes('harrowing')) {
    return SEASONS_DATA.storm;
  }
  if (w.includes('scorch') || w.includes('heat') || w.includes('fire') || w.includes('sun') || w.includes('sand')) {
    return SEASONS_DATA.summer;
  }
  if (w.includes('breeze') || w.includes('spring') || w.includes('dew') || w.includes('blossom')) {
    return SEASONS_DATA.spring;
  }
  if (w.includes('autumn') || w.includes('fall') || w.includes('harvest') || w.includes('wind')) {
    return SEASONS_DATA.autumn;
  }

  const m = Number(month) || 1;
  if ([11, 12, 1, 2].includes(m)) return SEASONS_DATA.winter;
  if ([3, 4].includes(m)) return SEASONS_DATA.spring;
  if ([5, 6].includes(m)) return SEASONS_DATA.summer;
  if (m === 7) return SEASONS_DATA.storm;
  if ([8, 9, 10].includes(m)) return SEASONS_DATA.autumn;

  return SEASONS_DATA.spring;
}
