import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EMPTY_COMPLAINT, complaintPayload, complaintProblem, subjectRoom, withContact } from '../src/lib/store/complaint.ts';

const full = { ...EMPTY_COMPLAINT, topic: 'delivery', subject: ' Late parcel ', body: 'Still not here.', name: 'Aarti', email: 'a@example.com' };

test('each step says what is missing before moving on', () => {
  assert.equal(complaintProblem(0, EMPTY_COMPLAINT), 'Pick the closest one.');
  assert.equal(complaintProblem(1, { ...full, subject: ' ' }), 'Say in a few words what went wrong.');
  assert.equal(complaintProblem(1, { ...full, body: '' }), 'Write your complaint.');
  assert.equal(complaintProblem(2, { ...full, email: 'aarti' }), 'Write your email address, so we can reply.');
  for (const step of [0, 1, 2]) assert.equal(complaintProblem(step, full), null);
});

test('the team sees the topic in the subject, within the length the server takes', () => {
  assert.equal(complaintPayload(full).subject, 'Delivery: Late parcel');
  assert.equal(complaintPayload({ ...full, topic: 'other' }).subject, 'Late parcel');
  assert.equal(complaintPayload({ ...full, subject: 'x'.repeat(200) }).subject.length, 160);
  assert.equal(subjectRoom('delivery'), 150);
  assert.equal(complaintPayload(full).order_code, undefined);
});

test('a signed-in customer is filled in, without overwriting what they typed', () => {
  const me = { name: 'Aarti', email: 'a@example.com', phone: null };
  assert.equal(withContact(EMPTY_COMPLAINT, me).email, 'a@example.com');
  assert.equal(withContact({ ...EMPTY_COMPLAINT, email: 'b@example.com' }, me).email, 'b@example.com');
  assert.equal(withContact(EMPTY_COMPLAINT, null).name, '');
});
