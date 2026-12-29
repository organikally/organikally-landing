import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/seo/JsonLd';
import StoryShell, { StoryTitle } from '@/components/story/StoryShell';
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
  { when: 'At once', what: 'You get a complaint number by email.' },
  { when: 'Within 48 hours', what: 'We reply to you.' },
  { when: 'Within one month', what: 'We aim to have it resolved.' },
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
      <StoryTitle title="Complaints and grievances">
        Tell us what went wrong. You do not need an account.
      </StoryTitle>

      <ol className="grid gap-3 md:grid-cols-3 md:gap-6">
        {STEPS.map((s) => (
          <li key={s.when} className="rounded-card bg-market-pista p-6">
            <p className="text-lead font-semibold text-forest-deep">{s.when}</p>
            <p className="mt-1 text-copy text-ink">{s.what}</p>
          </li>
        ))}
      </ol>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
        <section aria-labelledby="form">
          <h2 id="form" className="mb-4 text-title">
            Send a complaint
          </h2>
          <GrievanceForm officerEmail={email} />
        </section>

        <aside className="space-y-6">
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

          <section aria-labelledby="faster" className="rounded-card bg-white p-6 md:p-8">
            <h2 id="faster" className="text-lead font-semibold">
              Faster for orders
            </h2>
            <ul className="mt-2 text-copy">
              {[
                ['/store/track/', 'Track a parcel'],
                ['/store/orders/', 'Cancel, return or send photos'],
                ['/policies/refunds/', 'When money comes back'],
              ].map(([href = '/', label]) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="inline-block py-2 font-semibold text-forest underline underline-offset-4"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </StoryShell>
  );
}
