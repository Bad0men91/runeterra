import React, { useState, useMemo } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { 
  X, CloudSun, Thermometer, Wind, Droplets, Compass, 
  AlertTriangle, Shield, Sparkles, BookOpen, Flame, 
  RotateCcw, Sliders, Check, Search, Calendar, ChevronRight
} from 'lucide-react';
import { 
  getEffectiveCurrentWeather, 
  getRollingYearHistoricalRecords, 
  getRollingYearExtremes, 
  REGIONAL_CLIMATES, 
  RUNETERRA_MONTH_NAMES,
  getRegionForLocation,
  getLocationName
} from '../utils/weatherSystem';
import { MAP_LOCATIONS } from '../data/worldMapData';
import { WeatherRecord, RegionalClimateProfile } from '../types';

interface WeatherModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WeatherModal: React.FC<WeatherModalProps> = ({ isOpen, onClose }) => {
  const { campaign, saveCampaign, dmUnlocked, showToast, triggerBurst } = useCampaign();
  const wc = campaign.worldClock || { day: 1, month: 4, year: 997, weather: 'Auto', timeOfDay: 'Morning' };
  const partyLocId = campaign.partyLocationId || campaign.partyCamp?.locationId || 'piltover';
  const partyLocation = MAP_LOCATIONS.find(l => l.id === partyLocId) || MAP_LOCATIONS[0];
  
  const [activeTab, setActiveTab] = useState<'current' | 'history' | 'biomes' | 'extremes' | 'admin'>('current');
  const [selectedRegionId, setSelectedRegionId] = useState<string>('all');
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<string>('all');
  const [extremesOnly, setExtremesOnly] = useState<boolean>(false);
  const [historySearchTerm, setHistorySearchTerm] = useState<string>('');

  // Admin Override Form State
  const [overrideWeather, setOverrideWeather] = useState<string>(campaign.weatherOverride?.weather || wc.weather || 'Clear Skies');
  const [overrideTempF, setOverrideTempF] = useState<number>(campaign.weatherOverride?.tempF ?? 70);
  const [overrideRegion, setOverrideRegion] = useState<string>(campaign.weatherOverride?.regionId || 'all');
  const [overrideNote, setOverrideNote] = useState<string>(campaign.weatherOverride?.note || '');

  const tempScale = campaign.weatherTempScale || 'F';
  const currentWeather = getEffectiveCurrentWeather(wc, partyLocId, campaign.weatherOverride);
  const partyRegion = getRegionForLocation(partyLocId);
  const partyClimate = REGIONAL_CLIMATES[partyRegion] || REGIONAL_CLIMATES.piltover_zaun;

  // 1-Year Rolling Historical Records (360 days)
  const historicalRecords = useMemo(() => {
    return getRollingYearHistoricalRecords(wc, selectedRegionId, 90, 0);
  }, [wc, selectedRegionId]);

  // Rolling 1-Year Extremes
  const extremes = useMemo(() => {
    return getRollingYearExtremes(wc);
  }, [wc]);

  if (!isOpen) return null;

  const toggleTempScale = () => {
    const next = tempScale === 'F' ? 'C' : 'F';
    saveCampaign({ weatherTempScale: next });
    showToast(`Temperature scale switched to °${next}`);
  };

  const handleApplyOverride = (e: React.FormEvent) => {
    e.preventDefault();
    const newOverride = {
      active: true,
      weather: overrideWeather,
      tempF: Number(overrideTempF),
      regionId: overrideRegion,
      note: overrideNote.trim() || undefined,
      setAtDate: `Day ${wc.day}, Month ${wc.month}, Year ${wc.year}`,
    };

    saveCampaign({
      weatherOverride: newOverride,
      worldClock: {
        ...wc,
        weather: overrideWeather,
        tempF: Number(overrideTempF),
      },
    });

    showToast(`⚔️ Admin Weather Override applied: ${overrideWeather} (${overrideTempF}°F)`);
    setActiveTab('current');
  };

  const handleClearOverride = () => {
    saveCampaign({
      weatherOverride: undefined,
      worldClock: {
        ...wc,
        weather: 'Auto',
      },
    });
    showToast('✨ Reset to Dynamic Calendar Climate! System now automatically generates realistic regional weather.');
    setActiveTab('current');
  };

