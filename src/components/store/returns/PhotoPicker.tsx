'use client';

import { useId, useRef, useState } from 'react';
import { Camera, ImageOff, Loader2, RotateCw, X } from 'lucide-react';
import { MAX_PHOTOS, shortName } from '@/lib/store/return-rules';
import type { PhotoSlot } from './usePhotoUploads';

export default function PhotoPicker({
  slots,
  notice,
  disabled,
  onAdd,
  onRemove,
  onRetry,
}: {
  slots: PhotoSlot[];
  notice: string | null;
  disabled?: boolean;
  onAdd: (files: FileList) => void;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [broken, setBroken] = useState<Set<string>>(new Set());
  const full = slots.length >= MAX_PHOTOS;

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {slots.map((s) => (
          <li
            key={s.id}
            className="relative overflow-hidden rounded-media border border-line bg-surface"
          >
            <div className="flex aspect-square items-center justify-center bg-ink/5">
              {broken.has(s.id) ? (
                <ImageOff className="h-8 w-8 text-ink-muted" aria-hidden="true" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={s.preview}
                  alt={`Photo ${shortName(s.name)}`}
                  className="h-full w-full object-cover"
                  onError={() => setBroken((b) => new Set(b).add(s.id))}
                />
              )}
              {s.status === 'uploading' && (
                <span
                  className="absolute inset-0 flex items-center justify-center bg-paper/70"
                  role="status"
                >
                  <Loader2 className="h-6 w-6 animate-spin text-ink" aria-label="Uploading" />
                </span>
              )}
            </div>
            <div className="px-2.5 py-2 text-note">
              <p className="truncate text-ink-muted">{shortName(s.name, 22)}</p>
              {s.status === 'done' && <p className="font-semibold text-forest">Uploaded</p>}
              {s.status === 'uploading' && <p className="text-ink-muted">Uploading</p>}
              {s.status === 'error' && (
                <p className="break-words text-red-700" role="alert">
                  {s.error}
                </p>
              )}
              {s.status === 'error' && !/not a photo we accept/.test(s.error ?? '') && (
                <button
                  type="button"
                  onClick={() => onRetry(s.id)}
                  className="mt-1 inline-flex items-center gap-1 font-semibold text-yellow-ink hover:text-ink"
                >
                  <RotateCw className="h-3 w-3" aria-hidden="true" /> Try again
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => onRemove(s.id)}
              disabled={disabled}
              aria-label={`Remove photo ${shortName(s.name)}`}
              className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-ink/70 text-paper transition hover:bg-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </li>
        ))}
        {!full && (
          <li>
            <label
              htmlFor={inputId}
              className={`flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-media border-2 border-dashed border-line text-center text-note text-ink-muted transition hover:border-ink/30 hover:text-ink ${
                disabled ? 'pointer-events-none opacity-50' : ''
              }`}
            >
              <Camera className="h-6 w-6" aria-hidden="true" />
              <span>Add photos</span>
              <span className="text-note text-ink-muted">
                {slots.length}/{MAX_PHOTOS}
              </span>
            </label>
          </li>
        )}
      </ul>
      <input
        id={inputId}
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
        multiple
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          if (e.target.files && e.target.files.length) onAdd(e.target.files);
          e.target.value = ''; // the same photo can be chosen again after removing it
        }}
      />
      {notice && (
        <p className="mt-2 text-note text-ink-muted" role="status">
          {notice}
        </p>
      )}
    </div>
  );
}
