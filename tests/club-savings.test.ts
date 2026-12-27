import test from 'node:test';
import assert from 'node:assert/strict';
import { clubYear } from '../src/lib/store/club.ts';

const plan = { price_paise: 120000, member_discount_bps: 1200, free_delivery_for_members: true };
const delivery = { flatPaise: 4900, freeFromPaise: 99900 };

test('a year at 1,500 a month saves 2,160 on prices and nothing on delivery', () => {
  assert.deepEqual(clubYear(150000, plan, delivery), {
    pricePaise: 216000,
    deliveryPaise: 0,
    totalPaise: 216000,
    aheadPaise: 96000,
  });
});

test('small orders also save the delivery charge, and the page can say it is not worth it', () => {
  const year = clubYear(30000, plan, delivery);
  assert.equal(year.pricePaise, 43200);
  assert.equal(year.deliveryPaise, 58800);
  assert.equal(year.aheadPaise, -18000);
});

test('an order exactly at the free delivery limit saves no delivery', () => {
  assert.equal(clubYear(99900, plan, delivery).deliveryPaise, 0);
  assert.equal(clubYear(99899, plan, delivery).deliveryPaise, 58800);
});

test('unknown delivery terms, or a plan without free delivery, promise no delivery saving', () => {
  assert.equal(clubYear(50000, plan, null).deliveryPaise, 0);
  assert.equal(clubYear(50000, { ...plan, free_delivery_for_members: false }, delivery).deliveryPaise, 0);
});
