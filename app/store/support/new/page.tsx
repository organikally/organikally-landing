import type { Metadata } from 'next';
import RequireCustomer from '@/components/store/RequireCustomer';
import NewTicketView from '@/components/store/support/NewTicketView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'New support request',
  robots: { index: false, follow: false },
};

export default async function NewSupportPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string | string[] }>;
}) {
  const { order } = await searchParams;
  const preset = typeof order === 'string' && /^[A-Za-z0-9-]{1,40}$/.test(order) ? order : undefined;
  return (
    <RequireCustomer>
      <NewTicketView presetOrder={preset} />
    </RequireCustomer>
  );
}
