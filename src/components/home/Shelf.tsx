'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { StorefrontProduct } from '@/lib/store/types';
import QuickAdd from './QuickAdd';
import { rupees } from './money';
import { shelfRows, shortNames } from './scenes';

/**
 * Under the counter: the pantry shelf. Real packs stand on real planks with their prices
 * on the shelf edge. One switch turns every tag to the Club price.
 */
export default function Shelf({
  products,
  delivery,
  club,
  closed,
}: {
  products: Record<string, StorefrontProduct>;
  delivery: string | null;
  club: { discount: number; pricePaise: number; freeDelivery: boolean };
  closed: boolean;
}) {
  const [member, setMember] = useState(false);

  return (
    <section id="shelf" aria-labelledby="shelf-title" className="shelf-back relative overflow-hidden pb-24 text-paper">
      <div aria-hidden="true" className="shelf-counter" />
      <div className="px-4 pt-16 md:px-6 md:pt-24">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-end">
          <div>
            <h2 id="shelf-title" className="text-head !text-paper">
              Now fill your own shelf.
            </h2>
            {delivery && <p className="mt-4 text-copy text-paper/90">{delivery}</p>}
            {closed && (
              <p className="mt-2 text-copy text-paper/90">
                The store is briefly closed for orders. You can still look around.
              </p>
            )}
          </div>
          {club.discount > 0 && (
            <div className="day-glass day-glass-dark flex flex-wrap items-center justify-between gap-4 rounded-[20px] p-4 md:p-6 lg:justify-self-end">
              <div>
                <p className="text-copy font-semibold">
                  Club members pay {club.discount}% less{club.freeDelivery ? ', delivered free' : ''}.
                </p>
                <Link
                  href="/store/membership/"
                  className="inline-flex min-h-10 items-center gap-2 text-copy text-yellow underline-offset-4 hover:underline"
                >
                  Join for {rupees(club.pricePaise)} a year
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={member}
                onClick={() => setMember((m) => !m)}
                className="flex min-h-12 items-center gap-4 text-copy font-semibold"
              >
                Show Club prices
                <span className={`flex h-8 w-14 items-center rounded-full p-1 transition-colors duration-200 ${member ? 'bg-yellow' : 'bg-paper/30'}`}>
                  <span className={`h-6 w-6 rounded-full bg-paper transition-transform duration-200 ease-brand ${member ? 'translate-x-6' : ''}`} />
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {shelfRows.map((row) => {
        const items = row.slugs.flatMap((s) => products[s] ?? []);
        // What can be bought today stands first.
        const sorted = [...items.filter((p) => p.in_stock), ...items.filter((p) => !p.in_stock)];
        if (sorted.length === 0) return null;
        return (
          <div key={row.id} className="mt-12 md:mt-16">
            <div className="flex items-center justify-between px-4 md:px-6">
              <h3 className="font-display text-title !text-paper">{row.label}</h3>
              <Link href={row.href} className="inline-flex min-h-12 items-center gap-2 text-copy font-semibold text-yellow underline-offset-4 hover:underline">
                See all
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="relative mt-4">
              <div aria-hidden="true" className="shelf-plank" />
              <ul className="no-scrollbar relative flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 md:scroll-px-6 md:gap-6 md:px-6" tabIndex={0} aria-label={row.label}>
                {sorted.map((p) => (
                  <li key={p.id} className="w-44 shrink-0 snap-start md:w-52">
                    <Link href={`/store/${p.slug}/`} className="shelf-item group" aria-label={p.name}>
                      <Pack slug={p.slug} />
                    </Link>
                    <Tag product={p} member={member} />
                  </li>
                ))}
                {row.soon.map((s) => (
                  <li key={s.image} className="w-44 shrink-0 snap-start md:w-52">
                    <span className="shelf-item">
                      <Pack slug={s.image} />
                    </span>
                    <div className="shelf-tag">
                      <p className="text-copy font-semibold">{s.name}</p>
                      <p className="flex min-h-12 items-center text-note">Coming soon</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      })}
    </section>
  );
}

function Pack({ slug }: { slug: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/media/home/shelf/${slug}.webp`}
      alt=""
      height={640}
      loading="lazy"
      className="max-h-full w-auto max-w-full object-contain object-bottom transition-transform duration-300 ease-brand group-hover:-translate-y-2"
    />
  );
}

function Tag({ product: p, member }: { product: StorefrontProduct; member: boolean }) {
  const clubPrice = p.member_price_paise ?? null;
  const showClub = member && clubPrice !== null && clubPrice < p.price_paise;
  return (
    <div className="shelf-tag">
      <p className="truncate text-copy font-semibold">
        {shortNames[p.slug] ?? p.name}
        {p.pack_size && <span className="font-normal"> {p.pack_size}</span>}
      </p>
      <div className="flex min-h-12 items-center justify-between gap-2">
        <p className="tnum" aria-live="polite">
          <span className={`text-copy font-semibold ${showClub ? 'text-forest' : ''}`}>
            {rupees(showClub ? clubPrice : p.price_paise)}
          </span>
          {showClub && <s className="block text-note text-ink-muted">{rupees(p.price_paise)}</s>}
        </p>
        <QuickAdd product={p} />
      </div>
    </div>
  );
}
