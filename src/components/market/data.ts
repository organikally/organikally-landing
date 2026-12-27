// Content for homepage version 2, the shop-style page.

export type Banner = {
  key: string;
  image: string;
  width: number;
  height: number;
  /** The banner's own plain left side, so the words can sit on it on phones too. */
  ground: string;
  alt: string;
  title: string;
  body: string;
  cta: { label: string; href: string };
};

export const banners: Banner[] = [
  {
    key: 'range',
    image: '/media/home2/banner-range.webp',
    width: 1914,
    height: 822,
    ground: '#E9DCCB',
    alt: 'Khapli atta, toor dal, rajma, masoor malka, desi khand and mustard oil on a carved wooden table',
    title: 'Poori rasoi, ek hi jagah.',
    body: 'Dals, atta, cold-pressed oil, gur and khand.',
    cta: { label: 'Shop everything', href: '/store/' },
  },
  {
    key: 'sankranti',
    image: '/media/home2/banner-sankranti.webp',
    width: 1817,
    height: 866,
    ground: '#A9D6FD',
    alt: 'Khichdi, til laddoos and jaggery on a rooftop with kites flying',
    title: 'Sankranti ki khichdi.',
    body: 'Urad, moong and gur for the harvest table.',
    cta: { label: 'Shop dals', href: '/store/category/pulses/' },
  },
  {
    key: 'khapli',
    image: '/media/home2/banner-khapli.webp',
    width: 1903,
    height: 826,
    ground: '#E6CBA6',
    alt: 'A puffed khapli roti on a tawa beside a bag of Maharashtra khapli atta',
    title: 'Phooli hui khapli roti.',
    body: 'Stone-ground khapli atta, in 2 kg and 5 kg.',
    cta: { label: 'See khapli atta', href: '/store/maharashtra-khapli-atta-5kg/' },
  },
];

/** Shelf order. Slugs the store does not list drop out by themselves. */
export const starters = [
  'organic-toor-arhar-dal-1kg',
  'maharashtra-khapli-atta-5kg',
  'cold-pressed-yellow-mustard-oil-1l',
  'organic-rajma-kidney-beans-1kg',
  'desi-khand-raw-cane-sugar-1kg',
  'organic-moong-dal-split-1kg',
];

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
    slugs: ['organic-toor-arhar-dal-1kg', 'organic-moong-dal-split-1kg', 'organic-chana-dal-1kg', 'masoor-malka-1kg', 'masoor-dal-1kg'],
    href: '/store/category/pulses/',
  },
  {
    key: 'rajma',
    label: 'Rajma',
    image: '/media/home2/meal-rajma.webp',
    slugs: ['organic-rajma-kidney-beans-1kg', 'rajma-chitra-1kg', 'rajma-red-small-jammu-1kg', 'lobiya-1kg', 'kala-chana-whole-1kg'],
    href: '/store/category/pulses/',
  },
  {
    key: 'roti',
    label: 'Roti',
    image: '/media/home2/meal-roti.webp',
    slugs: ['maharashtra-khapli-atta-5kg', 'maharashtra-khapli-atta-2kg', 'organic-jaggery-gur-1kg'],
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
    slugs: ['cold-pressed-yellow-mustard-oil-1l', 'cold-pressed-yellow-mustard-oil-5l', 'organic-toor-arhar-dal-1kg'],
    href: '/store/category/oils/',
  },
];

export const proofs = [
  { image: '/media/home2/proof-1.webp', big: 'Patthar', small: 'se pisa khapli atta', href: '/store/maharashtra-khapli-atta-5kg/' },
  { image: '/media/home2/proof-2.webp', big: 'No heat', small: 'in the kachi ghani', href: '/process/' },
  { image: '/media/home2/proof-3.webp', big: 'No sulphur', small: 'in the gur', href: '/store/organic-jaggery-gur-1kg/' },
  { image: '/media/home2/proof-4.webp', big: 'Unpolished', small: 'toor dal', href: '/store/organic-toor-arhar-dal-1kg/' },
];

/** Product photos with the one-L name on the pack. Anything else uses the store's picture. */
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
]);

export const photoOf = (slug: string, fallback: string) =>
  photos.has(slug) ? `/media/home2/cards/${slug}.webp` : fallback;
