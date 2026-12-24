import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { SeasonTrailer } from '../types';
import {
  captureVideoMetadata,
  deleteAudioChunksFromFirestore,
  loadAudioBlobUrlFromFirestore,
  loadVideoBlobUrlFromFirestore,
  MAX_TRAILER_AUDIO_BYTES,
  MAX_TRAILER_UPLOAD_BYTES,
  parseVideoUrlKind,
  uploadAudioChunksToFirestore,
  uploadVideoChunksToFirestore,
} from '../utils/trailerStorage';
import { compressImageFileToDataUrl } from '../utils/imageUpload';
import {
  Crown,
  Edit3,
  Film,
  Image as ImageIcon,
  Link2,
  Loader2,
  Lock,
  Maximize2,
  Music,
  Pause,
  Play,
  Plus,
  Save,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

const PRESET_SEASONS = ['Season 1', 'Season 2', 'Season 3', 'Special Event'];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const SeasonTrailersTab: React.FC = () => {
  const {
    trailers,
    saveTrailer,
    deleteTrailer,
    dmUnlocked,
    setShowDmModal,
    setActiveSection,
    gameMode,
    triggerBurst,
    showToast,
  } = useCampaign();

  const [selectedSeason, setSelectedSeason] = useState<string>('All');
  const [activeTrailerId, setActiveTrailerId] = useState<string>('');

  // Stream resolution state (video + custom audio)
  const [resolvedVideoBlobUrl, setResolvedVideoBlobUrl] = useState<string | null>(null);
  const [resolvedAudioBlobUrl, setResolvedAudioBlobUrl] = useState<string | null>(null);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  // Unified Cinema Player state
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const videoElRef = useRef<HTMLVideoElement>(null);
  const audioElRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [viewerVolume, setViewerVolume] = useState(0.9);
  const [viewerMuted, setViewerMuted] = useState(false);

  // Admin Upload / Edit Studio state
  const [studioMode, setStudioMode] = useState<null | 'create' | 'edit'>(null);
  const [editingTrailer, setEditingTrailer] = useState<SeasonTrailer | null>(null);
  const [videoSourceMode, setVideoSourceMode] = useState<'file' | 'url'>('file');
  const [titleDraft, setTitleDraft] = useState('');
  const [seasonDraft, setSeasonDraft] = useState('Season 1');
  const [customSeasonDraft, setCustomSeasonDraft] = useState('');
  const [descDraft, setDescDraft] = useState('');
  const [urlDraft, setUrlDraft] = useState('');
  const [featuredDraft, setFeaturedDraft] = useState(false);
  const [selectedVideoFile, setSelectedVideoFile] = useState<File | null>(null);
  const [posterDraft, setPosterDraft] = useState<string | undefined>(undefined);

  // Admin Audio Studio state
  const [muteOriginalDraft, setMuteOriginalDraft] = useState<boolean>(true);
  const [audioSourceMode, setAudioSourceMode] = useState<'none' | 'file' | 'url'>('none');
  const [selectedAudioFile, setSelectedAudioFile] = useState<File | null>(null);
  const [existingAudioKept, setExistingAudioKept] = useState<boolean>(false);
  const [existingAudioLabel, setExistingAudioLabel] = useState<string>('');
  const [audioUrlDraft, setAudioUrlDraft] = useState('');
  const [audioVolumeDraft, setAudioVolumeDraft] = useState<number>(1);
  const [audioOffsetDraft, setAudioOffsetDraft] = useState<number>(0);
  const [audioLoopDraft, setAudioLoopDraft] = useState<boolean>(true);

  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadStageText, setUploadStageText] = useState<string>('');
  const [isSavingStudio, setIsSavingStudio] = useState(false);
  const [isMutingAll, setIsMutingAll] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const videoFileRef = useRef<HTMLInputElement>(null);
  const audioFileRef = useRef<HTMLInputElement>(null);
  const posterFileRef = useRef<HTMLInputElement>(null);

  const availableSeasons = useMemo(() => {
    const set = new Set<string>(['Season 1']);
    trailers.forEach((t) => {
      if (t.season) set.add(t.season);
    });
    return ['All', ...Array.from(set)];
  }, [trailers]);

  const filteredTrailers = useMemo(() => {
    if (selectedSeason === 'All') return trailers;
    return trailers.filter((t) => (t.season || 'Season 1') === selectedSeason);
  }, [trailers, selectedSeason]);

  const activeTrailer: SeasonTrailer | undefined = useMemo(() => {
    return (
      filteredTrailers.find((t) => t.id === activeTrailerId) ||
      filteredTrailers[0] ||
      trailers[0]
    );
  }, [filteredTrailers, activeTrailerId, trailers]);

  // Resolve video & custom audio streams whenever the active trailer changes
  useEffect(() => {
    let cancelled = false;
    setMediaError(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);

    if (!activeTrailer) {
      setResolvedVideoBlobUrl(null);
      setResolvedAudioBlobUrl(null);
      setLoadingMedia(false);
      return;
    }

    const needsVideoChunks = activeTrailer.sourceType === 'chunks';
    const needsAudioChunks = activeTrailer.audioSourceType === 'chunks';

    if (!needsVideoChunks && !needsAudioChunks) {
      setResolvedVideoBlobUrl(null);
      setResolvedAudioBlobUrl(null);
      setLoadingMedia(false);
      return;
    }

    setLoadingMedia(true);
    setResolvedVideoBlobUrl(null);
    setResolvedAudioBlobUrl(null);

    Promise.all([
      needsVideoChunks
        ? loadVideoBlobUrlFromFirestore(activeTrailer.id, activeTrailer.mimeType || 'video/mp4')
        : Promise.resolve(null),
      needsAudioChunks
        ? loadAudioBlobUrlFromFirestore(activeTrailer.id, activeTrailer.audioMimeType || 'audio/mpeg')
        : Promise.resolve(null),
    ])
      .then(([vidUrl, audUrl]) => {
        if (!cancelled) {
          setResolvedVideoBlobUrl(vidUrl);
          setResolvedAudioBlobUrl(audUrl);
          setLoadingMedia(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMediaError('Could not load uploaded trailer media from cloud storage.');
          setLoadingMedia(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeTrailer?.id,
    activeTrailer?.sourceType,
    activeTrailer?.chunkCount,
    activeTrailer?.audioSourceType,
    activeTrailer?.audioChunkCount,
  ]);

  const parsedExternal =
    activeTrailer?.sourceType === 'url'
      ? parseVideoUrlKind(activeTrailer.videoUrl, Boolean(activeTrailer.muteOriginalVideo))
      : null;

  const playableHtml5VideoSrc =
    activeTrailer?.sourceType === 'chunks'
      ? resolvedVideoBlobUrl
      : parsedExternal?.kind === 'direct'
        ? parsedExternal.embedUrl
        : null;

  const playableCustomAudioSrc =
    activeTrailer?.audioSourceType === 'chunks'
      ? resolvedAudioBlobUrl
      : activeTrailer?.audioSourceType === 'url'
        ? activeTrailer.audioUrl || null
        : null;

  const hasCustomAudio = Boolean(playableCustomAudioSrc);
  const originalVideoMuted = Boolean(activeTrailer?.muteOriginalVideo);

  // Sync volume & mute rules strictly to video and custom audio elements
  const applyVolumeRules = useCallback(() => {
    const vid = videoElRef.current;
    const aud = audioElRef.current;
    const trackVol = Math.max(0, Math.min(1, activeTrailer?.audioVolume ?? 1));

    if (vid) {
      if (originalVideoMuted) {
        vid.muted = true;
        vid.volume = 0;
      } else {
        vid.muted = viewerMuted;
        vid.volume = viewerVolume;
      }
    }

    if (aud) {
      aud.muted = viewerMuted;
      aud.volume = Math.max(0, Math.min(1, viewerVolume * trackVol));
      aud.loop = Boolean(activeTrailer?.audioLoop ?? true);
    }
  }, [originalVideoMuted, viewerMuted, viewerVolume, activeTrailer?.audioVolume, activeTrailer?.audioLoop]);

  useEffect(() => {
    applyVolumeRules();
  }, [applyVolumeRules, playableHtml5VideoSrc, playableCustomAudioSrc]);

  // Compute target custom audio timestamp for a given video timestamp
  const computeTargetAudioTime = useCallback(
    (vidTime: number, audDuration: number) => {
      const offset = Number(activeTrailer?.audioOffsetSec) || 0;
      const raw = Math.max(0, vidTime + offset);
      if (activeTrailer?.audioLoop !== false && Number.isFinite(audDuration) && audDuration > 0.2) {
        return raw % audDuration;
      }
      return Number.isFinite(audDuration) && audDuration > 0 ? Math.min(raw, audDuration) : raw;
    },
    [activeTrailer?.audioOffsetSec, activeTrailer?.audioLoop]
  );

  const syncAudioToVideo = useCallback(
    (forcePlay = false) => {
      const vid = videoElRef.current;
      const aud = audioElRef.current;
      if (!vid || !aud || !playableCustomAudioSrc) return;

      const target = computeTargetAudioTime(vid.currentTime, aud.duration);
      if (Math.abs(aud.currentTime - target) > 0.3 || forcePlay) {
        try {
          aud.currentTime = target;
        } catch {
          // Audio metadata may still be loading
        }
      }
      aud.playbackRate = vid.playbackRate || 1;
      applyVolumeRules();

      if (forcePlay || !vid.paused) {
        aud.play().catch(() => {
          // Browser autoplay guard
        });
      }
    },
    [playableCustomAudioSrc, computeTargetAudioTime, applyVolumeRules]
  );

  const handleTogglePlayPause = () => {
    const vid = videoElRef.current;
    const aud = audioElRef.current;
    if (!vid) return;

    applyVolumeRules();

    if (vid.paused || vid.ended) {
      if (vid.ended) {
        vid.currentTime = 0;
      }
      vid
        .play()
        .then(() => {
          setIsPlaying(true);
          syncAudioToVideo(true);
        })
        .catch(() => {
          showToast('Click the player again to start video & audio playback.');
        });
    } else {
      vid.pause();
      if (aud) aud.pause();
      setIsPlaying(false);
    }
  };

  const handleScrub = (nextSec: number) => {
    const vid = videoElRef.current;
    if (!vid) return;
    vid.currentTime = nextSec;
    setCurrentTime(nextSec);
    if (audioElRef.current && playableCustomAudioSrc) {
      const target = computeTargetAudioTime(nextSec, audioElRef.current.duration);
      try {
        audioElRef.current.currentTime = target;
      } catch {
        // ignore
      }
    }
  };

  const handleFullscreen = () => {
    const el = stageContainerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  };

  // Admin Studio Helpers
  const resetStudioForm = () => {
    setStudioMode(null);
    setEditingTrailer(null);
    setVideoSourceMode('file');
    setTitleDraft('');
    setSeasonDraft('Season 1');
    setCustomSeasonDraft('');
    setDescDraft('');
    setUrlDraft('');
    setFeaturedDraft(false);
    setSelectedVideoFile(null);
    setPosterDraft(undefined);
    setMuteOriginalDraft(true);
    setAudioSourceMode('none');
    setSelectedAudioFile(null);
    setExistingAudioKept(false);
    setExistingAudioLabel('');
    setAudioUrlDraft('');
    setAudioVolumeDraft(1);
    setAudioOffsetDraft(0);
    setAudioLoopDraft(true);
    setUploadProgress(0);
    setUploadStageText('');
    if (videoFileRef.current) videoFileRef.current.value = '';
    if (audioFileRef.current) audioFileRef.current.value = '';
    if (posterFileRef.current) posterFileRef.current.value = '';
  };

  const openCreateStudio = () => {
    resetStudioForm();
    setStudioMode('create');
    setMuteOriginalDraft(true);
  };

  const openEditStudio = (tr: SeasonTrailer) => {
    resetStudioForm();
    setStudioMode('edit');
    setEditingTrailer(tr);
    setTitleDraft(tr.title);
    if (PRESET_SEASONS.includes(tr.season || 'Season 1')) {
      setSeasonDraft(tr.season || 'Season 1');
      setCustomSeasonDraft('');
    } else {
      setSeasonDraft('__custom__');
      setCustomSeasonDraft(tr.season || 'Season 1');
    }
    setDescDraft(tr.description || '');
    setFeaturedDraft(Boolean(tr.isFeatured));
    setPosterDraft(tr.thumbnailDataUrl);
    setVideoSourceMode(tr.sourceType === 'url' ? 'url' : 'file');
    setUrlDraft(tr.sourceType === 'url' ? tr.videoUrl || '' : '');
    setMuteOriginalDraft(Boolean(tr.muteOriginalVideo));

    if (tr.audioSourceType === 'chunks') {
      setAudioSourceMode('file');
      setExistingAudioKept(true);
      setExistingAudioLabel(tr.audioFileName || 'Uploaded Custom Audio Track');
    } else if (tr.audioSourceType === 'url' && tr.audioUrl) {
      setAudioSourceMode('url');
      setAudioUrlDraft(tr.audioUrl);
    } else {
      setAudioSourceMode('none');
    }

    setAudioVolumeDraft(tr.audioVolume ?? 1);
    setAudioOffsetDraft(tr.audioOffsetSec ?? 0);
    setAudioLoopDraft(tr.audioLoop ?? true);
  };

  const handleVideoFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_TRAILER_UPLOAD_BYTES) {
      showToast(
        `Video is ${(file.size / (1024 * 1024)).toFixed(1)} MB — max direct upload is 15 MB. Use Link URL for larger videos.`
      );
      e.target.value = '';
      return;
    }
    setSelectedVideoFile(file);
    if (!titleDraft.trim()) {
      setTitleDraft(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
    const meta = await captureVideoMetadata(file);
    if (meta.thumbnailDataUrl && !posterDraft) {
      setPosterDraft(meta.thumbnailDataUrl);
    }
  };

  const handleAudioFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_TRAILER_AUDIO_BYTES) {
      showToast(
        `Audio is ${(file.size / (1024 * 1024)).toFixed(1)} MB — max direct upload is 12 MB. Compress or paste a direct audio URL.`
      );
      e.target.value = '';
      return;
    }
    setSelectedAudioFile(file);
    setExistingAudioKept(false);
    setAudioSourceMode('file');
    // Auto-enable mute on original video when adding custom audio (Admin can still uncheck if desired)
    setMuteOriginalDraft(true);
    showToast(`🎵 Audio track "${file.name}" staged — original video muted automatically.`);
  };

  const handlePosterSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 720, 0.8);
      setPosterDraft(dataUrl);
      showToast('Custom trailer poster thumbnail attached.');
    } catch {
      showToast('Failed to read poster image.');
    }
    e.target.value = '';
  };

  // Admin: Mute original audio across EVERY uploaded trailer at once
  const handleMuteAllVideos = async () => {
    if (!dmUnlocked || trailers.length === 0) return;
    setIsMutingAll(true);
    try {
      await Promise.all(
        trailers.map((tr) =>
          saveTrailer({
            ...tr,
            muteOriginalVideo: true,
          })
        )
      );
      showToast(`🔇 Original video audio muted on all ${trailers.length} trailer(s)!`);
    } finally {
      setIsMutingAll(false);
    }
  };

  const handleSaveStudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dmUnlocked) return;

    const finalSeason =
      seasonDraft === '__custom__' ? customSeasonDraft.trim() || 'Season 1' : seasonDraft;
    if (!titleDraft.trim()) {
      showToast('Enter a title for the season trailer.');
      return;
    }

    const isEditing = studioMode === 'edit' && Boolean(editingTrailer);
    const trailerId = isEditing
      ? editingTrailer!.id
      : `trailer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    setIsSavingStudio(true);
    setUploadProgress(5);

    try {
      // 1. Resolve Video Source
      let sourceType: SeasonTrailer['sourceType'] = isEditing ? editingTrailer!.sourceType : 'chunks';
      let videoUrl = isEditing ? editingTrailer!.videoUrl : undefined;
      let mimeType = isEditing ? editingTrailer!.mimeType : undefined;
      let chunkCount = isEditing ? editingTrailer!.chunkCount : undefined;
      let sizeBytes = isEditing ? editingTrailer!.sizeBytes : undefined;
      let durationSec = isEditing ? editingTrailer!.durationSec : undefined;
      let thumbnailDataUrl = posterDraft;

      if (videoSourceMode === 'file') {
        if (selectedVideoFile) {
          setUploadStageText('Uploading video frames to cloud...');
          const meta = await captureVideoMetadata(selectedVideoFile);
          const uploaded = await uploadVideoChunksToFirestore(trailerId, selectedVideoFile, (pct) =>
            setUploadProgress(Math.round(pct * 0.55))
          );
          sourceType = 'chunks';
          videoUrl = undefined;
          mimeType = uploaded.mimeType;
          chunkCount = uploaded.chunkCount;
          sizeBytes = uploaded.sizeBytes;
          durationSec = meta.durationSec;
          thumbnailDataUrl = posterDraft || meta.thumbnailDataUrl;
        } else if (!isEditing) {
          showToast('Choose a video file (MP4, WebM, or MOV) to upload.');
          setIsSavingStudio(false);
          return;
        }
      } else {
        const parsed = parseVideoUrlKind(urlDraft);
        if (!parsed) {
          showToast('Paste a valid direct MP4/WebM URL or YouTube/Vimeo link.');
          setIsSavingStudio(false);
          return;
        }
        sourceType = 'url';
        videoUrl = urlDraft.trim();
        chunkCount = undefined;
        sizeBytes = undefined;
      }

      // 2. Resolve Custom Audio Track
      let audioSourceType: SeasonTrailer['audioSourceType'] = 'none';
      let audioUrl: string | undefined = undefined;
      let audioFileName: string | undefined = undefined;
      let audioMimeType: string | undefined = undefined;
      let audioChunkCount: number | undefined = undefined;
      let audioSizeBytes: number | undefined = undefined;

      if (audioSourceMode === 'file') {
        if (selectedAudioFile) {
          setUploadStageText('Uploading custom audio track...');
          const uploadedAudio = await uploadAudioChunksToFirestore(
            trailerId,
            selectedAudioFile,
            (pct) => setUploadProgress(55 + Math.round(pct * 0.4))
          );
          audioSourceType = 'chunks';
          audioFileName = selectedAudioFile.name;
          audioMimeType = uploadedAudio.mimeType;
          audioChunkCount = uploadedAudio.chunkCount;
          audioSizeBytes = uploadedAudio.sizeBytes;
        } else if (isEditing && existingAudioKept && editingTrailer?.audioSourceType === 'chunks') {
          audioSourceType = 'chunks';
          audioFileName = editingTrailer.audioFileName;
          audioMimeType = editingTrailer.audioMimeType;
          audioChunkCount = editingTrailer.audioChunkCount;
          audioSizeBytes = editingTrailer.audioSizeBytes;
        }
      } else if (audioSourceMode === 'url' && audioUrlDraft.trim()) {
        if (isEditing && editingTrailer?.audioSourceType === 'chunks') {
          await deleteAudioChunksFromFirestore(trailerId);
        }
        audioSourceType = 'url';
        audioUrl = audioUrlDraft.trim();
        audioFileName = 'Linked Audio Track';
      } else {
        // Admin explicitly removed audio track
        if (isEditing && editingTrailer?.audioSourceType === 'chunks') {
          await deleteAudioChunksFromFirestore(trailerId);
        }
        audioSourceType = 'none';
      }

      setUploadStageText('Publishing complete trailer to all players...');
      setUploadProgress(98);

      const finalTrailer: SeasonTrailer = {
        id: trailerId,
        title: titleDraft.trim(),
        season: finalSeason,
        description: descDraft.trim() || `${finalSeason} official campaign trailer.`,
        sourceType,
        videoUrl,
        mimeType,
        chunkCount,
        sizeBytes,
        durationSec,
        thumbnailDataUrl,
        uploadedBy: 'Admin / DM',
        uploadedAt: isEditing ? editingTrailer!.uploadedAt : new Date().toISOString(),
        isFeatured: featuredDraft,
        muteOriginalVideo: muteOriginalDraft,
        audioSourceType,
        audioUrl,
        audioFileName,
        audioMimeType,
        audioChunkCount,
        audioSizeBytes,
        audioVolume: Math.max(0, Math.min(1, Number(audioVolumeDraft) || 1)),
        audioOffsetSec: Math.max(0, Number(audioOffsetDraft) || 0),
        audioLoop: audioLoopDraft,
      };

      await saveTrailer(finalTrailer);
      setActiveTrailerId(finalTrailer.id);
      setSelectedSeason('All');
      resetStudioForm();
      showToast(
        audioSourceType !== 'none'
          ? `🎬 "${finalTrailer.title}" published with complete synced audio & video for all players!`
          : `🎬 "${finalTrailer.title}" saved and published live!`
      );
    } catch (err: any) {
      showToast(`⚠️ ${err?.message || 'Could not save trailer.'}`);
    } finally {
      setIsSavingStudio(false);
      setUploadProgress(0);
      setUploadStageText('');
    }
  };

  const handleDelete = async (trailer: SeasonTrailer) => {
    if (!dmUnlocked) return;
    await deleteTrailer(trailer);
    setConfirmDeleteId(null);
    if (editingTrailer?.id === trailer.id) resetStudioForm();
    showToast(`Removed trailer "${trailer.title}".`);
  };

  return (
    <div className="space-y-5 animate-fade-in" id="section-trailers">
      {/* HEXTECH SEASON TRAILERS HEADER */}
      <div className="hextech-panel p-5 bg-gradient-to-r from-[#091428] via-[#111834] to-[#091428] border-[#c89b3c]/80 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded bg-[#010a13] border border-[#c89b3c] flex items-center justify-center text-[#0ac8b9] shadow-[0_0_16px_rgba(10,200,185,0.28)] shrink-0">
            <Film className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-[#0ac8b9]/20 border border-[#0ac8b9] text-[10px] font-mono font-bold uppercase tracking-widest text-[#0ac8b9]">
                SEASON 1 CINEMA
              </span>
              <span className="text-[10px] font-mono text-[#c89b3c] uppercase tracking-wider">
                Admin-Curated Trailers
              </span>
            </div>
            <h1 className="font-display font-bold text-xl sm:text-2xl text-[#f0e6d2] mt-0.5">
              Season Trailers &amp; Campaign Cinematics
            </h1>
            <p className="text-xs text-[#a0b0c8]">
              Watch official Admin-published campaign trailers with complete synced audio and video. Only Admins can upload, edit, or delete trailers.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {gameMode === 'solo' && (
            <button
              type="button"
              onClick={() => setActiveSection('battlepass')}
              className="px-3 py-2 rounded bg-[#010a13] hover:bg-[#102642] border border-[#c89b3c]/70 text-[#facc15] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#0ac8b9]" />
              <span>Season 1 Battle Pass</span>
            </button>
          )}

          {dmUnlocked ? (
            <>
              {trailers.length > 0 && (
                <button
                  type="button"
                  disabled={isMutingAll}
                  onClick={handleMuteAllVideos}
                  className="px-3 py-2 rounded bg-[#1b1407] hover:bg-[#2a1f0a] border border-amber-500/70 text-amber-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Mute original video audio across every trailer"
                >
                  <VolumeX className="w-3.5 h-3.5 text-amber-400" />
                  <span>{isMutingAll ? 'Muting...' : 'Mute All Videos'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => (studioMode ? resetStudioForm() : openCreateStudio())}
                className="hextech-btn-play px-4 py-2 text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                {studioMode ? (
                  <X className="w-3.5 h-3.5" />
                ) : (
                  <Upload className="w-3.5 h-3.5 text-[#0ac8b9]" />
                )}
                <span>{studioMode ? 'Close Studio' : 'Upload Trailer'}</span>
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* ADMIN-ONLY VIDEO & AUDIO TRAILER STUDIO (CREATE OR EDIT) */}
      {dmUnlocked && studioMode && (
        <form
          onSubmit={handleSaveStudio}
          className="hextech-panel p-4 sm:p-5 border-2 border-[#c89b3c] bg-[#0b1324]/95 space-y-4 animate-fade-in"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e3550] pb-2.5">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-[#facc15]" />
              <h2 className="font-display font-bold text-sm uppercase tracking-wider text-[#facc15]">
                {studioMode === 'edit'
                  ? `Admin Trailer Studio — Editing "${editingTrailer?.title}"`
                  : 'Admin Trailer Studio — Upload & Mix Audio/Video'}
              </h2>
            </div>

            <div className="flex items-center gap-1 bg-[#010a13] p-1 rounded border border-[#1e3550]">
              <button
                type="button"
                onClick={() => setVideoSourceMode('file')}
                className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                  videoSourceMode === 'file' ? 'bg-[#0f223d] text-[#0ac8b9]' : 'text-[#a0b0c8]'
                }`}
              >
                <Upload className="w-3.5 h-3.5" /> Video File
              </button>
              <button
                type="button"
                onClick={() => setVideoSourceMode('url')}
                className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                  videoSourceMode === 'url' ? 'bg-[#0f223d] text-[#0ac8b9]' : 'text-[#a0b0c8]'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" /> Video Link
              </button>
            </div>
          </div>

          {/* Basic Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                Trailer Title *
              </label>
              <input
                type="text"
                required
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                placeholder="e.g., Season 1 Official Trailer — Rise of the Hexcore"
                className="w-full bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] rounded px-3 py-2 text-xs text-[#f0e6d2] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                Season Tag
              </label>
              <select
                value={seasonDraft}
                onChange={(e) => setSeasonDraft(e.target.value)}
                className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
              >
                {PRESET_SEASONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                <option value="__custom__">+ Custom Season Tag...</option>
              </select>
              {seasonDraft === '__custom__' && (
                <input
                  type="text"
                  value={customSeasonDraft}
                  onChange={(e) => setCustomSeasonDraft(e.target.value)}
                  placeholder="e.g., Season 4: Voidfall"
                  className="mt-1.5 w-full bg-[#010a13] border border-[#0ac8b9]/60 rounded px-2.5 py-1.5 text-xs text-[#f0e6d2]"
                />
              )}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
              Synopsis / Lore Note
            </label>
            <textarea
              rows={2}
              value={descDraft}
              onChange={(e) => setDescDraft(e.target.value)}
              placeholder="Describe the season story, featured bosses, or upcoming rewards..."
              className="w-full bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] rounded px-3 py-2 text-xs text-[#f0e6d2] focus:outline-none"
            />
          </div>

          {/* Video Source Section */}
          {videoSourceMode === 'file' ? (
            <div className="p-3.5 rounded bg-[#010a13]/90 border border-dashed border-[#0ac8b9]/60 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Video className="w-7 h-7 text-[#0ac8b9] shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-[#f0e6d2]">
                    {selectedVideoFile
                      ? `${selectedVideoFile.name} (${(selectedVideoFile.size / (1024 * 1024)).toFixed(2)} MB)`
                      : studioMode === 'edit' && editingTrailer?.sourceType === 'chunks'
                        ? `Current Cloud Video Kept (${((editingTrailer.sizeBytes || 0) / (1024 * 1024)).toFixed(1)} MB) — optionally replace below`
                        : 'Choose MP4, WebM, or MOV video file (up to 15 MB)'}
                  </div>
                  <div className="text-[11px] text-[#a0b0c8]">
                    Stored persistently in cloud so every player sees the finished trailer.
                  </div>
                </div>
              </div>
              <input
                ref={videoFileRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/*"
                onChange={handleVideoFileSelected}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => videoFileRef.current?.click()}
                className="btn solid small px-3.5 text-xs shrink-0"
              >
                {studioMode === 'edit' ? 'Replace Video' : 'Select Video File'}
              </button>
            </div>
          ) : (
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                Direct Video URL (.mp4 / .webm) or YouTube / Vimeo Link
              </label>
              <input
                type="url"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                placeholder="https://.../trailer.mp4 or https://www.youtube.com/watch?v=..."
                className="w-full bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] rounded px-3 py-2 text-xs text-[#f0e6d2] focus:outline-none"
              />
            </div>
          )}

          {/* AUDIO MIXER STUDIO: MUTE ORIGINAL VIDEO + ADD CUSTOM AUDIO TRACK */}
          <div className="p-4 rounded-md bg-gradient-to-br from-[#0e1930] via-[#091428] to-[#170e26] border border-purple-400/60 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-500/30 pb-2">
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-fuchsia-300" />
                <span className="font-display font-bold text-xs uppercase tracking-wider text-fuchsia-200">
                  Audio Track &amp; Video Mute Studio
                </span>
              </div>

              {/* Mute Original Video Track Switch */}
              <label className="flex items-center gap-2 px-3 py-1.5 rounded bg-[#010a13]/90 border border-[#c89b3c]/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={muteOriginalDraft}
                  onChange={(e) => setMuteOriginalDraft(e.target.checked)}
                  className="accent-[#0ac8b9] w-3.5 h-3.5"
                />
                <VolumeX className={`w-3.5 h-3.5 ${muteOriginalDraft ? 'text-amber-400' : 'text-slate-500'}`} />
                <span className="text-xs font-semibold text-[#f0e6d2]">
                  Mute Original Video Sound
                </span>
              </label>
            </div>

            {/* Custom Audio Source Selector */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono text-[#a0b0c8]">Custom Trailer Audio:</span>
              <button
                type="button"
                onClick={() => {
                  setAudioSourceMode('none');
                  setSelectedAudioFile(null);
                  setExistingAudioKept(false);
                }}
                className={`px-2.5 py-1 rounded text-xs font-semibold border cursor-pointer ${
                  audioSourceMode === 'none'
                    ? 'bg-[#0f223d] border-[#0ac8b9] text-[#0ac8b9]'
                    : 'bg-[#010a13] border-[#1e3550] text-[#a0b0c8]'
                }`}
              >
                No Custom Audio
              </button>
              <button
                type="button"
                onClick={() => setAudioSourceMode('file')}
                className={`px-2.5 py-1 rounded text-xs font-semibold border flex items-center gap-1 cursor-pointer ${
                  audioSourceMode === 'file'
                    ? 'bg-purple-950/90 border-fuchsia-400 text-fuchsia-200'
                    : 'bg-[#010a13] border-[#1e3550] text-[#a0b0c8]'
                }`}
              >
                <Upload className="w-3 h-3" /> Upload Audio (MP3 / WAV / OGG)
              </button>
              <button
                type="button"
                onClick={() => setAudioSourceMode('url')}
                className={`px-2.5 py-1 rounded text-xs font-semibold border flex items-center gap-1 cursor-pointer ${
                  audioSourceMode === 'url'
                    ? 'bg-purple-950/90 border-fuchsia-400 text-fuchsia-200'
                    : 'bg-[#010a13] border-[#1e3550] text-[#a0b0c8]'
                }`}
              >
                <Link2 className="w-3 h-3" /> Audio URL
              </button>
            </div>

            {audioSourceMode === 'file' && (
              <div className="p-3 rounded bg-[#010a13]/90 border border-dashed border-fuchsia-400/60 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Music className="w-6 h-6 text-fuchsia-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#f0e6d2] truncate">
                      {selectedAudioFile
                        ? `${selectedAudioFile.name} (${(selectedAudioFile.size / (1024 * 1024)).toFixed(2)} MB)`
                        : existingAudioKept
                          ? `Current Audio Attached: ${existingAudioLabel}`
                          : 'Choose an audio file (MP3, WAV, OGG, M4A — up to 12 MB)'}
                    </div>
                    <div className="text-[11px] text-[#a0b0c8]">
                      Plays automatically in perfect sync with the video for all players to see and hear.
                    </div>
                  </div>
                </div>
                <input
                  ref={audioFileRef}
                  type="file"
                  accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/aac,audio/*"
                  onChange={handleAudioFileSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => audioFileRef.current?.click()}
                  className="btn solid small px-3 text-xs shrink-0"
                >
                  {selectedAudioFile || existingAudioKept ? 'Change Audio File' : 'Select Audio File'}
                </button>
              </div>
            )}

            {audioSourceMode === 'url' && (
              <div>
                <label className="block text-[10px] font-mono uppercase text-fuchsia-300 mb-1">
                  Direct Audio Track URL (.mp3 / .wav / .ogg)
                </label>
                <input
                  type="url"
                  value={audioUrlDraft}
                  onChange={(e) => setAudioUrlDraft(e.target.value)}
                  placeholder="https://.../soundtrack.mp3"
                  className="w-full bg-[#010a13] border border-fuchsia-500/50 focus:border-[#0ac8b9] rounded px-3 py-2 text-xs text-[#f0e6d2] focus:outline-none"
                />
              </div>
            )}

            {audioSourceMode !== 'none' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="flex justify-between text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                    <span>Audio Track Volume</span>
                    <span className="text-[#0ac8b9]">{Math.round(audioVolumeDraft * 100)}%</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={audioVolumeDraft}
                    onChange={(e) => setAudioVolumeDraft(Number(e.target.value))}
                    className="w-full accent-[#0ac8b9]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a0b0c8] mb-1">
                    Audio Start Offset (Seconds)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={audioOffsetDraft}
                    onChange={(e) => setAudioOffsetDraft(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2.5 py-1 text-xs font-mono text-[#f0e6d2]"
                  />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 text-xs text-[#f0e6d2] pb-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={audioLoopDraft}
                      onChange={(e) => setAudioLoopDraft(e.target.checked)}
                      className="accent-[#0ac8b9]"
                    />
                    <span>Loop audio if shorter than video</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Optional Poster + Featured + Publish */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={posterFileRef}
                type="file"
                accept="image/*"
                onChange={handlePosterSelected}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => posterFileRef.current?.click()}
                className="btn small text-xs flex items-center gap-1.5"
              >
                <ImageIcon className="w-3.5 h-3.5 text-[#0ac8b9]" />
                <span>{posterDraft ? 'Change Poster' : 'Custom Poster (Optional)'}</span>
              </button>
              {posterDraft && (
                <img
                  src={posterDraft}
                  alt="Poster preview"
                  className="h-9 w-16 object-cover rounded border border-[#c89b3c]"
                />
              )}
              <label className="flex items-center gap-1.5 text-xs text-[#f0e6d2] cursor-pointer">
                <input
                  type="checkbox"
                  checked={featuredDraft}
                  onChange={(e) => setFeaturedDraft(e.target.checked)}
                  className="accent-[#0ac8b9]"
                />
                <span>Pin as Featured</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button type="button" onClick={resetStudioForm} className="btn small text-xs">
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingStudio}
                className="hextech-btn-play px-5 py-2 text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSavingStudio ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0ac8b9]" />
                    <span>{uploadStageText || `Saving ${uploadProgress}%`}</span>
                  </>
                ) : (
                  <>
                    {studioMode === 'edit' ? (
                      <Save className="w-3.5 h-3.5 text-[#0ac8b9]" />
                    ) : (
                      <Plus className="w-3.5 h-3.5 text-[#0ac8b9]" />
                    )}
                    <span>
                      {studioMode === 'edit'
                        ? 'Save & Publish Complete Trailer'
                        : 'Publish Trailer Live'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          {isSavingStudio && (
            <div className="h-2 w-full rounded bg-[#010a13] overflow-hidden border border-[#1e3550]">
              <div
                className="h-full bg-gradient-to-r from-[#0ac8b9] via-fuchsia-400 to-[#facc15] transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </form>
      )}

      {/* SEASON FILTER TABS (shown once trailers exist) */}
      {trailers.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {availableSeasons.map((seasonTag) => {
            const count =
              seasonTag === 'All'
                ? trailers.length
                : trailers.filter((t) => (t.season || 'Season 1') === seasonTag).length;
            return (
              <button
                key={seasonTag}
                type="button"
                onClick={() => setSelectedSeason(seasonTag)}
                className={`px-3 py-1.5 rounded text-xs font-semibold border transition-all cursor-pointer ${
                  selectedSeason === seasonTag
                    ? 'bg-[#0f223d] border-[#0ac8b9] text-[#0ac8b9] shadow-[0_0_12px_rgba(10,200,185,0.22)]'
                    : 'bg-[#091428] border-[#1e3550] text-[#a0b0c8] hover:text-white'
                }`}
              >
                {seasonTag} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* EMPTY STATE OR MAIN HEXTECH CINEMA PLAYER + PLAYLIST */}
      {filteredTrailers.length === 0 ? (
        <div className="hextech-panel p-10 text-center space-y-3 border-[#785a28]/70">
          <Film className="w-11 h-11 text-[#c89b3c] mx-auto opacity-80" />
          <div className="font-display font-bold text-lg text-[#f0e6d2]">
            {trailers.length === 0
              ? 'No Season Trailers Published Yet'
              : `No trailers published for ${selectedSeason} yet`}
          </div>
          <p className="text-xs text-[#a0b0c8] max-w-md mx-auto leading-relaxed">
            {dmUnlocked
              ? 'Click "Upload Trailer" above to publish a Season 1 video, mute original audio, and attach a synced custom soundtrack for the whole party.'
              : 'Trailers are curated exclusively by the Campaign Admin / DM. Check back soon when Season 1 cinematics go live!'}
          </p>
          {dmUnlocked && !studioMode && (
            <div className="pt-2">
              <button
                type="button"
                onClick={openCreateStudio}
                className="hextech-btn-play px-5 py-2 text-xs font-display font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#0ac8b9]" />
                <span>Upload First Season Trailer</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          {/* FEATURED UNIFIED AUDIO+VIDEO HEXTECH CINEMA STAGE */}
          {activeTrailer && (
            <div className="lg:col-span-2 hextech-panel overflow-hidden border-2 border-[#c89b3c]/85 shadow-[0_0_30px_rgba(1,10,19,0.9)]">
              {/* Top Cinema Header */}
              <div className="px-4 py-2.5 bg-[#091428] border-b border-[#785a28]/60 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-[#0ac8b9]/20 border border-[#0ac8b9] text-[10px] font-mono font-bold text-[#0ac8b9] shrink-0">
                    {activeTrailer.season || 'Season 1'}
                  </span>
                  {activeTrailer.isFeatured && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-950/80 border border-[#c89b3c] text-[10px] font-mono text-[#facc15] flex items-center gap-1 shrink-0">
                      <Star className="w-2.5 h-2.5 fill-current" /> Featured
                    </span>
                  )}
                  <span className="font-display font-bold text-sm text-[#f0e6d2] truncate">
                    {activeTrailer.title}
                  </span>
                </div>

                {/* Admin-Only Edit & Delete Controls */}
                {dmUnlocked && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditStudio(activeTrailer)}
                      className="px-2.5 py-1 rounded bg-[#1b1407] hover:bg-[#2a1f0a] border border-[#c89b3c]/80 text-[#facc15] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      title="Edit trailer, mute video, or add custom audio"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit / Audio</span>
                    </button>

                    {confirmDeleteId === activeTrailer.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleDelete(activeTrailer)}
                          className="px-2 py-1 rounded bg-red-700 text-white text-[10px] font-bold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded bg-[#010a13] text-[#a0b0c8] text-[10px] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activeTrailer.id)}
                        className="p-1.5 rounded bg-[#010a13] hover:bg-red-950/60 border border-red-900/60 text-red-400 cursor-pointer"
                        title="Delete Trailer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Video Stage Container */}
              <div ref={stageContainerRef} className="bg-[#010a13] flex flex-col">
                <div className="relative aspect-video bg-black flex items-center justify-center group">
                  {loadingMedia ? (
                    <div className="flex flex-col items-center gap-2 text-[#0ac8b9]">
                      <Loader2 className="w-8 h-8 animate-spin" />
                      <span className="text-xs font-mono">Loading Complete Video &amp; Audio Stream...</span>
                    </div>
                  ) : mediaError ? (
                    <div className="p-6 text-center text-xs text-red-300">{mediaError}</div>
                  ) : parsedExternal &&
                    (parsedExternal.kind === 'youtube' || parsedExternal.kind === 'vimeo') ? (
                    <iframe
                      key={`${activeTrailer.id}-${originalVideoMuted}`}
                      src={parsedExternal.embedUrl}
                      title={activeTrailer.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : playableHtml5VideoSrc ? (
                    <>
                      <video
                        ref={videoElRef}
                        key={`${activeTrailer.id}-${playableHtml5VideoSrc}`}
                        src={playableHtml5VideoSrc}
                        poster={activeTrailer.thumbnailDataUrl}
                        muted={originalVideoMuted || viewerMuted}
                        playsInline
                        onClick={handleTogglePlayPause}
                        onLoadedMetadata={(e) => {
                          setDuration(e.currentTarget.duration || 0);
                          applyVolumeRules();
                        }}
                        onTimeUpdate={(e) => {
                          const t = e.currentTarget.currentTime;
                          setCurrentTime(t);
                          if (audioElRef.current && playableCustomAudioSrc && !e.currentTarget.paused) {
                            const expected = computeTargetAudioTime(t, audioElRef.current.duration);
                            if (Math.abs(audioElRef.current.currentTime - expected) > 0.4) {
                              try {
                                audioElRef.current.currentTime = expected;
                              } catch {
                                // ignore
                              }
                            }
                          }
                        }}
                        onPlay={() => {
                          setIsPlaying(true);
                          syncAudioToVideo(true);
                        }}
                        onPause={() => {
                          setIsPlaying(false);
                          if (audioElRef.current) audioElRef.current.pause();
                        }}
                        onEnded={() => {
                          setIsPlaying(false);
                          if (audioElRef.current) {
                            audioElRef.current.pause();
                            audioElRef.current.currentTime = 0;
                          }
                        }}
                        onSeeked={() => syncAudioToVideo(false)}
                        onRateChange={() => syncAudioToVideo(false)}
                        className="w-full h-full object-contain bg-black cursor-pointer"
                      />

                      {/* Big Center Play Overlay when Paused */}
                      {!isPlaying && (
                        <button
                          type="button"
                          onClick={handleTogglePlayPause}
                          aria-label="Play Complete Trailer"
                          className="absolute inset-0 flex items-center justify-center bg-black/30 hover:bg-black/20 transition-colors cursor-pointer"
                        >
                          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#0ac8b9] to-[#c89b3c] text-[#010a13] flex items-center justify-center shadow-[0_0_28px_rgba(10,200,185,0.65)] hover:scale-105 transition-transform">
                            <Play className="w-7 h-7 fill-current ml-1" />
                          </div>
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="p-6 text-center text-xs text-[#a0b0c8]">
                      Select a trailer from the playlist to begin playback.
                    </div>
                  )}

                  {/* Hidden Synchronized Custom Audio Element */}
                  {playableCustomAudioSrc && (
                    <audio
                      ref={audioElRef}
                      key={`${activeTrailer.id}-${playableCustomAudioSrc}`}
                      src={playableCustomAudioSrc}
                      preload="auto"
                      loop={activeTrailer.audioLoop ?? true}
                      className="hidden"
                    />
                  )}
                </div>

                {/* Unified Custom Hextech Cinema Transport Bar (Controls Synced Video + Audio as ONE Complete Trailer) */}
                {playableHtml5VideoSrc && !loadingMedia && (
                  <div className="px-3.5 py-2.5 bg-[#060f1e] border-t border-[#1e3550] flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleTogglePlayPause}
                      className="w-8 h-8 rounded bg-[#0f223d] hover:bg-[#16345c] border border-[#0ac8b9]/70 text-[#0ac8b9] flex items-center justify-center cursor-pointer shrink-0"
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                    </button>

                    {/* Timeline Scrubber */}
                    <div className="flex-1 min-w-[140px] flex items-center gap-2">
                      <span className="text-[10px] font-mono text-[#a0b0c8] tabular-nums w-9 text-right">
                        {formatTime(currentTime)}
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={duration || 100}
                        step={0.1}
                        value={Math.min(currentTime, duration || 100)}
                        onChange={(e) => handleScrub(Number(e.target.value))}
                        className="flex-1 accent-[#0ac8b9] cursor-pointer"
                        aria-label="Trailer timeline"
                      />
                      <span className="text-[10px] font-mono text-[#a0b0c8] tabular-nums w-9">
                        {formatTime(duration)}
                      </span>
                    </div>

                    {/* Volume & Audio State */}
                    <div className="flex items-center gap-2 shrink-0">
                      {originalVideoMuted && !hasCustomAudio ? (
                        <span className="px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/60 text-[10px] font-mono text-amber-200 flex items-center gap-1">
                          <VolumeX className="w-3 h-3" /> Video Muted
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setViewerMuted((m) => !m)}
                            className="p-1.5 rounded bg-[#091428] border border-[#1e3550] text-[#f0e6d2] hover:border-[#0ac8b9] cursor-pointer"
                            aria-label={viewerMuted ? 'Unmute' : 'Mute'}
                          >
                            {viewerMuted || viewerVolume === 0 ? (
                              <VolumeX className="w-3.5 h-3.5 text-red-400" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5 text-[#0ac8b9]" />
                            )}
                          </button>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={viewerMuted ? 0 : viewerVolume}
                            onChange={(e) => {
                              setViewerMuted(false);
                              setViewerVolume(Number(e.target.value));
                            }}
                            className="w-20 accent-[#c89b3c] cursor-pointer"
                            aria-label="Volume"
                          />
                        </>
                      )}

                      <button
                        type="button"
                        onClick={handleFullscreen}
                        className="p-1.5 rounded bg-[#091428] border border-[#1e3550] text-[#a0b0c8] hover:text-white hover:border-[#c89b3c] cursor-pointer"
                        title="Fullscreen"
                        aria-label="Toggle Fullscreen"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* External YouTube/Vimeo + Custom Audio Companion Bar (if Admin linked YT + uploaded audio) */}
                {parsedExternal &&
                  (parsedExternal.kind === 'youtube' || parsedExternal.kind === 'vimeo') &&
                  playableCustomAudioSrc && (
                    <div className="px-4 py-2.5 bg-[#0b1324] border-t border-fuchsia-500/40 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-fuchsia-200 flex items-center gap-1.5 font-semibold">
                        <Music className="w-3.5 h-3.5 text-fuchsia-300" />
                        <span>Synced Soundtrack: {activeTrailer.audioFileName || 'Custom Audio'}</span>
                      </span>
                      <audio controls src={playableCustomAudioSrc} className="h-8" />
                    </div>
                  )}
              </div>

              {/* Synopsis & Audio Status Bar */}
              <div className="p-4 bg-[#091428]/95 border-t border-[#1e3550] space-y-2">
                <p className="text-xs sm:text-sm text-[#dce5f2] leading-relaxed">
                  {activeTrailer.description}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-[#a0b0c8] pt-1">
                  {hasCustomAudio ? (
                    <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 flex items-center gap-1">
                      <Music className="w-3 h-3" /> Complete Audio &amp; Video
                      {activeTrailer.audioFileName ? ` · ${activeTrailer.audioFileName}` : ''}
                    </span>
                  ) : originalVideoMuted ? (
                    <span className="px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/50 text-amber-300 flex items-center gap-1">
                      <VolumeX className="w-3 h-3" /> Original Audio Muted
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-[#010a13] border border-[#1e3550] text-[#0ac8b9] flex items-center gap-1">
                      <Volume2 className="w-3 h-3" /> Original Video Audio
                    </span>
                  )}
                  <span>·</span>
                  <span>Published {new Date(activeTrailer.uploadedAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          )}

          {/* PLAYLIST SIDEBAR */}
          <div className="hextech-panel p-3.5 space-y-2.5">
            <div className="flex items-center justify-between border-b border-[#1e3550] pb-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#c89b3c]">
                Season Reel ({filteredTrailers.length})
              </span>
              <span className="text-[10px] font-mono text-[#0ac8b9]">Click to Watch</span>
            </div>

            <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
              {filteredTrailers.map((tr) => {
                const isSelected = activeTrailer?.id === tr.id;
                const trHasAudio = tr.audioSourceType && tr.audioSourceType !== 'none';
                return (
                  <div
                    key={tr.id}
                    className={`rounded border transition-all ${
                      isSelected
                        ? 'bg-[#0f223d] border-[#0ac8b9] shadow-[0_0_14px_rgba(10,200,185,0.22)]'
                        : 'bg-[#010a13]/85 border-[#1e3550] hover:border-[#c89b3c]/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        triggerBurst(e.clientX, e.clientY, { count: 6, spread: 22 });
                        setActiveTrailerId(tr.id);
                      }}
                      className="w-full text-left p-2.5 flex gap-3 items-center cursor-pointer"
                    >
                      <div className="relative w-24 h-14 rounded bg-[#091428] border border-[#1e3550] overflow-hidden flex items-center justify-center shrink-0">
                        {tr.thumbnailDataUrl ? (
                          <img
                            src={tr.thumbnailDataUrl}
                            alt={tr.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Film className="w-5 h-5 text-[#c89b3c]" />
                        )}
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                          <div className="w-6 h-6 rounded-full bg-[#0ac8b9]/90 text-[#010a13] flex items-center justify-center">
                            <Play className="w-3 h-3 fill-current ml-0.5" />
                          </div>
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-[#091428] border border-[#785a28]/60 text-[#c89b3c]">
                            {tr.season || 'Season 1'}
                          </span>
                          {trHasAudio && (
                            <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-purple-950/80 border border-fuchsia-400/50 text-fuchsia-200">
                              ♪ Audio
                            </span>
                          )}
                          {tr.muteOriginalVideo && !trHasAudio && (
                            <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-amber-950/80 border border-amber-500/50 text-amber-300">
                              Muted
                            </span>
                          )}
                          {tr.isFeatured && (
                            <Star className="w-3 h-3 text-[#facc15] fill-current shrink-0" />
                          )}
                        </div>
                        <div className="font-display font-bold text-xs text-[#f0e6d2] truncate mt-1">
                          {tr.title}
                        </div>
                        <div className="text-[10px] text-[#a0b0c8] line-clamp-1 mt-0.5">
                          {tr.description}
                        </div>
                      </div>
                    </button>

                    {dmUnlocked && (
                      <div className="px-2.5 pb-2 pt-0 flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditStudio(tr)}
                          className="px-2 py-0.5 rounded bg-[#1b1407] hover:bg-[#2a1f0a] border border-[#c89b3c]/60 text-[10px] font-semibold text-[#facc15] flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-2.5 h-2.5" /> Edit / Audio
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
