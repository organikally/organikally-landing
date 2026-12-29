import test from 'node:test';
import assert from 'node:assert/strict';
import { clubRefreshMs, nextWait, paidHere } from '../src/lib/store/club-wait.ts';
import type { MembershipView } from '../src/lib/store/types.ts';

const MIN = 60_000;
const view = (id: string | null, pending?: boolean) =>
  ({ is_member: id !== null, membership: id ? { id } : null, pending_purchase: pending }) as MembershipView;

test('nothing is awaited until the server or this page saw a payment', () => {
  assert.equal(nextWait(null, view(null), 0), null);
  assert.equal(nextWait(null, view('m1'), 0), null);
  assert.ok(nextWait(null, view(null, true), 0));
});

test('paid on this page: believed until the membership starts, for half an hour at most', () => {
  const wait = paidHere(view(null), 0);
  assert.equal(nextWait(wait, view(null), 5 * MIN), wait);
  assert.equal(nextWait(wait, view('m1'), 5 * MIN), null);
  assert.equal(nextWait(wait, view(null), 30 * MIN), null);
  assert.equal(nextWait(wait, view(null, true), 90 * MIN), wait, 'the server still knows of it');
});

test('a renewal is over only when a new membership runs', () => {
  const wait = paidHere(view('m1'), 0);
  assert.equal(nextWait(wait, view('m1'), MIN), wait);
  assert.equal(nextWait(wait, view('m2'), MIN), null);
});

test('asks every 10 seconds, then every 30 after three minutes', () => {
  const wait = paidHere(view(null), 0);
  assert.equal(clubRefreshMs(null, 0), null);
  assert.equal(clubRefreshMs(wait, MIN), 10_000);
  assert.equal(clubRefreshMs(wait, 3 * MIN), 30_000);
});
