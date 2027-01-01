'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { storeApi } from '@/lib/store/client';
import { BTN_PRIMARY, FIELD, LABEL, LINK } from '@/components/store/ui/styles';
import AuthShell, { AuthResult, RESET_STEPS } from './AuthShell';

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      // §5.1: always 200 (no account enumeration), whether or not the account exists.
      await storeApi.forgotPassword(email.trim());
    } catch {
      /* swallow — anti-enumeration */
    } finally {
      setBusy(false);
      setDone(true);
    }
  };

  if (done) {
    return (
      <AuthResult
        title="Check your email"
        art="help-postbox"
        next={{ href: '/store/login/', label: 'Back to sign in' }}
      >
        <p>
          If that account has an email, we&apos;ve sent it a link to reset your password. If it
          has only a mobile number, write to our support team for a new password.
        </p>
      </AuthResult>
    );
  }

  return (
    <AuthShell
      title="Reset your password"
      art="auth-reset"
      points={RESET_STEPS}
      current={0}
      intro="We email you a link to set a new password."
    >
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
        <button type="submit" disabled={busy} className={`mt-2 w-full ${BTN_PRIMARY}`}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Send reset link
        </button>
      </form>
      <p className="mt-6 border-t border-line pt-6 text-center text-copy">
        <Link href="/store/login/" className={LINK}>
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}
