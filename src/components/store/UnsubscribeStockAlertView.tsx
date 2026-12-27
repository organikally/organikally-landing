'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Loader2 } from 'lucide-react';
import { errorMessage, storeApi } from '@/lib/store/client';
import { Notice } from '@/components/store/ui/Notice';
import { BTN_PRIMARY } from '@/components/store/ui/styles';

// The "unsubscribe" link at the bottom of a back-in-stock email. One click on the page
// confirms it, so an email scanner that opens links cannot unsubscribe anyone by accident.
export default function UnsubscribeStockAlertView({ token }: { token: string | null }) {
  const [state, setState] = useState<'ask' | 'busy' | 'done'>('ask');
  const [error, setError] = useState<string | null>(null);

  const go = async () => {
    if (!token || state === 'busy') return;
    setState('busy');
    setError(null);
    try {
      await storeApi.unsubscribeStockAlert(token);
      setState('done');
    } catch (e) {
      setError(errorMessage(e, 'We could not unsubscribe you. Please try again.'));
      setState('ask');
    }
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-5 pb-24 pt-8 text-center md:pt-16">
      {state === 'done' ? (
        <>
          <div className="bg-forest/12 mx-auto flex h-12 w-12 items-center justify-center rounded-full text-forest">
            <Check className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-head">You are unsubscribed</h1>
          <p className="mt-3 text-ink">We will not email you about this product again.</p>
          <Link
            href="/store/"
            className="mt-6 inline-block font-semibold text-yellow-ink hover:text-ink"
          >
            Back to the shop
          </Link>
        </>
      ) : !token ? (
        <>
          <h1 className="text-head">This link is incomplete</h1>
          <p className="mt-3 text-ink-muted">
            Please open the unsubscribe link from the email again.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-head">Stop back-in-stock emails?</h1>
          <p className="mt-3 text-ink">
            We will stop telling you when this product is available again.
          </p>
          {error && (
            <Notice tone="error" className="mt-5 text-left">
              {error}
            </Notice>
          )}
          <button
            type="button"
            onClick={() => void go()}
            disabled={state === 'busy'}
            className={`${BTN_PRIMARY} mt-6`}
          >
            {state === 'busy' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Unsubscribe
          </button>
        </>
      )}
    </div>
  );
}
