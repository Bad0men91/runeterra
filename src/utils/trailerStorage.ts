import {
  Bytes,
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
} from 'firebase/firestore';
import {
  db,
  OperationType,
  formatFirestoreError,
} from '../lib/firebase';

const CHUNK_RAW_BYTES = 256 * 1024; // 256 KiB binary chunks — well under Firestore's 1 MiB document cap with zero Base64 inflation
const UPLOAD_CONCURRENCY = 3;
const MAX_CHUNK_RETRIES = 3;

export const MAX_TRAILER_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB direct video upload cap
export const MAX_TRAILER_AUDIO_BYTES = 12 * 1024 * 1024; // 12 MB custom audio upload cap

const videoBlobUrlCache = new Map<string, string>();
const audioBlobUrlCache = new Map<string, string>();

interface StoredMediaChunk {
  index?: number;
  bytes?: Bytes;
  data?: string;
}

/**
 * Captures a lightweight JPEG poster frame and duration from a local video File.
 */
export async function captureVideoMetadata(
  file: File
): Promise<{ thumbnailDataUrl?: string; durationSec?: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = url;

    let finished = false;
    const cleanup = (res: { thumbnailDataUrl?: string; durationSec?: number }) => {
      if (finished) return;
      finished = true;
      URL.revokeObjectURL(url);
      resolve(res);
    };

    const timeout = setTimeout(() => cleanup({}), 6000);

    video.onloadedmetadata = () => {
      const durationSec = Number.isFinite(video.duration) ? Math.round(video.duration) : undefined;
      try {
        video.currentTime = Math.min(1.2, Math.max(0.1, (video.duration || 2) * 0.15));
      } catch {
        clearTimeout(timeout);
        cleanup({ durationSec });
      }
    };

    video.onseeked = () => {
      try {
        const w = video.videoWidth || 640;
        const h = video.videoHeight || 360;
        const scale = Math.min(1, 560 / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(160, Math.round(w * scale));
        canvas.height = Math.max(90, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const thumb = canvas.toDataURL('image/jpeg', 0.72);
          clearTimeout(timeout);
          cleanup({
            thumbnailDataUrl: thumb,
            durationSec: Number.isFinite(video.duration) ? Math.round(video.duration) : undefined,
          });
          return;
        }
      } catch {
        // Fallback without thumbnail
      }
      clearTimeout(timeout);
      cleanup({
        durationSec: Number.isFinite(video.duration) ? Math.round(video.duration) : undefined,
      });
    };

    video.onerror = () => {
      clearTimeout(timeout);
      cleanup({});
    };
  });
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function buildChunkUploadErrorMessage(err: unknown, mediaLabel: string): string {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('permission') || lower.includes('insufficient')) {
    return `Cloud upload blocked by Firestore permissions while saving ${mediaLabel}. Please refresh and try again.`;
  }
  if (lower.includes('quota') || lower.includes('resource-exhausted') || lower.includes('resource exhausted')) {
    return `Firestore cloud storage quota reached while uploading ${mediaLabel}. Try again later or paste a direct URL.`;
  }
  if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) {
    return `Network connection interrupted while uploading ${mediaLabel}. Check your connection and retry.`;
  }
  return `Cloud upload failed while saving ${mediaLabel} (${rawMessage.slice(0, 120)}).`;
}

async function writeChunkWithRetry(
  chunkRef: ReturnType<typeof doc>,
  index: number,
  slice: Uint8Array,
  pathForLog: string
): Promise<void> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_CHUNK_RETRIES; attempt++) {
    try {
      await setDoc(chunkRef, {
        index,
        bytes: Bytes.fromUint8Array(slice),
      });
      return;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      // Do not retry non-transient permission or invalid-argument failures
      if (msg.includes('permission') || msg.includes('invalid-argument') || attempt === MAX_CHUNK_RETRIES) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
    }
  }

  const errInfo = formatFirestoreError(lastError, OperationType.WRITE, pathForLog);
  console.error('Firestore chunk upload error:', JSON.stringify(errInfo));
  throw lastError;
}

