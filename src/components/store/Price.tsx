'use client';

import ClubPrice from '@/components/club/ClubPrice';
import ClubSeal from '@/components/club/ClubSeal';
import { formatPaise } from '@/lib/format';
import { useIsMember } from '@/lib/store/cart-context';

// Displays the price from integer paise (STORE_CONTRACT §0.1). Display-only — never a
// money source.
//   Club member:     Club seal + member price, regular price struck through.
//   Everyone else:   the price, with the Club price tag underneath.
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
          <ClubSeal className="h-7 w-7" />
          <span className="sr-only">Club price </span>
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
        <span className="mt-1 flex w-full">
          <ClubPrice paise={memberPaise} size={size === 'lg' ? 'lg' : 'sm'} />
        </span>
      )}
    </span>
  );
}
