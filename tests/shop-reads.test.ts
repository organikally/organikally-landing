// The shop reads (product list, product page) must never turn a failure into "no products" or
// "not found": that would be cached and shown to shoppers and search engines.
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.API_BASE = 'https://api.test/api/v1';
process.env.NEXT_PUBLIC_API_BASE = 'https://api.test/api/v1';
delete process.env.VERCEL_ENV;

type Plan = () => Response | Promise<Response>;
let plan: Plan = () => new Response('{}');
const urls: string[] = [];
globalThis.fetch = (async (url: string) => {
  urls.push(String(url));
  return plan();
}) as typeof fetch;
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

const api = await import('../src/lib/store/api.ts');

const goodList = { items: [{ id: 'p1', slug: 'oil' }], total: 1, page: 1, page_size: 12 };

test('a good answer comes through', async () => {
  plan = () => json(goodList);
  const page = await api.getProducts({ category: 'Oils' });
  assert.equal(page.items.length, 1);
  assert.match(urls[urls.length - 1]!, /\/store\/products\?category=Oils$/);
});

test('a network failure throws instead of returning an empty list', async () => {
  plan = () => {
    throw new TypeError('fetch failed');
  };
  await assert.rejects(() => api.getProducts(), api.StoreUnavailableError);
});

test('a server error throws, with its status', async () => {
  plan = () => json({ detail: 'boom' }, 503);
  await assert.rejects(
    () => api.getProducts(),
    (e: unknown) => e instanceof api.StoreUnavailableError && e.status === 503,
  );
});

test('an answer that is not a product list throws', async () => {
  plan = () => json({ detail: 'weird' });
  await assert.rejects(() => api.getProducts(), api.StoreUnavailableError);
  plan = () => new Response('<html>gateway</html>', { status: 200 });
  await assert.rejects(() => api.getProducts(), api.StoreUnavailableError);
});

test('a product page: 404 is "not found" (null), any other failure throws', async () => {
  plan = () => json({ detail: 'Product not found' }, 404);
  assert.equal(await api.getProduct('nope'), null);
  plan = () => json({ detail: 'boom' }, 500);
  await assert.rejects(() => api.getProduct('oil'), api.StoreUnavailableError);
  plan = () => {
    throw new TypeError('fetch failed');
  };
  await assert.rejects(() => api.getProduct('oil'), api.StoreUnavailableError);
  plan = () => json({ id: 'p1', slug: 'oil', name: 'Oil' });
  assert.equal((await api.getProduct('oil'))?.slug, 'oil');
});

test('the category list for category pages throws on failure, so a bad moment is not "no such category"', async () => {
  plan = () => json({}, 502);
  await assert.rejects(() => api.getCategoriesStrict(), api.StoreUnavailableError);
  plan = () => json({ items: [{ key: 'Oils', label: 'Oils', count: 3 }] });
  assert.equal((await api.getCategoriesStrict()).length, 1);
});

test('policy numbers never throw: a failure gives the last known values', async () => {
  plan = () => json({}, 500);
  const p = await api.getPolicyNumbers();
  assert.equal(p.flatFeePaise, 4900);
  plan = () => {
    throw new TypeError('fetch failed');
  };
  assert.equal((await api.getPolicyNumbers()).returnWindowHours, 48);
  plan = () => json({ flat_fee_paise: 5900, free_shipping_threshold_paise: 120000, return_window_hours: 24, terms_version: '3', privacy_response_days: 30, serviceable_area: { mode: 'all' } });
  const live = await api.getPolicyNumbers();
  assert.equal(live.flatFeePaise, 5900);
  assert.equal(live.termsVersion, '3');
});

test('the sitemap lists category pages from the server, or works them out for the older server', async () => {
  plan = () => json({ items: [], categories: [{ slug: 'oils', updated_at: '2026-12-01T00:00:00+00:00' }] });
  assert.deepEqual(await api.getSitemapCategories(), [{ slug: 'oils', updated_at: '2026-12-01T00:00:00+00:00' }]);
  plan = (() => {
    let n = 0;
    return () => (++n === 1 ? json({ items: [] }) : json({ items: [{ key: 'Ghee & Honey', label: 'Ghee & Honey', count: 2 }] }));
  })();
  assert.deepEqual(await api.getSitemapCategories(), [{ slug: 'ghee-honey', updated_at: null }]);
});

test('a live server with no real address refuses to read, and does not call localhost', async () => {
  process.env.VERCEL_ENV = 'production';
  process.env.API_BASE = 'http://localhost:8000/api/v1';
  const before = urls.length;
  await assert.rejects(() => api.getProducts(), api.StoreUnavailableError);
  assert.equal(urls.length, before);
  delete process.env.VERCEL_ENV;
  process.env.API_BASE = 'https://api.test/api/v1';
});
