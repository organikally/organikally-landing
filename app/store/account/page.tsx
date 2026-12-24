import type { Metadata } from 'next';
import RequireCustomer from '@/components/store/RequireCustomer';
import AccountView from '@/components/store/account/AccountView';
import { getPolicyNumbers } from '@/lib/store/api';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Your account',
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const { privacyResponseDays } = await getPolicyNumbers();
  return (
    <RequireCustomer>
      <AccountView privacyDays={privacyResponseDays} />
    </RequireCustomer>
  );
}
