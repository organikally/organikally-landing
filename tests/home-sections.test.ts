import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { stallJars } from '../src/components/market/jars.ts';
import { FALLBACK_CONTENT, isAiFilm } from '../src/lib/store/content.ts';
import { mainShot, offSale } from '../src/lib/store/packs.ts';
import { shelf } from '../src/lib/library/topics.ts';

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
  assert.ok(size('phone-v2.mp4') < 2_000_000);
  assert.ok(size('wide-v2.mp4') < 5_000_000);
  assert.ok(size('phone-v1.webp') < 150_000 && size('wide-v1.webp') < 250_000);
});

test('pictures that look real but are computer-made say so', () => {
  const read = (f: string) => readFileSync(new URL(`src/components/${f}`, root), 'utf8');
  assert.match(read('ui/AiLine.tsx'), /Visuals created using AI/);
  assert.match(read('market/FamilyFilm.tsx'), /<AiLine text="Video and sound created using AI"/);
  assert.match(read('market/Banners.tsx'), /isAiFilm\(b\.film_url\) && <AiLine/);
  assert.match(read('story/Pair.tsx'), /<AiLine/);
  assert.match(read('story/Refined.tsx'), /<AiLine/);
  const films = FALLBACK_CONTENT.banners.filter((b) => b.film_url);
  assert.ok(films.length > 0 && films.every((b) => isAiFilm(b.film_url)));
});

test('a banner without our film does not carry the line', () => {
  assert.equal(isAiFilm(null), false);
  assert.equal(isAiFilm('https://media.example.com/store/farm-visit.mp4'), false);
});

test('a product without a real pack is shown by its food', () => {
  assert.equal(mainShot('organic-jaggery-gur-1kg'), '/media/products/organic-jaggery-gur-1kg/ingredient.webp');
  assert.equal(mainShot('organic-toor-arhar-dal-1kg'), '/media/products/organic-toor-arhar-dal-1kg/pack.webp');
  for (const p of Object.values(shelf)) assert.ok(existsSync(new URL(`public${p.image}`, root)), p.image);
});

test('guides never send readers to a product that is off sale', () => {
  const dir = new URL('content/library/', root);
  for (const f of readdirSync(dir)) {
    const text = readFileSync(new URL(f, dir), 'utf8');
    for (const slug of offSale) assert.ok(!text.includes(`/store/${slug}/`), `${f} links to ${slug}`);
  }
});
