'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, Loader2, AlertCircle, RotateCw } from 'lucide-react';
import { ApiError, errorMessage } from '@/lib/store/client';
import { useOrder } from '@/lib/store/use-order';
import { usePayment } from '@/lib/store/use-payment';
import { outcomeNotice, type OutcomeNotice } from '@/lib/store/payment-flow';
import { confirmationState, pollDelayMs, shouldKeepPolling } from '@/lib/store/order-state';
import { formatPaise } from '@/lib/format';
import OrderBody from './OrderBody';
import { ErrorPanel, LoadingBlock, Notice } from '@/components/store/ui/Notice';
import { BTN_PRIMARY, BTN_SECONDARY, PAGE } from '@/components/store/ui/styles';

// The page after the payment window. The server is the source of truth: this page
// never decides "paid" or "failed" itself, it reads the order and keeps asking while the
// answer is "still confirming". `paidHint` says the customer just paid, so an order that
// still reads unpaid means "the server has not caught up", not "abandoned".
export default function OrderConfirmationView({ code, paidHint }: { code: string; paidHint: boolean }) {
  const { order, loading, error, staleError, reload } = useOrder(code);
  const { busy, payExisting } = usePayment();
  const [hint, setHint] = useState(paidHint);
  const [attempt, setAttempt] = useState(0);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<OutcomeNotice | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const state = order ? confirmationState(order, hint) : null;
  const polling = state ? shouldKeepPolling(state) : false;
  const delay = pollDelayMs(attempt);
  const gaveUp = polling && delay === null;

  // Keep asking while the server says "confirming"; stop after about two minutes.
  useEffect(() => {
    if (!polling || delay === null) return;
    timer.current = setTimeout(async () => {
      await reload();
      setAttempt((n) => n + 1);
    }, delay);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [polling, delay, attempt, reload]);

  const checkAgain = useCallback(async () => {
    setChecking(true);
    await reload();
    setAttempt(0);
    setChecking(false);
  }, [reload]);

  const payNow = async () => {
    setActionError(null);
    setNotice(null);
    try {
      const result = await payExisting(code);
      if (!result) return;
      const { outcome } = result;
      if (outcome.kind === 'paid' || outcome.kind === 'confirming') {
        setHint(true);
        setAttempt(0);
        await reload();
        if (outcome.kind === 'confirming') setNotice(outcomeNotice(outcome));
      } else {
        setNotice(outcomeNotice(outcome));
        await reload();
      }
    } catch (err) {
      // 409: the order changed (cancelled, already paid, out of stock). Show the real state.
      setActionError(errorMessage(err, 'We could not start the payment. Please try again.'));
      if (err instanceof ApiError) await reload();
    }
  };

  if (loading) return <LoadingBlock label="Loading your order" />;
  if (error || !order || !state) {
    return (
      <div className={PAGE}>
        <ErrorPanel
          title={`Order ${code}`}
          message={error ?? 'We could not find this order.'}
          onRetry={() => void reload()}
        />
        <p className="mt-6 text-center">
          <Link href="/store/orders/" className="font-semibold text-yellow-ink hover:text-ink">
            View your orders
          </Link>
        </p>
      </div>
    );
  }

  const head = headline(state, order.total_paise);
  const canPayNow = !!order.can_pay && (state === 'awaiting_payment' || state === 'failed' || state === 'expired');

  return (
    <div className={PAGE}>
      <div className="rounded-card border border-line bg-surface p-6 text-center md:p-10">
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
            state === 'paid'
              ? 'bg-[#1B5E20]/12 text-[#1B5E20]'
              : state === 'failed' || state === 'cancelled' || state === 'refunded'
                ? 'bg-ink/8 text-ink-muted'
                : 'bg-yellow/15 text-yellow-ink'
          }`}
        >
          {state === 'paid' ? (
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          ) : state === 'failed' ? (
            <AlertCircle className="h-7 w-7" aria-hidden="true" />
          ) : polling && !gaveUp ? (
            <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
          ) : (
            <Clock className="h-7 w-7" aria-hidden="true" />
          )}
        </div>
        <h1 className="t-title mt-5 font-semibold text-ink" aria-live="polite">
          {head.title}
        </h1>
        <p className="mx-auto mt-2 max-w-xl break-words text-ink-muted">{head.body(order.code)}</p>

        {gaveUp && (
          <div className="mx-auto mt-5 max-w-xl text-left">
            <Notice tone="warn">
              This is taking longer than usual. If money has left your account, please do not pay
              again: we will update this order as soon as the bank confirms. You can check again
              below or{' '}
              <Link
                href={`/store/support/new/?order=${encodeURIComponent(order.code)}`}
                className="font-semibold underline"
              >
                ask us for help
              </Link>
              .
            </Notice>
          </div>
        )}

        {(notice || actionError || staleError) && (
          <div className="mx-auto mt-5 max-w-xl space-y-3 text-left">
            {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
            {actionError && <Notice tone="error">{actionError}</Notice>}
            {staleError && !actionError && (
              <Notice tone="warn">
                We could not refresh just now ({staleError}). The details below may be a little out
                of date.
              </Notice>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {canPayNow && (
            <button type="button" onClick={payNow} disabled={busy} className={BTN_PRIMARY}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {state === 'failed' ? 'Try payment again' : 'Pay now'}
              {order.total_paise > 0 ? ` · ${formatPaise(order.total_paise)}` : ''}
            </button>
          )}
          {(polling || gaveUp) && (
            <button type="button" onClick={checkAgain} disabled={checking} className={BTN_SECONDARY}>
              {checking ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <RotateCw className="h-4 w-4" aria-hidden="true" />
              )}
              Check again
            </button>
          )}
        </div>
      </div>

      <div className="mt-10">
        <OrderBody order={order} />
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href={`/store/orders/${encodeURIComponent(order.code)}/`}
          className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-paper transition hover:bg-ink/90"
        >
          Track this order
        </Link>
        <Link href="/store/orders/" className={BTN_SECONDARY}>
          All orders
        </Link>
        <Link href="/store/" className={BTN_SECONDARY}>
          Continue shopping
        </Link>
      </div>
    </div>
  );
}

function headline(
  state: NonNullable<ReturnType<typeof confirmationState>>,
  totalPaise: number,
): { title: string; body: (code: string) => string } {
  switch (state) {
    case 'paid':
      return {
        title: 'Thank you for your order!',
        body: (c) =>
          totalPaise === 0
            ? `Order ${c} is confirmed. There was nothing to pay.`
            : `Order ${c} is confirmed. You can follow it from your orders page.`,
      };
    case 'confirming':
      return {
        title: 'We\u2019re confirming your payment',
        body: (c) =>
          `Order ${c} is saved. We are waiting for your bank to confirm the payment. This page updates by itself.`,
      };
    case 'failed':
      return {
        title: 'Your payment did not go through',
        body: (c) => `Order ${c} is saved and nothing has been charged for it. You can try again.`,
      };
    case 'expired':
      return {
        title: 'This order timed out',
        body: (c) => `Order ${c} was not paid in time. You can still pay for it if the items are in stock.`,
      };
    case 'awaiting_payment':
      return {
        title: 'Payment not completed',
        body: (c) => `Order ${c} is saved and waiting for payment.`,
      };
    case 'cancelling':
      return {
        title: 'Cancelling your order',
        body: (c) =>
          `We are refunding order ${c} to your original payment method. It shows as cancelled once the bank confirms.`,
      };
    case 'other':
      return {
        title: 'Your order',
        body: (c) => `Order ${c} is saved. The details are below, and you can follow it from your orders page.`,
      };
    case 'cancelled':
      return { title: 'Order cancelled', body: (c) => `Order ${c} was cancelled.` };
    case 'refunded':
      return { title: 'Order refunded', body: (c) => `Order ${c} has been refunded.` };
  }
}
