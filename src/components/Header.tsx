import React, { useState, useRef, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useCampaign } from '../context/CampaignContext';
import { useAuth } from '../context/AuthContext';
import {
  Sun,
  Moon,
  Eye,
  Lock,
  Crown,
  LogIn,
  LogOut,
  Download,
  Upload,
  Compass,
  Settings,
  Search,
  Check,
  Skull,
  BookOpen,
  Calendar,
  HelpCircle,
  RefreshCw,
  Palette,
  Sparkles,
  Menu,
  X,
  Map as MapIcon,
  Shield,
  Clock,
  Swords,
  Zap,
  Film,
  Users,
  LifeBuoy,
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { CoopPlayerProfile } from '../types';
import { ProfileAvatarVfx, getProfileVfxPreset } from '../utils/profileVfx';
import { PlayerProfileModal } from './PlayerProfileModal';
import { HelpSupportModal } from './HelpSupportModal';
import { WeatherModal } from './WeatherModal';
import {
  ATLAS_SECTIONS,
  DOWNTIME_SECTIONS,
  COMPENDIUM_SECTIONS,
  SEASON_SECTIONS,
  SpotlightSearchModal,
} from './Nav';
import { getSeasonFromClock } from '../utils/seasonalTheme';
import { advanceCalendarDay, getActiveHolidaysToday, getDayOfWeek } from '../data/calendarData';
import { getEffectiveCurrentWeather, getLocationName, RUNETERRA_MONTH_NAMES } from '../utils/weatherSystem';

interface HeaderProps {
  onOpenMainMenu?: () => void;
  onOpenQuickStart?: () => void;
}

const WEATHER_OPTIONS = [
  'Clear',
  'Sunny',
  'Spring Rain',
  'Scorching Heat',
  'Storm-tide Heavy Rain',
  'Thunderstorm',
  'Autumn Fog',
  'Gentle Snow',
  'Blizzard',
];

export const Header: React.FC<HeaderProps> = ({ onOpenMainMenu, onOpenQuickStart }) => {
  const { theme, toggleTheme, reducedMotion, toggleReducedMotion, vfxDisabled } = useTheme();
  const {
    activeSection,
    setActiveSection,
    dmUnlocked,
    lockDmScreen,
    showDmModal,
    setShowDmModal,
    showToast,
    triggerBurst,
    characters,
    campaign,
    saveCharacters,
    saveCampaign,
    importStarterPack,
  } = useCampaign();
  const { user, isGoogleSignedIn, loginWithGoogle } = useAuth();
  const [signingInHud, setSigningInHud] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [myCloudProfile, setMyCloudProfile] = useState<CoopPlayerProfile | null>(null);

  const [sigilClicks, setSigilClicks] = useState(0);
  const [openMenu, setOpenMenu] = useState<null | 'menu' | 'weather' | 'settings'>(null);
  const [compendiumFilter, setCompendiumFilter] = useState('');
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [isWeatherModalOpen, setIsWeatherModalOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);

  useEffect(() => {
    if (!isGoogleSignedIn || !user) {
      setMyCloudProfile(null);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'coopProfiles', user.uid),
      (snap) => {
        if (snap.exists()) {
          setMyCloudProfile({ ...(snap.data() as CoopPlayerProfile), uid: snap.id });
        } else {
          setMyCloudProfile(null);
        }
      },
      () => {}
    );
    return () => unsub();
  }, [isGoogleSignedIn, user?.uid]);

  const hudRef = useRef<HTMLElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const wc = campaign.worldClock || { day: 14, month: 4, year: 997, weather: 'Auto', timeOfDay: 'Morning' };
  const partyLocId = campaign.partyLocationId || campaign.partyCamp?.locationId || 'piltover';
  const liveWeather = getEffectiveCurrentWeather(wc, partyLocId, campaign.weatherOverride);
  const tempScale = campaign.weatherTempScale || 'F';
  const displayTemp = tempScale === 'F' ? `${liveWeather.tempF}°F` : `${liveWeather.tempC}°C`;
  const monthName = RUNETERRA_MONTH_NAMES[(wc.month || 1) - 1] || `Month ${wc.month || 1}`;
  const season = getSeasonFromClock(wc.month || 1, liveWeather.condition || wc.weather || 'Clear');
  const activeHolidays = getActiveHolidaysToday(wc, (campaign as any).customHolidays || []);
  const weekday = getDayOfWeek(wc);

  const activeAtlasItem = ATLAS_SECTIONS.find((s) => s.id === activeSection);
  const activeDowntimeItem = DOWNTIME_SECTIONS.find((s) => s.id === activeSection);
  const activeCompendiumItem = COMPENDIUM_SECTIONS.find((s) => s.id === activeSection);
  const activeSeasonItem = SEASON_SECTIONS.find((s) => s.id === activeSection);
  const secretWhispersCount = (campaign?.secretWhispers || []).length;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSpotlightOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setIsSpotlightOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (hudRef.current && !hudRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const toggleMenu = (name: NonNullable<typeof openMenu>) => {
    setOpenMenu((prev) => (prev === name ? null : name));
  };

  const handleNavJump = (e: React.MouseEvent, id: string) => {
    triggerBurst(e.clientX, e.clientY, { count: 6, spread: 24 });
    setActiveSection(id);
    setOpenMenu(null);
  };

  const handleSigilClick = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 8, spread: 30, colors: ['#0ac8b9', '#c89b3c', '#f0e6d2'] });
    const nextClicks = sigilClicks + 1;
    setSigilClicks(nextClicks);

    if (nextClicks >= 3 && !dmUnlocked) {
      setShowDmModal(true);
      setSigilClicks(0);
    }

    setTimeout(() => {
      setSigilClicks(0);
    }, 2500);
  };

  const handleExportSave = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(
        JSON.stringify({ characters, campaign, exportedAt: new Date().toISOString() }, null, 2)
      );
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `runeterra_campaign_save_${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setOpenMenu(null);
    showToast('Runeterra campaign state exported to JSON.');
  };

  const handleImportSave = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], 'UTF-8');
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          if (parsed.characters) saveCharacters(parsed.characters);
          if (parsed.campaign) saveCampaign(parsed.campaign);
          showToast('Campaign save loaded successfully.');
        } catch {
          showToast('Failed to parse save JSON file.');
        }
      };
    }
    e.target.value = '';
    setOpenMenu(null);
  };

  const handleSyncStarter = async (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 10, spread: 40 });
    const msg = await importStarterPack();
    setOpenMenu(null);
    showToast(msg);
  };

  const handleSelectMonth = (mIdx: number) => {
    const updatedClock = { ...wc, month: mIdx + 1 };
    saveCampaign({ worldClock: updatedClock });
    const newSeason = getSeasonFromClock(mIdx + 1, wc.weather);
    showToast(`Calendar set to ${RUNETERRA_MONTH_NAMES[mIdx]} (${newSeason.name})`);
  };

  const handleSelectWeather = (w: string) => {
    const updatedClock = { ...wc, weather: w };
    saveCampaign({ worldClock: updatedClock });
    showToast(`Weather updated to ${w}`);
  };

  const handleNextDay = (e?: React.MouseEvent) => {
    if (e) triggerBurst(e.clientX, e.clientY, { count: 8, spread: 30 });
    const nextWc = advanceCalendarDay(wc, 1);
    saveCampaign({ worldClock: nextWc });
    const newMonth = RUNETERRA_MONTH_NAMES[(nextWc.month || 1) - 1];
    showToast(`Advanced to Day ${nextWc.day}, ${newMonth} (${getDayOfWeek(nextWc).name})`);
  };

  const filteredCompendium = COMPENDIUM_SECTIONS.filter((s) =>
    s.label.toLowerCase().includes(compendiumFilter.toLowerCase())
  );

  return (
    <>
      {/* Hidden JSON Save File Loader */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleImportSave}
        className="hidden"
        aria-label="Load campaign save JSON file"
      />

      <header
        ref={hudRef}
        id="main-header"
        className="sticky top-0 z-40 h-[58px] sm:h-[64px] bg-[#010a13]/95 backdrop-blur-md border-b border-[#785a28]/80 shadow-[0_6px_26px_rgba(1,10,19,0.9)]"
      >
        {/* Top brushed gold hairline */}
        <div
          className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#c89b3c]/75 to-transparent pointer-events-none"
          aria-hidden="true"
        />

        {/* Strict 3-column grid prevents the centered emblem from ever overlapping left or right controls */}
        <div className="max-w-[1440px] mx-auto h-full px-2.5 sm:px-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 relative">
          {/* LEFT WING: Menu Drawer Trigger on the left side of Characters */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 justify-self-start z-20">
            <button
              type="button"
              id="nav-menu-dropdown-btn"
              onClick={() => toggleMenu('menu')}
              className={`h-10 sm:h-9 px-2.5 sm:px-3.5 rounded border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                openMenu === 'menu'
                  ? 'bg-[#0f223d] border-[#0ac8b9] text-[#f0e6d2] shadow-[0_0_12px_rgba(10,200,185,0.22)]'
                  : 'bg-[#091428] border-[#785a28]/80 hover:border-[#0ac8b9] text-[#f0e6d2]'
              }`}
              aria-expanded={openMenu === 'menu'}
              aria-label="Open Navigation Menu"
            >
              {openMenu === 'menu' ? (
                <X className="w-4 h-4 text-[#0ac8b9] shrink-0" />
              ) : (
                <Menu className="w-4 h-4 text-[#c89b3c] shrink-0" />
              )}
              <span className="hidden min-[360px]:inline">Menu</span>
              {secretWhispersCount > 0 && (
                <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold tabular-nums bg-violet-950 text-violet-200 border border-violet-500/60">
                  {secretWhispersCount}
                </span>
              )}
            </button>

            {/* Prominent Chamfered Hextech CHARACTERS Button */}
            <button
              id="nav-tab-characters"
              type="button"
              onClick={(e) => handleNavJump(e, 'characters')}
              className={`hidden sm:flex items-center gap-2 px-3.5 lg:px-4 h-9 font-display text-xs font-bold tracking-wider uppercase cursor-pointer whitespace-nowrap shrink-0 ${
                activeSection === 'characters'
                  ? 'hextech-btn-play border-[#0ac8b9] text-white'
                  : 'hextech-btn-play opacity-90 hover:opacity-100'
              }`}
              aria-current={activeSection === 'characters' ? 'page' : undefined}
            >
              <Shield className="w-3.5 h-3.5 text-[#0ac8b9] shrink-0" />
              <span>Characters</span>
            </button>

            {/* Prominent Solo Play RPG Launcher Tab */}
            <button
              id="nav-tab-solo"
              type="button"
              onClick={(e) => handleNavJump(e, 'solo')}
              className={`hidden md:flex items-center gap-1.5 px-2.5 lg:px-3 h-9 rounded border font-display text-xs font-bold tracking-wider uppercase cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                activeSection === 'solo'
                  ? 'bg-gradient-to-r from-[#0e3430] to-[#0b2336] border-[#0ac8b9] text-white shadow-[0_0_16px_rgba(10,200,185,0.35)]'
                  : 'bg-gradient-to-r from-[#0b2321] to-[#091526] hover:from-[#103532] hover:to-[#0f243d] border-emerald-500/70 hover:border-[#0ac8b9] text-emerald-200 hover:text-white'
              }`}
              aria-current={activeSection === 'solo' ? 'page' : undefined}
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span>Solo</span>
            </button>

            {/* Online Co-op / Multiplayer Story Mode Tab */}
            <button
              id="nav-tab-coop"
              type="button"
              onClick={(e) => handleNavJump(e, 'coop')}
              className={`hidden lg:flex items-center gap-1.5 px-2.5 xl:px-3 h-9 rounded border font-display text-xs font-bold tracking-wider uppercase cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                activeSection === 'coop'
                  ? 'bg-gradient-to-r from-[#241242] to-[#0e203d] border-violet-400 text-white shadow-[0_0_16px_rgba(167,139,250,0.4)]'
                  : 'bg-gradient-to-r from-[#170d2b] to-[#091428] hover:from-[#241342] hover:to-[#102445] border-violet-500/70 hover:border-[#0ac8b9] text-violet-200 hover:text-white'
              }`}
              aria-current={activeSection === 'coop' ? 'page' : undefined}
            >
              <Users className="w-3.5 h-3.5 text-violet-300 shrink-0" />
              <span>Co-op</span>
            </button>
          </div>

          {/* CENTER CREST + EARLY ACCESS BADGE */}
          <div className="justify-self-center flex items-center justify-center gap-2 shrink-0 z-20">
            <button
              id="sigil-icon-button"
              type="button"
              onClick={handleSigilClick}
              title="Adventures in Runeterra"
              aria-label="Adventures in Runeterra Emblem"
              className="group relative flex items-center justify-center h-[48px] sm:h-[54px] px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0ac8b9] rounded-md cursor-pointer"
            >
              <div
                className="absolute inset-1 rounded-full bg-radial from-[#0ac8b9]/20 via-[#c89b3c]/10 to-transparent blur-sm pointer-events-none"
                aria-hidden="true"
              />
              <img
                src="/assets/aistudio/Gemini_Generated_Image_s4neh7s4neh7s4ne-removebg-preview_6476a650.png"
                alt="Adventures in Runeterra"
                className="relative h-[44px] sm:h-[50px] w-auto object-contain drop-shadow-[0_2px_10px_rgba(1,10,19,0.95)] group-hover:scale-[1.04] transition-transform duration-150"
              />
            </button>
            <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-[#2a1d06]/95 border border-[#facc15]/75 text-[9px] font-mono font-bold tracking-[0.16em] text-[#fde047] whitespace-nowrap">
              EARLY ACCESS
            </span>
          </div>

          {/* RIGHT WING: Quick Search, Music, Date/Weather, Guide, DM Lock & Settings Gear */}
          <div className="flex items-center gap-1 sm:gap-1.5 justify-self-end shrink-0 z-20">
            {/* Compact Quick Search */}
            <button
              type="button"
              onClick={() => setIsSpotlightOpen(true)}
              className="h-9 w-9 xl:w-auto xl:px-2.5 rounded bg-[#091428]/90 hover:bg-[#102642] border border-[#1e3550] hover:border-[#0ac8b9]/70 text-[#f0e6d2] flex items-center justify-center gap-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Quick Search (Ctrl+K / Cmd+K)"
              aria-label="Open Quick Search"
            >
              <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#0ac8b9]" />
              <span className="hidden xl:inline text-[11px] text-[#a0b0c8]">Search</span>
              <kbd className="hidden xl:inline text-[9px] font-mono px-1 py-0.2 rounded bg-[#010a13] border border-[#1e3550] text-[#c89b3c]">
                ⌘K
              </kbd>
            </button>

            {/* Clickable Date & Weather HUD Control */}
            <div className="relative">
              <button
                type="button"
                id="hud-weather-date-btn"
                onClick={() => toggleMenu('weather')}
                className={`h-9 px-2 sm:px-2.5 rounded border text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  openMenu === 'weather'
                    ? 'bg-[#0f223d] border-[#0ac8b9] text-[#f0e6d2]'
                    : 'bg-[#091428]/90 hover:bg-[#102642] border-[#785a28]/60 hover:border-[#c89b3c] text-[#f0e6d2]'
                }`}
                title={`${monthName} ${wc.day || 1}, Yr ${wc.year || 997} · ${liveWeather.condition} (${displayTemp}) at ${getLocationName(partyLocId)}`}
                aria-expanded={openMenu === 'weather'}
              >
                <span className="text-sm leading-none">{liveWeather.icon}</span>
                <span className="hidden md:inline font-mono text-[11px] tabular-nums text-[#f0e6d2]">
                  {monthName.slice(0, 3)} {wc.day || 1}
                </span>
                <span className="font-mono text-[11px] font-bold tabular-nums text-[#0ac8b9]">
                  {displayTemp}
                </span>
                {activeHolidays.length > 0 && (
                  <span title={`Festival Today: ${activeHolidays[0].name}`} className="hidden sm:inline text-xs leading-none">
                    {activeHolidays[0].icon}
                  </span>
                )}
              </button>

              {openMenu === 'weather' && (
                <div className="fixed sm:absolute right-2.5 sm:right-0 top-[64px] sm:top-full sm:mt-2 w-[min(360px,calc(100vw-1.25rem))] max-h-[calc(100dvh-130px)] overflow-y-auto hextech-panel p-3.5 z-50 space-y-3 animate-fade-in">
                  <div className="flex items-start justify-between gap-2 border-b border-[#785a28]/45 pb-2.5">
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-[#c89b3c] truncate">
                        {getLocationName(partyLocId)} · {season.name}
                      </div>
                      <div className="text-sm font-display font-bold text-[#f0e6d2] flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span>{liveWeather.icon}</span>
                        <span>{liveWeather.condition}</span>
                        <span className="font-mono text-xs text-[#0ac8b9] tabular-nums">({displayTemp})</span>
                      </div>
                      <div className="text-[11px] font-mono text-[#a0b0c8] mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span>
                          {monthName} {wc.day || 1}, Yr {wc.year || 997} ({weekday.name.slice(0, 3)})
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {wc.timeOfDay || 'Morning'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleNextDay(e)}
                      className="px-2.5 py-1.5 rounded bg-[#010a13] hover:bg-[#102642] border border-[#c89b3c] text-[11px] font-mono font-bold text-[#f0e6d2] cursor-pointer whitespace-nowrap shrink-0"
                      title="Advance 1 Day"
                    >
                      +1 Day
                    </button>
                  </div>

                  {activeHolidays.length > 0 && (
                    <button
                      type="button"
                      onClick={(e) => handleNavJump(e, 'calendar')}
                      className="w-full p-2.5 rounded bg-[#1b1407] border border-[#c89b3c]/70 text-left text-xs text-[#f0e6d2] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span>{activeHolidays[0].icon}</span>
                        <span className="font-semibold truncate">Festival: {activeHolidays[0].name}</span>
                      </span>
                      <span className="text-[10px] text-[#c89b3c] shrink-0">View →</span>
                    </button>
                  )}

                  {/* Quick Month Selector */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#a0b0c8]">
                      Set Month (Season)
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {RUNETERRA_MONTH_NAMES.map((mName, idx) => {
                        const isCurrent = (wc.month || 1) === idx + 1;
                        return (
                          <button
                            key={mName}
                            type="button"
                            onClick={() => handleSelectMonth(idx)}
                            className={`text-[11px] px-2 py-1.5 rounded border text-left truncate transition-colors cursor-pointer ${
                              isCurrent
                                ? 'bg-[#c89b3c] text-[#010a13] font-bold border-[#f0e6d2]'
                                : 'bg-[#010a13] text-[#a0b0c8] hover:text-white border-[#1e3550] hover:border-[#c89b3c]/70'
                            }`}
                          >
                            {mName}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Weather Overrides */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#a0b0c8]">
                      Weather Override
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          saveCampaign({ weatherOverride: undefined, worldClock: { ...wc, weather: 'Auto' } });
                          showToast('Reverted to Auto Dynamic Regional Climate.');
                        }}
                        className={`text-[11px] px-2.5 py-1 rounded border cursor-pointer ${
                          !campaign.weatherOverride?.active && (!wc.weather || wc.weather === 'Auto' || wc.weather === 'Clear')
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-500/70 font-semibold'
                            : 'bg-[#010a13] text-[#a0b0c8] border-[#1e3550] hover:border-emerald-500/60'
                        }`}
                      >
                        Auto Climate
                      </button>
                      {WEATHER_OPTIONS.map((wOpt) => (
                        <button
                          key={wOpt}
                          type="button"
                          onClick={() => handleSelectWeather(wOpt)}
                          className={`text-[11px] px-2.5 py-1 rounded border cursor-pointer ${
                            wc.weather === wOpt
                              ? 'bg-[#0f223d] text-[#0ac8b9] border-[#0ac8b9] font-semibold'
                              : 'bg-[#010a13] text-[#a0b0c8] border-[#1e3550] hover:border-[#c89b3c]/60 hover:text-white'
                          }`}
                        >
                          {wOpt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Action Links */}
                  <div className="flex items-center gap-2 pt-2 border-t border-[#785a28]/40">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        setIsWeatherModalOpen(true);
                      }}
                      className="flex-1 py-2 px-2.5 rounded bg-[#010a13] hover:bg-[#102642] border border-[#0ac8b9]/60 text-[#0ac8b9] text-xs font-semibold cursor-pointer"
                    >
                      Climate &amp; History
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleNavJump(e, 'calendar')}
                      className="flex-1 py-2 px-2.5 rounded bg-[#010a13] hover:bg-[#102642] border border-[#785a28]/70 text-[#f0e6d2] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5 text-[#c89b3c]" />
                      <span>Full Calendar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Accessible Google Sign-In / Player Profile & VFX Customizer Chip */}
            {isGoogleSignedIn && user ? (
              <button
                type="button"
                id="hud-google-account-btn"
                onClick={() => setIsProfileModalOpen(true)}
                className="flex h-9 px-2 sm:px-2.5 rounded bg-[#091b2e]/95 hover:bg-[#102946] border border-[#0ac8b9]/70 hover:border-[#facc15] text-[#f0e6d2] items-center gap-1.5 text-xs transition-colors cursor-pointer shrink-0"
                title="Edit your Player Profile, Username, Avatar & Profile VFX"
              >
                <ProfileAvatarVfx
                  src={myCloudProfile?.avatarUrl || user.photoURL || ''}
                  name={myCloudProfile?.username || user.displayName || 'U'}
                  vfxId={myCloudProfile?.profileVfx}
                  sizeClass="w-6 h-6 text-[10px]"
                />
                <span
                  className={`hidden md:inline max-w-[100px] truncate text-[11px] font-semibold ${
                    getProfileVfxPreset(myCloudProfile?.profileVfx).nameGlowClass
                  }`}
                >
                  {myCloudProfile?.username || user.displayName?.split(' ')[0] || 'Profile'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                id="hud-google-signin-btn"
                disabled={signingInHud}
                onClick={async () => {
                  setSigningInHud(true);
                  try {
                    const signedUser = await loginWithGoogle();
                    if (signedUser) {
                      showToast(`Signed in as ${signedUser.displayName || signedUser.email}!`);
                    }
                  } catch (err: any) {
                    showToast(err?.message || 'Google Sign-In cancelled.');
                  } finally {
                    setSigningInHud(false);
                  }
                }}
                className="flex h-9 px-2.5 sm:px-3 rounded bg-gradient-to-r from-[#0d2a42] to-[#0b3844] hover:from-[#123a59] hover:to-[#0f4d5c] border border-[#0ac8b9] text-[#f0e6d2] hover:text-white items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-60 shadow-[0_0_14px_rgba(10,200,185,0.22)]"
                title="Sign in with Google to claim characters and customize your profile"
              >
                <LogIn className="w-3.5 h-3.5 text-[#0ac8b9] shrink-0" />
                <span className="text-[11px]">{signingInHud ? 'Signing in...' : 'Sign In'}</span>
              </button>
            )}

            {/* Quick Start Guide Icon */}
            {onOpenQuickStart && (
              <button
                type="button"
                id="hud-quick-start-btn"
                onClick={onOpenQuickStart}
                className="hidden sm:flex h-9 w-9 rounded bg-[#091428]/90 hover:bg-[#102642] border border-[#1e3550] hover:border-[#0ac8b9]/70 text-[#a0b0c8] hover:text-[#0ac8b9] items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Quick Start / New Player Guide"
                aria-label="Open Quick Start Guide"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            )}

            {/* Active Admin Crown (Strictly visible ONLY after hidden 3-click emblem code) */}
            {dmUnlocked && (
              <button
                type="button"
                id="header-dm-active-btn"
                onClick={(e) => handleNavJump(e, 'dm')}
                className={`hidden sm:flex h-9 px-2.5 rounded border items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                  activeSection === 'dm'
                    ? 'bg-[#2a1f0a] border-[#c89b3c] text-[#f0e6d2] shadow-[0_0_12px_rgba(200,155,60,0.35)]'
                    : 'bg-[#1a1409] hover:bg-[#2a1f0a] border-[#c89b3c]/70 text-[#c89b3c]'
                }`}
                title="Admin Console Active"
                aria-label="Open Admin Console"
              >
                <Crown className="w-3.5 h-3.5 text-[#facc15]" />
                <span className="hidden xl:inline text-[11px]">Admin</span>
              </button>
            )}

            {/* Settings Gear Dropdown (Secondary Utilities) */}
            <div className="relative">
              <button
                type="button"
                id="hud-settings-btn"
                onClick={() => toggleMenu('settings')}
                className={`h-9 w-9 rounded border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  openMenu === 'settings'
                    ? 'bg-[#0f223d] border-[#0ac8b9] text-[#0ac8b9]'
                    : 'bg-[#091428]/90 hover:bg-[#102642] border-[#1e3550] hover:border-[#c89b3c] text-[#a0b0c8] hover:text-[#f0e6d2]'
                }`}
                title="Settings, Saves, Theme, Patch Notes & Utilities"
                aria-label="Open Settings Menu"
                aria-expanded={openMenu === 'settings'}
              >
                <Settings className="w-4 h-4" />
              </button>

              {openMenu === 'settings' && (
                <div className="fixed sm:absolute right-2.5 sm:right-0 top-[64px] sm:top-full sm:mt-2 w-[min(264px,calc(100vw-1.25rem))] max-h-[calc(100dvh-130px)] overflow-y-auto hextech-panel p-1.5 z-50 divide-y divide-[#1e3550]/70 animate-fade-in">
                  <div className="px-2.5 py-1.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#c89b3c]">
                      Client &amp; Campaign Settings
                    </div>
                  </div>

                  {/* Save & Load */}
                  <div className="py-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={handleExportSave}
                      className="w-full text-left px-2.5 py-2.5 rounded text-xs text-[#f0e6d2] hover:bg-[#0d1c33] flex items-center gap-2.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#0ac8b9]" />
                      <span>Export Campaign Save (JSON)</span>
                    </button>
                    {dmUnlocked && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full text-left px-2.5 py-2.5 rounded text-xs text-[#f0e6d2] hover:bg-[#0d1c33] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#0ac8b9]" />
                        <span>Load Campaign Save (JSON)</span>
                      </button>
                    )}
                  </div>

                  {/* Appearance & Accessibility */}
                  <div className="py-1 space-y-0.5">
                    <button
                      type="button"
                      id="header-theme-btn"
                      onClick={toggleTheme}
                      className="w-full text-left px-2.5 py-2.5 rounded text-xs text-[#f0e6d2] hover:bg-[#0d1c33] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        {theme === 'dark' && <Moon className="w-3.5 h-3.5 text-[#c89b3c]" />}
                        {theme === 'light' && <Sun className="w-3.5 h-3.5 text-amber-400" />}
                        {theme === 'high-contrast' && <Eye className="w-3.5 h-3.5 text-[#0ac8b9]" />}
                        <span>Display Mode</span>
                      </span>
                      <span className="text-[10px] font-mono capitalize text-[#0ac8b9]">{theme}</span>
                    </button>

                    <button
                      type="button"
                      id="header-reduced-motion-btn"
                      onClick={() => {
                        toggleReducedMotion();
                        showToast(
                          !reducedMotion
                            ? 'Reduced Motion enabled — Hextech VFX animations paused.'
                            : 'Hextech UI VFX animations enabled.'
                        );
                      }}
                      className="w-full text-left px-2.5 py-2.5 rounded text-xs text-[#f0e6d2] hover:bg-[#0d1c33] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Zap className="w-3.5 h-3.5 text-[#0ac8b9]" />
                        <span>UI VFX &amp; Motion</span>
                      </span>
                      <span className="text-[10px] font-mono text-[#0ac8b9]">
                        {vfxDisabled ? 'Reduced' : 'Active'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleNavJump(e, 'ui')}
                      className="w-full text-left px-2.5 py-2.5 rounded text-xs text-[#f0e6d2] hover:bg-[#0d1c33] flex items-center gap-2.5 cursor-pointer"
                    >
                      <Palette className="w-3.5 h-3.5 text-[#c89b3c]" />
                      <span>Custom UI &amp; VFX Particles</span>
                    </button>
                  </div>

                  {/* Updates, Help, Sync & Menu */}
                  <div className="py-1 space-y-0.5">
                    <button
                      type="button"
                      id="header-help-admin-btn"
                      onClick={() => {
                        setOpenMenu(null);
                        setIsHelpModalOpen(true);
                      }}
                      className="w-full text-left px-2.5 py-2.5 rounded text-xs text-[#0ac8b9] hover:bg-[#0d1c33] flex items-center gap-2.5 cursor-pointer font-semibold"
                    >
                      <LifeBuoy className="w-3.5 h-3.5 text-[#0ac8b9]" />
                      <span>Help &amp; Contact Admin</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleNavJump(e, 'updates')}
                      className="w-full text-left px-2.5 py-2.5 rounded text-xs text-[#f0e6d2] hover:bg-[#0d1c33] flex items-center gap-2.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#0ac8b9]" />
                      <span>Patch Notes &amp; Realm Updates</span>
                    </button>

                    {dmUnlocked && (
                      <button
                        type="button"
                        id="starter-sync-btn"
                        onClick={handleSyncStarter}
                        className="w-full text-left px-2.5 py-2.5 rounded text-xs text-[#f0e6d2] hover:bg-[#0d1c33] flex items-center gap-2.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#c89b3c]" />
                        <span>Re-sync Runeterra Starter Pack</span>
                      </button>
                    )}

                    {dmUnlocked && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => handleNavJump(e, 'dm')}
                          className="sm:hidden w-full text-left px-2.5 py-2.5 rounded text-xs text-[#facc15] hover:bg-[#0d1c33] flex items-center gap-2.5 cursor-pointer"
                        >
                          <Crown className="w-3.5 h-3.5 text-[#facc15]" />
                          <span>Open Admin Console</span>
                        </button>
                        <button
                          type="button"
                          id="header-dm-lock-btn"
                          onClick={() => {
                            lockDmScreen();
                            if (activeSection === 'dm') setActiveSection('characters');
                            setOpenMenu(null);
                            showToast('Admin Console locked.');
                          }}
                          className="w-full text-left px-2.5 py-2.5 rounded text-xs text-red-300 hover:bg-red-950/40 flex items-center gap-2.5 cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5 text-red-400" />
                          <span>Lock Admin Console</span>
                        </button>
                      </>
                    )}

                    {onOpenMainMenu && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onOpenMainMenu();
                        }}
                        className="w-full text-left px-2.5 py-2.5 rounded text-xs text-[#a0b0c8] hover:text-white hover:bg-[#0d1c33] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5 text-[#c89b3c]" />
                        <span>Return to Title Menu</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Unified Full Navigation Drawer (Desktop, Tablet & Mobile) */}
        {openMenu === 'menu' && (
          <>
            {/* Tap-outside dimmed backdrop */}
            <div
              className="fixed inset-x-0 top-[58px] sm:top-[64px] bottom-0 bg-[#010a13]/70 backdrop-blur-[2px] z-40"
              onClick={() => setOpenMenu(null)}
              aria-hidden="true"
            />
            <nav
              aria-label="Main Navigation Menu"
              className="relative z-50 bg-[#010a13]/98 border-b border-[#785a28] shadow-[0_20px_48px_rgba(1,10,19,0.95)] max-h-[calc(100dvh-118px)] md:max-h-[calc(100dvh-76px)] overflow-y-auto overscroll-contain animate-fade-in"
            >
              <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-3.5 sm:py-4 space-y-3.5">
                {/* Drawer Top Utility Strip: Quick DM/Guide */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1e3550]">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#c89b3c]">
                    Runeterra Navigation
                  </span>
                  <div className="flex items-center gap-2">
                    {dmUnlocked && (
                      <button
                        type="button"
                        onClick={(e) => handleNavJump(e, 'dm')}
                        className="sm:hidden min-h-[38px] px-2.5 py-1.5 rounded bg-[#1a1409] border border-[#c89b3c]/70 text-[#facc15] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        <span>Admin</span>
                      </button>
                    )}
                    {onOpenQuickStart && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onOpenQuickStart();
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded bg-[#091428] hover:bg-[#102642] border border-[#0ac8b9]/60 text-[#0ac8b9] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>Guide</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Primary Core Tabs Row: Heroes, Solo Play, Co-op Story, Arena, Villains */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <button
                    type="button"
                    onClick={(e) => handleNavJump(e, 'characters')}
                    className={`min-h-[44px] px-3 py-2.5 rounded text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      activeSection === 'characters'
                        ? 'bg-[#0f223d] text-[#0ac8b9] border border-[#0ac8b9]/75 shadow-[0_0_12px_rgba(10,200,185,0.16)]'
                        : 'bg-[#091428] hover:bg-[#0f223d]/80 text-[#f0e6d2] border border-[#1e3550] hover:border-[#c89b3c]/70'
                    }`}
                  >
                    <Shield className="w-4 h-4 text-[#0ac8b9] shrink-0" />
                    <span className="truncate">Heroes</span>
                  </button>
                  <button
                    type="button"
                    id="nav-drawer-solo"
                    onClick={(e) => handleNavJump(e, 'solo')}
                    className={`min-h-[44px] px-3 py-2.5 rounded text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      activeSection === 'solo'
                        ? 'bg-[#0c2d29] text-emerald-200 border border-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.28)]'
                        : 'bg-gradient-to-r from-[#0b2321] to-[#091428] hover:from-[#103532] hover:to-[#0f223d] text-emerald-200 border border-emerald-500/60'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span className="truncate">Solo Play</span>
                  </button>
                  <button
                    type="button"
                    id="nav-drawer-coop"
                    onClick={(e) => handleNavJump(e, 'coop')}
                    className={`min-h-[44px] px-3 py-2.5 rounded text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      activeSection === 'coop'
                        ? 'bg-[#22123d] text-violet-200 border border-violet-400 shadow-[0_0_14px_rgba(167,139,250,0.3)]'
                        : 'bg-gradient-to-r from-[#180d2c] to-[#091428] hover:from-[#261445] hover:to-[#0f223d] text-violet-200 border border-violet-500/60'
                    }`}
                  >
                    <Users className="w-4 h-4 text-violet-300 shrink-0" />
                    <span className="truncate">Co-op Story</span>
                  </button>
                  <button
                    type="button"
                    id="nav-tab-battle"
                    onClick={(e) => handleNavJump(e, 'battle')}
                    className={`min-h-[44px] px-3 py-2.5 rounded text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      activeSection === 'battle'
                        ? 'bg-[#0f223d] text-[#0ac8b9] border border-[#0ac8b9]/75 shadow-[0_0_12px_rgba(10,200,185,0.16)]'
                        : 'bg-[#091428] hover:bg-[#0f223d]/80 text-[#f0e6d2] border border-[#1e3550] hover:border-[#c89b3c]/70'
                    }`}
                  >
                    <Swords className="w-4 h-4 text-[#c89b3c] shrink-0" />
                    <span className="truncate">Arena</span>
                  </button>
                  <button
                    type="button"
                    id="nav-tab-villains"
                    onClick={(e) => handleNavJump(e, 'villains')}
                    className={`min-h-[44px] px-3 py-2.5 rounded text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer col-span-2 sm:col-span-1 ${
                      activeSection === 'villains'
                        ? 'bg-[#1f0c14] text-red-300 border border-red-500/75 shadow-[0_0_12px_rgba(239,68,68,0.18)]'
                        : 'bg-[#091428] hover:bg-[#1a0d14] text-[#f0e6d2] border border-[#1e3550] hover:border-red-500/60'
                    }`}
                  >
                    <Skull className="w-4 h-4 text-red-400 shrink-0" />
                    <span className="truncate">Villains</span>
                  </button>
                </div>

                {/* Season Trailers */}
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    id="nav-tab-trailers"
                    onClick={(e) => handleNavJump(e, 'trailers')}
                    className={`min-h-[44px] px-3 py-2.5 rounded text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      activeSection === 'trailers'
                        ? 'bg-[#1f1033] text-fuchsia-200 border border-fuchsia-400 shadow-[0_0_14px_rgba(192,132,252,0.22)]'
                        : 'bg-gradient-to-r from-[#1a0f2b] to-[#091428] hover:from-[#26153f] hover:to-[#0f223d] text-fuchsia-200 border border-purple-500/50'
                    }`}
                  >
                    <Film className="w-4 h-4 text-fuchsia-300 shrink-0" />
                    <span>Season Trailers</span>
                  </button>
                </div>

                {/* Atlas & Realm + Downtime & Trade */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 lg:gap-5">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[#c89b3c] mb-2">
                      Atlas &amp; Realm
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {ATLAS_SECTIONS.map((sec) => {
                        const isActive = activeSection === sec.id;
                        return (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={(e) => handleNavJump(e, sec.id)}
                            className={`min-h-[42px] px-3 py-2 rounded text-xs sm:text-[13px] text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[#0f223d] text-[#0ac8b9] border border-[#0ac8b9]/70 font-semibold'
                                : 'bg-[#091428] hover:bg-[#0d1c33] text-[#f0e6d2]/90 hover:text-white border border-[#1e3550] hover:border-[#c89b3c]/60'
                            }`}
                          >
                            <span className="truncate">{sec.label}</span>
                            {isActive && <Check className="w-3.5 h-3.5 text-[#0ac8b9] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[#c89b3c] mb-2">
                      Downtime &amp; Trade
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {DOWNTIME_SECTIONS.map((sec) => {
                        const isActive = activeSection === sec.id;
                        return (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={(e) => handleNavJump(e, sec.id)}
                            className={`min-h-[42px] px-3 py-2 rounded text-xs sm:text-[13px] text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[#0f223d] text-[#0ac8b9] border border-[#0ac8b9]/70 font-semibold'
                                : 'bg-[#091428] hover:bg-[#0d1c33] text-[#f0e6d2]/90 hover:text-white border border-[#1e3550] hover:border-[#c89b3c]/60'
                            }`}
                          >
                            <span className="truncate">{sec.label}</span>
                            <span className="flex items-center gap-1.5 shrink-0">
                              {sec.id === 'whispers' && secretWhispersCount > 0 && (
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono tabular-nums bg-violet-950 text-violet-200 border border-violet-500/60">
                                  {secretWhispersCount}
                                </span>
                              )}
                              {isActive && <Check className="w-3.5 h-3.5 text-[#0ac8b9]" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Compendium Section with Filter */}
                <div className="pt-1 border-t border-[#1e3550]/70">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2 mt-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#c89b3c]">
                      Compendium
                    </span>
                    <input
                      type="text"
                      placeholder="Filter compendium..."
                      value={compendiumFilter}
                      onChange={(e) => setCompendiumFilter(e.target.value)}
                      className="bg-[#091428] border border-[#1e3550] focus:border-[#0ac8b9] text-xs text-[#f0e6d2] placeholder-[#7e91ab] px-2.5 py-1.5 rounded focus:outline-none w-44 sm:w-56"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                    {filteredCompendium.map((sec) => {
                      const isActive = activeSection === sec.id;
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={(e) => handleNavJump(e, sec.id)}
                          className={`min-h-[42px] px-3 py-2 rounded text-xs sm:text-[13px] text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#0f223d] text-[#0ac8b9] border border-[#0ac8b9]/70 font-semibold'
                              : 'bg-[#091428] hover:bg-[#0d1c33] text-[#f0e6d2]/90 hover:text-white border border-[#1e3550] hover:border-[#c89b3c]/60'
                          }`}
                        >
                          <span className="truncate">{sec.label}</span>
                          {isActive && <Check className="w-3.5 h-3.5 text-[#0ac8b9] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </nav>
          </>
        )}
      </header>

      {/* Mobile Direct Bottom Navigation Dock (Thumb-Zone 1-Tap Access) */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#010a13]/96 backdrop-blur-md border-t border-[#785a28]/80 shadow-[0_-6px_22px_rgba(1,10,19,0.9)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="h-14 grid grid-cols-5">
          <button
            type="button"
            onClick={(e) => handleNavJump(e, 'characters')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
              activeSection === 'characters' ? 'text-[#0ac8b9] bg-[#091428]/90' : 'text-[#a0b0c8] hover:text-[#f0e6d2]'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Heroes</span>
          </button>

          <button
            type="button"
            id="mobile-dock-villains-btn"
            onClick={(e) => handleNavJump(e, 'villains')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
              activeSection === 'villains' ? 'text-red-400 bg-[#1a0b10]/90' : 'text-[#a0b0c8] hover:text-red-300'
            }`}
          >
            <Skull className="w-4 h-4" />
            <span>Villains</span>
          </button>

          <button
            type="button"
            onClick={(e) => handleNavJump(e, 'map')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
              activeAtlasItem ? 'text-[#0ac8b9] bg-[#091428]/90' : 'text-[#a0b0c8] hover:text-[#f0e6d2]'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            <span>Map</span>
          </button>

          <button
            type="button"
            onClick={(e) => handleNavJump(e, 'equipment')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
              activeCompendiumItem ? 'text-[#0ac8b9] bg-[#091428]/90' : 'text-[#a0b0c8] hover:text-[#f0e6d2]'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Codex</span>
          </button>

          <button
            type="button"
            onClick={() => toggleMenu('menu')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
              openMenu === 'menu' || activeDowntimeItem || activeSeasonItem
                ? 'text-[#c89b3c] bg-[#091428]/90'
                : 'text-[#a0b0c8] hover:text-[#f0e6d2]'
            }`}
          >
            {openMenu === 'menu' ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Modals wired directly to HUD */}
      <PlayerProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} />
      <SpotlightSearchModal isOpen={isSpotlightOpen} onClose={() => setIsSpotlightOpen(false)} />
      <WeatherModal isOpen={isWeatherModalOpen} onClose={() => setIsWeatherModalOpen(false)} />
      <HelpSupportModal
        isOpen={isHelpModalOpen}
        onClose={() => setIsHelpModalOpen(false)}
        onToast={showToast}
      />
    </>
  );
};
