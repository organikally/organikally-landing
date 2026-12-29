'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/store/auth-context';
import { ApiError, errorMessage } from '@/lib/store/client';
import { clubPaymentNotice } from '@/lib/store/payment-flow';
import { usePayment } from '@/lib/store/use-payment';
import { BTN_PRIMARY } from '@/components/store/ui/styles';
import { useClub } from './club-context';

// Join and renew (MEMBERSHIP_CONTRACT §7). Guests are routed to sign in with a return to this
// page. The payment itself runs through the same code as an order's; what the page then shows
// is decided by ClubGate, from the server's answer. Gone while a payment is being confirmed,
// wherever it stands, so nobody pays twice.

export default function JoinClubButton({
  planId,
  label = 'Join Organikally Club',
  className,
}: {
  planId?: string;
  label?: string;
  className?: string;
}) {
  const { isAuthed, ready } = useAuth();
  const { pending, starting, paid, finished } = useClub();
  const { busy, buyClub } = usePayment();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const join = async () => {
    setError(null);
    if (!ready) return;
    if (!isAuthed) {
      router.push('/store/login/?next=/store/membership/');
      return;
    }
    starting();
    try {
      const outcome = await buyClub(planId, paid);
      if (!outcome) return; // a second press while the first is running
      setError(clubPaymentNotice(outcome));
      finished();
    } catch (err) {
      // The server refused because of an earlier payment. This button may be about to go, so
      // the page shows the sentence.
      if (err instanceof ApiError && err.status === 409) finished(err.message);
      else setError(errorMessage(err, 'Could not start your membership. No payment was taken.'));
    }
  };

  if (pending) return null;
  return (
    <div>
      <button type="button" onClick={join} disabled={busy} className={className ?? BTN_PRIMARY}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {busy ? 'Opening secure checkout' : label}
      </button>
      {error && (
        <p className="mt-3 text-note text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
