import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_NOTE,
  MAX_PHOTO_BYTES,
  buildReturnPayload,
  checkPhotoFile,
  checkPhotoSize,
  clampQty,
  emailRepliesReach,
  shortName,
  validateReturn,
  type ReturnDraft,
} from '../src/lib/store/return-rules.ts';
import { LIMITS } from '../src/lib/store/limits.ts';
import type { ReturnOptions } from '../src/lib/store/types.ts';

const options: ReturnOptions = {
  eligible: true,
  reason: null,
  window_hours: 48,
  closes_at: null,
  reasons: ['damaged', 'leaking', 'wrong_item', 'expired', 'defective'],
  photos_required: true,
  lines: [
    { sku_id: 'oil', name: 'Mustard Oil 1L', qty: 2, returnable_qty: 2 },
    { sku_id: 'dal', name: 'Toor Dal 1kg', qty: 1, returnable_qty: 0 },
  ],
};

const draft = (over: Partial<ReturnDraft> = {}): ReturnDraft => ({
  kind: 'return',
  reason: 'damaged',
  note: '',
  qty: { oil: 1 },
  photoKeys: ['k1'],
  photosPending: 0,
  ...over,
});

test('a complete request is valid', () => {
  assert.equal(validateReturn(draft(), options), null);
});

test('each missing piece gets its own sentence', () => {
  assert.match(validateReturn(draft({ reason: '' }), options) ?? '', /what went wrong/);
  assert.match(validateReturn(draft({ qty: {} }), options) ?? '', /at least one item/);
  assert.match(validateReturn(draft({ photoKeys: [] }), options) ?? '', /at least one photo/);
  assert.match(validateReturn(draft({ photosPending: 1 }), options) ?? '', /finish uploading/);
  assert.match(validateReturn(draft({ note: 'x'.repeat(MAX_NOTE + 1) }), options) ?? '', /too long/);
  assert.match(validateReturn(draft({ photoKeys: Array(7).fill('k') }), options) ?? '', /at most 6/);
});

test('more units than can be returned is refused by name', () => {
  assert.match(validateReturn(draft({ qty: { oil: 3 } }), options) ?? '', /Mustard Oil 1L: only 2/);
  assert.match(validateReturn(draft({ qty: { dal: 1 } }), options) ?? '', /Toor Dal 1kg: only 0/);
});

test('the request body has only chosen lines, a clamped quantity and a trimmed note', () => {
  const body = buildReturnPayload(draft({ qty: { oil: 9, dal: 1 }, note: '  cap cracked  ', kind: 'replacement' }), options);
  assert.deepEqual(body, {
    kind: 'replacement',
    reason: 'damaged',
    note: 'cap cracked',
    lines: [{ sku_id: 'oil', qty: 2 }],
    photo_keys: ['k1'],
  });
  assert.equal('note' in buildReturnPayload(draft({ note: '   ' }), options), false);
});

test('quantity is clamped to what can be returned, junk becomes zero', () => {
  assert.equal(clampQty(5, 2), 2);
  assert.equal(clampQty(-1, 2), 0);
  assert.equal(clampQty(1.9, 2), 1);
  assert.equal(clampQty(Number.NaN, 2), 0);
  assert.equal(clampQty(3, 0), 0);
});

test('photo files: type by content type or, for HEIC with no type, by extension', () => {
  assert.equal(checkPhotoFile({ name: 'a.jpg', type: 'image/jpeg', size: 10 }), null);
  assert.equal(checkPhotoFile({ name: 'IMG_1.HEIC', type: '', size: 10 }), null);
  assert.equal(checkPhotoFile({ name: 'a.heif', type: 'image/heif', size: 10 }), null);
  assert.match(checkPhotoFile({ name: 'a.gif', type: 'image/gif', size: 10 }) ?? '', /not a photo we accept/);
  assert.match(checkPhotoFile({ name: 'doc.pdf', type: 'application/pdf', size: 10 }) ?? '', /not a photo we accept/);
  assert.match(checkPhotoFile({ name: 'a.jpg', type: 'image/jpeg', size: 0 }) ?? '', /empty/);
});

test('photo size limit is 8 MB', () => {
  assert.equal(checkPhotoSize({ name: 'a.jpg', size: MAX_PHOTO_BYTES }), null);
  assert.match(checkPhotoSize({ name: 'a.jpg', size: MAX_PHOTO_BYTES + 1 }) ?? '', /8 MB/);
});

test('long file names are shortened but keep their extension', () => {
  const n = shortName('a-very-long-photo-name-from-my-phone-camera-roll.jpeg', 20);
  assert.ok(n.length <= 20);
  assert.ok(n.endsWith('.jpeg'));
  assert.equal(shortName('a.jpg'), 'a.jpg');
});

test('support and return emails reach only a verified address', () => {
  assert.equal(emailRepliesReach({ email_verified: true }), true);
  assert.equal(emailRepliesReach({ email_verified: false }), false);
  // Nothing known about the account: do not promise less than we did before.
  assert.equal(emailRepliesReach(null), true);
  assert.equal(emailRepliesReach({}), true);
});

test('the form lengths are the ones the server enforces', () => {
  assert.equal(LIMITS.name, 100);
  assert.equal(LIMITS.addressLine, 200);
  assert.equal(LIMITS.city, 80);
  assert.equal(LIMITS.password, 128);
  assert.equal(LIMITS.couponCode, 40);
  assert.equal(LIMITS.qty, 1000);
  assert.equal(LIMITS.savedAddresses, 20);
  assert.equal(MAX_NOTE, 1000);
});
