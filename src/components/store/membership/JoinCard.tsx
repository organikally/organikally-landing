'use client';

import { Check } from 'lucide-react';
import type { MembershipPlan } from '@/lib/store/types';
import { rupees } from '@/components/market/money';
import { BTN_PRIMARY, SIDE } from '@/components/store/ui/styles';
import { useClub } from './ClubGate';
import JoinClubButton from './JoinClubButton';

/** The price, what it includes, and the button. */
export default function JoinCard({ plan, months }: { plan: MembershipPlan; months: number }) {
  const { reload, pending, ended, signedIn } = useClub();
  return (
    <aside id="join" className={`${SIDE} scroll-mt-28 lg:sticky lg:top-28 lg:col-start-2 lg:row-span-2 lg:row-start-1`}>
      <h2 className="text-title">{ended ? 'Join again' : 'Join the Club'}</h2>
      <p className="mt-4 flex items-baseline gap-2 text-ink">
        <span className="tnum text-[2.5rem] font-semibold leading-[3rem]">
          {rupees(plan.price_paise)}
        </span>
        <span className="text-copy">for {months} months</span>
      </p>
      <ul className="mt-6 space-y-3">
        {plan.benefits.map((b) => (
          <li key={b} className="flex gap-3 text-copy text-ink">
            <Check
              className="mt-0.5 h-5 w-5 shrink-0 text-forest"
              strokeWidth={2.2}
              aria-hidden="true"
            />
            {b}
          </li>
        ))}
      </ul>
      {!pending && (
        <div className="mt-8">
          <JoinClubButton
            planId={plan.id || undefined}
            onJoined={reload}
            label={signedIn ? `Join for ${rupees(plan.price_paise)}` : 'Sign in to join'}
            className={`w-full ${BTN_PRIMARY}`}
          />
        </div>
      )}
      <p className="mt-4 text-note text-ink-muted">
        Paid once through Razorpay. It never renews by itself.
      </p>
    </aside>
  );
}
