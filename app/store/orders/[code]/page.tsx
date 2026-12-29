import type { Metadata } from 'next';
import RequireCustomer from '@/components/store/RequireCustomer';
import OrderDetailView from '@/components/store/account/OrderDetailView';
import { getStoreContent } from '@/lib/store/api';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Order detail',
  robots: { index: false, follow: false },
};

// ?pay=1 and ?rate=1 are the links in our emails ("Pay again", "Rate your delivery").
export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ pay?: string | string[]; rate?: string | string[] }>;
}) {
  const { code } = await params;
  const { pay, rate } = await searchParams;
  const { delivery } = await getStoreContent();
  return (
    <RequireCustomer>
      <OrderDetailView code={code} autoPay={pay === '1'} rateLink={rate === '1'} refundTime={delivery.refund} />
    </RequireCustomer>
  );
}
