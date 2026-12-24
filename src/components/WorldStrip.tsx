import React, { useState } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { RefreshCw, Calendar, CloudSun, Clock, Sparkles, ChevronDown, Thermometer, BookOpen } from 'lucide-react';
import { getSeasonFromClock, SEASONS_DATA, SeasonType } from '../utils/seasonalTheme';
import { advanceCalendarDay, getActiveHolidaysToday, getDayOfWeek } from '../data/calendarData';
import { getEffectiveCurrentWeather, getLocationName, RUNETERRA_MONTH_NAMES } from '../utils/weatherSystem';
import { WeatherModal } from './WeatherModal';

const MONTH_NAMES = RUNETERRA_MONTH_NAMES;

const WEATHER_OPTIONS = [
  'Clear', 'Sunny', 'Spring Rain', 'Scorching Heat', 'Storm-tide Heavy Rain', 
  'Thunderstorm', 'Autumn Fog', 'Gentle Snow', 'Blizzard'
];

export const WorldStrip: React.FC = () => {
  const { campaign, saveCampaign, starterImported, importStarterPack, showToast, triggerBurst, setActiveSection } = useCampaign();
  const wc = campaign.worldClock || { day: 1, month: 4, year: 997, weather: 'Auto', timeOfDay: 'Morning' };
  
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [showSeasonMenu, setShowSeasonMenu] = useState(false);
  const [showWeatherModal, setShowWeatherModal] = useState(false);

  const partyLocId = campaign.partyLocationId || campaign.partyCamp?.locationId || 'piltover';
  const liveWeather = getEffectiveCurrentWeather(wc, partyLocId, campaign.weatherOverride);
  const tempScale = campaign.weatherTempScale || 'F';
  const displayTemp = tempScale === 'F' ? `${liveWeather.tempF}°F` : `${liveWeather.tempC}°C`;

  const monthName = MONTH_NAMES[(wc.month || 1) - 1] || `Month ${wc.month || 1}`;
  const season = getSeasonFromClock(wc.month || 1, liveWeather.condition || wc.weather || 'Clear');
  const activeHolidays = getActiveHolidaysToday(wc, (campaign as any).customHolidays || []);
  const weekday = getDayOfWeek(wc);

  const handleSyncStarter = async (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 12, spread: 50 });
    const msg = await importStarterPack();
    showToast(msg);
  };

  const handleSelectMonth = (mIdx: number) => {
    const updatedClock = { ...wc, month: mIdx + 1 };
    saveCampaign({ worldClock: updatedClock });
    const newSeason = getSeasonFromClock(mIdx + 1, wc.weather);
    showToast(`World Calendar set to ${MONTH_NAMES[mIdx]} (${newSeason.name} Season)`);
  };

  const handleSelectWeather = (w: string) => {
    const updatedClock = { ...wc, weather: w };
    saveCampaign({ worldClock: updatedClock });
    const newSeason = getSeasonFromClock(wc.month, w);
    showToast(`Weather changed to ${w} (${newSeason.name} VFX Active)`);
  };

  const handleNextDay = (e?: React.MouseEvent) => {
    if (e) triggerBurst(e.clientX, e.clientY, { count: 10, spread: 35 });
    const nextWc = advanceCalendarDay(wc, 1);
    saveCampaign({ worldClock: nextWc });
    const newMonth = MONTH_NAMES[(nextWc.month || 1) - 1];
    showToast(`Advanced to Day ${nextWc.day}, ${newMonth} (${getDayOfWeek(nextWc).name})`);
  };

  return (
    <div className="max-w-5xl mx-auto px-2 sm:px-4 mt-3 space-y-2.5">
      {/* Starter Pack Sync Banner */}
      {!bannerDismissed && (
        <div id="starter-banner-wrapper" className="bg-[#18181b] border border-[#27272a] rounded-lg p-2.5 sm:px-4 flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-zinc-300 flex-1 min-w-[180px] text-[11px] sm:text-xs">
            <b className="text-zinc-100 font-semibold">
              {starterImported ? 'Runeterra Compendium Synchronized.' : 'Runeterra Starter Set Ready.'}
            </b>{' '}
            <span className="text-zinc-400 hidden sm:inline">
              {starterImported
                ? 'Ancestries, Classes, Spells, League Items, Contracts, Bestiary, and World Lore are active.'
                : '14 ancestries, 32 classes, 100 spells, 200 weapons, 200 monsters, and Runeterra lore active.'}
            </span>
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              id="starter-sync-btn"
              onClick={handleSyncStarter}
              className="bg-[#27272a] hover:bg-[#3f3f46] text-zinc-100 border border-[#3f3f46] rounded px-2.5 py-1 text-[11px] font-medium flex items-center gap-1.5 transition-colors"
              aria-label="Re-sync Starter Pack dataset"
            >
              <RefreshCw className="w-3 h-3 text-zinc-400" />
              <span>{starterImported ? 'Re-sync' : 'Import Set'}</span>
            </button>

            {starterImported && (
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                className="text-zinc-500 hover:text-zinc-200 text-xs px-1.5 py-1 rounded"
                title="Dismiss Banner"
                aria-label="Dismiss banner"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      )}

      {/* World Calendar & Seasonal Clock Strip */}
      <div id="world-clock-strip" className="relative flex flex-wrap gap-1.5 items-center justify-center text-[11px] font-mono text-zinc-400">
        {/* Dynamic Season Badge */}
        <button
          onClick={() => setShowSeasonMenu(!showSeasonMenu)}
          className="flex items-center gap-1.5 bg-[#18181b] border border-[#27272a] text-zinc-200 px-3 py-1 rounded-md hover:bg-[#27272a] transition-colors cursor-pointer"
          title="Click to change Season or Weather"
          aria-label="Season & Weather Selector"
        >
          <span className="text-sm">{season.icon}</span>
          <span className="font-semibold">{season.name}</span>
          <ChevronDown className="w-3 h-3 text-zinc-500" />
        </button>

        {/* Calendar Day/Month Chip */}
        <div className="flex items-center gap-1.5 bg-[#18181b] border border-[#27272a] hover:border-amber-500/60 px-2.5 py-1 rounded-md transition-colors">
          <button
            onClick={() => setActiveSection('calendar')}
            className="flex items-center gap-1.5 text-zinc-300 hover:text-amber-200"
            title="Open Runeterra Calendar & Festivals"
          >
            <Calendar className="w-3.5 h-3.5 text-amber-400" />
            <span>{monthName} {wc.day || 1}, Yr {wc.year || 1}</span>
            <span className="text-[10px] text-zinc-500 font-sans">({weekday.name.slice(0, 3)})</span>
          </button>
          <button
            onClick={(e) => handleNextDay(e)}
            className="ml-1 text-[10px] text-zinc-300 hover:text-white bg-[#27272a] hover:bg-[#3f3f46] px-1.5 py-0.5 rounded border border-[#3f3f46] transition-colors"
            title="Advance 1 Day in Calendar"
          >
            +1 Day
          </button>
        </div>

        {/* Active Festival Banner Pill if today is a Holiday */}
        {activeHolidays.length > 0 && (
          <button
            onClick={() => setActiveSection('calendar')}
            className="flex items-center gap-1.5 bg-gradient-to-r from-amber-950/80 to-orange-950/80 border border-amber-500/80 text-amber-200 px-2.5 py-1 rounded-md hover:scale-105 transition-transform animate-pulse shadow-sm"
            title={`Active Festival: ${activeHolidays[0].name} - Click to view in Calendar`}
          >
            <span>{activeHolidays[0].icon}</span>
            <span className="font-bold font-display text-[11px] truncate max-w-[160px] sm:max-w-none">
              {activeHolidays[0].name}
            </span>
          </button>
        )}

        {/* Time of Day Chip */}
        <div className="flex items-center gap-1.5 bg-[#18181b] border border-[#27272a] px-2.5 py-1 rounded-md">
          <Clock className="w-3.5 h-3.5 text-zinc-400" />
          <span>{wc.timeOfDay || 'Morning'}</span>
        </div>

        {/* Live Weather & Temperature Chip */}
        <button
          onClick={() => setShowWeatherModal(true)}
          className="flex items-center gap-1.5 bg-[#18181b] hover:bg-[#27272a] border border-[#27272a] hover:border-amber-500/60 px-2.5 py-1 rounded-md transition-colors cursor-pointer group"
          title={`Current Camp Weather: ${liveWeather.condition} (${displayTemp}) at ${getLocationName(partyLocId)} - Click for Historical Records & Climate Console`}
        >
          <span className="text-sm">{liveWeather.icon}</span>
          <span className="font-semibold text-zinc-200 group-hover:text-amber-200 truncate max-w-[140px] sm:max-w-none">
            {liveWeather.condition}
          </span>
          <span className={`font-mono text-[10px] font-bold px-1.5 py-0.2 rounded ${
            liveWeather.tempF <= 32 
              ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-500/40' 
              : liveWeather.tempF >= 100 
              ? 'bg-orange-950/80 text-orange-300 border border-orange-500/40' 
              : 'bg-stone-800 text-amber-300'
          }`}>
            {displayTemp}
          </span>
          {liveWeather.isManualOverride && (
            <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" title="Admin Weather Override Active" />
          )}
        </button>

        {/* Quick Season & Weather Popover Selector */}
        {showSeasonMenu && (
          <div className="absolute top-full mt-2 z-40 bg-[#18181b] border border-[#27272a] rounded-lg p-3 sm:p-4 max-w-lg w-full shadow-xl text-left space-y-3 animate-fade-in">
            <div className="flex justify-between items-center border-b border-[#27272a] pb-2">
              <span className="font-semibold text-sm text-zinc-100 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-zinc-400" />
                Select World Clock Season & Weather
              </span>
              <button
                onClick={() => setShowSeasonMenu(false)}
                className="text-xs text-zinc-500 hover:text-zinc-200"
              >
                ✕
              </button>
            </div>

            <p className="text-[11px] text-[var(--parchment-dim)] leading-relaxed">
              Runeterra&apos;s UI theme and ambient background VFX automatically adapt live to match the world clock season and dynamic regional climate!
            </p>

            {/* Months Selector */}
            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--gold)]">Select Month (Season Theme):</span>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1">
                {MONTH_NAMES.map((mName, idx) => {
                  const mSeason = getSeasonFromClock(idx + 1, 'Clear');
                  const isCurrent = (wc.month || 1) === (idx + 1);
                  return (
                    <button
                      key={mName}
                      onClick={() => handleSelectMonth(idx)}
                      className={`text-[10px] p-1.5 rounded border text-left flex items-center justify-between transition-colors ${
                        isCurrent
                          ? 'bg-[var(--gold)] text-[var(--ink)] font-bold border-[var(--gold-bright)]'
                          : 'bg-[var(--bg-elev)] text-[var(--parchment)] border-[var(--line)] hover:border-[var(--gold)]'
                      }`}
                    >
                      <span className="truncate">{mName}</span>
                      <span className="ml-1 text-[11px]">{mSeason.icon}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Weather Selector */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--gold)]">Set Weather (Admin Overrides):</span>
                <button
                  type="button"
                  onClick={() => {
                    setShowSeasonMenu(false);
                    setShowWeatherModal(true);
                  }}
                  className="text-[10px] text-amber-300 hover:text-amber-100 flex items-center gap-1 font-serif underline"
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Historical Records & Climate</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => {
                    saveCampaign({ weatherOverride: undefined, worldClock: { ...wc, weather: 'Auto' } });
                    showToast('✨ Reverted to Auto Dynamic Regional Climate');
                  }}
                  className={`text-[10px] px-2 py-1 rounded border transition-colors ${
                    !campaign.weatherOverride?.active && (wc.weather === 'Auto' || !wc.weather || wc.weather === 'Clear')
                      ? 'bg-emerald-600 text-white font-bold border-emerald-400'
                      : 'bg-[var(--bg-elev)] text-emerald-400 border-[var(--line)] hover:border-emerald-400'
                  }`}
                >
                  🌿 Auto Climate
                </button>
                {WEATHER_OPTIONS.map((wOpt) => (
                  <button
                    key={wOpt}
                    onClick={() => handleSelectWeather(wOpt)}
                    className={`text-[10px] px-2 py-1 rounded border transition-colors ${
                      wc.weather === wOpt
                        ? 'bg-[var(--gold-bright)] text-[var(--ink)] font-bold border-white'
                        : 'bg-[var(--bg-elev)] text-[var(--parchment-dim)] border-[var(--line)] hover:text-[var(--parchment)] hover:border-[var(--gold)]'
                    }`}
                  >
                    {wOpt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Historical Weather Records & Climate Console Modal */}
      <WeatherModal 
        isOpen={showWeatherModal} 
        onClose={() => setShowWeatherModal(false)} 
      />
    </div>
  );
};
