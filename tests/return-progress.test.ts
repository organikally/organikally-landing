import assert from 'node:assert/strict';
import { test } from 'node:test';
import { returnHeadline, returnSteps } from '../src/lib/store/return-progress.ts';

const marks = (steps: ReturnType<typeof returnSteps>) =>
  steps!.map((s) => (s.done ? 'done' : s.now ? 'now' : 'next')).join(' ');

test('a new request is sent and being checked, never shown as approved', () => {
  assert.equal(marks(returnSteps('return', 'requested')), 'done now next next');
  assert.equal(returnSteps('return', 'requested')![1]!.label, 'Checking');
  assert.equal(returnSteps('return', 'approved')![1]!.label, 'Approved');
});

test('a refunded request has every step behind it and ends in Refunded', () => {
  assert.equal(marks(returnSteps('return', 'refunded')), 'done done done done');
  assert.equal(returnSteps('return', 'refunded')![3]!.label, 'Refunded');
});

test('a replacement ends in Replaced', () => {
  assert.equal(returnSteps('replacement', 'approved')![3]!.label, 'Replaced');
  assert.equal(marks(returnSteps('replacement', 'approved')), 'done done now next');
});

test('a refused or withdrawn request shows no path', () => {
  assert.equal(returnSteps('return', 'rejected'), null);
  assert.equal(returnSteps('return', 'cancelled'), null);
});

test('the headline names the first pack and counts the rest', () => {
  assert.equal(returnHeadline({ kind: 'return', lines: [{ name: 'Toor Dal 1kg' }] }), 'Refund for Toor Dal 1kg');
  assert.equal(
    returnHeadline({ kind: 'replacement', lines: [{ name: 'Rajma' }, { name: 'Gur' }] }),
    'Replacement for Rajma and 1 more',
  );
  assert.equal(returnHeadline({ kind: 'return', lines: [] }), 'Refund');
});
