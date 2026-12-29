// Content and looks shared by the homepage and the shop.

import type { StorefrontProduct } from '@/lib/store/types';

export const dals = [
  'organic-chana-dal-1kg',
  'organic-urad-dal-whole-black-1kg',
  'organic-moong-dal-split-1kg',
  'organic-rajma-kidney-beans-1kg',
  'masoor-malka-1kg',
  'rajma-chitra-1kg',
  'masoor-dal-1kg',
  'rajma-red-small-jammu-1kg',
  'kala-chana-whole-1kg',
  'lobiya-1kg',
];

export const staples = [
  'cold-pressed-yellow-mustard-oil-1l',
  'desi-khand-raw-cane-sugar-1kg',
  'organic-jaggery-gur-1kg',
  'maharashtra-khapli-atta-5kg',
  'maharashtra-khapli-atta-2kg',
  'cold-pressed-yellow-mustard-oil-5l',
];

export const meals = [
  {
    key: 'dal',
    label: 'Dal chawal',
    image: '/media/home2/meal-dal.webp',
    slugs: [
      'organic-moong-dal-split-1kg',
      'organic-chana-dal-1kg',
      'organic-urad-dal-whole-black-1kg',
      'masoor-malka-1kg',
      'organic-toor-arhar-dal-1kg',
    ],
    href: '/store/category/pulses/',
  },
  {
    key: 'rajma',
    label: 'Rajma',
    image: '/media/home2/meal-rajma.webp',
    slugs: [
      'organic-rajma-kidney-beans-1kg',
      'rajma-chitra-1kg',
      'rajma-red-small-jammu-1kg',
      'lobiya-1kg',
      'kala-chana-whole-1kg',
    ],
    href: '/store/category/pulses/',
  },
  {
    key: 'roti',
    label: 'Roti',
    image: '/media/home2/meal-roti.webp',
    slugs: [
      'maharashtra-khapli-atta-5kg',
      'maharashtra-khapli-atta-2kg',
      'organic-jaggery-gur-1kg',
    ],
    href: '/store/category/grains-flours/',
  },
  {
    key: 'chai',
    label: 'Chai',
    image: '/media/home2/meal-chai.webp',
    slugs: ['organic-jaggery-gur-1kg', 'desi-khand-raw-cane-sugar-1kg'],
    href: '/store/category/sweeteners/',
  },
  {
    key: 'tadka',
    label: 'Tadka',
    image: '/media/home2/meal-tadka.webp',
    slugs: [
      'cold-pressed-yellow-mustard-oil-1l',
      'cold-pressed-yellow-mustard-oil-5l',
      'organic-toor-arhar-dal-1kg',
    ],
    href: '/store/category/oils/',
  },
];

/** Products with kitchen photos of the real printed pack. Anything else uses the store's picture. */
const photos = new Set([
  'maharashtra-khapli-atta-5kg',
  'maharashtra-khapli-atta-2kg',
  'organic-toor-arhar-dal-1kg',
  'organic-rajma-kidney-beans-1kg',
  'cold-pressed-yellow-mustard-oil-1l',
  'desi-khand-raw-cane-sugar-1kg',
  'masoor-malka-1kg',
  'masoor-dal-1kg',
  'organic-moong-dal-split-1kg',
  'organic-chana-dal-1kg',
  'organic-urad-dal-whole-black-1kg',
  'rajma-chitra-1kg',
  'rajma-red-small-jammu-1kg',
  'kala-chana-whole-1kg',
  'lobiya-1kg',
  'soyabean-whole-1kg',
  'green-dry-peas-1kg',
  'white-dry-peas-1kg',
  'urad-gota-1kg',
  'urad-mogar-1kg',
  'urad-chilka-1kg',
  'rajma-chitra-desi-small-1kg',
  'moong-whole-1kg',
  'moong-chilka-1kg',
  'masoor-whole-1kg',
]);

export const photoOf = (slug: string, fallback: string) =>
  photos.has(slug) ? `/media/home2/cards/${slug}.webp` : ours(fallback);

/** True when staff chose a main picture of their own, instead of the one the product started with. */
export const hasNewPicture = (slug: string, main: string | null | undefined) =>
  Boolean(main) && ours(main).split('?')[0] !== `/media/products/${slug}/pack.webp`;

/**
 * A product's card picture. Staff's own main picture wins. Without one, the kitchen photo of the
 * pack, else the given picture from the product.
 */
export const cardPhoto = (
  p: Pick<StorefrontProduct, 'slug' | 'primary_image'>,
  fallback: string | undefined = p.primary_image,
) => (hasNewPicture(p.slug, p.primary_image) ? ours(p.primary_image) : photoOf(p.slug, fallback ?? ''));

/** Our own product pictures arrive with the live address in front. Read them from this site. */
export const ours = (src: string | null | undefined) =>
  (src ?? '').replace(/^https:\/\/(www\.)?organikaly\.com(?=\/media\/)/, '');

