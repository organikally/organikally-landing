'use client';

import { Tag } from 'lucide-react';
import { nearestOffer, offerNudgeText, offerReachedText, reachedOffer } from '@/lib/store/offers';
import { useLiveOffers } from '@/lib/store/use-offers';

/**
 * "Add ₹X more for <offer>" while a live offer's minimum is not yet met. With `showReached`
 * (the cart, which cannot show the discount itself) it also says when one has been met.
 */
export default function OfferNudge({
  paidPaise,
  showReached = false,
  className = '',
}: {
  paidPaise: number;
  showReached?: boolean;
  className?: string;
}) {
  const offers = useLiveOffers();
  const near = nearestOffer(offers, paidPaise);
  const reached = showReached && !near ? reachedOffer(offers, paidPaise) : null;
  if (!near && !reached) return null;
  return (
    <div className={`rounded-2xl bg-market-pista p-4 ${className}`}>
      <p className="tnum flex items-center gap-3 text-copy text-ink">
        <Tag className="h-5 w-5 shrink-0 text-forest" strokeWidth={1.8} aria-hidden="true" />
        <span>{near ? offerNudgeText(near.gapPaise, near.offer.name) : offerReachedText(reached!.name)}</span>
      </p>
    </div>
  );
}
