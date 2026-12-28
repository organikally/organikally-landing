import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ORDER_FILTERS,
  canRate,
  canRequestReturn,
  confirmationState,
  orderFilterFrom,
  orderRefreshMs,
  ordersRefreshMs,
  pollDelayMs,
  progressSteps,
  refundLine,
  safeHttpUrl,
  shouldKeepPolling,
  timelineItems,
} from '../src/lib/store/order-state.ts';
import type { StoreOrderView } from '../src/lib/store/types.ts';

const order = (over: Partial<StoreOrderView> = {}): StoreOrderView =>
  ({
    id: '1',
    code: 'STORE-0042',
    status: 'pending_payment',
    payment_status: 'created',
    items: [],
    subtotal_paise: 42000,
    subtotal: 420,
    coupon_discount_paise: 0,
    shipping_fee_paise: 4900,
    total_paise: 46900,
    total: 469,
    currency: 'INR',
    refund_total_paise: 0,
    shipment: { status: 'pending' },
    created_at: '2026-12-23T08:55:00+00:00',
    ...over,
  }) as unknown as StoreOrderView;

const money = (p: number) => `Rs ${(p / 100).toFixed(2)}`;

test('paid and later statuses are "paid"', () => {
  for (const status of ['paid', 'confirmed', 'packed', 'shipped', 'delivered'] as const) {
    assert.equal(confirmationState(order({ status, payment_status: 'captured' })), 'paid');
  }
});

test('an unpaid order is "awaiting payment", and "confirming" when the customer just paid', () => {
  assert.equal(confirmationState(order()), 'awaiting_payment');
  assert.equal(confirmationState(order(), true), 'confirming');
});

test('a bank still confirming is "confirming" even without the hint', () => {
  assert.equal(confirmationState(order({ payment_status: 'authorized' })), 'confirming');
  assert.equal(confirmationState(order({ payment_status: 'captured' })), 'confirming');
});

test('a failed attempt is "failed" and can be paid again, unless we know they just paid', () => {
  const failed = order({ payment_status: 'failed', can_pay: true });
  assert.equal(confirmationState(failed), 'failed');
  assert.equal(confirmationState(failed, true), 'confirming');
  assert.equal(confirmationState(order({ status: 'payment_failed' })), 'failed');
});

test('a cancelled order that can still be paid is "expired", otherwise "cancelled"', () => {
  assert.equal(confirmationState(order({ status: 'cancelled', can_pay: true })), 'expired');
  assert.equal(confirmationState(order({ status: 'cancelled', can_pay: false })), 'cancelled');
});

test('a paid order being cancelled shows "cancelling" with its old status', () => {
  assert.equal(confirmationState(order({ status: 'confirmed', payment_status: 'captured', cancel_requested: true })), 'cancelling');
  assert.equal(confirmationState(order({ status: 'refunded' })), 'refunded');
});

test('only waiting states keep polling, and polling stops after about two minutes', () => {
  assert.equal(shouldKeepPolling('confirming'), true);
  assert.equal(shouldKeepPolling('cancelling'), true);
  assert.equal(shouldKeepPolling('paid'), false);
  assert.equal(shouldKeepPolling('failed'), false);
  let total = 0;
  let n = 0;
  for (let d = pollDelayMs(n); d !== null; d = pollDelayMs(++n)) total += d;
  assert.ok(total >= 60_000 && total <= 150_000, `total ${total}`);
  assert.equal(pollDelayMs(1000), null);
  assert.equal(pollDelayMs(0), 1500);
});

test('progress steps follow the status', () => {
  const states = (s: StoreOrderView) => progressSteps(s)?.map((x) => x.state);
  assert.deepEqual(states(order()), ['current', 'upcoming', 'upcoming', 'upcoming', 'upcoming']);
  assert.deepEqual(states(order({ status: 'confirmed' })), ['done', 'current', 'upcoming', 'upcoming', 'upcoming']);
  assert.deepEqual(states(order({ status: 'shipped' })), ['done', 'done', 'done', 'current', 'upcoming']);
  assert.deepEqual(states(order({ status: 'delivered' })), ['done', 'done', 'done', 'done', 'done']);
  assert.equal(progressSteps(order({ status: 'cancelled' })), null);
  assert.equal(progressSteps(order({ status: 'refunded' })), null);
});

test('the timeline is newest first, drops exact repeats and puts undated entries last', () => {
  const items = timelineItems({
    events: [
      { kind: 'status', status: 'confirmed', at: '2026-12-23T09:00:00+00:00', title: 'Order confirmed' },
      { kind: 'tracking', status: 'in_transit', at: '2026-12-23T12:00:00+00:00', title: 'IN TRANSIT', detail: 'Delhi hub' },
      { kind: 'status', status: 'confirmed', at: '2026-12-23T09:00:00+00:00', title: 'Order confirmed' },
      { kind: 'refund', status: 'pending', at: null, title: 'Refund started' },
      { kind: 'status', status: 'shipped', at: '2026-12-23T10:00:00+00:00', title: 'Shipped' },
    ],
  });
  assert.deepEqual(
    items.map((e) => e.title),
    ['IN TRANSIT', 'Shipped', 'Order confirmed', 'Refund started'],
  );
});

