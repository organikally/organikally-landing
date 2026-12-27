import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import JsonLd from '@/components/seo/JsonLd';
import SeeAll from '@/components/market/SeeAll';
import Tile from '@/components/market/Tile';
import RecipeCardItem from '@/components/recipes/RecipeCardItem';
import Ghani from '@/components/story/Ghani';
import Grain from '@/components/story/Grain';
import LivingPicture from '@/components/story/LivingPicture';
import Pair from '@/components/story/Pair';
import Steps from '@/components/story/Steps';
import StoryShell from '@/components/story/StoryShell';
import { storeBreadcrumbSchema } from '@/lib/schema';
import { allRecipes } from '@/lib/recipes';
import { getProducts } from '@/lib/store/api';
import { made, madeHref, type Tool } from '@/lib/story/made';

export const revalidate = 300;
export const dynamicParams = false;

type Props = { params: Promise<{ tool: string }> };

export const generateStaticParams = () => made.map((m) => ({ tool: m.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tool } = await params;
  const m = made.find((x) => x.id === tool);
  if (!m) return {};
  return { ...m.seo, alternates: { canonical: madeHref(m.id) } };
}

/** The one thing on each page to look at closely, or to try. */
function Show({ id }: { id: Tool }) {
  if (id === 'chakki') return <Grain />;
  if (id === 'ghani') return <Ghani />;
  if (id === 'kadhai')
    return (
      <Pair
        sides={[
          { src: '/media/process/gur-pale.webp', name: 'Pale and even', note: 'May have been bleached. Ask.' },
          { src: '/media/process/gur-brown.webp', name: 'Brown and grainy', note: 'How cane juice sets by itself.' },
        ]}
      />
    );
  return (
    <Pair
      sides={[
        { src: '/media/story/dal-polished.webp', name: 'Polished', note: 'Shiny, pale, all alike' },
        { src: '/media/story/dal-unpolished.webp', name: 'Unpolished', note: 'Dull, warm, a little uneven' },
      ]}
    />
  );
}

export default async function MadePage({ params }: Props) {
  const { tool } = await params;
  const at = made.findIndex((x) => x.id === tool);
  const m = made[at];
  if (!m) notFound();
  const next = made[(at + 1) % made.length]!;
  const [products, cards] = await Promise.all([
    getProducts({ page_size: 100 }),
    allRecipes().catch(() => []),
  ]);
  const packs = m.packs.flatMap((slug) => products.items.find((p) => p.slug === slug) ?? []);
  const recipes = m.cook.flatMap((slug) => cards.find((r) => r.href.endsWith(`/${slug}/`)) ?? []);
  const dark = m.id === 'ghani';

  return (
    <StoryShell>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'How it is made', path: '/process/' },
          { name: m.tool, path: madeHref(m.id) },
        ])}
      />

      <header className={`grid overflow-hidden rounded-card lg:grid-cols-2 lg:rounded-[40px] ${m.panel}`}>
        <div className="order-2 flex flex-col justify-center p-6 py-10 md:p-12 lg:order-1 lg:p-16">
          <h1 className="text-balance text-head lg:text-[3.5rem] lg:leading-[4rem]">{m.title}</h1>
          <p className="mt-6 max-w-lg text-pretty text-lead text-ink md:text-title md:!leading-9">{m.lead}</p>
        </div>
        <div className="order-1 lg:order-2">
          <LivingPicture name={m.id} {...m.picture} />
        </div>
      </header>

      <section aria-labelledby="steps" className="mt-16 lg:mt-24">
        <h2 id="steps" className="mb-10 text-head">
          {m.tool} se {m.makes}
        </h2>
        <Steps steps={m.steps} />
      </section>

      <section
        aria-labelledby="show"
        className={`mt-16 rounded-card p-6 py-10 md:p-12 lg:mt-24 lg:rounded-[40px] ${
          dark ? 'bg-forest text-paper' : 'bg-white'
        }`}
      >
        <h2 id="show" className={`text-head ${dark ? '!text-paper' : ''}`}>
          {m.show.title}
        </h2>
        <p className={`mb-10 mt-4 max-w-2xl text-pretty text-lead ${dark ? 'text-paper' : 'text-ink'}`}>
          {m.show.text}
        </p>
        <Show id={m.id} />
      </section>

      <section aria-labelledby="checks" className="mt-16 lg:mt-24">
        <h2 id="checks" className="text-head">
          Khud dekho
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lead text-ink">
          Three checks to do at home, on our pack or anyone else’s.
        </p>
        <dl className={`mt-8 grid gap-8 rounded-card p-6 py-10 md:grid-cols-3 md:gap-10 md:p-12 lg:rounded-[40px] ${m.panel}`}>
          {(
            [
              ['Dekho', 'look', m.checks.dekho],
              ['Soongho', 'smell', m.checks.soongho],
              ['Chhuo', 'touch', m.checks.chhuo],
            ] as const
          ).map(([word, english, text]) => (
            <div key={word}>
              <dt className="font-display text-[2.5rem] leading-[3rem] text-forest lg:text-[3.25rem] lg:leading-[4rem]">
                {word}
                <span className="sr-only">, {english}</span>
              </dt>
              <dd className="mt-3 text-pretty text-lead text-ink">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 max-w-3xl text-pretty text-lead text-ink">
          <b className="font-semibold">Ghar par:</b> {m.keep}
        </p>
      </section>

      <div className="mt-16 grid gap-16 lg:mt-24 lg:grid-cols-2 lg:gap-12">
        {packs.length > 0 && (
          <section aria-labelledby="packs">
            <div className="flex min-h-12 items-center justify-between gap-4">
              <h2 id="packs" className="text-title">
                Bring some home
              </h2>
              <SeeAll href={m.more.href} />
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 md:gap-6">
              {packs.map((p) => (
                <Tile key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
        {recipes.length > 0 && (
          <section aria-labelledby="cook">
            <div className="flex min-h-12 items-center justify-between gap-4">
              <h2 id="cook" className="text-title">
                Then cook this
              </h2>
              <SeeAll href="/recipes/" />
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 md:gap-6">
              {recipes.map((r) => (
                <RecipeCardItem key={r.href} recipe={r} />
              ))}
            </div>
          </section>
        )}
      </div>

      <Link
        href={madeHref(next.id)}
        className={`group mt-16 grid grid-cols-[2fr_3fr] items-center overflow-hidden rounded-card lg:mt-24 lg:rounded-[40px] ${next.panel}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/media/process/${next.id}.webp`}
          alt=""
          width={next.picture.width}
          height={next.picture.height}
          loading="lazy"
          className="aspect-square w-full object-cover transition-transform duration-700 ease-brand group-hover:scale-[1.04] md:aspect-[4/3]"
        />
        <span className="p-6 md:p-12">
          <span className="block text-copy text-ink">Next in the courtyard</span>
          <span className="mt-2 block font-display text-title text-forest lg:text-head">
            {next.tool}, for the {next.makes}
          </span>
          <ArrowRight
            className="mt-4 h-6 w-6 text-forest transition-transform duration-300 ease-brand group-hover:translate-x-2"
            aria-hidden="true"
          />
        </span>
      </Link>

      <p className="mt-12 text-note text-ink-muted">
        The paintings show how each method works. They are not pictures of our own workshop.
      </p>
    </StoryShell>
  );
}
