import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { ours } from '@/components/market/data';
import { rupees } from '@/components/market/money';
import OrderStatusPill from '@/components/store/OrderStatusPill';
import StoreImage from '@/components/store/StoreImage';
import type { StoreOrderView } from '@/lib/store/types';

/** One order in a list: what was in it comes first, because nobody remembers an order number. */
export default function OrderRow({ order: o }: { order: StoreOrderView }) {
  const first = o.items[0];
  const more = o.items.length - 1;
  return (
    <Link
      href={`/store/orders/${encodeURIComponent(o.code)}/`}
      className="group flex items-start gap-4 rounded-card bg-white p-4 transition hover:bg-market-maida md:items-center md:gap-6 md:p-6"
    >
      <span className="relative h-20 w-20 shrink-0 md:h-24 md:w-24">
        {first && (
          <StoreImage
            src={ours(first.image)}
            alt=""
            width={192}
            height={192}
            className="h-full w-full rounded-2xl"
          />
        )}
        {more > 0 && (
          <span className="tnum absolute -bottom-1 -right-1 flex h-8 min-w-8 items-center justify-center rounded-full border-2 border-white bg-forest px-1.5 text-note font-semibold text-paper">
            +{more}
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <OrderStatusPill status={o.status} order={o} />
        <span className="mt-2 block break-words text-copy font-semibold text-ink md:text-lead md:!leading-7">
          {first?.name ?? 'Your order'}
          {more > 0 && ` and ${more} more`}
        </span>
        <span className="tnum mt-1 block text-note text-ink-muted">
          {formatDate(o.created_at)}
          <span className="block break-words md:ml-2 md:inline">{o.code}</span>
        </span>
        <span className="tnum mt-1 block text-copy text-ink md:hidden">
          {rupees(o.total_paise)}
        </span>
        {o.can_pay && (
          <span className="mt-1 block text-note font-semibold text-yellow-ink">Open it to pay</span>
        )}
        {o.cancel_requested && (
          <span className="mt-1 block text-note text-ink-muted">Your refund is on its way</span>
        )}
      </span>
      <span className="tnum hidden text-lead font-semibold text-ink md:block">
        {rupees(o.total_paise)}
      </span>
      <ChevronRight
        className="h-5 w-5 shrink-0 self-center text-ink-muted transition-transform group-hover:translate-x-1"
        aria-hidden="true"
      />
    </Link>
  );
}
