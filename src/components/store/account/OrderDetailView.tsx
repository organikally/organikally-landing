'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, LifeBuoy } from 'lucide-react';
import { ApiError, errorMessage, storeApi } from '@/lib/store/client';
import { useAuth } from '@/lib/store/auth-context';
import { emailRepliesReach } from '@/lib/store/return-rules';
import { LIMITS } from '@/lib/store/limits';
import { isNewOrderNeededMessage } from '@/lib/store/errors';
import { useOrder } from '@/lib/store/use-order';
import { usePayment } from '@/lib/store/use-payment';
import { outcomeNotice, type OutcomeNotice } from '@/lib/store/payment-flow';
import { confirmationState, refundLine, supportsLifecycle } from '@/lib/store/order-state';
import { formatDateTime } from '@/lib/format';
import OrderStatusPill from '@/components/store/OrderStatusPill';
import {
  AddressCard,
  OrderItems,
  OrderTotals,
  ShipmentCard,
} from '@/components/store/order/OrderBody';
import OrderTimeline from '@/components/store/order/OrderTimeline';
import BuyAgain from '@/components/store/order/BuyAgain';
import DocumentsCard from '@/components/store/order/DocumentsCard';
import RateDelivery from '@/components/store/order/RateDelivery';
import ReturnsCard from '@/components/store/order/ReturnsCard';
import ConfirmDialog from '@/components/store/ui/ConfirmDialog';
import { ErrorPanel, LoadingBlock, Notice } from '@/components/store/ui/Notice';
import BackLink from '@/components/store/ui/BackLink';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD,
  FIELD,
  LABEL,
  PAGE,
  SPLIT,
} from '@/components/store/ui/styles';
import { nameOf } from '@/components/market/data';
import { rupees } from '@/components/market/money';
import type { DeliveryFeedback } from '@/lib/store/types';

type Flash = {
  tone: 'info' | 'warn' | 'error' | 'success';
  text: string;
  /** The next step, when the sentence alone leaves the customer stuck. */
  link?: { href: string; label: string };
};