async function uploadBinaryChunksToSubcollection(
  trailerId: string,
  subcollection: 'chunks' | 'audioChunks',
  file: File,
  mediaLabel: string,
  onProgress?: (pct: number) => void
): Promise<{ chunkCount: number; sizeBytes: number }> {
  onProgress?.(5);
  const buffer = await file.arrayBuffer();
  const fullBytes = new Uint8Array(buffer);
  const totalChunks = Math.max(1, Math.ceil(fullBytes.byteLength / CHUNK_RAW_BYTES));

  let completed = 0;
  let nextIndex = 0;

  const worker = async () => {
    while (nextIndex < totalChunks) {
      const i = nextIndex++;
      const start = i * CHUNK_RAW_BYTES;
      const end = Math.min(fullBytes.byteLength, start + CHUNK_RAW_BYTES);
      const slice = fullBytes.subarray(start, end);
      const chunkId = String(i).padStart(4, '0');
      const chunkRef = doc(
        db,
        'campaigns',
        'main-campaign',
        'trailers',
        trailerId,
        subcollection,
        chunkId
      );
      const pathForLog = `campaigns/main-campaign/trailers/${trailerId}/${subcollection}/${chunkId}`;

      try {
        await writeChunkWithRetry(chunkRef, i, slice, pathForLog);
      } catch (err) {
        throw new Error(buildChunkUploadErrorMessage(err, mediaLabel));
      }

      completed++;
      onProgress?.(Math.min(96, Math.round((completed / totalChunks) * 90) + 5));
    }
  };

  const workers = Array.from({ length: Math.min(UPLOAD_CONCURRENCY, totalChunks) }, () => worker());
  await Promise.all(workers);

  return {
    chunkCount: totalChunks,
    sizeBytes: file.size,
  };
}

function assembleChunksToBlobUrl(parts: StoredMediaChunk[], mimeType: string): string {
  const byteBuffers: BlobPart[] = [];
  for (const part of parts) {
    if (part.bytes && typeof part.bytes.toUint8Array === 'function') {
      const arr = part.bytes.toUint8Array();
      byteBuffers.push(new Uint8Array(arr));
    } else if (typeof part.data === 'string' && part.data.length > 0) {
      const decoded = base64ToUint8Array(part.data);
      byteBuffers.push(new Uint8Array(decoded));
    }
  }
  const blob = new Blob(byteBuffers, { type: mimeType });
  return URL.createObjectURL(blob);
}

/**
 * Splits a video File into safe 256 KiB binary chunks in Firestore under
 * `campaigns/main-campaign/trailers/{trailerId}/chunks/{index}` and caches its Blob URL.
 */
export async function uploadVideoChunksToFirestore(
  trailerId: string,
  file: File,
  onProgress?: (pct: number) => void
): Promise<{ chunkCount: number; mimeType: string; sizeBytes: number; blobUrl: string }> {
  if (file.size > MAX_TRAILER_UPLOAD_BYTES) {
    throw new Error('Video file exceeds the 15 MB direct upload limit. Compress it or paste a direct video link.');
  }

  // Clean up any previous video chunks first so shorter replacements don't leave trailing chunks
  await deleteVideoChunksFromFirestore(trailerId);

  const { chunkCount, sizeBytes } = await uploadBinaryChunksToSubcollection(
    trailerId,
    'chunks',
    file,
    'video chunks',
    onProgress
  );

  const prevCached = videoBlobUrlCache.get(trailerId);
  if (prevCached) URL.revokeObjectURL(prevCached);
  const blobUrl = URL.createObjectURL(file);
  videoBlobUrlCache.set(trailerId, blobUrl);
  onProgress?.(100);

  return {
    chunkCount,
    mimeType: file.type || 'video/mp4',
    sizeBytes,
    blobUrl,
  };
}

/**
 * Reassembles chunked Firestore video data into a playable local Blob URL (cached in memory).
 */
export async function loadVideoBlobUrlFromFirestore(
  trailerId: string,
  mimeType = 'video/mp4'
): Promise<string> {
  const cached = videoBlobUrlCache.get(trailerId);
  if (cached) return cached;

  const chunksCol = collection(db, 'campaigns', 'main-campaign', 'trailers', trailerId, 'chunks');
  try {
    const snap = await getDocs(chunksCol);
    const parts = snap.docs
      .map((d) => d.data() as StoredMediaChunk)
      .sort((a, b) => (a.index || 0) - (b.index || 0));

    if (parts.length === 0) {
      throw new Error('No video data found for this trailer.');
    }

    const url = assembleChunksToBlobUrl(parts, mimeType || 'video/mp4');
    videoBlobUrlCache.set(trailerId, url);
    return url;
  } catch (err) {
    const errInfo = formatFirestoreError(
      err,
      OperationType.LIST,
      `campaigns/main-campaign/trailers/${trailerId}/chunks`
    );
    console.error('Firestore video chunk read error:', JSON.stringify(errInfo));
    throw err;
  }
}

