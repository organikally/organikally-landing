import test from 'node:test';
import assert from 'node:assert/strict';
import { loginUrlFor, safeNext } from '../src/lib/store/safe-next.ts';

test('a path on this site, with its query, is kept', () => {
  assert.equal(safeNext('/store/orders/STORE-0042/?pay=1'), '/store/orders/STORE-0042/?pay=1');
  assert.equal(safeNext('/store/support/TKT-0003/'), '/store/support/TKT-0003/');
});

test('anything that could leave the site falls back', () => {
  for (const bad of [
    'https://evil.example/',
    '//evil.example',
    '/\\evil.example',
    'javascript:alert(1)',
    'store/orders/',
    '/store/x\n/y',
    '',
    null,
    undefined,
  ]) {
    assert.equal(safeNext(bad as string | null | undefined), '/store/account/', String(bad));
  }
});

test('it never bounces back into sign in or sign up', () => {
  assert.equal(safeNext('/store/login/?next=/x'), '/store/account/');
  assert.equal(safeNext('/store/signup/'), '/store/account/');
});

test('the fragment is dropped and a custom fallback is used', () => {
  assert.equal(safeNext('/store/orders/#top'), '/store/orders/');
  assert.equal(safeNext('http://x', '/store/'), '/store/');
});

test('the sign-in address remembers the page and its query string', () => {
  assert.equal(
    loginUrlFor('/store/orders/STORE-0042/', '?pay=1'),
    '/store/login/?next=%2Fstore%2Forders%2FSTORE-0042%2F%3Fpay%3D1',
  );
  assert.equal(loginUrlFor('/store/support/TKT-0003/'), '/store/login/?next=%2Fstore%2Fsupport%2FTKT-0003%2F');
});

test('round trip: what the login page reads back is the original place', () => {
  const url = loginUrlFor('/store/orders/STORE-0042/', '?rate=1');
  const next = new URL(url, 'https://organikaly.com').searchParams.get('next');
  assert.equal(safeNext(next), '/store/orders/STORE-0042/?rate=1');
});
