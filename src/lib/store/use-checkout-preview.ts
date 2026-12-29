'use client';

// The checkout page's price, straight from the server. Every time the cart, coupon or the
// coins the shopper wants change, the page asks POST /store/checkout/preview and shows what
// it answers, so the total on screen is the total that will be charged. A late answer to an
// earlier question is dropped, never shown.

import { useEffect, useRef, useState } from 'react';
import { ApiError, storeApi } from './client';
import { previewUnsupported } from './coins';
import type { CheckoutPreview } from './types';

export type PreviewState =
  | { kind: 'off' } // not asked yet (no cart, or not signed in)
  | { kind: 'loading'; last: CheckoutPreview | null }
  | { kind: 'ready'; preview: CheckoutPreview }
  | { kind: 'unsupported' } // the older server: show the cart's own totals instead
  | { kind: 'error'; message: string; last: CheckoutPreview | null };

export function useCheckoutPreview(input: {
  enabled: boolean;
  coins: number;
  couponCode: string | null;
  /** The delivery pincode when a full one is known, so the fee follows its area. */
  pincode?: string | null;
  /** Changes whenever the cart changes (lines and quantities), to ask again. */
  cartKey: string;
  /** Bump to ask again by hand (after a refusal, or the Try again button). */
  retry: number;
}): PreviewState {
  const { enabled, coins, couponCode, cartKey, retry } = input;
  const pincode = input.pincode && /^\d{6}$/.test(input.pincode) ? input.pincode : null;
  const [state, setState] = useState<PreviewState>({ kind: 'off' });
  const last = useRef<CheckoutPreview | null>(null);
  const unsupported = useRef(false);

  useEffect(() => {
    if (!enabled || unsupported.current) {
      if (unsupported.current) setState({ kind: 'unsupported' });
      return;
    }
    const controller = new AbortController();
    let current = true;
    setState({ kind: 'loading', last: last.current });
    // A short pause, so typing a coin amount does not ask once per keystroke.
    const timer = setTimeout(() => {
      storeApi
        .checkoutPreview(
          {
            redeem_coins: coins,
            coupon_code: couponCode ?? undefined,
            ...(pincode ? { pincode } : {}),
          },
          controller.signal,
        )
        .then((p) => {
          if (!current) return;
          last.current = p;
          setState({ kind: 'ready', preview: p });
        })
        .catch((err) => {
          if (!current) return;
          if (err instanceof ApiError && previewUnsupported(err.status)) {
            unsupported.current = true;
            setState({ kind: 'unsupported' });
            return;
          }
          setState({
            kind: 'error',
            message: err instanceof ApiError ? err.message : 'We could not check the final amount.',
            last: last.current,
          });
        });
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, coins, couponCode, pincode, cartKey, retry]);

  return state;
}
