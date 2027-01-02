import assert from 'node:assert/strict';
import { test } from 'node:test';
import nextConfig from '../next.config.mjs';

// Until the move, the new address is open to people but must stay out of Google,
// and the address we use today must stay in it.
test('only the new address is kept out of Google', async () => {
  const rules = (await nextConfig.headers!()).filter((r: any) =>
    r.headers.some((h: any) => h.key === 'X-Robots-Tag'),
  );
  assert.equal(rules.length, 1);
  const host = new RegExp(`^${(rules[0] as any).has[0].value}$`);
  for (const h of ['organikallyfoods.com', 'www.organikallyfoods.com']) assert.ok(host.test(h), h);
  for (const h of ['organikaly.com', 'www.organikaly.com', 'organikallyfoodsxcom']) assert.ok(!host.test(h), h);
});
