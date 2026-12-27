import Link from 'next/link';
import Pagination from '@/components/store/Pagination';
import Tile from '@/components/market/Tile';
import { stockFirst } from '@/components/market/data';
import type { Paginated, StorefrontProduct } from '@/lib/store/types';

export const PAGE_SIZE = 48;

/** The product list under the tools, with its pages and its two empty states. */
export default function ProductGrid({
  products,
  page,
  sorted,
  empty,
}: {
  products: Paginated<StorefrontProduct>;
  page: number;
  /** True when the shopper chose an order: then it is left exactly as asked. */
  sorted: boolean;
  empty: { title: string; text: string; href: string; action: string };
}) {
  const pages = Math.max(1, Math.ceil((products.total || 0) / (products.page_size || PAGE_SIZE)));
  if (products.items.length === 0) {
    return (
      <div className="mt-6 rounded-[32px] bg-market-wheat px-6 py-16 text-center">
        <h2 className="text-title">{empty.title}</h2>
        <p className="mt-2 text-copy text-ink">{empty.text}</p>
        <Link
          href={empty.href}
          className="mt-6 inline-flex h-12 items-center rounded-full bg-forest px-6 text-copy font-semibold text-paper transition hover:bg-forest-deep"
        >
          {empty.action}
        </Link>
      </div>
    );
  }
  // Sold-out packs only move to the end when the whole list is on this one page.
  const items = sorted || pages > 1 ? products.items : stockFirst(products.items);
  return (
    <>
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-5">
        {items.map((p) => (
          <li key={p.id} className="min-w-0">
            <Tile product={p} />
          </li>
        ))}
      </ul>
      <Pagination page={products.page || page} totalPages={pages} />
    </>
  );
}
