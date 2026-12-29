import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/seo/JsonLd';
import { lookOf, photoOf } from '@/components/market/data';
import SeeAll from '@/components/market/SeeAll';
import Journey from '@/components/story/Journey';
import Refined, { type ShelfItem } from '@/components/story/Refined';
import StoryShell, { StoryTitle } from '@/components/story/StoryShell';
import { entityLine, supportEmail } from '@/lib/legal';
import { storeBreadcrumbSchema } from '@/lib/schema';
import { departments } from '@/lib/site';
import { categoryHref } from '@/lib/store/categories';
import { getCategories, getLegal } from '@/lib/store/api';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'About us',
  description:
    'Organikally sells the staples of an Indian kitchen before refining: cold-pressed mustard oil, stone-ground khapli atta, unpolished dal, gur and desi khand.',
  alternates: { canonical: '/about/' },
};

const SHELF: readonly ShelfItem[] = [
  { x: 11, whole: 'Desi khand', refined: 'White sugar', kept: 'Molasses left in', lost: 'Molasses taken out' },
  { x: 27, whole: 'Mustard oil', refined: 'Refined oil', kept: 'Smell left in', lost: 'Smell taken out' },
  { x: 45.5, whole: 'Khapli atta', refined: 'Maida', kept: 'Bran left in', lost: 'Bran taken out' },
  { x: 67, whole: 'Toor dal', refined: 'Polished dal', kept: 'No polish', lost: 'Shine added' },
  { x: 87.5, whole: 'Gur', refined: 'Sugar cubes', kept: 'Molasses left in', lost: 'Molasses taken out' },
];

const PEOPLE = [
  { name: 'Shorya Kharbanda', role: 'Chief Executive Officer' },
  { name: 'Aryan Singh', role: 'Chief Technology Officer' },
];

export default async function AboutPage() {
  const [legal, live] = await Promise.all([getLegal(), getCategories()]);
  // Only shelves with something on them, unless the shop could not be reached.
  const range = departments.filter((d) => live.length === 0 || live.some((c) => c.key === d.key));
  const entity = entityLine(legal);
  const email = supportEmail(legal);

  return (
    <StoryShell>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Our story', path: '/about/' },
        ])}
      />
      <StoryTitle title="Rasoi ka asli rang">
        Refining takes the colour and the smell out of everyday food. Slide to see what we leave in.
      </StoryTitle>
      <Refined items={SHELF} />

      <section
        aria-label="What we believe"
        className="mt-16 grid grid-cols-1 items-center overflow-hidden rounded-card bg-forest text-paper lg:mt-24 lg:grid-cols-[7fr_5fr] lg:rounded-[40px]"
      >
        <div className="p-6 py-10 md:p-12">
          <blockquote className="max-w-xl text-balance font-display text-[clamp(1.75rem,1.2rem+1.9vw,2.75rem)] leading-[1.2] text-paper">
            “Good food begins with purity, honesty and nature.”
          </blockquote>
          <p className="mt-6 max-w-md text-pretty text-lead">
            It is printed on the side of every pack of our dal. It is also the whole idea.
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoOf('organic-toor-arhar-dal-1kg', '')}
          alt="A pouch of Organikally toor dal"
          width={640}
          height={640}
          loading="lazy"
          className="aspect-square h-full w-full object-cover"
        />
      </section>

      <section aria-labelledby="journey" className="mt-16 lg:mt-24">
        <h2 id="journey" className="mb-8 text-head">
          Khet se rasoi tak
        </h2>
        <Journey />
      </section>

      <section aria-labelledby="range" className="mt-16 lg:mt-24">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="range" className="text-head">
            What we sell
          </h2>
          <SeeAll href="/store/" label="Shop everything" />
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
          {range.map((d, i) => (
            <li key={d.key} className={i === 0 && range.length % 2 === 1 ? 'col-span-2' : ''}>
              <Link
                href={categoryHref(d.key)}
                className={`group flex h-full flex-col items-center justify-between rounded-card p-4 text-center md:p-6 ${lookOf(d.key).panel}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={lookOf(d.key).art}
                  alt=""
                  width={340}
                  height={320}
                  loading="lazy"
                  className="h-28 w-auto object-contain transition-transform duration-300 ease-brand group-hover:-translate-y-1 md:h-40"
                />
                <span className="mt-4 text-copy font-semibold text-ink underline-offset-4 group-hover:underline md:text-lead">
                  {d.label}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how" className="mt-16 lg:mt-24">
        <h2 id="how" className="text-head">
          How we work
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-copy text-ink md:text-lead">
          We sell straight to homes through our own online shop. We build the software behind it
          ourselves: the shop, the order desk, an app for field staff and video guides.
        </p>
      </section>

      <section aria-labelledby="people" className="mt-16 lg:mt-24">
        <h2 id="people" className="text-head">
          Who runs Organikally
        </h2>
        <dl className="mt-8 grid gap-3 md:grid-cols-2 md:gap-6">
          {PEOPLE.map((p) => (
            <div key={p.name} className="flex flex-col-reverse rounded-card bg-white p-6 md:p-10">
              <dt className="mt-2 text-copy text-ink md:text-lead">{p.role}</dt>
              <dd className="font-display text-title text-forest md:text-[2rem] md:leading-10">{p.name}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="mt-16 text-copy text-ink">
        {entity ? `${entity}. ` : ''}Questions? Write to{' '}
        <a href={`mailto:${email}`} className="inline-block py-2 font-semibold text-forest underline underline-offset-4">
          {email}
        </a>
      </p>
    </StoryShell>
  );
}
