'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Loader2 } from 'lucide-react';
import { errorMessage, storeApi } from '@/lib/store/client';
import { Notice } from '@/components/store/ui/Notice';
import { BTN_PRIMARY } from '@/components/store/ui/styles';

// The unsubscribe link at the bottom of an offers or news email. One click on the page
// confirms it, so an email scanner that opens links cannot unsubscribe anyone by accident.
export default function UnsubscribeMarketingView({ token }: { token: string | null }) {
  const [state, setState] = useState<'ask' | 'busy' | 'done'>('ask');
  const [error, setError] = useState<string | null>(null);

  const go = async () => {
    if (!token || state === 'busy') return;
    setState('busy');
    setError(null);
    try {
      await storeApi.unsubscribeMarketing(token);
      setState('done');
    } catch (e) {
      setError(errorMessage(e, 'We could not unsubscribe you. Please try again.'));
      setState('ask');
    }
  };

  return (
    <div className="mx-auto mb-24 mt-4 w-[calc(100%-2.5rem)] max-w-xl rounded-card bg-white p-6 md:mt-12 md:p-10">
      {state === 'done' ? (
        <>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-market-pista text-forest">
            <Check className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-head">You are unsubscribed</h1>
          <p className="mt-3 text-ink">We will not send you offers or news by email any more. Emails about your orders still reach you.</p>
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
          <p className="mt-3 text-ink">
            Please open the unsubscribe link from the email again.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-head">Stop these emails?</h1>
          <p className="mt-3 text-ink">
            We will stop sending you offers and news. Emails about your orders will still reach you.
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
