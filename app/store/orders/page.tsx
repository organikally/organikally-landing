import type { Metadata } from 'next';
import RequireCustomer from '@/components/store/RequireCustomer';
import OrdersView from '@/components/store/account/OrdersView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Your orders',
  robots: { index: false, follow: false },
};

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string | string[] }>;
}) {
  const { filter } = await searchParams;
  return (
    <RequireCustomer>
      <OrdersView initialFilter={typeof filter === 'string' ? filter : ''} />
    </RequireCustomer>
  );
}
