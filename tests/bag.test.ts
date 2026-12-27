import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bagFor, packsFor } from '../src/components/market/bag.ts';

const pack = (slug: string, over = {}) => ({ slug, in_stock: true, members_only: false, sellable_qty: 50, max_qty_per_order: null, ...over });
const shelf = (over: Record<string, object> = {}) =>
  Object.fromEntries(
    ['organic-toor-arhar-dal-1kg', 'organic-moong-dal-split-1kg', 'organic-chana-dal-1kg', 'organic-rajma-kidney-beans-1kg', 'organic-urad-dal-whole-black-1kg', 'masoor-malka-1kg', 'cold-pressed-yellow-mustard-oil-1l'].map((s) => [s, pack(s, over[s])]),
  ) as never;

test('packs follow the daily plate for 15 days', () => {
  assert.deepEqual([2, 4, 6].map((n) => packsFor(n as 2)), [
    { dal: 3, oil: 1 },
    { dal: 5, oil: 2 },
    { dal: 8, oil: 3 },
  ]);
});

test('the bag holds exactly the packs needed', () => {
  assert.deepEqual(bagFor(2, shelf())?.map((l) => l.qty), [1, 1, 1, 1]);
  assert.deepEqual(bagFor(4, shelf())?.map((l) => l.qty), [2, 1, 1, 1, 2]);
  assert.deepEqual(bagFor(6, shelf())?.map((l) => l.qty), [2, 2, 2, 1, 1, 3]);
});

test('a sold out dal is replaced by the next one', () => {
  const bag = bagFor(6, shelf({ 'organic-moong-dal-split-1kg': { in_stock: false } }));
  assert.ok(bag?.some((l) => l.product.slug === 'masoor-malka-1kg'));
  assert.equal(bag?.reduce((n, l) => n + l.qty, 0), 11);
});

test('no bag is offered when it cannot be filled', () => {
  assert.equal(bagFor(4, shelf({ 'cold-pressed-yellow-mustard-oil-1l': { sellable_qty: 1 } })), null);
  assert.equal(bagFor(2, {}), null);
});
