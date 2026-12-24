import type { Metadata } from 'next';
import PrivacyRequestForm from '@/components/store/account/PrivacyRequestForm';
import { getPolicyNumbers } from '@/lib/store/api';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Privacy request',
  description: 'Ask for a copy of your data, or for your account to be closed and erased.',
  robots: { index: false, follow: false },
};

export default async function PrivacyRequestPage() {
  const { privacyResponseDays } = await getPolicyNumbers();
  return <PrivacyRequestForm days={privacyResponseDays} />;
}
