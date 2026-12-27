'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import type { MembershipPlan } from '@/lib/store/types';
import { rupees } from '@/components/market/money';
import { BTN_PRIMARY } from '@/components/store/ui/styles';
import { useClub } from './ClubGate';
import JoinClubButton from './JoinClubButton';

/** The Join button, wherever it stands. Gone while a payment is being confirmed. */
export function ClubJoin({ plan, className = '' }: { plan: MembershipPlan; className?: string }) {
  const { reload, pending, signedIn } = useClub();
  if (pending) return null;
  return (
    <JoinClubButton
      planId={plan.id || undefined}
      onJoined={reload}
      label={signedIn ? `Join for ${rupees(plan.price_paise)}` : 'Sign in to join'}
      className={`${BTN_PRIMARY} ${className}`}
    />
  );
}

/** On phones the price and the button follow along between the two real Join buttons. */
export function JoinBar({ plan, months }: { plan: MembershipPlan; months: number }) {
  const { pending } = useClub();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const spots = ['club-top', 'join']
      .map((id) => document.getElementById(id))
      .filter((el) => el !== null);
    const visible = new Set<Element>();
    const watch = new IntersectionObserver((seen) => {
      for (const e of seen) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      const end = document.getElementById('join')?.getBoundingClientRect().bottom ?? 0;
      setShown(visible.size === 0 && end > 0);
    });
    spots.forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, []);

  if (!shown || pending) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_-12px_rgba(31,27,18,.25)] lg:hidden">
      <p className="tnum text-lead font-semibold !leading-6 text-ink">
        {rupees(plan.price_paise)}
        <span className="block text-note font-normal text-ink-muted">for {months} months</span>
      </p>
      <ClubJoin plan={plan} className="!px-6" />
    </div>
  );
}

/** The last word: the price, everything it includes, and the button. */
export default function JoinCard({ plan, months }: { plan: MembershipPlan; months: number }) {
  const { ended } = useClub();
  return (
    <section
      id="join"
      aria-labelledby="join-title"
      className="grid scroll-mt-28 grid-cols-1 overflow-hidden rounded-card border border-line bg-surface lg:grid-cols-2 lg:rounded-[40px]"
    >
      <div className="p-6 md:p-10 lg:p-12">
        <h2 id="join-title" className="text-head">
          {ended ? 'Join again' : 'Join the Club'}
        </h2>
        <p className="tnum mt-6 flex flex-wrap items-baseline gap-x-3 text-ink">
          <span className="text-[3.5rem] font-semibold leading-none">
            {rupees(plan.price_paise)}
          </span>
          <span className="text-lead">for {months} months</span>
        </p>
        <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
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
        <div className="mt-8">
          <ClubJoin plan={plan} className="w-full sm:w-auto" />
        </div>
        <p className="mt-4 text-note text-ink-muted">
          Paid once through Razorpay. It never renews by itself.
        </p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/media/home2/banner-shop.webp"
        alt=""
        width={1914}
        height={822}
        loading="lazy"
        className="order-first aspect-[3/2] h-full w-full object-cover object-right lg:order-last lg:aspect-auto"
      />
    </section>
  );
}
