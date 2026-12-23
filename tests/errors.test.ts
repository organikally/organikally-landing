import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractDetail,
  isNewOrderNeededMessage,
  isTooManyUnpaidMessage,
  isUncertainStatus,
  statusMessage,
} from '../src/lib/store/errors.ts';

test('a plain sentence from the server is shown as it is', () => {
  assert.equal(
    extractDetail({ detail: 'Mustard Oil 1L is out of stock' }, 409),
    'Mustard Oil 1L is out of stock',
  );
});

test('a bare HTTP reason phrase is replaced by a sentence', () => {
  assert.equal(extractDetail({ detail: 'Not Found' }, 404), 'We could not find that.');
  assert.equal(extractDetail({ detail: 'Internal Server Error' }, 500), statusMessage(500));
});

test('a machine code never reaches the customer', () => {
  assert.equal(extractDetail({ detail: 'order_not_found' }, 404), 'We could not find that.');
  assert.equal(extractDetail({ detail: 'ERR_LIMIT' }, 409), statusMessage(409));
});

test('validation errors name the field and drop the "Value error" prefix', () => {
  const body = {
    detail: [
      { loc: ['body', 'subject'], msg: 'String should have at most 160 characters', type: 'string_too_long' },
      { loc: ['body', 'photo_keys'], msg: 'Value error, At least one photo', type: 'value_error' },
    ],
  };
  assert.equal(
    extractDetail(body, 422),
    'Subject: String should have at most 160 characters. Photo keys: At least one photo',
  );
});

test('the structured business-settings error shows its message and first reason', () => {
  const body = { detail: { message: 'Some details are not valid', errors: { gstin: 'GSTIN is not valid' } } };
  assert.equal(extractDetail(body, 422), 'Some details are not valid: GSTIN is not valid');
});

test('a detail object with only a message works', () => {
  assert.equal(extractDetail({ detail: { message: 'Try later' } }, 409), 'Try later');
});

test('rate limiting always gets the friendly sentence', () => {
  assert.equal(
    extractDetail({ detail: 'Too many requests, slow down' }, 429),
    'Too many attempts. Please wait a minute and try again.',
  );
});

test('a refused token reads as an ended session, a wrong password stays specific', () => {
  assert.equal(extractDetail({ detail: 'Not authenticated' }, 401), 'Your session has ended. Please sign in again.');
  assert.equal(extractDetail({ detail: 'Invalid email or password' }, 401), 'Invalid email or password');
});

test('no body at all falls back to the status sentence', () => {
  assert.equal(extractDetail(null, 502), statusMessage(502));
  assert.equal(extractDetail('<html>bad gateway</html>', 502), statusMessage(502));
  assert.equal(
    extractDetail(undefined, 413),
    'That is too large to send. Please shorten it, or choose a smaller file, and try again.',
  );
});

test('very long messages are cut', () => {
  const long = 'x '.repeat(400);
  assert.ok(extractDetail({ detail: long }, 409).length <= 300);
});

test('uncertain means we cannot know whether the server acted', () => {
  assert.equal(isUncertainStatus(0), true);
  assert.equal(isUncertainStatus(408), true);
  assert.equal(isUncertainStatus(500), true);
  assert.equal(isUncertainStatus(502), true);
  assert.equal(isUncertainStatus(400), false);
  assert.equal(isUncertainStatus(409), false);
  assert.equal(isUncertainStatus(422), false);
});

test('a value the server found too long says how long it may be, in the form\'s own words', () => {
  const body = {
    detail: [
      { loc: ['body', 'shipping_address', 'line1'], msg: 'String should have at most 200 characters', type: 'string_too_long', ctx: { max_length: 200 } },
      { loc: ['body', 'shipping_address', 'name'], msg: 'String should have at most 100 characters', type: 'string_too_long', ctx: { max_length: 100 } },
    ],
  };
  assert.equal(
    extractDetail(body, 422),
    'Address line 1 must be 200 characters or fewer. Name must be 100 characters or fewer',
  );
});

test('a too-long value with no field name still reads as a sentence', () => {
  const body = { detail: [{ loc: ['body', 'body'], msg: 'String should have at most 4000 characters', type: 'string_too_long', ctx: { max_length: 4000 } }] };
  assert.equal(extractDetail(body, 422), 'That text must be 4000 characters or fewer');
});

test('a list that is too long names its limit', () => {
  const body = { detail: [{ loc: ['body', 'items'], msg: 'List should have at most 100 items', type: 'too_long', ctx: { max_length: 100 } }] };
  assert.equal(extractDetail(body, 422), 'Items can have at most 100 entries');
});

test('the refusals that point at a next step are recognised', () => {
  assert.equal(
    isTooManyUnpaidMessage('You already have 5 unpaid orders. Pay for or cancel one before placing another'),
    true,
  );
  assert.equal(isTooManyUnpaidMessage('Mustard Oil 1L is out of stock'), false);
  assert.equal(isNewOrderNeededMessage('This order expired a while ago; please place a new order'), true);
  assert.equal(isNewOrderNeededMessage('Your bank is still confirming a payment for this order.'), false);
});

test('the server\'s new plain cancel and refund sentences are shown as they are', () => {
  assert.equal(extractDetail({ detail: 'This order can no longer be cancelled.' }, 409), 'This order can no longer be cancelled.');
  const refundLost = 'Your refund is still being confirmed. Please check back in a few minutes.';
  assert.equal(extractDetail({ detail: refundLost }, 502), refundLost);
});
