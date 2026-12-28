import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Tile from '@/components/market/Tile';
import type { StorefrontProduct } from '@/lib/store/types';

/** One department on the shop page: its colour, its drawing, its products. */
export default function Aisle({
  id,
  label,
  art,
  panel,
  href,
  products,
  total,
  wide,
  guide,
}: {
  id: string;
  label: string;
  art: string;
  panel: string;
  href: string;
  products: StorefrontProduct[];
  total: number;
  /** Fills the row, five across. Narrow shelves take three or two and share a row. */
  wide: 5 | 3 | 2;
  /** One page worth pointing to from this shelf. */
  guide?: { href: string; label: string };
}) {
  if (products.length === 0) return null;
  const span = { 5: 'lg:col-span-10', 3: 'lg:col-span-6', 2: 'lg:col-span-4' }[wide];
  const across = { 5: 'lg:grid-cols-5', 3: 'lg:grid-cols-3', 2: 'lg:grid-cols-2' }[wide];
  const many = products.length > 5;
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`scroll-mt-40 rounded-[32px] p-4 md:p-6 lg:scroll-mt-44 ${span} ${panel}`}
    >
      <div className="flex min-h-16 items-center gap-4 pl-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={art}
          alt=""
          width={340}
          height={320}
          loading="lazy"
          className="-mt-10 h-24 w-24 object-contain object-bottom md:-mt-12 md:h-28 md:w-28"
        />
        <h2 id={`${id}-title`} className="flex-1 text-title">
          {label}
        </h2>
        {total > products.length && (
          <Link
            href={href}
            className="hidden h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-forest px-6 text-copy font-semibold text-paper transition hover:bg-forest-deep md:inline-flex"
          >
            See all {total}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>
      {guide && (
        <p className="mt-2 px-2 text-copy text-ink">
          Pack sizes and price per kg of{' '}
          <Link href={guide.href} className="font-semibold underline underline-offset-4">
            {guide.label}
          </Link>
          .
        </p>
      )}
      {/* A long shelf is a grid on phones; a short one slides sideways. */}
      <ul
        className={`mt-4 gap-x-4 gap-y-6 ${
          many
            ? 'grid grid-cols-2 md:grid-cols-3'
            : 'no-scrollbar -mx-4 flex snap-x overflow-x-auto px-4 md:-mx-6 md:px-6 lg:mx-0 lg:grid lg:overflow-visible lg:px-0'
        } ${across}`}
      >
        {products.map((p) => (
          <li
            key={p.id}
            className={
              many ? 'min-w-0' : 'w-48 shrink-0 snap-start scroll-ml-4 md:w-52 lg:w-auto lg:min-w-0'
            }
          >
            <Tile product={p} />
          </li>
        ))}
      </ul>
      {total > products.length && (
        <Link
          href={href}
          className="mt-6 flex h-12 items-center justify-center gap-2 rounded-full bg-forest text-copy font-semibold text-paper md:hidden"
        >
          See all {total}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}
