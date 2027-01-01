import type { Metadata } from 'next';
import RequireCustomer from '@/components/store/RequireCustomer';
import NewTicketView from '@/components/store/support/NewTicketView';
import { TICKET_CATEGORIES } from '@/lib/store/return-rules';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'New support request',
  robots: { index: false, follow: false },
};

export default async function NewSupportPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string | string[]; category?: string | string[] }>;
}) {
  const { order, category } = await searchParams;
  const preset = typeof order === 'string' && /^[A-Za-z0-9-]{1,40}$/.test(order) ? order : undefined;
  const topic = TICKET_CATEGORIES.find((c) => c.value === category)?.value;
  return (
    <RequireCustomer>
      <NewTicketView presetOrder={preset} presetCategory={topic} />
    </RequireCustomer>
  );
}
