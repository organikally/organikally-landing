import type { Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import ClubSeal from '@/components/club/ClubSeal';
import JsonLd from '@/components/seo/JsonLd';
import Aisle from '@/components/shop/Aisle';
import DepartmentBar from '@/components/shop/DepartmentBar';
import ListTools from '@/components/shop/ListTools';
import ProductGrid, { PAGE_SIZE } from '@/components/shop/ProductGrid';
import { shopDepartments } from '@/components/shop/departments';
import { stockFirst } from '@/components/market/data';
import { rupees } from '@/components/market/money';
import RecentlyViewed from '@/components/store/RecentlyViewed';
import {
  getProducts,
  getCategories,
  getMembershipPlan,
  getStoreConfig,
  isBuildPhase,
  type ProductQuery,
} from '@/lib/store/api';
import { categoryRedirect, findCategory } from '@/lib/store/categories';
import { readListingFilters } from '@/lib/store/listing-query';
import type { Paginated, StorefrontProduct } from '@/lib/store/types';
import { storeBreadcrumbSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/site';
import { KHAPLI_PATH } from '@/lib/store/khapli';

// Listing (STORE_CONTRACT §2.2). Reading searchParams makes the route render
// per-request in Next 15, so the caching that actually holds is at the fetch
// layer: every catalog call is tagged `store-products` with revalidate 300, and
// a catalog publish revalidates on-demand (§2.3). Filter/sort/pagination
// permutations always canonicalize to /store/ (§10).
export const revalidate = 300;

export function generateMetadata(): Metadata {
  // Self-canonical to /store/ ignoring ALL query params (§10) so filtered/paginated
  // permutations don't dilute the index.
  return {
    title: 'Buy Cold-Pressed Organic Mustard Oil Online',
    description:
      'Buy cold-pressed organic mustard oil, organic dals and unrefined khand direct from Organikally — made from organically grown seed, nothing refined out.',
    alternates: { canonical: '/store/' },
    openGraph: {
      type: 'website',
      title: 'Shop · Organikally',
      description:
        'Cold-pressed organic mustard oil, organic pulses and unrefined khand — direct from Organikally.',
      url: `${SITE_URL}/store/`,
      images: [
        {
          url: '/share/shop.jpg',
          width: 1200,
          height: 630,
          alt: 'The Organikally shop',
        },
      ],
    },
  };
}

type SP = Record<string, string | string[] | undefined>;

const NO_PRODUCTS: Paginated<StorefrontProduct> = { items: [], total: 0, page: 1, page_size: 0 };

/**
 * The main product grid. A read failure is NOT turned into an empty list (that would be
 * shown, and cached, as "no products"): it throws, and the shop's error screen offers a
 * retry. The one exception is `next build` with no server to read from yet, where the
 * page is built with a "try again shortly" notice and nothing is kept.
 */
async function loadGrid(
  query: ProductQuery,
): Promise<{ products: Paginated<StorefrontProduct>; unavailable: boolean }> {
  try {
    return { products: await getProducts(query), unavailable: false };
  } catch (err) {
    if (isBuildPhase()) return { products: NO_PRODUCTS, unavailable: true };
    throw err;
  }
}

// How many across each shelf stands on wide screens. The numbers add up to five per row, so
// neighbouring departments share a line and the Club closes the last one.
const ACROSS: Record<string, 5 | 3 | 2> = {
  Pulses: 5,
  Oils: 5,
  'Grains & Flours': 3,
  Sweeteners: 2,
  'Ghee & Honey': 2,
  'Spices & Masala': 3,
  'Pickles & Preserves': 2,
};
const ROWS = [
  'Pulses',
  'Oils',
  'Grains & Flours',
  'Sweeteners',
  'Ghee & Honey',
  'Spices & Masala',
  'Pickles & Preserves',
];

export default async function StoreListingPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const f = readListingFilters(sp);
  const category = Array.isArray(sp.category) ? sp.category[0] : sp.category;

  // The shelves belong to the plain address. Once a shopper searches, filters or sorts, the
  // page becomes one list.
  const isList = Boolean(
    category ||
    f.q ||
    f.min_price != null ||
    f.max_price != null ||
    f.availability === 'in_stock' ||
    f.sort ||
    f.page > 1,
  );

  // An old `/store/?category=Oils` link goes to the category page (308, permanent). Other
  // filters stay on the address. A category we do not list stays here, as an empty result.
  if (category) {
    const target = categoryRedirect(await getCategories(), sp);
    if (target) permanentRedirect(target);
  }

  const [grid, categories, config, plan] = await Promise.all([
    loadGrid(
      isList
        ? {
            category,
            q: f.q,
            min_price: f.min_price,
            max_price: f.max_price,
            availability: f.availability,
            sort: f.sort,
            page: f.page,
            page_size: PAGE_SIZE,
          }
        : { page_size: 100 },
    ),
    getCategories(),
    getStoreConfig(),
    getMembershipPlan(),
  ]);
  const { products, unavailable } = grid;
  const shelves = shopDepartments(categories).sort((a, b) => place(a.key) - place(b.key));
  const bar = shelves.map(({ id, label, art, href }) => ({ id, label, art, href }));
  const clubOff = plan.active === false ? 0 : Math.round((plan.member_discount_bps ?? 0) / 100);

  return (
    <>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Shop', path: '/store/' },
        ])}
      />
      <div className="mx-auto max-w-[1296px] px-4 pb-16 lg:px-6 lg:pb-24">
        {isList ? (
          <h1 className="py-6 text-head lg:py-8">
            {category
              ? (findCategory(categories, category)?.label ?? 'Shop')
              : f.q
                ? `Results for “${f.q}”`
                : 'Everything we sell'}
          </h1>
        ) : (
          <header className="relative overflow-hidden rounded-[24px] bg-[#AFC5A6] lg:rounded-[32px]">
            <div className="relative z-10 px-6 pb-4 pt-6 md:absolute md:inset-y-0 md:left-0 md:flex md:w-[36%] md:flex-col md:justify-center md:pl-12 md:pr-0 lg:pl-16">
              <h1 className="text-head">Aaj kya lena hai?</h1>
              <p className="mt-2 max-w-80 text-copy text-ink md:mt-4 lg:text-lead">
                {products.total > 0
                  ? `${products.total} things for the kitchen`
                  : 'Everything for the kitchen'}
                {config
                  ? `, delivered free over ${rupees(config.free_shipping_threshold_paise)}`
                  : ''}
                .
              </p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/media/home2/banner-shop.webp"
              srcSet="/media/home2/banner-shop-960.webp 960w, /media/home2/banner-shop.webp 1914w"
              sizes="(min-width: 1296px) 1248px, 100vw"
              alt="A kirana counter with a brass scale, sacks of rajma, chana dal and wheat, and shelves of Organikally packs"
              width={1914}
              height={822}
              fetchPriority="high"
              className="aspect-[16/9] w-full object-cover object-right md:aspect-[3/1] md:object-[right_35%]"
            />
          </header>
        )}

        <DepartmentBar items={bar} jump={!isList} active="all" underHero={!isList} />

        {config && config.store_enabled === false && (
          <p className="mt-4 rounded-[20px] bg-market-wheat px-6 py-4 text-copy text-ink">
            Our store is briefly unavailable for orders. You can keep browsing. Please check back
            shortly.
          </p>
        )}

        {unavailable ? (
          <div className="mt-6 rounded-[32px] bg-market-wheat px-6 py-16 text-center">
            <h2 className="text-title">The shop is loading slowly.</h2>
            <p className="mt-2 text-copy text-ink">Please try again shortly.</p>
          </div>
        ) : isList ? (
          <div className="pt-6">
            <ListTools count={products.total} />
            <ProductGrid
              products={products}
              page={f.page}
              sorted={Boolean(f.sort)}
              empty={{
                title: 'Nothing matches that.',
                text: 'Try another word or a wider price range.',
                href: '/store/',
                action: 'See the whole shop',
              }}
            />
          </div>
        ) : (
          <>
            <div
              id="catalog"
              className="mt-16 grid scroll-mt-36 grid-cols-1 gap-x-6 gap-y-16 lg:grid-cols-10"
            >
              {shelves.map((s) => {
                const all = stockFirst(products.items.filter((p) => p.category === s.key));
                const wide = ACROSS[s.key] ?? 5;
                // A full-width shelf grows to a second row only when there is that much to sell.
                const ready = all.filter((p) => p.in_stock).length;
                return (
                  <Aisle
                    key={s.key}
                    id={s.id}
                    label={s.label}
                    art={s.art}
                    panel={s.panel}
                    href={s.href}
                    total={all.length}
                    products={all.slice(0, wide === 5 && ready >= 10 ? 10 : wide)}
                    wide={wide}
                    guide={
                      s.key === 'Grains & Flours'
                        ? { href: KHAPLI_PATH, label: 'khapli atta' }
                        : undefined
                    }
                  />
                );
              })}
              {clubOff > 0 && (
                <section
                  aria-labelledby="club-title"
                  className="relative overflow-hidden rounded-[32px] bg-market-rajma p-6 text-paper md:p-8 lg:col-span-6 lg:flex lg:flex-col lg:justify-center lg:p-12"
                >
                  <div className="md:w-1/2">
                    <ClubSeal className="mb-4 h-12 w-12 md:h-16 md:w-16" />
                    <h2 id="club-title" className="text-title !text-market-haldi">
                      Join the Club, pay less.
                    </h2>
                    <p className="mt-2 text-copy lg:mt-4">
                      {clubOff}% off every pack
                      {plan.free_delivery_for_members ? ' and free delivery on every order' : ''},
                      for {rupees(plan.price_paise)} a year.
                    </p>
                    <Link
                      href="/store/membership/"
                      className="mt-6 inline-flex h-12 items-center rounded-full bg-market-haldi px-6 text-copy font-semibold text-ink transition hover:bg-paper"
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
                    className="mt-6 h-auto w-full md:absolute md:bottom-6 md:right-6 md:mt-0 md:w-[46%]"
                  />
                </section>
              )}
            </div>
            <p className="mt-8 text-center">
              <Link
                href="/store/?sort=price_asc"
                className="inline-flex h-12 items-center gap-2 rounded-full px-6 text-copy font-semibold text-forest underline-offset-4 hover:underline"
              >
                See everything in one list, by price
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </p>
            <RecentlyViewed />
          </>
        )}
      </div>
    </>
  );
}

function place(key: string) {
  const i = ROWS.indexOf(key);
  return i < 0 ? ROWS.length : i;
}
