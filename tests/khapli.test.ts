import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  daysLasting,
  gramsADay,
  isKhapli,
  packKg,
  perKgPaise,
  perRotiPaise,
} from '../src/lib/store/khapli.ts';

test('pack labels read as kilograms', () => {
  assert.equal(packKg('5 kg'), 5);
  assert.equal(packKg('500 g'), 0.5);
  assert.equal(packKg('1 L'), null);
  assert.equal(packKg(null), null);
});

test('price per kg and per roti', () => {
  assert.equal(perKgPaise(34900, 2), 17450);
  assert.equal(perKgPaise(79900, 5), 15980);
  assert.equal(perRotiPaise(34900, 2), 545);
  assert.equal(perRotiPaise(79900, 5), 499);
});

test('how long a pack lasts', () => {
  assert.equal(gramsADay(4), 500);
  assert.equal(daysLasting(2, 2), 8);
  assert.equal(daysLasting(5, 4), 10);
  assert.equal(daysLasting(5, 6), 7);
});

test('khapli is found by name or slug', () => {
  assert.ok(isKhapli('Maharashtra Khapli Atta 2kg'));
  assert.ok(!isKhapli('stone-ground-whole-wheat-atta-5kg'));
});
