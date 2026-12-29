'use client';

// Opens the payment window for an order that already exists and reports one plain
// outcome. Shared by checkout, the order page, the confirmation page and the Club, so a
// double click, a lost verify call or a failed card behaves the same everywhere.

import { useCallback, useEffect, useRef, useState } from 'react';
import { newIdempotencyKey, storeApi } from './client';
import { loadRazorpay, openRazorpay, THEME_COLOR } from './razorpay';
import { MSG_UNAVAILABLE, runPayment, type PaymentDeps, type PaymentOutcome } from './payment-flow';
import type { RazorpayBlock, StoreOrderView } from './types';

const realDeps: PaymentDeps = {
  load: loadRazorpay,
  open: ({ block, onSuccess, onDismiss, onFailed }) =>
    openRazorpay(
      {
        key: block.key_id,
        amount: block.amount,
        currency: block.currency,
        order_id: block.order_id,
        name: block.name,
        description: block.description,
        prefill: block.prefill,
        theme: { color: THEME_COLOR },
        handler: onSuccess,
        modal: { ondismiss: onDismiss },
      },
      onFailed,
    ),
  verify: (resp) => storeApi.verifyPayment(resp),
  wait: (ms) => new Promise((r) => setTimeout(r, ms)),
};

const clubDeps: PaymentDeps = {
  ...realDeps,
  patient: true,
  verify: async (resp) => {
    const { status } = await storeApi.verifyMembership(resp);
    return { status: status === 'active' ? 'paid' : status };
  },
};

export type PayExistingResult = { outcome: PaymentOutcome; order: StoreOrderView };

export function usePayment() {
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  /** Runs `job` once at a time; a second call while one is running returns null. */
  const exclusive = useCallback(async <T,>(job: () => Promise<T>): Promise<T | null> => {
    if (inFlight.current) return null;
    inFlight.current = true;
    setBusy(true);
    try {
      return await job();
    } finally {
      inFlight.current = false;
      if (mounted.current) setBusy(false);
    }
  }, []);

  /** Open the window for a payment the server has already prepared. */
  const open = useCallback(
    (block: RazorpayBlock, orderCode: string) =>
      exclusive(() => runPayment(realDeps, block, orderCode)),
    [exclusive],
  );

  /**
   * "Pay again" for an order that is waiting for payment. The server reuses the same
   * payment, so this cannot charge twice. Throws ApiError (409 means the order changed:
   * the caller should reload it and show the message).
   */
  const payExisting = useCallback(
    (orderCode: string): Promise<PayExistingResult | null> =>
      exclusive(async () => {
        const res = await storeApi.payOrder(orderCode);
        if (res.status === 'paid' || !res.razorpay) {
          return { outcome: { kind: 'paid', orderCode } as PaymentOutcome, order: res.store_order };
        }
        const outcome = await runPayment(realDeps, res.razorpay, orderCode);
        return { outcome, order: res.store_order };
      }),
    [exclusive],
  );

  /**
   * Buy or renew the Club. `onPaid` runs the moment the window says "paid", before the server
   * has confirmed it. Throws ApiError (409: an earlier payment already did it, or is still
   * being confirmed; its sentence says which).
   */
  const buyClub = useCallback(
    (planId: string | undefined, onPaid: () => void): Promise<PaymentOutcome | null> =>
      exclusive(async () => {
        // First the window: without it the server would start a purchase nobody can pay.
        if (!(await loadRazorpay())) return { kind: 'unavailable', message: MSG_UNAVAILABLE };
        const res = await storeApi.membershipCheckout(
          { plan_id: planId, auto_renew: false },
          newIdempotencyKey(),
        );
        return runPayment({ ...clubDeps, onPaid }, res.razorpay, res.membership.id);
      }),
    [exclusive],
  );

  return { busy, open, payExisting, buyClub };
}
