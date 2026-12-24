import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FALLBACK_POLICY,
  areaSentence,
  readPolicy,
  refundSummary,
  rupees,
  shippingSentence,
  windowText,
} from '../src/lib/store/policy-values.ts';

const live = {
  flat_fee_paise: 6900,
  free_shipping_threshold_paise: 149900,
  return_window_hours: 72,
  serviceable_area: { mode: 'prefix', pincode_prefixes: ['110', '122'] },
  terms_version: '2',
  privacy_response_days: 21,
};

test('the live numbers are used', () => {
  const p = readPolicy(live);
  assert.equal(p.flatFeePaise, 6900);
  assert.equal(p.freeShippingThresholdPaise, 149900);
  assert.equal(p.returnWindowHours, 72);
  assert.equal(p.privacyResponseDays, 21);
  assert.equal(p.termsVersion, '2');
  assert.deepEqual(p.area, { mode: 'prefix', prefixes: ['110', '122'] });
});

test('when the call fails or the older server has no such call, the last known values are used', () => {
  assert.deepEqual(readPolicy(null), FALLBACK_POLICY);
  assert.deepEqual(readPolicy('nope'), FALLBACK_POLICY);
  assert.deepEqual(readPolicy({}), FALLBACK_POLICY);
});

test('one odd value falls back alone, the rest stay live', () => {
  const p = readPolicy({ ...live, flat_fee_paise: 'free', return_window_hours: -3 });
  assert.equal(p.flatFeePaise, FALLBACK_POLICY.flatFeePaise);
  assert.equal(p.returnWindowHours, FALLBACK_POLICY.returnWindowHours);
  assert.equal(p.freeShippingThresholdPaise, 149900);
});

test('shipping words come from the numbers', () => {
  assert.equal(
    shippingSentence(FALLBACK_POLICY),
    'Shipping is a flat ₹49 per order. Orders of ₹999 or more ship free.',
  );
  assert.equal(
    shippingSentence(readPolicy(live)),
    'Shipping is a flat ₹69 per order. Orders of ₹1,499 or more ship free.',
  );
  assert.equal(shippingSentence({ ...FALLBACK_POLICY, flatFeePaise: 0 }), 'Shipping is free on every order.');
  assert.equal(
    shippingSentence({ ...FALLBACK_POLICY, freeShippingThresholdPaise: 0 }),
    'Shipping is a flat ₹49 per order.',
  );
});

test('rupees drops the paise only when there are none', () => {
  assert.equal(rupees(4900), '₹49');
  assert.equal(rupees(4950), '₹49.50');
  assert.equal(rupees(100000), '₹1,000');
});

test('the return window reads naturally', () => {
  assert.equal(windowText(48), '2 days');
  assert.equal(windowText(72), '3 days');
  assert.equal(windowText(24), '24 hours');
  assert.equal(windowText(36), '36 hours');
  assert.equal(windowText(1), '1 hour');
});

test('the refund line next to the Pay button quotes the window', () => {
  assert.match(refundSummary(FALLBACK_POLICY), /within 2 days of delivery/);
  assert.match(refundSummary({ ...FALLBACK_POLICY, returnWindowHours: 12 }), /within 12 hours of delivery/);
});

test('where we deliver is said only when there is something exact to say, and never lists pincodes', () => {
  assert.equal(areaSentence(null), null);
  assert.equal(areaSentence({ mode: 'all' }), null);
  assert.equal(areaSentence({ mode: 'list', pincodeCount: 0 }), null);
  assert.equal(areaSentence({ mode: 'list', pincodeCount: 12 }), 'We currently deliver to 12 pincodes, and the list is growing.');
  assert.equal(
    areaSentence({ mode: 'prefix', prefixes: ['110', '122'] }),
    'We currently deliver to pincodes starting with 110, 122.',
  );
});
