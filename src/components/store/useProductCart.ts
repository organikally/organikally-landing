'use client';

import { useState } from 'react';
import { useCart } from '@/lib/store/cart-context';
import { toAddInput } from '@/lib/store/guest-cart';
import type { StorefrontProduct } from '@/lib/store/types';

/** One product's place in the cart, for any button or card that sells it. */
export function useProductCart(product: StorefrontProduct, { quiet = false } = {}) {
  const { line, isAdding, add, updateQty, isMember, ready } = useCart();
  const [refusal, setRefusal] = useState<string | null>(null);

  return {
    inCart: line(product.id),
    /** Only Club members may buy it, and this shopper is not one. */
    locked: Boolean(product.members_only) && !isMember,
    /** False until the cart is known: nothing to press yet, but nothing to dim either. */
    ready,
    /** This product is on its way into the cart. */
    adding: isAdding(product.id),
    refusal,
    add: async (qty = 1) => {
      setRefusal(null);
      setRefusal(await add(toAddInput(product), qty, { quiet }));
    },
    /** 0 takes it out. */
    setQty: async (qty: number) => {
      setRefusal(null);
      setRefusal(await updateQty(product.id, qty));
    },
  };
}
