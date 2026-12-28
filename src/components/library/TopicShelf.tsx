import Tile from '@/components/market/Tile';
import SeeAll from '@/components/market/SeeAll';
import { stockFirst } from '@/components/market/data';
import { topicLook } from '@/lib/library/look';
import { getTopic, shelf } from '@/lib/library/topics';
import { categoryHref } from '@/lib/store/categories';
import { getProducts } from '@/lib/store/api';
import ProductCallout from './ProductCallout';

/** Up to four packs a reader of this topic can buy. Without any, the topic's own callout. */
export default async function TopicShelf({ topic }: { topic: string }) {
  const { category } = topicLook(topic);
  const key = getTopic(topic)?.product ?? 'mustard';
  const lead = shelf[key]?.slug;
  // The reading matters more than the shelf: without the shop, the page still opens.
  const all = (await getProducts({ page_size: 100 }).catch(() => null))?.items ?? [];
  const inTopic = all.filter(
    (p) => p.category === category && (topic !== 'other-oils' || !p.slug.includes('mustard')),
  );
  const packs = stockFirst(inTopic)
    .sort((a, b) => Number(b.slug === lead && b.in_stock) - Number(a.slug === lead && a.in_stock))
    .slice(0, 4);
  if (packs.length < 2) return <ProductCallout product={key} title="From our shelf" />;
  return (
    <section aria-labelledby="shelf" className="mt-16 lg:mt-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="shelf" className="text-head">
          From our shelf
        </h2>
        <SeeAll href={categoryHref(category)} />
      </div>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 lg:grid-cols-4">
        {packs.map((p) => (
          <li key={p.id}>
            <Tile product={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}
