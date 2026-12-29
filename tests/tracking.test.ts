import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanUrl,
  createTracker,
  isPlainSearch,
  planCalls,
  purchaseStore,
  readConsent,
  readTracking,
  type Call,
  type TrackEvent,
  type Tracking,
  type Where,
} from '../src/lib/tracking.ts';
import { FALLBACK_CONTENT, readContent } from '../src/lib/store/content.ts';
import { areaDelivery, nearestOffer, reachedOffer } from '../src/lib/store/offers.ts';
import { checkoutFingerprint } from '../src/lib/store/checkout-attempt.ts';

const both: Tracking = { ga_measurement_id: 'G-ABC1234567', meta_pixel_id: '123456789012345' };
const item = { slug: 'toor-dal-1kg', name: 'Toor dal', price_paise: 24900, qty: 2 };

function rig(where: Partial<Where> = {}) {
  const loads: Tracking[] = [];
  const sent: Call[] = [];
  const counted = new Set<string>();
  const tracker = createTracker({
    load: (t) => loads.push(t),
    send: (c) => sent.push(c),
    where: () => ({ href: 'https://organikaly.com/store/', search: '', ...where }),
    purchaseSeen: (c) => counted.has(c),
    markPurchase: (c) => counted.add(c),
  });
  return { tracker, loads, sent };
}

test('no ID set: nothing loads or is sent, even after Accept', () => {
  const { tracker, loads, sent } = rig();
  tracker.configure(readTracking({ ga_measurement_id: null, meta_pixel_id: '' }));
  tracker.setConsent('accepted');
  tracker.track({ name: 'page_view' });
  assert.equal(loads.length, 0);
  assert.equal(sent.length, 0);
});

test('with IDs but no choice yet: nothing loads or is sent', () => {
  const { tracker, loads, sent } = rig();
  tracker.configure(both);
  tracker.setConsent(null);
  tracker.track({ name: 'page_view' });
  tracker.track({ name: 'view_item', items: [item] });
  assert.equal(loads.length, 0);
  assert.equal(sent.length, 0);
});

test('No thanks: nothing ever loads, and waiting events are thrown away', () => {
  const { tracker, loads, sent } = rig();
  tracker.configure(both);
  tracker.track({ name: 'page_view' });
  tracker.setConsent('declined');
  tracker.track({ name: 'add_to_cart', items: [item] });
  assert.equal(loads.length, 0);
  assert.equal(sent.length, 0);
  assert.equal(tracker.status().queued, 0);
});

test('Accept loads once and sends what happened before the choice, once each', () => {
  const { tracker, loads, sent } = rig();
  tracker.configure(both);
  tracker.track({ name: 'page_view' });
  tracker.setConsent('accepted');
  tracker.setConsent('accepted');
  assert.equal(loads.length, 1);
  assert.deepEqual(sent.map((c) => `${c.target}:${c.event}`), ['ga:page_view', 'meta:PageView']);
});

test('a choice made earlier is honoured from the first page view', () => {
  const { tracker, loads, sent } = rig();
  tracker.setConsent('accepted');
  tracker.configure(both);
  tracker.track({ name: 'page_view' });
  assert.equal(loads.length, 1);
  assert.equal(sent.length, 2);
});

test('a sale is counted once per order, even when the page is opened again', () => {
  const { tracker, sent } = rig();
  tracker.configure(both);
  tracker.setConsent('accepted');
  const sale: TrackEvent = { name: 'purchase', transaction_id: 'ORG-1', value_paise: 54800, items: [item] };
  tracker.track(sale);
  tracker.track(sale);
  assert.equal(sent.filter((c) => c.event === 'purchase').length, 1);
  assert.equal(sent.filter((c) => c.event === 'Purchase').length, 1);
});

test('purchase carries value, currency, order code and items by slug', () => {
  const [ga0, meta] = planCalls(
    { name: 'purchase', transaction_id: 'ORG-1', value_paise: 54800, shipping_paise: 4900, items: [item] },
    both,
    { href: 'https://organikaly.com/store/order/ORG-1/?paid=1', search: '?paid=1' },
  );
  const ga = ga0 as Extract<Call, { target: 'ga' }>;
  assert.equal(ga.params.transaction_id, 'ORG-1');
  assert.equal(ga.params.value, 548);
  assert.equal(ga.params.currency, 'INR');
  assert.deepEqual((ga.params.items as { item_id: string }[]).map((i) => i.item_id), ['toor-dal-1kg']);
  assert.equal(ga.params.page_location, 'https://organikaly.com/store/order/ORG-1/');
  assert.equal(meta, undefined, 'Meta reads the real address, so it hears nothing from a page with a query');
});

test('addresses lose everything but utm_*', () => {
  assert.equal(
    cleanUrl('https://organikaly.com/store/account/reset/?token=SECRET&email=a@b.com&utm_source=ig#x'),
    'https://organikaly.com/store/account/reset/?utm_source=ig',
  );
  assert.equal(cleanUrl('https://organikaly.com/store/?q=my+name'), 'https://organikaly.com/store/');
  assert.equal(cleanUrl('/store/track/?token=abc'), '/store/track/');
  assert.equal(isPlainSearch('?utm_medium=x'), true);
  assert.equal(isPlainSearch('?token=abc'), false);
});

