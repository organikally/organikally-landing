'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { storeApi, ApiError, TOKEN_KEY, CUSTOMER_KEY } from '@/lib/store/client';
import { useAuth } from '@/lib/store/auth-context';
import { LoadingBlock } from '@/components/store/ui/Notice';
import { AuthResult } from './AuthShell';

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
      setMessage(
        'This link is missing its confirmation code. Please open the link from the email again.',
      );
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

  if (state === 'working') return <LoadingBlock label="Confirming your new email" />;
  if (state === 'done') {
    return (
      <AuthResult title="Email updated" next={{ href: '/store/login/', label: 'Sign in' }}>
        <p>
          Your new email address is confirmed. For your safety every device was signed out, so
          please sign in again with the new address.
        </p>
      </AuthResult>
    );
  }
  return (
    <AuthResult
      title="We could not confirm it"
      good={false}
      next={{ href: '/store/account/', label: 'Go to your account' }}
    >
      <p>{message}</p>
    </AuthResult>
  );
}
