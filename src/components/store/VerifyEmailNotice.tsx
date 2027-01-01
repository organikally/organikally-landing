'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/store/auth-context';
import { storeApi, errorMessage } from '@/lib/store/client';
import { Notice } from '@/components/store/ui/Notice';

// Email verification is optional: nothing here blocks paying. It matters because return and
// support replies are emailed only to a verified address; until then they show on the site.
export default function VerifyEmailNotice({
  className = '',
  forOrder = false,
}: {
  className?: string;
  /** On the thank-you page: a mistyped address would lose every message about the order. */
  forOrder?: boolean;
}) {
  const { customer } = useAuth();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  // An account made with a mobile number alone has no email to verify.
  if (!customer?.email || customer.email_verified) return null;

  const send = async () => {
    if (busy) return;
    setBusy(true);
    setNote(null);
    try {
      await storeApi.requestEmailVerification();
      setNote({
        tone: 'success',
        text: `We sent a link to ${customer.email}. Open it to verify your email.`,
      });
    } catch (err) {
      setNote({
        tone: 'error',
        text: errorMessage(err, 'We could not send the email. Please try again.'),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Notice tone="warn" className={className}>
      {forOrder ? (
        <p>
          We send updates about this order to{' '}
          <strong className="break-all">{customer.email}</strong>. Is that right? If not,{' '}
          <Link href="/store/account/#sign-in-details" className="font-semibold underline">
            change your email
          </Link>
          .
        </p>
      ) : (
        <p>
          Verify your email to get replies about returns and support by email. You can still pay
          without it. Until it is verified, we answer on the site only.
        </p>
      )}
      {note ? (
        <p className={`mt-2 ${note.tone === 'error' ? 'text-red-700' : ''}`}>{note.text}</p>
      ) : null}
      <button
        type="button"
        onClick={() => void send()}
        disabled={busy}
        className="mt-2 inline-flex items-center gap-2 font-semibold underline disabled:opacity-60"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        Send me a verification email
      </button>
    </Notice>
  );
}
