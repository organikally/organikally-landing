export type Topic = {
  slug: string;
  name: string;
  title: string;
  description: string;
  intro: string;
  /** store product that leads this topic */
  product: string;
};

export type ShelfProduct = { slug: string; name: string; image: string; line: string; soon?: boolean };

const shot = (slug: string) => `/media/products/${slug}/pack.webp`;
const item = (slug: string, name: string, line: string): ShelfProduct => ({
  slug,
  name,
  line,
  image: shot(slug),
});

/** Products the library points to. Edit names, images and copy here. */
export const shelf: Record<string, ShelfProduct> = {
  mustard: item(
    'cold-pressed-yellow-mustard-oil-1l',
    'Cold-Pressed Yellow Mustard Oil',
    'Pressed slowly from yellow mustard seed, with its pungency left in. 1 L and 5 L.',
  ),
  atta: item(
    'stone-ground-whole-wheat-atta-5kg',
    'Stone-Ground Whole Wheat Atta',
    'Chakki-fresh, whole-grain atta for everyday rotis. 5 kg.',
  ),
  dals: item('organic-toor-arhar-dal-1kg', 'Toor (Arhar) Dal', 'The everyday dal, in a 1 kg pack.'),
  sweeteners: item('desi-khand-raw-cane-sugar-1kg', 'Desi Khand', 'Raw cane sugar in a 1 kg pack.'),
  'ghee-honey': item('a2-desi-cow-ghee-bilona-500ml', 'A2 Desi Cow Ghee', 'Bilona method ghee, 500 ml.'),
  pickles: item('mango-pickle-aam-ka-achaar-500g', 'Mango Pickle', 'Aam ka achaar, 500 g.'),
  spices: item('organic-turmeric-haldi-powder-200g', 'Turmeric (Haldi) Powder', 'Ground haldi, 200 g.'),
  'other-oils': item(
    'cold-pressed-groundnut-mungfali-oil-1l',
    'Cold-Pressed Groundnut Oil',
    'Mungfali oil, 1 L.',
  ),
  makhana: {
    slug: 'coming-soon-roasted-makhana',
    name: 'Makhana',
    line: 'Plain and flavoured makhana are coming to our shelf.',
    image: '/media/upcoming/makhana.svg',
    soon: true,
  },
  'veg-chips': {
    slug: 'coming-soon-beetroot-chips',
    name: 'Beetroot and Vegetable Chips',
    line: 'Beetroot chips and more are coming to our shelf.',
    image: '/media/upcoming/veg-chips.svg',
    soon: true,
  },
};

export const topics: Topic[] = [
  {
    slug: 'mustard-oil',
    name: 'Mustard oil',
    title: 'Mustard oil: cooking, buying and recipes',
    description:
      'Sarson ka tel explained: how to choose it, cook with it, compare it with other oils, what research says, and recipes from across India.',
    intro:
      'Everything about sarson ka tel, from reading a label to smoking it before a tadka, with regional recipes and straight answers to the common questions.',
    product: 'mustard',
  },
  {
    slug: 'atta',
    name: 'Atta and wheat',
    title: 'Atta: soft rotis, buying guides and recipes',
    description:
      'Whole wheat atta explained: soft roti dough, storage, chakki milling, comparisons with maida and other flours, and many atta recipes.',
    intro:
      'How to knead, store and judge atta, how it compares with other flours, and what to cook with it beyond the daily roti.',
    product: 'atta',
  },
  {
    slug: 'makhana',
    name: 'Makhana',
    title: 'Makhana: roasting, flavours and recipes',
    description:
      'Phool makhana explained: nutrition, roasting methods, flavour mixes, buying and storage tips, and sweet and savoury recipes.',
    intro: 'Fox nuts from pond to snack bowl: how to roast them crisp, season them and cook with them.',
    product: 'makhana',
  },
  {
    slug: 'veg-chips',
    name: 'Beetroot and veg chips',
    title: 'Beetroot chips and vegetable chips',
    description:
      'How to make and choose beetroot and vegetable chips: oven, air fryer and pan methods, comparisons, nutrition and storage.',
    intro: 'Crisp vegetables without guesswork: methods that work, what changes when you fry or bake, and how to read a pack.',
    product: 'veg-chips',
  },
  {
    slug: 'dals',
    name: 'Dals and pulses',
    title: 'Dals and pulses: soaking, cooking, recipes',
    description:
      'Toor, moong, chana, urad and rajma: soaking and cooking times, polished and unpolished dal, nutrition and regional recipes.',
    intro: 'Soaking times, cooker whistles, regional dals and how to judge what you are buying.',
    product: 'dals',
  },
  {
    slug: 'sweeteners',
    name: 'Khand and jaggery',
    title: 'Khand and jaggery: guides and recipes',
    description:
      'Desi khand, gur and sugar compared: how they are made, how to cook with them, storage, and traditional sweet recipes.',
    intro: 'What separates khand, gur and white sugar, and how to use each in the kitchen.',
    product: 'sweeteners',
  },
  {
    slug: 'ghee-honey',
    name: 'Ghee and honey',
    title: 'A2 ghee and raw honey: guides',
    description:
      'Bilona A2 ghee and raw honey: how they are made, how to judge purity claims, storage, cooking and safety notes.',
    intro: 'How ghee and honey are made, what labels can and cannot tell you, and how to keep them well.',
    product: 'ghee-honey',
  },
  {
    slug: 'pickles',
    name: 'Pickles',
    title: 'Indian achar: recipes, storage and fixes',
    description:
      'Mango, lemon and mixed achar: mustard oil pickle recipes, sunning, storage, spoilage signs and regional styles.',
    intro: 'Achar that keeps: salt, sun, mustard oil and clean jars.',
    product: 'pickles',
  },
  {
    slug: 'spices',
    name: 'Spices',
    title: 'Haldi, mirch and dhania: guides',
    description:
      'Turmeric, red chilli and coriander powder: purity checks at home, storage, homemade blends and cooking tips.',
    intro: 'The three powders in every masala box: how to check, store and blend them.',
    product: 'spices',
  },
  {
    slug: 'other-oils',
    name: 'Other oils and pantry',
    title: 'Cold-pressed oils and an honest pantry',
    description:
      'Groundnut, sesame and coconut oils, organic labels in India, and how to plan a kitchen pantry.',
    intro: 'Cold-pressed groundnut, sesame and coconut oil, and how to read organic claims.',
    product: 'other-oils',
  },
];

export const getTopic = (slug: string) => topics.find((t) => t.slug === slug);
