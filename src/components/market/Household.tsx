'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, ShoppingCart } from 'lucide-react';
import { useCart } from '@/lib/store/cart-context';
import type { StorefrontProduct } from '@/lib/store/types';
import { nameOf, photoOf } from './data';
import {
  bagFor,
  DAL_GRAMS,
  DAYS,
  OIL_GRAMS,
  PLATE_SOURCE,
  SIZES,
  type People,
} from './bag';
import { rupees } from './money';
import ClubPrice from '@/components/club/ClubPrice';

/** Say how many eat at home: the table is laid for them, and the bag beside it fills to match. */
export default function Household({ products }: { products: Record<string, StorefrontProduct> }) {
  const { add } = useCart();
  const [people, setPeople] = useState<People>(4);
  const [state, setState] = useState<'idle' | 'adding' | 'added'>('idle');
  const [refusal, setRefusal] = useState<string | null>(null);
  const homes = SIZES.flatMap((size) => {
    const bag = bagFor(size, products);
    return bag ? [{ size, bag }] : [];
  });
  const home = homes.find((h) => h.size === people) ?? homes[0];
  if (!home) return null;

  const total = home.bag.reduce((sum, l) => sum + l.product.price_paise * l.qty, 0);
  const club = home.bag.reduce(
    (sum, l) => sum + (l.product.member_price_paise ?? l.product.price_paise) * l.qty,
    0,
  );

  const choose = (size: People) => {
    setPeople(size);
    setState('idle');
    setRefusal(null);
  };

  const addAll = async () => {
    setState('adding');
    setRefusal(null);
    for (const [i, { product: p, qty }] of home.bag.entries()) {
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
        qty,
        // The cart slides open once, after the last pack.
        { quiet: i < home.bag.length - 1 },
      );
      if (refused) {
        setRefusal(`${nameOf(p)}: ${refused}`);
        setState('idle');
        return;
      }
    }
    setState('added');
    window.setTimeout(() => setState((s) => (s === 'added' ? 'idle' : s)), 1600);
  };

  return (
    <section
      aria-labelledby="household"
      className="grid overflow-hidden rounded-[32px] bg-market-pista lg:grid-cols-2 lg:rounded-[40px]"
    >
      <div className="relative aspect-square lg:aspect-auto xl:min-h-[624px]">
        {homes.map(({ size }) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={size}
            src={`/media/home2/table-${size}.webp`}
            alt={size === home.size ? `A table laid for ${size}, seen from above` : ''}
            aria-hidden={size !== home.size}
            width={1120}
            height={1120}
            loading="lazy"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ease-brand ${size === home.size ? 'opacity-100' : 'opacity-0'}`}
          />
        ))}
      </div>

      <div className="flex flex-col p-6 md:p-8 lg:p-10">
        <h2 id="household" className="text-title lg:text-head">
          Ghar mein kitne log?
        </h2>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
          <fieldset className="flex gap-2">
            <legend className="sr-only">People at home</legend>
            {homes.map(({ size }) => (
              <label key={size} className="cursor-pointer">
                <input
                  type="radio"
                  name="people"
                  value={size}
                  checked={size === home.size}
                  onChange={() => choose(size)}
                  className="peer sr-only"
                />
                <span className="tnum flex h-14 w-14 items-center justify-center rounded-full bg-white text-lead font-semibold text-ink transition-colors hover:bg-market-haldi peer-checked:bg-forest peer-checked:text-paper peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest">
                  {size}
                </span>
              </label>
            ))}
          </fieldset>
          <p className="text-copy text-ink">Dal and oil for {DAYS} days.</p>
        </div>

        <ul className="mt-6 grid content-start gap-x-4 gap-y-4 sm:min-h-[248px] sm:grid-cols-2">
          {home.bag.map(({ product: p, qty }) => (
            <li key={p.id}>
              <Link href={`/store/${p.slug}/`} prefetch={false} className="group flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoOf(p.slug, p.images[2] ?? p.primary_image)}
                  alt=""
                  width={640}
                  height={640}
                  loading="lazy"
                  className="h-[72px] w-[72px] shrink-0 rounded-2xl object-cover"
                />
                <span className="text-copy text-ink">
                  <span className="block font-semibold underline-offset-4 group-hover:underline">
                    {nameOf(p)}
                  </span>
                  <span className="tnum block">
                    {qty} × {p.pack_size}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-6">
          <p aria-live="polite">
            <span className="tnum block text-title font-semibold leading-8 text-ink">
              {rupees(total)}
            </span>
            {club < total && (
              <span className="mt-1 block">
                <ClubPrice paise={club} />
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={addAll}
            disabled={state === 'adding'}
            className="inline-flex h-14 items-center gap-2 rounded-full bg-forest px-8 text-copy font-semibold text-paper transition hover:bg-forest-deep active:scale-[0.98] disabled:opacity-70"
          >
            {state === 'added' ? (
              <Check className="h-5 w-5" aria-hidden="true" />
            ) : (
              <ShoppingCart className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
            )}
            {state === 'added' ? 'Added' : 'Add all'}
          </button>
        </div>
        {refusal && (
          <p role="alert" className="mt-2 text-note font-medium text-red-800">
            {refusal}
          </p>
        )}
        <p className="mt-4 text-note text-ink">
          {DAL_GRAMS} g dal and {OIL_GRAMS} g oil a person a day, as on the{' '}
          <a
            href={PLATE_SOURCE}
            target="_blank"
            rel="noopener"
            className="underline underline-offset-4"
          >
            National Institute of Nutrition’s plate
          </a>
          .
        </p>
      </div>
    </section>
  );
}
