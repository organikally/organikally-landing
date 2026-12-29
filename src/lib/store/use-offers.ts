'use client';

import { useEffect, useState } from 'react';
import { storeApi } from './client';
import type { PublicOffer } from './types';

// The live offers, asked once per visit. An older server has none: then the list is empty
// and the cart shows nothing extra.
let cached: PublicOffer[] | undefined;

export function useLiveOffers(): PublicOffer[] {
  const [offers, setOffers] = useState<PublicOffer[]>(cached ?? []);
  useEffect(() => {
    if (cached !== undefined) return;
    let alive = true;
    storeApi
      .offers()
      .then((r) => {
        cached = Array.isArray(r.items) ? r.items : [];
        if (alive) setOffers(cached);
      })
      .catch(() => {
        if (alive) setOffers([]);
      });
    return () => {
      alive = false;
    };
  }, []);
  return offers;
}
