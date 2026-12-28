'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, ShoppingCart, Star } from 'lucide-react';
import { useCart } from '@/lib/store/cart-context';
import type { StorefrontProduct } from '@/lib/store/types';
import { nameOf, photoOf } from './data';
import { rupees } from './money';
import ClubPrice from '@/components/club/ClubPrice';

/** One product: big kitchen photo, the Add button on its corner, then size, name and price. */
export default function Tile({
  product: p,
  onDark = false,
  quiet = false,
}: {
  product: StorefrontProduct;
  onDark?: boolean;
  /** Add without sliding the cart open, for shelves on the cart page itself. */
  quiet?: boolean;
}) {
  const { add, busy, isMember } = useCart();
  const [added, setAdded] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const href = `/store/${p.slug}/`;
  const canAdd = p.in_stock && (!p.members_only || isMember);
  const button =
    'absolute bottom-2 right-2 flex h-12 items-center gap-2 rounded-xl bg-white px-4 text-copy font-semibold text-forest shadow-md transition active:scale-95';

  const onAdd = async () => {
    setRefusal(null);
    const refused = await add(
      {
        store_product_id: p.id,
        slug: p.slug,
        name: p.name,
        image: p.primary_image,
        unit_price_paise: p.price_paise,
        compare_at_price_paise: p.compare_at_price_paise ?? null,
        member_unit_price_paise: p.member_price_paise ?? null,
        sellable_qty: p.sellable_qty,
        max_qty_per_order: p.max_qty_per_order ?? null,
      },
      1,
      { quiet },
    );
    if (refused) return setRefusal(refused);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  };

  return (
    <article className="group relative">
      <div className="relative overflow-hidden rounded-[20px] bg-market-wheat">
        {/* Product pages are made fresh for each visit, so loading them ahead only costs the server. */}
        <Link href={href} prefetch={false} aria-label={p.name} className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoOf(p.slug, p.images[2] ?? p.primary_image) || undefined}
            alt=""
            width={640}
            height={640}
            loading="lazy"
            className="aspect-square w-full object-cover transition-transform duration-500 ease-brand group-hover:scale-[1.04]"
          />
        </Link>
        {canAdd ? (
          <button
            type="button"
            onClick={onAdd}
            disabled={busy}
            aria-label={`Add ${p.name} to cart`}
            className={`${button} hover:bg-yellow hover:text-ink`}
          >
            {added ? (
              <Check className="h-5 w-5" />
            ) : (
              <ShoppingCart className="h-5 w-5" strokeWidth={1.8} />
            )}
            {added ? 'Added' : 'Add'}
          </button>
        ) : (
          <Link href={href} prefetch={false} className={`${button} hover:bg-market-maida`}>
            {p.in_stock ? 'Members only' : 'Notify me'}
          </Link>
        )}
      </div>
      <div className={`mt-3 ${onDark ? 'text-paper' : 'text-ink'}`}>
        {(p.rating_count ?? 0) > 0 && p.rating_avg != null && (
          <p className="tnum flex items-center gap-1 text-note">
            <Star className="h-4 w-4 fill-yellow-deep text-yellow-deep" aria-hidden="true" />
            {p.rating_avg.toFixed(1)} ({p.rating_count})
          </p>
        )}
        <h3 className="font-sans text-copy font-semibold !leading-6 !text-current">
          <Link href={href} prefetch={false} className="underline-offset-4 hover:underline">
            {nameOf(p)}
          </Link>
          {p.pack_size && <span className="font-normal">, {p.pack_size}</span>}
        </h3>
        <p className="tnum mt-1 text-lead font-semibold !leading-7">
          {rupees(p.price_paise)}
          {p.compare_at_price_paise != null && p.compare_at_price_paise > p.price_paise && (
            <s className="ml-2 text-note font-normal text-ink-muted">
              <span className="sr-only">Usual price </span>
              {rupees(p.compare_at_price_paise)}
            </s>
          )}
        </p>
        {p.member_price_paise != null && p.member_price_paise < p.price_paise && (
          <p className="mt-1">
            <ClubPrice paise={p.member_price_paise} />
          </p>
        )}
        {refusal && (
          <p role="alert" className="mt-1 text-note font-medium text-red-800">
            {refusal}
          </p>
        )}
      </div>
    </article>
  );
}
