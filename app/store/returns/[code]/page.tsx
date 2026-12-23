import type { Metadata } from 'next';
import RequireCustomer from '@/components/store/RequireCustomer';
import ReturnDetailView from '@/components/store/returns/ReturnDetailView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Return request',
  robots: { index: false, follow: false },
};

export default async function ReturnDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ new?: string | string[] }>;
}) {
  const { code } = await params;
  const { new: isNew } = await searchParams;
  return (
    <RequireCustomer>
      <ReturnDetailView code={code} justSent={isNew === '1'} />
    </RequireCustomer>
  );
}
