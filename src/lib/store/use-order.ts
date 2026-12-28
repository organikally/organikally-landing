'use client';

// Loads one order and keeps it fresh: while something can still change it refreshes by
// itself (useLiveRefresh), so a payment, a dispatch or a delivery shows without a reload.
// A failed refresh never blanks a page that already
// has an order: the last good copy stays and `staleError` says the refresh failed.

import { useCallback, useEffect, useRef, useState } from 'react';
import { storeApi, errorMessage } from './client';
import { orderRefreshMs } from './order-state';
import { useLiveRefresh } from './use-live-refresh';
import type { StoreOrderView } from './types';

export function useOrder(code: string) {
  const [order, setOrderState] = useState<StoreOrderView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [staleError, setStaleError] = useState<string | null>(null);
  const seq = useRef(0); // only the newest request may write
  const have = useRef(false);

  const setOrder = useCallback((o: StoreOrderView) => {
    seq.current += 1; // a refresh already on its way is older than this answer
    setLoading(false);
    have.current = true;
    setOrderState(o);
  }, []);

  const reload = useCallback(async (): Promise<StoreOrderView | null> => {
    const mine = ++seq.current;
    try {
      const o = await storeApi.order(code);
      if (mine === seq.current) {
        have.current = true;
        setOrderState(o);
        setError(null);
        setStaleError(null);
      }
      return o;
    } catch (e) {
      if (mine === seq.current) {
        const msg = errorMessage(e, 'We could not load this order.');
        if (have.current) setStaleError(msg);
        else setError(msg);
      }
      return null;
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    have.current = false;
    setOrderState(null);
    setError(null);
    setStaleError(null);
    setLoading(true);
    void reload();
    return () => {
      seq.current += 1; // drop answers that arrive after we left
    };
  }, [reload]);

  useLiveRefresh(reload, orderRefreshMs(order));

  return { order, loading, error, staleError, reload, setOrder };
}
