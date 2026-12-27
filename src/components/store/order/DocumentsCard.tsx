'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { storeApi, errorMessage } from '@/lib/store/client';
import { safeHttpUrl } from '@/lib/store/order-state';
import { formatDate } from '@/lib/format';
import { rupees } from '@/components/market/money';
import { BTN_SECONDARY } from '@/components/store/ui/styles';
import { Notice } from '@/components/store/ui/Notice';
import type { OrderDocument, StoreOrderView } from '@/lib/store/types';

// GST invoice and credit notes. A download link lasts only ten minutes and is private,
// so the list is loaded without links being used, and a fresh link is fetched on every
// click. The page opens in a new tab to print or save as PDF.
export default function DocumentsCard({ order }: { order: StoreOrderView }) {
  const [docs, setDocs] = useState<OrderDocument[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);
  const [fallback, setFallback] = useState<string | null>(null);
  const busyRef = useRef(false);
  const code = order.code;
  const hasDocs = !!order.has_invoice;

  const load = useCallback(async () => {
    setError(null);
    try {
      setDocs((await storeApi.orderDocuments(code)).documents);
    } catch (e) {
      setError(errorMessage(e, 'We could not load your invoices.'));
    }
  }, [code]);

  useEffect(() => {
    if (hasDocs) void load();
  }, [hasDocs, load]);

  const open = async (id: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setOpening(id);
    setOpenError(null);
    setFallback(null);
    // Open the tab now, inside the click, or the browser may block it after the wait.
    const tab = window.open('', '_blank');
    if (tab) tab.opener = null;
    try {
      const fresh = (await storeApi.orderDocuments(code)).documents;
      setDocs(fresh);
      const doc = fresh.find((d) => d.id === id);
      const url = safeHttpUrl(doc?.url);
      if (!doc || !url) throw new Error('missing');
      if (tab) tab.location.href = url;
      else setFallback(url);
    } catch (e) {
      tab?.close();
      setOpenError(errorMessage(e, 'We could not open that document. Please try again.'));
    } finally {
      busyRef.current = false;
      setOpening(null);
    }
  };

  const paidLike = ['paid', 'confirmed', 'packed', 'shipped', 'delivered'].includes(order.status);
  if (!hasDocs && !paidLike) return null;

  return (
    <section aria-labelledby="docs-h" className="rounded-card bg-white p-6 md:p-8">
      <h2 id="docs-h" className="text-title">
        Invoice
      </h2>
      {!hasDocs ? (
        <p className="mt-2 text-note text-ink-muted">
          Your GST invoice appears here once your order has been packed, and we email you a link to
          it.
        </p>
      ) : error ? (
        <div className="mt-3">
          <Notice tone="error">{error}</Notice>
          <button type="button" onClick={() => void load()} className={`${BTN_SECONDARY} mt-3`}>
            Try again
          </button>
        </div>
      ) : docs === null ? (
        <p className="mt-3 flex items-center gap-2 text-note text-ink-muted" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading
        </p>
      ) : docs.length === 0 ? (
        <p className="mt-2 text-note text-ink-muted">
          Your invoice is being prepared. Check back shortly.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {docs.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-note font-semibold text-ink">
                  <FileText className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                  <span className="break-all">
                    {d.kind === 'credit_note' ? 'Credit note' : 'Tax invoice'} {d.number}
                  </span>
                </p>
                <p className="tnum text-note text-ink-muted">
                  {formatDate(d.issued_at)} · {rupees(d.total_paise)}
                  {d.kind === 'credit_note' && d.ref_invoice_number
                    ? ` · against ${d.ref_invoice_number}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void open(d.id)}
                disabled={opening !== null}
                className={BTN_SECONDARY}
                aria-label={`Open ${d.kind === 'credit_note' ? 'credit note' : 'invoice'} ${d.number}`}
              >
                {opening === d.id && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                View or print
              </button>
            </li>
          ))}
        </ul>
      )}
      {openError && (
        <Notice tone="error" className="mt-3">
          {openError}
        </Notice>
      )}
      {fallback && (
        <Notice tone="info" className="mt-3">
          Your browser blocked the new tab.{' '}
          <a
            href={fallback}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline"
          >
            Open the document
          </a>
          .
        </Notice>
      )}
      {hasDocs && (
        <p className="mt-3 text-note text-ink-muted">
          Opens in a new tab. Use Print, then Save as PDF to keep a copy. We also email you a link
          when an invoice is issued; that link stops working after a few days, and this page always
          gives you a fresh one.
        </p>
      )}
    </section>
  );
}
