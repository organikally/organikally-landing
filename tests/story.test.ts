import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FIELD_NOTES,
  MONTHS,
  crops,
  monthInIndia,
  seasonOf,
  stagesIn,
} from '../src/lib/story/crops.ts';

const crop = (key: string) => crops.find((c) => c.key === key)!;

test('a crop is sown, grows, is cut and then rests', () => {
  const year = MONTHS.map((_, i) => stagesIn(crop('mustard'), i + 1).join('+'));
  assert.deepEqual(year, [
    'grow', 'grow', 'cut', '', '', '', '', '', '', 'sow', 'sow', 'grow',
  ]);
});

test('toor stands in the field across the new year', () => {
  assert.deepEqual(stagesIn(crop('toor'), 11), ['grow']);
  assert.deepEqual(stagesIn(crop('toor'), 1), ['cut']);
  assert.deepEqual(stagesIn(crop('toor'), 4), []);
});

test('cane is cut and planted in the same months', () => {
  assert.deepEqual(stagesIn(crop('cane'), 2), ['cut', 'sow']);
  assert.deepEqual(stagesIn(crop('cane'), 8), ['grow']);
});

test('every month has a note, a season and something in the field', () => {
  assert.equal(FIELD_NOTES.length, 12);
  for (let m = 1; m <= 12; m++) {
    assert.ok(seasonOf(m));
    assert.ok(crops.some((c) => stagesIn(c, m).length > 0), MONTHS[m - 1]);
  }
});

test('the month follows India, not the server', () => {
  assert.equal(monthInIndia(new Date('2026-12-31T20:00:00Z')), 1);
});
