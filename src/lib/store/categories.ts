// Category pages (/store/category/<slug>/). Pure on purpose: no imports of anything that
// needs a browser or the server, so it runs under node:test.
//
// The slug rule is the server's (organikally-backend app/services/store_catalog.py
// slugify): lower-case, every run of characters outside a-z and 0-9 becomes one hyphen,
// hyphens trimmed from both ends. "Oils" and "oils" are one page. The older server sends
// no slug, so it is worked out here with the same rule.

export type CategoryLike = { key: string; label: string; count: number; slug?: string; updated_at?: string | null };

export function slugify(value: string): string {
  const slug = (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'product';
}

/** The slug of a category row: the server's when it sent one, else worked out from the key. */
export function categorySlug(c: Pick<CategoryLike, 'key' | 'slug'>): string {
  return c.slug && c.slug.trim() ? c.slug : slugify(c.key);
}

/** The page for a category, trailing slash included (the site uses trailing slashes). */
export function categoryHref(slugOrKey: string): string {
  return `/store/category/${encodeURIComponent(slugify(slugOrKey))}/`;
}

/** Finds a category row by the slug in the address, or by any spelling of its name. */
export function findCategory<T extends CategoryLike>(categories: T[], slugOrKey: string): T | undefined {
  const want = slugify(slugOrKey);
  return categories.find((c) => categorySlug(c) === want);
}

/**
 * Where an old `/store/?category=` link should go. Other filters stay on the query, so a
 * link that also had a price range or a search keeps working. Returns null when the
 * category is not one we list (the listing then shows its usual "nothing matches" state).
 */
export function categoryRedirect(
  categories: CategoryLike[],
  params: Record<string, string | string[] | undefined>,
): string | null {
  const raw = Array.isArray(params.category) ? params.category[0] : params.category;
  if (!raw) return null;
  const found = findCategory(categories, raw);
  if (!found) return null;
  const rest = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (k === 'category' || v == null) continue;
    const first = Array.isArray(v) ? v[0] : v;
    if (first !== undefined && first !== '') rest.set(k, first);
  }
  const qs = rest.toString();
  return `${categoryHref(categorySlug(found))}${qs ? `?${qs}` : ''}`;
}

// Short opening lines, written only from wording the site already uses (the shop banner and
// the meta description), so no new claim is made. Anything else gets a plain factual line.
const INTROS: Record<string, string> = {
  oils: 'Yellow mustard oil and other oils, cold-pressed slow from organically grown seed. Nothing added, nothing stripped away.',
  pulses: 'Organic dals and pulses for everyday cooking, packed and sent straight from Organikally.',
  sweeteners: 'Unrefined khand and other sweeteners, direct from Organikally.',
};

export function categoryIntro(label: string, slug: string, count: number): string {
  return (
    INTROS[slug] ??
    `${label} from Organikally: ${count} ${count === 1 ? 'product' : 'products'}, each with its own page, price and delivery check.`
  );
}
