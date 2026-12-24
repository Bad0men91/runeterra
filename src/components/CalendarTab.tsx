import React, { useState, useMemo, useEffect } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { 
  RUNETERRA_MONTHS, 
  RUNETERRA_HOLIDAYS, 
  RUNETERRA_WEEKDAYS,
  advanceCalendarDay, 
  getDayOfWeek, 
  getMoonPhase, 
  getUpcomingHolidays, 
  getActiveHolidaysToday,
  getAllHolidays,
  isHolidayActive,
  RuneterraHoliday 
} from '../data/calendarData';
import { getSeasonFromClock } from '../utils/seasonalTheme';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Sparkles, 
  Flame, 
  ChevronRight, 
  ChevronLeft, 
  FastForward, 
  Sun, 
  Moon, 
  CloudSun, 
  Compass, 
  Gift, 
  Utensils, 
  MapPin, 
  Info, 
  ShieldAlert, 
  Check, 
  Volume2,
  Plus,
  Trash2,
  X,
  BookOpen,
  Award,
  Crown,
  Scroll,
  HeartHandshake,
  Edit3
} from 'lucide-react';
import { WeatherModal } from './WeatherModal';
import { getEffectiveCurrentWeather } from '../utils/weatherSystem';
import { GENERATED_ART } from '../data/visualAssets';

interface CalendarEventTheme {
  thumb: string;
  tagLabel: string;
  tagClass: string;
  borderGlow: string;
  cellGlow: string;
  badgeBg: string;
  titleColor: string;
}

const SEASON_BACKDROPS: Record<string, string> = {
  winter: GENERATED_ART.freljordFrostlands,
  spring: '/assets/aistudio/Gemini_Generated_Image_oae5edoae5edoae5_29ac2308.png',
  summer: GENERATED_ART.sunlitPlains,
  storm: GENERATED_ART.bilgewaterBlackMarket,
  autumn: GENERATED_ART.soloTavernHearth,
};

function getEventVisualTheme(h: RuneterraHoliday): CalendarEventTheme {
  const region = (h.region || '').toLowerCase();
  const text = `${h.name} ${h.deityHonored || ''} ${h.shortDesc || ''}`.toLowerCase();

  if (region.includes('freljord') || text.includes('frost') || text.includes('snow') || text.includes('ice') || text.includes('ornn')) {
    return {
      thumb: GENERATED_ART.freljordFrostlands,
      tagLabel: 'Freljord · Frost',
      tagClass: 'bg-cyan-950/90 text-cyan-200 border-cyan-400/70',
      borderGlow: 'border-cyan-400/75 shadow-[0_0_18px_rgba(34,211,238,0.22)] hover:border-cyan-300',
      cellGlow: 'border-cyan-400/80 bg-cyan-950/55 shadow-[0_0_14px_rgba(34,211,238,0.28)]',
      badgeBg: 'bg-cyan-500/25 border-cyan-400/60 text-cyan-100',
      titleColor: 'text-cyan-200',
    };
  }
  if (region.includes('ionia') || region.includes('bandle') || text.includes('spirit') || text.includes('blossom') || text.includes('lunari')) {
    return {
      thumb: '/assets/aistudio/Gemini_Generated_Image_oae5edoae5edoae5_29ac2308.png',
      tagLabel: 'Ionian · Mystical',
      tagClass: 'bg-fuchsia-950/90 text-fuchsia-200 border-fuchsia-400/70',
      borderGlow: 'border-fuchsia-400/75 shadow-[0_0_18px_rgba(217,70,239,0.24)] hover:border-fuchsia-300',
      cellGlow: 'border-fuchsia-400/80 bg-fuchsia-950/55 shadow-[0_0_14px_rgba(217,70,239,0.28)]',
      badgeBg: 'bg-fuchsia-500/25 border-fuchsia-400/60 text-fuchsia-100',
      titleColor: 'text-fuchsia-200',
    };
  }
  if (region.includes('shurima') || region.includes('targon') || text.includes('sun') || text.includes('solari') || text.includes('ascended') || text.includes('celestial')) {
    return {
      thumb: GENERATED_ART.sunlitPlains,
      tagLabel: 'Sun Disc · Solar',
      tagClass: 'bg-amber-950/90 text-amber-200 border-amber-400/75',
      borderGlow: 'border-amber-400/80 shadow-[0_0_18px_rgba(245,158,11,0.26)] hover:border-amber-300',
      cellGlow: 'border-amber-400/85 bg-amber-950/55 shadow-[0_0_14px_rgba(245,158,11,0.3)]',
      badgeBg: 'bg-amber-500/25 border-amber-400/65 text-amber-100',
      titleColor: 'text-amber-200',
    };
  }
  if (region.includes('piltover') || region.includes('zaun') || text.includes('progress') || text.includes('hex') || text.includes('janna')) {
    return {
      thumb: '/assets/aistudio/Gemini_Generated_Image_v1ixjmv1ixjmv1ix_367c1631.png',
      tagLabel: 'Hextech · Progress',
      tagClass: 'bg-teal-950/90 text-teal-200 border-teal-400/75',
      borderGlow: 'border-teal-400/75 shadow-[0_0_18px_rgba(20,184,166,0.24)] hover:border-teal-300',
      cellGlow: 'border-teal-400/80 bg-teal-950/55 shadow-[0_0_14px_rgba(20,184,166,0.28)]',
      badgeBg: 'bg-teal-500/25 border-teal-400/60 text-teal-100',
      titleColor: 'text-teal-200',
    };
  }
  if (region.includes('bilgewater') || text.includes('sea') || text.includes('nagakabouros') || text.includes('tide')) {
    return {
      thumb: GENERATED_ART.bilgewaterBlackMarket,
      tagLabel: 'Bilgewater · Tides',
      tagClass: 'bg-emerald-950/90 text-emerald-200 border-emerald-400/75',
      borderGlow: 'border-emerald-400/75 shadow-[0_0_18px_rgba(16,185,129,0.24)] hover:border-emerald-300',
      cellGlow: 'border-emerald-400/80 bg-emerald-950/55 shadow-[0_0_14px_rgba(16,185,129,0.28)]',
      badgeBg: 'bg-emerald-500/25 border-emerald-400/60 text-emerald-100',
      titleColor: 'text-emerald-200',
    };
  }
  if (region.includes('shadow') || text.includes('harrowing') || text.includes('mist') || text.includes('kindred')) {
    return {
      thumb: GENERATED_ART.shadowIsles,
      tagLabel: 'Harrowing · Mist',
      tagClass: 'bg-violet-950/90 text-violet-200 border-violet-400/75',
      borderGlow: 'border-violet-400/80 shadow-[0_0_18px_rgba(139,92,246,0.26)] hover:border-violet-300',
      cellGlow: 'border-violet-400/80 bg-violet-950/55 shadow-[0_0_14px_rgba(139,92,246,0.3)]',
      badgeBg: 'bg-violet-500/25 border-violet-400/60 text-violet-100',
      titleColor: 'text-violet-200',
    };
  }
  if (region.includes('noxus') || text.includes('raid') || text.includes('reckoning') || text.includes('war')) {
    return {
      thumb: GENERATED_ART.ornnMasterworkForge,
      tagLabel: 'Noxian · Raid',
      tagClass: 'bg-rose-950/90 text-rose-200 border-rose-500/75',
      borderGlow: 'border-rose-500/80 shadow-[0_0_18px_rgba(244,63,94,0.26)] hover:border-rose-400',
      cellGlow: 'border-rose-500/80 bg-rose-950/55 shadow-[0_0_14px_rgba(244,63,94,0.3)]',
      badgeBg: 'bg-rose-500/25 border-rose-400/60 text-rose-100',
      titleColor: 'text-rose-200',
    };
  }
  return {
    thumb: GENERATED_ART.runeterraTrophyHall,
    tagLabel: h.region === 'Continent-wide' ? 'Runeterra · Gala' : h.region,
    tagClass: 'bg-indigo-950/90 text-indigo-200 border-indigo-400/75',
    borderGlow: 'border-indigo-400/75 shadow-[0_0_18px_rgba(129,140,248,0.24)] hover:border-indigo-300',
    cellGlow: 'border-indigo-400/80 bg-indigo-950/55 shadow-[0_0_14px_rgba(129,140,248,0.28)]',
    badgeBg: 'bg-indigo-500/25 border-indigo-400/60 text-indigo-100',
    titleColor: 'text-indigo-200',
  };
}

