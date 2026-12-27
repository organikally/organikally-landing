import type { Metadata } from 'next';
import CartPageView from '@/components/store/CartPageView';
import { dals, staples, starters } from '@/components/market/data';
import { getProducts } from '@/lib/store/api';

// Customer-only surface: not indexed (STORE_CONTRACT §2.2 / §10).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cart',
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  const all = (await getProducts({ page_size: 100 })).items;
  const picks = [...new Set([...starters, ...staples, ...dals])]
    .map((slug) => all.find((p) => p.slug === slug))
    .filter((p) => p !== undefined)
    .filter((p) => p.in_stock && !p.members_only);
  return <CartPageView picks={picks} />;
}
