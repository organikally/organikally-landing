import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { getNutrition, nutritionSlugs } from '../src/lib/nutrition.ts';

const num = (v?: string) => Number((v ?? '').replace(/[^\d.]/g, '') || 0);

test('every table has the main figures and they can be true', () => {
  for (const slug of nutritionSlugs) {
    const item = getNutrition(slug)!;
    const v = Object.fromEntries(item.rows.map((r) => [r.label, r.value]));
    for (const k of ['Energy', 'Protein', 'Carbohydrate', 'Total fat']) assert.ok(v[k], `${slug} has no ${k}`);
    const [p, c, f] = [num(v.Protein), num(v.Carbohydrate), num(v['Total fat'])];
    assert.ok(p + c + f <= 100, `${slug}: more than 100 g in 100 g`);
    assert.ok(num(v['Total sugars']) <= c, `${slug}: more sugar than carbohydrate`);
    assert.ok(num(v['Dietary fibre']) <= 100, `${slug}: impossible fibre`);
    const energy = 4 * p + 4 * c + 9 * f;
    assert.ok(Math.abs(energy - num(v.Energy)) / energy < 0.1, `${slug}: energy does not add up`);
  }
});

test('a table on a product with pictures also has its table picture', () => {
  for (const slug of nutritionSlugs) {
    const dir = `public/media/products/${slug}`;
    if (existsSync(dir)) assert.ok(existsSync(`${dir}/nutrition.webp`), slug);
  }
});

test('unknown products have no table', () => {
  assert.equal(getNutrition('nope'), null);
  assert.equal(getNutrition('constructor'), null);
});
