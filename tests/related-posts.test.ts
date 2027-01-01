import assert from 'node:assert/strict';
import test from 'node:test';
import { relatedPosts } from '../src/lib/related-posts.ts';

const all = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((slug) => ({
  slug,
  tags: slug < 'd' ? ['oil'] : ['dal'],
}));

test('every article is linked from at least two others', () => {
  const links = all.flatMap((p) => relatedPosts(all, p.slug).map((o) => o.slug));
  for (const p of all) assert.ok(links.filter((s) => s === p.slug).length >= 2, p.slug);
});

test('never lists itself or an article twice', () => {
  for (const p of all) {
    const slugs = relatedPosts(all, p.slug).map((o) => o.slug);
    assert.equal(slugs.length, 4);
    assert.equal(new Set(slugs).size, 4);
    assert.ok(!slugs.includes(p.slug));
  }
});

test('after the next two, the closest by tag come first', () => {
  assert.deepEqual(relatedPosts(all, 'f').map((p) => p.slug), ['g', 'a', 'd', 'e']);
});
