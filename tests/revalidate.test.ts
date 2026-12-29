// The address our server calls after a price, stock text or setting is saved. Runs the real
// route against the cache Next.js itself uses, to see what the next visitor gets.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import crypto from 'node:crypto';
import { createRequire, syncBuiltinESMExports } from 'node:module';
import './support/read-source.ts';

Object.assign(globalThis, { AsyncLocalStorage }); // Next.js sets this when it starts
const need = createRequire(import.meta.url);
const { workAsyncStorage } = need('next/dist/server/app-render/work-async-storage.external.js');
const { default: FileSystemCache } = need('next/dist/server/lib/incremental-cache/file-system-cache.js');
const { areTagsExpired, tagsManifest } = need('next/dist/server/lib/incremental-cache/tags-manifest.external.js');
const { executeRevalidates } = need('next/dist/server/revalidation-utils.js');
const { POST } = await import('../app/api/revalidate/route.ts');

const SECRET = 'a-long-shared-secret';
const cache = new FileSystemCache({ revalidatedTags: [], serverDistDir: '', maxMemoryCacheSize: 0 });

/** One call from the server, with the clean-up Next.js does after every route. */
async function call(headers: Record<string, string>, body?: unknown) {
  const work = { route: '/api/revalidate', page: '/api/revalidate/route', incrementalCache: cache, cacheLifeProfiles: {} };
  return workAsyncStorage.run(work, async () => {
    const res: Response = await POST(
      new Request('https://shop.test/api/revalidate/', {
        method: 'POST',
        headers,
        body: typeof body === 'string' ? body : JSON.stringify(body ?? {}),
      }),
    );
    await executeRevalidates(work);
    return res;
  });
}
const allowed = { 'x-revalidate-secret': SECRET };
const saveCopy = () => performance.timeOrigin + performance.now() - 1000;
/** True when the next visitor waits for the new page; false when the old copy is still used. */
const mustBeMadeAgain = (tag: string, savedAt: number): boolean => areTagsExpired([tag], savedAt);

beforeEach(() => {
  process.env.REVALIDATE_SECRET = SECRET;
  tagsManifest.clear();
});

test('a saved product: the next visitor gets the new page, not one more old copy', async () => {
  const copy = saveCopy();
  // Exactly what the server sends (store_revalidate.revalidate_product).
  const res = await call(allowed, { tags: ['store-products', 'store-product:oil'], paths: ['/store/', '/sitemap.xml'] });
  assert.equal(res.status, 200);
  for (const tag of ['store-products', 'store-product:oil', '_N_T_/store', '_N_T_/sitemap.xml']) {
    assert.ok(mustBeMadeAgain(tag, copy), tag);
  }
  assert.equal(mustBeMadeAgain('store-settings', copy), false);
});

test('saved settings and recipes refresh their own pages', async () => {
  const copy = saveCopy();
  await call(allowed, { tags: ['store-settings'], paths: [] });
  await call(allowed, { tags: ['recipes'], paths: ['/recipes/', '/recipes/dal/'] });
  for (const tag of ['store-settings', 'recipes', '_N_T_/recipes', '_N_T_/recipes/dal']) {
    assert.ok(mustBeMadeAgain(tag, copy), tag);
  }
});

test('an empty or unreadable request refreshes the product lists', async () => {
  for (const body of [{}, 'not json']) {
    tagsManifest.clear();
    const copy = saveCopy();
    assert.equal((await call(allowed, body)).status, 200);
    assert.ok(mustBeMadeAgain('store-products', copy));
  }
});

test('refused, and nothing refreshed, without the right secret', async () => {
  const body = { tags: ['store-products'], paths: ['/store/'] };
  const wrong = [{}, { 'x-revalidate-secret': '' }, { 'x-revalidate-secret': `${SECRET}x` }, { 'x-revalidate-secret': SECRET.slice(1) }];
  for (const headers of wrong) assert.equal((await call(headers as Record<string, string>, body)).status, 401);
  for (const unset of [undefined, '']) {
    if (unset === undefined) delete process.env.REVALIDATE_SECRET;
    else process.env.REVALIDATE_SECRET = unset;
    assert.equal((await call(allowed, body)).status, 401);
    assert.equal((await call({ 'x-revalidate-secret': '' }, body)).status, 401);
  }
  assert.equal(tagsManifest.size, 0);
});

test('the secret is compared in constant time', async (t) => {
  const compare = t.mock.method(crypto, 'timingSafeEqual');
  syncBuiltinESMExports();
  await call({ 'x-revalidate-secret': 'short' }, {});
  await call(allowed, {});
  assert.equal(compare.mock.callCount(), 2);
});
