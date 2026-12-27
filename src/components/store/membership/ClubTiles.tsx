import type { MembershipPlan } from '@/lib/store/types';
import styles from './club.module.css';

/** 2 from 200, 1.5 from 150. */
const times = (pct: number) => `${Number((pct / 100).toFixed(1))}×`;

/** The three gains, each as one number and one picture. */
export default function ClubTiles({
  plan,
  compact = false,
}: {
  plan: MembershipPlan;
  compact?: boolean;
}) {
  const big = compact ? 'text-[3rem] leading-none' : 'text-[4rem] leading-none lg:text-[6rem]';
  const line = compact ? 'mt-2 text-copy' : 'mt-3 text-title';
  const tile = `relative flex overflow-hidden rounded-card ${compact ? 'min-h-36 p-6 sm:min-h-60' : 'p-6 md:p-10 lg:rounded-[40px]'}`;

  return (
    <ul
      className={`grid grid-cols-1 gap-4 ${compact ? 'sm:grid-cols-3' : 'lg:grid-cols-12 lg:gap-6'}`}
    >
      <li
        className={`${tile} bg-market-wheat ${compact ? '' : 'min-h-96 lg:col-span-5 lg:row-span-2 lg:min-h-0'}`}
      >
        <p className="tnum relative z-10 self-start text-ink">
          <strong className={`block font-sans font-semibold ${big}`}>
            {plan.member_discount_pct}%
          </strong>
          <span className={`block font-semibold ${line}`}>off every pack</span>
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/home2/club/bag.webp"
          alt=""
          width={390}
          height={457}
          loading="lazy"
          className={`absolute h-auto ${styles.rise} ${compact ? 'bottom-3 right-3 w-24' : 'bottom-6 right-6 w-48 lg:bottom-10 lg:right-10 lg:w-[19rem]'}`}
        />
      </li>
      {plan.free_delivery_for_members && (
        <li
          className={`${tile} bg-market-pista ${compact ? '' : 'min-h-72 lg:col-span-7 lg:min-h-72'}`}
        >
          <p className="tnum relative z-10 self-start text-ink">
            <strong className={`block font-sans font-semibold ${big}`}>₹0</strong>
            <span className={`block font-semibold ${line}`}>delivery, always</span>
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/home2/club/scooter.webp"
            alt=""
            width={500}
            height={375}
            loading="lazy"
            className={`absolute h-auto ${styles.ride} ${compact ? 'bottom-3 right-3 w-28 sm:w-32' : 'bottom-6 right-6 w-44 md:w-72 lg:bottom-8 lg:right-10 lg:w-64 xl:w-80'}`}
          />
        </li>
      )}
      <li
        className={`${tile} bg-forest ${compact ? '' : 'min-h-[19rem] lg:col-span-7 lg:min-h-72'}`}
      >
        <p className="tnum relative z-10 self-start text-paper">
          <strong className={`block font-sans font-semibold text-yellow ${big}`}>
            {times(plan.member_earn_multiplier_pct)}
          </strong>
          <span className={`block font-semibold ${line}`}>the coins</span>
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={compact ? '/media/home2/club-coins.webp' : '/media/home2/club/pouch.webp'}
          alt=""
          width={465}
          height={395}
          loading="lazy"
          className={`absolute h-auto ${styles.rise} ${compact ? 'bottom-3 right-3 w-24' : 'bottom-6 right-6 w-40 md:w-64 lg:bottom-8 lg:right-12 lg:w-72'}`}
        />
      </li>
    </ul>
  );
}
