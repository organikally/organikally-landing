'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/lib/store/auth-context';
import { useCart } from '@/lib/store/cart-context';
import { storeApi } from '@/lib/store/client';
import type { MembershipView } from '@/lib/store/types';
import { formatDate } from '@/lib/format';
import { LoadingBlock, Notice } from '@/components/store/ui/Notice';
import { PAGE } from '@/components/store/ui/styles';
import MemberHome from './MemberHome';

type Club = { reload: () => void; pending: boolean; ended: boolean; signedIn: boolean };
const ClubContext = createContext<Club>({
  reload: () => undefined,
  pending: false,
  ended: false,
  signedIn: false,
});
export const useClub = () => useContext(ClubContext);

/**
 * One address, two pages. Visitors get `children`, which the server has already written, so
 * search engines and slow phones see it at once. Members get their own Club page.
 */
export default function ClubGate({
  questions,
  children,
}: {
  questions: ReactNode;
  children: ReactNode;
}) {
  const { isAuthed, ready } = useAuth();
  const { refresh } = useCart();
  const [view, setView] = useState<MembershipView | null>(null);
  const [asked, setAsked] = useState(false);

  const load = useCallback(async () => {
    try {
      setView(await storeApi.getMembership());
    } catch {
      setView(null); // the visitor page still shows the price and lets them join
    } finally {
      setAsked(true);
    }
  }, []);

  useEffect(() => {
    if (isAuthed) void load();
    else setView(null);
  }, [isAuthed, load]);

  // A new member's cart and prices change at once, not on the next page load.
  const reload = useCallback(() => {
    void load();
    void refresh();
  }, [load, refresh]);

  const pending = !!view?.pending_purchase;
  const status = view?.membership?.status;
  const ended = status === 'expired' || status === 'cancelled';
  const club = useMemo(
    () => ({ reload, pending, ended, signedIn: isAuthed }),
    [reload, pending, ended, isAuthed],
  );

  if (ready && isAuthed && !asked) return <LoadingBlock label="Loading your membership" />;
  if (view?.is_member) return <MemberHome view={view} onRenewed={reload} questions={questions} />;

  const coins = view?.wallet?.balance_coins ?? 0;
  return (
    <ClubContext.Provider value={club}>
      <div className={PAGE}>
        {pending ? (
          <Notice tone="warn" className="mb-8">
            Your payment is being confirmed. Your membership starts as soon as the bank confirms it,
            so please do not pay again.{' '}
            <button type="button" onClick={reload} className="font-semibold underline">
              Check again
            </button>
          </Notice>
        ) : (
          ended && (
            <Notice tone="info" className="mb-8">
              {status === 'expired' && view?.membership?.expires_at
                ? `Your membership ended on ${formatDate(view.membership.expires_at)}.`
                : 'Your membership has ended.'}{' '}
              {coins > 0 && `Your ${coins.toLocaleString('en-IN')} coins are still in your wallet.`}
            </Notice>
          )
        )}
        {children}
      </div>
    </ClubContext.Provider>
  );
}
