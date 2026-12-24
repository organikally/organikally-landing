'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Loader2, Check, AlertCircle } from 'lucide-react';
import { storeApi, ApiError, TOKEN_KEY, CUSTOMER_KEY } from '@/lib/store/client';
import { useAuth } from '@/lib/store/auth-context';

// The page behind the link emailed to a NEW address. Opening it switches the account's email
// and ends every session (the email is the sign-in), so the shopper signs in again.
export default function ConfirmEmailChangeView() {
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const { endSessionLocally } = useAuth();
  const [state, setState] = useState<'working' | 'done' | 'error'>('working');
  const [message, setMessage] = useState('');
  const started = useRef(false);

  useEffect(() => {
    // A link may be used once; React strict mode runs effects twice in development.
    if (started.current) return;
    started.current = true;
    if (!token) {
      setState('error');
      setMessage('This link is missing its confirmation code. Please open the link from the email again.');
      return;
    }
    storeApi
      .confirmEmailChange(token)
      .then(() => {
        // The server ended every session: forget this device's too.
        try {
          window.localStorage.removeItem(TOKEN_KEY);
          window.localStorage.removeItem(CUSTOMER_KEY);
        } catch {
          /* ignore */
        }
        endSessionLocally();
        setState('done');
      })
      .catch((e) => {
        setState('error');
        setMessage(
          e instanceof ApiError
            ? e.status === 400
              ? 'This link is not valid any more. It may have been used already, or it expired after 24 hours. Ask for the change again from your account page.'
              : e.message
            : 'We could not confirm the change. Please try again.',
        );
      });
  }, [token, endSessionLocally]);

  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      {state === 'working' && (
        <div role="status" aria-label="Confirming">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-ink-faint" />
          <p className="mt-4 text-ink-muted">Confirming your new email…</p>
        </div>
      )}
      {state === 'done' && (
        <>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#1B5E20]/12 text-[#1B5E20]">
            <Check className="h-6 w-6" />
          </div>
          <h1 className="t-title mt-5 font-semibold text-ink">Email updated</h1>
          <p className="mt-3 text-ink-muted">
            Your new email address is confirmed. For your safety every device was signed out, so please sign in again with the new address.
          </p>
          <Link href="/store/login/" className="mt-6 inline-block font-semibold text-yellow-ink hover:text-ink">
            Sign in
          </Link>
        </>
      )}
      {state === 'error' && (
        <>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-700">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="t-title mt-5 font-semibold text-ink">Could not confirm</h1>
          <p className="mt-3 text-ink-muted">{message}</p>
          <Link href="/store/account/" className="mt-6 inline-block font-semibold text-yellow-ink hover:text-ink">
            Go to your account
          </Link>
        </>
      )}
    </div>
  );
}
