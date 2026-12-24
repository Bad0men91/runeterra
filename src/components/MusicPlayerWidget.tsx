import React, { useState, useRef, useEffect } from 'react';
import { useMusic } from '../context/MusicContext';
import { Volume2, VolumeX, Volume1, SkipForward, Play, Pause, Disc3 } from 'lucide-react';

interface MusicPlayerWidgetProps {
  compact?: boolean;
  hudMode?: boolean;
  universal?: boolean;
}

export const MusicPlayerWidget: React.FC<MusicPlayerWidgetProps> = ({
  compact = false,
  hudMode = false,
  universal = false,
}) => {
  const {
    currentTrack,
    isPlaying,
    isMuted,
    volume,
    togglePlay,
    toggleMute,
    setVolume,
    nextTrack,
  } = useMusic();

  const [showVolumeSlider, setShowVolumeSlider] = useState<boolean>(false);
  const [hudPopoverOpen, setHudPopoverOpen] = useState<boolean>(false);
  const hudRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hudPopoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (hudRef.current && !hudRef.current.contains(e.target as Node)) {
        setHudPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [hudPopoverOpen]);

  const getVolumeIcon = () => {
    if (isMuted || volume === 0) return <VolumeX className="w-3.5 h-3.5 text-[#a0b0c8]" />;
    if (volume < 0.5) return <Volume1 className="w-3.5 h-3.5 text-[#c89b3c]" />;
    return <Volume2 className="w-3.5 h-3.5 text-[#0ac8b9]" />;
  };

  if (universal) {
    return (
      <div className="fixed bottom-4 left-4 z-[95]" ref={hudRef}>
        {hudPopoverOpen && (
          <div className="absolute left-0 bottom-full mb-2.5 w-[min(276px,calc(100vw-2rem))] rounded-xl bg-[#040c18]/96 backdrop-blur-xl border border-[#c89b3c]/75 shadow-[0_18px_50px_rgba(0,0,0,0.85)] p-3.5 space-y-3 animate-fade-in">
            <div className="flex items-center justify-between gap-2 border-b border-[#785a28]/40 pb-2.5">
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-widest text-[#c89b3c]">
                  Universal Soundtrack
                </div>
                <div className="text-xs font-bold text-[#f0e6d2] truncate">
                  {currentTrack.title}
                </div>
              </div>
              <Disc3
                className={`w-5 h-5 shrink-0 ${isPlaying && !isMuted ? 'animate-spin text-[#0ac8b9]' : 'text-[#785a28]'}`}
                style={{ animationDuration: '4s' }}
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={togglePlay}
                className="px-2.5 py-2 rounded-lg bg-[#091428] hover:bg-[#102642] border border-[#c89b3c]/75 text-[#f0e6d2] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                aria-label={isPlaying ? 'Pause Music' : 'Play Music'}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5 text-[#0ac8b9]" /> : <Play className="w-3.5 h-3.5 text-[#c89b3c]" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={nextTrack}
                className="px-2.5 py-2 rounded-lg bg-[#091428] hover:bg-[#102642] border border-[#1e3550] hover:border-[#c89b3c] text-[#d6e0f0] hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                title="Skip to next soundtrack"
                aria-label="Skip Track"
              >
                <SkipForward className="w-3.5 h-3.5 text-[#c89b3c]" />
                <span>Skip</span>
              </button>

              <button
                type="button"
                onClick={toggleMute}
                className={`px-2.5 py-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  isMuted || volume === 0
                    ? 'bg-red-950/60 border-red-500/60 text-red-200'
                    : 'bg-[#091428] hover:bg-[#102642] border-[#1e3550] hover:border-[#0ac8b9] text-[#d6e0f0]'
                }`}
                title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
              >
                {getVolumeIcon()}
                <span>{isMuted || volume === 0 ? 'Muted' : 'Mute'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <span className="text-[10px] font-mono text-[#a0b0c8]">VOL</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="flex-1 h-1.5 bg-[#010a13] accent-[#0ac8b9] rounded cursor-pointer"
                aria-label="Universal soundtrack volume"
              />
              <span className="text-[10px] font-mono tabular-nums text-[#c89b3c] w-8 text-right">
                {isMuted ? '0%' : `${Math.round(volume * 100)}%`}
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          id="universal-music-control-btn"
          onClick={() => setHudPopoverOpen((prev) => !prev)}
          className={`h-10 px-3 rounded-xl flex items-center gap-2 border backdrop-blur-md text-xs font-semibold transition-all cursor-pointer shadow-[0_8px_28px_rgba(0,0,0,0.65)] ${
            hudPopoverOpen
              ? 'bg-[#091b34]/95 border-[#0ac8b9] text-white shadow-[0_0_20px_rgba(10,200,185,0.35)]'
              : isPlaying && !isMuted
                ? 'bg-[#040c18]/92 border-[#c89b3c]/80 hover:border-[#0ac8b9] text-[#f0e6d2]'
                : 'bg-[#040c18]/88 border-[#334155] hover:border-[#c89b3c] text-[#a0b0c8] hover:text-[#f0e6d2]'
          }`}
          title={`Music Controls · ${currentTrack.title} (${isMuted ? 'Muted' : isPlaying ? 'Playing' : 'Paused'})`}
          aria-label="Open Universal Music Controls"
        >
          <Disc3
            className={`w-4 h-4 shrink-0 ${isPlaying && !isMuted ? 'animate-spin text-[#0ac8b9]' : 'text-[#c89b3c]'}`}
            style={{ animationDuration: '4s' }}
          />
          <span className="hidden sm:inline max-w-[128px] truncate text-[11px] font-mono">
            {isMuted ? 'Muted' : isPlaying ? currentTrack.title : 'Music Paused'}
          </span>
          {isMuted && <VolumeX className="w-3.5 h-3.5 text-red-400 shrink-0" />}
        </button>
      </div>
    );
  }

  if (hudMode) {
    return (
      <div className="relative" ref={hudRef}>
        <button
          type="button"
          onClick={() => setHudPopoverOpen((prev) => !prev)}
          className={`h-9 px-2.5 rounded flex items-center gap-1.5 border text-xs transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            hudPopoverOpen || isPlaying
              ? 'bg-[#091428] border-[#0ac8b9]/60 text-[#0ac8b9] shadow-[0_0_10px_rgba(10,200,185,0.18)]'
              : 'bg-[#091428]/80 border-[#1e3550] hover:border-[#c89b3c]/70 text-[#a0b0c8] hover:text-[#f0e6d2]'
          }`}
          title={`Soundtrack: ${currentTrack.title} (${isPlaying ? 'Playing' : 'Paused'})`}
          aria-label="Toggle Soundtrack Controls"
        >
          <Disc3
            className={`w-3.5 h-3.5 ${isPlaying ? 'animate-spin text-[#0ac8b9]' : 'text-[#c89b3c]'}`}
            style={{ animationDuration: '4s' }}
          />
          <span className="hidden xl:inline text-[11px] font-medium max-w-[82px] truncate text-[#f0e6d2]">
            {isPlaying ? currentTrack.title : 'Music'}
          </span>
        </button>

        {hudPopoverOpen && (
          <div className="absolute right-0 top-full mt-2 w-[min(264px,calc(100vw-1.25rem))] hextech-panel p-3 z-50 space-y-3 animate-fade-in">
            <div className="flex items-center justify-between gap-2 border-b border-[#785a28]/40 pb-2">
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#c89b3c]">
                  Runeterra Soundtrack
                </div>
                <div className="text-xs font-semibold text-[#f0e6d2] truncate">
                  {currentTrack.title}
                </div>
              </div>
              <Disc3
                className={`w-5 h-5 shrink-0 ${isPlaying ? 'animate-spin text-[#0ac8b9]' : 'text-[#785a28]'}`}
                style={{ animationDuration: '4s' }}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="px-2.5 py-1.5 rounded bg-[#010a13] hover:bg-[#102642] border border-[#c89b3c]/70 text-[#f0e6d2] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5 text-[#0ac8b9]" /> : <Play className="w-3.5 h-3.5 text-[#c89b3c]" />}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  onClick={nextTrack}
                  className="p-1.5 rounded bg-[#010a13] hover:bg-[#102642] border border-[#1e3550] hover:border-[#c89b3c] text-[#a0b0c8] hover:text-[#f0e6d2] cursor-pointer"
                  title="Next Song (Shuffle)"
                  aria-label="Next Track"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={toggleMute}
                className="p-1.5 rounded bg-[#010a13] hover:bg-[#102642] border border-[#1e3550] cursor-pointer"
                title={isMuted ? 'Unmute' : 'Mute'}
                aria-label="Mute or Unmute"
              >
                {getVolumeIcon()}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-[#a0b0c8]">VOL</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="flex-1 h-1.5 bg-[#010a13] accent-[#0ac8b9] rounded cursor-pointer"
                aria-label="Soundtrack volume"
              />
              <span className="text-[10px] font-mono tabular-nums text-[#c89b3c] w-8 text-right">
                {isMuted ? '0%' : `${Math.round(volume * 100)}%`}
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 sm:gap-2 bg-[#010a13]/85 backdrop-blur-md border border-[#785a28]/60 hover:border-[#c89b3c] px-2.5 py-1 rounded text-xs font-mono text-[#f0e6d2] shadow-lg transition-all">
      <div className="relative flex items-center justify-center shrink-0">
        <Disc3
          className={`w-3.5 h-3.5 text-[#c89b3c] ${isPlaying ? 'animate-spin' : 'opacity-70'}`}
          style={{ animationDuration: '4s' }}
        />
      </div>

      <div className="flex flex-col max-w-[120px] sm:max-w-[180px] overflow-hidden truncate leading-tight">
        <span className="text-[11px] font-semibold text-[#f0e6d2] truncate tracking-tight">
          {currentTrack.title}
        </span>
        {!compact && (
          <span className="text-[9px] text-[#a0b0c8] truncate hidden sm:inline">
            OST · Shuffle
          </span>
        )}
      </div>

      <button
        onClick={togglePlay}
        className="p-1 rounded hover:bg-[#091428] text-[#f0e6d2] hover:text-[#0ac8b9] transition-colors cursor-pointer"
        title={isPlaying ? 'Pause Background Music' : 'Play Background Music'}
        aria-label={isPlaying ? 'Pause Soundtrack' : 'Play Soundtrack'}
      >
        {isPlaying ? <Pause className="w-3 h-3 text-[#0ac8b9]" /> : <Play className="w-3 h-3 text-[#c89b3c] ml-0.5" />}
      </button>

      <button
        onClick={nextTrack}
        className="p-1 rounded hover:bg-[#091428] text-[#a0b0c8] hover:text-[#c89b3c] transition-colors cursor-pointer"
        title="Next Song (Random Shuffle)"
        aria-label="Next Track"
      >
        <SkipForward className="w-3 h-3" />
      </button>

      <div className="relative flex items-center" onMouseLeave={() => setShowVolumeSlider(false)}>
        <button
          onClick={toggleMute}
          onMouseEnter={() => setShowVolumeSlider(true)}
          className="p-1 rounded hover:bg-[#091428] transition-colors cursor-pointer"
          title={isMuted ? 'Unmute Audio' : `Volume: ${Math.round(volume * 100)}% (Click to Mute)`}
          aria-label="Mute / Unmute"
        >
          {getVolumeIcon()}
        </button>

        {showVolumeSlider && (
          <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 p-2 bg-[#010a13]/95 border border-[#785a28] rounded shadow-2xl flex items-center gap-2 z-50 animate-fade-in">
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-20 h-1.5 bg-[#091428] accent-[#0ac8b9] rounded cursor-pointer"
              title={`Volume: ${Math.round(volume * 100)}%`}
            />
            <span className="text-[10px] font-mono tabular-nums text-[#c89b3c] w-7 text-right">
              {isMuted ? '0%' : `${Math.round(volume * 100)}%`}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
