'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { ApiError, errorMessage, storeApi } from '@/lib/store/client';
import { useAuth } from '@/lib/store/auth-context';
import {
  MAX_SUBJECT,
  MAX_TICKET_BODY,
  TICKET_CATEGORIES,
  emailRepliesReach,
} from '@/lib/store/return-rules';
import { formatDate } from '@/lib/format';
import { Notice } from '@/components/store/ui/Notice';
import BackLink from '@/components/store/ui/BackLink';
import { nameOf } from '@/components/market/data';
import { BTN_PRIMARY, CARD, FIELD, LABEL, PAGE } from '@/components/store/ui/styles';
import type { StoreOrderView, TicketCategory } from '@/lib/store/types';

export default function NewTicketView({
  presetOrder,
  presetCategory,
}: {
  presetOrder?: string;
  presetCategory?: TicketCategory;
}) {
  const router = useRouter();
  const { customer } = useAuth();
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<TicketCategory>(
    presetCategory ?? (presetOrder ? 'order' : 'other'),
  );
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
        setError(
          `${err.message} Before you send it again, check your list of requests: it may have gone through.`,
        );
      } else {
        setError(errorMessage(err, 'We could not send your request. Please try again.'));
      }
    }
  };

  const known = orders?.some((o) => o.code === orderCode);

  return (
    <div className={PAGE}>
      <BackLink href="/store/support/">Help and support</BackLink>
      <h1 className="mt-4 text-head">New request</h1>
      <p className="mt-4 max-w-2xl text-lead text-ink">
        We will be on it within 24 hours.{' '}
        {emailRepliesReach(customer) ? (
          'Our reply comes by email and shows here.'
        ) : (
          <>
            Our reply shows here on this page. Your email is not verified, so we cannot email it to you.{' '}
            <Link href="/store/account/" className="font-semibold text-yellow-ink hover:text-ink">
              Verify your email
            </Link>{' '}
            to get it in your inbox too.
          </>
        )}
      </p>

      <form onSubmit={submit} className={`mt-8 max-w-3xl space-y-6 ${CARD}`} noValidate>
        <div>
          <label htmlFor="t-category" className={LABEL}>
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
          <label htmlFor="t-order" className={LABEL}>
            Which order? <span className="font-normal text-ink-muted">(optional)</span>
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
                {o.items[0] ? nameOf(o.items[0]) : 'Order'}
                {o.items.length > 1 ? ` and ${o.items.length - 1} more` : ''},{' '}
                {formatDate(o.created_at)} ({o.code})
              </option>
            ))}
          </select>
          {ordersFailed && (
            <p className="mt-1.5 text-note text-ink-muted">
              We could not load your orders, so the list may be incomplete.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="t-subject" className={LABEL}>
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
          <label htmlFor="t-body" className={LABEL}>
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
          <p className="tnum mt-1 text-right text-note text-ink-muted">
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
