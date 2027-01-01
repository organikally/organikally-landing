'use client';

import { useCart } from '@/lib/store/cart-context';
import { Notice } from './ui/Notice';

/** For a signed-in shopper whose saved cart did not load: never call that cart empty. */
export default function CartUnavailable({ className = '' }: { className?: string }) {
  const { refresh } = useCart();
  return (
    <Notice tone="error" className={className}>
      <p>We could not load your cart. Nothing in it is lost.</p>
      <button type="button" onClick={() => void refresh()} className="font-semibold underline">
        Try again
      </button>
    </Notice>
  );
}
