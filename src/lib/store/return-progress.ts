// How far a return or replacement has got, in the words shown on its card. Pure, so it is
// unit-tested.
import type { ReturnKind, ReturnStatus, ReturnView } from './types';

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

export type ReturnHero = { art: string; title: string; text: string };

/** The one answer at the top of a request: what is happening to it now. */
export function returnHero(
  ret: Pick<ReturnView, 'kind' | 'status' | 'refunded_paise' | 'refund_pending_paise' | 'rejection_reason'>,
  money: (paise: number) => string,
): ReturnHero {
  const coming = ret.kind === 'replacement' ? 'reason-fresh' : 'step-money';
  if (ret.status === 'rejected')
    return {
      art: 'check-plain',
      title: 'We could not approve this',
      text: ret.rejection_reason ? `Reason: ${ret.rejection_reason}` : 'Write to us if you want us to look again.',
    };
  if (ret.status === 'cancelled')
    return { art: 'step-photo', title: 'You withdrew this request', text: 'You can ask again while returns are still open.' };
  if (ret.refunded_paise > 0)
    return {
      art: 'step-money',
      title: `${money(ret.refunded_paise)} refunded`,
      text: 'Sent to the way you paid. Your bank can take a few business days to show it.',
    };
  if (ret.refund_pending_paise > 0)
    return {
      art: 'step-money',
      title: `${money(ret.refund_pending_paise)} is on its way`,
      text: 'It goes back to the way you paid.',
    };
  switch (ret.status) {
    case 'requested':
      return { art: 'check-plain', title: 'We are checking your photos', text: 'Our answer will show on this page.' };
    case 'approved':
      return { art: coming, title: 'Yes, it is approved', text: 'We will arrange the next step and keep you posted.' };
    case 'received':
      return {
        art: coming,
        title: 'We have your pack back',
        text: ret.kind === 'replacement' ? 'We are getting your new pack ready.' : 'We are finishing your refund.',
      };
    case 'replaced':
      return { art: 'reason-fresh', title: 'Your new pack is ordered', text: 'Follow it like any other order.' };
    default:
      return { art: 'step-money', title: 'Your money has been refunded', text: 'Sent to the way you paid.' };
  }
}

export type PathStep = ReturnStep & { at: string | null; note: string };

/** The whole path with the date of each step taken, so the shopper sees what is still to come. */
export function returnPath(
  ret: Pick<ReturnView, 'kind' | 'status' | 'timeline' | 'created_at'>,
): PathStep[] | null {
  const steps = returnSteps(ret.kind, ret.status);
  if (!steps) return null;
  const when = (status: string) => (ret.timeline ?? []).find((t) => t.status === status)?.at ?? null;
  const replace = ret.kind === 'replacement';
  const dates = [when('requested') ?? ret.created_at, when('approved'), when('received'), when(replace ? 'replaced' : 'refunded')];
  const notes = [
    'You told us what went wrong',
    'We look at your photos and answer',
    'If we need the pack back, we arrange it',
    replace ? 'We send the same pack again' : 'Money goes back to the way you paid',
  ];
  return steps.map((s, i) => ({ ...s, at: s.done ? dates[i]! : null, note: notes[i]! }));
}
