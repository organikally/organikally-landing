import test from 'node:test';
import assert from 'node:assert/strict';
import { closeConfirmed, endSentence, looksLikeEmail, passwordOk, phoneProblem, readDueDate } from '../src/lib/store/account-rules.ts';
import { readListingFilters } from '../src/lib/store/listing-query.ts';

test('password rule matches the server: 8 characters and 3 of 4 kinds', () => {
  assert.equal(passwordOk('Passw0rd'), true);
  assert.equal(passwordOk('passw0rd!'), true);
  assert.equal(passwordOk('password'), false);
  assert.equal(passwordOk('Pw0!'), false);
  assert.equal(passwordOk('PASSWORD1'), false);
});

test('phone: blank is fine (it clears the number); otherwise 7 to 15 digits and only + - ( ) space', () => {
  assert.equal(phoneProblem(''), null);
  assert.equal(phoneProblem('   '), null);
  assert.equal(phoneProblem('+91 99900-01111'), null);
  assert.ok(phoneProblem('12345'));
  assert.ok(phoneProblem('9990001111abc'));
  assert.ok(phoneProblem('1'.repeat(16)));
});

test('email check is loose on purpose; the server decides', () => {
  assert.equal(looksLikeEmail('a@x.com'), true);
  assert.equal(looksLikeEmail('a@x'), false);
  assert.equal(looksLikeEmail('a x@y.com'), false);
});

test('closing the account needs the word typed', () => {
  assert.equal(closeConfirmed('CLOSE'), true);
  assert.equal(closeConfirmed(' close '), true);
  assert.equal(closeConfirmed('clos'), false);
  assert.equal(closeConfirmed(''), false);
});

test('only a real date is shown on the closing page', () => {
  assert.ok(readDueDate('2027-01-23T10:00:00+00:00'));
  assert.equal(readDueDate('soon'), null);
  assert.equal(readDueDate(''), null);
  assert.equal(readDueDate(null), null);
});

test('listing filters from the address', () => {
  const f = readListingFilters({ min_price: '100', max_price: 'x', availability: 'in_stock', q: 'ghee', sort: 'price_asc', page: '3' });
  assert.equal(f.min_price, 100);
  assert.equal(f.max_price, undefined);
  assert.equal(f.availability, 'in_stock');
  assert.equal(f.q, 'ghee');
  assert.equal(f.sort, 'price_asc');
  assert.equal(f.page, 3);
  const g = readListingFilters({ sort: 'weird', page: '-4' });
  assert.equal(g.sort, undefined);
  assert.equal(g.page, 1);
  assert.equal(g.availability, 'all');
});

test('a server sentence is closed with a full stop before more text is added to it', () => {
  assert.equal(endSentence('If that address can be used, we sent a link to it'), 'If that address can be used, we sent a link to it.');
  assert.equal(endSentence('Done.'), 'Done.');
  assert.equal(endSentence('Really?'), 'Really?');
  assert.equal(endSentence('  spaced  '), 'spaced.');
});
