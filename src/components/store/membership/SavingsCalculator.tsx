'use client';

import { useState } from 'react';
import { clubYear } from '@/lib/store/club';
import type { MembershipPlan } from '@/lib/store/types';
import { rupees } from '@/components/market/money';
import Scale from './Scale';

const whole = (paise: number) => rupees(Math.round(paise / 100) * 100);

/** Slide to your usual order and watch the scale: it tips the wrong way when the Club is not worth it. */
export default function SavingsCalculator({
  plan,
  delivery,
}: {
  plan: MembershipPlan;
  delivery: { flatPaise: number; freeFromPaise: number | null } | null;
}) {
  const [order, setOrder] = useState(1500);
  const year = clubYear(order * 100, plan, delivery);
  const ahead = year.aheadPaise > 0;

  return (
    <section
      aria-labelledby="worth-it"
      className="grid grid-cols-1 gap-y-6 rounded-card bg-white p-6 md:p-10 lg:grid-cols-[7fr_5fr] lg:gap-x-12 lg:rounded-[40px] lg:p-12"
    >
      <h2 id="worth-it" className="text-head lg:col-start-2 lg:self-end">
        Is it worth it for you?
      </h2>
      <div className="mx-auto w-full max-w-xl lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-center">
        <Scale costPaise={plan.price_paise} savedPaise={year.totalPaise} />
        <dl className="tnum mt-4 grid grid-cols-2 gap-4 text-center text-ink">
          <div>
            <dt className="text-copy">The Club costs</dt>
            <dd className="text-title font-semibold">{whole(plan.price_paise)}</dd>
          </div>
          <div>
            <dt className="text-copy">You save</dt>
            <dd className="text-title font-semibold text-market-rajma">{whole(year.totalPaise)}</dd>
            {year.deliveryPaise > 0 && (
              <dd className="text-note text-ink-muted">
                {whole(year.deliveryPaise)} of it on delivery
              </dd>
            )}
          </div>
        </dl>
      </div>

      <div className="lg:col-start-2 lg:row-start-2">
        <label
          htmlFor="club-order"
          className="flex items-end justify-between gap-4 text-copy text-ink"
        >
          <span>Your monthly order</span>
          <span className="tnum text-[2rem] font-semibold leading-10">{rupees(order * 100)}</span>
        </label>
        <input
          id="club-order"
          type="range"
          min={300}
          max={5000}
          step={100}
          value={order}
          onChange={(e) => setOrder(Number(e.target.value))}
          aria-valuetext={`${rupees(order * 100)} a month`}
          className="mt-2 h-10 w-full cursor-pointer accent-market-rajma"
        />
        <p
          aria-live="polite"
          className={`tnum mt-6 rounded-2xl p-4 text-lead font-semibold !leading-7 md:p-6 md:text-title ${
            ahead ? 'bg-market-rajma text-market-haldi' : 'bg-market-geru text-ink'
          }`}
        >
          {ahead
            ? `You keep ${whole(year.aheadPaise)} a year.`
            : year.aheadPaise === 0
              ? 'You come out even.'
              : `Not yet. It costs ${whole(-year.aheadPaise)} more than it saves.`}
        </p>
        <p className="mt-4 text-note text-ink-muted">
          One order a month, for a year. Coins come on top.
        </p>
      </div>
    </section>
  );
}
