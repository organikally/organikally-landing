import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import JsonLd from '@/components/seo/JsonLd';
import DepartmentBar from '@/components/shop/DepartmentBar';
import ListTools from '@/components/shop/ListTools';
import ProductGrid, { PAGE_SIZE } from '@/components/shop/ProductGrid';
import { shopDepartments } from '@/components/shop/departments';
import { getCategoriesStrict, getStoreContent, getProducts, type ProductQuery } from '@/lib/store/api';
import {
  categoryHref,
  categoryIntro,
  categorySlug,
  findCategory,
  slugify,
} from '@/lib/store/categories';
import { KHAPLI_PATH } from '@/lib/store/khapli';
import { readListingFilters } from '@/lib/store/listing-query';
import { storeBreadcrumbSchema, storeItemListSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/site';

// One page per category (/store/category/oils/). Same caching as the shop listing: every
// catalog call is tagged `store-products` with revalidate 300, and a catalog publish
// refreshes it on demand. A read failure throws (see the shop's error screen) instead of
// showing "no products", so a bad moment is never cached as an empty category.
export const revalidate = 300;

type Params = { slug: string };
type SP = Record<string, string | string[] | undefined>;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getCategoriesStrict();
  const cat = findCategory(categories, slug);
  if (!cat) return { title: 'Category not found', robots: { index: false } };
  const s = categorySlug(cat);
  const path = categoryHref(s);
  const own = (await getStoreContent()).departments.find((d) => d.name === cat.key);
  const intro = own?.intro || categoryIntro(cat.label, s, cat.count);
  return {
    title: `Buy ${cat.label} Online`,
    description: intro,
    // Self-canonical, ignoring filters and pages, so permutations do not dilute the index.
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      title: `${cat.label} · Organikally`,
      description: intro,
      url: `${SITE_URL}${path}`,
      images: [
        { url: '/share/shop.jpg', width: 1200, height: 630, alt: `Organikally ${cat.label}` },
      ],
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<SP>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const categories = await getCategoriesStrict();
  const cat = findCategory(categories, slug);
  if (!cat) notFound();

  const s = categorySlug(cat);
  // /store/category/Oils/ is the same page as /store/category/oils/: send it to the clean address.
  if (slugify(slug) !== slug) permanentRedirect(categoryHref(s));

  const f = readListingFilters(sp);
  const query: ProductQuery = {
    // The category's own spelling: the older server needs it exactly, the newer accepts any.
    category: cat.key,
    min_price: f.min_price,
    max_price: f.max_price,
    availability: f.availability,
    q: f.q,
    sort: f.sort,
    page: f.page,
    page_size: PAGE_SIZE,
  };
  const products = await getProducts(query);
  const path = categoryHref(s);
  const narrowed =
    f.min_price != null ||
    f.max_price != null ||
    f.availability === 'in_stock' ||
    !!f.q ||
    f.page > 1;

  const all = shopDepartments((await getStoreContent()).departments, categories);
  const here = all.find((d) => d.id === s);
  const name = here?.label ?? cat.label;

  return (
    <>
      <JsonLd
        data={[
          storeBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Shop', path: '/store/' },
            { name: cat.label, path },
          ]),
          storeItemListSchema(
            cat.label,
            path,
            products.items.map((p) => ({ name: p.name, path: `/store/${p.slug}/` })),
          ),
        ]}
      />
      <div className="mx-auto max-w-[1296px] px-4 pb-16 lg:px-6 lg:pb-24">
        <header
          className={`relative rounded-[24px] px-6 py-6 md:px-12 md:py-10 lg:rounded-[32px] lg:px-16 ${here?.panel ?? 'bg-market-wheat'}`}
        >
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-note text-ink">
            <Link
              href="/store/"
              className="-ml-2 flex h-8 items-center rounded-full px-2 underline-offset-4 hover:underline"
            >
              Shop
            </Link>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
            <span aria-current="page">{name}</span>
          </nav>
          <h1 className="mt-2 text-head">{name}</h1>
          <p className="mt-2 max-w-[60%] text-copy text-ink md:mt-4 md:max-w-[480px] lg:text-lead">
            {here?.intro || categoryIntro(cat.label, s, cat.count)}
          </p>
          {s === 'grains-flours' && (
            <p className="mt-2 max-w-[60%] text-copy text-ink">
              Pack sizes and price per kg of{' '}
              <Link href={KHAPLI_PATH} className="font-semibold underline underline-offset-4">
                khapli atta
              </Link>
              .
            </p>
          )}
          {here && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={here.art}
              alt=""
              width={340}
              height={320}
              fetchPriority="high"
              className="absolute bottom-4 right-4 h-28 w-auto md:bottom-8 md:right-16 md:h-48"
            />
          )}
        </header>

        <DepartmentBar
          items={all.map(({ id, label, art, href }) => ({ id, label, art, href }))}
          active={s}
        />

        <div className="pt-6">
          <ListTools count={products.total} />
          <ProductGrid
            products={products}
            page={f.page}
            sorted={Boolean(f.sort)}
            empty={{
              title: narrowed ? 'Nothing matches that.' : `Nothing in ${name} right now.`,
              text: narrowed
                ? 'Try a wider price range, or see the whole department.'
                : 'Please check back soon.',
              href: narrowed ? path : '/store/',
              action: narrowed ? `Show all ${name}` : 'See the whole shop',
            }}
          />
        </div>
      </div>
    </>
  );
}
