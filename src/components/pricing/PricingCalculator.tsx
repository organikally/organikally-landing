'use client';

import { useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  atMrp,
  channels,
  exampleInput,
  price,
  products,
  type ChannelId,
  type PricingInput,
} from '@/lib/pricing';

type Key = keyof PricingInput;
type Field = { key: Key; label: string; unit: string; hint?: string };

const groups: Array<{ title: string; open?: boolean; fields: Field[] }> = [
  {
    title: 'Product and sales volume',
    open: true,
    fields: [
      { key: 'unitsPerMonth', label: 'Packs you sell in a month', unit: 'packs' },
      { key: 'packSize', label: 'Pack size printed on the label', unit: '' },
      { key: 'netKg', label: 'Weight of product in one pack', unit: 'kg', hint: 'For liquids: litres × density. Drinks are about 1, oil about 0.91.' },
    ],
  },
  {
    title: 'Raw material and yield',
    open: true,
    fields: [
      { key: 'rawPricePerKg', label: 'Raw material price', unit: '₹ per kg', hint: 'For a recipe, the average price of one kilo of the mix.' },
      { key: 'yieldPct', label: 'Yield', unit: '%', hint: 'Finished kilos from 100 kg. Baking lowers it, adding water lifts it above 100.' },
      { key: 'wastePct', label: 'Wastage and spillage', unit: '%' },
      { key: 'byProductPct', label: 'By-product you can sell', unit: '%', hint: 'Oil cake, husk, peel or trimmings, per 100 kg of raw material.' },
      { key: 'byProductPricePerKg', label: 'By-product price', unit: '₹ per kg' },
      { key: 'otherIngredients', label: 'Other ingredients', unit: '₹ per pack' },
    ],
  },
  {
    title: 'Packaging and processing',
    fields: [
      { key: 'primaryPack', label: 'Bottle, pouch or jar with cap and label', unit: '₹ per pack' },
      { key: 'outerPack', label: 'Carton, box and filler', unit: '₹ per pack' },
      { key: 'processing', label: 'Power, fuel or job-work charge', unit: '₹ per pack' },
      { key: 'inwardFreight', label: 'Freight to bring material in', unit: '₹ per pack' },
    ],
  },
  {
    title: 'Labour, rent and storage',
    fields: [
      { key: 'productionWages', label: 'Production wages', unit: '₹ a month' },
      { key: 'salaries', label: 'Office and sales salaries', unit: '₹ a month' },
      { key: 'rent', label: 'Factory rent and fixed power', unit: '₹ a month' },
      { key: 'storage', label: 'Warehouse and storage', unit: '₹ a month' },
      { key: 'testing', label: 'Lab testing and quality checks', unit: '₹ a month' },
      { key: 'otherMonthly', label: 'Software, phone, travel and other', unit: '₹ a month' },
      { key: 'yearlyCompliance', label: 'Licences, certification, EPR, insurance, audit', unit: '₹ a year' },
    ],
  },
  {
    title: 'Machines, research and branding',
    fields: [
      { key: 'machineCost', label: 'Machines and equipment bought', unit: '₹ once' },
      { key: 'machineYears', label: 'Years the machines will last', unit: 'years' },
      { key: 'rndCost', label: 'Research and development, recipe trials', unit: '₹ once' },
      { key: 'brandingCost', label: 'Name, trademark, logo, pack design, photos', unit: '₹ once' },
      { key: 'spreadMonths', label: 'Months to recover research and branding', unit: 'months' },
    ],
  },
  {
    title: 'Money blocked in stock and credit',
    fields: [
      { key: 'stockDays', label: 'Days stock waits before it sells', unit: 'days' },
      { key: 'creditDays', label: 'Days before you are paid', unit: 'days' },
      { key: 'interestPct', label: 'Interest you pay, or could earn', unit: '% a year' },
    ],
  },
  {
    title: 'Selling, delivery and fees',
    fields: [
      { key: 'packsPerOrder', label: 'Packs in one order or delivery', unit: 'packs' },
      { key: 'deliveryPerOrder', label: 'Delivery cost per order', unit: '₹' },
      { key: 'deliveryCollected', label: 'Delivery charge the buyer pays you', unit: '₹ per order' },
      { key: 'fixedFeePerOrder', label: 'Closing, pick-pack or platform fee', unit: '₹ per order' },
      { key: 'marketingPct', label: 'Marketing and ads', unit: '% of sales' },
      { key: 'returnsPct', label: 'Returns, breakage and free replacements', unit: '% of sales' },
      { key: 'gatewayPct', label: 'Payment gateway fee', unit: '% of bill' },
      { key: 'commissionPct', label: 'Marketplace commission', unit: '% of price' },
    ],
  },
  {
    title: 'Margins, GST and your profit',
    open: true,
    fields: [
      { key: 'retailerPct', label: 'Shop margin', unit: '% on its buying price', hint: '15% on the buying price is 13% of the selling price.' },
      { key: 'distributorPct', label: 'Distributor margin', unit: '% on its buying price' },
      { key: 'gstPct', label: 'GST rate', unit: '%', hint: 'Most packed food is 5%. Fizzy sweet and caffeinated drinks are 40%.' },
      { key: 'discountPct', label: 'Discount you plan to show off MRP', unit: '%' },
      { key: 'profitPct', label: 'Net profit you want', unit: '% of your sales' },
    ],
  },
];

