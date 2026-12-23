import type { Metadata } from 'next';
import RequireCustomer from '@/components/store/RequireCustomer';
import TicketThreadView from '@/components/store/support/TicketThreadView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Support request',
  robots: { index: false, follow: false },
};

// The "reply from our team" emails and pushes link here.
export default async function SupportThreadPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <RequireCustomer>
      <TicketThreadView code={code} />
    </RequireCustomer>
  );
}
