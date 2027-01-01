import assert from 'node:assert/strict';
import { test } from 'node:test';
import { passwordOk, passwordParts } from '../src/lib/store/account-rules.ts';

test('the two ticks agree with the rule that is enforced', () => {
  for (const pw of ['', 'short1A', 'alllowercase', 'lower1234', 'Lower1234', 'abcd-1234', 'ABCDEFG!']) {
    const { long, mixed } = passwordParts(pw);
    assert.equal(long && mixed, passwordOk(pw), pw);
  }
  assert.deepEqual(passwordParts('Ab1'), { long: false, mixed: true });
});