const inr = (v: number) =>
  `${v < 0 ? '-' : ''}₹${Math.abs(v).toLocaleString('en-IN', {
    maximumFractionDigits: Math.abs(v) < 100 ? 1 : 0,
  })}`;

type Raw = Record<Key, string>;
const toRaw = (i: PricingInput) =>
  Object.fromEntries(Object.entries(i).map(([k, v]) => [k, String(v)])) as Raw;
const toInput = (r: Raw) =>
  Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Number(v) || 0])) as PricingInput;

const control =
  'w-full rounded-chip border border-line bg-paper px-3 py-2.5 text-ink focus:border-forest focus:outline-none';

export default function PricingCalculator() {
  const [productId, setProductId] = useState('biscuit');
  const [channelId, setChannelId] = useState<ChannelId>('distributor');
  const [raw, setRaw] = useState<Raw>(() => toRaw(exampleInput('biscuit', 'distributor')));
  const [testMrp, setTestMrp] = useState('');

  const input = toInput(raw);
  const result = price(input);
  const product = products.find((p) => p.id === productId)!;
  const channel = channels.find((c) => c.id === channelId)!;
  const tested = Number(testMrp) > 0 ? atMrp(input, Number(testMrp)) : null;
  const biggest = result ? Math.max(...result.lines.map((l) => Math.abs(l.value)), 1) : 1;

  const pickProduct = (id: string) => {
    setProductId(id);
    setRaw(toRaw(exampleInput(id, channelId)));
  };
  // Changing the channel keeps your costs and swaps only the selling fields.
  const pickChannel = (id: ChannelId) => {
    setChannelId(id);
    const next = channels.find((c) => c.id === id)!.values;
    setRaw((r) => ({ ...r, ...toRaw(next as PricingInput) }));
  };

  return (
    <div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <form onSubmit={(e) => e.preventDefault()} aria-label="Your costs">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-ink">
              Start from an example
              <select className={`${control} mt-1.5`} value={productId} onChange={(e) => pickProduct(e.target.value)}>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold text-ink">
              Where you sell it
              <select className={`${control} mt-1.5`} value={channelId} onChange={(e) => pickChannel(e.target.value as ChannelId)}>
                {channels.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="mt-3 text-sm text-ink-muted">
            {channel.note} The example numbers are made up to show the method. Replace them with your own,
            without GST if you claim it back.
          </p>
          <button
            type="button"
            onClick={() => setRaw(toRaw(exampleInput(productId, channelId)))}
            className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-forest hover:underline"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.7} aria-hidden />
            Reset to the example
          </button>

          <div className="mt-2 divide-y divide-line border-y border-line">
            {groups.map((g) => (
              <details key={g.title} open={g.open} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 font-heading text-base font-bold text-forest [&::-webkit-details-marker]:hidden">
                  {g.title}
                  <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" strokeWidth={1.7} aria-hidden />
                </summary>
                <div className="grid gap-x-4 gap-y-4 pb-6 sm:grid-cols-2">
                  {g.fields.map((f) => {
                    const unit = f.key === 'packSize' ? product.packUnit : f.unit;
                    return (
                      <label key={f.key} className="flex flex-col text-sm text-ink">
                        <span className="font-medium">{f.label}</span>
                        <span className="text-xs text-ink-muted">{unit}</span>
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          className={`${control} tnum mt-auto`}
                          value={raw[f.key]}
                          onChange={(e) => setRaw((r) => ({ ...r, [f.key]: e.target.value }))}
                          aria-describedby={f.hint ? `${f.key}-hint` : undefined}
                        />
                        {f.hint && (
                          <span id={`${f.key}-hint`} className="mt-1 text-xs text-ink-muted">{f.hint}</span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </details>
            ))}
          </div>
        </form>

        <aside aria-label="Your price" className="lg:sticky lg:top-28 lg:self-start" id="your-price">
          <div className="rounded-card bg-forest-deep p-6 text-cream md:p-8">
            {result ? (
              <>
                <p className="text-sm text-cream/80">Print this MRP (including all taxes)</p>
                <p className="tnum mt-1 font-heading text-5xl font-extrabold text-yellow" aria-live="polite">
                  {inr(result.mrp)}
                </p>
                <p className="tnum mt-1 text-sm text-cream/80">
                  ₹{result.unitSalePrice.toFixed(2)} per {product.packUnit}
                </p>
                <dl className="tnum mt-6 space-y-2.5 text-sm">
                  {[
                    ['Lowest MRP before you lose money', inr(Math.ceil(result.breakEvenMrp))],
                    ['Your full cost per pack', inr(result.costPerPack + result.perPackSelling)],
                    ['You collect per pack, before GST', inr(result.netPrice)],
                    ['Profit per pack at this MRP', inr(result.profitPerPack)],
                    ['Profit in a month', inr(result.monthlyProfit)],
                    [
                      'Packs a month needed to break even',
                      result.breakEvenPacks === null ? 'Never' : result.breakEvenPacks.toLocaleString('en-IN'),
                    ],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-4">
                      <dt className="text-cream/80">{k}</dt>
                      <dd className="font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : (
              <p role="alert" className="text-base leading-relaxed">
                No price can work with these numbers. Profit, marketing, returns and fees together take 100% or
                more of each sale. Lower one of them.
              </p>
            )}
          </div>

          <div className="mt-4 rounded-card border border-line bg-paper p-6">
            <label className="block text-sm font-semibold text-ink">
              Test a price, yours or a rival&apos;s
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                placeholder="MRP in ₹"
                className={`${control} tnum mt-1.5`}
                value={testMrp}
                onChange={(e) => setTestMrp(e.target.value)}
              />
            </label>
            <p className="tnum mt-3 text-sm text-ink-muted" aria-live="polite">
              {!tested
                ? 'See the profit or loss on each pack at that MRP.'
                : `${tested.profitPerPack >= 0 ? 'Profit' : 'Loss'} of ${inr(Math.abs(tested.profitPerPack))} a pack (${tested.marginPct.toFixed(1)}% of your sales).`}
            </p>
          </div>
        </aside>
      </div>

      {result && (
        <div className="mt-14 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <section aria-labelledby="split">
            <h2 id="split" className="t-subtitle text-forest">Where the buyer&apos;s {inr(result.sellingPrice)} goes</h2>
            <ul className="tnum mt-5 space-y-2.5 text-sm">
              {result.lines
                .filter((l) => Math.abs(l.value) >= 0.05)
                .map((l) => (
                  <li key={l.label}>
                    <div className="flex justify-between gap-4">
                      <span className={l.label === 'Your profit' ? 'font-semibold text-ink' : 'text-ink-muted'}>{l.label}</span>
                      <span className="font-semibold text-ink">{inr(l.value)}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-surface" aria-hidden>
                      <div
                        className={`h-full rounded-full ${l.label === 'Your profit' ? 'bg-yellow' : 'bg-forest/60'}`}
                        style={{ width: `${(Math.max(l.value, 0) / biggest) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
            </ul>
          </section>

          <section aria-labelledby="volume">
            <h2 id="volume" className="t-subtitle text-forest">The same product at other volumes</h2>
            <table className="tnum mt-5 w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-ink-muted">
                  <th scope="col" className="py-2 font-medium">Packs a month</th>
                  <th scope="col" className="py-2 text-right font-medium">MRP needed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[500, 1000, 5000, 10000, 50000].map((units) => (
                  <tr key={units}>
                    <td className="py-2.5 text-ink">{units.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 text-right font-semibold text-ink">
                      {inr(price({ ...input, unitsPerMonth: units })!.mrp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-sm text-ink-muted">
              This keeps wages, rent and machines the same at every volume. Very large volumes need more of all
              three.
            </p>
          </section>
        </div>
      )}

      {result && (
        <a
          href="#your-price"
          className="tnum sticky bottom-3 z-10 mt-8 flex min-h-12 items-center justify-between rounded-full bg-forest-deep px-5 text-sm text-cream shadow-lg lg:hidden"
        >
          <span>MRP for your numbers</span>
          <span className="font-heading text-xl font-extrabold text-yellow">{inr(result.mrp)}</span>
        </a>
      )}
    </div>
  );
}
