import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import MarketingShell, { Section, PageHero } from '@/components/marketing/MarketingShell';
import PricingCalculator from '@/components/pricing/PricingCalculator';
import JsonLd from '@/components/seo/JsonLd';
import { exampleInput, price } from '@/lib/pricing';
import { breadcrumbSchema, faqPageSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/site';

const PATH = '/pricing-calculator/';
const TITLE = 'Food and FMCG Pricing Calculator: MRP and Margin Formula';
const DESCRIPTION =
  'Free MRP calculator for packaged food and drink in India: snacks, bakery, beverages, spices, dairy, staples. All costs, trade margins and GST.';
const CHECKED = '26 December 2026';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: TITLE, description: DESCRIPTION, url: PATH, type: 'website' },
};

// The worked example is computed by the same code as the calculator, so the two
// can never disagree.
const input = exampleInput('biscuit', 'distributor');
const ex = price(input)!;
const rs = (v: number) => `₹${v.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const formula: Array<[string, string]> = [
  ['Material in one pack', 'raw material kilos × price, minus by-product sales, plus other ingredients. Raw material kilos = pack weight ÷ (yield × (1 − wastage)).'],
  ['C, your cost per pack', 'material + packaging + processing and inward freight + (monthly wages, rent, storage, salaries, testing, licences, machine wear, research and branding) ÷ packs sold in a month + interest on money blocked.'],
  ['F, selling cost per pack', '(delivery + order fees − delivery charge the buyer pays) ÷ packs in one order.'],
  ['R, what you must collect before GST', '(C + F) ÷ (1 − S − profit). S is the share of each sale that goes to marketing, returns, payment fees and commission.'],
  ['Selling price', 'R × (1 + distributor margin) × (1 + shop margin) × (1 + GST).'],
  ['MRP', 'selling price ÷ (1 − planned discount), rounded up to a whole rupee.'],
];

const faqs = [
  { q: 'How do I calculate the MRP of a food product?', a: 'Add up the full cost of one pack, including a share of rent, salaries, research and branding. Divide by 1 minus your marketing, returns, fees and profit percentages. Then add the distributor margin, the shop margin and GST. The result is the lowest MRP that gives you that profit.' },
  { q: 'What is the difference between margin and markup?', a: 'Markup is profit as a share of cost. Margin is profit as a share of the selling price. Buy at ₹100 and sell at ₹125: the markup is 25% and the margin is 20%.' },
  { q: 'Is GST included in MRP?', a: 'Yes. In India the MRP on a pre-packed product includes all taxes, and no shop may charge more than it.' },
  { q: 'How much margin do distributors and shops take in India?', a: 'Trade guides put distributors at about 3% to 8% on packaged goods and shops at about 10% to 20%. New brands are often asked for more. These are not official figures, so confirm them with your own trade partners.' },
  { q: 'What profit margin do food companies make in India?', a: 'In the latest full year, large listed branded food and drink makers kept about 14% to 23% of sales as operating profit. An edible oil and staples company kept about 3%. This is profit before interest, depreciation and tax, so your final profit will be lower.' },
  { q: 'What is unit sale price?', a: 'It is the price per kilogram, litre, gram or millilitre, printed next to the MRP on most pre-packed goods so buyers can compare pack sizes.' },
  { q: 'Should I price on cost, on competitors or on value?', a: 'Use all three. Your cost sets the lowest price you can accept. Rival prices show the range buyers already know. What your product is worth to the buyer decides where you sit in that range.' },
];

type Source = { name: string; href: string };
const benchmarks: Array<{ item: string; figure: string; sources: Source[] }> = [
  { item: 'Distributor margin', figure: 'About 3% to 8% on packaged goods', sources: [{ name: 'trade guide', href: 'https://spirestock.com/blog/fmcg-distributor-margin-profit-guide-india' }] },
  { item: 'Shop margin', figure: 'About 10% to 20%, more for new brands', sources: [{ name: 'trade guide', href: 'https://kirana.club/resources/fmcg-distributor-kirana-margins' }] },
  { item: 'Payment gateway', figure: '2% per payment, plus 18% GST on the fee', sources: [{ name: 'Razorpay pricing', href: 'https://razorpay.com/pricing/' }] },
  { item: 'Amazon grocery', figure: '0% referral fee up to ₹1,000. Closing and delivery fees are extra', sources: [{ name: 'Amazon fees', href: 'https://sell.amazon.in/fees-and-pricing' }] },
  { item: 'Online food brands, gross margin', figure: '40% to 55% is called strong', sources: [{ name: 'consultancy estimate', href: 'https://projectsupply.in/blog/d2c-india-financial-benchmarks-2026' }] },
];

// Common rates from 22 September 2025. The HSN code decides the real one.
const categories = [
  { name: 'Biscuits, cakes and bakery', drivers: 'Flour, sugar and fat prices, water lost in baking, short shelf life', gst: '5%' },
  { name: 'Namkeen and snacks', drivers: 'Frying oil, seasoning, airtight pouches, broken packs', gst: '5% when packed and labelled' },
  { name: 'Soft drinks and juices', drivers: 'Bottle or carton, freight on water weight, season', gst: '5% fruit drinks, 40% sweet fizzy and caffeinated' },
  { name: 'Dairy', drivers: 'Milk price, cold chain, spoilage', gst: '5% ghee and butter, nil UHT milk and packed paneer' },
  { name: 'Spices and masalas', drivers: 'Crop price swings, cleaning and grinding loss, lab tests', gst: '5%' },
  { name: 'Sauces, jams and pickles', drivers: 'Glass jars, breakage, cooking loss', gst: '5%' },
  { name: 'Flour, pulses, rice and grains', drivers: 'Commodity price, heavy freight, thin margins', gst: '5% packed and labelled, nil loose' },
  { name: 'Edible oils', drivers: 'Seed price, extraction yield, by-product sales', gst: '5%' },
  { name: 'Dry fruits and nuts', drivers: 'Crop price, sorting loss, money held in stock', gst: '5%' },
];

// Operating margin: profit from running the business as a share of sales,
// before interest, depreciation and tax.
const margins = [
  { company: 'Nestle India', sells: 'Noodles, dairy, coffee, chocolate', opm: '23%', year: 'Year to March 2026', href: 'https://www.screener.in/company/NESTLEIND/' },
  { company: 'Varun Beverages', sells: 'Bottled soft drinks', opm: '23%', year: 'Year to December 2025', href: 'https://www.screener.in/company/VBL/consolidated/' },
  { company: 'Britannia', sells: 'Biscuits, bakery, dairy', opm: '18%', year: 'Year to March 2026', href: 'https://www.screener.in/company/BRITANNIA/consolidated/' },
  { company: 'Marico', sells: 'Oils, foods, personal care', opm: '17%', year: 'Year to March 2026', href: 'https://www.screener.in/company/MARICO/consolidated/' },
  { company: 'Tata Consumer', sells: 'Tea, salt, pulses, drinks', opm: '14%', year: 'Year to March 2026', href: 'https://www.screener.in/company/TATACONSUM/consolidated/' },
  { company: 'Bikaji', sells: 'Namkeen and sweets', opm: '14%', year: 'Year to March 2026', href: 'https://www.screener.in/company/BIKAJI/consolidated/' },
  { company: 'AWL Agri Business', sells: 'Edible oil and staples', opm: '2.9%', year: 'Year to March 2026', href: 'https://www.screener.in/company/AWL/consolidated/' },
];

const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="text-forest underline underline-offset-2">
    {children}
  </a>
);

const H2 = ({ children }: { children: ReactNode }) => <h2 className="t-title text-forest">{children}</h2>;

export default function PricingCalculatorPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'WebApplication',
            name: 'Food and FMCG Pricing Calculator',
            url: `${SITE_URL}${PATH}`,
            description: DESCRIPTION,
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Any',
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
          },
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Pricing calculator', path: PATH },
          ]),
          faqPageSchema(faqs),
        ]}
      />

      <Section className="pb-10 md:pb-14">
        <PageHero
          eyebrow="Free tool"
          title="Food and FMCG pricing calculator"
          lead="For any packaged food or drink: bakery, snacks, beverages, dairy, spices, sauces, staples and more. Put in every cost and get the MRP to print, the lowest price you can accept and where each rupee goes."
        />
      </Section>

      <Section className="pb-16 md:pb-24">
        <PricingCalculator />
      </Section>

      <Section tone="surface" className="py-14 md:py-20">
        <H2>The pricing formula</H2>
        <dl className="mt-8 grid gap-6 md:grid-cols-2">
          {formula.map(([term, meaning]) => (
            <div key={term}>
              <dt className="font-heading text-base font-bold text-ink">{term}</dt>
              <dd className="mt-1.5 text-base leading-relaxed text-ink-muted">= {meaning}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section width="measure" className="py-14 md:py-20">
        <H2>A worked example</H2>
        <p className="mt-5 text-ink-muted">
          Take a made-up {input.packSize} g pack of cookies, {input.unitsPerMonth.toLocaleString('en-IN')} packs a
          month, sold through a distributor.
        </p>
        <ol className="mt-5 list-decimal space-y-3 pl-5 text-ink-muted">
          <li>
            The dough mix costs ₹{input.rawPricePerKg} a kilo and 100 kg of it bakes into {input.yieldPct} kg. With
            flavourings, ingredients in one pack cost <strong className="text-ink">{rs(ex.material)}</strong>.
          </li>
          <li>
            Packaging, processing and freight take it to <strong className="text-ink">{rs(ex.direct)}</strong>.
          </li>
          <li>
            Wages, rent, salaries, storage, machines, research and branding add {rs(ex.overheadPerPack)} a pack, and
            interest on blocked money adds {rs(ex.moneyCost)}. Cost per pack:{' '}
            <strong className="text-ink">{rs(ex.costPerPack)}</strong>.
          </li>
          <li>Delivery to the distributor adds {rs(ex.perPackSelling)} a pack.</li>
          <li>
            Marketing {input.marketingPct}%, returns {input.returnsPct}% and a {input.profitPct}% profit mean the maker must collect <strong className="text-ink">{rs(ex.netPrice)}</strong>{' '}
            before GST.
          </li>
          <li>
            Add {input.distributorPct}% for the distributor, {input.retailerPct}% for the shop and {input.gstPct}% GST. The MRP is <strong className="text-ink">{rs(ex.mrp)}</strong>.
          </li>
        </ol>
        <p className="mt-5 text-ink-muted">
          Ingredients are only about {Math.round((ex.material / ex.mrp) * 100)}% of this MRP. Volume, trade margins and
          the cost of selling move the price far more than most new makers expect.
        </p>
      </Section>

      <Section className="pb-14 md:pb-20">
        <H2>What drives the price in each category</H2>
        <p className="mt-4 max-w-measure text-ink-muted">
          The formula is the same for every product. What changes is which cost is heaviest. Tax rates are the common
          ones since 22 September 2025, so check your HSN code against the{' '}
          <A href="https://gstcouncil.gov.in/sites/default/files/2025-09/press_release_press_information_bureau.pdf">
            GST Council release
          </A>
          .
        </p>
        <div className="mt-8">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-ink-muted">
                <th scope="col" className="w-2/5 py-2 pr-4 font-medium">Category and GST</th>
                <th scope="col" className="py-2 font-medium">Watch these costs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {categories.map((c) => (
                <tr key={c.name} className="align-top">
                  <th scope="row" className="py-3 pr-4 font-semibold text-ink">
                    {c.name}
                    <span className="block font-normal text-ink-muted">GST {c.gst}</span>
                  </th>
                  <td className="py-3 text-ink-muted">{c.drivers}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section className="pb-14 md:pb-20">
        <H2>What large food companies keep</H2>
        <p className="mt-4 max-w-measure text-ink-muted">
          Operating margin is profit from running the business as a share of sales, before interest, depreciation and
          tax. It is not the same as the net profit you enter above. Branded products keep far more than commodities.
        </p>
        <div className="mt-8">
          <table className="tnum w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-ink-muted">
                <th scope="col" className="py-2 pr-4 font-medium">Company</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Margin</th>
                <th scope="col" className="py-2 font-medium">Period and source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {margins.map((m) => (
                <tr key={m.company}>
                  <th scope="row" className="py-3 pr-4 font-semibold text-ink">
                    {m.company}
                    <span className="block font-normal text-ink-muted">{m.sells}</span>
                  </th>
                  <td className="py-3 pr-4 text-right font-semibold text-ink">{m.opm}</td>
                  <td className="py-3">
                    <A href={m.href}>{m.year}</A>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section width="measure" className="pb-14 md:pb-20">
        <H2>How companies actually set prices</H2>
        <p className="mt-5 text-ink-muted">
          There are three common methods. A{' '}
          <A href="https://hinterhuber.com/wp-content/uploads/2021/03/Customer_value_based_pricing_strategies_obstacles_JoBS_2008-1.pdf">
            review of about two dozen studies by Andreas Hinterhuber (2008)
          </A>{' '}
          measured how much each one influences real pricing. The studies covered many industries, mostly outside food.
        </p>
        <ul className="mt-5 space-y-3 text-ink-muted">
          <li><strong className="text-ink">Competitor-based, 44%.</strong> Look at rival prices and sit above, below or level.</li>
          <li><strong className="text-ink">Cost-plus, 37%.</strong> Add a margin to cost. Simple, but it ignores what buyers will pay.</li>
          <li><strong className="text-ink">Value-based, 17%.</strong> Price on what the product is worth to the buyer.</li>
        </ul>
        <p className="mt-5 text-ink-muted">
          Value-based pricing is the least used and has the better results in research. A{' '}
          <A href="https://hinterhuber.scrdesign.com/wp-content/uploads/2021/04/Pricing_orientation_pricing_capabilities_firm_performance_MD_2013.pdf">
            2013 survey of 1,812 pricing professionals
          </A>{' '}
          linked it with stronger company performance.
        </p>
        <p className="mt-5 text-ink-muted">
          To learn what buyers will pay, ask them four questions, known as the Van Westendorp method. At what price is
          this so cheap that you doubt it? A bargain? Getting expensive? Too expensive to buy? The answers show the
          range that most people accept.
        </p>
      </Section>

      <Section tone="surface" className="py-14 md:py-20">
        <H2>Selling-side benchmarks</H2>
        <p className="mt-4 max-w-measure text-ink-muted">
          Checked on {CHECKED}. Published fees and trade estimates are mixed here, so each row names its source. Fees
          change.
        </p>
        <ul className="mt-8 divide-y divide-line">
          {benchmarks.map((b) => (
            <li key={b.item} className="grid gap-1 py-4 md:grid-cols-[2fr_2fr_1fr] md:gap-6">
              <span className="font-semibold text-ink">{b.item}</span>
              <span className="text-ink-muted">{b.figure}</span>
              <span className="text-sm">
                {b.sources.map((s, i) => (
                  <span key={s.href}>
                    {i > 0 && ', '}
                    <A href={s.href}>{s.name}</A>
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section width="measure" className="py-14 md:py-20">
        <H2>Costs people forget</H2>
        <ul className="mt-6 list-disc space-y-2 pl-5 text-ink-muted">
          <li>Weight lost in cleaning, baking, roasting, grinding and filling.</li>
          <li>Money earned back from oil cake, husk, peel or trimmings.</li>
          <li>Licences, lab reports, trademark fees and plastic-waste (EPR) charges.</li>
          <li>Interest on stock in the warehouse and on bills not yet paid.</li>
          <li>Leaks, damaged parcels, expired stock and free replacements.</li>
          <li>Free stock and discounts given to shops to get on the shelf.</li>
          <li>Cold storage and chilled transport for perishable goods.</li>
          <li>Your own salary.</li>
        </ul>
        <p className="mt-5 text-ink-muted">
          Printing rules for MRP and unit sale price are in the{' '}
          <A href="https://www.khaitanco.com/sites/default/files/2026-03/Legal%20Metrology%20(Packaged%20Commodities)%20Rules%202011.pdf">
            Legal Metrology (Packaged Commodities) Rules
          </A>
          . This calculator is a guide, not tax or legal advice.
        </p>
      </Section>

      <Section width="measure" className="pb-20 md:pb-28">
        <H2>Questions people ask</H2>
        <dl className="mt-8 space-y-7">
          {faqs.map((f) => (
            <div key={f.q}>
              <dt className="font-heading text-base font-bold text-ink">{f.q}</dt>
              <dd className="mt-2 text-ink-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </MarketingShell>
  );
}
