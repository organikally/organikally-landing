'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import ClubSeal from '@/components/club/ClubSeal';
import { useRouter } from 'next/navigation';
import { X, Trash2 } from 'lucide-react';
import { useCart } from '@/lib/store/cart-context';
import { lineProblem } from '@/lib/store/guest-cart';
import { usePath } from '@/lib/use-path';
import { useAuth } from '@/lib/store/auth-context';
import { ours } from '@/components/market/data';
import { rupees } from '@/components/market/money';
import StoreImage from './StoreImage';
import LineStepper from './LineStepper';
import CartUnavailable from './CartUnavailable';
import FreeShippingNudge from './FreeShippingNudge';

export default function CartDrawer() {
  const { isMember, memberSavingsPaise, isOpen, closeCart, items, subtotalPaise, couponDiscountPaise, couponFreeDelivery, itemCount, notices, error, unavailable, updateQty, remove } =
    useCart();
  const { isAuthed } = useAuth();
  const router = useRouter();
  const closeButton = useRef<HTMLButtonElement>(null);
  const pathname = usePath();
  const blocked = items.some((l) => lineProblem(l, isMember));

  // The drawer belongs to the page it was opened on (browser Back and Forward included).
  useEffect(() => closeCart(), [pathname, closeCart]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeCart();
    if (isOpen) {
      document.documentElement.style.overflow = 'hidden';
      window.addEventListener('keydown', onKey);
      closeButton.current?.focus({ preventScroll: true });
    }
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
    };
  }, [isOpen, closeCart]);

  const goCheckout = () => {
    closeCart();
    router.push(isAuthed ? '/store/checkout/' : '/store/login/?next=/store/checkout/');
  };

  return (
    <div
      className={`fixed inset-0 z-[60] ${isOpen ? '' : 'pointer-events-none'}`}
      inert={!isOpen}
    >
      {/* Backdrop */}
      <div
        onClick={closeCart}
        className={`absolute inset-0 bg-ink/40 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {/* Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-paper transition-transform duration-300 ease-brand ${
          isOpen ? 'translate-x-0 shadow-panel' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between py-4 pl-6 pr-4">
          <h2 className="text-title">
            Your cart{itemCount > 0 ? ` (${itemCount})` : ''}
          </h2>
          <button
            ref={closeButton}
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-surface"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {notices.length > 0 && (
          <div className="mx-4 mb-4 rounded-2xl bg-yellow/15 px-4 py-3 text-note text-ink">
            {notices.map((n, i) => (
              <p key={i}>{n.message}</p>
            ))}
          </div>
        )}

        {error && (
          <p role="alert" className="mx-4 mb-4 rounded-2xl bg-red-50 px-4 py-3 text-note font-medium text-red-700">
            {error}
          </p>
        )}

        {unavailable && <CartUnavailable className="mx-4 mb-4" />}

        {items.length === 0 ? (
          unavailable ? null : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/home2/basket.webp" alt="" width={300} height={147} loading="lazy" className="h-auto w-56" />
            <p className="text-lead text-ink">Your cart is empty.</p>
            <Link
              href="/store/"
              onClick={closeCart}
              className="flex h-12 items-center rounded-full bg-yellow px-8 text-copy font-semibold text-ink transition hover:bg-yellow-deep"
            >
              Browse the shop
            </Link>
          </div>
          )
        ) : (
          <>
            <FreeShippingNudge
              paidPaise={subtotalPaise - couponDiscountPaise}
              isFree={isMember || couponFreeDelivery}
              className="mx-4"
            />
            <ul className="mt-2 flex-1 divide-y divide-line overflow-y-auto px-6">
              {items.map((line) => (
                <li key={line.store_product_id} className="flex gap-4 py-4">
                  <Link
                    href={`/store/${line.slug}/`}
                    onClick={closeCart}
                    className="shrink-0"
                  >
                    <StoreImage
                      src={ours(line.image)}
                      alt={line.name}
                      width={120}
                      height={120}
                      className="h-20 w-20 rounded-media"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/store/${line.slug}/`}
                        onClick={closeCart}
                        className="line-clamp-2 text-copy font-semibold text-ink underline-offset-4 hover:underline"
                      >
                        {line.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => remove(line.store_product_id)}
                        aria-label={`Remove ${line.name}`}
                        className="-mr-2 -mt-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {lineProblem(line, isMember) && (
                      <span className="mt-1 text-note font-semibold text-red-700">
                        {lineProblem(line, isMember)}
                      </span>
                    )}
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <LineStepper line={line} onChange={(q) => void updateQty(line.store_product_id, q)} />
                      <span className="tnum text-copy font-semibold text-ink">
                        {rupees(isMember && line.member_line_total_paise ? line.member_line_total_paise : line.line_total_paise)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-line bg-surface px-6 pb-6 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-copy text-ink">{isMember && memberSavingsPaise > 0 ? 'Subtotal, Club price' : 'Subtotal'}</span>
                <span className="tnum text-title font-semibold text-ink">
                  {rupees(subtotalPaise - (isMember ? memberSavingsPaise : 0))}
                </span>
              </div>
              {memberSavingsPaise > 0 && (
                <p className="tnum mt-3 flex items-center gap-2 rounded-full bg-market-rajma p-1 pr-4 text-note text-paper">
                  <ClubSeal className="h-7 w-7 shrink-0" />
                  {isMember
                    ? `You save ${rupees(memberSavingsPaise)} as a Club member.`
                    : `Club members save ${rupees(memberSavingsPaise)} on this cart.`}
                </p>
              )}
              <button
                type="button"
                onClick={goCheckout}
                disabled={blocked}
                className="mt-4 h-14 w-full rounded-full bg-yellow px-6 text-center text-copy font-semibold text-ink transition hover:bg-yellow-deep disabled:cursor-not-allowed disabled:opacity-50"
              >
                Checkout
              </button>
              <Link
                href="/store/cart/"
                onClick={closeCart}
                className="mt-2 flex h-12 w-full items-center justify-center rounded-full border border-ink/20 px-6 text-copy font-semibold text-ink transition hover:bg-white"
              >
                View full cart
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
