'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2, Check } from 'lucide-react';
import { storeApi, errorMessage } from '@/lib/store/client';
import { FIELD, BTN_PRIMARY } from '@/components/store/ui/styles';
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
      <div className="mx-auto max-w-md px-5 py-20 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-yellow/15 text-yellow-ink">
          <Check className="h-6 w-6" />
        </div>
        <h1 className="t-title mt-5 font-semibold text-ink">We have your request</h1>
        <p className="mt-3 text-ink-muted">{done}</p>
        <p className="mt-3 text-sm text-ink-faint">
          We answer within {days} days. Before we send or erase anything, we check that the request really comes from you.
        </p>
        <Link href="/store/" className="mt-6 inline-block font-semibold text-yellow-ink hover:text-ink">
          Back to the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-5 py-16 md:py-24">
      <h1 className="t-title font-semibold text-ink">Privacy request</h1>
      <p className="mt-2 text-ink-muted">
        Use this if you cannot sign in. If you can, do it from your{' '}
        <Link href="/store/account/" className="font-semibold text-yellow-ink hover:text-ink">
          account page
        </Link>
        , which is quicker.
      </p>

      <form onSubmit={submit} className="mt-8 flex flex-col gap-5">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink">What would you like?</legend>
          <div className="space-y-2.5">
            {(
              [
                ['export', 'A copy of my data', 'We send you the details we hold about you.'],
                ['delete', 'Close my account and erase my details', 'Orders and GST invoices are kept as long as tax law requires.'],
              ] as const
            ).map(([value, title, help]) => (
              <label
                key={value}
                className={`flex cursor-pointer items-start gap-3 rounded-card border p-4 transition ${
                  kind === value ? 'border-ink bg-surface' : 'border-line hover:border-ink/30'
                }`}
              >
                <input
                  type="radio"
                  name="kind"
                  value={value}
                  checked={kind === value}
                  onChange={() => setKind(value)}
                  className="mt-1 h-4 w-4 accent-[#1B5E20]"
                />
                <span className="text-sm">
                  <span className="block font-semibold text-ink">{title}</span>
                  <span className="block text-ink-muted">{help}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="pr-email" className="mb-1.5 block text-sm font-medium text-ink">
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

        <button type="submit" disabled={busy || !email.trim()} className={BTN_PRIMARY}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Send request
        </button>
        <p className="text-xs text-ink-faint">
          Your account stays as it is until we have checked who is asking. We answer within {days} days.
        </p>
      </form>
    </div>
  );
}
