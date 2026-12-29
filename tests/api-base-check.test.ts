import test from 'node:test';
import assert from 'node:assert/strict';
import { apiBaseProblems, assertApiBase, isLocalAddress } from '../scripts/api-base-check.mjs';

const LIVE = { VERCEL_ENV: 'production' };

test('local addresses are recognised', () => {
  for (const a of ['http://localhost:8000/api/v1', 'http://127.0.0.1:8000', 'http://0.0.0.0:3000', 'http://[::1]:8000', 'http://shop.localhost']) {
    assert.equal(isLocalAddress(a), true, a);
  }
  for (const a of ['https://api.organikaly.com/api/v1', 'https://localhost.example.com', '', undefined]) {
    assert.equal(isLocalAddress(a), false, String(a));
  }
});

test('a live build with both addresses set to the real server is fine', () => {
  assert.deepEqual(
    apiBaseProblems({ ...LIVE, API_BASE: 'https://api.organikaly.com/api/v1', NEXT_PUBLIC_API_BASE: 'https://api.organikaly.com/api/v1' }),
    [],
  );
  // The server address may be left out: it falls back to the public one.
  assert.deepEqual(apiBaseProblems({ ...LIVE, NEXT_PUBLIC_API_BASE: 'https://api.organikaly.com/api/v1' }), []);
});

test('a live build with no addresses stops, naming both', () => {
  const problems = apiBaseProblems({ ...LIVE });
  assert.equal(problems.length, 2);
  assert.match(problems.join(' '), /NEXT_PUBLIC_API_BASE is not set/);
  assert.match(problems.join(' '), /API_BASE is not set/);
  assert.throws(() => assertApiBase({ ...LIVE }), /Refusing to build the live site/);
});

test('a live build pointing at localhost stops', () => {
  const problems = apiBaseProblems({ ...LIVE, API_BASE: 'http://localhost:8000/api/v1', NEXT_PUBLIC_API_BASE: 'https://api.organikaly.com/api/v1' });
  assert.equal(problems.length, 1);
  assert.match(problems[0]!, /API_BASE points at a local address/);
  const both = apiBaseProblems({ ...LIVE, API_BASE: 'http://127.0.0.1:8000', NEXT_PUBLIC_API_BASE: 'http://localhost:8000' });
  assert.equal(both.length, 2);
});

test('the Amplify live site is checked the same way', () => {
  assert.equal(apiBaseProblems({ SITE_ENV: 'production' }).length, 2);
});

test('development and preview builds keep the localhost default and are never stopped', () => {
  assert.deepEqual(apiBaseProblems({}), []);
  assert.deepEqual(apiBaseProblems({ VERCEL_ENV: 'preview' }), []);
  assert.deepEqual(apiBaseProblems({ VERCEL_ENV: 'development', API_BASE: 'http://localhost:8000' }), []);
  assert.doesNotThrow(() => assertApiBase({ NODE_ENV: 'development' }));
});
