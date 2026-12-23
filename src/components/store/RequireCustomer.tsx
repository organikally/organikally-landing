'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/store/auth-context';
import { loginUrlFor } from '@/lib/store/safe-next';

// Auth gate (STORE_CONTRACT §8): browse + cart are free, but account/orders/checkout
// require a logged-in customer. A guest, or someone whose session just ended, is sent
// to sign in and brought back to exactly this page, query string included
// (an emailed `?pay=1` or `?rate=1` link must survive the sign-in).
export default function RequireCustomer({ children }: { children: ReactNode }) {
  const { isAuthed, ready, sessionExpired } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && !isAuthed) {
      const url = loginUrlFor(window.location.pathname, window.location.search);
      router.replace(sessionExpired ? `${url}&expired=1` : url);
    }
  }, [ready, isAuthed, sessionExpired, router]);

  if (!ready || !isAuthed) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-label="Loading">
        <Loader2 className="h-6 w-6 animate-spin text-ink-faint" />
      </div>
    );
  }
  return <>{children}</>;
}
