import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import JsonLd from '@/components/seo/JsonLd';
import KeepReading from '@/components/library/KeepReading';
import RecipeNotebook from '@/components/market/RecipeNotebook';
import SideShelf from '@/components/market/Shelf';
import { hasRealPack, lookOf, nameOf, ours, starters, stockFirst } from '@/components/market/data';
import { rupees } from '@/components/market/money';
import BuyBox from '@/components/product/BuyBox';
import Gallery from '@/components/product/Gallery';
import NutritionLabel from '@/components/product/NutritionLabel';
import DeliveryCheck from '@/components/store/DeliveryCheck';
import RatingStars from '@/components/store/RatingStars';
import { RecordRecentlyViewed } from '@/components/store/RecentlyViewed';
import ReviewsSection from '@/components/store/ReviewsSection';
import SocialShare from '@/components/store/SocialShare';
import { topicFor } from '@/lib/library/topicFor';
import {
  getProduct,
  getProductReviews,
  getProducts,
  getRecipe,
  getRecipes,
  getRelated,
  getStoreConfig,
} from '@/lib/store/api';
import { categoryHref } from '@/lib/store/categories';
import type { RecipeDetail } from '@/lib/store/types';
import { storeProductSchema, storeBreadcrumbSchema } from '@/lib/schema';
import { getNutrition } from '@/lib/nutrition';
import { departments, SITE_URL } from '@/lib/site';

// PDP is REQUEST-TIME SSR (STORE_CONTRACT §2.2): force-dynamic + a `no-store` product
// fetch, no generateStaticParams. Crawlers/social scrapers always get full HTML with
// fresh price + availability + JSON-LD — no stale-while-revalidate window.
export const dynamic = 'force-dynamic';

