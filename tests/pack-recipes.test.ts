import assert from 'node:assert/strict';
import test from 'node:test';
import { cooksLike, usedIn } from '../src/lib/recipes/shelf.ts';

test('a recipe line finds the pack we sell for it, in order', () => {
  assert.deepEqual(
    usedIn([{ items: ['1 cup rajma, soaked', '2 tbsp mustard oil', '1 onion, chopped'] }]),
    ['organic-rajma-kidney-beans-1kg', 'cold-pressed-yellow-mustard-oil-1l', undefined],
  );
});

test('another size or kind of the same thing shows the same recipes', () => {
  assert.equal(cooksLike('cold-pressed-yellow-mustard-oil-5l'), 'cold-pressed-yellow-mustard-oil-1l');
  assert.equal(cooksLike('rajma-red-small-jammu-1kg'), 'organic-rajma-kidney-beans-1kg');
  assert.equal(cooksLike('desi-khand-raw-cane-sugar-1kg'), 'desi-khand-raw-cane-sugar-1kg');
});
