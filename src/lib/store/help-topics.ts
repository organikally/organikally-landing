/** The things people write to us about, each with its painting. Keys are request categories. */
export const HELP_TOPICS = [
  { key: 'order', label: 'My order', art: 'help-order' },
  { key: 'delivery', label: 'Delivery', art: 'help-delivery' },
  { key: 'payment', label: 'Payment', art: 'help-payment' },
  { key: 'product', label: 'A product', art: 'help-product' },
  { key: 'account', label: 'My account', art: 'help-account' },
  { key: 'other', label: 'Something else', art: 'help-postbox' },
] as const;

/** The painting for a request, whatever it was filed under. */
export function topicArt(category: string): string {
  if (category === 'return_refund') return 'step-money';
  return HELP_TOPICS.find((t) => t.key === category)?.art ?? 'help-postbox';
}
