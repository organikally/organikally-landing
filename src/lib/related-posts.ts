/**
 * Other articles to read after this one. The first two are simply the next two in the list, so
 * every article gets a link from at least two others; the rest share the most tags.
 */
export function relatedPosts<T extends { slug: string; tags: string[] }>(
  all: T[],
  slug: string,
  count = 4,
): T[] {
  const at = all.findIndex((p) => p.slug === slug);
  const current = all[at];
  if (!current) return [];
  const others = [...all.slice(at + 1), ...all.slice(0, at)];
  const tags = new Set(current.tags);
  const shared = (p: T) => p.tags.filter((t) => tags.has(t)).length;
  const closest = others.slice(2).sort((a, b) => shared(b) - shared(a));
  return [...others.slice(0, 2), ...closest].slice(0, count);
}
