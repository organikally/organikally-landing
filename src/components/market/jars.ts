/** The snack jars on the painted stall, cut out of their own product photos. */
export type Jar = { slug: string; name: [string, string] };

const jars: Jar[] = [
  { slug: 'roasted-makhana-mint-70g', name: ['Mint', 'makhana'] },
  { slug: 'beetroot-chips-150g', name: ['Beetroot', 'chips'] },
  { slug: 'roasted-makhana-peri-peri-70g', name: ['Peri peri', 'makhana'] },
  { slug: 'multi-millets-chips-150g', name: ['Multi millets', 'chips'] },
  { slug: 'roasted-makhana-cream-onion-70g', name: ['Cream & onion', 'makhana'] },
  { slug: 'mix-veg-chips-150g', name: ['Mix veg', 'chips'] },
  { slug: 'broccoli-chips-150g', name: ['Broccoli', 'chips'] },
];

// The broccoli label is being corrected, so that jar waits until it is on sale.
const hidden = new Set(['broccoli-chips-150g']);

/** Jars on sale come first. The others stay on the stall and say "Soon". */
export function stallJars(onSale: (slug: string) => boolean): Jar[] {
  return [
    ...jars.filter((j) => onSale(j.slug)),
    ...jars.filter((j) => !onSale(j.slug) && !hidden.has(j.slug)),
  ];
}
