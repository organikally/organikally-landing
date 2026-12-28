import { Check, Circle, Package, Truck, CreditCard, RotateCcw, XCircle, Home } from 'lucide-react';
import { formatDateTime } from '@/lib/format';
import { progressSteps, timelineItems } from '@/lib/store/order-state';
import { CARD } from '@/components/store/ui/styles';
import ExpectedDelivery from './ExpectedDelivery';
import type { OrderEvent, StoreOrderView } from '@/lib/store/types';

// Five-step progress strip, then the full history (status changes, courier scans and
// refunds) newest first. Everything comes from the server's own wording.
export default function OrderTimeline({
  order,
}: {
  order: Pick<StoreOrderView, 'status' | 'events' | 'timeline' | 'expected_from' | 'expected_by'>;
}) {
  const steps = progressSteps(order);
  const items = timelineItems(order);
  return (
    <section aria-labelledby="timeline-h" className={CARD}>
      <h2 id="timeline-h" className="text-title">
        Order progress
      </h2>
      <ExpectedDelivery order={order} className="mt-2" />

      {steps ? (
        <ol className="mt-5 grid grid-cols-5 gap-1" aria-label="Progress">
          {steps.map((s, i) => (
            <li key={s.label} className="relative flex flex-col items-center text-center">
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute right-1/2 top-3.5 h-0.5 w-full -translate-y-1/2 ${
                    s.state === 'upcoming' ? 'bg-line' : 'bg-forest'
                  }`}
                />
              )}
              <span
                aria-current={s.state === 'current' ? 'step' : undefined}
                className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 ${
                  s.state === 'done'
                    ? 'border-forest bg-forest text-paper'
                    : s.state === 'current'
                      ? 'border-yellow-deep bg-paper text-yellow-ink'
                      : 'border-line bg-paper text-ink-muted'
                }`}
              >
                {s.state === 'done' ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Circle className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                )}
              </span>
              <span
                className={`mt-2 text-[0.75rem] leading-4 sm:text-note ${
                  s.state === 'upcoming' ? 'text-ink-muted' : 'font-semibold text-ink'
                }`}
              >
                {s.label}
                <span className="sr-only">
                  {s.state === 'done' ? ' (done)' : s.state === 'current' ? ' (now)' : ' (not yet)'}
                </span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 flex items-center gap-2 text-copy text-ink-muted">
          <XCircle className="h-4 w-4" aria-hidden="true" />
          {order.status === 'refunded' ? 'This order was refunded.' : 'This order was cancelled.'}
        </p>
      )}

      {items.length > 0 ? (
        <ol className="mt-6 space-y-0 border-t border-line pt-5">
          {items.map((e, i) => (
            <Row
              key={`${e.kind}-${e.at}-${i}`}
              e={e}
              first={i === 0}
              last={i === items.length - 1}
            />
          ))}
        </ol>
      ) : (
        <p className="mt-5 border-t border-line pt-4 text-copy text-ink-muted">
          Updates will appear here as your order moves along.
        </p>
      )}
    </section>
  );
}

function iconFor(e: OrderEvent) {
  if (e.kind === 'refund') return RotateCcw;
  if (e.kind === 'tracking') {
    return e.status === 'delivered' ? Home : Truck;
  }
  if (e.status === 'shipped' || e.status === 'packed') return Package;
  if (e.status === 'delivered') return Home;
  if (e.status === 'cancelled' || e.status === 'refunded' || e.status === 'payment_failed')
    return XCircle;
  if (e.status === 'paid' || e.status === 'pending_payment') return CreditCard;
  return Check;
}

function Row({ e, first, last }: { e: OrderEvent; first: boolean; last: boolean }) {
  const Icon = iconFor(e);
  return (
    <li className="relative flex gap-3 pb-5 last:pb-0">
      {!last && (
        <span
          aria-hidden="true"
          className="absolute left-[13px] top-7 h-[calc(100%-1.25rem)] w-px bg-line"
        />
      )}
      <span
        className={`relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
          first ? 'bg-market-pista text-forest' : 'bg-market-ground text-ink-muted'
        }`}
      >
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className={`break-words text-copy ${first ? 'font-semibold text-ink' : 'text-ink'}`}>
          {e.title}
        </p>
        {e.detail && <p className="break-words text-note text-ink-muted">{e.detail}</p>}
        {e.at && <p className="tnum text-note text-ink-muted">{formatDateTime(e.at)}</p>}
      </div>
    </li>
  );
}
