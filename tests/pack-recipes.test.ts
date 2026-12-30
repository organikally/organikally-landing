import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { cookedWith, cooksLike, usedIn } from '../src/lib/recipes/shelf.ts';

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

test('store recipes come before guides, and those where the pack matters most come first', () => {
  const oil = 'cold-pressed-yellow-mustard-oil-1l';
  const dal = 'organic-toor-arhar-dal-1kg';
  const recipes = [
    { card: 'guide, oil first', packs: [oil], guide: true },
    { card: 'store, oil second', packs: [dal, oil], guide: false },
    { card: 'store, no oil', packs: [dal], guide: false },
    { card: 'store, names nothing', packs: [], guide: false },
    { card: 'guide, oil third', packs: [undefined, dal, oil], guide: true },
    { card: 'store, oil first', packs: [oil, dal], guide: false },
    { card: 'store, oil first too', packs: [oil], guide: false },
  ];
  const wanted = [
    'store, oil first',
    'store, oil first too',
    'store, oil second',
    'guide, oil first',
    'guide, oil third',
  ];
  assert.deepEqual(cookedWith(oil, recipes), wanted);
  assert.deepEqual(cookedWith('cold-pressed-yellow-mustard-oil-5l', recipes), wanted);
  assert.deepEqual(cookedWith('a-pack-in-no-recipe', recipes), []);
});

test('a product page picks its recipes from the list, without opening each one', () => {
  const source = readFileSync(new URL('../src/lib/recipes/index.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /getRecipe\(/);
});
