'use client';

// Razorpay Standard Checkout client integration (STORE_CONTRACT §9). The server
// creates the order (amount = total_paise verbatim) and returns key_id + order_id;
// the client only opens checkout.js and forwards the handler result to verify.

const CHECKOUT_JS = 'https://checkout.razorpay.com/v1/checkout.js';

// Brand yellow for the payment window (matches the --yellow token).
export const THEME_COLOR = '#F0B61A';

export type RazorpayResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

export type RazorpayOptions = {
  key: string;
  amount: number; // integer paise, verbatim from the server order
  currency: string;
  order_id: string; // SERVER-created order id
  name: string;
  description?: string;
  image?: string;
  prefill?: { name?: string; email?: string; contact?: string };
  notes?: Record<string, string>;
  theme?: { color?: string };
  handler?: (response: RazorpayResponse) => void;
  modal?: { ondismiss?: () => void };
};

type RazorpayInstance = {
  open: () => void;
  on: (event: string, handler: (response: unknown) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

let loading: Promise<boolean> | null = null;

export function loadRazorpay(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (loading) return loading;

  loading = new Promise<boolean>((resolve) => {
    const finish = (ok: boolean) => {
      // A failed load must not be remembered: the next try starts a fresh download.
      if (!ok) loading = null;
      resolve(ok);
    };
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${CHECKOUT_JS}"]`);
    if (existing) {
      existing.addEventListener('load', () => finish(true));
      existing.addEventListener('error', () => {
        existing.remove();
        finish(false);
      });
      if (window.Razorpay) finish(true);
      return;
    }
    const script = document.createElement('script');
    script.src = CHECKOUT_JS;
    script.async = true;
    script.onload = () => finish(true);
    script.onerror = () => {
      script.remove();
      finish(false);
    };
    document.body.appendChild(script);
  });
  return loading;
}

/**
 * Opens the payment window. `onPaymentFailed` gets the bank's reason when one attempt
 * fails; the window itself stays open so the customer can try another method.
 */
export function openRazorpay(
  options: RazorpayOptions,
  onPaymentFailed?: (reason: string) => void,
): boolean {
  if (typeof window === 'undefined' || !window.Razorpay) return false;
  const rzp = new window.Razorpay(options);
  if (onPaymentFailed) {
    rzp.on('payment.failed', (resp) => {
      const description = (resp as { error?: { description?: unknown } } | null)?.error?.description;
      onPaymentFailed(typeof description === 'string' ? description : '');
    });
  }
  rzp.open();
  return true;
}
