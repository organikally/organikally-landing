'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { storeApi, errorMessage } from '@/lib/store/client';
import { BTN_PRIMARY, choice, FIELD, LINK, LABEL } from '@/components/store/ui/styles';
import AuthShell, { AuthResult } from '@/components/store/auth/AuthShell';
import { Notice } from '@/components/store/ui/Notice';

// For people who cannot sign in. Anyone can type any email, so this only puts a request in
// front of our team: nothing is erased or sent until we have checked who is asking. The
// answer is the same for every email, so it never says whether an account exists.
export default function PrivacyRequestForm({ days }: { days: number }) {
  const [email, setEmail] = useState('');
  const [kind, setKind] = useState<'export' | 'delete'>('export');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await storeApi.privacyRequest({ email: email.trim(), type: kind });
      setDone(res.detail || 'We have your request.');
    } catch (err) {
      setError(errorMessage(err, 'We could not send your request. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <AuthResult
        title="We have your request"
        next={{ href: '/store/', label: 'Back to the shop' }}
      >
        <p>{done}</p>
        <p className="text-copy text-ink-muted">
          We answer within {days} days. Before we send or erase anything, we check that the request
          really comes from you.
        </p>
      </AuthResult>
    );
  }

  return (
    <AuthShell
      title="Privacy request"
      intro={
        <>
          Use this if you cannot sign in. If you can, your{' '}
          <Link href="/store/account/" className={LINK}>
            account page
          </Link>{' '}
          is quicker.
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-6">
        <fieldset>
          <legend className="mb-3 text-note font-semibold text-ink">What would you like?</legend>
          <div className="space-y-2.5">
            {(
              [
                ['export', 'A copy of my data', 'We send you the details we hold about you.'],
                [
                  'delete',
                  'Close my account and erase my details',
                  'Orders and GST invoices are kept as long as tax law requires.',
                ],
              ] as const
            ).map(([value, title, help]) => (
              <label key={value} className={choice(kind === value)}>
                <input
                  type="radio"
                  name="kind"
                  value={value}
                  checked={kind === value}
                  onChange={() => setKind(value)}
                  className="mt-1 h-4 w-4 accent-forest"
                />
                <span className="text-note">
                  <span className="block font-semibold text-ink">{title}</span>
                  <span className="block text-ink-muted">{help}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="pr-email" className={LABEL}>
            The email on the account
          </label>
          <input
            id="pr-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={FIELD}
          />
        </div>

        {error && <Notice tone="error">{error}</Notice>}

        <button type="submit" disabled={busy || !email.trim()} className={`w-full ${BTN_PRIMARY}`}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Send request
        </button>
        <p className="text-note text-ink-muted">
          Your account stays as it is until we have checked who is asking. We answer within {days}{' '}
          days.
        </p>
      </form>
    </AuthShell>
  );
}
