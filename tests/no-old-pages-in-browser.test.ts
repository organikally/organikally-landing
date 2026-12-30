import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// Next.js tells every cache it may show a kept page for a year while it fetches the
// new one. Amplify passes that on to browsers, so after a publish a returning shopper
// got old page data in the new site and a blank page (vercel/next.js#99726).
const SWITCH = 'NEXT_PRIVATE_CDN_CONSUMED_SWR_CACHE_CONTROL';

test('the build turns off the year-long keep', () => {
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.match(scripts.build, new RegExp(`^${SWITCH}=1 next build`));
});

test('Next.js still obeys the switch, and page answers carry no year-long keep', () => {
  const header = execFileSync(
    process.execPath,
    [
      '-e',
      `const { defaultConfig } = require('next/dist/server/config-shared');
       const { getCacheControlHeader } = require('next/dist/server/lib/cache-control');
       process.stdout.write(getCacheControlHeader({ revalidate: 300, expire: defaultConfig.expireTime }));`,
    ],
    { env: { ...process.env, [SWITCH]: '1' }, encoding: 'utf8' },
  );
  assert.equal(header, 's-maxage=300');
});