test('page_location and page_referrer sent to Google never hold a private value', () => {
  const calls = planCalls({ name: 'add_to_cart', items: [item] }, both, {
    href: 'https://organikaly.com/store/forgot/?token=SECRET',
    search: '?token=SECRET',
    referrer: 'https://organikaly.com/store/account/verify/?token=OTHER&email=a@b.com',
  });
  const json = JSON.stringify(calls);
  assert.ok(!json.includes('SECRET') && !json.includes('OTHER') && !json.includes('a@b.com'));
  assert.equal(calls.length, 1, 'no Meta call from a page with a private query');
});

test('only the companies that have an ID are told', () => {
  const ga = planCalls({ name: 'page_view' }, { ga_measurement_id: 'G-ABC1234567', meta_pixel_id: null }, { href: '/', search: '' });
  assert.deepEqual(ga.map((c) => c.target), ['ga']);
  const m = planCalls({ name: 'begin_checkout', items: [item], value_paise: 49800 }, { ga_measurement_id: null, meta_pixel_id: '123456' }, { href: '/', search: '' });
  assert.deepEqual(m.map((c) => c.event), ['InitiateCheckout']);
});

test('IDs that look wrong count as not set', () => {
  assert.deepEqual(readTracking({ ga_measurement_id: 'UA-1', meta_pixel_id: 'abc' }), readTracking(null));
  assert.equal(readTracking({ ga_measurement_id: ' g-abc1234567 ' }).ga_measurement_id, 'G-ABC1234567');
  assert.equal(readContent({}).tracking.ga_measurement_id, null);
  assert.equal(FALLBACK_CONTENT.tracking.meta_pixel_id, null);
  assert.equal(readContent({ tracking: both }).tracking.meta_pixel_id, '123456789012345');
});

test('the saved choice is read back; anything else is "not chosen"', () => {
  assert.equal(readConsent({ getItem: () => 'accepted' }), 'accepted');
  assert.equal(readConsent({ getItem: () => 'declined' }), 'declined');
  assert.equal(readConsent({ getItem: () => 'yes' }), null);
  assert.equal(readConsent({ getItem: () => { throw new Error('blocked'); } }), null);
});

test('counted orders are remembered, newest last', () => {
  const mem = new Map<string, string>();
  const s = purchaseStore({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) });
  assert.equal(s.seen('A'), false);
  s.mark('A');
  assert.equal(s.seen('A'), true);
});

test('the cart names the nearest offer whose minimum is not met', () => {
  const offers = [
    { name: 'Big', type: 'percent', applies_to: 'all', min_order_value_paise: 200000 },
    { name: 'Small', type: 'percent', applies_to: 'all', min_order_value_paise: 100000 },
    { name: 'Dals only', type: 'percent', applies_to: 'category', min_order_value_paise: 50100 },
    { name: 'No minimum', type: 'percent', applies_to: 'all', min_order_value_paise: null },
  ] as const;
  const n = nearestOffer([...offers], 88000);
  assert.equal(n?.offer.name, 'Small');
  assert.equal(n?.gapPaise, 12000);
  assert.equal(nearestOffer([...offers], 100000)?.offer.name, 'Big');
  assert.equal(nearestOffer([...offers], 250000), null);
  assert.equal(nearestOffer([], 5000), null);
});

test('product page wording changes only when the server names an area', () => {
  assert.equal(areaDelivery({}), null);
  assert.equal(areaDelivery({ flat_fee_paise: 4900 }), null);
  const a = areaDelivery({ area_name: 'Delhi', flat_fee_paise: 4900, free_shipping_threshold_paise: 49900, transit: '1–2 days' });
  assert.equal(a?.transit, '1–2 days');
  assert.equal(a?.fee, 'Delivery ₹49, free on orders of ₹499 or more.');
  assert.equal(areaDelivery({ area_name: 'Far', flat_fee_paise: 9900, free_shipping_threshold_paise: null })?.fee, 'Delivery ₹99.');
});

test('a note changes the checkout key; no note keeps the old one', () => {
  const base = { items: [{ id: 'a', qty: 1 }], address: { pincode: '110001' } };
  assert.equal(checkoutFingerprint(base), checkoutFingerprint({ ...base, note: '  ' }));
  assert.notEqual(checkoutFingerprint(base), checkoutFingerprint({ ...base, note: 'call me' }));
});

test('the cart says which whole-shop offer is already reached, the biggest minimum first', () => {
  const o = (name: string, min: number, applies = 'all') =>
    ({ name, min_order_value_paise: min, applies_to: applies }) as Parameters<typeof reachedOffer>[0][number];
  const offers = [o('Small', 50000), o('Big', 100000), o('Oils', 20000, 'category')];
  assert.equal(reachedOffer(offers, 40000), null);
  assert.equal(reachedOffer(offers, 75000)?.name, 'Small');
  assert.equal(reachedOffer(offers, 150000)?.name, 'Big');
});
