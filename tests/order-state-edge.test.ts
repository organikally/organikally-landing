import test from 'node:test';
import assert from 'node:assert/strict';
import {
  confirmationState,
  needsPayment,
  progressSteps,
  shouldKeepPolling,
  supportsLifecycle,
  timelineItems,
} from '../src/lib/store/order-state.ts';
import type { StoreOrderView } from '../src/lib/store/types.ts';

const order = (over: Record<string, unknown> = {}): StoreOrderView =>
  ({
    id: '1',
    code: 'STORE-0042',
    status: 'pending_payment',
    payment_status: 'created',
    items: [],
    subtotal_paise: 42000,
    coupon_discount_paise: 0,
    shipping_fee_paise: 4900,
    total_paise: 46900,
    currency: 'INR',
    refund_total_paise: 0,
    shipment: { status: 'pending' },
    created_at: '2026-12-23T08:55:00+00:00',
    ...over,
  }) as unknown as StoreOrderView;

// A repeated checkout request can come back with an order that moved on. The payment
// window may only open for an order that still needs money.
test('needsPayment: only unpaid orders open the payment window', () => {
  assert.equal(needsPayment(order()), true);
  assert.equal(needsPayment(order({ status: 'created' })), true);
  assert.equal(needsPayment(order({ status: 'payment_failed', payment_status: 'failed' })), true);
  for (const status of ['paid', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded']) {
    assert.equal(needsPayment(order({ status })), false, status);
  }
  // Money already taken, whatever the status says.
  assert.equal(needsPayment(order({ payment_status: 'captured' })), false);
  assert.equal(needsPayment(order({ payment_status: 'refunded' })), false);
  // A status nobody has heard of is never an invitation to pay.
  assert.equal(needsPayment(order({ status: 'on_hold' })), false);
});

test('supportsLifecycle tells the new server (can_pay is true or false) from the old one (missing)', () => {
  assert.equal(supportsLifecycle(order({ can_pay: false })), true);
  assert.equal(supportsLifecycle(order({ can_pay: true })), true);
  assert.equal(supportsLifecycle(order()), false);
  assert.equal(supportsLifecycle(order({ can_pay: null })), false);
});

test('an unknown status with money taken is "paid"; without money it is "other", never "waiting for payment"', () => {
  const held = order({ status: 'ready_for_pickup', payment_status: 'captured' });
  assert.equal(confirmationState(held), 'paid');
  assert.equal(confirmationState(order({ status: 'ready_for_pickup', payment_status: 'partially_refunded' })), 'paid');
  const odd = order({ status: 'ready_for_pickup', payment_status: 'created' });
  assert.equal(confirmationState(odd), 'other');
  assert.equal(shouldKeepPolling('other'), false);
});

test('unknown status elsewhere: five steps, no crash', () => {
  const o = order({ status: 'ready_for_pickup', payment_status: 'captured' });
  assert.equal(progressSteps(o)?.length, 5);
});

test('odd but legal data: null times, empty events, an event with no title', () => {
  const list = timelineItems({
    events: [
      { kind: 'status', status: 'paid', at: null, title: 'Payment received', detail: null },
      { kind: 'tracking', status: 'in_transit', at: '2026-12-23T10:00:00+00:00', title: 'In transit', detail: null },
    ],
    timeline: [],
  });
  assert.equal(list[0]?.title, 'In transit');
  assert.equal(list[1]?.title, 'Payment received');
  assert.deepEqual(timelineItems({ events: [], timeline: [] }), []);
  assert.deepEqual(timelineItems({}), []);
});
