'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { errorMessage, storeApi } from '@/lib/store/client';
import { FALLBACK_POLICY, windowText } from '@/lib/store/policy-values';
import { ErrorPanel, LoadingBlock, Notice } from '@/components/store/ui/Notice';
import AccountShell from '@/components/store/account/AccountShell';
import ReturnCard from '@/components/store/returns/ReturnCard';
import ReturnsBanner from '@/components/store/returns/ReturnsBanner';
import { BTN_PRIMARY, BTN_SECONDARY, LABEL } from '@/components/store/ui/styles';
import type { ReturnView } from '@/lib/store/types';

const PAGE_SIZE = 20;

export default function ReturnsListView({
  windowHours = FALLBACK_POLICY.returnWindowHours,
}: {
  windowHours?: number;
}) {
  // Pack pictures by product id. The page works without them, so a failure is not shown.
  const [pictures, setPictures] = useState<Record<string, string>>({});
  const [items, setItems] = useState<ReturnView[]>([]);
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
      const res = await storeApi.returns(1, PAGE_SIZE);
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

  const hasItems = items.length > 0;
  useEffect(() => {
    if (!hasItems) return;
    let live = true;
    storeApi
      .pictures()
      .then((map) => live && setPictures(map))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [hasItems]);

  const loadMore = async () => {
    if (more) return;
    setMore(true);
    setMoreError(null);
    try {
      const res = await storeApi.returns(page + 1, PAGE_SIZE);
      setItems((prev) => {
        const seen = new Set(prev.map((r) => r.id));
        return [...prev, ...res.items.filter((r) => !seen.has(r.id))];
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
    <AccountShell title="Returns and replacements">
      <ReturnsBanner window={windowText(windowHours)} />
      {loading ? (
        <LoadingBlock label="Loading your requests" />
      ) : error ? (
        <div className="mt-6">
          <ErrorPanel message={error} onRetry={() => void load()} />
        </div>
      ) : items.length === 0 ? (
        <p className="mt-6 rounded-card bg-white p-6 text-center text-copy text-ink">
          You have not asked for a return yet.
        </p>
      ) : (
        <>
          <ul className="mt-6 space-y-4">
            {items.map((r) => (
              <li key={r.id}>
                <ReturnCard item={r} picture={pictures[r.lines[0]?.store_product_id ?? '']} />
              </li>
            ))}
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
