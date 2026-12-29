'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { storeApi, ApiError } from '@/lib/store/client';
import { endSentence } from '@/lib/store/account-rules';
import { useAuth } from '@/lib/store/auth-context';
import { LoadingBlock } from '@/components/store/ui/Notice';
import { LINK } from '@/components/store/ui/styles';
import VerifyEmailNotice from '@/components/store/VerifyEmailNotice';
import { AuthResult } from './AuthShell';

export default function VerifyEmailView() {
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const { customer, ready, refresh } = useAuth();
  const [state, setState] = useState<'verifying' | 'done' | 'error'>('verifying');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!token) {
      setState('error');
      setMessage('Part of this link is missing.');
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
        setMessage(
          e instanceof ApiError && e.status !== 400
            ? endSentence(e.message)
            : 'This link is too old or has already been used.',
        );
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  // The account pages stop asking for it at once.
  useEffect(() => {
    if (state === 'done') void refresh();
  }, [state, refresh]);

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
      <p>{message} We can send you a fresh one.</p>
      {customer ? (
        <VerifyEmailNotice className="mt-6" />
      ) : (
        ready && (
          <p className="mt-4">
            <Link href="/store/login/?next=%2Fstore%2Faccount%2F" className={LINK}>
              Sign in
            </Link>{' '}
            and press “Send me a verification email”.
          </p>
        )
      )}
    </AuthResult>
  );
}
