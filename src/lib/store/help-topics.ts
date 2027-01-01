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

/** Every kind a signed-in customer can file under, in the order shown. */
export const TICKET_TOPICS = [
  ...HELP_TOPICS.slice(0, 4),
  { key: 'return_refund', label: 'Return or refund', art: 'step-money' },
  ...HELP_TOPICS.slice(4),
] as const;

/** Common questions: one tap writes the subject line. */
export const SUBJECT_IDEAS: Record<string, string[]> = {
  order: ['Change my order', 'Cancel my order', 'Something is missing'],
  delivery: ['Where is my parcel?', 'Change the delivery time', 'It says delivered, but I do not have it'],
  payment: ['Money taken, but no order', 'I was charged twice', 'I need my invoice'],
  product: ['A question about an ingredient', 'Taste or quality', 'When is it back in stock?'],
  return_refund: ['Where is my refund?', 'I want a pack replaced'],
  account: ['Change my email or phone', 'Delete my account'],
};
