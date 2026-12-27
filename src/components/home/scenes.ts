// The homepage tells one day in one kitchen. Each scene owns a light, the food that is on
// the counter then, and the products it is made with.

export type Scene = {
  id: string;
  /** Hour the scene starts, on a 24-hour clock. The first screen uses it for "right now". */
  from: number;
  hindi: string;
  english: string;
  art: string;
  title: string;
  body: string;
  products: string[];
  recipe: { slug: string; label: string };
  shop: { label: string; href: string };
  /** The wall is dark in this light, so the words are set in cream. */
  dark?: boolean;
};

export const scenes: Scene[] = [
  {
    id: 'morning',
    from: 4,
    hindi: 'सुबह',
    english: 'Morning',
    art: 'morning',
    title: 'Khapli for the morning roti.',
    body: 'An old wheat, stone-ground on a chakki. The dough is softer than regular atta, so knead it gently and let it rest before you roll.',
    products: ['maharashtra-khapli-atta-2kg', 'maharashtra-khapli-atta-5kg'],
    recipe: { slug: 'atta-halwa-ghee-gur', label: 'Atta halwa with ghee and gur' },
    shop: { label: 'All atta and flours', href: '/store/category/grains-flours/' },
  },
  {
    id: 'noon',
    from: 11,
    hindi: 'दोपहर',
    english: 'Noon',
    art: 'noon',
    title: 'A different dal every day.',
    body: 'Toor, moong, masoor, urad, chana and four kinds of rajma. Pick the one you grew up on, then try the one next to it.',
    products: ['organic-toor-arhar-dal-1kg', 'organic-rajma-kidney-beans-1kg'],
    recipe: { slug: 'yellow-tadka-dal', label: 'Yellow tadka dal' },
    shop: { label: 'All dals and rajma', href: '/store/category/pulses/' },
  },
  {
    id: 'evening',
    from: 16,
    hindi: 'शाम',
    english: 'Evening',
    art: 'evening',
    title: 'Gur for the evening chai.',
    body: 'Jaggery boiled over a wood fire and set without sulphur, and khand for everything else that needs sweetening. Makhana and vegetable chips join the tray soon.',
    products: ['organic-jaggery-gur-1kg', 'desi-khand-raw-cane-sugar-1kg'],
    recipe: { slug: 'haldi-doodh-gur', label: 'Haldi doodh with gur' },
    shop: { label: 'All gur and khand', href: '/store/category/sweeteners/' },
  },
  {
    id: 'night',
    from: 19,
    hindi: 'रात',
    english: 'Night',
    art: 'night',
    title: 'And then, the tadka.',
    body: 'Yellow mustard seed, pressed slowly in a kachi ghani and left unrefined, so the kitchen still smells of sarson when it hits the heat.',
    products: ['cold-pressed-yellow-mustard-oil-1l', 'cold-pressed-yellow-mustard-oil-5l'],
    recipe: { slug: 'aloo-sabzi-mustard-oil', label: 'Aloo sabzi in mustard oil' },
    shop: { label: 'All cold-pressed oils', href: '/store/category/oils/' },
    dark: true,
  },
];

/** The scene the visitor's own clock is in. Before 4 am it is still last night. */
export function sceneAt(hour: number): number {
  let at = scenes.length - 1;
  scenes.forEach((s, i) => {
    if (hour >= s.from) at = i;
  });
  return at;
}

/** Products that stand on the shelf, by the cut-out pictures in /media/home/shelf/. */
export const shelfRows = [
  {
    id: 'dals',
    label: 'Dals & rajma',
    href: '/store/category/pulses/',
    slugs: [
      'organic-toor-arhar-dal-1kg',
      'organic-rajma-kidney-beans-1kg',
      'organic-moong-dal-split-1kg',
      'organic-chana-dal-1kg',
      'organic-urad-dal-whole-black-1kg',
      'masoor-malka-1kg',
      'rajma-chitra-1kg',
      'moong-whole-1kg',
      'kala-chana-whole-1kg',
      'lobiya-1kg',
      'rajma-red-small-jammu-1kg',
      'green-dry-peas-1kg',
    ],
    soon: [] as { image: string; name: string }[],
  },
  {
    id: 'staples',
    label: 'Atta, oil, gur & khand',
    href: '/store/',
    slugs: [
      'cold-pressed-yellow-mustard-oil-1l',
      'maharashtra-khapli-atta-5kg',
      'organic-jaggery-gur-1kg',
      'desi-khand-raw-cane-sugar-1kg',
      'maharashtra-khapli-atta-2kg',
    ],
    soon: [
      { image: 'roasted-makhana-mint-70g', name: 'Roasted makhana' },
      { image: 'beetroot-chips-150g', name: 'Beetroot chips' },
    ],
  },
];

/** Short names for price tags; the store's full names carry the weight and the Hindi name. */
export const shortNames: Record<string, string> = {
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
};
