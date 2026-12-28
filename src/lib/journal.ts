import type { Post } from '@/content/blog/types';

/**
 * Every article's photo in the shop's own bright look, kept by address in /media/journal.
 * The article files still name the older photo; one that has no new photo yet falls back to it.
 */
const PHOTOS: Record<string, string> = {
  'cold-pressed-vs-refined-mustard-oil': 'Two glasses of oil side by side, one deep gold and one almost clear',
  'how-to-spot-genuinely-organic-pantry-staples': 'Glass jars of dal, rajma, atta and gur on a wooden kitchen shelf',
  'yellow-vs-black-mustard-oil': 'Bowls of yellow and black mustard seed, each beside a small bowl of its oil',
  'how-to-cook-with-mustard-oil': 'Mustard oil just beginning to smoke in an iron kadhai on a gas stove',
  'what-unrefined-khand-keeps': 'Golden desi khand in a brass bowl by a kitchen window',
  'why-mustard-oil-makes-achaar-keep': 'Mustard oil being poured over mango pieces in a ceramic pickle jar',
  'unpolished-dals-what-polishing-removes': 'Two heaps of yellow dal side by side on a kitchen table',
  'mustard-oil-price-india': 'A brass balance with a bottle of mustard oil on one pan and coins on the other',
  'best-mustard-oil-how-to-choose': 'Three bottles of oil on a window sill, from pale yellow to dark amber',
  'mustard-oil-vs-other-oils': 'Four bowls of oil, each beside its own seed: mustard, sunflower, peanut and coconut',
  'how-to-tell-if-mustard-oil-is-pure': 'A hand holding a glass of golden oil up to the window light',
  'is-mustard-oil-banned-in-the-us': 'A half-packed suitcase with a bottle of mustard oil on top',
  'mustard-oil-nutrition': 'A tablespoon of golden oil held over a bowl of yellow mustard seed',
  'what-is-kachi-ghani-mustard-oil': 'A wooden ghani pressing mustard seed, with golden oil running into a brass pot',
  'how-to-use-mustard-oil-in-cooking': 'Cumin, red chillies and curry leaves crackling in hot mustard oil',
  'mustard-oil-for-hair': 'A brass bowl of oil beside a wooden comb and jasmine flowers',
  'mustard-oil-benefits': 'A bottle of mustard oil with fresh mustard flowers and leaves',
  'mustard-oil-heart-cholesterol': 'A thali of dal, roti, greens and salad with one spoon of oil beside it',
  'mustard-oil-for-skin': 'Two hands warming a few drops of golden oil between the palms',
  'mustard-oil-for-massage': 'A brass bowl of warm oil with garlic, ajwain and folded cotton towels',
  'mustard-oil-in-pooja': 'Clay diyas burning mustard oil on a doorstep with marigolds',
  'how-to-store-mustard-oil': 'A bottle and a tin of oil on the shelf of a cool kitchen cupboard',
  'mustard-oil-uses': 'Mustard oil from above with pickle, a diya, roti and garlic around it',
  'mustard-oil-names-across-india': 'Four dishes from across India that are cooked in mustard oil',
};

export type Photo = { src: string; small: string; jpg: string; alt: string };

export function photoOfPost(post: Pick<Post, 'slug' | 'cover' | 'coverAlt'>): Photo {
  const alt = PHOTOS[post.slug];
  if (!alt) {
    const old = `/media/${post.cover}`;
    return { src: `${old}.webp`, small: `${old}.webp`, jpg: `${old}.jpg`, alt: post.coverAlt };
  }
  const base = `/media/journal/${post.slug}`;
  return { src: `${base}.webp`, small: `${base}-640.webp`, jpg: `${base}.jpg`, alt };
}