/**
 * Deletes all stored video chunks for a deleted trailer.
 */
export async function deleteVideoChunksFromFirestore(trailerId: string): Promise<void> {
  const cached = videoBlobUrlCache.get(trailerId);
  if (cached) {
    URL.revokeObjectURL(cached);
    videoBlobUrlCache.delete(trailerId);
  }
  try {
    const chunksCol = collection(db, 'campaigns', 'main-campaign', 'trailers', trailerId, 'chunks');
    const snap = await getDocs(chunksCol);
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  } catch {
    // Non-fatal cleanup
  }
}

/**
 * Splits a custom audio track File (MP3/WAV/OGG/M4A) into 256 KiB binary chunks in Firestore under
 * `campaigns/main-campaign/trailers/{trailerId}/audioChunks/{index}` and caches its Blob URL.
 */
export async function uploadAudioChunksToFirestore(
  trailerId: string,
  file: File,
  onProgress?: (pct: number) => void
): Promise<{ chunkCount: number; mimeType: string; sizeBytes: number; blobUrl: string }> {
  if (file.size > MAX_TRAILER_AUDIO_BYTES) {
    throw new Error('Audio file exceeds the 12 MB direct upload limit. Compress it or paste an audio URL.');
  }

  // Clean up any previous audio chunks first so shorter tracks don't leave trailing chunks
  await deleteAudioChunksFromFirestore(trailerId);

  const { chunkCount, sizeBytes } = await uploadBinaryChunksToSubcollection(
    trailerId,
    'audioChunks',
    file,
    'custom audio chunks',
    onProgress
  );

  const blobUrl = URL.createObjectURL(file);
  audioBlobUrlCache.set(trailerId, blobUrl);
  onProgress?.(100);

  return {
    chunkCount,
    mimeType: file.type || 'audio/mpeg',
    sizeBytes,
    blobUrl,
  };
}

/**
 * Reassembles chunked Firestore custom audio track into a playable local Blob URL (cached).
 */
export async function loadAudioBlobUrlFromFirestore(
  trailerId: string,
  mimeType = 'audio/mpeg'
): Promise<string> {
  const cached = audioBlobUrlCache.get(trailerId);
  if (cached) return cached;

  const chunksCol = collection(db, 'campaigns', 'main-campaign', 'trailers', trailerId, 'audioChunks');
  try {
    const snap = await getDocs(chunksCol);
    const parts = snap.docs
      .map((d) => d.data() as StoredMediaChunk)
      .sort((a, b) => (a.index || 0) - (b.index || 0));

    if (parts.length === 0) {
      throw new Error('No audio track data found for this trailer.');
    }

    const url = assembleChunksToBlobUrl(parts, mimeType || 'audio/mpeg');
    audioBlobUrlCache.set(trailerId, url);
    return url;
  } catch (err) {
    const errInfo = formatFirestoreError(
      err,
      OperationType.LIST,
      `campaigns/main-campaign/trailers/${trailerId}/audioChunks`
    );
    console.error('Firestore audio chunk read error:', JSON.stringify(errInfo));
    throw err;
  }
}

/**
 * Deletes all stored custom audio chunks for a trailer.
 */
export async function deleteAudioChunksFromFirestore(trailerId: string): Promise<void> {
  const cached = audioBlobUrlCache.get(trailerId);
  if (cached) {
    URL.revokeObjectURL(cached);
    audioBlobUrlCache.delete(trailerId);
  }
  try {
    const chunksCol = collection(db, 'campaigns', 'main-campaign', 'trailers', trailerId, 'audioChunks');
    const snap = await getDocs(chunksCol);
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  } catch {
    // Non-fatal cleanup
  }
}

/**
 * Detects whether a pasted URL is a YouTube/Vimeo embed link or a direct HTML5 video URL.
 */
export function parseVideoUrlKind(
  rawUrl?: string,
  forceMuted = false
): { kind: 'youtube' | 'vimeo' | 'direct'; embedUrl: string } | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();

  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  if (ytMatch) {
    return {
      kind: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0${forceMuted ? '&mute=1' : ''}`,
    };
  }

  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    return {
      kind: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}${forceMuted ? '?muted=1' : ''}`,
    };
  }

  return {
    kind: 'direct',
    embedUrl: trimmed,
  };
}
