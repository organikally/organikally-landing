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

/** The recipe's own ingredients that we sell and have in stock, in the order of the list above. */
export function shelfFor(
  groups: { items: string[] }[],
  products: StorefrontProduct[],
  limit = 4,
): StorefrontProduct[] {
  const names = groups.flatMap((g) =>
    g.items.map((line) => readIngredient(line).name.toLowerCase()),
  );
  const slugs = new Set(names.map((n) => SOLD.find(([re]) => re.test(n))?.[1]));
  return SOLD.filter(([, slug]) => slugs.has(slug))
    .flatMap(([, slug]) => products.find((p) => p.slug === slug && p.in_stock) ?? [])
    .slice(0, limit);
}
