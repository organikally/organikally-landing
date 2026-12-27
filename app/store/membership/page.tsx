import type { Metadata } from 'next';
import JsonLd from '@/components/seo/JsonLd';
import { rupees } from '@/components/market/money';
import ClubSeal from '@/components/club/ClubSeal';
import ClubGate from '@/components/store/membership/ClubGate';
import ClubScene from '@/components/store/membership/ClubScene';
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
      <div className="club-ground -mt-4 pt-4">
        <ClubGate questions={<MembershipFaq items={faqs} />}>
          <div className="space-y-16 lg:space-y-24">
            <section
              id="club-top"
              className="grid grid-cols-1 items-center overflow-hidden rounded-[32px] bg-market-rajma text-paper lg:grid-cols-[5fr_7fr] lg:rounded-[40px]"
            >
              <div className="p-6 pb-0 pt-8 md:p-12 md:pb-0 lg:py-16 lg:pl-16 lg:pr-0">
                <ClubSeal className="h-16 w-16 lg:h-20 lg:w-20" />
                <h1 className="mt-6 text-head !text-market-haldi lg:text-[5rem]">
                  Organikally Club
                </h1>
                <p className="mt-4 max-w-md text-pretty text-lead lg:mt-6 lg:text-title lg:!leading-9">
                  Pay {price} once. Shop for less for {months} months.
                </p>
                <div className="mt-8">
                  <ClubJoin plan={plan} gold />
                </div>
                <p className="mt-4 text-note">Nothing renews by itself.</p>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/media/home2/club/hero.webp"
                alt="The Club sparrow with an ear of wheat, beside a parcel, dal, atta and brass bowls"
                width={1400}
                height={1000}
                fetchPriority="high"
                className="h-auto w-full self-end p-4 md:px-12 lg:-ml-10 lg:w-[calc(100%+2.5rem)] lg:max-w-none lg:p-0 lg:pb-8 lg:pr-8 lg:pt-6"
              />
            </section>

            <section aria-label="What you get">
              <ClubScene plan={plan} />
            </section>

            {basket.length > 1 && (
              <SameBasket products={basket} feePaise={plan.free_delivery_for_members ? fee : 0} />
            )}

            <SavingsCalculator plan={plan} delivery={delivery} />

            <CoinStory plan={plan} />
            <ClubYear plan={plan} />
            <JoinCard plan={plan} months={months} />
            <MembershipFaq items={faqs} />
          </div>
          <JoinBar plan={plan} months={months} />
        </ClubGate>
      </div>
    </>
  );
}
