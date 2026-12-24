import type { Metadata } from 'next';
import { Suspense } from 'react';
import AccountClosedView from '@/components/store/account/AccountClosedView';
import { getPolicyNumbers } from '@/lib/store/api';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Account closing request',
  robots: { index: false, follow: false },
};

export default async function AccountClosedPage() {
  const { privacyResponseDays } = await getPolicyNumbers();
  return (
    <Suspense fallback={null}>
      <AccountClosedView days={privacyResponseDays} />
    </Suspense>
  );
}
