'use client';

// Phone cameras make photos of 4 to 12 MB; the server accepts 8 MB. A JPEG, PNG or WebP
// over the limit is redrawn smaller in the browser. HEIC cannot be redrawn in most
// browsers, so it is sent as it is (and refused with a clear message if it is too big).

import { MAX_PHOTO_BYTES } from './return-rules';

const TARGET_BYTES = MAX_PHOTO_BYTES - 512 * 1024; // keep a margin under the limit
const MAX_SIDE = 2400;

export async function shrinkImage(file: File): Promise<File | Blob> {
  if (file.size <= TARGET_BYTES) return file;
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    for (const quality of [0.85, 0.7, 0.55, 0.4]) {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', quality));
      if (blob && blob.size <= TARGET_BYTES) return blob;
    }
    return file;
  } catch {
    return file;
  }
}
