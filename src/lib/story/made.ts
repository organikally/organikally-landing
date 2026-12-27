// The four tools behind our food: what each page says, and what it sends people to next.

export type Tool = 'chakki' | 'ghani' | 'kadhai' | 'soop';

export type Made = {
  id: Tool;
  /** The name on the painted sign. */
  sign: string;
  tool: string;
  makes: string;
  title: string;
  lead: string;
  seo: { title: string; description: string };
  picture: { width: number; height: number; alt: string };
  panel: string;
  steps: { art: string; name: string; note: string }[];
  show: { title: string; text: string };
  checks: { dekho: string; soongho: string; chhuo: string };
  keep: string;
  packs: string[];
  /** Two recipes, by the last part of their address. */
  cook: string[];
  more: { href: string; label: string };
};

export const made: Made[] = [
  {
    id: 'chakki',
    sign: 'Patthar',
    tool: 'Chakki',
    makes: 'atta',
    title: 'Patthar se pisa.',
    lead: 'Two heavy stones, one turning on the other. The whole grain goes in, and the whole grain comes out as atta.',
    seo: {
      title: 'Chakki Atta: How Stone-Ground Khapli Flour Is Made',
      description:
        'How a stone chakki grinds khapli wheat with its bran, how that differs from maida, and three checks for whole atta you can do at home.',
    },
    picture: { width: 480, height: 520, alt: 'Painting of a woman turning a stone chakki, with fresh atta in a heap in front' },
    panel: 'bg-market-wheat',
    steps: [
      { art: 'atta-1', name: 'Grain', note: 'Khapli, an old wheat that grows in a tight husk.' },
      { art: 'atta-2', name: 'Clean', note: 'Husk, dust and small stones come off.' },
      { art: 'atta-3', name: 'Grind', note: 'Slowly, between two stones.' },
      { art: 'atta-4', name: 'Keep', note: 'The brown bran stays in the atta.' },
    ],
    show: {
      title: 'What stays in your roti',
      text: 'A grain has three parts. Chakki atta keeps all of them. Maida keeps only the white middle.',
    },
    checks: {
      dekho: 'Rub a pinch on white paper. The brown specks are bran. Maida has none.',
      soongho: 'Fresh atta smells of grain. A sharp smell, like old oil, means it has been lying too long.',
      chhuo: 'It feels a little coarse between two fingers. Maida feels like talcum powder.',
    },
    keep: 'Bran carries a little oil, so whole atta gets old sooner than maida. Buy what you will finish, and keep it in a closed tin.',
    packs: ['maharashtra-khapli-atta-2kg', 'maharashtra-khapli-atta-5kg'],
    cook: ['soft-roti-recipe-chakki-atta', 'aloo-paratha-recipe-atta'],
    more: { href: '/store/category/grains-flours/', label: 'All atta' },
  },
  {
    id: 'ghani',
    sign: 'No heat',
    tool: 'Ghani',
    makes: 'oil',
    title: 'No heat, only weight.',
    lead: 'A heavy wooden pestle turns in a tub of mustard seed. Weight presses the oil out, a little at a time.',
    seo: {
      title: 'Kachi Ghani: How Cold-Pressed Mustard Oil Is Made',
      description:
        'How a wooden ghani presses mustard oil without added heat, what refining takes out, and three checks for real mustard oil at home.',
    },
    picture: { width: 549, height: 520, alt: 'Painting of a man pushing the beam of a wooden ghani while golden oil runs into a brass pot' },
    panel: 'bg-market-haldi',
    steps: [
      { art: 'oil-1', name: 'Clean', note: 'Stones and dust are sieved out.' },
      { art: 'oil-2', name: 'Press', note: 'No heat is added, no chemicals.' },
      { art: 'oil-3', name: 'Rest', note: 'The oil settles and is strained.' },
      { art: 'oil-4', name: 'Fill', note: 'Never bleached, never deodorised.' },
    ],
    show: { title: 'Press a litre yourself', text: 'Drag the bullock round and watch the seed turn into oil.' },
    checks: {
      dekho: 'Deep gold, not pale. A little settling at the bottom of the bottle is normal.',
      soongho: 'It goes straight up your nose. Refined oil hardly smells of anything.',
      chhuo: 'Rub a drop into your palm. The smell should still be there a while later.',
    },
    keep: 'Heat the oil until it just begins to smoke, turn the flame down, then add your tadka. The sharpness turns mellow.',
    packs: ['cold-pressed-yellow-mustard-oil-1l', 'cold-pressed-yellow-mustard-oil-5l'],
    cook: ['aloo-sabzi-mustard-oil', 'aam-ka-achar-recipe-mustard-oil'],
    more: { href: '/store/category/oils/', label: 'All oils' },
  },
  {
    id: 'kadhai',
    sign: 'No sulphur',
    tool: 'Kadhai',
    makes: 'gur',
    title: 'Boiled, never bleached.',
    lead: 'Gur is sugarcane juice with the water boiled off in an open pan. It browns by itself, and we leave it brown.',
    seo: {
      title: 'Gur Without Sulphur: How Jaggery Is Made in an Open Pan',
      description:
        'How sugarcane juice becomes gur in an open kadhai, why some gur is very pale, and three checks for good jaggery at home.',
    },
    picture: { width: 515, height: 560, alt: 'Painting of a man stirring cane juice in an open iron kadhai over a wood fire' },
    panel: 'bg-market-geru',
    steps: [
      { art: 'gur-1', name: 'Cane', note: 'Cut in the winter months.' },
      { art: 'gur-2', name: 'Juice', note: 'Rollers crush it out.' },
      { art: 'gur-3', name: 'Boil', note: 'In an open pan, no sulphur.' },
      { art: 'gur-4', name: 'Set', note: 'Poured, cooled and broken.' },
    ],
    show: {
      title: 'Pale is not cleaner',
      text: 'Some makers bleach gur because a pale block looks cleaner on the shelf. Colour is a hint, not proof, so read the packet too.',
    },
    checks: {
      dekho: 'Look for brown that is a little uneven. Very pale, very even gur may have been bleached.',
      soongho: 'It smells of cooked cane juice, warm and a little smoky.',
      chhuo: 'Break a piece. It snaps first, then crumbles and sticks to your fingers a little.',
    },
    keep: 'Gur pulls water from the air, most of all in the monsoon. Keep it in a dry, closed box.',
    packs: ['organic-jaggery-gur-1kg', 'desi-khand-raw-cane-sugar-1kg'],
    cook: ['sweet-paratha-recipe-gur', 'atta-halwa-ghee-gur'],
    more: { href: '/store/category/sweeteners/', label: 'Gur and khand' },
  },
  {
    id: 'soop',
    sign: 'Unpolished',
    tool: 'Soop',
    makes: 'dal',
    title: 'Cleaned, never shined.',
    lead: 'A soop is a bamboo tray. Toss the dal in it and the wind takes the dust away. That is all the cleaning it needs.',
    seo: {
      title: 'Unpolished Dal: How It Is Cleaned, and Why It Looks Dull',
      description:
        'How dal is cleaned and split without polishing, why polished dal shines, and three checks for unpolished dal you can do at home.',
    },
    picture: { width: 529, height: 574, alt: 'Painting of a woman tossing yellow dal in a bamboo soop' },
    panel: 'bg-market-pista',
    steps: [
      { art: 'dal-1', name: 'Pod', note: 'Dried on the plant.' },
      { art: 'dal-2', name: 'Clean', note: 'Winnowed, then sorted.' },
      { art: 'dal-3', name: 'Split', note: 'The husk comes off.' },
      { art: 'dal-4', name: 'Stop', note: 'No polish, no oil coating.' },
    ],
    show: {
      title: 'Dull is the honest one',
      text: 'Polishing rubs dal with water, oil or powder until it gleams. It looks better in the packet and does nothing for the taste.',
    },
    checks: {
      dekho: 'Hold a handful to the light. Unpolished dal is dull, and no two grains match exactly.',
      soongho: 'It smells faintly of earth and dry grain, never of oil.',
      chhuo: 'Rub a few grains in your palm. They feel dry and a little rough, not slippery.',
    },
    keep: 'Wash it twice and soak it for half an hour. It cooks softer and sooner.',
    packs: ['organic-toor-arhar-dal-1kg', 'organic-moong-dal-split-1kg'],
    cook: ['yellow-tadka-dal', 'rajma-without-onion-garlic'],
    more: { href: '/store/category/pulses/', label: 'All dals' },
  },
];

export const madeHref = (id: Tool) => `/process/${id}/`;
