import React, { useState, useRef, useEffect } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { MAP_REGIONS, MAP_LOCATIONS, REGION_LAWS, WORLD_LAWS, LocationPoint, MapRegion, TerritoryLaw } from '../data/worldMapData';
import { InteractiveMap } from './InteractiveMap';
import { Search, Compass, MapPin, Sparkles, Navigation, X, BookOpen, Scale, Scroll, Filter, Copy, CheckCircle, Shield, AlertTriangle, ShieldAlert, Coffee, Flame, Crown, Coins, Building, Home, Landmark, DollarSign, Shuffle, Edit3, Zap } from 'lucide-react';

export const WorldMapTab: React.FC = () => {
  const { campaign, saveCampaign, showToast, triggerBurst } = useCampaign();
  
  // Tab view modes: 'map' | 'gazetteer' | 'laws'
  const [viewMode, setViewMode] = useState<'map' | 'gazetteer' | 'laws'>('map');

  // Gazetteer filters
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeLocation, setActiveLocation] = useState<LocationPoint | null>(null);
  const [partyLocationId, setPartyLocationId] = useState<string>('piltover');

  // Laws filters
  const [lawsRegion, setLawsRegion] = useState<string>('all');
  const [lawsCategory, setLawsCategory] = useState<string>('all');
  const [lawsSearch, setLawsSearch] = useState<string>('');
  const [copiedLawId, setCopiedLawId] = useState<string | null>(null);

  // Settlement Status Editing Modal State
  const [editingSettlement, setEditingSettlement] = useState<LocationPoint | null>(null);
  const [customDanger, setCustomDanger] = useState<'Safe' | 'Moderate' | 'Dangerous' | 'Lethal'>('Moderate');
  const [customCrime, setCustomCrime] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  }, []);

  // Get effective location with overrides applied
  const getEffectiveLocation = (loc: LocationPoint): LocationPoint => {
    const override = campaign.settlementOverrides?.[loc.id];
    if (!override) return loc;
    return {
      ...loc,
      dangerLevel: override.dangerLevel || loc.dangerLevel,
      crimeRate: override.crimeRate || loc.crimeRate,
    };
  };

  const handleSaveSettlementStatus = async (locId: string, danger: 'Safe' | 'Moderate' | 'Dangerous' | 'Lethal', crime: string) => {
    const existingOverrides = campaign.settlementOverrides || {};
    const updatedOverrides = {
      ...existingOverrides,
      [locId]: { dangerLevel: danger, crimeRate: crime },
    };

    const locObj = MAP_LOCATIONS.find(l => l.id === locId);
    const locName = locObj ? locObj.name : 'Settlement';

    // Log a world rumor/news alert
    const newRumor = {
      id: `rumor-${Date.now()}`,
      type: 'Warning' as const,
      source: `${locName} Town Watch Gazette`,
      text: `WORLD STATUS UPDATE: ${locName} status shifted! Danger Level: ${danger}. Underworld Crime: ${crime}.`,
      posted: `Day ${campaign.worldClock?.day || 1}, Month ${campaign.worldClock?.month || 1}, Year ${campaign.worldClock?.year || 1}`,
    };

    await saveCampaign({
      settlementOverrides: updatedOverrides,
      rumors: [newRumor, ...(campaign.rumors || [])],
    });

    showToast(`⚡ ${locName} status updated! Danger: ${danger}, Crime: ${crime}`);
    setEditingSettlement(null);
  };

  const handleRandomizeCityStatus = async (loc: LocationPoint, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      triggerBurst(e.clientX, e.clientY, { count: 12, spread: 35 });
    }

    const dangerOptions: ('Safe' | 'Moderate' | 'Dangerous' | 'Lethal')[] = ['Safe', 'Moderate', 'Dangerous', 'Lethal'];
    const newDanger = dangerOptions[Math.floor(Math.random() * dangerOptions.length)];

    const crimePct = Math.floor(Math.random() * 85) + 10; // 10% to 95%
    let crimeDescriptor = 'Moderate';
    if (crimePct > 70) crimeDescriptor = 'High';
    else if (crimePct > 85) crimeDescriptor = 'Anarchic / Severe';
    else if (crimePct < 30) crimeDescriptor = 'Low';

    const newCrime = `${crimeDescriptor} (${crimePct}% Crime Rate)`;

    await handleSaveSettlementStatus(loc.id, newDanger, newCrime);
  };

  const handleFluctuateWorldDynamics = async (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 24, spread: 50 });

    const dangerOptions: ('Safe' | 'Moderate' | 'Dangerous' | 'Lethal')[] = ['Safe', 'Moderate', 'Dangerous', 'Lethal'];
    const shuffled = [...MAP_LOCATIONS].sort(() => 0.5 - Math.random()).slice(0, 3);

    const existingOverrides = { ...(campaign.settlementOverrides || {}) };
    const newRumors = [...(campaign.rumors || [])];
    const affectedNames: string[] = [];

    shuffled.forEach((loc) => {
      const newDanger = dangerOptions[Math.floor(Math.random() * dangerOptions.length)];
      const crimePct = Math.floor(Math.random() * 80) + 12;
      let desc = 'Moderate';
      if (crimePct > 70) desc = 'High';
      else if (crimePct > 88) desc = 'Anarchic';
      else if (crimePct < 30) desc = 'Low';

      const newCrime = `${desc} (${crimePct}% Crime Rate)`;

      existingOverrides[loc.id] = { dangerLevel: newDanger, crimeRate: newCrime };
      affectedNames.push(loc.name);

      newRumors.unshift({
        id: `rumor-world-${Date.now()}-${Math.random()}`,
        type: 'Warning',
        source: 'Piltover Gazette & Runeterra Herald',
        text: `WORLD DYNAMICS SHIFT: Crime rates & regional threat fluctuated in ${loc.name}! New Danger: ${newDanger}, Crime: ${newCrime}.`,
        posted: `Day ${campaign.worldClock?.day || 1}, Month ${campaign.worldClock?.month || 1}`,
      });
    });

    await saveCampaign({
      settlementOverrides: existingOverrides,
      rumors: newRumors,
    });

    showToast(`🌍 World Dynamics Fluctuated! Shifted status in ${affectedNames.join(', ')}.`);
  };

  // Set Party Encampment location
  const handleSetPartyLocation = async (loc: LocationPoint) => {
    setPartyLocationId(loc.id);
    const updatedNotes = campaign.notes
      ? `${campaign.notes}\n\n[World Gazetteer Update]: Party relocated to ${loc.name} (${loc.summary}).`
      : `[World Gazetteer Update]: Party relocated to ${loc.name} (${loc.summary}).`;
    
    await saveCampaign({ 
      partyLocationId: loc.id,
      partyCamp: {
        locationId: loc.id,
        campName: `Encampment of ${loc.name}`,
        establishedDate: `Day ${campaign.worldClock?.day || 1}, Month ${campaign.worldClock?.month || 1}, Year ${campaign.worldClock?.year || 1}`,
        notes: `Party pitched tents near ${loc.name} (${loc.summary}).`,
      },
      notes: updatedNotes 
    });
    showToast(`Party location set to ${loc.name}! Logged in campaign notes.`);
  };

  const effectivePartyLocId = campaign.partyLocationId || partyLocationId || 'piltover';
  const currentPartyLoc = getEffectiveLocation(MAP_LOCATIONS.find(l => l.id === effectivePartyLocId) || MAP_LOCATIONS[0]);

  // Fast Travel estimator from party location to target
  const getTravelTime = (target: LocationPoint) => {
    if (!currentPartyLoc) return { miles: 0, footDays: 0, horseDays: 0, shipDays: 0 };
    const dx = target.x - currentPartyLoc.x;
    const dy = target.y - currentPartyLoc.y;
    const distancePct = Math.sqrt(dx * dx + dy * dy);
    
    const miles = Math.round(distancePct * 12);
    const footDays = Math.max(1, Math.round(miles / 20));
    const horseDays = Math.max(1, Math.round(miles / 40));
    const shipDays = Math.max(1, Math.round(miles / 60));

    return { miles, footDays, horseDays, shipDays };
  };

  // Dynamic danger level calculator to ensure crime rate and danger badge are always coherent
  const getEffectiveDangerLevel = (loc: LocationPoint): 'Safe' | 'Moderate' | 'Dangerous' | 'Lethal' | 'Unknown' => {
    const effLoc = getEffectiveLocation(loc);
    if (effLoc.dangerLevel === 'Lethal') return 'Lethal';
    if (effLoc.dangerLevel === 'Dangerous') return 'Dangerous';
    if (effLoc.dangerLevel === 'Unknown') return 'Unknown';

    if (effLoc.crimeRate) {
      const cr = effLoc.crimeRate.toLowerCase();
      if (cr.includes('very high') || cr.includes('extremely high') || cr.includes('anarchic')) {
        return 'Dangerous';
      }
      if (cr.includes('high')) {
        return 'Dangerous';
      }
      if (cr.includes('moderate') && effLoc.dangerLevel === 'Safe') {
        return 'Moderate';
      }
    }

    return effLoc.dangerLevel || 'Safe';
  };

  // Filtered locations with effective overrides
  const filteredLocations = MAP_LOCATIONS.map(getEffectiveLocation).filter((loc) => {
    const matchesRegion = selectedRegion === 'all' || loc.regionId === selectedRegion;
    const matchesType = selectedType === 'all' || loc.type === selectedType;
    const matchesSearch =
      loc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      loc.summary.toLowerCase().includes(searchTerm.toLowerCase()) ||
      loc.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (loc.tradeGoods && loc.tradeGoods.some(g => g.toLowerCase().includes(searchTerm.toLowerCase())));

    return matchesRegion && matchesType && matchesSearch;
  });

  // Filtered laws
  const getFilteredLaws = () => {
    let result: { region: MapRegion; laws: TerritoryLaw[] }[] = [];

    const regionsToScan = lawsRegion === 'all' 
      ? MAP_REGIONS 
      : MAP_REGIONS.filter(r => r.id === lawsRegion);

    regionsToScan.forEach(region => {
      const regionLaws = REGION_LAWS[region.id] || [];
      const matchingLaws = regionLaws.filter(law => {
        const matchesCat = lawsCategory === 'all' || law.category === lawsCategory;
        const matchesQuery = lawsSearch === '' || 
          law.title.toLowerCase().includes(lawsSearch.toLowerCase()) ||
          law.description.toLowerCase().includes(lawsSearch.toLowerCase()) ||
          law.penalty.toLowerCase().includes(lawsSearch.toLowerCase());
        
        return matchesCat && matchesQuery;
      });

      if (matchingLaws.length > 0) {
        result.push({ region, laws: matchingLaws });
      }
    });

    return result;
  };

  const filteredLawGroups = getFilteredLaws();
  const totalLawsCount = filteredLawGroups.reduce((acc, g) => acc + g.laws.length, 0);

  const handleCopyLaw = (regionName: string, law: TerritoryLaw) => {
    const text = `[Law of ${regionName} - ${law.category}]: "${law.title}" — ${law.description} (Penalty: ${law.penalty})`;
    navigator.clipboard.writeText(text);
    setCopiedLawId(`${regionName}-${law.id}`);
    showToast(`Copied Law #${law.id} to clipboard!`);
    setTimeout(() => setCopiedLawId(null), 2000);
  };

  const getLawCategoryStyle = (category: TerritoryLaw['category']) => {
    switch (category) {
      case 'Major Decree':
        return 'bg-amber-950/80 border-amber-500/60 text-amber-300';
      case 'Trade & Commerce':
        return 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300';
      case 'Civil Order':
        return 'bg-blue-950/80 border-blue-500/60 text-blue-300';
      case 'Arcane & Magic':
        return 'bg-indigo-950/80 border-indigo-500/60 text-indigo-300';
      case 'Strange & Custom':
        return 'bg-purple-950/80 border-purple-500/60 text-purple-300';
      default:
        return 'bg-slate-900 border-slate-700 text-slate-300';
    }
  };

  return (
    <div className="space-y-4 animate-fade-in pb-12" id="section-world-gazetteer">
      {/* Cinematic Realm Panorama Hero Video Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-[#27272a] shadow-2xl bg-black w-full aspect-video max-h-[520px] flex items-center justify-center group">
        <video
          ref={videoRef}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          poster="/assets/aistudio/Gemini_Generated_Image_axdvawaxdvawaxdv_e5363bd9.png"
          className="w-full h-full object-contain"
        >
          <source src="/assets/aistudio/gemini_generated_video_ee461f43_77f11e87.mp4" type="video/mp4" />
        </video>
        
        {/* Subtle, non-intrusive bottom banner so the entire panorama remains completely visible */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent pt-8 pb-3 px-4 sm:px-5 pointer-events-none">
          <div className="flex flex-wrap items-end justify-between gap-3 pointer-events-auto">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#18181b]/90 border border-[#c89b3c]/50 text-[#f0e6d2]">
                  The Living World of Runeterra
                </span>
                <span className="text-xs text-cyan-200 font-mono drop-shadow">
                  Piltover &bull; Zaun &bull; Demacia &bull; Noxus &bull; Ionia &bull; Freljord &bull; Shurima &bull; Bilgewater &bull; Shadow Isles
                </span>
              </div>
              <h2 className="font-display font-black text-lg sm:text-2xl text-white drop-shadow-md">
                Runeterra Atlas, Gazetteer & Regional Laws
              </h2>
            </div>
            
            <div className="flex items-center gap-2 bg-[#18181b]/90 border border-[#27272a] px-3 py-1.5 rounded-md text-xs shrink-0 shadow-lg">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
              </span>
              <span className="text-zinc-400">Party Encampment:</span>
              <strong className="text-zinc-100 font-mono">{currentPartyLoc.name}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Top Header Banner */}
      <div className="bg-[var(--bg-elev-2)] border border-[var(--gold)]/60 rounded-xl p-3.5 sm:p-5 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/assets/aistudio/1793392889225_211a0a3c.jpg"
                alt="Gazetteer & Laws"
                className="w-12 h-12 rounded-full object-cover border-2 border-[var(--gold)] shadow-md shrink-0"
              />
              <div>
                <h3 className="font-display font-bold text-lg sm:text-2xl text-[var(--gold-bright)] tracking-wide">
                  Territory Index & Regional Laws
                </h3>
                <p className="text-xs sm:text-sm text-[var(--parchment-dim)] mt-0.5">
                  {MAP_REGIONS.length} Runeterra Regions &bull; {MAP_LOCATIONS.length} Major Settlements &bull; Regional Laws & High Accords
                </p>
              </div>
            </div>
          </div>

          {/* Current Party Location Badge */}
          <div className="flex items-center gap-2 bg-[var(--bg)] border border-[var(--line-gold)] px-3 py-1.5 rounded-full text-xs shrink-0">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--gold)] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--gold-bright)]"></span>
            </span>
            <span className="text-[var(--parchment-dim)]">Party Encampment:</span>
            <strong className="text-[var(--gold-bright)] font-mono">{currentPartyLoc.name}</strong>
          </div>
        </div>

        {/* View Mode Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--line)] pt-3">
          <button
            onClick={(e) => {
              triggerBurst(e.clientX, e.clientY, { count: 6, spread: 25 });
              setViewMode('map');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-display uppercase tracking-wider transition-all min-h-[44px] cursor-pointer ${
              viewMode === 'map'
                ? 'bg-gradient-to-r from-amber-600 to-amber-700 text-stone-950 font-bold shadow-md'
                : 'bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment-dim)] hover:text-[var(--parchment)] hover:border-[var(--gold)]'
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>Interactive World Map</span>
          </button>

          <button
            onClick={(e) => {
              triggerBurst(e.clientX, e.clientY, { count: 6, spread: 25 });
              setViewMode('gazetteer');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-display uppercase tracking-wider transition-all min-h-[44px] cursor-pointer ${
              viewMode === 'gazetteer'
                ? 'bg-[var(--gold)] text-[var(--ink)] font-bold shadow-md'
                : 'bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment-dim)] hover:text-[var(--parchment)] hover:border-[var(--gold)]'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Regional Gazetteer ({MAP_LOCATIONS.length} Settlements)</span>
          </button>

          <button
            onClick={(e) => {
              triggerBurst(e.clientX, e.clientY, { count: 6, spread: 25 });
              setViewMode('laws');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-display uppercase tracking-wider transition-all min-h-[44px] cursor-pointer ${
              viewMode === 'laws'
                ? 'bg-[var(--gold)] text-[var(--ink)] font-bold shadow-md'
                : 'bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment-dim)] hover:text-[var(--parchment)] hover:border-[var(--gold)]'
            }`}
          >
            <Scale className="w-4 h-4 shrink-0" />
            <span>Codex of Runeterra Laws</span>
          </button>
        </div>
      </div>

      {/* ================= MODE 0: INTERACTIVE WORLD MAP ================= */}
      {viewMode === 'map' && (
        <div className="space-y-3 animate-fade-in">
          <InteractiveMap />
        </div>
      )}

      {/* ================= MODE 1: REGIONAL GAZETTEER ================= */}
      {viewMode === 'gazetteer' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="bg-[var(--bg-elev)] border border-[var(--line)] rounded-xl p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs items-center">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--parchment-dim)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search city, port, or trade good..."
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] pl-9 pr-3 py-2 rounded-lg text-xs focus:border-[var(--gold)] focus:outline-none min-h-[44px]"
              />
            </div>

            {/* Region Filter */}
            <div>
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--gold-bright)] py-2 px-3 rounded-lg text-xs focus:border-[var(--gold)] min-h-[44px]"
              >
                <option value="all">🌍 All Runeterra Regions ({MAP_REGIONS.length} Regions)</option>
                {MAP_REGIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Type Filter */}
            <div>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--gold-bright)] py-2 px-3 rounded-lg text-xs focus:border-[var(--gold)] min-h-[44px]"
              >
                <option value="all">📍 All Settlement Types</option>
                <option value="capital">🏰 Regional Capitals</option>
                <option value="port">⚓ Sea & River Ports</option>
                <option value="city">🏘️ Inland Cities & Towns</option>
                <option value="ruin">🏛️ Ancient Ruins & Temples</option>
                <option value="pirate">☠️ Pirate Havens</option>
                <option value="hazard">🦑 Ocean Hazards</option>
                <option value="unknown">❓ Unknown / Secret</option>
              </select>
            </div>

            {/* Global Fluctuate World Dynamics Button */}
            <div>
              <button
                type="button"
                onClick={handleFluctuateWorldDynamics}
                className="w-full min-h-[44px] px-3 py-2 bg-gradient-to-r from-amber-700 via-amber-600 to-[var(--gold)] hover:brightness-110 text-[var(--ink)] font-display font-bold text-xs uppercase tracking-wider rounded-lg shadow-md flex items-center justify-center gap-1.5 transition-transform hover:scale-[1.02]"
                title="Randomly fluctuate crime rates & regional danger in 3 cities to simulate an evolving living world!"
              >
                <Shuffle className="w-4 h-4 text-[var(--ink)] shrink-0" />
                <span>🎲 Fluctuate World Status</span>
              </button>
            </div>
          </div>

          {/* Regional Cards & Settlements Grid */}
          <div className="space-y-6">
            {MAP_REGIONS.filter(r => selectedRegion === 'all' || r.id === selectedRegion).map((region) => {
              const regionLocations = filteredLocations.filter(loc => loc.regionId === region.id);
              if (regionLocations.length === 0 && searchTerm !== '') return null;

              const regionLaws = REGION_LAWS[region.id] || [];

              return (
                <div
                  key={region.id}
                  className="bg-[var(--bg-elev-2)] border border-[var(--line-gold)] rounded-xl p-4 sm:p-6 shadow-xl space-y-4"
                >
                  {/* Region Banner Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-display font-bold text-xl sm:text-2xl text-[var(--gold-bright)]">
                          {region.name}
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[var(--bg)] border border-[var(--line-gold)] text-[var(--gold)]">
                          {region.biome}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--parchment-dim)] max-w-3xl leading-relaxed">
                        {region.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setLawsRegion(region.id);
                          setViewMode('laws');
                        }}
                        className="btn text-xs py-1.5 px-3 flex items-center gap-1.5 min-h-[40px]"
                      >
                        <Scale className="w-3.5 h-3.5 text-[var(--gold)]" />
                        <span>View Laws ({regionLaws.length}) &rarr;</span>
                      </button>
                    </div>
                  </div>

                  {/* Region Specs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[var(--bg)] p-3 rounded-lg border border-[var(--line)]">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] block">Sovereign / Ruler</span>
                      <strong className="text-[var(--gold-bright)]">{region.ruler}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] block">Registered Settlements & Hazards</span>
                      <strong className="text-[var(--parchment)]">{regionLocations.length} Locations Listed</strong>
                    </div>
                  </div>

                  {/* Settlements Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {regionLocations.map((loc) => {
                      const isParty = partyLocationId === loc.id;
                      const travel = getTravelTime(loc);

                      return (
                        <div
                          key={loc.id}
                          onClick={() => setActiveLocation(loc)}
                          className={`bg-[var(--bg)] border rounded-xl p-3.5 space-y-2.5 cursor-pointer transition-all hover:scale-[1.01] hover:shadow-lg ${
                            isParty
                              ? 'border-[var(--gold)] bg-[var(--gold)]/10 ring-1 ring-[var(--gold)]'
                              : 'border-[var(--line)] hover:border-[var(--gold)]/60'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xl p-1.5 bg-[var(--bg-elev)] border border-[var(--line)] rounded-lg shrink-0">
                                {loc.icon}
                              </span>
                              <div>
                                <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-1">
                                  {loc.name}
                                  {isParty && <span title="Current Party Encampment">⛺</span>}
                                </h4>
                                <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] block">
                                  {loc.type} &bull; Pop: {loc.population || 'N/A'}
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1 shrink-0">
                              {(() => {
                                const effDanger = getEffectiveDangerLevel(loc);
                                return (
                                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${
                                    effDanger === 'Lethal' || effDanger === 'Dangerous'
                                      ? 'bg-rose-950/80 border-rose-500/80 text-rose-300'
                                      : effDanger === 'Moderate'
                                      ? 'bg-amber-950/80 border-amber-500/80 text-amber-300'
                                      : 'bg-emerald-950/80 border-emerald-500/80 text-emerald-300'
                                  }`}>
                                    {effDanger}
                                  </span>
                                );
                              })()}
                              {loc.crimeRate && (
                                <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border uppercase font-semibold ${
                                  loc.crimeRate.includes('Very High') || loc.crimeRate.includes('Extremely High')
                                    ? 'bg-rose-950/80 border-rose-500/80 text-rose-300'
                                    : loc.crimeRate.includes('High')
                                    ? 'bg-amber-950/80 border-amber-500/80 text-amber-300'
                                    : loc.crimeRate.includes('Moderate')
                                    ? 'bg-yellow-950/80 border-yellow-500/80 text-yellow-300'
                                    : 'bg-emerald-950/80 border-emerald-500/80 text-emerald-300'
                                }`}>
                                  🗡️ Crime: {loc.crimeRate}
                                </span>
                              )}
                            </div>
                          </div>

                          <p className="text-xs text-[var(--parchment-dim)] line-clamp-2 leading-relaxed">
                            {loc.summary}
                          </p>

                          {loc.atmosphere && (
                            <p className="text-[11px] text-[var(--gold-bright)]/90 italic line-clamp-1 bg-[var(--bg-elev)]/50 px-2 py-1 rounded border border-[var(--line)]/50">
                              ✨ Vibes: {loc.atmosphere}
                            </p>
                          )}

                          {/* Trade Goods tags */}
                          {loc.tradeGoods && loc.tradeGoods.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {loc.tradeGoods.slice(0, 3).map((g) => (
                                <span key={g} className="text-[9px] font-mono px-1.5 py-0.5 bg-[var(--bg-elev)] border border-[var(--line)] rounded text-[var(--parchment)]">
                                  📦 {g}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Real Estate / Economic Tier Pill Button */}
                          {loc.realEstate && (
                            <div className="pt-1">
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--gold)]/10 border border-[var(--gold)]/40 text-[var(--gold-bright)] hover:bg-[var(--gold)]/20 transition-colors">
                                <Coins className="w-3 h-3 text-[var(--gold)] shrink-0" />
                                <span>{loc.realEstate.economicTier} &bull; Cottage: {loc.realEstate.cottagePrice}</span>
                              </span>
                            </div>
                          )}

                          {/* Interactive Fluctuate & Adjust Status Controls on Settlement Card */}
                          <div className="flex items-center justify-between gap-1 pt-2 border-t border-[var(--line)]/60" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSettlement(loc);
                                const dLvl = getEffectiveDangerLevel(loc);
                                setCustomDanger(dLvl === 'Unknown' ? 'Moderate' : dLvl);
                                setCustomCrime(loc.crimeRate || 'Moderate (35% Crime Rate)');
                              }}
                              className="px-2 py-1 rounded text-[10px] font-mono font-bold bg-[var(--bg-elev)] border border-[var(--line-gold)] text-[var(--gold-bright)] hover:bg-[var(--gold)] hover:text-[var(--ink)] flex items-center gap-1 transition-transform hover:scale-105"
                              title="Manually adjust crime rate & danger level"
                            >
                              <Edit3 className="w-3 h-3 shrink-0" />
                              <span>⚡ Adjust Status</span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => handleRandomizeCityStatus(loc, e)}
                              className="px-2 py-1 rounded text-[10px] font-mono font-bold bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment-dim)] hover:text-white hover:border-[var(--gold)] flex items-center gap-1 transition-transform hover:scale-105"
                              title="Randomly roll new crime & danger level for this city"
                            >
                              <Shuffle className="w-3 h-3 shrink-0" />
                              <span>🎲 Fluctuate</span>
                            </button>
                          </div>

                          {/* Fast Travel Estimate summary */}
                          {!isParty && (
                            <div className="flex items-center justify-between text-[10px] font-mono text-[var(--parchment-dim)] pt-1">
                              <span className="flex items-center gap-1 text-[var(--gold)]">
                                <Navigation className="w-3 h-3" />
                                {travel.miles} miles from party
                              </span>
                              <span>
                                👣 {travel.footDays}d | 🐎 {travel.horseDays}d
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= MODE 2: CODEX OF TERRITORY LAWS ================= */}
      {viewMode === 'laws' && (
        <div className="space-y-4">
          {/* Controls Bar for Laws */}
          <div className="bg-[var(--bg-elev)] border border-[var(--line)] rounded-xl p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--parchment-dim)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lawsSearch}
                onChange={(e) => setLawsSearch(e.target.value)}
                placeholder="Search law decree, penalty, or keyword..."
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] pl-9 pr-3 py-2 rounded-lg text-xs focus:border-[var(--gold)] focus:outline-none min-h-[44px]"
              />
            </div>

            {/* Territory / Region Select */}
            <div>
              <select
                value={lawsRegion}
                onChange={(e) => setLawsRegion(e.target.value)}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--gold-bright)] py-2 px-3 rounded-lg text-xs focus:border-[var(--gold)] min-h-[44px]"
              >
                <option value="all">📜 All {MAP_REGIONS.length} Runeterra Regions</option>
                {MAP_REGIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({(REGION_LAWS[r.id] || []).length} Laws)
                  </option>
                ))}
              </select>
            </div>

            {/* Category Select */}
            <div>
              <select
                value={lawsCategory}
                onChange={(e) => setLawsCategory(e.target.value)}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--gold-bright)] py-2 px-3 rounded-lg text-xs focus:border-[var(--gold)] min-h-[44px]"
              >
                <option value="all">⚖️ All Law Categories</option>
                <option value="Major Decree">👑 Major Royal Decrees</option>
                <option value="Trade & Commerce">💰 Trade & Commerce Laws</option>
                <option value="Civil Order">🛡️ Civil Order & Public Safety</option>
                <option value="Arcane & Magic">🔮 Arcane & Spellcraft Codes</option>
                <option value="Strange & Custom">🌀 Strange & Regional Customs</option>
              </select>
            </div>
          </div>

          {/* Laws Results Counter */}
          <div className="flex justify-between items-center px-1 text-xs text-[var(--parchment-dim)]">
            <span>
              Showing <strong className="text-[var(--gold-bright)]">{totalLawsCount}</strong> Laws & Decrees
            </span>
            {(lawsSearch !== '' || lawsRegion !== 'all' || lawsCategory !== 'all') && (
              <button
                onClick={() => {
                  setLawsSearch('');
                  setLawsRegion('all');
                  setLawsCategory('all');
                }}
                className="text-[var(--gold)] hover:underline"
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Universal Runeterra Laws (High Accords) */}
          {lawsRegion === 'all' && (
            <div className="bg-gradient-to-r from-[var(--bg-elev-2)] via-[#131d2d] to-[var(--bg-elev-2)] border-2 border-[var(--gold)] rounded-xl p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line-gold)] pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Crown className="w-6 h-6 text-[var(--gold-bright)] animate-bounce-slow" />
                    <h3 className="font-display font-bold text-xl sm:text-2xl text-[var(--gold-bright)]">
                      The High Accords of Runeterra (Universal World Laws)
                    </h3>
                  </div>
                  <p className="text-xs text-[var(--parchment-dim)] mt-1">
                    Enforced across all {MAP_REGIONS.length} Realms of Runeterra &bull; Ratified by the Rune-Watch & Sun-Gate Council
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-[var(--gold)] text-[var(--ink)] shadow">
                  10 Universal Edicts
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {WORLD_LAWS.filter(l => {
                  if (lawsCategory !== 'all' && l.category !== lawsCategory) return false;
                  if (lawsSearch && !l.title.toLowerCase().includes(lawsSearch.toLowerCase()) && !l.description.toLowerCase().includes(lawsSearch.toLowerCase())) return false;
                  return true;
                }).map((law) => {
                  const lawKey = `world-${law.id}`;
                  const isCopied = copiedLawId === lawKey;

                  return (
                    <div
                      key={law.id}
                      className="bg-[var(--bg)]/90 border border-[var(--gold)]/80 hover:border-[var(--gold-bright)] rounded-xl p-4 space-y-2.5 transition-all flex flex-col justify-between shadow-md"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-[var(--ink)] font-bold px-2 py-0.5 bg-[var(--gold)] rounded shrink-0">
                              EDICT #{law.id}
                            </span>
                            <h4 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                              {law.title}
                            </h4>
                          </div>

                          <span className="text-[9px] font-mono px-2 py-0.5 rounded border uppercase shrink-0 bg-amber-950/80 border-amber-500/80 text-amber-300">
                            {law.category}
                          </span>
                        </div>

                        <p className="text-xs text-[var(--parchment)] leading-relaxed">
                          {law.description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-[var(--line)] flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 text-rose-300 text-[11px]">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                          <span className="font-mono">Global Penalty: {law.penalty}</span>
                        </div>

                        <button
                          onClick={() => handleCopyLaw('Universal Runeterra', law)}
                          className="p-1.5 hover:bg-[var(--bg-elev)] text-[var(--parchment-dim)] hover:text-[var(--gold)] rounded transition-colors shrink-0"
                          title="Copy world law decree text"
                        >
                          {isCopied ? (
                            <CheckCircle className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Territory Law Groups */}
          <div className="space-y-6">
            {filteredLawGroups.map(({ region, laws }) => (
              <div
                key={region.id}
                className="bg-[var(--bg-elev-2)] border border-[var(--line-gold)] rounded-xl p-4 sm:p-6 shadow-xl space-y-4"
              >
                {/* Territory Header */}
                <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                  <div>
                    <h3 className="font-display font-bold text-xl sm:text-2xl text-[var(--gold-bright)] flex items-center gap-2">
                      <Scale className="w-5 h-5 text-[var(--gold)]" />
                      Codex of {region.name}
                    </h3>
                    <span className="text-xs text-[var(--parchment-dim)]">
                      Decreed under authority of {region.ruler}
                    </span>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-mono bg-[var(--bg)] border border-[var(--line-gold)] text-[var(--gold-bright)]">
                    {laws.length} Laws Displayed
                  </span>
                </div>

                {/* Laws List Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {laws.map((law) => {
                    const lawKey = `${region.name}-${law.id}`;
                    const isCopied = copiedLawId === lawKey;

                    return (
                      <div
                        key={law.id}
                        className="bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)]/60 rounded-xl p-4 space-y-2.5 transition-all flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs text-[var(--gold)] font-bold px-2 py-0.5 bg-[var(--bg-elev)] border border-[var(--line)] rounded">
                                #{law.id}
                              </span>
                              <h4 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                                {law.title}
                              </h4>
                            </div>

                            <span
                              className={`text-[9px] font-mono px-2 py-0.5 rounded border uppercase shrink-0 ${getLawCategoryStyle(
                                law.category
                              )}`}
                            >
                              {law.category}
                            </span>
                          </div>

                          <p className="text-xs text-[var(--parchment)] leading-relaxed">
                            {law.description}
                          </p>
                        </div>

                        {/* Penalty & Action Footer */}
                        <div className="pt-2 border-t border-[var(--line)] flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5 text-amber-400 text-[11px]">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span className="font-mono">Penalty: {law.penalty}</span>
                          </div>

                          <button
                            onClick={() => handleCopyLaw(region.name, law)}
                            className="p-1.5 hover:bg-[var(--bg-elev)] text-[var(--parchment-dim)] hover:text-[var(--gold)] rounded transition-colors shrink-0"
                            title="Copy law decree text"
                            aria-label={`Copy Law ${law.title}`}
                          >
                            {isCopied ? (
                              <CheckCircle className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Location Detail Modal */}
      {activeLocation && (
        <div className="fixed inset-0 z-[100] bg-black/85 p-2 sm:p-6 flex items-start sm:items-center justify-center overflow-y-auto backdrop-blur-md animate-fade-in">
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--parchment)] rounded-xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl relative space-y-4 max-h-[88vh] flex flex-col my-auto">
            {/* Close button */}
            <button
              onClick={() => setActiveLocation(null)}
              className="absolute top-4 right-4 text-[var(--parchment-dim)] hover:text-white bg-[var(--bg)] border border-[var(--line)] rounded p-1.5 z-10"
              aria-label="Close detail modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Scroll Body */}
            <div className="overflow-y-auto pr-1 space-y-4">
              {/* Header */}
              <div className="flex items-start gap-3 border-b border-[var(--line)] pb-3">
                <span className="text-3xl p-2 bg-[var(--bg)] border border-[var(--gold)] rounded-lg shrink-0">
                  {activeLocation.icon}
                </span>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display font-bold text-2xl text-[var(--gold-bright)]">
                      {activeLocation.name}
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-[var(--bg)] border border-[var(--line-gold)] text-[var(--gold)]">
                      {activeLocation.type}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment-dim)]">
                      {MAP_REGIONS.find(r => r.id === activeLocation.regionId)?.name}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--parchment-dim)] mt-1">{activeLocation.summary}</p>
                </div>
              </div>

              {/* Description & Lore */}
              <div className="space-y-1.5 text-xs leading-relaxed text-[var(--parchment)] bg-[var(--bg)] p-3.5 border border-[var(--line)] rounded-lg">
                <h4 className="font-mono text-[10px] uppercase text-[var(--gold)] font-bold">Realm Cartographer Lore</h4>
                <p>{activeLocation.description}</p>
              </div>

              {/* Atmosphere & Vibes */}
              {activeLocation.atmosphere && (
                <div className="p-3.5 bg-[var(--bg)] border border-[var(--line-gold)]/60 rounded-lg text-xs space-y-1">
                  <h4 className="font-mono text-[10px] uppercase text-[var(--gold-bright)] font-bold flex items-center gap-1.5">
                    ✨ Atmosphere & Local Vibes
                  </h4>
                  <p className="text-[var(--parchment)] italic leading-relaxed">
                    {activeLocation.atmosphere}
                  </p>
                </div>
              )}

              {/* Traveler Perks & Hazards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {activeLocation.travelerPerks && (
                  <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-lg space-y-1">
                    <h4 className="font-mono text-[10px] uppercase text-emerald-300 font-bold flex items-center gap-1.5">
                      <Coffee className="w-3.5 h-3.5 text-emerald-400" />
                      Traveler Perks & Sojourn Benefits
                    </h4>
                    <p className="text-emerald-100/90 leading-relaxed text-[11px]">
                      {activeLocation.travelerPerks}
                    </p>
                  </div>
                )}

                {activeLocation.hazardWarnings && (
                  <div className="p-3 bg-rose-950/40 border border-rose-500/40 rounded-lg space-y-1">
                    <h4 className="font-mono text-[10px] uppercase text-rose-300 font-bold flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-rose-400" />
                      Travel Warnings & Local Hazards
                    </h4>
                    <p className="text-rose-100/90 leading-relaxed text-[11px]">
                      {activeLocation.hazardWarnings}
                    </p>
                  </div>
                )}
              </div>

              {/* Key Facts Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {activeLocation.population && (
                  <div className="p-2.5 bg-[var(--bg)] border border-[var(--line)] rounded">
                    <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] block">Population</span>
                    <strong className="text-[var(--gold-bright)]">{activeLocation.population}</strong>
                  </div>
                )}

                {activeLocation.rulerOrFaction && (
                  <div className="p-2.5 bg-[var(--bg)] border border-[var(--line)] rounded">
                    <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] block">Ruler / Dominant Faction</span>
                    <strong className="text-[var(--parchment)]">{activeLocation.rulerOrFaction}</strong>
                  </div>
                )}

                {activeLocation.crimeRate && (
                  <div className="p-2.5 bg-[var(--bg)] border border-[var(--line)] rounded">
                    <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] block">Underworld Crime Rate</span>
                    <strong className={
                      activeLocation.crimeRate.includes('Very High') || activeLocation.crimeRate.includes('Extremely High')
                        ? 'text-rose-400'
                        : activeLocation.crimeRate.includes('High')
                        ? 'text-amber-400'
                        : activeLocation.crimeRate.includes('Moderate')
                        ? 'text-yellow-400'
                        : 'text-emerald-400'
                    }>
                      🗡️ {activeLocation.crimeRate}
                    </strong>
                  </div>
                )}

                {activeLocation.dangerLevel && (
                  <div className="p-2.5 bg-[var(--bg)] border border-[var(--line)] rounded">
                    <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] block">Surrounding Danger Level</span>
                    {(() => {
                      const effDanger = getEffectiveDangerLevel(activeLocation);
                      return (
                        <strong className={
                          effDanger === 'Lethal' || effDanger === 'Dangerous'
                            ? 'text-rose-400 font-bold'
                            : effDanger === 'Moderate'
                            ? 'text-amber-400 font-bold'
                            : 'text-emerald-400 font-bold'
                        }>
                          {effDanger}
                        </strong>
                      );
                    })()}
                  </div>
                )}

                {activeLocation.tradeGoods && (
                  <div className="p-2.5 bg-[var(--bg)] border border-[var(--line)] rounded sm:col-span-2">
                    <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] block mb-1">Primary Exports & Trade Goods</span>
                    <div className="flex flex-wrap gap-1">
                      {activeLocation.tradeGoods.map((good) => (
                        <span key={good} className="px-2 py-0.5 bg-[var(--bg-elev)] border border-[var(--line-gold)] rounded text-[11px] text-[var(--gold-bright)]">
                          📦 {good}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Local Quest Hook */}
              {activeLocation.questHook && (
                <div className="p-3 bg-gradient-to-r from-[var(--gold)]/10 to-transparent border-l-4 border-[var(--gold)] rounded text-xs space-y-1">
                  <span className="font-display font-bold text-[var(--gold-bright)] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--gold)]" />
                    Active Regional Quest / Rumor Hook:
                  </span>
                  <p className="text-[var(--parchment)] italic">{activeLocation.questHook}</p>
                </div>
              )}

              {/* Settlement Real Estate, Economics & Political Governance Panel */}
              {activeLocation.realEstate && (
                <div className="p-4 bg-[var(--bg)] border-2 border-[var(--line-gold)] rounded-xl space-y-3.5 shadow-md">
                  <div className="flex items-center justify-between border-b border-[var(--line-gold)]/60 pb-2.5 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Landmark className="w-5 h-5 text-[var(--gold-bright)]" />
                      <div>
                        <h4 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                          Settlement Real Estate, Economy & Politics
                        </h4>
                        <span className="text-[10px] font-mono text-[var(--parchment-dim)] block">
                          Official Runeterra Registry & Land Titles
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-[var(--gold)]/20 border border-[var(--gold)] text-[var(--gold-bright)]">
                      {activeLocation.realEstate.economicTier}
                    </span>
                  </div>

                  {/* Real Estate Property Price Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-2 bg-[var(--bg-elev)] border border-[var(--line)] rounded-lg">
                      <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] flex items-center gap-1">
                        <Home className="w-3 h-3 text-amber-400" /> Cottage Price
                      </span>
                      <strong className="text-[var(--gold-bright)] font-bold block mt-0.5">
                        {activeLocation.realEstate.cottagePrice}
                      </strong>
                    </div>

                    <div className="p-2 bg-[var(--bg-elev)] border border-[var(--line)] rounded-lg">
                      <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] flex items-center gap-1">
                        <Building className="w-3 h-3 text-purple-400" /> Manor / Estate
                      </span>
                      <strong className="text-[var(--gold-bright)] font-bold block mt-0.5">
                        {activeLocation.realEstate.manorPrice}
                      </strong>
                    </div>

                    <div className="p-2 bg-[var(--bg-elev)] border border-[var(--line)] rounded-lg">
                      <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] flex items-center gap-1">
                        <Coins className="w-3 h-3 text-emerald-400" /> Shop Lease
                      </span>
                      <strong className="text-[var(--gold-bright)] font-bold block mt-0.5">
                        {activeLocation.realEstate.shopLeasePrice}
                      </strong>
                    </div>

                    <div className="p-2 bg-[var(--bg-elev)] border border-[var(--line)] rounded-lg">
                      <span className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] flex items-center gap-1">
                        <DollarSign className="w-3 h-3 text-cyan-400" /> Land / Acre
                      </span>
                      <strong className="text-[var(--gold-bright)] font-bold block mt-0.5">
                        {activeLocation.realEstate.landAcrePrice}
                      </strong>
                    </div>
                  </div>

                  {/* Market Availability & Tax Rate */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="p-2 bg-[var(--bg-elev)] border border-[var(--line)] rounded flex items-center justify-between">
                      <span className="text-[10px] font-mono text-[var(--parchment-dim)] uppercase">🔑 Housing Market:</span>
                      <span className="font-bold text-[var(--parchment)] text-[11px]">{activeLocation.realEstate.housingAvailability}</span>
                    </div>

                    <div className="p-2 bg-[var(--bg-elev)] border border-[var(--line)] rounded flex items-center justify-between">
                      <span className="text-[10px] font-mono text-[var(--parchment-dim)] uppercase">📜 Tariff & Tax Rate:</span>
                      <span className="font-bold text-amber-300 text-[11px]">{activeLocation.realEstate.taxRate}</span>
                    </div>
                  </div>

                  {/* Regional Economy & Politics Descriptions */}
                  <div className="space-y-2 text-xs">
                    <div className="p-2.5 bg-[var(--bg-elev)]/60 border border-[var(--line)] rounded-lg space-y-1">
                      <h5 className="font-mono text-[10px] uppercase text-[var(--gold)] font-bold flex items-center gap-1">
                        📈 Regional Economy & Market Dynamics
                      </h5>
                      <p className="text-[var(--parchment)] text-[11px] leading-relaxed">
                        {activeLocation.realEstate.regionalEconomyInfo}
                      </p>
                    </div>

                    <div className="p-2.5 bg-[var(--bg-elev)]/60 border border-[var(--line)] rounded-lg space-y-1">
                      <h5 className="font-mono text-[10px] uppercase text-[var(--gold)] font-bold flex items-center gap-1">
                        👑 Local Governance & Political Factions
                      </h5>
                      <p className="text-[var(--parchment)] text-[11px] leading-relaxed">
                        {activeLocation.realEstate.localPoliticsInfo}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Fast Travel Calculator */}
              {partyLocationId !== activeLocation.id && (
                <div className="p-3 bg-[var(--bg)] border border-[var(--line)] rounded-lg text-xs space-y-2">
                  <span className="font-mono text-[10px] uppercase text-[var(--gold)] font-bold flex items-center gap-1">
                    <Navigation className="w-3.5 h-3.5" />
                    Estimated Travel Distance & Time from {currentPartyLoc.name}:
                  </span>
                  {(() => {
                    const travel = getTravelTime(activeLocation);
                    return (
                      <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                        <div className="p-2 bg-[var(--bg-elev)] border border-[var(--line)] rounded">
                          <span className="block text-[10px] text-[var(--parchment-dim)]">👣 Marching</span>
                          <strong className="text-[var(--gold-bright)]">{travel.footDays} Days</strong>
                        </div>
                        <div className="p-2 bg-[var(--bg-elev)] border border-[var(--line)] rounded">
                          <span className="block text-[10px] text-[var(--parchment-dim)]">🐎 Mounted</span>
                          <strong className="text-[var(--gold-bright)]">{travel.horseDays} Days</strong>
                        </div>
                        <div className="p-2 bg-[var(--bg-elev)] border border-[var(--line)] rounded">
                          <span className="block text-[10px] text-[var(--parchment-dim)]">⛵ Ship</span>
                          <strong className="text-[var(--gold-bright)]">{travel.shipDays} Days</strong>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--line)] shrink-0">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveLocation(null)}
                  className="btn text-xs py-2 px-4 min-h-[40px]"
                >
                  Close View
                </button>

                <button
                  onClick={() => {
                    const locToEdit = activeLocation;
                    setActiveLocation(null);
                    setEditingSettlement(locToEdit);
                    const dLvl = getEffectiveDangerLevel(locToEdit);
                    setCustomDanger(dLvl === 'Unknown' ? 'Moderate' : dLvl);
                    setCustomCrime(locToEdit.crimeRate || 'Moderate (35% Crime Rate)');
                  }}
                  className="px-3 py-2 bg-[var(--bg)] border border-[var(--line-gold)] text-[var(--gold-bright)] hover:bg-[var(--gold)] hover:text-[var(--ink)] font-mono text-xs rounded-lg flex items-center gap-1.5 transition-transform hover:scale-105 min-h-[40px]"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>⚡ Fluctuate / Adjust Status</span>
                </button>
              </div>

              <button
                onClick={() => handleSetPartyLocation(activeLocation)}
                className="btn solid text-xs py-2 px-4 flex items-center gap-1.5 min-h-[40px]"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Set Party Encampment Here</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settlement Status Editing Modal */}
      {editingSettlement && (
        <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] rounded-xl max-w-md w-full p-5 space-y-4 shadow-2xl relative">
            <button
              onClick={() => setEditingSettlement(null)}
              className="absolute top-3 right-3 text-[var(--parchment-dim)] hover:text-white p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 border-b border-[var(--line)] pb-3">
              <span className="text-2xl p-1.5 bg-[var(--bg)] border border-[var(--gold)] rounded-lg">
                {editingSettlement.icon}
              </span>
              <div>
                <h3 className="font-display font-bold text-lg text-[var(--gold-bright)]">
                  City Status: {editingSettlement.name}
                </h3>
                <p className="text-[11px] text-[var(--parchment-dim)]">
                  Shift underworld crime rates and regional danger levels manually or randomly.
                </p>
              </div>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Danger Level Selector */}
              <div>
                <label className="font-mono text-[10px] uppercase text-[var(--gold)] font-bold block mb-1">
                  Surrounding Danger Level
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['Safe', 'Moderate', 'Dangerous', 'Lethal'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setCustomDanger(lvl)}
                      className={`py-2 px-2 rounded font-mono font-bold text-[10px] uppercase border transition-all ${
                        customDanger === lvl
                          ? lvl === 'Lethal' || lvl === 'Dangerous'
                            ? 'bg-rose-900 border-rose-400 text-rose-100 shadow'
                            : lvl === 'Moderate'
                            ? 'bg-amber-900 border-amber-400 text-amber-100 shadow'
                            : 'bg-emerald-900 border-emerald-400 text-emerald-100 shadow'
                          : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Crime Rate Preset Selector */}
              <div>
                <label className="font-mono text-[10px] uppercase text-[var(--gold)] font-bold block mb-1">
                  Underworld Crime Rate Presets
                </label>
                <div className="grid grid-cols-2 gap-1.5 mb-2">
                  {[
                    { label: 'Low (12% Crime)', val: 'Low (12% Crime Rate)' },
                    { label: 'Moderate (38% Crime)', val: 'Moderate (38% Crime Rate)' },
                    { label: 'High (68% Crime)', val: 'High (68% Crime Rate)' },
                    { label: 'Anarchic (92% Crime)', val: 'Anarchic (92% Crime Rate)' },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setCustomCrime(preset.val)}
                      className={`py-1.5 px-2 rounded text-[11px] border text-left transition-all ${
                        customCrime === preset.val
                          ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)] font-bold'
                          : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
                      }`}
                    >
                      🗡️ {preset.label}
                    </button>
                  ))}
                </div>

                <label className="font-mono text-[10px] uppercase text-[var(--parchment-dim)] block mb-1">
                  Or Custom Crime Descriptor:
                </label>
                <input
                  type="text"
                  value={customCrime}
                  onChange={(e) => setCustomCrime(e.target.value)}
                  placeholder="e.g. Guild Syndicate Feud (78% Crime Rate)"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-xs focus:border-[var(--gold)] focus:outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => handleSaveSettlementStatus(editingSettlement.id, customDanger, customCrime || 'Moderate (35% Crime Rate)')}
                  className="flex-1 py-2 bg-gradient-to-r from-amber-700 to-[var(--gold)] text-[var(--ink)] font-display font-bold text-xs uppercase tracking-wider rounded-lg shadow hover:brightness-110 flex items-center justify-center gap-1.5 min-h-[40px]"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Save Status Shift</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    handleRandomizeCityStatus(editingSettlement, e);
                    setEditingSettlement(null);
                  }}
                  className="py-2 px-3 bg-[var(--bg)] border border-[var(--line-gold)] text-[var(--gold-bright)] font-mono text-xs rounded-lg hover:bg-[var(--gold)]/10 flex items-center gap-1 min-h-[40px]"
                  title="Randomize status with dice roll"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Randomize</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
