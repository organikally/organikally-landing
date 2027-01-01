import assert from 'node:assert/strict';
import { test } from 'node:test';
import { topicArt } from '../src/lib/store/help-topics.ts';

test('every kind of request has a painting, complaints and unknown ones included', () => {
  assert.equal(topicArt('delivery'), 'help-delivery');
  assert.equal(topicArt('return_refund'), 'step-money');
  assert.equal(topicArt('grievance'), 'help-postbox');
  assert.equal(topicArt('something-new'), 'help-postbox');
});
