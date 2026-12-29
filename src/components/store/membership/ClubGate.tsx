'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/lib/store/auth-context';
import { useCart } from '@/lib/store/cart-context';
import { storeApi } from '@/lib/store/client';
import { clubRefreshMs, nextWait, paidHere, runningId, type ClubWait } from '@/lib/store/club-wait';
import type { MembershipView } from '@/lib/store/types';
import { useLiveRefresh } from '@/lib/store/use-live-refresh';
import { formatDate } from '@/lib/format';
import { LoadingBlock, Notice } from '@/components/store/ui/Notice';
import { PAGE } from '@/components/store/ui/styles';
import { ClubContext } from './club-context';
import MemberHome from './MemberHome';

type Shown = {
  view: MembershipView | null;
  /** Set while a payment is being confirmed. */
  wait: ClubWait | null;
  everyMs: number | null;
  /** What the server said when it refused a second purchase. */
  message: string | null;
};
const NOTHING: Shown = { view: null, wait: null, everyMs: null, message: null };

/**
 * One address, two pages. Visitors get `children`, which the server has already written, so
 * search engines and slow phones see it at once. Members get their own Club page.
 *
 * While a payment is being confirmed the page asks the server by itself, and the server asks
 * Razorpay, so the membership appears without a reload.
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
  const [{ view, wait, everyMs, message }, setShown] = useState<Shown>(NOTHING);
  const [asked, setAsked] = useState(false);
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
      return {
        view: fresh ?? was.view,
        wait: next,
        everyMs: clubRefreshMs(next, now),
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
  }, [isAuthed, load]);

  useLiveRefresh(load, everyMs);

  const starting = useCallback(() => setShown((was) => ({ ...was, message: null })), []);
  const paid = useCallback(() => {
    const now = Date.now();
    setShown((was) => {
      const next = paidHere(was.view, now);
      return { ...was, wait: next, everyMs: clubRefreshMs(next, now) };
    });
  }, []);
  const finished = useCallback(
    (said?: string) => {
      if (said) setShown((was) => ({ ...was, message: said }));
      void load();
    },
    [load],
  );

  const pending = wait !== null;
  const status = view?.membership?.status;
  const ended = status === 'expired' || status === 'cancelled';
  const club = useMemo(
    () => ({ pending, ended, signedIn: isAuthed, starting, paid, finished }),
    [pending, ended, isAuthed, starting, paid, finished],
  );

  if (ready && isAuthed && !asked) return <LoadingBlock label="Loading your membership" />;

  const coins = view?.wallet?.balance_coins ?? 0;
  const notice = pending ? (
    <Notice tone="warn">
      {message ?? 'We are confirming your payment. Please do not pay again.'} This page updates by
      itself.{' '}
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
