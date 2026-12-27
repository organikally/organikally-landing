import type { StorefrontProduct } from '@/lib/store/types';

// How much dal and oil a home gets through. The National Institute of Nutrition's daily plate
// ("My Plate for the Day", 2024) has 85 g of raw pulses and 27 g of oils and fats a person.
export const DAYS = 15;
export const DAL_GRAMS = 85;
export const OIL_GRAMS = 27;
export const PLATE_SOURCE = 'https://www.nin.res.in/brief/Policy%20Brief%20My%20Plate%20J18%2024.pdf';
/** A litre of mustard oil weighs about 910 g. */
const OIL_LITRE = 910;

export const SIZES = [2, 4, 6] as const;
export type People = (typeof SIZES)[number];

/** Dals in the order they go into the bag. All are 1 kg packs. */
const dals = [
  'organic-toor-arhar-dal-1kg',
  'organic-moong-dal-split-1kg',
  'organic-chana-dal-1kg',
  'organic-rajma-kidney-beans-1kg',
  'organic-urad-dal-whole-black-1kg',
  'masoor-malka-1kg',
];
const oil = 'cold-pressed-yellow-mustard-oil-1l';
/** More people, more kinds of dal. */
const kinds: Record<People, number> = { 2: 3, 4: 4, 6: 5 };

export const packsFor = (people: People) => ({
  dal: Math.round((people * DAYS * DAL_GRAMS) / 1000),
  oil: Math.round((people * DAYS * OIL_GRAMS) / OIL_LITRE),
});

export type Line = { product: StorefrontProduct; qty: number };

/** The bag for a home, from what can be bought today. Null when it cannot be filled. */
export function bagFor(
  people: People,
  products: Record<string, StorefrontProduct>,
): Line[] | null {
  const need = packsFor(people);
  const enough = (slug: string, qty: number) => {
    const p = products[slug];
    return p?.in_stock &&
      !p.members_only &&
      p.sellable_qty >= qty &&
      (p.max_qty_per_order ?? Infinity) >= qty
      ? [p]
      : [];
  };
  const most = Math.ceil(need.dal / kinds[people]);
  const chosen = dals.flatMap((s) => enough(s, most)).slice(0, kinds[people]);
  const [bottle] = enough(oil, need.oil);
  if (!bottle || chosen.length < kinds[people]) return null;
  const each = Math.floor(need.dal / chosen.length);
  const over = need.dal % chosen.length;
  return [
    ...chosen.map((product, i) => ({ product, qty: each + (i < over ? 1 : 0) })),
    { product: bottle, qty: need.oil },
  ];
}
