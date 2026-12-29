'use client';

import { createContext, useContext } from 'react';

type Club = {
  /** A payment is being confirmed, or we could not find out: nothing may offer another one. */
  pending: boolean;
  ended: boolean;
  signedIn: boolean;
  /** A purchase is running, whichever button started it. */
  busy: boolean;
  /** Buy or renew. Resolves to the sentence to show at the button, or null. */
  buy: (planId?: string) => Promise<string | null>;
};

export const ClubContext = createContext<Club>({
  pending: false,
  ended: false,
  signedIn: false,
  busy: false,
  buy: async () => null,
});
/** Shared by the Club page's parts. ClubGate fills it in. */
export const useClub = () => useContext(ClubContext);
