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
