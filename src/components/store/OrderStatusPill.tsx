import type { StoreOrderStatus } from '@/lib/store/types';

const MAP: Record<StoreOrderStatus, { label: string; cls: string }> = {
  created: { label: 'Awaiting payment', cls: 'bg-yellow/15 text-yellow-ink' },
  pending_payment: { label: 'Awaiting payment', cls: 'bg-yellow/15 text-yellow-ink' },
  paid: { label: 'Confirmed', cls: 'bg-[#1B5E20]/10 text-[#1B5E20]' },
  confirmed: { label: 'Confirmed', cls: 'bg-[#1B5E20]/10 text-[#1B5E20]' },
  packed: { label: 'Packed', cls: 'bg-[#1B5E20]/10 text-[#1B5E20]' },
  shipped: { label: 'Shipped', cls: 'bg-[#0E3B14]/10 text-[#0E3B14]' },
  delivered: { label: 'Delivered', cls: 'bg-[#1B5E20]/15 text-[#1B5E20]' },
  payment_failed: { label: 'Payment failed', cls: 'bg-red-50 text-red-700' },
  cancelled: { label: 'Cancelled', cls: 'bg-ink/8 text-ink-muted' },
  refunded: { label: 'Refunded', cls: 'bg-ink/8 text-ink-muted' },
};

type PillOrder = {
  status: StoreOrderStatus;
  payment_status?: string;
  cancel_requested?: boolean;
  can_pay?: boolean;
};

// Shows the order's real state in plain words. A failed card attempt leaves the order
// "pending payment" on the server, so that case is worded here as "Payment failed".
export function describeStatus(o: PillOrder): { label: string; cls: string } {
  if (o.cancel_requested) return { label: 'Cancelling', cls: 'bg-yellow/15 text-yellow-ink' };
  if (
    (o.status === 'pending_payment' || o.status === 'created') &&
    o.payment_status === 'failed'
  ) {
    return { label: 'Payment failed', cls: 'bg-red-50 text-red-700' };
  }
  if (o.status === 'cancelled' && o.can_pay) {
    return { label: 'Expired, unpaid', cls: 'bg-ink/8 text-ink-muted' };
  }
  return MAP[o.status] ?? { label: String(o.status).replace(/_/g, ' '), cls: 'bg-ink/8 text-ink-muted' };
}

export default function OrderStatusPill({
  status,
  order,
}: {
  status: StoreOrderStatus;
  order?: Omit<PillOrder, 'status'>;
}) {
  const m = describeStatus({ status, ...order });
  return (
    <span className={`inline-flex items-center rounded-chip px-2.5 py-1 text-xs font-semibold ${m.cls}`}>
      {m.label}
    </span>
  );
}
