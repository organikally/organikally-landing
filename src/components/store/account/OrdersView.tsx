'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { storeApi, errorMessage } from '@/lib/store/client';
import { ErrorPanel, LoadingBlock, Notice } from '@/components/store/ui/Notice';
import EmptyPanel from '@/components/store/ui/EmptyPanel';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/store/ui/styles';
import AccountShell from './AccountShell';
import OrderRow from './OrderRow';
import { ORDER_FILTERS, orderFilterFrom, ordersRefreshMs } from '@/lib/store/order-state';
import { useLiveRefresh } from '@/lib/store/use-live-refresh';
import type { StoreOrderView } from '@/lib/store/types';

const PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100; // the server's limit

export default function OrdersView({ initialFilter = '' }: { initialFilter?: string }) {
  const [filter, setFilter] = useState<string>(orderFilterFrom(initialFilter));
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
      const res = await storeApi.orders({
        status: status || undefined,
        page: 1,
        page_size: PAGE_SIZE,
      });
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

  // Quietly bring the orders on screen up to date: no spinner, and no lost "show more" pages.
  const refreshShown = useCallback(async () => {
    if (loading || loadingMore || error) return;
    const mine = seq.current;
    const res = await storeApi.orders({
      status: filter || undefined,
      page: 1,
      page_size: Math.min(MAX_PAGE_SIZE, Math.max(PAGE_SIZE, orders.length)),
    });
    if (mine !== seq.current) return;
    setOrders((prev) => {
      const fresh = new Set(res.items.map((o) => o.id));
      // Older rows past the first 100 stay as they are.
      return prev.length > MAX_PAGE_SIZE
        ? [...res.items, ...prev.slice(MAX_PAGE_SIZE).filter((o) => !fresh.has(o.id))]
        : res.items;
    });
    setTotal(res.total);
  }, [filter, loading, loadingMore, error, orders.length]);
  useLiveRefresh(refreshShown, ordersRefreshMs(orders));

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
    <AccountShell title="Your orders">
      <div
        className="no-scrollbar -mx-5 mb-6 overflow-x-auto px-5 lg:mx-0 lg:px-0"
        role="group"
        aria-label="Filter orders"
      >
        <div className="flex gap-2">
          {ORDER_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={`h-10 shrink-0 rounded-full border px-4 text-note font-semibold transition ${
                filter === f.key
                  ? 'border-forest bg-market-pista text-forest'
                  : 'border-ink/20 text-ink hover:bg-white'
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
        <div>
          <ErrorPanel message={error} onRetry={() => void load(filter)} />
        </div>
      ) : orders.length === 0 ? (
        <EmptyPanel
          title={filter ? 'No orders here' : 'No orders yet'}
          action={
            !filter && (
              <Link href="/store/" className={BTN_PRIMARY}>
                Browse the shop
              </Link>
            )
          }
        >
          {filter ? 'Try another filter.' : 'When you place an order, you can follow it here.'}
        </EmptyPanel>
      ) : (
        <>
          <ul className="space-y-4">
            {orders.map((o) => (
              <li key={o.id}>
                <OrderRow order={o} />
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
              <button
                type="button"
                onClick={() => void loadMore()}
                disabled={loadingMore}
                className={BTN_SECONDARY}
              >
                {loadingMore && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Show more orders
              </button>
            </div>
          )}
        </>
      )}
    </AccountShell>
  );
}
