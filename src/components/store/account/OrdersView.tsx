'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Loader2, Package, ChevronRight } from 'lucide-react';
import { storeApi, errorMessage } from '@/lib/store/client';
import { formatPaise, formatDateTime } from '@/lib/format';
import OrderStatusPill from '@/components/store/OrderStatusPill';
import { ErrorPanel, LoadingBlock, Notice } from '@/components/store/ui/Notice';
import { BTN_SECONDARY, PAGE } from '@/components/store/ui/styles';
import type { StoreOrderView } from '@/lib/store/types';

const PAGE_SIZE = 20;

const FILTERS = [
  { key: '', label: 'All' },
  { key: 'pending_payment', label: 'Awaiting payment' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
] as const;

export default function OrdersView() {
  const [filter, setFilter] = useState<string>('');
  const [orders, setOrders] = useState<StoreOrderView[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const seq = useRef(0);

  const load = useCallback(async (status: string) => {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    setMoreError(null);
    try {
      const res = await storeApi.orders({ status: status || undefined, page: 1, page_size: PAGE_SIZE });
      if (mine !== seq.current) return;
      setOrders(res.items);
      setTotal(res.total);
      setPage(1);
    } catch (e) {
      if (mine !== seq.current) return;
      setOrders([]);
      setError(errorMessage(e, 'We could not load your orders.'));
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(filter);
  }, [filter, load]);

  const loadMore = async () => {
    if (loadingMore) return;
    const mine = seq.current;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const res = await storeApi.orders({
        status: filter || undefined,
        page: page + 1,
        page_size: PAGE_SIZE,
      });
      if (mine !== seq.current) return;
      setOrders((prev) => {
        const seen = new Set(prev.map((o) => o.id));
        return [...prev, ...res.items.filter((o) => !seen.has(o.id))];
      });
      // A page with nothing new means the list has ended (items were added or removed while
      // the shopper was reading), so stop offering more.
      setTotal(res.items.length === 0 ? orders.length : res.total);
      setPage(res.page);
    } catch (e) {
      setMoreError(errorMessage(e, 'We could not load more orders.'));
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className={PAGE}>
      <Link href="/store/account/" className="text-sm font-semibold text-yellow-ink hover:text-ink">
        ← Account
      </Link>
      <h1 className="t-headline mt-4 font-semibold text-ink">Your orders</h1>

      <div className="-mx-5 mt-6 overflow-x-auto px-5 md:mx-0 md:px-0" role="tablist" aria-label="Filter orders">
        <div className="flex gap-2 pb-1">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                filter === f.key
                  ? 'border-ink bg-ink text-paper'
                  : 'border-line text-ink-muted hover:border-ink/30 hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingBlock label="Loading your orders" />
      ) : error ? (
        <div className="mt-8">
          <ErrorPanel message={error} onRetry={() => void load(filter)} />
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-8 rounded-card border border-line bg-surface px-6 py-16 text-center">
          <Package className="mx-auto h-10 w-10 text-ink-faint" strokeWidth={1.3} aria-hidden="true" />
          <p className="mt-4 font-display text-xl text-ink">
            {filter ? 'No orders here' : 'No orders yet'}
          </p>
          <p className="mt-2 text-ink-muted">
            {filter ? 'Try another filter.' : 'When you place an order, it will show up here.'}
          </p>
          {!filter && (
            <Link
              href="/store/"
              className="mt-6 inline-block rounded-full bg-yellow px-6 py-3 text-sm font-semibold text-ink transition hover:bg-yellow-deep"
            >
              Start shopping
            </Link>
          )}
        </div>
      ) : (
        <>
          <ul className="mt-8 space-y-3">
            {orders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/store/orders/${encodeURIComponent(o.code)}/`}
                  className="flex items-center justify-between gap-4 rounded-card border border-line bg-paper p-5 transition hover:border-ink/25 hover:shadow-sm"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <span className="break-all font-semibold text-ink">{o.code}</span>
                      <OrderStatusPill status={o.status} order={o} />
                    </div>
                    <p className="mt-1 text-sm text-ink-faint">
                      {formatDateTime(o.created_at)} · {o.items.length} {o.items.length === 1 ? 'item' : 'items'}
                    </p>
                    {o.can_pay && (
                      <p className="mt-1 text-sm font-semibold text-yellow-ink">Tap to pay for this order</p>
                    )}
                    {o.cancel_requested && (
                      <p className="mt-1 text-sm text-ink-muted">Cancelling: refund on its way</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="tnum font-semibold text-ink">{formatPaise(o.total_paise)}</span>
                    <ChevronRight className="h-5 w-5 text-ink-faint" aria-hidden="true" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {moreError && (
            <Notice tone="error" className="mt-4">
              {moreError}
            </Notice>
          )}
          {orders.length < total && (
            <div className="mt-6 text-center">
              <button type="button" onClick={() => void loadMore()} disabled={loadingMore} className={BTN_SECONDARY}>
                {loadingMore && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Show more orders
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
