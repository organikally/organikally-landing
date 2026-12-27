import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/seo/JsonLd';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';
import StoreProviders from '@/components/store/StoreProviders';
import Banners from '@/components/market/Banners';
import MealTabs from '@/components/market/MealTabs';
import Household from '@/components/market/Household';
import KhudDekho from '@/components/market/KhudDekho';
import SnackStall from '@/components/market/SnackStall';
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
// cook, the snack jars, then a bag for the household. The khud dekho stories, recipes and the Club follow. ISR: tagged fetches revalidate on catalog publish.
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
            <SnackStall products={products} />
            <Household products={products} />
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

            <section
              aria-labelledby="facts"
              className="relative mt-16 overflow-hidden rounded-[32px] bg-[#F6DDB9] lg:mt-24 lg:rounded-[40px]"
            >
              {/* The wall on the photo's left is plain, so the words sit on it. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/media/home2/doorstep.webp"
                alt="A delivery box on the doormat of a home, beside a green door and a tulsi plant"
                width={1536}
                height={1024}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover object-right md:aspect-[2/1] md:object-[100%_80%] lg:aspect-[9/4] lg:object-[100%_84%]"
              />
              <div className="p-6 md:absolute md:inset-y-0 md:left-0 md:flex md:w-1/2 md:flex-col md:justify-center md:p-8 lg:pl-16">
                <h2 id="facts" className="text-title lg:text-head">
                  Before you order
                </h2>
                <dl className="mt-6 grid gap-4 lg:mt-8 lg:gap-6">
                  {[
                    free && flat
                      ? [`Free delivery over ${free}`, `Below that it is ${flat}, wherever we deliver.`]
                      : ['Delivery', 'The cost is shown before you pay.'],
                    ['Pay your way', 'UPI, card or netbanking, through Razorpay.'],
                    ['Licensed food seller', licenceLine(legal, site.fssaiLicence)],
                  ].map(([name, text]) => (
                    <div key={name}>
                      <dt className="text-lead font-semibold text-ink">{name}</dt>
                      <dd className="tnum text-copy text-ink">{text}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>

            <section aria-labelledby="journal" className="py-16 lg:px-12 lg:py-24">
              <div className="flex items-end justify-between gap-4">
                <h2 id="journal" className="text-title lg:text-head">
                  From the journal
                </h2>
                <SeeAll href="/journal/" />
              </div>
              <ul className="mt-8 grid gap-x-8 gap-y-8 lg:mt-12 lg:grid-cols-[7fr_5fr]">
                {articles.map((a, i) => (
                  <li key={a.slug} className={i === 0 ? 'lg:row-span-2' : ''}>
                    <Link
                      href={`/journal/${a.slug}/`}
                      className={`group ${i === 0 ? 'block' : 'flex items-center gap-4 lg:gap-6'}`}
                    >
                      <span
                        className={`block shrink-0 overflow-hidden rounded-[20px] ${i === 0 ? '' : 'w-32 md:w-60 lg:w-56'}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`/media/home2/journal/${a.slug}.webp`}
                          alt=""
                          width={1448}
                          height={1086}
                          loading="lazy"
                          className={`w-full object-cover transition-transform duration-500 ease-brand group-hover:scale-[1.04] ${i === 0 ? 'aspect-[3/2]' : 'aspect-square'}`}
                        />
                      </span>
                      <span className={`block ${i === 0 ? 'mt-4' : ''}`}>
                        <span
                          className={`block font-semibold text-ink underline-offset-4 group-hover:underline ${i === 0 ? 'text-lead' : 'text-copy lg:text-lead'}`}
                        >
                          {a.title}
                        </span>
                        <span className="mt-1 block text-copy text-ink-muted">{a.readingMinutes} minute read</span>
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
