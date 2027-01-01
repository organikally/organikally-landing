// How far a return or replacement has got, in the words shown on its card. Pure, so it is
// unit-tested.
import type { ReturnKind, ReturnStatus } from './types';

export type ReturnStep = { label: string; done: boolean; now: boolean };

/** Four steps from asking to the money or the new pack; null once it will go no further. */
export function returnSteps(kind: ReturnKind, status: ReturnStatus): ReturnStep[] | null {
  if (status === 'rejected' || status === 'cancelled') return null;
  const end = kind === 'replacement' ? 'Replaced' : 'Refunded';
  const labels = ['Sent', status === 'requested' ? 'Checking' : 'Approved', 'Received', end];
  // How many steps are behind us. The one after them is being worked on.
  const done = { requested: 1, approved: 2, received: 3, refunded: 4, replaced: 4 }[status] ?? 1;
  return labels.map((label, i) => ({ label, done: i < done, now: i === done }));
}

/** "Refund for Organic Toor Dal 1kg", "Replacement for Rajma and 1 more". */
export function returnHeadline(item: { kind: ReturnKind; lines: { name: string }[] }): string {
  const what = item.kind === 'replacement' ? 'Replacement' : 'Refund';
  const [first, ...rest] = item.lines;
  if (!first) return what;
  return `${what} for ${first.name}${rest.length ? ` and ${rest.length} more` : ''}`;
}
