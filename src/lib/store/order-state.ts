// What the order screens should say and offer, worked out from the order the server
// sent. Pure (types only), so the tricky cases are unit-tested.
import type { OrderEvent, StoreOrderStatus, StoreOrderView } from './types';

export const PAID_STATUSES: ReadonlySet<StoreOrderStatus> = new Set([
  'paid',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
]);

export type ConfirmationState =
  | 'paid' //            money received, order is going ahead
  | 'other' //           a status this page does not know yet and no money taken: say little, show the facts
  | 'confirming' //      customer paid (or the bank is confirming): wait for the server to say so
  | 'awaiting_payment' // nothing paid yet; can pay now
  | 'failed' //          the last payment attempt did not go through; can pay again
  | 'expired' //         unpaid order timed out; pay again may still bring it back
  | 'cancelling' //      cancel asked, refund running
  | 'cancelled'
  | 'refunded';

/**
 * `paidHint` is true when the customer just came back from the payment window having
 * paid, so "not paid yet" means "the server has not caught up" and not "abandoned".
 */
const KNOWN_STATUSES: ReadonlySet<string> = new Set([
  'created',
  'pending_payment',
  'paid',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
  'payment_failed',
  'cancelled',
  'refunded',
]);

export function confirmationState(order: StoreOrderView, paidHint = false): ConfirmationState {
  if (order.status === 'refunded') return 'refunded';
  if (order.cancel_requested) return 'cancelling';
  if (order.status === 'cancelled') return order.can_pay ? 'expired' : 'cancelled';
  if (PAID_STATUSES.has(order.status)) return 'paid';
  if (!KNOWN_STATUSES.has(order.status)) {
    // The server added a status this page has never heard of. Trust the money, not the
    // name: taken money means the order is going ahead; otherwise do not guess.
    return order.payment_status === 'captured' || order.payment_status === 'partially_refunded'
      ? 'paid'
      : 'other';
  }
  // From here the order is unpaid on the server.
  if (order.payment_status === 'captured') return 'confirming';
  if (order.payment_status === 'authorized') return 'confirming';
  if (paidHint) return 'confirming';
  if (order.payment_status === 'failed' || order.status === 'payment_failed') return 'failed';
  return 'awaiting_payment';
}

/**
 * True when the shopper still has to pay for this order, so opening the payment window
 * is right. A repeated checkout request can hand back an order that was paid, shipped or
 * cancelled in the meantime; for those the window must stay closed and the order page
 * tells the truth.
 */
export function needsPayment(order: Pick<StoreOrderView, 'status' | 'payment_status'>): boolean {
  if (order.status !== 'created' && order.status !== 'pending_payment' && order.status !== 'payment_failed') {
    return false;
  }
  return (
    order.payment_status !== 'captured' &&
    order.payment_status !== 'partially_refunded' &&
    order.payment_status !== 'refunded'
  );
}

/**
 * The server that sent this order knows cancel, pay again, returns and support.
 * (`can_pay` is a true/false on every order from such a server and missing on the
 * older one, which has none of those pages behind it.)
 */
export function supportsLifecycle(order: Pick<StoreOrderView, 'can_pay'>): boolean {
  return typeof order.can_pay === 'boolean';
}

/** True while the screen should keep asking the server for news. */
export function shouldKeepPolling(state: ConfirmationState): boolean {
  return state === 'confirming' || state === 'cancelling';
}

/** Poll delays: quick at first, then calmer; stops after about two minutes. */
export function pollDelayMs(attempt: number): number | null {
  const delays = [1500, 2000, 2500, 3000, 3000, 4000, 4000, 5000, 5000, 5000, 6000, 6000, 8000, 8000, 10000, 10000];
  return attempt < delays.length ? (delays[attempt] ?? null) : null;
}

const WAITING_FOR_MONEY_MS = 10_000;
const ON_ITS_WAY_MS = 20_000;
const REFUND_OR_RETURN_MS = 60_000;

/**
 * How often an open order screen asks the server for news (see useLiveRefresh), or null
 * when nothing more is expected. Quick while money is moving, calmer while the parcel is.
 * Costs one small request each time, so 100 shoppers watching is about 5 requests a second.
 */
export function orderRefreshMs(
  order:
    | (Pick<StoreOrderView, 'status' | 'cancel_requested'> &
        Partial<Pick<StoreOrderView, 'refund_pending_paise' | 'returns'>>)
    | null,
): number | null {
  if (!order) return null;
  if (order.cancel_requested) return WAITING_FOR_MONEY_MS;
  if (order.status === 'created' || order.status === 'pending_payment' || order.status === 'payment_failed') {
    return WAITING_FOR_MONEY_MS;
  }
  if (order.status === 'delivered' || order.status === 'cancelled' || order.status === 'refunded') {
    return (order.refund_pending_paise ?? 0) > 0 || openReturnCount(order) > 0
      ? REFUND_OR_RETURN_MS
      : null;
  }
  return ON_ITS_WAY_MS; // paid, confirmed, packed, shipped, or a status added later
}

