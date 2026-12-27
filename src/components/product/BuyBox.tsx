'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AddToCartButton from '@/components/store/AddToCartButton';
import BackInStockForm from '@/components/store/BackInStockForm';
import QuantityStepper from '@/components/store/QuantityStepper';
import { rupees } from '@/components/market/money';
import { useIsMember } from '@/lib/store/cart-context';
import type { StorefrontProductDetail } from '@/lib/store/types';

export type Size = { slug: string; label: string; price: number };

/** Price, size, quantity and Add. On phones the price and Add follow along at the bottom. */
export default function BuyBox({
  product: p,
  sizes,
}: {
  product: StorefrontProductDetail;
  sizes: Size[];
}) {
  const isMember = useIsMember();
  const [qty, setQty] = useState(1);
  const [away, setAway] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const max = p.max_qty_per_order ? Math.min(p.max_qty_per_order, p.sellable_qty) : p.sellable_qty;
  const club =
    p.member_price_paise != null && p.member_price_paise < p.price_paise
      ? p.member_price_paise
      : null;
  const pays = isMember && club != null ? club : p.price_paise;
  const usual = isMember && club != null ? p.price_paise : p.compare_at_price_paise;

  // The bar shows once the real button has scrolled off the top, and steps aside for the footer.
  useEffect(() => {
    const read = () => {
      const box = row.current?.getBoundingClientRect();
      const foot = document.querySelector('footer')?.getBoundingClientRect();
      setAway(Boolean(box && box.bottom < 64 && !(foot && foot.top < window.innerHeight)));
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    return () => window.removeEventListener('scroll', read);
  }, []);

  return (
    <>
      <p className="tnum mt-6 flex flex-wrap items-baseline gap-x-3 text-ink">
        <span className="text-[2.5rem] font-semibold leading-[3rem]">{rupees(pays)}</span>
        {usual != null && usual > pays && (
          <s className="text-lead text-ink-muted">
            <span className="sr-only">Usual price </span>
            {rupees(usual)}
          </s>
        )}
        {p.in_stock && p.low_stock && (
          <span className="rounded-full bg-market-geru px-3 py-1 text-note font-semibold">
            {p.sellable_qty > 0 ? `Only ${p.sellable_qty} left` : 'Almost gone'}
          </span>
        )}
      </p>
      {club != null && (
        <Link
          href="/store/membership/"
          className="tnum mt-1 inline-flex min-h-8 items-center text-copy text-forest underline-offset-4 hover:underline"
        >
          {isMember ? 'Your Club price' : `${rupees(club)} with the Club`}
        </Link>
      )}

      {sizes.length > 1 && (
        <ul aria-label="Pack size" className="mt-4 flex flex-wrap gap-2">
          {sizes.map((s) => {
            const here = s.slug === p.slug;
            return (
              <li key={s.slug}>
                <Link
                  href={`/store/${s.slug}/`}
                  aria-current={here ? 'page' : undefined}
                  className={`tnum flex h-14 flex-col justify-center rounded-2xl px-4 text-copy leading-5 transition-colors ${
                    here
                      ? 'bg-forest text-paper'
                      : 'bg-market-ground text-ink hover:bg-market-pista'
                  }`}
                >
                  <span className="font-semibold">{s.label}</span>
                  <span className="text-note leading-4">{rupees(s.price)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {p.in_stock ? (
        <div ref={row} className="mt-6 flex flex-wrap items-center gap-4">
          <QuantityStepper value={qty} onChange={setQty} max={max} size="lg" />
          <AddToCartButton product={p} qty={qty} className="min-w-44 flex-1" />
        </div>
      ) : (
        <div className="mt-6 rounded-[20px] bg-market-wheat p-4">
          <p className="text-copy font-semibold text-ink">Sold out for now</p>
          <p className="mb-3 text-copy text-ink">
            Leave your email and we will write when it is back.
          </p>
          <BackInStockForm productId={p.id} />
        </div>
      )}

      {p.in_stock && away && (
        <div className="panel-drop fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 bg-white px-4 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 shadow-[0_-12px_24px_-16px_rgba(28,25,18,0.4)] lg:hidden">
          <p className="tnum min-w-0 flex-1 text-note text-ink">
            <span className="block text-lead font-semibold !leading-6">{rupees(pays * qty)}</span>
            {qty > 1 ? `${qty} packs` : p.pack_size}
          </p>
          <AddToCartButton product={p} qty={qty} className="flex-1" />
        </div>
      )}
    </>
  );
}
