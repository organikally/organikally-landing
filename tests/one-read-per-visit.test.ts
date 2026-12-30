// One visit asks the store server for the same thing once. The header, the page and the footer
// each need the category list; before this, one shop visit made 16 requests for 6 answers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const out = JSON.parse(
  execFileSync(
    process.execPath,
    [
      '--conditions=react-server',
      '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',
      new URL('./support/one-visit.ts', import.meta.url).pathname,
    ],
    { encoding: 'utf8' },
  ),
);

test('the same read is made once in a visit, also between the strict and the forgiving reader', () => {
  assert.deepEqual(out.first, ['/store/categories']);
});

test('the next visit asks again: nothing is carried over', () => {
  assert.deepEqual(out.second, ['/store/categories']);
});

test('each part of the page has its own copy', () => {
  assert.deepEqual(out.copies, ['Oils']);
});

test('different questions stay different, and a fresh product read is never swapped for a kept one', () => {
  assert.deepEqual(out.different.sort(), [
    '/store/products/oil',
    '/store/products/oil',
    '/store/products?category=Oils',
    '/store/products?page_size=100',
  ]);
});

test('a failure keeps its meaning for each reader, and is forgotten by the next visit', () => {
  assert.deepEqual(out.failing.result, ['fulfilled', 503]);
  assert.equal(out.after, 1);
});
