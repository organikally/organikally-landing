import type { StoreOrderView } from '@/lib/store/types';

const day = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

/** When the parcel should arrive. Nothing once it has, or when the server has no estimate. */
export default function ExpectedDelivery({
  order,
  className = '',
}: {
  order: Pick<StoreOrderView, 'expected_from' | 'expected_by'>;
  className?: string;
}) {
  if (!order.expected_from || !order.expected_by) return null;
  return (
    <p className={`text-copy text-ink ${className}`}>
      Expected between{' '}
      <span className="font-semibold">
        {day(order.expected_from)} and {day(order.expected_by)}
      </span>
    </p>
  );
}
