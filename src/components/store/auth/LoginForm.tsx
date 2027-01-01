'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/store/auth-context';
import { ApiError } from '@/lib/store/client';
import { safeNext } from '@/lib/store/safe-next';
import { BTN_PRIMARY, FIELD, LABEL, LINK } from '@/components/store/ui/styles';
import { Notice } from '@/components/store/ui/Notice';
import PasswordInput from '@/components/store/ui/PasswordInput';
import AuthShell from './AuthShell';

export default function LoginForm() {
  const { login, isAuthed, ready } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const toCheckout = next.startsWith('/store/checkout');
  const expired = params.get('expired') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If already signed in, skip the form.
  useEffect(() => {
    if (ready && isAuthed) router.replace(next);
  }, [ready, isAuthed, router, next]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email.trim(), password);
      router.replace(next);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      intro={
        toCheckout
          ? 'Sign in, and you go straight to checkout.'
          : 'Sign in to see your orders and addresses.'
      }
      after={
        <p>
          Cannot sign in and want your data deleted or sent to you?{' '}
          <Link href="/store/privacy-request/" className={LINK}>
            Make a privacy request
          </Link>
        </p>
      }
    >
      {expired && (
        <Notice tone="warn" className="mb-6">
          Your session ended, so please sign in again. You will come back to where you were.
        </Notice>
      )}
      <form onSubmit={submit} className="flex flex-col gap-6">
        <div>
          <label htmlFor="email" className={LABEL}>
            Mobile number or email
          </label>
          <input
            id="email"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={FIELD}
          />
        </div>
        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <label htmlFor="password" className="text-note font-semibold text-ink">
              Password
            </label>
            <Link href="/store/forgot-password/" className={`text-note ${LINK}`}>
              Forgot it?
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && <Notice tone="error">{error}</Notice>}

        <button type="submit" disabled={busy} className={`mt-2 w-full ${BTN_PRIMARY}`}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign in
        </button>
      </form>
      <p className="mt-6 border-t border-line pt-6 text-center text-copy text-ink">
        New to Organikally?{' '}
        <Link href={`/store/signup/?next=${encodeURIComponent(next)}`} className={LINK}>
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
