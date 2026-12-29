import Link from 'next/link';
import { footerNav, site } from '@/lib/site';
import Wordmark from '@/components/ui/Wordmark';
import CookieChoicesLink from '@/components/analytics/CookieChoicesLink';
import { hasTracking } from '@/lib/tracking';
import { getCategories, getLegal, getStoreContent } from '@/lib/store/api';
import { socialLinks } from '@/lib/store/content';
import { menuDepartments } from '@/lib/store/menu';
import { categoryHref } from '@/lib/store/categories';
import { entityLine, gstin, licenceLine, supportEmail, supportPhone } from '@/lib/legal';

const year = 2026;

const policies = [
  { label: 'Shipping', href: '/policies/shipping/' },
  { label: 'Refunds', href: '/policies/refunds/' },
  { label: 'Terms', href: '/policies/terms/' },
  { label: 'Privacy', href: '/policies/privacy/' },
];

export default async function SiteFooter() {
  // Seller details come from the store settings. Anything not filled in there is null,
  // and the footer then keeps its placeholder.
  const [legal, content, live] = await Promise.all([getLegal(), getStoreContent(), getCategories()]);
  const columns = [
    {
      heading: 'Shop',
      // With no answer from the server, Snacks stays out: it may have nothing on sale.
      items: menuDepartments(content.departments, live)
        .filter((d) => !d.hidden && (live.length > 0 || d.key !== 'Snacks'))
        .map((d) => ({ label: d.label, href: categoryHref(d.slug) })),
    },
    { heading: 'Help', items: footerNav.help },
    { heading: 'About', items: footerNav.about },
    { heading: 'More', items: footerNav.more },
  ];
  const social = socialLinks(content.links);
  const entity = entityLine(legal);
  const gst = gstin(legal);
  const email = supportEmail(legal);
  const phone = supportPhone(legal);
  const quiet = 'text-cream/80 transition-colors hover:text-yellow';
  return (
    <footer className="relative z-10 bg-forest-deep text-cream">
      <div className="mx-auto max-w-[1872px] px-4 pb-8 pt-16 md:px-6 md:pt-24">
        <div className="grid gap-x-6 gap-y-12 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <Wordmark light className="h-auto w-64 md:w-80" />
            <p className="mt-6 max-w-sm text-copy text-cream/80">
              Dals, atta, cold-pressed oil, gur and khand for everyday Indian cooking.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
            {columns.map((col) => (
              <nav key={col.heading} aria-label={col.heading}>
                <h2 className="font-sans text-copy font-semibold text-yellow">{col.heading}</h2>
                <ul className="mt-2">
                  {col.items.map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} className={`inline-block py-1 text-copy ${quiet}`}>
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-4 text-note text-cream/80 md:flex-row md:items-end md:justify-between">
          <div>
            <p>
              {licenceLine(legal, site.fssaiLicence)} · © {year} Organikally. All rights reserved.
            </p>
            {(entity || gst) && (
              <p className="max-w-2xl">
                {entity}
                {entity && gst ? ' · ' : ''}
                {gst ? `GSTIN ${gst}` : ''}
              </p>
            )}
          </div>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-2">
            {social.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className={quiet}>
                {l.label}
              </a>
            ))}
            {policies.map((p) => (
              <Link key={p.href} href={p.href} className={quiet}>
                {p.label}
              </Link>
            ))}
            {hasTracking(content.tracking) && <CookieChoicesLink className={quiet} />}
            {phone && (
              <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className={quiet}>
                {phone}
              </a>
            )}
            <a href={`mailto:${email}`} className={quiet}>
              {email}
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
