import Link from 'next/link';
import { ChevronRight, Undo2 } from 'lucide-react';
import { canRequestReturn, supportsLifecycle } from '@/lib/store/order-state';
import { KIND_LABELS, RETURN_STATUS } from '@/lib/store/return-rules';
import { formatDateTime } from '@/lib/format';
import { Pill } from '@/components/store/ui/Notice';
import { BTN_SECONDARY, LABEL } from '@/components/store/ui/styles';
import type { StoreOrderView } from '@/lib/store/types';

// Returns and replacements for one order: the ones already asked for, and whether a new
// one can be asked for right now (with the server's own reason when it cannot).
export default function ReturnsCard({ order }: { order: StoreOrderView }) {
  const returns = order.returns ?? [];
  const can = canRequestReturn(order);
  const win = order.return_window;
  if (order.status !== 'delivered' && returns.length === 0) return null;

  return (
    <section aria-labelledby="returns-h" className="rounded-card bg-white p-6 md:p-8">
      <h2 id="returns-h" className="text-title">
        Returns and replacements
      </h2>

      {returns.length > 0 && (
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {returns.map((r) => {
            const st = RETURN_STATUS[r.status] ?? { label: r.status, tone: 'neutral' as const };
            return (
              <li key={r.id}>
                <Link
                  href={`/store/returns/${encodeURIComponent(r.code)}/`}
                  className="flex items-center justify-between gap-3 py-3 transition hover:text-yellow-ink"
                >
                  <span className="min-w-0">
                    <span className="block break-all text-note font-semibold text-ink">
                      {r.code}
                    </span>
                    <span className="block text-note text-ink-muted">
                      {KIND_LABELS[r.kind] ?? r.kind} · {formatDateTime(r.created_at)}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Pill tone={st.tone}>{st.label}</Pill>
                    <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {can ? (
        <div className="mt-4">
          <p className="text-note text-ink-muted">
            Something wrong with what arrived? You can ask for a refund or a replacement
            {win?.closes_at ? <> until {formatDateTime(win.closes_at)}</> : null}. You will need a
            photo of the product and its packaging.
          </p>
          <Link
            href={`/store/orders/${encodeURIComponent(order.code)}/return/`}
            className={`${BTN_SECONDARY} mt-3`}
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" /> Return or replace an item
          </Link>
        </div>
      ) : order.status === 'delivered' ? (
        <p className="mt-3 text-note text-ink-muted">
          {win?.reason ?? 'Returns are not open for this order.'}{' '}
          <Link
            href={
              supportsLifecycle(order)
                ? `/store/support/new/?order=${encodeURIComponent(order.code)}`
                : '/contact/'
            }
            className="font-semibold text-yellow-ink hover:text-ink"
          >
            Contact support
          </Link>
        </p>
      ) : null}
    </section>
  );
}
