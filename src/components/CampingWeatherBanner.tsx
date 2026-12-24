import React from 'react';
import { useCampaign } from '../context/CampaignContext';
import { 
  CloudSun, Thermometer, Wind, Droplets, Compass, 
  AlertTriangle, Shield, Sparkles, BookOpen, Flame
} from 'lucide-react';
import { getEffectiveCurrentWeather, getLocationName, REGIONAL_CLIMATES } from '../utils/weatherSystem';
import { MAP_LOCATIONS } from '../data/worldMapData';

interface CampingWeatherBannerProps {
  onOpenWeatherConsole: () => void;
}

export const CampingWeatherBanner: React.FC<CampingWeatherBannerProps> = ({ onOpenWeatherConsole }) => {
  const { campaign, saveCampaign } = useCampaign();
  const wc = campaign.worldClock || { day: 1, month: 4, year: 997, weather: 'Auto', timeOfDay: 'Morning' };
  const partyLocId = campaign.partyLocationId || campaign.partyCamp?.locationId || 'piltover';
  const partyLocation = MAP_LOCATIONS.find(l => l.id === partyLocId) || MAP_LOCATIONS[0];
  const weather = getEffectiveCurrentWeather(wc, partyLocId, campaign.weatherOverride);
  const climate = REGIONAL_CLIMATES[weather.regionId] || REGIONAL_CLIMATES.piltover_zaun;

  const tempScale = campaign.weatherTempScale || 'F';
  const displayTemp = tempScale === 'F' ? `${weather.tempF}°F` : `${weather.tempC}°C`;

  const toggleTempScale = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newScale = tempScale === 'F' ? 'C' : 'F';
    saveCampaign({ weatherTempScale: newScale });
  };

  // Temperature color coding
  let tempColorClass = 'text-amber-400 border-amber-500/40 bg-amber-950/40';
  let tempGradient = 'from-amber-950/40 via-stone-900/60 to-amber-950/20';

  if (weather.tempF <= 32) {
    // Freezing Arctic / Sub-Zero
    tempColorClass = 'text-cyan-300 border-cyan-500/50 bg-cyan-950/60';
    tempGradient = 'from-cyan-950/50 via-slate-900/80 to-blue-950/30';
  } else if (weather.tempF >= 100) {
    // Scorching Desert Heat
    tempColorClass = 'text-orange-400 border-orange-500/60 bg-orange-950/70';
    tempGradient = 'from-orange-950/60 via-red-950/40 to-stone-900/80';
  } else if (weather.tempF >= 75) {
    // Warm Summer
    tempColorClass = 'text-amber-300 border-amber-500/50 bg-amber-950/50';
    tempGradient = 'from-amber-950/40 via-stone-900/60 to-yellow-950/20';
  } else {
    // Pleasant Temperate
    tempColorClass = 'text-emerald-300 border-emerald-500/50 bg-emerald-950/50';
    tempGradient = 'from-emerald-950/40 via-stone-900/60 to-teal-950/20';
  }

  return (
    <div 
      onClick={onOpenWeatherConsole}
      className={`relative overflow-hidden rounded-xl border border-stone-700/60 bg-gradient-to-r ${tempGradient} p-3.5 sm:p-4 shadow-xl cursor-pointer hover:border-amber-500/60 transition-all group`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Camp Location & Region */}
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-stone-950/70 border border-stone-700 shrink-0 text-xl flex items-center justify-center shadow-inner">
            <span className="text-2xl">{weather.icon}</span>
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-stone-900/80 text-amber-300 border border-amber-500/30 flex items-center gap-1 font-serif">
                <Flame className="w-2.5 h-2.5 text-amber-400 animate-pulse" />
                <span>Party Camp: {partyLocation.name}</span>
              </span>
              <span className="text-[10px] text-stone-400 font-serif">
                {climate.regionName} &bull; {climate.biomeName}
              </span>
              {weather.isManualOverride && (
                <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-purple-900/60 text-purple-200 border border-purple-500/50 font-bold">
                  Admin Override
                </span>
              )}
            </div>

            <h3 className="font-display font-bold text-base sm:text-lg text-zinc-100 flex items-center gap-2">
              <span>{weather.condition}</span>
              <span className="text-xs font-normal text-stone-400">
                ({wc.timeOfDay || 'Morning'})
              </span>
            </h3>

            {weather.survivalHazard && (
              <p className="text-xs text-amber-200/90 flex items-center gap-1.5 leading-snug">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{weather.survivalHazard}</span>
              </p>
            )}
          </div>
        </div>

        {/* Right: Live Temperature & Micro-Metrics */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-between md:justify-end pt-2.5 md:pt-0 border-t md:border-t-0 border-stone-700/50">
          {/* Temperature Badge */}
          <div className={`min-h-[38px] px-3 py-1.5 rounded-lg border font-mono font-bold text-base sm:text-xl flex items-center gap-1.5 shadow-md tabular-nums ${tempColorClass}`}>
            <Thermometer className="w-4 h-4 shrink-0" />
            <span>{displayTemp}</span>
            <button
              type="button"
              onClick={toggleTempScale}
              title="Click to toggle °F / °C"
              className="text-[11px] ml-1 px-1.5 py-0.5 rounded bg-black/40 hover:bg-black/70 text-zinc-200 font-sans transition-colors cursor-pointer"
            >
              °{tempScale === 'F' ? 'C' : 'F'}
            </button>
          </div>

          {/* Environmental metrics */}
          <div className="min-h-[38px] flex items-center gap-2 text-xs text-stone-300 bg-stone-950/60 border border-stone-800 px-3 py-1.5 rounded-lg tabular-nums">
            <span className="flex items-center gap-1 whitespace-nowrap" title="Wind speed & direction">
              <Wind className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>{weather.windMph} mph {weather.windDirection}</span>
            </span>
            <span className="text-stone-600">&bull;</span>
            <span className="flex items-center gap-1 whitespace-nowrap" title="Atmospheric Humidity">
              <Droplets className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span>{weather.humidity}%</span>
            </span>
          </div>

          {/* Action button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenWeatherConsole();
            }}
            className="min-h-[38px] text-xs px-3 py-1.5 rounded-lg bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-500/40 flex items-center gap-1.5 font-serif transition-colors group-hover:bg-amber-600 group-hover:text-stone-950 font-bold whitespace-nowrap cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Historical Records</span>
            <span className="sm:hidden">Records</span>
          </button>
        </div>
      </div>
    </div>
  );
};
