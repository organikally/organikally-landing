// Waiting for a Club payment to be confirmed: when it starts, when it is over, and how often
// to ask. Pure, so the money rules are unit-tested. The page that uses it is ClubGate.
import type { MembershipView } from './types';

export type ClubWait = {
  since: number;
  /** Paid on this page: believed until then, even while the server has not heard of it. */
  trustUntil: number;
  /** The membership that was running before the payment, to tell a renewal from the old year. */
  had: string | null;
};

const TRUST_MS = 30 * 60_000;
const SOON_MS = 3 * 60_000;

/** The running membership, or null for someone who is not a member now. */
export function runningId(view: MembershipView | null): string | null {
  return (view?.is_member && view.membership?.id) || null;
}

/** The payment window has just said "paid". */
export function paidHere(view: MembershipView | null, now: number): ClubWait {
  return { since: now, trustUntil: now + TRUST_MS, had: runningId(view) };
}

/** Still waiting after this answer from the server? */
export function nextWait(wait: ClubWait | null, view: MembershipView, now: number): ClubWait | null {
  if (view.pending_purchase) return wait ?? { since: now, trustUntil: now, had: runningId(view) };
  if (!wait || now >= wait.trustUntil) return null;
  const running = runningId(view);
  return running && running !== wait.had ? null : wait;
}

/** Every 10 seconds at first, every 30 after three minutes; null when nothing is awaited. */
export function clubRefreshMs(wait: ClubWait | null, now: number): number | null {
  if (!wait) return null;
  return now - wait.since < SOON_MS ? 10_000 : 30_000;
}
