'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { AlertCircle, Check } from 'lucide-react';
import { useCart } from '@/lib/store/cart-context';
import { ours } from '@/components/market/data';
import { rupees } from '@/components/market/money';
import StoreImage from '@/components/store/StoreImage';
import { PAGE, LINK } from '@/components/store/ui/styles';

const ART = '/media/help';

export type Point = { art: string; text: string };

const REASONS: Point[] = [
  { art: 'help-delivery', text: 'Follow every parcel to your door' },
  { art: 'help-order', text: 'Keep your address for next time' },
  { art: 'help-payment', text: 'Use coupons and Club prices' },
];

/** What is waiting on the other side, when there is something in the cart. */
function CartWaiting() {
  const { items, itemCount, subtotalPaise, ready } = useCart();
  if (!ready || items.length === 0) return null;
  return (
    <div className="mb-6 flex items-center gap-3 rounded-2xl bg-surface p-3">
      <span className="flex shrink-0 -space-x-4">
        {items.slice(0, 3).map((l) => (
          <StoreImage
            key={l.store_product_id}
            src={ours(l.image)}
            alt=""
            width={96}
            height={96}
            className="h-12 w-12 rounded-xl border-2 border-white"
          />
        ))}
      </span>
      <p className="min-w-0 flex-1 text-note text-ink">
        <span className="block font-semibold">Your cart is waiting</span>
        <span className="tnum text-ink-muted">
          {itemCount} {itemCount === 1 ? 'item' : 'items'} · {rupees(subtotalPaise)}
        </span>
      </p>
    </div>
  );
}

/** Sign in, create an account and reset a password: a painting beside one short form. */
export default function AuthShell({
  title,
  intro,
  children,
  after,
  art = 'auth-welcome',
  points = REASONS,
  current,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  after?: ReactNode;
  /** The painting beside the form. */
  art?: string;
  /** Three picture cards under the form. */
  points?: Point[];
  /** Which card is the step the shopper is on, when the cards are steps. */
  current?: number;
}) {
  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-5xl">
        <div className="grid overflow-hidden rounded-card bg-white lg:grid-cols-2">
          <div className="relative h-36 bg-surface sm:h-64 lg:h-auto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${ART}/${art}.webp`}
              alt=""
              width={1200}
              height={1200}
              fetchPriority="high"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
          <div className="p-6 md:p-10 lg:p-12">
            <h1 className="text-head">{title}</h1>
            {intro && <p className="mt-3 text-lead text-ink">{intro}</p>}
            <div className="mt-6">
              <CartWaiting />
              {children}
            </div>
          </div>
        </div>

        <ul className="mt-4 grid grid-cols-3 gap-2 md:gap-4">
          {points.map((r, i) => (
            <li
              key={r.art}
              aria-current={current === i ? 'step' : undefined}
              className={`flex flex-col items-center gap-2 rounded-card border-2 bg-white p-3 text-center md:flex-row md:gap-4 md:p-4 md:text-left ${
                current === i ? 'border-forest' : 'border-transparent'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${ART}/${r.art}.webp`} alt="" width={80} height={80} className="h-14 w-14 shrink-0 md:h-20 md:w-20" />
              <span className="text-[0.8125rem] font-semibold leading-snug text-ink md:text-copy">{r.text}</span>
            </li>
          ))}
        </ul>
        {after && <div className="mt-6 space-y-3 text-center text-note text-ink-muted">{after}</div>}
      </div>
    </div>
  );
}

/** A short answer page: it worked, or it did not, and where to go next. */
export function AuthResult({
  title,
  good = true,
  next,
  art,
  children,
}: {
  title: string;
  good?: boolean;
  /** A painting in place of the tick. */
  art?: string;
  next: { href: string; label: string };
  children: ReactNode;
}) {
  const Icon = good ? Check : AlertCircle;
  return (
    <div className="mx-auto max-w-2xl px-5 pb-24 pt-8 md:pt-16">
      <div className="rounded-card bg-white p-6 md:p-12">
        {art ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`${ART}/${art}.webp`} alt="" width={176} height={176} className="h-36 w-36 md:h-44 md:w-44" />
        ) : (
          <span
            className={`flex h-12 w-12 items-center justify-center rounded-full ${good ? 'bg-market-pista text-forest' : 'bg-red-50 text-red-700'}`}
          >
            <Icon className="h-6 w-6" aria-hidden="true" />
          </span>
        )}
        <h1 className="mt-6 text-head">{title}</h1>
        <div className="mt-4 space-y-3 text-lead text-ink">{children}</div>
        <Link href={next.href} className={`mt-8 inline-block text-copy ${LINK}`}>
          {next.label}
        </Link>
      </div>
    </div>
  );
}

/** The three steps of getting a new password. */
export const RESET_STEPS: Point[] = [
  { art: 'help-postbox', text: 'Enter your number or email' },
  { art: 'help-payment', text: 'Open the link we send' },
  { art: 'help-account', text: 'Set a new password' },
];
