import type { Metadata } from 'next';
import CartPageView from '@/components/store/CartPageView';
import { dals, staples } from '@/components/market/data';
import { getProducts, getStoreContent } from '@/lib/store/api';

// Customer-only surface: not indexed (STORE_CONTRACT §2.2 / §10).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cart',
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  const [listing, { starters }] = await Promise.all([
    getProducts({ page_size: 100 }),
    getStoreContent(),
  ]);
  const all = listing.items;
  const picks = [...new Set([...starters, ...staples, ...dals])]
    .map((slug) => all.find((p) => p.slug === slug))
    .filter((p) => p !== undefined)
    .filter((p) => p.in_stock && !p.members_only);
  return <CartPageView picks={picks} />;
}
