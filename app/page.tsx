import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/seo/JsonLd';
import ClubSeal from '@/components/club/ClubSeal';
import ClubStrip from '@/components/club/ClubStrip';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';
import StoreProviders from '@/components/store/StoreProviders';
import Banners from '@/components/market/Banners';
import FamilyFilm from '@/components/market/FamilyFilm';
import MealTabs from '@/components/market/MealTabs';
import Household from '@/components/market/Household';
import KhudDekho from '@/components/market/KhudDekho';
import SnackStall from '@/components/market/SnackStall';
import SeeAll from '@/components/market/SeeAll';
import KitchenNotebook from '@/components/market/KitchenNotebook';
import OrderLine from '@/components/market/OrderLine';
import Tile from '@/components/market/Tile';
import { lookOf, ours } from '@/components/market/data';
import { rupees } from '@/components/market/money';
import { site } from '@/lib/site';
import { organizationSchema, websiteSchema } from '@/lib/schema';
import { posts } from '@/content/blog/posts';
import { licenceLine } from '@/lib/legal';
import {
  getCategories,
  getLegal,
  getMembershipPlan,
  getProducts,
  getRecipes,
  getStoreConfig,
  getStoreContent,
} from '@/lib/store/api';
import { socialLinks } from '@/lib/store/content';
import { menuDepartments } from '@/lib/store/menu';
import { categoryHref } from '@/lib/store/categories';
import type { StorefrontProduct } from '@/lib/store/types';

// The homepage is the front of the shop. Products come first: departments, four packs, what to
// cook, the snack jars, then a bag for the household. The khud dekho stories, the kitchen notebook,
// the family film and the Club follow. ISR: tagged fetches revalidate on catalog publish.
export const revalidate = 300;

// Home inherits the root layout's default title/OG; it only needs its own
// self-canonical (every other route has one — REPORT §4.2).
export const metadata: Metadata = {
  alternates: { canonical: '/' },
  // Business profile ownership check for ChatGPT. Keep it: removing it can drop the verification.
  other: { 'business-profile-verification': 'Up6X30Dvq-M8pLgov_MOJfDGzUEvG20UXEYnjwe2hUk' },
};

const reads = [
  'unpolished-dals-what-polishing-removes',
  'what-unrefined-khand-keeps',
  'how-to-cook-with-mustard-oil',
];

