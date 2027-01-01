'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, ImageOff, PackageOpen } from 'lucide-react';
import { ApiError, errorMessage, storeApi } from '@/lib/store/client';
import { useAuth } from '@/lib/store/auth-context';
import {
  KIND_LABELS,
  REASON_LABELS,
  RETURN_STATUS,
  canWithdrawReturn,
  emailRepliesReach,
} from '@/lib/store/return-rules';
import { returnHero, returnPath } from '@/lib/store/return-progress';
import { useLiveRefresh } from '@/lib/store/use-live-refresh';
import { formatDateTime } from '@/lib/format';
import { rupees } from '@/components/market/money';
import ConfirmDialog from '@/components/store/ui/ConfirmDialog';
import { ErrorPanel, LoadingBlock, Notice, Pill } from '@/components/store/ui/Notice';
import BackLink from '@/components/store/ui/BackLink';
import { BTN_PRIMARY, BTN_SECONDARY, CARD, PAGE } from '@/components/store/ui/styles';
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
  // Pack pictures by product id. The page works without them, so a failure is not shown.
  const [pictures, setPictures] = useState<Record<string, string>>({});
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

  useEffect(() => {
    let live = true;
    storeApi
      .pictures()
      .then((map) => live && setPictures(map))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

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

  const hero = returnHero(ret, rupees);
  const path_ = returnPath(ret);
  const history = [...(ret.timeline ?? [])].reverse();

  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-4xl">
        <BackLink href="/store/returns/">All requests</BackLink>

        <div className="mt-4 space-y-3" aria-live="polite">
          {flash && <Notice tone={flash.tone}>{flash.text}</Notice>}
          {staleError && (
            <Notice tone="warn">
              We could not refresh ({staleError}).{' '}
              <button type="button" onClick={() => void load()} className="font-semibold underline">
                Refresh
              </button>
            </Notice>
          )}
        </div>

        <section className="mt-4 flex flex-col items-center gap-4 rounded-card bg-white p-6 text-center sm:flex-row sm:gap-8 sm:p-8 sm:text-left">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/media/help/${hero.art}.webp`}
            alt=""
            width={360}
            height={360}
            className="h-36 w-36 shrink-0 sm:h-44 sm:w-44"
          />
          <div className="min-w-0" aria-live="polite">
            <Pill tone={st.tone}>{st.label}</Pill>
            <h1 className="mt-3 break-words text-[1.75rem] leading-tight md:text-[2.25rem]">{hero.title}</h1>
            <p className="mt-2 break-words text-copy text-ink">{hero.text}</p>
            <p className="mt-2 text-note text-ink-muted">
              {KIND_LABELS[ret.kind] ?? ret.kind} · {ret.code} · order{' '}
              <Link
                href={`/store/orders/${encodeURIComponent(ret.order_code)}/`}
                className="whitespace-nowrap font-semibold text-yellow-ink underline underline-offset-2"
              >
                {ret.order_code}
              </Link>
            </p>
            {ret.replacement_order_code && (
              <Link
                href={`/store/orders/${encodeURIComponent(ret.replacement_order_code)}/`}
                className={`${BTN_PRIMARY} mt-4`}
              >
                Follow order {ret.replacement_order_code}
              </Link>
            )}
          </div>
        </section>

        {(ret.pickup_courier || ret.pickup_awb) && (
          <Notice tone="info" className="mt-4">
            Pickup: {[ret.pickup_courier, ret.pickup_awb].filter(Boolean).join(' · ')}
          </Notice>
        )}

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
          <section className={CARD}>
            <h2 className="text-title">{path_ ? 'Where it is' : 'What happened'}</h2>
            {path_ ? (
              <ol className="mt-5">
                {path_.map((s, i) => (
                  <li key={s.label} className="relative flex gap-4 pb-7 last:pb-0" aria-current={s.now ? 'step' : undefined}>
                    {i < path_.length - 1 && (
                      <span
                        className={`absolute bottom-0 left-[15px] top-8 w-0.5 ${s.done && !s.now ? 'bg-forest' : 'bg-line'}`}
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
                        s.done
                          ? 'border-forest bg-forest text-paper'
                          : s.now
                            ? 'border-yellow-deep bg-yellow'
                            : 'border-line bg-white'
                      }`}
                    >
                      {s.done && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
                    </span>
                    <span className="min-w-0">
                      <span className={`block text-copy font-semibold ${s.done || s.now ? 'text-ink' : 'text-ink-muted'}`}>
                        {s.label}
                        {s.now && <span className="ml-2 rounded-full bg-yellow px-2.5 py-0.5 text-[0.8125rem]">{s.label === 'Checking' ? 'Now' : 'Next'}</span>}
                      </span>
                      <span className="block text-note text-ink-muted">{s.at ? formatDateTime(s.at) : s.note}</span>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-note">
                {history.map((t, i) => (
                  <li key={`${t.status}-${t.at}-${i}`} className="flex justify-between gap-3">
                    <span className={i === 0 ? 'font-semibold text-ink' : 'text-ink-muted'}>
                      {RETURN_STATUS[t.status as keyof typeof RETURN_STATUS]?.label ?? t.status}
                    </span>
                    <span className="tnum shrink-0 text-ink-muted">{t.at ? formatDateTime(t.at) : ''}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <div className="min-w-0 space-y-6">
            <section className={CARD}>
              <h2 className="text-title">What you sent</h2>
              <ul className="mt-4 space-y-3">
                {(ret.lines ?? []).map((l) => {
                  const picture = pictures[l.store_product_id ?? ''];
                  return (
                    <li key={l.sku_id} className="flex items-center gap-4">
                      <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-surface">
                        {picture ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={picture} alt="" width={80} height={80} className="h-full w-full object-cover" />
                        ) : (
                          <PackageOpen className="h-8 w-8 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block break-words text-copy font-semibold text-ink">{l.name}</span>
                        <span className="block text-note text-ink-muted">
                          × {l.qty} · {REASON_LABELS[ret.reason] ?? ret.reason}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
              {ret.note && (
                <p className="mt-4 whitespace-pre-line break-words rounded-2xl bg-surface px-4 py-3 text-note text-ink">
                  “{ret.note}”
                </p>
              )}
            </section>

          {ret.photo_count > 0 && (
            <section className={CARD}>
              <h2 className="text-title">Your photos</h2>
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
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-card border border-line bg-surface p-5 sm:flex-row">
          <p className="text-copy text-ink">Something else about this request?</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href={`/store/support/new/?order=${encodeURIComponent(ret.order_code)}`}
              className={`${BTN_SECONDARY} min-h-11 bg-white`}
            >
              Write to us
            </Link>
            {canWithdrawReturn(ret.status) && (
              <button
                type="button"
                onClick={() => {
                  setDialogError(null);
                  setConfirm(true);
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-red-700/30 bg-white px-5 text-note font-semibold text-red-700 transition hover:bg-red-50"
              >
                Withdraw request
              </button>
            )}
          </div>
        </div>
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
