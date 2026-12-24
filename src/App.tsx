import React, { ComponentType, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { CampaignProvider, useCampaign } from './context/CampaignContext';
import { MusicProvider } from './context/MusicContext';
import { MainMenu } from './components/MainMenu';
import { Header } from './components/Header';
import { CharactersTab } from './components/CharactersTab';
import { DmUnlockModal } from './components/DmUnlockModal';
import { MusicPlayerWidget } from './components/MusicPlayerWidget';

function lazyWithRetry<T extends ComponentType<any>>(
  loader: () => Promise<{ default: T }>,
  retries = 2
) {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await loader();
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
        }
      }
    }
    throw lastError;
  });
}

const LoreQuoteTransition = lazyWithRetry(() =>
  import('./components/LoreQuoteTransition').then((m) => ({ default: m.LoreQuoteTransition }))
);
const QuickStartGuideModal = lazyWithRetry(() =>
  import('./components/QuickStartGuideModal').then((m) => ({ default: m.QuickStartGuideModal }))
);
const CampaignTab = lazyWithRetry(() =>
  import('./components/CampaignTab').then((m) => ({ default: m.CampaignTab }))
);
const WorldMapTab = lazyWithRetry(() =>
  import('./components/WorldMapTab').then((m) => ({ default: m.WorldMapTab }))
);
const CompendiumTab = lazyWithRetry(() =>
  import('./components/CompendiumTab').then((m) => ({ default: m.CompendiumTab }))
);
const LootChestTab = lazyWithRetry(() =>
  import('./components/LootChestTab').then((m) => ({ default: m.LootChestTab }))
);
const UiCustomizerTab = lazyWithRetry(() =>
  import('./components/UiCustomizerTab').then((m) => ({ default: m.UiCustomizerTab }))
);
const DMScreenTab = lazyWithRetry(() =>
  import('./components/DMScreenTab').then((m) => ({ default: m.DMScreenTab }))
);
const SecretWhispersTab = lazyWithRetry(() =>
  import('./components/SecretWhispersTab').then((m) => ({ default: m.SecretWhispersTab }))
);
const CraftingWorkshopTab = lazyWithRetry(() =>
  import('./components/CraftingWorkshopTab').then((m) => ({ default: m.CraftingWorkshopTab }))
);
const CookTab = lazyWithRetry(() => import('./components/CookTab').then((m) => ({ default: m.CookTab })));
const TavernTab = lazyWithRetry(() =>
  import('./components/TavernTab').then((m) => ({ default: m.TavernTab }))
);
const UpdatesTab = lazyWithRetry(() =>
  import('./components/UpdatesTab').then((m) => ({ default: m.UpdatesTab }))
);
const CalendarTab = lazyWithRetry(() =>
  import('./components/CalendarTab').then((m) => ({ default: m.CalendarTab }))
);
const VillainsTab = lazyWithRetry(() =>
  import('./components/VillainsTab').then((m) => ({ default: m.VillainsTab }))
);
const BattleTab = lazyWithRetry(() =>
  import('./components/BattleTab').then((m) => ({ default: m.BattleTab }))
);
const SeasonTrailersTab = lazyWithRetry(() =>
  import('./components/SeasonTrailersTab').then((m) => ({ default: m.SeasonTrailersTab }))
);
const WantedPostersTab = lazyWithRetry(() =>
  import('./components/WantedPostersTab').then((m) => ({ default: m.WantedPostersTab }))
);
const PartyTrophyRoomTab = lazyWithRetry(() =>
  import('./components/PartyTrophyRoomTab').then((m) => ({ default: m.PartyTrophyRoomTab }))
);
const BlackMarketAuctionTab = lazyWithRetry(() =>
  import('./components/BlackMarketAuctionTab').then((m) => ({ default: m.BlackMarketAuctionTab }))
);
const SoloPlayMode = lazyWithRetry(() =>
  import('./components/SoloPlayMode').then((m) => ({ default: m.SoloPlayMode }))
);
const CoopMultiplayerMode = lazyWithRetry(() =>
  import('./components/coop/CoopMultiplayerMode').then((m) => ({ default: m.CoopMultiplayerMode }))
);
const LiveCampaignEventsOverlay = lazyWithRetry(() =>
  import('./components/LiveCampaignEventsOverlay').then((m) => ({ default: m.LiveCampaignEventsOverlay }))
);
const FloatingDiceWidget = lazyWithRetry(() =>
  import('./components/FloatingDiceWidget').then((m) => ({ default: m.FloatingDiceWidget }))
);
const VfxParticles = lazyWithRetry(() =>
  import('./components/VfxParticles').then((m) => ({ default: m.VfxParticles }))
);
const SessionHubModal = lazyWithRetry(() =>
  import('./components/SessionHubModal').then((m) => ({ default: m.SessionHubModal }))
);
const SessionLiveBanner = lazyWithRetry(() =>
  import('./components/SessionLiveBanner').then((m) => ({ default: m.SessionLiveBanner }))
);
const SessionDmControlPanel = lazyWithRetry(() =>
  import('./components/SessionDmControlPanel').then((m) => ({ default: m.SessionDmControlPanel }))
);

