import type { Metadata } from 'next';
import PublicTrackView from '@/components/store/track/PublicTrackView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Track your order',
  robots: { index: false, follow: false },
  // The link carries a private token: never send it on to other sites.
  referrer: 'no-referrer',
};

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  const t = typeof token === 'string' && token.trim() ? token.trim() : null;
  return <PublicTrackView token={t} />;
}
