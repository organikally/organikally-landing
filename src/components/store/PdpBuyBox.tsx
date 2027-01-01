'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ClubSeal from '@/components/club/ClubSeal';
import { useCart, useIsMember } from '@/lib/store/cart-context';
import { mostAllowed } from '@/lib/store/guest-cart';
import AddToCartButton from './AddToCartButton';
import QuantityStepper from './QuantityStepper';
import BackInStockForm from './BackInStockForm';
import type { StorefrontProductDetail } from '@/lib/store/types';
import { formatPaise } from '@/lib/format';
import { rupees } from '@/components/market/money';
import { track } from '@/lib/analytics';

// PDP purchase panel: quantity + add-to-cart (disabled OOS → back-in-stock capture).
// On phones the price and Add to cart follow along once the button has scrolled away.
export default function PdpBuyBox({ product }: { product: StorefrontProductDetail }) {
  const { openCart, itemCount, line } = useCart();
  const isMember = useIsMember();
  const [qty, setQty] = useState(1);
  const [away, setAway] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const inCart = line(product.id);

  const pays =
    isMember && product.member_price_paise
      ? Math.min(product.member_price_paise, product.price_paise)
      : product.price_paise;

  // One count per product page opened.
  useEffect(() => {
    track({
      name: 'view_item',
      items: [{ slug: product.slug, name: product.name, price_paise: pays, qty: 1 }],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.slug]);

  // The bar steps aside for the footer, so it never covers the links there.
  useEffect(() => {
    const read = () => {
      const box = row.current?.getBoundingClientRect();
      const foot = document.querySelector('footer')?.getBoundingClientRect();
      setAway(Boolean(box && box.bottom < 64 && !(foot && foot.top < window.innerHeight)));
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);
    return () => {
      window.removeEventListener('scroll', read);
      window.removeEventListener('resize', read);
    };
  }, []);

  if (!product.in_stock) {
    return (
      <div className="mt-6 rounded-card border border-line bg-surface p-5">
        <p className="font-semibold text-ink">Currently out of stock</p>
        <p className="mt-1 text-sm text-ink-muted">
          Leave your email and we&apos;ll let you know the moment it&apos;s back.
        </p>
        <AddToCartButton product={product} soldOut={null} className="mt-3" />
        <div className="mt-3">
          <BackInStockForm productId={product.id} />
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 flex flex-col gap-4">
      <div ref={row} className="flex flex-wrap items-center gap-4">
        {!inCart && <QuantityStepper value={qty} onChange={setQty} max={mostAllowed(product)} />}
        <AddToCartButton product={product} qty={qty} className="grow sm:grow-0" />
      </div>
      <div className="flex items-center gap-4 text-sm">
        <button
          type="button"
          onClick={openCart}
          className="font-semibold text-yellow-ink underline decoration-yellow decoration-2 underline-offset-4 hover:text-ink"
        >
          View cart{itemCount > 0 ? ` (${itemCount})` : ''}
        </button>
        <Link
          href="/store/checkout/"
          className="font-semibold text-ink-muted underline decoration-line decoration-2 underline-offset-4 hover:text-ink"
        >
          Checkout
        </Link>
      </div>

      {/* Organikally Club member-benefit nudge (MEMBERSHIP_CONTRACT §7). */}
      <Link
        href="/store/membership/"
        className="flex items-start gap-3 items-center rounded-card bg-market-rajma p-4 text-paper transition hover:bg-[#54201b]"
      >
        <ClubSeal className="h-12 w-12 shrink-0" />
        <span className="text-sm">
          <span className="font-semibold text-market-haldi">Organikally Club</span>
          <span>
            {' '}
            {isMember
              ? 'benefits are on: your member price applies, delivery is free and you earn coins faster.'
              : `members get ${product.member_price_paise ? `this pack at ${formatPaise(product.member_price_paise)}, ` : ''}free delivery and earn coins on every order.`}
          </span>
        </span>
      </Link>

      {away && (
        <div
          role="region"
          aria-label="Buy this pack"
          className="fixed inset-x-0 bottom-0 z-30 flex flex-wrap items-center gap-x-4 border-t border-line bg-paper px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 lg:hidden"
        >
          <p className="tnum min-w-0 flex-1 text-sm leading-5 text-ink-muted">
            <span className="block text-xl font-semibold leading-6 text-ink">
              {rupees(pays * (inCart?.qty ?? qty))}
            </span>
            {inCart ? `${inCart.qty} in your cart` : qty > 1 ? `${qty} packs` : product.pack_size}
          </p>
          <AddToCartButton
            product={product}
            qty={qty}
            className="flex-1 justify-end"
            compactInCart
          />
        </div>
      )}
    </div>
  );
}
