'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Loader2, Plus } from 'lucide-react';
import { errorMessage, storeApi } from '@/lib/store/client';
import { useAuth } from '@/lib/store/auth-context';
import { TICKET_STATUS, emailRepliesReach } from '@/lib/store/return-rules';
import { formatDateTime } from '@/lib/format';
import { ErrorPanel, LoadingBlock, Notice, Pill } from '@/components/store/ui/Notice';
import AccountShell from '@/components/store/account/AccountShell';
import EmptyPanel from '@/components/store/ui/EmptyPanel';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/store/ui/styles';
import type { TicketSummary } from '@/lib/store/types';

const PAGE_SIZE = 20;

export default function TicketsListView() {
  const { customer } = useAuth();
  const [items, setItems] = useState<TicketSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await storeApi.tickets(1, PAGE_SIZE);
      if (mine !== seq.current) return;
      setItems(res.items);
      setTotal(res.total);
      setPage(1);
    } catch (e) {
      if (mine === seq.current) setError(errorMessage(e, 'We could not load your requests.'));
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    return () => {
      seq.current += 1;
    };
  }, [load]);

  const loadMore = async () => {
    if (more) return;
    setMore(true);
    setMoreError(null);
    try {
      const res = await storeApi.tickets(page + 1, PAGE_SIZE);
      setItems((prev) => {
        const seen = new Set(prev.map((t) => t.id));
        return [...prev, ...res.items.filter((t) => !seen.has(t.id))];
      });
      // A page with nothing new means the list has ended (items were added or removed while
      // the shopper was reading), so stop offering more.
      setTotal(res.items.length === 0 ? items.length : res.total);
      setPage(res.page);
    } catch (e) {
      setMoreError(errorMessage(e, 'We could not load more.'));
    } finally {
      setMore(false);
    }
  };

  return (
    <AccountShell
      title="Help and support"
      action={
        <Link href="/store/support/new/" className={BTN_PRIMARY}>
          <Plus className="h-4 w-4" aria-hidden="true" /> New request
        </Link>
      }
    >
      {loading ? (
        <LoadingBlock label="Loading your requests" />
      ) : error ? (
        <div>
          <ErrorPanel message={error} onRetry={() => void load()} />
        </div>
      ) : items.length === 0 ? (
        <EmptyPanel title="No requests yet">
          Question about an order, a payment or a product? Send us a message and we will reply here
          {emailRepliesReach(customer) ? ' and by email' : ''}.
        </EmptyPanel>
      ) : (
        <>
          <ul className="space-y-4">
            {items.map((t) => {
              const st = TICKET_STATUS[t.status] ?? { label: t.status, tone: 'neutral' as const };
              return (
                <li key={t.id}>
                  <Link
                    href={`/store/support/${encodeURIComponent(t.code)}/`}
                    className="flex items-center justify-between gap-4 rounded-card bg-white p-6 transition hover:bg-market-maida"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        {t.customer_unread && (
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full bg-yellow-deep"
                            aria-label="New reply"
                          />
                        )}
                        <span className="break-words font-semibold text-ink">{t.subject}</span>
                        <Pill tone={st.tone}>{st.label}</Pill>
                      </div>
                      {t.last_message && (
                        <p className="mt-1 line-clamp-2 break-words text-note text-ink-muted">
                          {t.last_message.author === 'staff' ? 'Organikally: ' : 'You: '}
                          {t.last_message.preview}
                        </p>
                      )}
                      <p className="mt-1 text-note text-ink-muted">
                        {t.code}
                        {t.order_code ? ` · order ${t.order_code}` : ''} ·{' '}
                        {formatDateTime(t.updated_at)}
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
          {moreError && (
            <Notice tone="error" className="mt-4">
              {moreError}
            </Notice>
          )}
          {items.length < total && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => void loadMore()}
                disabled={more}
                className={BTN_SECONDARY}
              >
                {more && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Show more
              </button>
            </div>
          )}
        </>
      )}
    </AccountShell>
  );
}