function truncate(s: string, n: number): string {
  const clean = s.replace(/\s+/g, ' ').trim();
  return clean.length > n ? `${clean.slice(0, n - 1).trimEnd()}…` : clean;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: 'Product not found', robots: { index: false } };

  const title = product.seo_title || product.name;
  const description = product.seo_description || truncate(product.description, 160);
  const canonical = product.canonical_path || `/store/${product.slug}/`;
  const ogImage = product.og_image || product.images?.[0] || product.primary_image;
  const priceAmount = (product.price_paise / 100).toFixed(2);

  return {
    title,
    description,
    alternates: { canonical },
    // §10: emit the product OG via raw `other` tags (Next's openGraph.type union has no
    // 'product'). Clear the inherited website OG/twitter so og:type isn't duplicated.
    openGraph: null,
    twitter: null,
    other: {
      'og:type': 'product',
      'og:title': title,
      'og:description': description,
      'og:image': ogImage,
      'og:url': `${SITE_URL}${canonical}`,
      'og:site_name': 'Organikally',
      'product:price:amount': priceAmount,
      'product:price:currency': 'INR',
      'product:availability': product.in_stock ? 'in stock' : 'out of stock',
      'twitter:card': 'summary_large_image',
      'twitter:title': title,
      'twitter:description': description,
      'twitter:image': ogImage,
    },
  };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const [related, reviews, config, everything, dishes] = await Promise.all([
    getRelated(slug),
    getProductReviews(slug),
    getStoreConfig(),
    getProducts({ page_size: 100 }).catch(() => null),
    dishesWith(slug),
  ]);
  const canonical = product.canonical_path || `/store/${product.slug}/`;
  const shareUrl = `${SITE_URL}${canonical}`;
  const paragraphs = product.description.split(/\n{2,}/).filter((p) => p.trim());
  const look = lookOf(product.category);
  const shelfHref = categoryHref(product.category);
  const shelf = departments.find((d) => d.key === product.category)?.label ?? product.category;
  // The nutrition table is written out further down, so its picture is not repeated here.
  const images = (product.images?.length ? product.images : [product.primary_image])
    .filter((src) => src && !src.includes('/nutrition.'))
    .map(ours);
  // The clips show a plain stand-in pouch. Leave them out where we have the printed pack.
  const video = product.video_url && !hasRealPack(slug) ? ours(product.video_url) : null;
  const facts = getNutrition(slug);
  // A long nutrition table leaves room beside it: a photo fills it instead of the drawing.
  const tall = Boolean(facts && facts.rows.length > 8 && images[1]);
  const badges = (product.badges ?? []).filter((b) => b.toLowerCase() !== 'bestseller');
  const sizes = (everything?.items ?? [])
    .filter((p) => p.pack_size && nameOf(p) === nameOf(product))
    .sort((a, b) => a.price_paise - b.price_paise)
    .map((p) => ({ slug: p.slug, label: p.pack_size ?? '', price: p.price_paise }));
  // A small department borrows from the rest of the shop, so the shelf is never one lonely pack.
  const near = stockFirst(related);
  const others = starters.flatMap(
    (x) => everything?.items.find((p) => p.slug === x && p.in_stock) ?? [],
  );
  const borrowed = near.length < 4;
  const shelfItems = borrowed
    ? [
        ...near,
        ...others.filter((p) => p.slug !== slug && !near.some((n) => n.slug === p.slug)),
      ].slice(0, 6)
    : near.slice(0, 8);
  const terms = config
    ? `Free delivery over ${rupees(config.free_shipping_threshold_paise)}, flat ${rupees(config.flat_fee_paise)} below that.`
    : null;

  return (
    <>
      <JsonLd
        data={[
          storeProductSchema(product, reviews),
          storeBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Shop', path: '/store/' },
            { name: product.category, path: categoryHref(product.category) },
            { name: product.name, path: canonical },
          ]),
        ]}
      />

      <div className="mx-auto max-w-[1296px] px-4 pb-16 lg:px-6 lg:pb-24">
        <RecordRecentlyViewed
          slug={product.slug}
          name={product.name}
          image={product.primary_image}
          pricePaise={product.price_paise}
        />
        <div className={`rounded-[24px] p-4 lg:rounded-[32px] lg:p-6 ${look.panel}`}>
          <nav
            aria-label="Breadcrumb"
            className="mb-2 flex flex-wrap items-center gap-1 text-note text-ink lg:mb-4"
          >
            <Link
              href="/store/"
              className="flex h-8 items-center rounded-full px-2 underline-offset-4 hover:underline"
            >
              Shop
            </Link>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
            <Link
              href={shelfHref}
              className="flex h-8 items-center rounded-full px-2 underline-offset-4 hover:underline"
            >
              {shelf}
            </Link>
            <ChevronRight className="hidden h-4 w-4 md:block" aria-hidden="true" />
            <span aria-current="page" className="hidden px-2 md:inline">
              {product.name}
            </span>
          </nav>

          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,448px)] lg:gap-6">
            <div className="min-w-0">
              <Gallery key={product.slug} images={images} alt={product.name} video={video} />
              <div className="mt-6 hidden lg:block">
                <SocialShare url={shareUrl} title={product.name} />
              </div>
            </div>

            <div className="rounded-[24px] bg-white p-6 lg:p-8">
              <h1 className="text-title lg:text-[2.25rem] lg:leading-[2.75rem]">{product.name}</h1>
              {product.subtitle && (
                <p className="mt-2 text-copy text-ink lg:text-lead">{product.subtitle}</p>
              )}
              {reviews.summary.count > 0 && reviews.summary.average != null && (
                <a
                  href="#reviews"
                  className="mt-2 inline-flex min-h-8 items-center gap-2 text-copy text-ink underline-offset-4 hover:underline"
                >
                  <RatingStars value={reviews.summary.average} size={16} />
                  <span className="tnum font-semibold">{reviews.summary.average.toFixed(1)}</span>
                  {reviews.summary.count} {reviews.summary.count === 1 ? 'review' : 'reviews'}
                </a>
              )}
              {badges.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {badges.map((b) => (
                    <li
                      key={b}
                      className="rounded-full bg-market-pista px-3 py-1 text-note font-medium text-ink"
                    >
                      {b}
                    </li>
                  ))}
                </ul>
              )}
              <BuyBox key={product.slug} product={product} sizes={sizes} />
              <DeliveryCheck terms={terms} />
              <div className="mt-6 lg:hidden">
                <SocialShare url={shareUrl} title={product.name} />
              </div>
            </div>
          </div>
        </div>

        <div
          className={`mt-6 grid grid-cols-1 gap-6 ${facts ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,448px)]' : ''}`}
        >
          <section
            aria-labelledby="about"
            className={`relative flex flex-col overflow-hidden rounded-[24px] bg-market-maida p-6 lg:rounded-[32px] lg:p-12 ${tall ? '' : 'pb-32 lg:pb-48'}`}
          >
            <h2 id="about" className="text-title">
              About this pack
            </h2>
            <div className="mt-4 max-w-[640px] space-y-4 text-lead !leading-8 text-ink">
              {(paragraphs.length ? paragraphs : [product.description]).map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            {tall ? (
              <div className="relative mt-6 aspect-[3/2] overflow-hidden rounded-[20px] lg:mt-8 lg:aspect-auto lg:min-h-0 lg:flex-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={images[1]}
                  alt=""
                  width={1000}
                  height={1000}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover object-[50%_70%]"
                />
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={look.art}
                alt=""
                width={340}
                height={320}
                loading="lazy"
                className="absolute bottom-4 right-6 h-28 w-auto lg:bottom-6 lg:right-12 lg:h-44"
              />
            )}
          </section>
          {facts && <NutritionLabel slug={slug} facts={facts} />}
        </div>

        {dishes.length > 0 && (
          <RecipeNotebook
            title="Cook it tonight"
            text="Home recipes, starting with the ones that use this pack."
            recipes={dishes}
          />
        )}

        <div className="mt-8 lg:mt-10">
          <SideShelf
            id="related"
            title={borrowed ? 'You may also need' : 'From the same shelf'}
            art={{ src: look.art, width: 340, height: 320 }}
            artClass="bottom-8 left-8 w-44"
            side="bg-market-rajma"
            dark
            shelf={look.panel}
            href={borrowed ? '/store/' : shelfHref}
            products={shelfItems}
          />
        </div>

        <ReviewsSection slug={product.slug} initial={reviews} />

        <KeepReading topic={topicFor(product.name)} about={product.name} />
      </div>
    </>
  );
}

/** The recipes that name this product. Both reads are cached, so this costs nothing per visit. */
async function dishesWith(slug: string) {
  const list = await getRecipes({ page_size: 50 }).catch(() => null);
  const full = await Promise.all(
    (list?.items ?? []).map((r) => getRecipe(r.slug).catch(() => null)),
  );
  const uses = (r: RecipeDetail) => r.related_products.some((p) => p.slug === slug);
  const all = full.flatMap((r) => r ?? []);
  const mine = all.filter(uses);
  // Only shown when at least one dish uses the pack; others fill the page up to three.
  return mine.length === 0
    ? []
    : [...mine, ...all.filter((r) => !uses(r))].slice(0, Math.max(3, mine.length));
}