export default function OrderDetailView({
  code,
  autoPay = false,
  rateLink = false,
  refundTime = '5–7 business days',
}: {
  code: string;
  /** Came from the "pay again" link in an email (?pay=1). */
  autoPay?: boolean;
  /** Came from the "rate your delivery" link in an email (?rate=1). */
  rateLink?: boolean;
  /** How long the bank takes, in staff's words. */
  refundTime?: string;
}) {
  const router = useRouter();
  const { customer } = useAuth();
  const { order, loading, error, staleError, reload, setOrder } = useOrder(code);
  const { busy: paying, payExisting } = usePayment();
  const [flash, setFlash] = useState<Flash | null>(null);
  const [reloading, setReloading] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const rateRef = useRef<HTMLElement>(null);
  const consumed = useRef({ pay: false, rate: false });
  const cancelling = useRef(false); // a second click must not send a second request

  const retry = useCallback(async () => {
    setReloading(true);
    await reload();
    setReloading(false);
  }, [reload]);

  const goToConfirmation = useCallback(
    (hint: boolean) =>
      router.push(`/store/order/${encodeURIComponent(code)}/${hint ? '?paid=1' : ''}`),
    [router, code],
  );

  const payNow = useCallback(async () => {
    setFlash(null);
    try {
      const result = await payExisting(code);
      if (!result) return; // a payment is already open
      const { outcome } = result;
      if (outcome.kind === 'paid') return goToConfirmation(false);
      if (outcome.kind === 'confirming') return goToConfirmation(true);
      const n: OutcomeNotice | null = outcomeNotice(outcome);
      if (n) setFlash({ tone: n.tone, text: n.text });
      await reload();
    } catch (err) {
      // 409 means the order changed since this page loaded (cancelled, paid, out of
      // stock): show the server's sentence and the order as it really is now.
      const text = errorMessage(err, 'We could not start the payment. Please try again.');
      setFlash({
        tone: 'error',
        text,
        // "Place a new order" is only useful with a way to do it.
        link: isNewOrderNeededMessage(text)
          ? { href: '/store/', label: 'Browse the shop' }
          : undefined,
      });
      if (err instanceof ApiError) await reload();
    }
  }, [code, goToConfirmation, payExisting, reload]);

  // Links from emails: ?pay=1 and ?rate=1 act once, then the address is cleaned so a
  // refresh does not repeat them.
  useEffect(() => {
    if (!order) return;
    const clean = () =>
      window.history.replaceState(null, '', `/store/orders/${encodeURIComponent(code)}/`);
    if (autoPay && !consumed.current.pay) {
      consumed.current.pay = true;
      clean();
      const state = confirmationState(order);
      if (order.can_pay) {
        void payNow();
      } else if (state === 'paid') {
        setFlash({ tone: 'success', text: 'This order is already paid. Nothing more to do.' });
      } else if (state === 'confirming') {
        setFlash({
          tone: 'info',
          text: 'Your payment is being confirmed. Please do not pay again.',
        });
      } else {
        setFlash({
          tone: 'warn',
          text: 'This order can no longer be paid. If you still want these items, please place a new order.',
        });
      }
    }
    if (rateLink && !consumed.current.rate) {
      consumed.current.rate = true;
      clean();
      requestAnimationFrame(() => {
        rateRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        rateRef.current?.focus({ preventScroll: true });
      });
    }
  }, [order, autoPay, rateLink, code, payNow]);

  const doCancel = async () => {
    if (cancelling.current) return;
    cancelling.current = true;
    setCancelBusy(true);
    setCancelError(null);
    try {
      const updated = await storeApi.cancelOrder(code, cancelReason.trim() || undefined);
      setOrder(updated);
      setCancelOpen(false);
      setCancelReason('');
      // A paid order shows the standing "cancelling" banner below; only an unpaid one needs this.
      setFlash(
        updated.cancel_requested
          ? null
          : { tone: 'success', text: 'Your order is cancelled. Nothing will be charged.' },
      );
      // Re-read the whole order (returns, feedback) so the page is complete.
      void reload();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // The order moved on (for example it shipped a moment ago).
        setCancelOpen(false);
        setFlash({ tone: 'error', text: err.message });
        await reload();
      } else if (err instanceof ApiError && err.status === 502) {
        // We could not start the refund, or its answer was lost. Either way the order may
        // have moved on, so show it as it is now with the server's sentence above it.
        setCancelOpen(false);
        setFlash({ tone: 'warn', text: err.message });
        await reload();
      } else {
        setCancelError(errorMessage(err, 'We could not cancel the order. Please try again.'));
      }
    } finally {
      cancelling.current = false;
      setCancelBusy(false);
    }
  };

  const onRated = (fb: DeliveryFeedback) => {
    if (order) setOrder({ ...order, feedback: fb });
    setFlash({ tone: 'success', text: 'Thank you for rating your delivery.' });
  };

  if (loading) return <LoadingBlock label="Loading your order" />;
  if (error || !order) {
    return (
      <div className={PAGE}>
        <ErrorPanel
          title={`Order ${code}`}
          message={error ?? 'We could not find this order.'}
          onRetry={() => void retry()}
          retrying={reloading}
        />
        <p className="mt-6 text-center">
          <Link href="/store/orders/" className="font-semibold text-yellow-ink hover:text-ink">
            Back to orders
          </Link>
        </p>
      </div>
    );
  }

  const state = confirmationState(order);
  // The heading says what was bought; the order number sits under it.
  const title =
    order.items.length > 1
      ? `${nameOf(order.items[0]!)} and ${order.items.length - 1} more`
      : order.items[0]
        ? nameOf(order.items[0])
        : 'Your order';
  const refund = refundLine(order, rupees);
  const unpaid = state === 'awaiting_payment' || state === 'failed' || state === 'expired';
  const paidOrder = !unpaid && order.payment_status !== 'created';
  // The older server has no invoices and no support requests: do not promise either.
  const lifecycle = supportsLifecycle(order);

  return (
    <div className={PAGE}>
      <BackLink href="/store/orders/">All orders</BackLink>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="break-words text-head">{title}</h1>
        <OrderStatusPill status={order.status} order={order} />
      </div>
      <p className="mt-4 text-copy text-ink">
        Order <span className="break-all font-semibold">{order.code}</span>, placed{' '}
        {formatDateTime(order.created_at)}
      </p>
      {!unpaid && !order.is_replacement && (
        <div className="mt-4">
          <BuyAgain order={order} />
        </div>
      )}

      <div className="mt-6 space-y-3" aria-live="polite">
        {flash && (
          <Notice tone={flash.tone}>
            <p>{flash.text}</p>
            {flash.link && (
              <Link href={flash.link.href} className="mt-1 inline-block font-semibold underline">
                {flash.link.label}
              </Link>
            )}
          </Notice>
        )}
        {staleError && (
          <Notice tone="warn">
            We could not refresh this order ({staleError}). What you see may be slightly out of
            date.{' '}
            <button type="button" onClick={() => void retry()} className="font-semibold underline">
              Refresh
            </button>
          </Notice>
        )}
        {order.cancel_requested && (
          <Notice tone="info">
            We are cancelling this order and refunding{' '}
            {rupees(order.refund_pending_paise || order.total_paise)} to your original payment
            method. It shows as cancelled once the bank confirms the refund, usually within{' '}
            {refundTime}.
          </Notice>
        )}
        {state === 'confirming' && !order.cancel_requested && (
          <Notice tone="info">
            We are confirming your payment with the bank. Please do not pay again. This page does
            not refresh by itself.{' '}
            <button type="button" onClick={() => void retry()} className="font-semibold underline">
              Check now
            </button>
          </Notice>
        )}
        {refund && !order.cancel_requested && <Notice tone="info">{refund}</Notice>}
      </div>

      {order.can_pay && unpaid && (
        <div className="mt-6 flex flex-col gap-3 rounded-card bg-market-wheat p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-lead font-semibold text-ink">
              {order.payment_status === 'failed'
                ? 'Your last payment did not go through'
                : state === 'expired'
                  ? 'This order timed out before it was paid'
                  : 'This order is waiting for payment'}
            </p>
            <p className="mt-1 text-copy text-ink">
              {state === 'expired'
                ? 'You can still pay for it if the items are in stock.'
                : 'Paying again uses the same order, so you will not be charged twice.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void payNow()}
            disabled={paying}
            className={`${BTN_PRIMARY} shrink-0`}
          >
            {paying && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Pay {rupees(order.total_paise)}
          </button>
        </div>
      )}

      <div className={`mt-8 ${SPLIT}`}>
        <div className="min-w-0 space-y-6">
          <OrderTimeline order={order} />
          <ShipmentCard order={order} />
          <OrderItems order={order} />
          <RateDelivery
            ref={rateRef}
            order={order}
            highlight={rateLink}
            onRated={onRated}
            onConflict={() => void reload()}
          />
          <ReturnsCard order={order} />
        </div>

        <aside className="min-w-0 space-y-6">
          <OrderTotals order={order} />
          <AddressCard order={order} />
          {lifecycle && (paidOrder || order.has_invoice) ? <DocumentsCard order={order} /> : null}

          <div className={CARD}>
            <h2 className="text-title">Need help?</h2>
            <p className="mt-3 text-copy text-ink">
              {lifecycle
                ? emailRepliesReach(customer)
                  ? 'Ask us about this order and we will reply by email and here.'
                  : 'Ask us about this order and we will reply here. Verify your email on your account page to get replies by email too.'
                : 'Ask us about this order and we will reply by email.'}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={
                  lifecycle
                    ? `/store/support/new/?order=${encodeURIComponent(order.code)}`
                    : '/contact/'
                }
                className={BTN_SECONDARY}
              >
                <LifeBuoy className="h-4 w-4" aria-hidden="true" /> Contact support
              </Link>
              {order.can_cancel && (
                <button
                  type="button"
                  onClick={() => {
                    setCancelError(null);
                    setCancelOpen(true);
                  }}
                  className="inline-flex items-center justify-center rounded-full border border-red-700/30 px-5 py-1.5 text-note font-semibold text-red-700 transition hover:bg-red-50"
                >
                  Cancel order
                </button>
              )}
            </div>
            {order.is_replacement && (
              <p className="mt-4 text-note text-ink-muted">
                This is a free replacement order, so it cannot be cancelled here.
              </p>
            )}
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel this order?"
        confirmLabel="Yes, cancel order"
        cancelLabel="Keep my order"
        danger
        busy={cancelBusy}
        error={cancelError}
        onConfirm={() => void doCancel()}
        onClose={() => setCancelOpen(false)}
      >
        {unpaid ? (
          <p>
            This order has not been paid, so nothing will be charged. The items go back into stock.
          </p>
        ) : (
          <p>
            We will refund {rupees(order.total_paise)} to your original payment method. It usually
            reaches your account in {refundTime}, and the order shows as cancelled once the
            bank confirms the refund. This cannot be undone.
          </p>
        )}
        <div>
          <label htmlFor="cancel-reason" className={LABEL}>
            Reason <span className="font-normal text-ink-muted">(optional)</span>
          </label>
          <textarea
            id="cancel-reason"
            rows={2}
            maxLength={LIMITS.cancelReason}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            className={`${FIELD} resize-none`}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
