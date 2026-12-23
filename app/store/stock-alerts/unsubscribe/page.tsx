import type { Metadata } from 'next';
import UnsubscribeStockAlertView from '@/components/store/UnsubscribeStockAlertView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Unsubscribe',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  return <UnsubscribeStockAlertView token={typeof token === 'string' && token ? token : null} />;
}
