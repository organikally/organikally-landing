import Link from 'next/link';
import { releasedPages, scoreAgainst } from '@/lib/library';
import { getTopic } from '@/lib/library/topics';
import PageList from './PageList';

/** Library links for product and journal pages. Renders nothing until pages are live. */
export default function KeepReading({ topic, about }: { topic: string; about: string }) {
  const t = getTopic(topic);
  const pages = scoreAgainst(about, releasedPages(topic), 8);
  if (!t || !pages.length) return null;
  return (
    <div className="mt-14">
      <PageList title={`More on ${t.name.toLowerCase()}`} pages={pages} />
      <Link href={`/topics/${t.slug}/`} className="mt-4 inline-block font-semibold text-yellow-ink hover:underline">
        All {t.name.toLowerCase()} guides
      </Link>
    </div>
  );
}
