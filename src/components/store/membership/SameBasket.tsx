import Link from 'next/link';
import type { StorefrontProduct } from '@/lib/store/types';
import { nameOf, photoOf } from '@/components/market/data';
import { rupees } from '@/components/market/money';
import ClubPrice from '@/components/club/ClubPrice';
import styles from './club.module.css';

/** Real packs with both prices on them, then the two totals as bars of the right length. */
export default function SameBasket({
  products,
  feePaise,
}: {
  products: StorefrontProduct[];
  feePaise: number;
}) {
  const plain = products.reduce((n, p) => n + p.price_paise, 0) + feePaise;
  const club = products.reduce((n, p) => n + (p.member_price_paise ?? p.price_paise), 0);
  const share = Math.round((club / plain) * 100);
  const tag =
    'absolute inset-x-2 bottom-2 flex flex-col items-start gap-1 md:inset-x-3 md:bottom-3';
  const was = 'rounded-full bg-white px-3 py-0.5 text-note text-ink';

  return (
    <section aria-labelledby="same-basket">
      <h2 id="same-basket" className="text-head">
        Same basket. {rupees(Math.floor((plain - club) / 100) * 100)} less.
      </h2>
      <ul className="tnum mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {products.map((p) => (
          <li key={p.id}>
            <Link href={`/store/${p.slug}/`} prefetch={false} className="group block">
              <span className="relative block overflow-hidden rounded-card bg-market-wheat">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoOf(p.slug, p.primary_image)}
                  alt=""
                  width={640}
                  height={640}
                  loading="lazy"
                  className="aspect-square w-full object-cover transition-transform duration-500 ease-brand group-hover:scale-[1.04]"
                />
                <span className={tag}>
                  <s className={was}>
                    <span className="sr-only">Without the Club </span>
                    {rupees(p.price_paise)}
                  </s>
                  <ClubPrice paise={p.member_price_paise ?? p.price_paise} />
                </span>
              </span>
              <span className="mt-3 block text-copy font-semibold text-ink underline-offset-4 group-hover:underline">
                {nameOf(p)}
                {p.pack_size && <span className="font-normal">, {p.pack_size}</span>}
              </span>
            </Link>
          </li>
        ))}
        {feePaise > 0 && (
          <li>
            <span className="relative flex aspect-square items-center justify-center rounded-card bg-market-geru p-4 pb-16">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/media/home2/club/flying.webp"
                alt=""
                width={520}
                height={440}
                loading="lazy"
                className="h-auto max-h-full w-full object-contain"
              />
              <span className={tag}>
                <s className={was}>
                  <span className="sr-only">Without the Club </span>
                  {rupees(feePaise)}
                </s>
                <ClubPrice paise={0} />
              </span>
            </span>
            <span className="mt-3 block text-copy font-semibold text-ink">Delivery</span>
          </li>
        )}
      </ul>

      <dl className="tnum mt-8 space-y-3 text-copy font-semibold">
        <div
          className={`flex h-16 items-center justify-between rounded-2xl bg-white px-4 text-ink md:px-6 ${styles.fill}`}
        >
          <dt>Without</dt>
          <dd className="text-title">{rupees(plain)}</dd>
        </div>
        <div className="flex h-16 gap-2">
          <div
            className={`flex items-center justify-between rounded-2xl bg-market-rajma px-4 text-paper md:px-6 ${styles.fill}`}
            style={{ width: `${share}%` }}
          >
            <dt>With the Club</dt>
            <dd className="text-title text-market-haldi">{rupees(club)}</dd>
          </div>
          <div
            aria-hidden="true"
            className="flex flex-1 items-center justify-center rounded-2xl border-2 border-dashed border-market-rajma/40 text-note text-market-rajma md:text-copy"
          >
            <span className="hidden md:inline">You keep it</span>
            <span className="md:hidden">Yours</span>
          </div>
        </div>
      </dl>
    </section>
  );
}
