import type { StoreOrderStatus } from '@/lib/store/types';

const MAP: Record<StoreOrderStatus, { label: string; cls: string }> = {
  created: { label: 'Awaiting payment', cls: 'bg-yellow/15 text-yellow-ink' },
  pending_payment: { label: 'Awaiting payment', cls: 'bg-yellow/15 text-yellow-ink' },
  paid: { label: 'Confirmed', cls: 'bg-market-pista text-forest' },
  confirmed: { label: 'Confirmed', cls: 'bg-market-pista text-forest' },
  packed: { label: 'Packed', cls: 'bg-market-pista text-forest' },
  shipped: { label: 'Shipped', cls: 'bg-market-pista text-forest' },
  delivered: { label: 'Delivered', cls: 'bg-market-pista text-forest' },
  payment_failed: { label: 'Payment failed', cls: 'bg-red-50 text-red-700' },
  cancelled: { label: 'Cancelled', cls: 'bg-ink/10 text-ink' },
  refunded: { label: 'Refunded', cls: 'bg-ink/10 text-ink' },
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
    return { label: 'Expired, unpaid', cls: 'bg-ink/10 text-ink' };
  }
  return MAP[o.status] ?? { label: String(o.status).replace(/_/g, ' '), cls: 'bg-ink/10 text-ink' };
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
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-note font-semibold ${m.cls}`}>
      {m.label}
    </span>
  );
}
