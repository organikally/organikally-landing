'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { storeApi, ApiError } from '@/lib/store/client';
import { LIMITS } from '@/lib/store/limits';
import { passwordOk, PASSWORD_HELP } from '@/lib/store/account-rules';
import { BTN_PRIMARY, LABEL } from '@/components/store/ui/styles';
import { Notice } from '@/components/store/ui/Notice';
import PasswordInput from '@/components/store/ui/PasswordInput';
import AuthShell, { AuthResult } from './AuthShell';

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
      setError(err instanceof ApiError ? err.message : 'This reset link is invalid or expired.');
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <AuthResult title="Password updated" next={{ href: '/store/login/', label: 'Go to sign in' }}>
        <p>You can now sign in with your new password.</p>
      </AuthResult>
    );
  }

  return (
    <AuthShell title="Set a new password">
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
          <p className="mt-2 text-note text-ink-muted">{PASSWORD_HELP}</p>
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <button type="submit" disabled={busy || !token} className={`w-full ${BTN_PRIMARY}`}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Update password
        </button>
      </form>
    </AuthShell>
  );
}
