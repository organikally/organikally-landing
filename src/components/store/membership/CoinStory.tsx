import type { MembershipPlan } from '@/lib/store/types';
import { rupees } from '@/components/market/money';
import styles from './club.module.css';

const EXAMPLE = 100_000; // ₹1,000 paid for products

function Arrow() {
  return (
    <svg
      viewBox="0 0 96 48"
      aria-hidden="true"
      className="mx-auto h-10 w-20 rotate-90 text-market-haldi md:h-12 md:w-24 md:rotate-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 34 C 28 8, 58 8, 84 26" strokeDasharray="2 9" />
      <path d="M70 28 L86 28 L83 12" />
    </svg>
  );
}

/** Order, coins, money off: the same story the server's sums tell, with its real numbers. */
export default function CoinStory({ plan }: { plan: MembershipPlan }) {
  if (plan.coin_earn_paise_per_coin <= 0) return null;
  const base = Math.floor(EXAMPLE / plan.coin_earn_paise_per_coin);
  const coins = Math.floor((base * plan.member_earn_multiplier_pct) / 100);
  const worth = coins * plan.coin_redeem_value_paise;
  const plainWorth = (base * plan.coin_redeem_value_paise * plan.non_member_redeem_pct) / 100;

  const steps = [
    {
      img: '/media/home2/basket.webp',
      w: 300,
      h: 147,
      cls: 'w-60',
      big: rupees(EXAMPLE),
      small: 'You buy your staples',
    },
    {
      img: '/media/home2/club/dabba.webp',
      w: 640,
      h: 640,
      cls: 'w-48',
      big: `${coins} coins`,
      small: 'We fill your dabba',
    },
    {
      img: '/media/home2/art-crate.webp',
      w: 640,
      h: 703,
      cls: 'w-40',
      big: `${rupees(worth)} off`,
      small: 'On your next orders',
    },
  ];

  return (
    <section
      aria-labelledby="coin-story"
      className="rounded-[32px] bg-market-rajma p-6 text-paper md:p-10 lg:rounded-[40px] lg:p-12"
    >
      <h2 id="coin-story" className="text-head !text-market-haldi">
        How coins come back to you
      </h2>
      <ol className="tnum mt-8 grid grid-cols-1 items-center gap-4 text-center md:grid-cols-[1fr_auto_1fr_auto_1fr] lg:mt-12">
        {steps.map((s, i) => (
          <li key={s.big} className="contents">
            {i > 0 && <Arrow />}
            <div className="flex flex-col items-center">
              <span className="flex h-32 items-end md:h-44">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.img}
                  alt=""
                  width={s.w}
                  height={s.h}
                  loading="lazy"
                  className={`h-auto max-h-32 object-contain md:max-h-44 ${s.cls} ${styles.rise}`}
                />
              </span>
              <span className="mt-4 text-[2rem] font-semibold leading-10 text-market-haldi">
                {s.big}
              </span>
              <span className="text-copy">{s.small}</span>
            </div>
          </li>
        ))}
      </ol>
      <p className="tnum mt-8 rounded-2xl bg-paper/10 p-4 text-center text-copy lg:mt-12">
        Without the Club, the same order brings back {rupees(plainWorth)}. Coins can pay for up to{' '}
        {plan.max_redeem_pct_of_order}% of an order.
      </p>
    </section>
  );
}