/** The short kitchen names used on cards. The product page keeps the full name. */
const shortNames: Record<string, string> = {
  'maharashtra-khapli-atta-2kg': 'Khapli atta',
  'maharashtra-khapli-atta-5kg': 'Khapli atta',
  'organic-toor-arhar-dal-1kg': 'Toor dal',
  'organic-rajma-kidney-beans-1kg': 'Rajma red',
  'organic-moong-dal-split-1kg': 'Moong dal',
  'organic-chana-dal-1kg': 'Chana dal',
  'organic-urad-dal-whole-black-1kg': 'Urad whole',
  'masoor-malka-1kg': 'Masoor malka',
  'rajma-chitra-1kg': 'Rajma chitra',
  'moong-whole-1kg': 'Moong whole',
  'kala-chana-whole-1kg': 'Kala chana',
  'lobiya-1kg': 'Lobiya',
  'rajma-red-small-jammu-1kg': 'Jammu rajma',
  'green-dry-peas-1kg': 'Green peas',
  'organic-jaggery-gur-1kg': 'Jaggery',
  'desi-khand-raw-cane-sugar-1kg': 'Desi khand',
  'cold-pressed-yellow-mustard-oil-1l': 'Mustard oil',
  'cold-pressed-yellow-mustard-oil-5l': 'Mustard oil',
  'soyabean-whole-1kg': 'Soyabean',
  'white-dry-peas-1kg': 'White peas',
  'urad-gota-1kg': 'Urad gota',
  'urad-mogar-1kg': 'Urad mogar',
  'urad-chilka-1kg': 'Urad chilka',
  'rajma-chitra-desi-small-1kg': 'Rajma chitra, small',
  'moong-chilka-1kg': 'Moong chilka',
  'masoor-whole-1kg': 'Masoor whole',
  'masoor-dal-1kg': 'Masoor dal',
  'stone-ground-whole-wheat-atta-5kg': 'Whole wheat atta',
  'organic-coriander-dhania-powder-200g': 'Dhania powder',
  'organic-red-chilli-lal-mirch-powder-200g': 'Lal mirch powder',
  'organic-turmeric-haldi-powder-200g': 'Haldi powder',
  'lemon-pickle-nimbu-ka-achaar-400g': 'Nimbu achaar',
  'mango-pickle-aam-ka-achaar-500g': 'Aam achaar',
  'raw-forest-honey-500g': 'Forest honey',
  'a2-desi-cow-ghee-bilona-500ml': 'A2 cow ghee',
  'cold-pressed-virgin-coconut-oil-500ml': 'Coconut oil',
  'cold-pressed-sesame-til-oil-1l': 'Til oil',
  'cold-pressed-groundnut-mungfali-oil-1l': 'Groundnut oil',
  'roasted-makhana-mint-70g': 'Mint makhana',
  'roasted-makhana-peri-peri-70g': 'Peri peri makhana',
  'roasted-makhana-cream-onion-70g': 'Cream & onion makhana',
};

/** Short name when we have one, else the store's name without the pack size at its end. */
export const nameOf = (p: Pick<StorefrontProduct, 'slug' | 'name' | 'short_name'>) =>
  p.short_name ||
  shortNames[p.slug] || p.name.replace(/\s+\d+(\.\d+)?\s?(kg|g|ml|l)$/i, '');

/** What can be bought today comes first; otherwise the store's own order is kept. */
export const stockFirst = <T extends { in_stock: boolean }>(items: T[]): T[] => [
  ...items.filter((p) => p.in_stock),
  ...items.filter((p) => !p.in_stock),
];

type Look = { art: string; panel: string };

/** Each department's drawing and panel colour, the same everywhere it appears. */
const looks: Record<string, Look> = {
  Pulses: { art: '/media/home2/cat/cat-pulses.webp', panel: 'bg-market-pista' },
  'Grains & Flours': { art: '/media/home2/cat/cat-grains-flours.webp', panel: 'bg-market-wheat' },
  Oils: { art: '/media/home2/cat/cat-oils.webp', panel: 'bg-market-haldi' },
  Sweeteners: { art: '/media/home2/cat/cat-sweeteners.webp', panel: 'bg-market-geru' },
  'Ghee & Honey': { art: '/media/home2/cat/cat-ghee-honey.webp', panel: 'bg-market-maida' },
  'Spices & Masala': { art: '/media/home2/cat/cat-spices-masala.webp', panel: 'bg-market-geru' },
  'Pickles & Preserves': {
    art: '/media/home2/cat/cat-pickles-preserves.webp',
    panel: 'bg-market-pista',
  },
  Snacks: { art: '/media/home2/cat/cat-snacks.webp', panel: 'bg-market-maida' },
};

export const lookOf = (key: string): Look =>
  looks[key] ?? { art: '/media/home2/cat/cat-pulses.webp', panel: 'bg-market-wheat' };
