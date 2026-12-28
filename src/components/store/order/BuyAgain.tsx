'use client';

import { useState } from 'react';
import { Loader2, ShoppingBag } from 'lucide-react';
import { useCart } from '@/lib/store/cart-context';
import { BTN_SECONDARY } from '@/components/store/ui/styles';
import { Notice } from '@/components/store/ui/Notice';
import { nameOf } from '@/components/market/data';
import type { StoreOrderView } from '@/lib/store/types';

/** Puts what is still on sale from a past order back in the cart, at today's prices. */
export default function BuyAgain({ order }: { order: Pick<StoreOrderView, 'items'> }) {
  const { add, openCart } = useCart();
  const [busy, setBusy] = useState(false);
  const [missed, setMissed] = useState<string[]>([]);

  const again = async () => {
    if (busy) return;
    setBusy(true);
    const problems: string[] = [];
    // One after the other: every answer is the whole cart, so they must not overtake each other.
    for (const it of order.items) {
      const problem = await add({ ...it, sellable_qty: it.qty }, it.qty, { quiet: true });
      if (problem) problems.push(`${nameOf(it)}: ${problem}`);
    }
    setMissed(problems);
    setBusy(false);
    if (problems.length < order.items.length) openCart();
  };

  return (
    <div>
      <button type="button" onClick={() => void again()} disabled={busy} className={BTN_SECONDARY}>
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
        )}
        Buy again
      </button>
      {missed.length > 0 && (
        <Notice tone="warn" className="mt-3">
          {missed.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </Notice>
      )}
    </div>
  );
}