const TabLoadingFallback: React.FC = () => (
  <div className="hextech-panel p-8 flex items-center justify-center gap-3 text-xs font-mono text-[#0ac8b9] my-6">
    <span className="w-2.5 h-2.5 rounded-full bg-[#0ac8b9] animate-ping" />
    <span>Loading Runeterra module...</span>
  </div>
);

interface RuneterraMainProps {
  soloSessionKey: number;
  standaloneModeSource: 'menu' | 'client';
  onReturnToMenu: () => void;
}

const RuneterraMain: React.FC<RuneterraMainProps> = ({
  soloSessionKey,
  standaloneModeSource,
  onReturnToMenu,
}) => {
  const {
    activeSection,
    setActiveSection,
    showToast,
    starterImported,
    dmUnlocked,
    setGameMode,
    activeSession,
  } = useCampaign();
  const videoRef = useRef<HTMLVideoElement>(null);
  const syncToastShownRef = useRef(false);

  const [isQuickStartOpen, setIsQuickStartOpen] = useState(false);
  const [openWizardSignal, setOpenWizardSignal] = useState(0);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.play().catch(() => {
      // Fallback for strict browser autoplay policies
    });
  }, []);

  // Keep gameMode strictly synced with the active screen/section
  useEffect(() => {
    if (activeSection === 'solo') {
      setGameMode('solo');
      setIsQuickStartOpen(false);
    } else if (activeSection === 'coop') {
      setGameMode('coop');
      setIsQuickStartOpen(false);
    } else {
      setGameMode('hosted');
    }
  }, [activeSection, setGameMode]);

  // Block unauthorized access to DM route if admin session is locked
  // and block Season Pass route outside Solo Play
  useEffect(() => {
    if (activeSection === 'dm' && !dmUnlocked) {
      setActiveSection('characters');
    } else if (activeSection === 'battlepass') {
      setActiveSection('characters');
    }
  }, [activeSection, dmUnlocked, setActiveSection]);

  // Brief 3-second auto-dismissing toast replacing the old permanent compendium banner
  useEffect(() => {
    if (!syncToastShownRef.current && starterImported) {
      syncToastShownRef.current = true;
      showToast('Runeterra Compendium Synchronized — Regions, Classes, Spells & Villains ready.');
    }
  }, [starterImported, showToast]);

  const isStandaloneView = activeSection === 'solo' || activeSection === 'coop';

  return (
    <div className="min-h-screen text-[#f0e6d2] relative flex flex-col font-sans selection:bg-[#c89b3c]/40 selection:text-white bg-transparent">
      {/* Immersive Runeterra Scenic Video Wallpaper */}
      <div
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#010a13]"
        aria-hidden="true"
      >
        <video
          ref={videoRef}
          src="/assets/aistudio/gemini_generated_video_ee461f43_77f11e87.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onCanPlay={(e) => {
            const v = e.currentTarget;
            v.muted = true;
            if (v.paused) {
              v.play().catch(() => {});
            }
          }}
          className="w-full h-full object-cover object-center brightness-[0.82] contrast-[1.08]"
        />
        {/* Authentic League Hextech deep obsidian/navy vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#010a13]/90 via-[#091428]/45 to-[#010a13]/60 pointer-events-none" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Unified League of Legends Hextech Top HUD with Centered Emblem */}
        <Suspense fallback={<div className="h-[58px] sm:h-[64px] bg-[#010a13]/90 border-b border-[#785a28]/40" />}>
          <Header
            onOpenMainMenu={onReturnToMenu}
            onOpenQuickStart={() => setIsQuickStartOpen(true)}
          />
        </Suspense>

        {/* Main Content Area */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-4 sm:pt-6 pb-24 md:pb-16">
          {/* Live Hosted Session Stage Banner (DM-controlled chapters, NPCs, encounters & rolls) */}
          {!isStandaloneView && activeSession && (
            <Suspense fallback={null}>
              <SessionLiveBanner onLeaveSession={onReturnToMenu} />
            </Suspense>
          )}

          <Suspense fallback={<TabLoadingFallback />}>
            {activeSection === 'characters' && (
              <CharactersTab
                onOpenQuickStart={() => setIsQuickStartOpen(true)}
                openWizardSignal={openWizardSignal}
              />
            )}
            {activeSection === 'villains' && <VillainsTab />}
            {activeSection === 'battle' && <BattleTab />}
            {activeSection === 'trailers' && <SeasonTrailersTab />}
            {activeSection === 'campaign' && <CampaignTab />}
            {activeSection === 'map' && <WorldMapTab />}
            {activeSection === 'calendar' && <CalendarTab />}
            {activeSection === 'cook' && <CookTab />}
            {activeSection === 'workshop' && <CraftingWorkshopTab />}
            {activeSection === 'tavern' && <TavernTab />}
            {activeSection === 'whispers' && <SecretWhispersTab />}
            {activeSection === 'loot' && <LootChestTab />}
            {activeSection === 'wanted' && <WantedPostersTab />}
            {activeSection === 'trophies' && <PartyTrophyRoomTab />}
            {activeSection === 'blackmarket' && <BlackMarketAuctionTab />}
            {activeSection === 'updates' && <UpdatesTab />}
            {activeSection === 'ui' && <UiCustomizerTab />}
            {activeSection === 'dm' && dmUnlocked && <DMScreenTab />}

            {activeSection === 'solo' && (
              <SoloPlayMode
                key={`solo-session-${soloSessionKey}`}
                onExit={() =>
                  standaloneModeSource === 'menu' ? onReturnToMenu() : setActiveSection('characters')
                }
              />
            )}
            {activeSection === 'coop' && (
              <CoopMultiplayerMode
                onExit={() =>
                  standaloneModeSource === 'menu' ? onReturnToMenu() : setActiveSection('characters')
                }
              />
            )}
            {['search', 'equipment', 'races', 'classes', 'spells', 'schools', 'jobs', 'lore', 'religions', 'rules'].includes(activeSection) && (
              <CompendiumTab kind={activeSection} />
            )}
          </Suspense>
        </main>

        {/* Beginner-Friendly Quick Start / New Player Guide Modal */}
        {isQuickStartOpen && (
          <Suspense fallback={null}>
            <QuickStartGuideModal
              isOpen={isQuickStartOpen}
              onClose={() => setIsQuickStartOpen(false)}
              onStartWizard={() => setOpenWizardSignal((n) => n + 1)}
            />
          </Suspense>
        )}

        {/* Global Live Campaign Events Overlay (Puzzles, Weapon Whispers, Corruption Static, Auctions) */}
        <Suspense fallback={null}>
          <LiveCampaignEventsOverlay />
        </Suspense>

        {/* Session-Scoped Floating DM Control Panel — strictly visible ONLY to session.hostId */}
        {!isStandaloneView && activeSession && (
          <Suspense fallback={null}>
            <SessionDmControlPanel />
          </Suspense>
        )}

        {/* Floating Action Button - 3D Dice Roller & Coin Oracle */}
        <Suspense fallback={null}>
          <FloatingDiceWidget />
        </Suspense>

        {/* VFX & Hextech Toast Layer */}
        <Suspense fallback={null}>
          <VfxParticles />
        </Suspense>
      </div>
    </div>
  );
};

