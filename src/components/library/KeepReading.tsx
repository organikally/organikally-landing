import SeeAll from '@/components/market/SeeAll';
import { releasedPages, scoreAgainst } from '@/lib/library';
import { getTopic } from '@/lib/library/topics';
import PageList from './PageList';

/** Library links for product and journal pages. Renders nothing until pages are live. */
export default function KeepReading({ topic, about }: { topic: string; about: string }) {
  const t = getTopic(topic);
  const pages = scoreAgainst(about, releasedPages(topic), 6);
  if (!t || !pages.length) return null;
  return (
    <div>
      <PageList title={`More on ${t.name.toLowerCase()}`} pages={pages} />
      <div className="mt-8">
        <SeeAll href={`/topics/${t.slug}/`} label={`All ${t.name.toLowerCase()} guides`} />
      </div>
    </div>
  );
}
