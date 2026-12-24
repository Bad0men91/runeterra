import React, { useRef, useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useCampaign } from '../context/CampaignContext';
import { useAuth } from '../context/AuthContext';
import { useMusic } from '../context/MusicContext';
import { CoopPlayerProfile } from '../types';
import { ProfileAvatarVfx, getProfileVfxPreset } from '../utils/profileVfx';
import { PlayerProfileModal } from './PlayerProfileModal';
import { HelpSupportModal } from './HelpSupportModal';
import { Compass, Shield, Sword, ChevronRight, BookOpen, Users, LogIn, Sparkles, LifeBuoy } from 'lucide-react';

interface MainMenuProps {
  onBegin: () => void;
  onBeginSolo?: () => void;
  onBeginCoop?: () => void;
  disableEnterShortcut?: boolean;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  onBegin,
  onBeginSolo,
  onBeginCoop,
  disableEnterShortcut = false,
}) => {
  const { characters, campaign, triggerBurst, dmUnlocked, setShowDmModal, showToast } = useCampaign();
  const { user, isGoogleSignedIn, loginWithGoogle } = useAuth();
  const { playMusic, isPlaying } = useMusic();
  const videoRef = useRef<HTMLVideoElement>(null);
  const retryCountRef = useRef<number>(0);
  const [emblemClicks, setEmblemClicks] = useState(0);
  const [signingIn, setSigningIn] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [cloudProfile, setCloudProfile] = useState<CoopPlayerProfile | null>(null);

  useEffect(() => {
    if (!isGoogleSignedIn || !user) {
      setCloudProfile(null);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'coopProfiles', user.uid),
      (snap) => {
        if (snap.exists()) {
          setCloudProfile({ ...(snap.data() as CoopPlayerProfile), uid: snap.id });
        } else {
          setCloudProfile(null);
        }
      },
      () => {}
    );
    return () => unsub();
  }, [isGoogleSignedIn, user?.uid]);

  const handleEmblemTap = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 6, spread: 24, colors: ['#0ac8b9', '#c89b3c'] });
    const next = emblemClicks + 1;
    setEmblemClicks(next);
    if (next >= 3 && !dmUnlocked) {
      setShowDmModal(true);
      setEmblemClicks(0);
    }
    window.setTimeout(() => setEmblemClicks(0), 2500);
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const tryPlay = () => {
      if (!video) return;
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.play().catch(() => {
        // Retry once user interacts with the page if browser strictly deferred autoplay
      });
    };

    tryPlay();

    const handleUserGesture = () => {
      if (video.paused) {
        tryPlay();
      }
    };

    window.addEventListener('pointerdown', handleUserGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUserGesture);
    };
  }, []);

  const handleVideoError = () => {
    const video = videoRef.current;
    if (!video || retryCountRef.current >= 2) return;
    retryCountRef.current += 1;
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.muted = true;
        videoRef.current.load();
        videoRef.current.play().catch(() => {});
      }
    }, 600);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disableEnterShortcut || profileModalOpen || helpModalOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Enter') {
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disableEnterShortcut, profileModalOpen, helpModalOpen]);

  const handleStart = (e?: React.MouseEvent) => {
    if (e) {
      triggerBurst(e.clientX, e.clientY, { count: 18, spread: 45 });
    }
    if (!isPlaying) {
      playMusic();
    }
    onBegin();
  };

  const handleStartSolo = (e?: React.MouseEvent) => {
    if (e) {
      triggerBurst(e.clientX, e.clientY, { count: 18, spread: 45 });
    }
    if (!isPlaying) {
      playMusic();
    }
    if (onBeginSolo) {
      onBeginSolo();
    } else {
      onBegin();
    }
  };

  const handleStartCoop = (e?: React.MouseEvent) => {
    if (e) {
      triggerBurst(e.clientX, e.clientY, { count: 18, spread: 45 });
    }
    if (!isPlaying) {
      playMusic();
    }
    if (onBeginCoop) {
      onBeginCoop();
    } else {
      onBegin();
    }
  };

  const currentPartyCount = characters.length;
  const currentMonth = campaign.worldClock?.month || 8;
  const currentYear = campaign.worldClock?.year || 997;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#050a14] text-[#f0e6d2] select-none">
      {/* Fullscreen Runeterra Intro Video Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 bg-gradient-to-b from-[#071124] via-[#050a14] to-[#01050b]">
        <video
          ref={videoRef}
          src="/assets/aistudio/gemini_generated_video_c6770871_2db0be2b.mp4"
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
          onError={handleVideoError}
          className="w-full h-full object-cover object-center brightness-[0.95] contrast-[1.06]"
        />

        {/* Subtle Runeterra atmospheric vignette keeping the champions and title animation crystal clear */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050a14]/90 via-transparent to-[#050a14]/45 pointer-events-none" />
      </div>

      {/* Foreground UI Canvas */}
      <div className="relative z-10 flex flex-col justify-between h-full p-4 sm:p-8 max-w-7xl mx-auto pointer-events-none">
        {/* Top Navigation Row: Runeterra Brand (Hidden 3-Click Emblem) + Sign In / Profile VFX & Soundtrack */}
        <header className="flex flex-wrap justify-between items-center w-full gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={handleEmblemTap}
            className="flex items-center gap-2.5 bg-[#07101f]/85 backdrop-blur-md border border-[#c89b3c]/50 px-3.5 py-1.5 rounded-md text-xs font-mono text-[#f0e6d2] shadow-[0_0_20px_rgba(10,200,185,0.2)] cursor-pointer"
            aria-label="Adventures in Runeterra Emblem"
          >
            <img
              src="/assets/aistudio/Gemini_Generated_Image_s4neh7s4neh7s4ne-removebg-preview_6476a650.png"
              alt="Adventures in Runeterra"
              className="w-6 h-6 object-contain shrink-0"
            />
            <span className="font-semibold text-[#f0e6d2] tracking-wide whitespace-nowrap">Adventures in Runeterra</span>
            <span className="text-[#c89b3c]/50" aria-hidden="true">|</span>
            <span className="px-2 py-0.5 rounded bg-[#2a1d06] border border-[#facc15]/80 text-[10px] font-bold tracking-[0.16em] text-[#fde047] whitespace-nowrap">
              EARLY ACCESS
            </span>
          </button>

          <div className="flex items-center gap-2">
            {isGoogleSignedIn && user ? (
              <button
                type="button"
                id="mainmenu-profile-btn"
                onClick={() => setProfileModalOpen(true)}
                className="flex items-center gap-2 bg-[#071426]/90 hover:bg-[#0e233f] backdrop-blur-md border border-[#0ac8b9]/80 hover:border-[#facc15] px-3 py-1.5 rounded-lg text-xs text-[#f0e6d2] shadow-[0_0_20px_rgba(10,200,185,0.22)] transition-colors cursor-pointer"
                title="Customize Username, Profile Picture & Profile VFX"
              >
                <ProfileAvatarVfx
                  src={cloudProfile?.avatarUrl || user.photoURL || ''}
                  name={cloudProfile?.username || user.displayName || 'Player'}
                  vfxId={cloudProfile?.profileVfx}
                  sizeClass="w-7 h-7 text-[11px]"
                />
                <div className="text-left leading-tight">
                  <div className={`font-display font-bold text-xs max-w-[120px] truncate ${getProfileVfxPreset(cloudProfile?.profileVfx).nameGlowClass}`}>
                    {cloudProfile?.username || user.displayName?.split(' ')[0] || 'My Profile'}
                  </div>
                  <div className="text-[9px] font-mono text-[#0ac8b9] flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5" />
                    <span>Edit Profile &amp; VFX</span>
                  </div>
                </div>
              </button>
            ) : (
              <button
                type="button"
                id="mainmenu-signin-btn"
                disabled={signingIn}
                onClick={async () => {
                  setSigningIn(true);
                  try {
                    const signed = await loginWithGoogle();
                    if (signed) {
                      showToast(`Signed in as ${signed.displayName || signed.email}!`);
                    }
                  } catch (err: any) {
                    showToast(err?.message || 'Sign-In cancelled.');
                  } finally {
                    setSigningIn(false);
                  }
                }}
                className="flex items-center gap-2 bg-gradient-to-r from-[#0c2942]/95 to-[#0a3c4a]/95 hover:from-[#123d60] hover:to-[#0f5264] backdrop-blur-md border border-[#0ac8b9] px-4 py-2 rounded-lg text-xs font-display font-bold uppercase tracking-wider text-white shadow-[0_0_22px_rgba(10,200,185,0.35)] transition-all cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4 text-[#5eead4]" />
                <span>{signingIn ? 'Signing In...' : 'Sign In'}</span>
              </button>
            )}
            <button
              type="button"
              id="mainmenu-help-btn"
              onClick={() => setHelpModalOpen(true)}
              className="flex items-center gap-1.5 bg-[#040c18]/90 hover:bg-[#0b1f38] backdrop-blur-md border border-[#1e3550] hover:border-[#0ac8b9] px-3 py-2 rounded-lg text-xs font-semibold text-[#cbd5e1] hover:text-[#0ac8b9] transition-colors cursor-pointer"
              title="Help & Contact Admin"
            >
              <LifeBuoy className="w-4 h-4 text-[#0ac8b9]" />
              <span className="hidden sm:inline">Help</span>
            </button>
          </div>
        </header>

        {/* Center Space: Open for the Runeterra Champion Intro Video */}
        <div className="my-auto" />

        {/* Bottom Hero Actions: "Enter Runeterra" + "Solo Play" + "Co-op Story" */}
        <footer className="flex flex-col items-center justify-center space-y-3 pb-2 sm:pb-4 pointer-events-auto">
          <div className="flex flex-col lg:flex-row items-center justify-center gap-3 w-full max-w-5xl px-2">
            <button
              id="begin-the-journey-btn"
              type="button"
              onClick={handleStart}
              className="group relative w-full lg:flex-1 px-6 sm:px-7 py-3.5 sm:py-4 rounded-xl border-2 border-[#c89b3c] hover:border-[#0ac8b9] shadow-[0_0_35px_rgba(200,155,60,0.42)] hover:shadow-[0_0_52px_rgba(10,200,185,0.6)] transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer overflow-hidden"
              aria-label="Begin The Journey into Runeterra"
            >
              {/* Illustrated Portal Gateway Backdrop */}
              <img
                src="/assets/aistudio/Gemini_Generated_Image_oae5edoae5edoae5_29ac2308.png"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center scale-105 group-hover:scale-110 transition-transform duration-700 pointer-events-none"
              />
              {/* Semi-transparent dark gradient overlay for crisp high-contrast legibility */}
              <div
                className="absolute inset-0 pointer-events-none transition-opacity duration-300 group-hover:opacity-90"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(10, 15, 25, 0.72) 0%, rgba(10, 15, 25, 0.62) 50%, rgba(10, 15, 25, 0.74) 100%)',
                }}
              />
              {/* Hextech Shimmer sweep */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#0ac8b9]/25 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />

              <div className="flex items-center justify-center gap-3 relative z-10">
                <Compass className="w-6 h-6 text-[#0ac8b9] drop-shadow-[0_0_8px_rgba(10,200,185,0.75)] group-hover:rotate-45 transition-transform duration-500 shrink-0" />

                <div className="text-left">
                  <span className="block font-display text-base sm:text-lg font-bold tracking-[0.1em] uppercase text-[#fff7e1] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] whitespace-nowrap">
                    Enter Runeterra
                  </span>
                  <span className="block text-[11px] font-mono tracking-wider text-[#5eead4] drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] whitespace-nowrap">
                    Host or Join DM Session
                  </span>
                </div>

                <ChevronRight className="w-5 h-5 text-[#facc15] drop-shadow-[0_0_8px_rgba(250,204,21,0.65)] group-hover:translate-x-1 transition-transform duration-300 ml-1 shrink-0" />
              </div>
            </button>

            {onBeginSolo && (
              <button
                id="begin-solo-play-btn"
                type="button"
                onClick={handleStartSolo}
                className="group relative w-full lg:flex-1 px-6 py-3.5 sm:py-4 rounded-xl border-2 border-[#0ac8b9]/85 hover:border-[#facc15] shadow-[0_0_28px_rgba(10,200,185,0.3)] hover:shadow-[0_0_42px_rgba(250,204,21,0.45)] transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer overflow-hidden"
                aria-label="Launch Solo Play RPG Mode"
              >
                {/* Illustrated Explorer Camp Backdrop */}
                <img
                  src="/assets/aistudio/Gemini_Generated_Image_wx3ctwwx3ctwwx3c_be63a3f4.png"
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover object-center scale-105 group-hover:scale-110 transition-transform duration-700 pointer-events-none"
                />
                {/* Semi-transparent dark gradient overlay for crisp high-contrast legibility */}
                <div
                  className="absolute inset-0 pointer-events-none transition-opacity duration-300 group-hover:opacity-90"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(10, 15, 25, 0.72) 0%, rgba(10, 15, 25, 0.62) 50%, rgba(10, 15, 25, 0.74) 100%)',
                  }}
                />
                {/* Subtle golden-teal sheen */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#facc15]/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />

                <div className="flex items-center justify-center gap-3 relative z-10">
                  <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-[#0ac8b9] group-hover:text-[#facc15] drop-shadow-[0_0_8px_rgba(10,200,185,0.75)] transition-colors shrink-0" />
                  <div className="text-left">
                    <span className="block font-display text-base sm:text-lg font-bold tracking-[0.1em] uppercase text-[#fff7e1] group-hover:text-[#fde047] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] transition-colors whitespace-nowrap">
                      Solo Play
                    </span>
                    <span className="block text-[11px] font-mono tracking-wider text-[#e2e8f0] drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] whitespace-nowrap">
                      Open-World Story RPG
                    </span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#0ac8b9] group-hover:text-[#facc15] group-hover:translate-x-1 transition-all shrink-0" />
                </div>
              </button>
            )}

            {onBeginCoop && (
              <button
                id="begin-coop-play-btn"
                type="button"
                onClick={handleStartCoop}
                className="group relative w-full lg:flex-1 px-6 py-3.5 sm:py-4 rounded-xl border-2 border-violet-400/85 hover:border-[#0ac8b9] shadow-[0_0_28px_rgba(139,92,246,0.35)] hover:shadow-[0_0_44px_rgba(10,200,185,0.5)] transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer overflow-hidden"
                aria-label="Launch Online Co-op Story Mode"
              >
                {/* Illustrated Co-op Adventuring Party Backdrop */}
                <img
                  src="/assets/aistudio/Gemini_Generated_Image_uxkgxouxkgxouxkg_bd5a4071.png"
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover object-center scale-105 group-hover:scale-110 transition-transform duration-700 pointer-events-none"
                />
                {/* Matching semi-transparent dark gradient overlay for crisp high-contrast legibility */}
                <div
                  className="absolute inset-0 pointer-events-none transition-opacity duration-300 group-hover:opacity-90"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(10, 15, 25, 0.72) 0%, rgba(10, 15, 25, 0.62) 50%, rgba(10, 15, 25, 0.74) 100%)',
                  }}
                />
                {/* Violet-teal shimmer sweep */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-violet-400/25 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />
                <div className="flex items-center justify-center gap-3 relative z-10">
                  <Users className="w-5 h-5 sm:w-6 sm:h-6 text-violet-300 group-hover:text-[#0ac8b9] drop-shadow-[0_0_8px_rgba(167,139,250,0.8)] transition-colors shrink-0" />
                  <div className="text-left">
                    <span className="block font-display text-base sm:text-lg font-bold tracking-[0.1em] uppercase text-[#fff7e1] group-hover:text-[#5eead4] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] transition-colors whitespace-nowrap">
                      Co-op Story
                    </span>
                    <span className="block text-[11px] font-mono tracking-wider text-violet-200 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] whitespace-nowrap">
                      MMORPG PvP &amp; PvE World
                    </span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-violet-300 group-hover:text-[#0ac8b9] group-hover:translate-x-1 transition-all shrink-0" />
                </div>
              </button>
            )}
          </div>

          {/* Party & Era Status Bar */}
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-mono text-[#a0b0c8] bg-[#07101f]/80 backdrop-blur-sm border border-[#c89b3c]/35 px-4 py-1.5 rounded-md shadow-lg tabular-nums">
            <span className="flex items-center gap-1.5">
              <Sword className="w-3 h-3 text-[#c89b3c]" />
              <span>Party Roster: <strong className="text-[#f0e6d2]">{currentPartyCount} Champions</strong></span>
            </span>
            <span className="text-[#c89b3c]/50">·</span>
            <span>Runeterra Calendar: <strong className="text-[#f0e6d2]">Month {currentMonth}, {currentYear} AN</strong></span>
            <span className="text-[#c89b3c]/50">·</span>
            <span className="text-[#0ac8b9] font-medium">Press Enter to Begin</span>
          </div>

          {/* Main Menu Unofficial Fan-Project Disclaimer */}
          <p className="max-w-4xl text-center text-[10px] sm:text-[11px] leading-relaxed text-[#94a3b8]/90 px-4 pt-1 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
            Disclaimer: Adventures in Runeterra is an unofficial, fan-made project inspired by League of Legends. It is
            not affiliated with, endorsed by, or associated with Riot Games or League of Legends, and claims no rights to
            any Runeterra intellectual property.
          </p>
        </footer>
      </div>

      <PlayerProfileModal isOpen={profileModalOpen} onClose={() => setProfileModalOpen(false)} />
      <HelpSupportModal
        isOpen={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
        onToast={showToast}
      />
    </div>
  );
};
