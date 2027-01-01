import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RETURN_STEPS, stepProblem, type ReturnDraft } from '../src/lib/store/return-rules.ts';
import type { ReturnOptions } from '../src/lib/store/types.ts';

const options: ReturnOptions = {
  eligible: true,
  reason: null,
  window_hours: 48,
  closes_at: null,
  reasons: ['damaged', 'leaking'],
  photos_required: true,
  lines: [{ sku_id: 'a', name: 'Toor Dal', qty: 2, returnable_qty: 1 }],
};
const empty: ReturnDraft = { kind: 'return', reason: '', note: '', qty: {}, photoKeys: [], photosPending: 0 };
const full: ReturnDraft = { ...empty, reason: 'damaged', qty: { a: 1 }, photoKeys: ['k'] };

test('there are four steps', () => {
  assert.equal(RETURN_STEPS.length, 4);
});

test('each step asks only for its own answer', () => {
  assert.equal(stepProblem(0, empty, options), 'Tap the pack that has the problem.');
  assert.equal(stepProblem(0, { ...empty, qty: { a: 1 } }, options), null);
  assert.equal(stepProblem(1, { ...empty, qty: { a: 1 } }, options), 'Choose what went wrong.');
  assert.equal(stepProblem(1, { ...empty, reason: 'leaking' }, options), null);
  assert.match(stepProblem(2, empty, options)!, /at least one photo/);
  assert.match(stepProblem(2, { ...full, photosPending: 1 }, options)!, /finish uploading/);
  assert.equal(stepProblem(2, full, options), null);
});

test('the last step checks the whole request before sending', () => {
  assert.equal(stepProblem(3, full, options), null);
  assert.match(stepProblem(3, { ...full, qty: { a: 2 } }, options)!, /only 1 can still be returned/);
});
