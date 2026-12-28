'use client';

import { useEffect, useState } from 'react';
import { storeApi } from './client';
import type { PincodePlace } from './types';

/** Looks up a full pincode. `onFound` runs once per pincode, to fill in the city and state. */
export function usePincodePlace(
  pincode: string,
  onFound: (place: PincodePlace) => void,
): PincodePlace | null {
  const [found, setFound] = useState<{ pincode: string; place: PincodePlace } | null>(null);
  useEffect(() => {
    if (!/^\d{6}$/.test(pincode)) return;
    let stale = false;
    storeApi
      .serviceability(pincode)
      .then(({ place }) => {
        if (stale || !place) return;
        setFound({ pincode, place });
        onFound(place);
      })
      .catch(() => {
        /* the shopper types the city; the server still checks the address */
      });
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per pincode, not per render
  }, [pincode]);
  return found?.pincode === pincode ? found.place : null;
}
