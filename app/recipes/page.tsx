import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/seo/JsonLd';
import Dial from '@/components/recipes/Dial';
import RecipeCardItem from '@/components/recipes/RecipeCardItem';
import Thali from '@/components/recipes/Thali';
import Pagination from '@/components/store/Pagination';
import { BTN_SECONDARY } from '@/components/store/ui/styles';
import { getRecipes } from '@/lib/store/api';
import { allRecipes } from '@/lib/recipes';
import { kindOf, kinds, times } from '@/lib/recipes/kinds';
import { storeBreadcrumbSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/site';

// Recipes index. Reading searchParams renders per-request; the recipe fetches are
// tagged `recipes` with revalidate 300, and an admin publish revalidates the tag
// on demand. All type/time/page permutations canonicalize to /recipes/.
export const revalidate = 300;

const PAGE_SIZE = 24;

export function generateMetadata(): Metadata {
  return {
    title: 'Recipes',
    description:
      'Indian recipes from the Organikally kitchen with a photo for every step: everyday dals, sabzis, rotis, sweets and pickles, sorted by how long they take.',
    alternates: { canonical: '/recipes/' },
    openGraph: {
      type: 'website',
      title: 'Recipes · Organikally',
      description: 'Everyday dals, mains, sweets and sides built around the Organikally pantry.',
      url: `${SITE_URL}/recipes/`,
      images: [
        {
          url: '/media/recipe-tadka-dal.jpg',
          width: 1300,
          height: 866,
          alt: 'Organikally recipes',
        },
      ],
    },
  };
}

type SP = Record<string, string | string[] | undefined>;

function str(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export default async function RecipesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const typeRaw = str(sp.type);
  // Older links carry the store's own course names, such as "Dals & Curries".
  const type = typeRaw ? (kinds.find((k) => k.key === typeRaw)?.key ?? kindOf(typeRaw)) : undefined;
  const time = times.find((t) => t.key === str(sp.time));

  const [onThali, all] = await Promise.all([getRecipes({ page_size: 100 }), allRecipes()]);
  const ofTime = time ? all.filter((r) => time.fits(r.minutes)) : all;
  const ofType = type ? all.filter((r) => r.kind === type) : all;
  const shown = type ? ofTime.filter((r) => r.kind === type) : ofTime;

  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const page = Math.min(totalPages, Math.max(1, Math.floor(Number(str(sp.page))) || 1));
  const items = shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Pressing a chosen filter again takes it off.
  const link = (next: { type?: string; time?: string }) => {
    const q = new URLSearchParams();
    if (next.type) q.set('type', next.type);
    if (next.time) q.set('time', next.time);
    return `/recipes/${q.size ? `?${q}` : ''}#all`;
  };
  const title = [time?.label, type && kinds.find((k) => k.key === type)!.label]
    .filter(Boolean)
    .join(', ');

  return (
    <>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Recipes', path: '/recipes/' },
        ])}
      />
      <div className="mx-auto max-w-container px-5 pb-24 pt-4 md:px-10">
        <section className="grid grid-cols-1 items-center gap-8 overflow-hidden rounded-card bg-forest p-6 pb-10 text-paper lg:grid-cols-[5fr_7fr] lg:rounded-[40px] lg:p-12">
          <div>
            <h1 className="text-head !text-paper">Aaj kya banayein?</h1>
            <p className="mt-4 max-w-md text-pretty text-lead md:text-title md:!leading-9">
              Indian recipes with a photo for every step. Tap a dish to start.
            </p>
          </div>
          <Thali recipes={onThali.items} />
        </section>

        <section id="all" aria-labelledby="all-title" className="mt-16 scroll-mt-28 lg:mt-24">
          <h2 id="all-title" className="text-head">
            How long do you have?
          </h2>
          <p className="mt-2 text-copy text-ink">
            Time at the counter and the stove. Soaking is extra.
          </p>
          <nav aria-label="Filter by time" className="mt-8 grid grid-cols-3 gap-3 md:gap-6">
            {times.map((t) => {
              const on = time?.key === t.key;
              return (
                <Link
                  key={t.key}
                  href={link({ type, time: on ? undefined : t.key })}
                  scroll={false}
                  aria-current={on ? 'true' : undefined}
                  className={`flex flex-col items-center gap-3 rounded-card p-4 text-center transition md:flex-row md:gap-6 md:p-6 md:text-left ${
                    on ? 'bg-yellow' : 'bg-market-wheat hover:bg-market-haldi'
                  }`}
                >
                  <Dial minutes={t.dial} className="h-14 w-14 md:h-20 md:w-20" />
                  <span>
                    <span className="block text-copy font-semibold text-ink md:text-title">
                      {t.label}
                    </span>
                    <span className="tnum block text-note text-ink">
                      {ofType.filter((r) => t.fits(r.minutes)).length} recipes
                    </span>
                  </span>
                </Link>
              );
            })}
          </nav>

          <nav
            aria-label="Filter by dish"
            className="no-scrollbar -mx-5 mt-8 flex gap-4 overflow-x-auto px-5 md:mx-0 md:gap-8 md:px-0"
          >
            {kinds
              .filter((k) => all.some((r) => r.kind === k.key))
              .map((k) => {
                const on = type === k.key;
                return (
                  <Link
                    key={k.key}
                    href={link({ type: on ? undefined : k.key, time: time?.key })}
                    scroll={false}
                    aria-current={on ? 'true' : undefined}
                    className="group w-20 shrink-0 py-2 text-center md:w-24"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/media/recipes/kinds/${k.key}.webp`}
                      alt=""
                      width={160}
                      height={160}
                      className={`mx-auto h-16 w-16 rounded-full object-cover ring-offset-4 ring-offset-market-ground transition md:h-20 md:w-20 ${
                        on
                          ? 'ring-4 ring-yellow'
                          : 'group-hover:ring-4 group-hover:ring-market-haldi'
                      }`}
                    />
                    <span className={`mt-3 block text-note text-ink ${on ? 'font-semibold' : ''}`}>
                      {k.label}
                    </span>
                  </Link>
                );
              })}
          </nav>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
            <h3 className="tnum text-title" aria-live="polite">
              {title || 'All recipes, quickest first'} ({shown.length})
            </h3>
            {title && (
              <Link href="/recipes/#all" scroll={false} className={BTN_SECONDARY}>
                Show all
              </Link>
            )}
          </div>
          {items.length > 0 ? (
            <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 md:gap-y-12 lg:grid-cols-3">
              {items.map((r) => (
                <li key={r.href}>
                  <RecipeCardItem recipe={r} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 rounded-card bg-white p-8 text-copy text-ink">
              Nothing here yet. Try another time or dish.
            </p>
          )}
          <Pagination page={page} totalPages={totalPages} />
        </section>

        <Link
          href="/topics/"
          className="mt-16 inline-block text-copy font-semibold text-forest underline underline-offset-4"
        >
          All recipes and guides by topic
        </Link>
      </div>
    </>
  );
}
