'use client';

import { Crown } from 'lucide-react';
import { formatPaise } from '@/lib/format';
import { useIsMember } from '@/lib/store/cart-context';

// Displays the price from integer paise (STORE_CONTRACT §0.1). Display-only — never a
// money source.
//   Club member:     crown + member price, regular price struck through.
//   Everyone else:   the price, with "₹X for members" underneath.
export default function Price({
  pricePaise,
  compareAtPaise,
  memberPaise,
  className = '',
  size = 'md',
}: {
  pricePaise: number;
  compareAtPaise?: number | null;
  memberPaise?: number | null;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const isMember = useIsMember();
  const hasCompare = compareAtPaise != null && compareAtPaise > pricePaise;
  const hasMember = !!memberPaise && memberPaise < pricePaise;
  const priceClass =
    size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-base' : 'text-xl';
  const row = `flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 ${className}`;

  if (hasMember && isMember) {
    return (
      <span className={row}>
        <span className={`tnum inline-flex items-center gap-1 font-semibold text-ink ${priceClass}`}>
          <Crown className="h-4 w-4 text-yellow-ink" strokeWidth={2} aria-label="Club member price" />
          {formatPaise(memberPaise)}
        </span>
        <span className="tnum text-sm text-ink-faint line-through">
          <span className="sr-only">Regular price </span>
          {formatPaise(pricePaise)}
        </span>
      </span>
    );
  }

  return (
    <span className={row}>
      <span className={`tnum font-semibold text-ink ${priceClass}`}>{formatPaise(pricePaise)}</span>
      {hasCompare && (
        <>
          <span className="tnum text-sm text-ink-faint line-through">
            {formatPaise(compareAtPaise)}
          </span>
          <span className="rounded-chip bg-yellow/15 px-1.5 py-0.5 text-xs font-semibold text-yellow-ink">
            {Math.round(((compareAtPaise - pricePaise) / compareAtPaise) * 100)}% off
          </span>
        </>
      )}
      {hasMember && (
        <span className="tnum flex w-full items-center gap-1 text-xs font-semibold text-yellow-ink">
          <Crown className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
          {formatPaise(memberPaise)} for members
        </span>
      )}
    </span>
  );
}
