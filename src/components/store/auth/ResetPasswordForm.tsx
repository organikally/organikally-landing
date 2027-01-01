'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { storeApi, ApiError } from '@/lib/store/client';
import { LIMITS } from '@/lib/store/limits';
import { passwordOk } from '@/lib/store/account-rules';
import Link from 'next/link';
import PasswordChecks from './PasswordChecks';
import { BTN_PRIMARY, LABEL, LINK } from '@/components/store/ui/styles';
import { Notice } from '@/components/store/ui/Notice';
import PasswordInput from '@/components/store/ui/PasswordInput';
import AuthShell, { AuthResult, RESET_STEPS } from './AuthShell';

export default function ResetPasswordForm() {
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!passwordOk(pw)) {
      setError('Password must be at least 8 characters and mix upper, lower, number or symbol.');
      return;
    }
    setBusy(true);
    try {
      await storeApi.resetPassword(token, pw);
      setDone(true);
    } catch (err) {
      // The server's own words for a used or old link mention a "token", which means nothing here.
      const old = 'This link has expired or was already used. Ask for a new one below.';
      setError(err instanceof ApiError && !/token/i.test(err.message) ? err.message : old);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <AuthResult title="Password updated" art="help-done" next={{ href: '/store/login/', label: 'Go to sign in' }}>
        <p>You can now sign in with your new password.</p>
      </AuthResult>
    );
  }

  return (
    <AuthShell title="Set a new password" art="auth-reset" points={RESET_STEPS} current={2}>
      {!token && (
        <Notice tone="error" className="mb-6">
          This link is missing its reset code. Please open the link from your email again.
        </Notice>
      )}
      <form onSubmit={submit} className="flex flex-col gap-6">
        <div>
          <label htmlFor="pw" className={LABEL}>
            New password
          </label>
          <PasswordInput
            id="pw"
            autoComplete="new-password"
            required
            maxLength={LIMITS.password}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
          <PasswordChecks password={pw} />
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <button type="submit" disabled={busy || !token} className={`w-full ${BTN_PRIMARY}`}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Update password
        </button>
      </form>
      {(!token || error) && (
        <p className="mt-6 border-t border-line pt-6 text-center text-copy">
          <Link href="/store/forgot-password/" className={LINK}>
            Send me a new link
          </Link>
        </p>
      )}
    </AuthShell>
  );
}
