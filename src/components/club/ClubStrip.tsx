'use client';

import Link from 'next/link';
import { useIsMember } from '@/lib/store/cart-context';
import ClubSeal from './ClubSeal';

/** The Club at the top of the home page: an invitation, or a hello to those who are in. */
export default function ClubStrip({ off, delivered }: { off: number; delivered: boolean }) {
  const member = useIsMember();
  return (
    <Link
      href="/store/membership/"
      className="group mb-4 flex min-h-16 items-center gap-3 rounded-[20px] bg-market-rajma p-2 pr-3 text-paper md:gap-4 md:pr-4"
    >
      <ClubSeal className="h-12 w-12 shrink-0 transition-transform duration-300 ease-brand group-hover:-rotate-12" />
      <span className="flex-1 md:flex md:items-baseline md:gap-4">
        <span className="block font-display text-lead !leading-6 text-market-haldi md:text-title">
          Organikally Club
        </span>
        <span className="block text-note md:text-copy">
          {member
            ? 'Your Club prices are on.'
            : `${off}% off${delivered ? ', delivered free' : ' every pack'}`}
        </span>
      </span>
      <span className="inline-flex h-10 shrink-0 items-center rounded-full bg-market-haldi px-5 text-copy font-semibold text-ink transition-colors group-hover:bg-paper md:px-8">
        {member ? 'Open' : 'Join'}
      </span>
    </Link>
  );
}
