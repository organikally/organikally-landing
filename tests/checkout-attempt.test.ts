import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATTEMPT_MAX_AGE_MS,
  attemptKey,
  checkoutFingerprint,
  forgetAttempt,
  isStaleKeyMessage,
  type KeyValueStorage,
} from '../src/lib/store/checkout-attempt.ts';

function memory(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const addr = { name: 'Asha Verma', phone: '9990001111', line1: '12 Lotus', city: 'Delhi', state: 'Delhi', pincode: '110001' };
const base = { items: [{ id: 'a', qty: 2 }, { id: 'b', qty: 1 }], coupon: null, address: addr };

function keys() {
  let n = 0;
  return () => `key-${++n}`;
}

test('same cart, coupon and address gives the same key every time', () => {
  const s = memory();
  const make = keys();
  const fp = checkoutFingerprint(base);
  assert.equal(attemptKey(s, fp, make, 1000), 'key-1');
  assert.equal(attemptKey(s, fp, make, 2000), 'key-1');
  assert.equal(attemptKey(s, fp, make, 3000), 'key-1');
});

test('the order of lines, stray spaces around a value and the coupon letter case do not make a new purchase', () => {
  const a = checkoutFingerprint({ ...base, coupon: 'save10' });
  const b = checkoutFingerprint({
    ...base,
    items: [{ id: 'b', qty: 1 }, { id: 'a', qty: 2 }],
    coupon: ' SAVE10 ',
    address: { ...addr, name: '  Asha Verma ', city: 'Delhi ' },
  });
  assert.equal(a, b);
});

test('the address text is compared exactly, as the server does', () => {
  assert.notEqual(
    checkoutFingerprint(base),
    checkoutFingerprint({ ...base, address: { ...addr, city: 'delhi' } }),
  );
});

test('changing a quantity, the coupon or the address gives a new key', () => {
  const s = memory();
  const make = keys();
  const k1 = attemptKey(s, checkoutFingerprint(base), make, 1);
  const k2 = attemptKey(s, checkoutFingerprint({ ...base, items: [{ id: 'a', qty: 3 }, { id: 'b', qty: 1 }] }), make, 2);
  const k3 = attemptKey(s, checkoutFingerprint({ ...base, coupon: 'SAVE10' }), make, 3);
  const k4 = attemptKey(s, checkoutFingerprint({ ...base, address: { ...addr, pincode: '110002' } }), make, 4);
  assert.deepEqual([k1, k2, k3, k4], ['key-1', 'key-2', 'key-3', 'key-4']);
});

test('a key older than the server holds an order is not reused', () => {
  const s = memory();
  const make = keys();
  const fp = checkoutFingerprint(base);
  attemptKey(s, fp, make, 0);
  assert.equal(attemptKey(s, fp, make, ATTEMPT_MAX_AGE_MS - 1), 'key-1');
  assert.equal(attemptKey(s, fp, make, ATTEMPT_MAX_AGE_MS + 1), 'key-2');
});

test('forgetting the attempt starts a new key', () => {
  const s = memory();
  const make = keys();
  const fp = checkoutFingerprint(base);
  attemptKey(s, fp, make, 0);
  forgetAttempt(s);
  assert.equal(attemptKey(s, fp, make, 10), 'key-2');
});

test('no storage, a damaged entry and a clock that went backwards all still work', () => {
  const make = keys();
  const fp = checkoutFingerprint(base);
  assert.equal(attemptKey(null, fp, make, 0), 'key-1');
  const s = memory();
  s.data.set('organikaly.checkout-attempt', '{not json');
  assert.equal(attemptKey(s, fp, make, 0), 'key-2');
  const t = memory();
  assert.equal(attemptKey(t, fp, make, 5000), 'key-3');
  assert.equal(attemptKey(t, fp, make, 100), 'key-4');
});

test('a storage that throws does not break checkout', () => {
  const broken: KeyValueStorage = {
    getItem: () => {
      throw new Error('denied');
    },
    setItem: () => {
      throw new Error('full');
    },
    removeItem: () => {
      throw new Error('denied');
    },
  };
  assert.equal(attemptKey(broken, 'x', () => 'k', 0), 'k');
  assert.doesNotThrow(() => forgetAttempt(broken));
});

test('the two server answers that mean "use a new key" are recognised', () => {
  assert.equal(isStaleKeyMessage('This checkout attempt is no longer active; please start again'), true);
  assert.equal(isStaleKeyMessage('Idempotency-Key reused with a different request'), true);
  assert.equal(isStaleKeyMessage('Checkout already in progress'), false);
  assert.equal(isStaleKeyMessage('Mustard Oil is out of stock'), false);
});
