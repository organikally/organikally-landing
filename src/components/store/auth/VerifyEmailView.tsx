'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { storeApi, ApiError } from '@/lib/store/client';
import { LoadingBlock } from '@/components/store/ui/Notice';
import { AuthResult } from './AuthShell';

export default function VerifyEmailView() {
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const [state, setState] = useState<'verifying' | 'done' | 'error'>('verifying');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!token) {
      setState('error');
      setMessage('This link is missing its verification token.');
      return;
    }
    storeApi
      .verifyEmail(token)
      .then(() => {
        if (!cancelled) setState('done');
      })
      .catch((e) => {
        if (cancelled) return;
        setState('error');
        setMessage(e instanceof ApiError ? e.message : 'This link is invalid or expired.');
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (state === 'verifying') return <LoadingBlock label="Verifying your email" />;
  if (state === 'done') {
    return (
      <AuthResult
        title="Email verified"
        next={{ href: '/store/account/', label: 'Go to your account' }}
      >
        <p>Thank you. Your email address is confirmed.</p>
      </AuthResult>
    );
  }
  return (
    <AuthResult
      title="We could not verify it"
      good={false}
      next={{ href: '/store/', label: 'Back to the shop' }}
    >
      <p>{message}</p>
    </AuthResult>
  );
}
