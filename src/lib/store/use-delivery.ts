'use client';

import { useEffect, useState } from 'react';
import { storeApi } from './client';

type Terms = { flatPaise: number; freeFromPaise: number | null };

// The delivery terms come from the live store settings, asked once per visit.
let cached: Terms | null | undefined;
// The terms of the area the shopper's remembered pincode is in (set on the product page),
// or null when that pincode is in no area and the store-wide terms apply.
let areaCached: { pincode: string; terms: Terms | null } | undefined;

const PINCODE_KEY = 'organikaly.pincode';

function rememberedPincode(): string | null {
  try {
    const p = window.localStorage.getItem(PINCODE_KEY);
    return p && /^\d{6}$/.test(p) ? p : null;
  } catch {
    return null;
  }
}

export function useDeliveryTerms(): Terms | null {
  const [terms, setTerms] = useState<Terms | null>(cached ?? null);
  const [area, setArea] = useState<Terms | null>(areaCached?.terms ?? null);

  useEffect(() => {
    if (cached !== undefined) return;
    let alive = true;
    storeApi
      .config()
      .then((cfg) => {
        cached = {
          flatPaise: cfg.flat_fee_paise,
          freeFromPaise: cfg.free_shipping_threshold_paise ?? null,
        };
        if (alive) setTerms(cached);
      })
      .catch(() => {
        // Not known: the pages then say delivery is worked out at checkout.
        if (alive) setTerms(null);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const pin = rememberedPincode();
    if (!pin || areaCached?.pincode === pin) return;
    let alive = true;
    storeApi
      .serviceability(pin)
      .then((r) => {
        const t =
          r.area_name && typeof r.flat_fee_paise === 'number'
            ? { flatPaise: r.flat_fee_paise, freeFromPaise: r.free_shipping_threshold_paise ?? null }
            : null;
        areaCached = { pincode: pin, terms: t };
        if (alive) setArea(t);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  return area ?? terms;
}

/** The delivery charge the cart can expect. Checkout asks the server for the real one. */
export function expectedFee(terms: Terms | null, paidPaise: number, isFree: boolean) {
  if (isFree) return 0;
  if (!terms) return null;
  return terms.freeFromPaise != null && paidPaise >= terms.freeFromPaise ? 0 : terms.flatPaise;
}
