import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/seo/JsonLd';
import StoryShell from '@/components/story/StoryShell';
import GrievanceForm from '@/components/store/support/GrievanceForm';
import { entityLine, supportEmail } from '@/lib/legal';
import { storeBreadcrumbSchema } from '@/lib/schema';
import { getLegal } from '@/lib/store/api';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Complaints and grievances',
  description:
    'Send Organikally a complaint without signing in, get a complaint number by email, and reach our grievance officer.',
  alternates: { canonical: '/grievance/' },
  // For customers who follow our links, not for search results.
  robots: { index: false, follow: true },
};

const STEPS = [
  { art: 'help-postbox', when: 'At once', what: 'You get a complaint number by email.' },
  { art: 'check-plain', when: 'Within 48 hours', what: 'We reply to you.' },
  { art: 'help-done', when: 'Within one month', what: 'We aim to have it resolved.' },
];

const QUICK = [
  { href: '/store/track/', art: 'help-delivery', label: 'Track a parcel' },
  { href: '/store/orders/', art: 'help-order', label: 'Cancel, return or send photos' },
  { href: '/policies/refunds/', art: 'step-money', label: 'When money comes back' },
];

export default async function GrievancePage() {
  const legal = await getLegal();
  const officer = legal?.grievance_officer;
  const email = officer?.email?.trim() || supportEmail(legal);
  const phone = officer?.phone?.trim();
  const entity = entityLine(legal);

  return (
    <StoryShell>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Complaints and grievances', path: '/grievance/' },
        ])}
      />
      <header className="flex items-center justify-between gap-3 rounded-card bg-market-pista p-5 md:gap-10 md:px-10 md:py-8">
        <div>
          <h1 className="text-[1.75rem] leading-tight md:text-head">Complaints and grievances</h1>
          <p className="mt-2 max-w-xl text-pretty text-copy text-ink md:mt-3 md:text-lead">
            Tell us what went wrong. You do not need an account.
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/media/help/help-team.webp" alt="" width={208} height={208} className="h-24 w-24 shrink-0 md:h-52 md:w-52" />
      </header>

      <ol className="mt-3 grid grid-cols-3 gap-2 md:mt-4 md:gap-4" aria-label="What happens next">
        {STEPS.map((s) => (
          <li key={s.when} className="flex flex-col items-center gap-2 rounded-card bg-white p-3 text-center md:flex-row md:gap-4 md:p-5 md:text-left">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/media/help/${s.art}.webp`} alt="" width={80} height={80} className="h-14 w-14 shrink-0 md:h-20 md:w-20" />
            <span>
              <span className="block text-note font-semibold text-forest-deep md:text-lead">{s.when}</span>
              <span className="block text-[0.8125rem] leading-snug text-ink md:text-copy">{s.what}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
        <section aria-label="Send a complaint">
          <GrievanceForm officerEmail={email} />
        </section>

        <aside className="space-y-6 lg:sticky lg:top-28">
          <section aria-labelledby="officer" className="rounded-card bg-market-haldi p-6 md:p-8">
            <h2 id="officer" className="text-title">
              Grievance officer
            </h2>
            {officer?.name && <p className="mt-4 text-lead font-semibold text-ink">{officer.name}</p>}
            {officer?.designation && <p className="text-copy text-ink">{officer.designation}</p>}
            <a
              href={`mailto:${email}`}
              className="mt-4 block break-words py-1 font-semibold text-ink underline underline-offset-4"
            >
              {email}
            </a>
            {phone && (
              <a
                href={`tel:${phone.replace(/[^+\d]/g, '')}`}
                className="tnum block py-1 font-semibold text-ink underline underline-offset-4"
              >
                {phone}
              </a>
            )}
            {entity && <p className="mt-4 text-note text-ink">{entity}</p>}
          </section>
        </aside>
      </div>

      <section aria-labelledby="faster" className="mt-10">
        <h2 id="faster" className="text-title">
          Faster for orders
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3 md:gap-4">
          {QUICK.map((q) => (
            <li key={q.href}>
              <Link
                href={q.href}
                className="flex h-full items-center gap-4 rounded-card bg-white p-4 transition hover:bg-surface sm:flex-col sm:p-6 sm:text-center"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/media/help/${q.art}.webp`} alt="" width={112} height={112} className="h-16 w-16 shrink-0 sm:h-28 sm:w-28" />
                <span className="text-copy font-semibold text-forest">{q.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </StoryShell>
  );
}
