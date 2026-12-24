import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';

export interface MusicTrack {
  id: string;
  title: string;
  subtitle: string;
  url: string;
}

export const SOUNDTRACK_TRACKS: MusicTrack[] = [
  {
    id: 'break_the_chains',
    title: 'Break the Chains',
    subtitle: 'Noxian War-Chant & Rift Anthem',
    url: '/assets/aistudio/Break_the_Chains_68516d9f.mp3',
  },
  {
    id: 'inveniam_viam',
    title: 'Inveniam Viam',
    subtitle: 'Choir of the Demacian Citadel',
    url: '/assets/aistudio/Inveniam_Viam_370d0b48.mp3',
  },
  {
    id: 'mortis_ex_silium',
    title: 'Mortis Ex-Silium',
    subtitle: 'Shadow Isles Harrowing Requiem',
    url: '/assets/aistudio/Mortis_Ex-Silium_9a943c1c.mp3',
  },
  {
    id: 'the_horizon_burns',
    title: 'The Horizon Burns',
    subtitle: 'Mount Targon & Elder Drake Skies',
    url: '/assets/aistudio/The_Horizon_Burns_4b8384f8.mp3',
  },
  {
    id: 'we_are_the_dawn',
    title: 'We Are the Dawn',
    subtitle: 'Solari Dawn & Piltover Progress',
    url: '/assets/aistudio/We_Are_the_Dawn_70e7f369.mp3',
  },
];

interface MusicContextType {
  tracks: MusicTrack[];
  currentTrack: MusicTrack;
  currentIndex: number;
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  playMusic: () => Promise<void>;
  pauseMusic: () => void;
  togglePlay: () => void;
  toggleMute: () => void;
  setVolume: (v: number) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  playTrackByIndex: (index: number) => void;
}

const MusicContext = createContext<MusicContextType | undefined>(undefined);

export const MusicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Pick random starting track
  const [currentIndex, setCurrentIndex] = useState<number>(() => {
    return Math.floor(Math.random() * SOUNDTRACK_TRACKS.length);
  });
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume, setVolumeState] = useState<number>(0.45);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playedIndicesRef = useRef<number[]>([]);

  const currentTrack = SOUNDTRACK_TRACKS[currentIndex] || SOUNDTRACK_TRACKS[0];

  // Helper to pick next random track with shuffle (avoiding immediate repeats)
  const getNextShuffleIndex = useCallback((current: number): number => {
    const total = SOUNDTRACK_TRACKS.length;
    if (total <= 1) return 0;

    let available = Array.from({ length: total }, (_, i) => i).filter(
      (idx) => idx !== current && !playedIndicesRef.current.includes(idx)
    );

    if (available.length === 0) {
      // Reset history if all played
      playedIndicesRef.current = [current];
      available = Array.from({ length: total }, (_, i) => i).filter((idx) => idx !== current);
    }

    const next = available[Math.floor(Math.random() * available.length)];
    playedIndicesRef.current.push(next);
    return next;
  }, []);

  // Initialize audio instance
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = volume;
    audio.muted = isMuted;
    audioRef.current = audio;

    const handleEnded = () => {
      // Pick next random song on shuffle
      setCurrentIndex((prev) => getNextShuffleIndex(prev));
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);

    return () => {
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.pause();
      audio.src = '';
    };
  }, [getNextShuffleIndex]);

  // Handle source changes when currentIndex changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const track = SOUNDTRACK_TRACKS[currentIndex];
    if (track && audio.src !== window.location.origin + track.url) {
      const wasPlaying = isPlaying;
      audio.src = track.url;
      audio.load();
      if (wasPlaying) {
        audio.play().catch(() => {
          setIsPlaying(false);
        });
      }
    }
  }, [currentIndex, isPlaying]);

  // Volume synchronization
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // Mute synchronization
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const playMusic = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      if (!audio.src) {
        audio.src = SOUNDTRACK_TRACKS[currentIndex].url;
      }
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, [currentIndex]);

  const pauseMusic = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, []);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      pauseMusic();
    } else {
      playMusic();
    }
  }, [isPlaying, pauseMusic, playMusic]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    if (clamped > 0 && isMuted) {
      setIsMuted(false);
    }
  }, [isMuted]);

  const nextTrack = useCallback(() => {
    setCurrentIndex((prev) => getNextShuffleIndex(prev));
  }, [getNextShuffleIndex]);

  const prevTrack = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + SOUNDTRACK_TRACKS.length) % SOUNDTRACK_TRACKS.length);
  }, []);

  const playTrackByIndex = useCallback((index: number) => {
    if (index >= 0 && index < SOUNDTRACK_TRACKS.length) {
      setCurrentIndex(index);
      if (audioRef.current) {
        audioRef.current.src = SOUNDTRACK_TRACKS[index].url;
        audioRef.current.play().catch(() => {});
        setIsPlaying(true);
      }
    }
  }, []);

  return (
    <MusicContext.Provider
      value={{
        tracks: SOUNDTRACK_TRACKS,
        currentTrack,
        currentIndex,
        isPlaying,
        isMuted,
        volume,
        playMusic,
        pauseMusic,
        togglePlay,
        toggleMute,
        setVolume,
        nextTrack,
        prevTrack,
        playTrackByIndex,
      }}
    >
      {children}
    </MusicContext.Provider>
  );
};

export const useMusic = (): MusicContextType => {
  const context = useContext(MusicContext);
  if (!context) {
    throw new Error('useMusic must be used within a MusicProvider');
  }
  return context;
};
