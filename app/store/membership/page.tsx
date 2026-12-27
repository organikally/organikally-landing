import type { Metadata } from 'next';
import JsonLd from '@/components/seo/JsonLd';
import { rupees } from '@/components/market/money';
import ClubGate from '@/components/store/membership/ClubGate';
import ClubTiles from '@/components/store/membership/ClubTiles';
import ClubYear from '@/components/store/membership/ClubYear';
import CoinStory from '@/components/store/membership/CoinStory';
import JoinCard, { ClubJoin, JoinBar } from '@/components/store/membership/JoinCard';
import MembershipFaq, { type MembershipFaqItem } from '@/components/store/membership/MembershipFaq';
import SameBasket from '@/components/store/membership/SameBasket';
import SavingsCalculator from '@/components/store/membership/SavingsCalculator';
import { getMembershipPlan, getProducts, getStoreConfig } from '@/lib/store/api';
import { storeBreadcrumbSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/site';

// Organikally Club (MEMBERSHIP_CONTRACT §7). Every number on this page is read from the live
// plan, delivery terms and prices; the plan falls back to the seeded default only when the
// server cannot be reached. Membership only: no health or nutrition claims.
export const revalidate = 300;

export function generateMetadata(): Metadata {
  return {
    title: 'Organikally Club',
    description:
      'Join Organikally Club for free delivery on every order, everyday member savings, and Organikally Coins that earn faster and redeem at full value.',
    alternates: { canonical: '/store/membership/' },
    openGraph: {
      type: 'website',
      title: 'Organikally Club · Membership',
      description:
        'Free delivery, member savings and Organikally Coins that go further. One annual membership.',
      url: `${SITE_URL}/store/membership/`,
      images: [{ url: '/hero/poster.jpg', width: 1280, height: 720, alt: 'Organikally Club' }],
    },
  };
}

/** A paper tag laid on the photo. */
const TAG =
  'absolute rounded-full bg-white px-4 py-2 text-note font-semibold text-ink shadow-md md:px-5 md:py-3 md:text-lead md:!leading-6';

/** The example basket: everyday packs, priced both ways. */
const BASKET = [
  'organic-toor-arhar-dal-1kg',
  'cold-pressed-yellow-mustard-oil-1l',
  'desi-khand-raw-cane-sugar-1kg',
];

export default async function MembershipPage() {
  const [plan, config, products] = await Promise.all([
    getMembershipPlan(),
    getStoreConfig(),
    getProducts({ page_size: 100 }),
  ]);
  const delivery = config
    ? {
        flatPaise: config.flat_fee_paise,
        freeFromPaise: config.free_shipping_threshold_paise ?? null,
      }
    : null;

  const price = rupees(plan.price_paise);
  const months = Math.max(1, Math.round(plan.duration_days / 30));
  const coinValue = rupees(plan.coin_redeem_value_paise);
  const plainCoinValue = rupees((plan.coin_redeem_value_paise * plan.non_member_redeem_pct) / 100);

  const faqs: MembershipFaqItem[] = [
    {
      q: 'When do my benefits start?',
      a: 'As soon as your payment is confirmed. Club prices and free delivery are then applied for you at checkout.',
    },
    {
      q: 'How long does it last?',
      a: `${plan.duration_days} days from the day it starts. Your Club page shows the last day.`,
    },
    {
      q: 'Will I be charged again next year?',
      a: 'No. It never renews by itself and we do not keep your card. When it ends, you choose whether to join again.',
    },
    {
      q: 'How do coins work?',
      a: `You earn coins on what you pay for products, not on delivery. As a member each coin takes ${coinValue} off a later order, and up to ${plan.max_redeem_pct_of_order}% of an order can be paid with coins.`,
    },
    {
      q: 'What happens to my coins if I leave?',
      a: `You keep them. Without the Club, each coin is worth ${plainCoinValue} instead of ${coinValue}.`,
    },
    {
      q: 'How can I pay?',
      a: 'Through Razorpay, by UPI, card, net banking or a wallet. We never see your card details.',
    },
  ];

  const basket = BASKET.map((slug) => products.items.find((p) => p.slug === slug)).filter(
    (p) => p !== undefined,
  );
  const plainSum = basket.reduce((n, p) => n + p.price_paise, 0);
  const fee =
    delivery && (delivery.freeFromPaise == null || plainSum < delivery.freeFromPaise)
      ? delivery.flatPaise
      : 0;

  return (
    <>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Shop', path: '/store/' },
          { name: 'Organikally Club', path: '/store/membership/' },
        ])}
      />
      <ClubGate questions={<MembershipFaq items={faqs} />}>
        <div className="space-y-16 lg:space-y-24">
          <section
            id="club-top"
            className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12"
          >
            <div>
              <h1 className="text-head">Organikally Club</h1>
              <p className="mt-4 text-pretty text-lead text-ink md:text-title md:!leading-9">
                Pay {price} once. Shop for less for {months} months.
              </p>
              <div className="mt-8">
                <ClubJoin plan={plan} />
              </div>
              <p className="mt-4 text-note text-ink-muted">Nothing renews by itself.</p>
            </div>
            <div className="relative mb-6 md:mb-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/media/home2/club-box.webp"
                alt="A delivery box on a kitchen table with khapli atta, mustard oil, desi khaand and toor dal"
                width={1536}
                height={1024}
                fetchPriority="high"
                className="aspect-[3/2] w-full rounded-card object-cover lg:rounded-[40px]"
              />
              <p className={`${TAG} left-[3%] top-[5%]`}>
                {plan.member_discount_pct}% off every pack
              </p>
              {plan.free_delivery_for_members && (
                <p className={`${TAG} left-[3%] top-[74%] md:left-[30%] md:top-[76%]`}>
                  Delivered free
                </p>
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/media/home2/club/pouch.webp"
                alt=""
                width={465}
                height={395}
                className="absolute -bottom-8 right-2 h-auto w-28 md:-bottom-10 md:right-4 md:w-44"
              />
              <p className={`${TAG} -bottom-6 right-28 md:right-48`}>Coins back</p>
            </div>
          </section>

          <section aria-label="What you get">
            <ClubTiles plan={plan} />
          </section>

          <SavingsCalculator plan={plan} delivery={delivery} />

          {basket.length > 1 && (
            <SameBasket products={basket} feePaise={plan.free_delivery_for_members ? fee : 0} />
          )}

          <CoinStory plan={plan} />
          <ClubYear plan={plan} />
          <JoinCard plan={plan} months={months} />
          <MembershipFaq items={faqs} />
        </div>
        <JoinBar plan={plan} months={months} />
      </ClubGate>
    </>
  );
}
