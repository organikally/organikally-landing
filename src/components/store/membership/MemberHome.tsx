'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { storeApi } from '@/lib/store/client';
import type { CoinReason, MembershipView, WalletView } from '@/lib/store/types';
import { formatDate } from '@/lib/format';
import { rupees } from '@/components/market/money';
import ClubCard from '@/components/club/ClubCard';
import { useAuth } from '@/lib/store/auth-context';
import AccountShell from '@/components/store/account/AccountShell';
import { BTN_CLUB, BTN_SECONDARY, CARD } from '@/components/store/ui/styles';
import ClubScene from './ClubScene';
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

/** A small picture for each kind of coin, so the list can be read at a glance. */
const PICTURES: Record<CoinReason, string> = {
  earn: 'club/coin.webp',
  redeem: 'art-crate.webp',
  redeem_release: 'club/coin.webp',
  welcome_bonus: 'club/bell.webp',
  admin_adjust: 'club/dabba.webp',
  refund_reversal: 'club/dabba.webp',
  renewal_bonus: 'club/wave.webp',
  birthday_bonus: 'club/laddoo.webp',
};

/** What a member comes here for: is it still running, how many coins, and where they came from. */
export default function MemberHome({
  view,
  notice,
  questions,
}: {
  view: MembershipView;
  /** About a renewal that is being confirmed. */
  notice: ReactNode;
  questions: ReactNode;
}) {
  const { plan, membership: m } = view;
  const { customer } = useAuth();
  const [wallet, setWallet] = useState<WalletView | null>(null);
  const coins = wallet?.balance_coins ?? view.wallet?.balance_coins ?? 0;
  const saved = view.savings?.member_discount_paise ?? 0;
  const orders = view.savings?.orders ?? 0;
  // How much of the year has gone. After an early renewal more than a year can be left.
  const used =
    m?.days_remaining != null && plan.duration_days > 0
      ? Math.max(3, Math.min(100, Math.round((1 - m.days_remaining / plan.duration_days) * 100)))
      : null;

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
    // Again when the coins or the year change, not on every look at the membership.
  }, [m?.id, view.wallet?.balance_coins]);

  return (
    <AccountShell
      title="Organikally Club"
      action={
        <Link href="/store/" className={BTN_CLUB}>
          Shop at Club prices
        </Link>
      }
    >
      <div className="space-y-6">
        {notice}
        <section
          aria-labelledby="your-year"
          className="grid grid-cols-1 gap-8 rounded-[32px] bg-white p-6 xl:grid-cols-2 xl:p-8"
        >
          <h2 id="your-year" className="sr-only">
            Your membership
          </h2>
          <ClubCard
            name={customer?.name || 'You are a member'}
            note={m?.expires_at ? `Until ${formatDate(m.expires_at)}` : 'Your benefits are on'}
          />
          <div>
            {used != null && (
              <div>
                <p className="tnum mb-3 text-title font-semibold text-ink">
                  {m?.days_remaining} {m?.days_remaining === 1 ? 'day' : 'days'} left
                </p>
                <div className="h-3 overflow-hidden rounded-full bg-market-geru" aria-hidden="true">
                  <div
                    className="h-full rounded-full bg-market-rajma"
                    style={{ width: `${used}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-note" aria-hidden="true">
                  <span>Joined</span>
                  <span>{m?.expires_at && formatDate(m.expires_at)}</span>
                </div>
              </div>
            )}
            <dl className="tnum mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <dt className="text-copy">Coins to spend</dt>
                <dd className="mt-1 text-[2.5rem] font-semibold leading-[3rem] text-market-rajma">
                  {coins.toLocaleString('en-IN')}
                </dd>
                <dd className="text-note">
                  Worth {rupees(coins * plan.coin_redeem_value_paise)}. Up to{' '}
                  {plan.max_redeem_pct_of_order}% of an order can be paid with coins.
                </dd>
              </div>
              <div>
                <dt className="text-copy">Saved on prices so far</dt>
                <dd className="mt-1 text-[2.5rem] font-semibold leading-[3rem] text-market-rajma">
                  {rupees(saved)}
                </dd>
                <dd className="text-note">
                  {orders > 0
                    ? `On ${orders} ${orders === 1 ? 'order' : 'orders'} with the Club.`
                    : 'It starts with your next order.'}
                </dd>
              </div>
            </dl>
          </div>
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
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/media/home2/${PICTURES[e.reason] ?? 'club/dabba.webp'}`}
                    alt=""
                    width={112}
                    height={112}
                    loading="lazy"
                    className="h-16 w-16 shrink-0 object-contain"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-copy font-semibold text-ink">
                      {REASONS[e.reason] ?? 'Coins'}
                    </span>
                    <span className="block text-note text-ink-muted">{formatDate(e.at)}</span>
                  </span>
                  <span
                    className={`shrink-0 text-lead font-semibold ${e.delta_coins > 0 ? 'text-market-rajma' : 'text-ink'}`}
                  >
                    {e.delta_coins > 0 ? '+' : '−'}
                    {Math.abs(e.delta_coins).toLocaleString('en-IN')}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-label="Your benefits">
          <ClubScene plan={plan} compact />
        </section>

        <section aria-labelledby="club-includes" className={CARD}>
          <h2 id="club-includes" className="text-title">
            Everything in the Club
          </h2>
          <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {plan.benefits.map((b) => (
              <li key={b} className="flex gap-3 text-copy text-ink">
                <Check
                  className="mt-0.5 h-5 w-5 shrink-0 text-market-rajma"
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
