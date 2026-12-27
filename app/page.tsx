import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, IndianRupee, Truck } from 'lucide-react';
import JsonLd from '@/components/seo/JsonLd';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';
import StoreProviders from '@/components/store/StoreProviders';
import Banners from '@/components/market/Banners';
import MealTabs from '@/components/market/MealTabs';
import KhudDekho from '@/components/market/KhudDekho';
import TwoDoors from '@/components/market/TwoDoors';
import SnackShelf from '@/components/market/SnackShelf';
import SeeAll from '@/components/market/SeeAll';
import RecipeNotebook from '@/components/market/RecipeNotebook';
import Tile from '@/components/market/Tile';
import { lookOf, starters } from '@/components/market/data';
import { rupees } from '@/components/market/money';
import { departments, site } from '@/lib/site';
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
} from '@/lib/store/api';
import { categoryHref, categorySlug } from '@/lib/store/categories';
import type { StorefrontProduct } from '@/lib/store/types';

// The homepage is the front of the shop. Products come first: departments, four packs, what to
// cook, oil and dals, then the snack jars. The khud dekho stories, recipes and the Club follow. ISR: tagged fetches revalidate on catalog publish.
export const revalidate = 300;

// Home inherits the root layout's default title/OG; it only needs its own
// self-canonical (every other route has one — REPORT §4.2).
export const metadata: Metadata = {
  alternates: { canonical: '/' },
  // Business profile ownership check for ChatGPT. Keep it: removing it can drop the verification.
  other: { 'business-profile-verification': 'Up6X30Dvq-M8pLgov_MOJfDGzUEvG20UXEYnjwe2hUk' },
};

const oils = ['cold-pressed-yellow-mustard-oil-1l', 'cold-pressed-yellow-mustard-oil-5l'];

const reads = [
  'unpolished-dals-what-polishing-removes',
  'what-unrefined-khand-keeps',
  'how-to-cook-with-mustard-oil',
];

