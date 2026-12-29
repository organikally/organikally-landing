import type { Metadata } from 'next';
import UnsubscribeMarketingView from '@/components/store/UnsubscribeMarketingView';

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
  return <UnsubscribeMarketingView token={typeof token === 'string' && token ? token : null} />;
}
