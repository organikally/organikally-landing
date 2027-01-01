import type { Metadata } from 'next';
import RequireCustomer from '@/components/store/RequireCustomer';
import ReturnsListView from '@/components/store/returns/ReturnsListView';
import { getPolicyNumbers } from '@/lib/store/api';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Returns and replacements',
  robots: { index: false, follow: false },
};

export default async function ReturnsPage() {
  const { returnWindowHours } = await getPolicyNumbers();
  return (
    <RequireCustomer>
      <ReturnsListView windowHours={returnWindowHours} />
    </RequireCustomer>
  );
}
