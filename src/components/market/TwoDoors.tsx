import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { StorefrontProduct } from '@/lib/store/types';
import { rupees } from './money';

const CARD =
  'grid overflow-hidden rounded-[32px] sm:grid-cols-2 sm:items-stretch lg:rounded-[40px]';
const PHOTO = 'aspect-[3/2] h-full w-full object-cover sm:aspect-square';

/** Two big doors into the shop: the mustard oil in its sizes, and all the dals. */
export default function TwoDoors({
  oils,
  beans,
}: {
  oils: StorefrontProduct[];
  beans: number | undefined;
}) {
  return (
    <section aria-label="Mustard oil and dals" className="grid gap-4 lg:grid-cols-2 lg:gap-6">
      {oils.length > 0 && (
        <div className={`${CARD} bg-market-maida`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/products/cold-pressed-yellow-mustard-oil-1l/lifestyle.webp"
            alt="A bottle of Organikally yellow mustard oil beside a kadhai of aloo"
            width={1000}
            height={1000}
            loading="lazy"
            className={PHOTO}
          />
          <div className="flex flex-col justify-center p-6 lg:p-8">
            <h2 className="text-title lg:text-[2rem] lg:leading-10">Kachi ghani mustard oil</h2>
            <ul className="mt-4 grid gap-2">
              {oils.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/store/${p.slug}/`}
                    className="tnum flex min-h-12 items-center justify-between rounded-full bg-white px-5 text-copy text-ink transition-colors hover:bg-yellow"
                  >
                    <b className="font-semibold">{p.pack_size}</b>
                    {rupees(p.price_paise)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <Link href="/store/category/pulses/" className={`${CARD} group bg-market-pista`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/dals.webp"
          alt="Four bowls of dal and beans seen from above"
          width={900}
          height={676}
          loading="lazy"
          className={PHOTO}
        />
        <span className="flex flex-col justify-center p-6 lg:p-8">
          <span role="heading" aria-level={2} className="font-display text-title text-ink lg:text-[2rem] lg:leading-10">
            {beans ? `${beans} dals and beans` : 'Dals and beans'}
          </span>
          <span className="mt-3 text-copy text-ink">
            Toor to rajma, each in a 1 kg pack.
          </span>
          <span className="mt-4 inline-flex min-h-12 items-center gap-2 text-copy font-semibold text-forest underline-offset-4 group-hover:underline">
            See them all
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </span>
      </Link>
    </section>
  );
}
