import type { Metadata } from 'next';
import RequireCustomer from '@/components/store/RequireCustomer';
import ReturnRequestView from '@/components/store/returns/ReturnRequestView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Return or replace an item',
  robots: { index: false, follow: false },
};

export default async function ReturnRequestPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <RequireCustomer>
      <ReturnRequestView code={code} />
    </RequireCustomer>
  );
}