  // Filtered Historical Records
  const filteredRecords = historicalRecords.filter(r => {
    if (selectedRegionId !== 'all' && r.regionId !== selectedRegionId) return false;
    if (selectedMonthFilter !== 'all' && String(r.month) !== selectedMonthFilter) return false;
    if (extremesOnly && !r.isExtreme) return false;
    if (historySearchTerm.trim()) {
      const term = historySearchTerm.toLowerCase();
      const matchCondition = r.condition.toLowerCase().includes(term);
      const matchDate = r.dateString.toLowerCase().includes(term);
      const matchRegion = r.regionName.toLowerCase().includes(term);
      const matchHazard = (r.survivalHazard || '').toLowerCase().includes(term);
      return matchCondition || matchDate || matchRegion || matchHazard;
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div 
        className="bg-[#121214] border border-[#27272a] rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#27272a] bg-[#18181b]/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <CloudSun className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg sm:text-xl text-[var(--gold-bright)] flex items-center gap-2">
                <span>Runeterra Climate &amp; Historical Weather Records</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-800 text-stone-300 border border-stone-700 font-mono">
                  Rolling 1-Year Log (360 Days)
                </span>
              </h2>
              <p className="text-xs text-[var(--parchment-dim)]">
                Live atmospheric conditions, distinct regional biomes, and 1-year historical weather archives
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTempScale}
              className="text-xs px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 font-mono font-bold transition-colors"
              title="Toggle Fahrenheit / Celsius"
            >
              Scale: °{tempScale}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-stone-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-5 pt-3 border-b border-[#27272a] bg-[#18181b]/40 overflow-x-auto text-xs font-serif font-bold">
          <button
            onClick={() => setActiveTab('current')}
            className={`px-3.5 py-2 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'current'
                ? 'border-amber-400 text-amber-300 font-bold'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Thermometer className="w-3.5 h-3.5" />
            <span>Live Camping Weather</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`px-3.5 py-2 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'history'
                ? 'border-amber-400 text-amber-300 font-bold'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Historical Records (1-Year)</span>
          </button>

          <button
            onClick={() => setActiveTab('biomes')}
            className={`px-3.5 py-2 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'biomes'
                ? 'border-amber-400 text-amber-300 font-bold'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Regional Climates</span>
          </button>

          <button
            onClick={() => setActiveTab('extremes')}
            className={`px-3.5 py-2 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'extremes'
                ? 'border-amber-400 text-amber-300 font-bold'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Annual Extremes Hall</span>
          </button>

          <button
            onClick={() => setActiveTab('admin')}
            className={`px-3.5 py-2 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'admin'
                ? 'border-purple-400 text-purple-300 font-bold'
                : 'border-transparent text-stone-400 hover:text-purple-300'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Admin Weather Override</span>
            {campaign.weatherOverride?.active && (
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
            )}
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* TAB 1: LIVE CAMPING WEATHER */}
          {activeTab === 'current' && (
            <div className="space-y-5 animate-fade-in">
              {/* Primary Camp Hero Card */}
              <div className="relative overflow-hidden rounded-2xl border border-stone-700 bg-gradient-to-br from-[#1a1714] via-[#121214] to-black p-5 shadow-xl">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 font-serif">
                        <Flame className="w-3 h-3 text-amber-400 animate-pulse" />
                        <span>Active Encampment: {partyLocation.name}</span>
                      </span>
                      <span className="text-xs text-stone-400">
                        {partyClimate.regionName}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-4xl">{currentWeather.icon}</span>
                      <div>
                        <h3 className="font-display font-bold text-2xl text-[var(--gold-bright)]">
                          {currentWeather.condition}
                        </h3>
                        <p className="text-xs text-stone-400">
                          {currentWeather.dateString} &bull; {wc.timeOfDay || 'Morning'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="font-mono font-bold text-3xl sm:text-4xl text-amber-300">
                        {tempScale === 'F' ? `${currentWeather.tempF}°F` : `${currentWeather.tempC}°C`}
                      </div>
                      <div className="text-[11px] text-stone-400">
                        {tempScale === 'F' ? `(${currentWeather.tempC}°C)` : `(${currentWeather.tempF}°F)`}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Micro-Metrics Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5 pt-4 border-t border-stone-800 text-xs">
                  <div className="bg-stone-900/70 border border-stone-800 p-2.5 rounded-lg">
                    <span className="text-[10px] text-stone-500 uppercase block font-semibold">Wind & Direction</span>
                    <span className="font-mono font-bold text-stone-200 flex items-center gap-1 mt-0.5">
                      <Wind className="w-3.5 h-3.5 text-sky-400" />
                      {currentWeather.windMph} mph {currentWeather.windDirection}
                    </span>
                  </div>

                  <div className="bg-stone-900/70 border border-stone-800 p-2.5 rounded-lg">
                    <span className="text-[10px] text-stone-500 uppercase block font-semibold">Atmosphere Humidity</span>
                    <span className="font-mono font-bold text-stone-200 flex items-center gap-1 mt-0.5">
                      <Droplets className="w-3.5 h-3.5 text-blue-400" />
                      {currentWeather.humidity}%
                    </span>
                  </div>

                  <div className="bg-stone-900/70 border border-stone-800 p-2.5 rounded-lg">
                    <span className="text-[10px] text-stone-500 uppercase block font-semibold">Precipitation</span>
                    <span className="font-mono font-bold text-stone-200 flex items-center gap-1 mt-0.5">
                      <CloudSun className="w-3.5 h-3.5 text-amber-400" />
                      {currentWeather.precipitation}
                    </span>
                  </div>

                  <div className="bg-stone-900/70 border border-stone-800 p-2.5 rounded-lg">
                    <span className="text-[10px] text-stone-500 uppercase block font-semibold">Climate Biome</span>
                    <span className="font-serif font-bold text-stone-200 truncate block mt-0.5">
                      {partyClimate.biomeName.split('&')[0]}
                    </span>
                  </div>
                </div>

                {/* Survival & Hazard Notice */}
                {currentWeather.survivalHazard && (
                  <div className="mt-4 p-3 rounded-xl bg-amber-950/40 border border-amber-600/40 flex items-start gap-2.5 text-xs text-amber-200/90 leading-relaxed">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-amber-300 font-serif">Wilderness Camping Survival Guideline: </strong>
                      <span>{currentWeather.survivalHazard}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Regional Forecasts Matrix */}
              <div className="space-y-2">
                <h4 className="font-serif font-bold text-sm text-[var(--gold)] flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-amber-400" />
                  <span>Simultaneous Realm Forecasts Today Across All Biomes</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {Object.values(REGIONAL_CLIMATES).map(c => {
                    const regWeather = getEffectiveCurrentWeather(wc, undefined, undefined);
                    // generate regional specific weather for comparison
                    const specific = getRollingYearHistoricalRecords(wc, c.regionId, 1, 0)[0] || regWeather;
                    const isPartyHere = c.regionId === partyRegion;
                    const temp = tempScale === 'F' ? `${specific.tempF}°F` : `${specific.tempC}°C`;

                    return (
                      <div 
                        key={c.regionId}
                        className={`p-3 rounded-xl border transition-all ${
                          isPartyHere 
                            ? 'bg-amber-950/20 border-amber-500/50 shadow-md ring-1 ring-amber-500/30' 
                            : 'bg-stone-900/50 border-stone-800 hover:border-stone-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-serif font-bold text-xs text-zinc-200 flex items-center gap-1">
                            {c.regionName.split('(')[0]}
                            {isPartyHere && (
                              <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500 text-stone-950 font-sans font-bold">
                                CAMP
                              </span>
                            )}
                          </span>
                          <span className="font-mono font-bold text-xs text-amber-300">{temp}</span>
                        </div>
                        <div className="text-[11px] text-stone-400 flex items-center gap-1.5">
                          <span>{specific.icon}</span>
                          <span className="truncate">{specific.condition}</span>
                        </div>
                        <p className="text-[10px] text-stone-500 mt-1 italic truncate">
                          {c.biomeName}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HISTORICAL WEATHER RECORDS (ROLLING 1-YEAR FIFO LOG) */}
          {activeTab === 'history' && (
            <div className="space-y-4 animate-fade-in">
              {/* Rolling 1-Year FIFO Notice */}
              <div className="p-3.5 rounded-xl bg-stone-900/80 border border-stone-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="font-serif font-bold text-amber-300 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    <span>Rolling 1-Year Calendar Log (FIFO Architecture)</span>
                  </div>
                  <p className="text-stone-400 text-[11px]">
                    Stores exactly 360 in-game calendar days. As time advances, observations older than 1 year are automatically purged.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-stone-950 text-stone-300 font-mono text-[11px] border border-stone-800">
                    Window: Day {wc.day}, {RUNETERRA_MONTH_NAMES[(wc.month || 1) - 1]} &bull; Year {wc.year}
                  </span>
                </div>
              </div>

              {/* Filters Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 bg-stone-950/60 p-3 rounded-xl border border-stone-800">
                {/* Search input */}
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={historySearchTerm}
                    onChange={(e) => setHistorySearchTerm(e.target.value)}
                    placeholder="Search weather condition, date, hazard..."
                    className="w-full bg-stone-900 border border-stone-700 text-stone-200 pl-8 pr-3 py-1.5 rounded-lg text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Region selector */}
                <select
                  value={selectedRegionId}
                  onChange={(e) => setSelectedRegionId(e.target.value)}
                  className="bg-stone-900 border border-stone-700 text-stone-200 px-3 py-1.5 rounded-lg text-xs focus:outline-none focus:border-amber-500 font-serif"
                >
                  <option value="all">All Runeterra Regions</option>
                  {Object.values(REGIONAL_CLIMATES).map((c) => (
                    <option key={c.regionId} value={c.regionId}>
                      {c.regionName} ({c.climateCategory})
                    </option>
                  ))}
                </select>

                {/* Month selector */}
                <select
                  value={selectedMonthFilter}
                  onChange={(e) => setSelectedMonthFilter(e.target.value)}
                  className="bg-stone-900 border border-stone-700 text-stone-200 px-3 py-1.5 rounded-lg text-xs focus:outline-none focus:border-amber-500 font-serif"
                >
                  <option value="all">All 12 Months</option>
                  {RUNETERRA_MONTH_NAMES.map((name, idx) => (
                    <option key={name} value={String(idx + 1)}>
                      Month {idx + 1}: {name}
                    </option>
                  ))}
                </select>

                {/* Extremes toggle */}
                <button
                  type="button"
                  onClick={() => setExtremesOnly(!extremesOnly)}
                  className={`px-3 py-1.5 rounded-lg text-xs border font-serif flex items-center gap-1.5 transition-colors ${
                    extremesOnly
                      ? 'bg-red-950/80 text-red-300 border-red-500 font-bold'
                      : 'bg-stone-900 text-stone-400 border-stone-700 hover:text-stone-200'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3 text-amber-400" />
                  <span>Extreme Weather Only</span>
                </button>
              </div>

              {/* Records List / Table */}
              <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                {filteredRecords.length === 0 ? (
                  <div className="p-8 text-center text-stone-500 border border-dashed border-stone-800 rounded-xl">
                    No historical weather records match the selected filters.
                  </div>
                ) : (
                  filteredRecords.map((rec) => {
                    const temp = tempScale === 'F' ? `${rec.tempF}°F` : `${rec.tempC}°C`;
                    return (
                      <div
                        key={rec.id}
                        className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-all ${
                          rec.isExtreme
                            ? 'bg-red-950/20 border-red-500/40'
                            : 'bg-stone-900/40 border-stone-800/80 hover:border-stone-700'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span className="text-2xl shrink-0 p-1 bg-stone-950/60 rounded-lg border border-stone-800">
                            {rec.icon}
                          </span>
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-serif font-bold text-xs text-zinc-100">
                                {rec.dateString}
                              </span>
                              <span className="text-[10px] text-stone-400">
                                &bull; {rec.regionName}
                              </span>
                              {rec.isExtreme && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-red-900/80 text-red-200 border border-red-500/50 uppercase font-bold font-mono">
                                  EXTREME
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-amber-300 font-semibold">
                              {rec.condition}
                            </div>
                            {rec.survivalHazard && (
                              <p className="text-[11px] text-stone-400 leading-snug">
                                {rec.survivalHazard}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 self-end sm:self-auto text-xs shrink-0">
                          <span className="font-mono font-bold text-sm text-amber-400">
                            {temp}
                          </span>
                          <div className="text-right text-[11px] text-stone-400 space-y-0.5">
                            <div>{rec.windMph} mph {rec.windDirection}</div>
                            <div>{rec.precipitation} precip</div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 3: REGIONAL CLIMATES & BIOME RULES */}
          {activeTab === 'biomes' && (
            <div className="space-y-5 animate-fade-in">
              <div className="p-3.5 rounded-xl bg-stone-900/80 border border-stone-800 text-xs text-stone-300 space-y-1">
                <span className="font-serif font-bold text-amber-300 text-sm block">
                  Runeterra Climate Constitution &amp; Biome Rules
                </span>
                <p className="text-stone-400 leading-relaxed">
                  Every Runeterra territory obeys strict geographical and meteorological rules calibrated to the Runeterra Calendar Reckoning.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.values(REGIONAL_CLIMATES).map((profile) => (
                  <div
                    key={profile.regionId}
                    className="p-4 rounded-xl border border-stone-800 bg-[#161619] space-y-3 shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-stone-800 pb-2">
                      <div>
                        <h4 className="font-display font-bold text-base text-[var(--gold-bright)]">
                          {profile.regionName}
                        </h4>
                        <span className="text-[11px] text-amber-400/90 font-serif font-semibold">
                          Biome: {profile.biomeName}
                        </span>
                      </div>
                      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-stone-900 text-stone-300 border border-stone-700">
                        {profile.climateCategory}
                      </span>
                    </div>

                    <p className="text-xs text-stone-300 leading-relaxed">
                      {profile.description}
                    </p>

                    {/* Seasonal Temperature Rules */}
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-amber-400/80 block font-serif">
                        Seasonal Temperature Guidelines:
                      </span>
                      <div className="space-y-1 text-[11px]">
                        <div className="flex items-start justify-between gap-2 bg-stone-950/60 p-1.5 rounded">
                          <span className="font-serif font-bold text-cyan-300">Winter (11, 12, 1, 2):</span>
                          <span className="text-stone-400 text-right">{profile.temperatureRules.winter.summary}</span>
                        </div>
                        <div className="flex items-start justify-between gap-2 bg-stone-950/60 p-1.5 rounded">
                          <span className="font-serif font-bold text-emerald-300">Spring (3, 4):</span>
                          <span className="text-stone-400 text-right">{profile.temperatureRules.spring.summary}</span>
                        </div>
                        <div className="flex items-start justify-between gap-2 bg-stone-950/60 p-1.5 rounded">
                          <span className="font-serif font-bold text-amber-300">Summer (5, 6):</span>
                          <span className="text-stone-400 text-right">{profile.temperatureRules.summer.summary}</span>
                        </div>
                        <div className="flex items-start justify-between gap-2 bg-stone-950/60 p-1.5 rounded">
                          <span className="font-serif font-bold text-sky-300">Storm-tide (7):</span>
                          <span className="text-stone-400 text-right">{profile.temperatureRules.storm.summary}</span>
                        </div>
                        <div className="flex items-start justify-between gap-2 bg-stone-950/60 p-1.5 rounded">
                          <span className="font-serif font-bold text-orange-300">Autumn (8, 9, 10):</span>
                          <span className="text-stone-400 text-right">{profile.temperatureRules.autumn.summary}</span>
                        </div>
                      </div>
                    </div>

                    {/* Survival Advice */}
                    <div className="pt-2 border-t border-stone-800 text-[11px] text-amber-200/90 flex items-start gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>{profile.survivalAdvice}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: ANNUAL EXTREMES HALL */}
          {activeTab === 'extremes' && (
            <div className="space-y-5 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Max High Card */}
                <div className="p-4 rounded-xl border border-orange-500/50 bg-gradient-to-br from-orange-950/40 to-stone-900 space-y-2 shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-orange-400 font-mono">
                      All-Time 1-Year High
                    </span>
                    <span className="text-2xl">🔥</span>
                  </div>
                  <div className="font-mono font-bold text-3xl text-orange-300">
                    {tempScale === 'F' ? `${extremes.allTimeHigh.tempF}°F` : `${extremes.allTimeHigh.tempC}°C`}
                  </div>
                  <div className="space-y-0.5 text-xs">
                    <div className="font-serif font-bold text-stone-200">{extremes.allTimeHigh.regionName}</div>
                    <div className="text-[11px] text-stone-400">{extremes.allTimeHigh.dateString}</div>
                    <div className="text-[11px] text-orange-300 italic">{extremes.allTimeHigh.condition}</div>
                  </div>
                </div>

                {/* Min Low Card */}
                <div className="p-4 rounded-xl border border-cyan-500/50 bg-gradient-to-br from-cyan-950/40 to-stone-900 space-y-2 shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-cyan-400 font-mono">
                      All-Time 1-Year Low
                    </span>
                    <span className="text-2xl">❄️</span>
                  </div>
                  <div className="font-mono font-bold text-3xl text-cyan-300">
                    {tempScale === 'F' ? `${extremes.allTimeLow.tempF}°F` : `${extremes.allTimeLow.tempC}°C`}
                  </div>
                  <div className="space-y-0.5 text-xs">
                    <div className="font-serif font-bold text-stone-200">{extremes.allTimeLow.regionName}</div>
                    <div className="text-[11px] text-stone-400">{extremes.allTimeLow.dateString}</div>
                    <div className="text-[11px] text-cyan-300 italic">{extremes.allTimeLow.condition}</div>
                  </div>
                </div>

                {/* Most Violent Storm */}
                <div className="p-4 rounded-xl border border-sky-500/50 bg-gradient-to-br from-sky-950/40 to-stone-900 space-y-2 shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-sky-400 font-mono">
                      Most Violent Storm
                    </span>
                    <span className="text-2xl">⚡</span>
                  </div>
                  <div className="font-mono font-bold text-3xl text-sky-300">
                    {extremes.mostViolentStorm.windMph} mph
                  </div>
                  <div className="space-y-0.5 text-xs">
                    <div className="font-serif font-bold text-stone-200">{extremes.mostViolentStorm.regionName}</div>
                    <div className="text-[11px] text-stone-400">{extremes.mostViolentStorm.dateString}</div>
                    <div className="text-[11px] text-sky-300 italic">{extremes.mostViolentStorm.condition}</div>
                  </div>
                </div>
              </div>

              {/* Regional Extremes Breakdown Table */}
              <div className="p-4 rounded-xl border border-stone-800 bg-stone-900/60 space-y-3">
                <h4 className="font-serif font-bold text-sm text-[var(--gold)]">
                  Regional Extreme Ranges Across the 360-Day Rolling Year
                </h4>

                <div className="space-y-2 text-xs">
                  {Object.entries(extremes.regionalExtremes).map(([rId, data]) => {
                    const profile = REGIONAL_CLIMATES[rId];
                    if (!profile) return null;
                    const maxDisplay = tempScale === 'F' ? `${data.maxF}°F` : `${Math.round(((data.maxF - 32) * 5) / 9)}°C`;
                    const minDisplay = tempScale === 'F' ? `${data.minF}°F` : `${Math.round(((data.minF - 32) * 5) / 9)}°C`;

                    return (
                      <div 
                        key={rId}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-stone-950/60 border border-stone-800"
                      >
                        <div className="space-y-0.5">
                          <span className="font-serif font-bold text-stone-200 block">
                            {profile.regionName}
                          </span>
                          <span className="text-[10px] text-stone-400">
                            {profile.biomeName}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 font-mono text-xs">
                          <span className="text-cyan-400">Min: {minDisplay}</span>
                          <span className="text-stone-600">&bull;</span>
                          <span className="text-orange-400">Max: {maxDisplay}</span>
                          <span className="text-stone-600">&bull;</span>
                          <span className="text-red-400 text-[10px]">
                            {data.extremeCount} Extreme Days
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ADMIN WEATHER OVERRIDE (RETAINS FULL ADMIN MANUAL OVERRIDE CONTROL) */}
          {activeTab === 'admin' && (
            <div className="space-y-4 animate-fade-in">
              <div className="p-4 rounded-xl bg-purple-950/30 border border-purple-500/50 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-display font-bold text-base text-purple-200 flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-purple-400" />
                    <span>Dungeon Master / Admin Atmospheric Weather Override</span>
                  </h4>
                  {campaign.weatherOverride?.active && (
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-500 text-stone-950 text-xs font-bold uppercase">
                      Override Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-purple-300/80 leading-relaxed">
                  Admins can manually override the weather and temperature for any region or continent-wide. The override will immediately update player camping conditions, visual particle effects, and tavern/travel hazard notes.
                </p>
              </div>

              <form onSubmit={handleApplyOverride} className="space-y-4 bg-stone-900/60 p-4 rounded-xl border border-stone-800">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Weather Condition */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-300 font-serif">
                      Weather Condition:
                    </label>
                    <input
                      type="text"
                      value={overrideWeather}
                      onChange={(e) => setOverrideWeather(e.target.value)}
                      placeholder="e.g. Blinding Blizzard, Scorching Heatwave, Acid Rain..."
                      className="w-full bg-stone-950 border border-stone-700 text-stone-100 px-3 py-2 rounded-lg text-xs focus:outline-none focus:border-purple-400 font-serif"
                      required
                    />
                  </div>

                  {/* Temperature */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-300 font-serif">
                      Temperature (°F):
                    </label>
                    <input
                      type="number"
                      value={overrideTempF}
                      onChange={(e) => setOverrideTempF(Number(e.target.value))}
                      className="w-full bg-stone-950 border border-stone-700 text-stone-100 px-3 py-2 rounded-lg text-xs focus:outline-none focus:border-purple-400 font-mono"
                      required
                    />
                  </div>

                  {/* Target Region */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-300 font-serif">
                      Apply Override To:
                    </label>
                    <select
                      value={overrideRegion}
                      onChange={(e) => setOverrideRegion(e.target.value)}
                      className="w-full bg-stone-950 border border-stone-700 text-stone-100 px-3 py-2 rounded-lg text-xs focus:outline-none focus:border-purple-400 font-serif"
                    >
                      <option value="all">Global (All Regions of Runeterra)</option>
                      {Object.values(REGIONAL_CLIMATES).map((c) => (
                        <option key={c.regionId} value={c.regionId}>
                          {c.regionName} ({c.biomeName})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* DM Hazard Note */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-300 font-serif">
                      Hazard / Survival Effect:
                    </label>
                    <input
                      type="text"
                      value={overrideNote}
                      onChange={(e) => setOverrideNote(e.target.value)}
                      placeholder="e.g. DC 12 Con save against frostbite or gain Exhaustion"
                      className="w-full bg-stone-950 border border-stone-700 text-stone-100 px-3 py-2 rounded-lg text-xs focus:outline-none focus:border-purple-400"
                    />
                  </div>
                </div>

                {/* Preset Fast Actions */}
                <div className="space-y-1 pt-2">
                  <span className="text-[11px] text-stone-400 font-semibold font-serif">
                    Quick Preset Incidents:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { name: 'Freljordian True-Ice Blizzard (-25°F)', weather: 'Severe True-Ice Whiteout', temp: -25, hazard: 'DC 14 Con save every hour against frostbite' },
                      { name: 'Shuriman Sun-Disc Surge (118°F)', weather: 'Blistering Shuriman Solar Surge', temp: 118, hazard: 'Requires 3x water rations; desert travel halted at noon' },
                      { name: 'Black Mist Harrowing Fog (44°F)', weather: 'Spectral Black Mist Harrowing', temp: 44, hazard: 'Low visibility; undead & Mistwraiths gain advantage on Stealth' },
                      { name: 'Zaun Gray Chem-Inversion (62°F)', weather: 'Dense Zaun Gray Smog Wall', temp: 62, hazard: 'Respirators required in lower Lanes; DC 12 Con save vs poison' },
                      { name: 'Progress Day Clear Skies (74°F)', weather: 'Radiant Piltover Sea Breeze', temp: 74, hazard: 'Ideal airship & caravan conditions. Travel speed +5 ft' },
                    ].map(p => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => {
                          setOverrideWeather(p.weather);
                          setOverrideTempF(p.temp);
                          setOverrideNote(p.hazard);
                        }}
                        className="text-[10px] px-2.5 py-1 rounded bg-stone-950 border border-stone-700 hover:border-purple-400 text-stone-300 hover:text-purple-200 transition-colors"
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-800">
                  <button
                    type="button"
                    onClick={handleClearOverride}
                    className="px-4 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-serif flex items-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Revert to Auto Dynamic Climate</span>
                  </button>

                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-serif font-bold shadow-md flex items-center gap-1.5 transition-colors"
                  >
                    <Check className="w-4 h-4" />
                    <span>Apply Manual Weather Override</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-[#27272a] bg-[#18181b]/60 text-xs text-stone-400">
          <span>
            Current Campaign Date: Day {wc.day}, {RUNETERRA_MONTH_NAMES[(wc.month || 1) - 1]}, Year {wc.year} AN
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 font-serif font-bold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
