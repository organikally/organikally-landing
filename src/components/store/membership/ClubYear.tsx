import type { MembershipPlan } from '@/lib/store/types';
import styles from './club.module.css';

/** The year as a path: what happens on the first day, on every order, on a birthday and at the end. */
export default function ClubYear({ plan }: { plan: MembershipPlan }) {
  const stops = [
    {
      img: 'club/bell.webp',
      w: 440,
      h: 440,
      when: 'Day 1',
      what: `${plan.welcome_coins} coins, just for joining`,
    },
    {
      img: 'club/flying.webp',
      w: 440,
      h: 440,
      when: 'All year',
      what: 'Lower prices and free delivery on every order',
    },
    ...(plan.birthday_coins
      ? [
          {
            img: 'club/laddoo.webp',
            w: 440,
            h: 440,
            when: 'Your birthday',
            what: `${plan.birthday_coins} coins from us`,
          },
        ]
      : []),
    {
      img: 'club/wave.webp',
      w: 440,
      h: 440,
      when: `Day ${plan.duration_days}`,
      what: 'It ends by itself. Nothing more is charged',
    },
  ];
  return (
    <section aria-labelledby="club-year">
      <h2 id="club-year" className="text-head">
        Your year in the Club
      </h2>
      <ol className="mt-8 grid grid-cols-1 md:auto-cols-fr md:grid-flow-col md:gap-6 lg:mt-12">
        {stops.map((s, i) => (
          <li
            key={s.when}
            className="relative grid grid-cols-[6rem_1.5rem_1fr] items-center gap-x-4 pb-8 last:pb-0 md:block md:pb-0 md:text-center"
          >
            <span className="flex h-24 items-end justify-center md:h-48">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/media/home2/${s.img}`}
                alt=""
                width={s.w}
                height={s.h}
                loading="lazy"
                className={`max-h-full w-auto object-contain ${styles.rise}`}
              />
            </span>
            <span
              aria-hidden="true"
              className="relative flex h-full items-center justify-center md:my-6 md:h-6"
            >
              {i < stops.length - 1 && (
                <span className="absolute left-1/2 top-1/2 h-[calc(100%+2rem)] -translate-x-1/2 border-l-[3px] border-dotted border-market-rajma/40 md:h-auto md:w-[calc(100%+1.5rem)] md:translate-x-0 md:border-l-0 md:border-t-[3px]" />
              )}
              <span className="relative h-6 w-6 rounded-full border-[6px] border-market-rajma bg-market-haldi" />
            </span>
            <span>
              <span className="tnum block text-title font-semibold text-ink">{s.when}</span>
              <span className="tnum mt-1 block text-pretty text-copy text-ink">{s.what}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
