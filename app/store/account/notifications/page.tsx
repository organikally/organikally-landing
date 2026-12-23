import type { Metadata } from 'next';
import RequireCustomer from '@/components/store/RequireCustomer';
import NotificationPrefsView from '@/components/store/account/NotificationPrefsView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Notification settings',
  robots: { index: false, follow: false },
};

export default function NotificationsPage() {
  return (
    <RequireCustomer>
      <NotificationPrefsView />
    </RequireCustomer>
  );
}
