import Link from 'next/link';
import type { StorefrontProduct } from '@/lib/store/types';
import { rupees } from './money';

// The jars, cut out of their own product photos. A jar shows here once its product is published
// in the store, so nothing appears before its label and price are ready. While developing, every
// jar is shown so the shelf can be looked at.
const jars = [
  { slug: 'roasted-makhana-mint-70g', name: 'Mint makhana' },
  { slug: 'beetroot-chips-150g', name: 'Beetroot chips' },
  { slug: 'roasted-makhana-peri-peri-70g', name: 'Peri peri makhana' },
  { slug: 'multi-millets-chips-150g', name: 'Multi millets chips' },
  { slug: 'roasted-makhana-cream-onion-70g', name: 'Cream & onion makhana' },
  { slug: 'mix-veg-chips-150g', name: 'Mix veg chips' },
  { slug: 'broccoli-chips-150g', name: 'Broccoli chips' },
];

/** Chai and the snack jars, standing on one carved shelf. */
export default function SnackShelf({ products }: { products: Record<string, StorefrontProduct> }) {
  const live = jars.filter((j) => products[j.slug]);
  const shown = live.length > 0 ? live : process.env.NODE_ENV === 'development' ? jars : [];
  if (shown.length === 0) return null;

  return (
    <section aria-labelledby="snacks" className="rounded-[32px] bg-forest pt-8 text-paper lg:rounded-[40px] lg:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4 px-6 lg:px-12">
        <div>
          <h2 id="snacks" className="text-title !text-market-haldi lg:text-head">
            Chai ke saath kuch?
          </h2>
          <p className="mt-2 text-copy lg:text-lead">Roasted makhana and vegetable chips, in jars that close.</p>
        </div>
        {live.length > 0 && (
          <Link
            href="/store/category/snacks/"
            className="inline-flex h-12 items-center rounded-full bg-market-haldi px-6 text-copy font-semibold text-ink transition-colors hover:bg-paper"
          >
            See all snacks
          </Link>
        )}
      </div>
      <div className="no-scrollbar mt-8 snap-x scroll-px-6 overflow-x-auto pb-8 lg:pb-10">
        <ul className="snack-plank flex w-max min-w-full items-end gap-4 px-6 lg:justify-between lg:gap-2 lg:px-12">
          <li aria-hidden="true" className="hidden shrink-0 pb-28 lg:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/home2/snacks/chai.webp" alt="" width={655} height={360} loading="lazy" className="h-20 w-auto" />
          </li>
          {shown.map(({ slug, name }) => {
            const p = products[slug];
            const jar = (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/media/home2/snacks/${slug}.webp`}
                  alt=""
                  width={460}
                  height={640}
                  loading="lazy"
                  className="h-52 w-auto max-w-none origin-bottom transition-transform duration-300 ease-brand group-hover:-rotate-2 lg:h-48 xl:h-52"
                />
                <span className="mt-10 block h-[4.5rem] pr-4">
                  <span className="block text-copy font-semibold underline-offset-4 group-hover:underline">{name}</span>
                  <span className="tnum block text-copy">{p ? rupees(p.price_paise) : 'Coming soon'}</span>
                </span>
              </>
            );
            return (
              <li key={slug} className="w-36 shrink-0 snap-start xl:w-[8.75rem]">
                {p ? (
                  <Link href={`/store/${slug}/`} className="group block">
                    {jar}
                  </Link>
                ) : (
                  jar
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
