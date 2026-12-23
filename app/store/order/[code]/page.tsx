import type { Metadata } from 'next';
import RequireCustomer from '@/components/store/RequireCustomer';
import OrderConfirmationView from '@/components/store/order/OrderConfirmationView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Order confirmation',
  robots: { index: false, follow: false },
};

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ paid?: string | string[] }>;
}) {
  const { code } = await params;
  const { paid } = await searchParams;
  return (
    <RequireCustomer>
      <OrderConfirmationView code={code} paidHint={paid === '1'} />
    </RequireCustomer>
  );
}
