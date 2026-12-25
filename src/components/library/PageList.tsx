import Link from 'next/link';
import { pagePath } from '@/lib/library';
import type { ManifestEntry } from '@/lib/library/types';

export default function PageList({ title, pages }: { title: string; pages: ManifestEntry[] }) {
  if (!pages.length) return null;
  return (
    <section className="mt-14">
      <h2 className="text-2xl font-semibold text-ink">{title}</h2>
      <ul className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {pages.map((p) => (
          <li key={p.slug}>
            <Link href={pagePath(p)} className="leading-relaxed text-ink underline-offset-2 hover:underline">
              {p.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
