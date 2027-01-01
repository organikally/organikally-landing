import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import JsonLd from '@/components/seo/JsonLd';
import StoryShell, { StoryTitle } from '@/components/story/StoryShell';
import { entityLine, gstin, supportEmail, supportPhone } from '@/lib/legal';
import { storeBreadcrumbSchema } from '@/lib/schema';
import { getStoreContent, getLegal } from '@/lib/store/api';

export const metadata: Metadata = {
  title: 'Contact us',
  description: 'Reach the Organikally team about orders, products or anything else.',
  alternates: { canonical: '/contact/' },
};

/** Most people who come here have one of these questions, and each has a faster way than email. */
const ANSWERS = [
  { ask: 'Where is my parcel?', way: 'Use the link we email, or your account', href: '/store/track/' },
  { ask: 'Something came broken or wrong', way: 'Open the order and send photos', href: '/store/orders/' },
  { ask: 'I want to cancel or pay again', way: 'Both are on the order page', href: '/store/orders/' },
  { ask: 'When will my money come back?', way: 'Read the refund policy', href: '/policies/refunds/' },
  { ask: 'I have a complaint', way: 'Send it to our grievance officer', href: '/grievance/' },
  { ask: 'Do you deliver to me?', way: 'Check your pincode on any pack', href: '/store/' },
  { ask: 'I want to buy in bulk', way: 'Ask for a wholesale price', href: '/wholesale/' },
];

export default async function ContactPage() {
  const [legal, { links }] = await Promise.all([getLegal(), getStoreContent()]);
  const email = supportEmail(legal);
  const phone = supportPhone(legal);
  const entity = entityLine(legal);
  const gst = gstin(legal);

  return (
    <StoryShell>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Contact us', path: '/contact/' },
        ])}
      />
      <StoryTitle title="Kahiye, kya hua?">Pick what you need. If it is not here, write to us.</StoryTitle>
      <div className="grid items-start gap-6 lg:grid-cols-[7fr_5fr] lg:gap-8">
        <ul className="overflow-hidden rounded-[32px] bg-white p-2 md:p-4 lg:rounded-[40px]">
          {ANSWERS.map((a) => (
            <li key={a.ask}>
              <Link
                href={a.href}
                className="group flex items-center justify-between gap-6 rounded-card px-4 py-4 transition-colors hover:bg-market-pista md:px-6"
              >
                <span>
                  <span className="block text-lead font-semibold !leading-7 text-ink">{a.ask}</span>
                  <span className="mt-1 block text-copy text-ink-muted">{a.way}</span>
                </span>
                <ArrowRight
                  className="h-6 w-6 shrink-0 text-forest transition-transform duration-300 ease-brand group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>

        <section aria-labelledby="write" className="relative overflow-hidden rounded-[32px] bg-market-haldi p-6 md:p-10 lg:rounded-[40px]">
          <h2 id="write" className="text-title md:text-[2rem] md:!leading-10">
            Write to us
          </h2>
          <a
            href={`mailto:${email}`}
            className="mt-4 block break-words text-lead font-semibold text-ink underline underline-offset-4 hover:text-forest"
          >
            {email}
          </a>
          {phone && (
            <a
              href={`tel:${phone.replace(/[^+\d]/g, '')}`}
              className="tnum mt-2 block text-lead font-semibold text-ink underline underline-offset-4 hover:text-forest"
            >
              {phone}
            </a>
          )}
          {links.whatsapp_number && (
            <a
              href={`https://wa.me/${links.whatsapp_number}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 block text-lead font-semibold text-ink underline underline-offset-4 hover:text-forest"
            >
              Message us on WhatsApp
            </a>
          )}
          <p className="mt-4 max-w-[17rem] text-copy text-ink">
            We answer within 2 working days, Monday to Saturday. For an order, add its number.
          </p>
          <p className="mt-4 max-w-[17rem] text-copy text-ink">
            Press, partnerships and everything else:{' '}
            <a href="mailto:hello@organikaly.com" className="font-semibold underline underline-offset-4">
              hello@organikaly.com
            </a>
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/pages/letterbox.webp"
            alt=""
            width={275}
            height={480}
            className="ml-auto mt-4 h-56 w-auto md:absolute md:bottom-6 md:right-8 md:mt-0 md:h-64 lg:static lg:ml-auto lg:mt-6"
          />
        </section>
      </div>

      {entity && (
        <p className="mt-8 text-note text-ink-muted">
          {[entity, gst && `GSTIN ${gst}`].filter(Boolean).join('. ')}
        </p>
      )}
    </StoryShell>
  );
}
