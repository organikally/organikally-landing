'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Minus, Plus } from 'lucide-react';
import { ApiError, errorMessage, storeApi } from '@/lib/store/client';
import {
  KIND_LABELS,
  MAX_NOTE,
  MAX_PHOTOS,
  REASON_LABELS,
  buildReturnPayload,
  clampQty,
  validateReturn,
} from '@/lib/store/return-rules';
import { formatDateTime } from '@/lib/format';
import { ErrorPanel, LoadingBlock, Notice } from '@/components/store/ui/Notice';
import { BTN_PRIMARY, FIELD, PAGE } from '@/components/store/ui/styles';
import type { ReturnKind, ReturnOptions, ReturnReason } from '@/lib/store/types';
import PhotoPicker from './PhotoPicker';
import { usePhotoUploads } from './usePhotoUploads';

const KIND_HELP: Record<ReturnKind, string> = {
  return: 'We refund the items to your original payment method.',
  replacement: 'We send the same items again at no cost, subject to stock.',
};

export default function ReturnRequestView({ code }: { code: string }) {
  const router = useRouter();
  const [options, setOptions] = useState<ReturnOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [kind, setKind] = useState<ReturnKind>('return');
  const [reason, setReason] = useState<ReturnReason | ''>('');
  const [qty, setQty] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);
  const photos = usePhotoUploads();

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const o = await storeApi.returnOptions(code);
      setOptions(o);
      // A reload keeps what was chosen, trimmed to what can still be returned.
      setQty((prev) => {
        const next: Record<string, number> = {};
        for (const l of o.lines) next[l.sku_id] = clampQty(prev[l.sku_id] ?? 0, l.returnable_qty);
        // Keep the same object when nothing changed, so the form does not think it was edited.
        const same =
          Object.keys(next).length === Object.keys(prev).length &&
          Object.keys(next).every((k) => next[k] === prev[k]);
        return same ? prev : next;
      });
    } catch (e) {
      setLoadError(errorMessage(e, 'We could not load the return options.'));
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void load();
  }, [load]);

  // A message about a missing piece goes away as soon as the shopper changes something.
  useEffect(() => {
    setError(null);
  }, [kind, reason, qty, note, photos.keys.length]);

  // Warn before a tab is closed with photos uploaded but the request not sent.
  const hasWork = photos.slots.length > 0 && !busy;
  useEffect(() => {
    if (!hasWork) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [hasWork]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending.current || !options) return;
    setError(null);
    const draft = { kind, reason, note, qty, photoKeys: photos.keys, photosPending: photos.pending };
    const problem = validateReturn(draft, options);
    if (problem) {
      setError(problem);
      return;
    }
    sending.current = true;
    setBusy(true);
    try {
      const created = await storeApi.createReturn(code, buildReturnPayload(draft, options));
      router.push(`/store/returns/${encodeURIComponent(created.code)}/?new=1`);
    } catch (err) {
      setError(errorMessage(err, 'We could not send your request. Please try again.'));
      // 409/422: the order or the units changed. Show the real numbers again.
      if (err instanceof ApiError && (err.status === 409 || err.status === 422)) void load();
      sending.current = false;
      setBusy(false);
    }
  };

  const back = (
    <Link
      href={`/store/orders/${encodeURIComponent(code)}/`}
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-yellow-ink hover:text-ink"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Order {code}
    </Link>
  );

  if (loading && !options) return <LoadingBlock label="Loading return options" />;
  if (loadError && !options) {
    return (
      <div className={PAGE}>
        {back}
        <div className="mt-6">
          <ErrorPanel message={loadError} onRetry={() => void load()} />
        </div>
      </div>
    );
  }
  if (!options) return null;

  const returnable = options.lines.filter((l) => l.returnable_qty > 0);
  if (!options.eligible || returnable.length === 0) {
    return (
      <div className={PAGE}>
        {back}
        <h1 className="t-headline mt-4 font-semibold text-ink">Return or replace</h1>
        <Notice tone="warn" className="mt-6 max-w-xl">
          {!options.eligible
            ? (options.reason ?? 'Returns are not open for this order.')
            : 'Every item on this order already has a return or replacement request.'}
        </Notice>
        <div className="mt-6 flex flex-wrap gap-4 text-sm">
          <Link href="/store/returns/" className="font-semibold text-yellow-ink hover:text-ink">
            See your requests
          </Link>
          <Link href={`/store/support/new/?order=${encodeURIComponent(code)}`} className="font-semibold text-yellow-ink hover:text-ink">
            Contact support
          </Link>
        </div>
      </div>
    );
  }

  const locked = busy;

  return (
    <div className={PAGE}>
      {back}
      <h1 className="t-headline mt-4 font-semibold text-ink">Return or replace</h1>
      <p className="mt-2 max-w-xl text-ink-muted">
        Tell us what went wrong and show us with photos.
        {options.closes_at ? <> This is open until {formatDateTime(options.closes_at)}.</> : null}
      </p>

      <form onSubmit={submit} className="mt-8 max-w-2xl space-y-9" noValidate>
        <fieldset disabled={locked} className="space-y-3">
          <legend className="font-semibold text-ink">What would you like?</legend>
          {(['return', 'replacement'] as ReturnKind[]).map((k) => (
            <label
              key={k}
              className={`flex cursor-pointer gap-3 rounded-card border p-4 transition ${
                kind === k ? 'border-ink bg-surface' : 'border-line hover:border-ink/30'
              }`}
            >
              <input
                type="radio"
                name="kind"
                checked={kind === k}
                onChange={() => setKind(k)}
                className="mt-1 h-4 w-4 accent-[#1B5E20]"
              />
              <span className="text-sm">
                <span className="font-semibold text-ink">{KIND_LABELS[k]}</span>
                <span className="block text-ink-muted">{KIND_HELP[k]}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <fieldset disabled={locked} className="space-y-2">
          <legend className="font-semibold text-ink">What went wrong?</legend>
          {options.reasons.map((r) => (
            <label
              key={r}
              className={`flex cursor-pointer items-center gap-3 rounded-card border px-4 py-3 text-sm transition ${
                reason === r ? 'border-ink bg-surface' : 'border-line hover:border-ink/30'
              }`}
            >
              <input
                type="radio"
                name="reason"
                checked={reason === r}
                onChange={() => setReason(r)}
                className="h-4 w-4 accent-[#1B5E20]"
              />
              <span className="text-ink">{REASON_LABELS[r] ?? r}</span>
            </label>
          ))}
        </fieldset>

        <fieldset disabled={locked}>
          <legend className="font-semibold text-ink">Which items?</legend>
          <ul className="mt-3 divide-y divide-line rounded-card border border-line">
            {options.lines.map((l) => {
              const value = qty[l.sku_id] ?? 0;
              const none = l.returnable_qty <= 0;
              return (
                <li key={l.sku_id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-ink">{l.name}</p>
                    <p className="text-xs text-ink-faint">
                      {none
                        ? 'Already requested'
                        : `You bought ${l.qty}${l.returnable_qty < l.qty ? `, ${l.returnable_qty} can still be returned` : ''}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1" role="group" aria-label={`Quantity for ${l.name}`}>
                    <button
                      type="button"
                      aria-label={`One fewer ${l.name}`}
                      disabled={none || value <= 0}
                      onClick={() => setQty((q) => ({ ...q, [l.sku_id]: clampQty(value - 1, l.returnable_qty) }))}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink transition hover:bg-surface disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="tnum w-8 text-center font-semibold text-ink" aria-live="polite">
                      {value}
                    </span>
                    <button
                      type="button"
                      aria-label={`One more ${l.name}`}
                      disabled={none || value >= l.returnable_qty}
                      onClick={() => setQty((q) => ({ ...q, [l.sku_id]: clampQty(value + 1, l.returnable_qty) }))}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink transition hover:bg-surface disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </fieldset>

        <div>
          <label htmlFor="return-note" className="font-semibold text-ink">
            Tell us more <span className="font-normal text-ink-faint">(optional)</span>
          </label>
          <textarea
            id="return-note"
            rows={3}
            maxLength={MAX_NOTE}
            disabled={locked}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={`${FIELD} mt-2 resize-y`}
            placeholder="For example: the bottle cap was cracked when it arrived."
          />
          <p className="tnum mt-1 text-right text-xs text-ink-faint">
            {note.length}/{MAX_NOTE}
          </p>
        </div>

        <div>
          <p className="font-semibold text-ink" id="photos-h">
            Photos <span className="text-sm font-normal text-ink-faint">(1 to {MAX_PHOTOS}, required)</span>
          </p>
          <p className="mb-3 mt-1 text-sm text-ink-muted">
            Show the product and its packaging. Only our team sees these photos.
          </p>
          <PhotoPicker
            slots={photos.slots}
            notice={photos.notice}
            disabled={locked}
            onAdd={photos.add}
            onRemove={photos.remove}
            onRetry={photos.retry}
          />
        </div>

        {error && <Notice tone="error">{error}</Notice>}

        <div>
          <button type="submit" disabled={busy} className={`${BTN_PRIMARY} w-full sm:w-auto`}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {kind === 'replacement' ? 'Request replacement' : 'Request return'}
          </button>
          {photos.pending > 0 && (
            <p className="mt-2 text-sm text-ink-faint">Waiting for your photos to finish uploading.</p>
          )}
        </div>
      </form>
    </div>
  );
}
