import type { Metadata } from 'next';
import { Suspense } from 'react';
import ConfirmEmailChangeView from '@/components/store/auth/ConfirmEmailChangeView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Confirm new email',
  robots: { index: false, follow: false },
};

export default function ConfirmEmailChangePage() {
  return (
    <Suspense fallback={null}>
      <ConfirmEmailChangeView />
    </Suspense>
  );
}
