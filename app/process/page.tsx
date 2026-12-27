import type { Metadata } from 'next';
import JsonLd from '@/components/seo/JsonLd';
import Tile from '@/components/market/Tile';
import NextStory from '@/components/story/NextStory';
import PackBack from '@/components/story/PackBack';
import StoryShell, { StoryTitle } from '@/components/story/StoryShell';
import Yard from '@/components/story/Yard';
import { storeBreadcrumbSchema } from '@/lib/schema';
import { getLegal, getProducts } from '@/lib/store/api';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'How It Is Made: Cold-Pressed Mustard Oil, Chakki Atta, Gur and Dal',
  description:
    'See how a ghani presses mustard oil without heat, how a stone chakki keeps the whole grain, how gur is boiled in an open pan and why unpolished dal looks dull.',
  alternates: { canonical: '/process/' },
};

const SHELF = [
  'cold-pressed-yellow-mustard-oil-1l',
  'maharashtra-khapli-atta-2kg',
  'organic-jaggery-gur-1kg',
  'organic-toor-arhar-dal-1kg',
];

export default async function ProcessPage() {
  const [products, legal] = await Promise.all([getProducts({ page_size: 100 }), getLegal()]);
  const shelf = SHELF.flatMap((slug) => products.items.find((p) => p.slug === slug) ?? []);

  return (
    <StoryShell>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Our story', path: '/about/' },
          { name: 'How it is made', path: '/process/' },
        ])}
      />
      <StoryTitle title="Kaise banta hai?">
        Oil, atta, gur and dal, and the four old tools behind them. Each has its own page. Tap one to go in.
      </StoryTitle>
      <Yard />

      <section id="pack" aria-labelledby="back-title" className="mt-16 scroll-mt-28 lg:mt-24">
        <h2 id="back-title" className="mb-8 text-head">
          Then turn the pack around
        </h2>
        <PackBack licence={legal?.fssai?.trim() || null} />
      </section>

      {shelf.length > 0 && (
        <section aria-labelledby="shelf-title" className="mt-16 lg:mt-24">
          <h2 id="shelf-title" className="text-head">
            Made this way
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 lg:grid-cols-4">
            {shelf.map((p) => (
              <Tile key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <p className="mt-12 text-note text-ink-muted">
        The drawings show how each method works. They are not pictures of our own workshop.
      </p>

      <NextStory to={['farm', 'shop']} />
    </StoryShell>
  );
}
