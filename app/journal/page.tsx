import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/seo/JsonLd';
import StoryShell, { StoryTitle } from '@/components/story/StoryShell';
import SeeAll from '@/components/market/SeeAll';
import { posts } from '@/content/blog/posts';
import type { Post } from '@/content/blog/types';
import { photoOfPost } from '@/lib/journal';
import { topicLook } from '@/lib/library/look';
import { topics } from '@/lib/library/topics';
import { breadcrumbSchema } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Journal',
  description:
    'Notes from the Organikally kitchen, on cold-pressed vs refined oil, spotting genuinely organic staples, and how to cook with mustard oil.',
  alternates: { canonical: '/journal/' },
};

/** The three most useful for someone about to buy or cook, shown large at the top. */
const TOP = ['mustard-oil-price-india', 'how-to-cook-with-mustard-oil', 'unpolished-dals-what-polishing-removes'];

/** What a reader came to do. A new article nobody has placed yet lands in the last group. */
const GROUPS: { title: string; slugs: string[] }[] = [
  {
    title: 'Before you buy',
    slugs: [
      'best-mustard-oil-how-to-choose',
      'how-to-tell-if-mustard-oil-is-pure',
      'cold-pressed-vs-refined-mustard-oil',
      'yellow-vs-black-mustard-oil',
      'mustard-oil-vs-other-oils',
      'how-to-spot-genuinely-organic-pantry-staples',
    ],
  },
  {
    title: 'At the stove',
    slugs: [
      'how-to-use-mustard-oil-in-cooking',
      'why-mustard-oil-makes-achaar-keep',
      'what-unrefined-khand-keeps',
      'how-to-store-mustard-oil',
      'what-is-kachi-ghani-mustard-oil',
      'mustard-oil-uses',
    ],
  },
  {
    title: 'What is in it',
    slugs: [
      'mustard-oil-nutrition',
      'mustard-oil-benefits',
      'mustard-oil-heart-cholesterol',
      'is-mustard-oil-banned-in-the-us',
    ],
  },
];

const REST = 'Around the house';

const minutes = (p: Post) => `${p.readingMinutes} minute read`;

function Story({ post, big = false, wide = false }: { post: Post; big?: boolean; wide?: boolean }) {
  const photo = photoOfPost(post);
  return (
    <Link href={`/journal/${post.slug}/`} className="group block">
      <span className={`block overflow-hidden rounded-card ${big ? 'lg:rounded-[40px]' : ''}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.small}
          srcSet={`${photo.small} 640w, ${photo.src} 1200w`}
          sizes={big || wide ? '(min-width: 1024px) 740px, 100vw' : '(min-width: 1024px) 360px, 50vw'}
          alt=""
          width={1200}
          height={800}
          loading={big ? 'eager' : 'lazy'}
          className={`aspect-[3/2] w-full object-cover transition-transform duration-700 ease-brand group-hover:scale-[1.03] ${wide ? 'lg:aspect-[31/10]' : ''}`}
        />
      </span>
      <h3
        className={
          big
            ? 'mt-6 text-title md:text-[2rem] md:!leading-10'
            : 'mt-4 font-sans text-copy font-semibold !leading-6'
        }
      >
        <span className="underline-offset-4 group-hover:underline">{post.title}</span>
      </h3>
      {big && <p className="mt-3 max-w-xl text-pretty text-copy text-ink">{post.excerpt}</p>}
      <p className="tnum mt-1 text-note text-ink-muted">{minutes(post)}</p>
    </Link>
  );
}

/** The first story runs wider when the row would otherwise end with a hole. */
const span = (i: number, n: number) =>
  i > 0 ? '' : `${n % 2 ? 'col-span-2' : ''} ${n > 4 && n % 3 === 2 ? 'lg:col-span-2' : 'lg:col-span-1'}`;

export default function JournalIndex() {
  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  const pick = (slugs: string[]) => slugs.flatMap((s) => bySlug.get(s) ?? []);
  const [lead, ...second] = pick(TOP);
  const placed = new Set([...TOP, ...GROUPS.flatMap((g) => g.slugs)]);
  const groups = [
    ...GROUPS.map((g) => ({ title: g.title, items: pick(g.slugs) })),
    {
      title: REST,
      items: posts
        .filter((p) => !placed.has(p.slug))
        .sort((a, b) => b.date.localeCompare(a.date)),
    },
  ].filter((g) => g.items.length > 0);

  return (
    <StoryShell>
      <JsonLd
        data={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Journal', path: '/journal/' },
        ])}
      />
      <StoryTitle title="The kitchen journal">
        How to choose oil, dal and atta, and what to do with them once they are home.
      </StoryTitle>

      <section aria-label="Read these first" className="grid grid-cols-1 gap-8 lg:grid-cols-[7fr_4fr] lg:gap-12">
        {lead && <Story post={lead} big />}
        <div className="grid grid-cols-2 gap-4 md:gap-8 lg:grid-cols-1">
          {second.map((p) => (
            <Story key={p.slug} post={p} />
          ))}
        </div>
      </section>

      {groups.map((g) => (
        <section key={g.title} className="mt-16 lg:mt-24">
          <h2 className="text-head">{g.title}</h2>
          <ul className={`mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-8 md:gap-y-12 ${g.items.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
            {g.items.map((p, i, all) => (
              <li key={p.slug} className={span(i, all.length)}>
                <Story post={p} wide={i === 0 && all.length > 4 && all.length % 3 === 2} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section
        aria-labelledby="guides"
        className="mt-16 rounded-[32px] bg-market-pista px-6 py-8 lg:mt-24 lg:rounded-[40px] lg:p-12"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="guides" className="text-head">
            Kitchen guides
          </h2>
          <SeeAll href="/topics/" label="All guides" />
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-5">
          {topics.map((t) => (
            <li key={t.slug}>
              <Link href={`/topics/${t.slug}/`} className="group flex flex-col items-center text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={topicLook(t.slug).art}
                  alt=""
                  width={160}
                  height={128}
                  loading="lazy"
                  className="h-24 w-auto object-contain transition-transform duration-300 ease-brand group-hover:-translate-y-1 md:h-28"
                />
                <span className="mt-3 text-copy font-semibold text-ink underline-offset-4 group-hover:underline">
                  {t.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </StoryShell>
  );
}
