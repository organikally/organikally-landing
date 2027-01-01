import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import PageList from '@/components/library/PageList';
import { LINK_IN_TEXT, Questions, Table } from '@/components/read/Prose';
import JsonLd from '@/components/seo/JsonLd';
import AddToCartButton from '@/components/store/AddToCartButton';
import BackInStockForm from '@/components/store/BackInStockForm';
import Price from '@/components/store/Price';
import RatingStars from '@/components/store/RatingStars';
import StockBadge from '@/components/store/StockBadge';
import { rupees } from '@/components/market/money';
import { releasedPages } from '@/lib/library';
import { getNutrition, nutritionPath } from '@/lib/nutrition';
import { faqPageSchema, storeBreadcrumbSchema, storeItemListSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/site';
import { getProductReviews, getProducts } from '@/lib/store/api';
import { categoryHref } from '@/lib/store/categories';
import {
  KHAPLI_PATH,
  ROTIS_PER_PERSON,
  daysLasting,
  gramsADay,
  isKhapli,
  packKg,
  perKgPaise,
  perRotiPaise,
} from '@/lib/store/khapli';
import type { StorefrontProduct } from '@/lib/store/types';

// Read at request time, like the product pages, so price and stock here never differ
// from the price and stock there.
export const dynamic = 'force-dynamic';

const TITLE = 'Khapli Atta: 2 kg and 5 kg Price, and How to Choose';
const DESCRIPTION =
  'Khapli atta in 2 kg and 5 kg packs with price per kg. See how long each pack lasts your family, five label checks and the water for soft rotis.';
const SHARE = '/media/products/maharashtra-khapli-atta-5kg/pack.jpg';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: KHAPLI_PATH },
  openGraph: {
    type: 'website',
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE_URL}${KHAPLI_PATH}`,
    images: [{ url: SHARE, width: 1000, height: 1000, alt: 'Organikally khapli atta, 5 kg pack' }],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: [SHARE] },
};

type Pack = StorefrontProduct & { size: string; kg: number };

const H2 = 'scroll-mt-40 text-[1.75rem] !leading-9 text-ink md:text-[2rem] md:!leading-10';
const TEXT = 'text-pretty text-[1.125rem] leading-8 text-ink';
const PHOTO = 'w-full rounded-[24px] object-cover lg:rounded-[32px]';
const PEOPLE = [2, 4, 6];

async function khapliPacks(): Promise<Pack[]> {
  const shop = await getProducts({ page_size: 100 });
  return shop.items
    .flatMap((p) => {
      const kg = packKg(p.pack_size);
      return isKhapli(p.name) && kg ? [{ ...p, size: p.pack_size!, kg }] : [];
    })
    .sort((a, b) => a.kg - b.kg);
}

/** "The 2 kg pack is ₹349, or ₹174.50 a kg" */
const priceLine = (p: Pack) =>
  `The ${p.size} pack is ${rupees(p.price_paise)}, or ${rupees(perKgPaise(p.price_paise, p.kg))} a kg.`;

export default async function KhapliAttaPage() {
  const packs = await khapliPacks();
  const reviews = await Promise.all(packs.map((p) => getProductReviews(p.slug)));
  const said = reviews.flatMap((r) => r.items).slice(0, 4);
  const cheapest = packs.length ? Math.min(...packs.map((p) => p.price_paise)) : null;
  const nutritionSlug = packs.find((p) => getNutrition(p.slug))?.slug;
  const pages = releasedPages().filter((e) => isKhapli(e.slug));

  const faq: { q: string; a: string }[] = [
    ...(packs.length
      ? [
          {
            q: 'What is the price of khapli atta per kg?',
            a: `${packs.map(priceLine).join(' ')} These are read from our shop, so they match what you pay. Delivery is worked out at checkout.`,
          },
        ]
      : []),
    {
      q: 'Which is the best khapli atta in India?',
      a: 'No single pack is best for every home. Pick one that names khapli or emmer as its only ingredient, is freshly packed, shows the maker and licence details, and is fair on price per kg. Then buy the smallest size first and see how your family likes the roti.',
    },
    {
      q: 'Is khapli wheat the same as emmer wheat?',
      a: 'Yes. Khapli is the Indian name for emmer, Triticum dicoccum, one of the older cultivated wheats. In India it is grown mainly in the Deccan states, such as Maharashtra and Karnataka.',
    },
    {
      q: 'Why does khapli atta cost more than regular atta?',
      a: 'Emmer gives less grain per acre than modern wheat, it is grown on far fewer farms, its husk is hard to remove, and fewer mills handle it.',
    },
    {
      q: 'What are the drawbacks of khapli atta?',
      a: 'It costs more, the dough is less stretchy, rotis puff less and dry out faster, and it still contains gluten.',
    },
    {
      q: 'Is khapli atta gluten free?',
      a: 'No. Khapli is wheat and contains gluten. It is not safe for anyone with coeliac disease or a wheat allergy.',
    },
    {
      q: 'Can you eat khapli atta every day?',
      a: 'It is a whole wheat flour, so you can cook with it wherever you use atta. If a health condition changes what you eat, ask your doctor first.',
    },
  ];

  return (
    <>
      <JsonLd
        data={[
          storeBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Shop', path: '/store/' },
            { name: 'Atta & flours', path: categoryHref('Grains & Flours') },
            { name: 'Khapli atta', path: KHAPLI_PATH },
          ]),
          storeItemListSchema(
            'Khapli atta',
            KHAPLI_PATH,
            packs.map((p) => ({ name: p.name, path: `/store/${p.slug}/` })),
          ),
          faqPageSchema(faq),
        ]}
      />

      <div className="mx-auto max-w-[1296px] px-4 pb-16 lg:px-6 lg:pb-24">
        <header className="relative overflow-hidden rounded-[24px] bg-[#E6CBA6] lg:rounded-[32px]">
          <div className="relative z-10 px-6 pb-4 pt-6 md:absolute md:inset-y-0 md:left-0 md:flex md:w-[40%] md:flex-col md:justify-center md:pl-12 md:pr-0 lg:pl-16">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-note text-ink">
              <Link href="/store/" className="underline-offset-4 hover:underline">
                Shop
              </Link>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
              <Link
                href={categoryHref('Grains & Flours')}
                className="underline-offset-4 hover:underline"
              >
                Atta &amp; flours
              </Link>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
              <span aria-current="page">Khapli atta</span>
            </nav>
            <h1 className="mt-3 text-head">Khapli atta</h1>
            <p className="mt-2 max-w-96 text-copy text-ink md:mt-4 lg:text-lead">
              Flour from khapli, the old wheat also called emmer.
              {cheapest != null && ` Packs from ${rupees(cheapest)}.`} It is wheat, so it has
              gluten.
            </p>
            <a
              href="#packs"
              className="mt-4 inline-flex h-12 w-max items-center rounded-full bg-forest px-6 text-copy font-semibold text-paper transition hover:bg-forest-deep active:scale-[0.98] md:mt-6"
            >
              See the packs
            </a>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/home2/banner-khapli.webp"
            alt="A puffed khapli roti on a tawa beside a bag of Maharashtra khapli atta"
            width={1903}
            height={826}
            fetchPriority="high"
            className="aspect-[4/3] w-full object-cover object-right md:aspect-[5/2]"
          />
        </header>

        <section id="packs" aria-labelledby="packs-title" className="mt-12 scroll-mt-40 lg:mt-16">
          <h2 id="packs-title" className={H2}>
            Khapli atta price by pack size
          </h2>
          {packs.length === 0 ? (
            <p className={`mt-4 ${TEXT}`}>
              No khapli pack is listed just now.{' '}
              <Link href="/store/" className={LINK_IN_TEXT}>
                See the whole shop
              </Link>
              .
            </p>
          ) : (
            <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:gap-6">
              {packs.map((p) => (
                <li key={p.slug} className="flex flex-col gap-4 rounded-card bg-white p-4 md:p-6">
                  <div className="flex items-start gap-4 lg:gap-6">
                    <Link href={`/store/${p.slug}/`} className="shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.primary_image}
                        alt={p.name}
                        width={200}
                        height={200}
                        className="h-28 w-28 rounded-2xl object-cover lg:h-48 lg:w-48"
                      />
                    </Link>
                    <div className="flex min-w-0 flex-col items-start gap-2">
                      <h3 className="text-title">
                        <Link href={`/store/${p.slug}/`} className="underline-offset-4 hover:underline">
                          {p.size} pack
                        </Link>
                      </h3>
                      <Price
                        pricePaise={p.price_paise}
                        compareAtPaise={p.compare_at_price_paise}
                        memberPaise={p.member_price_paise}
                      />
                      <p className="tnum text-copy text-ink">
                        {rupees(perKgPaise(p.price_paise, p.kg))} a kg
                        {p.member_price_paise ? ' at the regular price' : ''}
                      </p>
                      <StockBadge
                        inStock={p.in_stock}
                        lowStock={p.low_stock}
                        sellableQty={p.sellable_qty}
                      />
                    </div>
                  </div>
                  <div className="mt-auto">
                    <AddToCartButton
                      product={p}
                      className="w-full"
                      soldOut={
                        <>
                          <p className="mb-2 text-note text-ink-muted">
                            Leave your email and we will write when the {p.size} pack is back.
                          </p>
                          <BackInStockForm productId={p.id} compact />
                        </>
                      }
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {packs.length > 0 && (
          <section
            aria-labelledby="lasts-title"
            className="mt-16 grid items-center gap-8 lg:mt-24 lg:grid-cols-2 lg:gap-12"
          >
            <div className="min-w-0 space-y-4">
              <h2 id="lasts-title" className={H2}>
                Which pack is right for your family?
              </h2>
              <p className={TEXT}>
                Counted on {ROTIS_PER_PERSON} rotis a person a day, and about 30 g of atta a roti
                (250 g makes 8).
              </p>
              <Table
                fit
                head={['At home', 'Atta a day', ...packs.map((p) => `${p.size} lasts`)]}
                rows={PEOPLE.map((n) => [
                  `${n} people`,
                  `${gramsADay(n)} g`,
                  ...packs.map((p) => `about ${daysLasting(p.kg, n)} days`),
                ])}
              />
              <p className={TEXT}>
                The flour in one roti costs about{' '}
                {packs
                  .map((p) => `${rupees(perRotiPaise(p.price_paise, p.kg))} from the ${p.size} pack`)
                  .join(' and ')}
                . Mix it half and half with your usual atta and a pack lasts twice as long.
              </p>
              <p className={TEXT}>
                Whole grain flour goes stale, so choose the size you will finish within a few weeks.
              </p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/media/home2/meal-roti.webp"
              alt="A basket of fresh rotis by a window, with a rolling pin in front"
              width={800}
              height={800}
              loading="lazy"
              className={`${PHOTO} aspect-square`}
            />
          </section>
        )}

        <section aria-labelledby="vs-title" className="mt-16 lg:mt-24">
          <h2 id="vs-title" className={H2}>
            Khapli wheat atta vs regular wheat atta
          </h2>
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/media/library/khapli-atta-vs-regular-wheat-atta/cover.webp"
              alt="Two kinds of wheat grain in brass bowls, each with its flour in front"
              width={1200}
              height={800}
              loading="lazy"
              className={`${PHOTO} aspect-[3/2] lg:aspect-square`}
            />
            <div className="min-w-0 space-y-4">
              <Table
                fit
                head={['Point', 'Khapli atta', 'Regular atta']}
                rows={[
                  ['Grain', 'Emmer, an older wheat', 'Common wheat'],
                  ['Gluten', 'Yes', 'Yes'],
                  ['Taste', 'Nutty, slightly sweet', 'Mild and familiar'],
                  ['Dough', 'Less stretchy, needs a gentle hand', 'Stretchy and forgiving'],
                  ['Roti', 'Denser, puffs less', 'Puffs readily'],
                  ['Colour', 'Often darker', 'Golden beige'],
                  ['Price a kg', 'Usually higher', 'Usually lower'],
                ]}
              />
              <p className={TEXT}>
                Want soft, puffed rotis at the lower price? Stay with regular atta. Want a nuttier
                roti and can give the dough time? Try khapli. There is more in our{' '}
                <Link href="/compare/khapli-atta-vs-regular-wheat-atta/" className={LINK_IN_TEXT}>
                  longer comparison of the two flours
                </Link>
                .
              </p>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="choose-title"
          className="mt-16 grid items-center gap-8 rounded-[24px] bg-market-pista p-6 md:p-12 lg:mt-24 lg:grid-cols-2 lg:gap-12 lg:rounded-[32px]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/library/khapli-atta-for-weight-loss-and-diabetes/1.webp"
            alt="Khapli grain in a brass bowl and ears of wheat beside a plate of khapli flour"
            width={762}
            height={504}
            loading="lazy"
            className={`${PHOTO} aspect-[3/2] lg:order-last`}
          />
          <div>
            <h2 id="choose-title" className={H2}>
              How to choose khapli atta
            </h2>
            <ol className={`mt-4 list-decimal space-y-3 pl-6 marker:font-semibold ${TEXT}`}>
              <li>
                <strong>The grain.</strong> The pack should say khapli or emmer.
              </li>
              <li>
                <strong>The ingredients.</strong> Plain khapli atta lists one. A multigrain or blend
                can carry khapli in its name, so look for the percentage.
              </li>
              <li>
                <strong>The dates.</strong> Check packed on and use by, and take the newer pack.
              </li>
              <li>
                <strong>The maker.</strong> Name, address, FSSAI licence number, weight and MRP
                should all be printed.
              </li>
              <li>
                <strong>The price a kg.</strong> Compare that, not the price of the pack.
              </li>
            </ol>
            <p className={`mt-4 ${TEXT}`}>
              Ours lists one ingredient, khapli (emmer) wheat flour.
              {nutritionSlug && (
                <>
                  {' '}
                  <Link href={nutritionPath(nutritionSlug)} className={LINK_IN_TEXT}>
                    Read its nutrition figures
                  </Link>
                  .
                </>
              )}
            </p>
          </div>
        </section>

        <section
          aria-labelledby="roti-title"
          className="mt-16 grid items-center gap-8 lg:mt-24 lg:grid-cols-2 lg:gap-12"
        >
          <div className="min-w-0 space-y-4">
            <h2 id="roti-title" className={H2}>
              Water and resting time for soft khapli rotis
            </h2>
            <Table
              fit
              head={['Khapli atta', 'Warm water', 'Rotis']}
              rows={[
                ['250 g', 'about 160 ml', '8'],
                ['500 g', 'about 320 ml', '16'],
              ]}
            />
            <p className={TEXT}>
              Hold back some water and add it by the spoon until the dough is soft and slightly
              tacky. Knead for 6 minutes, then cover and rest it for 30 minutes. Roll a little thicker than a usual phulka, cook on a hot tawa and keep the rotis
              wrapped in cloth.
            </p>
            <p className={TEXT}>
              Follow each step in our{' '}
              <Link href="/recipes/khapli-atta-roti-recipe/" className={LINK_IN_TEXT}>
                khapli atta roti recipe
              </Link>
              .
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/library/khapli-atta-vs-regular-wheat-atta/2.webp"
            alt="Hands rolling a khapli roti while another puffs on the tawa"
            width={620}
            height={412}
            loading="lazy"
            className={`${PHOTO} aspect-[3/2]`}
          />
        </section>

        <section
          aria-labelledby="store-title"
          className="mt-16 rounded-[24px] bg-market-wheat p-6 md:p-12 lg:mt-24 lg:rounded-[32px]"
        >
          <h2 id="store-title" className={H2}>
            How to store khapli atta
          </h2>
          <p className={`mt-4 max-w-3xl ${TEXT}`}>
            Move it from the opened pack into an airtight steel or glass jar and keep it somewhere
            cool and dry. In very hot or humid weeks, the fridge helps. Do not pour new flour over
            old. If it smells sour, bitter or musty, throw it away.
          </p>
        </section>

        {said.length > 0 && (
          <section aria-labelledby="said-title" className="mt-16 lg:mt-24">
            <h2 id="said-title" className={H2}>
              What buyers say
            </h2>
            <ul className="mt-6 grid gap-4 md:grid-cols-2">
              {said.map((r) => (
                <li key={r.id} className="rounded-card bg-white p-6">
                  <RatingStars value={r.rating} size={15} />
                  <p className="mt-2 text-copy text-ink">{r.body}</p>
                  <p className="mt-2 text-note text-ink-muted">
                    {r.customer_name}
                    {r.verified_purchase ? ', bought from us' : ''}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <Questions
          title="Khapli atta questions"
          className="mt-16 lg:mt-24"
          items={faq}
        />

        <PageList title="More on khapli atta" pages={pages} />
      </div>
    </>
  );
}
