'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { AlertCircle, Check, MapPin, Package, Tag } from 'lucide-react';
import { useCart } from '@/lib/store/cart-context';
import { ours } from '@/components/market/data';
import { rupees } from '@/components/market/money';
import StoreImage from '@/components/store/StoreImage';
import { CARD, PAGE, SIDE, SPLIT, LINK } from '@/components/store/ui/styles';

const REASONS = [
  { Icon: Package, text: 'Follow every order, from packing to your door' },
  { Icon: MapPin, text: 'Keep your addresses, so the next order is quick' },
  { Icon: Tag, text: 'Use coupons and Club prices' },
];

/** What is waiting on the other side: the cart if there is one, else what an account is for. */
function Beside() {
  const { items, itemCount, subtotalPaise, ready } = useCart();
  if (!ready) return null;
  if (items.length > 0) {
    return (
      <aside className={SIDE}>
        <h2 className="text-title">Your cart is waiting</h2>
        <ul className="mt-6 space-y-4">
          {items.slice(0, 4).map((l) => (
            <li key={l.store_product_id} className="flex items-center gap-4">
              <StoreImage
                src={ours(l.image)}
                alt=""
                width={128}
                height={128}
                className="h-16 w-16 shrink-0 rounded-xl"
              />
              <span className="min-w-0 flex-1 text-note text-ink">
                <span className="font-semibold">{l.name}</span>
                <span className="block text-ink-muted">Quantity {l.qty}</span>
              </span>
              <span className="tnum shrink-0 text-copy text-ink">{rupees(l.line_total_paise)}</span>
            </li>
          ))}
        </ul>
        {items.length > 4 && (
          <p className="mt-4 text-note text-ink-muted">and {items.length - 4} more</p>
        )}
        <p className="tnum mt-6 flex justify-between border-t border-ink/15 pt-4 text-copy font-semibold text-ink">
          <span>
            Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'items'})
          </span>
          <span>{rupees(subtotalPaise)}</span>
        </p>
      </aside>
    );
  }
  return (
    <aside className={`${SIDE} hidden lg:block`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/media/home2/basket.webp" alt="" width={300} height={147} className="h-auto w-56" />
      <ul className="mt-8 space-y-4">
        {REASONS.map(({ Icon, text }) => (
          <li key={text} className="flex gap-4 text-copy text-ink">
            <Icon
              className="mt-0.5 h-5 w-5 shrink-0 text-forest"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            {text}
          </li>
        ))}
      </ul>
    </aside>
  );
}

/** Sign in, create an account and reset a password: a form on the left, the reason on the right. */
export default function AuthShell({
  title,
  intro,
  children,
  after,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  after?: ReactNode;
}) {
  return (
    <div className={PAGE}>
      <h1 className="text-head">{title}</h1>
      {intro && <p className="mt-4 max-w-xl text-lead text-ink">{intro}</p>}
      <div className={`mt-8 ${SPLIT}`}>
        <div>
          <div className={CARD}>{children}</div>
          {after && (
            <div className="mt-6 space-y-3 px-2 text-note text-ink-muted md:px-8">{after}</div>
          )}
        </div>
        <Beside />
      </div>
    </div>
  );
}

/** A short answer page: it worked, or it did not, and where to go next. */
export function AuthResult({
  title,
  good = true,
  next,
  children,
}: {
  title: string;
  good?: boolean;
  next: { href: string; label: string };
  children: ReactNode;
}) {
  const Icon = good ? Check : AlertCircle;
  return (
    <div className="mx-auto max-w-2xl px-5 pb-24 pt-8 md:pt-16">
      <div className="rounded-card bg-white p-6 md:p-12">
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-full ${good ? 'bg-market-pista text-forest' : 'bg-red-50 text-red-700'}`}
        >
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-head">{title}</h1>
        <div className="mt-4 space-y-3 text-lead text-ink">{children}</div>
        <Link href={next.href} className={`mt-8 inline-block text-copy ${LINK}`}>
          {next.label}
        </Link>
      </div>
    </div>
  );
}
