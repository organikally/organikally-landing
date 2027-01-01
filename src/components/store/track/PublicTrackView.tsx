'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { RotateCw } from 'lucide-react';
import { ApiError, errorMessage, storeApi } from '@/lib/store/client';
import { OrderItems, ShipmentCard } from '@/components/store/order/OrderBody';
import OrderStatusPill from '@/components/store/OrderStatusPill';
import OrderTimeline from '@/components/store/order/OrderTimeline';
import { ErrorPanel, LoadingBlock, Notice } from '@/components/store/ui/Notice';
import { BTN_SECONDARY, PAGE } from '@/components/store/ui/styles';
import { formatDateTime } from '@/lib/format';
import { orderRefreshMs } from '@/lib/store/order-state';
import { useLiveRefresh } from '@/lib/store/use-live-refresh';
import { useAuth } from '@/lib/store/auth-context';
import TrackHelp, { type TrackTimes } from './TrackHelp';
import type { PublicTrackOrder } from '@/lib/store/types';

// Tracking from a shared link: no sign-in. The server cuts the order down to what is safe
// to show to anyone holding the link (first name, city, no street, no payment details).
export default function PublicTrackView({ token, times }: { token: string | null; times: TrackTimes }) {
  const [order, setOrder] = useState<PublicTrackOrder | null>(null);
  const [loading, setLoading] = useState(!!token);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const seq = useRef(0);
  const { isAuthed } = useAuth();

  const load = useCallback(async () => {
    if (!token) return;
    const mine = ++seq.current;
    try {
      const o = await storeApi.trackOrder(token);
      if (mine !== seq.current) return;
      setOrder(o);
      setError(null);
      setNotFound(false);
    } catch (e) {
      if (mine !== seq.current) return;
      if (e instanceof ApiError && e.status === 404) {
        setNotFound(true);
        setOrder(null);
      } else {
        setError(errorMessage(e, 'We could not load the tracking details.'));
      }
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
    return () => {
      seq.current += 1;
    };
  }, [load]);

  // The public link has a tighter request limit, so it refreshes at half the pace.
  const every = orderRefreshMs(order);
  useLiveRefresh(load, every === null ? null : every * 2);

  if (!token) return <TrackHelp isAuthed={isAuthed} times={times} />;

  if (loading) return <LoadingBlock label="Loading tracking details" />;

  if (notFound) return <TrackHelp isAuthed={isAuthed} times={times} notFound />;

  if (error && !order) {
    return (
      <div className={PAGE}>
        <ErrorPanel message={error} onRetry={() => void load()} />
      </div>
    );
  }
  if (!order) return null;

  const a = order.shipping_address;
  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <div className={PAGE}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="break-all text-head">Order {order.code}</h1>
        <OrderStatusPill status={order.status} order={order} />
      </div>
      <p className="mt-1 text-note text-ink-muted">
        Placed {formatDateTime(order.created_at)}
        {a.name ? ` · for ${a.name}` : ''}
        {a.city ? `, ${a.city}` : ''}
      </p>
      {error && (
        <Notice tone="warn" className="mt-4">
          We could not refresh just now ({error}).
        </Notice>
      )}
      <button
        type="button"
        onClick={() => void refresh()}
        disabled={refreshing}
        className={`${BTN_SECONDARY} mt-4`}
      >
        <RotateCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />{' '}
        Refresh
      </button>

      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
        <div className="min-w-0 space-y-6">
          <OrderTimeline order={order} />
          <ShipmentCard order={order} />
        </div>
        <aside className="min-w-0">
          <h2 className="mb-3 font-semibold text-ink">In this order</h2>
          <OrderItems order={order} />
          <p className="mt-6 text-note text-ink-muted">
            To cancel, return or see invoices,{' '}
            <Link
              href={`/store/orders/${encodeURIComponent(order.code)}/`}
              className="font-semibold text-yellow-ink hover:text-ink"
            >
              sign in and open this order
            </Link>
            .
          </p>
        </aside>
      </div>
    </div>
  );
}
