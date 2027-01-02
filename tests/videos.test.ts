import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const videos = JSON.parse(read('src/content/videos.json')) as Record<
  string,
  { video: string; poster: string; seconds: number; title: string; description: string; transcript: string[] }
>;

test('every video and poster file exists, and no unused file is left behind', () => {
  const wanted = Object.values(videos)
    .flatMap((v) => [v.video, v.poster])
    .filter((f) => !f.startsWith('https://'))
    .sort();
  assert.deepEqual(readdirSync(new URL('public/media/explainers', root)).sort(), wanted);
});

test('a video kept outside the site comes from our own storage, and its poster stays on the site', () => {
  for (const [path, v] of Object.entries(videos)) {
    if (v.video.startsWith('https://')) {
      assert.match(v.video, /^https:\/\/organikaly\.s3\.ap-south-1\.amazonaws\.com\/organikaly\/explainers\/[a-z0-9-]+\.mp4$/, path);
    }
    assert.ok(!v.poster.includes('/'), path);
  }
});

test('every video belongs to a page that exists', () => {
  const posts = read('src/content/blog/posts.generated.ts') + read('src/content/blog/posts.ts');
  for (const path of Object.keys(videos)) {
    const [section, slug] = path.split('/').filter(Boolean);
    if (section === 'journal') assert.ok(posts.includes(`"slug": "${slug}"`), path);
    else {
      const file = new URL(`content/library/${slug}.json`, root);
      assert.ok(existsSync(file), path);
      assert.equal(JSON.parse(readFileSync(file, 'utf8')).section, section, path);
    }
  }
});

test('every video has a length, a summary and a transcript, and spells the brand with two Ls', () => {
  for (const [path, v] of Object.entries(videos)) {
    assert.ok(v.seconds > 30 && v.description.length > 60 && v.transcript.length > 3, path);
    assert.doesNotMatch([v.title, v.description, ...v.transcript].join(' '), /organikaly(?!\.com)/i, path);
  }
});

test('every page type that has a video also shows it', () => {
  const shows: Record<string, string> = {
    journal: 'app/journal/[slug]/page.tsx',
    recipes: 'src/components/recipes/GuideRecipe.tsx',
  };
  for (const path of Object.keys(videos)) {
    const file = shows[path.split('/')[1] ?? ''] ?? 'src/components/library/LibraryArticle.tsx';
    const page = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.match(page, /videoFor\(/, `${path} has a video that ${file} does not show`);
  }
});
