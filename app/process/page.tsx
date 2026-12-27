import type { Metadata } from 'next';
import JsonLd from '@/components/seo/JsonLd';
import Tile from '@/components/market/Tile';
import Ghani from '@/components/story/Ghani';
import Grain from '@/components/story/Grain';
import NextStory from '@/components/story/NextStory';
import PackBack from '@/components/story/PackBack';
import Steps from '@/components/story/Steps';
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

const OIL = [
  { art: 'oil-1', name: 'Clean', note: 'Stones and dust are sieved out.' },
  { art: 'oil-2', name: 'Press', note: 'No heat is added, no chemicals.' },
  { art: 'oil-3', name: 'Rest', note: 'The oil settles and is strained.' },
  { art: 'oil-4', name: 'Fill', note: 'Never bleached, never deodorised.' },
];
const GUR = [
  { art: 'gur-1', name: 'Cane', note: 'Cut in the winter months.' },
  { art: 'gur-2', name: 'Juice', note: 'Rollers crush it out.' },
  { art: 'gur-3', name: 'Boil', note: 'In an open pan, no sulphur.' },
  { art: 'gur-4', name: 'Set', note: 'Poured, cooled and broken.' },
];
const DAL = [
  { art: 'dal-1', name: 'Pod', note: 'Dried on the plant.' },
  { art: 'dal-2', name: 'Clean', note: 'Winnowed, then sorted.' },
  { art: 'dal-3', name: 'Split', note: 'The husk comes off.' },
  { art: 'dal-4', name: 'Stop', note: 'No polish, no oil coating.' },
];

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
        Oil, atta, gur and dal, and the four old tools behind them. Tap one to see how it works.
      </StoryTitle>
      <Yard />

      <section
        id="ghani"
        aria-labelledby="ghani-title"
        className="mt-16 scroll-mt-28 rounded-card bg-forest p-6 py-10 text-paper md:p-12 lg:mt-24 lg:rounded-[40px]"
      >
        <h2 id="ghani-title" className="text-head !text-paper">
          Ghani, for the oil
        </h2>
        <p className="mb-10 mt-4 max-w-2xl text-pretty text-lead">
          A heavy pestle turns slowly in a tub of mustard seed. Drag the bullock round and press a
          litre yourself.
        </p>
        <Ghani />
        <div className="mt-12 lg:mt-16">
          <Steps steps={OIL} onDark />
        </div>
      </section>

      <section
        id="chakki"
        aria-labelledby="chakki-title"
        className="mt-16 grid scroll-mt-28 grid-cols-1 items-center gap-10 lg:mt-24 lg:grid-cols-[5fr_7fr] lg:gap-12"
      >
        <div>
          <h2 id="chakki-title" className="text-head">
            Chakki, for the atta
          </h2>
          <p className="mt-4 text-pretty text-lead text-ink">
            Two stones crush the whole grain, so the brown skin and the germ end up in your roti.
            Maida keeps only the white middle.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/home2/proof-1.webp"
            alt="Fresh atta falling from between two millstones"
            width={640}
            height={880}
            loading="lazy"
            className="mt-8 aspect-[3/2] w-full rounded-card object-cover"
          />
        </div>
        <div className="rounded-card bg-market-wheat p-6 md:p-10 lg:rounded-[40px]">
          <Grain />
        </div>
      </section>

      <section id="kadhai" aria-labelledby="kadhai-title" className="mt-16 scroll-mt-28 lg:mt-24">
        <h2 id="kadhai-title" className="text-head">
          Kadhai, for the gur
        </h2>
        <p className="mb-10 mt-4 max-w-2xl text-pretty text-lead text-ink">
          Gur is sugarcane juice with the water boiled off. It is never refined, so it stays brown.
        </p>
        <Steps steps={GUR} />
      </section>

      <section
        id="soop"
        aria-labelledby="soop-title"
        className="mt-16 scroll-mt-28 rounded-card bg-market-pista p-6 py-10 md:p-12 lg:mt-24 lg:rounded-[40px]"
      >
        <h2 id="soop-title" className="text-head">
          Soop, for the dal
        </h2>
        <p className="mb-10 mt-4 max-w-2xl text-pretty text-lead text-ink">
          Dal needs cleaning, not shine. A dal that gleams in the packet has usually been polished.
        </p>
        <div className="mb-12 grid grid-cols-2 gap-4 md:gap-8">
          {[
            { src: 'dal-polished', name: 'Polished', note: 'Shiny, pale, all alike' },
            { src: 'dal-unpolished', name: 'Unpolished', note: 'Dull, warm, a little uneven' },
          ].map((j) => (
            <figure key={j.src}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/media/story/${j.src}.webp`}
                alt=""
                width={640}
                height={480}
                loading="lazy"
                className="aspect-square w-full rounded-card object-cover md:aspect-[16/9]"
              />
              <figcaption className="mt-3">
                <span className="block text-lead font-semibold text-ink">{j.name}</span>
                <span className="block text-copy text-ink">{j.note}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <Steps steps={DAL} />
      </section>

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
