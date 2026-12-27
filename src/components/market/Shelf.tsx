import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { StorefrontProduct } from '@/lib/store/types';
import Tile from './Tile';

export function SeeAll({ href, label = 'See all' }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-forest px-6 text-copy font-semibold text-paper transition hover:bg-forest-deep"
    >
      {label}
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}

/** A coloured side with a drawing, and a lighter shelf of products laid over its edge. */
export default function SideShelf({
  id,
  title,
  art,
  artClass,
  side,
  shelf,
  dark = false,
  href,
  products,
}: {
  id: string;
  title: string;
  art: { src: string; width: number; height: number };
  /** Width of the drawing, chosen so it never reaches the title. */
  artClass: string;
  side: string;
  shelf: string;
  dark?: boolean;
  href: string;
  products: StorefrontProduct[];
}) {
  if (products.length === 0) return null;
  return (
    <section
      aria-labelledby={id}
      className={`relative overflow-hidden rounded-[32px] lg:rounded-[40px] ${side}`}
    >
      <div className="flex items-center justify-between gap-4 px-6 pb-4 pt-6 lg:absolute lg:inset-y-0 lg:left-0 lg:block lg:w-64 lg:px-8 lg:pt-12">
        <h2 id={id} className={`text-title ${dark ? '!text-paper' : '!text-ink'}`}>
          {title}
        </h2>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={art.src}
          alt=""
          width={art.width}
          height={art.height}
          loading="lazy"
          className={`absolute bottom-0 hidden lg:block ${artClass}`}
        />
        <div className="lg:hidden">
          <SeeAll href={href} />
        </div>
      </div>
      <div className={`relative rounded-[32px] p-6 lg:ml-64 lg:rounded-[40px] lg:p-8 ${shelf}`}>
        <ul
          className="no-scrollbar -mr-6 flex snap-x gap-4 overflow-x-auto pr-6 md:gap-6 lg:-mr-8 lg:pr-8"
          tabIndex={0}
          aria-labelledby={id}
        >
          {products.map((p) => (
            <li key={p.id} className="w-52 shrink-0 snap-start md:w-60">
              <Tile product={p} />
            </li>
          ))}
        </ul>
        <div
          className={`absolute right-0 top-0 hidden rounded-bl-[32px] pb-4 pl-4 pr-6 pt-6 lg:block ${shelf}`}
        >
          <SeeAll href={href} />
        </div>
      </div>
    </section>
  );
}
