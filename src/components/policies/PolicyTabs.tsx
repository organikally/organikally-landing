'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const POLICIES = [
  { href: '/policies/shipping/', label: 'Shipping' },
  { href: '/policies/refunds/', label: 'Refunds' },
  { href: '/policies/privacy/', label: 'Privacy' },
  { href: '/policies/terms/', label: 'Terms' },
];

export default function PolicyTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Policies" className="no-scrollbar -mx-5 mb-8 overflow-x-auto px-5 md:mx-0 md:px-0">
      <ul className="flex gap-2">
        {POLICIES.map((p) => {
          const on = path.startsWith(p.href.slice(0, -1));
          return (
            <li key={p.href} className="shrink-0">
              <Link
                href={p.href}
                aria-current={on ? 'page' : undefined}
                className={`flex min-h-12 items-center rounded-full px-5 text-copy font-semibold transition-colors ${on ? 'bg-forest text-paper' : 'bg-white text-ink hover:bg-market-haldi'}`}
              >
                {p.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
