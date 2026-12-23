import type { Metadata } from 'next';
import RequireCustomer from '@/components/store/RequireCustomer';
import ReturnsListView from '@/components/store/returns/ReturnsListView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Returns and replacements',
  robots: { index: false, follow: false },
};

export default function ReturnsPage() {
  return (
    <RequireCustomer>
      <ReturnsListView />
    </RequireCustomer>
  );
}
