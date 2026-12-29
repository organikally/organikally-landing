import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { stallJars } from '../src/components/market/jars.ts';

const root = new URL('..', import.meta.url);
const page = readFileSync(new URL('app/page.tsx', root), 'utf8');

test('the chai stall keeps its jars when no snack is on sale yet', () => {
  const jars = stallJars(() => false);
  assert.equal(jars.length, 6);
  assert.ok(!jars.some((j) => j.slug.startsWith('broccoli')));
});

test('jars on sale stand first, and the rest stay', () => {
  const jars = stallJars((slug) => slug === 'mix-veg-chips-150g');
  assert.equal(jars[0]?.slug, 'mix-veg-chips-150g');
  assert.equal(jars.length, 6);
  assert.equal(stallJars(() => true).length, 7);
});

test('every jar has its picture', () => {
  for (const { slug } of stallJars(() => true)) {
    assert.ok(existsSync(new URL(`public/media/home2/snacks/${slug}.webp`, root)), slug);
  }
});

test('the family film stands just above the delivery section', () => {
  const film = page.indexOf('<FamilyFilm');
  assert.ok(page.indexOf('<SnackStall') > 0 && film > page.indexOf('<KitchenNotebook'));
  assert.ok(film < page.indexOf('<OrderLine'));
});

test('the film files are light enough', () => {
  const size = (f: string) =>
    statSync(new URL(`public/media/home2/film/sabki-farmaish-${f}`, root)).size;
  assert.ok(size('phone-v1.mp4') < 2_000_000);
  assert.ok(size('wide-v1.mp4') < 5_000_000);
  assert.ok(size('phone-v1.webp') < 150_000 && size('wide-v1.webp') < 250_000);
});
