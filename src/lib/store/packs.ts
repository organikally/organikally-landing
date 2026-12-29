// Products whose old "pack" picture shows a plain pouch, jar or bottle with a blank label. That is
// not what a customer would get, so the food is shown instead.
//
// Pure on purpose: it runs under node:test.

/**
 * Taken off sale on 30 December 2026: not on the founder's product list. Guides must not send
 * readers to them. When one comes back with a real pack picture, take it off this list.
 */
export const offSale = new Set([
  'a2-desi-cow-ghee-bilona-500ml',
  'raw-forest-honey-500g',
  'lemon-pickle-nimbu-ka-achaar-400g',
  'mango-pickle-aam-ka-achaar-500g',
  'organic-turmeric-haldi-powder-200g',
  'organic-coriander-dhania-powder-200g',
  'organic-red-chilli-lal-mirch-powder-200g',
  'stone-ground-whole-wheat-atta-5kg',
  'cold-pressed-groundnut-mungfali-oil-1l',
  'cold-pressed-sesame-til-oil-1l',
  'cold-pressed-virgin-coconut-oil-500ml',
  'cold-pressed-yellow-mustard-oil-5l',
]);

/** On sale, but still waiting for a picture of its real pack. */
const noPackPicture = new Set(['organic-jaggery-gur-1kg']);

export const hasRealPack = (slug: string) => !offSale.has(slug) && !noPackPicture.has(slug);

/** The picture that stands for a product: its real pack, else the food itself. */
export const mainShot = (slug: string) =>
  `/media/products/${slug}/${hasRealPack(slug) ? 'pack' : 'ingredient'}.webp`;