test('with no events the plain status list is used, with readable titles', () => {
  const items = timelineItems({
    timeline: [
      { status: 'created', at: '2026-12-23T08:55:00+00:00' },
      { status: 'pending_payment', at: '2026-12-23T08:55:30+00:00' },
      { status: 'weird_new_state', at: '2026-12-23T09:00:00+00:00' },
    ],
  });
  assert.deepEqual(
    items.map((e) => e.title),
    ['Weird new state', 'Waiting for payment', 'Order placed'],
  );
  assert.deepEqual(timelineItems({}), []);
});

test('returns are offered only for a delivered, non-replacement order inside the window', () => {
  const win = { eligible: true, reason: null, closes_at: '2026-12-25T11:30:00+00:00', window_hours: 48 };
  assert.equal(canRequestReturn(order({ status: 'delivered', return_window: win })), true);
  assert.equal(canRequestReturn(order({ status: 'delivered', return_window: { ...win, eligible: false } })), false);
  assert.equal(canRequestReturn(order({ status: 'shipped', return_window: win })), false);
  assert.equal(canRequestReturn(order({ status: 'delivered', return_window: win, is_replacement: true })), false);
  assert.equal(canRequestReturn(order({ status: 'delivered' })), false);
});

test('rating is offered once, after delivery', () => {
  assert.equal(canRate(order({ status: 'delivered' })), true);
  assert.equal(canRate(order({ status: 'shipped' })), false);
  assert.equal(
    canRate(order({ status: 'delivered', feedback: { id: 'f', order_id: '1', order_code: 'X', rating: 5, created_at: '' } })),
    false,
  );
});

test('refund wording uses real amounts, pending first', () => {
  assert.equal(refundLine(order(), money), null);
  assert.equal(
    refundLine(order({ refund_pending_paise: 46900 }), money),
    'A refund of Rs 469.00 is on its way to your original payment method.',
  );
  assert.equal(
    refundLine(order({ refund_total_paise: 21000 }), money),
    'Rs 210.00 has been refunded to your original payment method.',
  );
});

test('only http and https links are opened', () => {
  assert.equal(safeHttpUrl('https://track.example/awb/123'), 'https://track.example/awb/123');
  assert.equal(safeHttpUrl('javascript:alert(1)'), null);
  assert.equal(safeHttpUrl('data:text/html,hi'), null);
  assert.equal(safeHttpUrl('not a url'), null);
  assert.equal(safeHttpUrl(null), null);
});

test('the "Awaiting payment" filter asks for the server\'s whole group, not one status', () => {
  const f = ORDER_FILTERS.find((x) => x.label === 'Awaiting payment');
  assert.equal(f?.key, 'awaiting_payment');
});

test('a filter in the address is used only when it is one we offer', () => {
  assert.equal(orderFilterFrom('awaiting_payment'), 'awaiting_payment');
  assert.equal(orderFilterFrom('shipped'), 'shipped');
  assert.equal(orderFilterFrom('banana'), '');
  assert.equal(orderFilterFrom(undefined), '');
  assert.equal(orderFilterFrom(null), '');
});

test('the progress strip and timeline work from the cut-down tracking view', () => {
  const tracked = {
    status: 'shipped' as const,
    events: [{ kind: 'status' as const, status: 'shipped', at: '2026-12-23T10:00:00+00:00', title: 'Shipped', detail: null }],
    timeline: [{ status: 'shipped', at: '2026-12-23T10:00:00+00:00' }],
  };
  assert.equal(progressSteps(tracked)?.[3]?.state, 'current');
  assert.equal(timelineItems(tracked)[0]?.title, 'Shipped');
});

test('an open order keeps asking for news until nothing more can happen', () => {
  assert.equal(orderRefreshMs(null), null);
  for (const status of ['created', 'pending_payment', 'payment_failed'] as const) {
    assert.equal(orderRefreshMs(order({ status })), 10_000, status);
  }
  for (const status of ['paid', 'confirmed', 'packed', 'shipped'] as const) {
    assert.equal(orderRefreshMs(order({ status })), 20_000, status);
  }
  for (const status of ['delivered', 'cancelled', 'refunded'] as const) {
    assert.equal(orderRefreshMs(order({ status })), null, status);
    assert.equal(orderRefreshMs(order({ status, refund_pending_paise: 100 })), 60_000, status);
  }
  assert.equal(orderRefreshMs(order({ status: 'shipped', cancel_requested: true })), 10_000);
});

test('a list refreshes as often as its busiest order, but never faster than every 20 seconds', () => {
  assert.equal(ordersRefreshMs([]), null);
  assert.equal(ordersRefreshMs([order({ status: 'delivered' })]), null);
  assert.equal(ordersRefreshMs([order({ status: 'delivered' }), order({ status: 'shipped' })]), 20_000);
  assert.equal(ordersRefreshMs([order({ status: 'pending_payment' })]), 20_000);
});
