'use client';

// The version of the terms the server is on now (from GET /store/policy-values). It is sent
// with the consent tick so the server can refuse a tick given against old text. If the
// number cannot be read (older server, network), nothing is sent and the server records
// its current version.

import { storeApi } from './client';

let cached: Promise<string | null> | null = null;

export function getTermsVersion(): Promise<string | null> {
  if (!cached) {
    cached = storeApi
      .policyValues()
      .then((v) => (typeof v.terms_version === 'string' && v.terms_version ? v.terms_version : null))
      .catch(() => {
        cached = null; // try again on the next ask
        return null;
      });
  }
  return cached;
}

/** The tick-box fields for a request: sent only when the shopper ticked. */
export async function termsFields(accepted: boolean): Promise<{ terms_accepted: boolean; terms_version?: string }> {
  if (!accepted) return { terms_accepted: false };
  const version = await getTermsVersion();
  return version ? { terms_accepted: true, terms_version: version } : { terms_accepted: true };
}
