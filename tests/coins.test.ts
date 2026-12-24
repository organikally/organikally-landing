import test from 'node:test';
import assert from 'node:assert/strict';
import { clampCoins, coinsAdjustedMessage, previewUnsupported } from '../src/lib/store/coins.ts';
import { checkoutFingerprint } from '../src/lib/store/checkout-attempt.ts';

test('coins asked for are a whole number from 0 up to the most the server allows', () => {
  assert.equal(clampCoins('120', 184), 120);
  assert.equal(clampCoins('500', 184), 184);
  assert.equal(clampCoins('-5', 184), 0);
  assert.equal(clampCoins('abc', 184), 0);
  assert.equal(clampCoins('', 184), 0);
  assert.equal(clampCoins('12.9', 184), 129); // the dot is dropped, as the box allows digits only
  assert.equal(clampCoins(50, 0), 0);
});

test('only 404 and 405 mean the older server has no price check', () => {
  assert.equal(previewUnsupported(404), true);
  assert.equal(previewUnsupported(405), true);
  assert.equal(previewUnsupported(422), false);
  assert.equal(previewUnsupported(500), false);
  assert.equal(previewUnsupported(0), false);
});

test('the shopper is told when the server used other coins than they chose, with the real amount', () => {
  assert.equal(coinsAdjustedMessage(500, 500, 74000), null);
  assert.equal(coinsAdjustedMessage(undefined, undefined, 74000), null); // the older server reports nothing
  assert.equal(
    coinsAdjustedMessage(500, 184, 74000),
    'We could use 184 coins, not the 500 you chose, because your balance or the limit for this order changed. The amount to pay is ₹740.',
  );
  assert.match(coinsAdjustedMessage(500, 0, 92400) ?? '', /no coins/);
  assert.match(coinsAdjustedMessage(1, 0, 0) ?? '', /Nothing is left to pay/);
  assert.match(coinsAdjustedMessage(5, 1, 500) ?? '', /1 coin,/);
});

test('a different coin amount is a different purchase: the checkout key must change with it', () => {
  const base = {
    items: [{ id: 'p1', qty: 2 }],
    coupon: null,
    address: { name: 'A', phone: '1', line1: 'l', line2: null, city: 'c', state: 's', pincode: '110001' },
  };
  const none = checkoutFingerprint(base);
  assert.equal(checkoutFingerprint({ ...base, coins: 0 }), none);
  assert.notEqual(checkoutFingerprint({ ...base, coins: 100 }), none);
  assert.notEqual(checkoutFingerprint({ ...base, coins: 100 }), checkoutFingerprint({ ...base, coins: 101 }));
});
