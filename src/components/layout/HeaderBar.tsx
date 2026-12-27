'use client';

import { Suspense, useContext, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { nav } from '@/lib/site';
import { useAuth } from '@/lib/store/auth-context';
import { CartContext, useCart } from '@/lib/store/cart-context';
import StoreProviders from '@/components/store/StoreProviders';
import StoreSearch from '@/components/store/StoreSearch';
import Wordmark from '@/components/ui/Wordmark';
import type { StoreCategory } from '@/lib/store/types';

export type Department = { label: string; href: string; thumb: string; count?: number };
type Props = { departments: Department[]; categories: StoreCategory[] };

/** Pages outside the shop have no cart around them, so the header brings its own. */
export default function HeaderBar(props: Props) {
  const hasCart = useContext(CartContext) !== null;
  return hasCart ? (
    <Bar {...props} />
  ) : (
    <StoreProviders>
      <Bar {...props} />
    </StoreProviders>
  );
}

type Panel = 'shop' | 'search' | 'menu' | null;

function Bar({ departments, categories }: Props) {
  const pathname = usePathname() ?? '/';
  const { itemCount, ready, openCart } = useCart();
  const { isAuthed, ready: authReady } = useAuth();
  const [panel, setPanel] = useState<Panel>(null);
  const ref = useRef<HTMLElement>(null);
  const closing = useRef<number | undefined>(undefined);

  useEffect(() => setPanel(null), [pathname]);

  useEffect(() => {
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPanel(null);
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setPanel(null);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    if (panel === 'menu') document.documentElement.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.style.overflow = '';
    };
  }, [panel]);

  const toggle = (p: Panel) => setPanel((now) => (now === p ? null : p));
  const hold = () => window.clearTimeout(closing.current);
  const release = () => {
    hold();
    closing.current = window.setTimeout(() => setPanel((p) => (p === 'shop' ? null : p)), 180);
  };

  const inClub = pathname.startsWith('/store/membership');
  const inShop = pathname.startsWith('/store') && !inClub;
  const here = (href: string) =>
    pathname === href || pathname.startsWith(href)
      ? 'bg-forest text-paper'
      : 'text-ink hover:bg-forest/10';
  const accountHref = authReady && isAuthed ? '/store/account/' : '/store/login/';
  const badge = ready && itemCount > 0;
  const icon =
    'relative flex h-12 w-12 items-center justify-center rounded-full text-ink transition-colors hover:bg-forest/10 active:scale-95';
  const link = 'flex h-10 items-center gap-1 rounded-full px-4 text-copy font-medium transition-colors';

  return (
    <header ref={ref} className="fixed inset-x-0 top-0 z-40 px-2 pt-2 md:px-6 md:pt-4">
      <div className="glass-pill relative z-10 mx-auto flex h-16 max-w-[1872px] items-center justify-between gap-4 rounded-full pl-6 pr-2">
        <Link href="/" aria-label="Organikaly, home" className="shrink-0">
          <Wordmark className="h-8 w-auto" />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          <div
            onPointerEnter={(e) => {
              hold();
              if (e.pointerType === 'mouse') setPanel('shop');
            }}
            onPointerLeave={release}
            className={`flex items-center rounded-full transition-colors ${inShop ? 'bg-forest text-paper' : 'text-ink hover:bg-forest/10'}`}
          >
            <Link href="/store/" className="flex h-10 items-center pl-4 text-copy font-medium">
              Shop
            </Link>
            <button
              type="button"
              aria-label="Shop departments"
              aria-expanded={panel === 'shop'}
              aria-controls="shop-menu"
              onClick={(e) => (e.detail === 0 ? toggle('shop') : setPanel('shop'))}
              className="flex h-10 w-8 items-center justify-center rounded-full"
            >
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${panel === 'shop' ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className={`${link} ${here(item.href)}`}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center">
          <button
            type="button"
            aria-label="Search products"
            aria-expanded={panel === 'search'}
            onClick={() => toggle('search')}
            className={icon}
          >
            <Search className="h-5 w-5" strokeWidth={1.8} />
          </button>
          <Link
            href={accountHref}
            aria-label={isAuthed ? 'Your account' : 'Sign in'}
            className={`${icon} !hidden sm:!flex`}
          >
            <User className="h-5 w-5" strokeWidth={1.8} />
          </Link>
          <button
            type="button"
            onClick={openCart}
            aria-label={`Cart${badge ? `, ${itemCount} items` : ''}`}
            className={icon}
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={1.8} />
            {badge && (
              <span className="tnum absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-yellow px-1 text-xs font-bold text-ink">
                {itemCount}
              </span>
            )}
          </button>
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={panel === 'menu'}
            onClick={() => toggle('menu')}
            className={`${icon} lg:hidden`}
          >
            <Menu className="h-6 w-6" strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {panel === 'search' && (
        <div className="panel-drop mx-auto mt-2 max-w-2xl rounded-[32px] bg-paper p-4 shadow-lg">
          <Suspense fallback={<div className="h-11" />}>
            <StoreSearch categories={categories} id="site-search" autoFocus />
          </Suspense>
        </div>
      )}

      {panel === 'shop' && (
        <div
          id="shop-menu"
          onPointerEnter={hold}
          onPointerLeave={release}
          className="panel-drop mx-auto mt-2 hidden max-w-[1040px] rounded-[32px] bg-paper p-6 shadow-lg lg:block"
        >
          <ul className="grid grid-cols-4 gap-2">
            {departments.map((d) => (
              <li key={d.href}>
                <DepartmentLink d={d} />
              </li>
            ))}
            <li>
              <Link
                href="/store/"
                className="flex h-full min-h-20 items-center justify-center rounded-[20px] bg-yellow px-4 text-copy font-semibold text-ink transition-colors hover:bg-yellow-deep"
              >
                Shop everything
              </Link>
            </li>
          </ul>
        </div>
      )}

      {panel === 'menu' && (
        <PhoneMenu
          departments={departments}
          accountHref={accountHref}
          isAuthed={isAuthed}
          onClose={() => setPanel(null)}
        />
      )}
    </header>
  );
}

export function DepartmentLink({ d }: { d: Department }) {
  return (
    <Link
      href={d.href}
      className="flex items-center gap-4 rounded-[20px] p-2 transition-colors hover:bg-surface"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={d.thumb} alt="" width={64} height={64} loading="lazy" className="h-16 w-16 rounded-xl object-cover" />
      <span>
        <span className="block text-copy font-semibold text-ink">{d.label}</span>
        {d.count != null && (
          <span className="tnum block text-note text-ink-muted">
            {d.count} {d.count === 1 ? 'product' : 'products'}
          </span>
        )}
      </span>
    </Link>
  );
}

/** The full-screen menu on phones and tablets, shared by both headers. */
export function PhoneMenu({
  departments,
  accountHref,
  isAuthed,
  onClose,
}: {
  departments: Department[];
  accountHref: string;
  isAuthed: boolean;
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className="fixed inset-0 z-50 overflow-y-auto bg-paper px-4 pb-8 pt-4 lg:hidden"
    >
      <div className="flex items-center justify-between pl-4">
        <Wordmark className="h-8 w-auto" />
        <button
          type="button"
          aria-label="Close menu"
          onClick={onClose}
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          className="flex h-12 w-12 items-center justify-center rounded-full text-ink hover:bg-forest/10"
        >
          <X className="h-6 w-6" />
        </button>
      </div>
      <ul className="mt-4 grid gap-1 sm:grid-cols-2">
        {departments.map((d) => (
          <li key={d.href}>
            <DepartmentLink d={d} />
          </li>
        ))}
      </ul>
      <Link
        href="/store/"
        className="mt-4 flex h-14 items-center justify-center rounded-full bg-yellow text-copy font-semibold text-ink"
      >
        Shop everything
      </Link>
      <nav aria-label="Main" className="mt-6 grid px-2">
        {[...nav, { label: isAuthed ? 'My account' : 'Sign in', href: accountHref }].map((item) => (
          <Link key={item.href} href={item.href} className="flex h-14 items-center text-title text-ink">
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
