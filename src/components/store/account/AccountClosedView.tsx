'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Check } from 'lucide-react';
import { useAuth } from '@/lib/store/auth-context';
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
    <div className="mx-auto max-w-md px-5 py-20 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-yellow/15 text-yellow-ink">
        <Check className="h-6 w-6" />
      </div>
      <h1 className="t-title mt-5 font-semibold text-ink">We have your request</h1>
      <p className="mt-3 text-ink-muted">
        Sign-in is now switched off for your account. Our team will erase your personal details
        {due ? ` by ${formatDate(due.toISOString())}` : ` within ${days} days`}.
      </p>
      <p className="mt-3 text-sm text-ink-faint">
        Orders and GST invoices are kept as long as tax law requires, with the name and address printed on them.
      </p>
      <Link href="/store/" className="mt-6 inline-block font-semibold text-yellow-ink hover:text-ink">
        Back to the shop
      </Link>
    </div>
  );
}
