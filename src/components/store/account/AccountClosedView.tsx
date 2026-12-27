'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/store/auth-context';
import { AuthResult } from '@/components/store/auth/AuthShell';
import { formatDate } from '@/lib/format';
import { readDueDate } from '@/lib/store/account-rules';

// Shown after a closing request. The server has already ended the session, so this page
// forgets the sign-in on this device (it is not behind the sign-in gate on purpose).
export default function AccountClosedView({ days }: { days: number }) {
  const params = useSearchParams();
  const { endSessionLocally } = useAuth();
  const due = readDueDate(params.get('due'));

  useEffect(() => {
    endSessionLocally();
  }, [endSessionLocally]);

  return (
    <AuthResult title="We have your request" next={{ href: '/store/', label: 'Back to the shop' }}>
      <p>
        Sign-in is now switched off for your account. Our team will erase your personal details
        {due ? ` by ${formatDate(due.toISOString())}` : ` within ${days} days`}.
      </p>
      <p className="text-copy text-ink-muted">
        Orders and GST invoices are kept as long as tax law requires, with the name and address
        printed on them.
      </p>
    </AuthResult>
  );
}