/** For a list of orders: as often as the busiest one needs. */
export function ordersRefreshMs(orders: Parameters<typeof orderRefreshMs>[0][]): number | null {
  const waits = orders.map(orderRefreshMs).filter((ms): ms is number => ms !== null);
  return waits.length ? Math.max(ON_ITS_WAY_MS, Math.min(...waits)) : null;
}

// `awaiting_payment` is the server's group for every order still waiting for money: just
// placed, being paid, or whose last payment failed.
export const ORDER_FILTERS = [
  { key: '', label: 'All' },
  { key: 'awaiting_payment', label: 'Awaiting payment' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
] as const;

/** A filter named in the address (?filter=awaiting_payment); anything unknown means "All". */
export function orderFilterFrom(value: string | null | undefined): string {
  return ORDER_FILTERS.some((f) => f.key === value) ? (value as string) : '';
}

// ── Progress steps ────────────────────────────────────────────────────────
export const STEP_LABELS = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'] as const;

export type Step = { label: (typeof STEP_LABELS)[number]; state: 'done' | 'current' | 'upcoming' };

function reached(order: Pick<StoreOrderView, 'status'>): number {
  switch (order.status) {
    case 'delivered':
      return 4;
    case 'shipped':
      return 3;
    case 'packed':
      return 2;
    case 'paid':
    case 'confirmed':
      return 1;
    default:
      return 0;
  }
}

/** Five steps for a live order; null for an order that was cancelled or refunded. */
export function progressSteps(order: Pick<StoreOrderView, 'status'>): Step[] | null {
  if (order.status === 'cancelled' || order.status === 'refunded') return null;
  const at = reached(order);
  return STEP_LABELS.map((label, i) => {
    if (i < at) return { label, state: 'done' as const };
    // The last step is a destination, not a task in progress.
    if (i === at) return { label, state: i === STEP_LABELS.length - 1 ? ('done' as const) : ('current' as const) };
    return { label, state: 'upcoming' as const };
  });
}

// ── Timeline ──────────────────────────────────────────────────────────────
const STATUS_TITLES: Record<string, string> = {
  created: 'Order placed',
  pending_payment: 'Waiting for payment',
  paid: 'Payment received',
  confirmed: 'Order confirmed',
  packed: 'Packed and ready to ship',
  shipped: 'Shipped',
  delivered: 'Delivered',
  payment_failed: 'Payment did not go through',
  cancelled: 'Order cancelled',
  refunded: 'Order refunded',
};

export function statusTitle(status: string): string {
  return STATUS_TITLES[status] ?? status.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
}

function time(at: string | null | undefined): number {
  if (!at) return Number.NaN;
  return Date.parse(at);
}

/**
 * The feed to draw, newest first. Uses the server's `events`; falls back to the plain
 * status `timeline` for an order view that has none. Skips exact duplicates.
 */
export function timelineItems(order: Pick<StoreOrderView, 'events' | 'timeline'>): OrderEvent[] {
  let list: OrderEvent[] = [];
  if (order.events && order.events.length) {
    list = order.events.map((e) => ({ ...e }));
  } else if (order.timeline && order.timeline.length) {
    list = order.timeline.map((t) => ({
      kind: 'status' as const,
      status: t.status,
      at: t.at,
      title: statusTitle(t.status),
      detail: null,
    }));
  }
  const seen = new Set<string>();
  const unique = list.filter((e) => {
    const k = `${e.kind}|${e.status}|${e.at}|${e.title}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  // Stable sort: newest first; entries with no time go to the end.
  return unique
    .map((e, i) => ({ e, i, t: time(e.at) }))
    .sort((a, b) => {
      const an = Number.isNaN(a.t);
      const bn = Number.isNaN(b.t);
      if (an && bn) return a.i - b.i;
      if (an) return 1;
      if (bn) return -1;
      return b.t - a.t || b.i - a.i;
    })
    .map((x) => x.e);
}

// ── Actions ───────────────────────────────────────────────────────────────
export function canRequestReturn(order: StoreOrderView): boolean {
  return (
    order.status === 'delivered' &&
    !order.is_replacement &&
    !!order.return_window?.eligible
  );
}

/** Open (not finished) return requests on this order. */
export function openReturnCount(order: Partial<Pick<StoreOrderView, 'returns'>>): number {
  return (order.returns ?? []).filter((r) => r.status === 'requested' || r.status === 'approved' || r.status === 'received').length;
}

export function canRate(order: StoreOrderView): boolean {
  return order.status === 'delivered' && !order.feedback;
}

/** Customer-facing sentence for a refund in progress, with real amounts. */
export function refundLine(order: StoreOrderView, money: (paise: number) => string): string | null {
  const pending = order.refund_pending_paise ?? 0;
  if (pending > 0) {
    return `A refund of ${money(pending)} is on its way to your original payment method.`;
  }
  if (order.refund_total_paise > 0) {
    return `${money(order.refund_total_paise)} has been refunded to your original payment method.`;
  }
  return null;
}

/** A link from outside (a courier's tracking page) is opened only when it is http(s). */
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}
