import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chatDays, chatState } from '../src/lib/store/ticket-chat.ts';

const msg = (id: string, at: Date) => ({ id, author: 'customer' as const, body: id, at: at.toISOString() });

test('messages are grouped by day, naming today and yesterday', () => {
  const now = new Date(2027, 0, 1, 15, 0);
  const days = chatDays(
    [msg('a', new Date(2026, 11, 28, 9)), msg('b', new Date(2026, 11, 31, 23)), msg('c', new Date(2027, 0, 1, 1)), msg('d', new Date(2027, 0, 1, 2))],
    now,
  );
  assert.deepEqual(days.map((d) => d.label), ['28 December 2026', 'Yesterday', 'Today']);
  assert.deepEqual(days[2]!.messages.map((m) => m.id), ['c', 'd']);
});

test('the line under the chat says whose turn it is', () => {
  assert.equal(chatState('open', 'customer')!.title, 'Your message is with us');
  assert.equal(chatState('open', 'staff'), null);
  assert.equal(chatState('awaiting_customer', 'staff'), null);
  assert.equal(chatState('resolved', 'staff')!.title, 'Marked as solved');
  assert.equal(chatState('closed', 'customer')!.title, 'This request is closed');
});
