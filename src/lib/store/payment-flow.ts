// The payment window, start to finish, as one promise with a plain outcome.
//
// The hard rule: once the window says "payment done", money may have left the
// customer's account. So a lost or failed verify call is NEVER shown as "failed":
// it becomes "confirming", and the order page asks the server for the truth.
//
// Everything outside (loading the script, opening the window, the verify call, waiting)
// is passed in, so the logic runs under node:test with fakes. Types only are imported.
import type { RazorpayBlock } from './types';

export type PaymentOutcome =
  | { kind: 'paid'; orderCode: string }
  | { kind: 'confirming'; orderCode: string }
  | { kind: 'dismissed'; orderCode: string }
  | { kind: 'failed'; orderCode: string; reason: string }
  | { kind: 'unavailable'; message: string };

export type GatewayResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

export type GatewayOpenOptions = {
  block: RazorpayBlock;
  onSuccess: (resp: GatewayResponse) => void;
  onDismiss: () => void;
  onFailed: (reason: string) => void;
};

export type PaymentDeps = {
  load: () => Promise<boolean>;
  /** Opens the window. Returns false when it could not be opened. */
  open: (options: GatewayOpenOptions) => boolean;
  verify: (resp: GatewayResponse) => Promise<{ status: string }>;
  wait: (ms: number) => Promise<void>;
};

const VERIFY_RETRY_DELAYS_MS = [1500, 3000];

export const MSG_UNAVAILABLE =
  'We could not open the secure payment window. Check your connection and try again. Nothing was charged.';
export const DEFAULT_FAILURE = 'The payment did not go through.';

/** Asks the server whether the payment is done; never reports "failed". */
export async function verifyOutcome(
  deps: Pick<PaymentDeps, 'verify' | 'wait'>,
  resp: GatewayResponse,
  orderCode: string,
): Promise<PaymentOutcome> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const res = await deps.verify(resp);
      return res.status === 'paid'
        ? { kind: 'paid', orderCode }
        : { kind: 'confirming', orderCode };
    } catch (err) {
      const status = (err as { status?: number } | null)?.status;
      const uncertain = status === undefined || status === 0 || status === 408 || status >= 500;
      const delay = VERIFY_RETRY_DELAYS_MS[attempt];
      if (!uncertain || delay === undefined) return { kind: 'confirming', orderCode };
      await deps.wait(delay);
    }
  }
}

export async function runPayment(
  deps: PaymentDeps,
  block: RazorpayBlock,
  orderCode: string,
): Promise<PaymentOutcome> {
  let loaded = false;
  try {
    loaded = await deps.load();
  } catch {
    loaded = false;
  }
  if (!loaded) return { kind: 'unavailable', message: MSG_UNAVAILABLE };

  return new Promise<PaymentOutcome>((resolve) => {
    let settled = false;
    let lastFailure: string | null = null;
    // Takes a function so a repeated callback from the window does no work at all.
    const settle = (outcome: () => PaymentOutcome | Promise<PaymentOutcome>) => {
      if (settled) return;
      settled = true;
      void Promise.resolve(outcome()).then(resolve);
    };

    let opened = false;
    try {
      opened = deps.open({
        block,
        onSuccess: (resp) => settle(() => verifyOutcome(deps, resp, orderCode)),
        // The window stays open after a failed attempt so the customer can try another
        // card or method; we only report it once they close the window.
        onFailed: (reason) => {
          lastFailure = reason && reason.trim() ? reason.trim() : DEFAULT_FAILURE;
        },
        onDismiss: () =>
          settle(() =>
            lastFailure
              ? { kind: 'failed', orderCode, reason: lastFailure }
              : { kind: 'dismissed', orderCode },
          ),
      });
    } catch {
      opened = false;
    }
    if (!opened) settle(() => ({ kind: 'unavailable', message: MSG_UNAVAILABLE }));
  });
}

export type OutcomeNotice = { tone: 'info' | 'warn' | 'error'; text: string };

/** What to tell the customer after the window closes (null: nothing to add, it worked). */
export function outcomeNotice(outcome: PaymentOutcome): OutcomeNotice | null {
  switch (outcome.kind) {
    case 'paid':
      return null;
    case 'confirming':
      return {
        tone: 'info',
        text: 'We are confirming your payment. This usually takes less than a minute. Please do not pay again.',
      };
    case 'dismissed':
      return {
        tone: 'info',
        text: 'You closed the payment window. Your order is saved, and you can pay whenever you are ready.',
      };
    case 'failed': {
      const reason = outcome.reason.replace(/\s+$/, '');
      const end = /[.!?]$/.test(reason) ? '' : '.';
      return {
        tone: 'warn',
        text: `${reason}${end} No order is lost: you can try again with the same or another payment method.`,
      };
    }
    case 'unavailable':
      return { tone: 'error', text: outcome.message };
  }
}
