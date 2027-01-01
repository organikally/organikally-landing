'use client';

import Link from 'next/link';
import { Check, ShoppingCart, Star } from 'lucide-react';
import { limitNote } from '@/lib/store/guest-cart';
import LineStepper from '@/components/store/LineStepper';
import { useProductCart } from '@/components/store/useProductCart';
import type { StorefrontProduct } from '@/lib/store/types';
import { cardPhoto, nameOf } from './data';
import { rupees } from './money';
import ClubPrice from '@/components/club/ClubPrice';

/** One product: big kitchen photo, Add (or its number in the cart) on the corner, then the facts. */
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
  const { inCart, locked, ready, adding, refusal, add, setQty } = useProductCart(p, { quiet });
  const note = inCart ? (refusal ?? limitNote(inCart)) : refusal;
  const href = `/store/${p.slug}/`;
  const button =
    'absolute bottom-2 right-2 flex h-12 items-center gap-2 rounded-xl bg-white px-4 text-copy font-semibold text-forest shadow-md transition active:scale-95';

  return (
    <article className="group relative">
      <div className="relative overflow-hidden rounded-[20px] bg-market-wheat">
        {/* Product pages are made fresh for each visit, so loading them ahead only costs the server. */}
        <Link href={href} prefetch={false} aria-label={p.name} className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cardPhoto(p, p.images[2] ?? p.primary_image) || undefined}
            alt=""
            width={640}
            height={640}
            loading="lazy"
            className="aspect-square w-full object-cover transition-transform duration-500 ease-brand group-hover:scale-[1.04]"
          />
        </Link>
        {inCart ? (
          <>
            <p className="pointer-events-none absolute left-2 top-2 flex items-center gap-1 rounded-full bg-forest px-3 py-1 text-note font-semibold text-paper">
              <Check className="h-4 w-4" aria-hidden="true" /> In cart
            </p>
            <LineStepper
              line={inCart}
              onChange={setQty}
              removable
              className="absolute bottom-2 right-2 shadow-md"
            />
          </>
        ) : p.in_stock && !locked ? (
          <button
            type="button"
            onClick={() => void add()}
            disabled={!ready || adding}
            aria-busy={adding}
            aria-label={`Add ${p.name} to cart`}
            className={`${button} hover:bg-yellow hover:text-ink aria-busy:opacity-60`}
          >
            <ShoppingCart className="h-5 w-5" strokeWidth={1.8} />
            Add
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
        {note && (
          <p
            role={refusal ? 'alert' : undefined}
            className={`mt-1 text-note font-medium ${refusal ? 'text-red-800' : 'text-ink-muted'}`}
          >
            {note}
          </p>
        )}
      </div>
    </article>
  );
}
