'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ImageOff } from 'lucide-react';
import { ApiError, errorMessage, storeApi } from '@/lib/store/client';
import { useAuth } from '@/lib/store/auth-context';
import {
  KIND_LABELS,
  REASON_LABELS,
  RETURN_STATUS,
  canWithdrawReturn,
  emailRepliesReach,
} from '@/lib/store/return-rules';
import { useLiveRefresh } from '@/lib/store/use-live-refresh';
import { formatDateTime } from '@/lib/format';
import { rupees } from '@/components/market/money';
import ConfirmDialog from '@/components/store/ui/ConfirmDialog';
import { ErrorPanel, LoadingBlock, Notice, Pill } from '@/components/store/ui/Notice';
import BackLink from '@/components/store/ui/BackLink';
import { BTN_SECONDARY, CARD, PAGE } from '@/components/store/ui/styles';
import type { ReturnView } from '@/lib/store/types';

const REFRESH_MS = 60_000;

export default function ReturnDetailView({ code, justSent }: { code: string; justSent: boolean }) {
  const { customer } = useAuth();
  const [ret, setRet] = useState<ReturnView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [staleError, setStaleError] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ tone: 'info' | 'success' | 'error'; text: string } | null>(
    justSent
      ? {
          tone: 'success',
          text: emailRepliesReach(customer)
            ? 'Your request has been sent. We will review it and keep you posted by email.'
            : 'Your request has been sent. We will review it and show every update on this page. Verify your email on your account page to get updates by email too.',
        }
      : null,
  );
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [brokenPhotos, setBrokenPhotos] = useState<Set<number>>(new Set());
  const have = useRef(false);
  const seq = useRef(0);
  const working = useRef(false);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    try {
      const r = await storeApi.getReturn(code);
      if (mine !== seq.current) return;
      have.current = true;
      setRet(r);
      setError(null);
      setStaleError(null);
      setBrokenPhotos(new Set()); // fresh photo links
    } catch (e) {
      if (mine !== seq.current) return;
      const msg = errorMessage(e, 'We could not load this request.');
      if (have.current) setStaleError(msg);
      else setError(msg);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void load();
    return () => {
      seq.current += 1;
    };
  }, [load]);

  // Approved, picked up, refunded: staff move this along while the page is open.
  useLiveRefresh(() => (working.current ? undefined : load()), REFRESH_MS);

  // "Request sent" is shown once: take ?new=1 off the address so a refresh does not repeat it.
  useEffect(() => {
    if (justSent)
      window.history.replaceState(null, '', `/store/returns/${encodeURIComponent(code)}/`);
  }, [justSent, code]);

  const withdraw = async () => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setDialogError(null);
    try {
      setRet(await storeApi.cancelReturn(code));
      setConfirm(false);
      setFlash({
        tone: 'info',
        text: 'You withdrew this request. The items can be requested again if you need to.',
      });
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setConfirm(false);
        setFlash({ tone: 'error', text: e.message });
        await load();
      } else {
        setDialogError(errorMessage(e, 'We could not withdraw the request. Please try again.'));
      }
    } finally {
      working.current = false;
      setBusy(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading your request" />;
  if (error || !ret) {
    return (
      <div className={PAGE}>
        <ErrorPanel
          title={`Request ${code}`}
          message={error ?? 'We could not find this request.'}
          onRetry={() => void load()}
        />
        <p className="mt-6 text-center">
          <Link href="/store/returns/" className="font-semibold text-yellow-ink hover:text-ink">
            All requests
          </Link>
        </p>
      </div>
    );
  }

  const st = RETURN_STATUS[ret.status] ?? { label: ret.status, tone: 'neutral' as const, help: '' };

  return (
    <div className={PAGE}>
      <BackLink href="/store/returns/">All requests</BackLink>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="break-all text-head">{ret.code}</h1>
        <Pill tone={st.tone}>{st.label}</Pill>
      </div>
      <p className="mt-1 text-note text-ink-muted">
        {KIND_LABELS[ret.kind] ?? ret.kind} for order{' '}
        <Link
          href={`/store/orders/${encodeURIComponent(ret.order_code)}/`}
          className="font-semibold text-yellow-ink hover:text-ink"
        >
          {ret.order_code}
        </Link>{' '}
        · sent {formatDateTime(ret.created_at)}
      </p>

      <div className="mt-6 space-y-3" aria-live="polite">
        {flash && <Notice tone={flash.tone}>{flash.text}</Notice>}
        {staleError && (
          <Notice tone="warn">
            We could not refresh ({staleError}).{' '}
            <button type="button" onClick={() => void load()} className="font-semibold underline">
              Refresh
            </button>
          </Notice>
        )}
        <Notice tone={ret.status === 'rejected' ? 'warn' : 'info'}>{st.help}</Notice>
        {ret.status === 'rejected' && ret.rejection_reason && (
          <Notice tone="warn">
            Reason: <span className="break-words">{ret.rejection_reason}</span>
          </Notice>
        )}
        {ret.refund_pending_paise > 0 && (
          <Notice tone="info">
            A refund of {rupees(ret.refund_pending_paise)} is on its way to your original payment
            method.
          </Notice>
        )}
        {ret.refunded_paise > 0 && (
          <Notice tone="success">
            {rupees(ret.refunded_paise)} has been refunded to your original payment method.
          </Notice>
        )}
        {ret.replacement_order_code && (
          <Notice tone="success">
            Your replacement is order{' '}
            <Link
              href={`/store/orders/${encodeURIComponent(ret.replacement_order_code)}/`}
              className="font-semibold underline"
            >
              {ret.replacement_order_code}
            </Link>
            .
          </Notice>
        )}
        {(ret.pickup_courier || ret.pickup_awb) && (
          <Notice tone="info">
            Pickup: {[ret.pickup_courier, ret.pickup_awb].filter(Boolean).join(' · ')}
          </Notice>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0 space-y-6">
          <section className={CARD}>
            <h2 className="font-semibold text-ink">Items</h2>
            <ul className="mt-3 divide-y divide-line">
              {(ret.lines ?? []).map((l) => (
                <li
                  key={l.sku_id}
                  className="flex items-start justify-between gap-3 py-2.5 text-note"
                >
                  <span className="min-w-0 break-words text-ink">{l.name}</span>
                  <span className="tnum shrink-0 text-ink-muted">× {l.qty}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 grid grid-cols-[6rem_1fr] gap-y-1.5 border-t border-line pt-3 text-note">
              <dt className="text-ink-muted">Reason</dt>
              <dd className="text-ink">{REASON_LABELS[ret.reason] ?? ret.reason}</dd>
              {ret.note && (
                <>
                  <dt className="text-ink-muted">Your note</dt>
                  <dd className="whitespace-pre-line break-words text-ink">{ret.note}</dd>
                </>
              )}
            </dl>
          </section>

          {ret.photo_count > 0 && (
            <section className={CARD}>
              <h2 className="font-semibold text-ink">Your photos</h2>
              {(ret.photo_urls ?? []).length === 0 ? (
                <p className="mt-2 text-note text-ink-muted">
                  {ret.photo_count} {ret.photo_count === 1 ? 'photo' : 'photos'} sent.
                </p>
              ) : (
                <ul className="mt-3 grid grid-cols-3 gap-2">
                  {(ret.photo_urls ?? []).map((u, i) => (
                    <li key={u} className="aspect-square overflow-hidden rounded-media bg-ink/5">
                      {brokenPhotos.has(i) ? (
                        <button
                          type="button"
                          onClick={() => void load()}
                          className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center text-note text-ink-muted"
                        >
                          <ImageOff className="h-5 w-5" aria-hidden="true" />
                          Link expired. Tap to reload
                        </button>
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={u}
                          alt={`Photo ${i + 1} of ${ret.photo_urls?.length ?? 0}`}
                          className="h-full w-full object-cover"
                          onError={() => setBrokenPhotos((b) => new Set(b).add(i))}
                        />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        <aside className="min-w-0 space-y-6">
          <section className={CARD}>
            <h2 className="font-semibold text-ink">Progress</h2>
            <ol className="mt-3 space-y-2.5 text-note">
              {[...(ret.timeline ?? [])].reverse().map((t, i) => (
                <li key={`${t.status}-${t.at}-${i}`} className="flex justify-between gap-3">
                  <span className={i === 0 ? 'font-semibold text-ink' : 'text-ink-muted'}>
                    {RETURN_STATUS[t.status as keyof typeof RETURN_STATUS]?.label ?? t.status}
                  </span>
                  <span className="tnum shrink-0 text-note text-ink-muted">
                    {t.at ? formatDateTime(t.at) : ''}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/store/support/new/?order=${encodeURIComponent(ret.order_code)}`}
              className={BTN_SECONDARY}
            >
              Contact support
            </Link>
            {canWithdrawReturn(ret.status) && (
              <button
                type="button"
                onClick={() => {
                  setDialogError(null);
                  setConfirm(true);
                }}
                className="inline-flex items-center justify-center rounded-full border border-red-700/30 px-5 py-2.5 text-note font-semibold text-red-700 transition hover:bg-red-50"
              >
                Withdraw request
              </button>
            )}
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirm}
        title="Withdraw this request?"
        confirmLabel="Yes, withdraw"
        cancelLabel="Keep it"
        danger
        busy={busy}
        error={dialogError}
        onConfirm={() => void withdraw()}
        onClose={() => setConfirm(false)}
      >
        <p>
          We will stop work on {ret.code}. You can send a new request later if the return window is
          still open.
        </p>
      </ConfirmDialog>
    </div>
  );
}
