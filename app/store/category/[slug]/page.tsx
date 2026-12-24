import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import JsonLd from '@/components/seo/JsonLd';
import Filters from '@/components/store/Filters';
import Pagination from '@/components/store/Pagination';
import ProductCard from '@/components/store/ProductCard';
import { getCategoriesStrict, getProducts, type ProductQuery } from '@/lib/store/api';
import { categoryHref, categoryIntro, categorySlug, findCategory, slugify } from '@/lib/store/categories';
import { readListingFilters } from '@/lib/store/listing-query';
import { storeBreadcrumbSchema, storeItemListSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/site';

// One page per category (/store/category/oils/). Same caching as the shop listing: every
// catalog call is tagged `store-products` with revalidate 300, and a catalog publish
// refreshes it on demand. A read failure throws (see the shop's error screen) instead of
// showing "no products", so a bad moment is never cached as an empty category.
export const revalidate = 300;

const PAGE_SIZE = 12;

type Params = { slug: string };
type SP = Record<string, string | string[] | undefined>;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getCategoriesStrict();
  const cat = findCategory(categories, slug);
  if (!cat) return { title: 'Category not found', robots: { index: false } };
  const s = categorySlug(cat);
  const path = categoryHref(s);
  const intro = categoryIntro(cat.label, s, cat.count);
  return {
    title: `Buy ${cat.label} Online`,
    description: intro,
    // Self-canonical, ignoring filters and pages, so permutations do not dilute the index.
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      title: `${cat.label} · Organikaly`,
      description: intro,
      url: `${SITE_URL}${path}`,
      images: [{ url: '/hero/poster.jpg', width: 1280, height: 720, alt: `Organikaly ${cat.label}` }],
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
  const totalPages = Math.max(1, Math.ceil((products.total || 0) / (products.page_size || PAGE_SIZE)));
  const path = categoryHref(s);
  const narrowed =
    f.min_price != null || f.max_price != null || f.availability === 'in_stock' || !!f.q || f.page > 1;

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
      <div className="mx-auto max-w-container px-5 pb-24 md:px-10">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 pt-6 text-sm text-ink-faint">
          <Link href="/store/" className="hover:text-ink">
            Shop
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="text-ink-muted">{cat.label}</span>
        </nav>

        <header className="border-b border-line py-8 md:py-10">
          <p className="eyebrow">The Organikaly store</p>
          <h1 className="mt-4 font-display text-3xl font-semibold text-ink md:text-4xl">{cat.label}</h1>
          <p className="mt-3 max-w-2xl text-ink-muted">{categoryIntro(cat.label, s, cat.count)}</p>
        </header>

        <div className="mt-6 rounded-card border border-line bg-surface/70 px-5 py-4 md:px-6">
          <Filters categories={categories} activeSlug={s} />
        </div>

        {products.items.length === 0 ? (
          <div className="mt-16 rounded-card border border-line bg-surface px-6 py-16 text-center">
            <p className="font-display text-2xl text-ink">
              {narrowed ? 'No products match your filters.' : `Nothing in ${cat.label} right now.`}
            </p>
            <p className="mt-2 text-ink-muted">
              {narrowed
                ? 'Try widening the price range or clearing filters to see everything in this category.'
                : 'Please check back soon, or browse the rest of the shop.'}
            </p>
            <Link
              href={narrowed ? path : '/store/'}
              className="mt-6 inline-flex rounded-full bg-yellow px-6 py-3 font-semibold text-ink transition hover:bg-yellow-deep"
            >
              {narrowed ? `Show all ${cat.label}` : 'Browse the shop'}
            </Link>
          </div>
        ) : (
          <>
            <p className="mt-8 text-sm text-ink-faint">
              {products.total} {products.total === 1 ? 'product' : 'products'}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-5 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
              {products.items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            <Pagination page={products.page || f.page} totalPages={totalPages} />
          </>
        )}
      </div>
    </>
  );
}
