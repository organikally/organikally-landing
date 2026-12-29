'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ClubSeal from '@/components/club/ClubSeal';
import { ClubLabel } from '@/components/club/ClubPrice';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { useCart } from '@/lib/store/cart-context';
import { mostAllowed } from '@/lib/store/guest-cart';
import { useAuth } from '@/lib/store/auth-context';
import { expectedFee, useDeliveryTerms } from '@/lib/store/use-delivery';
import type { StorefrontProduct } from '@/lib/store/types';
import { ours } from '@/components/market/data';
import { rupees } from '@/components/market/money';
import Tile from '@/components/market/Tile';
import StoreImage from './StoreImage';
import QuantityStepper from './QuantityStepper';
import CouponField from './CouponField';
import FreeShippingNudge from './FreeShippingNudge';
import OfferNudge from './OfferNudge';
import { SummaryRow } from './SummaryRows';
import { LoadingBlock, Notice } from './ui/Notice';

const PAY =
  'inline-flex h-14 items-center justify-center rounded-full bg-yellow px-8 text-copy font-semibold text-ink transition hover:bg-yellow-deep active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50';

function Picks({ products, title }: { products: StorefrontProduct[]; title: string }) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby="picks" className="mt-16">
      <h2 id="picks" className="text-title">
        {title}
      </h2>
      <ul className="no-scrollbar -mx-5 mt-6 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
        {products.map((p) => (
          <li key={p.id} className="w-48 shrink-0 snap-start md:w-auto">
            <Tile product={p} quiet />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function CartPageView({ picks }: { picks: StorefrontProduct[] }) {
  const {
    items,
    itemCount,
    subtotalPaise,
    couponDiscountPaise,
    isMember,
    memberSavingsPaise,
    couponFreeDelivery,
    offerName,
    offerDiscountPaise,
    notices,
    updateQty,
    remove,
    error,
    ready,
  } = useCart();
  const { isAuthed } = useAuth();
  const router = useRouter();
  const terms = useDeliveryTerms();

  // On phones the total follows along until the real button is on screen.
  const button = useRef<HTMLButtonElement>(null);
  const [buttonSeen, setButtonSeen] = useState(true);
  const filled = ready && items.length > 0;
  useEffect(() => {
    if (!filled || !button.current) return;
    const watch = new IntersectionObserver((seen) =>
      setButtonSeen(seen.some((e) => e.isIntersecting || e.boundingClientRect.top < 0)),
    );
    watch.observe(button.current);
    return () => watch.disconnect();
  }, [filled]);

  if (!ready) return <LoadingBlock label="Loading your cart" />;

  const others = picks.filter((p) => !items.some((l) => l.slug === p.slug)).slice(0, 4);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-container px-5 pb-24 pt-8 md:px-10">
        <div className="flex flex-col items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/home2/basket.webp" alt="" width={300} height={147} className="h-auto w-72" />
          <h1 className="mt-6 text-head">Your cart is empty</h1>
          <p className="mt-4 text-lead text-ink-muted">Dal, atta, oil, gur. Start with what is running low.</p>
          <Link href="/store/" className={`mt-8 ${PAY}`}>
            Browse the shop
          </Link>
        </div>
        <Picks products={others} title="Start with these" />
      </div>
    );
  }

  const saved = isMember ? memberSavingsPaise : 0;
  const shipsFree = isMember || couponFreeDelivery;
  const fee = expectedFee(terms, subtotalPaise - couponDiscountPaise, shipsFree);
  const total = Math.max(0, subtotalPaise - saved - couponDiscountPaise - offerDiscountPaise) + (fee ?? 0);
  const soldOut = items.some((l) => !l.in_stock);
  const locked = !isMember && items.some((l) => l.members_only);
  const blocked = soldOut || locked;
  const goPay = () => router.push(isAuthed ? '/store/checkout/' : '/store/login/?next=/store/checkout/');

  return (
    <div className="mx-auto max-w-container px-5 pb-24 pt-8 md:px-10">
      <Link href="/store/" className="inline-flex items-center gap-2 text-note font-semibold text-yellow-ink hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Continue shopping
      </Link>
      <h1 className="mt-4 text-head">Your cart</h1>

      {notices.length > 0 && (
        <Notice tone="warn" className="mt-6">
          {notices.map((n, i) => (
            <p key={i}>{n.message}</p>
          ))}
        </Notice>
      )}
      {error && (
        <Notice tone="error" className="mt-6">
          {error}
        </Notice>
      )}

      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
        <section aria-label="Items in your cart" className="rounded-card bg-white p-4 md:p-6">
          <FreeShippingNudge paidPaise={subtotalPaise - couponDiscountPaise} isFree={shipsFree} />
          <OfferNudge paidPaise={subtotalPaise - saved} showReached className="mt-3" />
          <ul className="mt-2 divide-y divide-line">
            {items.map((line) => {
              const price = isMember && line.member_line_total_paise ? line.member_line_total_paise : line.line_total_paise;
              const limit = line.max_qty_per_order ?? null;
              const atLimit = limit != null && line.qty >= limit;
              const atStock = line.in_stock && line.qty >= line.sellable_qty;
              return (
                <li key={line.store_product_id} className="flex gap-4 py-6 last:pb-2 md:gap-6">
                  <Link href={`/store/${line.slug}/`} className="shrink-0" tabIndex={-1} aria-hidden="true">
                    <StoreImage
                      src={ours(line.image)}
                      alt=""
                      width={256}
                      height={256}
                      className={`h-24 w-24 rounded-2xl md:h-32 md:w-32 ${line.in_stock ? '' : 'opacity-60'}`}
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/store/${line.slug}/`}
                        className="text-copy font-semibold text-ink underline-offset-4 hover:underline md:text-lead md:!leading-7"
                      >
                        {line.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => remove(line.store_product_id)}
                        aria-label={`Remove ${line.name}`}
                        className="-mr-2 -mt-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-5 w-5" strokeWidth={1.7} />
                      </button>
                    </div>
                    {line.in_stock ? (
                      <p className="tnum text-note text-ink-muted">{rupees(line.unit_price_paise)} each</p>
                    ) : (
                      <p className="text-note font-semibold text-red-700">Sold out. Remove it to continue.</p>
                    )}
                    {line.members_only && !isMember && (
                      <p className="text-note font-semibold text-red-700">Only for Club members.</p>
                    )}
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-3">
                      <QuantityStepper
                        value={line.qty}
                        onChange={(q) => updateQty(line.store_product_id, q)}
                        max={mostAllowed(line)}
                        disabled={!line.in_stock}
                        size="sm"
                      />
                      <p className="tnum text-right text-lead font-semibold text-ink">
                        {price < line.line_total_paise && (
                          <s className="mr-2 text-note font-normal text-ink-muted">
                            <span className="sr-only">Usual price </span>
                            {rupees(line.line_total_paise)}
                          </s>
                        )}
                        {rupees(price)}
                      </p>
                    </div>
                    {(atLimit || atStock) && (
                      <p className="mt-2 text-note text-ink-muted">
                        {atLimit ? `Limit of ${limit} per order.` : 'That is all we have right now.'}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <aside className="rounded-card border border-line bg-surface p-6 lg:sticky lg:top-28 lg:p-8">
          <h2 className="text-title">Order summary</h2>
          <div className="mt-6 space-y-3">
            <SummaryRow label={`Subtotal (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`}>
              {rupees(subtotalPaise)}
            </SummaryRow>
            {saved > 0 && (
              <SummaryRow label={<ClubLabel>Club savings</ClubLabel>} saving>
                −{rupees(saved)}
              </SummaryRow>
            )}
            {couponDiscountPaise > 0 && (
              <SummaryRow label="Coupon" saving>
                −{rupees(couponDiscountPaise)}
              </SummaryRow>
            )}
            {offerDiscountPaise > 0 && (
              <SummaryRow label={offerName ?? 'Offer'} saving>
                −{rupees(offerDiscountPaise)}
              </SummaryRow>
            )}
            <SummaryRow label="Delivery">
              {fee == null ? 'Shown at checkout' : fee === 0 ? <span className="font-semibold text-forest">Free</span> : rupees(fee)}
            </SummaryRow>
          </div>

          <div className="mt-6">
            <CouponField />
          </div>

          <div className="mt-6 flex items-baseline justify-between border-t border-ink/15 pt-6">
            <span className="text-lead font-semibold text-ink">Total</span>
            <span className="tnum text-[2rem] font-semibold leading-10 text-ink">{rupees(total)}</span>
          </div>

          <button ref={button} type="button" disabled={blocked} onClick={goPay} className={`mt-6 w-full ${PAY}`}>
            {isAuthed ? 'Go to checkout' : 'Sign in to checkout'}
          </button>
          {blocked && (
            <p className="mt-3 text-center text-note text-red-700">
              {soldOut ? 'Remove the sold out items to continue.' : 'Remove the members-only pack, or join the Club, to continue.'}
            </p>
          )}

          {!isMember && (
            <Link
              href="/store/membership/"
              className="group mt-6 flex items-center gap-3 rounded-2xl bg-market-rajma p-4 text-note text-paper transition hover:bg-[#54201b]"
            >
              <ClubSeal className="h-12 w-12 shrink-0" />
              <span>
                {memberSavingsPaise > 0 ? `Club members save ${rupees(memberSavingsPaise)} on this cart and get free delivery. ` : 'Club members get free delivery on every order. '}
                <span className="font-semibold text-market-haldi underline underline-offset-2">See the Club</span>
              </span>
            </Link>
          )}
        </aside>
      </div>

      <Picks products={others} title="Anything else running low?" />

      {!buttonSeen && !blocked && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_-12px_rgba(31,27,18,.25)] lg:hidden">
          <p className="tnum text-lead font-semibold !leading-6 text-ink">
            {rupees(total)}
            <span className="block text-note font-normal text-ink-muted">
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </span>
          </p>
          <button type="button" onClick={goPay} className={`${PAY} !h-12 !px-6`}>
            {isAuthed ? 'Go to checkout' : 'Sign in to checkout'}
          </button>
        </div>
      )}
    </div>
  );
}
