'use client';

import { useState } from 'react';
import { clubYear } from '@/lib/store/club';
import type { MembershipPlan } from '@/lib/store/types';
import { rupees } from '@/components/market/money';
import { SummaryRow } from '@/components/store/SummaryRows';
import { CARD } from '@/components/store/ui/styles';

const whole = (paise: number) => rupees(Math.round(paise / 100) * 100);

/** Move the slider to your usual order: it says plainly when the Club is not worth it. */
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
    <section aria-labelledby="worth-it" className={CARD}>
      <h2 id="worth-it" className="text-title">
        Is it worth it for you?
      </h2>
      <label
        htmlFor="club-order"
        className="mt-6 flex flex-wrap items-baseline justify-between gap-x-4 text-copy text-ink"
      >
        If you order once a month for
        <span className="tnum text-title font-semibold">{rupees(order * 100)}</span>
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
        className="mt-3 h-8 w-full cursor-pointer accent-forest"
      />
      <div className="mt-6 space-y-3" aria-live="polite">
        <SummaryRow label="Lower prices, in a year">{whole(year.pricePaise)}</SummaryRow>
        <SummaryRow label="Delivery you do not pay">
          {year.deliveryPaise > 0 ? whole(year.deliveryPaise) : 'Already free at this size'}
        </SummaryRow>
        <SummaryRow label="The Club costs">−{whole(plan.price_paise)}</SummaryRow>
        <p
          className={`tnum rounded-2xl px-4 py-3 text-lead font-semibold !leading-7 ${
            ahead ? 'bg-market-pista text-forest' : 'bg-market-maida text-ink'
          }`}
        >
          {ahead
            ? `You come out ${whole(year.aheadPaise)} ahead.`
            : year.aheadPaise === 0
              ? 'You come out even.'
              : `Not yet. It costs ${whole(-year.aheadPaise)} more than it saves.`}
        </p>
      </div>
      <p className="mt-4 text-note text-ink-muted">Coins come on top and are not counted here.</p>
    </section>
  );
}
