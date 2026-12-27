'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Plus } from 'lucide-react';
import { useCart } from '@/lib/store/cart-context';
import type { StorefrontProduct } from '@/lib/store/types';

/** A round "add" button beside a price. Out of stock or members only: a link instead. */
export default function QuickAdd({ product }: { product: StorefrontProduct }) {
  const { add, busy, isMember } = useCart();
  const [added, setAdded] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  if (!product.in_stock || (product.members_only && !isMember)) {
    return (
      <Link
        href={`/store/${product.slug}/`}
        className="inline-flex min-h-12 items-center text-note font-semibold text-forest underline underline-offset-4"
      >
        {product.in_stock ? 'Members only' : 'Notify me'}
      </Link>
    );
  }

  const onAdd = async () => {
    setRefusal(null);
    const refused = await add(
      {
        store_product_id: product.id,
        slug: product.slug,
        name: product.name,
        image: product.primary_image,
        unit_price_paise: product.price_paise,
        compare_at_price_paise: product.compare_at_price_paise ?? null,
        member_unit_price_paise: product.member_price_paise ?? null,
        sellable_qty: product.sellable_qty,
        max_qty_per_order: product.max_qty_per_order ?? null,
      },
      1,
    );
    if (refused) return setRefusal(refused);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  };

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={onAdd}
        disabled={busy}
        aria-label={added ? `${product.name} added` : `Add ${product.name} to cart`}
        className={`flex h-12 w-12 items-center justify-center rounded-full transition duration-200 ease-brand active:scale-90 ${
          added ? 'bg-forest text-paper' : 'bg-yellow text-ink hover:bg-yellow-deep'
        }`}
      >
        {added ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" strokeWidth={2.2} />}
      </button>
      {refusal && (
        <span role="alert" className="absolute bottom-14 right-0 z-10 w-48 rounded-xl bg-paper p-2 text-note text-red-800 shadow-lg">
          {refusal}
        </span>
      )}
    </span>
  );
}
