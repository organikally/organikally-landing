import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/site';
import { hasRealPack } from '@/lib/store/packs';
import { getPage, pagePath, releasedPages } from '.';
import { coverMedia } from './media';
import { releaseDate } from './release';
import { getTopic, shelf } from './topics';
import type { LibraryPage, Section } from './types';

/** A photo for the topic, varied by slug so a listing is not one repeated image. */
export function coverFor(page: Pick<LibraryPage, 'slug' | 'topic'>): string {
  const own = coverMedia(page.slug);
  if (own) return own.src;
  const key = getTopic(page.topic)?.product ?? 'mustard';
  const product = shelf[key]!;
  if (product.soon) return product.image;
  const shots = ['lifestyle', 'ingredient', ...(hasRealPack(product.slug) ? ['pack'] : [])].map(
    (n) => `/media/products/${product.slug}/${n}.webp`,
  );
  if (page.topic === 'mustard-oil')
    shots.push('/media/pour.webp', '/media/oil-swirl.webp', '/media/blog-cooking.webp', '/media/blog-cold-pressed.webp');
  let h = 0;
  for (const c of page.slug) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return shots[h % shots.length]!;
}

export function libraryParams(section: Section) {
  return releasedPages()
    .filter((e) => e.section === section)
    .map((e) => ({ slug: e.slug }));
}

export function libraryMetadata(section: Section, slug: string): Metadata {
  const page = getPage(section, slug);
  if (!page) return { title: 'Page not found', robots: { index: false } };
  const path = pagePath(page);
  const cover = coverFor(page);
  // Social cards cannot render SVG placeholders.
  const image = cover.endsWith('.svg') ? '/share/home.jpg' : cover;
  return {
    title: page.seoTitle,
    description: page.description,
    keywords: [page.keyword, ...page.keywords],
    alternates: { canonical: path },
    openGraph: {
      type: 'article',
      title: page.seoTitle,
      description: page.description,
      url: `${SITE_URL}${path}`,
      publishedTime: releaseDate(releasedPages().find((e) => e.slug === slug) ?? { order: 0 }),
      images: [{ url: image, alt: page.title }],
    },
    twitter: { card: 'summary_large_image', title: page.seoTitle, description: page.description, images: [image] },
  };
}
