'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { ApiError, errorMessage, storeApi } from '@/lib/store/client';
import {
  RETURN_STEPS,
  buildReturnPayload,
  clampQty,
  stepProblem,
  validateReturn,
} from '@/lib/store/return-rules';
import { formatDateTime } from '@/lib/format';
import { ErrorPanel, LoadingBlock, Notice } from '@/components/store/ui/Notice';
import BackLink from '@/components/store/ui/BackLink';
import { BTN_PRIMARY, BTN_SECONDARY, CARD, PAGE } from '@/components/store/ui/styles';
import type { ReturnKind, ReturnOptions, ReturnReason } from '@/lib/store/types';
import StepBar from '@/components/store/ui/StepBar';
import { FixStep, PacksStep, PhotosStep, ProblemStep } from './ReturnSteps';
import { usePhotoUploads } from './usePhotoUploads';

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
  const [step, setStep] = useState(0);
  // Pack pictures by unit. The form works without them, so a failure is not shown.
  const [pictures, setPictures] = useState<Record<string, string>>({});
  const top = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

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
        // With only one pack that can come back, it is already the one.
        const open = o.lines.filter((l) => l.returnable_qty > 0);
        if (open.length === 1 && Object.keys(prev).length === 0) next[open[0]!.sku_id] = 1;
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

  useEffect(() => {
    let live = true;
    storeApi
      .order(code)
      .then((o) => {
        if (live) setPictures(Object.fromEntries(o.items.map((i) => [i.sku_id ?? i.name, i.image])));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [code]);

  // Each new step starts at the top, and a screen reader hears its question.
  useEffect(() => {
    if (!moved.current) return;
    top.current?.scrollIntoView({ block: 'start' });
    top.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }, [step]);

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

  const draft = {
    kind,
    reason,
    note,
    qty,
    photoKeys: photos.keys,
    photosPending: photos.pending,
  };

  const goTo = (n: number) => {
    moved.current = true;
    setError(null);
    setStep(n);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending.current || !options) return;
    setError(null);
    const here = stepProblem(step, draft, options);
    if (step < RETURN_STEPS.length - 1) {
      if (here) setError(here);
      else goTo(step + 1);
      return;
    }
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
      if (err instanceof ApiError && (err.status === 409 || err.status === 422)) {
        moved.current = true;
        setStep(0);
        void load();
      }
      sending.current = false;
      setBusy(false);
    }
  };

  const back = (
    <BackLink href={`/store/orders/${encodeURIComponent(code)}/`}>Order {code}</BackLink>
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
        <h1 className="mt-4 text-head">Return or replace</h1>
        <Notice tone="warn" className="mt-6 max-w-xl">
          {!options.eligible
            ? (options.reason ?? 'Returns are not open for this order.')
            : 'Every item on this order already has a return or replacement request.'}
        </Notice>
        <div className="mt-6 flex flex-wrap gap-4 text-note">
          <Link href="/store/returns/" className="font-semibold text-yellow-ink hover:text-ink">
            See your requests
          </Link>
          <Link
            href={`/store/support/new/?order=${encodeURIComponent(code)}`}
            className="font-semibold text-yellow-ink hover:text-ink"
          >
            Contact support
          </Link>
        </div>
      </div>
    );
  }

  const last = step === RETURN_STEPS.length - 1;

  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-3xl">
        {back}
        <h1 className="mt-4 text-head">Return or replace</h1>
        {options.closes_at ? (
          <p className="mt-2 text-copy text-ink">Open until {formatDateTime(options.closes_at)}.</p>
        ) : null}

        <div ref={top} className="scroll-mt-28">
          <div className="mt-6">
            <StepBar steps={RETURN_STEPS} step={step} onBack={goTo} />
          </div>
          <form onSubmit={submit} className={`mt-4 ${CARD}`} noValidate>
            <fieldset disabled={busy} className="min-w-0">
              {step === 0 && (
                <PacksStep lines={options.lines} qty={qty} pictures={pictures} setQty={setQty} />
              )}
              {step === 1 && (
                <ProblemStep
                  reasons={options.reasons}
                  reason={reason}
                  setReason={setReason}
                  note={note}
                  setNote={setNote}
                />
              )}
              {step === 2 && <PhotosStep photos={photos} disabled={busy} />}
              {step === 3 && (
                <FixStep
                  kind={kind}
                  setKind={setKind}
                  lines={options.lines}
                  qty={qty}
                  pictures={pictures}
                  reason={reason}
                  photos={photos.slots.filter((p) => p.status === 'done').map((p) => p.preview)}
                  onChange={goTo}
                />
              )}
            </fieldset>

            {error && (
              <Notice tone="error" className="mt-6">
                {error}
              </Notice>
            )}

            <div className="sticky bottom-0 -mx-6 -mb-6 mt-6 flex gap-3 rounded-b-card border-t border-line bg-white p-4 md:-mx-8 md:-mb-8 md:px-8">
              {step > 0 && (
                <button type="button" onClick={() => goTo(step - 1)} disabled={busy} className={`${BTN_SECONDARY} min-h-12 px-6`}>
                  Back
                </button>
              )}
              <button type="submit" disabled={busy} className={`${BTN_PRIMARY} flex-1 sm:ml-auto sm:flex-none sm:px-12`}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {!last ? 'Continue' : kind === 'replacement' ? 'Request replacement' : 'Request return'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
