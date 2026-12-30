import type { StorefrontProduct } from '@/lib/store/types';
import { readIngredient } from './ingredients.ts';

/** What the shop sells for an ingredient. First match wins, so the exact beans come before "dal". */
const SOLD: [RegExp, string][] = [
  [/mustard oil/, 'cold-pressed-yellow-mustard-oil-1l'],
  [/rajma/, 'organic-rajma-kidney-beans-1kg'],
  [/urad/, 'organic-urad-dal-whole-black-1kg'],
  [/moong/, 'organic-moong-dal-split-1kg'],
  [/toor|arhar/, 'organic-toor-arhar-dal-1kg'],
  [/chana dal/, 'organic-chana-dal-1kg'],
  [/wheat atta|chakki atta/, 'stone-ground-whole-wheat-atta-5kg'],
  [/jaggery|\bgur\b/, 'organic-jaggery-gur-1kg'],
  [/desi ghee|\bghee\b/, 'a2-desi-cow-ghee-bilona-500ml'],
  [/turmeric|haldi/, 'organic-turmeric-haldi-powder-200g'],
  [/red chilli powder/, 'organic-red-chilli-lal-mirch-powder-200g'],
  [/coriander powder/, 'organic-coriander-dhania-powder-200g'],
  [/khand/, 'desi-khand-raw-cane-sugar-1kg'],
];

/** For each ingredient line, in order: the pack we sell for it, or undefined. */
export const usedIn = (groups: { items: string[] }[]): (string | undefined)[] =>
  groups.flatMap((g) =>
    g.items.map((line) => {
      const name = readIngredient(line).name.toLowerCase();
      return SOLD.find(([re]) => re.test(name))?.[1];
    }),
  );

/** Packs a recipe can be cooked with just as well as the one it names. */
const STANDS_IN: Record<string, string> = {
  'cold-pressed-yellow-mustard-oil-5l': 'cold-pressed-yellow-mustard-oil-1l',
  'rajma-red-small-jammu-1kg': 'organic-rajma-kidney-beans-1kg',
  'rajma-chitra-1kg': 'organic-rajma-kidney-beans-1kg',
  'rajma-chitra-desi-small-1kg': 'organic-rajma-kidney-beans-1kg',
};

export const cooksLike = (slug: string): string => STANDS_IN[slug] ?? slug;

/**
 * The recipes cooked with this pack, best match first. The store's recipes that name it come
 * first, then the kitchen guides that list it, the ones where it matters most (listed early) ahead.
 */
export function cookedWith<T>(
  slug: string,
  recipes: { card: T; packs: (string | undefined)[]; guide: boolean }[],
): T[] {
  const pack = cooksLike(slug);
  return recipes
    .flatMap(({ card, packs, guide }) => {
      const place = packs.indexOf(pack);
      return place < 0 ? [] : [{ card, rank: place + (guide ? 100 : 0) }];
    })
    .sort((a, b) => a.rank - b.rank)
    .map((r) => r.card);
}

/** The recipe's own ingredients that we sell and have in stock, in the order of the list above. */
export function shelfFor(
  groups: { items: string[] }[],
  products: StorefrontProduct[],
  limit = 4,
): StorefrontProduct[] {
  const slugs = new Set(usedIn(groups));
  return SOLD.filter(([, slug]) => slugs.has(slug))
    .flatMap(([, slug]) => products.find((p) => p.slug === slug && p.in_stock) ?? [])
    .slice(0, limit);
}
