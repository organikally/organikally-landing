'use client';

import { createContext, useContext } from 'react';

type Club = {
  /** A payment is being confirmed: nothing on the page may offer another one. */
  pending: boolean;
  ended: boolean;
  signedIn: boolean;
  /** A new purchase is starting. */
  starting: () => void;
  /** The payment window says the money was paid. */
  paid: () => void;
  /** The purchase is over, one way or another: read the membership again, and show `message`. */
  finished: (message?: string) => void;
};

const nothing = () => undefined;
export const ClubContext = createContext<Club>({
  pending: false,
  ended: false,
  signedIn: false,
  starting: nothing,
  paid: nothing,
  finished: nothing,
});
/** Shared by the Club page's parts. ClubGate fills it in. */
export const useClub = () => useContext(ClubContext);
