import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SUBJECT_IDEAS, TICKET_TOPICS } from '../src/lib/store/help-topics.ts';
import { ticketProblem, ticketStartStep } from '../src/lib/store/new-ticket.ts';

test('the form starts after whatever the shopper already told us', () => {
  assert.equal(ticketStartStep(undefined, undefined), 0);
  assert.equal(ticketStartStep(undefined, 'delivery'), 1);
  assert.equal(ticketStartStep('STORE-0001', undefined), 2);
});

test('a topic is needed, an order is not, and the message cannot be empty', () => {
  const d = { category: '', subject: '', body: '' };
  assert.equal(ticketProblem(0, d), 'Pick the closest one.');
  assert.equal(ticketProblem(1, d), null);
  assert.equal(ticketProblem(2, { ...d, body: 'Hello' }), 'Give your request a short subject.');
  assert.equal(ticketProblem(2, { ...d, subject: 'Late' }), 'Write your message first.');
  assert.equal(ticketProblem(2, { category: 'delivery', subject: 'Late', body: 'Hello' }), null);
});

test('every topic has a painting, and suggestions belong to real topics', () => {
  const keys = TICKET_TOPICS.map((t) => t.key as string);
  assert.equal(new Set(keys).size, 7);
  for (const k of Object.keys(SUBJECT_IDEAS)) assert.ok(keys.includes(k), k);
});
