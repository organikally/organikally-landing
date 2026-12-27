import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/seo/JsonLd';
import { nameOf, photoOf } from '@/components/market/data';
import { rupees } from '@/components/market/money';
import ClubGate from '@/components/store/membership/ClubGate';
import JoinCard from '@/components/store/membership/JoinCard';
import MembershipFaq, { type MembershipFaqItem } from '@/components/store/membership/MembershipFaq';
import SavingsCalculator from '@/components/store/membership/SavingsCalculator';
import { BTN_PRIMARY, CARD, SPLIT } from '@/components/store/ui/styles';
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
  const coinsPer100 =
    plan.coin_earn_paise_per_coin > 0 ? Math.floor(10_000 / plan.coin_earn_paise_per_coin) : 0;
  const clubCoinsPer100 = Math.floor((coinsPer100 * plan.member_earn_multiplier_pct) / 100);

  const rows: { label: string; plain: string; club: string }[] = [
    { label: 'Prices', plain: 'As marked', club: `${plan.member_discount_pct}% lower` },
    {
      label: 'Delivery',
      plain: delivery
        ? delivery.freeFromPaise != null
          ? `${rupees(delivery.flatPaise)}, free from ${rupees(delivery.freeFromPaise)}`
          : rupees(delivery.flatPaise)
        : 'Charged on small orders',
      club: 'Always free',
    },
    {
      label: 'Coins for every ₹100 you pay',
      plain: String(coinsPer100),
      club: String(clubCoinsPer100),
    },
    { label: 'What a coin is worth', plain: plainCoinValue, club: coinValue },
    { label: 'Coins when you join', plain: 'None', club: String(plan.welcome_coins) },
    ...(plan.birthday_coins
      ? [{ label: 'Coins on your birthday', plain: 'None', club: String(plan.birthday_coins) }]
      : []),
  ];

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
  const clubSum = basket.reduce((n, p) => n + (p.member_price_paise ?? p.price_paise), 0);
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
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12">
          <div>
            <h1 className="text-head">Organikally Club</h1>
            <p className="mt-4 text-pretty text-lead text-ink">
              Pay {price} once. For {months} months every price is {plan.member_discount_pct}% lower
              and delivery is free.
            </p>
            <a href="#join" className={`mt-8 ${BTN_PRIMARY}`}>
              Join the Club
            </a>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/home2/club-box.webp"
            alt="A delivery box on a kitchen table with khapli atta, mustard oil, desi khaand and toor dal"
            width={1536}
            height={1024}
            fetchPriority="high"
            className="aspect-[3/2] w-full rounded-card object-cover"
          />
        </div>

        <div className={`mt-12 lg:grid-rows-[auto_1fr] ${SPLIT}`}>
          <SavingsCalculator plan={plan} delivery={delivery} />
          <JoinCard plan={plan} months={months} />

          <div className="min-w-0 space-y-6 lg:space-y-8">
            {basket.length > 1 && (
              <section aria-labelledby="same-basket" className={CARD}>
                <h2 id="same-basket" className="text-title">
                  The same basket, both ways
                </h2>
                <table className="tnum mt-6 w-full text-left text-copy text-ink">
                  <thead className="text-note text-ink-muted">
                    <tr>
                      <th scope="col" className="pb-3 font-semibold">
                        One order
                      </th>
                      <th scope="col" className="pb-3 pl-3 text-right font-semibold">
                        Without
                      </th>
                      <th scope="col" className="pb-3 pl-3 text-right font-semibold text-forest">
                        Club
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {basket.map((p) => (
                      <tr key={p.id}>
                        <th scope="row" className="py-2 font-normal">
                          <span className="flex items-center gap-4">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={photoOf(p.slug, p.primary_image)}
                              alt=""
                              width={128}
                              height={128}
                              loading="lazy"
                              className="hidden h-16 w-16 rounded-xl object-cover sm:block"
                            />
                            <span>
                              <Link
                                href={`/store/${p.slug}/`}
                                className="font-semibold underline-offset-4 hover:underline"
                              >
                                {nameOf(p)}
                              </Link>
                              {p.pack_size && `, ${p.pack_size}`}
                            </span>
                          </span>
                        </th>
                        <td className="pl-3 text-right">{rupees(p.price_paise)}</td>
                        <td className="pl-3 text-right font-semibold text-forest">
                          {rupees(p.member_price_paise ?? p.price_paise)}
                        </td>
                      </tr>
                    ))}
                    {delivery && (
                      <tr>
                        <th scope="row" className="py-3 font-normal">
                          Delivery
                        </th>
                        <td className="pl-3 text-right">{fee > 0 ? rupees(fee) : 'Free'}</td>
                        <td className="pl-3 text-right font-semibold text-forest">Free</td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot className="border-t border-line text-lead font-semibold">
                    <tr>
                      <th scope="row" className="pt-4">
                        Total
                      </th>
                      <td className="pl-3 pt-4 text-right">{rupees(plainSum + fee)}</td>
                      <td className="pl-3 pt-4 text-right text-forest">{rupees(clubSum)}</td>
                    </tr>
                  </tfoot>
                </table>
              </section>
            )}

            <section aria-labelledby="club-compare" className={CARD}>
              <h2 id="club-compare" className="text-title">
                What changes when you join
              </h2>
              <table className="tnum mt-6 w-full text-left text-copy text-ink">
                <thead className="text-note text-ink-muted">
                  <tr>
                    <td />
                    <th scope="col" className="w-[30%] pb-2 pl-3 font-semibold">
                      Without
                    </th>
                    <th scope="col" className="w-[26%] pb-2 pl-3 font-semibold text-forest">
                      Club
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r) => (
                    <tr key={r.label}>
                      <th scope="row" className="py-4 font-normal">
                        {r.label}
                      </th>
                      <td className="py-4 pl-3">{r.plain}</td>
                      <td className="py-4 pl-3 font-semibold text-forest">{r.club}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <MembershipFaq items={faqs} />
          </div>
        </div>
      </ClubGate>
    </>
  );
}
