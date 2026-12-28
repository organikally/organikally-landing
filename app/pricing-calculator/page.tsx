import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Contents from '@/components/read/Contents';
import { H2 as Heading, P, Questions, Table, slugOf } from '@/components/read/Prose';
import StoryShell, { StoryTitle } from '@/components/story/StoryShell';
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
  <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-forest underline underline-offset-4">
    {children}
  </a>
);

const PARTS = [
  'The pricing formula',
  'A worked example',
  'What drives the price in each category',
  'What large food companies keep',
  'How companies actually set prices',
  'Selling-side benchmarks',
  'Costs people forget',
] as const;
const stops = PARTS.map((label) => ({ id: slugOf(label), label }));
const H2 = ({ part }: { part: (typeof PARTS)[number] }) => <Heading id={slugOf(part)}>{part}</Heading>;

export default function PricingCalculatorPage() {
  return (
    <StoryShell>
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

      <StoryTitle title="Food and FMCG pricing calculator">
        Put in every cost of a packaged food or drink. Get the MRP to print, the lowest price you can
        accept, and where each rupee goes.
      </StoryTitle>
      <PricingCalculator />

      <div className="mt-16 grid grid-cols-1 gap-8 lg:mt-24 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-16">
        <div className="lg:order-last">
          <div className="lg:sticky lg:top-40">
            <Contents stops={stops} />
          </div>
        </div>
        <div className="min-w-0 max-w-[46rem] space-y-6 [&>:first-child]:pt-0">
        <H2 part="The pricing formula" />
        <Table head={['Step', 'How it is worked out']} rows={formula.map(([term, meaning]) => [term, meaning])} />
        <H2 part="A worked example" />
        <P>
          Take a made-up {input.packSize} g pack of cookies, {input.unitsPerMonth.toLocaleString('en-IN')} packs a
          month, sold through a distributor.
        </P>
        <ol className="list-decimal space-y-3 pl-6 text-[1.125rem] leading-8 text-ink marker:font-semibold marker:text-forest">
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
        <P>
          Ingredients are only about {Math.round((ex.material / ex.mrp) * 100)}% of this MRP. Volume, trade margins and
          the cost of selling move the price far more than most new makers expect.
        </P>
        <H2 part="What drives the price in each category" />
        <P>
          The formula is the same for every product. What changes is which cost is heaviest. Tax rates are the common
          ones since 22 September 2025, so check your HSN code against the{' '}
          <A href="https://gstcouncil.gov.in/sites/default/files/2025-09/press_release_press_information_bureau.pdf">
            GST Council release
          </A>
          .
        </P>
        <Table
            head={['Category and GST', 'Watch these costs']}
            rows={categories.map((c) => [
              <>
                {c.name}
                <span className="block font-normal text-ink-muted">GST {c.gst}</span>
              </>,
              c.drivers,
            ])}
          />
        <H2 part="What large food companies keep" />
        <P>
          Operating margin is profit from running the business as a share of sales, before interest, depreciation and
          tax. It is not the same as the net profit you enter above. Branded products keep far more than commodities.
        </P>
        <Table
            head={['Company', 'Margin', 'Period and source']}
            rows={margins.map((m) => [
              <>
                {m.company}
                <span className="block font-normal text-ink-muted">{m.sells}</span>
              </>,
              m.opm,
              <A key={m.href} href={m.href}>
                {m.year}
              </A>,
            ])}
          />
        <H2 part="How companies actually set prices" />
        <P>
          There are three common methods. A{' '}
          <A href="https://hinterhuber.com/wp-content/uploads/2021/03/Customer_value_based_pricing_strategies_obstacles_JoBS_2008-1.pdf">
            review of about two dozen studies by Andreas Hinterhuber (2008)
          </A>{' '}
          measured how much each one influences real pricing. The studies covered many industries, mostly outside food.
        </P>
        <ul className="list-disc space-y-3 pl-6 text-[1.125rem] leading-8 text-ink marker:text-forest">
          <li><strong className="text-ink">Competitor-based, 44%.</strong> Look at rival prices and sit above, below or level.</li>
          <li><strong className="text-ink">Cost-plus, 37%.</strong> Add a margin to cost. Simple, but it ignores what buyers will pay.</li>
          <li><strong className="text-ink">Value-based, 17%.</strong> Price on what the product is worth to the buyer.</li>
        </ul>
        <P>
          Value-based pricing is the least used and has the better results in research. A{' '}
          <A href="https://hinterhuber.scrdesign.com/wp-content/uploads/2021/04/Pricing_orientation_pricing_capabilities_firm_performance_MD_2013.pdf">
            2013 survey of 1,812 pricing professionals
          </A>{' '}
          linked it with stronger company performance.
        </P>
        <P>
          To learn what buyers will pay, ask them four questions, known as the Van Westendorp method. At what price is
          this so cheap that you doubt it? A bargain? Getting expensive? Too expensive to buy? The answers show the
          range that most people accept.
        </P>
        <H2 part="Selling-side benchmarks" />
        <P>
          Checked on {CHECKED}. Published fees and trade estimates are mixed here, so each row names its source. Fees
          change.
        </P>
        <Table
            head={['What', 'Usual figure', 'Source']}
            rows={benchmarks.map((b) => [
              b.item,
              b.figure,
              b.sources.map((x) => (
                <A key={x.href} href={x.href}>
                  {x.name}
                </A>
              )),
            ])}
          />
        <H2 part="Costs people forget" />
        <ul className="list-disc space-y-3 pl-6 text-[1.125rem] leading-8 text-ink marker:text-forest">
          <li>Weight lost in cleaning, baking, roasting, grinding and filling.</li>
          <li>Money earned back from oil cake, husk, peel or trimmings.</li>
          <li>Licences, lab reports, trademark fees and plastic-waste (EPR) charges.</li>
          <li>Interest on stock in the warehouse and on bills not yet paid.</li>
          <li>Leaks, damaged parcels, expired stock and free replacements.</li>
          <li>Free stock and discounts given to shops to get on the shelf.</li>
          <li>Cold storage and chilled transport for perishable goods.</li>
          <li>Your own salary.</li>
        </ul>
        <P>
          Printing rules for MRP and unit sale price are in the{' '}
          <A href="https://www.khaitanco.com/sites/default/files/2026-03/Legal%20Metrology%20(Packaged%20Commodities)%20Rules%202011.pdf">
            Legal Metrology (Packaged Commodities) Rules
          </A>
          . This calculator is a guide, not tax or legal advice.
        </P>
        <Questions title="Questions people ask" className="!mt-12" items={faqs} />
        </div>
      </div>
    </StoryShell>
  );
}
