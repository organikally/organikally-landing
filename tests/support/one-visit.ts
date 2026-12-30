// Run by one-read-per-visit.test.ts with React's server build, where `cache` really remembers.
// Prints what happened as JSON.
import * as React from 'react';

process.env.API_BASE = 'https://api.test/api/v1';
process.env.NEXT_PUBLIC_API_BASE = 'https://api.test/api/v1';

const calls: string[] = [];
let down = false;
globalThis.fetch = (async (url: string, init: RequestInit) => {
  if (!init.signal) throw new Error('a read without a time limit');
  calls.push(String(url).replace('https://api.test/api/v1', ''));
  if (down) return new Response('{}', { status: 503 });
  return new Response(JSON.stringify({ items: [{ key: 'Oils', label: 'Oils', count: 1 }], total: 1 }));
}) as typeof fetch;

const api = await import('../../src/lib/store/api.ts');

/** What the framework does around each visit: a fresh memory that `cache` writes to. */
const internals = (React as unknown as Record<string, { A: unknown }>)
  .__SERVER_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE!;
async function visit<T>(page: () => Promise<T>): Promise<{ result: T; calls: string[] }> {
  const memory = new Map<unknown, unknown>();
  internals.A = {
    getCacheForType(make: () => unknown) {
      if (!memory.has(make)) memory.set(make, make());
      return memory.get(make);
    },
  };
  calls.length = 0;
  const result = await page();
  return { result, calls: [...calls] };
}

const same = () =>
  Promise.all([api.getCategories(), api.getCategories(), api.getCategoriesStrict(), api.getCategories()]);
const first = await visit(same);
const second = await visit(same);
const copies = await visit(async () => {
  const [a, b] = await Promise.all([api.getCategories(), api.getCategories()]);
  a[0]!.label = 'changed by one part of the page';
  a.pop();
  return b.map((c) => c.label);
});
const different = await visit(() =>
  Promise.all([
    api.getProducts({ page_size: 100 }),
    api.getProducts({ page_size: 100 }),
    api.getProducts({ category: 'Oils' }),
    api.getProduct('oil'),
    api.getProductForFacts('oil'),
  ]),
);
down = true;
const failing = await visit(async () => {
  const [soft, strict] = await Promise.allSettled([api.getCategories(), api.getCategoriesStrict()]);
  return [soft.status, strict.status === 'rejected' && strict.reason instanceof api.StoreUnavailableError && strict.reason.status];
});
down = false;
const after = await visit(() => api.getCategories());

console.log(
  JSON.stringify({
    first: first.calls,
    second: second.calls,
    copies: copies.result,
    different: different.calls,
    failing,
    after: after.result.length,
  }),
);
