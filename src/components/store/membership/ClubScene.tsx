import type { MembershipPlan } from '@/lib/store/types';

/** 2 from 200, 1.5 from 150. */
const times = (pct: number) => `${Number((pct / 100).toFixed(1))}×`;

/**
 * The three gains over one photo, each above the thing it is about: the basket, the parcel and
 * the coins. A phone gets the same photo in three parts.
 */
export default function ClubScene({
  plan,
  compact = false,
}: {
  plan: MembershipPlan;
  compact?: boolean;
}) {
  const gains = [
    { key: 'basket', big: `${plan.member_discount_pct}%`, small: 'off every pack' },
    plan.free_delivery_for_members
      ? { key: 'parcel', big: '₹0', small: 'delivery, always' }
      : { key: 'parcel', big: `${plan.welcome_coins}`, small: 'coins on day one' },
    { key: 'coins', big: times(plan.member_earn_multiplier_pct), small: 'the coins' },
  ];
  return (
    <div className="relative md:overflow-hidden md:rounded-card lg:rounded-[40px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/media/home2/club/scene.webp"
        alt="A basket of staples, a parcel with the Club seal and the sparrow on it, and a pouch of coins"
        width={1536}
        height={1024}
        loading="lazy"
        className="hidden h-auto w-full md:block"
      />
      <ul className="grid gap-4 md:absolute md:inset-x-0 md:top-[5%] md:grid-cols-3 md:gap-0">
        {gains.map((g) => (
          <li
            key={g.key}
            className="flex items-center overflow-hidden rounded-card bg-white md:block md:rounded-none md:bg-transparent"
          >
            <p className="tnum flex-1 pl-6 text-market-rajma md:pl-0 md:text-center">
              <strong
                className={`block font-sans text-[3.5rem] font-semibold leading-none ${compact ? 'lg:text-[4rem]' : 'lg:text-[6rem]'}`}
              >
                {g.big}
              </strong>
              <span
                className={`mt-1 block font-semibold ${compact ? 'text-copy' : 'text-lead !leading-7 lg:text-title'}`}
              >
                {g.small}
              </span>
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/media/home2/club/scene-${g.key}.webp`}
              alt=""
              width={500}
              height={500}
              loading="lazy"
              className="aspect-square w-[46%] object-cover md:hidden"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
