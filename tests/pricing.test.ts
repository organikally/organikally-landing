import test from 'node:test';
import assert from 'node:assert/strict';
import { atMrp, channels, exampleInput, price, products, type PricingInput } from '../src/lib/pricing.ts';

const zero = Object.fromEntries(Object.keys(exampleInput()).map((k) => [k, 0])) as PricingInput;
const close = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test('hand-worked case: cost, profit, two margins and GST', () => {
  // ₹100 of material, 20% profit, shop +15%, distributor +6%, GST 5%.
  const r = price({ ...zero, unitsPerMonth: 100, packSize: 1, netKg: 1, rawPricePerKg: 100, yieldPct: 100, profitPct: 20, retailerPct: 15, distributorPct: 6, gstPct: 5 })!;
  close(r.netPrice, 125); // 100 / 0.8
  close(r.sellingPrice, 125 * 1.06 * 1.15 * 1.05);
  assert.equal(r.mrp, 160); // 159.99 rounded up
});

test('yield and by-product change the material cost', () => {
  const r = price({ ...zero, netKg: 1, rawPricePerKg: 70, yieldPct: 35, byProductPct: 60, byProductPricePerKg: 20 })!;
  close(r.material, (1 / 0.35) * 70 - (1 / 0.35) * 0.6 * 20);
});

test('gateway fee is charged on the price including GST', () => {
  const r = price({ ...zero, netKg: 1, rawPricePerKg: 100, yieldPct: 100, gatewayPct: 2, gstPct: 5 })!;
  close(r.netPrice * (1 - 0.021), 100);
});

test('every example adds up and returns the asked profit', () => {
  for (const p of products) {
    for (const c of channels) {
      const input = exampleInput(p.id, c.id);
      const r = price(input)!;
      close(r.lines.reduce((a, l) => a + l.value, 0), r.sellingPrice);
      assert.ok(r.profitMarginPct >= input.profitPct - 0.001, `${p.id}/${c.id}`);
      assert.ok(r.profitMarginPct < input.profitPct + 1, `${p.id}/${c.id}`);
      close(atMrp(input, r.breakEvenMrp).profitPerPack, 0);
    }
  }
});

test('discount off MRP raises the printed price, not the money collected', () => {
  const a = price(exampleInput())!;
  const b = price({ ...exampleInput(), discountPct: 10 })!;
  close(a.sellingPrice, b.sellingPrice);
  assert.ok(b.mrp > a.mrp);
});

test('impossible percentages give no price', () => {
  assert.equal(price({ ...exampleInput(), marketingPct: 60, profitPct: 45 }), null);
});

test('break-even packs is null when every pack loses money', () => {
  assert.equal(atMrp(exampleInput(), 10).breakEvenPacks, null);
});

test('a drink that adds water can yield more than 100%', () => {
  const r = price({ ...zero, netKg: 1, rawPricePerKg: 90, yieldPct: 450 })!;
  close(r.material, 20);
});
