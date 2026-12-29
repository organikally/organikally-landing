'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/lib/store/auth-context';
import { useCart } from '@/lib/store/cart-context';
import { ApiError, errorMessage, storeApi } from '@/lib/store/client';
import { clubRefreshMs, nextWait, paidHere, runningId, type ClubWait } from '@/lib/store/club-wait';
import { clubPaymentNotice } from '@/lib/store/payment-flow';
import type { MembershipView } from '@/lib/store/types';
import { useLiveRefresh } from '@/lib/store/use-live-refresh';
import { usePayment } from '@/lib/store/use-payment';
import { formatDate } from '@/lib/format';
import { LoadingBlock, Notice } from '@/components/store/ui/Notice';
import { PAGE } from '@/components/store/ui/styles';
import { ClubContext } from './club-context';
import MemberHome from './MemberHome';

type Shown = {
  view: MembershipView | null;
  /** Set while a payment is being confirmed. */
  wait: ClubWait | null;
  /** The server has not told us where this shopper stands, so nothing is sold until it does. */
  unsure: boolean;
  everyMs: number | null;
  /** What the server said when it refused a second purchase. */
  message: string | null;
};
const NOTHING: Shown = { view: null, wait: null, unsure: false, everyMs: null, message: null };
const UNSURE_MS = 30_000;

/**
 * One address, two pages. Visitors get `children`, which the server has already written, so
 * search engines and slow phones see it at once. Members get their own Club page.
 *
 * While a payment is being confirmed the page asks the server by itself, and the server asks
 * Razorpay, so the membership appears without a reload.
 *
 * The page has several Join buttons. They all buy through here, so only one purchase can run.
 */
export default function ClubGate({
  questions,
  children,
}: {
  questions: ReactNode;
  children: ReactNode;
}) {
  const { isAuthed, ready } = useAuth();
  const { refresh: refreshCart } = useCart();
  const [{ view, wait, unsure, everyMs, message }, setShown] = useState<Shown>(NOTHING);
  const [asked, setAsked] = useState(false);
  const { busy, buyClub } = usePayment();
  const newest = useRef(0); // only the newest request may write
  const running = useRef<string | null | undefined>(undefined); // undefined: not known yet

  const load = useCallback(async () => {
    if (!isAuthed) return;
    const mine = ++newest.current;
    // Null on failure: what is on screen stays, so Join never comes back by mistake.
    const fresh = await storeApi.getMembership().catch(() => null);
    if (mine !== newest.current) return;
    const now = Date.now();
    setShown((was) => {
      const next = fresh ? nextWait(was.wait, fresh, now) : was.wait;
      const notTold = !fresh && (was.unsure || !was.view);
      return {
        view: fresh ?? was.view,
        wait: next,
        unsure: notTold,
        everyMs: clubRefreshMs(next, now) ?? (notTold ? UNSURE_MS : null),
        message: was.wait && !next ? null : was.message, // "being confirmed" is over
      };
    });
    setAsked(true);
    if (!fresh) return;
    // A new member's cart and prices change at once, not on the next page load.
    const id = runningId(fresh);
    if (id && running.current !== undefined && id !== running.current) void refreshCart();
    running.current = id;
  }, [isAuthed, refreshCart]);

  useEffect(() => {
    if (isAuthed) {
      void load();
      return;
    }
    newest.current += 1;
    running.current = undefined;
    setShown(NOTHING);
    setAsked(false); // whoever signs in next is asked about first
  }, [isAuthed, load]);

  useLiveRefresh(load, everyMs);

  const paid = useCallback(() => {
    const now = Date.now();
    setShown((was) => {
      const next = paidHere(was.view, now);
      return { ...was, wait: next, everyMs: clubRefreshMs(next, now) };
    });
  }, []);
  const buy = useCallback(
    async (planId?: string): Promise<string | null> => {
      setShown((was) => ({ ...was, message: null }));
      try {
        const outcome = await buyClub(planId, paid);
        if (!outcome) return null; // another press is already buying
        void load();
        return clubPaymentNotice(outcome);
      } catch (err) {
        if (!(err instanceof ApiError) || err.status !== 409) {
          return errorMessage(err, 'Could not start your membership. No payment was taken.');
        }
        // Refused because of an earlier payment. The button may be about to go, so the page
        // shows the sentence, and sells nothing until the membership has been read again.
        const { message: said } = err;
        setShown((was) => ({ ...was, message: said, unsure: true }));
        void load();
        return null;
      }
    },
    [buyClub, paid, load],
  );

  const pending = wait !== null || unsure;
  const status = view?.membership?.status;
  const ended = status === 'expired' || status === 'cancelled';
  const club = useMemo(
    () => ({ pending, ended, signedIn: isAuthed, busy, buy }),
    [pending, ended, isAuthed, busy, buy],
  );

  if (ready && isAuthed && !asked) return <LoadingBlock label="Loading your membership" />;

  const coins = view?.wallet?.balance_coins ?? 0;
  const notice = pending ? (
    <Notice tone="warn">
      {message ??
        (wait
          ? 'We are confirming your payment. Please do not pay again.'
          : 'We could not check your membership just now.')}{' '}
      This page updates by itself.{' '}
      <button type="button" onClick={() => void load()} className="font-semibold underline">
        Check again
      </button>
    </Notice>
  ) : message ? (
    <Notice tone="info">{message}</Notice>
  ) : ended ? (
    <Notice tone="info">
      {status === 'expired' && view?.membership?.expires_at
        ? `Your membership ended on ${formatDate(view.membership.expires_at)}.`
        : 'Your membership has ended.'}{' '}
      {coins > 0 && `Your ${coins.toLocaleString('en-IN')} coins are still in your wallet.`}
    </Notice>
  ) : null;

  return (
    <ClubContext.Provider value={club}>
      {view?.is_member ? (
        <MemberHome view={view} notice={notice} questions={questions} />
      ) : (
        <div className={PAGE}>
          {notice && <div className="mb-8">{notice}</div>}
          {children}
        </div>
      )}
    </ClubContext.Provider>
  );
}
