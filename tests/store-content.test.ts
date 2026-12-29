import test from 'node:test';
import assert from 'node:assert/strict';
import { FALLBACK_CONTENT, readContent, shortDays, socialLinks } from '../src/lib/store/content.ts';
import { menuDepartments } from '../src/lib/store/menu.ts';
import { cardPhoto, nameOf } from '../src/components/market/data.ts';
import { factsFor } from '../src/lib/nutrition.ts';

test('a server without the answer leaves the site as it was', () => {
  assert.equal(readContent(null), FALLBACK_CONTENT);
  assert.equal(readContent({}).banners.length, 3);
});

test("staff's choices win, including an empty list", () => {
  const c = readContent({ banners: [], sections: { family_film: false }, delivery: { dispatch: '' } });
  assert.deepEqual(c.banners, []);
  assert.equal(c.sections.family_film, false);
  assert.equal(c.sections.club, true);
  assert.equal(c.delivery.dispatch, '1–2 business days');
});

test('menus follow staff order, then anything new, and drop what has no products', () => {
  const set = [
    { name: 'Oils', label: 'Cold-pressed oils' },
    { name: 'Pulses', label: 'Dals', hidden: true },
    { name: 'Snacks', label: 'Snacks' },
  ];
  const live = [
    { key: 'Pulses', label: 'Pulses', count: 3 },
    { key: 'Oils', label: 'Oils', count: 5 },
    { key: 'Millets', label: 'Millets', count: 1 },
  ];
  const menu = menuDepartments(set, live);
  assert.deepEqual(menu.map((d) => [d.label, d.hidden]), [
    ['Cold-pressed oils', false],
    ['Dals', true],
    ['Millets', false],
  ]);
  assert.equal(menuDepartments(set, []).length, 3);
});

const pack = 'https://organikaly.com/media/products/organic-toor-arhar-dal-1kg/pack.webp?v=1';
const toor = { slug: 'organic-toor-arhar-dal-1kg', primary_image: pack, name: 'Organic Toor Dal 1kg' };

test("a main picture staff chose replaces the kitchen photo", () => {
  assert.equal(cardPhoto(toor), '/media/home2/cards/organic-toor-arhar-dal-1kg.webp');
  const changed = { ...toor, primary_image: 'https://bucket.s3.amazonaws.com/new.webp' };
  assert.equal(cardPhoto(changed), 'https://bucket.s3.amazonaws.com/new.webp');
});

test('the card name staff typed wins', () => {
  assert.equal(nameOf(toor), 'Toor dal');
  assert.equal(nameOf({ ...toor, short_name: 'Arhar dal' }), 'Arhar dal');
});

test('typed nutrition figures replace the shipped ones; blanks keep them', () => {
  const rows = [{ label: 'Protein', value: '22 g' }];
  assert.deepEqual(factsFor('new-pack', { name: 'New', nutrition_rows: rows })?.rows, rows);
  assert.equal(factsFor('new-pack', { name: 'New', ingredients: 'Dal' }), null);
  const kept = factsFor('cold-pressed-yellow-mustard-oil-1l', { name: 'x', nutrition_rows: [] });
  assert.equal(kept?.rows[0]?.value, '900 kcal');
});

test('wording and links', () => {
  assert.equal(shortDays('2–7 business days'), '2–7 days');
  assert.deepEqual(socialLinks({ ...FALLBACK_CONTENT.links, whatsapp_number: '919812345678' }), [
    { label: 'WhatsApp', href: 'https://wa.me/919812345678' },
  ]);
});
