// Central site config. Placeholder values are founder-supplied, see MANUAL_STEPS.md.

export const SITE_URL = 'https://organikaly.com';

// Empty number → a generic wa.me link with a prefilled message. Drop the real
// business number here (digits only, with country code, e.g. '919812345678').
const WHATSAPP_NUMBER = '';

export function whatsapp(message = "Hi Organikally, I'd like to order cold-pressed mustard oil."): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export const site = {
  name: 'Organikally',
  tagline: 'Pure · Natural · Trusted',
  description:
    'Cold-pressed organic yellow mustard oil, pulses and khand, made from organically grown seed, nothing refined out.',
  url: SITE_URL,
  // Placeholders, see MANUAL_STEPS.md
  fssaiLicence: '[FSSAI Lic. No., to be supplied]',
  // Real per-batch press date, printed on the pack. Kept empty so the "Proof"
  // section shows its honest neutral "Small-batch fresh" stamp rather than a
  // fabricated date; wire the true batch date here before launch (see MANUAL_STEPS).
  pressDate: '',
  email: 'hello@organikaly.com',
  whatsappConfigured: WHATSAPP_NUMBER.length > 0,
  social: {
    instagram: 'https://instagram.com/',
    facebook: 'https://facebook.com/',
    youtube: 'https://youtube.com/',
  },
} as const;

// The one menu, the same on every page of the site and the shop. Every link goes to a
// real page, never to a spot part-way down another one.
export const nav = [
  { label: 'Our story', href: '/about/' },
  { label: 'Recipes', href: '/recipes/' },
  { label: 'Journal', href: '/journal/' },
  { label: 'Organikally Club', href: '/store/membership/' },
] as const;

// Shop departments in the order of the product list. `key` is the category name in the
// store; a department the store does not list is left out of the menu.
export const departments = [
  { key: 'Pulses', label: 'Dals & pulses', thumb: 'organic-toor-arhar-dal-1kg' },
  { key: 'Grains & Flours', label: 'Atta & flours', thumb: 'maharashtra-khapli-atta-5kg' },
  { key: 'Oils', label: 'Cold-pressed oils', thumb: 'cold-pressed-yellow-mustard-oil-1l' },
  { key: 'Sweeteners', label: 'Gur & khand', thumb: 'desi-khand-raw-cane-sugar-1kg' },
  { key: 'Ghee & Honey', label: 'Ghee & honey', thumb: 'a2-desi-cow-ghee-bilona-500ml' },
  { key: 'Spices & Masala', label: 'Spices', thumb: 'organic-turmeric-haldi-powder-200g' },
  { key: 'Pickles & Preserves', label: 'Pickles', thumb: 'mango-pickle-aam-ka-achaar-500g' },
] as const;

// Footer link columns. Trailing slashes match `trailingSlash: true`. The Shop column is
// built from `departments`; legal links sit in the footer's bottom row.
export const footerNav = {
  help: [
    { label: 'Track an order', href: '/store/track/' },
    { label: 'Returns & support', href: '/store/support/' },
    { label: 'My account', href: '/store/account/' },
    { label: 'My orders', href: '/store/orders/' },
    { label: 'FAQs', href: '/faqs/' },
    { label: 'Contact us', href: '/contact/' },
  ],
  about: [
    { label: 'About us', href: '/about/' },
    { label: 'Vision & mission', href: '/vision/' },
    { label: 'How it is made', href: '/process/' },
    { label: 'The farmer’s year', href: '/farmers/' },
    { label: 'Check a product', href: '/product-authentication/' },
    { label: 'News & media', href: '/news/' },
    { label: 'Careers', href: '/careers/' },
  ],
  more: [
    { label: 'Organikally Club', href: '/store/membership/' },
    { label: 'Recipes', href: '/recipes/' },
    { label: 'Journal', href: '/journal/' },
    { label: 'Kitchen guides', href: '/topics/' },
    { label: 'Pricing calculator', href: '/pricing-calculator/' },
    { label: 'Wholesale', href: '/wholesale/' },
    { label: 'Download the app', href: '/download/' },
  ],
} as const;
