/**
 * Client-side image compression for persistent Firestore artwork uploads.
 * Resizes images cleanly and encodes as JPEG so each Firestore document
 * stays compact (~25-70 KB) and renders crisply across players.
 */
const MAX_FIRESTORE_DATA_URL_CHARS = 240_000;

export async function compressImageFileToDataUrl(
  file: File,
  maxDimension = 440,
  quality = 0.78
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, WebP, or GIF).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Image is too large (max 12 MB before compression).');
  }

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid or corrupted image file.'));
      img.onload = () => {
        try {
          const naturalMax = Math.max(img.width || 1, img.height || 1);
          const dimensionSteps = [
            maxDimension,
            Math.round(maxDimension * 0.78),
            Math.round(maxDimension * 0.58),
            320,
          ];
          const qualitySteps = Array.from(
            new Set([quality, Math.min(quality, 0.72), 0.62, 0.5])
          );

          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Your browser could not initialize image processing.'));
            return;
          }

          let bestDataUrl = '';
          for (const targetDim of dimensionSteps) {
            const scale = Math.min(1, targetDim / naturalMax);
            const width = Math.max(1, Math.round((img.width || 1) * scale));
            const height = Math.max(1, Math.round((img.height || 1) * scale));
            canvas.width = width;
            canvas.height = height;

            // Subtle obsidian backdrop in case PNG/WebP has transparency
            ctx.fillStyle = '#091428';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);

            for (const q of qualitySteps) {
              bestDataUrl = canvas.toDataURL('image/jpeg', q);
              if (bestDataUrl.length <= MAX_FIRESTORE_DATA_URL_CHARS) {
                resolve(bestDataUrl);
                return;
              }
            }
          }

          if (bestDataUrl && bestDataUrl.length <= 700_000) {
            resolve(bestDataUrl);
          } else {
            reject(new Error('Image is still too large after compression. Try a smaller file.'));
          }
        } catch {
          reject(new Error('Failed to process image artwork.'));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
