// Using Organikally Coins at checkout. The server decides how many coins can be used and what
// the order costs (POST /store/checkout/preview); this file only turns what the shopper typed
// into a whole number and words the result. Pure on purpose: no imports.

import { rupees } from './policy-values.ts';

/** The coins asked for: a whole number from 0 up to `max`. Anything unreadable is 0. */
export function clampCoins(raw: string | number, max: number): number {
  if (typeof raw === 'string' && /^\s*-/.test(raw)) return 0; // a minus sign is not "5"
  const n = typeof raw === 'number' ? raw : Number(String(raw).replace(/[^\d]/g, ''));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(Math.trunc(n), Math.max(0, Math.trunc(max)));
}

/** Older servers have no price check: it answers 404 or 405 there. */
export function previewUnsupported(status: number): boolean {
  return status === 404 || status === 405;
}

/**
 * Said to the shopper when the server used a different number of coins than they asked for
 * (their balance moved, or the per-order cap applied). Null when nothing differs or the
 * server did not report it (the older server).
 */
export function coinsAdjustedMessage(
  requested: number | undefined,
  applied: number | undefined,
  totalPaise: number,
): string | null {
  if (requested == null || applied == null || requested === applied) return null;
  const used = applied === 0 ? 'no coins' : `${applied} ${applied === 1 ? 'coin' : 'coins'}`;
  return `We could use ${used}, not the ${requested} you chose, because your balance or the limit for this order changed. ${
    totalPaise > 0 ? `The amount to pay is ${rupees(totalPaise)}.` : 'Nothing is left to pay.'
  }`;
}
