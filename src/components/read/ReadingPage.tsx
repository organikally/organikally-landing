import type { ReactNode } from 'react';
import Link from 'next/link';
import StoryShell from '@/components/story/StoryShell';
import Contents from './Contents';
import type { Stop } from './Prose';

/**
 * A long read: the answer beside its picture first, then the text with its contents alongside.
 * `after` runs the full width again, for packs and what to read next.
 */
export default function ReadingPage({
  crumbs,
  title,
  meta,
  lead,
  picture,
  stops,
  children,
  after,
}: {
  crumbs: { href: string; label: string }[];
  title: string;
  meta: ReactNode;
  lead: ReactNode;
  picture: ReactNode;
  stops: Stop[];
  children: ReactNode;
  after?: ReactNode;
}) {
  return (
    <StoryShell>
      <article>
        <header className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[7fr_5fr] lg:gap-12">
          <div>
            <nav aria-label="Breadcrumb" className="text-copy">
              {crumbs.map((c, i) => (
                <span key={c.href}>
                  {i > 0 && (
                    <span aria-hidden="true" className="px-2 text-ink-muted">
                      /
                    </span>
                  )}
                  <Link href={c.href} className="inline-block py-2 font-semibold text-forest underline-offset-4 hover:underline">
                    {c.label}
                  </Link>
                </span>
              ))}
            </nav>
            <h1 className="mt-2 text-[clamp(2.25rem,1.4rem+2.2vw,3.25rem)] !leading-[1.1]">{title}</h1>
            <div className="mt-6 text-pretty text-lead text-ink">{lead}</div>
            <p className="tnum mt-4 text-note text-ink-muted">{meta}</p>
          </div>
          {picture}
        </header>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-16">
          <div className="lg:order-last">
            <div className="lg:sticky lg:top-40">
              <Contents stops={stops} />
            </div>
          </div>
          <div className="min-w-0 max-w-[46rem]">{children}</div>
        </div>
      </article>
      {after}
    </StoryShell>
  );
}

/** Where the facts came from, and the plain health note. */
export function SourceNote({ sources }: { sources: { url: string; label: string }[] }) {
  return (
    <section className="mt-12 text-note text-ink-muted">
      {sources.length > 0 && (
        <>
          <h2 className="font-sans text-copy font-semibold !text-ink">Sources</h2>
          <ul className="mt-2">
            {sources.map((s) => (
              <li key={s.url}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block py-1 underline underline-offset-2 hover:text-ink"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-4">
        General information about food and kitchen practice, not medical advice. For a health
        concern, ask a doctor or a registered dietitian.
      </p>
    </section>
  );
}
