import assert from 'node:assert/strict';
import { test } from 'node:test';
import { returnHeadline, returnHero, returnPath, returnSteps } from '../src/lib/store/return-progress.ts';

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

const money = (p: number) => `Rs ${p / 100}`;
const base = { kind: 'return' as const, refunded_paise: 0, refund_pending_paise: 0, rejection_reason: null };

test('the top of the page never promises money the server has not named', () => {
  for (const status of ['requested', 'approved', 'received'] as const) {
    assert.doesNotMatch(returnHero({ ...base, status }, money).title, /Rs/);
  }
  assert.equal(returnHero({ ...base, status: 'refunded', refunded_paise: 21000 }, money).title, 'Rs 210 refunded');
  assert.equal(
    returnHero({ ...base, status: 'received', refund_pending_paise: 21000 }, money).title,
    'Rs 210 is on its way',
  );
});

test('a refusal says why, and wins over anything else', () => {
  const hero = returnHero({ ...base, status: 'rejected', rejection_reason: 'Seal was opened' }, money);
  assert.equal(hero.title, 'We could not approve this');
  assert.equal(hero.text, 'Reason: Seal was opened');
});

test('the path dates only the steps already taken', () => {
  const path = returnPath({
    kind: 'return',
    status: 'approved',
    created_at: '2027-01-01T10:00:00Z',
    timeline: [{ status: 'approved', at: '2027-01-02T10:00:00Z' }],
  })!;
  assert.deepEqual(path.map((s) => s.at), ['2027-01-01T10:00:00Z', '2027-01-02T10:00:00Z', null, null]);
  assert.equal(returnPath({ kind: 'return', status: 'cancelled', created_at: '', timeline: [] }), null);
});
