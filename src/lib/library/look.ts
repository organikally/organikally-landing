// Each guide topic's drawing, panel colour and shop department, so a topic looks the same
// on the guides page, on its own page and in the journal.

type TopicLook = { art: string; panel: string; category: string };

const cat = (name: string) => `/media/home2/cat/${name}.webp`;

const looks: Record<string, TopicLook> = {
  'mustard-oil': { art: cat('cat-oils'), panel: 'bg-market-haldi', category: 'Oils' },
  atta: { art: cat('cat-grains-flours'), panel: 'bg-market-wheat', category: 'Grains & Flours' },
  makhana: { art: cat('topic-makhana'), panel: 'bg-market-maida', category: 'Snacks' },
  'veg-chips': { art: cat('topic-chips'), panel: 'bg-market-geru', category: 'Snacks' },
  dals: { art: cat('cat-pulses'), panel: 'bg-market-pista', category: 'Pulses' },
  sweeteners: { art: cat('cat-sweeteners'), panel: 'bg-market-geru', category: 'Sweeteners' },
  'ghee-honey': { art: cat('cat-ghee-honey'), panel: 'bg-market-maida', category: 'Ghee & Honey' },
  pickles: { art: cat('cat-pickles-preserves'), panel: 'bg-market-pista', category: 'Pickles & Preserves' },
  spices: { art: cat('cat-spices-masala'), panel: 'bg-market-geru', category: 'Spices & Masala' },
  'other-oils': { art: cat('topic-other-oils'), panel: 'bg-market-wheat', category: 'Oils' },
};

export const topicLook = (slug: string): TopicLook => looks[slug] ?? looks['mustard-oil']!;
