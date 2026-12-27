'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import ClubSeal from '@/components/club/ClubSeal';
import { usePathname } from 'next/navigation';
import { Bell, LifeBuoy, LogOut, Package, Undo2, User } from 'lucide-react';
import { useAuth } from '@/lib/store/auth-context';
import { PAGE } from '@/components/store/ui/styles';

const LINKS = [
  { href: '/store/account/', Icon: User, label: 'Your account' },
  { href: '/store/orders/', Icon: Package, label: 'Orders' },
  { href: '/store/returns/', Icon: Undo2, label: 'Returns' },
  { href: '/store/support/', Icon: LifeBuoy, label: 'Help' },
  { href: '/store/account/notifications/', Icon: Bell, label: 'Notifications' },
  { href: '/store/membership/', Icon: ClubSeal, label: 'Organikally Club' },
];

/** The account menu beside every list and settings page: a column on wide screens, a row on phones. */
export default function AccountShell({
  title,
  intro,
  action,
  children,
}: {
  title: string;
  intro?: ReactNode;
  /** The page's own button, such as New request. */
  action?: ReactNode;
  children: ReactNode;
}) {
  const path = usePathname();
  const { logout } = useAuth();
  const here = (href: string) => path.replace(/\/?$/, '/') === href;

  // On phones the menu is a row: bring the current page's button into view.
  const row = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const list = row.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (list && current)
      list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }, [path]);

  const signOut = async () => {
    await logout();
    // A full page load: the sign-in gate on this page would otherwise send them to sign in.
    window.location.replace('/store/');
  };

  return (
    <div className={PAGE}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-head">{title}</h1>
          {intro && <div className="mt-4 max-w-2xl break-words text-copy text-ink">{intro}</div>}
        </div>
        {action}
      </div>
      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
        <nav aria-label="Your account" className="-mx-5 lg:sticky lg:top-28 lg:mx-0">
          <ul
            ref={row}
            className="no-scrollbar relative flex gap-2 overflow-x-auto px-5 lg:flex-col lg:gap-1 lg:rounded-card lg:bg-white lg:p-3"
          >
            {LINKS.map(({ href, Icon, label }) => (
              <li key={href} className="shrink-0">
                <Link
                  href={href}
                  aria-current={here(href) ? 'page' : undefined}
                  className={`flex h-12 items-center gap-3 rounded-full px-4 text-copy font-semibold transition lg:rounded-2xl ${
                    here(href) ? (href.includes('membership') ? 'bg-market-rajma text-paper' : 'bg-forest text-paper') : 'bg-white text-ink hover:bg-surface'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
            <li className="shrink-0">
              <button
                type="button"
                onClick={() => void signOut()}
                className="flex h-12 w-full items-center gap-3 rounded-full bg-white px-4 text-copy font-semibold text-ink transition hover:bg-surface lg:rounded-2xl"
              >
                <LogOut className="h-5 w-5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                Sign out
              </button>
            </li>
          </ul>
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
