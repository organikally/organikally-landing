import type { Metadata } from 'next';
import RequireCustomer from '@/components/store/RequireCustomer';
import TicketsListView from '@/components/store/support/TicketsListView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Help and support',
  robots: { index: false, follow: false },
};

export default function SupportPage() {
  return (
    <RequireCustomer>
      <TicketsListView />
    </RequireCustomer>
  );
}
