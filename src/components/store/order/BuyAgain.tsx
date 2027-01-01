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
  const { addMany, ready } = useCart();
  const [busy, setBusy] = useState(false);
  const [missed, setMissed] = useState<string[]>([]);

  const again = async () => {
    if (busy) return;
    setBusy(true);
    const refused = await addMany(
      order.items.map((it) => ({ input: { ...it, sellable_qty: it.qty }, qty: it.qty })),
    );
    setMissed(refused.map((m) => `${nameOf(m.input)}: ${m.message}`));
    setBusy(false);
  };

  return (
    <div>
      <button type="button" onClick={() => void again()} disabled={busy || !ready} className={BTN_SECONDARY}>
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
