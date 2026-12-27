import test from 'node:test';
import assert from 'node:assert/strict';
import {
  categoryHref,
  categoryIntro,
  categoryRedirect,
  categorySlug,
  findCategory,
  slugify,
} from '../src/lib/store/categories.ts';

const cats = [
  { key: 'Oils', label: 'Oils', count: 5, slug: 'oils' },
  { key: 'Ghee & Honey', label: 'Ghee & Honey', count: 2 }, // the older server: no slug
];

test('slugify follows the server rule', () => {
  assert.equal(slugify('Oils'), 'oils');
  assert.equal(slugify(' Ghee & Honey '), 'ghee-honey');
  assert.equal(slugify('Pickles  &  Preserves!'), 'pickles-preserves');
  assert.equal(slugify('---'), 'product');
  assert.equal(slugify(''), 'product');
});

test('a row without a slug (older server) gets one worked out from its key', () => {
  assert.equal(categorySlug(cats[0]!), 'oils');
  assert.equal(categorySlug(cats[1]!), 'ghee-honey');
});

test('category addresses end in a slash and are always the clean slug', () => {
  assert.equal(categoryHref('Oils'), '/store/category/oils/');
  assert.equal(categoryHref('Ghee & Honey'), '/store/category/ghee-honey/');
});

test('any spelling finds the same category', () => {
  assert.equal(findCategory(cats, 'oils')?.key, 'Oils');
  assert.equal(findCategory(cats, 'OILS')?.key, 'Oils');
  assert.equal(findCategory(cats, 'ghee-honey')?.key, 'Ghee & Honey');
  assert.equal(findCategory(cats, 'spices'), undefined);
});

test('an old ?category= link redirects to the category page and keeps the other filters', () => {
  assert.equal(categoryRedirect(cats, { category: 'Oils' }), '/store/category/oils/');
  assert.equal(
    categoryRedirect(cats, { category: 'oils', sort: 'price_asc', max_price: '500', page: '2' }),
    '/store/category/oils/?sort=price_asc&max_price=500&page=2',
  );
  assert.equal(categoryRedirect(cats, { category: ['Ghee & Honey', 'x'], q: 'ghee' }), '/store/category/ghee-honey/?q=ghee');
});

test('no redirect without a category, or for one we do not list', () => {
  assert.equal(categoryRedirect(cats, {}), null);
  assert.equal(categoryRedirect(cats, { category: '' }), null);
  assert.equal(categoryRedirect(cats, { category: 'Spices' }), null);
  assert.equal(categoryRedirect([], { category: 'Oils' }), null);
});

test('the intro uses the approved line for a known category and a plain factual line otherwise', () => {
  assert.match(categoryIntro('Oils', 'oils', 5), /cold-pressed/i);
  assert.equal(categoryIntro('Spices', 'spices', 1), 'Spices from Organikally: 1 product, each with its own page, price and delivery check.');
  assert.match(categoryIntro('Spices', 'spices', 3), /3 products/);
});
