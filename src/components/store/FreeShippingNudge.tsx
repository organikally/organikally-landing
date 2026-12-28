'use client';

import { Truck } from 'lucide-react';
import { useDeliveryTerms } from '@/lib/store/use-delivery';
import { rupees } from '@/components/market/money';

/** How close this cart is to free delivery. Club members and free delivery codes already have it. */
export default function FreeShippingNudge({
  paidPaise,
  isFree = false,
  className = '',
}: {
  /** The cart after any coupon, which is what the free delivery limit is checked against. */
  paidPaise: number;
  isFree?: boolean;
  className?: string;
}) {
  const limit = useDeliveryTerms()?.freeFromPaise;
  if (paidPaise <= 0 || (!limit && !isFree)) return null;
  const left = isFree || !limit ? 0 : Math.max(0, limit - paidPaise);
  const pct = isFree || !limit ? 100 : Math.min(100, Math.round((paidPaise / limit) * 100));

  return (
    <div className={`rounded-2xl bg-market-pista p-4 ${className}`}>
      <p className="tnum flex items-center gap-3 text-copy text-ink">
        <Truck className="h-5 w-5 shrink-0 text-forest" strokeWidth={1.8} aria-hidden="true" />
        {left > 0 ? (
          <span>
            Add <strong className="font-semibold">{rupees(left)}</strong> more for free delivery
          </span>
        ) : (
          <span className="font-semibold text-forest">Delivery is free on this order</span>
        )}
      </p>
      {left > 0 && (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white" aria-hidden="true">
          <div
            className="h-full rounded-full bg-forest transition-[width] duration-500 ease-brand"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}
