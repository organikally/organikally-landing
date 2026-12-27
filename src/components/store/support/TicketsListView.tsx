'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, LifeBuoy, Loader2, Plus } from 'lucide-react';
import { errorMessage, storeApi } from '@/lib/store/client';
import { useAuth } from '@/lib/store/auth-context';
import { TICKET_STATUS, emailRepliesReach } from '@/lib/store/return-rules';
import { formatDateTime } from '@/lib/format';
import { ErrorPanel, LoadingBlock, Notice, Pill } from '@/components/store/ui/Notice';
import { BTN_PRIMARY, BTN_SECONDARY, PAGE } from '@/components/store/ui/styles';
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
    <div className={PAGE}>
      <Link href="/store/account/" className="text-sm font-semibold text-yellow-ink hover:text-ink">
        ← Account
      </Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="t-headline font-semibold text-ink">Help and support</h1>
        <Link href="/store/support/new/" className={BTN_PRIMARY}>
          <Plus className="h-4 w-4" aria-hidden="true" /> New request
        </Link>
      </div>

      {loading ? (
        <LoadingBlock label="Loading your requests" />
      ) : error ? (
        <div className="mt-8">
          <ErrorPanel message={error} onRetry={() => void load()} />
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-card border border-line bg-surface px-6 py-16 text-center">
          <LifeBuoy className="mx-auto h-10 w-10 text-ink-faint" strokeWidth={1.3} aria-hidden="true" />
          <p className="mt-4 font-display text-xl text-ink">No requests yet</p>
          <p className="mx-auto mt-2 max-w-sm text-ink-muted">
            Question about an order, a payment or a product? Send us a message and we will reply here{emailRepliesReach(customer) ? ' and by email' : ''}.
          </p>
        </div>
      ) : (
        <>
          <ul className="mt-8 space-y-3">
            {items.map((t) => {
              const st = TICKET_STATUS[t.status] ?? { label: t.status, tone: 'neutral' as const };
              return (
                <li key={t.id}>
                  <Link
                    href={`/store/support/${encodeURIComponent(t.code)}/`}
                    className="flex items-center justify-between gap-4 rounded-card border border-line bg-paper p-5 transition hover:border-ink/25 hover:shadow-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        {t.customer_unread && (
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-yellow-deep" aria-label="New reply" />
                        )}
                        <span className="break-words font-semibold text-ink">{t.subject}</span>
                        <Pill tone={st.tone}>{st.label}</Pill>
                      </div>
                      {t.last_message && (
                        <p className="mt-1 line-clamp-2 break-words text-sm text-ink-muted">
                          {t.last_message.author === 'staff' ? 'Organikally: ' : 'You: '}
                          {t.last_message.preview}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-ink-faint">
                        {t.code}
                        {t.order_code ? ` · order ${t.order_code}` : ''} · {formatDateTime(t.updated_at)}
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-ink-faint" aria-hidden="true" />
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
              <button type="button" onClick={() => void loadMore()} disabled={more} className={BTN_SECONDARY}>
                {more && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Show more
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
