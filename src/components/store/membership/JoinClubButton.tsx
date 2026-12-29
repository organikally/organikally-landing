'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/store/auth-context';
import { BTN_PRIMARY } from '@/components/store/ui/styles';
import { useClub } from './club-context';

// Join and renew (MEMBERSHIP_CONTRACT §7). Guests are routed to sign in with a return to this
// page. ClubGate does the buying, for every button on the page, and decides what the page then
// shows. Gone while a payment is being confirmed, wherever it stands, so nobody pays twice.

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
  const { pending, busy, buy } = useClub();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false); // this button, not another one on the page

  const join = async () => {
    setError(null);
    if (!ready) return;
    if (!isAuthed) {
      router.push('/store/login/?next=/store/membership/');
      return;
    }
    if (busy) return;
    setPressed(true);
    setError(await buy(planId));
    setPressed(false);
  };
  const opening = busy && pressed;

  if (pending) return null;
  return (
    <div>
      <button type="button" onClick={join} disabled={busy} className={className ?? BTN_PRIMARY}>
        {opening && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {opening ? 'Opening secure checkout' : label}
      </button>
      {error && (
        <p className="mt-3 text-note text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
