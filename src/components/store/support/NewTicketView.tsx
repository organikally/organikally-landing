'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { ApiError, errorMessage, storeApi } from '@/lib/store/client';
import { useAuth } from '@/lib/store/auth-context';
import { MAX_SUBJECT, MAX_TICKET_BODY, TICKET_CATEGORIES, emailRepliesReach } from '@/lib/store/return-rules';
import { formatDate } from '@/lib/format';
import { Notice } from '@/components/store/ui/Notice';
import { BTN_PRIMARY, FIELD, PAGE } from '@/components/store/ui/styles';
import type { StoreOrderView, TicketCategory } from '@/lib/store/types';

export default function NewTicketView({ presetOrder }: { presetOrder?: string }) {
  const router = useRouter();
  const { customer } = useAuth();
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<TicketCategory>(presetOrder ? 'order' : 'other');
  const [orderCode, setOrderCode] = useState(presetOrder ?? '');
  const [orders, setOrders] = useState<StoreOrderView[] | null>(null);
  const [ordersFailed, setOrdersFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);

  useEffect(() => {
    let cancelled = false;
    storeApi
      .orders({ page: 1, page_size: 50 })
      .then((r) => !cancelled && setOrders(r.items))
      .catch(() => !cancelled && setOrdersFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    setError(null);
    if (!subject.trim()) return setError('Give your request a short subject.');
    if (!body.trim()) return setError('Write your message first.');
    sending.current = true;
    setBusy(true);
    try {
      const t = await storeApi.createTicket({
        subject: subject.trim(),
        body: body.trim(),
        category,
        ...(orderCode ? { order_code: orderCode } : {}),
      });
      router.push(`/store/support/${encodeURIComponent(t.code)}/`);
    } catch (err) {
      sending.current = false;
      setBusy(false);
      if (err instanceof ApiError && err.uncertain) {
        // We do not know whether it was saved: do not invite a second copy.
        setError(`${err.message} Before you send it again, check your list of requests: it may have gone through.`);
      } else {
        setError(errorMessage(err, 'We could not send your request. Please try again.'));
      }
    }
  };

  const known = orders?.some((o) => o.code === orderCode);

  return (
    <div className={PAGE}>
      <Link href="/store/support/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-yellow-ink hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Help and support
      </Link>
      <h1 className="t-headline mt-4 font-semibold text-ink">New request</h1>
      <p className="mt-2 max-w-xl text-ink-muted">
        We reply within 2 business days, Monday to Saturday,{' '}
        {emailRepliesReach(customer) ? (
          'by email and here.'
        ) : (
          <>
            here on this page. Your email is not verified, so we cannot email you the reply.{' '}
            <Link href="/store/account/" className="font-semibold text-yellow-ink hover:text-ink">
              Verify your email
            </Link>{' '}
            to get it in your inbox too.
          </>
        )}
      </p>

      <form onSubmit={submit} className="mt-8 max-w-2xl space-y-5" noValidate>
        <div>
          <label htmlFor="t-category" className="mb-1.5 block text-sm font-medium text-ink">
            What is it about?
          </label>
          <select
            id="t-category"
            value={category}
            disabled={busy}
            onChange={(e) => setCategory(e.target.value as TicketCategory)}
            className={FIELD}
          >
            {TICKET_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="t-order" className="mb-1.5 block text-sm font-medium text-ink">
            Which order? <span className="font-normal text-ink-faint">(optional)</span>
          </label>
          <select
            id="t-order"
            value={orderCode}
            disabled={busy}
            onChange={(e) => setOrderCode(e.target.value)}
            className={FIELD}
          >
            <option value="">Not about a particular order</option>
            {presetOrder && !known && <option value={presetOrder}>{presetOrder}</option>}
            {(orders ?? []).map((o) => (
              <option key={o.id} value={o.code}>
                {o.code} · {formatDate(o.created_at)}
              </option>
            ))}
          </select>
          {ordersFailed && (
            <p className="mt-1.5 text-xs text-ink-faint">We could not load your orders, so the list may be incomplete.</p>
          )}
        </div>

        <div>
          <label htmlFor="t-subject" className="mb-1.5 block text-sm font-medium text-ink">
            Subject
          </label>
          <input
            id="t-subject"
            type="text"
            value={subject}
            maxLength={MAX_SUBJECT}
            disabled={busy}
            onChange={(e) => setSubject(e.target.value)}
            className={FIELD}
          />
        </div>

        <div>
          <label htmlFor="t-body" className="mb-1.5 block text-sm font-medium text-ink">
            Your message
          </label>
          <textarea
            id="t-body"
            rows={6}
            value={body}
            maxLength={MAX_TICKET_BODY}
            disabled={busy}
            onChange={(e) => setBody(e.target.value)}
            className={`${FIELD} resize-y`}
          />
          <p className="tnum mt-1 text-right text-xs text-ink-faint">
            {body.length}/{MAX_TICKET_BODY}
          </p>
        </div>

        {error && <Notice tone="error">{error}</Notice>}

        <button type="submit" disabled={busy} className={BTN_PRIMARY}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Send request
        </button>
      </form>
    </div>
  );
}
