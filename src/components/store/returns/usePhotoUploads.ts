'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage, storeApi } from '@/lib/store/client';
import { shrinkImage } from '@/lib/store/image-shrink';
import { MAX_PHOTOS, checkPhotoFile, checkPhotoSize } from '@/lib/store/return-rules';

export type PhotoSlot = {
  id: string;
  name: string;
  preview: string;
  status: 'uploading' | 'done' | 'error';
  key?: string;
  error?: string;
};

type Internal = { file: File; blob?: File | Blob; controller?: AbortController };

let counter = 0;

// Photos are uploaded one at a time as soon as they are chosen (the server hands back a
// private key; the return request carries only the keys). A failed photo can be tried
// again or removed; removing one that is still uploading cancels it.
export function usePhotoUploads() {
  const [slots, setSlots] = useState<PhotoSlot[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const internals = useRef(new Map<string, Internal>());
  const chain = useRef<Promise<void>>(Promise.resolve());
  const alive = useRef(true);
  const slotsRef = useRef<PhotoSlot[]>([]);
  slotsRef.current = slots;

  useEffect(() => {
    alive.current = true;
    const map = internals.current;
    return () => {
      alive.current = false;
      for (const [, i] of map) i.controller?.abort();
      for (const s of slotsRef.current) URL.revokeObjectURL(s.preview);
    };
  }, []);

  const patch = useCallback((id: string, p: Partial<PhotoSlot>) => {
    if (!alive.current) return;
    setSlots((prev) => prev.map((s) => (s.id === id ? { ...s, ...p } : s)));
  }, []);

  const upload = useCallback(
    (id: string) => {
      chain.current = chain.current.then(async () => {
        const item = internals.current.get(id);
        if (!item || !alive.current) return;
        const controller = new AbortController();
        item.controller = controller;
        patch(id, { status: 'uploading', error: undefined });
        try {
          if (!item.blob) {
            item.blob = await shrinkImage(item.file);
            const tooBig = checkPhotoSize({ name: item.file.name, size: item.blob.size });
            if (tooBig) throw new Error(tooBig);
          }
          if (controller.signal.aborted) return;
          const sent = await storeApi.uploadReturnPhoto(item.blob, item.file.name, controller.signal);
          if (controller.signal.aborted || !internals.current.has(id)) return;
          patch(id, { status: 'done', key: sent.key });
        } catch (e) {
          if (controller.signal.aborted && !internals.current.has(id)) return;
          const msg = e instanceof Error && !('status' in e) ? e.message : errorMessage(e, 'Upload failed.');
          patch(id, { status: 'error', error: msg });
        }
      });
    },
    [patch],
  );

  const add = useCallback(
    (files: FileList | File[]) => {
      const list = Array.from(files);
      setNotice(null);
      const room = MAX_PHOTOS - slotsRef.current.length;
      if (room <= 0) {
        setNotice(`You can add up to ${MAX_PHOTOS} photos.`);
        return;
      }
      if (list.length > room) setNotice(`Only ${room} more ${room === 1 ? 'photo' : 'photos'} fit. The rest were left out.`);
      const fresh: PhotoSlot[] = [];
      for (const file of list.slice(0, room)) {
        const id = `p${++counter}`;
        const bad = checkPhotoFile(file);
        internals.current.set(id, { file });
        fresh.push({
          id,
          name: file.name,
          preview: URL.createObjectURL(file),
          status: bad ? 'error' : 'uploading',
          error: bad ?? undefined,
        });
      }
      setSlots((prev) => [...prev, ...fresh]);
      for (const s of fresh) if (s.status === 'uploading') upload(s.id);
    },
    [upload],
  );

  const remove = useCallback((id: string) => {
    const item = internals.current.get(id);
    item?.controller?.abort();
    internals.current.delete(id);
    setSlots((prev) => {
      const gone = prev.find((s) => s.id === id);
      if (gone) URL.revokeObjectURL(gone.preview);
      return prev.filter((s) => s.id !== id);
    });
    setNotice(null);
  }, []);

  const retry = useCallback(
    (id: string) => {
      const item = internals.current.get(id);
      if (!item) return;
      if (checkPhotoFile(item.file)) return; // wrong type: nothing to retry
      upload(id);
    },
    [upload],
  );

  return {
    slots,
    notice,
    add,
    remove,
    retry,
    keys: slots.filter((s) => s.status === 'done' && s.key).map((s) => s.key as string),
    /** photos that are still uploading or failed: the form must not be sent yet */
    pending: slots.filter((s) => s.status !== 'done').length,
  };
}
