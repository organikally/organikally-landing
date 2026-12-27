'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { storeApi } from '@/lib/store/client';
import type { CoinReason, MembershipView, WalletView } from '@/lib/store/types';
import { formatDate } from '@/lib/format';
import { rupees } from '@/components/market/money';
import AccountShell from '@/components/store/account/AccountShell';
import { BTN_PRIMARY, BTN_SECONDARY, CARD } from '@/components/store/ui/styles';
import JoinClubButton from './JoinClubButton';

const REASONS: Record<CoinReason, string> = {
  earn: 'Earned on an order',
  redeem: 'Used on an order',
  redeem_release: 'Given back from an unpaid order',
  welcome_bonus: 'Welcome to the Club',
  admin_adjust: 'Changed by our team',
  refund_reversal: 'Taken back after a refund',
  renewal_bonus: 'Thank you for renewing',
  birthday_bonus: 'Happy birthday',
};

/** What a member comes here for: is it still running, how many coins, and where they came from. */
export default function MemberHome({
  view,
  onRenewed,
  questions,
}: {
  view: MembershipView;
  onRenewed: () => void;
  questions: ReactNode;
}) {
  const { plan, membership: m } = view;
  const [wallet, setWallet] = useState<WalletView | null>(null);
  const coins = wallet?.balance_coins ?? view.wallet?.balance_coins ?? 0;
  const saved = view.savings?.member_discount_paise ?? 0;
  const orders = view.savings?.orders ?? 0;

  useEffect(() => {
    let alive = true;
    // Without the history the balance above is still right, so a failure shows nothing.
    storeApi
      .getWallet()
      .then((w) => alive && setWallet(w))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [view]);

  return (
    <AccountShell
      title="Organikally Club"
      action={
        <Link href="/store/" className={BTN_PRIMARY}>
          Shop at Club prices
        </Link>
      }
    >
      <div className="space-y-6">
        <section
          aria-labelledby="your-year"
          className="relative rounded-card bg-forest p-6 text-paper md:p-8 xl:pr-72"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/home2/club-coins.webp"
            alt=""
            width={640}
            height={640}
            className="mb-4 h-auto w-32 xl:absolute xl:bottom-6 xl:right-8 xl:mb-0 xl:w-56"
          />
          <h2 id="your-year" className="text-title !text-paper">
            You are a member
          </h2>
          <p className="mt-2 text-copy">
            {m?.expires_at ? `Until ${formatDate(m.expires_at)}` : 'Your benefits are on'}
            {m?.days_remaining != null &&
              `, ${m.days_remaining} ${m.days_remaining === 1 ? 'day' : 'days'} left`}
            .
          </p>
          <dl className="tnum mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <dt className="text-copy">Coins to spend</dt>
              <dd className="mt-1 text-[2.5rem] font-semibold leading-[3rem] text-yellow">
                {coins.toLocaleString('en-IN')}
              </dd>
              <dd className="text-note">
                Worth {rupees(coins * plan.coin_redeem_value_paise)}. Up to{' '}
                {plan.max_redeem_pct_of_order}% of an order can be paid with coins.
              </dd>
            </div>
            <div>
              <dt className="text-copy">Saved on prices so far</dt>
              <dd className="mt-1 text-[2.5rem] font-semibold leading-[3rem] text-yellow">
                {rupees(saved)}
              </dd>
              <dd className="text-note">
                {orders > 0
                  ? `On ${orders} ${orders === 1 ? 'order' : 'orders'} with the Club.`
                  : 'It starts with your next order.'}
              </dd>
            </div>
          </dl>
        </section>

        {wallet && wallet.ledger.length > 0 && (
          <section aria-labelledby="coin-history" className={CARD}>
            <h2 id="coin-history" className="text-title">
              Your coins
            </h2>
            <ul className="tnum mt-4 divide-y divide-line">
              {wallet.ledger.slice(0, 10).map((e, i) => (
                <li
                  key={`${e.at}-${i}`}
                  className="flex items-center justify-between gap-4 py-4 last:pb-0"
                >
                  <span className="min-w-0">
                    <span className="block text-copy font-semibold text-ink">
                      {REASONS[e.reason] ?? 'Coins'}
                    </span>
                    <span className="block text-note text-ink-muted">{formatDate(e.at)}</span>
                  </span>
                  <span
                    className={`shrink-0 text-lead font-semibold ${e.delta_coins > 0 ? 'text-forest' : 'text-ink'}`}
                  >
                    {e.delta_coins > 0 ? '+' : '−'}
                    {Math.abs(e.delta_coins).toLocaleString('en-IN')}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="club-includes" className={CARD}>
          <h2 id="club-includes" className="text-title">
            What you get
          </h2>
          <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {plan.benefits.map((b) => (
              <li key={b} className="flex gap-3 text-copy text-ink">
                <Check
                  className="mt-0.5 h-5 w-5 shrink-0 text-forest"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                {b}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
            <p className="max-w-md text-copy text-ink">
              Renew any time. The new year is added after this one, so no days are lost.
            </p>
            <JoinClubButton
              planId={plan.id || undefined}
              onJoined={onRenewed}
              label={`Renew for ${rupees(plan.price_paise)}`}
              className={BTN_SECONDARY}
            />
          </div>
        </section>

        {questions}
      </div>
    </AccountShell>
  );
}
