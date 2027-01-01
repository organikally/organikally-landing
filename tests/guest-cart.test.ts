import test from 'node:test';
import assert from 'node:assert/strict';
import { guestCart, limitNote, lineProblem, mostAllowed, withAdded, withFresh, withQty, without, type AddInput } from '../src/lib/store/guest-cart.ts';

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

test('a line says when it is full, and what stops it being bought', () => {
  const line = { qty: 2, sellable_qty: 5, max_qty_per_order: 2, in_stock: true };
  assert.equal(limitNote(line), 'Limit of 2 per order.');
  assert.equal(limitNote({ ...line, max_qty_per_order: null, sellable_qty: 2 }), 'That is all we have right now.');
  assert.equal(limitNote({ ...line, qty: 1 }), null);
  assert.equal(lineProblem(line, false), null);
  assert.match(lineProblem({ ...line, qty: 4 }, false)!, /Only 2/);
  assert.match(lineProblem({ ...line, in_stock: false }, false)!, /Sold out/);
  assert.match(lineProblem({ ...line, members_only: true }, false)!, /Club/);
  assert.equal(lineProblem({ ...line, members_only: true }, true), null);
});

test('fresh facts change a line but never its number; only a gone product leaves', () => {
  const lines = withAdded(withAdded(withAdded([], dal, 3), oil, 1), { ...dal, store_product_id: 'atta' }, 1);
  const next = withFresh(lines, new Map([['dal', { ...dal, unit_price_paise: 150, sellable_qty: 1 }], ['oil', null]]));
  assert.deepEqual(next.map((l) => [l.store_product_id, l.qty, l.unit_price_paise]), [['dal', 3, 150], ['atta', 1, 100]]);
});
