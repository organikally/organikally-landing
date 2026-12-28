// Server-only access to the content library.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import manifestJson from '@/content/library/manifest.json';
import sourcesJson from '@/content/library/sources.json';
import { isLive } from './release';
import type { LibraryPage, ManifestEntry, Section } from './types';

const manifest = manifestJson as ManifestEntry[];
const sources = sourcesJson as Record<string, { url: string; title: string; publisher: string }>;
const bySlug = new Map(manifest.map((e) => [e.slug, e]));

export const sections: Section[] = ['guides', 'benefits', 'compare', 'research', 'answers', 'recipes'];

export const pagePath = (e: Pick<ManifestEntry, 'section' | 'slug'>) => `/${e.section}/${e.slug}/`;

export function releasedPages(topic?: string): ManifestEntry[] {
  return manifest.filter((e) => isLive(e) && (!topic || e.topic === topic));
}

export function getEntry(slug: string): ManifestEntry | undefined {
  const e = bySlug.get(slug);
  return e && isLive(e) ? e : undefined;
}

const bodies = new Map<string, LibraryPage>();

export function getPage(section: Section, slug: string): LibraryPage | null {
  const e = getEntry(slug);
  if (!e || e.section !== section) return null;
  // The files only change with a new release, so each is read once and then kept.
  let page = bodies.get(e.slug);
  if (!page) {
    page = JSON.parse(
      readFileSync(path.join(process.cwd(), 'content', 'library', `${e.slug}.json`), 'utf8'),
    ) as LibraryPage;
    bodies.set(e.slug, page);
  }
  return page;
}

/**
 * A link written in page copy is only followed when its target is live, so a
 * page released today never points at one that unlocks next week.
 */
export function isLinkable(href: string): boolean {
  const m = href.match(/^\/(guides|benefits|compare|research|answers|recipes)\/([a-z0-9-]+)\/$/);
  if (!m) return href.startsWith('/');
  const [, section, slug] = m;
  const e = bySlug.get(slug!);
  // /recipes/<slug>/ may also be a backend recipe that is not in the library.
  if (!e) return section === 'recipes';
  return e.section === section && isLive(e);
}

const STOP = new Set('a an and are at for from how in is it of on or the to vs what which with your can does why best make recipe'.split(' '));
const words = (s: string) => new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && !STOP.has(w)));

export function scoreAgainst(text: string, pool: ManifestEntry[], limit: number): ManifestEntry[] {
  const target = words(text);
  return pool
    .map((e) => {
      let score = 0;
      for (const w of words(`${e.title} ${e.keyword}`)) if (target.has(w)) score += 1;
      return { e, score };
    })
    .sort((a, b) => b.score - a.score || a.e.order - b.e.order)
    .slice(0, limit)
    .map((x) => x.e);
}

/** Writer-picked neighbours first, then closest titles in the same topic. */
export function relatedPages(page: LibraryPage, limit = 6): ManifestEntry[] {
  const picked = page.related
    .map((s) => getEntry(s))
    .filter((e): e is ManifestEntry => !!e && e.slug !== page.slug);
  const seen = new Set([page.slug, ...picked.map((e) => e.slug)]);
  const rest = releasedPages(page.topic).filter((e) => !seen.has(e.slug));
  return [...picked, ...scoreAgainst(`${page.title} ${page.keyword}`, rest, limit)].slice(0, limit);
}

/** Neighbours in publish order, so every page is reachable from two others. */
export function neighbours(slug: string, topic: string) {
  const list = releasedPages(topic);
  const i = list.findIndex((e) => e.slug === slug);
  return { prev: i > 0 ? list[i - 1] : undefined, next: i >= 0 ? list[i + 1] : undefined };
}

export const getSources = (ids: string[]) =>
  ids.map((id) => sources[id]).filter((s): s is NonNullable<typeof s> => !!s);
