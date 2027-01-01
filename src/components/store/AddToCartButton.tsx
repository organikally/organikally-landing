'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import ClubSeal from '@/components/club/ClubSeal';
import { ShoppingBag, Check } from 'lucide-react';
import { useCart } from '@/lib/store/cart-context';
import { limitNote } from '@/lib/store/guest-cart';
import type { StorefrontProduct } from '@/lib/store/types';
import LineStepper from './LineStepper';
import { useProductCart } from './useProductCart';

// The way to buy one product: "Add to cart" until it is in the cart, then its number there.
// Stock is advisory here; the authoritative gate is the atomic reservation at checkout.
export default function AddToCartButton({
  product,
  qty = 1,
  variant = 'primary',
  className = '',
  label = 'Add to cart',
  soldOut,
  compactInCart = false,
}: {
  product: StorefrontProduct;
  qty?: number;
  variant?: 'primary' | 'compact';
  className?: string;
  label?: string;
  /** Shown instead of the greyed button when sold out and not in the cart. */
  soldOut?: ReactNode;
  /** Only the number, where the words "in your cart" are already beside it. */
  compactInCart?: boolean;
}) {
  const { openCart } = useCart();
  const { inCart, locked, ready, adding, refusal, add, setQty } = useProductCart(product);

  const note = inCart ? (refusal ?? limitNote(inCart)) : refusal;
  const message = note && (
    <p
      role={refusal ? 'alert' : undefined}
      className={`mt-2 basis-full text-sm font-medium ${refusal ? 'text-red-700' : 'text-ink-muted'}`}
    >
      {note}
    </p>
  );

  if (inCart) {
    return (
      <>
        <div className={`flex flex-wrap items-center gap-x-3 ${className}`}>
          <LineStepper line={inCart} onChange={setQty} removable />
          {!compactInCart && (
            <button
              type="button"
              onClick={openCart}
              aria-label={`${product.name} is in your cart. View cart`}
              className="inline-flex h-11 items-center gap-1.5 text-sm font-semibold text-forest underline-offset-4 hover:underline"
            >
              <Check className="h-4 w-4" aria-hidden="true" /> In cart
            </button>
          )}
        </div>
        {message}
      </>
    );
  }

  if (!product.in_stock) {
    if (soldOut !== undefined) return <>{soldOut}</>;
    return (
      <button
        type="button"
        disabled
        aria-disabled="true"
        className={`inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink-faint ${className}`}
      >
        Out of stock
      </button>
    );
  }

  if (locked) {
    return (
      <Link
        href="/store/membership/"
        className={`inline-flex items-center justify-center gap-2 rounded-full bg-market-rajma px-5 py-2.5 text-sm font-semibold text-paper transition hover:bg-[#54201b] ${className}`}
      >
        <ClubSeal className="h-7 w-7" />
        Join the Club to buy
      </Link>
    );
  }

  const base =
    'group/cta inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-300 ease-brand active:scale-[0.98] aria-busy:opacity-60';
  const styles =
    variant === 'compact'
      ? 'border border-ink/15 bg-paper px-4 py-2 text-sm text-ink hover:border-ink/35 hover:bg-surface'
      : 'bg-yellow px-6 py-3 text-[0.95rem] text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_10px_24px_-14px_rgba(206,150,10,0.7)] hover:-translate-y-[2px] hover:bg-yellow-deep';

  return (
    <>
      <button
        type="button"
        onClick={() => void add(qty)}
        disabled={!ready || adding}
        aria-busy={adding}
        className={`${base} ${styles} ${className}`}
      >
        <ShoppingBag className="h-4 w-4" /> {label}
      </button>
      {message}
    </>
  );
}