export const CalendarTab: React.FC = () => {
  const { 
    campaign, 
    saveCampaign, 
    characters, 
    saveCharacters, 
    dmUnlocked, 
    showToast, 
    triggerBurst, 
    setActiveSection 
  } = useCampaign();

  const wc = campaign.worldClock || { day: 1, month: 4, year: 997, weather: 'Auto', timeOfDay: 'Morning' };
  const customHolidays: RuneterraHoliday[] = (campaign as any).customHolidays || [];
  const activeFestivalBlessing = (campaign as any).activeFestivalBlessing;

  const [showWeatherModal, setShowWeatherModal] = useState(false);
  const partyLocId = campaign.partyLocationId || campaign.partyCamp?.locationId || 'piltover';
  const liveWeather = getEffectiveCurrentWeather(wc, partyLocId, campaign.weatherOverride);
  const tempScale = campaign.weatherTempScale || 'F';
  const displayTemp = tempScale === 'F' ? `${liveWeather.tempF}°F` : `${liveWeather.tempC}°C`;

  // Selected day for inspection in the month grid
  const [selectedDayNumber, setSelectedDayNumber] = useState<number>(wc.day || 1);
  const [selectedMonthNumber, setSelectedMonthNumber] = useState<number>(wc.month || 4);
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [deityFilter, setDeityFilter] = useState<string>('all');

  // Pop-up modal announcement state
  const [announcementHoliday, setAnnouncementHoliday] = useState<RuneterraHoliday | null>(null);
  const [autoOpenedDateKey, setAutoOpenedDateKey] = useState<string>('');

  // Admin Custom Event Creator / Editor Modal state
  const [showAddEventModal, setShowAddEventModal] = useState<boolean>(false);
  const [editingCustomEventId, setEditingCustomEventId] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  const [customMonth, setCustomMonth] = useState<number>(wc.month || 4);
  const [customDay, setCustomDay] = useState<number>(wc.day || 1);
  const [customRegion, setCustomRegion] = useState<RuneterraHoliday['region']>('Continent-wide');
  const [customDeity, setCustomDeity] = useState('Civic / Guild Accord');
  const [customIcon, setCustomIcon] = useState('🎉');
  const [customShortDesc, setCustomShortDesc] = useState('');
  const [customLore, setCustomLore] = useState('');
  const [customTradition, setCustomTradition] = useState('');
  const [customFood, setCustomFood] = useState('');
  const [customPerk, setCustomPerk] = useState('');
  const [customAnalogue, setCustomAnalogue] = useState('');
  const [customRituals, setCustomRituals] = useState('');
  const [customAttire, setCustomAttire] = useState('');
  const [customCourses, setCustomCourses] = useState('');
  const [customSuperstitions, setCustomSuperstitions] = useState('');

  const allHolidays = useMemo(() => getAllHolidays(customHolidays), [customHolidays]);

  const currentMonth = RUNETERRA_MONTHS.find(m => m.number === (wc.month || 4)) || RUNETERRA_MONTHS[3];
  const inspectingMonth = RUNETERRA_MONTHS.find(m => m.number === selectedMonthNumber) || currentMonth;
  const currentWeekday = getDayOfWeek(wc);
  const currentMoon = getMoonPhase(wc.day || 1);
  const currentSeason = getSeasonFromClock(wc.month || 4, wc.weather || 'Clear');

  const activeHolidaysToday = useMemo(() => getActiveHolidaysToday(wc, customHolidays), [wc, customHolidays]);
  const upcomingHolidays = useMemo(() => getUpcomingHolidays(wc, customHolidays), [wc, customHolidays]);
  const nextHoliday = upcomingHolidays[0];

  // Automatic Pop-Up Modal Trigger:
  // When arriving on a specific Runeterra date that features a festival, automatically pop up the announcement!
  useEffect(() => {
    const dateKey = `${wc.month || 4}_${wc.day || 1}`;
    if (activeHolidaysToday.length > 0 && autoOpenedDateKey !== dateKey) {
      setAnnouncementHoliday(activeHolidaysToday[0]);
      setAutoOpenedDateKey(dateKey);
    }
  }, [wc.month, wc.day, activeHolidaysToday, autoOpenedDateKey]);

  // Advance time handlers
  const handleAdvanceDays = (days: number, e?: React.MouseEvent) => {
    if (e) triggerBurst(e.clientX, e.clientY, { count: 12, spread: 40 });
    const nextWc = advanceCalendarDay(wc, days);
    saveCampaign({ worldClock: nextWc });
    setSelectedDayNumber(nextWc.day);
    setSelectedMonthNumber(nextWc.month);

    const newMonth = RUNETERRA_MONTHS.find(m => m.number === nextWc.month);
    const newWeekday = getDayOfWeek(nextWc);
    showToast(`Calendar advanced +${days} Day${days > 1 ? 's' : ''}: Day ${nextWc.day} of ${newMonth?.name} (${newWeekday.name})`);
  };

  const handleJumpToHoliday = (holiday: RuneterraHoliday, e?: React.MouseEvent) => {
    if (e) triggerBurst(e.clientX, e.clientY, { count: 20, spread: 60 });
    const nextWc = {
      ...wc,
      month: holiday.month,
      day: holiday.day,
    };
    saveCampaign({ worldClock: nextWc });
    setSelectedDayNumber(holiday.day);
    setSelectedMonthNumber(holiday.month);
    setAnnouncementHoliday(holiday);
    showToast(`Time advanced to ${holiday.name}! (Day ${holiday.day} of Month ${holiday.month})`);
  };

  const handleSetTimeOfDay = (tod: string) => {
    saveCampaign({ worldClock: { ...wc, timeOfDay: tod } });
    showToast(`Time of day set to ${tod}`);
  };

  const handleSetWeather = (w: string) => {
    if (w === 'Auto') {
      saveCampaign({
        weatherOverride: undefined,
        worldClock: { ...wc, weather: 'Auto' },
      });
      showToast('✨ Dynamic Regional Climate active (auto-updating based on calendar season and biomes)');
    } else {
      saveCampaign({
        weatherOverride: {
          active: true,
          weather: w,
          tempF: liveWeather.tempF,
        },
        worldClock: { ...wc, weather: w },
      });
      showToast(`Admin Weather Override: ${w}`);
    }
  };

  const handleSelectMonthGrid = (mNum: number) => {
    setSelectedMonthNumber(mNum);
  };

  // Claim festival mechanical party buff
  const handleClaimFestivalBlessing = (holiday: RuneterraHoliday, e?: React.MouseEvent) => {
    if (e) triggerBurst(e.clientX, e.clientY, { count: 25, spread: 65, colors: ['#fbbf24', '#f59e0b', '#10b981', '#38bdf8', '#ffffff'] });

    const claimedDateStr = `Month ${holiday.month}, Day ${holiday.day}, ${wc.year || 997} AN`;
    const newBlessing = {
      holidayId: holiday.id,
      name: holiday.name,
      icon: holiday.icon,
      perk: holiday.festivalPerk,
      claimedAtDate: claimedDateStr,
      deityHonored: holiday.deityHonored || 'Secular / Civic',
    };

    // Save to campaign state
    saveCampaign({
      activeFestivalBlessing: newBlessing,
    });

    // Also apply buff to all party characters in the roster
    if (characters.length > 0) {
      const updatedChars = characters.map(c => {
        const existingBuffs = c.activeFoodBuffs || [];
        // Remove prior blessing from this holiday if present
        const filtered = existingBuffs.filter(b => b.sourceRecipeId !== holiday.id);
        const partyBuff = {
          name: `${holiday.icon} ${holiday.name} Blessing`,
          effect: holiday.festivalPerk,
          durationHours: 24,
          perkType: 'buff' as const,
          appliedAt: new Date().toISOString(),
          sourceRecipeId: holiday.id,
        };
        return {
          ...c,
          activeFoodBuffs: [partyBuff, ...filtered],
        };
      });
      saveCharacters(updatedChars);
    }

    showToast(`✨ Party received the blessing of ${holiday.name}! (${holiday.festivalPerk})`);
  };

  const openCreateEventModal = () => {
    setEditingCustomEventId(null);
    setCustomName('');
    setCustomMonth(selectedMonthNumber || wc.month || 4);
    setCustomDay(selectedDayNumber || wc.day || 1);
    setCustomRegion('Continent-wide');
    setCustomDeity('Civic / Guild Accord');
    setCustomIcon('🎉');
    setCustomShortDesc('');
    setCustomLore('');
    setCustomTradition('');
    setCustomFood('');
    setCustomPerk('');
    setCustomAnalogue('');
    setCustomRituals('');
    setCustomAttire('');
    setCustomCourses('');
    setCustomSuperstitions('');
    setShowAddEventModal(true);
  };

  const openEditCustomEventModal = (h: RuneterraHoliday) => {
    setEditingCustomEventId(h.id);
    setCustomName(h.name);
    setCustomMonth(h.month);
    setCustomDay(h.day);
    setCustomRegion(h.region);
    setCustomDeity(h.deityHonored || 'Civic / Guild Accord');
    setCustomIcon(h.icon || '🎉');
    setCustomShortDesc(h.shortDesc || '');
    setCustomLore(h.lore || '');
    setCustomTradition(h.culturalTradition || '');
    setCustomFood(h.traditionalFood || '');
    setCustomPerk(h.festivalPerk || '');
    setCustomAnalogue(h.realWorldAnalogue || '');
    setCustomRituals((h.ritualsAndCeremonies || []).join('\n'));
    setCustomAttire(h.ceremonialAttire || '');
    setCustomCourses((h.traditionalCourses || []).join('\n'));
    setCustomSuperstitions((h.superstitions || []).join('\n'));
    setShowAddEventModal(true);
  };

  // Admin: Save new or edited custom festival/event
  const handleSaveCustomEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) {
      showToast('⚠️ Please provide an event name.');
      return;
    }

    const monthDef = RUNETERRA_MONTHS.find(m => m.number === customMonth) || RUNETERRA_MONTHS[0];

    const savedHoliday: RuneterraHoliday = {
      id: editingCustomEventId || `custom_event_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: customName.trim(),
      month: customMonth,
      day: customDay,
      region: customRegion,
      seasonId: monthDef.seasonId,
      icon: customIcon || '🎉',
      shortDesc: customShortDesc.trim() || 'A commemorative celebration established across Runeterra.',
      lore: customLore.trim() || 'Runeterran chroniclers commemorate this momentous day across the regions.',
      culturalTradition: customTradition.trim() || 'Citizens gather to celebrate with lanterns, contests, and feasts.',
      traditionalFood: customFood.trim() || 'Poro-Snax Biscuits, Bilgewater Spiced Catch, and Ionian Blossom Tea.',
      festivalPerk: customPerk.trim() || 'Runeterra Inspiration: +1 bonus to all d20 checks during the celebration.',
      realWorldAnalogue: customAnalogue.trim() || 'Custom Imperial Observance',
      bannerColor: 'border-amber-500/70 bg-amber-950/40 text-amber-200',
      deityHonored: customDeity.trim() || 'Civic & Common Accord',
      ritualsAndCeremonies: customRituals.trim() ? customRituals.split('\n').filter(Boolean) : undefined,
      ceremonialAttire: customAttire.trim() || undefined,
      traditionalCourses: customCourses.trim() ? customCourses.split('\n').filter(Boolean) : undefined,
      superstitions: customSuperstitions.trim() ? customSuperstitions.split('\n').filter(Boolean) : undefined,
      isCustom: true,
    };

    const nextCustom = editingCustomEventId
      ? customHolidays.map(h => (h.id === editingCustomEventId ? savedHoliday : h))
      : [...customHolidays, savedHoliday];
    saveCampaign({ customHolidays: nextCustom });
    setShowAddEventModal(false);
    setEditingCustomEventId(null);

    showToast(
      editingCustomEventId
        ? `✅ Updated calendar event: "${savedHoliday.name}"!`
        : `✅ Created calendar event: "${savedHoliday.name}" on Day ${savedHoliday.day} of ${monthDef.name}!`
    );
  };

  // Admin: Delete custom festival
  const handleDeleteCustomEvent = (id: string, name: string) => {
    const nextCustom = customHolidays.filter(h => h.id !== id);
    saveCampaign({ customHolidays: nextCustom });
    showToast(`🗑️ Removed event: "${name}" from calendar.`);
  };

  // Filtered holiday codex
  const filteredHolidays = useMemo(() => {
    return allHolidays.filter(h => {
      const matchRegion = regionFilter === 'all' || h.region === regionFilter;
      const matchDeity = deityFilter === 'all' || (h.deityHonored && h.deityHonored.toLowerCase().includes(deityFilter.toLowerCase()));
      return matchRegion && matchDeity;
    });
  }, [allHolidays, regionFilter, deityFilter]);

  const headerBackdrop = SEASON_BACKDROPS[currentMonth.seasonId] || SEASON_BACKDROPS.spring;
  const gridBackdrop = SEASON_BACKDROPS[inspectingMonth.seasonId] || SEASON_BACKDROPS.spring;

  return (
    <div className="space-y-5 animate-fade-in" id="section-calendar">
      {/* Top Banner: Vibrant Illustrated Runeterran Celestial Calendar Header */}
      <div className="border-2 border-amber-400/65 rounded-2xl p-4 sm:p-6 shadow-[0_14px_40px_rgba(0,0,0,0.75)] relative overflow-hidden">
        <img
          src={headerBackdrop}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(115deg, rgba(7, 13, 26, 0.88) 0%, rgba(12, 20, 38, 0.72) 52%, rgba(16, 12, 32, 0.88) 100%)',
          }}
        />

        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-amber-500/25 backdrop-blur-sm text-amber-200 border border-amber-400/60 font-bold shadow-[0_0_12px_rgba(245,158,11,0.3)]">
                ✦ Runeterra Celestial Reckoning
              </span>
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-[#091428]/85 backdrop-blur-sm text-cyan-200 border border-cyan-500/45">
                Year {wc.year || 997} AN (After Noxus)
              </span>
              {customHolidays.length > 0 && (
                <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-fuchsia-950/80 text-fuchsia-200 border border-fuchsia-400/55 font-semibold">
                  {customHolidays.length} Custom Event{customHolidays.length > 1 ? 's' : ''}
                </span>
              )}
            </div>

            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#fff8e7] flex items-center gap-2.5 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              <span>{currentMonth.icon}</span>
              <span>Month of {currentMonth.name}</span>
              <span className="text-amber-300 font-sans text-xl">&bull; Day {wc.day || 1}</span>
            </h2>

            <p className="text-xs text-slate-200 font-mono mt-1.5 flex items-center gap-3 flex-wrap drop-shadow">
              <span className="text-amber-300 font-semibold">{currentWeekday.icon} {currentWeekday.name}</span>
              <span>&bull;</span>
              <span className="text-fuchsia-200 font-semibold">{currentSeason.name}</span>
              <span>&bull;</span>
              <span className="text-cyan-300">{currentMoon.icon} {currentMoon.name}</span>
              <span>&bull;</span>
              <button
                type="button"
                onClick={() => setShowWeatherModal(true)}
                className="text-slate-200 hover:text-amber-200 flex items-center gap-1.5 transition-colors cursor-pointer group"
                title="Click to open Historical Weather Records & Climate Console"
              >
                <span>{wc.timeOfDay || 'Morning'}</span>
                <span>&bull;</span>
                <span className="text-white group-hover:text-amber-300 font-medium">{liveWeather.condition}</span>
                <span className={`font-mono text-[11px] font-bold px-1.5 py-0.2 rounded ${
                  liveWeather.tempF <= 32 
                    ? 'text-cyan-200 bg-cyan-950/80 border border-cyan-500/50' 
                    : liveWeather.tempF >= 100 
                    ? 'text-orange-200 bg-orange-950/80 border border-orange-500/50' 
                    : 'text-amber-200 bg-[#091428]/85 border border-amber-500/40'
                }`}>
                  {displayTemp}
                </span>
                {liveWeather.isManualOverride && (
                  <span className="text-[9px] uppercase px-1 py-0.2 rounded bg-purple-900/80 text-purple-200 font-bold">
                    Admin
                  </span>
                )}
              </button>
            </p>
          </div>

          {/* Quick Advancement & Admin Controls */}
          <div className="bg-[#050c19]/85 backdrop-blur-md border border-amber-400/35 rounded-xl p-2.5 sm:p-3 flex items-center gap-2 flex-wrap shadow-xl">
            <span className="text-[10px] font-mono uppercase text-amber-200/80 font-bold block sm:inline">
              World Clock:
            </span>

            <button
              type="button"
              onClick={(e) => handleAdvanceDays(1, e)}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-600 to-orange-500 hover:from-amber-500 hover:to-orange-400 text-white font-bold text-xs flex items-center gap-1.5 transition-transform hover:scale-105 shadow-md cursor-pointer"
              title="Advance exactly 1 day in Runeterra"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>+1 Day</span>
            </button>

            <button
              type="button"
              onClick={(e) => handleAdvanceDays(7, e)}
              className="px-3 py-1.5 rounded-lg bg-[#0d1f3a] hover:bg-[#153059] text-amber-200 border border-amber-500/40 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Advance 1 full week (7 days)"
            >
              <FastForward className="w-3.5 h-3.5 text-amber-400" />
              <span>+1 Week</span>
            </button>

            {nextHoliday && (
              <button
                type="button"
                onClick={(e) => handleJumpToHoliday(nextHoliday, e)}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center gap-1.5 transition-transform hover:scale-105 shadow-md cursor-pointer"
                title={`Jump directly to ${nextHoliday.name}`}
              >
                <span>🎉</span>
                <span>To Next Festival</span>
              </button>
            )}

            {/* Admin Add Event Button */}
            <button
              type="button"
              onClick={openCreateEventModal}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-fuchsia-700 to-purple-700 hover:from-fuchsia-600 hover:to-purple-600 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-md cursor-pointer"
              title="Dungeon Master / Admin: Add custom holiday or realm festival"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add Festival (Admin)</span>
            </button>
          </div>
        </div>

        {/* ACTIVE HOLIDAY TODAY BANNER */}
        {activeHolidaysToday.length > 0 && (
          <div className="mt-4 pt-4 border-t border-amber-500/40 relative z-10">
            {activeHolidaysToday.map(h => {
              const theme = getEventVisualTheme(h);
              return (
                <div 
                  key={h.id} 
                  className={`p-3.5 rounded-xl bg-[#071122]/90 backdrop-blur-md border-2 ${theme.borderGlow} flex flex-col md:flex-row justify-between items-start md:items-center gap-3 shadow-2xl`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden border-2 border-amber-400/80 shrink-0 shadow-lg">
                      <img src={theme.thumb} alt={h.name} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center text-2xl drop-shadow">
                        {h.icon}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-amber-400 text-black text-[10px] font-mono font-bold uppercase">
                          Today&rsquo;s Active Festival
                        </span>
                        <span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${theme.tagClass}`}>
                          {theme.tagLabel}
                        </span>
                        <h3 className={`font-display font-bold text-base sm:text-xl ${theme.titleColor}`}>
                          {h.name}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-200 mt-1 max-w-2xl">{h.shortDesc}</p>
                      <div className="text-xs font-mono text-emerald-300 font-bold mt-1.5 flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Party Buff: {h.festivalPerk}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-auto shrink-0 pt-2 md:pt-0">
                    <button
                      type="button"
                      onClick={(e) => handleClaimFestivalBlessing(h, e)}
                      className="flex-1 md:flex-none px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold text-xs flex items-center justify-center gap-1.5 shadow cursor-pointer"
                      title="Claim this holiday's temporary mechanical buff for the party"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>Claim Party Blessing</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAnnouncementHoliday(h)}
                      className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-display font-bold text-xs flex items-center justify-center gap-1.5 shadow cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>View Lore &amp; Rites</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* UPCOMING FESTIVAL COUNTDOWN */}
        {activeHolidaysToday.length === 0 && nextHoliday && (
          <div className="mt-4 pt-3 border-t border-zinc-800 flex flex-wrap items-center justify-between text-xs font-mono text-zinc-300 gap-2">
            <div className="flex items-center gap-2">
              <span className="text-base">{nextHoliday.icon}</span>
              <span>Next Upcoming Festival:</span>
              <strong className="text-amber-300 font-display text-sm">{nextHoliday.name}</strong>
              <span className="text-zinc-400">({nextHoliday.region})</span>
              {nextHoliday.deityHonored && (
                <span className="text-zinc-400 text-[10px] hidden sm:inline">&bull; {nextHoliday.deityHonored}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded bg-amber-950/60 border border-amber-500/50 text-amber-300 font-bold">
                In {nextHoliday.daysUntil} Day{nextHoliday.daysUntil === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                onClick={(e) => handleJumpToHoliday(nextHoliday, e)}
                className="text-[11px] text-amber-400 hover:underline font-bold"
              >
                Fast-Forward &rarr;
              </button>
            </div>
          </div>
        )}

        {/* Active Party Blessing Chip if claimed */}
        {activeFestivalBlessing && (
          <div className="mt-3 pt-2.5 border-t border-zinc-800 flex items-center justify-between text-[11px] font-mono text-emerald-300 bg-emerald-950/30 px-3 py-1.5 rounded-lg border border-emerald-600/30">
            <div className="flex items-center gap-2">
              <span>{activeFestivalBlessing.icon}</span>
              <span>Active Party Blessing:</span>
              <strong className="text-emerald-200">{activeFestivalBlessing.name}</strong>
              <span className="text-zinc-400">({activeFestivalBlessing.perk})</span>
            </div>
            <span className="text-[10px] text-zinc-500 font-sans">Claimed {activeFestivalBlessing.claimedAtDate}</span>
          </div>
        )}
      </div>

      {/* Main Grid: 2 Columns on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Interactive Month Grid & DM Controls (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Month Tabs Bar */}
          <div className="bg-[#18181b] border border-zinc-800 rounded-xl p-3 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-display font-bold text-zinc-200 uppercase tracking-wide text-xs">
                Browse Runeterra Months:
              </span>
              <span className="font-mono text-zinc-400 text-[11px]">
                Showing Month {selectedMonthNumber} &bull; {inspectingMonth.name}
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-12 gap-1">
              {RUNETERRA_MONTHS.map(m => {
                const isCurrentMonth = m.number === (wc.month || 4);
                const isSelected = m.number === selectedMonthNumber;
                const monthHolidayCount = allHolidays.filter(h => h.month === m.number).length;

                return (
                  <button
                    key={m.number}
                    type="button"
                    onClick={() => handleSelectMonthGrid(m.number)}
                    className={`p-1.5 rounded text-center transition-all relative ${
                      isSelected
                        ? 'bg-amber-600 text-white font-bold shadow'
                        : isCurrentMonth
                        ? 'bg-amber-950/50 text-amber-300 border border-amber-500/60 font-semibold'
                        : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 border border-zinc-800'
                    }`}
                    title={`${m.name} (${m.seasonName}) - ${monthHolidayCount} festival(s)`}
                  >
                    <span className="text-sm block">{m.icon}</span>
                    <span className="text-[10px] font-mono block truncate">{m.name.split(' ')[0]}</span>
                    {monthHolidayCount > 0 && (
                      <span className="w-2 h-2 rounded-full bg-amber-400 absolute top-1 right-1 ring-1 ring-black" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive 30-Day Grid with Seasonal Illustrated Backdrop */}
          <div className="relative overflow-hidden border border-amber-500/40 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xl">
            <img
              src={gridBackdrop}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-28"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(8, 15, 30, 0.86) 0%, rgba(10, 16, 30, 0.92) 100%)',
              }}
            />

            <div className="relative z-10 flex flex-wrap justify-between items-center border-b border-amber-500/25 pb-3 gap-2">
              <div>
                <h3 className="font-display font-bold text-lg text-[#fff7e1] flex items-center gap-2">
                  <span>{inspectingMonth.icon}</span>
                  <span>{inspectingMonth.name} ({inspectingMonth.seasonName})</span>
                </h3>
                <p className="text-xs text-slate-300">{inspectingMonth.description}</p>
              </div>

              {selectedMonthNumber !== (wc.month || 4) && (
                <button
                  type="button"
                  onClick={() => setSelectedMonthNumber(wc.month || 4)}
                  className="px-2.5 py-1 rounded-lg bg-[#0d1f3a]/90 hover:bg-[#153159] text-amber-300 border border-amber-500/45 text-xs font-mono cursor-pointer"
                >
                  Jump to Current Month ({currentMonth.name})
                </button>
              )}
            </div>

            {/* Weekday Column Headers */}
            <div className="relative z-10 grid grid-cols-7 gap-1.5 text-center">
              {RUNETERRA_WEEKDAYS.map(wd => (
                <div key={wd.id} className="p-1.5 rounded-lg bg-[#091428]/85 border border-[#1e3550] text-[10px] font-mono text-amber-200/90 font-bold">
                  <span className="hidden sm:inline">{wd.icon} </span>{wd.name.slice(0, 3)}
                </div>
              ))}
            </div>

            {/* 30 Day Cells Grid with Illustrated Special Event Mini-Previews */}
            <div className="relative z-10 grid grid-cols-7 gap-1.5 sm:gap-2">
              {Array.from({ length: 30 }).map((_, idx) => {
                const dayNum = idx + 1;
                const isToday = (wc.month || 4) === selectedMonthNumber && (wc.day || 1) === dayNum;
                const isSelected = selectedDayNumber === dayNum;
                const holidaysOnDay = allHolidays.filter(h => h.month === selectedMonthNumber && h.day === dayNum);
                const dayMoon = getMoonPhase(dayNum);
                const primaryHoliday = holidaysOnDay[0];
                const primaryTheme = primaryHoliday ? getEventVisualTheme(primaryHoliday) : null;

                return (
                  <div
                    key={dayNum}
                    onClick={() => {
                      setSelectedDayNumber(dayNum);
                      if (holidaysOnDay.length > 0) {
                        setAnnouncementHoliday(holidaysOnDay[0]);
                      }
                    }}
                    className={`relative overflow-hidden rounded-xl p-1.5 sm:p-2 min-h-[82px] sm:min-h-[96px] flex flex-col justify-between cursor-pointer border transition-all hover:scale-[1.03] shadow-md ${
                      isToday
                        ? 'border-amber-300 bg-amber-950/60 ring-2 ring-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.45)]'
                        : isSelected
                        ? 'border-cyan-300 bg-[#122544]/90 ring-1 ring-cyan-400/70'
                        : primaryTheme
                        ? primaryTheme.cellGlow
                        : 'border-[#1e3550]/90 bg-[#060f1e]/75 hover:border-amber-500/50 hover:bg-[#0b1930]/85'
                    }`}
                  >
                    {/* Mini-Illustrated Event Backdrop Thumbnail on Special Event Days */}
                    {primaryTheme && (
                      <>
                        <img
                          src={primaryTheme.thumb}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-40"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040914]/92 via-[#050d1d]/55 to-[#040914]/70" />
                      </>
                    )}

                    {/* Top Row: Day Number & Moon Phase */}
                    <div className="relative z-10 flex justify-between items-start">
                      <span className={`font-mono text-xs font-bold drop-shadow ${
                        isToday ? 'text-amber-300' : primaryTheme ? 'text-white' : 'text-slate-200'
                      }`}>
                        {dayNum}
                      </span>
                      <span className="text-[10px]" title={dayMoon.name}>
                        {dayMoon.icon}
                      </span>
                    </div>

                    {/* Today Badge */}
                    {isToday && (
                      <span className="relative z-10 text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-400 text-black mx-auto shadow">
                        TODAY
                      </span>
                    )}

                    {/* Vibrant Color-Coded Holiday Indicators */}
                    {holidaysOnDay.length > 0 ? (
                      <div className="relative z-10 w-full mt-auto space-y-0.5">
                        {holidaysOnDay.slice(0, 2).map(h => {
                          const hTheme = getEventVisualTheme(h);
                          return (
                            <div 
                              key={h.id} 
                              className={`px-1 py-0.5 rounded border text-[9px] font-display font-bold truncate flex items-center gap-1 backdrop-blur-sm ${hTheme.badgeBg}`}
                              title={`${h.name} (${h.region})`}
                            >
                              <span>{h.icon}</span>
                              <span className="truncate">{h.name}</span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="h-4" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Selected Day Inspector */}
            <div className="relative z-10 bg-[#071122]/90 backdrop-blur-md border border-[#1e3550] rounded-xl p-3.5 space-y-2.5 text-xs">
              <div className="flex flex-wrap justify-between items-center border-b border-[#1e3550] pb-2">
                <span className="font-display font-bold text-amber-200 text-sm">
                  Inspecting Day {selectedDayNumber} of {inspectingMonth.name}:
                </span>
                <span className="font-mono text-cyan-200">
                  Moon: {getMoonPhase(selectedDayNumber).icon} {getMoonPhase(selectedDayNumber).name}
                </span>
              </div>

              {(() => {
                const dayHolidays = allHolidays.filter(h => h.month === selectedMonthNumber && h.day === selectedDayNumber);
                if (dayHolidays.length > 0) {
                  return (
                    <div className="space-y-3">
                      {dayHolidays.map(h => {
                        const theme = getEventVisualTheme(h);
                        return (
                          <div key={h.id} className={`p-3 rounded-xl bg-[#040b18]/90 border ${theme.borderGlow} space-y-2.5`}>
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-amber-400/60 shrink-0">
                                  <img src={theme.thumb} alt={h.name} className="w-full h-full object-cover" />
                                  <div className="absolute inset-0 bg-black/25 flex items-center justify-center text-xl">
                                    {h.icon}
                                  </div>
                                </div>
                                <div>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className={`px-2 py-0.2 rounded border text-[9px] font-mono font-bold ${theme.tagClass}`}>
                                      {theme.tagLabel}
                                    </span>
                                    <h4 className={`font-display font-bold text-sm ${theme.titleColor}`}>{h.name}</h4>
                                  </div>
                                  <span className="text-[10px] font-mono text-slate-400">
                                    {h.region} {h.deityHonored ? `• Honoring: ${h.deityHonored}` : ''}
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => setAnnouncementHoliday(h)}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] shrink-0 cursor-pointer"
                              >
                                Open Event &rarr;
                              </button>
                            </div>

                            <p className="text-slate-200 leading-relaxed text-xs">{h.lore}</p>

                            <div className="flex flex-wrap gap-2 pt-1 font-mono text-[11px]">
                              <span className="px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/45 text-amber-200">
                                🍖 Feast: {h.traditionalFood}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/45 text-emerald-300">
                                ✨ Perk: {h.festivalPerk}
                              </span>
                            </div>

                            {h.isCustom && (
                              <div className="pt-1 flex justify-end gap-3">
                                <button
                                  type="button"
                                  onClick={() => openEditCustomEventModal(h)}
                                  className="text-[10px] text-amber-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>Edit Event</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCustomEvent(h.id, h.name)}
                                  className="text-[10px] text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Delete Custom Event</span>
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                }
                return (
                  <p className="text-slate-400 italic">
                    A peaceful day on the Runeterra calendar. Piltover airships chart trade lanes, merchants barter along the Sun Gates, and taverns pour fresh brews.
                  </p>
                );
              })()}
            </div>
          </div>

          {/* DM / Admin Controller Controls */}
          <div className="bg-[#091428]/90 border border-[#1e3550] rounded-xl p-4 sm:p-5 space-y-3 shadow-lg">
            <h4 className="font-display font-bold text-sm text-zinc-100 flex items-center justify-between border-b border-[#1e3550] pb-2">
              <span className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>Dungeon Master &amp; Admin World Clock Controls</span>
              </span>
              <button
                type="button"
                onClick={openCreateEventModal}
                className="text-xs text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Festival / Event</span>
              </button>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {/* Advance Steps */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold block">
                  Advance Calendar:
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => handleAdvanceDays(1, e)}
                    className="flex-1 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-bold"
                  >
                    +1 Day
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleAdvanceDays(7, e)}
                    className="flex-1 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-amber-200 border border-zinc-700 font-bold"
                  >
                    +7 Days
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleAdvanceDays(30, e)}
                    className="flex-1 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-amber-200 border border-zinc-700 font-bold"
                  >
                    +30 Days
                  </button>
                </div>
              </div>

              {/* Time of Day */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold block">
                  Time of Day:
                </label>
                <select
                  value={wc.timeOfDay || 'Morning'}
                  onChange={(e) => handleSetTimeOfDay(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded p-1.5 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                >
                  {['Dawn', 'Morning', 'Noon', 'Afternoon', 'Dusk', 'Night', 'Midnight'].map(tod => (
                    <option key={tod} value={tod}>{tod}</option>
                  ))}
                </select>
              </div>

              {/* Weather & Climate */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold block">
                    Atmospheric Weather:
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowWeatherModal(true)}
                    className="text-[10px] text-amber-300 hover:text-amber-100 flex items-center gap-1 font-serif underline"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Historical Records</span>
                  </button>
                </div>
                <select
                  value={campaign.weatherOverride?.active ? wc.weather : (wc.weather === 'Auto' ? 'Auto' : wc.weather || 'Auto')}
                  onChange={(e) => handleSetWeather(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded p-1.5 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                >
                  <option value="Auto">🌿 Auto: Dynamic Regional Climate (Live Calendar)</option>
                  {['Clear', 'Sunny', 'Spring Rain', 'Scorching Heat', 'Storm-tide Heavy Rain', 'Thunderstorm', 'Autumn Fog', 'Gentle Snow', 'Blizzard'].map(w => (
                    <option key={w} value={w}>{w} (Admin Manual Override)</option>
                  ))}
                </select>
                <p className="text-[10px] text-zinc-500 italic">
                  Dynamic weather automatically generates realistic temperatures and conditions based on calendar seasons & regional biomes. Admins may manually override anytime.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Regional & Religious Holidays Codex (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#18181b] border border-zinc-800 rounded-xl p-4 space-y-3.5 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-base text-amber-200 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Regional & Religious Codex</span>
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Holy days for the gods, ancient customs, and seasonal festivals
                </p>
              </div>

              <button
                type="button"
                onClick={openCreateEventModal}
                className="p-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shrink-0 flex items-center gap-1 shadow cursor-pointer"
                title="Add Custom Event to Calendar"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add Event</span>
              </button>
            </div>

            {/* Region Filter Chips */}
            <div className="space-y-1.5 border-b border-zinc-800 pb-2">
              <span className="text-[10px] font-mono uppercase text-zinc-400 font-bold block">
                Filter by Runeterra Region:
              </span>
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar text-xs pb-0.5">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'Piltover & Zaun', label: 'Piltover/Zaun' },
                  { id: 'Demacia', label: 'Demacia' },
                  { id: 'Noxus', label: 'Noxus' },
                  { id: 'The Freljord', label: 'Freljord' },
                  { id: 'Ionia', label: 'Ionia' },
                  { id: 'Shurima', label: 'Shurima' },
                  { id: 'Mount Targon', label: 'Targon' },
                  { id: 'Bilgewater', label: 'Bilgewater' },
                  { id: 'Ixtal', label: 'Ixtal' },
                  { id: 'The Shadow Isles', label: 'Shadow Isles' },
                  { id: 'Bandle City', label: 'Bandle City' },
                ].map(rf => (
                  <button
                    key={rf.id}
                    type="button"
                    onClick={() => setRegionFilter(rf.id)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono whitespace-nowrap transition-colors ${
                      regionFilter === rf.id
                        ? 'bg-amber-600 text-white font-bold'
                        : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                    }`}
                  >
                    {rf.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Patron / Tradition Filter Chips */}
            <div className="space-y-1.5 border-b border-zinc-800 pb-2">
              <span className="text-[10px] font-mono uppercase text-zinc-400 font-bold block">
                Filter by Honored Aspect / Spirit:
              </span>
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar text-xs pb-0.5">
                {[
                  { id: 'all', label: 'All Traditions' },
                  { id: 'Solari', label: '☀️ Solari' },
                  { id: 'Lunari', label: '🌙 Lunari' },
                  { id: 'Kindred', label: '🎭 Kindred' },
                  { id: 'Nagakabouros', label: '🐙 Nagakabouros' },
                  { id: 'Ornn', label: '🔨 Ornn' },
                  { id: 'Janna', label: '🌬️ Janna' },
                  { id: 'Spirit', label: '🌸 Spirit Blossom' },
                  { id: 'Ascended', label: '☀️ Ascended' },
                ].map(df => (
                  <button
                    key={df.id}
                    type="button"
                    onClick={() => setDeityFilter(df.id)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono whitespace-nowrap transition-colors ${
                      deityFilter === df.id
                        ? 'bg-purple-700 text-white font-bold'
                        : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                    }`}
                  >
                    {df.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Holidays List */}
            <div className="space-y-3 max-h-[670px] overflow-y-auto pr-1">
              {filteredHolidays.map((holiday) => {
                const monthDef = RUNETERRA_MONTHS.find(m => m.number === holiday.month);
                const isToday = isHolidayActive(wc, holiday);
                const theme = getEventVisualTheme(holiday);

                return (
                  <div
                    key={holiday.id}
                    onClick={() => {
                      setSelectedMonthNumber(holiday.month);
                      setSelectedDayNumber(holiday.day);
                      setAnnouncementHoliday(holiday);
                    }}
                    className={`group relative overflow-hidden p-3.5 rounded-xl border space-y-2 cursor-pointer transition-all hover:scale-[1.01] ${
                      isToday
                        ? 'border-amber-300 bg-amber-950/60 ring-2 ring-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.35)]'
                        : `bg-[#071122]/95 ${theme.borderGlow}`
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {/* Mini-Illustrated Event Thumbnail */}
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-white/20 shrink-0 shadow-md">
                          <img
                            src={theme.thumb}
                            alt={holiday.name}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-black/25 flex items-center justify-center text-xl drop-shadow">
                            {holiday.icon}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <h4 className={`font-display font-bold text-sm truncate ${theme.titleColor}`}>
                            {holiday.name}
                          </h4>
                          <span className="text-[10px] font-mono text-slate-300 block truncate">
                            Day {holiday.day} of {monthDef?.name} &bull; {holiday.region}
                          </span>
                          <span className={`inline-block mt-1 px-1.5 py-0.2 rounded border text-[9px] font-mono font-bold ${theme.tagClass}`}>
                            {theme.tagLabel}
                          </span>
                        </div>
                      </div>

                      {isToday ? (
                        <span className="px-2 py-0.5 rounded bg-amber-400 text-black text-[9px] font-mono font-bold animate-pulse shrink-0">
                          ACTIVE
                        </span>
                      ) : holiday.isCustom ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditCustomEventModal(holiday);
                            }}
                            className="p-1 rounded bg-purple-900/70 hover:bg-purple-800 text-purple-200 border border-purple-500/50 cursor-pointer"
                            title="Edit custom event"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCustomEvent(holiday.id, holiday.name);
                            }}
                            className="p-1 rounded bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-500/50 cursor-pointer"
                            title="Delete custom event"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-[#0c1a30] border border-[#1e3550] text-slate-300 text-[9px] font-mono shrink-0">
                          {holiday.realWorldAnalogue.split('/')[0]}
                        </span>
                      )}
                    </div>

                    {holiday.deityHonored && (
                      <div className="text-[10px] font-mono text-amber-300/95 flex items-center gap-1.5">
                        <Crown className="w-3 h-3 text-amber-400" />
                        <span>Patron: {holiday.deityHonored}</span>
                      </div>
                    )}

                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                      {holiday.shortDesc}
                    </p>

                    <div className="text-[11px] font-mono text-emerald-300 font-medium">
                      ✨ {holiday.festivalPerk}
                    </div>

                    <div className="text-[10px] font-mono text-amber-300/85 pt-1.5 border-t border-white/10 flex items-center justify-between">
                      <span className="truncate">Feast: {holiday.traditionalFood}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleJumpToHoliday(holiday, e);
                        }}
                        className="text-amber-300 hover:text-white underline font-bold shrink-0 ml-1 cursor-pointer"
                        title="Set calendar to this holiday"
                      >
                        Advance to Date &rarr;
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* FESTIVAL ANNOUNCEMENT POP-UP MODAL (Triggered on arrival or on click) */}
      {/* ========================================================================= */}
      {announcementHoliday && (() => {
        const modalTheme = getEventVisualTheme(announcementHoliday);
        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`relative w-full max-w-2xl bg-[#0b1324] border-2 ${modalTheme.borderGlow} rounded-2xl shadow-2xl p-5 sm:p-7 text-zinc-200 space-y-4 my-auto overflow-hidden`}>
            {/* Illustrated Event Header Banner */}
            <div className="relative -mx-5 sm:-mx-7 -mt-5 sm:-mt-7 mb-2 px-5 sm:px-7 py-5 overflow-hidden border-b border-white/15">
              <img
                src={modalTheme.thumb}
                alt={announcementHoliday.name}
                className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center"
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(120deg, rgba(6, 12, 24, 0.9) 0%, rgba(10, 18, 34, 0.68) 55%, rgba(6, 12, 24, 0.88) 100%)',
                }}
              />

              {/* Modal Top Bar */}
              <div className="flex items-start justify-between gap-3 relative z-10">
                <div className="flex items-center gap-3.5">
                  <span className="text-4xl sm:text-5xl drop-shadow">{announcementHoliday.icon}</span>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-amber-400 text-black text-[10px] font-mono font-bold uppercase">
                        Festival Announcement
                      </span>
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${modalTheme.tagClass}`}>
                        {modalTheme.tagLabel}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#091428]/90 text-slate-200 text-[10px] font-mono border border-white/20">
                        Day {announcementHoliday.day} of {RUNETERRA_MONTHS.find(m => m.number === announcementHoliday.month)?.name}
                      </span>
                    </div>
                    <h3 className={`font-display font-bold text-xl sm:text-2xl mt-1 drop-shadow ${modalTheme.titleColor}`}>
                      {announcementHoliday.name}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setAnnouncementHoliday(null)}
                  className="p-1.5 rounded-lg bg-[#091428]/85 hover:bg-[#13294a] text-slate-200 hover:text-white border border-white/20 transition-colors cursor-pointer"
                  title="Close Announcement"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Content Scrollable Area */}
            <div className="space-y-4 max-h-[62vh] overflow-y-auto pr-1 text-xs relative z-10">
              {/* Deity Patron Banner */}
              {announcementHoliday.deityHonored && (
                <div className="p-2.5 rounded-xl bg-gradient-to-r from-purple-950/60 via-amber-950/40 to-purple-950/60 border border-purple-500/40 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-amber-400" />
                    <span className="text-zinc-300">Divine Patron:</span>
                    <strong className="text-amber-200">{announcementHoliday.deityHonored}</strong>
                  </div>
                  <span className="text-[10px] text-zinc-400 font-mono">{announcementHoliday.realWorldAnalogue}</span>
                </div>
              )}

              {/* Lore & Historical Origins */}
              <div className="space-y-1.5 bg-stone-900/70 p-3.5 rounded-xl border border-zinc-800">
                <h4 className="font-display font-bold text-sm text-amber-200 flex items-center gap-1.5">
                  <Scroll className="w-4 h-4 text-amber-400" />
                  <span>Mythological Origin & Historical Lore</span>
                </h4>
                <p className="text-zinc-300 leading-relaxed text-xs">
                  {announcementHoliday.lore}
                </p>
                {announcementHoliday.mythologicalOrigin && (
                  <p className="text-amber-200/80 italic text-[11px] pt-1 border-t border-zinc-800">
                    &ldquo;{announcementHoliday.mythologicalOrigin}&rdquo;
                  </p>
                )}
              </div>

              {/* Cultural Rituals & Traditions */}
              <div className="space-y-1.5 bg-stone-900/70 p-3.5 rounded-xl border border-zinc-800">
                <h4 className="font-display font-bold text-sm text-amber-200 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-400" />
                  <span>Cultural Rituals & Celebrations</span>
                </h4>
                <p className="text-zinc-300 leading-relaxed text-xs">
                  {announcementHoliday.culturalTradition}
                </p>
                {announcementHoliday.ritualsAndCeremonies && announcementHoliday.ritualsAndCeremonies.length > 0 && (
                  <ul className="list-disc list-inside space-y-1 pt-1.5 text-zinc-300 text-[11px]">
                    {announcementHoliday.ritualsAndCeremonies.map((r, idx) => (
                      <li key={idx}><span className="text-zinc-200">{r}</span></li>
                    ))}
                  </ul>
                )}
                {announcementHoliday.ceremonialAttire && (
                  <div className="text-[11px] text-zinc-400 pt-1.5 border-t border-zinc-800">
                    <strong className="text-amber-300">Ceremonial Garb:</strong> {announcementHoliday.ceremonialAttire}
                  </div>
                )}
              </div>

              {/* Traditional Feast & Courses */}
              <div className="space-y-2 bg-stone-900/70 p-3.5 rounded-xl border border-zinc-800">
                <div className="flex items-center justify-between">
                  <h4 className="font-display font-bold text-sm text-amber-200 flex items-center gap-1.5">
                    <Utensils className="w-4 h-4 text-amber-400" />
                    <span>Traditional Festival Feast</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setAnnouncementHoliday(null);
                      setActiveSection('cook');
                    }}
                    className="text-amber-400 hover:text-amber-300 font-mono text-[11px] underline flex items-center gap-1"
                  >
                    <span>Cook at Hearth &rarr;</span>
                  </button>
                </div>
                <p className="text-zinc-300 text-xs">{announcementHoliday.traditionalFood}</p>

                {announcementHoliday.traditionalCourses && announcementHoliday.traditionalCourses.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-mono text-[10px]">
                    {announcementHoliday.traditionalCourses.map((c, idx) => (
                      <div key={idx} className="p-2 rounded bg-zinc-950 border border-zinc-800 text-amber-200/90">
                        {c}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Superstitions & Taboos if present */}
              {announcementHoliday.superstitions && announcementHoliday.superstitions.length > 0 && (
                <div className="space-y-1 bg-stone-900/70 p-3 rounded-xl border border-zinc-800">
                  <h4 className="font-display font-bold text-xs text-amber-300 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                    <span>Regional Omens & Taboos</span>
                  </h4>
                  <ul className="list-disc list-inside space-y-0.5 text-zinc-400 text-[11px]">
                    {announcementHoliday.superstitions.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Temporary Mechanical Party Buff Highlight */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950/60 via-amber-950/40 to-emerald-950/60 border-2 border-emerald-500/80 space-y-2">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-emerald-400" />
                  <h4 className="font-display font-bold text-sm text-emerald-200">
                    Temporary Mechanical Party Blessing
                  </h4>
                </div>
                <p className="text-emerald-100 font-mono text-xs leading-relaxed">
                  {announcementHoliday.festivalPerk}
                </p>
                <p className="text-[11px] text-zinc-400 font-sans">
                  Bestows upon every party member in your roster for the duration of the holiday. Integrates directly into character combat & skill checks!
                </p>
              </div>
            </div>

            {/* Modal Bottom Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-3 border-t border-zinc-800 relative z-10">
              <button
                type="button"
                onClick={() => setAnnouncementHoliday(null)}
                className="w-full sm:w-auto px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs"
              >
                Close & Continue Journey
              </button>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setAnnouncementHoliday(null);
                    setActiveSection('cook');
                  }}
                  className="flex-1 sm:flex-none px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow"
                >
                  <Utensils className="w-4 h-4" />
                  <span>Cook Festival Meal</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    handleClaimFestivalBlessing(announcementHoliday, e);
                    setAnnouncementHoliday(null);
                  }}
                  className="flex-1 sm:flex-none px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg ring-2 ring-emerald-400/50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Claim Party Blessing</span>
                </button>
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* ADMIN CUSTOM EVENT CREATOR MODAL (Allows DMs to add new festivals) */}
      {/* ========================================================================= */}
      {showAddEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-[#141210] border-2 border-purple-500 rounded-2xl shadow-2xl p-5 sm:p-6 text-zinc-200 space-y-4 my-auto overflow-hidden">
            <div className="flex items-center justify-between border-b border-purple-600/40 pb-3">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-purple-400" />
                <h3 className="font-display font-bold text-lg text-purple-100">
                  {editingCustomEventId
                    ? 'Dungeon Master: Edit Calendar Festival / Event'
                    : 'Dungeon Master: Create Calendar Festival / Holy Day'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddEventModal(false);
                  setEditingCustomEventId(null);
                }}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomEvent} className="space-y-3.5 max-h-[68vh] overflow-y-auto pr-1 text-xs">
              {/* Event Name & Emoji Icon */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3 space-y-1">
                  <label className="font-mono text-[10px] uppercase text-zinc-400 font-bold block">
                    Event / Festival Name: *
                  </label>
                  <input
                    type="text"
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. Piltover Progress Gala, Ionian Blossom Vigil"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-zinc-100 focus:border-purple-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-zinc-400 font-bold block">
                    Icon Emblem:
                  </label>
                  <div className="flex gap-1.5 items-center">
                    <input
                      type="text"
                      maxLength={2}
                      value={customIcon}
                      onChange={(e) => setCustomIcon(e.target.value)}
                      className="w-12 text-center text-xl bg-zinc-950 border border-zinc-700 rounded-lg p-1.5 text-zinc-100 focus:border-purple-500 focus:outline-none"
                    />
                    <div className="flex gap-1 flex-wrap">
                      {['🎉', '👑', '⚔️', '🔥', '🎲', '🎶', '⚖️', '⚙️', '🕊️', '🐉', '💀', '🌾', '🌙', '☀️'].map(em => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setCustomIcon(em)}
                          className="text-xs p-1 rounded hover:bg-zinc-800"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Month, Day & Region */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-zinc-400 font-bold block">
                    Month:
                  </label>
                  <select
                    value={customMonth}
                    onChange={(e) => setCustomMonth(Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-zinc-100 focus:border-purple-500 focus:outline-none"
                  >
                    {RUNETERRA_MONTHS.map(m => (
                      <option key={m.number} value={m.number}>
                        Month {m.number}: {m.name} ({m.seasonName})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-zinc-400 font-bold block">
                    Day (1 to 30):
                  </label>
                  <select
                    value={customDay}
                    onChange={(e) => setCustomDay(Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-zinc-100 focus:border-purple-500 focus:outline-none"
                  >
                    {Array.from({ length: 30 }).map((_, i) => (
                      <option key={i + 1} value={i + 1}>
                        Day {i + 1}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-zinc-400 font-bold block">
                    Region:
                  </label>
                  <select
                    value={customRegion}
                    onChange={(e) => setCustomRegion(e.target.value as any)}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-zinc-100 focus:border-purple-500 focus:outline-none"
                  >
                    {[
                      'Continent-wide',
                      'Piltover & Zaun',
                      'Demacia',
                      'Noxus',
                      'The Freljord',
                      'Ionia',
                      'Shurima',
                      'Mount Targon',
                      'Bilgewater',
                      'Ixtal',
                      'The Shadow Isles',
                      'Bandle City',
                    ].map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Aspect / Patron Honored & Real-World Analogue */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-zinc-400 font-bold block">
                    Honored Aspect / Spirit / Tradition:
                  </label>
                  <input
                    type="text"
                    value={customDeity}
                    onChange={(e) => setCustomDeity(e.target.value)}
                    placeholder="e.g. Solari, Lunari, Kindred, Nagakabouros, Ornn, Janna, Spirit Blossom, Civic"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-zinc-100 focus:border-purple-500 focus:outline-none"
                  />
                  <div className="flex gap-1 flex-wrap text-[10px] font-mono">
                    {['Solari', 'Lunari', 'Kindred', 'Nagakabouros', 'Ornn', 'Janna', 'Spirit Blossom', 'Ascended', 'Civic'].map(d => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setCustomDeity(d)}
                        className="px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400 hover:text-white"
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-zinc-400 font-bold block">
                    Real-World / Mythic Analogue:
                  </label>
                  <input
                    type="text"
                    value={customAnalogue}
                    onChange={(e) => setCustomAnalogue(e.target.value)}
                    placeholder="e.g. Renaissance Fair, Solstice, Guild Festival"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-zinc-100 focus:border-purple-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Short Summary */}
              <div className="space-y-1">
                <label className="font-mono text-[10px] uppercase text-zinc-400 font-bold block">
                  Short Description (Announcements):
                </label>
                <input
                  type="text"
                  value={customShortDesc}
                  onChange={(e) => setCustomShortDesc(e.target.value)}
                  placeholder="One sentence summary of the holiday"
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-zinc-100 focus:border-purple-500 focus:outline-none"
                />
              </div>

              {/* Lore & Traditions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-zinc-400 font-bold block">
                    Detailed Mythological Lore:
                  </label>
                  <textarea
                    rows={3}
                    value={customLore}
                    onChange={(e) => setCustomLore(e.target.value)}
                    placeholder="Origin legend, ancient deities involved, history..."
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-zinc-100 focus:border-purple-500 focus:outline-none text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-zinc-400 font-bold block">
                    Cultural Traditions & Customs:
                  </label>
                  <textarea
                    rows={3}
                    value={customTradition}
                    onChange={(e) => setCustomTradition(e.target.value)}
                    placeholder="How citizens celebrate, games, dances, songs..."
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-zinc-100 focus:border-purple-500 focus:outline-none text-xs"
                  />
                </div>
              </div>

              {/* Traditional Foods & Mechanical Party Buff */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-zinc-400 font-bold block">
                    Traditional Feast & Foods:
                  </label>
                  <input
                    type="text"
                    value={customFood}
                    onChange={(e) => setCustomFood(e.target.value)}
                    placeholder="e.g. Spiced Venison Haunch, Honeyed Breads, Stout"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-zinc-100 focus:border-purple-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-zinc-400 font-bold block">
                    Temporary Mechanical Party Buff: *
                  </label>
                  <input
                    type="text"
                    required
                    value={customPerk}
                    onChange={(e) => setCustomPerk(e.target.value)}
                    placeholder="e.g. +12 Temporary HP & Advantage on Strength checks"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-2 text-zinc-100 focus:border-purple-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Extra Rich Details (Optional) */}
              <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2">
                <span className="font-mono text-[10px] uppercase text-zinc-400 font-bold block">
                  Optional Deep Lore Details (One per line):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-400">Specific Rituals & Ceremonies:</label>
                    <textarea
                      rows={2}
                      value={customRituals}
                      onChange={(e) => setCustomRituals(e.target.value)}
                      placeholder="Ring 7 church bells&#10;Release glowing paper lanterns"
                      className="w-full bg-zinc-950 border border-zinc-700 rounded p-1.5 text-xs text-zinc-100"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-400">Regional Superstitions & Taboos:</label>
                    <textarea
                      rows={2}
                      value={customSuperstitions}
                      onChange={(e) => setCustomSuperstitions(e.target.value)}
                      placeholder="Never sweep dust on this night&#10;Pour wine on the doorstep"
                      className="w-full bg-zinc-950 border border-zinc-700 rounded p-1.5 text-xs text-zinc-100"
                    />
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowAddEventModal(false)}
                  className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold flex items-center gap-1.5 shadow-lg"
                >
                  <Plus className="w-4 h-4" />
                  <span>Publish to Calendar</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Historical Weather Records & Climate Console Modal */}
      <WeatherModal 
        isOpen={showWeatherModal} 
        onClose={() => setShowWeatherModal(false)} 
      />
    </div>
  );
};