const AppFlow: React.FC = () => {
  const {
    setActiveSection,
    showDmModal,
    setShowDmModal,
    gameMode,
    setGameMode,
    enterHostedSession,
    leaveHostedSession,
  } = useCampaign();
  const [screenMode, setScreenMode] = useState<'menu' | 'lore' | 'campaign'>('menu');
  const [soloSessionKey, setSoloSessionKey] = useState<number>(0);
  const [standaloneModeSource, setStandaloneModeSource] = useState<'menu' | 'client'>('client');
  const [sessionHubOpen, setSessionHubOpen] = useState(false);
  const [sessionHubTab, setSessionHubTab] = useState<'host' | 'join'>('host');
  const [pendingInviteCode, setPendingInviteCode] = useState('');
  const pendingEntryTargetRef = useRef<'characters' | 'solo' | 'coop'>('characters');

  // Auto-open Session Hub on "Join Session" if launched via ?invite=CODE or ?session=CODE link
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const code = (params.get('invite') || params.get('session') || '')
        .replace(/[^a-zA-Z0-9]/g, '')
        .toUpperCase()
        .slice(0, 6);
      if (code.length === 6) {
        setPendingInviteCode(code);
        setSessionHubTab('join');
        setSessionHubOpen(true);
      }
    } catch {
      // ignore invalid URL search
    }
  }, []);

  // If kicked or session closed in real time, return to Main Menu cleanly
  useEffect(() => {
    if (screenMode === 'campaign' && gameMode === 'menu') {
      setScreenMode('menu');
    }
  }, [screenMode, gameMode]);

  // Clicking "Enter Runeterra" opens the Hextech Session Hub modal
  const handleOpenSessionHub = () => {
    setSessionHubTab('host');
    setSessionHubOpen(true);
  };

  const handleEnterHostedSession = (session: Parameters<typeof enterHostedSession>[0]) => {
    setSessionHubOpen(false);
    setPendingInviteCode('');
    try {
      if (window.location.search.includes('invite=') || window.location.search.includes('session=')) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    } catch {
      // ignore history errors
    }
    enterHostedSession(session);
    setStandaloneModeSource('client');
    pendingEntryTargetRef.current = 'characters';
    setActiveSection('characters');
    setScreenMode('lore');
  };

  const handleEnterSoloPlay = () => {
    leaveHostedSession();
    setSessionHubOpen(false);
    setStandaloneModeSource('menu');
    pendingEntryTargetRef.current = 'solo';
    setGameMode('solo');
    setSoloSessionKey((k) => k + 1);
    setActiveSection('solo');
    setScreenMode('campaign');
  };

  const handleEnterCoopPlay = () => {
    leaveHostedSession();
    setSessionHubOpen(false);
    setStandaloneModeSource('menu');
    pendingEntryTargetRef.current = 'coop';
    setGameMode('coop');
    setActiveSection('coop');
    setScreenMode('campaign');
  };

  const handleLoreComplete = () => {
    const target = pendingEntryTargetRef.current || 'characters';
    setActiveSection(target);
    if (target === 'solo') {
      setGameMode('solo');
      setSoloSessionKey((k) => k + 1);
    } else if (target === 'coop') {
      setGameMode('coop');
    } else {
      setGameMode('hosted');
    }
    setScreenMode('campaign');
  };

  const handleReturnToMenu = () => {
    leaveHostedSession();
    setGameMode('menu');
    setStandaloneModeSource('client');
    pendingEntryTargetRef.current = 'characters';
    setActiveSection('characters');
    setScreenMode('menu');
  };

  return (
    <>
      {screenMode === 'menu' && (
        <MainMenu
          onBegin={handleOpenSessionHub}
          onBeginSolo={handleEnterSoloPlay}
          onBeginCoop={handleEnterCoopPlay}
          disableEnterShortcut={sessionHubOpen}
        />
      )}

      {screenMode === 'lore' && (
        <Suspense fallback={<div className="fixed inset-0 bg-[#050810]" />}>
          <LoreQuoteTransition onComplete={handleLoreComplete} />
        </Suspense>
      )}

      {screenMode === 'campaign' && (
        <RuneterraMain
          soloSessionKey={soloSessionKey}
          standaloneModeSource={standaloneModeSource}
          onReturnToMenu={handleReturnToMenu}
        />
      )}

      {/* Session Hub Modal Overlay — Host New Session / Join Session */}
      {sessionHubOpen && (
        <Suspense fallback={null}>
          <SessionHubModal
            isOpen={sessionHubOpen}
            initialTab={sessionHubTab}
            initialInviteCode={pendingInviteCode}
            onClose={() => setSessionHubOpen(false)}
            onEnterSession={handleEnterHostedSession}
            onSwitchToSolo={handleEnterSoloPlay}
          />
        </Suspense>
      )}

      {/* Global hidden Admin Code modal — only triggered via 3 clicks on the app emblem */}
      <DmUnlockModal isOpen={showDmModal} onClose={() => setShowDmModal(false)} />

      {/* Single Universal Soundtrack Control Widget accessible across the entire app */}
      <MusicPlayerWidget universal />
    </>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CampaignProvider>
          <MusicProvider>
            <AppFlow />
          </MusicProvider>
        </CampaignProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
