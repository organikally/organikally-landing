export const TICKET_STEPS = ['About', 'Order', 'Message'] as const;

/** Skip what the shopper already told us by tapping a topic or coming from an order. */
export function ticketStartStep(presetOrder: string | undefined, presetCategory: string | undefined) {
  if (presetOrder) return 2;
  return presetCategory ? 1 : 0;
}

/** Why this step cannot be left yet, in one sentence, or null. */
export function ticketProblem(step: number, d: { category: string; subject: string; body: string }): string | null {
  if (step === 0) return d.category ? null : 'Pick the closest one.';
  if (step === 1) return null;
  if (!d.subject.trim()) return 'Give your request a short subject.';
  return d.body.trim() ? null : 'Write your message first.';
}