export default async function Home() {
  const [config, plan, legal, categories, everything, recipes] = await Promise.all([
    getStoreConfig(),
    getMembershipPlan(),
    getLegal(),
    getCategories(),
    getProducts({ page_size: 100 }).catch(() => null),
    getRecipes({ page_size: 4 }).catch(() => null),
  ]);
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
  const beans = categories.find((c) => c.key === 'Pulses')?.count;
  const shelfOne = pick(starters).slice(0, 4);
  const articles = reads.flatMap((slug) => posts.find((p) => p.slug === slug) ?? []);

  return (
    <StoreProviders>
      <JsonLd data={[organizationSchema(), websiteSchema()]} />
      <div className="market-ground bg-market-ground">
        <SiteHeader />
        <main id="main" className="pb-16 lg:pb-24">
          <div className="mx-auto max-w-[1296px] px-4 pt-4 lg:px-6">
            {clubOff > 0 && (
              <Link
                href="/store/membership/"
                className="group mb-4 flex min-h-16 items-center justify-between gap-4 rounded-[20px] bg-forest px-4 py-2 text-paper md:px-8"
              >
                <span className="text-copy">
                  <b className="font-semibold text-market-haldi">Organikally Club.</b> {clubOff}% off
                  <span className="hidden md:inline"> everything</span>
                  {plan.free_delivery_for_members ? ', delivered free' : ''}.
                </span>
                <span className="inline-flex h-10 shrink-0 items-center rounded-full bg-market-haldi px-4 text-copy font-semibold text-ink transition-colors group-hover:bg-paper md:px-6">
                  Join
                </span>
              </Link>
            )}
            <Banners />

            <section aria-labelledby="departments" className="py-12 lg:py-20">
              <h2 id="departments" className="text-center text-title">
                Shop by department
              </h2>
              <ul className="no-scrollbar -mx-4 mt-6 flex snap-x gap-2 overflow-x-auto px-4 lg:mx-0 lg:grid lg:auto-cols-fr lg:grid-flow-col lg:px-0">
                {departments.map((d) => {
                  const row = categories.find((c) => c.key === d.key);
                  if (!row && categories.length > 0) return null;
                  const slug = row ? categorySlug(row) : d.key;
                  return (
                    <li key={d.key} className="w-32 shrink-0 snap-start lg:w-auto">
                      <Link
                        href={categoryHref(slug)}
                        className="group flex flex-col items-center rounded-[20px] p-2 text-center"
                      >
                        <span className="flex h-28 items-center justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={lookOf(d.key).art}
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
            <MealTabs products={products} />
            <TwoDoors oils={pick(oils)} beans={beans} />
            <SnackShelf products={products} />
          </div>

          <div className="mt-20 lg:mt-28">
            <KhudDekho />
          </div>

          <div className="mx-auto max-w-[1296px] px-4 lg:px-6">
            {recipes && (
              <div className="mt-16 lg:mt-24">
                <RecipeNotebook
                  title="Recipe notebook"
                  text="Home recipes, written out step by step."
                  recipes={recipes.items}
                />
              </div>
            )}

            <section aria-labelledby="facts" className="pt-16 lg:pt-24">
              <h2 id="facts" className="text-center text-title">
                Before you order
              </h2>
              <ul className="mt-6 grid gap-4 md:mt-8 md:grid-cols-3 md:gap-6 lg:px-24">
                {[
                  {
                    Icon: BadgeCheck,
                    name: 'Licensed food seller',
                    text: licenceLine(legal, site.fssaiLicence),
                  },
                  {
                    Icon: Truck,
                    name: 'Simple delivery',
                    text:
                      free && flat
                        ? `Free over ${free}. Flat ${flat} below that.`
                        : 'Delivery cost is shown before you pay.',
                  },
                  {
                    Icon: IndianRupee,
                    name: 'Safe payment',
                    text: 'Paid through Razorpay checkout.',
                  },
                ].map(({ Icon, name, text }) => (
                  <li key={name} className="market-pennant">
                    <Icon
                      className="h-10 w-10 shrink-0 text-forest md:mx-auto"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <div className="md:mt-3">
                      <p className="text-copy font-semibold text-ink">{name}</p>
                      <p className="text-copy text-ink">{text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="journal" className="py-16 lg:py-24">
              <div className="flex items-center justify-between">
                <h2 id="journal" className="text-title">
                  From the journal
                </h2>
                <SeeAll href="/journal/" />
              </div>
              <ul className="mt-6 grid gap-6 md:grid-cols-3">
                {articles.map((a) => (
                  <li key={a.slug}>
                    <Link
                      href={`/journal/${a.slug}/`}
                      className="group flex h-full gap-4 rounded-[24px] bg-white p-4 md:block"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/media/${a.cover}.webp`}
                        alt=""
                        width={720}
                        height={400}
                        loading="lazy"
                        className="h-24 w-24 shrink-0 rounded-2xl object-cover md:aspect-[2/1] md:h-auto md:w-full"
                      />
                      <span className="block md:mt-4">
                        <span className="block text-copy font-semibold text-forest underline-offset-4 group-hover:underline">
                          {a.title}
                        </span>
                        <span className="mt-1 hidden text-note text-ink-muted md:line-clamp-2">
                          {a.excerpt}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            {clubOff > 0 && (
              <section
                aria-labelledby="club"
                className="relative mt-32 rounded-[32px] bg-market-rajma px-6 py-10 text-paper md:mt-28 lg:rounded-[40px] lg:px-20 lg:py-16"
              >
                <div className="md:w-1/2 lg:w-3/5">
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
                  src="/media/home2/art-sparrow.webp"
                  alt=""
                  width={723}
                  height={800}
                  loading="lazy"
                  className="absolute -top-[136px] right-4 h-36 w-auto md:-top-16 md:right-6 md:h-[calc(100%+64px)] lg:right-12"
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
