import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ChecklistBoard from './ChecklistBoard';
import { isChecklistKey, type Checklist } from '@/lib/checklist';

// Private by link: always read fresh, never indexed, not in the sitemap.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Product checklist',
  description: 'Tick each task when it is done.',
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
  openGraph: { title: 'Product checklist · Organikally', description: 'Tick each task when it is done.' },
};

const API_BASE = process.env.API_BASE ?? 'http://localhost:8000/api/v1';

export default async function ChecklistPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isChecklistKey(key)) notFound();
  const res = await fetch(`${API_BASE}/store/checklists/${key}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (res?.status === 404) notFound();
  if (!res?.ok) {
    return (
      <main id="main" className="mx-auto min-h-dvh max-w-container px-5 py-24 md:px-10">
        <h1 className="t-title">The checklist could not be loaded</h1>
        <p className="mt-4 max-w-measure text-ink-muted">
          Your ticks are safe. Wait a minute, then reload this page.
        </p>
      </main>
    );
  }
  return <ChecklistBoard listKey={key} initial={(await res.json()) as Checklist} />;
}
