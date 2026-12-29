import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { posts } from '@/content/blog/posts';
import { getSitemapEntries, getSitemapCategories, getRecipeSitemapEntries } from '@/lib/store/api';
import { categoryHref } from '@/lib/store/categories';
import { KHAPLI_PATH } from '@/lib/store/khapli';
import { pagePath, releasedPages } from '@/lib/library';
import { coverMedia, pageFigures } from '@/lib/library/media';
import { releaseDate } from '@/lib/library/release';
import { topics } from '@/lib/library/topics';
import { sitemapVideos } from '@/lib/videos';
import { made, madeHref } from '@/lib/story/made';

// ISR with a 1h floor; the fetches below are tagged (`store-products`, `recipes`)
// so a catalog or recipe publish revalidates this sitemap on-demand
// (STORE_CONTRACT §2.4 / §10, RECIPES CONTRACT §4).
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = '2026-07-11';

  // Indexable, self-canonical, footer-linked marketing routes. Cart/checkout/account
  // and other transactional pages are intentionally excluded (they carry noindex).
  const marketing = [
    '/about/', '/vision/', '/farmers/', '/process/', ...made.map((m) => madeHref(m.id)), '/faqs/', '/wholesale/',
    '/careers/', '/contact/', '/grievance/', '/product-authentication/', '/download/', '/news/',
    '/pricing-calculator/',
    '/policies/privacy/', '/policies/refunds/', '/policies/shipping/', '/policies/terms/',
  ];

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'monthly', priority: 1 },
    { url: `${SITE_URL}/journal/`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    // Storefront listing. Cart/checkout/account are intentionally excluded (noindex).
    { url: `${SITE_URL}/store/`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}${KHAPLI_PATH}`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/recipes/`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    ...marketing.map((path) => ({
      url: `${SITE_URL}${path}`,
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
  ];

  const postRoutes: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${SITE_URL}/journal/${p.slug}/`,
    lastModified: p.date,
    changeFrequency: 'yearly',
    priority: 0.6,
    ...sitemapVideos(`/journal/${p.slug}/`),
  }));

  // Every published product + recipe, slug-based with the trailing slash
  // (trailingSlash:true). Resilient: an unreachable backend yields no URLs
  // rather than a build error.
  const [products, categories, recipes] = await Promise.all([
    getSitemapEntries(),
    getSitemapCategories(),
    getRecipeSitemapEntries(),
  ]);
  const categoryRoutes: MetadataRoute.Sitemap = categories.map((c) => ({
    url: `${SITE_URL}${categoryHref(c.slug)}`,
    ...(c.updated_at ? { lastModified: c.updated_at } : {}),
    changeFrequency: 'daily',
    priority: 0.8,
  }));
  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${SITE_URL}/store/${p.slug}/`,
    lastModified: p.updated_at,
    changeFrequency: 'daily',
    priority: 0.8,
  }));
  const recipeRoutes: MetadataRoute.Sitemap = recipes.map((r) => ({
    url: `${SITE_URL}/recipes/${r.slug}/`,
    lastModified: r.updated_at,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  const libraryRoutes: MetadataRoute.Sitemap = [
    ...['/topics/', ...topics.filter((t) => releasedPages(t.slug).length).map((t) => `/topics/${t.slug}/`)].map((path) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: 'daily' as const,
      priority: 0.7,
    })),
    ...releasedPages().map((e) => ({
      url: `${SITE_URL}${pagePath(e)}`,
      lastModified: releaseDate(e),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
      images: [coverMedia(e.slug), ...pageFigures(e.slug).all].flatMap((f) =>
        f ? [f.src.startsWith('http') ? f.src : `${SITE_URL}${f.src}`] : [],
      ),
      ...sitemapVideos(pagePath(e)),
    })),
  ];

  return [...staticRoutes, ...postRoutes, ...categoryRoutes, ...productRoutes, ...recipeRoutes, ...libraryRoutes];
}
