import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { 
  MAP_REGIONS, MAP_LOCATIONS, REGION_LAWS, LocationPoint, MapRegion, TerritoryLaw 
} from '../data/worldMapData';
import { Character } from '../types';
import { 
  Compass, MapPin, Flame, Tent, ZoomIn, ZoomOut, Maximize2, Minimize2, 
  RotateCcw, Search, X, ChevronRight, Info, Coins, Users, Scale, 
  AlertTriangle, ShieldAlert, Sparkles, Navigation, Anchor, Crown, 
  Building, Landmark, Check, Eye, Shuffle, Shield, Calendar, BedDouble, Filter
} from 'lucide-react';
import { getAllCaravanStatuses, CaravanCurrentStatus, TravelingCaravan } from '../data/caravanData';
import { TravelingCaravanModal } from './TravelingCaravanModal';
import { getEffectiveCurrentWeather, REGIONAL_CLIMATES } from '../utils/weatherSystem';

interface InteractiveMapProps {
  initialLocationId?: string;
  onSelectLocation?: (loc: LocationPoint) => void;
  className?: string;
  isEmbedded?: boolean;
}

// Calibrated Runeterra settlement coordinates matching the provided Runeterra map image
const PIN_COORDINATES: Record<string, { x: number; y: number }> = {
  // Piltover & Zaun
  piltover: { x: 59.5, y: 51.0 },
  zaun: { x: 59.5, y: 57.0 },
  sun_gates: { x: 64.5, y: 50.0 },

  // The Freljord
  rakelstake: { x: 20.0, y: 29.0 },
  frostguard_citadel: { x: 26.0, y: 31.0 },
  hearth_home: { x: 32.0, y: 25.5 },
  avarosan_glacier: { x: 35.0, y: 15.5 },

  // Demacia
  great_city_demacia: { x: 28.5, y: 44.0 },
  high_silvermere: { x: 35.5, y: 40.5 },
  fossbarrow: { x: 24.5, y: 38.5 },

  // Noxus
  noxus_prime: { x: 49.0, y: 31.0 },
  immortal_bastion: { x: 56.5, y: 37.5 },
  rasiliama: { x: 53.0, y: 25.5 },
  basilich: { x: 52.5, y: 46.5 },

  // Ionia
  placidium_navori: { x: 72.0, y: 26.5 },
  wehle: { x: 75.0, y: 34.5 },
  kinkou_monastery: { x: 76.5, y: 18.0 },
  shon_xan: { x: 80.5, y: 41.5 },

  // Shurima
  capital_shurima: { x: 55.5, y: 63.0 },
  nashramae: { x: 61.5, y: 73.5 },
  belzhun: { x: 57.0, y: 81.5 },
  icathia_ruined: { x: 52.5, y: 83.5 },

  // Mount Targon
  mount_targon: { x: 38.0, y: 82.0 },
  targon_peak: { x: 37.0, y: 76.5 },

  // Ixtal
  ixaocan: { x: 65.5, y: 74.0 },
  ixtali_canopy: { x: 68.5, y: 79.0 },

  // Bilgewater & The Serpent Isles
  bilgewater_bay: { x: 78.5, y: 62.0 },
  serpent_isles: { x: 77.0, y: 66.5 },

  // The Shadow Isles
  helia_ruined: { x: 85.0, y: 80.0 },
  shadow_vaults: { x: 88.5, y: 77.5 },

  // Bandle City
  bandle_portal: { x: 7.5, y: 21.0 },
};

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  initialLocationId,
  onSelectLocation,
  className = '',
  isEmbedded = false,
}) => {
  const { campaign, saveCampaign, characters, saveCharacters, showToast, triggerBurst } = useCampaign();

  // Selected settlement inspector
  const [selectedLocation, setSelectedLocation] = useState<LocationPoint | null>(() => {
    if (initialLocationId) {
      return MAP_LOCATIONS.find(l => l.id === initialLocationId) || null;
    }
    return null;
  });

  // Active filters and views
  const [activeRegionFilter, setActiveRegionFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [showCampLayer, setShowCampLayer] = useState<boolean>(true);
  const [showCaravanLayer, setShowCaravanLayer] = useState<boolean>(true);
  const [activeCaravanModal, setActiveCaravanModal] = useState<CaravanCurrentStatus | null>(null);
  const [showDangerHeat, setShowDangerHeat] = useState<boolean>(false);
  const [pinSize, setPinSize] = useState<'tiny' | 'small' | 'normal'>('tiny');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'laws' | 'economy' | 'camp'>('overview');

  // Compute live caravan positions and bazaar status across world clock
  const caravanStatuses: CaravanCurrentStatus[] = useMemo(() => {
    return getAllCaravanStatuses(campaign.worldClock || { day: 1, month: 1, year: 742, weather: 'Clear Skies', timeOfDay: 'Afternoon' as const });
  }, [campaign.worldClock]);

  // Pan and Zoom transform states
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const mapImageRef = useRef<HTMLDivElement>(null);

  // Touch gesture pinch-to-zoom tracking
  const touchDistanceRef = useRef<number | null>(null);

  // Current party camp location (defaulting to piltover)
  const partyLocationId = campaign.partyLocationId || campaign.partyCamp?.locationId || 'piltover';
  const currentCampLocation = MAP_LOCATIONS.find(l => l.id === partyLocationId) || MAP_LOCATIONS[0];

  // Merge settlement live overrides (danger / crime)
  const getEffectiveLocation = useCallback((loc: LocationPoint): LocationPoint => {
    const override = campaign.settlementOverrides?.[loc.id];
    const coords = PIN_COORDINATES[loc.id] || { x: loc.x, y: loc.y };
    if (!override) {
      return { ...loc, x: coords.x, y: coords.y };
    }
    return {
      ...loc,
      x: coords.x,
      y: coords.y,
      dangerLevel: override.dangerLevel || loc.dangerLevel,
      crimeRate: override.crimeRate || loc.crimeRate,
    };
  }, [campaign.settlementOverrides]);

  // Pan clamping calculation to keep map visible within viewport
  const clampPan = useCallback((x: number, y: number, currentZoom: number): { x: number; y: number } => {
    if (!containerRef.current) return { x, y };
    const cWidth = containerRef.current.clientWidth || 800;
    const cHeight = containerRef.current.clientHeight || 500;
    
    const mapBaseW = Math.max(cWidth, 900);
    const mapBaseH = Math.max(cHeight, 520);
    const scaledW = mapBaseW * currentZoom;
    const scaledH = mapBaseH * currentZoom;

    // Clamping margins: guarantee at least 30% of the map remains on screen
    const minX = cWidth * 0.3 - scaledW;
    const maxX = cWidth * 0.7;
    const minY = cHeight * 0.3 - scaledH;
    const maxY = cHeight * 0.7;

    return {
      x: Math.min(maxX, Math.max(minX, x)),
      y: Math.min(maxY, Math.max(minY, y)),
    };
  }, []);

  // Lock body scroll and listen for Escape key when in fullscreen
  useEffect(() => {
    if (isFullscreen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setIsFullscreen(false);
        }
      };
      window.addEventListener('keydown', handleKeyDown);

      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isFullscreen]);

  // Native non-passive touchmove and wheel listeners to prevent page scroll bleed
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleNativeTouchMove = (e: TouchEvent) => {
      // Prevent default page scroll on single finger pan or two finger pinch
      if (e.touches.length <= 2 && e.cancelable) {
        e.preventDefault();
      }
    };

    const handleNativeWheel = (e: WheelEvent) => {
      if (e.cancelable) {
        e.preventDefault();
      }
    };

    container.addEventListener('touchmove', handleNativeTouchMove, { passive: false });
    container.addEventListener('wheel', handleNativeWheel, { passive: false });

    return () => {
      container.removeEventListener('touchmove', handleNativeTouchMove);
      container.removeEventListener('wheel', handleNativeWheel);
    };
  }, []);

  // Center & focus map on a specific coordinate
  const panToCoordinates = useCallback((targetXPercent: number, targetYPercent: number, targetZoom = 1.8) => {
    if (!containerRef.current) return;
    const { clientWidth, clientHeight } = containerRef.current;
    
    // Virtual map aspect is 1024 x 572
    const targetX = (targetXPercent / 100) * clientWidth;
    const targetY = (targetYPercent / 100) * clientHeight;

    const newPanX = (clientWidth / 2) - (targetX * targetZoom);
    const newPanY = (clientHeight / 2) - (targetY * targetZoom);

    setZoom(targetZoom);
    setPan(clampPan(newPanX, newPanY, targetZoom));
  }, [clampPan]);

  // Jump camera directly to the current party camp
  const handleCenterOnCamp = useCallback(() => {
    if (currentCampLocation) {
      const coords = PIN_COORDINATES[currentCampLocation.id] || { x: currentCampLocation.x, y: currentCampLocation.y };
      panToCoordinates(coords.x, coords.y, 2.0);
      setSelectedLocation(getEffectiveLocation(currentCampLocation));
      showToast(`⛺ Focused on Party Camp at ${currentCampLocation.name}`);
    }
  }, [currentCampLocation, panToCoordinates, getEffectiveLocation, showToast]);

  // Zoom handlers
  const handleZoomIn = () => {
    const nextZoom = Math.min(3.5, Math.round((zoom + 0.3) * 10) / 10);
    setZoom(nextZoom);
    setPan(prev => clampPan(prev.x, prev.y, nextZoom));
  };
  const handleZoomOut = () => {
    const nextZoom = Math.max(0.7, Math.round((zoom - 0.3) * 10) / 10);
    setZoom(nextZoom);
    setPan(prev => clampPan(prev.x, prev.y, nextZoom));
  };
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Mouse wheel zoom centered on cursor
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
    const newZoom = Math.min(3.5, Math.max(0.7, zoom * zoomFactor));

    // Keep point under cursor stationary
    const newPanX = mouseX - (mouseX - pan.x) * (newZoom / zoom);
    const newPanY = mouseY - (mouseY - pan.y) * (newZoom / zoom);

    setZoom(newZoom);
    setPan(clampPan(newPanX, newPanY, newZoom));
  };

  // Mouse drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    // Only drag with left mouse button when not clicking an interactive pin
    if (e.button !== 0) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const rawX = e.clientX - dragStartRef.current.x;
    const rawY = e.clientY - dragStartRef.current.y;
    setPan(clampPan(rawX, rawY, zoom));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch drag & pinch handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      dragStartRef.current = {
        x: e.touches[0].clientX - pan.x,
        y: e.touches[0].clientY - pan.y,
      };
    } else if (e.touches.length === 2) {
      // 2-finger pinch
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      touchDistanceRef.current = Math.sqrt(dx * dx + dy * dy);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && isDragging) {
      const rawX = e.touches[0].clientX - dragStartRef.current.x;
      const rawY = e.touches[0].clientY - dragStartRef.current.y;
      setPan(clampPan(rawX, rawY, zoom));
    } else if (e.touches.length === 2 && touchDistanceRef.current !== null) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const ratio = dist / touchDistanceRef.current;
      const nextZoom = Math.min(3.5, Math.max(0.7, zoom * ratio));
      setZoom(nextZoom);
      setPan(prev => clampPan(prev.x, prev.y, nextZoom));
      touchDistanceRef.current = dist;
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    touchDistanceRef.current = null;
  };

  // Relocate Camp action
  const handleSetPartyCamp = async (loc: LocationPoint, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      triggerBurst(e.clientX, e.clientY, { count: 20, spread: 40 });
    }

    const updatedCamp = {
      locationId: loc.id,
      campName: `Encampment of ${loc.name}`,
      establishedDate: `Day ${campaign.worldClock?.day || 1}, Month ${campaign.worldClock?.month || 1}, Year ${campaign.worldClock?.year || 1}`,
      notes: `Party pitched tents and established perimeter watch near ${loc.name} (${loc.summary}).`,
      suppliesDays: 14,
    };

    const updatedNotes = campaign.notes
      ? `${campaign.notes}\n\n[World Cartography]: Party relocated camp to ${loc.name} (${loc.summary}).`
      : `[World Cartography]: Party relocated camp to ${loc.name} (${loc.summary}).`;

    // Also update all characters without an explicit independent posting
    const updatedCharacters = characters.map(c => {
      if (!c.currentLocationId || c.currentLocationId === partyLocationId) {
        return { ...c, currentLocationId: loc.id, campStatus: 'camped' as const };
      }
      return c;
    });

    await saveCampaign({
      partyLocationId: loc.id,
      partyCamp: updatedCamp,
      notes: updatedNotes,
    });

    if (characters.length > 0) {
      await saveCharacters(updatedCharacters);
    }

    showToast(`🔥 Royal Camp established at ${loc.name}! Logged in campaign notes.`);
  };

  // Assign individual character to a settlement
  const handlePostCharacter = async (charId: string, locId: string) => {
    const char = characters.find(c => c.id === charId);
    if (!char) return;

    const updated = characters.map(c => {
      if (c.id === charId) {
        return { ...c, currentLocationId: locId, campStatus: 'garrisoned' as const };
      }
      return c;
    });

    const loc = MAP_LOCATIONS.find(l => l.id === locId);
    await saveCharacters(updated);
    showToast(`👤 ${char.name} stationed at ${loc?.name || 'settlement'}!`);
  };

  // Calculate travel time from party camp to target
  const getTravelEstimates = (target: LocationPoint) => {
    const campCoords = PIN_COORDINATES[partyLocationId] || { x: currentCampLocation.x, y: currentCampLocation.y };
    const targetCoords = PIN_COORDINATES[target.id] || { x: target.x, y: target.y };

    const dx = targetCoords.x - campCoords.x;
    const dy = targetCoords.y - campCoords.y;
    const distPct = Math.sqrt(dx * dx + dy * dy);

    // 100% distance on map represents approx 1,100 miles across Runeterra
    const miles = Math.max(5, Math.round(distPct * 11));
    const footDays = Math.max(1, Math.round(miles / 22));
    const horseDays = Math.max(1, Math.round(miles / 45));
    const shipDays = Math.max(1, Math.round(miles / 70));

    return { miles, footDays, horseDays, shipDays };
  };

  // Filtered locations
  const filteredLocations = MAP_LOCATIONS.map(getEffectiveLocation).filter(loc => {
    if (activeRegionFilter !== 'all' && loc.regionId !== activeRegionFilter) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchName = loc.name.toLowerCase().includes(term);
      const matchSummary = loc.summary.toLowerCase().includes(term);
      const matchTrade = loc.tradeGoods?.some(g => g.toLowerCase().includes(term));
      return matchName || matchSummary || matchTrade;
    }
    return true;
  });

  // Characters camped at selected location
  const charactersAtSelected = characters.filter(c => {
    if (selectedLocation) {
      if (c.currentLocationId) return c.currentLocationId === selectedLocation.id;
      return partyLocationId === selectedLocation.id;
    }
    return false;
  });

  // Danger rating color styling
  const getDangerBadge = (danger?: string) => {
    switch (danger) {
      case 'Safe':
        return { bg: 'bg-emerald-950/80 text-emerald-300 border-emerald-600/50', dot: 'bg-emerald-400' };
      case 'Moderate':
        return { bg: 'bg-amber-950/80 text-amber-300 border-amber-600/50', dot: 'bg-amber-400' };
      case 'Dangerous':
        return { bg: 'bg-orange-950/80 text-orange-300 border-orange-600/50', dot: 'bg-orange-400' };
      case 'Lethal':
        return { bg: 'bg-red-950/90 text-red-300 border-red-600/60', dot: 'bg-red-500 animate-ping' };
      default:
        return { bg: 'bg-stone-900/80 text-stone-300 border-stone-600/50', dot: 'bg-stone-400' };
    }
  };

  return (
    <div className={`relative flex flex-col bg-[#140b07] text-[#eddcb4] rounded-xl overflow-hidden border border-[#8b6538]/50 shadow-2xl select-none ${isFullscreen ? 'fixed inset-0 z-50 rounded-none w-screen h-screen' : 'w-full h-[78vh] min-h-[520px]'} ${className}`}>
      
      {/* Explicit High-Visibility Floating Exit Map Button in Fullscreen Mode */}
      {isFullscreen && (
        <button
          type="button"
          onClick={() => setIsFullscreen(false)}
          className="fixed top-3 right-3 sm:top-4 sm:right-4 z-50 flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-gradient-to-r from-red-950/95 via-amber-950/95 to-red-950/95 border-2 border-amber-400 text-amber-100 font-serif font-bold text-xs sm:text-sm shadow-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer backdrop-blur-md group"
          title="Exit Fullscreen Map Exploration (Escape key or click)"
        >
          <X className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 group-hover:rotate-90 transition-transform" />
          <span className="tracking-wide">✕ Exit Map</span>
          <span className="hidden sm:inline text-[10px] font-mono text-amber-300/80 bg-black/50 px-1.5 py-0.5 rounded border border-amber-500/30">ESC</span>
        </button>
      )}

      {/* ======================================================== */}
      {/* TOP CARTOGRAPHY CONTROLS & FILTER BAR */}
      {/* ======================================================== */}
      <div className="shrink-0 bg-gradient-to-r from-[#21110a] via-[#2c170d] to-[#1a0c07] border-b border-[#8b6538]/40 px-3 py-2 flex flex-wrap items-center justify-between gap-2 z-20 shadow-md">
        
        {/* Left: Map Title & Camp Status Pill */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-amber-400 animate-spin-slow shrink-0" />
            <h3 className="font-serif font-bold text-sm sm:text-base text-amber-200 tracking-wide">
              Runeterra World Map
            </h3>
          </div>

          {/* Current Encampment Badge */}
          <button
            type="button"
            onClick={handleCenterOnCamp}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-950/60 hover:bg-amber-900/60 border border-amber-600/40 text-amber-200 text-xs font-serif transition-colors cursor-pointer group shadow-sm"
            title="Click to fly camera to your camp"
          >
            <Flame className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span className="font-semibold text-amber-300">Party Camp:</span>
            <span className="underline decoration-dotted group-hover:text-amber-100">{currentCampLocation.name}</span>
          </button>
        </div>

        {/* Center: Search settlement */}
        <div className="relative w-44 sm:w-56">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-amber-400/60 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search town, port, ruin..."
            className="w-full pl-8 pr-7 py-1 text-xs rounded bg-black/50 border border-[#8b6538]/50 text-amber-100 placeholder:text-amber-200/40 focus:outline-none focus:border-amber-400"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-2 top-2 text-amber-400/60 hover:text-amber-200"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Right: Quick Zoom, Reset & View Controls */}
        <div className="flex items-center gap-1.5">
          {/* Zoom controls */}
          <div className="flex items-center bg-black/40 rounded border border-[#8b6538]/40 p-0.5">
            <button
              onClick={handleZoomIn}
              className="p-1 hover:bg-amber-950/60 text-amber-200 hover:text-amber-100 rounded transition-colors"
              title="Zoom In (+)"
              aria-label="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-mono font-bold px-1.5 text-amber-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={handleZoomOut}
              className="p-1 hover:bg-amber-950/60 text-amber-200 hover:text-amber-100 rounded transition-colors"
              title="Zoom Out (-)"
              aria-label="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={handleResetView}
              className="p-1 hover:bg-amber-950/60 text-amber-400/70 hover:text-amber-200 rounded transition-colors border-l border-[#8b6538]/30 ml-0.5"
              title="Reset View (100%)"
              aria-label="Reset View"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Pin Size Toggle */}
          <button
            onClick={() => setPinSize(prev => prev === 'tiny' ? 'small' : prev === 'small' ? 'normal' : 'tiny')}
            className="px-2 py-1 text-xs rounded border transition-colors flex items-center gap-1 font-serif bg-amber-950/60 border-amber-600/40 text-amber-200 hover:bg-amber-900/60 cursor-pointer"
            title="Cycle Icon Size (Tiny / Small / Normal)"
          >
            <span className="text-[10px] font-mono text-amber-300 font-bold uppercase">
              {pinSize === 'tiny' ? 'Icons: Tiny' : pinSize === 'small' ? 'Icons: Small' : 'Icons: Normal'}
            </span>
          </button>

          {/* Toggle Labels */}
          <button
            onClick={() => setShowLabels(!showLabels)}
            className={`px-2 py-1 text-xs rounded border transition-colors flex items-center gap-1 font-serif cursor-pointer ${
              showLabels ? 'bg-amber-950/80 border-amber-600/60 text-amber-200' : 'bg-black/30 border-[#8b6538]/30 text-amber-400/50'
            }`}
            title="Toggle Town Names"
          >
            <Eye className="w-3 h-3" />
            <span className="hidden sm:inline">Labels</span>
          </button>

          {/* Toggle Camp Layer */}
          <button
            onClick={() => setShowCampLayer(!showCampLayer)}
            className={`px-2 py-1 text-xs rounded border transition-colors flex items-center gap-1 font-serif cursor-pointer ${
              showCampLayer ? 'bg-amber-900/60 border-amber-500/60 text-amber-200' : 'bg-black/30 border-[#8b6538]/30 text-amber-400/50'
            }`}
            title="Toggle Camp Fire Marker"
          >
            <Tent className="w-3 h-3 text-amber-400" />
            <span className="hidden sm:inline">Camp</span>
          </button>

          {/* Toggle Caravans Layer */}
          <button
            onClick={() => setShowCaravanLayer(!showCaravanLayer)}
            className={`px-2 py-1 text-xs rounded border transition-colors flex items-center gap-1 font-serif cursor-pointer ${
              showCaravanLayer ? 'bg-amber-800/80 border-amber-400/70 text-amber-100 shadow-sm' : 'bg-black/30 border-[#8b6538]/30 text-amber-400/50'
            }`}
            title="Toggle Wandering Caravan Companies & Seasonal Bazaars"
          >
            <span>🐪</span>
            <span className="hidden sm:inline">Caravans ({caravanStatuses.length})</span>
          </button>

          {/* Fullscreen Map Toggle Button */}
          {isFullscreen ? (
            <button
              onClick={() => setIsFullscreen(false)}
              className="px-3 py-1 bg-red-950/90 hover:bg-red-900 rounded border border-red-500/80 text-red-100 transition-colors cursor-pointer flex items-center gap-1.5 font-serif font-bold text-xs shadow-md"
              title="Leave Map Screen (Esc)"
            >
              <X className="w-3.5 h-3.5 text-red-300" />
              <span>✕ Exit Map</span>
            </button>
          ) : (
            <button
              onClick={() => setIsFullscreen(true)}
              className="px-2.5 py-1 bg-gradient-to-r from-amber-700/90 via-amber-600/90 to-amber-700/90 hover:from-amber-600 hover:to-amber-500 rounded border border-amber-400/70 text-amber-100 transition-all cursor-pointer flex items-center gap-1.5 font-serif font-bold text-xs shadow-md"
              title="Enter Fullscreen Map (Locks touch gestures for smooth exploration)"
            >
              <Maximize2 className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Fullscreen Map</span>
              <span className="sm:hidden">Full</span>
            </button>
          )}
        </div>
      </div>

      {/* Region Fast-Jump Filter Strip */}
      <div className="shrink-0 bg-[#190d07] border-b border-[#8b6538]/30 px-3 py-1 flex items-center gap-1.5 overflow-x-auto scrollbar-none z-10">
        <span className="text-[10px] font-serif uppercase tracking-wider text-amber-400/60 shrink-0 mr-1 flex items-center gap-1">
          <Filter className="w-3 h-3" /> Regions:
        </span>
        <button
          onClick={() => setActiveRegionFilter('all')}
          className={`px-2 py-0.5 text-[11px] rounded transition-colors whitespace-nowrap font-serif ${
            activeRegionFilter === 'all'
              ? 'bg-amber-600 text-stone-950 font-bold shadow-sm'
              : 'text-amber-300/70 hover:text-amber-100 hover:bg-black/30'
          }`}
        >
          All Realm ({MAP_LOCATIONS.length})
        </button>
        {MAP_REGIONS.map(reg => {
          const count = MAP_LOCATIONS.filter(l => l.regionId === reg.id).length;
          const isSelected = activeRegionFilter === reg.id;
          return (
            <button
              key={reg.id}
              onClick={() => {
                setActiveRegionFilter(reg.id);
                // Pan to representative region center
                const locs = MAP_LOCATIONS.filter(l => l.regionId === reg.id);
                if (locs.length > 0) {
                  const avgX = locs.reduce((acc, l) => acc + (PIN_COORDINATES[l.id]?.x || l.x), 0) / locs.length;
                  const avgY = locs.reduce((acc, l) => acc + (PIN_COORDINATES[l.id]?.y || l.y), 0) / locs.length;
                  panToCoordinates(avgX, avgY, 1.8);
                }
              }}
              className={`px-2 py-0.5 text-[11px] rounded transition-colors whitespace-nowrap font-serif ${
                isSelected
                  ? 'bg-amber-700/80 text-amber-100 font-bold border border-amber-500/60'
                  : 'text-amber-200/60 hover:text-amber-100 hover:bg-black/30'
              }`}
            >
              {reg.name} ({count})
            </button>
          );
        })}
      </div>

      {/* ======================================================== */}
      {/* INTERACTIVE CANVAS / PAN-ZOOM VIEWPORT */}
      {/* ======================================================== */}
      <div 
        ref={containerRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ touchAction: 'none', overscrollBehavior: 'contain' }}
        className={`relative flex-1 min-h-0 overflow-hidden bg-[#160d08] select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* Mobile touch gesture lock indicator in embedded view */}
        {!isFullscreen && (
          <div className="absolute bottom-3 left-3 z-20 pointer-events-none sm:hidden">
            <div className="px-2.5 py-1 rounded bg-black/80 backdrop-blur-sm border border-amber-500/40 text-[10px] text-amber-200/90 font-mono flex items-center gap-1.5 shadow-lg">
              <span>📱 Touch Locked: Swipe to Pan • Pinch to Zoom</span>
            </div>
          </div>
        )}
        {/* Transformable Canvas Layer */}
        <div 
          ref={mapImageRef}
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
            transition: isDragging ? 'none' : 'transform 0.1s ease-out',
          }}
          className="relative w-full h-full min-w-[900px] min-h-[500px]"
        >
          {/* Provided High-Res Runeterra World Map Image Asset */}
          <img
            src="/assets/aistudio/Gemini_Generated_Image_axdvawaxdvawaxdv_e5363bd9.png"
            alt="Map of Runeterra"
            className="w-full h-full object-fill pointer-events-none select-none shadow-2xl"
            draggable={false}
          />

          {/* Parchment Vignette & Warm Tint Overlay */}
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-amber-950/10 via-transparent to-amber-950/20 mix-blend-multiply"></div>

          {/* ======================================================== */}
          {/* SETTLEMENT PINS & LABELS */}
          {/* ======================================================== */}
          {(() => {
            // Sizing configurations based on selected pin size (defaulting to tiny)
            const dims = (() => {
              if (pinSize === 'tiny') {
                return {
                  wrapper: 'w-2.5 h-2.5 sm:w-3 sm:h-3',
                  icon: 'w-1.5 h-1.5 sm:w-2 sm:h-2',
                  danger: 'w-1 h-1 -top-0.5 -right-0.5',
                  charBadge: 'w-2 h-2 -bottom-0.5 -left-0.5 text-[5px]',
                  labelFont: 'text-[7.5px] sm:text-[8.5px]',
                  labelPadding: 'px-1 py-0',
                  campFlag: 'text-[7.5px] px-1 py-0',
                  campIcon: 'w-2 h-2',
                  campStem: 'w-px h-1',
                };
              }
              if (pinSize === 'small') {
                return {
                  wrapper: 'w-3.5 h-3.5',
                  icon: 'w-2 h-2',
                  danger: 'w-1.5 h-1.5 -top-0.5 -right-0.5',
                  charBadge: 'w-2.5 h-2.5 -bottom-0.5 -left-0.5 text-[6px]',
                  labelFont: 'text-[8.5px]',
                  labelPadding: 'px-1 py-0.2',
                  campFlag: 'text-[8.5px] px-1.5 py-0.2',
                  campIcon: 'w-2.5 h-2.5',
                  campStem: 'w-px h-1.5',
                };
              }
              return {
                wrapper: 'w-4.5 h-4.5',
                icon: 'w-2.5 h-2.5',
                danger: 'w-2 h-2 -top-1 -right-1',
                charBadge: 'w-3 h-3 -bottom-1 -left-1 text-[7px]',
                labelFont: 'text-[9.5px]',
                labelPadding: 'px-1.5 py-0.5',
                campFlag: 'text-[9px] px-2 py-0.5',
                campIcon: 'w-3 h-3',
                campStem: 'w-0.5 h-2',
              };
            })();

            return (
              <>
                {filteredLocations.map((loc) => {
                  const coords = PIN_COORDINATES[loc.id] || { x: loc.x, y: loc.y };
                  const isSelected = selectedLocation?.id === loc.id;
                  const isPartyCamp = partyLocationId === loc.id;
                  const dangerStyle = getDangerBadge(loc.dangerLevel);
                  const stationedChars = characters.filter(c => c.currentLocationId === loc.id);

                  return (
                    <div
                      key={loc.id}
                      style={{
                        left: `${coords.x}%`,
                        top: `${coords.y}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className="absolute z-20 group"
                    >
                      {/* Clickable Ultra-Compact Pin */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLocation(loc);
                          if (onSelectLocation) onSelectLocation(loc);
                          panToCoordinates(coords.x, coords.y, Math.max(zoom, 1.8));
                        }}
                        className={`relative flex items-center justify-center transition-all duration-150 cursor-pointer focus:outline-none ${
                          isSelected ? 'scale-125 z-30' : 'hover:scale-130 hover:z-25'
                        }`}
                        aria-label={`Inspect ${loc.name}`}
                      >
                        {/* Ripple on active selection */}
                        {isSelected && (
                          <span className="absolute -inset-1 rounded-full border border-amber-400 animate-ping pointer-events-none opacity-80"></span>
                        )}

                        {/* Minimalist Jewel Pin Frame */}
                        <div className={`${dims.wrapper} rounded-full border shadow-sm transition-colors flex items-center justify-center ${
                          isSelected
                            ? 'bg-amber-400 text-stone-950 border-white ring-1 ring-amber-400 shadow-amber-400/80'
                            : isPartyCamp
                            ? 'bg-amber-800 text-amber-200 border-amber-300 ring-1 ring-amber-400'
                            : loc.type === 'capital'
                            ? 'bg-gradient-to-br from-amber-500 to-amber-700 text-stone-950 border-amber-200 shadow-amber-600/50'
                            : loc.type === 'port'
                            ? 'bg-gradient-to-br from-cyan-700 to-cyan-900 text-cyan-100 border-cyan-300/80'
                            : loc.type === 'ruin'
                            ? 'bg-gradient-to-br from-emerald-800 to-stone-900 text-emerald-200 border-emerald-400/60'
                            : 'bg-stone-900/90 text-amber-200 border-amber-600/70 hover:border-amber-300'
                        }`}>
                          {loc.type === 'capital' ? (
                            <Crown className={dims.icon} />
                          ) : loc.type === 'port' ? (
                            <Anchor className={dims.icon} />
                          ) : loc.type === 'ruin' ? (
                            <Landmark className={dims.icon} />
                          ) : (
                            <MapPin className={dims.icon} />
                          )}
                        </div>

                        {/* Danger Pip (Shown when danger heat enabled) */}
                        {showDangerHeat && (
                          <span className={`absolute rounded-full border border-black/90 ${dims.danger} ${dangerStyle.dot}`} />
                        )}

                        {/* Stationed Character Badge */}
                        {stationedChars.length > 0 && (
                          <div 
                            className={`absolute ${dims.charBadge} rounded-full border border-amber-400 overflow-hidden bg-black flex items-center justify-center`}
                            title={`${stationedChars.map(c => c.name).join(', ')} stationed here`}
                          >
                            {stationedChars[0].portrait ? (
                              <img src={stationedChars[0].portrait} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span className="font-bold text-amber-200 leading-none">
                                {stationedChars[0].name.charAt(0)}
                              </span>
                            )}
                          </div>
                        )}
                      </button>

                      {/* Translucent Discreet Town Label (Keeps Terrain Fully Visible) */}
                      {showLabels && (
                        <div className={`absolute top-full left-1/2 -translate-x-1/2 mt-0.5 pointer-events-none transition-all duration-150 ${
                          isSelected ? 'opacity-100 z-30 scale-105' : 'opacity-80 group-hover:opacity-100'
                        }`}>
                          <div className={`${dims.labelPadding} rounded bg-black/40 backdrop-blur-[1px] border border-black/30 text-center whitespace-nowrap shadow-xs`}>
                            <p className={`font-serif ${dims.labelFont} font-bold leading-none tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,1)] ${
                              isSelected ? 'text-amber-300 font-black' : 'text-amber-100/90'
                            }`}>
                              {loc.name}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* ======================================================== */}
                {/* ROYAL PARTY ENCAMPMENT PIN (Compact & Terrain-Friendly) */}
                {/* ======================================================== */}
                {showCampLayer && currentCampLocation && (() => {
                  const campCoords = PIN_COORDINATES[currentCampLocation.id] || { x: currentCampLocation.x, y: currentCampLocation.y };
                  return (
                    <div
                      style={{
                        left: `${campCoords.x}%`,
                        top: `${campCoords.y}%`,
                        transform: 'translate(-50%, -100%)',
                      }}
                      className="absolute z-30 pointer-events-auto"
                    >
                      <div 
                        onClick={() => {
                          setSelectedLocation(getEffectiveLocation(currentCampLocation));
                          panToCoordinates(campCoords.x, campCoords.y, 2.0);
                        }}
                        className="flex flex-col items-center cursor-pointer group"
                      >
                        {/* Camp Minimal Flag */}
                        <div className={`${dims.campFlag} rounded-full bg-gradient-to-r from-amber-600 to-amber-500 text-stone-950 font-serif font-black uppercase tracking-wider border border-amber-200 shadow-md flex items-center gap-0.5`}>
                          <Flame className="w-2 h-2 text-red-600 fill-red-600 animate-pulse" />
                          <span>Camp</span>
                        </div>

                        {/* Compact Crackling Flame Tent Icon */}
                        <div className="relative mt-0.5 p-0.5 rounded-full bg-gradient-to-b from-amber-500 to-amber-700 text-stone-950 border border-amber-200 shadow-lg ring-1 ring-amber-400/40">
                          <Tent className={`${dims.campIcon} fill-stone-950`} />
                        </div>

                        {/* Anchor Point stem */}
                        <div className={`${dims.campStem} bg-amber-400`}></div>
                      </div>
                    </div>
                  );
                })()}
              </>
            );
          })()}

          {/* ======================================================== */}
          {/* TRAVELING CARAVANS & SEASONAL BAZAARS LAYER */}
          {/* ======================================================== */}
          {showCaravanLayer && caravanStatuses.map((cs) => {
            const isCamped = cs.status === 'Camped in Settlement';
            const statusSummary = isCamped
              ? `Camped in ${cs.currentSettlement.name} (${cs.daysRemainingInTown || 1}d remaining)`
              : `Traveling towards ${cs.nextSettlement.name} (${cs.daysUntilNextTown || 1}d away)`;

            return (
              <div
                key={cs.caravan.id}
                style={{
                  left: `${cs.currentCoords.x}%`,
                  top: `${cs.currentCoords.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute z-25 group cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveCaravanModal(cs);
                }}
              >
                {/* Caravan Pin Flag/Pill */}
                <div className="flex flex-col items-center">
                  <div className={`px-1.5 py-0.5 rounded-full text-[8px] font-serif font-black uppercase tracking-wider flex items-center gap-1 shadow-lg border transition-transform group-hover:scale-110 whitespace-nowrap ${
                    isCamped
                      ? 'bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-600 text-stone-950 border-amber-200 ring-2 ring-amber-400/50 animate-pulse'
                      : 'bg-stone-950/90 text-amber-200 border-amber-500/60'
                  }`}>
                    <span className="text-[10px]">{cs.caravan.icon}</span>
                    <span>{cs.caravan.name.replace(/The | Express| Oasis Convoy| Sled-Train| Smuggler-Sloop/g, '')}</span>
                    <span className={`text-[7px] px-1 py-0.2 rounded font-mono ${
                      isCamped ? 'bg-stone-950 text-amber-300 font-bold' : 'bg-black/60 text-amber-400/80'
                    }`}>
                      {isCamped ? 'Bazaar Open' : 'On Road'}
                    </span>
                  </div>

                  {/* Caravan Cart/Camel Token */}
                  <div className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center text-xs shadow-xl border transition-all duration-200 group-hover:scale-125 ${
                    isCamped
                      ? 'bg-gradient-to-b from-amber-400 via-amber-500 to-amber-700 border-amber-200 text-stone-950 ring-2 ring-amber-300/60'
                      : 'bg-[#1f1209] border-amber-500/80 text-amber-300 hover:border-amber-300'
                  }`}>
                    {cs.caravan.icon}
                  </div>
                  {/* Anchor stem */}
                  <div className="w-0.5 h-1.5 bg-amber-400/80"></div>
                </div>

                {/* Hover Quick Card */}
                <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-1 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity duration-150 z-40 w-52 p-2.5 rounded-lg bg-stone-950/95 border border-amber-500/70 shadow-2xl text-left font-serif">
                  <div className="text-[11px] font-bold text-amber-200 flex items-center gap-1.5">
                    <span className="text-sm">{cs.caravan.icon}</span>
                    <span className="truncate">{cs.caravan.name}</span>
                  </div>
                  <div className="text-[9px] text-amber-400 font-mono mt-0.5">
                    {statusSummary}
                  </div>
                  <div className="text-[9px] text-stone-400 italic line-clamp-2 mt-1">
                    {cs.caravan.lore}
                  </div>
                  <div className="mt-2 pt-1 border-t border-amber-900/50 text-[9px] text-amber-300 font-bold flex items-center justify-between">
                    <span>Click to browse wares</span>
                    <span className="text-[8px] font-mono text-emerald-400">🎲 Nine-Dice Duel</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Compass Rose Watermark (Bottom Left) */}
        <div className="absolute bottom-3 left-3 pointer-events-none z-10 flex items-center gap-2 opacity-70">
          <div className="w-12 h-12 rounded-full border border-amber-600/40 bg-black/50 p-1 flex items-center justify-center shadow-lg">
            <Compass className="w-8 h-8 text-amber-400/80" />
          </div>
          <div className="text-[10px] font-serif tracking-widest text-amber-200/60 uppercase">
            <span>Runeterra Realm</span>
            <br />
            <span className="text-amber-400 font-mono text-[9px]">Cartographer Guild</span>
          </div>
        </div>

        {/* Fast Action: "Center on Camp" Floating Bubble */}
        <button
          type="button"
          onClick={handleCenterOnCamp}
          className="absolute bottom-3 right-3 z-10 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-800 to-amber-950 hover:from-amber-700 hover:to-amber-900 border border-amber-500/60 text-amber-100 text-xs font-serif font-bold shadow-2xl flex items-center gap-1.5 transition-all cursor-pointer hover:scale-105 active:scale-95"
        >
          <Flame className="w-4 h-4 text-amber-400 animate-pulse" />
          <span>Locate Party Camp</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* RICH SETTLEMENT INSPECTOR DRAWER (REAL GAZETTEER DATA) */}
      {/* ======================================================== */}
      {selectedLocation && (() => {
        const effLoc = getEffectiveLocation(selectedLocation);
        const region = MAP_REGIONS.find(r => r.id === effLoc.regionId) || MAP_REGIONS[0];
        const regionalLaws = REGION_LAWS[effLoc.regionId] || [];
        const travel = getTravelEstimates(effLoc);
        const isCampedHere = partyLocationId === effLoc.id;
        const dangerStyle = getDangerBadge(effLoc.dangerLevel);
        const campedCaravans = caravanStatuses.filter(cs => cs.status === 'Camped in Settlement' && cs.currentSettlement.settlementId === effLoc.id);

        const locWeather = getEffectiveCurrentWeather(campaign.worldClock, effLoc.id, campaign.weatherOverride);
        const tempScale = campaign.weatherTempScale || 'F';
        const tempDisplay = tempScale === 'F' ? `${locWeather.tempF}°F` : `${locWeather.tempC}°C`;

        return (
          <div className="absolute top-0 right-0 bottom-0 w-full sm:w-[420px] max-w-full bg-gradient-to-b from-[#1f1009] via-[#170a05] to-[#0f0603] border-l-2 border-[#8b6538]/70 shadow-2xl flex flex-col z-30 animate-slide-left">
            
            {/* Drawer Header with Region Theme */}
            <div className={`p-4 border-b border-[#8b6538]/50 bg-gradient-to-r ${region.bgGradient} relative`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-serif uppercase tracking-wider px-2 py-0.5 rounded bg-black/60 border border-amber-500/40 text-amber-300">
                      {region.name}
                    </span>
                    <span className="text-[10px] font-serif uppercase tracking-wider text-amber-200/60">
                      · {effLoc.type}
                    </span>
                  </div>
                  <h2 className="font-serif font-bold text-xl text-amber-100 flex items-center gap-2 truncate">
                    <span>{effLoc.icon}</span>
                    <span className="truncate">{effLoc.name}</span>
                  </h2>
                  <p className="text-xs font-serif italic text-amber-200/80 mt-0.5">
                    {effLoc.summary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLocation(null)}
                  className="p-1 rounded text-amber-300/60 hover:text-amber-100 hover:bg-black/40 transition-colors"
                  aria-label="Close Inspector"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Status Badges Row */}
              <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
                {/* Local Weather & Temperature */}
                <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-black/60 border border-amber-500/40 text-[11px] font-serif text-amber-200 shadow-sm" title={`Local climate: ${locWeather.condition} (${tempDisplay})`}>
                  <span>{locWeather.icon}</span>
                  <span className="font-semibold text-zinc-100">{locWeather.condition}</span>
                  <span className="font-mono font-bold text-amber-300">({tempDisplay})</span>
                </div>

                {/* Danger Level */}
                <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded border text-[11px] font-serif font-bold ${dangerStyle.bg}`}>
                  <span className={`w-2 h-2 rounded-full ${dangerStyle.dot}`}></span>
                  <span>Danger: {effLoc.dangerLevel || 'Moderate'}</span>
                </div>

                {/* Underworld Crime Rate */}
                <div className="px-2.5 py-0.5 rounded bg-black/50 border border-[#8b6538]/40 text-[11px] font-serif text-amber-200">
                  <span>Crime: </span>
                  <span className="font-bold text-amber-300">{effLoc.crimeRate || 'Moderate (40%)'}</span>
                </div>

                {/* Port Tag */}
                {effLoc.isPort && (
                  <span className="px-2 py-0.5 rounded bg-cyan-950/70 border border-cyan-500/50 text-cyan-200 text-[10px] font-serif">
                    ⚓ Maritime Seaport
                  </span>
                )}
              </div>
            </div>

            {/* Sub-Tab Navigation inside Inspector */}
            <div className="flex border-b border-[#8b6538]/30 bg-black/30 shrink-0 text-xs font-serif">
              <button
                onClick={() => setActiveTab('overview')}
                className={`flex-1 py-2 text-center transition-colors border-b-2 ${
                  activeTab === 'overview'
                    ? 'border-amber-400 text-amber-200 font-bold bg-amber-950/20'
                    : 'border-transparent text-amber-400/60 hover:text-amber-200'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab('laws')}
                className={`flex-1 py-2 text-center transition-colors border-b-2 ${
                  activeTab === 'laws'
                    ? 'border-amber-400 text-amber-200 font-bold bg-amber-950/20'
                    : 'border-transparent text-amber-400/60 hover:text-amber-200'
                }`}
              >
                Codex Laws ({regionalLaws.length})
              </button>
              <button
                onClick={() => setActiveTab('economy')}
                className={`flex-1 py-2 text-center transition-colors border-b-2 ${
                  activeTab === 'economy'
                    ? 'border-amber-400 text-amber-200 font-bold bg-amber-950/20'
                    : 'border-transparent text-amber-400/60 hover:text-amber-200'
                }`}
              >
                Real Estate
              </button>
              <button
                onClick={() => setActiveTab('camp')}
                className={`flex-1 py-2 text-center transition-colors border-b-2 ${
                  activeTab === 'camp'
                    ? 'border-amber-400 text-amber-200 font-bold bg-amber-950/20'
                    : 'border-transparent text-amber-400/60 hover:text-amber-200'
                }`}
              >
                Camp ({charactersAtSelected.length})
              </button>
            </div>

            {/* Inspector Content Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4 text-xs font-serif text-[#ecd9ae] scrollbar-thin scrollbar-thumb-amber-900/40">
              
              {/* TAB 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <>
                  {/* Wandering Caravan Seasonal Bazaar Alert */}
                  {campedCaravans.length > 0 && (
                    <div className="space-y-2">
                      {campedCaravans.map(cs => (
                        <div
                          key={cs.caravan.id}
                          className="p-3.5 rounded-xl bg-gradient-to-r from-amber-950 via-[#26150a] to-amber-950 border-2 border-amber-400/80 shadow-xl text-amber-100 flex flex-col gap-2.5 animate-pulse"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-2xl">{cs.caravan.icon}</span>
                              <div>
                                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold block">
                                  Seasonal Bazaar In Settlement
                                </span>
                                <h3 className="font-serif font-bold text-sm text-amber-100">
                                  {cs.caravan.name}
                                </h3>
                              </div>
                            </div>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40">
                              Camped {cs.daysRemainingInTown || 1}d remaining
                            </span>
                          </div>
                          <p className="text-[11px] text-amber-200/90 italic leading-snug">
                            {cs.caravan.tagline}
                          </p>
                          <div className="flex items-center justify-between text-[10px] text-stone-300 font-mono bg-black/40 px-2 py-1 rounded border border-amber-900/50">
                            <span>Caravan Master: <strong className="text-amber-200">{cs.caravan.masterName}</strong></span>
                            <span className="text-emerald-400 font-bold">🎲 Nine-Dice Duel Open</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveCaravanModal(cs)}
                            className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-stone-950 font-serif font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                          >
                            <span>🐪 Enter Caravan Bazaar & Dice Duel</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Deep Description */}
                  <div className="p-3 rounded-lg bg-black/40 border border-[#8b6538]/40 leading-relaxed text-amber-100/90 text-[13px]">
                    {effLoc.description}
                  </div>

                  {/* Atmosphere & Sensory Sights */}
                  {effLoc.atmosphere && (
                    <div className="p-3 rounded-lg bg-amber-950/20 border border-amber-800/30">
                      <h4 className="font-serif font-bold text-amber-300 text-xs mb-1 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Atmosphere & Sights
                      </h4>
                      <p className="italic text-amber-200/80 leading-normal">
                        "{effLoc.atmosphere}"
                      </p>
                    </div>
                  )}

                  {/* Demographics Grid */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded bg-black/30 border border-[#8b6538]/30">
                      <span className="text-[10px] text-amber-400/70 uppercase tracking-wider block">Ruler / Faction</span>
                      <span className="font-bold text-amber-100">{effLoc.rulerOrFaction || 'Local Council'}</span>
                    </div>
                    <div className="p-2.5 rounded bg-black/30 border border-[#8b6538]/30">
                      <span className="text-[10px] text-amber-400/70 uppercase tracking-wider block">Population</span>
                      <span className="font-bold text-amber-100">{effLoc.population || 'Uncounted'}</span>
                    </div>
                  </div>

                  {/* Trade Goods */}
                  {effLoc.tradeGoods && effLoc.tradeGoods.length > 0 && (
                    <div className="p-3 rounded-lg bg-black/30 border border-[#8b6538]/30">
                      <span className="text-[10px] text-amber-400/70 uppercase tracking-wider block mb-1.5">Major Trade Exports</span>
                      <div className="flex flex-wrap gap-1.5">
                        {effLoc.tradeGoods.map((good, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-amber-950/70 border border-amber-700/50 text-amber-200 text-[11px]">
                            📦 {good}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Traveler Perks */}
                  {effLoc.travelerPerks && (
                    <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-700/40">
                      <h4 className="font-serif font-bold text-emerald-300 text-xs mb-1 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-400" /> Traveler Perk
                      </h4>
                      <p className="text-emerald-100/90 leading-normal">
                        {effLoc.travelerPerks}
                      </p>
                    </div>
                  )}

                  {/* Hazard Warnings */}
                  {effLoc.hazardWarnings && (
                    <div className="p-3 rounded-lg bg-red-950/30 border border-red-700/40">
                      <h4 className="font-serif font-bold text-red-300 text-xs mb-1 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-red-400" /> Regional Hazards
                      </h4>
                      <p className="text-red-100/90 leading-normal">
                        {effLoc.hazardWarnings}
                      </p>
                    </div>
                  )}

                  {/* Quest Hook */}
                  {effLoc.questHook && (
                    <div className="p-3 rounded-lg bg-amber-900/20 border border-amber-600/40">
                      <h4 className="font-serif font-bold text-amber-300 text-xs mb-1 flex items-center gap-1.5">
                        <Navigation className="w-3.5 h-3.5 text-amber-400" /> Active Adventure Seed
                      </h4>
                      <p className="text-amber-100/90 leading-normal">
                        {effLoc.questHook}
                      </p>
                    </div>
                  )}

                  {/* Travel Distance from Current Party Camp */}
                  <div className="p-3 rounded-lg bg-black/50 border border-amber-700/40">
                    <h4 className="font-serif font-bold text-amber-300 text-xs mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Navigation className="w-3.5 h-3.5 text-amber-400" />
                        Travel from Party Camp ({currentCampLocation.name})
                      </span>
                      <span className="font-mono text-amber-400 font-bold">{travel.miles} Miles</span>
                    </h4>
                    <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                      <div className="p-1.5 rounded bg-black/40 border border-[#8b6538]/30">
                        <span className="text-stone-400 block text-[10px]">On Foot</span>
                        <span className="font-bold text-amber-200">{travel.footDays} Days</span>
                      </div>
                      <div className="p-1.5 rounded bg-black/40 border border-[#8b6538]/30">
                        <span className="text-stone-400 block text-[10px]">Mounted Horse</span>
                        <span className="font-bold text-amber-200">{travel.horseDays} Days</span>
                      </div>
                      <div className="p-1.5 rounded bg-black/40 border border-[#8b6538]/30">
                        <span className="text-stone-400 block text-[10px]">Merchant Galley</span>
                        <span className="font-bold text-amber-200">{travel.shipDays} Days</span>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: REGIONAL CODEX LAWS */}
              {activeTab === 'laws' && (
                <div className="space-y-3">
                  <div className="p-2.5 rounded bg-amber-950/30 border border-amber-700/40 text-amber-200">
                    <p className="font-semibold">Sovereign Decrees of {region.name}</p>
                    <p className="text-[11px] text-amber-300/70">
                      Enforced by {region.ruler}. Violations carry immediate legal penalties.
                    </p>
                  </div>

                  {regionalLaws.length === 0 ? (
                    <p className="text-stone-400 italic text-center py-4">No regional laws codified.</p>
                  ) : (
                    regionalLaws.map(law => (
                      <div key={law.id} className="p-3 rounded-lg bg-black/40 border border-[#8b6538]/40 space-y-1">
                        <div className="flex items-center justify-between">
                          <h5 className="font-serif font-bold text-amber-200">{law.title}</h5>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-950/80 border border-amber-700/40 text-amber-300">
                            {law.category}
                          </span>
                        </div>
                        <p className="text-stone-300 leading-normal">{law.description}</p>
                        <p className="text-red-300/90 text-[11px] font-semibold pt-1">
                          ⚖️ Penalty: {law.penalty}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 3: REAL ESTATE & MARKET ECONOMY */}
              {activeTab === 'economy' && (
                <div className="space-y-3">
                  {effLoc.realEstate ? (
                    <>
                      <div className="p-3 rounded-lg bg-gradient-to-r from-amber-950/40 to-black/40 border border-amber-700/40">
                        <span className="text-[10px] text-amber-400/80 uppercase tracking-wider block">Economic Standing</span>
                        <p className="font-serif font-bold text-amber-200 text-sm">{effLoc.realEstate.economicTier}</p>
                        <p className="text-[11px] text-stone-300 mt-1">{effLoc.realEstate.regionalEconomyInfo}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="p-2.5 rounded bg-black/40 border border-[#8b6538]/30">
                          <span className="text-[10px] text-stone-400 block">Modest Cottage</span>
                          <span className="font-mono font-bold text-amber-300">{effLoc.realEstate.cottagePrice}</span>
                        </div>
                        <div className="p-2.5 rounded bg-black/40 border border-[#8b6538]/30">
                          <span className="text-[10px] text-stone-400 block">Noble Manor</span>
                          <span className="font-mono font-bold text-amber-300">{effLoc.realEstate.manorPrice}</span>
                        </div>
                        <div className="p-2.5 rounded bg-black/40 border border-[#8b6538]/30">
                          <span className="text-[10px] text-stone-400 block">Shop Lease</span>
                          <span className="font-mono font-bold text-amber-300">{effLoc.realEstate.shopLeasePrice}</span>
                        </div>
                        <div className="p-2.5 rounded bg-black/40 border border-[#8b6538]/30">
                          <span className="text-[10px] text-stone-400 block">Land per Acre</span>
                          <span className="font-mono font-bold text-amber-300">{effLoc.realEstate.landAcrePrice}</span>
                        </div>
                      </div>

                      <div className="p-3 rounded bg-black/30 border border-[#8b6538]/30 space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-stone-400">Housing Market:</span>
                          <span className="font-semibold text-amber-200">{effLoc.realEstate.housingAvailability}</span>
                        </div>
                        <div className="flex justify-between text-[11px]">
                          <span className="text-stone-400">Local Tax Rate:</span>
                          <span className="font-semibold text-amber-300">{effLoc.realEstate.taxRate}</span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded bg-black/20 border border-[#8b6538]/20 text-[11px] text-stone-300">
                        <span className="font-bold text-amber-300/90 block mb-0.5">Local Governance & Politics:</span>
                        {effLoc.realEstate.localPoliticsInfo}
                      </div>
                    </>
                  ) : (
                    <p className="text-stone-400 italic text-center py-4">No real estate registered for this settlement.</p>
                  )}
                </div>
              )}

              {/* TAB 4: CAMP & POSTED ADVENTURERS */}
              {activeTab === 'camp' && (
                <div className="space-y-3">
                  <div className={`p-3 rounded-lg border ${
                    isCampedHere 
                      ? 'bg-amber-950/50 border-amber-500/60 text-amber-200' 
                      : 'bg-black/40 border-[#8b6538]/40 text-stone-300'
                  }`}>
                    <div className="flex items-center gap-2">
                      <Flame className={`w-5 h-5 ${isCampedHere ? 'text-amber-400 animate-pulse' : 'text-stone-500'}`} />
                      <div>
                        <p className="font-serif font-bold text-amber-100 text-sm">
                          {isCampedHere ? '⛺ Active Party Encampment' : 'Not Currently Camped Here'}
                        </p>
                        <p className="text-[11px] text-stone-400">
                          {isCampedHere 
                            ? `Camp pitched since ${campaign.partyCamp?.establishedDate || 'recently'}.` 
                            : `Party is currently stationed at ${currentCampLocation.name}.`}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Character Roster Stationed Here */}
                  <div>
                    <h5 className="font-serif font-bold text-amber-300 text-xs mb-2 flex items-center justify-between">
                      <span>Adventurers Stationed Here ({charactersAtSelected.length})</span>
                      <Users className="w-3.5 h-3.5 text-amber-400" />
                    </h5>

                    {charactersAtSelected.length === 0 ? (
                      <p className="text-stone-400 italic text-[11px] p-3 rounded bg-black/30 border border-[#8b6538]/30 text-center">
                        No characters stationed in {effLoc.name}.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {charactersAtSelected.map(char => (
                          <div key={char.id} className="p-2.5 rounded bg-black/40 border border-[#8b6538]/40 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-7 h-7 rounded-full bg-amber-900 border border-amber-400 overflow-hidden shrink-0">
                                {char.portrait ? (
                                  <img src={char.portrait} alt={char.name} className="w-full h-full object-cover" />
                                ) : (
                                  <span className="w-full h-full flex items-center justify-center font-bold text-amber-200 text-xs">
                                    {char.name.charAt(0)}
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-serif font-bold text-amber-100 truncate">{char.name}</p>
                                <p className="text-[10px] text-stone-400 truncate">
                                  Level {char.level} {char.className} · {char.campStatus || 'camped'}
                                </p>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded text-[10px] bg-amber-950/70 border border-amber-600/40 text-amber-200 shrink-0">
                              Active
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Post individual party members here */}
                  {characters.length > 0 && (
                    <div className="p-3 rounded-lg bg-black/40 border border-[#8b6538]/30 space-y-2">
                      <span className="text-[10px] text-amber-400/80 uppercase tracking-wider block">
                        Station / Post Character to {effLoc.name}
                      </span>
                      <div className="grid grid-cols-1 gap-1.5">
                        {characters.map(c => {
                          const isHere = (c.currentLocationId || partyLocationId) === effLoc.id;
                          return (
                            <button
                              key={c.id}
                              onClick={() => handlePostCharacter(c.id, effLoc.id)}
                              disabled={isHere}
                              className={`px-2.5 py-1.5 rounded text-left flex items-center justify-between text-xs transition-colors ${
                                isHere
                                  ? 'bg-amber-950/40 text-amber-300/60 border border-amber-800/30 cursor-default'
                                  : 'bg-black/50 hover:bg-amber-950/70 text-amber-200 border border-[#8b6538]/40 hover:border-amber-400'
                              }`}
                            >
                              <span className="truncate">{c.name}</span>
                              <span className="text-[10px] font-mono shrink-0">
                                {isHere ? '✓ Stationed' : '+ Post Here'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-3 border-t border-[#8b6538]/50 bg-[#170a05] shrink-0 flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => handleSetPartyCamp(effLoc, e)}
                disabled={isCampedHere}
                className={`flex-1 py-2 px-3 rounded font-serif font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 ${
                  isCampedHere
                    ? 'bg-stone-900 text-stone-500 border border-stone-700 cursor-not-allowed'
                    : 'bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 hover:from-amber-500 hover:to-amber-400 text-stone-950 border border-amber-200 cursor-pointer'
                }`}
              >
                <Flame className="w-4 h-4 text-stone-950" />
                <span>{isCampedHere ? '✓ Party Camped Here' : '⛺ Establish Camp Here'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedLocation(null)}
                className="py-2 px-3 rounded bg-black/50 hover:bg-black/80 border border-[#8b6538]/50 text-amber-300 font-serif text-xs transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        );
      })()}

      {/* Traveling Caravan Modal with Bazaar & Nine-Dice Duel */}
      {activeCaravanModal && (
        <TravelingCaravanModal
          caravanStatus={activeCaravanModal}
          activeCharacter={characters[0] || ({} as Character)}
          allCharacters={characters}
          onUpdateCharacter={(updated) => saveCharacters(characters.map(c => c.id === updated.id ? updated : c))}
          showToast={showToast}
          triggerBurst={triggerBurst}
          onClose={() => setActiveCaravanModal(null)}
        />
      )}
    </div>
  );
};
