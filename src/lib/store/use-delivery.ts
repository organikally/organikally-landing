'use client';

import { useEffect, useState } from 'react';
import { storeApi } from './client';

type Terms = { flatPaise: number; freeFromPaise: number | null };

// The delivery terms come from the live store settings, asked once per visit.
let cached: Terms | null | undefined;

export function useDeliveryTerms(): Terms | null {
  const [terms, setTerms] = useState<Terms | null>(cached ?? null);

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

  return terms;
}

/** The delivery charge the cart can expect. Checkout asks the server for the real one. */
export function expectedFee(terms: Terms | null, paidPaise: number, isMember: boolean) {
  if (!terms) return null;
  if (isMember) return 0;
  return terms.freeFromPaise != null && paidPaise >= terms.freeFromPaise ? 0 : terms.flatPaise;
}
