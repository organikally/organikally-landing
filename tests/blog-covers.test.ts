import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// Every journal cover is served as three files; a missing one is a broken picture live.
const root = new URL('..', import.meta.url);

for (const file of ['posts.ts', 'posts.generated.ts']) {
  test(`every cover in ${file} exists as avif, webp and jpg`, () => {
    const source = readFileSync(new URL(`src/content/blog/${file}`, root), 'utf8');
    const covers = [...source.matchAll(/^\s*"?cover"?:\s*['"]([^'"]+)['"]/gm)].map((m) => m[1]);
    assert.ok(covers.length > 0, 'no covers found; has the file format changed?');
    const missing = covers.flatMap((name) =>
      ['avif', 'webp', 'jpg']
        .map((ext) => `public/media/${name}.${ext}`)
        .filter((path) => !existsSync(new URL(path, root))),
    );
    assert.deepEqual(missing, []);
  });
}
