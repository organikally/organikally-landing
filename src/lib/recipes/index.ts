// Server-only: every recipe on the site, from the store and from the kitchen guides, as one list.
import { ours } from '@/components/market/data';
import { getPage, pagePath, releasedPages } from '@/lib/library';
import { coverMedia } from '@/lib/library/media';
import { coverFor } from '@/lib/library/meta';
import { getRecipe, getRecipes } from '@/lib/store/api';
import { cardTitle, kindOf, type Kind } from './kinds';
import { cooksLike, usedIn } from './shelf';

export type RecipeCardView = {
  href: string;
  name: string;
  note: string | null;
  image: string;
  minutes: number;
  kind: Kind;
};

export async function allRecipes(): Promise<RecipeCardView[]> {
  const store = await getRecipes({ page_size: 100 });
  const taken = new Set(store.items.map((r) => r.slug));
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
    ...store.items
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
 * Up to `limit` recipes cooked with this pack. The store's recipes that name it come first,
 * then the kitchen guides that list it, the ones where it matters most (listed early) ahead.
 */
export async function recipesWith(slug: string, limit = 3): Promise<RecipeCardView[]> {
  const pack = cooksLike(slug);
  const cards = await allRecipes().catch(() => []);
  const ranked = await Promise.all(
    cards.map(async (card) => {
      const at = card.href.split('/').filter(Boolean).pop()!;
      const guide = getPage('recipes', at)?.recipe;
      const packs = guide
        ? usedIn(guide.ingredients)
        : ((await getRecipe(at).catch(() => null))?.related_products.map((p) => p.slug) ?? []);
      const place = packs.indexOf(pack);
      return place < 0 ? [] : [{ card, rank: place + (guide ? 100 : 0) }];
    }),
  );
  return ranked
    .flat()
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map((r) => r.card);
}
