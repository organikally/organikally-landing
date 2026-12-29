import data from '../content/nutrition.json' with { type: 'json' };

// One source for nutrition figures: the page a pack's code opens (/nutrition/<slug>/)
// and the table picture on the product page (scripts/gen-nutrition-images.py).
// Figures are kept as given. One that cannot be right is left out until it is confirmed.
export type NutritionRow = { label: string; value: string; sub?: boolean };
export type Nutrition = {
  name: string;
  per: string;
  ingredients?: string;
  allergen?: string;
  rows: NutritionRow[];
};

const tables = data as Record<string, Nutrition>;

export const nutritionSlugs = Object.keys(tables);

export function getNutrition(slug: string): Nutrition | null {
  return Object.hasOwn(tables, slug) ? tables[slug]! : null;
}

export const nutritionPath = (slug: string) => `/nutrition/${slug}/`;

/** What staff typed on the product in the admin. Every part is optional. */
export type PackFacts = {
  name: string;
  ingredients?: string | null;
  allergen?: string | null;
  nutrition_per?: string | null;
  nutrition_rows?: NutritionRow[] | null;
};

/**
 * The nutrition table for one pack: staff's own figures when they typed them, else the ones the
 * site shipped with. Their ingredients and allergen line win either way.
 */
export function factsFor(slug: string, product: PackFacts | null): Nutrition | null {
  const own = getNutrition(slug);
  const rows = product?.nutrition_rows ?? [];
  if (!product || (rows.length === 0 && !own)) return own;
  return {
    name: own?.name ?? product.name,
    per: (rows.length > 0 ? product.nutrition_per : own?.per) || '100 g',
    rows: rows.length > 0 ? rows : own!.rows,
    ingredients: product.ingredients || own?.ingredients,
    allergen: product.allergen || own?.allergen,
  };
}