export default async function Home() {
  const [config, plan, legal, categories, everything, recipes, content] = await Promise.all([
    getStoreConfig(),
    getMembershipPlan(),
    getLegal(),
    getCategories(),
    getProducts({ page_size: 100 }).catch(() => null),
    getRecipes({ page_size: 4 }).catch(() => null),
    getStoreContent(),
  ]);
  const show = content.sections;
  const departments = menuDepartments(content.departments, categories).filter((d) => !d.hidden);
  const products: Record<string, StorefrontProduct> = Object.fromEntries(
    (everything?.items ?? []).map((p) => [p.slug, p]),
  );
  const pick = (slugs: string[]) => {
    const found = slugs.flatMap((s) => products[s] ?? []);
    return [...found.filter((p) => p.in_stock), ...found.filter((p) => !p.in_stock)];
  };
  const free = config ? rupees(config.free_shipping_threshold_paise) : null;
  const flat = config ? rupees(config.flat_fee_paise) : null;
  const clubOff = plan.active === false ? 0 : Math.round((plan.member_discount_bps ?? 0) / 100);
  const shelfOne = show.starters ? pick(content.starters).slice(0, 4) : [];
  const articles = reads.flatMap((slug) => posts.find((p) => p.slug === slug) ?? []);

  return (
    <StoreProviders>
      <JsonLd
        data={[organizationSchema(socialLinks(content.links).map((l) => l.href)), websiteSchema()]}
      />
      <div className="market-ground bg-market-ground">
        <SiteHeader />
        <main id="main" className="pb-16 lg:pb-24">
          <div className="mx-auto max-w-[1296px] px-4 pt-4 lg:px-6">
            {clubOff > 0 && (
              <ClubStrip off={clubOff} delivered={!!plan.free_delivery_for_members} />
            )}
            {content.banners.length > 0 ? (
              <Banners banners={content.banners} />
            ) : (
              <h1 className="sr-only">{site.name}</h1>
            )}

            {show.departments && (
              <section aria-labelledby="departments" className="py-12 lg:py-20">
                <h2 id="departments" className="text-center text-title">
                  Shop by department
                </h2>
                <ul className="no-scrollbar -mx-4 mt-6 flex snap-x gap-2 overflow-x-auto px-4 lg:mx-0 lg:grid lg:auto-cols-fr lg:grid-flow-col lg:px-0">
                  {departments.map((d) => {
                    return (
                      <li key={d.key} className="w-32 shrink-0 snap-start lg:w-auto">
                        <Link
                          href={categoryHref(d.slug)}
                          className="group flex flex-col items-center rounded-[20px] p-2 text-center"
                        >
                          <span className="flex h-28 items-center justify-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={d.image ? ours(d.image) : lookOf(d.key).art}
                              alt=""
                              width={340}
                              height={320}
                              className="h-24 w-auto object-contain transition-transform duration-300 ease-brand group-hover:-translate-y-1 group-hover:rotate-[-3deg]"
                            />
                          </span>
                          <span className="text-copy font-medium text-ink underline-offset-4 group-hover:underline">
                            {d.label}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </div>

          {shelfOne.length > 0 && (
            <section aria-labelledby="starters" className="mx-auto max-w-[1200px] px-4 lg:px-6">
              <div className="flex items-end justify-between gap-4">
                <h2 id="starters" className="text-title lg:text-head">
                  Start with these
                </h2>
                <SeeAll href="/store/" />
              </div>
              <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-8 lg:mt-12 lg:grid-cols-4">
                {shelfOne.map((p) => (
                  <li key={p.id}>
                    <Tile product={p} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mx-auto mt-16 grid max-w-[1296px] grid-cols-1 gap-16 px-4 lg:mt-24 lg:gap-24 lg:px-6">
            {show.meal_tabs && <MealTabs products={products} />}
            {show.snack_stall && <SnackStall products={products} />}
            {show.household && <Household products={products} />}
          </div>

          {show.stories && (
            <div className="mt-20 lg:mt-28">
              <KhudDekho />
            </div>
          )}

          {show.kitchen && (
            <div className="mx-auto max-w-[1296px] px-4 lg:px-6">
              <div className="mt-20 lg:mt-28">
                <KitchenNotebook
                  title="From our kitchen"
                  pages={[
                    {
                      key: 'recipes',
                      label: 'Recipes',
                      all: { label: 'All recipes', href: '/recipes/' },
                      cards: (recipes?.items ?? []).map((r) => ({
                        href: `/recipes/${r.slug}/`,
                        image: r.hero_image,
                        title: r.title,
                        note: `${r.total_min} minutes, serves ${r.servings}`,
                      })),
                    },
                    {
                      key: 'journal',
                      label: 'Journal',
                      all: { label: 'All stories', href: '/journal/' },
                      cards: articles.map((a) => ({
                        href: `/journal/${a.slug}/`,
                        image: `/media/home2/journal/${a.slug}.webp`,
                        title: a.title,
                        note: `${a.readingMinutes} minute read`,
                      })),
                    },
                  ]}
                />
              </div>
            </div>
          )}

          {show.family_film && (
            <div className="mx-auto mt-20 max-w-[1296px] px-4 lg:mt-28 lg:px-6">
              <FamilyFilm />
            </div>
          )}

          {show.delivery && (
            <OrderLine free={free} flat={flat} licence={licenceLine(legal, site.fssaiLicence)} />
          )}

          <div className="mx-auto max-w-[1296px] px-4 lg:px-6">
            {show.club && clubOff > 0 && (
              <section
                aria-labelledby="club"
                className="relative mt-32 rounded-[32px] bg-market-rajma px-6 py-10 text-paper md:mt-28 lg:rounded-[40px] lg:px-20 lg:py-16"
              >
                <div className="md:w-[44%] lg:w-[40%]">
                  <ClubSeal className="mb-4 hidden h-16 w-16 md:block" />
                  <h2 id="club" className="text-head !text-market-haldi">
                    Join the Club, pay less.
                  </h2>
                  <p className="mt-4 text-copy lg:text-lead">
                    {clubOff}% off every pack
                    {plan.free_delivery_for_members ? ', free delivery on every order' : ''}
                    {plan.welcome_coins > 0 ? ` and ${plan.welcome_coins} coins to start with` : ''}
                    . {rupees(plan.price_paise)} for the year.
                  </p>
                  <Link
                    href="/store/membership/"
                    className="mt-6 inline-flex h-14 items-center rounded-full bg-market-haldi px-8 text-copy font-semibold text-ink transition hover:bg-paper active:scale-[0.98]"
                  >
                    See the Club
                  </Link>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/media/home2/club/hero.webp"
                  alt=""
                  width={1400}
                  height={936}
                  loading="lazy"
                  className="absolute -top-[136px] right-4 h-44 w-auto md:bottom-6 md:right-6 md:top-auto md:h-auto md:w-[50%] lg:bottom-8 lg:right-12 lg:w-[52%]"
                />
              </section>
            )}
          </div>
        </main>
        <SiteFooter />
      </div>
    </StoreProviders>
  );
}
