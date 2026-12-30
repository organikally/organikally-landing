// Server-only: every recipe on the site, from the store and from the kitchen guides, as one list.
import { ours } from '@/components/market/data';
import { getPage, pagePath, releasedPages } from '@/lib/library';
import { coverMedia } from '@/lib/library/media';
import { coverFor } from '@/lib/library/meta';
import { getRecipes } from '@/lib/store/api';
import { cardTitle, kindOf, type Kind } from './kinds';
import { cookedWith, usedIn } from './shelf';

export type RecipeCardView = {
  href: string;
  name: string;
  note: string | null;
  image: string;
  minutes: number;
  kind: Kind;
};

/** Asked for by several parts of a page, but read once a visit. */
const storeRecipes = async () => (await getRecipes({ page_size: 100 })).items;

export async function allRecipes(): Promise<RecipeCardView[]> {
  const store = await storeRecipes();
  const taken = new Set(store.map((r) => r.slug));
  const guides = releasedPages().flatMap((e): RecipeCardView[] => {
    if (e.section !== 'recipes') return [];
    const page = getPage('recipes', e.slug);
    if (!page?.recipe) return [];
    taken.delete(e.slug);
    return [
      {
        href: pagePath(e),
        ...cardTitle(e.title),
        image: coverMedia(e.slug)?.small ?? coverFor(page),
        minutes: page.recipe.prepMin + page.recipe.cookMin,
        kind: kindOf(page.recipe.course),
      },
    ];
  });
  return [
    // A guide with the same address is the page people get, so the store's copy is left out.
    ...store
      .filter((r) => taken.has(r.slug))
      .map((r) => ({
        href: `/recipes/${r.slug}/`,
        name: r.title,
        note: null,
        image: ours(r.hero_image),
        minutes: r.total_min,
        kind: kindOf(r.recipe_type),
      })),
    ...guides,
  ].sort((a, b) => a.minutes - b.minutes);
}

/** Recipes from the store with a photo for each step, and how many steps were photographed. */
const photographed: Record<string, number> = {
  'yellow-tadka-dal': 5,
  'aloo-sabzi-mustard-oil': 4,
  'atta-halwa-ghee-gur': 5,
  'moong-dal-cheela': 5,
  'kachumber-mustard-oil': 3,
  'haldi-doodh-gur': 4,
};

/** Shown only while the method still has as many steps as there are photos of it. */
export const stepPhotos = (slug: string, steps: number): string[] =>
  photographed[slug] === steps
    ? Array.from({ length: steps }, (_, i) => `/media/recipes/${slug}/${i + 1}.webp`)
    : [];

/**
 * Up to `limit` recipes cooked with this pack (see `cookedWith` for the order). The recipe list
 * already names the products each recipe uses, so no recipe has to be opened to find out.
 */
export async function recipesWith(slug: string, limit = 3): Promise<RecipeCardView[]> {
  const [cards, store] = await Promise.all([allRecipes(), storeRecipes()]).catch(() => [[], []]);
  const named = new Map(store.map((r) => [r.slug, r.product_slugs ?? []]));
  const recipes = cards.map((card) => {
    const at = card.href.split('/').filter(Boolean).pop()!;
    const guide = getPage('recipes', at)?.recipe;
    return {
      card,
      packs: guide ? usedIn(guide.ingredients) : (named.get(at) ?? []),
      guide: Boolean(guide),
    };
  });
  return cookedWith(slug, recipes).slice(0, limit);
}
