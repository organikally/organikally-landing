import type { ReactNode } from 'react';
import Contents from '@/components/read/Contents';
import { stopsOf } from '@/components/read/Prose';
import { formatDate } from '@/lib/format';
import { supportEmail } from '@/lib/legal';
import { getLegal } from '@/lib/store/api';

export type PolicySection = { heading: string; body: ReactNode };

/** A policy: the short version in big words first, then every section with its contents beside it. */
export default async function PolicyPage({
  title,
  updated,
  intro,
  short = [],
  sections,
}: {
  title: string;
  updated: string; // ISO date
  intro?: string;
  short?: { big: string; small: string }[];
  sections: PolicySection[];
}) {
  const email = supportEmail(await getLegal());
  const stops = stopsOf(sections.map((s) => s.heading));
  return (
    <article>
      <h1 className="text-head">{title}</h1>
      {intro && <p className="mt-4 max-w-2xl text-pretty text-lead text-ink">{intro}</p>}
      <p className="mt-2 text-note text-ink-muted">Last updated {formatDate(updated)}</p>
      {short.length > 0 && (
        <dl
          aria-label="In short"
          className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 rounded-[32px] bg-market-pista p-6 md:p-10 lg:grid-cols-4 lg:rounded-[40px]"
        >
          {short.map((s) => (
            <div key={s.small} className="flex flex-col-reverse justify-end">
              <dt className="mt-1 text-pretty text-copy text-ink">{s.small}</dt>
              <dd className="tnum font-display text-[2rem] leading-10 text-forest md:text-[2.5rem] md:leading-[3rem]">
                {s.big}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-8 grid gap-8 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-16">
        <div className="lg:order-last">
          <div className="lg:sticky lg:top-40">
            <Contents stops={stops} />
          </div>
        </div>
        <div className="space-y-10 rounded-[32px] bg-white p-6 md:p-12 lg:rounded-[40px]">
          {sections.map((s, i) => (
            <section key={s.heading}>
              <h2 id={stops[i]!.id} className="scroll-mt-40 text-title">
                {s.heading}
              </h2>
              <div className="mt-3 max-w-measure space-y-4 text-copy !leading-7 text-ink">{s.body}</div>
            </section>
          ))}
          <p className="text-copy text-ink">
            Questions about this? Write to{' '}
            <a href={`mailto:${email}`} className="font-semibold text-forest underline underline-offset-4">
              {email}
            </a>
          </p>
        </div>
      </div>
    </article>
  );
}
