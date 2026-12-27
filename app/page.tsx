import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, IndianRupee, Truck } from 'lucide-react';
import JsonLd from '@/components/seo/JsonLd';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';
import StoreProviders from '@/components/store/StoreProviders';
import Banners from '@/components/market/Banners';
import MealTabs from '@/components/market/MealTabs';
import SideShelf, { SeeAll } from '@/components/market/Shelf';
import Tile from '@/components/market/Tile';
import { dals, lookOf, proofs, staples, starters } from '@/components/market/data';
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

// The homepage is the front of the shop: banners, departments and shelves first, then how
// the food is made, recipes and the Club. ISR: tagged fetches revalidate on catalog publish.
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
  const shelfOne = pick(starters);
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
                  <b className="font-semibold text-market-haldi">Organikaly Club.</b> {clubOff}% off
                  <span className="hidden md:inline"> everything</span>
                  {plan.free_delivery_for_members ? ', delivered free' : ''}.
                </span>
                <span className="inline-flex h-10 shrink-0 items-center rounded-full bg-market-haldi px-4 text-copy font-semibold text-ink transition-colors group-hover:bg-paper md:px-6">
                  Join
                </span>
              </Link>
            )}
            <Banners />

            <section aria-labelledby="departments" className="py-12 lg:py-16">
              <h2 id="departments" className="text-center text-title">
                Shop by department
              </h2>
              <ul className="no-scrollbar -mx-4 mt-6 flex snap-x gap-2 overflow-x-auto px-4 lg:mx-0 lg:grid lg:grid-cols-7 lg:px-0">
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
            <section
              aria-labelledby="starters"
              className="market-leaves overflow-hidden rounded-[32px] bg-market-wheat py-8 lg:rounded-[56px] lg:py-12"
            >
              <div className="mx-auto flex max-w-[1296px] items-center justify-between px-4 lg:px-6">
                <h2 id="starters" className="text-title lg:text-head">
                  Start with these
                </h2>
                <SeeAll href="/store/" />
              </div>
              <ol className="no-scrollbar mx-auto mt-6 flex max-w-[1440px] snap-x gap-0 overflow-x-auto px-4 lg:mt-8 lg:px-10">
                {shelfOne.map((p, i) => (
                  <li
                    key={p.id}
                    className="relative w-72 shrink-0 snap-start pl-14 lg:w-80 lg:pl-20"
                  >
                    <span aria-hidden="true" className="market-numeral">
                      {i + 1}
                    </span>
                    <div className="relative">
                      <Tile product={p} />
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="mx-auto mt-8 grid max-w-[1440px] gap-8 lg:mt-10 lg:gap-10">
            <SideShelf
              id="dals"
              title={beans ? `${beans} dals and beans` : 'Dals and beans'}
              artClass="left-8 w-44"
              art={{ src: '/media/home2/art-basket.webp', width: 640, height: 1028 }}
              side="bg-market-rajma"
              dark
              shelf="bg-market-pista"
              href="/store/category/pulses/"
              products={pick(dals)}
            />
          </div>

          <div className="mx-auto max-w-[1296px] px-4 lg:px-6">
            <section
              aria-labelledby="proof"
              className="relative mt-20 rounded-[32px] bg-market-haldi p-4 pt-20 lg:ml-32 lg:mt-10 lg:p-6 lg:pl-52"
            >
              <h2 id="proof" className="market-sticker">
                <span>Bolna kya,</span>
                <span>khud dekho!</span>
              </h2>
              <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {proofs.map((t) => (
                  <li key={t.big}>
                    <Link
                      href={t.href}
                      className="group relative block overflow-hidden rounded-[20px] bg-forest-deep"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={t.image}
                        alt=""
                        width={418}
                        height={560}
                        loading="lazy"
                        className="aspect-[3/4] w-full object-cover transition-transform duration-500 ease-brand group-hover:scale-105"
                      />
                      <span className="market-proof-words">
                        <span className="block font-display text-lead !leading-7 md:text-title">
                          {t.big}
                        </span>
                        <span className="block text-copy">{t.small}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <div className="mt-8 lg:mt-10">
              <MealTabs products={products} />
            </div>

            <section aria-labelledby="facts" className="py-12 lg:py-16">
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
          </div>

          <div className="mx-auto max-w-[1440px]">
            <SideShelf
              id="staples"
              title="Atta, oil, gur and khand"
              artClass="left-0 w-60"
              art={{ src: '/media/home2/art-crate.webp', width: 640, height: 703 }}
              side="bg-market-haldi"
              shelf="bg-market-maida"
              href="/store/"
              products={pick(staples)}
            />
          </div>

          <div className="mx-auto max-w-[1296px] px-4 lg:px-6">
            {recipes && recipes.items.length > 0 && (
              <section
                aria-labelledby="recipes"
                className="mt-8 flex flex-col lg:mt-10 lg:flex-row"
              >
                <div className="market-cover flex items-center justify-between gap-4 rounded-t-[32px] bg-forest p-6 text-paper lg:w-64 lg:shrink-0 lg:flex-col lg:items-end lg:justify-center lg:rounded-l-[40px] lg:rounded-r-[24px] lg:p-10 lg:text-right">
                  <div>
                    <h2 id="recipes" className="text-title !text-paper">
                      Recipe notebook
                    </h2>
                    <p className="mt-2 hidden text-copy lg:block">
                      Home recipes, written out step by step.
                    </p>
                  </div>
                  <Link
                    href="/recipes/"
                    className="inline-flex min-h-10 shrink-0 items-center gap-2 text-copy font-semibold text-market-haldi underline-offset-4 hover:underline"
                  >
                    All recipes
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
                <div className="market-page relative min-w-0 flex-1 rounded-b-[32px] bg-white p-6 lg:rounded-[40px] lg:rounded-l-[24px] lg:py-8 lg:pl-12 lg:pr-8">
                  <ul className="no-scrollbar flex snap-x gap-6 overflow-x-auto pb-1">
                    {recipes.items.map((r) => (
                      <li key={r.id} className="w-72 shrink-0 snap-start lg:w-80">
                        <Link href={`/recipes/${r.slug}/`} className="group block">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={r.hero_image}
                            alt=""
                            width={640}
                            height={420}
                            loading="lazy"
                            className="aspect-[3/2] w-full rounded-[20px] object-cover"
                          />
                          <span className="relative mx-4 -mt-10 block rounded-[20px] bg-white p-4 shadow-md transition-transform duration-300 ease-brand group-hover:-translate-y-1">
                            <span className="block text-copy font-semibold text-ink">
                              {r.title}
                            </span>
                            <span className="block text-note text-ink-muted">
                              {r.total_min} minutes, serves {r.servings}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            <section aria-labelledby="journal" className="py-12 lg:py-16">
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
