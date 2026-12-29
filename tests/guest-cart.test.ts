import test from 'node:test';
import assert from 'node:assert/strict';
import { guestCart, mostAllowed, withAdded, withQty, without, type AddInput } from '../src/lib/store/guest-cart.ts';

const dal: AddInput = { store_product_id: 'dal', slug: 'dal', name: 'Dal', image: '', unit_price_paise: 100, sellable_qty: 5, max_qty_per_order: null };
const oil: AddInput = { ...dal, store_product_id: 'oil', slug: 'oil' };

test('a line holds at most the stock, the per-order limit and 1000', () => {
  assert.equal(mostAllowed({ sellable_qty: 5, max_qty_per_order: 3 }), 3);
  assert.equal(mostAllowed({ sellable_qty: 2, max_qty_per_order: 3 }), 2);
  assert.equal(mostAllowed({ sellable_qty: 5000 }), 1000);
  assert.equal(mostAllowed({ sellable_qty: -1 }), 0);
});

test('adding counts on, keeps the order of lines and takes the newest price', () => {
  const lines = withAdded(withAdded(withAdded([], dal, 1), oil, 1), { ...dal, unit_price_paise: 120 }, 2);
  assert.deepEqual(lines.map((l) => [l.store_product_id, l.qty, l.unit_price_paise]), [['dal', 3, 120], ['oil', 1, 100]]);
  assert.equal(withAdded(lines, dal, 99)[0]!.qty, 5);
  assert.deepEqual(withAdded([], { ...dal, sellable_qty: 0 }, 1), []);
});

test('changing and removing touch one line only; zero removes it', () => {
  const lines = withAdded(withAdded([], dal, 1), oil, 1);
  assert.deepEqual(withQty(lines, 'dal', 4).map((l) => l.qty), [4, 1]);
  assert.deepEqual(withQty(lines, 'dal', 0).map((l) => l.store_product_id), ['oil']);
  assert.deepEqual(without(lines, 'oil').map((l) => l.store_product_id), ['dal']);
});

test('a browser that will not save still gives this tab a working cart', () => {
  const cart = guestCart(() => {
    throw new Error('blocked');
  });
  cart.change((l) => withAdded(l, dal, 1));
  cart.change((l) => withAdded(l, oil, 1));
  assert.deepEqual(cart.read().map((l) => l.store_product_id), ['dal', 'oil']);
});

test('a damaged saved cart reads as empty', () => {
  for (const raw of ['{', '{"a":1}', 'null', '[null,{"qty":1}]']) {
    assert.deepEqual(guestCart(() => ({ getItem: () => raw, setItem: () => undefined })).read(), []);
  }
});
